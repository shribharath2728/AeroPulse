import { useState, useEffect } from 'react';
import { searchLocations } from '../api/client';

/**
 * Shared debounced location search hook for city names and "lat, lon" coordinates.
 */
export function useLocationSearch(query, skipTerm = '') {
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hint, setHint] = useState('');

  useEffect(() => {
    const trimmed = (query || '').trim();
    if (trimmed.length < 2 || (skipTerm && trimmed === skipTerm)) {
      setResults([]);
      setHint('');
      return;
    }

    const looksNumeric = /^-?\d/.test(trimmed);
    if (looksNumeric && !/^-?\d+(?:\.\d+)?\s*[,\s]\s*-?\d+(?:\.\d+)?$/.test(trimmed)) {
      setHint('Coordinate format: "lat, lon" (e.g. 28.61, 77.20)');
    } else {
      setHint('');
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const data = await searchLocations(trimmed);
        const list = data.results || [];
        setResults(list);
        if (list.length === 0 && !looksNumeric) {
          setHint('No matching city found. Try a nearby city or "lat, lon".');
        }
      } catch {
        setResults([]);
        setHint('Search temporarily unavailable. Try again.');
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, skipTerm]);

  return { results, setResults, isSearching, hint, setHint };
}
