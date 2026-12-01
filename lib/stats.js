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
