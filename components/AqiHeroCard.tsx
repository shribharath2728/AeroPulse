'use client';

import React from 'react';
import {
  Wind,
  Thermometer,
  Droplets,
  AlertOctagon,
  ShieldAlert,
  ShieldCheck,
  Shield,
  Activity,
  Cpu,
  Sparkles,
} from 'lucide-react';
import { Place, CurrentAirQuality, CurrentWeather, AQI_BANDS, getAqiSeverity, SeverityBand } from '@/lib/advisory';
import { getWeatherCondition } from '@/lib/weatherCodes';

interface AqiHeroCardProps {
  place: Place;
  airQuality: CurrentAirQuality;
  weather: CurrentWeather;
  advisorySource?: 'Groq reasoning' | 'Rule-based fallback';
}

export default function AqiHeroCard({
  place,
  airQuality,
  weather,
  advisorySource = 'Rule-based fallback',
}: AqiHeroCardProps) {
  const aqi = airQuality.aqi;
  const severityKey = getAqiSeverity(aqi);
  const band = AQI_BANDS[severityKey] || AQI_BANDS.moderate;

  // Live Climate Condition (e.g. Sunny, Rain, Cloudy, Fog)
  const climate = getWeatherCondition(weather.weatherCode);

  // Compute gauge percentage (0 to 500 max)
  const clampedAqi = Math.min(Math.max(aqi, 0), 500);
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * (240 / 360);
  const strokeDashoffset = arcLength - (arcLength * (clampedAqi / 500));

  const getSeverityIcon = (sev: SeverityBand) => {
    switch (sev) {
      case 'good':
        return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      case 'moderate':
        return <Shield className="w-5 h-5 text-amber-400" />;
      case 'unhealthy_sensitive':
      case 'unhealthy':
        return <AlertOctagon className="w-5 h-5 text-red-400" />;
      case 'severe':
      case 'hazardous':
      default:
        return <ShieldAlert className="w-5 h-5 text-purple-400" />;
    }
  };

  return (
    <div className="glass-card rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between">
      {/* Background radial glow tinted by severity */}
      <div
        className="absolute -top-16 -right-16 w-64 h-64 rounded-full pointer-events-none opacity-20 blur-3xl"
        style={{ backgroundColor: band.accent }}
      />

      {/* Top Header: Place Name & Reasoning Badge */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-white tracking-tight break-words">
              {place.name}
            </h2>
            {place.isRawPoint && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-amber-700/50">
                Custom Point
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5 break-words">
            {[place.region, place.country].filter(Boolean).join(', ')}
          </p>
        </div>

        {/* Source Badge */}
        <div
          className={`self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border backdrop-blur-md shadow-md shrink-0 transition-all ${
            advisorySource === 'Groq reasoning'
              ? 'bg-gradient-to-r from-purple-950/90 to-indigo-950/90 text-purple-200 border-purple-500/60 shadow-purple-950/50 ring-1 ring-purple-400/30'
              : 'bg-slate-900/80 text-slate-300 border-slate-700'
          }`}
          title={
            advisorySource === 'Groq reasoning'
              ? 'Multi-factor cognitive plan synthesized via Groq API'
              : 'Deterministic physics & environmental safety rule engine'
          }
        >
          {advisorySource === 'Groq reasoning' ? (
            <Sparkles className="w-3.5 h-3.5 text-purple-300 animate-pulse" />
          ) : (
            <Cpu className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span>{advisorySource === 'Groq reasoning' ? '✨ Groq AI Active' : 'Rule-based fallback'}</span>
        </div>
      </div>

      {/* Central Hero Gauge & Weather Summary */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 my-2">
        {/* Radial SVG Gauge */}
        <div
          role="img"
          aria-label={`US AQI ${aqi}, ${band.label}`}
          className="relative flex items-center justify-center shrink-0 w-44 h-44 sm:w-48 sm:h-48"
        >
          <svg className="w-full h-full -rotate-[210deg]" viewBox="0 0 200 200">
            {/* Background Arc */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#1E293B"
              strokeWidth="14"
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeLinecap="round"
            />
            {/* Value Arc */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={band.accent}
              strokeWidth="14"
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
            />
          </svg>

          {/* Central AQI Value Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pt-2">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
              US AQI
            </span>
            <span
              className="font-heading font-extrabold text-5xl sm:text-6xl tracking-tighter tabular-nums leading-none my-0.5 text-white"
              style={{ textShadow: `0 0 25px ${band.accent}50` }}
            >
              {aqi}
            </span>
            <div className="flex items-center gap-1 mt-0.5">
              {getSeverityIcon(severityKey)}
              <span className="text-xs font-bold text-slate-200">
                {band.label}
              </span>
            </div>
          </div>
        </div>

        {/* Severity Description, Live Climate Condition & Secondary Pollutants */}
        <div className="flex-1 text-center sm:text-left min-w-0">
          {/* Status Chip */}
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider mb-2.5 shadow-sm"
            style={{
              backgroundColor: `${band.accent}20`,
              color: band.accent,
              border: `1px solid ${band.accent}40`,
            }}
          >
            <span>Air Status: {band.label}</span>
          </div>

          {/* Climate Condition Banner (Sunny, Rain, Cloud, etc.) */}
          <div className="mb-3 flex items-center justify-center sm:justify-start gap-2.5">
            <span className="text-2xl">{climate.icon}</span>
            <div>
              <span className="text-xs font-bold text-white block">
                Climate: {climate.label}
              </span>
              <span className="text-[11px] text-slate-400">
                {weather.temperature.toFixed(1)}°C (Feels like {weather.apparentTemp.toFixed(1)}°C)
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md break-words">
            {band.description}
          </p>

          {/* Secondary Pollutants */}
          <div className="mt-3.5 flex flex-wrap gap-2 justify-center sm:justify-start">
            <span className="text-[11px] bg-slate-900/80 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg font-mono">
              O₃: <strong className="text-white">{airQuality.ozone.toFixed(0)}</strong> µg/m³
            </span>
            <span className="text-[11px] bg-slate-900/80 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg font-mono">
              NO₂: <strong className="text-white">{airQuality.no2.toFixed(0)}</strong> µg/m³
            </span>
            <span className="text-[11px] bg-slate-900/80 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg font-mono">
              CO: <strong className="text-white">{airQuality.co.toFixed(0)}</strong> µg/m³
            </span>
          </div>
        </div>
      </div>

      {/* Metric Strip (PM2.5, PM10, Temp, Humidity, Wind) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 mt-5 pt-4 border-t border-slate-800/80">
        <div className="bg-slate-900/70 p-3 rounded-2xl border border-slate-800/80 text-center min-w-0">
          <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-center gap-1">
            <Activity className="w-3 h-3 text-red-400 shrink-0" /> PM2.5
          </div>
          <div className="text-base sm:text-lg font-extrabold font-heading tabular-nums text-white mt-0.5 truncate">
            {airQuality.pm25.toFixed(1)}
          </div>
          <div className="text-[10px] text-slate-500">µg/m³</div>
        </div>

        <div className="bg-slate-900/70 p-3 rounded-2xl border border-slate-800/80 text-center min-w-0">
          <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-center gap-1">
            <Activity className="w-3 h-3 text-amber-400 shrink-0" /> PM10
          </div>
          <div className="text-base sm:text-lg font-extrabold font-heading tabular-nums text-white mt-0.5 truncate">
            {airQuality.pm10.toFixed(1)}
          </div>
          <div className="text-[10px] text-slate-500">µg/m³</div>
        </div>

        <div className="bg-slate-900/70 p-3 rounded-2xl border border-slate-800/80 text-center min-w-0">
          <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-center gap-1">
            <Thermometer className="w-3 h-3 text-sky-400 shrink-0" /> Temp
          </div>
          <div className="text-base sm:text-lg font-extrabold font-heading tabular-nums text-white mt-0.5 truncate">
            {weather.temperature.toFixed(1)}°C
          </div>
          <div className="text-[10px] text-slate-500">{climate.shortLabel}</div>
        </div>

        <div className="bg-slate-900/70 p-3 rounded-2xl border border-slate-800/80 text-center min-w-0">
          <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-center gap-1">
            <Droplets className="w-3 h-3 text-blue-400 shrink-0" /> Humidity
          </div>
          <div className="text-base sm:text-lg font-extrabold font-heading tabular-nums text-white mt-0.5 truncate">
            {weather.humidity.toFixed(0)}%
          </div>
          <div className="text-[10px] text-slate-500">relative</div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-slate-900/70 p-3 rounded-2xl border border-slate-800/80 text-center min-w-0">
          <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-center gap-1">
            <Wind className="w-3 h-3 text-teal-400 shrink-0" /> Wind
          </div>
          <div className="text-base sm:text-lg font-extrabold font-heading tabular-nums text-white mt-0.5 truncate">
            {weather.windSpeed.toFixed(1)}
          </div>
          <div className="text-[10px] text-slate-500">km/h</div>
        </div>
      </div>
    </div>
  );
}
