import React, { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Calendar,
  DollarSign,
  Edit3,
  Plus,
  PlusCircle,
  Ticket,
  Trash2,
  Users,
  X,
  BarChart3,
  ClipboardList,
} from "lucide-react";
import { adminService } from "../services/adminService";
import { eventService } from "../services/eventService";
import { useToast } from "../context/ToastContext";
import type { AdminBookingItem, AdminStats, EventCategory, EventItem } from "../types";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  getApiErrorMessage,
} from "../utils/formatters";
import { ConfirmModal } from "../components/ConfirmModal";

const eventFormSchema = z.object({
  event_code: z.string().trim().min(2, "Event code is required"),
  name: z.string().trim().min(3, "Event name must be at least 3 characters"),
  description: z.string().trim().optional().default(""),
  venue: z.string().trim().min(2, "Venue is required"),
  category: z.enum(["Concert", "Conference", "Sports", "Theatre", "Other"]),
  event_date: z.string().min(1, "Event date is required"),
  event_time: z.string().min(1, "Event time is required"),
  ticket_price: z.coerce.number().min(0, "Price cannot be negative"),
  total_seats: z.coerce.number().int("Must be a whole number").min(1, "At least 1 seat required"),
  image_url: z.string().trim().url("Must be a valid URL").or(z.literal("")).optional().default(""),
});

type EventFormValues = z.infer<typeof eventFormSchema>;

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"events" | "bookings">("events");

  // Modals
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addSeatsEvent, setAddSeatsEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState("20");
  const [seatsError, setSeatsError] = useState<string | null>(null);
  const [addingSeats, setAddingSeats] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, eventsRes, bookingsRes] = await Promise.all([
        adminService.getStats(),
        adminService.getAllEvents(),
        adminService.getAllBookings(),
      ]);
      setStats(statsRes);
      setEvents(eventsRes);
      setBookings(bookingsRes);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to load admin dashboard."), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      category: "Concert",
      ticket_price: 500,
      total_seats: 100,
    },
  });

  const openCreateModal = () => {
    setEditingEvent(null);
    reset({
      event_code: "",
      name: "",
      description: "",
      venue: "",
      category: "Concert",
      event_date: "",
      event_time: "19:00",
      ticket_price: 500,
      total_seats: 100,
      image_url: "",
    });
    setEventModalOpen(true);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    reset({
      event_code: ev.event_code,
      name: ev.name,
      description: ev.description,
      venue: ev.venue,
      category: ev.category as EventCategory,
      event_date: ev.event_date,
      event_time: ev.event_time.slice(0, 5),
      ticket_price: parseFloat(ev.ticket_price),
      total_seats: ev.total_seats,
      image_url: ev.image_url || "",
    });
    setEventModalOpen(true);
  };

  const onSaveEvent = async (values: EventFormValues) => {
    try {
      const payload = {
        ...values,
        event_time:
          values.event_time.length === 5 ? `${values.event_time}:00` : values.event_time,
        ticket_price: values.ticket_price.toFixed(2),
      };
      if (editingEvent) {
        await eventService.updateEvent(editingEvent.id, payload);
        showToast(`Event "${values.name}" updated.`, "success");
      } else {
        await eventService.createEvent(payload);
        showToast(`Event "${values.name}" created.`, "success");
      }
      setEventModalOpen(false);
      await loadDashboard();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to save event."), "error");
    }
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSeatsEvent) return;
    if (!/^\d+$/.test(seatsToAdd.trim()) || parseInt(seatsToAdd, 10) < 1) {
      setSeatsError("Enter a whole integer of at least 1.");
      return;
    }
    setSeatsError(null);
    setAddingSeats(true);
    try {
      await eventService.addSeats(addSeatsEvent.id, parseInt(seatsToAdd, 10));
      showToast(`Added ${seatsToAdd} seats to "${addSeatsEvent.name}".`, "success");
      setAddSeatsEvent(null);
      await loadDashboard();
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to add seats.");
      setSeatsError(msg);
      showToast(msg, "error");
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.deleteEvent(deleteTarget.id);
      showToast(`Deleted event "${deleteTarget.name}".`, "success");
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to delete event."), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
            Admin Control Center
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
            Platform Analytics & Event Management
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {/* KPI Cards */}
      {loading && !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Total Events</span>
              <Calendar className="h-5 w-5 text-indigo-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
              {stats.total_events}
            </p>
            <p className="mt-1 text-xs text-slate-500">{stats.upcoming_events} upcoming</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Total Bookings</span>
              <ClipboardList className="h-5 w-5 text-violet-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
              {stats.total_bookings}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.confirmed_bookings} confirmed • {stats.cancelled_bookings} cancelled
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Tickets Sold</span>
              <Ticket className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
              {stats.total_tickets_sold}
            </p>
            <p className="mt-1 text-xs text-slate-500">From confirmed bookings</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Available Seats</span>
              <Users className="h-5 w-5 text-sky-600" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
              {stats.total_available_seats}
            </p>
            <p className="mt-1 text-xs text-slate-500">of {stats.total_seats} total capacity</p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-md">
            <div className="flex items-center justify-between text-emerald-100">
              <span className="text-xs font-semibold uppercase">Confirmed Revenue</span>
              <DollarSign className="h-5 w-5" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold">
              {formatCurrency(stats.total_revenue)}
            </p>
            <p className="mt-1 text-xs text-emerald-100">Net confirmed ticket sales</p>
          </div>
        </div>
      ) : null}

      {/* Recharts Category Analytics */}
      {stats && stats.category_breakdown.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Revenue & Tickets Sold by Category
            </h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.category_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  yAxisId="left"
                  dataKey="revenue"
                  name="Revenue (₹)"
                  fill="#4f46e5"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="tickets_sold"
                  name="Tickets Sold"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("events")}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "events"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Events Management ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "bookings"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          All Bookings ({bookings.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "events" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Schedule</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats (Avail / Total)</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">{ev.name}</div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{ev.event_code}</span> • {ev.venue}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      {ev.category}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <div>{formatDate(ev.event_date)}</div>
                    <div className="text-xs text-slate-400">{formatTime(ev.event_time)}</div>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    {formatCurrency(ev.ticket_price)}
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-bold text-slate-900">{ev.available_seats}</span> /{" "}
                    {ev.total_seats}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAddSeatsEvent(ev);
                          setSeatsToAdd("20");
                          setSeatsError(null);
                        }}
                        title="Add Seats"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        aria-label={`Edit ${ev.name}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ev)}
                        aria-label={`Delete ${ev.name}`}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No events created yet. Click &ldquo;Create Event&rdquo; to publish one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Tickets</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Booked At</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">{b.user_full_name}</div>
                    <div className="text-xs text-slate-500">{b.user_email}</div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-medium text-slate-900">{b.event_name}</div>
                    <div className="text-xs text-slate-500 font-mono">{b.event_code}</div>
                  </td>
                  <td className="px-5 py-4 font-semibold">{b.tickets}</td>
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    {formatCurrency(b.total_price)}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {formatDateTime(b.booking_date)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        b.status === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No customer bookings recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {editingEvent ? "Edit Event" : "Create New Event"}
              </h2>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSaveEvent)} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Event Code</label>
                  <input
                    type="text"
                    placeholder="EVT-2026"
                    {...register("event_code")}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.event_code && (
                    <p className="mt-1 text-xs text-rose-600">{errors.event_code.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category</label>
                  <select
                    {...register("category")}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Concert">Concert</option>
                    <option value="Conference">Conference</option>
                    <option value="Sports">Sports</option>
                    <option value="Theatre">Theatre</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Event Name</label>
                <input
                  type="text"
                  placeholder="Incubyte DevConf 2026"
                  {...register("name")}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Venue</label>
                <input
                  type="text"
                  placeholder="Jio World Convention Centre, Mumbai"
                  {...register("venue")}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.venue && (
                  <p className="mt-1 text-xs text-rose-600">{errors.venue.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Event Date</label>
                  <input
                    type="date"
                    {...register("event_date")}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.event_date && (
                    <p className="mt-1 text-xs text-rose-600">{errors.event_date.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Event Time</label>
                  <input
                    type="time"
                    {...register("event_time")}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.event_time && (
                    <p className="mt-1 text-xs text-rose-600">{errors.event_time.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Ticket Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register("ticket_price")}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.ticket_price && (
                    <p className="mt-1 text-xs text-rose-600">{errors.ticket_price.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Total Seats</label>
                  <input
                    type="number"
                    min="1"
                    {...register("total_seats")}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.total_seats && (
                    <p className="mt-1 text-xs text-rose-600">{errors.total_seats.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  {...register("image_url")}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.image_url && (
                  <p className="mt-1 text-xs text-rose-600">{errors.image_url.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe what attendees can expect..."
                  {...register("description")}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingEvent ? "Save Changes" : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {addSeatsEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Add Seats — {addSeatsEvent.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Current capacity: {addSeatsEvent.available_seats} available /{" "}
              {addSeatsEvent.total_seats} total.
            </p>
            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="seats-to-add" className="block text-sm font-semibold text-slate-700">
                  Additional Seats
                </label>
                <input
                  id="seats-to-add"
                  type="number"
                  min={1}
                  step={1}
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold"
                />
                {seatsError && <p className="mt-1 text-xs text-rose-600">{seatsError}</p>}
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddSeatsEvent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {addingSeats ? "Adding..." : "Add Seats"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Event Confirm Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Event?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" (${deleteTarget.event_code})?`
            : ""
        }
        confirmLabel="Delete Event"
        cancelLabel="Cancel"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};
