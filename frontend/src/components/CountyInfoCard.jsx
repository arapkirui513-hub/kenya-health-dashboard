import { Link } from "react-router-dom"
import {
  formatRoundedHundred,
  getTierDisplayLabel,
} from "../utils/countyMetrics"

export default function CountyInfoCard({
  county,
  recordedCounty,
  density,
  service,
  priority,
  rank,
  cancer,
  onClose,
}) {
  if (!county) return null

  const operationalFacilities = Number(
    county.operational_facilities ?? density?.operational_facilities ?? 0
  )
  const recordedTotal = Number(recordedCounty?.total ?? operationalFacilities)
  const population = Number(density?.population_2019 || 0)
  const per100k = Number(density?.facilities_per_100k_population || 0)
  const serviceCoverage =
    service?.coverage_score !== undefined
      ? Number(service.coverage_score)
      : null
  const peoplePerFacility =
    operationalFacilities > 0 && population > 0
      ? Math.round(population / operationalFacilities)
      : 0

  const ownershipRows = [
    ["Government (Public)", county.public],
    ["Private", county.private],
    ["Faith-Based", county.faith_based],
    ["NGO", county.ngo],
    ["Community", county.community],
    ["Academic", county.academic],
  ]

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-950">
            {county.county} County
          </h3>
          <p className="text-sm text-slate-600">
            {rank ? `Need Rank #${rank} of 47` : `${county.province} region`}
            {priority
              ? ` · ${getTierDisplayLabel(priority.priority_level)} (${Number(
                  priority.priority_score
                ).toFixed(1)} / 100)`
              : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-sm font-semibold text-slate-700 transition hover:bg-stone-100"
          aria-label={`Close ${county.county} details`}
        >
          ×
        </button>
      </div>

      <div className="mb-4 rounded-xl bg-emerald-50/70 p-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
          Operational access (listed as operational)
        </p>
        <p className="mt-1 text-2xl font-black tabular-nums text-emerald-900">
          {per100k.toFixed(1)}{" "}
          <span className="text-sm font-semibold text-emerald-800">
            facilities per 100,000 people
          </span>
        </p>
        {peoplePerFacility > 0 ? (
          <p className="mt-1 text-sm text-slate-700">
            About{" "}
            <strong className="font-semibold text-slate-950">
              1 operational facility per{" "}
              {formatRoundedHundred(peoplePerFacility)} people
            </strong>{" "}
            ({operationalFacilities.toLocaleString()} operational of{" "}
            {recordedTotal.toLocaleString()} recorded rows for{" "}
            {population.toLocaleString()} residents).
          </p>
        ) : null}
        {serviceCoverage !== null ? (
          <p className="mt-1 text-xs font-medium text-emerald-900">
            Operational core service coverage: {serviceCoverage.toFixed(1)}%
          </p>
        ) : null}
      </div>

      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
        Operational ownership breakdown
      </p>
      <div className="grid gap-1.5 text-sm">
        {ownershipRows.map(([label, count]) => (
          <div
            key={label}
            className="flex justify-between gap-4 rounded-lg bg-stone-50 px-3 py-2"
          >
            <span className="text-slate-700">{label}</span>
            <span className="font-semibold tabular-nums text-slate-900">
              {Number(count ?? 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>

      {cancer ? (
        <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm">
          <p className="font-semibold text-slate-900">
            Cancer Registry &amp; Care (NCI-Kenya)
          </p>
          <div className="mt-2 space-y-1.5 text-xs leading-5 text-slate-700">
            <div className="flex justify-between gap-3">
              <span>Notified breast cancer cases (residents, 2020 to 2023)</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {Number(
                  cancer.breast_cancer_resident_cases_2020_2023 || 0
                ).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Diagnosed at local hospitals</span>
              <span className="font-semibold tabular-nums text-slate-900">
                {Number(
                  cancer.breast_cancer_diagnosed_in_county_2020_2023 || 0
                ).toLocaleString()}
              </span>
            </div>
            <div className="pt-1">
              <span className="text-slate-600">Public cancer centre: </span>
              <span className="font-semibold text-slate-900">
                {cancer.has_public_cancer_centre
                  ? cancer.public_cancer_centres.join(", ")
                  : "None listed locally"}
              </span>
            </div>
            <p className="pt-1 text-xs leading-5 text-slate-600">
              Low counts may reflect limited local diagnosis and reporting, not
              absence of cancer.
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <Link
          to={`/county-explorer?county=${encodeURIComponent(county.county)}`}
          className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
        >
          Compare {county.county} in Explorer
        </Link>
      </div>
    </div>
  )
}
