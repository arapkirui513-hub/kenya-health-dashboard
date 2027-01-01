import { useMemo } from "react"
import { HEADING_STYLES } from "../config/typography"
import needAccessGapIndex from "../data/snapshot/need-access-gap-index.json"

function formatScore(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) return "0.0"

  return number.toFixed(1)
}

function normalizeScore(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) return 0

  return number <= 1 ? number * 100 : number
}

function normalizeGapLevel(level, score) {
  const text = String(level || "").toLowerCase()

  if (text.includes("high")) return "High"
  if (text.includes("moderate") || text.includes("medium")) return "Moderate"
  if (text.includes("low") || text.includes("lower")) return "Lower"

  const normalizedScore = normalizeScore(score)

  if (normalizedScore >= 70) return "High"
  if (normalizedScore >= 40) return "Moderate"

  return "Lower"
}

const PLAIN_GAP_REASONS = {
  "Elevated service gap": "Many facilities lack key services",
  "High health need": "High maternal & child health need",
  "High planning priority": "Ranks high on overall need",
  "Low facility access per population": "Too few facilities for the population",
}

function getReasonFlags(row) {
  const flags =
    row.reason_flags ||
    row.reasonFlags ||
    row.flags ||
    row.reasons ||
    row.gap_reasons ||
    []

  const list = Array.isArray(flags)
    ? flags.filter(Boolean)
    : typeof flags === "string"
      ? flags
          .split(",")
          .map((flag) => flag.trim())
          .filter(Boolean)
      : []

  return list.map((flag) => PLAIN_GAP_REASONS[flag] || flag)
}

function normalizeRows(payload) {
  const rows = Array.isArray(payload)
    ? payload
    : payload?.data ||
      payload?.results ||
      payload?.counties ||
      payload?.items ||
      []

  return rows.map((row) => {
    const rawScore =
      row.gap_score ??
      row.need_access_gap_score ??
      row.need_access_score ??
      row.score ??
      0

    const score = normalizeScore(rawScore)
    const gapLevel = normalizeGapLevel(
      row.gap_level || row.concern_level || row.priority_level,
      score
    )

    return {
      county: row.county || row.county_name || row.name || "Unknown county",
      score,
      gapLevel,
      reasonFlags: getReasonFlags(row),
    }
  })
}

function badgeClass(level) {
  if (level === "High") {
    return "bg-red-100 text-red-800 border-red-300"
  }

  if (level === "Moderate") {
    return "bg-amber-100 text-amber-800 border-amber-300"
  }

  return "bg-emerald-100 text-emerald-800 border-emerald-200"
}

function countByLevel(rows, level) {
  return rows.filter((row) => row.gapLevel === level).length
}

const rows = normalizeRows(needAccessGapIndex)

export default function NeedAccessGapSection({ embedded = false }) {
  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => b.score - a.score)
  }, [])

  const topTenRows = sortedRows.slice(0, 10)
  const highestGapCounty = sortedRows[0]

  const averageGapScore = useMemo(() => {
    if (!rows.length) return 0

    const total = rows.reduce((sum, row) => sum + row.score, 0)

    return total / rows.length
  }, [])

  const highCount = countByLevel(rows, "High")
  const moderateCount = countByLevel(rows, "Moderate")
  const lowerCount = countByLevel(rows, "Lower")

  const SubHeading = embedded ? "h4" : "h3"
  const subHeadingClass = embedded ? HEADING_STYLES.h4 : HEADING_STYLES.h3

  const content = (
    <>
      {!embedded ? (
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className={HEADING_STYLES.h2}>Need vs. Access Gap</h2>
            <p className="mt-2 max-w-3xl text-sm text-slate-600">
              Counties are ranked by where KDHS 2022 population health need
              appears high while access across facilities listed as operational
              remains limited.
            </p>
          </div>
        </div>
      ) : null}

      {rows.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
          No need-access gap records are available.
        </div>
      )}

      {rows.length > 0 && (
        <>
          <p className="mb-4 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs leading-5 text-slate-700">
            <strong className="font-semibold text-slate-900">Scope:</strong>{" "}
            Combines{" "}
            <strong className="font-semibold text-slate-800">
              KDHS 2022 health-need indicators (40%)
            </strong>{" "}
            with{" "}
            <strong className="font-semibold text-slate-800">
              9,531 facilities listed as operational
            </strong>{" "}
            (60%: access weakness 30%, service gap 20%, planning priority 10%;
            excludes 952 non-operational rows: 527 Not-Operational, 401 Pending
            Opening, 24 Unknown). Facility inputs come from an undated legacy
            KMFL extract paired with 2019 KNBS population figures, not live
            verification.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Highest gap concern
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {highestGapCounty?.county}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Score: {formatScore(highestGapCounty?.score)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Average gap score
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatScore(averageGapScore)}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Across {rows.length} counties
              </p>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
                High concern
              </p>
              <p className="mt-2 text-2xl font-bold text-red-800">
                {highCount}
              </p>
              <p className="mt-1 text-sm text-red-800">counties</p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Moderate / Lower
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-800">
                {moderateCount} / {lowerCount}
              </p>
              <p className="mt-1 text-sm text-amber-800">counties</p>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
              <SubHeading className={subHeadingClass}>
                Top 10 Need-Access Gap Counties
              </SubHeading>
              <p className="mt-1 text-sm text-slate-600">
                Higher scores indicate stronger need-access mismatch.
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {topTenRows.map((row, index) => (
                <div
                  key={`${row.county}-${index}`}
                  className="grid gap-4 px-4 py-3.5 md:grid-cols-[44px_1fr_96px]"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                    {index + 1}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {row.county}
                      </p>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass(
                          row.gapLevel
                        )}`}
                      >
                        {row.gapLevel} gap
                      </span>
                    </div>

                    <div className="mt-2.5">
                      <div className="mb-1 flex justify-between text-xs text-slate-700">
                        <span>Gap score</span>
                        <span>{formatScore(row.score)}</span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-teal-600"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, row.score)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {row.reasonFlags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {row.reasonFlags.map((flag) => (
                          <span
                            key={`${row.county}-${flag}`}
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-600"
                          >
                            {flag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-start justify-end">
                    <p className="text-lg font-bold tabular-nums text-slate-900">
                      {formatScore(row.score)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  )

  if (embedded) {
    return <div>{content}</div>
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {content}
    </section>
  )
}
