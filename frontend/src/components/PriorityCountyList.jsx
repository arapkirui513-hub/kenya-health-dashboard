import {
  formatScore,
  getSubScoreTag,
  getTierDisplayLabel,
} from "../utils/countyMetrics"
import { RANKING_MODES, toPlainReason } from "../utils/priorityRanking"

function getPriorityBadgeClass(level) {
  if (level === "High") {
    return "border-rose-300 bg-rose-50 text-rose-900"
  }
  if (level === "Medium") {
    return "border-amber-300 bg-amber-50 text-amber-900"
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-900"
}

function getScoreBarClass(level) {
  if (level === "High") return "bg-rose-600"
  if (level === "Medium") return "bg-amber-500"
  return "bg-emerald-600"
}

function ScoreBar({ value, level }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="mt-1.5 h-1.5 rounded-full bg-stone-200/80">
      <div
        className={`h-1.5 rounded-full ${getScoreBarClass(level)}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  )
}

function RankShiftBadge({ shift }) {
  if (!shift) return null
  const movedUp = shift > 0
  return (
    <span
      title={
        movedUp
          ? `Moved up ${shift} places compared to the standard index`
          : `Moved down ${Math.abs(shift)} places compared to the standard index`
      }
      className={`ml-1.5 inline-flex rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
        movedUp
          ? "bg-rose-100 text-rose-900"
          : "bg-stone-200 text-slate-700"
      }`}
    >
      {movedUp ? `↑${shift}` : `↓${Math.abs(shift)}`}
    </span>
  )
}

export default function PriorityCountyList({
  counties,
  rankingMode,
  onSelectCounty,
}) {
  const isCoreMode = rankingMode === RANKING_MODES.CORE_NEED

  if (counties.length === 0) {
    return (
      <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-stone-50 p-6 text-sm font-medium text-slate-700">
        No counties match this filter. Try All 47 or another need level.
      </div>
    )
  }

  return (
    <>
      <div className="mt-3 hidden overflow-x-auto md:block">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-slate-600">
              <th className="px-2.5 py-2.5">Rank</th>
              <th className="px-2.5 py-2.5">County</th>
              <th className="px-2.5 py-2.5">
                {isCoreMode ? "Core need (/100)" : "Need (/100)"}
              </th>
              <th className="px-2.5 py-2.5">Status</th>
              <th
                className="px-2.5 py-2.5"
                title="Few health facilities relative to county population"
              >
                Shortage
              </th>
              <th
                className="px-2.5 py-2.5"
                title="Share of health facilities missing key services"
              >
                Services
              </th>
              <th
                className="px-2.5 py-2.5"
                title={
                  isCoreMode
                    ? "Shown as context only (excluded from core score)"
                    : "Reliance on one owner type (20% of standard score)"
                }
              >
                {isCoreMode ? "Owner mix (context)" : "Single-owner"}
              </th>
              <th
                className="px-2.5 py-2.5"
                title="Population size and crowding pressure"
              >
                Pop.
              </th>
              <th className="px-2.5 py-2.5">Main reasons</th>
            </tr>
          </thead>
          <tbody>
            {counties.map((county) => {
              const rank = county.active_rank
              const isTopPriority = rank === 1
              const flags = (county.active_reason_flags || []).slice(0, 3)

              return (
                <tr
                  key={county.county}
                  onClick={() => onSelectCounty(county)}
                  className={`group cursor-pointer border-b border-stone-100 transition-colors last:border-0 ${
                    isTopPriority
                      ? "bg-rose-50/45 hover:bg-rose-50/80"
                      : "hover:bg-stone-50"
                  }`}
                >
                  <td
                    className={`whitespace-nowrap px-2.5 py-2.5 font-semibold tabular-nums ${
                      isTopPriority
                        ? "border-l-2 border-l-rose-600 text-rose-900"
                        : "text-slate-700"
                    }`}
                  >
                    <span>#{rank}</span>
                    {isCoreMode ? (
                      <RankShiftBadge shift={county.rank_shift} />
                    ) : null}
                  </td>
                  <td className="px-2.5 py-2.5">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelectCounty(county)
                      }}
                      className={`inline-flex items-center gap-1 text-left underline-offset-2 group-hover:underline ${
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
                  <td className="w-28 px-2.5 py-2.5">
                    <span
                      className={`font-bold tabular-nums ${
                        isTopPriority
                          ? "text-base text-slate-950"
                          : "text-slate-900"
                      }`}
                    >
                      {formatScore(county.active_score)}
                    </span>
                    <ScoreBar
                      value={county.active_score}
                      level={county.active_level}
                    />
                  </td>
                  <td className="px-2.5 py-2.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                        county.active_level
                      )}`}
                    >
                      {getTierDisplayLabel(county.active_level)}
                    </span>
                  </td>
                  <td className="px-2.5 py-2.5 tabular-nums text-slate-800">
                    {formatScore(county.component_scores?.access_risk)}
                  </td>
                  <td className="px-2.5 py-2.5 tabular-nums text-slate-800">
                    {formatScore(county.component_scores?.service_risk)}
                  </td>
                  <td
                    className={`px-2.5 py-2.5 tabular-nums ${
                      isCoreMode ? "text-slate-500" : "text-slate-800"
                    }`}
                  >
                    <span>
                      {formatScore(county.component_scores?.ownership_risk)}
                    </span>
                    {!isCoreMode && county.ownership_points >= 15 ? (
                      <span className="ml-1 text-xs text-slate-500">
                        (+{county.ownership_points.toFixed(0)}pts)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-2.5 py-2.5 tabular-nums text-slate-800">
                    {formatScore(county.component_scores?.population_pressure)}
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
                                : "border-stone-200 bg-stone-50 text-slate-700"
                            }`}
                          >
                            {toPlainReason(flag)}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-600">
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
        <p className="mt-2.5 text-xs text-slate-600">
          Click any county row to see its health facilities, services, maternal
          health, and cancer data. Sub-scores run from 0 to 100 (higher means a
          bigger gap).
        </p>
      </div>

      <div className="mt-3.5 space-y-3 md:hidden">
        {counties.map((county) => {
          const rank = county.active_rank
          const isTopPriority = rank === 1
          const flags = (county.active_reason_flags || []).slice(0, 3)
          const subScores = [
            {
              label: "Shortage",
              value: county.component_scores?.access_risk,
            },
            {
              label: "Services",
              value: county.component_scores?.service_risk,
            },
            {
              label: isCoreMode ? "Owner (ctx)" : "Owner",
              value: county.component_scores?.ownership_risk,
              muted: isCoreMode,
            },
            {
              label: "Pop.",
              value: county.component_scores?.population_pressure,
            },
          ]

          return (
            <div
              key={county.county}
              onClick={() => onSelectCounty(county)}
              className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                isTopPriority
                  ? "border-rose-200 bg-rose-50/40 active:bg-rose-50/70"
                  : "border-stone-200 bg-stone-50/60 active:bg-stone-100"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p
                    className={`text-xs font-semibold uppercase tracking-wide ${
                      isTopPriority ? "text-rose-900" : "text-slate-600"
                    }`}
                  >
                    <span>Rank #{rank}</span>
                    {isCoreMode ? (
                      <RankShiftBadge shift={county.rank_shift} />
                    ) : null}
                  </p>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectCounty(county)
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
                    {isCoreMode ? "Core need score" : "Need score"}:{" "}
                    {formatScore(county.active_score)} / 100
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                    county.active_level
                  )}`}
                >
                  {getTierDisplayLabel(county.active_level)}
                </span>
              </div>

              <ScoreBar
                value={county.active_score}
                level={county.active_level}
              />

              <div className="mt-3 flex flex-wrap gap-1.5">
                {flags.length > 0 ? (
                  flags.map((flag) => (
                    <span
                      key={flag}
                      className={`rounded-full border px-2.5 py-0.5 text-xs ${
                        isTopPriority
                          ? "border-rose-200 bg-white font-medium text-slate-900"
                          : "border-stone-200 bg-white text-slate-700"
                      }`}
                    >
                      {toPlainReason(flag)}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-600">
                    No major shortage flags
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                {subScores.map((item) => {
                  const tag = getSubScoreTag(item.value)
                  return (
                    <div
                      key={item.label}
                      className={`rounded-xl bg-white px-2 py-2 ${
                        item.muted ? "opacity-75" : ""
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-600">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                        {formatScore(item.value)}
                      </p>
                      <p className={`mt-0.5 text-xs font-semibold ${tag.className}`}>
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
                    onSelectCounty(county)
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800"
                >
                  <span>{`See ${county.county}'s facilities & services`}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
