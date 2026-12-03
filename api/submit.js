import { db, hasDb } from '../lib/db.js';
import { validateSubmission } from '../lib/validate.js';
import { exclusionReason, TABLE } from '../lib/analyze.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!hasDb()) return res.status(503).json({ error: 'db_not_configured' });
  let r;
  try {
    r = validateSubmission(typeof req.body === 'string' ? JSON.parse(req.body) : req.body);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  try {
    const pool = await db();
    await pool.query(
      `INSERT INTO ${TABLE} (id, condition, q_order, ai_freq, advice_use, student, manip, prior, careful, saw_research, total_ms, choices, app_version)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
      [r.id, r.condition, r.qOrder, r.aiFreq, r.adviceUse, r.student, r.manip, r.prior, r.careful, r.sawResearch, r.totalMs, JSON.stringify(r.choices), r.version]
    );
    const reason = exclusionReason({ total_ms: r.totalMs, careful: r.careful, saw_research: r.sawResearch });
    return res.status(200).json({ ok: true, included: !reason, reason });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'db_error' });
  }
}
