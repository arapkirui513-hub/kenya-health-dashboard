select
    county,
    total_facilities,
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
    coverage_score
from {{ ref('int_county_facilities') }}
order by coverage_score asc, county asc
