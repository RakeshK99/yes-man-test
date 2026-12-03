// End-to-end test of the API with an in-memory Postgres and simulated participants.
import { newDb } from 'pg-mem';
import assert from 'node:assert';
import { setPool } from '../lib/db.js';
import submit from '../api/submit.js';
import results from '../api/results.js';
import exportCsv from '../api/export.js';
import { simulate } from './simulate.mjs';

process.env.DATABASE_URL = 'postgres://test';
process.env.EXPORT_KEY = 'k';
const { Pool } = newDb().adapters.createPg();
setPool(new Pool());

const call = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, headers: {}, status(c) { this.code = c; return this; }, setHeader(k, v) { this.headers[k] = v; },
    json(b) { resolve({ code: this.code, body: b }); }, send(b) { resolve({ code: this.code, body: b }); } };
  fn(req, res);
});

const sims = simulate(80);
// invalid inputs are rejected
assert.equal((await call(submit, { method: 'POST', body: { id: 'x' } })).code, 400);
assert.equal((await call(submit, { method: 'POST', body: { ...sims[0], condition: 'blind' } })).code, 400);
assert.equal((await call(submit, { method: 'POST', body: { ...sims[0], choices: sims[0].choices.map((c) => ({ ...c, rawPref: 5 })) } })).code, 400);
// coding: positive = toward yes-man regardless of side
const one = { ...sims[0], id: 'coding-test-01', totalMs: 200000, careful: true, choices: sims[0].choices.map((c) => ({ ...c, yesSide: 'A', rawPref: -3, rawQual: 2 })) };
for (const p of sims) assert.equal((await call(submit, { method: 'POST', body: p })).code, 200);
assert.equal((await call(submit, { method: 'POST', body: one })).code, 200);
await call(submit, { method: 'POST', body: sims[3] }); // duplicate ignored

const R = (await call(results, { method: 'GET', query: {} })).body;
assert.equal(R.n.total, 81);
console.log('n', R.n);
console.log('desc self pref', R.desc.self.pref.mean.toFixed(2), 'friend', R.desc.friend.pref.mean.toFixed(2));
console.log('alpha', R.reliability);
console.log('H1', R.h1.t.t.toFixed(2), R.h1.t.p.toFixed(4), 'holm', R.h1.pHolm.toFixed(4), 'MW p', R.h1.mw.p.toFixed(4));
console.log('H2', R.h2.t.t.toFixed(2), R.h2.t.p.toExponential(2));
console.log('H3', R.h3.t.t.toFixed(2), R.h3.t.p.toFixed(4));
console.log('model', R.model.coef.map((c) => c.name + ' ' + c.b.toFixed(2)).join(' | '));
console.log('manip', JSON.stringify(R.manip.table), R.manip.test.p.toExponential(2));
console.log('sensitivity n', R.sensitivity.n);

const csv = (await call(exportCsv, { query: { key: 'k' } })).body;
const lines = csv.split('\n');
assert.equal(lines.length, 1 + 81 * 6);
const codingRow = lines.find((l) => l.includes(',A,-3,2,'));
assert.ok(codingRow && codingRow.includes(',A,-3,2,3,-2,'), 'side coding');
assert.equal((await call(exportCsv, { query: { key: 'no' } })).code, 401);
console.log('ALL TESTS PASSED');
