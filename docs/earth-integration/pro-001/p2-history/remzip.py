# Read a remote zip's directory (and chosen members) with HTTP range requests, without downloading the whole archive.
import sys,io,zipfile,urllib.request
U=sys.argv[1]
class R(io.RawIOBase):
  def __init__(s,u):s.u=u;s.p=0;h=urllib.request.urlopen(urllib.request.Request(u,method='HEAD'),timeout=60);s.n=int(h.headers['Content-Length'])
  def seekable(s):return True
  def readable(s):return True
  def tell(s):return s.p
  def seek(s,o,w=0):s.p={0:o,1:s.p+o,2:s.n+o}[w];return s.p
  def read(s,k=-1):
    if k<0:k=s.n-s.p
    if k==0 or s.p>=s.n:return b''
    e=min(s.n,s.p+k)-1;d=urllib.request.urlopen(urllib.request.Request(s.u,headers={'Range':'bytes=%d-%d'%(s.p,e)}),timeout=120).read();s.p+=len(d);return d
  def readinto(s,b):d=s.read(len(b));b[:len(d)]=d;return len(d)
z=zipfile.ZipFile(io.BufferedReader(R(U),buffer_size=1<<16))
if len(sys.argv)==2:
  for i in z.infolist():
    if not i.filename.lower().endswith(('.tif','.tiff','.png','.jpg','.aux.xml','.ovr')):print(i.filename,i.file_size)
  print('total entries',len(z.infolist()))
else:
  for m in sys.argv[3:]:open(sys.argv[2]+'/'+m.split('/')[-1],'wb').write(z.read(m));print('got',m)
