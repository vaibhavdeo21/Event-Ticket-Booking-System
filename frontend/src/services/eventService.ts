import { api } from "./api";
import type { EventItem, EventSearchParams, PaginatedEventsResponse } from "../types";

export interface EventMutationPayload {
  event_code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  event_date: string;
  event_time: string;
  ticket_price: string | number;
  total_seats: number;
  image_url?: string;
}

export const eventService = {
  async getUpcomingEvents(page = 1, pageSize = 12): Promise<PaginatedEventsResponse> {
    const { data } = await api.get<PaginatedEventsResponse>("/events", {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  async searchEvents(params: EventSearchParams): Promise<PaginatedEventsResponse> {
    const cleanParams: Record<string, string | number> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        cleanParams[key] = value;
      }
    });
    const { data } = await api.get<PaginatedEventsResponse>("/events/search", {
      params: cleanParams,
    });
    return data;
  },

  async getEventById(id: string): Promise<EventItem> {
    const { data } = await api.get<EventItem>(`/events/${id}`);
    return data;
  },

  async createEvent(payload: EventMutationPayload): Promise<EventItem> {
    const { data } = await api.post<EventItem>("/events", payload);
    return data;
  },

  async updateEvent(id: string, payload: Partial<EventMutationPayload>): Promise<EventItem> {
    const { data } = await api.put<EventItem>(`/events/${id}`, payload);
    return data;
  },

  async deleteEvent(id: string): Promise<void> {
    await api.delete(`/events/${id}`);
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const { data } = await api.post<EventItem>(`/events/${id}/add-seats`, { seats });
    return data;
  },
};
