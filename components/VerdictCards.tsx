'use client';

import React, { useState } from 'react';
import {
  Users,
  Baby,
  Compass,
  HardHat,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ChevronDown,
  Sparkles,
  UserCheck,
  Home,
  Bike,
  HeartPulse,
  ArrowRight,
} from 'lucide-react';
import {
  Verdict,
  VerdictStatus,
  LifestyleProfile,
  CurrentAirQuality,
  CurrentWeather,
} from '@/lib/advisory';

interface VerdictCardsProps {
  verdicts: Verdict[];
  currentProfile?: LifestyleProfile;
  airQuality?: CurrentAirQuality;
  weather?: CurrentWeather;
  onNavigateToActions?: () => void;
}

export default function VerdictCards({
  verdicts,
  currentProfile,
  airQuality,
  onNavigateToActions,
}: VerdictCardsProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [activeCarouselSlide, setActiveCarouselSlide] = useState(0);

  const getGroupIcon = (group: string) => {
    switch (group) {
      case 'general':
        return <Users className="w-5 h-5 text-sky-400" />;
      case 'vulnerable':
        return <Baby className="w-5 h-5 text-amber-400" />;
      case 'tourists':
        return <Compass className="w-5 h-5 text-emerald-400" />;
      case 'workers':
        return <HardHat className="w-5 h-5 text-rose-400" />;
      default:
        return <Users className="w-5 h-5 text-slate-300" />;
    }
  };

  const getStatusBadge = (status: VerdictStatus) => {
    switch (status) {
      case 'advisable':
        return {
          label: 'Advisable',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
          classes: 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40',
        };
      case 'caution':
        return {
          label: 'Caution',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
          classes: 'bg-amber-950/50 text-amber-300 border-amber-500/40',
        };
      case 'not_advisable':
      default:
        return {
          label: 'Not Advisable',
          icon: <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
          classes: 'bg-rose-950/50 text-rose-300 border-rose-500/40',
        };
    }
  };

  const toggleExpand = (idx: number) => {
    setExpandedIndex((prev) => (prev === idx ? null : idx));
  };

  // Compute Personalized Household Verdict
  const computePersonalVerdict = () => {
    if (!currentProfile) return null;

    const aqi = airQuality?.aqi ?? 50;
    const pm25 = airQuality?.pm25 ?? 15;
    const isAsthma = currentProfile.household === 'asthma_sensitive';
    const isKidsElderly = currentProfile.household === 'kids_elderly';
    const isDrafty = currentProfile.homeSetup === 'drafty_older_home';
    const isHepa = currentProfile.homeSetup === 'apartment_ac_hepa';
    const hasCar = currentProfile.commute?.includes('car');
    const hasWalkBike = currentProfile.commute?.includes('two_wheeler_walk');

    let status: VerdictStatus = 'advisable';
    let headline = 'Favorable Conditions for Your Household';
    let actionLine = 'Current air quality and climate are suitable for normal daily activities across your household.';

    if (isAsthma) {
      if (aqi > 120 || pm25 > 45) {
        status = 'not_advisable';
        headline = 'High Bronchial Reactivity — Strict Avoidance Advised';
        actionLine = `At AQI ${aqi}, fine particulates trigger acute bronchospasm. Keep rescue inhalers at hand; postpone outdoor workouts. ${
          isDrafty ? 'Your drafty home allows rapid particulate leakage — seal window perimeters immediately.' : ''
        }`;
      } else if (aqi > 70 || pm25 > 25) {
        status = 'caution';
        headline = 'Asthma Caution: Precautionary Protection Recommended';
        actionLine = `Elevated particulate count (${pm25.toFixed(0)} µg/m³) can cause airway inflammation. ${
          isDrafty
            ? 'Because your home has drafty gaps, indoor PM2.5 remains ~70% of outdoor levels. Keep windows shut and run damp sill barriers.'
            : isHepa
            ? 'Your active HEPA filtration keeps indoor air purified (<10 µg/m³); remain indoors during peak traffic hours.'
            : 'Minimize prolonged heavy breathing outdoors.'
        }`;
      }
    } else if (isKidsElderly) {
      if (aqi > 140) {
        status = 'not_advisable';
        headline = 'Vulnerable Respiratory Protection Alert';
        actionLine = `Sensitive respiratory tracts are at high risk at AQI ${aqi}. Keep children and elderly family members indoors in filtered air.`;
      } else if (aqi > 80) {
        status = 'caution';
        headline = 'Moderate Sensitivity: Schedule Exposure Carefully';
        actionLine = `Air quality is acceptable for the general public but warrants caution for children and seniors. Plan outdoor play strictly during clean midday hours.`;
      }
    } else {
      if (aqi > 150) {
        status = 'not_advisable';
        headline = 'Heavy Pollution — Limit Strenuous Outdoor Labor';
        actionLine = `Severe ambient particulate loading at AQI ${aqi}. Avoid high-cadence cardio outdoors.`;
      } else if (aqi > 100) {
        status = 'caution';
        headline = 'Moderate Atmospheric Exposure';
        actionLine = `Limit heavy cardio during rush hour. Mask recommended during active walking or two-wheeler commutes.`;
      }
    }

    const indoorInfiltrationPct = isHepa ? 15 : isDrafty ? 70 : 50;
    const transitExposure = hasWalkBike
      ? 'High (Direct Inhalation)'
      : hasCar
      ? 'Low (~75% Cut with Recirc)'
      : 'Moderate';

    const householdLabel = isAsthma
      ? 'Asthma Sensitive'
      : isKidsElderly
      ? 'Kids & Seniors'
      : 'General Adult';

    const homeLabel = isHepa
      ? 'AC with HEPA Filter'
      : isDrafty
      ? 'Drafty / Older Home'
      : 'Budget (No Purifier)';

    return {
      status,
      headline,
      actionLine,
      indoorInfiltrationPct,
      transitExposure,
      householdLabel,
      homeLabel,
    };
  };

  const personalVerdict = computePersonalVerdict();
  const personalBadge = personalVerdict ? getStatusBadge(personalVerdict.status) : null;

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-heading font-extrabold text-lg sm:text-xl text-white tracking-tight">
            Climate &amp; Environmental Advisories
          </h3>
          <p className="text-xs text-slate-400">
            Cohort-specific behavioral guidance calibrated against clinical thresholds &amp; your personal profile
          </p>
        </div>

        {/* Mobile carousel indicator dots */}
        <div className="flex sm:hidden items-center gap-1.5" role="tablist" aria-label="Advisory group navigation">
          {verdicts.map((verdict, i) => (
            <button
              key={verdict.group}
              type="button"
              role="tab"
              onClick={() => setActiveCarouselSlide(i)}
              aria-selected={activeCarouselSlide === i}
              aria-label={`${verdict.groupLabel} advisory`}
              className={`w-2 h-2 rounded-full transition-all ${
                activeCarouselSlide === i
                  ? 'bg-[var(--accent)] w-5'
                  : 'bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 🎯 SPOTLIGHT CARD: Personalized Household Verdict (Directly powered by Left Sidebar) */}
      {personalVerdict && personalBadge && (
        <div className="glass-card rounded-3xl p-5 sm:p-6 border-2 border-[var(--accent)]/50 bg-gradient-to-r from-slate-900/95 via-slate-900/90 to-purple-950/30 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-[var(--accent)]/20 border border-[var(--accent)] text-[var(--accent)] shrink-0 shadow-inner mt-0.5">
                <UserCheck className="w-5 h-5 text-[var(--accent)]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-slate-950 font-heading shadow-sm">
                    YOUR CUSTOM HOUSEHOLD VERDICT
                  </span>
                  <span className="text-xs text-slate-300 font-semibold">
                    {personalVerdict.householdLabel} · {personalVerdict.homeLabel}
                  </span>
                </div>
                <h4 className="font-heading font-extrabold text-base sm:text-lg text-white mt-1 leading-snug">
                  {personalVerdict.headline}
                </h4>
              </div>
            </div>

            {/* Status Badge */}
            <div
              className={`self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border shadow-md shrink-0 ${personalBadge.classes}`}
            >
              {personalBadge.icon}
              <span>{personalBadge.label}</span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            {personalVerdict.actionLine}
          </p>

          {/* Direct Profile Diagnostics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center gap-2.5">
              <Home className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="text-[11px] leading-tight">
                <span className="text-slate-400 block text-[10px]">Indoor Infiltration</span>
                <span className="font-bold text-white">{personalVerdict.indoorInfiltrationPct}% of outdoor PM2.5</span>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center gap-2.5">
              <Bike className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="text-[11px] leading-tight">
                <span className="text-slate-400 block text-[10px]">Transit Particulate Risk</span>
                <span className="font-bold text-white">{personalVerdict.transitExposure}</span>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center gap-2.5">
              <HeartPulse className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="text-[11px] leading-tight">
                <span className="text-slate-400 block text-[10px]">Household Category</span>
                <span className="font-bold text-white">{personalVerdict.householdLabel}</span>
              </div>
            </div>
          </div>

          {/* Interactive Bridge to AI Action Plan */}
          {onNavigateToActions && (
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-slate-400">
                Your selections on the left also generated 3 custom actions in the AI Action Plan.
              </span>
              <button
                type="button"
                onClick={onNavigateToActions}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/50 text-purple-200 text-xs font-bold transition shadow-sm"
              >
                <span>View Your 3 Custom AI Actions</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--accent)]" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* AI Climate Suitability Engine Attribution Banner */}
      <div className="glass-card rounded-2xl p-4 border border-purple-500/30 bg-purple-950/20 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-purple-900/40 border border-purple-500/40 text-purple-300 shrink-0 mt-0.5 shadow-inner">
          <Sparkles className="w-4 h-4 text-purple-300" />
        </div>
        <div className="text-xs leading-relaxed">
          <span className="font-bold text-white">Citywide Demographic Benchmarks:</span>{' '}
          <span className="text-slate-300">
            Below are the 4 standard public cohorts. Compare your custom household verdict above against these baseline groups to see how your specific lifestyle profile alters your risk.
          </span>
        </div>
      </div>

      {/* Grid: 4 Citywide Baseline Demographic Cohorts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {verdicts.map((verdict, idx) => {
          const badge = getStatusBadge(verdict.status);
          const isExpanded = expandedIndex === idx;

          // Check if this card matches user's active household cohort
          const isMatchingCohort =
            (currentProfile?.household === 'general_adult' && verdict.group === 'general') ||
            (currentProfile?.household === 'kids_elderly' && verdict.group === 'vulnerable') ||
            (currentProfile?.household === 'asthma_sensitive' && verdict.group === 'vulnerable');

          return (
            <div
              key={verdict.group}
              className={`glass-card rounded-3xl p-5 flex flex-col justify-between border transition shadow-xl space-y-4 overflow-hidden min-w-0 ${
                isMatchingCohort
                  ? 'border-[var(--accent)]/60 ring-2 ring-[var(--accent)]/20 bg-slate-900/90'
                  : 'border-slate-700/80 hover:border-slate-600'
              }`}
            >
              <div>
                {/* Cohort Icon & Full Title - Dedicated Row 1 */}
                <div className="flex items-center gap-2.5 mb-2.5">
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 shrink-0 shadow-inner">
                    {getGroupIcon(verdict.group)}
                  </div>
                  <div className="min-w-0">
                    <span className="font-heading font-bold text-sm sm:text-base text-white break-words leading-tight block">
                      {verdict.groupLabel}
                    </span>
                    {isMatchingCohort && (
                      <span className="text-[10px] font-bold text-[var(--accent)] flex items-center gap-1 mt-0.5">
                        ⭐ Matches Your Profile
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Badge on its OWN distinct row - 100% immune to word overlap */}
                <div className="mb-3">
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-sm ${badge.classes}`}
                  >
                    {badge.icon}
                    <span>{badge.label}</span>
                  </div>
                </div>

                {/* Primary Action Line */}
                <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed break-words min-h-[44px]">
                  {verdict.actionLine}
                </p>
              </div>

              {/* "Why this verdict?" Expander Citing Exact Numbers */}
              <div className="pt-3 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => toggleExpand(idx)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[var(--accent)] hover:underline py-1"
                  aria-expanded={isExpanded}
                >
                  <span className="flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    Why this verdict?
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="mt-2.5 p-3.5 bg-slate-900/95 rounded-2xl border border-slate-700/80 text-xs text-slate-300 leading-relaxed break-words shadow-lg animate-in fade-in slide-in-from-top-1 duration-200 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-purple-400" />
                      <span>AI Suitability Deduction</span>
                    </div>
                    <p>{verdict.rationale}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
