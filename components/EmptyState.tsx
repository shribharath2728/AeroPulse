'use client';

import React from 'react';
import { Navigation, Sparkles, Globe2 } from 'lucide-react';
import { PresetCityWithAqi } from '@/lib/presets';
import { AQI_BANDS } from '@/lib/advisory';

interface EmptyStateProps {
  onUseMyLocation: () => void;
  isLocatingUser?: boolean;
  presetCities: PresetCityWithAqi[];
  onSelectPreset: (preset: PresetCityWithAqi) => void;
}

export default function EmptyState({
  onUseMyLocation,
  isLocatingUser = false,
  presetCities,
  onSelectPreset,
}: EmptyStateProps) {
  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8 border border-slate-800/80 text-center space-y-6">
      <div className="max-w-md mx-auto space-y-3">
        <div className="inline-flex p-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-[var(--accent)] shadow-inner">
          <Globe2 className="w-8 h-8 animate-pulse" />
        </div>

        <h2 className="font-heading font-extrabold text-2xl text-white tracking-tight">
          Pick Any Place on Earth
        </h2>

        <p className="text-sm text-slate-300 leading-relaxed">
          Search for a city, paste coordinates, or click anywhere on the satellite map to synthesize an automated winter smog & environmental health advisory.
        </p>

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={isLocatingUser}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-[var(--accent)] text-slate-950 hover:brightness-110 transition shadow-lg min-h-[44px] disabled:opacity-50"
          >
            <Navigation className={`w-4 h-4 ${isLocatingUser ? 'animate-spin' : ''}`} />
            <span>{isLocatingUser ? 'Detecting Location...' : 'Use My Current Location'}</span>
          </button>
        </div>
      </div>

      {/* Example Presets Section */}
      <div className="pt-6 border-t border-slate-800/80 max-w-2xl mx-auto">
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Or explore live smog conditions in these test cities:</span>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {presetCities.slice(0, 8).map((city) => {
            const config = AQI_BANDS[city.severity] || AQI_BANDS.moderate;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => onSelectPreset(city)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-800 hover:border-slate-700 transition shadow-sm text-xs min-h-[38px]"
              >
                <span>{city.flag}</span>
                <span className="font-medium text-white">{city.name}</span>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-slate-950"
                  style={{ backgroundColor: config.accent }}
                >
                  {city.aqi}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
