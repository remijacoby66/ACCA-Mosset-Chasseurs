// Cliché du décor : tant que la caméra ne bouge pas, le décor est dessiné une seule fois (couleur et profondeur), puis réaffiché d'un bloc.
import * as THREE from './vendor/three.module.min.js';
import { FIXE } from './decor.js';
import { Eclat } from './eclat.js';

const ECRAN = 2;
let SUR = false;   // la carte graphique a déjà été vérifiée : inutile de recommencer à chaque ouverture
export class Cliche {
  constructor(r, scene, lissage = 4, eclat = false) {
    this.e = eclat ? new Eclat(r) : null; this.foyer = 26; this.nuit = this.neige = 0;
    this.lissage = lissage; this.verifie = SUR;
    this.r = r; this.s = scene; this.vieux = true; this.permis = true; this.cle = ''; this.poses = 0;
    const m = this.m = new THREE.ShaderMaterial({ uniforms: { c: { value: null }, p: { value: null }, b: { value: null }, k: { value: 0 } }, depthFunc: THREE.AlwaysDepth, toneMapped: false,
      vertexShader: 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D c, b; uniform highp sampler2D p; uniform float k; varying vec2 u; void main() { vec3 a = texture2D(c, u).rgb; if (k > 0.) a = mix(a, texture2D(b, u).rgb, k); gl_FragColor = vec4(a, 1.); gl_FragDepth = texture2D(p, u).r;\n#include <colorspace_fragment>\n}' });
    const o = this.o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = -1000; o.layers.set(ECRAN); o.visible = false; scene.add(o); this.v = new THREE.Vector2();
  }
  /** À appeler quand le décor change : tableau, lumière, taille… */
  perimer() { this.vieux = true; }
  _prendre(cam) {
    const r = this.r, v = r.getDrawingBufferSize(this.v); if (!this.t || this.t.width !== v.x || this.t.height !== v.y) { this._jeter(); const d = new THREE.DepthTexture(v.x, v.y, THREE.UnsignedIntType); this.t = new THREE.WebGLRenderTarget(v.x, v.y, { samples: this.lissage, colorSpace: THREE.SRGBColorSpace, depthTexture: d, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.m.uniforms.c.value = this.t.texture; this.m.uniforms.p.value = d; }
    this.o.visible = false; cam.layers.set(FIXE); r.setRenderTarget(this.t); r.render(this.s, cam); r.setRenderTarget(null); if (this.e) { const f = this.s.background; this.m.uniforms.b.value = this.e.finir(this.t, cam, this.foyer, this.nuit, this.neige); this.s.background = f; } this.vieux = false; this.poses++;
  }
  direct(cam) { this.o.visible = false; cam.layers.set(0); cam.layers.enable(FIXE); this.r.render(this.s, cam); }
  _rapide(cam) { const f = this.s.background; this.s.background = null; this.o.visible = true; cam.layers.set(0); cam.layers.enable(ECRAN); this.r.render(this.s, cam); this.o.visible = false; this.s.background = f; }
  /** fixe : la caméra et la lumière n'ont pas changé depuis l'image d'avant. points : endroits de l'écran où l'on sait voir quelqu'un. */
  dessiner(cam, fixe, points, dt = .03) { const K = this.m.uniforms.k; if (!fixe || !this.verifie || !this.e) K.value = 0; else if (!this.vieux) K.value = Math.min(1, K.value + dt * 2.6);
    if (this.repos > 0) { this.repos--; fixe = false; } if (this.r.getContext().isContextLost()) return; if (!this.permis || !fixe) { this.vieux = true; return this.direct(cam); }
    if (this.vieux) this._prendre(cam); if (points && !this.verifie) return this._verifier(cam, points); this._rapide(cam);
  }
  /** Une seule fois : on compare avec un dessin normal. Si la carte graphique du téléphone s'y prend mal, on s'en passe. */
  _verifier(cam, points) {
    const g = this.r.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, lire = () => { const o = [], b = new Uint8Array(W * 4), p = new Uint8Array(4); for (const y of [.2, .5, .8]) { g.readPixels(0, Math.floor(H * y), W, 1, g.RGBA, g.UNSIGNED_BYTE, b); for (let i = 0; i < W * 4; i += 28) o.push(b[i], b[i + 1], b[i + 2]); } for (const [x, y] of points) { g.readPixels(Math.floor(x * W), Math.floor((1 - y) * H), 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); for (let k = 0; k < 6; k++) o.push(p[0], p[1], p[2]); } return o; };
    this._rapide(cam); const a = lire(); this.direct(cam); const b = lire(); let e = 0, faux = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); e += d; if (d > 40) faux++; } this.verifie = true; this.ecart = e / a.length; SUR = this.ecart <= 5 && faux <= a.length * .05; if (this.ecart > 5 || faux > a.length * .05) { this.permis = false; this._jeter(); }
  }
  /** Téléphone qui peine : on garde le cliché simple. */
  simplifier() { if (this.e) { this.e.liberer(); this.e = null; this.m.uniforms.b.value = null; } }
  _jeter() { if (this.t) { this.t.depthTexture.dispose(); this.t.dispose(); this.t = null; } this.e?.jeter(); this.vieux = true; }
  liberer() { this._jeter(); this.e?.liberer(); this.m.dispose(); this.o.geometry.dispose(); }
}
