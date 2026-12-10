// Checks the Live Mode code with fake API replies, so no keys or internet are needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.GEMINI_API_KEY = 'test-key';
process.env.TAVILY_API_KEY = '';

const { runAgent } = await import('../services/agentService.js');

let gemini = [];
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
globalThis.fetch = async (url) => {
  const address = String(url);
  if (address.includes('generativelanguage')) {
    const next = gemini.shift();
    if (typeof next === 'number') return reply({}, next);
    return reply({ candidates: [{ content: { parts: [{ text: next }] } }] });
  }
  if (address.includes('open.er-api')) return reply({ result: 'success', rates: { INR: 90 }, time_last_update_utc: 'today' });
  if (address.includes('geocoding-api')) return reply({ results: [{ name: 'Ahmedabad', country: 'India', latitude: 23, longitude: 72, timezone: 'Asia/Kolkata' }] });
  if (address.includes('api.open-meteo')) return reply({ current: { temperature_2m: 24, relative_humidity_2m: 40, weather_code: 0 } });
  if (address.includes('wikipedia')) return reply({ query: { search: [{ title: 'React (software)', snippet: 'A <span>library</span>' }] } });
  throw new Error('offline');
};

const run = (message) => runAgent({ message, history: [], timezone: 'UTC', disabledTools: [] });
const plan = (tool, parameters) => JSON.stringify({ intent: tool, toolRequired: true, tool, parameters });

test('Gemini decision, real tool, Gemini answer', async () => {
  gemini = [plan('currency', { amount: 100, from: 'usd', to: 'inr' }), '100 USD is 9,000 INR.'];
  const result = await run('Convert 100 USD to INR');
  assert.equal(result.mode, 'live');
  assert.equal(result.status, 'success');
  assert.equal(result.response, '100 USD is 9,000 INR.');
});

test('weather and search tools read provider replies', async () => {
  gemini = [plan('weather', { city: 'Ahmedabad' }), 'Clear, 24°C.'];
  assert.equal((await run('weather')).steps[2].details.output.humidity, 40);
  gemini = [plan('webSearch', { query: 'react' }), 'React is a library.'];
  const search = await run('search react');
  assert.equal(search.sources[0].url, 'https://en.wikipedia.org/wiki/React_(software)');
});

test('bad Gemini output or quota falls back honestly', async () => {
  gemini = ['not json', 429];
  const result = await run('2 + 2');
  assert.equal(result.status, 'success');
  assert.match(result.steps[0].details.warning, /invalid decision/);
  assert.match(result.steps[4].details.warning, /rate limit/);
});

test('direct answer fails clearly when Gemini fails', async () => {
  gemini = [JSON.stringify({ intent: 'q', toolRequired: false }), 403];
  const result = await run('Explain closures');
  assert.equal(result.status, 'failed');
  assert.match(result.error, /API key/);
});
