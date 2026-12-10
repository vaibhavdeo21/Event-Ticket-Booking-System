"""URL routing for booking endpoints."""

from django.urls import re_path
from .views import CancelBookingView, MyBookingsView

urlpatterns = [
    re_path(r"^me/?$", MyBookingsView.as_view(), name="my-bookings"),
    re_path(
        r"^(?P<booking_id>[0-9a-f-]+)/cancel/?$",
        CancelBookingView.as_view(),
        name="cancel-booking",
    ),
]
