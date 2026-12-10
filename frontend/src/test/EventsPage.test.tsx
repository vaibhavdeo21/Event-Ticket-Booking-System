import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import { EventsPage } from "../pages/EventsPage";
import { eventService } from "../services/eventService";
import type { EventItem } from "../types";

vi.mock("../services/eventService", () => ({
  eventService: {
    searchEvents: vi.fn(),
    getUpcomingEvents: vi.fn(),
  },
}));

const MOCK_EVENT: EventItem = {
  id: "evt-1",
  event_code: "CON-2026",
  name: "Arijit Singh Live",
  description: "An evening of soulful live music.",
  venue: "DY Patil Stadium, Mumbai",
  category: "Concert",
  event_date: "2027-02-15",
  event_time: "19:30:00",
  ticket_price: "2500.00",
  total_seats: 500,
  available_seats: 120,
  image_url: "",
  has_started: false,
  created_at: "2026-12-10T10:00:00Z",
  updated_at: "2026-12-10T10:00:00Z",
};

describe("EventsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays events from backend and triggers search/category filtering via API", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.searchEvents).mockResolvedValue({
      count: 1,
      page: 1,
      page_size: 9,
      total_pages: 1,
      next: null,
      previous: null,
      results: [MOCK_EVENT],
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <EventsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Arijit Singh Live")).toBeInTheDocument();
    expect(screen.getByText(/DY Patil Stadium, Mumbai/i)).toBeInTheDocument();

    // Click Concert filter pill
    await user.click(screen.getByRole("button", { name: "Concert" }));
    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: "Concert" })
      );
    });

    // Type search query
    await user.type(screen.getByLabelText(/search events/i), "Arijit");
    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: "Arijit", category: "Concert" })
      );
    });
  });
});
