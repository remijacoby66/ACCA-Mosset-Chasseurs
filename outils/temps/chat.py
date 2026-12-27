# Fabrique les fonds d'écran du chat : bois, cuir, carte ancienne, motif forêt. Usage, dans un dossier vide : python3 chat.py [nom] ; copier les .webp dans paysages/chat.
import numpy as np,cv2,sys,os
ICI=os.path.dirname(os.path.abspath(__file__)); RAC=os.environ.get('APPLI') or os.path.join(ICI,'..','..'); W,H=720,1560
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fbm(h,w,sx,sy,o=5,seed=0,g=.5):
    r=np.random.RandomState(seed); out=np.zeros((h,w),np.float32); a=1;s=0
    for _ in range(o):
        n=r.rand(int(h/sy)+4,int(w/sx)+4).astype(np.float32); out+=a*cv2.resize(n,(int((n.shape[1])*sx),int(n.shape[0]*sy)),interpolation=cv2.INTER_CUBIC)[:h,:w]; s+=a; a*=g; sx=max(1.,sx/2); sy=max(1.,sy/2)
    out/=s; return (out-out.min())/(out.max()-out.min())
col=lambda k:np.array([int(k[i:i+2],16)/255 for i in (1,3,5)],np.float32)
def rampe(t,*C): x=np.linspace(0,1,len(C)); C=np.array([col(c) for c in C]); return np.stack([np.interp(t,x,C[:,i]) for i in range(3)],2).astype(np.float32)
def lumiere(z,f,lx=-.6,ly=-.75,lz=.9):
    gy,gx=np.gradient(z.astype(np.float32)); n=np.sqrt((gx*f)**2+(gy*f)**2+1); return (-(gx*f)*lx-(gy*f)*ly+lz)/n/np.sqrt(lx*lx+ly*ly+lz*lz)
def vignette(x,k=.35):
    Y,X=np.mgrid[0:H,0:W]; d=np.hypot((X/W-.5)*1.1,(Y/H-.42)*1.0); return x*(1-k*ss(.25,.78,d))[...,None]
def ecrit(n,x,q=80):
    x=x+(np.random.RandomState(1).rand(H,W,1)-.5)/255; cv2.imwrite(n+'.webp',(np.clip(x,0,1)[:,:,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def bois():
    out=np.zeros((H,W,3),np.float32); y0=0; r=np.random.RandomState(6); k=0
    while y0<H:
        h=int(r.uniform(205,265)); h=min(h,H-y0) if H-y0-h>90 else H-y0; k+=1
        Y,X=np.mgrid[0:h,0:W].astype(np.float32); cy=r.uniform(-.3,1.3)*h; nx,ny=r.uniform(.15,.85)*W,r.uniform(.3,.7)*h
        d=np.hypot((X-nx)/2.6,Y-ny); noeud=np.exp(-(d/26)**2) if k%2 else np.zeros_like(X)
        u=(Y-cy)+(fbm(h,W,420,90,4,k*7)-.5)*70+np.sign(Y-ny)*noeud*0-(Y-ny)*np.exp(-(d/62)**2)*(1.1 if k%2 else 0); an=.5+.5*np.sin(u*.20+(fbm(h,W,600,30,3,k*7+1)-.5)*7); an=an**1.8
        fil=fbm(h,W,260,2.2,3,k*7+2,.7); gros=fbm(h,W,500,60,3,k*7+3); pores=ss(.70,.80,fbm(h,W,46,1.6,2,k*7+4,.8)); t=np.clip(.30+.34*an+.30*(fil-.5)+.42*(gros-.5)+r.uniform(-.07,.07),0,1)
        c=rampe(t,'#2a180d','#4a2c17','#6d4424','#8a5c34','#a27545'); c*=(1-.42*pores)[...,None]; c=c*(1-(.62*np.exp(-(d/17)**2) if k%2 else 0*X))[...,None]; z=fil*1.1-pores*.8-an*.5; c*=(.62+.52*lumiere(z,.9))[...,None]
        b=np.minimum(Y,h-1-Y); c*=(.18+.82*ss(0,7,b))[...,None]; c+=(np.exp(-((Y-5)/2.2)**2)*.10)[...,None]*col('#ffdcaa'); out[y0:y0+h]=c; y0+=h
    for y in np.arange(0): pass
    ecrit('bois',vignette(out*.98,.42),78)
def cuir():
    r=np.random.RandomState(4); n=5200; P=np.stack([r.rand(n)*W,r.rand(n)*H],1); lab=np.zeros((H,W),np.uint8); g=np.full((H,W),255,np.uint8); 
    for x,y in P: g[int(y),int(x)]=0
    d=cv2.distanceTransform(g,cv2.DIST_L2,5); d2,l=cv2.distanceTransformWithLabels(g,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); bord=(cv2.dilate(l.astype(np.float32),np.ones((2,2)))!=l).astype(np.float32); pli=cv2.GaussianBlur(bord,(0,0),1.15); z=-pli*4.2+np.sqrt(np.clip(1-(d/9)**2,0,1))*1.3+(fbm(H,W,9,9,3,3)-.5)*1.0
    rid=np.abs(fbm(H,W,240,420,5,12)-.5); z-=np.exp(-(rid/.008)**2)*1.1; l=lumiere(cv2.GaussianBlur(z,(0,0),.7),1.15); t=fbm(H,W,340,380,5,8); c=rampe(np.clip(.15+.75*t,0,1),'#12281f','#1a3a2c','#24503c'); c=c*(.42+.72*l)[...,None]+(np.clip(l-.78,0,1)**1.5*1.1)[...,None]*col('#cfe3d2')*.55
    # couture dorée le long des bords
    X=np.mgrid[0:H,0:W][1].astype(np.float32); Y=np.mgrid[0:H,0:W][0].astype(np.float32)
    for x0 in (26,W-26):
        c*=(1-.45*np.exp(-((X-x0)/6)**2))[...,None]; p=(Y%26)/26; f=ss(.10,.2,p)*ss(.86,.76,p); e=np.exp(-(((X-x0)+(p-.5)*3)/2.6)**4)*f; c=c*(1-e[...,None])+e[...,None]*col('#caa355')*(.62+.5*np.cos((X-x0)/3.2)*np.ones_like(X)*.8)[...,None].clip(.3,1.2)
    ecrit('cuir',vignette(c,.40),76)
def carte():
    z=fbm(H,W,430,470,6,31,.44); z=cv2.GaussianBlur(z,(0,0),3); l=lumiere(z,150); pap=fbm(H,W,300,300,6,2); fib=fbm(H,W,14,5,3,5); c=rampe(np.clip(.2+.6*pap+.18*(fib-.5),0,1),'#c9ac78','#dcc594','#e9d8b0'); c*=(.80+.24*l)[...,None]
    foret=ss(.50,.58,fbm(H,W,210,230,5,44))*ss(.75,.6,z); c=c*(1-.30*foret[...,None])+.30*foret[...,None]*col('#7f8c56'); gy,gx=np.gradient(z); gr=np.hypot(gx,gy)+1e-5
    for pas,ep,a in ((.02,.75,.42),(.10,1.35,.62)):
        q=np.abs(((z/pas+.5)%1)-.5)*pas/gr; k=np.exp(-(q/ep)**2)*a; c=c*(1-k[...,None])+k[...,None]*col('#7a4a22')
    X=np.mgrid[0:H,0:W][1]; Y=np.mgrid[0:H,0:W][0]
    for f in (W/3,2*W/3): p=X-f; c*=(1-.16*np.exp(-(np.abs(p)/9))*(p<0)+.07*np.exp(-(np.abs(p)/6))*(p>=0))[...,None]
    for f in (H*.25,H*.5,H*.75): p=Y-f; c*=(1-.15*np.exp(-(np.abs(p)/9))*(p<0)+.07*np.exp(-(np.abs(p)/6))*(p>=0))[...,None]
    ta=ss(.62,.8,fbm(H,W,190,190,4,77))*.10; c*=(1-ta)[...,None]; ecrit('carte',vignette(c*.95,.34)*np.array([1,.98,.94],np.float32),76)
def foret():
    c=rampe(fbm(H,W,420,520,5,3),'#143528','#183e2f','#1e4a38'); M=np.zeros((H,W),np.float32); r=np.random.RandomState(15); D=os.path.join(RAC,'images','animaux'); F=[]
    for n in ('cerf','sanglier','chevreuil','isard','mouflon','biche'):
        a=cv2.imread(os.path.join(D,n+'.webp'),cv2.IMREAD_UNCHANGED); al=a[:,:,3].astype(np.float32)/255; g=cv2.cvtColor(a[:,:,:3],cv2.COLOR_BGR2GRAY).astype(np.float32)/255; g=ss(.05,.60,g); F.append(al*(.45+.75*g))
    def sapin(s=150):
        m=np.zeros((s,s),np.float32); cx=s/2
        for i in range(9): y=s*(.08+.09*i); w=s*(.05+.035*i); cv2.fillPoly(m,[np.array([(cx,y-s*.06),(cx+w,y+s*.085),(cx+w*.45,y+s*.06),(cx,y+s*.075),(cx-w*.45,y+s*.06),(cx-w,y+s*.085)],np.int32)],float(.62+.04*(i%2)*4),cv2.LINE_AA)
        cv2.rectangle(m,(int(cx-3),int(s*.86)),(int(cx+3),int(s*.96)),.6,-1); return m
    def trace(s=110,b=False):
        m=np.zeros((s,s),np.float32); 
        for q in (-1,1): cv2.ellipse(m,(int(s/2+q*s*.13),int(s*.42)),(int(s*.10),int(s*.27)),q*9,0,360,.72,-1,cv2.LINE_AA)
        if b: [cv2.ellipse(m,(int(s/2+q*s*.23),int(s*.80)),(int(s*.05),int(s*.08)),-q*25,0,360,.72,-1,cv2.LINE_AA) for q in (-1,1)]
        return m
    def feuille(s=120):
        Y,X=(np.mgrid[0:s,0:s].astype(np.float32)/s-.5)*2; w=.34*np.sqrt(np.clip(1-Y*Y,0,1))*(1+.28*np.sin(Y*13)); m=ss(.03,-.03,np.abs(X)-w)*.7; m*=1-.8*np.exp(-(X/.02)**2); m*=1-.45*np.exp(-((((Y+np.abs(X)*.7)*5)%1-.5)/.07)**2); return np.maximum(m,(np.abs(X)<.018)*(Y>.8)*.7)
    objs=F+[sapin(),trace(),feuille(),trace(110,True),sapin(120),feuille(100)]; ordre=[0,6,1,8,2,7,3,10,4,11,5,9]; i=0; pas=150
    for lig,y in enumerate(range(60,H+80,132)):
        for k,x in enumerate(range(60-(lig%2)*75,W+90,pas)):
            o=objs[ordre[(i+lig*2)%12]]; i+=1; e=104/max(o.shape)*(1. if o.shape[0]<151 else 1.08)*r.uniform(.92,1.05); o=cv2.resize(o,None,fx=e,fy=e,interpolation=cv2.INTER_AREA); h,w=o.shape; P=int(np.hypot(h,w))+4; q=np.zeros((P,P),np.float32); q[(P-h)//2:(P-h)//2+h,(P-w)//2:(P-w)//2+w]=o; o=cv2.warpAffine(q,cv2.getRotationMatrix2D((P/2,P/2),r.uniform(-13,13),1),(P,P)); X0,Y0=int(x-P/2+r.uniform(-8,8)),int(y-P/2+r.uniform(-8,8)); a,b=max(0,X0),max(0,Y0); a2,b2=min(W,X0+P),min(H,Y0+P)
            if a2>a and b2>b: M[b:b2,a:a2]=np.maximum(M[b:b2,a:a2],o[b-Y0:b2-Y0,a-X0:a2-X0])
    c=c+M[...,None]*(col('#d9b869')-c)*.27; ecrit('foret',vignette(c,.30),82)
def vignettes():
    """Une seule petite image pour toutes les vignettes du choix (dans l'ordre de V2.CF, sans « Paysage du moment »). À lancer après les autres."""
    P=os.path.join(RAC,'paysages'); w,h=150,216; L=[]
    def coupe(f,x,y): a=cv2.imread(f); k=max(w/a.shape[1],h/a.shape[0]); a=cv2.resize(a,(round(a.shape[1]*k),round(a.shape[0]*k)),interpolation=cv2.INTER_AREA); X,Y=round((a.shape[1]-w)*x),round((a.shape[0]-h)*y); return a[Y:Y+h,X:X+w]
    for f,x,y in (('vallee.webp',.795,.5),('vallee.webp',.36,.5),('temps/v-pluie.webp',.5,.4),('temps/v-brume.webp',.5,.4),('temps/v-neige.webp',.5,.62),('temps/v-nuit.webp',.5,.1)): L.append(coupe(os.path.join(P,f),x,y))
    for n in ('foret','cuir','bois','carte'): L.append(coupe(n+'.webp',.5,.2))
    cv2.imwrite('vignettes.webp',np.hstack(L),[cv2.IMWRITE_WEBP_QUALITY,80])
if __name__=='__main__':
    for n in sys.argv[1:] or ['bois','cuir','carte','foret','vignettes']: globals()[n]()
