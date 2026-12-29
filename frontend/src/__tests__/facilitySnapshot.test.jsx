import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router-dom"
import AppHeader from "../components/AppHeader"
import FacilityFinderSection from "../components/FacilityFinderSection"
import {
  buildFacilitiesCsv,
  clearFacilitiesCache,
  escapeCsvFormula,
  fetchFacilitiesSnapshot,
  hydrateFacilitiesSnapshot,
  queryFacilities,
} from "../utils/facilityQuery"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SNAPSHOT_PATH = path.resolve(
  __dirname,
  "../../public/data/facilities.json"
)
const COMMITTED_PAYLOAD = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"))
const COMMITTED_ENTRIES = hydrateFacilitiesSnapshot(COMMITTED_PAYLOAD)

describe("Static facilities snapshot query & CSV parity (D-4)", () => {
  it("hydrates all 10,483 committed facility rows cleanly", () => {
    expect(COMMITTED_ENTRIES).toHaveLength(10483)
    expect(COMMITTED_ENTRIES[0].record).toEqual({
      facility_code: 19224,
      facility_name: "Cdf Kiriari Dispensary",
      county: "Embu",
      district: "Manyatta",
      facility_category: "Dispensary",
      ownership_category: "Public",
      beds: 0,
      operational_status: "Operational",
    })
  })

  it("matches /facilities filtering, case-insensitivity, and pagination", () => {
    const mandera = queryFacilities(COMMITTED_ENTRIES, {
      county: "  mandera ",
      page: 1,
      page_size: 10,
    })
    expect(mandera.total).toBe(87)
    expect(mandera.page).toBe(1)
    expect(mandera.page_size).toBe(10)
    expect(mandera.results).toHaveLength(10)
    expect(mandera.results.every((r) => r.county === "Mandera")).toBe(true)

    const kenyatta = queryFacilities(COMMITTED_ENTRIES, {
      search: "Kenyatta",
      page: 1,
      page_size: 10,
    })
    expect(kenyatta.total).toBeGreaterThan(0)
    expect(
      kenyatta.results.every((r) =>
        r.facility_name.toLowerCase().includes("kenyatta")
      )
    ).toBe(true)

    const empty = queryFacilities(COMMITTED_ENTRIES, {
      search: "NONEXISTENT999",
      page: 1,
      page_size: 10,
    })
    expect(empty.total).toBe(0)
    expect(empty.results).toEqual([])

    const combined = queryFacilities(COMMITTED_ENTRIES, {
      county: "Nairobi",
      ownership: "Public",
      facility_type: "Hospital",
      page: 1,
      page_size: 20,
    })
    expect(combined.total).toBeGreaterThan(0)
    expect(
      combined.results.every(
        (r) =>
          r.county === "Nairobi" &&
          r.ownership_category === "Public" &&
          r.facility_category === "Hospital"
      )
    ).toBe(true)
  })

  it("matches /facilities sorting including numeric beds and missing-bed placement", () => {
    const byBedsDesc = queryFacilities(COMMITTED_ENTRIES, {
      county: "Mandera",
      sort_by: "beds",
      sort_dir: "desc",
      page: 1,
      page_size: 10,
    })
    const bedsDesc = byBedsDesc.results.map((r) => Number(r.beds))
    for (let i = 1; i < bedsDesc.length; i += 1) {
      expect(bedsDesc[i]).toBeLessThanOrEqual(bedsDesc[i - 1])
    }

    const byBedsAsc = queryFacilities(COMMITTED_ENTRIES, {
      sort_by: "beds",
      sort_dir: "asc",
      page: 1,
      page_size: 100,
    })
    // 87 facilities have blank beds, which sort before 0 (as -1), matching pandas
    expect(byBedsAsc.results[0].beds).toBe("")
    expect(byBedsAsc.results[86].beds).toBe("")
    expect(byBedsAsc.results[87].beds).toBe(0)

    const byNameDesc = queryFacilities(COMMITTED_ENTRIES, {
      county: "Bomet",
      sort_by: "facility_name",
      sort_dir: "desc",
      page: 1,
      page_size: 15,
    })
    for (let i = 1; i < byNameDesc.results.length; i += 1) {
      expect(
        byNameDesc.results[i - 1].facility_name.toLowerCase() >=
          byNameDesc.results[i].facility_name.toLowerCase()
      ).toBe(true)
    }

    const byCountyAsc = queryFacilities(COMMITTED_ENTRIES, {
      sort_by: "county",
      sort_dir: "asc",
      page: 1,
      page_size: 10,
    })
    expect(byCountyAsc.results[0].county).toBe("Baringo")
  })

  it("matches /facilities/export CSV headers, formatting, quoting, and formula escaping", () => {
    const csv = buildFacilitiesCsv(COMMITTED_ENTRIES, { county: "Mandera" })
    const lines = csv.trimEnd().split("\n")

    expect(lines[0]).toBe(
      "Facility Code,Facility Name,County,District,Facility Category,Ownership Category,Beds,Operational Status"
    )
    expect(lines).toHaveLength(88) // header + 87 Mandera rows
    expect(lines[1]).toBe(
      "16294,Alnas Medical Clinic,Mandera,Mandera East,Clinic,Private,0.0,Operational"
    )

    expect(escapeCsvFormula("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)")
    expect(escapeCsvFormula("+123")).toBe("'+123")
    expect(escapeCsvFormula("-123")).toBe("'-123")
    expect(escapeCsvFormula("@cmd")).toBe("'@cmd")
    expect(escapeCsvFormula("Normal Clinic")).toBe("Normal Clinic")

    const synthetic = hydrateFacilitiesSnapshot({
      columns: COMMITTED_PAYLOAD.columns,
      rows: [
        [1, '=Bad, "Clinic"', "Nairobi", "Westlands", "Clinic", "Private", "", "Operational"],
      ],
    })
    const syntheticCsv = buildFacilitiesCsv(synthetic)
    expect(syntheticCsv).toBe(
      'Facility Code,Facility Name,County,District,Facility Category,Ownership Category,Beds,Operational Status\n1,"\'=Bad, ""Clinic""",Nairobi,Westlands,Clinic,Private,,Operational\n'
    )
  })
})

describe("fetchFacilitiesSnapshot caching and retry behavior (D-4)", () => {
  it("retries cleanly after a failed fetch instead of caching rejections", async () => {
    clearFacilitiesCache()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          columns: COMMITTED_PAYLOAD.columns,
          rows: COMMITTED_PAYLOAD.rows.slice(0, 3),
        }),
      })

    await expect(
      fetchFacilitiesSnapshot("/data/facilities.json", { fetchImpl: fetchMock })
    ).rejects.toThrow("HTTP 503")

    const second = await fetchFacilitiesSnapshot("/data/facilities.json", {
      fetchImpl: fetchMock,
    })
    expect(second).toHaveLength(3)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    // Subsequent call uses cache
    const cached = await fetchFacilitiesSnapshot("/data/facilities.json", {
      fetchImpl: fetchMock,
    })
    expect(cached).toBe(second)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    clearFacilitiesCache()
  })

  it("rejects malformed snapshot payloads", async () => {
    clearFacilitiesCache()
    const badFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ unexpected: true }),
    })

    await expect(
      fetchFacilitiesSnapshot("/data/facilities.json", { fetchImpl: badFetch })
    ).rejects.toThrow("Invalid facilities snapshot format")
    clearFacilitiesCache()
  })
})

describe("FacilityFinderSection loading copy and date-not-recorded provenance (D-4)", () => {
  it("shows static snapshot loading state and never implies the facility list is current", () => {
    const html = renderToStaticMarkup(
      <FacilityFinderSection
        sectionRef={{ current: null }}
        counties={[{ county: "Mandera" }]}
        ownership={[{ category: "Public" }]}
        facilityTypes={[{ category: "Hospital" }]}
        visible={true}
        onMakeVisible={() => {}}
        selectedCounty=""
        onCountyChange={() => {}}
      />
    )

    expect(html).toContain("Loading static facility list...")
    expect(html).toContain(
      "Loading recorded health facilities from the static snapshot..."
    )
    expect(html).not.toContain("waking up")
    expect(html).not.toContain("live facility")
  })

  it("preserves the 'Facility list: date not recorded' provenance note in AppHeader", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <AppHeader title="Test" subtitle="Test" />
      </MemoryRouter>
    )

    expect(html).toContain("Facility list: date not recorded")
  })
})
