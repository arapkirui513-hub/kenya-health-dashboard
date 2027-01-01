-- County access density using facilities strictly listed as Operational paired with KNBS 2019 population.
with operational_facilities as (
    select * from {{ ref('int_county_operational_facilities') }}
),

population as (
    select * from {{ ref('stg_county_population') }}
)

select
    p.county,
    f.province,
    coalesce(f.total_facilities, 0)::integer as total_facilities,
    coalesce(f.public_facilities, 0)::integer as public_facilities,
    coalesce(f.art_facilities, 0)::integer as art_facilities,
    p.population_2019,
    p.households_2019,
    p.area_km2,
    p.density_per_km2,
    round(coalesce(f.total_facilities, 0) * 100000.0 / p.population_2019, 2) as facilities_per_100k_population,
    round(coalesce(f.public_facilities, 0) * 100000.0 / p.population_2019, 2) as public_facilities_per_100k_population,
    round(coalesce(f.art_facilities, 0) * 100000.0 / p.population_2019, 2) as art_facilities_per_100k_population
from population as p
left join operational_facilities as f
    on p.county = f.county
