import { describe, expect, it } from "vitest"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import {
  CSV_HEADERS,
  buildPriorityCsvRows,
  getFilteredExportFilename,
} from "../utils/countyMetrics"
import {
  RANKING_MODES,
  computeCoreNeedScore,
  evaluateMetricComparison,
  getOwnershipPointsContribution,
  getRankedCounties,
} from "../utils/priorityRanking"

describe("priorityRanking sensitivity helpers", () => {
  it("preserves Bomet as #1 in standard mode, confirms operational tier counts (5/38/4), and quantifies its 20-pt ownership contribution", () => {
    const standard = getRankedCounties(priorityIndex, RANKING_MODES.STANDARD)
    expect(standard[0].county).toBe("Bomet")
    expect(standard[0].active_rank).toBe(1)
    expect(standard[0].active_score).toBeCloseTo(83.0, 2)
    expect(getOwnershipPointsContribution(standard[0])).toBe(20)

    const urgent = standard.filter((c) => c.active_level === "High")
    const medium = standard.filter((c) => c.active_level === "Medium")
    const lower = standard.filter((c) => c.active_level === "Low")
    expect(urgent).toHaveLength(5)
    expect(medium).toHaveLength(38)
    expect(lower).toHaveLength(4)
    expect(urgent.map((c) => c.county)).toEqual([
      "Bomet",
      "Mombasa",
      "Kiambu",
      "Mandera",
      "Trans Nzoia",
    ])

    const operationalTotal = standard.reduce(
      (sum, c) => sum + Number(c.input_metrics?.operational_facilities || 0),
      0
    )
    expect(operationalTotal).toBe(9531)
  })

  it("moves Trans Nzoia to #1 when single-owner reliance is excluded in core_need mode", () => {
    const core = getRankedCounties(priorityIndex, RANKING_MODES.CORE_NEED)
    expect(core[0].county).toBe("Trans Nzoia")
    expect(core[0].active_rank).toBe(1)
    expect(core[0].rank_shift).toBe(4)
    expect(computeCoreNeedScore(core[0])).toBeCloseTo(84.5, 1)

    const mandera = core.find((c) => c.county === "Mandera")
    expect(mandera.active_rank).toBe(2)
    expect(computeCoreNeedScore(mandera)).toBeCloseTo(84.44, 1)

    const bomet = core.find((c) => c.county === "Bomet")
    expect(bomet.active_rank).toBe(7)
    expect(bomet.active_reason_flags).not.toContain(
      "High public-sector dependence"
    )
  })

  it("evaluates directional comparisons correctly without marking worse metrics as better", () => {
    // Higher vaccination is better
    const vax = evaluateMetricComparison(85, 60, "higher_better")
    expect(vax.statusA).toBe("better")
    expect(vax.statusB).toBe("worse")
    expect(vax.tagA).toBe("Better")
    expect(vax.tagB).toBe("Lower")

    // Higher teen pregnancy is worse
    const teen = evaluateMetricComparison(28, 12, "higher_worse")
    expect(teen.statusA).toBe("worse")
    expect(teen.statusB).toBe("better")
    expect(teen.tagA).toBe("Worse")
    expect(teen.tagB).toBe("Lower")

    // Neutral metrics (such as cancer registry rates) are never highlighted
    const cancer = evaluateMetricComparison(12.5, 0.3, "neutral")
    expect(cancer.statusA).toBe("neutral")
    expect(cancer.statusB).toBe("neutral")
    expect(cancer.tagA).toBeNull()
    expect(cancer.tagB).toBeNull()
  })

  it("exports CSV rows and filenames following the selected ranking mode", () => {
    expect(getFilteredExportFilename("High", RANKING_MODES.STANDARD)).toBe(
      "kenya-priority-index-standard-high.csv"
    )
    expect(getFilteredExportFilename("All", RANKING_MODES.STANDARD)).toBe(
      "kenya-priority-index-standard-all-47.csv"
    )
    expect(getFilteredExportFilename("High", RANKING_MODES.CORE_NEED)).toBe(
      "kenya-priority-index-core-access-services-high.csv"
    )
    expect(getFilteredExportFilename("All", RANKING_MODES.CORE_NEED)).toBe(
      "kenya-priority-index-core-access-services-all-47.csv"
    )

    const standardRanked = getRankedCounties(
      priorityIndex,
      RANKING_MODES.STANDARD
    )
    const coreRanked = getRankedCounties(
      priorityIndex,
      RANKING_MODES.CORE_NEED
    )

    const standardRows = buildPriorityCsvRows(
      standardRanked,
      standardRanked,
      RANKING_MODES.STANDARD
    )
    const coreRows = buildPriorityCsvRows(
      coreRanked,
      coreRanked,
      RANKING_MODES.CORE_NEED
    )

    expect(standardRows).toHaveLength(47)
    expect(coreRows).toHaveLength(47)
    expect(standardRows[0]).toHaveLength(CSV_HEADERS.length)
    expect(coreRows[0]).toHaveLength(CSV_HEADERS.length)

    // Standard mode: Bomet #1 (83.0)
    expect(standardRows[0][0]).toBe(1)
    expect(standardRows[0][1]).toBe("Bomet")
    expect(standardRows[0][2]).toBe("83.0")
    expect(standardRows[0][9]).toBe("standard")

    // Core access & services mode: Trans Nzoia #1 (84.5), Bomet #7 (78.8) without public-dependence flag
    expect(coreRows[0][0]).toBe(1)
    expect(coreRows[0][1]).toBe("Trans Nzoia")
    expect(coreRows[0][2]).toBe("84.5")
    expect(coreRows[0][3]).toBe("High")
    expect(coreRows[0][9]).toBe("core_access_services")

    const bometCoreRow = coreRows.find((row) => row[1] === "Bomet")
    expect(bometCoreRow[0]).toBe(7)
    expect(bometCoreRow[2]).toBe("78.8")
    expect(bometCoreRow[8]).not.toContain("High public-sector dependence")
  })
})
