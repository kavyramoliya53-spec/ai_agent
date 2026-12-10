import { randomUUID } from 'node:crypto';
import { isAiConfigured } from '../config/ai.js';
import { env } from '../config/env.js';
import { getTool } from '../tools/toolRegistry.js';
import { decide } from './decisionEngine.js';
import { writeResponse } from './responseService.js';

export const STAGES = [
  ['understand', 'Understanding Task', 'Analyse the message and find the intent'],
  ['decide', 'Deciding Action', 'Choose a tool or a direct answer'],
  ['tool', 'Using Tool', 'Run the selected tool on the backend'],
  ['process', 'Processing Result', 'Check the tool output'],
  ['respond', 'Generating Response', 'Write the final answer'],
];

const safeMessage = (error) => {
  if (error.name === 'AppError') return error.message;
  console.error(error);
  return 'Something unexpected went wrong on the server.';
};

// Runs the five stages. onStep() is called each time a stage changes.
export async function runAgent(input, onStep = () => {}) {
  const { message, history, timezone, disabledTools } = input;
  const demo = input.demoMode || !isAiConfigured();
  const model = input.model || env.geminiModel;
  const startedAt = Date.now();
  const steps = STAGES.map(([key, name, description]) => ({
    key, name, description, status: 'pending', durationMs: null, tool: null, details: null,
  }));

  const update = (step, changes) => {
    Object.assign(step, changes);
    onStep({ ...step });
  };

  async function stage(index, work) {
    const step = steps[index];
    const start = performance.now();
    update(step, { status: 'running' });
    const elapsed = () => Math.round((performance.now() - start) * 100) / 100;
    try {
      const { details = null, status = 'completed' } = (await work(step)) || {};
      update(step, { status, details, durationMs: elapsed() });
    } catch (error) {
      update(step, { status: 'failed', details: { error: safeMessage(error) }, durationMs: elapsed() });
      throw error;
    }
  }

  let decision;
  let tool = null;
  let parameters = {};
  let result = null;
  let answer;
  let errorMessage = null;
  let toolExecuted = false;

  try {
    await stage(0, async () => {
      decision = await decide({ message, history, demo, model });
      const { engine, fallbackReason, ...structured } = decision;
      return {
        details: {
          engine: engine === 'gemini' ? `Gemini (${model})` : 'Rule-based',
          ...(fallbackReason && { warning: `Gemini unavailable: ${fallbackReason}` }),
          task: structured,
        },
      };
    });

    await stage(1, async () => {
      if (!decision.toolRequired) return { details: { action: 'Direct AI response' } };
      tool = getTool(decision.tool);
      if (disabledTools.includes(tool.name)) {
        throw Object.assign(new Error(`The ${tool.label} tool is turned off. Enable it on the Tools page.`), { name: 'AppError' });
      }
      parameters = tool.validate(decision.parameters);
      return { details: { action: `Use ${tool.label}`, parameters } };
    });

    await stage(2, async (step) => {
      if (!tool) return { status: 'skipped', details: { reason: 'No tool is needed for this task.' } };
      update(step, { tool: tool.label });
      toolExecuted = true;
      result = await tool.execute(parameters, { demo, timezone });
      return { details: { output: result } };
    });

    await stage(3, async () => {
      if (!tool) return { status: 'skipped', details: { reason: 'There is no tool output to process.' } };
      if (!result || typeof result !== 'object') {
        throw Object.assign(new Error('The tool returned no data.'), { name: 'AppError' });
      }
      return { details: { validated: true, source: result.source, simulated: Boolean(result.simulated) } };
    });

    await stage(4, async () => {
      answer = await writeResponse({ message, history, tool, result, demo, model });
      const writers = { gemini: `Gemini (${model})`, template: 'Backend template', simulated: 'Simulated AI response' };
      return {
        details: {
          writtenBy: writers[answer.writer],
          ...(answer.fallbackReason && { warning: `Gemini unavailable: ${answer.fallbackReason}` }),
        },
      };
    });
  } catch (error) {
    errorMessage = safeMessage(error);
    for (const step of steps.filter((s) => s.status === 'pending')) {
      update(step, { status: 'skipped', details: { reason: 'Not run because an earlier stage failed.' } });
    }
  }

  return {
    id: randomUUID(),
    task: message,
    status: errorMessage ? 'failed' : 'success',
    response: errorMessage ? `I could not complete this task. ${errorMessage}` : answer.text,
    error: errorMessage,
    tool: tool?.name || null,
    toolExecuted,
    mode: demo ? 'demo' : 'live',
    simulated: Boolean(result?.simulated || answer?.writer === 'simulated'),
    sources: result?.results?.map(({ title, url }) => ({ title, url })) || [],
    attribution: result?.source || null,
    decision: decision || null,
    steps,
    durationMs: Date.now() - startedAt,
    createdAt: new Date().toISOString(),
  };
}
