import io
import json
from contextlib import redirect_stdout
from pathlib import Path
import tempfile
import unittest

import skill_routes as routes


class VersionTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "fixture.json"
        self.expected = {"D1": "daily-planning", "N1": "none"}
        self.run_data = dict(routes.snapshot(), observed=self.expected, revision="fixture",
                             model="test", client="local", mode="workspace")

    def load(self, data):
        self.path.write_text(json.dumps(data))
        return routes.load_run(self.path, self.expected, set(self.expected.values()))

    def test_improvement(self):
        old = self.load(dict(self.run_data, observed={"D1": "none", "N1": "none"}))
        self.run_data["versions"]["daily-planning"] = "2.0.0"
        output = io.StringIO()
        with redirect_stdout(output):
            routes.compare(old, self.load(self.run_data), self.expected)
        self.assertIn("ALL 1/2 -> 2/2 (+50.0 pp)", output.getvalue())

    def test_reject_incompatible_conditions(self):
        base = self.load(self.run_data)
        for update in (dict(model="changed"), dict(mode="descriptions"), dict(suite="changed"),
                       dict(observed={"D1": "none"}), dict(observed={})):
            with self.subTest(update=update), self.assertRaises(ValueError):
                routes.compare(base, self.load(dict(self.run_data, **update)), self.expected)

    def test_legacy_and_duplicate_ids(self):
        self.assertEqual(self.load(self.expected), (None, self.expected))
        self.path.write_text('{"D1":"none","D1":"none"}')
        with self.assertRaisesRegex(ValueError, "Duplicate ID"):
            routes.load_run(self.path, self.expected, {"none"})
