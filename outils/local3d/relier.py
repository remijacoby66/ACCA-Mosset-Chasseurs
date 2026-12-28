# relie l'appli au nouveau dossier du local : relier.py <nouveau numero> <anciens numeros…> (dossier, prechargement, hors reseau, images reprises)
import os,re,sys,filecmp
n,anc=sys.argv[1],sys.argv[2:]; N=f'assets/local3d-{n}/'; J='assets/js/'; js=sorted(f[:-3] for f in os.listdir(N) if f.endswith('.js')); dec=sorted(os.listdir(N+'decor'))
def tous(o): return sorted(q for d,_,F in os.walk(N) for f in F for q in [os.path.relpath(os.path.join(d,f),N)] if re.search(r'\.(webp|bin)$',q) and os.path.exists(o+q) and filecmp.cmp(o+q,N+q,False))
p=J+'09-2-profil-jour-hors-reseau.js'; s=open(p).read()
i=s.index('V2.LOC_FICHIERS = ['); j=s.index('\n',i); s=s[:i]+"V2.LOC_FICHIERS = ["+', '.join(f"'{x}'" for x in js)+"].map(x => x + '.js').concat(["+', '.join(f"'{x}'" for x in dec)+"].map(x => 'decor/' + x), ['apercu.webp']); /* liste écrite par outils/local3d/relier.py */"+s[j:]
i=s.index('V2.LOC_MEMES = {'); j=s.index('\n',s.index("V2.LOC_MEMES['assets/local3d-29/']")) if "V2.LOC_MEMES['assets/local3d-29/']" in s else s.index('\n',i)
s=s[:i]+"V2.LOC_MEMES = { "+', '.join(f"'assets/local3d-{o}/': ["+', '.join(f"'{x}'" for x in tous(f'assets/local3d-{o}/' if os.path.isdir(f'assets/local3d-{o}') else f'/tmp/t/anciens3d/local3d-{o}/'))+"]" for o in anc)+" }; /* écrit par outils/local3d/relier.py */"+s[j:]; open(p,'w').write(s)
p=J+'09a-local.js'; s=open(p).read(); s=re.sub(r"V2\.LOC_DIR = 'assets/local3d-\d+/'",f"V2.LOC_DIR = '{N}'",s); i=s.index('V2.locPrecharger = '); a=s.index('try { [',i)+7; b=s.index('].forEach',a); s=s[:a]+', '.join(f"'{x}'" for x in js if x not in ('atelier','createur') and 'degonfler' not in x and 'sauvages' not in x)+s[b:]; s=re.sub(r"Le dossier assets/local3d-\d+",f"Le dossier assets/local3d-{n}",s); open(p,'w').write(s)
print(js,dec)
