import { useSearchParams } from "react-router-dom"
import AppHeader from "../components/AppHeader"
import CountyComparisonTool from "../components/CountyComparisonTool"
import { useDocumentTitle } from "../utils/useDocumentTitle"
// Static snapshots (backend/build_snapshot.py): render without waiting for the backend.
import operationalAccessDensity from "../data/snapshot/operational-access-density.json"
import operationalCounties from "../data/snapshot/operational-counties.json"
import recordedCounties from "../data/snapshot/counties.json"
import operationalServiceGap from "../data/snapshot/operational-service-gap-score.json"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import healthNeedIndex from "../data/snapshot/county-health-needs.json"

export default function CountyExplorer() {
  useDocumentTitle(
    "County Explorer | Kenya Health Facilities",
    "Compare any two Kenyan counties side by side across operational health facility access, missing services, maternal and child health, ownership mix, and cancer reporting."
  )

  const [searchParams] = useSearchParams()
  const initialCountyA = searchParams.get("county") || ""

  return (
    <div className="min-h-screen bg-[#f6f5f0]">
      <AppHeader
        title="County Explorer"
        subtitle="Compare two Kenyan counties side by side across operational facility access, available services, maternal and child health, ownership mix, and cancer care."
      />

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        <CountyComparisonTool
          accessDensity={operationalAccessDensity}
          counties={operationalCounties}
          recordedCounties={recordedCounties}
          serviceGap={operationalServiceGap}
          priorityIndex={priorityIndex}
          healthNeedIndex={healthNeedIndex}
          initialCountyA={initialCountyA}
        />
      </main>
    </div>
  )
}
