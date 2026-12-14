import app from './app.js';
import { env } from './config/env.js';
import { isAiConfigured } from './config/ai.js';

app.listen(env.port, () => {
  console.log(`AgentFlow API running on http://localhost:${env.port}`);
  console.log(isAiConfigured() ? `Gemini model: ${env.geminiModel}` : 'No Gemini API key: running in Demo Mode');
});
