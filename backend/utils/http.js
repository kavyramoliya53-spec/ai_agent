export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'AppError';
    this.status = status;
  }
}

// fetch() with a timeout and readable errors for network problems.
export async function fetchJson(url, { timeoutMs = 10000, label = 'Service', ...options } = {}) {
  let response;
  let data;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
    data = await response.json().catch(() => null);
  } catch (error) {
    if (error.name === 'TimeoutError') throw new AppError(`${label} timed out. Please try again.`, 504);
    throw new AppError(`${label} could not be reached. Check your internet connection.`, 502);
  }
  if (!response.ok) {
    const error = new AppError(`${label} returned an error (HTTP ${response.status}).`, 502);
    error.upstreamStatus = response.status;
    throw error;
  }
  if (data === null) throw new AppError(`${label} sent an unreadable response.`, 502);
  return data;
}
