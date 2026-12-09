# Spec: Show the dashboard without waiting for the backend

## Problem

The backend runs on Render's free tier and sleeps after 15 minutes without traffic. The keep-awake GitHub Action never kept it awake: GitHub ran it every 5 to 9 hours, not every 10 minutes, and disabled it for inactivity on 20 November 2026. A visitor who opens the dashboard after a quiet spell sees "Loading dashboard data… the backend is waking up" for 30 to 60 seconds, and many will leave before it loads.

The numbers on the dashboard, the map and the county explorer are aggregates of fixed data files (`backend/data/`). They don't change between visits, so the page shouldn't wait on a server to show them.

## Requirements

1. A script generates a snapshot of every aggregate API response from the same `data_loader.py` functions the API uses. The snapshot is stored as JSON files in `frontend/src/data/snapshot/`.
2. These pages and sections render from the snapshot, with no network request:
   - Dashboard overview (`/dashboard-data`)
   - Access density section (`/access-density`)
   - Planning priority section (`/planning-priority-index`)
   - Health need index section (`/county-health-needs`)
   - Ownership and market dynamics section (`/counties`, `/access-density`)
   - Need vs access gap section (`/need-access-gap-index`)
   - County map (`/counties`)
   - County explorer (`/access-density`, `/counties`, `/service-gap-score`, `/planning-priority-index`, `/county-health-needs`)
3. Facility Finder and CSV export keep using the live API. They search and filter 10,483 facility records, which is not worth shipping to every visitor.
4. When the dashboard opens, the page sends one background request to `/health`. A visitor who scrolls to the Facility Finder then usually finds the backend already awake.
5. While the Facility Finder waits on a sleeping backend, it says so in its own section. The rest of the page stays usable.
6. A test fails if the committed snapshot no longer matches what `data_loader.py` produces, so a data change can't silently leave the site showing old numbers.
7. The public API stays as it is. The case study and README describe it as a feature.

## Acceptance criteria

1. With the backend unreachable (API base pointed at a dead URL), the dashboard overview, the three analysis sections, the map and the county explorer all render full data. None of them shows a loading or error message.
2. Under the same conditions, the Facility Finder shows its own waking-up or error message, and nothing else on the page is affected.
3. On first load, the browser's network log shows no aggregate API requests: only `/health`, and `/facilities` once the Finder is in view.
4. `python backend/build_snapshot.py` regenerates the snapshot. Running it twice in a row produces no git diff.
5. `python -m unittest discover -s backend/tests -t backend` passes, and fails after any change to one value in a snapshot file. (The backend has no pytest dependency, so the tests use the standard library's `unittest`.)
6. `npm run lint` and `npm run build` pass, and the build's main page chunk grows by no more than about 25 KB gzipped.
7. Every snapshot file matches the live API response: identical keys, strings and integers, and floats within 1e-8.

## Edge cases and failure modes

- **Data files change but nobody reruns the script:** the snapshot test fails (requirement 6).
- **JSON key order or float formatting differs between runs:** the script writes sorted keys with fixed indentation, so the output is deterministic.
- **Float results differ between pandas/numpy versions:** they can differ in the 16th significant digit, which would make the drift test fail on one machine and pass on another. The script rounds every float to 9 decimal places, well beyond the 1 or 2 decimals the pages display.
- **NaN in the data:** serialisation uses `allow_nan=False`, so the script fails loudly instead of writing JSON the browser can't parse.
- **Checking the live Finder locally:** the API's CORS list allows only the Vercel domain and `http://localhost:5173`, so a local preview must run on port 5173 to reach it.
- **`/health` ping fails or times out:** this is ignored silently; it only warms the backend.
- **Vercel's catch-all rewrite (`/(.*)` → `/`):** not an issue, because the snapshot is imported into the JavaScript bundle rather than fetched as a separate file.
- **Content-Security-Policy:** unchanged. No new origins are contacted.

## Out of scope

- Moving off Render, paying for an always-on instance, or adding an external uptime pinger.
- Caching Facility Finder results.
- Re-enabling the old keep-awake workflow. It didn't work, and the snapshot makes it unnecessary for everything except the Finder.
- Any change to the API's responses or rate limits.

## Chunks

1. **Snapshot script and drift test** (backend): `build_snapshot.py`, the generated JSON files and `tests/test_snapshot.py`. The test is written first.
2. **Dashboard overview and the analysis sections:** read from the snapshot, add the `/health` warm-up ping, and give the Facility Finder its own waiting message.
3. **County map and county explorer:** read from the snapshot.
4. **Verification:** build, lint, check in a browser with the API unreachable, compare against the live API, and update this spec to match what was built. This found two sections the first draft missed (market dynamics and need vs access gap), which called the API with their own `fetch`; they were converted the same way.
