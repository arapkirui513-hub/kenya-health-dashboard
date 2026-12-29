import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { useDocumentTitle } from "../utils/useDocumentTitle"
import AppHeader from "../components/AppHeader"
import PriorityIndexSection from "../components/PriorityIndexSection"
import SupportingLensesSection from "../components/SupportingLensesSection"
import KenyaAtAGlanceSection from "../components/KenyaAtAGlanceSection"
import FacilityFinderSection from "../components/FacilityFinderSection"
import dashboardData from "../data/snapshot/dashboard-data.json"

// Aggregates come from the static snapshot (backend/build_snapshot.py), so the
// page renders immediately without waiting for the Render backend to wake up.
const {
  summary,
  ownership,
  facility_types: facilityTypes,
  counties,
  national_benchmarks: nationalBenchmarks = null,
} = dashboardData

function Dashboard() {
  useDocumentTitle(
    "Dashboard | Kenya Health Facilities",
    "See which Kenyan counties need more health facilities and services first, compare rankings with and without single-owner reliance, and search 10,483 recorded facilities."
  )

  const location = useLocation()
  const [selectedCounty, setSelectedCounty] = useState("")
  const [facilitySelectionVersion, setFacilitySelectionVersion] = useState(0)
  const [facilityFinderVisible, setFacilityFinderVisible] = useState(false)
  const facilityFinderRef = useRef(null)

  const scrollToFacilityFinder = useCallback(() => {
    setFacilityFinderVisible(true)
    requestAnimationFrame(() => {
      facilityFinderRef.current?.scrollIntoView({ behavior: "smooth" })
    })
  }, [])

  // Support deep links from other pages via "/#facility-finder".
  useEffect(() => {
    if (location.hash === "#facility-finder") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFacilityFinderVisible(true)
      const timer = window.setTimeout(() => {
        facilityFinderRef.current?.scrollIntoView({ behavior: "smooth" })
      }, 100)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [location.hash])

  const handleSelectCountyFacilities = useCallback((countyName) => {
    setSelectedCounty(countyName)
    setFacilitySelectionVersion((version) => version + 1)
    setFacilityFinderVisible(true)
    requestAnimationFrame(() => {
      facilityFinderRef.current?.scrollIntoView({ behavior: "smooth" })
    })
  }, [])

  const handleMakeFacilityFinderVisible = useCallback(() => {
    setFacilityFinderVisible(true)
  }, [])

  return (
    <div className="min-h-screen bg-[#f6f5f0]">
      <AppHeader
        title="Kenya Health Facilities Dashboard"
        subtitle="See which Kenyan counties need more health facilities and services first, and why."
        onFindFacility={scrollToFacilityFinder}
      />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-5 sm:px-6 sm:py-7">
        {summary ? (
          <>
            <PriorityIndexSection
              onSelectCountyFacilities={handleSelectCountyFacilities}
            />

            <SupportingLensesSection />

            <KenyaAtAGlanceSection
              summary={summary}
              ownership={ownership}
              nationalBenchmarks={nationalBenchmarks}
            />

            <FacilityFinderSection
              sectionRef={facilityFinderRef}
              counties={counties}
              ownership={ownership}
              facilityTypes={facilityTypes}
              visible={facilityFinderVisible}
              onMakeVisible={handleMakeFacilityFinderVisible}
              selectedCounty={selectedCounty}
              selectionResetKey={facilitySelectionVersion}
              onCountyChange={setSelectedCounty}
            />
          </>
        ) : null}
      </main>
    </div>
  )
}

export default Dashboard