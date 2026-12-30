import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import AppFooter from "../components/AppFooter"

describe("AppFooter", () => {
  it("renders a footer landmark linking to Kevin Kirui's portfolio", () => {
    const html = renderToStaticMarkup(<AppFooter />)

    expect(html).toContain("<footer")
    expect(html).toContain("Built by ")
    expect(html).toContain('href="https://kevinkirui.engineer"')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).toContain(">Kevin Kirui</a>")
  })
})
