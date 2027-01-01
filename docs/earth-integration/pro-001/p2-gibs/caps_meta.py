import re,json,sys
sys.stdout.reconfigure(encoding='utf-8')
s=open('gibs-caps.xml',encoding='utf-8').read()
IDS=sys.argv[1].split(',')
out={}
for lid in IDS:
  i=s.find('<ows:Identifier>'+lid+'</ows:Identifier>')
  if i<0:print('MISSING',lid);continue
  a=s.rfind('<Layer>',0,i);blk=s[a:s.find('</Layer>',i)]
  title=re.search(r'<ows:Title[^>]*>([^<]+)',blk).group(1)
  tms=re.findall(r'<TileMatrixSet>([^<]+)</TileMatrixSet>',blk)
  fmt=re.findall(r'<Format>([^<]+)</Format>',blk)
  dflt=re.findall(r'<Default>([^<]+)</Default>',blk)
  vals=re.findall(r'<Value>([^<]+)</Value>',blk)
  cm=re.findall(r'xlink:href="([^"]*colormaps[^"]*\.xml)"',blk)
  leg=re.findall(r'xlink:href="([^"]*legends[^"]*)"',blk)
  out[lid]=dict(title=title,tms=tms[0] if tms else None,fmt=fmt[0] if fmt else None,default=dflt[0] if dflt else None,first=vals[0] if vals else None,last=vals[-1] if vals else None,n=len(vals),colormap=cm[:1],legend=leg[:2])
  print(lid,json.dumps(out[lid],ensure_ascii=False))
json.dump(out,open('p21-meta.json','w'),indent=1)
