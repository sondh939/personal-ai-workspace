"""Validate local route contracts and optionally score observed entry points."""
import argparse
import hashlib
import json
import re
from pathlib import Path
import sys
import yaml

ROOT = Path(__file__).resolve().parents[1]
ROUTES = (ROOT / "AGENTS.md").read_text().split("## Route by intent")[1].split("## Operating rules")[0]
CASES = ROOT / "docs/skill-triggers.md"
BOUNDARIES = {
    "daily-planning": ["task-management", "morning workflow"],
    "task-management": ["daily-planning", "learning-roadmap"],
    "knowledge-management": ["memory-management", "research-topic"],
    "memory-management": ["knowledge-management", "one-time"],
    "learning-roadmap": ["research-topic", "task-management"],
    "project-research": ["project-summary", "research-topic"],
    "implementation-planning": ["project-research", "task-management"],
    "project-init": ["project-summary", "project-context"],
    "project-context": ["project-summary", "memory-management"],
    "project-summary": ["local repository", "running tests"],
    "research-topic": ["knowledge-management"],
    "skill-baseline": ["task estimates"],
    "weekly-review": ["day-close"],
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def catalog():
    files = list(ROOT.glob(".agents/skills/*/SKILL.md"))
    require({f.parent.name for f in files} == set(BOUNDARIES), "Check skill inventory")
    for file in files:
        header, fields, body = file.read_text().split("---", 2)
        require(not header, f"Invalid header in {file}")
        meta = yaml.safe_load(fields)
        name = file.parent.name
        require(meta["name"] == name, name)
        info = meta["metadata"]
        require(isinstance(info["owner"], str) and info["owner"].strip(), f"Missing owner for {name}")
        require(re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", info["version"]), f"Invalid version for {name}")
        require(info["status"] in {"active", "deprecated"}, f"Invalid status for {name}")
        for heading in ("## Runtime and permissions", "## Validation and recovery"):
            require(body.count(heading) == 1, f"{name} missing or duplicate {heading}")
        require("at most three rounds" in body, f"Missing recovery limit for {name}")
        for ref in re.findall(r"`((?:templates|workflows|\.agents/skills)/[\w./-]+\.md)`", body):
            require((ROOT / ref).is_file(), f"{name} missing {ref}")
        for term in BOUNDARIES[name]:
            require(term in meta["description"].lower(), f"{name} missing {term}")
        if name != "weekly-review":
            require(f"`{name}`" in ROUTES, f"Missing route for {name}")
    workflows = {p.name for p in ROOT.glob("workflows/*.md") if f"(workflows/{p.name})" in ROUTES}
    require("weekly-review.md" in workflows, "Missing weekly workflow")
    require("`weekly-review`" in (ROOT / "workflows/weekly-review.md").read_text(), "Missing weekly skill")
    return (set(BOUNDARIES) - {"weekly-review"}) | workflows | {"none", "clarify"}


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"Duplicate ID {key}")
        result[key] = value
    return result


def snapshot():
    versions = {}
    for file in sorted(ROOT.glob(".agents/skills/*/SKILL.md")):
        meta = yaml.safe_load(file.read_text().split("---", 2)[1])
        versions[meta["name"]] = meta["metadata"]["version"]
    cases = CASES.read_text().split("| ID | Prompt | Expected entry |")[1]
    return {"versions": versions, "suite": hashlib.sha256(cases.encode()).hexdigest()}


def load_run(path, expected, routes):
    data = json.loads(path.read_text(), object_pairs_hook=unique)
    require(isinstance(data, dict), "Expected a JSON object")
    context = None
    if "observed" in data:
        context = data
        require(data["suite"] == snapshot()["suite"], "Different trigger suite")
        for key in ("client", "model", "revision", "mode"):
            require(isinstance(data[key], str) and data[key].strip(), f"Missing {key}")
        require(data["mode"] in {"workspace", "descriptions"}, "Unknown mode")
        require(isinstance(data["versions"], dict) and set(data["versions"]) == set(BOUNDARIES), "Invalid inventory")
        for v in data["versions"].values():
            require(isinstance(v, str) and re.fullmatch(r"\d+\.\d+\.\d+", v), "Invalid version")
        data = data["observed"]
    require(isinstance(data, dict) and data and data.keys() <= expected.keys(), "Invalid IDs or empty sample")
    for key, route in data.items():
        require(route in routes | set(BOUNDARIES) | {"other"}, f"Unknown route for {key}")
    return context, data


def compare(old, new, expected):
    before, left = old
    after, right = new
    require(before and after, "Comparison requires two versioned runs")
    require(all(before[k] == after[k] for k in ("client", "model", "mode", "suite")), "Different conditions")
    require(left.keys() == right.keys(), "Different observed cases")
    changes = [f"{k} {v} -> {after['versions'][k]}" for k, v in before["versions"].items()
               if v != after["versions"][k]]
    print(f"{before['revision']} -> {after['revision']}", *changes, sep="\n")
    for route in sorted({expected[k] for k in left} | {"ALL"}):
        ids = [k for k in left if route == "ALL" or expected[k] == route]
        a, b = (sum(run[k] == expected[k] for k in ids) for run in (left, right))
        print(f"{route} {a}/{len(ids)} -> {b}/{len(ids)} ({100*(b-a)/len(ids):+.1f} pp)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("run", type=Path, nargs="?")
    parser.add_argument("--previous", type=Path)
    parser.add_argument("--template", action="store_true")
    args = parser.parse_args()
    if (args.previous and not args.run) or (args.template and args.run):
        parser.error("Use --template alone or RUN [--previous BASELINE]")
    routes = catalog()
    cases = []
    for row in CASES.read_text().split("| --- | --- | --- |")[1].strip().splitlines():
        key, prompt, route = map(str.strip, row.strip("|").split("|"))
        require(key and prompt and route in routes, row)
        cases.append((key, route))
    expected = unique(cases)
    require(set(expected.values()) == routes, "Missing route coverage")
    if args.template:
        print(json.dumps(dict(snapshot(), client="", model="", revision="", mode="workspace", observed={}), indent=2))
        return
    print(f"Static checks passed for {len(BOUNDARIES)} skills and {len(expected)} cases")
    if not args.run:
        return
    current = load_run(args.run, expected, routes)
    if args.previous:
        compare(load_run(args.previous, expected, routes), current, expected)
    context, observed = current
    if context:
        print(context["revision"], context["versions"])
    correct = 0
    for key, route in observed.items():
        if route == expected[key]:
            correct += 1
        else:
            print(f"{key} expected {expected[key]}, observed {route}")
    print(f"Accuracy {correct}/{len(observed)} ({correct/len(observed):.1%}), coverage {len(observed)}/{len(expected)}")
    sys.exit(int(correct != len(observed)))


if __name__ == "__main__":
    main()
