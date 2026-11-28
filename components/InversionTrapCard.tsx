'use client';

import React from 'react';
import { Layers, AlertTriangle, Wind, Thermometer, ShieldAlert } from 'lucide-react';
import { checkInversionTrap } from '@/lib/advisory';

interface InversionTrapCardProps {
  temperature: number;
  windSpeed: number;
}

export default function InversionTrapCard({
  temperature,
  windSpeed,
}: InversionTrapCardProps) {
  const status = checkInversionTrap(temperature, windSpeed);
  const tempMet = temperature < 12;
  const windMet = windSpeed < 8;

  return (
    <div
      className={`glass-card rounded-3xl p-5 sm:p-6 border transition-all duration-300 relative overflow-hidden ${
        status.isActive
          ? 'border-amber-500/50 bg-gradient-to-br from-amber-950/25 via-slate-900/80 to-slate-950/90 shadow-amber-950/30'
          : 'border-slate-800/80 bg-slate-900/60'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-2xl border ${
              status.isActive
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-heading font-extrabold text-base sm:text-lg text-white">
                Thermal Inversion Trap
              </h3>
              <span
                className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                  status.isActive
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {status.isActive ? 'Active Trap' : 'Ventilated'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Atmospheric boundary layer mechanics (universal physics rule)
            </p>
          </div>
        </div>

        {status.isActive && (
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/60 border border-amber-600/50 text-amber-300 text-xs font-bold shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>High Stagnation Risk</span>
          </div>
        )}
      </div>

      {/* Threshold Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
        <div
          className={`p-3 rounded-2xl border text-xs flex items-center justify-between ${
            tempMet
              ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
              : 'bg-slate-900/60 border-slate-800 text-slate-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Temp Condition (&lt; 12°C)</span>
          </div>
          <span className="font-mono font-bold text-white text-xs">
            {temperature.toFixed(1)}°C {tempMet ? '✓ (Cold)' : '✗ (Warm)'}
          </span>
        </div>

        <div
          className={`p-3 rounded-2xl border text-xs flex items-center justify-between ${
            windMet
              ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
              : 'bg-slate-900/60 border-slate-800 text-slate-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-teal-400 shrink-0" />
            <span>Wind Condition (&lt; 8 km/h)</span>
          </div>
          <span className="font-mono font-bold text-white text-xs">
            {windSpeed.toFixed(1)} km/h {windMet ? '✓ (Calm)' : '✗ (Breezy)'}
          </span>
        </div>
      </div>

      {/* Scientific Explanation in Plain Language */}
      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
        {status.explanation}
      </p>

      {status.isActive && (
        <div className="mt-3.5 p-3 bg-amber-950/40 border border-amber-700/50 rounded-2xl text-xs text-amber-200 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            <strong>Impact on ground-level exposure:</strong> In stagnant cold weather, vehicle exhaust and heating emissions do not rise or dissipate. Avoid heavy morning physical exertion near roads.
          </span>
        </div>
      )}
    </div>
  );
}
