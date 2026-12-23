with county_facilities as (
    select * from {{ ref('int_county_facilities') }}
),

population as (
    select * from {{ ref('stg_county_population') }}
)

select
    f.county,
    f.province,
    f.total_facilities,
    f.public_facilities,
    f.art_facilities,
    p.population_2019,
    p.households_2019,
    p.area_km2,
    p.density_per_km2,
    round(f.total_facilities * 100000.0 / p.population_2019, 2) as facilities_per_100k_population,
    round(f.public_facilities * 100000.0 / p.population_2019, 2) as public_facilities_per_100k_population,
    round(f.art_facilities * 100000.0 / p.population_2019, 2) as art_facilities_per_100k_population
from county_facilities as f
inner join population as p
    on f.county = p.county
