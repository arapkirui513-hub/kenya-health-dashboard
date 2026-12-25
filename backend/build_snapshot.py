"""Write a static snapshot of the aggregate API responses for the frontend.

The dashboard, map and county explorer show aggregates of the fixed files in
backend/data/. Shipping them with the frontend means those pages render
without waiting for the Render backend to wake up. Facility search and CSV
export still use the live API.

Run after any change to backend/data/ or to data_loader.py:
    python backend/build_snapshot.py
backend/tests/test_snapshot.py fails if the committed files are out of date.
"""

import json
from pathlib import Path

from fastapi.encoders import jsonable_encoder

from data_loader import (
    get_access_density,
    get_county_breakdown,
    get_facility_type_breakdown,
    get_health_need_index,
    get_national_benchmarks,
    get_national_benchmarks_from_seed,
    get_need_access_gap_index,
    get_ownership_breakdown,
    get_planning_priority_index,
    get_service_breakdown,
    get_service_gap_score,
    get_summary,
)

SNAPSHOT_DIR = Path(__file__).resolve().parent.parent / "frontend" / "src" / "data" / "snapshot"


def build_snapshot() -> dict:
    """Return {endpoint name: response body}, built exactly as main.py builds them."""
    national_benchmarks = get_national_benchmarks()
    if national_benchmarks is None:
        national_benchmarks = get_national_benchmarks_from_seed()

    return {
        "dashboard-data": {
            "summary": get_summary(),
            "ownership": get_ownership_breakdown(),
            "facility_types": get_facility_type_breakdown(),
            "counties": get_county_breakdown(),
            "services": get_service_breakdown(),
            "service_gap_scores": get_service_gap_score(),
            "national_benchmarks": national_benchmarks,
        },
        "access-density": get_access_density(),
        "planning-priority-index": get_planning_priority_index(),
        "county-health-needs": get_health_need_index(),
        "need-access-gap-index": get_need_access_gap_index(),
        "counties": get_county_breakdown(),
        "service-gap-score": get_service_gap_score(),
    }


FLOAT_DECIMALS = 9


def _round_floats(value):
    """Round every float, so library-version noise in the last digits
    (e.g. 952.3528427192808 vs ...807) doesn't change the files.
    The UI shows at most 2 decimal places."""
    if isinstance(value, float):
        return round(value, FLOAT_DECIMALS)
    if isinstance(value, dict):
        return {key: _round_floats(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_round_floats(item) for item in value]
    return value


def serialise(data) -> str:
    """Encode like FastAPI does, then write stable, strict JSON.

    allow_nan=False raises ValueError on NaN or Infinity, which the browser's
    JSON parser would reject.
    """
    encoded = _round_floats(jsonable_encoder(data))
    return json.dumps(encoded, allow_nan=False, ensure_ascii=False, indent=2, sort_keys=True) + "\n"


def main() -> None:
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)
    for name, data in build_snapshot().items():
        path = SNAPSHOT_DIR / f"{name}.json"
        path.write_text(serialise(data), encoding="utf-8", newline="\n")
        print(f"wrote {path.relative_to(SNAPSHOT_DIR.parents[3]).as_posix()}")


if __name__ == "__main__":
    main()
