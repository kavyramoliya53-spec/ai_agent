import { AppError, fetchJson } from '../utils/http.js';

// Finds a city's coordinates and timezone (Open-Meteo, no API key).
export async function findCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=${encodeURIComponent(city)}`;
  const data = await fetchJson(url, { label: 'City lookup' });
  const place = data.results?.[0];
  if (!place) throw new AppError(`City "${city}" was not found. Check the spelling.`, 404);
  return place;
}
