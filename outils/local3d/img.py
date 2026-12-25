from PIL import Image
import os,glob
D='/tmp/w/app/leger/';b=a=0
def enc(f,q,taille=None,**k):
    global a,b
    b0=os.path.getsize(f);im=Image.open(f);im.load()
    if taille: im=im.resize(taille,Image.LANCZOS)
    im.save('/tmp/w/x.webp',quality=q,method=6,**k);n=os.path.getsize('/tmp/w/x.webp');b+=b0
    if n<b0: os.replace('/tmp/w/x.webp',f)
    a+=min(n,b0);return b0,n
for d,q in(('portraits',74),('figurines',74)):
    r=[enc(f,q,alpha_quality=85) for f in sorted(glob.glob(D+d+'/*.webp'))];print(d,sum(x[0] for x in r),sum(min(x) for x in r))
print(b,a)
