import React from "react";

export const LoadingSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-6 animate-pulse">
      {/* Weather Snapshot Skeleton */}
      <div className="rounded-3xl glass-panel p-6 sm:p-7 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="space-y-3 w-1/3">
            <div className="h-4 w-32 bg-slate-800 rounded-full" />
            <div className="h-8 w-48 bg-slate-800 rounded-lg" />
            <div className="h-16 w-36 bg-slate-800 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full sm:w-2/3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-20 bg-slate-800/80 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>

      {/* Inversion Banner Skeleton */}
      <div className="h-24 bg-slate-850/60 rounded-2xl border border-slate-800" />

      {/* Verdict Matrix Skeleton */}
      <div className="space-y-3">
        <div className="h-6 w-64 bg-slate-800 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 bg-slate-900/80 rounded-2xl border border-slate-800" />
          ))}
        </div>
      </div>

      {/* Action Cards Skeleton */}
      <div className="space-y-3">
        <div className="h-6 w-72 bg-slate-800 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-80 bg-slate-900/80 rounded-2xl border border-slate-800" />
          ))}
        </div>
      </div>
    </div>
  );
};
