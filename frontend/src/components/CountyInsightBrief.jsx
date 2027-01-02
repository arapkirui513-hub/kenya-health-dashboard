import { COMPARISON_THRESHOLDS } from "../utils/priorityRanking"

const toNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const formatRate = (value) => {
  const number = toNumber(value)
  return number === null ? "unknown" : `${number.toFixed(1)} per 100k`
}

const formatPercent = (value) => {
  const number = toNumber(value)

  if (number === null) {
    return "unknown"
  }

  const normalized = number <= 1 ? number * 100 : number
  return `${normalized.toFixed(1)}%`
}

const compareValues = (a, b, similarThreshold = 0) => {
  const aValue = toNumber(a)
  const bValue = toNumber(b)

  if (aValue === null || bValue === null) {
    return null
  }

  const diff = Math.abs(aValue - bValue)

  if (diff < similarThreshold || (similarThreshold === 0 && aValue === bValue)) {
    return { status: "similar", diff }
  }

  return { status: aValue > bValue ? "A" : "B", diff }
}

function buildFacilityInsight(selectedA, selectedB, countyADensity, countyBDensity) {
  const densityA = toNumber(countyADensity?.facilities_per_100k_population)
  const densityB = toNumber(countyBDensity?.facilities_per_100k_population)
  const result = compareValues(
    densityA,
    densityB,
    COMPARISON_THRESHOLDS.DENSITY_PER_100K
  )

  if (!result) {
    return "Operational facility density could not be compared because one or both counties have missing access-density data."
  }

  const gapText = `${result.diff.toFixed(1)} per 100k`

  if (result.status === "similar") {
    return `${selectedA} (${formatRate(densityA)}) and ${selectedB} (${formatRate(
      densityB
    )}) have similar operational facility density (a ${gapText} gap), so neither county stands out clearly on population-adjusted supply.`
  }

  const strongerCounty = result.status === "A" ? selectedA : selectedB
  const lowerCounty = result.status === "A" ? selectedB : selectedA
  const strongerValue = result.status === "A" ? densityA : densityB
  const lowerValue = result.status === "A" ? densityB : densityA

  return `${strongerCounty} has higher operational facility density than ${lowerCounty}, at ${formatRate(
    strongerValue
  )} compared with ${formatRate(
    lowerValue
  )} (a ${gapText} gap). This suggests wider operational facility availability relative to population size.`
}

function buildGeographyInsight(selectedA, selectedB, countyADensity, countyBDensity) {
  const largerArea = compareValues(
    countyADensity?.area_km2,
    countyBDensity?.area_km2
  )

  const higherPopulationDensity = compareValues(
    countyADensity?.density_per_km2,
    countyBDensity?.density_per_km2
  )

  if (!largerArea || !higherPopulationDensity) {
    return "Geographic context could not be fully compared because one or both counties have missing area or population-density data."
  }

  const largerCounty = largerArea.status === "A" ? selectedA : selectedB
  const denserCounty =
    higherPopulationDensity.status === "A" ? selectedA : selectedB

  return `${largerCounty} has the larger land area, while ${denserCounty} has the higher population density. This matters because facility-per-population metrics do not fully capture travel distance or physical access barriers.`
}

function buildServiceInsight(selectedA, selectedB, countyAGap, countyBGap) {
  const covA = toNumber(countyAGap?.coverage_score)
  const covB = toNumber(countyBGap?.coverage_score)
  const result = compareValues(
    covA,
    covB,
    COMPARISON_THRESHOLDS.PERCENT_OR_SCORE
  )

  if (!result) {
    return "Operational service coverage could not be compared because one or both counties have missing service-gap data."
  }

  const gapText = `${result.diff.toFixed(1)} percentage-point`

  if (result.status === "similar") {
    return `${selectedA} (${formatPercent(covA)}) and ${selectedB} (${formatPercent(
      covB
    )}) have similar operational service coverage (a ${gapText} gap), so neither county stands out clearly across the 5 tracked services.`
  }

  const strongerCounty = result.status === "A" ? selectedA : selectedB
  const lowerCounty = result.status === "A" ? selectedB : selectedA
  const strongerValue = result.status === "A" ? covA : covB
  const lowerValue = result.status === "A" ? covB : covA

  return `${strongerCounty} has higher operational service coverage than ${lowerCounty}, at ${formatPercent(
    strongerValue
  )} compared with ${formatPercent(
    lowerValue
  )} (a ${gapText} gap). This may indicate broader availability of the 5 tracked services.`
}

export default function CountyInsightBrief({
  selectedA,
  selectedB,
  countyADensity,
  countyBDensity,
  countyAGap,
  countyBGap,
}) {
  const insights = [
    {
      title: "Operational facility access",
      text: buildFacilityInsight(
        selectedA,
        selectedB,
        countyADensity,
        countyBDensity
      ),
    },
    {
      title: "Geography context",
      text: buildGeographyInsight(
        selectedA,
        selectedB,
        countyADensity,
        countyBDensity
      ),
    },
    {
      title: "Operational service coverage",
      text: buildServiceInsight(selectedA, selectedB, countyAGap, countyBGap),
    },
  ]

  return (
    <section className="rounded-3xl border border-teal-100 bg-teal-50/60 p-6 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
        Planning Interpretation
      </p>

      <h3 className="mt-2 text-xl font-bold text-slate-950">
        County Insight Brief
      </h3>

      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
        These notes translate the comparison into planning language using
        facilities listed as operational (9,531 of 10,483 recorded rows). As a
        display rule (not a test of statistical significance), gaps within 2.0
        percentage points (coverage) or 1.0 per 100k (density) are treated as
        similar rather than declaring one county stronger.
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {insights.map((insight) => (
          <article
            key={insight.title}
            className="rounded-2xl border border-teal-100 bg-white p-4 shadow-sm"
          >
            <h4 className="text-sm font-bold text-slate-950">
              {insight.title}
            </h4>

            <p className="mt-2 text-sm leading-6 text-slate-700">
              {insight.text}
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}