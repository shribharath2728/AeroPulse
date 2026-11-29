import React from 'react';
import { Navigation, MapPin } from 'lucide-react';

export default function Header({ place, envData, onDetectLocation, isDetecting }) {
  const aqi = envData?.airQuality?.aqi;
  const band = envData?.airQuality?.band;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-orange-200/80 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/aeropulse-sun-cloud.jpg"
            alt="AeroPulse Sun and Cloud emblem"
            className="w-11 h-11 rounded-2xl object-cover border border-orange-200 shadow-sm bg-[#FFFBF5]"
          />
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-none">
              AeroPulse
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Weather, Air Quality &amp; Clean Air Routes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {place && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-orange-50 border border-orange-200 text-sm font-semibold">
              <MapPin className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
              <span className="text-slate-900">{place.name}</span>
              {aqi !== undefined && band && (
                <span
                  className="font-mono tabular-nums px-2.5 py-0.5 rounded-lg text-white font-bold text-xs sm:text-sm"
                  style={{ backgroundColor: band.color }}
                >
                  AQI {aqi}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onDetectLocation}
            disabled={isDetecting}
            aria-label="Detect my real-time location"
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm sm:text-base transition shadow-sm min-h-[46px] disabled:opacity-60 cursor-pointer"
          >
            <Navigation className={`w-4 h-4 ${isDetecting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isDetecting ? 'Detecting...' : 'My Location'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
