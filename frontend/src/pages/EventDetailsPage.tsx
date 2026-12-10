import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
  AlertCircle,
} from "lucide-react";
import { eventService } from "../services/eventService";
import { bookingService } from "../services/bookingService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { BookingItem, EventItem } from "../types";
import { formatCurrency, formatDate, formatTime, getApiErrorMessage } from "../utils/formatters";
import { getEventImageUrl, getFallbackSvg } from "../utils/eventImages";

export const EventDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [ticketInput, setTicketInput] = useState<string>("1");
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [latestBooking, setLatestBooking] = useState<BookingItem | null>(null);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await eventService.getEventById(id);
      setEvent(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Event not found."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const validateTicketCount = (raw: string, availableSeats: number): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setTicketError("Please enter the number of tickets.");
      return null;
    }
    if (!/^\d+$/.test(trimmed)) {
      setTicketError("Ticket count must be a whole positive integer.");
      return null;
    }
    const count = parseInt(trimmed, 10);
    if (count < 1) {
      setTicketError("You must book at least 1 ticket.");
      return null;
    }
    if (count > availableSeats) {
      setTicketError(`Only ${availableSeats} seat(s) are currently available.`);
      return null;
    }
    setTicketError(null);
    return count;
  };

  const handleTicketChange = (value: string) => {
    setTicketInput(value);
    if (event) {
      validateTicketCount(value, event.available_seats);
    }
  };

  const adjustTickets = (delta: number) => {
    if (!event) return;
    const current = /^\d+$/.test(ticketInput.trim()) ? parseInt(ticketInput.trim(), 10) : 1;
    const next = Math.max(1, Math.min(event.available_seats || 1, current + delta));
    handleTicketChange(String(next));
  };

  const handleBookNow = async () => {
    if (!event) return;
    const validCount = validateTicketCount(ticketInput, event.available_seats);
    if (validCount === null) return;

    setSubmitting(true);
    try {
      const booking = await bookingService.bookTickets(event.id, validCount);
      setLatestBooking(booking);
      showToast(`Confirmed ${booking.tickets} ticket(s) for ${event.name}!`, "success");
      const refreshed = await eventService.getEventById(event.id);
      setEvent(refreshed);
      setTicketInput("1");
      setTicketError(null);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Unable to complete booking.");
      setTicketError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 animate-pulse space-y-6">
        <div className="h-6 w-32 rounded bg-slate-200" />
        <div className="h-80 w-full rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-56 rounded-2xl bg-slate-200" />
          <div className="h-72 rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          {error || "Event not found"}
        </h1>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Events
        </Link>
      </div>
    );
  }

  const isSoldOut = event.available_seats <= 0;
  const parsedQty = /^\d+$/.test(ticketInput.trim()) ? parseInt(ticketInput.trim(), 10) : 0;
  const totalPrice = parsedQty > 0 ? parsedQty * parseFloat(event.ticket_price) : 0;
  const occupancyPct =
    event.total_seats > 0
      ? Math.round(((event.total_seats - event.available_seats) / event.total_seats) * 100)
      : 0;
  const bookingDisabled =
    !isAuthenticated || isSoldOut || event.has_started || submitting || Boolean(ticketError);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      {/* Hero Banner */}
      <div className="mt-5 relative overflow-hidden rounded-3xl bg-slate-900 shadow-xl">
        <div className="aspect-[21/9] min-h-[260px] w-full">
          <img
            src={getEventImageUrl(event.image_url, event.category)}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.src = getFallbackSvg(event.category);
            }}
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              {event.category}
            </span>
            <span className="rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-mono">
              {event.event_code}
            </span>
            {isSoldOut && (
              <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold">
                Sold Out
              </span>
            )}
            {event.has_started && (
              <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950">
                Event Started / Past
              </span>
            )}
          </div>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            {event.name}
          </h1>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Calendar className="h-4 w-4 text-indigo-600" />
                Date
              </div>
              <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                {formatDate(event.event_date)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Clock className="h-4 w-4 text-indigo-600" />
                Time
              </div>
              <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                {formatTime(event.event_time)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <MapPin className="h-4 w-4 text-rose-500" />
                Venue
              </div>
              <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                {event.venue}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-slate-900">About This Event</h2>
            <p className="mt-3 text-slate-600 leading-relaxed whitespace-pre-line">
              {event.description || "Join us for an unforgettable live experience."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-600" />
                Seat Availability
              </h3>
              <span className="text-sm font-semibold text-slate-700">
                {event.available_seats} of {event.total_seats} seats left
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  isSoldOut ? "bg-rose-500" : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(100, occupancyPct)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {occupancyPct}% of total capacity reserved.
            </p>
          </div>
        </div>

        {/* Right Booking Box */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50 space-y-5">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Ticket Price
                </p>
                <p className="font-display text-3xl font-extrabold text-slate-900">
                  {formatCurrency(event.ticket_price)}
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">per seat</span>
            </div>

            {latestBooking && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Booking Confirmed!
                </div>
                <p className="mt-1 text-xs text-emerald-800">
                  {latestBooking.tickets} ticket(s) reserved • Total:{" "}
                  {formatCurrency(latestBooking.total_price)}
                </p>
                <Link
                  to="/my-bookings"
                  className="mt-2 inline-block text-xs font-bold text-emerald-700 underline hover:text-emerald-900"
                >
                  View in My Bookings →
                </Link>
              </div>
            )}

            {!isAuthenticated ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4 text-amber-600" />
                  Sign in required to book
                </div>
                <p className="mt-1 text-xs text-amber-800">
                  Please log in to your customer account to reserve tickets.
                </p>
                <Link
                  to="/login"
                  state={{ from: `/events/${event.id}` }}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Log in to Book
                </Link>
              </div>
            ) : event.has_started ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                This event has already started or passed. Ticket booking is closed.
              </div>
            ) : isSoldOut ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                All seats for this event have been sold out.
              </div>
            ) : null}

            {/* Quantity Selector */}
            <div>
              <label htmlFor="ticket-quantity" className="block text-sm font-semibold text-slate-700">
                Number of Tickets
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustTickets(-1)}
                  disabled={isSoldOut || event.has_started || parsedQty <= 1}
                  aria-label="Decrease ticket count"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={event.available_seats}
                  step={1}
                  value={ticketInput}
                  disabled={isSoldOut || event.has_started}
                  onChange={(e) => handleTicketChange(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 text-center text-base font-bold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => adjustTickets(1)}
                  disabled={
                    isSoldOut || event.has_started || parsedQty >= event.available_seats
                  }
                  aria-label="Increase ticket count"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {ticketError && (
                <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-600">
                  {ticketError}
                </p>
              )}
            </div>

            {/* Price Summary */}
            <div className="rounded-xl bg-slate-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {parsedQty || 0} × {formatCurrency(event.ticket_price)}
                </span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between font-display text-base font-bold text-slate-900">
                <span>Total Amount</span>
                <span className="text-indigo-600">{formatCurrency(totalPrice)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBookNow}
              disabled={bookingDisabled}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-700 transition-all disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              <Ticket className="h-4 w-4" />
              {submitting
                ? "Confirming..."
                : isSoldOut
                  ? "Sold Out"
                  : event.has_started
                    ? "Event Started"
                    : !isAuthenticated
                      ? "Log in to Book"
                      : "Book Now"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
