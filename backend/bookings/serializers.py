"""Serializers for creating and displaying ticket bookings."""

from rest_framework import serializers
from config.validators import validate_strict_positive_int
from .models import Booking


class BookingCreateSerializer(serializers.Serializer):
    """Validates ticket count strictly as a positive integer >= 1."""

    def validate(self, attrs):
        tickets = validate_strict_positive_int(
            self.initial_data.get("tickets"),
            field_name="tickets",
        )
        return {"tickets": tickets}


class BookingSerializer(serializers.ModelSerializer):
    """Customer-facing representation of a booking with event snapshot metadata."""

    event_id = serializers.UUIDField(source="event.id", read_only=True)
    event_code = serializers.CharField(source="event.event_code", read_only=True)
    event_name = serializers.CharField(source="event.name", read_only=True)
    event_venue = serializers.CharField(source="event.venue", read_only=True)
    event_category = serializers.CharField(source="event.category", read_only=True)
    event_date = serializers.DateField(source="event.event_date", read_only=True)
    event_time = serializers.TimeField(source="event.event_time", read_only=True)
    event_image_url = serializers.CharField(source="event.image_url", read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Booking
        fields = (
            "id",
            "event_id",
            "event_code",
            "event_name",
            "event_venue",
            "event_category",
            "event_date",
            "event_time",
            "event_image_url",
            "tickets",
            "ticket_price_at_booking",
            "total_price",
            "booking_date",
            "status",
            "can_cancel",
            "created_at",
        )
        read_only_fields = fields


class AdminBookingSerializer(BookingSerializer):
    """Extended booking representation including customer identity for admin views."""

    user_username = serializers.CharField(source="user.username", read_only=True)
    user_full_name = serializers.CharField(source="user.full_name", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta(BookingSerializer.Meta):
        fields = BookingSerializer.Meta.fields + (
            "user_username",
            "user_full_name",
            "user_email",
        )
