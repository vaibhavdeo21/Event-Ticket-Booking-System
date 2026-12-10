"""Event model with capacity and pricing constraints."""

import uuid
from datetime import datetime
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class Event(models.Model):
    """Represents a ticketed event with strict seat capacity and uniqueness guarantees."""

    class Category(models.TextChoices):
        CONCERT = "Concert", "Concert"
        CONFERENCE = "Conference", "Conference"
        SPORTS = "Sports", "Sports"
        THEATRE = "Theatre", "Theatre"
        OTHER = "Other", "Other"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event_code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=255, db_index=True)
    description = models.TextField(blank=True, default="")
    venue = models.CharField(max_length=255, db_index=True)
    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.OTHER,
        db_index=True,
    )
    event_date = models.DateField(db_index=True)
    event_time = models.TimeField()
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_seats = models.PositiveIntegerField()
    available_seats = models.PositiveIntegerField()
    image_url = models.URLField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "events"
        ordering = ["event_date", "event_time"]
        indexes = [
            models.Index(fields=["event_date", "event_time"]),
            models.Index(fields=["category", "event_date"]),
            models.Index(fields=["ticket_price"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(ticket_price__gte=0),
                name="event_ticket_price_non_negative",
            ),
            models.CheckConstraint(
                condition=Q(total_seats__gte=1),
                name="event_total_seats_positive",
            ),
            models.CheckConstraint(
                condition=Q(available_seats__gte=0),
                name="event_available_seats_non_negative",
            ),
            models.CheckConstraint(
                condition=Q(available_seats__lte=F("total_seats")),
                name="event_available_lte_total_seats",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.event_code} - {self.name}"

    @property
    def event_datetime(self) -> datetime:
        """Return timezone-aware datetime combining event_date and event_time."""
        naive_dt = datetime.combine(self.event_date, self.event_time)
        return timezone.make_aware(naive_dt, timezone.get_current_timezone())

    @property
    def has_started(self) -> bool:
        """Return True if the event's scheduled date and time have already passed."""
        return self.event_datetime <= timezone.now()
