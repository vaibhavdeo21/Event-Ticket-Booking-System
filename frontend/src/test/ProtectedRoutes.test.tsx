import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import { AuthProvider } from "../context/AuthContext";
import { AppRoutes } from "../App";
import { authService } from "../services/authService";
import { adminService } from "../services/adminService";
import { eventService } from "../services/eventService";
import { tokenStorage } from "../services/tokenStorage";

vi.mock("../services/authService", () => ({
  authService: {
    getMe: vi.fn(),
  },
}));

vi.mock("../services/adminService", () => ({
  adminService: {
    getStats: vi.fn(),
    getAllEvents: vi.fn(),
    getAllBookings: vi.fn(),
  },
}));

vi.mock("../services/eventService", () => ({
  eventService: {
    getUpcomingEvents: vi.fn(),
    searchEvents: vi.fn(),
  },
}));

describe("ProtectedRoutes & Role-Based Navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue({
      count: 0,
      page: 1,
      page_size: 6,
      total_pages: 1,
      next: null,
      previous: null,
      results: [],
    });
    vi.mocked(eventService.searchEvents).mockResolvedValue({
      count: 0,
      page: 1,
      page_size: 9,
      total_pages: 1,
      next: null,
      previous: null,
      results: [],
    });
  });

  it("redirects unauthenticated user from /my-bookings to /login", async () => {
    render(
      <MemoryRouter initialEntries={["/my-bookings"]}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/welcome back/i)).toBeInTheDocument();
  });

  it("hides Admin Dashboard nav and blocks /admin for CUSTOMER role", async () => {
    tokenStorage.setTokens("cust-token", "cust-refresh");
    vi.mocked(authService.getMe).mockResolvedValueOnce({
      id: "u-cust",
      username: "cust",
      full_name: "Customer User",
      email: "cust@example.com",
      role: "CUSTOMER",
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/explore upcoming events/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin dashboard/i })).not.toBeInTheDocument();
  });

  it("shows Admin Dashboard nav and renders admin panel for ADMIN role", async () => {
    tokenStorage.setTokens("admin-token", "admin-refresh");
    vi.mocked(authService.getMe).mockResolvedValueOnce({
      id: "u-admin",
      username: "admin",
      full_name: "Admin User",
      email: "admin@example.com",
      role: "ADMIN",
    });
    vi.mocked(adminService.getStats).mockResolvedValueOnce({
      total_events: 2,
      upcoming_events: 2,
      total_seats: 100,
      total_available_seats: 80,
      total_bookings: 5,
      confirmed_bookings: 4,
      cancelled_bookings: 1,
      total_tickets_sold: 20,
      total_revenue: 10000,
      category_breakdown: [],
    });
    vi.mocked(adminService.getAllEvents).mockResolvedValueOnce([]);
    vi.mocked(adminService.getAllBookings).mockResolvedValueOnce([]);

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/platform analytics & event management/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /admin dashboard/i })).toBeInTheDocument();
  });
});
