"""Management command to securely create an ADMIN user."""

from getpass import getpass
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

User = get_user_model()


class Command(BaseCommand):
    help = "Create an administrative (ADMIN) user securely."

    def add_arguments(self, parser):
        parser.add_argument("--username", type=str, help="Admin username")
        parser.add_argument("--email", type=str, help="Admin email address")
        parser.add_argument("--full-name", type=str, default="", help="Admin full name")
        parser.add_argument("--password", type=str, help="Admin password (prompts if omitted)")

    def handle(self, *args, **options):
        username = (options.get("username") or input("Username: ")).strip()
        email = (options.get("email") or input("Email: ")).strip().lower()
        full_name = (options.get("full_name") or "").strip()
        if not full_name and not options.get("username"):
            full_name = input("Full name: ").strip()
        elif not full_name:
            full_name = username

        password = options.get("password")
        if not password:
            password = getpass("Password: ")
            confirm = getpass("Confirm password: ")
            if password != confirm:
                raise CommandError("Passwords do not match.")

        if User.objects.filter(username__iexact=username).exists():
            raise CommandError(f"User with username '{username}' already exists.")
        if User.objects.filter(email__iexact=email).exists():
            raise CommandError(f"User with email '{email}' already exists.")

        try:
            validate_password(password)
        except ValidationError as exc:
            raise CommandError("; ".join(exc.messages))

        admin_user = User.objects.create_admin(
            username=username,
            email=email,
            password=password,
            full_name=full_name,
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Admin user '{admin_user.username}' ({admin_user.email}) created successfully."
            )
        )
