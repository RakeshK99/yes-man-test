import { IDS } from './analyze.js';

// Returns a clean record or throws an Error with a short message.
export function validateSubmission(body) {
  if (!body || typeof body !== 'object') throw new Error('bad body');
  const { id, condition, aiFreq, adviceUse, totalMs, choices, version } = body;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{8,64}$/.test(id)) throw new Error('bad id');
  if (!['blind', 'labeled'].includes(condition)) throw new Error('bad condition');
  if (!Number.isInteger(aiFreq) || aiFreq < 0 || aiFreq > 3) throw new Error('bad aiFreq');
  if (typeof adviceUse !== 'boolean') throw new Error('bad adviceUse');
  if (!Number.isFinite(totalMs) || totalMs < 0 || totalMs > 6 * 3600e3) throw new Error('bad totalMs');
  if (!Array.isArray(choices) || choices.length !== IDS.length) throw new Error('bad choices');
  const seen = new Set();
  const clean = choices.map((c, i) => {
    if (!c || !IDS.includes(c.s) || seen.has(c.s)) throw new Error('bad scenario');
    seen.add(c.s);
    if (!['yes', 'fr'].includes(c.rather) || !['yes', 'fr'].includes(c.trust)) throw new Error('bad choice');
    if (!['A', 'B'].includes(c.yesSide)) throw new Error('bad side');
    const ms = Number.isFinite(c.ms) ? Math.max(0, Math.min(Math.round(c.ms), 3600e3)) : null;
    return { s: c.s, pos: i + 1, yesSide: c.yesSide, rather: c.rather, trust: c.trust, ms };
  });
  return { id, condition, aiFreq, adviceUse, totalMs: Math.round(totalMs), choices: clean, version: String(version || '').slice(0, 20) };
}
