'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Header from '@/components/Header';
import SearchBox from '@/components/SearchBox';
import MapWrapper from '@/components/MapWrapper';
import AqiHeroCard from '@/components/AqiHeroCard';
import InversionTrapCard from '@/components/InversionTrapCard';
import HourlyPm25Chart from '@/components/HourlyPm25Chart';
import VerdictCards from '@/components/VerdictCards';
import ResidentAdaptationCards from '@/components/ResidentAdaptationCards';
import HabitSimulator from '@/components/HabitSimulator';
import WhyAiProofCard from '@/components/WhyAiProofCard';
import LifestylePills from '@/components/LifestylePills';
import PersonalizeBottomSheet from '@/components/PersonalizeBottomSheet';
import EmptyState from '@/components/EmptyState';
import CompareModal from '@/components/CompareModal';
import Footer from '@/components/Footer';

import {
  Place,
  LifestyleProfile,
  AdvisoryPlan,
  getAqiSeverity,
  generateDeterministicPlan,
} from '@/lib/advisory';
import { PRESET_CITIES, PresetCityWithAqi } from '@/lib/presets';
import {
  LocationDataBundle,
  fetchCompleteLocationData,
  fetchPresetCitiesAqi,
} from '@/lib/openMeteo';
import {
  Sliders,
  Sparkles,
  AlertCircle,
  Satellite,
  Compass,
  LineChart,
  ShieldCheck,
  Zap,
  Users2,
} from 'lucide-react';

const LAST_PLACE_STORAGE_KEY = 'aeropulse_last_place_v1';
const PROFILE_STORAGE_KEY = 'aeropulse_profile_v1';

const DEFAULT_PROFILE: LifestyleProfile = {
  household: 'general_adult',
  homeSetup: 'budget_no_purifier',
  commute: ['two_wheeler_walk'],
};

// Available destination views for clean, appetizing page navigation
type DestinationView = 'overview' | 'forecast' | 'advisory' | 'actions' | 'community';

export default function HomePage() {
  // 1. Core State
  const [place, setPlace] = useState<Place | null>(null);
  const [profile, setProfile] = useState<LifestyleProfile>(DEFAULT_PROFILE);
  const [envData, setEnvData] = useState<LocationDataBundle | null>(null);
  const [advisoryPlan, setAdvisoryPlan] = useState<AdvisoryPlan | null>(null);
  const [presetCities, setPresetCities] = useState<PresetCityWithAqi[]>([]);

  // 2. Active Destination Tab View (Separated Pages)
  const [activeTab, setActiveTab] = useState<DestinationView>('overview');

  // 3. Loading & UI State
  const [isLoadingAdvisory, setIsLoadingAdvisory] = useState(false);
  const [isLocatingUser, setIsLocatingUser] = useState(false);
  const [isSearchOverlayOpen, setIsSearchOverlayOpen] = useState(false);
  const [isPersonalizeOpen, setIsPersonalizeOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // References for cancellation & scrolling
  const dataAbortRef = useRef<AbortController | null>(null);
  const advisoryAbortRef = useRef<AbortController | null>(null);
  const advisoryDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const clientPlanCacheRef = useRef<Map<string, AdvisoryPlan>>(new Map());
  const contentAreaRef = useRef<HTMLDivElement>(null);

  // Initialize: Load presets AQI (in 1 batch request) and last saved place/profile
  useEffect(() => {
    fetchPresetCitiesAqi(PRESET_CITIES).then((cities) => {
      setPresetCities(cities);
    });

    queueMicrotask(() => {
      try {
        const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
        if (savedProfile) {
          setProfile(JSON.parse(savedProfile));
        }
      } catch {
        // Ignore
      }

      try {
        const savedPlace = localStorage.getItem(LAST_PLACE_STORAGE_KEY);
        if (savedPlace) {
          const parsed = JSON.parse(savedPlace);
          if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
            setPlace(parsed);
          }
        }
      } catch {
        // Ignore
      }
    });
  }, []);

  // Persist Profile changes
  const handleProfileChange = (updated: LifestyleProfile) => {
    setProfile(updated);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  // Persist Place changes & sync
  const handleSelectPlace = useCallback((newPlace: Place, _zoom?: number) => {
    void _zoom;
    setPlace(newPlace);
    setErrorMessage(null);
    try {
      localStorage.setItem(LAST_PLACE_STORAGE_KEY, JSON.stringify(newPlace));
    } catch {
      // Ignore
    }
  }, []);

  const handleSelectPreset = useCallback(
    (preset: PresetCityWithAqi) => {
      const presetPlace: Place = {
        name: preset.name,
        region: preset.region,
        country: preset.country,
        countryCode: preset.countryCode,
        lat: preset.lat,
        lon: preset.lon,
        source: 'preset',
        isRawPoint: false,
      };
      handleSelectPlace(presetPlace);
    },
    [handleSelectPlace]
  );

  // Fetch Environmental Data (Open-Meteo) whenever Place changes
  useEffect(() => {
    if (!place) {
      return;
    }

    if (dataAbortRef.current) {
      dataAbortRef.current.abort();
    }
    const controller = new AbortController();
    dataAbortRef.current = controller;

    fetchCompleteLocationData(place.lat, place.lon, controller.signal)
      .then((data) => {
        setEnvData(data);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        console.warn('Failed to fetch environmental data:', err);
        setErrorMessage('Unable to load meteorological data. Please check your connection.');
      });

    return () => {
      controller.abort();
    };
  }, [place]);

  // Call /api/advisory (Groq AI + Guardrail + Deterministic Fallback)
  useEffect(() => {
    if (!place || !envData) return;

    if (advisoryDebounceRef.current) {
      clearTimeout(advisoryDebounceRef.current);
    }
    if (advisoryAbortRef.current) {
      advisoryAbortRef.current.abort();
    }

    // Baseline deterministic plan for instant responsiveness
    const baseline = generateDeterministicPlan(
      place,
      envData.airQuality,
      envData.weather,
      profile,
      envData.cleanWindow,
      envData.worstHour
    );

    // Check client-side plan cache first
    const clientCacheKey = `${place.lat.toFixed(2)}_${place.lon.toFixed(2)}_${profile.household}_${profile.homeSetup}_${[...(profile.commute || [])].sort().join('-')}`;
    const cachedClientPlan = clientPlanCacheRef.current.get(clientCacheKey);
    if (cachedClientPlan) {
      setAdvisoryPlan(cachedClientPlan);
      return;
    }

    setAdvisoryPlan(baseline);

    // 750ms Debounce: Coalesces rapid pill toggles into a single API call
    advisoryDebounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      advisoryAbortRef.current = controller;
      setIsLoadingAdvisory(true);

      try {
        const res = await fetch('/api/advisory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            place,
            weather: envData.weather,
            airQuality: envData.airQuality,
            profile,
            cleanWindow: envData.cleanWindow,
            worstHour: envData.worstHour,
          }),
          signal: controller.signal,
        });

        if (res.ok) {
          const planData = await res.json();
          if (planData.source === 'Groq reasoning') {
            clientPlanCacheRef.current.set(clientCacheKey, planData);
          }
          setAdvisoryPlan(planData);
        } else {
          setAdvisoryPlan(baseline);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setAdvisoryPlan(baseline);
      } finally {
        setIsLoadingAdvisory(false);
      }
    }, 750);

    return () => {
      if (advisoryDebounceRef.current) {
        clearTimeout(advisoryDebounceRef.current);
      }
    };
  }, [place, envData, profile]);

  // Geolocation Handler
  const handleUseMyLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        try {
          const res = await fetch('/api/geo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lat, lon }),
          });
          const geo = await res.json();

          const userPlace: Place = {
            name: geo.city || 'My Device Location',
            region: geo.region,
            country: geo.country,
            countryCode: geo.countryCode,
            lat,
            lon,
            source: 'geolocation',
            isRawPoint: geo.isRawPoint ?? false,
          };
          handleSelectPlace(userPlace, 11);
        } catch {
          const fallbackPlace: Place = {
            name: 'My Device Location',
            lat,
            lon,
            source: 'geolocation',
            isRawPoint: true,
          };
          handleSelectPlace(fallbackPlace, 11);
        } finally {
          setIsLocatingUser(false);
        }
      },
      (err) => {
        setIsLocatingUser(false);
        if (err.code === err.PERMISSION_DENIED) {
          alert('Location permission was denied. You can still search any city.');
        } else {
          alert('Unable to retrieve device location.');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSwitchTab = (tab: DestinationView) => {
    setActiveTab(tab);
    // Smooth scroll to top of content area on desktop/mobile
    if (contentAreaRef.current) {
      contentAreaRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const currentSeverity = envData ? getAqiSeverity(envData.airQuality.aqi) : 'moderate';

  const topVerdict = advisoryPlan?.verdicts?.[0]
    ? {
        title: advisoryPlan.verdicts[0].groupLabel,
        action: advisoryPlan.verdicts[0].actionLine,
      }
    : null;

  return (
    <div
      data-severity={currentSeverity}
      className="relative min-h-screen flex flex-col bg-[#070D18] text-[#EEF3F8] selection:bg-[var(--accent)] selection:text-slate-950 transition-colors duration-400 overflow-x-hidden"
    >
      {/* Background Ambient Gradient Orbs for True Glassmorphism Refraction */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-25 blur-[120px] transition-all duration-700"
          style={{ backgroundColor: 'var(--accent)' }}
        />
        <div
          className="absolute top-1/3 -right-40 w-96 h-96 rounded-full opacity-20 blur-[130px] transition-all duration-700"
          style={{ backgroundColor: 'var(--accent-contrast)' }}
        />
        <div
          className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] rounded-full opacity-15 blur-[140px]"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
        />
      </div>

      {/* Sticky Header */}
      <Header
        currentPlace={place}
        currentAqi={envData?.airQuality.aqi}
        onOpenSearch={() => setIsSearchOverlayOpen(true)}
        onUseMyLocation={handleUseMyLocation}
        isLocatingUser={isLocatingUser}
        onToggleCompare={() => setIsCompareOpen((prev) => !prev)}
        isCompareActive={isCompareOpen}
      />

      {/* Mobile Search Overlay Modal */}
      {isSearchOverlayOpen && (
        <div className="fixed inset-0 z-50 p-4 bg-slate-950/95 backdrop-blur-2xl flex flex-col animate-in fade-in duration-200">
          <div className="w-full max-w-lg mx-auto pt-2">
            <SearchBox
              onSelectPlace={(p, z) => {
                handleSelectPlace(p, z);
                setIsSearchOverlayOpen(false);
              }}
              mapCenter={place ? { lat: place.lat, lon: place.lon } : undefined}
              isMobileOverlay={true}
              onCloseMobileOverlay={() => setIsSearchOverlayOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Responsive Grid Layout */}
      <main id="main-content" className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Error Notice */}
        {errorMessage && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/50 text-rose-200 text-xs sm:text-sm flex items-center justify-between shadow-lg"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            {place && (
              <button
                type="button"
                onClick={() => handleSelectPlace(place)}
                className="px-3 py-1 bg-rose-900/60 hover:bg-rose-800 text-white rounded-lg text-xs font-semibold"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Desktop Bento Split: Sidebar (Navigator, Pills, Presets) vs Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sticky Left Sidebar for Desktop - 4 Cols */}
          <aside className="hidden lg:block lg:col-span-4 space-y-4 min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
            {/* 3A. Global City Navigator & Search Box */}
            <div className="glass-card rounded-3xl p-5 border border-slate-700/80 shadow-xl space-y-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Global Location Navigator
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Search any city worldwide, paste &apos;lat, lon&apos;, or click the satellite map to navigate.
              </p>
              <SearchBox
                onSelectPlace={handleSelectPlace}
                mapCenter={place ? { lat: place.lat, lon: place.lon } : undefined}
              />
            </div>

            {/* Lifestyle Profile: AI Reasoning Input Controller */}
            <div className="glass-card rounded-3xl p-5 border border-slate-700/80 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[var(--accent)]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Lifestyle Profile
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-950/60 text-purple-300 border border-purple-500/40">
                  AI Input
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Toggling these pills dynamically drives the AI Reasoning engine to synthesize your custom adaptation actions.
              </p>
              <LifestylePills
                profile={profile}
                onChangeProfile={handleProfileChange}
                currentAqi={envData?.airQuality.aqi}
                currentPm25={envData?.airQuality.pm25}
                onNavigateToActions={() => handleSwitchTab('actions')}
              />
            </div>

            {/* Presets List Card */}
            <div className="glass-card rounded-3xl p-5 border border-slate-700/80 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Global Test Locations
                </span>
                <span className="text-[10px] text-slate-500">Live AQI</span>
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {presetCities.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => handleSelectPreset(city)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-left border border-slate-800/80 transition text-xs group"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="text-sm">{city.flag}</span>
                      <span className="font-semibold text-slate-200 group-hover:text-white truncate">
                        {city.name}
                      </span>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded-md font-heading font-extrabold text-[11px] text-slate-950 shrink-0"
                      style={{
                        backgroundColor:
                          city.severity === 'good'
                            ? '#10B981'
                            : city.severity === 'moderate'
                            ? '#F59E0B'
                            : city.severity === 'unhealthy_sensitive'
                            ? '#F97316'
                            : city.severity === 'unhealthy'
                            ? '#EF4444'
                            : '#BE123C',
                      }}
                    >
                      {city.aqi}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Main Content Column - 8 Cols */}
          <div ref={contentAreaRef} className="lg:col-span-8 space-y-6 min-w-0">
            {/* Mobile / Tablet Quick Search Trigger */}
            <div className="block lg:hidden">
              <SearchBox
                onSelectPlace={handleSelectPlace}
                mapCenter={place ? { lat: place.lat, lon: place.lon } : undefined}
              />
            </div>

            {/* Startup Order: If No Place is Picked Yet, Show Empty State */}
            {!place && (
              <EmptyState
                onUseMyLocation={handleUseMyLocation}
                isLocatingUser={isLocatingUser}
                presetCities={presetCities}
                onSelectPreset={handleSelectPreset}
              />
            )}

            {/* When Place & Data Exist: Clean Multi-Page Destination Switcher */}
            {place && envData && (
              <>
                {/* Destination Navigation Bar */}
                <div
                  role="tablist"
                  aria-label="Dashboard sections"
                  className="sticky top-[68px] z-20 glass-panel rounded-2xl p-1.5 shadow-xl border border-slate-700/80 flex items-center gap-1 overflow-x-auto"
                >
                  <button
                    id="tab-overview"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'overview'}
                    aria-controls="panel-overview"
                    onClick={() => handleSwitchTab('overview')}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[38px] ${
                      activeTab === 'overview'
                        ? 'bg-[var(--accent)] text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <Satellite className="w-3.5 h-3.5" />
                    <span>Overview &amp; Map</span>
                  </button>

                  <button
                    id="tab-forecast"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'forecast'}
                    aria-controls="panel-forecast"
                    onClick={() => handleSwitchTab('forecast')}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[38px] ${
                      activeTab === 'forecast'
                        ? 'bg-[var(--accent)] text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <LineChart className="w-3.5 h-3.5" />
                    <span>Forecast (24h/7d)</span>
                  </button>

                  <button
                    id="tab-advisory"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'advisory'}
                    aria-controls="panel-advisory"
                    onClick={() => handleSwitchTab('advisory')}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[38px] ${
                      activeTab === 'advisory'
                        ? 'bg-[var(--accent)] text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Advisories (4 Cohorts)</span>
                  </button>

                  <button
                    id="tab-actions"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'actions'}
                    aria-controls="panel-actions"
                    onClick={() => handleSwitchTab('actions')}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[38px] ${
                      activeTab === 'actions'
                        ? 'bg-[var(--accent)] text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>AI Action Plan</span>
                  </button>

                  <button
                    id="tab-community"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'community'}
                    aria-controls="panel-community"
                    onClick={() => handleSwitchTab('community')}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[38px] ${
                      activeTab === 'community'
                        ? 'bg-[var(--accent)] text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <Users2 className="w-3.5 h-3.5" />
                    <span>Community Impact</span>
                  </button>
                </div>

                {/* VIEW 1: Overview & Satellite Map */}
                {activeTab === 'overview' && (
                  <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="space-y-6 animate-in fade-in duration-300">
                    {/* Prominent Satellite Map Card */}
                    <section aria-label="Interactive Satellite Map">
                      <MapWrapper
                        currentPlace={place}
                        onSelectPlace={handleSelectPlace}
                        presetCities={presetCities}
                        onPresetSelect={handleSelectPreset}
                        topVerdict={topVerdict}
                        currentAqi={envData?.airQuality.aqi}
                      />
                    </section>

                    {/* AQI Hero Card with Climate Mention */}
                    <AqiHeroCard
                      place={place}
                      airQuality={envData.airQuality}
                      weather={envData.weather}
                      advisorySource={advisoryPlan?.source}
                    />

                    {/* Inversion Trap Card */}
                    <InversionTrapCard
                      temperature={envData.weather.temperature}
                      windSpeed={envData.weather.windSpeed}
                    />
                  </div>
                )}

                {/* VIEW 2: Forecast & 7-Day Outlook */}
                {activeTab === 'forecast' && (
                  <div id="panel-forecast" role="tabpanel" aria-labelledby="tab-forecast" className="space-y-6 animate-in fade-in duration-300">
                    <HourlyPm25Chart
                      hourly={envData.hourly}
                      cleanWindow={envData.cleanWindow}
                      worstHour={envData.worstHour}
                      sevenDayOutlook={envData.sevenDayOutlook}
                    />
                  </div>
                )}

                {/* VIEW 3: Cohort Advisories */}
                {activeTab === 'advisory' && (
                  <div id="panel-advisory" role="tabpanel" aria-labelledby="tab-advisory" className="space-y-6 animate-in fade-in duration-300">
                    {advisoryPlan?.verdicts && (
                      <VerdictCards
                        verdicts={advisoryPlan.verdicts}
                        currentProfile={profile}
                        airQuality={envData?.airQuality}
                        weather={envData?.weather}
                        onNavigateToActions={() => handleSwitchTab('actions')}
                      />
                    )}
                  </div>
                )}

                {/* VIEW 4: AI Resident Action Plan */}
                {activeTab === 'actions' && (
                  <div id="panel-actions" role="tabpanel" aria-labelledby="tab-actions" className="space-y-6 animate-in fade-in duration-300">
                    {/* Where AI Acts Explanation Banner */}
                    <div className="glass-card rounded-2xl p-4 border border-purple-500/40 bg-gradient-to-r from-purple-950/30 via-slate-900/60 to-slate-900/80 flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-purple-900/50 border border-purple-500/50 text-purple-300 shrink-0">
                        <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                      </div>
                      <div className="text-xs leading-relaxed">
                        <div className="font-heading font-bold text-sm text-white flex items-center gap-2 flex-wrap">
                          <span>Where the AI Reasoning Layer Acts:</span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                            {advisoryPlan?.source || 'Groq reasoning'}
                          </span>
                        </div>
                        <p className="text-slate-300 mt-1">
                          The lifestyle profile pills you toggle on the left (Cohort, Home Setup, Commute) directly feed the AI decision engine. Below, the AI synthesizes your custom Daily Routine, Indoor Quality Hack, and Seasonal Climate Adaptation plan.
                        </p>
                      </div>
                    </div>

                    {advisoryPlan && (
                      <ResidentAdaptationCards
                        routine={advisoryPlan.routine}
                        indoor={advisoryPlan.indoor}
                        seasonal={advisoryPlan.seasonal}
                        isLoading={isLoadingAdvisory && !advisoryPlan}
                      />
                    )}
                  </div>
                )}

                {/* VIEW 5: Community Impact & Habit Simulator */}
                {activeTab === 'community' && (
                  <div id="panel-community" role="tabpanel" aria-labelledby="tab-community" className="space-y-6 animate-in fade-in duration-300">
                    {advisoryPlan && (
                      <HabitSimulator
                        place={place}
                        airQuality={envData.airQuality}
                        cleanWindow={envData.cleanWindow}
                        advisoryPlan={advisoryPlan}
                      />
                    )}

                    {advisoryPlan && (
                      <WhyAiProofCard
                        place={place}
                        airQuality={envData.airQuality}
                        currentProfile={profile}
                        advisoryPlan={advisoryPlan}
                        onSimulateProfileChange={handleProfileChange}
                      />
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Bar (Thumb Zone) to Open "Personalize" Bottom Sheet & Compare */}
      <div className="lg:hidden sticky bottom-0 z-30 w-full bg-slate-950/95 backdrop-blur-xl border-t border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2 shadow-2xl">
        <div className="flex items-center gap-2 min-w-0 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shrink-0" />
          <span className="truncate text-slate-300 font-medium capitalize">
            {profile.household.replace(/_/g, ' ')} · {profile.commute.length} mode(s)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {place && envData && (
            <button
              type="button"
              onClick={() => setIsCompareOpen((prev) => !prev)}
              className="sm:hidden flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-slate-200 border border-slate-700/80 hover:bg-slate-800 transition min-h-[40px]"
            >
              <span>{isCompareOpen ? 'Close' : 'Compare'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsPersonalizeOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-[var(--accent)] text-slate-950 hover:brightness-110 transition shadow-lg shrink-0 min-h-[40px]"
          >
            <Sliders className="w-4 h-4" />
            <span>Personalize</span>
          </button>
        </div>
      </div>

      {/* Mobile Personalize Bottom Sheet */}
      <PersonalizeBottomSheet
        isOpen={isPersonalizeOpen}
        onClose={() => setIsPersonalizeOpen(false)}
        profile={profile}
        onChangeProfile={handleProfileChange}
        currentAqi={envData?.airQuality.aqi}
        currentPm25={envData?.airQuality.pm25}
        onNavigateToActions={() => handleSwitchTab('actions')}
      />

      {/* Side-by-Side Compare Modal for ANY City in the World */}
      {place && envData && (
        <CompareModal
          isOpen={isCompareOpen}
          onClose={() => setIsCompareOpen(false)}
          primaryPlace={place}
          primaryAqi={envData.airQuality}
          primaryWeather={envData.weather}
          presetCities={presetCities}
        />
      )}

      {/* Footer with Medical Disclaimer & Attributions */}
      <Footer />
    </div>
  );
}
