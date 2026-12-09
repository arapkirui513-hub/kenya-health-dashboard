# Spec: Make the county map load quickly

## Problem

The county map page imports `frontend/src/data/ken_admin1.json`, a 4.6 MB county boundary file. It is bundled into the map page's JavaScript, which is 4.2 MB (1.5 MB compressed), so the map shows "Loading page..." for about 20 seconds on a typical connection. The file is far more detailed than a 47-county map at country zoom needs: 107,059 points, coordinates with 15 decimal places, and 21 properties per county when the map reads one (`adm1_name`).

## Requirements

1. A script produces a simplified boundary file from the original, and is committed so the file can be regenerated.
   - It simplifies shapes while keeping neighbouring counties' shared borders aligned, so no gaps or overlaps appear between counties.
   - It rounds coordinates to 5 decimal places (about 1 m).
   - It keeps only the `adm1_name` property.
2. The original file moves out of `frontend/src/` into a source folder (`frontend/data-source/`), so it is no longer bundled.
3. The map page imports the simplified file, which keeps the original's path (`frontend/src/data/ken_admin1.json`), so `MapPage.jsx` is unchanged. No change to how the map looks or behaves.
4. A test (`backend/tests/test_map_boundaries.py`, run with the existing `unittest` suite) checks the simplified file:
   - It has 47 counties, and every county in the dashboard snapshot (`counties.json`) matches exactly one boundary by name, using the same name normalisation as the map.
   - Every polygon ring is closed and has at least 4 points.
   - Only `adm1_name` is kept, and coordinates have at most 5 decimals.
   - The file is under 300 KB.
5. The Google AdSense script is removed from `frontend/index.html`. The site's Content-Security-Policy already blocks it, so it only adds a console error on every page and shows no ads. There are no ad slots or `ads.txt` to remove.

## Acceptance criteria

1. The map page's JavaScript chunk is under 300 KB uncompressed (from 4.2 MB).
2. In a browser, `/map` shows the map and county data within 3 seconds on the local preview, with no console errors.
3. Clicking or hovering a county still shows that county's data, checked on Nairobi, Mombasa, Turkana and one small county (e.g. Vihiga).
4. Side-by-side screenshots of the map before and after show no visible gaps between counties and recognisably the same shapes at the default zoom.
5. The new test passes, and fails if a county boundary is removed or renamed.
6. Lint and build pass.
7. Running the script twice produces no diff.
8. No page requests any `googlesyndication`, `doubleclick` or `adtrafficquality` URL, and the CSP console error is gone.

## Edge cases and failure modes

- **Simplifying each county on its own:** this would pull shared borders apart and leave slivers between counties. The script uses a topology-aware simplifier (mapshaper) to avoid this.
- **Small counties collapsing:** heavy simplification can reduce a small county to a sliver or remove it. The script keeps every shape (`keep-shapes`), and the test checks all 47 remain.
- **Name changes:** if a renamed property broke matching, counties would show no data and be coloured grey. The name test catches this.
- **Zooming in:** borders will look smoother than the original at high zoom. That's acceptable for a county-level choropleth.

## Out of scope

- Changing the map's colours, legend, interactions or tile layer.
- Loading the boundaries as a separate file instead of bundling them.
- Changes to any other page, apart from removing the AdSense script.
- Closing the AdSense account itself. That's done in the AdSense dashboard, not in this repo.

## As built

- `npm run build:boundaries` runs mapshaper: `-filter-fields adm1_name -simplify 6% keep-shapes`, output with `precision=0.00001`. 6% was picked after comparing 2%, 4%, 6% and 10% (51 KB, 91 KB, 131 KB and 209 KB). It keeps small counties recognisable while staying well under the limit.
- Result: 107,059 points down to 6,511, and the file down from 4.6 MB to 131 KB. The map page chunk went from 4,240 KB (1,535 KB gzipped) to 285 KB (92 KB gzipped). Most of what remains is Leaflet.
- Checked in a browser on the local preview: the map shows in under 1 second, clicking each of the 47 boundaries opens a different county (including Nairobi, Mombasa, Turkana and Vihiga), there are no console errors, and there are no ad requests.

## Chunks

1. **Test first:** write the boundary file test against the current file. It should fail on the size, property and decimals checks.
2. **Script and simplified file:** add mapshaper as a dev dependency and the script (`npm run build:boundaries`), move the original to `frontend/data-source/`, and generate the simplified file until the test passes.
3. **Map page, AdSense removal and verification:** point the map at the simplified file, then build, lint, compare screenshots before and after, and check county clicks. Update this spec to match what was built.
