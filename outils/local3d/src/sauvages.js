// Quand il n'y a pas de chasse, les animaux prennent la place. Chacun a sa petite vie, écrite comme une suite d'actions (function*) ; ils se remarquent, s'évitent, et filent dès qu'un chasseur arrive.
import { FOYER } from './atmosphere.js';
import * as THREE from './vendor/three.module.min.js';
import { Bete, Oiseau, chargerBetes } from './betes.js';
import { COIN, PAS, NX, NZ, RELIEF, PLEIN } from './terrain.js';

const { sin, cos, abs, min, max, PI, hypot, atan2, floor, random } = Math, borne = (v, a, b) => min(b, max(a, v)), tourne = e => atan2(sin(e), cos(e)), au = l => l[floor(random() * l.length)], de = (a, b) => a + random() * (b - a);
/** Nom et petite phrase, quand on touche un animal */
const DIRE = {
  laie: ['Laie', 'Elle mène la compagnie, les petits à la file derrière elle.'], marcassin: ['Marcassin', 'Il garde ses rayures les premiers mois de sa vie.'], renard: ['Renard', 'Il entend un mulot bouger sous la neige.'], blaireau: ['Blaireau', 'Il sort surtout la nuit. L’hiver, il dort beaucoup.'],
  chevreuil: ['Chevreuil', 'Le brocard perd ses bois à l’automne, ils repoussent l’hiver.'], ecureuil: ['Écureuil', 'Il oublie une partie de ses noisettes : certaines deviennent des arbres.'], lapin: ['Lapin de garenne', 'Il tape du pied pour prévenir les autres d’un danger.'], chouette: ['Chouette hulotte', 'Elle tourne la tête aux trois quarts d’un tour complet.'], rougegorge: ['Rouge-gorge', 'Il chante même en hiver, et défend son coin.'],
};
const RAYON = { laie: .42, marcassin: .20, renard: .26, blaireau: .28, chevreuil: .30, ecureuil: .1, lapin: .16 };

/* ---------- le terrain : relief, obstacles, chemins ---------- */
class Terrain {
  constructor() {
    const o = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); this.rel = o(RELIEF); const p = o(PLEIN), n = NX * NZ, D = this.jeu = new Float32Array(n); for (let i = 0; i < n; i++) D[i] = p[i >> 3] >> (7 - (i & 7)) & 1 ? 0 : 99;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) if (hypot(COIN[0] + (x + .5) * PAS - FOYER.x, COIN[1] + (z + .5) * PAS - FOYER.z) < .72) D[z * NX + x] = 0;   // personne ne marche dans le feu de camp
    // distance au plus proche obstacle, en deux passes
    const f = (i, j, k, d) => { if (D[j] + d < D[i]) D[i] = D[j] + d; }; for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const i = z * NX + x; if (x) f(i, i - 1, 0, 1); if (z) { f(i, i - NX, 0, 1); if (x) f(i, i - NX - 1, 0, 1.41); if (x < NX - 1) f(i, i - NX + 1, 0, 1.41); } } for (let z = NZ - 1; z >= 0; z--) for (let x = NX - 1; x >= 0; x--) { const i = z * NX + x; if (x < NX - 1) f(i, i + 1, 0, 1); if (z < NZ - 1) { f(i, i + NX, 0, 1); if (x) f(i, i + NX - 1, 0, 1.41); if (x < NX - 1) f(i, i + NX + 1, 0, 1.41); } }
  }
  cas(x, z) { const i = floor((x - COIN[0]) / PAS), j = floor((z - COIN[1]) / PAS); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  place(x, z) { const c = this.cas(x, z); return c < 0 ? 0 : (this.jeu[c] - .5) * PAS; }
  haut(x, z) { if (abs(x) < 4.72 && abs(z) < 4.12) return 0; const a = NX / 2, b = NZ / 2, u = borne((x - COIN[0]) / PAS / 2 - .5, 0, a - 1.001), v = borne((z - COIN[1]) / PAS / 2 - .5, 0, b - 1.001), i = floor(u), j = floor(v), f = u - i, g = v - j, R = (p, q) => this.rel[q * a + p] / 200 - .5; return min(-.10, (R(i, j) * (1 - f) + R(i + 1, j) * f) * (1 - g) + (R(i, j + 1) * (1 - f) + R(i + 1, j + 1) * f) * g); }
  droit(a, b, r) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .1); for (let i = 1; i < n; i++) if (this.place(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < r) return false; return true; }
  /** Chemin de a vers b pour un animal de rayon r ; null s'il n'y en a pas */
  chemin(a, b, r) {
    if (this.droit(a, b, r)) return [b]; const s = this.cas(...a), t = this.cas(...b); if (s < 0 || t < 0) return null; const n = NX * NZ, G = new Float32Array(n).fill(1e9), V = new Int32Array(n).fill(-1), T = [[0, s]], tx = t % NX, tz = floor(t / NX); G[s] = 0;   // tas binaire
    const pousse = e => { let i = T.push(e) - 1; while (i) { const p = i - 1 >> 1; if (T[p][0] <= T[i][0]) break; [T[p], T[i]] = [T[i], T[p]]; i = p; } }, tire = () => { const e = T[0], q = T.pop(); if (T.length) { T[0] = q; let i = 0; for (;;) { let m = i; const g = 2 * i + 1; if (g < T.length && T[g][0] < T[m][0]) m = g; if (g + 1 < T.length && T[g + 1][0] < T[m][0]) m = g + 1; if (m === i) break; [T[m], T[i]] = [T[i], T[m]]; i = m; } } return e; };
    const lim = r / PAS + .5; while (T.length) { const c = tire()[1]; if (c === t) break; const x = c % NX, z = floor(c / NX); for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue; const q = Z * NX + X, j = this.jeu[q]; if (j < lim && q !== t && this.jeu[c] >= lim) continue; if (j < 1) continue; const g = G[c] + (dx && dz ? 1.41 : 1) * (1 + max(0, lim + 2 - j) * .35); if (g < G[q] - 1e-4) { G[q] = g; V[q] = c; pousse([g + hypot(X - tx, Z - tz), q]); } } }
    if (V[t] < 0) return null; const P = []; for (let c = t; c !== s && c >= 0; c = V[c]) P.unshift([COIN[0] + (c % NX + .5) * PAS, COIN[1] + (floor(c / NX) + .5) * PAS]); P[P.length - 1] = b; const L = []; let i = -1, o = a; while (i < P.length - 1) { let k = P.length - 1; while (k > i + 1 && !this.droit(o, P[k], r * .9)) k--; L.push(P[k]); o = P[k]; i = k; } return L;
  }
}
const ZONES = { salle: [-4.2, -3.2, 3.6, 3.8], tapis: [-1.8, -.9, 1.7, 1.5], jardin: [-6.5, 4.7, 4.5, 9.6], derriere: [-4.5, -10.2, 6, -5], gauche: [-8.5, -3.5, -5.2, 4], poele: [2.0, 1.6, 3.4, 3.6] };
const PORTE = [.62, -4.0], SORTIES = [[-9.6, -9.5], [3, -10.6], [9, -9.8], [-9.5, 9.5], [6, 9.8], [-9.7, .5], [-2, 10.6]];
const PERCHES = { poutre: [[-3.6, 3.02, -4.12], [-2.2, 3.02, -4.12], [-.6, 3.02, -4.12], [2.0, 3.02, -4.12], [3.2, 3.02, -4.12], [4.70, 3.03, -2.2], [4.70, 3.03, -.4], [4.70, 3.03, 1.4]], table: [[-1.75, .66, 2.42], [-1.2, .66, 2.3], [.1, .66, 2.25], [.65, .66, 2.42], [1.1, .66, 2.3]], dedans: [[-2.4, .82, -3.4], [4.0, .87, -3.62], [3.42, .53, -.69], [-2.0, .44, 3.0]], dehors: [[-1.65, .56, 4.78], [-1.2, .28, 8.1], [-1.7, .47, -6.9], [-6.6, 1.01, -6.0]] };

/* ---------- un animal et sa vie ---------- */
class Etre {
  constructor(S, esp, x, z, o = {}) {
    this.S = S; this.esp = esp; const M = S.M; this.oiseau = !!M[esp + '_vol']; this.b = this.oiseau ? new Oiseau(M[esp], M[esp + '_vol'], esp, o.taille) : new Bete(M[esp], esp, o.taille); if (o.bois) this.b.coiffer(M.bois); this.r = (RAYON[esp] || .1) * (o.taille || 1); this.x = x; this.z = z; this.y = o.y ?? S.T.haut(x, z); this.perche = o.y != null; this.cap = o.cap ?? de(-3, 3); this.v = 0; this.chemin = null; this.file = []; this.pas = 0; this.cote = 1; this.vise = null; this.alerte = 0; this.o = this.b.o; S.s.add(this.o); this.L = this.b.E.larg.map(v => v * this.b.k);
  }
  lancer(vie) { this.vie = vie; this.att = 0; this.fini = false; return this; }
  prendre(p) { this.b.prendre?.(p); }
  /* actions à enchaîner : « yield » une durée (s), ou une fonction qui rend vrai quand c'est fini */
  attendre(t) { return t; }
  aller(p, v, pose = 'debout') { const c = p && this.S.T.chemin([this.x, this.z], [p[0], p[1]], min(this.r, .33)); if (!c) return .3; this.chemin = c; this.vit = v ?? this.b.E.lent; this.prendre(pose); this.temps = 0; this.perche = false; return () => !this.chemin; }
  coin(zone, pres, ray = 2) { const Z = ZONES[zone]; for (let i = 0; i < 40; i++) { const a = de(0, 2 * PI), q = de(.3, ray), x = pres ? pres[0] + cos(a) * q : de(Z[0], Z[2]), z = pres ? pres[1] + sin(a) * q : de(Z[1], Z[3]); if (this.S.T.place(x, z) > max(this.r * 1.1, this.L[0] * (i < 28 ? .44 : .30)) && !this.S.L.some(e => e !== this && !e.perche && hypot(e.x - x, e.z - z) < e.r + this.r + .15)) return [x, z]; } return null; }
  tourner(p) { this.versCap = atan2(p[1] - this.z, -(p[0] - this.x)); return .5; }
  regarder(e, t = 2) { this.vise = e; this.viseT = t; }
  /** Bond d'un point à un autre (écureuil, renard qui mulote) */
  bondir(p, h) { const a = [this.x, this.y, this.z], d = hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]), T = .22 + d * .16; let t = 0; this.chemin = null; this.versCap = null; if (hypot(p[0] - a[0], p[2] - a[2]) > .05) this.cap = atan2(p[2] - a[2], -(p[0] - a[0])); this.perche = true; h = h ?? .10 + d * .16; return dt => { t = min(1, t + dt / T); this.x = a[0] + (p[0] - a[0]) * t; this.z = a[2] + (p[2] - a[2]) * t; this.y = a[1] + (p[1] - a[1]) * t + h * 4 * t * (1 - t); this.vol = t < 1; this.penche = (1 - 2 * t) * min(.7, h * 1.6); if (t < 1) return false; this.penche = 0; return true; }; }
  /** Vol d'oiseau : départ, courbe, posé. cible peut être un autre animal (le rouge-gorge sur le dos de la laie). */
  voler(c, vit = 3) { const but = () => (c.o ? c.dos() : c), a = [this.x, this.y, this.z], b0 = but(), d = hypot(b0[0] - a[0], b0[1] - a[1], b0[2] - a[2]), T = .45 + d / vit, H = this.esp === 'chouette' ? -.25 + d * .03 : .18 + d * .10, cr = de(-.22, .22) * d; let t = 0, ox = this.x, oz = this.z; this.sur = null; this.b.vol = true; this.perche = true; this.S.son(this.esp === 'chouette' ? '' : 'aile'); return dt => { t = min(1, t + dt / T); const b = but(), e = t * t * (3 - 2 * t), k = 4 * e * (1 - e), px = b[2] - a[2], pz = -(b[0] - a[0]), l = hypot(px, pz) || 1; this.x = a[0] + (b[0] - a[0]) * e + px / l * cr * k; this.z = a[2] + (b[2] - a[2]) * e + pz / l * cr * k; const y = a[1] + (b[1] - a[1]) * e + H * k; this.b.monte = borne((y - this.y) / max(dt, .001) * .4, -.4, 1); this.y = y; if (hypot(this.x - ox, this.z - oz) > .01) { const v = atan2(this.z - oz, -(this.x - ox)); this.cap += tourne(v - this.cap) * min(1, dt * 9); ox = this.x; oz = this.z; } if (t < 1) return false; this.b.vol = false; this.b.monte = 0; if (c.o) { this.sur = c; this.surCap = tourne(this.cap - c.cap); } return true; }; }
  dos() { const h = this.b.H * this.b.k * 1.42; return [this.x, this.y + h, this.z]; }
  sortir(vite) { const l = SORTIES.slice().sort((a, b) => hypot(a[0] - this.x, a[1] - this.z) - hypot(b[0] - this.x, b[1] - this.z)), v = vite ? max(2.7, (this.b.E.trot || 1) * 1.9) : .8; for (const p of l) if (this.aller(p, v) !== .3) return () => !this.chemin; return .1; }
  dehors() { return abs(this.x) > 4.8 || abs(this.z) > 4.2; }
  animer(dt, t) {
    // la suite de l'histoire
    if (this.vie && !this.fini) { let ok = false; if (typeof this.att === 'function') ok = this.att(dt); else ok = (this.att -= dt) <= 0; for (let i = 0; ok && i < 4; i++) { const n = this.vie.next(); if (n.done) { this.fini = true; break; } this.att = n.value ?? 0; ok = typeof this.att !== 'function' && this.att <= 0; } }
    if (this.fini && this.apres) { const f = this.apres; this.apres = null; f(this); }
    let v = 0; const T = this.S.T; if (this.chemin) {
      const [x, z] = this.chemin[0], dx = x - this.x, dz = z - this.z, q = hypot(dx, dz), der = this.chemin.length === 1, cap = atan2(dz, -dx), e = tourne(cap - this.cap), but = this.vit * (der && !this.fuit ? min(1, .30 + q * 1.6) : 1) * max(.12, 1 - abs(e) * .62); this.v += (but - this.v) * min(1, dt * (this.fuit ? 7 : 4)); this.cap += borne(e * min(1, dt * 7), -dt * 4.5, dt * 4.5); const p = this.v * dt, m = .35 + .4 * min(1, abs(e)); this.x += (-cos(this.cap) * (1 - m) + (q > .001 ? dx / q * m : 0)) * p; this.z += (sin(this.cap) * (1 - m) + (q > .001 ? dz / q * m : 0)) * p; this.temps += dt;
      if (q < (der ? .10 : .26) + this.v * .04 || this.temps > 26) { this.chemin.shift(); if (!this.chemin.length || this.temps > 26) this.chemin = null; } v = this.v; this.versCap = null; this.S.empreinte(this, p);
    } else { this.v += (0 - this.v) * min(1, dt * 9); v = this.vol ? 2.5 : 0; if (this.versCap != null) { const e = tourne(this.versCap - this.cap); this.cap += borne(e * min(1, dt * 6), -dt * 3.2, dt * 3.2); if (abs(e) > .12) v = .22 * this.b.k; else this.versCap = null; } }
    // on ne se marche pas dessus
    if (!this.perche && !this.oiseau) { for (const o of this.S.L) if (o !== this && !o.perche && !o.oiseau) { /* le corps est long : on se tient à distance de l'échine, pas du centre */ const ec = o.L[0] * .33, ux = -cos(o.cap), uz = sin(o.cap), k = borne((this.x - o.x) * ux + (this.z - o.z) * uz, -ec, ec), ox = this.x - o.x - ux * k, oz = this.z - o.z - uz * k, w = hypot(ox, oz), R = (this.r + o.r) * .92; if (w < R && w > .001) { const f = (R - w) * min(1, dt * 5) * (o.r > this.r ? 1 : .35), nx = this.x + ox / w * f, nz = this.z + oz / w * f; if (T.place(nx, nz) > .05) { this.x = nx; this.z = nz; } } } this.y += (T.haut(this.x, this.z) - this.y) * min(1, dt * 11); }
    // le museau ne traverse pas les meubles : il recule d'un pas et se tourne du côté libre
    if (!this.perche && !this.oiseau && !this.chemin && this.L[0] > .3) { const n = this.L[0] * .52, X = -cos(this.cap), Z = sin(this.cap), libre = a => T.place(this.x - cos(this.cap + a) * n, this.z + sin(this.cap + a) * n); if (libre(0) < .03) { const s = libre(.7) > libre(-.7) ? 1 : -1; this.cap += s * dt * 1.1; const x = this.x - X * dt * .30, z = this.z - Z * dt * .30; if (T.place(x, z) > .05) { this.x = x; this.z = z; } v = max(v, .3 * this.b.k); } }
    if (this.sur) { const d = this.sur.dos(); this.x = d[0]; this.z = d[2]; this.y = d[1]; this.cap = this.sur.cap + this.surCap; }
    // où il regarde
    const b = this.b; if (this.vise && (this.viseT -= dt) > 0) { const e = tourne(atan2(this.vise.z - this.z, -(this.vise.x - this.x)) - this.cap); b.regardV = borne(e, -1.25, 1.25); if (!this.oiseau) b.hautV = borne(((this.vise.y ?? 0) + (this.vise.h ?? .3) - this.y - b.H * b.k) * .4, -.2, .7); } else { this.vise = null; if (!this.oiseau) { b.hautV = this.alerte > 0 ? .25 : 0; if (random() < dt * .5) b.regardV = random() < .45 ? 0 : de(-.8, .8); } }
    this.alerte = max(0, this.alerte - dt); if (!this.oiseau) b.peur = this.fuit || this.alerte > 0 ? 1 : 0; this.o.position.set(this.x, this.y, this.z); this.o.rotation.set(0, this.cap, this.penche || 0, 'YXZ'); b.animer(dt, t, v);
  }
  liberer() { this.S.s.remove(this.o); this.b.liberer(); }
}

/* ================= la bande ================= */
export class Sauvages {
  /** o : {lire, nuit(), neige(), niveau, bois (saison des bois), jouer(son)} */
  constructor(scene, M, o) {
    this.s = scene; this.M = M; this.opt = o; this.T = new Terrain(); this.L = []; this.t = 0; this.part = false;
    const g = new THREE.CircleGeometry(.5, 8).rotateX(-PI / 2); this.traces = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#3a2414', transparent: true, opacity: .40, depthWrite: false }), 220); this.traces.count = 0; this.traces.frustumCulled = false; this.traces.renderOrder = 1; this.E = []; scene.add(this.traces);
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'); for (const k of [18, 46]) { const d = x.createRadialGradient(k, 16, 0, k, 16, 12); d.addColorStop(0, 'rgba(255,255,235,1)'); d.addColorStop(.22, 'rgba(210,255,190,.95)'); d.addColorStop(.5, 'rgba(150,230,140,.25)'); d.addColorStop(1, 'rgba(120,220,120,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 32); } this.tY = new THREE.CanvasTexture(c); this.Y = [[-8.6, .5, -8.6], [-6.2, .32, -9.6], [6.2, .8, -9.4], [8.2, .4, -6.8], [-8.8, .45, 6.4], [6.8, .4, 7.4]].map(([X, y, z], i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tY, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); p.position.set(X, y, z); p.scale.set(.42, .21, 1); p.userData = { t: de(0, 6), k: 0, i }; scene.add(p); return p; });
    this._peupler();
  }
  son(n) { if (n) this.opt.jouer?.(n); }
  de(esp) { return this.L.filter(e => e.esp === esp); }
  _ajoute(esp, x, z, o, vie) { const e = new Etre(this, esp, x, z, o); this.L.push(e); e.lancer(vie.call(this, e)); return e; }
  _peupler() {
    const nuit = this.opt.nuit(), n = this.opt.niveau, bois = this.opt.bois; const laie = this._ajoute('laie', -2.5, .3, { cap: 2.6 }, this._laie); laie.trace = []; const m = n > 1 ? 3 : 4; for (let i = 0; i < m; i++) { const p = laie.coin('salle', [-1.9, .5], 1.5) || [-2 + i * .5, 1.2]; const e = this._ajoute('marcassin', p[0], p[1], { taille: de(.92, 1.06) }, this._marcassin); e.rang = i; e.mere = laie; }
    this._ajoute('renard', 2.35, 1.2, { cap: -2.4 }, this._renard); const b1 = this._ajoute('chevreuil', -.9, -6.1, { bois, cap: .5 }, this._chevreuil); if (n < 2) this._ajoute('chevreuil', 1.9, -6.2, { taille: .94, cap: 2.8 }, this._chevreuil).ami = b1;
    if (nuit) { this._ajoute('blaireau', -3.2, 2.6, {}, this._blaireau); const p = PERCHES.poutre[2]; this._ajoute('chouette', p[0], p[2], { y: p[1], cap: 1.4 }, this._chouette); this._ajoute('lapin', 1.6, 5.6, {}, this._lapin); }
    else { const p = PERCHES.table[3]; this._ajoute('ecureuil', p[0], p[2], { y: p[1], cap: 1.7 }, this._ecureuil); this._ajoute('lapin', 1.2, -.9, {}, this._lapin); if (n < 2) this._ajoute('lapin', 1.6, 5.6, { taille: .9 }, this._lapin); for (const q of n > 1 ? [PERCHES.dedans[0]] : [PERCHES.dedans[0], PERCHES.dehors[0]]) this._ajoute('rougegorge', q[0], q[2], { y: q[1] }, this._oiseau); }
  }
  /* ---------- les histoires ---------- */
  *_laie(e) {
    e.prendre('fouille'); yield de(3, 5);
    for (;;) { const r = random() * (e.dehors() ? .74 : 1);
      if (r < .40) { const p = e.coin(au(['salle', 'salle', 'tapis'])); if (p) yield e.aller(p, .7); for (let i = floor(de(1, 4)); i-- > 0;) { e.prendre('fouille'); this.son(random() < .6 ? 'grogne' : ''); yield de(2.5, 5); e.prendre('debout'); if (random() < .5) yield de(.5, 1.4); const q = e.coin('salle', [e.x, e.z], .9); if (q) yield e.aller(q, .45, 'fouille'); } }
      else if (r < .56) { /* elle vient sentir ce qu'il y a sur la table */ yield e.aller([-2.15 + de(-.1, .1), 1.35], .7); yield e.tourner([-1.6, 2.4]); e.regarder({ x: -1.3, z: 2.4, y: .7, h: .1 }, 3.5); yield 3.5; }
      else if (r < .74) { const p = e.coin('poele') || e.coin('salle'); if (p) yield e.aller(p, .6); this.son('grogne'); e.prendre('couche'); yield de(5, 8); if (random() < .7) { e.prendre('dort'); yield de(12, 20); e.prendre('couche'); yield 2; } e.prendre('debout'); yield 1; e.b.secoue = .8; yield 1.1; }
      else if (r < .88) { /* un tour dehors, toute la famille à la queue leu leu */ const p = e.coin('jardin'); if (p) yield e.aller(p, .85); e.prendre('fouille'); yield de(5, 9); e.prendre('debout'); yield .6; const q = e.coin('salle'); if (q) yield e.aller(q, .85); }
      else { const p = e.coin('derriere'); if (p) yield e.aller(p, .95); e.prendre('fouille'); yield de(4, 7); const q = e.coin('salle'); if (q) yield e.aller(q, .9); }
      if (random() < .3) { e.prendre('debout'); e.b.regardV = de(-.9, .9); yield de(1, 2.2); }
    }
  }
  *_marcassin(e) {
    yield de(0, 1.5);
    for (;;) { const m = e.mere, d = hypot(m.x - e.x, m.z - e.z);
      if (m.chemin && m.v > .25 || d > 2.1) { /* à la file, dans ses pas */ const j = 6 + e.rang * 5, t = m.trace, p = t.length > j ? t[t.length - 1 - j] : [m.x, m.z]; if (hypot(p[0] - e.x, p[1] - e.z) > .22) { e.aller(p, borne(.55 + hypot(p[0] - e.x, p[1] - e.z) * .9, .6, 2.6)); yield .28; } else yield .25; continue; }
      const r = random(); if (m.b.pose === 'dort' || m.b.pose === 'couche') { /* serrés contre elle */ const s = sin(m.cap), c = cos(m.cap), u = -.42 + e.rang * .30, w = .50, p = [m.x - c * u + s * w, m.z + s * u + c * w]; if (this.T.place(...p) > .12 && hypot(p[0] - e.x, p[1] - e.z) > .15) { yield e.aller(p, .7); e.versCap = m.cap + PI / 2 + de(-.3, .3); yield .6; } e.prendre('dort'); while (m.b.pose === 'dort' || m.b.pose === 'couche') yield .5; yield de(0, .8); e.prendre('debout'); e.b.secoue = .5; yield .6; continue; }
      if (r < .34) { const o = au(this.de('marcassin').filter(o => o !== e && !o.jeu)); if (o && hypot(o.x - e.x, o.z - e.z) < 2.5) { /* on se court après */ for (let i = 0; i < 5; i++) { const p = o.coin('salle', [m.x, m.z], 1.6); if (p && !o.fuit) { o.aller(p, 1.9); } yield .35; yield e.aller([o.x, o.z], 2.0); if (m.chemin) break; } e.prendre('debout'); yield .5; continue; } }
      if (r < .75) { e.prendre('fouille'); yield de(1.5, 4); e.prendre('debout'); if (random() < .15) this.son('petit'); } const p = e.coin('salle', [m.x, m.z], 1.3); if (p) yield e.aller(p, de(.6, 1.5)); yield de(.1, .8);
    }
  }
  *_renard(e) {
    e.prendre('dort'); yield de(7, 11);
    for (;;) { if (e.b.pose === 'dort') { e.prendre('couche'); yield 2; e.prendre('assis'); yield 1.5; if (random() < .6) { e.b.grat = 1.6; yield 2; } } const r = random();
      if (r < .34) { /* il mulote : il écoute, il saute, il pique du nez */ const p = e.coin('jardin') || e.coin('derriere'); if (p) yield e.aller(p, .9); for (let i = 0; i < 2; i++) { e.prendre('renifle'); yield 1.4; e.prendre('mulot'); e.b.regardV = .3; yield 1.1; e.b.regardV = -.25; yield .8; const c = e.cap, d = .85, q = [e.x - cos(c) * d, e.z + sin(c) * d]; if (this.T.place(...q) > .2) { yield e.bondir([q[0], this.T.haut(...q), q[1]], .55); e.perche = false; } e.prendre('broute'); yield 1.2; e.prendre('debout'); yield .7; } const q = e.coin('salle'); if (q) yield e.aller(q, .9); }
      else if (r < .52) { /* le chiot dort dans son panier : il va voir */ yield e.aller([2.05, 2.55], .6, 'renifle'); yield e.tourner([2.75, 2.95]); e.prendre('renifle'); yield 3; e.prendre('assis'); e.b.hautV = 0; yield de(3, 6); }
      else if (r < .68) { yield e.aller([1.95, 1.35], .8); yield e.tourner([1.0, 2.3]); e.regarder({ x: .6, z: 2.4, y: .7, h: .1 }, 3); yield 3; e.prendre('assis'); yield de(2, 5); }
      else if (r < .84) { const p = e.coin('poele') || e.coin('tapis'); if (p) yield e.aller(p, .7); e.prendre('assis'); yield 1.5; e.prendre('dort'); yield de(14, 24); }
      else { const p = e.coin('salle'); if (p) yield e.aller(p, 1.0, 'renifle'); yield de(.8, 2); e.prendre('assis'); yield de(2, 5); }
    }
  }
  *_blaireau(e) { for (;;) { const p = e.coin(au(['salle', 'salle', 'salle', 'jardin'])); if (p) yield e.aller(p, .5, 'renifle'); e.prendre('fouille'); yield de(3, 7); if (random() < .4) { e.prendre('assis'); yield 1; e.b.grat = 1.4; yield de(2, 4); } e.prendre('debout'); yield de(.4, 1.2); } }
  *_chevreuil(e) {
    yield de(0, 1.5);
    for (;;) { const r = random(); if (r < .62) { e.prendre('broute'); yield de(3, 7); e.prendre('debout'); e.b.regardV = de(-1, 1); e.b.hautV = .15; yield de(1.2, 3); if (random() < .6) { const p = e.coin('derriere', [e.x, e.z], 1.3); if (p && p[1] < -4.9) yield e.aller(p, .55); } }
      else if (r < .76) { /* il passe la tête par la porte */ yield e.aller([.62, -4.95], .6); yield e.tourner([.62, -3]); e.alerte = 1; yield de(2, 3.5); if (random() < .65) { yield e.aller([.7, -2.7], .45); e.prendre('renifle'); yield 2.5; e.prendre('debout'); e.b.regardV = de(-.9, .9); yield 1.6; const p = e.coin('salle'); if (p && random() < .5) { yield e.aller(p, .5); e.prendre('renifle'); yield 2; } const q = e.coin('derriere'); if (q) yield e.aller(q, .8); } }
      else if (r < .88) { const p = e.coin('derriere'); if (p) yield e.aller(p, .8); e.prendre('couche'); yield de(12, 20); e.prendre('debout'); yield 1; }
      else { /* un coup de folie : quelques bonds */ const p = e.coin('derriere'); if (p) yield e.aller(p, 3.0); e.alerte = 1.5; yield 1.5; }
    }
  }
  *_lapin(e) { for (;;) { const f = this.de('renard')[0], pr = f && hypot(f.x - e.x, f.z - e.z) < 1.9 && f.b.pose !== 'dort'; if (pr) { e.regarder(f, 1); e.prendre('debout_'); const p = e.coin(au(['jardin', 'derriere', 'salle'])); if (p && hypot(p[0] - f.x, p[1] - f.z) > 2.6) yield e.aller(p, 2.6); yield .3; continue; } const r = random(); if (r < .45) { e.prendre('broute'); yield de(1.5, 4); e.prendre('assis'); yield de(1, 2.5); } else if (r < .62) { e.prendre('debout'); e.b.regardV = de(-.9, .9); yield de(1.6, 3.2); } else if (r < .72) { e.prendre('couche'); yield de(5, 9); } e.prendre('debout_'); const p = random() < (e.z < -4 ? .4 : .16) ? e.coin(au(['salle', 'jardin', 'jardin', 'tapis'])) : e.coin('salle', [e.x, e.z], 1.6); if (p) yield e.aller(p, de(.8, 1.7)); } }
  *_ecureuil(e) {
    e.prendre('assis'); yield de(4, 7);
    for (;;) { const r = random(), sur = l => l.filter(p => hypot(p[0] - e.x, p[2] - e.z) > .3).sort((a, b) => hypot(a[0] - e.x, a[2] - e.z) - hypot(b[0] - e.x, b[2] - e.z)), trotte = function* (p) { /* petits bonds le long de la planche */ const n = max(1, Math.round(hypot(p[0] - e.x, p[2] - e.z) / .42)), a = [e.x, e.y, e.z]; e.prendre('debout_'); for (let i = 1; i <= n; i++) { yield e.bondir([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n, a[2] + (p[2] - a[2]) * i / n], .055); if (random() < .25) yield de(.05, .3); } };
      if (e.y > 2) { if (r < .6) { yield* trotte(au(PERCHES.poutre.filter(p => abs(p[2] - e.z) < .1 || abs(p[0] - e.x) < .1))); } else { yield e.bondir(e.z < -4 ? [e.x > 2.6 ? 4.0 : -2.4, e.x > 2.6 ? .87 : .82, e.x > 2.6 ? -3.62 : -3.4] : [3.42, .53, -.69], .1); } }
      else if (abs(e.y - .66) < .05 && e.z > 2) { if (r < .55) yield* trotte(au(sur(PERCHES.table))); else { yield e.bondir([1.6, 0, 1.3], .15); e.perche = false; } }
      else if (e.y > .3) { if (e.z < -3 && r < .55) { yield e.bondir(e.x > 0 ? [3.2, 3.02, -4.12] : [-2.2, 3.02, -4.12], .15); } else { const c = e.coin('salle', [e.x, e.z + (e.z < -3 ? .9 : 0)], .8); if (c) { yield e.bondir([c[0], 0, c[1]], .1); e.perche = false; } } }
      else { const b = au([[1.55, 1.35, [1.1, .66, 2.3]], [-2.35, -2.75, PERCHES.dedans[0]], [3.5, -2.8, PERCHES.dedans[1]], [-2.2, 2.0, [-1.75, .66, 2.42]]]); yield e.aller([b[0], b[1]], 1.7); yield e.bondir(b[2], .22); }
      e.prendre(random() < .7 ? 'assis' : 'debout'); if (random() < .8) yield de(1.2, 5);
    }
  }
  *_oiseau(e) { for (;;) { for (let i = floor(de(5, 12)); i-- > 0;) { const r = random(); if (r < .5) { e.b.regardV = de(-1.1, 1.1); yield de(.3, 1.2); } else if (r < .8 && !e.sur) { e.b.pic = 1; yield .55; } else yield de(.4, 1); if (!e.sur && e.y < .1 && random() < .6) { const p = e.coin('salle', [e.x, e.z], .5); if (p) yield e.bondir([p[0], this.T.haut(...p), p[1]], .05); } } if (random() < .25) this.son('chante'); const l = this.de('laie')[0], r = random(), t = r < .22 && l && !l.fuit && l.b.pose !== 'dort' && l.b.pose !== 'couche' && !this.L.some(o => o.sur === l) ? l : r < .45 ? (p => p && [p[0], this.T.haut(...p), p[1]])(e.coin('salle')) : au([...PERCHES.poutre, ...PERCHES.table, ...PERCHES.dedans, ...PERCHES.dehors]); if (t && !(t.length && this.L.some(o => o !== e && hypot(o.x - t[0], o.z - t[2]) < .45))) yield e.voler(t, 3.2); } }
  *_chouette(e) { for (;;) { for (let i = floor(de(3, 6)); i-- > 0;) { if (random() < .35) { const o = au(this.L); if (o !== e) e.regarder(o, 2.5); yield 2.6; } else { e.b.regardV = de(-2.3, 2.3); e.b.penV = de(-.3, .3); yield de(1.2, 3.2); } } if (random() < .7) { this.son('hulule'); e.b.gonfle = 1; yield 1.6; e.b.gonfle = 0; } e.b.regardV = 0; e.b.penV = 0; yield .4; const t = au([...PERCHES.poutre, ...PERCHES.poutre, PERCHES.dehors[3], PERCHES.dehors[0]].filter(p => hypot(p[0] - e.x, p[2] - e.z) > 2.4)); yield e.voler(t, 2.4); e.versCap = atan2(-t[2] * .4 + .4, t[0] * .4 + .3); yield 1; } }
  *_fuite(e, loin) {
    e.fuit = true; e.b.secoue = 0; if (e.oiseau) { yield de(0, .35); if (loin) { const p = au(SORTIES); yield e.voler([p[0], 4.5, p[1]], 5); return; } yield e.voler(au([...PERCHES.poutre, ...PERCHES.dehors].filter(p => hypot(p[0] - e.x, p[2] - e.z) > 2)), 4.2); return; }
    e.prendre('debout_'); e.alerte = 3; yield loin ? de(.05, .5) : .22; if (e.perche) { const p = e.coin('salle', [e.x, e.z], 1.3) || [e.x, e.z + .8]; yield e.bondir([p[0], this.T.haut(...p), p[1]], .15); e.perche = false; } if (loin) { yield e.sortir(true); return; } const p = e.coin(e.dehors() ? 'derriere' : 'jardin') || e.coin('derriere'); if (p) yield e.aller(p, max(2.2, (e.b.E.trot || 1) * (e.esp === 'chevreuil' ? 1.9 : 1.35))); e.prendre('debout'); e.b.regardV = 0; yield 1.5;
  }
  /* ---------- ce que le local appelle ---------- */
  get vifs() { return this.L.some(e => e.chemin || e.vol || e.b.vol); }
  /** Rend [nom, phrase] de l'animal */
  dire(e) { return DIRE[e.esp]; }
  /** Premier toucher : il lève la tête vers nous. */
  remarquer(e) { e.alerte = 1.6; if (e.b.pose === 'dort') e.prendre('couche'); this.son({ laie: 'grogne', marcassin: 'petit', chouette: 'hulule', rougegorge: 'chante' }[e.esp]); }
  /** Toucher encore : il file, et ses voisins sursautent. La vie reprend ensuite. */
  effrayer(e) { if (this.part || e.fuit) return; const V = { laie: this._laie, marcassin: this._marcassin, renard: this._renard, blaireau: this._blaireau, chevreuil: this._chevreuil, ecureuil: this._ecureuil, lapin: this._lapin, chouette: this._chouette, rougegorge: this._oiseau }, file = o => { o.chemin = null; o.sur = null; o.lancer(this._fuite(o, false)); o.apres = q => { q.fuit = false; q.lancer(V[q.esp].call(this, q)); }; }; file(e); this.son(e.oiseau ? 'aile' : 'fuite'); if (e.esp === 'laie') return; for (const o of this.L) if (o !== e && !o.oiseau && hypot(o.x - e.x, o.z - e.z) < 2.4) { o.regarder(e, 1.6); o.alerte = max(o.alerte, .8); } }
  /** Un chasseur arrive : tout le monde dehors. Rend une promesse. */
  partir() { if (this.part) return this.part; this.son('fuite'); for (const e of this.L) { e.chemin = null; e.sur = null; e.lancer(this._fuite(e, true)); } return this.part = new Promise(ok => { this.vide = ok; this.limite = 14; }); }
  empreinte(e, p) { if (e.oiseau || e.perche || e.esp === 'ecureuil') return; e.pas += p; const l = e.b.E.pas * e.b.k * .5; if (e.pas < l) return; e.pas = 0; e.cote = -e.cote; const s = e.L[1] * .18 * e.cote, r = { laie: .085, marcassin: .045, chevreuil: .055, renard: .05, blaireau: .07, lapin: .045 }[e.esp]; this.E.push({ x: e.x + sin(e.cap) * s, z: e.z + cos(e.cap) * s, y: this.T.haut(e.x, e.z) + .012, c: e.cap, r, a: 0 }); if (this.E.length > 220) this.E.shift(); if (e.trace) { e.trace.push([e.x, e.z]); if (e.trace.length > 60) e.trace.shift(); } }
  animer(dt) {
    this.t += dt; for (const e of this.L) e.animer(dt, this.t); const l = this.de('laie')[0]; if (l && l.chemin) { const d = l.trace[l.trace.length - 1]; if (!d || hypot(d[0] - l.x, d[1] - l.z) > .09) { l.trace.push([l.x, l.z]); if (l.trace.length > 60) l.trace.shift(); } }
    { let i = 0; const m = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Vector3()); while (this.E.length && this.E[0].a > 45) this.E.shift(); for (const e of this.E) { e.a += dt; const k = e.r * min(1, (45 - e.a) / 12); if (k <= 0) continue; m.makeRotationY(e.c); m.scale(q.set(k * 1.25, 1, k * .8)); m.setPosition(e.x, e.y, e.z); this.traces.setMatrixAt(i++, m); } this.traces.count = i; this.traces.instanceMatrix.needsUpdate = true; }
    const nuit = this.opt.nuit(); for (const p of this.Y) { const u = p.userData; if ((u.t -= dt) < 0) { u.on = !u.on && nuit && !this.part; u.t = u.on ? de(4, 9) : de(3, 10); } u.k += ((u.on ? 1 : 0) - u.k) * min(1, dt * 5); const c = sin(this.t * .9 + u.i * 2) > .985 ? 0 : 1; p.material.opacity = u.k * c * .95; p.visible = u.k > .02; }
    if (this.vide) { this.limite -= dt; for (const e of this.L.slice()) if (e.fini && !e.apres) { e.liberer(); this.L.splice(this.L.indexOf(e), 1); } if (!this.L.length || this.limite < 0) { const f = this.vide; this.vide = null; f(); } }
  }
  liberer() { for (const e of this.L) e.liberer(); this.L = []; for (const p of this.Y) { this.s.remove(p); p.material.dispose(); } this.tY.dispose(); this.s.remove(this.traces); this.traces.geometry.dispose(); this.traces.material.dispose(); this.traces.dispose(); for (const k in this.M) { this.M[k].g.dispose(); this.M[k].map?.dispose(); } }
}
export { chargerBetes };
