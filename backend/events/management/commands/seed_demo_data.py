"""Management command to seed realistic demo events and sample accounts."""

from datetime import time, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone
from events.models import Event

User = get_user_model()


class Command(BaseCommand):
    help = "Seed realistic upcoming events for local development and integration testing."

    def handle(self, *args, **options):
        today = timezone.localdate()

        sample_events = [
            {
                "event_code": "CON-2026-01",
                "name": "Symphony of Strings — Live Arena Tour",
                "description": (
                    "Experience an electrifying evening of contemporary fusion, acoustic sets, "
                    "and symphonic arrangements performed live under open skies."
                ),
                "venue": "DY Patil Stadium, Navi Mumbai",
                "category": Event.Category.CONCERT,
                "event_date": today + timedelta(days=12),
                "event_time": time(19, 30),
                "ticket_price": Decimal("2499.00"),
                "total_seats": 400,
                "available_seats": 400,
                "image_url": "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80",
            },
            {
                "event_code": "CONF-2026-02",
                "name": "Incubyte Software Craft & TDD Summit",
                "description": (
                    "A full-day engineering conference focused on Test-Driven Development, "
                    "evolutionary architecture, distributed systems, and clean code practices."
                ),
                "venue": "Jio World Convention Centre, Mumbai",
                "category": Event.Category.CONFERENCE,
                "event_date": today + timedelta(days=18),
                "event_time": time(9, 30),
                "ticket_price": Decimal("1499.00"),
                "total_seats": 250,
                "available_seats": 250,
                "image_url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
            },
            {
                "event_code": "SPT-2026-03",
                "name": "Premier T20 Championship Night",
                "description": (
                    "High-voltage floodlit T20 cricket clash featuring top international stars "
                    "and stadium fan zones."
                ),
                "venue": "M. Chinnaswamy Stadium, Bengaluru",
                "category": Event.Category.SPORTS,
                "event_date": today + timedelta(days=24),
                "event_time": time(19, 0),
                "ticket_price": Decimal("1800.00"),
                "total_seats": 800,
                "available_seats": 800,
                "image_url": "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80",
            },
            {
                "event_code": "THT-2026-04",
                "name": "The Glass Menagerie — Revival",
                "description": (
                    "Critically acclaimed repertory staging of the timeless dramatic classic with "
                    "live chamber score."
                ),
                "venue": "NCPA Tata Theatre, Mumbai",
                "category": Event.Category.THEATRE,
                "event_date": today + timedelta(days=30),
                "event_time": time(18, 30),
                "ticket_price": Decimal("950.00"),
                "total_seats": 180,
                "available_seats": 180,
                "image_url": "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80",
            },
            {
                "event_code": "CON-2026-05",
                "name": "Midnight Indie & Synthwave Festival",
                "description": (
                    "Six acclaimed indie bands, immersive visual installations, and artisan food pop-ups."
                ),
                "venue": "Jawaharlal Nehru Stadium, New Delhi",
                "category": Event.Category.CONCERT,
                "event_date": today + timedelta(days=35),
                "event_time": time(17, 0),
                "ticket_price": Decimal("1200.00"),
                "total_seats": 300,
                "available_seats": 12,
                "image_url": "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80",
            },
            {
                "event_code": "OTH-2026-06",
                "name": "Culinary & Design Makers Expo",
                "description": (
                    "Interactive workshops, live tastings, and curated exhibitions from 60+ creators."
                ),
                "venue": "HITEX Exhibition Center, Hyderabad",
                "category": Event.Category.OTHER,
                "event_date": today + timedelta(days=42),
                "event_time": time(11, 0),
                "ticket_price": Decimal("500.00"),
                "total_seats": 150,
                "available_seats": 150,
                "image_url": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
            },
        ]

        created_count = 0
        for item in sample_events:
            _, created = Event.objects.get_or_create(
                event_code=item["event_code"],
                defaults=item,
            )
            if created:
                created_count += 1

        self.stdout.write(
            self.style.SUCCESS(f"Seeded {created_count} new demo events (total {Event.objects.count()}).")
        )
