import { buildCountyComparisonReportHtml } from "../utils/countyComparisonReport"

export default function CountyComparisonReportButton({
  selectedA,
  selectedB,
  countyADensity,
  countyBDensity,
  countyACounties,
  countyBCounties,
  countyARecorded,
  countyBRecorded,
  countyAGap,
  countyBGap,
  countyAPriority,
  countyBPriority,
  priorityIndex,
}) {
  const handlePrintReport = () => {
    const appOrigin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://kenya-health-dashboard.vercel.app"

    const reportHtml = buildCountyComparisonReportHtml({
      selectedA,
      selectedB,
      countyADensity,
      countyBDensity,
      countyACounties,
      countyBCounties,
      countyARecorded,
      countyBRecorded,
      countyAGap,
      countyBGap,
      countyAPriority,
      countyBPriority,
      priorityIndex,
      appOrigin,
    })

    const reportWindow = window.open("", "_blank", "width=900,height=1100")

    if (!reportWindow) {
      alert("Please allow pop-ups to generate the report.")
      return
    }

    reportWindow.document.open()
    reportWindow.document.write(reportHtml)
    reportWindow.document.close()

    window.setTimeout(() => {
      reportWindow.focus()
      reportWindow.print()
    }, 250)
  }

  return (
    <button
      type="button"
      onClick={handlePrintReport}
      className="min-h-11 w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-300"
    >
      Print / Save Report
    </button>
  )
}
