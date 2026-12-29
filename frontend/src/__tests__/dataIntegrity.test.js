import { describe, expect, it } from "vitest"
import { normalizeCounty } from "../utils/countyMetrics"
import cancerData from "../data/county-cancer-data.json"
import dashboardData from "../data/snapshot/dashboard-data.json"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import accessDensity from "../data/snapshot/access-density.json"
import healthNeeds from "../data/snapshot/county-health-needs.json"

describe("Static county datasets integrity", () => {
  it("covers all 47 counties across Priority Index, Access Density, Health Needs, and Cancer data", () => {
    expect(priorityIndex).toHaveLength(47)
    expect(accessDensity).toHaveLength(47)
    expect(healthNeeds).toHaveLength(47)
    expect(cancerData.counties).toHaveLength(47)
  })

  it("matches every cancer dataset county cleanly to the Priority Index counties", () => {
    const prioritySet = new Set(priorityIndex.map((c) => normalizeCounty(c.county)))
    const cancerSet = new Set(cancerData.counties.map((c) => normalizeCounty(c.county)))
    expect(cancerSet).toEqual(prioritySet)
  })

  it("matches NCI-Kenya NaCaRe-KE 2020-2023 published totals and treatment centre counts", () => {
    const residentSum = cancerData.counties.reduce(
      (sum, row) => sum + row.breast_cancer_resident_cases_2020_2023,
      0
    )
    const diagnosedSum = cancerData.counties.reduce(
      (sum, row) => sum + row.breast_cancer_diagnosed_in_county_2020_2023,
      0
    )
    const centreCounties = cancerData.counties.filter(
      (row) => row.has_public_cancer_centre
    )

    expect(residentSum).toBe(4204)
    expect(diagnosedSum).toBe(4824)
    expect(centreCounties).toHaveLength(13)
    expect(cancerData.metadata.county_matched_resident_cases).toBe(4204)
    expect(cancerData.metadata.total_breast_cancer_notified_2020_2023).toBe(4824)
    expect(cancerData.metadata.staged_cases_count).toBe(2258)
    expect(cancerData.metadata.national_top_cancers_period).toBe(
      "Jul 2021–Jun 2022"
    )
    expect(dashboardData.national_benchmarks.cancer_annual_new_cases_est).toBe(
      35867
    )
  })

  it("contains zero negative counts and zero em dashes in cancer dataset metadata", () => {
    for (const row of cancerData.counties) {
      expect(row.breast_cancer_resident_cases_2020_2023).toBeGreaterThanOrEqual(0)
      expect(row.breast_cancer_diagnosed_in_county_2020_2023).toBeGreaterThanOrEqual(0)
      expect(row.breast_cancer_resident_cases_per_100k).toBeGreaterThanOrEqual(0)
      expect(Array.isArray(row.public_cancer_centres)).toBe(true)
      expect(row.has_public_cancer_centre).toBe(row.public_cancer_centres.length > 0)
    }

    expect(JSON.stringify(cancerData)).not.toContain("\u2014")
  })
})
