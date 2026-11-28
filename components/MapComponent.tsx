'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import type * as LeafletType from 'leaflet';
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Info,
  ChevronUp,
  X,
  Crosshair,
  Satellite,
} from 'lucide-react';
import { Place, AQI_BANDS, getAqiSeverity } from '@/lib/advisory';
import { Coordinates, haversineDistance, formatCoordinates } from '@/lib/geo';
import { PresetCityWithAqi } from '@/lib/presets';
import { searchOpenMeteoCities } from '@/lib/search';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface MapComponentProps {
  currentPlace: Place | null;
  onSelectPlace: (place: Place, zoom?: number) => void;
  presetCities: PresetCityWithAqi[];
  onPresetSelect: (preset: PresetCityWithAqi) => void;
  isLocating?: boolean;
  locatingCoords?: Coordinates | null;
  topVerdict?: { title: string; action: string } | null;
  currentAqi?: number | null;
}

type MapLayerType = 'satellite' | 'street' | 'dark';

export default function MapComponent({
  currentPlace,
  onSelectPlace,
  presetCities,
  onPresetSelect,
  topVerdict = null,
  currentAqi = null,
}: MapComponentProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletType.Map | null>(null);
  const activeTileLayerRef = useRef<LeafletType.TileLayer | null>(null);
  const labelTileLayerRef = useRef<LeafletType.TileLayer | null>(null);
  const currentMarkerRef = useRef<LeafletType.Marker | null>(null);
  const presetMarkersGroupRef = useRef<LeafletType.LayerGroup | null>(null);
  const locatingMarkerRef = useRef<LeafletType.Marker | null>(null);

  const [activeLayer, setActiveLayer] = useState<MapLayerType>('satellite');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [cityCentreCoords, setCityCentreCoords] = useState<Coordinates | null>(null);
  const [clickNotice, setClickNotice] = useState<string | null>(null);
  const [bottomSheetSnap, setBottomSheetSnap] = useState<'peek' | 'half' | 'full'>('peek');

  const clickDebounceTimer = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const handleMapClickRef = useRef<((lat: number, lon: number, L: typeof LeafletType) => void) | null>(null);
  const initialPlaceRef = useRef(currentPlace);

  // Initialize Native Leaflet Map on Mount
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    let isMounted = true;
    const initPlace = initialPlaceRef.current;

    import('leaflet').then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      const initialLat = initPlace?.lat ?? 20;
      const initialLon = initPlace?.lon ?? 0;
      const initialZoom = initPlace ? 11 : 3;

      // Create native map instance
      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLon],
        zoom: initialZoom,
        minZoom: 2,
        maxZoom: 18,
        scrollWheelZoom: true,
        attributionControl: true,
      });

      mapInstanceRef.current = map;

      // Layer 1: Esri World Imagery (Satellite default)
      const satelliteTiles = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri World Imagery',
          maxZoom: 18,
        }
      );

      // Layer 2: Esri Reference Places / Boundaries overlay
      const labelTiles = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
        }
      );

      satelliteTiles.addTo(map);
      labelTiles.addTo(map);
      activeTileLayerRef.current = satelliteTiles;
      labelTileLayerRef.current = labelTiles;

      // Group for preset city bubbles
      const presetsGroup = L.layerGroup().addTo(map);
      presetMarkersGroupRef.current = presetsGroup;

      // Map Click Handler: Click-to-City-Centre Flow
      map.on('click', (e: LeafletType.LeafletMouseEvent) => {
        if (handleMapClickRef.current) {
          handleMapClickRef.current(e.latlng.lat, e.latlng.lng, L);
        }
      });

      // Invalidate size after layout stabilization
      setTimeout(() => {
        map.invalidateSize();
      }, 300);
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update center & marker whenever currentPlace changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !currentPlace) return;

    import('leaflet').then((L) => {
      const { lat, lon } = currentPlace;

      // Fly to canonical centre
      map.flyTo([lat, lon], 11, {
        duration: 1.2,
        easeLinearity: 0.25,
      });

      if (!currentPlace.isRawPoint) {
        setCityCentreCoords({ lat, lon });
      }

      // Remove previous selected marker
      if (currentMarkerRef.current) {
        map.removeLayer(currentMarkerRef.current);
      }

      // Selected Pin HTML DivIcon
      const selectedPinIcon = L.divIcon({
        className: 'custom-selected-pin',
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">
            <div style="position: absolute; width: 40px; height: 40px; border-radius: 9999px; background: var(--accent); opacity: 0.35;" class="pulse-ring"></div>
            <div style="width: 28px; height: 28px; border-radius: 9999px; background: #070D18; border: 3px solid var(--accent); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(0,0,0,0.7);">
              <div style="width: 10px; height: 10px; border-radius: 9999px; background: var(--accent);"></div>
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([lat, lon], {
        icon: selectedPinIcon,
        draggable: true,
      }).addTo(map);

      marker.bindPopup(`
        <div style="font-family: var(--font-body); padding: 4px; font-size: 12px; color: #0F172A;">
          <strong>${escapeHtml(currentPlace.name)}</strong><br/>
          <span style="color: #64748B;">${escapeHtml(formatCoordinates(lat, lon))}</span><br/>
          <span style="font-size: 10px; color: #94A3B8;">Drag pin to fine-tune exact point</span>
        </div>
      `);

      marker.on('dragend', () => {
        const newPos = marker.getLatLng();
        const fineTunedPlace: Place = {
          name: `${currentPlace.name} (Fine-tuned)`,
          region: currentPlace.region,
          country: currentPlace.country,
          lat: newPos.lat,
          lon: newPos.lng,
          source: 'map',
          isRawPoint: true,
        };
        onSelectPlace(fineTunedPlace, undefined);
      });

      currentMarkerRef.current = marker;
    });
  }, [currentPlace, onSelectPlace]);

  // Update preset city bubble markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const presetsGroup = presetMarkersGroupRef.current;
    if (!map || !presetsGroup || presetCities.length === 0) return;

    import('leaflet').then((L) => {
      presetsGroup.clearLayers();

      presetCities.forEach((city) => {
        const config = AQI_BANDS[city.severity] || AQI_BANDS.moderate;

        const presetIcon = L.divIcon({
          className: 'preset-aqi-bubble',
          html: `
            <div style="display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 9999px; background: rgba(7, 13, 24, 0.94); border: 1.5px solid ${config.accent}; box-shadow: 0 4px 14px rgba(0,0,0,0.6); font-family: var(--font-heading); cursor: pointer; backdrop-filter: blur(8px);">
              <span style="font-size: 11px;">${escapeHtml(city.flag)}</span>
              <span style="font-size: 11px; font-weight: 700; color: #FFFFFF;">${escapeHtml(city.name)}</span>
              <span style="font-size: 10px; font-weight: 800; padding: 1px 5px; border-radius: 6px; background: ${config.accent}; color: #070D18;">${city.aqi}</span>
            </div>
          `,
          iconSize: [110, 28],
          iconAnchor: [55, 14],
        });

        const presetMarker = L.marker([city.lat, city.lon], { icon: presetIcon });
        presetMarker.on('click', () => {
          onPresetSelect(city);
        });

        presetsGroup.addLayer(presetMarker);
      });
    });
  }, [presetCities, onPresetSelect]);

  // Layer Switcher Implementation
  const handleLayerSwitch = (layer: MapLayerType) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    import('leaflet').then((L) => {
      if (activeTileLayerRef.current) {
        map.removeLayer(activeTileLayerRef.current);
      }
      if (labelTileLayerRef.current) {
        map.removeLayer(labelTileLayerRef.current);
      }

      if (layer === 'satellite') {
        const sat = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'Tiles &copy; Esri World Imagery',
            maxZoom: 18,
          }
        ).addTo(map);

        const labels = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 18 }
        ).addTo(map);

        activeTileLayerRef.current = sat;
        labelTileLayerRef.current = labels;
      } else if (layer === 'street') {
        const street = L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19,
          }
        ).addTo(map);
        activeTileLayerRef.current = street;
      } else if (layer === 'dark') {
        const darkBase = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'Tiles &copy; Esri World Dark Gray Canvas',
            maxZoom: 16,
          }
        ).addTo(map);

        const darkLabels = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 16 }
        ).addTo(map);

        activeTileLayerRef.current = darkBase;
        labelTileLayerRef.current = darkLabels;
      }

      setActiveLayer(layer);
    });
  };

  // Click-to-City-Centre Flow
  const handleMapClick = useCallback((lat: number, lon: number, L: typeof LeafletType) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    setClickNotice(null);

    // Drop temporary locating pin
    if (locatingMarkerRef.current) {
      map.removeLayer(locatingMarkerRef.current);
    }

    const locatingIcon = L.divIcon({
      className: 'custom-locating-pin',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">
          <div style="position: absolute; width: 40px; height: 40px; border-radius: 9999px; background: #38BDF8; opacity: 0.5;" class="pulse-ring"></div>
          <div style="width: 18px; height: 18px; border-radius: 9999px; background: #0284C7; border: 2px solid #FFFFFF;"></div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    const tempMarker = L.marker([lat, lon], { icon: locatingIcon }).addTo(map);
    locatingMarkerRef.current = tempMarker;

    if (clickDebounceTimer.current) clearTimeout(clickDebounceTimer.current);
    if (abortControllerRef.current) abortControllerRef.current.abort();

    clickDebounceTimer.current = setTimeout(async () => {
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch('/api/geo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lon }),
          signal: controller.signal,
        });

        if (locatingMarkerRef.current) {
          map.removeLayer(locatingMarkerRef.current);
          locatingMarkerRef.current = null;
        }

        if (!res.ok) throw new Error('Reverse geocode failed');
        const geoData = await res.json();

        // If no named settlement is identified, or designated as raw point
        if (geoData.isRawPoint || !geoData.city) {
          const pointName = geoData.city || `Selected point (${formatCoordinates(lat, lon)})`;
          const rawPlace: Place = {
            name: pointName,
            region: geoData.region,
            country: geoData.country,
            countryCode: geoData.countryCode,
            lat,
            lon,
            source: 'map',
            isRawPoint: true,
          };
          setClickNotice(`Selected point: ${pointName}`);
          onSelectPlace(rawPlace, 10);
          return;
        }

        // Canonical city centre forward resolution
        let canonicalLat = geoData.lat || lat;
        let canonicalLon = geoData.lon || lon;

        try {
          const forwardResults = await searchOpenMeteoCities(
            geoData.city,
            { lat, lon },
            controller.signal
          );

          if (forwardResults.length > 0) {
            let nearest = forwardResults[0];
            let minDist = haversineDistance(
              { lat, lon },
              { lat: nearest.lat, lon: nearest.lon }
            );

            for (let i = 1; i < forwardResults.length; i++) {
              const item = forwardResults[i];
              const d = haversineDistance({ lat, lon }, { lat: item.lat, lon: item.lon });
              if (d < minDist) {
                minDist = d;
                nearest = item;
              }
            }

            // ONLY snap to forward-geocoded centre if it is within 65 km of the clicked coordinate
            // This guarantees we NEVER snap to a different city/country sharing the same name!
            if (minDist <= 65) {
              canonicalLat = nearest.lat;
              canonicalLon = nearest.lon;
            }
          }
        } catch {
          // Use reverse coords
        }

        const resolvedPlace: Place = {
          name: geoData.city,
          region: geoData.region,
          country: geoData.country,
          countryCode: geoData.countryCode,
          lat: canonicalLat,
          lon: canonicalLon,
          source: 'map',
          isRawPoint: false,
        };

        setCityCentreCoords({ lat: canonicalLat, lon: canonicalLon });
        onSelectPlace(resolvedPlace, 11);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (locatingMarkerRef.current) {
          map.removeLayer(locatingMarkerRef.current);
          locatingMarkerRef.current = null;
        }
        const fallbackPlace: Place = {
          name: `Point near ${formatCoordinates(lat, lon)}`,
          lat,
          lon,
          source: 'map',
          isRawPoint: true,
        };
        onSelectPlace(fallbackPlace, 10);
      }
    }, 280);
  }, [onSelectPlace]);

  // Keep ref synchronized
  useEffect(() => {
    handleMapClickRef.current = handleMapClick;
  }, [handleMapClick]);

  const handleSnapToCentre = () => {
    if (cityCentreCoords && currentPlace) {
      const resetPlace: Place = {
        ...currentPlace,
        lat: cityCentreCoords.lat,
        lon: cityCentreCoords.lon,
        isRawPoint: false,
      };
      onSelectPlace(resetPlace, 11);
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden transition-all duration-300 glass-card rounded-3xl border border-slate-700/80 shadow-2xl ${
        isFullScreen
          ? 'fixed inset-0 z-50 rounded-none bg-[#070D18]'
          : 'h-[44dvh] md:h-[460px] lg:h-[500px]'
      }`}
    >
      {/* Top Map Action Bar */}
      <div className="absolute top-3.5 left-3.5 right-3.5 z-[400] flex items-center justify-between pointer-events-none gap-2">
        {/* Layer Switcher */}
        <div className="pointer-events-auto flex items-center bg-slate-950/90 backdrop-blur-xl border border-slate-700/80 rounded-2xl p-1 shadow-2xl">
          <button
            type="button"
            onClick={() => handleLayerSwitch('satellite')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition min-h-[34px] ${
              activeLayer === 'satellite'
                ? 'bg-[var(--accent)] text-slate-950 shadow-md font-extrabold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Satellite className="w-3.5 h-3.5" />
            <span>Satellite</span>
          </button>
          <button
            type="button"
            onClick={() => handleLayerSwitch('street')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition min-h-[34px] ${
              activeLayer === 'street'
                ? 'bg-slate-700 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Street
          </button>
          <button
            type="button"
            onClick={() => handleLayerSwitch('dark')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition min-h-[34px] ${
              activeLayer === 'dark'
                ? 'bg-slate-700 text-white shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Dark
          </button>
        </div>

        {/* Center Indicator Badge for Active Place */}
        {currentPlace && (
          <div className="hidden sm:flex pointer-events-auto items-center gap-2 px-3 py-1.5 bg-slate-950/85 backdrop-blur-md border border-slate-700/80 rounded-xl text-xs text-slate-200 shadow-lg">
            <Crosshair className="w-3.5 h-3.5 text-[var(--accent)] animate-pulse" />
            <span className="font-semibold text-white truncate max-w-[180px]">
              {currentPlace.name}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              ({currentPlace.lat.toFixed(2)}, {currentPlace.lon.toFixed(2)})
            </span>
          </div>
        )}

        {/* Right Buttons: Fullscreen & Snap */}
        <div className="pointer-events-auto flex items-center gap-2">
          {currentPlace && cityCentreCoords && currentPlace.isRawPoint && (
            <button
              type="button"
              onClick={handleSnapToCentre}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-950/90 hover:bg-slate-900 text-amber-300 border border-amber-500/50 rounded-xl shadow-lg backdrop-blur-md transition min-h-[36px]"
              title="Snap back to canonical city centre"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Snap to centre</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsFullScreen((prev) => !prev);
              setTimeout(() => {
                mapInstanceRef.current?.invalidateSize();
              }, 300);
            }}
            className="flex items-center justify-center p-2 text-slate-200 bg-slate-950/90 hover:bg-slate-900 hover:text-white border border-slate-700/80 rounded-xl shadow-lg backdrop-blur-md transition min-w-[36px] min-h-[36px]"
            aria-label={isFullScreen ? 'Exit full-screen map' : 'Expand full-screen map'}
          >
            {isFullScreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Satellite Centering Banner on Bottom-Left */}
      {currentPlace && (
        <div className="absolute bottom-3 left-3 z-[400] pointer-events-none hidden sm:block">
          <div className="bg-slate-950/90 backdrop-blur-md border border-slate-700/80 text-slate-300 px-3 py-1.5 rounded-xl text-[11px] flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Satellite view centered on {currentPlace.name}</span>
          </div>
        </div>
      )}

      {/* Floating Notice */}
      {clickNotice && (
        <div className="absolute bottom-4 left-4 right-4 z-[400] flex justify-center pointer-events-none">
          <div className="bg-slate-950/95 backdrop-blur-xl border border-slate-700 text-slate-200 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-2xl pointer-events-auto max-w-md">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{clickNotice}</span>
            <button
              type="button"
              onClick={() => setClickNotice(null)}
              className="ml-auto text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Leaflet Map DOM Node */}
      <div ref={mapContainerRef} className="w-full h-full z-10" />

      {/* Mobile Draggable Bottom Sheet Preview when in Fullscreen */}
      {isFullScreen && currentPlace && (
        <div
          className={`absolute left-0 right-0 bottom-0 z-[500] bg-slate-950/95 backdrop-blur-2xl border-t border-slate-700/80 rounded-t-3xl shadow-2xl transition-all duration-300 ${
            bottomSheetSnap === 'peek'
              ? 'h-24'
              : bottomSheetSnap === 'half'
              ? 'h-[50vh]'
              : 'h-[85vh]'
          }`}
        >
          <div
            className="flex flex-col items-center py-2.5 cursor-pointer touch-none"
            onClick={() =>
              setBottomSheetSnap((prev) =>
                prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'peek'
              )
            }
          >
            <div className="w-12 h-1.5 bg-slate-600 rounded-full mb-1" />
            <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider flex items-center gap-1">
              <ChevronUp
                className={`w-3.5 h-3.5 transition-transform ${
                  bottomSheetSnap === 'full' ? 'rotate-180' : ''
                }`}
              />
              {bottomSheetSnap === 'peek'
                ? 'Swipe up for details'
                : bottomSheetSnap === 'half'
                ? 'Drag for full preview'
                : 'Swipe down'}
            </div>
          </div>

          <div className="px-5 pb-6 overflow-y-auto h-[calc(100%-48px)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white font-heading">
                  {currentPlace.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {[currentPlace.region, currentPlace.country].filter(Boolean).join(', ')}
                </p>
              </div>

              {currentAqi !== null && currentAqi !== undefined && (
                <div
                  className="px-3 py-1.5 rounded-xl font-heading font-extrabold text-sm text-slate-950 shadow-lg"
                  style={{
                    backgroundColor:
                      AQI_BANDS[getAqiSeverity(currentAqi)]?.accent || '#F59E0B',
                  }}
                >
                  AQI {currentAqi}
                </div>
              )}
            </div>

            {topVerdict && (
              <div className="mt-3 p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <div className="text-xs font-semibold text-[var(--accent)]">
                  {topVerdict.title}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {topVerdict.action}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
