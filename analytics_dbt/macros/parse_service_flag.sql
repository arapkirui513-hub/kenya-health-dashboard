{% macro parse_service_flag(column_expr) %}
case
    when {{ column_expr }} is null then false
    when lower(trim(cast({{ column_expr }} as varchar))) in ('true', 'yes', 'y', '1') then true
    when coalesce(try_cast({{ column_expr }} as double), 0.0) > 0.0 then true
    else false
end
{% endmacro %}
