import {
  CurrentWeather,
  CurrentAirQuality,
  HourlyForecastData,
  CleanDaytimeWindow,
  WorstHourData,
  DayOutlook,
  getAqiSeverity,
  SeverityBand,
} from './advisory';
import { PRESET_CITIES, PresetCity, PresetCityWithAqi } from './presets';

export interface LocationDataBundle {
  weather: CurrentWeather;
  airQuality: CurrentAirQuality;
  hourly: HourlyForecastData;
  cleanWindow: CleanDaytimeWindow;
  worstHour: WorstHourData;
  sevenDayOutlook: DayOutlook[];
  timezone: string;
}

/**
 * Fetches Open-Meteo Weather forecast for coordinates.
 */
export async function fetchWeather(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<{ current: CurrentWeather; hourlyTemp: number[]; hourlyWind: number[]; timezone: string }> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&hourly=temperature_2m,wind_speed_10m&daily=temperature_2m_min,wind_speed_10m_max&timezone=auto&forecast_days=7`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Weather fetch failed: ${res.status}`);
  }
  const data = await res.json();

  return {
    current: {
      temperature: data.current?.temperature_2m ?? 18,
      humidity: data.current?.relative_humidity_2m ?? 50,
      apparentTemp: data.current?.apparent_temperature ?? 18,
      windSpeed: data.current?.wind_speed_10m ?? 8,
      weatherCode: data.current?.weather_code ?? 0,
    },
    hourlyTemp: data.hourly?.temperature_2m || [],
    hourlyWind: data.hourly?.wind_speed_10m || [],
    timezone: data.timezone || 'auto',
  };
}

/**
 * Fetches Open-Meteo Air Quality for coordinates.
 */
export async function fetchAirQuality(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<{ current: CurrentAirQuality; hourlyTime: string[]; hourlyPm25: number[]; hourlyAqi: number[] }> {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone&hourly=pm2_5,us_aqi&timezone=auto&forecast_days=7`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Air quality fetch failed: ${res.status}`);
  }
  const data = await res.json();

  return {
    current: {
      aqi: Math.round(data.current?.us_aqi ?? 55),
      pm25: data.current?.pm2_5 ?? 15,
      pm10: data.current?.pm10 ?? 25,
      co: data.current?.carbon_monoxide ?? 250,
      no2: data.current?.nitrogen_dioxide ?? 20,
      ozone: data.current?.ozone ?? 45,
    },
    hourlyTime: data.hourly?.time || [],
    hourlyPm25: data.hourly?.pm2_5 || [],
    hourlyAqi: data.hourly?.us_aqi || [],
  };
}

const locationDataCache = new Map<string, { data: LocationDataBundle; timestamp: number }>();
const LOCATION_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_LOCATION_CACHE_SIZE = 50;

/**
 * Computes complete environmental data bundle for a coordinate pair (with 5-min client TTL cache)
 */
export async function fetchCompleteLocationData(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<LocationDataBundle> {
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
  const cached = locationDataCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < LOCATION_CACHE_TTL_MS) {
    return cached.data;
  }

  const [weatherRes, aqiRes] = await Promise.all([
    fetchWeather(lat, lon, signal),
    fetchAirQuality(lat, lon, signal),
  ]);

  const hourly: HourlyForecastData = {
    time: aqiRes.hourlyTime,
    pm25: aqiRes.hourlyPm25,
    aqi: aqiRes.hourlyAqi,
    temperature: weatherRes.hourlyTemp,
    windSpeed: weatherRes.hourlyWind,
  };

  const cleanWindow = deriveCleanDaytimeWindow(hourly);
  const worstHour = deriveWorstHour(hourly);
  const sevenDayOutlook = derive7DayOutlook(hourly);

  const bundle: LocationDataBundle = {
    weather: weatherRes.current,
    airQuality: aqiRes.current,
    hourly,
    cleanWindow,
    worstHour,
    sevenDayOutlook,
    timezone: weatherRes.timezone,
  };

  if (locationDataCache.size >= MAX_LOCATION_CACHE_SIZE) {
    const oldestKey = locationDataCache.keys().next().value;
    if (oldestKey) locationDataCache.delete(oldestKey);
  }
  locationDataCache.set(cacheKey, { data: bundle, timestamp: Date.now() });

  return bundle;
}

/**
 * Derives the cleanest daytime window (6:00–21:00 local time).
 * Finds the consecutive 3-hour period with lowest average AQI during daytime.
 */
export function deriveCleanDaytimeWindow(hourly: HourlyForecastData): CleanDaytimeWindow {
  const times = hourly.time || [];
  const aqis = hourly.aqi || [];
  const pm25s = hourly.pm25 || [];

  if (times.length === 0) {
    return {
      startHour: 11,
      endHour: 14,
      avgAqi: 50,
      avgPm25: 15,
      timeRangeLabel: '11:00 – 14:00',
    };
  }

  // Look at the first 24 hours
  let bestAvgAqi = Infinity;
  let bestStartHour = 12;
  let bestEndHour = 15;
  let bestPm25 = 20;

  for (let i = 0; i < Math.min(times.length - 2, 24); i++) {
    const date = new Date(times[i]);
    const hour = date.getHours();

    // Check if within daytime window: 6:00 to 21:00
    if (hour >= 6 && hour <= 19) {
      const windowAqis = [aqis[i] || 0, aqis[i + 1] || 0, aqis[i + 2] || 0];
      const avgAqi = windowAqis.reduce((a, b) => a + b, 0) / 3;

      if (avgAqi < bestAvgAqi) {
        bestAvgAqi = avgAqi;
        bestStartHour = hour;
        bestEndHour = hour + 3;
        bestPm25 =
          ((pm25s[i] || 0) + (pm25s[i + 1] || 0) + (pm25s[i + 2] || 0)) / 3;
      }
    }
  }

  const formatHour = (h: number) => `${h.toString().padStart(2, '0')}:00`;

  return {
    startHour: bestStartHour,
    endHour: bestEndHour,
    avgAqi: Math.round(bestAvgAqi === Infinity ? 45 : bestAvgAqi),
    avgPm25: Math.round(bestPm25),
    timeRangeLabel: `${formatHour(bestStartHour)} – ${formatHour(bestEndHour)}`,
  };
}

/**
 * Derives the worst single hour in the next 24 hours.
 */
export function deriveWorstHour(hourly: HourlyForecastData): WorstHourData {
  const times = hourly.time || [];
  const aqis = hourly.aqi || [];
  const pm25s = hourly.pm25 || [];

  let worstAqi = -1;
  let worstIndex = 0;

  for (let i = 0; i < Math.min(times.length, 24); i++) {
    const a = aqis[i] ?? 0;
    if (a > worstAqi) {
      worstAqi = a;
      worstIndex = i;
    }
  }

  const date = times[worstIndex] ? new Date(times[worstIndex]) : new Date();
  const hour = date.getHours();
  const formatHour = `${hour.toString().padStart(2, '0')}:00`;

  return {
    hour,
    timeLabel: formatHour,
    aqi: Math.round(worstAqi < 0 ? 60 : worstAqi),
    pm25: Math.round(pm25s[worstIndex] ?? 20),
  };
}

/**
 * Derives 7-day daily outlook with minimum, maximum, and average AQI,
 * with the best day clearly highlighted.
 */
export function derive7DayOutlook(hourly: HourlyForecastData): DayOutlook[] {
  const times = hourly.time || [];
  const aqis = hourly.aqi || [];
  const pm25s = hourly.pm25 || [];

  // Group by calendar day string
  const daysMap = new Map<
    string,
    { aqis: number[]; pm25s: number[]; dateObj: Date }
  >();

  for (let i = 0; i < times.length; i++) {
    const dStr = times[i];
    const dateObj = new Date(dStr);
    const dayKey = dateObj.toISOString().slice(0, 10);

    if (!daysMap.has(dayKey)) {
      daysMap.set(dayKey, { aqis: [], pm25s: [], dateObj });
    }
    const entry = daysMap.get(dayKey)!;
    if (aqis[i] !== undefined && aqis[i] !== null) entry.aqis.push(aqis[i]);
    if (pm25s[i] !== undefined && pm25s[i] !== null) entry.pm25s.push(pm25s[i]);
  }

  const dayEntries = Array.from(daysMap.entries()).slice(0, 7);

  let bestAvgAqi = Infinity;
  let bestDayIndex = 0;

  const outlook: DayOutlook[] = dayEntries.map(([dateKey, data], index) => {
    const validAqis = data.aqis.length ? data.aqis : [50];
    const count = validAqis.length; // always ≥ 1, so division is safe
    const maxAqi = Math.max(...validAqis);
    const minAqi = Math.min(...validAqis);
    const avgAqi = Math.round(validAqis.reduce((a, b) => a + b, 0) / count);
    const pm25Max = Math.round(data.pm25s.length ? Math.max(...data.pm25s) : 15);

    if (avgAqi < bestAvgAqi) {
      bestAvgAqi = avgAqi;
      bestDayIndex = index;
    }

    const dayName = index === 0 ? 'Today' : data.dateObj.toLocaleDateString('en-US', { weekday: 'short' });

    return {
      date: dateKey,
      dayName,
      maxAqi,
      minAqi,
      avgAqi,
      severity: getAqiSeverity(avgAqi),
      isBestDay: false,
      pm25Max,
    };
  });

  if (outlook[bestDayIndex]) {
    outlook[bestDayIndex].isBestDay = true;
  }

  return outlook;
}

/**
 * Fetches live AQI for all preset cities in ONE single Open-Meteo batch request!
 * Uses comma-separated latitude and longitude lists:
 * `latitude=28.61,31.54,...&longitude=77.20,74.34,...`
 */
export async function fetchPresetCitiesAqi(
  presets: PresetCity[] = PRESET_CITIES,
  signal?: AbortSignal
): Promise<PresetCityWithAqi[]> {
  try {
    const lats = presets.map((p) => p.lat.toFixed(4)).join(',');
    const lons = presets.map((p) => p.lon.toFixed(4)).join(',');

    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5`;

    // Use caller's signal when provided; otherwise apply a 10-second timeout
    const fetchSignal = signal ?? AbortSignal.timeout(10000);
    const res = await fetch(url, { signal: fetchSignal });
    if (!res.ok) {
      throw new Error(`Preset batch fetch failed with status ${res.status}`);
    }

    const data = await res.json();
    const results: Array<{ current?: { us_aqi?: number; pm2_5?: number } }> = Array.isArray(data)
      ? data
      : [data];

    const mapped: PresetCityWithAqi[] = presets.map((preset, index) => {
      const cityData = results[index]?.current;
      const aqi = Math.round(cityData?.us_aqi ?? 50);
      const pm25 = Math.round(cityData?.pm2_5 ?? 15);
      return {
        ...preset,
        aqi,
        pm25,
        severity: getAqiSeverity(aqi),
      };
    });

    // Requirement: "ordered by live AQI (highest first), never with a favoured first item"
    mapped.sort((a, b) => b.aqi - a.aqi);

    return mapped;
  } catch (err) {
    console.warn('Failed to fetch batch preset AQI:', err);
    // Return presets with default moderate fallback
    return presets.map((p) => ({
      ...p,
      aqi: 65,
      pm25: 18,
      severity: 'moderate' as SeverityBand,
    }));
  }
}
