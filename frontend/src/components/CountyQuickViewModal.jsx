import { useEffect, useMemo } from "react"
import { Link } from "react-router-dom"
import { HEADING_STYLES } from "../config/typography"
import dashboardData from "../data/snapshot/dashboard-data.json"
import accessDensity from "../data/snapshot/access-density.json"
import healthNeedIndex from "../data/snapshot/county-health-needs.json"
import countyCancerData from "../data/county-cancer-data.json"

const PLAIN_REASON_LABELS = {
  "Facilities per 100k below critical threshold":
    "Very few clinics for the population",
  "Public facilities per 100k below minimum planning threshold":
    "Too few government clinics",
  "High service risk from low coverage score":
    "Many clinics lack key services",
  "High public-sector dependence": "Relies mostly on government clinics",
}

function normalizeCounty(name = "") {
  return String(name)
    .toLowerCase()
    .replace(/\bcity\b/g, "")
    .replace(/[\u2019']/g, "")
    .replace(/[^a-z0-9]/g, "")
}

function findByCounty(list, countyName) {
  const key = normalizeCounty(countyName)
  return list.find((item) => normalizeCounty(item.county) === key) || null
}

function formatNumber(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return "N/A"
  return Math.round(num).toLocaleString()
}

function formatOneDecimal(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return "N/A"
  return num.toFixed(1)
}

function getTierDisplayLabel(level) {
  if (level === "High") return "Urgent"
  if (level === "Medium") return "Medium"
  return "Lower"
}

function getPriorityBadgeClass(level) {
  if (level === "High") return "border-red-300 bg-red-50 text-red-800"
  if (level === "Medium") return "border-amber-300 bg-amber-50 text-amber-800"
  return "border-emerald-200 bg-emerald-50 text-emerald-800"
}

export default function CountyQuickViewModal({
  county,
  rank,
  totalCounties,
  onClose,
  onViewFacilities,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const details = useMemo(() => {
    if (!county) return null

    const countyRecord = findByCounty(dashboardData.counties, county.county)
    const servicesRecord = findByCounty(dashboardData.services, county.county)
    const serviceGapRecord = findByCounty(
      dashboardData.service_gap_scores,
      county.county
    )
    const accessRecord = findByCounty(accessDensity, county.county)
    const healthNeedRecord = findByCounty(healthNeedIndex, county.county)
    const cancerRecord = findByCounty(countyCancerData.counties, county.county)

    const totalFacilities = Number(
      countyRecord?.total ?? accessRecord?.total_facilities ?? 0
    )
    const publicCount = Number(countyRecord?.public || 0)
    const privateCount = Number(countyRecord?.private || 0)
    const faithNgoCount =
      Number(countyRecord?.faith_based || 0) + Number(countyRecord?.ngo || 0)
    const otherCount = Math.max(
      0,
      totalFacilities - publicCount - privateCount - faithNgoCount
    )

    const pct = (part) =>
      totalFacilities > 0 ? Math.round((part / totalFacilities) * 100) : 0

    const ownershipSegments = [
      {
        label: "Government",
        count: publicCount,
        pct: pct(publicCount),
        colorClass: "bg-emerald-700",
        dotClass: "bg-emerald-700",
      },
      {
        label: "Private",
        count: privateCount,
        pct: pct(privateCount),
        colorClass: "bg-teal-500",
        dotClass: "bg-teal-500",
      },
      {
        label: "Faith-based & NGO",
        count: faithNgoCount,
        pct: pct(faithNgoCount),
        colorClass: "bg-amber-500",
        dotClass: "bg-amber-500",
      },
      ...(otherCount > 0
        ? [
            {
              label: "Community / Academic",
              count: otherCount,
              pct: pct(otherCount),
              colorClass: "bg-slate-400",
              dotClass: "bg-slate-400",
            },
          ]
        : []),
    ]

    const serviceRows = [
      {
        label: "Inpatient Care (beds)",
        count: Number(servicesRecord?.ipd || 0),
        pct: Number(serviceGapRecord?.ipd_coverage || 0),
      },
      {
        label: "Family Planning",
        count: Number(servicesRecord?.fp || 0),
        pct: Number(serviceGapRecord?.fp_coverage || 0),
      },
      {
        label: "Home-Based Care",
        count: Number(servicesRecord?.hbc || 0),
        pct: Number(serviceGapRecord?.hbc_coverage || 0),
      },
      {
        label: "Child Care (C-IMCI)",
        count: Number(servicesRecord?.c_imci || 0),
        pct: Number(serviceGapRecord?.c_imci_coverage || 0),
      },
      {
        label: "HIV Care (ART)",
        count: Number(servicesRecord?.art || 0),
        pct: Number(serviceGapRecord?.art_coverage || 0),
      },
    ]

    const kdhs = healthNeedRecord?.input_metrics || {}
    const population = Number(
      accessRecord?.population_2019 ?? county.input_metrics?.population_2019 ?? 0
    )
    const per100k = Number(
      accessRecord?.facilities_per_100k_population ??
        county.input_metrics?.facilities_per_100k ??
        0
    )

    const reasons = Array.isArray(county.reason_flags)
      ? county.reason_flags.map((flag) => PLAIN_REASON_LABELS[flag] || flag)
      : []

    return {
      filterCountyName: countyRecord?.county || county.county,
      totalFacilities,
      population,
      per100k,
      publicPct: pct(publicCount),
      artCount: Number(servicesRecord?.art || 0),
      ownershipSegments,
      serviceRows,
      reasons,
      kdhs: {
        clinicBirths: kdhs.facility_delivery_pct,
        anc4Plus: kdhs.anc_4plus_visits_pct,
        vaccinated: kdhs.fully_vaccinated_basic_pct,
        teenPregnancy: kdhs.teenage_pregnancy_pct,
      },
      cancer: cancerRecord
        ? {
            residentCases: cancerRecord.breast_cancer_resident_cases_2020_2023,
            per100k: cancerRecord.breast_cancer_resident_cases_per_100k,
            diagnosedInCounty:
              cancerRecord.breast_cancer_diagnosed_in_county_2020_2023,
            centres: cancerRecord.public_cancer_centres || [],
            hasCentre: Boolean(cancerRecord.has_public_cancer_centre),
          }
        : null,
    }
  }, [county])

  if (!county || !details) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 px-3 py-4 sm:items-center sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="county-quick-view-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {`Rank #${rank} of ${totalCounties}`}
                </span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                    county.priority_level
                  )}`}
                >
                  {`${getTierDisplayLabel(county.priority_level)} · ${formatOneDecimal(
                    county.priority_score
                  )} / 100`}
                </span>
              </div>

              <h3
                id="county-quick-view-title"
                className="mt-1.5 text-xl font-bold tracking-tight text-slate-950"
              >
                {`${county.county} County`}
              </h3>

              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                {`${county.county} has `}
                <strong className="font-semibold text-slate-900">
                  {`${formatNumber(details.totalFacilities)} clinics`}
                </strong>
                {` for `}
                <strong className="font-semibold text-slate-900">
                  {`${formatNumber(details.population)} people`}
                </strong>
                {` (${formatOneDecimal(details.per100k)} per 100,000). Government runs `}
                <strong className="font-semibold text-slate-900">
                  {`${details.publicPct}%`}
                </strong>
                {` of clinics, and `}
                <strong className="font-semibold text-slate-900">
                  {`${formatNumber(details.artCount)}`}
                </strong>
                {` offer HIV treatment (ART).`}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${county.county} details`}
              className="shrink-0 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {details.reasons.length > 0 ? (
              details.reasons.map((reason) => (
                <span
                  key={reason}
                  className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-900"
                >
                  {reason}
                </span>
              ))
            ) : (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
                No major shortage flags compared to other counties
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Total clinics
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatNumber(details.totalFacilities)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Population
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatNumber(details.population)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Per 100k people
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatOneDecimal(details.per100k)}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 p-4">
            <p className={HEADING_STYLES.h4}>Who runs the clinics</p>
            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              {details.ownershipSegments.map((seg) =>
                seg.count > 0 ? (
                  <div
                    key={seg.label}
                    className={seg.colorClass}
                    style={{ width: `${Math.max(seg.pct, 2)}%` }}
                    title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
                  />
                ) : null
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-700">
              {details.ownershipSegments.map((seg) => (
                <span key={seg.label} className="inline-flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${seg.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-900">
                    {seg.label}:
                  </span>
                  <span className="tabular-nums">
                    {`${formatNumber(seg.count)} (${seg.pct}%)`}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 p-4">
            <p className={HEADING_STYLES.h4}>
              {`Services available inside ${county.county}'s clinics`}
            </p>
            <div className="mt-3 space-y-2.5">
              {details.serviceRows.map((row) => (
                <div key={row.label}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800">
                      {row.label}
                    </span>
                    <span className="tabular-nums text-slate-600">
                      {`${formatNumber(row.count)} of ${formatNumber(
                        details.totalFacilities
                      )} clinics (${formatOneDecimal(row.pct)}%)`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{
                        width: `${Math.min(100, Math.max(0, row.pct))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <p className={HEADING_STYLES.h4}>
              Maternal &amp; child health (KDHS 2022)
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <p className="text-[11px] text-slate-500">Births in a clinic</p>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                  {`${formatOneDecimal(details.kdhs.clinicBirths)}%`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <p className="text-[11px] text-slate-500">4+ clinic checkups</p>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                  {`${formatOneDecimal(details.kdhs.anc4Plus)}%`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <p className="text-[11px] text-slate-500">Child vaccinations</p>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                  {`${formatOneDecimal(details.kdhs.vaccinated)}%`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <p className="text-[11px] text-slate-500">Teen pregnancy</p>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                  {`${formatOneDecimal(details.kdhs.teenPregnancy)}%`}
                </p>
              </div>
            </div>
          </div>

          {details.cancer ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={HEADING_STYLES.h4}>
                  Cancer reporting &amp; care (NCI-Kenya)
                </p>
                <span className="text-[11px] font-medium text-slate-500">
                  NaCaRe-KE 2020 to 2023
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[11px] text-slate-500">
                    Breast cancer (residents)
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                    {formatNumber(details.cancer.residentCases)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {`${formatOneDecimal(details.cancer.per100k)} per 100k`}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[11px] text-slate-500">
                    Diagnosed in county
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                    {formatNumber(details.cancer.diagnosedInCounty)}
                  </p>
                  <p className="text-[11px] text-slate-500">2020 to 2023</p>
                </div>

                <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:col-span-1">
                  <p className="text-[11px] text-slate-500">
                    Public cancer centre
                  </p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-900">
                    {details.cancer.hasCentre
                      ? details.cancer.centres.join(", ")
                      : "None listed locally"}
                  </p>
                </div>
              </div>

              <p className="mt-2.5 text-[11px] leading-4 text-slate-500">
                Low registry counts in some counties reflect limited local
                diagnosis and reporting, not absence of cancer.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={() => {
              onViewFacilities?.(details.filterCountyName)
              onClose()
            }}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            {`See ${county.county}'s ${formatNumber(
              details.totalFacilities
            )} clinics`}
          </button>

          <Link
            to={`/county-explorer?county=${encodeURIComponent(county.county)}`}
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            {`Compare ${county.county} with another county`}
          </Link>
        </div>
      </div>
    </div>
  )
}
