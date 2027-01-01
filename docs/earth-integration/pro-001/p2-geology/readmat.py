# Minimal MATLAB v5 reader for one compressed double matrix (no scipy). Usage: readmat(bytes) -> numpy array (column-major).
import zlib,struct,numpy as np
def readmat(b):
  t,n=struct.unpack('<II',b[128:136]);assert t==15
  d=zlib.decompress(b[136:136+n]);t,n=struct.unpack('<II',d[:8]);assert t==14,t
  p=8;out={}
  def elem(p):
    t,n=struct.unpack('<II',d[p:p+8])
    if t>>16:  # small element
      return t&0xffff,d[p+4:p+4+(t>>16)],p+8
    return t,d[p+8:p+8+n],p+8+n+((8-n%8)%8)
  _,flags,p=elem(p);_,dims,p=elem(p);_,name,p=elem(p);t,real,p=elem(p)
  dims=struct.unpack('<'+'i'*(len(dims)//4),dims);cls=flags[0]
  dt={9:'<f8',7:'<f4'}.get(t);assert dt,('type',t,'class',cls)
  return name.decode(),np.frombuffer(real,dtype=dt).reshape(dims,order='F')
