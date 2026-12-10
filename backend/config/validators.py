"""Shared validation helpers."""

from rest_framework import serializers


def validate_strict_positive_int(raw_value, field_name: str = "value") -> int:
    """Validate that input is strictly an integer >= 1 (rejects bools, floats, decimals, strings)."""
    if raw_value is None:
        raise serializers.ValidationError({field_name: [f"{field_name} is required."]})

    if isinstance(raw_value, bool):
        raise serializers.ValidationError({field_name: [f"{field_name} must be a positive integer."]})

    if isinstance(raw_value, float):
        raise serializers.ValidationError({field_name: [f"{field_name} must be a whole integer."]})

    if isinstance(raw_value, str):
        stripped = raw_value.strip()
        if not stripped.isdigit():
            raise serializers.ValidationError({field_name: [f"{field_name} must be a positive integer."]})
        value = int(stripped)
    elif isinstance(raw_value, int):
        value = raw_value
    else:
        raise serializers.ValidationError({field_name: [f"{field_name} must be a positive integer."]})

    if value < 1:
        raise serializers.ValidationError({field_name: [f"{field_name} must be at least 1."]})

    return value
