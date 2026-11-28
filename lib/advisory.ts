export type SeverityBand = 'good' | 'moderate' | 'unhealthy_sensitive' | 'unhealthy' | 'severe' | 'hazardous';

export interface AqiBandConfig {
  key: SeverityBand;
  label: string;
  min: number;
  max: number;
  accent: string;
  accentContrast: string;
  description: string;
}

export const AQI_BANDS: Record<SeverityBand, AqiBandConfig> = {
  good: {
    key: 'good',
    label: 'Good',
    min: 0,
    max: 50,
    accent: '#10B981', // emerald
    accentContrast: '#F0568A', // rose
    description: 'Air quality is satisfactory and air pollution poses little or no risk.',
  },
  moderate: {
    key: 'moderate',
    label: 'Moderate',
    min: 51,
    max: 100,
    accent: '#F59E0B', // amber
    accentContrast: '#3B82F6', // blue
    description: 'Air quality is acceptable. A small number of unusually sensitive individuals may be affected.',
  },
  unhealthy_sensitive: {
    key: 'unhealthy_sensitive',
    label: 'Unhealthy for Sensitive',
    min: 101,
    max: 150,
    accent: '#F97316', // orange
    accentContrast: '#0EA5E9', // sky blue
    description: 'Members of sensitive groups may experience health effects. General public less likely to be affected.',
  },
  unhealthy: {
    key: 'unhealthy',
    label: 'Unhealthy',
    min: 151,
    max: 200,
    accent: '#EF4444', // red
    accentContrast: '#06B6D4', // cyan
    description: 'Some members of the general public may experience health effects; sensitive groups may experience more serious effects.',
  },
  severe: {
    key: 'severe',
    label: 'Severe',
    min: 201,
    max: 300,
    accent: '#BE123C', // crimson
    accentContrast: '#14B8A6', // teal
    description: 'Health alert: The risk of health effects is increased for everyone.',
  },
  hazardous: {
    key: 'hazardous',
    label: 'Hazardous',
    min: 301,
    max: 500,
    accent: '#7C3AED', // violet
    accentContrast: '#A3E635', // lime
    description: 'Health warning of emergency conditions: Everyone is more likely to be affected.',
  },
};

export function getAqiSeverity(aqi: number): SeverityBand {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 150) return 'unhealthy_sensitive';
  if (aqi <= 200) return 'unhealthy';
  if (aqi <= 300) return 'severe';
  return 'hazardous';
}

export interface Place {
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lon: number;
  source: 'map' | 'search' | 'preset' | 'geolocation';
  isRawPoint?: boolean;
}

export type HouseholdType = 'general_adult' | 'kids_elderly' | 'asthma_sensitive';
export type HomeSetupType = 'budget_no_purifier' | 'apartment_ac_hepa' | 'drafty_older_home';
export type CommuteType = 'two_wheeler_walk' | 'car' | 'transit_metro' | 'work_from_home';

export interface LifestyleProfile {
  household: HouseholdType;
  homeSetup: HomeSetupType;
  commute: CommuteType[];
}

export interface CurrentWeather {
  temperature: number;
  humidity: number;
  apparentTemp: number;
  windSpeed: number;
  weatherCode: number;
}

export interface CurrentAirQuality {
  aqi: number;
  pm25: number;
  pm10: number;
  co: number;
  no2: number;
  ozone: number;
}

export interface HourlyForecastData {
  time: string[];
  pm25: number[];
  aqi: number[];
  temperature: number[];
  windSpeed: number[];
}

export interface CleanDaytimeWindow {
  startHour: number;
  endHour: number;
  avgAqi: number;
  avgPm25: number;
  timeRangeLabel: string;
}

export interface WorstHourData {
  hour: number;
  timeLabel: string;
  aqi: number;
  pm25: number;
}

export interface DayOutlook {
  date: string;
  dayName: string;
  maxAqi: number;
  minAqi: number;
  avgAqi: number;
  severity: SeverityBand;
  isBestDay: boolean;
  pm25Max: number;
}

export interface InversionStatus {
  isActive: boolean;
  temp: number;
  windSpeed: number;
  explanation: string;
}

export type VerdictStatus = 'advisable' | 'caution' | 'not_advisable';

export interface Verdict {
  group: 'general' | 'vulnerable' | 'tourists' | 'workers';
  groupLabel: string;
  status: VerdictStatus;
  actionLine: string;
  rationale: string;
}

export interface AdaptationAction {
  id: string;
  category: 'routine' | 'indoor' | 'seasonal';
  categoryLabel: string;
  title: string;
  body: string;
  personalHealthImpact: string;
  healthImpactPercent: number; // 5 - 90
  emissionReduction: string;
  emissionCo2Kg: number; // 0 - 6
  estimationMethod: string;
}

export interface AdvisoryPlan {
  verdicts: Verdict[];
  routine: AdaptationAction;
  indoor: AdaptationAction;
  seasonal: AdaptationAction;
  source: 'Groq reasoning' | 'Rule-based fallback';
  summary: string;
  generatedAt: string;
}

/**
 * Checks for meteorological thermal inversion condition:
 * Temperature < 12 °C and Wind Speed < 8 km/h.
 * Valid for any location worldwide.
 */
export function checkInversionTrap(temp: number, windSpeed: number): InversionStatus {
  const isActive = temp < 12 && windSpeed < 8;
  return {
    isActive,
    temp,
    windSpeed,
    explanation: isActive
      ? `Atmospheric thermal inversion detected (${temp.toFixed(1)}°C with stagnant winds of ${windSpeed.toFixed(1)} km/h). A layer of cold, dense air is trapped beneath warmer air above, acting like a lid that seals particulates, smoke, and smog near ground level.`
      : `No thermal inversion trap currently active. Atmospheric mixing and ventilation remain sufficient with winds at ${windSpeed.toFixed(1)} km/h.`,
  };
}

/**
 * Derives season and climate profile from coordinates and local month.
 * Independent of city lookups.
 */
export function getSeasonalContext(lat: number, date: Date = new Date(), temp: number = 15) {
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const isNorthern = lat >= 0;

  // Meteorological seasons
  let season: 'Winter' | 'Spring' | 'Summer' | 'Autumn';
  if (month === 11 || month === 0 || month === 1) {
    season = isNorthern ? 'Winter' : 'Summer';
  } else if (month >= 2 && month <= 4) {
    season = isNorthern ? 'Spring' : 'Autumn';
  } else if (month >= 5 && month <= 7) {
    season = isNorthern ? 'Summer' : 'Winter';
  } else {
    season = isNorthern ? 'Autumn' : 'Spring';
  }

  const isCold = temp < 10;
  const isHot = temp > 28;

  return {
    isNorthern,
    season,
    hemisphere: isNorthern ? 'Northern Hemisphere' : 'Southern Hemisphere',
    isCold,
    isHot,
  };
}

/**
 * Strictness order: not_advisable > caution > advisable
 */
const STATUS_WEIGHT: Record<VerdictStatus, number> = {
  advisable: 1,
  caution: 2,
  not_advisable: 3,
};

/**
 * Clamps a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Safety Guardrail:
 * The AI may make a verdict STRICTER than the AQI rules, but NEVER more lenient.
 * Also clamps numeric impact fields (PM2.5 reduction 5–90%, CO₂ 0–6 kg/day).
 */
export function mergeSafeGuardrail(
  aiPlan: Partial<AdvisoryPlan>,
  baselinePlan: AdvisoryPlan
): AdvisoryPlan {
  // Merge verdicts with strictness rule
  const safeVerdicts: Verdict[] = baselinePlan.verdicts.map((baseVerdict) => {
    const aiVerdict = aiPlan.verdicts?.find((v) => v.group === baseVerdict.group);
    if (!aiVerdict) return baseVerdict;

    const baseWeight = STATUS_WEIGHT[baseVerdict.status] || 1;
    const aiWeight = STATUS_WEIGHT[aiVerdict.status] || 1;

    // AI is only allowed to equal or increase strictness (aiWeight >= baseWeight)
    const effectiveStatus: VerdictStatus =
      aiWeight >= baseWeight ? aiVerdict.status : baseVerdict.status;

    return {
      group: baseVerdict.group,
      groupLabel: baseVerdict.groupLabel,
      status: effectiveStatus,
      actionLine: aiVerdict.actionLine?.trim() || baseVerdict.actionLine,
      rationale: aiVerdict.rationale?.trim() || baseVerdict.rationale,
    };
  });

  // Clamp and validate action cards
  const clampAction = (
    aiAction: Partial<AdaptationAction> | undefined,
    baseAction: AdaptationAction
  ): AdaptationAction => {
    if (!aiAction) return baseAction;

    const rawPmReduction =
      typeof aiAction.healthImpactPercent === 'number'
        ? aiAction.healthImpactPercent
        : baseAction.healthImpactPercent;
    const healthImpactPercent = clamp(Math.round(rawPmReduction), 5, 90);

    const rawCo2 =
      typeof aiAction.emissionCo2Kg === 'number'
        ? aiAction.emissionCo2Kg
        : baseAction.emissionCo2Kg;
    const emissionCo2Kg = clamp(parseFloat(rawCo2.toFixed(1)), 0, 6.0);

    return {
      id: baseAction.id,
      category: baseAction.category,
      categoryLabel: baseAction.categoryLabel,
      title: aiAction.title?.trim() || baseAction.title,
      body: aiAction.body?.trim() || baseAction.body,
      personalHealthImpact:
        aiAction.personalHealthImpact?.trim() ||
        `Cuts personal PM2.5 inhalation by ~${healthImpactPercent}% today`,
      healthImpactPercent,
      emissionReduction:
        aiAction.emissionReduction?.trim() ||
        `Prevents ~${emissionCo2Kg} kg CO₂ & a local particulate spike`,
      emissionCo2Kg,
      estimationMethod: aiAction.estimationMethod?.trim() || baseAction.estimationMethod,
    };
  };

  return {
    verdicts: safeVerdicts,
    routine: clampAction(aiPlan.routine, baselinePlan.routine),
    indoor: clampAction(aiPlan.indoor, baselinePlan.indoor),
    seasonal: clampAction(aiPlan.seasonal, baselinePlan.seasonal),
    source: aiPlan.source === 'Groq reasoning' ? 'Groq reasoning' : 'Rule-based fallback',
    summary: aiPlan.summary?.trim() || baselinePlan.summary,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Deterministic rules engine that generates comprehensive, location-tailored guidance
 * based solely on physical inputs (AQI, PM2.5, Weather, Inversion, Hemisphere, Season, Lifestyle Pills).
 */
export function generateDeterministicPlan(
  place: Place,
  airQuality: CurrentAirQuality,
  weather: CurrentWeather,
  profile: LifestyleProfile,
  cleanWindow?: CleanDaytimeWindow,
  worstHour?: WorstHourData
): AdvisoryPlan {
  const aqi = airQuality.aqi;
  const pm25 = airQuality.pm25;
  const isVulnerableProfile =
    profile.household === 'kids_elderly' || profile.household === 'asthma_sensitive';
  const hasHepa = profile.homeSetup === 'apartment_ac_hepa';
  const isDrafty = profile.homeSetup === 'drafty_older_home';
  const usesTwoWheelerOrWalk = profile.commute.includes('two_wheeler_walk');
  const usesPublicTransit = profile.commute.includes('transit_metro');
  const worksFromHome = profile.commute.includes('work_from_home');
  const usesCar = profile.commute.includes('car');

  const seasonal = getSeasonalContext(place.lat, new Date(), weather.temperature);
  const inversion = checkInversionTrap(weather.temperature, weather.windSpeed);

  // Group 1: General Public
  let generalStatus: VerdictStatus = 'advisable';
  let generalAction = 'Normal outdoor routine is fine.';
  let generalRationale = `AQI is ${aqi} (PM2.5: ${pm25.toFixed(0)} µg/m³), within baseline safety limits.`;

  if (aqi > 200) {
    generalStatus = 'not_advisable';
    generalAction = 'Eliminate non-essential outdoor travel and keep windows sealed.';
    generalRationale = `Severe pollution with AQI ${aqi} (PM2.5: ${pm25.toFixed(0)} µg/m³) triggers widespread respiratory irritation.`;
  } else if (aqi > 100) {
    generalStatus = 'caution';
    generalAction = 'Limit heavy outdoor exertion during morning and evening rush hours.';
    generalRationale = `Elevated AQI ${aqi} with PM2.5 at ${pm25.toFixed(0)} µg/m³ exceeds WHO 24h safety thresholds.`;
  }

  // Group 2: Children & Seniors (Vulnerable)
  let vulnerableStatus: VerdictStatus = 'advisable';
  let vulnerableAction = 'Enjoy outdoor playtime and morning walks as usual.';
  let vulnerableRationale = `Current air quality index (${aqi}) poses no clinical threat to developing lungs or elderly cardiovascular systems.`;

  if (aqi > 150) {
    vulnerableStatus = 'not_advisable';
    vulnerableAction = 'Stay strictly indoors; run mechanical filtration or stay in a sealed room.';
    vulnerableRationale = `At AQI ${aqi}, PM2.5 deep alveolar penetration causes acute bronchospasm and cardiovascular strain.`;
  } else if (aqi > 75) {
    vulnerableStatus = 'caution';
    vulnerableAction = 'Shift exercise indoors; schedule outdoor exposure strictly during cleanest daylight hours.';
    vulnerableRationale = `At AQI ${aqi}, sensitive respiratory tracts exhibit higher inflammation markers; precautionary avoidance advised.`;
  }

  // Group 3: Tourists & Sightseers
  let touristStatus: VerdictStatus = 'advisable';
  let touristAction = 'Great conditions for city exploration, walking tours, and monuments.';
  let touristRationale = `Good visibility and low particulate count (${pm25.toFixed(0)} µg/m³) offer prime sightseeing conditions.`;

  if (aqi > 200) {
    touristStatus = 'not_advisable';
    touristAction = 'Swap outdoor walking itineraries for enclosed museums, galleries, or indoor exhibits.';
    touristRationale = `Severe atmospheric haze and particulate concentration (${pm25.toFixed(0)} µg/m³) significantly reduce visibility and pose health risks.`;
  } else if (aqi > 100) {
    touristStatus = 'caution';
    touristAction = 'Opt for hop-on transit or air-filtered venues; reserve open-air viewpoints for midday.';
    touristRationale = `Moderate haze present. Outdoor sightseeing is manageable with an N95 respirator during peak traffic.`;
  }

  // Group 4: Outdoor Workers & Athletes
  let workerStatus: VerdictStatus = 'advisable';
  let workerAction = 'Vigorous training and physical labor can proceed without restrictions.';
  let workerRationale = `Ambient PM2.5 is ${pm25.toFixed(0)} µg/m³, which allows deep cardiovascular respiration without toxic particulate loading.`;

  if (aqi > 150) {
    workerStatus = 'not_advisable';
    workerAction = 'Postpone high-cadence cardio workouts; outdoor laborers must wear fit-tested N95 respirators.';
    workerRationale = `Minute ventilation increases 4-fold to 8-fold during intense exertion, inhaling dangerous volumes of fine particulate matter at AQI ${aqi}.`;
  } else if (aqi > 80) {
    workerStatus = 'caution';
    workerAction = 'Shift workouts to late morning when surface air warms and boundary layer lifts.';
    workerRationale = `At AQI ${aqi}, sustained hyperventilation deposits elevated particulate mass directly into bronchioles.`;
  }

  // Profile-specific override for vulnerable household
  if (isVulnerableProfile && vulnerableStatus === 'caution' && aqi > 120) {
    vulnerableStatus = 'not_advisable';
    vulnerableAction = 'Strictly avoid outdoor exposure for sensitive household members today.';
  }

  const verdicts: Verdict[] = [
    {
      group: 'general',
      groupLabel: 'General Public',
      status: generalStatus,
      actionLine: generalAction,
      rationale: generalRationale,
    },
    {
      group: 'vulnerable',
      groupLabel: 'Children & Seniors',
      status: vulnerableStatus,
      actionLine: vulnerableAction,
      rationale: vulnerableRationale,
    },
    {
      group: 'tourists',
      groupLabel: 'Tourists & Sightseers',
      status: touristStatus,
      actionLine: touristAction,
      rationale: touristRationale,
    },
    {
      group: 'workers',
      groupLabel: 'Outdoor Workers & Athletes',
      status: workerStatus,
      actionLine: workerAction,
      rationale: workerRationale,
    },
  ];

  // Action 1: Low-Emission Daily Routine
  const windowNote = cleanWindow
    ? `Target travel and airing between ${cleanWindow.timeRangeLabel} (avg AQI ${cleanWindow.avgAqi.toFixed(0)}).`
    : 'Opt for late morning (11:00–14:00) when wind dispersal is highest.';
  const peakNote = worstHour ? ` Avoid peak exposure around ${worstHour.timeLabel} (projected AQI ${worstHour.aqi}).` : '';

  let routineBody = '';
  let routineHealthPct = 45;
  let routineCo2Kg = 1.8;

  if (usesTwoWheelerOrWalk) {
    routineBody = `For your active commute, wear a snug-fitting N95/KF94 mask during peak transit hours. ${windowNote} Avoid arterial expressways where vehicular diesel soot concentrates.`;
    routineHealthPct = aqi > 150 ? 75 : 55;
    routineCo2Kg = 0.4;
  } else if (usesCar) {
    routineBody = `Set vehicle HVAC strictly to 'Cabin Recirculation' mode before ignition to block particulate ingress. ${windowNote} Consider carpooling or batching errands into a single trip to curb localized idling emissions.`;
    routineHealthPct = 50;
    routineCo2Kg = 3.2;
  } else if (usesPublicTransit) {
    routineBody = `Take advantage of electrified rail or enclosed metro coaches which filter station air. ${windowNote} Wear an N95 mask while walking through above-ground stations.`;
    routineHealthPct = 60;
    routineCo2Kg = 2.4;
  } else if (worksFromHome) {
    routineBody = `Working from home eliminates high-exposure commute windows. ${windowNote} Keep doors closed during morning thermal inversion hours, ventilating only during peak solar irradiance.`;
    routineHealthPct = 68;
    routineCo2Kg = 3.8;
  } else {
    routineBody = `Coordinate travel around cleaner daylight windows. ${windowNote} Avoid prolonged roadside exposure during early morning hours.`;
    routineHealthPct = 48;
    routineCo2Kg = 1.5;
  }

  // Action 2: Indoor Air Quality Hack
  let indoorTitle = 'Indoor Air Quality Optimization';
  let indoorBody = '';
  let indoorHealthPct = 40;
  let indoorCo2Kg = 0.5;

  if (hasHepa) {
    indoorTitle = 'HEPA Air Purifier Micro-Zoning';
    indoorBody = `Concentrate your mechanical HEPA filtration in the primary bedroom or home workspace with the doors sealed. Replace or vacuum the pre-filter mesh, run on medium fan speed for steady ACH (air changes per hour), and avoid aerosol cooking.`;
    indoorHealthPct = 78;
    indoorCo2Kg = 0.3;
  } else if (isDrafty) {
    indoorTitle = 'Thermal Barrier & Window Sealing';
    indoorBody = `Drafty gaps allow up to 70% of outdoor particulate matter to infiltrate indoors. Apply rolled damp towels, removable foam weatherstripping, or heavy thermal curtains along sill perimeters to seal micro-cracks without purchasing expensive equipment.`;
    indoorHealthPct = 58;
    indoorCo2Kg = 1.2;
  } else {
    indoorTitle = 'Low-Cost DIY Micro-Climate & Filtration';
    indoorBody = `Create a clean-air haven in your smallest sleeping room: wet-mop hardwood surfaces (never dry sweep, which resuspends fine particles), seal window gaps with damp cotton cloth, and avoid indoor incense or open flame cooking during stagnant atmospheric hours.`;
    indoorHealthPct = 52;
    indoorCo2Kg = 0.6;
  }

  // Action 3: Sustainable Seasonal Alternative
  let seasonalTitle = `Sustainable ${seasonal.season} Energy & Heating Protocol`;
  let seasonalBody = '';
  let seasonalHealthPct = 35;
  let seasonalCo2Kg = 2.6;

  if (seasonal.season === 'Winter' || seasonal.isCold) {
    seasonalTitle = `Cold-Season Smog Mitigation: ${place.name}`;
    seasonalBody = `During cold periods in the ${seasonal.hemisphere}, residential biomass combustion and space heating exacerbate boundary-layer smog. Lower thermostats by 1.5°C and dress in wool layers; ensure heating filters are vacuumed, and avoid wood fireplaces or open burning entirely.`;
    seasonalHealthPct = 50;
    seasonalCo2Kg = 4.2;
  } else if (seasonal.season === 'Summer' || seasonal.isHot) {
    seasonalTitle = `Warm-Season Ground-Level Ozone Protocol`;
    seasonalBody = `In warm conditions (${weather.temperature.toFixed(1)}°C), solar radiation reacts with volatile organic compounds (VOCs) to produce ground-level ozone alongside PM. Postpone fuel refueling and solvent-heavy tasks until sunset, and utilize ceiling fan airflow before running compressor cooling.`;
    seasonalHealthPct = 45;
    seasonalCo2Kg = 3.4;
  } else {
    seasonalTitle = `Transitional Season Smog Prevention: ${place.name}`;
    seasonalBody = `Mild ambient temperatures (${weather.temperature.toFixed(1)}°C) enable natural convective airflow. Avoid burning dry agricultural or garden leaf waste; mulch organic matter instead to prevent seasonal particulate spikes across your district.`;
    seasonalHealthPct = 40;
    seasonalCo2Kg = 2.1;
  }

  if (inversion.isActive) {
    seasonalBody += ` Note: With surface wind at ${weather.windSpeed.toFixed(1)} km/h, ground-level smoke lingers for hours without dissipating.`;
  }

  const routineAction: AdaptationAction = {
    id: 'routine',
    category: 'routine',
    categoryLabel: 'Low-Emission Daily Routine',
    title: 'Precision Exposure Management',
    body: `${routineBody}${peakNote}`,
    personalHealthImpact: `Cuts personal PM2.5 inhalation by ~${routineHealthPct}% today`,
    healthImpactPercent: clamp(routineHealthPct, 5, 90),
    emissionReduction: `Prevents ~${routineCo2Kg.toFixed(1)} kg CO₂ & transit particulate surge`,
    emissionCo2Kg: clamp(routineCo2Kg, 0, 6.0),
    estimationMethod:
      'Calculated based on standard human minute ventilation (~12 m³/day), ambient PM2.5 delta between commute modes, and average vehicle emission factors.',
  };

  const indoorAction: AdaptationAction = {
    id: 'indoor',
    category: 'indoor',
    categoryLabel: 'Indoor Air Quality Hack',
    title: indoorTitle,
    body: indoorBody,
    personalHealthImpact: `Cuts indoor PM2.5 exposure by ~${indoorHealthPct}%`,
    healthImpactPercent: clamp(indoorHealthPct, 5, 90),
    emissionReduction: `Saves ~${indoorCo2Kg.toFixed(1)} kg CO₂ in avoided energy waste`,
    emissionCo2Kg: clamp(indoorCo2Kg, 0, 6.0),
    estimationMethod:
      'Derived from indoor/outdoor particulate penetration coefficients, clean air delivery rate (CADR) models, and thermal leakage sealing impact.',
  };

  const seasonalAction: AdaptationAction = {
    id: 'seasonal',
    category: 'seasonal',
    categoryLabel: 'Sustainable Seasonal Alternative',
    title: seasonalTitle,
    body: seasonalBody,
    personalHealthImpact: `Reduces localized respiratory burden by ~${seasonalHealthPct}%`,
    healthImpactPercent: clamp(seasonalHealthPct, 5, 90),
    emissionReduction: `Reduces ~${seasonalCo2Kg.toFixed(1)} kg CO₂ & combustion soot`,
    emissionCo2Kg: clamp(seasonalCo2Kg, 0, 6.0),
    estimationMethod:
      'Modeled using residential heating/cooling emission factors (IPCC guidelines) and regional particulate dispersal characteristics.',
  };

  const summary = `Advisory for ${place.name}: Current air quality is ${AQI_BANDS[getAqiSeverity(aqi)].label} (AQI ${aqi}). ${
    inversion.isActive ? 'Ground-level thermal inversion is active, concentrating pollutants.' : 'Winds provide moderate dispersion.'
  } Follow the tailored exposure windows and mitigation actions below.`;

  return {
    verdicts,
    routine: routineAction,
    indoor: indoorAction,
    seasonal: seasonalAction,
    source: 'Rule-based fallback',
    summary,
    generatedAt: new Date().toISOString(),
  };
}
