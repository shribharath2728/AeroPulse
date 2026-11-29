import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  Thermometer,
  Wind,
  Droplets,
  AlertTriangle,
  Clock,
  Sparkles,
  MapPin,
  Route,
  Layers2,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

const EPA_SCALE = [
  { key: 'good', label: '0–50 Good', color: '#10B981' },
  { key: 'moderate', label: '51–100 Moderate', color: '#F59E0B' },
  { key: 'unhealthy_sensitive', label: '101–150 Sensitive', color: '#F97316' },
  { key: 'unhealthy', label: '151–200 Unhealthy', color: '#EF4444' },
  { key: 'severe', label: '201–300 Severe', color: '#BE123C' },
  { key: 'hazardous', label: '301+ Hazardous', color: '#7C3AED' },
];

function formatUpdatedAgo(isoStr) {
  if (!isoStr) return 'Updated just now';
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(isoStr).getTime()) / 60000));
  if (diffMin === 0) return 'Updated just now';
  if (diffMin === 1) return 'Updated 1 min ago';
  return `Updated ${diffMin} mins ago`;
}

function getProfileTakeaway(profile, aqi) {
  if (!profile?.household || !profile?.homeSetup || !(profile?.commute || []).length) {
    return 'Select your Household, Home Setup, and Travel Mode above to get guidance tailored to your family.';
  }
  const commute = profile.commute[0];
  const household = profile.household;
  const homeSetup = profile.homeSetup;

  const maskNote =
    aqi > 150 && commute === 'two_wheeler_walk'
      ? 'Wear a snug N95 mask outdoors and check Clean Air Route.'
      : aqi > 100 && commute === 'car'
      ? 'Use car Cabin Recirculation to block roadside dust.'
      : commute === 'work_from_home'
      ? 'Staying indoors cuts commute exposure; air out during the Lowest-AQI Window.'
      : 'Plan outdoor errands during the Lowest-AQI Window below.';

  const homeNote =
    homeSetup === 'drafty_older_home'
      ? 'Seal window gaps with damp cloths.'
      : homeSetup === 'apartment_ac_hepa'
      ? 'Keep your HEPA purifier running.'
      : 'Wet-mop floors instead of dry sweeping.';

  const groupLabel =
    household === 'asthma_sensitive'
      ? 'Asthma-Sensitive'
      : household === 'kids_elderly'
      ? 'Elderly & Children'
      : 'General Adult';

  return `${groupLabel}: ${maskNote} ${homeNote}`;
}

export default function AqiWeatherCard({
  place,
  profile,
  envData,
  advisory,
  isLoadingAdvisory,
  onSwitchTab,
}) {
  const [hoveredHour, setHoveredHour] = useState(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerLayerRef = useRef(null);

  const weather = envData?.weather;
  const airQuality = envData?.airQuality;
  const inversion = envData?.inversion;
  const cleanWindow = envData?.cleanWindow;
  const worstHour = envData?.worstHour;
  const hourly24h = envData?.hourly24h;

  useEffect(() => {
    if (!mapContainerRef.current || !place || !airQuality) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [place.lat, place.lon],
        zoom: 11,
        scrollWheelZoom: false,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);
      markerLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layer = markerLayerRef.current;
    map.setView([place.lat, place.lon], 11);
    layer.clearLayers();

    const color = airQuality.band?.color || '#F97316';
    L.circleMarker([place.lat, place.lon], {
      radius: 16,
      color,
      fillColor: color,
      fillOpacity: 0.35,
      weight: 3,
    })
      .bindPopup(
        `<strong>${place.name}</strong><br/>US EPA AQI: ${airQuality.aqi} (${airQuality.band?.label})<br/>PM2.5: ${airQuality.pm25} µg/m³`
      )
      .addTo(layer)
      .openPopup();
  }, [place, airQuality]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  if (!envData || !weather || !airQuality) return null;

  const band = airQuality.band;
  const maxAqi = Math.max(...(hourly24h || []).map((h) => h.aqi), 150);
  const pred = advisory?.aqiPrediction;
  const predSameBand =
    pred && Math.abs(Number(pred.predictedPeakAqi || airQuality.aqi) - airQuality.aqi) < 15;

  return (
    <div className="space-y-6 animate-smooth-in">
      {/* Hero AQI & Weather Card */}
      <div className="card-surface rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600">
          <span className="font-mono tabular-nums font-semibold text-orange-700">
            {formatUpdatedAgo(envData.fetchedAt)}
          </span>
          <span>
            Weather: {weather.provider} · Air Quality: Open-Meteo (US EPA AQI &amp; Indian NAQI)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 text-center md:text-left space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Live Air Quality
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
              {place.name}
            </h2>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <div className="flex items-baseline gap-2">
                <span className="font-mono tabular-nums text-5xl sm:text-6xl font-bold text-slate-900">{airQuality.aqi}</span>
                <span
                  className="px-3 py-1 rounded-xl text-xs sm:text-sm font-extrabold text-white shadow-sm"
                  style={{ backgroundColor: band.color }}
                >
                  US: {band.label}
                </span>
              </div>
              {airQuality.indianAqi && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-orange-50 border border-orange-200">
                  <span className="text-xs font-bold text-slate-600">Indian NAQI:</span>
                  <span className="font-mono tabular-nums text-lg font-extrabold text-slate-900">
                    {airQuality.indianAqi.aqi}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-lg text-xs font-bold text-white"
                    style={{ backgroundColor: airQuality.indianAqi.band?.color || '#F59E0B' }}
                  >
                    {airQuality.indianAqi.band?.label}
                  </span>
                </div>
              )}
            </div>
            <p className="text-base text-slate-700 leading-relaxed">{band.description}</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              AQI (Air Quality Index) scores how clean the air is—lower numbers mean cleaner air.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-orange-700">
                <Thermometer className="w-4 h-4 text-orange-500" aria-hidden="true" /> Weather
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                {weather.icon} {weather.temperature}°C
              </div>
              <div className="text-sm text-slate-600 mt-0.5">{weather.condition}</div>
            </div>

            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-orange-700">
                <Wind className="w-4 h-4 text-amber-600" aria-hidden="true" /> Wind &amp; PM2.5
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">{weather.windSpeed} km/h</div>
              <div className="font-mono tabular-nums text-sm text-slate-600 mt-0.5">PM2.5: {airQuality.pm25} µg/m³</div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-orange-700">
                <Droplets className="w-4 h-4 text-sky-600" aria-hidden="true" /> Humidity
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">{weather.humidity}%</div>
              <div className="font-mono tabular-nums text-sm text-slate-600 mt-0.5">Feels {weather.apparentTemp}°C</div>
            </div>
          </div>
        </div>

        {/* US EPA AQI Scale Legend */}
        <div className="pt-4 border-t border-orange-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase text-slate-500 mr-1">AQI Scale:</span>
          {EPA_SCALE.map((item) => {
            const isCurrent = band?.key === item.key;
            return (
              <span
                key={item.label}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition ${
                  isCurrent
                    ? 'bg-orange-100 text-slate-900 font-bold border-orange-400 ring-2 ring-orange-300/60'
                    : 'bg-white text-slate-600 border-orange-100'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-mono tabular-nums">{item.label}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Simple "What To Do Right Now" Card */}
      <div className="card-surface rounded-3xl p-5 sm:p-6 border-orange-300 bg-gradient-to-r from-orange-50/90 via-white to-amber-50/70 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-orange-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-orange-700">
              What To Do Right Now ({place.name})
            </div>
            <p className="text-base text-slate-800 font-medium mt-1 leading-relaxed">
              {getProfileTakeaway(profile, airQuality.aqi)}
            </p>
          </div>
        </div>

        {onSwitchTab && (
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSwitchTab('chat')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm min-h-[44px] cursor-pointer shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Assistant &amp; Action Plan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('navigation')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-orange-50 text-slate-800 border border-orange-200 font-semibold text-sm min-h-[44px] cursor-pointer"
            >
              <Route className="w-4 h-4 text-orange-600" />
              <span>Clean Air Route</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('compare')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-orange-50 text-slate-800 border border-orange-200 font-semibold text-sm min-h-[44px] cursor-pointer"
            >
              <Layers2 className="w-4 h-4 text-amber-600" />
              <span>Compare Cities</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('chat')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-orange-50 text-slate-800 border border-orange-200 font-semibold text-sm min-h-[44px] cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-orange-500" />
              <span>Ask ChatBot</span>
            </button>
          </div>
        )}
      </div>

      {/* Location Map + Dispersion & AI Prediction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-surface rounded-3xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 font-serif text-lg font-bold tracking-tight text-slate-900 px-1">
            <MapPin className="w-5 h-5 text-orange-500" aria-hidden="true" />
            <span>Map — {place.name}</span>
          </div>
          <div
            ref={mapContainerRef}
            className="w-full h-[250px] rounded-2xl overflow-hidden border border-orange-100"
            aria-label={`Map showing ${place.name}`}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 gap-5">
          <div
            className={`card-surface rounded-3xl p-5 border ${
              inversion.isActive ? 'border-amber-400 bg-amber-50/70' : 'border-emerald-300 bg-emerald-50/40'
            }`}
          >
            <div className="flex items-center gap-2 font-serif text-lg font-bold text-slate-900 mb-1.5">
              <AlertTriangle
                className={`w-5 h-5 ${inversion.isActive ? 'text-amber-600' : 'text-emerald-600'}`}
                aria-hidden="true"
              />
              <span>{inversion.isActive ? 'Winter Thermal Inversion Active' : 'Normal Air Dispersion'}</span>
            </div>
            <p className="text-base text-slate-700 leading-relaxed">{inversion.explanation}</p>
          </div>

          <div className="card-surface rounded-3xl p-5 space-y-2">
            <div className="flex items-center gap-2 font-serif text-lg font-bold tracking-tight text-slate-900">
              <Sparkles className="w-5 h-5 text-orange-500" aria-hidden="true" />
              <span>AeroPulse AI — 6 to 12h Outlook</span>
            </div>
            {isLoadingAdvisory ? (
              <p className="text-base text-slate-500 animate-pulse">Analyzing live atmospheric trend...</p>
            ) : pred ? (
              <>
                <div className="font-mono tabular-nums text-sm font-bold text-orange-700 uppercase">
                  Trend: {predSameBand ? `Minor variation (${pred.next6hTrend}, stays in ${band.label})` : pred.next6hTrend} · Peak AQI {pred.predictedPeakAqi}
                </div>
                <p className="text-base text-slate-700 leading-relaxed">{pred.explanation}</p>
              </>
            ) : (
              <p className="text-base text-slate-600">
                Lowest-AQI window: <strong className="font-mono">{cleanWindow.timeRangeLabel}</strong> (Avg AQI {cleanWindow.avgAqi}).
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 24-Hour AQI Forecast Chart */}
      <div className="card-surface rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-serif text-lg font-bold tracking-tight text-slate-900">
            <Clock className="w-5 h-5 text-orange-500" aria-hidden="true" />
            <span>Next 24-Hour AQI Forecast</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
              Lowest-AQI Window: {cleanWindow.timeRangeLabel} (Avg {cleanWindow.avgAqi})
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-orange-800 font-semibold">
              Peak: {worstHour.timeLabel} (AQI {worstHour.aqi})
            </span>
          </div>
        </div>

        <div className="relative pt-8">
          {hoveredHour && (
            <div className="font-mono tabular-nums absolute top-0 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-bold shadow-lg whitespace-nowrap z-10">
              {hoveredHour.hourLabel} — AQI {hoveredHour.aqi} · PM2.5 {hoveredHour.pm25} µg/m³
            </div>
          )}

          <div className="h-36 flex items-end gap-1.5 border-b border-orange-200">
            {(hourly24h || []).map((h) => {
              const pct = Math.max(10, Math.min(100, (h.aqi / maxAqi) * 100));
              const hourNum = Number((h.hourLabel || '00').slice(0, 2));
              const inCleanWindow =
                cleanWindow && hourNum >= cleanWindow.startHour && hourNum < cleanWindow.endHour;
              const isPeak = worstHour && h.hourLabel === worstHour.timeLabel;
              const color =
                h.aqi <= 50
                  ? '#10B981'
                  : h.aqi <= 100
                  ? '#F59E0B'
                  : h.aqi <= 150
                  ? '#F97316'
                  : h.aqi <= 200
                  ? '#EF4444'
                  : '#BE123C';
              return (
                <button
                  key={h.time}
                  type="button"
                  onMouseEnter={() => setHoveredHour(h)}
                  onFocus={() => setHoveredHour(h)}
                  onMouseLeave={() => setHoveredHour(null)}
                  onClick={() => setHoveredHour(h)}
                  aria-label={`${h.hourLabel}, AQI ${h.aqi}, PM2.5 ${h.pm25} micrograms per cubic meter`}
                  className={`relative flex-1 h-full flex flex-col justify-end group cursor-pointer focus:outline-none rounded-t-md transition-colors ${
                    inCleanWindow ? 'bg-emerald-500/15 ring-1 ring-inset ring-emerald-400/50' : ''
                  }`}
                >
                  {isPeak && (
                    <span className="font-mono text-[10px] font-bold text-slate-700 text-center mb-0.5 leading-none">
                      {h.aqi}
                    </span>
                  )}
                  <div
                    className="w-full rounded-t-md transition-all duration-300 opacity-85 group-hover:opacity-100"
                    style={{ height: `${pct}%`, backgroundColor: color }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-between text-xs text-slate-500 font-mono tabular-nums">
          <span>{hourly24h?.[0]?.hourLabel || '00:00'} (Now)</span>
          <span>{hourly24h?.[4]?.hourLabel || '04:00'}</span>
          <span>{hourly24h?.[8]?.hourLabel || '08:00'}</span>
          <span>{hourly24h?.[12]?.hourLabel || '12:00'}</span>
          <span>{hourly24h?.[16]?.hourLabel || '16:00'}</span>
          <span>{hourly24h?.[20]?.hourLabel || '20:00'}</span>
          <span>{hourly24h?.[23]?.hourLabel || '23:00'}</span>
        </div>
      </div>
    </div>
  );
}
