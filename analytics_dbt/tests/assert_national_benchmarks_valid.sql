-- Validate national context seed completeness and derived benchmark bounds.
with checks as (
    select
        'stg_national_health_context_row_count' as check_name,
        count(*)::double as observed_value
    from {{ ref('stg_national_health_context') }}
    having count(*) != 11

    union all

    select
        'mart_national_benchmarks_row_count' as check_name,
        count(*)::double as observed_value
    from {{ ref('mart_national_benchmarks') }}
    having count(*) != 1

    union all

    select
        'mart_national_benchmarks_kmfl_facility_mismatch' as check_name,
        kmfl_total_facilities::double as observed_value
    from {{ ref('mart_national_benchmarks') }}
    where kmfl_total_facilities != 10483

    union all

    select
        'mart_national_benchmarks_invalid_ratios_or_values' as check_name,
        beds_per_1k_pop_2026::double as observed_value
    from {{ ref('mart_national_benchmarks') }}
    where population_projection_2026 <= 0
        or beds_per_1k_pop_2026 <= 0
        or cots_per_1k_pop_2026 <= 0
        or beds_and_cots_per_1k_pop_2026 <= beds_per_1k_pop_2026
        or hypertension_cases_2025 <= 0
        or cancer_annual_new_cases_est <= 0
        or combined_public_health_spending_ksh_bn_2025_26 <= 0
)

select *
from checks
