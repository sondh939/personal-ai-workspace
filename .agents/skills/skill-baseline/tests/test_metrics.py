import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import metrics


class Sessions(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        self.home = Path(tmp.name).resolve()
        os.chdir(self.home)
        (self.home / "alias").symlink_to(self.home, target_is_directory=True)
        self.prefix = "2026-12-26T15-00"
        self.meta = dict(id="abc", source="vscode", cwd=str(self.home / "alias"),
                         base_instructions="subagent")
        self.path = self.write()

    def write(self, folder="sessions", **changes):
        data = dict(self.meta, **changes)
        path = self.home / folder / f"rollout-{self.prefix}-01-{data['id']}.jsonl"
        path.parent.mkdir(exist_ok=True)
        path.write_text(json.dumps(dict(type="session_meta", payload=data)) + "\n")
        return path

    def event(self, kind, **fields):
        with self.path.open("a") as stream:
            print(json.dumps(dict(type="event_msg", timestamp="2026-12-25T17:00:00Z",
                                  payload=dict(type=kind, turn_id="x", **fields))), file=stream)

    def usage(self, total, last):
        self.event("token_count", info=dict(total_token_usage=dict(total_tokens=total),
                                           last_token_usage=dict(total_tokens=last)))

    def test_primary_alias_and_child(self):
        child = self.write(id="b", source={"subagent": {}})
        self.assertEqual(metrics.find_session(self.home, prefix=self.prefix), self.path)
        with self.assertRaises(ValueError):
            metrics.turns(child)

    def test_none_and_ambiguous(self):
        with self.assertRaisesRegex(ValueError, "no matching"):
            metrics.find_session(self.home, thread="absent")
        self.write("archived_sessions")
        with self.assertRaisesRegex(ValueError, "multiple"):
            metrics.find_session(self.home, thread="abc")

    def test_bad_metadata(self):
        for changes in (dict(cwd=None), dict(cwd="."), dict(source={}), dict(cwd="/")):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                metrics.turns(self.write(**changes))

    def test_counter_and_timezone(self):
        self.event("task_started")
        self.usage(30, 30)
        self.usage(30, 30)
        self.event("task_complete", duration_ms=1400)
        history, active, total = metrics.turns(self.path)
        self.assertEqual((history[0]["tokens"], active, total), (30, None, 30))
        self.assertEqual(str(history[0]["day"]), "2026-12-26")

    def test_reset_and_missing(self):
        self.event("task_started")
        self.event("task_complete", duration_ms=100)
        self.assertIsNone(metrics.turns(self.path)[0][0]["tokens"])
        self.event("task_started")
        self.usage(10, 10)
        self.usage(3, 3)
        with self.assertRaisesRegex(ValueError, "reset"):
            metrics.turns(self.path)

    def test_pending_and_duplicate_mapping(self):
        day = metrics.parse_day("2026-12-26")
        self.event("task_started")
        with patch.object(metrics, "read_log", return_value={(day, "R001", "one"): ()}):
            item = ("R001", 1, self.path)
            with self.assertRaisesRegex(ValueError, "lacks complete"):
                metrics.summarize(day, [item])
            self.usage(10, 10)
            self.event("task_complete", duration_ms=700)
            with self.assertRaisesRegex(ValueError, "duplicate"):
                metrics.summarize(day, [item, item])
