// Feuillages en images : rameaux de sapin, bouquets d'aiguilles et masses de feuilles, posés sur des cartes pliées (decor/rameaux.webp). Moins de triangles que des feuilles découpées, et bien plus fin.
import * as THREE from './vendor/three.module.min.js';

const T2 = Math.PI * 2, SOL = [-.45, .80, .40], NO = Math.hypot(...SOL), S = SOL.map(v => v / NO), hasard = g => () => (g = (g * 16807) % 2147483647) / 2147483647;
export const CASES = { rameau: [0, .5], feuilles: [.5, .5], touffe: [0, 0] };   // coin bas gauche dans l'image, chaque case fait une moitié
export class Rameaux {
  constructor() { this.p = []; this.l = []; this.u = []; this.i = []; }
  pt(x, y, z, c, u, v) { this.p.push(x, y, z); for (const k of c) this.l.push(Math.sqrt(Math.min(1, Math.max(0, k) / 1.8)) * 255 | 0); this.u.push(u, v); return this.p.length / 3 - 1; }
  /** Branche de sapin : deux pans pliés le long de la tige, qui retombent. o : départ, a : direction, L : longueur, w : demi-largeur, tb : retombée, f : clarté */
  branche(o, a, L, w, tb, f) {
    const ca = Math.cos(a), sa = Math.sin(a), [cx, cy] = CASES.rameau, R = [0, .5, 1].map(s => { const y = o[1] + L * (.07 * s - tb * s * s), k = f * (.62 + .46 * s), g = [-1, 0, 1].map(e => { const q = e * w * (s === 1 ? .86 : 1); return this.pt(o[0] + ca * L * s - sa * q, y - (e ? w * .30 : 0), o[2] + sa * L * s + ca * q, [k * (e < 0 ? .88 : 1), k * (e < 0 ? .90 : 1), k], cx + (.012 + .476 * s), cy + .25 + e * .196); }); return g; });
    for (let s = 0; s < 2; s++) for (let e = 0; e < 2; e++) { const A = R[s][e], B = R[s][e + 1], C = R[s + 1][e], D = R[s + 1][e + 1]; this.i.push(A, C, B, B, C, D); }
  }
  /** Masse de feuillage autour de c : n cartes tournées vers l'extérieur, éclairées comme une boule. t : demi-taille ; col : couleur (linéaire) */
  masse(c, r0, h, n, t, cas, col, g = 1, bas = -.35) {
    const r = hasard(Math.abs(Math.round(c[0] * 911 + c[1] * 317 + c[2] * 577)) + 11 + g * 97), [cx, cy] = CASES[cas]; for (let i = 0; i < n; i++) { const u = 1 - (1 - bas) * (i + .5) / n, a = i * 2.39996 + r() * .5, s = Math.sqrt(Math.max(0, 1 - u * u)), d = [Math.cos(a) * s, u, Math.sin(a) * s], k = r0 * (.70 + r() * .26), P = [c[0] + d[0] * k, c[1] + d[1] * k * h, c[2] + d[2] * k];
      const N = new THREE.Vector3(d[0] + (r() - .5) * .9, d[1] + .25 + (r() - .5) * .8, d[2] + (r() - .5) * .9).normalize(), A = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(N).normalize(), B = N.clone().cross(A), q = t * (.82 + r() * .4), v = .90 + r() * .22, id = [];
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = P[0] + (A.x * e + B.x * f) * q, y = P[1] + (A.y * e + B.y * f) * q, z = P[2] + (A.z * e + B.z * f) * q, m = [(x - c[0]) / r0, (y - c[1]) / r0 / h, (z - c[2]) / r0], l = Math.hypot(...m) || 1, lu = (.40 + .78 * Math.max(0, (m[0] * S[0] + m[1] * S[1] + m[2] * S[2]) / l) + .10 * m[1] / l) * Math.min(1.12, .45 + l * .62) * v; id.push(this.pt(x, y, z, col.map(w => w * lu), cx + .25 + e * .245, cy + .25 + f * .245)); }
      this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
  }
  /** Sapin debout à l'origine, haut de 1 : étages de branches de plus en plus courtes. */
  sapin({ etages = 11, large = .28, bas = .13, palmes = 9, g = 1, tb = .34 } = {}) {
    const r = hasard(g * 131 + 7); for (let k = 0; k < etages; k++) { const t = k / (etages - 1), y0 = bas + (t ** .94) * (.955 - bas), R = large * ((1 - t) ** .82 * .92 + .10), m = Math.max(4, Math.round(palmes * (1 - t * .5))), a0 = r() * T2; for (let j = 0; j < m; j++) { const a = a0 + (j + (r() - .5) * .55) / m * T2, L = R * (.90 + r() * .24), l = Math.max(0, Math.cos(a) * S[0] * .75 + S[1] * .66 + Math.sin(a) * S[2] * .75); this.branche([0, y0 + (r() - .5) * .02, 0], a, L, Math.max(L * .46, .024), tb * (1 - t * .75) * (.8 + r() * .4), (.62 + .72 * l + (r() - .5) * .16) * (.80 + .35 * t)); } }
    for (let j = 0; j < 3; j++) this.dresse([0, .90, 0], j / 3 * Math.PI + g, .11, .034, 1.15);
    for (let j = 0; j < 2; j++) this.dresse([0, .80, 0], j / 2 * Math.PI + g + .5, .13, large * .20, .85);
  }
  /** Petite branche dressée : la flèche du sapin */
  dresse(o, a, L, w, f) { const ca = Math.cos(a), sa = Math.sin(a), [cx, cy] = CASES.rameau, id = [0, 1].map(s => [-1, 1].map(e => this.pt(o[0] + ca * e * w, o[1] + L * s, o[2] + sa * e * w, [f, f, f], cx + .012 + .476 * (.35 + .64 * s), cy + .25 + e * .16))); this.i.push(id[0][0], id[0][1], id[1][0], id[0][1], id[1][1], id[1][0]); }
  fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('lum', new THREE.BufferAttribute(new Uint8Array(this.l), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); this.p = this.l = this.u = this.i = null; return g; }
}
