-- County-level operational facility inventory, ownership splits, and 5-service coverage.
-- Filters strictly to rows listed as Operational in the static KMFL extract (9,531 rows;
-- excludes 527 Not-Operational, 401 Pending Opening, and 24 Unknown rows).
with operational_facilities as (
    select *
    from {{ ref('stg_facilities') }}
    where operational_status = 'Operational'
),

aggregated as (
    select
        county,
        province,
        count(*)::integer as total_facilities,
        sum(case when ownership_category = 'Public' then 1 else 0 end)::integer as public_facilities,
        sum(case when ownership_category = 'Private' then 1 else 0 end)::integer as private_facilities,
        sum(case when ownership_category = 'Faith-Based' then 1 else 0 end)::integer as faith_based_facilities,
        sum(case when ownership_category = 'NGO' then 1 else 0 end)::integer as ngo_facilities,
        sum(case when ownership_category = 'Community' then 1 else 0 end)::integer as community_facilities,
        sum(case when ownership_category = 'Academic' then 1 else 0 end)::integer as academic_facilities,
        sum(case when has_fp then 1 else 0 end)::integer as fp_facilities,
        sum(case when has_ipd then 1 else 0 end)::integer as ipd_facilities,
        sum(case when has_hbc then 1 else 0 end)::integer as hbc_facilities,
        sum(case when has_c_imci then 1 else 0 end)::integer as c_imci_facilities,
        sum(case when has_art then 1 else 0 end)::integer as art_facilities,
        sum(beds)::integer as total_beds,
        sum(cots)::integer as total_cots
    from operational_facilities
    group by county, province
),

with_coverages as (
    select
        *,
        (public_facilities + private_facilities + faith_based_facilities + ngo_facilities + community_facilities + academic_facilities)::integer as ownership_total,
        case when total_facilities > 0 then round_even((fp_facilities * 100.0 / total_facilities)::double, 1) else 0.0 end as fp_coverage,
        case when total_facilities > 0 then round_even((ipd_facilities * 100.0 / total_facilities)::double, 1) else 0.0 end as ipd_coverage,
        case when total_facilities > 0 then round_even((hbc_facilities * 100.0 / total_facilities)::double, 1) else 0.0 end as hbc_coverage,
        case when total_facilities > 0 then round_even((c_imci_facilities * 100.0 / total_facilities)::double, 1) else 0.0 end as c_imci_coverage,
        case when total_facilities > 0 then round_even((art_facilities * 100.0 / total_facilities)::double, 1) else 0.0 end as art_coverage
    from aggregated
)

select
    county,
    province,
    total_facilities,
    public_facilities,
    private_facilities,
    faith_based_facilities,
    ngo_facilities,
    community_facilities,
    academic_facilities,
    ownership_total,
    case when ownership_total > 0 then public_facilities * 100.0 / ownership_total else null end as public_share_raw,
    case when ownership_total > 0 then private_facilities * 100.0 / ownership_total else null end as private_share_raw,
    case when ownership_total > 0 then (faith_based_facilities + ngo_facilities) * 100.0 / ownership_total else null end as faith_ngo_share_raw,
    case when ownership_total > 0 then round_even((public_facilities * 100.0 / ownership_total)::double, 2) else 0.0 end as public_share_pct,
    case when ownership_total > 0 then round_even((private_facilities * 100.0 / ownership_total)::double, 2) else 0.0 end as private_share_pct,
    case when ownership_total > 0 then round_even(((faith_based_facilities + ngo_facilities) * 100.0 / ownership_total)::double, 2) else 0.0 end as faith_ngo_share_pct,
    fp_facilities,
    ipd_facilities,
    hbc_facilities,
    c_imci_facilities,
    art_facilities,
    fp_coverage,
    ipd_coverage,
    hbc_coverage,
    c_imci_coverage,
    art_coverage,
    round_even(((fp_coverage + ipd_coverage + hbc_coverage + c_imci_coverage + art_coverage) / 5.0)::double, 1) as coverage_score,
    total_beds,
    total_cots
from with_coverages
