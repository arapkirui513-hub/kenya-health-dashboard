import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import FacilityFinderSection from "../components/FacilityFinderSection"
import CountyCancerSection from "../components/CountyCancerSection"
import dashboardData from "../data/snapshot/dashboard-data.json"

describe("Search and filter label accessibility (D-2)", () => {
  it("renders visible labels and explicit aria-label on #facility-search", () => {
    const html = renderToStaticMarkup(
      <FacilityFinderSection
        sectionRef={{ current: null }}
        counties={dashboardData.counties}
        ownership={dashboardData.ownership}
        facilityTypes={dashboardData.facility_types}
        visible={false}
        onMakeVisible={() => {}}
        selectedCounty=""
        onCountyChange={() => {}}
      />
    )

    expect(html).toContain('for="facility-search"')
    expect(html).toContain(">Facility name</label>")
    expect(html).toContain('id="facility-search"')
    expect(html).toContain('aria-label="Search facility name"')
    expect(html).toContain("placeholder:text-slate-600")
    expect(html).not.toContain('class="sr-only"')
  })

  it("renders visible label and explicit aria-label on #county-cancer-search", () => {
    const html = renderToStaticMarkup(<CountyCancerSection />)

    expect(html).toContain('for="county-cancer-search"')
    expect(html).toContain(">Search</label>")
    expect(html).toContain('id="county-cancer-search"')
    expect(html).toContain('aria-label="Search county or hospital"')
    expect(html).toContain("placeholder:text-slate-600")
    expect(html).not.toContain('class="sr-only"')
  })
})
