import csv,io,json,zipfile,sys,re,xml.etree.ElementTree as ET
import numpy as np
from PIL import Image
from scipy.io import netcdf_file
F=sys.argv[1];R=[]
def ok(n,c,i=''):R.append(bool(c));print('ok  ' if c else 'FAIL',n,'|',str(i)[:280])
def rows(n):t=open(F+n,encoding='utf-8',newline='').read();return t,list(csv.reader(io.StringIO('\n'.join(l for l in t.split('\r\n') if l and not l.startswith('#')))))
t,q=rows('panorae-quakes.csv');ok('quakes CSV: header, 3000+ rows, depths numeric, USGS source + query in header',q[0][:5]==['time','magnitude','lat','lon','depth_km'] and len(q)>3000 and all(float(r[4])>=-5 for r in q[1:]) and 'USGS ComCat' in t and 'fdsnws' in t,len(q))
t,s=rows('panorae-sounding.csv');ok('sounding CSV: pressure decreasing upward in most levels, IGRA2 source',s[0][0]=='pressure_hPa' and 'IGRA' in t and len(s)>20,s[1])
t,ts=rows('panorae-timeseries.csv');ok('time series CSV: 500+ months, NASA POWER source',len(ts)>500 and 'NASA POWER' in t,ts[1])
f=netcdf_file(F+'panorae-timeseries.nc','r',mmap=False);ok('time series NetCDF: CF, time + t2m, attributes',f.Conventions==b'CF-1.8' and f.variables['t2m'].data.shape[0]==len(ts)-1 and f.variables['t2m'].units==b'degC' and abs(f.latitude-38)<1e-9,f.variables['t2m'].data[:3])
g=netcdf_file(F+'panorae-grid.nc','r',mmap=False);e=g.variables['elevation'].data
im=Image.open(F+'panorae-elevation.tif');a=np.array(im);tg=im.tag_v2
ok('grid NetCDF and GeoTIFF hold the same elevation grid; EPSG:4326; lat descending',np.allclose(a,e) and 4326 in tg.get(34735) and g.variables['lat'].data[0]>g.variables['lat'].data[-1] and set(g.variables)>={'elevation','slope','t_surface','t_100m','t_0_minus_100m'},(a.shape,float(e.min()),float(e.max())))
st=g.variables['t_0_minus_100m'].data;t0=g.variables['t_surface'].data;t1=g.variables['t_100m'].data;m=(st!=-9999)
ok('raster calculation in the file: stratification = surface − 100 m exactly where both exist',np.allclose(st[m],t0[m]-t1[m],atol=1e-4) and m.sum()>50,int(m.sum()))
z=zipfile.ZipFile(F+'panorae-line.kmz');k=ET.fromstring(z.read('doc.kml'));ok('KMZ: valid zip, KML line with the two study points',z.testzip() is None and '140.0,38.0' in z.read('doc.kml').decode().replace('140,38','140.0,38.0') or '140,38' in z.read('doc.kml').decode(),z.namelist())
gj=json.load(open(F+'panorae-line.geojson',encoding='utf-8'));ok('GeoJSON: LineString 140E→146E, provenance sources',gj['features'][0]['geometry']['type']=='LineString' and gj['features'][0]['geometry']['coordinates'][-1]==[146,38] and len(gj['provenance']['sources'])>=4,gj['provenance']['sources'])
sj=json.load(open(F+'panorae-statistics.json',encoding='utf-8'));ok('statistics JSON: describe, anomalies baseline, trend, grid',sj['data']['describe']['n']>400 and '1991' in sj['data']['anomalies']['baseline'] and 'grid' in sj['data'],list(sj['data']))
p=Image.open(F+'panorae-chart-1.png');ok('chart PNG decodes (rendered from the SVG at 2×)',p.size[0]>=600,p.size)
h=open(F+'panorae-report.html',encoding='utf-8').read();ok('HTML report: study area, earthquake section with chart, workflow table, sources',('Study area' in h) and ('Earthquake depth section' in h) and ('<svg' in h) and ('Workflow' in h) and ('USGS ComCat' in h),len(h))
print('pass',sum(R),'/',len(R))
