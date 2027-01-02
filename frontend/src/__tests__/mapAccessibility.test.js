import { describe, expect, it, vi } from "vitest"
import {
  applyLayerAccessibility,
  buildCountyAriaLabel,
  canBringLayerToFront,
  closeOtherLayerTooltips,
  isActivationKey,
} from "../utils/mapAccessibility"

function createMockElement() {
  const attrs = new Map()
  const listeners = new Map()

  return {
    attrs,
    listeners,
    setAttribute(name, value) {
      attrs.set(name, String(value))
    },
    getAttribute(name) {
      return attrs.get(name) ?? null
    },
    addEventListener(type, fn) {
      const set = listeners.get(type) || new Set()
      set.add(fn)
      listeners.set(type, set)
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn)
    },
    dispatch(type, event = {}) {
      for (const fn of listeners.get(type) || []) {
        fn(event)
      }
    },
  }
}

describe("MapPage keyboard accessibility helpers (D-1)", () => {
  it("recognizes Enter and Space as activation keys", () => {
    expect(isActivationKey("Enter")).toBe(true)
    expect(isActivationKey(" ")).toBe(true)
    expect(isActivationKey("Spacebar")).toBe(true)
    expect(isActivationKey("Tab")).toBe(false)
    expect(isActivationKey("Escape")).toBe(false)
  })

  it("refuses to bringToFront a layer whose SVG element currently has keyboard focus", () => {
    const focusedEl = createMockElement()
    const unfocusedEl = createMockElement()
    const focusedLayer = {
      getElement: () => focusedEl,
      bringToFront: vi.fn(),
    }
    const unfocusedLayer = {
      getElement: () => unfocusedEl,
      bringToFront: vi.fn(),
    }
    const mockDoc = { activeElement: focusedEl }

    expect(canBringLayerToFront(focusedLayer, mockDoc)).toBe(false)
    expect(canBringLayerToFront(unfocusedLayer, mockDoc)).toBe(true)
    expect(canBringLayerToFront(null, mockDoc)).toBe(false)
  })

  it("closes tooltips on all other county layers when a new layer receives focus", () => {
    const baringo = { closeTooltip: vi.fn() }
    const bomet = { closeTooltip: vi.fn() }
    const bungoma = { closeTooltip: vi.fn() }

    closeOtherLayerTooltips([baringo, bomet, bungoma], bomet)

    expect(baringo.closeTooltip).toHaveBeenCalledTimes(1)
    expect(bomet.closeTooltip).not.toHaveBeenCalled()
    expect(bungoma.closeTooltip).toHaveBeenCalledTimes(1)
  })

  it("builds descriptive county ARIA labels with metric and selection state", () => {
    expect(
      buildCountyAriaLabel({
        countyName: "Nyeri",
        metricLabel: "Facilities per 100k",
        metricValueText: "55.6 per 100k people",
        isSelected: false,
      })
    ).toBe(
      "Nyeri County. Facilities per 100k: 55.6 per 100k people. Press Enter or Space for county details."
    )

    expect(
      buildCountyAriaLabel({
        countyName: "Nyeri",
        metricLabel: "Facilities per 100k",
        metricValueText: "59.7 per 100k people",
        isSelected: true,
      })
    ).toContain("Selected.")
  })

  it("adds tabindex, role=button, aria attributes, and Enter/Space activation to SVG paths", () => {
    const el = createMockElement()
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const onActivate = vi.fn()

    const cleanup = applyLayerAccessibility(el, {
      ariaLabel: "Bomet County. Need score: 80.1 / 100. Press Enter or Space for county details.",
      isSelected: false,
      onFocus,
      onBlur,
      onActivate,
    })

    expect(el.getAttribute("tabindex")).toBe("0")
    expect(el.getAttribute("role")).toBe("button")
    expect(el.getAttribute("aria-pressed")).toBe("false")
    expect(el.getAttribute("aria-label")).toContain("Bomet County")

    el.dispatch("focus")
    expect(onFocus).toHaveBeenCalledTimes(1)

    const enterEvent = {
      key: "Enter",
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    }
    el.dispatch("keydown", enterEvent)
    expect(enterEvent.preventDefault).toHaveBeenCalledTimes(1)
    expect(enterEvent.stopPropagation).toHaveBeenCalledTimes(1)
    expect(onActivate).toHaveBeenCalledTimes(1)

    const spaceEvent = {
      key: " ",
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    }
    el.dispatch("keydown", spaceEvent)
    expect(spaceEvent.preventDefault).toHaveBeenCalledTimes(1)
    expect(spaceEvent.stopPropagation).toHaveBeenCalledTimes(1)
    expect(onActivate).toHaveBeenCalledTimes(2)

    const tabEvent = {
      key: "Tab",
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    }
    el.dispatch("keydown", tabEvent)
    expect(tabEvent.preventDefault).not.toHaveBeenCalled()
    expect(tabEvent.stopPropagation).not.toHaveBeenCalled()
    expect(onActivate).toHaveBeenCalledTimes(2)

    el.dispatch("blur")
    expect(onBlur).toHaveBeenCalledTimes(1)

    cleanup()
    expect(el.listeners.get("keydown").size).toBe(0)
  })
})
