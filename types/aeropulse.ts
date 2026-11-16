export type HouseholdType = 'general' | 'kids_elderly' | 'asthma_respiratory';
export type HomeSetupType = 'budget_no_purifier' | 'apartment_hepa' | 'drafty_older';
export type CommuteType = 'two_wheeler_walk' | 'car' | 'transit_metro' | 'wfh';

export interface LifestyleProfile {
  household: HouseholdType;
  homeSetup: HomeSetupType;
  commute: CommuteType;
}

export interface CityLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  elevation?: number;
}

export interface LiveWeatherData {
  temperature: number;
  relativeHumidity: number;
  apparentTemperature: number;
  windSpeed: number;
  weatherCode: number;
  weatherDescription: string;
}

export interface LiveAirQualityData {
  usAqi: number;
  pm2_5: number;
  pm10: number;
  carbonMonoxide?: number;
  nitrogenDioxide?: number;
  ozone?: number;
  hourly: {
    time: string[];
    pm2_5: number[];
    usAqi: number[];
  };
}

export interface InversionTrapAnalysis {
  isTrapped: boolean;
  severity: 'None' | 'Moderate Trap' | 'Severe Thermal Inversion';
  title: string;
  explanation: string;
  dispersionRating: 'Optimal' | 'Sluggish' | 'Critically Trapped';
  solarDispersionWindow: string;
  groundCoolingFactor: string;
}

export interface AqiCategoryInfo {
  label: string;
  severity: 'good' | 'moderate' | 'unhealthySensitive' | 'unhealthy' | 'veryUnhealthy' | 'hazardous';
  colorClass: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeBg: string;
  glowColor: string;
  healthMessage: string;
  maskRecommendation: string;
}

export interface VisitAdvisoryItem {
  id: 'general' | 'children_seniors' | 'tourists' | 'outdoor_workers';
  groupName: string;
  verdict: 'Advisable' | 'Caution' | 'Not Advisable' | 'Strictly Avoid';
  verdictBadge: string;
  verdictColor: 'emerald' | 'amber' | 'crimson' | 'violet';
  summary: string;
  medicalRationale: string;
  safeWindow: string;
  keyAction: string;
}

export interface ResidentActionCard {
  id: string;
  category: 'routine' | 'iaq' | 'winter_swap';
  categoryTitle: string;
  title: string;
  subtitle: string;
  timingWindow: string;
  actionSteps: string[];
  scientificMechanism: string;
  personalHealthImpact: string;
  healthReductionPct: number;
  emissionReduction: string;
  co2SavedKg: number;
  badgeLabel: string;
}

export interface AdvisoryResponse {
  locationName: string;
  timestamp: string;
  source: 'gemini' | 'engine';
  inversion: InversionTrapAnalysis;
  verdicts: VisitAdvisoryItem[];
  actionCards: ResidentActionCard[];
  communityWhatsAppAlert: string;
  overallHealthRiskSummary: string;
}
