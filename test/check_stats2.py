import json,sys,numpy as np
from scipy import stats
import statsmodels.api as sm
from statsmodels.stats.multitest import multipletests
r=json.load(open(sys.argv[1])); a,b,x,y=map(np.array,(r['a'],r['b'],r['x'],r['y']))
def show(name,py,js): print(f'{name:10s} py={np.round(py,6)}  js={np.round(js,6)}')
o=stats.ttest_1samp(a,0); ci=o.confidence_interval(); show('one-t',[o.statistic,o.pvalue,ci.low,ci.high],[r['one']['t'],r['one']['p'],r['one']['lo'],r['one']['hi']])
w=stats.ttest_ind(a,b,equal_var=False); ci=w.confidence_interval(); show('welchCI',[w.statistic,w.pvalue,ci.low,ci.high],[r['w']['t'],r['w']['p'],r['w']['lo'],r['w']['hi']])
p=stats.ttest_rel(x,y); ci=p.confidence_interval(); show('pairedCI',[p.statistic,p.pvalue,ci.low,ci.high],[r['pt']['t'],r['pt']['p'],r['pt']['lo'],r['pt']['hi']])
m=stats.mannwhitneyu(a,b,method='asymptotic',use_continuity=True); show('MWU',[m.statistic,m.pvalue],[r['mw']['U'],r['mw']['p']])
wx=stats.wilcoxon(x,y,zero_method='wilcox',correction=False,method='approx'); show('wilcoxon',[wx.statistic,wx.pvalue],[r['wx']['W'],r['wx']['p']])
it=np.array(r['items']); k=it.shape[1]; al=k/(k-1)*(1-it.var(0,ddof=1).sum()/it.sum(1).var(ddof=1)); show('alpha',al,r['alpha'])
mod=sm.OLS(np.array(r['yy']),sm.add_constant(np.array(r['X'],float))).fit()
show('ols b',mod.params,[c['b'] for c in r['ols']['coef']]); show('ols p',mod.pvalues,[c['p'] for c in r['ols']['coef']]); show('ols r2',mod.rsquared,r['ols']['r2'])
show('ols ci',mod.conf_int()[1],[r['ols']['coef'][1]['lo'],r['ols']['coef'][1]['hi']])
show('holm',multipletests([.01,.04,.03],method='holm')[1],r['holm'])
c=stats.chi2_contingency(r['tab'],correction=False); show('chi2 rxc',[c[0],c[1]],[r['chi']['chi2'],r['chi']['p']])
show('tcrit',stats.t.ppf(.975,20),r['tc'])
