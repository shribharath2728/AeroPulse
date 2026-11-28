'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Layers2,
  Search,
  MapPin,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  Place,
  AQI_BANDS,
  getAqiSeverity,
  CurrentAirQuality,
  CurrentWeather,
} from '@/lib/advisory';
import { PresetCityWithAqi } from '@/lib/presets';
import { searchOpenMeteoCities, SearchResultItem } from '@/lib/search';
import { fetchAirQuality, fetchWeather } from '@/lib/openMeteo';
import { getWeatherCondition } from '@/lib/weatherCodes';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  primaryPlace: Place;
  primaryAqi: CurrentAirQuality;
  primaryWeather: CurrentWeather;
  presetCities: PresetCityWithAqi[];
}

export default function CompareModal({
  isOpen,
  onClose,
  primaryPlace,
  primaryAqi,
  primaryWeather,
  presetCities,
}: CompareModalProps) {
  // Search state for comparing ANY city worldwide
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Active benchmark city data
  const [comparePlace, setComparePlace] = useState<Place | null>(null);
  const [compareAqi, setCompareAqi] = useState<CurrentAirQuality | null>(null);
  const [compareWeather, setCompareWeather] = useState<CurrentWeather | null>(null);
  const [isLoadingCompareData, setIsLoadingCompareData] = useState(false);

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Load weather & air quality for any selected comparison city
  const loadCityForCompare = useCallback(async (targetPlace: Place) => {
    setComparePlace(targetPlace);
    setIsLoadingCompareData(true);
    setSearchQuery('');
    setIsSearchOpen(false);

    try {
      const [aqiRes, weatherRes] = await Promise.all([
        fetchAirQuality(targetPlace.lat, targetPlace.lon),
        fetchWeather(targetPlace.lat, targetPlace.lon),
      ]);

      setCompareAqi(aqiRes.current);
      setCompareWeather(weatherRes.current);
    } catch (err) {
      console.warn('Failed to fetch comparison city data:', err);
    } finally {
      setIsLoadingCompareData(false);
    }
  }, []);

  // Initialize with the first preset that is not the primary place
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    if (!comparePlace) {
      const defaultPreset =
        presetCities.find(
          (c) =>
            Math.abs(c.lat - primaryPlace.lat) > 0.5 ||
            Math.abs(c.lon - primaryPlace.lon) > 0.5
        ) || presetCities[0];

      if (defaultPreset) {
        queueMicrotask(() => {
          loadCityForCompare({
            name: defaultPreset.name,
            region: defaultPreset.region,
            country: defaultPreset.country,
            countryCode: defaultPreset.countryCode,
            lat: defaultPreset.lat,
            lon: defaultPreset.lon,
            source: 'preset',
          });
        });
      }
    }

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, presetCities, primaryPlace, comparePlace, loadCityForCompare, onClose]);

  // Debounced forward geocode search for ANY city on Earth
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      return;
    }

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    searchDebounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setIsSearching(true);

      try {
        const results = await searchOpenMeteoCities(
          searchQuery.trim(),
          undefined,
          controller.signal
        );
        setSearchResults(results);
        setIsSearchOpen(true);
      } catch (err: unknown) {
        if (!(err instanceof Error && err.name === 'AbortError')) {
          console.warn('Search error in compare modal:', err);
        }
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [searchQuery]);

  if (!isOpen) return null;

  // Primary Location Data
  const primarySev = getAqiSeverity(primaryAqi.aqi);
  const primaryBand = AQI_BANDS[primarySev];
  const primaryClimate = getWeatherCondition(primaryWeather.weatherCode);

  // Compare Location Data
  const compareAqiVal = compareAqi?.aqi ?? 60;
  const compareSev = getAqiSeverity(compareAqiVal);
  const compareBand = AQI_BANDS[compareSev];
  const compareClimate = compareWeather
    ? getWeatherCondition(compareWeather.weatherCode)
    : { label: 'Sunny / Clear', icon: '☀️', shortLabel: 'Sunny' };

  const aqiDelta = primaryAqi.aqi - compareAqiVal;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xl animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-4xl glass-card bg-slate-950/90 border border-slate-700/80 rounded-3xl shadow-2xl p-5 sm:p-7 overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 text-[var(--accent)] shadow-md">
              <Layers2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="compare-modal-title" className="font-heading font-extrabold text-lg sm:text-xl text-white tracking-tight">
                Side-by-Side Location Comparison
              </h2>
              <p className="text-xs text-slate-400">
                Compare climate, particulate loading, and atmospheric dispersion for any two places on Earth
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition min-w-[36px] min-h-[36px] flex items-center justify-center"
            aria-label="Close comparison modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search for ANY City on Earth for Comparison */}
        <div className="my-4 space-y-3">
          <div className="relative">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[var(--accent)]" /> Search Any City on Earth to Compare:
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                placeholder="Type any city worldwide (e.g. London, Tokyo, Kumbakonam, New York)..."
                className="w-full pl-9 pr-10 py-2.5 text-xs sm:text-sm bg-slate-900/90 text-white placeholder-slate-400 rounded-xl border border-slate-700/80 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 transition min-h-[44px]"
              />
              <div className="absolute left-3 text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              {isSearching && (
                <div className="absolute right-3">
                  <Loader2 className="w-4 h-4 text-[var(--accent)] animate-spin" />
                </div>
              )}
            </div>

            {/* Dropdown with Worldwide Search Results */}
            {isSearchOpen && searchResults.length > 0 && (
              <div className="absolute z-30 left-0 right-0 mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto divide-y divide-slate-800">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      loadCityForCompare({
                        name: item.name,
                        region: item.region,
                        country: item.country,
                        countryCode: item.countryCode,
                        lat: item.lat,
                        lon: item.lon,
                        source: 'search',
                      });
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-800 transition flex items-center justify-between min-h-[44px]"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="text-base">{item.flag}</span>
                      <div className="truncate">
                        <span className="font-semibold text-white text-xs sm:text-sm">
                          {item.name}
                        </span>
                        <span className="text-xs text-slate-400 ml-1.5">
                          {[item.region, item.country].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    </div>
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Benchmark Preset Chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-semibold text-slate-400 shrink-0">
              Quick Shortcuts:
            </span>
            {presetCities.slice(0, 7).map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() =>
                  loadCityForCompare({
                    name: city.name,
                    region: city.region,
                    country: city.country,
                    countryCode: city.countryCode,
                    lat: city.lat,
                    lon: city.lon,
                    source: 'preset',
                  })
                }
                className={`px-2.5 py-1 rounded-lg border transition text-xs flex items-center gap-1.5 min-h-[32px] ${
                  comparePlace?.name === city.name
                    ? 'bg-slate-700 text-white border-slate-500 font-bold shadow-sm'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                <span>{city.flag}</span>
                <span>{city.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Side-by-Side Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 my-4">
          {/* Card 1: Primary Location */}
          <div className="glass-card rounded-2xl p-5 border border-slate-800/90 relative overflow-hidden flex flex-col justify-between space-y-4">
            <div
              className="absolute -top-12 -right-12 w-36 h-36 rounded-full opacity-15 blur-2xl pointer-events-none"
              style={{ backgroundColor: primaryBand.accent }}
            />

            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 pr-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] block">
                    Current Place (Primary)
                  </span>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl text-white break-words">
                    {primaryPlace.name}
                  </h3>
                  <p className="text-xs text-slate-400 break-words mt-0.5">
                    {[primaryPlace.region, primaryPlace.country].filter(Boolean).join(', ')}
                  </p>
                </div>

                <div
                  className="px-3.5 py-2 rounded-2xl font-heading font-extrabold text-2xl text-slate-950 shrink-0 shadow-lg text-center leading-none"
                  style={{ backgroundColor: primaryBand.accent }}
                >
                  <span className="text-[9px] font-bold block uppercase tracking-wider text-slate-950/70">
                    AQI
                  </span>
                  {primaryAqi.aqi}
                </div>
              </div>

              {/* Climate Banner */}
              <div className="mt-3.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{primaryClimate.icon}</span>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">
                      Climate Condition
                    </span>
                    <span className="font-bold text-white text-xs sm:text-sm">
                      {primaryClimate.label}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-heading font-extrabold text-sm sm:text-base text-white">
                    {primaryWeather.temperature.toFixed(1)}°C
                  </span>
                </div>
              </div>
            </div>

            {/* Environmental Metric Breakdown */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  PM2.5 Concentration
                </span>
                <span className="font-heading font-bold text-white text-sm mt-0.5 block">
                  {primaryAqi.pm25.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">µg/m³</span>
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  Wind Ventilation
                </span>
                <span className="font-heading font-bold text-white text-sm mt-0.5 block">
                  {primaryWeather.windSpeed.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">km/h</span>
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  Relative Humidity
                </span>
                <span className="font-heading font-bold text-white text-sm mt-0.5 block">
                  {primaryWeather.humidity.toFixed(0)}%
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  Health Risk Status
                </span>
                <span className="font-bold text-white text-xs mt-0.5 block truncate">
                  {primaryBand.label}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Benchmark Compare City */}
          <div className="glass-card rounded-2xl p-5 border border-slate-800/90 relative overflow-hidden flex flex-col justify-between space-y-4">
            {isLoadingCompareData ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
                <span className="text-xs">Fetching live atmospheric & climate data...</span>
              </div>
            ) : comparePlace && compareAqi && compareWeather ? (
              <>
                <div
                  className="absolute -top-12 -right-12 w-36 h-36 rounded-full opacity-15 blur-2xl pointer-events-none"
                  style={{ backgroundColor: compareBand.accent }}
                />

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 pr-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Comparison Benchmark
                      </span>
                      <h3 className="font-heading font-extrabold text-xl sm:text-2xl text-white break-words">
                        {comparePlace.name}
                      </h3>
                      <p className="text-xs text-slate-400 break-words mt-0.5">
                        {[comparePlace.region, comparePlace.country].filter(Boolean).join(', ')}
                      </p>
                    </div>

                    <div
                      className="px-3.5 py-2 rounded-2xl font-heading font-extrabold text-2xl text-slate-950 shrink-0 shadow-lg text-center leading-none"
                      style={{ backgroundColor: compareBand.accent }}
                    >
                      <span className="text-[9px] font-bold block uppercase tracking-wider text-slate-950/70">
                        AQI
                      </span>
                      {compareAqi.aqi}
                    </div>
                  </div>

                  {/* Climate Banner */}
                  <div className="mt-3.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{compareClimate.icon}</span>
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold block">
                          Climate Condition
                        </span>
                        <span className="font-bold text-white text-xs sm:text-sm">
                          {compareClimate.label}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-heading font-extrabold text-sm sm:text-base text-white">
                        {compareWeather.temperature.toFixed(1)}°C
                      </span>
                    </div>
                  </div>
                </div>

                {/* Environmental Metric Breakdown */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      PM2.5 Concentration
                    </span>
                    <span className="font-heading font-bold text-white text-sm mt-0.5 block">
                      {compareAqi.pm25.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">µg/m³</span>
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Wind Ventilation
                    </span>
                    <span className="font-heading font-bold text-white text-sm mt-0.5 block">
                      {compareWeather.windSpeed.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">km/h</span>
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Relative Humidity
                    </span>
                    <span className="font-heading font-bold text-white text-sm mt-0.5 block">
                      {compareWeather.humidity.toFixed(0)}%
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Health Risk Status
                    </span>
                    <span className="font-bold text-white text-xs mt-0.5 block truncate">
                      {compareBand.label}
                    </span>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Delta Comparison Summary Banner */}
        {comparePlace && compareAqi && !isLoadingCompareData && (
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <div className="text-slate-300">
                {aqiDelta > 0 ? (
                  <span>
                    <strong className="text-rose-400">{primaryPlace.name}</strong> has a higher particulate burden (+{aqiDelta} AQI) compared to <strong className="text-white">{comparePlace.name}</strong>.
                  </span>
                ) : aqiDelta < 0 ? (
                  <span>
                    <strong className="text-emerald-400">{primaryPlace.name}</strong> enjoys cleaner air ({Math.abs(aqiDelta)} AQI points lower) than <strong className="text-white">{comparePlace.name}</strong>.
                  </span>
                ) : (
                  <span>
                    Both locations currently experience identical AQI levels ({primaryAqi.aqi}).
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-semibold transition shrink-0 min-h-[38px]"
            >
              Close Comparison
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
