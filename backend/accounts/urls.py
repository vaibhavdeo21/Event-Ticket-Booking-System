"""URL routing for authentication endpoints."""

from django.urls import re_path
from .views import LoginView, MeView, RefreshTokenView, RegisterView

urlpatterns = [
    re_path(r"^register/?$", RegisterView.as_view(), name="auth-register"),
    re_path(r"^login/?$", LoginView.as_view(), name="auth-login"),
    re_path(r"^refresh/?$", RefreshTokenView.as_view(), name="auth-refresh"),
    re_path(r"^me/?$", MeView.as_view(), name="auth-me"),
]
