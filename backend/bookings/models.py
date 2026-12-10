"""Booking model storing historical ticket pricing and status."""

import uuid
from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone
from events.models import Event


class Booking(models.Model):
    """Represents a user's ticket reservation for an Event."""

    class Status(models.TextChoices):
        CONFIRMED = "CONFIRMED", "Confirmed"
        CANCELLED = "CANCELLED", "Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    tickets = models.PositiveIntegerField()
    ticket_price_at_booking = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    booking_date = models.DateTimeField(default=timezone.now)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CONFIRMED,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bookings"
        ordering = ["-booking_date", "-created_at"]
        indexes = [
            models.Index(fields=["user", "status"]),
            models.Index(fields=["event", "status"]),
            models.Index(fields=["-booking_date"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(tickets__gte=1),
                name="booking_tickets_positive",
            ),
            models.CheckConstraint(
                condition=Q(ticket_price_at_booking__gte=0),
                name="booking_unit_price_non_negative",
            ),
            models.CheckConstraint(
                condition=Q(total_price__gte=0),
                name="booking_total_price_non_negative",
            ),
        ]

    def __str__(self) -> str:
        return f"Booking {self.id} ({self.user.username} - {self.event.event_code})"

    @property
    def can_cancel(self) -> bool:
        """Booking can be cancelled only if still CONFIRMED and event has not started."""
        return self.status == self.Status.CONFIRMED and not self.event.has_started
