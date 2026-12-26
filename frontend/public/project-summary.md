# Kenya Health Facilities Dashboard

## Summary

The Kenya Health Facilities Dashboard is a public health analytics dashboard for exploring health facility distribution, ownership patterns, service availability, population-adjusted access, county planning priorities, maternal and child health needs, and county cancer reporting across all 47 counties in Kenya.

The project combines a React frontend, a FastAPI backend, a dbt-DuckDB analytics layer, interactive county comparisons, a county map, plain-language county quick-view summaries, and exportable planning reports.

## Live Links

- Frontend: https://kenya-health-dashboard.vercel.app/
- Interactive County Map: https://kenya-health-dashboard.vercel.app/map
- County Explorer: https://kenya-health-dashboard.vercel.app/county-explorer
- Backend API: https://kenya-health-dashboard-api.onrender.com
- API Documentation: https://kenya-health-dashboard-api.onrender.com/docs
- GitHub Repository: https://github.com/arapkirui513-hub/kenya-health-dashboard

## What the Dashboard Helps Users Understand

The dashboard helps users explore:

- Which counties face the biggest clinic and service gaps first (Priority Index)
- How many people share each clinic in a county compared to Kenya's average
- How facility ownership varies between public, private, faith-based, NGO, community, and academic categories
- Which selected health services (FP, IPD, HBC, C-IMCI, ART) are available across counties
- How KDHS 2022 maternal and child health indicators compare against Kenya averages
- How health need and facility access gaps align across counties
- Breast cancer registry notifications (2020 to 2023) and public cancer treatment centres across all 47 counties (NCI-Kenya)
- National hospital bed, disease burden, and public health spending context (KNBS Economic Survey 2026)

## Core Features

- Priority-first landing page with county quick-check dropdown and plain-language risk reasons
- Clickable County Quick-View modal with people-per-clinic ratios, out-of-10 KDHS translations, and county cancer summary
- Collapsed supporting index panels (Access Density, Health Need, Need vs Access Gap, Market Dynamics, County Cancer Reporting & Care)
- National context card comparing KMFL records with KNBS 2026 benchmarks
- Interactive choropleth County Map (`/map`)
- County Explorer side-by-side comparison and printable planning reports (`/county-explorer`)
- Facility Finder with live search, county pre-filtering, pagination, and CSV export
- Tier-filtered and all-47 county Priority Index CSV exports
- Public FastAPI backend with SlowAPI rate limiting and OpenAPI docs

## Technical Stack

Frontend:

- React 19
- Vite 8
- Tailwind CSS 3
- Recharts
- Leaflet / React-Leaflet
- React Router

Backend & Analytics:

- FastAPI (Python 3.12)
- Pandas / NumPy
- SlowAPI rate limiting
- dbt + DuckDB analytics models and parity tests

Infrastructure:

- Vercel frontend deployment
- Render backend deployment (`render.yaml`)
- Committed static JSON snapshots for fast initial loads without waiting for Render cold starts
- GitHub Actions CI (backend unit tests + frontend lint, unit tests, and build)

## Performance & Bundle Notes

- Aggregate pages paint from committed static JSON snapshots without blocking on Render cold starts.
- Route-level code splitting isolates `/map` and `/county-explorer` from the initial landing bundle.
- Facility Finder defers live API calls until scrolled into view or jumped to directly.
- Note: Earlier V5 lazy-loading benchmarks reduced the Dashboard chunk to ~48 kB; the current priority-first landing page renders the Priority Index and quick-view analytics eagerly (~549 kB uncompressed / ~154 kB gzip).

## Project Status

- Frontend: Priority-First V5+ with 47-county NCI-Kenya cancer reporting
- Backend API: v5.0.2
- Operations & onboarding guide: `HANDOVER.md`
- Data dictionary & caveats: `DATA_DICTIONARY.md`
