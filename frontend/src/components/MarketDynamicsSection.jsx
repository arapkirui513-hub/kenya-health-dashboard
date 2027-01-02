import { useMemo } from "react"
import { HEADING_STYLES } from "../config/typography"
import counties from "../data/snapshot/operational-counties.json"
import accessDensity from "../data/snapshot/operational-access-density.json"

function pct(value, total) {
  if (!total || total === 0) return 0
  return (Number(value || 0) / Number(total)) * 100
}

function formatPct(value) {
  return `${value.toFixed(1)}%`
}

function normalizeCountyName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[\u2019']/g, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function getMarketInterpretation(county) {
  const privateShare = county.privateShare
  const publicShare = county.publicShare
  const faithNgoShare = county.faithNgoShare

  if (privateShare >= 50) {
    return "Private-led market activity"
  }

  if (publicShare >= 60) {
    return "High public-sector dependence"
  }

  if (faithNgoShare >= 20) {
    return "Strong faith-based/NGO presence"
  }

  if (Math.abs(privateShare - publicShare) <= 10) {
    return "Balanced ownership mix"
  }

  return "Mixed ownership pattern"
}

export default function MarketDynamicsSection({ embedded = false }) {
  const marketData = useMemo(() => {
    const densityByCounty = new Map(
      accessDensity.map((item) => [
        normalizeCountyName(item.county),
        item.facilities_per_100k_population,
      ])
    )

    return counties
      .map((county) => {
        const total = Number(county.operational_facilities ?? county.total ?? 0)

        const privateShare = pct(county.private, total)
        const publicShare = pct(county.public, total)
        const faithNgoShare = pct(
          Number(county.faith_based || 0) + Number(county.ngo || 0),
          total
        )

        const imbalanceScore = Math.abs(privateShare - publicShare)
        const facilitiesPer100k =
          densityByCounty.get(normalizeCountyName(county.county)) || null

        return {
          ...county,
          total,
          privateShare,
          publicShare,
          faithNgoShare,
          imbalanceScore,
          facilitiesPer100k,
          interpretation: getMarketInterpretation({
            privateShare,
            publicShare,
            faithNgoShare,
          }),
        }
      })
      .filter((county) => county.total > 0)
  }, [])

  const mostPrivate = [...marketData]
    .sort((a, b) => b.privateShare - a.privateShare)
    .slice(0, 5)

  const mostPublic = [...marketData]
    .sort((a, b) => b.publicShare - a.publicShare)
    .slice(0, 5)

  const strongestFaithNgo = [...marketData]
    .sort((a, b) => b.faithNgoShare - a.faithNgoShare)
    .slice(0, 5)

  const lowDensityHighImbalance = [...marketData]
    .filter((county) => county.facilitiesPer100k !== null)
    .sort((a, b) => {
      if (a.facilitiesPer100k !== b.facilitiesPer100k) {
        return a.facilitiesPer100k - b.facilitiesPer100k
      }

      return b.imbalanceScore - a.imbalanceScore
    })
    .slice(0, 5)

  const SubHeading = embedded ? "h4" : "h3"
  const subHeadingClass = embedded ? HEADING_STYLES.h4 : HEADING_STYLES.h3

  const content = (
    <div className="space-y-5">
      {!embedded ? (
        <div>
          <h2 className={HEADING_STYLES.h2}>Ownership & Market Dynamics</h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">
            Compares county-level ownership patterns across 9,531 facilities
            listed as operational to show where delivery is private-led,
            public-sector dependent, or supported by faith-based and NGO
            providers.
          </p>
        </div>
      ) : (
        <p className="text-xs text-slate-600">
          Ownership shares and per-100k density reflect 9,531 facilities listed
          as operational (952 non-operational rows excluded).
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <MarketCard
          title="Highest Private Share"
          description="Counties where private facilities form the largest ownership share."
          rows={mostPrivate}
          valueKey="privateShare"
          embedded={embedded}
        />

        <MarketCard
          title="Highest Public Share"
          description="Counties with stronger dependence on public facilities."
          rows={mostPublic}
          valueKey="publicShare"
          embedded={embedded}
        />

        <MarketCard
          title="Strongest Faith/NGO Presence"
          description="Counties with notable mission or NGO-supported delivery."
          rows={strongestFaithNgo}
          valueKey="faithNgoShare"
          embedded={embedded}
        />
      </div>

      <div className="rounded-xl border border-slate-200">
        <div className="border-b border-slate-200 p-4">
          <SubHeading className={subHeadingClass}>
            Low Facility Density + Ownership Imbalance
          </SubHeading>
          <p className="mt-1 text-sm text-slate-600">
            Counties combining lower population-adjusted facility access with a
            stronger ownership imbalance between public and private providers.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-2.5">County</th>
                <th className="px-4 py-2.5">Facilities / 100k</th>
                <th className="px-4 py-2.5">Private Share</th>
                <th className="px-4 py-2.5">Public Share</th>
                <th className="px-4 py-2.5">Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lowDensityHighImbalance.map((county) => (
                <tr key={county.county}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {county.county}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-700">
                    {Number(county.facilitiesPer100k).toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-700">
                    {formatPct(county.privateShare)}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-700">
                    {formatPct(county.publicShare)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {county.interpretation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 p-4">
        <SubHeading className={subHeadingClass}>How to read this lens</SubHeading>
        <ul className="mt-2 space-y-1 text-sm text-slate-600">
          <li>
            High private share may suggest stronger healthcare market activity.
          </li>
          <li>
            High public share may suggest greater dependence on government
            service delivery.
          </li>
          <li>
            High faith/NGO share may suggest mission-driven or
            community-supported care.
          </li>
        </ul>
      </div>
    </div>
  )

  if (embedded) {
    return content
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {content}
    </section>
  )
}

function MarketCard({ title, description, rows, valueKey, embedded }) {
  const SubHeading = embedded ? "h4" : "h3"
  const subHeadingClass = embedded ? HEADING_STYLES.h4 : HEADING_STYLES.h3

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <SubHeading className={subHeadingClass}>{title}</SubHeading>
      <p className="mt-1 text-sm text-slate-600">{description}</p>

      <div className="mt-4 space-y-3">
        {rows.map((county) => (
          <div key={county.county}>
            <div className="mb-1 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-800">
                {county.county}
              </span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">
                {formatPct(county[valueKey])}
              </span>
            </div>

            <div className="h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-emerald-600"
                style={{ width: `${Math.min(county[valueKey], 100)}%` }}
              />
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {county.interpretation}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
