import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Database } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '..', 'data', 'db.json');

let memoryDb: Database | null = null;

export function readDb(): Database {
  if (memoryDb) return memoryDb;
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<Database>;
  memoryDb = {
    chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    users: Array.isArray(parsed.users) ? parsed.users : [],
    resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
    studentProgress:
      parsed.studentProgress && typeof parsed.studentProgress === 'object'
        ? parsed.studentProgress
        : {},
  };
  return memoryDb;
}

export function writeDb(next: Database): void {
  memoryDb = next;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    // On read-only serverless filesystems (e.g. Vercel), keep changes in memory
    console.warn('Could not persist db.json to disk:', err instanceof Error ? err.message : err);
  }
}
