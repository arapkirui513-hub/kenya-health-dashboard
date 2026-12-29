// Keyboard and screen-reader accessibility helpers for Leaflet GeoJSON layers.

const CLEANUP_PROP = "__countyA11yCleanup"

export function isActivationKey(key) {
  return key === "Enter" || key === " " || key === "Spacebar"
}

export function buildCountyAriaLabel({
  countyName,
  metricLabel,
  metricValueText,
  isSelected = false,
}) {
  const parts = [`${countyName} County`]
  if (metricLabel && metricValueText) {
    parts.push(`${metricLabel}: ${metricValueText}`)
  }
  if (isSelected) {
    parts.push("Selected")
  }
  parts.push("Press Enter or Space for county details")
  return `${parts.join(". ")}.`
}

export function applyLayerAccessibility(
  element,
  { ariaLabel, isSelected = false, onFocus, onBlur, onActivate }
) {
  if (!element || typeof element.setAttribute !== "function") {
    return () => {}
  }

  if (typeof element[CLEANUP_PROP] === "function") {
    element[CLEANUP_PROP]()
  }

  element.setAttribute("tabindex", "0")
  element.setAttribute("role", "button")
  element.setAttribute("aria-label", ariaLabel)
  element.setAttribute("aria-pressed", String(Boolean(isSelected)))

  const handleFocus = () => {
    if (onFocus) onFocus()
  }

  const handleBlur = () => {
    if (onBlur) onBlur()
  }

  const handleKeyDown = (event) => {
    if (!isActivationKey(event.key)) {
      return
    }
    event.preventDefault()
    if (onActivate) onActivate()
  }

  element.addEventListener("focus", handleFocus)
  element.addEventListener("blur", handleBlur)
  element.addEventListener("keydown", handleKeyDown)

  const cleanup = () => {
    element.removeEventListener("focus", handleFocus)
    element.removeEventListener("blur", handleBlur)
    element.removeEventListener("keydown", handleKeyDown)
    delete element[CLEANUP_PROP]
  }

  element[CLEANUP_PROP] = cleanup
  return cleanup
}
