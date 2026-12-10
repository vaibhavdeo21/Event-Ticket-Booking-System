import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { eventService } from "../services/eventService";
import type { EventItem, EventSearchParams } from "../types";
import { EventCard } from "../components/EventCard";
import { EventCardSkeleton } from "../components/EventCardSkeleton";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../utils/formatters";

const CATEGORIES = ["", "Concert", "Conference", "Sports", "Theatre", "Other"];

export const EventsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [venue, setVenue] = useState(searchParams.get("venue") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [startDate, setStartDate] = useState(searchParams.get("start_date") || "");
  const [endDate, setEndDate] = useState(searchParams.get("end_date") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("max_price") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "event_date");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1"));

  const fetchEvents = useCallback(
    async (params: EventSearchParams) => {
      setLoading(true);
      try {
        const res = await eventService.searchEvents({ ...params, page_size: 9 });
        setEvents(res.results);
        setTotalCount(res.count);
        setTotalPages(Math.max(res.total_pages, 1));
      } catch (err) {
        showToast(getApiErrorMessage(err, "Failed to load events."), "error");
        setEvents([]);
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const params: EventSearchParams = {
      q,
      venue,
      category,
      start_date: startDate,
      end_date: endDate,
      min_price: minPrice,
      max_price: maxPrice,
      sort,
      page,
    };
    const nextUrl = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && !(k === "page" && v === 1) && !(k === "sort" && v === "event_date")) {
        nextUrl.set(k, String(v));
      }
    });
    setSearchParams(nextUrl, { replace: true });
    fetchEvents(params);
  }, [q, venue, category, startDate, endDate, minPrice, maxPrice, sort, page, fetchEvents, setSearchParams]);

  const handleReset = () => {
    setQ("");
    setVenue("");
    setCategory("");
    setStartDate("");
    setEndDate("");
    setMinPrice("");
    setMaxPrice("");
    setSort("event_date");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    q || venue || category || startDate || endDate || minPrice || maxPrice
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Explore Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, and book tickets with real-time seat availability.
          </p>
        </div>
        <div className="text-sm font-medium text-slate-500">
          Showing <span className="font-bold text-slate-900">{events.length}</span> of{" "}
          <span className="font-bold text-slate-900">{totalCount}</span> upcoming events
        </div>
      </div>

      {/* Search & Controls Bar */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by event name, code, or description..."
              aria-label="Search events"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="relative sm:w-56">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by venue or city"
              aria-label="Filter by venue"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort events"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="event_date">Date: Soonest First</option>
            <option value="-event_date">Date: Latest First</option>
            <option value="ticket_price">Price: Low to High</option>
            <option value="-ticket_price">Price: High to Low</option>
            <option value="-available_seats">Seats: Most Available</option>
            <option value="name">Name: A to Z</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
              filtersOpen
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>

        {/* Category Quick Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const label = cat || "All Categories";
            const active = category === cat;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <X className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>

        {/* Expandable Date & Price Range Filters */}
        {filtersOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label htmlFor="start_date" className="block text-xs font-semibold text-slate-600">
                From Date
              </label>
              <input
                id="start_date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="end_date" className="block text-xs font-semibold text-slate-600">
                To Date
              </label>
              <input
                id="end_date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="min_price" className="block text-xs font-semibold text-slate-600">
                Min Price (₹)
              </label>
              <input
                id="min_price"
                type="number"
                min={0}
                placeholder="0"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="max_price" className="block text-xs font-semibold text-slate-600">
                Max Price (₹)
              </label>
              <input
                id="max_price"
                type="number"
                min={0}
                placeholder="10000"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Results Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => <EventCardSkeleton key={idx} />)
        ) : events.length > 0 ? (
          events.map((event) => <EventCard key={event.id} event={event} />)
        ) : (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <p className="font-display text-xl font-bold text-slate-900">
              No events match your filters
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              Try broadening your search terms, date range, or price range.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>
          <span className="text-sm font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
