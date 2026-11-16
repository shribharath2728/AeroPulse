"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, MapPin, X, Loader2, Sparkles, Navigation } from "lucide-react";
import { CityLocation } from "@/types/aeropulse";
import { PRESET_CITIES } from "@/lib/constants";
import { searchCities } from "@/lib/open-meteo";

interface SearchAndPresetsProps {
  currentLocation: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  isLoading?: boolean;
}

export const SearchAndPresets: React.FC<SearchAndPresetsProps> = ({
  currentLocation,
  onSelectCity,
  isLoading = false,
}) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const found = await searchCities(query);
        setResults(found);
        setIsOpen(true);
      } catch (err) {
        console.error("Geocoding search failed", err);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (city: CityLocation) => {
    onSelectCity(city);
    setQuery("");
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div className="w-full space-y-3">
      {/* Search Input Bar */}
      <div ref={searchContainerRef} className="relative w-full">
        <div className="relative flex items-center">
          <div className="absolute left-3.5 text-slate-400 pointer-events-none">
            {isSearching ? (
              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
            ) : (
              <Search className="w-4 h-4 text-slate-400" />
            )}
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (results.length > 0) setIsOpen(true);
            }}
            placeholder="Search any global city or district (e.g. New Delhi, Lahore, Milan, Warsaw, Beijing)..."
            className="w-full pl-10 pr-24 py-3 rounded-xl bg-slate-900/90 border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/80 shadow-lg shadow-black/40 transition-all"
          />

          <div className="absolute right-3 flex items-center gap-2">
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  setIsOpen(false);
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                title="Clear input"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 border border-slate-700 text-[11px] font-medium text-slate-400">
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span className="truncate max-w-[120px]">{currentLocation.name}</span>
            </div>
          </div>
        </div>

        {/* Autocomplete Dropdown */}
        {isOpen && results.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl bg-[#0d1526] border border-slate-700 shadow-2xl overflow-hidden backdrop-blur-xl animate-fade-in">
            <div className="p-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800 flex items-center justify-between">
              <span>Matching Locations (Open-Meteo Geocoding)</span>
              <span>{results.length} found</span>
            </div>
            <ul className="max-h-60 overflow-y-auto divide-y divide-slate-800/60">
              {results.map((item) => (
                <li key={`${item.id}-${item.latitude}-${item.longitude}`}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-cyan-950/40 hover:text-cyan-200 text-slate-200 text-sm transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-cyan-400/80 group-hover:text-cyan-300" />
                      <div>
                        <span className="font-medium text-white">{item.name}</span>
                        <span className="text-xs text-slate-400 ml-2">
                          {[item.admin1, item.country].filter(Boolean).join(", ")}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Quick-Select Presets Bar */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1 mr-1">
          <Sparkles className="w-3 h-3 text-amber-400" />
          Test Presets:
        </span>
        {PRESET_CITIES.map((city) => {
          const isSelected = city.name === currentLocation.name;
          const isExtreme = ["New Delhi", "Lahore", "Patna"].includes(city.name);
          const isClean = city.name === "Helsinki";

          return (
            <button
              key={city.name}
              type="button"
              onClick={() => onSelectCity(city)}
              disabled={isLoading}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                isSelected
                  ? "bg-cyan-500 text-slate-950 font-semibold shadow-md shadow-cyan-500/30 ring-2 ring-cyan-400"
                  : isExtreme
                  ? "bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40"
                  : isClean
                  ? "bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-300 border border-emerald-800/40"
                  : "bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isExtreme ? "bg-rose-400" : isClean ? "bg-emerald-400" : "bg-cyan-400"
                }`}
              />
              <span>{city.name}</span>
              {isExtreme && (
                <span className="text-[10px] px-1 rounded bg-rose-900/80 text-rose-200">Smog Peak</span>
              )}
              {isClean && (
                <span className="text-[10px] px-1 rounded bg-emerald-900/80 text-emerald-200">Clean</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
