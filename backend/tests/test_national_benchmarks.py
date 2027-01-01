"""Tests for national_benchmarks wiring in /dashboard-data and data_loader.py.

Run from the repository root:
    python -m unittest discover -s backend/tests -t backend -v
"""

import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from starlette.requests import Request

import data_loader
import main


REPO_ROOT = Path(__file__).resolve().parents[2]
DUCKDB_PATH = Path(
    os.environ.get("DBT_DUCKDB_PATH", str(REPO_ROOT / "analytics_dbt" / "kenya_health.duckdb"))
)
HAS_DUCKDB = importlib.util.find_spec("duckdb") is not None

EXPECTED_FLOAT_FIELDS = {
    "beds_per_1k_pop_2026": 1.96,
    "cots_per_1k_pop_2026": 0.22,
    "beds_and_cots_per_1k_pop_2026": 2.19,
    "combined_public_health_spending_ksh_bn_2025_26": 284.3,
    "public_health_spending_per_capita_ksh": 5242.77,
}

EXPECTED_INT_FIELDS = {
    "population_projection_2026": 54227015,
    "knbs_total_hospital_beds_2025": 106300,
    "knbs_total_hospital_cots_2025": 12200,
    "kmfl_reported_beds": 56597,
    "knbs_referral_facilities_l4_to_l6_2025": 1232,
    "hypertension_cases_2025": 1562124,
    "cancer_annual_new_cases_est": 35867,
}

ALL_EXPECTED_KEYS = set(EXPECTED_FLOAT_FIELDS) | set(EXPECTED_INT_FIELDS)


def _dummy_request(path: str = "/dashboard-data") -> Request:
    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": b"",
        "headers": [],
        "client": ("127.0.0.1", 12345),
        "server": ("testserver", 80),
    }
    return Request(scope)


class NationalBenchmarksTests(unittest.TestCase):
    def _assert_valid_benchmarks(self, benchmarks):
        self.assertIsInstance(benchmarks, dict)
        self.assertEqual(set(benchmarks.keys()), ALL_EXPECTED_KEYS)
        self.assertNotIn("beds_per_1k_pop_2019", benchmarks)
        self.assertNotIn("kmfl_beds_per_1k_pop", benchmarks)

        for key, expected in EXPECTED_FLOAT_FIELDS.items():
            with self.subTest(field=key):
                self.assertIsInstance(benchmarks[key], float)
                self.assertAlmostEqual(benchmarks[key], expected, places=2)

        for key, expected in EXPECTED_INT_FIELDS.items():
            with self.subTest(field=key):
                self.assertIsInstance(benchmarks[key], int)
                self.assertNotIsInstance(benchmarks[key], bool)
                self.assertEqual(benchmarks[key], expected)

    def test_seed_benchmarks_have_expected_keys_types_and_values(self):
        benchmarks = data_loader.get_national_benchmarks_from_seed()
        self._assert_valid_benchmarks(benchmarks)

    @unittest.skipUnless(
        HAS_DUCKDB and DUCKDB_PATH.exists(),
        "Requires duckdb and built analytics_dbt/kenya_health.duckdb.",
    )
    def test_duckdb_benchmarks_match_mart_and_seed_fallback(self):
        duckdb_benchmarks = data_loader.get_national_benchmarks()
        seed_benchmarks = data_loader.get_national_benchmarks_from_seed()

        self._assert_valid_benchmarks(duckdb_benchmarks)
        self.assertEqual(duckdb_benchmarks, seed_benchmarks)

    @unittest.skipUnless(
        HAS_DUCKDB and DUCKDB_PATH.exists(),
        "Requires duckdb and built analytics_dbt/kenya_health.duckdb.",
    )
    def test_dashboard_data_endpoint_includes_national_benchmarks(self):
        payload = main.dashboard_data(_dummy_request())
        self.assertIn("national_benchmarks", payload)
        self._assert_valid_benchmarks(payload["national_benchmarks"])

    def test_missing_duckdb_file_returns_none_gracefully(self):
        missing_path = REPO_ROOT / "analytics_dbt" / "does_not_exist.duckdb"
        self.assertIsNone(data_loader.get_national_benchmarks(duckdb_path=missing_path))

    @unittest.skipUnless(HAS_DUCKDB, "Requires duckdb.")
    def test_missing_mart_table_returns_none_gracefully(self):
        import duckdb

        with tempfile.TemporaryDirectory() as tmpdir:
            empty_db = Path(tmpdir) / "empty.duckdb"
            conn = duckdb.connect(str(empty_db))
            conn.close()
            self.assertIsNone(data_loader.get_national_benchmarks(duckdb_path=empty_db))

    def test_dashboard_data_endpoint_handles_missing_mart_gracefully(self):
        with patch.object(main, "get_national_benchmarks", return_value=None):
            payload = main.dashboard_data(_dummy_request())
        self.assertIn("national_benchmarks", payload)
        self.assertIsNone(payload["national_benchmarks"])
        self.assertIn("summary", payload)


if __name__ == "__main__":
    unittest.main()
