'use client';

import React, { useState } from 'react';
import {
  Clock,
  Sparkles,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import {
  HourlyForecastData,
  CleanDaytimeWindow,
  WorstHourData,
  DayOutlook,
  AQI_BANDS,
  getAqiSeverity,
} from '@/lib/advisory';

interface HourlyPm25ChartProps {
  hourly: HourlyForecastData;
  cleanWindow: CleanDaytimeWindow;
  worstHour: WorstHourData;
  sevenDayOutlook: DayOutlook[];
}

export default function HourlyPm25Chart({
  hourly,
  cleanWindow,
  worstHour,
  sevenDayOutlook,
}: HourlyPm25ChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const times = (hourly.time || []).slice(0, 24);
  const aqis = (hourly.aqi || []).slice(0, 24);
  const pm25s = (hourly.pm25 || []).slice(0, 24);

  const maxVal = Math.max(...aqis, 150);

  // Helper to check if an hour index is in the cleanest window
  const isIndexInCleanWindow = (index: number) => {
    if (!times[index]) return false;
    const hour = new Date(times[index]).getHours();
    return hour >= cleanWindow.startHour && hour < cleanWindow.endHour;
  };

  const isIndexWorstHour = (index: number) => {
    if (!times[index]) return false;
    const hour = new Date(times[index]).getHours();
    return hour === worstHour.hour;
  };

  return (
    <div className="glass-card rounded-2xl p-5 sm:p-6 border border-slate-800/80 space-y-6">
      {/* Header and Summary Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-[var(--accent)]">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-white">
              24-Hour PM2.5 & AQI Curve
            </h3>
            <p className="text-xs text-slate-400">
              Diurnal fluctuation model based on local atmospheric dynamics
            </p>
          </div>
        </div>

        {/* Cleanest vs Worst Hour Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Cleanest: {cleanWindow.timeRangeLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 font-medium">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Peak: {worstHour.timeLabel} (AQI {worstHour.aqi})</span>
          </div>
        </div>
      </div>

      {/* Screen reader text alternative */}
      <div className="sr-only">
        24-hour air quality forecast: cleanest daytime window is between {cleanWindow.timeRangeLabel} with average AQI {cleanWindow.avgAqi}. Peak pollution is projected at {worstHour.timeLabel} with AQI {worstHour.aqi}.
      </div>

      {/* Interactive 24-Hour Bar Chart */}
      <div className="relative pt-6 pb-2">
        {/* Tooltip on hover / tap (clamped inside container) */}
        {hoveredIndex !== null && times[hoveredIndex] && (
          <div
            className={`absolute top-0 z-20 bg-slate-900 border border-slate-700 text-white px-3 py-1.5 rounded-xl text-xs shadow-2xl pointer-events-none whitespace-nowrap transition-all ${
              hoveredIndex <= 2
                ? 'translate-x-0'
                : hoveredIndex >= 21
                ? '-translate-x-full'
                : '-translate-x-1/2'
            }`}
            style={{
              left: `${((hoveredIndex + 0.5) / 24) * 100}%`,
            }}
          >
            <div className="font-bold text-[var(--accent)]">
              {new Date(times[hoveredIndex]).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}
            </div>
            <div className="text-[11px] text-slate-300">
              AQI: {aqis[hoveredIndex]} | PM2.5: {pm25s[hoveredIndex]?.toFixed(1)} µg/m³
            </div>
          </div>
        )}

        {/* Bars Container */}
        <div className="h-36 sm:h-44 flex items-end justify-between gap-1 sm:gap-1.5 px-1 border-b border-slate-800">
          {times.map((timeStr, idx) => {
            const currentAqi = aqis[idx] ?? 50;
            const currentPm = pm25s[idx] ?? 15;
            const sev = getAqiSeverity(currentAqi);
            const band = AQI_BANDS[sev];
            const heightPercent = Math.min(Math.max((currentAqi / maxVal) * 100, 10), 100);

            const isClean = isIndexInCleanWindow(idx);
            const isWorst = isIndexWorstHour(idx);
            const isNow = idx === 0;

            return (
              <div
                key={timeStr}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => setHoveredIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setHoveredIndex(idx);
                  }
                }}
                role="button"
                className="relative flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
                tabIndex={0}
                aria-label={`Time ${new Date(timeStr).getHours()}:00, AQI ${currentAqi}, PM2.5 ${currentPm.toFixed(0)}`}
              >
                {/* Now Marker */}
                {isNow && (
                  <div className="absolute -top-5 text-[9px] font-extrabold uppercase tracking-wider text-sky-400 bg-sky-950/80 px-1 py-0.5 rounded border border-sky-600/40">
                    Now
                  </div>
                )}

                {/* Cleanest Window Top Indicator */}
                {isClean && (
                  <div className="absolute -top-2 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}

                {/* Worst Hour Top Indicator */}
                {isWorst && (
                  <div className="absolute -top-2 w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                )}

                {/* The Bar */}
                <div
                  className={`w-full rounded-t-md transition-all duration-200 ${
                    hoveredIndex === idx
                      ? 'brightness-125 scale-y-105'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{
                    height: `${heightPercent}%`,
                    backgroundColor: isClean ? '#10B981' : isWorst ? '#BE123C' : band.accent,
                    boxShadow: hoveredIndex === idx ? `0 0 12px ${band.accent}` : 'none',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* X-Axis Hour Labels (every 4 hours) */}
        <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-2 px-1">
          {times
            .filter((_, i) => i % 4 === 0 || i === times.length - 1)
            .map((timeStr) => {
              const d = new Date(timeStr);
              return (
                <span key={timeStr}>
                  {d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                </span>
              );
            })}
        </div>
      </div>

      {/* 7-Day AQI Outlook Strip */}
      <div className="pt-4 border-t border-slate-800/80">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <h4 className="font-heading font-semibold text-xs sm:text-sm text-slate-200">
              7-Day Air Quality Outlook
            </h4>
          </div>
          <span className="text-[11px] text-emerald-400 font-medium">
            Best day highlighted
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {sevenDayOutlook.map((day) => {
            const band = AQI_BANDS[day.severity];
            return (
              <div
                key={day.date}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  day.isBestDay
                    ? 'bg-emerald-950/30 border-emerald-500/50 shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-500/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between sm:justify-center gap-1 mb-1">
                  <span className="text-xs font-semibold text-slate-200">
                    {day.dayName}
                  </span>
                  {day.isBestDay && (
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-emerald-500 text-slate-950">
                      Best
                    </span>
                  )}
                </div>

                <div
                  className="font-heading font-extrabold text-lg tabular-nums my-0.5"
                  style={{ color: band.accent }}
                >
                  {day.avgAqi}
                </div>

                <div className="text-[10px] text-slate-400 font-mono">
                  {day.minAqi}–{day.maxAqi} AQI
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
