"""Exercise the bundled CLI against disposable projects."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / ".agents/skills/project-summary/scripts/summary.py"


class SummaryTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "project"
        self.root.mkdir()

    def run_helper(self, check=True):
        return subprocess.run(
            [sys.executable, "-I", "-B", str(SCRIPT), str(self.root)],
            cwd=self.root.parent, capture_output=True, text=True, check=check, timeout=10
        )

    def summary(self):
        return json.loads(self.run_helper().stdout)

    def test_static_evidence_only(self):
        (self.root / "package.json").write_text(json.dumps({
            "name": "demo", "scripts": {"build": "node build.js", "test": "touch ran"}
        }))
        (self.root / "Makefile").write_text("test:\n\ttouch ran\n")
        (self.root / "README.md").write_text("# Demo\nArchitecture: modules")
        (self.root / "build.js").write_text("throw Error('do not execute')")
        result = self.summary()
        self.assertEqual(result["architecture"][0]["value"], "modules")
        self.assertEqual(result["build"], [{"value": "npm run build", "sources": ["package.json"]}])
        self.assertEqual([v["value"] for v in result["test"]], ["npm test", "make test"])
        self.assertFalse((self.root / "ran").exists())
        self.assertFalse((self.root.parent / "ran").exists())

    def test_invalid_manifest_retains_fallback(self):
        (self.root / "package.json").write_text("{")
        (self.root / "README.md").write_text("# Fallback")
        result = self.summary()
        self.assertIn("Invalid package.json", result["warnings"])
        self.assertEqual(result["name"][0]["value"], "Fallback")

    def test_skips_symlinks_and_large_inputs(self):
        outside = self.root.parent / "external"
        outside.write_text("# Outside")
        (self.root / "README.md").symlink_to(outside)
        (self.root / "Makefile").write_bytes(b"x" * 262145)
        result = self.summary()
        self.assertEqual(result["name"], "unknown")
        self.assertEqual(result["checked"], [])
        self.assertIn("Too large: Makefile", result["warnings"])

    def test_missing_root(self):
        self.root = self.root / "missing"
        result = self.run_helper(check=False)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Expected a project directory", result.stderr)
