{% macro normalize_county_name(column_expr) %}
case
    when upper(regexp_replace(trim(cast({{ column_expr }} as varchar)), '\s+', ' ', 'g')) = 'TAITA/TAVETA'
        then 'Taita Taveta'
    when upper(regexp_replace(trim(cast({{ column_expr }} as varchar)), '\s+', ' ', 'g')) = 'ELGEYO/MARAKWET'
        then 'Elgeyo Marakwet'
    when upper(regexp_replace(trim(cast({{ column_expr }} as varchar)), '\s+', ' ', 'g')) = 'THARAKA-NITHI'
        then 'Tharaka Nithi'
    when upper(regexp_replace(trim(cast({{ column_expr }} as varchar)), '\s+', ' ', 'g')) = 'NAIROBI CITY'
        then 'Nairobi'
    when upper(regexp_replace(trim(cast({{ column_expr }} as varchar)), '\s+', ' ', 'g')) = 'MURANG''A'
        then 'Murang''a'
    else array_to_string(
        list_transform(
            string_split(
                lower(regexp_replace(trim(cast({{ column_expr }} as varchar)), '\s+', ' ', 'g')),
                ' '
            ),
            lambda w: case
                when length(w) = 0 then ''
                else upper(substr(w, 1, 1)) || substr(w, 2)
            end
        ),
        ' '
    )
end
{% endmacro %}
