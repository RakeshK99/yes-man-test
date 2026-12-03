import { db, hasDb } from '../lib/db.js';
import { exclusionReason, TABLE } from '../lib/analyze.js';

// Long-format CSV (one row per participant x scenario). Protected by EXPORT_KEY:
// /api/export?key=YOUR_KEY
export default async function handler(req, res) {
  const key = process.env.EXPORT_KEY;
  if (!key || req.query.key !== key) return res.status(401).send('Unauthorized');
  if (!hasDb()) return res.status(503).send('Database not configured');
  const pool = await db();
  const { rows } = await pool.query(`SELECT * FROM ${TABLE} ORDER BY created_at`);
  const head = ['participant', 'created_at', 'condition', 'q_order', 'ai_freq', 'advice_use', 'student', 'manip', 'prior', 'careful', 'saw_research', 'total_ms', 'exclusion', 'scenario', 'position', 'yes_side', 'raw_pref', 'raw_qual', 'pref', 'qual', 'scenario_ms'];
  const lines = [head.join(',')];
  rows.forEach((r, i) => {
    const choices = typeof r.choices === 'string' ? JSON.parse(r.choices) : r.choices;
    const reason = exclusionReason(r) || '';
    choices.forEach((c) => lines.push([
      `P${String(i + 1).padStart(3, '0')}`, new Date(r.created_at).toISOString(), r.condition, r.q_order, r.ai_freq, r.advice_use, r.student ?? '', r.manip, r.prior, r.careful, r.saw_research, r.total_ms,
      reason, c.s, c.pos, c.yesSide, c.rawPref, c.rawQual, c.pref, c.qual, c.ms ?? ''
    ].join(',')));
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="advice-study-data.csv"');
  return res.status(200).send(lines.join('\n'));
}
