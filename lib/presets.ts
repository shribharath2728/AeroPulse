import { SeverityBand } from './advisory';

export interface PresetCity {
  id: string;
  name: string;
  region: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  flag: string;
}

export interface PresetCityWithAqi extends PresetCity {
  aqi: number;
  pm25: number;
  severity: SeverityBand;
  temperature?: number;
}

// Configurable array of well-known cities across continents prone to winter smog/inversion or seasonal smoke
// Shown with equal prominence and sorted dynamically by live AQI (highest first)
export const PRESET_CITIES: PresetCity[] = [
  {
    id: 'delhi',
    name: 'Delhi',
    region: 'Delhi',
    country: 'India',
    countryCode: 'IN',
    lat: 28.6139,
    lon: 77.209,
    flag: '🇮🇳',
  },
  {
    id: 'lahore',
    name: 'Lahore',
    region: 'Punjab',
    country: 'Pakistan',
    countryCode: 'PK',
    lat: 31.5497,
    lon: 74.3436,
    flag: '🇵🇰',
  },
  {
    id: 'beijing',
    name: 'Beijing',
    region: 'Beijing',
    country: 'China',
    countryCode: 'CN',
    lat: 39.9042,
    lon: 116.4074,
    flag: '🇨🇳',
  },
  {
    id: 'krakow',
    name: 'Kraków',
    region: 'Lesser Poland',
    country: 'Poland',
    countryCode: 'PL',
    lat: 50.0647,
    lon: 19.945,
    flag: '🇵🇱',
  },
  {
    id: 'slc',
    name: 'Salt Lake City',
    region: 'Utah',
    country: 'United States',
    countryCode: 'US',
    lat: 40.7608,
    lon: -111.891,
    flag: '🇺🇸',
  },
  {
    id: 'santiago',
    name: 'Santiago',
    region: 'Metropolitan',
    country: 'Chile',
    countryCode: 'CL',
    lat: -33.4489,
    lon: -70.6693,
    flag: '🇨🇱',
  },
  {
    id: 'cairo',
    name: 'Cairo',
    region: 'Cairo',
    country: 'Egypt',
    countryCode: 'EG',
    lat: 30.0444,
    lon: 31.2357,
    flag: '🇪🇬',
  },
  {
    id: 'ulaanbaatar',
    name: 'Ulaanbaatar',
    region: 'Ulaanbaatar',
    country: 'Mongolia',
    countryCode: 'MN',
    lat: 47.9188,
    lon: 106.9176,
    flag: '🇲🇳',
  },
  {
    id: 'sarajevo',
    name: 'Sarajevo',
    region: 'Federation of BiH',
    country: 'Bosnia and Herzegovina',
    countryCode: 'BA',
    lat: 43.8563,
    lon: 18.4131,
    flag: '🇧🇦',
  },
  {
    id: 'bakersfield',
    name: 'Bakersfield',
    region: 'California',
    country: 'United States',
    countryCode: 'US',
    lat: 35.3733,
    lon: -119.0187,
    flag: '🇺🇸',
  },
];
