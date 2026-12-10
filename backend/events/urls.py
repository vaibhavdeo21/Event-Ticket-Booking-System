"""URL routing for event endpoints."""

from django.urls import re_path
from bookings.views import BookEventView
from .views import (
    EventAddSeatsView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)

urlpatterns = [
    re_path(r"^search/?$", EventSearchView.as_view(), name="event-search"),
    re_path(
        r"^(?P<event_id>[0-9a-f-]+)/add-seats/?$",
        EventAddSeatsView.as_view(),
        name="event-add-seats",
    ),
    re_path(
        r"^(?P<event_id>[0-9a-f-]+)/book/?$",
        BookEventView.as_view(),
        name="event-book",
    ),
    re_path(r"^(?P<event_id>[0-9a-f-]+)/?$", EventDetailView.as_view(), name="event-detail"),
    re_path(r"^$", EventListCreateView.as_view(), name="event-list-create"),
]
