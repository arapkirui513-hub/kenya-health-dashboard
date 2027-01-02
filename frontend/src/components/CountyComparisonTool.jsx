import { useMemo, useState } from "react"
import CountyInsightBrief from "./CountyInsightBrief"
import CountyComparisonReportButton from "./CountyComparisonReportButton"
import countyCancerData from "../data/county-cancer-data.json"
import {
  formatRoundedHundred,
  getTierDisplayLabel,
  normalizeCounty,
} from "../utils/countyMetrics"
import {
  COMPARISON_THRESHOLDS,
  computeCoreNeedScore,
  evaluateMetricComparison,
  getOwnershipPointsContribution,
  toPlainHealthNeedFlag,
  toPlainReason,
} from "../utils/priorityRanking"

const findCounty = (rows, countyName) =>
  (rows || []).find(
    (row) => normalizeCounty(row.county) === normalizeCounty(countyName)
  )

const toNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const getOperationalCount = (row) =>
  toNumber(row?.operational_facilities ?? row?.total_facilities ?? row?.total)

const formatCount = (value) => {
  const number = toNumber(value)
  return number === null ? "N/A" : Math.round(number).toLocaleString()
}

const formatRate = (value) => {
  const number = toNumber(value)
  return number === null ? "-" : `${number.toFixed(1)} per 100k`
}

const formatDecimal = (value) => {
  const number = toNumber(value)
  return number === null ? "-" : number.toFixed(1)
}

const formatScore = (value) => {
  const number = toNumber(value)
  return number === null ? "N/A" : `${number.toFixed(1)} / 100`
}

const formatPlainNeedLevel = (level) => {
  if (!level) return "N/A"
  if (level === "High Health Need") return "High need"
  if (level === "Moderate Health Need") return "Moderate need"
  if (level === "Lower Health Need") return "Lower need"
  return level
}

const formatArea = (value) => {
  const number = toNumber(value)
  return number === null ? "-" : `${Math.round(number).toLocaleString()} sq km`
}

const formatPercent = (value) => {
  const number = toNumber(value)
  if (number === null) return "-"
  return `${number.toFixed(1)}%`
}

const formatGapCaption = (diff, unit) => {
  if (diff === null || diff === undefined || !Number.isFinite(diff)) {
    return ""
  }
  if (unit === "pp") return `${diff.toFixed(1)} pp gap`
  if (unit === "per 100k") return `${diff.toFixed(1)} per 100k gap`
  if (unit === "pts") return `${diff.toFixed(1)} pt gap`
  return `${diff.toFixed(1)} gap`
}

const ownershipPercent = (part, total) => {
  const partValue = toNumber(part)
  const totalValue = toNumber(total)
  if (partValue === null || totalValue === null || totalValue === 0) {
    return null
  }
  return (partValue / totalValue) * 100
}

const getPriorityBadgeClass = (level) => {
  if (level === "High") {
    return "border-rose-200 bg-rose-50 text-rose-900"
  }
  if (level === "Medium") {
    return "border-amber-200 bg-amber-50 text-amber-900"
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-900"
}

const getHealthNeedBadgeClass = (level) => {
  if (level === "High Health Need") {
    return "border-rose-200 bg-rose-50 text-rose-900"
  }
  if (level === "Moderate Health Need") {
    return "border-amber-200 bg-amber-50 text-amber-900"
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-900"
}

function getComparisonCellStyles(status) {
  if (status === "better") {
    return {
      cell: "bg-emerald-50/80 text-emerald-950 ring-1 ring-inset ring-emerald-200/80",
      card: "border-emerald-200 bg-emerald-50/70",
      badge: "bg-emerald-100 text-emerald-900",
    }
  }
  if (status === "worse") {
    return {
      cell: "bg-rose-50/80 text-rose-950 ring-1 ring-inset ring-rose-200/80",
      card: "border-rose-200 bg-rose-50/70",
      badge: "bg-rose-100 text-rose-900",
    }
  }
  return {
    cell: "text-slate-800",
    card: "border-stone-200 bg-stone-50/70",
    badge: "bg-stone-200 text-slate-700",
  }
}

function MetricCell({ value, formatter, status, tag }) {
  const styles = getComparisonCellStyles(status)

  return (
    <td className={`rounded-xl px-4 py-3 text-sm ${styles.cell}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={status !== "neutral" ? "font-semibold" : "font-medium"}>
          {formatter(value)}
        </span>
        {tag ? (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${styles.badge}`}
          >
            {tag}
          </span>
        ) : null}
      </div>
    </td>
  )
}

function MobileMetricCard({ row, selectedA, selectedB }) {
  const cmp = evaluateMetricComparison(
    row.a,
    row.b,
    row.direction,
    row.similarThreshold
  )
  const stylesA = getComparisonCellStyles(cmp.statusA)
  const stylesB = getComparisonCellStyles(cmp.statusB)
  const gapCaption =
    cmp.diff !== null && row.gapUnit
      ? formatGapCaption(cmp.diff, row.gapUnit)
      : ""

  return (
    <article className="rounded-xl border border-stone-200 bg-white p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-950">{row.label}</h4>
        {gapCaption ? (
          <span className="text-xs font-medium text-slate-600">
            {gapCaption}
          </span>
        ) : null}
      </div>
      {row.note ? (
        <p className="mt-1 text-xs leading-5 text-slate-600">{row.note}</p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className={`rounded-xl border p-3 ${stylesA.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="text-xs font-semibold text-slate-700">{selectedA}</p>
            {cmp.tagA ? (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stylesA.badge}`}
              >
                {cmp.tagA}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-slate-950">
            {row.formatter(row.a)}
          </p>
        </div>

        <div className={`rounded-xl border p-3 ${stylesB.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <p className="text-xs font-semibold text-slate-700">{selectedB}</p>
            {cmp.tagB ? (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stylesB.badge}`}
              >
                {cmp.tagB}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-slate-950">
            {row.formatter(row.b)}
          </p>
        </div>
      </div>
    </article>
  )
}

function KeyDifferencesPanel({
  selectedA,
  selectedB,
  countyADensity,
  countyBDensity,
  countyAPriority,
  countyBPriority,
  countyAGap,
  countyBGap,
  countyAHealthNeed,
  countyBHealthNeed,
  countyACancer,
  countyBCancer,
}) {
  const opCountA = getOperationalCount(countyADensity)
  const opCountB = getOperationalCount(countyBDensity)
  const peoplePerA =
    opCountA > 0 ? Math.round(countyADensity.population_2019 / opCountA) : 0
  const peoplePerB =
    opCountB > 0 ? Math.round(countyBDensity.population_2019 / opCountB) : 0

  const coreA = computeCoreNeedScore(countyAPriority)
  const coreB = computeCoreNeedScore(countyBPriority)

  const highlights = [
    {
      label: "Operational facilities per 100k",
      valA: formatRate(countyADensity?.facilities_per_100k_population),
      subA: peoplePerA
        ? `1 per ${formatRoundedHundred(peoplePerA)} people`
        : "",
      valB: formatRate(countyBDensity?.facilities_per_100k_population),
      subB: peoplePerB
        ? `1 per ${formatRoundedHundred(peoplePerB)} people`
        : "",
      gapUnit: "per 100k",
      cmp: evaluateMetricComparison(
        countyADensity?.facilities_per_100k_population,
        countyBDensity?.facilities_per_100k_population,
        "higher_better",
        COMPARISON_THRESHOLDS.DENSITY_PER_100K
      ),
    },
    {
      label: "Overall need score",
      valA: formatScore(countyAPriority?.priority_score),
      subA: `${getTierDisplayLabel(countyAPriority?.priority_level)} (Core: ${coreA.toFixed(1)})`,
      valB: formatScore(countyBPriority?.priority_score),
      subB: `${getTierDisplayLabel(countyBPriority?.priority_level)} (Core: ${coreB.toFixed(1)})`,
      gapUnit: "pts",
      cmp: evaluateMetricComparison(
        countyAPriority?.priority_score,
        countyBPriority?.priority_score,
        "higher_worse",
        COMPARISON_THRESHOLDS.PERCENT_OR_SCORE
      ),
    },
    {
      label: "Operational service coverage",
      valA: formatPercent(countyAGap?.coverage_score),
      subA: "Average across 5 core services",
      valB: formatPercent(countyBGap?.coverage_score),
      subB: "Average across 5 core services",
      gapUnit: "pp",
      cmp: evaluateMetricComparison(
        countyAGap?.coverage_score,
        countyBGap?.coverage_score,
        "higher_better",
        COMPARISON_THRESHOLDS.PERCENT_OR_SCORE
      ),
    },
    {
      label: "Maternal & child health need",
      valA: formatScore(countyAHealthNeed?.health_need_score),
      subA: formatPlainNeedLevel(countyAHealthNeed?.health_need_level),
      valB: formatScore(countyBHealthNeed?.health_need_score),
      subB: formatPlainNeedLevel(countyBHealthNeed?.health_need_level),
      gapUnit: "pts",
      cmp: evaluateMetricComparison(
        countyAHealthNeed?.health_need_score,
        countyBHealthNeed?.health_need_score,
        "higher_worse",
        COMPARISON_THRESHOLDS.PERCENT_OR_SCORE
      ),
    },
  ]

  return (
    <section
      aria-labelledby="key-differences-heading"
      className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h3
            id="key-differences-heading"
            className="text-lg font-bold text-slate-950"
          >
            Key Differences First
          </h3>
          <p className="mt-0.5 text-sm leading-6 text-slate-600">
            Green marks the stronger measure; red marks the bigger gap or higher
            need; grey marks similar values within the comparison threshold.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900">
            Better outcome / access
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-900">
            Worse outcome / bigger gap
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-200 px-2.5 py-1 font-semibold text-slate-700">
            Similar
          </span>
        </div>
      </div>

      <p className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs leading-5 text-slate-700">
        <strong className="font-semibold text-slate-900">Scope:</strong>{" "}
        Facility density, service coverage, ownership mix, and need scores
        reflect{" "}
        <strong className="font-semibold text-slate-800">
          9,531 facilities listed as operational
        </strong>{" "}
        (excludes 952 non-operational rows; undated legacy KMFL extract paired
        with 2019 KNBS census, not live verification). Display rule (not a
        statistical significance test): differences under 2.0 pp
        (coverage/scores), 1.0 per 100k (density), or 0.3 per 100k (ART density)
        are marked <strong className="font-semibold text-slate-800">Similar</strong>.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {highlights.map((item) => {
          const styleA = getComparisonCellStyles(item.cmp.statusA)
          const styleB = getComparisonCellStyles(item.cmp.statusB)
          const gapText = formatGapCaption(item.cmp.diff, item.gapUnit)
          return (
            <div
              key={item.label}
              className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {item.label}
                </p>
                {gapText ? (
                  <span className="text-xs font-medium text-slate-600">
                    {gapText}
                  </span>
                ) : null}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div className={`rounded-xl border p-2.5 ${styleA.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {selectedA}
                    </span>
                    {item.cmp.tagA ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${styleA.badge}`}
                      >
                        {item.cmp.tagA}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums text-slate-950">
                    {item.valA}
                  </p>
                  {item.subA ? (
                    <p className="mt-0.5 text-xs text-slate-600">{item.subA}</p>
                  ) : null}
                </div>

                <div className={`rounded-xl border p-2.5 ${styleB.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {selectedB}
                    </span>
                    {item.cmp.tagB ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${styleB.badge}`}
                      >
                        {item.cmp.tagB}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-base font-bold tabular-nums text-slate-950">
                    {item.valB}
                  </p>
                  {item.subB ? (
                    <p className="mt-0.5 text-xs text-slate-600">{item.subB}</p>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 text-sm text-slate-700">
        <span className="font-semibold text-slate-900">
          Public cancer centre:{" "}
        </span>
        <span>
          <strong className="font-semibold text-slate-900">{selectedA}:</strong>{" "}
          {countyACancer?.has_public_cancer_centre
            ? countyACancer.public_cancer_centres.join(", ")
            : "None listed locally"}
        </span>
        <span aria-hidden="true" className="mx-2 text-stone-400">
          ·
        </span>
        <span>
          <strong className="font-semibold text-slate-900">{selectedB}:</strong>{" "}
          {countyBCancer?.has_public_cancer_centre
            ? countyBCancer.public_cancer_centres.join(", ")
            : "None listed locally"}
        </span>
      </div>
    </section>
  )
}

function CountyNeedSummaryCards({
  selectedA,
  selectedB,
  countyAPriority,
  countyBPriority,
  countyAHealthNeed,
  countyBHealthNeed,
}) {
  const cards = [
    {
      title: selectedA,
      priority: countyAPriority,
      healthNeed: countyAHealthNeed,
    },
    {
      title: selectedB,
      priority: countyBPriority,
      healthNeed: countyBHealthNeed,
    },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {cards.map(({ title, priority, healthNeed }) => {
        const priorityFlags = (
          Array.isArray(priority?.reason_flags) ? priority.reason_flags : []
        ).map(toPlainReason)
        const healthFlags = (
          Array.isArray(healthNeed?.reason_flags) ? healthNeed.reason_flags : []
        )
          .slice(0, 3)
          .map(toPlainHealthNeedFlag)
        const ownershipPts = getOwnershipPointsContribution(priority)
        const coreScore = computeCoreNeedScore(priority)

        return (
          <article
            key={title}
            className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-950">{title}</h3>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                    priority?.priority_level
                  )}`}
                >
                  {`${getTierDisplayLabel(priority?.priority_level)} (${Number(
                    priority?.priority_score || 0
                  ).toFixed(1)}/100)`}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getHealthNeedBadgeClass(
                    healthNeed?.health_need_level
                  )}`}
                >
                  {`Maternal/child: ${formatPlainNeedLevel(
                    healthNeed?.health_need_level
                  )}`}
                </span>
              </div>
            </div>

            <p className="mt-2 text-xs leading-5 text-slate-600">
              Single-owner reliance adds{" "}
              <strong className="font-semibold text-slate-800">
                {ownershipPts.toFixed(1)} pts
              </strong>{" "}
              to the overall score (core access &amp; services score without it:{" "}
              <strong className="font-semibold text-slate-800">
                {coreScore.toFixed(1)} / 100
              </strong>
              ).
            </p>

            <div className="mt-3 space-y-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Main facility &amp; service gaps
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {priorityFlags.length > 0 ? (
                    priorityFlags.map((flag) => (
                      <span
                        key={flag}
                        className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                      >
                        {flag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-600">
                      No major facility shortage flags
                    </span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Maternal &amp; child health flags (KDHS 2022)
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {healthFlags.length > 0 ? (
                    healthFlags.map((flag) => (
                      <span
                        key={flag}
                        className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                      >
                        {flag}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      No major maternal or child health flags
                    </span>
                  )}
                </div>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default function CountyComparisonTool({
  accessDensity,
  counties,
  recordedCounties = null,
  serviceGap,
  priorityIndex,
  healthNeedIndex,
  initialCountyA = "",
}) {
  const matchedInitialA = initialCountyA
    ? findCounty(accessDensity, initialCountyA)?.county || "Nairobi"
    : "Nairobi"
  const defaultCountyB =
    normalizeCounty(matchedInitialA) === normalizeCounty("Turkana")
      ? "Nairobi"
      : "Turkana"

  const [selectedA, setSelectedA] = useState(matchedInitialA)
  const [selectedB, setSelectedB] = useState(defaultCountyB)

  // Keep only Facility Access open by default so phone height stays compact.
  const [openGroups, setOpenGroups] = useState({
    "facility-access": true,
  })

  const countyOptions = useMemo(() => {
    return accessDensity
      .map((row) => row.county)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
  }, [accessDensity])

  const countyADensity = findCounty(accessDensity, selectedA)
  const countyBDensity = findCounty(accessDensity, selectedB)

  const countyACounties = findCounty(counties, selectedA)
  const countyBCounties = findCounty(counties, selectedB)

  const countyARecorded = recordedCounties
    ? findCounty(recordedCounties, selectedA)
    : null
  const countyBRecorded = recordedCounties
    ? findCounty(recordedCounties, selectedB)
    : null

  const countyAGap = findCounty(serviceGap, selectedA)
  const countyBGap = findCounty(serviceGap, selectedB)

  const countyAPriority = findCounty(priorityIndex, selectedA)
  const countyBPriority = findCounty(priorityIndex, selectedB)

  const countyAHealthNeed = findCounty(healthNeedIndex, selectedA)
  const countyBHealthNeed = findCounty(healthNeedIndex, selectedB)

  const countyACancer = findCounty(countyCancerData.counties, selectedA)
  const countyBCancer = findCounty(countyCancerData.counties, selectedB)

  const opTotalA =
    getOperationalCount(countyACounties) ?? getOperationalCount(countyADensity)
  const opTotalB =
    getOperationalCount(countyBCounties) ?? getOperationalCount(countyBDensity)

  const formatCancerCentres = (centres) => {
    if (!Array.isArray(centres) || centres.length === 0) {
      return "None listed"
    }
    return centres.join(", ")
  }

  const sameCounty = normalizeCounty(selectedA) === normalizeCounty(selectedB)

  const metricGroups = [
    {
      id: "facility-access",
      title: "Operational Health Facility Access",
      preview: `${selectedA}: ${formatRate(
        countyADensity?.facilities_per_100k_population
      )} · ${selectedB}: ${formatRate(
        countyBDensity?.facilities_per_100k_population
      )}`,
      rows: [
        {
          label: "Operational facilities per 100,000 people",
          a: countyADensity?.facilities_per_100k_population,
          b: countyBDensity?.facilities_per_100k_population,
          formatter: formatRate,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.DENSITY_PER_100K,
          gapUnit: "per 100k",
        },
        {
          label: "Operational government facilities per 100,000 people",
          a: countyADensity?.public_facilities_per_100k_population,
          b: countyBDensity?.public_facilities_per_100k_population,
          formatter: formatRate,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.DENSITY_PER_100K,
          gapUnit: "per 100k",
        },
        {
          label: "Operational HIV care (ART) facilities per 100,000 people",
          a: countyADensity?.art_facilities_per_100k_population,
          b: countyBDensity?.art_facilities_per_100k_population,
          formatter: formatRate,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.ART_DENSITY_PER_100K,
          gapUnit: "per 100k",
        },
        {
          label: "Facilities listed as operational",
          a: getOperationalCount(countyADensity),
          b: getOperationalCount(countyBDensity),
          formatter: formatCount,
          direction: "neutral",
          note: "Count of county rows listed as Operational in the static KMFL extract.",
        },
        ...(countyARecorded || countyBRecorded
          ? [
              {
                label: "Recorded registry rows (all statuses)",
                a: countyARecorded?.total,
                b: countyBRecorded?.total,
                formatter: formatCount,
                direction: "neutral",
                note: "Includes Not-Operational, Pending Opening, and Unknown rows; shown for registry context.",
              },
            ]
          : []),
      ],
    },
    {
      id: "maternal-child-health",
      title: "Maternal, Child & Reproductive Health (KDHS 2022)",
      preview: `${selectedA}: ${formatScore(
        countyAHealthNeed?.health_need_score
      )} · ${selectedB}: ${formatScore(countyBHealthNeed?.health_need_score)}`,
      rows: [
        {
          label: "Maternal & child health need score",
          a: countyAHealthNeed?.health_need_score,
          b: countyBHealthNeed?.health_need_score,
          formatter: formatScore,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pts",
        },
        {
          label: "Teenage pregnancy",
          a: countyAHealthNeed?.input_metrics?.teenage_pregnancy_pct,
          b: countyBHealthNeed?.input_metrics?.teenage_pregnancy_pct,
          formatter: formatPercent,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Unmet need for family planning",
          a: countyAHealthNeed?.input_metrics?.unmet_need_family_planning_pct,
          b: countyBHealthNeed?.input_metrics?.unmet_need_family_planning_pct,
          formatter: formatPercent,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Modern contraceptive use",
          a: countyAHealthNeed?.input_metrics?.modern_contraceptive_use_pct,
          b: countyBHealthNeed?.input_metrics?.modern_contraceptive_use_pct,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "4+ antenatal checkups",
          a: countyAHealthNeed?.input_metrics?.anc_4plus_visits_pct,
          b: countyBHealthNeed?.input_metrics?.anc_4plus_visits_pct,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Births with a skilled provider",
          a: countyAHealthNeed?.input_metrics?.skilled_delivery_pct,
          b: countyBHealthNeed?.input_metrics?.skilled_delivery_pct,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Births in a health facility",
          a: countyAHealthNeed?.input_metrics?.facility_delivery_pct,
          b: countyBHealthNeed?.input_metrics?.facility_delivery_pct,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Basic child vaccinations",
          a: countyAHealthNeed?.input_metrics?.fully_vaccinated_basic_pct,
          b: countyBHealthNeed?.input_metrics?.fully_vaccinated_basic_pct,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
      ],
    },
    {
      id: "service-coverage",
      title: "Services Inside Operational Facilities",
      preview: `${selectedA}: ${formatPercent(
        countyAGap?.coverage_score
      )} · ${selectedB}: ${formatPercent(countyBGap?.coverage_score)}`,
      rows: [
        {
          label: "Overall operational service coverage",
          a: countyAGap?.coverage_score,
          b: countyBGap?.coverage_score,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Family planning (FP)",
          a: countyAGap?.fp_coverage,
          b: countyBGap?.fp_coverage,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "HIV care (ART)",
          a: countyAGap?.art_coverage,
          b: countyBGap?.art_coverage,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Child care (C-IMCI)",
          a: countyAGap?.c_imci_coverage,
          b: countyBGap?.c_imci_coverage,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Inpatient care (beds)",
          a: countyAGap?.ipd_coverage,
          b: countyBGap?.ipd_coverage,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
        {
          label: "Home-based care",
          a: countyAGap?.hbc_coverage,
          b: countyBGap?.hbc_coverage,
          formatter: formatPercent,
          direction: "higher_better",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pp",
        },
      ],
    },
    {
      id: "need-score-breakdown",
      title: "Overall Need Score Breakdown",
      preview: `${selectedA}: ${formatScore(
        countyAPriority?.priority_score
      )} · ${selectedB}: ${formatScore(countyBPriority?.priority_score)}`,
      rows: [
        {
          label: "Overall need score (includes single-owner reliance)",
          a: countyAPriority?.priority_score,
          b: countyBPriority?.priority_score,
          formatter: formatScore,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pts",
        },
        {
          label: "Core access & services score (excludes single-owner reliance)",
          a: computeCoreNeedScore(countyAPriority),
          b: computeCoreNeedScore(countyBPriority),
          formatter: formatScore,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pts",
        },
        {
          label: "Facility shortage score",
          a: countyAPriority?.component_scores?.access_risk,
          b: countyBPriority?.component_scores?.access_risk,
          formatter: formatScore,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pts",
        },
        {
          label: "Missing services score",
          a: countyAPriority?.component_scores?.service_risk,
          b: countyBPriority?.component_scores?.service_risk,
          formatter: formatScore,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pts",
        },
        {
          label: "Single-owner reliance score (context)",
          a: countyAPriority?.component_scores?.ownership_risk,
          b: countyBPriority?.component_scores?.ownership_risk,
          formatter: formatScore,
          direction: "neutral",
          note: "Measures heavy concentration under one facility owner (government, private, or mission/NGO); shown as context.",
        },
        {
          label: "Population pressure score",
          a: countyAPriority?.component_scores?.population_pressure,
          b: countyBPriority?.component_scores?.population_pressure,
          formatter: formatScore,
          direction: "higher_worse",
          similarThreshold: COMPARISON_THRESHOLDS.PERCENT_OR_SCORE,
          gapUnit: "pts",
        },
      ],
    },
    {
      id: "cancer-reporting",
      title: "Cancer Reporting & Care (NCI-Kenya)",
      preview: `${selectedA}: ${formatRate(
        countyACancer?.breast_cancer_resident_cases_per_100k
      )} · ${selectedB}: ${formatRate(
        countyBCancer?.breast_cancer_resident_cases_per_100k
      )}`,
      caveat:
        "Not highlighted as higher or lower: low numbers (for example Turkana's 0.3 per 100k) may reflect missed diagnosis or limited reporting rather than fewer cases, while referral hubs like Nairobi record visiting patients from other counties.",
      rows: [
        {
          label: "Notified breast cancer cases per 100k residents (2020 to 2023)",
          a: countyACancer?.breast_cancer_resident_cases_per_100k,
          b: countyBCancer?.breast_cancer_resident_cases_per_100k,
          formatter: formatRate,
          direction: "neutral",
          note: "Depends heavily on local screening, diagnostic capacity, and registry reporting.",
        },
        {
          label: "Notified breast cancer cases (county residents)",
          a: countyACancer?.breast_cancer_resident_cases_2020_2023,
          b: countyBCancer?.breast_cancer_resident_cases_2020_2023,
          formatter: formatCount,
          direction: "neutral",
        },
        {
          label: "Breast cancer cases diagnosed at local hospitals",
          a: countyACancer?.breast_cancer_diagnosed_in_county_2020_2023,
          b: countyBCancer?.breast_cancer_diagnosed_in_county_2020_2023,
          formatter: formatCount,
          direction: "neutral",
          note: "Counts reflect where diagnosis happened, including patients travelling from neighbouring counties.",
        },
        {
          label: "Government cancer treatment centre",
          a: countyACancer?.public_cancer_centres,
          b: countyBCancer?.public_cancer_centres,
          formatter: formatCancerCentres,
          direction: "neutral",
        },
      ],
    },
    {
      id: "ownership-geography",
      title: "Who Runs Operational Facilities & County Geography (Context)",
      preview: `${selectedA}: ${formatPercent(
        ownershipPercent(countyACounties?.public, opTotalA)
      )} govt · ${selectedB}: ${formatPercent(
        ownershipPercent(countyBCounties?.public, opTotalB)
      )} govt`,
      rows: [
        {
          label: "Government-run operational facilities",
          a: ownershipPercent(countyACounties?.public, opTotalA),
          b: ownershipPercent(countyBCounties?.public, opTotalB),
          formatter: formatPercent,
          direction: "neutral",
        },
        {
          label: "Private operational facilities",
          a: ownershipPercent(countyACounties?.private, opTotalA),
          b: ownershipPercent(countyBCounties?.private, opTotalB),
          formatter: formatPercent,
          direction: "neutral",
        },
        {
          label: "Faith-based operational facilities",
          a: ownershipPercent(countyACounties?.faith_based, opTotalA),
          b: ownershipPercent(countyBCounties?.faith_based, opTotalB),
          formatter: formatPercent,
          direction: "neutral",
        },
        {
          label: "Population (2019 census)",
          a: countyADensity?.population_2019,
          b: countyBDensity?.population_2019,
          formatter: formatCount,
          direction: "neutral",
        },
        {
          label: "Land area",
          a: countyADensity?.area_km2,
          b: countyBDensity?.area_km2,
          formatter: formatArea,
          direction: "neutral",
        },
        {
          label: "People per sq km",
          a: countyADensity?.density_per_km2,
          b: countyBDensity?.density_per_km2,
          formatter: formatDecimal,
          direction: "neutral",
        },
      ],
    },
  ]

  const allOpen = metricGroups.every((group) => Boolean(openGroups[group.id]))

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const toggleAllGroups = () => {
    if (allOpen) {
      setOpenGroups({ "facility-access": true })
    } else {
      const next = {}
      metricGroups.forEach((group) => {
        next[group.id] = true
      })
      setOpenGroups(next)
    }
  }

  return (
    <section className="space-y-5">
      {/* Compact sticky county selector bar for phone & desktop ergonomics */}
      <div className="sticky top-0 z-20 -mx-4 border-y border-stone-200 bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur-sm sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2 sm:gap-3">
          <label htmlFor="county-a-select" className="block min-w-0">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              County A
            </span>
            <select
              id="county-a-select"
              aria-label="Select county A for comparison"
              value={selectedA}
              onChange={(event) => setSelectedA(event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 sm:px-3"
            >
              {countyOptions.map((county) => (
                <option key={county} value={county}>
                  {county}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => {
              setSelectedA(selectedB)
              setSelectedB(selectedA)
            }}
            aria-label={`Swap ${selectedA} and ${selectedB}`}
            title="Swap counties"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-stone-300 bg-stone-50 px-2.5 text-xs font-semibold text-slate-800 transition hover:bg-stone-100 sm:px-3"
          >
            <span aria-hidden="true">⇄</span>
            <span className="ml-1 hidden sm:inline">Swap</span>
          </button>

          <label htmlFor="county-b-select" className="block min-w-0">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
              County B
            </span>
            <select
              id="county-b-select"
              aria-label="Select county B for comparison"
              value={selectedB}
              onChange={(event) => setSelectedB(event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 sm:px-3"
            >
              {countyOptions.map((county) => (
                <option key={county} value={county}>
                  {county}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {!sameCounty ? (
        <div className="flex justify-end">
          <div className="w-full sm:w-auto">
            <CountyComparisonReportButton
              selectedA={selectedA}
              selectedB={selectedB}
              countyADensity={countyADensity}
              countyBDensity={countyBDensity}
              countyACounties={countyACounties}
              countyBCounties={countyBCounties}
              countyARecorded={countyARecorded}
              countyBRecorded={countyBRecorded}
              countyAGap={countyAGap}
              countyBGap={countyBGap}
              countyAPriority={countyAPriority}
              countyBPriority={countyBPriority}
              priorityIndex={priorityIndex}
            />
          </div>
        </div>
      ) : null}

      {sameCounty ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
          <p className="text-sm font-medium text-amber-950">
            Select two different counties above to compare them side by side.
          </p>
        </div>
      ) : (
        <>
          <KeyDifferencesPanel
            selectedA={selectedA}
            selectedB={selectedB}
            countyADensity={countyADensity}
            countyBDensity={countyBDensity}
            countyAPriority={countyAPriority}
            countyBPriority={countyBPriority}
            countyAGap={countyAGap}
            countyBGap={countyBGap}
            countyAHealthNeed={countyAHealthNeed}
            countyBHealthNeed={countyBHealthNeed}
            countyACancer={countyACancer}
            countyBCancer={countyBCancer}
          />

          <CountyNeedSummaryCards
            selectedA={selectedA}
            selectedB={selectedB}
            countyAPriority={countyAPriority}
            countyBPriority={countyBPriority}
            countyAHealthNeed={countyAHealthNeed}
            countyBHealthNeed={countyBHealthNeed}
          />

          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-stone-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  Detailed Comparison by Topic
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Open any section to inspect individual indicators. Better
                  values are marked in green, worse gaps in red, and values
                  within the threshold are marked Similar; descriptive context
                  and cancer counts are left neutral.
                </p>
              </div>

              <button
                type="button"
                onClick={toggleAllGroups}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-stone-100 sm:text-sm"
              >
                {allOpen ? "Collapse sections" : "Expand all sections"}
              </button>
            </div>

            <div className="divide-y divide-stone-200">
              {metricGroups.map((group) => {
                const isOpen = Boolean(openGroups[group.id])
                const panelId = `explorer-group-${group.id}`
                const buttonId = `explorer-trigger-${group.id}`

                return (
                  <section key={group.id}>
                    <h4>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleGroup(group.id)}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 sm:px-5"
                      >
                        <span className="min-w-0">
                          <span className="block text-base font-semibold text-slate-950">
                            {group.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-600 sm:text-sm">
                            {group.preview}
                          </span>
                        </span>

                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-slate-700">
                          <span>{isOpen ? "Hide" : "Show"}</span>
                          <svg
                            className={`h-3.5 w-3.5 transition-transform ${
                              isOpen ? "rotate-180" : ""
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
                        </span>
                      </button>
                    </h4>

                    {isOpen ? (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="border-t border-stone-100 bg-stone-50/40 px-4 py-4 sm:px-5"
                      >
                        {group.caveat ? (
                          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm leading-6 text-amber-950">
                            <strong className="font-semibold">
                              Reporting caveat:{" "}
                            </strong>
                            {group.caveat}
                          </div>
                        ) : null}

                        <div className="space-y-3 md:hidden">
                          {group.rows.map((row) => (
                            <MobileMetricCard
                              key={`${group.id}-${row.label}`}
                              row={row}
                              selectedA={selectedA}
                              selectedB={selectedB}
                            />
                          ))}
                        </div>

                        <div className="hidden overflow-x-auto md:block">
                          <table className="min-w-full border-separate border-spacing-y-1.5">
                            <thead>
                              <tr className="text-left">
                                <th className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                                  Indicator
                                </th>
                                <th className="w-56 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                                  {selectedA}
                                </th>
                                <th className="w-56 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                                  {selectedB}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.rows.map((row) => {
                                const cmp = evaluateMetricComparison(
                                  row.a,
                                  row.b,
                                  row.direction,
                                  row.similarThreshold
                                )
                                const gapCaption =
                                  cmp.diff !== null && row.gapUnit
                                    ? formatGapCaption(cmp.diff, row.gapUnit)
                                    : ""

                                return (
                                  <tr
                                    key={`${group.id}-${row.label}`}
                                    className="bg-white"
                                  >
                                    <td className="rounded-l-xl px-4 py-3 text-sm text-slate-900">
                                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="font-medium">
                                          {row.label}
                                        </p>
                                        {gapCaption ? (
                                          <span className="text-xs font-medium text-slate-500">
                                            {gapCaption}
                                          </span>
                                        ) : null}
                                      </div>
                                      {row.note ? (
                                        <p className="mt-0.5 text-xs leading-5 text-slate-600">
                                          {row.note}
                                        </p>
                                      ) : null}
                                    </td>

                                    <MetricCell
                                      value={row.a}
                                      formatter={row.formatter}
                                      status={cmp.statusA}
                                      tag={cmp.tagA}
                                    />

                                    <MetricCell
                                      value={row.b}
                                      formatter={row.formatter}
                                      status={cmp.statusB}
                                      tag={cmp.tagB}
                                    />
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : null}
                  </section>
                )
              })}
            </div>
          </div>

          <CountyInsightBrief
            selectedA={selectedA}
            selectedB={selectedB}
            countyADensity={countyADensity}
            countyBDensity={countyBDensity}
            countyAGap={countyAGap}
            countyBGap={countyBGap}
            countyAPriority={countyAPriority}
            countyBPriority={countyBPriority}
            priorityIndex={priorityIndex}
          />
        </>
      )}
    </section>
  )
}