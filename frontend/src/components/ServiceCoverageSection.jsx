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
import dashboardData from "../data/snapshot/dashboard-data.json"

const formatNumber = (value) => Number(value || 0).toLocaleString()

const {
  operational_services: services,
  operational_service_gap_scores: serviceGapScores,
} = dashboardData

const lowestServiceCoverage = serviceGapScores.slice(0, 10)

const nationalServices = services.reduce(
  (totals, county) => {
    totals.fp += county.fp
    totals.ipd += county.ipd
    totals.hbc += county.hbc
    totals.c_imci += county.c_imci
    totals.art += county.art
    return totals
  },
  { fp: 0, ipd: 0, hbc: 0, c_imci: 0, art: 0 }
)

const serviceChartData = [
  { service: "Family Planning", count: nationalServices.fp },
  { service: "Inpatient Care", count: nationalServices.ipd },
  { service: "Home-Based Care", count: nationalServices.hbc },
  { service: "Child Care (C-IMCI)", count: nationalServices.c_imci },
  { service: "HIV Care (ART)", count: nationalServices.art },
]

const lowestArtCoverage = [...services]
  .map((county) => {
    const operationalCount = Number(
      county.operational_facilities ?? county.total ?? 0
    )
    return {
      county: county.county,
      operationalFacilities: operationalCount,
      art: county.art,
      coverage: operationalCount > 0 ? (county.art / operationalCount) * 100 : 0,
    }
  })
  .sort((a, b) => a.coverage - b.coverage)
  .slice(0, 5)

function MobileBarList({ items, labelKey, valueKey, formatter }) {
  const max = Math.max(
    ...items.map((item) => Number(item[valueKey])).filter(Number.isFinite),
    1
  )

  return (
    <div className="mt-4 space-y-2.5 md:hidden">
      {items.map((item) => {
        const value = Number(item[valueKey]) || 0
        const width = value > 0 ? `${Math.max((value / max) * 100, 8)}%` : "0%"

        return (
          <div
            key={item[labelKey]}
            className="rounded-xl border border-stone-200 bg-stone-50 p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-semibold text-slate-800">
                {item[labelKey]}
              </p>
              <p className="shrink-0 text-sm font-bold tabular-nums text-health-700">
                {formatter(value)}
              </p>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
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

export default function ServiceCoverageSection() {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-stone-200 p-4 sm:p-5">
        <h4 className={HEADING_STYLES.h4}>
          Counties Where Operational Facilities Offer the Fewest Key Services
        </h4>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Average share of facilities listed as operational (9,531 rows; 952
          non-operational excluded) offering Family Planning, Inpatient Care,
          Home-Based Care, Child Care (C-IMCI), and HIV Care (ART).
        </p>

        <MobileBarList
          items={lowestServiceCoverage}
          labelKey="county"
          valueKey="coverage_score"
          formatter={(value) => `${Number(value || 0).toFixed(1)}%`}
        />

        <div className="mt-5 hidden h-96 md:block">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={lowestServiceCoverage}
              layout="vertical"
              margin={{ top: 6, right: 24, left: 16, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <YAxis
                dataKey="county"
                type="category"
                width={125}
                interval={0}
                tick={{ fontSize: 12, fill: "#1e293b" }}
              />
              <Tooltip
                formatter={(value) => [
                  `${Number(value || 0).toFixed(1)}%`,
                  "Coverage score",
                ]}
              />
              <Bar
                dataKey="coverage_score"
                fill="#047857"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 p-4 sm:p-5">
          <h4 className={HEADING_STYLES.h4}>
            Key Health Services Nationwide (Operational)
          </h4>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Operational health facilities across Kenya offering each tracked
            service.
          </p>

          <MobileBarList
            items={serviceChartData}
            labelKey="service"
            valueKey="count"
            formatter={formatNumber}
          />

          <div className="mt-5 hidden h-72 md:block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={serviceChartData}
                layout="vertical"
                margin={{ top: 6, right: 24, left: 16, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "#475569" }}
                />
                <YAxis
                  dataKey="service"
                  type="category"
                  width={145}
                  interval={0}
                  tick={{ fontSize: 12, fill: "#1e293b" }}
                />
                <Tooltip
                  formatter={(value) => [
                    `${formatNumber(value)} operational facilities`,
                    "Count",
                  ]}
                />
                <Bar dataKey="count" fill="#047857" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 p-4 sm:p-5">
          <h4 className={HEADING_STYLES.h4}>
            Lowest HIV Care (ART) Share Across Operational Facilities
          </h4>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Counties with the smallest share of operational health facilities
            offering HIV treatment (ART).
          </p>

          <div className="mt-4 space-y-2.5">
            {lowestArtCoverage.map((county) => (
              <div
                key={county.county}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-800">
                    {county.county}
                  </p>
                  <p className="text-sm font-bold tabular-nums text-health-700">
                    {county.coverage.toFixed(1)}%
                  </p>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {county.art} ART facilities out of{" "}
                  {county.operationalFacilities} operational
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
