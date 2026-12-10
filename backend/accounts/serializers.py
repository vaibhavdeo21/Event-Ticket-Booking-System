"""Serializers for authentication and user profile."""

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Public representation of an authenticated user (never exposes password)."""

    class Meta:
        model = User
        fields = ("id", "username", "full_name", "email", "role", "created_at")
        read_only_fields = fields


class RegisterSerializer(serializers.Serializer):
    """Validates registration input; blocks self-assignment of elevated roles."""

    username = serializers.CharField(min_length=3, max_length=150)
    full_name = serializers.CharField(min_length=2, max_length=255)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate(self, attrs):
        # Reject explicit attempts to self-assign elevated roles
        raw_role = self.initial_data.get("role")
        if raw_role is not None and str(raw_role).upper() != User.Role.CUSTOMER:
            raise serializers.ValidationError(
                {"role": ["Customers cannot assign themselves administrative privileges."]}
            )
        if self.initial_data.get("is_staff") or self.initial_data.get("is_superuser"):
            raise serializers.ValidationError(
                {"role": ["Cannot assign administrative flags during registration."]}
            )

        try:
            validate_password(attrs["password"])
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})

        return attrs


class LoginSerializer(serializers.Serializer):
    """Accepts identifier (username or email) or explicit username/email plus password."""

    identifier = serializers.CharField(required=False, allow_blank=False)
    username = serializers.CharField(required=False, allow_blank=False)
    email = serializers.CharField(required=False, allow_blank=False)
    password = serializers.CharField(write_only=True, allow_blank=False)

    def validate(self, attrs):
        identifier = attrs.get("identifier") or attrs.get("email") or attrs.get("username")
        if not identifier:
            raise serializers.ValidationError(
                {"identifier": ["Please provide a username or email address."]}
            )
        attrs["resolved_identifier"] = identifier
        return attrs
