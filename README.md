# Kenya Health Facilities Dashboard

[![CI](https://github.com/arapkirui513-hub/kenya-health-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/arapkirui513-hub/kenya-health-dashboard/actions/workflows/ci.yml)

> **Status:** Live demo · public data (facility records, 2019 census population, KDHS 2022) · planning signals for human review

## Healthcare Planning Intelligence for Facility Access, Service Gaps, and Health Need in Kenya

A full-stack healthcare planning intelligence system that transforms Kenyan health facility, population, ownership, service availability, and KDHS 2022 indicator data into county-level planning insights.

The project helps answer one core question:

```text
To what extent does the county-level distribution of healthcare facilities in Kenya reflect both public health need and healthcare market dynamics?
```

Instead of presenting raw facility records alone, the system turns fragmented public datasets into planning signals that can support county comparison, access review, service-gap analysis, ownership assessment, and health-need prioritization.

---

## Evidence at a Glance

| Claim | Evidence | Type |
|---|---|---|
| The dashboard is publicly reachable | [kenya-health-dashboard.vercel.app](https://kenya-health-dashboard.vercel.app/) returned 200 on 10 Dec 2026 | Live demo |
| The API serves the same data | [`/health`](https://kenya-health-dashboard-api.onrender.com/health) returned 200 on 10 Dec 2026, after a 52 s cold start on Render's free tier | Live demo |
| Aggregates and snapshot stay consistent | 12 backend tests and 14 subtests passing (`pytest`, Python 3.12.10, 10 Dec 2026) | Local verification |
| Index methods are written down | [Planning Priority](docs/PLANNING_PRIORITY_INDEX_METHODOLOGY.md) and [Health Need](docs/HEALTH_NEED_INDEX_METHODOLOGY.md) methodology notes | Documentation |
| Write-up | [Case study on kevinkirui.engineer](https://kevinkirui.engineer/work/kenya-health-dashboard) | Portfolio |

Not claimed: clinical use, official Ministry of Health figures, or validated resource-allocation decisions. The indices rank counties for a planner to examine; they do not decide where services should go.

## Live Project

* Frontend: https://kenya-health-dashboard.vercel.app/
* Interactive Map: https://kenya-health-dashboard.vercel.app/map
* County Explorer: https://kenya-health-dashboard.vercel.app/county-explorer
* Backend API: https://kenya-health-dashboard-api.onrender.com/
* API documentation: https://kenya-health-dashboard-api.onrender.com/docs
* GitHub repository: https://github.com/arapkirui513-hub/kenya-health-dashboard
* Handover & Operations Runbook: [`HANDOVER.md`](HANDOVER.md)

---

## Portfolio Positioning

Primary audience:

```text
Data / Analytics roles
```

Secondary audience:

```text
Health-tech / Digital Health roles
```

Supporting audience:

```text
Full-stack development roles
```

Core portfolio message:

```text
I build health data products that turn messy public datasets into practical planning intelligence.
```

---

## Why This Project Matters

Healthcare facility data is useful, but facility counts alone do not answer planning questions.

A county with many facilities may still face access pressure if its population is large. A county with fewer facilities may depend heavily on one ownership category. A county with better facility density may still show high health need based on maternal care, family planning, teenage pregnancy, or immunization indicators.

This project connects those layers into a planning workflow.

It helps users review:

* Facility distribution by county
* Population-adjusted facility access
* Public, private, faith-based, NGO, community, and academic ownership patterns
* Selected service availability
* ART service access
* County planning priority
* KDHS-based health need
* Side-by-side county comparison
* Printable county planning reports
* CSV exports for further analysis

---

## Key Product Questions

The system supports questions such as:

* Which counties have the most health facilities?
* Which counties have fewer facilities relative to population size?
* Which counties rely more heavily on public facilities?
* Which counties show stronger private healthcare market activity?
* Which counties have faith-based or NGO-supported service delivery?
* Which counties show weaker selected service coverage?
* Which counties should planners review first?
* Which counties show higher KDHS-based health need?
* How do two counties compare across access, ownership, service coverage, planning priority, and health need?

---

## Main Features

### National Dashboard

Provides a national view of facility distribution, ownership patterns, service availability, access density, planning priority, and health need.

### Population-Adjusted Access

Calculates facility access relative to county population using facilities per 100,000 people.

This helps avoid overvaluing raw facility counts.

### Ownership & Market Dynamics

Shows how different provider categories shape healthcare access at county level.

Ownership categories include:

* Public
* Private
* Faith-based
* NGO
* Community
* Academic

## Production Performance Results

The dashboard was optimized for production performance, accessibility, SEO, and lightweight initial loading.

### PageSpeed Insights Results

Latest mobile PageSpeed Insights score:

| Category         | Score |
| ---------------- | ----: |
| Performance      |    95 |
| Accessibility    |   100 |
| Best Practices   |   100 |
| SEO              |   100 |
| Agentic Browsing |   2/3 |

### Before vs After

| Metric         | Before | After |
| -------------- | -----: | ----: |
| Performance    |     56 |    95 |
| Accessibility  |    100 |   100 |
| Best Practices |    100 |   100 |
| SEO            |    100 |   100 |

### What Improved

* Added route-level code splitting for Dashboard, County Explorer, and Map pages.
* Deferred Facility Finder API calls until users scroll near that section or jump to `#facility-finder`.
* Initial V5 lazy-loading pass reduced the Dashboard JavaScript chunk from about 435 kB to about 48 kB; subsequent Priority-First landing page updates (rendering Priority Index eagerly plus the County Quick-View modal and 47-county cancer dataset) place the current Dashboard chunk at ~549 kB (~154 kB gzip).
* Prevented the large MapPage bundle from loading during homepage initial load.

### Evidence

The PageSpeed result is documented in:

* `docs/PERFORMANCE_OPTIMIZATION_NOTE.md`
* `docs/screenshots/pagespeed-after-performance-optimization.png`


### County Planning Priority Index

Ranks counties using planning signals from:

* Access risk
* Service risk
* Ownership risk
* Population pressure

The index produces:

* Priority score
* Priority level
* National rank
* Component risk scores
* Reason flags

### Health Need Index

Uses KDHS 2022 county indicator data to estimate health need across:

* Teenage pregnancy
* Family planning need
* Maternal care gaps
* Child immunization gaps

The index produces:

* Health need score
* Health need level
* Component scores
* Input metrics
* Reason flags

### County Explorer

Allows side-by-side comparison of two counties across:

* Facility access
* Population-adjusted access
* Ownership mix
* Service coverage
* Planning priority
* Health need

### Planning Reports and Exports

V4.0.2 added planning-grade reporting support:

* Printable county comparison report
* Planning Priority CSV export
* Priority-level filters
* Methodology modal
* Improved loading states
* Improved error states
* Improved empty states

---

## Screenshots

### Dashboard Overview & Planning Priority Index (Operational Default)

![Dashboard overview](screenshots/dashboard-overview.png)

### Standalone National Benchmarks & Ownership Breakdown

![Standalone national benchmarks](screenshots/national-benchmarks.png)

### Interactive County Map (Need Score)

![Interactive county map](screenshots/county-map.png)

### County Detail View (Trans Nzoia — Urgent #5)

![County detail view](screenshots/county-detail.png)

### Need vs. Access Gap (KDHS 2022 + Operational Facilities)

![Need vs. Access Gap](screenshots/need-access-gap.png)

### Health Need Index

![Health Need Index](docs/screenshots/v4-0-2-health-need-index.png)

### County Explorer Comparison

![County Explorer comparison](docs/screenshots/v4-0-2-county-explorer-comparison.png)

### Printable County Planning Report

![Printable county planning report](docs/screenshots/v4-0-2-print-report.png)

### Planning Priority CSV Export

![Planning Priority CSV export](docs/screenshots/v4-0-2-csv-export.png)

### API Documentation

![API documentation](docs/screenshots/v4-0-2-api-docs.png)

### Performance Optimization

![Performance Optimization](docs/screenshots/pagespeed-after-performance-optimization.png)

### SEO & Accessibility

![SEO and Accessibility](docs/screenshots/pagespeed-after-seo-accessibility.png)

---

## Data Sources

The project combines:

* Kenya health facility records (KMFL)
* 2019 Kenya county population data (KNBS)
* KDHS 2022 county-level indicator data
* KNBS Economic Survey 2026 national health context benchmarks
* NCI-Kenya 2020-2023 NaCaRe-KE Breast Cancer Registry and Nov 2026 Government Cancer Treatment Centres directory (`frontend/src/data/county-cancer-data.json`)

Data work includes:

* County-name normalization
* Facility ownership grouping
* Service availability parsing
* Population-adjusted density calculations
* County-level indicator integration
* Derived planning index creation
* API-safe output formatting

---

## Methodology Overview

### Population-Adjusted Access

The access layer calculates:

* Total facilities per 100,000 people
* Public facilities per 100,000 people
* ART facilities per 100,000 people

This helps compare counties more fairly than raw facility counts alone.

### County Planning Priority Index

The Planning Priority Index combines:

```text
Priority Score =
  Access Risk * 0.40
+ Service Risk * 0.30
+ Ownership Risk * 0.20
+ Population Pressure * 0.10
```

Priority levels:

```text
High: 70 and above
Medium: 40 to 69.99
Low: below 40
```

Full methodology:

```text
docs/PLANNING_PRIORITY_INDEX_METHODOLOGY.md
```

### Health Need Index

The Health Need Index uses KDHS 2022 county indicators to estimate relative health need.

The current backend calculates component scores for:

* Teenage pregnancy risk
* Family planning need risk
* Maternal care gap risk
* Child immunization gap risk

Full methodology:

```text
docs/HEALTH_NEED_INDEX_METHODOLOGY.md
```

---

## API Endpoints

Key endpoints include:

```text
GET /
GET /health
GET /summary
GET /ownership
GET /facility-types
GET /counties
GET /services
GET /service-gap-score
GET /population
GET /access-density
GET /operational/counties
GET /operational/services
GET /operational/service-gap-score
GET /operational/access-density
GET /planning-priority-index
GET /kdhs-indicators
GET /county-health-needs
GET /health-need-index
GET /need-access-gap-index
GET /facilities
GET /facilities/export
```

API documentation:

```text
https://kenya-health-dashboard-api.onrender.com/docs
```

---

## Architecture

```mermaid
flowchart LR
    subgraph Data["backend/data (public sources)"]
        F[Facility records .xlsx]
        P[2019 county population .csv]
        K[KDHS 2022 indicators .csv]
    end
    Data --> L[data_loader.py<br/>pandas cleaning, indices]
    L --> S[build_snapshot.py]
    S --> J[Static aggregate snapshots<br/>frontend/src/data/snapshot/*.json]
    S --> FJSON[Static facility snapshot<br/>frontend/src/data/snapshot/facilities.json]
    J --> UI[React + Vite dashboard<br/>Vercel]
    FJSON -->|lazy-loaded search & CSV export| UI
    L --> API[FastAPI + SlowAPI<br/>Render free tier · public /docs API]
    T[test_snapshot.py] -. fails if snapshot is stale .-> J
    T -. fails if snapshot is stale .-> FJSON
```

Every dashboard view—including aggregate pages, Facility Finder search, and CSV export—reads from committed static snapshots generated by `backend/build_snapshot.py`, so visitors never wait for Render cold starts. The FastAPI backend remains deployed on Render as a standalone documented REST API (`/docs`).

### Frontend

* React
* Vite
* JavaScript
* Recharts
* CSS

### Backend

* FastAPI
* Python
* pandas
* SlowAPI rate limiting
* CSV export support

### Analytics Layer (dbt + DuckDB)

* `analytics_dbt/` models the source datasets and national health context seed into SQL `staging`, `intermediate`, and `marts` layers using `dbt-duckdb` (local DuckDB, zero external database cost).
* `DATA_DICTIONARY.md` defines every indicator's numerator, denominator, unit, transformation rule, and source limitation.
* `backend/tests/test_dbt_parity.py` verifies parity between the DuckDB marts and `backend/data_loader.py` without changing the deployed FastAPI contract or static frontend snapshots.

```text
backend/data/cleaned_health_facilities_kenya.xlsx (10,483 rows)
    -> analytics_dbt/scripts/prepare_raw.py -> analytics_dbt/raw/facilities.csv
    -> stg_facilities
backend/data/county_population.csv (47 counties, KNBS 2019) -> stg_county_population
backend/data/kdhs_2022_county_indicators.csv (47 counties)  -> stg_kdhs_2022
analytics_dbt/data/seeds/national_health_context_2026.csv   -> stg_national_health_context
    -> int_county_facilities, int_county_access_density,
       int_county_operational_facilities, int_county_operational_access_density,
       int_county_health_need
    -> mart_county_summary, mart_service_gap, mart_health_need,
       mart_planning_priority, mart_need_access_gap, mart_national_benchmarks
```

Run the dbt seed, models, data quality tests, and backend parity tests from the repository root (PowerShell 5.1):

```powershell
python analytics_dbt\scripts\prepare_raw.py
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
dbt seed --project-dir analytics_dbt --profiles-dir analytics_dbt
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
dbt run --project-dir analytics_dbt --profiles-dir analytics_dbt
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
dbt test --project-dir analytics_dbt --profiles-dir analytics_dbt
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python -m unittest discover -s backend/tests -t backend -v
```

### Local Development Quickstart

Requires **Python 3.12** (see `.python-version`) and **Node.js 22+**.

```bash
# 1. Backend API (optional for frontend dev; Swagger docs at http://127.0.0.1:8000/docs)
python3.12 -m venv .venv312
source .venv312/bin/activate
pip install -r backend/requirements.txt
uvicorn main:app --app-dir backend --reload --host 127.0.0.1 --port 8000

# 2. Frontend (http://localhost:5173 — reads static snapshots directly)
cd frontend
npm ci
npm run dev
```

### Regenerating Static Snapshots

After editing any file in `backend/data/` or `backend/data_loader.py`, regenerate all 7 aggregate snapshots (`frontend/src/data/snapshot/*.json`) and the compact 10,483-row facility directory snapshot (`frontend/src/data/snapshot/facilities.json`), then run both drift and parity tests:

```bash
python backend/build_snapshot.py
python -m unittest discover -s backend/tests -t backend -v
npm --prefix frontend test
```

See [`HANDOVER.md`](HANDOVER.md) for Windows PowerShell commands, environment variables (`ALLOWED_ORIGINS`), deployment blueprints, and operational transfer steps.

### Deployment

* Frontend: Vercel (`frontend/vercel.json`)
* Backend: Render (`render.yaml`)
* API docs: FastAPI OpenAPI / Swagger UI

---

## Version Progression

### V1 – Core Dashboard Foundation

Answered:

```text
Where are Kenya’s health facilities, and how are they distributed?
```

Included:

* Facility distribution dashboard
* County-level facility counts
* Ownership analysis
* Service availability
* ART service gap analysis
* Facility search and filters
* CSV export
* FastAPI backend
* React frontend
* Public deployment

### V2 – Population-Adjusted Access and Market Dynamics

Answered:

```text
Are facilities distributed according to population and ownership patterns?
```

Included:

* County population dataset
* Population-adjusted facility access
* County Explorer
* Side-by-side county comparison
* County Insight Brief
* Ownership & Market Dynamics section
* Mobile polish
* Backend security improvements

### V3 – County Planning Priority Index

Answered:

```text
Which counties should planners pay attention to first?
```

Included:

* Planning priority endpoint
* Access risk scoring
* Service risk scoring
* Ownership risk scoring
* Population pressure scoring
* Priority levels
* Reason flags
* Planning Priority dashboard section

### V4 – Health Need Index

Answered:

```text
Which counties show higher health need based on KDHS 2022 indicators?
```

Included:

* KDHS 2022 county indicator layer
* Health Need Index
* Health need levels
* Component scores
* Reason flags
* Health Need dashboard section
* County Explorer health-need comparison

### V4.0.2 – Planning Report Polish

Answered:

```text
Can users export, explain, and share the planning insights?
```

Included:

* Planning-grade County Explorer print report
* Planning Priority CSV export
* Priority-level filters
* Methodology modal
* Improved loading states
* Improved error states
* Improved empty states

### V5 – Need-Access Gap Intelligence

**Status:** Released (Frontend V5 • Backend API v5.0.2)

V5 extends the Kenya Health Facilities Dashboard with a **Need vs Access Gap** layer that combines healthcare need indicators with service access metrics to identify counties where healthcare demand is high relative to available services.

Key additions include:

* Need vs Access Gap Index
* County intervention prioritization
* County Explorer integration
* Backend API support (`/need-access-gap-index`)
* Frontend visualization and interpretation
* Public portfolio release (live demo)

See `docs/V5_PRODUCTION_PORTFOLIO_RELEASE.md` for implementation details and release notes.

---

## Documentation

* Engineering handover & operations runbook: `HANDOVER.md`
* Consolidated data dictionary: `DATA_DICTIONARY.md`
* V1 completion report: `docs/V1_COMPLETION_REPORT.md`
* V2 completion report: `docs/V2_COMPLETION_REPORT.md`
* V3 completion report: `docs/V3_COMPLETION_REPORT.md`
* V4 completion report: `docs/V4_COMPLETION_REPORT.md`
* V4.0.2 completion report: `docs/V4_0_2_COMPLETION_REPORT.md`
* V5 production release: `docs/V5_PRODUCTION_PORTFOLIO_RELEASE.md`
* Security review: `docs/SECURITY_REVIEW.md`
* Planning Priority methodology: `docs/PLANNING_PRIORITY_INDEX_METHODOLOGY.md`
* Health Need methodology: `docs/HEALTH_NEED_INDEX_METHODOLOGY.md`

---

## What This Project Demonstrates

This project demonstrates applied data and product skills across:

* Public dataset cleaning
* Healthcare analytics
* County-level planning analysis
* Feature engineering
* Index design
* API development
* Frontend data storytelling
* Documentation
* Deployment
* Planning workflow design

It shows how messy public health data can become a practical product layer for review, comparison, and planning.

---

## Known Limitations

1. **Cold starts on the standalone public API.** The FastAPI backend runs on Render's free tier; the first direct API request after idle took 52 s on 10 Dec 2026. The Vercel dashboard UI—including Facility Finder search and CSV export—reads from committed static snapshots and does not wait on Render.
2. **Data is a fixed snapshot of public sources.** The facility extract's collection date is not recorded; population is the 2019 census and maternal/child indicators are KDHS 2022. Figures do not update unless the files in `backend/data/` are replaced and the snapshots rebuilt via `python backend/build_snapshot.py`.
3. **Indices are designed, not validated.** The Planning Priority, Health Need and Need vs Access Gap indices use documented, hand-chosen weights. They have not been tested against health outcomes or reviewed by county planners.
4. **Facility records may be incomplete or out of date.** Facility counts and service flags depend on the source registry, which can miss closures, new facilities or service changes.
5. **Python version.** The pinned backend dependencies (pandas 2.2.2, numpy 2.0.2) install on Python 3.12 but not on 3.14, which has no prebuilt wheels for them.



