// La grande table du local : plateau, bancs, tabourets et casse-croûte. Tout est posé sur le calque fixe, donc dessiné une seule fois.
import * as THREE from './vendor/three.module.min.js';

/** Centre, longueur, largeur et hauteur de la table (m) ; siege : hauteur des assises. */
export const TABLE = { x: -.35, z: 2.62, l: 3.5, p: .84, h: .66, siege: .42 };
/** Places assises : [x, z, cap]. Quatre sur le banc, face à nous, puis une à chaque bout. */
export const SIEGES = [[.48, -.80, 0], [-.48, -.80, 0], [2.12, .02, -1.12], [-2.12, .02, 1.12], [1.40, -.80, -.12], [-1.40, -.80, .12]].map(([x, z, c]) => [TABLE.x + x, TABLE.z + z, c]);
/** Ce que la table occupe : [x0, z0, x1, z1] */
export const EMPRISE = [TABLE.x - 2.45, TABLE.z - 1.10, TABLE.x + 2.45, TABLE.z + .62];

const { cos, sin, PI, max, min } = Math;
export class Lot {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
  /** point : position, clarté, teinte linéaire */
  pt(p, n, t, uv, o = 1) { const l = o * (.62 + .30 * max(0, n[1]) + .16 * max(0, n[2]) + .08 * n[0]) * (.62 + .38 * min(1, p[1] / .5)); this.p.push(...p); this.c.push(...t.map(v => Math.sqrt(min(1, v * l * 1.25 / 1.8)))); this.u.push(...uv); return this.p.length / 3 - 1; }
  /** Pavé aux arêtes adoucies, tourné de ry autour de son centre et penché de rz ; le fil du bois suit x (fil = 0) ou y (fil = 1). */
  pave(c, d, t, { ry = 0, rz = 0, fil = 0, b = .008, g = 0 } = {}) {
    const [a, h, e] = d.map(v => v / 2), tour = v => { const x = v[0] * cos(rz) - v[1] * sin(rz), y = v[0] * sin(rz) + v[1] * cos(rz); return [x * cos(ry) + v[2] * sin(ry), y, -x * sin(ry) + v[2] * cos(ry)]; }, dep = Math.random() * 7 + g;
    const D = [a, h, e]; for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const u = (k + 1) % 3, w = (k + 2) % 3, N = [0, 0, 0]; N[k] = s; const bb = min(b, D[0] * .5, D[1] * .5, D[2] * .5), rang = [[-1, -1], [1, -1], [1, 1], [-1, 1]], id = [];
      for (const r of [0, 1]) for (const [x, y] of rang) { const v = [0, 0, 0], n = [...N]; v[k] = s * (r ? D[k] - bb : D[k]); v[u] = x * (r ? D[u] : D[u] - bb); v[w] = y * (r ? D[w] : D[w] - bb); if (r) { n[u] = x * .6; n[w] = y * .6; } const q = tour(v), m = tour(n); id.push(this.pt([q[0] + c[0], q[1] + c[1], q[2] + c[2]], m, t, fil ? [v[1] * .8 + dep, (v[0] + v[2]) * 1.5 + dep * .37] : [v[0] * .8 + dep, (v[1] + v[2]) * 1.5 + dep * .37], r ? .66 : 1)); }
      const f = s > 0 ? (x, y, z) => this.i.push(x, y, z) : (x, y, z) => this.i.push(x, z, y); f(id[0], id[1], id[2]); f(id[0], id[2], id[3]); for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; f(id[4 + q], id[4 + n], id[n]); f(id[4 + q], id[n], id[q]); } } }
  /** Objet tourné : profil [[rayon, hauteur, teinte?], …] */
  tourne(c, P, t, n = 16, ec = 1) { let av = null; P.forEach(([r, y, tt], j) => { const li = []; const [r0, y0] = P[max(0, j - 1)], [r1, y1] = P[min(P.length - 1, j + 1)], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; li.push(this.pt([c[0] + r * sin(a), c[1] + y, c[2] + r * cos(a) * ec], [nr * sin(a), ny, nr * cos(a)], tt || t, [i / n * .2, y])); } if (av) for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.i.push(av[i], av[k], li[k], av[i], li[k], li[i]); } av = li; }); }
  /** Grossit ce qui vient d'être posé depuis le point n, autour de c. */
  grossir(n, c, k) { for (let i = n * 3; i < this.p.length; i += 3) for (let a = 0; a < 3; a++) this.p[i + a] = c[a] + (this.p[i + a] - c[a]) * k; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('lum', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/** Rend les deux lots : bois (avec veines) et objets unis. */
export function dresser() {
  const B = new Lot(), U = new Lot(), { x: X, z: Z, l: L, p: P, h: H, siege: S } = TABLE, chene = [lin('#c98a4e'), lin('#bd7d43'), lin('#d3965a'), lin('#c08349')], sombre = lin('#8f5a30');
  // plateau en quatre planches, avec deux traverses au bout
  for (let i = 0; i < 4; i++) B.pave([X + (i % 2 ? .012 : -.01), H - .024, Z + (i - 1.5) * P / 4], [L - .10, .048, P / 4 - .006], chene[i], { g: i }); for (const s of [1, -1]) B.pave([X + s * (L / 2 - .03), H - .026, Z], [.10, .054, P + .03], chene[1], { ry: 0, fil: 0 });
  // tréteaux en X et longue barre
  for (const s of [1, -1]) { for (const q of [1, -1]) B.pave([X + s * (L / 2 - .55), H * .47, Z], [.085, H * 1.04, .06], sombre, { ry: PI / 2, rz: q * .56, fil: 1 }); B.pave([X + s * (L / 2 - .55), H - .07, Z], [.09, .06, P - .12], sombre); } B.pave([X, H * .45, Z], [L - 1.0, .07, .06], sombre);
  const banc = (z, l) => { for (const k of [0, 1]) B.pave([X, S - .02, z + (k - .5) * .155], [l, .04, .15], chene[k + 1], { g: k + 5 }); for (const s of [1, -1]) { B.pave([X + s * (l / 2 - .3), S / 2 - .02, z], [.05, S - .04, .24], sombre, { fil: 1 }); } B.pave([X, S * .42, z], [l - .6, .05, .035], sombre); };
  banc(Z - .80, 3.45);
  for (const s of [1, -1]) { const x = X + s * 2.12; B.tourne([x, S - .045, Z + .02], [[0, 0], [.165, 0], [.18, .012], [.18, .035], [.168, .045], [0, .046]], chene[2], 18); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .5; B.pave([x + sin(a) * .12, S / 2 - .02, Z + .02 + cos(a) * .12], [.036, S - .03, .036], sombre, { ry: a, rz: .12, fil: 1 }); } }
  // chemin de table à carreaux, qui retombe aux deux bouts
  { const a = [lin('#f5ecd8'), lin('#d9857a'), lin('#b23a32')], pas = .058, nz = 7, nx = Math.round(L / pas / 2) * 2 + 7, y0 = H + .003; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const t = a[i % 2 + j % 2], id = []; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const x = (i + u - nx / 2) * pas, b = L / 2 + .024, d = max(0, Math.abs(x) - b), s = Math.sign(x); id.push(U.pt([X + s * min(Math.abs(x), b + .004), y0 - d, Z + (j + v - nz / 2) * pas], d > 0 ? [s, .1, 0] : [0, 1, 0], t, [0, 0], d > 0 ? .9 : 1)); } U.i.push(id[0], id[2], id[1], id[0], id[3], id[2]); } }
  // casse-croûte
  const T = H + .001, o = (x, z) => [X + x, T, Z + z], email = lin('#e9e4d6'), bleu = lin('#2f5f8a'), pain = lin('#c9883f'), mie = lin('#efd9a6'), rouge = lin('#8a2f2a'), vert = lin('#2d5a37');
  let n0 = U.p.length / 3; const gros = (c, k = 1.3) => { U.grossir(n0, c, k); n0 = U.p.length / 3; };
  U.pave(o(-.06, -.02).map((v, i) => i === 1 ? v + .010 : v), [.50, .020, .24], lin('#e0b57c'), { ry: .18 });   // planche
  for (let i = 0; i < 5; i++) { const c = o(-.20 + i * .052, .015 + i * .004); U.tourne([c[0], T + .020, c[2]], [[.027, 0, rouge], [.027, .009, rouge], [.024, .013, lin('#c4574a')], [.021, .013, lin('#c4574a')], [0, .014, lin('#d98a72')]], rouge, 12); }   // saucisson
  { const c = o(.10, .02); U.pave([c[0], T + .046, c[2]], [.115, .05, .085], lin('#f0d27a'), { ry: .5, b: .012 }); } gros(o(-.06, -.02));
  { const c = o(.62, .10), n = 9; for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, r = .052 * Math.sqrt(1 - k * k * .92); U.tourne([c[0] + k * .17, T, c[2] - k * .05], [[r, 0], [r * 1.08, r * .7], [r * .72, r * 1.5], [0, r * 1.72]], i % 2 ? pain : lin('#dca055'), 10); } gros(c); }   // miche
  { const c = o(-.86, .04); U.tourne(c, [[.075, 0, email], [.080, .02, email], [.072, .11, email], [.048, .165, email], [.046, .178, bleu], [.050, .180, bleu], [.030, .196, email], [0, .200, email], [0, .212, bleu], [.012, .220, bleu], [0, .230, bleu]], email, 18); U.pave([c[0] + .098, c[1] + .10, c[2]], [.016, .10, .018], bleu); U.pave([c[0] - .095, c[1] + .11, c[2]], [.075, .024, .024], email, { rz: -.7 }); gros(c); }   // cafetière
  for (const [x, z, t] of [[-1.38, .12, email], [.98, -.06, bleu], [1.45, .14, email], [-.50, .22, lin('#a63a30')]]) { const c = o(x, z); U.tourne(c, [[.030, 0, t], [.034, .006, t], [.036, .070, t], [.032, .072, t], [.030, .055, lin('#3a1f10')], [0, .055, lin('#3a1f10')]], t, 14); U.pave([c[0] + .046, c[1] + .036, c[2]], [.010, .040, .012], t); gros(c); }
  { const c = o(-1.02, -.20); U.tourne(c, [[.036, 0, vert], [.038, .01, vert], [.038, .15, vert], [.013, .20, vert], [.012, .25, vert], [.015, .252, lin('#c9a24a')], [0, .262, lin('#c9a24a')]], vert, 14); U.tourne([c[0], c[1] + .05, c[2]], [[.0385, 0, email], [.0387, .06, email]], email, 14); gros(c); }
  for (let i = 0; i < 6; i++) { const c = o(.30 + [0, .07, .02, .10, .05, .13][i], .26 + [.0, .03, -.05, -.03, .06, .02][i]); U.pave([c[0], T + .003 + i * .0008, c[2]], [.045, .0022, .064], i % 3 ? lin('#fbf7ee') : lin('#a8322f'), { ry: i * 1.3, b: .001 }); } gros(o(.36, .28), 1.15);   // cartes
  return { bois: B.geo(), uni: U.geo() };
}
