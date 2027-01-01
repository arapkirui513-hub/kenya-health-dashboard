with counts as (
    select 'stg_county_population' as model_name, count(*) as row_count from {{ ref('stg_county_population') }}
    union all
    select 'stg_kdhs_2022', count(*) from {{ ref('stg_kdhs_2022') }}
    union all
    select 'int_county_operational_facilities', count(*) from {{ ref('int_county_operational_facilities') }}
    union all
    select 'int_county_operational_access_density', count(*) from {{ ref('int_county_operational_access_density') }}
    union all
    select 'mart_county_summary', count(*) from {{ ref('mart_county_summary') }}
    union all
    select 'mart_service_gap', count(*) from {{ ref('mart_service_gap') }}
    union all
    select 'mart_health_need', count(*) from {{ ref('mart_health_need') }}
    union all
    select 'mart_planning_priority', count(*) from {{ ref('mart_planning_priority') }}
    union all
    select 'mart_need_access_gap', count(*) from {{ ref('mart_need_access_gap') }}
)

select *
from counts
where row_count != 47
