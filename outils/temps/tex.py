# Fabrique les petites images : gouttes, flocons, brume, éclairs, feuilles. Même usage que fond.py.
import numpy as np,cv2
from fond import fbm,ss
def sauve(n,rgb,a,q=80):
    a=np.clip(a,0,1); im=np.dstack([np.full(a.shape,c,np.float32) for c in rgb[::-1]]+[a*255]) if not isinstance(rgb,np.ndarray) else np.dstack([rgb[:,:,::-1],a*255]); cv2.imwrite(n+'.webp',im.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def pluie(n,w,h,nb,lg,ep,al,flou,seed):
    r=np.random.RandomState(seed); A=np.zeros((h,w),np.float32); X,Y=np.meshgrid(np.arange(w),np.arange(h))
    for i in range(nb):
        x,y=(i+r.rand())/nb*w,r.rand()*h; k=r.rand(); L=lg[0]+(lg[1]-lg[0])*k**1.4; e=ep[0]+(ep[1]-ep[0])*r.rand()**2; a=al*(.35+.65*r.rand()**1.5)
        ys=np.arange(int(L)); t=ys/L; pr=a*ss(0,.7,t)*(1-ss(.93,1,t)); xs=np.arange(int(x-4*e-2),int(x+4*e+3)); g=np.exp(-((xs-x)/e)**2)
        A[np.ix_((ys+int(y))%h,xs%w)]+=pr[:,None]*g[None,:]
    if flou: A=cv2.GaussianBlur(np.tile(A,(3,3)),(0,0),flou)[h:2*h,w:2*w]
    sauve(n,(232,241,247),A)
def flocons(n,w,h,nb,ra,al,flou,seed):
    r=np.random.RandomState(seed); A=np.zeros((h,w),np.float32)
    for i in range(nb):
        x,y=((i*.618034)%1*.7+.3*r.rand())%1*w,(i+r.rand())/nb*h; q=ra[0]+(ra[1]-ra[0])*r.rand()**1.8; a=al*(.5+.5*r.rand()); m=int(q*2+3); xs=np.arange(int(x)-m,int(x)+m+1); ys=np.arange(int(y)-m,int(y)+m+1); an=r.rand()*3; dx,dy=np.meshgrid(xs-x,ys-y); u=dx*np.cos(an)+dy*np.sin(an); v=(-dx*np.sin(an)+dy*np.cos(an))*(1+.5*r.rand()); th=np.arctan2(v,u); d=np.hypot(u,v)*(1+.12*np.sin(th*3+an*5)+.08*np.sin(th*5+an)); A[np.ix_(ys%h,xs%w)]=np.maximum(A[np.ix_(ys%h,xs%w)],a*ss(q*1.35,q*(.25 if flou else .55),d))
    if flou: A=cv2.GaussianBlur(np.tile(A,(3,3)),(0,0),flou)[h:2*h,w:2*w]
    sauve(n,(255,255,255),A)
flocons('neige-1',512,640,210,(1.3,2.9),.95,0,4); flocons('neige-2',560,760,60,(3.2,6.4),.95,.5,5); flocons('neige-3',480,720,9,(8,15),.62,2.6,6)
def bande(n,w,h,seed,f):
    a=fbm(h,w,300,150,6,seed,.52); X=np.linspace(0,1,w)[None]; Y=np.linspace(0,1,h)[:,None]; a=ss(.30,.95,a)*ss(0,.24,X)*ss(1,.76,X)*np.sin(np.pi*Y)**2.2*f; sauve(n,(222,229,230),cv2.GaussianBlur(a.astype(np.float32),(0,0),9),60)
bande('brume-1',900,300,31,.95); bande('brume-2',900,340,23,1.15)
# éclairs
def eclair(n,seed,w=300,h=360):
    r=np.random.RandomState(seed); A=np.zeros((h*2,w*2),np.float32)
    def br(x,y,l,e,a,niv):
        P=[(x,y)]; c=a
        while l>0:
            s=r.uniform(9,26); a=c+r.uniform(-.75,.75); x+=np.sin(a)*s; y+=np.cos(a)*s; l-=s; P.append((x,y))
            if niv<2 and r.rand()<(.22 if niv==0 else .10): br(x,y,l*r.uniform(.25,.5),e*.5,c+r.choice([-1,1])*r.uniform(.5,.95),niv+1)
        for i,(p,q) in enumerate(zip(P,P[1:])): cv2.line(A,(int(p[0]*8),int(p[1]*8)),(int(q[0]*8),int(q[1]*8)),float((1-.45*i/len(P))*(1 if niv==0 else .6)),max(1,int(round(e))),cv2.LINE_AA,3)
    br(w*(.9 if seed%2 else 1.1),0,h*1.95,3.4,.12 if seed%2 else -.12,0); g=np.clip(A+cv2.GaussianBlur(A,(0,0),3)*1.6+cv2.GaussianBlur(A,(0,0),14)*2.2+cv2.GaussianBlur(A,(0,0),40)*2.,0,1); g=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA); k=cv2.resize(np.clip(A+cv2.GaussianBlur(A,(0,0),2)*2,0,1),(w,h),interpolation=cv2.INTER_AREA)[...,None]; Y=np.linspace(0,1,h)[:,None]; X=np.linspace(0,1,w)[None]
    sauve(n,(np.array([168,186,255],np.float32)*(1-k)+255*k),g*ss(1,.86,Y)*ss(0,.12,X)*ss(1,.88,X),82)
eclair('eclair-1',7); eclair('eclair-2',12)
# rayons de soleil venant de la gauche, reflet, rond dans l'eau, éclaboussure, feuilles
h,w=500,560; Y,X=np.mgrid[0:h,0:w].astype(np.float32); th=np.arctan2(Y-40+60,X+60); r=np.hypot(X+60,Y+20); q=np.interp((th*60)%1e9,np.arange(0,100),np.random.RandomState(8).rand(100)); q=cv2.GaussianBlur(q.astype(np.float32),(0,0),3); a=ss(.35,.85,q)*np.exp(-r/300)*ss(.05,.3,th)*ss(1.5,1.1,th)*ss(0,.1,1-X/w)*ss(0,.15,1-Y/h)*.85; sauve('rayons',(255,226,170),a,60)
s=64; Y,X=np.mgrid[0:s,0:s].astype(np.float32)-31.5; d=np.hypot(X,Y); a=np.exp(-(X/1.6)**2)*np.exp(-np.abs(Y)/9)+np.exp(-(Y/1.6)**2)*np.exp(-np.abs(X)/12)+np.exp(-(d/5)**2); sauve('eclat',(255,250,232),a*ss(31,16,d))
Y,X=np.mgrid[0:48,0:128].astype(np.float32); d=np.hypot((X-63.5)/60,(Y-23.5)/21); hau=.55+.45*np.sin(np.arctan2(Y-23.5,X-63.5)+np.pi); a=np.exp(-((d-.84)/.12)**2)*(.6+.4*hau)+.7*np.exp(-((d-.42)/.10)**2)*hau; sauve('rond',(238,247,251),a)
r=np.random.RandomState(9); A=np.zeros((48*4,64*4),np.float32)
for i in range(11):
    t=np.pi*(.12+.76*(i+.5*r.rand())/11); l=r.uniform(50,120); x0,y0=128,176; vx,vy=np.cos(t),-np.sin(t)
    for u in np.linspace(.15,1,14): cv2.circle(A,(int(x0+vx*l*u),int(y0+vy*l*u*1.25+70*u*u)),int(3+4.5*u),float(.5+.5*u),-1,cv2.LINE_AA)
sauve('goutte',(236,244,248),cv2.resize(A,(64,48),interpolation=cv2.INTER_AREA))
def feuille(n,c1,c2):
    s=96; Y,X=(np.mgrid[0:s,0:s].astype(np.float32)-47.5)/44; u=X*.8+Y*.6; v=-X*.6+Y*.8; g=.42*np.sqrt(np.clip(1-u*u,0,1))*(1+.10*np.sin(u*24)); a=ss(g+.03,g-.03,np.abs(v)); a=np.maximum(a,ss(.035,.01,np.abs(v+.04*(u-.9)))*(u>.85)*(u<1.25)); t=(.5+.5*v/.42)[...,None]; ner=ss(.05,.0,np.abs(v))*.35+ss(.06,.0,np.abs(((u*4+np.abs(v)*3)%1)-.5)*.5)*.16; c=np.array(c1,np.float32)*(1-t)+np.array(c2,np.float32)*t; sauve(n,c*(1-ner[...,None]),a)
feuille('feuille-1',(214,120,38),(150,66,20)); feuille('feuille-2',(226,176,60),(170,108,28))
