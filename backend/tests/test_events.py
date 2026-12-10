from datetime import date, time, timedelta
from decimal import Decimal
import pytest
from django.utils import timezone


@pytest.fixture
def future_date():
    return timezone.localdate() + timedelta(days=10)


@pytest.fixture
def past_date():
    return timezone.localdate() - timedelta(days=5)


def make_event_payload(**overrides):
    future = timezone.localdate() + timedelta(days=14)
    payload = {
        "event_code": "EVT-1001",
        "name": "Incubyte Tech Summit",
        "description": "Annual engineering and craft conference.",
        "venue": "Pune Convention Center",
        "category": "Conference",
        "event_date": future.isoformat(),
        "event_time": "18:30:00",
        "ticket_price": "999.00",
        "total_seats": 100,
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
class TestEventManagement:
    def test_admin_can_create_event(self, admin_client):
        payload = make_event_payload()
        response = admin_client.post("/api/events", payload, format="json")

        assert response.status_code == 201
        assert response.data["event_code"] == "EVT-1001"
        assert response.data["name"] == "Incubyte Tech Summit"
        assert response.data["total_seats"] == 100
        assert response.data["available_seats"] == 100
        assert Decimal(response.data["ticket_price"]) == Decimal("999.00")

    def test_customer_cannot_create_event(self, customer_client):
        response = customer_client.post("/api/events", make_event_payload(), format="json")
        assert response.status_code == 403

    def test_unauthenticated_cannot_create_event(self, api_client):
        response = api_client.post("/api/events", make_event_payload(), format="json")
        assert response.status_code == 401

    def test_duplicate_event_code_rejected_on_create(self, admin_client):
        res1 = admin_client.post("/api/events", make_event_payload(event_code="DUP-01"), format="json")
        assert res1.status_code == 201

        res2 = admin_client.post(
            "/api/events",
            make_event_payload(event_code="DUP-01", name="Different Event"),
            format="json",
        )
        assert res2.status_code == 400
        assert "event_code" in str(res2.data).lower() or "code" in str(res2.data).lower()

    def test_negative_price_and_invalid_seats_rejected(self, admin_client):
        bad_price = admin_client.post(
            "/api/events",
            make_event_payload(event_code="BAD-PRICE", ticket_price="-50.00"),
            format="json",
        )
        assert bad_price.status_code == 400

        bad_seats = admin_client.post(
            "/api/events",
            make_event_payload(event_code="BAD-SEATS", total_seats=0),
            format="json",
        )
        assert bad_seats.status_code == 400

    def test_admin_can_update_event_and_duplicate_code_rejected(self, admin_client):
        ev1 = admin_client.post("/api/events", make_event_payload(event_code="UPD-01"), format="json").data
        ev2 = admin_client.post(
            "/api/events",
            make_event_payload(event_code="UPD-02", name="Second Event"),
            format="json",
        ).data

        # Valid update keeping own code
        update_payload = make_event_payload(
            event_code="UPD-01",
            name="Updated Tech Summit",
            ticket_price="1250.00",
        )
        res_ok = admin_client.put(f"/api/events/{ev1['id']}", update_payload, format="json")
        assert res_ok.status_code == 200
        assert res_ok.data["name"] == "Updated Tech Summit"

        # Invalid update colliding with ev2's event_code
        collide_payload = make_event_payload(event_code=ev2["event_code"], name="Collision")
        res_dup = admin_client.put(f"/api/events/{ev1['id']}", collide_payload, format="json")
        assert res_dup.status_code == 400

    def test_customer_cannot_update_event(self, admin_client, customer_client):
        ev = admin_client.post("/api/events", make_event_payload(event_code="UPD-03"), format="json").data
        res = customer_client.put(
            f"/api/events/{ev['id']}",
            make_event_payload(event_code="UPD-03", name="Hacked"),
            format="json",
        )
        assert res.status_code == 403

    def test_admin_can_delete_event_customer_cannot(self, admin_client, customer_client):
        ev = admin_client.post("/api/events", make_event_payload(event_code="DEL-01"), format="json").data

        cust_res = customer_client.delete(f"/api/events/{ev['id']}")
        assert cust_res.status_code == 403

        admin_res = admin_client.delete(f"/api/events/{ev['id']}")
        assert admin_res.status_code == 204

        get_res = admin_client.get(f"/api/events/{ev['id']}")
        assert get_res.status_code == 404


@pytest.mark.django_db
class TestEventListingAndSearch:
    @pytest.fixture(autouse=True)
    def seed_events(self, admin_client):
        today = timezone.localdate()
        events_data = [
            make_event_payload(
                event_code="CON-1",
                name="Coldplay Live India",
                venue="DY Patil Stadium, Mumbai",
                category="Concert",
                event_date=(today + timedelta(days=5)).isoformat(),
                ticket_price="2500.00",
                total_seats=500,
            ),
            make_event_payload(
                event_code="CONF-1",
                name="PyCon India",
                venue="NIMHANS Convention, Bengaluru",
                category="Conference",
                event_date=(today + timedelta(days=15)).isoformat(),
                ticket_price="1200.00",
                total_seats=300,
            ),
            make_event_payload(
                event_code="SPT-1",
                name="IPL Finale",
                venue="Narendra Modi Stadium, Ahmedabad",
                category="Sports",
                event_date=(today + timedelta(days=25)).isoformat(),
                ticket_price="1800.00",
                total_seats=1000,
            ),
            make_event_payload(
                event_code="THT-1",
                name="Hamilton Musical",
                venue="NCPA Theatre, Mumbai",
                category="Theatre",
                event_date=(today + timedelta(days=30)).isoformat(),
                ticket_price="3500.00",
                total_seats=200,
            ),
            make_event_payload(
                event_code="PAST-1",
                name="Last Month Jazz Night",
                venue="Blue Frog, Mumbai",
                category="Concert",
                event_date=(today - timedelta(days=3)).isoformat(),
                ticket_price="800.00",
                total_seats=100,
            ),
        ]
        for payload in events_data:
            res = admin_client.post("/api/events", payload, format="json")
            assert res.status_code == 201

    def test_past_events_excluded_from_upcoming_listing(self, api_client):
        response = api_client.get("/api/events")
        assert response.status_code == 200
        codes = [e["event_code"] for e in response.data["results"]]
        assert "PAST-1" not in codes
        assert len(codes) == 4

    def test_search_by_name(self, api_client):
        response = api_client.get("/api/events/search?name=Coldplay")
        assert response.status_code == 200
        assert response.data["count"] == 1
        assert response.data["results"][0]["event_code"] == "CON-1"

    def test_search_by_venue(self, api_client):
        response = api_client.get("/api/events/search?venue=Mumbai")
        assert response.status_code == 200
        codes = {e["event_code"] for e in response.data["results"]}
        assert codes == {"CON-1", "THT-1"}

    def test_search_by_category(self, api_client):
        response = api_client.get("/api/events/search?category=Conference")
        assert response.status_code == 200
        assert response.data["count"] == 1
        assert response.data["results"][0]["event_code"] == "CONF-1"

    def test_filter_by_date_range(self, api_client):
        today = timezone.localdate()
        start = (today + timedelta(days=10)).isoformat()
        end = (today + timedelta(days=26)).isoformat()
        response = api_client.get(f"/api/events/search?start_date={start}&end_date={end}")
        assert response.status_code == 200
        codes = {e["event_code"] for e in response.data["results"]}
        assert codes == {"CONF-1", "SPT-1"}

    def test_filter_by_price_range(self, api_client):
        response = api_client.get("/api/events/search?min_price=1500&max_price=2600")
        assert response.status_code == 200
        codes = {e["event_code"] for e in response.data["results"]}
        assert codes == {"CON-1", "SPT-1"}

    def test_combined_filters(self, api_client):
        today = timezone.localdate()
        start = (today + timedelta(days=1)).isoformat()
        end = (today + timedelta(days=20)).isoformat()
        response = api_client.get(
            f"/api/events/search?venue=Mumbai&category=Concert&start_date={start}&end_date={end}&min_price=2000&max_price=3000"
        )
        assert response.status_code == 200
        assert response.data["count"] == 1
        assert response.data["results"][0]["event_code"] == "CON-1"


@pytest.mark.django_db
class TestAddSeats:
    def test_admin_adds_seats_updates_total_and_available(self, admin_client):
        ev = admin_client.post(
            "/api/events",
            make_event_payload(event_code="SEAT-01", total_seats=50),
            format="json",
        ).data

        res = admin_client.post(f"/api/events/{ev['id']}/add-seats", {"seats": 25}, format="json")
        assert res.status_code == 200
        assert res.data["total_seats"] == 75
        assert res.data["available_seats"] == 75

    def test_customer_cannot_add_seats(self, admin_client, customer_client):
        ev = admin_client.post("/api/events", make_event_payload(event_code="SEAT-02"), format="json").data
        res = customer_client.post(f"/api/events/{ev['id']}/add-seats", {"seats": 10}, format="json")
        assert res.status_code == 403

    @pytest.mark.parametrize("bad_seats", [0, -5, 2.5, "ten", None, True])
    def test_invalid_seat_quantities_rejected(self, admin_client, bad_seats):
        ev = admin_client.post(
            "/api/events",
            make_event_payload(event_code="SEAT-03", total_seats=40),
            format="json",
        ).data
        payload = {} if bad_seats is None else {"seats": bad_seats}
        res = admin_client.post(f"/api/events/{ev['id']}/add-seats", payload, format="json")
        assert res.status_code == 400
