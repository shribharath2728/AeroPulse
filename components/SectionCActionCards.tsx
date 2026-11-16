"use client";

import React, { useState } from "react";
import {
  CalendarClock,
  Home,
  Flame,
  Sparkles,
  CheckCircle2,
  Circle,
  Shield,
  Leaf,
  ChevronDown,
  ChevronUp,
  BrainCircuit,
  Info,
} from "lucide-react";
import { ResidentActionCard } from "@/types/aeropulse";

interface SectionCActionCardsProps {
  actionCards: ResidentActionCard[];
  adoptedCardIds: Set<string>;
  onToggleAdopt: (cardId: string) => void;
  source?: "gemini" | "engine";
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  routine: CalendarClock,
  iaq: Home,
  winter_swap: Flame,
};

export const SectionCActionCards: React.FC<SectionCActionCardsProps> = ({
  actionCards,
  adoptedCardIds,
  onToggleAdopt,
  source = "engine",
}) => {
  const [expandedMechanismId, setExpandedMechanismId] = useState<string | null>(null);

  const toggleMechanism = (id: string) => {
    setExpandedMechanismId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="w-full space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <BrainCircuit className="w-4 h-4" /> Section C
            </span>
            <span className="text-slate-500">|</span>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Automated Resident Adaptation Plan
            </h2>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                source === "gemini"
                  ? "bg-purple-950/70 border-purple-500/50 text-purple-300"
                  : "bg-blue-950/70 border-blue-500/50 text-blue-300"
              }`}
            >
              {source === "gemini" ? "Gemini 2.5 Flash Reasoner" : "Science Rules Engine"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Tailored action cards synthesized from your lifestyle pills &amp; diurnal smog curve
          </p>
        </div>

        <div className="text-xs text-cyan-300 flex items-center gap-2">
          <span>Click &quot;Adopt&quot; to update your Community Impact Meter</span>
        </div>
      </div>

      {/* 3 Action Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {actionCards.map((card) => {
          const Icon = CATEGORY_ICONS[card.category] || Shield;
          const isAdopted = adoptedCardIds.has(card.id);
          const isExpanded = expandedMechanismId === card.id;

          return (
            <div
              key={card.id}
              className={`rounded-2xl p-5 glass-panel border transition-all duration-300 flex flex-col justify-between shadow-xl relative overflow-hidden ${
                isAdopted
                  ? "border-emerald-500/60 ring-1 ring-emerald-500/40 bg-gradient-to-b from-emerald-950/20 via-slate-900 to-slate-950"
                  : "border-slate-800 hover:border-slate-700"
              }`}
            >
              {/* Top Accent Strip */}
              <div
                className={`absolute top-0 left-0 right-0 h-1 transition-colors ${
                  isAdopted ? "bg-emerald-400" : "bg-cyan-500/40"
                }`}
              />

              <div className="space-y-4">
                {/* Header: Category, Icon, and Adopt Toggle */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-2.5 rounded-xl ${
                        isAdopted
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                        {card.categoryTitle}
                      </span>
                      <h3 className="text-sm font-bold text-white leading-tight">
                        {card.title}
                      </h3>
                    </div>
                  </div>

                  {/* Toggle Button */}
                  <button
                    type="button"
                    onClick={() => onToggleAdopt(card.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border shrink-0 ${
                      isAdopted
                        ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/30"
                        : "bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border-slate-700"
                    }`}
                  >
                    {isAdopted ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-950" />
                        <span>Adopted</span>
                      </>
                    ) : (
                      <>
                        <Circle className="w-3.5 h-3.5 text-slate-400" />
                        <span>Adopt</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Subtitle & Timing */}
                <div>
                  <p className="text-xs text-slate-400">{card.subtitle}</p>
                  <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-900/90 border border-slate-800 text-[11px] font-medium text-amber-300">
                    <span>⏰ Optimal Window:</span>
                    <span className="text-slate-200">{card.timingWindow}</span>
                  </div>
                </div>

                {/* Action Checklist */}
                <div className="space-y-2 border-t border-slate-800/80 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Step-by-Step Instructions
                  </div>
                  <ul className="space-y-2">
                    {card.actionSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                        <span className="w-4 h-4 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-300 flex items-center justify-center text-[10px] shrink-0 font-bold mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Collapsible Scientific Mechanism */}
                <div className="border-t border-slate-800/80 pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleMechanism(card.id)}
                    className="w-full flex items-center justify-between text-left text-[11px] font-medium text-slate-400 hover:text-cyan-300 transition-colors py-1"
                  >
                    <span className="flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Scientific Mechanism</span>
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-1.5 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-300 leading-relaxed animate-fade-in">
                      {card.scientificMechanism}
                    </div>
                  )}
                </div>
              </div>

              {/* DIRECT IMPACT BADGES (Prompt Requirement) */}
              <div className="mt-5 pt-3.5 border-t border-slate-800 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  <span>Direct Impact Breakdown</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Personal Health Impact Badge */}
                  <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-900/40 flex flex-col justify-between">
                    <div className="text-[10px] font-semibold text-rose-300 uppercase tracking-wider flex items-center gap-1">
                      <Shield className="w-3 h-3 text-rose-400" />
                      <span>Personal Health</span>
                    </div>
                    <div className="text-xs font-bold text-white mt-1 leading-snug">
                      {card.personalHealthImpact}
                    </div>
                  </div>

                  {/* Emission Reduction Badge */}
                  <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-900/40 flex flex-col justify-between">
                    <div className="text-[10px] font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                      <Leaf className="w-3 h-3 text-emerald-400" />
                      <span>Emission Reduction</span>
                    </div>
                    <div className="text-xs font-bold text-white mt-1 leading-snug">
                      {card.emissionReduction}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
