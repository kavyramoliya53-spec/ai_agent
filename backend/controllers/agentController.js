import { runAgent } from '../services/agentService.js';
import { addRecord, listRecords, deleteRecords } from '../services/historyStore.js';
import { validateChatRequest, getClientId } from '../utils/validation.js';
import { AppError } from '../utils/http.js';

async function runAndSave(req, input, onStep) {
  const run = await runAgent(input, onStep);
  let warning;
  try {
    await addRecord(getClientId(req), run);
  } catch (error) {
    console.error(error.message);
    warning = 'The answer was created but could not be saved to history.';
  }
  return { ...run, ...(warning && { warning }) };
}

// POST /api/agent/chat  -> one JSON answer when everything is finished
export async function chat(req, res) {
  const run = await runAndSave(req, validateChatRequest(req.body));
  res.json({ success: run.status === 'success', data: run });
}

// POST /api/agent/execute -> streams one JSON line per stage update (live progress)
export async function execute(req, res) {
  const input = validateChatRequest(req.body);
  res.set({ 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
  const send = (event) => res.write(`${JSON.stringify(event)}\n`);
  try {
    const run = await runAndSave(req, input, (step) => send({ type: 'step', step }));
    send({ type: 'done', data: run });
  } catch (error) {
    console.error(error);
    send({ type: 'error', error: 'The agent stopped unexpectedly.' });
  }
  res.end();
}

export async function getHistory(req, res) {
  res.json({ success: true, data: await listRecords(getClientId(req)) });
}

// DELETE /api/agent/history        -> delete all
// DELETE /api/agent/history?id=... -> delete one
export async function removeHistory(req, res) {
  const { id } = req.query;
  if (id !== undefined && (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id))) {
    throw new AppError('Invalid history id.', 400);
  }
  const deleted = await deleteRecords(getClientId(req), id);
  if (id && !deleted) throw new AppError('History item not found.', 404);
  res.json({ success: true, data: { deleted } });
}
