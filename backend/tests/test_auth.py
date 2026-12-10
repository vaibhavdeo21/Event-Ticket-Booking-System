import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command

User = get_user_model()


@pytest.mark.django_db
class TestAuthentication:
    def test_successful_registration(self, api_client):
        payload = {
            "username": "johndoe",
            "full_name": "John Doe",
            "email": "john@example.com",
            "password": "StrongPassword123!",
        }
        response = api_client.post("/api/auth/register", payload, format="json")

        assert response.status_code == 201
        assert response.data["user"]["username"] == "johndoe"
        assert response.data["user"]["email"] == "john@example.com"
        assert response.data["user"]["role"] == "CUSTOMER"
        assert "password" not in response.data["user"]

        user = User.objects.get(username="johndoe")
        assert user.check_password("StrongPassword123!")
        assert user.password != "StrongPassword123!"
        assert user.role == User.Role.CUSTOMER

    def test_duplicate_email_rejected(self, api_client, customer_user):
        payload = {
            "username": "unique_user",
            "full_name": "Another Person",
            "email": customer_user.email,
            "password": "StrongPassword123!",
        }
        response = api_client.post("/api/auth/register", payload, format="json")
        assert response.status_code == 400

    def test_duplicate_username_rejected(self, api_client, customer_user):
        payload = {
            "username": customer_user.username,
            "full_name": "Another Person",
            "email": "another@example.com",
            "password": "StrongPassword123!",
        }
        response = api_client.post("/api/auth/register", payload, format="json")
        assert response.status_code == 400

    def test_invalid_email_rejected(self, api_client):
        payload = {
            "username": "bademailuser",
            "full_name": "Bad Email",
            "email": "not-an-email",
            "password": "StrongPassword123!",
        }
        response = api_client.post("/api/auth/register", payload, format="json")
        assert response.status_code == 400

    def test_weak_password_rejected(self, api_client):
        payload = {
            "username": "weakpassuser",
            "full_name": "Weak Pass",
            "email": "weak@example.com",
            "password": "123",
        }
        response = api_client.post("/api/auth/register", payload, format="json")
        assert response.status_code == 400

    def test_customer_cannot_self_assign_admin_role(self, api_client):
        payload = {
            "username": "wannabeadmin",
            "full_name": "Wannabe Admin",
            "email": "wannabe@example.com",
            "password": "StrongPassword123!",
            "role": "ADMIN",
            "is_staff": True,
            "is_superuser": True,
        }
        response = api_client.post("/api/auth/register", payload, format="json")
        # Either rejected with 400 or forced to CUSTOMER; never creates an ADMIN
        assert response.status_code in (201, 400)
        assert not User.objects.filter(username="wannabeadmin", role=User.Role.ADMIN).exists()
        assert not User.objects.filter(username="wannabeadmin", is_superuser=True).exists()

    def test_successful_login_with_username_and_email(self, api_client, customer_user):
        # Login with username
        res_username = api_client.post(
            "/api/auth/login",
            {"identifier": customer_user.username, "password": "StrongPassword123!"},
            format="json",
        )
        assert res_username.status_code == 200
        assert "access" in res_username.data
        assert "refresh" in res_username.data
        assert res_username.data["user"]["role"] == "CUSTOMER"

        # Login with email
        res_email = api_client.post(
            "/api/auth/login",
            {"identifier": customer_user.email, "password": "StrongPassword123!"},
            format="json",
        )
        assert res_email.status_code == 200
        assert "access" in res_email.data
        assert "refresh" in res_email.data

    def test_login_incorrect_password_rejected(self, api_client, customer_user):
        response = api_client.post(
            "/api/auth/login",
            {"identifier": customer_user.email, "password": "WrongPassword!"},
            format="json",
        )
        assert response.status_code == 401

    def test_missing_jwt_rejected_on_protected_endpoint(self, api_client):
        response = api_client.get("/api/auth/me")
        assert response.status_code == 401

    def test_invalid_jwt_rejected_on_protected_endpoint(self, api_client):
        api_client.credentials(HTTP_AUTHORIZATION="Bearer invalid.jwt.token")
        response = api_client.get("/api/auth/me")
        assert response.status_code == 401

    def test_valid_jwt_accesses_protected_endpoint(self, api_client, customer_user):
        login_res = api_client.post(
            "/api/auth/login",
            {"identifier": customer_user.username, "password": "StrongPassword123!"},
            format="json",
        )
        token = login_res.data["access"]
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        me_res = api_client.get("/api/auth/me")
        assert me_res.status_code == 200
        assert me_res.data["username"] == customer_user.username
        assert me_res.data["email"] == customer_user.email

    def test_refresh_token_returns_new_access_token(self, api_client, customer_user):
        login_res = api_client.post(
            "/api/auth/login",
            {"identifier": customer_user.username, "password": "StrongPassword123!"},
            format="json",
        )
        refresh_token = login_res.data["refresh"]
        refresh_res = api_client.post(
            "/api/auth/refresh",
            {"refresh": refresh_token},
            format="json",
        )
        assert refresh_res.status_code == 200
        assert "access" in refresh_res.data

    def test_create_admin_management_command(self):
        call_command(
            "create_admin",
            username="cmd_admin",
            email="cmd_admin@example.com",
            full_name="Command Admin",
            password="CmdAdminPassword123!",
        )
        admin = User.objects.get(username="cmd_admin")
        assert admin.role == User.Role.ADMIN
        assert admin.is_admin is True
        assert admin.check_password("CmdAdminPassword123!")
