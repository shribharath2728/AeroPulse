import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAqiSeverity,
  checkInversionTrap,
  getSeasonalContext,
  mergeSafeGuardrail,
  generateDeterministicPlan,
  clamp,
  type Place,
  type CurrentAirQuality,
  type CurrentWeather,
  type LifestyleProfile,
} from '../lib/advisory';
import {
  deriveCleanDaytimeWindow,
  deriveWorstHour,
  derive7DayOutlook,
} from '../lib/openMeteo';
import {
  parseCoordinateString,
  haversineDistance,
  getCoordCacheKey,
} from '../lib/geo';

const SAMPLE_PLACE: Place = {
  name: 'Delhi',
  region: 'Delhi',
  country: 'India',
  countryCode: 'IN',
  lat: 28.6139,
  lon: 77.209,
  source: 'preset',
};

const SEVERE_AQI: CurrentAirQuality = {
  aqi: 245,
  pm25: 165,
  pm10: 230,
  co: 950,
  no2: 62,
  ozone: 28,
};

const COLD_STAGNANT_WEATHER: CurrentWeather = {
  temperature: 9.5,
  humidity: 78,
  apparentTemp: 8.2,
  windSpeed: 4.2,
  weatherCode: 45,
};

const ASTHMA_PROFILE: LifestyleProfile = {
  household: 'asthma_sensitive',
  homeSetup: 'drafty_older_home',
  commute: ['two_wheeler_walk'],
};

test('getAqiSeverity maps all 6 EPA bands accurately', () => {
  assert.equal(getAqiSeverity(0), 'good');
  assert.equal(getAqiSeverity(50), 'good');
  assert.equal(getAqiSeverity(51), 'moderate');
  assert.equal(getAqiSeverity(100), 'moderate');
  assert.equal(getAqiSeverity(101), 'unhealthy_sensitive');
  assert.equal(getAqiSeverity(150), 'unhealthy_sensitive');
  assert.equal(getAqiSeverity(151), 'unhealthy');
  assert.equal(getAqiSeverity(200), 'unhealthy');
  assert.equal(getAqiSeverity(201), 'severe');
  assert.equal(getAqiSeverity(300), 'severe');
  assert.equal(getAqiSeverity(301), 'hazardous');
});

test('checkInversionTrap detects cold stagnant air (<12°C and <8 km/h)', () => {
  assert.equal(checkInversionTrap(11.9, 7.9).isActive, true);
  assert.equal(checkInversionTrap(12.0, 7.9).isActive, false);
  assert.equal(checkInversionTrap(10.0, 8.0).isActive, false);
});

test('getSeasonalContext flips seasons across hemispheres', () => {
  const jan = new Date('2026-01-15T12:00:00Z');
  assert.equal(getSeasonalContext(28.6, jan, 10).season, 'Winter');
  assert.equal(getSeasonalContext(-33.4, jan, 26).season, 'Summer');
});

test('clamp bounds values within min and max', () => {
  assert.equal(clamp(-5, 5, 90), 5);
  assert.equal(clamp(120, 5, 90), 90);
  assert.equal(clamp(42, 5, 90), 42);
});

test('mergeSafeGuardrail never relaxes baseline verdicts and clamps impact metrics', () => {
  const baseline = generateDeterministicPlan(
    SAMPLE_PLACE,
    SEVERE_AQI,
    COLD_STAGNANT_WEATHER,
    ASTHMA_PROFILE
  );

  const lenientAi = {
    source: 'Groq reasoning' as const,
    summary: 'Everything looks fine.',
    verdicts: baseline.verdicts.map((v) => ({
      ...v,
      status: 'advisable' as const,
    })),
    routine: {
      ...baseline.routine,
      healthImpactPercent: 200,
      emissionCo2Kg: 25,
    },
  };

  const safe = mergeSafeGuardrail(lenientAi, baseline);
  for (const v of safe.verdicts) {
    assert.equal(v.status, 'not_advisable');
  }
  assert.equal(safe.routine.healthImpactPercent, 90);
  assert.equal(safe.routine.emissionCo2Kg, 6.0);
  assert.equal(safe.source, 'Groq reasoning');
});

test('generateDeterministicPlan produces 4 cohorts and 3 tailored actions', () => {
  const plan = generateDeterministicPlan(
    SAMPLE_PLACE,
    SEVERE_AQI,
    COLD_STAGNANT_WEATHER,
    ASTHMA_PROFILE,
    { startHour: 13, endHour: 16, avgAqi: 180, avgPm25: 110, timeRangeLabel: '13:00 – 16:00' },
    { hour: 7, timeLabel: '07:00', aqi: 290, pm25: 210 }
  );

  assert.equal(plan.verdicts.length, 4);
  assert.ok(plan.routine.body.includes('13:00 – 16:00'));
  assert.ok(plan.routine.body.includes('07:00'));
  assert.equal(plan.indoor.id, 'indoor');
  assert.equal(plan.seasonal.id, 'seasonal');
});

test('openMeteo helpers derive clean window, worst hour, and 7-day outlook', () => {
  const times = Array.from({ length: 48 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 0, 1, i, 0, 0));
    return d.toISOString();
  });
  const aqi = times.map((_, i) => (i % 24 >= 12 && i % 24 <= 15 ? 40 : 180));
  const pm25 = times.map((_, i) => (i % 24 >= 12 && i % 24 <= 15 ? 12 : 95));

  const clean = deriveCleanDaytimeWindow({ time: times, aqi, pm25, temperature: [], windSpeed: [] });
  assert.equal(clean.avgAqi, 40);

  const worst = deriveWorstHour({ time: times, aqi, pm25, temperature: [], windSpeed: [] });
  assert.equal(worst.aqi, 180);

  const outlook = derive7DayOutlook({ time: times, aqi, pm25, temperature: [], windSpeed: [] });
  assert.equal(outlook.length, 2);
  assert.ok(outlook.some((d) => d.isBestDay));
});

test('geo helpers parse coordinates, compute distance, and format cache keys', () => {
  const parsed = parseCoordinateString('28.6139, 77.2090');
  assert.deepEqual(parsed, { lat: 28.6139, lon: 77.209 });
  assert.equal(parseCoordinateString('99.0, 77.0'), null);
  assert.equal(getCoordCacheKey(28.6139, 77.209), '28.61_77.21');
  assert.ok(haversineDistance({ lat: 28.6139, lon: 77.209 }, { lat: 28.6139, lon: 77.209 }) === 0);
});

test('getSeasonalContext handles all four meteorological boundary months correctly', () => {
  // Northern hemisphere season boundaries
  const march = new Date('2026-03-01T12:00:00Z');
  const june = new Date('2026-06-01T12:00:00Z');
  const september = new Date('2026-09-01T12:00:00Z');
  const december = new Date('2026-12-01T12:00:00Z');

  assert.equal(getSeasonalContext(28.6, march, 15).season, 'Spring');
  assert.equal(getSeasonalContext(28.6, june, 30).season, 'Summer');
  assert.equal(getSeasonalContext(28.6, september, 22).season, 'Autumn');
  assert.equal(getSeasonalContext(28.6, december, 5).season, 'Winter');

  // Southern hemisphere must flip every season
  assert.equal(getSeasonalContext(-33.4, march, 25).season, 'Autumn');
  assert.equal(getSeasonalContext(-33.4, june, 10).season, 'Winter');
  assert.equal(getSeasonalContext(-33.4, september, 18).season, 'Spring');
  assert.equal(getSeasonalContext(-33.4, december, 28).season, 'Summer');
});

test('deriveCleanDaytimeWindow falls back gracefully when no daytime data exists', () => {
  // All data is after 21:00 (hour 22) — no valid daytime window
  const times = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 0, 1, 22 + i, 0, 0));
    return d.toISOString();
  });
  const aqi = times.map(() => 180);
  const pm25 = times.map(() => 95);

  const clean = deriveCleanDaytimeWindow({ time: times, aqi, pm25, temperature: [], windSpeed: [] });
  // Should still return a valid object with numeric fields
  assert.ok(typeof clean.startHour === 'number');
  assert.ok(typeof clean.avgAqi === 'number');
  assert.ok(typeof clean.timeRangeLabel === 'string');
  assert.ok(clean.timeRangeLabel.length > 0);
});
