import { db, hasDb } from '../lib/db.js';
import { MIN_TOTAL_MS } from '../lib/analyze.js';

// Long-format CSV (one row per participant x scenario) for your own analysis.
// Protected by the EXPORT_KEY environment variable: /api/export?key=YOUR_KEY
export default async function handler(req, res) {
  const key = process.env.EXPORT_KEY;
  if (!key || req.query.key !== key) return res.status(401).send('Unauthorized');
  if (!hasDb()) return res.status(503).send('Database not configured');
  const pool = await db();
  const { rows } = await pool.query('SELECT * FROM participants ORDER BY created_at');
  const head = ['participant', 'created_at', 'condition', 'ai_freq', 'advice_use', 'total_ms', 'excluded', 'scenario', 'position', 'yes_side', 'rather', 'trust', 'scenario_ms'];
  const lines = [head.join(',')];
  rows.forEach((r, i) => {
    const choices = typeof r.choices === 'string' ? JSON.parse(r.choices) : r.choices;
    choices.forEach((c) => lines.push([
      `P${String(i + 1).padStart(3, '0')}`, new Date(r.created_at).toISOString(), r.condition, r.ai_freq, r.advice_use, r.total_ms,
      r.total_ms < MIN_TOTAL_MS, c.s, c.pos, c.yesSide, c.rather, c.trust, c.ms ?? ''
    ].join(',')));
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="yes-man-test-data.csv"');
  return res.status(200).send(lines.join('\n'));
}
