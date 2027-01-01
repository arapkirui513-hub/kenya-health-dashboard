-- Default County Planning Priority Index restricted to facilities listed as Operational
-- (Operational Status = 'Operational', 9,531 rows; excludes 952 non-operational rows).
with base as (
    select
        a.county,
        a.total_facilities,
        a.population_2019,
        a.density_per_km2,
        a.facilities_per_100k_population,
        a.public_facilities_per_100k_population,
        a.art_facilities_per_100k_population,
        f.coverage_score,
        f.public_share_raw,
        f.private_share_raw,
        f.faith_ngo_share_raw,
        f.public_share_pct,
        f.private_share_pct,
        f.faith_ngo_share_pct
    from {{ ref('int_county_operational_access_density') }} as a
    left join {{ ref('int_county_operational_facilities') }} as f
        on a.county = f.county
),

percentiles as (
    select
        *,
        round(
            ((rank() over (order by population_2019 asc) - 1) * 100.0)
            / nullif((count(*) over () - 1), 0),
            2
        ) as population_size_percentile,
        round(
            ((rank() over (order by density_per_km2 asc) - 1) * 100.0)
            / nullif((count(*) over () - 1), 0),
            2
        ) as population_density_percentile
    from base
),

sub_risks as (
    select
        *,
        case
            when facilities_per_100k_population is null or facilities_per_100k_population <= 15.0 then 100.0
            when facilities_per_100k_population >= 30.0 then 0.0
            else round(least(100.0, greatest(0.0, ((30.0 - facilities_per_100k_population) / 15.0) * 100.0)), 2)
        end as facility_density_risk,
        case
            when public_facilities_per_100k_population is null or public_facilities_per_100k_population <= 8.0 then 100.0
            when public_facilities_per_100k_population >= 18.0 then 0.0
            else round(least(100.0, greatest(0.0, ((18.0 - public_facilities_per_100k_population) / 10.0) * 100.0)), 2)
        end as public_facility_risk,
        case
            when art_facilities_per_100k_population is null or art_facilities_per_100k_population = 0.0 then 100.0
            when art_facilities_per_100k_population >= 5.0 then 0.0
            else round(least(100.0, greatest(0.0, ((5.0 - art_facilities_per_100k_population) / 5.0) * 100.0)), 2)
        end as art_facility_risk,
        case
            when public_share_raw is null then null
            when public_share_raw < 60.0 then 0.0
            when public_share_raw >= 85.0 then 100.0
            else ((public_share_raw - 60.0) / 25.0) * 100.0
        end as public_dependence_risk,
        case
            when private_share_raw is null then null
            when private_share_raw < 50.0 then 0.0
            when private_share_raw >= 75.0 then 100.0
            else ((private_share_raw - 50.0) / 25.0) * 100.0
        end as private_concentration_risk,
        case
            when faith_ngo_share_raw is null then null
            when faith_ngo_share_raw < 20.0 then 0.0
            when faith_ngo_share_raw >= 40.0 then 70.0
            else ((faith_ngo_share_raw - 20.0) / 20.0) * 70.0
        end as faith_ngo_dependence_risk,
        round(
            least(
                100.0,
                greatest(
                    0.0,
                    (population_size_percentile * 0.60) + (population_density_percentile * 0.40)
                )
            ),
            2
        ) as population_pressure
    from percentiles
),

components as (
    select
        county,
        total_facilities,
        population_2019,
        density_per_km2,
        facilities_per_100k_population,
        public_facilities_per_100k_population,
        art_facilities_per_100k_population,
        coverage_score,
        public_share_pct,
        private_share_pct,
        faith_ngo_share_pct,
        case
            when total_facilities = 0 then 100.0
            else round(
                least(
                    100.0,
                    greatest(
                        0.0,
                        (facility_density_risk * 0.50)
                        + (public_facility_risk * 0.30)
                        + (art_facility_risk * 0.20)
                    )
                ),
                2
            )
        end as access_risk,
        case
            when total_facilities = 0 then 100.0
            when coverage_score is null then 50.0
            else round(least(100.0, greatest(0.0, 100.0 - coverage_score)), 2)
        end as service_risk,
        case
            when public_dependence_risk is null
                or private_concentration_risk is null
                or faith_ngo_dependence_risk is null
                then 50.0
            else round(
                least(
                    100.0,
                    greatest(
                        0.0,
                        greatest(
                            public_dependence_risk,
                            private_concentration_risk,
                            faith_ngo_dependence_risk
                        )
                    )
                ),
                2
            )
        end as ownership_risk,
        population_pressure
    from sub_risks
),

scored as (
    select
        *,
        round(
            least(
                100.0,
                greatest(
                    0.0,
                    case
                        when total_facilities = 0 then greatest(
                            (access_risk * 0.40)
                            + (service_risk * 0.30)
                            + (ownership_risk * 0.20)
                            + (population_pressure * 0.10),
                            85.0
                        )
                        else (access_risk * 0.40)
                            + (service_risk * 0.30)
                            + (ownership_risk * 0.20)
                            + (population_pressure * 0.10)
                    end
                )
            ),
            2
        ) as priority_score
    from components
)

select
    county,
    priority_score,
    case
        when priority_score >= 70.0 then 'High'
        when priority_score >= 40.0 then 'Medium'
        else 'Low'
    end as priority_level,
    row_number() over (order by priority_score desc, county asc)::integer as national_rank,
    access_risk,
    service_risk,
    ownership_risk,
    population_pressure,
    total_facilities as operational_facilities,
    facilities_per_100k_population,
    public_facilities_per_100k_population,
    art_facilities_per_100k_population,
    coverage_score,
    public_share_pct,
    private_share_pct,
    faith_ngo_share_pct,
    population_2019,
    density_per_km2
from scored
order by priority_score desc, county asc
