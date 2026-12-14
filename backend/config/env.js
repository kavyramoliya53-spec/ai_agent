import 'dotenv/config';

const clean = (value) => (value || '').trim();

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientOrigins: (clean(process.env.CLIENT_ORIGIN) || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, '')),
  geminiKey: clean(process.env.GEMINI_API_KEY),
  geminiModel: clean(process.env.GEMINI_MODEL) || 'gemini-flash-lite-latest',
  tavilyKey: clean(process.env.TAVILY_API_KEY),
  mongoUri: clean(process.env.MONGODB_URI),
  isVercel: Boolean(process.env.VERCEL),
};
