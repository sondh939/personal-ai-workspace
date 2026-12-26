import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from record import DEFAULT, parse_day, read_log, record


class Ledger(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        self.day = parse_day("2026-12-26")
        self.entries = [["one", "2", "5", "30", "pass", "check ID"]]
        self.stats = [["one", "2", "1", "1", "0.25", "10", "validation"]]
        record(self.day, "R001", self.entries)

    def test_upgrade_and_replay(self):
        old = read_log(DEFAULT)
        args = self.day, "R002", self.entries, self.stats
        self.assertEqual(record(*args), 1)
        self.assertEqual(record(*args), 0)
        record(self.day, "R003", self.entries)
        stats = {}
        rows = read_log(DEFAULT, stats)
        self.assertTrue(old.items() <= rows.items())
        self.assertEqual(len(rows), 3)
        self.assertEqual(list(stats.values()), [(2, 1, 1, .25, 10, "validation")])

    def test_reject_bad_batch_without_changes(self):
        original = DEFAULT.read_bytes()
        for index, value in enumerate(["other", "0", "3", "2", "6", "31", "a|b"]):
            bad = self.stats[0].copy()
            bad[index] = value
            with self.subTest(index=index), self.assertRaises(ValueError):
                record(self.day, "R002", self.entries, [bad])
            self.assertEqual(DEFAULT.read_bytes(), original)

    def test_conflict(self):
        with self.assertRaisesRegex(ValueError, "conflicting"):
            record(self.day, "R001", self.entries, self.stats)
