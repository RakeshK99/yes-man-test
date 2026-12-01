import pg from 'pg';

let pool = globalThis.__ymPool || null;
let ready = false;

export function hasDb() {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL);
}

// Tests can inject a pool (for example from pg-mem).
export function setPool(p) { pool = p; ready = false; }

export async function db() {
  if (!pool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL;
    pool = new pg.Pool({ connectionString: url, max: 3, ssl: url && !url.includes('localhost') ? { rejectUnauthorized: false } : false });
    globalThis.__ymPool = pool;
  }
  if (!ready) {
    await pool.query(`CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      condition TEXT NOT NULL,
      ai_freq SMALLINT,
      advice_use BOOLEAN,
      total_ms INTEGER NOT NULL,
      choices JSONB NOT NULL,
      app_version TEXT
    )`);
    ready = true;
  }
  return pool;
}
