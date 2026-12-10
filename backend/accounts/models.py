"""Custom User model and manager for authentication and role-based access."""

import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    """Manager for creating standard CUSTOMER accounts and privileged ADMIN accounts."""

    def create_user(
        self,
        username: str,
        email: str,
        password: str | None = None,
        full_name: str = "",
        **extra_fields,
    ):
        if not username:
            raise ValueError("Username is required.")
        if not email:
            raise ValueError("Email address is required.")

        email = self.normalize_email(email).lower()
        username = username.strip()

        # Public user creation never grants ADMIN privileges unless created via create_admin / create_superuser
        extra_fields.setdefault("role", User.Role.CUSTOMER)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)

        user = self.model(
            username=username,
            email=email,
            full_name=full_name.strip(),
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_admin(
        self,
        username: str,
        email: str,
        password: str,
        full_name: str = "",
    ):
        """Controlled helper to create an ADMIN account."""
        if not password:
            raise ValueError("Admin users must have a password.")
        return self.create_user(
            username=username,
            email=email,
            password=password,
            full_name=full_name,
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=False,
        )

    def create_superuser(
        self,
        username: str,
        email: str,
        password: str | None = None,
        full_name: str = "",
        **extra_fields,
    ):
        extra_fields["role"] = User.Role.ADMIN
        extra_fields["is_staff"] = True
        extra_fields["is_superuser"] = True
        return self.create_user(
            username=username,
            email=email,
            password=password,
            full_name=full_name,
            **extra_fields,
        )


class User(AbstractBaseUser, PermissionsMixin):
    """Custom user model with role-based access control (CUSTOMER / ADMIN)."""

    class Role(models.TextChoices):
        CUSTOMER = "CUSTOMER", "Customer"
        ADMIN = "ADMIN", "Admin"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=150, unique=True, db_index=True)
    full_name = models.CharField(max_length=255)
    email = models.EmailField(max_length=254, unique=True, db_index=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.CUSTOMER,
        db_index=True,
    )
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email", "full_name"]

    class Meta:
        db_table = "users"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["email"]),
            models.Index(fields=["username"]),
            models.Index(fields=["role"]),
        ]

    def __str__(self) -> str:
        return f"{self.username} ({self.role})"

    @property
    def is_admin(self) -> bool:
        return self.role == self.Role.ADMIN
