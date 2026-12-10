"""Root URL configuration for Event Ticket Booking System."""

from django.contrib import admin
from django.urls import include, path, re_path

urlpatterns = [
    path("admin/", admin.site.urls),
    re_path(r"^api/auth(?=/|$)/?", include("accounts.urls")),
    re_path(r"^api/events(?=/|$)/?", include("events.urls")),
]
