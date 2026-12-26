"""Offline tests for run.py: stream parsing and grading. No API calls."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import run  # noqa: E402


class ParseStreamTest(unittest.TestCase):
    def test_detects_skill_call(self):
        lines = [
            json.dumps({"type": "assistant", "message": {"content": [
                {"type": "tool_use", "name": "Skill", "input": {"skill": "java-code-review"}}]}}),
            json.dumps({"type": "result", "result": "done", "total_cost_usd": 0.01}),
        ]
        text, skills, cost, error = run.parse_stream(lines)
        self.assertEqual((text, skills, cost, error), ("done", ["java-code-review"], 0.01, None))

    def test_no_skill_and_bad_lines(self):
        text, skills, _, _ = run.parse_stream(["not json", json.dumps({"type": "result", "result": "x"})])
        self.assertEqual((text, skills), ("x", []))

    def test_error_result(self):
        _, _, _, error = run.parse_stream([json.dumps({"type": "result", "result": "boom", "is_error": True})])
        self.assertEqual(error, "boom")


class GradeTest(unittest.TestCase):
    def test_counts_bracket_bold_and_lowercase_heading(self):
        text = "### [Critical] SQLi\n**Major**: race\n### 1. Leak (critical)\n### [Minor] naming"
        self.assertEqual(run.count_high(text), 3)

    def test_clean_text_has_no_high(self):
        self.assertEqual(run.count_high("Không có vấn đề nghiêm trọng."), 0)

    def test_min_high_and_must_match(self):
        spec = {"must_match": ["injection"], "min_high": 1}
        passed, _ = run.grade_review("### [Critical] SQL injection", spec)
        self.assertTrue(passed)
        passed, _ = run.grade_review("### [Critical] Leak", spec)
        self.assertFalse(passed)

    def test_max_high_catches_false_positive(self):
        passed, _ = run.grade_review("### [Major] something", {"max_high": 0})
        self.assertFalse(passed)

    def test_empty_output_fails(self):
        self.assertFalse(run.grade_review("   ", {"max_high": 0})[0])

    def test_expectations_match_fixture_files(self):
        cases = Path(run.__file__).resolve().parent / "cases" / "review"
        spec = json.loads((cases / "expectations.json").read_text(encoding="utf-8"))
        self.assertEqual(set(spec), {p.name for p in cases.glob("*.java")})


if __name__ == "__main__":
    unittest.main()
