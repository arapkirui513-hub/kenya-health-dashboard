import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import CountyCancerSection from "../components/CountyCancerSection"

describe("CountyCancerSection empty state (D-8)", () => {
  it("renders county rows without empty-state copy by default", () => {
    const html = renderToStaticMarkup(<CountyCancerSection />)

    expect(html).toContain("Showing 47 of 47 counties")
    expect(html).toContain("Nairobi")
    expect(html).not.toContain(
      "No counties or public cancer centres match your current filter."
    )
  })

  it("renders an explicit empty-state message and reset button when search matches zero counties", () => {
    const html = renderToStaticMarkup(
      <CountyCancerSection initialSearchQuery="NONEXISTENT999" />
    )

    expect(html).toContain("Showing 0 of 47 counties")
    expect(html).toContain(
      "No counties or public cancer centres match your current filter."
    )
    expect(html).toContain("Clear search &amp; filters")
  })
})
