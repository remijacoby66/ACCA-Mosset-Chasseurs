// Personnages 3D : modelage à la demande, squelette, animations et portraits.
import * as THREE from './vendor/three.module.min.js';
import { Modele } from './forme.js';
import { matiere } from './matiere.js';
import { volumes, modelerTete, barbe, HT } from './tete.js';
import { cheveux, coiffe } from './coiffure.js';
import { habiller, lunettes, casque, ART } from './corps.js';
import { MODELES, matieres, reglagesVisage } from './modeles.js';

const borne = (v, a, b) => Math.min(b, Math.max(a, v)), { sin, cos, abs, PI } = Math;
const numero = n => { n = Math.round(Number(typeof n === 'object' && n ? n.tete : n)); return n >= 1 && n <= 40 ? n : 1; };
/** Rend la main au téléphone entre deux personnages, pour que l'image reste fluide. */
/* appli : modelages gardés d'une ouverture à l'autre du local (40 au plus) */
const RESERVE = new Map(), garder = (cle, f) => { RESERVE.delete(cle); RESERVE.set(cle, f); if (RESERVE.size > 40) RESERVE.delete(RESERVE.keys().next().value); return f; };
let depuis = 0, part = 90; /* appli : par groupes de 90 ms de travail, tout le monde arrive plus vite */
const souffler = async () => { const t = performance.now(); if (t - depuis < part) return; if (t - depuis < 4000) await new Promise(ok => setTimeout(ok, 0)); depuis = performance.now(); part = Math.min(400, Math.max(90, (depuis - t) * 2)); /* téléphone lent : de plus gros groupes */ };

export class Personnages {
  /** rendu : le WebGLRenderer, utile seulement pour portrait() */
  constructor(base, rendu = null) { this.rendu = rendu; this.finesse = .62; this.tete = 1; this.leve = 0; this.formes = new Map(); this.file = Promise.resolve(); }

  modeler(n, q) {
    const v = MODELES[n], m = new Modele(q), V = volumes(v), c = !!v.coiffe; modelerTete(m, v, V); barbe(m, v, V); cheveux(m, v, V, c); coiffe(m, v, V); casque(m, v, V); lunettes(m, v, V);
    let haut = 0; for (let i = 1; i < m.P.length; i += 3) if (m.P[i] > haut) haut = m.P[i];
    const i0 = m.nb; habiller(m, v); m.ombrer(i0, m.nb, [[0, HT[1] - .06, .02, .17, .55]]); return { v, haut, yeux: [0, HT[1] + V.oeil.y, HT[2] + V.oeil.z], g: m.geometrie() };
  }
  /** Un personnage à la fois : à 25 présents, l'écran ne se fige pas. */
  creer(n, q = this.finesse) {
    n = numero(n); const cle = n + '/' + q, p = this.file.then(async () => { let f = this.formes.get(cle); if (!f) { const g = RESERVE.get(cle); if (!g) await souffler(); this.formes.set(cle, f = { ...garder(cle, g || this.modeler(n, q)) }); f.usages = 0; f.n = n; } f.usages++; return new Perso(f, () => { if (--f.usages <= 0) { f.g.dispose(); this.formes.delete(cle); } }, this.tete, this.leve); });
    this.file = p.catch(() => {}); return p;
  }

  /** Image fixe tête et épaules, fond transparent, pour la carte. */
  async portrait(n, px = 256, pied = false) {
    const r = this.rendu, p = new Perso({ ...this.modeler(numero(n), 1), n }, () => p.mesh.geometry.dispose()), q = px * 3, rt = new THREE.WebGLRenderTarget(q, q, { colorSpace: THREE.SRGBColorSpace }), s = new THREE.Scene(); p.figer(); p.groupe.rotation.y = pied ? -.25 : -.30; s.add(p.groupe);
    const h = pied ? p.hauteur + .10 : .62, y = pied ? p.hauteur / 2 : p.hauteur + .018 - h / 2, c = new THREE.PerspectiveCamera(12, 1, .5, 30), d = h / 2 / Math.tan(6 * PI / 180); c.position.set(0, y + d * .06, d); c.lookAt(0, y, 0); s.updateMatrixWorld(true);
    const av = r.getRenderTarget(), coul = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); const o = new Uint8Array(q * q * 4); r.readRenderTargetPixels(rt, 0, 0, q, q, o); r.setRenderTarget(av); r.setClearColor(coul, al); rt.dispose(); p.liberer();
    const g = document.createElement('canvas'), f = document.createElement('canvas'); g.width = g.height = q; f.width = f.height = px; g.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.buffer), q, q), 0, 0);
    const x = f.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(0, px); x.scale(1, -1); x.drawImage(g, 0, 0, px, px); const u = f.toDataURL('image/webp', .88); return u.startsWith('data:image/webp') ? u : f.toDataURL('image/png');
  }
  /** Modelage plus fin pour le chasseur que l'on regarde de près. */
  affiner(p) { if (p.simple) return; p.simple = p.mesh.geometry; p.mesh.geometry = this.modeler(p.n, .95).g; }
  vider() { for (const f of this.formes.values()) f.g.dispose(); this.formes.clear(); }
}

/* Poses de repos : [bras droit de l'image, l'autre] ; chaque bras = [avant, écart, coude avant, coude vers le corps, main] */
const LIBRE = [0, .05, -.16, 0, 0], HANCHE = [.30, .74, -.40, -1.50, .5], POCHE = [.22, .34, -.42, -.62, 0], DOS = [.50, .22, .30, -.85, 0];
const POSES = { libre: [LIBRE, LIBRE], hanche: [HANCHE, LIBRE], hanches: [HANCHE, HANCHE], poches: [POCHE, POCHE], dos: [DOS, DOS], croises: [[-.62, .16, -1.28, -1.16, 0], [-.50, .16, -1.12, -1.22, 0]] };
const mel = (a, b, k) => a + (b - a) * k;

class Perso {
  /** tete : grosseur de la tête ; leve : menton et regard relevés, quand la caméra est en hauteur */
  constructor(f, jeter, tete = 1, leve = 0) {
    const { v } = f, { m: mat, u } = matiere(matieres(v), { axe: f.yeux, ...reglagesVisage(v) }), os = [], b = (p, A, P) => { const o = new THREE.Bone(); o.position.set(A[0] - P[0], A[1] - P[1], A[2] - P[2]); p?.add(o); os.push(o); return o; }, O = [0, 0, 0], T = [0, .66, 0], C = [0, HT[1] - .19, -.01], mi = A => [-A[0], A[1], A[2]];
    const { epaule: E, coude: K, poignet: W, hanche: H, genou: G, cheville: X } = ART, rac = b(null, O, O), tor = b(rac, T, O), tet = b(tor, C, T), bras = m => { const x = b(tor, m(E), T), y = b(x, m(K), m(E)); return [x, y, b(y, m(W), m(K))]; }, jambe = m => { const x = b(rac, m(H), O), y = b(x, m(G), m(H)); return [x, y, b(y, m(X), m(G))]; };
    const id = A => A, D = bras(id), Q = bras(mi), J = jambe(id), L = jambe(mi), chv = b(tet, [0, HT[1] - .12, -.03], C);
    this.o = { rac, tor, tet, chv }; this.bras = [D, Q]; this.jambes = [J, L]; this.pose = POSES[v.pose] || POSES.libre; this.n = f.n; this.v = v; this.u = u; this.jeter = jeter;
    const s = this.mesh = new THREE.SkinnedMesh(f.g, mat); s.boundingSphere = f.g.boundingSphere; s.add(rac); s.bind(new THREE.Skeleton(os)); this.groupe = new THREE.Group(); this.groupe.add(s);
    this.tq = tete; this.leve = leve; this.hauteur = C[1] + (f.haut - C[1]) * tete; this.phase = Math.random() * 9; this.marche = 0; this.cligne = 1 + Math.random() * 4; this.regard = 0; this.regardVoulu = 0; this.prochainRegard = Math.random() * 5; this.ox = 0; this.oy = 0; this.oxv = 0; this.oyv = 0; this.prochainOeil = Math.random() * 2; this.repos = 1; this.geste = null; this.tg = 0; this.pas = 0; this.chx = 0;
  }
  figer() { this.repos = 1; this.phase = 0; this.regard = this.regardVoulu = 0; this.prochainRegard = 9; this.animer(0, 0, 0); this.o.tet.rotation.set(0, 0, 0); this.o.tor.rotation.set(0, 0, 0); this.u.oeil.value = 0; this.u.regard.value.x = .06; this.u.regard.value.y = 0; }
  jouer(nom, duree = 1.2) { this.geste = nom; this.tg = 0; this.dg = duree; }

  /** v : vitesse en m/s */
  animer(dt, t, v) {
    const o = this.o, tt = t + this.phase; this.marche += ((v > .05 ? 1 : 0) - this.marche) * Math.min(1, dt * 9);
    const m = this.marche, r = 1 - m; this.pas += dt * v * 5.4; const S = sin(this.pas), C = cos(this.pas), resp = sin(tt * 1.9);
    // marche de dessin animé : genoux qui plient, talon puis pointe, corps qui rebondit
    const A = .60 * m, j = [S * A, -S * A], ge = [Math.max(0, C) * 1.10 * m, Math.max(0, -C) * 1.10 * m];
    let py = abs(C) * .040 * m, rz = -C * .045 * m, ry = S * .11 * m, rx = .07 * m, tx = -.05 * m + sin(tt * 1.1) * .018 * r, tz = C * .03 * m + sin(tt * .53) * .035 * r, ech = 1 + resp * .008 * r, souci = 0;
    const w = sin(tt * .62) * r; rz += w * .020; const dx = w * .012;
    // yeux et tête : l'œil part avant la tête
    this.prochainRegard -= dt; if (this.prochainRegard < 0) { this.regardVoulu = Math.random() < .35 ? 0 : (Math.random() - .5) * .95; this.prochainRegard = 1.6 + Math.random() * 4; this.oxv = borne((this.regardVoulu - this.regard) * .45, -.26, .26); this.prochainOeil = .5; }
    this.prochainOeil -= dt; if (this.prochainOeil < 0) { this.oxv = (Math.random() - .5) * .22; this.oyv = (Math.random() - .6) * .14; this.prochainOeil = .7 + Math.random() * 2; }
    this.ox += (this.oxv - this.ox) * Math.min(1, dt * 18); this.oy += (this.oyv - this.oy) * Math.min(1, dt * 18); this.regard += ((m > .5 ? 0 : this.regardVoulu) - this.regard) * Math.min(1, dt * 4.5); let tyaw = this.regard;
    let g = 0, k = 0; if (this.geste) { this.tg += dt; k = this.tg / this.dg; if (k >= 1) this.geste = null; else g = Math.min(1, sin(PI * k) * 1.25); }
    // au repos, chacun garde sa pose ; il la quitte pour marcher ou faire un geste
    const G = this.geste, libre = m > .15 || (G && !['oui', 'salut'].includes(G)); this.repos += ((libre ? 0 : 1) - this.repos) * Math.min(1, dt * 7); const rp = this.repos * this.repos * (3 - 2 * this.repos);
    const B = [0, 1].map(i => { const P = this.pose[i].map((x, l) => mel(LIBRE[l], x, rp)), q = i ? S : -S; return { x: P[0] - q * .62 * m * (1), z: P[1] + resp * .018 * r, cx: P[2] - .38 * m, cz: P[3], my: P[4], mz: 0, w: 0 }; });
    B[0].x += sin(tt * .8 + 1) * .04 * r * (1 - rp * .7); B[1].x += sin(tt * .9) * .04 * r * (1 - rp * .7);
    const vers = (a, c) => { for (const l in c) a[l] = mel(a[l], c[l], g); };
    if (G === 'saut') { const h = abs(sin(k * PI * 2)); py += h * .15; ech *= 1 + .05 * h - .04 * (1 - h) * g; for (const a of B) vers(a, { x: -.4 * h, z: .25 + 1.5 * h, cx: -.5, cz: .2 }); souci = .010 * g; const f = .5 * (1 - h) * g; ge[0] += f; ge[1] += f; j[0] += f * .5; j[1] += f * .5; py -= f * .05; }
    else if (G === 'salut') { vers(B[1], { x: -.25, z: 2.28, cx: -.15, cz: .62 + sin(tt * 12) * .30, my: 1.35 }); tz += .07 * g; tx -= .04 * g; souci = .009 * g; tyaw *= 1 - g; }
    else if (G === 'oui') { tx += sin(this.tg * 11) * .15 * g; souci = .004 * g; }
    else if (G === 'penche') { rx += .30 * g; tx += .10 * g; vers(B[0], { x: -.95, cx: -.55, z: .06, cz: -.2 }); vers(B[1], { x: -.55, cx: -.6, z: .08, cz: -.2 }); }
    else if (G === 'montre') { vers(B[0], { x: -1.55 + sin(tt * 3) * .07, z: .18, cx: -.10, cz: 0 }); tx -= .06 * g; tyaw = mel(tyaw, sin(tt * 1.4) * .25, g); souci = .006 * g; }
    else if (G === 'chauffe') { rx += .10 * g; const f = sin(tt * 9) * .06; vers(B[0], { x: -1.0 + f, cx: -.55, z: -.05, cz: -.25 }); vers(B[1], { x: -1.0 - f, cx: -.55, z: -.05, cz: -.25 }); }
    else if (G === 'boit') { const q = .72 + .28 * sin(this.tg * 2.2); vers(B[0], { x: -1.05 * q, z: .16, cx: -1.65 * q, cz: -.35 }); tx -= .10 * g * q; }
    o.rac.position.set(dx, py, 0); o.rac.rotation.y = ry * .4; o.tor.rotation.set(rx, ry, rz); o.tor.scale.set(1, ech, 1); o.tet.rotation.set(tx - this.leve, tyaw - ry * .8, tz - rz * .6); o.tet.scale.set(this.tq, this.tq / ech, this.tq);
    this.jambes.forEach(([a, c, f], i) => { a.rotation.x = -j[i]; c.rotation.x = ge[i]; f.rotation.x = -(ge[i] - j[i]) * .55 * (ge[i] > .02 ? 1 : 1); });
    this.bras.forEach(([a, c, d], i) => { const q = B[i], s = i ? -1 : 1; a.rotation.set(q.x, 0, q.z * s); c.rotation.set(q.cx, 0, q.cz * s); d.rotation.set(0, q.my * s, 0); });
    this.chx += ((m * (.16 + abs(C) * .12)) - this.chx) * Math.min(1, dt * 6); o.chv.rotation.set(this.chx, 0, -tz * .8 + sin(tt * 1.3) * .015 - tyaw * .05);
    this.cligne -= dt; if (this.cligne < 0) this.cligne = 2 + Math.random() * 4.5; const U = this.u; U.oeil.value = this.cligne < .17 ? sin(this.cligne / .17 * PI) : 0; U.regard.value.x = this.ox; U.regard.value.y = this.oy + this.leve * .75; U.sourcils.value = souci + this.leve * .065;
  }
  simplifier() { if (!this.simple) return; this.mesh.geometry.dispose(); this.mesh.geometry = this.simple; this.simple = null; }
  liberer() { this.simplifier(); this.mesh.material.dispose(); this.mesh.skeleton.dispose(); this.jeter?.(); this.jeter = null; }
}
