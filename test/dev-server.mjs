// Local preview: serves the site and the API with an in-memory database.
// Usage: node test/dev-server.mjs [--seed]   then open http://localhost:3000
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { newDb } from 'pg-mem';
import { setPool } from '../lib/db.js';
import submit from '../api/submit.js';
import results from '../api/results.js';
import exportCsv from '../api/export.js';

process.env.DATABASE_URL ||= 'postgres://local';
process.env.EXPORT_KEY ||= 'dev';
const { Pool } = newDb().adapters.createPg();
setPool(new Pool());
const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const routes = { '/api/submit': submit, '/api/results': results, '/api/export': exportCsv };

function wrapRes(res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(b)); };
  res.send = (b) => res.end(b);
  return res;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const fn = routes[url.pathname];
  if (fn) {
    let body = '';
    for await (const c of req) body += c;
    req.body = body ? JSON.parse(body) : undefined;
    req.query = Object.fromEntries(url.searchParams);
    return fn(req, wrapRes(res));
  }
  const p = normalize(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!p.startsWith(root)) { res.statusCode = 403; return res.end(); }
  try { const data = await readFile(p); res.setHeader('Content-Type', types[extname(p)] || 'application/octet-stream'); res.end(data); }
  catch { res.statusCode = 404; res.end('Not found'); }
});

if (process.argv.includes('--seed')) {
  const { simulate } = await import('./simulate.mjs');
  const call = (body) => new Promise((ok) => submit({ method: 'POST', body }, wrapRes({ setHeader() {}, end: ok, statusCode: 200 })));
  for (const p of simulate(70)) await call(p);
  console.log('Seeded 70 simulated participants (demo only).');
}
server.listen(3000, () => console.log('http://localhost:3000'));
