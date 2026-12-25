import { useMemo } from "react"
import { HEADING_STYLES } from "../config/typography"
import healthNeedIndex from "../data/snapshot/county-health-needs.json"

const formatScore = (value) => Number(value || 0).toFixed(2)

const getLevelStyles = (level) => {
  if (level === "High Health Need") {
    return "bg-rose-50 text-rose-700 ring-rose-200"
  }

  if (level === "Moderate Health Need") {
    return "bg-amber-50 text-amber-800 ring-amber-200"
  }

  return "bg-emerald-50 text-emerald-800 ring-emerald-200"
}

const PLAIN_HEALTH_NEED_FLAGS = {
  "High teenage pregnancy": "High teenage pregnancy rate",
  "High unmet need for family planning": "Many women lack family planning",
  "Low ANC 4+ visit coverage": "Fewer mothers get 4+ clinic checkups",
  "Low basic vaccination coverage": "Lower child vaccination rate",
  "Low facility delivery coverage": "Fewer births happen in a clinic",
  "Low modern contraceptive use": "Low modern family planning use",
  "Low skilled delivery coverage": "Fewer births with a skilled nurse/doctor",
}

const formatNeedFlags = (flags, limit) => {
  if (!flags?.length) return "No major flags"
  return flags
    .slice(0, limit)
    .map((flag) => PLAIN_HEALTH_NEED_FLAGS[flag] || flag)
    .join(", ")
}

const getScoreBarWidth = (score) => {
  const value = Number(score || 0)
  return `${Math.min(Math.max(value, 0), 100)}%`
}

function HealthNeedIndexSection({ embedded = false }) {
  const summary = useMemo(() => {
    if (!healthNeedIndex.length) {
      return {
        topCounty: null,
        averageScore: 0,
        highCount: 0,
        moderateCount: 0,
        lowerCount: 0,
      }
    }

    const totalScore = healthNeedIndex.reduce(
      (sum, county) => sum + Number(county.health_need_score || 0),
      0
    )

    return {
      topCounty: healthNeedIndex[0],
      averageScore: totalScore / healthNeedIndex.length,
      highCount: healthNeedIndex.filter(
        (county) => county.health_need_level === "High Health Need"
      ).length,
      moderateCount: healthNeedIndex.filter(
        (county) => county.health_need_level === "Moderate Health Need"
      ).length,
      lowerCount: healthNeedIndex.filter(
        (county) => county.health_need_level === "Lower Health Need"
      ).length,
    }
  }, [])

  const topCounties = healthNeedIndex.slice(0, 10)
  const SubHeading = embedded ? "h4" : "h3"
  const subHeadingClass = embedded ? HEADING_STYLES.h4 : HEADING_STYLES.h3

  const content = (
    <>
      {!embedded ? (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className={HEADING_STYLES.h2}>Health Need Index</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              This index ranks counties using KDHS 2022 reproductive health,
              maternal care, and child immunization indicators. Higher scores
              indicate greater health need.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Highest need county
          </p>
          <p className="mt-1.5 text-xl font-bold text-slate-950">
            {summary.topCounty?.county || "N/A"}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            Score {formatScore(summary.topCounty?.health_need_score)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Average score
          </p>
          <p className="mt-1.5 text-xl font-bold text-slate-950">
            {formatScore(summary.averageScore)}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Across 47 counties</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            High need
          </p>
          <p className="mt-1.5 text-xl font-bold text-rose-700">
            {summary.highCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Score 60-100</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Moderate need
          </p>
          <p className="mt-1.5 text-xl font-bold text-amber-800">
            {summary.moderateCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Score 35-59</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Lower need
          </p>
          <p className="mt-1.5 text-xl font-bold text-emerald-800">
            {summary.lowerCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Score 0-34</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
        <p className="text-xs font-semibold text-emerald-900">
          KDHS 2022 formula
        </p>
        <p className="mt-1 text-xs leading-5 text-emerald-900">
          Teenage Pregnancy Risk 15% + Family Planning Need Risk 25% + Maternal
          Care Gap Risk 40% + Child Immunization Gap Risk 20%.
        </p>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <SubHeading className={subHeadingClass}>
            Top 10 health-need counties
          </SubHeading>
          <p className="text-xs text-slate-600">Sorted by score descending</p>
        </div>

        <div className="mt-3 hidden overflow-hidden rounded-xl border border-slate-200 sm:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Rank</th>
                <th className="px-4 py-2.5">County</th>
                <th className="px-4 py-2.5">Score</th>
                <th className="px-4 py-2.5">Level</th>
                <th className="px-4 py-2.5">Key flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {topCounties.map((county, index) => (
                <tr key={county.county}>
                  <td className="px-4 py-2.5 font-semibold text-slate-700">
                    #{index + 1}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-950">
                    {county.county}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex min-w-36 items-center gap-3">
                      <span className="w-12 font-semibold tabular-nums text-slate-950">
                        {formatScore(county.health_need_score)}
                      </span>
                      <div className="h-2 flex-1 rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-emerald-600"
                          style={{
                            width: getScoreBarWidth(county.health_need_score),
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${getLevelStyles(
                        county.health_need_level
                      )}`}
                    >
                      {county.health_need_level}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {formatNeedFlags(county.reason_flags, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 grid gap-3 sm:hidden">
          {topCounties.map((county, index) => (
            <div key={county.county} className="rounded-xl border p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-600">
                    #{index + 1}
                  </p>
                  <p className="text-sm font-bold text-slate-950">
                    {county.county}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${getLevelStyles(
                    county.health_need_level
                  )}`}
                >
                  {county.health_need_level}
                </span>
              </div>

              <p className="mt-2 text-sm font-semibold text-slate-950">
                Score {formatScore(county.health_need_score)}
              </p>

              <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-emerald-600"
                  style={{ width: getScoreBarWidth(county.health_need_score) }}
                />
              </div>

              <p className="mt-2 text-xs text-slate-600">
                {formatNeedFlags(county.reason_flags, 3)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  )

  if (embedded) {
    return <div>{content}</div>
  }

  return (
    <section className="mt-6 rounded-2xl border bg-white p-4 shadow-sm sm:mt-8 sm:p-6">
      {content}
    </section>
  )
}

export default HealthNeedIndexSection
