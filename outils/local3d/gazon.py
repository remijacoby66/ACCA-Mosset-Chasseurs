import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
rng=np.random.default_rng(5);S=1024
im=Image.new('RGB',(S,S),(92,92,92));d=ImageDraw.Draw(im)
def brin(x,y,h,w,b,c):
    P=[];n=5
    L=[];R=[]
    for i in range(n+1):
        t=i/n;px=x+b*t*t;py=y-h*t;ww=w*(1-t)**.7
        L.append((px-ww,py));R.append((px+ww,py))
    for dx in(-S,0,S):
        if x+dx<-60 or x+dx>S+60: continue
        for dy in(-S,0,S):
            if y+dy<-10 or y+dy>S+130: continue
            d.polygon([(a+dx,e+dy) for a,e in L+R[::-1]],fill=c)
            if w>2: d.line([(x+dx,y+dy),(x+b*.25+dx,y-h*.5+dy)],fill=tuple(int(v*.82) for v in c),width=1)
N=15000
for i in range(N):
    q=i/N; x,y=rng.random(2)*S; k=rng.random()
    v=int(62+q*92+rng.normal(0,16)); 
    if q>.93: v+=36
    v=max(40,min(235,v)); w=rng.uniform(1.5,3.2);h=rng.uniform(26,66)
    j=rng.normal(0,7); brin(x,y,h,w,rng.normal(0,16),(int(max(0,min(255,v+j))),v,int(max(0,min(255,v-j*1.3)))))
im=im.resize((512,512),Image.LANCZOS)
a=np.asarray(im).astype(float); a=a-a.mean((0,1))+128; Image.fromarray(np.clip(a,0,255).astype('uint8')).save(sys.argv[1],quality=78,method=6)
