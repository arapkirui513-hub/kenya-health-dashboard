import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router-dom"
import CountyInfoCard from "../components/CountyInfoCard"
import CountyQuickViewModal from "../components/CountyQuickViewModal"
import CountyComparisonTool from "../components/CountyComparisonTool"
import {
  buildCountyComparisonReportHtml,
  buildInterpretation,
} from "../utils/countyComparisonReport"
import SupportingLensesSection from "../components/SupportingLensesSection"
import KenyaAtAGlanceSection from "../components/KenyaAtAGlanceSection"
import dashboardData from "../data/snapshot/dashboard-data.json"
import recordedCounties from "../data/snapshot/counties.json"
import operationalCounties from "../data/snapshot/operational-counties.json"
import operationalAccessDensity from "../data/snapshot/operational-access-density.json"
import operationalServiceGap from "../data/snapshot/operational-service-gap-score.json"
import priorityIndex from "../data/snapshot/planning-priority-index.json"
import healthNeedIndex from "../data/snapshot/county-health-needs.json"
import { formatRoundedHundred, normalizeCounty } from "../utils/countyMetrics"
import {
  COMPARISON_THRESHOLDS,
  evaluateMetricComparison,
} from "../utils/priorityRanking"

function findByCounty(rows, name) {
  return rows.find((r) => normalizeCounty(r.county) === normalizeCounty(name))
}

describe("Phase 3 cross-surface operational alignment", () => {
  const testCounties = ["Nairobi", "Turkana", "Mandera", "Trans Nzoia", "Bomet"]

  it.each(testCounties)(
    "renders identical operational figures for %s across Map card, Quick-View modal, Explorer, and Printed Report",
    (countyName) => {
      const opCounty = findByCounty(operationalCounties, countyName)
      const recCounty = findByCounty(recordedCounties, countyName)
      const opDensity = findByCounty(operationalAccessDensity, countyName)
      const opService = findByCounty(operationalServiceGap, countyName)
      const priorityRankIdx = priorityIndex.findIndex(
        (r) => normalizeCounty(r.county) === normalizeCounty(countyName)
      )
      const priority = priorityIndex[priorityRankIdx]

      const peerName = countyName === "Turkana" ? "Nairobi" : "Turkana"
      const peerOpCounty = findByCounty(operationalCounties, peerName)
      const peerRecCounty = findByCounty(recordedCounties, peerName)
      const peerOpDensity = findByCounty(operationalAccessDensity, peerName)
      const peerOpService = findByCounty(operationalServiceGap, peerName)
      const peerPriority = findByCounty(priorityIndex, peerName)

      const expectedOpCount = opCounty.operational_facilities.toLocaleString()
      const expectedRecCount = recCounty.total.toLocaleString()
      const expectedPer100k = opDensity.facilities_per_100k_population.toFixed(1)
      const expectedPeoplePerFac = formatRoundedHundred(
        Math.round(opDensity.population_2019 / opCounty.operational_facilities)
      )
      const expectedCoverage = `${opService.coverage_score.toFixed(1)}%`
      const expectedPublicPct1dp = `${(
        (opCounty.public / opCounty.operational_facilities) *
        100
      ).toFixed(1)}%`
      const expectedPublicPctRound = `${Math.round(
        (opCounty.public / opCounty.operational_facilities) * 100
      )}%`

      // 1. Map CountyInfoCard
      const mapCardHtml = renderToStaticMarkup(
        <MemoryRouter>
          <CountyInfoCard
            county={opCounty}
            recordedCounty={recCounty}
            density={opDensity}
            service={opService}
            priority={priority}
            rank={priorityRankIdx + 1}
            cancer={null}
            onClose={() => {}}
          />
        </MemoryRouter>
      )

      expect(mapCardHtml).toContain(`${expectedOpCount} operational`)
      expect(mapCardHtml).toContain(`${expectedRecCount} recorded`)
      expect(mapCardHtml).toContain(expectedPer100k)
      expect(mapCardHtml).toContain(`per ${expectedPeoplePerFac} people`)
      expect(mapCardHtml).toContain(expectedCoverage)
      expect(mapCardHtml).toContain(opCounty.public.toLocaleString())

      // 2. Quick-View Pop-up Modal
      const modalHtml = renderToStaticMarkup(
        <MemoryRouter>
          <CountyQuickViewModal
            county={priority}
            rank={priorityRankIdx + 1}
            totalCounties={47}
            activeScore={priority.priority_score}
            activeLevel={priority.priority_level}
            onClose={() => {}}
            onViewFacilities={() => {}}
          />
        </MemoryRouter>
      )

      expect(modalHtml).toContain(
        `${expectedOpCount} facilities listed as operational`
      )
      expect(modalHtml).toContain(`${expectedRecCount} recorded`)
      expect(modalHtml).toContain(`${expectedPer100k} per 100k`)
      expect(modalHtml).toContain(`per ${expectedPeoplePerFac} people`)
      expect(modalHtml).toContain(expectedCoverage)
      expect(modalHtml).toContain(`${expectedPublicPctRound} run by government`)
      expect(modalHtml).toContain("Kenya operational avg is 1 per 5,000")

      // 3. County Explorer Comparison Tool
      const explorerHtml = renderToStaticMarkup(
        <MemoryRouter>
          <CountyComparisonTool
            accessDensity={operationalAccessDensity}
            counties={operationalCounties}
            recordedCounties={recordedCounties}
            serviceGap={operationalServiceGap}
            priorityIndex={priorityIndex}
            healthNeedIndex={healthNeedIndex}
            initialCountyA={countyName}
          />
        </MemoryRouter>
      )

      expect(explorerHtml).toContain(expectedOpCount)
      expect(explorerHtml).toContain(expectedRecCount)
      expect(explorerHtml).toContain(`${expectedPer100k} per 100k`)
      expect(explorerHtml).toContain(`1 per ${expectedPeoplePerFac} people`)
      expect(explorerHtml).toContain(expectedCoverage)
      expect(explorerHtml).toContain(`${expectedPublicPct1dp} govt`)

      // 4. Printed HTML Report
      const reportHtml = buildCountyComparisonReportHtml({
        selectedA: countyName,
        selectedB: peerName,
        countyADensity: opDensity,
        countyBDensity: peerOpDensity,
        countyACounties: opCounty,
        countyBCounties: peerOpCounty,
        countyARecorded: recCounty,
        countyBRecorded: peerRecCounty,
        countyAGap: opService,
        countyBGap: peerOpService,
        countyAPriority: priority,
        countyBPriority: peerPriority,
        priorityIndex,
        generatedAt: "Test Timestamp",
      })

      expect(reportHtml).toContain(`${expectedOpCount} (of ${expectedRecCount} recorded)`)
      expect(reportHtml).toContain(`${expectedPer100k} per 100k`)
      expect(reportHtml).toContain(expectedCoverage)
      expect(reportHtml).toContain(expectedPublicPct1dp)
    }
  )

  it("treats Nairobi (21.5%) vs Turkana (22.3%) service coverage as Similar (0.8 pp gap) in Explorer, Insight Brief, and Printed Report", () => {
    const nairobiDensity = findByCounty(operationalAccessDensity, "Nairobi")
    const turkanaDensity = findByCounty(operationalAccessDensity, "Turkana")
    const nairobiCounty = findByCounty(operationalCounties, "Nairobi")
    const turkanaCounty = findByCounty(operationalCounties, "Turkana")
    const nairobiRecorded = findByCounty(recordedCounties, "Nairobi")
    const turkanaRecorded = findByCounty(recordedCounties, "Turkana")
    const nairobiGap = findByCounty(operationalServiceGap, "Nairobi")
    const turkanaGap = findByCounty(operationalServiceGap, "Turkana")
    const nairobiPriority = findByCounty(priorityIndex, "Nairobi")
    const turkanaPriority = findByCounty(priorityIndex, "Turkana")

    // Verify threshold helper directly
    const covCmp = evaluateMetricComparison(
      nairobiGap.coverage_score,
      turkanaGap.coverage_score,
      "higher_better",
      COMPARISON_THRESHOLDS.PERCENT_OR_SCORE
    )
    expect(covCmp.isSimilar).toBe(true)
    expect(covCmp.statusA).toBe("neutral")
    expect(covCmp.statusB).toBe("neutral")
    expect(covCmp.tagA).toBe("Similar")
    expect(covCmp.tagB).toBe("Similar")
    expect(covCmp.diff).toBeCloseTo(0.8, 1)

    // Verify Explorer + Insight Brief HTML
    const explorerHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CountyComparisonTool
          accessDensity={operationalAccessDensity}
          counties={operationalCounties}
          recordedCounties={recordedCounties}
          serviceGap={operationalServiceGap}
          priorityIndex={priorityIndex}
          healthNeedIndex={healthNeedIndex}
          initialCountyA="Nairobi"
        />
      </MemoryRouter>
    )

    expect(explorerHtml).toContain("0.8 pp gap")
    expect(explorerHtml).toContain("Similar")
    expect(explorerHtml).toContain(
      "Nairobi (21.5%) and Turkana (22.3%) have similar operational service coverage (a 0.8 percentage-point gap)"
    )
    expect(explorerHtml).not.toContain(
      "Turkana has higher operational service coverage than Nairobi"
    )

    // Verify Printed Report interpretation & HTML
    const interpretation = buildInterpretation({
      selectedA: "Nairobi",
      selectedB: "Turkana",
      countyADensity: nairobiDensity,
      countyBDensity: turkanaDensity,
      countyAGap: nairobiGap,
      countyBGap: turkanaGap,
      countyAPriority: nairobiPriority,
      countyBPriority: turkanaPriority,
    })

    expect(interpretation).toContain(
      "Nairobi (21.5%) and Turkana (22.3%) have similar operational service coverage (a 0.8 percentage-point gap)."
    )
    expect(interpretation).not.toContain("stronger")

    const reportHtml = buildCountyComparisonReportHtml({
      selectedA: "Nairobi",
      selectedB: "Turkana",
      countyADensity: nairobiDensity,
      countyBDensity: turkanaDensity,
      countyACounties: nairobiCounty,
      countyBCounties: turkanaCounty,
      countyARecorded: nairobiRecorded,
      countyBRecorded: turkanaRecorded,
      countyAGap: nairobiGap,
      countyBGap: turkanaGap,
      countyAPriority: nairobiPriority,
      countyBPriority: turkanaPriority,
      priorityIndex,
      generatedAt: "Test Timestamp",
    })

    expect(reportHtml).toContain("916 (of 941 recorded)")
    expect(reportHtml).toContain("145 (of 170 recorded)")
    expect(reportHtml).toContain("20.8 per 100k")
    expect(reportHtml).toContain("15.6 per 100k")
    expect(reportHtml).toContain("9,531 facilities listed as operational")
    expect(reportHtml).toContain(
      "display rule (not a test of statistical significance)"
    )
    expect(explorerHtml).toContain(
      "Display rule (not a statistical significance test)"
    )
  })

  it("replaces hardcoded density text with calculated operational values and keeps Kenya at a Glance on all 10,483 recorded rows", () => {
    const lensesHtml = renderToStaticMarkup(<SupportingLensesSection />)
    expect(lensesHtml).toContain("fewest in Mandera at 8.5 per 100k")
    expect(lensesHtml).not.toContain("10.0 per 100k")
    expect(lensesHtml).toContain("lowest in Kirinyaga at 13.6%")
    expect(lensesHtml).not.toContain("12.1%")
    expect(lensesHtml).toContain("10,483 recorded KMFL rows")
    expect(lensesHtml).toContain("most in Nairobi at 941")
    expect(lensesHtml).toContain("fewest in Lamu at 47")

    const glanceHtml = renderToStaticMarkup(
      <KenyaAtAGlanceSection
        summary={dashboardData.summary}
        ownership={dashboardData.ownership}
        nationalBenchmarks={dashboardData.national_benchmarks}
      />
    )
    expect(glanceHtml).toContain("Recorded Registry Rows (All Statuses)")
    expect(glanceHtml).toContain("10,483")
    expect(glanceHtml).toContain("Who Owns Recorded Facilities (All Statuses)")
  })
})
