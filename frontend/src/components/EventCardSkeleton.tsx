import React from "react";

export const EventCardSkeleton: React.FC = () => {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white animate-pulse">
      <div className="aspect-[16/10] w-full bg-slate-200" />
      <div className="p-5 space-y-3">
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
        <div className="h-4 w-1/3 rounded bg-slate-200" />
        <div className="pt-3 flex gap-2.5">
          <div className="h-10 flex-1 rounded-xl bg-slate-200" />
          <div className="h-10 flex-1 rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
};
