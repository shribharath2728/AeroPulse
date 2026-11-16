import {
  AqiCategoryInfo,
  CityLocation,
  InversionTrapAnalysis,
  LiveAirQualityData,
  LiveWeatherData,
} from "@/types/aeropulse";
import { WMO_WEATHER_CODES } from "./constants";

export async function searchCities(query: string): Promise<CityLocation[]> {
  if (!query || query.trim().length < 2) return [];
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query.trim()
    )}&count=6&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geocoding failed with status ${res.status}`);
    const data = await res.json();
    if (!data.results) return [];

    return data.results.map((item: any) => ({
      id: item.id,
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country || "",
      country_code: item.country_code || "",
      admin1: item.admin1 || "",
      timezone: item.timezone || "auto",
      elevation: item.elevation,
    }));
  } catch (err) {
    console.error("Error searching cities:", err);
    return [];
  }
}

export async function fetchLiveWeather(
  latitude: number,
  longitude: number
): Promise<LiveWeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&hourly=temperature_2m,wind_speed_10m&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather API failed with status ${res.status}`);
  }
  const data = await res.json();
  const current = data.current || {};
  const code = current.weather_code ?? 0;

  return {
    temperature: Math.round((current.temperature_2m ?? 20) * 10) / 10,
    relativeHumidity: Math.round(current.relative_humidity_2m ?? 50),
    apparentTemperature: Math.round((current.apparent_temperature ?? current.temperature_2m ?? 20) * 10) / 10,
    windSpeed: Math.round((current.wind_speed_10m ?? 5) * 10) / 10,
    weatherCode: code,
    weatherDescription: WMO_WEATHER_CODES[code] || "Clear",
  };
}

export async function fetchLiveAirQuality(
  latitude: number,
  longitude: number
): Promise<LiveAirQualityData> {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone&hourly=pm2_5,us_aqi&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Air Quality API failed with status ${res.status}`);
  }
  const data = await res.json();
  const current = data.current || {};
  const hourly = data.hourly || { time: [], pm2_5: [], us_aqi: [] };

  return {
    usAqi: Math.round(current.us_aqi ?? 50),
    pm2_5: Math.round((current.pm2_5 ?? 15) * 10) / 10,
    pm10: Math.round((current.pm10 ?? 30) * 10) / 10,
    carbonMonoxide: current.carbon_monoxide ? Math.round(current.carbon_monoxide) : undefined,
    nitrogenDioxide: current.nitrogen_dioxide ? Math.round(current.nitrogen_dioxide * 10) / 10 : undefined,
    ozone: current.ozone ? Math.round(current.ozone * 10) / 10 : undefined,
    hourly: {
      time: (hourly.time || []).slice(0, 24),
      pm2_5: (hourly.pm2_5 || []).slice(0, 24).map((v: number | null) => (v !== null ? Math.round(v) : 0)),
      usAqi: (hourly.us_aqi || []).slice(0, 24).map((v: number | null) => (v !== null ? Math.round(v) : 0)),
    },
  };
}

/**
 * Atmospheric physics analysis:
 * Winter nocturnal radiative cooling drops the surface temperature below upper air layers,
 * creating a thermal boundary inversion lid. If wind speeds are below 8 km/h,
 * horizontal advection is near zero, and convective mixing ceases, trapping PM2.5 in the breathing zone.
 */
export function calculateInversionTrap(
  weather: LiveWeatherData,
  airQuality: LiveAirQualityData
): InversionTrapAnalysis {
  const isCold = weather.temperature <= 18;
  const isSub12 = weather.temperature <= 12;
  const isLowWind = weather.windSpeed < 8.0;
  const isStagnantWind = weather.windSpeed < 4.5;
  const isHighSmog = airQuality.pm2_5 > 75 || airQuality.usAqi > 150;
  const isSevereSmog = airQuality.pm2_5 > 150 || airQuality.usAqi > 250;

  let isTrapped = false;
  let severity: InversionTrapAnalysis["severity"] = "None";
  let dispersionRating: InversionTrapAnalysis["dispersionRating"] = "Optimal";
  let title = "Normal Atmospheric Dispersion Active";
  let explanation =
    "Surface winds and vertical thermal gradients are permitting normal air exchange. Particulates are dispersing into the mid-troposphere.";
  let solarDispersionWindow = "Natural ventilation suitable throughout daylight hours.";
  let groundCoolingFactor = "Stable gradient, low nocturnal trapping risk.";

  if ((isCold && isLowWind && isHighSmog) || (isSub12 && isLowWind)) {
    isTrapped = true;
    if (isSevereSmog || (isSub12 && isStagnantWind)) {
      severity = "Severe Thermal Inversion";
      dispersionRating = "Critically Trapped";
      title = "Severe Radiation Inversion Lock";
      explanation = `Ground temperature (${weather.temperature}°C) and stagnant winds (${weather.windSpeed} km/h) have created a dense inversion lid below 180m. Exhaust and particulate mass are trapped directly in the breathing zone with zero vertical escape.`;
      solarDispersionWindow = "Solar thermal mixing only between 1:00 PM – 3:30 PM; remains hazardous morning & post-sunset.";
      groundCoolingFactor = "Extreme boundary layer stagnation with radiative fog lid.";
    } else {
      severity = "Moderate Trap";
      dispersionRating = "Sluggish";
      title = "Moderate Surface Inversion Active";
      explanation = `Cool ground conditions (${weather.temperature}°C) combined with light winds (${weather.windSpeed} km/h) restrict vertical dispersion. Particulate concentration remains elevated near street level.`;
      solarDispersionWindow = "Best outdoor dispersion window: 12:00 PM – 4:00 PM.";
      groundCoolingFactor = "Cool ground air capping upward convective flow.";
    }
  } else if (isLowWind && isHighSmog) {
    isTrapped = true;
    severity = "Moderate Trap";
    dispersionRating = "Sluggish";
    title = "Wind Stagnation Boundary Trap";
    explanation = `Light winds (${weather.windSpeed} km/h) are insufficient to blow away accumulating vehicle and industrial emissions.`;
    solarDispersionWindow = "Afternoon thermal thermals provide slight relief (12:30 PM – 3:30 PM).";
    groundCoolingFactor = "Calm wind shear preventing horizontal clearing.";
  }

  return {
    isTrapped,
    severity,
    title,
    explanation,
    dispersionRating,
    solarDispersionWindow,
    groundCoolingFactor,
  };
}

export function getAqiCategory(usAqi: number): AqiCategoryInfo {
  if (usAqi <= 50) {
    return {
      label: "Good",
      severity: "good",
      colorClass: "text-emerald-400",
      bgClass: "bg-emerald-500/10",
      borderClass: "border-emerald-500/30",
      textClass: "text-emerald-400",
      badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      glowColor: "rgba(16, 185, 129, 0.25)",
      healthMessage: "Air quality is satisfactory and poses little to no risk. Enjoy normal outdoor activities.",
      maskRecommendation: "No mask required for general outdoor activities.",
    };
  } else if (usAqi <= 100) {
    return {
      label: "Moderate",
      severity: "moderate",
      colorClass: "text-amber-400",
      bgClass: "bg-amber-500/10",
      borderClass: "border-amber-500/30",
      textClass: "text-amber-400",
      badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      glowColor: "rgba(245, 158, 11, 0.25)",
      healthMessage: "Acceptable air quality; sensitive individuals may experience minor respiratory symptoms.",
      maskRecommendation: "Asthmatic and sensitive groups should carry a mask if spending hours outdoors.",
    };
  } else if (usAqi <= 150) {
    return {
      label: "Unhealthy for Sensitive Groups",
      severity: "unhealthySensitive",
      colorClass: "text-orange-400",
      bgClass: "bg-orange-500/10",
      borderClass: "border-orange-500/30",
      textClass: "text-orange-400",
      badgeBg: "bg-orange-500/20 text-orange-300 border-orange-500/40",
      glowColor: "rgba(249, 115, 22, 0.25)",
      healthMessage: "Children, seniors, and individuals with respiratory/cardiac conditions are at increased risk.",
      maskRecommendation: "N95 / FFP2 mask recommended for vulnerable populations outdoors.",
    };
  } else if (usAqi <= 200) {
    return {
      label: "Unhealthy",
      severity: "unhealthy",
      colorClass: "text-red-400",
      bgClass: "bg-red-500/10",
      borderClass: "border-red-500/30",
      textClass: "text-red-400",
      badgeBg: "bg-red-500/20 text-red-300 border-red-500/40",
      glowColor: "rgba(239, 68, 68, 0.28)",
      healthMessage: "Everyone may begin to experience health effects; members of sensitive groups may experience serious effects.",
      maskRecommendation: "Well-fitted N95 mask mandatory for anyone remaining outdoors.",
    };
  } else if (usAqi <= 300) {
    return {
      label: "Very Unhealthy",
      severity: "veryUnhealthy",
      colorClass: "text-purple-400",
      bgClass: "bg-purple-500/10",
      borderClass: "border-purple-500/30",
      textClass: "text-purple-400",
      badgeBg: "bg-purple-500/20 text-purple-300 border-purple-500/40",
      glowColor: "rgba(168, 85, 247, 0.32)",
      healthMessage: "Health alert: Risk of acute pulmonary inflammation, cardiac stress, and severe airway constriction.",
      maskRecommendation: "Strictly avoid unmasked outdoor exertion. N95/FFP3 mask required for essential transit.",
    };
  } else {
    return {
      label: "Hazardous / Severe Smog",
      severity: "hazardous",
      colorClass: "text-rose-400",
      bgClass: "bg-rose-950/40",
      borderClass: "border-rose-600/50",
      textClass: "text-rose-400",
      badgeBg: "bg-rose-900/50 text-rose-200 border-rose-500/60",
      glowColor: "rgba(225, 29, 72, 0.4)",
      healthMessage: "Emergency conditions: Entire population is severely affected. PM2.5 penetrates deep alveolar tissue.",
      maskRecommendation: "Stay indoors. High-seal N95/P100 respirator essential if venturing out.",
    };
  }
}
