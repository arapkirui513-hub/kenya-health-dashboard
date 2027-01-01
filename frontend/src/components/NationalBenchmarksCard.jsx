// Standalone national health context benchmarks with explicit source, year, and scope.
// Uses pure HTML/CSS (no charting library) to keep mobile initial bundle size small.
import { HEADING_STYLES } from "../config/typography"

const formatCompactMillions = (value) => {
  const num = Number(value)
  if (!Number.isFinite(num)) return "N/A"
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2)}M`
  }
  return Math.round(num).toLocaleString()
}

const formatInteger = (value) => {
  const num = Number(value)
  if (!Number.isFinite(num)) return "N/A"
  return Math.round(num).toLocaleString()
}

const formatPer1k = (value) => {
  const num = Number(value)
  if (!Number.isFinite(num)) return "N/A"
  return num.toFixed(2)
}

const GLOBOCAN_KENYA_URL =
  "https://gco.iarc.who.int/today/en/fact-sheets-populations/404/kenya"

function NationalBenchmarksCard({ benchmarks }) {
  if (!benchmarks) {
    return null
  }

  const knbsBeds2026 = Number(benchmarks.beds_per_1k_pop_2026)
  const knbsCots2026 = Number(benchmarks.cots_per_1k_pop_2026)
  const bedsAndCots = Number(benchmarks.beds_and_cots_per_1k_pop_2026)
  const knbsTotalBeds = Number(benchmarks.knbs_total_hospital_beds_2025)
  const knbsTotalCots = Number(benchmarks.knbs_total_hospital_cots_2025)
  const kmflReportedBeds = Number(benchmarks.kmfl_reported_beds)
  const pop2026 = Number(benchmarks.population_projection_2026)

  const contextMetrics = [
    {
      label: "Referral Hospitals (Level 4–6)",
      value: formatInteger(benchmarks.knbs_referral_facilities_l4_to_l6_2025),
      sublabel: "KNBS Economic Survey 2026 · 2025 national L4–L6 count",
    },
    {
      label: "High Blood Pressure Cases",
      value: formatCompactMillions(benchmarks.hypertension_cases_2025),
      sublabel: "KNBS Economic Survey 2026 · 2025 reported national cases",
    },
    {
      label: "New Cancer Cases / Year",
      value: formatInteger(benchmarks.cancer_annual_new_cases_est),
      sublabel: (
        <>
          2024 IARC estimate (not registry count) ·{" "}
          <a
            href={GLOBOCAN_KENYA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
          >
            IARC GLOBOCAN 2024
          </a>
        </>
      ),
    },
    {
      label: "Govt Health Spend / Person",
      value: `KSh ${formatInteger(benchmarks.public_health_spending_per_capita_ksh)}`,
      sublabel: `KNBS Economic Survey 2026 · KSh ${Number(benchmarks.combined_public_health_spending_ksh_bn_2025_26 || 0).toFixed(1)}B FY 2025/26 ÷ mid-2026 pop.`,
    },
  ]

  return (
    <div
      aria-labelledby="national-benchmarks-heading"
      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-slate-900 sm:p-5"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          National Health Context
        </p>
        <h3
          id="national-benchmarks-heading"
          className={`mt-1 ${HEADING_STYLES.h3}`}
        >
          Standalone National Capacity &amp; Burden Benchmarks
        </h3>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Each benchmark below is reported from its own source, reference year,
          and scope. Figures from different publications and years are shown
          separately rather than compared as a gap.
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-teal-200 bg-white p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-900">
            KNBS National Inpatient Capacity (2025)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-teal-900">
            {formatPer1k(knbsBeds2026)}{" "}
            <span className="font-sans text-xs font-medium text-slate-600">
              beds per 1,000 people
            </span>
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-700">
            <span className="font-mono font-semibold text-slate-900">
              {formatInteger(knbsTotalBeds)}
            </span>{" "}
            hospital beds (2025) ÷{" "}
            <span className="font-mono font-semibold text-slate-900">
              {formatCompactMillions(pop2026)}
            </span>{" "}
            mid-2026 projected population. Including{" "}
            <span className="font-mono font-semibold text-slate-900">
              {formatInteger(knbsTotalCots)}
            </span>{" "}
            cots ({formatPer1k(knbsCots2026)}/1k):{" "}
            <span className="font-mono font-semibold text-slate-900">
              {formatPer1k(bedsAndCots)}
            </span>{" "}
            per 1,000.
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Source: KNBS Economic Survey 2026 · Scope: national hospital beds
            and cots (2025).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            KMFL Extract Bed Field Sum (Undated)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatInteger(kmflReportedBeds)}{" "}
            <span className="font-sans text-xs font-medium text-slate-600">
              recorded beds
            </span>
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-700">
            Sum of non-blank <code className="text-xs">Beds</code> values across
            all 10,483 rows in this static KMFL extract, including all
            operational statuses (Operational, Not-Operational, Pending Opening,
            and Unknown) and non-hospital facility types (dispensaries, clinics,
            and health centres). Shown for inventory transparency only; not
            comparable to KNBS 2025 hospital totals because reference years and
            facility scopes differ.
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Source: legacy KMFL extract (date not recorded) · Scope: all 10,483
            listed rows across all operational statuses and all facility types
            (hospitals and non-hospital facilities).
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 lg:grid-cols-4">
        {contextMetrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200 bg-white p-3.5"
          >
            <p className="text-xs font-medium text-slate-600">{metric.label}</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 sm:text-xl">
              {metric.value}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{metric.sublabel}</p>
          </div>
        ))}
      </div>

      <p className="mt-3.5 text-xs text-slate-500">
        Sources: KNBS Economic Survey 2026 (2025 capacity/disease counts, FY
        2025/26 spending, mid-2026 population projection), undated legacy KMFL
        extract,{" "}
        <a
          href={GLOBOCAN_KENYA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
        >
          IARC GLOBOCAN 2024 (Kenya fact sheet)
        </a>
        .
      </p>
    </div>
  )
}

export default NationalBenchmarksCard
