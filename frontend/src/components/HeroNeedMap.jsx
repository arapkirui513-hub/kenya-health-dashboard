import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import kenyaGeoJson from "../data/ken_admin1.json"
import accessDensity from "../data/snapshot/operational-access-density.json"
import {
  formatScore,
  getTierDisplayLabel,
  normalizeCounty,
} from "../utils/countyMetrics"

const VIEWBOX_WIDTH = 420
const VIEWBOX_HEIGHT = 480
const PADDING = 14

function getNeedFillColor(score) {
  const num = Number(score)
  if (!Number.isFinite(num)) return "#e7e5e4"
  if (num >= 70) return "#be123c" // Urgent (70+)
  if (num >= 40) return "#f59e0b" // Medium (40 to 69.9)
  return "#6ee7b7" // Lower (below 40)
}

function buildCountyPaths(geoJson) {
  let minLon = Infinity
  let maxLon = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity

  const visitRing = (ring) => {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }
  }

  for (const feature of geoJson.features) {
    const { type, coordinates } = feature.geometry
    if (type === "Polygon") {
      coordinates.forEach(visitRing)
    } else if (type === "MultiPolygon") {
      coordinates.forEach((poly) => poly.forEach(visitRing))
    }
  }

  const lonSpan = maxLon - minLon
  const latSpan = maxLat - minLat
  const innerW = VIEWBOX_WIDTH - PADDING * 2
  const innerH = VIEWBOX_HEIGHT - PADDING * 2
  const scale = Math.min(innerW / lonSpan, innerH / latSpan)
  const xOffset = PADDING + (innerW - lonSpan * scale) / 2
  const yOffset = PADDING + (innerH - latSpan * scale) / 2

  const project = (lon, lat) => [
    (xOffset + (lon - minLon) * scale).toFixed(1),
    (yOffset + (maxLat - lat) * scale).toFixed(1),
  ]

  const ringToPath = (ring) => {
    if (!ring.length) return ""
    const [firstLon, firstLat] = ring[0]
    const [fx, fy] = project(firstLon, firstLat)
    let d = `M${fx},${fy}`
    for (let i = 1; i < ring.length; i++) {
      const [x, y] = project(ring[i][0], ring[i][1])
      d += `L${x},${y}`
    }
    return `${d}Z`
  }

  return geoJson.features.map((feature) => {
    const { type, coordinates } = feature.geometry
    const paths = []
    if (type === "Polygon") {
      coordinates.forEach((ring) => paths.push(ringToPath(ring)))
    } else if (type === "MultiPolygon") {
      coordinates.forEach((poly) =>
        poly.forEach((ring) => paths.push(ringToPath(ring)))
      )
    }

    const rawName = feature.properties.adm1_name
    return {
      key: normalizeCounty(rawName),
      name: rawName,
      d: paths.join(" "),
    }
  })
}

const COUNTY_SHAPES = buildCountyPaths(kenyaGeoJson)

const DENSITY_BY_KEY = new Map(
  accessDensity.map((row) => [normalizeCounty(row.county), row])
)

const LEGEND_ITEMS = [
  { label: "Urgent (70+)", color: "#be123c" },
  { label: "Medium (40 to 69.9)", color: "#f59e0b" },
  { label: "Lower (below 40)", color: "#6ee7b7" },
]

export default function HeroNeedMap({ rankedCounties, onSelectCounty }) {
  const [hoveredKey, setHoveredKey] = useState(null)

  const countyByKey = useMemo(() => {
    return new Map(
      rankedCounties.map((row) => [normalizeCounty(row.county), row])
    )
  }, [rankedCounties])

  const activeCounty = hoveredKey
    ? countyByKey.get(hoveredKey)
    : rankedCounties[0]
  const activeDensity = activeCounty
    ? DENSITY_BY_KEY.get(normalizeCounty(activeCounty.county))
    : null

  return (
    <div className="flex flex-col justify-between rounded-2xl bg-[#efeae0]/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
            Kenya County Need Map
          </p>
          <p className="mt-0.5 text-sm text-slate-700">
            Click any county to inspect its facilities, services, and gaps.
          </p>
        </div>

        <Link
          to="/map"
          className="text-xs font-semibold text-emerald-900 underline decoration-emerald-700/40 underline-offset-4 transition hover:text-emerald-700"
        >
          Full interactive map →
        </Link>
      </div>

      <div className="relative mx-auto mt-2 w-full max-w-[240px] sm:max-w-[320px]">
        <svg
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          role="img"
          aria-label="Choropleth map of Kenya's 47 counties shaded by overall health need score"
          className="h-auto w-full drop-shadow-sm"
        >
          {COUNTY_SHAPES.map((shape) => {
            const record = countyByKey.get(shape.key)
            const isHovered = hoveredKey === shape.key
            const fill = getNeedFillColor(record?.active_score)

            return (
              <path
                key={shape.key}
                d={shape.d}
                fill={fill}
                stroke={isHovered ? "#0f172a" : "#ffffff"}
                strokeWidth={isHovered ? 2.2 : 0.9}
                tabIndex={0}
                role="button"
                aria-label={
                  record
                    ? `${record.county}: Rank #${record.active_rank}, score ${formatScore(
                        record.active_score
                      )} out of 100 (${getTierDisplayLabel(record.active_level)}). Click for county details.`
                    : shape.name
                }
                className="cursor-pointer transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-teal-700"
                style={{
                  opacity: hoveredKey && !isHovered ? 0.82 : 1,
                }}
                onMouseEnter={() => setHoveredKey(shape.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onFocus={() => setHoveredKey(shape.key)}
                onBlur={() => setHoveredKey(null)}
                onClick={() => {
                  if (record) onSelectCounty(record)
                }}
                onKeyDown={(event) => {
                  if (
                    (event.key === "Enter" || event.key === " ") &&
                    record
                  ) {
                    event.preventDefault()
                    onSelectCounty(record)
                  }
                }}
              />
            )
          })}
        </svg>
      </div>

      {activeCounty ? (
        <div
          aria-live="polite"
          className="mt-2 rounded-xl border border-stone-200/80 bg-white/90 px-3.5 py-2.5 text-xs text-slate-700"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-950">
              #{activeCounty.active_rank} {activeCounty.county}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {formatScore(activeCounty.active_score)} / 100 ·{" "}
              {getTierDisplayLabel(activeCounty.active_level)}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {activeCounty.input_metrics?.facilities_per_100k !== undefined
              ? `${Number(
                  activeCounty.input_metrics.facilities_per_100k
                ).toFixed(1)} per 100k people (${Number(
                  activeCounty.input_metrics.operational_facilities ??
                    activeDensity?.operational_facilities ??
                    activeDensity?.total_facilities ??
                    0
                ).toLocaleString()} listed as operational)`
              : activeDensity
                ? `${Number(
                    activeDensity.facilities_per_100k_population
                  ).toFixed(1)} facilities per 100k people (${Number(
                    activeDensity.operational_facilities ??
                      activeDensity.total_facilities ??
                      0
                  ).toLocaleString()} listed as operational)`
                : "Click county to view facility and service breakdown."}
          </p>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-700">
        {LEGEND_ITEMS.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-sm border border-black/10"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
