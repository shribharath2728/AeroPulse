import React, { useState, useEffect, useCallback } from 'react';
import { Wind, MessageSquare, Layers2, Route, Loader2 } from 'lucide-react';
import Header from './components/Header';
import SearchCitiesCard from './components/SearchCitiesCard';
import PersonalizeCard from './components/PersonalizeCard';
import AqiWeatherCard from './components/AqiWeatherCard';
import ChatBotPanel from './components/ChatBotPanel';
import ComparePanel from './components/ComparePanel';
import SmogFreeNav from './components/SmogFreeNav';
import { fetchAdvisory, fetchLiveEnv, reverseGeocode } from './api/client';

const EMPTY_PROFILE = {
  household: null,
  homeSetup: null,
  commute: [],
};

const TABS = [
  { id: 'overview', label: 'Today', icon: Wind },
  { id: 'chat', label: 'AI Assistant', icon: MessageSquare },
  { id: 'compare', label: 'Compare', icon: Layers2 },
  { id: 'navigation', label: 'Clean Route', icon: Route },
];

export default function App() {
  const [place, setPlace] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [envData, setEnvData] = useState(null);
  const [advisory, setAdvisory] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  const [isLoadingEnv, setIsLoadingEnv] = useState(false);
  const [isLoadingAdvisory, setIsLoadingAdvisory] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');
  const [envError, setEnvError] = useState(null);
  const [advisoryError, setAdvisoryError] = useState(null);

  useEffect(() => {
    if (!place) return;
    let active = true;
    setIsLoadingEnv(true);
    setEnvError(null);

    fetchLiveEnv(place.lat, place.lon)
      .then((data) => {
        if (active) setEnvData(data);
      })
      .catch((err) => {
        if (active) setEnvError(err.message || 'Unable to load real-time weather & AQI.');
      })
      .finally(() => {
        if (active) setIsLoadingEnv(false);
      });

    return () => {
      active = false;
    };
  }, [place]);

  useEffect(() => {
    if (!place || !envData) {
      setAdvisory(null);
      return;
    }
    let active = true;
    setIsLoadingAdvisory(true);
    setAdvisoryError(null);

    const timer = setTimeout(() => {
      fetchAdvisory(place, profile, envData)
        .then((plan) => {
          if (active) setAdvisory(plan);
        })
        .catch((err) => {
          if (active) setAdvisoryError(err.message || 'AeroPulse AI service unavailable.');
        })
        .finally(() => {
          if (active) setIsLoadingAdvisory(false);
        });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [place, envData, profile]);

  const handleDetectLocation = useCallback((isAuto = false) => {
    if (!navigator.geolocation) {
      if (!isAuto) setLocationNotice('Geolocation is not supported by your browser. Search any city above.');
      return;
    }
    setIsDetecting(true);
    setLocationNotice('Requesting real-time location access...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
          const geo = await reverseGeocode(lat, lon);
          const resolvedName = geo.name || 'My Location';
          setPlace({
            name: resolvedName,
            region: geo.region || '',
            country: geo.country || '',
            lat,
            lon,
          });
          setLocationNotice(`Showing live air quality for your location: ${resolvedName}`);
        } catch {
          setPlace({ name: 'My Location', region: '', country: '', lat, lon });
          setLocationNotice('Detected your coordinates. Loading live weather & AQI...');
        } finally {
          setIsDetecting(false);
        }
      },
      (err) => {
        setIsDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationNotice('Location access was denied. Search any city above or tap "My Location" to retry.');
        } else {
          setLocationNotice('Could not detect GPS location. Search any city above to view live weather & AQI.');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, []);

  useEffect(() => {
    handleDetectLocation(true);
  }, [handleDetectLocation]);

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-orange-500 focus:text-white focus:font-bold"
      >
        Skip to main content
      </a>

      <Header
        place={place}
        envData={envData}
        onDetectLocation={() => handleDetectLocation(false)}
        isDetecting={isDetecting}
      />

      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {locationNotice && (
          <div
            role="status"
            aria-live="polite"
            className="card-surface rounded-2xl px-4 py-3 border-orange-200 text-slate-700 text-sm sm:text-base flex items-center justify-between gap-3"
          >
            <span>{locationNotice}</span>
            <button
              type="button"
              onClick={() => setLocationNotice('')}
              className="text-xs font-bold px-2.5 py-1 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-900 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <SearchCitiesCard onSelectPlace={setPlace} />

        <PersonalizeCard profile={profile} onChangeProfile={setProfile} />

        {!place && !isLoadingEnv && (
          <div className="card-surface rounded-3xl p-8 text-center space-y-3">
            <img
              src="/aeropulse-sun-cloud.jpg"
              alt="AeroPulse Sun and Cloud"
              className="w-16 h-16 rounded-2xl mx-auto object-cover border border-orange-200 shadow-sm"
            />
            <h2 className="font-serif text-2xl font-bold text-slate-900">
              Allow Location or Search Any City
            </h2>
            <p className="text-base text-slate-600 max-w-lg mx-auto">
              Tap <strong>My Location</strong> in the top bar or search any city above to load real-time weather, AQI, and personalized guidance.
            </p>
          </div>
        )}

        {envError && (
          <div role="alert" className="card-surface rounded-2xl p-4 border-rose-300 bg-rose-50 text-rose-800 text-base">
            {envError}
          </div>
        )}

        <nav aria-label="Main sections" role="tablist" className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                id={`tab-${id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${id}`}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-bold border transition min-h-[46px] cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white border-orange-500 shadow-md'
                    : 'bg-white text-slate-700 border-orange-200 hover:bg-orange-50'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {isLoadingEnv && place && (
          <div className="card-surface rounded-3xl p-8 flex items-center justify-center gap-3 text-lg text-orange-700 font-medium">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Loading live weather &amp; AQI for {place.name}...</span>
          </div>
        )}

        {!isLoadingEnv && place && envData && (
          <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
            {activeTab === 'overview' && (
              <AqiWeatherCard
                place={place}
                profile={profile}
                envData={envData}
                advisory={advisory}
                isLoadingAdvisory={isLoadingAdvisory}
                onSwitchTab={setActiveTab}
              />
            )}
            {activeTab === 'chat' && (
              <ChatBotPanel
                place={place}
                profile={profile}
                envData={envData}
                advisory={advisory}
                isLoadingAdvisory={isLoadingAdvisory}
                advisoryError={advisoryError}
              />
            )}
            {activeTab === 'compare' && <ComparePanel primaryPlace={place} />}
            {activeTab === 'navigation' && <SmogFreeNav origin={place} profile={profile} />}
          </div>
        )}
      </main>
    </div>
  );
}
