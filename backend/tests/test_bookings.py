from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal
import threading
import pytest
from django.utils import timezone


def create_test_event(admin_client, **overrides):
    future = timezone.localdate() + timedelta(days=7)
    payload = {
        "event_code": "BOOK-001",
        "name": "Symphony Night",
        "description": "Live orchestral performance.",
        "venue": "Royal Opera House, Mumbai",
        "category": "Concert",
        "event_date": future.isoformat(),
        "event_time": "19:30:00",
        "ticket_price": "500.00",
        "total_seats": 20,
    }
    payload.update(overrides)
    res = admin_client.post("/api/events", payload, format="json")
    assert res.status_code == 201, res.data
    return res.data


@pytest.mark.django_db
class TestBookingCreation:
    def test_successful_booking_and_seat_deduction(self, admin_client, customer_client):
        ev = create_test_event(admin_client, total_seats=10, ticket_price="500.00")

        res = customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 3}, format="json")
        assert res.status_code == 201
        assert res.data["tickets"] == 3
        assert Decimal(res.data["ticket_price_at_booking"]) == Decimal("500.00")
        assert Decimal(res.data["total_price"]) == Decimal("1500.00")
        assert res.data["status"] == "CONFIRMED"

        ev_after = customer_client.get(f"/api/events/{ev['id']}").data
        assert ev_after["available_seats"] == 7
        assert ev_after["total_seats"] == 10

    def test_historical_booking_price_preserved_after_admin_price_change(
        self, admin_client, customer_client
    ):
        ev = create_test_event(admin_client, event_code="HIST-1", ticket_price="500.00", total_seats=15)
        booking_res = customer_client.post(
            f"/api/events/{ev['id']}/book", {"tickets": 3}, format="json"
        )
        assert booking_res.status_code == 201

        # Admin raises ticket price to 900
        upd = admin_client.patch(
            f"/api/events/{ev['id']}", {"ticket_price": "900.00"}, format="json"
        )
        assert upd.status_code == 200

        my_bookings = customer_client.get("/api/bookings/me").data
        assert len(my_bookings) == 1
        assert Decimal(my_bookings[0]["ticket_price_at_booking"]) == Decimal("500.00")
        assert Decimal(my_bookings[0]["total_price"]) == Decimal("1500.00")

    def test_booking_without_authentication_rejected(self, admin_client, api_client):
        ev = create_test_event(admin_client, event_code="UNAUTH-1")
        res = api_client.post(f"/api/events/{ev['id']}/book", {"tickets": 1}, format="json")
        assert res.status_code == 401

    def test_booking_nonexistent_event_returns_404(self, customer_client):
        res = customer_client.post(
            "/api/events/00000000-0000-0000-0000-000000000000/book",
            {"tickets": 1},
            format="json",
        )
        assert res.status_code == 404

    def test_booking_past_event_rejected(self, admin_client, customer_client):
        yesterday = timezone.localdate() - timedelta(days=1)
        ev = create_test_event(
            admin_client,
            event_code="PAST-EVT",
            event_date=yesterday.isoformat(),
            event_time="10:00:00",
        )
        res = customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 1}, format="json")
        assert res.status_code == 400

    def test_booking_today_but_past_time_rejected(self, admin_client, customer_client):
        now_local = timezone.localtime(timezone.now())
        # Pick 1 hour ago if same day, or yesterday if right after midnight
        one_hour_ago = now_local - timedelta(hours=1)
        ev = create_test_event(
            admin_client,
            event_code="PAST-TIME",
            event_date=one_hour_ago.date().isoformat(),
            event_time=one_hour_ago.time().strftime("%H:%M:%S"),
        )
        res = customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 1}, format="json")
        assert res.status_code == 400

    @pytest.mark.parametrize("bad_tickets", [0, -2, 2.5, "abc", True, None])
    def test_invalid_ticket_counts_rejected_without_modifying_seats(
        self, admin_client, customer_client, bad_tickets
    ):
        ev = create_test_event(admin_client, event_code="VAL-01", total_seats=10)
        payload = {} if bad_tickets is None else {"tickets": bad_tickets}
        res = customer_client.post(f"/api/events/{ev['id']}/book", payload, format="json")
        assert res.status_code == 400

        ev_after = customer_client.get(f"/api/events/{ev['id']}").data
        assert ev_after["available_seats"] == 10

    def test_booking_more_tickets_than_available_rejected(self, admin_client, customer_client):
        ev = create_test_event(admin_client, event_code="CAP-01", total_seats=4)
        res = customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 5}, format="json")
        assert res.status_code == 400

        ev_after = customer_client.get(f"/api/events/{ev['id']}").data
        assert ev_after["available_seats"] == 4


@pytest.mark.django_db
class TestBookingOwnershipAndCancellation:
    def test_user_only_sees_own_bookings(self, admin_client, customer_client, other_customer):
        from rest_framework.test import APIClient

        ev = create_test_event(admin_client, event_code="OWN-01", total_seats=20)
        customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 2}, format="json")

        other_client = APIClient()
        other_client.force_authenticate(user=other_customer)
        other_client.post(f"/api/events/{ev['id']}/book", {"tickets": 3}, format="json")

        my_res = customer_client.get("/api/bookings/me")
        assert my_res.status_code == 200
        assert len(my_res.data) == 1
        assert my_res.data[0]["tickets"] == 2
        assert my_res.data[0]["event_name"] == "Symphony Night"

    def test_user_cannot_cancel_another_users_booking(
        self, admin_client, customer_client, other_customer
    ):
        from rest_framework.test import APIClient

        ev = create_test_event(admin_client, event_code="CANC-OWN", total_seats=10)
        booking = customer_client.post(
            f"/api/events/{ev['id']}/book", {"tickets": 2}, format="json"
        ).data

        other_client = APIClient()
        other_client.force_authenticate(user=other_customer)
        res = other_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert res.status_code == 403

    def test_successful_cancellation_restores_seats_and_keeps_record(
        self, admin_client, customer_client
    ):
        ev = create_test_event(admin_client, event_code="CANC-OK", total_seats=10)
        booking = customer_client.post(
            f"/api/events/{ev['id']}/book", {"tickets": 4}, format="json"
        ).data

        assert customer_client.get(f"/api/events/{ev['id']}").data["available_seats"] == 6

        cancel_res = customer_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert cancel_res.status_code == 200
        assert cancel_res.data["status"] == "CANCELLED"

        assert customer_client.get(f"/api/events/{ev['id']}").data["available_seats"] == 10
        my_bookings = customer_client.get("/api/bookings/me").data
        assert len(my_bookings) == 1
        assert my_bookings[0]["status"] == "CANCELLED"

    def test_double_cancellation_rejected(self, admin_client, customer_client):
        ev = create_test_event(admin_client, event_code="CANC-DBL", total_seats=10)
        booking = customer_client.post(
            f"/api/events/{ev['id']}/book", {"tickets": 3}, format="json"
        ).data

        first = customer_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert first.status_code == 200

        second = customer_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert second.status_code == 400
        # Seats must NOT be restored twice
        assert customer_client.get(f"/api/events/{ev['id']}").data["available_seats"] == 10

    def test_cancellation_after_event_starts_rejected(self, admin_client, customer_client):
        from events.models import Event

        ev = create_test_event(admin_client, event_code="CANC-PAST", total_seats=10)
        booking = customer_client.post(
            f"/api/events/{ev['id']}/book", {"tickets": 2}, format="json"
        ).data

        # Simulate time passing / event moved to past
        yesterday = timezone.localdate() - timedelta(days=1)
        Event.objects.filter(pk=ev["id"]).update(event_date=yesterday)

        res = customer_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert res.status_code == 400


@pytest.mark.django_db
class TestAdminAnalytics:
    def test_admin_stats_reflects_bookings_and_cancellations(
        self, admin_client, customer_client
    ):
        ev = create_test_event(admin_client, event_code="STAT-1", total_seats=20, ticket_price="400.00")
        b1 = customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 3}, format="json").data
        b2 = customer_client.post(f"/api/events/{ev['id']}/book", {"tickets": 2}, format="json").data
        customer_client.post(f"/api/bookings/{b2['id']}/cancel")

        stats_res = admin_client.get("/api/admin/stats")
        assert stats_res.status_code == 200
        assert stats_res.data["total_events"] == 1
        assert stats_res.data["total_bookings"] == 2
        assert stats_res.data["confirmed_bookings"] == 1
        assert stats_res.data["cancelled_bookings"] == 1
        assert stats_res.data["total_tickets_sold"] == 3
        assert stats_res.data["total_available_seats"] == 17
        assert Decimal(str(stats_res.data["total_revenue"])) == Decimal("1200.00")

        cust_stats = customer_client.get("/api/admin/stats")
        assert cust_stats.status_code == 403

        admin_events = admin_client.get("/api/admin/events")
        assert admin_events.status_code == 200
        assert len(admin_events.data) == 1

        admin_bookings = admin_client.get("/api/admin/bookings")
        assert admin_bookings.status_code == 200
        assert len(admin_bookings.data) == 2
        assert "user_email" in admin_bookings.data[0]

        cust_bookings = customer_client.get("/api/admin/bookings")
        assert cust_bookings.status_code == 403

    def test_consistent_error_payload_format(self, customer_client):
        res = customer_client.post(
            "/api/events/00000000-0000-0000-0000-000000000000/book",
            {"tickets": 0},
            format="json",
        )
        assert res.status_code == 400
        assert "detail" in res.data
        assert "errors" in res.data


@pytest.mark.django_db(transaction=True)
class TestConcurrentBookingSafety:
    def test_concurrent_bookings_never_oversell_available_seats(self, db):
        from django.contrib.auth import get_user_model
        from django.db import connections
        from events.models import Event
        from bookings.models import Booking
        from bookings.services import book_tickets

        User = get_user_model()
        users = [
            User.objects.create_user(
                username=f"conc_user_{i}",
                email=f"conc_{i}@example.com",
                password="StrongPassword123!",
                full_name=f"Concurrent User {i}",
            )
            for i in range(6)
        ]

        future = timezone.localdate() + timedelta(days=10)
        event = Event.objects.create(
            event_code="CONC-001",
            name="Limited VIP Show",
            description="Only 4 seats total.",
            venue="Intimate Hall",
            category="Concert",
            event_date=future,
            event_time="20:00:00",
            ticket_price=Decimal("1000.00"),
            total_seats=4,
            available_seats=4,
        )

        # 6 concurrent users each try to book 2 seats (only 2 bookings = 4 seats can succeed)
        barrier = threading.Barrier(len(users))
        results = []
        lock = threading.Lock()

        def attempt_booking(user):
            try:
                barrier.wait(timeout=5)
                booking = book_tickets(user=user, event_id=event.id, tickets=2)
                with lock:
                    results.append(("success", booking.id))
            except Exception as exc:
                with lock:
                    results.append(("failed", str(exc)))
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=6) as executor:
            list(executor.map(attempt_booking, users))

        event.refresh_from_db()
        successes = [r for r in results if r[0] == "success"]
        failures = [r for r in results if r[0] == "failed"]

        assert len(successes) == 2
        assert len(failures) == 4
        assert event.available_seats == 0
        assert Booking.objects.filter(event=event, status="CONFIRMED").count() == 2
