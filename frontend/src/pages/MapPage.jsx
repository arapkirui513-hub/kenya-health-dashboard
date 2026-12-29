import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import L from "leaflet"
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import AppHeader from "../components/AppHeader"
import { useDocumentTitle } from "../utils/useDocumentTitle"
import {
  formatRoundedHundred,
  getTierDisplayLabel,
  normalizeCounty,
} from "../utils/countyMetrics"
import {
  applyLayerAccessibility,
  buildCountyAriaLabel,
  canBringLayerToFront,
  closeOtherLayerTooltips,
} from "../utils/mapAccessibility"
import kenyaCounties from "../data/ken_admin1.json"
// Static snapshots (backend/build_snapshot.py): render without waiting for the backend.
import counties from "../data/snapshot/counties.json"
import accessDensity from "../data/snapshot/access-density.json"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import serviceGapScores from "../data/snapshot/service-gap-score.json"
import countyCancerData from "../data/county-cancer-data.json"

const KENYA_BOUNDS = L.geoJSON(kenyaCounties).getBounds()

const MAP_METRICS = {
  density: {
    id: "density",
    label: "Facilities per 100k",
    shortLabel: "Per 100k people",
    legendTitle: "Health Facilities per 100k People",
    description:
      "Adjusted for county population (2019 census). Pale yellow counties have the fewest health facilities per resident; darker green counties have more.",
    buckets: [
      { min: 0, max: 15, label: "Under 15 (very scarce)", color: "#fef3c7" },
      { min: 15, max: 20, label: "15.0 to 19.9", color: "#a7f3d0" },
      { min: 20, max: 25, label: "20.0 to 24.9", color: "#34d399" },
      { min: 25, max: 35, label: "25.0 to 34.9", color: "#059669" },
      { min: 35, max: Infinity, label: "35.0+ (highest)", color: "#064e3b" },
    ],
  },
  priority: {
    id: "priority",
    label: "Need score",
    shortLabel: "Need score",
    legendTitle: "Overall Need Score (0 to 100)",
    description:
      "Counties shaded deeper red have higher combined scores for facility shortages, missing services, single-owner reliance, and population pressure.",
    buckets: [
      { min: 0, max: 40, label: "Lower (below 40)", color: "#6ee7b7" },
      { min: 40, max: 70, label: "Medium (40 to 69.9)", color: "#f59e0b" },
      { min: 70, max: Infinity, label: "Urgent (70+)", color: "#be123c" },
    ],
  },
  service: {
    id: "service",
    label: "Service coverage",
    shortLabel: "Service coverage",
    legendTitle: "Core Service Coverage (%)",
    description:
      "Average share of county health facilities offering family planning, inpatient care, home-based care, child care (C-IMCI), and HIV care (ART). Lighter counties have wider service gaps.",
    buckets: [
      { min: 0, max: 20, label: "Under 20% (widest gap)", color: "#ffe4e6" },
      { min: 20, max: 30, label: "20% to 29.9%", color: "#fde68a" },
      { min: 30, max: 40, label: "30% to 39.9%", color: "#a7f3d0" },
      { min: 40, max: 50, label: "40% to 49.9%", color: "#34d399" },
      { min: 50, max: Infinity, label: "50%+ (broadest)", color: "#047857" },
    ],
  },
  raw: {
    id: "raw",
    label: "Raw facility count",
    shortLabel: "Raw count",
    legendTitle: "Total Recorded Health Facilities",
    description:
      "Raw facility counts without adjusting for population. Populous counties like Nairobi and Kiambu appear darker even when facilities per resident are crowded.",
    buckets: [
      { min: 0, max: 100, label: "0 to 99", color: "#d1fae5" },
      { min: 100, max: 200, label: "100 to 199", color: "#6ee7b7" },
      { min: 200, max: 300, label: "200 to 299", color: "#34d399" },
      { min: 300, max: 500, label: "300 to 499", color: "#059669" },
      { min: 500, max: Infinity, label: "500+", color: "#065f46" },
    ],
  },
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function getBucketColor(value, buckets) {
  const num = Number(value)
  if (!Number.isFinite(num)) return "#e5e7eb"

  for (let i = buckets.length - 1; i >= 0; i--) {
    if (num >= buckets[i].min) {
      return buckets[i].color
    }
  }
  return buckets[0].color
}

function MapResizeHandler({ countiesLoaded }) {
  const map = useMap()

  useEffect(() => {
    const fitKenya = () => {
      map.invalidateSize()
      if (KENYA_BOUNDS.isValid()) {
        map.fitBounds(KENYA_BOUNDS, { padding: [14, 14], maxZoom: 7 })
      }
    }

    fitKenya()
    const firstResize = window.setTimeout(fitKenya, 150)
    const secondResize = window.setTimeout(fitKenya, 450)

    return () => {
      window.clearTimeout(firstResize)
      window.clearTimeout(secondResize)
    }
  }, [map, countiesLoaded])

  return null
}

function MapLegend({ metricConfig, mobile = false }) {
  return (
    <div
      className={
        mobile
          ? "rounded-2xl border border-stone-200 bg-white p-4 text-sm sm:hidden"
          : "pointer-events-none absolute bottom-4 right-4 z-[1000] hidden rounded-2xl border border-stone-200 bg-white/95 p-3.5 text-xs shadow-lg backdrop-blur-sm sm:block"
      }
    >
      <p className="mb-2 font-semibold text-slate-900">
        {metricConfig.legendTitle}
      </p>

      <div className={mobile ? "grid grid-cols-1 gap-2" : "space-y-1.5"}>
        {metricConfig.buckets.map((bucket) => (
          <div key={bucket.label} className="flex items-center gap-2">
            <span
              className="inline-block h-3.5 w-3.5 shrink-0 rounded-sm border border-slate-300"
              style={{ backgroundColor: bucket.color }}
              aria-hidden="true"
            />
            <span className="text-slate-700">{bucket.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CountyInfoCard({ county, density, priority, rank, cancer, onClose }) {
  if (!county) return null

  const totalFacilities = Number(county.total || 0)
  const population = Number(density?.population_2019 || 0)
  const per100k = Number(density?.facilities_per_100k_population || 0)
  const peoplePerFacility =
    totalFacilities > 0 && population > 0
      ? Math.round(population / totalFacilities)
      : 0

  const ownershipRows = [
    ["Government (Public)", county.public],
    ["Private", county.private],
    ["Faith-Based", county.faith_based],
    ["NGO", county.ngo],
    ["Community", county.community],
    ["Academic", county.academic],
  ]

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-950">
            {county.county} County
          </h3>
          <p className="text-sm text-slate-600">
            {rank ? `Need Rank #${rank} of 47` : `${county.province} region`}
            {priority
              ? ` · ${getTierDisplayLabel(priority.priority_level)} (${Number(
                  priority.priority_score
                ).toFixed(1)} / 100)`
              : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-sm font-semibold text-slate-700 transition hover:bg-stone-100"
          aria-label={`Close ${county.county} details`}
        >
          ×
        </button>
      </div>

      <div className="mb-4 rounded-xl bg-emerald-50/70 p-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
          Population-adjusted access
        </p>
        <p className="mt-1 text-2xl font-black tabular-nums text-emerald-900">
          {per100k.toFixed(1)}{" "}
          <span className="text-sm font-semibold text-emerald-800">
            facilities per 100,000 people
          </span>
        </p>
        {peoplePerFacility > 0 ? (
          <p className="mt-1 text-sm text-slate-700">
            About{" "}
            <strong className="font-semibold text-slate-950">
              1 health facility per {formatRoundedHundred(peoplePerFacility)}{" "}
              people
            </strong>{" "}
            ({totalFacilities.toLocaleString()} total for{" "}
            {population.toLocaleString()} residents).
          </p>
        ) : null}
      </div>

      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
        Ownership breakdown
      </p>
      <div className="grid gap-1.5 text-sm">
        {ownershipRows.map(([label, count]) => (
          <div
            key={label}
            className="flex justify-between gap-4 rounded-lg bg-stone-50 px-3 py-2"
          >
            <span className="text-slate-700">{label}</span>
            <span className="font-semibold tabular-nums text-slate-900">
              {Number(count ?? 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>

      {cancer ? (
        <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm">
          <p className="font-semibold text-slate-900">
            Cancer Registry &amp; Care (NCI-Kenya)
          </p>
          <div className="mt-2 space-y-1.5 text-xs leading-5 text-slate-700">
            <div className="flex justify-between gap-3">
              <span>Notified breast cancer cases (residents, 2020 to 2023)</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {Number(
                  cancer.breast_cancer_resident_cases_2020_2023 || 0
                ).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Diagnosed at local hospitals</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {Number(
                  cancer.breast_cancer_diagnosed_in_county_2020_2023 || 0
                ).toLocaleString()}
              </span>
            </div>
            <div className="pt-1">
              <span className="text-slate-600">Public cancer centre: </span>
              <span className="font-semibold text-slate-900">
                {cancer.has_public_cancer_centre
                  ? cancer.public_cancer_centres.join(", ")
                  : "None listed locally"}
              </span>
            </div>
            <p className="pt-1 text-xs leading-5 text-slate-600">
              Low counts may reflect limited local diagnosis and reporting, not
              absence of cancer.
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <Link
          to={`/county-explorer?county=${encodeURIComponent(county.county)}`}
          className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
        >
          Compare {county.county} in Explorer
        </Link>
      </div>
    </div>
  )
}

function MapPage() {
  useDocumentTitle(
    "County Map | Kenya Health Facilities",
    "Interactive Kenya county choropleth map showing health facilities per 100,000 people, overall need scores, and raw facility counts."
  )

  const geoJsonRef = useRef(null)
  const layerByKeyRef = useRef(new Map())
  const selectedCountyKeyRef = useRef(null)
  const [mapMetric, setMapMetric] = useState("density")
  const [selectedCountyKey, setSelectedCountyKey] = useState(null)

  const metricConfig = MAP_METRICS[mapMetric]

  const countiesAlphabetical = useMemo(() => {
    return [...counties].sort((a, b) => a.county.localeCompare(b.county))
  }, [])

  const countyDataMap = useMemo(() => {
    return new Map(
      counties.map((county) => [normalizeCounty(county.county), county])
    )
  }, [])

  const densityDataMap = useMemo(() => {
    return new Map(
      accessDensity.map((row) => [normalizeCounty(row.county), row])
    )
  }, [])

  const priorityDataMap = useMemo(() => {
    return new Map(
      priorityIndex.map((row, idx) => [
        normalizeCounty(row.county),
        { ...row, rank: idx + 1 },
      ])
    )
  }, [])

  const serviceDataMap = useMemo(() => {
    return new Map(
      serviceGapScores.map((row) => [normalizeCounty(row.county), row])
    )
  }, [])

  const cancerDataMap = useMemo(() => {
    return new Map(
      countyCancerData.counties.map((row) => [normalizeCounty(row.county), row])
    )
  }, [])

  const rangeSummary = useMemo(() => {
    if (mapMetric === "density") {
      const sorted = [...accessDensity].sort(
        (a, b) =>
          a.facilities_per_100k_population - b.facilities_per_100k_population
      )
      const lowest = sorted[0]
      const highest = sorted[sorted.length - 1]
      return {
        label: "Access density range",
        text: `${Number(lowest?.facilities_per_100k_population || 0).toFixed(1)} per 100k (${lowest?.county}) to ${Number(highest?.facilities_per_100k_population || 0).toFixed(1)} per 100k (${highest?.county}).`,
      }
    }

    if (mapMetric === "priority") {
      const highest = priorityIndex[0]
      const lowest = priorityIndex[priorityIndex.length - 1]
      return {
        label: "Need score range",
        text: `${Number(lowest?.priority_score || 0).toFixed(1)} (${lowest?.county}) to ${Number(highest?.priority_score || 0).toFixed(1)} (${highest?.county}).`,
      }
    }

    if (mapMetric === "service") {
      const sorted = [...serviceGapScores].sort(
        (a, b) => Number(a.coverage_score || 0) - Number(b.coverage_score || 0)
      )
      const lowest = sorted[0]
      const highest = sorted[sorted.length - 1]
      return {
        label: "Core service coverage range",
        text: `${Number(lowest?.coverage_score || 0).toFixed(1)}% (${lowest?.county}) to ${Number(highest?.coverage_score || 0).toFixed(1)}% (${highest?.county}).`,
      }
    }

    const sortedRaw = [...counties].sort((a, b) => a.total - b.total)
    const lowestRaw = sortedRaw[0]
    const highestRaw = sortedRaw[sortedRaw.length - 1]
    return {
      label: "Raw facility count range",
      text: `${Number(lowestRaw?.total || 0).toLocaleString()} (${lowestRaw?.county}) to ${Number(highestRaw?.total || 0).toLocaleString()} (${highestRaw?.county}) facilities.`,
    }
  }, [mapMetric])

  useEffect(() => {
    selectedCountyKeyRef.current = selectedCountyKey

    for (const [key, layer] of layerByKeyRef.current.entries()) {
      const isSelected = key === selectedCountyKey
      const element = layer.getElement?.()
      if (element) {
        element.setAttribute("aria-pressed", String(isSelected))
      }

      if (isSelected) {
        layer.setStyle({
          weight: 2.5,
          color: "#0f172a",
          fillOpacity: 0.95,
          dashArray: "",
        })
        if (canBringLayerToFront(layer)) {
          layer.bringToFront()
        }
      } else if (geoJsonRef.current) {
        geoJsonRef.current.resetStyle(layer)
      }
    }
  }, [selectedCountyKey, mapMetric])

  function getCountyKey(feature) {
    return normalizeCounty(feature.properties.adm1_name)
  }

  function getMetricValue(key) {
    if (mapMetric === "density") {
      return densityDataMap.get(key)?.facilities_per_100k_population
    }
    if (mapMetric === "priority") {
      return priorityDataMap.get(key)?.priority_score
    }
    if (mapMetric === "service") {
      return serviceDataMap.get(key)?.coverage_score
    }
    return countyDataMap.get(key)?.total
  }

  function countyStyle(feature) {
    const key = getCountyKey(feature)
    const value = getMetricValue(key)

    return {
      fillColor: getBucketColor(value, metricConfig.buckets),
      weight: 0.9,
      opacity: 1,
      color: "#f8fafc",
      fillOpacity: 0.88,
    }
  }

  function highlightLayer(layer, { bringToFront = true } = {}) {
    layer.setStyle({
      weight: 3,
      color: "#0f172a",
      fillOpacity: 0.96,
      dashArray: "",
    })

    if (bringToFront && canBringLayerToFront(layer)) {
      layer.bringToFront()
    }
  }

  function resetLayerHighlight(layer, key) {
    if (selectedCountyKeyRef.current === key) {
      layer.setStyle({
        weight: 2.5,
        color: "#0f172a",
        fillOpacity: 0.95,
        dashArray: "",
      })
      return
    }
    if (geoJsonRef.current) {
      geoJsonRef.current.resetStyle(layer)
    }
  }

  function onEachCounty(feature, layer) {
    const geoName = feature.properties.adm1_name
    const key = getCountyKey(feature)
    const countyData = countyDataMap.get(key)
    const densityData = densityDataMap.get(key)
    const priorityData = priorityDataMap.get(key)
    const serviceData = serviceDataMap.get(key)
    const cancerData = cancerDataMap.get(key)

    const per100kText = densityData
      ? `${Number(densityData.facilities_per_100k_population).toFixed(1)} per 100k people`
      : "N/A"
    const priorityText = priorityData
      ? `${Number(priorityData.priority_score).toFixed(1)} / 100 (Rank #${priorityData.rank})`
      : "N/A"
    const serviceText = serviceData
      ? `${Number(serviceData.coverage_score).toFixed(1)}%`
      : "N/A"
    const rawCountText = countyData
      ? `${Number(countyData.total).toLocaleString()} facilities`
      : "N/A"

    const activeMetricText =
      mapMetric === "density"
        ? per100kText
        : mapMetric === "priority"
          ? priorityText
          : mapMetric === "service"
            ? serviceText
            : rawCountText

    const ariaLabel = buildCountyAriaLabel({
      countyName: countyData ? countyData.county : geoName,
      metricLabel: metricConfig.label,
      metricValueText: activeMetricText,
      isSelected: false,
    })

    let cleanupA11y = () => {}

    const attachKeyboardAccess = () => {
      layerByKeyRef.current.set(key, layer)
      const element = layer.getElement?.()
      if (!element) return

      cleanupA11y = applyLayerAccessibility(element, {
        ariaLabel,
        isSelected: selectedCountyKeyRef.current === key,
        onFocus: () => {
          closeOtherLayerTooltips(layerByKeyRef.current.values(), layer)
          highlightLayer(layer, { bringToFront: false })
          layer.openTooltip?.()
        },
        onBlur: () => {
          resetLayerHighlight(layer, key)
          layer.closeTooltip?.()
        },
        onActivate: () => {
          if (countyData) {
            setSelectedCountyKey(key)
          }
        },
      })
    }

    layer.on({
      add: attachKeyboardAccess,
      remove: () => {
        cleanupA11y()
        if (layerByKeyRef.current.get(key) === layer) {
          layerByKeyRef.current.delete(key)
        }
      },
      mouseover: (e) => highlightLayer(e.target),
      mouseout: (e) => resetLayerHighlight(e.target, key),
      click: () => {
        if (countyData) {
          setSelectedCountyKey(key)
        }
      },
    })

    if (layer.getElement?.()) {
      attachKeyboardAccess()
    }

    if (!countyData) {
      layer.bindTooltip(
        `<strong>${escapeHtml(geoName)}</strong><br/>No matching data`,
        { sticky: true }
      )
      return
    }

    const cancerLine = cancerData
      ? `<br/>Public cancer centre: ${escapeHtml(
          cancerData.has_public_cancer_centre
            ? cancerData.public_cancer_centres[0]
            : "None listed"
        )}`
      : ""

    layer.bindTooltip(
      `
        <strong>${escapeHtml(countyData.county)}</strong><br/>
        Facilities per 100k: <strong>${escapeHtml(per100kText)}</strong><br/>
        Service coverage: ${escapeHtml(serviceText)}<br/>
        Need score: ${escapeHtml(priorityText)}<br/>
        Total facilities: ${escapeHtml(Number(countyData.total).toLocaleString())}${cancerLine}
      `,
      { sticky: true }
    )
  }

  const selectedCounty = selectedCountyKey
    ? countyDataMap.get(selectedCountyKey)
    : null
  const selectedDensity = selectedCountyKey
    ? densityDataMap.get(selectedCountyKey)
    : null
  const selectedPriority = selectedCountyKey
    ? priorityDataMap.get(selectedCountyKey)
    : null
  const selectedCancer = selectedCountyKey
    ? cancerDataMap.get(selectedCountyKey)
    : null

  return (
    <div className="min-h-screen bg-[#f6f5f0]">
      <AppHeader
        title="Kenya County Health Facility Map"
        subtitle="Compare population-adjusted health facility access, overall need scores, core service coverage, or raw facility counts across all 47 counties."
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <h2 className="text-xl font-bold text-slate-950">
                County Health Access Map
              </h2>

              <div
                role="group"
                aria-label="Choose map shading measure"
                className="inline-flex shrink-0 flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1"
              >
                {Object.values(MAP_METRICS).map((option) => {
                  const isActive = mapMetric === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setMapMetric(option.id)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                        isActive
                          ? "bg-emerald-800 text-white shadow-sm"
                          : "text-slate-700 hover:bg-white hover:text-slate-950"
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="max-w-3xl text-sm leading-6 text-slate-600">
              {metricConfig.description} Click, tap, or tab to any county and
              press Enter to inspect its facility access, ownership mix, and
              cancer care details.
            </p>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="relative h-[440px] min-h-[440px] overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 sm:h-[560px] lg:h-[620px]">
              <MapContainer
                center={[0.5, 37.8]}
                zoom={6}
                minZoom={5}
                maxZoom={8}
                scrollWheelZoom={false}
                touchZoom
                dragging
                className="h-full w-full"
              >
                <MapResizeHandler countiesLoaded={counties.length} />

                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <GeoJSON
                  key={mapMetric}
                  ref={geoJsonRef}
                  data={kenyaCounties}
                  style={countyStyle}
                  onEachFeature={onEachCounty}
                />
              </MapContainer>

              <MapLegend metricConfig={metricConfig} />
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
                <label
                  htmlFor="map-county-select"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Jump to a county
                </label>
                <select
                  id="map-county-select"
                  aria-label="Jump to a county on the map"
                  value={selectedCountyKey || ""}
                  onChange={(event) =>
                    setSelectedCountyKey(event.target.value || null)
                  }
                  className="min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="">Choose any of the 47 counties...</option>
                  {countiesAlphabetical.map((county) => {
                    const key = normalizeCounty(county.county)
                    return (
                      <option key={key} value={key}>
                        {county.county}
                      </option>
                    )
                  })}
                </select>
              </div>

              {selectedCounty ? (
                <CountyInfoCard
                  county={selectedCounty}
                  density={selectedDensity}
                  priority={selectedPriority}
                  rank={selectedPriority?.rank}
                  cancer={selectedCancer}
                  onClose={() => setSelectedCountyKey(null)}
                />
              ) : (
                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm leading-6 text-slate-700">
                  <p className="font-semibold text-slate-900">
                    Select a county on the map
                  </p>
                  <p className="mt-1">
                    Click, tap, or press Enter on any of Kenya&apos;s 47
                    counties (or use the county selector above) to see its
                    facilities per 100,000 people, ownership mix, and cancer
                    registry summary.
                  </p>
                </div>
              )}

              <MapLegend metricConfig={metricConfig} mobile />

              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-sm leading-6 text-slate-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {rangeSummary.label}
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {rangeSummary.text}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default MapPage
