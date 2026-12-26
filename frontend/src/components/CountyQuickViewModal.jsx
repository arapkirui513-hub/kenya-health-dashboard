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

// Compute real Kenya baselines directly from the static snapshot datasets.
const NATIONAL_TOTAL_POP = accessDensity.reduce(
  (sum, row) => sum + Number(row.population_2019 || 0),
  0
)
const NATIONAL_TOTAL_FACILITIES = accessDensity.reduce(
  (sum, row) => sum + Number(row.total_facilities || 0),
  0
)
const NATIONAL_PEOPLE_PER_CLINIC =
  NATIONAL_TOTAL_FACILITIES > 0
    ? Math.round(NATIONAL_TOTAL_POP / NATIONAL_TOTAL_FACILITIES)
    : 4500

const averageKdhsMetric = (key) => {
  const values = healthNeedIndex
    .map((row) => Number(row.input_metrics?.[key]))
    .filter(Number.isFinite)
  if (!values.length) return 0
  return values.reduce((sum, val) => sum + val, 0) / values.length
}

const KENYA_KDHS_AVG = {
  clinicBirths: averageKdhsMetric("facility_delivery_pct"),
  anc4Plus: averageKdhsMetric("anc_4plus_visits_pct"),
  vaccinated: averageKdhsMetric("fully_vaccinated_basic_pct"),
  teenPregnancy: averageKdhsMetric("teenage_pregnancy_pct"),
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

function formatRoundedHundred(value) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return "N/A"
  if (num >= 1000) {
    return (Math.round(num / 100) * 100).toLocaleString()
  }
  return Math.round(num).toLocaleString()
}

function formatOneDecimal(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return "N/A"
  return num.toFixed(1)
}

function formatOutOfTen(pctValue, noun) {
  const num = Number(pctValue)
  if (!Number.isFinite(num)) return ""
  if (num < 5) return `Fewer than 1 in 10 ${noun}`
  const outOfTen = Math.min(10, Math.max(1, Math.round(num / 10)))
  return `About ${outOfTen} in 10 ${noun}`
}

function getComparisonStatus(value, avg, lowerIsBetter = false) {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return { text: "", badgeClass: "bg-slate-100 text-slate-600" }
  }

  const diff = num - avg
  const avgRounded = Math.round(avg)

  if (Math.abs(diff) < 2) {
    return {
      text: `Near Kenya avg (${avgRounded}%)`,
      badgeClass: "bg-slate-100 text-slate-700",
    }
  }

  const isBetter = lowerIsBetter ? diff < 0 : diff > 0
  if (isBetter) {
    return {
      text: lowerIsBetter
        ? `Lower than avg (${avgRounded}%)`
        : `Above avg (${avgRounded}%)`,
      badgeClass: "bg-emerald-50 text-emerald-800",
    }
  }

  return {
    text: lowerIsBetter
      ? `Higher than avg (${avgRounded}%)`
      : `Below avg (${avgRounded}%)`,
    badgeClass: "bg-amber-50 text-amber-900",
  }
}

function getCancerDiagnosisNote(residentCases, diagnosedInCounty) {
  if (diagnosedInCounty === 0) {
    return "None locally; patients travel for tests"
  }
  if (diagnosedInCounty > residentCases) {
    return "Includes patients from nearby counties"
  }
  if (diagnosedInCounty < residentCases) {
    return "Many residents travel elsewhere for tests"
  }
  return "Matches reported local resident cases"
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
    const peoplePerClinic =
      totalFacilities > 0 ? Math.round(population / totalFacilities) : 0

    const reasons = Array.isArray(county.reason_flags)
      ? county.reason_flags.map((flag) => PLAIN_REASON_LABELS[flag] || flag)
      : []

    return {
      filterCountyName: countyRecord?.county || county.county,
      totalFacilities,
      population,
      peoplePerClinic,
      publicPct: pct(publicCount),
      artCount: Number(servicesRecord?.art || 0),
      ownershipSegments,
      serviceRows,
      reasons,
      kdhsCards: [
        {
          label: "Births in a clinic",
          value: kdhs.facility_delivery_pct,
          plain: formatOutOfTen(kdhs.facility_delivery_pct, "births"),
          comparison: getComparisonStatus(
            kdhs.facility_delivery_pct,
            KENYA_KDHS_AVG.clinicBirths,
            false
          ),
        },
        {
          label: "4+ clinic checkups",
          value: kdhs.anc_4plus_visits_pct,
          plain: formatOutOfTen(kdhs.anc_4plus_visits_pct, "mothers"),
          comparison: getComparisonStatus(
            kdhs.anc_4plus_visits_pct,
            KENYA_KDHS_AVG.anc4Plus,
            false
          ),
        },
        {
          label: "Child vaccinations",
          value: kdhs.fully_vaccinated_basic_pct,
          plain: formatOutOfTen(kdhs.fully_vaccinated_basic_pct, "children"),
          comparison: getComparisonStatus(
            kdhs.fully_vaccinated_basic_pct,
            KENYA_KDHS_AVG.vaccinated,
            false
          ),
        },
        {
          label: "Teen pregnancy",
          value: kdhs.teenage_pregnancy_pct,
          plain: formatOutOfTen(kdhs.teenage_pregnancy_pct, "teen girls"),
          comparison: getComparisonStatus(
            kdhs.teenage_pregnancy_pct,
            KENYA_KDHS_AVG.teenPregnancy,
            true
          ),
        },
      ],
      cancer: cancerRecord
        ? {
            residentCases: cancerRecord.breast_cancer_resident_cases_2020_2023,
            diagnosedInCounty:
              cancerRecord.breast_cancer_diagnosed_in_county_2020_2023,
            centres: cancerRecord.public_cancer_centres || [],
            hasCentre: Boolean(cancerRecord.has_public_cancer_centre),
            diagnosisNote: getCancerDiagnosisNote(
              cancerRecord.breast_cancer_resident_cases_2020_2023,
              cancerRecord.breast_cancer_diagnosed_in_county_2020_2023
            ),
          }
        : null,
    }
  }, [county])

  if (!county || !details) return null

  const moreCrowdedThanAvg =
    details.peoplePerClinic > NATIONAL_PEOPLE_PER_CLINIC * 1.1
  const betterServedThanAvg =
    details.peoplePerClinic > 0 &&
    details.peoplePerClinic < NATIONAL_PEOPLE_PER_CLINIC * 0.9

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
                {`, or about `}
                <strong className="font-semibold text-slate-900">
                  {`1 clinic per ${formatRoundedHundred(
                    details.peoplePerClinic
                  )} people`}
                </strong>
                {` (Kenya average is 1 per ${formatRoundedHundred(
                  NATIONAL_PEOPLE_PER_CLINIC
                )}).`}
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

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Total clinics
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatNumber(details.totalFacilities)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                {`${details.publicPct}% run by government`}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                People per clinic
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {`~${formatRoundedHundred(details.peoplePerClinic)}`}
              </p>
              <p
                className={`mt-0.5 text-[11px] font-medium ${
                  moreCrowdedThanAvg
                    ? "text-amber-800"
                    : betterServedThanAvg
                      ? "text-emerald-800"
                      : "text-slate-600"
                }`}
              >
                {moreCrowdedThanAvg
                  ? `More crowded than Kenya avg (~${formatRoundedHundred(
                      NATIONAL_PEOPLE_PER_CLINIC
                    )})`
                  : betterServedThanAvg
                    ? `Better than Kenya avg (~${formatRoundedHundred(
                        NATIONAL_PEOPLE_PER_CLINIC
                      )})`
                    : `Near Kenya avg (~${formatRoundedHundred(
                        NATIONAL_PEOPLE_PER_CLINIC
                      )})`}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Population
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatNumber(details.population)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                2019 Kenya census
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
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800">
                      {row.label}
                    </span>
                    <span className="tabular-nums text-slate-600">
                      <strong className="font-semibold text-slate-900">
                        {`${formatNumber(row.count)} of ${formatNumber(
                          details.totalFacilities
                        )} clinics`}
                      </strong>
                      {` (${Math.round(row.pct)}%)`}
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
            <p className="mt-0.5 text-xs text-slate-500">
              Compared against the average across Kenya&apos;s 47 counties.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {details.kdhsCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-medium text-slate-600">
                      {card.label}
                    </p>
                    <span className="text-sm font-bold tabular-nums text-slate-950">
                      {`${formatOneDecimal(card.value)}%`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {card.plain}
                  </p>
                  <span
                    className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${card.comparison.badgeClass}`}
                  >
                    {card.comparison.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {details.cancer ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={HEADING_STYLES.h4}>
                  Cancer reporting &amp; care (NCI-Kenya)
                </p>
                <span className="text-[11px] font-medium text-slate-500">
                  2020 to 2023 registry
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-600">
                    {`${county.county} residents with breast cancer`}
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">
                    {`${formatNumber(details.cancer.residentCases)} cases`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Reported to national registry (2020 to 2023)
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-600">
                    {`Diagnosed at ${county.county} hospitals`}
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">
                    {`${formatNumber(details.cancer.diagnosedInCounty)} cases`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {details.cancer.diagnosisNote}
                  </p>
                </div>
              </div>

              <div
                className={`mt-2.5 rounded-xl border p-3 ${
                  details.cancer.hasCentre
                    ? "border-emerald-200 bg-emerald-50/70"
                    : "border-amber-200 bg-amber-50/70"
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Public cancer hospital in this county
                </p>
                <p className="mt-1 text-xs font-semibold leading-5 text-slate-950">
                  {details.cancer.hasCentre
                    ? details.cancer.centres.join(", ")
                    : "None listed in this county (patients travel to regional or national referral hospitals)"}
                </p>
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
