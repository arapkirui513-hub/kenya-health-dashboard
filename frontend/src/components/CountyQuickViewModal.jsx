import { useEffect, useMemo, useRef } from "react"
import { Link } from "react-router-dom"
import { HEADING_STYLES } from "../config/typography"
import {
  formatOutOfTen,
  formatRoundedHundred,
  getCancerDiagnosisNote,
  getComparisonStatus,
  getTierDisplayLabel,
  normalizeCounty,
} from "../utils/countyMetrics"
import {
  computeCoreNeedScore,
  getOwnershipPointsContribution,
  toPlainReason,
} from "../utils/priorityRanking"
import dashboardData from "../data/snapshot/dashboard-data.json"
import operationalAccessDensity from "../data/snapshot/operational-access-density.json"
import healthNeedIndex from "../data/snapshot/county-health-needs.json"
import countyCancerData from "../data/county-cancer-data.json"

// Compute real Kenya operational baselines directly from the static snapshot datasets.
const NATIONAL_TOTAL_POP = operationalAccessDensity.reduce(
  (sum, row) => sum + Number(row.population_2019 || 0),
  0
)
const NATIONAL_OPERATIONAL_FACILITIES = operationalAccessDensity.reduce(
  (sum, row) => sum + Number(row.operational_facilities || 0),
  0
)
const NATIONAL_PEOPLE_PER_FACILITY =
  NATIONAL_OPERATIONAL_FACILITIES > 0
    ? Math.round(NATIONAL_TOTAL_POP / NATIONAL_OPERATIONAL_FACILITIES)
    : 5000

const averageKdhsMetric = (key) => {
  const values = healthNeedIndex
    .map((row) => Number(row.input_metrics?.[key]))
    .filter(Number.isFinite)
  if (!values.length) return 0
  return values.reduce((sum, val) => sum + val, 0) / values.length
}

const KENYA_KDHS_AVG = {
  facilityBirths: averageKdhsMetric("facility_delivery_pct"),
  anc4Plus: averageKdhsMetric("anc_4plus_visits_pct"),
  vaccinated: averageKdhsMetric("fully_vaccinated_basic_pct"),
  teenPregnancy: averageKdhsMetric("teenage_pregnancy_pct"),
}

function findByCounty(list, countyName) {
  const key = normalizeCounty(countyName)
  return (list || []).find((item) => normalizeCounty(item.county) === key) || null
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

function getPriorityBadgeClass(level) {
  if (level === "High") return "border-rose-300 bg-rose-50 text-rose-900"
  if (level === "Medium") return "border-amber-300 bg-amber-50 text-amber-900"
  return "border-emerald-200 bg-emerald-50 text-emerald-900"
}

export default function CountyQuickViewModal({
  county,
  rank,
  totalCounties,
  activeScore,
  activeLevel,
  rankingModeLabel,
  onClose,
  onViewFacilities,
}) {
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !county) return undefined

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
  }, [county])

  const details = useMemo(() => {
    if (!county) return null

    const operationalCountyRecord = findByCounty(
      dashboardData.operational_counties,
      county.county
    )
    const recordedCountyRecord = findByCounty(
      dashboardData.counties,
      county.county
    )
    const servicesRecord = findByCounty(
      dashboardData.operational_services,
      county.county
    )
    const serviceGapRecord = findByCounty(
      dashboardData.operational_service_gap_scores,
      county.county
    )
    const accessRecord = findByCounty(operationalAccessDensity, county.county)
    const healthNeedRecord = findByCounty(healthNeedIndex, county.county)
    const cancerRecord = findByCounty(countyCancerData.counties, county.county)

    const operationalFacilities = Number(
      operationalCountyRecord?.operational_facilities ??
        accessRecord?.operational_facilities ??
        county.input_metrics?.operational_facilities ??
        0
    )
    const recordedFacilities = Number(
      recordedCountyRecord?.total ?? operationalFacilities
    )
    const publicCount = Number(operationalCountyRecord?.public || 0)
    const privateCount = Number(operationalCountyRecord?.private || 0)
    const faithNgoCount =
      Number(operationalCountyRecord?.faith_based || 0) +
      Number(operationalCountyRecord?.ngo || 0)
    const otherCount = Math.max(
      0,
      operationalFacilities - publicCount - privateCount - faithNgoCount
    )

    const pct = (part) =>
      operationalFacilities > 0
        ? Math.round((part / operationalFacilities) * 100)
        : 0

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
    const peoplePerFacility =
      operationalFacilities > 0
        ? Math.round(population / operationalFacilities)
        : 0

    const reasons = Array.isArray(county.reason_flags)
      ? county.reason_flags.map(toPlainReason)
      : []

    return {
      filterCountyName:
        recordedCountyRecord?.county ||
        operationalCountyRecord?.county ||
        county.county,
      operationalFacilities,
      recordedFacilities,
      facilitiesPer100k: Number(
        accessRecord?.facilities_per_100k_population ??
          county.input_metrics?.facilities_per_100k ??
          0
      ),
      serviceCoverageScore: Number(serviceGapRecord?.coverage_score ?? 0),
      population,
      peoplePerFacility,
      publicPct: pct(publicCount),
      ownershipPoints: getOwnershipPointsContribution(county),
      coreScore: computeCoreNeedScore(county),
      ownershipSegments,
      serviceRows,
      reasons,
      kdhsCards: [
        {
          label: "Births in a health facility",
          value: kdhs.facility_delivery_pct,
          plain: formatOutOfTen(kdhs.facility_delivery_pct, "births"),
          comparison: getComparisonStatus(
            kdhs.facility_delivery_pct,
            KENYA_KDHS_AVG.facilityBirths,
            false
          ),
        },
        {
          label: "4+ antenatal checkups",
          value: kdhs.anc_4plus_visits_pct,
          plain: formatOutOfTen(kdhs.anc_4plus_visits_pct, "mothers"),
          comparison: getComparisonStatus(
            kdhs.anc_4plus_visits_pct,
            KENYA_KDHS_AVG.anc4Plus,
            false
          ),
        },
        {
          label: "Basic child vaccinations",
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
            per100k: cancerRecord.breast_cancer_resident_cases_per_100k,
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

  const displayScore = activeScore ?? county.priority_score
  const displayLevel = activeLevel ?? county.priority_level
  const moreCrowdedThanAvg =
    details.peoplePerFacility > NATIONAL_PEOPLE_PER_FACILITY * 1.1
  const betterServedThanAvg =
    details.peoplePerFacility > 0 &&
    details.peoplePerFacility < NATIONAL_PEOPLE_PER_FACILITY * 0.9

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="county-quick-view-title"
      className="app-modal"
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
      <div className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {`Rank #${rank} of ${totalCounties}`}
                  {rankingModeLabel ? ` · ${rankingModeLabel}` : ""}
                </span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(
                    displayLevel
                  )}`}
                >
                  {`${getTierDisplayLabel(displayLevel)} · ${formatOneDecimal(
                    displayScore
                  )} / 100`}
                </span>
              </div>

              <h3
                id="county-quick-view-title"
                className="mt-1.5 text-xl font-bold tracking-tight text-slate-950"
              >
                {`${county.county} County`}
              </h3>

              <p className="mt-1.5 text-sm leading-6 text-slate-700">
                {`${county.county} has `}
                <strong className="font-semibold text-slate-950">
                  {`${formatNumber(details.operationalFacilities)} facilities listed as operational`}
                </strong>
                {` (out of ${formatNumber(
                  details.recordedFacilities
                )} recorded rows) for `}
                <strong className="font-semibold text-slate-950">
                  {`${formatNumber(details.population)} people`}
                </strong>
                {`, or about `}
                <strong className="font-semibold text-slate-950">
                  {`1 operational facility per ${formatRoundedHundred(
                    details.peoplePerFacility
                  )} people`}
                </strong>
                {` (Kenya operational avg is 1 per ${formatRoundedHundred(
                  NATIONAL_PEOPLE_PER_FACILITY
                )}).`}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={`Close ${county.county} details`}
              className="shrink-0 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-50"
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

          <p className="mt-3 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs leading-5 text-slate-700">
            <strong className="font-semibold text-slate-900">
              Score context:{" "}
            </strong>
            Scored across{" "}
            <strong className="font-semibold text-slate-900">
              {formatNumber(details.operationalFacilities)}{" "}
              facilities listed as operational
            </strong>{" "}
            ({formatOneDecimal(details.facilitiesPer100k)} per 100k; out of{" "}
            {formatNumber(details.recordedFacilities)} recorded rows).
            Single-owner reliance contributes{" "}
            <strong className="font-semibold text-slate-900">
              {formatOneDecimal(details.ownershipPoints)} pts
            </strong>{" "}
            of the standard {formatOneDecimal(county.priority_score)} score.
            Excluding single-owner reliance, {county.county}&apos;s core access
            &amp; services score is{" "}
            <strong className="font-semibold text-slate-900">
              {formatOneDecimal(details.coreScore)} / 100
            </strong>
            .
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Operational facilities
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatNumber(details.operationalFacilities)}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {`${details.publicPct}% run by government · ${formatOneDecimal(
                  details.facilitiesPer100k
                )} per 100k`}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                People per operational facility
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {`~${formatRoundedHundred(details.peoplePerFacility)}`}
              </p>
              <p
                className={`mt-0.5 text-xs font-medium ${
                  moreCrowdedThanAvg
                    ? "text-amber-900"
                    : betterServedThanAvg
                      ? "text-emerald-800"
                      : "text-slate-600"
                }`}
              >
                {moreCrowdedThanAvg
                  ? `More crowded than Kenya avg (~${formatRoundedHundred(
                      NATIONAL_PEOPLE_PER_FACILITY
                    )})`
                  : betterServedThanAvg
                    ? `Better than Kenya avg (~${formatRoundedHundred(
                        NATIONAL_PEOPLE_PER_FACILITY
                      )})`
                    : `Near Kenya avg (~${formatRoundedHundred(
                        NATIONAL_PEOPLE_PER_FACILITY
                      )})`}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Population
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-950 sm:text-xl">
                {formatNumber(details.population)}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                KNBS 2019 census
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-stone-200 p-4">
            <p className={HEADING_STYLES.h4}>
              Who runs the operational facilities
            </p>
            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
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
                <span
                  key={seg.label}
                  className="inline-flex items-center gap-1.5"
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${seg.dotClass}`}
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

          <div className="mt-4 rounded-2xl border border-stone-200 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={HEADING_STYLES.h4}>
                {`Services available inside ${county.county}'s operational facilities`}
              </p>
              <span className="text-xs font-medium text-slate-600">
                {`Overall coverage: ${formatOneDecimal(
                  details.serviceCoverageScore
                )}%`}
              </span>
            </div>
            <div className="mt-3 space-y-2.5">
              {details.serviceRows.map((row) => (
                <div key={row.label}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-medium text-slate-800">
                      {row.label}
                    </span>
                    <span className="tabular-nums text-slate-600">
                      <strong className="font-semibold text-slate-900">
                        {`${formatNumber(row.count)} of ${formatNumber(
                          details.operationalFacilities
                        )} operational`}
                      </strong>
                      {` (${Math.round(row.pct)}%)`}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-stone-100">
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

          <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <p className={HEADING_STYLES.h4}>
              Maternal &amp; child health (KDHS 2022)
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Compared against the average across Kenya&apos;s 47 counties.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {details.kdhsCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-stone-200 bg-white p-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-medium text-slate-700">
                      {card.label}
                    </p>
                    <span className="text-sm font-bold tabular-nums text-slate-950">
                      {`${formatOneDecimal(card.value)}%`}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {card.plain}
                  </p>
                  <span
                    className={`mt-1.5 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${card.comparison.badgeClass}`}
                  >
                    {card.comparison.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {details.cancer ? (
            <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={HEADING_STYLES.h4}>
                  Cancer reporting &amp; care (NCI-Kenya)
                </p>
                <span className="text-xs font-medium text-slate-600">
                  2020 to 2023 registry
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <p className="text-xs text-slate-700">
                    {`${county.county} residents with breast cancer`}
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">
                    {`${formatNumber(details.cancer.residentCases)} cases`}
                    <span className="ml-1.5 text-xs font-medium text-slate-600">
                      ({formatOneDecimal(details.cancer.per100k)} per 100k)
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Notified to national registry (2020 to 2023)
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <p className="text-xs text-slate-700">
                    {`Diagnosed at ${county.county} hospitals`}
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-slate-950">
                    {`${formatNumber(details.cancer.diagnosedInCounty)} cases`}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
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
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Public cancer hospital in this county
                </p>
                <p className="mt-1 text-sm font-semibold leading-5 text-slate-950">
                  {details.cancer.hasCentre
                    ? details.cancer.centres.join(", ")
                    : "None listed in this county (patients travel to regional or national referral hospitals)"}
                </p>
              </div>

              <p className="mt-2.5 text-xs leading-5 text-slate-600">
                Low registry counts in some counties reflect missed diagnosis
                and limited local reporting, not absence of cancer.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 border-t border-stone-200 bg-stone-50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={() => {
              onViewFacilities?.(details.filterCountyName)
              onClose()
            }}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
          >
            {`See all ${formatNumber(
              details.recordedFacilities
            )} recorded facilities in ${county.county}`}
          </button>

          <Link
            to={`/county-explorer?county=${encodeURIComponent(county.county)}`}
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-stone-50"
          >
            {`Compare ${county.county} with another county`}
          </Link>
        </div>
      </div>
    </dialog>
  )
}
