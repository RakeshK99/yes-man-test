import {
  mean, sd, wilson, spearman, oneSampleT, welchCI, pairedTCI, mannWhitney, wilcoxon,
  cronbachAlpha, ols, holm, chi2Table
} from './stats.js';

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
export const TABLE = 'responses_v2';

// Preregistered exclusion rules (applied in this order, each participant counted once)
export const MIN_TOTAL_MS = 90000;
export function exclusionReason(r) {
  if ((r.total_ms ?? 0) < MIN_TOTAL_MS) return 'fast';
  if (r.careful === false) return 'careless';
  if (r.saw_research === true) return 'sawResearch';
  return null;
}

const MIN_GROUP = 5;

function person(r) {
  const choices = typeof r.choices === 'string' ? JSON.parse(r.choices) : r.choices;
  const byId = Object.fromEntries(choices.map((c) => [c.s, c]));
  const prefItems = IDS.map((id) => byId[id].pref);
  const qualItems = IDS.map((id) => byId[id].qual);
  const social = SCENARIOS.filter((s) => s.type === 'social').map((s) => byId[s.id].pref);
  const factual = SCENARIOS.filter((s) => s.type === 'factual').map((s) => byId[s.id].pref);
  const pref = mean(prefItems), qual = mean(qualItems);
  return {
    condition: r.condition, qOrder: r.q_order, aiFreq: r.ai_freq, advice: r.advice_use,
    manip: r.manip, prior: r.prior, student: r.student,
    byId, prefItems, qualItems, pref, qual, gap: pref - qual,
    social: mean(social), factual: mean(factual)
  };
}

function compare(self, friend, key) {
  const a = self.map((p) => p[key]), b = friend.map((p) => p[key]);
  if (a.length < MIN_GROUP || b.length < MIN_GROUP) return { enough: false, nSelf: a.length, nFriend: b.length };
  return { enough: true, t: welchCI(a, b), mw: mannWhitney(a, b) };
}

export function analyze(rows) {
  const all = rows.map((r) => ({ ...r, reason: exclusionReason(r) }));
  const excluded = { fast: 0, careless: 0, sawResearch: 0 };
  all.forEach((r) => { if (r.reason) excluded[r.reason]++; });
  const people = all.filter((r) => !r.reason).map(person);
  const self = people.filter((p) => p.condition === 'self');
  const friend = people.filter((p) => p.condition === 'friend');

  // Descriptives: mean scores with 95% CI, tested against 0 (= no preference)
  const desc = {};
  for (const [name, g] of [['self', self], ['friend', friend], ['all', people]]) {
    desc[name] = {
      n: g.length,
      pref: oneSampleT(g.map((p) => p.pref)),
      qual: oneSampleT(g.map((p) => p.qual)),
      gap: oneSampleT(g.map((p) => p.gap)),
      leanYes: wilson(g.filter((p) => p.pref > 0).length, g.length)
    };
  }

  // Reliability of the 6-item composites
  const reliability = {
    pref: people.length >= 3 ? cronbachAlpha(people.map((p) => p.prefItems)) : NaN,
    qual: people.length >= 3 ? cronbachAlpha(people.map((p) => p.qualItems)) : NaN
  };

  // Confirmatory hypotheses
  const h1 = compare(self, friend, 'pref');
  const h2 = people.length >= 2 * MIN_GROUP
    ? { enough: true, t: pairedTCI(people.map((p) => p.pref), people.map((p) => p.qual)), wx: wilcoxon(people.map((p) => p.pref), people.map((p) => p.qual)) }
    : { enough: false, n: people.length };
  const h3 = compare(self, friend, 'gap');
  const adj = holm([h1.t?.p ?? NaN, h2.t?.p ?? NaN, h3.t?.p ?? NaN]);
  h1.pHolm = adj[0]; h2.pHolm = adj[1]; h3.pHolm = adj[2];

  // Covariate model: preference ~ self + AI use + prior knowledge + question order
  const covPeople = people.filter((p) => Number.isInteger(p.aiFreq));
  const model = self.length >= MIN_GROUP && friend.length >= MIN_GROUP && covPeople.length > 10
    ? ols(covPeople.map((p) => [p.condition === 'self' ? 1 : 0, p.aiFreq, p.prior === 'yes' ? 1 : 0, p.qOrder === 'qualFirst' ? 1 : 0]),
      covPeople.map((p) => p.pref), ['Self condition', 'AI use frequency', 'Prior knowledge', 'Quality asked first'])
    : null;

  // Manipulation check: did people imagine the perspective they were assigned?
  const cats = ['self', 'friend', 'other'];
  const manipTable = ['self', 'friend'].map((c) => cats.map((m) => people.filter((p) => p.condition === c && (m === 'other' ? !['self', 'friend'].includes(p.manip) : p.manip === m)).length));
  const manip = {
    table: manipTable,
    test: chi2Table(manipTable),
    pass: wilson(people.filter((p) => p.manip === p.condition).length, people.length)
  };

  // Sensitivity: exclude failed manipulation checks and people who already knew the topic
  const strict = people.filter((p) => p.manip === p.condition && p.prior !== 'yes');
  const sSelf = strict.filter((p) => p.condition === 'self'), sFriend = strict.filter((p) => p.condition === 'friend');
  const sensitivity = { n: strict.length, nSelf: sSelf.length, nFriend: sFriend.length, h1: compare(sSelf, sFriend, 'pref'), h3: compare(sSelf, sFriend, 'gap') };

  // Exploratory
  const perScenario = SCENARIOS.map((s) => ({
    ...s,
    self: oneSampleT(self.map((p) => p.byId[s.id].pref)),
    friend: oneSampleT(friend.map((p) => p.byId[s.id].pref)),
    nSelf: self.length, nFriend: friend.length
  }));
  const exploratory = {
    socialVsFactual: people.length >= 2 * MIN_GROUP ? pairedTCI(people.map((p) => p.social), people.map((p) => p.factual)) : null,
    aiFreq: spearman(covPeople.map((p) => p.aiFreq), covPeople.map((p) => p.pref)),
    questionOrder: compare(people.filter((p) => p.qOrder === 'prefFirst').map((p) => ({ ...p, condition: 'self' })), people.filter((p) => p.qOrder === 'qualFirst'), 'pref')
  };

  return {
    updatedAt: new Date().toISOString(),
    n: { total: all.length, included: people.length, self: self.length, friend: friend.length, excluded },
    freqDist: [0, 1, 2, 3].map((f) => people.filter((p) => p.aiFreq === f).length),
    priorDist: ['yes', 'no', 'unsure'].map((v) => people.filter((p) => p.prior === v).length),
    studentShare: wilson(people.filter((p) => p.student === true).length, people.filter((p) => p.student !== null && p.student !== undefined).length),
    desc, reliability, h1, h2, h3, model, manip, sensitivity, perScenario, exploratory
  };
}
