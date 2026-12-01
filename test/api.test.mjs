// End-to-end test of the API with an in-memory Postgres and simulated participants.
import { newDb } from 'pg-mem';
import assert from 'node:assert';
import { setPool } from '../lib/db.js';
import submit from '../api/submit.js';
import results from '../api/results.js';
import exportCsv from '../api/export.js';
import { IDS } from '../lib/analyze.js';

process.env.DATABASE_URL = 'postgres://test';
process.env.EXPORT_KEY = 'k';
const mem = newDb();
const { Pool } = mem.adapters.createPg();
setPool(new Pool());

const call = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, headers: {}, status(c) { this.code = c; return this; }, setHeader(k, v) { this.headers[k] = v; },
    json(b) { resolve({ code: this.code, body: b }); }, send(b) { resolve({ code: this.code, body: b }); } };
  fn(req, res);
});

let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const person = (i, cond, pYes, fast = false) => ({
  id: 'sim-' + String(i).padStart(6, '0'), condition: cond, aiFreq: Math.floor(rnd() * 4), adviceUse: rnd() < 0.5,
  totalMs: fast ? 20000 : 90000 + rnd() * 200000, version: 'test',
  choices: IDS.map((s) => ({ s, yesSide: rnd() < 0.5 ? 'A' : 'B', rather: rnd() < pYes ? 'yes' : 'fr', trust: rnd() < pYes * 0.6 ? 'yes' : 'fr', ms: 15000 }))
});

// bad input is rejected
let r = await call(submit, { method: 'POST', body: { id: 'x' } });
assert.equal(r.code, 400);
r = await call(submit, { method: 'POST', body: { ...person(0, 'blind', .5), choices: [] } });
assert.equal(r.code, 400);

for (let i = 1; i <= 30; i++) assert.equal((await call(submit, { method: 'POST', body: person(i, 'blind', 0.55) })).code, 200);
for (let i = 31; i <= 60; i++) assert.equal((await call(submit, { method: 'POST', body: person(i, 'labeled', 0.25) })).code, 200);
r = await call(submit, { method: 'POST', body: person(61, 'blind', 1, true) });
assert.equal(r.body.included, false);
// duplicate id ignored
await call(submit, { method: 'POST', body: person(5, 'blind', 0.55) });

r = await call(results, { method: 'GET', query: {} });
assert.equal(r.code, 200);
const R = r.body;
assert.equal(R.n.total, 61); assert.equal(R.n.included, 60); assert.equal(R.n.excluded, 1);
console.log('n', R.n);
console.log('rather blind vs labeled', R.overall.blind.rather.p.toFixed(3), R.overall.labeled.rather.p.toFixed(3));
console.log('H1', R.h1.rather);
console.log('H2', R.h2);
console.log('E2', R.exploratory.aiFreq);

assert.equal((await call(exportCsv, { query: { key: 'no' } })).code, 401);
const csv = (await call(exportCsv, { query: { key: 'k' } })).body;
assert.equal(csv.split('\n').length, 1 + 61 * 6);
console.log(csv.split('\n').slice(0, 2).join('\n'));
console.log('ALL TESTS PASSED');
