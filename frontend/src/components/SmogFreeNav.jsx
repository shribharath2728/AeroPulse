import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { Route, Search, Loader2, ShieldCheck, MapPin } from 'lucide-react';
import { fetchSmogFreeRoute, searchLocations } from '../api/client';

export default function SmogFreeNav({ origin: activeCity, profile }) {
  const [startPlace, setStartPlace] = useState(activeCity);
  const [startQuery, setStartQuery] = useState(activeCity?.name || '');
  const [startResults, setStartResults] = useState([]);

  const [destQuery, setDestQuery] = useState('');
  const [destResults, setDestResults] = useState([]);
  const [destination, setDestination] = useState(null);

  const [mode, setMode] = useState('drive');
  const [navData, setNavData] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const globalCommute = (profile?.commute || [])[0] || '';
  useEffect(() => {
    if (globalCommute === 'car') setMode('drive');
    else if (globalCommute === 'two_wheeler_walk') setMode('bike');
  }, [globalCommute]);

  useEffect(() => {
    if (activeCity && !startPlace) {
      setStartPlace(activeCity);
      setStartQuery(activeCity.name);
    }
  }, [activeCity, startPlace]);

  useEffect(() => {
    const trimmed = startQuery.trim();
    if (trimmed.length < 2 || trimmed === startPlace?.name) {
      setStartResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await searchLocations(trimmed);
        setStartResults(res.results || []);
      } catch {
        setStartResults([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [startQuery, startPlace?.name]);

  useEffect(() => {
    const trimmed = destQuery.trim();
    if (trimmed.length < 2 || trimmed === destination?.name) {
      setDestResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await searchLocations(trimmed);
        setDestResults(res.results || []);
      } catch {
        setDestResults([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [destQuery, destination?.name]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current || !startPlace) return;
    const map = L.map(mapRef.current, { center: [startPlace.lat, startPlace.lon], zoom: 12 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [startPlace]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !navData?.routes?.length) return;

    group.clearLayers();
    const bounds = [];
    const activeId = selectedRouteId || navData.recommendedRouteId;

    navData.routes.forEach((r) => {
      const isBest = r.id === navData.recommendedRouteId;
      const isSelected = r.id === activeId;
      const line = L.polyline(r.coordinates, {
        color: isBest ? '#10B981' : isSelected ? '#F97316' : '#EF4444',
        weight: isSelected ? 7 : 4,
        opacity: isSelected ? 0.98 : 0.55,
        dashArray: isBest ? undefined : '8 8',
      }).addTo(group);
      line.bindPopup(`<strong>${r.label}</strong><br/>Avg AQI: ${r.avgAqi} | PM2.5: ${r.avgPm25} µg/m³`);
      r.coordinates.forEach((c) => bounds.push(c));
    });

    if (navData.origin) {
      L.circleMarker([navData.origin.lat, navData.origin.lon], {
        radius: 9,
        color: '#065F46',
        fillColor: '#10B981',
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(`<strong>Start:</strong> ${navData.origin.name}`)
        .addTo(group);
    }

    if (navData.destination) {
      L.circleMarker([navData.destination.lat, navData.destination.lon], {
        radius: 9,
        color: '#9A3412',
        fillColor: '#F97316',
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(`<strong>Destination:</strong> ${navData.destination.name}`)
        .addTo(group);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [navData, selectedRouteId]);

  const handleFindRoute = async (startOverride, destOverride) => {
    const from = startOverride || startPlace;
    const to = destOverride || destination;
    if (!from || !to) {
      setError('Please select both a Start Location and a Destination.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSmogFreeRoute(from, to, mode);
      setNavData(data);
      setSelectedRouteId(data.recommendedRouteId);
    } catch (err) {
      setError(err.message || 'Unable to evaluate routes.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-smooth-in">
      <div className="card-surface relative z-30 rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Route className="w-6 h-6 text-orange-500" aria-hidden="true" />
          <div>
            <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900">
              Clean Air Route Finder
            </h2>
            <p className="text-sm text-slate-600">
              Enter your start and destination to find the road with the cleanest air
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 relative">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="nav-start-input" className="text-sm font-bold text-slate-700">
                Start Location
              </label>
              {activeCity && (
                <button
                  type="button"
                  onClick={() => {
                    setStartPlace(activeCity);
                    setStartQuery(activeCity.name);
                    setStartResults([]);
                  }}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Use {activeCity.name}
                </button>
              )}
            </div>
            <MapPin className="w-4 h-4 text-orange-500 absolute left-3.5 bottom-4" aria-hidden="true" />
            <input
              id="nav-start-input"
              type="text"
              value={startQuery}
              onChange={(e) => setStartQuery(e.target.value)}
              placeholder="Starting city or area..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-orange-50/70 border border-orange-200 text-base text-slate-900 min-h-[50px]"
            />
            {startResults.length > 0 && (
              <ul className="absolute z-30 left-0 right-0 mt-2 bg-white border border-orange-200 rounded-2xl shadow-xl divide-y divide-orange-100">
                {startResults.map((item, idx) => (
                  <li key={`start-${item.lat}-${item.lon}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setStartPlace(item);
                        setStartQuery(item.name);
                        setStartResults([]);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-orange-50 text-base text-slate-900 cursor-pointer"
                    >
                      {item.name}{item.region ? `, ${item.region}` : ''}{item.country ? `, ${item.country}` : ''}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="md:col-span-4 relative">
            <label htmlFor="nav-dest-input" className="block text-sm font-bold text-slate-700 mb-1.5">
              Destination
            </label>
            <Search className="w-4 h-4 text-amber-600 absolute left-3.5 bottom-4" aria-hidden="true" />
            <input
              id="nav-dest-input"
              type="text"
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Destination city or area..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-orange-50/70 border border-orange-200 text-base text-slate-900 min-h-[50px]"
            />
            {destResults.length > 0 && (
              <ul className="absolute z-30 left-0 right-0 mt-2 bg-white border border-orange-200 rounded-2xl shadow-xl divide-y divide-orange-100">
                {destResults.map((item, idx) => (
                  <li key={`dest-${item.lat}-${item.lon}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setDestination(item);
                        setDestQuery(item.name);
                        setDestResults([]);
                        handleFindRoute(startPlace, item);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-orange-50 text-base text-slate-900 cursor-pointer"
                    >
                      {item.name}{item.region ? `, ${item.region}` : ''}{item.country ? `, ${item.country}` : ''}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="nav-mode-select" className="block text-sm font-bold text-slate-700 mb-1.5">
              Travel Mode
            </label>
            <select
              id="nav-mode-select"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full px-3.5 py-3 rounded-2xl bg-orange-50/70 border border-orange-200 text-base text-slate-900 min-h-[50px]"
            >
              <option value="drive">Car / Drive</option>
              <option value="walk">Walking</option>
              <option value="bike">Two-Wheeler / Bike</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => handleFindRoute()}
              disabled={!startPlace || !destination || isLoading}
              className="w-full py-3 px-4 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base min-h-[50px] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Route className="w-5 h-5" />}
              <span>Find Route</span>
            </button>
          </div>
        </div>

        {(globalCommute === 'transit_metro' || globalCommute === 'work_from_home') && (
          <div className="px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 text-xs sm:text-sm text-slate-700">
            Note: Your profile is set to <strong>{globalCommute === 'transit_metro' ? 'Metro / Bus' : 'Stay Indoors / WFH'}</strong>. Showing road comparison for <strong>{mode}</strong>.
          </div>
        )}

        {isLoading && (
          <div role="status" className="p-3.5 rounded-2xl bg-orange-50 border border-orange-200 text-orange-900 text-sm sm:text-base flex items-center gap-2.5">
            <Loader2 className="w-5 h-5 animate-spin text-orange-600 shrink-0" />
            <span>Sampling live road corridors and real-time AQI / PM2.5...</span>
          </div>
        )}

        {error && <div role="alert" className="text-rose-700 text-base">{error}</div>}
      </div>

      {navData && (
        <div className="card-surface rounded-3xl p-6 border-emerald-300 bg-emerald-50/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-emerald-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>{navData.aiAdvice?.headline}</span>
            </h3>
            {navData.pm25ReductionVsWorstPct > 0 && (
              <span className="font-mono px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-sm font-bold">
                {navData.pm25ReductionVsWorstPct}% Less PM2.5
              </span>
            )}
          </div>
          <p className="text-base text-slate-700 leading-relaxed">{navData.aiAdvice?.guidance}</p>
          <p className="text-sm text-orange-800 font-semibold">{navData.aiAdvice?.precaution}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 card-surface rounded-3xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1">
            <span className="font-bold text-slate-900 uppercase tracking-wider">Navigation Map:</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-1 bg-emerald-500 rounded-full inline-block" /> Cleanest Road
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-0.5 border-t-2 border-dashed border-rose-500 inline-block" /> Higher Exposure
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Start
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" /> End
              </span>
            </div>
          </div>
          <div ref={mapRef} className="w-full h-[500px] sm:h-[580px] rounded-2xl border border-orange-100" aria-label="Clean Air Route map" />
        </div>

        <div className="lg:col-span-4 space-y-3">
          {(navData?.routes || []).map((r) => {
            const isBest = r.id === navData.recommendedRouteId;
            const isSelected = r.id === (selectedRouteId || navData.recommendedRouteId);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRouteId(r.id)}
                className={`w-full text-left card-surface rounded-2xl p-4 border transition cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-300/60'
                    : isBest
                    ? 'border-emerald-300 bg-emerald-50/30'
                    : 'border-orange-200 hover:bg-orange-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-base">{r.label}</span>
                  <span
                    className="font-mono tabular-nums px-2.5 py-0.5 rounded-lg text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: r.band.color }}
                  >
                    Avg AQI {r.avgAqi}
                  </span>
                </div>
                <div className="font-mono tabular-nums text-sm text-slate-700 mt-1">
                  {r.distanceKm} km · {r.durationMin} min · PM2.5: {r.avgPm25} µg/m³
                </div>
                {r.roads?.length > 0 && (
                  <div className="text-xs text-slate-500 mt-2">
                    Via: {r.roads.join(' → ')}
                  </div>
                )}
                {isBest && <div className="text-xs font-bold text-emerald-700 mt-1.5">Recommended Clean Air Route</div>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
