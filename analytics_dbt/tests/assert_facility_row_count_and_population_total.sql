with checks as (
    select
        'stg_facilities_row_count' as check_name,
        count(*)::bigint as observed_value,
        10483::bigint as expected_value
    from {{ ref('stg_facilities') }}

    union all

    select
        'mart_county_summary_facility_sum',
        sum(total_facilities)::bigint,
        10483::bigint
    from {{ ref('mart_county_summary') }}

    union all

    select
        'mart_county_summary_population_sum',
        sum(population_2019)::bigint,
        47564296::bigint
    from {{ ref('mart_county_summary') }}
)

select *
from checks
where observed_value != expected_value
