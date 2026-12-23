with source_population as (
    select *
    from read_csv_auto(
        '{{ var("county_population_csv") }}',
        header = true
    )
)

select
    regexp_replace(trim(cast(county as varchar)), '\s+', ' ', 'g') as county_source,
    {{ normalize_county_name('county') }} as county,
    cast(population_2019 as bigint) as population_2019,
    cast(households_2019 as bigint) as households_2019,
    cast(area_km2 as double) as area_km2,
    cast(density_per_km2 as double) as density_per_km2
from source_population
