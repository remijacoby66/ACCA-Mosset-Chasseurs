// Ombre douce des creux : le personnage est rangé dans une grille, puis chaque point regarde ce qui l'entoure.
import { min, max } from './forme.js';

let T = new Float32Array(256);
const flou = (g, X, Y, Z, r) => {   // moyenne glissante dans les trois directions
  const k = 1 / (2 * r + 1), XY = X * Y; if (T.length < max(X, Y, Z)) T = new Float32Array(max(X, Y, Z) + 64);
  const ligne = (d, n, pas) => { let s = 0; for (let i = 0; i < r; i++) s += g[d + i * pas]; for (let i = 0, p = d + r * pas, q = d - (r + 1) * pas; i < n; i++, p += pas, q += pas) { if (i + r < n) s += g[p]; if (i > r) s -= g[q]; T[i] = s * k; } for (let i = 0, p = d; i < n; i++, p += pas) g[p] = T[i]; };
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) ligne((z * Y + y) * X, X, 1); for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) ligne(z * XY + x, Y, X); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) ligne(y * X + x, Z, XY); return g;
};
/** Multiplie l'ombre déjà posée (m.O) par celle des creux. Bras et corps ne s'assombrissent qu'un peu l'un l'autre, car les bras bougent. */
export function occlure(m) {
  const n = m.nb, P = m.P, N = m.N, I = m.I, h = m.q > .85 ? .013 : m.q > .5 ? .016 : .024, a = [9, 9, 9], b = [-9, -9, -9];
  for (let i = 0; i < n * 3; i++) { const c = i % 3; a[c] = min(a[c], P[i]); b[c] = max(b[c], P[i]); }
  const marge = h > .02 ? 6 : 10, D = [0, 1, 2].map(c => Math.ceil((b[c] - a[c]) / h) + marge * 2), [X, Y, Z] = D, o = a.map(v => v - marge * h), bras = i => { const s = m.S[i * 2 + (m.W[i] > .5 ? 1 : 0)]; return s >= 3 && s <= 8 ? 1 : 0; };
  const base = [new Float32Array(X * Y * Z), new Float32Array(X * Y * Z)], B = new Uint8Array(n); for (let i = 0; i < n; i++) B[i] = bras(i);
  for (let t = 0; t < I.length; t += 3) {
    const p = I[t] * 3, q = I[t + 1] * 3, r = I[t + 2] * 3, g = base[B[I[t]]]; let l = 0; for (let c = 0; c < 3; c++) l = max(l, Math.abs(P[p + c] - P[q + c]), Math.abs(P[p + c] - P[r + c]), Math.abs(P[q + c] - P[r + c]));
    const k = Math.ceil(l / h) || 1; for (let u = 0; u <= k; u++) for (let v = 0; u + v <= k; v++) { const s = u / k, w = v / k, e = 1 - s - w; const x = ((P[p] * e + P[q] * s + P[r] * w - o[0]) / h) | 0, y = ((P[p + 1] * e + P[q + 1] * s + P[r + 1] * w - o[1]) / h) | 0, z = ((P[p + 2] * e + P[q + 2] * s + P[r + 2] * w - o[2]) / h) | 0; g[(z * Y + y) * X + x] = 1; }
  }
  const lire = (g, x, y, z) => { x = min(X - 2, max(0, x)); y = min(Y - 2, max(0, y)); z = min(Z - 2, max(0, z)); const i = x | 0, j = y | 0, k = z | 0, f = x - i, u = y - j, w = z - k, d = (k * Y + j) * X + i, e = d + X * Y, L = (q) => (g[q] * (1 - f) + g[q + 1] * f) * (1 - u) + (g[q + X] * (1 - f) + g[q + X + 1] * f) * u; return L(d) * (1 - w) + L(e) * w; };
  const S = new Float32Array(n);
  let G = base; for (const [r, d, gain, force] of h > .02 ? [[1, 2.4, 2.8, .52], [2, 5, 6, .46]] : [[1, 2.6, 2.6, .34], [2, 5.2, 5.5, .34], [3, 9, 9, .30]]) {
    G.forEach(g => flou(g, X, Y, Z, r));
    for (let i = 0; i < n; i++) { const x = (P[i * 3] - o[0]) / h - .5 + N[i * 3] * d, y = (P[i * 3 + 1] - o[1]) / h - .5 + N[i * 3 + 1] * d, z = (P[i * 3 + 2] - o[2]) / h - .5 + N[i * 3 + 2] * d, c = B[i]; S[i] += force * min(1, gain * (lire(G[c], x, y, z) + .45 * lire(G[1 - c], x, y, z))); }
  }
  for (let i = 0; i < n; i++) m.O[i] = Math.pow(m.O[i], .75) * (1 - S[i]);
}
