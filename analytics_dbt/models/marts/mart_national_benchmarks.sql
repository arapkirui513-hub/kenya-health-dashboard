-- National health benchmarks combining KNBS 2026 context indicators with existing KMFL facility counts.
with national_context as (
    select
        max(case when indicator_id = 'pop_projection_2026' then value end) as population_projection_2026,
        max(case when indicator_id = 'pop_census_2019_baseline' then value end) as population_census_2019_baseline,
        max(case when indicator_id = 'hospital_beds_total' then value end) as knbs_total_hospital_beds_2025,
        max(case when indicator_id = 'hospital_cots_total' then value end) as knbs_total_hospital_cots_2025,
        max(case when indicator_id = 'facilities_level_4' then value end) as knbs_level_4_facilities_2025,
        max(case when indicator_id = 'facilities_level_5' then value end) as knbs_level_5_facilities_2025,
        max(case when indicator_id = 'facilities_level_6' then value end) as knbs_level_6_facilities_2025,
        max(case when indicator_id = 'hypertension_cases' then value end) as hypertension_cases_2025,
        max(case when indicator_id = 'cancer_annual_new_cases' then value end) as cancer_annual_new_cases_est,
        max(case when indicator_id = 'health_spending_national' then value end) as national_health_spending_ksh_bn_2025_26,
        max(case when indicator_id = 'health_spending_county' then value end) as county_health_spending_ksh_bn_2025_26
    from {{ ref('stg_national_health_context') }}
),

existing_facilities as (
    select
        count(*)::integer as county_count,
        sum(total_facilities)::bigint as kmfl_total_facilities,
        sum(public_facilities)::bigint as kmfl_public_facilities,
        sum(private_facilities)::bigint as kmfl_private_facilities,
        sum(faith_based_facilities)::bigint as kmfl_faith_based_facilities,
        sum(ngo_facilities)::bigint as kmfl_ngo_facilities,
        sum(community_facilities)::bigint as kmfl_community_facilities,
        sum(academic_facilities)::bigint as kmfl_academic_facilities,
        sum(total_beds)::bigint as kmfl_reported_beds,
        sum(total_cots)::bigint as kmfl_reported_cots,
        sum(population_2019)::bigint as census_2019_county_population_sum
    from {{ ref('mart_county_summary') }}
)

select
    'Kenya National' as benchmark_scope,
    f.county_count,

    -- Population denominators (2019 census baseline and mid-2026 KNBS projection)
    c.population_projection_2026::bigint as population_projection_2026,
    c.population_census_2019_baseline::bigint as population_census_2019_baseline,
    f.census_2019_county_population_sum,
    round(
        (c.population_projection_2026 - c.population_census_2019_baseline) * 100.0
        / c.population_census_2019_baseline,
        2
    ) as population_growth_2019_to_2026_pct,

    -- Existing KMFL facility inventory totals alongside KNBS 2025 referral tier counts
    f.kmfl_total_facilities,
    f.kmfl_public_facilities,
    f.kmfl_private_facilities,
    f.kmfl_faith_based_facilities,
    f.kmfl_ngo_facilities,
    f.kmfl_community_facilities,
    f.kmfl_academic_facilities,
    f.kmfl_reported_beds,
    f.kmfl_reported_cots,
    c.knbs_level_4_facilities_2025::bigint as knbs_level_4_facilities_2025,
    c.knbs_level_5_facilities_2025::bigint as knbs_level_5_facilities_2025,
    c.knbs_level_6_facilities_2025::bigint as knbs_level_6_facilities_2025,
    (
        c.knbs_level_4_facilities_2025
        + c.knbs_level_5_facilities_2025
        + c.knbs_level_6_facilities_2025
    )::bigint as knbs_referral_facilities_l4_to_l6_2025,

    -- National inpatient bed and cot capacity ratios per 1,000 people (2026 population projection)
    c.knbs_total_hospital_beds_2025::bigint as knbs_total_hospital_beds_2025,
    c.knbs_total_hospital_cots_2025::bigint as knbs_total_hospital_cots_2025,
    (c.knbs_total_hospital_beds_2025 + c.knbs_total_hospital_cots_2025)::bigint as knbs_total_beds_and_cots_2025,
    round(c.knbs_total_hospital_beds_2025 * 1000.0 / c.population_projection_2026, 2) as beds_per_1k_pop_2026,
    round(c.knbs_total_hospital_cots_2025 * 1000.0 / c.population_projection_2026, 2) as cots_per_1k_pop_2026,
    round(
        (c.knbs_total_hospital_beds_2025 + c.knbs_total_hospital_cots_2025) * 1000.0
        / c.population_projection_2026,
        2
    ) as beds_and_cots_per_1k_pop_2026,
    round(c.knbs_total_hospital_beds_2025 * 1000.0 / c.population_census_2019_baseline, 2) as beds_per_1k_pop_2019_baseline,
    round(f.kmfl_reported_beds * 1000.0 / c.population_projection_2026, 2) as kmfl_beds_per_1k_pop_2026,

    -- Facility density comparisons across 2019 census and 2026 projected population
    round(f.kmfl_total_facilities * 100000.0 / f.census_2019_county_population_sum, 2) as kmfl_facilities_per_100k_pop_2019,
    round(f.kmfl_total_facilities * 100000.0 / c.population_projection_2026, 2) as kmfl_facilities_per_100k_pop_2026,
    round(
        (
            c.knbs_level_4_facilities_2025
            + c.knbs_level_5_facilities_2025
            + c.knbs_level_6_facilities_2025
        ) * 1000000.0 / c.population_projection_2026,
        2
    ) as knbs_referral_facilities_per_1m_pop_2026,

    -- National non-communicable disease burden indicators
    c.hypertension_cases_2025::bigint as hypertension_cases_2025,
    round(c.hypertension_cases_2025 * 100000.0 / c.population_projection_2026, 2) as hypertension_cases_per_100k_pop_2026,
    c.cancer_annual_new_cases_est::bigint as cancer_annual_new_cases_est,
    round(c.cancer_annual_new_cases_est * 100000.0 / c.population_projection_2026, 2) as cancer_new_cases_per_100k_pop_2026,

    -- National and county public health spending projections (FY 2025/26)
    round(c.national_health_spending_ksh_bn_2025_26, 2) as national_health_spending_ksh_bn_2025_26,
    round(c.county_health_spending_ksh_bn_2025_26, 2) as county_health_spending_ksh_bn_2025_26,
    round(
        c.national_health_spending_ksh_bn_2025_26 + c.county_health_spending_ksh_bn_2025_26,
        2
    ) as combined_public_health_spending_ksh_bn_2025_26,
    round(
        (c.national_health_spending_ksh_bn_2025_26 + c.county_health_spending_ksh_bn_2025_26)
        * 1000000000.0 / c.population_projection_2026,
        2
    ) as public_health_spending_per_capita_ksh_2026
from national_context as c
cross join existing_facilities as f
