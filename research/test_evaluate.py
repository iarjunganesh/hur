import hashlib
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from evaluate import read_json, summarize, validate_cases, HELD_OUT, HERE, SEED, SMOKE


class EvaluationTests(unittest.TestCase):
    def test_cli_writes_reports_only_to_stdout(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "report.json"
            result = subprocess.run(
                [sys.executable, str(HERE / "evaluate.py"), "--keyword-only", "--output", str(output)],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(result.returncode, 2)
            self.assertIn("unrecognized arguments: --output", result.stderr)
            self.assertFalse(output.exists())

    def test_held_out_set_uses_known_policies_and_distinct_queries(self):
        cases = read_json(HELD_OUT)
        validate_cases(cases, read_json(SEED)["policies"], read_json(SMOKE))
        for language in ("en", "sv"):
            group = [case for case in cases if case["language"] == language]
            self.assertEqual(sum(case["expected"] is not None for case in group), 16)
            self.assertEqual(sum(case["expected"] is None for case in group), 4)

    def test_smoke_queries_cannot_enter_held_out_set(self):
        cases = [{"id": "test", "language": "sv", "query": " Semester ", "expected": "P01-SV"}]
        with self.assertRaisesRegex(ValueError, "overlaps"):
            validate_cases(cases, [{"id": "P01-SV", "language": "sv"}], [{"query": "semester"}])

    def test_ranking_and_no_result_use_separate_denominators(self):
        answerable = {"expected": "P01-EN", "keyword": ["P01-SV", "P01-EN"]}
        unanswerable = {"expected": None, "keyword": []}
        metric = summarize([answerable, unanswerable], "keyword")
        self.assertEqual(metric["expected_top_1"], {"numerator": 0, "denominator": 1, "rate": 0})
        self.assertEqual(metric["expected_in_top_3"], {"numerator": 1, "denominator": 1, "rate": 1})
        self.assertEqual(metric["no_result_on_unanswerable"], {"numerator": 1, "denominator": 1, "rate": 1})
        self.assertIsNone(summarize([answerable], "keyword")["no_result_on_unanswerable"]["rate"])

    def test_recorded_report_matches_labels_and_counts(self):
        report = read_json(HERE / "results.json")
        self.assertEqual(report["held_out_sha256"], hashlib.sha256(HELD_OUT.read_bytes()).hexdigest())
        cases = read_json(HELD_OUT)
        rows = report["cases"]
        for case, row in zip(cases, rows, strict=True):
            self.assertEqual({key: row[key] for key in ("id", "language", "expected")},
                             {key: case[key] for key in ("id", "language", "expected")})
        for method in ("keyword", "embedding"):
            self.assertEqual(report["metrics"][method]["all"], summarize(rows, method))
            for language in ("en", "sv"):
                group = [row for row in rows if row["language"] == language]
                self.assertEqual(report["metrics"][method][language], summarize(group, method))


if __name__ == "__main__":
    unittest.main()
