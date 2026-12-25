import os,re,hashlib,shutil
R='./';J=R+'assets/js/';N=R+'assets/local3d-24/'
shutil.rmtree(N,True);shutil.copytree('/tmp/w/app/leger',N)
js=sorted(f[:-3] for f in os.listdir(N) if f.endswith('.js'));dec=sorted(os.listdir(N+'decor'))
p=J+'09-nouveautes.js';s=open(p).read()
i=s.index('V2.LOC_FICHIERS = [');j=s.index('\n',i)
s=s[:i]+"V2.LOC_FICHIERS = ["+', '.join(f"'{x}'" for x in js)+"].map(x => x + '.js').concat(["+', '.join(f"'{x}'" for x in dec)+"].map(x => 'decor/' + x), ['apercu.webp']); /* v531 : liste écrite par outils/local3d/integrer.py */"+s[j:]
h=lambda f:hashlib.md5(open(f,'rb').read()).hexdigest();M={}
for d in ['20']:
    D=R+f'assets/local3d-{d}/';L=[]
    for a,_,F in os.walk(D):
        for f in F:
            q=os.path.relpath(a+'/'+f,D)
            if re.search(r'\.(webp|bin)$',q) and os.path.exists(N+q) and h(D+q)==h(N+q): L.append(q)
    M[d]=sorted(L)
i=s.index('V2.LOC_MEMES = {');j=s.index('\n',i);s=s[:i]+"V2.LOC_MEMES = { "+', '.join(f"'assets/local3d-{k}/': ["+', '.join(f"'{x}'" for x in v)+"]" for k,v in M.items())+" };"+s[j:]
open(p,'w').write(s)
p=J+'09a-local.js';s=open(p).read();i=s.index('V2.locPrecharger = ');a=s.index("try { [",i)+6;b=s.index("].forEach",a)
first=[x for x in js if x not in('atelier','createur') and 'degonfler' not in x and 'sauvages' not in x]
s=s[:a]+"["+', '.join(f"'{x}'" for x in first)+s[b:]
s=s.replace("est un module à part, chargé seulement quand on ouvre le local.","est un module à part, chargé seulement quand on ouvre le local. Ses sources lisibles sont dans outils/local3d/src ; outils/local3d/construire.sh les regroupe.",1) if 'outils/local3d/src' not in s else s
open(p,'w').write(s);print(js,dec,M,first)
