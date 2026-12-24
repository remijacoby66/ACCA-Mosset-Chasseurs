// Les carabines de chasse : huit modèles sculptés pièce par pièce, leurs crosses et leurs visées. Aucune image à charger.
// Repère d'une carabine : x vers la bouche du canon, y vers le haut, z vers son côté droit ; détente en x = 0, axe du canon en y = 0, tout en mètres.
import * as THREE from './vendor/three.module.min.js';
import { LUMIERE } from './ambiance.js';
import { courbe, OS } from './forme.js';
import { ART } from './corps.js';

const { PI, sin, cos, abs, min, max, sqrt, sign, round } = Math, TAU = 2 * PI, borne = (v, a = 0, b = 1) => min(b, max(a, v)), pal = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Matières : crosse (bois, synthétique ou camouflage), acier bronzé, acier poli, caoutchouc, doré, cuir, verre, acier gravé, repère orange, trou noir, aluminium noir, acier bronzé à incrustation d'or. */
const M = { crosse: 0, acier: 1, poli: 2, noir: 3, or: 4, cuir: 5, verre: 6, grave: 7, orange: 8, trou: 9, alu: 10, decor: 11 };

/** Une carabine en cours de modelage. q : finesse, 1 de près, 0,45 dans le local. */
class Forge {
  constructor(q, bois) { this.q = q; this.b = bois; this.p = []; this.n = []; this.a = []; this.i = []; }
  k(n, m = 4) { return max(m, round(n * this.q)); }
  pt(p, n, m, d = 0, o = 1) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.a.push(m, this.b, round(borne(o) * 255), round(borne(d) * 255)); return this.p.length / 3 - 1; }
  /** Nappe f(u, v) → point, refermée en u. m : matière ; d : quadrillage ; o : ombre. */
  nappe(nu, nv, f, m, { d, o } = {}) {
    const Q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) Q.push(f(i / nu, j / nv)); const N = Q.map(() => [0, 0, 0]), T = [], c = (j, i) => j * nu + (i + nu) % nu;
    const face = (a, b, e) => { const n = vec(sub(Q[b], Q[a]), sub(Q[e], Q[a])); if (Math.hypot(...n) < 1e-13) return; T.push(a, b, e); for (const s of [a, b, e]) for (let k = 0; k < 3; k++) N[s][k] += n[k]; };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { face(c(j, i), c(j, i + 1), c(j + 1, i + 1)); face(c(j, i), c(j + 1, i + 1), c(j + 1, i)); }
    const z = this.p.length / 3; Q.forEach((p, k) => { const u = k % nu / nu, v = Math.floor(k / nu) / nv; this.pt(p, nrm(N[k]), m, d ? d(p, u, v) : 0, o ? o(p, u, v) : 1); }); for (const t of T) this.i.push(z + t);
  }
  /** Rond plat au bout d'une pièce, face vers sens·x. R : contour (angle → [y, z]) */
  rond(x, R, s, m, n = 20) { n = this.k(n, 8); const P = Array.from({ length: n }, (_, i) => R(i / n * TAU)), c = P.reduce((a, b) => [a[0] + b[0] / n, a[1] + b[1] / n], [0, 0]), C = this.pt([x, ...c], [s, 0, 0], m), I = P.map(p => this.pt([x, ...p], [s, 0, 0], m)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; s > 0 ? this.i.push(C, I[i], I[j]) : this.i.push(C, I[j], I[i]); } }
  /** Pièce tournée autour d'un axe parallèle au canon : [[x, rayon], …], arêtes vives. e : écrasement en z */
  tour(P, m, { y = 0, z = 0, n = 20, pans = 0, bouts = 1 } = {}) {
    n = pans || this.k(n, 8); const c = i => { const a = (i + (pans ? .5 : 0)) / n * TAU; return [cos(a), sin(a)]; };
    for (let j = 0; j < P.length - 1; j++) { const [x0, r0] = P[j], [x1, r1] = P[j + 1], l = Math.hypot(x1 - x0, r1 - r0); if (l < 1e-7) continue; const nx = -(r1 - r0) / l, nr = (x1 - x0) / l, lisse = (a, b) => { if (!a || !b) return null; const g = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / g, (b[0] - a[0]) / g]; }, mel = v => v && v[0] * nx + v[1] * nr > .86 ? nrm([v[0] + nx, v[1] + nr, 0]) : [nx, nr], A = mel(lisse(P[j - 1], P[j])), B = mel(lisse(P[j + 1], P[j + 2]));
      for (let i = 0; i < n; i++) { const [a, b] = c(i), [e, f] = c(i + 1), g = pans ? nrm([0, a + e, b + f]) : 0, N = (v, s, t) => pans ? [v[0], g[1] * v[1], g[2] * v[1]] : [v[0], s * v[1], t * v[1]], I = [this.pt([x0, y + a * r0, z + b * r0], N(A, a, b), m), this.pt([x0, y + e * r0, z + f * r0], N(A, e, f), m), this.pt([x1, y + e * r1, z + f * r1], N(B, e, f), m), this.pt([x1, y + a * r1, z + b * r1], N(B, a, b), m)]; if (r0 > 1e-6) this.i.push(I[0], I[1], I[2]); if (r1 > 1e-6) this.i.push(I[0], I[2], I[3]); } }
    if (bouts) for (const [k, s] of [[0, -1], [P.length - 1, 1]]) if (P[k][1] > 1e-6) this.rond(P[k][0], a => [y + cos(a) * P[k][1], z + sin(a) * P[k][1]], s, m, n / this.q);
  }
  /** Canon : tourné, avec sa bouche creusée. */
  canon(P0, m = M.acier, o = {}) { const pas = this.q > .6 ? .024 : .07, P = []; P0.forEach((a, i) => { const b = P0[i + 1]; P.push(a); if (b) { const n = Math.floor(abs(b[0] - a[0]) / pas); for (let j = 1; j < n; j++) P.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } }); const [x, r] = P[P.length - 1], t = o.ame || .0042; this.tour([...P, [x + .0012, r - .0012], [x + .0012, t]], m, { n: 22, ...o, bouts: 0 }); this.rond(x + .0004, a => [(o.y || 0) + cos(a) * (t + .0003), (o.z || 0) + sin(a) * (t + .0003)], 1, M.trou, 12); }
  /** Tige souple le long de points, section [demi-largeur, demi-épaisseur]. dehors : direction de l'épaisseur. */
  tige(P, r, m, { ns = 12, nt = 10, dehors = [0, 0, 1], plat = 1, o } = {}) {
    const R = typeof r === 'function' ? r : () => typeof r === 'number' ? [r, r] : r, n = P.length - 1; ns = this.k(ns, 4); nt = this.k(nt, 6);
    const pt = s => { const x = borne(s) * n, i = min(n - 1, Math.floor(x)), t = x - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)]; return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    const S = Array.from({ length: ns + 1 }, (_, j) => { const s = j / ns, t = nrm(sub(pt(min(1, s + .01)), pt(max(0, s - .01)))), h = nrm(add(dehors, t, -(dehors[0] * t[0] + dehors[1] * t[1] + dehors[2] * t[2]))); return [pt(s), h, vec(t, h), R(s)]; });
    this.nappe(nt, ns + 2, (u, v) => { const j = round(v * (ns + 2)) - 1, b = j < 0 || j > ns, [c, h, l, q] = S[borne(j, 0, ns)]; if (b) return c; const a = u * TAU, x = cos(a), y = sin(a), e = plat === 1 ? 1 : (abs(x) ** plat + abs(y) ** plat) ** (-1 / plat); return add(add(c, l, x * q[0] * e), h, y * q[1] * e); }, m, { o });
  }
  /** Pièce découpée dans une plaque : contour [[x, y, rayon du coin], …], épaisseur 2h centrée en z, arêtes abattues de b. */
  plaque(C, h, m, { z = 0, b = .0012, d, o = 1, coins = 5 } = {}) {
    let P = []; const n0 = C.length; C.forEach(([x, y, r = 0], i) => { if (!r) return P.push([x, y]); const A = C[(i + n0 - 1) % n0], B = C[(i + 1) % n0], u = nrm([A[0] - x, A[1] - y, 0]), v = nrm([B[0] - x, B[1] - y, 0]), l = min(r, Math.hypot(A[0] - x, A[1] - y) * .49, Math.hypot(B[0] - x, B[1] - y) * .49), k = max(2, round(coins * this.q)); for (let j = 0; j <= k; j++) { const t = j / k, a = (1 - t) ** 2, c = t * t; P.push([x + u[0] * l * a + v[0] * l * c, y + u[1] * l * a + v[1] * l * c]); } });
    let S = 0; P.forEach(([x, y], i) => { const q = P[(i + 1) % P.length]; S += x * q[1] - q[0] * y; }); if (S < 0) P.reverse(); const n = P.length;
    const E = P.map((p, i) => { const q = P[(i + 1) % n]; return nrm([q[1] - p[1], p[0] - q[0], 0]); }), G = P.map((p, i) => { const a = E[(i + n - 1) % n], c = E[i], s = nrm([a[0] + c[0], a[1] + c[1], 0]), k = b / max(.45, s[0] * c[0] + s[1] * c[1]); return [p[0] - s[0] * k, p[1] - s[1] * k]; }), doux = i => { const a = E[(i + n - 1) % n], c = E[i]; return a[0] * c[0] + a[1] * c[1] > .8 ? nrm([a[0] + c[0], a[1] + c[1], 0]) : null; };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = doux(i) || E[i], B = doux(j) || E[i], q = (a, e, c, f) => this.i.push(a, e, c, a, c, f), w = (p, N, s, k) => this.pt([p[0], p[1], z + s * (k ? h : h - b)], k ? nrm([N[0] * .35, N[1] * .35, s]) : nrm([N[0], N[1], s * .25]), m, 0, o);
      q(w(P[i], A, -1, 0), w(P[j], B, -1, 0), w(P[j], B, 1, 0), w(P[i], A, 1, 0)); q(w(P[i], A, 1, 0), w(P[j], B, 1, 0), w(G[j], B, 1, 1), w(G[i], A, 1, 1)); q(w(G[i], A, -1, 1), w(G[j], B, -1, 1), w(P[j], B, -1, 0), w(P[i], A, -1, 0)); }
    const F = THREE.ShapeUtils.triangulateShape(G.map(p => new THREE.Vector2(...p)), []); for (const s of [1, -1]) { const I = G.map(p => this.pt([...p, z + s * h], [0, 0, s], m, d || h > .009 && m !== M.crosse && m !== M.noir ? 1 : 0, o)); for (const [a, c, e] of F) s > 0 ? this.i.push(I[a], I[c], I[e]) : this.i.push(I[a], I[e], I[c]); }
  }
  bloc(x0, x1, y0, y1, h, m, o) { this.plaque([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], h, m, o); }
  /** Boule un peu aplatie */
  boule(c, r, m, n = 14) { const R = typeof r === 'number' ? [r, r, r] : r; n = this.k(n, 7); this.nappe(n, max(4, n >> 1), (u, v) => { const a = u * TAU, b = (.02 + v * .96) * PI; return [c[0] - R[0] * cos(b), c[1] + R[1] * sin(b) * cos(a), c[2] + R[2] * sin(b) * sin(a)]; }, m); }
  /** Bois : longue pièce définie par son dessus, son dessous et sa demi-largeur le long de x. joue : appui-joue à gauche. D : zones quadrillées [x0, x1, bas, haut] (0 = dessous, 1 = dessus) */
  bois(x0, x1, H, B, W, { e = 2.5, joue, D = [], m = M.crosse, pas = .0050, gouge, fin = 0, debut = 0, bouche = 0 } = {}) {
    const h = courbe(H), b = courbe(B), w = courbe(W), nv = this.k((x1 - x0) / pas, 6), forme = (a, x) => { const t = (x - x0), f = fin ? sqrt(max(.0001, 1 - borne((x - x1 + fin) / fin) ** 2)) : 1, g = debut ? sqrt(max(.0001, 1 - borne((x0 + debut - x) / debut) ** 2)) : 1, k = f * g, c = (h(x) + b(x)) / 2, r = (h(x) - b(x)) / 2 * k, s = sin(a), q = cos(a), p = 2 / e; let z = w(x) * k * sign(q) * abs(q) ** p; const y = c + r * sign(s) * abs(s) ** p; if (joue && q < 0) { const X = (x - joue[0]) / joue[2], Y = (y - joue[1]) / joue[3], l = X * X + Y * Y; z -= .0062 * pal(1.12, .80, l) * (abs(q) ** .5); } if (gouge) { const X = (x - gouge[0]) / .034, Y = (y - gouge[1] - (x - gouge[0]) * .30) / .0085; z -= .0030 * sign(q) * Math.exp(-X * X - Y * Y) * abs(q); } return [y, z]; };
    const mq = p => { let g = 0; for (const [a, c, l, k] of D) { const y = (p[1] - b(p[0])) / (h(p[0]) - b(p[0])), t = (p[0] - a) / (c - a), bis = .10 * sin(borne(t) * PI); const d = min(t * (c - a), (1 - t) * (c - a), (y - l + bis) * .055, (k + bis - y) * .055); g = max(g, borne(.5 + d * 55)); } return g; };
    const X = []; const g0 = debut ? x0 + debut : x0, f0 = fin ? x1 - fin : x1, nb = this.k(9, 4); if (debut) for (let i = 0; i < nb; i++) X.push(x0 + debut * (1 - cos(i / nb * PI / 2))); for (let i = 0; i < nv; i++) X.push(g0 + (f0 - g0) * i / nv); if (fin) for (let i = 0; i < nb; i++) X.push(f0 + fin * sin(i / nb * PI / 2)); X.push(x1);
    this.nappe(this.k(26, 10), X.length - 1, (u, v) => { const x = X[round(v * (X.length - 1))], [y, z] = forme(-u * TAU, x); return [x, y, z]; }, m, { d: D.length ? mq : null });
    this.rond(x0, a => forme(a, x0), -1, bouche || m, 26); this.rond(x1, a => forme(a, x1), 1, bouche || m, 26); return forme;
  }
  /** Plaque de couche, dans le prolongement de la crosse, bombée. */
  couche(F, x, l, m, creux = 0) { const n = this.k(26, 10); this.nappe(n, 5, (u, v) => { const j = round(v * 5), [y, z] = F(-u * TAU, x + .0005), [cy, k, t] = [F(PI / 2, x)[0] / 2 + F(-PI / 2, x)[0] / 2, [.0, .93, 1.0, 1.0, .985, .985][j], [1, 1, .82, .2, .06, 0][j]], f = (y - cy) / .065; return [x - l * t + (j < 4 ? creux * (1 - f * f) : 0), cy + (y - cy) * k, z * k]; }, m); }
  /** Ombre entre les pièces : on remplit une grille de 5 mm avec les faces, puis chaque point regarde ce qui le couvre. */
  ombrer() {
    const { p, n, a, i: I } = this, c = .005, m = [1e9, 1e9, 1e9], M1 = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; m[k] = min(m[k], p[i]); M1[k] = max(M1[k], p[i]); } const D = m.map((v, k) => Math.ceil((M1[k] - v) / c) + 1), G = new Uint8Array(D[0] * D[1] * D[2]), ou = (x, y, z) => { const i = Math.floor((x - m[0]) / c), j = Math.floor((y - m[1]) / c), k = Math.floor((z - m[2]) / c); return i < 0 || j < 0 || k < 0 || i >= D[0] || j >= D[1] || k >= D[2] ? -1 : i + D[0] * (j + D[1] * k); };
    for (let t = 0; t < I.length; t += 3) { const [A, B, C] = [0, 1, 2].map(k => p.slice(I[t + k] * 3, I[t + k] * 3 + 3)), l = max(Math.hypot(...sub(B, A)), Math.hypot(...sub(C, A)), Math.hypot(...sub(C, B))), k = min(90, Math.ceil(l / .004)); for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const s = u / k, w = v / k, o = ou(A[0] + (B[0] - A[0]) * s + (C[0] - A[0]) * w, A[1] + (B[1] - A[1]) * s + (C[1] - A[1]) * w, A[2] + (B[2] - A[2]) * s + (C[2] - A[2]) * w); if (o >= 0) G[o] = 1; } }
    const R = [[0, 0]]; for (let k = 0; k < 6; k++) R.push([cos(k * PI / 3) * .85, sin(k * PI / 3) * .85]); const vu = new Map();
    for (let i = 0; i < p.length; i += 3) { const N = [n[i], n[i + 1], n[i + 2]], cle = [p[i], p[i + 1], p[i + 2]].map(v => round(v * 1000)).join() + N.map(v => round(v * 3)).join(); let o = vu.get(cle); if (o == null) { const X = nrm(abs(N[0]) > .8 ? vec(N, [0, 1, 0]) : vec(N, [1, 0, 0])), Y = vec(N, X); let s = 0; for (const [x, y] of R) { const d = nrm(add(add(N, X, x), Y, y)); for (const [l, f] of [[.0105, 1], [.017, .75], [.027, .5], [.040, .3]]) { const g = ou(p[i] + d[0] * l + N[0] * .003, p[i + 1] + d[1] * l + N[1] * .003, p[i + 2] + d[2] * l + N[2] * .003); if (g >= 0 && G[g]) { s += f; break; } } } o = 1 - .80 * s / R.length; vu.set(cle, o); } const k = i / 3 * 4 + 2; a[k] = round(a[k] * o); }
  }
  geo() { this.ombrer(); const g = new THREE.BufferGeometry(), P = new Float32Array(this.p); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('po', new THREE.BufferAttribute(P.slice(), 3)); g.setAttribute('ma', new THREE.BufferAttribute(new Uint8Array(this.a), 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ------------------------------------------------------------------ pièces communes */
function detente(f, x = 0, m = M.poli, y = -.036) { f.tige([[x + .004, y, 0], [x + .001, y - .016, 0], [x + .002, y - .030, 0], [x + .008, y - .040, 0]], s => [.0022 - .0006 * s, .0034], m, { ns: 9, nt: 8 }); }
function pontet(f, x0, x1, y, bas, m = M.acier) { const l = x1 - x0; f.tige([[x0 - .012, y + .002, 0], [x0, y - .001, 0], [x0 + l * .10, bas + .012, 0], [x0 + l * .30, bas, 0], [x0 + l * .62, bas, 0], [x0 + l * .90, bas + .014, 0], [x1, y - .002, 0], [x1 + .014, y + .002, 0]], [.0016, .0062], m, { ns: 26, nt: 8, plat: 3 }); }
function vis(f, x, y, h, r = .0030) { for (const s of [1, -1]) { f.plaque(Array.from({ length: f.k(14, 8) }, (_, i, n = f.k(14, 8)) => [x + r * cos(i / n * TAU), y + r * sin(i / n * TAU)]), .0008, M.poli, { z: s * h, b: .0003 }); f.bloc(x - r * .8, x + r * .8, y - .0004, y + .0004, .0002, M.trou, { z: s * (h + .0008), b: .0001 }); } }
function anneau(f, x, y) { f.tour([[x - .004, .0036], [x + .004, .0036]], M.acier, { y: y - .001, n: 10 }); f.tige([[x, y - .002, .010], [x, y - .010, .011], [x, y - .013, 0], [x, y - .010, -.011], [x, y - .002, -.010], [x, y - .002, 0], [x, y - .002, .010]], .0013, M.acier, { ns: 16, nt: 6, dehors: [1, 0, 0] }); }
function guidon(f, x, r, y = 0) { f.plaque([[x - .030, y + r - .002], [x + .010, y + r - .002], [x + .010, y + r + .006, .002], [x - .006, y + r + .006, .004]], .0036, M.acier, { b: .0008 }); f.tour([[x - .006, .0016], [x + .008, .0016]], M.orange, { y: y + r + .0088, n: 10 }); f.plaque([[x + .001, y + r + .005], [x + .007, y + r + .005], [x + .007, y + r + .010], [x + .003, y + r + .010]], .0009, M.acier, { b: .0003 }); }
function hausse(f, x, r, y = 0) { f.plaque([[x - .020, y + r - .003], [x + .022, y + r - .002], [x + .016, y + r + .004, .003], [x - .010, y + r + .004, .003]], .0058, M.acier, { b: .0008 }); for (const s of [1, -1]) f.bloc(x - .004, x - .0015, y + r + .003, y + r + .0112, .0026, M.acier, { z: s * .0046, b: .0004 }); f.bloc(x - .0042, x - .0040, y + r + .0035, y + r + .0075, .0008, M.orange, { b: .0001 }); }
/** Bande de battue : longue bande basse et striée, pour tirer vite. */
function bande(f, x0, x1, r0, r1) { const n = f.k(18, 6); f.plaque([[x0, r0 - .004], [x1, r1 - .004], [x1, r1 + .0062], [x0, r0 + .0075, .004]], .0048, M.acier, { b: .0008 }); for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t; f.bloc(x, x + .0025, r0 + (r1 - r0) * t + .006 - .0013 * t, r0 + (r1 - r0) * t + .0083 - .0013 * t, .0030, M.noir, { b: .0003 }); } }
/** Lunette de battue (grand : objectif d'affût) posée sur deux colliers. y0 : dessus de la carcasse. */
function lunette(f, x, y0, grand) {
  const y = y0 + (grand ? .034 : .026), o = grand ? [[.115, .0150], [.150, .0262], [.205, .0272], [.209, .0268], [.209, .0236], [.200, .0232]] : [[.115, .0152], [.150, .0156], [.164, .0158], [.168, .0154], [.168, .0130], [.160, .0128]];
  f.tour([[-.118, .0178], [-.126, .0182], [-.128, .0205], [-.122, .0212], [-.092, .0212], [-.090, .0198], [-.087, .0198], [-.085, .0212], [-.070, .0210], [-.050, .0152], ...o].map(([a, r]) => [x + a, r]), M.alu, { y, n: 28, bouts: 0 });
  f.rond(x - .1195, a => [y + cos(a) * .0180, sin(a) * .0180], -1, M.verre, 24); { const r = grand ? .0234 : .0130, u = grand ? .2005 : .1605; f.rond(x + u, a => [y + cos(a) * r, sin(a) * r], 1, M.verre, 24); }
  for (let i = 0; i < f.k(18, 6); i++) { const a = i / f.k(18, 6) * TAU; f.tige([[x - .083, y + cos(a) * .0212, sin(a) * .0212], [x - .072, y + cos(a) * .0211, sin(a) * .0211]], .0010, M.noir, { ns: 2, nt: 5 }); }   // bague de grossissement
  const t = f.p.length / 3; for (const [ang, h] of [[0, .034], [PI / 2, .031]]) { const g = f.p.length / 3; f.tour([[.012, .0112], [.018, .0112], [.0185, .0100], [h - .010, .0100], [h - .009, .0112], [h - .001, .0112], [h, .0104]], M.alu, { n: 18 }); for (let i = g * 3; i < f.p.length; i += 3) for (const A of [f.p, f.n]) { const a = A[i], b = A[i + 1], c = A[i + 2], haut = a, tr = b; A[i] = tr; A[i + 1] = haut * cos(ang) - c * sin(ang); A[i + 2] = haut * sin(ang) + c * cos(ang); if (A === f.p) { A[i] += x + .030; A[i + 1] += y; } } for (let i = f.i.length - 1; i >= 0 && f.i[i] >= g; i -= 3) { const s = f.i[i]; f.i[i] = f.i[i - 1]; f.i[i - 1] = s; } }
  if (!grand) f.tour([[x + .1440, .0157], [x + .1470, .0157]], M.or, { y, n: 24 }); else f.tour([[x + .1980, .0274], [x + .2010, .0274]], M.or, { y, n: 26 });
  for (const u of [-.022, .086]) { f.tour([[u - .009, .0170], [u - .008, .0182], [u + .008, .0182], [u + .009, .0170]].map(([a, r]) => [x + a, r]), M.acier, { y, n: 22 }); f.plaque([[x + u - .011, y0 - .004], [x + u + .011, y0 - .004], [x + u + .008, y - .012], [x + u - .008, y - .012]], .0100, M.acier, { b: .0012 }); for (const s of [1, -1]) { f.bloc(x + u - .007, x + u + .007, y - .003, y + .003, .0025, M.acier, { z: s * .0190, b: .0008 }); } f.tour([[x + u - .003, .0032], [x + u + .003, .0032]], M.poli, { y: y0 + .004, z: .0110, n: 8 }); }
}
/** Point rouge ouvert : socle, cadre et vitre. */
function pointRouge(f, x, y0) {
  f.bloc(x - .030, x + .030, y0 - .003, y0 + .007, .0115, M.acier, { b: .0015 }); f.plaque([[x - .024, y0 + .006], [x + .026, y0 + .006], [x + .026, y0 + .016, .003], [x + .008, y0 + .017, .003], [x - .024, y0 + .013, .003]], .0130, M.alu, { b: .0018 });
  f.tige([[x + .017, y0 + .012, .0130], [x + .017, y0 + .030, .0136], [x + .017, y0 + .0375, .0090], [x + .017, y0 + .0385, 0], [x + .017, y0 + .0375, -.0090], [x + .017, y0 + .030, -.0136], [x + .017, y0 + .012, -.0130]], [.0018, .0052], M.alu, { ns: 24, nt: 8, plat: 3, dehors: [1, 0, 0] });
  const R = a => { const c = cos(a), s = sin(a), p = .55; return [y0 + .0255 + .0125 * sign(c) * abs(c) ** p, .0125 * sign(s) * abs(s) ** p]; }; f.rond(x + .0175, R, 1, M.verre, 24); f.rond(x + .0165, R, -1, M.verre, 24); f.tour([[x + .0155, .0011], [x + .0160, .0011]], M.orange, { y: y0 + .026, n: 8 });
  f.tour([[x - .006, .0045], [x + .002, .0045]], M.noir, { y: y0 + .0115, z: -.0135, n: 12 });
}
function viser(f, v, x, y0, grand) { if (v === 1) lunette(f, x, y0, grand); else if (v === 2) pointRouge(f, x + .035, y0); }

/** Crosse à poignée pistolet, commune à plusieurs modèles. fin : où elle rejoint la carcasse. */
const DOS = [[-.345, -.026], [-.240, -.019], [-.150, -.017], [-.128, -.021], [-.098, -.034], [-.060, -.030], [-.030, -.016]], VENTRE = [[-.345, -.147], [-.250, -.124], [-.175, -.104], [-.146, -.0975], [-.128, -.1060], [-.114, -.1200], [-.100, -.1245], [-.080, -.1200], [-.060, -.0960], [-.038, -.0700], [-.012, -.060]], LARGE = [[-.345, .0205], [-.250, .0218], [-.160, .0200], [-.110, .0172], [-.070, .0170], [-.030, .0195]];
const POIGNEE = [-.112, -.046, .22, .80], JOUE = [-.215, -.044, .070, .036];
function poignee(f) { f.plaque([[-.1165, -.1165], [-.0800, -.1165], [-.0770, -.1215, .002], [-.0850, -.1268, .003], [-.1080, -.1290, .004], [-.1195, -.1215, .003]], .0128, M.noir, { b: .0010 }); }
function crosse(f, H, B, W, x1, o = {}) { const F = f.bois(-.345, x1, [...DOS, ...H], [...VENTRE, ...B], [...LARGE, ...W], { joue: JOUE, gouge: [-.136, -.040], D: [POIGNEE], ...o }); f.couche(F, -.345, .020, M.noir, .003); f.nappe(f.k(26, 10), 2, (u, v) => { const [y, z] = F(-u * TAU, -.344); return [-.3465 + .003 * v, y + sign(y + .088) * .0004, z * 1.02]; }, M.poli); poignee(f); anneau(f, -.262, -.129); return F; }

/* Culasse mobile : corps poli, noix et levier. droit : levier droit des carabines linéaires. */
function levier(f, x, y, m, forme) { const P = forme === 'cuillere' ? [[x, y, .012], [x + .002, y - .008, .024], [x + .004, y - .026, .030], [x + .004, y - .052, .031]] : forme === 'droit' ? [[x, y, .010], [x + .001, y - .004, .026], [x + .002, y - .012, .044], [x + .001, y - .020, .054]] : [[x, y, .010], [x - .001, y - .005, .024], [x - .006, y - .019, .036], [x - .013, y - .036, .043]]; if (forme === 'cuillere') f.tige(P, s => [.0040 + .0062 * pal(.45, .85, s), .0042 - .0017 * pal(.45, .85, s)], m, { ns: 14 }); else { f.tige(P, s => [.0046 - .0008 * s, .0046 - .0008 * s], m, { ns: 12 }); const e = P[3]; f.boule([e[0] - .001, e[1] - .006, e[2] + .003], .0098, m, 18); } }

/* ------------------------------------------------------------------ les huit modèles */
const MODELES = {
  /** À verrou : boîtier long, magasin sous la carcasse, bois d'une seule pièce. */
  verrou(f, v) {
    crosse(f, [[.02, -.006], [.20, -.005], [.30, -.004], [.455, -.005]], [[.03, -.057], [.14, -.056], [.24, -.046], [.36, -.040], [.455, -.034]], [[.03, .0222], [.18, .0220], [.28, .0198], [.42, .0170], [.455, .0160]], .455, { D: [POIGNEE, [.235, .385, .02, .70]], fin: .020 }); f.bois(.430, .462, [[.430, -.0045], [.462, -.0055]], [[.430, -.0362], [.462, -.0345]], [[.430, .0172], [.462, .0164]], { m: M.noir, fin: .016 });
    boitier(f); f.canon([[.195, .0150], [.235, .0146], [.290, .0112], [.690, .0084]]); levier(f, -.012, .001, M.acier, 'boule'); detente(f); pontet(f, -.034, .046, -.058, -.090); f.plaque([[.048, -.054], [.150, -.054], [.150, -.0605, .003], [.048, -.0610, .003]], .0125, M.acier, { b: .0012 }); anneau(f, .400, -.036); if (v !== 1) hausse(f, .325, .0105); guidon(f, .670, .0085); viser(f, v, .070, .0165); },
  /** Linéaire : carcasse très courte, culasse sans boîtier apparent, bois en deux parties. */
  lineaire(f, v) {
    crosse(f, [[-.012, -.012]], [], [[-.012, .0178]], -.012);
    f.plaque([[-.028, -.0615, .004], [.066, -.0600, .004], [.090, .004, .006], [.082, .012, .005], [-.006, .012, .005], [-.014, .002, .006]], .0199, M.acier, { b: .0038 }); f.plaque([[-.070, -.013, .004], [.060, -.004], [.060, .0195, .006], [-.052, .0195, .010], [-.074, .004, .006]], .0135, M.acier, { b: .0050 }); f.bloc(.010, .058, .003, .0165, .0145, M.poli, { b: .0030 }); f.tour([[-.088, .0070], [-.084, .0096], [-.068, .0104]], M.acier, { y: .003, n: 16 }); f.bloc(-.083, -.066, .010, .0165, .0055, M.noir, { b: .0015 });
    levier(f, -.036, .004, M.acier, 'droit'); f.bois(.060, .420, [[.060, -.002], [.420, -.004]], [[.060, -.0590], [.200, -.052], [.330, -.043], [.420, -.036]], [[.060, .0184], [.104, .0200], [.220, .0205], [.420, .0165]], { D: [[.165, .345, .02, .72]], fin: .030 }); f.canon([[.060, .0150], [.120, .0150], [.170, .0118], [.640, .0092]]);
    detente(f, .004, M.or); pontet(f, -.028, .050, -.060, -.092, M.alu); f.bloc(.054, .100, -.066, -.058, .0125, M.noir, { b: .0020 }); anneau(f, .372, -.039); if (v !== 1) { bande(f, .150, .330, .0118, .0104); } guidon(f, .622, .0092); viser(f, v, .055, .0195); },
  /** Semi-automatique : grosse carcasse, chargeur sous la carcasse, bande de battue. */
  semi(f, v) {
    const B = [[-.012, -.056]]; crosse(f, [[-.034, -.018]], [], [[-.034, .0122]], -.034, {});
    f.plaque([[-.046, -.056, .008], [.170, -.052, .004], [.178, -.040], [.178, .018, .004], [.010, .022, .020], [-.036, .010, .016], [-.050, -.022, .010]], .0170, M.decor, { b: .0042 }); f.plaque([[-.020, -.050], [.150, -.047], [.150, -.041], [-.028, -.043]], .0174, M.noir, { b: .0008 });
    f.bloc(.050, .116, -.004, .0125, .0010, M.trou, { z: .0166, b: .0002 }); f.bloc(.060, .114, -.002, .0110, .0014, M.poli, { z: .0168, b: .0008 }); f.tige([[.066, .001, .016], [.064, .000, .026], [.062, -.001, .034]], s => [.0052 - .001 * s, .0036], M.poli, { ns: 7 }); f.plaque([[.040, -.050], [.118, -.048], [.115, -.083, .005], [.046, -.087, .005]], .0110, M.noir, { b: .0022 }); vis(f, .150, -.034, .0172); vis(f, -.034, -.036, .0172);
    f.bois(.176, .435, [[.176, .010], [.300, .007], [.435, .000]], [[.176, -.050], [.260, -.051], [.350, -.046], [.435, -.037]], [[.176, .0198], [.270, .0215], [.435, .0170]], { D: [[.215, .385, .04, .66]], fin: .018, e: 2.7 }); f.tour([[.432, .0095], [.446, .0095], [.449, .0070]], M.acier, { y: -.020, n: 16 }); f.canon([[.170, .0142], [.260, .0125], [.650, .0092]]);
    detente(f, -.002, M.or, -.040); pontet(f, -.036, .042, -.054, -.088, M.acier); f.tour([[-.040, .0036], [-.024, .0036]], M.noir, { y: -.050, n: 8 }); anneau(f, .408, -.040); bande(f, .200, .420, .0142, .0112); if (v !== 1) f.bloc(.196, .200, .020, .0285, .0052, M.acier, { b: .0006 }); guidon(f, .632, .0092); viser(f, v, .070, .0215); },
  /** À levier : crosse droite, levier de sous-garde, chien apparent et magasin tubulaire. */
  levier(f, v) {
    const F = f.bois(-.345, -.040, [[-.345, -.046], [-.200, -.030], [-.130, -.026], [-.075, -.022], [-.040, -.014]], [[-.345, -.160], [-.220, -.116], [-.130, -.080], [-.075, -.062], [-.040, -.060]], [[-.345, .0195], [-.230, .0208], [-.130, .0170], [-.075, .0160], [-.040, .0142]], { D: [[-.142, -.062, .10, .84]] }); f.couche(F, -.345, .011, M.acier, .006); anneau(f, -.270, -.134);
    f.plaque([[-.066, -.060, .003], [.128, -.056, .003], [.128, .014, .003], [.010, .017, .008], [-.034, .006, .010], [-.066, -.014, .004]], .0162, M.decor, { b: .0028 }); f.bloc(.046, .104, .000, .0125, .0010, M.trou, { z: .0158, b: .0002 }); f.bloc(.050, .102, .0015, .0110, .0014, M.poli, { z: .0160, b: .0008 }); f.plaque([[.068, -.037, .006], [.108, -.035, .006], [.108, -.022, .006], [.068, -.024, .006]], .0012, M.poli, { z: .0162, b: .0008 }); for (const [x, y] of [[-.050, -.044], [.036, -.049], [.114, -.046]]) vis(f, x, y, .0164);
    f.plaque([[-.040, .000], [-.026, .004], [-.030, .018], [-.041, .031, .002], [-.053, .030, .002], [-.043, .020], [-.050, .004]], .0040, M.poli, { b: .0010 });   // chien
    f.tige([[.040, -.057, 0], [.030, -.080, 0], [.004, -.090, 0], [-.022, -.084, 0], [-.030, -.074, 0], [-.044, -.094, 0], [-.080, -.108, 0], [-.122, -.121, 0], [-.150, -.117, 0], [-.152, -.101, 0], [-.120, -.093, 0], [-.080, -.078, 0], [-.044, -.066, 0], [-.030, -.066, 0]], [.0024, .0060], M.acier, { ns: 54, nt: 8, plat: 3 }); detente(f, -.004, M.poli, -.050);
    f.bois(.128, .345, [[.128, .002], [.345, -.002]], [[.128, -.050], [.230, -.050], [.345, -.043]], [[.128, .0170], [.230, .0192], [.345, .0168]], { D: [[.165, .310, .05, .74]], e: 2.6 }); f.bois(.344, .364, [[.344, -.001], [.364, -.002]], [[.344, -.0445], [.364, -.0435]], [[.344, .0175], [.364, .0170]], { m: M.acier });
    f.canon([[.124, .0138], [.200, .0125], [.560, .0098]]); f.canon([[.120, .0082], [.520, .0082]], M.acier, { y: -.0225, ame: .001 }); f.boule([.521, -.0225, 0], [.003, .0078, .0078], M.acier, 14); f.nappe(f.k(18, 10), 3, (u, w) => { const a = -u * TAU, k = [.94, 1, 1, .94][round(w * 3)], x = .470 + .012 * w; return [x, -.0112 + (.0236 * k) * sign(sin(a)) * abs(sin(a)) ** .9, .0122 * k * sign(cos(a)) * abs(cos(a)) ** .7]; }, M.acier); anneau(f, .354, -.045);
    if (v !== 1) hausse(f, .215, .0122); guidon(f, .545, .0100); viser(f, v, .062, .0160); },
  /** Express superposé : deux canons l'un sur l'autre, bascule gravée. */
  superpose(f, v) {
    bascule(f, .030, -.054, .0205); f.bois(.075, .325, [[.075, -.016], [.325, -.024]], [[.075, -.054], [.180, -.054], [.290, -.049], [.312, -.050], [.325, -.053]], [[.075, .0200], [.180, .0212], [.300, .0178], [.325, .0182]], { D: [[.105, .285, .04, .86]], fin: .012 });
    f.canon([[.040, .0142], [.120, .0132], [.600, .0098]], M.acier, { y: 0 }); f.canon([[.040, .0142], [.120, .0132], [.600, .0098]], M.acier, { y: -.0232 }); f.plaque([[.050, -.016], [.592, -.0155], [.592, -.0075], [.050, -.007]], .0052, M.acier, { b: .0008 }); f.bloc(.586, .598, -.0225, -.001, .0070, M.acier, { b: .0015 }); bande(f, .075, .330, .0128, .0112); f.plaque([[.330, .010], [.585, .0085], [.585, .0125], [.330, .0145]], .0030, M.acier, { b: .0006 }); guidon(f, .582, .0110); anneau(f, .400, -.034); if (v !== 1) f.bloc(.150, .154, .017, .0275, .0055, M.acier, { b: .0006 }); viser(f, v, .070, .0170); },
  /** Express juxtaposé : deux canons côte à côte, contre-platines gravées. */
  juxtapose(f, v) {
    bascule(f, .018, -.050, .0225, 1); f.bois(.063, .285, [[.063, -.010], [.285, -.014]], [[.063, -.049], [.150, -.044], [.250, -.036], [.272, -.037], [.285, -.040]], [[.063, .0218], [.150, .0225], [.262, .0170], [.285, .0165]], { D: [[.090, .245, .04, .80]], fin: .012 });
    for (const s of [1, -1]) { const z = .0128; f.canon([[.022, .0140], [.110, .0130], [.580, .0098]].map(([x, r]) => [x, r]), M.acier, { z: s * z }); } f.plaque([[.030, .002], [.572, .000], [.572, .0070], [.030, .0118]], .0056, M.acier, { b: .0010 }); f.plaque([[.050, -.012], [.572, -.0075], [.572, -.001], [.050, -.003]], .0052, M.acier, { b: .0010 }); f.bloc(.566, .578, -.006, .007, .0110, M.acier, { b: .0015 }); bande(f, .075, .280, .0088, .0075); guidon(f, .565, .0058); anneau(f, .360, -.014); if (v !== 1) hausse(f, .300, .0092); viser(f, v, .060, .0125); },
  /** Kipplauf : un seul coup, canon basculant à pans, très légère, pour l'approche en montagne. */
  kipplauf(f, v) {
    bascule(f, .024, -.050, .0178); f.bois(.069, .365, [[.069, -.004], [.365, -.006]], [[.069, -.049], [.180, -.043], [.320, -.031], [.350, -.032], [.365, -.036]], [[.069, .0174], [.180, .0180], [.330, .0138], [.365, .0145]], { D: [[.110, .290, .03, .76]], fin: .012 });
    f.tour([[.030, .0150], [.100, .0144], [.330, .0112]], M.acier, { pans: 8 }); f.tour([[.330, .0112], [.336, .0120], [.342, .0104]], M.acier, { n: 18 }); f.canon([[.340, .0100], [.660, .0080]]); anneau(f, .400, -.011); guidon(f, .642, .0080); if (v !== 1) hausse(f, .290, .0112); viser(f, v, .070, .0145, 1); },
  /** Stutzen : canon court, bois jusqu'à la bouche, levier en cuillère. */
  stutzen(f, v) {
    crosse(f, [[.02, -.006], [.20, -.005], [.30, -.0035], [.512, -.002]], [[.03, -.057], [.14, -.056], [.24, -.046], [.36, -.036], [.46, -.027], [.512, -.0225]], [[.03, .0222], [.18, .0218], [.28, .0190], [.42, .0148], [.512, .0126]], .512, { D: [POIGNEE, [.225, .360, .02, .70]] }); f.bois(.511, .530, [[.511, -.001], [.530, -.001]], [[.511, -.0235], [.530, -.0215]], [[.511, .0134], [.530, .0126]], { m: M.acier, fin: .008 });
    boitier(f); f.canon([[.195, .0150], [.235, .0140], [.280, .0108], [.542, .0086]]); levier(f, -.010, .001, M.acier, 'cuillere'); detente(f, -.006); detente(f, .018); pontet(f, -.036, .050, -.058, -.092); f.plaque([[.052, -.054], [.140, -.054], [.140, -.0605, .003], [.052, -.0610, .003]], .0125, M.acier, { b: .0012 }); anneau(f, .400, -.034); if (v !== 1) hausse(f, .300, .0105); guidon(f, .526, .0088); viser(f, v, .070, .0165); },
};
function boitier(f) {
  f.tour([[-.040, .0128], [-.036, .0150], [.010, .0150]], M.acier, { n: 22 }); f.tour([[.104, .0160], [.198, .0160], [.200, .0148]], M.acier, { n: 22 }); f.plaque([[-.036, -.022], [.196, -.022], [.196, -.002], [.108, -.002], [.012, -.002], [-.036, -.002]], .0158, M.acier, { b: .0022 }); f.nappe(f.k(14, 8), f.k(8, 3), (u, w) => { const a = PI * .52 + u * TAU, k = .0158, t = [cos(a), sin(a)]; return [.008 + w * .098, t[0] * k * (t[1] > 0 ? .55 : 1), t[1] * k * (t[1] > 0 ? .80 : 1)]; }, M.acier);
  f.tour([[.006, .0098], [.108, .0098]], M.poli, { y: .0022, z: .0030, n: 18 }); f.bloc(.018, .092, .0085, .0100, .0028, M.trou, { z: .0098, b: .0003 });
  f.tour([[-.082, .0050], [-.079, .0098], [-.062, .0122], [-.040, .0128]], M.acier, { y: .001, n: 20 }); f.tige([[-.058, .008, .010], [-.060, .016, .012], [-.066, .021, .013]], s => [.0030, .0018], M.poli, { ns: 6 }); f.bloc(.004, .040, .012, .0165, .0085, M.acier, { b: .0018 }); f.bloc(.120, .178, .012, .0168, .0085, M.acier, { b: .0018 }); }
/** Bascule des armes qui s'ouvrent : corps gravé, clé d'ouverture, une ou deux détentes. */
function bascule(f, x, y, h, platines) {
  crosse(f, [[-.040, -.016]], [], [[-.040, h - .0015]], -.040, platines ? { D: [[-.118, -.062, .24, .80]] } : {});
  f.plaque([[-.052, y - .008, .010], [x - .004, y - .008, .006], [x + .046, y + .002, .005], [x + .046, -.018, .003], [x + .012, -.014, .004], [x + .010, .008, .003], [-.012, .0125, .012], [-.046, -.004, .010], [-.062, -.022, .010]], h, M.grave, { b: .0045 });
  if (platines) for (const s of [1, -1]) { f.plaque([[-.104, -.046, .010], [-.070, -.054, .010], [-.030, -.052, .008], [.030, -.047, .006], [.034, -.024, .006], [-.030, -.018, .010], [-.080, -.028, .012]], .0022, M.grave, { z: s * (h + .0005), b: .0012, d: 1 }); }
  for (const s of [1, -1]) { f.boule([x + .030, y + .010, s * h], [.0060, .0060, .0016], M.acier, 14); } vis(f, platines ? -.084 : -.046, platines ? -.043 : y + .014, h + (platines ? .0026 : .0003), .0026);
  f.plaque([[-.074, -.0190, .002], [-.046, -.002, .006], [-.012, .0110], [-.004, .0110], [-.004, .0160, .003], [-.016, .0160, .004], [-.049, .0050, .008], [-.077, -.0140, .002]], .0046, M.acier, { b: .0014 }); f.boule([-.012, .0145, 0], [.0085, .0030, .0085], M.acier, 16); f.bloc(-.100, -.082, -.040, -.0300, .0038, M.poli, { b: .0010 });
  if (platines) { detente(f, -.016, M.or, -.050); detente(f, .010, M.or, -.050); } else detente(f, -.004, M.or, -.052); pontet(f, -.044, .038, y - .006, y - .042); }

/* ------------------------------------------------------------------ catalogue */
/** L'ordre compte : c'est lui qui est enregistré. On ajoute à la fin, on ne déplace rien. sup : crosse d'origine ; main et avant : où se posent les mains ; bout : de la crosse à la bouche */
export const CARABINES = [
  { cle: 'verrou', bois: 0, avant: [.285, -.024], bout: [-.365, .692] }, { cle: 'lineaire', bois: 1, avant: [.255, -.026], bout: [-.365, .642] }, { cle: 'semi', bois: 0, avant: [.300, -.020], bout: [-.365, .652] }, { cle: 'levier', bois: 2, avant: [.240, -.024], bout: [-.352, .562] },
  { cle: 'superpose', bois: 1, avant: [.215, -.032], bout: [-.365, .602] }, { cle: 'juxtapose', bois: 2, avant: [.190, -.022], bout: [-.365, .582] }, { cle: 'kipplauf', bois: 1, avant: [.235, -.020], bout: [-.365, .662] }, { cle: 'stutzen', bois: 0, avant: [.280, -.022], bout: [-.365, .544] }];
/** Où la bretelle s'accroche : [x, y] à la crosse puis à l'avant */
export const ATTACHES = [[-.262, -.141], [.390, -.050]];

/** Géométrie d'une carabine : a = { m: modèle, b: crosse, v: visée (0 mire, 1 lunette, 2 point rouge) } */
export function forger(a, q = 1) { const c = CARABINES[a.m] || CARABINES[0], f = new Forge(q, a.b ?? c.bois); MODELES[c.cle](f, a.v || 0); return f.geo(); }
/** Carabine donnée d'office à qui n'a pas choisi : toujours la même pour le même chasseur. */
export const doffice = k => { const m = [0, 2, 1, 4, 0, 3, 5, 7][k % 8]; return { m, b: [0, 1, 2][(k >>> 3) % 3], v: m === 1 || m === 2 ? (k >>> 5) % 3 : m === 0 ? (k >>> 5) % 2 : 0 }; };
export const cleArme = a => [a.m, a.b, a.v].join();
/** Réunit plusieurs carabines déjà placées en une seule géométrie, dessinée d'un coup. L : [[géométrie, matrice], …] ; rend aussi où finit chacune. */
export function reunir(L) {
  const P = [], N = [], O = [], A = [], I = [], fins = [0], v = new THREE.Vector3(), R = new THREE.Matrix3(); let z = 0;
  for (const [g, m] of L) { const { position: p, normal: n, po, ma } = g.attributes; R.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(R).normalize(); N.push(v.x, v.y, v.z); } for (const x of po.array) O.push(x); for (const x of ma.array) A.push(x); for (const x of g.index.array) I.push(x + z); z += p.count; fins.push(I.length); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('po', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('ma', new THREE.BufferAttribute(new Uint8Array(A), 4)); g.setIndex(I); return { g, fins };
}

/* ------------------------------------------------------------------ sur le personnage */
const V = (x, y, z) => new THREE.Vector3(x, y, z), ECH = .90, repere = (x, y, z, p, e = ECH) => new THREE.Matrix4().makeBasis(x.clone().multiplyScalar(e), y.clone().multiplyScalar(e), z.clone().multiplyScalar(e)).setPosition(p);
/** Passe en revue les points du buste (sans la tête ni les bras), dans le repère du torse. */
function buste(g, T, f) { const { position: p, skinIndex: s, skinWeight: w } = g.attributes; for (let i = 0; i < p.count; i++) { const a = s.getX(i), b = s.getY(i), k = w.array[i * 4 + 1] > 127 ? b : a; if (k > 1) continue; f(p.getX(i) - T.x, p.getY(i) - T.y, p.getZ(i) - T.z); } }
/** Dans le dos, en biais, canon vers le haut, posée contre le vêtement ou le sac. Rend la matrice dans le repère du torse. */
export function poseDos(g, T) {
  const a = .40, f = V(sin(a), cos(a), 0), u = V(cos(a), -sin(a), 0), c = V(-.015, .215, 0); let z = -.08; buste(g, T, (x, y, k) => { const d = (x - c.x) * u.x + (y - c.y) * u.y, l = (x - c.x) * f.x + (y - c.y) * f.y; if (d > -.115 && d < .035 && abs(l) < .36 && k < z) z = k; });
  c.z = z - .021; return repere(f, u, V(0, 0, -1), c.addScaledVector(f, -.150 * ECH));
}
/** Bretelle de cuir tendue de l'avant à la crosse, qui passe sur l'épaule et épouse la poitrine. */
export function bretelle(g, T, m) {
  const [A, B] = ATTACHES.map(([x, y]) => V(x, y - .010, 0).applyMatrix4(m)), f = B.clone().sub(A).normalize(), n = V(0, 0, 1).cross(f).normalize(), H = [[0, A.z], [B.clone().sub(A).dot(f), B.z]], L = H[1][0]; buste(g, T, (x, y, z) => { const p = V(x, y, z).sub(A); if (abs(p.dot(n)) > .017) return; const l = p.dot(f), c = Math.hypot(l - L / 2, z) || 1; H.push([l + (l - L / 2) / c * .0045, z + z / c * .0045]); });
  H.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const tour = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), E = []; for (const p of [...H].reverse()) { while (E.length > 1 && tour(E[E.length - 2], E[E.length - 1], p) <= 0) E.pop(); E.push(p); }   // enveloppe tendue, côté poitrine
  const a = [0, A.z], b = [L, B.z], C = [b, ...E.filter(p => p[1] > min(a[1], b[1]) + .004), a], D = [0]; for (let i = 1; i < C.length; i++) D.push(D[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const P = []; for (let i = 0, k = 1; i <= 40; i++) { const s = D[D.length - 1] * i / 40; while (k < C.length - 1 && D[k] < s) k++; const t = borne((s - D[k - 1]) / (D[k] - D[k - 1] || 1)), q = [0, 1].map(j => C[k - 1][j] + (C[k][j] - C[k - 1][j]) * t), w = A.clone().addScaledVector(f, q[0]); P.push([w.x, w.y, q[1]]); }
  const F = new Forge(1, 0); F.tige(P, s => [.0013, .0120 - .0065 * pal(.10, 0, min(s, 1 - s))], M.cuir, { ns: 60, nt: 8, plat: 4, dehors: n.toArray() }); return F.geo();
}

/* Main refermée : les doigts s'enroulent autour de la carabine. a : vers le dos de la main, y : vers le poignet */
const POING = { y: -.050, a: -.033, r: .030 };
export function serrer(g) {
  const n = g.clone(), { position: p, normal: N, skinIndex: s, skinWeight: w } = n.attributes; for (let i = 0; i < p.count; i++) { const k = w.array[i * 4 + 1] > 127 ? s.getY(i) : s.getX(i); if (k !== OS.md && k !== OS.mg) continue; const c = k === OS.md ? 1 : -1, y = p.getY(i) - ART.poignet[1], t = POING.y - y; if (t <= 0) continue;
    const h = t / POING.r, C = cos(h), S = sin(h), r = c * p.getX(i) - ART.poignet[0] - POING.a, nx = c * N.getX(i), ny = N.getY(i); p.setX(i, c * (ART.poignet[0] + POING.a + r * C)); p.setY(i, ART.poignet[1] + POING.y - r * S); N.setX(i, c * (nx * C + ny * S)); N.setY(i, ny * C - nx * S); }
  n.boundingSphere = g.boundingSphere; return n;
}
/** Tenue à deux mains devant la poitrine : matrice de l'arme et rotations [épaule, coude, main] de chaque bras. */
export function poseMains(g, T, a, k = 1) {
  const c = CARABINES[a.m] || CARABINES[0], t = .74, f = V(cos(t), sin(t), .06).normalize(), Z = V(0, 0, 1), u = Z.clone().cross(f).normalize(), d = f.clone().cross(u), G = V(-.105, .150, 0); let z = .08; buste(g, T, (x, y, q) => { if (abs((x - G.x) * u.x + (y - G.y) * u.y) < .09 && x > -.16 && q > z) z = q; });
  G.z = z + .034; const m = repere(f, u, d, V(0, 0, 0)), main = V(-.082, -.070, 0).applyMatrix4(m), pos = G.clone().sub(main); m.setPosition(pos); const pt = (x, y) => V(x, y, 0).applyMatrix4(m), E = V(...ART.epaule), K = V(...ART.coude), W = V(...ART.poignet);
  const bras = [[1, pt(c.avant[0], c.avant[1] - .004), u.clone().multiplyScalar(.75).addScaledVector(d, -.66)], [-1, pt(-.078, -.066), d.clone().negate().addScaledVector(u, .12)]].map(([s, but, paume]) => {
    paume.addScaledVector(f, -paume.dot(f)).normalize(); const X = paume.clone().multiplyScalar(-s), Y = f.clone().cross(X), R = new THREE.Matrix4().makeBasis(X, Y, f), poignet = but.clone().sub(V(s * POING.a, POING.y, -.002).applyMatrix4(R));
    const S = V(s * E.x, E.y, E.z).sub(T), kb = V(s * K.x, K.y, K.z).sub(T), wb = V(s * W.x, W.y, W.z).sub(T), l1 = kb.distanceTo(S), l2 = wb.distanceTo(kb), v = poignet.clone().sub(S), L = min(v.length(), (l1 + l2) * .995), e = v.normalize(), q = (l1 * l1 + L * L - l2 * l2) / (2 * L * l1), pole = V(s * .75, -1, -.35); pole.addScaledVector(e, -pole.dot(e)).normalize();
    const D1 = e.clone().multiplyScalar(q).addScaledVector(pole, sqrt(max(0, 1 - q * q))), coude = S.clone().addScaledVector(D1, l1), D2 = S.clone().addScaledVector(e, L).sub(coude).normalize(), axe = D2.clone().cross(D1).normalize(), base = (y, x) => { const Q = y.clone().negate(), P = x.clone().addScaledVector(Q, -x.dot(Q)).normalize(); return new THREE.Matrix4().makeBasis(P, Q, P.clone().cross(Q)); }, tourne = (d0, d1) => new THREE.Quaternion().setFromRotationMatrix(base(d1, axe).multiply(base(d0, V(1, 0, 0)).transpose()));
    const q1 = tourne(kb.clone().sub(S).normalize(), D1), q2 = tourne(wb.clone().sub(kb).normalize(), D2), q3 = new THREE.Quaternion().setFromRotationMatrix(R); return [q1, q1.clone().invert().multiply(q2), q2.clone().invert().multiply(q3)]; });
  return { m, bras };
}

/* ------------------------------------------------------------------ matière */
const TETE = `
flat varying vec2 gM; varying vec2 gO; varying vec3 gP; varying vec3 gN; varying vec3 gW;`;
const BRUIT = `
uniform vec3 lumiere; uniform sampler2D gravure;
float g1(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float g3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(mix(g1(i), g1(i+vec3(1,0,0)), f.x), mix(g1(i+vec3(0,1,0)), g1(i+vec3(1,1,0)), f.x), f.y), mix(mix(g1(i+vec3(0,0,1)), g1(i+vec3(1,0,1)), f.x), mix(g1(i+vec3(0,1,1)), g1(i+vec3(1,1,1)), f.x), f.y), f.z); }
// relief : h en mètres, la normale penche selon sa pente
vec3 relief(vec3 N, float h) { vec3 x = dFdx(gW), y = dFdy(gW), a = cross(y, N), b = cross(N, x); float d = dot(x, a); vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); float l = length(g), m = abs(d) * .9; if (l > m) g *= m / max(l, 1e-12); return normalize(abs(d) * N - g); }
// studio : un grand panneau au-dessus, une bande à gauche, une fenêtre froide derrière, un sol chaud
float pan(vec3 r, vec3 d, vec2 t, float f) { vec3 u = normalize(cross(vec3(0.,1.,.001), d)), v = cross(d, u); float k = dot(r, d); if (k < .05) return 0.; vec2 p = abs(vec2(dot(r, u), dot(r, v)) / k); return smoothstep(t.x + f, t.x - f, p.x) * smoothstep(t.y + f, t.y - f, p.y); }
vec3 gCiel(vec3 r, float f) { float h = r.y; vec3 c = mix(vec3(.20,.155,.115), vec3(.30,.34,.40), smoothstep(-.10 - f, .10 + f, h)); c = mix(c, vec3(.52,.58,.66), smoothstep(.15, .95, h)); c *= 1. - .45 * smoothstep(.16 + f, .0, abs(h + .04)); f = .04 + f * .55;
  c += vec3(1.75,1.68,1.55) * pan(r, normalize(vec3(.22,.80,.62)), vec2(1.10,.26), f); c += vec3(.85,.90,1.0) * pan(r, normalize(vec3(-.80,.22,.56)), vec2(.20,.75), f); c += vec3(.55,.68,.90) * pan(r, normalize(vec3(.60,.35,-.72)), vec2(.45,.55), f); c += vec3(1.70,1.78,1.95) * pan(r, normalize(vec3(.10,.34,.94)), vec2(1.6,.20), f + .10); return c; }`;
const PEINDRE = `
vec3 N = normalize(gN), V = normalize(cameraPosition - gW); if (!gl_FrontFacing) N = -N; int id = int(gM.x + .5), fi = int(gM.y + .5); vec3 L = normalize(vec3(.38,.72,.72)), col, R; float ao = gO.x, tp = length(fwidth(gP)), net = 1. - smoothstep(.0009, .0030, tp), fr, ndv;
if (id == 0) {
  float da = smoothstep(.46, .54, gO.y), bord = smoothstep(.13, .03, abs(gO.y - .5)) * step(.02, gO.y), vern = .60, flou = .05, h = 0.; vec3 fond = vec3(0.);
  if (fi < 3) { vec3 a = fi == 0 ? vec3(.185,.076,.031) : fi == 1 ? vec3(.385,.175,.062) : vec3(.120,.043,.020), b = fi == 0 ? vec3(.050,.019,.009) : fi == 1 ? vec3(.165,.060,.019) : vec3(.020,.008,.005), e = fi == 0 ? vec3(.305,.142,.058) : fi == 1 ? vec3(.550,.290,.110) : vec3(.250,.095,.036);
    vec3 q = gP * vec3(9., 34., 34.) + float(fi) * 7.; float o = g3(q * .5) * 2.3 + g3(q * vec3(1.5,1.,1.)) * .8, w0 = gP.y * 200. + gP.z * 85. + gP.x * 15. + o * 7.5;
    float v = .5 + .5 * sin(w0), v2 = .5 + .5 * sin(w0 * 3.3 + g3(q * 1.7) * 4.), fin = g3(vec3(gP.x * 14., gP.y * 900. + o * 30., gP.z * 900.)), po = g3(gP * vec3(90., 1500., 1500.));
    col = mix(e, a, smoothstep(.0, .55, v)); col = mix(col, b, .58 * smoothstep(.68, 1., v)); col = mix(col, b, .34 * smoothstep(.70, .98, v2)); col *= .84 + .30 * fin;
    float fl = smoothstep(.02, -.24, gP.x), on = sin(gP.x * 210. + g3(vec3(gP.x * 20., gP.y * 26., 3.)) * 8.) * .5 + .5; col *= 1. + (.05 + .13 * fl) * (on - .5) * 2.;      // moire du noyer, plus nette dans la crosse
    float pore = smoothstep(.72, .86, po) * net; col *= 1. - .30 * pore; h -= .00004 * pore; }
  else if (fi < 5) { col = fi == 3 ? vec3(.026,.027,.029) : vec3(.082,.098,.046); vern = .16; flou = .55; float g = g3(gP * 1300.); h += .00010 * g * net; col *= .86 + .28 * mix(.5, g, net); }
  else { vec3 q = gP * vec3(30., 46., 46.); float a = g3(q) + .45 * g3(q * 2.3 + 4.), b = g3(q * 1.25 + 21.) + .45 * g3(q * 2.7 + 7.), c = g3(q * vec3(1.,2.6,2.6) + 40.); col = vec3(.205,.180,.092); col = mix(col, vec3(.076,.090,.033), smoothstep(.74, .77, a)); col = mix(col, vec3(.060,.035,.018), smoothstep(.86, .89, b)); col = mix(col, vec3(.370,.325,.200), smoothstep(.73, .76, c) * .85); vern = .14; flou = .5; }
  if (da > .01) { vec2 k = vec2(gP.x * .5 + gP.y, gP.x * .5 - gP.y) * 300.; vec2 t = abs(fract(k) - .5) * 2.; float px = length(fwidth(k)), pr = 1. - smoothstep(.35, 1.0, px), s = max(t.x, t.y); h += .00055 * (1. - s) * da * pr; col *= mix(1., mix(.62, .34 + .62 * smoothstep(1., .45, s), pr), da); vern *= 1. - .75 * da; flou = mix(flou, .5, da); }
  h -= .0006 * bord * net; col *= 1. - .6 * bord * smoothstep(.004, .001, tp); vec3 Nl = N; N = relief(N, h);
  float lum = .42 + .74 * smoothstep(-.40, .95, dot(N, L)) + .10 * N.y; R = reflect(-V, mix(N, Nl, .55)); fr = pow(1. - max(dot(Nl, V), 0.), 5.); col = col * lum * 1.45 * mix(.35, 1., ao) + gCiel(R, flou) * vern * (.085 + .75 * fr) * ao; }
else if (id == 3 || id == 5 || id == 9 || id == 8) { col = id == 3 ? vec3(.020,.020,.022) : id == 5 ? vec3(.165,.070,.028) * (.75 + .5 * g3(gP * 380.)) : id == 8 ? vec3(1.0,.21,.02) * 1.3 : vec3(.003); if (id == 3) N = relief(N, .00008 * g3(gP * 1200.) * net); float lum = .42 + .74 * smoothstep(-.40, .95, dot(N, L)); R = reflect(-V, N); fr = pow(1. - max(dot(N, V), 0.), 4.); col = col * (id == 8 ? 1. : lum * 1.5) + (id == 9 ? 0. : 1.) * gCiel(R, .6) * (.035 + .22 * fr) * ao; }
else if (id == 6) { R = reflect(-V, N); fr = pow(1. - max(dot(N, V), 0.), 3.); vec3 e = gCiel(R, .02); col = vec3(.006,.009,.020) + e * (vec3(.16,.07,.36) + .6 * fr) + vec3(.02,.12,.15) * smoothstep(.2, .9, e.g); }
else { bool plat = gO.y > .6; float flou = id == 2 ? .10 : id == 10 ? .75 : id == 7 ? .22 : .16, s = 1., or = 0., h = 0.; vec3 F0 = id == 1 || id == 11 ? vec3(.105,.115,.145) : id == 2 ? vec3(.62,.61,.59) : id == 4 ? vec3(.98,.64,.24) : id == 10 ? vec3(.075,.076,.082) : vec3(.60,.585,.555);
  if (plat) { vec2 c = gP.xy - vec2(.04, -.020); h -= c.y * c.y * 6.5 + c.x * c.x * .8; }                                       // les flancs sont très légèrement bombés
  if (plat && (id == 7 || id == 11)) { vec2 u = vec2((gP.x + .115) / .210, (.024 - gP.y) / (.210 * 440. / 1024.)); if (u.x > 0. && u.x < 1. && u.y > .0 && u.y < .99) { vec3 t = texture2D(gravure, vec2(u.x, 1. - (u.y + (id == 7 ? 0. : 1.)) * .5)).rgb; s = t.r; or = smoothstep(.35, .65, t.g); h += .00022 * s * (1. - smoothstep(.0008, .0024, tp)); } }
  if (id != 10) h += .000010 * g3(gP * vec3(70., 2400., 2400.)) * net;
  N = relief(N, h); F0 = mix(F0, vec3(1.0,.66,.25), or); flou = mix(flou, .22, or);
  R = reflect(-V, N); ndv = max(dot(N, V), 0.); fr = pow(1. - ndv, 5.); col = gCiel(R, flou) * mix(F0, vec3(1.), fr * .75) * mix(.30, 1., ao); col += F0 * .10; if ((id == 1 || id == 11) && or < .5) col += vec3(.004,.010,.040) * pow(1. - ndv, 1.6) * ao + vec3(.0015,.002,.005);
  col *= id == 7 ? mix(.22, 1.08, smoothstep(.10, .85, s)) : mix(.40, 1., smoothstep(.1, .8, s)); }
col = col / (1. + max(0., max(col.r, max(col.g, col.b)) - .85) * .7); diffuseColor.rgb = col * lumiere;`;
/* gravures : une petite image, chargée une fois ; en attendant, le métal est lisse */
let GRAVURE = null, chargement = null; const LISSE = () => { const t = new THREE.DataTexture(new Uint8Array([225, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }, uG = { value: null };
export function chargerGravure() { return chargement || (chargement = (async () => { try { const i = new Image(); i.src = new URL('decor/gravure.webp', import.meta.url).href; await i.decode(); const t = new THREE.Texture(i); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; uG.value?.dispose(); uG.value = GRAVURE = t; } catch (e) { chargement = null; } })()); }
/** Une seule matière pour toutes les carabines ; elle suit la lumière des personnages. */
export function matiereArme() {
  if (!uG.value) uG.value = LISSE(); chargerGravure(); const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.lumiere = LUMIERE; s.uniforms.gravure = uG;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 po; attribute vec4 ma;' + TETE).replace('#include <begin_vertex>', '#include <begin_vertex>\ngM = ma.xy; gO = ma.zw / 255.; gP = po; gN = normalize(mat3(modelMatrix) * normal);').replace('#include <project_vertex>', '#include <project_vertex>\ngW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TETE + BRUIT).replace('#include <map_fragment>', PEINDRE); }; m.customProgramCacheKey = () => 'carabine'; m.addEventListener('dispose', () => GRAVURE?.dispose()); return m;
}
/** Petite photo d'une carabine, de profil, fond transparent ; pres : seulement la visée. */
export function photoArme(r, a, pres) {
  const c = CARABINES[a.m] || CARABINES[0], W = pres ? 300 : 560, H = pres ? 188 : 194, k = 2, g = forger(a, .9), m = matiereArme(), s = new THREE.Scene(), o = new THREE.Mesh(g, m), l = pres ? .175 : .565, h = l * H / W, cam = new THREE.OrthographicCamera(-l, l, h, -h, .1, 5), rt = new THREE.WebGLRenderTarget(W * k, H * k, { colorSpace: THREE.SRGBColorSpace, samples: 4 });
  o.position.set(pres ? -.065 : -(c.bout[0] + c.bout[1]) / 2, pres ? .004 : .045, 0); const G = new THREE.Group(); G.add(o); G.rotation.set(.16, -.10, 0); s.add(G); cam.position.z = 2; s.updateMatrixWorld(true);
  const av = r.getRenderTarget(), coul = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(), lu = LUMIERE.value.clone(), px = new Uint8Array(W * H * k * k * 4); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); LUMIERE.value.set(1, 1, 1); r.render(s, cam); LUMIERE.value.copy(lu); r.readRenderTargetPixels(rt, 0, 0, W * k, H * k, px); r.setRenderTarget(av); r.setClearColor(coul, al); rt.dispose(); g.dispose(); m.dispose();
  const d = document.createElement('canvas'), f = document.createElement('canvas'); d.width = W * k; d.height = H * k; f.width = W; f.height = H; for (let i = 0; i < px.length; i += 4) { const t = px[i + 3]; if (t && t < 255) for (let j = 0; j < 3; j++) px[i + j] = min(255, px[i + j] * 255 / t); } d.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W * k, H * k), 0, 0); const x = f.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(0, H); x.scale(1, -1); x.drawImage(d, 0, 0, W, H); return f.toDataURL('image/png');
}
