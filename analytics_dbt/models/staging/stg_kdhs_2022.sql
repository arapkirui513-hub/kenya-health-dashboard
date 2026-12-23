with source_kdhs as (
    select *
    from read_csv_auto(
        '{{ var("kdhs_2022_csv") }}',
        header = true
    )
)

select
    regexp_replace(trim(cast(county as varchar)), '\s+', ' ', 'g') as county_source,
    {{ normalize_county_name('county') }} as county,
    cast(teenage_pregnancy_pct as double) as teenage_pregnancy_pct,
    cast(modern_contraceptive_use_pct as double) as modern_contraceptive_use_pct,
    cast(unmet_need_family_planning_pct as double) as unmet_need_family_planning_pct,
    cast(anc_4plus_visits_pct as double) as anc_4plus_visits_pct,
    cast(skilled_delivery_pct as double) as skilled_delivery_pct,
    cast(facility_delivery_pct as double) as facility_delivery_pct,
    cast(fully_vaccinated_basic_pct as double) as fully_vaccinated_basic_pct
from source_kdhs
