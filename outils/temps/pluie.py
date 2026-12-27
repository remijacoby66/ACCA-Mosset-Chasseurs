# Les trois couches de pluie. Usage : python3 pluie.py ; copier dans paysages/temps.
import numpy as np,cv2
from fond import ss
def pluie(n,w,h,nb,lg,ep,al,flou,seed,ang=.012):
    r=np.random.RandomState(seed); A=np.zeros((h,w),np.float32)
    for i in range(nb):
        x,y=(i+r.rand())/nb*w,r.rand()*h; k=r.rand()**2.2; L=lg[0]+(lg[1]-lg[0])*k; e=ep[0]+(ep[1]-ep[0])*k*r.rand(); a=al*(.18+.82*r.rand()**1.6); pen=r.normal()*ang
        ys=np.arange(int(L)); t=ys/L; pr=a*(ss(0,.55,t)*ss(1,.80,t)*(.75+.25*np.sin(t*np.pi*r.uniform(1,3)+r.rand()*6)))
        for yy,p in zip(ys,pr):
            xc=x+pen*yy; xs=np.arange(int(xc-3*e-2),int(xc+3*e+3)); A[int(y+yy)%h,xs%w]+=p*np.exp(-((xs-xc)/e)**2)
    if flou: A=cv2.GaussianBlur(np.tile(A,(3,3)),(0,0),flou)[h:2*h,w:2*w]
    A=np.clip(A,0,1); im=np.dstack([np.full(A.shape,c,np.float32) for c in (244,238,228)]+[A*255]); cv2.imwrite(n+'.webp',im.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,78])
pluie('pluie-1',512,800,360,(30,105),(.6,1.05),.62,0,1)
pluie('pluie-2',640,1000,120,(90,240),(.85,1.7),.85,0,2)
pluie('pluie-3',560,1000,17,(200,420),(1.6,3.4),.42,1.2,3,.02)
