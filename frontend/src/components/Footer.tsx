import React from "react";
import { Link } from "react-router-dom";
import { Ticket, ShieldCheck, Zap, Clock } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300 mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Ticket className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-bold text-white">
                EventPulse
              </span>
            </div>
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              Discover concerts, tech conferences, live sports, and theatre shows with instant,
              transaction-safe ticket booking and transparent seat availability.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Atomic Seat Protection
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-indigo-400" />
                Instant Confirmation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-400" />
                Pre-Event Cancellations
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Discover
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  All Upcoming Events
                </Link>
              </li>
              <li>
                <Link to="/events?category=Concert" className="hover:text-white transition-colors">
                  Live Concerts
                </Link>
              </li>
              <li>
                <Link to="/events?category=Conference" className="hover:text-white transition-colors">
                  Tech Conferences
                </Link>
              </li>
              <li>
                <Link to="/events?category=Sports" className="hover:text-white transition-colors">
                  Sports Matches
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Account
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/my-bookings" className="hover:text-white transition-colors">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} EventPulse Ticketing Platform. Built for Incubyte TDD Assessment.</p>
          <p>Powered by Django REST Framework, PostgreSQL & React</p>
        </div>
      </div>
    </footer>
  );
};
