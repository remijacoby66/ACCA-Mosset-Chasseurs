// Assemble des formes simples en une seule, couleur et lumière déjà mêlées : un seul dessin, peu de mémoire.
import * as THREE from './vendor/three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SOLEIL = V(-.45, .80, .40).normalize(), hasard = g => () => (g = (g * 16807) % 2147483647) / 2147483647, oct = v => v <= 0 ? 0 : Math.min(255, Math.sqrt(v / 1.8) * 255 + .5);

export class Bati {
  constructor() { this.n = 0; this.P = new Float32Array(6144); this.C = new Uint8Array(8192); this.r = hasard(41); }
  /** Ajoute un sommet : sa place, puis sa couleur (linéaire, lumière comprise), rangée sur un octet par une racine carrée. */
  point(x, y, z, r, g, b) { const n = this.n++; if (n * 4 >= this.C.length) { const P = new Float32Array(this.P.length * 2), C = new Uint8Array(this.C.length * 2); P.set(this.P); C.set(this.C); this.P = P; this.C = C; } this.P[n * 3] = x; this.P[n * 3 + 1] = y; this.P[n * 3 + 2] = z; this.C[n * 4] = oct(r); this.C[n * 4 + 1] = oct(g); this.C[n * 4 + 2] = oct(b); }
  /** g : géométrie ; m : [x, y, z, rx, ry, rz, sx, sy, sz] ; c : couleur ; v : variation d'une facette à l'autre ; lisse : arrondi au lieu de facettes ; feu : couleur vive, sans ombre */
  poser(g, m, c, { v = .06, lisse = 0, feu = 0, sol = .5 } = {}) {
    const [x = 0, y = 0, z = 0, a = 0, b = 0, d = 0, sx = 1, sy = sx, sz = sx] = m, M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, d)), V(sx, sy, sz)), n = g.index ? g.toNonIndexed() : g.clone(); if (lisse) n.computeVertexNormals; else n.computeVertexNormals(); n.applyMatrix4(M);
    const P = n.attributes.position, N = n.attributes.normal, C = new THREE.Color(c), q = V(0, 0, 0); let f = 1; for (let i = 0; i < P.count; i++) { if (i % 3 === 0) f = 1 + (this.r() - .5) * 2 * v; q.fromBufferAttribute(N, i).normalize(); const y = P.getY(i), s = Math.max(0, q.dot(SOLEIL)), e = feu ? 1.15 : (.50 + .62 * s + .12 * q.y) * (sol ? 1 - .28 * Math.exp(-Math.max(0, y + .1) / (.18 * sol * 2)) : 1) * f; this.point(P.getX(i), y, P.getZ(i), C.r * e, C.g * e, C.b * e); } return this;
  }
  boite(m, t, c, o) { return this.poser(new THREE.BoxGeometry(...t), m, c, o); }
  tube(m, r0, r1, h, c, n = 7, o) { return this.poser(new THREE.CylinderGeometry(r1, r0, h, n), m, c, o); }
  boule(m, r, c, d = 1, o) { return this.poser(new THREE.IcosahedronGeometry(r, d), m, c, d > 1 ? { lisse: 1, v: 0, ...o } : o); }
  cone(m, r, h, c, n = 7, o) { return this.poser(new THREE.ConeGeometry(r, h, n), m, c, o); }
  fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, this.n * 3), 3)); g.setAttribute('lum', new THREE.BufferAttribute(this.C.slice(0, this.n * 4), 4, true)); g.computeBoundingSphere(); this.P = this.C = null; return g; }
}
