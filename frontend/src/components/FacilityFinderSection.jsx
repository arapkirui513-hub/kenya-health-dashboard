import { useEffect, useState } from "react"
import axios from "axios"
import { API_BASE } from "../config/api"
import { HEADING_STYLES } from "../config/typography"
import {
  getPaginationScopeKey,
  nextFacilityPageState,
  resolveFacilityPage,
} from "../utils/facilityFinderState"

const SORT_OPTIONS = [
  { value: "", label: "Default order" },
  { value: "facility_name:asc", label: "Facility name (A to Z)" },
  { value: "facility_name:desc", label: "Facility name (Z to A)" },
  { value: "county:asc", label: "County (A to Z)" },
  { value: "county:desc", label: "County (Z to A)" },
  { value: "beds:desc", label: "Beds (most first)" },
  { value: "beds:asc", label: "Beds (fewest first)" },
]

function SortableHeader({ label, columnKey, sortBy, sortDir, onToggleSort }) {
  const isActive = sortBy === columnKey
  const ariaSort = isActive
    ? sortDir === "desc"
      ? "descending"
      : "ascending"
    : "none"

  return (
    <th className="px-4 py-3" aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => onToggleSort(columnKey)}
        className="inline-flex items-center gap-1.5 font-semibold text-slate-700 transition hover:text-slate-950"
      >
        <span>{label}</span>
        <span
          aria-hidden="true"
          className={`text-xs ${isActive ? "text-emerald-800" : "text-slate-400"}`}
        >
          {isActive ? (sortDir === "desc" ? "↓" : "↑") : "↕"}
        </span>
      </button>
    </th>
  )
}

function FacilityCard({ facility }) {
  return (
    <article className="rounded-xl border border-stone-200 bg-stone-50 p-4">
      <p className="text-sm font-bold leading-6 text-slate-900">
        {facility.facility_name}
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            County
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.county}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            District
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.district}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Category
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.facility_category}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Ownership
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">
            {facility.ownership_category}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Beds
          </dt>
          <dd className="mt-0.5 font-medium text-slate-800">{facility.beds}</dd>
        </div>

        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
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

function LoadingSkeletonRows() {
  return (
    <>
      {[0, 1, 2, 3].map((idx) => (
        <tr key={idx} className="border-b border-stone-100">
          <td colSpan={7} className="px-4 py-3.5">
            <div className="h-4 w-full animate-pulse rounded bg-stone-100" />
          </td>
        </tr>
      ))}
    </>
  )
}

export default function FacilityFinderSection({
  sectionRef,
  counties,
  ownership,
  facilityTypes,
  visible,
  onMakeVisible,
  selectedCounty,
  selectionResetKey = 0,
  onCountyChange,
}) {
  const [search, setSearch] = useState("")
  const [selectedOwnership, setSelectedOwnership] = useState("")
  const [selectedFacilityType, setSelectedFacilityType] = useState("")
  const [sortBy, setSortBy] = useState("")
  const [sortDir, setSortDir] = useState("asc")
  const paginationScopeKey = getPaginationScopeKey(
    selectedCounty,
    selectionResetKey
  )
  const [pageState, setPageState] = useState(() => ({
    scopeKey: paginationScopeKey,
    page: 1,
  }))
  const page = resolveFacilityPage(pageState, paginationScopeKey)
  const setPage = (next) => {
    setPageState((prev) => nextFacilityPageState(prev, paginationScopeKey, next))
  }
  const [pageSize] = useState(10)
  const [facilityRetry, setFacilityRetry] = useState(0)

  const facilityRequestKey = JSON.stringify([
    search,
    selectedCounty,
    selectedOwnership,
    selectedFacilityType,
    sortBy,
    sortDir,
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

  const hasLoadedOnce = facilityResponse.key !== null
  const isWaitingForResults =
    !visible || facilityResponse.key !== facilityRequestKey
  const facilityError = !isWaitingForResults && facilityResponse.failed
  const facilities = facilityResponse.results
  const facilityTotal = facilityResponse.total

  useEffect(() => {
    const node = sectionRef?.current
    if (!node || visible) {
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          onMakeVisible()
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
  }, [sectionRef, visible, onMakeVisible])

  useEffect(() => {
    if (!visible) {
      return undefined
    }

    let ignore = false

    const params = {
      page,
      page_size: pageSize,
    }

    if (search) params.search = search
    if (selectedCounty) params.county = selectedCounty
    if (selectedOwnership) params.ownership = selectedOwnership
    if (selectedFacilityType) params.facility_type = selectedFacilityType
    if (sortBy) {
      params.sort_by = sortBy
      params.sort_dir = sortDir
    }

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
    visible,
    search,
    selectedCounty,
    selectedOwnership,
    selectedFacilityType,
    sortBy,
    sortDir,
    page,
    pageSize,
  ])

  const handleToggleSort = (columnKey) => {
    onMakeVisible()
    if (sortBy === columnKey) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))
    } else {
      setSortBy(columnKey)
      setSortDir(columnKey === "beds" ? "desc" : "asc")
    }
    setPage(1)
  }

  const handleSortSelectChange = (value) => {
    onMakeVisible()
    if (!value) {
      setSortBy("")
      setSortDir("asc")
    } else {
      const [col, dir] = value.split(":")
      setSortBy(col)
      setSortDir(dir || "asc")
    }
    setPage(1)
  }

  const totalPages = Math.ceil(facilityTotal / pageSize)
  const startResult = facilityTotal === 0 ? 0 : (page - 1) * pageSize + 1
  const endResult = Math.min(page * pageSize, facilityTotal)

  const controlsDisabled = isWaitingForResults || facilityError
  const exportDisabled = controlsDisabled || facilityTotal === 0

  const handleExportFacilities = () => {
    if (exportDisabled) return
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

  const facilityStatus = facilityError ? (
    <>
      Facility search is still starting up. This can take up to a minute after a
      quiet spell.{" "}
      <button
        type="button"
        onClick={() => setFacilityRetry((count) => count + 1)}
        className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
      >
        Try again
      </button>
    </>
  ) : (
    "Loading health facilities. The first search after a quiet spell can take up to a minute while the search service starts."
  )

  return (
    <section
      id="facility-finder"
      ref={sectionRef}
      aria-labelledby="facility-finder-heading"
      className="scroll-mt-6 border-t border-stone-200/90 pt-6"
    >
      <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
        <h2 id="facility-finder-heading" className={HEADING_STYLES.h2}>
          Find a Health Facility
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Search across all 10,483 recorded dispensaries, clinics, health
          centres, and hospitals by facility name, county, owner, or category,
          and sort results by name, county, or beds.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
          <div className="col-span-2 md:col-span-1">
            <label
              htmlFor="facility-search"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Facility name
            </label>
            <input
              id="facility-search"
              type="text"
              aria-label="Search facility name"
              value={search}
              onChange={(event) => {
                onMakeVisible()
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Search facility name..."
              className="min-h-11 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-600 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="county-filter"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              County
            </label>
            <select
              id="county-filter"
              aria-label="Filter by county"
              value={selectedCounty}
              onChange={(event) => {
                onMakeVisible()
                onCountyChange(event.target.value)
                setPage(1)
              }}
              className="min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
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
            <label
              htmlFor="ownership-filter"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Ownership
            </label>
            <select
              id="ownership-filter"
              aria-label="Filter by ownership"
              value={selectedOwnership}
              onChange={(event) => {
                onMakeVisible()
                setSelectedOwnership(event.target.value)
                setPage(1)
              }}
              className="min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">All ownership</option>
              {ownership.map((item) => (
                <option key={item.category} value={item.category}>
                  {item.category}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 md:col-span-1">
            <label
              htmlFor="facility-category-filter"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Facility category
            </label>
            <select
              id="facility-category-filter"
              aria-label="Filter by facility category"
              value={selectedFacilityType}
              onChange={(event) => {
                onMakeVisible()
                setSelectedFacilityType(event.target.value)
                setPage(1)
              }}
              className="min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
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
          <p className="text-sm leading-6 text-slate-600" aria-live="polite">
            {isWaitingForResults ? (
              <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                <span
                  className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-600"
                  aria-hidden="true"
                />
                {hasLoadedOnce
                  ? "Updating facility results..."
                  : "Connecting to facility directory..."}
              </span>
            ) : facilityError ? (
              "Search service is waking up. Results will load as soon as it responds."
            ) : (
              `Showing ${startResult.toLocaleString()}-${endResult.toLocaleString()} of ${facilityTotal.toLocaleString()} matching facilities.`
            )}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="facility-sort-select"
              className="text-xs font-semibold text-slate-700"
            >
              Sort by
            </label>
            <select
              id="facility-sort-select"
              aria-label="Sort facilities"
              value={sortBy ? `${sortBy}:${sortDir}` : ""}
              onChange={(event) => handleSortSelectChange(event.target.value)}
              className="min-h-10 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 sm:text-sm"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value || "default"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportFacilities}
              disabled={exportDisabled}
              className="min-h-10 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch("")
                onCountyChange("")
                setSelectedOwnership("")
                setSelectedFacilityType("")
                setSortBy("")
                setSortDir("asc")
                setPage(1)
              }}
              className="min-h-10 rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-stone-50"
            >
              Clear filters
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-3 md:hidden">
          {isWaitingForResults || facilityError ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 text-center text-sm text-slate-600">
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
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 text-center text-sm text-slate-600">
              No health facilities found for the selected filters.
            </div>
          )}
        </div>

        <div className="mt-5 hidden overflow-x-auto md:block">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-left text-slate-700">
                <SortableHeader
                  label="Facility Name"
                  columnKey="facility_name"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onToggleSort={handleToggleSort}
                />
                <SortableHeader
                  label="County"
                  columnKey="county"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onToggleSort={handleToggleSort}
                />
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Ownership</th>
                <SortableHeader
                  label="Beds"
                  columnKey="beds"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onToggleSort={handleToggleSort}
                />
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>

            <tbody>
              {isWaitingForResults ? (
                <>
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-4 text-center text-sm text-slate-600"
                    >
                      {facilityStatus}
                    </td>
                  </tr>
                  <LoadingSkeletonRows />
                </>
              ) : facilityError ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-6 text-center text-sm text-slate-600"
                  >
                    {facilityStatus}
                  </td>
                </tr>
              ) : facilities.length > 0 ? (
                facilities.map((facility) => (
                  <tr
                    key={facility.facility_code}
                    className="border-b border-stone-100 hover:bg-stone-50"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {facility.facility_name}
                    </td>
                    <td className="px-4 py-3">{facility.county}</td>
                    <td className="px-4 py-3">{facility.district}</td>
                    <td className="px-4 py-3">{facility.facility_category}</td>
                    <td className="px-4 py-3">{facility.ownership_category}</td>
                    <td className="px-4 py-3 tabular-nums">{facility.beds}</td>
                    <td className="px-4 py-3">{facility.operational_status}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-6 text-center text-sm text-slate-600"
                  >
                    No health facilities found for the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-4 border-t border-stone-200 pt-4 sm:flex-row">
          <p className="text-sm text-slate-600">
            {isWaitingForResults
              ? "Waiting for facility directory..."
              : facilityError
                ? "Pagination unavailable until search service responds"
                : facilityTotal === 0
                  ? "No pages to display"
                  : `Page ${page} of ${totalPages}`}
          </p>

          <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
            <button
              type="button"
              onClick={() =>
                setPage((currentPage) => Math.max(currentPage - 1, 1))
              }
              disabled={controlsDisabled || page <= 1 || facilityTotal === 0}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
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
              disabled={
                controlsDisabled || page >= totalPages || facilityTotal === 0
              }
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
