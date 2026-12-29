import { useMemo, useState } from "react"
import { HEADING_STYLES } from "../config/typography"
import countyCancerData from "../data/county-cancer-data.json"

const CENTRE_FILTERS = [
  { label: "All 47 counties", value: "all" },
  { label: "Has public cancer centre", value: "has_centre" },
  { label: "No local public centre", value: "no_centre" },
]

function formatNumber(value) {
  return Number(value || 0).toLocaleString()
}

function formatRate(value) {
  return Number(value || 0).toFixed(1)
}

export default function CountyCancerSection({
  embedded = false,
  initialCentreFilter = "all",
  initialSearchQuery = "",
}) {
  const [centreFilter, setCentreFilter] = useState(initialCentreFilter)
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery)

  const { metadata, counties } = countyCancerData

  const filteredCounties = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return counties.filter((row) => {
      if (centreFilter === "has_centre" && !row.has_public_cancer_centre) {
        return false
      }
      if (centreFilter === "no_centre" && row.has_public_cancer_centre) {
        return false
      }
      if (!query) return true

      const inCounty = row.county.toLowerCase().includes(query)
      const inCentres = row.public_cancer_centres.some((name) =>
        name.toLowerCase().includes(query)
      )
      return inCounty || inCentres
    })
  }, [centreFilter, counties, searchQuery])

  const SubHeading = embedded ? "h4" : "h3"
  const subHeadingClass = embedded ? HEADING_STYLES.h4 : HEADING_STYLES.h3

  const content = (
    <div className="space-y-4">
      {!embedded ? (
        <div>
          <h2 className={HEADING_STYLES.h2}>
            Cancer Cases &amp; Treatment Centres by County
          </h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">
            Breast cancer cases reported to Kenya&apos;s National Cancer
            Registry (2020 to 2023) across all 47 counties, alongside listed
            government cancer treatment centres.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Counties tracked
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-950">
            {counties.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">All Kenya counties</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Reported breast cases
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-950">
            {formatNumber(metadata.total_breast_cancer_notified_2020_2023)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {`${formatNumber(metadata.county_matched_resident_cases)} matched to a county (2020 to 2023)`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Public cancer centres
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-800">
            {`${metadata.counties_with_public_cancer_centre} of 47`}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Counties with a listed public centre
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
            Late diagnosis
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-rose-900">
            {`${metadata.late_stage_iii_iv_pct}%`}
          </p>
          <p className="mt-0.5 text-xs text-rose-800">
            {`Found at Stage III or IV (of ${formatNumber(metadata.staged_cases_count)} staged cases)`}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-6 text-amber-950">
        <span className="font-semibold">How to read these numbers: </span>
        These are official breast cancer cases notified to the National Cancer
        Registry (NaCaRe-KE, 2020 to 2023). Breast cancer was Kenya&apos;s most
        common cancer at 15.1% of all cases in the NaCaRe-KE first report (
        {metadata.national_top_cancers_period}). Very low numbers in counties
        like Wajir (1), Tana River (2), or Turkana (3, or 0.3 per 100k) may
        reflect missed diagnosis and limited local reporting rather than fewer
        cases. Nairobi shows 2,150 diagnosed cases vs. 550 residents because
        patients travel there from across Kenya.
      </div>

      <div className="rounded-xl border border-stone-200">
        <div className="flex flex-col gap-3 border-b border-stone-200 bg-stone-50/80 p-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <SubHeading className={subHeadingClass}>
              All 47 Counties: Reported Cases &amp; Government Cancer Centres
            </SubHeading>
            <p className="mt-0.5 text-xs text-slate-600" aria-live="polite">
              {`Showing ${filteredCounties.length} of ${counties.length} counties, sorted by reported resident cases.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {CENTRE_FILTERS.map((filter) => {
                const isSelected = centreFilter === filter.value
                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setCentreFilter(filter.value)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      isSelected
                        ? "border-slate-400 bg-slate-200/80 text-slate-950"
                        : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                    }`}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="county-cancer-search"
                className="text-xs font-semibold text-slate-700"
              >
                Search
              </label>
              <input
                id="county-cancer-search"
                type="text"
                aria-label="Search county or hospital"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="County or hospital..."
                className="min-w-[12.5rem] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-600 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>
          </div>
        </div>

        <div className="max-h-96 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 bg-stone-50 text-xs uppercase tracking-wide text-slate-600">
              <tr className="border-b border-stone-200">
                <th className="px-3.5 py-2.5">County</th>
                <th className="px-3.5 py-2.5">Notified residents (2020 to 2023)</th>
                <th className="px-3.5 py-2.5">Reported per 100k*</th>
                <th className="px-3.5 py-2.5">Diagnosed at local hospitals</th>
                <th className="px-3.5 py-2.5">Public cancer hospital</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 bg-white">
              {filteredCounties.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-slate-600"
                  >
                    <p className="font-medium text-slate-800">
                      No counties or public cancer centres match your current
                      filter.
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Try a different county or hospital name, or reset your
                      filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("")
                        setCentreFilter("all")
                      }}
                      className="mt-3 inline-flex min-h-10 items-center justify-center rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-stone-50"
                    >
                      Clear search &amp; filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredCounties.map((row) => {
                  const lowReportingLikely =
                    Number(
                      row.breast_cancer_diagnosed_in_county_2020_2023 || 0
                    ) === 0 &&
                    Number(row.breast_cancer_resident_cases_per_100k || 0) < 3

                  return (
                    <tr key={row.county} className="hover:bg-stone-50/70">
                      <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                        {row.county}
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold tabular-nums text-slate-900">
                        {formatNumber(row.breast_cancer_resident_cases_2020_2023)}
                      </td>
                      <td className="px-3.5 py-2.5 tabular-nums text-slate-700">
                        <span>
                          {formatRate(row.breast_cancer_resident_cases_per_100k)}
                        </span>
                        {lowReportingLikely ? (
                          <span className="ml-1.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                            likely under-reported
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3.5 py-2.5 tabular-nums text-slate-700">
                        {formatNumber(
                          row.breast_cancer_diagnosed_in_county_2020_2023
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs">
                        {row.has_public_cancer_centre ? (
                          <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-900">
                            {row.public_cancer_centres.join(", ")}
                          </span>
                        ) : (
                          <span className="text-slate-600">
                            None listed (referral needed)
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Sources: National Cancer Registry of Kenya (NaCaRe-KE, 2020 to 2023
        breast cancer dataset) and National Cancer Institute of Kenya
        (Government Cancer Treatment Centres directory, Nov 2026). Top 3 cancers
        nationally (NaCaRe-KE first report, {metadata.national_top_cancers_period}
        ): Breast ({metadata.national_top_cancers_pct.breast}%), Cervical (
        {metadata.national_top_cancers_pct.cervix}%), Oesophagus (
        {metadata.national_top_cancers_pct.oesophagus}%).
      </p>
    </div>
  )

  if (embedded) {
    return content
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {content}
    </section>
  )
}
