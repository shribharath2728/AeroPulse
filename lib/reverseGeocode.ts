import { haversineDistance, roundCoords } from './geo';

export interface ReverseGeocodeResult {
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lon: number;
  isRawPoint: boolean;
  provider?: 'geoapify' | 'locationiq' | 'nominatim' | 'raw';
}

interface CacheEntry {
  data: ReverseGeocodeResult;
  timestamp: number;
}

// In-memory cache with short TTL (e.g., 2 hours)
const geoCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 2 * 60 * 60 * 1000;

// Per-IP rate limiting and daily budget counter
const ipRequestCounts = new Map<string, { count: number; resetAt: number }>();
let globalDailyRequests = 0;
let dailyBudgetResetAt = Date.now() + 24 * 60 * 60 * 1000;
const MAX_GLOBAL_DAILY_REQUESTS = 2500; // Global daily cap to preserve free tier
const MAX_IP_PER_MINUTE = 30; // Max requests per IP per minute
const MAX_IP_TRACKING_ENTRIES = 5000; // Bound the IP map to prevent unbounded memory growth

function checkRateLimits(clientIp: string): { allowed: boolean; reason?: string } {
  const now = Date.now();

  // Reset global daily counter
  if (now > dailyBudgetResetAt) {
    globalDailyRequests = 0;
    dailyBudgetResetAt = now + 24 * 60 * 60 * 1000;
  }

  if (globalDailyRequests >= MAX_GLOBAL_DAILY_REQUESTS) {
    return { allowed: false, reason: 'Daily global geocoding quota reached.' };
  }

  // Check IP rate limit
  let ipRecord = ipRequestCounts.get(clientIp);
  if (!ipRecord || now > ipRecord.resetAt) {
    // Evict oldest entry when map is at capacity and this is a new IP
    if (!ipRecord && ipRequestCounts.size >= MAX_IP_TRACKING_ENTRIES) {
      const oldestKey = ipRequestCounts.keys().next().value;
      if (oldestKey) ipRequestCounts.delete(oldestKey);
    }
    ipRecord = { count: 0, resetAt: now + 60 * 1000 };
    ipRequestCounts.set(clientIp, ipRecord);
  }

  if (ipRecord.count >= MAX_IP_PER_MINUTE) {
    return { allowed: false, reason: 'Rate limit exceeded. Please wait a moment.' };
  }

  ipRecord.count++;
  globalDailyRequests++;
  return { allowed: true };
}

// Helper to clean cache entries periodically
function cleanExpiredCache() {
  const now = Date.now();
  for (const [key, entry] of geoCache.entries()) {
    if (now - entry.timestamp > CACHE_TTL_MS) {
      geoCache.delete(key);
    }
  }
}

// Nominatim 1 request per second queue
let lastNominatimRequestTime = 0;
async function waitNominatimThrottle(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastNominatimRequestTime;
  if (elapsed < 1100) {
    await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
  }
  lastNominatimRequestTime = Date.now();
}

/**
 * Provider 1: Geoapify Reverse Geocoding
 * First queries with type=city to find designated municipality;
 * if empty or unpopulated, queries general reverse geocoding to resolve
 * towns, villages, suburbs, districts, or natural geographical features.
 */
async function queryGeoapify(
  lat: number,
  lon: number,
  apiKey: string
): Promise<ReverseGeocodeResult | null> {
  try {
    // 1a. Try type=city first
    let url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lon}&type=city&lang=en&format=json&apiKey=${apiKey}`;
    let res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    let data = res.ok ? await res.json() : null;
    let result = data?.results?.[0];

    // 1b. If no designated city returned, query without type=city
    if (!result || !(result.city || result.town || result.village)) {
      url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lon}&lang=en&format=json&apiKey=${apiKey}`;
      res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (res.ok) {
        data = await res.json();
        result = data?.results?.[0];
      }
    }

    if (!result) return null;

    const city =
      result.city ||
      result.town ||
      result.village ||
      result.municipality ||
      result.suburb ||
      result.district ||
      result.state_district ||
      result.county ||
      result.name ||
      result.formatted;

    if (!city) return null;

    return {
      city,
      region: result.state || result.region || result.province || undefined,
      country: result.country || undefined,
      countryCode: result.country_code ? result.country_code.toUpperCase() : undefined,
      lat: result.lat || lat,
      lon: result.lon || lon,
      isRawPoint: false,
      provider: 'geoapify',
    };
  } catch {
    return null;
  }
}

/**
 * Provider 2: LocationIQ Reverse Geocoding
 */
async function queryLocationIq(
  lat: number,
  lon: number,
  apiKey: string
): Promise<ReverseGeocodeResult | null> {
  try {
    const url = `https://us1.locationiq.com/v1/reverse?key=${apiKey}&lat=${lat}&lon=${lon}&format=json&normalizeaddress=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address;
    if (!addr) return null;

    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      addr.suburb ||
      addr.district ||
      addr.county;
    if (!city) return null;

    return {
      city,
      region: addr.state || addr.region || undefined,
      country: addr.country || undefined,
      countryCode: addr.country_code ? addr.country_code.toUpperCase() : undefined,
      lat: data.lat ? parseFloat(data.lat) : lat,
      lon: data.lon ? parseFloat(data.lon) : lon,
      isRawPoint: false,
      provider: 'locationiq',
    };
  } catch {
    return null;
  }
}

/**
 * Provider 3: Nominatim (OpenStreetMap) - Universal Fallback
 * Strictly adheres to OSM usage policy: 1 req/sec, descriptive User-Agent
 */
async function queryNominatim(lat: number, lon: number): Promise<ReverseGeocodeResult | null> {
  try {
    await waitNominatimThrottle();
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en&zoom=12`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'AeroPulse-SmogAdvisory/1.0 (https://aeropulse.app; support@aeropulse.app)',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address;
    if (!addr && !data.name) return null;

    const city =
      addr?.city ||
      addr?.town ||
      addr?.village ||
      addr?.municipality ||
      addr?.suburb ||
      addr?.district ||
      addr?.county ||
      addr?.state_district ||
      data.name;

    if (!city) return null;

    return {
      city,
      region: addr?.state || addr?.region || undefined,
      country: addr?.country || undefined,
      countryCode: addr?.country_code ? addr.country_code.toUpperCase() : undefined,
      lat: data.lat ? parseFloat(data.lat) : lat,
      lon: data.lon ? parseFloat(data.lon) : lon,
      isRawPoint: false,
      provider: 'nominatim',
    };
  } catch {
    return null;
  }
}

/**
 * Executes reverse geocoding via provider chain with fallback and raw-point handling.
 */
export async function reverseGeocodePoint(
  lat: number,
  lon: number,
  clientIp: string = '127.0.0.1'
): Promise<ReverseGeocodeResult> {
  // 1. Check rate limits
  const rateLimit = checkRateLimits(clientIp);
  if (!rateLimit.allowed) {
    // Return raw point gracefully rather than throwing
    return { lat, lon, isRawPoint: true, provider: 'raw' };
  }

  // 2. Check in-memory cache with ~1 km rounded coordinates
  const rounded = roundCoords(lat, lon, 2);
  const cacheKey = `${rounded.lat.toFixed(2)}_${rounded.lon.toFixed(2)}`;
  cleanExpiredCache();

  const cached = geoCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  const geoapifyKey = process.env.GEOAPIFY_API_KEY?.trim();
  const locationIqKey = process.env.LOCATIONIQ_API_KEY?.trim();

  let result: ReverseGeocodeResult | null = null;

  // 3. Primary: Geoapify
  if (geoapifyKey) {
    result = await queryGeoapify(lat, lon, geoapifyKey);
  }

  // 4. Fallback 1: LocationIQ
  if (!result && locationIqKey) {
    result = await queryLocationIq(lat, lon, locationIqKey);
  }

  // 5. Fallback 2: Nominatim (Always available when other providers miss)
  if (!result) {
    result = await queryNominatim(lat, lon);
  }

  // 6. Distance verification:
  // If detected settlement result is > 65 km away (e.g. desert, open wilderness or sea),
  // retain exact clicked coordinates but keep a descriptive name like "Point near <Settlement>".
  if (result && !result.isRawPoint) {
    const distToResult = haversineDistance({ lat, lon }, { lat: result.lat, lon: result.lon });
    if (distToResult > 65) {
      result = {
        city: `Point near ${result.city}`,
        region: result.region,
        country: result.country,
        countryCode: result.countryCode,
        lat,
        lon,
        isRawPoint: true,
        provider: result.provider,
      };
    }
  }

  // 7. Fallback: Raw point with coordinates
  const finalResult: ReverseGeocodeResult = result || {
    city: undefined,
    lat,
    lon,
    isRawPoint: true,
    provider: 'raw',
  };

  // Cache final result
  geoCache.set(cacheKey, { data: finalResult, timestamp: Date.now() });

  return finalResult;
}
