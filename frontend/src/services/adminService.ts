import { api } from "./api";
import type { AdminBookingItem, AdminStats, EventItem } from "../types";

export const adminService = {
  async getStats(): Promise<AdminStats> {
    const { data } = await api.get<AdminStats>("/admin/stats");
    return data;
  },

  async getAllEvents(): Promise<EventItem[]> {
    const { data } = await api.get<EventItem[]>("/admin/events");
    return data;
  },

  async getAllBookings(): Promise<AdminBookingItem[]> {
    const { data } = await api.get<AdminBookingItem[]>("/admin/bookings");
    return data;
  },
};
