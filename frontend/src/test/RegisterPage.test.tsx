import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import { AuthProvider } from "../context/AuthContext";
import { RegisterPage } from "../pages/RegisterPage";
import { authService } from "../services/authService";

vi.mock("../services/authService", () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
    getMe: vi.fn(),
  },
}));

function renderRegister() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("shows validation errors for invalid email and mismatched passwords", async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByLabelText(/full name/i), "John Doe");
    await user.type(screen.getByLabelText(/username/i), "johndoe");
    await user.type(screen.getByLabelText(/email address/i), "bad-email");
    await user.type(screen.getByLabelText(/^password$/i, { selector: "input" }), "StrongPassword123!");
    await user.type(screen.getByLabelText(/confirm password/i, { selector: "input" }), "Different123!");

    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it("submits valid registration form to backend service", async () => {
    const user = userEvent.setup();
    vi.mocked(authService.register).mockResolvedValueOnce({
      message: "Registration successful.",
      user: {
        id: "u1",
        username: "johndoe",
        full_name: "John Doe",
        email: "john@example.com",
        role: "CUSTOMER",
      },
    });

    renderRegister();

    await user.type(screen.getByLabelText(/full name/i), "John Doe");
    await user.type(screen.getByLabelText(/username/i), "johndoe");
    await user.type(screen.getByLabelText(/email address/i), "john@example.com");
    await user.type(screen.getByLabelText(/^password$/i, { selector: "input" }), "StrongPassword123!");
    await user.type(screen.getByLabelText(/confirm password/i, { selector: "input" }), "StrongPassword123!");

    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith({
        full_name: "John Doe",
        username: "johndoe",
        email: "john@example.com",
        password: "StrongPassword123!",
      });
    });
  });
});
