import { NextRequest, NextResponse } from 'next/server';
import {
  Place,
  CurrentWeather,
  CurrentAirQuality,
  LifestyleProfile,
  CleanDaytimeWindow,
  WorstHourData,
  AdvisoryPlan,
  generateDeterministicPlan,
  mergeSafeGuardrail,
  getSeasonalContext,
  checkInversionTrap,
} from '../../../lib/advisory';
import { getCoordCacheKey } from '../../../lib/geo';
import { getWeatherCondition } from '../../../lib/weatherCodes';


// In-memory bounded cache: key = `${coordCacheKey}_${dateHour}_${profileHash}`
interface CacheEntry {
  data: AdvisoryPlan;
  timestamp: number;
}
const advisoryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_CACHE_ENTRIES = 500;

function setBoundedCache(key: string, data: AdvisoryPlan): void {
  if (advisoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = advisoryCache.keys().next().value;
    if (oldestKey) advisoryCache.delete(oldestKey);
  }
  advisoryCache.set(key, { data, timestamp: Date.now() });
}

// Per-IP sliding-window rate limiter (30 requests / minute, bounded map)
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const MAX_RATE_LIMIT_IPS = 1000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    rateLimitMap.set(ip, timestamps);
    return true;
  }
  if (rateLimitMap.size >= MAX_RATE_LIMIT_IPS && !rateLimitMap.has(ip)) {
    const oldestIp = rateLimitMap.keys().next().value;
    if (oldestIp) rateLimitMap.delete(oldestIp);
  }
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  return false;
}

function sanitizeText(value: unknown, maxLen = 100): string {
  if (typeof value !== 'string') return '';
  // Strip control characters, null bytes, and common injection sequences
  return value
    .replace(/[\r\n\t\x00-\x1F\x7F]/g, ' ')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Validates that a value is a finite number within [min, max].
 * Returns the defaultValue when the check fails, preventing NaN from reaching the AI prompt.
 */
function safeNumber(value: unknown, defaultValue: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return defaultValue;
  return n;
}

const VALID_HOUSEHOLDS = new Set(['general_adult', 'kids_elderly', 'asthma_sensitive']);
const VALID_HOME_SETUPS = new Set(['budget_no_purifier', 'apartment_ac_hepa', 'drafty_older_home']);
const VALID_COMMUTES = new Set(['two_wheeler_walk', 'car', 'transit_metro', 'work_from_home']);

export async function POST(req: NextRequest) {
  let baselinePlan: AdvisoryPlan | null = null;

  try {
    const forwarded = req.headers.get('x-forwarded-for');
    const clientIp = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';
    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { error: 'Too many advisory requests. Please wait a moment.' },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }

    // Guard against prototype-pollution: ensure body is a plain object, not an array or primitive
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
    }

    const {
      place,
      weather,
      airQuality,
      profile,
      cleanWindow,
      worstHour,
    } = body as {
      place: Place;
      weather: CurrentWeather;
      airQuality: CurrentAirQuality;
      profile: LifestyleProfile;
      cleanWindow?: CleanDaytimeWindow;
      worstHour?: WorstHourData;
    };

    if (!place || !weather || !airQuality || !profile) {
      return NextResponse.json(
        { error: 'Missing required parameters (place, weather, airQuality, profile).' },
        { status: 400 }
      );
    }

    if (
      typeof place.lat !== 'number' ||
      typeof place.lon !== 'number' ||
      !Number.isFinite(place.lat) ||
      !Number.isFinite(place.lon) ||
      place.lat < -90 ||
      place.lat > 90 ||
      place.lon < -180 ||
      place.lon > 180
    ) {
      return NextResponse.json(
        { error: 'Invalid place coordinates.' },
        { status: 400 }
      );
    }

    if (
      !VALID_HOUSEHOLDS.has(profile.household) ||
      !VALID_HOME_SETUPS.has(profile.homeSetup) ||
      !Array.isArray(profile.commute) ||
      profile.commute.some((c) => !VALID_COMMUTES.has(c))
    ) {
      return NextResponse.json(
        { error: 'Invalid lifestyle profile parameters.' },
        { status: 400 }
      );
    }

    const safePlace: Place = {
      ...place,
      name: sanitizeText(place.name, 100) || 'Selected Location',
      region: sanitizeText(place.region, 80) || undefined,
      country: sanitizeText(place.country, 80) || undefined,
    };

    // Always compute the deterministic baseline first (used for fallback & guardrail)
    baselinePlan = generateDeterministicPlan(
      safePlace,
      airQuality,
      weather,
      profile,
      cleanWindow,
      worstHour
    );

    // Cache key: rounded coords (~1km) + current hour (UTC) + profile string
    const currentHourStr = new Date().toISOString().slice(0, 13);
    const profileKey = `${profile.household}_${profile.homeSetup}_${[...(profile.commute || [])].sort().join('-')}`;
    const cacheKey = `${getCoordCacheKey(safePlace.lat, safePlace.lon)}_${currentHourStr}_${profileKey}`;

    const cached = advisoryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return NextResponse.json(cached.data, { headers: { 'X-Cache': 'HIT' } });
    }

    const apiKey = process.env.GROQ_API_KEY?.trim();
    const configuredModel = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b';
    const candidateModels = [
      configuredModel,
      'openai/gpt-oss-20b',
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
    ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

    // If API key is missing, return baseline without poisoning cache
    if (!apiKey) {
      console.warn('GROQ_API_KEY is not configured. Returning rule-based fallback without caching.');
      return NextResponse.json(baselinePlan);
    }

    // Build Location-Agnostic Context, Season, Climate & Inversion
    const seasonal = getSeasonalContext(safePlace.lat, new Date(), weather.temperature);
    const inversion = checkInversionTrap(weather.temperature, weather.windSpeed);
    const climate = getWeatherCondition(weather.weatherCode);

    // Safe extraction with range-validated numeric atmospheric properties.
    // Defaults prevent NaN from propagating into the AI prompt or toFixed() calls.
    const weatherRecord = weather as unknown as Record<string, unknown>;
    const aqiRecord = airQuality as unknown as Record<string, unknown>;
    const temp = safeNumber(weather.temperature, 20, -90, 60);
    const apparentTemp = safeNumber(
      weather.apparentTemp ?? weatherRecord.apparentTemperature,
      temp,
      -90,
      60
    );
    const wind = safeNumber(weather.windSpeed, 5, 0, 300);
    const hum = safeNumber(weather.humidity, 50, 0, 100);
    const aqi = safeNumber(airQuality.aqi, 50, 0, 500);
    const pm25 = safeNumber(airQuality.pm25, 15, 0, 1000);
    const pm10 = safeNumber(airQuality.pm10, 25, 0, 1000);
    const o3 = safeNumber(airQuality.ozone ?? aqiRecord.o3, 30, 0, 500);
    const no2 = safeNumber(airQuality.no2, 15, 0, 500);
    const co = safeNumber(airQuality.co, 400, 0, 100000);

    const prompt = `You are AeroPulse, an automated environmental health, climate suitability, and winter smog advisory engine.
Generate an actionable, strictly structured air quality and climate advisory plan tailored to the user profile and current conditions.

LOCATION & ATMOSPHERIC DATA:
- Location: ${safePlace.name}${safePlace.region ? `, ${safePlace.region}` : ''}${safePlace.country ? `, ${safePlace.country}` : ''}
- Coordinates: Latitude ${safePlace.lat.toFixed(4)}, Longitude ${safePlace.lon.toFixed(4)}
- Hemisphere & Season: ${seasonal.hemisphere}, ${seasonal.season}
- Climate / Weather Condition: ${climate.label} (${climate.shortLabel})
- Ambient Temperature: ${temp.toFixed(1)}°C (Apparent: ${apparentTemp.toFixed(1)}°C)
- Relative Humidity: ${hum.toFixed(0)}%
- Surface Wind Speed: ${wind.toFixed(1)} km/h
- Thermal Inversion Status: ${inversion.isActive ? 'ACTIVE INVERSION (cold stagnant air trapped under warm lid)' : 'NO INVERSION (sufficient convective mixing)'}
- US AQI: ${aqi}
- PM2.5: ${pm25.toFixed(1)} µg/m³
- PM10: ${pm10.toFixed(1)} µg/m³
- Ozone: ${o3.toFixed(1)} µg/m³
- Nitrogen Dioxide: ${no2.toFixed(1)} µg/m³
- Carbon Monoxide: ${co.toFixed(1)} µg/m³
${cleanWindow ? `- Cleanest Daytime Window (6:00-21:00): ${cleanWindow.timeRangeLabel} (avg AQI: ${(cleanWindow.avgAqi ?? 50).toFixed(0)})` : ''}
${worstHour ? `- Worst Projected Hour: ${worstHour.timeLabel} (AQI: ${(worstHour.aqi ?? 50).toFixed(0)})` : ''}

USER LIFESTYLE PROFILE:
- Household: ${profile.household}
- Home Setup: ${profile.homeSetup}
- Commute Mode: ${profile.commute.join(', ')}

CORE TASK — DEMOGRAPHIC CLIMATE SUITABILITY DETECTION:
Evaluate whether the current climate (${climate.label}, ${weather.temperature}°C, ${weather.windSpeed} km/h wind, AQI ${airQuality.aqi}, PM2.5 ${airQuality.pm25} µg/m³, ${inversion.isActive ? 'Active Inversion Trap' : 'Normal dispersion'}) is SUITABLE ("advisable"), requires CAUTION ("caution"), or is UNSUITABLE ("not_advisable") for each of the 4 demographic cohorts:

1. "general" (General Public): Assess outdoor suitability for daily routines, walking, and running errands in this climate.
2. "vulnerable" (Children & Seniors): Assess respiratory tract safety, hyper-reactivity to cold stagnant smog or humid air, and need for indoor shelter.
3. "tourists" (Tourists & Sightseers): Assess monument viewing, scenic visibility index, hop-on transit vs outdoor walking, and indoor museum alternatives.
4. "workers" (Outdoor Workers & Athletes): Assess heavy physical exertion, elevated minute-ventilation (L/min inhaled under exertion), particulate deep-lung deposition during high-rate breathing, and shift adjustments.

HARD CONSTRAINTS:
1. Location-Tailored Reasoning: Ground every verdict and all 3 adaptation actions in ${safePlace.name}'s exact real-time metrics (AQI ${aqi}, PM2.5 ${pm25.toFixed(1)} µg/m³, O₃ ${o3.toFixed(0)} µg/m³, NO₂ ${no2.toFixed(0)} µg/m³, ${temp.toFixed(1)}°C, ${wind.toFixed(1)} km/h wind, ${climate.label}, ${seasonal.hemisphere} ${seasonal.season}, ${inversion.isActive ? 'Active Inversion Trap' : 'Normal dispersion'}). Mention ${safePlace.name} and its specific conditions in the action titles/bodies so guidance is uniquely tailored to this place and never generic.
2. Output JSON ONLY matching the required schema.
3. Verdict status MUST be one of: "advisable", "caution", "not_advisable".
4. For verdicts, provide a concrete one-line action and a rationale citing exact numbers (e.g. AQI, PM2.5, temperature, weather).
5. For the 3 adaptation actions:
   - "routine": Low-Emission Daily Routine built around ${safePlace.name}'s hourly curve${cleanWindow ? ` (cleanest window ${cleanWindow.timeRangeLabel})` : ''}${worstHour ? ` (peak ${worstHour.timeLabel})` : ''} and their commute (${profile.commute.join(', ')}).
   - "indoor": Indoor Air Quality Hack matched to their home setup (${profile.homeSetup}) and local ${hum.toFixed(0)}% humidity / ${temp.toFixed(1)}°C ambient air.
   - "seasonal": Sustainable Seasonal Alternative for heating/cooling/cooking/waste, strictly aligned with ${seasonal.hemisphere} ${seasonal.season} and ${safePlace.name}'s temperature (${temp.toFixed(1)}°C). Never give winter advice if it is warm/summer!
6. Numeric values: healthImpactPercent must be integer between 5 and 90. emissionCo2Kg must be number between 0.0 and 6.0.

JSON SCHEMA REQUIREMENT:
{
  "summary": "1-2 sentence overall advisory summary",
  "verdicts": [
    {
      "group": "general",
      "groupLabel": "General Public",
      "status": "advisable" | "caution" | "not_advisable",
      "actionLine": "string",
      "rationale": "string citing exact AQI/PM2.5 numbers"
    },
    {
      "group": "vulnerable",
      "groupLabel": "Children & Seniors",
      "status": "advisable" | "caution" | "not_advisable",
      "actionLine": "string",
      "rationale": "string citing exact AQI/PM2.5 numbers"
    },
    {
      "group": "tourists",
      "groupLabel": "Tourists & Sightseers",
      "status": "advisable" | "caution" | "not_advisable",
      "actionLine": "string",
      "rationale": "string citing exact AQI/PM2.5 numbers"
    },
    {
      "group": "workers",
      "groupLabel": "Outdoor Workers & Athletes",
      "status": "advisable" | "caution" | "not_advisable",
      "actionLine": "string",
      "rationale": "string citing exact AQI/PM2.5 numbers"
    }
  ],
  "routine": {
    "title": "string",
    "body": "string",
    "personalHealthImpact": "Cuts personal PM2.5 inhalation by ~XX% today",
    "healthImpactPercent": number,
    "emissionReduction": "Prevents ~X.X kg CO₂ & ...",
    "emissionCo2Kg": number,
    "estimationMethod": "string explaining how calculation is derived"
  },
  "indoor": {
    "title": "string",
    "body": "string",
    "personalHealthImpact": "string",
    "healthImpactPercent": number,
    "emissionReduction": "string",
    "emissionCo2Kg": number,
    "estimationMethod": "string"
  },
  "seasonal": {
    "title": "string",
    "body": "string",
    "personalHealthImpact": "string",
    "healthImpactPercent": number,
    "emissionReduction": "string",
    "emissionCo2Kg": number,
    "estimationMethod": "string"
  }
}`;

    // Groq OpenAI-compatible Chat Completions execution with JSON completeness check
    interface RawAiPayload extends Partial<AdvisoryPlan> {
      actions?: {
        routine?: AdvisoryPlan['routine'];
        indoor?: AdvisoryPlan['indoor'];
        seasonal?: AdvisoryPlan['seasonal'];
      };
    }

    let parsedJson: RawAiPayload | null = null;
    let selectedModel = '';

    for (const model of candidateModels) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content:
                  'You are AeroPulse, an automated environmental health and climate advisory engine. Respond with complete, valid JSON only.',
              },
              {
                role: 'user',
                content: prompt,
              },
            ],
            temperature: 0.4,
            max_tokens: 4096,
            response_format: { type: 'json_object' },
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (res.status === 429) {
          console.warn(`[Groq Rate Limit] 429 on ${model}. Trying next candidate.`);
          continue;
        }

        if (!res.ok) {
          console.warn(`Groq model ${model} returned status ${res.status}. Falling over to next candidate.`);
          continue;
        }

        const groqData = await res.json();
        const rawText = groqData.choices?.[0]?.message?.content || '';
        if (!rawText) {
          console.warn(`Empty response from Groq model ${model}. Falling over.`);
          continue;
        }

        let candidateJson: RawAiPayload;
        try {
          candidateJson = JSON.parse(rawText) as RawAiPayload;
        } catch {
          const cleaned = rawText.replace(/```json/gi, '').replace(/```/gi, '').trim();
          candidateJson = JSON.parse(cleaned) as RawAiPayload;
        }

        const r = candidateJson.actions?.routine || candidateJson.routine;
        const ind = candidateJson.actions?.indoor || candidateJson.indoor;
        const sea = candidateJson.actions?.seasonal || candidateJson.seasonal;

        if (!r?.body || !ind?.body || !sea?.body || !Array.isArray(candidateJson.verdicts)) {
          console.warn(`Incomplete JSON from Groq model ${model} (missing action bodies or verdicts). Falling over.`);
          continue;
        }

        parsedJson = candidateJson;
        selectedModel = model;
        break;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(`Groq attempt with model ${model} failed/timed out:`, message);
      }
    }

    if (!parsedJson || !selectedModel) {
      console.warn('All candidate Groq models failed or returned incomplete JSON. Returning uncached fallback.');
      return NextResponse.json(baselinePlan);
    }

    // Normalize action locations (root or actions object)
    const normalizedAiPlan: Partial<AdvisoryPlan> = {
      ...parsedJson,
      routine: parsedJson.actions?.routine || parsedJson.routine,
      indoor: parsedJson.actions?.indoor || parsedJson.indoor,
      seasonal: parsedJson.actions?.seasonal || parsedJson.seasonal,
      source: 'Groq reasoning',
    };

    // Apply Safety Guardrail (verdict strictness & impact clamping)
    const safePlan = mergeSafeGuardrail(normalizedAiPlan, baselinePlan);
    safePlan.source = 'Groq reasoning';

    // Cache only genuine Groq AI responses (bounded)
    setBoundedCache(cacheKey, safePlan);

    return NextResponse.json(safePlan, { headers: { 'X-Cache': 'MISS' } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn('Error during /api/advisory execution:', message);
    // Never crash in a live demo: return baseline plan
    if (baselinePlan) {
      return NextResponse.json(baselinePlan);
    }
    return NextResponse.json(
      { error: 'Failed to generate advisory plan.' },
      { status: 500 }
    );
  }
}
