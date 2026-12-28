import { describe, expect, it } from "vitest"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import {
  RANKING_MODES,
  computeCoreNeedScore,
  evaluateMetricComparison,
  getOwnershipPointsContribution,
  getRankedCounties,
} from "../utils/priorityRanking"

describe("priorityRanking sensitivity helpers", () => {
  it("preserves Bomet as #1 in standard mode and quantifies its 20-pt ownership contribution", () => {
    const standard = getRankedCounties(priorityIndex, RANKING_MODES.STANDARD)
    expect(standard[0].county).toBe("Bomet")
    expect(standard[0].active_rank).toBe(1)
    expect(getOwnershipPointsContribution(standard[0])).toBe(20)
  })

  it("moves Mandera to #1 when single-owner reliance is excluded in core_need mode", () => {
    const core = getRankedCounties(priorityIndex, RANKING_MODES.CORE_NEED)
    expect(core[0].county).toBe("Mandera")
    expect(core[0].active_rank).toBe(1)
    expect(core[0].rank_shift).toBe(3)
    expect(computeCoreNeedScore(core[0])).toBeCloseTo(85.31, 1)

    const bomet = core.find((c) => c.county === "Bomet")
    expect(bomet.active_rank).toBeGreaterThan(1)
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
})
