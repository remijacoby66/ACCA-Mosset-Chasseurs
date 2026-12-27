// Le jardin devant le local et le décor de la saison. Tout est construit ici, en formes simples déjà éclairées : un seul dessin pour ce qui ne bouge pas.
import * as THREE from './vendor/three.module.min.js';
import { ambiant } from './ambiance.js';
import { Bati } from './bati.js';
import { BUISSONS, herbes, fleurs, buisson, conifere, pierre } from './nature.js';
import { SOLEIL } from './soleil.js';
import { foyer, FOYER } from './atmosphere.js';

const FIXE = 1, Z = 4.1, X = 4.7, V = (x, y, z) => new THREE.Vector3(x, y, z), T2 = Math.PI * 2;
const hasard = g => () => (g = (g * 16807) % 2147483647) / 2147483647;

/** 'auto' ou une saison → 'ouverture', 'automne', 'noel', 'hiver', 'printemps', 'ete' */
export const SAISONS = ['ouverture', 'automne', 'noel', 'hiver', 'printemps', 'ete'];
export function saisonActuelle(d = new Date()) {
  const m = d.getMonth() + 1, j = m * 100 + d.getDate(), un = new Date(d.getFullYear(), 8, 1).getDay(), dim = 1 + (7 - un) % 7 + 7; // 2e dimanche de septembre
  if (j >= 1201 || j <= 106) return 'noel'; if (m === 9 && d.getDate() >= dim - 3 && d.getDate() <= dim + 8) return 'ouverture'; return j < 320 ? 'hiver' : j < 621 ? 'printemps' : j < 910 ? 'ete' : 'automne';
}

function jardin(b) {
  const r = hasard(97), bois = '#8a5a33';
  // mare : berge, eau (à part), pierres, roseaux
  for (let i = 0; i < 17; i++) { const a = i / 17 * T2 + r() * .15, k = 1 + r() * .07, s = .13 + r() * .13; b.boule([MARE.x + Math.cos(a) * MARE.a * k, -.08, MARE.z + Math.sin(a) * MARE.b * k, r() * 3, r() * 3, 0, 1.25, .75, 1], s, ['#8d8f8c', '#a3a29a', '#7d7f80'][i % 3], 0); }
  for (const [a, n] of [[2.7, 9], [3.5, 7], [-.35, 6]]) for (let i = 0; i < n; i++) { const x = MARE.x + Math.cos(a) * MARE.a * .95 + (r() - .5) * .5, z = MARE.z + Math.sin(a) * MARE.b * .95 + (r() - .5) * .34, h = .5 + r() * .45, p = (r() - .5) * .3; b.cone([x, h / 2 - .1, z, p, 0, p], .022, h, i % 2 ? '#5f8a3a' : '#79a045', 3); if (i % 3 === 0) b.tube([x + .03, h * .92, z, p, 0, p], .035, .03, .16, '#6b3f22', 6); }
  for (const [x, z, s] of [[-.45, .30, .15], [.55, -.22, .12], [.32, .32, .10]]) b.poser(new THREE.CircleGeometry(s, 9, .4, 5.5).rotateX(-Math.PI / 2), [MARE.x + x, -.082, MARE.z + z], '#5c9a45', { sol: 0 }); b.boule([MARE.x - .42, -.05, MARE.z + .30], .05, '#f6c9d8', 0, { sol: 0 });
  // pas japonais, des marches jusqu'à la mare
  for (const [x, z, s] of [[2.75, 5.25, .30], [2.25, 5.75, .26], [1.62, 6.0, .30], [.95, 5.95, .25], [.32, 5.75, .28], [-.35, 5.68, .25], [-.98, 5.85, .29], [-1.6, 6.15, .25]]) b.tube([x, -.105, z, 0, r() * 3, 0, 1.1, 1, .82], s, s * .94, .05, '#a9a499', 8, { sol: 0, v: .03 });
  // banc de rondins face à la mare
  b.boite([-1.15, .24, 8.15, 0, -.55, 0], [1.25, .09, .36], '#a87443'); for (const k of [-.45, .45]) b.tube([-1.15 + Math.cos(.55) * k, .04, 8.15 + Math.sin(.55) * k], .11, .11, .32, bois, 7);
  // tas de bois et brouette contre la terrasse
  for (let l = 0; l < 3; l++) for (let i = 0; i < 5 - l; i++) { const x = -2.15 + i * .25 + l * .125, y = .02 + l * .21; b.tube([x, y, 4.72, Math.PI / 2, 0, 0], .118, .118, .62, '#7c5231', 12, { v: .05 }); b.poser(new THREE.CircleGeometry(.10, 12), [x, y, 5.035], '#dcb27b', { v: .08 }); }
  foyer(b);
  // champignons
  for (const [x, z] of [[-.95, 7.05], [-.78, 7.2], [-5.6, 6.6], [-5.42, 6.72]]) { b.tube([x, -.05, z], .025, .03, .12, '#f0e4cc', 6); b.poser(new THREE.SphereGeometry(.075, 8, 4, 0, T2, 0, 1.6), [x, 0, z], '#c0522d'); }
}
/** Buissons autour du local (les mêmes endroits que dans le décor) et premier plan, derrière la clôture. */
function verdure(b, noel, niv) {
   const L = [...BUISSONS, [5.9, 12.6, 1.05], [4.6, 13.3, .85], [-5.6, 12.9, .95], [-4.3, 13.5, .8]]; L.forEach(([x, z, r], i) => buisson(b, x, z, r, { n: Math.round((420 + 1250 * r * r) * [1.25, .9, .38, .3][niv]), baies: i % 4 === 1 ? 14 : 0, c: i % 3 === 2 ? ['#3d5a24', '#74933d', '#b4c868'] : undefined }));
  for (const [x, z, s, g] of [[4.0, 12.35, .30, 1], [3.35, 12.0, .20, 2], [2.7, 12.55, .13, 3], [-.6, 9.2, .19, 4], [-3.1, 12.5, .16, 5]]) pierre(b, x, z, s, g);
  if (noel) conifere(b, -7.4, -.35, 11.6, 3.3, { neige: .78, palmes: niv > 1 ? 11 : 15, etages: 10, large: .30, g: 9, c: ['#16382c', '#2b5d47', '#4f8a68'] });
}
const MARE = { x: -3.5, z: 7.15, a: 1.35, b: .86 };

/* ---------- décor de saison : fixe (b), ampoules (pts), toiles ---------- */
const COUL = ['#ff4b38', '#ffd24a', '#43c46b', '#4aa8ff', '#ff8a2b'];
function fil(b, A, B, creux, n, c = '#2f3a2c') { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, p = V(...A).lerp(V(...B), t); p.y -= creux * 4 * t * (1 - t); P.push(p); } for (let i = 0; i < n; i++) { const a = P[i], q = P[i + 1], d = q.clone().sub(a), l = d.length(), m = a.clone().add(q).multiplyScalar(.5), g = new THREE.BoxGeometry(.018, .018, l); g.lookAt(d); b.poser(g, [m.x, m.y, m.z], c, { sol: 0, v: 0 }); } return P; }
const MURS = [[[-4.55, 2.58, -Z + .16], [-1.55, 2.58, -Z + .16]], [[-1.55, 2.58, -Z + .16], [1.45, 2.58, -Z + .16]], [[1.45, 2.58, -Z + .16], [4.5, 2.58, -Z + .16]], [[X - .16, 2.58, -3.9], [X - .16, 2.58, -1.2]], [[X - .16, 2.58, -1.2], [X - .16, 2.58, 1.6]]];
function sapin(b, pts, x, y, z, h) {
  const bord = conifere(b, x, y, z, h, { palmes: 18, etages: 10, large: .33 });
  // la guirlande en spirale, puis les boules
  const n = Math.round(46 + h * 14); let A = null; for (let i = 0; i < n; i++) { const t = .03 + .86 * i / n, P = bord(t, i * .56, 1.05); P[1] += .012 * h; if (i % 2 === 0) pts.push([...P, '#ffdf8a', 0]); if (A) { const d = V(P[0] - A[0], P[1] - A[1], P[2] - A[2]), l = d.length(), g = new THREE.BoxGeometry(.012, .012, l); g.lookAt(d); b.poser(g, [(A[0] + P[0]) / 2, (A[1] + P[1]) / 2 - .006, (A[2] + P[2]) / 2], '#e8c24e', { sol: 0, v: 0 }); } A = P; }
  const B = ['#e0392b', '#f0b429', '#2f7fd6', '#e0392b', '#f4f0e6', '#e8761f']; for (let i = 0; i < 24; i++) { const P = bord(.02 + .84 * (i / 24) ** 1.12, i * 2.4 + .3, 1.02); b.boule([P[0], P[1] - h * .012, P[2]], h * .026, B[i % 6], 2, { sol: 0 }); }
  pts.push([x, y + h * 1.03, z, '#ffd24a', 1]); for (let i = 0; i < 5; i++) b.cone([x + Math.sin(i / 5 * T2) * h * .035, y + h * 1.03 + Math.cos(i / 5 * T2) * h * .035, z, 0, 0, -i / 5 * T2], h * .02, h * .07, '#ffcf3f', 4, { sol: 0, feu: 1 });
}
function citrouille(b, x, y, z, s) { for (let i = 0; i < 8; i++) { const a = i / 8 * T2; b.boule([x + Math.cos(a) * s * .42, y + s * .5, z + Math.sin(a) * s * .42, 0, 0, 0, .62, .72, .62], s, i % 2 ? '#e87a1e' : '#f28c2c', 1, { v: .02 }); } b.tube([x, y + s * 1.25, z, 0, 0, .2], s * .13, s * .09, s * .4, '#5f7a35', 5); }
const paquet = (b, x, y, z, a, w, h, c, d) => { b.boite([x, y + h / 2, z, 0, a, 0], [w, h, w * .8], c, { v: .02 }); b.boite([x, y + h / 2, z, 0, a, 0], [w * 1.02, h * 1.02, w * .14], d, { v: 0 }); b.boite([x, y + h / 2, z, 0, a, 0], [w * .14, h * 1.02, w * .82], d, { v: 0 }); };
const DECORS = {
  noel(b, pts) {
    let k = 0; for (const [A, B] of MURS) for (const p of fil(b, A, B, .16, 8)) { pts.push([p.x + (A[0] === B[0] ? -.03 : 0), p.y - .05, p.z + (A[0] === B[0] ? 0 : .03), COUL[k++ % 5], 0]); }
    sapin(b, pts, -3.72, 0, 3.45, 1.75); paquet(b, -3.12, 0, 3.62, .3, .30, .24, '#c8372d', '#ffe08a'); paquet(b, -3.35, 0, 3.02, -.4, .24, .30, '#2f7f55', '#fff3d6'); paquet(b, -2.78, 0, 3.80, -.2, .20, .16, '#3b6fb0', '#ffe08a');
    // couronne au-dessus de la porte
    for (let i = 0; i < 16; i++) { const a = i / 16 * T2; b.boule([PORTEX + Math.cos(a) * .2, 1.62 + Math.sin(a) * .2, -Z + .06], .065, i % 2 ? '#2f6f43' : '#3c8452', 0, { sol: 0 }); if (i % 4 === 1) b.boule([PORTEX + Math.cos(a) * .2, 1.62 + Math.sin(a) * .2, -Z + .13], .03, '#d8392b', 1, { sol: 0 }); } b.boite([PORTEX, 1.41, -Z + .13], [.16, .07, .04], '#d8392b', { sol: 0 });
    // bonnet du sanglier
    const [x, y, z] = [SANGLIER[0], SANGLIER[1], SANGLIER[2]]; b.tube([x, y, z, .25, 0, 0], .17, .17, .08, '#fffaf0', 12, { sol: 0, v: .02 }); b.cone([x + .02, y + .17, z, .25, 0, -.18], .155, .34, '#d2342a', 12, { sol: 0, v: .02 }); b.boule([x + .09, y + .35, z + .05], .055, '#fffaf0', 1, { sol: 0 });
    sapin(b, pts, -5.55, -.12, 6.15, 2.0); // dehors
  },
  automne(b) {
    citrouille(b, 1.35, -.12, 4.95, .24); citrouille(b, .85, -.12, 5.12, .17); citrouille(b, 3.98, -.12, 5.05, .20); citrouille(b, -3.55, 0, 3.72, .19);
    const r = hasard(23), C = ['#d9772b', '#e8a33a', '#b8492a', '#c98a2e', '#a63b22']; const f = (x, y, z, s) => b.poser(new THREE.CircleGeometry(s, 5).rotateX(-Math.PI / 2), [x, y, z, (r() - .5) * .5, r() * 6, (r() - .5) * .5, 1, 1, .62], C[Math.floor(r() * 5)], { sol: 0, v: .1 });
    for (let i = 0; i < 420; i++) { const x = -8 + r() * 16, z = 4.6 + r() * 6; if (Math.hypot((x - MARE.x) / MARE.a, (z - MARE.z) / MARE.b) < .8) continue; f(x, -.10, z, .05 + r() * .05); } for (let i = 0; i < 160; i++) f(5.3 + r() * 5, -.10, -6 + r() * 12, .05 + r() * .05); for (let i = 0; i < 14; i++) f(PORTEX + (r() - .5) * 1.3, .014, -Z + .3 + r() * 1.2, .045);
    // panier de châtaignes et de cèpes
    b.tube([-2.95, .12, 3.72], .17, .22, .22, '#b07a3f', 10); for (let i = 0; i < 12; i++) b.boule([-2.95 + (r() - .5) * .28, .24, 3.72 + (r() - .5) * .28], .045, '#6b3218', 0, { sol: 0 }); for (const [x, z] of [[-3.02, 3.64], [-2.88, 3.78]]) { b.tube([x, .29, z], .03, .025, .1, '#f0e2c4', 6, { sol: 0 }); b.poser(new THREE.SphereGeometry(.075, 8, 4, 0, T2, 0, 1.6), [x, .32, z], '#8a5427', { sol: 0 }); }
    for (const [x, z] of [[-4.9, 5.35], [1.9, 6.75]]) { for (let i = 0; i < 60; i++) { const a = r() * T2, q = Math.sqrt(r()) * .5; f(x + Math.cos(a) * q, -.09 + (1 - q * 2) * .22, z + Math.sin(a) * q, .08); } } // feuilles ratissées
  },
  ouverture(b) {
    let k = 0; const F = ['#f26a0f', '#fff1d0', '#2f7f55'], tri = (p, n) => { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([-.11, 0, 0, 0, -.25, 0, .11, 0, 0, .11, 0, 0, 0, -.25, 0, -.11, 0, 0], 3)); b.poser(s, [p.x, p.y, p.z, 0, n, 0], F[k++ % 3], { sol: 0, v: .03 }); };
    for (const [A, B] of MURS) { const cote = A[0] === B[0], P = fil(b, A, B, .14, 9, '#efe3c8'); P.forEach((p, i) => { if (i % 9) tri(p, cote ? -Math.PI / 2 : 0); }); }
    const P = fil(b, [-7.0, 1.3, 5.9], [-1.0, 1.3, 9.3], .35, 14, '#efe3c8'); P.forEach((p, i) => { if (i % 14) tri(p, -.66); }); for (const [x, z] of [[-7.0, 5.9], [-1.0, 9.3]]) b.tube([x, .6, z], .05, .04, 1.45, '#8a5a33', 6);
  },
  printemps(b) { const r = hasard(61), C = ['#f7d94c', '#ffffff', '#e88bb2', '#b58be0', '#f0605a']; for (let i = 0; i < 230; i++) { const g = Math.floor(r() * 9), x = [-6, -4.8, -2.4, -1.9, 1.7, 2.6, -5.6, 3.6, .9][g] + (r() - .5) * 1.5, z = [5.2, 8.7, 5.4, 8.9, 7.2, 6.4, 7.9, 5.6, 8.2][g] + (r() - .5) * 1.0; if (Math.hypot((x - MARE.x) / (MARE.a + .2), (z - MARE.z) / (MARE.b + .2)) < 1) continue; const h = .10 + r() * .12; b.tube([x, h / 2 - .12, z], .009, .008, h, '#5d9440', 3, { sol: 0 }); b.boule([x, h - .11, z, 0, 0, 0, 1, .6, 1], .045, C[g % 5], 0, { sol: 0 }); } b.tube([-3.55, .13, 3.7], .13, .17, .26, '#b5633a', 9); for (let i = 0; i < 14; i++) b.boule([-3.55 + (r() - .5) * .34, .34 + r() * .16, 3.7 + (r() - .5) * .34], .06, C[i % 5], 0, { sol: 0 }); for (let i = 0; i < 10; i++) b.boule([-3.55 + (r() - .5) * .3, .3 + r() * .08, 3.7 + (r() - .5) * .3], .07, '#5d9440', 0, { sol: 0 }); },
  ete(b) { DECORS.printemps(b); }, hiver() {},
};
const PORTEX = .62, SANGLIER = [.565, 2.90, -3.70];
/** Les endroits où l'on ne marche plus quand le décor est posé : [x, z, rayon] */
export const ENCOMBRE = { noel: [[-3.72, 3.45, .75], [-2.95, 3.75, .5]], automne: [[-3.55, 3.72, .45], [-2.95, 3.72, .45]], printemps: [[-3.55, 3.7, .4]], ete: [[-3.55, 3.7, .4]] };

const TEINTE = { automne: [.95, .55, .16, .30], noel: [.62, .95, .55, .06], hiver: [.86, .82, .56, .22], ouverture: [.9, .7, .2, .12], printemps: [.42, .85, .22, .12], ete: [.85, .85, .25, .14] };

export class Dehors {
  constructor(scene, matiere, tOmb) {
    this.s = scene; this.t = 0; this.mat = matiere({ side: THREE.DoubleSide }); const b = new Bati(); jardin(b); this._fixe(b);
    // eau : reflets qui bougent doucement, sans rien recalculer
    const g = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(MARE.a * .99, 1, MARE.b * .99); this.eau = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, jour: ambiant.uDehors, gel: ambiant.uNeige, lampes: ambiant.uLampes, jet: ambiant.uJet, vers: { value: SOLEIL }, pluie: { value: 0 }, feu: { value: 0 } }, vertexShader: 'varying vec2 p; varying vec3 W; void main() { p = position.xz; vec4 q = modelMatrix * vec4(position, 1.); W = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `uniform float t, gel, lampes, jet, pluie, feu; uniform vec3 jour, vers; varying vec2 p; varying vec3 W;
      float h1(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float bru(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
      float onde(vec2 q) { return bru(q * 2.3 + vec2(t * .22, -t * .16)) + .50 * bru(q * 5.1 + vec2(-t * .31, t * .27)) + .14 * bru(q * 12. + t * .5); }
      // ronds de pluie : une goutte par case, à un endroit et un moment différents à chaque fois
      vec3 gouttes(vec2 q) { vec3 s = vec3(0.); for (int k = 0; k < 2; k++) { vec2 g = q * (k == 0 ? 2.6 : 3.7) + float(k) * 7.3, i = floor(g); float h = h1(i + float(k) * 13.), c = t * (.85 + .5 * h) + h * 9., u = fract(c); vec2 o = .32 + .36 * vec2(h1(i + floor(c)), h1(i + floor(c) + 5.7)), d = fract(g) - o; float l = length(d), w = l - u * .34, v = smoothstep(.055, 0., abs(w)) * (1. - u); s += vec3(d / max(l, .01) * sin(w * 70.) * v, v); } return s; }
      void main() { float r = length(p / vec2(${MARE.a}, ${MARE.b})), e = .035, a = onde(p), f = 1. - gel; vec3 G = pluie > .01 ? gouttes(p) * pluie * f : vec3(0.); vec3 n = normalize(vec3((a - onde(p + vec2(e, 0.))) * f * .62 + G.x * .8, 1., (a - onde(p + vec2(0., e))) * f * .62 + G.y * .8)), V = normalize(cameraPosition - W), R = reflect(-V, n);
        // le fond : galets et vase, puis l'eau qui devient plus sombre au milieu
        vec2 g = p + n.xz * .10; float ga = bru(g * 9.) * .6 + bru(g * 21.) * .4, prof = smoothstep(1.02, .30, r); vec3 fond = mix(vec3(.20, .16, .09), vec3(.34, .31, .22), ga) * vec3(.75, 1., .92), c = mix(fond, vec3(.012, .085, .105), .30 + .66 * prof);
        float ca = pow(1. - abs(2. * fract(a * 1.15) - 1.), 5.); c += vec3(.20, .30, .22) * ca * (1. - prof * .75) * jet * .55;   // filets de lumière au fond
        // le ciel, ses nuages et la lisière qui se reflètent
        float nu = bru(R.xz / max(.25, R.y) * 1.7 + vec2(t * .012, 0.) + 4.) * .65 + bru(R.xz / max(.25, R.y) * 4.1 + vec2(t * .02, 2.)) * .35; vec3 ciel = mix(vec3(.62, .78, .88), vec3(.16, .40, .68), smoothstep(.35, .95, R.y)); ciel = mix(ciel, vec3(.96, .97, .98), smoothstep(.50, .74, nu) * .85 * (1. - .85 * min(1., lampes))); ciel = mix(vec3(.05, .10, .045), ciel, smoothstep(.30, .52, R.y + .10 * bru(R.xz * 14.)));
        float F = .10 + .90 * pow(1. - max(0., dot(V, n)), 3.2); c = mix(c, ciel, min(1., F * 1.25)); c *= jour;
        c += vec3(1., .93, .78) * jet * pow(max(0., dot(R, normalize(vers + vec3(-.25, .25, -.55)))), 260.) * 1.6 + min(1., lampes) * vec3(.7, .8, 1.) * step(.9965, h1(floor((R.xz / max(.3, R.y)) * 34.))) * .5;   // éclats de soleil, ou de lune
        c += lampes * vec3(1.25, .62, .20) * smoothstep(-.05, -.75, R.z) * smoothstep(.85, .40, R.y) * (.05 + .42 * smoothstep(.50, .85, a * .60));   // le local éclairé se reflète le soir
        c += feu * (.35 + .65 * min(1., lampes)) * vec3(1.3, .50, .12) * pow(max(0., dot(R, normalize(vec3(${FOYER.x}, .55, ${FOYER.z}) - W * vec3(1., 0., 1.)))), 14.) * (.55 + .45 * sin(t * 8. + a * 6.)) * .8 + G.z * vec3(.55, .62, .66) * jour * .55;   // le feu de camp se reflète, les gouttes accrochent la lumière
        c = mix(c, (vec3(.60, .74, .83) + .10 * bru(p * 5.) + .12 * step(.93, bru(p * vec2(3., 11.)))) * jour, gel * .88); c *= mix(.55, 1., smoothstep(1.02, .90, r)); c += vec3(.55, .62, .60) * jour * smoothstep(.022, .0, abs(r - .955 - .012 * sin(a * 9.))) * .35 * f; gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }` })); this.eau.position.set(MARE.x, -.095, MARE.z); scene.add(this.eau);
    // canards, lapin et oiseaux
    const canard = m => { const c = new Bati(); c.poser(new THREE.SphereGeometry(.13, 10, 7), [0, .03, 0, 0, 0, 0, 1.45, .8, .92], m ? '#b9b2a4' : '#a07a4e', { lisse: 1, v: 0, sol: 0 }); c.poser(new THREE.SphereGeometry(.115, 9, 6), [.09, .035, 0, 0, 0, 0, 1, .86, .92], m ? '#6b3a24' : '#8d6740', { lisse: 1, v: 0, sol: 0 }); c.cone([-.21, .07, 0, 0, 0, 1.15], .05, .13, m ? '#2f3230' : '#7d5a38', 6, { sol: 0 }); c.tube([.13, .12, 0, 0, 0, -.2], .045, .04, .12, m ? '#1f6b45' : '#a07a4e', 8, { sol: 0 }); if (m) c.tube([.125, .085, 0, 0, 0, -.2], .05, .05, .02, '#ffffff', 8, { sol: 0 }); c.poser(new THREE.SphereGeometry(.07, 9, 7), [.155, .20, 0], m ? '#1f6b45' : '#96703f', { lisse: 1, v: 0, sol: 0 }); c.boite([.235, .185, 0], [.09, .022, .05], '#f0b13a', { sol: 0 }); for (const k of [-1, 1]) c.boule([.19, .22, .055 * k], .012, '#101010', 0, { sol: 0 }); return this._bete(c); };
    this.canards = [canard(1), canard(0)].map((o, i) => ({ o, a: i * 2.6, i })); this.lapin = this._bete((() => { const c = new Bati(), k = '#a5815c'; c.poser(new THREE.SphereGeometry(.11, 9, 7), [-.03, .11, 0, 0, 0, .15, 1.3, 1, .9], k, { lisse: 1, v: 0, sol: 0 }); c.poser(new THREE.SphereGeometry(.075, 9, 7), [.13, .19, 0], '#b08c66', { lisse: 1, v: 0, sol: 0 }); for (const s of [-1, 1]) { c.poser(new THREE.SphereGeometry(.03, 6, 5), [.10, .31, .03 * s, .12 * s, 0, .22, .7, 2.9, .45], '#a5815c', { lisse: 1, v: 0, sol: 0 }); c.boule([.185, .205, .045 * s], .011, '#101010', 0, { sol: 0 }); c.boite([.06, .025, .05 * s], [.1, .045, .04], '#94714d', { sol: 0 }); } c.boule([-.175, .13, 0], .04, '#fbf6ea', 1, { sol: 0 }); return c; })()); this.lap = { x: 1.7, z: 6.6, cap: 0, att: 2, s: 0 };
    const gO = new THREE.BufferGeometry(); gO.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .10, 0, 0, -.05, -.44, 0, -.12, 0, 0, .10, .44, 0, -.12, 0, 0, -.05, 0, .02, .24, -.045, .02, .02, .045, .02, .02, -.045, .02, .02, 0, .02, -.26, .045, .02, .02], 3)); gO.setAttribute('aile', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], 1));
    this.vol = new THREE.InstancedMesh(gO, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, jour: ambiant.uDehors }, vertexShader: 'attribute float aile; uniform float t; void main() { vec3 p = position; p.y += aile * sin(t * 9. + float(gl_InstanceID) * 1.7) * .24; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.); }', fragmentShader: 'uniform vec3 jour; void main() { gl_FragColor = vec4(vec3(.05, .055, .07) * jour, 1.);\n#include <colorspace_fragment>\n}' }), 7); this.vol.frustumCulled = false; this.vol.visible = false; this.prochainVol = 6; scene.add(this.vol);
    this.omb = new THREE.Mesh(new THREE.PlaneGeometry(.5, .36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tOmb, transparent: true, depthWrite: false, opacity: .6 })); scene.add(this.omb);
    // bonhomme de neige : seulement quand il neige
    { const c = new Bati(), bl = '#f4f8fc'; for (const [y, s] of [[.18, .36], [.68, .27], [1.06, .19]]) c.poser(new THREE.SphereGeometry(s, 14, 10), [.0, y, 0], bl, { lisse: 1, v: 0 }); c.cone([.02, 1.05, .26, Math.PI / 2, 0, 0], .035, .22, '#f08a2a', 6); for (const k of [-1, 1]) { c.boule([.07 * k, 1.12, .17], .022, '#17191c', 0); c.tube([.38 * k, .8, 0, 0, 0, -1.0 * k], .018, .012, .42, '#6b4526', 5); } for (const y of [.62, .76]) c.boule([0, y, .27], .026, '#17191c', 0); c.boite([0, .9, 0], [.36, .07, .36], '#f26a0f'); c.tube([0, 1.24, 0], .2, .2, .03, '#40582f', 12); c.tube([0, 1.32, 0], .14, .12, .16, '#40582f', 12); const o = this.neige = new THREE.Mesh(c.fin(), this.mat); o.position.set(-4.0, -.12, 5.15); o.rotation.y = -.3; o.layers.set(FIXE); o.visible = false; scene.add(o); }
    // ampoules de Noël
    this.lum = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { t: { value: 0 }, px: { value: 1 }, nuit: ambiant.uLampes }, vertexShader: 'attribute vec4 feu; uniform float t, px; varying vec4 f; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; float k = fract(sin(dot(position, vec3(12.9, 78.2, 37.7))) * 437.5); f = vec4(feu.rgb, .72 + .28 * sin(t * 1.7 + k * 6.28)); gl_PointSize = px * (.20 + feu.a * .22) * projectionMatrix[1][1] * .5 / -q.z; }',
      fragmentShader: 'varying vec4 f; uniform float nuit; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float n = smoothstep(.34, .22, d); gl_FragColor = vec4(mix(f.rgb * f.a, vec3(1.), .35 * smoothstep(.2, 0., d)) * n + f.rgb * pow(1. - d, 2.) * f.a * (.45 + .5 * nuit) * (1. - n), n);\n#include <colorspace_fragment>\n}' })); this.lum.frustumCulled = false; this.lum.visible = false; scene.add(this.lum);
  }
  _fixe(b) { const o = new THREE.Mesh(b.fin(), this.mat); o.matrixAutoUpdate = false; o.layers.set(FIXE); this.s.add(o); return o; }
  _bete(b) { const o = new THREE.Mesh(b.fin(), this.mat); this.s.add(o); return o; }
  /** Pose le décor de la saison ; rend vrai si quelque chose a changé. */
  saison(n) {
    if (!SAISONS.includes(n)) n = n === 'aucune' ? n : saisonActuelle(); if (n === this.n) return false; this.n = n; if (this.dec) { this.s.remove(this.dec); this.dec.geometry.dispose(); this.dec = null; } if (!this.pre && n !== 'aucune') { const h = new Bati(); herbes(h, [1500, 1100, 480, 320][this.niv || 0]); if (n !== 'hiver') fleurs(h, [34, 28, 18, 0][this.niv || 0]); this.pre = this._fixe(h); this._clairsemer(); } const b = new Bati(), pts = []; DECORS[n]?.(b, pts); if (n !== 'aucune') verdure(b, n === 'noel', this.niv || 0); if (b.n) this.dec = this._fixe(b); ambiant.uSaison.value.set(...(TEINTE[n] || [1, 1, 1, 0])); ambiant.uVert.value = n === 'ete' ? 1 : n === 'printemps' ? .9 : n === 'ouverture' ? .6 : 0; ambiant.uGivre.value = n === 'noel' ? 1 : 0;
    const g = this.lum.geometry; this.lum.visible = pts.length > 0; if (pts.length) { const c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('feu', new THREE.Float32BufferAttribute(pts.flatMap(p => { c.set(p[3]); return [c.r, c.g, c.b, p[4]]; }), 4)); } return true;
  }
  /** Sous la neige, seules quelques touffes dépassent. */
  _clairsemer() { const g = this.pre?.geometry; if (g) g.setDrawRange(0, this.froid ? Math.floor(g.attributes.position.count / 5 / 9) * 9 : Infinity); }
  /** neige : 0 à 1. Rend vrai si le bonhomme vient d'apparaître ou de fondre. */
  temps(neige, pluie) { this.froid = neige > .5; this.sec = !(neige > .1 || pluie > .1); const v = neige > .5; if (v === this.neige.visible) return false; this.neige.visible = v; this._clairsemer(); return true; }
  animer(dt, px, nuit) {
    const t = this.t = (this.t + dt) % 3600; { const E = this.eau.material.uniforms; E.t.value = t; E.pluie.value = this.eauPluie || 0; E.feu.value = this.eauFeu || 0; } const L = this.lum.material.uniforms; L.t.value = t; L.px.value = px;
    for (const c of this.canards) { const a = c.a + t * .16, k = .56 + .12 * Math.sin(t * .23 + c.i * 2), x = Math.cos(a) * MARE.a * k, z = Math.sin(a) * MARE.b * k; c.o.visible = !this.froid; c.o.position.set(MARE.x + x, -.085 + .008 * Math.sin(t * 2.2 + c.i), MARE.z + z); c.o.rotation.set(0, -a - Math.PI / 2 * 1.0, .04 * Math.sin(t * 1.7 + c.i)); }
    // le lapin : quelques bonds, puis il s'arrête et regarde autour de lui
    const l = this.lap; if (l.s > 0) { l.s -= dt; const v = Math.min(dt, .1) * .95; l.x += Math.cos(l.cap) * v; l.z -= Math.sin(l.cap) * v; if (l.s <= 0) { l.s = 0; l.att = 1.5 + Math.random() * 5; } } else if ((l.att -= dt) < 0) { const bx = -2.4 + Math.random() * 5.6, bz = [5.3 + Math.random() * .5, 8 + Math.random() * .9][+(Math.random() < .5)], d = Math.hypot(bx - l.x, bz - l.z); l.cap = Math.atan2(-(bz - l.z), bx - l.x); l.s = Math.min(1.6, d / .95); const fx = l.x + Math.cos(l.cap) * l.s * .95, fz = l.z - Math.sin(l.cap) * l.s * .95; if (Math.hypot(fx, fz - 7) < 1.15 || Math.hypot((fx - MARE.x) / (MARE.a + .4), (fz - MARE.z) / (MARE.b + .4)) < 1 || Math.hypot(fx + 1.15, fz - 8.15) < .8 || Math.hypot(fx - FOYER.x, fz - FOYER.z) < 1.35) { l.s = 0; l.att = .05; } }
    const s = l.s > 0 ? Math.abs(Math.sin(l.s * 7.5)) : 0; this.lapin.position.set(l.x, -.12 + s * .16, l.z); this.lapin.rotation.set(0, l.cap + (l.s ? 0 : .25 * Math.sin(t * .8)), l.s ? .25 * Math.cos(l.s * 7.5) : 0); this.omb.position.set(l.x, -.105, l.z);
    // un vol d'oiseaux passe de temps en temps, le jour et par temps sec
    if (this.vol.visible) { const k = this.k += dt / 11; if (k > 1) { this.vol.visible = false; this.prochainVol = 25 + Math.random() * 40; } else { const m = this._m || (this._m = new THREE.Matrix4()), a = this.dv, E = this._e || (this._e = V(.85, .85, .85)); for (let i = 0; i < 7; i++) { const r = Math.ceil(i / 2), c = i % 2 ? 1 : -1, x = -15 + 30 * k - r * .42, z = c * r * .36; m.makeRotationY(Math.PI / 2 - a).scale(E); m.setPosition(x * Math.cos(a) - z * Math.sin(a), 2.6, -7.2 + x * Math.sin(a) + z * Math.cos(a)); this.vol.setMatrixAt(i, m); } this.vol.instanceMatrix.needsUpdate = true; this.vol.material.uniforms.t.value = t; } } else if (this.sec && nuit < .9 && (this.prochainVol -= dt) < 0) { this.vol.visible = true; this.k = 0; this.dv = -.35 + Math.random() * .5; }
  }
}
