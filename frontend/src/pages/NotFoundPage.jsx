import { Link, useLocation } from "react-router-dom"
import AppHeader from "../components/AppHeader"
import { useDocumentTitle } from "../utils/useDocumentTitle"

export default function NotFoundPage() {
  const location = useLocation()

  useDocumentTitle(
    "Page Not Found | Kenya Health Facilities",
    "The page you requested could not be found on the Kenya Health Facilities Dashboard."
  )

  return (
    <div className="min-h-screen bg-[#f6f5f0]">
      <AppHeader
        title="Page Not Found"
        subtitle="We couldn't find a dashboard view at that address."
        showDataVintage={false}
      />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            404 · Unknown URL
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">
            No page exists at{" "}
            <code className="rounded-lg bg-stone-100 px-2 py-0.5 font-mono text-base font-semibold text-slate-800">
              {location.pathname}
            </code>
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            The link may be outdated or mistyped. You can jump straight into any
            of the main views below.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900"
            >
              Go to Dashboard
            </Link>
            <Link
              to="/map"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-stone-50"
            >
              Open County Map
            </Link>
            <Link
              to="/county-explorer"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-stone-50"
            >
              Open County Explorer
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
