import { Link, useLocation } from "react-router-dom"
import { HEADING_STYLES } from "../config/typography"

const NAV_ITEMS = [
  { label: "Dashboard", to: "/" },
  { label: "Map", to: "/map" },
  { label: "Explorer", to: "/county-explorer" },
]

export default function AppHeader({
  title = "Kenya Health Facilities Dashboard",
  subtitle = "See which Kenyan counties need more health facilities and services first, and why.",
  onFindFacility,
  showDataVintage = true,
}) {
  const location = useLocation()
  const isHome = location.pathname === "/"

  return (
    <header className="border-b border-stone-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-700"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Kenya Public Health Access
              </span>
            </div>
            <h1 className={`mt-1 ${HEADING_STYLES.h1}`}>{title}</h1>
            {subtitle ? (
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                {subtitle}
              </p>
            ) : null}
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-nowrap sm:gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${
                    isActive
                      ? "bg-emerald-800 text-white shadow-sm"
                      : "border border-stone-200 bg-stone-50/80 text-slate-800 hover:border-stone-300 hover:bg-stone-100"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}

            {isHome && onFindFacility ? (
              <a
                href="#facility-finder"
                onClick={onFindFacility}
                className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                Find a Facility
              </a>
            ) : (
              <Link
                to="/#facility-finder"
                className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                Find a Facility
              </Link>
            )}
          </nav>
        </div>

        {showDataVintage ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-stone-200/80 pt-2.5 text-xs leading-5 text-slate-600">
            <span>
              <strong className="font-semibold text-slate-800">
                Facility list: date not recorded
              </strong>{" "}
              (static KMFL extract: 10,483 dispensaries, clinics, health centres
              &amp; hospitals)
            </span>
            <span aria-hidden="true" className="hidden text-stone-300 sm:inline">
              ·
            </span>
            <span>Population: KNBS 2019 Census</span>
            <span aria-hidden="true" className="hidden text-stone-300 sm:inline">
              ·
            </span>
            <span>Maternal &amp; child health: KDHS 2022</span>
            <span aria-hidden="true" className="hidden text-stone-300 sm:inline">
              ·
            </span>
            <span>Cancer registry: NaCaRe-KE 2020 to 2023</span>
          </div>
        ) : null}
      </div>
    </header>
  )
}
