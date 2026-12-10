import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

// Tests never use your real keys or history file.
process.env.GEMINI_API_KEY = '';
process.env.TAVILY_API_KEY = '';
process.env.MONGODB_URI = '';
process.env.HISTORY_FILE = path.join(os.tmpdir(), `agentflow-test-${process.pid}.json`);

const { evaluate } = await import('../tools/calculator.js');
const { ruleDecide } = await import('../services/ruleEngine.js');
const { parseDecision } = await import('../services/decisionEngine.js');
const { default: app } = await import('../app.js');

const server = app.listen(0);
const base = `http://localhost:${server.address().port}/api`;
const headers = { 'Content-Type': 'application/json', 'x-client-id': 'test-client-1' };
const send = (message, extra = {}) =>
  fetch(`${base}/agent/chat`, { method: 'POST', headers, body: JSON.stringify({ message, demoMode: true, ...extra }) });
after(() => {
  server.close();
  fs.rmSync(process.env.HISTORY_FILE, { force: true });
});

test('calculator math', () => {
  assert.equal(evaluate('250 * 45'), 11250);
  assert.equal(evaluate('2 + 3 * 4'), 14);
  assert.equal(evaluate('(2 + 3) * 4'), 20);
  assert.equal(evaluate('15% * 200'), 30);
  assert.equal(evaluate('200 + 10%'), 220);
  assert.equal(evaluate('-2 ^ 2'), -4);
  assert.equal(evaluate('0.1 + 0.2'), 0.3);
});

test('calculator rejects bad or dangerous input', () => {
  for (const bad of ['1/0', 'process.exit()', '2 +', '(2', '9^99999', '', '2 3']) {
    assert.throws(() => evaluate(bad), { name: 'AppError' }, bad);
  }
});

test('rule engine picks the right tool', () => {
  const cases = [
    ['Calculate 250 * 45.', 'calculator'],
    ['Calculate 250 multiplied by 45.', 'calculator'],
    ['What is 15% of 200?', 'calculator'],
    ['What is the current date and time?', 'dateTime'],
    ['Find the weather in Ahmedabad.', 'weather'],
    ['Search for information about React.js.', 'webSearch'],
    ['Explain what artificial intelligence is.', null],
    ['Explain time complexity', null],
    ['Convert 100 USD to INR.', 'currency'],
  ];
  for (const [message, tool] of cases) assert.equal(ruleDecide(message).tool, tool, message);
  assert.equal(ruleDecide('Find the weather in Ahmedabad.').parameters.city, 'ahmedabad');
  assert.equal(ruleDecide('Search for information about React.js.').parameters.query, 'react.js');
});

test('model decisions are validated', () => {
  assert.throws(() => parseDecision('{"toolRequired":true,"tool":"deleteFiles"}'));
  assert.throws(() => parseDecision('not json'));
  assert.equal(parseDecision('```json\n{"toolRequired":false}\n```').tool, null);
});

test('full five-stage run, history and tool usage', async () => {
  const { data } = await (await send('Calculate 250 multiplied by 45.')).json();
  assert.equal(data.status, 'success');
  assert.match(data.response, /11,250/);
  assert.deepEqual(data.steps.map((s) => s.status), Array(5).fill('completed'));
  const history = await (await fetch(`${base}/agent/history`, { headers })).json();
  assert.equal(history.data.length, 1);
  const tools = await (await fetch(`${base}/tools`, { headers })).json();
  assert.equal(tools.data.find((t) => t.name === 'calculator').usageCount, 1);
});

test('failures are reported honestly', async () => {
  const divide = (await (await send('Calculate 5 / 0')).json()).data;
  assert.equal(divide.status, 'failed');
  assert.deepEqual(divide.steps.map((s) => s.status), ['completed', 'completed', 'failed', 'skipped', 'skipped']);
  const off = (await (await send('2+2', { disabledTools: ['calculator'] })).json()).data;
  assert.equal(off.status, 'failed');
  assert.equal(off.toolExecuted, false);
});

test('demo weather is marked simulated and direct answers skip tools', async () => {
  const weather = (await (await send('weather in Ahmedabad')).json()).data;
  assert.equal(weather.simulated, true);
  assert.match(weather.response, /SIMULATED/);
  const direct = (await (await send('Explain what artificial intelligence is.')).json()).data;
  assert.equal(direct.steps[2].status, 'skipped');
});

test('streaming endpoint sends running and done events', async () => {
  const response = await fetch(`${base}/agent/execute`, { method: 'POST', headers, body: JSON.stringify({ message: '1+1', demoMode: true }) });
  const events = (await response.text()).trim().split('\n').map(JSON.parse);
  assert.ok(events.some((e) => e.step?.status === 'running'));
  assert.equal(events.at(-1).type, 'done');
});

test('validation, 404 and history deletion', async () => {
  assert.equal((await send('')).status, 400);
  assert.equal((await send('x'.repeat(1001))).status, 400);
  assert.equal((await fetch(`${base}/nope`)).status, 404);
  const bad = await fetch(`${base}/agent/chat`, { method: 'POST', headers, body: '{bad' });
  assert.equal(bad.status, 400);
  assert.equal((await fetch(`${base}/agent/history?id=abc`, { method: 'DELETE', headers })).status, 400);
  await fetch(`${base}/agent/history`, { method: 'DELETE', headers });
  const history = await (await fetch(`${base}/agent/history`, { headers })).json();
  assert.equal(history.data.length, 0);
});
