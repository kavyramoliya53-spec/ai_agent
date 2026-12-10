import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

// History storage: MongoDB if MONGODB_URI is set, otherwise a local JSON file.
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const file = process.env.HISTORY_FILE || path.join(folder, 'history.json');
const LIMIT = 500;

let memory = null;
let queue = Promise.resolve();
let mongoPromise = null;

async function collection() {
  if (!env.mongoUri) return null;
  mongoPromise ||= import('mongodb')
    .then(async ({ MongoClient }) => {
      const client = new MongoClient(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
      await client.connect();
      return client.db('agentflow').collection('history');
    })
    .catch((error) => {
      mongoPromise = null;
      throw Object.assign(new Error('Could not connect to MongoDB. Check MONGODB_URI.'), { name: 'AppError', status: 503, cause: error });
    });
  return mongoPromise;
}

async function load() {
  if (memory) return memory;
  try {
    memory = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!Array.isArray(memory)) memory = [];
  } catch {
    memory = [];
  }
  return memory;
}

function save() {
  queue = queue
    .then(async () => {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(memory));
    })
    .catch(() => {}); // Read-only hosts (Vercel): history stays in memory only.
  return queue;
}

export const storageType = () => (env.mongoUri ? 'MongoDB' : env.isVercel ? 'Temporary memory' : 'Local JSON file');

export async function addRecord(clientId, record) {
  const db = await collection();
  if (db) return db.insertOne({ ...record, clientId });
  (await load()).unshift({ ...record, clientId });
  memory.length = Math.min(memory.length, LIMIT * 4);
  return save();
}

export async function listRecords(clientId) {
  const db = await collection();
  if (db) {
    return db.find({ clientId }, { projection: { _id: 0, clientId: 0 } }).sort({ createdAt: -1 }).limit(LIMIT).toArray();
  }
  return (await load())
    .filter((r) => r.clientId === clientId)
    .slice(0, LIMIT)
    .map(({ clientId: _hidden, ...record }) => record);
}

export async function deleteRecords(clientId, id) {
  const db = await collection();
  if (db) return (await db.deleteMany({ clientId, ...(id && { id }) })).deletedCount;
  const records = await load();
  memory = records.filter((r) => r.clientId !== clientId || (id && r.id !== id));
  const removed = records.length - memory.length;
  await save();
  return removed;
}
