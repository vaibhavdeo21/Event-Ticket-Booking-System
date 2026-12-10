export type UserRole = "CUSTOMER" | "ADMIN";

export interface User {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

export type EventCategory =
  | "Concert"
  | "Conference"
  | "Sports"
  | "Theatre"
  | "Other";

export interface EventItem {
  id: string;
  event_code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  event_date: string;
  event_time: string;
  ticket_price: string;
  total_seats: number;
  available_seats: number;
  image_url: string;
  has_started: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaginatedEventsResponse {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: EventItem[];
}

export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface BookingItem {
  id: string;
  event_id: string;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_date: string;
  event_time: string;
  event_image_url: string;
  tickets: number;
  ticket_price_at_booking: string;
  total_price: string;
  booking_date: string;
  status: BookingStatus;
  can_cancel: boolean;
  created_at: string;
}

export interface AdminBookingItem extends BookingItem {
  user_username: string;
  user_full_name: string;
  user_email: string;
}

export interface CategoryBreakdown {
  category: string;
  events_count: number;
  tickets_sold: number;
  revenue: number;
}

export interface AdminStats {
  total_events: number;
  upcoming_events: number;
  total_seats: number;
  total_available_seats: number;
  total_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  total_tickets_sold: number;
  total_revenue: number;
  category_breakdown: CategoryBreakdown[];
}

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: string;
  max_price?: string;
  sort?: string;
  page?: number;
  page_size?: number;
}
