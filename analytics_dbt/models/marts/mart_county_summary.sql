with facilities as (
    select * from {{ ref('int_county_facilities') }}
),

access_density as (
    select * from {{ ref('int_county_access_density') }}
)

select
    f.county,
    f.province,
    f.total_facilities,
    f.public_facilities,
    f.private_facilities,
    f.faith_based_facilities,
    f.ngo_facilities,
    f.community_facilities,
    f.academic_facilities,
    f.public_share_pct,
    f.private_share_pct,
    f.faith_ngo_share_pct,
    f.fp_facilities,
    f.ipd_facilities,
    f.hbc_facilities,
    f.c_imci_facilities,
    f.art_facilities,
    f.coverage_score,
    f.total_beds,
    f.total_cots,
    a.population_2019,
    a.households_2019,
    a.area_km2,
    a.density_per_km2,
    a.facilities_per_100k_population,
    a.public_facilities_per_100k_population,
    a.art_facilities_per_100k_population
from facilities as f
inner join access_density as a
    on f.county = a.county
order by f.total_facilities desc, f.county asc
