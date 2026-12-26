import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import axios from "axios"
import { API_BASE } from "../config/api"
import { wakeBackend } from "../config/wakeBackend"
import { HEADING_STYLES } from "../config/typography"
import PriorityIndexSection from "../components/PriorityIndexSection"
import AccessDensitySection from "../components/AccessDensitySection"
import NeedAccessGapSection from "../components/NeedAccessGapSection"
import HealthNeedIndexSection from "../components/HealthNeedIndexSection"
import MarketDynamicsSection from "../components/MarketDynamicsSection"
import CountyCancerSection from "../components/CountyCancerSection"
import NationalBenchmarksCard from "../components/NationalBenchmarksCard"
import dashboardData from "../data/snapshot/dashboard-data.json"
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"

const COLORS = [
  "#047857",
  "#10b981",
  "#34d399",
  "#6ee7b7",
  "#94a3b8",
  "#0f766e",
]

const formatNumber = (value) => Number(value || 0).toLocaleString()

const getMaxValue = (items, key) => {
  const values = items.map((item) => Number(item[key])).filter(Number.isFinite)
  return Math.max(...values, 1)
}

// Aggregates come from the static snapshot (backend/build_snapshot.py), so the
// page renders immediately without waiting for the Render backend to wake up.
const {
  summary,
  ownership,
  facility_types: facilityTypes,
  counties,
  services,
  service_gap_scores: serviceGapScores,
  national_benchmarks: nationalBenchmarks = null,
} = dashboardData

const totalOwnershipCount = ownership.reduce(
  (sum, item) => sum + Number(item.count || 0),
  0
)

function Dashboard() {
  const [openSupportingPanels, setOpenSupportingPanels] = useState({})

  const [search, setSearch] = useState("")
  const [selectedCounty, setSelectedCounty] = useState("")
  const [selectedOwnership, setSelectedOwnership] = useState("")
  const [selectedFacilityType, setSelectedFacilityType] = useState("")

  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)

  const [facilityRetry, setFacilityRetry] = useState(0)
  const [facilityFinderVisible, setFacilityFinderVisible] = useState(false)
  const facilityFinderRef = useRef(null)

  const toggleSupportingPanel = (panelId) => {
    setOpenSupportingPanels((prev) => ({
      ...prev,
      [panelId]: !prev[panelId],
    }))
  }

  // Identifies the Facility Finder request the screen currently needs.
  // A stored response only counts when its key matches, so "loading" is
  // derived instead of set inside the effect.
  const facilityRequestKey = JSON.stringify([
    search,
    selectedCounty,
    selectedOwnership,
    selectedFacilityType,
    page,
    pageSize,
    facilityRetry,
  ])
  const [facilityResponse, setFacilityResponse] = useState({
    key: null,
    results: [],
    total: 0,
    failed: false,
  })
  const facilityLoading = facilityResponse.key !== facilityRequestKey
  const facilityError = !facilityLoading && facilityResponse.failed
  const facilities = facilityResponse.results
  const facilityTotal = facilityResponse.total

  // Wake the backend once the page has loaded, so it is usually ready by the
  // time a visitor scrolls to the Facility Finder. Failure is harmless.
  useEffect(() => wakeBackend(`${API_BASE}/health`), [])

  useEffect(() => {
    const node = facilityFinderRef.current
    if (!node || facilityFinderVisible) {
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFacilityFinderVisible(true)
          observer.disconnect()
        }
      },
      {
        rootMargin: "250px",
        threshold: 0.01,
      }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [facilityFinderVisible])

  useEffect(() => {
    if (!facilityFinderVisible) {
      return undefined
    }

    // Set when filters change before this request returns, so a slow,
    // out-of-date response can't overwrite newer results.
    let ignore = false

    const params = {
      page,
      page_size: pageSize,
    }

    if (search) params.search = search
    if (selectedCounty) params.county = selectedCounty
    if (selectedOwnership) params.ownership = selectedOwnership
    if (selectedFacilityType) params.facility_type = selectedFacilityType

    axios
      .get(`${API_BASE}/facilities`, { params })
      .then((response) => {
        if (ignore) return
        setFacilityResponse({
          key: facilityRequestKey,
          results: response.data.results,
          total: response.data.total,
          failed: false,
        })
      })
      .catch(() => {
        if (ignore) return
        setFacilityResponse({
          key: facilityRequestKey,
          results: [],
          total: 0,
          failed: true,
        })
      })

    return () => {
      ignore = true
    }
  }, [
    facilityRequestKey,
    facilityFinderVisible,
    search,
    selectedCounty,
    selectedOwnership,
    selectedFacilityType,
    page,
    pageSize,
  ])

  const topCounties = counties.slice(0, 10)
  const bottomCounties = counties.slice(-5).reverse()
  const lowestServiceCoverage = serviceGapScores.slice(0, 10)
  const lowestCoverageLeader = lowestServiceCoverage[0]

  const nationalServices = services.reduce(
    (totals, county) => {
      totals.fp += county.fp
      totals.ipd += county.ipd
      totals.hbc += county.hbc
      totals.c_imci += county.c_imci
      totals.art += county.art
      return totals
    },
    { fp: 0, ipd: 0, hbc: 0, c_imci: 0, art: 0 }
  )

  const serviceChartData = [
    { service: "Family Planning", count: nationalServices.fp },
    { service: "Inpatient Care", count: nationalServices.ipd },
    { service: "Home-Based Care", count: nationalServices.hbc },
    { service: "C-IMCI", count: nationalServices.c_imci },
    { service: "ART", count: nationalServices.art },
  ]

  const lowestArtCoverage = [...services]
    .map((county) => ({
      county: county.county,
      total: county.total,
      art: county.art,
      coverage: county.total > 0 ? (county.art / county.total) * 100 : 0,
    }))
    .sort((a, b) => a.coverage - b.coverage)
    .slice(0, 5)

  // Only the Facility Finder needs the live API. If the backend is asleep,
  // this section explains the wait and the rest of the page is unaffected.
  const facilityStatus = facilityError ? (
    <>
      Facility search is still starting up. This can take up to a minute after
      a quiet spell.{" "}
      <button
        type="button"
        onClick={() => setFacilityRetry((count) => count + 1)}
        className="font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
      >
        Try again
      </button>
    </>
  ) : (
    "Loading facilities. The first search after a quiet spell can take up to a minute while the search service starts."
  )

  const totalPages = Math.ceil(facilityTotal / pageSize)
  const startResult = facilityTotal === 0 ? 0 : (page - 1) * pageSize + 1
  const endResult = Math.min(page * pageSize, facilityTotal)

  const handleExportFacilities = () => {
    const params = new URLSearchParams()

    if (search) params.append("search", search)
    if (selectedCounty) params.append("county", selectedCounty)
    if (selectedOwnership) params.append("ownership", selectedOwnership)
    if (selectedFacilityType) {
      params.append("facility_type", selectedFacilityType)
    }

    const url = `${API_BASE}/facilities/export?${params.toString()}`
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const supportingLenses = [
    {
      id: "cancer-data",
      title: "Cancer Cases & Treatment Centres by County",
      subtitle:
        "Reported breast cancer cases (2020 to 2023) across all 47 counties and which counties have a government cancer treatment centre (13 of 47 counties).",
      render: () => <CountyCancerSection embedded />,
    },
    {
      id: "access-density",
      title: "Clinics per Person (Population-Adjusted Access)",
      subtitle:
        "How many clinics exist for every 100,000 people, showing where clinics are scarcest (fewest in Mandera).",
      render: () => <AccessDensitySection embedded />,
    },
    {
      id: "need-access-gap",
      title: "Where Health Need Outstrips Clinics (Need vs. Access Gap)",
      subtitle:
        "Compares how much health help residents need against how many clinics exist nearby (biggest gap in Mandera).",
      render: () => <NeedAccessGapSection embedded />,
    },
    {
      id: "health-need",
      title: "Maternal, Child & Reproductive Health Needs",
      subtitle:
        "Tracks teen pregnancy, maternity care, family planning, and child vaccinations from KDHS 2022 (highest need in Mandera).",
      render: () => <HealthNeedIndexSection embedded />,
    },
    {
      id: "service-coverage",
      title: "Services Missing Inside Clinics (FP, Inpatient, HIV/ART)",
      subtitle: `Checks what share of existing clinics offer family planning, inpatient care, home care, child care, and HIV care (lowest in ${
        lowestCoverageLeader?.county || "Kirinyaga"
      } at ${Number(lowestCoverageLeader?.coverage_score || 0).toFixed(1)}%).`,
      render: () => (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
            <h4 className={HEADING_STYLES.h4}>
              Counties Where Clinics Offer the Fewest Key Services
            </h4>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Average share of clinics offering Family Planning, Inpatient Care,
              Home-Based Care, Child Care (C-IMCI), and HIV Care (ART).
            </p>

            <MobileBarList
              items={lowestServiceCoverage}
              labelKey="county"
              valueKey="coverage_score"
              formatter={(value) => `${Number(value || 0).toFixed(1)}%`}
            />

            <div className="mt-5 hidden h-80 md:block">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lowestServiceCoverage}
                  layout="vertical"
                  margin={{ top: 5, right: 25, left: 35, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis dataKey="county" type="category" width={120} />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value || 0).toFixed(1)}%`,
                      "Coverage score",
                    ]}
                  />
                  <Bar dataKey="coverage_score" fill="#047857" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
              <h4 className={HEADING_STYLES.h4}>
                Key Health Services Nationwide
              </h4>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Total clinics across Kenya offering each tracked service.
              </p>

              <MobileBarList
                items={serviceChartData}
                labelKey="service"
                valueKey="count"
                formatter={formatNumber}
              />

              <div className="mt-5 hidden h-72 md:block">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={serviceChartData}
                    layout="vertical"
                    margin={{ top: 5, right: 25, left: 85, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="service" type="category" width={130} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#047857" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
              <h4 className={HEADING_STYLES.h4}>
                Lowest HIV Care (ART) Share Across Clinics
              </h4>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Counties with the smallest share of clinics offering HIV
                treatment (ART).
              </p>

              <div className="mt-4 space-y-2.5">
                {lowestArtCoverage.map((county) => (
                  <div
                    key={county.county}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {county.county}
                      </p>
                      <p className="text-sm font-bold tabular-nums text-health-700">
                        {county.coverage.toFixed(1)}%
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {county.art} ART clinics out of {county.total} total
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "market-dynamics",
      title: "Who Runs the Clinics (Government, Private & Mission Mix)",
      subtitle:
        "Shows which counties rely mostly on government clinics versus private or faith-based/NGO clinics.",
      render: () => <MarketDynamicsSection embedded />,
    },
    {
      id: "facility-volume",
      title: "Total Clinics Counted by County",
      subtitle:
        "Raw number of recorded clinics in each county without adjusting for population (most in Nairobi, fewest in Lamu).",
      render: () => (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
            <h4 className={HEADING_STYLES.h4}>
              Counties with the Most Recorded Clinics
            </h4>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Highest raw count of recorded health facilities.
            </p>

            <MobileBarList
              items={topCounties}
              labelKey="county"
              valueKey="total"
              formatter={formatNumber}
            />

            <div className="mt-5 hidden h-80 md:block">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topCounties}
                  layout="vertical"
                  margin={{ top: 5, right: 25, left: 35, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="county" type="category" width={110} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#059669" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
            <h4 className={HEADING_STYLES.h4}>
              Counties with the Fewest Recorded Clinics
            </h4>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Lowest raw count of recorded health facilities.
            </p>

            <div className="mt-4 space-y-2.5">
              {bottomCounties.map((county) => (
                <div
                  key={county.county}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {county.county}
                    </p>
                    <p className="text-xs text-slate-500">{county.province}</p>
                  </div>
                  <p className="text-base font-bold tabular-nums text-health-700">
                    {formatNumber(county.total)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
    },
  ]

  const handleSelectCountyFacilities = (countyName) => {
    setSearch("")
    setSelectedCounty(countyName)
    setSelectedOwnership("")
    setSelectedFacilityType("")
    setPage(1)
    setFacilityFinderVisible(true)

    requestAnimationFrame(() => {
      facilityFinderRef.current?.scrollIntoView({ behavior: "smooth" })
    })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 sm:py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className={HEADING_STYLES.h1}>
              Kenya Health Facilities Dashboard
            </h1>
            <p className="mt-0.5 text-sm leading-5 text-slate-600">
              See which Kenyan counties need more clinics and health services
              first, and why.
            </p>
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            <Link
              to="/map"
              className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100/80 sm:min-h-9 sm:px-3.5 sm:text-sm"
            >
              County Map
            </Link>

            <Link
              to="/county-explorer"
              className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-100/80 sm:min-h-9 sm:px-3.5 sm:text-sm"
            >
              County Explorer
            </Link>

            <a
              href="#facility-finder"
              onClick={() => setFacilityFinderVisible(true)}
              className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:min-h-9 sm:px-3.5 sm:text-sm"
            >
              Find a Clinic
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-3 sm:space-y-6 sm:px-6 sm:py-5">
        {summary && (
          <>
            <PriorityIndexSection
              onSelectCountyFacilities={handleSelectCountyFacilities}
            />

            <section
              aria-labelledby="supporting-indices-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div>
                <h2
                  id="supporting-indices-heading"
                  className={HEADING_STYLES.h2}
                >
                  Explore Specific Health Gaps
                </h2>
                <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-600">
                  Open any topic below to dig deeper. Different counties appear
                  first because each topic checks a different problem, such as
                  cancer care, clinic shortages, maternal health, or missing
                  services.
                </p>
              </div>

              <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
                {supportingLenses.map((lens) => {
                  const isOpen = Boolean(openSupportingPanels[lens.id])
                  const panelId = `supporting-panel-${lens.id}`
                  const buttonId = `supporting-trigger-${lens.id}`

                  return (
                    <div key={lens.id} className="bg-white">
                      <h3 className={HEADING_STYLES.h3}>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleSupportingPanel(lens.id)}
                          className="flex w-full items-start justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                        >
                          <span className="min-w-0">
                            <span className="block text-base font-semibold leading-snug text-slate-900">
                              {lens.title}
                            </span>
                            <span className="mt-0.5 block text-sm font-normal leading-5 text-slate-600">
                              {lens.subtitle}
                            </span>
                          </span>

                          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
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
                          className="border-t border-slate-100 bg-white px-4 py-4 sm:px-5"
                        >
                          {lens.render()}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </section>

            <section
              aria-labelledby="national-context-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div>
                <h2
                  id="national-context-heading"
                  className={HEADING_STYLES.h2}
                >
                  Kenya at a Glance
                </h2>
                <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-600">
                  Total clinics and hospitals recorded across Kenya, who owns
                  them, and how bed numbers compare with 2026 national surveys.
                </p>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  title="Total Health Facilities"
                  value={summary.total_facilities}
                  description="Dispensaries, clinics, health centres & hospitals"
                />

                <MetricCard
                  title="Counties Covered"
                  value={summary.counties_covered}
                  description="All 47 counties in Kenya"
                />
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <h3 className={HEADING_STYLES.h3}>
                  Who Owns Kenya&apos;s Health Facilities
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Share of recorded facilities run by government, private
                  owners, faith-based groups, NGOs, communities, and
                  universities.
                </p>

                <MobileBarList
                  items={ownership}
                  labelKey="category"
                  valueKey="count"
                  formatter={formatNumber}
                />

                <div className="mt-4 hidden items-center gap-6 md:grid md:grid-cols-2">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={ownership}
                          dataKey="count"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={92}
                        >
                          {ownership.map((entry, index) => (
                            <Cell
                              key={entry.category}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatNumber(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2">
                    {ownership.map((item, index) => {
                      const share =
                        totalOwnershipCount > 0
                          ? ((Number(item.count || 0) / totalOwnershipCount) *
                              100
                            ).toFixed(1)
                          : "0.0"

                      return (
                        <div
                          key={item.category}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-700">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{
                                backgroundColor: COLORS[index % COLORS.length],
                              }}
                              aria-hidden="true"
                            />
                            {item.category}
                          </span>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatNumber(item.count)}{" "}
                            <span className="text-xs font-normal text-slate-500">
                              ({share}%)
                            </span>
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <NationalBenchmarksCard benchmarks={nationalBenchmarks} />
              </div>
            </section>

            <section
              id="facility-finder"
              ref={facilityFinderRef}
              aria-labelledby="facility-finder-heading"
              className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <h2 id="facility-finder-heading" className={HEADING_STYLES.h2}>
                Find a Clinic or Hospital
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Search by name, county, owner (government, private,
                faith-based), or facility type (dispensary, health centre,
                hospital).
              </p>

              <div className="mt-4 grid gap-3 md:grid-cols-4">
                <div>
                  <label htmlFor="facility-search" className="sr-only">
                    Search facility name
                  </label>
                  <input
                    id="facility-search"
                    type="text"
                    value={search}
                    onChange={(event) => {
                      setFacilityFinderVisible(true)
                      setSearch(event.target.value)
                      setPage(1)
                    }}
                    placeholder="Search facility name..."
                    className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 md:text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="county-filter" className="sr-only">
                    Filter by county
                  </label>
                  <select
                    id="county-filter"
                    aria-label="Filter by county"
                    value={selectedCounty}
                    onChange={(event) => {
                      setFacilityFinderVisible(true)
                      setSelectedCounty(event.target.value)
                      setPage(1)
                    }}
                    className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 md:text-sm"
                  >
                    <option value="">All counties</option>
                    {counties.map((county) => (
                      <option key={county.county} value={county.county}>
                        {county.county}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ownership-filter" className="sr-only">
                    Filter by ownership
                  </label>
                  <select
                    id="ownership-filter"
                    aria-label="Filter by ownership"
                    value={selectedOwnership}
                    onChange={(event) => {
                      setFacilityFinderVisible(true)
                      setSelectedOwnership(event.target.value)
                      setPage(1)
                    }}
                    className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 md:text-sm"
                  >
                    <option value="">All ownership</option>
                    {ownership.map((item) => (
                      <option key={item.category} value={item.category}>
                        {item.category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="facility-category-filter" className="sr-only">
                    Filter by facility category
                  </label>
                  <select
                    id="facility-category-filter"
                    aria-label="Filter by facility category"
                    value={selectedFacilityType}
                    onChange={(event) => {
                      setFacilityFinderVisible(true)
                      setSelectedFacilityType(event.target.value)
                      setPage(1)
                    }}
                    className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 md:text-sm"
                  >
                    <option value="">All facility categories</option>
                    {facilityTypes.map((item) => (
                      <option key={item.category} value={item.category}>
                        {item.category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <p className="text-sm leading-6 text-slate-500">
                  Showing {startResult.toLocaleString()}-
                  {endResult.toLocaleString()} of{" "}
                  {facilityTotal.toLocaleString()} matching facilities.
                </p>

                <div className="grid grid-cols-2 gap-3 sm:flex">
                  <button
                    type="button"
                    onClick={handleExportFacilities}
                    className="min-h-10 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    Export CSV
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSearch("")
                      setSelectedCounty("")
                      setSelectedOwnership("")
                      setSelectedFacilityType("")
                      setPage(1)
                    }}
                    className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Clear filters
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-3 md:hidden">
                {facilityLoading || facilityError ? (
                  <div className="rounded-xl border bg-slate-50 p-5 text-center text-sm text-slate-500">
                    {facilityStatus}
                  </div>
                ) : facilities.length > 0 ? (
                  facilities.map((facility) => (
                    <FacilityCard
                      key={facility.facility_code}
                      facility={facility}
                    />
                  ))
                ) : (
                  <div className="rounded-xl border bg-slate-50 p-5 text-center text-sm text-slate-500">
                    No facilities found for the selected filters.
                  </div>
                )}
              </div>

              <div className="mt-5 hidden overflow-x-auto md:block">
                <table className="min-w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-slate-600">
                      <th className="px-4 py-3">Facility Name</th>
                      <th className="px-4 py-3">County</th>
                      <th className="px-4 py-3">District</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Ownership</th>
                      <th className="px-4 py-3">Beds</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {facilityLoading || facilityError ? (
                      <tr>
                        <td
                          colSpan="7"
                          className="px-4 py-6 text-center text-slate-500"
                        >
                          {facilityStatus}
                        </td>
                      </tr>
                    ) : facilities.length > 0 ? (
                      facilities.map((facility) => (
                        <tr
                          key={facility.facility_code}
                          className="border-b hover:bg-slate-50"
                        >
                          <td className="px-4 py-3 font-medium text-slate-800">
                            {facility.facility_name}
                          </td>
                          <td className="px-4 py-3">{facility.county}</td>
                          <td className="px-4 py-3">{facility.district}</td>
                          <td className="px-4 py-3">
                            {facility.facility_category}
                          </td>
                          <td className="px-4 py-3">
                            {facility.ownership_category}
                          </td>
                          <td className="px-4 py-3">{facility.beds}</td>
                          <td className="px-4 py-3">
                            {facility.operational_status}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="7"
                          className="px-4 py-6 text-center text-slate-500"
                        >
                          No facilities found for the selected filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-col items-center justify-between gap-4 border-t pt-4 sm:flex-row">
                <p className="text-sm text-slate-500">
                  Page {page} of {totalPages || 1}
                </p>

                <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((currentPage) => Math.max(currentPage - 1, 1))
                    }
                    disabled={page === 1}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((currentPage) =>
                        Math.min(currentPage + 1, totalPages || 1)
                      )
                    }
                    disabled={page >= totalPages}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

function MetricCard({ title, value, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
        {title}
      </p>
      <p className="mt-1.5 text-2xl font-bold tabular-nums text-health-700">
        {Number(value).toLocaleString()}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">{description}</p>
    </div>
  )
}

function MobileBarList({ items, labelKey, valueKey, formatter }) {
  const max = getMaxValue(items, valueKey)

  return (
    <div className="mt-4 space-y-2.5 md:hidden">
      {items.map((item) => {
        const value = Number(item[valueKey]) || 0
        const width = value > 0 ? `${Math.max((value / max) * 100, 8)}%` : "0%"

        return (
          <div
            key={item[labelKey]}
            className="rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-semibold text-slate-800">
                {item[labelKey]}
              </p>
              <p className="shrink-0 text-sm font-bold tabular-nums text-health-700">
                {formatter(value)}
              </p>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-700"
                style={{ width }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function FacilityCard({ facility }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold leading-6 text-slate-900">
        {facility.facility_name}
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            County
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.county}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            District
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.district}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Category
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.facility_category}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ownership
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.ownership_category}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Beds
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">{facility.beds}</dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Status
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.operational_status}
          </dd>
        </div>
      </dl>
    </article>
  )
}

export default Dashboard