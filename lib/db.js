import pg from 'pg';
import { TABLE } from './analyze.js';

let pool = globalThis.__ymPool || null;
let ready = false;

const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL;
export function hasDb() { return Boolean(url()); }

// Tests can inject a pool (for example from pg-mem).
export function setPool(p) { pool = p; ready = false; }

export async function db() {
  if (!pool) {
    const u = url();
    pool = new pg.Pool({ connectionString: u, max: 3, ssl: u && !u.includes('localhost') ? { rejectUnauthorized: false } : false });
    globalThis.__ymPool = pool;
  }
  if (!ready) {
    await pool.query(`CREATE TABLE IF NOT EXISTS ${TABLE} (
      id TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      condition TEXT NOT NULL,
      q_order TEXT NOT NULL,
      ai_freq SMALLINT,
      advice_use BOOLEAN,
      student BOOLEAN,
      manip TEXT,
      prior TEXT,
      careful BOOLEAN,
      saw_research BOOLEAN,
      total_ms INTEGER NOT NULL,
      choices JSONB NOT NULL,
      app_version TEXT
    )`);
    ready = true;
  }
  return pool;
}
