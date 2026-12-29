// Client-side loader, filter/sort/pagination engine, and CSV exporter for the
// committed static facilities snapshot (frontend/src/data/snapshot/facilities.json),
// imported as a Vite ?url asset so builds emit a content-hashed filename
// (/assets/facilities-<hash>.json) that can never go stale across deploys.
// Mirrors backend/data_loader.py (get_facilities & get_facilities_export).

import facilitiesSnapshotUrl from "../data/snapshot/facilities.json?url"

export const FACILITIES_DATA_URL = facilitiesSnapshotUrl

export const MAX_SEARCH_LENGTH = 100
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

export const FACILITY_KEYS = [
  "facility_code",
  "facility_name",
  "county",
  "district",
  "facility_category",
  "ownership_category",
  "beds",
  "operational_status",
]

export const FACILITY_EXPORT_HEADERS = [
  "Facility Code",
  "Facility Name",
  "County",
  "District",
  "Facility Category",
  "Ownership Category",
  "Beds",
  "Operational Status",
]

let cachedEntries = null
let inflightPromise = null

function cleanFilterValue(value) {
  if (value === null || value === undefined) return null
  const cleaned = String(value).trim().toLowerCase()
  return cleaned || null
}

function cleanSearchValue(value) {
  if (value === null || value === undefined) return null
  const cleaned = String(value).trim().toLowerCase()
  if (!cleaned) return null
  return cleaned.slice(0, MAX_SEARCH_LENGTH)
}

function parseBedsSortKey(value) {
  if (value === null || value === undefined) return -1
  if (typeof value === "string" && value.trim() === "") return -1
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : -1
}

function compareStrings(a, b) {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

export function hydrateFacilitiesSnapshot(payload) {
  if (
    !payload ||
    !Array.isArray(payload.columns) ||
    !Array.isArray(payload.rows)
  ) {
    throw new Error("Invalid facilities snapshot format.")
  }

  const colIndex = new Map(payload.columns.map((name, idx) => [name, idx]))
  for (const requiredKey of FACILITY_KEYS) {
    if (!colIndex.has(requiredKey)) {
      throw new Error(`Missing column "${requiredKey}" in facilities snapshot.`)
    }
  }

  const idxCode = colIndex.get("facility_code")
  const idxName = colIndex.get("facility_name")
  const idxCounty = colIndex.get("county")
  const idxDistrict = colIndex.get("district")
  const idxType = colIndex.get("facility_category")
  const idxOwnership = colIndex.get("ownership_category")
  const idxBeds = colIndex.get("beds")
  const idxStatus = colIndex.get("operational_status")

  return payload.rows.map((row) => {
    const facilityName = row[idxName] ?? ""
    const county = row[idxCounty] ?? ""
    const district = row[idxDistrict] ?? ""
    const facilityCategory = row[idxType] ?? ""
    const ownershipCategory = row[idxOwnership] ?? ""
    const beds = row[idxBeds] ?? ""
    const operationalStatus = row[idxStatus] ?? ""

    const record = {
      facility_code: row[idxCode] ?? "",
      facility_name: facilityName,
      county,
      district,
      facility_category: facilityCategory,
      ownership_category: ownershipCategory,
      beds,
      operational_status: operationalStatus,
    }

    return {
      record,
      nameRaw: String(facilityName),
      nameLower: String(facilityName).toLowerCase(),
      countyLower: String(county).trim().toLowerCase(),
      countySortLower: String(county).toLowerCase(),
      ownershipLower: String(ownershipCategory).trim().toLowerCase(),
      typeLower: String(facilityCategory).trim().toLowerCase(),
      statusLower: String(operationalStatus).trim().toLowerCase(),
      bedsSort: parseBedsSortKey(beds),
    }
  })
}

export function clearFacilitiesCache() {
  cachedEntries = null
  inflightPromise = null
}

export function fetchFacilitiesSnapshot(
  url = FACILITIES_DATA_URL,
  { fetchImpl = globalThis.fetch, useCache = true } = {}
) {
  if (useCache && cachedEntries) {
    return Promise.resolve(cachedEntries)
  }

  if (useCache && inflightPromise) {
    return inflightPromise
  }

  const request = Promise.resolve()
    .then(() => fetchImpl(url))
    .then((response) => {
      if (!response || !response.ok) {
        throw new Error(
          `Failed to load facilities snapshot (HTTP ${response?.status ?? "network"}).`
        )
      }
      return response.json()
    })
    .then((payload) => {
      const hydrated = hydrateFacilitiesSnapshot(payload)
      if (useCache) {
        cachedEntries = hydrated
      }
      return hydrated
    })
    .finally(() => {
      if (useCache && inflightPromise === request) {
        inflightPromise = null
      }
    })

  if (useCache) {
    inflightPromise = request
  }

  return request
}

export function filterFacilities(
  entries,
  { county = null, ownership = null, facility_type = null, status = null, search = null } = {}
) {
  const countyFilter = cleanFilterValue(county)
  const ownershipFilter = cleanFilterValue(ownership)
  const typeFilter = cleanFilterValue(facility_type)
  const statusFilter = cleanFilterValue(status)
  const searchFilter = cleanSearchValue(search)

  if (
    !countyFilter &&
    !ownershipFilter &&
    !typeFilter &&
    !statusFilter &&
    !searchFilter
  ) {
    return entries.slice()
  }

  return entries.filter((entry) => {
    if (countyFilter && entry.countyLower !== countyFilter) return false
    if (ownershipFilter && entry.ownershipLower !== ownershipFilter) return false
    if (typeFilter && entry.typeLower !== typeFilter) return false
    if (statusFilter && entry.statusLower !== statusFilter) return false
    if (searchFilter && !entry.nameLower.includes(searchFilter)) return false
    return true
  })
}

export function queryFacilities(
  entries,
  {
    county = null,
    ownership = null,
    facility_type = null,
    status = null,
    search = null,
    page = DEFAULT_PAGE,
    page_size = DEFAULT_PAGE_SIZE,
    sort_by = null,
    sort_dir = "asc",
  } = {}
) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || DEFAULT_PAGE)
  const safePageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number.parseInt(page_size, 10) || DEFAULT_PAGE_SIZE)
  )

  const filtered = filterFacilities(entries, {
    county,
    ownership,
    facility_type,
    status,
    search,
  })

  const normalizedSortBy = String(sort_by || "")
    .trim()
    .toLowerCase()
  const ascending =
    String(sort_dir || "asc")
      .trim()
      .toLowerCase() !== "desc"

  if (
    normalizedSortBy === "beds" ||
    normalizedSortBy === "facility_name" ||
    normalizedSortBy === "county"
  ) {
    filtered.sort((a, b) => {
      let primary
      if (normalizedSortBy === "beds") {
        primary = a.bedsSort - b.bedsSort
      } else if (normalizedSortBy === "facility_name") {
        primary = compareStrings(a.nameLower, b.nameLower)
      } else {
        primary = compareStrings(a.countySortLower, b.countySortLower)
      }

      if (primary !== 0) {
        return ascending ? primary : -primary
      }
      return compareStrings(a.nameRaw, b.nameRaw)
    })
  }

  const total = filtered.length
  const start = (safePage - 1) * safePageSize
  const end = start + safePageSize

  return {
    total,
    page: safePage,
    page_size: safePageSize,
    results: filtered.slice(start, end).map((entry) => entry.record),
  }
}

export function escapeCsvFormula(value) {
  if (
    typeof value === "string" &&
    value.length > 0 &&
    (value[0] === "=" ||
      value[0] === "+" ||
      value[0] === "-" ||
      value[0] === "@")
  ) {
    return `'${value}`
  }
  return value
}

function formatCsvField(key, rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === "") {
    return ""
  }

  let formatted
  if (key === "beds" && typeof rawValue === "number") {
    formatted = Number.isInteger(rawValue)
      ? rawValue.toFixed(1)
      : String(rawValue)
  } else {
    formatted = String(rawValue)
  }

  const safe = escapeCsvFormula(formatted)
  if (
    safe.includes(",") ||
    safe.includes('"') ||
    safe.includes("\n") ||
    safe.includes("\r")
  ) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function buildFacilitiesCsv(entries, filters = {}) {
  const filtered = filterFacilities(entries, filters)
  const lines = [FACILITY_EXPORT_HEADERS.join(",")]

  for (const entry of filtered) {
    const row = FACILITY_KEYS.map((key) =>
      formatCsvField(key, entry.record[key])
    )
    lines.push(row.join(","))
  }

  return `${lines.join("\n")}\n`
}

export function downloadFacilitiesCsv(
  entries,
  filters = {},
  filename = "kenya_health_facilities.csv"
) {
  const csv = buildFacilitiesCsv(entries, filters)
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
