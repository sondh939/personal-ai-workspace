"""Write one observed request to the workspace ledger."""
import argparse
import os
import re
from tempfile import NamedTemporaryFile

from baseline import COMMANDS, DEFAULT, HEADER, parse_day, read_log


def table_row(values):
    return "| " + " | ".join(values) + " |\n"


def extend_table(text):
    lines = []
    for line in text.splitlines(keepends=True):
        if line.strip().startswith("|"):
            cells = [s.strip() for s in line.strip()[1:-1].split("|")]
            if len(cells) == len(HEADER):
                extra = COMMANDS if cells == HEADER else [
                    "---" if all(re.fullmatch(r":?-{3,}:?", s) for s in cells) else "-"
                ] * len(COMMANDS)
                line = table_row(cells + extra)
        lines.append(line)
    return "".join(lines)


def record(day, request, entries, commands=()):
    if not re.fullmatch(r"R[0-9]{3,}", request):
        raise ValueError("expected a daily ID such as R001")
    path = DEFAULT
    if path.resolve() != path.absolute():
        raise ValueError("refusing a redirected ledger path")
    original = path.read_bytes() if path.exists() else None
    text = original.decode("utf-8") if original else (
        "# Skill observations\n\n" + table_row(HEADER) + table_row(["---"] * len(HEADER))
    )
    previous = {}
    existing = read_log(path, previous)
    stats = {}
    for name, *values in commands:
        if (name in stats or len(values) != len(COMMANDS)
                or any("|" in v or v.splitlines() != [v] or v.strip() != v for v in values)):
            raise ValueError("invalid or duplicate command measurements")
        stats[name] = values
    extended = bool(stats) or any(
        [s.strip() for s in line.strip()[1:-1].split("|")] == HEADER + COMMANDS
        for line in text.splitlines() if line.strip().startswith("|"))
    if extended:
        text = extend_table(text)
    seen = set()
    additions = []
    for entry in entries:
        if any(not s or s != s.strip() or "|" in s or len(s.splitlines()) != 1
               for s in entry):
            raise ValueError("expected single-line fields without pipes")
        skill, _, _, _, verdict, evidence = entry
        if skill in seen or (verdict == "unknown" and evidence != "-"):
            raise ValueError("duplicate skill or evidence for an unknown verdict")
        seen.add(skill)
        fields = [day.isoformat(), request, *entry]
        if extended:
            fields.extend(stats.get(skill, ["-"] * len(COMMANDS)))
        if (day, request, skill) in existing:
            if not any([c.strip() for c in line.strip()[1:-1].split("|")] == fields
                       for line in text.splitlines() if line.strip().startswith("|")):
                raise ValueError("conflicting observation, review the existing row")
            continue
        additions.append(table_row(fields))
    if stats.keys() - seen:
        raise ValueError("commands must match a skill in this batch")
    if not additions:
        return 0
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        candidate = path.parent / os.path.basename(tmp.name)
    try:
        candidate.write_bytes((text + ("" if text.endswith("\n") else "\n")
                               + "".join(additions)).encode("utf-8"))
        measured = {}
        checked = read_log(candidate, measured)
        if (len(checked) != len(existing) + len(additions)
                or not existing.items() <= checked.items() or not previous.items() <= measured.items()):
            raise ValueError("unexpected ledger size")
        if (path.read_bytes() if path.exists() else None) != original:
            raise ValueError("ledger changed, review before retrying")
        candidate.replace(path)
        saved = {}
        if read_log(path, saved) != checked or saved != measured:
            raise ValueError("saved observations differ")
    finally:
        candidate.unlink(missing_ok=True)
    return len(additions)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("date", type=parse_day)
    parser.add_argument("request")
    parser.add_argument("--entry", nargs=6, action="append", required=True)
    parser.add_argument("--commands", nargs=7, action="append", default=[],
                        metavar=("SKILL", "ATTEMPTS", "FAILED", "RETRIES", "SECONDS", "TOKENS", "CATEGORIES"))
    args = parser.parse_args()
    try:
        print("Rows added:", record(args.date, args.request, args.entry, args.commands))
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
