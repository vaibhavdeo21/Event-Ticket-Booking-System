import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Sparkles,
  Music,
  Mic2,
  Trophy,
  Theater,
  Layers,
  ArrowRight,
  ShieldCheck,
  TicketCheck,
} from "lucide-react";
import { eventService } from "../services/eventService";
import type { EventItem } from "../types";
import { EventCard } from "../components/EventCard";
import { EventCardSkeleton } from "../components/EventCardSkeleton";

const CATEGORIES = [
  { label: "All", value: "", icon: Layers },
  { label: "Concert", value: "Concert", icon: Music },
  { label: "Conference", value: "Conference", icon: Mic2 },
  { label: "Sports", value: "Sports", icon: Trophy },
  { label: "Theatre", value: "Theatre", icon: Theater },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [heroQuery, setHeroQuery] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = selectedCategory
          ? await eventService.searchEvents({ category: selectedCategory, page_size: 6 })
          : await eventService.getUpcomingEvents(1, 6);
        if (active) setEvents(res.results);
      } catch {
        if (active) setEvents([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroQuery.trim()) params.set("q", heroQuery.trim());
    if (selectedCategory) params.set("category", selectedCategory);
    navigate(`/events${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-600/35 via-slate-950 to-slate-950" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Seat Availability & Atomic Reservations
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Book unforgettable{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
                live experiences
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
              From stadium concerts and championship matches to flagship developer conferences and
              intimate theatre nights — reserve verified seats in seconds.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col sm:flex-row gap-3 rounded-2xl bg-white/10 p-2 backdrop-blur-md border border-white/15"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search concerts, conferences, venues..."
                  aria-label="Search upcoming events"
                  className="w-full rounded-xl bg-white px-11 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 hover:bg-indigo-500 transition-all"
              >
                Explore Events
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center gap-2">
                <TicketCheck className="h-4 w-4 text-emerald-400" />
                Locked Pricing at Booking
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-400" />
                Zero Overselling Guarantee
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Upcoming Featured Events
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Live inventory fetched directly from our event catalog.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map(({ label, value, icon: Icon }) => {
            const active = selectedCategory === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedCategory(value)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, idx) => <EventCardSkeleton key={idx} />)
          ) : events.length > 0 ? (
            events.map((event) => <EventCard key={event.id} event={event} />)
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="font-display text-lg font-bold text-slate-900">
                No upcoming events found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {selectedCategory
                  ? `No upcoming ${selectedCategory} events right now. Try another category.`
                  : "Check back soon for newly scheduled live events."}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
