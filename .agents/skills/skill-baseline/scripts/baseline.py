"""Summarize the local Markdown ledger. Writes only to stdout."""
import argparse
import math
import re
from collections import defaultdict
from datetime import date
from pathlib import Path
from statistics import median

HEADER = "Date Request Skill Calls Seconds Tokens Verdict Evidence".split()
DEFAULT = Path("reports/skills/runs.md")


def parse_day(text):
    day = date.fromisoformat(text)
    if day.isoformat() != text:
        raise ValueError("use YYYY-MM-DD")
    return day


def measure(text, integer):
    if text == "-":
        return None
    if not re.fullmatch(r"[0-9]+" if integer else r"[0-9]+(?:\.[0-9]+)?", text):
        raise ValueError(f"invalid measurement {text!r}")
    value = int(text) if integer else float(text)
    if not math.isfinite(value):
        raise ValueError("measurement out of range")
    return value


def read_log(path):
    rows = {}
    if path == DEFAULT and not path.exists():
        return rows
    header = False
    for i, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        try:
            if not (line.startswith("|") and line.endswith("|")):
                raise ValueError("expected a Markdown table row")
            cells = [s.strip() for s in line[1:-1].split("|")]
            if cells == HEADER:
                header = True
                continue
            if not header or len(cells) != len(HEADER):
                raise ValueError("check column names and count")
            if all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                continue
            day, request, skill, calls, seconds, tokens, verdict, evidence = cells
            if not re.fullmatch(r"[A-Za-z0-9_-]+", request):
                raise ValueError("invalid request ID")
            if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", skill):
                raise ValueError("invalid skill name")
            if verdict not in ("pass", "fail", "unknown"):
                raise ValueError("invalid verdict")
            if verdict != "unknown" and not re.fullmatch(r"(user|check) .+", evidence):
                raise ValueError("graded results need evidence starting with 'user ' or 'check '")
            key = (parse_day(day), request, skill)
            if key in rows:
                raise ValueError(f"duplicate entry {key}")
            rows[key] = (measure(calls, True), measure(seconds, False),
                         measure(tokens, True), verdict)
        except (ValueError, OverflowError) as exc:
            raise ValueError(f"{path}:{i}: {exc}") from exc
    return rows


def ratio(n, total):
    return f"{n}/{total} ({100*n/total:.1f}%)" if total else "—"


def effort(samples, index):
    values = [row[index] for row in samples if row[index] is not None]
    return f"{median(values):g} (n={len(values)})" if values else "—"


def report(rows, start, end):
    groups = defaultdict(list)
    requests = set()
    for (day, request, skill), row in rows.items():
        if start <= day <= end:
            requests.add((day, request))
            groups[skill].append(row)
    current = {p.parent.name for p in Path(".agents/skills").glob("*/SKILL.md")}
    print(f"# Skill baseline — {start} through {end}\n")
    print(f"Logged requests: {len(requests)}. Usage can overlap across skills. "
          "Effort columns show medians. A dash means unavailable.\n")
    print("| Skill | Uses | Usage | Calls | Seconds | Tokens | Pass / graded | Graded / uses | Unknown |")
    print("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
    for name in sorted(current | groups.keys()):
        samples = groups[name]
        uses = len(samples)
        passed = sum(row[3] == "pass" for row in samples)
        unknown = sum(row[3] == "unknown" for row in samples)
        graded = uses - unknown
        label = name if name in current else name + " (outside current inventory)"
        cells = [label, str(uses), ratio(uses, len(requests)),
                 *(effort(samples, i) for i in range(3)), ratio(passed, graded),
                 ratio(graded, uses), str(unknown)]
        print("| " + " | ".join(cells) + " |")
    print("\nOnly recorded requests are represented. A pass applies to the checked criteria.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--log", type=Path, default=DEFAULT)
    parser.add_argument("--start", type=parse_day, required=True)
    parser.add_argument("--end", type=parse_day, required=True)
    args = parser.parse_args()
    if args.start > args.end:
        parser.error("start must be on or before end")
    try:
        report(read_log(args.log), args.start, args.end)
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
