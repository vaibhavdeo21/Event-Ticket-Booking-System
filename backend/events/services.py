"""Business logic and query services for events."""

from datetime import date
from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.db.models import Q, QuerySet
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import Event

ALLOWED_SORT_FIELDS = {
    "event_date": ("event_date", "event_time"),
    "-event_date": ("-event_date", "-event_time"),
    "ticket_price": ("ticket_price", "event_date"),
    "-ticket_price": ("-ticket_price", "event_date"),
    "available_seats": ("available_seats", "event_date"),
    "-available_seats": ("-available_seats", "event_date"),
    "name": ("name",),
    "-name": ("-name",),
}


def get_upcoming_events_queryset() -> QuerySet[Event]:
    """Return events whose combined date and time have not yet passed."""
    now_local = timezone.localtime(timezone.now())
    today = now_local.date()
    current_time = now_local.time()
    return Event.objects.filter(
        Q(event_date__gt=today) | Q(event_date=today, event_time__gt=current_time)
    ).order_by("event_date", "event_time")


def _parse_date(value: str, param_name: str) -> date:
    try:
        return date.fromisoformat(value.strip())
    except ValueError as exc:
        raise ValidationError({param_name: [f"Invalid date format for {param_name}. Use YYYY-MM-DD."]}) from exc


def _parse_decimal(value: str, param_name: str) -> Decimal:
    try:
        return Decimal(value.strip())
    except (InvalidOperation, AttributeError) as exc:
        raise ValidationError({param_name: [f"Invalid decimal value for {param_name}."]}) from exc


def search_events(params, include_past: bool = False) -> QuerySet[Event]:
    """Filter and sort events based on combinable query parameters."""
    qs = Event.objects.all().order_by("event_date", "event_time") if include_past else get_upcoming_events_queryset()

    q = params.get("q")
    if q:
        q = q.strip()
        qs = qs.filter(
            Q(name__icontains=q)
            | Q(venue__icontains=q)
            | Q(description__icontains=q)
            | Q(event_code__icontains=q)
        )

    name = params.get("name")
    if name:
        qs = qs.filter(name__icontains=name.strip())

    venue = params.get("venue")
    if venue:
        qs = qs.filter(venue__icontains=venue.strip())

    category = params.get("category")
    if category and category.strip().lower() != "all":
        qs = qs.filter(category__iexact=category.strip())

    start_date = params.get("start_date")
    if start_date:
        qs = qs.filter(event_date__gte=_parse_date(start_date, "start_date"))

    end_date = params.get("end_date")
    if end_date:
        qs = qs.filter(event_date__lte=_parse_date(end_date, "end_date"))

    min_price = params.get("min_price")
    if min_price not in (None, ""):
        qs = qs.filter(ticket_price__gte=_parse_decimal(str(min_price), "min_price"))

    max_price = params.get("max_price")
    if max_price not in (None, ""):
        qs = qs.filter(ticket_price__lte=_parse_decimal(str(max_price), "max_price"))

    sort_key = params.get("sort") or params.get("ordering")
    if sort_key and sort_key in ALLOWED_SORT_FIELDS:
        qs = qs.order_by(*ALLOWED_SORT_FIELDS[sort_key])

    return qs


def add_seats_to_event(*, event_id, seats: int) -> Event:
    """Atomically increase both total_seats and available_seats for an event."""
    with transaction.atomic():
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)
        event.total_seats += seats
        event.available_seats += seats
        event.save(update_fields=["total_seats", "available_seats", "updated_at"])
        return event
