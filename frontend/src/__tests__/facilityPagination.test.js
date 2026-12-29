import { describe, expect, it } from "vitest"
import {
  getPaginationScopeKey,
  nextFacilityPageState,
  resolveFacilityPage,
} from "../utils/facilityFinderState"

describe("Facility Finder pagination reset (D-3)", () => {
  it("preserves current page while county and reset key stay the same", () => {
    const scope = getPaginationScopeKey("", 0)
    const state = nextFacilityPageState({ scopeKey: scope, page: 1 }, scope, 2)

    expect(resolveFacilityPage(state, scope)).toBe(2)
  })

  it("resets immediately to page 1 when jumping to a county from the modal", () => {
    const allCountiesScope = getPaginationScopeKey("", 0)
    const page2State = nextFacilityPageState(
      { scopeKey: allCountiesScope, page: 1 },
      allCountiesScope,
      2
    )
    expect(resolveFacilityPage(page2State, allCountiesScope)).toBe(2)

    const manderaScope = getPaginationScopeKey("Mandera", 1)
    expect(resolveFacilityPage(page2State, manderaScope)).toBe(1)
  })

  it("resets to page 1 even when jumping again to the same county via modal", () => {
    const firstManderaJump = getPaginationScopeKey("Mandera", 1)
    const page3State = nextFacilityPageState(
      { scopeKey: firstManderaJump, page: 1 },
      firstManderaJump,
      3
    )
    expect(resolveFacilityPage(page3State, firstManderaJump)).toBe(3)

    const secondManderaJump = getPaginationScopeKey("Mandera", 2)
    expect(resolveFacilityPage(page3State, secondManderaJump)).toBe(1)

    const afterNext = nextFacilityPageState(
      page3State,
      secondManderaJump,
      (current) => current + 1
    )
    expect(resolveFacilityPage(afterNext, secondManderaJump)).toBe(2)
  })
})
