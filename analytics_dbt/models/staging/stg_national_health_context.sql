-- Clean and type-cast verified Kenya national health context seed indicators.
with source_context as (
    select *
    from {{ ref('national_health_context_2026') }}
)

select
    trim(cast(indicator_id as varchar)) as indicator_id,
    lower(trim(cast(category as varchar))) as category,
    trim(cast(metric_name as varchar)) as metric_name,
    cast(value as double) as value,
    trim(cast(unit as varchar)) as unit,
    trim(cast(reference_year as varchar)) as reference_year,
    trim(cast(source_name as varchar)) as source_name,
    nullif(trim(cast(notes as varchar)), '') as notes
from source_context
