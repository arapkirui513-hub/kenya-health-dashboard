select
    county,
    county_source,
    health_need_score,
    health_need_level,
    teenage_pregnancy_risk,
    family_planning_need_risk,
    maternal_care_gap_risk,
    child_immunization_gap_risk,
    teenage_pregnancy_pct,
    modern_contraceptive_use_pct,
    unmet_need_family_planning_pct,
    anc_4plus_visits_pct,
    skilled_delivery_pct,
    facility_delivery_pct,
    fully_vaccinated_basic_pct
from {{ ref('int_county_health_need') }}
order by health_need_score desc, county asc
