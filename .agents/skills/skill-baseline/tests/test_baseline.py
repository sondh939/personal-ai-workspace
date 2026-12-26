import io
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import baseline


class Reports(unittest.TestCase):
    def test_weighted_success_and_first_pass(self):
        day = baseline.parse_day("2026-12-26")
        keys = [(day, str(i), "one") for i in range(5)]
        rows = {k: (None, None, None, v) for k, v in zip(keys, ["pass", "pass", "fail", "unknown", "pass"])}
        stats = dict(zip(keys, [(3, 1, 1, .5, 8, "logic"), (1, 0, 0, None, None, "-"),
                                (2, 1, 0, None, None, "validation"), (1, 0, 0, None, None, "-")]))
        with redirect_stdout(io.StringIO()) as output:
            baseline.command_report(rows, stats, day, day)
        self.assertIn("4 | 7 | 2 | 1 | 5/7 (71.4%) | 1/3 (33.3%) | 0.5 (n=1) | 8 (n=1)", output.getvalue())

    def test_missing_and_zero(self):
        self.assertEqual(baseline.ratio(0, 0), "—")
        self.assertIsNone(baseline.command_stats(["-"] * 6, ()))
        self.assertEqual(baseline.effort([(None,), (0,)], 0), "0 (n=1)")
