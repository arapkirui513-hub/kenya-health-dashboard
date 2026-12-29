// Lightweight national benchmarks card comparing KMFL bed records against KNBS 2026 survey data.
// Uses pure CSS bars (no charting library) to keep mobile initial bundle size small.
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

  const kmflBeds = Number(benchmarks.kmfl_beds_per_1k_pop)
  const knbsBeds2026 = Number(benchmarks.beds_per_1k_pop_2026)
  const knbsBeds2019 = Number(benchmarks.beds_per_1k_pop_2019)
  const bedsAndCots = Number(benchmarks.beds_and_cots_per_1k_pop_2026)

  const maxScale = Math.max(knbsBeds2026 || 0, kmflBeds || 0, bedsAndCots || 0, 2.2)
  const kmflWidthPct = Number.isFinite(kmflBeds)
    ? Math.min(100, Math.max(4, (kmflBeds / maxScale) * 100))
    : 0
  const knbsWidthPct = Number.isFinite(knbsBeds2026)
    ? Math.min(100, Math.max(4, (knbsBeds2026 / maxScale) * 100))
    : 0

  const gapMultiple =
    Number.isFinite(kmflBeds) && kmflBeds > 0 && Number.isFinite(knbsBeds2026)
      ? (knbsBeds2026 / kmflBeds).toFixed(1)
      : null

  const contextMetrics = [
    {
      label: "Referral Hospitals (Level 4–6)",
      value: formatInteger(benchmarks.knbs_referral_facilities_l4_to_l6_2025),
      sublabel: "County & national referral hospitals, 2025",
    },
    {
      label: "High Blood Pressure Cases",
      value: formatCompactMillions(benchmarks.hypertension_cases_2025),
      sublabel: "Reported hypertension cases, 2025",
    },
    {
      label: "New Cancer Cases / Year",
      value: formatInteger(benchmarks.cancer_annual_new_cases_est),
      sublabel: (
        <>
          Estimated new cases, 2024 ·{" "}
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
      sublabel: `KSh ${Number(benchmarks.combined_public_health_spending_ksh_bn_2025_26 || 0).toFixed(1)}B combined FY 2025/26`,
    },
  ]

  return (
    <div
      aria-labelledby="national-benchmarks-heading"
      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-slate-900 sm:p-5"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            2026 National Benchmarks
          </p>
          <h3
            id="national-benchmarks-heading"
            className={`mt-1 ${HEADING_STYLES.h3}`}
          >
            Hospital Beds per 1,000 People: Facility List vs. 2026 Survey
          </h3>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            The national facility list (KMFL) shows fewer hospital beds than the
            2026 KNBS national survey, meaning many real beds are not yet
            updated in the registry.
          </p>
        </div>

        {gapMultiple && (
          <div className="inline-flex shrink-0 items-center self-start rounded-full border border-slate-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-slate-700">
            {gapMultiple}x reporting gap
          </div>
        )}
      </div>

      <div className="mt-4 space-y-3.5">
        <div>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-slate-700">
              Beds listed in KMFL registry
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
              {formatPer1k(kmflBeds)}{" "}
              <span className="text-xs font-normal text-slate-500">
                per 1,000 people
              </span>
            </span>
          </div>
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
            role="img"
            aria-label={`Beds listed in KMFL registry: ${formatPer1k(kmflBeds)} per 1,000 people`}
          >
            <div
              className="h-full rounded-full bg-slate-500"
              style={{ width: `${kmflWidthPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-slate-900">
              Beds counted in KNBS 2026 Survey
            </span>
            <span className="font-mono text-sm font-semibold tabular-nums text-teal-800">
              {formatPer1k(knbsBeds2026)}{" "}
              <span className="text-xs font-normal text-slate-500">
                per 1,000 people (nearly 2x higher)
              </span>
            </span>
          </div>
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
            role="img"
            aria-label={`Beds counted in KNBS 2026 Survey: ${formatPer1k(knbsBeds2026)} beds per 1,000 people`}
          >
            <div
              className="h-full rounded-full bg-teal-700"
              style={{ width: `${knbsWidthPct}%` }}
            />
          </div>
        </div>

        <p className="text-xs leading-5 text-slate-600">
          Including baby cots (12,200 cots):{" "}
          <span className="font-mono font-semibold text-slate-800">
            {formatPer1k(bedsAndCots)}
          </span>{" "}
          per 1,000 people · 2019 census baseline:{" "}
          <span className="font-mono font-semibold text-slate-800">
            {formatPer1k(knbsBeds2019)}
          </span>{" "}
          beds per 1,000.
        </p>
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
        Sources: Kenya Master Facility List (KMFL), KNBS Economic Survey 2026,{" "}
        <a
          href={GLOBOCAN_KENYA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
        >
          IARC GLOBOCAN 2024 (Kenya fact sheet)
        </a>
      </p>
    </div>
  )
}

export default NationalBenchmarksCard
