import { describe, expect, it } from "vitest"
import {
  CSV_HEADERS,
  FULL_EXPORT_FILENAME,
  buildPriorityCsvRows,
  escapeCsvValue,
  formatOutOfTen,
  formatRoundedHundred,
  getCancerDiagnosisNote,
  getComparisonStatus,
  getFilteredExportFilename,
  getSubScoreTag,
  normalizeCounty,
} from "../utils/countyMetrics"
import priorityIndex from "../data/snapshot/planning-priority-index.json"

describe("countyMetrics plain-language helpers", () => {
  it("normalizes county name variants consistently", () => {
    expect(normalizeCounty("Nairobi City")).toBe("nairobi")
    expect(normalizeCounty("Murang'a")).toBe("muranga")
    expect(normalizeCounty("Murang\u2019a")).toBe("muranga")
    expect(normalizeCounty("Elgeyo/Marakwet")).toBe("elgeyomarakwet")
    expect(normalizeCounty("Tharaka-Nithi")).toBe("tharakanithi")
  })

  it("rounds people-per-clinic ratios to the nearest hundred above 1,000", () => {
    expect(formatRoundedHundred(6124)).toBe("6,100")
    expect(formatRoundedHundred(4537)).toBe("4,500")
    expect(formatRoundedHundred(850)).toBe("850")
    expect(formatRoundedHundred(0)).toBe("N/A")
  })

  it("translates percentages into intuitive out-of-10 phrases", () => {
    expect(formatOutOfTen(56.5, "births")).toBe("About 6 in 10 births")
    expect(formatOutOfTen(83.9, "children")).toBe("About 8 in 10 children")
    expect(formatOutOfTen(9.0, "teen girls")).toBe("About 1 in 10 teen girls")
    expect(formatOutOfTen(3.2, "teen girls")).toBe("Fewer than 1 in 10 teen girls")
  })

  it("compares county metrics against Kenya averages with correct directionality", () => {
    expect(getComparisonStatus(56.5, 79.5, false).text).toBe("Below avg (80%)")
    expect(getComparisonStatus(83.9, 78.2, false).text).toBe("Above avg (78%)")
    expect(getComparisonStatus(9.0, 15.8, true).text).toBe("Lower than avg (16%)")
    expect(getComparisonStatus(25.0, 15.8, true).text).toBe("Higher than avg (16%)")
    expect(getComparisonStatus(78.5, 79.5, false).text).toBe("Near Kenya avg (80%)")
  })

  it("explains hospital cancer diagnoses vs resident cases clearly", () => {
    expect(getCancerDiagnosisNote(22, 48)).toBe("Includes patients from nearby counties")
    expect(getCancerDiagnosisNote(30, 0)).toBe("None locally; patients travel for tests")
    expect(getCancerDiagnosisNote(30, 12)).toBe("Many residents travel elsewhere for tests")
    expect(getCancerDiagnosisNote(15, 15)).toBe("Matches reported local resident cases")
  })

  it("labels priority sub-scores clearly so high numbers are not misread as positive", () => {
    expect(getSubScoreTag(75.1).text).toBe("High gap")
    expect(getSubScoreTag(52.6).text).toBe("Med gap")
    expect(getSubScoreTag(25.0).text).toBe("Lower gap")
  })
})

describe("Priority Index CSV exports", () => {
  it("produces distinct filenames for filtered tiers vs all 47 counties", () => {
    expect(getFilteredExportFilename("High")).toBe("kenya-priority-index-high.csv")
    expect(getFilteredExportFilename("Medium")).toBe("kenya-priority-index-medium.csv")
    expect(getFilteredExportFilename("All")).toBe(FULL_EXPORT_FILENAME)
  })

  it("keeps identical column schema for tier-filtered and all-47 exports", () => {
    const highCounties = priorityIndex.filter((c) => c.priority_level === "High")
    const highRows = buildPriorityCsvRows(highCounties, priorityIndex)
    const allRows = buildPriorityCsvRows(priorityIndex, priorityIndex)

    expect(CSV_HEADERS).toContain("priority_tier")
    expect(highRows.length).toBeGreaterThan(0)
    expect(allRows.length).toBe(47)
    expect(highRows[0].length).toBe(CSV_HEADERS.length)
    expect(allRows[0].length).toBe(CSV_HEADERS.length)
    expect(highRows[0][0]).toBe(1)
    expect(highRows[0][1]).toBe("Bomet")
    expect(highRows[0][3]).toBe("High")
  })

  it("escapes commas, quotes, and newlines safely in CSV values", () => {
    expect(escapeCsvValue('Hello, "World"')).toBe('"Hello, ""World"""')
    expect(escapeCsvValue("line1\nline2")).toBe('"line1\nline2"')
    expect(escapeCsvValue("plain")).toBe("plain")
  })
})
