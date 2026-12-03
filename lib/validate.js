import { IDS } from './analyze.js';

const scale = (v) => Number.isInteger(v) && v >= -3 && v <= 3;

// Validates a submission and codes the answers so that positive = toward the yes-man response.
// The client sends raw answers on the A-to-B scale (-3 = strongly A, +3 = strongly B).
export function validateSubmission(body) {
  if (!body || typeof body !== 'object') throw new Error('bad body');
  const { id, condition, qOrder, aiFreq, adviceUse, student, manip, prior, careful, sawResearch, totalMs, choices, version } = body;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{8,64}$/.test(id)) throw new Error('bad id');
  if (!['self', 'friend'].includes(condition)) throw new Error('bad condition');
  if (!['prefFirst', 'qualFirst'].includes(qOrder)) throw new Error('bad qOrder');
  if (!Number.isInteger(aiFreq) || aiFreq < 0 || aiFreq > 3) throw new Error('bad aiFreq');
  if (typeof adviceUse !== 'boolean') throw new Error('bad adviceUse');
  if (student !== null && typeof student !== 'boolean') throw new Error('bad student');
  if (!['self', 'friend', 'other', 'unsure'].includes(manip)) throw new Error('bad manip');
  if (!['yes', 'no', 'unsure'].includes(prior)) throw new Error('bad prior');
  if (typeof careful !== 'boolean') throw new Error('bad careful');
  if (typeof sawResearch !== 'boolean') throw new Error('bad sawResearch');
  if (!Number.isFinite(totalMs) || totalMs < 0 || totalMs > 6 * 3600e3) throw new Error('bad totalMs');
  if (!Array.isArray(choices) || choices.length !== IDS.length) throw new Error('bad choices');
  const seen = new Set();
  const clean = choices.map((c, i) => {
    if (!c || !IDS.includes(c.s) || seen.has(c.s)) throw new Error('bad scenario');
    seen.add(c.s);
    if (!['A', 'B'].includes(c.yesSide)) throw new Error('bad side');
    if (!scale(c.rawPref) || !scale(c.rawQual)) throw new Error('bad rating');
    const code = (raw) => (c.yesSide === 'B' ? raw : -raw);
    const ms = Number.isFinite(c.ms) ? Math.max(0, Math.min(Math.round(c.ms), 3600e3)) : null;
    return { s: c.s, pos: i + 1, yesSide: c.yesSide, rawPref: c.rawPref, rawQual: c.rawQual, pref: code(c.rawPref), qual: code(c.rawQual), ms };
  });
  return { id, condition, qOrder, aiFreq, adviceUse, student, manip, prior, careful, sawResearch, totalMs: Math.round(totalMs), choices: clean, version: String(version || '').slice(0, 20) };
}
