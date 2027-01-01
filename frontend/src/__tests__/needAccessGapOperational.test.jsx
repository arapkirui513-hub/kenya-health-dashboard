import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import NeedAccessGapSection from "../components/NeedAccessGapSection"
import SupportingLensesSection from "../components/SupportingLensesSection"
import needAccessGapIndex from "../data/snapshot/need-access-gap-index.json"

describe("Phase 2 operational Need–Access Gap alignment", () => {
  it("renders operational scope caveat and updated 1 / 42 / 4 tier counts", () => {
    const html = renderToStaticMarkup(<NeedAccessGapSection />)

    expect(html).toContain("KDHS 2022 health-need indicators (40%)")
    expect(html).toContain("9,531 facilities listed as operational")
    expect(html).toContain("952 non-operational rows")
    expect(html).toContain("527 Not-Operational")
    expect(html).toContain("401 Pending Opening")
    expect(html).toContain("24 Unknown")
    expect(html).toContain("undated legacy KMFL extract")
    expect(html).toContain("2019 KNBS population figures")
    expect(html).toContain("not live verification")

    expect(html).toContain("Mandera")
    expect(html).toContain("73.4")
    expect(html).toContain("42 / 4")
  })

  it("matches operational-only snapshot counts and boundary counties", () => {
    expect(needAccessGapIndex).toHaveLength(47)

    const counts = needAccessGapIndex.reduce((acc, row) => {
      acc[row.gap_level] = (acc[row.gap_level] || 0) + 1
      return acc
    }, {})

    expect(counts).toEqual({
      "High Gap Concern": 1,
      "Moderate Gap Concern": 42,
      "Lower Gap Concern": 4,
    })

    const lowerCounties = needAccessGapIndex
      .filter((row) => row.gap_level === "Lower Gap Concern")
      .map((row) => row.county)
    expect(lowerCounties).toEqual(["Kirinyaga", "Embu", "Tharaka Nithi", "Nyeri"])

    // Verify Mandera uses operational density (8.53/100k, not all-facilities 10.03/100k)
    expect(needAccessGapIndex[0].county).toBe("Mandera")
    expect(needAccessGapIndex[0].input_metrics.facilities_per_100k_population).toBe(8.53)
  })

  it("labels Need vs. Access Gap lens as operational in SupportingLensesSection", () => {
    const html = renderToStaticMarkup(<SupportingLensesSection />)

    expect(html).toContain(
      "Compares KDHS 2022 health need against 9,531 facilities listed as operational (excludes 952 non-operational rows; biggest gap in Mandera)."
    )
  })
})
