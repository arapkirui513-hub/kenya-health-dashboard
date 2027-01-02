import { useMemo } from "react"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts"
import { HEADING_STYLES } from "../config/typography"
import accessDensity from "../data/snapshot/operational-access-density.json"

function AccessDensitySection({ embedded = false }) {
  const formatRate = (value) => Number(value || 0).toFixed(1)

  const calculateRate = (count, population) => {
    if (!population) return 0
    return (count / population) * 100000
  }

  const nationalMetrics = useMemo(() => {
    if (!accessDensity.length) {
      return {
        totalPopulation: 0,
        facilitiesPer100k: 0,
        publicPer100k: 0,
        artPer100k: 0,
      }
    }

    const totals = accessDensity.reduce(
      (acc, county) => {
        const population = Number(county.population_2019 || 0)
        const totalFacilities = Number(
          county.operational_facilities ?? county.total_facilities ?? 0
        )

        const publicFacilities =
          county.public_facilities !== undefined
            ? Number(county.public_facilities || 0)
            : (Number(county.public_facilities_per_100k_population || 0) /
                100000) *
              population

        const artFacilities =
          county.art_facilities !== undefined
            ? Number(county.art_facilities || 0)
            : (Number(county.art_facilities_per_100k_population || 0) /
                100000) *
              population

        acc.totalFacilities += totalFacilities
        acc.publicFacilities += publicFacilities
        acc.artFacilities += artFacilities
        acc.population += population

        return acc
      },
      {
        totalFacilities: 0,
        publicFacilities: 0,
        artFacilities: 0,
        population: 0,
      }
    )

    return {
      totalPopulation: totals.population,
      facilitiesPer100k: calculateRate(
        totals.totalFacilities,
        totals.population
      ),
      publicPer100k: calculateRate(totals.publicFacilities, totals.population),
      artPer100k: calculateRate(totals.artFacilities, totals.population),
    }
  }, [])

  const lowestFacilityDensity = [...accessDensity]
    .sort(
      (a, b) =>
        a.facilities_per_100k_population - b.facilities_per_100k_population
    )
    .slice(0, 10)

  const lowestPublicDensity = [...accessDensity]
    .sort(
      (a, b) =>
        a.public_facilities_per_100k_population -
        b.public_facilities_per_100k_population
    )
    .slice(0, 5)

  const lowestArtDensity = [...accessDensity]
    .sort(
      (a, b) =>
        a.art_facilities_per_100k_population -
        b.art_facilities_per_100k_population
    )
    .slice(0, 5)

  const SubHeading = embedded ? "h4" : "h3"
  const subHeadingClass = embedded ? HEADING_STYLES.h4 : HEADING_STYLES.h3

  const content = (
    <>
      {!embedded ? (
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className={HEADING_STYLES.h2}>Population-Adjusted Access</h2>

            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Compare availability of facilities listed as operational against
              county population size to identify lower-access counties.
            </p>
          </div>

          <div className="rounded-2xl bg-health-50 px-4 py-3 text-sm font-medium text-health-800">
            {accessDensity.length} counties matched with 2019 population data
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Formula: operational facilities / 2019 population × 100,000
            residents (9,531 operational rows; excludes 952 non-operational
            rows).
          </span>
          <span className="rounded-full bg-health-50 px-2.5 py-1 font-medium text-health-800">
            {accessDensity.length} counties matched with 2019 census data
          </span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <AccessMetricCard
          title="National facility density"
          value={formatRate(nationalMetrics.facilitiesPer100k)}
          suffix="per 100k"
          description="Operational facilities"
        />

        <AccessMetricCard
          title="Public facility density"
          value={formatRate(nationalMetrics.publicPer100k)}
          suffix="per 100k"
          description="Operational public"
        />

        <AccessMetricCard
          title="ART facility density"
          value={formatRate(nationalMetrics.artPer100k)}
          suffix="per 100k"
          description="Operational ART"
        />

        <AccessMetricCard
          title="Population covered"
          value={nationalMetrics.totalPopulation.toLocaleString()}
          suffix=""
          description="2019 census"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
          <SubHeading className={subHeadingClass}>
            Lowest Operational Facility Density Counties
          </SubHeading>

          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            Counties with the fewest operational facilities per 100,000 people.
          </p>

          <MobileDensityBarList
            rows={lowestFacilityDensity}
            metricKey="facilities_per_100k_population"
            formatRate={formatRate}
          />

          <div className="mt-5 hidden h-96 md:block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={lowestFacilityDensity}
                layout="vertical"
                margin={{ top: 6, right: 24, left: 16, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "#475569" }}
                />
                <YAxis
                  dataKey="county"
                  type="category"
                  width={120}
                  interval={0}
                  tick={{ fontSize: 12, fill: "#1e293b" }}
                />
                <Tooltip
                  formatter={(value) => [
                    `${formatRate(value)} per 100k`,
                    "Health facilities",
                  ]}
                />
                <Bar
                  dataKey="facilities_per_100k_population"
                  fill="#047857"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
          <SubHeading className={subHeadingClass}>
            Lowest Access-Density Watchlist
          </SubHeading>

          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            Counties that may need closer review based on public and ART
            facility density.
          </p>

          <div className="mt-4 grid gap-4">
            <DensityList
              title="Lowest public facility density"
              rows={lowestPublicDensity}
              metricKey="public_facilities_per_100k_population"
              formatRate={formatRate}
            />

            <DensityList
              title="Lowest ART facility density"
              rows={lowestArtDensity}
              metricKey="art_facilities_per_100k_population"
              formatRate={formatRate}
            />
          </div>
        </div>
      </div>
    </>
  )

  if (embedded) {
    return <div>{content}</div>
  }

  return (
    <section className="mt-6 rounded-2xl border bg-white p-4 shadow-sm sm:mt-8 sm:p-6">
      {content}
    </section>
  )
}

function AccessMetricCard({ title, value, suffix, description }) {
  return (
    <div className="rounded-2xl border bg-slate-50 p-3 sm:p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm sm:normal-case">
        {title}
      </p>

      <p className="mt-2 text-xl font-black text-health-700 sm:text-2xl">
        {value}
        {suffix && (
          <span className="ml-1 text-xs font-semibold text-slate-500 sm:text-sm">
            {suffix}
          </span>
        )}
      </p>

      <p className="mt-1 text-xs leading-5 text-slate-500 sm:mt-2 sm:text-sm">
        {description}
      </p>
    </div>
  )
}

function MobileDensityBarList({ rows, metricKey, formatRate }) {
  const maxValue = Math.max(
    ...rows.map((row) => Number(row[metricKey]) || 0),
    1
  )

  return (
    <div className="mt-5 space-y-3 md:hidden">
      {rows.map((row) => {
        const value = Number(row[metricKey]) || 0
        const width =
          value > 0 ? `${Math.max((value / maxValue) * 100, 8)}%` : "0%"

        return (
          <div key={row.county} className="rounded-2xl border bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-semibold text-slate-800">
                {row.county}
              </p>

              <p className="shrink-0 text-sm font-bold text-health-700">
                {formatRate(value)} per 100k
              </p>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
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

function DensityList({ title, rows, metricKey, formatRate }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
        {title}
      </p>

      <div className="mt-3 overflow-hidden rounded-2xl border">
        {rows.map((row) => (
          <div
            key={`${title}-${row.county}`}
            className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm last:border-b-0"
          >
            <span className="min-w-0 truncate font-semibold text-slate-700">
              {row.county}
            </span>

            <span className="shrink-0 font-medium text-slate-600">
              {formatRate(row[metricKey])} per 100k
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AccessDensitySection
