// Le local de chasse : murs, plancher, meubles et objets. Tout est fusionné en quelques maillages pour rester fluide.
import * as THREE from './vendor/three.module.min.js';

export const SALLE = { L: 9.4, P: 8.2, H: 2.79 };           // largeur, profondeur, hauteur (m)
export const PORTE = { x: .62, l: 1.12, h: 2.02 };
export const CENTRE = { x: -.1, z: .55 };
const X = SALLE.L / 2, Z = SALLE.P / 2, H = SALLE.H, NOIR = [.09, .055, .035];
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
let graine = 7; const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// Lumière calculée une fois pour toutes
const LAMPES = [[-2.05, 2.1, -3.7, 1, .66, .28, .75, 1.7], [3.95, 1.35, -1.55, 1, .75, .42, .7, 1.25], [4.0, .7, 3.0, 1, .5, .2, .8, 1.5], [-.1, 3.4, .8, 1, .87, .68, .34, 4.2]];
function lumiere(x, y, z, nx, ny, nz, ao) {
  let l = .90 + .16 * Math.max(0, nx * -.35 + ny * .72 + nz * .6) - .10 * Math.max(0, -ny), r = l, g = l * .985, b = l * .965;
  for (const [a, h, c, R, G, B, i, p] of LAMPES) { const dx = a - x, dy = h - y, dz = c - z, d = Math.hypot(dx, dy, dz) || 1, k = i * Math.max(0, .35 + .65 * (nx * dx + ny * dy + nz * dz) / d) / (1 + (d / p) ** 2 * 1.6); r += k * R; g += k * G; b += k * B; }
  return [r * ao, g * ao, b * ao];
}

class Lot {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  ajouter(g, m, coul, { eclaire = true, uv = null, ao = null } = {}) {
    g = g.index ? g : g; const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, base = this.p.length / 3, v = new THREE.Vector3(), q = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(m); q.fromBufferAttribute(N, k).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(q.x, q.y, q.z); const w = uv ? uv(v, q, U.getX(k), U.getY(k)) : [U ? U.getX(k) : 0, U ? U.getY(k) : 0]; this.u.push(w[0], w[1]);
      const e = eclaire ? lumiere(v.x, v.y, v.z, q.x, q.y, q.z, ao ? ao(v, q) : 1) : [1, 1, 1]; this.c.push(coul[0] * e[0], coul[1] * e[1], coul[2] * e[2]);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
  }
  maillage(mat) { const g = new THREE.BufferGeometry(); const f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('uv', this.u, 2); f('color', this.c, 3); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m; }
}
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

export async function construireLocal(base) {
  const scene = new THREE.Group(), img = u => new Promise((ok, ko) => new THREE.TextureLoader().load(base + u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, ko));
  const [tMur, tObj, jObj] = await Promise.all([img('decor/mur.webp'), img('decor/objets.webp'), fetch(base + 'decor/objets.json').then(r => r.json())]);
  tMur.wrapS = tMur.wrapT = THREE.RepeatWrapping;
  const lots = { mur: new Lot(), sol: new Lot(), bois: new Lot(), uni: new Lot(), trait: new Lot(), objets: new Lot(), ombre: new Lot(), terre: new Lot() };
  const uvBois = k => (v, n) => Math.abs(n.y) > .6 ? [v.x * k, v.z * k * 2.2] : Math.abs(n.x) > .6 ? [v.z * k, v.y * k * 2.2] : [v.x * k, v.y * k * 2.2];
  const E = .013;
  // boîte avec son trait d'encre
  const boite = (w, h, d, m, c, o = {}) => { lots[o.lot || 'bois'].ajouter(new THREE.BoxGeometry(w, h, d), m, C(c), { uv: uvBois(.8), ...o }); if (o.trait !== 0) { const e = o.e || E; lots.trait.ajouter(new THREE.BoxGeometry(w + 2 * e, h + 2 * e, d + 2 * e), m, NOIR, { eclaire: false }); } };
  const tour = (pts, seg, m, c, o = {}) => { const v = pts.map(p => new THREE.Vector2(p[0], p[1])); lots[o.lot || 'bois'].ajouter(new THREE.LatheGeometry(v, seg), m, C(c), { uv: o.uv || ((a, n, x, y) => [y * 1.2, x * 3]), ...o }); if (o.trait !== 0) lots.trait.ajouter(new THREE.LatheGeometry(pts.map(([r, y], i) => new THREE.Vector2(r < .001 ? 0 : r + E, y + (i === 0 ? -E : i === pts.length - 1 ? E : 0))), seg), m, NOIR, { eclaire: false }); };
  const cyl = (r1, r2, h, seg, m, c, o = {}) => tour([[0, -h / 2], [r2, -h / 2], [r2, -h / 2], [r1, h / 2], [r1, h / 2], [0, h / 2]], seg, m, c, o);
  const ombre = (x, z, w, d, a = .42, ry = 0) => { const g = new THREE.PlaneGeometry(w, d); lots.ombre.ajouter(g, M(x, .012, z, -Math.PI / 2, 0, ry), [a, a, a], { eclaire: false }); };

  /* ---------- plancher ---------- */
  const tSol = toile(1024, 1024, (c, w, h) => {
    const n = 6, l = w / n; c.fillStyle = '#a5744a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const t = [0, 9, -7, 5, -10, 3][i]; c.fillStyle = `rgb(${168 + t},${117 + t},${76 + t * .8})`; c.fillRect(i * l, 0, l, h);
      for (let k = 0; k < 26; k++) { const x = i * l + 6 + rnd() * (l - 12), a = rnd() * h, L = 120 + rnd() * 500, q = rnd() * 9 - 4; c.strokeStyle = rnd() < .5 ? `rgba(88,50,26,${.10 + rnd() * .16})` : `rgba(226,170,116,${.08 + rnd() * .14})`; c.lineWidth = 1 + rnd() * 3.4; for (const s of [-h, 0, h]) { c.beginPath(); c.moveTo(x, a + s); c.bezierCurveTo(x + q, a + L * .3 + s, x - q, a + L * .6 + s, x + q * .5, a + L + s); c.stroke(); } }
      for (let k = 0; k < 2; k++) { const x = i * l + 34 + rnd() * (l - 68), y = 60 + rnd() * (h - 120); c.strokeStyle = 'rgba(74,40,20,.42)'; c.lineWidth = 2; for (let r = 3; r < 13; r += 4) { c.beginPath(); c.ellipse(x, y, r * .6, r, 0, 0, 7); c.stroke(); } }
      const g = c.createLinearGradient(i * l, 0, i * l + l, 0); g.addColorStop(0, 'rgba(60,30,14,.28)'); g.addColorStop(.09, 'rgba(255,215,160,.12)'); g.addColorStop(.9, 'rgba(60,30,14,0)'); g.addColorStop(1, 'rgba(60,30,14,.24)'); c.fillStyle = g; c.fillRect(i * l, 0, l, h);
      const y = [180, 640, 380, 880, 90, 520][i]; c.fillStyle = 'rgba(40,20,10,.85)'; c.fillRect(i * l, y, l, 5); for (const d of [-16, 20]) for (const e of [16, l - 16]) { c.beginPath(); c.arc(i * l + e, y + d, 3.4, 0, 7); c.fill(); }
      c.fillRect(i * l - 2.5, 0, 5, h);
    }
  }); tSol.wrapS = tSol.wrapT = THREE.RepeatWrapping;
  const solG = new THREE.PlaneGeometry(SALLE.L, SALLE.P, 40, 36);
  lots.sol.ajouter(solG, M(0, 0, 0, -Math.PI / 2), [1, 1, 1], { uv: v => [v.x / 1.56, v.z / 3.2], ao: v => 1 - .30 * Math.exp(-(v.z + Z) / .35) - .28 * Math.exp(-(X - v.x) / .35) });
  boite(SALLE.L + .16, .2, .1, M(0, -.09, Z + .03), '#7c4c2c'); boite(.1, .2, SALLE.P + .1, M(-X - .03, -.09, 0), '#7c4c2c');

  /* ---------- murs en rondins ---------- */
  const aoMur = v => 1 - .30 * Math.exp(-v.y / .22) - .22 * Math.exp(-Math.max(0, X - v.x + Math.max(0, v.z + Z) * (v.x > X - .02 ? 1 : 0)) / .3);
  const pan = (x0, x1, y0, y1) => { const w = x1 - x0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / .25)), Math.max(1, Math.round(h / .25))); lots.mur.ajouter(g, M((x0 + x1) / 2, (y0 + y1) / 2, -Z), [1, 1, 1], { uv: v => [v.x / 2.4, v.y / .837], ao: aoMur }); };
  const p0 = PORTE.x - PORTE.l / 2, p1 = PORTE.x + PORTE.l / 2; pan(-X, p0, 0, H); pan(p1, X, 0, H); pan(p0, p1, PORTE.h, H);
  const fz0 = -1.35, fz1 = -.05, fy0 = 1.12, fy1 = 2.02;                                                // fenêtre du mur de droite
  const panD = (z0, z1, y0, y1) => { const w = z1 - z0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / .25)), Math.max(1, Math.round(h / .25))); lots.mur.ajouter(g, M(X, (y0 + y1) / 2, (z0 + z1) / 2, 0, -Math.PI / 2), [.93, .93, .93], { uv: v => [v.z / 2.4 + .37, v.y / .837], ao: v => 1 - .30 * Math.exp(-v.y / .22) - .26 * Math.exp(-(v.z + Z) / .3) }); };
  panD(-Z, fz0, 0, H); panD(fz1, Z, 0, H); panD(fz0, fz1, 0, fy0); panD(fz0, fz1, fy1, H);
  for (let i = 0; i < 10; i++) { const y = .14 + i * .279; cyl(.135, .135, .16, 14, M(X + .06, y, Z + .06, Math.PI / 2, 0, 0), i % 2 ? '#a8784c' : '#b5855a', { uv: v => [v.x, v.y] }); cyl(.135, .135, .16, 14, M(-X - .04, y, -Z - .02, 0, 0, Math.PI / 2), i % 2 ? '#a8784c' : '#b5855a', { uv: v => [v.z, v.y] }); cyl(.11, .13, .1, 12, M(X - .02, y, -Z + .03, 0, 0, 0), '#8a5c38', { trait: 0 }); }
  boite(SALLE.L + .5, .16, .3, M(.05, H + .07, -Z - .02), '#6d4327'); boite(.3, .16, SALLE.P + .4, M(X + .02, H + .07, .1), '#6d4327');
  // porte
  const bz = -Z + .05; boite(.13, PORTE.h + .1, .2, M(p0 - .03, PORTE.h / 2, bz), '#8f6038'); boite(.13, PORTE.h + .1, .2, M(p1 + .03, PORTE.h / 2, bz), '#8f6038'); boite(PORTE.l + .3, .14, .22, M(PORTE.x, PORTE.h + .08, bz), '#9a6a40');
  boite(.07, PORTE.h - .05, 1.0, M(p0 - .02, PORTE.h / 2, -Z - .55, 0, .12), '#7a4d2c');
  const tDehors = toile(128, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#33507c'); g.addColorStop(.5, '#8fa6bd'); g.addColorStop(.68, '#f0b985'); g.addColorStop(.7, '#4f6b45'); g.addColorStop(1, '#6f7f56'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#27432f'; for (let i = 0; i < 7; i++) { const x = i * 21 + 4, t = 40 + (i * 37) % 34; c.beginPath(); c.moveTo(x - 15, 184); c.lineTo(x, 184 - t); c.lineTo(x + 15, 184); c.fill(); } });
  const dehors = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.5), new THREE.MeshBasicMaterial({ map: tDehors })); dehors.position.set(PORTE.x + .5, .5, -Z - 2.3); scene.add(dehors);
  // fenêtre
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(fz1 - fz0, fy1 - fy0), new THREE.MeshBasicMaterial({ color: '#e9f1f4' })); vitre.rotation.y = -Math.PI / 2; vitre.position.set(X + .07, (fy0 + fy1) / 2, (fz0 + fz1) / 2); scene.add(vitre);
  const fzc = (fz0 + fz1) / 2, fyc = (fy0 + fy1) / 2; for (const [w, h, y, z] of [[.12, fy1 - fy0 + .2, fyc, fz0 - .04], [.12, fy1 - fy0 + .2, fyc, fz1 + .04], [.045, fy1 - fy0, fyc, fzc]]) boite(.13, h, w, M(X - .01, y, z), '#a87849'); for (const [h, y] of [[.12, fy1 + .05], [.13, fy0 - .05], [.045, fyc]]) boite(.13, h, fz1 - fz0 + (h > .1 ? .3 : 0), M(X - .012, y, fzc), '#a87849');

  /* ---------- objets découpés dans l'image du local ---------- */
  const objet = (nom, m, o = {}) => {
    const d = jObj.o[nom], [x, y, w, h] = d.r, k = o.k || 1, W = d.t[0] * k, Ht = d.t[1] * k, G = 16, g = new THREE.PlaneGeometry(W, Ht, G, G), p = g.attributes.position, z = (o.relief || 0);
    if (z) for (let i = 0; i < p.count; i++) p.setZ(i, d.d[i] / 99 * z); g.computeVertexNormals();
    const uv = (v, n, a, b) => [(x + (o.miroir ? 1 - a : a) * w) / jObj.w, 1 - (y + (1 - b) * h) / jObj.h], l = o.lum || 1;
    lots.objets.ajouter(g, m, [l, l, l], { uv, eclaire: !o.brut });
    if (o.ombre !== 0) { const s = m.clone().multiply(M(.035, -.045, -.012 - (o.dz || 0))); const q = new THREE.PlaneGeometry(W, Ht); lots.ombreObj.ajouter(q, s, [0, 0, 0], { uv, eclaire: false }); }
    return [W, Ht];
  };
  lots.ombreObj = new Lot();
  const zm = -Z + .05;
  objet('carabine1', M(-3.55, 2.38, zm), { k: 1.06 }); objet('carabine2', M(-3.5, 1.96, zm), { k: 1.06 });
  for (const x of [-4.1, -2.95]) boite(.07, .72, .05, M(x, 2.16, -Z + .02), '#7a4e2d');
  boite(3.35, .13, .05, M(-2.95, 1.55, -Z + .03), '#b0814f');
  objet('manteau', M(-4.15, 1.08, zm + .03), { relief: .07, k: .95 }); objet('casquette', M(-3.45, 1.42, zm + .03), { relief: .1, k: .95 }); objet('jumelles', M(-3.0, 1.22, zm + .03), { relief: .04, k: .85 });
  for (const x of [-2.5, -2.02, -1.54]) objet('gilet', M(x, 1.22, zm + .03), { relief: .05, k: .86 });
  objet('lanterne', M(-1.05, 2.2, zm + .06), { relief: .1, k: .8, brut: 1, lum: 1.05 });
  objet('sanglier', M(PORTE.x, 2.52, zm + .02), { relief: .24, k: .98, lum: 1.32 });
  objet('fusils', M(-.72, .78, zm + .07), { k: .92 }); objet('fusil2', M(-.36, .78, zm + .07), { k: .92 });
  boite(.05, .62, .42, M(X - .03, 1.92, 1.12), '#7a4a2a'); objet('cerf', M(X - .14, 2.12, 1.0, 0, -Math.PI / 2 + .42), { relief: .30, k: .95, dz: .05, lum: 1.15 });
  ['laisse1', 'laisse2', 'laisse3'].forEach((n, i) => objet(n, M(X - .04, 1.35, 2.45 + i * .42, 0, -Math.PI / 2), { k: .62 }));
  objet('valise', M(-1.55, .3, -Z + .5, -.1, -.1), { relief: .22, ombre: 0, k: .9 }); ombre(-1.5, -Z + .5, 1.1, .7);
  objet('sac', M(-3.5, .37, -Z + .62, -.12, -.12), { relief: .24, ombre: 0 }); ombre(-3.45, -Z + .6, .8, .6);
  objet('bottes', M(-X + .5, .22, 1.7, -.25, -.4), { relief: .16, ombre: 0 }); ombre(-X + .55, 1.72, .7, .5);
  objet('bottes', M(-X + .45, .22, .5, -.25, -.4), { relief: .16, ombre: 0, miroir: 1 }); ombre(-X + .5, .5, .7, .5);
  objet('sac', M(-X + .5, .36, 2.75, -.2, -.45), { relief: .24, ombre: 0 }); ombre(-X + .55, 2.75, .85, .7);

  /* ---------- meubles ---------- */
  const tonneau = (x, z, k = 1) => { const m = M(x, 0, z, 0, x, 0, k, k, k); tour([[0, 0], [.24, 0], [.3, .2], [.32, .4], [.3, .6], [.25, .8], [.25, .8], [.22, .8], [.22, .75], [0, .75]], 18, m, '#a87446', { uv: (v, n, a, b) => [b * 1.5, a * 5] }); for (const [y, r] of [[.1, .275], [.28, .318], [.54, .315], [.71, .28]]) tour([[r, y - .022], [r + .016, y - .022], [r + .016, y + .022], [r, y + .022]], 18, m, '#565b5e', { lot: 'uni', trait: 0 }); ombre(x + .05, z + .05, 1.05 * k, 1.05 * k); };
  const caisse = (w, h, d, x, y, z, ry = 0, c = '#b98a55') => { const m = M(x, y + h / 2, z, 0, ry); boite(w, h, d, m, c); const e = .035, f = m; for (const s of [-1, 1]) { boite(e * 2, h + .02, d + .03, f.clone().multiply(M(s * (w / 2 - e), 0, 0)), '#a37546', { e: .006 }); boite(w + .02, e * 2, d + .03, f.clone().multiply(M(0, s * (h / 2 - e), 0)), '#a37546', { e: .006 }); } boite(Math.hypot(w, h) * .82, e * 1.8, .02, f.clone().multiply(M(0, 0, d / 2 + .006, 0, 0, Math.atan2(h, w))), '#a37546', { e: .006 }); if (y < .01) ombre(x + .04, z + .05, w * 1.5, d * 1.6, .45, ry); };
  tonneau(-2.45, -Z + .5); caisse(.75, .5, .6, -X + .45, 0, -Z + .5, .03); caisse(.5, .34, .42, -X + .4, .5, -Z + .48, .16, '#6f8a68');
  tonneau(-X + .42, -2.35, .92); caisse(.66, .46, .6, -X + .42, 0, -1.35, .05); caisse(.5, .3, .4, -X + .42, .46, -1.36, -.14, '#7c8a90');
  // café sur le tonneau
  const cx = -2.45, cz = -Z + .5; cyl(.045, .055, .26, 12, M(cx - .05, .94, cz), '#2f6b4a', { lot: 'uni', e: .008 }); cyl(.05, .05, .05, 12, M(cx - .05, 1.09, cz), '#d9d4c6', { lot: 'uni' }); for (const [a, b] of [[.1, .06], [.05, -.1]]) cyl(.04, .034, .07, 10, M(cx + a, .84, cz + b), '#e8e2d2', { lot: 'uni' });
  // tas de bois
  const buche = (x, y, z, r, L, ry, c) => { const m = M(x, y, z, 0, ry, 0).multiply(M(0, 0, 0, Math.PI / 2, 0, 0)); cyl(r, r, L, 9, m, c || '#7b5232', { uv: (v, n, a, b) => [a * 2, b] }); for (const s of [-1, 1]) lots.uni.ajouter(new THREE.CircleGeometry(r * .86, 9), m.clone().multiply(M(0, s * (L / 2 + .004), 0, -s * Math.PI / 2)), C('#dcb277')); };
  for (let j = 0, n = 6; j < 4; j++, n--) for (let i = 0; i < n; i++) buche(X - .22 - j * .085 - i * .172, .09 + j * .15, -Z + .42, .082, .62 + rnd() * .06, 0, ['#7b5232', '#865a37', '#6f4a2d'][(i + j) % 3]); ombre(X - .65, -Z + .5, 1.5, 1.0);
  caisse(.62, .32, .5, X - .42, 0, 1.25, -Math.PI / 2 + .04); for (let i = 0; i < 4; i++) buche(X - .62 + i * .13, .36, 1.25, .06, .56, .1, '#8d6240');
  // bureau
  const bx = X - .52, bzz = -1.35, bl = 1.75; boite(.86, .06, bl, M(bx, .78, bzz), '#b98350'); boite(.76, .1, bl - .16, M(bx, .70, bzz), '#8f6038'); for (const a of [-1, 1]) for (const b of [-1, 1]) boite(.08, .72, .08, M(bx + a * .34, .36, bzz + b * (bl / 2 - .1)), '#8f6038'); boite(.05, .06, bl - .3, M(bx + .34, .22, bzz), '#8f6038'); ombre(bx, bzz, 1.3, 2.3, .5);
  cyl(.1, .12, .03, 14, M(bx + .26, .825, bzz - .62), '#2f5a4a', { lot: 'uni' }); boite(.022, .42, .022, M(bx + .26, 1.02, bzz - .62, 0, 0, .12), '#2f5a4a', { lot: 'uni', e: .007 }); boite(.022, .26, .022, M(bx + .15, 1.24, bzz - .62, 0, 0, 1.2), '#2f5a4a', { lot: 'uni', e: .007 }); tour([[.035, .1], [.05, .08], [.12, -.05], [.115, -.05], [0, .02]], 14, M(bx + .02, 1.24, bzz - .62, 0, 0, -.5), '#37705a', { lot: 'uni' });
  lots.uni.ajouter(new THREE.CircleGeometry(.1, 14), M(bx + .0, 1.2, bzz - .62, Math.PI / 2, 0, 0).multiply(M(0, 0, 0, 0, .5, 0)), [1.25, 1.1, .7], { eclaire: false });
  boite(.16, .15, .26, M(bx + .22, .885, bzz + .62, 0, .1), '#4d6350', { lot: 'uni', e: .008 }); cyl(.035, .03, .08, 10, M(bx - .28, .85, bzz - .55), '#e8e2d2', { lot: 'uni' }); boite(.05, .02, .2, M(bx - .22, .82, bzz + .66, 0, .5), '#5b3d25', { lot: 'uni', e: .006 });
  // tabouret
  cyl(.2, .2, .05, 16, M(bx - .78, .5, bzz + .62), '#b07a48'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6; boite(.04, .5, .04, M(bx - .78 + Math.cos(a) * .15, .25, bzz + .62 + Math.sin(a) * .15, Math.sin(a) * .16, 0, -Math.cos(a) * .16), '#8f6038', { e: .008 }); } ombre(bx - .76, bzz + .64, .7, .7);
  // table du registre, au centre du rond
  const tx = CENTRE.x, tz = CENTRE.z; boite(1.05, .05, .68, M(tx, .7, tz), '#bd8954'); boite(.92, .08, .56, M(tx, .635, tz), '#94643a'); for (const a of [-1, 1]) for (const b of [-1, 1]) boite(.065, .62, .065, M(tx + a * .44, .31, tz + b * .26), '#94643a'); ombre(tx, tz, 1.75, 1.35, .5);
  cyl(.035, .03, .08, 10, M(tx + .4, .765, tz - .2), '#e8e2d2', { lot: 'uni' }); cyl(.035, .03, .08, 10, M(tx - .43, .765, tz + .2), '#c9563c', { lot: 'uni' });
  // poêle
  const px = X - .55, pz = 3.05; cyl(.3, .32, .72, 18, M(px, .5, pz), '#454a4e', { lot: 'uni' }); cyl(.35, .35, .05, 18, M(px, .88, pz), '#53595d', { lot: 'uni' }); cyl(.33, .33, .04, 18, M(px, .13, pz), '#3a3e41', { lot: 'uni' }); cyl(.075, .075, 2.4, 12, M(px + .1, 2.1, pz), '#4b5054', { lot: 'uni' }); boite(.05, .34, .36, M(px - .31, .5, pz), '#33373a', { lot: 'uni' }); for (const a of [-1, 1]) for (const b of [-1, 1]) boite(.05, .12, .05, M(px + a * .2, .06, pz + b * .2), '#33373a', { lot: 'uni', trait: 0 }); ombre(px, pz, 1.3, 1.3, .55);
  const feu = new THREE.Mesh(new THREE.PlaneGeometry(.27, .24), new THREE.MeshBasicMaterial({ color: '#ffb347' })); feu.rotation.y = -Math.PI / 2; feu.position.set(px - .342, .5, pz); scene.add(feu);
  for (let i = 0; i < 3; i++) boite(.012, .25, .018, M(px - .35, .5, pz - .08 + i * .08), '#2b2e30', { lot: 'uni', trait: 0 }); cyl(.1, .12, .16, 12, M(px - .05, .985, pz - .04), '#7d8f96', { lot: 'uni' });
  // panier du chien
  const cor = '#cf6a46', nx = 2.75, nz = 2.95; { const m = M(nx, .09, nz, Math.PI / 2, 0, 0, 1, .86, 1); lots.uni.ajouter(new THREE.TorusGeometry(.4, .11, 10, 26), m, C(cor)); lots.trait.ajouter(new THREE.TorusGeometry(.4, .123, 10, 26), m, NOIR, { eclaire: false }); lots.uni.ajouter(new THREE.CircleGeometry(.4, 22), M(nx, .06, nz, -Math.PI / 2, 0, 0, 1, .86, 1), C('#b85638')); ombre(nx + .03, nz + .05, 1.5, 1.3, .5); }
  objet('chien2', M(nx, .27, nz + .04, -.55, -.35), { relief: .2, ombre: 0, k: .95 });

  /* ---------- dehors ---------- */
  const herbe = new THREE.CircleGeometry(8.3, 56); lots.terre.ajouter(herbe, M(0, -.2, .3, -Math.PI / 2), C('#8fb257'), { eclaire: false });
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 5.7 + rnd() * 2.2, s = .5 + rnd() * .9; lots.terre.ajouter(new THREE.CircleGeometry(s, 12), M(Math.cos(a) * r * .95, -.195 + i * .0002, Math.sin(a) * r * .95 + .3, -Math.PI / 2, 0, 0, 1, .55), C(rnd() < .5 ? '#9cc063' : '#7fa24c'), { eclaire: false }); }
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 5.2 + rnd() * 2.7, x = Math.cos(a) * r, z = Math.sin(a) * r + .3; if (Math.abs(x) < X + .25 && Math.abs(z) < Z + .25) continue; const h = .1 + rnd() * .16; lots.terre.ajouter(new THREE.ConeGeometry(.022, h, 3), M(x, -.2 + h / 2, z, 0, rnd() * 3, rnd() * .5 - .25), C(['#5f8a3a', '#76a045', '#4f7a34'][i % 3]), { eclaire: false }); }
  const facette = (g, m, c) => { g = g.index ? g.toNonIndexed() : g.clone(); g.computeVertexNormals(); const n = g.attributes.normal, L = new THREE.Vector3(-.4, .8, .55).normalize(), q = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), k = C(c); const P = g.attributes.position; for (let i = 0; i < P.count; i += 3) { q.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); const l = .62 + .55 * Math.max(0, q.dot(L)), t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2].flatMap(j => [P.getX(i + j), P.getY(i + j), P.getZ(i + j)]), 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); lots.terre.ajouter(t, m, k.map(v => v * l), { eclaire: false }); } };
  for (let i = 0; i < 58; i++) { const a = i / 58 * 6.283 + rnd() * .05, r = 8.25 + rnd() * .25, s = .42 + rnd() * .2, m = M(Math.cos(a) * r, -.42 - rnd() * .15, Math.sin(a) * r + .3, rnd() * 3, rnd() * 3, rnd() * 3, s * 1.1, s, s), g = new THREE.DodecahedronGeometry(1, 0); facette(g, m, ['#8b827a', '#7a726c', '#988f86', '#6e6864'][i % 4]); lots.trait.ajouter(g, m.clone().multiply(M(0, 0, 0, 0, 0, 0, 1.045, 1.045, 1.045)), NOIR, { eclaire: false }); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + rnd() * .1, r = 7.9, s = .5 + rnd() * .15, m = M(Math.cos(a) * r, -1.0 - rnd() * .2, Math.sin(a) * r + .3, rnd() * 3, rnd() * 3, 0, s, s, s); facette(new THREE.DodecahedronGeometry(1, 0), m, '#5d5753'); }
  const sapin = (x, z, k) => { const m = M(x, -.2, z, 0, x * 3, 0, k, k, k); facette(new THREE.CylinderGeometry(.09, .12, .4, 7), m.clone().multiply(M(0, .2, 0)), '#75492b'); [[.72, .95, .75], [.57, .85, 1.25], [.4, .75, 1.7]].forEach(([r, h, y], i) => { const g = new THREE.ConeGeometry(r, h, 9), q = m.clone().multiply(M(0, y, 0, 0, i, 0)); facette(g, q, ['#2f7a4a', '#368755', '#3f9560'][i]); lots.trait.ajouter(g, q.clone().multiply(M(0, -.008, 0, 0, 0, 0, 1.045, 1.035, 1.045)), NOIR, { eclaire: false }); }); };
  sapin(5.9, 3.7, 1.15); sapin(4.6, 5.35, .85); sapin(6.6, 1.7, .95); sapin(-6.1, -2.6, 1.2); sapin(-6.7, -.6, .9);
  cyl(.24, .3, .32, 14, M(.6, -.06, 5.4), '#8d6240', {}); lots.uni.ajouter(new THREE.CircleGeometry(.21, 14), M(.6, .107, 5.4, -Math.PI / 2), C('#dcb277'), { eclaire: false });

  /* ---------- matières ---------- */
  const tGrain = toile(256, 256, (c, w, h) => { c.fillStyle = '#f2ece4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = rnd() * h, a = rnd() * 6 - 3; c.strokeStyle = rnd() < .6 ? `rgba(110,70,40,${.10 + rnd() * .22})` : 'rgba(255,255,255,.35)'; c.lineWidth = .8 + rnd() * 2.2; const x = rnd() * w, L = 60 + rnd() * 160; for (const s of [-w, 0]) { c.beginPath(); c.moveTo(x + s, y); c.bezierCurveTo(x + s + L * .3, y + a, x + s + L * .6, y - a, x + s + L, y); c.stroke(); } } }); tGrain.wrapS = tGrain.wrapT = THREE.RepeatWrapping;
  const tOmb = toile(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(38,18,8,.75)'); g.addColorStop(.55, 'rgba(38,18,8,.45)'); g.addColorStop(1, 'rgba(38,18,8,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const B = o => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
  scene.add(lots.terre.maillage(B({ side: THREE.DoubleSide })), lots.sol.maillage(B({ map: tSol })), lots.mur.maillage(B({ map: tMur })), lots.trait.maillage(B({ side: THREE.BackSide })), lots.bois.maillage(B({ map: tGrain })), lots.uni.maillage(B({ side: THREE.DoubleSide })));
  lots.ombre.c.fill(1); const mo = lots.ombre.maillage(new THREE.MeshBasicMaterial({ map: tOmb, transparent: true, depthWrite: false, opacity: .8 })); mo.renderOrder = 1; scene.add(mo);
  const so = lots.ombreObj.maillage(new THREE.MeshBasicMaterial({ map: tObj, color: 0, transparent: true, opacity: .38, depthWrite: false })); so.renderOrder = 1; scene.add(so);
  scene.add(lots.objets.maillage(B({ map: tObj, alphaTest: .5, side: THREE.DoubleSide, alphaToCoverage: true })));
  // lueurs chaudes
  const tLueur = toile(128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,120,.75)'); g.addColorStop(.35, 'rgba(255,170,80,.28)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const lueurs = [[-1.05, 2.1, -Z + .3, 1.9], [X - .5, .95, bzz - .62, 1.0], [px - .5, .5, pz, 1.3]].map(([x, y, z, s]) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: tLueur, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .6 })); p.position.set(x, y, z); p.scale.setScalar(s); scene.add(p); return p; });

  /* ---------- supports de texte : carte, tableau, registre, carte du bureau ---------- */
  const carte = c2 => { const [w, h] = [c2.canvas.width, c2.canvas.height], c = c2; graine = 11; c.fillStyle = '#efe6cc'; c.fillRect(0, 0, w, h); const bl = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); for (let a = 0; a < 6.3; a += .35) { const q = r * (.72 + rnd() * .5); c[a ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q); } c.closePath(); c.fill(); }; for (let i = 0; i < 13; i++) bl(w * (.12 + rnd() * .76), h * (.14 + rnd() * .72), h * (.09 + rnd() * .13), ['#bcd29a', '#a9c586', '#cbdcaa'][i % 3]); c.lineWidth = w / 420; for (let k = 0; k < 4; k++) { const X0 = w * (.2 + k * .2), Y0 = h * (.32 + (k % 2) * .34); for (let r = 1; r < 6; r++) { c.strokeStyle = 'rgba(160,110,60,.55)'; c.beginPath(); for (let a = 0; a <= 6.3; a += .2) { const q = r * h * .038 * (1 + .22 * Math.sin(a * 3 + k) + .1 * Math.cos(a * 5)); c[a ? 'lineTo' : 'moveTo'](X0 + Math.cos(a) * q * 1.4, Y0 + Math.sin(a) * q); } c.closePath(); c.stroke(); } } c.strokeStyle = '#5b94bd'; c.lineWidth = w / 130; c.beginPath(); c.moveTo(w * .06, h * .88); c.bezierCurveTo(w * .3, h * .55, w * .45, h * .8, w * .62, h * .5); c.bezierCurveTo(w * .7, h * .35, w * .85, h * .4, w * .95, h * .12); c.stroke(); c.strokeStyle = '#c0553a'; c.lineWidth = w / 200; c.setLineDash([w / 50, w / 80]); c.beginPath(); c.moveTo(w * .1, h * .25); c.bezierCurveTo(w * .35, h * .12, w * .6, h * .22, w * .88, h * .7); c.stroke(); c.setLineDash([]); c.strokeStyle = '#7a4a26'; c.lineWidth = w / 60; c.strokeRect(w / 120, w / 120, w - w / 60, h - w / 60); };
  const tCarte = toile(768, 480, c => { carte(c); });
  const tBureau = toile(384, 256, c => carte(c));
  const plaque = (t, w, h, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); o.applyMatrix4(m); scene.add(o); return o; };
  const cadre = (w, h, m, c) => boite2(w, h, m, c); const cadres = new Lot(), cadresT = new Lot(); const boite2 = (w, h, m, c) => { cadres.ajouter(new THREE.BoxGeometry(w + .1, h + .1, .04), m.clone().multiply(M(0, 0, -.025)), C(c), { uv: uvBois(.8) }); cadresT.ajouter(new THREE.BoxGeometry(w + .13, h + .13, .066), m.clone().multiply(M(0, 0, -.025)), NOIR, { eclaire: false }); };
  const mCarte = M(2.02, 1.72, -Z + .06), mTab = M(3.72, 1.78, -Z + .06); cadre(1.42, .9, mCarte, '#b98350'); cadre(1.34, .98, mTab, '#a87446');
  plaque(tCarte, 1.42, .9, mCarte); const m2 = M(X - .06, 1.75, -2.75, 0, -Math.PI / 2); cadre(1.0, .64, m2, '#b98350'); plaque(tCarte, 1.0, .64, m2);
  plaque(tBureau, .62, .44, M(bx - .08, .814, bzz + .1, -Math.PI / 2, 0, Math.PI / 2 - .12));
  scene.add(cadres.maillage(B({ map: tGrain })), cadresT.maillage(B({ side: THREE.BackSide })));
  let tTab; const oTab = plaque(tTab = toile(768, 560, () => {}), 1.34, .98, mTab);
  function prelevements(liste) {
    const c = tTab.image.getContext('2d'), w = 768, h = 560; c.fillStyle = '#2f4f43'; c.fillRect(0, 0, w, h); graine = 5; for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .035})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 120, 14 + rnd() * 26, rnd(), 0, 7); c.fill(); }
    c.fillStyle = '#fff6e0'; c.textAlign = 'center'; c.font = '800 74px "Nunito","Trebuchet MS",sans-serif'; c.fillText('Prélèvements', w / 2, 88); c.strokeStyle = 'rgba(255,246,224,.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(90, 112); c.lineTo(w - 90, 116); c.stroke();
    const l = (liste || []).filter(x => x.nombre > 0).slice(0, 5); c.font = '700 60px "Nunito","Trebuchet MS",sans-serif'; if (!l.length) { c.fillStyle = 'rgba(255,246,224,.75)'; c.fillText('Aucun pour le moment', w / 2, 320); }
    l.forEach((x, i) => { const y = 192 + i * 82; c.textAlign = 'left'; c.fillStyle = '#fff6e0'; c.fillText(x.espece, 74, y); c.textAlign = 'right'; c.fillStyle = '#ffb35c'; c.fillText(String(x.nombre), w - 80, y); }); tTab.needsUpdate = true;
  }
  prelevements([]);
  const tReg = toile(512, 340, () => {}); plaque(tReg, .6, .4, M(tx, .742, tz + .02, -Math.PI / 2, 0, -.10)); { const m = M(tx, .731, tz + .02, 0, -.10); const c = C('#7a3b26'); cadres; const g = new THREE.Mesh(new THREE.BoxGeometry(.66, .018, .45), new THREE.MeshBasicMaterial({ color: '#8a4329' })); g.applyMatrix4(m); scene.add(g); }
  function registre(signes) {
    const c = tReg.image.getContext('2d'); c.fillStyle = '#fbf5e4'; c.fillRect(0, 0, 512, 340); const g = c.createLinearGradient(216, 0, 296, 0); g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(.5, 'rgba(90,60,30,.5)'); g.addColorStop(1, 'rgba(90,60,30,0)'); c.fillStyle = g; c.fillRect(216, 0, 80, 340); c.strokeStyle = '#b9b7c9'; c.lineWidth = 2; for (let y = 62; y < 330; y += 27) { c.beginPath(); c.moveTo(24, y); c.lineTo(232, y); c.moveTo(280, y); c.lineTo(488, y); c.stroke(); }
    c.fillStyle = '#7a3b26'; c.font = '800 26px sans-serif'; c.fillText('Signatures', 50, 40); graine = 3; c.strokeStyle = '#27408f'; c.lineWidth = 3; for (let i = 0; i < Math.min(signes, 20); i++) { const x = i < 10 ? 34 : 290, y = 56 + (i % 10) * 27; c.beginPath(); c.moveTo(x, y); for (let k = 1; k < 9; k++) c.quadraticCurveTo(x + k * 15 - 8, y - 18 * rnd(), x + k * 15, y - 5 * rnd()); c.stroke(); } tReg.needsUpdate = true;
  }
  registre(0);

  // chien qui se promène : silhouette gonflée, avec les deux faces
  const chien = (() => { const d = jObj.o.chien, [x, y, w, h] = d.r, W = d.t[0] * .86, Ht = d.t[1] * .86, G = 16, g = new THREE.BufferGeometry(), p = [], u = [], ix = [], n = G + 1; for (const s of [1, -1]) for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { p.push((i / G - .5) * W, Ht - j / G * Ht, s * (d.d[j * n + i] / 99) ** 1.2 * .13); u.push((x + i / G * w) / jObj.w, 1 - (y + j / G * h) / jObj.h); } for (let s = 0; s < 2; s++) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = s * n * n + j * n + i, b = a + 1, c = a + n; ix.push(a, c, b, b, c, c + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const un = { t: { value: 0 }, v: { value: 0 } }; const m = new THREE.MeshBasicMaterial({ map: tObj, alphaTest: .5, side: THREE.DoubleSide, alphaToCoverage: true }); m.onBeforeCompile = s => { s.uniforms.t = un.t; s.uniforms.v = un.v; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t; uniform float v;').replace('#include <begin_vertex>', `vec3 transformed = position; float q = smoothstep(${(W * .27).toFixed(3)},${(W * .5).toFixed(3)},position.x)*smoothstep(${(Ht * .5).toFixed(3)},${(Ht * .75).toFixed(3)},position.y); transformed.z += q*sin(t*11.)*.09; float b = 1.-smoothstep(0.,${(Ht * .45).toFixed(3)},position.y); transformed.x += b*sin(t*12.+(position.x>0.?0.:2.4)+sign(position.z)*1.5)*.07*v; float te = smoothstep(${(W * .18).toFixed(3)},${(W * .3).toFixed(3)},-position.x); transformed.y += te*sin(t*1.7)*.012;`); }; const o = new THREE.Group(), me = new THREE.Mesh(g, m); o.add(me); o.userData = { un, me }; o.position.set(2.0, 0, 2.6); scene.add(o); return o; })();

  return {
    scene, chien, prelevements, registre, tOmb, tLueur,
    zones: {
      carte: { p: new THREE.Vector3(2.02, 1.72, -Z + .1), t: [1.55, 1.05, .3], pin: new THREE.Vector3(1.9, 1.38, -Z + .1), n: 'Carte', halo: [2.5, 1.9] },
      prelevements: { p: new THREE.Vector3(3.72, 1.78, -Z + .1), t: [1.45, 1.1, .3], pin: new THREE.Vector3(3.72, 2.4, -Z + .1), n: 'Prélèvements', halo: [2.4, 2.0] },
      bureau: { p: new THREE.Vector3(bx, .9, bzz), t: [1.0, .8, 1.85], pin: new THREE.Vector3(bx, 1.32, bzz + .1), n: 'Bureau', halo: [1.9, 1.5] },
      registre: { p: new THREE.Vector3(tx, .72, tz), t: [1.1, .4, .75], pin: new THREE.Vector3(tx - .12, .42, tz + .3), n: 'Signatures', halo: [1.5, 1.0] },
    },
    animer(t) { const f = .5 + .5 * Math.sin(t * 9) * Math.sin(t * 5.3 + 1); feu.material.color.setRGB(1, .55 + .25 * f, .16 + .15 * f); lueurs[0].material.opacity = .5 + .08 * f; lueurs[2].material.opacity = .45 + .25 * f; chien.userData.un.t.value = t; },
  };
}
