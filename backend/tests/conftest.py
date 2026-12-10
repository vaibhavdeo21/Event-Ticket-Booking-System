import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def customer_user(db):
    return User.objects.create_user(
        username="customer1",
        email="customer1@example.com",
        password="StrongPassword123!",
        full_name="Customer One",
    )


@pytest.fixture
def other_customer(db):
    return User.objects.create_user(
        username="customer2",
        email="customer2@example.com",
        password="StrongPassword123!",
        full_name="Customer Two",
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_admin(
        username="admin1",
        email="admin1@example.com",
        password="AdminStrongPassword123!",
        full_name="Admin One",
    )


@pytest.fixture
def customer_client(api_client, customer_user):
    client = APIClient()
    client.force_authenticate(user=customer_user)
    return client


@pytest.fixture
def admin_client(admin_user):
    client = APIClient()
    client.force_authenticate(user=admin_user)
    return client
