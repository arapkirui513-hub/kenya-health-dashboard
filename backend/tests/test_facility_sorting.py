"""Tests for facility sorting in backend/data_loader.py and backend/main.py.

Run from the repository root:
    python -m unittest discover -s backend/tests -t backend -v
"""

import asyncio
import json
import unittest
from urllib.parse import urlencode

import data_loader
import main


def _asgi_get(path: str, params: dict | None = None) -> tuple[int, dict]:
    """Invoke the FastAPI ASGI app directly without requiring httpx."""
    query_string = urlencode(params or {}).encode("utf-8")
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": query_string,
        "headers": [(b"accept", b"application/json")],
        "client": ("127.0.0.1", 12345),
        "server": ("testserver", 80),
    }

    status_code = 500
    body_chunks: list[bytes] = []

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message):
        nonlocal status_code
        if message["type"] == "http.response.start":
            status_code = message["status"]
        elif message["type"] == "http.response.body":
            body_chunks.append(message.get("body", b""))

    asyncio.run(main.app(scope, receive, send))
    raw_body = b"".join(body_chunks).decode("utf-8")
    return status_code, json.loads(raw_body) if raw_body else {}


class FacilitySortingTests(unittest.TestCase):
    def test_sort_by_facility_name_asc_and_desc(self):
        asc_resp = data_loader.get_facilities(
            county="Nairobi", page=1, page_size=25, sort_by="facility_name", sort_dir="asc"
        )
        desc_resp = data_loader.get_facilities(
            county="Nairobi", page=1, page_size=25, sort_by="facility_name", sort_dir="desc"
        )

        asc_names = [row["facility_name"].lower() for row in asc_resp["results"]]
        desc_names = [row["facility_name"].lower() for row in desc_resp["results"]]

        self.assertGreater(len(asc_names), 5)
        self.assertEqual(asc_names, sorted(asc_names))
        self.assertEqual(desc_names, sorted(desc_names, reverse=True))
        self.assertNotEqual(asc_names[0], desc_names[0])

    def test_sort_by_county_asc_and_desc(self):
        asc_resp = data_loader.get_facilities(
            page=1, page_size=20, sort_by="county", sort_dir="asc"
        )
        desc_resp = data_loader.get_facilities(
            page=1, page_size=20, sort_by="county", sort_dir="desc"
        )

        asc_counties = [row["county"].lower() for row in asc_resp["results"]]
        desc_counties = [row["county"].lower() for row in desc_resp["results"]]

        self.assertEqual(asc_counties, sorted(asc_counties))
        self.assertEqual(desc_counties, sorted(desc_counties, reverse=True))
        self.assertEqual(asc_counties[0], "baringo")
        self.assertEqual(desc_counties[0], "west pokot")

    def test_sort_by_beds_numeric_across_pages(self):
        page1 = data_loader.get_facilities(
            page=1, page_size=10, sort_by="beds", sort_dir="desc"
        )
        page2 = data_loader.get_facilities(
            page=2, page_size=10, sort_by="beds", sort_dir="desc"
        )

        beds_p1 = [float(row["beds"] or 0) for row in page1["results"]]
        beds_p2 = [float(row["beds"] or 0) for row in page2["results"]]

        self.assertEqual(beds_p1, sorted(beds_p1, reverse=True))
        self.assertEqual(beds_p2, sorted(beds_p2, reverse=True))
        # Numeric ordering (not string ordering) across full dataset pagination.
        self.assertGreater(beds_p1[0], 500)
        self.assertGreaterEqual(beds_p1[-1], beds_p2[0])

        asc_beds = [
            float(row["beds"] or 0)
            for row in data_loader.get_facilities(
                county="Nairobi", page=1, page_size=15, sort_by="beds", sort_dir="asc"
            )["results"]
        ]
        self.assertEqual(asc_beds, sorted(asc_beds))

    def test_unknown_sort_column_falls_back_to_default_order(self):
        default_resp = data_loader.get_facilities(page=1, page_size=10)
        unknown_resp = data_loader.get_facilities(
            page=1, page_size=10, sort_by="invalid_column", sort_dir="desc"
        )
        self.assertEqual(default_resp["results"], unknown_resp["results"])

    def test_facilities_endpoint_validates_sort_query_params(self):
        status, payload = _asgi_get(
            "/facilities",
            {"county": "Nairobi", "page_size": 5, "sort_by": "beds", "sort_dir": "desc"},
        )
        self.assertEqual(status, 200)
        beds = [float(row["beds"] or 0) for row in payload["results"]]
        self.assertEqual(beds, sorted(beds, reverse=True))

        bad_col_status, _ = _asgi_get("/facilities", {"sort_by": "district"})
        self.assertEqual(bad_col_status, 422)

        bad_dir_status, _ = _asgi_get(
            "/facilities", {"sort_by": "beds", "sort_dir": "sideways"}
        )
        self.assertEqual(bad_dir_status, 422)


if __name__ == "__main__":
    unittest.main()
