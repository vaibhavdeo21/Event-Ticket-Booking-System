import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import { AuthProvider } from "../context/AuthContext";
import { EventDetailsPage } from "../pages/EventDetailsPage";
import { eventService } from "../services/eventService";
import { bookingService } from "../services/bookingService";
import { authService } from "../services/authService";
import { tokenStorage } from "../services/tokenStorage";
import type { EventItem } from "../types";

vi.mock("../services/eventService", () => ({
  eventService: {
    getEventById: vi.fn(),
  },
}));

vi.mock("../services/bookingService", () => ({
  bookingService: {
    bookTickets: vi.fn(),
  },
}));

vi.mock("../services/authService", () => ({
  authService: {
    getMe: vi.fn(),
  },
}));

const SAMPLE_EVENT: EventItem = {
  id: "evt-123",
  event_code: "TECH-99",
  name: "Incubyte Craft Conf",
  description: "Deep dive into TDD and clean architecture.",
  venue: "Pune Convention Hall",
  category: "Conference",
  event_date: "2027-03-20",
  event_time: "10:00:00",
  ticket_price: "500.00",
  total_seats: 50,
  available_seats: 5,
  image_url: "",
  has_started: false,
  created_at: "2026-12-10T10:00:00Z",
  updated_at: "2026-12-10T10:00:00Z",
};

function renderEventDetails() {
  return render(
    <MemoryRouter initialEntries={["/events/evt-123"]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe("EventDetailsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    tokenStorage.setTokens("fake-access", "fake-refresh");
    vi.mocked(authService.getMe).mockResolvedValue({
      id: "u1",
      username: "cust",
      full_name: "Customer",
      email: "cust@example.com",
      role: "CUSTOMER",
    });
    vi.mocked(eventService.getEventById).mockResolvedValue(SAMPLE_EVENT);
  });

  it("validates ticket count against available seats and books successfully", async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.bookTickets).mockResolvedValueOnce({
      id: "bk-1",
      event_id: "evt-123",
      event_code: "TECH-99",
      event_name: "Incubyte Craft Conf",
      event_venue: "Pune Convention Hall",
      event_category: "Conference",
      event_date: "2027-03-20",
      event_time: "10:00:00",
      event_image_url: "",
      tickets: 3,
      ticket_price_at_booking: "500.00",
      total_price: "1500.00",
      booking_date: "2026-12-10T12:00:00Z",
      status: "CONFIRMED",
      can_cancel: true,
      created_at: "2026-12-10T12:00:00Z",
    });

    renderEventDetails();
    expect(await screen.findByText("Incubyte Craft Conf")).toBeInTheDocument();

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, "8");

    expect(await screen.findByText(/only 5 seat\(s\) are currently available/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /book now/i })).toBeDisabled();

    await user.clear(qtyInput);
    await user.type(qtyInput, "3");

    const bookBtn = screen.getByRole("button", { name: /book now/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith("evt-123", 3);
    });
    expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
  });
});
