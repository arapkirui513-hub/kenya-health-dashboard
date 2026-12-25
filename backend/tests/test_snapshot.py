"""Tests for the static API snapshot shipped with the frontend.

Run from the repo root:
    python -m unittest discover -s backend/tests -t backend
"""

import json
import unittest

import build_snapshot


class SnapshotContentTests(unittest.TestCase):
    def test_covers_every_endpoint_the_frontend_reads_without_the_api(self):
        self.assertEqual(
            set(build_snapshot.build_snapshot()),
            {
                "dashboard-data",
                "access-density",
                "planning-priority-index",
                "county-health-needs",
                "need-access-gap-index",
                "counties",
                "service-gap-score",
            },
        )

    def test_dashboard_data_has_the_same_keys_as_the_api_response(self):
        dashboard = build_snapshot.build_snapshot()["dashboard-data"]
        self.assertEqual(
            set(dashboard),
            {
                "summary",
                "ownership",
                "facility_types",
                "counties",
                "services",
                "service_gap_scores",
                "national_benchmarks",
            },
        )

    def test_serialisation_is_deterministic(self):
        snapshot = build_snapshot.build_snapshot()
        first = {name: build_snapshot.serialise(data) for name, data in snapshot.items()}
        second = {name: build_snapshot.serialise(data) for name, data in build_snapshot.build_snapshot().items()}
        self.assertEqual(first, second)

    def test_serialised_output_is_strict_json(self):
        # NaN or Infinity would be valid Python json but break JSON.parse in the browser.
        for name, data in build_snapshot.build_snapshot().items():
            with self.subTest(endpoint=name):
                text = build_snapshot.serialise(data)
                json.loads(text, parse_constant=lambda c: self.fail(f"{name} contains {c}"))

    def test_serialise_rounds_floats_to_nine_decimal_places(self):
        # Different pandas/numpy builds disagree in the 16th significant digit
        # (e.g. 952.3528427192808 vs ...807). Rounding keeps the drift test
        # independent of the machine that runs it.
        self.assertEqual(
            json.loads(build_snapshot.serialise({"a": 952.3528427192808, "b": [1 / 3], "c": 7, "d": True})),
            {"a": 952.352842719, "b": [0.333333333], "c": 7, "d": True},
        )

    def test_serialise_rejects_nan(self):
        with self.assertRaises(ValueError):
            build_snapshot.serialise({"value": float("nan")})


class CommittedSnapshotTests(unittest.TestCase):
    def test_committed_files_match_the_current_data(self):
        """Fails when backend/data changes but build_snapshot.py was not rerun."""
        for name, data in build_snapshot.build_snapshot().items():
            with self.subTest(endpoint=name):
                path = build_snapshot.SNAPSHOT_DIR / f"{name}.json"
                self.assertTrue(path.exists(), f"{path} is missing: run python backend/build_snapshot.py")
                self.assertEqual(
                    path.read_text(encoding="utf-8"),
                    build_snapshot.serialise(data),
                    f"{path.name} is out of date: run python backend/build_snapshot.py",
                )


if __name__ == "__main__":
    unittest.main()
