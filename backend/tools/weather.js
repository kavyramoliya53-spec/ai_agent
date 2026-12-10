import { AppError, fetchJson } from '../utils/http.js';
import { findCity } from './geocode.js';

const CONDITIONS = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Light showers',
  81: 'Showers', 82: 'Violent showers', 85: 'Snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail',
};

export default {
  name: 'weather',
  label: 'Weather',
  icon: 'CloudSun',
  description: 'Current temperature, condition and humidity for any city.',
  parameters: '{"city": "city name only"}',
  provider: () => 'Open-Meteo',
  validate: ({ city } = {}) => {
    const name = String(city || '').trim();
    if (!name || name.length > 80) throw new AppError('Please tell me which city you want the weather for.', 400);
    return { city: name };
  },
  execute: async ({ city }, { demo }) => {
    if (demo) {
      // Demo Mode: sample numbers, always labelled as simulated.
      return { city: city.replace(/\b\w/g, (c) => c.toUpperCase()), temperatureC: 29, condition: 'Partly cloudy', humidity: 55, simulated: true, source: 'Sample data' };
    }
    const place = await findCity(city);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code`;
    const { current } = await fetchJson(url, { label: 'Weather service' });
    if (current?.temperature_2m === undefined) throw new AppError('Weather data is missing for this city.', 502);
    return {
      city: place.name,
      country: place.country,
      temperatureC: current.temperature_2m,
      condition: CONDITIONS[current.weather_code] || 'Unknown',
      humidity: current.relative_humidity_2m,
      observedAt: current.time,
      source: 'Open-Meteo (open-meteo.com)',
    };
  },
  describe: (r) =>
    `${r.simulated ? '[SIMULATED sample, not real weather] ' : ''}Weather in ${r.city}${r.country ? `, ${r.country}` : ''}: ${r.temperatureC}°C, ${r.condition}, humidity ${r.humidity}%.`,
};
