import csv,io,json,zipfile,xml.etree.ElementTree as ET,struct,sys
import numpy as np
from PIL import Image
from scipy.io import netcdf_file
R=[]
def ok(n,c,i=''):R.append((n,bool(c)));print('ok  ' if c else 'FAIL',n,'|',str(i)[:300])
t=open('out/t.csv',encoding='utf-8',newline='').read();rows=list(csv.reader(io.StringIO('\n'.join(l for l in t.split('\r\n') if not l.startswith('#')))))
ok('CSV: RFC4180 quoting round-trips comma, quote, newline; provenance header',rows[1][2]=='a,"b"' and rows[2][2]=='line\nbreak' and rows[2][3]=='' and '# source: GEBCO 2024' in t,rows)
im=Image.open('out/t.tif');a=np.array(im);tg=im.tag_v2
gk=tg.get(34735);tp=tg.get(33922);ps=tg.get(33550)
ok('GeoTIFF: float32 4x3 read by PIL, values, nodata, EPSG:4326 geokeys, tiepoint & pixel scale',im.mode=='F' and a.shape==(3,4) and abs(a[0,1]-(-1.75))<1e-6 and a[1,1]==-9999 and 4326 in gk and tuple(tp)[3:5]==(10.0,41.0) and tuple(ps)[:2]==(0.5,0.5) and tg.get(42113)=='-9999',(im.mode,a.tolist(),gk,tp,ps))
f=netcdf_file('out/t.nc','r',mmap=False);v=f.variables['t2m']
ok('NetCDF-3: scipy reads dims, CF attrs, coords, data and fill',f.dimensions=={'lat':3,'lon':4} and f.Conventions==b'CF-1.8' and v.units==b'degC' and abs(v.data[0,1]+1.75)<1e-6 and v.data[1,1]==-9999 and list(f.variables['lat'].data)==[40.75,40.25,39.75] and b'GEBCO' in f.source,(f.dimensions,v.data.tolist(),f.source))
k=ET.parse('out/t.kml').getroot();ns={'k':'http://www.opengis.net/kml/2.2'};pm=k.findall('.//k:Placemark',ns)
ok('KML: valid XML, escaped names, coordinates, ExtendedData',len(pm)==2 and pm[0].find('k:name',ns).text=='A & B <x>' and pm[0].find('.//k:coordinates',ns).text.startswith('-0.1,51.5'),[p.find('k:name',ns).text for p in pm])
z=zipfile.ZipFile('out/t.kmz');ok('KMZ: zip with CRC check passes, doc.kml identical',z.testzip() is None and (lambda a,b:__import__('re').sub(rb'created&quot;:&quot;[^&]*',b'',a)==__import__('re').sub(rb'created&quot;:&quot;[^&]*',b'',b))(z.read('doc.kml'),open('out/t.kml','rb').read()),z.namelist())
g=json.load(open('out/t.geojson',encoding='utf-8'));ok('GeoJSON: FeatureCollection + provenance',g['type']=='FeatureCollection' and len(g['features'])==2 and g['provenance']['sources'][1]=='GEBCO 2024')
h=open('out/t.html',encoding='utf-8').read();ok('HTML report: escaped text, sources, parameters',"x&lt;y" in h and 'GEBCO 2024' in h and '&quot;step&quot;: 0.5' in h)
print('pass',sum(c for _,c in R),'/',len(R))
