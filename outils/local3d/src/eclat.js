// Finition de l'image quand la vue est posée : creux plus sombres, plancher qui reflète, lumières qui rayonnent et léger flou de maquette.
// Tout est calculé une seule fois sur le cliché du décor : ensuite, cela ne coûte plus rien.
import * as THREE from './vendor/three.module.min.js';

const PLEIN = 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const passe = (un, f) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: PLEIN, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });

export class Eclat {
  constructor(r) {
    this.r = r; this.s = new THREE.Scene(); this.o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.o.frustumCulled = false; this.s.add(this.o); this.cam = new THREE.Camera(); const v = x => ({ value: x }), V2 = () => v(new THREE.Vector2());
    this.fin = passe({ c: v(null), p: v(null), fl: v(null), br: v(null), pi: v(new THREE.Matrix4()), pj: v(new THREE.Matrix4()), cm: v(new THREE.Matrix4()), vm: v(new THREE.Matrix4()), px: V2(), foyer: v(26), nuit: v(0) }, `
      uniform sampler2D c, fl, br; uniform highp sampler2D p; uniform mat4 pi, pj, cm, vm; uniform vec2 px; uniform float foyer, nuit;
      vec3 vue(vec2 q) { vec4 a = pi * vec4(vec3(q, texture2D(p, q).r) * 2. - 1., 1.); return a.xyz / a.w; }
      void main() {
        vec3 col = texture2D(c, u).rgb, P = vue(u); float dist = -P.z;
        // normale : du côté où la surface continue vraiment
        vec3 a1 = vue(u + vec2(px.x, 0.)) - P, a2 = P - vue(u - vec2(px.x, 0.)), b1 = vue(u + vec2(0., px.y)) - P, b2 = P - vue(u - vec2(0., px.y));
        vec3 N = normalize(cross(abs(a1.z) < abs(a2.z) ? a1 : a2, abs(b1.z) < abs(b2.z) ? b1 : b2)); vec3 W = (cm * vec4(P, 1.)).xyz, NW = mat3(cm) * N;
        float bruit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        if (dist < 60.) { // creux et contacts
          float o = 0.; vec2 R = vec2(pj[0][0], pj[1][1]) * .5 / dist; for (int i = 0; i < 22; i++) { float k = (float(i) + bruit) / 22., an = float(i) * 2.39996 + bruit * 6.283; vec3 d = vue(u + vec2(cos(an), sin(an)) * R * .55 * k) - P; float l = dot(d, d); o += max(0., dot(d, N) - .012 - .0012 * dist) / (l + .012) * smoothstep(.55, .10, l) * (.35 + k); }
          o = clamp(1. - o * .030, .42, 1.); col *= mix(vec3(o * o, o * o, o), vec3(o), .5); }
        // plancher ciré
        if (abs(W.y) < .035 && NW.y > .9 && abs(W.x) < 4.62 && abs(W.z) < 4.02) {
          vec3 I = normalize(W - cm[3].xyz), D = reflect(I, vec3(0., 1., 0.)); D = normalize(D + vec3(.010 * (bruit - .5), 0., .010 * (fract(bruit * 7.3) - .5))); vec2 t = abs(W.xz - vec2(-.10, .55)) - vec2(1.45, 1.02), e = (W.xz - vec2(3.0, 2.75)) / vec2(1.55, 1.15); float tapis = smoothstep(-.02, .05, max(t.x, t.y)) * smoothstep(.97, 1.03, length(e));
          vec3 ref = vec3(0.); float w = 0.; for (int i = 1; i < 44; i++) { float s = .035 * float(i) + .0016 * float(i * i) + bruit * .02; vec3 q = W + D * s; vec4 h = pj * (vm * vec4(q, 1.)); vec2 g = h.xy / h.w * .5 + .5; if (g.x < 0. || g.x > 1. || g.y > 1.) break; float z = -vue(g).z, e2 = h.w - z; if (e2 > .02 && e2 < .30) { ref = mix(texture2D(c, g).rgb, texture2D(fl, g).rgb, .9); w = exp(-s * 1.1) * smoothstep(0., .04, min(g.x, 1. - g.x)); break; } }
          float F = .24 + .76 * pow(1. - max(0., -I.y), 4.); vec3 bois = texture2D(c, u).rgb; col += tapis * w * F * ref * .85 * (.55 + .9 * dot(bois, vec3(.33))); col *= 1. - .10 * tapis * w; }
        // flou de maquette, devant et au loin
        float f = max(smoothstep(foyer + 9., foyer + 44., dist) * .78, smoothstep(foyer - 6.5, foyer - 12., dist) * .85); col = mix(col, texture2D(fl, u).rgb, f);
        col += texture2D(br, u).rgb * mix(.55, .95, nuit);
        gl_FragColor = vec4(col, 1.);
      }`);
    this.flou = passe({ c: v(null), d: V2(), seuil: v(0) }, `uniform sampler2D c; uniform vec2 d; uniform float seuil; vec3 l(vec2 q) { vec3 a = texture2D(c, q).rgb; float m = max(a.r, max(a.g, a.b)); return seuil > 0. ? a * smoothstep(seuil, seuil + .35, m) : a; }
      void main() { vec3 s = l(u) * .196; s += (l(u + d) + l(u - d)) * .175; s += (l(u + d * 2.) + l(u - d * 2.)) * .121; s += (l(u + d * 3.) + l(u - d * 3.)) * .065; s += (l(u + d * 4.) + l(u - d * 4.)) * .027; s += (l(u + d * 5.) + l(u - d * 5.)) * .014; gl_FragColor = vec4(s, 1.); }`);
  }
  _cible(w, h, o = {}) { return new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, ...o }); }
  _passe(m, t) { this.o.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.cam); }
  _flouter(src, a, b, pas, seuil) { const F = this.flou.uniforms; F.c.value = src; F.seuil.value = seuil; F.d.value.set(pas / a.width, 0); this._passe(this.flou, a); F.c.value = a.texture; F.seuil.value = 0; F.d.value.set(0, pas / a.height); this._passe(this.flou, b); }
  /** t : le cliché (couleur et profondeur). Rend l'image finie. nuit : 0 à 1. */
  finir(t, cam, foyer, nuit, neige = 0) {
    const w = t.width, h = t.height; if (!this.t || this.t.width !== w || this.t.height !== h) { this.jeter(); const q = (k, n) => Math.max(2, Math.round(n / k)); this.t = this._cible(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.d = [2, 2, 5, 5].map(k => this._cible(q(k, w), q(k, h))); }
    const [a, b, c, d] = this.d; this._flouter(t.texture, a, b, .8, 0); this._flouter(b.texture, c, d, 1.7, .86 + .18 * neige); 
    const F = this.fin.uniforms; F.c.value = t.texture; F.p.value = t.depthTexture; F.fl.value = b.texture; F.br.value = d.texture; F.pi.value.copy(cam.projectionMatrixInverse); F.pj.value.copy(cam.projectionMatrix); F.cm.value.copy(cam.matrixWorld); F.vm.value.copy(cam.matrixWorldInverse); F.px.value.set(1 / w, 1 / h); F.foyer.value = foyer; F.nuit.value = nuit; this._passe(this.fin, this.t); this.r.setRenderTarget(null); return this.t.texture;
  }
  jeter() { if (this.t) { this.t.dispose(); for (const x of this.d) x.dispose(); this.t = null; } }
  liberer() { this.jeter(); this.fin.dispose(); this.flou.dispose(); this.o.geometry.dispose(); }
}
