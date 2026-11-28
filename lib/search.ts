import { Coordinates, haversineDistance, parseCoordinateString } from './geo';
import { Place } from './advisory';

export interface SearchResultItem {
  id: number | string;
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lon: number;
  population?: number;
  featureCode?: string;
  flag: string;
  distanceKm?: number;
}

/**
 * Converts 2-letter ISO country code to emoji flag
 */
export function getCountryFlag(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) return '📍';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

const RECENT_SEARCHES_KEY = 'aeropulse_recent_searches_v1';

/**
 * Retrieves the last 5 recent searches safely from localStorage
 */
export function getRecentSearches(): Place[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, 5);
    }
  } catch {
    // Graceful fallback for privacy mode or quota
  }
  return [];
}

/**
 * Saves a chosen place to recent searches (max 5, no duplicates)
 */
export function saveRecentSearch(place: Place): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getRecentSearches();
    const filtered = current.filter(
      (p) =>
        Math.abs(p.lat - place.lat) > 0.05 ||
        Math.abs(p.lon - place.lon) > 0.05
    );
    const updated = [place, ...filtered].slice(0, 5);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore localStorage write failures
  }
}

/**
 * Clears recent searches
 */
export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Queries Open-Meteo forward geocoding API.
 * Free, requires NO API key.
 */
export async function searchOpenMeteoCities(
  query: string,
  mapCenter?: Coordinates,
  signal?: AbortSignal
): Promise<SearchResultItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  // Check if query is a raw coordinate string (e.g., "12.97, 77.59")
  const parsedCoords = parseCoordinateString(trimmed);
  if (parsedCoords) {
    return [
      {
        id: `coord_${parsedCoords.lat}_${parsedCoords.lon}`,
        name: `Coordinates: ${parsedCoords.lat.toFixed(2)}, ${parsedCoords.lon.toFixed(2)}`,
        region: 'Direct Coordinate Input',
        country: 'Custom Point',
        lat: parsedCoords.lat,
        lon: parsedCoords.lon,
        flag: '📌',
      },
    ];
  }

  const encoded = encodeURIComponent(trimmed);
  // Open-Meteo forward geocoding
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encoded}&count=8&language=en&format=json`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Geocoding failed with status ${res.status}`);
  }

  interface OpenMeteoGeoItem {
    id?: number | string;
    name: string;
    admin1?: string;
    admin2?: string;
    country?: string;
    country_code?: string;
    latitude: number;
    longitude: number;
    population?: number;
    feature_code?: string;
  }

  const data = await res.json();
  const rawResults: OpenMeteoGeoItem[] = data.results || [];

  if (!rawResults.length) return [];

  // Map and rank
  const items: SearchResultItem[] = rawResults.map((item) => {
    const distanceKm = mapCenter
      ? haversineDistance(mapCenter, { lat: item.latitude, lon: item.longitude })
      : undefined;

    return {
      id: item.id || `${item.latitude}_${item.longitude}`,
      name: item.name,
      region: item.admin1 || item.admin2 || undefined,
      country: item.country || undefined,
      countryCode: item.country_code ? item.country_code.toUpperCase() : undefined,
      lat: item.latitude,
      lon: item.longitude,
      population: item.population || 0,
      featureCode: item.feature_code || undefined,
      flag: getCountryFlag(item.country_code),
      distanceKm,
    };
  });

  // Ranking: Sort by population descending, then by distance from current map center
  items.sort((a, b) => {
    const popA = a.population || 0;
    const popB = b.population || 0;

    // Significant population difference (> 50,000)
    if (Math.abs(popA - popB) > 50000) {
      return popB - popA;
    }

    // Tie-breaker: distance to current map center
    if (a.distanceKm !== undefined && b.distanceKm !== undefined) {
      return a.distanceKm - b.distanceKm;
    }

    return popB - popA;
  });

  return items.slice(0, 5);
}

/**
 * Determines appropriate zoom level based on feature code or selection type
 */
export function getRecommendedZoom(item: SearchResultItem): number {
  if (item.featureCode?.startsWith('PCL')) {
    // Country
    return 5;
  }
  if (item.featureCode?.startsWith('ADM1')) {
    // State/province/region
    return 8;
  }
  // Standard city or coordinate point
  return 11;
}
