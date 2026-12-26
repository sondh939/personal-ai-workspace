"""Collect static leads without loading project code."""
import argparse
import json
import re
from pathlib import Path


def summarize(root):
    checked, warnings = [], []

    def read(name):
        file = root / name
        if file.is_symlink() or not file.is_file():
            return ""
        try:
            with file.open("rb") as stream:
                data = stream.read(262145)
            if len(data) > 262144:
                warnings.append(f"Too large: {name}")
                return ""
            checked.append(name)
            return data.decode()
        except (OSError, UnicodeError):
            warnings.append(f"Cannot read {name}")
            return ""

    package = read("package.json")
    try:
        meta = json.loads(package) if package else {}
        if not isinstance(meta, dict):
            raise ValueError
    except ValueError:
        warnings.append("Invalid package.json")
        meta = {}
    make = read("Makefile")
    doc = read("README.md")
    fields = {key: [] for key in ("name", "stack", "architecture", "build", "test")}

    def add(key, value, *paths):
        fields[key].append({"value": value, "sources": paths})

    if isinstance(meta.get("name"), str) and meta["name"].strip():
        add("name", meta["name"], "package.json")
    elif title := re.search(r"^# +(.+)$", doc, re.M):
        add("name", title[1], "README.md")
    if architecture := re.search(r"^Architecture: +(.+)$", doc, re.M | re.I):
        add("architecture", architecture[1], "README.md")

    files = sorted(p.name for p in root.iterdir() if not p.is_symlink() and p.is_file())
    for suffix, language in ((".js", "JavaScript"), (".py", "Python")):
        matches = [f for f in files if f.endswith(suffix)]
        if matches:
            add("stack", language, *matches[:3])
    scripts = meta.get("scripts", {})
    if not isinstance(scripts, dict):
        scripts = {}
    if any(isinstance(s, str) and re.search(r"^node\s", s) for s in scripts.values()):
        add("stack", "Node.js", "package.json")
    if re.search(r"^\tpython3\s", make, re.M):
        add("stack", "Python 3", "Makefile")
    for target in ("build", "test"):
        script = scripts.get(target)
        if isinstance(script, str) and script.strip():
            add(target, "npm test" if target == "test" else "npm run build", "package.json")
        if re.search(rf"^{target} *:(?!=)", make, re.M):
            add(target, f"make {target}", "Makefile")
    return {**{k: v or "unknown" for k, v in fields.items()},
            "checked": checked, "warnings": warnings}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    args = parser.parse_args()
    if not args.root.is_dir():
        parser.error("Expected a project directory")
    print(json.dumps(summarize(args.root), indent=2))
