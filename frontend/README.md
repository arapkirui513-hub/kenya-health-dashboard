# Kenya Health Facilities Dashboard - Frontend

React 19 + Vite 8 + Tailwind CSS 3 frontend for the Kenya Health Facilities Dashboard.

## Quickstart

```bash
cp .env.example .env.local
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

- Aggregate pages (Dashboard, County Explorer, Map) read from committed static snapshots in `src/data/snapshot/*.json` and `src/data/county-cancer-data.json` so initial renders do not wait for the Render API to wake up.
- Live Facility Finder search (`/facilities`) and full facility CSV exports (`/facilities/export`) call `VITE_API_BASE_URL` (defined in `.env.local` or Vercel environment settings; defaults to the public Render API).

See `../HANDOVER.md` for full-stack setup, backend snapshot regeneration, and deployment instructions.
