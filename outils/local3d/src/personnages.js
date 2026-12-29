// Personnages 3D : modelage à la demande, squelette, animations et portraits.
import * as THREE from './vendor/three.module.min.js';
import { matiere } from './matiere.js';
import { modeler } from './modelage.js';
import { HT } from './tete.js';
import { ART } from './corps.js';
import { LUMIERE } from './ambiance.js';
import { matieres, reglagesVisage } from './modeles.js';
import { modele, cle as clePerso, base as numeroBase, sansArme } from './recette.js';
import { chargerFini, matieresFini } from './fini.js';
import { chargerGravure, forger, matiereArme, bretelle, poseDos, poseMains, serrer } from './carabines.js';

/** Chasseurs sculptés sur ordinateur : numéro → [tenue, tête]. Les autres sont modelés par le téléphone. */
export const FINIS = { 1: ['p01'], 2: ['p02'], 3: ['p03'], 4: ['p04'], 5: ['p05'], 6: ['p06'], 7: ['p07'], 8: ['p08', '08'], 9: ['p09'], 10: ['p10'], 11: ['p11'], 12: ['p12'], 13: ['p13'], 14: ['p14', '14'], 15: ['p15'], 16: ['p16'], 17: ['p17'], 18: ['p18'], 19: ['p19'], 20: ['p20', '20'], 21: ['p21'], 22: ['p22'], 23: ['p23', '23'], 24: ['p24', '24'], 25: ['p25'], 26: ['p26'], 27: ['p27', '27'], 28: ['p28'], 29: ['p29'], 30: ['p30'], 31: ['p31', '31'], 32: ['p32'], 33: ['p33'], 34: ['p34'], 35: ['p35'], 36: ['p36', '36'], 37: ['p37'], 38: ['p38', '38'], 39: ['p39'], 40: ['p40'] };
/** Un chasseur personnalisé garde sa propre forme */
const sculpte = n => typeof n === 'number' || String(sansArme(n)) === String(numeroBase(n)) ? FINIS[numeroBase(n)] : null;
const borne = (v, a, b) => Math.min(b, Math.max(a, v)), { sin, cos, abs, PI } = Math;
const numero = n => clePerso(n) || 1;
/** Rend la main au téléphone entre deux personnages, pour que l'image reste fluide. */
/* appli : modelages gardés d'une ouverture à l'autre du local (40 au plus) */
const RESERVE = new Map(), garder = (cle, f) => { RESERVE.delete(cle); RESERVE.set(cle, f); if (RESERVE.size > 40) RESERVE.delete(RESERVE.keys().next().value); return f; };
let depuis = 0, part = 90; /* appli : par groupes de 90 ms de travail, tout le monde arrive plus vite */
const souffler = async () => { const t = performance.now(); if (t - depuis < part) return; if (t - depuis < 4000) await new Promise(ok => setTimeout(ok, 0)); depuis = performance.now(); part = Math.min(400, Math.max(90, (depuis - t) * 2)); /* téléphone lent : de plus gros groupes */ };

/** Un ou deux ateliers en arrière-plan. S'ils ne démarrent pas (vieux téléphone), le modelage se fait dans la page. */
class Ateliers {
  constructor(base) {
    this.att = new Map(); this.no = 0; this.w = []; this.tour = 0; if (typeof Worker !== 'function') return;
    for (let i = 0; i < Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)); i++) try {
      const w = new Worker(new URL('atelier.js', base), { type: 'module' }); w.sert = false; this.w.push(w);
      w.onmessage = e => { const { id, r, erreur, pret } = e.data; if (pret) { w.sert = true; return; } const a = this.att.get(id); if (!a) return; this.att.delete(id); erreur ? a.ko(erreur) : a.ok(r); };
      w.onerror = e => { e.preventDefault?.(); this.w = this.w.filter(x => x !== w); w.terminate(); for (const [id, a] of this.att) if (a.w === w) { this.att.delete(id); a.ko('atelier'); } };
    } catch { /* pas d'atelier : on modèle dans la page */ }
  }
  modeler(n, q) {
    const page = async () => { await souffler(); return modeler(n, q); }; if (!this.w.length) return page(); const w = this.w[this.tour++ % this.w.length];
    return new Promise((ok, ko) => { const id = ++this.no; this.att.set(id, { ok, ko, w }); w.postMessage({ id, n, q }); if (!w.sert) setTimeout(() => { if (!w.sert && this.att.delete(id)) ko('atelier muet'); }, 4000); }).catch(page);
  }
  fermer() { this.ferme = true; for (const w of this.w) w.terminate(); this.w = []; this.att.clear(); }
}
const PAR = { position: 3, normal: 4, uv: 2, mv: 2, skinIndex: 4, skinWeight: 4, zo: 4 };
function forme(n, r) {
  const g = new THREE.BufferGeometry(); for (const k in PAR) g.setAttribute(k, new THREE.BufferAttribute(r.d[k], PAR[k], k === 'normal' || k === 'skinWeight')); g.setIndex(new THREE.BufferAttribute(r.d.index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.3); return { v: modele(n), n, haut: r.haut, yeux: r.yeux, g };
}

export class Personnages {
  /** rendu : le WebGLRenderer, utile seulement pour portrait() */
  constructor(base, rendu = null) { this.base = base; this.niveau = 0; this.rendu = rendu; this.finesse = .62; this.fin = 1.2; this.tete = 1; this.leve = 0; this.formes = new Map(); this.ateliers = new Ateliers(base); }

  modeler(n, q) { return forme(n, modeler(n, q)); }
  /** Une même forme ne se calcule qu'une fois ; elle est jetée quand plus personne ne la porte. */
  async creer(n, q = this.finesse) {
    n = numero(n); const S = sculpte(n); if (S) try { const F = await chargerFini(this.base, S[0], S[1], this.niveau); return new Perso({ ...F, fini: true, n }, () => { F.g.dispose(); F.lacher(); }, 1, this.leve * .5, n); } catch (e) { console.warn('chasseur sculpté', e); }
    const { f, cle } = this._forme(n, q); f.usages++; const F = await f.p;
    return new Perso(F, () => { if (--f.usages <= 0) { F.g.dispose(); if (this.formes.get(cle) === f) this.formes.delete(cle); } }, this.tete, this.leve, n);
  }
  /** Commence à modeler avant qu'on en ait besoin, pendant que le décor se charge. */
  preparer(n, q = this.finesse) { if (sculpte(numero(n))) return; this._forme(numero(n), q).f.p.catch(() => {}); }
  _forme(n, q) {
    const nu = sansArme(n), cle = nu + '/' + q; let f = this.formes.get(cle); if (!f) { f = { usages: 0, p: (RESERVE.has(cle) ? Promise.resolve(RESERVE.get(cle)) : this.ateliers.modeler(nu, q)).then(r => (f.f = forme(nu, garder(cle, r)))) }; this.formes.set(cle, f); } return { f, cle };
  }

  /** Image fixe, fond transparent : tête et épaules, « buste », « visage » ou en pied. finesse : 1 = le plus détaillé. */
  /** geste (v548) : « content » (deux bras levés, bouche ouverte) ou « place » (un bras levé), pour la figurine en pied. */
  async portrait(n, px = 256, pied = false, finesse = 1.8, geste = '') {
    n = numero(n); const dos = pied === 'dos', pieds = pied === 'pieds', buste = pied === 'buste' || dos, visage = pied === 'visage', face = pied === 'face', fini = sculpte(n) && await this.creer(n).catch(() => null), f0 = fini ? null : await this.ateliers.modeler(sansArme(n), finesse); if (this.ateliers.ferme) return ''; if (buste || visage || pieds || face) pied = false;
    const r = this.rendu, p = fini || new Perso(forme(n, f0), () => p.mesh.geometry.dispose(), pied ? 1.2 : 1), q = px * (px > 200 ? 3 : 2), rt = new THREE.WebGLRenderTarget(q, q, { colorSpace: THREE.SRGBColorSpace }), s = new THREE.Scene(); if (pied && p.v.arme) await chargerGravure(), p.porterArme(forger(p.v.arme, .8), matiereArme()); p.figer(); if (geste) p.lever(geste); p.groupe.rotation.y = face ? 0 : pied ? -.25 : dos ? 2.55 : pieds ? -.55 : -.30; s.add(p.groupe);
    const h = pieds ? .46 : pied ? p.hauteur + (geste ? .30 : .10) : buste ? .98 : visage ? .42 : .62, y = pieds ? .19 : pied ? p.hauteur / 2 + (geste ? .10 : 0) : visage ? HT[1] * (p.v.taille || 1) - .035 : p.hauteur + .018 - h / 2, c = new THREE.PerspectiveCamera(12, 1, .5, 30), d = h / 2 / Math.tan(6 * PI / 180); const x0 = visage ? -.045 : 0; c.position.set(x0, y + d * .06, d); c.lookAt(x0, y, 0); s.updateMatrixWorld(true);
    const av = r.getRenderTarget(), coul = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); const lu = LUMIERE.value.clone(); LUMIERE.value.set(1, 1, 1); r.render(s, c); LUMIERE.value.copy(lu); if (p.arme) { p.arme.geometry.dispose(); p.arme.material.dispose(); } const o = new Uint8Array(q * q * 4); r.readRenderTargetPixels(rt, 0, 0, q, q, o); r.setRenderTarget(av); r.setClearColor(coul, al); rt.dispose(); p.liberer();
    const g = document.createElement('canvas'), f = document.createElement('canvas'); g.width = g.height = q; f.width = f.height = px; g.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.buffer), q, q), 0, 0);
    const x = f.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(0, px); x.scale(1, -1); x.drawImage(g, 0, 0, px, px); const u = f.toDataURL('image/webp', .88); return u.startsWith('data:image/webp') ? u : f.toDataURL('image/png');
  }
  /** Modelage plus fin pour le chasseur que l'on regarde de près. */
  async affiner(p) {
    if (p.fini || p.simple || p.affine) return; const t = p.affine = {}; const r = await this.ateliers.modeler(sansArme(p.n), this.fin).catch(() => null); if (p.affine !== t || !r || !p.jeter || this.ateliers.ferme) return; p.simple = p.mesh.geometry; p.mesh.geometry = forme(p.n, r).g;
  }
  vider() { this.ateliers.fermer(); for (const f of this.formes.values()) f.f?.g.dispose(); this.formes.clear(); }
}

/* Poses de repos : [bras droit de l'image, l'autre] ; chaque bras = [avant, écart, coude avant, coude vers le corps, main] */
const LIBRE = [0, .05, -.16, 0, 0], HANCHE = [.30, .74, -.40, -1.50, .5], POCHE = [.22, .34, -.42, -.62, 0], DOS = [.50, .22, .30, -.85, 0];
const POSES = { libre: [LIBRE, LIBRE], hanche: [HANCHE, LIBRE], hanches: [HANCHE, HANCHE], poches: [POCHE, POCHE], dos: [DOS, DOS], croises: [[-.62, .16, -1.28, -1.16, 0], [-.50, .16, -1.12, -1.22, 0]] };
const mel = (a, b, k) => a + (b - a) * k, pal2 = (a, b, v) => { v = borne((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }; let TASSE = null, CARTES = null;

class Perso {
  /** tete : grosseur de la tête ; leve : menton et regard relevés, quand la caméra est en hauteur */
  constructor(f, jeter, tete = 1, leve = 0, n = f.n) {
    const v = modele(n), { m: mat, u } = f.fini ? matieresFini(f.maps) : matiere(matieres(v), { axe: f.yeux, ...reglagesVisage(v) }), os = [], b = (p, A, P) => { const o = new THREE.Bone(); o.position.set(A[0] - P[0], A[1] - P[1], A[2] - P[2]); p?.add(o); os.push(o); return o; }, O = [0, 0, 0], T = [0, .66, 0], C = [0, HT[1] - .19, -.01], mi = A => [-A[0], A[1], A[2]];
    const { epaule: E, coude: K, poignet: W, hanche: H, genou: G, cheville: X } = ART, rac = b(null, O, O), tor = b(rac, T, O), tet = b(tor, C, T), bras = m => { const x = b(tor, m(E), T), y = b(x, m(K), m(E)); return [x, y, b(y, m(W), m(K))]; }, jambe = m => { const x = b(rac, m(H), O), y = b(x, m(G), m(H)); return [x, y, b(y, m(X), m(G))]; };
    const id = A => A, D = bras(id), Q = bras(mi), J = jambe(id), L = jambe(mi), chv = b(tet, [0, HT[1] - .12, -.03], C);
    this.o = { rac, tor, tet, chv }; this.bras = [D, Q]; this.jambes = [J, L]; this.pose = POSES[v.pose] || POSES.libre; this.n = n; this.v = v; this.u = u; this.jeter = jeter; this.fini = !!f.fini;
    const s = this.mesh = new THREE.SkinnedMesh(f.g, mat); s.boundingSphere = f.g.boundingSphere; s.add(rac); s.bind(new THREE.Skeleton(os)); this.groupe = new THREE.Group(); this.groupe.add(s);
    const ta = v.taille || 1, ca = v.carrure || 1; s.scale.set(ta * ca, ta, ta * ca); this.tq = tete; this.tl = tete / ca ** .8; this.leve = leve; this.hauteur = (C[1] + (f.haut - C[1]) * tete) * ta; this.hanche = (numeroBase(f.n) % 2 ? 1 : -1) * (.030 + .012 * (numeroBase(f.n) * 7 % 5) / 4); this.phase = Math.random() * 9; this.marche = 0; this.cligne = 1 + Math.random() * 4; this.regard = 0; this.regardVoulu = 0; this.prochainRegard = Math.random() * 5; this.ox = 0; this.oy = 0; this.oxv = 0; this.oyv = 0; this.prochainOeil = Math.random() * 2; this.repos = 1; this.geste = null; this.tg = 0; this.pas = 0; this.chx = 0;
  }
  /** v548 : pose fixe d'un personnage qui réagit. Le visage modelé ne change pas : seuls les bras, la tête, les sourcils et la bouche bougent. */
  lever(g) { const c = g === 'content', P = c ? [[-.40, 2.30, -.30, .30, .4], [-.40, 2.30, -.30, .30, .4]] : [null, [-.20, 2.45, -.12, .30, 1.35]];
    this.bras.forEach(([a, b, d], i) => { const q = P[i], s = i ? -1 : 1; if (!q) return; a.rotation.set(q[0], 0, q[1] * s); b.rotation.set(q[2], 0, q[3] * s); d.rotation.set(0, q[4] * s, 0); }); this.o.tet.rotation.set(c ? -.10 : -.03, 0, c ? .05 : .06); this.u.sourcils.value = c ? .010 : .007; this.u.parle.value = c ? .016 : 0; }
  figer() { this.repos = 1; this.phase = 0; this.regard = this.regardVoulu = 0; this.prochainRegard = 9; this.animer(0, 0, 0); this.o.tet.rotation.set(0, 0, 0); this.o.tor.rotation.set(0, 0, 0); this.u.oeil.value = 0; this.u.regard.value.x = .06; this.u.regard.value.y = 0; }
  /** Installé à table : reste assis et garde les gestes du haut du corps. h : hauteur du siège, 0 pour se lever. */
  asseoir(h) { this.banc = h || 0; if (h) this.siege = h; }
  jouer(nom, duree = 1.2) { if (this.banc && nom === 'saut') nom = 'bravo'; this.geste = nom; this.tg = 0; this.dg = duree; }

  /** v : vitesse en m/s */
  animer(dt, t, v) {
    const o = this.o, tt = t + this.phase; this.marche += ((v > .05 ? 1 : 0) - this.marche) * Math.min(1, dt * 9);
    const m = this.marche, r = 1 - m; this.pas += dt * v * 5.4; const S = sin(this.pas), C = cos(this.pas), resp = sin(tt * 1.9);
    // marche de dessin animé : genoux qui plient, talon puis pointe, corps qui rebondit
    const A = .60 * m, j = [S * A, -S * A], ge = [Math.max(0, C) * 1.10 * m, Math.max(0, -C) * 1.10 * m];
    let py = abs(C) * .040 * m, rz = -C * .045 * m, ry = S * .11 * m, rx = .07 * m, tx = -.05 * m + sin(tt * 1.1) * .018 * r, tz = C * .03 * m + sin(tt * .53) * .035 * r, ech = 1 + resp * .008 * r, souci = 0, U0 = 0;
    const w = sin(tt * .62) * r; rz += w * .020; const dx = w * .012;
    // yeux et tête : l'œil part avant la tête
    this.prochainRegard -= dt; if (this.prochainRegard < 0) { this.regardVoulu = Math.random() < .35 ? 0 : (Math.random() - .5) * .95; this.prochainRegard = 1.6 + Math.random() * 4; this.oxv = borne((this.regardVoulu - this.regard) * .45, -.26, .26); this.prochainOeil = .5; }
    this.prochainOeil -= dt; if (this.prochainOeil < 0) { this.oxv = (Math.random() - .5) * .22; this.oyv = (Math.random() - .6) * .14; this.prochainOeil = .7 + Math.random() * 2; }
    this.ox += (this.oxv - this.ox) * Math.min(1, dt * 18); this.oy += (this.oyv - this.oy) * Math.min(1, dt * 18); this.regard += ((m > .5 ? 0 : this.regardVoulu) - this.regard) * Math.min(1, dt * 4.5); let tyaw = this.regard, plat = 0, bouche = 0; if (this.attention != null) { this.vt = (this.vt ?? 0) + (this.attention + this.regard * .25 - (this.vt ?? 0)) * Math.min(1, dt * 5); tyaw = this.vt; } else if (this.vt) { this.vt *= 1 - Math.min(1, dt * 5); if (abs(this.vt) < .01) this.vt = 0; tyaw += this.vt; }
    let g = 0, k = 0; if (this.geste) { this.tg += dt; k = this.tg / this.dg; if (k >= 1) this.geste = null; else g = this.dg > 3 ? borne(Math.min(this.tg, this.dg - this.tg) / .55, 0, 1) ** 2 * (3 - 2 * borne(Math.min(this.tg, this.dg - this.tg) / .55, 0, 1)) : Math.min(1, sin(PI * k) * 1.25); }
    // au repos, chacun garde sa pose ; il la quitte pour marcher ou faire un geste
    const G = this.geste, libre = m > .15 || this.banc || (G && !['oui', 'salut', 'ecoute', 'rire'].includes(G)) || this.tasse; this.repos += ((libre ? 0 : 1) - this.repos) * Math.min(1, dt * 7); const rp = this.repos * this.repos * (3 - 2 * this.repos);
    const B = [0, 1].map(i => { const P = this.pose[i].map((x, l) => mel(LIBRE[l], x, rp)), q = i ? S : -S; return { x: P[0] - q * .62 * m * (1), z: P[1] + resp * .018 * r, cx: P[2] - .38 * m, cz: P[3], my: P[4], mz: 0, w: 0 }; });
    B[0].x += sin(tt * .8 + 1) * .04 * r * (1 - rp * .7); B[1].x += sin(tt * .9) * .04 * r * (1 - rp * .7);
    const vers = (a, c) => { for (const l in c) a[l] = mel(a[l], c[l], g); };
    if (this.tasse && G !== 'boit') { const q = Math.min(1, this.tt = (this.tt ?? 0) + dt * 4); for (const [l, x] of [['x', -.42], ['z', .12], ['cx', -1.32], ['cz', -.30], ['my', 0]]) B[0][l] = mel(B[0][l], x, q); }
    const as = this.as = borne((this.as || 0) + (this.banc ? 1 : -1) * dt * 2.6, 0, 1), sa = as * as * (3 - 2 * as);
    if (!sa) this.baisse = 0; else { const K = (this.k || 1) * (this.v.taille || 1), hy = (this.siege + .075) / K, a = Math.acos(borne((hy - .355) / .28, -.25, .95)); j[0] = mel(j[0], a, sa); j[1] = mel(j[1], a, sa); ge[0] = mel(ge[0], a, sa); ge[1] = mel(ge[1], a, sa); py = mel(py, hy - .635, sa); this.baisse = Math.max(0, .635 - hy) * K * sa; rx += .07 * sa; tx -= .05 * sa;
      B.forEach((b, i) => { for (const [l, x] of [['x', -.50 + .03 * sin(tt * .7 + i * 2)], ['z', .20], ['cx', -.98], ['cz', -.38], ['my', 0]]) b[l] = mel(b[l], x, sa); }); if (this.tasse) { B[0].x = mel(B[0].x, -.52, sa); B[0].cx = mel(B[0].cx, -1.05, sa); B[0].cz = mel(B[0].cz, -.18, sa); } }
    if (G === 'bravo') { const f = sin(tt * 9); vers(B[0], { x: -.5, z: 2.05 + f * .14, cx: -.35, cz: .25 }); vers(B[1], { x: -.5, z: 2.05 - f * .14, cx: -.35, cz: .25 }); py += abs(f) * .012 * g; souci = .010 * g; bouche = g * .8; }
    else if (G === 'trinque') { const q = pal2(.10, .38, k) * (1 - pal2(.62, .86, k)), c = Math.exp(-(((k - .42) / .05) ** 2)); vers(B[0], { x: -1.72 - .16 * c, z: .14, cx: -.52, cz: -.16 }); vers(B[1], { x: -.5 });  tx -= .07 * q; bouche = g * (.5 + .4 * sin(tt * 8)); souci = .008 * g; }
    else if (G === 'cartes') { const p = sin(this.tg * .9 + this.phase), pose = pal2(.72, .98, p); vers(B[1], { x: -.62, z: .14, cx: -1.42, cz: -.42, my: 0 }); vers(B[0], { x: -.62 - .42 * pose, z: .12, cx: -1.30 + .62 * pose, cz: -.40 + .22 * pose, my: 0 }); tx += (.16 - .14 * pose) * g; tyaw = mel(tyaw, .10 * p, g * .7); souci = -.002 * g; }
    else if (G === 'mange') { const q = .5 + .5 * sin(this.tg * 2.4); vers(B[1], { x: -.62 - .36 * q, z: .14, cx: -.95 - .85 * q, cz: -.36 }); tx += .05 * g * q; bouche = g * (q < .35 ? .35 + .35 * sin(tt * 14) : 0); }
    else if (G === 'saut') { const h = abs(sin(k * PI * 2)); py += h * .15; ech *= 1 + .05 * h - .04 * (1 - h) * g; for (const a of B) vers(a, { x: -.4 * h, z: .25 + 1.5 * h, cx: -.5, cz: .2 }); souci = .010 * g; const f = .5 * (1 - h) * g; ge[0] += f; ge[1] += f; j[0] += f * .5; j[1] += f * .5; py -= f * .05; }
    else if (G === 'salut') { vers(B[1], { x: -.25, z: 2.28, cx: -.15, cz: .62 + sin(tt * 12) * .30, my: 1.35 }); tz += .07 * g; tx -= .04 * g; souci = .009 * g; tyaw *= 1 - g; }
    else if (G === 'oui') { tx += sin(this.tg * 11) * .15 * g; souci = .004 * g; }
    else if (G === 'penche') { rx += .30 * g; tx += .10 * g; vers(B[0], { x: -.95, cx: -.55, z: .06, cz: -.2 }); vers(B[1], { x: -.55, cx: -.6, z: .08, cz: -.2 }); }
    else if (G === 'montre') { vers(B[0], { x: -1.55 + sin(tt * 3) * .07, z: .18, cx: -.10, cz: 0 }); tx -= .06 * g; tyaw = mel(tyaw, sin(tt * 1.4) * .25, g); souci = .006 * g; }
    else if (G === 'designe') { vers(B[1], { x: -.30, z: 1.42 + sin(tt * 2.6) * .05, cx: -.10, cz: .10 + sin(tt * 2.6) * .07, my: .2 }); vers(B[0], { x: -.35, z: .20, cx: -.95 + .15 * sin(tt * 3.1), cz: -.15 }); tyaw = mel(tyaw, sin(tt * 1.1) > .2 ? -.65 : .1, g * .9); bouche = g * Math.max(0, .35 + .65 * sin(tt * 12) * sin(tt * 4.9)); souci = .007 * g; }
    else if (G === 'chauffe') { rx += .10 * g; const f = sin(tt * 9) * .06; vers(B[0], { x: -1.0 + f, cx: -.55, z: -.05, cz: -.25 }); vers(B[1], { x: -1.0 - f, cx: -.55, z: -.05, cz: -.25 }); }
    else if (G === 'parle') { const a = sin(tt * 2.3), c = sin(tt * 3.7 + 1), e = .5 + .5 * sin(tt * .9); if (!this.tasse) vers(B[0], { x: -.42 - .22 * a * e, z: .14 + .10 * c, cx: -1.15 - .30 * c, cz: -.10 + .30 * a, my: .5 * a }); if (this.v.pose !== 'poches') vers(B[1], { x: -.30 + .18 * c * (1 - e), z: .12, cx: -.95 + .28 * a, cz: .12 * c }); tx += (.05 * sin(tt * 3.1) - .02) * g; tz += .05 * sin(tt * 1.7) * g; bouche = g * Math.max(0, .35 + .65 * sin(tt * 13) * sin(tt * 5.3 + .5)); souci = .006 * g * (.5 + .5 * c); }
    else if (G === 'ecoute') { const h = sin(this.tg * .9) > .35 ? 1 : 0; tx += sin(this.tg * 8) * .08 * g * h; tz += .07 * g * sin(tt * .6); souci = .003 * g; }
    else if (G === 'rire') { const h = sin(this.tg * 21); tx -= .16 * g; py += abs(h) * .010 * g; rx -= .05 * g; ech *= 1 + .012 * h * g; bouche = g * (.75 + .25 * h); souci = .008 * g; U0 = .45 * g; }
    else if (G === 'assis') { const K = (this.k || 1) * (this.v.taille || 1), hy = (this.siege + .075) / K, a = Math.acos(borne((hy - .355) / .28, -.25, .95)); j[0] = j[1] = a * g; ge[0] = ge[1] = a * g; py = mel(py, hy - .635, g); rx += .05 * g; if (!this.tasse) vers(B[0], { x: -.50, z: .10, cx: -.62, cz: -.12, my: 0 }); vers(B[1], { x: -.50, z: .10, cx: -.62, cz: -.12, my: 0 }); }
    else if (G === 'caresse') { const f = sin(tt * 4.2); j[0] = 1.45 * g; ge[0] = 2.05 * g; j[1] = 1.10 * g; ge[1] = 1.95 * g; plat = g; py -= .275 * g; rx += .34 * g; tx += .02 * g; vers(B[0], { x: -1.05 + .14 * f, z: .02, cx: -.35 - .10 * f, cz: -.25, my: 0 }); vers(B[1], { x: -.75, z: .10, cx: -.75, cz: -.2, my: 0 }); souci = .006 * g; }
    else if (G === 'sert') { rx += .16 * g; tx += .10 * g; const q = sin(this.tg * 1.6); vers(B[0], { x: -.85, cx: -.65, z: .04, cz: -.1 }); vers(B[1], { x: -.95 - .15 * q, cx: -.75 + .15 * q, z: .08, cz: -.35, my: .3 * q }); }
    else if (G === 'boit') { const q = .72 + .28 * sin(this.tg * 2.2); vers(B[0], { x: -1.05 * q, z: .16, cx: -1.65 * q, cz: -.35 }); tx -= .10 * g * q; }
    o.rac.position.set(dx, py, 0); o.rac.rotation.y = ry * .4; o.tor.rotation.set(rx, ry, rz); o.tor.scale.set(1, ech, 1); o.tet.rotation.set(tx - this.leve, tyaw - ry * .8, tz - rz * .6); o.tet.scale.set(this.tl, this.tq / ech, this.tl);
    { const h = r * (1 - sa) * (1 - g * (plat || G === 'assis' ? 1 : 0)), d = this.hanche * h; o.rac.rotation.z = d; o.tor.rotation.z -= d * 1.7; o.tet.rotation.z += d * .5; this.jambes.forEach(([a, c, f], i) => { const s = i ? -1 : 1, plie = Math.max(0, d * s) * 4.2; a.rotation.set(-j[i] - plie * .55, 0, s * .055 * h - d); c.rotation.x = ge[i] + plie; f.rotation.set(-(ge[i] - j[i]) * mel(.55, 1, plat) - plie * .45, 0, -s * .055 * h); }); }   // au repos : pieds écartés, poids sur une jambe
    this.bras.forEach(([a, c, d], i) => { const q = B[i], s = i ? -1 : 1; a.rotation.set(q.x, 0, q.z * s); c.rotation.set(q.cx, 0, q.cz * s); d.rotation.set(0, q.my * s, 0); });
    if (this.prise) this._tenir();
    if (this.tasse) this.tasse.rotation.set(-(B[0].x + B[0].cx) - rx - (G === 'boit' ? .55 * g : 0), 0, (B[0].z * .4));
    this.chx += ((m * (.16 + abs(C) * .12)) - this.chx) * Math.min(1, dt * 6); o.chv.rotation.set(this.chx, 0, -tz * .8 + sin(tt * 1.3) * .015 - tyaw * .05);
    this.cligne -= dt; if (this.cligne < 0) this.cligne = 2 + Math.random() * 4.5; const U = this.u; U.oeil.value = Math.max(U0, this.cligne < .17 ? sin(this.cligne / .17 * PI) : 0); U.parle.value += (bouche * .024 - U.parle.value) * Math.min(1, dt * 22); U.regard.value.x = this.ox; U.regard.value.y = this.oy + this.leve * .75; U.sourcils.value = souci + this.leve * .065;
  }
  /** Porte son arme dans le dos, bretelle en travers de la poitrine, ou la pose. */
  porterArme(geo, mat) {
    this._poserArme(); if (!geo) return; const a = this.arme = new THREE.Mesh(geo, mat), T = this.o.tor.position, m = poseDos(this.mesh.geometry, T); a.matrixAutoUpdate = false; a.matrix.copy(m); this.o.tor.add(a); const s = this.sangle = new THREE.Mesh(bretelle(this.mesh.geometry, T, m), mat); this.o.tor.add(s); this._ombrerArme();
  }
  /** Tient sa carabine devant lui, canon vers le haut. a : { m, b, v } */
  tenirArme(geo, mat, a) {
    this._poserArme(); if (!geo) return; const p = this.prise = poseMains(this.mesh.geometry, this.o.tor.position, a, this.v.sexe === 'f' ? .9 : 1), o = this.arme = new THREE.Mesh(geo, mat); o.matrixAutoUpdate = false; o.matrix.copy(p.m); this.o.tor.add(o); this.ouverte = this.mesh.geometry; this.mesh.geometry = serrer(this.ouverte); this._ombrerArme();
  }
  /** L'arme fait de l'ombre sur le vêtement : on donne sa place à la matière juste avant de dessiner. */
  _ombrerArme() { const { armeA: A, armeB: B } = this.u, v = new THREE.Vector3(), e = .90 * (this.v.taille || 1); this.mesh.onBeforeRender = () => { if (!this.arme) return; const m = this.arme.matrixWorld; v.set(-.33, -.082, 0).applyMatrix4(m); A.value.set(v.x, v.y, v.z, .044 * e); v.set(.60, 0, 0).applyMatrix4(m); B.value.set(v.x, v.y, v.z, .011 * e); }; }
  _poserArme() { this.mesh.onBeforeRender = () => {}; this.u.armeA.value.w = 0; this.arme?.removeFromParent(); this.arme = null; if (this.sangle) { this.sangle.removeFromParent(); this.sangle.geometry.dispose(); this.sangle = null; } if (this.ouverte) { this.mesh.geometry.dispose(); this.mesh.geometry = this.ouverte; this.ouverte = null; } this.prise = null; }
  /** Les deux bras rejoignent la carabine : l'épaule et le coude se plient d'eux-mêmes. */
  _tenir() { this.prise.bras.forEach((q, i) => this.bras[i].forEach((o, k) => o.quaternion.copy(q[k]))); }
  /** Met une tasse dans sa main, ou la retire. */
  prendreTasse(oui) {
    if (!!this.tasse === oui) return; if (!oui) { this.tasse.removeFromParent(); this.tasse = null; return; }
    if (!TASSE) { TASSE = new THREE.LatheGeometry([[0, -.034], [.026, -.034], [.030, -.030], [.032, .036], [.028, .036], [.027, .022], [0, .022]].map(p => new THREE.Vector2(...p)), 14); const y = TASSE.attributes.position, c = []; for (let i = 0; i < y.count; i++) { const b = y.getY(i), r = Math.hypot(y.getX(i), y.getZ(i)), l = .78 + .22 * y.getX(i) / .032; c.push(...(b > .01 && b < .03 && r < .0275 ? [.10, .045, .02] : [.80 * l, .74 * l, .62 * l])); } TASSE.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
    this.tasse = new THREE.Mesh(TASSE, new THREE.MeshBasicMaterial({ vertexColors: true })); this.tasse.position.set(-.012, -.062, .030); this.tasse.scale.setScalar(1.15); this.tt = 0; this.bras[0][2].add(this.tasse);
  }
  /** Un éventail de cartes dans l'autre main. */
  prendreCartes(oui) {
    if (!!this.cartes === oui) return; if (!oui) { this.cartes.removeFromParent(); this.cartes = null; return; }
    if (!CARTES) { const p = [], c = [], ix = [], r = [.62, .13, .11], b = [.96, .94, .88]; for (let i = 0; i < 4; i++) for (const [f, t] of [[0, b], [1, r]]) { const a = (i - 1.5) * .26, n = p.length / 3; for (const [x, y] of [[-.026, 0], [.026, 0], [.026, .078], [-.026, .078]]) { p.push(x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a), i * .0025 + (f ? .0012 : 0)); c.push(...t.map(v => v * (.86 + i * .045))); } f ? ix.push(n, n + 1, n + 2, n, n + 2, n + 3) : ix.push(n, n + 2, n + 1, n, n + 3, n + 2); } CARTES = new THREE.BufferGeometry(); CARTES.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); CARTES.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); CARTES.setIndex(ix); }
    this.cartes = new THREE.Mesh(CARTES, new THREE.MeshBasicMaterial({ vertexColors: true })); this.cartes.position.set(0, -.075, .02); this.cartes.rotation.set(1.9, 0, 0); this.cartes.scale.setScalar(1.35); this.bras[1][2].add(this.cartes);
  }
  simplifier() { this.affine = null; if (!this.simple) return; this.mesh.geometry.dispose(); this.mesh.geometry = this.simple; this.simple = null; }
  liberer() { this._poserArme(); this.simplifier(); [].concat(this.mesh.material).forEach(m => m.dispose()); this.mesh.skeleton.dispose(); this.jeter?.(); this.jeter = null; }
}
