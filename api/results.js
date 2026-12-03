import { db, hasDb } from '../lib/db.js';
import { analyze, TABLE } from '../lib/analyze.js';

export default async function handler(req, res) {
  if (!hasDb()) return res.status(503).json({ error: 'db_not_configured' });
  try {
    const pool = await db();
    const { rows } = await pool.query(`SELECT condition, q_order, ai_freq, advice_use, student, manip, prior, careful, saw_research, total_ms, choices FROM ${TABLE}`);
    res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=30');
    return res.status(200).json(analyze(rows));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'db_error' });
  }
}
