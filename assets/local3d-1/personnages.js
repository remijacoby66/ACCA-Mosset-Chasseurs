// Personnages 3D : chargement, squelette, animations.
import * as THREE from './vendor/three.module.min.js';

const E = 0.0071;                 // 1 unité de dessin = 7,1 mm : un chasseur mesure environ 1,72 m
const OS = 11;                    // racine, torse, tête, bras G (2), bras D (2), jambe G (2), jambe D (2)
const lisse = (a, b, k) => a + (b - a) * k;
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

export class Personnages {
  constructor(base) { this.base = base; this.geos = new Map(); this.tex = new Map(); this.taille = 768; }

  // forme du personnage n (1 à 40), chargée seulement quand il est présent
  geometrie(n) {
    if (this.geos.has(n)) return this.geos.get(n);
    const q = fetch(this.base + `avatars/${String(n).padStart(2, '0')}.json`).then(r => r.json()).then(({ m, b }) => {
      const s = atob(b), oct = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) oct[i] = s.charCodeAt(i);
      const nv = m.nv, bin = oct.buffer; let o = 0;
      const p16 = new Int16Array(bin, o, nv * 3); o += nv * 6; const u16 = new Uint16Array(bin, o, nv * 2); o += nv * 4;
      const b8 = new Uint8Array(bin, o, nv * 3); o += nv * 3 + nv % 2; const idx = new Uint16Array(bin, o, m.ni);
      const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4);
      for (let i = 0; i < nv; i++) {
        for (let k = 0; k < 3; k++) pos[i * 3 + k] = p16[i * 3 + k] / 100 * E;
        uv[i * 2] = u16[i * 2] / 65535; uv[i * 2 + 1] = u16[i * 2 + 1] / 65535;
        si[i * 4] = b8[i * 3]; si[i * 4 + 1] = b8[i * 3 + 1]; sw[i * 4 + 1] = b8[i * 3 + 2] / 255; sw[i * 4] = 1 - sw[i * 4 + 1];
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); souder(g);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.3); return { m, g };
    });
    this.geos.set(n, q); return q;
  }

  texture(n) {
    const cle = n; if (this.tex.has(cle)) return this.tex.get(cle);
    const p = (async () => {
      const blob = await fetch(this.base + `avatars/${String(n).padStart(2, '0')}.webp`).then(r => r.blob());
      let src, t = this.taille;
      try { src = await createImageBitmap(blob, t < 768 ? { resizeWidth: t, resizeHeight: t, resizeQuality: 'high', premultiplyAlpha: 'none' } : { premultiplyAlpha: 'none' }); }
      catch { src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(blob); }); }
      const x = new THREE.Texture(src); x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; x.needsUpdate = true; return x;
    })();
    this.tex.set(cle, p); return p;
  }

  async creer(n) {
    const [{ m, g }, t] = await Promise.all([this.geometrie(n), this.texture(n)]);
    const u = { oeil: { value: 0 }, yeux: { value: new THREE.Vector4(...m.eye) }, paupiere: { value: new THREE.Color().setRGB(m.lid[0] / 255 * .93, m.lid[1] / 255 * .9, m.lid[2] / 255 * .9, THREE.SRGBColorSpace) }, eclat: { value: 0 } };
    const mat = new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, alphaToCoverage: true });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 nn = normal; { mat4 bm = skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y); nn = (bindMatrixInverse*bm*bindMatrix*vec4(nn,0.)).xyz; }
          vN = normalize((modelMatrix*vec4(nn,0.)).xyz);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN; uniform float oeil; uniform vec4 yeux; uniform vec3 paupiere; uniform float eclat;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          if (oeil > .01) {
            vec2 a = (vMapUv-yeux.xy)*vec2(1.,1.12), b = (vMapUv-yeux.zw)*vec2(1.,1.12); vec2 d = dot(a,a)<dot(b,b)?a:b;
            float r = length(d)/.0225;
            if (r < 1. && d.y < -.0225 + oeil*.036) { float bas = smoothstep(-.004,0.,d.y-(-.0225+oeil*.036)); diffuseColor.rgb = mix(paupiere, vec3(.05,.03,.02), bas*.85); }
          }
          vec3 N = normalize(vN);
          float l = dot(N, normalize(vec3(.35,.75,.75)));
          diffuseColor.rgb *= mix(.80, 1.13, smoothstep(-.7,.8,l));
          diffuseColor.rgb += vec3(1.,.62,.28)*.10*smoothstep(.1,1.,dot(N,normalize(vec3(.8,.1,.1))))*diffuseColor.rgb;
          diffuseColor.rgb *= 1. + eclat*.14;`);
    };
    mat.customProgramCacheKey = () => 'perso1';
    return new Perso(m, g, mat, u);
  }
}

// adoucit les normales entre l'avant et l'arrière
function souder(g) {
  const p = g.attributes.position, n = g.attributes.normal, M = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; (M.get(k) || M.set(k, []).get(k)).push(i); }
  for (const l of M.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const d = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / d, y / d, z / d); }
}

class Perso {
  constructor(m, g, mat, u) {
    this.meta = m; this.u = u; const J = m.J, os = [], b = (p, x, y, z = 0) => { const o = new THREE.Bone(); o.position.set(x * E, y * E, z * E); if (p) p.add(o); os.push(o); return o; };
    const rac = b(null, 0, 0);                       // 0 racine
    const tor = b(rac, 0, J.hip);                    // 1 torse
    const tet = b(tor, 0, J.chin - 2 - J.hip);       // 2 tête
    const bg = b(tor, J.ax[0], J.ay - J.hip), bg2 = b(bg, -5, -34);   // 3,4
    const bd = b(tor, J.ax[1], J.ay - J.hip), bd2 = b(bd, 5, -34);    // 5,6
    const yh = J.crot + 5;
    const jg = b(rac, J.lx[0], yh), jg2 = b(jg, -2, 42 - yh);         // 7,8
    const jd = b(rac, J.lx[1], yh), jd2 = b(jd, 2, 42 - yh);          // 9,10
    this.o = { rac, tor, tet, bg, bg2, bd, bd2, jg, jg2, jd, jd2 }; this.rac0 = 0; this.tor0 = tor.position.y; this.yh = yh * E;
    const s = this.mesh = new THREE.SkinnedMesh(g, mat); s.boundingSphere = g.boundingSphere; s.add(rac); s.bind(new THREE.Skeleton(os)); s.frustumCulled = true;
    this.groupe = new THREE.Group(); this.groupe.add(s);
    this.hauteur = J.top * E; this.phase = Math.random() * 9; this.marche = 0; this.cligne = 1 + Math.random() * 4; this.regard = 0; this.regardVoulu = 0; this.prochainRegard = Math.random() * 5;
    this.geste = null; this.tg = 0; this.pas = 0;
  }
  jouer(nom, duree = 1.2) { this.geste = nom; this.tg = 0; this.dg = duree; }
  // v : vitesse en m/s
  animer(dt, t, v) {
    const o = this.o, bras = this.meta.arm; this.marche += ((v > .05 ? 1 : 0) - this.marche) * Math.min(1, dt * 9);
    const m = this.marche, r = 1 - m; this.pas += dt * v * 5.6; const f = this.pas, S = Math.sin(f), C = Math.cos(f), tt = t + this.phase;
    // marche de dessin animé : genoux qui plient, corps qui rebondit
    const A = .62 * m, resp = Math.sin(tt * 1.9);
    let jg = S * A, jd = -S * A, gg = Math.max(0, C) * 1.05 * m, gd = Math.max(0, -C) * 1.05 * m;
    let py = Math.abs(C) * .045 * m, rz = -C * .045 * m, ry = S * .10 * m, rx = .07 * m;
    let bg = -S * .62 * m, bd = S * .62 * m, cg = -.35 * m, cd = -.35 * m, ag = 0, ad = 0;
    let tx = -.05 * m + Math.sin(tt * 1.1) * .018 * r, tz = C * .03 * m + Math.sin(tt * .53) * .035 * r, ech = 1 + resp * .008 * r;
    // attente : balancement d'une jambe sur l'autre
    const b = Math.sin(tt * .62) * r; rz += b * .018; const dx = b * .012; ag -= resp * .018 * r; ad += resp * .018 * r; bg += Math.sin(tt * .9) * .05 * r; bd += Math.sin(tt * .8 + 1) * .05 * r;
    this.prochainRegard -= dt; if (this.prochainRegard < 0) { this.regardVoulu = Math.random() < .35 ? 0 : (Math.random() - .5) * .95; this.prochainRegard = 1.6 + Math.random() * 4; }
    this.regard += ((m > .5 ? 0 : this.regardVoulu) - this.regard) * Math.min(1, dt * 5); let tyaw = this.regard;
    let salue = bras[1] === 'w' ? Math.sin(tt * 7) * .10 * (Math.sin(tt * .5) > .55 ? 1 : .12) : 0;
    let g = 0; if (this.geste) { this.tg += dt; const k = this.tg / this.dg; if (k >= 1) this.geste = null; else g = Math.sin(Math.PI * k); }
    if (this.geste === 'saut') { const k = this.tg / this.dg, h = Math.abs(Math.sin(k * Math.PI * 2)); py += h * .16; ech *= 1 + .06 * h - .05 * (1 - h) * g; bg -= .5 * h; bd -= .5 * h; ag -= .5 * h; ad += .5 * h; }
    else if (this.geste === 'salut') { if (bras[1] === 'h') { bd -= 2.5 * g; ad += .25 * g + Math.sin(tt * 13) * .16 * g; cd -= .5 * g; } else if (bras[1] === 'w') salue += Math.sin(tt * 13) * .22 * g; else if (bras[0] === 'h') { bg -= 2.5 * g; ag -= .25 * g + Math.sin(tt * 13) * .16 * g; cg -= .5 * g; } tx += .10 * g; rx += .06 * g; }
    else if (this.geste === 'oui') tx += Math.sin(this.tg * 11) * .16 * g;
    else if (this.geste === 'penche') { rx += .30 * g; tx += .12 * g; if (bras[0] === 'h') bg -= .8 * g; if (bras[1] === 'h') bd -= .8 * g; }
    else if (this.geste === 'montre') { if (bras[1] === 'h') { bd -= 1.55 * g + Math.sin(tt * 3) * .08 * g; ad -= .1 * g; } else if (bras[0] === 'h') { bg -= 1.55 * g; ag += .1 * g; } tx -= .08 * g; tyaw = Math.sin(tt * 1.4) * .25; }
    else if (this.geste === 'chauffe') { rx += .10 * g; if (bras[0] === 'h') { bg -= 1.05 * g + Math.sin(tt * 9) * .05 * g; cg -= .5 * g; } if (bras[1] === 'h') { bd -= 1.05 * g - Math.sin(tt * 9) * .05 * g; cd -= .5 * g; } }
    else if (this.geste === 'boit') { const q = bras[1] === 'h' ? 1 : bras[0] === 'h' ? 0 : -1; const w = g * (0.75 + .25 * Math.sin(this.tg * 2.2)); if (q === 1) { bd -= 1.1 * w; cd -= 1.35 * w; ad -= .2 * w; } if (q === 0) { bg -= 1.1 * w; cg -= 1.35 * w; ag += .2 * w; } tx -= .10 * w; }
    o.rac.position.y = py; o.rac.position.x = dx; o.rac.rotation.y = ry * .4;
    o.tor.rotation.set(rx, ry, rz); o.tor.scale.set(1, ech, 1); o.tet.rotation.set(tx, tyaw - ry * .8, tz - rz * .6); o.tet.scale.set(1, 1 / ech, 1);
    o.jg.rotation.set(-jg, 0, 0); o.jd.rotation.set(-jd, 0, 0); o.jg2.rotation.x = gg; o.jd2.rotation.x = gd;
    if (bras[0] === 'h') { o.bg.rotation.set(bg, 0, ag); o.bg2.rotation.x = cg; }
    if (bras[1] === 'h') { o.bd.rotation.set(bd, 0, ad); o.bd2.rotation.x = cd; } else if (bras[1] === 'w') o.bd.rotation.set(-.05 * m, 0, salue);
    this.cligne -= dt; if (this.cligne < 0) this.cligne = 2 + Math.random() * 4.5; this.u.oeil.value = this.cligne < .16 ? Math.sin(this.cligne / .16 * Math.PI) : 0;
  }
  liberer() { this.mesh.material.dispose(); this.mesh.skeleton.dispose(); }
}
