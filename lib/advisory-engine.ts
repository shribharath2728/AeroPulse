import {
  AdvisoryResponse,
  CityLocation,
  InversionTrapAnalysis,
  LifestyleProfile,
  LiveAirQualityData,
  LiveWeatherData,
  ResidentActionCard,
  VisitAdvisoryItem,
} from "@/types/aeropulse";
import { calculateInversionTrap } from "./open-meteo";

export function generateDeterministicAdvisory(
  location: CityLocation,
  weather: LiveWeatherData,
  airQuality: LiveAirQualityData,
  profile: LifestyleProfile
): AdvisoryResponse {
  const aqi = airQuality.usAqi;
  const pm25 = airQuality.pm2_5;
  const inversion = calculateInversionTrap(weather, airQuality);

  // Group Verdicts
  const verdicts: VisitAdvisoryItem[] = [];

  // 1. General Adults
  if (aqi <= 50) {
    verdicts.push({
      id: "general",
      groupName: "General Public & Healthy Adults",
      verdict: "Advisable",
      verdictBadge: "Clear Air — No Restrictions",
      verdictColor: "emerald",
      summary: "Atmospheric particulate levels are within clean baseline thresholds.",
      medicalRationale: "Ambient PM2.5 poses negligible oxidative stress to alveolar tissues. Normal oxygen transport is maintained.",
      safeWindow: "All Day (24 hrs)",
      keyAction: "Maintain standard outdoor fitness and recreational routines.",
    });
  } else if (aqi <= 100) {
    verdicts.push({
      id: "general",
      groupName: "General Public & Healthy Adults",
      verdict: "Advisable",
      verdictBadge: "Advisable with Awareness",
      verdictColor: "amber",
      summary: "Acceptable ambient air with mild seasonal particulate haze.",
      medicalRationale: "Occasional minor throat dryness or eye irritation during peak road congestion.",
      safeWindow: "10:00 AM – 6:00 PM",
      keyAction: "Hydrate actively and avoid prolonged unventilated idling in traffic.",
    });
  } else if (aqi <= 200) {
    verdicts.push({
      id: "general",
      groupName: "General Public & Healthy Adults",
      verdict: "Caution",
      verdictBadge: "Advisable with N95 Mask",
      verdictColor: "amber",
      summary: `PM2.5 concentration is ${pm25} µg/m³. Limit direct unmasked exposure to under 45 minutes.`,
      medicalRationale: "Inhaled micro-particulates bypass nasal cilia and penetrate bronchus walls, triggering elevated systemic inflammation.",
      safeWindow: "1:00 PM – 3:30 PM (Midday Solar Mixing)",
      keyAction: "Wear a certified N95/FFP2 respirator with tight nasal pinch whenever outside.",
    });
  } else {
    verdicts.push({
      id: "general",
      groupName: "General Public & Healthy Adults",
      verdict: "Strictly Avoid",
      verdictBadge: "Strictly Avoid Non-Essential Outings",
      verdictColor: "violet",
      summary: `Emergency smog load (AQI ${aqi}, PM2.5 ${pm25} µg/m³). Outdoor exposure equivalent to passive heavy smoking.`,
      medicalRationale: "Micro-particulates cross the alveolar-capillary barrier into the bloodstream, precipitating vascular constriction and acute platelet activation.",
      safeWindow: "Emergency outings only during 1:30 PM – 3:00 PM",
      keyAction: "Keep all exterior doors sealed; run indoor recirculation and wear dual-valve N95 if transit is unavoidable.",
    });
  }

  // 2. Children & Senior Citizens
  if (aqi <= 50) {
    verdicts.push({
      id: "children_seniors",
      groupName: "Children & Senior Citizens",
      verdict: "Advisable",
      verdictBadge: "Safe for Outdoor Play & Walks",
      verdictColor: "emerald",
      summary: "Healthy air for school sports, park strolls, and infant strollers.",
      medicalRationale: "Pediatric respiratory tree and elderly cardiac vessels experience zero inflammatory surcharge.",
      safeWindow: "8:00 AM – 5:30 PM",
      keyAction: "Enjoy outdoor park activities and morning sunshine.",
    });
  } else if (aqi <= 100) {
    verdicts.push({
      id: "children_seniors",
      groupName: "Children & Senior Citizens",
      verdict: "Caution",
      verdictBadge: "Moderate Outdoor Play Allowed",
      verdictColor: "amber",
      summary: "Slight particulate haze. Sensitive kids may cough after prolonged running.",
      medicalRationale: "Children breathe 50% more air per pound of body weight than adults, slightly multiplying deposition.",
      safeWindow: "11:00 AM – 4:30 PM",
      keyAction: "Shift intensive sports to midday and keep quick-relief inhalers on standby if asthmatic.",
    });
  } else if (aqi <= 200) {
    verdicts.push({
      id: "children_seniors",
      groupName: "Children & Senior Citizens",
      verdict: "Not Advisable",
      verdictBadge: "Not Advisable — High Irritation Risk",
      verdictColor: "crimson",
      summary: "Cancel open-air school assemblies and senior morning walks.",
      medicalRationale: "Causes acute bronchial hyperactivity in children and blood pressure spikes in seniors due to endothelial stress.",
      safeWindow: "Indoor play only; brief garden stroll 1:30 PM – 2:30 PM",
      keyAction: "Close classroom and bedroom windows; substitute morning walks with indoor stretching.",
    });
  } else {
    verdicts.push({
      id: "children_seniors",
      groupName: "Children & Senior Citizens",
      verdict: "Strictly Avoid",
      verdictBadge: "Severe Pediatric & Geriatric Hazard",
      verdictColor: "violet",
      summary: "Absolute indoor shelter advisory. High risk of acute respiratory distress and cardiac events.",
      medicalRationale: "Ultrafine particulates (PM0.1 and PM2.5) cause acute alveolar damage, bronchiolitis flare-ups, and severe arrhythmia triggers.",
      safeWindow: "Zero outdoor window recommended",
      keyAction: "Create a sealed 'Clean Air Sanctuary' room indoors with continuous air purifiers or moist sheet barriers.",
    });
  }

  // 3. Tourists & Sightseers
  if (aqi <= 100) {
    verdicts.push({
      id: "tourists",
      groupName: "Tourists & Sightseers",
      verdict: "Advisable",
      verdictBadge: "Prime Sightseeing Conditions",
      verdictColor: "emerald",
      summary: "Clear panoramic visibility across monuments, city viewpoints, and open-top tours.",
      medicalRationale: "Low ambient extinction coefficient; unhindered visual horizon and clean breathing conditions.",
      safeWindow: "Sunrise to Sunset",
      keyAction: "Proceed with all architectural walking tours, bazaars, and photography itineraries.",
    });
  } else if (aqi <= 200) {
    verdicts.push({
      id: "tourists",
      groupName: "Tourists & Sightseers",
      verdict: "Caution",
      verdictBadge: "Reschedule Open-Air Monuments",
      verdictColor: "amber",
      summary: "Smog haze restricts distant horizon views. Outdoor walking tours will cause eye stinging and fatigue.",
      medicalRationale: "Photochemical smog and sulfur aerosols cause conjunctival redness and rapid vocal cord fatigue.",
      safeWindow: "12:30 PM – 3:30 PM (When smog lift occurs)",
      keyAction: "Prioritize enclosed museums, art galleries, and heritage craft centers during morning & dusk hours.",
    });
  } else {
    verdicts.push({
      id: "tourists",
      groupName: "Tourists & Sightseers",
      verdict: "Not Advisable",
      verdictBadge: "Reschedule Itinerary to Indoor Venues",
      verdictColor: "crimson",
      summary: "Heavy toxic fog obscures visibility to under 400m. Outdoor monuments create severe respiratory discomfort.",
      medicalRationale: "Dense combustion particulates and heavy polycyclic aromatic hydrocarbons trigger acute traveler bronchitis.",
      safeWindow: "Enclosed heritage centres only; avoid exposed rooftop observation decks",
      keyAction: "Utilize metro rail instead of open auto-rickshaws; wear N95 respirators between transit hubs.",
    });
  }

  // 4. Outdoor Workers & Athletes
  if (aqi <= 50) {
    verdicts.push({
      id: "outdoor_workers",
      groupName: "Outdoor Workers & Athletes",
      verdict: "Advisable",
      verdictBadge: "Full Training & Field Work Approved",
      verdictColor: "emerald",
      summary: "High VO2-max workouts, marathons, and continuous construction shifts are fully safe.",
      medicalRationale: "Maximal lung tidal volume without oxidative cytotoxic penalty. Excellent pulmonary clearance.",
      safeWindow: "5:30 AM – 8:30 PM",
      keyAction: "Full endurance and heavy labor permitted with normal hydration.",
    });
  } else if (aqi <= 100) {
    verdicts.push({
      id: "outdoor_workers",
      groupName: "Outdoor Workers & Athletes",
      verdict: "Caution",
      verdictBadge: "Moderate Training Precautions",
      verdictColor: "amber",
      summary: "Move high-intensity sprint or tempo sessions away from arterial highways.",
      medicalRationale: "Cardio exercise increases ventilation rate 10x, accelerating deep airway particulate impaction.",
      safeWindow: "10:30 AM – 4:30 PM",
      keyAction: "Train in urban parks with thick canopy or shift to indoor treadmill sessions.",
    });
  } else if (aqi <= 200) {
    verdicts.push({
      id: "outdoor_workers",
      groupName: "Outdoor Workers & Athletes",
      verdict: "Not Advisable",
      verdictBadge: "Cancel Strenuous Cardio Outdoors",
      verdictColor: "crimson",
      summary: "Avoid high-pulse cardiovascular running or cycling. Construction crews require mandatory N95 masks.",
      medicalRationale: "Deep mouth-breathing bypasses upper airway filters, dumping 12,000+ micrograms of PM2.5 directly into lung bronchioles per hour.",
      safeWindow: "Shift minimal activity to 1:00 PM – 3:30 PM dispersion window",
      keyAction: "Employers must rotate outdoor laborers to shaded breaks every 45 mins; athletes switch 100% to indoor gyms.",
    });
  } else {
    verdicts.push({
      id: "outdoor_workers",
      groupName: "Outdoor Workers & Athletes",
      verdict: "Strictly Avoid",
      verdictBadge: "Critical Cardiac & Pulmonary Risk",
      verdictColor: "violet",
      summary: "Strenuous outdoor exertion is hazardous to cardiovascular life safety.",
      medicalRationale: "Exercising in AQI 250+ precipitates acute arterial stiffness, carotid vasoconstriction, and dramatic surge in troponin biomarkers.",
      safeWindow: "No safe outdoor exercise window exists today",
      keyAction: "Mandatory stop-work advisory for unmasked exterior manual labor; strictly zero outdoor running or cycling.",
    });
  }

  // Resident Action Cards (Customized to profile pills)
  const actionCards: ResidentActionCard[] = [];

  // Card 1: Low-Emission Daily Routine
  let routineTitle = "Diurnal Shift & Commute Shielding";
  let routineSubtitle = `Customized for ${location.name}'s diurnal inversion curve`;
  let routineWindow = "1:00 PM – 3:45 PM (Solar Mixing Peak)";
  let routineSteps: string[] = [];
  let routineHealthImpact = "Cuts personal PM2.5 inhalation by ~62% today";
  let routineHealthPct = 62;
  let routineEmission = "Prevents ~2.4 kg CO₂ & localized exhaust surge";
  let routineCo2 = 2.4;

  if (profile.commute === "two_wheeler_walk") {
    routineTitle = "Biker & Pedestrian Plume Avoidance Protocol";
    routineSubtitle = "Shielding against ground-level tailpipe & resuspension zone";
    routineWindow = "Avoid 7:30 AM–10:30 AM & 6:00 PM–9:00 PM traffic peaks";
    routineSteps = [
      "Wear a dual-seal N95 respirator under helmet strap; do not use basic cotton bandanas (they filter < 15% PM2.5).",
      "Avoid idling directly behind diesel trucks or old buses at signals—stay 15 feet back or shut engine.",
      "Reroute journey through inner residential streets or park boulevards to escape the arterial 8-lane particulate plume.",
    ];
    routineHealthImpact = "Cuts acute roadside particulate exposure by 74%";
    routineHealthPct = 74;
    routineEmission = "Reduces idling fuel waste by 0.6L (~1.4 kg CO₂ saved)";
    routineCo2 = 1.4;
  } else if (profile.commute === "car") {
    routineTitle = "Cabin Air Recirculation & Staggered Departure";
    routineSubtitle = "Preventing external smog ingestion into vehicle cabin";
    routineWindow = "Commute before 7:45 AM or after 10:15 AM";
    routineSteps = [
      "Switch vehicle HVAC button strictly to 'Internal Recirculation Mode' (loop arrow) before entering congested ring roads.",
      "Check or replace cabin air filter with an activated carbon / PM2.5 pollen grade filter element.",
      "Pool rides with 2 colleagues or carpool today to eliminate 1 cold-start exhaust cycle.",
    ];
    routineHealthImpact = "Reduces in-cabin toxic PM2.5 by ~68% compared to fresh-air mode";
    routineHealthPct = 68;
    routineEmission = "Prevents ~3.8 kg CO₂ via single-vehicle trip consolidation";
    routineCo2 = 3.8;
  } else if (profile.commute === "transit_metro") {
    routineTitle = "Underground Air Shielding & Rapid Transfer";
    routineSubtitle = "Utilizing sealed metro transit corridors during peak smog hours";
    routineWindow = "Utilize rapid transit lines between 8:00 AM – 10:30 AM";
    routineSteps = [
      "Use underground subway/metro concourses where central filtration drops PM2.5 to under 45 µg/m³.",
      "Don N95 mask during last-mile walking connection from station exit to workplace entrance.",
      "Stagger station exit by 15 minutes to avoid surface-level bus exhaust idling queues.",
    ];
    routineHealthImpact = "Lowers aggregate daily respiratory dose by ~58%";
    routineHealthPct = 58;
    routineEmission = "Saves ~4.2 kg CO₂ vs single-occupant private vehicle";
    routineCo2 = 4.2;
  } else {
    // WFH
    routineTitle = "Zero-Commute Home Buffer Routine";
    routineSubtitle = "Leveraging remote work to eliminate peak ambient exposure";
    routineWindow = "Indoor focused hours: 8:00 AM – 5:30 PM";
    routineSteps = [
      "Eliminate 100% of vehicular cold-start emissions by remaining stationed at home workstation.",
      "Postpone outdoor grocery errands until the 1:30 PM–3:00 PM solar dispersion window.",
      "Conduct brief low-impact aerobic stretches indoors to preserve lung function without deep ventilation.",
    ];
    routineHealthImpact = "Cuts total outdoor respiratory intake by 88% today";
    routineHealthPct = 88;
    routineEmission = "Eliminates ~5.1 kg vehicular CO₂ emissions entirely";
    routineCo2 = 5.1;
  }

  actionCards.push({
    id: "card-routine",
    category: "routine",
    categoryTitle: "Low-Emission Daily Routine",
    title: routineTitle,
    subtitle: routineSubtitle,
    timingWindow: routineWindow,
    actionSteps: routineSteps,
    scientificMechanism:
      "Cold-start vehicle emissions emit 4x higher carbon monoxide and unburnt hydrocarbons during the first 5 minutes. Shifting commute windows and utilizing cabin recirculation stops ultrafine particles from entering alveoli.",
    personalHealthImpact: routineHealthImpact,
    healthReductionPct: routineHealthPct,
    emissionReduction: routineEmission,
    co2SavedKg: routineCo2,
    badgeLabel: "Commute & Schedule Shield",
  });

  // Card 2: Indoor Air Quality (IAQ) Hack
  let iaqTitle = "Smart Indoor Air Management";
  let iaqSubtitle = "Optimized for your selected home setup";
  let iaqWindow = "Ventilate only 1:30 PM – 3:30 PM; seal all night";
  let iaqSteps: string[] = [];
  let iaqHealthImpact = "Lowers indoor PM2.5 accumulation by ~54%";
  let iaqHealthPct = 54;
  let iaqEmission = "Saves 1.8 kWh HVAC power (~1.5 kg CO₂)";
  let iaqCo2 = 1.5;

  if (profile.homeSetup === "budget_no_purifier") {
    iaqTitle = "Budget Non-Electric IAQ Defense System";
    iaqSubtitle = "Low-cost mechanical sealing & particle deposition tactics";
    iaqWindow = "Open windows strictly between 1:15 PM – 3:15 PM only";
    iaqSteps = [
      "Place rolled damp microfiber towels along the base of entry doors and balcony threshold gaps to catch settling soot.",
      "Perform wet-mopping twice daily instead of dry sweeping (dry sweeping re-suspends settled PM10/PM2.5 into breathing air for 3 hours).",
      "Avoid lighting mosquito coils, agarbatti/incense, or unvented gas heaters indoors, which generate indoor PM2.5 > 350 µg/m³.",
      "Hang a damp, clean bedsheet near the primary window gap to act as a passive particulate impingement filter.",
    ];
    iaqHealthImpact = "Cuts indoor particulate re-suspension by ~61% without electricity";
    iaqHealthPct = 61;
    iaqEmission = "Zero electric footprint; prevents 2.0 kg CO₂ from unnecessary high-load heaters";
    iaqCo2 = 2.0;
  } else if (profile.homeSetup === "apartment_hepa") {
    iaqTitle = "HEPA Staging & Clean Air Sanctuary Protocol";
    iaqSubtitle = "Maximizing CADR (Clean Air Delivery Rate) efficiency";
    iaqWindow = "Continuous Auto-Mode; boost during cooking";
    iaqSteps = [
      "Position the HEPA purifier at least 1 meter away from walls and avoid placing it right next to open windows.",
      "Concentrate purifiers in the primary bedroom 1 hour prior to sleep, creating a true sub-15 µg/m³ clean zone for overnight lung recovery.",
      "Operate kitchen range hood exhaust with kitchen doors closed while cooking to prevent cooking vapor aerosolization.",
      "Check pre-filter mesh for lint build-up every 14 days to preserve brushless motor airflow.",
    ];
    iaqHealthImpact = "Maintains bedroom PM2.5 below 12 µg/m³ (WHO target guideline)";
    iaqHealthPct = 82;
    iaqEmission = "Optimizes purifier CADR by 22%, saving 0.9 kWh/day (~0.7 kg CO₂)";
    iaqCo2 = 0.7;
  } else {
    // Drafty / Older Home
    iaqTitle = "Draft Infiltration Proofing & Zone Containment";
    iaqSubtitle = "Eliminating convective air leakages across aging window frames";
    iaqWindow = "Seal all outer perimeter sashes before 5:00 PM";
    iaqSteps = [
      "Apply removable weather-stripping foam or silicone tape along loose wooden window sash crevices.",
      "Hang heavy thermal or velvet curtains across old windows; keep them drawn to create a dead-air insulation blanket.",
      "Designate a single tightly sealable interior room as the 'Core Air Haven' and run an auxiliary fan with a taped MERV-13 filter (Corsi-Rosenthal box).",
      "Keep internal bathroom and kitchen ventilation flaps closed when external winds pick up.",
    ];
    iaqHealthImpact = "Halves exterior smog penetration rate through structural cracks (55% reduction)";
    iaqHealthPct = 55;
    iaqEmission = "Reduces room heating energy losses by 28% (~2.2 kg CO₂ saved)";
    iaqCo2 = 2.2;
  }

  actionCards.push({
    id: "card-iaq",
    category: "iaq",
    categoryTitle: "Indoor Air Quality (IAQ) Hack",
    title: iaqTitle,
    subtitle: iaqSubtitle,
    timingWindow: iaqWindow,
    actionSteps: iaqSteps,
    scientificMechanism:
      "Indoor air exchange rates in unsealed apartments can replace 70% of indoor air with polluted ambient air within 45 minutes. Mechanical sealing and wet mopping prevent re-suspension and reduce alveolar particulate burdens during nocturnal rest.",
    personalHealthImpact: iaqHealthImpact,
    healthReductionPct: iaqHealthPct,
    emissionReduction: iaqEmission,
    co2SavedKg: iaqCo2,
    badgeLabel: "Home Lung Defense",
  });

  // Card 3: Sustainable Winter Alternative
  let swapTitle = "Clean Winter Heating & Neighborhood Bio-Safety";
  let swapSubtitle = "Replacing high-particulate winter practices with clean swaps";
  let swapWindow = "Evening & Night (6:00 PM – 11:00 PM)";
  let swapSteps: string[] = [
    "Swap wood/coal charcoal fires with electric oil-filled radiators or ceramic infrared heaters (eliminates toxic black carbon soot).",
    "Replace open garden/leaf burning with dry mulch bagging or neighborhood compost pits (open leaf burning generates carcinogenic PAHs).",
    "Consolidate winter delivery orders into single weekly parcels to curb diesel last-mile delivery van mileage.",
  ];
  let swapHealthImpact = "Eliminates immediate exposure to concentrated toxic smoke plumes";
  let swapHealthPct = 70;
  let swapEmission = "Prevents ~4.6 kg CO₂ & 180g of black carbon particulate mass";
  let swapCo2 = 4.6;

  if (profile.household === "asthma_respiratory") {
    swapTitle = "Medical-Grade Respiratory Shield & Clean Warming";
    swapSubtitle = "Guarding hyper-reactive airways against temperature-drop bronchospasm";
    swapWindow = "Nighttime temperature drop (8:00 PM – 7:00 AM)";
    swapSteps = [
      "Pre-warm breathing air when transitioning outside by wearing an N95 mask or soft silk scarf across mouth and nose (prevents cold-air induced airway constriction).",
      "Avoid steam vaporizers with essential oils or menthol, which can inflame bronchial mucosal linings during high smog episodes.",
      "Switch to radiant heating or heated mattress pads instead of blower fans that circulate dried particulate dust.",
    ];
    swapHealthImpact = "Decreases risk of acute nocturnal asthma attack by ~75%";
    swapHealthPct = 75;
    swapEmission = "Reduces whole-house electric heater draw by 35% (~3.1 kg CO₂ saved)";
    swapCo2 = 3.1;
  } else if (profile.household === "kids_elderly") {
    swapTitle = "Gentle Pediatric & Senior Winter Protection";
    swapSubtitle = "Zero-combustion indoor warmth and cardiovascular preservation";
    swapWindow = "Morning dawn & post-dusk hours";
    swapSteps = [
      "Layer thermal woolen inner-wear and fleece socks rather than running high-temperature dry fan blowers (which desiccate airway mucus).",
      "Serve warm fluids and ginger-turmeric infusions to maintain mucosal hydration and support natural cilia clearance.",
      "Replace kerosene space heaters or coal embers strictly with clean convection or electric oil radiators.",
    ];
    swapHealthImpact = "Protects underdeveloped pediatric pulmonary cilia and stabilizes elderly blood pressure";
    swapHealthPct = 68;
    swapEmission = "Averts ~3.5 kg CO₂ and hazardous indoor carbon monoxide emissions";
    swapCo2 = 3.5;
  }

  actionCards.push({
    id: "card-swap",
    category: "winter_swap",
    categoryTitle: "Sustainable Winter Alternative",
    title: swapTitle,
    subtitle: swapSubtitle,
    timingWindow: swapWindow,
    actionSteps: swapSteps,
    scientificMechanism:
      "Biomass burning and coal embers generate high concentrations of polycyclic aromatic hydrocarbons (PAHs) and ultrafine black carbon. Clean electric swaps combined with mucosal hydration safeguard the vascular endothelium.",
    personalHealthImpact: swapHealthImpact,
    healthReductionPct: swapHealthPct,
    emissionReduction: swapEmission,
    co2SavedKg: swapCo2,
    badgeLabel: "Clean Heating & Safety",
  });

  // Community WhatsApp Alert
  const severityWord = aqi > 250 ? "EMERGENCY" : aqi > 150 ? "CRITICAL" : aqi > 100 ? "UNHEALTHY" : "MODERATE";
  const communityWhatsAppAlert = `🚨 *AeroPulse Winter Smog Bulletin: ${location.name.toUpperCase()}* 🚨
📅 *Date:* ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
⚠️ *Air Quality Status:* ${severityWord} (US AQI: ${aqi} | PM2.5: ${pm25} µg/m³)
🌡️ *Weather:* ${weather.temperature}°C, Humidity ${weather.relativeHumidity}%, Wind ${weather.windSpeed} km/h
${inversion.isTrapped ? `🧊 *Thermal Inversion Alert:* Low winds are trapping smog close to street level.` : `🍃 *Dispersion:* Moderate air circulation.`}

🛑 *Immediate Community Guidance:*
• *Vulnerable Groups:* Children, seniors & asthma patients must avoid morning outdoor walks.
• *Ventilation Window:* Open windows ONLY between 1:00 PM – 3:30 PM (midday solar dispersion).
• *Commuters:* Wear certified N95 masks; switch car AC to "Internal Recirculation".
• *Zero Burning:* Strictly avoid burning leaves, waste, or charcoal. Wet-mop floors instead of dry sweeping.

📲 *Generated by AeroPulse Community Advisory Engine.* Share with your building or neighborhood group to protect our collective lungs!`;

  const overallHealthRiskSummary =
    aqi > 200
      ? `Severe smog conditions detected across ${location.name}. Atmospheric boundary layer inversion is restricting particulate dispersion. Immediate residential precautions and N95 masking are essential.`
      : aqi > 100
      ? `Elevated seasonal particulate haze in ${location.name}. Vulnerable populations should restrict prolonged exertion and adhere to optimized midday ventilation windows.`
      : `Relatively clean air conditions in ${location.name}. Air quality is favorable for standard outdoor and indoor activities.`;

  return {
    locationName: `${location.name}${location.country ? ", " + location.country : ""}`,
    timestamp: new Date().toISOString(),
    source: "engine",
    inversion,
    verdicts,
    actionCards,
    communityWhatsAppAlert,
    overallHealthRiskSummary,
  };
}

export async function generateGeminiAdvisory(
  location: CityLocation,
  weather: LiveWeatherData,
  airQuality: LiveAirQualityData,
  profile: LifestyleProfile,
  apiKey?: string
): Promise<AdvisoryResponse> {
  const finalApiKey = apiKey || process.env.GEMINI_API_KEY;

  if (!finalApiKey || finalApiKey.trim().length === 0) {
    return generateDeterministicAdvisory(location, weather, airQuality, profile);
  }

  const inversion = calculateInversionTrap(weather, airQuality);

  const prompt = `You are AeroPulse, an automated atmospheric health and environmental epidemiology reasoning engine.
Analyze the live meteorological and air quality conditions for ${location.name}, ${location.country}:
- US AQI: ${airQuality.usAqi}
- PM2.5: ${airQuality.pm2_5} µg/m³
- PM10: ${airQuality.pm10} µg/m³
- Temperature: ${weather.temperature}°C
- Humidity: ${weather.relativeHumidity}%
- Wind Speed: ${weather.windSpeed} km/h
- Inversion Status: ${inversion.severity} (Trapped: ${inversion.isTrapped})

User Lifestyle & Demographic Profile:
- Household: ${profile.household} (e.g. General Adult, Kids & Elderly, or Asthma / Respiratory Sensitive)
- Home Setup: ${profile.homeSetup} (e.g. Budget / No Purifier, Apartment with AC / HEPA, or Drafty / Older Home)
- Daily Commute: ${profile.commute} (e.g. Two-Wheeler / Walk, Car, Public Transit / Metro, or Work From Home)

Return a strictly valid JSON object matching this TypeScript interface without markdown wrappers or other commentary:
{
  "locationName": "${location.name}, ${location.country}",
  "overallHealthRiskSummary": "string (concise 2-sentence clinical and atmospheric summary)",
  "verdicts": [
    {
      "id": "general",
      "groupName": "General Public & Healthy Adults",
      "verdict": "Advisable" | "Caution" | "Not Advisable" | "Strictly Avoid",
      "verdictBadge": "string",
      "verdictColor": "emerald" | "amber" | "crimson" | "violet",
      "summary": "string",
      "medicalRationale": "string",
      "safeWindow": "string",
      "keyAction": "string"
    },
    {
      "id": "children_seniors",
      "groupName": "Children & Senior Citizens",
      "verdict": "Advisable" | "Caution" | "Not Advisable" | "Strictly Avoid",
      "verdictBadge": "string",
      "verdictColor": "emerald" | "amber" | "crimson" | "violet",
      "summary": "string",
      "medicalRationale": "string",
      "safeWindow": "string",
      "keyAction": "string"
    },
    {
      "id": "tourists",
      "groupName": "Tourists & Sightseers",
      "verdict": "Advisable" | "Caution" | "Not Advisable" | "Strictly Avoid",
      "verdictBadge": "string",
      "verdictColor": "emerald" | "amber" | "crimson" | "violet",
      "summary": "string",
      "medicalRationale": "string",
      "safeWindow": "string",
      "keyAction": "string"
    },
    {
      "id": "outdoor_workers",
      "groupName": "Outdoor Workers & Athletes",
      "verdict": "Advisable" | "Caution" | "Not Advisable" | "Strictly Avoid",
      "verdictBadge": "string",
      "verdictColor": "emerald" | "amber" | "crimson" | "violet",
      "summary": "string",
      "medicalRationale": "string",
      "safeWindow": "string",
      "keyAction": "string"
    }
  ],
  "actionCards": [
    {
      "id": "card-routine",
      "category": "routine",
      "categoryTitle": "Low-Emission Daily Routine",
      "title": "string",
      "subtitle": "string",
      "timingWindow": "string",
      "actionSteps": ["string", "string", "string"],
      "scientificMechanism": "string",
      "personalHealthImpact": "string",
      "healthReductionPct": number,
      "emissionReduction": "string",
      "co2SavedKg": number,
      "badgeLabel": "string"
    },
    {
      "id": "card-iaq",
      "category": "iaq",
      "categoryTitle": "Indoor Air Quality (IAQ) Hack",
      "title": "string",
      "subtitle": "string",
      "timingWindow": "string",
      "actionSteps": ["string", "string", "string"],
      "scientificMechanism": "string",
      "personalHealthImpact": "string",
      "healthReductionPct": number,
      "emissionReduction": "string",
      "co2SavedKg": number,
      "badgeLabel": "string"
    },
    {
      "id": "card-swap",
      "category": "winter_swap",
      "categoryTitle": "Sustainable Winter Alternative",
      "title": "string",
      "subtitle": "string",
      "timingWindow": "string",
      "actionSteps": ["string", "string", "string"],
      "scientificMechanism": "string",
      "personalHealthImpact": "string",
      "healthReductionPct": number,
      "emissionReduction": "string",
      "co2SavedKg": number,
      "badgeLabel": "string"
    }
  ],
  "communityWhatsAppAlert": "string formatted with emojis, headings, bullet points ready for neighborhood WhatsApp group"
}`;

  try {
    // Try multiple compatible Gemini model endpoints (2.5-flash, 2.0-flash, 1.5-flash)
    const modelCandidates = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
    let candidateText: string | null = null;

    for (const model of modelCandidates) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${finalApiKey}`;
        const payload = {
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        };

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const data = await res.json();
          candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text || null;
          if (candidateText) break;
        } else {
          console.warn(`Gemini model ${model} returned status ${res.status}`);
        }
      } catch (subErr) {
        console.warn(`Model ${model} attempt failed:`, subErr);
      }
    }

    if (!candidateText) {
      console.warn("Gemini API candidate generation failed. Using high-fidelity deterministic engine.");
      return generateDeterministicAdvisory(location, weather, airQuality, profile);
    }

    const parsed = JSON.parse(candidateText);

    return {
      locationName: parsed.locationName || `${location.name}, ${location.country}`,
      timestamp: new Date().toISOString(),
      source: "gemini",
      inversion,
      verdicts: parsed.verdicts || [],
      actionCards: parsed.actionCards || [],
      communityWhatsAppAlert: parsed.communityWhatsAppAlert || "",
      overallHealthRiskSummary: parsed.overallHealthRiskSummary || "",
    };
  } catch (err) {
    console.error("Gemini API error, using deterministic engine fallback:", err);
    return generateDeterministicAdvisory(location, weather, airQuality, profile);
  }
}
