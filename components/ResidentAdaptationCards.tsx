'use client';

import React, { useState } from 'react';
import {
  Compass,
  Home,
  SunSnow,
  HeartPulse,
  Leaf,
  Info,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { AdaptationAction } from '@/lib/advisory';

interface ResidentAdaptationCardsProps {
  routine: AdaptationAction;
  indoor: AdaptationAction;
  seasonal: AdaptationAction;
  isLoading?: boolean;
}

export default function ResidentAdaptationCards({
  routine,
  indoor,
  seasonal,
  isLoading = false,
}: ResidentAdaptationCardsProps) {
  const [activePopoverId, setActivePopoverId] = useState<string | null>(null);

  const actions = [routine, indoor, seasonal];

  const getActionIcon = (category: string) => {
    switch (category) {
      case 'routine':
        return <Compass className="w-5 h-5 text-sky-400" />;
      case 'indoor':
        return <Home className="w-5 h-5 text-emerald-400" />;
      case 'seasonal':
      default:
        return <SunSnow className="w-5 h-5 text-amber-400" />;
    }
  };

  const togglePopover = (id: string) => {
    setActivePopoverId((prev) => (prev === id ? null : id));
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-64 bg-slate-800 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="glass-card rounded-3xl p-6 border border-slate-800 h-64 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-4 w-28 bg-slate-800 rounded" />
                <div className="h-5 w-48 bg-slate-700 rounded" />
                <div className="h-16 w-full bg-slate-800/60 rounded" />
              </div>
              <div className="h-10 w-full bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[var(--accent)]" />
          <h3 className="font-heading font-extrabold text-lg sm:text-xl text-white tracking-tight">
            Resident Adaptation Plan (AI Personalized)
          </h3>
        </div>
        <p className="text-xs text-slate-400">
          Location-tailored routine modifications, home filtration optimizations, and seasonal alternatives
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {actions.map((action) => (
          <div
            key={action.id}
            className="glass-card rounded-3xl p-5 sm:p-6 border border-slate-700/80 hover:border-slate-600 transition flex flex-col justify-between space-y-4 shadow-xl"
          >
            <div>
              {/* Category Pill & Title */}
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-700/80 shrink-0 shadow-inner">
                  {getActionIcon(action.category)}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--accent)] block">
                    {action.categoryLabel}
                  </span>
                  <h4 className="font-heading font-extrabold text-base text-white leading-snug break-words mt-0.5">
                    {action.title}
                  </h4>
                </div>
              </div>

              {/* Action Body Description */}
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
                {action.body}
              </p>
            </div>

            {/* Impact Badges & Methodology Popover */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex flex-col gap-2">
                {/* Personal Health Impact Badge - FULL TEXT, NO TRUNCATION */}
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-semibold leading-snug">
                  <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="break-words">{action.personalHealthImpact}</span>
                </div>

                {/* Emission Reduction Badge - FULL TEXT, NO TRUNCATION */}
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-sky-950/40 border border-sky-500/40 text-sky-300 text-xs font-semibold leading-snug">
                  <Leaf className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span className="break-words">{action.emissionReduction}</span>
                </div>
              </div>

              {/* "How we estimate this" trigger */}
              <div className="relative pt-1">
                <button
                  type="button"
                  onClick={() => togglePopover(action.id)}
                  aria-expanded={activePopoverId === action.id}
                  className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 transition py-1"
                >
                  <span className="flex items-center gap-1.5 font-medium">
                    <Info className="w-3.5 h-3.5 text-[var(--accent)]" />
                    How we calculate these metrics
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      activePopoverId === action.id ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {activePopoverId === action.id && (
                  <div className="mt-2 p-3.5 rounded-2xl bg-slate-900 border border-slate-700/80 text-[11px] text-slate-300 leading-relaxed shadow-2xl animate-in fade-in duration-200">
                    <p className="font-medium text-white">{action.estimationMethod}</p>
                    <p className="text-[10px] text-slate-400 mt-1.5 italic">
                      Based on standard physiological minute ventilation (~12 m³ daily respiratory volume) and empirical filtration coefficients.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
