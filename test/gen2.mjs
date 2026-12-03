import * as S from '../lib/stats.js';
let s=11; const r=()=> (s=(s*16807)%2147483647)/2147483647;
const lik=(n,shift)=>Array.from({length:n},()=>Math.max(-3,Math.min(3,Math.round((r()*6-3)*0.8+shift))));
const a=lik(37,.6), b=lik(41,-.2), x=lik(50,.4), y=lik(50,-.1);
const items=Array.from({length:45},()=>{const base=r()*4-2;return Array.from({length:6},()=>Math.max(-3,Math.min(3,Math.round(base+r()*2-1))))});
const X=Array.from({length:60},()=>[r()<.5?1:0, Math.floor(r()*4), r()<.3?1:0]);
const yy=X.map(v=>0.5*v[0]+0.1*v[1]-0.3*v[2]+ (r()-.5)*2);
const tab=[[18,6,3],[5,20,2]];
console.log(JSON.stringify({a,b,x,y,items,X,yy,tab,
 one:S.oneSampleT(a,0), w:S.welchCI(a,b), pt:S.pairedTCI(x,y), mw:S.mannWhitney(a,b), wx:S.wilcoxon(x,y),
 alpha:S.cronbachAlpha(items), ols:S.ols(X,yy,['self','aiFreq','prior']), holm:S.holm([.01,.04,.03]), chi:S.chi2Table(tab), tc:S.tCrit(20)}));
