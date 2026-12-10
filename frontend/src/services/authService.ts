import { api } from "./api";
import type { AuthResponse, User } from "../types";

export interface RegisterPayload {
  username: string;
  full_name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<{ message: string; user: User }> {
    const { data } = await api.post<{ message: string; user: User }>("/auth/register", payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/login", payload);
    return data;
  },

  async getMe(): Promise<User> {
    const { data } = await api.get<User>("/auth/me");
    return data;
  },
};
