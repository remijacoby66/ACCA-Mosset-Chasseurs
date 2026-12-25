// Ce que la journée laisse dans le local : armes au râtelier, bottes et traces de pas à l'entrée. Sur le calque fixe : rien à redessiner tant que rien ne change.
import * as THREE from './vendor/three.module.min.js';
import { Lot, lin } from './mobilier.js';
import { CARABINES, forger, matiereArme, reunir, cleArme } from './carabines.js';

export const RATELIER = { x: 2.24, z: -3.86, n: 8, pas: .118 };
const { PI, min, max, cos, sin } = Math;
/** Une carabine debout au râtelier, crosse en bas, le canon contre la barre. i : son encoche */
const debout = (a, i) => { const V = (x, y, z) => new THREE.Vector3(x, y, z), k = .16, t = .72, e = .98, f = V(0, cos(k), -sin(k)), z0 = V(0, sin(k), cos(k)), u = V(-1, 0, 0).multiplyScalar(cos(t)).addScaledVector(z0, -sin(t)), d = f.clone().cross(u), m = new THREE.Matrix4().makeBasis(f.clone().multiplyScalar(e), u.clone().multiplyScalar(e), d.clone().multiplyScalar(e)); const p = V(CARABINES[a.m].bout[0], -.088, 0).applyMatrix4(m); return m.setPosition(RATELIER.x + (i - (RATELIER.n - 1) / 2) * RATELIER.pas - p.x, .074 - p.y, RATELIER.z + .135 - p.z); };

const FORMES = new Map();   // carabines déjà taillées : gardées d'une ouverture à l'autre
export class Traces {
  constructor(scene, couche, matiere, peinte) {
    const B = new Lot(), sombre = lin('#6f4526'), clair = lin('#a9713f'), { x: X, z: Z, n: N, pas } = RATELIER, l = N * pas + .10; const pose = (g, m) => { const o = new THREE.Mesh(g, m); o.layers.set(couche); o.frustumCulled = false; scene.add(o); return o; };
    // râtelier : semelle, deux montants, une barre à encoches
    B.pave([X, .045, Z + .10], [l, .05, .20], sombre); B.pave([X, .075, Z + .195], [l, .05, .022], clair); for (const s of [1, -1]) B.pave([X + s * (l / 2 - .02), .38, Z - .02], [.045, .74, .055], sombre, { fil: 1 }); B.pave([X, .70, Z - .045], [l, .055, .05], clair); for (let i = 0; i <= N; i++) B.pave([X + (i - N / 2) * pas, .70, Z - .005], [.022, .05, .05], sombre, { b: .004 });
    pose(B.geo(), matiere({}));
    this.formes = FORMES; this.armes = pose(new THREE.BufferGeometry(), matiereArme()); this.armes.visible = false;
    // bottes mouillées, de l'autre côté de la porte
    const C = new Lot(), boue = lin('#6b4a30'); this.fb = [0]; [['#3d5a3a', -.32, 0], ['#2f4a56', -.02, .05], ['#5a4a30', .27, -.02], ['#3d5a3a', .56, .04]].forEach(([t, dx, dz], k) => { const T = lin(t); for (const s of [-1, 1]) { const x = -.98 + dx * .82 + s * .062, z = -3.42 + dz + (s > 0 ? .02 : 0); C.tourne([x, .06, z - .035], [[.052, 0], [.050, .10], [.055, .22], [.062, .29], [.052, .292], [.045, .22]], T, 10); C.pave([x, .045, z + .035], [.095, .080, .235], T, { ry: s * .08, b: .030 }); C.pave([x, .012, z + .035], [.104, .024, .250], boue, { ry: s * .08, b: .008 }); } this.fb.push(C.i.length); }); this.bottes = pose(C.geo(), matiere({}));
    // pas boueux : dessinés dans une image posée au sol
    const c = this.c = document.createElement('canvas'); c.width = 512; c.height = 512; this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; const s = this.sol = pose(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-PI / 2), peinte({ map: this.t, transparent: true, depthWrite: false })); s.position.set(.9, .003, -2.32); s.renderOrder = 1; this.cle = '';
    this.maj([], 0, false);
  }
  /** armes : les carabines posées, dans l'ordre des encoches ; chasseurs entrés, sol mouillé dehors. Rend vrai si quelque chose a changé. */
  maj(armes, entres, mouille) {
    const L = armes.slice(0, RATELIER.n), a = L.map(x => x ? cleArme(x) : '').join('/'), b = min(4, Math.ceil(entres / 5)), p = min(12, entres), cle = [a, b, p, !!mouille].join('|'); if (cle === this.cle) return false; const sol = this.pp !== p + '/' + !!mouille; this.cle = cle; this.pp = p + '/' + !!mouille;
    if (a !== this.va) { this.va = a; this._ranger(L); } this.bottes.geometry.setDrawRange(0, this.fb[b]); if (sol) this._pas(p, mouille); return true;
  }
  /** Les carabines du râtelier sont celles des chasseurs présents, réunies en un seul dessin. */
  _ranger(L) {
    const no = this.no = (this.no || 0) + 1, manque = L.filter(x => x && !this.formes.has(cleArme(x))); if (!manque.length) return this._poser(L);
    // une par une, entre deux images : l'ouverture n'attend pas le râtelier
    const suite = () => { if (this.no !== no) return; const x = manque.shift(), k = cleArme(x); if (this.formes.size > 40) this.formes.clear(); if (!this.formes.has(k)) this.formes.set(k, forger(x, .42)); if (manque.length) setTimeout(suite, 40); else if (L.every(x => !x || this.formes.has(cleArme(x)))) { this._poser(L); this.pret?.(); } else this._ranger(L); }; setTimeout(suite, 350);
  }
  _poser(L) { const G = L.map((x, i) => x && [this.formes.get(cleArme(x)), debout(x, i)]).filter(Boolean); this.armes.geometry.dispose(); this.armes.visible = G.length > 0; if (G.length) this.armes.geometry = reunir(G).g; }
  _pas(n, mouille) {
    const g = this.c.getContext('2d'), E = 512 / 3.6; let k = 31; const h = () => (k = k * 16807 % 2147483647) / 2147483647; g.clearRect(0, 0, 512, 512); this.sol.visible = n > 0; const px = (x, z) => [(x - .9 + 1.8) * E, (z + 2.32 + 1.8) * E], X = [.62, -4.0], but = [[-.5, -1.5], [1.9, -3.1], [.9, -.9], [2.3, -2.2], [-.6, -2.6], [.2, -1.0]];
    for (let i = 0; i < n; i++) { const [bx, bz] = but[i % 6], tx = bx + (h() - .5) * .8, tz = bz + (h() - .5) * .5, dx = tx - X[0], dz = tz - X[1], l = Math.hypot(dx, dz), a = Math.atan2(dz, dx), co = (h() - .5) * .5, m = Math.floor(l / .27); for (let j = 1; j < m; j++) { const f = j / m, s = j % 2 ? 1 : -1, d = sin(f * PI) * co, [x, y] = px(X[0] + dx * f - sin(a) * (d + s * .075), X[1] + dz * f + cos(a) * (d + s * .075)), o = (mouille ? .46 : .24) * (1 - f * .85) * (.7 + h() * .5); g.save(); g.translate(x, y); g.rotate(a + cos(f * PI) * co * .8); g.fillStyle = `rgba(74,46,26,${o})`; g.beginPath(); g.ellipse(5, 0, 9.5, 5.4, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-10, 0, 5.2, 4.4, 0, 0, 7); g.fill(); g.restore(); } }
    this.t.needsUpdate = true;
  }
}
