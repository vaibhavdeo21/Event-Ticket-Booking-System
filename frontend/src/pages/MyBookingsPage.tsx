import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, MapPin, Ticket, XCircle, CheckCircle2, ArrowRight } from "lucide-react";
import { bookingService } from "../services/bookingService";
import { useToast } from "../context/ToastContext";
import type { BookingItem } from "../types";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  getApiErrorMessage,
} from "../utils/formatters";
import { ConfirmModal } from "../components/ConfirmModal";

export const MyBookingsPage: React.FC = () => {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to load your bookings."), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel || cancelling) return;
    setCancelling(true);
    try {
      const updated = await bookingService.cancelBooking(bookingToCancel.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      showToast(
        `Cancelled booking for ${bookingToCancel.event_name}. ${bookingToCancel.tickets} seat(s) returned.`,
        "success"
      );
      setBookingToCancel(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to cancel booking."), "error");
    } finally {
      setCancelling(false);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === "CONFIRMED").length;
  const cancelledCount = bookings.filter((b) => b.status === "CANCELLED").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your reserved tickets, locked booking prices, and manage eligible cancellations.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-center">
            <p className="text-[11px] font-semibold uppercase text-emerald-700">Confirmed</p>
            <p className="font-display text-lg font-bold text-emerald-900">{confirmedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-center">
            <p className="text-[11px] font-semibold uppercase text-slate-500">Cancelled</p>
            <p className="font-display text-lg font-bold text-slate-800">{cancelledCount}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 rounded-2xl border border-slate-200 bg-white animate-pulse"
            />
          ))
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <Ticket className="mx-auto h-12 w-12 text-slate-300" />
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              No bookings yet
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Explore upcoming concerts, conferences, and shows to book your first seat.
            </p>
            <Link
              to="/events"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Explore Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          bookings.map((booking) => {
            const isConfirmed = booking.status === "CONFIRMED";
            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                          isConfirmed
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {isConfirmed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {booking.status}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                        {booking.event_code}
                      </span>
                      <span className="text-xs text-slate-400">
                        Booked on {formatDateTime(booking.booking_date)}
                      </span>
                    </div>

                    <Link
                      to={`/events/${booking.event_id}`}
                      className="block font-display text-xl font-bold text-slate-900 hover:text-indigo-600 transition-colors"
                    >
                      {booking.event_name}
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-indigo-500" />
                        {formatDate(booking.event_date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-indigo-500" />
                        {formatTime(booking.event_time)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-rose-500" />
                        {booking.event_venue}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                    <div className="lg:text-right">
                      <p className="text-xs font-medium text-slate-500">
                        {booking.tickets} ticket(s) ×{" "}
                        {formatCurrency(booking.ticket_price_at_booking)}
                      </p>
                      <p className="font-display text-2xl font-extrabold text-slate-900">
                        {formatCurrency(booking.total_price)}
                      </p>
                    </div>

                    {booking.can_cancel && (
                      <button
                        type="button"
                        onClick={() => setBookingToCancel(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(bookingToCancel)}
        title="Cancel this booking?"
        description={
          bookingToCancel
            ? `Are you sure you want to cancel your booking for "${bookingToCancel.event_name}"? All ${bookingToCancel.tickets} booked seat(s) will immediately be returned to the event's available seat count. This action cannot be undone.`
            : ""
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        variant="danger"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => !cancelling && setBookingToCancel(null)}
      />
    </div>
  );
};
