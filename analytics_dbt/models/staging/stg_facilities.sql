with source_facilities as (
    select *
    from read_csv_auto(
        '{{ var("facilities_csv") }}',
        header = true,
        all_varchar = true
    )
)

select
    cast("Facility Code" as bigint) as facility_code,
    trim("Facility Name") as facility_name,
    trim("County") as county_source,
    {{ normalize_county_name('"County"') }} as county,
    trim("Province") as province,
    trim("District") as district,
    trim("Type") as facility_type_raw,
    trim("Owner") as owner_raw,
    trim("Facility Category") as facility_category,
    trim("Ownership Category") as ownership_category,
    coalesce(try_cast("Beds" as integer), 0) as beds,
    coalesce(try_cast("Cots" as integer), 0) as cots,
    trim("Operational Status") as operational_status,
    {{ parse_service_flag('"FP"') }} as has_fp,
    {{ parse_service_flag('"IPD"') }} as has_ipd,
    {{ parse_service_flag('"HBC"') }} as has_hbc,
    {{ parse_service_flag('"C-IMCI"') }} as has_c_imci,
    {{ parse_service_flag('"ART"') }} as has_art
from source_facilities
