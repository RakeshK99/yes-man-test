import { db, hasDb } from '../lib/db.js';
import { validateSubmission } from '../lib/validate.js';
import { MIN_TOTAL_MS } from '../lib/analyze.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!hasDb()) return res.status(503).json({ error: 'db_not_configured' });
  let rec;
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    rec = validateSubmission(body);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  try {
    const pool = await db();
    await pool.query(
      `INSERT INTO participants (id, condition, ai_freq, advice_use, total_ms, choices, app_version)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [rec.id, rec.condition, rec.aiFreq, rec.adviceUse, rec.totalMs, JSON.stringify(rec.choices), rec.version]
    );
    return res.status(200).json({ ok: true, included: rec.totalMs >= MIN_TOTAL_MS });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'db_error' });
  }
}
