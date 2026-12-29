# Kenya Health Facilities Dashboard - Frontend

React 19 + Vite 8 + Tailwind CSS 3 frontend for the Kenya Health Facilities Dashboard.

## Quickstart

```bash
npm ci
npm run dev
```

The dev server starts at `http://localhost:5173`.

## Available Scripts

- `npm run dev` - Start local Vite development server
- `npm run lint` - Run ESLint across the frontend codebase
- `npm test` - Run Vitest unit tests
- `npm run build` - Build production bundle into `dist/` (source maps disabled)
- `npm run preview` - Serve the production build locally
- `npm run build:boundaries` - Rebuild simplified county GeoJSON boundaries from `data-source/ken_admin1.json`

## Data Architecture

- Aggregate pages (Dashboard, County Explorer, Map) read from committed static snapshots in `src/data/snapshot/*.json` and `src/data/county-cancer-data.json`.
- Facility Finder search, filtering, sorting, pagination, and CSV export lazy-load the committed compact snapshot `src/data/snapshot/facilities.json` (~158 KiB gzipped, emitted by Vite as a content-hashed `/assets/facilities-<hash>.json` file) on demand with zero runtime dependency on the Render backend.
- After editing `backend/data/` or `backend/data_loader.py`, regenerate all snapshots from the repository root with `python backend/build_snapshot.py` and run `python -m unittest discover -s backend/tests -t backend -v`.

See `../HANDOVER.md` for full-stack setup, snapshot regeneration, and deployment instructions.
