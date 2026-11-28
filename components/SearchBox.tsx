'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, MapPin, Clock, AlertCircle, RefreshCw, Loader2, Navigation } from 'lucide-react';
import { Place } from '@/lib/advisory';
import { Coordinates } from '@/lib/geo';
import {
  SearchResultItem,
  searchOpenMeteoCities,
  getRecommendedZoom,
  getRecentSearches,
  saveRecentSearch,
  clearRecentSearches,
} from '@/lib/search';

interface SearchBoxProps {
  onSelectPlace: (place: Place, zoom?: number) => void;
  mapCenter?: Coordinates;
  isMobileOverlay?: boolean;
  onCloseMobileOverlay?: () => void;
  className?: string;
}

export default function SearchBox({
  onSelectPlace,
  mapCenter,
  isMobileOverlay = false,
  onCloseMobileOverlay,
  className = '',
}: SearchBoxProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [recentSearches, setRecentSearches] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOffline, setIsOffline] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef<number>(0);

  // Load recent searches on mount
  useEffect(() => {
    queueMicrotask(() => {
      setRecentSearches(getRecentSearches());
      if (typeof window !== 'undefined') {
        setIsOffline(!navigator.onLine);
      }
    });

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
    }

    // Global desktop "/" keyboard shortcut to focus search
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search logic
  const executeSearch = useCallback(
    async (searchQuery: string) => {
      const trimmed = searchQuery.trim();
      if (trimmed.length < 2) {
        setResults([]);
        setIsLoading(false);
        setError(null);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const currentRequestId = ++requestIdRef.current;

      setIsLoading(true);
      setError(null);

      try {
        const items = await searchOpenMeteoCities(trimmed, mapCenter, controller.signal);
        if (currentRequestId === requestIdRef.current) {
          setResults(items);
          setIsLoading(false);
          setActiveIndex(-1);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (currentRequestId === requestIdRef.current) {
          setError('Search is unavailable right now. You can still pick a place on the map.');
          setIsLoading(false);
        }
      }
    },
    [mapCenter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        executeSearch(query);
      } else {
        setResults([]);
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, executeSearch]);

  const handleSelect = (item: SearchResultItem) => {
    const selectedPlace: Place = {
      name: item.name,
      region: item.region,
      country: item.country,
      countryCode: item.countryCode,
      lat: item.lat,
      lon: item.lon,
      source: 'search',
    };

    saveRecentSearch(selectedPlace);
    setRecentSearches(getRecentSearches());
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);

    if (onCloseMobileOverlay) {
      onCloseMobileOverlay();
    }

    const zoom = getRecommendedZoom(item);
    onSelectPlace(selectedPlace, zoom);
  };

  const handleSelectRecent = (place: Place) => {
    setQuery('');
    setIsOpen(false);
    if (onCloseMobileOverlay) {
      onCloseMobileOverlay();
    }
    onSelectPlace(place, 11);
  };

  const handleClearRecent = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearRecentSearches();
    setRecentSearches([]);
  };

  // Keyboard navigation for ARIA combobox
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
      if (isMobileOverlay && onCloseMobileOverlay) {
        onCloseMobileOverlay();
      }
      return;
    }

    const itemsCount = query.trim().length >= 2 ? results.length : recentSearches.length;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setActiveIndex((prev) => (prev < itemsCount - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : itemsCount - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (query.trim().length >= 2 && results.length > 0) {
        const target = activeIndex >= 0 ? results[activeIndex] : results[0];
        if (target) handleSelect(target);
      } else if (query.trim().length === 0 && recentSearches.length > 0 && activeIndex >= 0) {
        const target = recentSearches[activeIndex];
        if (target) handleSelectRecent(target);
      }
    }
  };

  // Text highlighting helper
  const renderHighlightedText = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === highlight.toLowerCase() ? (
        <span key={i} className="text-[var(--accent)] font-bold underline decoration-[var(--accent)]">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const showRecent = query.trim().length === 0 && recentSearches.length > 0;
  const showNoResults = query.trim().length >= 2 && !isLoading && !error && results.length === 0;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Search Input Box */}
      <div className="relative flex items-center">
        <label htmlFor="search-city-input" className="sr-only">
          Search for a city or coordinates
        </label>
        <div className="absolute left-3.5 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
        </div>

        <input
          id="search-city-input"
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls="city-search-listbox"
          aria-activedescendant={
            activeIndex >= 0 ? `search-item-${activeIndex}` : undefined
          }
          aria-autocomplete="list"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search city, district, or paste 'lat, lon'..."
          className="w-full pl-10 pr-20 py-2.5 text-base md:text-sm bg-slate-900/90 text-white placeholder-slate-400 rounded-xl border border-slate-700/60 focus:border-[var(--accent-contrast)] focus:ring-2 focus:ring-[var(--accent-contrast)]/30 transition-all duration-200 min-h-[44px]"
          autoComplete="off"
          spellCheck={false}
        />

        {/* Right action icons */}
        <div className="absolute right-3 flex items-center gap-1.5">
          {isLoading && (
            <Loader2 className="w-4 h-4 text-[var(--accent)] animate-spin" aria-label="Searching..." />
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition min-w-[28px] min-h-[28px] flex items-center justify-center"
              aria-label="Clear search input"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {!query && !isMobileOverlay && (
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-800/80 border border-slate-700 rounded shadow-sm">
              /
            </kbd>
          )}

          {isMobileOverlay && onCloseMobileOverlay && (
            <button
              type="button"
              onClick={onCloseMobileOverlay}
              className="px-2.5 py-1 text-xs text-slate-300 bg-slate-800 rounded-lg hover:bg-slate-700 transition min-h-[36px]"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Dropdown List */}
      {isOpen && (
        <div
          id="city-search-listbox"
          role="listbox"
          className="absolute z-50 left-0 right-0 mt-2 bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden max-h-[75vh] md:max-h-[380px] overflow-y-auto divide-y divide-slate-800"
        >
          {/* Offline notice */}
          {isOffline && (
            <div className="p-3 bg-amber-950/40 border-b border-amber-800/50 text-amber-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>You are offline. Search requires an internet connection.</span>
            </div>
          )}

          {/* Network Error State */}
          {error && (
            <div className="p-4 text-center">
              <p className="text-sm text-red-400 mb-2">{error}</p>
              <button
                type="button"
                onClick={() => executeSearch(query)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition"
              >
                <RefreshCw className="w-3 h-3" /> Retry search
              </button>
            </div>
          )}

          {/* Search Results */}
          {query.trim().length >= 2 && results.length > 0 && (
            <div>
              <div className="px-3.5 py-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase bg-slate-950/40">
                Locations ({results.length})
              </div>
              {results.map((item, idx) => {
                const isSelected = activeIndex === idx;
                return (
                  <div
                    key={item.id}
                    id={`search-item-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex items-center justify-between px-3.5 py-3 cursor-pointer transition min-h-[44px] ${
                      isSelected
                        ? 'bg-slate-800/90 text-white'
                        : 'text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0 pr-2">
                      <span className="text-xl shrink-0" aria-hidden="true">
                        {item.flag}
                      </span>
                      <div className="overflow-hidden min-w-0">
                        <div className="text-sm font-semibold truncate text-white">
                          {renderHighlightedText(item.name, query)}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {[item.region, item.country].filter(Boolean).join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-right">
                      {item.population && item.population > 0 && (
                        <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                          pop. {item.population.toLocaleString()}
                        </span>
                      )}
                      <MapPin className="w-4 h-4 text-slate-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* No Results State */}
          {showNoResults && (
            <div className="p-6 text-center text-slate-400">
              <Navigation className="w-8 h-8 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-medium text-slate-300">
                No match for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                Check the spelling, enter a nearby larger city, or paste &apos;lat, lon&apos; coordinates.
              </p>
            </div>
          )}

          {/* Recent Searches */}
          {showRecent && (
            <div>
              <div className="flex items-center justify-between px-3.5 py-2 bg-slate-950/40 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Recent Places
                </span>
                <button
                  type="button"
                  onClick={handleClearRecent}
                  className="text-slate-500 hover:text-slate-300 text-[10px] uppercase font-normal transition"
                >
                  Clear
                </button>
              </div>

              {recentSearches.map((place, idx) => {
                const isSelected = activeIndex === idx;
                return (
                  <div
                    key={`${place.lat}_${place.lon}_${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectRecent(place)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex items-center justify-between px-3.5 py-3 cursor-pointer transition min-h-[44px] ${
                      isSelected
                        ? 'bg-slate-800/90 text-white'
                        : 'text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0 pr-2">
                      <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                      <div className="overflow-hidden min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {place.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {[place.region, place.country].filter(Boolean).join(', ')}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">
                      {place.lat.toFixed(2)}, {place.lon.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Clean, Non-wrapping Footer */}
          <div className="px-3.5 py-2.5 bg-slate-950/90 text-[11px] text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 border-t border-slate-800">
            <span className="font-medium text-slate-300">Open-Meteo Geocoding (Free &amp; Keyless)</span>
            <span className="text-[10px] text-slate-500">↑ ↓ to navigate &middot; Enter to pick</span>
          </div>
        </div>
      )}
    </div>
  );
}
