// Le tirage au sort des parts : un sac en cuir sur la table, des rondelles de bois numérotées, et chacun vient piocher la sienne.
// Ce fichier ne fait que montrer : les numéros sont tirés et enregistrés avant, par l'application, puis donnés ici.
import * as THREE from './vendor/three.module.min.js';
import { CENTRE, matiere } from './decor.js';
import { lin } from './mobilier.js';

const TAU = Math.PI * 2, { sin, cos, min, max, hypot } = Math, V3 = THREE.Vector3, borne = (v, a, b) => min(b, max(a, v)), doux = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
const SOL = .752, TAILLE = 1.12, BORD = SOL + .55, MAXI = 100, ETIN = 60;
const meler = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };

/* ---------- dessins ---------- */
/** Une rondelle de branche, vue de face, avec son numéro gravé. */
export function rondelle(c, x, y, t, n) {
  const r = t / 2, X = x + r, Y = y + r; c.save(); c.beginPath(); c.rect(x, y, t, t); c.clip();
  const g = c.createRadialGradient(X - r * .22, Y - r * .28, r * .05, X, Y, r); g.addColorStop(0, '#ffe9bf'); g.addColorStop(.6, '#efc78a'); g.addColorStop(.9, '#d29d5b'); g.addColorStop(1, '#9c6531'); c.fillStyle = g; c.fillRect(x, y, t, t);
  // les cernes, puis deux petites fentes de séchage
  for (let i = 1; i < 10; i++) { c.lineWidth = max(.8, t * (.006 + (i * 7 % 3) * .003)); c.strokeStyle = `rgba(136,78,32,${.10 + (i * 5 % 4) * .045})`; c.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, q = r * i / 10.4 * (1 + .04 * sin(a * 3 + n) + .02 * sin(a * 7 + i)); c[k ? 'lineTo' : 'moveTo'](X - r * .06 * (1 - i / 10) + cos(a) * q, Y + sin(a) * q); } c.stroke(); }
  c.fillStyle = 'rgba(110,60,24,.55)'; for (const k of [0, 2.4]) { const a = n * 1.7 + k, u = cos(a), v = sin(a); c.beginPath(); c.moveTo(X + u * r * .99 - v * t * .012, Y + v * r * .99 + u * t * .012); c.lineTo(X + u * r * .76, Y + v * r * .76); c.lineTo(X + u * r * .99 + v * t * .012, Y + v * r * .99 - u * t * .012); c.fill(); }
  // le sillon brûlé autour du numéro
  c.lineWidth = t * .022; c.strokeStyle = 'rgba(255,240,205,.75)'; c.beginPath(); c.arc(X + t * .008, Y + t * .011, r * .80, 0, TAU); c.stroke(); c.strokeStyle = '#8a4f22'; c.beginPath(); c.arc(X, Y, r * .80, 0, TAU); c.stroke();
  const s = String(n), p = t * (s.length > 1 ? .54 : .68); c.font = `900 ${p}px "Nunito","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(s), h = m.actualBoundingBoxAscent || p * .72, six = n === 6 || n === 9, by = Y + h / 2 - (six ? t * .035 : 0), ec = (dx, dy, f) => { c.fillStyle = f; c.fillText(s, X + t * dx, by + t * dy); if (six) c.fillRect(X - t * (.15 - dx), by + t * (.075 + dy), t * .30, t * .05); };
  c.save(); c.shadowColor = 'rgba(150,80,25,.75)'; c.shadowBlur = t * .05; ec(0, 0, '#5a2a0e'); c.restore(); ec(.013, .017, 'rgba(255,243,212,.95)'); ec(0, 0, '#5b2b10'); ec(-.004, -.006, '#30130a'); c.restore();
}
/** L'image d'une rondelle ronde, pour la page. */
export function imageRondelle(n, t = 112) {
  const c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d'), R = t / 2, bord = (q, f) => { g.fillStyle = f; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * TAU; g.lineTo(R + cos(a) * R * q * (1 - .012 - .012 * sin(a * 9 + n) - .010 * sin(a * 17)), R + sin(a) * R * q * (1 - .012 - .012 * sin(a * 9 + n) - .010 * sin(a * 17))); } g.fill(); };
  bord(.99, '#3d1f0e'); bord(.95, '#7b4a25'); bord(.92, '#54301a'); g.save(); g.beginPath(); g.arc(R, R, R * .87, 0, TAU); g.clip(); rondelle(g, R * .13, R * .13, R * 1.74, n); g.restore(); return c;
}

/* ---------- la table du tirage : tout est taillé ici, éclairé d'avance, rien à télécharger ---------- */
class Atelier {
  constructor() { this.p = []; this.c = []; this.ix = []; }
  /** Pose une forme ; couleur : [r,v,b] ou (x,y,z,ny) → [r,v,b]. */
  pose(g, m, couleur, force = 1) { if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); const q = g.attributes.position, n = g.attributes.normal, d = this.p.length / 3; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = typeof couleur === 'function' ? couleur(x, y, z, n.getY(i), i) : couleur, l = (.54 + .40 * max(0, n.getY(i)) + .26 * max(0, n.getZ(i)) - .08 * n.getX(i)) * 1.35 * force; this.p.push(x, y, z); for (let j = 0; j < 3; j++) this.c.push(Math.sqrt(borne(k[j] * l / 1.8, .0005, 1))); } if (g.index) for (const i of g.index.array) this.ix.push(d + i); else for (let i = 0; i < q.count; i++) this.ix.push(d + i); g.dispose(); return this; }
  tube(Q, rayon, couleur, fin = 1) { const n = 26, k = 7, g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q.map(q => new V3(...q))), n, 1, k, false), q = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < q.count; i++) { const u = Math.floor(i / (k + 1)) / n, r = rayon * (1 - fin * u ** 1.6) - 1; q.setXYZ(i, q.getX(i) + N.getX(i) * r, q.getY(i) + N.getY(i) * r, q.getZ(i) + N.getZ(i) * r); } return this.pose(g, null, couleur); }
  fini() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('lum', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.ix); g.computeBoundingSphere(); return g; }
}
const placer = (x, y, z, ry = 0, rx = 0, e = 1, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(e, e, e));
/** Une feuille de chêne, à plat, un peu bombée. */
function feuille() { const n = 44, g = new THREE.BufferGeometry(), p = [0, .012, 0], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, l = cos(a), w = sin(a), lob = 1 + .24 * cos(a * 9) * Math.abs(w), y = -.10 * w * w * .25; p.push(w * .055 * lob * (1 - .25 * l), y, l * .10 * (1 + .03 * cos(a * 9))); } for (let i = 1; i <= n; i++) ix.push(0, i, i + 1); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
/** Le billot, les deux bois de cerf, les bougies, les feuilles et les glands. */
const BOUGIES = [[-.40, .24], [.43, .20]], BILLOT = .075;
function autel() {
  const A = new Atelier(), ec = lin('#5a3820'), ec2 = lin('#33200f'), b1 = lin('#edc58a'), b2 = lin('#c78f50'), os = lin('#d9bf95'), os2 = lin('#6d4a2b'), pointe = lin('#fff3d8'), mel = (a, b, t) => a.map((v, i) => v + (b[i] - v) * borne(t, 0, 1)), R = a => .345 * (1 + .03 * sin(a * 3 + .6) + .014 * sin(a * 8));
  // le billot : dessus à cernes, écorce autour
  { const n = 60, c = 15, p = [], ix = []; for (let j = 0; j <= c; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = R(a) * j / c; p.push(sin(a) * q, BILLOT, cos(a) * q); } for (let j = 0; j < c; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); A.pose(g, null, (x, y, z) => { const q = hypot(x, z), j = Math.round(q / .345 * c); return mel(mel(b1, b2, j % 2 ? .75 : .1), ec2, max(q > .325 ? .55 : 0, .55 * borne(1 - (q - .20) / .09, 0, 1))); }); }
  { const g = new THREE.CylinderGeometry(1, 1, BILLOT, 60, 3, true), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), r = R(a) * (1 + .03 * (i % 2) - .02); q.setX(i, sin(a) * r); q.setZ(i, cos(a) * r); q.setY(i, q.getY(i) + BILLOT / 2); } A.pose(g, null, (x, y, z, ny, i) => mel(ec, ec2, i % 2 ? .75 : .05)); }
  // deux bois de cerf dressés de part et d'autre
  for (const s of [-1, 1]) { const f = (x, y, z) => [s * x, y, z], co = (x, y) => mel(os2, y > .40 ? pointe : os, y < .13 ? .1 : .35 + y * 1.5), T = (Q, r) => A.tube(Q.map(q => f(...q)), r, (x, y) => co(x, y));
    T([[.29, .085, -.12], [.40, .15, -.15], [.50, .28, -.19], [.52, .42, -.20], [.46, .56, -.17], [.40, .64, -.13]], .024); T([[.34, .105, -.13], [.42, .11, -.02], [.47, .17, .07], [.47, .24, .11]], .017); T([[.45, .20, -.17], [.53, .22, -.08], [.60, .30, -.02], [.61, .37, .0]], .015); T([[.52, .37, -.20], [.60, .43, -.19], [.64, .52, -.15]], .014); T([[.50, .48, -.19], [.55, .56, -.21], [.55, .64, -.20]], .012);
    A.pose(new THREE.TorusGeometry(.026, .010, 6, 12), placer(s * .295, .09, -.122, s * 1.2, .5), os2); }
  // les bougies dans leur coupelle
  for (const [x, z] of BOUGIES) { A.pose(new THREE.CylinderGeometry(.058, .044, .016, 20), placer(x, .010, z), lin('#c79a45')); A.pose(new THREE.TorusGeometry(.056, .006, 6, 22), placer(x, .019, z, 0, Math.PI / 2), lin('#f2cf7c')); const h = x < 0 ? .13 : .095; A.pose(new THREE.CylinderGeometry(.027, .030, h, 16), placer(x, .018 + h / 2, z), (X, y) => mel(lin('#e8c98f'), lin('#fff1c9'), y / h)); A.pose(new THREE.SphereGeometry(.011, 8, 6), placer(x + .027, h * .72, z + .012), lin('#fff1c9')); }
  // feuilles de chêne et glands au pied du billot
  const F = ['#c8641e', '#8a9a35', '#d99a2b', '#a8431a', '#6f8a34', '#c8641e', '#d99a2b']; [[-.30, .26, .5], [-.21, .31, 1.3], [.27, .27, -.6], [.35, .06, -1.6], [-.37, .02, 1.7], [.15, .325, .1], [.31, .33, -2.2]].forEach(([x, z, a], i) => { const k = lin(F[i]); A.pose(feuille(), placer(x, i % 3 ? BILLOT + .010 : .012 + (hypot(x, z) < .38 ? BILLOT : 0), z, a, .06, .95 + i % 3 * .15), (X, y, Z, ny, j) => j ? k : mel(k, pointe, .35), 1.1); });
  for (const [x, z, a] of [[-.26, .19, .4], [.23, .23, -.8]]) { A.pose(new THREE.SphereGeometry(.021, 10, 8), placer(x, BILLOT + .02, z, a, Math.PI / 2, 1).multiply(new THREE.Matrix4().makeScale(.8, 1.35, .8)), lin('#b9772c')); A.pose(new THREE.SphereGeometry(.021, 10, 5, 0, TAU, 0, 1.6), placer(x, BILLOT + .02, z, a, -Math.PI / 2, 1.02).multiply(new THREE.Matrix4().makeTranslation(0, .006, 0)), lin('#6d4524')); }
  return A.fini();
}
/** L'écusson cousu sur le sac : une tête de cerf brûlée dans le cuir. */
function ecusson() {
  const t = 256, c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d'); g.translate(t / 2, t / 2);
  const f = g.createRadialGradient(-30, -40, 10, 0, 0, 122); f.addColorStop(0, '#f0c98e'); f.addColorStop(1, '#c58a4b'); g.fillStyle = '#4a2410'; g.beginPath(); g.arc(0, 0, 125, 0, TAU); g.fill(); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 117, 0, TAU); g.fill();
  g.setLineDash([13, 9]); g.lineWidth = 6; g.strokeStyle = '#fff0cf'; g.beginPath(); g.arc(0, 0, 101, 0, TAU); g.stroke(); g.setLineDash([]); g.strokeStyle = g.fillStyle = '#42200e'; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-23, 0); g.quadraticCurveTo(0, -14, 23, 0); g.quadraticCurveTo(22, 32, 12, 58); g.quadraticCurveTo(0, 74, -12, 58); g.quadraticCurveTo(-22, 32, -23, 0); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 20, 4); g.quadraticCurveTo(s * 42, -8, s * 56, 6); g.quadraticCurveTo(s * 40, 20, s * 20, 14); g.fill(); const l = (w, ...q) => { g.lineWidth = w; g.beginPath(); g.moveTo(s * q[0], q[1]); g.quadraticCurveTo(s * q[2], q[3], s * q[4], q[5]); g.stroke(); }; l(10, 11, -6, 20, -34, 48, -42); l(9, 48, -42, 66, -52, 58, -80); l(7, 24, -28, 16, -44, 22, -62); l(7, 44, -41, 36, -58, 41, -78); l(7, 58, -50, 72, -46, 78, -58); }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; return T;
}

/* ---------- le sac ---------- */
function sac() {
  const P = [[0, 0, 0], [.13, 0, 0], [.195, .022, 0], [.234, .075, .008], [.238, .14, .012], [.216, .20, .028], [.183, .25, .06], [.158, .288, .10], [.150, .305, .105], [.158, .322, .10], [.186, .356, .085], [.212, .392, .07], [.206, .398, .07], [.178, .362, .08], [.142, .318, .09], [.128, .27, .05], [0, .24, 0]], ns = 56, p = [], c = [], ix = [], cuir = lin('#9a5226'), noir = lin('#2a130a'), clair = lin('#c07f45');
  const r = (j, a) => P[j][0] * (1 + P[j][2] * (sin(a * 11 + sin(a * 2)) * .8 + .5 * sin(a * 5 + 1.3)) + .02 * sin(a * 3 + 2)), pos = (j, a) => { const q = r(j, a); return new V3(sin(a) * q, P[j][1] + (P[j][1] > .33 ? .012 * sin(a * 4 + 1) : 0), cos(a) * q); };
  for (let j = 0; j < P.length; j++) for (let i = 0; i <= ns; i++) {
    const a = i / ns * TAU, v = pos(j, a), e = .02, d1 = pos(j, a + e).sub(pos(j, a - e)), d2 = pos(min(P.length - 1, j + 1), a).sub(pos(max(0, j - 1), a)), n = d1.cross(d2).normalize(); if (!(n.lengthSq() > .1)) n.set(0, 1, 0);
    const dedans = j > 12 ? borne((j - 12) / 3, 0, 1) : 0, pli = P[j][2] * 6 * (sin(a * 11 + sin(a * 2)) * .8), l = (.56 + .34 * max(0, n.y) + .26 * max(0, n.z) + .10 * n.x) * (.70 + .30 * min(1, P[j][1] / .1)) * (1 + .30 * borne(pli, -1, 1)) * (1 + .06 * sin(a * 23 + j * 1.7)), ourlet = j === 11 || j === 12 ? .7 : 0;
    p.push(v.x, v.y, v.z); for (let k = 0; k < 3; k++) { const t = cuir[k] * (1 - ourlet) + clair[k] * ourlet; c.push(Math.sqrt(min(1, max(.001, (t * (1 - dedans) + noir[k] * dedans) * l * 1.35 / 1.8)))); }
  }
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < ns; i++) { const a = j * (ns + 1) + i, b = a + 1, d = a + ns + 1; ix.push(a, b, d, b, d + 1, d); }
  // le cordon et ses deux bouts, avec une perle de bois
  const cor = lin('#e8c88e'), tube = (Q, ra, col) => { const T = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q.map(q => new V3(...q))), 40, ra, 6, false), q = T.attributes.position, n = T.attributes.normal, d = p.length / 3; for (let i = 0; i < q.count; i++) { p.push(q.getX(i), q.getY(i), q.getZ(i)); const l = .62 + .34 * max(0, n.getY(i)) + .24 * max(0, n.getZ(i)); for (let k = 0; k < 3; k++) c.push(Math.sqrt(min(1, col[k] * l * 1.3 / 1.8))); } for (const i of T.index.array) ix.push(d + i); T.dispose(); };
  tube(Array.from({ length: 25 }, (_, i) => { const a = .25 + i / 24 * TAU; return [sin(a) * (r(8, a) + .007), .305 + .006 * sin(a * 2), cos(a) * (r(8, a) + .007)]; }), .0085, cor);
  for (const s of [1, -1]) { const a = .25 + s * .10; tube([[sin(a) * .158, .303, cos(a) * .158], [sin(a + s * .08) * .205, .27, cos(a) * .20], [sin(a + s * .14) * .245, .20, cos(a) * .238], [sin(a + s * .16) * .25, .135, cos(a) * .246]], .0065, cor); const g = new THREE.SphereGeometry(.018, 10, 8), q = g.attributes.position, d = p.length / 3, pe = lin('#7a3b1a'); for (let i = 0; i < q.count; i++) { p.push(q.getX(i) + sin(a + s * .16) * .25, q.getY(i) + .122, q.getZ(i) + cos(a) * .248); const l = .7 + .5 * max(0, q.getY(i) / .018); for (let k = 0; k < 3; k++) c.push(Math.sqrt(min(1, pe[k] * l * 1.4 / 1.8))); } for (const i of g.index.array) ix.push(d + i); g.dispose(); }
  // coutures sellier, en points clairs, de part et d'autre de l'écusson et sous le col
  const fil = lin('#f6dfae'), point = (j0, a, e) => { const j = Math.floor(j0), u = j0 - j, v = pos(j, a).lerp(pos(min(P.length - 1, j + 1), a), u), g = new THREE.SphereGeometry(.0075, 6, 5); g.scale(e ? 1.9 : .8, e ? .7 : 1.8, .8); g.rotateY(a); const q = g.attributes.position, d = p.length / 3; for (let i = 0; i < q.count; i++) { p.push(q.getX(i) + v.x * 1.006, q.getY(i) + v.y, q.getZ(i) + v.z * 1.006); for (let k = 0; k < 3; k++) c.push(Math.sqrt(min(1, fil[k] * .62))); } for (const i of g.index.array) ix.push(d + i); g.dispose(); };
  for (const a of [-1.55, .72, 2.9]) for (let i = 0; i < 9; i++) point(1.8 + i * .55, a, 0); for (let i = 0; i < 34; i++) point(6.35, i / 34 * TAU, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('lum', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeBoundingSphere();
  // l'écusson épouse la panse, tourné vers nous
  const n = 14, ep = [], eu = [], ei = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, k = u * Math.sqrt(1 - v * v / 2), w = v * Math.sqrt(1 - u * u / 2), a = -.40 + k * .39, y = .165 + w * .088; let q = 1; while (q < 7 && P[q][1] < y) q++; const f = (y - P[q - 1][1]) / (P[q][1] - P[q - 1][1]), e = pos(q - 1, a).lerp(pos(q, a), f), r0 = hypot(e.x, e.z) + .010; ep.push(sin(a) * r0, y, cos(a) * r0); eu.push(.5 + k * .5, .5 + w * .5); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ei.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const E = new THREE.BufferGeometry(); E.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); E.setAttribute('uv', new THREE.Float32BufferAttribute(eu, 2)); E.setIndex(ei); g.userData.ecusson = E; return g;
}

/* ---------- les rondelles en volume, toutes dessinées d'un seul coup ---------- */
function jeton() {
  const n = 22, p = [], u = [], b = [], ix = [], R = i => 1 + .035 * sin(i / n * TAU * 3 + 1) + .02 * sin(i / n * TAU * 7), pt = (x, y, z, U, V, e) => { p.push(x, y, z); u.push(U, V); b.push(e); return p.length / 3 - 1; };
  for (const s of [1, -1]) { const c = pt(0, 0, s * .15, .5, .5, 0), d = p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = R(i) * .93; pt(cos(a) * q, sin(a) * q, s * .15, .5 + s * cos(a) * .49, .5 + sin(a) * .49, 0); } for (let i = 0; i < n; i++) s > 0 ? ix.push(c, d + i, d + i + 1) : ix.push(c, d + i + 1, d + i); }
  const E = [[.93, .15, .55], [1, .11, 1], [1.01, -.11, .8], [.93, -.15, .5]]; E.forEach(([q, z, l], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU; pt(cos(a) * q * R(i), sin(a) * q * R(i), z, .5, .5, l * (.75 + .25 * sin(i * 2.4) + .25 * sin(a))); } }); const d = 2 * (n + 2); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = d + j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('ecorce', new THREE.Float32BufferAttribute(b, 1)); g.setIndex(ix); return g;
}

export class Tirage {
  /** L : le local */
  constructor(L) { this.L = L; this.num = new Map(); this.J = []; this.en = false; this.cle = ''; this.liste = []; this.vu = false; this.nuit = 0; this.file = []; this.actifs = []; }
  _monter() {
    if (this.g) return; const L = this.L, g = this.g = new THREE.Group(); g.position.set(CENTRE.x, SOL, CENTRE.z + .02); g.visible = false; L.s.add(g); const peau = matiere({ side: THREE.DoubleSide }); g.add(new THREE.Mesh(autel(), peau));
    const gs = sac(); this.sac = new THREE.Group(); this.sac.position.y = BILLOT; this.sac.scale.setScalar(TAILLE); this.sac.add(new THREE.Mesh(gs, peau), new THREE.Mesh(gs.userData.ecusson, new THREE.MeshBasicMaterial({ map: ecusson() }))); g.add(this.sac);
    // les jetons qui dépassent du sac
    { const A = new Atelier(), e = lin('#4a2a14'), b = lin('#f0cd94'), d = lin('#b87d42'); A.pose(new THREE.CylinderGeometry(.052, .052, .016, 18), null, (x, y, z, ny) => ny > .5 || ny < -.5 ? hypot(x, z) > .045 ? d : b : e); this.tas = new THREE.InstancedMesh(A.fini(), peau, 12); this.tas.frustumCulled = false; g.add(this.tas); }
    // flammes et lumière du sac
    const lueur = (m, e, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.d.tLueur, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: o })); q.position.set(...m); q.scale.setScalar(e); q.renderOrder = 4; g.add(q); return q; }; this.fl = BOUGIES.map(([x, z]) => { const y = x < 0 ? .185 : .15, m = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 8).scale(1, 2.1, 1), new THREE.MeshBasicMaterial({ color: '#ffe9a0' })); m.position.set(x, y, z); g.add(m); return [m, lueur([x, y + .02, z], .24, .6)]; }); this.halo = lueur([0, .38, 0], 2.2, 0); this.halo.material.depthTest = false;
    // étincelles et feuilles de chêne du final
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ETIN * 3), 3)); this.et = new THREE.Points(pg, new THREE.PointsMaterial({ map: L.d.tLueur, color: '#ffe2a0', size: .16, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); this.et.frustumCulled = false; this.et.visible = false; this.et.renderOrder = 5; this.E = []; L.s.add(this.et);
    this.fe = new THREE.InstancedMesh(feuille(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 70); this.fe.frustumCulled = false; this.fe.count = 0; const K = ['#e07a26', '#f0b030', '#9aa83a', '#c84f1e', '#ffd166'].map(k => new THREE.Color(k)); for (let i = 0; i < 70; i++) this.fe.setColorAt(i, K[i % 5]); L.s.add(this.fe); this.F = [];
    this.geo = jeton(); this.geo.setAttribute('num', new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 2), 2)); this.mat = new THREE.MeshBasicMaterial({ color: '#fff' }); this.ech = { value: 1 };
    this.mat.onBeforeCompile = s => { s.uniforms.ech = this.ech; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 num; attribute float ecorce; uniform float ech; varying float vE;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvE = ecorce; vMapUv = (uv + num) * ech;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vE > .01) diffuseColor.rgb = vec3(.17,.075,.032) * vE;'); };
    this.mat.map = this._planche(1); const m = this.m = new THREE.InstancedMesh(this.geo, this.mat, MAXI); m.count = 0; m.frustumCulled = false; this.L.s.add(m);
  }
  /** Les numéros de 1 à n, dessinés sur le téléphone : rien à télécharger. */
  _planche(n) { const k = this.k = Math.ceil(Math.sqrt(n)), t = Math.floor(min(192, 1024 / k)), c = document.createElement('canvas'); c.width = c.height = k * t; const g = c.getContext('2d'); for (let i = 0; i < n; i++) rondelle(g, i % k * t, Math.floor(i / k) * t, t, i + 1); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; this.ech.value = 1 / k; this.n = n; return T; }
  /** o : {dispo, cle, liste: [{id, nom, n}]} ; anime : jouer la scène, sinon les numéros sont montrés tout de suite. */
  regler(o, anime) {
    const L = this.L, vu = !!(o && (o.dispo || o.liste)); if (vu) this._monter(); if (vu !== this.vu) { this.vu = vu; this.g.visible = vu; for (const z of L.zones) if (z.id === 'tirage' || z.id === 'registre') { z.cache = z.id === 'tirage' ? !vu : vu; z.b.hidden = z.cache; z.h.visible = !z.cache; z.w = 0; } }
    const cle = o?.liste ? String(o.cle) : ''; if (cle === this.cle) return; if (this.en) this._finir(true); this.cle = cle; this.liste = (o?.liste || []).filter(x => x.n > 0 && x.n <= MAXI); this.num.clear(); this.J = []; if (this.m) this.m.count = 0;
    if (cle) { const n = max(1, ...this.liste.map(x => x.n)); if (n !== this.n) { this.mat.map.dispose(); this.mat.map = this._planche(n); } if (anime && L.o.animer) this._lancer(); else for (const x of this.liste) this.num.set(String(x.id), x.n); }
    for (const h of L.h.values()) if (h.d) L._texte(h); L.vif = performance.now() + 1500;
  }
  /** Rejoue la scène avec les mêmes numéros. */
  revoir() { if (!this.cle || this.en || !this.L.o.animer) return false; this.num.clear(); this.J = []; for (const h of this.L.h.values()) if (h.d) this.L._texte(h); this._lancer(); return true; }

  /* ---------- la scène ---------- */
  _lancer() {
    const L = this.L; L.choisir(null); this.en = true; this.t = 0; this.phase = 'rassemble'; this.file = this.liste.slice().sort((a, b) => meler(a.id + this.cle) - meler(b.id + this.cle)); this.actifs = []; this.att = 0; this.marche = this.file.length <= 16; this.pas = this.marche ? this.file.length > 7 ? 1.25 : .35 : max(.62, 24 / this.file.length); this.bout = false;
    for (const c of L.conv) for (const h of [c.a, c.b]) if (h.p) h.p.attention = null; L.conv = []; L.jeu = null; for (const h of L.h.values()) { if (h.sort) continue; if (h.occ || h.chemin.length) h.place = h.place && [h.x, h.z]; h.occ = null; h.fin = 0; h.retard = null; h.suite = null; h.cafe = null; if (h.p) { h.p.prendreTasse(false); h.p.prendreCartes(false); h.p.geste = null; h.p.attention = null; } }
    L.ti = true; L._places(false); L.libre = 0;
    const d = this.d = document.createElement('div'); d.className = 'lc-ti'; d.setAttribute('aria-live', 'polite'); this.v?.remove(); const v = this.v = document.createElement('div'); v.className = 'lc-nuit'; v.style.opacity = 0; this.vx = null; L.couche.prepend(v); const q = this.q = document.createElement('button'); q.type = 'button'; q.className = 'lc-tp'; q.textContent = 'Passer'; q.onclick = e => { e.stopPropagation(); this.passer(); }; L.couche.append(d, q); L.el.classList.add('lc-en');
    this._bandeau(null, 'Tout le monde autour du sac');
  }
  /** L'image pendant la scène : on se rapproche du sac, un peu plus de place si on est nombreux. */
  vise() { const L = this.L, p = L.pose0, n = L.nb || 1, z = L.w < 560 ? (n <= 6 ? 1.6 : n <= 9 ? 1.25 : n <= 16 ? 1.12 : 1.04) : (n <= 6 ? 1.8 : n <= 16 ? 1.45 : 1.15), k = z > 1.1 ? .8 : .35; if (this.phase === 'melange') return { az: p.az, inc: p.inc * .72, zoom: 3.3, x: CENTRE.x, y: .95, z: CENTRE.z }; return { az: p.az, inc: p.inc * .86, zoom: z, x: p.x + (CENTRE.x - p.x) * k, y: p.y, z: p.z + (CENTRE.z + .1 - p.z) * k - (L.w < 560 ? .45 : .25) }; }
  _bandeau(x, texte) { const d = this.d; if (!d) return; d.replaceChildren(); const moi = x && this.L.o.moi != null && String(this.L.o.moi) === String(x.id); if (x) d.append(imageRondelle(x.n, 200)); const s = document.createElement('span'); s.textContent = x ? x.nom : texte; if (x) { const k = document.createElement('small'); k.textContent = moi ? 'Ton numéro' : `${this.num.size} sur ${this.liste.length}`; s.prepend(k); } d.append(s); d.classList.toggle('num', !!x); d.classList.toggle('moi', !!moi); d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; }
  _montre(x, h) {
    this.num.set(String(x.id), x.n); this.J.push({ x, h, t: 0, tr: meler(x.id) % 100 / 100 }); this.L.son.jouer('jeton'); this.sec = .32; this._gerbe(this.L.niveau > 1 ? 9 : 16, .8); if (h?.p) { this.L._texte(h); } this._bandeau(x); this.L.o.onPioche?.(x.id, x.n);
  }
  /** Fait vivre la scène ; appelée à chaque image à la place de la vie ordinaire. */
  vivre(dt) {
    const L = this.L; this.t += dt; if (!this.en) return; const G = [...L.h.values()].filter(h => h.p && !h.sort && !h.frais);
    if (this.phase === 'rassemble') { if (this.t > .8 && (this.t > 5 || G.every(h => !h.chemin.length))) { this.phase = 'melange'; this.t = 0; this._bandeau(null, 'On mélange les numéros'); L.son.jouer('sac'); } return; }
    if (this.phase === 'melange') { this.sec = .5; if (this.t > 2.5) { this.phase = 'pioche'; this.t = 0; this.att = 0; } return; }
    if (this.phase === 'pioche') {
      this.att -= dt;
      for (const a of this.actifs.slice()) { a.t += dt; const h = a.h; if (!L.h.has(h.id) || h.sort) { if (!a.fait) this._montre(a.x, null); this.actifs.splice(this.actifs.indexOf(a), 1); continue; } if (!a.la) { if (!h.chemin.length || a.t > 4) { h.chemin = []; a.la = true; a.t = 0; h.p.jouer('sert', .9); } } else if (!a.fait) { if (a.t > .55) { a.fait = true; a.t = 0; this._montre(a.x, h); h.p.jouer('saut', 1.0); } } else if (a.t > .95) { h.occ = null; if (h.place) h.chemin = L._route(h, [h.place]); this.actifs.splice(this.actifs.indexOf(a), 1); } }
      if (this.att <= 0 && this.file.length && this.actifs.filter(a => !a.fait).length < (this.liste.length > 7 ? 2 : 1) && this.actifs.length < 3) {
        const x = this.file.shift(), h = L.h.get(String(x.id)), la = h && h.p && !h.sort && !h.frais;
        if (this.marche && la) { const S = [[-1.0, -.10, .95], [1.0, -.10, -.95], [-.42, -.98, .25], [.42, -.98, -.25]].filter(s => !this.actifs.some(a => a.s === s || hypot(a.h.occ?.[1] - CENTRE.x - s[0], a.h.occ?.[2] - CENTRE.z - s[1]) < .6)).sort((a, b) => hypot(CENTRE.x + a[0] - h.x, CENTRE.z + a[1] - h.z) - hypot(CENTRE.x + b[0] - h.x, CENTRE.z + b[1] - h.z)), s = S[0]; h.occ = ['', CENTRE.x + s[0], CENTRE.z + s[1], s[2] - .2, { sur: this }]; h.fin = 1e9; h.chemin = L._route(h, [[h.occ[1], h.occ[2]]]); this.actifs.push({ x, h, s, t: 0 }); this.att = this.pas; }
        else { this._montre(x, la ? h : null); if (la) h.p.jouer('saut', 1); this.att = this.marche ? 1.1 : this.pas; }
      }
      for (const h of G) { if (h.occ?.[4]?.sur === this || h.chemin.length) continue; let e = Math.atan2(CENTRE.x - h.x, CENTRE.z - h.z) - h.cap; e = Math.atan2(sin(e), cos(e)); h.p.attention = borne(e, -.7, .7); }
      if (!this.file.length && !this.actifs.length && this.att < -.6) { this.phase = 'fin'; this.t = 0; this._bandeau(null, 'Bon appétit à tous !'); L.son.jouer('bravo'); this._feuilles(); for (const h of G) { h.p.attention = null; h.p.jouer(Math.random() < .5 ? 'bravo' : 'saut', 1.9); } }
      return;
    }
    if (this.phase === 'fin' && this.t > 2.6) this._finir();
  }
  passer() { if (this.en) this._finir(); }
  _finir(muet) {
    const L = this.L; this.en = false; for (const x of this.liste) { const deja = this.num.has(String(x.id)); this.num.set(String(x.id), x.n); const h = L.h.get(String(x.id)); if (!deja && h?.p && !h.sort) this.J.push({ x, h, t: 2, tr: 0 }); }
    this.actifs = []; this.file = []; this.reste = L.nb > 16 ? 5 : 14; this.d?.remove(); this.q?.remove(); this.E = []; if (this.et) this.et.visible = false; this.d = this.q = null; L.el.classList.remove('lc-en'); L.ti = false; for (const h of L.h.values()) { if (h.occ?.[4]?.sur === this) h.occ = null; if (h.p) h.p.attention = null; if (h.d) L._texte(h); }
    if (!L.mort) { L._places(false); for (const h of L.h.values()) if (!h.occ && h.place && !h.sort && !h.frais && !h.chemin.length && hypot(h.x - h.place[0], h.z - h.place[1]) > .06) h.chemin = L._route(h, [h.place]); if (!L.sel) L.vise = { ...L.pose0 }; if (!muet) L.o.onTirageFin?.(); }
  }
  /** Place le sac et les rondelles. */
  animer(dt) {
    if (!this.g || !this.vu) return; this.sec = max(0, (this.sec || 0) - dt); const s = min(1, this.sec * 3), t = this.L.t; this.sac.rotation.set(sin(t * 31) * .07 * s, sin(t * 23) * .10 * s, sin(t * 27 + 1) * .08 * s); this.sac.scale.set(1 + .03 * s * sin(t * 40), 1 - .04 * s * sin(t * 40), 1 + .03 * s * sin(t * 40)).multiplyScalar(TAILLE); this._decor(dt, s);
    if (!this.J.length) return; if (!this.en && this.reste > 0) this.reste -= dt; const fond = this.en ? 1 : borne(this.reste / .5, 0, 1), cam = this.L.cam, M = this._M || (this._M = new THREE.Object3D()), A = this.geo.attributes.num; let i = 0; const nb = this.L.nb || 1, taille = (nb > 26 ? .15 : nb > 16 ? .165 : .18) * (this.L.w < 560 ? 1.15 : 1);
    for (const j of this.J) { j.t += dt; if (j.h && (j.h.sort || !j.h.p)) j.h = null; if (!j.h && j.t > 1.6 || i >= MAXI) continue;
      const m = doux(j.t / .42), v = doux((j.t - .40) / .55), h = j.h, x0 = CENTRE.x, z0 = CENTRE.z, y0 = BORD - .1 + .85 * m, x1 = h ? h.x : x0, z1 = h ? h.z : z0, y1 = h ? h.p.hauteur - (h.p.baisse || 0) + h.p.groupe.position.y + .17 + taille : BORD + 1.2; M.position.set(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v + sin(v * Math.PI) * .25 + (v >= 1 ? sin(t * 2.4 + j.tr * 6) * .018 : 0), z0 + (z1 - z0) * v); M.quaternion.copy(cam.quaternion); M.rotateY((1 - doux(j.t / 1.0)) * TAU * 2 + (v >= 1 ? sin(t * 1.5 + j.tr * 6) * .16 : 0)); const pop = 1 + .30 * Math.exp(-(((j.t - 1.05) / .13) ** 2)); M.scale.setScalar(max(.001, taille * (.35 + .65 * m) * pop * fond)); M.updateMatrix(); this.m.setMatrixAt(i, M.matrix); const n = j.x.n - 1, L = Math.floor(n / this.k); A.setXY(i, n % this.k, this.k - 1 - L); i++; }
    this.m.count = i; this.m.instanceMatrix.needsUpdate = true; A.needsUpdate = true; if (!this.en && !fond) { this.J = []; this.m.count = 0; }
  }
  /** Jetons du sac, flammes, pénombre, étincelles et feuilles. */
  _decor(dt, s) {
    const L = this.L, t = L.t, M = this._N || (this._N = new THREE.Object3D()), reste = this.en ? this.phase === 'fin' ? 0 : this.file.length + this.actifs.filter(a => !a.fait).length : this.cle ? 0 : 12, n = min(12, reste);
    if (n !== this.nt || s > 0 || this.sauta) { this.nt = n; this.sauta = s > 0; for (let i = 0; i < n; i++) { const a = i * 2.4 + .5, r = i < 7 ? .085 : .035, o = s * Math.abs(sin(t * 9 + i * 1.9)) * (this.phase === 'melange' ? .20 : .05); M.position.set(sin(a) * r, BILLOT + (i < 7 ? .30 : .345) * TAILLE + o, cos(a) * r); M.rotation.set(.55 * cos(a) + o * 9, a, .75 * sin(a * 1.7) + o * 5); M.scale.setScalar(1); M.updateMatrix(); this.tas.setMatrixAt(i, M.matrix); } this.tas.count = n; this.tas.instanceMatrix.needsUpdate = true; }
    this.fl.forEach(([f, h], i) => { const k = 1 + .10 * sin(t * 11 + i * 2) + .07 * sin(t * 17.3 + i); f.scale.set(1, k, 1); h.scale.setScalar(.24 * k); });
    this.nuit += ((this.en && this.phase !== 'fin' ? 1 : 0) - this.nuit) * min(1, dt * 2.4); if (this.nuit < .004 && !this.en) this.nuit = 0; this.halo.material.opacity = this.nuit * (.13 + .02 * sin(t * 5)) + min(.16, s * .16) * this.nuit; this.halo.visible = this.nuit > 0;
    if (this.v) { const v = this._v || (this._v = new V3()); v.set(CENTRE.x, SOL + .3, CENTRE.z).project(L.cam); const x = Math.round(v.x * .5 * L.w), y = Math.round(-v.y * .5 * L.el.clientHeight); this.v.style.opacity = this.nuit.toFixed(2); if (x !== this.vx || y !== this.vy) { this.vx = x; this.vy = y; this.v.style.transform = `translate(${x}px,${y}px)`; } if (!this.nuit) { this.v.remove(); this.v = null; } }
    if (this.E.length) { const A = this.et.geometry.attributes.position; this.E = this.E.filter(e => (e.t += dt) < e.d); this.E.forEach((e, i) => { e.vy -= 2.1 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; A.setXYZ(i, e.x, e.y, e.z); }); A.needsUpdate = true; this.et.geometry.setDrawRange(0, this.E.length); this.et.material.size = .13 + .05 * sin(t * 30); this.et.visible = this.E.length > 0; }
    if (this.F.length) { this.F = this.F.filter(f => (f.t += dt) < 5.5); this.F.forEach((f, i) => { const y = max(.03, f.y - max(0, f.t - f.r) * f.v), sol = y <= .03, a = sol ? 0 : 1; if (!sol) f.p = f.t; M.position.set(f.x + .22 * sin(f.p * 2.2 + f.r * 9), y, f.z + .16 * cos(f.p * 1.8 + f.r * 5)); M.rotation.set(a * sin(f.p * 3 + f.r) * .9, f.r * 7 + f.p * 1.2, a * cos(f.p * 2.6 + f.r) * .8); M.scale.setScalar(f.t < f.r ? .001 : 1.25 * min(1, (5.5 - f.t) * 1.6)); M.updateMatrix(); this.fe.setMatrixAt(i, M.matrix); }); this.fe.count = this.F.length; this.fe.instanceMatrix.needsUpdate = true; }
  }
  _gerbe(n, f) { for (let i = 0; i < n && this.E.length < ETIN; i++) { const a = Math.random() * TAU, r = .25 + Math.random() * .55; this.E.push({ x: CENTRE.x, y: BORD - .06, z: CENTRE.z, vx: sin(a) * r * f, vy: 1.1 + Math.random() * .9 * f, vz: cos(a) * r * f, t: 0, d: .7 + Math.random() * .6 }); } }
  _feuilles() { this.F = Array.from({ length: this.L.niveau > 1 ? 40 : 70 }, () => ({ x: CENTRE.x + (Math.random() - .5) * 6.5, y: 2.9 + Math.random() * .6, z: CENTRE.z + (Math.random() - .5) * 4.6, v: .8 + Math.random() * .5, r: Math.random() * 1.1, t: 0, p: 0 })); }
  get bouge() { return this.en || this.J.length > 0 && this.reste > 0 || this.F?.length > 0 || this.nuit > 0; }
  liberer() { this.en = false; this.mat?.map?.dispose(); for (const x of [this.m, this.tas, this.fe]) x?.dispose(); this.v?.remove(); this.v = null; }
}
