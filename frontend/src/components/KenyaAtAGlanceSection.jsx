import { useState } from "react"
import { HEADING_STYLES } from "../config/typography"
import NationalBenchmarksCard from "./NationalBenchmarksCard"

const OWNERSHIP_COLORS = [
  "#065f46",
  "#0d9488",
  "#d97706",
  "#64748b",
  "#10b981",
  "#475569",
]

const formatNumber = (value) => Number(value || 0).toLocaleString()

function buildOwnershipSegments(ownership, totalCount, radius) {
  const circumference = 2 * Math.PI * radius
  return ownership.reduce(
    (acc, item, index) => {
      const count = Number(item.count || 0)
      const fraction = totalCount > 0 ? count / totalCount : 0
      const length = fraction * circumference
      const offset = -acc.cumulative
      acc.segments.push({
        category: item.category,
        count,
        share: (fraction * 100).toFixed(1),
        color: OWNERSHIP_COLORS[index % OWNERSHIP_COLORS.length],
        length,
        offset,
      })
      acc.cumulative += length
      return acc
    },
    { cumulative: 0, segments: [] }
  ).segments
}

function OwnershipDonut({ ownership, totalCount }) {
  const [activeCategory, setActiveCategory] = useState(null)
  const radius = 72
  const circumference = 2 * Math.PI * radius
  const segments = buildOwnershipSegments(ownership, totalCount, radius)

  const highlighted =
    segments.find((s) => s.category === activeCategory) || segments[0]

  return (
    <div className="mt-4 grid items-center gap-6 sm:grid-cols-[12rem_minmax(0,1fr)] md:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="relative mx-auto hidden h-44 w-44 sm:block md:h-48 md:w-48">
        <svg
          viewBox="0 0 200 200"
          role="img"
          aria-label="Breakdown of Kenya's recorded health facilities by ownership category"
          className="h-full w-full -rotate-90"
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="#e7e5e4"
            strokeWidth="26"
          />
          {segments.map((seg) => (
            <circle
              key={seg.category}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeCategory === seg.category ? 30 : 26}
              strokeDasharray={`${seg.length} ${circumference}`}
              strokeDashoffset={seg.offset}
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setActiveCategory(seg.category)}
              onMouseLeave={() => setActiveCategory(null)}
            />
          ))}
        </svg>

        {highlighted ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-bold tabular-nums text-slate-950">
              {highlighted.share}%
            </span>
            <span className="max-w-[7rem] truncate text-xs font-medium text-slate-600">
              {highlighted.category}
            </span>
          </div>
        ) : null}
      </div>

      <div className="space-y-2.5">
        {segments.map((seg) => (
          <div
            key={seg.category}
            onMouseEnter={() => setActiveCategory(seg.category)}
            onMouseLeave={() => setActiveCategory(null)}
            className={`rounded-xl px-3 py-2 transition ${
              activeCategory === seg.category ? "bg-stone-100" : "bg-stone-50/70"
            }`}
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-800">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                {seg.category}
              </span>
              <span className="font-semibold tabular-nums text-slate-900">
                {formatNumber(seg.count)}{" "}
                <span className="text-xs font-normal text-slate-600">
                  ({seg.share}%)
                </span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(Number(seg.share), 1.5)}%`,
                  backgroundColor: seg.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function KenyaAtAGlanceSection({
  summary,
  ownership,
  nationalBenchmarks,
}) {
  const totalOwnershipCount = ownership.reduce(
    (sum, item) => sum + Number(item.count || 0),
    0
  )

  return (
    <section
      aria-labelledby="national-context-heading"
      className="border-t border-stone-200/90 pt-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="national-context-heading" className={HEADING_STYLES.h2}>
            Kenya at a Glance
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
            All recorded KMFL registry rows (all operational statuses,
            including dispensaries, clinics, health centres, and hospitals),
            registry ownership shares, and standalone national health benchmarks
            by source and reference year.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 border-l-2 border-emerald-700/40 pl-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Recorded Registry Rows (All Statuses)
            </p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-emerald-900">
              {formatNumber(summary.total_facilities)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Counties Covered
            </p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-emerald-900">
              {formatNumber(summary.counties_covered)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 lg:col-span-5">
          <h3 className={HEADING_STYLES.h3}>
            Who Owns Recorded Facilities (All Statuses)
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Share of all 10,483 recorded registry rows run by government,
            private owners, faith-based groups, NGOs, communities, and
            universities.
          </p>

          <OwnershipDonut
            ownership={ownership}
            totalCount={totalOwnershipCount}
          />
        </div>

        <div className="lg:col-span-7">
          <NationalBenchmarksCard benchmarks={nationalBenchmarks} />
        </div>
      </div>
    </section>
  )
}
