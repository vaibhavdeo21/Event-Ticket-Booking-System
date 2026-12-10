"""Transactional booking, cancellation, and admin analytics services."""

from decimal import Decimal
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError

from events.models import Event
from events.services import get_upcoming_events_queryset
from .models import Booking


def book_tickets(*, user, event_id, tickets: int) -> Booking:
    """
    Atomically reserve `tickets` for `event_id` by `user`.
    Uses row-level locking (SELECT ... FOR UPDATE) to prevent overselling under concurrency.
    """
    if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
        raise ValidationError({"tickets": ["Ticket count must be a positive integer."]})

    with transaction.atomic():
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)

        if event.has_started:
            raise ValidationError(
                {"detail": "Cannot book tickets for an event that has already started."}
            )

        if event.available_seats < tickets:
            raise ValidationError(
                {
                    "tickets": [
                        f"Only {event.available_seats} seat(s) available for this event."
                    ]
                }
            )

        event.available_seats -= tickets
        event.save(update_fields=["available_seats", "updated_at"])

        unit_price = event.ticket_price
        total_price = unit_price * tickets

        booking = Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            ticket_price_at_booking=unit_price,
            total_price=total_price,
            status=Booking.Status.CONFIRMED,
        )
        return booking


def cancel_booking(*, user, booking_id) -> Booking:
    """
    Atomically cancel a CONFIRMED booking owned by `user` before the event starts
    and restore the booked seats back to the event's available_seats.
    """
    with transaction.atomic():
        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("event"),
            pk=booking_id,
        )

        if booking.user_id != user.id:
            raise PermissionDenied("Only the original booking owner can cancel this booking.")

        event = Event.objects.select_for_update().get(pk=booking.event_id)

        if booking.status == Booking.Status.CANCELLED:
            raise ValidationError({"status": ["This booking is already cancelled."]})

        if event.has_started:
            raise ValidationError(
                {"detail": "Cancellation is not allowed after the event has started."}
            )

        booking.status = Booking.Status.CANCELLED
        booking.save(update_fields=["status", "updated_at"])

        event.available_seats += booking.tickets
        event.save(update_fields=["available_seats", "updated_at"])

        return booking


def get_admin_stats() -> dict:
    """Compute backend-derived summary metrics and category breakdown for Admin Dashboard."""
    event_totals = Event.objects.aggregate(
        total_events=Count("id"),
        total_seats=Coalesce(Sum("total_seats"), 0),
        total_available_seats=Coalesce(Sum("available_seats"), 0),
    )

    upcoming_events_count = get_upcoming_events_queryset().count()

    booking_totals = Booking.objects.aggregate(
        total_bookings=Count("id"),
        confirmed_bookings=Count("id", filter=Q(status=Booking.Status.CONFIRMED)),
        cancelled_bookings=Count("id", filter=Q(status=Booking.Status.CANCELLED)),
        total_tickets_sold=Coalesce(
            Sum("tickets", filter=Q(status=Booking.Status.CONFIRMED)), 0
        ),
        total_revenue=Coalesce(
            Sum("total_price", filter=Q(status=Booking.Status.CONFIRMED)),
            Decimal("0.00"),
        ),
    )

    category_rows = (
        Event.objects.values("category")
        .annotate(
            events_count=Count("id", distinct=True),
            tickets_sold=Coalesce(
                Sum("bookings__tickets", filter=Q(bookings__status=Booking.Status.CONFIRMED)),
                0,
            ),
            revenue=Coalesce(
                Sum("bookings__total_price", filter=Q(bookings__status=Booking.Status.CONFIRMED)),
                Decimal("0.00"),
            ),
        )
        .order_by("category")
    )

    category_breakdown = [
        {
            "category": row["category"],
            "events_count": row["events_count"],
            "tickets_sold": row["tickets_sold"],
            "revenue": float(row["revenue"]),
        }
        for row in category_rows
    ]

    return {
        "total_events": event_totals["total_events"],
        "upcoming_events": upcoming_events_count,
        "total_seats": event_totals["total_seats"],
        "total_available_seats": event_totals["total_available_seats"],
        "total_bookings": booking_totals["total_bookings"],
        "confirmed_bookings": booking_totals["confirmed_bookings"],
        "cancelled_bookings": booking_totals["cancelled_bookings"],
        "total_tickets_sold": booking_totals["total_tickets_sold"],
        "total_revenue": float(booking_totals["total_revenue"]),
        "category_breakdown": category_breakdown,
    }
