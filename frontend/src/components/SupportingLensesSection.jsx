import { lazy, Suspense, useState } from "react"
import { HEADING_STYLES } from "../config/typography"
import dashboardData from "../data/snapshot/dashboard-data.json"
import operationalAccessDensity from "../data/snapshot/operational-access-density.json"

// Lazy-load every topic panel (including all Recharts charts) so the initial
// Dashboard bundle stays lean and chart code only downloads when opened.
const CountyCancerSection = lazy(() => import("./CountyCancerSection"))
const AccessDensitySection = lazy(() => import("./AccessDensitySection"))
const NeedAccessGapSection = lazy(() => import("./NeedAccessGapSection"))
const HealthNeedIndexSection = lazy(() => import("./HealthNeedIndexSection"))
const ServiceCoverageSection = lazy(() => import("./ServiceCoverageSection"))
const MarketDynamicsSection = lazy(() => import("./MarketDynamicsSection"))
const FacilityVolumeSection = lazy(() => import("./FacilityVolumeSection"))

const lowestDensityLeader = [...operationalAccessDensity].sort(
  (a, b) =>
    Number(a.facilities_per_100k_population || 0) -
    Number(b.facilities_per_100k_population || 0)
)[0]
const lowestCoverageLeader = dashboardData.operational_service_gap_scores?.[0]
const recordedCountiesSorted = [...(dashboardData.counties || [])].sort(
  (a, b) => Number(b.total || 0) - Number(a.total || 0)
)
const highestRecordedCounty = recordedCountiesSorted[0]
const lowestRecordedCounty =
  recordedCountiesSorted[recordedCountiesSorted.length - 1]
const totalRecordedCount = Number(dashboardData.summary?.total_facilities || 0)

const SUPPORTING_LENSES = [
  {
    id: "cancer-data",
    title: "Cancer Cases & Treatment Centres by County",
    subtitle:
      "Notified breast cancer cases (2020 to 2023) across all 47 counties and which counties have a government cancer treatment centre (13 of 47 counties).",
    Component: CountyCancerSection,
    props: { embedded: true },
  },
  {
    id: "access-density",
    title: "Health Facilities per Person (Population-Adjusted Access)",
    subtitle: `Facilities listed as operational per 100,000 people across 9,531 operational rows (fewest in ${
      lowestDensityLeader?.county || "Mandera"
    } at ${Number(
      lowestDensityLeader?.facilities_per_100k_population || 0
    ).toFixed(1)} per 100k).`,
    Component: AccessDensitySection,
    props: { embedded: true },
  },
  {
    id: "need-access-gap",
    title: "Where Health Need Outstrips Facilities (Need vs. Access Gap)",
    subtitle:
      "Compares KDHS 2022 health need against 9,531 facilities listed as operational (excludes 952 non-operational rows; biggest gap in Mandera).",
    Component: NeedAccessGapSection,
    props: { embedded: true },
  },
  {
    id: "health-need",
    title: "Maternal, Child & Reproductive Health Needs (KDHS 2022)",
    subtitle:
      "Tracks teen pregnancy, maternity care, family planning, and child vaccinations from KDHS 2022 (highest need in Mandera).",
    Component: HealthNeedIndexSection,
    props: { embedded: true },
  },
  {
    id: "service-coverage",
    title: "Services Missing Inside Health Facilities (FP, Inpatient, HIV/ART)",
    subtitle: `Checks what share of facilities listed as operational offer family planning, inpatient care, home care, child care, and HIV care (lowest in ${
      lowestCoverageLeader?.county || "Kirinyaga"
    } at ${Number(lowestCoverageLeader?.coverage_score || 0).toFixed(1)}%).`,
    Component: ServiceCoverageSection,
    props: {},
  },
  {
    id: "market-dynamics",
    title: "Who Runs the Health Facilities (Government, Private & Mission Mix)",
    subtitle:
      "Shows which counties rely mostly on government facilities versus private or faith-based/NGO providers across 9,531 facilities listed as operational.",
    Component: MarketDynamicsSection,
    props: { embedded: true },
  },
  {
    id: "facility-volume",
    title: "Total Recorded Health Facilities by County (All Registry Rows)",
    subtitle: `Raw count of all ${totalRecordedCount.toLocaleString()} recorded KMFL rows (all statuses, unadjusted for population: most in ${
      highestRecordedCounty?.county || "Nairobi"
    } at ${Number(highestRecordedCounty?.total || 0).toLocaleString()}, fewest in ${
      lowestRecordedCounty?.county || "Lamu"
    } at ${Number(lowestRecordedCounty?.total || 0).toLocaleString()}).`,
    Component: FacilityVolumeSection,
    props: {},
  },
]

function TopicPanelFallback() {
  return (
    <div className="space-y-3 py-2" aria-busy="true">
      <div className="h-4 w-48 animate-pulse rounded bg-stone-200" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="h-20 animate-pulse rounded-xl bg-stone-100" />
        <div className="h-20 animate-pulse rounded-xl bg-stone-100" />
        <div className="h-20 animate-pulse rounded-xl bg-stone-100" />
        <div className="h-20 animate-pulse rounded-xl bg-stone-100" />
      </div>
      <p className="text-xs text-slate-600">Loading charts and county data...</p>
    </div>
  )
}

export default function SupportingLensesSection() {
  const [openPanels, setOpenPanels] = useState({})

  const togglePanel = (panelId) => {
    setOpenPanels((prev) => ({
      ...prev,
      [panelId]: !prev[panelId],
    }))
  }

  return (
    <section
      aria-labelledby="supporting-indices-heading"
      className="border-t border-stone-200/90 pt-6"
    >
      <div>
        <h2 id="supporting-indices-heading" className={HEADING_STYLES.h2}>
          Explore Specific Health Gaps
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
          Open any topic below to dig deeper. Different counties appear first
          because each topic checks a different question, such as cancer care,
          facility shortages, maternal health, or missing services.
        </p>
      </div>

      <div className="mt-4 divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white">
        {SUPPORTING_LENSES.map((lens) => {
          const isOpen = Boolean(openPanels[lens.id])
          const panelId = `supporting-panel-${lens.id}`
          const buttonId = `supporting-trigger-${lens.id}`
          const PanelComponent = lens.Component

          return (
            <div key={lens.id} className="bg-white">
              <h3 className={HEADING_STYLES.h3}>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => togglePanel(lens.id)}
                  className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left transition hover:bg-stone-50 focus-visible:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 sm:px-5"
                >
                  <span className="min-w-0">
                    <span className="block text-base font-semibold leading-snug text-slate-950">
                      {lens.title}
                    </span>
                    <span className="mt-1 block text-sm font-normal leading-5 text-slate-600">
                      {lens.subtitle}
                    </span>
                  </span>

                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-slate-700">
                    <span>{isOpen ? "Hide" : "Show"}</span>
                    <svg
                      className={`h-3.5 w-3.5 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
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
                  </span>
                </button>
              </h3>

              {isOpen ? (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="border-t border-stone-100 bg-white px-4 py-4 sm:px-5"
                >
                  <Suspense fallback={<TopicPanelFallback />}>
                    <PanelComponent {...lens.props} />
                  </Suspense>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}
