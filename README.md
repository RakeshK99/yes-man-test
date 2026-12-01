# The Yes-Man Test

A live experiment on AI sycophancy, built for COMM 349 (University of Michigan, Fall 2026).

Visitors read six advice questions, each answered by a sycophantic "Yes-Man" chatbot and an honest "Friction" chatbot, and choose which answer they'd rather receive and which they'd trust. Half are randomly assigned to see the bots labeled. Every completed response is stored anonymously, and the results section recomputes the statistics live.

## Structure

| Path | What it is |
|---|---|
| `index.html`, `assets/` | The site (static HTML, CSS, JS) |
| `assets/content.js` | Study materials: the six scenarios and tags |
| `api/submit.js` | Stores a completed response |
| `api/results.js` | Returns the live analysis |
| `api/export.js` | CSV export, protected by `EXPORT_KEY` |
| `lib/stats.js` | Statistics (Welch t, paired t, McNemar, Spearman, Wilson CI) |
| `lib/analyze.js` | Analysis plan: exclusions, hypotheses, exploratory tests |
| `analysis/analyze.py` | Reproduces every statistic from the CSV with SciPy |
| `test/` | API test and a local preview server |

## Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new), import this repo, keep the framework preset as **Other**, and click **Deploy**.
2. In the project, open **Storage → Create Database → Neon (Postgres)**, choose the free plan, and connect it to this project. That adds `DATABASE_URL` automatically. The table is created on first use.
3. In **Settings → Environment Variables**, add `EXPORT_KEY` with any long random string.
4. Open **Deployments**, then **Redeploy** the latest deployment so the new variables take effect.

## Before launching

Take the study once yourself to test it, then clear test data in the Neon SQL editor:

```sql
TRUNCATE participants;
```

## Getting the data

- CSV: `https://YOUR-SITE.vercel.app/api/export?key=YOUR_EXPORT_KEY`
- Reproduce the analysis: `pip install pandas scipy statsmodels`, then `python analysis/analyze.py yes-man-test-data.csv`

## Local preview

```bash
npm install
node test/dev-server.mjs --seed   # in-memory database with simulated demo data
npm test                          # API test
```
