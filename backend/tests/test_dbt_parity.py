"""Parity tests verifying analytics_dbt DuckDB marts match backend/data_loader.py.

Run from the repository root after `prepare_raw.py` and `dbt run`:
    python -m unittest discover -s backend/tests -t backend -v
"""

import importlib.util
from pathlib import Path
import unittest

import data_loader
from utils import normalize_county_name


REPO_ROOT = Path(__file__).resolve().parents[2]
DUCKDB_PATH = REPO_ROOT / "analytics_dbt" / "kenya_health.duckdb"
HAS_DUCKDB = importlib.util.find_spec("duckdb") is not None


@unittest.skipUnless(
    HAS_DUCKDB and DUCKDB_PATH.exists(),
    "Requires duckdb and built analytics_dbt/kenya_health.duckdb (run prepare_raw.py and dbt run).",
)
class DbtParityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import duckdb

        cls.conn = duckdb.connect(str(DUCKDB_PATH), read_only=True)

    @classmethod
    def tearDownClass(cls):
        cls.conn.close()

    def _query_by_county(self, table_name: str) -> dict[str, dict]:
        cursor = self.conn.execute(f"select * from main.{table_name}")
        columns = [desc[0] for desc in cursor.description]
        rows = cursor.fetchall()
        return {
            row[columns.index("county")]: dict(zip(columns, row))
            for row in rows
        }

    def test_county_summary_and_access_density_parity(self):
        mart = self._query_by_county("mart_county_summary")
        self.assertEqual(len(mart), 47)

        for item in data_loader.get_county_breakdown():
            county = normalize_county_name(item["county"])
            row = mart[county]
            with self.subTest(county=county):
                self.assertEqual(row["province"], item["province"])
                self.assertEqual(row["total_facilities"], item["total"])
                self.assertEqual(row["public_facilities"], item["public"])
                self.assertEqual(row["private_facilities"], item["private"])
                self.assertEqual(row["faith_based_facilities"], item["faith_based"])
                self.assertEqual(row["ngo_facilities"], item["ngo"])
                self.assertEqual(row["community_facilities"], item["community"])
                self.assertEqual(row["academic_facilities"], item["academic"])

        for item in data_loader.get_access_density():
            county = normalize_county_name(item["county"])
            row = mart[county]
            with self.subTest(county=county, layer="access_density"):
                self.assertEqual(row["population_2019"], item["population_2019"])
                self.assertAlmostEqual(
                    row["facilities_per_100k_population"],
                    item["facilities_per_100k_population"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["public_facilities_per_100k_population"],
                    item["public_facilities_per_100k_population"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["art_facilities_per_100k_population"],
                    item["art_facilities_per_100k_population"],
                    delta=0.011,
                )

    def test_service_gap_parity(self):
        mart = self._query_by_county("mart_service_gap")
        self.assertEqual(len(mart), 47)

        for item in data_loader.get_service_gap_score():
            county = normalize_county_name(item["county"])
            row = mart[county]
            with self.subTest(county=county):
                self.assertEqual(row["total_facilities"], item["total"])
                for field in (
                    "fp_coverage",
                    "ipd_coverage",
                    "hbc_coverage",
                    "c_imci_coverage",
                    "art_coverage",
                    "coverage_score",
                ):
                    self.assertAlmostEqual(row[field], item[field], delta=0.11)

    def test_health_need_index_parity(self):
        mart = self._query_by_county("mart_health_need")
        self.assertEqual(len(mart), 47)

        for item in data_loader.get_health_need_index():
            county = normalize_county_name(item["county"])
            row = mart[county]
            with self.subTest(county=county):
                self.assertEqual(row["health_need_level"], item["health_need_level"])
                self.assertAlmostEqual(
                    row["health_need_score"], item["health_need_score"], delta=0.011
                )
                for field, value in item["component_scores"].items():
                    self.assertAlmostEqual(row[field], value, delta=0.011)

    def test_planning_priority_index_parity(self):
        mart = self._query_by_county("mart_planning_priority")
        self.assertEqual(len(mart), 47)

        python_items = data_loader.get_planning_priority_index()
        self.assertEqual(len(python_items), 47)

        # Confirm strict Operational-only filtering (9,531 rows; 952 excluded)
        self.assertEqual(
            sum(item["input_metrics"]["operational_facilities"] for item in python_items),
            9531,
        )
        self.assertEqual(
            sum(row["operational_facilities"] for row in mart.values()),
            9531,
        )

        # Confirm Urgent (5) / Medium (38) / Lower (4) and exact Urgent five
        tier_counts = {"High": 0, "Medium": 0, "Low": 0}
        for item in python_items:
            tier_counts[item["priority_level"]] += 1
        self.assertEqual(tier_counts, {"High": 5, "Medium": 38, "Low": 4})
        self.assertEqual(
            [item["county"] for item in python_items if item["priority_level"] == "High"],
            ["Bomet", "Mombasa", "Kiambu", "Mandera", "Trans Nzoia"],
        )

        for rank, item in enumerate(python_items, start=1):
            county = normalize_county_name(item["county"])
            row = mart[county]
            with self.subTest(county=county):
                self.assertEqual(row["national_rank"], rank)
                self.assertEqual(row["priority_level"], item["priority_level"])
                self.assertEqual(
                    row["operational_facilities"],
                    item["input_metrics"]["operational_facilities"],
                )
                self.assertAlmostEqual(
                    row["priority_score"], item["priority_score"], delta=0.02
                )
                for field, value in item["component_scores"].items():
                    self.assertAlmostEqual(row[field], value, delta=0.02)
                self.assertAlmostEqual(
                    row["facilities_per_100k_population"],
                    item["input_metrics"]["facilities_per_100k"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["public_facilities_per_100k_population"],
                    item["input_metrics"]["public_facilities_per_100k"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["art_facilities_per_100k_population"],
                    item["input_metrics"]["art_facilities_per_100k"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["coverage_score"],
                    item["input_metrics"]["coverage_score"],
                    delta=0.11,
                )
                self.assertAlmostEqual(
                    row["public_share_pct"],
                    item["input_metrics"]["public_share"],
                    delta=0.02,
                )
                self.assertAlmostEqual(
                    row["private_share_pct"],
                    item["input_metrics"]["private_share"],
                    delta=0.02,
                )
                self.assertAlmostEqual(
                    row["faith_ngo_share_pct"],
                    item["input_metrics"]["faith_ngo_share"],
                    delta=0.02,
                )

    def test_need_access_gap_index_parity(self):
        mart = self._query_by_county("mart_need_access_gap")
        self.assertEqual(len(mart), 47)

        python_items = data_loader.get_need_access_gap_index()
        self.assertEqual(len(python_items), 47)

        # Confirm tier counts (High: 1, Moderate: 42, Lower: 4) and expected boundary counties
        tier_counts = {
            "High Gap Concern": 0,
            "Moderate Gap Concern": 0,
            "Lower Gap Concern": 0,
        }
        for item in python_items:
            tier_counts[item["gap_level"]] += 1
        self.assertEqual(
            tier_counts,
            {
                "High Gap Concern": 1,
                "Moderate Gap Concern": 42,
                "Lower Gap Concern": 4,
            },
        )
        self.assertEqual(
            [item["county"] for item in python_items if item["gap_level"] == "High Gap Concern"],
            ["Mandera"],
        )
        self.assertEqual(
            [item["county"] for item in python_items if item["gap_level"] == "Lower Gap Concern"],
            ["Kirinyaga", "Embu", "Tharaka Nithi", "Nyeri"],
        )

        # Confirm exact rank order parity against DuckDB mart
        mart_ordered_counties = [
            row[0]
            for row in self.conn.execute(
                "select county from main.mart_need_access_gap order by need_access_gap_score desc, county asc"
            ).fetchall()
        ]
        python_ordered_counties = [
            normalize_county_name(item["county"]) for item in python_items
        ]
        self.assertEqual(mart_ordered_counties, python_ordered_counties)

        for item in python_items:
            county = normalize_county_name(item["county"])
            row = mart[county]
            with self.subTest(county=county):
                self.assertEqual(row["gap_level"], item["gap_level"])
                self.assertAlmostEqual(
                    row["need_access_gap_score"],
                    item["need_access_gap_score"],
                    delta=0.02,
                )
                for field, value in item["component_scores"].items():
                    self.assertAlmostEqual(row[field], value, delta=0.02)
                for field, value in item["input_metrics"].items():
                    self.assertAlmostEqual(row[field], value, delta=0.02)

    def test_operational_county_access_and_service_parity(self):
        op_fac = self._query_by_county("int_county_operational_facilities")
        op_dens = self._query_by_county("int_county_operational_access_density")
        self.assertEqual(len(op_fac), 47)
        self.assertEqual(len(op_dens), 47)

        counties = data_loader.get_operational_county_breakdown()
        self.assertEqual(sum(item["operational_facilities"] for item in counties), 9531)
        for item in counties:
            county = normalize_county_name(item["county"])
            row = op_fac[county]
            with self.subTest(county=county, layer="operational_counties"):
                self.assertEqual(row["total_facilities"], item["operational_facilities"])
                self.assertEqual(row["public_facilities"], item["public"])
                self.assertEqual(row["private_facilities"], item["private"])
                self.assertEqual(row["faith_based_facilities"], item["faith_based"])
                self.assertEqual(row["ngo_facilities"], item["ngo"])
                self.assertEqual(row["community_facilities"], item["community"])
                self.assertEqual(row["academic_facilities"], item["academic"])

        density = data_loader.get_operational_access_density()
        self.assertEqual(sum(item["operational_facilities"] for item in density), 9531)
        for item in density:
            county = normalize_county_name(item["county"])
            row = op_dens[county]
            with self.subTest(county=county, layer="operational_access_density"):
                self.assertEqual(row["total_facilities"], item["operational_facilities"])
                self.assertEqual(row["population_2019"], item["population_2019"])
                self.assertAlmostEqual(
                    row["facilities_per_100k_population"],
                    item["facilities_per_100k_population"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["public_facilities_per_100k_population"],
                    item["public_facilities_per_100k_population"],
                    delta=0.011,
                )
                self.assertAlmostEqual(
                    row["art_facilities_per_100k_population"],
                    item["art_facilities_per_100k_population"],
                    delta=0.011,
                )

        services = data_loader.get_operational_service_breakdown()
        for item in services:
            county = normalize_county_name(item["county"])
            row = op_fac[county]
            with self.subTest(county=county, layer="operational_services"):
                self.assertEqual(row["total_facilities"], item["operational_facilities"])
                self.assertEqual(row["fp_facilities"], item["fp"])
                self.assertEqual(row["ipd_facilities"], item["ipd"])
                self.assertEqual(row["hbc_facilities"], item["hbc"])
                self.assertEqual(row["c_imci_facilities"], item["c_imci"])
                self.assertEqual(row["art_facilities"], item["art"])

        service_gaps = data_loader.get_operational_service_gap_score()
        for item in service_gaps:
            county = normalize_county_name(item["county"])
            row = op_fac[county]
            with self.subTest(county=county, layer="operational_service_gap"):
                self.assertEqual(row["total_facilities"], item["operational_facilities"])
                for field in (
                    "fp_coverage",
                    "ipd_coverage",
                    "hbc_coverage",
                    "c_imci_coverage",
                    "art_coverage",
                    "coverage_score",
                ):
                    self.assertAlmostEqual(row[field], item[field], delta=0.011)


if __name__ == "__main__":
    unittest.main()
