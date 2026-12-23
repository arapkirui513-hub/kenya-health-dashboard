with kdhs as (
    select * from {{ ref('stg_kdhs_2022') }}
),

component_raw as (
    select
        county,
        county_source,
        teenage_pregnancy_pct,
        modern_contraceptive_use_pct,
        unmet_need_family_planning_pct,
        anc_4plus_visits_pct,
        skilled_delivery_pct,
        facility_delivery_pct,
        fully_vaccinated_basic_pct,
        teenage_pregnancy_pct as teenage_pregnancy_risk_raw,
        (unmet_need_family_planning_pct * 0.60)
            + ((100.0 - modern_contraceptive_use_pct) * 0.40) as family_planning_need_risk_raw,
        ((100.0 - anc_4plus_visits_pct) * 0.35)
            + ((100.0 - skilled_delivery_pct) * 0.35)
            + ((100.0 - facility_delivery_pct) * 0.30) as maternal_care_gap_risk_raw,
        100.0 - fully_vaccinated_basic_pct as child_immunization_gap_risk_raw
    from kdhs
),

scored as (
    select
        county,
        county_source,
        round(teenage_pregnancy_pct, 2) as teenage_pregnancy_pct,
        round(modern_contraceptive_use_pct, 2) as modern_contraceptive_use_pct,
        round(unmet_need_family_planning_pct, 2) as unmet_need_family_planning_pct,
        round(anc_4plus_visits_pct, 2) as anc_4plus_visits_pct,
        round(skilled_delivery_pct, 2) as skilled_delivery_pct,
        round(facility_delivery_pct, 2) as facility_delivery_pct,
        round(fully_vaccinated_basic_pct, 2) as fully_vaccinated_basic_pct,
        round(least(100.0, greatest(0.0, teenage_pregnancy_risk_raw)), 2) as teenage_pregnancy_risk,
        round(least(100.0, greatest(0.0, family_planning_need_risk_raw)), 2) as family_planning_need_risk,
        round(least(100.0, greatest(0.0, maternal_care_gap_risk_raw)), 2) as maternal_care_gap_risk,
        round(least(100.0, greatest(0.0, child_immunization_gap_risk_raw)), 2) as child_immunization_gap_risk,
        round(
            least(
                100.0,
                greatest(
                    0.0,
                    (teenage_pregnancy_risk_raw * 0.15)
                    + (family_planning_need_risk_raw * 0.25)
                    + (maternal_care_gap_risk_raw * 0.40)
                    + (child_immunization_gap_risk_raw * 0.20)
                )
            ),
            2
        ) as health_need_score
    from component_raw
)

select
    *,
    case
        when health_need_score >= 60.0 then 'High Health Need'
        when health_need_score >= 35.0 then 'Moderate Health Need'
        else 'Lower Health Need'
    end as health_need_level
from scored
