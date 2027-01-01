import json,numpy as np
from scipy import stats
from scipy.interpolate import RegularGridInterpolator
o=json.load(open('out/an.json'));R=[]
def ok(n,c,i=''):R.append(c);print('ok  ' if c else 'FAIL',n,'|',str(i)[:260])
y=np.array([np.nan if v is None else v for v in o['y']]);z=np.array([np.nan if v is None else v for v in o['z']]);x=np.array(o['x'],float);m=~np.isnan(y)&~np.isnan(z)
d=o['describe'];yy=y[~np.isnan(y)]
ok('describe = numpy (mean, sd ddof=1, quartiles type 7, n, missing)',abs(d['mean']-yy.mean())<1e-9 and abs(d['sd']-yy.std(ddof=1))<1e-9 and abs(d['p25']-np.percentile(yy,25))<1e-9 and d['n']==119 and d['missing']==1,d)
pr=stats.pearsonr(y[m],z[m]);ok('pearson r, p = scipy',abs(o['pearson']['r']-pr[0])<1e-9 and abs(o['pearson']['p']-pr[1])<1e-6*max(1,pr[1]) ,(o['pearson'],pr))
sp=stats.spearmanr(y[m],z[m]);ok('spearman rho, p = scipy',abs(o['spearman']['rho']-sp[0])<1e-9 and abs(o['spearman']['p']-sp[1])<1e-6,(o['spearman'],sp))
lr=stats.linregress(x[~np.isnan(y)],yy);q=o['ols'];ok('OLS slope, intercept, se, p, r2 = scipy.linregress',abs(q['slope']-lr.slope)<1e-10 and abs(q['se']-lr.stderr)<1e-10 and abs(q['p']-lr.pvalue)<1e-6*max(lr.pvalue,1e-12)+1e-15 and abs(q['r2']-lr.rvalue**2)<1e-9,(q,lr))
ok('autocorrelation-adjusted: lag-1 > 0, neff < n, wider CI',o['olsac']['lag1']>0.3 and o['olsac']['neff']<100 and o['olsac']['se']>q['se'],o['olsac'])
ok('t critical df=10 = scipy 2.228',abs(o['tcrit10']-stats.t.ppf(.975,10))<1e-6,o['tcrit10'])
G=np.arange(24,dtype=float).reshape(4,6)*1.5;lat=40-(np.arange(4)+.5);lon=np.arange(6)+.5
f=RegularGridInterpolator((lat[::-1],lon),G[::-1]);ok('bilinear sample = scipy RegularGridInterpolator',abs(o['sample']-f([38.3,2.2])[0])<1e-5,(o['sample'],f([38.3,2.2])))
tg=[f([39.5-(j+.5)*1.5,0.5+(i+.5)*1.5])[0] for j in range(2) for i in range(3)];ok('register onto 1.5° grid = scipy',np.allclose(o['reg'],tg,atol=1e-4),(o['reg'],tg))
w=np.cos(np.radians(lat))[:,None]*np.ones((4,6));ok('area-weighted grid mean = numpy average with cos(lat)',abs(o['stats']['mean']-np.average(G,weights=w))<1e-4,o['stats'])
ok('uncertainty of a difference = quadrature 0.5',abs(o['unc']-0.5)<1e-12,o['unc'])
print('pass',sum(R),'/',len(R))
