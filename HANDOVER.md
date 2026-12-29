# Engineering Handover & Operations Runbook

This guide gives a receiving engineer or team everything needed to set up, run, test, update, and deploy the **Kenya Health Facilities Dashboard** independently.

---

## 1. System Overview

The repository contains three cooperating layers:

| Layer | Path | Tech Stack | Hosting | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | `frontend/` | React 19, Vite 8, Tailwind CSS 3, Recharts, Leaflet | Vercel | Priority-first county dashboard, County Explorer, interactive Map, Facility Finder |
| **Backend API** | `backend/` | FastAPI, pandas, SlowAPI, Python 3.12 | Render | Read-only REST API (`/health`, `/facilities`, `/facilities/export`, aggregate endpoints) |
| **Analytics & Lineage** | `analytics_dbt/` | dbt + DuckDB | Local / CI | SQL staging, intermediate, and mart models plus data-quality & parity tests |

**Important architectural note:** Every UI view—including Dashboard, County Explorer, Map, Facility Finder search, and facility CSV export—reads from committed static JSON snapshots (`frontend/src/data/snapshot/*.json`, `frontend/src/data/snapshot/facilities.json`, and `frontend/src/data/county-cancer-data.json`) so visitors never wait for Render's free-tier cold start (~50s). The FastAPI service remains deployed on Render as a standalone documented REST API (`/docs`).

---

## 2. Prerequisites

- **Python:** `3.12.x` (pinned in `.python-version` as `3.12.10`). Do **not** use Python 3.14; `pandas==2.2.2` and `numpy==2.0.2` lack prebuilt wheels for 3.14.
- **Node.js:** `22.x` or `24.x` (CI runs `24.x`) with `npm`.
- **Optional (for dbt analytics layer):** `dbt-duckdb` in a separate Python 3.12 virtual environment (`.venv-dbt/`).

---

## 3. Local Development Quickstart

### 3.1 Backend (FastAPI)

**macOS / Linux:**

```bash
python3.12 -m venv .venv312
source .venv312/bin/activate
pip install -r backend/requirements.txt

# Optional: override allowed CORS origins (comma-separated)
export ALLOWED_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"

# Start API on http://127.0.0.1:8000 (Swagger docs at /docs)
uvicorn main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

**Windows (PowerShell):**

```powershell
py -3.12 -m venv .venv312
.\.venv312\Scripts\Activate.ps1
pip install -r backend\requirements.txt
uvicorn main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### 3.2 Frontend (React + Vite)

```bash
cd frontend
npm ci
npm run dev
# Opens at http://localhost:5173 (reads static snapshots directly; no backend required)
```

---

## 4. Environment Variables

| Service | Variable | Default | Description |
| :--- | :--- | :--- | :--- |
| Backend (Render / local shell) | `ALLOWED_ORIGINS` | `https://kenya-health-dashboard.vercel.app,http://localhost:5173` | Comma-separated list of CORS-allowed origins for the standalone FastAPI service |
| Backend / dbt (optional) | `DBT_DUCKDB_PATH` | `analytics_dbt/kenya_health.duckdb` | Path to built DuckDB file for `mart_national_benchmarks` parity checks |

The frontend no longer requires runtime API environment variables because all pages (including Facility Finder and CSV export) read committed static snapshots.

---

## 5. Testing & Quality Checks

### Backend unit tests (including snapshot & boundary drift checks)

```bash
python -m unittest discover -s backend/tests -t backend -v
```

- `test_snapshot.py` fails if `backend/data/` or `backend/data_loader.py` changed without rerunning `python backend/build_snapshot.py` (covers both the 7 aggregate JSON files and `frontend/src/data/snapshot/facilities.json`).
- `test_map_boundaries.py` verifies every county in the dataset maps cleanly to `frontend/src/data/ken_admin1.json`.
- `test_national_benchmarks.py` verifies seed and DuckDB national benchmark calculations.
- `test_dbt_parity.py` verifies parity between DuckDB marts and `backend/data_loader.py` (automatically runs when `duckdb` is installed and `analytics_dbt/kenya_health.duckdb` exists).

### Frontend lint, unit tests, and production build

```bash
cd frontend
npm run lint
npm test
npm run build
```

### dbt + DuckDB analytics pipeline (optional full parity run)

```bash
python analytics_dbt/scripts/prepare_raw.py
dbt seed --project-dir analytics_dbt --profiles-dir analytics_dbt
dbt run --project-dir analytics_dbt --profiles-dir analytics_dbt
dbt test --project-dir analytics_dbt --profiles-dir analytics_dbt
python -m unittest discover -s backend/tests -t backend -v
```

---

## 6. Data Refresh & Maintenance Procedures

### Updating KMFL, Population, KDHS, or KNBS National Context Data
1. Replace or update the source files in `backend/data/` or `analytics_dbt/data/seeds/national_health_context_2026.csv`.
2. Regenerate all static frontend snapshots (the 7 aggregate files in `frontend/src/data/snapshot/*.json` plus the 10,483-row directory in `frontend/src/data/snapshot/facilities.json`):
   ```bash
   python backend/build_snapshot.py
   ```
3. Run the dbt pipeline (`prepare_raw.py`, `dbt seed`, `dbt run`, `dbt test`), backend drift tests (`python -m unittest discover -s backend/tests -t backend -v`), and frontend tests (`npm --prefix frontend test`) to verify zero drift.
4. Update `DATA_DICTIONARY.md` with new source dates, row counts, and caveats (keep the `"date not recorded"` note in `AppHeader.jsx` unless the facility extract includes an official publication date).

### Updating 47-County NCI-Kenya Cancer Data
- Stored in `frontend/src/data/county-cancer-data.json` (sourced from NCI-Kenya NaCaRe-KE 2020-2023 Breast Cancer Registry and NCI-Kenya Nov 2026 Government Cancer Treatment Centres directory).
- Schema and source caveats are documented in `DATA_DICTIONARY.md` (Section 10).
- After updating, run `npm --prefix frontend test && npm --prefix frontend run build`.

### Rebuilding County Map Boundaries
If `frontend/data-source/ken_admin1.json` is replaced:
```bash
npm --prefix frontend run build:boundaries
```

---

## 7. Deployment Blueprint

### Backend (Render)
Use the committed `render.yaml` blueprint (or configure manually in Render):
- **Root Directory:** `backend`
- **Runtime:** Python `3.12.10`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/health`
- **Environment Variable:** Set `ALLOWED_ORIGINS` to your production frontend origin(s), comma-separated.

### Frontend (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** Vite (`npm run build`, output directory `dist`)
- **Environment Variable:** Set `VITE_API_BASE_URL` to your Render API base URL.
- **CSP Header:** If deploying the backend to a new domain, also update `connect-src` in `frontend/vercel.json`.

---

## 8. Operational Transfer Checklist

Before completing ownership transfer:

- [ ] **GitHub:** Transfer repo ownership or grant Admin access; enable branch protection on `main` requiring `CI / backend` and `CI / frontend` to pass.
- [ ] **Vercel:** Transfer project or connect the new team's Vercel account (`frontend/` root directory, `VITE_API_BASE_URL`, custom domain if applicable).
- [ ] **Render:** Transfer web service or deploy via `render.yaml` (`ALLOWED_ORIGINS` updated to match frontend domain).
- [ ] **CSP check:** Confirm `frontend/vercel.json` `connect-src` includes the live backend origin.
- [ ] **Data refresh owner:** Assign an owner for periodic updates to KMFL, KNBS, KDHS, and NCI-Kenya cancer registry sources.
- [ ] **Cold-start decision:** Decide whether Render free tier (~50s cold start on Facility Finder) is acceptable or upgrade to an always-on instance.
