"use client";

import React from "react";
import { Wind, Sparkles, Activity, ShieldCheck, Zap } from "lucide-react";

interface NavbarProps {
  source?: "gemini" | "engine";
  isGenerating?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ source = "engine", isGenerating = false }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 text-white">
            <Wind className="w-5 h-5 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                AeroPulse
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 hidden sm:inline-block">
                Automated Smog Advisory
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Zero-Prompt Atmospheric Decision Engine
            </p>
          </div>
        </div>

        {/* Engine status pills */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="hidden md:inline text-slate-400">Live Feeds:</span>
            <span className="font-medium text-slate-200">Open-Meteo</span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              isGenerating
                ? "bg-cyan-950/70 border-cyan-500/50 text-cyan-300 animate-pulse"
                : source === "gemini"
                ? "bg-purple-950/60 border-purple-500/40 text-purple-300"
                : "bg-blue-950/60 border-blue-500/40 text-blue-300"
            }`}
          >
            {isGenerating ? (
              <>
                <Zap className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span>Synthesizing...</span>
              </>
            ) : source === "gemini" ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Gemini GenAI Active</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>Deterministic Science Engine</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
