// Outils de modelage : volumes lisses, surfaces cousues, mèches et assemblage en une seule géométrie.
import * as THREE from './vendor/three.module.min.js';

export const { PI, sin, cos, abs, min, max, sqrt, exp } = Math;
export const hypot = (a, b = 0, c = 0) => sqrt(a * a + b * b + c * c);
export const rad = d => d * PI / 180;
export const borne = (v, a = 0, b = 1) => min(b, max(a, v));
export const mel = (a, b, k) => a + (b - a) * k;
export const pal = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const nrm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sca = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Tirage régulier : le même personnage est toujours modelé pareil. */
export const hasard = g => () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; };

/** Courbe douce passant par des points [x, y…] triés par x (sans dépassement). */
export function courbe(P) {
  const n = P.length, k = P[0].length - 1;
  const pente = (i, c) => { if (i === 0 || i === n - 1) return 0; const a = (P[i][c] - P[i - 1][c]) / (P[i][0] - P[i - 1][0]), b = (P[i + 1][c] - P[i][c]) / (P[i + 1][0] - P[i][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const M = P.map((_, i) => Array.from({ length: k }, (_, c) => pente(i, c + 1)));
  const f = x => {
    if (x <= P[0][0]) return P[0].slice(1); if (x >= P[n - 1][0]) return P[n - 1].slice(1);
    let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return M[i].map((m, c) => (2 * t3 - 3 * t2 + 1) * P[i][c + 1] + (t3 - 2 * t2 + t) * h * m + (3 * t2 - 2 * t3) * P[i + 1][c + 1] + (t3 - t2) * h * M[i + 1][c]);
  };
  return k === 1 ? x => f(x)[0] : f;
}

/* volumes : distance signée approchée */
export const ell = (x, y, z, a, b, c) => { const p = x / a, q = y / b, r = z / c, k = sqrt(p * p + q * q + r * r), i = p / a, j = q / b, h = r / c, l = sqrt(i * i + j * j + h * h); return l < 1e-9 ? -min(a, b, c) : k * (k - 1) / l; };
export const capsule = (x, y, z, A, B, ra, rb) => { const d = add(B, A, -1), p = [x - A[0], y - A[1], z - A[2]], h = borne(sca(p, d) / sca(d, d)); return hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - mel(ra, rb, h); };
export const unir = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const creuser = (a, b, k) => -unir(-a, b, k);
/** Distance à laquelle le rayon partant de o vers d sort du volume. */
export function sortie(f, o, d, t = .45) { for (let i = 0; i < 48; i++) { const e = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (abs(e) < 2e-5) break; t -= e * .92; if (t < 0) return 0; } return t; }

/* bruit doux périodique en 1, 2 ou 3 dimensions */
const alea = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function bruit(x, y = 0, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), l = v => v * v * (3 - 2 * v), u = l(x - i), v = l(y - j), w = l(z - k), a = (p, q, r) => alea(i + p, j + q, k + r);
  return mel(mel(mel(a(0, 0, 0), a(1, 0, 0), u), mel(a(0, 1, 0), a(1, 1, 0), u), v), mel(mel(a(0, 0, 1), a(1, 0, 1), u), mel(a(0, 1, 1), a(1, 1, 1), u), v), w) * 2 - 1;
}

/** Os : 0 racine, 1 torse, 2 tête, 3-5 bras droit de l'image (x > 0), 6-8 l'autre bras, 9-11 et 12-14 jambes, 15 cheveux longs. */
export const OS = { rac: 0, tor: 1, tet: 2, bd: 3, bd2: 4, md: 5, bg: 6, bg2: 7, mg: 8, jd: 9, jd2: 10, pd: 11, jg: 12, jg2: 13, pg: 14, chv: 15 };
const MIROIR = [0, 1, 2, 6, 7, 8, 3, 4, 5, 12, 13, 14, 9, 10, 11, 15];

export class Modele {
  /** q : finesse (1 = gros plan, 0,5 = foule) */
  constructor(q = 1) { this.q = q; this.P = []; this.N = []; this.U = []; this.Z = []; this.O = []; this.S = []; this.W = []; this.M = []; this.I = []; }
  get nb() { return this.Z.length; }
  k(n, m = 3) { return max(m, Math.round(n * this.q)); }

  /** Surface f(u, v) → [x, y, z], u et v de 0 à 1.
   *  o.z zone de couleur · o.os numéro, ou (p, u, v) → [os a, os b, part de b] · o.uv (u, v, p) → [x, y] en mètres · o.ao ombre 0..1 · o.mv mouvement · o.f u fait le tour · o.r retourne */
  surface(nu, nv, f, o) {
    const b = this.nb, L = nu + 1, Q = new Array(L * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) Q[j * L + i] = o.f && i === nu ? Q[j * L] : f(i / nu, j / nv);
    const A = Q.map(() => [0, 0, 0]), pose = (a, c, d) => {
      const p = Q[a], q = Q[c], r = Q[d], x = vec([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]); if (hypot(...x) < 1e-12) return;
      const s = o.r ? -1 : 1; for (const k of [a, c, d]) { A[k][0] += x[0] * s; A[k][1] += x[1] * s; A[k][2] += x[2] * s; } if (o.r) this.I.push(b + a, b + d, b + c); else this.I.push(b + a, b + c, b + d);
    };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * L + i, c = a + 1, d = a + L, e = d + 1; if ((i + j) & 1) { pose(a, c, d); pose(c, e, d); } else { pose(a, c, e); pose(a, e, d); } }
    if (o.f) for (let j = 0; j <= nv; j++) { const a = A[j * L], c = A[j * L + nu]; for (let k = 0; k < 3; k++) a[k] = c[k] = a[k] + c[k]; }
    for (const j of [0, nv]) { const p = Q[j * L]; let m = true; for (let i = 1; i <= nu && m; i++) { const q = Q[j * L + i]; m = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6; } if (m) { const s = [0, 0, 0]; for (let i = 0; i <= nu; i++) for (let k = 0; k < 3; k++) s[k] += A[j * L + i][k]; for (let i = 0; i <= nu; i++) A[j * L + i] = [...s]; } }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = Q[j * L + i], u = i / nu, v = j / nv, n = o.n ? o.n(p, u, v) : nrm(A[j * L + i]);
      const t = typeof o.os === 'function' ? o.os(p, u, v) : [o.os, o.os, 0], w = o.uv ? o.uv(u, v, p) : [u, v], m = o.mv ? o.mv(u, v) : [0, 0];
      this.P.push(...p); this.N.push(...n); this.U.push(w[0], w[1]); this.Z.push(typeof o.z === 'function' ? o.z(u, v) : o.z); this.O.push(o.ao === undefined ? 1 : typeof o.ao === 'function' ? o.ao(u, v, p) : o.ao);
      this.S.push(t[0], t[1]); this.W.push(borne(t[2])); this.M.push(m[0], m[1]);
    }
    return b;
  }

  /** Modèle un côté (x > 0) puis pose son reflet de l'autre. */
  paire(fn) {
    const a = this.nb, i0 = this.I.length; fn(1); const b = this.nb, i1 = this.I.length, d = b - a;
    for (let i = a; i < b; i++) { this.P.push(-this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]); this.N.push(-this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]); this.U.push(this.U[i * 2], this.U[i * 2 + 1]); this.Z.push(this.Z[i]); this.O.push(this.O[i]); this.S.push(MIROIR[this.S[i * 2]], MIROIR[this.S[i * 2 + 1]]); this.W.push(this.W[i]); this.M.push(this.M[i * 2], this.M[i * 2 + 1]); }
    for (let i = i0; i < i1; i += 3) this.I.push(this.I[i] + d, this.I[i + 2] + d, this.I[i + 1] + d);
  }

  /** Boudin le long de points. rayon : nombre ou s → [largeur, épaisseur]. dehors : p → direction de l'épaisseur. */
  boudin(P, rayon, o, ns = 10, nt = 8) {
    const n = P.length - 1, C = [], R = typeof rayon === 'function' ? rayon : () => [rayon, rayon]; ns = this.k(ns, 3); nt = this.k(nt, 4);
    const pt = s => { const x = borne(s) * n, i = min(n - 1, Math.floor(x)), t = x - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)]; return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    let der = null; for (let j = 0; j <= ns; j++) { const s = j / ns, c = pt(s), t = nrm(add(pt(min(1, s + .01)), pt(max(0, s - .01)), -1)); let h = o.dehors ? o.dehors(c, s) : der || (abs(t[1]) > .8 ? [0, 0, 1] : [0, 1, 0]); h = add(h, t, -sca(h, t)); if (hypot(...h) < 1e-4) h = der || [1, 0, 0]; h = nrm(h); der = h; C.push([c, h, vec(t, h), R(s)]); }
    const plat = o.carre || 1;
    return this.surface(nt, ns + 2, (u, v) => { let j = Math.round(v * (ns + 2)) - 1; const bout = j < 0 || j > ns; j = borne(j, 0, ns); const [c, h, l, r] = C[j]; if (bout) return [...c]; const a = -u * 2 * PI, x = cos(a), y = sin(a), e = plat === 1 ? 1 : (abs(x) ** plat + abs(y) ** plat) ** (-1 / plat); return add(add(c, l, x * r[0] * e), h, y * r[1] * e); }, { f: 1, ...o });
  }
  boule(c, r, o, nu = 14, nv = 9) { const [a, b, d] = typeof r === 'number' ? [r, r, r] : r; return this.surface(this.k(nu, 6), this.k(nv, 4), (u, v) => { const t = u * 2 * PI, p = v * PI; return [c[0] + a * sin(p) * sin(t), c[1] + b * cos(p), c[2] + d * sin(p) * cos(t)]; }, { f: 1, r: 1, ...o }); }

  /** Déplace et tourne ce qui a été modelé depuis le point i. */
  placer(i, m) { const n = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(); for (; i < this.nb; i++) { v.fromArray(this.P, i * 3).applyMatrix4(m); v.toArray(this.P, i * 3); v.fromArray(this.N, i * 3).applyMatrix3(n).normalize(); v.toArray(this.N, i * 3); } }

  /** Ombre douce apportée par des volumes voisins : [x, y, z, rayon, force], sur les zones choisies. */
  ombrer(i0, i1, L) { for (let i = i0; i < i1; i++) { let o = 1; const x = this.P[i * 3], y = this.P[i * 3 + 1], z = this.P[i * 3 + 2]; for (const [a, b, c, r, f] of L) { const dx = a - x, dy = b - y, dz = c - z, d = hypot(dx, dy, dz) || 1e-4, n = (dx * this.N[i * 3] + dy * this.N[i * 3 + 1] + dz * this.N[i * 3 + 2]) / d; o *= 1 - borne(f * borne(n * .75 + .35) * min(1, (r / d) ** 2)); } this.O[i] *= o; } }

  geometrie() {
    const g = new THREE.BufferGeometry(), n = this.nb, a = (k, T, l, d, norm) => { const t = new T(n * l); for (let i = 0; i < n * l; i++) t[i] = d[i]; g.setAttribute(k, new THREE.BufferAttribute(t, l, norm)); };
    a('position', Float32Array, 3, this.P); a('normal', Int8Array, 3, this.N.map(v => Math.round(v * 127)), true); a('uv', Float32Array, 2, this.U); a('mv', Float32Array, 2, this.M);
    const s = new Uint8Array(n * 4), w = new Uint8Array(n * 4), z = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { s[i * 4] = this.S[i * 2]; s[i * 4 + 1] = this.S[i * 2 + 1]; w[i * 4 + 1] = Math.round(this.W[i] * 255); w[i * 4] = 255 - w[i * 4 + 1]; z[i * 4] = this.Z[i]; z[i * 4 + 1] = Math.round(borne(this.O[i]) * 255); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(s, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.setAttribute('zo', new THREE.BufferAttribute(z, 4));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.3); return g;
  }
}
