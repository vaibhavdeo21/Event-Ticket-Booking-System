"""Serializers for Event creation, update, display, and seat additions."""

from decimal import Decimal
from rest_framework import serializers
from config.validators import validate_strict_positive_int
from .models import Event


class EventSerializer(serializers.ModelSerializer):
    """Validates and serializes Event instances with strict capacity and code checks."""

    available_seats = serializers.IntegerField(required=False, min_value=0)
    has_started = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = (
            "id",
            "event_code",
            "name",
            "description",
            "venue",
            "category",
            "event_date",
            "event_time",
            "ticket_price",
            "total_seats",
            "available_seats",
            "image_url",
            "has_started",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "has_started", "created_at", "updated_at")

    def validate_event_code(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Event code cannot be empty.")

        qs = Event.objects.filter(event_code__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                f"An event with code '{cleaned}' already exists."
            )
        return cleaned

    def validate_ticket_price(self, value: Decimal) -> Decimal:
        if value < Decimal("0.00"):
            raise serializers.ValidationError("Ticket price cannot be negative.")
        return value

    def validate_total_seats(self, value: int) -> int:
        if value < 1:
            raise serializers.ValidationError("Total seats must be at least 1.")
        return value

    def validate(self, attrs):
        total_seats = attrs.get(
            "total_seats",
            self.instance.total_seats if self.instance is not None else None,
        )
        available_seats = attrs.get("available_seats")

        if self.instance is None:
            if available_seats is None:
                attrs["available_seats"] = total_seats
                available_seats = total_seats
        else:
            if available_seats is None:
                available_seats = self.instance.available_seats

        if available_seats is not None and total_seats is not None:
            if available_seats < 0:
                raise serializers.ValidationError(
                    {"available_seats": ["Available seats cannot be negative."]}
                )
            if available_seats > total_seats:
                raise serializers.ValidationError(
                    {"available_seats": ["Available seats cannot exceed total seats."]}
                )

        # Prevent reducing total_seats below already-booked seat count
        if self.instance is not None and "total_seats" in attrs:
            booked_seats = self.instance.total_seats - self.instance.available_seats
            if total_seats < booked_seats:
                raise serializers.ValidationError(
                    {
                        "total_seats": [
                            f"Total seats cannot be less than already booked seats ({booked_seats})."
                        ]
                    }
                )
            if "available_seats" not in attrs:
                attrs["available_seats"] = total_seats - booked_seats

        return attrs


class AddSeatsSerializer(serializers.Serializer):
    """Validates additional seat count strictly as a positive integer."""

    def validate(self, attrs):
        seats = validate_strict_positive_int(self.initial_data.get("seats"), field_name="seats")
        return {"seats": seats}
