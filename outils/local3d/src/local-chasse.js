// Local de chasse 3D — module autonome. Voir LISEZMOI.md pour le branchement.
import * as THREE from './vendor/three.module.min.js';
import { chargerMotifs, lacherMotifs } from './matiere.js';
import { construireLocal, robe, degonfler, matiere, FIXE, SALLE, PORTE, CENTRE } from './decor.js';
import { Personnages } from './personnages.js';
import { Ambiance } from './ambiance.js';
import { Atmosphere } from './atmosphere.js';
import { Cliche } from './cliche.js';
import { Lampes } from './lampes.js';
import { Soleil, ombrePersonne } from './soleil.js';
import { ENCOMBRE } from './dehors.js';
import { Sons } from './sons.js';
import { ambiant, auSoleil } from './ambiance.js';
import { Tableau, LIT } from './tableau.js';
import { chargerFormes, matiereRobe } from './robe.js';
import { Tirage } from './tirage.js';
import { Traces, RATELIER } from './traces.js';
import { chargerGravure, forger, matiereArme, cleArme, doffice } from './carabines.js';
import { cle, base, modele } from './recette.js';
import { TABLE, SIEGES, EMPRISE } from './mobilier.js';
import { Meute, Chien, chargerChiens } from './chiens.js';
import { reglerFourrure, ajusterFourrure, couperFourrure } from './fourrure.js';

const V3 = THREE.Vector3, borne = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const FEMMES = [3, 13, 19, 21, 24, 26, 31, 37], RARES = [13, 22];   // RARES : donnés d'office en dernier
const HOMMES = Array.from({ length: 40 }, (_, i) => i + 1).filter(n => !FEMMES.includes(n));
const empreinte = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** Attribue un personnage à chaque chasseur, jamais deux fois le même parmi les présents (jusqu'à 40), sauf si deux chasseurs ont choisi le même.
 *  chasseurs : [{id, present, avatar?, sexe?}]. « avatar » (1 à 40, ou le texte d'un personnage personnalisé) est le choix du chasseur et passe en premier.
 *  avant : résultat précédent, pour que personne ne change de tête quand un autre arrive.
 *  Rend un objet { id: numéro }. */
export function attribuerPersonnages(chasseurs, avant = {}) {
  const pris = new Set(), r = {}, ok = n => base(n) > 0, tri = [...chasseurs].sort((a, b) => String(a.id) < String(b.id) ? -1 : 1), la = tri.filter(h => h.present);
  const libre = h => { const A = h.sexe === 'f' ? FEMMES : HOMMES, B = h.sexe === 'f' ? HOMMES : FEMMES, d = empreinte(h.id); for (const L of [A, B]) for (const rare of [0, 1]) for (let k = 0; k < L.length; k++) { const c = L[(d + k) % L.length]; if (!pris.has(c) && (rare || !RARES.includes(c))) return c; } return A[d % A.length]; };
  const donne = (h, n) => { r[h.id] = n; pris.add(base(n)); };
  for (const h of la) { const n = cle(h.avatar); if (n) donne(h, n); }   // un choix est toujours respecté, même si un autre a le même
  for (const h of la) if (!r[h.id] && ok(avant[h.id]) && !pris.has(base(avant[h.id]))) donne(h, base(avant[h.id]));
  for (const h of la) if (!r[h.id]) donne(h, libre(h));
  for (const h of tri) if (!r[h.id]) r[h.id] = cle(h.avatar) || libre(h);   // absents : simple aperçu
  return r;
}

const CSS = `
.lc{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:"Nunito",ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.lc canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.lc-c{position:absolute;inset:0;background:radial-gradient(120% 95% at 50% 45%,rgba(20,10,0,0) 55%,rgba(20,10,0,.26));overflow:hidden;pointer-events:none}
.lc-n{position:absolute;left:0;top:0;display:flex;align-items:stretch;white-space:nowrap;border-radius:7px;overflow:hidden;font-weight:800;font-size:var(--f,13px);line-height:1.5;background:#14211b;color:#fff;box-shadow:0 0 0 1.5px rgba(255,255,255,.9),0 2px 6px rgba(20,10,0,.45);pointer-events:auto;cursor:pointer;will-change:transform;transition:opacity .25s;border:0;padding:0;font-family:inherit}
.lc-n b,.lc-n span{padding:0 .42em}.lc-n b{background:#ff7a1a;color:#1d0d00;font-weight:900}.lc-n b.tr{background:#2f9e5b;color:#fff}.lc-n b.ch{background:#ffd166;color:#2a1c00}
.lc-n i{display:grid;place-items:center;background:#22a65a;padding:0 .3em}.lc-n i svg{width:.95em;height:.95em;display:block}
.lc-n b.lc-in{background:#46554d;color:#fff}.lc-n.lc-br{font-size:calc(var(--f,13px)*1.18);border-radius:6px}.lc-p .lc-n.lc-br b{padding:0 .36em}
.lc-n.sel{box-shadow:0 0 0 2.5px #ffd166,0 3px 10px rgba(20,10,0,.5);z-index:3}.lc-n.moi{background:#fff;color:#14211b}
.lc-t{position:absolute;left:0;top:0;height:1.5px;background:rgba(255,255,255,.85);transform-origin:0 50%;pointer-events:none}
.lc-z{position:absolute;left:0;top:0;pointer-events:auto;cursor:pointer;border:0;font:800 var(--fz,12px)/1 inherit;font-family:inherit;font-weight:800;font-size:var(--fz,12px);line-height:1;color:#3a2208;background:#ffe3a3;padding:.4em .6em;border-radius:99px;box-shadow:0 0 0 1.5px #fff,0 0 14px 3px rgba(255,205,110,.75);will-change:transform}
.lc-p .lc-n{flex-direction:column;line-height:1.3;border-radius:5px;text-align:center}.lc-p .lc-h{display:flex;justify-content:center;background:#46554d}.lc-p .lc-h b{flex:1 0 auto}.lc-h{display:flex}.lc-p .lc-n span{padding:0 .36em .06em}
.lc-z.lc-gd{background:#d9560b;color:#fff}
.lc-n:focus-visible,.lc-z:focus-visible{outline:3px solid #2b6cff;outline-offset:2px}
.lc-son{position:absolute;left:8px;bottom:26px;width:44px;height:44px;padding:9px;border:0;border-radius:50%;background:rgba(36,24,13,.62);color:#fff;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}.lc-son svg{display:block;width:26px;height:26px}.lc-son[aria-pressed=true]{background:#1f8f50}.lc-son:focus-visible{outline:3px solid #2b6cff;outline-offset:2px}
.lc-n b.lc-nu{background:#e9bf82;color:#3b1a08;box-shadow:inset 0 0 0 1.5px #8a5526}
.lc-nuit{position:absolute;left:-50%;top:-50%;width:200%;height:200%;pointer-events:none;will-change:transform,opacity;background:radial-gradient(circle closest-side at 50% 50%,rgba(30,12,2,0) 0 24%,rgba(26,11,3,.42) 46%,rgba(18,8,3,.72) 78%)}
.lc-ti{position:absolute;left:50%;top:30px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:calc(100% - 28px);min-height:48px;padding:9px 22px;border-radius:12px;border:2px solid #3f200d;background:repeating-linear-gradient(178deg,rgba(60,28,8,0) 0 6px,rgba(60,28,8,.20) 6px 7px,rgba(60,28,8,0) 7px 13px),linear-gradient(#a7693a,#7f4a24);color:#fff3d6;text-shadow:0 1.5px 0 rgba(50,20,4,.75);font-weight:900;font-size:18px;line-height:1.15;box-shadow:inset 0 2px 0 rgba(255,220,165,.45),inset 0 -3px 0 rgba(50,22,6,.35),0 8px 22px rgba(20,10,0,.5);pointer-events:none;animation:lcti .42s cubic-bezier(.2,1.5,.4,1);transform-origin:50% -30px}
.lc-ti::before,.lc-ti::after{content:"";position:absolute;bottom:100%;width:4px;height:46px;border-radius:2px;background:repeating-linear-gradient(24deg,#e9cc93 0 3px,#a87d45 3px 5px)}.lc-ti::before{left:24px}.lc-ti::after{right:24px}
.lc-ti span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 0}.lc-ti small{display:block;font-size:14px;font-weight:800;color:#ffdc9a}.lc-ti canvas{position:static;width:78px;height:78px;margin:-14px 0 -14px -12px;flex:none;filter:drop-shadow(0 4px 5px rgba(20,8,0,.5));animation:lcje .5s cubic-bezier(.3,1.3,.5,1)}.lc-ti.num{font-size:21px;padding:14px 22px;text-align:left}
.lc-ti.moi{background:repeating-linear-gradient(178deg,rgba(120,70,0,0) 0 6px,rgba(120,70,0,.13) 6px 7px,rgba(120,70,0,0) 7px 13px),linear-gradient(#ffdc85,#f0b23c);border-color:#7a4a08;color:#2a1500;text-shadow:0 1px 0 rgba(255,245,210,.8);font-size:22px}.lc-ti.moi small{color:#6b3a00;font-size:16px}.lc-ti.moi canvas{width:104px;height:104px;margin:-20px 0 -20px -14px}
@keyframes lcti{from{transform:translateX(-50%) translateY(-70px) rotate(-5deg);opacity:0}}@keyframes lcje{from{transform:rotateY(540deg) scale(.3)}}
.lc-pq{width:max-content;max-width:min(86%,340px);box-sizing:border-box;font-size:19px;text-align:center;padding:10px 18px}.lc-pq span{white-space:normal}.lc-pq small{font-size:13.5px;font-weight:700;margin-top:3px;line-height:1.3}.lc-be .lc-z,.lc-sv .lc-z{visibility:hidden}
.lc-tp{position:absolute;right:10px;bottom:26px;min-height:44px;padding:0 18px;border:0;border-radius:99px;background:rgba(36,24,13,.72);color:#fff;font:800 14px/1 inherit;font-family:inherit;pointer-events:auto;cursor:pointer}.lc-tp:focus-visible{outline:3px solid #2b6cff;outline-offset:2px}
.lc-a{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-weight:800;font-size:16px;text-shadow:0 1px 6px rgba(20,30,10,.8);background:#7ea2c6 center/cover;transition:opacity .5s;pointer-events:none}`;
const COCHE = '<i title="A signé"><svg viewBox="0 0 16 16" aria-label="A signé"><path d="M2.5 8.5 6.3 12.3 13.5 4" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i>';

/** creerLocal(conteneur, options) → Promise<Local> */
export async function creerLocal(conteneur, options = {}) { const g = reprendreGarde(conteneur, options); if (g) return g; const l = new Local(conteneur, options); await l._init(); return l; }

/* Réouverture immédiate : à la fermeture, le local reste prêt une minute et demie, sans rien dessiner. Il est vraiment rangé après ce délai, quand l'appli passe en arrière-plan, ou quand un autre écran 3D s'ouvre. */
const GARDE = 90000; let garde = null;
const rangerGarde = () => { const g = garde; garde = null; if (!g) return; clearTimeout(g.t); g.l._fermer(); };
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (document.hidden) rangerGarde(); }); addEventListener('lc-ranger', rangerGarde); addEventListener('pagehide', rangerGarde); }
const MEMES = ['base', 'disposition', 'animer', 'enseigne', 'noms', 'qualite', 'saison', 'boutonSon', 'basLibre'];
function reprendreGarde(el, o) {
  if (!garde) return null; const l = garde.l, n = { ...DEFAUT(), ...o }; if (l.r.getContext().isContextLost() || MEMES.some(k => l.o[k] !== n[k]) || n.chasseurs.filter(h => h.present && !l.h.has(String(h.id))).length > 3) { rangerGarde(); return null; }
  clearTimeout(garde.t); garde = null; l._reprendre(el, n); return l;
}
const DEFAUT = () => ({ base: new URL('./', import.meta.url).href, chasseurs: [], moi: null, basLibre: 0, disposition: 'rond', animer: true, enseigne: '', ambiance: 'auto', noms: 'auto', qualite: 'auto', rond: false, postes: null, saison: 'auto', retour: null, boutonSon: true, entree: false, tirage: null, sauvages: false, onChasseur() {}, onZone() {}, onVide() {}, onPioche() {}, onTirageFin() {} });

const POELE = [3.75, 2.9], COINFEU = [[3.30, 1.10, .42], [2.70, .93, .27], [3.44, 1.86, .27]];   // coin du feu : tonneau et ses deux tabourets
class Local {
  constructor(el, o) {
    rangerGarde(); this.o = { ...DEFAUT(), ...o };
    this.el = Object.assign(document.createElement('div'), { className: 'lc' }); el.append(this.el); this.h = new Map(); this.soir = false; this.t = 0; this.sel = null; this.actif = true; this.pose = { az: -.42, inc: .62, zoom: 1, x: 0, z: 0 }; this.vise = { ...this.pose }; this.libre = 0; this.fait = 0; this.conv = [];
    // réglage de départ selon le téléphone ; il s'allège encore tout seul si l'image n'est pas fluide
    const tel = matchMedia('(pointer:coarse)').matches, n = navigator, modeste = n.deviceMemory ? n.deviceMemory <= 4 || (n.hardwareConcurrency || 8) <= 4 : (n.hardwareConcurrency || 8) < 4; /* un iPhone ne dit pas sa mémoire et n'annonce que 4 cœurs : on lui donne le beau décor, il s'allège seul au besoin */ this.niveau = { haute: 0, moyenne: 1, legere: 2 }[this.o.qualite] ?? (tel ? modeste ? 2 : 1 : 0); this.auto = this.o.qualite === 'auto'; this.pasMin = 0;
  }

  async _init() {
    const el = this.el; if (!document.getElementById('lc-css')) { const s = document.createElement('style'); s.id = 'lc-css'; s.textContent = CSS; document.head.append(s); }
    this.attente = Object.assign(document.createElement('div'), { className: 'lc-a', textContent: 'On ouvre le local…' }); this.attente.style.backgroundImage = `url("${this.o.base}apercu.webp")`;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NoToneMapping; r.info.autoReset = true; r.debug.checkShaderErrors = false; /* sans cette vérification, le téléphone prépare les matières en parallèle */
    this.dprMax = Math.min(window.devicePixelRatio || 1, [2, 2, 1.5][this.niveau]); this.dpr = this.dprMax; /* un peu moins de points quand la vue bouge, toute la netteté dès qu'elle s'arrête */ this.dprB = Math.min(this.dpr, this.niveau > 1 ? 1.25 : this.niveau ? 1.5 : 2); r.setPixelRatio(this.dpr); r.domElement.setAttribute('aria-hidden', 'true');
    this.couche = Object.assign(document.createElement('div'), { className: 'lc-c' }); el.append(r.domElement, this.couche, this.attente);
    const s = this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, 2, 240);
    ambiant.avecOmbres = this.niveau < 2; this.amb = new Ambiance(s); this.amb.regler(this.o.ambiance, true); this.air = new Atmosphere(s, this.niveau);
    this.P = new Personnages(this.o.base, r); this.P.niveau = this.niveau; this.P.tete = 1.22; this.P.leve = .17; this.P.fin = this.niveau ? .7 : 1.15; this.cl = new Cliche(r, s, this.niveau > 1 ? 2 : 4, this.niveau < 2); r.domElement.addEventListener('webglcontextrestored', () => { this.cl._jeter(); this.cl.repos = 3; this.soleil?.perimer(); });   /* retour d'arrière-plan : le téléphone a pu tout effacer */ { const L = this.o.chasseurs, p = attribuerPersonnages(L); this._finesse(L); for (const h of L) if (h.present) this.P.preparer(p[h.id]); } const [d] = await Promise.all([construireLocal(this.o.base, String(this.o.enseigne || '').trim(), this.o.saison, this.niveau), chargerMotifs(this.o.base), chargerGravure()]); this.d = d; s.add(d.scene);
    reglerFourrure(this.niveau); d.alleger(this.niveau); d.change = () => { if (this.mort) return; this.cl.perimer(); this.soleil?.perimer(); this.vif = performance.now() + 800; }; this.lampes = new Lampes(s, d.carte); d.dehors.saison(this.o.saison); if (this.niveau < 2) { this.soleil = new Soleil(r, s, FIXE, ambiant.ombre, this.niveau ? 1536 : 2048); this.amb.ombres = true; this.amb.poser(); }
    // ombres et anneaux au sol
    this.ombres = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: d.tOmb, transparent: true, depthWrite: false, opacity: .75 }), 64); this.ombres.renderOrder = 2; this.ombres.frustumCulled = false; this.ombres.count = 0; s.add(this.ombres); { const o = ombrePersonne(); this.capO = o.cap; this.longues = new THREE.InstancedMesh(o.G, new THREE.MeshBasicMaterial({ map: o.t, transparent: true, depthWrite: false, opacity: .5 }), 64); this.longues.renderOrder = 2; this.longues.frustumCulled = false; this.longues.count = 0; s.add(this.longues); }
    const an = c => { const m = new THREE.Mesh(new THREE.RingGeometry(.34, .43, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false })); m.renderOrder = 3; m.visible = false; s.add(m); return m; };
    this.son = new Sons(this.couche, this.o.boutonSon); this.anneau = an('#ffd166'); this.anneauMoi = an('#ffffff');
    this.halosCh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: d.tLueur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }), 64); this.halosCh.renderOrder = 2; this.halosCh.frustumCulled = false; this.halosCh.count = 0; s.add(this.halosCh);
    this.traces = new Traces(s, FIXE, matiere, d.peinte); this.tableau = new Tableau(s, { couche: FIXE, peinte: d.peinte, formes: async () => Object.fromEntries((await chargerFormes(u => degonfler(this.o.base + u), 'decor/tableau.bin')).map(t => [t.n, t.g])), image: robe(this.o.base, this.niveau), ombre: d.tOmb }); this.tir = new Tirage(this); this.mArme = matiereArme(); this.gArmes = new Map();
    this.zones = Object.entries(d.zones).map(([id, z]) => {
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: d.tLueur, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false })); h.position.copy(z.p); h.scale.set(z.halo[0], z.halo[1], 1); h.renderOrder = 1; s.add(h);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lc-z'; b.textContent = z.n; b.onclick = e => { e.stopPropagation(); this._zone(id); }; this.couche.append(b);
      const boite = new THREE.Box3().setFromCenterAndSize(z.p, new V3(...z.t)); if (z.cache) { b.hidden = true; h.visible = false; } return { id, z, h, b, boite, appui: 0, w: 0, cache: !!z.cache };
    });
    if (this.o.postes) this.majPostes(this.o.postes); if (this.o.retour) this.retour(this.o.retour); this._gestes(); this.ro = new ResizeObserver(() => { if (this.el.clientWidth === this.w && this.el.clientHeight === this.hh) return; this._taille(); if (this.raf) this._dessin(); }); this.ro.observe(el); this._taille();
    this.vu = true; this.io = new IntersectionObserver(e => { this.vu = e[e.length - 1].isIntersecting; }); this.io.observe(el); if (this.o.tirage) this.tirage(this.o.tirage, false);
    this.cam.layers.enable(1); this._changerChasseurs(this.o.chasseurs, true); { let fin; await Promise.race([r.compileAsync(s, this.cam).catch(() => {}), new Promise(ok => { fin = setTimeout(ok, 5000); })]); clearTimeout(fin); if (this.mort) return; await Promise.race([r.compileAsync(s, this.cam).catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]); if (this.mort) return; }   /* deux fois : les personnages sont arrivés entre-temps */   // les personnages arrivent dès qu'ils sont prêts, sans faire attendre l'ouverture
    document.addEventListener('visibilitychange', this.cache = () => this.son.pause(document.hidden || !this.actif));
    this.der = performance.now(); this._boucle = n => { this.raf = requestAnimationFrame(this._boucle); this._image(n); }; this.raf = requestAnimationFrame(this._boucle);
    this.aEntrer = !!(this.o.entree && this.o.animer); this._entrer();
    this.chiens = this._chiens(); this.chiens.then(() => this._petits()); this.attente.style.opacity = 0; setTimeout(() => this.attente.remove(), 600);
  }

  /* ================= ce que l'application appelle ================= */
  /** Remplace toute la liste. chasseurs : [{id, nom, present, poste, role, signe, avatar, sexe}] */
  majChasseurs(liste) { this.o.chasseurs = liste; this._changerChasseurs(liste, false); return this.pret; }
  /** Modifie un seul chasseur : majChasseur('h12', {present:true}) */
  majChasseur(id, ch) { this.o.chasseurs = this.o.chasseurs.map(h => String(h.id) === String(id) ? { ...h, ...ch } : h); this._changerChasseurs(this.o.chasseurs, false); return this.pret; }
  /** 'auto' (d'après l'heure), 'jour', 'matin', 'soir', et le temps : 'brume', 'pluie', 'neige'. Exemple : 'soir pluie' */
  ambiance(a) { this.o.ambiance = a; this.amb.regler(a); this.vif = performance.now() + 2500; }
  /** 'auto' : poste seul quand on est nombreux sur un petit écran ; 'complets' ; 'postes' */
  noms(n) { this.o.noms = n; this._mesurer(true); }
  /** [{espece:'Sanglier', nombre:2}] sur le tableau du mur */
  majPrelevements(l) { const c = JSON.stringify(l); if (c === this.prel) return; this.prel = c; this.prelev = l; this.d.prelevements(l, this.o.retour); this.cl.perimer(); this.tableau.maj(l).then(o => { if (!o || this.mort) return; const z = this.zones.find(z => z.id === 'tableau'), av = z.cache; z.cache = !this.tableau.n; z.b.hidden = z.cache; z.w = 0; this._titres(); this.cl.perimer(); this.vif = performance.now() + 1200; if (av !== z.cache) this._cadrer(); this._sauvage(); }); }
  /** Le retour de battue : {texte: '14 chasseurs, 9 h à 12 h 30'} pour réunir tout le monde près du poêle et écrire le bilan au tableau ; null pour reprendre la vie normale. */
  retour(o) {
    this.o.retour = o || null; const c = JSON.stringify(this.o.retour); if (c === this.bil) return; this.bil = c; this.d.prelevements(this.prelev, this.o.retour); ambiant.uFeu.value = o ? 1 : 0; this.cl.perimer(); this.vif = performance.now() + 2500; const av = this.soir; this.soir = !!o; this._titres(); if (av === this.soir) return; this._cadrer();
    if (o) for (const h of this.h.values()) if (h.p && !h.sort && h.cafe == null && Math.random() < .6) { h.cafe = 30 + Math.random() * 90; h.p.prendreTasse(true); } if (!this.rd) this._places(false);
  }
  /** Les bruits du local (feu, pluie, oiseaux). Coupés au départ ; à appeler depuis un toucher. */
  sons(oui) { this.son.regler(oui); }
  /** Les postes de la zone du jour, sur la carte au mur : {liste: [{id, lat, lng, pris}], contour: [[lat, lng]], couleur}. Une ampoule par poste, allumée si « pris ». */
  majPostes(o) { this.o.postes = o; const c = JSON.stringify(o || null); if (c === this.postes) return; this.postes = c; if (this.lampes.maj(o?.liste, o?.contour, o?.couleur)) this.cl.perimer(); this.vif = performance.now() + 1500; if (this.lampes.pris > (this.allumes ?? 99)) this.son.jouer('lampe'); this.allumes = this.lampes.pris; this._titres(); }
  /** 'auto' (d'après la date), 'ouverture', 'automne', 'noel', 'hiver', 'printemps', 'ete' ou 'aucune' */
  saison(n) { this.o.saison = n; if (this.d.dehors.saison(n)) { this.cl.perimer(); this.soleil?.perimer(); this._places(false); } this.vif = performance.now() + 800; }
  /** Le rond du chef : vrai pendant les consignes. Le chef se met devant la carte, ceux qui ont signé se rassemblent vers lui, les autres attendent près du registre. */
  rond(oui) { this.o.rond = !!oui; this._rond(false); }
  /** Rapproche la caméra d'un chasseur et l'entoure. null pour revenir à la vue d'ensemble. */
  choisir(id) { const h = id == null ? null : this.h.get(String(id)), av = this.sel; this.sel = h || null; if (this.reduit) for (const x of [av, h]) if (x && this.h.has(x.id)) this._texte(x); this.libre = 0; for (const x of this.h.values()) x.et.classList.toggle('sel', x === h); if (!h) this.vise = { ...this.pose0 }; else h.p?.jouer('salut', 1.9); for (const x of this.h.values()) if (x.p) x === h ? this.P.affiner(x.p) : x.p.simplifier(); }
  /** Part de l'écran laissée libre en bas (0 à 0,7) pour un formulaire */
  libererBas(b) { this.o.basLibre = b; this._taille(); }
  /** Le chasseur connecté : son nom passe en blanc et un anneau l'entoure. null en vue chef. */
  moi(id) { this.o.moi = id; for (const h of this.h.values()) this._texte(h); }
  /** Un prélèvement vient d'être déclaré : le tireur lève les bras, ses voisins applaudissent du regard. */
  bravo(id) { const h = this.h.get(String(id)); if (!h || !h.p || h.sort || h.frais) return false; h.p.jouer('saut', 1.4); this.vif = performance.now() + 2500; for (const o of [...this.h.values()].filter(o => o !== h && o.p && !o.p.geste && !o.chemin.length && !o.frais && Math.hypot(o.x - h.x, o.z - h.z) < 2.2).slice(0, 5)) o.p.jouer('oui', 1.3); return true; }
  /** Le tirage au sort des parts : {dispo: true} pose le sac sur la table ; {dispo, cle, liste: [{id, nom, n}]} montre les numéros déjà tirés. « anime » joue la scène où chacun vient piocher. null range tout. */
  tirage(o, anime) { this.o.tirage = o; this.tir.regler(o, anime); }
  /** Rejoue la scène du tirage avec les mêmes numéros ; faux si elle ne peut pas être jouée. */
  revoirTirage() { return this.tir.revoir(); }
  get tirageEnCours() { return this.tir.en; }
  /** Vrai : quand personne n'est là, les animaux sauvages prennent la place. Ils filent dès que quelqu'un arrive. 'seuls' : sans les étiquettes Carte, Signatures… */
  sauvages(oui) { this.o.sauvages = oui || false; this._sauvage(); }
  /** Met en valeur l'endroit de l'étape suivante : 'carte', 'bureau', 'registre', 'prelevements' ou null */
  guider(id) { this.guide = id || null; for (const z of this.zones) z.b.classList.toggle('lc-gd', z.id === this.guide); this.vif = performance.now() + 800; }
  personnageDe(id) { return this.perso[id]; }
  /** Image tête et épaules pour la carte : numéro (1 à 40) → adresse « data: » */
  portrait(avatar) { return this.P.portrait(avatar); }
  pause() { this.actif = false; this.son.pause(true); } reprendre() { this.actif = true; this.son.pause(false); this.der = performance.now(); }
  /** Quitte l'écran. Le local reste prêt un moment, pour revenir aussitôt. */
  fermer() {
    if (this.mort) return; if (this.niveau > 2 || document.hidden || this.tir.en || this.bande || this.venue || !this.raf || this.r.getContext().isContextLost()) return this._fermer(); rangerGarde();
    cancelAnimationFrame(this.raf); this.raf = 0; this.choisir(null); this.pause(); this.doigts?.clear(); this.el.remove(); garde = { l: this, t: setTimeout(rangerGarde, GARDE) };
  }
  _reprendre(el, n) {
    const { chasseurs, ambiance, postes, retour, rond, sauvages, tirage, moi } = n; this.o = { ...n, ambiance: this.o.ambiance, postes: this.o.postes, retour: this.o.retour, rond: this.o.rond, sauvages: this.o.sauvages, tirage: this.o.tirage, chasseurs }; el.append(this.el); this.libre = 0; this.guider(null); if (ambiance !== this.o.ambiance) { this.o.ambiance = ambiance; this.amb.regler(ambiance, true); } if (postes) this.majPostes(postes); this.retour(retour); this.o.moi = moi; this._changerChasseurs(chasseurs, false); for (const h of this.h.values()) this._texte(h); if (!!rond !== !!this.o.rond) this.rond(rond); this.sauvages(sauvages); this.tirage(tirage, false);
    this._taille(); this.pose = { ...this.pose0 }; this.vise = { ...this.pose0 }; this.elan = {}; this.cl.perimer(); this.vu = true; this.reprendre(); this.vif = performance.now() + 600; this._dessin(); this.raf = requestAnimationFrame(this._boucle);
  }
  /** Une image tout de suite, sans attendre : après un changement de taille, l'écran ne clignote pas. */
  _dessin() { if (this.mort || !this.raf && !this.fait) return; this.der = performance.now() - 40; this._image(performance.now()); }
  _fermer() { if (this.mort) return; cancelAnimationFrame(this.raf); this.son.fermer(); document.removeEventListener('visibilitychange', this.cache); ambiant.uFeu.value = 0; this.amb.liberer(); this.cl.liberer(); this.soleil?.liberer(); this.ro.disconnect(); this.io.disconnect(); this.mort = true; this.s.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } }); this.meute?.liberer(); this.bande?.liberer(); clearTimeout(this.plq); this.tableau.liberer(); this.tir.liberer(); this.gArmes.forEach(g => g?.dispose()); this.P.vider(); lacherMotifs(); this.r.dispose(); this.r.forceContextLoss(); this.el.remove(); }

  /* ================= présences ================= */
  _finesse(liste) { const nb = liste.filter(h => h.present).length; this.P.finesse = [[.60, .46, .38], [.42, .32, .27], [.34, .265, .225]][Math.min(2, this.niveau)][nb > 26 ? 2 : nb > 14 ? 1 : 0]; }
  _changerChasseurs(liste, debut) {
    this.perso = attribuerPersonnages(liste, this.perso); const vus = new Set(), at = []; let k = 0; this._finesse(liste);
    for (const d of liste) {
      const id = String(d.id); if (!d.present) continue; vus.add(id); let h = this.h.get(id); const n = this.perso[d.id];
      if (h && h.sort) { h.sort = false; h.vient = true; }
      if (!h) { h = { id, x: 0, z: 0, cap: 0, v: 0, chemin: [], et: this._etiquette(id), dx: 0, dy: 0, px: 0, py: 0, attend: debut ? 0 : k * .75, w: 60, hh: 18, occ: null, frais: true }; this.h.set(id, h); k++; }
      const maj = JSON.stringify([d.nom, d.poste, d.role, d.signe]); if (h.maj !== maj) { if (h.maj && h.p) { const o = JSON.parse(h.maj); if ((d.poste && d.poste !== o[1]) || (d.role && d.role !== o[2])) h.p.jouer('saut', 1.1); else if (d.signe && !o[3]) { h.p.jouer('oui', 1.2); this.son.jouer('signe'); } } h.maj = maj; h.d = d; this._texte(h); } h.d = d;
      if (h.n !== n) { h.n = n; const f = h; at.push(this.P.creer(n).then(p => { if (this.mort || f.n !== n) return; if (f.p) { this.s.remove(f.p.groupe); f.p.liberer(); p.jouer('saut', 1); } f.p = p; p.h0 = p.hauteur; this._grandir(p); this.s.add(p.groupe); p.groupe.visible = !f.frais; })); }
    }
    for (const [id, h] of this.h) if (!vus.has(id) && !h.sort) { h.sort = true; h.occ = null; h.p?.prendreTasse(false); h.prend = this._arme(h) && !!h.p && !h.porte && !h.frais; h.chemin = this._route(h, [...(h.prend ? [[RATELIER.x - .25, RATELIER.z + .62]] : []), [PORTE.x, -SALLE.P / 2 + .5], [PORTE.x, -SALLE.P / 2 - 1.2]]); h.et.style.opacity = 0; if (this.sel === h) this.choisir(null); }
    { const n = liste.filter(h => h.signe).length; if (n !== this.nsig) { this.nsig = n; this.d.registre(n); this.cl.perimer(); } } if (!this._rond(debut)) this._places(debut); this._titres(); this._nbChiens(); this._tracer(); this._sauvage(); this.pret = Promise.all(at);
  }

  /* ================= pas de chasse : les animaux sont chez eux ================= */
  get _desert() { return !!this.o.sauvages && this.o.animer && !this.tableau?.n && ![...this.h.values()].some(h => !h.sort); }
  /** Fait venir les animaux, ou les fait partir. Leur fichier n'est demandé que ce jour-là. */
  async _sauvage() {
    const v = this._desert; if (!v) { this.suivi = null; this.couche.classList.remove('lc-sv'); if (this.bande && !this.bande.part) { this.film = null; if (!this.libre) this.vise = { ...this.pose0 }; const b = this.bande; this.vif = performance.now() + 5000; this._plaque(null); b.partir().then(() => { if (this.bande !== b) return; this.bande = null; b.liberer(); if (!this.mort) { this._nbChiens(); this._sauvage(); } }); } return; }
    if (this.bande) { const s = this.o.sauvages === 'seuls'; this.couche.classList.toggle('lc-sv', s && !this.bande.part); if (!s && this.film?.e) { this.film.e = null; if (!this.suivi && !this.libre) this.vise = { ...this.pose0 }; } } if (this.bande || this.venue) return; this.venue = true;
    try { const S = await import('./sauvages.js'), M = await S.chargerBetes(u => degonfler(this.o.base + u), robe(this.o.base, this.niveau)); if (this.mort || !this._desert) return; const j = (new Date().getMonth() + 1) * 100 + new Date().getDate(), b = new S.Sauvages(this.s, M, { nuit: () => this.amb.ici.lampes > .6, niveau: this.niveau, bois: j > 401 && j < 1101, jouer: n => this.son.jouer(n) }); this.bande = b; this.couche.classList.toggle('lc-sv', this.o.sauvages === 'seuls'); this._nbChiens(); this.vif = performance.now() + 1200; } catch (e) { console.warn('animaux', e); } finally { this.venue = false; }
  }
  _beteVise(x, y) { let b = null, bd = 1; const q = new V3(); for (const e of this.bande?.L || []) { const h = e.oiseau ? .3 * e.b.k : e.b.H * e.b.k, [a, c] = this._ecran(q.set(e.x, e.y + h * .6, e.z)), [, c2] = this._ecran(q.set(e.x, e.y + h * 1.6, e.z)), R = Math.max(24, (c - c2) * 1.5), d = Math.hypot(a - x, c - y) / R; if (d < bd) { bd = d; b = e; } } return b; }
  /** La caméra va d'un animal à l'autre, sans jamais se presser. Entre deux, elle reste immobile : le décor n'est pas redessiné et le téléphone se repose. */
  _filmer(dt) {
    const F = this.film || (this.film = { t: 4.5, e: null }), B = this.bande, h = e => (e.oiseau ? .30 : e.b.H) * e.b.k; let e = this.suivi; if (B.part) e = null; else if (!e && this.o.sauvages === 'seuls') {
      if ((F.t -= dt) < 0 || F.e && (F.e.fuit || !B.L.includes(F.e) || F.e.oiseau && F.e.b.vol)) { if (F.e || !B.L.length) { F.e = null; F.t = 6 + Math.random() * 4; } else { const L = B.L.filter(a => a !== F.av && a.esp !== F.av?.esp && !a.b.vol && !a.fuit && a.z > -4 && a.z < 7.6 && a.x > -5.5 && a.x < 4.6 && a.y < 1.2), P = L.flatMap(a => Array({ laie: 4, renard: 4, marcassin: 1, chevreuil: 5, blaireau: 3, ecureuil: 3 }[a.esp] || 1).fill(a)); F.e = F.av = P[Math.floor(Math.random() * P.length)] || null; F.t = 9 + Math.random() * 5; F.p = null; } } e = F.e; }
    if (!e) { if (this.suivi === null && F.p) { F.p = null; this.vise = { ...this.pose0 }; } return; }
    const k = h(e), z = borne((this.suivi ? 2.6 : 2.1) / (k + .35), 1.9, this.suivi ? 5.2 : 4.2) * (this.w < 560 ? 1 : .9), m = this.suivi ? .22 : .55; if (!F.p || F.q !== e || Math.hypot(e.x - F.p[0], e.z - F.p[2]) > m || Math.abs(e.y - F.p[1]) > .3) { const a = F.q === e && F.p ? .35 : 0; F.p = [e.x - Math.cos(e.cap) * e.v * a * 2, e.y, e.z + Math.sin(e.cap) * e.v * a * 2]; F.q = e; }
    /* le sapin et les sacs, à gauche, cachent : on passe de l'autre côté et un peu plus haut */ const g = F.p[0] < -1.3 && F.p[2] < 3.6 && F.p[2] > -4; this.vise = { az: g ? .24 : borne(this.pose0.az, -.5, .1), inc: e.x < -4.8 ? 1.05 : e.z < -4.2 ? borne(Math.atan2(2.6, -4.1 - e.z) + .10, .75, 1.25) : g ? .60 : .46, zoom: z, x: borne(F.p[0], -5.5, 5), y: F.p[1] + k * .7, z: borne(F.p[2], -8, 8) };
  }
  _suivre(e) { if (this.suivi === e) { this.bande.effrayer(e); this._plaque(null); clearTimeout(this.plq); this.plq = setTimeout(() => { if (this.suivi === e) this._lacher(); }, 2600); return; } this.suivi = e; this.libre = 0; this.bande.remarquer(e); this._plaque(this.bande.dire(e)); }
  _lacher() { this.suivi = null; if (this.film) { this.film.e = null; this.film.t = 7; this.film.p = null; } this._plaque(null); this.libre = 0; this.vise = { ...this.pose0 }; }
  /** Petite pancarte de bois en haut : le nom de l'animal et une phrase */
  _plaque(d) { this.pq?.remove(); this.pq = null; this.couche.classList.toggle('lc-be', !!d); if (!d) return; const e = this.pq = document.createElement('div'); e.className = 'lc-ti lc-pq'; e.setAttribute('role', 'status'); const s = document.createElement('div'), p = document.createElement('small'); s.textContent = d[0]; p.textContent = d[1]; s.append(p); e.append(s); this.couche.append(e); }

  /** Les traqueurs et les conducteurs de chiens n'ont pas d'arme au râtelier. */
  _arme(h) { return h.d?.role !== 'traqueur' && h.d?.role !== 'chiens'; }
  _porter(h, oui) { h.porte = !!oui; if (!h.p) return; if (oui) { const a = this._saCarabine(h), k = cleArme(a); let g = this.gArmes.get(k); if (!g) this.gArmes.set(k, g = forger(a, .45)); h.p.porterArme(g, this.mArme); } else h.p.porterArme(null); }
  /** Celle qu'il a choisie avec son personnage, sinon une donnée d'office, toujours la même. */
  _saCarabine(h) { return (cle(h.d?.avatar) && modele(cle(h.d.avatar)).arme) || doffice(empreinte(h.id)); }
  _tracer() { const a = this.encoches || (this.encoches = Array(RATELIER.n).fill(null)); let n = 0; for (let i = 0; i < a.length; i++) { const h = a[i]; if (h && (this.h.get(h.id) !== h || h.porte || h.frais || h.sort && !h.prend || !this._arme(h))) a[i] = null; } for (const h of this.h.values()) if (!h.frais && (!h.sort || h.prend)) { n++; if (this._arme(h) && !h.porte && !a.includes(h)) { const i = a.indexOf(null); if (i >= 0) a[i] = h; } } this.entres = Math.max(this.entres || 0, n); if (this.traces.maj(a.map(h => h && this._saCarabine(h)), this.entres, this.amb.ici.pluie > .3 || this.amb.ici.neige > .3)) { this.cl.perimer(); this.vif = performance.now() + 300; } this.traces.pret = () => { if (!this.mort) this.cl.perimer(); }; }

  _places(direct) {
    const L = [...this.h.values()].filter(h => !h.sort), places = []; let n = L.length; this.nb = n; for (const h of L) if (h.p) this._grandir(h.p); if (!n) return; if (this.rd) return this._placesRond(L, direct); const na = Math.min(SIEGES.length, n < 3 || this.ti ? 0 : Math.max(2, Math.round(n * .42))); for (const [x, z, c] of SIEGES.slice(0, na)) places.push([x, z, c]); n -= na; if (this.soir && !this.ti) places.push(...this._placesFeu(n)); else
    if (this.o.disposition === 'ligne') { const parL = Math.min(9, Math.max(4, Math.ceil(n / Math.ceil(n / 9)))), r = Math.ceil(n / parL); for (let i = 0; i < n; i++) { const l = Math.floor(i / parL), m = Math.min(parL, n - l * parL), c = i % parL - (m - 1) / 2; places.push([c * .86 - .2 + (l % 2) * .3, 1.9 + (r > 3 ? .9 : .4) - l * .95 - Math.abs(c) * .04]); } }
    else if (n <= (this.w < 560 ? 9 : 15)) { // rond ouvert vers nous : on voit tous les visages
      const [a, b] = n <= 5 ? [1.7, 1.1] : n <= 9 ? (this.w < 560 ? [2.75, 2.2] : [2.7, 1.55]) : [3.35, 2.1], ouv = n <= 5 ? 1.35 : n <= 9 ? .95 : .62, dir = Math.PI / 2, co = Math.cos(.42), si = Math.sin(.42); let k = 0;
      const pts = []; for (let i = 0; i <= 240; i++) { const u = dir + ouv + (TAU - 2 * ouv) * i / 240; const p = Math.cos(u) * a, q = Math.sin(u) * b - .15, X = CENTRE.x + p * co - q * si, Z = CENTRE.z + p * si + q * co; if (this._libre(X, Z)) pts.push([X, Z]); } const f = pts.length - 1; const lg = [0]; for (let i = 1; i <= f; i++) lg.push(lg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      for (let i = 0; i < n; i++) { const c = lg[f] * (n === 1 ? .5 : i / (n - 1)); while (k < f && lg[k] < c) k++; places.push(pts[k]); }
    } else { // grande battue : rangs en quinconce face à nous, autour de la table, pour que chaque visage et chaque nom restent visibles
      const co = Math.cos(.42), si = Math.sin(.42), bon = (x, z) => x > -SALLE.L / 2 + .55 && x < SALLE.L / 2 - (z > -2.4 && z < -.3 ? 1.35 : z > 2.3 ? 2.6 : .75) && z > -SALLE.P / 2 + (x < -.8 || x > 3 ? 1.15 : .8) && z < SALLE.P / 2 - .35 && Math.hypot((x - CENTRE.x) / .98, (z - CENTRE.z) / .82) > 1 && !(x < -3.6 && (z < -.45 || z > 1.75)) && this._libre(x, z);
      let ch = null; for (let e = 1.35; e > .45 && !ch; e -= .02) for (let d = 0; d < 4 && !ch; d++) { const p = []; for (let r = -9; r < 10; r++) for (let c = -7; c < 8; c++) { const u = (c + (r % 2 ? .5 : 0) + d * .125) * 1.62 * e, v = (r + d * .25) * 1.06 * e, x = CENTRE.x + u * co - v * si, z = CENTRE.z + u * si + v * co; if (bon(x, z)) p.push([x, z]); } if (p.length >= n) ch = p; }
      const ec = p => { const x = p[0] - CENTRE.x, z = p[1] - CENTRE.z, u = x * co + z * si, v = -x * si + z * co - 1.1; return Math.hypot(u * .85, v * (v < 0 ? 1.15 : .9)); }; ch.sort((p, q) => ec(p) - ec(q)); places.push(...ch.slice(0, n));
    }
    // chacun garde au mieux sa place actuelle ; les nouveaux prennent ce qui reste
    const libres = places.slice(), anc = L.filter(h => h.place), neufs = L.filter(h => !h.place); const prendre = h => { const [x, z] = h.place || [h.x, h.z]; let b = 0, bd = 1e9; libres.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - z); if (q < bd) { bd = q; b = i; } }); return libres.splice(b, 1)[0]; };
    for (const h of anc) { const p = prendre(h); const bouge = Math.hypot(p[0] - h.place[0], p[1] - h.place[1]) > .05; h.place = p; if (bouge && !h.occ && !h.frais) h.chemin = this._route(h, [p]); else if (h.frais) h.place = p; if (h.vient) { h.vient = false; h.et.style.opacity = 1; h.chemin = this._route(h, [p]); } }
    for (const h of neufs) h.place = libres.splice(Math.floor(empreinte(h.id + 'p') % libres.length), 1)[0];
    if (direct) for (const h of neufs) { h.frais = false; [h.x, h.z] = h.place; h.cap = h.place[2] ?? this._cap(h.x, h.z); if (h.p) h.p.groupe.visible = true; else h.montre = true; }
  }
  /** Libre de tout meuble et du décor de saison ? */
  _libre(x, z) { return !(ENCOMBRE[this.d.dehors.n] || []).some(([a, b, r]) => Math.hypot(x - a, z - b) < r) && Math.hypot(x - 4.4, z - .02) > .62 && !COINFEU.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + .26) && !(x > EMPRISE[0] - .2 && x < EMPRISE[2] + .2 && z > EMPRISE[1] - .12); }
  /** Retour de battue : tout le monde près du poêle, en quinconce, sans se cacher les uns les autres. */
  _placesFeu(n) {
    const co = Math.cos(.42), si = Math.sin(.42), bon = (x, z) => x > -SALLE.L / 2 + .55 && x < SALLE.L / 2 - (z > -2.4 && z < -.3 ? 1.35 : z > .5 && z < 1.9 ? 1.15 : z > 2.3 ? 2.6 : .75) && z > -SALLE.P / 2 + (x < -.8 || x > 3 ? 1.15 : .9) && z < SALLE.P / 2 - .35 && Math.hypot((x - CENTRE.x) / .98, (z - CENTRE.z) / .82) > 1 && !(x < -3.6 && (z < -.45 || z > 1.75)) && Math.hypot(x - 2.75, z - 2.95) > .72 && this._libre(x, z);
    let G = []; for (let e = n > 26 ? 1 : n > 16 ? 1.06 : n > 9 ? .96 : 1.1; e > .4; e -= .02) { G = []; for (let r = -9; r < 10; r++) for (let c = -7; c < 8; c++) { const u = (c + (r % 2 ? .5 : 0)) * 1.62 * e, v = r * 1.06 * e, x = CENTRE.x + u * co - v * si, z = CENTRE.z + u * si + v * co; if (bon(x, z)) G.push([x, z]); } if (G.length >= n) break; }
    const f = p => Math.hypot(p[0] - POELE[0], (p[1] - POELE[1]) * .9); return G.sort((a, b) => f(a) - f(b)).slice(0, n);
  }
  /* ---------- le rond du chef ---------- */
  /** Commence ou termine le rond ; rend vrai si les places viennent d'être données. */
  _rond(debut) {
    const L = [...this.h.values()].filter(h => !h.sort), chef = L.find(h => h.d.role === 'chef') || null, oui = !!this.o.rond && !!chef && L.length > 1 && L.some(h => !h.d.signe); if (!oui && !this.rd) return false; if (oui && this.rd && this.chef === chef) return false;
    const fini = !oui && this.rd && L.length > 1 && L.every(h => h.d.signe); this.rd = oui; this.chef = oui ? chef : null; this.parole = 1.2; this._titres();
    for (const c of this.conv) for (const h of [c.a, c.b]) if (h.p) h.p.attention = null; this.conv = [];
    for (const h of L) { if (h.occ || h.chemin.length) { h.place = h.place && [h.x, h.z]; } h.occ = null; h.fin = 0; h.versR = 0; if (h.p) { if (!oui) h.p.attention = null; if (h.p.geste && h.p.geste !== 'saut') h.p.geste = null; if (fini) h.p.jouer(h === chef ? 'salut' : Math.random() < .5 ? 'saut' : 'rire', 1.5); } }
    this.vif = performance.now() + 2500; this._places(debut); return true;
  }
  _titres() { const n = this.nb || 0, s = this.nsig || 0, l = this.lampes, T = { registre: this.rd && s < n ? `Signatures ${s}/${n}` : 'Signatures', carte: l?.n ? `Carte ${l.pris}/${l.n}` : 'Carte', prelevements: this.soir ? 'Bilan du jour' : 'Prélèvements', tableau: 'Tableau de chasse · ' + (this.tableau?.n || 0) }; for (const z of this.zones || []) { const t = T[z.id]; if (t && z.b.textContent !== t) { z.b.textContent = t; z.w = 0; } } }
  _placesRond(L, direct) {
    const chef = this.chef, C = [2.92, -3.18], reste = L.filter(h => h !== chef), att = reste.filter(h => !h.d.signe), pres = reste.filter(h => h.d.signe), co = Math.cos(.42), si = Math.sin(.42);
    const bon = (x, z) => x > -SALLE.L / 2 + .55 && x < SALLE.L / 2 - (z > -2.4 && z < -.3 ? 1.35 : z > 2.3 ? 2.6 : .75) && z > -SALLE.P / 2 + (x < -.8 || x > 3 ? 1.15 : .9) && z < SALLE.P / 2 - .35 && Math.hypot((x - CENTRE.x) / .98, (z - CENTRE.z) / .82) > 1 && !(x < -3.6 && (z < -.45 || z > 1.75)) && this._libre(x, z) && Math.hypot(x - C[0], z - C[1]) > 1.05 && !(x > 1.1 && x < 3 && z < -2.35);
    let G = []; for (let e = L.length > 26 ? 1 : L.length > 16 ? 1.08 : L.length > 10 ? 1.03 : 1.4; e > .45; e -= .02) { G = []; for (let r = -9; r < 10; r++) for (let c = -7; c < 8; c++) { const u = (c + (r % 2 ? .5 : 0)) * 1.62 * e, v = r * 1.06 * e, x = CENTRE.x + u * co - v * si, z = CENTRE.z + u * si + v * co; if (bon(x, z)) G.push([x, z]); } if (G.length >= reste.length + 1) break; }
    // ceux qui n'ont pas signé prennent les places autour de la table, les autres celles qui sont le plus près du chef
    const dt = p => Math.hypot(p[0] - CENTRE.x, (p[1] - CENTRE.z) * 1.05) - (p[1] > CENTRE.z ? .25 : 0), dc = p => Math.hypot(p[0] - 2.0, (p[1] + 2.1) * 1.05), T = G.slice().sort((a, b) => dt(a) - dt(b)).slice(0, att.length), R = G.filter(p => !T.includes(p)).sort((a, b) => dc(a) - dc(b)).slice(0, pres.length);
    const donner = (gens, places) => { const P = places.slice(), va = (h, p) => { const loin = Math.hypot(p[0] - h.x, p[1] - h.z) > .06; h.place = p; if (direct && h.frais) { h.frais = false; [h.x, h.z] = p; h.cap = this._cap(p[0], p[1], h); if (h.p) h.p.groupe.visible = true; else h.montre = true; } else if (!h.frais && loin) h.chemin = this._route(h, [p]); h.vient = false; if (!h.frais && h.vuE) h.et.style.opacity = 1; };
      const paires = []; for (const h of gens) { const [x, z] = h.frais ? [PORTE.x, -3.5] : [h.x, h.z]; for (const p of P) paires.push([Math.hypot(p[0] - x, p[1] - z) + (h.place === p ? -9 : 0), h, p]); } paires.sort((a, b) => a[0] - b[0]); const fh = new Set(), fp = new Set(); for (const [, h, p] of paires) if (!fh.has(h) && !fp.has(p)) { fh.add(h); fp.add(p); va(h, p); } };
    donner([chef], [C]); donner(att, T); donner(pres, R);
  }
  /** Le chef parle et montre la carte ; les autres l'écoutent, et ceux qui doivent signer regardent aussi le registre. */
  _vivreRond(dt) {
    const c = this.chef, L = [...this.h.values()]; for (const h of L) if (h !== c && h.p && !h.sort && !h.frais && !h.d.signe && (h.versR = (h.versR || 0) - dt) < -4) h.versR = 3 + Math.random() * 4;
    if (!this.o.animer || !c.p || c.frais || c.chemin.length) return; if ((this.parole -= dt) < 0) { const m = this.tourP = !this.tourP, d = 3 + Math.random() * 2; if (this.sel !== c) c.p.jouer(m ? 'designe' : 'parle', d); this.parole = d + .5; }
    if ((this.prochain = (this.prochain ?? 1) - dt) > 0) return; this.prochain = .7 + Math.random() * 1.1; const D = L.filter(h => h !== c && h !== this.sel && h.p && !h.p.geste && !h.chemin.length && !h.frais && !h.sort); if (!D.length) return; const h = D[Math.floor(Math.random() * D.length)], r = Math.random(); if (h.cafe != null && r < .3) h.p.jouer('boit', 2.2); else h.p.jouer(h.d.signe && r < .55 ? 'oui' : 'ecoute', h.d.signe && r < .55 ? 1.1 : 3.5);
  }
  _versQui(h) { return h.versR > 0 && !h.d.signe ? [CENTRE.x, CENTRE.z] : [this.chef.x, this.chef.z]; }
  // regard vers le centre du rond, sans jamais tourner le dos à la caméra
  _cap(x, z, h) { if (this.soir && !this.rd && !this.ti) { const c = this.pose0?.az ?? -.42; let e = Math.atan2(POELE[0] - x, POELE[1] - z) - c; e = Math.atan2(Math.sin(e), Math.cos(e)); return c + borne(e * .62, -1.1, 1.1); } if (this.rd && h) { if (h === this.chef) return this.pose0?.az ?? -.42; const [a, b] = this._versQui(h), c = this.pose0?.az ?? -.42; let e = Math.atan2(a - x, b - z) - c; e = Math.atan2(Math.sin(e), Math.cos(e)); return c + borne(e * .66, -1.2, 1.2); } if (this.o.disposition === 'ligne') return -.42; if (this.nb > 15) return -.42 + borne((CENTRE.x - x) * .11, -.4, .4); const c = Math.atan2(CENTRE.x - x, CENTRE.z - z); let e = c + .42; e = Math.atan2(Math.sin(e), Math.cos(e)); return -.42 + borne(e * .5, -.95, .95); }
  /** Chemin qui contourne le registre et la grande table. S'asseoir ou se lever passe par le dos du siège. */
  _route(h, pts) {
    const d0 = [h.x, h.z], fin = pts[pts.length - 1], ass = p => SIEGES.find(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < .12), dos = s => Math.abs(s[2]) > .9 ? [s[0] - Math.sign(s[2]) * .60, s[1] - .1] : [s[0], s[1] - .52], sort = ass(d0), r = [], P = pts.slice(); let a = d0; if (sort) { a = dos(sort); r.push(a); } if (ass(fin)) P.splice(-1, 0, dos(ass(fin)));
    P.forEach((b, i) => { if (!(ass(b) && i === P.length - 1)) r.push(...this._chemin(a, b)); r.push(b); a = b; }); return r;
  }
  _chemin(a, b) {
    const [x0, z0, x1, z1] = [EMPRISE[0] - .10, EMPRISE[1] - .05, EMPRISE[2] + .10, EMPRISE[3] + .12], R = .92, N = [[x0 - .1, z0 - .1], [x1 + .1, z0 - .1], [x1 + .1, z1 + .1], [x0 - .1, z1 + .1]]; for (let i = 0; i < 6; i++) N.push([CENTRE.x + Math.cos(i * TAU / 6 + .26) * 1.08, CENTRE.z - .06 + Math.sin(i * TAU / 6 + .26) * 1.0]);
    const C = COINFEU.filter(o => Math.hypot(a[0] - o[0], a[1] - o[1]) > o[2] && Math.hypot(b[0] - o[0], b[1] - o[1]) > o[2]), feu = (x, z) => C.some(o => Math.hypot(x - o[0], z - o[1]) < o[2]); N.push([2.25, .85], [2.42, .40], [3.30, .42], [2.55, 1.55], [2.82, 1.85], [3.05, 2.40], [3.90, 2.30], [3.95, 1.35], [3.85, .62]);
    const dans = (x, z) => x > x0 && x < x1 && z > z0 && z < z1, ok = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / .12); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (dans(x, z) || feu(x, z) || Math.hypot(x - CENTRE.x, z - CENTRE.z) < R && Math.min(i, n - i) * .12 > .3) return false; } return true; };
    if (ok(a, b)) return []; const T = [a, ...N.filter(p => !dans(...p) && !feu(...p) && p[1] < 3.9), b], D = T.map(() => 1e9), V = T.map(() => -1), F = T.map(() => false); D[0] = 0;
    for (let k = 0; k < T.length; k++) { let i = -1; D.forEach((d, j) => { if (!F[j] && d < 1e8 && (i < 0 || d < D[i])) i = j; }); if (i < 0 || i === T.length - 1) break; F[i] = true; T.forEach((p, j) => { if (F[j]) return; const d = D[i] + Math.hypot(p[0] - T[i][0], p[1] - T[i][1]); if (d < D[j] && ok(T[i], p)) { D[j] = d; V[j] = i; } }); }
    const c = []; for (let j = V[T.length - 1]; j > 0; j = V[j]) c.unshift(T[j]); return c;
  }

  _grandir(p) { const n = this.nb || 1, k = (n <= 6 ? 1.22 : n <= 9 ? 1.12 : n <= 14 ? 1 : n <= 20 ? .92 : n <= 27 ? .85 : .78) * (this.w < 560 ? 1 : .95); /* appli : plus il y a de monde, plus la pièce paraît grande */ p.groupe.scale.setScalar(k); p.hauteur = p.h0 * k; p.k = k; }

  /* ================= vie du local ================= */
  _vivre(dt) {
    if (this.ti) return this.tir.vivre(dt); if (this.rd) return this._vivreRond(dt);
    this._causer(dt); this._tablee(dt); this.prochain = (this.prochain ?? 1.5) - dt; if (this.prochain > 0 || !this.o.animer) return; this.prochain = .9 + Math.random() * 1.6; if (this.soir && Math.random() < .45 && this._raconter()) return;
    const L = [...this.h.values()], dispo = L.filter(h => !h.occ && h.place?.[2] == null && !h.chemin.length && !h.sort && !h.frais && h !== this.sel && h.p), occupes = L.filter(h => h.occ && !h.occ[4]?.sur).length, max = L.length < 3 ? 1 : borne(Math.round(L.length * .22), 1, 5);
    if (!dispo.length) return; const au = l => l[Math.floor(Math.random() * l.length)], de = Math.random(), h = au(dispo);
    if (h.cafe != null) { if (Math.random() < .5) h.p.jouer('boit', 2.4); if (de > .4) return; }
    if (de < .42 && dispo.length > 1 && this.conv.length < borne(Math.round(L.length / 6), 1, 4)) return this._rencontre(h, dispo);
    if (occupes >= max) return;
    const S = SALLE, bx = S.L / 2 - .5, c = this.meute?.calme(h); let taches = [
      ['montre', 1.75, -3.35, 2.6], ['montre', 3.45, -3.0, 2.8], ['penche', bx - .82, -1.75, 1.5], ['chauffe', S.L / 2 - 1.35, 3.1, 1.5], ['montre', -.55, -3.25, 3.05],
      ['assis', 3.42, -.69, -.62, { s: .53, d: 16 }], ['assis', -2.38, -3.38, -.30, { s: .40, d: 16 }], ['assis', 3.42, -.69, -.62, { s: .53, d: 16 }], ['assis', -2.38, -3.38, -.30, { s: .40, d: 16 }],
      ['caresse', 2.06, 2.72, 1.25, { d: 5 }], ['assis', 2.70, .93, -.80, { s: .53, d: 18, feu: 1 }], ['assis', 3.44, 1.86, -.95, { s: .53, d: 18, feu: 1 }]];
    if (h.cafe == null) taches.push(['sert', 2.98, .46, .45, { d: 3.4 }], ['sert', 2.62, 1.52, 2.10, { d: 3.4 }], ['sert', -3.58, -2.50, -1.5, { d: 3.4 }]);
    if (c) { const p = c, k = [[-.62, .10], [.62, .10], [-.45, -.45], [.45, -.45]].map(([x, z]) => [p.x + x, p.z + z]).filter(([x, z]) => x > -4 && x < 4 && z < 3.7 && this._libre(x, z) && !L.some(o => o !== h && Math.hypot(o.x - x, o.z - z) < .5) && Math.hypot(x - 2.75, z - 2.95) > .62 && Math.hypot(x - CENTRE.x, z - CENTRE.z) > .9).sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z))[0]; if (k) { const t = ['caresse', k[0], k[1], Math.atan2(p.x - k[0], p.z - k[1]), { d: 5, chien: c }]; taches.push(t, t, t, t); } }
    if (this.soir) taches = taches.filter(t => t[0] === 'chauffe' || t[0] === 'sert' || t[0] === 'caresse' || t[4]?.feu); const lib = taches.filter(t => !L.some(h => h.occ && Math.hypot(h.occ[1] - t[1], h.occ[2] - t[2]) < .6)); if (!lib.length) return; const t = au(lib), o = t[4] || {}; h.occ = t; h.fin = 0; if (o.chien) o.chien.ami = h;
    h.chemin = this._route(h, o.s ? [[t[1] + Math.sin(t[3]) * .55, t[2] + Math.cos(t[3]) * .55], [t[1], t[2]]] : [[t[1], t[2]]]);
  }
  /** La vie autour de la grande table : on trinque, on raconte, on joue aux cartes, on casse la croûte, et de temps en temps on laisse sa place. */
  _tablee(dt) {
    if (!this.o.animer) return; const A = [...this.h.values()].filter(h => h.p?.banc && h.p.as > .95 && !h.sort && !h.chemin.length && h !== this.sel), J = this.jeu;
    const regarde = (h, o, k = .8) => { let e = Math.atan2(o.x - h.x, o.z - h.z) - h.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); h.p.attention = borne(e, -k, k); };
    if (J) { J.t -= dt; J.gens = J.gens.filter(h => A.includes(h)); if (J.t < 0 || J.gens.length < 2) { for (const h of J.gens) { h.p.prendreCartes(false); h.p.geste = null; h.p.attention = null; if (J.t < 0) h.p.jouer(h === J.gens[0] ? 'bravo' : 'rire', 1.8); } this.jeu = null; this.tabl = 3; } else for (const h of J.gens) { h.p.prendreCartes(true); if (!h.p.geste) { const r = Math.random(); h.p.attention = null; if (r < .14) h.p.jouer('rire', 1.4); else if (r < .24) h.p.jouer('oui', 1.1); else h.p.jouer('cartes', 4 + Math.random() * 5); } } }
    if ((this.tabl = (this.tabl ?? 2.5) - dt) > 0) return; const L = A.filter(h => !this.jeu?.gens.includes(h)), r = Math.random(); this.tabl = 3 + Math.random() * 2.5; for (const h of L) h.p.attention = null; if (!L.length) return; const au = l => l[Math.floor(Math.random() * l.length)];
    if (!this.jeu && A.length > 2 && r < .24) { const d = A.slice().sort((a, b) => a.x - b.x), n = Math.min(d.length, 2 + Math.floor(Math.random() * 3)), i = Math.floor(Math.random() * (d.length - n + 1)); this.jeu = { t: 16 + Math.random() * 12, gens: d.slice(i, i + n) }; return; }
    if (L.length > 1 && r < .46) { for (const h of L) { if (!h.p.tasse) { h.cafe = 1e9; h.p.prendreTasse(true); } h.p.jouer('trinque', 2.3); h.suite = 'boit'; regarde(h, TABLE, .6); } return; }
    if (L.length > 1 && r < .80) { const a = au(L), V = L.filter(h => h !== a).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)), d = 2.6 + Math.random() * 1.6; a.p.jouer('parle', d); regarde(a, V[0], .6); for (const h of V) { regarde(h, a); h.p.jouer('ecoute', d); if (Math.random() < .7) h.suite = 'rire'; } this.tabl = d + 2.2; return; }
    if (r < .90) { const h = au(L); h.p.jouer(h.p.tasse && Math.random() < .5 ? 'boit' : 'mange', 3); return; }
    const D = [...this.h.values()].filter(h => h.p && h.place && h.place[2] == null && !h.occ && !h.chemin.length && !h.sort && !h.frais && h !== this.sel); if (!D.length) return; const a = au(L), b = D.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[Math.floor(Math.random() * Math.min(4, D.length))], p = a.place; a.place = b.place; b.place = p; a.chemin = this._route(a, [a.place]); b.retard = 1.6;
  }
  /** Au retour, l'un raconte et ses voisins rient. */
  _raconter() {
    if ((this.histoire = (this.histoire || 0) - 1) > 0) return false; const L = [...this.h.values()].filter(h => h.p && !h.occ && !h.p.banc && !h.chemin.length && !h.sort && !h.frais && h !== this.sel && !h.p.geste); if (L.length < 3) return false; this.histoire = 3; const a = L[Math.floor(Math.random() * L.length)], V = L.filter(h => h !== a).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)).slice(0, 4);
    a.p.jouer('parle', 3.4); for (const h of V) h.rit = 2.6 + Math.random() * .7; return true;
  }
  /** Deux chasseurs discutent : côte à côte quand on est nombreux, sinon l'un rejoint l'autre. */
  _rencontre(h, dispo) {
    const D = m => Math.hypot(m.x - h.x, m.z - h.z), m = dispo.filter(m => m !== h && D(m) < 4).sort((a, b) => D(a) - D(b))[0]; if (!m) return; const d = D(m), proche = this.nb > 9 ? 1.75 : 1.15; if (this.nb > 9 && d > proche) return;
    const c = { a: h, b: m, t: 0, fin: 7 + Math.random() * 6, tour: 0, qui: 0 }; for (const x of [h, m]) { x.occ = ['', x.x, x.z, x.cap, { sur: c }]; x.fin = 1e9; }
    if (d > proche) { const p = [m.x + (h.x - m.x) / d * .95, m.z + (h.z - m.z) / d * .95]; if (Math.hypot(p[0] - CENTRE.x, p[1] - CENTRE.z) < .95) { h.occ = m.occ = null; return; } h.occ[1] = p[0]; h.occ[2] = p[1]; h.chemin = this._route(h, [p]); } this.conv.push(c);
  }
  _causer(dt) {
    this.conv = this.conv.filter(c => {
      const { a, b } = c, stop = () => { for (const h of [a, b]) if (h.occ?.[4]?.sur === c) { if (h.p) { h.p.attention = null; h.p.geste = null; } h.occ = null; if (h.place && !h.sort && Math.hypot(h.x - h.place[0], h.z - h.place[1]) > .06) h.chemin = this._route(h, [h.place]); } return false; };
      if (a.sort || b.sort || !a.p || !b.p || a === this.sel || b === this.sel || a.occ?.[4]?.sur !== c || b.occ?.[4]?.sur !== c) return stop(); if (a.chemin.length || b.chemin.length) return true;
      // le corps reste un peu tourné vers nous, la tête va vers l'autre
      for (const [h, o] of [[a, b], [b, a]]) { const v = Math.atan2(o.x - h.x, o.z - h.z); let e = v - this.pose0.az; e = Math.atan2(Math.sin(e), Math.cos(e)); h.occ[3] = this.pose0.az + borne(e * .62, -1.15, 1.15); let q = v - h.cap; q = Math.atan2(Math.sin(q), Math.cos(q)); h.p.attention = borne(q, -.75, .75); }
      c.t += dt; if (c.rit) return c.t < c.rit || stop(); if (c.t > c.fin) { if (Math.random() < .3) return stop(); c.rit = c.t + 1.9; a.p.jouer('rire', 1.8); b.p.jouer('rire', 1.8); return true; }
      if ((c.tour -= dt) < 0) { c.tour = 1.8 + Math.random() * 2.2; c.qui = 1 - c.qui; const [p, q] = c.qui ? [a, b] : [b, a]; p.p.jouer('parle', c.tour + .3); q.p.jouer('ecoute', c.tour + .3); } return true;
    });
  }
  _pas(h, dt) {
    if (h.frais) { if (!h.p || (h.attend -= dt) > 0) return; h.frais = false; h.x = PORTE.x; h.z = -SALLE.P / 2 - 1.35; h.cap = 0; h.p.groupe.visible = true; if (this._arme(h) && this.o.animer) { this._porter(h, true); if (!this.rd && [...this.h.values()].filter(o => o.occ?.[4]?.pose).length < 2) { const x = RATELIER.x + [-.25, .28][[...this.h.values()].some(o => o.occ?.[4]?.pose && o.occ[1] < RATELIER.x) ? 1 : 0]; h.occ = ['montre', x, RATELIER.z + .62, Math.PI, { d: 1.1, pose: 1 }]; h.fin = 0; } } this._tracer(); h.chemin = this._route({ x: PORTE.x, z: -SALLE.P / 2 + .55 }, [h.occ ? [h.occ[1], h.occ[2]] : h.place]); h.chemin.unshift([PORTE.x, -SALLE.P / 2 + .55]); h.arrive = true; }
    // à table : on se lève avant de marcher, on s'installe en arrivant
    const table = h.place?.[2] != null && !h.occ; if (h.chemin.length && h.p.banc) { h.p.asseoir(0); h.p.prendreCartes(false); h.p.geste = null; h.p.attention = null; h.leve = .38; } if (h.leve > 0) { h.leve -= dt; h.p.groupe.position.set(h.x, 0, h.z); h.p.animer(dt, this.t, 0); return; }
    if (!h.chemin.length && table && !h.p.banc && !h.sort && Math.hypot(h.x - h.place[0], h.z - h.place[1]) < .12) { h.p.asseoir(TABLE.siege); if (h.cafe == null && empreinte(h.id) % 3) { h.cafe = 1e9; h.p.prendreTasse(true); } }
    let cible = null; if (h.chemin.length) { const [x, z] = h.chemin[0], dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), der = h.chemin.length === 1; const assoit = der && (h.occ?.[4]?.s || table && !h.occ), vm = h.arrive || h.sort ? 1.75 : h.cafe != null ? 1.0 : assoit ? .7 : 1.35, v = der ? Math.min(vm, .35 + d * 2.4) : vm; h.v += (v - h.v) * Math.min(1, dt * 6); const p = Math.min(d, h.v * dt); h.lent = d > (h.dAv ?? 9) - dt * .15 ? (h.lent || 0) + dt : 0; h.dAv = d; if (h.lent > 1.2) { h.lent = 0; h.libreDe = 2; } h.libreDe = Math.max(0, (h.libreDe || 0) - dt); if (d > .001) { h.x += dx / d * p; h.z += dz / d * p; cible = assoit ? (h.occ ? h.occ[3] : h.place[2]) : Math.atan2(dx, dz); } if (d < (der ? .03 : .18)) { h.chemin.shift(); if (h.prend && h.sort && h.z < -2.6 && h.x > 1.4) { h.prend = false; this._porter(h, true); this._tracer(); } if (!h.chemin.length) { if (h.sort) { this.s.remove(h.p.groupe); h.p.liberer(); h.et.remove(); h.trait.remove(); this.h.delete(h.id); return; } if (h.arrive && !h.occ?.[4]?.pose) { h.arrive = false; if (h.porte) { this._porter(h, false); this._tracer(); } h.p.jouer('salut', 1.8); this.meute?.accueillir(h); } if (h.occ && h.occ[0]) { const o = h.occ[4] || {}; h.fin = o.pose ? o.d : (o.d || 4) * (1 + Math.random() * .8); h.p.siege = o.s; h.p.jouer(h.occ[0], h.fin + (o.s ? 0 : .2)); } } } }
    else { h.v += (0 - h.v) * Math.min(1, dt * 12); cible = h.occ ? h.occ[3] : table ? h.place[2] : this._cap(h.x, h.z, h); if (this.rd && h !== this.chef && !h.sort) { const [a, b] = this._versQui(h); let q = Math.atan2(a - h.x, b - h.z) - h.cap; q = Math.atan2(Math.sin(q), Math.cos(q)); h.p.attention = this.sel === h ? 0 : borne(q, -.8, .8); } if (this.sel === h) cible = table ? h.place[2] * .55 + this.pose.az * .45 : this.pose.az; if (h.occ && h.occ[0] && (h.fin -= dt) < 0) { const t = h.occ, o = t[4] || {}; if (o.chien) { o.chien.ami = null; o.chien.t = 1 + Math.random() * 2; } if (o.pose) { this._porter(h, false); this._tracer(); this.son.jouer('arme'); } if (t[0] === 'sert') { h.cafe = 24 + Math.random() * 14; h.p.prendreTasse(true); } h.occ = null; h.chemin = this._route(h, o.s ? [[t[1] + Math.sin(t[3]) * .5, t[2] + Math.cos(t[3]) * .5], h.place] : [h.place]); } }
    if (h.suite && !h.p.geste) { const s = h.suite; h.suite = null; if (h.p.banc && !h.chemin.length) h.p.jouer(s, s === 'boit' ? 2.2 : 1.7); }
    if (h.retard != null && (h.retard -= dt) < 0) { h.retard = null; if (!h.occ && !h.sort && h.place) h.chemin = this._route(h, [h.place]); }
    if (h.rit != null && (h.rit -= dt) < 0) { h.rit = null; if (!h.p.geste && !h.chemin.length && !h.occ) h.p.jouer('rire', 1.6); }
    if (h.cafe != null && (h.cafe -= dt) < 0 && !h.p.geste) { h.cafe = null; h.p.prendreTasse(false); }
    if (cible != null) { let e = cible - h.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); h.cap += e * Math.min(1, dt * 8); }
    const g = h.p.groupe; if (h.nait != null) { h.nait = Math.min(1, h.nait + dt / .35); const n = h.nait; g.scale.setScalar(h.p.k * (n < 1 ? Math.max(.01, 1 + 2.2 * (n - 1) ** 3 + 1.2 * (n - 1) ** 2) : 1)); if (n >= 1) h.nait = null; } g.position.set(h.x, 0, h.z); g.rotation.y = h.cap; h.p.animer(dt, this.t, h.v); h.p.u.eclat.value += ((this.sel === h ? 1 : h.appui ? 1 : ambiant.uSoleil.value.x * 1.5 * auSoleil(h.x, .9, h.z)) - h.p.u.eclat.value) * Math.min(1, dt * 8); h.appui = Math.max(0, (h.appui || 0) - dt);
  }
/** Les chiens arrivent après l'ouverture, sans la retarder ; s'ils manquent, le local vit sans eux. */
  async _chiens() {
    try { const M = await chargerChiens(u => degonfler(this.o.base + u), robe(this.o.base, this.niveau)); await Promise.all(M.map(m => m.robe())); if (this.mort) return M.forEach(m => m.map.dispose()); const prep = new Chien(M[0]); await this._preparer(prep.o); /* préparé à part, pour ne pas faire de saccade */ if (this.mort) return; this.meute = new Meute(this.s, M, { L: SALLE.L, P: SALLE.P, centre: CENTRE, poele: POELE, chemin: (a, b) => this._chemin(a, b), libre: (x, z) => this._libre(x, z), chasseurs: () => [...this.h.values()].filter(h => h.p && !h.frais && !h.sort), soir: () => this.soir && !this.rd }); this._nbChiens(); this.vif = performance.now() + 600; setTimeout(() => prep.liberer(), 3000); } catch (e) { console.warn('chiens', e); }
  }
  /** Canards et lapin de la mare, chien endormi dans son panier : ils arrivent en dernier. */
  async _petits() {
    try { const im = robe(this.o.base, this.niveau), M = Object.fromEntries((await chargerFormes(u => degonfler(this.o.base + u), 'decor/petits.bin')).map(t => [t.n, t.g])), R = {}; await Promise.all(['canard', 'cane', 'dodo', 'lapin'].map(async n => { R[n] = matiereRobe(await im('decor/robe-' + n + '.webp'), .3); })); this.petits = { M, R }; if (this.mort) return this._sansPetits();
      this.d.dehors.sculpter(M, R); const c = this.dodo = new THREE.Mesh(M.dodo, R.dodo); c.position.set(2.75, .09, 2.95); c.rotation.y = 2.4; this.s.add(c); this.vif = performance.now() + 600; } catch (e) { console.warn('petits', e); }
  }
  _sansPetits() { if (!this.petits) return; const { M, R } = this.petits; for (const g of Object.values(M)) g.dispose(); for (const m of Object.values(R)) { m.map.dispose(); m.dispose(); } this.petits = null; }
  /** Moins de chiens quand la pièce est pleine ou que le téléphone est modeste */
  _nbChiens() { const n = this.nb || 0; this.meute?.combien(this.bande || this.venue ? 0 : (n > 32 ? 2 : n > 20 ? 3 : n > 12 ? 4 : 5) - (this.niveau > 1 ? 1 : 0)); }
  _chienVise(x, y) { let b = null, bd = 30; for (const d of this.meute?.L || []) { const [a, c] = this._ecran(new V3(d.x, .32, d.z)), q = Math.hypot(a - x, c - y); if (q < bd) { bd = q; b = d; } } return b; }

  /* ================= image ================= */
  _taille() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.w = w; this.hh = h; this.r.setSize(w, h, false); const u = this.u = Math.max(120, h * (1 - this.o.basLibre)); this.cam.aspect = w / u; this.cam.setViewOffset(w, u, 0, 0, w, h);
    this._cadrer(); this._entrer(); this.cl?.perimer(); const pet = w < 560; this.couche.style.setProperty('--fz', pet ? '10.5px' : '12.5px'); this._mesurer(true);
  }
  /** Prépare un objet pour la carte graphique sans bloquer ; s'arrête net si le local est fermé entre-temps. */
  async _preparer(o) { const l = [...this.r.compile(o, this.cam, this.s)]; while (!this.mort && l.some(m => this.r.properties.get(m).currentProgram?.isReady() === false)) await new Promise(r => setTimeout(r, 16)); }
  /** Arrivée par la porte, une seule fois, dès que l'écran a une taille (la page peut s'ouvrir avant d'être affichée). */
  _entrer() { if (!this.aEntrer || !this.pose0) return; this.aEntrer = false; this.intro = 2.2; this.pose = { az: this.pose0.az + .16, inc: Math.max(.24, this.pose0.inc - .34), zoom: 2.1, x: PORTE.x + .35, y: 1.15, z: -2.6 }; this.elan = {}; }
  _cadrer() { // recule jusqu'à voir tout le local
    const c = this.cam, S = SALLE, P = []; for (const x of [-S.L / 2 - .1, S.L / 2 + .15]) for (const z of [-S.P / 2, S.P / 2 + .1]) { P.push(new V3(x, 0, z)); if (z < 0 || x > 0) P.push(new V3(x, S.H + .2, z)); }
    const etroit = c.aspect < 1.25; if (etroit) { P.length = 0; P.push(new V3(-S.L / 2 + .75, S.H, -S.P / 2), new V3(S.L / 2 - .3, S.H + .1, -S.P / 2), new V3(S.L / 2 - .35, .4, 2.2), new V3(-2.7, 0, S.P / 2), new V3(1.5, 0, S.P / 2)); } const large = c.aspect > 1.45, haut = c.aspect < .85; const droit = c.aspect < 1.3, az = droit ? -.24 : haut ? -.34 : -.42, inc = large ? .56 : droit ? c.aspect > .9 ? .80 : .64 : haut ? .94 : etroit ? .74 : .66; if (droit) { P.length = 0; P.push(new V3(-S.L / 2 + 1, 1.7, -S.P / 2), new V3(1.3, 2.75, -S.P / 2), new V3(S.L / 2 - .4, 1.2, -S.P / 2 + .3), new V3(S.L / 2 - .3, .4, 1.4), new V3(-3.7, 0, S.P / 2 - .5), new V3(2.2, 0, S.P / 2 - .5)); } /* appli : téléphone en hauteur, on regarde plus d'en haut et de plus près, pour laisser la place aux noms */ if (this.tableau?.n && this.u > 340) P.push(new V3(LIT.x - LIT.l * (droit ? .38 : .5), -.2, LIT.z + LIT.p * (droit ? .30 : .46)), new V3(LIT.x + LIT.l * .5, -.2, LIT.z + LIT.p * (droit ? .30 : .46))); let a = 8, b = 60; const q = new V3(), y0 = .85; let cx = 0, cy = 0;
    for (let k = 0; k < 26; k++) { const d = (a + b) / 2; this._poser(az, inc, d, 0, y0, 0); let x0 = 9, x1 = -9, yy0 = 9, y1 = -9; for (const p of P) { q.copy(p).applyMatrix4(c.matrixWorldInverse).applyMatrix4(this._proj()); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); yy0 = Math.min(yy0, q.y); y1 = Math.max(y1, q.y); } cx = (x0 + x1) / 2; cy = (yy0 + y1) / 2; if (x1 - x0 < 1.97 && y1 - yy0 < 1.86) b = d; else a = d; }
    const d = this.dist = b, hv = Math.tan(c.fov / 2 * Math.PI / 180) * d; const rx = cx * hv * c.aspect, ry = cy * hv; // décale le point visé pour centrer
    this.pose0 = { az, inc, zoom: 1, x: Math.cos(az) * rx + Math.sin(az) * -ry * .0, z: -Math.sin(az) * rx, y: y0 + ry * Math.cos(inc) }; { const k = ry * Math.sin(inc); this.pose0.x -= Math.sin(az) * k; this.pose0.z -= Math.cos(az) * k; } if (this.soir) { this.pose0.x += .42; this.pose0.z += .18; } if (!this.sel) { this.vise = { ...this.pose0 }; if (!this.fait) this.pose = { ...this.pose0 }; }
  }
  _proj() { const c = this.cam, m = this._pm || (this._pm = new THREE.Matrix4()), t = Math.tan(c.fov / 2 * Math.PI / 180); return m.set(1 / (t * c.aspect), 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -1, 0, 0, 0, -1, 0); }
  _poser(az, inc, d, x, y, z) { const c = this.cam; c.position.set(x + Math.sin(az) * Math.cos(inc) * d, y + Math.sin(inc) * d, z + Math.cos(az) * Math.cos(inc) * d); c.lookAt(x, y + d * .48 * Math.max(0, .42 - inc) * Math.min(1, d / (this.dist || d)), z); c.updateMatrixWorld(); ambiant.courber(c, inc); } // vue rasante : on relève un peu les yeux, pour voir le ciel et les montagnes
  _ecran(v) { const q = this._q || (this._q = new V3()); q.copy(v).applyMatrix4(this.cam.matrixWorldInverse).applyMatrix4(this._proj()); return [(q.x * .5 + .5) * this.w, (.5 - q.y * .5) * this.u]; }

  _image(n) {
    if (n - this.der < Math.max(10.5, this.pasMin)) return; let dt = (n - this.der) / 1000; if (!this.actif || !this.vu || document.hidden) { this.der = n; return; }
    // 60 images/s quand ça bouge, 30 au repos : la batterie dit merci
    /* batterie : 60 images par seconde quand on touche ou que la vue bouge, 30 quand on regarde seulement (avant : jusqu'à 100 dès qu'un personnage marchait) */ const bouge = !!(this.doigts?.size || this.tir.bouge || this.intro > 0 || n < (this.vif || 0)) || Object.keys(this.vise).some(c => Math.abs(this.vise[c] - (this.pose[c] ?? this.vise[c])) > .002); if (!bouge && dt < 1 / 32) return; this.der = n; dt = Math.max(0, Math.min(dt, .1));
    if (bouge && this.bougeait && this.fait > 25) { this.moy = (this.moy ?? 16) * .95 + Math.min(80, dt * 1000) * .05; if (this.fait % 45 === 0 && this.moy > 23 && !this.pasMin) this._alleger(); } this.bougeait = bouge;
    this._nettete(dt); const ech = this.r.getPixelRatio(); this.t += dt; this.fait++; this._vivre(dt); for (const h of [...this.h.values()]) if (h.p || h.frais) { if (h.montre && h.p) { h.p.groupe.visible = true; h.montre = false; h.nait = 0; } if (h.p) this._pas(h, dt); }
    this._separer(); this.tir.animer(dt); this.meute?.animer(dt, this.o.animer); this.bande?.animer(dt); this.d.animer(this.t); this.lampes.animer(dt, this.u * ech, ech); if (this.d.dehors.temps(this.amb.ici.neige, this.amb.ici.pluie)) { this.cl.perimer(); this.soleil?.perimer(); } this.son.animer(dt, this.amb.ici, ambiant.uFeu.value); this.d.dehors.animer(dt, this.u * ech, this.amb.ici.lampes); this.amb.animer(dt, this.hh * ech); { const D = this.d.dehors, c = this.amb.ch || {}; this.air.animer(dt, this.amb.ici, c.moment, c.temps, D.n, this.hh * ech); D.eauPluie = this.air.pluie.value; D.eauFeu = this.air.feu.value; } if ((this.quart = (this.quart ?? 60) - dt) < 0) { this.quart = 60; this.amb.regler(this.o.ambiance); }
    // caméra
    if (this.intro > 0) { this.intro -= dt; if (this.doigts?.size || this.sel) this.intro = 0; }
    if (this.sel && !this.libre) this.vise = { az: borne(this.pose0.az * .6 + this.sel.cap * .25, -.75, .1), inc: .30, zoom: 2.35, x: this.sel.x, y: 1.0, z: this.sel.z };
    if (this.bande && !this.libre && !this.sel) this._filmer(dt);
    if (this.ti && !this.libre) this.vise = this.tir.vise();
    const doigt = !!this.doigts?.size || this.libre, k = 1 - Math.exp(-dt * (this.doigts?.size ? 32 : 7)), W = this.intro > 0 ? 3.1 : this.bande && !this.suivi ? 2.0 : this.bande ? 3.4 : 6.2, V = this.elan || (this.elan = {}); for (const c in this.vise) { const b = this.vise[c]; let a = this.pose[c] ?? b; if (doigt) { V[c] = 0; a += (b - a) * k; } else { /* ressort amorti : départ et arrivée en douceur */ const x = W * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = a - b, q = ((V[c] || 0) + W * d) * dt; V[c] = ((V[c] || 0) - W * q) * e; a = b + (d + q) * e; } this.pose[c] = a; } { let e = 0; for (const c in this.vise) e = Math.max(e, Math.abs(this.vise[c] - this.pose[c])); if (e < .0012) for (const c in this.vise) { this.pose[c] = this.vise[c]; if (this.elan) this.elan[c] = 0; } } const p = this.pose, vue = [p.az, p.inc, p.zoom, p.x, p.y, p.z, this.dist].join(), fixe = vue === this.vue && !this.amb.change; this.camB = vue !== this.vue; this.vue = vue; this._poser(p.az, p.inc, this.dist / p.zoom, p.x, p.y, p.z);
    // de près, on efface ceux qui passent devant le chasseur choisi
    for (const h of this.h.values()) if (h.p && !h.frais) { let c = false; if (this.sel && h !== this.sel && p.zoom > 1.5) { const dx = h.x - this.sel.x, dz = h.z - this.sel.z, dev = dx * Math.sin(p.az) + dz * Math.cos(p.az), cot = Math.abs(dx * Math.cos(p.az) - dz * Math.sin(p.az)); c = dev > .05 && cot < .62 + dev * .06; } h.p.groupe.visible = !c; h.cache = c; }
    // au sol
    let i = 0; const m = new THREE.Matrix4(); const hal = .8 + .2 * Math.sin(this.t * 2.6); for (const h of this.h.values()) if (h.p && !h.frais && !h.cache) { m.makeScale(.95, 1, .8); m.setPosition(h.x + .04, .02, h.z + .03); this.ombres.setMatrixAt(i, m); m.makeRotationY(this.capO); m.setPosition(h.x, .023, h.z); this.longues.setMatrixAt(i, m); m.makeScale(hal, 1, hal); m.setPosition(h.x, .026, h.z); this.halosCh.setMatrixAt(i, m); i++; } this.halosCh.count = this.longues.count = i; this.longues.instanceMatrix.needsUpdate = true; this.longues.material.opacity = .30 + .22 * this.amb.ici.jet; for (const c of this.meute?.L || []) { m.makeRotationY(c.cap); m.scale(this._v3 || (this._v3 = new V3(1.05, 1, .5))); m.setPosition(c.x + .03, .021, c.z + .02); this.ombres.setMatrixAt(i++, m); } for (const c of this.bande?.L || []) { const s = this._v4 || (this._v4 = new V3()), b = c.perche || c.oiseau, k = b ? Math.max(.25, 1 - (c.y - (c.y > .5 ? c.y : 0)) * .8) : 1; if (c.b.vol || i > 62) continue; m.makeRotationY(c.cap); m.scale(s.set(c.L[0] * 1.02 * k, 1, c.L[1] * 1.35 * k)); m.setPosition(c.x, (b ? c.y : this.bande.T.haut(c.x, c.z)) + .021, c.z); this.ombres.setMatrixAt(i++, m); } this.ombres.count = i; this.ombres.instanceMatrix.needsUpdate = this.halosCh.instanceMatrix.needsUpdate = true; this.halosCh.material.opacity = .34 + .14 * Math.sin(this.t * 2.6);
    const an = (a, h) => { a.visible = !!h && !h.frais; if (h) { a.position.set(h.x, .03, h.z); a.scale.setScalar(1 + .05 * Math.sin(this.t * 4)); } }; an(this.anneau, this.sel); an(this.anneauMoi, this.o.moi != null && this.h.get(String(this.o.moi)) !== this.sel ? this.h.get(String(this.o.moi)) : null);
    for (const z of this.zones) { z.appui = Math.max(0, z.appui - dt * 1.6); z.h.material.opacity = (z.id === 'carte' ? (this.lampes.n ? .05 : .13) : z.id === 'registre' && this.rd ? .34 : .2) + (z.id === this.guide ? .22 + .26 * Math.sin(this.t * 3.4) : .09 * Math.sin(this.t * 2.6 + z.z.p.x)) + z.appui * .6; }
    this.soleil?.maj(); this.cl.foyer = this.dist / p.zoom; ajusterFourrure(this.r.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360) * this.dist / p.zoom)); this.cl.nuit = Math.min(1, this.amb.ici.lampes); this.cl.neige = this.amb.ici.neige; this.cl.dessiner(this.cam, fixe, fixe && !this.cl.verifie && this.nb && this.fait > 12 ? this._reperes() : null, dt); this._etiquettes(dt);
  }
  /** Milieu du corps de quelques chasseurs à l'écran, en parts de l'image. */
  _reperes() { const q = new V3(), L = []; for (const h of this.h.values()) if (h.p && !h.frais && !h.cache && L.length < 10) { q.set(h.x, h.p.hauteur * .55, h.z); const [x, y] = this._ecran(q); if (x > 4 && x < this.w - 4 && y > 4 && y < this.u - 4) L.push([x / this.w, y / this.hh]); } return L.length ? L : null; }
  /** Un cran de moins quand le téléphone peine : la netteté, puis le détail du décor, puis 30 images par seconde bien régulières. */
  _alleger() {
    this.moy = 17; if (!this.auto) return; const net = d => { this.dpr = d; this.dprB = Math.min(d, this.dprB); this.r.setPixelRatio(this.net ? this.dprB : d); }; this.cl.perimer();
    if (this.dprB > 1.25) { this.dprB = 1.25; if (this.net) this.r.setPixelRatio(1.25); } else if (this.dprB > 1) { this.dprB = 1; if (this.net) this.r.setPixelRatio(1); } else if (this.niveau < 3) { this.niveau = 3; couperFourrure(); this.d.alleger(3); this.cl.simplifier(); } else if (this.dpr > 1.25) net(1.25); else if (this.dpr > 1) net(1); else this.pasMin = 31;
  }
  _nettete(dt) {
    if (this.camB || this.doigts?.size && this.net) { this.calme = 0; if (!this.net && this.dprB < this.dpr) { this.net = true; this.r.setPixelRatio(this.dprB); } }
    else if (this.net && (this.calme += dt) > .12) { this.net = false; this.r.setPixelRatio(this.dpr); this.cl.perimer(); }
  }
  _separer() { const L = [...this.h.values()].filter(h => h.p && !h.frais && !h.sort && !(h.libreDe > 0) && h.z > -SALLE.P / 2 + .4); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], ma = a.chemin.length > 0, mb = b.chemin.length > 0; if (!ma && !mb) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < .5 && d > .001) { const f = (.5 - d) * .12; if (ma) { a.x -= dx / d * f - dz / d * f * .7; a.z -= dz / d * f + dx / d * f * .7; } if (mb) { b.x += dx / d * f; b.z += dz / d * f; } } } }

  /* ================= noms : jamais les uns sur les autres ================= */
  _etiquette(id) { const e = document.createElement('button'); e.type = 'button'; e.className = 'lc-n'; e.style.opacity = 0; e.onclick = ev => { ev.stopPropagation(); this._chasseur(id); }; const t = document.createElement('div'); t.className = 'lc-t'; this.couche.prepend(t); this.couche.append(e); setTimeout(() => { const h = this.h.get(id); if (h) h.trait = t; }); queueMicrotask(() => { const h = this.h.get(id); if (h) h.trait = t; }); return e; }
  _court(nom) { const m = String(nom || '').trim().split(/\s+/); return m.length > 1 ? `${m[0][0].toUpperCase()}. ${m.slice(1).join(' ')}` : m.join(''); }
  _texte(h) {
    const d = h.d, e = h.et; e.replaceChildren(); const tete = document.createElement('div'); tete.className = 'lc-h'; const add = (t, c, x, o = tete) => { const b = document.createElement(t); if (c) b.className = c; b.textContent = x; o.append(b); };
    const bref = this.reduit && h !== this.sel && !(this.o.moi != null && String(this.o.moi) === h.id); const lot = this.tir?.num.get(h.id), num = lot ? '' : String(d.poste ?? '').replace(/^\s*poste\s*(n\s*[°o]?\s*)?/i, '').trim(); if (lot) add('b', 'lc-nu', 'n° ' + lot); else if (d.role === 'traqueur') add('b', 'tr', 'Traq.'); else if (d.role === 'chef') add('b', 'ch', 'Chef'); else if (d.role === 'chiens') add('b', 'tr', 'Chiens'); if (num) add('b', '', /^\d/.test(num) ? 'P' + num : num);
    const pile = this.couche.classList.contains('lc-p'); if (d.signe && pile && !lot) tete.insertAdjacentHTML('beforeend', COCHE); if (tete.childNodes.length) e.append(tete); if (!bref) add('span', '', h === this.sel ? d.nom : this._court(d.nom), e); else if (!num && !d.role && !lot) add('b', 'lc-in', String(d.nom || '').split(/[\s.-]+/).map(m => m[0] || '').join('').slice(0, 2).toUpperCase()); if (bref && !tete.isConnected) e.append(tete); h.et.classList.toggle('lc-br', !!bref); if (d.signe && !pile && !lot) e.insertAdjacentHTML('beforeend', COCHE); h.pile = pile;
    e.classList.toggle('moi', this.o.moi != null && String(this.o.moi) === h.id); e.setAttribute('aria-label', [d.nom, lot ? 'numéro ' + lot : d.role, num && 'poste ' + num, d.signe && 'a signé'].filter(Boolean).join(', ')); h.w = 0; }
  _mesurer(tout) { const n = this.h.size, w = this.w || 400, pile = n > (w < 560 ? 7 : 18), red = this.o.noms === 'postes' || (this.o.noms !== 'complets' && w < 560 && n > 14 && (this.pose.zoom || 1) < (this.reduit ? 1.6 : 1.45)); if (this.reduit !== red) { this.reduit = red; for (const h of this.h.values()) if (h.d) this._texte(h); tout = true; } if (this.couche.classList.contains('lc-p') !== pile) { this.couche.classList.toggle('lc-p', pile); for (const h of this.h.values()) this._texte(h); } const zz = Math.min(1.45, Math.pow(Math.max(1, Math.round((this.pose.zoom || 1) * 4) / 4), .45)), f = Math.round((w < 560 ? (n > 26 ? 8.2 : n > 18 ? 8.8 : n > 9 ? 9.6 : 11) * ((this.u || 400) < 370 && n > 9 ? .92 : 1) : (n > 30 ? 10 : n > 18 ? 11 : 12.5)) * zz * 10) / 10; /* appli : noms plus petits, qui grossissent quand on zoome */ if (this.f !== f) { this.f = f; this.couche.style.setProperty('--f', f + 'px'); tout = true; } for (const h of this.h.values()) if (tout || !h.w) { h.w = h.et.offsetWidth; h.hh = h.et.offsetHeight; } for (const z of this.zones || []) if (!z.cache && (tout || !z.w)) { z.w = z.b.offsetWidth; z.hh = z.b.offsetHeight; } }
  _etiquettes(dt) {
    this._mesurer(false); const W = this.w, U = this.u, pris = [], q = new V3(), tr = (e, x, y) => { e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; };
    for (const z of this.zones) { if (z.cache) continue; const [x, y] = this._ecran(z.z.pin); let a = borne(x - z.w / 2, 3, W - z.w - 3); const b = borne(y - z.hh, 3, U - z.hh - 3); for (const q of pris) if (a < q[0] + q[2] && a + z.w > q[0] && b < q[1] + q[3] && b + z.hh > q[1]) a = borne(a + z.w / 2 < q[0] + q[2] / 2 ? q[0] - z.w - 1 : q[0] + q[2] + 1, 3, W - z.w - 3); /* écran couché : deux étiquettes voisines s'écartent */ tr(z.b, a, b); const v = !this.sel && !this.ti; z.b.style.opacity = v ? 1 : 0; z.b.style.pointerEvents = v ? '' : 'none'; if (v) pris.push([a - 3, b - 3, z.w + 6, z.hh + 6]); }
    if (this.lampes.n && !this.sel) { q.set(1.31, 2.15, -SALLE.P / 2 + .1); const [x0, y0] = this._ecran(q); q.set(2.73, 1.25, -SALLE.P / 2 + .1); const [x1, y1] = this._ecran(q); q.set(2.73, 2.15, -SALLE.P / 2 + .1); const [, y2] = this._ecran(q); pris.push([Math.min(x0, x1), Math.min(y0, y2), Math.abs(x1 - x0), Math.max(y1, y0) - Math.min(y0, y2)]); } /* les noms ne cachent pas les lampes */
    const tr2 = (h, x, y) => { x = Math.round(x * 4) / 4; y = Math.round(y * 4) / 4; if (h.ex !== x || h.ey !== y) { h.ex = x; h.ey = y; h.et.style.transform = `translate3d(${x}px,${y}px,0)`; } };
    const L = [], tetes = [], n0 = this.pose.inc > .5; for (const h of this.h.values()) { if (!h.p || h.frais || h.sort) continue; const tu = this.tir.en && !this.tir.num.has(h.id); if (tu !== !!h.tu) { h.tu = tu; h.et.style.opacity = tu ? 0 : 1; h.et.style.pointerEvents = tu ? 'none' : ''; if (h.trait) h.trait.style.opacity = 0; h.cx = null; h.vuE = false; } if (tu) continue; /* tirage : le nom revient avec le numéro */ const H = h.p.hauteur - (h.p.baisse || 0); q.set(h.x, H + .05, h.z); const [x, y] = this._ecran(q); q.set(h.x, H - .64 * h.p.k, h.z); const [, y2] = this._ecran(q); h.sx = x; h.sy = y; const t = (y2 - y); q.set(h.x, 0, h.z); const [, yp] = this._ecran(q); h.sb = h.pile ? Math.max(y + t * (n0 ? 1.34 : 1.2) + h.hh, h.p.as ? 0 : yp + h.hh * .62) : y; /* appli : le nom est aux pieds, on voit le visage et la tenue */ h.tete = y + t * .5; tetes.push([x - t * .42, y + t * .2, t * .84, t * 1.02, h]); L.push(h); }
    // on ne recalcule les places que 8 fois par seconde, puis on glisse vers elles
    this.recal = (this.recal ?? 0) - dt; if (this.recal <= 0 || L.some(h => h.cx == null)) { this.recal = .06; L.sort((a, b) => (b === this.sel) - (a === this.sel) || b.sy - a.sy);
      const coupe = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
      for (const h of L) { let best = null, bc = 1e9; const w = h.w, H = h.hh, essai = (dx, dy) => { const x = borne(h.sx - w / 2 + dx, 2, W - w - 2), y = borne(h.sb - H + dy, 2, U - H - 2), r = [x - 1.5, y - 1.5, w + 3, H + 3]; let c = Math.abs(dx) * .75 + Math.abs(dy) + Math.min(Math.hypot(dx - (h.cx ?? 0), dy - (h.cy ?? 0)) * 1.2, 12 + H); if (c >= bc) return; for (const p of pris) { const k = coupe(r, p); if (k > 0) { c += 4000 + k * 10; if (c >= bc) return; } } for (const t of tetes) { const k = coupe(r, t); if (k > 0) c += (t[4] === h ? 1.3 : h.pile ? .5 : .32) * k / Math.max(4, H * .5); } if (c < bc) { bc = c; best = [dx, dy, r]; } };
        if (h.cx != null) essai(h.cx, h.cy); for (let k = 0; k < 40; k++) { const dy = -k * (H * .38); for (const dx of [0, -w * .3, w * .3, -w * .6, w * .6, -w * .95, w * .95]) essai(dx, dy); if (k < 24) for (const dx of [0, -w * .5, w * .5, -w * .9, w * .9]) essai(dx, k * H * .38 + H * .4); if (bc < k * H * .38) break; }
        h.cx = best[0]; h.cy = best[1]; pris.push(best[2]); } }
    const k = 1 - Math.exp(-dt * 30); for (const h of L) { if (h.vuE) { h.dx += (h.cx - h.dx) * k; h.dy += (h.cy - h.dy) * k; } else { h.dx = h.cx ?? 0; h.dy = h.cy ?? 0; h.vuE = true; h.et.style.opacity = 1; } const x = borne(h.sx - h.w / 2 + h.dx, 2, W - h.w - 2), y = borne(h.sb - h.hh + h.dy, 2, U - h.hh - 2); tr2(h, x, y); const loin = !!this.sel && this.sel !== h; if (h.loin !== loin) { h.loin = loin; h.et.style.opacity = loin ? 0 : 1; h.et.style.pointerEvents = loin ? 'none' : ''; }
      // petit trait entre le nom et la tête quand ils sont éloignés
      if (h.trait) { const ax = borne(h.sx, x + 6, x + h.w - 6), haut = y + h.hh < h.sy + 2, ay = haut ? y + h.hh : y, bx = h.sx, by = haut ? h.sy + 3 : h.pile ? h.sb - h.hh : h.sy + 6, l = Math.hypot(bx - ax, by - ay); if (l > (h.pile ? 16 : 9) && !loin) { h.trait.style.opacity = .85; h.trait.style.width = l + 'px'; h.trait.style.transform = `translate3d(${ax}px,${ay}px,0) rotate(${Math.atan2(by - ay, bx - ax)}rad)`; } else if (h.trait.style.opacity !== '0') h.trait.style.opacity = 0; } }
  }

  /* ================= doigts et souris ================= */
  _zone(id) { const z = this.zones.find(z => z.id === id); z.appui = 1; this.vif = performance.now() + 1500; this.o.onZone(id); }
  _chasseur(id) { const h = this.h.get(id); if (!h || h.sort) return; h.appui = .5; if (this.sel !== h) this.choisir(id); this.o.onChasseur(h.d.id, { ...h.d, avatar: h.n }); }
  _gestes() {
    const e = this.el, D = this.doigts = new Map(); let dep = 0, pinc = 0, t0 = 0, sur = null, va = 0, vi = 0, tm = 0;
    const lim = () => { const v = this.vise, z = this.pose0; v.az = borne(v.az, -1.05, .32); v.inc = borne(v.inc, .16, 1.1); v.zoom = borne(v.zoom, .9, 4); v.x = borne(v.x, -4, 4); v.z = borne(v.z, -4, 4.5); };
    e.addEventListener('pointerdown', ev => { if (ev.target.closest('button')) return; D.set(ev.pointerId, [ev.clientX, ev.clientY]); dep = 0; va = vi = 0; tm = t0 = performance.now(); sur = ev.pointerId; try { e.setPointerCapture(ev.pointerId); } catch {} });
    e.addEventListener('pointermove', ev => { const a = D.get(ev.pointerId); if (!a) return; const dx = ev.clientX - a[0], dy = ev.clientY - a[1]; dep += Math.hypot(dx, dy); if (dep > 7) { this.libre = 1; const v = this.vise; if (D.size === 1) { v.az -= dx * .006; v.inc += dy * .005; const t = performance.now(), e = Math.max(4, t - tm), k = Math.min(1, e / 40); tm = t; va += (-dx * .006 / e - va) * k; vi += (dy * .005 / e - vi) * k; } else { const [p, q] = [...D.values()], av = Math.hypot(p[0] - q[0], p[1] - q[1]); a[0] = ev.clientX; a[1] = ev.clientY; const ap = Math.hypot(p[0] - q[0], p[1] - q[1]); v.zoom *= ap / Math.max(20, av); const m = this.dist / this.pose.zoom * .46 / this.u * .5, az = this.pose.az; v.x -= (Math.cos(az) * dx + Math.sin(az) * dy * 1.3) * m; v.z -= (-Math.sin(az) * dx + Math.cos(az) * dy * 1.3) * m; } lim(); } a[0] = ev.clientX; a[1] = ev.clientY; });
    const fin = ev => { if (!D.delete(ev.pointerId)) return; this.vif = performance.now() + 900; if (!D.size && dep > 7 && this.libre && this.o.animer && performance.now() - tm < 70) { /* la vue glisse un peu après le doigt */ this.vise.az += borne(va * 140, -.5, .5); this.vise.inc += borne(vi * 140, -.25, .25); lim(); } va = vi = 0; if (ev.type === 'pointerup' && dep < 8 && performance.now() - t0 < 600 && !D.size) { const b = e.getBoundingClientRect(); this._touche(ev.clientX - b.left, ev.clientY - b.top); } };
    e.addEventListener('pointerup', fin); e.addEventListener('pointercancel', fin);
    e.addEventListener('wheel', ev => { ev.preventDefault(); this.libre = 1; this.vise.zoom *= Math.exp(-ev.deltaY * .0012); lim(); this.vif = performance.now() + 900; }, { passive: false });
    e.addEventListener('dblclick', ev => { if (!ev.target.closest('button')) this.choisir(null); });
  }
  _touche(x, y) {
    if (y > this.u) return; if (this.bande) { const e = this._beteVise(x, y); if (e && !this.bande.part) return this._suivre(e); if (this.suivi) return this._lacher(); } const q = new V3(); let b = null, bd = 1e9; for (const h of this.h.values()) { if (!h.p || h.frais || h.sort) continue; q.set(h.x, h.p.hauteur - (h.p.baisse || 0), h.z); const [ax, ay] = this._ecran(q); q.set(h.x, 0, h.z); const [, by] = this._ecran(q); const l = Math.max(14, (by - ay) * .26); if (x > ax - l && x < ax + l && y > ay - 6 && y < by + 6) { const d = Math.abs(x - ax) / l - by * .004; if (d < bd) { bd = d; b = h; } } }
    if (b) return this._chasseur(b.id);
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.hh * 2), this.cam); let z = null, zd = 1e9; for (const k of this.zones) { if (k.cache) continue; const p = ray.ray.intersectBox(k.boite, q); if (p) { const d = p.distanceTo(this.cam.position); if (d < zd) { zd = d; z = k; } } } if (z) return this._zone(z.id);
    const c = this._chienVise(x, y); if (c) { this.meute.toucher(c); this.son.jouer('chien'); this.vif = performance.now() + 2500; if (!this.sel) return; }
    if (this.sel) this.choisir(null); this.o.onVide();
  }
}
