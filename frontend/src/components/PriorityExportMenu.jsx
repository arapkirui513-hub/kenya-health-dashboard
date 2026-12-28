import { useEffect, useRef, useState } from "react"
import {
  CSV_HEADERS,
  buildPriorityCsvRows,
  escapeCsvValue,
  getFilteredExportFilename,
} from "../utils/countyMetrics"
import { RANKING_MODES } from "../utils/priorityRanking"

function downloadCsv(filename, rows) {
  const csvContent = rows
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\n")

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export default function PriorityExportMenu({
  selectedPriorityLevel,
  activeFilterExportLabel,
  filteredCounties,
  allCounties,
  rankingMode = RANKING_MODES.STANDARD,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)
  const toggleRef = useRef(null)
  const firstItemRef = useRef(null)
  const secondItemRef = useRef(null)

  const modeDisplayLabel =
    rankingMode === RANKING_MODES.CORE_NEED
      ? "Core access & services"
      : "Standard index"

  const filteredFilename = getFilteredExportFilename(
    selectedPriorityLevel,
    rankingMode
  )
  const fullFilename = getFilteredExportFilename("All", rankingMode)

  const primaryExportLabel =
    selectedPriorityLevel === "All"
      ? `Export all counties (${allCounties.length})`
      : `Export ${activeFilterExportLabel || selectedPriorityLevel} (${filteredCounties.length})`

  useEffect(() => {
    if (!isOpen) return undefined

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false)
        toggleRef.current?.focus()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const handleExportActiveTier = () => {
    if (filteredCounties.length === 0) return
    downloadCsv(filteredFilename, [
      CSV_HEADERS,
      ...buildPriorityCsvRows(filteredCounties, allCounties, rankingMode),
    ])
    setIsOpen(false)
  }

  const handleExportAll = () => {
    downloadCsv(fullFilename, [
      CSV_HEADERS,
      ...buildPriorityCsvRows(allCounties, allCounties, rankingMode),
    ])
    setIsOpen(false)
  }

  const handleToggleKeyDown = (event) => {
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault()
      setIsOpen(true)
      requestAnimationFrame(() => firstItemRef.current?.focus())
    }
  }

  const handleMenuKeyDown = (event, itemIndex) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (itemIndex === 0) {
        secondItemRef.current?.focus()
      } else {
        firstItemRef.current?.focus()
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      if (itemIndex === 1) {
        firstItemRef.current?.focus()
      } else {
        secondItemRef.current?.focus()
      }
    } else if (event.key === "Tab") {
      setIsOpen(false)
    }
  }

  return (
    <div ref={menuRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={handleExportActiveTier}
        disabled={filteredCounties.length === 0}
        className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-l-xl border border-stone-300 bg-stone-100 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-stone-200/80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {primaryExportLabel}
      </button>

      <button
        ref={toggleRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="priority-export-menu"
        aria-label="More CSV export options"
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleToggleKeyDown}
        className="inline-flex min-h-9 items-center justify-center rounded-r-xl border border-l-0 border-stone-300 bg-stone-100 px-2 py-1.5 text-slate-700 transition hover:bg-stone-200/80"
      >
        <svg
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen ? (
        <div
          id="priority-export-menu"
          role="menu"
          aria-label="CSV export options"
          className="absolute right-0 top-full z-20 mt-1.5 w-80 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg"
        >
          <button
            ref={firstItemRef}
            type="button"
            role="menuitem"
            disabled={filteredCounties.length === 0}
            onClick={handleExportActiveTier}
            onKeyDown={(event) => handleMenuKeyDown(event, 0)}
            className="flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-stone-50 focus-visible:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="text-xs font-semibold text-slate-900">
              {primaryExportLabel}
            </span>
            <span className="mt-0.5 break-all text-xs text-slate-600">
              {`${modeDisplayLabel} · ${filteredFilename}`}
            </span>
          </button>

          <button
            ref={secondItemRef}
            type="button"
            role="menuitem"
            onClick={handleExportAll}
            onKeyDown={(event) => handleMenuKeyDown(event, 1)}
            className="mt-0.5 flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-stone-50 focus-visible:bg-stone-100"
          >
            <span className="text-xs font-semibold text-slate-900">
              {`Export all counties (${allCounties.length})`}
            </span>
            <span className="mt-0.5 break-all text-xs text-slate-600">
              {`${modeDisplayLabel} · ${fullFilename}`}
            </span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
