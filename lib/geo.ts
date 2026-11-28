export interface Coordinates {
  lat: number;
  lon: number;
}

/**
 * Calculates the great-circle distance between two points on the Earth (Haversine formula in km).
 */
export function haversineDistance(
  coord1: Coordinates,
  coord2: Coordinates
): number {
  const R = 6371; // Earth's mean radius in km
  const dLat = toRad(coord2.lat - coord1.lat);
  const dLon = toRad(coord2.lon - coord1.lon);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(coord1.lat)) *
      Math.cos(toRad(coord2.lat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Rounds coordinates to roughly 1 km resolution (2 decimal places ~1.1 km).
 * Used for cache keys and rate-limiting buckets.
 */
export function roundCoords(lat: number, lon: number, decimals: number = 2): Coordinates {
  const factor = Math.pow(10, decimals);
  return {
    lat: Math.round(lat * factor) / factor,
    lon: Math.round(lon * factor) / factor,
  };
}

/**
 * Generates a cache key for coordinates rounded to ~1 km.
 */
export function getCoordCacheKey(lat: number, lon: number): string {
  const rounded = roundCoords(lat, lon, 2);
  return `${rounded.lat.toFixed(2)}_${rounded.lon.toFixed(2)}`;
}

/**
 * Formats coordinates into human-readable cardinal strings (e.g., 28.61° N, 77.21° E)
 */
export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

/**
 * Parses user input for potential "lat, lon" or "lat lon" coordinate patterns.
 * Returns null if the input is not a coordinate pair.
 */
export function parseCoordinateString(query: string): Coordinates | null {
  const trimmed = query.trim();
  // Regex matching formats:
  // "12.97, 77.59"
  // "12.97,77.59"
  // "12.97 77.59"
  // "-33.865, 151.209"
  // "12.97° N, 77.59° E"
  const cleaned = trimmed
    .replace(/[°º]/g, '')
    .replace(/[,\s]+/g, ' ')
    .trim();

  // Try standard decimal numbers with optional sign
  const decimalMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)$/);
  if (decimalMatch) {
    const lat = parseFloat(decimalMatch[1]);
    const lon = parseFloat(decimalMatch[2]);
    if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return { lat, lon };
    }
  }

  // Try with N/S and E/W suffixes
  const cardinalMatch = trimmed.match(
    /^(\d+(?:\.\d+)?)\s*([NSns])[,\s]+(\d+(?:\.\d+)?)\s*([EWew])$/
  );
  if (cardinalMatch) {
    let lat = parseFloat(cardinalMatch[1]);
    const latDir = cardinalMatch[2].toUpperCase();
    let lon = parseFloat(cardinalMatch[3]);
    const lonDir = cardinalMatch[4].toUpperCase();

    if (latDir === 'S') lat = -lat;
    if (lonDir === 'W') lon = -lon;

    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return { lat, lon };
    }
  }

  return null;
}
