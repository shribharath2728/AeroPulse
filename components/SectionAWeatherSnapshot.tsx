"use client";

import React, { useState } from "react";
import {
  Wind,
  Droplets,
  Thermometer,
  ShieldAlert,
  Flame,
  Info,
  Layers,
  SunMedium,
  TrendingUp,
  AlertTriangle,
  Clock,
  Compass,
} from "lucide-react";
import {
  AqiCategoryInfo,
  CityLocation,
  InversionTrapAnalysis,
  LiveAirQualityData,
  LiveWeatherData,
} from "@/types/aeropulse";
import { getAqiCategory } from "@/lib/open-meteo";

interface SectionAWeatherSnapshotProps {
  location: CityLocation;
  weather: LiveWeatherData;
  airQuality: LiveAirQualityData;
  inversion: InversionTrapAnalysis;
}

export const SectionAWeatherSnapshot: React.FC<SectionAWeatherSnapshotProps> = ({
  location,
  weather,
  airQuality,
  inversion,
}) => {
  const [showInversionDetails, setShowInversionDetails] = useState(false);
  const aqiInfo: AqiCategoryInfo = getAqiCategory(airQuality.usAqi);

  // Hourly curve calculations
  const hourlyTimes = airQuality.hourly.time;
  const hourlyPm25 = airQuality.hourly.pm2_5;
  const maxPm25 = Math.max(...(hourlyPm25.length > 0 ? hourlyPm25 : [100]), 100);

  return (
    <section className="w-full space-y-4">
      {/* Primary Atmospheric Hero Card */}
      <div
        className="relative overflow-hidden rounded-3xl p-5 sm:p-7 border transition-all duration-500 shadow-2xl glass-panel"
        style={{
          borderColor: aqiInfo.borderClass ? undefined : "rgba(255,255,255,0.1)",
          boxShadow: `0 20px 40px -15px ${aqiInfo.glowColor}`,
        }}
      >
        {/* Ambient Top Glow */}
        <div
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-40 transition-colors duration-700"
          style={{ background: aqiInfo.glowColor }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Location & Main AQI Stat */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-slate-800/80 text-slate-300 border border-slate-700/60 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                Live Atmospheric Reading
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
                <span>{location.name}</span>
                {location.country && (
                  <span className="text-base sm:text-lg font-normal text-slate-400">
                    ({location.country})
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Sensor coordinates: {location.latitude.toFixed(2)}°N, {location.longitude.toFixed(2)}°E
              </p>
            </div>

            {/* Huge AQI Display */}
            <div className="flex items-baseline gap-4 pt-1">
              <div className="flex flex-col">
                <span className="text-5xl sm:text-6xl font-black tracking-tight text-white font-mono">
                  {airQuality.usAqi}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  US Air Quality Index
                </span>
              </div>

              <div className="space-y-1">
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs sm:text-sm font-bold border ${aqiInfo.badgeBg}`}
                >
                  <span className="w-2 h-2 rounded-full bg-current animate-ping" />
                  <span>{aqiInfo.label}</span>
                </div>
                <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
                  {aqiInfo.healthMessage}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Key Meteorological & Particulate Grid */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {/* PM2.5 */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium uppercase tracking-wider">PM2.5</span>
                <Layers className="w-4 h-4 text-rose-400" />
              </div>
              <div className="mt-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                  {airQuality.pm2_5}{" "}
                  <span className="text-xs font-normal text-slate-400">µg/m³</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  WHO standard: 15 µg/m³ (
                  <span className={airQuality.pm2_5 > 15 ? "text-rose-400 font-semibold" : "text-emerald-400"}>
                    {(airQuality.pm2_5 / 15).toFixed(1)}x limit
                  </span>
                  )
                </div>
              </div>
            </div>

            {/* PM10 */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium uppercase tracking-wider">PM10 (Coarse)</span>
                <Layers className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                  {airQuality.pm10}{" "}
                  <span className="text-xs font-normal text-slate-400">µg/m³</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Road dust & industrial debris
                </div>
              </div>
            </div>

            {/* Wind Speed */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium uppercase tracking-wider">Wind Speed</span>
                <Wind className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="mt-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                  {weather.windSpeed}{" "}
                  <span className="text-xs font-normal text-slate-400">km/h</span>
                </div>
                <div className="text-[11px] mt-0.5 font-medium">
                  {weather.windSpeed < 8 ? (
                    <span className="text-rose-400">Stagnant (Trap Risk)</span>
                  ) : (
                    <span className="text-emerald-400">Dispersive Breeze</span>
                  )}
                </div>
              </div>
            </div>

            {/* Temperature */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium uppercase tracking-wider">Ambient Temp</span>
                <Thermometer className="w-4 h-4 text-blue-400" />
              </div>
              <div className="mt-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                  {weather.temperature}°C
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Feels like {weather.apparentTemperature}°C
                </div>
              </div>
            </div>

            {/* Humidity */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium uppercase tracking-wider">Humidity</span>
                <Droplets className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="mt-2">
                <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                  {weather.relativeHumidity}%
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {weather.relativeHumidity > 70 ? "Moisture aids smog fog" : "Dry air mass"}
                </div>
              </div>
            </div>

            {/* Weather Condition */}
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium uppercase tracking-wider">Sky Condition</span>
                <SunMedium className="w-4 h-4 text-amber-300" />
              </div>
              <div className="mt-2">
                <div className="text-base sm:text-lg font-bold text-white truncate">
                  {weather.weatherDescription}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  WMO Code {weather.weatherCode}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Atmospheric Physics Inversion Trap Banner */}
      <div
        className={`w-full rounded-2xl p-4 sm:p-5 border transition-all ${
          inversion.isTrapped
            ? inversion.severity === "Severe Thermal Inversion"
              ? "bg-gradient-to-r from-purple-950/40 via-rose-950/30 to-slate-900 border-purple-500/40"
              : "bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border-amber-500/40"
            : "bg-slate-900/50 border-slate-800 text-slate-300"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`p-2.5 rounded-xl mt-0.5 ${
                inversion.isTrapped
                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/30 shadow-lg shadow-purple-950/50"
                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
              }`}
            >
              {inversion.isTrapped ? (
                <AlertTriangle className="w-5 h-5 text-purple-400 animate-pulse" />
              ) : (
                <Compass className="w-5 h-5 text-emerald-400" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Meteorological Inversion Trap Analysis
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                    inversion.isTrapped
                      ? "bg-purple-900/50 text-purple-200 border-purple-500/50"
                      : "bg-emerald-900/50 text-emerald-200 border-emerald-500/50"
                  }`}
                >
                  {inversion.severity}
                </span>
                <span className="text-xs text-slate-400">
                  Dispersion: <strong className="text-white">{inversion.dispersionRating}</strong>
                </span>
              </div>

              <h3 className="text-base font-bold text-white">
                {inversion.title}
              </h3>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
                {inversion.explanation}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row md:flex-col items-start md:items-end justify-center gap-2 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-5">
            <div className="text-left md:text-right">
              <div className="text-[11px] font-semibold uppercase text-slate-400 flex items-center gap-1 md:justify-end">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Thermal Dispersion Window</span>
              </div>
              <div className="text-xs sm:text-sm font-semibold text-cyan-300 mt-0.5">
                {inversion.solarDispersionWindow}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInversionDetails(!showInversionDetails)}
              className="text-xs text-slate-400 hover:text-cyan-300 flex items-center gap-1 transition-colors underline underline-offset-4"
            >
              <Info className="w-3 h-3" />
              {showInversionDetails ? "Hide Physics Explanation" : "Why does inversion trap smog?"}
            </button>
          </div>
        </div>

        {/* Expandable Atmospheric Physics Explanation */}
        {showInversionDetails && (
          <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-300 space-y-2 animate-fade-in bg-slate-950/40 p-4 rounded-xl">
            <h4 className="font-semibold text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-400" />
              Atmospheric Boundary Layer Physics (Radiation Inversion)
            </h4>
            <p className="leading-relaxed">
              Under normal daytime conditions, the sun warms the Earth&apos;s surface. As air near the ground heats up, it expands, becomes buoyant, and rises, venting emissions vertically into the upper troposphere.
            </p>
            <p className="leading-relaxed">
              During calm winter nights, rapid longwave radiational cooling leaves the ground surface colder than the layer of air several hundred meters above it. This produces a <strong>temperature inversion</strong> where warmer air acts as an impenetrable lid over cold, dense surface air. Because horizontal wind speed is low (&lt; 8 km/h), horizontal ventilation is virtually zero. Combustion particles from vehicles, biomass burning, and diesel generators cannot escape and accumulate to dangerous concentrations right in our breathing zone.
            </p>
          </div>
        )}
      </div>

      {/* 24-Hour Diurnal PM2.5 Hourly Curve Mini-Visualization */}
      {hourlyPm25.length > 0 && (
        <div className="rounded-2xl glass-panel p-4 sm:p-5 border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                24-Hour Diurnal PM2.5 Curve & Optimal Ventilation Timing
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
              Hourly µg/m³ trajectory
            </span>
          </div>

          <div className="space-y-2">
            {/* Visual Bar Graph */}
            <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-24 pt-4 px-1">
              {hourlyPm25.slice(0, 24).map((val, idx) => {
                const heightPct = Math.min(Math.round((val / (maxPm25 || 1)) * 100), 100);
                const isOptimalWindow = idx >= 12 && idx <= 15;
                const isPeakInversion = idx <= 8 || idx >= 20;

                let barColor = "bg-emerald-500";
                if (val > 150) barColor = "bg-rose-500";
                else if (val > 100) barColor = "bg-amber-500";
                else if (val > 50) barColor = "bg-yellow-500";

                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1 h-full justify-end group relative"
                  >
                    {/* Tooltip on hover */}
                    <div className="absolute -top-8 hidden group-hover:flex px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-white font-mono z-30 whitespace-nowrap shadow-lg">
                      {idx}:00 — {val} µg/m³
                    </div>

                    <div
                      style={{ height: `${Math.max(heightPct, 8)}%` }}
                      className={`w-full rounded-t-sm transition-all duration-300 ${barColor} ${
                        isOptimalWindow
                          ? "ring-1 ring-cyan-300 shadow-sm shadow-cyan-500/50"
                          : isPeakInversion
                          ? "opacity-90"
                          : "opacity-75"
                      }`}
                    />
                    <span className="text-[9px] text-slate-400 font-mono hidden sm:inline">
                      {idx % 4 === 0 ? `${idx}h` : ""}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Legend & Advice */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Peak Inversion (Morning / Night)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" /> Midday Solar Break (1:00–3:30 PM)
                </span>
              </div>
              <span className="text-slate-300 font-medium">
                💡 Tip: Time outdoor workouts and indoor airing during the midday trough.
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
