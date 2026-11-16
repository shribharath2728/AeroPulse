import { CityLocation, LifestyleProfile } from "@/types/aeropulse";

export const PRESET_CITIES: CityLocation[] = [
  {
    id: 1273294,
    name: "New Delhi",
    latitude: 28.6139,
    longitude: 77.209,
    country: "India",
    admin1: "Delhi",
  },
  {
    id: 1172451,
    name: "Lahore",
    latitude: 31.5497,
    longitude: 74.3436,
    country: "Pakistan",
    admin1: "Punjab",
  },
  {
    id: 1816670,
    name: "Beijing",
    latitude: 39.9075,
    longitude: 116.3972,
    country: "China",
    admin1: "Beijing",
  },
  {
    id: 1260086,
    name: "Patna",
    latitude: 25.6022,
    longitude: 85.1194,
    country: "India",
    admin1: "Bihar",
  },
  {
    id: 1264527,
    name: "Chennai",
    latitude: 13.0878,
    longitude: 80.2785,
    country: "India",
    admin1: "Tamil Nadu",
  },
  {
    id: 658225,
    name: "Helsinki",
    latitude: 60.1695,
    longitude: 24.9354,
    country: "Finland",
    admin1: "Uusimaa",
  },
];

export const DEFAULT_PROFILE: LifestyleProfile = {
  household: "general",
  homeSetup: "budget_no_purifier",
  commute: "two_wheeler_walk",
};

export const HOUSEHOLD_OPTIONS = [
  {
    id: "general" as const,
    label: "General Adult",
    description: "Standard immune resilience, working age",
    iconName: "User",
  },
  {
    id: "kids_elderly" as const,
    label: "Kids & Elderly",
    description: "Developing lungs, reduced cardiovascular margin",
    iconName: "Baby",
  },
  {
    id: "asthma_respiratory" as const,
    label: "Asthma / Respiratory Sensitive",
    description: "COPD, hyper-reactive airways, seasonal bronchitis",
    iconName: "Activity",
  },
];

export const HOME_SETUP_OPTIONS = [
  {
    id: "budget_no_purifier" as const,
    label: "Budget / No Purifier",
    description: "Relies on manual sealing, wet mopping & timing",
    iconName: "Home",
  },
  {
    id: "apartment_hepa" as const,
    label: "Apartment with AC / HEPA",
    description: "Active True-HEPA filtration & sealed windows",
    iconName: "Wind",
  },
  {
    id: "drafty_older" as const,
    label: "Drafty / Older Home",
    description: "High particulate infiltration rate, window cracks",
    iconName: "Building",
  },
];

export const COMMUTE_OPTIONS = [
  {
    id: "two_wheeler_walk" as const,
    label: "Two-Wheeler / Walk",
    description: "Direct inhalation of roadside particulate plume",
    iconName: "Bike",
  },
  {
    id: "car" as const,
    label: "Car",
    description: "Cabin recirculation mode available",
    iconName: "Car",
  },
  {
    id: "transit_metro" as const,
    label: "Public Transit / Metro",
    description: "Air-conditioned rail / shared bus exposure",
    iconName: "Train",
  },
  {
    id: "wfh" as const,
    label: "Work From Home",
    description: "Minimal peak hour outdoor travel",
    iconName: "Laptop",
  },
];

export const WMO_WEATHER_CODES: Record<number, string> = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Overcast",
  45: "Fog / Haze",
  48: "Depositing Rime Fog",
  51: "Light Drizzle",
  53: "Moderate Drizzle",
  55: "Dense Drizzle",
  61: "Slight Rain",
  63: "Moderate Rain",
  65: "Heavy Rain",
  71: "Slight Snow",
  73: "Moderate Snow",
  75: "Heavy Snow",
  77: "Snow Grains",
  80: "Slight Rain Showers",
  81: "Moderate Rain Showers",
  82: "Violent Rain Showers",
  85: "Slight Snow Showers",
  86: "Heavy Snow Showers",
  95: "Thunderstorm",
  96: "Thunderstorm with Slight Hail",
  99: "Thunderstorm with Heavy Hail",
};
