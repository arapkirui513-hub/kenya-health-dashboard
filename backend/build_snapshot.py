"""Write static snapshots of the API responses for the frontend.

The dashboard, map, county explorer, and Facility Finder all show views of the
fixed files in backend/data/. Shipping aggregate snapshots and the compact
facility directory in frontend/src/data/snapshot/ (where Vite serves
facilities.json as a lazy-loaded, content-hashed static asset) means every page
renders and searches without waiting for the Render backend to wake up, and a
new deploy can never serve a stale facilities snapshot. The Render FastAPI
service remains available as a standalone documented REST API.

Run after any change to backend/data/ or to data_loader.py:
    python backend/build_snapshot.py
backend/tests/test_snapshot.py fails if any committed snapshot file is out of
date.
"""

import json
from pathlib import Path

from fastapi.encoders import jsonable_encoder

from data_loader import (
    OUTPUT_FACILITY_COLUMNS,
    OUTPUT_FACILITY_RENAME_MAP,
    get_access_density,
    get_county_breakdown,
    get_facilities,
    get_facility_type_breakdown,
    get_health_need_index,
    get_national_benchmarks,
    get_national_benchmarks_from_seed,
    get_need_access_gap_index,
    get_operational_access_density,
    get_operational_county_breakdown,
    get_operational_service_breakdown,
    get_operational_service_gap_score,
    get_ownership_breakdown,
    get_planning_priority_index,
    get_service_breakdown,
    get_service_gap_score,
    get_summary,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
SNAPSHOT_DIR = REPO_ROOT / "frontend" / "src" / "data" / "snapshot"
FACILITIES_SNAPSHOT_PATH = SNAPSHOT_DIR / "facilities.json"
FACILITY_COLUMNS = [OUTPUT_FACILITY_RENAME_MAP[col] for col in OUTPUT_FACILITY_COLUMNS]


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
            "operational_counties": get_operational_county_breakdown(),
            "operational_services": get_operational_service_breakdown(),
            "operational_service_gap_scores": get_operational_service_gap_score(),
            "national_benchmarks": national_benchmarks,
        },
        "access-density": get_access_density(),
        "operational-access-density": get_operational_access_density(),
        "planning-priority-index": get_planning_priority_index(),
        "county-health-needs": get_health_need_index(),
        "need-access-gap-index": get_need_access_gap_index(),
        "counties": get_county_breakdown(),
        "operational-counties": get_operational_county_breakdown(),
        "service-gap-score": get_service_gap_score(),
        "operational-service-gap-score": get_operational_service_gap_score(),
    }


def build_facilities_snapshot() -> dict:
    """Return all facility records in a compact {columns, rows} layout matching /facilities."""
    rows = []
    page = 1
    page_size = 100
    while True:
        payload = get_facilities(page=page, page_size=page_size)
        batch = payload["results"]
        if not batch:
            break
        for record in batch:
            rows.append([record[col] for col in FACILITY_COLUMNS])
        if len(rows) >= payload["total"]:
            break
        page += 1

    return {
        "columns": list(FACILITY_COLUMNS),
        "rows": rows,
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


def serialise_compact(data) -> str:
    """Write deterministic, strict, compact JSON for large lazy-loaded snapshots."""
    encoded = _round_floats(jsonable_encoder(data))
    return json.dumps(encoded, allow_nan=False, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n"


def main() -> None:
    SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)
    for name, data in build_snapshot().items():
        path = SNAPSHOT_DIR / f"{name}.json"
        path.write_text(serialise(data), encoding="utf-8", newline="\n")
        print(f"wrote {path.relative_to(REPO_ROOT).as_posix()}")

    FACILITIES_SNAPSHOT_PATH.parent.mkdir(parents=True, exist_ok=True)
    FACILITIES_SNAPSHOT_PATH.write_text(
        serialise_compact(build_facilities_snapshot()),
        encoding="utf-8",
        newline="\n",
    )
    print(f"wrote {FACILITIES_SNAPSHOT_PATH.relative_to(REPO_ROOT).as_posix()}")


if __name__ == "__main__":
    main()
