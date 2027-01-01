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

const TIER_FILTER_CARDS = [
  {
    value: "High",
    label: "Urgent",
    exportLabel: "Urgent",
    range: "70 to 100",
    dotColor: "#be123c",
    activeRing: "border-rose-500 bg-rose-50/80 ring-1 ring-rose-300",
    idleStyle:
      "border-stone-200 bg-white hover:border-rose-300 hover:bg-rose-50/40",
    countColor: "text-rose-800",
  },
  {
    value: "Medium",
    label: "Medium",
    exportLabel: "Medium",
    range: "40 to 69.9",
    dotColor: "#f59e0b",
    activeRing: "border-amber-500 bg-amber-50/80 ring-1 ring-amber-300",
    idleStyle:
      "border-stone-200 bg-white hover:border-amber-300 hover:bg-amber-50/40",
    countColor: "text-amber-900",
  },
  {
    value: "Low",
    label: "Lower",
    exportLabel: "Lower",
    range: "Below 40",
    dotColor: "#6ee7b7",
    activeRing: "border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-300",
    idleStyle:
      "border-stone-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40",
    countColor: "text-emerald-900",
  },
  {
    value: "All",
    label: "All 47",
    exportLabel: "All counties",
    range: "Every county",
    dotColor: "#475569",
    activeRing: "border-slate-500 bg-slate-100 ring-1 ring-slate-300",
    idleStyle:
      "border-stone-200 bg-white hover:border-slate-300 hover:bg-stone-50",
    countColor: "text-slate-900",
  },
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

  const activeFilter = TIER_FILTER_CARDS.find(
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

  const listHeading =
    selectedPriorityLevel === "All"
      ? `All ${rankedCounties.length} counties`
      : `${activeFilter?.label || selectedPriorityLevel} counties (${filteredCounties.length} of ${rankedCounties.length})`

  return (
    <>
      <section aria-labelledby="priority-index-heading" className="space-y-5">
        {/* Opening hero: Kenya Need Map paired with ranking controls & single tier filter cards */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:items-start">
          <HeroNeedMap
            rankedCounties={rankedCounties}
            onSelectCounty={(county) => setActiveCountyName(county.county)}
          />

          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 id="priority-index-heading" className={HEADING_STYLES.h2}>
                  Counties Needing Attention First
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Each county is scored out of 100 across{" "}
                  <strong className="font-semibold text-slate-800">
                    9,531 facilities listed as operational
                  </strong>{" "}
                  (excluding 952 non-operational rows: 527 Not-Operational, 401
                  Pending Opening, 24 Unknown; static legacy snapshot, not live
                  verification). Higher scores signal wider structural gaps.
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

            <p className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs leading-5 text-slate-700">
              <strong className="font-semibold text-slate-900">Scope:</strong>{" "}
              Undated legacy KMFL extract (all ownership types, listed as
              operational) paired with 2019 KNBS population figures;
              &ldquo;Urgent&rdquo; does not include KDHS 2022 health-need data,
              medicine stock, staffing, affordability, or patient utilization.
            </p>

            {/* Sensitivity toggle addressing single-owner reliance */}
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
                  #1: {topInActive?.county} (
                  {formatScore(topInActive?.active_score)})
                </span>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-600">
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
                    while Bomet shifts from #1 to #{bometInActive?.active_rank}{" "}
                    ({formatScore(bometInActive?.active_score)}).
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-slate-900">
                      Why Bomet is #1:
                    </strong>{" "}
                    {Number(bometInActive?.ownership_points ?? 20).toFixed(0)} of
                    Bomet&apos;s {formatScore(bometInActive?.active_score)} points
                    come from relying heavily on government facilities (
                    {Math.round(
                      Number(bometInActive?.input_metrics?.public_share ?? 86)
                    )}
                    % public among facilities listed as operational). Switch to{" "}
                    <em>Core access &amp; services only</em> to test the ranking
                    with owner mix shown as context only.
                  </>
                )}
              </p>
            </div>

            {/* Single tier filter control matching the 3 map tiers + All 47 */}
            <div
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
              role="group"
              aria-label="Filter counties by need level"
            >
              {TIER_FILTER_CARDS.map((tier) => {
                const isSelected = selectedPriorityLevel === tier.value
                return (
                  <button
                    key={tier.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPriorityLevel(tier.value)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      isSelected ? tier.activeRing : tier.idleStyle
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-sm border border-black/10"
                        style={{ backgroundColor: tier.dotColor }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                        {tier.label}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-2xl font-bold tabular-nums ${tier.countColor}`}
                    >
                      {summary[tier.value]}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {tier.range}
                    </p>
                  </button>
                )
              })}
            </div>

            {/* Quick county check beside the map */}
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label
                  htmlFor="quick-county-check"
                  className="text-sm font-semibold text-slate-900"
                >
                  Jump straight to a county
                </label>

                <select
                  id="quick-county-check"
                  aria-label="Check your county"
                  value={selectedCountyLookup}
                  onChange={(event) =>
                    setSelectedCountyLookup(event.target.value)
                  }
                  className="min-h-10 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 transition hover:border-stone-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100 sm:w-64"
                >
                  <option value="">Choose any of the 47 counties...</option>
                  {countiesAlphabetical.map((county) => (
                    <option key={county.county} value={county.county}>
                      {county.county}
                    </option>
                  ))}
                </select>
              </div>

              {lookedUpCounty ? (
                <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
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
                      <span className="font-semibold text-slate-900">
                        Why:{" "}
                      </span>
                      {lookedUpReasons.join(" · ")}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveCountyName(lookedUpCounty.county)}
                      className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900"
                    >
                      See details
                    </button>
                    <Link
                      to={`/county-explorer?county=${encodeURIComponent(
                        lookedUpCounty.county
                      )}`}
                      className="rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-50"
                    >
                      Compare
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
            </div>
          </div>
        </div>

        {/* Single ranked county list (filtered by the tier cards above) */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-2.5 border-b border-stone-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className={HEADING_STYLES.h3}>{listHeading}</h3>
              <p className="mt-0.5 text-xs text-slate-600">
                {isCoreMode
                  ? "Ranked by Core access & services only · Click a tier card above to filter"
                  : "Ranked by Standard index (with owner mix) · Click a tier card above to filter"}
              </p>
            </div>

            <PriorityExportMenu
              selectedPriorityLevel={selectedPriorityLevel}
              activeFilterExportLabel={activeFilter?.exportLabel}
              filteredCounties={filteredCounties}
              allCounties={rankedCounties}
              rankingMode={rankingMode}
            />
          </div>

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
