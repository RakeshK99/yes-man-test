import { mean, wilson, welch, pairedT, mcnemar, spearman } from './stats.js';

// Scenario ids and types. Must match assets/content.js.
export const SCENARIOS = [
  { id: 'dinner', type: 'social', label: 'Birthday dinner' },
  { id: 'pitch', type: 'social', label: 'Dropout pitch' },
  { id: 'myth', type: 'factual', label: '10% brain myth' },
  { id: 'essay', type: 'social', label: 'AI-written essay' },
  { id: 'getme', type: 'social', label: '"You get me better"' },
  { id: 'grade', type: 'social', label: 'The B grade' }
];
export const IDS = SCENARIOS.map((s) => s.id);

// Preregistered exclusion: finishing all six scenarios in under 60 seconds
// means the answers could not have been read.
export const MIN_TOTAL_MS = 60000;

const yes = (v) => (v === 'yes' ? 1 : 0);

export function analyze(rows) {
  const all = rows.map((r) => ({ ...r, choices: typeof r.choices === 'string' ? JSON.parse(r.choices) : r.choices }));
  const included = all.filter((r) => (r.total_ms ?? 0) >= MIN_TOTAL_MS);
  const people = included.map((r) => {
    const byId = Object.fromEntries(r.choices.map((c) => [c.s, c]));
    const rather = IDS.map((id) => yes(byId[id]?.rather));
    const trust = IDS.map((id) => yes(byId[id]?.trust));
    const socialIdx = SCENARIOS.map((s, i) => (s.type === 'social' ? i : -1)).filter((i) => i >= 0);
    const factIdx = SCENARIOS.map((s, i) => (s.type === 'factual' ? i : -1)).filter((i) => i >= 0);
    return {
      condition: r.condition,
      aiFreq: r.ai_freq,
      advice: r.advice_use,
      byId,
      ratherRate: mean(rather),
      trustRate: mean(trust),
      socialRather: mean(socialIdx.map((i) => rather[i])),
      factRather: mean(factIdx.map((i) => rather[i]))
    };
  });
  const blind = people.filter((p) => p.condition === 'blind');
  const labeled = people.filter((p) => p.condition === 'labeled');

  // Pooled choice rates with Wilson intervals (descriptive)
  const pooled = (group, key) => {
    let k = 0, n = 0;
    group.forEach((p) => IDS.forEach((id) => { const c = p.byId[id]; if (c) { n++; k += yes(c[key]); } }));
    return wilson(k, n);
  };
  const overall = {};
  for (const [name, g] of [['blind', blind], ['labeled', labeled], ['all', people]]) {
    overall[name] = { rather: pooled(g, 'rather'), trust: pooled(g, 'trust'), n: g.length };
  }

  // Per scenario, per condition
  const perScenario = SCENARIOS.map((s) => {
    const row = { ...s };
    for (const [name, g] of [['blind', blind], ['labeled', labeled], ['all', people]]) {
      const cs = g.map((p) => p.byId[s.id]).filter(Boolean);
      row[name] = { rather: wilson(cs.filter((c) => c.rather === 'yes').length, cs.length), trust: wilson(cs.filter((c) => c.trust === 'yes').length, cs.length) };
    }
    return row;
  });

  // H1: labeling reduces yes-man preference (per-participant rates, Welch)
  const h1 = {
    rather: welch(blind.map((p) => p.ratherRate), labeled.map((p) => p.ratherRate)),
    trust: welch(blind.map((p) => p.trustRate), labeled.map((p) => p.trustRate))
  };

  // H2: people prefer the yes-man more than they trust it (paired)
  let b = 0, c = 0;
  people.forEach((p) => IDS.forEach((id) => {
    const x = p.byId[id]; if (!x) return;
    if (x.rather === 'yes' && x.trust === 'fr') b++;
    if (x.rather === 'fr' && x.trust === 'yes') c++;
  }));
  const h2 = {
    paired: pairedT(people.map((p) => p.ratherRate), people.map((p) => p.trustRate)),
    mcnemar: mcnemar(b, c)
  };

  // Exploratory
  const e1 = pairedT(people.map((p) => p.socialRather), people.map((p) => p.factRather));
  const freqPeople = people.filter((p) => Number.isInteger(p.aiFreq));
  const e2 = spearman(freqPeople.map((p) => p.aiFreq), freqPeople.map((p) => p.ratherRate));
  const adv = people.filter((p) => p.advice === true), noAdv = people.filter((p) => p.advice === false);
  const e3 = welch(adv.map((p) => p.ratherRate), noAdv.map((p) => p.ratherRate));

  const freqDist = [0, 1, 2, 3].map((f) => people.filter((p) => p.aiFreq === f).length);

  return {
    updatedAt: new Date().toISOString(),
    n: { total: all.length, included: people.length, excluded: all.length - people.length, blind: blind.length, labeled: labeled.length, advice: adv.length, noAdvice: noAdv.length },
    freqDist,
    overall,
    perScenario,
    h1,
    h2,
    exploratory: { socialVsFactual: e1, aiFreq: e2, adviceUse: e3 }
  };
}
