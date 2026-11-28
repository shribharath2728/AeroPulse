import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { POST as advisoryPost } from '../app/api/advisory/route';
import { POST as geoPost } from '../app/api/geo/route';

function makeRequest(url: string, body: unknown, ip = '10.0.0.1'): NextRequest {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  return new NextRequest(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: raw,
  });
}

const VALID_ADVISORY_BODY = {
  place: { name: 'Krakow', region: 'Lesser Poland', country: 'Poland', lat: 50.0647, lon: 19.945, source: 'preset' },
  weather: { temperature: 4.5, humidity: 82, apparentTemp: 2.0, windSpeed: 3.5, weatherCode: 45 },
  airQuality: { aqi: 175, pm25: 98, pm10: 140, co: 650, no2: 48, ozone: 22 },
  profile: { household: 'kids_elderly', homeSetup: 'budget_no_purifier', commute: ['transit_metro'] },
};

test('POST /api/advisory rejects malformed JSON with 400', async () => {
  const res = await advisoryPost(makeRequest('http://localhost/api/advisory', '{bad-json', '10.0.0.2'));
  assert.equal(res.status, 400);
});

test('POST /api/advisory rejects missing required fields with 400', async () => {
  const res = await advisoryPost(makeRequest('http://localhost/api/advisory', { place: {} }, '10.0.0.3'));
  assert.equal(res.status, 400);
});

test('POST /api/advisory rejects out-of-range coordinates with 400', async () => {
  const bad = {
    ...VALID_ADVISORY_BODY,
    place: { ...VALID_ADVISORY_BODY.place, lat: 95, lon: 200 },
  };
  const res = await advisoryPost(makeRequest('http://localhost/api/advisory', bad, '10.0.0.4'));
  assert.equal(res.status, 400);
});

test('POST /api/advisory rejects invalid lifestyle profile enums with 400', async () => {
  const bad = {
    ...VALID_ADVISORY_BODY,
    profile: { household: 'invalid_group', homeSetup: 'budget_no_purifier', commute: ['car'] },
  };
  const res = await advisoryPost(makeRequest('http://localhost/api/advisory', bad, '10.0.0.5'));
  assert.equal(res.status, 400);
});

test('POST /api/advisory falls back cleanly when GROQ_API_KEY is unset', async () => {
  const prevKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    const res = await advisoryPost(makeRequest('http://localhost/api/advisory', VALID_ADVISORY_BODY, '10.0.0.6'));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.source, 'Rule-based fallback');
    assert.equal(data.verdicts.length, 4);
    assert.ok(data.routine?.body);
    assert.ok(data.indoor?.body);
    assert.ok(data.seasonal?.body);
  } finally {
    if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey;
  }
});

test('POST /api/advisory calls Groq, applies guardrail, and caches subsequent HIT', async () => {
  const prevKey = process.env.GROQ_API_KEY;
  const prevFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = 'test-key';

  let fetchCount = 0;
  globalThis.fetch = (async () => {
    fetchCount += 1;
    const mockPlan = {
      summary: 'Krakow inversion alert at AQI 175.',
      verdicts: [
        { group: 'general', groupLabel: 'General Public', status: 'advisable', actionLine: 'Go out', rationale: 'Test' },
        { group: 'vulnerable', groupLabel: 'Children & Seniors', status: 'not_advisable', actionLine: 'Stay in', rationale: 'AQI 175' },
        { group: 'tourists', groupLabel: 'Tourists & Sightseers', status: 'caution', actionLine: 'Museums', rationale: 'Haze' },
        { group: 'workers', groupLabel: 'Outdoor Workers & Athletes', status: 'not_advisable', actionLine: 'Reschedule', rationale: 'High PM2.5' },
      ],
      routine: {
        title: 'Krakow Metro Timing',
        body: 'Ride enclosed tram during midday.',
        personalHealthImpact: 'Cuts inhalation by ~60%',
        healthImpactPercent: 60,
        emissionReduction: 'Prevents ~2.1 kg CO2',
        emissionCo2Kg: 2.1,
        estimationMethod: 'Transit model',
      },
      indoor: {
        title: 'Krakow Sealed Room',
        body: 'Seal window sills and wet-mop floors.',
        personalHealthImpact: 'Cuts indoor PM2.5 by ~50%',
        healthImpactPercent: 50,
        emissionReduction: 'Saves ~0.5 kg CO2',
        emissionCo2Kg: 0.5,
        estimationMethod: 'Envelope model',
      },
      seasonal: {
        title: 'Krakow Winter Heating',
        body: 'Avoid solid-fuel stoves at 4.5C.',
        personalHealthImpact: 'Cuts soot by ~45%',
        healthImpactPercent: 45,
        emissionReduction: 'Reduces ~3.5 kg CO2',
        emissionCo2Kg: 3.5,
        estimationMethod: 'IPCC factor',
      },
    };
    return new Response(
      JSON.stringify({ choices: [{ message: { content: JSON.stringify(mockPlan) } }] }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const res1 = await advisoryPost(makeRequest('http://localhost/api/advisory', VALID_ADVISORY_BODY, '10.0.0.7'));
    assert.equal(res1.status, 200);
    assert.equal(res1.headers.get('x-cache'), 'MISS');
    const data1 = await res1.json();
    assert.equal(data1.source, 'Groq reasoning');
    assert.equal(data1.routine.title, 'Krakow Metro Timing');
    // Guardrail: baseline general status at AQI 175 is 'caution', so AI 'advisable' must be upgraded to 'caution'
    assert.equal(data1.verdicts.find((v: { group: string }) => v.group === 'general').status, 'caution');

    const res2 = await advisoryPost(makeRequest('http://localhost/api/advisory', VALID_ADVISORY_BODY, '10.0.0.8'));
    assert.equal(res2.status, 200);
    assert.equal(res2.headers.get('x-cache'), 'HIT');
    assert.equal(fetchCount, 1);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey;
    else delete process.env.GROQ_API_KEY;
  }
});

test('POST /api/geo validates malformed JSON, non-numeric coords, and range', async () => {
  const r1 = await geoPost(makeRequest('http://localhost/api/geo', '{bad', '10.0.0.9'));
  assert.equal(r1.status, 400);

  const r2 = await geoPost(makeRequest('http://localhost/api/geo', { lat: '28.6', lon: 77.2 }, '10.0.0.9'));
  assert.equal(r2.status, 400);

  const r3 = await geoPost(makeRequest('http://localhost/api/geo', { lat: -95, lon: 77.2 }, '10.0.0.9'));
  assert.equal(r3.status, 400);
});

test('POST /api/advisory sanitizes XSS payloads in place.name', async () => {
  const xssBody = {
    ...VALID_ADVISORY_BODY,
    place: {
      ...VALID_ADVISORY_BODY.place,
      name: '<script>alert("xss")</script>Krakow',
    },
  };
  const prevKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    const res = await advisoryPost(makeRequest('http://localhost/api/advisory', xssBody, '10.1.0.1'));
    assert.equal(res.status, 200);
    const data = await res.json();
    // The sanitized plan summary must not contain raw script tags
    assert.ok(!data.summary?.includes('<script>'));
    // Place name in summary should be stripped of the HTML tag
    assert.ok(!data.summary?.includes('<script>alert'));
  } finally {
    if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey;
  }
});

test('POST /api/advisory returns 429 when rate limit is exceeded', async () => {
  // Use a unique IP to avoid collisions with other tests
  const rateLimitIp = '10.2.0.1';
  const prevKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    // Exhaust the 30 req/min window for this IP
    for (let i = 0; i < 30; i++) {
      await advisoryPost(makeRequest('http://localhost/api/advisory', VALID_ADVISORY_BODY, rateLimitIp));
    }
    // The 31st request must be rate-limited
    const res = await advisoryPost(makeRequest('http://localhost/api/advisory', VALID_ADVISORY_BODY, rateLimitIp));
    assert.equal(res.status, 429);
    const body = await res.json();
    assert.ok(typeof body.error === 'string');
  } finally {
    if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey;
  }
});
