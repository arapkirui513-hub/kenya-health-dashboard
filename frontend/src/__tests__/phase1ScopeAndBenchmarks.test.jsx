import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router-dom"
import NationalBenchmarksCard from "../components/NationalBenchmarksCard"
import PriorityIndexSection from "../components/PriorityIndexSection"
import dashboardData from "../data/snapshot/dashboard-data.json"

describe("Phase 1 UI cleanup: operational Priority Index & standalone benchmarks", () => {
  it("labels Priority Index as facilities listed as operational (9,531 rows, 952 excluded) with explicit scope note", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <PriorityIndexSection onSelectCountyFacilities={() => {}} />
      </MemoryRouter>
    )

    expect(html).toContain("9,531 facilities listed as operational")
    expect(html).toContain("952 non-operational rows")
    expect(html).toContain("527 Not-Operational")
    expect(html).toContain("401 Pending Opening")
    expect(html).toContain("24 Unknown")
    expect(html).toContain("Undated legacy KMFL extract")
    expect(html).toContain("2019 KNBS population figures")
    expect(html).toContain(
      "does not include KDHS 2022 health-need data, medicine stock, staffing, affordability, or patient utilization"
    )
    expect(html).toContain("83.0 points")
    expect(html).not.toContain("80.1 points")
  })

  it("removes KMFL-vs-KNBS reporting gap and mixed-year 2019 baseline from NationalBenchmarksCard", () => {
    const html = renderToStaticMarkup(
      <NationalBenchmarksCard benchmarks={dashboardData.national_benchmarks} />
    )

    expect(html).not.toContain("reporting gap")
    expect(html).not.toContain("nearly 2x")
    expect(html).not.toContain("2019 census baseline")
    expect(html).not.toContain("2.23")
    expect(html).not.toContain("1.04")

    expect(html).toContain("1.96")
    expect(html).toContain("2.19")
    expect(html).toContain("106,300")
    expect(html).toContain("12,200")
    expect(html).toContain("56,597")
    expect(html).toContain("KNBS Economic Survey 2026")
    expect(html).toContain("date not recorded")
    expect(html).toContain("2024 IARC estimate (not registry count)")
    expect(html).toContain("all operational statuses")
    expect(html).toContain("non-hospital facility types")
  })
})
