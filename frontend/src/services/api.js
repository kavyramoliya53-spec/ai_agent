const BASE = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`;
const NETWORK_ERROR = 'Cannot reach the backend. Make sure the server is running.';

// A random ID for this browser, so history is not mixed with other people's.
let fallbackId;
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
function clientId() {
  try {
    let id = localStorage.getItem('af-client-id');
    if (!id) localStorage.setItem('af-client-id', (id = newId()));
    return id;
  } catch {
    return (fallbackId ||= newId());
  }
}

async function call(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      signal: signal || AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json', 'x-client-id': clientId() },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || (response.status >= 500 ? NETWORK_ERROR : `Request failed (HTTP ${response.status}).`));
  }
  return response;
}

const getData = async (path, options) => (await (await call(path, options)).json()).data;

export const api = {
  health: (check) => getData(`/health${check ? '?check=ai' : ''}`),
  tools: () => getData('/tools'),
  history: () => getData('/agent/history'),
  deleteHistory: (id) => getData(`/agent/history${id ? `?id=${encodeURIComponent(id)}` : ''}`, { method: 'DELETE' }),

  // Reads the stream of stage updates and returns the final result.
  async execute(body, onStep) {
    const response = await call('/agent/execute', { method: 'POST', body, signal: AbortSignal.timeout(90000) });
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let result = null;
    const handle = (line) => {
      if (!line.trim()) return;
      const event = JSON.parse(line);
      if (event.type === 'step') onStep(event.step);
      if (event.type === 'done') result = event.data;
      if (event.type === 'error') throw new Error(event.error);
    };
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      lines.forEach(handle);
    }
    handle(buffer);
    if (!result) throw new Error('The connection closed before the agent finished.');
    return result;
  },
};
