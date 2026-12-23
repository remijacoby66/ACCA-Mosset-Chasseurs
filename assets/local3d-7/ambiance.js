// Lumière du jour, brume, pluie et neige. Les ombres du décor restent celles calculées d'avance : on ne change que les teintes.
import * as THREE from './vendor/three.module.min.js';

const v3 = (...a) => new THREE.Vector3(...a), c3 = h => { const c = new THREE.Color(h); return v3(c.r, c.g, c.b); };
/** ciel : du haut vers l'horizon puis le bas ; dehors et dedans : teinte de la lumière ; voile : couleur et force de la brume */
const MOMENTS = {
  jour: { ciel: ['#6fa3cf', '#b9d6e6', '#eef0e2', '#c9d9d2'], dehors: [1, 1, 1], dedans: [1, 1, 1], perso: [1, 1, 1], lampes: 0, voile: '#dfe8e4', force: 0, debut: 9 },
  matin: { ciel: ['#8fb0cc', '#e6cdb8', '#f7dfc0', '#dcd6c6'], dehors: [1.02, .93, .84], dedans: [1, .965, .92], perso: [1, .98, .95], lampes: .3, voile: '#ecdcc6', force: .82, debut: 5.5 },
  soir: { ciel: ['#27365f', '#7d5a86', '#ee8f66', '#544a5c'], dehors: [.42, .37, .50], dedans: [.80, .67, .58], perso: [.97, .87, .78], lampes: 1, voile: '#6f5470', force: .5, debut: 9 },
  nuit: { ciel: ['#0d1730', '#1b294b', '#34456c', '#1c2436'], dehors: [.19, .24, .40], dedans: [.76, .64, .56], perso: [.95, .86, .78], lampes: 1.15, voile: '#1c2947', force: .6, debut: 8 },
};
const TEMPS = {
  clair: null,
  brume: { ciel: ['#a9b6bc', '#ccd4d5', '#dfe3e0', '#cfd6d3'], dehors: [.92, .95, .96], dedans: [.98, .98, .98], lampes: .3, voile: '#d8dedc', force: .97, debut: 4.6 },
  pluie: { ciel: ['#62737f', '#93a2aa', '#b4bfc1', '#94a2a3'], dehors: [.62, .69, .72], dedans: [.95, .94, .93], lampes: .45, voile: '#a3b0b4', force: .62, debut: 6 },
  neige: { ciel: ['#9fb3c4', '#cfdae2', '#edf1f3', '#e2e9ed'], dehors: [.94, .98, 1.05], dedans: [.99, .98, .97], lampes: .3, voile: '#e4ebef', force: .62, debut: 6.5 },
};
const U = { uDehors: { value: v3(1, 1, 1) }, uDedans: { value: v3(1, 1, 1) }, uVoile: { value: new THREE.Vector4(1, 1, 1, 0) }, uDebut: { value: 9 }, uLampes: { value: 0 }, uNeige: { value: 0 }, uSaison: { value: new THREE.Vector4(1, 1, 1, 0) }, uFeu: { value: 0 } };
/** Teinte des personnages, partagée par tous. */
export const LUMIERE = { value: v3(1, 1, 1) };

const FRAG = `
  vec2 aS = abs(vMonde.xz); float dd = smoothstep(4.98, 4.78, aS.x) * smoothstep(4.38, 4.18, aS.y) * smoothstep(-.22, -.10, vMonde.y); vec3 aB = outgoingLight;
  #ifdef PEUT_NEIGER
  if (uNeige > .01) { vec3 nM = normalize(cross(dFdx(vMonde), dFdy(vMonde))); float s = smoothstep(.12, .92, abs(nM.y) + .10 * sin(vMonde.x * 5.1) * sin(vMonde.z * 4.3 + vMonde.y * 3.)); aB = mix(aB, vec3(.80, .86, .93) * (.72 + .45 * min(1., dot(aB, vec3(1.1)))), s * uNeige * (1. - dd) * .93); }
  #endif
  if (uSaison.a > .01) { float ve = smoothstep(.0, .5, (aB.g - max(aB.r * .92, aB.b)) / max(.02, aB.g)) * (1. - dd) * uSaison.a; aB = mix(aB, uSaison.rgb * aB.g * 1.05, ve); }
  vec3 aL = mix(uDehors, uDedans, dd);
  if (uLampes > .01) { vec3 a = vMonde - vec3(-1.02, 2.1, -3.4), b = vMonde - vec3(3.9, 1.1, -1.7), c = vMonde - vec3(3.3, .5, 3.05), d = vMonde - vec3(-8.2, .2, 7.4);
    aL += uLampes * (dd * (vec3(.52, .33, .14) * exp(-dot(a, a) * .16) + vec3(.40, .27, .12) * exp(-dot(b, b) * .30) + vec3(.55, .26, .08) * exp(-dot(c, c) * .34)) + vec3(1.25, .60, .20) * exp(-dot(d, d) * .085) * (1. - dd)); }
  if (uFeu > .01) { vec3 p = vMonde - vec3(3.5, .5, 2.7); aL += uFeu * dd * vec3(.36, .15, .03) * exp(-dot(p, p) * .13); }
  outgoingLight = mix(aB * aL, uVoile.rgb, uVoile.a * (1. - dd) * smoothstep(uDebut, uDebut + 19., length(vMonde.xz)));
  #include <opaque_fragment>`;
export const ambiant = {
  lampes: 0, uDehors: U.uDehors, uNeige: U.uNeige, uLampes: U.uLampes, uSaison: U.uSaison, uFeu: U.uFeu,
  brancher(s, neige) {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', 'varying vec3 vMonde;\n#include <common>').replace('#include <project_vertex>', '#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', (neige ? '#define PEUT_NEIGER\n' : '') + 'varying vec3 vMonde; uniform vec3 uDehors, uDedans; uniform vec4 uVoile, uSaison; uniform float uDebut, uLampes, uNeige, uFeu;\n#include <common>').replace('#include <opaque_fragment>', FRAG);
  },
};

/** Moment de la journée d'après l'heure et la saison. */
export function momentActuel(d = new Date()) { const h = d.getHours() + d.getMinutes() / 60, m = d.getMonth(), soir = [17, 18, 19, 20.2, 21, 21.5, 21.3, 20.5, 19.4, 18.4, 17, 16.6][m], matin = [9.3, 9, 8.3, 8.6, 8, 7.8, 8, 8.4, 8.8, 9.3, 8.8, 9.2][m]; return h < matin - 2.2 || h >= soir + 1.6 ? 'nuit' : h >= soir ? 'soir' : h < matin ? 'matin' : 'jour'; }
/** 'auto', 'soir', 'pluie', 'matin neige' ou {moment, temps} → {moment, temps} */
export function lireAmbiance(a) {
  const o = { moment: 'auto', temps: 'clair' }; if (a && typeof a === 'object') Object.assign(o, a); else for (const m of String(a || 'auto').toLowerCase().split(/[\s,+-]+/)) { if (m in MOMENTS || m === 'auto') o.moment = m; else if (m in TEMPS) o.temps = m; }
  if (!(o.moment in MOMENTS)) o.moment = momentActuel(); if (!(o.temps in TEMPS)) o.temps = 'clair'; return o;
}

function cible({ moment, temps }) {
  const m = MOMENTS[moment], t = TEMPS[temps], V = a => v3(...a), r = { ciel: m.ciel.map(c3), dehors: V(m.dehors), dedans: V(m.dedans), perso: V(m.perso), lampes: m.lampes, voile: c3(m.voile), force: m.force, debut: m.debut, neige: 0, pluie: 0 }; if (!t) return r;
  const sombre = moment === 'soir' ? v3(.26, .25, .36) : moment === 'nuit' ? v3(.10, .13, .22) : moment === 'matin' ? v3(1, .94, .88) : v3(1, 1, 1);
  r.ciel = r.ciel.map((c, i) => c.lerp(c3(t.ciel[i]).multiply(sombre), .85)); r.dehors.multiply(V(t.dehors)); r.dedans.multiply(V(t.dedans)); r.lampes = Math.max(r.lampes, t.lampes); r.voile.lerp(c3(t.voile).multiply(sombre), .85); r.force = Math.max(r.force, t.force); r.debut = Math.min(r.debut, t.debut); r.neige = temps === 'neige' ? 1 : 0; r.pluie = temps === 'pluie' ? 1 : 0; return r;
}

/** Gouttes ou flocons : un seul objet, animé par la carte graphique, jamais au-dessus de la pièce. */
function chute(neige) {
  const n = neige ? 1100 : 1000, P = [], A = []; let g = 11; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, dans = (x, z) => Math.abs(x) < 5.1 && Math.abs(z) < 4.5;
  while (P.length / 3 < n * (neige ? 1 : 2)) { const x = (h() - .5) * 34, z = (h() - .5) * 34; if (dans(x, z)) continue; let H = 10; for (let e = 0; e < 14; e += .4) if (dans(x + .41 * e, z - .91 * e)) { H = Math.min(10, e * .55); break; } if (H < .8) continue; const p = h(), k = h(); for (let i = 0; i < (neige ? 1 : 2); i++) { P.push(x, H, z); A.push(p, k, i); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('sort', new THREE.Float32BufferAttribute(A, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, force: { value: 0 }, px: { value: 1 }, teinte: LUMIERE },
    vertexShader: neige ? `attribute vec3 sort; uniform float t, px; varying float a; void main() { float H = position.y, y = H * fract(sort.x - t * (.75 + .5 * sort.y) / H); vec3 p = vec3(position.x + sin(t * .9 + sort.y * 40.) * .35, y - .1, position.z + cos(t * .7 + sort.x * 40.) * .3); a = smoothstep(0., .4, y) * smoothstep(H, H - .5, y); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = px * (.05 + .05 * sort.y) / -q.z; }`
      : `attribute vec3 sort; uniform float t; varying float a; void main() { float H = position.y, y = H * fract(sort.x - t * (11. + 3. * sort.y) / H) + sort.z * .55; a = sort.z * smoothstep(H + .5, H - .2, y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x + y * .10, y - .1, position.z, 1.); }`,
    fragmentShader: neige ? `uniform float force; varying float a; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), force * a * .95 * smoothstep(.5, .25, d)); }` : `uniform float force; varying float a; void main() { gl_FragColor = vec4(.86, .92, .97, force * a * .55); }` });
  const o = neige ? new THREE.Points(G, m) : new THREE.LineSegments(G, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false; return o;
}

export class Ambiance {
  constructor(scene) {
    this.scene = scene; const c = this.toile = document.createElement('canvas'); c.width = 4; c.height = 128; this.fond = new THREE.CanvasTexture(c); this.fond.colorSpace = THREE.SRGBColorSpace; scene.background = this.fond; this.pluie = chute(false); this.neige = chute(true); scene.add(this.pluie, this.neige); this.t = 0;
  }
  regler(a, direct) { const l = lireAmbiance(a), cle = l.moment + '/' + l.temps; if (cle === this.cle) return; this.cle = cle; this.ch = l; this.but = cible(l); this.k = 0; if (direct || !this.ici) { this.ici = cible(l); this.k = 1; this.poser(); } }
  poser() {
    const i = this.ici, x = this.toile.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128), c = new THREE.Color(); [0, .3, .5, 1].forEach((p, k) => g.addColorStop(p, c.setRGB(...i.ciel[k]).getStyle())); x.fillStyle = g; x.fillRect(0, 0, 4, 128); this.fond.needsUpdate = true;
    U.uDehors.value.copy(i.dehors); U.uDedans.value.copy(i.dedans); U.uVoile.value.set(...i.voile, i.force); U.uDebut.value = i.debut; U.uLampes.value = ambiant.lampes = i.lampes; U.uNeige.value = i.neige; LUMIERE.value.copy(i.perso); for (const [o, f] of [[this.pluie, i.pluie], [this.neige, i.neige]]) { o.visible = f > .01; o.material.uniforms.force.value = f; }
  }
  /** px : hauteur de l'image en pixels, pour la taille des flocons */
  animer(dt, px) {
    this.t = (this.t + dt) % 3600; this.change = false; this.pluie.material.uniforms.t.value = this.neige.material.uniforms.t.value = this.t; this.neige.material.uniforms.px.value = px * 2.2; if (this.k >= 1) return; this.change = true;
    this.k = Math.min(1, this.k + dt / 1.8); const a = this.ici, b = this.but, q = this.k >= 1 ? 1 : 1 - Math.exp(-dt * 3.2); for (const n in b) if (n === 'ciel') a.ciel.forEach((c, i) => c.lerp(b.ciel[i], q)); else if (typeof b[n] === 'number') a[n] += (b[n] - a[n]) * q; else a[n].lerp(b[n], q); this.poser();
  }
  liberer() { this.fond.dispose(); }
}
