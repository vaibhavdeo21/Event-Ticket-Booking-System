import React from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, MapPin, Users, ArrowRight } from "lucide-react";
import type { EventItem } from "../types";
import { formatCurrency, formatDate, formatTime } from "../utils/formatters";
import { getEventImageUrl, getFallbackSvg } from "../utils/eventImages";

interface EventCardProps {
  event: EventItem;
}

const CATEGORY_COLORS: Record<string, string> = {
  Concert: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200",
  Conference: "bg-sky-100 text-sky-800 border-sky-200",
  Sports: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Theatre: "bg-amber-100 text-amber-800 border-amber-200",
  Other: "bg-indigo-100 text-indigo-800 border-indigo-200",
};

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  const isSoldOut = event.available_seats === 0;
  const isLowSeats = event.available_seats > 0 && event.available_seats <= 15;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
      {/* Image Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={getEventImageUrl(event.image_url, event.category)}
          alt={event.name}
          onError={(e) => {
            e.currentTarget.src = getFallbackSvg(event.category);
          }}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm ${
              CATEGORY_COLORS[event.category] || CATEGORY_COLORS.Other
            }`}
          >
            {event.category}
          </span>
          {isSoldOut ? (
            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white shadow">
              Sold Out
            </span>
          ) : isLowSeats ? (
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-slate-950 shadow">
              Only {event.available_seats} left
            </span>
          ) : null}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <span className="rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-mono font-medium backdrop-blur-sm">
            {event.event_code}
          </span>
          <span className="rounded-lg bg-white/95 px-3 py-1 text-sm font-bold text-slate-900 shadow">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>{formatDate(event.event_date)}</span>
            <span className="text-slate-300">•</span>
            <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>{formatTime(event.event_time)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-rose-500 shrink-0" />
            <span className="line-clamp-1">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              <strong className="text-slate-900">{event.available_seats}</strong> /{" "}
              {event.total_seats} seats available
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2.5">
          <Link
            to={`/events/${event.id}`}
            className="flex-1 inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            View Details
          </Link>
          <Link
            to={`/events/${event.id}`}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
              isSoldOut || event.has_started
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/20"
            }`}
          >
            {isSoldOut ? "Sold Out" : "Book Now"}
            {!isSoldOut && <ArrowRight className="h-4 w-4" />}
          </Link>
        </div>
      </div>
    </article>
  );
};
