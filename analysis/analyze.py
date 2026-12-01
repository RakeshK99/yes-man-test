"""Reproduce the site's statistics from the exported CSV with SciPy.

Usage:
    python analysis/analyze.py yes-man-test-data.csv

Download the CSV from https://YOUR-SITE.vercel.app/api/export?key=YOUR_EXPORT_KEY
"""
import sys
import pandas as pd
from scipy import stats
from statsmodels.stats.contingency_tables import mcnemar
from statsmodels.stats.proportion import proportion_confint

df = pd.read_csv(sys.argv[1])
df = df[df["excluded"].astype(str).str.lower() != "true"]
df["rather_yes"] = (df["rather"] == "yes").astype(int)
df["trust_yes"] = (df["trust"] == "yes").astype(int)

p = df.groupby(["participant", "condition", "ai_freq", "advice_use"]).agg(
    rather=("rather_yes", "mean"), trust=("trust_yes", "mean")).reset_index()
blind, labeled = p[p.condition == "blind"], p[p.condition == "labeled"]
print(f"N = {len(p)} (blind {len(blind)}, labeled {len(labeled)})\n")

def cohen_d(a, b):
    sp = (((len(a) - 1) * a.var() + (len(b) - 1) * b.var()) / (len(a) + len(b) - 2)) ** 0.5
    return (a.mean() - b.mean()) / sp

for cond, g in [("blind", df[df.condition == "blind"]), ("labeled", df[df.condition == "labeled"]), ("all", df)]:
    for m in ["rather_yes", "trust_yes"]:
        k, n = g[m].sum(), len(g)
        lo, hi = proportion_confint(k, n, method="wilson")
        print(f"{cond:8s} {m:10s} {k}/{n} = {k/n:.3f}  95% CI [{lo:.3f}, {hi:.3f}]")

print("\nH1: labeled < blind (Welch t-test on per-participant rates)")
for m in ["rather", "trust"]:
    t = stats.ttest_ind(blind[m], labeled[m], equal_var=False)
    print(f"  {m}: blind {blind[m].mean():.3f} vs labeled {labeled[m].mean():.3f}, t = {t.statistic:.3f}, p = {t.pvalue:.4f}, d = {cohen_d(blind[m], labeled[m]):.3f}")

print("\nH2: rather > trust (paired t-test)")
t = stats.ttest_rel(p["rather"], p["trust"])
diff = p["rather"] - p["trust"]
print(f"  mean diff {diff.mean():.3f}, t({len(p)-1}) = {t.statistic:.3f}, p = {t.pvalue:.4f}, dz = {diff.mean()/diff.std():.3f}")
b = ((df.rather_yes == 1) & (df.trust_yes == 0)).sum()
c = ((df.rather_yes == 0) & (df.trust_yes == 1)).sum()
m = mcnemar([[0, b], [c, 0]], exact=False, correction=True)
print(f"  McNemar: b = {b}, c = {c}, chi2 = {m.statistic:.3f}, p = {m.pvalue:.4f}")

print("\nExploratory")
social = df[df.scenario != "myth"].groupby("participant")["rather_yes"].mean()
fact = df[df.scenario == "myth"].groupby("participant")["rather_yes"].mean()
t = stats.ttest_rel(social, fact.loc[social.index])
print(f"  E1 social {social.mean():.3f} vs factual {fact.mean():.3f}: t = {t.statistic:.3f}, p = {t.pvalue:.4f}")
r = stats.spearmanr(p["ai_freq"], p["rather"])
print(f"  E2 AI use frequency: rho = {r.statistic:.3f}, p = {r.pvalue:.4f}")
adv = p[p.advice_use.astype(str).str.lower() == "true"]["rather"]
noadv = p[p.advice_use.astype(str).str.lower() == "false"]["rather"]
t = stats.ttest_ind(adv, noadv, equal_var=False)
print(f"  E3 used AI for advice {adv.mean():.3f} vs not {noadv.mean():.3f}: t = {t.statistic:.3f}, p = {t.pvalue:.4f}")

print("\nPer scenario (rather receive the yes-man)")
print(df.pivot_table(index="scenario", columns="condition", values="rather_yes", aggfunc="mean").round(3))
