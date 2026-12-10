import { env } from '../config/env.js';
import { isAiConfigured, listModels } from '../config/ai.js';
import { tools } from '../tools/toolRegistry.js';
import { listRecords, storageType } from '../services/historyStore.js';
import { getClientId } from '../utils/validation.js';

export async function getTools(req, res) {
  const records = await listRecords(getClientId(req));
  res.json({
    success: true,
    data: tools.map((t) => ({
      name: t.name,
      label: t.label,
      icon: t.icon,
      description: t.description,
      provider: t.provider(),
      usageCount: records.filter((r) => r.tool === t.name && r.toolExecuted).length,
    })),
  });
}

// "configured" means the tool has what it needs. It is not a live ping.
export function getToolStatus(req, res) {
  res.json({
    success: true,
    data: tools.map((t) => ({ name: t.name, available: true, provider: t.provider() })),
  });
}

// GET /api/health          -> quick status
// GET /api/health?check=ai -> also tests the Gemini key
export async function health(req, res) {
  const ai = { configured: isAiConfigured(), model: env.geminiModel, connected: null, models: [], error: null };
  if (req.query.check === 'ai' && ai.configured) {
    try {
      ai.models = await listModels();
      ai.connected = true;
    } catch (error) {
      ai.connected = false;
      ai.error = error.message;
    }
  }
  res.json({
    success: true,
    data: {
      status: 'ok',
      ai,
      search: env.tavilyKey ? 'Tavily' : 'Wikipedia',
      storage: storageType(),
    },
  });
}
