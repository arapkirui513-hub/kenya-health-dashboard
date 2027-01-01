import { useEffect, useRef } from "react"
import { HEADING_STYLES } from "../config/typography"
import { formatScore } from "../utils/countyMetrics"
import { RANKING_MODES, getRankedCounties } from "../utils/priorityRanking"
import priorityIndex from "../data/snapshot/planning-priority-index.json"

const STANDARD_TOP = getRankedCounties(priorityIndex, RANKING_MODES.STANDARD)[0]
const CORE_TOP = getRankedCounties(priorityIndex, RANKING_MODES.CORE_NEED)[0]

export default function PriorityMethodologyModal({ onClose }) {
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    const previouslyFocused = document.activeElement
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal()
    }
    closeButtonRef.current?.focus()

    return () => {
      if (dialog.open) {
        dialog.close()
      }
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus()
      }
    }
  }, [])

  const stdTopName = STANDARD_TOP?.county || "Bomet"
  const stdTopScore = formatScore(STANDARD_TOP?.active_score)
  const stdTopPublicPct = Math.round(
    Number(STANDARD_TOP?.input_metrics?.public_share ?? 86)
  )
  const stdTopOwnerPts = Number(STANDARD_TOP?.ownership_points ?? 20).toFixed(0)
  const coreTopName = CORE_TOP?.county || "Trans Nzoia"
  const coreTopScore = formatScore(CORE_TOP?.active_score)

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="priority-methodology-title"
      className="app-modal app-modal-wide"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose()
        }
      }}
    >
      <div className="max-h-[88dvh] w-full overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
              How scores work
            </p>
            <h3
              id="priority-methodology-title"
              className={`mt-1.5 ${HEADING_STYLES.h3}`}
            >
              How counties are ranked from 0 to 100
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Each of Kenya&apos;s 47 counties gets a score out of 100 across{" "}
              <strong className="font-semibold text-slate-900">
                9,531 facilities listed as operational
              </strong>{" "}
              in the undated legacy KMFL extract (excluding 952 non-operational
              rows: 527 Not-Operational, 401 Pending Opening, and 24 Unknown),
              paired with 2019 KNBS census population figures. Higher scores
              signal larger structural gaps; the static extract is not live
              field verification.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-50"
            aria-label="Close methodology modal"
          >
            Close
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-bold text-rose-900">
              Urgent (High need)
            </p>
            <p className="mt-1 text-sm text-rose-900">70 to 100</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">Medium need</p>
            <p className="mt-1 text-sm text-amber-900">40 to 69.9</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-900">Lower need</p>
            <p className="mt-1 text-sm text-emerald-900">Below 40</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Facility shortage (40% weight · 50% in core mode)
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Checks how many facilities listed as operational (all ownership
              types, public, and HIV/ART sites) serve every 100,000 people using
              2019 KNBS census population figures.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Missing services (30% weight · 37.5% in core mode)
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Measures whether facilities listed as operational report family
              planning, inpatient care, home-based care, child care (C-IMCI),
              and HIV care (ART).
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Single-owner reliance (20% weight · excluded in core mode)
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Flags counties where almost all facilities listed as operational
              belong to one group (for example, {stdTopName} is{" "}
              {stdTopPublicPct}% government-run, adding {stdTopOwnerPts} of its{" "}
              {stdTopScore} standard points). Because relying on public
              facilities is not always a direct health need, use the toggle on
              the table to compare rankings without it.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Population pressure (10% weight · 12.5% in core mode)
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Accounts for counties with large or dense populations where
              existing facilities face heavier patient demand.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
          <p className="text-sm font-bold text-teal-950">
            Why two ranking views are offered
          </p>
          <p className="mt-2 text-sm leading-6 text-teal-950">
            In the <strong>Standard index</strong>, {stdTopName} ranks #1 (
            {stdTopScore}) partly because {stdTopOwnerPts} points come from its{" "}
            {stdTopPublicPct}% reliance on government facilities. Switching to{" "}
            <strong>Core access &amp; services</strong> removes ownership
            reliance and re-weights the remaining three factors, moving{" "}
            {coreTopName} to #1 ({coreTopScore}) due to severe facility
            shortages and missing services.
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-950">
            What this score does not measure
          </p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>
              &ldquo;Urgent&rdquo; does not include KDHS 2022 health-need data,
              medicine stock, staffing, affordability, patient utilization,
              equipment uptime, or clinical quality of care.
            </li>
            <li>
              Counts come from an undated legacy KMFL extract (not live
              verification) paired with 2019 KNBS population figures; 952
              non-operational rows are excluded by default.
            </li>
            <li>
              Facilities include dispensaries, clinics, health centres, and
              hospitals (all ownership types), all weighted equally as 1
              facility, and do not reflect travel time or county budgets.
            </li>
          </ul>
        </div>
      </div>
    </dialog>
  )
}
