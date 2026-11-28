'use client';

import React, { useState } from 'react';
import {
  Sliders,
  Users2,
  Check,
  Copy,
  Share2,
  Sparkles,
} from 'lucide-react';
import { Place, AdvisoryPlan, CleanDaytimeWindow, CurrentAirQuality } from '@/lib/advisory';

interface HabitSimulatorProps {
  place: Place;
  airQuality: CurrentAirQuality;
  cleanWindow?: CleanDaytimeWindow;
  advisoryPlan: AdvisoryPlan;
}

export default function HabitSimulator({
  place,
  airQuality,
  cleanWindow,
  advisoryPlan,
}: HabitSimulatorProps) {
  // Adoption toggles for the 3 actions
  const [adoptRoutine, setAdoptRoutine] = useState(true);
  const [adoptIndoor, setAdoptIndoor] = useState(true);
  const [adoptSeasonal, setAdoptSeasonal] = useState(false);
  const [copiedAlert, setCopiedAlert] = useState(false);

  const { routine, indoor, seasonal, verdicts } = advisoryPlan;

  // Multiplicative reduction calculation:
  // Combined reduction = 1 - (1 - r1)*(1 - r2)*(1 - r3), capped at 85%
  let unshieldedFraction = 1.0;
  if (adoptRoutine) unshieldedFraction *= 1 - (routine.healthImpactPercent / 100);
  if (adoptIndoor) unshieldedFraction *= 1 - (indoor.healthImpactPercent / 100);
  if (adoptSeasonal) unshieldedFraction *= 1 - (seasonal.healthImpactPercent / 100);

  const rawCombinedHealthPct = (1 - unshieldedFraction) * 100;
  const combinedHealthPct = Math.min(Math.round(rawCombinedHealthPct), 85);

  // Daily PM2.5 inhaled baseline: ambient PM2.5 (µg/m³) * 12 m³/day
  // 1 µg = 0.001 mg
  const dailyAmbientPm25Mg = (airQuality.pm25 * 12) / 1000;
  const weeklyPm25AvoidedMg = parseFloat(
    (dailyAmbientPm25Mg * (combinedHealthPct / 100) * 7).toFixed(1)
  );

  // Weekly CO2 saved
  let dailyCo2SavedKg = 0;
  if (adoptRoutine) dailyCo2SavedKg += routine.emissionCo2Kg;
  if (adoptIndoor) dailyCo2SavedKg += indoor.emissionCo2Kg;
  if (adoptSeasonal) dailyCo2SavedKg += seasonal.emissionCo2Kg;
  const weeklyCo2SavedKg = parseFloat((dailyCo2SavedKg * 7).toFixed(1));

  // 50 neighbours projection
  const communityWeeklyPm25Grams = parseFloat(
    ((weeklyPm25AvoidedMg * 50) / 1000).toFixed(2)
  );
  const communityWeeklyCo2Kg = parseFloat((weeklyCo2SavedKg * 50).toFixed(0));

  // WhatsApp Alert Text Generator
  const generateWhatsAppText = () => {
    const vulnerableVerdict = verdicts.find((v) => v.group === 'vulnerable');
    const windowText = cleanWindow
      ? cleanWindow.timeRangeLabel
      : 'Midday (11:00-14:00)';

    return `🚨 *AeroPulse Air Quality Alert for ${place.name}*
💨 *Live US AQI:* ${airQuality.aqi} (PM2.5: ${airQuality.pm25.toFixed(0)} µg/m³)
👶 *Kids & Seniors:* ${vulnerableVerdict?.actionLine || 'Limit outdoor activity during peak rush'}
☀️ *Cleanest Daytime Window:* ${windowText}

💡 *Top 3 Actions to Take Today:*
1. ${routine.title}: ${routine.body.slice(0, 100)}...
2. ${indoor.title}: ${indoor.body.slice(0, 100)}...
3. Community impact: If 50 households coordinate, we prevent ${communityWeeklyCo2Kg} kg CO₂ and ${communityWeeklyPm25Grams}g of airborne particulate loading!

Stay protected: https://aeropulse.app`;
  };

  const handleCopyAlert = async () => {
    const text = generateWhatsAppText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Legacy fallback for browsers without Clipboard API (deprecated in modern browsers)
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedAlert(true);
      setTimeout(() => setCopiedAlert(false), 2500);
    } catch {
      // Ignore
    }
  };

  const handleSendWhatsApp = () => {
    const text = encodeURIComponent(generateWhatsAppText());
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[var(--accent)]" />
          <h3 className="font-heading font-bold text-lg text-white">
            Habit Simulator & Community Collective Impact
          </h3>
        </div>
        <p className="text-xs text-slate-400">
          Simulate personal exposure reduction and scale collective benefits across 50 neighbours
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Toggles (7 cols) */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Adopt Recommendations:
            </span>

            {/* Toggle 1: Routine */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 cursor-pointer transition select-none overflow-hidden">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white break-words">
                  {routine.title}
                </div>
                <div className="text-xs text-slate-400 break-words">
                  {routine.personalHealthImpact}
                </div>
              </div>
              <input
                type="checkbox"
                checked={adoptRoutine}
                onChange={(e) => setAdoptRoutine(e.target.checked)}
                className="w-5 h-5 accent-[var(--accent)] rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Toggle 2: Indoor */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 cursor-pointer transition select-none overflow-hidden">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white break-words">
                  {indoor.title}
                </div>
                <div className="text-xs text-slate-400 break-words">
                  {indoor.personalHealthImpact}
                </div>
              </div>
              <input
                type="checkbox"
                checked={adoptIndoor}
                onChange={(e) => setAdoptIndoor(e.target.checked)}
                className="w-5 h-5 accent-[var(--accent)] rounded cursor-pointer shrink-0"
              />
            </label>

            {/* Toggle 3: Seasonal */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 cursor-pointer transition select-none overflow-hidden">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white break-words">
                  {seasonal.title}
                </div>
                <div className="text-xs text-slate-400 break-words">
                  {seasonal.personalHealthImpact}
                </div>
              </div>
              <input
                type="checkbox"
                checked={adoptSeasonal}
                onChange={(e) => setAdoptSeasonal(e.target.checked)}
                className="w-5 h-5 accent-[var(--accent)] rounded cursor-pointer shrink-0"
              />
            </label>
          </div>

          {/* Social Dispatch Actions */}
          <div className="pt-3 border-t border-slate-800/80 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopyAlert}
              className="flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition shadow-sm min-h-[44px]"
            >
              {copiedAlert ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[var(--accent)]" />
                  <span>Copy Neighbourhood Alert</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm min-h-[44px]"
            >
              <Share2 className="w-4 h-4" />
              <span>Send via WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Right Column: Weekly Impact Meter & 50-Neighbour Projection (5 cols) */}
        <div
          aria-live="polite"
          aria-label="Weekly impact projection"
          className="lg:col-span-5 glass-card rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between space-y-4"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Weekly Projected Shield
            </span>

            {/* Combined Health Percent Metric */}
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-heading font-extrabold text-4xl sm:text-5xl text-white tabular-nums">
                {combinedHealthPct}%
              </span>
              <span className="text-xs text-emerald-400 font-semibold">
                Personal PM2.5 Inhalation Cut
              </span>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">
                  PM2.5 Avoided / Week
                </div>
                <div className="font-heading font-bold text-lg text-emerald-400 mt-0.5 tabular-nums">
                  {weeklyPm25AvoidedMg} <span className="text-xs font-normal text-slate-400">mg</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">
                  CO₂ Averted / Week
                </div>
                <div className="font-heading font-bold text-lg text-sky-400 mt-0.5 tabular-nums">
                  {weeklyCo2SavedKg} <span className="text-xs font-normal text-slate-400">kg</span>
                </div>
              </div>
            </div>
          </div>

          {/* 50 Neighbours Collective Banner */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/40 via-slate-900/60 to-slate-900 border border-emerald-500/30">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Users2 className="w-4 h-4 text-emerald-400" />
              <span>If 50 Local Neighbours Join:</span>
            </div>
            <div className="mt-1 text-xs text-slate-300 leading-relaxed">
              Eliminates <strong className="text-white font-bold">{communityWeeklyCo2Kg} kg of CO₂</strong> and prevents <strong className="text-white font-bold">{communityWeeklyPm25Grams}g</strong> of fine particulate mass from entering neighbourhood air every 7 days.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
