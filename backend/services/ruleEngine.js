// Rule-based "brain" used in Demo Mode (and as a backup if Gemini fails).

const CURRENCIES = {
  usd: 'USD', dollar: 'USD', dollars: 'USD', inr: 'INR', rupee: 'INR', rupees: 'INR',
  eur: 'EUR', euro: 'EUR', euros: 'EUR', gbp: 'GBP', pound: 'GBP', pounds: 'GBP',
  jpy: 'JPY', yen: 'JPY', aed: 'AED', dirham: 'AED', dirhams: 'AED', cad: 'CAD', aud: 'AUD',
  sgd: 'SGD', chf: 'CHF', cny: 'CNY', yuan: 'CNY',
};

const decision = (intent, tool, parameters = {}) => ({ intent, toolRequired: Boolean(tool), tool, parameters });

function parseCurrency(text) {
  const names = Object.keys(CURRENCIES).join('|');
  const match = text.match(
    new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*(${names})\\b\\s*(?:to|in|into)\\s+(?:indian\\s+|us\\s+)?(${names})\\b`, 'i'),
  );
  if (!match) return null;
  return {
    amount: Number(match[1].replace(/,/g, '')),
    from: CURRENCIES[match[2].toLowerCase()],
    to: CURRENCIES[match[3].toLowerCase()],
  };
}

function parseMath(text) {
  const expression = text
    .toLowerCase()
    .replace(/^(please\s+)?(can you\s+)?(calculate|compute|solve|evaluate|what is|what's|how much is)\s+/, '')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/multiplied by|\btimes\b|×|(?<=\d\s*)x(?=\s*\d)/g, '*')
    .replace(/divided by|÷/g, '/')
    .replace(/\bplus\b/g, '+')
    .replace(/\bminus\b/g, '-')
    .replace(/\bto the power of\b/g, '^')
    .replace(/\s*(percent|per cent)\b/g, '%')
    .replace(/%\s*of\b/g, '% *')
    .replace(/[?=!\s]+$|\.+$/g, '')
    .trim();
  const looksLikeMath = /^[\d\s.+\-*/^%()]+$/.test(expression) && /\d/.test(expression) && /[+\-*/^%]/.test(expression);
  return looksLikeMath ? expression : null;
}

export function ruleDecide(message) {
  const text = message.trim();
  const lower = text.toLowerCase().replace(/[?!.]+$/, '');

  const money = parseCurrency(lower);
  if (money) return decision('currency_conversion', 'currency', money);

  if (/\b(weather|temperature|forecast|humidity)\b/.test(lower)) {
    const found =
      lower.match(/\b(?:in|at|for|of)\s+([a-z][a-z .'-]*?)(?:\s+(?:today|now|right now|currently|please))*$/) ||
      lower.match(/^(?!what|how|show|find|get|tell)([a-z][a-z .'-]*?)\s+(?:weather|temperature|forecast)\b/);
    return decision('weather', 'weather', { city: found ? found[1].trim() : '' });
  }

  if (/^(please\s+)?(search|google|look up|find (information|info|details|news))\b|\blatest news\b/.test(lower)) {
    const query = lower
      .replace(/^(please\s+)?(search( the web| online)?|google|look up|find)\s*/, '')
      .replace(/^((for|information|info|details|news)\s+)*(about\s+|on\s+)?/, '');
    return decision('web_search', 'webSearch', { query: query || text });
  }

  if (
    /\b(what(?:'s| is)?|tell me|current|today'?s)\b.*\b(date|time|day)\b(?!\s+complexity)/.test(lower) &&
    !/\b(explain|history of|meaning)\b/.test(lower)
  ) {
    const place = lower.match(/\bin\s+([a-z][a-z /_'-]*?)(?:\s+(?:right now|now|today))?$/);
    return decision('date_time', 'dateTime', { timezone: place ? place[1].trim() : '' });
  }

  const expression = parseMath(text);
  if (expression) return decision('calculation', 'calculator', { expression });

  return decision('general_question', null);
}

const ANSWERS = [
  [/\b(artificial intelligence|ai)\b/i, 'Artificial intelligence (AI) is software that does tasks which normally need human intelligence, such as understanding language, recognising images and making decisions. Most modern AI learns patterns from large amounts of data.'],
  [/\bai agent\b|\bagent\b/i, 'An AI agent understands a goal, decides what to do, uses tools to do it, checks the result and then replies. A plain chatbot only generates text.'],
  [/\breact/i, 'React is a JavaScript library for building user interfaces from reusable components. When state changes, React updates only the parts of the page that need it.'],
  [/^(hi|hello|hey)\b/i, 'Hello! I am AgentFlow AI. Try a calculation, the time, weather, a currency conversion or a web search.'],
  [/\b(help|what can you do)\b/i, 'I can calculate, tell the date and time, show weather, convert currencies and search the web.'],
];

export function simulatedAnswer(message) {
  const found = ANSWERS.find(([pattern]) => pattern.test(message));
  return found
    ? found[1]
    : 'Demo Mode has only a few prepared answers, so I cannot answer this one. Add a Gemini API key and turn Demo Mode off to ask anything.';
}
