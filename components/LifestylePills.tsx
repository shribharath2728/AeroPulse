'use client';

import React from 'react';
import {
  Users,
  Home,
  Bike,
  Check,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import {
  LifestyleProfile,
  HouseholdType,
  HomeSetupType,
  CommuteType,
} from '@/lib/advisory';

interface LifestylePillsProps {
  profile: LifestyleProfile;
  onChangeProfile: (updated: LifestyleProfile) => void;
  className?: string;
  currentAqi?: number | null;
  currentPm25?: number | null;
  onNavigateToActions?: () => void;
}

export const HOUSEHOLD_OPTIONS: { id: HouseholdType; label: string; desc: string }[] = [
  { id: 'general_adult', label: 'General Adult', desc: 'Baseline adult tolerance' },
  { id: 'kids_elderly', label: 'Kids & Seniors', desc: 'Vulnerable respiratory tract' },
  { id: 'asthma_sensitive', label: 'Asthma Sensitive', desc: 'High bronchospasm risk' },
];

export const HOME_OPTIONS: { id: HomeSetupType; label: string; desc: string }[] = [
  { id: 'budget_no_purifier', label: 'Budget (No Purifier)', desc: 'Natural ventilation only' },
  { id: 'apartment_ac_hepa', label: 'AC with HEPA Filter', desc: 'Active mechanical filtration' },
  { id: 'drafty_older_home', label: 'Drafty / Older Home', desc: 'High particle infiltration' },
];

export const COMMUTE_OPTIONS: { id: CommuteType; label: string }[] = [
  { id: 'two_wheeler_walk', label: 'Two-Wheeler / Walk' },
  { id: 'car', label: 'Car (Cabin Recirc)' },
  { id: 'transit_metro', label: 'Public Transit / Metro' },
  { id: 'work_from_home', label: 'Work From Home' },
];

export default function LifestylePills({
  profile,
  onChangeProfile,
  className = '',
  currentPm25 = null,
  onNavigateToActions,
}: LifestylePillsProps) {
  const handleHouseholdChange = (household: HouseholdType) => {
    onChangeProfile({ ...profile, household });
  };

  const handleHomeChange = (homeSetup: HomeSetupType) => {
    onChangeProfile({ ...profile, homeSetup });
  };

  const handleCommuteToggle = (mode: CommuteType) => {
    const current = profile.commute || [];
    let updated: CommuteType[];

    if (current.includes(mode)) {
      if (current.length === 1) return; // Keep at least one
      updated = current.filter((m) => m !== mode);
    } else {
      updated = [...current, mode];
    }

    onChangeProfile({ ...profile, commute: updated });
  };

  // Live Micro-Climate & Infiltration Calculations
  const infiltrationRate =
    profile.homeSetup === 'apartment_ac_hepa'
      ? 0.15
      : profile.homeSetup === 'drafty_older_home'
      ? 0.70
      : 0.50;

  const indoorPm25Est = currentPm25
    ? Math.max(Math.round(currentPm25 * infiltrationRate), 2)
    : null;

  // Transit exposure analysis
  const hasCar = profile.commute?.includes('car');
  const hasWalkOrBike = profile.commute?.includes('two_wheeler_walk');
  const isWfh = profile.commute?.includes('work_from_home');

  let transitLabel = 'Moderate Transit Exposure';
  if (isWfh && profile.commute?.length === 1) {
    transitLabel = 'Zero Transit Soot Exposure';
  } else if (hasCar && !hasWalkOrBike) {
    transitLabel = 'Low Transit PM (~75% Cut with Cabin Recirc)';
  } else if (hasWalkOrBike) {
    transitLabel = 'High Transit PM (Direct Inhalation Exposure)';
  }

  // Clinical sensitivity summary
  const sensitivityTag =
    profile.household === 'asthma_sensitive'
      ? { label: 'High Bronchospasm Risk', color: 'text-amber-400', badge: '2.2x Sensitivity' }
      : profile.household === 'kids_elderly'
      ? { label: 'Vulnerable Cardiorespiratory', color: 'text-sky-400', badge: '1.6x Sensitivity' }
      : { label: 'Baseline Adult Tolerance', color: 'text-emerald-400', badge: '1.0x Baseline' };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 1. Household */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[var(--accent)]" /> Household Cohort
          </span>
          <span className="text-[10px] text-slate-500 font-normal">Select 1</span>
        </label>
        <div className="grid grid-cols-1 gap-2">
          {HOUSEHOLD_OPTIONS.map((opt) => {
            const isSelected = profile.household === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="button"
                aria-pressed={isSelected}
                onClick={() => handleHouseholdChange(opt.id)}
                className={`p-2.5 text-xs rounded-xl border transition-all text-left flex items-center justify-between min-h-[46px] ${
                  isSelected
                    ? 'bg-[var(--accent)] text-slate-950 border-[var(--accent)] shadow-md font-bold'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/80 hover:text-white hover:bg-slate-800'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <span className="leading-tight block font-heading font-bold text-xs break-words">{opt.label}</span>
                  <span
                    className={`text-[10px] mt-0.5 block leading-tight break-words ${
                      isSelected ? 'text-slate-950/80 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </div>
                {isSelected && <Check className="w-4 h-4 shrink-0 text-slate-950" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Home Setup */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Home className="w-3.5 h-3.5 text-[var(--accent)]" /> Home &amp; Filtration Setup
          </span>
          <span className="text-[10px] text-slate-500 font-normal">Select 1</span>
        </label>
        <div className="grid grid-cols-1 gap-2">
          {HOME_OPTIONS.map((opt) => {
            const isSelected = profile.homeSetup === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="button"
                aria-pressed={isSelected}
                onClick={() => handleHomeChange(opt.id)}
                className={`p-2.5 text-xs rounded-xl border transition-all text-left flex items-center justify-between min-h-[46px] ${
                  isSelected
                    ? 'bg-[var(--accent)] text-slate-950 border-[var(--accent)] shadow-md font-bold'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/80 hover:text-white hover:bg-slate-800'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <span className="leading-tight block font-heading font-bold text-xs break-words">{opt.label}</span>
                  <span
                    className={`text-[10px] mt-0.5 block leading-tight break-words ${
                      isSelected ? 'text-slate-950/80 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </div>
                {isSelected && <Check className="w-4 h-4 shrink-0 text-slate-950" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Commute Modes (Multi-select) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-[var(--accent)]" /> Commute Modes (Multi-select)
          </label>
          <span className="text-[10px] text-slate-400">Choose all you use</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {COMMUTE_OPTIONS.map((opt) => {
            const isSelected = profile.commute?.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                role="button"
                aria-pressed={isSelected}
                onClick={() => handleCommuteToggle(opt.id)}
                className={`flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl border transition-all min-h-[44px] ${
                  isSelected
                    ? 'bg-[var(--accent-contrast)] text-slate-950 border-[var(--accent-contrast)] shadow-md font-bold'
                    : 'bg-slate-900/80 text-slate-200 border-slate-700/80 hover:text-white hover:bg-slate-800'
                }`}
              >
                <span className="pr-1 break-words leading-tight">{opt.label}</span>
                {isSelected && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Live Personal Exposure & Micro-Climate Diagnostics Panel */}
      <div className="mt-3 p-3.5 rounded-2xl bg-slate-950/90 border border-slate-700/80 space-y-2.5 text-xs shadow-inner">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" /> Live Personal Diagnostics
          </span>
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
            {sensitivityTag.badge}
          </span>
        </div>

        {/* Metric 1: Infiltration */}
        <div className="flex items-start justify-between gap-2 text-[11px] pt-1 border-t border-slate-800/80">
          <span className="text-slate-400">Indoor Infiltration:</span>
          <span className="font-bold text-white text-right">
            {Math.round(infiltrationRate * 100)}% {indoorPm25Est !== null ? `(~${indoorPm25Est} µg/m³ inside)` : ''}
          </span>
        </div>

        {/* Metric 2: Commute soot */}
        <div className="flex items-start justify-between gap-2 text-[11px]">
          <span className="text-slate-400">Transit Exposure:</span>
          <span className="font-bold text-slate-200 text-right leading-tight">{transitLabel}</span>
        </div>

        {/* Metric 3: Respiratory vulnerability */}
        <div className="flex items-start justify-between gap-2 text-[11px]">
          <span className="text-slate-400">Clinical Category:</span>
          <span className={`font-bold text-right ${sensitivityTag.color}`}>{sensitivityTag.label}</span>
        </div>

        {/* Interactive Bridge Button to AI Action Plan */}
        {onNavigateToActions && (
          <button
            type="button"
            onClick={onNavigateToActions}
            className="w-full mt-2 py-2 px-3 rounded-xl bg-purple-950/60 hover:bg-purple-900/80 border border-purple-500/40 text-purple-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow-sm group"
          >
            <span>View 3 Custom AI Actions for this Profile</span>
            <ArrowRight className="w-3.5 h-3.5 text-[var(--accent)] group-hover:translate-x-0.5 transition-transform" />
          </button>
        )}
      </div>
    </div>
  );
}
