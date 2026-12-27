# Vrais volumes de nuages, calculés rayon par rayon : couche de nuages vue d'en bas, éclairée à travers.
import numpy as np,cv2
from scipy.ndimage import map_coordinates
_B={}
def _bruit(seed,n=128):
    if seed in _B: return _B[seed]
    r=np.random.RandomState(seed); out=np.zeros((n,n,n),np.float32); a=1.;s=0
    for f in (4,8,16,32,64):
        g=r.rand(f,f,f).astype(np.float32); c=np.arange(n)*f/n; z,y,x=np.meshgrid(c,c,c,indexing='ij'); out+=a*map_coordinates(g,[z,y,x],order=3,mode='grid-wrap').astype(np.float32); s+=a; a*=.52
    out/=s; out=(out-out.min())/(out.max()-out.min()); _B[seed]=out; return out
def _ech(N,p,q):
    n=N.shape[0]; return map_coordinates(N,[(p[2]*q*n)%n,(p[1]*q*n)%n,(p[0]*q*n)%n],order=1,mode='grid-wrap')
def nuages3d(w,h,hz,bosse=.75,seed=1,couv=.5,dens=1.,ech=.30,soleil=(-.5,.55,.65),clair='#d6dbdd',sombre='#4a545c',fond='#9aa6ac',champ=1.15,epais=1.2,pas=30,q=2,etire=.9,loin=2.6,trou='#b9c2c6'):
    """hz : hauteur de l'horizon en pixels. Rend (couleur, part de nuage)."""
    c=lambda k:np.array([int(k[i:i+2],16)/255 for i in (1,3,5)],np.float32); W,H=w//q,h//q; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=(xx/W-.5)*champ; Y=np.maximum((hz/q-yy)/W*champ,.012)+.03; l=np.sqrt(X*X+Y*Y+1); d=np.stack([X/l,Y/l,1/l]); N=_bruit(seed); M=_bruit(seed+1); S=np.array(soleil,np.float32); S/=np.linalg.norm(S)
    b,t=1.,1.+epais; T=np.ones((H,W),np.float32); C=np.zeros((H,W,3),np.float32); jit=np.random.RandomState(3).rand(H,W).astype(np.float32); k0=b/d[1]; k1=np.minimum(t/d[1],k0+epais*3.2); dk=(k1-k0)/pas; dist=k0
    bas=d*k0; relief=np.clip((_ech(N,np.stack([bas[0],np.full_like(T,.37),bas[2]]),ech*1.5)-.33)*2.2,0,1)*bosse+(_ech(M,np.stack([bas[0],np.full_like(T,.7),bas[2]]),ech*4)-.5)*bosse*.35
    def densite(p,fin=True):
        e=(p[1]-b-relief)/epais; pr=np.clip(e/.18,0,1)*np.clip((1-e)/.55,0,1); pp=np.stack([p[0],p[1]*1.3,p[2]*etire]); v=_ech(N,pp,ech)
        if fin: v=v*.74+_ech(M,pp,ech*4.3)*.26
        return np.clip((v-(1-couv)*.85)*3.4,0,1)*pr*dens
    for i in range(pas):
        k=k0+(i+jit)*dk; p=d*k; r=densite(p); ok=r>.003
        o=np.zeros_like(r)
        for j in (.10,.28,.62): o+=densite(p+S[:,None,None]*j,False)*(.25 if j<.2 else .4)
        lum=np.exp(-o*2.6)*.75+.25*np.exp(-o*.7); poudre=1-np.exp(-r*7); e=np.clip((p[1]-b)/epais,0,1); lum=lum*(.55+.45*poudre)*(.62+.38*e); a=1-np.exp(-r*dk*7.5); C+=(T*a)[...,None]*(c(sombre)*(1-lum[...,None])+c(clair)*lum[...,None]); T*=1-a
    A=1-T; C=C+T[...,None]*c(trou); f=1-np.exp(-(np.maximum(0,dist-1.3)/loin)**1.35); C=C*(1-f[...,None])+c(fond)*f[...,None]
    C=cv2.resize(cv2.GaussianBlur(C,(0,0),.9),(w,h),interpolation=cv2.INTER_CUBIC); g=cv2.GaussianBlur(C,(0,0),9); return np.clip(g+(C-g)*1.35,0,1)
if __name__=='__main__':
    import sys; from multiprocessing import Pool
    K=[dict(seed=4,couv=.63,clair='#d3d9da',sombre='#434e56',fond='#a3adb0'),dict(seed=7,couv=.60,dens=1.5,bosse=1.,clair='#b4bcc3',sombre='#161c24',fond='#7d868d',trou='#99a3aa',ech=.24),dict(seed=9,couv=.54,clair='#ffffff',sombre='#6d7b86',fond='#c9d0d2'),dict(seed=12,couv=.70,clair='#eef1f3',sombre='#8a96a2',fond='#d5dbe0')]
    def f(kw): return nuages3d(900,320,275,q=3,**kw)[:262]
    with Pool(4) as p: L=p.map(f,K)
    o=np.vstack([np.hstack(L[:2]),np.hstack(L[2:])]); cv2.imwrite('ciel.png',(o[:,:,::-1]*255).astype(np.uint8))
