"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Navbar } from "@/components/Navbar";
import { SearchAndPresets } from "@/components/SearchAndPresets";
import { LifestyleToggles } from "@/components/LifestyleToggles";
import { SectionAWeatherSnapshot } from "@/components/SectionAWeatherSnapshot";
import { SectionBVerdictMatrix } from "@/components/SectionBVerdictMatrix";
import { SectionCActionCards } from "@/components/SectionCActionCards";
import { SectionDImpactSimulator } from "@/components/SectionDImpactSimulator";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { PRESET_CITIES, DEFAULT_PROFILE } from "@/lib/constants";
import {
  fetchLiveAirQuality,
  fetchLiveWeather,
  calculateInversionTrap,
} from "@/lib/open-meteo";
import {
  AdvisoryResponse,
  CityLocation,
  InversionTrapAnalysis,
  LifestyleProfile,
  LiveAirQualityData,
  LiveWeatherData,
} from "@/types/aeropulse";
import { generateDeterministicAdvisory } from "@/lib/advisory-engine";
import { AlertCircle, RefreshCw, Zap } from "lucide-react";

export default function AeroPulseHome() {
  // Primary state
  const [location, setLocation] = useState<CityLocation>(PRESET_CITIES[0]); // New Delhi default
  const [profile, setProfile] = useState<LifestyleProfile>(DEFAULT_PROFILE);

  // Data states
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [airQuality, setAirQuality] = useState<LiveAirQualityData | null>(null);
  const [inversion, setInversion] = useState<InversionTrapAnalysis | null>(null);
  const [advisory, setAdvisory] = useState<AdvisoryResponse | null>(null);

  // UI & loading states
  const [isLoadingLiveFeeds, setIsLoadingLiveFeeds] = useState(true);
  const [isSynthesizingAI, setIsSynthesizingAI] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [adoptedCardIds, setAdoptedCardIds] = useState<Set<string>>(
    new Set(["card-routine", "card-iaq", "card-swap"])
  );

  // Request counter to avoid race conditions
  const requestIdRef = useRef(0);

  // Load live weather + AQI + GenAI advisory
  const loadAtmosphericData = useCallback(
    async (loc: CityLocation, prof: LifestyleProfile) => {
      const currentRequestId = ++requestIdRef.current;
      setIsLoadingLiveFeeds(true);
      setFetchError(null);

      try {
        // Step 1: Parallel fetch of live weather & air quality from Open-Meteo
        const [wData, aqData] = await Promise.all([
          fetchLiveWeather(loc.latitude, loc.longitude),
          fetchLiveAirQuality(loc.latitude, loc.longitude),
        ]);

        if (currentRequestId !== requestIdRef.current) return;

        setWeather(wData);
        setAirQuality(aqData);

        const inv = calculateInversionTrap(wData, aqData);
        setInversion(inv);
        setIsLoadingLiveFeeds(false);

        // Step 2: Trigger GenAI advisory synthesis
        setIsSynthesizingAI(true);
        try {
          const res = await fetch("/api/advisory", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              location: loc,
              weather: wData,
              airQuality: aqData,
              profile: prof,
            }),
          });

          if (!res.ok) {
            throw new Error(`Advisory API returned status ${res.status}`);
          }

          const advData: AdvisoryResponse = await res.json();
          if (currentRequestId === requestIdRef.current) {
            setAdvisory(advData);
          }
        } catch (apiErr) {
          console.warn("API /api/advisory fallback to local engine:", apiErr);
          const fallbackAdv = generateDeterministicAdvisory(loc, wData, aqData, prof);
          if (currentRequestId === requestIdRef.current) {
            setAdvisory(fallbackAdv);
          }
        } finally {
          if (currentRequestId === requestIdRef.current) {
            setIsSynthesizingAI(false);
          }
        }
      } catch (err: any) {
        console.error("Failed to fetch Open-Meteo feeds:", err);
        if (currentRequestId === requestIdRef.current) {
          setFetchError(err.message || "Failed to retrieve atmospheric telemetry");
          setIsLoadingLiveFeeds(false);
          setIsSynthesizingAI(false);

          // Graceful fallback synthetic data for offline demo safety
          const fallbackW: LiveWeatherData = {
            temperature: 14.5,
            relativeHumidity: 78,
            apparentTemperature: 13.2,
            windSpeed: 4.8,
            weatherCode: 45,
            weatherDescription: "Fog / Seasonal Smog",
          };
          const fallbackAq: LiveAirQualityData = {
            usAqi: 342,
            pm2_5: 288.4,
            pm10: 412.0,
            hourly: {
              time: Array.from({ length: 24 }, (_, i) => `${i}:00`),
              pm2_5: [
                310, 325, 340, 360, 380, 410, 395, 360, 310, 240, 190, 160,
                145, 140, 155, 185, 230, 290, 330, 360, 375, 360, 330, 315,
              ],
              usAqi: [
                360, 370, 380, 400, 420, 440, 430, 410, 360, 290, 240, 210,
                195, 190, 205, 235, 280, 340, 380, 410, 420, 410, 380, 365,
              ],
            },
          };
          setWeather(fallbackW);
          setAirQuality(fallbackAq);
          const fallbackInv = calculateInversionTrap(fallbackW, fallbackAq);
          setInversion(fallbackInv);
          setAdvisory(generateDeterministicAdvisory(loc, fallbackW, fallbackAq, prof));
        }
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    loadAtmosphericData(location, profile);
  }, []); // Run once on mount

  // City change handler
  const handleSelectCity = (city: CityLocation) => {
    setLocation(city);
    loadAtmosphericData(city, profile);
  };

  // Profile toggle handler: Auto-triggers AI regeneration
  const handleProfileChange = async (newProfile: LifestyleProfile) => {
    setProfile(newProfile);

    // If we already have live weather & air quality, immediately re-run advisory
    if (weather && airQuality) {
      setIsSynthesizingAI(true);
      try {
        const res = await fetch("/api/advisory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location,
            weather,
            airQuality,
            profile: newProfile,
          }),
        });

        if (!res.ok) throw new Error("API failed");
        const advData: AdvisoryResponse = await res.json();
        setAdvisory(advData);
      } catch (err) {
        console.warn("Fallback to local engine on profile change", err);
        setAdvisory(generateDeterministicAdvisory(location, weather, airQuality, newProfile));
      } finally {
        setIsSynthesizingAI(false);
      }
    } else {
      loadAtmosphericData(location, newProfile);
    }
  };

  // Toggle adopted habit card
  const handleToggleAdopt = (cardId: string) => {
    setAdoptedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      {/* Top Navigation */}
      <Navbar source={advisory?.source} isGenerating={isSynthesizingAI} />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7 sm:space-y-8">
        {/* Top Control Bar: Search & Interactive Lifestyle Pills */}
        <section className="space-y-4">
          <SearchAndPresets
            currentLocation={location}
            onSelectCity={handleSelectCity}
            isLoading={isLoadingLiveFeeds}
          />

          <LifestyleToggles
            profile={profile}
            onChange={handleProfileChange}
            isUpdating={isSynthesizingAI}
          />
        </section>

        {/* Global Error Banner (with retry button) */}
        {fetchError && (
          <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-600/50 text-amber-200 flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Note: Remote telemetry fallback active ({fetchError}). AeroPulse offline resilience engine is active.
              </span>
            </div>
            <button
              type="button"
              onClick={() => loadAtmosphericData(location, profile)}
              className="px-2.5 py-1 rounded bg-amber-900/60 hover:bg-amber-800 text-amber-100 font-semibold flex items-center gap-1 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Content Area */}
        {isLoadingLiveFeeds || !weather || !airQuality || !inversion || !advisory ? (
          <LoadingSkeleton />
        ) : (
          <div className="space-y-8 animate-fade-in">
            {/* SECTION A: Live Smog & Weather Snapshot */}
            <SectionAWeatherSnapshot
              location={location}
              weather={weather}
              airQuality={airQuality}
              inversion={inversion}
            />

            {/* SECTION B: "Is It Advisable to Visit?" Group Verdict Matrix */}
            <SectionBVerdictMatrix
              verdicts={advisory.verdicts}
              cityName={location.name}
            />

            {/* SECTION C: Automated Resident Adaptation Plan (GenAI Powered) */}
            <SectionCActionCards
              actionCards={advisory.actionCards}
              adoptedCardIds={adoptedCardIds}
              onToggleAdopt={handleToggleAdopt}
              source={advisory.source}
            />

            {/* SECTION D: Direct Impact Breakdown & Interactive Habit Simulator */}
            <SectionDImpactSimulator
              actionCards={advisory.actionCards}
              adoptedCardIds={adoptedCardIds}
              onToggleAdopt={handleToggleAdopt}
              whatsappAlertText={advisory.communityWhatsAppAlert}
              cityName={location.name}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-[#060911] py-8 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">AeroPulse</span>
            <span>—</span>
            <span>Automated Winter Smog &amp; Community Advisory System</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Live Data: Open-Meteo Free APIs</span>
            <span>•</span>
            <span>Reasoning Layer: Gemini API / Inversion Physics</span>
            <span>•</span>
            <span className="text-emerald-400 font-medium">Zero Prompt UI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
