# Data Dictionary: Kenya Health Facilities Dashboard

## Scope and Limitations Notice

This repository is a portfolio-stage public health analytics application built on static public Kenyan datasets. All composite scores (Service Coverage Score, Planning Priority Index, Health Need Index, and Need vs Access Gap Index) are heuristic planning signals for exploratory county comparison. They are non-clinical, non-diagnostic, and not deployed as an official Ministry of Health or county resource allocation system.

---

## 1. Source Datasets and Temporal Caveats

| Dataset File | Row Count | Grain | Primary Key | Source | Temporal / Structural Caveat |
| --- | ---: | --- | --- | --- | --- |
| `backend/data/cleaned_health_facilities_kenya.xlsx` | 10,483 | 1 row per health facility | `Facility Code` (0 nulls, 0 duplicates) | Cleaned Kenya Master Facility List (KMFL/MFL) extract | Static extract retaining legacy administrative columns (`Province`, `District`, `Division`) alongside 47 counties. Service flags are binary availability markers and do not reflect staffing, stockouts, equipment uptime, or quality of care. |
| `backend/data/county_population.csv` | 47 | 1 row per county | `county` (normalized) | Kenya National Bureau of Statistics (KNBS) 2019 Kenya Population and Housing Census | Total population sums to `47,564,296`. Using 2019 census denominators against a later facility snapshot and 2022 survey indicators introduces a multi-year temporal lag; per-100k rates may overstate current access in faster-growing counties. |
| `backend/data/kdhs_2022_county_indicators.csv` | 47 | 1 row per county | `county` (normalized) | Kenya Demographic and Health Survey (KDHS) 2022 Key Indicators Report (KNBS, MOH, ICF) | County survey estimates carry sample-size uncertainty not modeled in this dashboard. Source file labels Nairobi as `Nairobi City`; `stg_kdhs_2022` preserves `county_source` and normalizes `county` to `Nairobi` for cross-mart joins. |
| `analytics_dbt/data/seeds/national_health_context_2026.csv` | 11 | 1 row per national indicator | `indicator_id` (0 nulls, 0 duplicates) | KNBS 2019 Census, KNBS Economic Survey 2026, IARC GLOBOCAN 2024 (IARC estimate) | National-level reference benchmarks spanning 2019 census baseline, 2024 IARC cancer incidence estimate, 2025 infrastructure/disease counts, FY 2025/26 spending projections, and mid-2026 population projections. Not disaggregated to county level. |
| `frontend/src/data/county-cancer-data.json` | 47 | 1 row per county | `county` (normalized) | National Cancer Institute of Kenya (NaCaRe-KE 2020-2023 Breast Cancer Registry; Nov 2026 Government Cancer Treatment Centres Directory) | Frontend-bundled static JSON covering notified breast cancer cases (15.1% of national cancer cases) and listed public cancer treatment centres across all 47 counties. Low resident/diagnosis counts in several counties reflect limited local diagnostic and registry reporting capacity rather than absence of cancer. |

### County Name Normalization Rule

Both `backend/utils.py` (`normalize_county_name`) and `analytics_dbt/macros/normalize_county_name.sql` trim whitespace, collapse internal spaces, and map five non-standard names before title-casing:

| Source Variant (case-insensitive) | Canonical County Name |
| --- | --- |
| `TAITA/TAVETA` | `Taita Taveta` |
| `ELGEYO/MARAKWET` | `Elgeyo Marakwet` |
| `THARAKA-NITHI` | `Tharaka Nithi` |
| `NAIROBI CITY` | `Nairobi` |
| `MURANG'A` | `Murang'a` |

---

## 2. Analytics Lineage

```text
backend/data/cleaned_health_facilities_kenya.xlsx
    -> analytics_dbt/scripts/prepare_raw.py -> analytics_dbt/raw/facilities.csv
    -> staging.stg_facilities
backend/data/county_population.csv
    -> staging.stg_county_population
backend/data/kdhs_2022_county_indicators.csv
    -> staging.stg_kdhs_2022
analytics_dbt/data/seeds/national_health_context_2026.csv
    -> seed national_health_context_2026
    -> staging.stg_national_health_context

staging.*
    -> intermediate.int_county_facilities
    -> intermediate.int_county_access_density
    -> intermediate.int_county_operational_facilities (Operational Status = 'Operational', 9,531 rows)
    -> intermediate.int_county_operational_access_density
    -> intermediate.int_county_health_need
    -> marts.mart_county_summary
    -> marts.mart_service_gap
    -> marts.mart_health_need
    -> marts.mart_planning_priority (operational-only)
    -> marts.mart_need_access_gap (KDHS 2022 + operational-only)
    -> marts.mart_national_benchmarks

Parity check:
    backend/tests/test_dbt_parity.py compares DuckDB marts against backend/data_loader.py
    backend/tests/test_snapshot.py verifies frontend/src/data/snapshot/*.json matches backend/data_loader.py
```

---

## 3. Facility Inventory and Ownership Indicators

Mart (all recorded rows): `mart_county_summary` | Endpoints (all `10,483` recorded rows): `GET /summary`, `GET /counties`, `GET /ownership`, `GET /facility-types`, `GET /dashboard-data` (`summary`, `ownership`, `facility_types`, `counties`)

Operational counterpart (`9,531` rows where `Operational Status = 'Operational'`; `952` excluded): `int_county_operational_facilities` | Endpoints: `GET /operational/counties`, `GET /dashboard-data` (`operational_counties`), snapshot `operational-counties.json` — exposes the county count under `operational_facilities` rather than `total` so recorded and operational totals never share the same field name.

| Indicator | Numerator | Denominator | Unit | Source / Caveat |
| --- | --- | --- | --- | --- |
| `total_facilities` (recorded) / `operational_facilities` (operational) | Count of facility records in county (`COUNT(facility_code)`) | None (absolute count) | Facilities | Recorded `counties` sums to `10,483` nationally (all statuses); `operational_counties` sums to `9,531` (`Operational Status = 'Operational'`). |
| `public_facilities`, `private_facilities`, `faith_based_facilities`, `ngo_facilities`, `community_facilities`, `academic_facilities` | Count of facilities matching each `Ownership Category` in county | None (absolute count) | Facilities | Derived from grouped `Ownership Category` column (6 accepted values: `Public`, `Private`, `Faith-Based`, `NGO`, `Community`, `Academic`). |
| `public_share_pct` | `public_facilities * 100` | Sum of all 6 ownership counts (`ownership_total`) in county | Percent (`%`, 2 dp) | Measures public-sector share of facility count, not share of patient volume or bed capacity. |
| `private_share_pct` | `private_facilities * 100` | `ownership_total` in county | Percent (`%`, 2 dp) | High private share can reflect urban outpatient clinics rather than inpatient hospital capacity. |
| `faith_ngo_share_pct` | `(faith_based_facilities + ngo_facilities) * 100` | `ownership_total` in county | Percent (`%`, 2 dp) | Combines Faith-Based and NGO categories for the V3 ownership-risk model. |
| `total_beds`, `total_cots` | Sum of `Beds` / `Cots` across county facilities | None (absolute count) | Beds / Cots | Missing or non-numeric values coerce to `0`; under-reporting in source records lowers sums. |

---

## 4. Service Availability and Service-Gap Indicators

Mart (all recorded rows): `mart_service_gap` | Legacy endpoints (`10,483` recorded rows): `GET /services`, `GET /service-gap-score`, `GET /dashboard-data` (`services`, `service_gap_scores`)

Operational counterpart (`9,531` operational rows, used by dashboard views, map, quick-view modal, County Explorer, and printable reports): `int_county_operational_facilities` | Endpoints: `GET /operational/services`, `GET /operational/service-gap-score`, `GET /dashboard-data` (`operational_services`, `operational_service_gap_scores`), snapshot `operational-service-gap-score.json` (denominator field named `operational_facilities`).

Service availability is parsed as boolean `TRUE` when the source cell is boolean true, numeric `> 0`, or case-insensitive text in `{'true', 'yes', 'y', '1'}`.

| Indicator | Numerator | Denominator | Unit | Source / Caveat |
| --- | --- | --- | --- | --- |
| `fp_facilities` | Count of county facilities where `FP` (Family Planning) is available | None | Facilities | Binary facility-level flag; does not measure method mix or commodity stock. |
| `ipd_facilities` | Count of county facilities where `IPD` (Inpatient Department) is available | None | Facilities | Binary flag; does not differentiate small wards from referral hospitals. |
| `hbc_facilities` | Count of county facilities where `HBC` (Home-Based Care) is available | None | Facilities | Binary flag from legacy facility list. |
| `c_imci_facilities` | Count of county facilities where `C-IMCI` (Community Integrated Management of Childhood Illness) is available | None | Facilities | Binary flag; depends on reporting completeness in the source extract. |
| `art_facilities` | Count of county facilities where `ART` (Antiretroviral Therapy) is available | None | Facilities | Binary flag; does not measure active ART caseload or viral suppression. |
| `fp_coverage`, `ipd_coverage`, `hbc_coverage`, `c_imci_coverage`, `art_coverage` | `service_facilities * 100` | `total_facilities` (legacy) or `operational_facilities` (operational endpoints) | Percent (`%`, 1 dp) | Measures proportion of facilities in a county reporting that service, not population coverage. Dispensaries and small clinics naturally lower `ipd_coverage`. |
| `coverage_score` | `fp_coverage + ipd_coverage + hbc_coverage + c_imci_coverage + art_coverage` (using 1-dp rounded coverages) | `5` | Score (`0` to `100`, 1 dp) | Equal-weight mean of the five selected service percentages. Lower score means wider reported service gap. |

---

## 5. Population-Adjusted Access Density Indicators

Mart (all recorded rows): `mart_county_summary` (via `int_county_access_density`) | Legacy endpoints (`10,483` recorded rows): `GET /population`, `GET /access-density`

Operational counterpart (`9,531` operational rows, used by dashboard Access Density, map, quick-view modal, County Explorer, and printable reports): `int_county_operational_access_density` | Endpoint: `GET /operational/access-density`, snapshot `operational-access-density.json` (count field named `operational_facilities`).

| Indicator | Numerator | Denominator | Unit | Source / Caveat |
| --- | --- | --- | --- | --- |
| `population_2019` | County census population | None | People | KNBS 2019 Census; national total `47,564,296`. |
| `households_2019` | County census households | None | Households | KNBS 2019 Census. |
| `area_km2` | County land area | None | `km^2` | KNBS 2019 Census. |
| `density_per_km2` | `population_2019` | `area_km2` | People per `km^2` | Taken from `county_population.csv`. Does not reflect intra-county urban/rural clustering. |
| `facilities_per_100k_population` | `total_facilities * 100,000` (legacy) or `operational_facilities * 100,000` (operational) | `population_2019` | Facilities per 100,000 people (2 dp) | Unweighted by facility level, operating hours, or geographic distance. |
| `public_facilities_per_100k_population` | `public_facilities * 100,000` | `population_2019` | Public facilities per 100,000 people (2 dp) | Proxy for public-sector physical footprint only. |
| `art_facilities_per_100k_population` | `art_facilities * 100,000` | `population_2019` | ART facilities per 100,000 people (2 dp) | Uses total county population rather than people living with HIV (PLHIV) as denominator because county PLHIV denominators are not in this repository. |

---

## 6. KDHS 2022 Indicators and V4 Health Need Index

Mart: `mart_health_need` | Endpoints: `GET /kdhs-indicators`, `GET /health-need-index`, `GET /county-health-needs`

### Source KDHS 2022 Input Metrics

| Indicator | Numerator (KDHS Definition) | Denominator (KDHS Definition) | Unit | KDHS 2022 Source Table |
| --- | --- | --- | --- | --- |
| `teenage_pregnancy_pct` | Women age 15-19 who have ever been pregnant | All surveyed women age 15-19 in county | Percent (`%`) | Table 6C |
| `modern_contraceptive_use_pct` | Currently married women age 15-49 using any modern contraceptive method | Currently married women age 15-49 in county | Percent (`%`) | Table 8C |
| `unmet_need_family_planning_pct` | Currently married women age 15-49 with unmet need for spacing or limiting births | Currently married women age 15-49 in county | Percent (`%`) | Table 9C |
| `anc_4plus_visits_pct` | Women with 4 or more antenatal care visits for most recent live birth | Women with a live birth in the reference period in county | Percent (`%`) | Table 10C |
| `skilled_delivery_pct` | Live births delivered by a skilled provider | All live births in the reference period in county | Percent (`%`) | Table 10C |
| `facility_delivery_pct` | Live births delivered in a health facility | All live births in the reference period in county | Percent (`%`) | Table 10C |
| `fully_vaccinated_basic_pct` | Children age 12-23 months who received all basic antigens | Children age 12-23 months in county | Percent (`%`) | Table 11C |

### Derived V4 Health Need Scores

| Indicator | Formula / Rule | Unit | Limitations |
| --- | --- | --- | --- |
| `teenage_pregnancy_risk` | `teenage_pregnancy_pct` (clamped `0..100`, 2 dp) | Score (`0-100`) | Heuristic component; higher means higher need. |
| `family_planning_need_risk` | `unmet_need_family_planning_pct * 0.60 + (100 - modern_contraceptive_use_pct) * 0.40` (clamped `0..100`, 2 dp) | Score (`0-100`) | Heuristic weights (`60/40`). |
| `maternal_care_gap_risk` | `(100 - anc_4plus_visits_pct) * 0.35 + (100 - skilled_delivery_pct) * 0.35 + (100 - facility_delivery_pct) * 0.30` (clamped `0..100`, 2 dp) | Score (`0-100`) | Heuristic weights (`35/35/30`). |
| `child_immunization_gap_risk` | `100 - fully_vaccinated_basic_pct` (clamped `0..100`, 2 dp) | Score (`0-100`) | Basic antigens only; excludes newer or age-appropriate vaccines. |
| `health_need_score` | `teenage_pregnancy_risk_raw * 0.15 + family_planning_need_risk_raw * 0.25 + maternal_care_gap_risk_raw * 0.40 + child_immunization_gap_risk_raw * 0.20` (clamped `0..100`, 2 dp) | Score (`0-100`) | Computed from unrounded component risks. Does not include mortality, malaria, HIV prevalence, or NCD burden. |
| `health_need_level` | `>= 60`: `High Health Need`; `>= 35`: `Moderate Health Need`; `< 35`: `Lower Health Need` | Category | Fixed dashboard cutoffs for visual grouping. |

---

## 7. V3 County Planning Priority Index

Mart: `mart_planning_priority` | Endpoint: `GET /planning-priority-index`

Defaults strictly to facilities listed as `Operational` (`9,531` rows; excludes `952` non-operational rows: `527` Not-Operational, `401` Pending Opening, `24` Unknown) in the undated legacy KMFL extract paired with KNBS 2019 population figures.

| Indicator | Formula / Rule | Unit | Limitations |
| --- | --- | --- | --- |
| `access_risk` | `facility_density_risk * 0.50 + public_facility_risk * 0.30 + art_facility_risk * 0.20` using operational facilities only. Linear risk thresholds: operational facilities/100k (`<=15` -> `100`, `>=30` -> `0`); operational public facilities/100k (`<=8` -> `100`, `>=18` -> `0`); operational ART facilities/100k (`=0` -> `100`, `>=5` -> `0`). Forced to `100` if `operational_facilities = 0`. | Score (`0-100`, 2 dp) | Thresholds are planning heuristics, not WHO or MOH statutory norms. |
| `service_risk` | `100 - coverage_score` computed across operational facilities (neutral `50` if missing; forced `100` if `operational_facilities = 0`). | Score (`0-100`, 2 dp) | Inherits binary service-flag limitations. |
| `ownership_risk` | `MAX(public_dependence_risk, private_concentration_risk, faith_ngo_dependence_risk)` across operational facilities. Public share `<60%` -> `0`, `>=85%` -> `100`; Private share `<50%` -> `0`, `>=75%` -> `100`; Faith+NGO share `<20%` -> `0`, `>=40%` -> `70` (linear between bounds; neutral `50` if missing). | Score (`0-100`, 2 dp) | Flags structural concentration rather than provider quality. |
| `population_pressure` | `population_size_percentile * 0.60 + population_density_percentile * 0.40`, where each percentile is `(RANK_MIN - 1) / (N - 1) * 100` across the 47 counties. | Score (`0-100`, 2 dp) | Relative rank among the 47 counties; changes if the reference set changes. |
| `priority_score` | `access_risk * 0.40 + service_risk * 0.30 + ownership_risk * 0.20 + population_pressure * 0.10` (clamped `0..100`, 2 dp; floored at `85` if `operational_facilities = 0`). | Score (`0-100`, 2 dp) | Heuristic composite for screening and comparison only. Does not include KDHS 2022 health-need data, medicine stock, staffing, affordability, or patient utilization. |
| `priority_level` | `>= 70`: `High`; `>= 40`: `Medium`; `< 40`: `Low` | Category | Fixed dashboard cutoffs. |
| `national_rank` | `ROW_NUMBER()` ordered by `priority_score DESC, county ASC` | Integer (`1-47`) | Relative ranking within the 47 counties. |

---

## 8. V5 Need vs Access Gap Index

Mart: `mart_need_access_gap` | Endpoint: `GET /need-access-gap-index`

Combines unchanged KDHS 2022 county health-need indicators (`40%`) with facility-derived access weakness (`30%`), service gap (`20%`), and planning priority (`10%`) computed strictly across facilities listed as `Operational` (`9,531` rows; excludes `952` non-operational rows: `527` Not-Operational, `401` Pending Opening, `24` Unknown).

**Double-counting note:** Operational facility access and service coverage enter `need_access_gap_score` **both directly** (`access_weakness_risk` at `30%`, `service_gap_risk` at `20%`) **and indirectly through `planning_priority_risk` (`10%`)**, because `priority_score` itself weights operational access risk at `40%` (`+4%` effective indirect weight) and operational service risk at `30%` (`+3%` effective indirect weight).

| Indicator | Formula / Rule | Unit | Limitations |
| --- | --- | --- | --- |
| `health_need_risk` | `health_need_score` clamped to `0..100` (2 dp) | Score (`0-100`) | Derived from KDHS 2022 indicators (unchanged). |
| `access_weakness_risk` | `100 - ((facilities_per_100k_population - min_access) / (max_access - min_access) * 100)` across all 47 counties using operational facilities only (`int_county_operational_access_density`; bounds `8.53` Mandera to `55.59` Nyeri; clamped `0..100`, 2 dp; `0` if missing or zero range). | Score (`0-100`) | Min-max scaling is sensitive to national outliers; the lowest-density county always scores `100` and highest scores `0`. |
| `service_gap_risk` | `100 - coverage_score` using operational facilities only (`int_county_operational_facilities`; clamped `0..100`, 2 dp; `0` if missing). | Score (`0-100`) | Depends on the 5 selected service flags only. |
| `planning_priority_risk` | `priority_score` from `mart_planning_priority` (operational facilities only), clamped to `0..100` (2 dp). | Score (`0-100`) | Reuses V3 `priority_score`, so access and service coverage enter `need_access_gap_score` both directly (`30%` / `20%`) and indirectly through planning priority (`10%`, which weights access `40%` and service `30%`). |
| `need_access_gap_score` | `health_need_risk * 0.40 + access_weakness_risk * 0.30 + service_gap_risk * 0.20 + planning_priority_risk * 0.10` (2 dp). | Score (`0-100`) | Heuristic screening signal; not a causal estimate of unmet clinical demand. |
| `gap_level` | `>= 70`: `High Gap Concern`; `>= 40`: `Moderate Gap Concern`; `< 40`: `Lower Gap Concern` | Category | Fixed dashboard cutoffs (unchanged). |

---

## 9. National Health Context Benchmarks (Phase 2)

Mart: `mart_national_benchmarks` (via seed `national_health_context_2026` and staging view `stg_national_health_context`) | Endpoint: `GET /dashboard-data` (`national_benchmarks`)

| Indicator | Numerator / Formula | Denominator | Unit | Source / Caveat |
| --- | --- | --- | --- | --- |
| `population_projection_2026` | Mid-2026 national population projection (`54,227,015`) | None | People | KNBS. Used as modern denominator for national bed, disease, and spending benchmarks. |
| `population_census_2019_baseline` | 2019 national census baseline (`47,600,000`) | None | People | KNBS 2019 Census rounded national total; 47-county sum in `mart_county_summary` is `47,564,296`. |
| `beds_per_1k_pop_2026` | `knbs_total_hospital_beds_2025 * 1,000` (`106,300 * 1,000`) | `population_projection_2026` | Beds per 1,000 people (2 dp) | KNBS Economic Survey 2026 (+5.0% YoY). National benchmark; county-level bed registries remain incomplete. |
| `cots_per_1k_pop_2026` | `knbs_total_hospital_cots_2025 * 1,000` (`12,200 * 1,000`) | `population_projection_2026` | Cots per 1,000 people (2 dp) | KNBS Economic Survey 2026 (+8.3% YoY). |
| `beds_and_cots_per_1k_pop_2026` | `(knbs_total_hospital_beds_2025 + knbs_total_hospital_cots_2025) * 1,000` | `population_projection_2026` | Beds and cots per 1,000 people (2 dp) | Combined national inpatient capacity ratio. |
| `knbs_referral_facilities_l4_to_l6_2025` | `facilities_level_4 + facilities_level_5 + facilities_level_6` (`1,188 + 37 + 7`) | None | Facilities | KNBS Economic Survey 2026 referral hospital tier counts alongside existing KMFL total (`10,483`). |
| `hypertension_cases_per_100k_pop_2026` | `hypertension_cases_2025 * 100,000` (`1,562,124 * 100,000`) | `population_projection_2026` | Cases per 100,000 people (2 dp) | KNBS Economic Survey 2026 (up from `1,405,298` in 2021). Reflects reported cases, not full community prevalence. |
| `cancer_new_cases_per_100k_pop_2026` | `cancer_annual_new_cases_est * 100,000` (`35,867 * 100,000`) | `population_projection_2026` | New cases per 100,000 people (2 dp) | 2024 **IARC estimate** (not a National Cancer Registry figure). Source: IARC GLOBOCAN 2024 Kenya fact sheet (https://gco.iarc.who.int/today/en/fact-sheets-populations/404/kenya). |
| `combined_public_health_spending_ksh_bn_2025_26` | `national_health_spending_ksh_bn_2025_26 + county_health_spending_ksh_bn_2025_26` (`150.9 + 133.4`) | None | KSh billions (2 dp) | KNBS Economic Survey 2026 projections (+22.8% national YoY, +23.3% county YoY). |
| `public_health_spending_per_capita_ksh_2026` | `combined_public_health_spending_ksh_bn_2025_26 * 1,000,000,000` | `population_projection_2026` | KSh per person (2 dp) | Indicative projected public spending per projected resident. |

---

## 10. County Cancer Registry and Treatment Centres (NCI-Kenya)

Dataset: `frontend/src/data/county-cancer-data.json` (frontend static JSON; surfaced in the Dashboard County Cancer section, County Quick-View Modal, County Explorer, and County Map).

| Field | Definition | Unit | Source / Caveat |
| --- | --- | --- | --- |
| `breast_cancer_resident_cases_2020_2023` | Notified breast cancer cases attributed to patients residing in the county (`2020-2023`) | Cases (integer) | NCI-Kenya NaCaRe-KE 2020-2023 Breast Cancer Registry (`4,204` county-matched resident cases + `20` non-resident + `600` missing residence = `4,824` total notified). |
| `breast_cancer_resident_cases_per_100k` | `breast_cancer_resident_cases_2020_2023 * 100,000 / population_2019` | Cases per 100,000 people (2 dp) | Uses KNBS 2019 county census population as denominator for comparability with access density. |
| `breast_cancer_diagnosed_in_county_2020_2023` | Breast cancer cases diagnosed at reporting hospitals physically located in the county (`2020-2023`) | Cases (integer) | Sums to `4,824` across `22` diagnosing counties. Referral hubs (e.g., Nairobi, Uasin Gishu, Bomet) record cases from neighboring counties; `0` means no participating diagnosing hospital reported cases, not zero cancer incidence. |
| `breast_cancer_by_year` | Annual breakdown of resident cases (`2020`, `2021`, `2022`, `2023`) | Object of integers | Reflects registry onboarding ramp-up as well as case notifications. |
| `public_cancer_centres` | Listed government cancer treatment centres in the county | Array of hospital names | NCI-Kenya Government Cancer Treatment Centres Directory (Nov 2026); `13` counties have at least one listed public cancer centre, `34` do not. |
| `has_public_cancer_centre` | `true` when `public_cancer_centres` is non-empty | Boolean | Covers listed public centres only; excludes private oncology clinics. |

---

## 11. Known Data and Architectural Limitations

1. **Temporal alignment:** Facility records, KNBS 2019 population counts, KDHS 2022 survey indicators, NCI-Kenya 2020-2023 cancer notifications, and KNBS 2025/2026 national benchmarks come from different reference years.
2. **Facility capacity omitted from density:** A dispensary and a Level 5 referral hospital each count as `1` facility in `facilities_per_100k_population`.
3. **County naming difference across legacy API responses:** `GET /counties`, `GET /access-density`, and `GET /planning-priority-index` return `Nairobi`, while `GET /county-health-needs` and `GET /need-access-gap-index` retain `Nairobi City` from `kdhs_2022_county_indicators.csv`. All `analytics_dbt` marts standardize `county` to `Nairobi` and preserve `county_source` where applicable.
4. **Floating-point tie rounding:** Python `round()` uses round-half-to-even while DuckDB `round()` uses round-half-away-from-zero. `backend/tests/test_dbt_parity.py` enforces tight numeric tolerances (`<= 0.02` on composite scores) and exact category parity across all 47 counties.
5. **No live DHIS2/KHIS API connection:** All files in `backend/data/` are static snapshots bundled in the repository and served to the frontend via prebuilt JSON snapshots (`backend/build_snapshot.py`) for aggregate views, with FastAPI handling live facility search and CSV export.
6. **Cancer dataset scope and location:** `frontend/src/data/county-cancer-data.json` covers notified breast cancer cases (15.1% of national cancer cases; 68.6% diagnosed at Stage III/IV) and listed public cancer centres, and is currently bundled in the frontend rather than exposed as a backend FastAPI endpoint or dbt mart.
7. **Comparison “Similar” thresholds are display rules, not statistical significance tests:** In County Explorer (`CountyComparisonTool`, `CountyInsightBrief`) and the printable comparison report (`countyComparisonReport.js`), differences under `2.0` percentage points / score points (service coverage, KDHS percentages, and `0-100` index scores), `1.0` per 100k (total and public operational facility density), or `0.3` per 100k (ART operational facility density) are labelled **Similar** with both values and the numeric gap shown. These cutoffs are heuristic UI display rules to avoid overstating minor differences, not formal tests of statistical significance or sampling error.
