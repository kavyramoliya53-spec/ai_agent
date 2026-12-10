import { AppError } from './http.js';

export const MAX_MESSAGE = 1000;

export const sanitize = (text) =>
  String(text).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

export function validateChatRequest(body = {}) {
  const { message, demoMode, model, disabledTools, timezone, history } = body || {};
  if (typeof message !== 'string' || !sanitize(message)) throw new AppError('Message is required.', 400);
  if (message.length > MAX_MESSAGE) throw new AppError(`Message must be under ${MAX_MESSAGE} characters.`, 400);

  return {
    message: sanitize(message),
    demoMode: demoMode === true,
    model: typeof model === 'string' && /^[a-z0-9.\-]{3,60}$/.test(model) ? model : '',
    disabledTools: Array.isArray(disabledTools) ? disabledTools.filter((t) => typeof t === 'string').slice(0, 20) : [],
    timezone: typeof timezone === 'string' ? timezone.slice(0, 60) : 'UTC',
    history: (Array.isArray(history) ? history : [])
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
      .slice(-8)
      .map((m) => ({ role: m.role, text: sanitize(m.text).slice(0, 2000) })),
  };
}

// Each browser sends a random ID so people only see their own history.
export const getClientId = (req) => {
  const id = req.get('x-client-id') || '';
  return /^[a-zA-Z0-9-]{8,64}$/.test(id) ? id : 'anonymous';
};
