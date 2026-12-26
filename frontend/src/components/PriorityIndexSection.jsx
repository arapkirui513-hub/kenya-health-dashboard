import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { HEADING_STYLES } from "../config/typography"
import CountyQuickViewModal from "./CountyQuickViewModal"
import priorityIndex from "../data/snapshot/planning-priority-index.json"

const PRIORITY_LEVEL_FILTERS = [
  { label: "High need", exportLabel: "High priority", value: "High" },
  { label: "Medium", exportLabel: "Medium priority", value: "Medium" },
  { label: "Lower need", exportLabel: "Low priority", value: "Low" },
  { label: "All 47", exportLabel: "All counties", value: "All" },
]

const PLAIN_REASON_LABELS = {
  "Facilities per 100k below critical threshold":
    "Very few clinics for the population",
  "Public facilities per 100k below minimum planning threshold":
    "Too few government clinics",
  "High service risk from low coverage score":
    "Many clinics lack key services",
  "High public-sector dependence": "Relies mostly on government clinics",
}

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

function toPlainReason(flag) {
  return PLAIN_REASON_LABELS[flag] || flag
}

function getTierDisplayLabel(level) {
  if (level === "High") return "Urgent"
  if (level === "Medium") return "Medium"
  return "Lower"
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

function getSubScoreTag(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return { text: "", className: "text-slate-500" }
  if (num >= 70) return { text: "High gap", className: "text-rose-700" }
  if (num >= 40) return { text: "Med gap", className: "text-amber-800" }
  return { text: "Lower gap", className: "text-emerald-700" }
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
              How scores work
            </p>
            <h3
              id="priority-methodology-title"
              className={`mt-1.5 ${HEADING_STYLES.h3}`}
            >
              How counties are ranked from 0 to 100
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Each of Kenya&apos;s 47 counties gets a score out of 100 based on
              clinic numbers, available services, who runs the clinics, and
              population size. A higher score means residents face bigger gaps
              and the county should be reviewed earlier.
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
            <p className="text-sm font-bold text-red-800">Urgent (High need)</p>
            <p className="mt-1 text-sm text-red-800">70 to 100</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-800">Medium need</p>
            <p className="mt-1 text-sm text-amber-800">40 to 69</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-800">Lower need</p>
            <p className="mt-1 text-sm text-emerald-800">Below 40</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">Clinic shortage</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Checks how many clinics, government clinics, and HIV (ART) clinics
              serve every 100,000 people in the county.
            </p>
          </div>

          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">Missing services</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Measures whether existing clinics offer family planning, inpatient
              care, home-based care, child care (C-IMCI), and HIV care (ART).
            </p>
          </div>

          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Reliance on one owner
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Flags counties where almost all clinics belong to one group
              (government, private, faith-based, or NGO), leaving fewer backups.
            </p>
          </div>

          <div className="rounded-2xl border bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Population pressure
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Accounts for counties with very large or crowded populations where
              clinics experience heavier demand.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50 p-4">
          <p className="text-sm font-bold text-teal-900">How to use this list</p>
          <p className="mt-2 text-sm leading-6 text-teal-900">
            Start with the Urgent counties at the top, then read the plain
            reasons on the right to see whether the main issue is too few
            clinics, missing services, or heavy reliance on government clinics.
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-950">What this does not measure</p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
            <li>It does not measure medicine stockouts, number of doctors/nurses, or quality of care.</li>
            <li>It does not replace local community knowledge, road distance, or county budgets.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function PriorityIndexSection({ onSelectCountyFacilities }) {
  const [selectedPriorityLevel, setSelectedPriorityLevel] = useState("High")
  const [selectedCountyLookup, setSelectedCountyLookup] = useState("")
  const [activeCountyModal, setActiveCountyModal] = useState(null)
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
    }
  }, [])

  const countiesAlphabetical = useMemo(() => {
    return [...priorityIndex].sort((a, b) => a.county.localeCompare(b.county))
  }, [])

  const lookedUpCounty = useMemo(() => {
    if (!selectedCountyLookup) return null
    return (
      priorityIndex.find((county) => county.county === selectedCountyLookup) ||
      null
    )
  }, [selectedCountyLookup])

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
      : `Export ${activeFilter?.exportLabel || selectedPriorityLevel} (${filteredPriorityIndex.length})`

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

  const lookedUpRank = lookedUpCounty
    ? getNationalRank(priorityIndex, lookedUpCounty.county)
    : null
  const lookedUpReasons = lookedUpCounty?.reason_flags?.length
    ? lookedUpCounty.reason_flags.map(toPlainReason)
    : ["No major shortage flags compared to other counties"]

  return (
    <>
      <section
        aria-labelledby="priority-index-heading"
        className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
          <div className="min-w-0">
            <h2 id="priority-index-heading" className={HEADING_STYLES.h2}>
              Counties Needing Attention First
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-5 text-slate-600">
              Each county is scored out of 100 for clinic shortages, missing
              services, and population demand. Higher score means more urgent
              need.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setIsMethodologyOpen(true)}
              className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
            >
              How scores work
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
            aria-label="Filter counties by need level"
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

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="quick-county-check" className="sr-only">
              Check your county
            </label>
            <select
              id="quick-county-check"
              aria-label="Check your county"
              value={selectedCountyLookup}
              onChange={(event) => setSelectedCountyLookup(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">Check your county...</option>
              {countiesAlphabetical.map((county) => (
                <option key={county.county} value={county.county}>
                  {county.county}
                </option>
              ))}
            </select>

            <p className="text-xs tabular-nums text-slate-500">
              {`Showing ${filteredPriorityIndex.length} of ${priorityIndex.length} counties`}
            </p>
          </div>
        </div>

        {lookedUpCounty ? (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-950">
                  {lookedUpCounty.county}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-700">
                  {`Rank #${lookedUpRank} of ${priorityIndex.length} · Score ${formatScore(
                    lookedUpCounty.priority_score
                  )} / 100`}
                </span>
                <span
                  className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                    lookedUpCounty.priority_level
                  )}`}
                >
                  {getTierDisplayLabel(lookedUpCounty.priority_level)}
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-700">
                <span className="font-semibold text-slate-900">Why: </span>
                {lookedUpReasons.join(" · ")}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveCountyModal(lookedUpCounty)}
                className="rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-teal-800"
              >
                See clinics &amp; services
              </button>
              <Link
                to={`/county-explorer?county=${encodeURIComponent(
                  lookedUpCounty.county
                )}`}
                className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-900 transition hover:bg-teal-50"
              >
                Compare county
              </Link>
              <button
                type="button"
                onClick={() => setSelectedCountyLookup("")}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-white/70"
              >
                Clear
              </button>
            </div>
          </div>
        ) : null}

        {filteredPriorityIndex.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed bg-slate-50 p-6 text-sm font-medium text-slate-700">
            No counties match this filter. Try All 47 or another need level.
          </div>
        ) : (
          <>
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-2.5 py-2">Rank</th>
                    <th className="px-2.5 py-2">County</th>
                    <th className="px-2.5 py-2">Need (/100)</th>
                    <th className="px-2.5 py-2">Status</th>
                    <th
                      className="px-2.5 py-2"
                      title="Few clinics relative to county population"
                    >
                      Shortage
                    </th>
                    <th
                      className="px-2.5 py-2"
                      title="Share of clinics missing key services"
                    >
                      Services
                    </th>
                    <th
                      className="px-2.5 py-2"
                      title="Heavy reliance on one type of clinic owner"
                    >
                      Govt Mix
                    </th>
                    <th
                      className="px-2.5 py-2"
                      title="Population size and crowding pressure"
                    >
                      Pop.
                    </th>
                    <th className="px-2.5 py-2">Main reasons</th>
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
                        onClick={() => setActiveCountyModal(county)}
                        className={`group cursor-pointer border-b border-slate-100 transition-colors last:border-0 ${
                          isTopPriority
                            ? "bg-rose-50/45 hover:bg-rose-50/80"
                            : "hover:bg-slate-50"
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
                        <td className="px-2.5 py-2.5">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              setActiveCountyModal(county)
                            }}
                            className={`inline-flex items-center gap-1 text-left underline-offset-2 group-hover:underline focus:underline focus:outline-none ${
                              isTopPriority
                                ? "text-base font-bold text-slate-950 group-hover:text-rose-900"
                                : "font-semibold text-slate-900 group-hover:text-teal-800"
                            }`}
                          >
                            <span>{county.county}</span>
                            <svg
                              className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                fillRule="evenodd"
                                d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </button>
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
                            {getTierDisplayLabel(county.priority_level)}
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
                                  {toPlainReason(flag)}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">
                                No major shortage flags
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-slate-500">
                Click any county row to see its clinics, services, maternal
                health, and cancer data. All sub-scores are out of 100 (higher
                number means a bigger gap).
              </p>
            </div>

            <div className="mt-3.5 space-y-3 md:hidden">
              {filteredPriorityIndex.map((county) => {
                const rank = getNationalRank(priorityIndex, county.county)
                const isTopPriority = rank === 1
                const flags = Array.isArray(county.reason_flags)
                  ? county.reason_flags.slice(0, 3)
                  : []
                const subScores = [
                  {
                    label: "Clinics",
                    value: county.component_scores?.access_risk,
                  },
                  {
                    label: "Services",
                    value: county.component_scores?.service_risk,
                  },
                  {
                    label: "Govt Mix",
                    value: county.component_scores?.ownership_risk,
                  },
                  {
                    label: "Pop.",
                    value: county.component_scores?.population_pressure,
                  },
                ]

                return (
                  <div
                    key={county.county}
                    onClick={() => setActiveCountyModal(county)}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                      isTopPriority
                        ? "border-rose-200 bg-rose-50/40 active:bg-rose-50/70"
                        : "border-slate-200 bg-slate-50/70 active:bg-slate-100"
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
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setActiveCountyModal(county)
                          }}
                          className="inline-flex items-center gap-1 text-left text-base font-bold text-slate-950"
                        >
                          <span>{county.county}</span>
                          <svg
                            className="h-4 w-4 text-slate-500"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path
                              fillRule="evenodd"
                              d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>
                        <p className="text-xs text-slate-700">
                          Need score: {formatScore(county.priority_score)} / 100
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                          county.priority_level
                        )}`}
                      >
                        {getTierDisplayLabel(county.priority_level)}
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
                            {toPlainReason(flag)}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500">
                          No major shortage flags
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-xs">
                      {subScores.map((item) => {
                        const tag = getSubScoreTag(item.value)
                        return (
                          <div
                            key={item.label}
                            className="rounded-xl bg-white px-1 py-2"
                          >
                            <p className="text-[10px] font-semibold uppercase text-slate-500">
                              {item.label}
                            </p>
                            <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                              {formatScore(item.value)}
                            </p>
                            <p
                              className={`mt-0.5 text-[10px] font-semibold ${tag.className}`}
                            >
                              {tag.text}
                            </p>
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          setActiveCountyModal(county)
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800"
                      >
                        <span>{`See ${county.county}'s clinics & services`}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        <div className="mt-4 grid gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">
              Clinic shortage
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              How many clinics, government clinics, and HIV clinics serve every
              100,000 people.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">
              Missing services
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Whether existing clinics offer family planning, inpatient care,
              child care, and HIV treatment.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">
              Govt / single-owner mix
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Flags counties relying heavily on one clinic owner with few
              private or mission alternatives.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-semibold text-slate-900">
              Population pressure
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-600">
              Counties with large or crowded populations that place heavier
              demand on clinics.
            </p>
          </div>
        </div>
      </section>

      {isMethodologyOpen ? (
        <MethodologyModal onClose={() => setIsMethodologyOpen(false)} />
      ) : null}

      {activeCountyModal ? (
        <CountyQuickViewModal
          county={activeCountyModal}
          rank={getNationalRank(priorityIndex, activeCountyModal.county)}
          totalCounties={priorityIndex.length}
          onClose={() => setActiveCountyModal(null)}
          onViewFacilities={onSelectCountyFacilities}
        />
      ) : null}
    </>
  )
}

export default PriorityIndexSection
