import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { HEADING_STYLES } from "../config/typography"
import { formatScore, getTierDisplayLabel } from "../utils/countyMetrics"
import {
  RANKING_MODES,
  findRankedCounty,
  getRankedCounties,
  toPlainReason,
} from "../utils/priorityRanking"
import CountyQuickViewModal from "./CountyQuickViewModal"
import HeroNeedMap from "./HeroNeedMap"
import PriorityCountyList from "./PriorityCountyList"
import PriorityExportMenu from "./PriorityExportMenu"
import PriorityMethodologyModal from "./PriorityMethodologyModal"
import priorityIndex from "../data/snapshot/planning-priority-index.json"

const PRIORITY_LEVEL_FILTERS = [
  { label: "Urgent", exportLabel: "High priority", value: "High" },
  { label: "Medium", exportLabel: "Medium priority", value: "Medium" },
  { label: "Lower need", exportLabel: "Low priority", value: "Low" },
  { label: "All 47", exportLabel: "All counties", value: "All" },
]

function getPriorityBadgeClass(level) {
  if (level === "High") {
    return "border-rose-300 bg-rose-50 text-rose-900"
  }
  if (level === "Medium") {
    return "border-amber-300 bg-amber-50 text-amber-900"
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-900"
}

function getFilterButtonClass(isSelected) {
  return isSelected
    ? "border-slate-500 bg-slate-900 text-white"
    : "border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50"
}

function getFilterCountClass(value, isSelected) {
  if (isSelected) {
    return "bg-white/20 text-white"
  }
  if (value === "High") return "bg-rose-50 text-rose-800"
  if (value === "Medium") return "bg-amber-50 text-amber-800"
  if (value === "Low") return "bg-emerald-50 text-emerald-800"
  return "bg-stone-100 text-slate-700"
}

function PriorityIndexSection({ onSelectCountyFacilities }) {
  const [rankingMode, setRankingMode] = useState(RANKING_MODES.STANDARD)
  const [selectedPriorityLevel, setSelectedPriorityLevel] = useState("High")
  const [selectedCountyLookup, setSelectedCountyLookup] = useState("")
  const [activeCountyName, setActiveCountyName] = useState(null)
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false)

  const rankedCounties = useMemo(
    () => getRankedCounties(priorityIndex, rankingMode),
    [rankingMode]
  )

  const summary = useMemo(() => {
    const high = rankedCounties.filter(
      (county) => county.active_level === "High"
    ).length
    const medium = rankedCounties.filter(
      (county) => county.active_level === "Medium"
    ).length
    const low = rankedCounties.filter(
      (county) => county.active_level === "Low"
    ).length

    return {
      High: high,
      Medium: medium,
      Low: low,
      All: rankedCounties.length,
    }
  }, [rankedCounties])

  const topFiveCounties = useMemo(
    () => rankedCounties.slice(0, 5),
    [rankedCounties]
  )

  const countiesAlphabetical = useMemo(() => {
    return [...rankedCounties].sort((a, b) => a.county.localeCompare(b.county))
  }, [rankedCounties])

  const lookedUpCounty = useMemo(() => {
    if (!selectedCountyLookup) return null
    return findRankedCounty(rankedCounties, selectedCountyLookup)
  }, [rankedCounties, selectedCountyLookup])

  const filteredCounties = useMemo(() => {
    if (selectedPriorityLevel === "All") {
      return rankedCounties
    }
    return rankedCounties.filter(
      (county) => county.active_level === selectedPriorityLevel
    )
  }, [rankedCounties, selectedPriorityLevel])

  const activeModalCounty = useMemo(() => {
    if (!activeCountyName) return null
    return findRankedCounty(rankedCounties, activeCountyName)
  }, [rankedCounties, activeCountyName])

  const activeFilter = PRIORITY_LEVEL_FILTERS.find(
    (filter) => filter.value === selectedPriorityLevel
  )

  const isCoreMode = rankingMode === RANKING_MODES.CORE_NEED
  const bometInActive = useMemo(
    () => findRankedCounty(rankedCounties, "Bomet"),
    [rankedCounties]
  )
  const topInActive = rankedCounties[0]
  const lookedUpReasons = lookedUpCounty?.active_reason_flags?.length
    ? lookedUpCounty.active_reason_flags.map(toPlainReason)
    : ["No major shortage flags compared to other counties"]

  return (
    <>
      <section aria-labelledby="priority-index-heading" className="space-y-6">
        {/* Opening visual: Kenya Need Map beside Top 5 Counties */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-stretch">
          <HeroNeedMap
            rankedCounties={rankedCounties}
            onSelectCounty={(county) => setActiveCountyName(county.county)}
          />

          <div className="flex flex-col justify-between">
            <div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 id="priority-index-heading" className={HEADING_STYLES.h2}>
                    Counties Needing Attention First
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Each county is scored out of 100 across health facility
                    shortages, missing services, and population demand. Higher
                    scores mean more urgent need.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsMethodologyOpen(true)}
                  className="inline-flex min-h-9 shrink-0 items-center justify-center self-start whitespace-nowrap rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-50"
                >
                  How scores work
                </button>
              </div>

              {/* Sensitivity toggle addressing single-owner reliance */}
              <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div
                    role="group"
                    aria-label="Choose ranking formula"
                    className="inline-flex flex-wrap gap-1 rounded-lg bg-stone-100 p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={!isCoreMode}
                      onClick={() => setRankingMode(RANKING_MODES.STANDARD)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        !isCoreMode
                          ? "bg-white text-slate-950 shadow-sm"
                          : "text-slate-700 hover:text-slate-950"
                      }`}
                    >
                      Standard index (with owner mix)
                    </button>
                    <button
                      type="button"
                      aria-pressed={isCoreMode}
                      onClick={() => setRankingMode(RANKING_MODES.CORE_NEED)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        isCoreMode
                          ? "bg-emerald-800 text-white shadow-sm"
                          : "text-slate-700 hover:text-slate-950"
                      }`}
                    >
                      Core access &amp; services only
                    </button>
                  </div>

                  <span className="text-xs font-medium text-slate-600">
                    {summary.High} urgent · {summary.Medium} medium ·{" "}
                    {summary.Low} lower
                  </span>
                </div>

                <p className="mt-2 text-xs leading-5 text-slate-600">
                  {isCoreMode ? (
                    <>
                      <strong className="font-semibold text-slate-900">
                        Single-owner reliance removed:
                      </strong>{" "}
                      Ranks purely on facility shortage (50%), missing services
                      (37.5%), and population pressure (12.5%).{" "}
                      <strong className="font-semibold text-slate-900">
                        {topInActive?.county} moves to #1 (
                        {formatScore(topInActive?.active_score)})
                      </strong>{" "}
                      while Bomet shifts from #1 to #
                      {bometInActive?.active_rank} (
                      {formatScore(bometInActive?.active_score)}).
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold text-slate-900">
                        Why Bomet is #1:
                      </strong>{" "}
                      20 of Bomet&apos;s 80.1 points come from relying heavily on
                      government facilities (86% public). Switch to{" "}
                      <em>Core access &amp; services only</em> to test the
                      ranking with owner mix shown as context only.
                    </>
                  )}
                </p>
              </div>

              {/* Top 5 list beside the map */}
              <div className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
                {topFiveCounties.map((county) => {
                  const isFirst = county.active_rank === 1
                  const flags = (county.active_reason_flags || []).slice(0, 2)
                  return (
                    <button
                      key={county.county}
                      type="button"
                      onClick={() => setActiveCountyName(county.county)}
                      className={`flex w-full items-start justify-between gap-3 px-2 py-3 text-left transition hover:bg-white/80 ${
                        isFirst ? "bg-rose-50/45" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              isFirst ? "text-rose-800" : "text-slate-600"
                            }`}
                          >
                            #{county.active_rank}
                          </span>
                          <span className="text-base font-bold text-slate-950">
                            {county.county}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                              county.active_level
                            )}`}
                          >
                            {getTierDisplayLabel(county.active_level)}
                          </span>
                          {!isCoreMode && county.ownership_points >= 15 ? (
                            <span className="text-xs text-slate-600">
                              ({county.ownership_points.toFixed(0)} pts from
                              owner mix)
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          {flags.length > 0
                            ? flags.map(toPlainReason).join(" · ")
                            : "Combined facility shortage and service gaps"}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="text-lg font-bold tabular-nums text-slate-950">
                          {formatScore(county.active_score)}
                        </span>
                        <span className="block text-xs text-slate-500">
                          out of 100
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Full filterable county ranking table */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 border-b border-stone-200 pb-3 lg:flex-row lg:items-center lg:justify-between">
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
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${getFilterButtonClass(
                      isSelected
                    )}`}
                  >
                    <span>{filter.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${getFilterCountClass(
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
                onChange={(event) =>
                  setSelectedCountyLookup(event.target.value)
                }
                className="min-h-9 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-stone-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Check your county...</option>
                {countiesAlphabetical.map((county) => (
                  <option key={county.county} value={county.county}>
                    {county.county}
                  </option>
                ))}
              </select>

              <PriorityExportMenu
                selectedPriorityLevel={selectedPriorityLevel}
                activeFilterExportLabel={activeFilter?.exportLabel}
                filteredCounties={filteredCounties}
                allCounties={priorityIndex}
              />
            </div>
          </div>

          {lookedUpCounty ? (
            <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-950">
                    {lookedUpCounty.county}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-slate-700">
                    {`Rank #${lookedUpCounty.active_rank} of ${rankedCounties.length} · Score ${formatScore(
                      lookedUpCounty.active_score
                    )} / 100`}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                      lookedUpCounty.active_level
                    )}`}
                  >
                    {getTierDisplayLabel(lookedUpCounty.active_level)}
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
                  onClick={() => setActiveCountyName(lookedUpCounty.county)}
                  className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900"
                >
                  See facilities &amp; services
                </button>
                <Link
                  to={`/county-explorer?county=${encodeURIComponent(
                    lookedUpCounty.county
                  )}`}
                  className="rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-50"
                >
                  Compare county
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedCountyLookup("")}
                  className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white/70"
                >
                  Clear
                </button>
              </div>
            </div>
          ) : null}

          <PriorityCountyList
            counties={filteredCounties}
            rankingMode={rankingMode}
            onSelectCounty={(county) => setActiveCountyName(county.county)}
          />
        </div>
      </section>

      {isMethodologyOpen ? (
        <PriorityMethodologyModal onClose={() => setIsMethodologyOpen(false)} />
      ) : null}

      {activeModalCounty ? (
        <CountyQuickViewModal
          county={activeModalCounty}
          rank={activeModalCounty.active_rank}
          totalCounties={rankedCounties.length}
          activeScore={activeModalCounty.active_score}
          activeLevel={activeModalCounty.active_level}
          rankingModeLabel={
            isCoreMode ? "Core access & services" : "Standard index"
          }
          onClose={() => setActiveCountyName(null)}
          onViewFacilities={onSelectCountyFacilities}
        />
      ) : null}
    </>
  )
}

export default PriorityIndexSection
