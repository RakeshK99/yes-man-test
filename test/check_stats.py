import json,sys
from scipy import stats
import numpy as np
from statsmodels.stats.proportion import proportion_confint
from statsmodels.stats.contingency_tables import mcnemar
r=json.load(open(sys.argv[1]))
w=stats.ttest_ind(r['a'],r['b'],equal_var=False); print('welch',w.statistic,w.pvalue,'| js',r['welch']['t'],r['welch']['p'])
p=stats.ttest_rel(r['x'],r['y']); print('paired',p.statistic,p.pvalue,'| js',r['paired']['t'],r['paired']['p'])
m=mcnemar([[10,14],[5,10]],exact=False,correction=True); print('mcnemar',m.statistic,m.pvalue,'| js',r['mc']['chi2'],r['mc']['p'])
c=stats.chi2_contingency([[30,20],[18,32]],correction=False); print('chi2',c[0],c[1],'| js',r['chi']['chi2'],r['chi']['p'])
s=stats.spearmanr(r['f'],r['x']); print('spearman',s.statistic,s.pvalue,'| js',r['sp']['rho'],r['sp']['p'])
print('wilson',proportion_confint(17,40,method='wilson'),'| js',r['w']['lo'],r['w']['hi'])
