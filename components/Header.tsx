'use client';

import React from 'react';
import { Wind, Search, Navigation, Layers2 } from 'lucide-react';
import { Place, AQI_BANDS, getAqiSeverity } from '@/lib/advisory';

interface HeaderProps {
  currentPlace: Place | null;
  currentAqi?: number | null;
  onOpenSearch: () => void;
  onUseMyLocation: () => void;
  isLocatingUser?: boolean;
  onToggleCompare?: () => void;
  isCompareActive?: boolean;
}

export default function Header({
  currentPlace,
  currentAqi,
  onOpenSearch,
  onUseMyLocation,
  isLocatingUser = false,
  onToggleCompare,
  isCompareActive = false,
}: HeaderProps) {
  const severity = currentAqi !== null && currentAqi !== undefined ? getAqiSeverity(currentAqi) : null;
  const aqiConfig = severity ? AQI_BANDS[severity] : null;

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo & Live Pulse */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/80 shadow-md">
            <Wind className="w-5 h-5 text-[var(--accent)]" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--accent)] animate-pulse" />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-heading font-extrabold text-lg tracking-tight text-white">
                AeroPulse
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-800 text-[var(--accent)] border border-slate-700 hidden sm:inline-block">
                Decision Engine
              </span>
            </div>
            <p className="text-[10px] text-slate-400 -mt-0.5 hidden sm:block">
              Automated Smog & Community Advisory
            </p>
          </div>
        </div>

        {/* Center: Selected Place Chip (if selected) */}
        {currentPlace && (
          <div className="flex items-center gap-2 min-w-0 max-w-[160px] sm:max-w-xs md:max-w-md bg-slate-900/70 border border-slate-800 px-3 py-1.5 rounded-xl shadow-inner">
            <span className="text-sm truncate font-medium text-slate-200">
              {currentPlace.name}
            </span>
            {currentAqi !== null && currentAqi !== undefined && aqiConfig && (
              <span
                className="shrink-0 text-xs font-heading font-extrabold px-2 py-0.5 rounded-md text-slate-950"
                style={{ backgroundColor: aqiConfig.accent }}
              >
                AQI {currentAqi}
              </span>
            )}
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mobile/Tablet Search Button */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="lg:hidden flex items-center justify-center p-2 rounded-xl bg-slate-900 text-slate-300 border border-slate-700 hover:text-white hover:bg-slate-800 transition min-w-[40px] min-h-[40px]"
            aria-label="Open location search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Use My Location Button */}
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={isLocatingUser}
            aria-label={isLocatingUser ? 'Locating your device' : 'Use my current location'}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-900/90 text-slate-200 hover:text-white hover:bg-slate-800 border border-slate-700/80 transition shadow-sm min-h-[40px] disabled:opacity-50"
            title="Use device location (browser geolocation)"
          >
            <Navigation
              className={`w-3.5 h-3.5 text-[var(--accent)] ${
                isLocatingUser ? 'animate-spin' : ''
              }`}
            />
            <span className="hidden sm:inline">
              {isLocatingUser ? 'Locating...' : 'My Location'}
            </span>
          </button>

          {/* Side-by-side Compare Toggle (Desktop & Tablet) */}
          {onToggleCompare && currentPlace && (
            <button
              type="button"
              onClick={onToggleCompare}
              aria-pressed={isCompareActive}
              className={`hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition shadow-sm min-h-[40px] ${
                isCompareActive
                  ? 'bg-[var(--accent-contrast)] text-slate-950 border-[var(--accent-contrast)]'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-700/80'
              }`}
            >
              <Layers2 className="w-3.5 h-3.5" />
              <span>{isCompareActive ? 'Close Compare' : 'Compare Place'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
