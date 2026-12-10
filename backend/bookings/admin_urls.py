"""URL routing for admin dashboard endpoints."""

from django.urls import re_path
from bookings.views import AdminBookingListView, AdminStatsView
from events.views import AdminEventListView

urlpatterns = [
    re_path(r"^stats/?$", AdminStatsView.as_view(), name="admin-stats"),
    re_path(r"^bookings/?$", AdminBookingListView.as_view(), name="admin-bookings"),
    re_path(r"^events/?$", AdminEventListView.as_view(), name="admin-events"),
]
