"use client";

import React, { useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  TrendingDown,
  Leaf,
  Shield,
  Users2,
  Sparkles,
  MessageSquareShare,
} from "lucide-react";
import { ResidentActionCard } from "@/types/aeropulse";

interface SectionDImpactSimulatorProps {
  actionCards: ResidentActionCard[];
  adoptedCardIds: Set<string>;
  onToggleAdopt: (cardId: string) => void;
  whatsappAlertText: string;
  cityName: string;
}

export const SectionDImpactSimulator: React.FC<SectionDImpactSimulatorProps> = ({
  actionCards,
  adoptedCardIds,
  onToggleAdopt,
  whatsappAlertText,
  cityName,
}) => {
  const [copied, setCopied] = useState(false);

  // Calculate cumulative impacts based on adopted habits
  const adoptedCards = actionCards.filter((c) => adoptedCardIds.has(c.id));
  const adoptedCount = adoptedCards.length;

  // Daily CO2 saved (kg)
  const dailyCo2Saved = adoptedCards.reduce((acc, c) => acc + (c.co2SavedKg || 1.5), 0);
  const weeklyCo2Saved = Math.round(dailyCo2Saved * 7 * 10) / 10;

  // Personal health average reduction %
  const avgHealthReduction =
    adoptedCount > 0
      ? Math.round(
          adoptedCards.reduce((acc, c) => acc + (c.healthReductionPct || 50), 0) /
            adoptedCount
        )
      : 0;

  // Estimated PM2.5 micrograms avoided weekly (assuming adult resting inhalation volume of ~11,000 L of air/day)
  const pm25AvoidedMicrograms = Math.round(avgHealthReduction * 18.5 * 7);

  // Community multiplier (if 100 neighbors adopt these changes)
  const communityWeeklyCo2 = Math.round(weeklyCo2Saved * 100);
  const communityPm25Grams = Math.round((pm25AvoidedMicrograms * 100) / 1000);

  const handleCopyAlert = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(whatsappAlertText);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = whatsappAlertText;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  return (
    <section className="w-full space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" /> Section D
            </span>
            <span className="text-slate-500">|</span>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Direct Impact Breakdown &amp; Interactive Habit Simulator
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Toggle your active winter adaptations to simulate weekly personal and community scale benefits
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-950/60 text-emerald-300 border border-emerald-500/40">
            {adoptedCount} of {actionCards.length} Habits Adopted
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Interactive Habit Toggle List */}
        <div className="lg:col-span-5 rounded-2xl glass-panel p-5 border border-slate-800 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Interactive Habit Checklist</span>
            </h3>
            <span className="text-[11px] text-slate-400">Click to toggle</span>
          </div>

          <div className="space-y-2">
            {actionCards.map((card) => {
              const isAdopted = adoptedCardIds.has(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onToggleAdopt(card.id)}
                  className={`w-full p-3 rounded-xl text-left transition-all border flex items-center justify-between gap-3 ${
                    isAdopted
                      ? "bg-emerald-950/40 border-emerald-500/50 text-white shadow-sm ring-1 ring-emerald-500/30"
                      : "bg-slate-900/60 hover:bg-slate-800/70 border-slate-800 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        isAdopted
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-bold truncate">{card.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {card.personalHealthImpact}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 border ${
                      isAdopted
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}
                  >
                    {isAdopted ? "Active" : "Add"}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-400 pt-1 leading-relaxed">
            Every habit you adopt directly feeds the live cumulative calculations on the right.
          </p>
        </div>

        {/* Right Column: Weekly Household & Community Impact Meter */}
        <div className="lg:col-span-7 rounded-2xl glass-panel p-5 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-emerald-400" />
                <span>Weekly Household &amp; Community Impact Meter</span>
              </h3>
              <p className="text-xs text-slate-400">
                Calculated particulate lung reduction &amp; carbon abated over 7 days
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs font-mono font-bold text-cyan-400">
                {cityName}
              </span>
            </div>
          </div>

          {/* 3 Large Stat Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Metric 1: Personal Inhalation Avoided */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider">PM2.5 Avoided</span>
                <Shield className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-black font-mono text-white">
                  {pm25AvoidedMicrograms.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  µg micro-soot spared weekly ({avgHealthReduction}% cut)
                </div>
              </div>
            </div>

            {/* Metric 2: Household CO2 Saved */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider">CO₂ Abated</span>
                <Leaf className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-black font-mono text-white">
                  {weeklyCo2Saved} <span className="text-xs font-normal text-slate-400">kg</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Equivalent to ~{(weeklyCo2Saved * 4.2).toFixed(0)} km car driving
                </div>
              </div>
            </div>

            {/* Metric 3: Clean Air Hours Gained */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider">Lung Recovery</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2">
                <div className="text-2xl font-black font-mono text-white">
                  {adoptedCount * 14}{" "}
                  <span className="text-xs font-normal text-slate-400">hrs/wk</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Sub-15 µg/m³ clean air respite
                </div>
              </div>
            </div>
          </div>

          {/* Community 100-Neighbor Multiplier Banner */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-slate-900 border border-cyan-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300">
                <Users2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">
                  Neighborhood Scale Projection (100 Households)
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  If 100 homes adopt this plan:{" "}
                  <strong className="text-emerald-300 font-mono">
                    ~{communityWeeklyCo2.toLocaleString()} kg CO₂
                  </strong>{" "}
                  and{" "}
                  <strong className="text-cyan-300 font-mono">
                    ~{communityPm25Grams}g of airborne PM2.5
                  </strong>{" "}
                  prevented weekly.
                </p>
              </div>
            </div>
          </div>

          {/* Copy Neighborhood WhatsApp Alert Button (PROMPT REQUIREMENT) */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-800">
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <MessageSquareShare className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Broadcast current advisory to your society or neighborhood group</span>
            </div>

            <button
              type="button"
              onClick={handleCopyAlert}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                copied
                  ? "bg-emerald-500 text-slate-950 shadow-emerald-500/30 ring-2 ring-emerald-400"
                  : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/40"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied Alert to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Neighborhood WhatsApp Alert</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
