"""Export backend/data/cleaned_health_facilities_kenya.xlsx to CSV for DuckDB/dbt.

DuckDB reads CSV natively without downloading external Excel extensions.
Run from the repository root before `dbt run`:
    python analytics_dbt/scripts/prepare_raw.py
"""

from pathlib import Path
import sys

import pandas as pd


REPO_ROOT = Path(__file__).resolve().parents[2]
SOURCE_XLSX = REPO_ROOT / "backend" / "data" / "cleaned_health_facilities_kenya.xlsx"
OUTPUT_CSV = REPO_ROOT / "analytics_dbt" / "raw" / "facilities.csv"

REQUIRED_COLUMNS = [
    "Facility Code",
    "Facility Name",
    "County",
    "Province",
    "District",
    "Type",
    "Owner",
    "Facility Category",
    "Ownership Category",
    "Beds",
    "Cots",
    "Operational Status",
    "FP",
    "IPD",
    "HBC",
    "C-IMCI",
    "ART",
]


def prepare_facilities_csv(
    source_path: Path = SOURCE_XLSX,
    output_path: Path = OUTPUT_CSV,
) -> int:
    if not source_path.exists():
        raise FileNotFoundError(f"Facility Excel file not found: {source_path}")

    df = pd.read_excel(source_path)

    missing = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns in facility dataset: {missing}")

    selected = df[REQUIRED_COLUMNS].copy()

    output_path.parent.mkdir(parents=True, exist_ok=True)
    selected.to_csv(output_path, index=False, encoding="utf-8", lineterminator="\n")
    return len(selected)


def main() -> int:
    row_count = prepare_facilities_csv()
    print(f"Exported {row_count} facility rows to {OUTPUT_CSV.relative_to(REPO_ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
