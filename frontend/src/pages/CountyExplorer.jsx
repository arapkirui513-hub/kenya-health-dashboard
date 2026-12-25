import { Link, useSearchParams } from "react-router-dom"
import CountyComparisonTool from "../components/CountyComparisonTool"
// Static snapshot (backend/build_snapshot.py): renders without waiting for the backend.
import accessDensity from "../data/snapshot/access-density.json"
import counties from "../data/snapshot/counties.json"
import serviceGap from "../data/snapshot/service-gap-score.json"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import healthNeedIndex from "../data/snapshot/county-health-needs.json"

export default function CountyExplorer() {
  const [searchParams] = useSearchParams()
  const initialCountyA = searchParams.get("county") || ""

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-4 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                County-Level Planning
              </p>

              <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-4xl">
                County Explorer
              </h1>

              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">
                Compare counties using access, ownership, geography, service
                coverage, planning priority, and KDHS health-need indicators.
              </p>
            </div>

            <Link
              to="/"
              className="flex min-h-11 w-full items-center justify-center rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:w-auto"
            >
              Back to Dashboard
            </Link>
          </div>
        </section>

        <CountyComparisonTool
          accessDensity={accessDensity}
          counties={counties}
          serviceGap={serviceGap}
          priorityIndex={priorityIndex}
          healthNeedIndex={healthNeedIndex}
          initialCountyA={initialCountyA}
        />
      </div>
    </main>
  )
}

