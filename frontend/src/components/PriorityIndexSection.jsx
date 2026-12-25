import { useEffect, useMemo, useRef, useState } from "react"
import { HEADING_STYLES } from "../config/typography"
import priorityIndex from "../data/snapshot/planning-priority-index.json"

const PRIORITY_LEVEL_FILTERS = [
  { label: "High priority", value: "High" },
  { label: "Medium priority", value: "Medium" },
  { label: "Low priority", value: "Low" },
  { label: "All counties", value: "All" },
]

const CSV_HEADERS = [
  "national_rank",
  "county",
  "priority_score",
  "priority_tier",
  "access_risk",
  "service_risk",
  "ownership_risk",
  "population_pressure",
  "risk_drivers",
]

const FULL_EXPORT_FILENAME = "kenya-priority-index-all-47.csv"

function formatScore(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "N/A"
  }

  return Number(value).toFixed(1)
}

function getPriorityBadgeClass(level) {
  if (level === "High") {
    return "border-red-300 bg-red-50 text-red-800"
  }

  if (level === "Medium") {
    return "border-amber-300 bg-amber-50 text-amber-800"
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-800"
}

function getFilterButtonClass(isSelected) {
  return isSelected
    ? "border-slate-400 bg-slate-100 text-slate-950"
    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
}

function getFilterCountClass(value, isSelected) {
  if (value === "High") {
    return isSelected
      ? "bg-red-100 text-red-900"
      : "bg-red-50/80 text-red-700"
  }

  if (value === "Medium") {
    return isSelected
      ? "bg-amber-100 text-amber-900"
      : "bg-amber-50/80 text-amber-700"
  }

  if (value === "Low") {
    return isSelected
      ? "bg-emerald-100 text-emerald-900"
      : "bg-emerald-50/80 text-emerald-700"
  }

  return isSelected
    ? "bg-slate-200 text-slate-800"
    : "bg-slate-100 text-slate-600"
}

function getScoreBarClass(level) {
  if (level === "High") {
    return "bg-rose-600"
  }

  if (level === "Medium") {
    return "bg-amber-500"
  }

  return "bg-emerald-600"
}

function normalizeCounty(name = "") {
  return String(name)
    .toLowerCase()
    .replace(/\bcity\b/g, "")
    .replace(/[\u2019']/g, "")
    .replace(/[^a-z0-9]/g, "")
}

function getNationalRank(allCounties, countyName) {
  const rankIndex = allCounties.findIndex(
    (county) => normalizeCounty(county.county) === normalizeCounty(countyName)
  )

  return rankIndex >= 0 ? rankIndex + 1 : "N/A"
}

function escapeCsvValue(value) {
  if (value === null || value === undefined) {
    return ""
  }

  const stringValue = String(value)

  if (
    stringValue.includes(",") ||
    stringValue.includes('"') ||
    stringValue.includes("\n")
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }

  return stringValue
}

function buildPriorityCsvRows(countiesToExport) {
  return countiesToExport.map((county) => {
    const flags =
      Array.isArray(county.reason_flags) && county.reason_flags.length > 0
        ? county.reason_flags.join("; ")
        : "No major flags"

    return [
      getNationalRank(priorityIndex, county.county),
      county.county || "",
      formatScore(county.priority_score),
      county.priority_level || "",
      formatScore(county.component_scores?.access_risk),
      formatScore(county.component_scores?.service_risk),
      formatScore(county.component_scores?.ownership_risk),
      formatScore(county.component_scores?.population_pressure),
      flags,
    ]
  })
}

function getFilteredExportFilename(priorityLevel) {
  if (priorityLevel === "All") {
    return FULL_EXPORT_FILENAME
  }

  return `kenya-priority-index-${priorityLevel.toLowerCase()}.csv`
}

function downloadCsv(filename, rows) {
  const csvContent = rows
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\n")

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function ScoreBar({ value, level }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0))

  return (
    <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
      <div
        className={`h-1.5 rounded-full ${getScoreBarClass(level)}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  )
}

function MethodologyModal({ onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 px-4 py-6 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="priority-methodology-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Methodology
            </p>
            <h3
              id="priority-methodology-title"
              className={`mt-1.5 ${HEADING_STYLES.h3}`}
            >
              How the County Planning Priority Index works
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The index ranks Kenya&apos;s 47 counties by planning priority using
              access, service, ownership, and population-pressure signals. Higher
              scores indicate counties that should be reviewed earlier.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            aria-label="Close methodology modal"
          >
            Close
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
            <p className="text-sm font-bold text-red-800">High priority</p>
            <p className="mt-1 text-sm text-red-800">70 to 100</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-800">Medium priority</p>
            <p className="mt-1 text-sm text-amber-800">40 to 69</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-800">Low priority</p>
            <p className="mt-1 text-sm text-emerald-800">Below 40</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">Access risk</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Measures facility availability relative to population. It uses
              total facility density, public facility density, and ART facility
              density per 100,000 people.
            </p>
          </div>

          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">Service risk</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Converts selected service coverage into risk. Lower coverage
              increases the planning priority score.
            </p>
          </div>

          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">Ownership risk</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Flags strong dependence on one ownership segment, including
              public, private, faith-based, or NGO providers.
            </p>
          </div>

          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Population pressure
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Uses population size and population density percentiles across all
              47 counties to highlight demand pressure.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50 p-4">
          <p className="text-sm font-bold text-teal-900">How to use the score</p>
          <p className="mt-2 text-sm leading-6 text-teal-900">
            Use the score as a planning signal, not as a final decision. Start
            with high-priority counties, then review the component scores and
            risk drivers to understand why a county ranks higher.
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-950">Interpretation limits</p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
            <li>The index does not replace local planning judgment.</li>
            <li>
              It does not measure facility quality, staffing, stock levels, or
              patient outcomes.
            </li>
            <li>
              It should be reviewed alongside local disease burden, budget,
              geography, and operational constraints.
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function PriorityIndexSection() {
  const [selectedPriorityLevel, setSelectedPriorityLevel] = useState("High")
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false)
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false)

  const exportMenuRef = useRef(null)
  const exportToggleRef = useRef(null)
  const firstMenuItemRef = useRef(null)
  const secondMenuItemRef = useRef(null)

  const summary = useMemo(() => {
    const high = priorityIndex.filter(
      (county) => county.priority_level === "High"
    ).length
    const medium = priorityIndex.filter(
      (county) => county.priority_level === "Medium"
    ).length
    const low = priorityIndex.filter(
      (county) => county.priority_level === "Low"
    ).length

    return {
      High: high,
      Medium: medium,
      Low: low,
      All: priorityIndex.length,
      highestPriorityCounty: priorityIndex[0],
    }
  }, [])

  const filteredPriorityIndex = useMemo(() => {
    if (selectedPriorityLevel === "All") {
      return priorityIndex
    }

    return priorityIndex.filter(
      (county) => county.priority_level === selectedPriorityLevel
    )
  }, [selectedPriorityLevel])

  const activeFilter = PRIORITY_LEVEL_FILTERS.find(
    (filter) => filter.value === selectedPriorityLevel
  )

  const primaryExportLabel =
    selectedPriorityLevel === "All"
      ? `Export all counties (${priorityIndex.length})`
      : `Export ${activeFilter?.label || selectedPriorityLevel} (${filteredPriorityIndex.length})`

  const filteredFilename = getFilteredExportFilename(selectedPriorityLevel)

  useEffect(() => {
    if (!isExportMenuOpen) {
      return undefined
    }

    const handleClickOutside = (event) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target)
      ) {
        setIsExportMenuOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsExportMenuOpen(false)
        exportToggleRef.current?.focus()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isExportMenuOpen])

  const handleExportActiveTier = () => {
    if (filteredPriorityIndex.length === 0) return

    downloadCsv(filteredFilename, [
      CSV_HEADERS,
      ...buildPriorityCsvRows(filteredPriorityIndex),
    ])
    setIsExportMenuOpen(false)
  }

  const handleExportAllCounties = () => {
    downloadCsv(FULL_EXPORT_FILENAME, [
      CSV_HEADERS,
      ...buildPriorityCsvRows(priorityIndex),
    ])
    setIsExportMenuOpen(false)
  }

  const handleExportToggleKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      setIsExportMenuOpen(true)
      requestAnimationFrame(() => firstMenuItemRef.current?.focus())
    }
  }

  const handleMenuKeyDown = (event, itemIndex) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (itemIndex === 0) {
        secondMenuItemRef.current?.focus()
      } else {
        firstMenuItemRef.current?.focus()
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      if (itemIndex === 1) {
        firstMenuItemRef.current?.focus()
      } else {
        secondMenuItemRef.current?.focus()
      }
    } else if (event.key === "Tab") {
      setIsExportMenuOpen(false)
    }
  }

  return (
    <>
      <section
        aria-labelledby="priority-index-heading"
        className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
          <div className="min-w-0">
            <h2 id="priority-index-heading" className={HEADING_STYLES.h2}>
              County Planning Priority Index
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-5 text-slate-600">
              Primary county ranking combining access, service, ownership, and
              population pressure. Higher scores signal counties to review
              first.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setIsMethodologyOpen(true)}
              className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
            >
              View Methodology
            </button>

            <div ref={exportMenuRef} className="relative inline-flex shrink-0">
              <button
                type="button"
                onClick={handleExportActiveTier}
                disabled={filteredPriorityIndex.length === 0}
                className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-l-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-200/80 focus:z-10 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {primaryExportLabel}
              </button>

              <button
                ref={exportToggleRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={isExportMenuOpen}
                aria-controls="priority-export-menu"
                aria-label="More CSV export options"
                onClick={() => setIsExportMenuOpen((open) => !open)}
                onKeyDown={handleExportToggleKeyDown}
                className="inline-flex min-h-9 items-center justify-center rounded-r-xl border border-l-0 border-slate-300 bg-slate-100 px-2 py-1.5 text-slate-700 transition hover:bg-slate-200/80 focus:z-10 focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                <svg
                  className={`h-4 w-4 transition-transform ${
                    isExportMenuOpen ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {isExportMenuOpen ? (
                <div
                  id="priority-export-menu"
                  role="menu"
                  aria-label="CSV export options"
                  className="absolute right-0 top-full z-20 mt-1.5 w-72 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <button
                    ref={firstMenuItemRef}
                    type="button"
                    role="menuitem"
                    disabled={filteredPriorityIndex.length === 0}
                    onClick={handleExportActiveTier}
                    onKeyDown={(event) => handleMenuKeyDown(event, 0)}
                    className="flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 focus:bg-slate-100 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="text-xs font-semibold text-slate-900">
                      {primaryExportLabel}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      {`Active filter · ${filteredFilename}`}
                    </span>
                  </button>

                  <button
                    ref={secondMenuItemRef}
                    type="button"
                    role="menuitem"
                    onClick={handleExportAllCounties}
                    onKeyDown={(event) => handleMenuKeyDown(event, 1)}
                    className="mt-0.5 flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 focus:bg-slate-100 focus:outline-none"
                  >
                    <span className="text-xs font-semibold text-slate-900">
                      {`Export all counties (${priorityIndex.length})`}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      {`All 47 counties with priority_tier · ${FULL_EXPORT_FILENAME}`}
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 border-y border-slate-100 py-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            role="group"
            aria-label="Filter counties by priority tier"
          >
            {PRIORITY_LEVEL_FILTERS.map((filter) => {
              const isSelected = selectedPriorityLevel === filter.value
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPriorityLevel(filter.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition sm:px-3 sm:py-1 ${getFilterButtonClass(
                    isSelected
                  )}`}
                >
                  <span>{filter.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${getFilterCountClass(
                      filter.value,
                      isSelected
                    )}`}
                  >
                    {summary[filter.value]}
                  </span>
                </button>
              )
            })}
          </div>

          <p className="text-xs tabular-nums text-slate-500">
            {`Showing ${filteredPriorityIndex.length} of ${priorityIndex.length} counties`}
          </p>
        </div>

        {filteredPriorityIndex.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed bg-slate-50 p-6 text-sm font-medium text-slate-700">
            No counties match this priority filter. Try All counties or another
            priority level.
          </div>
        ) : (
          <>
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-2.5 py-2">Rank</th>
                    <th className="px-2.5 py-2">County</th>
                    <th className="px-2.5 py-2">Score</th>
                    <th className="px-2.5 py-2">Tier</th>
                    <th className="px-2.5 py-2">Access</th>
                    <th className="px-2.5 py-2">Service</th>
                    <th className="px-2.5 py-2">Ownership</th>
                    <th className="px-2.5 py-2">Pop.</th>
                    <th className="px-2.5 py-2">Risk drivers</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPriorityIndex.map((county) => {
                    const rank = getNationalRank(priorityIndex, county.county)
                    const isTopPriority = rank === 1
                    const flags = Array.isArray(county.reason_flags)
                      ? county.reason_flags.slice(0, 3)
                      : []

                    return (
                      <tr
                        key={county.county}
                        className={`border-b border-slate-100 last:border-0 ${
                          isTopPriority
                            ? "bg-rose-50/45 hover:bg-rose-50/70"
                            : "hover:bg-slate-50/70"
                        }`}
                      >
                        <td
                          className={`px-2.5 py-2.5 font-semibold tabular-nums ${
                            isTopPriority
                              ? "border-l-2 border-l-rose-600 text-rose-800"
                              : "text-slate-600"
                          }`}
                        >
                          #{rank}
                        </td>
                        <td
                          className={`px-2.5 py-2.5 ${
                            isTopPriority
                              ? "text-base font-bold text-slate-950"
                              : "font-semibold text-slate-900"
                          }`}
                        >
                          {county.county}
                        </td>
                        <td className="w-24 px-2.5 py-2.5">
                          <span
                            className={`font-bold tabular-nums ${
                              isTopPriority
                                ? "text-base text-slate-950"
                                : "text-slate-900"
                            }`}
                          >
                            {formatScore(county.priority_score)}
                          </span>
                          <ScoreBar
                            value={county.priority_score}
                            level={county.priority_level}
                          />
                        </td>
                        <td className="px-2.5 py-2.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                              county.priority_level
                            )}`}
                          >
                            {county.priority_level}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 tabular-nums text-slate-700">
                          {formatScore(county.component_scores?.access_risk)}
                        </td>
                        <td className="px-2.5 py-2.5 tabular-nums text-slate-700">
                          {formatScore(county.component_scores?.service_risk)}
                        </td>
                        <td className="px-2.5 py-2.5 tabular-nums text-slate-700">
                          {formatScore(county.component_scores?.ownership_risk)}
                        </td>
                        <td className="px-2.5 py-2.5 tabular-nums text-slate-700">
                          {formatScore(
                            county.component_scores?.population_pressure
                          )}
                        </td>
                        <td className="px-2.5 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {flags.length > 0 ? (
                              flags.map((flag) => (
                                <span
                                  key={flag}
                                  className={`rounded-full border px-2.5 py-0.5 text-xs ${
                                    isTopPriority
                                      ? "border-rose-200/80 bg-white font-medium text-slate-900"
                                      : "border-slate-200 bg-slate-50 text-slate-700"
                                  }`}
                                >
                                  {flag}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">
                                No major flags
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3.5 space-y-3 md:hidden">
              {filteredPriorityIndex.map((county) => {
                const rank = getNationalRank(priorityIndex, county.county)
                const isTopPriority = rank === 1
                const flags = Array.isArray(county.reason_flags)
                  ? county.reason_flags.slice(0, 3)
                  : []

                return (
                  <div
                    key={county.county}
                    className={`rounded-2xl border p-3.5 ${
                      isTopPriority
                        ? "border-rose-200 bg-rose-50/40"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p
                          className={`text-xs font-semibold uppercase tracking-wide ${
                            isTopPriority ? "text-rose-800" : "text-slate-600"
                          }`}
                        >
                          Rank #{rank}
                        </p>
                        <p className="text-base font-bold text-slate-950">
                          {county.county}
                        </p>
                        <p className="text-xs text-slate-700">
                          Priority score: {formatScore(county.priority_score)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                          county.priority_level
                        )}`}
                      >
                        {county.priority_level}
                      </span>
                    </div>

                    <ScoreBar
                      value={county.priority_score}
                      level={county.priority_level}
                    />

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {flags.length > 0 ? (
                        flags.map((flag) => (
                          <span
                            key={flag}
                            className={`rounded-full border px-2.5 py-0.5 text-xs ${
                              isTopPriority
                                ? "border-rose-200 bg-white font-medium text-slate-900"
                                : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {flag}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500">
                          No major flags
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-xs">
                      <div className="rounded-xl bg-white p-2">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Access
                        </p>
                        <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                          {formatScore(county.component_scores?.access_risk)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-2">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Service
                        </p>
                        <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                          {formatScore(county.component_scores?.service_risk)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-2">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Owner.
                        </p>
                        <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                          {formatScore(county.component_scores?.ownership_risk)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-2">
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Pop.
                        </p>
                        <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                          {formatScore(
                            county.component_scores?.population_pressure
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        <div className="mt-4 grid gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">Access risk</p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Total, public, and ART facilities per 100,000 residents.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">Service risk</p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Inverted service coverage; lower breadth raises priority.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">
              Ownership risk
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Flags heavy reliance on a single provider segment.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">
              Population pressure
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              County population size and density percentiles across 47 counties.
            </p>
          </div>
        </div>
      </section>

      {isMethodologyOpen ? (
        <MethodologyModal onClose={() => setIsMethodologyOpen(false)} />
      ) : null}
    </>
  )
}

export default PriorityIndexSection
