// Le tableau de chasse : dehors, devant le local, les animaux prélevés du jour sont alignés sur un lit de sapin.
import * as THREE from './vendor/three.module.min.js';
import { matiereRobe } from './robe.js';

/** Centre du lit, largeur, profondeur et hauteur du sol (m) */
export const LIT = { x: -3.38, z: 5.34, l: 3.3, p: 1.72, y: -.19 };
const FORMES = ['sanglier', 'cerf', 'biche', 'daguet', 'brocard', 'chevrette'], LARGE = { sanglier: .92, cerf: 1.42, biche: 1.06, daguet: 1.08, brocard: .86, chevrette: .84 }, MAXI = 14;
/** Robe (image) de chaque animal ; les formes couchées sont dans tableau.bin */
const ROBE = { sanglier: 'sanglier', cerf: 'cerf', biche: 'biche', daguet: 'biche', brocard: 'chevreuil', chevrette: 'chevreuil' };
const nu = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Espèce de l'appli → [forme, taille] ; null si on ne sait pas la dessiner. */
export function forme(espece) {
  const e = nu(espece); if (/sanglier|laie|marcassin/.test(e)) return ['sanglier', /marcassin/.test(e) ? .6 : 1]; if (/chevrillard/.test(e)) return ['chevrette', .74]; if (/chevrette/.test(e)) return ['chevrette', 1]; if (/brocard|chevreuil/.test(e)) return ['brocard', 1]; if (/daguet/.test(e)) return ['daguet', 1]; if (/faon/.test(e)) return ['biche', .64]; if (/biche|indetermine/.test(e)) return ['biche', 1]; if (/cerf/.test(e)) return ['cerf', 1]; return null;
}

/** Range n animaux en une ou deux rangées, à la plus grande taille possible. */
function ranger(L) {
  for (let s = 1; s > .3; s -= .02) { const R = [[]]; let w = 0; for (const a of L) { const q = LARGE[a[0]] * a[1] * s; if (w + q > LIT.l - .25 && w) { R.push([]); w = 0; } R[R.length - 1].push(a); w += q; } if (R.length * 1.42 * s <= LIT.p + (R.length > 1 ? .25 : 0)) { if (R.length > 1) { const m = Math.ceil(L.length / R.length); for (let i = 0; i < R.length; i++) R[i] = L.slice(i * m, i * m + m); } return { s, R: R.filter(r => r.length) }; } }
  return { s: .3, R: [L] };
}
/** Branches de sapin vues d'en haut, peintes une fois. */
function branches() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const g = c.getContext('2d'); let k = 7; const h = () => (k = k * 16807 % 2147483647) / 2147483647;
  g.filter = 'blur(12px)'; g.fillStyle = 'rgba(22,26,12,.62)'; g.beginPath(); g.roundRect ? g.roundRect(46, 52, 932, 480, 60) : g.rect(46, 52, 932, 480); g.fill(); g.filter = 'none'; g.lineCap = 'round';
  const verts = ['#1f4a30', '#2a5c39', '#356b40', '#437d49', '#173b28'], branche = (x, y, a, l) => { const T = verts[Math.floor(h() * 4)], n = Math.round(l / 5); g.strokeStyle = '#5a3d24'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.cos(a) * l * t, py = y + Math.sin(a) * l * t, w = (1 - t * .72) * l * .34 * (.8 + h() * .4); for (const s of [1, -1]) { const b = a + s * (.95 - t * .3) + (h() - .5) * .2; g.strokeStyle = h() < .22 ? verts[3] : h() < .2 ? verts[4] : T; g.lineWidth = 3.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * w, py + Math.sin(b) * w); g.stroke(); } } };
  for (let i = 0; i < 74; i++) { const bord = i < 40, a = h() * 6.283, x = bord ? 512 + Math.cos(a) * 400 * (.86 + h() * .16) : 130 + h() * 764, y = bord ? 288 + Math.sin(a) * 185 * (.86 + h() * .16) : 110 + h() * 356; const d = bord ? Math.atan2((288 - y) * 2.0, 512 - x) + Math.PI + (h() - .5) * 1.5 : h() * 6.283; branche(x, y, bord ? d : d, bord ? 78 + h() * 34 : 100 + h() * 60); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Tableau {
  /** formes : charge les animaux couchés { nom: forme } ; image : une robe ; couche : calque du décor fixe ; peinte : fabrique de matière du décor ; ombre : tache d'ombre */
  constructor(scene, o) { this.o = o; this.g = new THREE.Group(); this.g.position.set(LIT.x, LIT.y, LIT.z); scene.add(this.g); this.n = 0; this.cle = '[]'; this.robes = {}; this.mat = {}; }
  /** liste : [{espece, nombre}]. Rend vrai (plus tard) quand l'image a changé. */
  async maj(liste) {
    const L = []; let total = 0; for (const x of liste || []) { const f = forme(x.espece); total += x.nombre || 0; if (f) for (let i = 0; i < x.nombre; i++) L.push(f); } this.n = total;
    L.sort((a, b) => FORMES.indexOf(a[0]) - FORMES.indexOf(b[0]) || b[1] - a[1]); const V = L.slice(0, MAXI), cle = JSON.stringify(V); if (cle === this.cle) return false; this.cle = cle;
    if (V.length) { try { if (!this.att) this.att = this.o.formes(); this.M = await this.att; await Promise.all([...new Set(V.map(f => ROBE[f[0]]))].map(n => this.robes[n] || (this.robes[n] = this.o.image('decor/robe-' + n + '.webp').then(t => matiereRobe(t, .35))))).then(() => Promise.all(Object.entries(this.robes).map(async ([n, p]) => { this.mat[n] = await p; }))); } catch (e) { this.att = null; this.robes = {}; this.cle = ''; console.warn('tableau', e); return false; } }
    if (this.mort || cle !== this.cle) return false; this.g.clear(); if (!V.length) return true;
    const pose = (m, f) => { m.layers.set(this.o.couche); f(m); this.g.add(m); return m; }; if (!this.lit) { this.lit = new THREE.Mesh(new THREE.PlaneGeometry(LIT.l + 1.0, LIT.p + .95).rotateX(-Math.PI / 2), this.o.peinte({ map: branches(), transparent: true, depthWrite: false })); this.mo = new THREE.MeshBasicMaterial({ map: this.o.ombre, transparent: true, depthWrite: false, opacity: .8 }); this.go = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.lit.renderOrder = 1; }
    pose(this.lit, m => m.position.set(0, .035, 0)); const { s, R } = ranger(V);
    R.forEach((r, j) => { const w = r.reduce((a, q) => a + LARGE[q[0]] * q[1] * s, 0), pas = Math.min(1.12, (LIT.l - .2) / w); let x = -w * pas / 2; const z = (j - (R.length - 1) / 2) * 1.16 * s;
      r.forEach((q, i) => { const l = LARGE[q[0]] * q[1] * s * pas, e = q[1] * s, dx = x + l / 2; x += l; pose(new THREE.Mesh(this.go, this.mo), m => { m.position.set(dx, .045, z); m.scale.set(l * 1.15, 1, 1.45 * e); m.renderOrder = 2; }); const F = this.M[q[0]]; if (F) pose(new THREE.Mesh(F, this.mat[ROBE[q[0]]]), m => { m.position.set(dx, .04, z); m.rotation.y = -Math.PI / 2 + ((i * 7 + j * 3) % 5 - 2) * .025; m.scale.setScalar(e); }); }); });
    return true;
  }
  liberer() { this.mort = true; for (const m of Object.values(this.mat)) { m.map.dispose(); m.dispose(); } if (this.M) for (const g of Object.values(this.M)) g.dispose(); }
}
