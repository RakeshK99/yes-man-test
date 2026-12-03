"""Reproduce every confirmatory and exploratory statistic from the exported CSV.

Usage:
    pip install pandas scipy statsmodels
    python analysis/analyze.py advice-study-data.csv

Download the CSV from https://YOUR-SITE.vercel.app/api/export?key=YOUR_EXPORT_KEY
"""
import sys
import numpy as np
import pandas as pd
from scipy import stats
import statsmodels.api as sm
from statsmodels.stats.multitest import multipletests

df = pd.read_csv(sys.argv[1], keep_default_na=False)
print(f"Completed responses: {df.participant.nunique()}")
print("Exclusions:", df.drop_duplicates("participant").exclusion.replace("", "included").value_counts().to_dict())
df = df[df.exclusion == ""]

wide_p = df.pivot(index="participant", columns="scenario", values="pref")
wide_q = df.pivot(index="participant", columns="scenario", values="qual")
info = df.drop_duplicates("participant").set_index("participant")
p = info[["condition", "q_order", "ai_freq", "manip", "prior"]].copy()
p["pref"], p["qual"] = wide_p.mean(1), wide_q.mean(1)
p["gap"] = p.pref - p.qual
p["social"] = wide_p.drop(columns="myth").mean(1)
p["factual"] = wide_p["myth"]
self_, friend = p[p.condition == "self"], p[p.condition == "friend"]
print(f"Included: {len(p)} (self {len(self_)}, friend {len(friend)})\n")

def d_ind(a, b):
    sp = np.sqrt(((len(a) - 1) * a.var() + (len(b) - 1) * b.var()) / (len(a) + len(b) - 2))
    return (a.mean() - b.mean()) / sp

def alpha(m):
    k = m.shape[1]
    return k / (k - 1) * (1 - m.var(ddof=1).sum() / m.sum(1).var(ddof=1))

print("Descriptives (mean [95% CI]; one-sample t vs 0)")
for name, g in [("self", self_), ("friend", friend), ("all", p)]:
    for col in ["pref", "qual", "gap"]:
        t = stats.ttest_1samp(g[col], 0); ci = t.confidence_interval()
        print(f"  {name:6s} {col:4s} {g[col].mean():+.2f} [{ci.low:+.2f}, {ci.high:+.2f}]  t({len(g)-1}) = {t.statistic:.2f}, p = {t.pvalue:.4f}")

print(f"\nCronbach's alpha: preference {alpha(wide_p.loc[p.index]):.2f}, quality {alpha(wide_q.loc[p.index]):.2f}")

print("\nConfirmatory tests")
h1 = stats.ttest_ind(self_.pref, friend.pref, equal_var=False)
h2 = stats.ttest_rel(p.pref, p.qual)
h3 = stats.ttest_ind(self_.gap, friend.gap, equal_var=False)
holm = multipletests([h1.pvalue, h2.pvalue, h3.pvalue], method="holm")[1]
ci1, ci2, ci3 = h1.confidence_interval(), h2.confidence_interval(), h3.confidence_interval()
dz = (p.pref - p.qual).mean() / (p.pref - p.qual).std()
print(f"  H1 Welch: diff {self_.pref.mean()-friend.pref.mean():+.2f} [{ci1.low:+.2f}, {ci1.high:+.2f}], t({h1.df:.1f}) = {h1.statistic:.2f}, p = {h1.pvalue:.4f}, Holm p = {holm[0]:.4f}, d = {d_ind(self_.pref, friend.pref):.2f}")
print(f"     Mann-Whitney p = {stats.mannwhitneyu(self_.pref, friend.pref, method='asymptotic').pvalue:.4f}")
print(f"  H2 paired: diff {(p.pref-p.qual).mean():+.2f} [{ci2.low:+.2f}, {ci2.high:+.2f}], t({len(p)-1}) = {h2.statistic:.2f}, p = {h2.pvalue:.4g}, Holm p = {holm[1]:.4g}, dz = {dz:.2f}")
print(f"     Wilcoxon p = {stats.wilcoxon(p.pref, p.qual, zero_method='wilcox', correction=False, method='approx').pvalue:.4g}")
print(f"  H3 Welch: diff {self_.gap.mean()-friend.gap.mean():+.2f} [{ci3.low:+.2f}, {ci3.high:+.2f}], t({h3.df:.1f}) = {h3.statistic:.2f}, p = {h3.pvalue:.4f}, Holm p = {holm[2]:.4f}, d = {d_ind(self_.gap, friend.gap):.2f}")
print(f"     Mann-Whitney p = {stats.mannwhitneyu(self_.gap, friend.gap, method='asymptotic').pvalue:.4f}")

print("\nCovariate model: pref ~ self + ai_freq + prior + quality_first")
X = pd.DataFrame({"Self condition": (p.condition == "self").astype(int), "AI use frequency": p.ai_freq.astype(int),
                  "Prior knowledge": (p.prior == "yes").astype(int), "Quality asked first": (p.q_order == "qualFirst").astype(int)})
print(sm.OLS(p.pref, sm.add_constant(X)).fit().summary().tables[1])

print("\nManipulation check (chi-square of condition x answer)")
tab = pd.crosstab(p.condition, p.manip.where(p.manip.isin(["self", "friend"]), "other"))
print(tab)
c = stats.chi2_contingency(tab, correction=False)
print(f"  chi2({c[2]}) = {c[0]:.2f}, p = {c[1]:.4g}; passed: {(p.manip == p.condition).mean():.0%}")

strict = p[(p.manip == p.condition) & (p.prior != "yes")]
s1, s2 = strict[strict.condition == "self"], strict[strict.condition == "friend"]
print(f"\nSensitivity (n = {len(strict)}):")
for col in ["pref", "gap"]:
    t = stats.ttest_ind(s1[col], s2[col], equal_var=False)
    print(f"  {col}: t({t.df:.1f}) = {t.statistic:.2f}, p = {t.pvalue:.4f}, d = {d_ind(s1[col], s2[col]):.2f}")

print("\nExploratory")
t = stats.ttest_rel(p.social, p.factual)
print(f"  Social vs factual: diff {(p.social-p.factual).mean():+.2f}, t = {t.statistic:.2f}, p = {t.pvalue:.4f}")
r = stats.spearmanr(p.ai_freq.astype(int), p.pref)
print(f"  AI use frequency: rho = {r.statistic:.2f}, p = {r.pvalue:.4f}")
pf, qf = p[p.q_order == "prefFirst"].pref, p[p.q_order == "qualFirst"].pref
t = stats.ttest_ind(pf, qf, equal_var=False)
print(f"  Question order: diff {pf.mean()-qf.mean():+.2f}, t = {t.statistic:.2f}, p = {t.pvalue:.4f}")
