# Matières des cartes de l'appli (cuir vert, se répète sans couture). Usage : python3 matieres.py ; copier dans images/matieres.
import numpy as np,cv2
from chat import ss,rampe,lumiere
n=420
def per(k,seed): # bruit qui se répète
    g=np.random.RandomState(seed).rand(k,k).astype(np.float32); g=np.tile(g,(3,3)); return cv2.resize(g,(3*n,3*n),interpolation=cv2.INTER_CUBIC)[n:2*n,n:2*n]
r=np.random.RandomState(4); g=np.full((n,n),255,np.uint8); P=r.randint(0,n,(1900,2)); g[P[:,1],P[:,0]]=0; g=np.tile(g,(3,3)); d,l=cv2.distanceTransformWithLabels(g,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); b=(cv2.dilate(l.astype(np.float32),np.ones((2,2)))!=l).astype(np.float32); z=-cv2.GaussianBlur(b,(0,0),1.1)*3.4+np.sqrt(np.clip(1-(d/8.)**2,0,1))*1.2; z=cv2.GaussianBlur(z,(0,0),.7); li=lumiere(z,1.9)[n:2*n,n:2*n]
t=per(3,1)*.5+per(6,2)*.3+per(13,3)*.2; c=rampe(np.clip(.1+.8*t,0,1),'#12342a','#173f31','#1d4b3a'); c=c*(.50+.62*li)[...,None]+(np.clip(li-.80,0,1)**1.5*.5)[...,None]*np.array([.7,.9,.78],np.float32)
print((c.mean((0,1))*255).round()); cv2.imwrite('m-cuir.webp',(np.clip(c,0,1)[:,:,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
