// La carte qui s'allume : une petite ampoule par poste de la zone, allumée dès qu'un chasseur y est placé.
import * as THREE from './vendor/three.module.min.js';

const L = 1.42, H = .9, borne = (v, a, b) => Math.min(b, Math.max(a, v)), nb = v => typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(+v) ? +v : null;
// pastilles dessinées d'avance sur la carte : on les recouvre avec le terrain d'à côté, pour ne montrer que les vrais postes
const PASTILLES = [[.161, .218, 0, -70], [.299, .418, 0, 62], [.459, .340, 62, -10], [.629, .199, 0, -62], [.799, .358, 0, 68], [.719, .680, 0, 66], [.499, .860, -66, 0], [.269, .798, -66, 28]];

/** Range les postes sur la carte (0 à 1 en largeur et en hauteur) à partir de leurs vraies positions, sans qu'ils se touchent. */
export function placerPostes(postes, contour) {
  const pts = (contour || []).map(p => Array.isArray(p) ? [nb(p[0]), nb(p[1])] : [nb(p?.lat), nb(p?.lng)]).filter(p => p[0] != null && p[1] != null), geo = postes.map(p => { const a = nb(p.lat), b = nb(p.lng); return a != null && b != null && (a || b) ? [a, b] : null; }), T = [...pts, ...geo.filter(Boolean)], r = { contour: [], places: [] };
  if (T.length > 1) {
    const la = T.map(p => p[0]), lo = T.map(p => p[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), c = Math.cos((a0 + a1) / 2 * Math.PI / 180), ex = L * .84 / Math.max(1e-6, (o1 - o0) * c), ey = H * .80 / Math.max(1e-6, a1 - a0), e = Math.min(ex, ey), gx = Math.min(ex, e * 1.5), gy = Math.min(ey, e * 1.5); // un peu étiré pour profiter de toute la carte
    const f = ([a, b]) => [.5 + (b - (o0 + o1) / 2) * c * gx / L, .5 - (a - (a0 + a1) / 2) * gy / H]; r.contour = pts.map(f); r.places = geo.map(p => p && f(p));
  }
  const n = postes.length, col = Math.max(1, Math.ceil(Math.sqrt(n * 1.6))), lig = Math.ceil(n / col); // sans position connue : bien rangés
  const P = postes.map((_, i) => r.places[i] || [(i % col + .5 + (Math.floor(i / col) % 2 ? .18 : -.18)) / col, (Math.floor(i / col) + .5) / lig]).map(([x, y]) => [x * L, y * H]), d = Math.min(.17, .8 * Math.sqrt(L * H / Math.max(1, n)));
  for (let t = 0; t < 40; t++) { for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let x = P[j][0] - P[i][0], y = P[j][1] - P[i][1], q = Math.hypot(x, y); if (q >= d) continue; if (q < 1e-4) { x = Math.cos(i * 2.4 + j); y = Math.sin(i * 2.4 + j); q = 1; } const k = (d - Math.min(q, d * .98)) / 2 / q; P[i][0] -= x * k; P[i][1] -= y * k; P[j][0] += x * k; P[j][1] += y * k; } for (const p of P) { p[0] = borne(p[0], .08, L - .08); p[1] = borne(p[1], .08, H - .08); } }
  r.places = P.map(([x, y]) => [x / L, y / H]); return r;
}

export class Lampes {
  /** mur : la carte accrochée au mur (THREE.Mesh) */
  constructor(scene, mur) {
    this.mur = mur; this.modele = mur.material.map.image; this.t = 0; this.n = 0; this.part = 0; this.bouge = false; const N = 64, g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('feu', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setDrawRange(0, 0);
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { t: { value: 0 }, px: { value: 1 }, dpr: { value: 1 } },
      vertexShader: `attribute vec3 feu; uniform float t, px, dpr; varying vec2 f; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; f = vec2(feu.x * (.93 + .07 * sin(t * 2.3 + feu.z * 17.)), feu.y); gl_PointSize = max(px * .30 * projectionMatrix[1][1] * .5 / -q.z, 15. * dpr) * (1. + 1.1 * feu.y); }`,
      fragmentShader: `varying vec2 f; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float r = 1. / (1. + 1.1 * f.y), noyau = smoothstep(.36 * r, .24 * r, d), bord = smoothstep(.46 * r, .36 * r, d), e = pow(1. - d, 2.2);
        vec3 eteinte = mix(vec3(.02, .012, .008), vec3(.13, .10, .08), noyau), vive = mix(vec3(.75, .07, .0), vec3(1., .60, .07), noyau) + smoothstep(.16 * r, .02, d) * vec3(0., .4, .5);
        vec3 c = mix(eteinte, vive, f.x); float a = bord * mix(.85, 1., f.x); gl_FragColor = vec4(c * a + vec3(1., .30, .03) * e * (f.x * .8 + f.y * .8) * (1. - a), a);
        #include <colorspace_fragment>
      }` });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = 2; this.o.visible = false; scene.add(this.o); this.cibles = [];
  }
  /** liste : [{id, lat, lng, pris}] ; rend vrai si le dessin de la carte a changé */
  maj(liste, contour, couleur) {
    const P = (liste || []).slice(0, 64), forme = JSON.stringify([P.map(p => [p.id, p.lat, p.lng]), contour, couleur]); let dessin = false;
    if (forme !== this.forme) {
      const avant = this.forme != null; this.forme = forme; const r = placerPostes(P, contour), a = this.g.attributes, q = new THREE.Vector3(); this.mur.updateMatrixWorld(); this.cibles = P.map(p => ({ id: String(p.id), but: 0, v: 0, f: 0, att: 0 }));
      r.places.forEach(([x, y], i) => { q.set((x - .5) * L, (.5 - y) * H, .035).applyMatrix4(this.mur.matrixWorld); a.position.setXYZ(i, q.x, q.y, q.z); a.feu.setXYZ(i, 0, 0, i / 7 % 1); }); a.position.needsUpdate = a.feu.needsUpdate = true; this.n = P.length; this.g.setDrawRange(0, this.n); this.o.visible = this.n > 0; if (avant || P.length || contour?.length) { this._carte(P.length > 0, r.contour, couleur); dessin = true; }
    }
    let k = 0, pris = 0; this.cibles.forEach((c, i) => { const b = P[i].pris ? 1 : 0; pris += b; if (b !== c.but) { c.but = b; if (b) c.att = k++ * .16; this.bouge = true; } }); const plein = this.n > 0 && pris === this.n; if (plein && !this.plein) this.fete = .8 + k * .16; this.plein = plein; this.pris = pris; this.part = this.n ? pris / this.n : 0; return dessin;
  }
  _carte(propre, contour, couleur) {
    const i = this.modele, w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    if (propre) for (const [x, y, dx, dy] of PASTILLES) { const X = x * w, Y = y * h, R = 23, p = document.createElement('canvas'); p.width = p.height = R * 2; const q = p.getContext('2d'), d = q.createRadialGradient(R, R, R * .82, R, R, R); q.drawImage(i, X - R + dx, Y - R + dy, R * 2, R * 2, 0, 0, R * 2, R * 2); d.addColorStop(0, '#000'); d.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = d; q.fillRect(0, 0, R * 2, R * 2); g.drawImage(p, X - R, Y - R); }
    if (contour.length > 2) { const col = /^#[0-9a-f]{6}$/i.test(couleur || '') ? couleur : '#d9480f'; g.beginPath(); contour.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x * w, y * h)); g.closePath(); g.lineJoin = 'round'; g.globalAlpha = .20; g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 13; g.stroke(); g.strokeStyle = col; g.lineWidth = 7; g.stroke(); }
    if (propre) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#a39a86'; g.fillRect(0, 0, w, h); } // carte un peu assombrie : les ampoules ressortent
    const t = new THREE.CanvasTexture(c), m = this.mur.material, v = m.map; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; if (this.peint) v.dispose(); this.peint = true;
  }
  /** px : hauteur de l'image en pixels */
  animer(dt, px, dpr) {
    this.t = (this.t + dt) % 3600; const u = this.m.uniforms; u.t.value = this.t; u.px.value = px; u.dpr.value = dpr; if (this.fete > 0 && (this.fete -= dt) <= 0) { this.cibles.forEach((c, i) => { c.vague = i * .07; }); this.bouge = true; } if (!this.bouge) return;
    const a = this.g.attributes.feu; let vit = this.fete > 0; this.cibles.forEach((c, i) => { if (c.but && c.att > 0) { c.att -= dt; vit = true; return; } if (c.vague != null && (c.vague -= dt) <= 0) { c.vague = null; c.f = .8; } if (c.but && c.v === 0) c.f = 1; c.v += (c.but - c.v) * Math.min(1, dt * 9); if (Math.abs(c.but - c.v) < .01) c.v = c.but; c.f = c.f < .01 ? 0 : c.f * Math.exp(-dt * 3.2); a.setX(i, c.v); a.setY(i, c.f); if (c.v !== c.but || c.f || c.vague != null) vit = true; }); a.needsUpdate = true; this.bouge = vit;
  }
}
