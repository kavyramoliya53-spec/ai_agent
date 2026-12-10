import { env } from './env.js';
import { AppError, fetchJson } from '../utils/http.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';

export const isAiConfigured = () => Boolean(env.geminiKey);

function explain(error) {
  const status = error.upstreamStatus;
  if (status === 400) return new AppError('Gemini rejected the request. Check GEMINI_API_KEY and GEMINI_MODEL.', 502);
  if (status === 401 || status === 403) return new AppError('Gemini refused the API key. Check GEMINI_API_KEY.', 502);
  if (status === 404) return new AppError('This Gemini model is not available for your key. Pick another one in Settings.', 502);
  if (status === 429) return new AppError('Gemini rate limit or free quota reached. Wait a minute and try again.', 429);
  return error;
}

// Calls the Gemini generateContent REST endpoint. The key stays on the server.
export async function generate({ system, messages, json = false, model }) {
  if (!isAiConfigured()) throw new AppError('GEMINI_API_KEY is not set.', 503);
  const name = model || env.geminiModel;

  try {
    const data = await fetchJson(`${BASE}/models/${encodeURIComponent(name)}:generateContent`, {
      method: 'POST',
      label: 'Gemini',
      timeoutMs: 30000,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }],
        })),
        ...(json && { generationConfig: { responseMimeType: 'application/json' } }),
      }),
    });

    const text = (data.candidates?.[0]?.content?.parts || [])
      .filter((part) => !part.thought)
      .map((part) => part.text || '')
      .join('')
      .trim();
    if (!text) throw new AppError('Gemini returned an empty answer.', 502);
    return text;
  } catch (error) {
    throw explain(error);
  }
}

// Used by the Settings page to test the key and list models it can use.
export async function listModels() {
  try {
    const data = await fetchJson(`${BASE}/models?pageSize=200`, {
      label: 'Gemini',
      headers: { 'x-goog-api-key': env.geminiKey },
    });
    return (data.models || [])
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => m.name.replace('models/', ''))
      .filter((name) => name.startsWith('gemini') && !/image|tts|audio|live|embed|robotics/.test(name));
  } catch (error) {
    throw explain(error);
  }
}
