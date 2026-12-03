// Small statistics library for the Yes-Man Test.
// Every function is checked against scipy in test/check_stats.py.

export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);

export function sd(a) {
  if (a.length < 2) return NaN;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
}

// ---- special functions ----
function logGamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

function betacf(a, b, x) {
  const MAXIT = 300, EPS = 3e-14, FPMIN = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

// Regularized incomplete beta I_x(a, b)
export function ibeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
  return 1 - bt * betacf(b, a, 1 - x) / b;
}

// Two-sided p-value for a t statistic
export function tPValue(t, df) {
  if (!isFinite(t) || !(df > 0)) return NaN;
  return ibeta(df / (df + t * t), df / 2, 0.5);
}

// Upper tail of chi-square with df = 1
export function chi2P1(x) {
  if (!(x >= 0)) return NaN;
  return erfc(Math.sqrt(x / 2));
}

function erfc(x) {
  // Numerical Recipes erfcc, relative error < 1.2e-7
  const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
    t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}

// ---- tests ----

// Wilson 95% interval for k successes out of n
export function wilson(k, n, z = 1.959963984540054) {
  if (!n) return { p: NaN, lo: NaN, hi: NaN, k, n };
  const p = k / n, z2 = z * z, den = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / den;
  const half = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / den;
  return { p, lo: Math.max(0, center - half), hi: Math.min(1, center + half), k, n };
}

// Welch two-sample t-test (two-sided) with Cohen's d (pooled SD)
export function welch(a, b) {
  const na = a.length, nb = b.length;
  if (na < 2 || nb < 2) return null;
  const ma = mean(a), mb = mean(b), va = sd(a) ** 2, vb = sd(b) ** 2;
  const se = Math.sqrt(va / na + vb / nb);
  const t = se === 0 ? (ma === mb ? 0 : Infinity) : (ma - mb) / se;
  const df = se === 0 ? na + nb - 2 : (va / na + vb / nb) ** 2 / ((va / na) ** 2 / (na - 1) + (vb / nb) ** 2 / (nb - 1));
  const sp = Math.sqrt(((na - 1) * va + (nb - 1) * vb) / (na + nb - 2));
  return { t, df, p: se === 0 ? (ma === mb ? 1 : 0) : tPValue(t, df), d: sp ? (ma - mb) / sp : 0, meanA: ma, meanB: mb, nA: na, nB: nb };
}

// Paired t-test (two-sided) on x - y, with Cohen's dz
export function pairedT(x, y) {
  const diffs = x.map((v, i) => v - y[i]);
  const n = diffs.length;
  if (n < 2) return null;
  const m = mean(diffs), s = sd(diffs);
  if (s === 0) return { t: m === 0 ? 0 : Infinity, df: n - 1, p: m === 0 ? 1 : 0, dz: 0, meanDiff: m, n };
  const t = m / (s / Math.sqrt(n));
  return { t, df: n - 1, p: tPValue(t, n - 1), dz: m / s, meanDiff: m, n };
}

// McNemar test with continuity correction. b, c = discordant counts.
export function mcnemar(b, c) {
  if (b + c === 0) return { chi2: 0, p: 1, b, c };
  const chi2 = (Math.abs(b - c) - 1) ** 2 / (b + c);
  return { chi2, p: chi2P1(chi2), b, c };
}

// Pearson chi-square for a 2x2 table [[a, b], [c, d]] without continuity correction
export function chi2x2(a, b, c, d) {
  const n = a + b + c + d, r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
  if (!r1 || !r2 || !c1 || !c2) return null;
  const chi2 = n * (a * d - b * c) ** 2 / (r1 * r2 * c1 * c2);
  return { chi2, p: chi2P1(chi2), n };
}

function ranks(a) {
  const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
  const r = new Array(a.length);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k][1]] = avg;
    i = j + 1;
  }
  return r;
}

// Spearman rank correlation with t-approximation p-value (same as scipy)
export function spearman(x, y) {
  const n = x.length;
  if (n < 3) return null;
  const rx = ranks(x), ry = ranks(y), mx = mean(rx), my = mean(ry);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) { num += (rx[i] - mx) * (ry[i] - my); dx += (rx[i] - mx) ** 2; dy += (ry[i] - my) ** 2; }
  if (!dx || !dy) return { rho: NaN, p: NaN, n };
  const rho = num / Math.sqrt(dx * dy);
  if (Math.abs(rho) >= 1) return { rho, p: 0, n };
  const t = rho * Math.sqrt((n - 2) / (1 - rho * rho));
  return { rho, p: tPValue(t, n - 2), n };
}

// ---- additions for the self vs friend design ----

const normSf = (z) => 0.5 * erfc(z / Math.SQRT2); // upper tail of standard normal

// Inverse of the two-sided t p-value: critical t for a given alpha (bisection)
export function tCrit(df, alpha = 0.05) {
  let lo = 0, hi = 100;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (tPValue(mid, df) > alpha) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// One-sample t-test against mu (two-sided), with 95% CI of the mean and Cohen's d
export function oneSampleT(a, mu = 0) {
  const n = a.length;
  if (n < 2) return null;
  const m = mean(a), s = sd(a), se = s / Math.sqrt(n), df = n - 1;
  const tc = tCrit(df);
  if (s === 0) return { t: m === mu ? 0 : Infinity, df, p: m === mu ? 1 : 0, mean: m, lo: m, hi: m, d: 0, n };
  const t = (m - mu) / se;
  return { t, df, p: tPValue(t, df), mean: m, lo: m - tc * se, hi: m + tc * se, d: (m - mu) / s, n };
}

// Adds a 95% CI for the mean difference to a Welch result
export function welchCI(a, b) {
  const w = welch(a, b);
  if (!w) return null;
  const se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
  const tc = tCrit(w.df);
  const diff = w.meanA - w.meanB;
  return { ...w, diff, lo: diff - tc * se, hi: diff + tc * se };
}

// Paired t with 95% CI of the mean difference
export function pairedTCI(x, y) {
  const r = pairedT(x, y);
  if (!r) return null;
  const diffs = x.map((v, i) => v - y[i]);
  const se = sd(diffs) / Math.sqrt(diffs.length), tc = tCrit(r.df);
  return { ...r, lo: r.meanDiff - tc * se, hi: r.meanDiff + tc * se };
}

// Mann-Whitney U, normal approximation with tie and continuity correction
// (matches scipy.stats.mannwhitneyu(method="asymptotic")). Effect size: rank-biserial r.
export function mannWhitney(a, b) {
  const n1 = a.length, n2 = b.length;
  if (n1 < 2 || n2 < 2) return null;
  const all = [...a.map((v) => [v, 0]), ...b.map((v) => [v, 1])];
  const r = ranks(all.map((x) => x[0]));
  let R1 = 0; all.forEach((x, i) => { if (x[1] === 0) R1 += r[i]; });
  const U1 = R1 - n1 * (n1 + 1) / 2, N = n1 + n2;
  const counts = {}; all.forEach((x) => { counts[x[0]] = (counts[x[0]] || 0) + 1; });
  const tie = Object.values(counts).reduce((s, t) => s + (t ** 3 - t), 0);
  const sigma = Math.sqrt((n1 * n2 / 12) * ((N + 1) - tie / (N * (N - 1))));
  const mu = n1 * n2 / 2;
  if (sigma === 0) return { U: U1, z: 0, p: 1, r: 0 };
  const z = (Math.abs(U1 - mu) - 0.5) / sigma;
  return { U: U1, z: Math.sign(U1 - mu) * Math.max(0, z), p: Math.min(1, 2 * normSf(Math.max(0, z))), r: 2 * U1 / (n1 * n2) - 1 };
}

// Wilcoxon signed-rank on x - y, zero differences dropped, normal approximation with
// tie correction (matches scipy.stats.wilcoxon(zero_method="wilcox", correction=False, method="approx")).
export function wilcoxon(x, y) {
  const d = x.map((v, i) => v - y[i]).filter((v) => v !== 0);
  const n = d.length;
  if (n < 2) return null;
  const r = ranks(d.map(Math.abs));
  let Wp = 0, Wm = 0; d.forEach((v, i) => { if (v > 0) Wp += r[i]; else Wm += r[i]; });
  const counts = {}; d.map(Math.abs).forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
  const tie = Object.values(counts).reduce((s, t) => s + (t ** 3 - t), 0);
  const mu = n * (n + 1) / 4, sigma = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - tie / 48);
  const W = Math.min(Wp, Wm);
  const z = sigma ? (W - mu) / sigma : 0;
  return { W, Wplus: Wp, n, z, p: Math.min(1, 2 * normSf(Math.abs(z))), r: (Wp - Wm) / (Wp + Wm) };
}

// Cronbach's alpha for a participants x items matrix
export function cronbachAlpha(rows) {
  const n = rows.length, k = rows[0]?.length || 0;
  if (n < 3 || k < 2) return NaN;
  const itemVar = Array.from({ length: k }, (_, j) => sd(rows.map((r) => r[j])) ** 2).reduce((s, v) => s + v, 0);
  const totVar = sd(rows.map((r) => r.reduce((s, v) => s + v, 0))) ** 2;
  return totVar ? (k / (k - 1)) * (1 - itemVar / totVar) : NaN;
}

// Ordinary least squares with an intercept. X: rows of predictor values; names: predictor names.
export function ols(X, y, names) {
  const n = y.length, k = names.length + 1;
  if (n <= k + 1) return null;
  const A = X.map((r) => [1, ...r]);
  const XtX = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => A.reduce((s, r) => s + r[i] * r[j], 0)));
  const Xty = Array.from({ length: k }, (_, i) => A.reduce((s, r, idx) => s + r[i] * y[idx], 0));
  const inv = invert(XtX);
  if (!inv) return null;
  const beta = inv.map((row) => row.reduce((s, v, j) => s + v * Xty[j], 0));
  const resid = A.map((r, i) => y[i] - r.reduce((s, v, j) => s + v * beta[j], 0));
  const df = n - k, s2 = resid.reduce((s, v) => s + v * v, 0) / df;
  const ybar = mean(y), sst = y.reduce((s, v) => s + (v - ybar) ** 2, 0);
  const tc = tCrit(df);
  const coef = ['(Intercept)', ...names].map((name, i) => {
    const se = Math.sqrt(s2 * inv[i][i]), t = beta[i] / se;
    return { name, b: beta[i], se, t, p: tPValue(t, df), lo: beta[i] - tc * se, hi: beta[i] + tc * se };
  });
  return { coef, df, n, r2: sst ? 1 - (s2 * df) / sst : NaN };
}

function invert(M) {
  const n = M.length, A = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12) return null;
    [A[c], A[p]] = [A[p], A[c]];
    const piv = A[c][c]; for (let j = 0; j < 2 * n; j++) A[c][j] /= piv;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; }
  }
  return A.map((r) => r.slice(n));
}

// Holm-Bonferroni adjusted p-values (same order as input)
export function holm(ps) {
  const idx = ps.map((p, i) => [p, i]).filter(([p]) => isFinite(p)).sort((a, b) => a[0] - b[0]);
  const out = ps.map(() => NaN); let run = 0;
  idx.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, (idx.length - k) * p)); out[i] = run; });
  return out;
}

// Chi-square test of independence for an r x c table, df = (r-1)(c-1).
// p-value from the regularized upper incomplete gamma.
export function chi2Table(table) {
  const rows = table.filter((r) => r.some((v) => v > 0));
  const cols = rows[0] ? rows[0].map((_, j) => j).filter((j) => rows.some((r) => r[j] > 0)) : [];
  const T = rows.map((r) => cols.map((j) => r[j]));
  const R = T.length, C = cols.length;
  if (R < 2 || C < 2) return null;
  const n = T.flat().reduce((s, v) => s + v, 0);
  const rs = T.map((r) => r.reduce((s, v) => s + v, 0)), cs = cols.map((_, j) => T.reduce((s, r) => s + r[j], 0));
  let chi2 = 0, minExp = Infinity;
  T.forEach((r, i) => r.forEach((o, j) => { const e = rs[i] * cs[j] / n; minExp = Math.min(minExp, e); chi2 += (o - e) ** 2 / e; }));
  const df = (R - 1) * (C - 1);
  return { chi2, df, p: gammaQ(df / 2, chi2 / 2), n, minExpected: minExp, cramersV: Math.sqrt(chi2 / (n * Math.min(R - 1, C - 1))) };
}

function gammaQ(a, x) {
  if (x <= 0) return 1;
  const gln = logGamma(a);
  if (x < a + 1) { // series
    let sum = 1 / a, del = sum, ap = a;
    for (let i = 0; i < 500; i++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-14) break; }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - gln);
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; // continued fraction
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break;
  }
  return Math.exp(-x + a * Math.log(x) - gln) * h;
}
