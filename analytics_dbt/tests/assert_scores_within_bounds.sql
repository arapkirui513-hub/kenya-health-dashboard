with out_of_bounds as (
    select 'mart_service_gap' as model_name, county, coverage_score as value
    from {{ ref('mart_service_gap') }}
    where coverage_score < 0 or coverage_score > 100
        or fp_coverage < 0 or fp_coverage > 100
        or ipd_coverage < 0 or ipd_coverage > 100
        or hbc_coverage < 0 or hbc_coverage > 100
        or c_imci_coverage < 0 or c_imci_coverage > 100
        or art_coverage < 0 or art_coverage > 100

    union all

    select 'mart_health_need', county, health_need_score
    from {{ ref('mart_health_need') }}
    where health_need_score < 0 or health_need_score > 100
        or teenage_pregnancy_pct < 0 or teenage_pregnancy_pct > 100
        or modern_contraceptive_use_pct < 0 or modern_contraceptive_use_pct > 100
        or unmet_need_family_planning_pct < 0 or unmet_need_family_planning_pct > 100
        or anc_4plus_visits_pct < 0 or anc_4plus_visits_pct > 100
        or skilled_delivery_pct < 0 or skilled_delivery_pct > 100
        or facility_delivery_pct < 0 or facility_delivery_pct > 100
        or fully_vaccinated_basic_pct < 0 or fully_vaccinated_basic_pct > 100

    union all

    select 'mart_planning_priority', county, priority_score
    from {{ ref('mart_planning_priority') }}
    where priority_score < 0 or priority_score > 100
        or access_risk < 0 or access_risk > 100
        or service_risk < 0 or service_risk > 100
        or ownership_risk < 0 or ownership_risk > 100
        or population_pressure < 0 or population_pressure > 100

    union all

    select 'mart_need_access_gap', county, need_access_gap_score
    from {{ ref('mart_need_access_gap') }}
    where need_access_gap_score < 0 or need_access_gap_score > 100
        or health_need_risk < 0 or health_need_risk > 100
        or access_weakness_risk < 0 or access_weakness_risk > 100
        or service_gap_risk < 0 or service_gap_risk > 100
        or planning_priority_risk < 0 or planning_priority_risk > 100

    union all

    select 'mart_county_summary_nonpositive_population', county, population_2019::double
    from {{ ref('mart_county_summary') }}
    where population_2019 <= 0 or area_km2 <= 0 or density_per_km2 <= 0
)

select * from out_of_bounds
