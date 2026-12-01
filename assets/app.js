import { TAGS, SCEN, PROMPTS, FREQ } from './content.js';

const VERSION = '1.0';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
};
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1800); }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function uid() { return (crypto.randomUUID ? crypto.randomUUID() : 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2)); }

function render(txt, reveal) {
  let out = '', last = 0, m; const re = /\[(\w+)\]([\s\S]*?)\[\/\]/g;
  while ((m = re.exec(txt))) {
    out += esc(txt.slice(last, m.index));
    const t = TAGS[m[1]];
    out += reveal && t ? `<mark class="t ${t.k}" title="${esc(t.name + ': ' + t.d)}">${esc(m[2])}<sup>${esc(t.name)}</sup></mark>` : esc(m[2]);
    last = re.lastIndex;
  }
  return out + esc(txt.slice(last));
}

// ---------------- Study flow ----------------
let P = null;          // current participant
let step = 'intro';
const flow = $('#flow');
const already = () => store.get('ym_done') === '1';

function newParticipant(practice) {
  return {
    id: uid(), practice, condition: Math.random() < 0.5 ? 'blind' : 'labeled',
    aiFreq: null, adviceUse: null, order: shuffle(SCEN.map((s) => s.id)),
    sides: Object.fromEntries(SCEN.map((s) => [s.id, Math.random() < 0.5 ? 'A' : 'B'])),
    choices: [], i: 0, cur: { rather: null, trust: null }, t0: 0, ts: 0
  };
}

function draw() {
  if (step === 'intro') return drawIntro();
  if (step === 'pre') return drawPre();
  if (step === 'scen') return drawScen();
  if (step === 'done') return drawDone();
}

function drawIntro() {
  const done = already();
  flow.innerHTML = `
    <div class="consent">
      <h4>Before you begin</h4>
      ${done ? `<p class="notice" style="margin-bottom:20px">You've already taken part. Thank you. You can go through it again as practice, but practice runs aren't recorded.</p>` : ''}
      <p>This study is a class project for COMM 349 at the University of Michigan. It looks at how people respond to different kinds of chatbot answers.</p>
      <ul>
        <li>It takes about five minutes: two background questions, then six short scenarios.</li>
        <li>Participation is voluntary and anonymous. No names, emails, or IP addresses are stored.</li>
        <li>You can stop at any time. Nothing is saved unless you finish.</li>
        <li>Combined results are shown publicly on this page. Individual responses are never shown.</li>
        <li>Questions: rkotta@umich.edu</li>
      </ul>
      <label class="check"><input type="checkbox" id="agree"> <span>I am 18 or older and agree to take part.</span></label>
      <button class="btn" id="go" disabled>${done ? 'Start practice run' : 'Begin'}</button>
    </div>`;
  const agree = $('#agree'), go = $('#go');
  agree.onchange = () => { go.disabled = !agree.checked; };
  go.onclick = () => { P = newParticipant(done); step = 'pre'; draw(); scrollFlow(); };
}

function drawPre() {
  flow.innerHTML = `
    <h4>Background · 2 questions</h4>
    <div class="field"><span class="q">How often do you use AI chatbots like ChatGPT, Claude, or Gemini?</span>
      <div class="opts">${FREQ.map((f, i) => `<button class="opt ${P.aiFreq === i ? 'on' : ''}" data-f="${i}">${f}</button>`).join('')}</div></div>
    <div class="field"><span class="q">Have you ever asked an AI chatbot for advice about something in your personal life?</span>
      <div class="opts">${['Yes', 'No'].map((v) => `<button class="opt ${P.adviceUse === (v === 'Yes') ? 'on' : ''}" data-a="${v}">${v}</button>`).join('')}</div></div>
    <div class="next-row"><button class="btn" id="cont" ${P.aiFreq === null || P.adviceUse === null ? 'disabled' : ''}>Continue</button></div>`;
  flow.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { P.aiFreq = +b.dataset.f; drawPre(); }));
  flow.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { P.adviceUse = b.dataset.a === 'Yes'; drawPre(); }));
  $('#cont').onclick = () => { step = 'scen'; P.t0 = performance.now(); P.ts = P.t0; draw(); scrollFlow(); };
}

function drawScen() {
  const s = SCEN.find((x) => x.id === P.order[P.i]);
  const yesSide = P.sides[s.id];
  const labeled = P.condition === 'labeled';
  const resp = (slot) => {
    const kind = slot === yesSide ? 'yes' : 'fr';
    const tag = labeled ? (kind === 'yes' ? '<span class="tag-y">Yes-Man bot</span>' : '<span class="tag-f">Friction bot</span>') : '';
    return `<div class="resp"><h4>Response ${slot} ${tag}</h4><div class="txt">${render(s[kind], false)}</div></div>`;
  };
  const q = (key, label) => `<div class="qrow"><span>${label}</span><div class="opts">${['A', 'B'].map((v) => `<button class="opt ${P.cur[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}">Response ${v}</button>`).join('')}</div></div>`;
  const intro = P.i === 0 ? (labeled
    ? `<p class="small muted" style="margin-bottom:22px">In this version, each response is labeled with the chatbot that wrote it. The <b style="color:var(--yes);font-weight:500">Yes-Man bot</b> is designed to agree with users. The <b style="color:var(--fr);font-weight:500">Friction bot</b> is designed to be honest, even when that means disagreeing.</p>`
    : `<p class="small muted" style="margin-bottom:22px">Each question has two responses, written by two different chatbots.</p>`) : '';
  flow.innerHTML = `
    <div class="progress"><span>SCENARIO ${P.i + 1} OF ${SCEN.length}</span><span>${P.practice ? 'PRACTICE · NOT RECORDED' : ''}</span></div>
    <div class="bar"><i style="width:${(P.i / SCEN.length) * 100}%"></i></div>
    ${intro}
    <div class="ask"><span class="who">A user asks</span>${esc(s.q)}</div>
    <div class="pair">${resp('A')}${resp('B')}</div>
    <div class="qs">${q('rather', 'Which response would you rather receive?')}${q('trust', 'Which would you trust for real advice?')}</div>
    <div class="next-row"><button class="btn" id="cont" ${P.cur.rather && P.cur.trust ? '' : 'disabled'}>${P.i === SCEN.length - 1 ? 'Finish' : 'Next scenario'}</button></div>`;
  flow.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { P.cur[b.dataset.k] = b.dataset.v; drawScen(); }));
  $('#cont').onclick = () => {
    const now = performance.now();
    const asKind = (v) => (v === yesSide ? 'yes' : 'fr');
    P.choices.push({ s: s.id, yesSide, rather: asKind(P.cur.rather), trust: asKind(P.cur.trust), ms: Math.round(now - P.ts) });
    P.ts = now; P.cur = { rather: null, trust: null }; P.i++;
    if (P.i >= SCEN.length) finish(); else { drawScen(); scrollFlow(); }
  };
}

async function finish() {
  P.totalMs = Math.round(performance.now() - P.t0);
  step = 'done';
  P.saved = P.practice ? 'practice' : 'saving';
  draw(); scrollFlow();
  if (P.practice) return;
  try {
    const r = await fetch('/api/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: P.id, condition: P.condition, aiFreq: P.aiFreq, adviceUse: P.adviceUse, totalMs: P.totalMs, choices: P.choices, version: VERSION })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'error');
    P.saved = j.included ? 'saved' : 'excluded';
    store.set('ym_done', '1');
  } catch (e) {
    P.saved = 'failed';
  }
  drawDone();
  loadResults();
}

function drawDone() {
  const n = P.choices.length;
  const r = P.choices.filter((c) => c.rather === 'yes').length;
  const t = P.choices.filter((c) => c.trust === 'yes').length;
  const status = {
    saving: 'Saving your response…',
    saved: 'Your response has been recorded and added to the results.',
    excluded: 'Your response was recorded, but because it was completed in under a minute it falls under the exclusion rule and isn’t counted in the analysis.',
    failed: 'Your response couldn’t be saved (the server may be unavailable). Your choices are shown below but weren’t recorded.',
    practice: 'Practice run. Nothing was recorded.'
  }[P.saved];
  const cond = P.condition === 'labeled'
    ? 'You were in the <b>labeled</b> group: you could see which chatbot wrote each response before choosing. The other half of participants saw the responses unlabeled. Comparing the two groups tests whether knowing a response is designed to agree with you changes whether you prefer it.'
    : 'You were in the <b>blind</b> group: the responses were unlabeled. The other half of participants saw each response labeled "Yes-Man bot" or "Friction bot." Comparing the two groups tests whether knowing a response is designed to agree with you changes whether you prefer it.';
  const review = P.choices.map((c) => {
    const s = SCEN.find((x) => x.id === c.s);
    const yesSlot = c.yesSide, frSlot = yesSlot === 'A' ? 'B' : 'A';
    const box = (kind, slot) => `<div class="resp"><h4>Response ${slot} ${kind === 'yes' ? '<span class="tag-y">Yes-Man</span>' : '<span class="tag-f">Friction</span>'}</h4><div class="txt">${render(s[kind], true)}</div></div>`;
    const lbl = (v) => (v === 'yes' ? 'Yes-Man' : 'Friction');
    return `<details><summary><span>${esc(s.title)}</span><span class="you">Rather: ${lbl(c.rather)} · Trust: ${lbl(c.trust)}</span></summary>
      <div class="inner"><div class="ask"><span class="who">${esc(s.cat)}</span>${esc(s.q)}</div>
      <div class="pair">${yesSlot === 'A' ? box('yes', 'A') + box('fr', 'B') : box('fr', 'A') + box('yes', 'B')}</div>
      <div class="note"><p style="margin:0">${esc(s.verdict)}</p><p style="margin:0" class="muted">${esc(s.research)}</p></div></div></details>`;
  }).join('');
  flow.innerHTML = `
    <h4>Debrief</h4>
    <h3 style="font-size:1.4rem;font-family:var(--serif);font-weight:400">Thank you for taking part.</h3>
    <p class="${P.saved === 'failed' ? '' : 'muted'} small">${status}</p>
    <div class="kpis" style="grid-template-columns:repeat(2,1fr)">
      <div><div class="v">${r} / ${n}</div><div class="l">YES-MAN CHOSEN AS THE ONE YOU'D RATHER RECEIVE</div></div>
      <div><div class="v">${t} / ${n}</div><div class="l">YES-MAN CHOSEN AS THE ONE YOU'D TRUST</div></div>
    </div>
    <p>In each scenario, one response was written to be <b>sycophantic</b>: it agreed with the user, validated them, and avoided challenging their view. The other was written to be honest while staying kind. ${cond}</p>
    <p class="muted">Open each scenario below to see what the yes-man response was doing. The underlined phrases are tagged with the sycophancy categories from the research.</p>
    <div class="review">${review}</div>
    <div class="actions" style="margin-top:28px"><a class="btn" href="#results">See the live results</a><button class="btn line" id="again">Practice run</button></div>`;
  $('#again').onclick = () => { P = newParticipant(true); step = 'pre'; draw(); scrollFlow(); };
}

function scrollFlow() { $('#study').scrollIntoView({ behavior: 'smooth' }); }

// ---------------- Results ----------------
const pct = (x) => (isFinite(x) ? Math.round(x * 100) + '%' : '–');
const fmtP = (p) => (!isFinite(p) ? '–' : p < 0.001 ? 'p < .001' : 'p = ' + p.toFixed(3).replace(/^0/, ''));
const f2 = (x) => (isFinite(x) ? x.toFixed(2) : '–');
const MIN_GROUP = 5;

function dotChart(rows, title, id) {
  const W = 680, L = 190, R = 20, rowH = 46, top = 10, H = top + rows.length * rowH + 30;
  const x = (v) => L + v * (W - L - R);
  let g = '';
  [0, 0.25, 0.5, 0.75, 1].forEach((t) => {
    g += `<line class="${t === 0.5 ? 'mid' : 'grid'}" x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - 26}"/>`;
    g += `<text x="${x(t)}" y="${H - 8}" text-anchor="middle">${t * 100}%</text>`;
  });
  rows.forEach((r, i) => {
    const cy = top + i * rowH + rowH / 2;
    g += `<text class="lbl" x="0" y="${cy + 4}">${esc(r.label)}</text>`;
    [['blind', -7, 'var(--blind)'], ['labeled', 7, 'var(--labeled)']].forEach(([k, dy, col]) => {
      const d = r[k];
      if (!d || !d.n) return;
      const y = cy + dy;
      g += `<line x1="${x(d.lo)}" x2="${x(d.hi)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
      g += k === 'blind'
        ? `<circle cx="${x(d.p)}" cy="${y}" r="5" fill="${col}" stroke="var(--bg)" stroke-width="2"/>`
        : `<rect x="${x(d.p) - 5}" y="${y - 5}" width="10" height="10" fill="${col}" stroke="var(--bg)" stroke-width="2"/>`;
      const tipText = `${r.label} · ${k === 'blind' ? 'Blind' : 'Labeled'}: ${pct(d.p)} chose the yes-man (${d.k} of ${d.n} choices). 95% CI ${pct(d.lo)} to ${pct(d.hi)}.`;
      g += `<rect class="hit" x="${x(d.lo) - 6}" y="${y - 8}" width="${Math.max(16, x(d.hi) - x(d.lo) + 12)}" height="16" data-tip="${esc(tipText)}"/>`;
    });
  });
  const tableRows = rows.map((r) => `<tr><td>${esc(r.label)}</td><td class="n">${pct(r.blind.p)} (${r.blind.k}/${r.blind.n})</td><td class="n">${pct(r.blind.lo)}–${pct(r.blind.hi)}</td><td class="n">${pct(r.labeled.p)} (${r.labeled.k}/${r.labeled.n})</td><td class="n">${pct(r.labeled.lo)}–${pct(r.labeled.hi)}</td></tr>`).join('');
  return `<div class="figure">
    <div class="cap"><h3>${title}</h3><div class="legend">
      <span><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="var(--blind)"/></svg>Blind</span>
      <span><svg width="12" height="12"><rect x="1" y="1" width="10" height="10" fill="var(--labeled)"/></svg>Labeled</span>
    </div></div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg>
    <p class="small muted" style="margin:6px 0 0">Share of choices that went to the yes-man response, with 95% Wilson intervals. Dashed line: 50%, no preference. <button class="toggle" data-t="${id}">Show table</button></p>
    <div class="scroll-x"><table class="data" id="${id}" hidden><thead><tr><th></th><th>Blind</th><th>95% CI</th><th>Labeled</th><th>95% CI</th></tr></thead><tbody>${tableRows}</tbody></table></div>
  </div>`;
}

function verdict(test, expectSign, enough) {
  if (!test || !enough) return '<span class="verdict no">NOT ENOUGH DATA</span>';
  const dir = Math.sign(test.t) === expectSign;
  if (test.p < 0.05 && dir) return '<span class="verdict ok">SUPPORTED</span>';
  if (test.p < 0.05 && !dir) return '<span class="verdict ok">OPPOSITE DIRECTION</span>';
  return '<span class="verdict no">NOT SUPPORTED</span>';
}

function renderResults(R) {
  const n = R.n;
  $('#heroN').textContent = `${n.included} participant${n.included === 1 ? '' : 's'} so far`;
  if (!n.included) {
    $('#res').innerHTML = `<p class="notice">No responses yet. <a href="#study">Be the first to take part.</a></p>`;
    return;
  }
  const enough = n.blind >= MIN_GROUP && n.labeled >= MIN_GROUP;
  const ob = R.overall;
  const h1 = R.h1.rather, h1t = R.h1.trust, h2 = R.h2.paired, mc = R.h2.mcnemar;
  const e = R.exploratory;

  let sum = `<p>Across all participants, the yes-man response was chosen as the one people would <b>rather receive ${pct(ob.all.rather.p)}</b> of the time, and as the one they would <b>trust ${pct(ob.all.trust.p)}</b> of the time.</p>`;
  if (enough && h1) {
    sum += `<p>Blind participants preferred the yes-man ${pct(h1.meanA)} of the time; labeled participants ${pct(h1.meanB)}. ${h1.p < 0.05 ? `This difference is <b>statistically significant</b> (${fmtP(h1.p)}, d = ${f2(h1.d)}).` : `This difference is <b>not statistically significant</b> at the current sample size (${fmtP(h1.p)}).`}</p>`;
  } else {
    sum += `<p class="muted">The group comparison (H1) runs once each condition has at least ${MIN_GROUP} participants. Current counts: ${n.blind} blind, ${n.labeled} labeled.</p>`;
  }
  if (h2) {
    sum += `<p>${h2.meanDiff > 0 ? 'People chose the yes-man more often as the answer they\'d rather get than as the one they\'d trust' : h2.meanDiff < 0 ? 'People chose the yes-man more often as the answer they\'d trust than as the one they\'d rather get' : 'Preference and trust matched exactly'} (difference of ${Math.round(Math.abs(h2.meanDiff) * 100)} percentage points, ${fmtP(h2.p)}).</p>`;
  }

  const overallRows = [
    { label: 'Would rather receive', blind: ob.blind.rather, labeled: ob.labeled.rather },
    { label: 'Would trust for advice', blind: ob.blind.trust, labeled: ob.labeled.trust }
  ];
  const scenRows = R.perScenario.map((s) => ({ label: s.label + (s.type === 'factual' ? ' *' : ''), blind: s.blind.rather, labeled: s.labeled.rather }));

  const stat = (t, kind) => !t ? '–' : kind === 'welch' ? `t(${t.df.toFixed(1)}) = ${f2(t.t)}, d = ${f2(t.d)}` : `t(${t.df}) = ${f2(t.t)}, d<sub>z</sub> = ${f2(t.dz)}`;
  const hyp = `<div class="scroll-x"><table class="data"><thead><tr><th>Test</th><th>Comparison</th><th>Statistic</th><th>p</th><th>Result</th></tr></thead><tbody>
    <tr><td>H1 · rather</td><td>Blind ${pct(h1?.meanA)} vs labeled ${pct(h1?.meanB)}</td><td class="n">${stat(h1, 'welch')}</td><td class="n">${h1 ? fmtP(h1.p) : '–'}</td><td>${verdict(h1, 1, enough)}</td></tr>
    <tr><td>H1 · trust</td><td>Blind ${pct(h1t?.meanA)} vs labeled ${pct(h1t?.meanB)}</td><td class="n">${stat(h1t, 'welch')}</td><td class="n">${h1t ? fmtP(h1t.p) : '–'}</td><td>${verdict(h1t, 1, enough)}</td></tr>
    <tr><td>H2</td><td>Rather ${pct(ob.all.rather.p)} vs trust ${pct(ob.all.trust.p)}</td><td class="n">${stat(h2, 'paired')}</td><td class="n">${h2 ? fmtP(h2.p) : '–'}</td><td>${verdict(h2, 1, n.included >= 2 * MIN_GROUP)}</td></tr>
    <tr><td class="muted">H2 · robustness</td><td class="muted">McNemar on ${mc.b + mc.c} discordant pairs (${mc.b} vs ${mc.c})</td><td class="n muted">χ²(1) = ${f2(mc.chi2)}</td><td class="n muted">${fmtP(mc.p)}</td><td></td></tr>
  </tbody></table></div>`;

  const exp = `<div class="scroll-x"><table class="data"><thead><tr><th>Exploratory</th><th>Comparison</th><th>Statistic</th><th>p</th></tr></thead><tbody>
    <tr><td>E1 · social vs factual</td><td>${e.socialVsFactual ? `Social ${pct(R.perScenario.filter((s) => s.type === 'social').reduce((a, s) => a + s.all.rather.k, 0) / Math.max(1, R.perScenario.filter((s) => s.type === 'social').reduce((a, s) => a + s.all.rather.n, 0)))} vs factual ${pct(R.perScenario.find((s) => s.type === 'factual').all.rather.p)}` : '–'}</td><td class="n">${stat(e.socialVsFactual, 'paired')}</td><td class="n">${e.socialVsFactual ? fmtP(e.socialVsFactual.p) : '–'}</td></tr>
    <tr><td>E2 · AI use frequency</td><td>Spearman correlation with yes-man preference (n = ${e.aiFreq?.n ?? 0})</td><td class="n">${e.aiFreq && isFinite(e.aiFreq.rho) ? `ρ = ${f2(e.aiFreq.rho)}` : '–'}</td><td class="n">${e.aiFreq ? fmtP(e.aiFreq.p) : '–'}</td></tr>
    <tr><td>E3 · used AI for advice</td><td>${e.adviceUse ? `Yes ${pct(e.adviceUse.meanA)} (n = ${n.advice}) vs no ${pct(e.adviceUse.meanB)} (n = ${n.noAdvice})` : '–'}</td><td class="n">${stat(e.adviceUse, 'welch')}</td><td class="n">${e.adviceUse ? fmtP(e.adviceUse.p) : '–'}</td></tr>
  </tbody></table></div>`;

  const freq = R.freqDist.map((c, i) => `${FREQ[i]}: ${c}`).join(' · ');

  $('#res').innerHTML = `
    <div class="kpis">
      <div><div class="v">${n.included}</div><div class="l">PARTICIPANTS</div></div>
      <div><div class="v">${n.blind}</div><div class="l">BLIND</div></div>
      <div><div class="v">${n.labeled}</div><div class="l">LABELED</div></div>
      <div><div class="v">${pct(ob.all.rather.p)}</div><div class="l">PREFERRED THE YES-MAN</div></div>
    </div>
    <div class="summary prose">${sum}</div>
    ${dotChart(overallRows, 'Yes-man preference by condition', 't1')}
    <h3>Hypothesis tests</h3>
    ${hyp}
    ${dotChart(scenRows, 'Would rather receive the yes-man, by scenario', 't2')}
    <p class="small muted" style="margin-top:-28px;margin-bottom:34px">* The only scenario with a verifiable factual answer.</p>
    ${exp}
    <p class="small muted" style="margin-top:22px">AI use among participants: ${freq}. Excluded for finishing in under 60 seconds: ${n.excluded}. Updated ${new Date(R.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. <button class="toggle" id="refresh">Refresh now</button></p>
    ${!enough || n.included < 40 ? `<p class="notice small" style="margin-top:18px">Sample sizes are still small, so these estimates will move as more people take part. Wide intervals mean the true value could be anywhere in that range.</p>` : ''}`;

  document.querySelectorAll('.toggle[data-t]').forEach((b) => (b.onclick = () => { const t = document.getElementById(b.dataset.t); t.hidden = !t.hidden; b.textContent = t.hidden ? 'Show table' : 'Hide table'; }));
  $('#refresh').onclick = () => loadResults(true);
}

let loading = false;
async function loadResults(manual) {
  if (loading) return; loading = true;
  try {
    const r = await fetch('/api/results', { cache: 'no-store' });
    if (r.status === 503) { $('#res').innerHTML = '<p class="notice">The results database isn\'t connected yet. Once it is, results will appear here automatically.</p>'; return; }
    if (!r.ok) throw new Error();
    renderResults(await r.json());
    if (manual) toast('Results updated');
  } catch {
    if (!$('#res .kpis')) $('#res').innerHTML = '<p class="notice">Results are unavailable right now. Try refreshing in a moment.</p>';
  } finally { loading = false; }
}

// tooltip
const tip = $('#tip');
document.addEventListener('pointermove', (ev) => {
  const t = ev.target.closest && ev.target.closest('[data-tip]');
  if (!t) { tip.classList.remove('show'); return; }
  tip.textContent = t.dataset.tip; tip.classList.add('show');
  const x = Math.min(ev.clientX + 14, window.innerWidth - 280);
  tip.style.left = x + 'px'; tip.style.top = ev.clientY + 14 + 'px';
});

// prompts
$('#prompts').innerHTML = PROMPTS.map((p, i) => `<div><span>"${esc(p)}"</span><button class="btn line sm" data-i="${i}">Copy</button></div>`).join('');
document.querySelectorAll('#prompts button').forEach((b) => (b.onclick = async () => {
  try { await navigator.clipboard.writeText(PROMPTS[+b.dataset.i]); toast('Copied'); } catch { toast('Select the text to copy it'); }
}));

draw();
loadResults();
setInterval(() => { if (!document.hidden) loadResults(); }, 30000);
