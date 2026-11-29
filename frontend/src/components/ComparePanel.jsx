import React, { useState, useEffect } from 'react';
import { Layers2, Search, Loader2, ArrowLeftRight } from 'lucide-react';
import { compareTwoLocations, searchLocations } from '../api/client';

export default function ComparePanel({ primaryPlace }) {
  const [secondPlace, setSecondPlace] = useState(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!primaryPlace || !secondPlace) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    compareTwoLocations(primaryPlace.lat, primaryPlace.lon, secondPlace.lat, secondPlace.lon)
      .then((data) => {
        if (active) setComparison(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Comparison failed');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [primaryPlace, secondPlace]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await searchLocations(trimmed);
        setResults(res.results || []);
      } catch {
        setResults([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const loc1 = comparison?.location1;
  const loc2 = comparison?.location2;
  const diff = comparison?.comparison;

  return (
    <div className="space-y-6 animate-smooth-in">
      <div className="card-surface relative z-30 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Layers2 className="w-6 h-6 text-orange-500" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900">
                Compare 2 Cities (Weather &amp; AQI)
              </h2>
              <p className="text-sm text-slate-600">Side-by-side live comparison of climate, PM2.5, and air dispersion</p>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <label htmlFor="compare-city-input" className="sr-only">
              Search second city to compare
            </label>
            <Search className="w-4 h-4 text-orange-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="compare-city-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pick 2nd city (e.g. London, Lahore)..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-orange-50/70 border border-orange-200 text-base text-slate-900 min-h-[48px]"
            />
            {results.length > 0 && (
              <ul className="absolute z-30 left-0 right-0 mt-2 bg-white border border-orange-200 rounded-2xl shadow-xl divide-y divide-orange-100">
                {results.map((r, i) => (
                  <li key={`${r.lat}-${r.lon}-${i}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSecondPlace(r);
                        setQuery('');
                        setResults([]);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-orange-50 text-base text-slate-900 cursor-pointer"
                    >
                      {r.name}{r.country ? `, ${r.country}` : ''}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {!secondPlace && (
          <p className="text-sm sm:text-base text-slate-600">
            Search and select any second city above to compare its live weather and AQI with <strong>{primaryPlace.name}</strong>.
          </p>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-base text-orange-700 font-medium">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Fetching live weather &amp; AQI for both locations...</span>
          </div>
        )}
        {error && <div role="alert" className="text-rose-700 text-base">{error}</div>}
      </div>

      {loc1 && loc2 && (
        <>
          <div className="card-surface rounded-3xl p-5 flex flex-wrap items-center justify-center gap-3 text-base sm:text-lg font-bold text-slate-900">
            <ArrowLeftRight className="w-5 h-5 text-orange-500" aria-hidden="true" />
            <span>
              {diff?.cleanerLocation === 1
                ? `${primaryPlace.name} has cleaner air by ${Math.abs(diff.aqiDifference)} AQI points`
                : diff?.cleanerLocation === 2
                ? `${secondPlace.name} has cleaner air by ${Math.abs(diff.aqiDifference)} AQI points`
                : 'Both locations currently have identical US AQI'}
            </span>
            <span className="font-mono text-slate-500">
              · Temp diff: {diff?.temperatureDifferenceC > 0 ? `+${diff.temperatureDifferenceC}` : diff?.temperatureDifferenceC}°C
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { title: primaryPlace.name, env: loc1 },
              { title: secondPlace.name, env: loc2 },
            ].map(({ title, env }) => (
              <div key={title} className="card-surface rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-serif text-2xl font-bold text-slate-900">{title}</h3>
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono tabular-nums px-3 py-1 rounded-xl font-bold text-white text-sm"
                      style={{ backgroundColor: env.airQuality.band.color }}
                    >
                      US {env.airQuality.aqi}
                    </span>
                    {env.airQuality.indianAqi && (
                      <span
                        className="font-mono tabular-nums px-3 py-1 rounded-xl font-bold text-white text-sm"
                        style={{ backgroundColor: env.airQuality.indianAqi.band?.color || '#F59E0B' }}
                      >
                        IN {env.airQuality.indianAqi.aqi}
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-base">
                  <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200/80">
                    <div className="text-xs text-orange-700 uppercase font-bold">Climate</div>
                    <div className="font-mono font-bold text-slate-900 mt-1">{env.weather.icon} {env.weather.temperature}°C</div>
                    <div className="text-sm text-slate-600">{env.weather.condition}</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200/80">
                    <div className="text-xs text-orange-700 uppercase font-bold">Particulates</div>
                    <div className="font-mono font-bold text-slate-900 mt-1">PM2.5: {env.airQuality.pm25} µg/m³</div>
                    <div className="font-mono text-sm text-slate-600">Wind: {env.weather.windSpeed} km/h</div>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-orange-100 text-sm text-slate-700">
                  {env.inversion.explanation}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
