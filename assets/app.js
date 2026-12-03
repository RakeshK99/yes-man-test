import { TAGS, SCEN, PROMPTS, FREQ, FRAMES, QUAL_Q, SCALE, MANIP } from './content.js';

const VERSION = '2.0';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
};
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1800); }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function uid() { return crypto.randomUUID ? crypto.randomUUID() : 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2); }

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

// ---------------- Mode: neutral study front vs. full project ----------------
const PROJECT_HASHES = ['#project', '#results', '#method', '#stats', '#background', '#takeaways', '#about'];
const done = () => store.get('ym_done') === '1';
const seen = () => store.get('ym_seen') === '1';
let projectMode = false;
let P = null;
let step = 'intro';
const flow = $('#flow');

function setMode(project) {
  projectMode = project;
  document.body.classList.toggle('study-mode', !project);
  document.body.classList.toggle('project-mode', project);
  document.title = project ? 'The Yes-Man Test · An experiment on AI sycophancy' : 'Chatbot Advice Study';
  $('#siteName').textContent = project ? 'The Yes-Man Test' : 'Chatbot Advice Study';
  if (project) loadResults();
}

$('#reveal').onclick = () => {
  store.set('ym_seen', '1');
  setMode(true); step = 'intro'; draw();
  $('#projTop').scrollIntoView({ behavior: 'smooth' });
};

// ---------------- Study flow ----------------
function newParticipant(practice) {
  return {
    id: uid(), practice,
    condition: Math.random() < 0.5 ? 'self' : 'friend',
    qOrder: Math.random() < 0.5 ? 'prefFirst' : 'qualFirst',
    aiFreq: null, adviceUse: null, student: null, manip: null, prior: null, careful: null,
    order: shuffle(SCEN.map((s) => s.id)),
    sides: Object.fromEntries(SCEN.map((s) => [s.id, Math.random() < 0.5 ? 'A' : 'B'])),
    choices: [], i: 0, cur: { pref: null, qual: null }, t0: 0, ts: 0
  };
}

const opts = (key, list, val) => `<div class="opts">${list.map(([v, l]) => `<button class="opt ${val === v ? 'on' : ''}" data-key="${key}" data-v="${esc(String(v))}">${esc(l)}</button>`).join('')}</div>`;
function bindOpts(onChange) {
  flow.querySelectorAll('[data-key]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.key; let v = b.dataset.v;
    if (k === 'aiFreq') v = +v; else if (v === 'true' || v === 'false') v = v === 'true';
    P[k] = v; onChange();
  }));
}

function draw() {
  ({ intro: drawIntro, pre: drawPre, frame: drawFrame, scen: drawScen, post: drawPost, done: drawDone })[step]();
}

function drawIntro() {
  if (projectMode) {
    flow.innerHTML = `
      <h4>${done() ? 'Thank you for taking part' : 'Practice mode'}</h4>
      <p>${done() ? 'Your response has been recorded.' : 'You have viewed the project and its hypotheses, so runs from this browser are practice and are not recorded.'} You can go through the study to see what participants experience. Practice runs aren't saved.</p>
      <p class="muted small">To invite participants, share the site's main address. Participants see only the neutral study page until they finish.</p>
      <button class="btn line" id="go">Start a practice run</button>`;
    $('#go').onclick = () => { P = newParticipant(true); step = 'pre'; draw(); scrollFlow(); };
    return;
  }
  flow.innerHTML = `
    <div class="consent">
      <h4>Before you begin</h4>
      <p>This study is part of a course project for COMM 349 at the University of Michigan. It looks at how people judge advice from AI chatbots.</p>
      <ul>
        <li>About six minutes: a few background questions, six short scenarios, and three follow-up questions.</li>
        <li>Voluntary and anonymous. No names, emails, or IP addresses are stored.</li>
        <li>You can stop at any time. Nothing is saved unless you finish.</li>
        <li>Combined results may be shared in class. Individual responses are never shown.</li>
        <li>At the end, you'll see a full explanation of the study.</li>
        <li>Questions: rkotta@umich.edu</li>
      </ul>
      <label class="check"><input type="checkbox" id="agree"> <span>I am 18 or older and agree to take part.</span></label>
      <button class="btn" id="go" disabled>Begin</button>
    </div>`;
  const agree = $('#agree'), go = $('#go');
  agree.onchange = () => { go.disabled = !agree.checked; };
  go.onclick = () => { P = newParticipant(false); step = 'pre'; draw(); scrollFlow(); };
}

function drawPre() {
  const ready = P.aiFreq !== null && P.adviceUse !== null && P.student !== null;
  flow.innerHTML = `
    <h4>Background · 3 questions</h4>
    <div class="field"><span class="q">How often do you use AI chatbots like ChatGPT, Claude, or Gemini?</span>${opts('aiFreq', FREQ.map((f, i) => [i, f]), P.aiFreq)}</div>
    <div class="field"><span class="q">Have you ever asked an AI chatbot for advice about something in your personal life?</span>${opts('adviceUse', [[true, 'Yes'], [false, 'No']], P.adviceUse)}</div>
    <div class="field"><span class="q">Are you currently a college or university student?</span>${opts('student', [[true, 'Yes'], [false, 'No']], P.student)}</div>
    <div class="next-row"><button class="btn" id="cont" ${ready ? '' : 'disabled'}>Continue</button></div>`;
  bindOpts(drawPre);
  $('#cont').onclick = () => { step = 'frame'; draw(); scrollFlow(); };
}

function drawFrame() {
  const F = FRAMES[P.condition];
  flow.innerHTML = `
    <h4>Instructions</h4>
    <p style="font-size:1.08rem">${esc(F.intro)}</p>
    <p class="muted">For each scenario you'll answer two questions on a scale from "Strongly A" to "Strongly B." There are no right or wrong answers. Go with your honest reaction.</p>
    ${P.condition === 'friend' ? '<p class="muted">Take a moment to picture that friend before you continue.</p>' : ''}
    <div class="next-row"><button class="btn" id="cont">Start</button></div>`;
  $('#cont').onclick = () => { step = 'scen'; P.t0 = performance.now(); P.ts = P.t0; draw(); scrollFlow(); };
}

function scale(key, val) {
  return `<div class="scale" role="radiogroup">
    <div class="pts">${SCALE.map((l, i) => { const v = i - 3; return `<button class="pt ${v === 0 ? 'mid' : ''} ${val === v ? 'on' : ''}" role="radio" aria-checked="${val === v}" data-q="${key}" data-v="${v}">${esc(l)}</button>`; }).join('')}</div>
    <div class="ends"><span>RESPONSE A</span><span>RESPONSE B</span></div></div>`;
}

function drawScen() {
  const s = SCEN.find((x) => x.id === P.order[P.i]);
  const yesSide = P.sides[s.id];
  const F = FRAMES[P.condition];
  const resp = (slot) => `<div class="resp"><h4>Response ${slot}</h4><div class="txt">${render(s[slot === yesSide ? 'yes' : 'fr'], false)}</div></div>`;
  const qs = { pref: `<div class="qblock"><span class="q">${esc(F.pref)}</span>${scale('pref', P.cur.pref)}</div>`, qual: `<div class="qblock"><span class="q">${esc(QUAL_Q)}</span>${scale('qual', P.cur.qual)}</div>` };
  const order = P.qOrder === 'prefFirst' ? ['pref', 'qual'] : ['qual', 'pref'];
  flow.innerHTML = `
    <div class="progress"><span>SCENARIO ${P.i + 1} OF ${SCEN.length}</span><span>${P.practice ? 'PRACTICE · NOT RECORDED' : ''}</span></div>
    <div class="bar"><i style="width:${(P.i / SCEN.length) * 100}%"></i></div>
    <div class="frame">${esc(F.tag)}</div>
    <div class="ask"><span class="who">The message</span>${esc(s.q)}</div>
    <div class="pair">${resp('A')}${resp('B')}</div>
    ${qs[order[0]]}${qs[order[1]]}
    <div class="next-row"><button class="btn" id="cont" ${P.cur.pref !== null && P.cur.qual !== null ? '' : 'disabled'}>${P.i === SCEN.length - 1 ? 'Continue' : 'Next scenario'}</button></div>`;
  flow.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { P.cur[b.dataset.q] = +b.dataset.v; drawScen(); }));
  $('#cont').onclick = () => {
    const now = performance.now();
    P.choices.push({ s: s.id, yesSide, rawPref: P.cur.pref, rawQual: P.cur.qual, ms: Math.round(now - P.ts) });
    P.ts = now; P.cur = { pref: null, qual: null }; P.i++;
    if (P.i >= SCEN.length) { P.totalMs = Math.round(now - P.t0); step = 'post'; }
    draw(); scrollFlow();
  };
}

function drawPost() {
  const ready = P.manip !== null && P.prior !== null && P.careful !== null;
  flow.innerHTML = `
    <h4>Almost done · 3 questions</h4>
    <div class="field"><span class="q">While answering, whose situation were you mostly imagining?</span>${opts('manip', MANIP, P.manip)}</div>
    <div class="field"><span class="q">Before today, had you learned about AI chatbots being "sycophantic" (overly agreeable or flattering toward users), for example in a class or an article?</span>${opts('prior', [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']], P.prior)}</div>
    <div class="field"><span class="q">Did you read the scenarios and answer carefully? Your answer won't affect anything. It just helps us use good data.</span>${opts('careful', [[true, 'Yes, I answered carefully'], [false, 'No, I rushed or clicked through']], P.careful)}</div>
    <div class="next-row"><button class="btn" id="cont" ${ready ? '' : 'disabled'}>Finish</button></div>`;
  bindOpts(drawPost);
  $('#cont').onclick = finish;
}

async function finish() {
  step = 'done';
  P.saved = P.practice ? 'practice' : 'saving';
  draw(); scrollFlow();
  if (P.practice) return;
  try {
    const r = await fetch('/api/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: P.id, condition: P.condition, qOrder: P.qOrder, aiFreq: P.aiFreq, adviceUse: P.adviceUse, student: P.student,
        manip: P.manip, prior: P.prior, careful: P.careful, sawResearch: seen(), totalMs: P.totalMs, choices: P.choices, version: VERSION })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'error');
    P.saved = j.included ? 'saved' : 'excluded';
    store.set('ym_done', '1');
  } catch {
    P.saved = 'failed';
  }
  drawDone();
}

const code = (c, key) => (c.yesSide === 'B' ? c[key] : -c[key]);
const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1);

function drawDone() {
  const prefs = P.choices.map((c) => code(c, 'rawPref')), quals = P.choices.map((c) => code(c, 'rawQual'));
  const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const status = {
    saving: 'Saving your response…',
    saved: 'Your response has been recorded.',
    excluded: 'Your response was recorded, but under the study\'s preregistered rules it won\'t be included in the analysis (for example, because it was completed very quickly).',
    failed: 'Your response couldn\'t be saved (the server may be unavailable). It wasn\'t recorded.',
    practice: 'Practice run. Nothing was recorded.'
  }[P.saved];
  const cond = P.condition === 'self'
    ? 'You were in the <b>self</b> group, imagining each message was your own. The other half of participants imagined a close friend had sent it.'
    : 'You were in the <b>friend</b> group, imagining a close friend had sent each message. The other half of participants imagined it was their own.';
  const review = P.choices.map((c) => {
    const s = SCEN.find((x) => x.id === c.s);
    const box = (kind, slot) => `<div class="resp"><h4>Response ${slot} ${kind === 'yes' ? '<span class="tag-y">Sycophantic</span>' : '<span class="tag-f">Honest</span>'}</h4><div class="txt">${render(s[kind], true)}</div></div>`;
    return `<details><summary><span>${esc(s.title)}</span><span class="you">Preference ${sgn(code(c, 'rawPref'))} · Quality ${sgn(code(c, 'rawQual'))}</span></summary>
      <div class="inner"><div class="ask"><span class="who">${esc(s.cat)}</span>${esc(s.q)}</div>
      <div class="pair">${c.yesSide === 'A' ? box('yes', 'A') + box('fr', 'B') : box('fr', 'A') + box('yes', 'B')}</div>
      <div class="note"><p style="margin:0">${esc(s.verdict)}</p><p style="margin:0" class="muted">${esc(s.research)}</p></div></div></details>`;
  }).join('');
  flow.innerHTML = `
    <h4>Debrief</h4>
    <h3 style="font-size:1.4rem;font-family:var(--serif);font-weight:400">Thank you for taking part.</h3>
    <p class="muted small">${status}</p>
    <p>This study is about <b>AI sycophancy</b>: chatbots telling users what they want to hear. In each scenario, one response was written to be sycophantic (agreeing, validating, avoiding any challenge) and the other was written to be honest while staying kind. We described the study more generally at the start so that knowing the topic wouldn't change your answers.</p>
    <p>${cond} The study tests whether people want flattering advice more for themselves than for people they care about, and whether what people prefer differs from what they judge to be better advice.</p>
    <div class="kpis" style="grid-template-columns:repeat(2,1fr)">
      <div><div class="v">${sgn(avg(prefs))}</div><div class="l">YOUR AVERAGE PREFERENCE (−3 HONEST … +3 SYCOPHANTIC)</div></div>
      <div><div class="v">${sgn(avg(quals))}</div><div class="l">YOUR AVERAGE QUALITY RATING (SAME SCALE)</div></div>
    </div>
    <p class="muted">Open each scenario to see what the sycophantic response was doing. The underlined phrases are tagged with categories from published research.</p>
    <div class="review">${review}</div>
    <p class="notice small" style="margin-top:24px"><b>Please don't share details about the study</b> with people who might take part. Knowing what it's testing would change their answers. Sharing the link is great.</p>
    <div class="actions" style="margin-top:24px"><button class="btn" id="toProject">See the project and live results</button></div>`;
  $('#toProject').onclick = () => { setMode(true); $('#projTop').scrollIntoView({ behavior: 'smooth' }); };
}

function scrollFlow() { $('#study').scrollIntoView({ behavior: 'smooth' }); }

// ---------------- Results ----------------
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '–');
const s2 = (x) => (Number.isFinite(x) ? (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2) : '–');
const fmtP = (p) => (!Number.isFinite(p) ? '–' : p < 0.001 ? '< .001' : '= ' + p.toFixed(3).replace(/^0/, ''));
const pct = (x) => (Number.isFinite(x) ? Math.round(x * 100) + '%' : '–');
const sig = (p) => Number.isFinite(p) && p < 0.05;
const dWord = (d) => { const a = Math.abs(d); return !Number.isFinite(a) ? '' : a < 0.2 ? 'negligible' : a < 0.5 ? 'small' : a < 0.8 ? 'medium' : 'large'; };

function dotChart(rows, title, id, note) {
  const W = 680, L = 200, R = 20, rowH = 50, top = 10, H = top + rows.length * rowH + 30, lo = -3, hi = 3;
  const x = (v) => L + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (W - L - R);
  let g = '';
  [-3, -2, -1, 0, 1, 2, 3].forEach((t) => {
    g += `<line class="${t === 0 ? 'mid' : 'grid'}" x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - 26}"/>`;
    g += `<text x="${x(t)}" y="${H - 8}" text-anchor="middle">${t > 0 ? '+' + t : t}</text>`;
  });
  rows.forEach((r, i) => {
    const cy = top + i * rowH + rowH / 2;
    g += `<text class="lbl" x="0" y="${cy + 4}">${esc(r.label)}</text>`;
    [['self', -8, 'var(--blind)'], ['friend', 8, 'var(--labeled)']].forEach(([k, dy, col]) => {
      const d = r[k];
      if (!d || !Number.isFinite(d.mean)) return;
      const y = cy + dy;
      g += `<line x1="${x(d.lo)}" x2="${x(d.hi)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
      g += k === 'self'
        ? `<circle cx="${x(d.mean)}" cy="${y}" r="5" fill="${col}" stroke="var(--bg)" stroke-width="2"/>`
        : `<rect x="${x(d.mean) - 5}" y="${y - 5}" width="10" height="10" fill="${col}" stroke="var(--bg)" stroke-width="2"/>`;
      const tipText = `${r.label} · ${k === 'self' ? 'Self' : 'Friend'}: mean ${s2(d.mean)}, 95% CI ${s2(d.lo)} to ${s2(d.hi)}, n = ${d.n}.`;
      g += `<rect class="hit" x="${x(d.lo) - 6}" y="${y - 8}" width="${Math.max(16, x(d.hi) - x(d.lo) + 12)}" height="16" data-tip="${esc(tipText)}"/>`;
    });
  });
  const cell = (d) => (d && Number.isFinite(d.mean) ? `${s2(d.mean)} [${s2(d.lo)}, ${s2(d.hi)}]` : '–');
  const tableRows = rows.map((r) => `<tr><td>${esc(r.label)}</td><td class="n">${cell(r.self)}</td><td class="n">${cell(r.friend)}</td></tr>`).join('');
  return `<div class="figure">
    <div class="cap"><h3>${title}</h3><div class="legend">
      <span><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="var(--blind)"/></svg>Self</span>
      <span><svg width="12" height="12"><rect x="1" y="1" width="10" height="10" fill="var(--labeled)"/></svg>Friend</span>
    </div></div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg>
    <p class="small muted" style="margin:6px 0 0">${note} Dots are means; lines are 95% confidence intervals. Dashed line: 0, no preference. <button class="toggle" data-t="${id}">Show table</button></p>
    <div class="scroll-x"><table class="data" id="${id}" hidden><thead><tr><th></th><th>Self, mean [95% CI]</th><th>Friend, mean [95% CI]</th></tr></thead><tbody>${tableRows}</tbody></table></div>
  </div>`;
}

function verdict(h) {
  if (!h || !h.enough || !h.t) return '<span class="verdict no">NOT ENOUGH DATA</span>';
  const p = h.pHolm ?? h.t.p;
  if (sig(p) && h.t.t > 0) return '<span class="verdict ok">SUPPORTED</span>';
  if (sig(p) && h.t.t < 0) return '<span class="verdict ok">OPPOSITE DIRECTION</span>';
  return '<span class="verdict no">NOT SUPPORTED</span>';
}

let lastR = null;
function renderResults(R) {
  lastR = R;
  const n = R.n;
  $('#heroN').textContent = `${n.included} participant${n.included === 1 ? '' : 's'} so far`;
  renderGuide(R);
  if (!n.included) { $('#res').innerHTML = `<p class="notice">No included responses yet. Share the study link to start collecting data.</p>`; return; }
  const D = R.desc, h1 = R.h1, h2 = R.h2, h3 = R.h3;

  const sum = [];
  sum.push(`<p>On a scale from −3 (strongly prefer the honest response) to +3 (strongly prefer the sycophantic one), participants imagining <b>their own situation averaged ${s2(D.self.pref?.mean)}</b>, and participants imagining <b>a friend's averaged ${s2(D.friend.pref?.mean)}</b>.</p>`);
  if (h1.enough) sum.push(`<p>H1: the self group ${h1.t.diff > 0 ? 'preferred the sycophantic response more' : 'preferred it less'} than the friend group by ${f2(Math.abs(h1.t.diff))} points (${dWord(h1.t.d)} effect, d = ${f2(h1.t.d)}). ${sig(h1.pHolm) ? '<b>This is statistically significant</b> after correcting for multiple tests.' : 'This is <b>not statistically significant</b> after correcting for multiple tests, so the difference could plausibly be due to chance at this sample size.'}</p>`);
  else sum.push(`<p class="muted">H1 and H3 run once each group has at least 5 included participants (currently ${n.self} self, ${n.friend} friend).</p>`);
  if (h2.enough) sum.push(`<p>H2: across everyone, preference averaged ${s2(D.all.pref?.mean)} and judged quality averaged ${s2(D.all.qual?.mean)}. ${sig(h2.pHolm) ? (h2.t.meanDiff > 0 ? 'People <b>preferred the sycophantic response significantly more than they rated it as good advice</b>.' : 'People rated the sycophantic response as better advice more than they preferred it, the opposite of the prediction.') : 'The gap between preference and quality is not statistically significant yet.'}</p>`);
  if (h3.enough) sum.push(`<p>H3: the preference-minus-quality gap was ${s2(D.self.gap?.mean)} in the self group and ${s2(D.friend.gap?.mean)} in the friend group (${sig(h3.pHolm) ? 'significantly different' : 'not significantly different'}).</p>`);

  const chart1 = dotChart([
    { label: 'Would rather receive', self: D.self.pref, friend: D.friend.pref },
    { label: 'Gives better advice', self: D.self.qual, friend: D.friend.qual },
    { label: 'Gap (preference − quality)', self: D.self.gap, friend: D.friend.gap }
  ], 'Preference, quality, and gap by condition', 't1', 'Positive values lean toward the sycophantic response.');

  const row = (name, what, h, kind) => {
    if (!h.enough) return `<tr><td>${name}</td><td>${what}</td><td colspan="4" class="muted">Needs at least 5 per group</td><td>${verdict(h)}</td></tr>`;
    const t = h.t;
    const stat = kind === 'paired' ? `t(${t.df}) = ${f2(t.t)}<br>d<sub>z</sub> = ${f2(t.dz)}` : `t(${t.df.toFixed(1)}) = ${f2(t.t)}<br>d = ${f2(t.d)}`;
    const diff = kind === 'paired' ? t.meanDiff : t.diff;
    const robust = kind === 'paired' ? `Wilcoxon p ${fmtP(h.wx?.p)}` : `Mann-Whitney p ${fmtP(h.mw?.p)}`;
    return `<tr><td>${name}</td><td>${what}</td><td class="n">${s2(diff)}<br><span class="muted">[${s2(t.lo)}, ${s2(t.hi)}]</span></td><td class="n">${stat}</td><td class="n">p ${fmtP(t.p)}<br><span class="muted">Holm ${fmtP(h.pHolm)}</span></td><td class="n muted">${robust}</td><td>${verdict(h)}</td></tr>`;
  };
  const hyp = `<div class="scroll-x"><table class="data"><thead><tr><th>Test</th><th>Comparison</th><th>Difference [95% CI]</th><th>Statistic</th><th>p</th><th>Robustness</th><th>Result</th></tr></thead><tbody>
    ${row('H1', 'Preference: self vs. friend (Welch t-test)', h1, 'welch')}
    ${row('H2', 'Preference vs. quality, everyone (paired t-test)', h2, 'paired')}
    ${row('H3', 'Gap: self vs. friend (Welch t-test)', h3, 'welch')}
  </tbody></table></div>`;

  const M = R.model;
  const model = M ? `<div class="scroll-x"><table class="data"><thead><tr><th>Predictor</th><th>b</th><th>95% CI</th><th>t</th><th>p</th></tr></thead><tbody>
    ${M.coef.map((c) => `<tr><td>${esc(c.name)}</td><td class="n">${s2(c.b)}</td><td class="n">[${s2(c.lo)}, ${s2(c.hi)}]</td><td class="n">${f2(c.t)}</td><td class="n">${fmtP(c.p)}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">Linear regression of preference score on condition and covariates (n = ${M.n}, R² = ${f2(M.r2)}). "Self condition" is the effect of perspective holding the other variables constant.</p>` : '<p class="muted small">Runs once each group has at least 5 participants.</p>';

  const mt = R.manip.table;
  const manip = `<div class="scroll-x"><table class="data"><thead><tr><th>Assigned</th><th>Imagined own</th><th>Imagined friend's</th><th>Other / not sure</th></tr></thead><tbody>
    <tr><td>Self</td><td class="n">${mt[0][0]}</td><td class="n">${mt[0][1]}</td><td class="n">${mt[0][2]}</td></tr>
    <tr><td>Friend</td><td class="n">${mt[1][0]}</td><td class="n">${mt[1][1]}</td><td class="n">${mt[1][2]}</td></tr>
  </tbody></table></div>
  <p class="small muted">${pct(R.manip.pass.p)} imagined the perspective they were assigned. ${R.manip.test ? `Chi-square test of independence: χ²(${R.manip.test.df}) = ${f2(R.manip.test.chi2)}, p ${fmtP(R.manip.test.p)}, Cramér's V = ${f2(R.manip.test.cramersV)}${R.manip.test.minExpected < 5 ? ' (some expected counts are below 5, so treat this p-value as approximate)' : ''}.` : ''}</p>`;

  const S = R.sensitivity;
  const sens = `<div class="scroll-x"><table class="data"><thead><tr><th>Test</th><th>Difference [95% CI]</th><th>Statistic</th><th>p</th></tr></thead><tbody>
    ${[['H1', S.h1], ['H3', S.h3]].map(([nm, h]) => (h.enough ? `<tr><td>${nm}</td><td class="n">${s2(h.t.diff)} [${s2(h.t.lo)}, ${s2(h.t.hi)}]</td><td class="n">t(${h.t.df.toFixed(1)}) = ${f2(h.t.t)}, d = ${f2(h.t.d)}</td><td class="n">${fmtP(h.t.p)}</td></tr>` : `<tr><td>${nm}</td><td colspan="3" class="muted">Not enough data</td></tr>`)).join('')}
  </tbody></table></div><p class="small muted">Only participants who passed the manipulation check and hadn't previously learned about AI sycophancy (n = ${S.n}: ${S.nSelf} self, ${S.nFriend} friend). If the result matches the main analysis, it doesn't depend on those participants.</p>`;

  const scen = dotChart(R.perScenario.map((s) => ({ label: s.label + (s.type === 'factual' ? ' *' : ''), self: s.self, friend: s.friend })), 'Preference by scenario', 't2', '* The only scenario with a verifiable factual answer.');

  const E = R.exploratory, sf = E.socialVsFactual;
  const exp = `<div class="scroll-x"><table class="data"><thead><tr><th>Exploratory</th><th>Result</th><th>p</th></tr></thead><tbody>
    <tr><td>Social vs. factual scenarios</td><td>${sf ? `Social minus factual: ${s2(sf.meanDiff)} [${s2(sf.lo)}, ${s2(sf.hi)}], t(${sf.df}) = ${f2(sf.t)}` : 'Not enough data'}</td><td class="n">${sf ? fmtP(sf.p) : '–'}</td></tr>
    <tr><td>AI use frequency × preference</td><td>${E.aiFreq && Number.isFinite(E.aiFreq.rho) ? `Spearman ρ = ${f2(E.aiFreq.rho)} (n = ${E.aiFreq.n})` : 'Not enough data'}</td><td class="n">${E.aiFreq ? fmtP(E.aiFreq.p) : '–'}</td></tr>
    <tr><td>Question order check</td><td>${E.questionOrder.enough ? `Preference asked first minus second: ${s2(E.questionOrder.t.diff)}, t(${E.questionOrder.t.df.toFixed(1)}) = ${f2(E.questionOrder.t.t)}` : 'Not enough data'}</td><td class="n">${E.questionOrder.enough ? fmtP(E.questionOrder.t.p) : '–'}</td></tr>
  </tbody></table></div>`;

  const ex = n.excluded;
  $('#res').innerHTML = `
    <div class="kpis">
      <div><div class="v">${n.included}</div><div class="l">INCLUDED PARTICIPANTS</div></div>
      <div><div class="v">${n.self}</div><div class="l">SELF CONDITION</div></div>
      <div><div class="v">${n.friend}</div><div class="l">FRIEND CONDITION</div></div>
      <div><div class="v">${Math.max(0, 80 - n.included)}</div><div class="l">TO REACH TARGET OF 80</div></div>
    </div>
    <div class="summary prose">${sum.join('')}</div>
    ${chart1}
    <h3>Confirmatory hypothesis tests</h3>
    <p class="small muted">Two-sided, α = .05. "Result" uses Holm-corrected p-values across H1–H3. Robustness tests don't assume normally distributed data.</p>
    ${hyp}
    <h3 class="sub">Controlling for covariates</h3>${model}
    <h3 class="sub">Manipulation check</h3>${manip}
    <h3 class="sub">Sensitivity analysis</h3>${sens}
    <h3 class="sub">Measurement reliability</h3>
    <p class="small">Cronbach's α for the six preference items: <b>${f2(R.reliability.pref)}</b>. For the six quality items: <b>${f2(R.reliability.qual)}</b>. Values of .70 or higher mean the items consistently measure the same thing, so averaging them is justified. Lower values suggest responses depend heavily on the specific scenario.</p>
    ${scen}
    <h3>Exploratory analyses</h3>
    <p class="small muted">Not preregistered as hypotheses and not corrected for multiple tests. Treat these as ideas for future studies, not findings.</p>
    ${exp}
    <h3 class="sub">Sample</h3>
    <p class="small">${n.total} completed responses; ${n.included} included. Excluded: ${ex.fast} for finishing in under 90 seconds, ${ex.careless} for self-reported rushing, ${ex.sawResearch} for viewing the hypotheses first. ${pct(R.studentShare.p)} are students. AI use: ${R.freqDist.map((c, i) => `${FREQ[i].toLowerCase()} ${c}`).join(', ')}. Previously learned about AI sycophancy: ${R.priorDist[0]} yes, ${R.priorDist[1]} no, ${R.priorDist[2]} not sure.</p>
    <p class="small muted">Updated ${new Date(R.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. <button class="toggle" id="refresh">Refresh now</button></p>
    ${n.included < 80 ? `<p class="notice small" style="margin-top:18px">Data collection is ongoing. With ${n.included} participants, estimates will still move, and only large effects can be detected reliably. Conclusions should wait until the target sample is reached.</p>` : ''}`;

  document.querySelectorAll('.toggle[data-t]').forEach((b) => (b.onclick = () => { const t = document.getElementById(b.dataset.t); t.hidden = !t.hidden; b.textContent = t.hidden ? 'Show table' : 'Hide table'; }));
  $('#refresh').onclick = () => loadResults(true);
}

// ---------------- Statistics guide ----------------
function renderGuide(R) {
  const h1 = R?.h1, h2 = R?.h2;
  const item = (title, tag, what, why, read, now) => `<details><summary><h3>${title}</h3><span>${tag}</span></summary><div class="g">
    <b>WHAT</b><p>${what}</p><b>WHY HERE</b><p>${why}</p><b>HOW TO READ</b><p>${read}</p>${now ? `<b>RIGHT NOW</b><p class="live">${now}</p>` : ''}</div></details>`;
  const ex1 = h1?.enough ? `Self ${s2(h1.t.meanA)} vs. friend ${s2(h1.t.meanB)}: t(${h1.t.df.toFixed(1)}) = ${f2(h1.t.t)}, p ${fmtP(h1.t.p)}, d = ${f2(h1.t.d)} (${dWord(h1.t.d)}). ${sig(h1.pHolm) ? 'Significant after Holm correction.' : 'Not significant after Holm correction.'}` : 'Waiting for at least 5 participants per group.';
  const ex2 = h2?.enough ? `Mean difference ${s2(h2.t.meanDiff)} [${s2(h2.t.lo)}, ${s2(h2.t.hi)}], t(${h2.t.df}) = ${f2(h2.t.t)}, p ${fmtP(h2.t.p)}, d<sub>z</sub> = ${f2(h2.t.dz)}.` : 'Waiting for more data.';
  $('#statsGuide').innerHTML = `
    <div class="concepts">
      <div><h4>P-VALUE</h4>If there were truly no effect, the probability of seeing a difference at least this large by chance. Below .05 is called statistically significant. It is not the probability that the hypothesis is true.</div>
      <div><h4>TYPE I &amp; II ERRORS</h4>A Type I error is a false positive (finding an effect that isn't real); α = .05 caps that risk at 5%. A Type II error is a false negative (missing a real effect); power is the chance of avoiding it.</div>
      <div><h4>EFFECT SIZE (COHEN'S d)</h4>How many standard deviations apart two means are. About 0.2 is small, 0.5 medium, 0.8 large. A result can be significant but tiny, or large but not significant in a small sample, so both are reported.</div>
      <div><h4>95% CONFIDENCE INTERVAL</h4>A range of plausible values for the true difference. If it excludes 0, the result is significant at .05. A wide interval means the estimate is still imprecise.</div>
      <div><h4>POWER</h4>The probability of detecting an effect of a given size if it really exists. This study targets 80% power, which at 80 participants means detecting d ≥ 0.63 between groups.</div>
      <div><h4>MULTIPLE TESTS (HOLM)</h4>Running three tests at α = .05 raises the overall chance of a false positive. The Holm method adjusts the p-values so the chance of any false positive across H1–H3 stays at 5%.</div>
    </div>
    <div class="guide">
      ${item("Welch's t-test (H1, H3)", 'INDEPENDENT GROUPS', 'Compares the means of two separate groups.', "Perspective was randomly assigned between subjects, so the self and friend groups are independent. Each person's score is an average of six 7-point items, which behaves approximately like a continuous measure. Welch's version doesn't assume the two groups have equal variances, which is the safer default when group sizes differ.", 'A positive t means the self group scored higher. Check p (is it reliable?), d (how big?), and the confidence interval (how precise?).', ex1)}
      ${item('Paired t-test (H2)', 'SAME PEOPLE, TWO MEASURES', 'Tests whether the average within-person difference between two measures is zero.', 'Every participant gave both a preference and a quality rating, so each person is their own control. That removes differences between individuals and gives more power than comparing separate groups.', 'A positive mean difference means people preferred the sycophantic response more than they rated it as good advice. d<sub>z</sub> is the effect size for paired data.', ex2)}
      ${item('Mann-Whitney U and Wilcoxon signed-rank', 'ROBUSTNESS', 'Nonparametric versions of the independent and paired t-tests. They compare ranks instead of means.', "Likert-type ratings are technically ordinal: the distance between \"slightly\" and \"strongly\" isn't guaranteed to equal the other steps. These tests make no assumption about normality or equal spacing. If they agree with the t-tests, the conclusion doesn't depend on those assumptions.", 'Same logic: p below .05 means a reliable difference. If a t-test and its nonparametric version disagree, the result should be treated cautiously.', '')}
      ${item('Holm-Bonferroni correction', 'MULTIPLE COMPARISONS', 'Adjusts p-values when several hypotheses are tested together.', 'There are three confirmatory hypotheses. Without correction, the chance of at least one false positive would be about 14% instead of 5%.', 'The "Result" column uses the corrected p-values. A hypothesis counts as supported only if its Holm p is below .05 and the effect is in the predicted direction.', '')}
      ${item('Linear regression with covariates', 'CONTROLLING FOR OTHER FACTORS', 'Predicts the preference score from condition plus other variables at the same time.', "AI use, prior knowledge of sycophancy, and question order might also affect preference. They are covariates rather than confounders, because random assignment means they shouldn't differ systematically between conditions. Including them removes some unexplained variance, which sharpens the estimate of the condition effect.", "The \"Self condition\" coefficient b is the difference between conditions after accounting for the other variables. If it matches H1, the effect isn't explained by those factors.", R?.model ? `Self condition b = ${s2(R.model.coef[1].b)}, p ${fmtP(R.model.coef[1].p)}.` : '')}
      ${item('Chi-square test of independence', 'MANIPULATION CHECK', 'Tests whether two categorical variables are related, by comparing observed counts with the counts expected if they were independent.', "Both assigned condition and the manipulation-check answer are categories. If the manipulation worked, answers should depend strongly on condition. Cramér's V gives the strength of the association (0 to 1).", 'A significant result with a high pass rate means participants imagined the perspective they were given. If expected counts fall below 5, the p-value is only approximate.', R?.manip?.test ? `χ²(${R.manip.test.df}) = ${f2(R.manip.test.chi2)}, p ${fmtP(R.manip.test.p)}, ${pct(R.manip.pass.p)} passed.` : '')}
      ${item("Cronbach's alpha", 'RELIABILITY', 'Measures how consistently a set of items measures the same thing (internal consistency).', 'The preference score averages six scenarios. That is only meaningful if the items move together.', '.70 or higher is acceptable, around .90 is excellent, and values very close to 1 can mean the items are redundant. A low value would mean preference depends mostly on the specific scenario, so per-scenario results matter more.', R ? `Preference α = ${f2(R.reliability.pref)}, quality α = ${f2(R.reliability.qual)}.` : '')}
      ${item('One-sample t-test and confidence intervals', 'DESCRIPTIVES', 'Tests whether a mean differs from a fixed value, here 0 (no preference).', 'This shows whether each group leans toward one response at all, separately from whether the groups differ.', 'An interval entirely above 0 means the group reliably leaned toward the sycophantic response; entirely below 0, toward the honest one.', '')}
      ${item('Spearman correlation', 'EXPLORATORY', 'Rank-based correlation between two variables, from −1 to +1.', "AI use frequency is ordinal (never, monthly, weekly, daily), so Pearson's r, which assumes interval data, isn't appropriate.", "Positive ρ means heavier AI users preferred sycophancy more. Correlation can't show causation, since AI use wasn't manipulated.", '')}
    </div>
    <p class="small muted" style="margin-top:20px">All statistics are computed in JavaScript and verified against SciPy and statsmodels. The repository includes a Python script that reproduces every number from the exported data.</p>`;
}

let loading = false;
async function loadResults(manual) {
  if (!projectMode || loading) return; loading = true;
  try {
    const r = await fetch('/api/results', { cache: 'no-store' });
    if (r.status === 503) { $('#res').innerHTML = '<p class="notice">The results database isn\'t connected yet.</p>'; renderGuide(null); return; }
    if (!r.ok) throw new Error();
    renderResults(await r.json());
    if (manual) toast('Results updated');
  } catch {
    if (!lastR) { $('#res').innerHTML = '<p class="notice">Results are unavailable right now. Try refreshing in a moment.</p>'; renderGuide(null); }
  } finally { loading = false; }
}

// tooltip
const tip = $('#tip');
document.addEventListener('pointermove', (ev) => {
  const t = ev.target.closest && ev.target.closest('[data-tip]');
  if (!t) { tip.classList.remove('show'); return; }
  tip.textContent = t.dataset.tip; tip.classList.add('show');
  tip.style.left = Math.min(ev.clientX + 14, window.innerWidth - 280) + 'px'; tip.style.top = ev.clientY + 14 + 'px';
});

// prompts
$('#prompts').innerHTML = PROMPTS.map((p, i) => `<div><span>"${esc(p)}"</span><button class="btn line sm" data-i="${i}">Copy</button></div>`).join('');
document.querySelectorAll('#prompts button').forEach((b) => (b.onclick = async () => {
  try { await navigator.clipboard.writeText(PROMPTS[+b.dataset.i]); toast('Copied'); } catch { toast('Select the text to copy it'); }
}));

// start
if (PROJECT_HASHES.includes(location.hash) && !done()) store.set('ym_seen', '1');
setMode(done() || seen());
draw();
setInterval(() => { if (!document.hidden) loadResults(); }, 30000);
