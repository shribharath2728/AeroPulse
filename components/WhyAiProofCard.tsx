'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  ChevronDown,
  Brain,
  FileText,
} from 'lucide-react';
import { Place, AdvisoryPlan, LifestyleProfile, CurrentAirQuality } from '@/lib/advisory';

interface WhyAiProofCardProps {
  place: Place;
  airQuality: CurrentAirQuality;
  currentProfile: LifestyleProfile;
  advisoryPlan: AdvisoryPlan;
  onSimulateProfileChange: (profile: LifestyleProfile) => void;
}

export default function WhyAiProofCard({
  currentProfile,
  advisoryPlan,
  onSimulateProfileChange,
}: WhyAiProofCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Static template generic response for comparison
  const staticTemplate = {
    verdict: 'Air quality is elevated. Sensitive people should reduce prolonged outdoor exertion.',
    advice: 'Drink water, keep windows closed, and use an air purifier if available.',
    impact: 'General health protection.',
  };

  const handleToggleSimulation = (type: 'asthma' | 'budget') => {
    if (type === 'asthma') {
      onSimulateProfileChange({
        household: 'asthma_sensitive',
        homeSetup: 'drafty_older_home',
        commute: ['two_wheeler_walk'],
      });
    } else {
      onSimulateProfileChange({
        household: 'kids_elderly',
        homeSetup: 'budget_no_purifier',
        commute: ['transit_metro'],
      });
    }
  };

  return (
    <div className="glass-card rounded-2xl border border-slate-800/80 overflow-hidden">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-slate-800/40 transition"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-950/40 border border-purple-500/30 text-purple-400">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-bold text-sm sm:text-base text-white">
                Why AI Reasoning? Static Templates vs. Decision Engine
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-900/60 text-purple-300 border border-purple-700/50 hidden sm:inline">
                Inspect Logic
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              See why dynamic multi-factor reasoning outperforms static table lookups
            </p>
          </div>
        </div>

        <ChevronDown
          className={`w-5 h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Collapsible Content */}
      {isOpen && (
        <div className="p-5 pt-0 border-t border-slate-800/80 space-y-5 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
            {/* Box 1: Generic Static Template */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs space-y-2 opacity-80">
              <div className="flex items-center gap-2 font-bold text-slate-400 uppercase tracking-wider">
                <FileText className="w-4 h-4" /> Static lookup table (traditional)
              </div>
              <p className="text-slate-300 italic">
                &ldquo;{staticTemplate.verdict}&rdquo;
              </p>
              <p className="text-slate-400">
                Fails to consider thermal inversion lids, local ventilation windows, commuter exposure modes, or building envelope draftiness.
              </p>
            </div>

            {/* Box 2: AeroPulse Decision Engine */}
            <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-purple-300 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-purple-400" /> AeroPulse Synthesis ({advisoryPlan.source})
              </div>
              <p className="text-white font-medium">
                {advisoryPlan.summary}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-purple-300 font-medium">
                <span>Personalized to: {currentProfile.household.replace('_', ' ')} · {currentProfile.homeSetup.replace('_', ' ')} · {currentProfile.commute.join(', ')}</span>
              </div>
            </div>
          </div>

          {/* Profile Switcher Simulation */}
          <div className="pt-3 border-t border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
              Test Instant Dynamic Response Under Different Household Profiles:
            </span>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleToggleSimulation('asthma')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
                  currentProfile.household === 'asthma_sensitive'
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                Switch to: Asthma-Sensitive & Two-Wheeler Commute
              </button>

              <button
                type="button"
                onClick={() => handleToggleSimulation('budget')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
                  currentProfile.household === 'kids_elderly'
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                Switch to: Kids & Seniors + Budget/No Purifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
