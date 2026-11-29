import React, { useState, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { searchLocations } from '../api/client';

export default function SearchCitiesCard({ onSelectPlace }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchHint, setSearchHint] = useState('');

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchHint('');
      return;
    }

    const looksNumeric = /^-?\d/.test(trimmed);
    if (looksNumeric && !/^-?\d+(?:\.\d+)?\s*[,\s]\s*-?\d+(?:\.\d+)?$/.test(trimmed)) {
      setSearchHint('Coordinate format: "lat, lon" (e.g. 28.61, 77.20)');
    } else {
      setSearchHint('');
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const data = await searchLocations(trimmed);
        const list = data.results || [];
        setResults(list);
        if (list.length === 0 && !looksNumeric) {
          setSearchHint('No matching city found. Try a nearby city or "lat, lon".');
        }
      } catch {
        setResults([]);
        setSearchHint('Search temporarily unavailable. Try again.');
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <section aria-label="Search Location" className="card-surface relative z-30 rounded-3xl p-4 sm:p-5 space-y-2 animate-smooth-in">
      <div className="relative">
        <label htmlFor="city-search" className="sr-only">
          Search City or Paste Coordinates
        </label>
        <div className="relative">
          <Search className="w-5 h-5 text-orange-500 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            id="city-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city or paste coordinates (e.g. lat, lon)"
            className="w-full pl-12 pr-12 py-3 rounded-2xl bg-orange-50/70 border border-orange-200 text-base text-slate-900 placeholder-slate-500 min-h-[48px]"
          />
          {isSearching && (
            <Loader2 className="w-5 h-5 text-orange-500 animate-spin absolute right-4 top-1/2 -translate-y-1/2" />
          )}
        </div>
        {searchHint && <p className="text-xs text-orange-700 font-medium mt-1.5">{searchHint}</p>}

        {results.length > 0 && (
          <ul
            role="listbox"
            aria-label="Search suggestions"
            className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-orange-200 rounded-2xl shadow-2xl max-h-64 overflow-y-auto divide-y divide-orange-100"
          >
            {results.map((item, idx) => (
              <li key={`${item.lat}-${item.lon}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPlace(item);
                    setQuery('');
                    setResults([]);
                    setSearchHint('');
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-orange-50 transition flex items-center justify-between gap-2 text-base cursor-pointer"
                >
                  <span className="font-semibold text-slate-900">
                    {item.name}
                    {item.region ? `, ${item.region}` : ''}
                    {item.country ? `, ${item.country}` : ''}
                  </span>
                  <span className="text-xs font-mono text-slate-500 shrink-0">{item.provider}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
