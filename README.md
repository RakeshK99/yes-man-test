# The Yes-Man Test

A live experiment on AI sycophancy, built for COMM 349 (University of Michigan, Fall 2026).

A preregistered online experiment. Participants rate six pairs of chatbot responses (one sycophantic, one honest) on which they'd rather receive and which gives better advice. They are randomly assigned to imagine either that they sent each message about their own situation, or that a close friend did. Every completed response is stored anonymously, and the results section recomputes the statistics live.

- Participants see a neutral study page ("Chatbot Advice Study"). The hypotheses, method and results stay hidden until they finish.
- Share the root URL with participants. Visiting `/#project` opens the full project (and marks that browser as having seen the hypotheses).
- Design, hypotheses and analysis plan: `docs/preregistration.md`.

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

Pilot the study with one or two people, then clear the pilot data in the Neon SQL editor:

```sql
TRUNCATE responses_v2;
```

Then submit `docs/preregistration.md` on AsPredicted or OSF before sharing the link.

## Getting the data

- CSV: `https://YOUR-SITE.vercel.app/api/export?key=YOUR_EXPORT_KEY`
- Reproduce the analysis: `pip install pandas scipy statsmodels`, then `python analysis/analyze.py advice-study-data.csv`

## Local preview

```bash
npm install
node test/dev-server.mjs --seed   # in-memory database with simulated demo data
npm test                          # API test
```
