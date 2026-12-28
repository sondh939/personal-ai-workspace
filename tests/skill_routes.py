"""Validate local route contracts and optionally score observed entry points."""
import json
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
        meta = yaml.safe_load(file.read_text().split("---", 2)[1])
        name = file.parent.name
        require(meta["name"] == name, name)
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


def main():
    routes = catalog()
    cases = []
    for row in CASES.read_text().split("| --- | --- | --- |")[1].strip().splitlines():
        key, prompt, route = map(str.strip, row.strip("|").split("|"))
        require(key and prompt and route in routes, row)
        cases.append((key, route))
    expected = unique(cases)
    require(set(expected.values()) == routes, "Missing route coverage")
    print(f"Static checks passed for {len(BOUNDARIES)} skills and {len(expected)} cases")
    if len(sys.argv) == 1:
        return
    observed = json.loads(Path(sys.argv[1]).read_text(), object_pairs_hook=unique)
    require(isinstance(observed, dict) and observed and observed.keys() <= expected.keys(), "Invalid IDs or empty sample")
    correct = 0
    for key, route in observed.items():
        require(route in routes | set(BOUNDARIES) | {"other"}, f"Unknown route for {key}")
        if route == expected[key]:
            correct += 1
        else:
            print(f"{key} expected {expected[key]}, observed {route}")
    print(f"Accuracy {correct}/{len(observed)} ({correct/len(observed):.1%}), coverage {len(observed)}/{len(expected)}")
    sys.exit(int(correct != len(observed)))


if __name__ == "__main__":
    main()
