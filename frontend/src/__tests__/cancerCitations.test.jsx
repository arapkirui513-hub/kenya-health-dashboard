import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import NationalBenchmarksCard from "../components/NationalBenchmarksCard"
import CountyCancerSection from "../components/CountyCancerSection"
import dashboardData from "../data/snapshot/dashboard-data.json"

describe("Cancer benchmark and registry citations (D-13)", () => {
  it("renders IARC GLOBOCAN 2024 (35,867) with a primary-source link", () => {
    const html = renderToStaticMarkup(
      <NationalBenchmarksCard benchmarks={dashboardData.national_benchmarks} />
    )

    expect(html).toContain("35,867")
    expect(html).not.toContain("48,000")
    expect(html).toContain("IARC GLOBOCAN 2024")
    expect(html).toContain(
      'href="https://gco.iarc.who.int/today/en/fact-sheets-populations/404/kenya"'
    )
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it("clarifies 68.6% is of 2,258 staged cases and labels top-3 shares Jul 2021–Jun 2022", () => {
    const html = renderToStaticMarkup(<CountyCancerSection />)

    expect(html).toContain("68.6%")
    expect(html).toContain("of 2,258 staged cases")
    expect(html).toContain("Jul 2021–Jun 2022")
    expect(html).toContain(
      "Top 3 cancers nationally (NaCaRe-KE first report, Jul 2021–Jun 2022)"
    )
  })
})
