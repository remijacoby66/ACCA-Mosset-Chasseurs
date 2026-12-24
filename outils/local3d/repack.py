import sys,json,zlib,re,numpy as np
from concurrent.futures import ProcessPoolExecutor
D='/tmp/w/app/neuf/decor/';SRC='/tmp/w/app/base19/decor/local.bin'
b=zlib.decompress(open(SRC,'rb').read());n=int.from_bytes(b[:4],'little');T=json.loads(b[4:4+n])['lots'];B=np.frombuffer(b[4+n:],np.uint8)
def lire(m):
    nv=m['nv'];o=m['o'];g={}
    def d16(nc):
        nonlocal o;R=[]
        for _ in range(nc): R.append(np.cumsum(B[o:o+nv].astype(np.int64)+(B[o+nv:o+2*nv].astype(np.int64)<<8))&65535);o+=2*nv
        return np.stack(R,1)
    def idx(k):
        nonlocal o;z=B[o:o+k].astype(np.int64)|B[o+k:o+2*k].astype(np.int64)<<8|B[o+2*k:o+3*k].astype(np.int64)<<16;o+=3*k
        return np.cumsum(np.where(z&1,-((z+1)>>1),z>>1))
    g['P']=d16(3)
    if m.get('c'): g['C']=np.stack([np.cumsum(B[o+i*nv:o+(i+1)*nv].astype(np.int64))&255 for i in range(3)],1);o+=3*nv
    if m.get('um'): g['U']=d16(2)
    g['I']=idx(m['ni']); 
    if m.get('ni2'): g['J']=idx(m['ni2'])
    mn,mx=np.array(m['mn']),np.array(m['mx']);g['xyz']=mn+g['P']/65535*(mx-mn);return g
def ecrire(m,g,garde):
    # garde : triangles à conserver ; sommets renumérotés dans l'ordre d'usage
    I=[g['I'].reshape(-1,3)]+([g['J'].reshape(-1,3)] if 'J' in g else []);I=[i[garde[i].all(1)] for i in I];al=np.concatenate([i.ravel() for i in I]);vu,pr=np.unique(al,return_index=True);od=vu[np.argsort(pr)];mp=np.zeros(m['nv'],np.int64);mp[od]=np.arange(len(od))
    k={q:m[q] for q in('mn','mx','c','um','uM') if q in m};k['nv']=len(od);k['ni']=I[0].size;S=[]
    d8=lambda a:S.append((np.diff(a,prepend=0)&255).astype(np.uint8).tobytes())
    def d16(a): d=np.diff(a,prepend=0)&65535;S.append((d&255).astype(np.uint8).tobytes()+(d>>8).astype(np.uint8).tobytes())
    for c in range(3): d16(g['P'][od,c])
    if 'C' in g:
        for c in range(3): d8(g['C'][od,c])
    if 'U' in g:
        for c in range(2): d16(g['U'][od,c])
    def ix(i): d=np.diff(mp[i].ravel(),prepend=0);z=np.where(d>=0,d*2,-d*2-1);S.append(b''.join(((z>>s)&255).astype(np.uint8).tobytes() for s in(0,8,16)))
    ix(I[0])
    if len(I)>1: ix(I[1]);k['ni2']=I[1].size
    return k,b''.join(S)
BU=[[5.6,5.4,.52],[6.6,4.6,.66],[-5.6,5.4,.42],[-5.2,-6.3,.68],[2.2,-6.6,.74],[-1.6,-6.8,.64],[6.4,-6.2,.86],[7.2,.4,.74],[-12,3.4,.76],[3.6,8.6,.46],[-4.2,8.75,.48]]
out={};corps=b''
for k,m in T.items():
    if k in('arbres','houppes','feuilles','brins'): continue
    g=lire(m);x,y,z=g['xyz'].T;garde=np.ones(m['nv'],bool)
    if k=='neige':
        for a,c,r in BU: garde&=~(np.hypot(x-a,z-c)<r*1.1)
    if k=='uni':
        C=g['C'];q=(y<1)&~((abs(x)<5.2)&(abs(z)<4.8))&(C[:,1]>C[:,0]*.92)&(C[:,1]>C[:,2]*1.3);l=C[q,1]*.92;g['C'][q]=np.stack([l*.96,l*.97,l],1).round().astype(int);print('roches',q.sum())
    if k in('soies','poil','trophees'):
        dehors=(abs(x)>5)|(abs(z)>4.6);s=dehors&(np.hypot(x-2.9,z+11.6)<1.7);C=g['C'].astype(float);print(k,'dehors',dehors.sum(),'laie',s.sum(),C[s].mean(0) if s.any() else '')
        hy=np.clip((y-y[s].min())/(np.ptp(y[s])+1e-6),0,1) if s.any() else None
        if s.any(): C[s]=np.clip(C[s]*np.array([1.20,1.15,1.12])*(.95+.25*hy[s])[:,None]+np.array([16,14,12])*hy[s][:,None],0,255);g['C']=C.round().astype(int)
    # précision utile : environ un millimètre près de nous, un à deux centimètres au loin ; le reste ne fait que grossir le fichier
    fin={'loinuni':.02,'neige':.004,'loin':.004,'pres':.002}.get(k,.0011)
    for c in range(3): pas=(m['mx'][c]-m['mn'][c])/65535;t=2**max(0,int(np.floor(np.log2(fin/pas))));g['P'][:,c]=np.minimum(65535,np.round(g['P'][:,c]/t)*t).astype(np.int64)
    if 'C' in g and k in('soies','poil','trophees'): g['C']=np.minimum(255,np.round(g['C']/3)*3).astype(np.int64)
    r,s=ecrire(m,g,garde);r['o']=len(corps);corps+=s;out[k]=r
h=json.dumps({'lots':out},separators=(',',':')).encode();h+=b' '*(-len(h)%4);brut=len(h).to_bytes(4,'little')+h+corps
def zop(a):
    import zopfli.zlib as Z;n,d=a;r=Z.compress(d,numiterations=5);assert zlib.decompress(r)==d;open(D+n,'wb').write(r);return n,len(d),len(r)
if __name__=='__main__':
    L=[('local.bin',brut)]+[(f,zlib.decompress(open('/tmp/w/app/base19/decor/'+f,'rb').read())) for f in('betes.bin','chiens.bin','gibier.bin')]
    with ProcessPoolExecutor(4) as P:
        for r in P.map(zop,L): print(r)
