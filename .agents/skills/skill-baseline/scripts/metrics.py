"""Read local Codex counters for a live interval or explicitly mapped turns."""
import argparse
import json
import os
import re
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from baseline import DEFAULT, parse_day, read_log

LOCAL = ZoneInfo("Asia/Ho_Chi_Minh")


def metadata(stream):
    event = json.loads(next(stream, "{}"))
    meta = event.get("payload") if isinstance(event, dict) else None
    if not isinstance(meta, dict) or event.get("type") != "session_meta":
        raise ValueError("missing session metadata")
    for field in ("cwd", "id"):
        if not isinstance(meta.get(field), str) or not meta[field].strip():
            raise ValueError(f"missing session {field}")
    if not Path(meta["cwd"]).is_absolute():
        raise ValueError("expected absolute session cwd")
    source = meta.get("source")
    if not (isinstance(source, str) and source.strip() or
            isinstance(source, dict) and "subagent" in source):
        raise ValueError("invalid session source")
    return meta


def primary(meta):
    return (isinstance(meta["source"], str) and meta["source"] != "subagent"
            and Path(meta["cwd"]).resolve() == Path.cwd().resolve())


def find_session(home, *, thread=None, prefix=None):
    """Match one thread or local rollout filename prefix, never free text."""
    if (thread is None) == (prefix is None):
        raise ValueError("specify one session selector")
    if thread is not None:
        if not re.fullmatch(r"[A-Za-z0-9_-]+", thread):
            raise ValueError("invalid thread ID")
        pattern = f"*-{thread}.jsonl"
    else:
        if not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d-\d\d(?:-\d\d)?", prefix):
            raise ValueError("use YYYY-MM-DDTHH-MM or YYYY-MM-DDTHH-MM-SS")
        pattern = f"rollout-{prefix}-*.jsonl"
    matches = set()
    for directory in ("sessions", "archived_sessions"):
        for path in (home / directory).rglob(pattern):
            with path.open(encoding="utf-8") as stream:
                meta = metadata(stream)
            if primary(meta) and (thread is None or meta["id"] == thread):
                matches.add(path.resolve())
    if not matches:
        raise ValueError("no matching primary session in this workspace")
    if len(matches) > 1:
        raise ValueError("multiple matching sessions, use an exact path after review")
    return matches.pop()


def codex_home():
    return Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")


def turns(path):
    total = 0
    active = None
    result = []
    with path.open(encoding="utf-8") as stream:
        if not primary(metadata(stream)):
            raise ValueError("expected a primary session in this workspace")
        for line in stream:
            event = json.loads(line)
            if event["type"] != "event_msg":
                continue
            item = event["payload"]
            kind = item["type"]
            if kind == "task_started":
                if active is not None:
                    raise ValueError("overlapping turns")
                stamp = datetime.fromisoformat(event["timestamp"].replace("Z", "+00:00"))
                active = dict(day=stamp.astimezone(LOCAL).date(), start=total,
                              key=item["turn_id"], ms=None, tokens=None)
                result.append(active)
            elif kind == "token_count" and item.get("info"):
                info = item["info"]
                value = info["total_token_usage"]["total_tokens"]
                if type(value) != int or value < total:
                    raise ValueError("invalid or reset token counter")
                if value != total:
                    if active is None or value - total != info["last_token_usage"]["total_tokens"]:
                        raise ValueError("incomplete token history")
                    active["tokens"] = value - active["start"]
                total = value
            elif kind in ("task_complete", "turn_aborted"):
                if active is None or active["key"] != item["turn_id"]:
                    raise ValueError("unmatched turn end")
                if kind == "task_complete":
                    ms = item.get("duration_ms")
                    if ms is not None and (type(ms) != int or ms < 0):
                        raise ValueError("invalid duration")
                    active["ms"] = ms
                else:
                    active["tokens"] = None
                active = None
    return result, active, total


def live(mark):
    thread = os.environ.get("CODEX_THREAD_ID")
    if not thread:
        raise ValueError("no current Codex thread")
    path = find_session(codex_home(), thread=thread)
    history, current, total = turns(path)
    if current is None:
        raise ValueError("no open turn")
    now = time.time_ns() // 1_000_000
    if not mark:
        print(len(history), now, total)
        return
    ordinal, start, before = mark
    if ordinal != len(history) or not current["start"] <= before <= total or not 0 < start <= now:
        raise ValueError("invalid mark for current turn")
    print(f"{(now-start)/1000:.3f}", total-before if total > before else "-")


def summarize(day, mapping):
    rows = read_log(DEFAULT)
    ids = {r for d, r, _ in rows if d == day}
    seen = set()
    cache = {}
    values = {}
    for request, number, filename in mapping:
        filename = str(filename)
        path = (find_session(codex_home(), prefix=filename[1:])
                if filename.startswith("@") else Path(filename).resolve())
        if path not in cache:
            cache[path] = turns(path)[0]
        index = int(number)
        if not 1 <= index <= len(cache[path]):
            raise ValueError("unknown turn")
        item = cache[path][index-1]
        if request not in ids or request in values or item["key"] in seen or item["day"] != day:
            raise ValueError("duplicate or mismatched request")
        seen.add(item["key"])
        if item["ms"] is None or item["tokens"] is None:
            raise ValueError(f"{request} lacks complete measurements, omit it and disclose the gap")
        values[request] = item["ms"], item["tokens"]
    print(f"Đo được {len(values)}/{len(ids)} yêu cầu trong sổ.\n")
    print("| Mã | Giây | Token |")
    print("| --- | ---: | ---: |")
    for key, (ms, tokens) in sorted(values.items()):
        print(f"| {key} | {ms/1000:.3f} | {tokens:,} |")
    print(f"| **Tổng** | {sum(x for x, _ in values.values())/1000:.3f} | "
          f"{sum(y for _, y in values.values()):,} |")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--mark", action="store_true")
    mode.add_argument("--since", nargs=3, type=int, metavar=("TURN", "MS", "TOKENS"))
    mode.add_argument("--day", type=parse_day)
    parser.add_argument("--turn", nargs=3, action="append", metavar=("ID", "ORDINAL", "PATH"))
    args = parser.parse_args()
    if bool(args.day) != bool(args.turn):
        parser.error("use --day and --turn together")
    try:
        if args.day:
            summarize(args.day, args.turn)
        else:
            live(args.since)
    except (ValueError, OSError, KeyError, TypeError) as exc:
        parser.error(str(exc))
