"use client";

import React from "react";
import {
  User,
  Baby,
  Activity,
  Home,
  Wind,
  Building,
  Bike,
  Car,
  Train,
  Laptop,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  LifestyleProfile,
  HouseholdType,
  HomeSetupType,
  CommuteType,
} from "@/types/aeropulse";
import {
  HOUSEHOLD_OPTIONS,
  HOME_SETUP_OPTIONS,
  COMMUTE_OPTIONS,
} from "@/lib/constants";

interface LifestyleTogglesProps {
  profile: LifestyleProfile;
  onChange: (newProfile: LifestyleProfile) => void;
  isUpdating?: boolean;
}

const ICONS_MAP: Record<string, React.ElementType> = {
  User,
  Baby,
  Activity,
  Home,
  Wind,
  Building,
  Bike,
  Car,
  Train,
  Laptop,
};

export const LifestyleToggles: React.FC<LifestyleTogglesProps> = ({
  profile,
  onChange,
  isUpdating = false,
}) => {
  const handleHouseholdChange = (id: HouseholdType) => {
    if (profile.household !== id) {
      onChange({ ...profile, household: id });
    }
  };

  const handleHomeSetupChange = (id: HomeSetupType) => {
    if (profile.homeSetup !== id) {
      onChange({ ...profile, homeSetup: id });
    }
  };

  const handleCommuteChange = (id: CommuteType) => {
    if (profile.commute !== id) {
      onChange({ ...profile, commute: id });
    }
  };

  return (
    <div className="w-full rounded-2xl glass-panel p-4 sm:p-5 border border-slate-800 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <span>Lifestyle & Exposure Filters</span>
              {isUpdating && (
                <span className="text-[11px] font-normal text-cyan-400 animate-pulse flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Auto-synthesizing AI adjustments...
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400">
              Select your profile to automatically customize resident action plans, IAQ strategies, and commute exposure
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-800/60 text-[11px] text-slate-400 border border-slate-700/60">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
          <span>Zero Prompt — Instant AI Adaptation</span>
        </div>
      </div>

      {/* Pill Grids */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Category 1: Household Vulnerability */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            1. Household Vulnerability
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {HOUSEHOLD_OPTIONS.map((item) => {
              const Icon = ICONS_MAP[item.iconName] || User;
              const isSelected = profile.household === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleHouseholdChange(item.id)}
                  className={`w-full px-3 py-2 rounded-xl text-left transition-all flex items-center justify-between border ${
                    isSelected
                      ? "bg-gradient-to-r from-rose-950/60 to-slate-900 border-rose-500/60 text-white shadow-md shadow-rose-950/40 ring-1 ring-rose-500/40"
                      : "bg-slate-900/60 hover:bg-slate-800/70 border-slate-800/80 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-medium truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0 ml-1.5 shadow-sm shadow-rose-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category 2: Home Air Filtration Setup */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            2. Home Air Quality Setup
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {HOME_SETUP_OPTIONS.map((item) => {
              const Icon = ICONS_MAP[item.iconName] || Home;
              const isSelected = profile.homeSetup === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleHomeSetupChange(item.id)}
                  className={`w-full px-3 py-2 rounded-xl text-left transition-all flex items-center justify-between border ${
                    isSelected
                      ? "bg-gradient-to-r from-cyan-950/60 to-slate-900 border-cyan-500/60 text-white shadow-md shadow-cyan-950/40 ring-1 ring-cyan-500/40"
                      : "bg-slate-900/60 hover:bg-slate-800/70 border-slate-800/80 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? "bg-cyan-500/20 text-cyan-300"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-medium truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 ml-1.5 shadow-sm shadow-cyan-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category 3: Daily Commute Mode */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            3. Daily Commute Mode
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {COMMUTE_OPTIONS.map((item) => {
              const Icon = ICONS_MAP[item.iconName] || Bike;
              const isSelected = profile.commute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCommuteChange(item.id)}
                  className={`w-full px-3 py-2 rounded-xl text-left transition-all flex items-center justify-between border ${
                    isSelected
                      ? "bg-gradient-to-r from-amber-950/60 to-slate-900 border-amber-500/60 text-white shadow-md shadow-amber-950/40 ring-1 ring-amber-500/40"
                      : "bg-slate-900/60 hover:bg-slate-800/70 border-slate-800/80 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-medium truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 ml-1.5 shadow-sm shadow-amber-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
