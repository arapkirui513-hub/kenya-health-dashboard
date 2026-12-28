export const CSV_HEADERS = [
  "national_rank",
  "county",
  "priority_score",
  "priority_tier",
  "access_risk",
  "service_risk",
  "ownership_risk",
  "population_pressure",
  "risk_drivers",
  "ranking_mode",
]

export const FULL_EXPORT_FILENAME = "kenya-priority-index-all-47.csv"

export function getExportModeSlug(rankingMode) {
  if (rankingMode === "core_need") {
    return "core-access-services"
  }
  if (rankingMode === "standard") {
    return "standard"
  }
  return ""
}

export function normalizeCounty(name = "") {
  return String(name)
    .toLowerCase()
    .replace(/\bcity\b/g, "")
    .replace(/[\u2019']/g, "")
    .replace(/[^a-z0-9]/g, "")
}

export function formatScore(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "N/A"
  }
  return Number(value).toFixed(1)
}

export function formatRoundedHundred(value) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return "N/A"
  if (num >= 1000) {
    return (Math.round(num / 100) * 100).toLocaleString()
  }
  return Math.round(num).toLocaleString()
}

export function formatOutOfTen(pctValue, noun) {
  const num = Number(pctValue)
  if (!Number.isFinite(num)) return ""
  if (num < 5) return `Fewer than 1 in 10 ${noun}`
  const outOfTen = Math.min(10, Math.max(1, Math.round(num / 10)))
  return `About ${outOfTen} in 10 ${noun}`
}

export function getComparisonStatus(value, avg, lowerIsBetter = false) {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return { text: "", badgeClass: "bg-slate-100 text-slate-600" }
  }

  const diff = num - avg
  const avgRounded = Math.round(avg)

  if (Math.abs(diff) < 2) {
    return {
      text: `Near Kenya avg (${avgRounded}%)`,
      badgeClass: "bg-slate-100 text-slate-700",
    }
  }

  const isBetter = lowerIsBetter ? diff < 0 : diff > 0
  if (isBetter) {
    return {
      text: lowerIsBetter
        ? `Lower than avg (${avgRounded}%)`
        : `Above avg (${avgRounded}%)`,
      badgeClass: "bg-emerald-50 text-emerald-800",
    }
  }

  return {
    text: lowerIsBetter
      ? `Higher than avg (${avgRounded}%)`
      : `Below avg (${avgRounded}%)`,
    badgeClass: "bg-amber-50 text-amber-900",
  }
}

export function getCancerDiagnosisNote(residentCases, diagnosedInCounty) {
  if (diagnosedInCounty === 0) {
    return "None locally; patients travel for tests"
  }
  if (diagnosedInCounty > residentCases) {
    return "Includes patients from nearby counties"
  }
  if (diagnosedInCounty < residentCases) {
    return "Many residents travel elsewhere for tests"
  }
  return "Matches reported local resident cases"
}

export function getTierDisplayLabel(level) {
  if (level === "High") return "Urgent"
  if (level === "Medium") return "Medium"
  return "Lower"
}

export function getSubScoreTag(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return { text: "", className: "text-slate-500" }
  if (num >= 70) return { text: "High gap", className: "text-rose-700" }
  if (num >= 40) return { text: "Med gap", className: "text-amber-800" }
  return { text: "Lower gap", className: "text-emerald-700" }
}

export function getNationalRank(allCounties, countyName) {
  const rankIndex = allCounties.findIndex(
    (county) => normalizeCounty(county.county) === normalizeCounty(countyName)
  )
  return rankIndex >= 0 ? rankIndex + 1 : "N/A"
}

export function escapeCsvValue(value) {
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

export function buildPriorityCsvRows(
  countiesToExport,
  allCounties,
  rankingMode = "standard"
) {
  const modeValue =
    rankingMode === "core_need" ? "core_access_services" : "standard"

  return countiesToExport.map((county) => {
    const rawFlags = Array.isArray(county.active_reason_flags)
      ? county.active_reason_flags
      : county.reason_flags
    const flags =
      Array.isArray(rawFlags) && rawFlags.length > 0
        ? rawFlags.join("; ")
        : "No major flags"

    const rank =
      county.active_rank ?? getNationalRank(allCounties, county.county)
    const score = county.active_score ?? county.priority_score
    const level = county.active_level ?? county.priority_level ?? ""

    return [
      rank,
      county.county || "",
      formatScore(score),
      level,
      formatScore(county.component_scores?.access_risk),
      formatScore(county.component_scores?.service_risk),
      formatScore(county.component_scores?.ownership_risk),
      formatScore(county.component_scores?.population_pressure),
      flags,
      modeValue,
    ]
  })
}

export function getFilteredExportFilename(priorityLevel, rankingMode) {
  const modeSlug = getExportModeSlug(rankingMode)
  const prefix = modeSlug
    ? `kenya-priority-index-${modeSlug}`
    : "kenya-priority-index"

  if (priorityLevel === "All") {
    return modeSlug ? `${prefix}-all-47.csv` : FULL_EXPORT_FILENAME
  }

  return `${prefix}-${priorityLevel.toLowerCase()}.csv`
}
