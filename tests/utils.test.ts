import test from 'node:test';
import assert from 'node:assert/strict';
import { getWeatherCondition } from '../lib/weatherCodes';
import { getCountryFlag, getRecommendedZoom } from '../lib/search';
import { PRESET_CITIES } from '../lib/presets';
import { roundCoords, formatCoordinates, haversineDistance, parseCoordinateString } from '../lib/geo';

test('getWeatherCondition resolves WMO codes and day/night', () => {
  assert.equal(getWeatherCondition(0).shortLabel, 'Sunny');
  assert.equal(getWeatherCondition(0, false).shortLabel, 'Clear');
  assert.equal(getWeatherCondition(45).shortLabel, 'Fog / Haze');
  assert.equal(getWeatherCondition(61).shortLabel, 'Rain');
  assert.equal(getWeatherCondition(95).shortLabel, 'Thunderstorm');
  assert.equal(getWeatherCondition(999).shortLabel, 'Fair');
});

test('search helpers format country flags and recommended zoom levels', () => {
  assert.equal(getCountryFlag('IN'), '🇮🇳');
  assert.equal(getCountryFlag('invalid'), '📍');
  assert.equal(
    getRecommendedZoom({ id: 1, name: 'India', lat: 20, lon: 78, flag: '🇮🇳', featureCode: 'PCLI' }),
    5
  );
  assert.equal(
    getRecommendedZoom({ id: 2, name: 'Delhi', lat: 28, lon: 77, flag: '🇮🇳', featureCode: 'ADM1' }),
    8
  );
  assert.equal(
    getRecommendedZoom({ id: 3, name: 'Nagercoil', lat: 8, lon: 77, flag: '🇮🇳', featureCode: 'PPL' }),
    11
  );
});

test('PRESET_CITIES contains valid unique global cities', () => {
  assert.ok(PRESET_CITIES.length >= 8);
  const ids = new Set(PRESET_CITIES.map((c) => c.id));
  assert.equal(ids.size, PRESET_CITIES.length);
  for (const city of PRESET_CITIES) {
    assert.ok(city.lat >= -90 && city.lat <= 90 && city.lon >= -180 && city.lon <= 180);
  }
});

test('geo rounding, formatting, and haversine distance', () => {
  assert.deepEqual(roundCoords(28.6139, 77.209, 2), { lat: 28.61, lon: 77.21 });
  assert.equal(formatCoordinates(28.6139, -77.209), '28.61° N, 77.21° W');

  const dist = haversineDistance({ lat: 28.6139, lon: 77.209 }, { lat: 31.5497, lon: 74.3436 });
  assert.ok(dist > 400 && dist < 440);
});

test('parseCoordinateString handles cardinal N/S/E/W notation and hemisphere negation', () => {
  // Standard decimal
  const decimal = parseCoordinateString('-33.865, 151.209');
  assert.deepEqual(decimal, { lat: -33.865, lon: 151.209 });

  // Cardinal: Southern latitude and Western longitude should produce negative values
  const cardinal = parseCoordinateString('33.865S, 151.209E');
  assert.ok(cardinal !== null);
  assert.ok(cardinal!.lat < 0, 'Southern latitude must be negative');
  assert.ok(cardinal!.lon > 0, 'Eastern longitude must be positive');

  // Cardinal: Western longitude negation
  const west = parseCoordinateString('40.712N, 74.006W');
  assert.ok(west !== null);
  assert.ok(west!.lat > 0, 'Northern latitude must be positive');
  assert.ok(west!.lon < 0, 'Western longitude must be negative');

  // Out-of-range values must return null
  assert.equal(parseCoordinateString('91.0N, 0.0E'), null);
  assert.equal(parseCoordinateString('0.0N, 181.0E'), null);
});
