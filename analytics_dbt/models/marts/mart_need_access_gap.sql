-- V5 Need vs Access Gap Index aligned to facilities strictly listed as Operational
-- (9,531 rows; excludes 952 non-operational rows) paired with unchanged KDHS 2022 health need.
with joined as (
    select
        h.county,
        h.county_source,
        h.health_need_score,
        a.facilities_per_100k_population,
        s.coverage_score,
        p.priority_score,
        min(a.facilities_per_100k_population) over () as min_access,
        max(a.facilities_per_100k_population) over () as max_access
    from {{ ref('mart_health_need') }} as h
    inner join {{ ref('int_county_operational_access_density') }} as a
        on h.county = a.county
    inner join {{ ref('int_county_operational_facilities') }} as s
        on h.county = s.county
    inner join {{ ref('mart_planning_priority') }} as p
        on h.county = p.county
),

components as (
    select
        county,
        county_source,
        health_need_score,
        facilities_per_100k_population,
        coverage_score,
        priority_score,
        round(least(100.0, greatest(0.0, health_need_score)), 2) as health_need_risk,
        case
            when facilities_per_100k_population is null or max_access = min_access then 0.0
            else round(
                least(
                    100.0,
                    greatest(
                        0.0,
                        100.0 - (((facilities_per_100k_population - min_access) / (max_access - min_access)) * 100.0)
                    )
                ),
                2
            )
        end as access_weakness_risk,
        case
            when coverage_score is null then 0.0
            else round(least(100.0, greatest(0.0, 100.0 - coverage_score)), 2)
        end as service_gap_risk,
        round(least(100.0, greatest(0.0, priority_score)), 2) as planning_priority_risk
    from joined
),

scored as (
    select
        *,
        round(
            (health_need_risk * 0.40)
            + (access_weakness_risk * 0.30)
            + (service_gap_risk * 0.20)
            + (planning_priority_risk * 0.10),
            2
        ) as need_access_gap_score
    from components
)

select
    county,
    county_source,
    need_access_gap_score,
    case
        when need_access_gap_score >= 70.0 then 'High Gap Concern'
        when need_access_gap_score >= 40.0 then 'Moderate Gap Concern'
        else 'Lower Gap Concern'
    end as gap_level,
    health_need_risk,
    access_weakness_risk,
    service_gap_risk,
    planning_priority_risk,
    health_need_score,
    facilities_per_100k_population,
    coverage_score,
    priority_score
from scored
order by need_access_gap_score desc, county asc
