import { normalizeCounty } from "./countyMetrics"

export const RANKING_MODES = {
  STANDARD: "standard",
  CORE_NEED: "core_need",
}

export const PLAIN_REASON_LABELS = {
  "Facilities per 100k below critical threshold":
    "Very few health facilities for the population",
  "Public facilities per 100k below minimum planning threshold":
    "Too few government facilities",
  "High service risk from low coverage score":
    "Many facilities lack key services",
  "High public-sector dependence": "Relies mostly on government facilities",
}

export const PLAIN_HEALTH_NEED_FLAGS = {
  "High teenage pregnancy": "High teenage pregnancy rate",
  "High unmet need for family planning": "Many women lack family planning",
  "Low ANC 4+ visit coverage": "Fewer mothers get 4+ checkups",
  "Low basic vaccination coverage": "Lower child vaccination rate",
  "Low facility delivery coverage": "Fewer births in a health facility",
  "Low modern contraceptive use": "Low modern family planning use",
  "Low skilled delivery coverage": "Fewer births with a skilled provider",
}

export function toPlainReason(flag) {
  return PLAIN_REASON_LABELS[flag] || flag
}

export function toPlainHealthNeedFlag(flag) {
  return PLAIN_HEALTH_NEED_FLAGS[flag] || flag
}

export function getPriorityLevelFromScore(score) {
  const num = Number(score)
  if (!Number.isFinite(num)) return "Low"
  if (num >= 70) return "High"
  if (num >= 40) return "Medium"
  return "Low"
}

/**
 * Computes the alternative "core access & services" score that excludes
 * single-owner reliance (ownership_risk) and re-normalizes the remaining 80%
 * weights proportionally:
 *   access_risk: 40/80 = 0.50
 *   service_risk: 30/80 = 0.375
 *   population_pressure: 10/80 = 0.125
 */
export function computeCoreNeedScore(county) {
  const access = Number(county?.component_scores?.access_risk ?? 0)
  const service = Number(county?.component_scores?.service_risk ?? 0)
  const population = Number(county?.component_scores?.population_pressure ?? 0)
  const raw = access * 0.5 + service * 0.375 + population * 0.125
  const clamped = Math.max(0, Math.min(100, raw))
  return Math.round(clamped * 100) / 100
}

/**
 * Returns the contribution (in points out of 100) that single-owner reliance
 * adds to the standard priority score (20% weight on ownership_risk).
 */
export function getOwnershipPointsContribution(county) {
  const ownershipRisk = Number(county?.component_scores?.ownership_risk ?? 0)
  return Math.round(ownershipRisk * 0.2 * 10) / 10
}

/**
 * Builds an ordered list of counties for the active ranking mode while keeping
 * the original standard rank and score accessible for comparison.
 */
export function getRankedCounties(priorityIndex, mode = RANKING_MODES.STANDARD) {
  const withBaseRank = priorityIndex.map((county, index) => {
    const coreScore = computeCoreNeedScore(county)
    const ownershipPoints = getOwnershipPointsContribution(county)
    return {
      ...county,
      standard_rank: index + 1,
      standard_score: Number(county.priority_score),
      standard_level: county.priority_level,
      core_score: coreScore,
      core_level: getPriorityLevelFromScore(coreScore),
      ownership_points: ownershipPoints,
    }
  })

  if (mode !== RANKING_MODES.CORE_NEED) {
    return withBaseRank.map((county) => ({
      ...county,
      active_rank: county.standard_rank,
      active_score: county.standard_score,
      active_level: county.standard_level,
      rank_shift: 0,
      active_reason_flags: Array.isArray(county.reason_flags)
        ? county.reason_flags
        : [],
    }))
  }

  const sorted = [...withBaseRank].sort((a, b) => {
    if (b.core_score !== a.core_score) {
      return b.core_score - a.core_score
    }
    return a.county.localeCompare(b.county)
  })

  return sorted.map((county, index) => {
    const coreRank = index + 1
    const filteredFlags = (
      Array.isArray(county.reason_flags) ? county.reason_flags : []
    ).filter((flag) => flag !== "High public-sector dependence")

    return {
      ...county,
      active_rank: coreRank,
      active_score: county.core_score,
      active_level: county.core_level,
      // Positive means county moved UP in urgency (e.g. #4 -> #1 = +3).
      rank_shift: county.standard_rank - coreRank,
      active_reason_flags: filteredFlags,
    }
  })
}

export function findRankedCounty(rankedList, countyName) {
  const key = normalizeCounty(countyName)
  return (
    rankedList.find((item) => normalizeCounty(item.county) === key) || null
  )
}

/**
 * Heuristic UI display rules (not measures of statistical significance) used
 * to mark very small pairwise differences as "Similar" rather than declaring
 * one county stronger.
 */
export const COMPARISON_THRESHOLDS = {
  PERCENT_OR_SCORE: 2.0,
  DENSITY_PER_100K: 1.0,
  ART_DENSITY_PER_100K: 0.3,
}

/**
 * Evaluates two county metric values with explicit directionality and a
 * "Similar" band so the UI never calls a tiny difference "Better" or "Stronger"
 * and never styles a worse health outcome (e.g. higher teen pregnancy) in green.
 *
 * direction:
 * - "higher_better": higher number is better (e.g. vaccination %, facilities/100k)
 * - "higher_worse": higher number is worse (e.g. teen pregnancy %, priority score)
 * - "neutral": descriptive context or registry counts with reporting caveats
 */
export function evaluateMetricComparison(
  a,
  b,
  direction = "neutral",
  similarThreshold = COMPARISON_THRESHOLDS.PERCENT_OR_SCORE
) {
  const aNum = Number(a)
  const bNum = Number(b)

  if (
    direction === "neutral" ||
    a === null ||
    a === undefined ||
    b === null ||
    b === undefined ||
    !Number.isFinite(aNum) ||
    !Number.isFinite(bNum)
  ) {
    return {
      statusA: "neutral",
      statusB: "neutral",
      tagA: null,
      tagB: null,
      isSimilar: false,
      diff: null,
    }
  }

  const diff = Math.abs(aNum - bNum)

  if (diff < similarThreshold) {
    return {
      statusA: "neutral",
      statusB: "neutral",
      tagA: "Similar",
      tagB: "Similar",
      isSimilar: true,
      diff,
    }
  }

  const aIsHigher = aNum > bNum

  if (direction === "higher_better") {
    return {
      statusA: aIsHigher ? "better" : "worse",
      statusB: aIsHigher ? "worse" : "better",
      tagA: aIsHigher ? "Better" : "Lower",
      tagB: aIsHigher ? "Lower" : "Better",
      isSimilar: false,
      diff,
    }
  }

  // direction === "higher_worse"
  return {
    statusA: aIsHigher ? "worse" : "better",
    statusB: aIsHigher ? "better" : "worse",
    tagA: aIsHigher ? "Worse" : "Lower",
    tagB: aIsHigher ? "Lower" : "Worse",
    isSimilar: false,
    diff,
  }
}
