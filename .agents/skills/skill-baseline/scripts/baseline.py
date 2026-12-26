"""Summarize the local Markdown ledger. Writes only to stdout."""
import argparse
import math
import re
from collections import defaultdict
from datetime import date
from pathlib import Path
from statistics import median

HEADER = "Date Request Skill Calls Seconds Tokens Verdict Evidence".split()
COMMANDS = "Attempts Failed Retries RecoverySeconds RecoveryTokens Categories".split()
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


def command_stats(fields, row):
    if not fields or fields == ["-"] * len(COMMANDS):
        return None
    attempts, failed, retries, seconds, tokens, categories = fields
    a, f, r = (measure(v, True) for v in (attempts, failed, retries))
    if None in (a, f, r) or not 0 <= r <= f <= a or (r and r == a):
        raise ValueError("invalid attempts, failures or retries")
    sec, tok = measure(seconds, False), measure(tokens, True)
    if not f and (sec or tok or categories != "-"):
        raise ValueError("recovery without a failure")
    for recovery, total in zip((sec, tok), row[1:3]):
        if recovery is not None and total is not None and recovery > total:
            raise ValueError("recovery exceeds measured effort")
    if f:
        names = categories.split(",")
        if (len(names) > f or len(set(names)) != len(names)
                or any(not re.fullmatch(r"[a-z]+(?:-[a-z]+)*", n) for n in names)):
            raise ValueError("expected unique failure categories")
    return a, f, r, sec, tok, categories


def read_log(path, commands=None):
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
            if cells in (HEADER, HEADER + COMMANDS):
                header = len(cells)
                continue
            if not header or len(cells) != header:
                raise ValueError("check column names and count")
            if all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                continue
            day, request, skill, calls, seconds, tokens, verdict, evidence = cells[:8]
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
            stats = command_stats(cells[8:], rows[key])
            if stats is not None and commands is not None:
                commands[key] = stats
        except (ValueError, OverflowError) as exc:
            raise ValueError(f"{path}:{i}: {exc}") from exc
    return rows


def ratio(n, total):
    return f"{n}/{total} ({100*n/total:.1f}%)" if total else "—"


def effort(samples, index):
    values = [row[index] for row in samples if row[index] is not None]
    return f"{median(values):g} (n={len(values)})" if values else "—"


def command_report(rows, commands, start, end):
    groups = defaultdict(list)
    for key, stats in commands.items():
        if start <= key[0] <= end:
            groups[key[2]].append((*stats, rows[key][3]))
    print("\n## Command execution\n")
    print("| Skill | Samples | Attempts | Failed | Retries | Success | First pass | Recovery s | Recovery tokens | Categories |")
    print("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |")
    for skill, samples in sorted(groups.items()):
        attempts, failed, retries = (sum(s[i] for s in samples) for i in range(3))
        graded = [s for s in samples if s[6] != "unknown"]
        first = sum(s[6] == "pass" and not s[1] and not s[2] for s in graded)
        failures = [s for s in samples if s[1]]
        categories = sorted({c for s in failures for c in s[5].split(",")})
        cells = [skill, str(len(samples)), str(attempts), str(failed), str(retries),
                 ratio(attempts-failed, attempts), ratio(first, len(graded)),
                 effort(failures, 3), effort(failures, 4), ", ".join(categories) or "—"]
        print("| " + " | ".join(cells) + " |")


def report(rows, start, end, commands=None):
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
    if commands:
        command_report(rows, commands, start, end)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--log", type=Path, default=DEFAULT)
    parser.add_argument("--start", type=parse_day, required=True)
    parser.add_argument("--end", type=parse_day, required=True)
    args = parser.parse_args()
    if args.start > args.end:
        parser.error("start must be on or before end")
    try:
        commands = {}
        report(read_log(args.log, commands), args.start, args.end, commands)
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
