"""Business logic services for account registration and JWT authentication."""

from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


def register_customer(
    *,
    username: str,
    email: str,
    password: str,
    full_name: str,
) -> User:
    """Register a new customer account. Never grants ADMIN role."""
    normalized_email = email.strip().lower()
    cleaned_username = username.strip()

    if User.objects.filter(email__iexact=normalized_email).exists():
        raise ValidationError({"email": ["A user with this email already exists."]})

    if User.objects.filter(username__iexact=cleaned_username).exists():
        raise ValidationError({"username": ["A user with this username already exists."]})

    return User.objects.create_user(
        username=cleaned_username,
        email=normalized_email,
        password=password,
        full_name=full_name.strip(),
        role=User.Role.CUSTOMER,
    )


def authenticate_user(*, identifier: str, password: str) -> dict:
    """Authenticate by username or email and return JWT tokens + serialized user info."""
    cleaned_identifier = identifier.strip()
    user = User.objects.filter(
        Q(username__iexact=cleaned_identifier) | Q(email__iexact=cleaned_identifier)
    ).first()

    if user is None or not user.check_password(password):
        raise AuthenticationFailed("Invalid credentials. Please check your username/email and password.")

    if not user.is_active:
        raise AuthenticationFailed("This account is inactive.")

    refresh = RefreshToken.for_user(user)
    refresh["role"] = user.role
    refresh["username"] = user.username

    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": user,
    }
