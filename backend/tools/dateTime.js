import { AppError } from '../utils/http.js';
import { findCity } from './geocode.js';

// Common places that work without any internet call.
const ZONES = {
  india: 'Asia/Kolkata', ahmedabad: 'Asia/Kolkata', rajkot: 'Asia/Kolkata', mumbai: 'Asia/Kolkata',
  delhi: 'Asia/Kolkata', bangalore: 'Asia/Kolkata', london: 'Europe/London', paris: 'Europe/Paris',
  'new york': 'America/New_York', 'los angeles': 'America/Los_Angeles', tokyo: 'Asia/Tokyo',
  dubai: 'Asia/Dubai', singapore: 'Asia/Singapore', sydney: 'Australia/Sydney', utc: 'UTC',
};

const isValidZone = (zone) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

async function resolveZone(place, fallback) {
  if (!place) return isValidZone(fallback) ? fallback : 'UTC';
  const known = ZONES[place.toLowerCase()];
  if (known) return known;
  if (place.includes('/') && isValidZone(place)) return place;
  return (await findCity(place)).timezone;
}

export default {
  name: 'dateTime',
  label: 'Date & Time',
  icon: 'Clock',
  description: 'Current date and time, in your timezone or another city.',
  parameters: '{"timezone": "IANA timezone such as Asia/Tokyo, or a city name, or empty for the user\'s own timezone"}',
  provider: () => 'Server clock',
  validate: ({ timezone } = {}) => ({ timezone: String(timezone || '').trim().slice(0, 80) }),
  execute: async ({ timezone }, context) => {
    const zone = await resolveZone(timezone, context.timezone);
    if (!zone || !isValidZone(zone)) throw new AppError(`Unknown timezone "${timezone}".`, 400);
    const now = new Date();
    const format = (options) => new Intl.DateTimeFormat('en-IN', { timeZone: zone, ...options }).format(now);
    return {
      date: format({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      time: format({ hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }),
      timezone: zone,
      iso: now.toISOString(),
      source: 'Server clock',
    };
  },
  describe: (r) => `It is ${r.time} on ${r.date} (${r.timezone}).`,
};
