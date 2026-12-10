import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import { MyBookingsPage } from "../pages/MyBookingsPage";
import { bookingService } from "../services/bookingService";
import type { BookingItem } from "../types";

vi.mock("../services/bookingService", () => ({
  bookingService: {
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

const ACTIVE_BOOKING: BookingItem = {
  id: "bk-101",
  event_id: "evt-1",
  event_code: "MUS-01",
  event_name: "Jazz Under Stars",
  event_venue: "NCPA Mumbai",
  event_category: "Concert",
  event_date: "2027-04-10",
  event_time: "20:00:00",
  event_image_url: "",
  tickets: 2,
  ticket_price_at_booking: "750.00",
  total_price: "1500.00",
  booking_date: "2026-12-10T10:00:00Z",
  status: "CONFIRMED",
  can_cancel: true,
  created_at: "2026-12-10T10:00:00Z",
};

describe("MyBookingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays bookings and opens confirmation dialog before cancelling", async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookings).mockResolvedValueOnce([ACTIVE_BOOKING]);
    vi.mocked(bookingService.cancelBooking).mockResolvedValueOnce({
      ...ACTIVE_BOOKING,
      status: "CANCELLED",
      can_cancel: false,
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <MyBookingsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Jazz Under Stars")).toBeInTheDocument();
    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(
      await screen.findByText(/booked seat\(s\) will immediately be returned/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith("bk-101");
    });
    expect(await screen.findByText("CANCELLED")).toBeInTheDocument();
  });
});
