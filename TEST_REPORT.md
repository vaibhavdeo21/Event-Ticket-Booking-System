# Test Report — Event Ticket Booking System

## Summary

| Suite | Framework | Total | Passed | Failed | Skipped | Coverage / Status |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Backend API & Business Logic | `pytest` + `pytest-django` + `pytest-cov` (PostgreSQL 18.4) | 57 | 57 | 0 | 0 | 90% statements (727 stmts, 72 missed) |
| Frontend UI & Routing | `Vitest` + React Testing Library (`jsdom`) | 10 | 10 | 0 | 0 | 6 / 6 test files passed |
| Frontend Type Check & Build | `tsc -b && vite build` | — | — | — | — | Passed (0 TypeScript errors) |
| End-to-End Integration | Live Django + PostgreSQL + React SPA | 6 journeys | 6 | 0 | 0 | Verified in browser (`screenshots/`) |

---

## 1. Backend Test Execution & Coverage

### Reproduce Command

```bash
cd backend
.\.venv\Scripts\pytest.exe --cov=accounts --cov=events --cov=bookings --cov=config --cov-report=term-missing
```

*(On Linux/macOS: `./.venv/bin/pytest --cov=accounts --cov=events --cov=bookings --cov=config --cov-report=term-missing`)*

### Observed Output

```text
============================= test session starts =============================
platform win32 -- Python 3.14.3, pytest-9.2.0, pluggy-1.7.0 -- D:\Incubyte\backend\.venv\Scripts\python.exe
cachedir: .pytest_cache
django: version: 6.1.4, settings: config.settings (from ini)
rootdir: D:\Incubyte\backend
configfile: pytest.ini
plugins: cov-7.1.0, django-4.14.0
collecting ... collected 57 items

tests/test_auth.py::TestAuthentication (13 tests) ........................ PASSED
tests/test_bookings.py::TestBookingCreation (13 tests) ................... PASSED
tests/test_bookings.py::TestBookingOwnershipAndCancellation (5 tests) .... PASSED
tests/test_bookings.py::TestAdminAnalytics (2 tests) ..................... PASSED
tests/test_events.py::TestEventManagement (8 tests) ...................... PASSED
tests/test_events.py::TestEventListingAndSearch (7 tests) ................ PASSED
tests/test_events.py::TestAddSeats (8 tests) ............................. PASSED
tests/test_bookings.py::TestConcurrentBookingSafety (1 test) ............. PASSED

=============================== tests coverage ================================
Name                                           Stmts   Miss  Cover   Missing
----------------------------------------------------------------------------
accounts\admin.py                                 10      0   100%
accounts\management\commands\create_admin.py      37     10    73%
accounts\models.py                                53      8    85%
accounts\permissions.py                            6      0   100%
accounts\serializers.py                           37      4    89%
accounts\services.py                              24      1    96%
accounts\urls.py                                   3      0   100%
accounts\views.py                                 30      0   100%
bookings\admin.py                                  7      0   100%
bookings\admin_urls.py                             4      0   100%
bookings\models.py                                30      1    97%
bookings\serializers.py                           27      0   100%
bookings\services.py                              46      1    98%
bookings\urls.py                                   3      0   100%
bookings\views.py                                 34      0   100%
config\exceptions.py                              21      6    71%
config\settings.py                                29      0   100%
config\urls.py                                     3      0   100%
config\validators.py                              19      2    89%
events\admin.py                                    7      0   100%
events\models.py                                  40      1    98%
events\serializers.py                             54      5    91%
events\services.py                                62      7    89%
events\urls.py                                     4      0   100%
events\views.py                                   78      0   100%
----------------------------------------------------------------------------
TOTAL                                            727     72    90%
======================== 57 passed in 63.38s (0:01:03) ========================
```

### Key Scenarios Covered

- **Authentication & RBAC (13 tests):** Registration, password hashing, duplicate email/username rejection, invalid email/weak password rejection, prevention of self-assigned `ADMIN` role/flags, username/email login, invalid credentials (`401`), missing/invalid JWT (`401`), token refresh, and `create_admin` management command.
- **Event Management, Search & Add Seats (23 tests):** Admin-only create/update/delete, customer/unauthenticated rejection (`403`/`401`), duplicate `event_code` rejection on create & update, negative price / invalid seats rejection, exclusion of past events from upcoming listings, search by name/venue/category, date range & price range filters, combinable filters, and strict integer validation on `/add-seats`.
- **Booking, Cancellation, Analytics & Concurrency (21 tests):** Booking creation & seat deduction, historical `ticket_price_at_booking` preservation after admin price changes, unauthenticated/missing-event/past-event/past-same-day-time rejections, parametrized invalid ticket counts (`0`, `-2`, `2.5`, `"abc"`, `True`, `None`), over-capacity rejection, booking ownership isolation, cross-user cancellation prevention (`403`), seat restoration on cancellation without record deletion, double cancellation rejection, post-event-start cancellation rejection, admin stats/events/bookings endpoints, consistent `{ detail, errors }` error payloads, and multi-threaded PostgreSQL `select_for_update()` concurrent booking test (6 threads competing for 4 seats — exactly 2 succeed, 4 fail, 0 oversold).

---

## 2. Frontend Test Execution

### Reproduce Command

```bash
cd frontend
npm test
npm run build
```

### Observed Output (`vitest run`)

```text
 ✓ src/test/MyBookingsPage.test.tsx (1 test) 401ms
 ✓ src/test/EventDetailsPage.test.tsx (1 test) 574ms
 ✓ src/test/EventsPage.test.tsx (1 test) 580ms
 ✓ src/test/LoginPage.test.tsx (2 tests) 794ms
 ✓ src/test/ProtectedRoutes.test.tsx (3 tests) 306ms
 ✓ src/test/RegisterPage.test.tsx (2 tests) 2599ms

 Test Files  6 passed (6)
      Tests  10 passed (10)
   Start at  23:38:06
   Duration  5.74s
```

### Observed Output (`tsc -b && vite build`)

```text
vite v6.4.6 building for production...
transforming...
✓ 2092 modules transformed.
dist/index.html                   0.80 kB │ gzip:   0.46 kB
dist/assets/index-ByXAY5fC.css   33.94 kB │ gzip:   6.29 kB
dist/assets/index-DteOSxV_.js   820.02 kB │ gzip: 235.85 kB
✓ built in 6.87s
```

---

## 3. End-to-End Integration Verification

Verified live in a real browser against `http://localhost:5173` (React + Vite) backed by `http://localhost:8000` (Django REST Framework) and PostgreSQL 18.4:

1. **Home Page (`01-home-page.png`):** Loaded 6 seeded upcoming events from PostgreSQL via `GET /api/events`.
2. **Explore Events (`02-explore-events.png`):** Verified live backend filtering by category (`Concert`) and search query (`"Summit"`), plus filter reset.
3. **Registration & Login:** Registered `demo_customer`, redirected to `/login`, authenticated via JWT, and displayed customer navigation.
4. **Event Details & Booking (`03-event-details-booked.png`):** Selected 2 tickets for `CONF-2026-02` (₹1,499/seat → ₹2,998 total), confirmed booking, and observed `available_seats` drop from `250` to `248`.
5. **My Bookings & Cancellation (`04-my-bookings-cancel-modal.png`, `05-my-bookings-cancelled.png`):** Opened confirmation dialog explaining seat restoration, confirmed cancellation, and verified status updated to `CANCELLED`.
6. **Admin Dashboard (`06-admin-dashboard.png`, `07-admin-bookings.png`):** Logged in as `admin`, verified backend-derived KPIs (`Total Events: 6`, `Total Bookings: 1`, `Available Seats: 1792 of 2080`), Recharts breakdown, Events table (`CONF-2026-02` restored to `250 / 250`), and All Bookings table.
