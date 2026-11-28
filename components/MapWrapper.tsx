'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Place } from '@/lib/advisory';
import { Coordinates } from '@/lib/geo';
import { PresetCityWithAqi } from '@/lib/presets';
import { MapPin } from 'lucide-react';

interface MapWrapperProps {
  currentPlace: Place | null;
  onSelectPlace: (place: Place, zoom?: number) => void;
  presetCities: PresetCityWithAqi[];
  onPresetSelect: (preset: PresetCityWithAqi) => void;
  isLocating?: boolean;
  locatingCoords?: Coordinates | null;
  topVerdict?: { title: string; action: string } | null;
  currentAqi?: number | null;
}

// Matching skeleton to prevent layout shift
function MapSkeleton() {
  return (
    <div className="relative w-full rounded-2xl border border-slate-700/60 shadow-2xl h-[42dvh] md:h-[480px] lg:h-[540px] bg-slate-900/80 backdrop-blur-md overflow-hidden flex flex-col items-center justify-center">
      <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 animate-pulse" />
      <div className="relative z-10 flex flex-col items-center text-slate-500 gap-2">
        <div className="p-3 bg-slate-800/80 rounded-2xl border border-slate-700/50 shadow-inner">
          <MapPin className="w-8 h-8 text-[var(--accent)] animate-bounce" />
        </div>
        <p className="text-xs font-medium text-slate-400">Loading satellite terrain & air map...</p>
      </div>
    </div>
  );
}

const DynamicLeafletMap = dynamic(() => import('./MapComponent'), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

export default function MapWrapper(props: MapWrapperProps) {
  return <DynamicLeafletMap {...props} />;
}
