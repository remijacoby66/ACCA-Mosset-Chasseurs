# Repeint paysages/vallee-v.webp et vallee.webp selon le temps. Usage, dans un dossier vide : python3 fond.py ; puis copier les .webp dans paysages/temps.
import numpy as np, cv2, sys, os
from ciel import nuages3d
PAYS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','paysages','')
R=np.random.RandomState
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fbm(h,w,sx,sy,o=5,seed=0,g=.5):
    r=R(seed); out=np.zeros((h,w),np.float32); a=1;s=0
    for i in range(o):
        nh=max(3,int(h/sy)+3); nw=max(3,int(w/sx)+3)
        n=cv2.resize(r.rand(nh,nw).astype(np.float32),(int(nw*sx),int(nh*sy)),interpolation=cv2.INTER_CUBIC)[:h,:w]
        out+=a*n; s+=a; a*=g; sx=max(2,sx/2); sy=max(2,sy/2)
    o=out/s; return np.clip((o-o.mean())/(o.std()*4.2)+.5,0,1)
def guide(I,p,r,e):
    b=lambda x:cv2.boxFilter(x,-1,(r,r)); mI=b(I);mp=b(p);a=(b(I*p)-mI*mp)/(b(I*I)-mI*mI+e);c=mp-a*mI;return np.clip(b(a)*I+b(c),0,1)
def poly(h,w,pts,f=0):
    m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255,cv2.LINE_AA); m=m.astype(np.float32)/255
    return cv2.GaussianBlur(m,(0,0),f) if f else m
def lum(x): return x@np.array([.25,.62,.13],np.float32)
col=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)],np.float32)
class Scene: pass
def betes(im,A):
    u=(im[:,:,::-1]*255).astype(np.uint8); h,w=u.shape[:2]; out=np.zeros((h,w),np.float32)
    for a in A:
        k=max(12,int((a[2]-a[0])*.22)); x0,y0,x1,y1=max(0,a[0]-k),max(0,a[1]-k),min(w,a[2]+k),min(h,a[3]+k); q=u[y0:y1,x0:x1].copy(); f=4 if a[2]-a[0]<110 else 2; q=cv2.resize(q,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC); m=np.zeros(q.shape[:2],np.uint8)
        cv2.setRNGSeed(3); cv2.grabCut(q,m,((a[0]-x0)*f,(a[1]-y0)*f,(a[2]-a[0])*f,(a[3]-a[1])*f),np.zeros((1,65)),np.zeros((1,65)),7,cv2.GC_INIT_WITH_RECT); m=((m==1)|(m==3)).astype(np.uint8)
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,lab,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(lab,[i for i in range(1,n) if st[i,4]>.10*st[1:,4].max()]).astype(np.float32); m=cv2.resize(cv2.GaussianBlur(m,(0,0),f*.6),(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); out[y0:y1,x0:x1]=np.maximum(out[y0:y1,x0:x1],m)
    return out
def portrait():
    S=Scene(); im=cv2.imread(PAYS+'vallee-v.webp')[:,:,::-1].astype(np.float32)/255; h,w=im.shape[:2]; S.im=im;S.h=h;S.w=w; L=lum(im); S.L=L
    crete=[(0,262),(40,240),(80,228),(110,245),(150,262),(165,240),(235,200),(262,208),(275,185),(315,168),(350,185),(395,238),(430,215),(470,222),(530,218),(580,190),(592,195),(600,180),(640,100),(690,90),(720,75),(735,30),(785,12),(795,0)]
    S.crete=crete
    ciel=poly(h,w,[(0,0)]+crete); ciel=guide(im[:,:,2]*.5+L*.5,ciel,17,1e-4); S.ciel=ss(.25,.8,ciel)*(np.arange(h)[:,None]<300)
    d=np.zeros((h,w),np.float32); y=np.arange(h,dtype=np.float32)[:,None]*np.ones((1,w),np.float32)
    d[:]=np.interp(y,[560,700,850,1000,1150,1300,1600],[.42,.30,.22,.15,.08,.03,0])
    def put(p,v):
        m=poly(h,w,p); d[:]=d*(1-m)+v*m
    put([(0,0),(900,0),(900,560),(0,560)],1.)
    put([(480,480),(480,330),(560,250),(600,170),(640,95),(740,20),(795,0),(900,0),(900,620),(600,620)],.60)
    put([(0,420),(230,430),(330,470),(480,400),(560,330),(660,400),(640,560),(400,640),(300,560),(0,560)],.72)
    put([(0,290),(60,330),(110,390),(180,420),(260,470),(330,500),(420,560),(480,600),(470,650),(400,690),(0,700)],.44)
    put([(610,560),(640,440),(700,400),(735,330),(790,310),(900,270),(900,700),(760,690),(620,600)],.30)
    put([(330,720),(440,630),(520,600),(600,590),(740,680),(800,760),(780,900),(330,900)],.24)
    put([(0,540),(50,535),(90,700),(130,960),(0,960)],.12); put([(165,600),(210,690),(260,900),(180,1000),(110,900),(130,700)],.14); put([(790,650),(900,600),(900,1100),(780,1060)],.12)
    dd=cv2.GaussianBlur(d,(0,0),6); S.d=guide(L,dd,61,2e-3)*.75+dd*.25; S.y=y; S.bruit=lambda *a,**k:fbm(h,w,*a,**k)
    # rivière
    riv=poly(h,w,[(640,1100),(760,1110),(745,1150),(640,1200),(470,1240),(390,1290),(380,1330),(470,1390),(640,1420),(900,1440),(900,1600),(520,1600),(380,1500),(370,1420),(280,1380),(180,1350),(140,1290),(170,1260),(290,1230),(420,1190),(560,1170)],3)
    c=im; bleu=ss(-.02,.10,c[:,:,2]-c[:,:,0]); S.riv=cv2.GaussianBlur(riv*bleu,(0,0),2)
    A=[(94,1028,172,1090),(163,1045,264,1127),(205,993,292,1080),(288,982,428,1133),(426,1056,504,1116),(630,1020,670,1068),(680,1036,738,1088),(508,1212,630,1310),(712,1222,828,1318),(650,1236,704,1278),(652,1282,714,1330),(822,1280,882,1328),(472,536,562,622),(564,548,608,604),(766,230,840,316),(668,332,720,404),(772,454,840,508),(738,492,774,528)]
    S.bete=betes(im,A); S.lit=poly(h,w,[(480,1395),(640,1425),(900,1445),(900,1600),(590,1600),(490,1530),(400,1450)],6); S.port=True; vert=im[:,:,1]-im[:,:,2]; pre=poly(h,w,[(0,1010),(140,1020),(600,1030),(790,1050),(900,1090),(900,1200),(560,1165),(420,1185),(290,1225),(170,1255),(60,1215),(0,1180)],7); grv=poly(h,w,[(370,1290),(520,1210),(660,1190),(900,1200),(900,1440),(640,1415),(480,1385),(385,1325)],8); S.sol=np.clip(pre+grv,0,1)*(1-S.riv); S.roche=np.clip(poly(h,w,[(0,1230),(120,1300),(190,1350),(380,1430),(400,1510),(560,1600),(0,1600)],8)+poly(h,w,[(150,1175),(280,1175),(285,1260),(150,1262)],5)+poly(h,w,[(640,1410),(900,1430),(900,1600),(540,1600),(380,1480)],8)+poly(h,w,[(470,560),(620,470),(700,330),(760,300),(900,270),(900,640),(700,640),(560,820),(330,800),(380,700)],8),0,1); return S
def paysage():
    S=Scene(); im=cv2.imread(PAYS+'vallee.webp')[:,:,::-1].astype(np.float32)/255; h,w=im.shape[:2]; S.im=im;S.h=h;S.w=w; L=lum(im); S.L=L; P=lambda p:[(x*1.12,y*1.12) for x,y in p]
    crete=[(0,98),(50,118),(66,113),(80,130),(130,158),(170,186),(186,138),(202,192),(225,210),(330,152),(360,140),(420,155),(440,165),(530,110),(590,90),(650,105),(690,105),(740,140),(790,170),(855,158),(905,162),(960,170),(1040,190),(1170,135),(1230,135),(1330,85),(1400,97),(1440,58),(1480,40),(1515,0)]
    c=poly(h,w,P([(0,0)]+crete)); c=guide(im[:,:,2]*.5+L*.5,c,13,1e-4); S.ciel=ss(.3,.8,c)*(np.arange(h)[:,None]<245)
    y=np.arange(h,dtype=np.float32)[:,None]*np.ones((1,w),np.float32); S.y=y
    d=np.interp(y/1.12,[380,460,520,570,640,760],[.45,.30,.22,.16,.08,0]).astype(np.float32)
    def put(p,v):
        m=poly(h,w,P(p)); d[:]=d*(1-m)+v*m
    put([(0,0),(2000,0),(2000,400),(0,400)],1.)
    put([(670,385),(900,260),(950,200),(1040,195),(1100,230),(1260,205),(1340,190),(1300,420),(700,430)],.72)
    put([(1000,390),(1200,260),(1330,200),(1420,95),(1515,0),(2000,0),(2000,300),(1400,480),(1000,480)],.46)
    put([(0,98),(130,160),(230,220),(400,280),(560,320),(800,430),(800,470),(0,470)],.46)
    put([(280,400),(400,340),(560,400),(640,470),(1060,440),(1300,360),(1420,250),(1700,130),(2000,60),(2000,430),(1600,480),(1060,560),(280,560)],.25)
    put([(0,150),(70,115),(130,250),(185,138),(240,260),(290,600),(0,600)],.10); put([(1700,250),(1820,170),(2000,150),(2000,470),(1660,470)],.18)
    S.d=guide(L,d,61,2e-3)*.75+cv2.GaussianBlur(d,(0,0),6)*.25; S.bruit=lambda *a,**k:fbm(h,w,*a,**k)
    riv=poly(h,w,P([(640,565),(700,562),(730,580),(830,590),(800,615),(620,650),(590,670),(700,720),(900,745),(1300,775),(1540,775),(1700,805),(2000,830),(2000,857),(1050,857),(1000,800),(760,770),(700,745),(560,700),(500,690),(455,650),(560,630),(690,600)]),3)
    pierre=ss(.10,.02,np.abs(L-cv2.GaussianBlur(L,(0,0),5))); S.riv=cv2.GaussianBlur(riv*(.45+.55*pierre),(0,0),2)
    A=[(166,630,258,688),(405,730,482,786),(497,734,560,786),(570,710,704,802),(866,762,940,814),(1018,640,1092,696),(1106,626,1178,672),(1316,558,1392,618),(1428,520,1560,658),(1602,556,1692,616),(1694,532,1760,600),(1788,564,1890,638),(1126,530,1190,572),(1240,528,1272,558),(1286,536,1314,558)]
    S.bete=betes(im,[tuple(int(v*1.12) for v in a) for a in A]); S.lit=poly(h,w,P([(700,745),(900,745),(1300,778),(1540,780),(1700,808),(2000,832),(2000,857),(1050,857),(1000,800),(760,770)]),5); S.port=False; S.sol=np.clip(ss(.60,.66,S.y/S.h)*(1-ss(.80,.90,S.y/S.h)*.6),0,1)*(1-S.riv); S.roche=ss(.80,.92,S.y/S.h); return S
def melange(a,b,t): return a*(1-t[...,None])+b*t[...,None]
def nuages(S,haut,bas,seed,cx=330,cy=120,force=1.):
    n=tord(fbm(S.h,S.w,cx,cy,6,seed,.5),seed); n2=tord(fbm(S.h,S.w,cx*.5,cy*.6,6,seed+9,.52),seed+9); t=cv2.GaussianBlur(ss(.15,.85,n*.65+n2*.35),(0,0),1.6); g=np.clip(S.y/ (S.hz),0,1)
    c=col(haut)*(1-g[...,None])+col(bas)*g[...,None]; ombre=np.roll(t,-14,0)-t
    return np.clip(c*(1+force*((t-.5)*.55+ombre*1.3)[...,None]),0,1)
def desat(x,k): l=lum(x)[...,None]; return l+(x-l)*k
def lampes(x,g): return np.clip(x,0,1)**g
def tord(n,seed,k=60):
    h,w=n.shape; dx=fbm(h,w,260,260,2,seed+100)-.5; dy=fbm(h,w,260,260,2,seed+101)-.5; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); return cv2.remap(n,xx+dx*k*4,yy+dy*k*2.2,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def lambeaux(S,seed,sx=260,sy=95,a=.45,b=.95):
    return cv2.GaussianBlur(tord(fbm(S.h,S.w,sx,sy,6,seed,.5),seed),(0,0),2.5) if a is None else ss(a,b,cv2.GaussianBlur(tord(fbm(S.h,S.w,sx,sy,6,seed,.5),seed),(0,0),2.2))
def ecrit(x,nom,q=82):
    x=(np.clip(x,0,1)*255+R(1).rand(*x.shape)-.5).clip(0,255).astype(np.uint8); cv2.imwrite(nom+'.webp',x[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q]); cv2.imwrite(nom+'.png',x[:,:,::-1])
def ciel3d(S,**k):
    C=nuages3d(S.w,int(S.hz*1.35),S.hz*1.12,champ=1.15 if S.port else 1.9,**k); return np.vstack([C,np.repeat(C[-1:],S.h-C.shape[0],0)])
def haut(L,pas,f):
    """Faces tournées vers le ciel : plus claires que ce qui est juste dessous, plus sombre au-dessus."""
    b=cv2.GaussianBlur(L,(0,0),f); return b-.5*np.roll(b,-pas,0)-.5*np.roll(b,pas,0)
def pluie(S,orage=False):
    # lumière diffuse : les ombres portées s'effacent, les couleurs foncent (mouillé) sans que les contours durcissent
    L0=cv2.GaussianBlur(S.L,(0,0),26); im=np.clip(S.im*(1+(L0.mean()*.8+.2*L0-L0)*.55/np.maximum(L0,.12))[...,None],0,1); x=desat(im,.60); x=lampes(x,1.22 if orage else 1.12)*np.array([.76,.83,.86],np.float32)
    pres=ss(.34,.06,S.d); pl=np.clip(haut(S.L,9,1.6)*7,0,1)*pres; ciel=col('#aebabf' if not orage else '#7f8a94'); x=x+(pl*.13)[...,None]*ciel; det=S.L-cv2.GaussianBlur(S.L,(0,0),2.2); x+=(ss(.05,.16,det)*pres*.10)[...,None]*ciel  # reflets du ciel sur ce qui est mouillé
    r=desat(S.im,.30); gonf=lum(r)[...,None]; r=(gonf*.95+.02)*np.array([.86,.93,.93],np.float32)*(ciel*.45+.55); r=r*(1-.25*cv2.GaussianBlur(ss(.25,.05,S.L),(0,0),3)[...,None]); x=melange(x,r,S.riv)
    c=ciel3d(S,seed=4,couv=.63,clair='#c3cbcd',sombre='#46525a',fond='#98a3a6',trou='#b3bdc0') if not orage else ciel3d(S,seed=7,couv=.62,dens=1.6,bosse=1.05,clair='#aab3bb',sombre='#0e131a',fond='#717b83',trou='#8f9aa3',ech=.24,loin=4.2)
    x=melange(x,c,S.ciel); voile=col('#97a3a6' if not orage else '#6b757d'); f=(1-np.exp(-np.maximum(0,S.d-.06)*(1.55 if not orage else 1.35)))*(1-S.ciel); x=melange(x,voile[None,None],f*.94)
    # rideaux de pluie au loin, et nuages bas accrochés aux pentes
    rd=cv2.resize(S.bruit(60,900,seed=61),(S.w,S.h)); M=np.float32([[1,-.20,.10*S.h],[0,1,0]]); rd=cv2.warpAffine(rd,M,(S.w,S.h),borderMode=cv2.BORDER_REFLECT); x=melange(x,voile[None,None]*1.05,np.clip(ss(.35,.8,rd)*ss(.28,.8,S.d)*(1-S.ciel*.55)*.42,0,1))
    bande=np.exp(-((S.y-S.hz*1.05)/(S.hz*.5))**2)*.75+np.exp(-((S.y-S.hz*2.2)/(S.hz*.55))**2)*.8*ss(.12,.4,S.d); l=lambeaux(S,21)*bande*ss(.10,.5,S.d); x=melange(x,col('#b2bcbd' if not orage else '#868f96')[None,None],np.clip(l,0,.85)*(1-S.bete*.6))
    return x*(1.02 if not orage else .80)
def couvert(S):
    L0=cv2.GaussianBlur(S.L,(0,0),26); im=np.clip(S.im*(1+(L0.mean()*.8+.2*L0-L0)*.4/np.maximum(L0,.12))[...,None],0,1); x=desat(im,.74)*np.array([.90,.93,.94],np.float32); x=melange(x,ciel3d(S,seed=9,couv=.54,clair='#fbfbf8',sombre='#66747f',fond='#c3cbcd'),S.ciel); f=(1-np.exp(-np.maximum(0,S.d-.10)*.85))*(1-S.ciel); return melange(x,col('#b3bdbf')[None,None],f)
def brume(S):
    x=desat(S.im,.55)*np.array([.93,.96,.97],np.float32)+.03; h=S.y/S.hz
    voile=np.ones((S.h,S.w,1),np.float32)*col('#d3d8d6'); x=melange(x,nuages(S,'#b4bfc3','#dfe2df',8,force=.22),S.ciel)
    f=1-np.exp(-np.maximum(0,S.d-.03)*3.3); n=S.bruit(380,110,seed=5); f=np.clip(f*(.80+.45*n)*(1-S.ciel*.4),0,.965); x=melange(x,voile,f)
    b=lambeaux(S,33,420,80,.35,.85)*np.exp(-((S.y-S.hz*S.bas)/(S.hz*.55))**2)*.55; return melange(x,col('#dfe3e0')[None,None],b*(1-S.bete*.7))
def neige(S):
    L=S.L; im=S.im; froid=np.array([.80,.88,.98],np.float32); L0=cv2.GaussianBlur(L,(0,0),18)
    base=lampes(desat(im,.40),1.0)*froid*.90+.02  # ce qui dépasse de la neige : troncs, rochers, herbes, assombri et refroidi
    fin=ss(.018,.075,haut(L,7,1.3)); moyen=ss(.012,.06,haut(L,20,3.6)); grand=ss(.0,.07,haut(L,46,8)); relief=cv2.GaussianBlur(L,(0,0),5)-L0; micro=cv2.GaussianBlur(L,(0,0),1.2)-cv2.GaussianBlur(L,(0,0),6)
    sol=S.sol; roche=S.roche; n=S.bruit(120,70,seed=3)
    arbre=np.clip(fin*.80+moyen*.45,0,1)*(.70+.5*n); loin=np.clip(ss(-.03,.09,micro+relief*.7)*.75+moyen*.4,0,1)*(.6+.6*n)
    tapis=.97-.80*ss(.045,.13,-micro)*ss(.15,.6,S.bruit(46,30,seed=8))  # sol : manteau lisse, quelques herbes sombres percent
    cail=guide(L,np.clip(moyen*.75+grand*.75,0,1),9,4e-4); cail=ss(.38,.72,cail+(n-.5)*.25+micro*1.2)*.97
    w=arbre*(1-ss(.35,.65,S.d))+loin*ss(.35,.65,S.d); w=w*(1-sol)+tapis*sol; w=w*(1-roche)+cail*roche; w=np.clip(w,0,1)*(1-S.riv)*(1-S.lit)
    # ombre bleue douce dans les creux, lumière neutre sur les bosses
    o=np.clip(.80+relief*(1.15-.35*sol)+micro*(.75-.40*sol)+(cv2.GaussianBlur(S.bruit(170,46,seed=15),(0,0),4)-.5)*.16*sol,0,1); sn=np.stack([o*1.03-.075*(1-o),o*1.035-.02*(1-o),o*1.02+.075*(1-o)],2)
    x=melange(base,np.clip(sn,0,1.02),w)
    riv=lampes(desat(im,.35),1.25)*np.array([.62,.76,.84],np.float32)*.95; bord=cv2.GaussianBlur(S.riv,(0,0),7); x=melange(x,riv,np.maximum(S.riv,S.lit)); x=x*(1-.30*(ss(.2,.6,bord)*ss(1.,.6,bord))*(S.riv>.5))[...,None]
    an=desat(im,.62)*np.array([.86,.88,.92],np.float32)*.95; an=an+(np.clip(haut(L,5,1.2)*9,0,1)*.16)[...,None]; pied=cv2.GaussianBlur(np.roll(S.bete,int(6 if S.port else 5),0),(0,0),5)*(1-S.bete); x=x*(1-.34*pied)[...,None]; x=melange(x,an,S.bete)
    x=melange(x,ciel3d(S,seed=12,couv=.70,clair='#e6eaee',sombre='#8b97a3',fond='#ccd4db',trou='#e4e9ed'),S.ciel); f=(1-np.exp(-np.maximum(0,S.d-.10)*1.45))*(1-S.ciel); return melange(x,col('#ccd4da')[None,None],f)*np.array([.93,.945,.96],np.float32)
def lune(ray):
    """La vraie Lune : photo de la NASA (domaine public), posée sur une boule."""
    t=cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lune.jpg'))[:,:,::-1].astype(np.float32)/255; H,W=t.shape[:2]; n=int(ray*4)*2; y,x=np.mgrid[0:n,0:n].astype(np.float32); x=(x+.5)/n*2.2-1.1; y=(y+.5)/n*2.2-1.1; z=np.sqrt(np.clip(1-x*x-y*y,0,1)); c=cv2.remap(t,((np.arctan2(x,z)/(2*np.pi)+.5)*W),((.5+np.arcsin(np.clip(y,-1,1))/np.pi)*H),cv2.INTER_LINEAR); l=lum(c); l=np.clip((l-l[z>.2].mean())*1.25+.80,0,1.)*(.80+.20*z); m=ss(1.02,.97,np.hypot(x,y)); k=int(round(ray*2.2)); r=lambda q:cv2.resize(q,(k,k),interpolation=cv2.INTER_AREA); return r((l*m)),r(m)
def nuit(S):
    L=S.L; im=S.im; l=np.clip(L,0,1)**1.55; x=(desat(im,.22)*.35+l[...,None]*.65)*np.array([.30,.385,.50],np.float32)*.92+np.array([.010,.015,.026],np.float32)
    pl=np.clip(haut(L,9,1.6)*6,0,1)*ss(.7,.2,S.d); x+=(pl*.065*(1-S.ciel))[...,None]*np.array([.75,.88,1.],np.float32)
    g=np.clip(S.y/S.hz,0,1.15)[...,None]; c=np.array([.012,.022,.052],np.float32)*(1-g)+np.array([.105,.150,.225],np.float32)*g
    rs=R(5); f=3; st=np.zeros((int(S.hz*1.35)*f,S.w*f,3),np.float32)
    for i in range(1500 if S.port else 3200):
        a,b=rs.randint(0,st.shape[1]),rs.randint(0,st.shape[0]); m=.10+.9*rs.rand()**9; t=rs.rand(); cv2.circle(st,(a,b),2 if m>.5 else 1,[float(m*(.80+.35*t)),float(m*.93),float(m*(1.15-.35*t))],-1,cv2.LINE_AA)
    st=cv2.resize(st,(S.w,st.shape[0]//f),interpolation=cv2.INTER_AREA)*2.3; st=np.vstack([st,np.zeros((S.h-st.shape[0],S.w,3),np.float32)]); ext=ss(1.1,.35,S.y/S.hz); vl=S.bruit(150,60,seed=40)*np.exp(-((S.y-(S.hz*.10+np.arange(S.w)[None,:]*.30*S.hz/300))/(S.hz*.20))**2); c=c+(vl**1.7*.15)[...,None]*np.array([.80,.84,1.],np.float32)+st*ext[...,None]
    lx,ly=S.lune; yy,xx=np.mgrid[0:S.h,0:S.w].astype(np.float32); r=np.hypot(xx-lx,yy-ly); ray=S.hz*.082; nu=lum(ciel3d(S,seed=21,couv=.47,clair='#ffffff',sombre='#30343a',fond='#404040',trou='#000000',loin=6.))
    halo=np.exp(-(r/ray-1).clip(0)/1.0)*.34+np.exp(-r/(ray*4.5))*.20+np.exp(-r/(ray*13))*.10; proche=np.exp(-r/(ray*7)); c=c*(1-.55*nu[...,None])+(nu*(.10+.62*proche))[...,None]*np.array([.80,.87,1.],np.float32)*.85+halo[...,None]*np.array([.70,.80,1.],np.float32)
    D,M=lune(ray); k=D.shape[0]; X0,Y0=int(lx-k/2),int(ly-k/2); q=c[Y0:Y0+k,X0:X0+k]; q[:]=q*(1-M[...,None])+D[...,None]*np.array([1.,.985,.94],np.float32)*1.04
    x=melange(x,c,S.ciel); f=(1-np.exp(-np.maximum(0,S.d-.1)*1.05))*(1-S.ciel); x=melange(x,np.array([.118,.160,.225],np.float32)[None,None],f*.80); x=x+((np.exp(-r/(ray*13))*.10)*(1-S.ciel))[...,None]*np.array([.6,.75,1.],np.float32)
    l=lambeaux(S,21)*np.exp(-((S.y-S.hz*2.2)/(S.hz*.5))**2)*ss(.15,.45,S.d); x=melange(x,np.array([.20,.25,.33],np.float32)[None,None],np.clip(l*.6,0,.6)*(1-S.bete*.6))
    br=ss(.04,.20,L-cv2.GaussianBlur(L,(0,0),5))*S.riv; ch=np.exp(-((np.mgrid[0:S.h,0:S.w][1]-S.w*(.42 if S.port else .33))/(S.w*.30))**2); x+=(br*(.12+.42*ch)+S.riv*.03*ch)[...,None]*np.array([.86,.94,1.],np.float32); return x
T=dict(couvert=couvert,pluie=pluie,orage=lambda s:pluie(s,True),brume=brume,neige=neige,nuit=nuit)
if __name__=='__main__':
    seul=[a for a in sys.argv[1:] if a in T]
    for pre in [a for a in sys.argv[1:] if a not in T] or ['v','h']:
        S=portrait() if pre=='v' else paysage()
        if pre=='v': S.hz=250;S.lune=(182,92);S.bas=3.75;S.bete[:, :178]*=1-ss(.36,.46,S.L[:,:178])*(S.y[:,:178]>1000)*(S.y[:,:178]<1095)
        else: S.hz=205;S.lune=(300,62);S.bas=2.7
        av=(1-ss(.13,.27,S.d))*(1-S.ciel); av=np.clip(guide(S.L,av,25,1e-3),0,1)*ss(.02 if pre=='v' else 0,.06,S.y/S.h)
        for n,f in T.items():
            if n=='brume' and not seul: X=f(S); a=(av*255).astype(np.uint8); X=(np.clip(X,0,1)*255).astype(np.uint8); X[a<3]=cv2.blur(X,(41,41))[a<3]; cv2.imwrite(pre+'-brume-av.webp',np.dstack([X[:,:,::-1],a]),[cv2.IMWRITE_WEBP_QUALITY,62])
        for n,f in T.items():
            if not seul or n in seul: ecrit(f(S),pre+'-'+n,80 if n!='neige' else 72)
