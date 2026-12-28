import { useEffect, useRef } from "react"
import { HEADING_STYLES } from "../config/typography"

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
              Each of Kenya&apos;s 47 counties gets a score out of 100 combining
              health facility availability, services offered, ownership
              concentration, and population pressure. Higher scores signal
              larger structural gaps.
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
              Checks how many health facilities, government facilities, and HIV
              (ART) sites serve every 100,000 people in the county.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Missing services (30% weight · 37.5% in core mode)
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Measures whether existing health facilities offer family planning,
              inpatient care, home-based care, child care (C-IMCI), and HIV care
              (ART).
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm font-bold text-slate-950">
              Single-owner reliance (20% weight · excluded in core mode)
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Flags counties where almost all facilities belong to one group
              (for example, Bomet is 86% government-run, adding 20 of its 80.1
              standard points). Because relying on public facilities is not
              always a direct health need, use the toggle on the table to
              compare rankings without it.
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
            In the <strong>Standard index</strong>, Bomet ranks #1 (80.1)
            partly because 20 points come from its 86% reliance on government
            facilities. Switching to <strong>Core access &amp; services</strong>{" "}
            removes ownership reliance and re-weights the remaining three
            factors, moving Mandera to #1 (85.3) due to extreme facility
            shortages and missing services.
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-950">
            What this score does not measure
          </p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>
              It does not measure medicine stockouts, doctor or nurse staffing,
              equipment uptime, or clinical quality of care.
            </li>
            <li>
              Health facilities include dispensaries, clinics, health centres,
              and hospitals, all weighted equally as 1 facility.
            </li>
            <li>
              It does not replace local community knowledge, road travel time,
              or county budget realities.
            </li>
          </ul>
        </div>
      </div>
    </dialog>
  )
}
