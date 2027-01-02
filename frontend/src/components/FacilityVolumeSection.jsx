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

const { counties } = dashboardData
const topCounties = counties.slice(0, 10)
const bottomCounties = counties.slice(-5).reverse()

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

export default function FacilityVolumeSection() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-stone-200 p-4 sm:p-5">
        <h4 className={HEADING_STYLES.h4}>
          Counties with the Most Recorded Health Facilities
        </h4>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Highest raw count of all recorded KMFL registry rows (all operational
          statuses, not adjusted for population size).
        </p>

        <MobileBarList
          items={topCounties}
          labelKey="county"
          valueKey="total"
          formatter={formatNumber}
        />

        <div className="mt-5 hidden h-96 md:block">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topCounties}
              layout="vertical"
              margin={{ top: 6, right: 24, left: 16, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 12, fill: "#475569" }} />
              <YAxis
                dataKey="county"
                type="category"
                width={120}
                interval={0}
                tick={{ fontSize: 12, fill: "#1e293b" }}
              />
              <Tooltip
                formatter={(value) => [
                  `${formatNumber(value)} recorded rows`,
                  "Recorded total",
                ]}
              />
              <Bar dataKey="total" fill="#059669" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 p-4 sm:p-5">
        <h4 className={HEADING_STYLES.h4}>
          Counties with the Fewest Recorded Health Facilities
        </h4>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Lowest raw count of all recorded KMFL registry rows (all operational
          statuses).
        </p>

        <div className="mt-4 space-y-2.5">
          {bottomCounties.map((county) => (
            <div
              key={county.county}
              className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5"
            >
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {county.county}
                </p>
                <p className="text-xs text-slate-600">{county.province}</p>
              </div>
              <p className="text-base font-bold tabular-nums text-health-700">
                {formatNumber(county.total)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
