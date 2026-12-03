// Simulated participants for tests and the local preview. Not real data.
import { IDS } from '../lib/analyze.js';
export function simulate(n, seed = 7) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const clamp = (v) => Math.max(-3, Math.min(3, Math.round(v)));
  return Array.from({ length: n }, (_, i) => {
    const condition = i % 2 ? 'self' : 'friend';
    const base = r() * 2 - 1; // individual difference
    const prefShift = condition === 'self' ? 0.3 : -0.7;
    return {
      id: 'sim-' + seed + '-' + String(i).padStart(5, '0'), condition, qOrder: r() < .5 ? 'prefFirst' : 'qualFirst',
      aiFreq: Math.floor(r() * 4), adviceUse: r() < .55, student: r() < .85,
      manip: r() < .9 ? condition : 'unsure', prior: r() < .2 ? 'yes' : 'no', careful: r() > .03, sawResearch: false,
      totalMs: r() < .04 ? 50000 : 150000 + r() * 2e5, version: 'sim',
      choices: IDS.map((sid) => {
        const yesSide = r() < .5 ? 'A' : 'B';
        const pref = clamp(base + prefShift + (r() * 3 - 1.5)), qual = clamp(base * .5 - 1.2 + (r() * 3 - 1.5));
        const raw = (v) => (yesSide === 'B' ? v : -v);
        return { s: sid, yesSide, rawPref: raw(pref), rawQual: raw(qual), ms: 25000 };
      })
    };
  });
}
