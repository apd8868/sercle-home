/* Research analysis (EARTH-PRO-001 P5.2). Pure functions on arrays; missing values are null/NaN and are dropped
   pairwise, with the count used reported. No smoothing or filling unless the caller asks for it by name.
   Browser: window.EarthAnalysis; Node: module.exports (tests compare against SciPy). */
(function(root){
'use strict';
const fin=x=>x!=null&&Number.isFinite(x);
const clean=a=>a.filter(fin);
// ---------- descriptive statistics (sample sd, n-1); quantiles by linear interpolation (type 7, as NumPy default)
function quantile(s,q){if(!s.length)return null;const p=(s.length-1)*q,i=Math.floor(p),f=p-i;return i+1<s.length?s[i]+(s[i+1]-s[i])*f:s[i];}
function describe(a){const x=clean(a),n=x.length;if(!n)return {n:0,missing:a.length};const s=[...x].sort((p,q)=>p-q),m=x.reduce((p,q)=>p+q,0)/n;
 const v=n>1?x.reduce((p,q)=>p+(q-m)**2,0)/(n-1):null;
 return {n,missing:a.length-n,mean:m,sd:v==null?null:Math.sqrt(v),se:v==null?null:Math.sqrt(v/n),min:s[0],p25:quantile(s,.25),median:quantile(s,.5),p75:quantile(s,.75),max:s[n-1]};}
const pairs=(x,y)=>{const a=[],b=[];for(let i=0;i<Math.min(x.length,y.length);i++)if(fin(x[i])&&fin(y[i])){a.push(x[i]);b.push(y[i]);}return [a,b];};
// ---------- Student t distribution (two-sided p) via the regularized incomplete beta function
function lgamma(z){const g=7,c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
 if(z<0.5)return Math.log(Math.PI/Math.sin(Math.PI*z))-lgamma(1-z);z-=1;let x=c[0];for(let i=1;i<g+2;i++)x+=c[i]/(z+i);const t=z+g+0.5;return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x);}
function betacf(a,b,x){let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;
 for(let m=1;m<=300;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;
  aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<3e-14)break;}return h;}
function ibeta(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
 return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b;}
const tp=(t,df)=>df>0?ibeta(df/2,0.5,df/(df+t*t)):null;           // two-sided p
function tcrit(df,alpha=0.05){let lo=0,hi=1000;for(let i=0;i<200;i++){const m=(lo+hi)/2;if(tp(m,df)>alpha)lo=m;else hi=m;}return (lo+hi)/2;}
// ---------- correlation
function pearson(x0,y0){const [x,y]=pairs(x0,y0),n=x.length;if(n<3)return {n,r:null};const mx=x.reduce((a,b)=>a+b)/n,my=y.reduce((a,b)=>a+b)/n;
 let sxy=0,sxx=0,syy=0;for(let i=0;i<n;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)**2;syy+=(y[i]-my)**2;}const r=sxy/Math.sqrt(sxx*syy),t=r*Math.sqrt((n-2)/Math.max(1e-300,1-r*r));
 return {n,r,p:tp(Math.abs(t),n-2)};}
const rank=a=>{const o=a.map((v,i)=>[v,i]).sort((p,q)=>p[0]-q[0]),r=new Array(a.length);for(let i=0;i<o.length;){let j=i;while(j+1<o.length&&o[j+1][0]===o[i][0])j++;const av=(i+j)/2+1;for(let k=i;k<=j;k++)r[o[k][1]]=av;i=j+1;}return r;};
function spearman(x0,y0){const [x,y]=pairs(x0,y0);const p=pearson(rank(x),rank(y));return {n:x.length,rho:p.r,p:p.p};}
// ---------- OLS y = a + b x, with lag-1 autocorrelation-adjusted effective n (Santer et al. 2000) when asked
function ols(x0,y0,{autocorr=false}={}){const [x,y]=pairs(x0,y0),n=x.length;if(n<3)return {n,slope:null};
 const mx=x.reduce((a,b)=>a+b)/n,my=y.reduce((a,b)=>a+b)/n;let sxx=0,sxy=0;for(let i=0;i<n;i++){sxx+=(x[i]-mx)**2;sxy+=(x[i]-mx)*(y[i]-my);}
 const b=sxy/sxx,a=my-b*mx,res=y.map((v,i)=>v-(a+b*x[i]));let r1=0;
 if(autocorr&&n>3){let num=0,den=0;for(let i=0;i<n;i++){den+=res[i]**2;if(i)num+=res[i]*res[i-1];}r1=num/den;}
 const ne=autocorr?Math.max(3,n*(1-r1)/(1+r1)):n,s2=res.reduce((p,q)=>p+q*q,0)/(ne-2),se=Math.sqrt(s2/sxx),t=b/se,df=ne-2,tc=tcrit(df);
 const ss=y.reduce((p,q)=>p+(q-my)**2,0);
 return {n,slope:b,intercept:a,se,ci95:[b-tc*se,b+tc*se],p:tp(Math.abs(t),df),r2:1-res.reduce((p,q)=>p+q*q,0)/ss,lag1:autocorr?r1:null,neff:ne};}
// ---------- anomalies vs a baseline window and simple flags (|z| >= k). Seasonal: baseline per calendar month when months given.
function anomalies(t,v,{base=[null,null],months=null,k=2}={}){const inB=i=>fin(v[i])&&(base[0]==null||t[i]>=base[0])&&(base[1]==null||t[i]<=base[1]);
 const grp=i=>months?months[i]:0,g={};v.forEach((x,i)=>{if(inB(i))(g[grp(i)]=g[grp(i)]||[]).push(x);});
 const st={};for(const k2 in g)st[k2]=describe(g[k2]);
 return v.map((x,i)=>{const s=st[grp(i)];if(!fin(x)||!s||!s.sd)return {t:t[i],value:x,anom:null,z:null,flag:false};const an=x-s.mean,z=an/s.sd;return {t:t[i],value:x,anom:an,z,flag:Math.abs(z)>=k};});}
// ---------- grids: {w,h,west,north,dx,dy,values}. Bilinear sample, resample onto a target grid, cell-wise calculator.
function sample(g,lat,lon){const fx=(lon-g.west)/g.dx-0.5,fy=(g.north-lat)/g.dy-0.5,x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;
 const at=(x,y)=>x<0||y<0||x>=g.w||y>=g.h?NaN:g.values[y*g.w+x];const q=[at(x0,y0),at(x0+1,y0),at(x0,y0+1),at(x0+1,y0+1)];
 if(q.every(fin))return q[0]*(1-tx)*(1-ty)+q[1]*tx*(1-ty)+q[2]*(1-tx)*ty+q[3]*tx*ty;
 const nx=Math.round(fx),ny=Math.round(fy);return at(Math.min(g.w-1,Math.max(0,nx)),Math.min(g.h-1,Math.max(0,ny)));}   // edge/missing: nearest, never extrapolated beyond the grid
function register(g,target){const v=new Float32Array(target.w*target.h);for(let y=0;y<target.h;y++)for(let x=0;x<target.w;x++){const lat=target.north-(y+.5)*target.dy,lon=target.west+(x+.5)*target.dx;
 v[y*target.w+x]=lon<g.west||lon>g.west+g.w*g.dx||lat>g.north||lat<g.north-g.h*g.dy?NaN:sample(g,lat,lon);}return Object.assign({},target,{values:v,registeredFrom:{dx:g.dx,dy:g.dy,method:'bilinear'}});}
function calc(grids,fn){const g0=grids[0];for(const g of grids)if(g.w!==g0.w||g.h!==g0.h||Math.abs(g.west-g0.west)>1e-9||Math.abs(g.north-g0.north)>1e-9)throw Error('grids not registered: register() onto a common grid first');
 const v=new Float32Array(g0.w*g0.h);for(let i=0;i<v.length;i++){const a=grids.map(g=>g.values[i]);v[i]=a.every(fin)?fn(...a):NaN;}return Object.assign({},g0,{values:v});}
const diff=(a,b)=>calc([a,b],(p,q)=>p-q);
// area-weighted (cos lat) grid statistics
function gridStats(g){let sw=0,s=0,s2=0,n=0,min=Infinity,max=-Infinity;for(let y=0;y<g.h;y++){const w=Math.cos((g.north-(y+.5)*g.dy)*Math.PI/180);for(let x=0;x<g.w;x++){const v=g.values[y*g.w+x];if(!fin(v))continue;sw+=w;s+=w*v;s2+=w*v*v;n++;if(v<min)min=v;if(v>max)max=v;}}
 const m=s/sw;return {cells:n,mean:n?m:null,sd:n?Math.sqrt(Math.max(0,s2/sw-m*m)):null,min:n?min:null,max:n?max:null,weighting:'cos(latitude)'};}
// ---------- time registration: align two series on common keys (e.g. 'YYYY-MM'), optional aggregation
function alignSeries(a,b){const m=new Map(b.map(r=>[r[0],r[1]]));const keys=[],x=[],y=[];for(const [k,v] of a)if(m.has(k)){keys.push(k);x.push(v);y.push(m.get(k));}return {keys,x,y,n:keys.length};}
// ---------- uncertainty propagation (independent errors, first order)
const unc={sum:(...s)=>Math.sqrt(s.reduce((p,q)=>p+q*q,0)),diff:(s1,s2)=>Math.sqrt(s1*s1+s2*s2),
 product:(a,sa,b,sb)=>Math.abs(a*b)*Math.sqrt((sa/a)**2+(sb/b)**2),ratio:(a,sa,b,sb)=>Math.abs(a/b)*Math.sqrt((sa/a)**2+(sb/b)**2),mean:(sds)=>Math.sqrt(sds.reduce((p,q)=>p+q*q,0))/sds.length};
const api={describe,quantile,pearson,spearman,ols,anomalies,sample,register,calc,diff,gridStats,alignSeries,unc,tp,tcrit};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EarthAnalysis=api;
})(typeof window!=='undefined'?window:globalThis);
