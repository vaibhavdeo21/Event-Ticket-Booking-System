# EventPulse — Event Ticket Booking System (Incubyte TDD Kata)

A production-quality, full-stack **Event Ticket Booking System** built using **Django, Django REST Framework, SimpleJWT, PostgreSQL, React, TypeScript, and Tailwind CSS**, developed with strict **Test-Driven Development (RED → GREEN → REFACTOR)**.

---

## Problem Statement

Design and build a secure, concurrency-safe event ticketing platform where customers can discover upcoming events, search and filter by multiple criteria, book tickets with real-time seat validation and locked historical pricing, and cancel eligible bookings before an event starts — while administrators manage events, add seat capacity, and monitor backend-derived booking and revenue analytics.

---

## Features

### Customer Experience
- **Authentication & Security:** Customer registration and login via username or email using JWT access/refresh tokens with automatic access token refresh.
- **Event Discovery & Search:** Browse upcoming events (past events automatically excluded) with combinable backend filters for keyword (`q`/`name`), `venue`, `category`, date range (`start_date`/`end_date`), price range (`min_price`/`max_price`), sorting, and pagination.
- **Ticket Booking:** Interactive quantity selector with real-time total calculation, strict integer & capacity validation, and atomic seat deduction.
- **My Bookings & Cancellation:** View personal booking history with locked unit/total prices at booking time, and cancel eligible upcoming bookings via an explicit confirmation modal that restores seats atomically.

### Administrator Experience
- **Role-Protected Admin Dashboard (`/admin`):** Backend-derived KPIs (total events, total bookings, tickets sold, available seats, confirmed revenue) and Recharts analytics by category.
- **Event Lifecycle Management:** Create, edit, and delete events with unique `event_code` enforcement and capacity guards.
- **Capacity Expansion:** Atomically add seats (`POST /api/events/:id/add-seats`) updating both `total_seats` and `available_seats`.
- **Bookings Oversight:** Inspect all customer bookings and statuses across the platform.

---

## Technology Stack

- **Backend:** Python 3.14, Django 6.1, Django REST Framework 3.18, `djangorestframework-simplejwt` 5.5, `django-cors-headers`, `python-dotenv`
- **Database:** PostgreSQL 18 (`psycopg[binary]`), Django ORM with `CheckConstraint`s, indexes, and row-level locking (`select_for_update()`)
- **Backend Testing:** `pytest`, `pytest-django`, `pytest-cov`
- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Axios, React Hook Form, Zod, Lucide React, Recharts
- **Frontend Testing:** Vitest, React Testing Library, `@testing-library/user-event`, `jsdom`

---

## System Architecture

```text
event-ticket-booking/
├── backend/
│   ├── config/             # Settings, root URLs, custom exception handler, shared validators
│   ├── accounts/           # Custom User model, JWT auth services/views, RBAC permissions, create_admin command
│   ├── events/             # Event model, search/filter/seat services, CRUD views, seed_demo_data command
│   ├── bookings/           # Booking model, atomic book/cancel services, admin analytics & views
│   ├── tests/              # Pytest suites (auth, events, bookings, concurrency)
│   ├── manage.py
│   ├── pytest.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, Footer, EventCard, Skeleton, ConfirmModal, ProtectedRoute
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── layouts/        # MainLayout
│   │   ├── pages/          # Home, Register, Login, Events, EventDetails, MyBookings, AdminDashboard
│   │   ├── services/       # Axios instance + typed API clients (auth, event, booking, admin)
│   │   ├── test/           # Vitest + React Testing Library suites
│   │   ├── types/          # Shared TypeScript interfaces
│   │   └── utils/          # Currency/date formatters, error parser, category imagery fallbacks
│   ├── package.json
│   └── .env.example
├── prompts/                # Complete, unedited AI conversation history logs (JSONL)
├── screenshots/            # Verified E2E application screenshots
├── docker-compose.yml      # Optional local PostgreSQL container
├── TEST_REPORT.md          # Complete test execution and coverage report
└── README.md
```

---

## Database Schema

### 1. `users` (`accounts.User`)
- `id` (`UUIDField`, PK)
- `username` (`CharField`, unique, indexed)
- `full_name` (`CharField`)
- `email` (`EmailField`, unique, indexed)
- `password` (`CharField`, PBKDF2/Django hashed)
- `role` (`CUSTOMER` | `ADMIN`, default `CUSTOMER`, indexed)
- `is_active`, `is_staff`, `created_at`, `updated_at`

### 2. `events` (`events.Event`)
- `id` (`UUIDField`, PK)
- `event_code` (`CharField`, unique, indexed)
- `name`, `description`, `venue`, `category` (`Concert` | `Conference` | `Sports` | `Theatre` | `Other`)
- `event_date` (`DateField`), `event_time` (`TimeField`)
- `ticket_price` (`DecimalField(10, 2)`)
- `total_seats` (`PositiveIntegerField`), `available_seats` (`PositiveIntegerField`)
- `image_url`, `created_at`, `updated_at`
- **DB Constraints:** `ticket_price >= 0`, `total_seats >= 1`, `available_seats >= 0`, `available_seats <= total_seats`

### 3. `bookings` (`bookings.Booking`)
- `id` (`UUIDField`, PK)
- `user` (`ForeignKey -> users`)
- `event` (`ForeignKey -> events`)
- `tickets` (`PositiveIntegerField`)
- `ticket_price_at_booking` (`DecimalField(10, 2)`) — immutable price snapshot at booking time
- `total_price` (`DecimalField(12, 2)`)
- `booking_date` (`DateTimeField`)
- `status` (`CONFIRMED` | `CANCELLED`, indexed)
- `created_at`, `updated_at`
- **DB Constraints:** `tickets >= 1`, `ticket_price_at_booking >= 0`, `total_price >= 0`

---

## API Endpoints

All routes live under `/api/`:

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `CUSTOMER` account (blocks role escalation) |
| `POST` | `/api/auth/login` | Public | Login by username or email; returns `access`, `refresh`, and `user` |
| `POST` | `/api/auth/refresh` | Public | Exchange refresh token for a new access token |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile |

### Events
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | Paginated list of upcoming events (excludes past events) |
| `GET` | `/api/events/search` | Public | Search & filter by `q`, `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`, `sort`, `page` |
| `GET` | `/api/events/:id` | Public | Retrieve single event details |
| `POST` | `/api/events` | `ADMIN` | Create a new event (enforces unique `event_code`) |
| `PUT`/`PATCH` | `/api/events/:id` | `ADMIN` | Update event details |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete an event |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically increase `total_seats` and `available_seats` |

### Bookings & Admin Analytics
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book `tickets` using `select_for_update()` |
| `GET` | `/api/bookings/me` | Authenticated | Return authenticated user's bookings with locked prices |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel `CONFIRMED` booking before event start and restore seats |
| `GET` | `/api/admin/stats` | `ADMIN` | Backend-derived totals, revenue, and category breakdown |
| `GET` | `/api/admin/events` | `ADMIN` | List all events including past events |
| `GET` | `/api/admin/bookings` | `ADMIN` | List all platform bookings with customer metadata |

---

## Booking, Cancellation & Concurrency Architecture

1. **Booking Workflow:** Inside `transaction.atomic()`, the service acquires a PostgreSQL row lock (`Event.objects.select_for_update()`), validates timezone-aware `event.has_started`, verifies strict integer `tickets` and `available_seats >= tickets`, deducts `available_seats`, snapshots `ticket_price_at_booking`, computes `total_price`, and creates the `CONFIRMED` booking. Concurrent requests serialize cleanly on the event row, preventing overselling.
2. **Cancellation Workflow:** Inside `transaction.atomic()`, the service locks the booking and event rows, verifies `booking.user_id == user.id` (403 otherwise), rejects already-cancelled bookings or started events (400), sets status to `CANCELLED` (preserving audit history), and restores `booking.tickets` to `event.available_seats`.
3. **Authorization:** Public registration hardcodes `role = CUSTOMER` and rejects self-supplied elevated roles/flags. All administrative actions require `IsAdminRole` on the backend.

---

## Setup & Running Locally

### 1. Database (PostgreSQL)

Create a PostgreSQL database named `event_booking_db` (or start the optional Docker container):

```bash
docker compose up -d
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your PostgreSQL DB_PASSWORD and DJANGO_SECRET_KEY

python manage.py migrate
```

#### Create an Admin User & Seed Demo Events

```bash
python manage.py create_admin --username admin --email admin@eventpulse.com --full-name "EventPulse Admin" --password "AdminPassword123!"
python manage.py seed_demo_data
```

#### Run Backend Server

```bash
python manage.py runserver 8000
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --port 5173
```

Open `http://localhost:5173/` in your browser.

---

## Executing Tests

### Backend Tests & Coverage

```bash
cd backend
pytest --cov=accounts --cov=events --cov=bookings --cov=config --cov-report=term-missing
```

### Frontend Tests & Production Build

```bash
cd frontend
npm test
npm run build
```

See [TEST_REPORT.md](./TEST_REPORT.md) for full observed outputs (57/57 backend tests passing with 90% coverage; 10/10 frontend tests passing).

---

## Screenshots

| Home Page | Explore Events |
| --- | --- |
| ![Home Page](screenshots/01-home-page.png) | ![Explore Events](screenshots/02-explore-events.png) |

| Event Details & Booking Confirmation | Cancel Confirmation Modal |
| --- | --- |
| ![Event Details Booked](screenshots/03-event-details-booked.png) | ![Cancel Confirmation](screenshots/04-my-bookings-cancel-modal.png) |

| Cancelled Booking State | Admin Dashboard & Analytics |
| --- | --- |
| ![My Bookings Cancelled](screenshots/05-my-bookings-cancelled.png) | ![Admin Dashboard](screenshots/06-admin-dashboard.png) |

---

## My AI Usage

- **AI Tools Used:** Antigravity AI coding assistant (powered by Gemini 4 Hydrogen (High)) for full-stack implementation, TDD test scaffolding, and code review; Antigravity Browser Subagent (Gemini Flash) for automated end-to-end UI verification and screenshot capture.
- **How AI Was Used:**
  - Assisted in designing the modular Django architecture (`accounts`, `events`, `bookings`, shared validators) and React + TypeScript component structure.
  - Followed strict TDD (RED → GREEN → REFACTOR): wrote failing pytest suites for auth, events, bookings, and multi-threaded concurrency before implementing models, serializers, and services.
  - Generated React Hook Form + Zod validation forms, Axios token-refresh interceptors, Recharts admin analytics, and Vitest + React Testing Library tests.
  - Verified live application journeys in a headless browser against PostgreSQL.
- **Manual Review & Corrections / Limitations Encountered:**
  - **DRF Exception Handler Setting Bug:** Coverage reporting revealed `config/exceptions.py` was at `0%` because `DEFAULT_EXCEPTION_HANDLER` was used instead of DRF's actual key `EXCEPTION_HANDLER`. Corrected in `backend/config/settings.py` and verified with a dedicated test.
  - **Vitest Query Collision:** Password visibility toggle buttons with `aria-label="Show password"` matched Testing Library's `getByLabelText(/password/i)`. Scoped test queries with `{ selector: "input" }` and re-verified all 10 tests pass.
  - **Responsive Navbar Clipping at Tablet Width:** Visual inspection of the browser screenshot (`06-admin-dashboard.png`) showed the right edge of the `Logout` button tightening at ~768px width. Adjusted `Navbar.tsx` breakpoints to `lg:flex` / `lg:hidden` with `whitespace-nowrap`.
- **Key Takeaways:** Inspecting coverage reports line-by-line and visually reviewing rendered screenshots catches configuration and responsive layout issues that automated happy-path checks alone can miss.

---

## Git Development History

The repository maintains a clean, incremental TDD commit history on `main`, separating test-first specs, feature implementations, UI buildout, and bug fixes under conventional commit messages.
