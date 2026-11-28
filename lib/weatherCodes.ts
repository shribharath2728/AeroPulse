export interface WeatherCondition {
  code: number;
  label: string;
  icon: string;
  shortLabel: string;
}

export function getWeatherCondition(weatherCode: number, isDay: boolean = true): WeatherCondition {
  switch (weatherCode) {
    case 0:
      return {
        code: 0,
        label: isDay ? 'Sunny & Clear' : 'Clear Sky',
        shortLabel: isDay ? 'Sunny' : 'Clear',
        icon: isDay ? '☀️' : '🌙',
      };
    case 1:
      return {
        code: 1,
        label: 'Mainly Clear',
        shortLabel: 'Mostly Clear',
        icon: isDay ? '🌤️' : '🌤️',
      };
    case 2:
      return {
        code: 2,
        label: 'Partly Cloudy',
        shortLabel: 'Partly Cloudy',
        icon: '⛅',
      };
    case 3:
      return {
        code: 3,
        label: 'Overcast & Cloudy',
        shortLabel: 'Overcast',
        icon: '☁️',
      };
    case 45:
    case 48:
      return {
        code: weatherCode,
        label: 'Foggy / Hazy Inversion',
        shortLabel: 'Fog / Haze',
        icon: '🌫️',
      };
    case 51:
    case 53:
    case 55:
      return {
        code: weatherCode,
        label: 'Light Drizzle',
        shortLabel: 'Drizzle',
        icon: '🌦️',
      };
    case 56:
    case 57:
      return {
        code: weatherCode,
        label: 'Freezing Drizzle',
        shortLabel: 'Freezing Drizzle',
        icon: '🌨️',
      };
    case 61:
    case 63:
    case 65:
      return {
        code: weatherCode,
        label: weatherCode === 65 ? 'Heavy Rain' : 'Rainy',
        shortLabel: 'Rain',
        icon: '🌧️',
      };
    case 66:
    case 67:
      return {
        code: weatherCode,
        label: 'Freezing Rain',
        shortLabel: 'Freezing Rain',
        icon: '🌨️',
      };
    case 71:
    case 73:
    case 75:
    case 77:
      return {
        code: weatherCode,
        label: 'Snowfall',
        shortLabel: 'Snow',
        icon: '❄️',
      };
    case 80:
    case 81:
    case 82:
      return {
        code: weatherCode,
        label: 'Rain Showers',
        shortLabel: 'Showers',
        icon: '🌦️',
      };
    case 85:
    case 86:
      return {
        code: weatherCode,
        label: 'Snow Showers',
        shortLabel: 'Snow Showers',
        icon: '🌨️',
      };
    case 95:
    case 96:
    case 99:
      return {
        code: weatherCode,
        label: 'Thunderstorm',
        shortLabel: 'Thunderstorm',
        icon: '⛈️',
      };
    default:
      return {
        code: weatherCode,
        label: 'Fair / Mild',
        shortLabel: 'Fair',
        icon: '🌤️',
      };
  }
}
