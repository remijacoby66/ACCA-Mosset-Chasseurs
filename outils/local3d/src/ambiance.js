// Lumière du jour, brume, pluie et neige. Les ombres du décor restent celles calculées d'avance : on ne change que les teintes.
import * as THREE from './vendor/three.module.min.js';

const v3 = (...a) => new THREE.Vector3(...a), c3 = h => { const c = new THREE.Color(h); return v3(c.r, c.g, c.b); };
/** ciel : du haut vers l'horizon puis le bas ; dehors et dedans : teinte de la lumière ; voile : couleur et force de la brume */
const MOMENTS = {
  jour: { ciel: ['#5fa3dc', '#a5d0ee', '#e6f2f6', '#bcd6e2'], dehors: [1, 1, 1], dedans: [1, 1, 1], perso: [1, 1, 1], lampes: 0, soleil: [1.15, .92, .56], jet: 1, voile: '#bcd6ea', force: 0, debut: 9, brume: .52, etoiles: 0 },
  matin: { ciel: ['#8fb0cc', '#e6cdb8', '#f7dfc0', '#dcd6c6'], dehors: [1.02, .93, .84], dedans: [1, .965, .92], perso: [1, .98, .95], lampes: .3, soleil: [1.25, .80, .40], jet: .85, voile: '#ecdcc6', force: .58, debut: 7, brume: .74, etoiles: 0 },
  soir: { ciel: ['#27365f', '#7d5a86', '#ee8f66', '#544a5c'], dehors: [.42, .37, .50], dedans: [.80, .67, .58], perso: [.97, .87, .78], lampes: 1, soleil: [.34, .14, .05], jet: .5, voile: '#8a6078', force: .42, debut: 9, brume: .42, etoiles: .4 },
  nuit: { ciel: ['#0d1730', '#1b294b', '#34456c', '#1c2436'], dehors: [.19, .27, .50], dedans: [.76, .64, .56], perso: [.95, .86, .78], lampes: 1.15, soleil: [.05, .09, .19], jet: .55, voile: '#22315a', force: .46, debut: 9, brume: .5, etoiles: 1 },
};
const TEMPS = {
  clair: null,
  brume: { ciel: ['#a9b6bc', '#ccd4d5', '#dfe3e0', '#cfd6d3'], dehors: [.92, .95, .96], dedans: [.98, .98, .98], lampes: .3, ombre: .30, voile: '#d8dedc', force: .97, debut: 4.6 },
  pluie: { ciel: ['#62737f', '#93a2aa', '#b4bfc1', '#94a2a3'], dehors: [.62, .69, .72], dedans: [.95, .94, .93], lampes: .45, ombre: 0, voile: '#a3b0b4', force: .62, debut: 6 },
  neige: { ciel: ['#9fb3c4', '#cfdae2', '#edf1f3', '#e2e9ed'], dehors: [.94, .98, 1.05], dedans: [.99, .98, .97], lampes: .3, ombre: .30, voile: '#e4ebef', force: .62, debut: 6.5 },
};
const U = { uDehors: { value: v3(1, 1, 1) }, uDedans: { value: v3(1, 1, 1) }, uVoile: { value: new THREE.Vector4(1, 1, 1, 0) }, uDebut: { value: 9 }, uLampes: { value: 0 }, uNeige: { value: 0 }, uPluie: { value: 0 }, uSaison: { value: new THREE.Vector4(1, 1, 1, 0) }, uFeu: { value: 0 }, uSoleil: { value: v3(0, 0, 0) }, uBrume: { value: 0 }, uVert: { value: 0 }, uGivre: { value: 0 }, uGazon: { value: null }, uOmbre: { value: null }, uVers: { value: new THREE.Matrix4() }, uJet: { value: 0 }, uPli: { value: new THREE.Vector4(0, 0, 999, 0) }, uSens: { value: new THREE.Vector2(0, -1) } };
/** Le soleil entre par la fenêtre du bureau : centre, demi-taille, et pente du rayon par mètre parcouru vers la gauche. */
export const JOUR = { x: 4.62, y: 1.56, z: -1.22, h: .47, l: .42, py: .58, pz: -.22 };
/** Teinte des personnages, partagée par tous. */
/** Part de soleil reçue à cet endroit, de 0 à 1 */
export const auSoleil = (x, y, z) => { const d = JOUR.x - x, a = Math.abs(z + d * JOUR.pz - JOUR.z), b = Math.abs(y + d * JOUR.py - JOUR.y), f = (v, m) => Math.min(1, Math.max(0, (m + .12 - v) / .2)); return d > .2 ? f(a, JOUR.l) * f(b, JOUR.h) : 0; };
export const LUMIERE = { value: v3(1, 1, 1) };

// normale rangée dans un carré, et brillant (0 mat, 1 laque, 2 verre, 3 fenêtre éclairée la nuit) dans la partie entière
const POLI = `
  { float k = floor(uv.x * .5 + .002); vec2 e = vec2(uv.x - k * 2. - .5, uv.y - .5) / .49; vec3 n = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x < 0. ? -1. : 1., n.z < 0. ? -1. : 1.); vPoli = vec4(normalize(n), k); }`;
/* Le terrain s'incurve derrière le local : même vu d'en haut, on garde des collines et du ciel en haut de l'écran. uPli : force, début, point de tangence, pente. */
const PLI = `
  if (uPli.x > 0.) { float s = dot(vMonde.xz, uSens) - uPli.y; if (s > 0.) { float m = min(s, uPli.z), y = -uPli.x * m * m - uPli.w * (s - m) - .17 * max(0., s - max(uPli.z, 44.)); gl_Position = projectionMatrix * viewMatrix * vec4(vMonde.x, vMonde.y + y, vMonde.z, 1.); } }`;
const N = v => v.toFixed(3), FRAG = `
  vec2 aS = abs(vMonde.xz); float dd = smoothstep(4.98, 4.78, aS.x) * smoothstep(4.38, 4.18, aS.y) * smoothstep(-.22, -.10, vMonde.y) * (1. - smoothstep(2.80, 2.86, vMonde.y) * max(step(4.44, aS.x), step(3.98, aS.y))); vec3 aB = outgoingLight;
  #ifdef VERNI
  { vec3 r = normalize(vMonde - cameraPosition); float tz = (-4.05 - vMonde.z) / min(r.z, -.02), tx = (4.66 - vMonde.x) / max(r.x, .02), f = .20 + .80 * pow(1. - min(1., -r.y), 3.), g = .55 + 1.6 * dot(aB, vec3(.33)); vec2 a = vMonde.xy * vec2(1., 0.) + vec2(r.x, -r.y) * tz, b = vec2(vMonde.z, 0.) + vec2(r.z, -r.y) * tx; float s = .05 + .10 * tz;
    aB += f * g * (.36 * uDehors * vec3(.92, 1., .98) * smoothstep(.56 + s, .56 - s, abs(a.x - .62)) * smoothstep(2.0 + s, 2.0 - s, a.y) * exp(-tz * .28) + step(.021, r.x) * .50 * uDehors * smoothstep(.40 + .1 * tx, .40 - .1 * tx, abs(b.x + 1.22)) * smoothstep(.45 + .1 * tx, .45 - .1 * tx, abs(b.y - 1.56)) * exp(-tx * .25)); }
  #endif
  #ifdef POLI
  if (vPoli.w > .5) { vec3 v = normalize(vMonde - cameraPosition), n = normalize(vPoli.xyz), r = reflect(v, n); float f = pow(1. - max(0., -dot(v, n)), 3.), k = vPoli.w > 1.5 ? 1. : 0., s = pow(max(0., dot(r, vec3(.296, .849, .434))), 70.);
    vec3 c = mix(vec3(.10, .13, .07), mix(vec3(.72, .80, .82), vec3(.30, .50, .70), smoothstep(.12, .85, r.y)), smoothstep(-.02, .16, r.y + .05 * sin(r.x * 23.) + .03 * sin(r.x * 51. + 1.))); c += .30 * k * smoothstep(.55, .75, sin(r.x * 5. + r.z * 3. + r.y * 4.));
    if (vPoli.w > 2.5) aB = mix(aB, vec3(3.4, 1.9, .62) / max(uDehors, vec3(.12)), min(1., uLampes)); else aB = aB * (1. - .35 * k) + c * mix(.05 + .40 * f, .26 + .60 * f, k) + vec3(1., .94, .80) * s * mix(.35, .9, k); }
  #endif
  #ifdef FEUILLAGE
  { float l = max(aB.r, aB.g); aB = mix(aB, vec3(.46, .80, .22) * l * (.88 + .16 * sin(vMonde.x * 1.3) * sin(vMonde.z * 1.1)), uVert * .88); aB = mix(aB, vec3(dot(aB, vec3(.34))) * vec3(1.12, .98, .82), uNeige * .62); if (uGivre > .01) { float y = fract(sin(dot(floor(vMonde.xz * 9.), vec2(12.9, 78.2))) * 437.5); aB = mix(l * vec3(.52, .74, .36), vec3(.88, .94, .98) * (.35 + l * 1.25), clamp(smoothstep(.22, .75, l) * .75 + y * .30 - .16, 0., .88)); } }
  #endif
  #ifdef HERBE
  { vec2 p = vMonde.xz; float lo = length(vMonde - cameraPosition), ve = smoothstep(.0, .22, (aB.g - max(aB.r * .90, aB.b)) / max(.02, aB.g)), lu = dot(aB, vec3(.3, .6, .1));
    vec3 t1 = texture2D(uGazon, p * vec2(.42, -.42)).rgb, t2 = texture2D(uGazon, mat2(.139, .054, -.061, .132) * p).rgb; float g1 = t1.g - .5, g2 = t2.g - .5, pres = smoothstep(62., 24., lo);
    float a = sin(p.x * .83 + sin(p.y * .69) * 1.4) * sin(p.y * .97 + sin(p.x * .55) * 1.3), b = sin(p.x * .31 + 1.) * sin(p.y * .27 + sin(p.x * .21) * 2.), c = sin(p.x * 2.9 + sin(p.y * 1.7) * 2.) * sin(p.y * 2.3 + sin(p.x * 2.1) * 1.6);
    vec3 v = mix(vec3(.072, .125, .026), vec3(.205, .280, .070), smoothstep(-.75, .85, a * .55 + b * .6 + c * .22)); v = mix(v, vec3(.28, .27, .090), .45 * smoothstep(.35, 1., b - a * .4));
    v *= clamp(lu / .235, .30, 1.45); vec3 nM = normalize(cross(dFdx(vMonde), dFdy(vMonde))); nM *= sign(nM.y); v *= mix(1., clamp(.42 + .70 * dot(nM, vec3(.58, .72, -.20)), .5, 1.3), smoothstep(9., 20., length(p)));
    v *= 1. + pres * (1.9 * g1 + .6 * g2) + .35 * g2; v.r *= 1. + g1 * .5 * pres; aB = mix(aB * (1. + .5 * g1 * pres), v, ve);
    // plaques de terre du premier plan
    vec2 e1 = (p - vec2(-2.2, 11.7)) / vec2(1.15, .62), e2 = (p - vec2(4.3, 11.2)) / vec2(1.05, .55); float te = 1. - min(length(e1), length(e2)) + 1.1 * g1 + .5 * g2; aB = mix(aB, vec3(.215, .125, .062) * (1. + .9 * g2 + .4 * g1) * clamp(lu / .235, .5, 1.3), smoothstep(-.02, .22, te)); }
  #endif
  #ifdef PEUT_NEIGER
  if (uNeige > .01) { vec3 nM = normalize(cross(dFdx(vMonde), dFdy(vMonde))); float s = smoothstep(.12, .92, abs(nM.y) + .10 * sin(vMonde.x * 5.1) * sin(vMonde.z * 4.3 + vMonde.y * 3.)); aB = mix(aB, vec3(.80, .86, .93) * (.72 + .45 * min(1., dot(aB, vec3(1.1)))), s * uNeige * (1. - dd) * .93); }
  #endif
  // sous la pluie, tout ce qui est dehors fonce ; l'eau se ramasse en flaques dans les creux de la pelouse
  float flaque = 0.; if (uPluie > .01 && dd < .99) { aB *= mix(vec3(1.), vec3(.60, .66, .70), uPluie * (1. - dd));
    #ifdef HERBE
    vec2 p = vMonde.xz; vec2 q = p + .16 * vec2(sin(p.y * 3.1 + 1.3 * sin(p.x * 2.3)), sin(p.x * 2.7 + 1.1 * sin(p.y * 3.7))) + .035 * vec2(sin(p.y * 13. + p.x * 4.), sin(p.x * 11. - p.y * 5.)); float c = sin(q.x * 1.25 + sin(q.y * .83 + .6) * 1.7) * sin(q.y * 1.62 + sin(q.x * .71 + 2.) * 1.5) * .72 + .28 * sin(q.x * .47 + 2.1) * sin(q.y * .59 + .4), v = smoothstep(16., 11., length(p)) * uPluie * (1. - dd);
    flaque = smoothstep(.60, .645, c) * v; aB = mix(aB, aB * vec3(.58, .47, .37), smoothstep(.44, .60, c) * v);
    #endif
  }
  if (uSaison.a > .01) { float ve = smoothstep(.0, .5, (aB.g - max(aB.r * .92, aB.b)) / max(.02, aB.g)) * (1. - dd) * uSaison.a; aB = mix(aB, uSaison.rgb * aB.g * 1.05, ve); }
  vec3 aL = mix(uDehors, uDedans, dd);
  #ifdef OMBRES
  if (uJet > .01 && dd < .99) { // vraies ombres du soleil (ou de la lune), au bord un peu flou
    vec3 q = (uVers * vec4(vMonde, 1.)).xyz; vec2 b = min(q.xy, 1. - q.xy); float e = 1.;
    if (min(b.x, b.y) > .0 && q.z < 1.) { float z = q.z - .0011; vec2 r = vec2(.00085, .00128); e = .28 * texture(uOmbre, vec3(q.xy, z)) + .18 * (texture(uOmbre, vec3(q.xy + r * vec2(.9, .4), z)) + texture(uOmbre, vec3(q.xy + r * vec2(-.4, .9), z)) + texture(uOmbre, vec3(q.xy + r * vec2(-.9, -.4), z)) + texture(uOmbre, vec3(q.xy + r * vec2(.4, -.9), z))); e = mix(1., e, smoothstep(0., .05, min(b.x, b.y))); }
    aL *= mix(vec3(1.), mix(vec3(.46, .55, .74), vec3(1.17, 1.09, .92), e), uJet * (1. - dd)); }
  #endif
  if (uLampes > .01) { vec3 a = vMonde - vec3(-1.02, 2.1, -3.4), b = vMonde - vec3(3.9, 1.1, -1.7), c = vMonde - vec3(3.3, .5, 3.05), d = vMonde - vec3(-8.2, .2, 7.4);
    aL += uLampes * (dd * (vec3(.52, .33, .14) * exp(-dot(a, a) * .16) + vec3(.40, .27, .12) * exp(-dot(b, b) * .30) + vec3(.55, .26, .08) * exp(-dot(c, c) * .34)) + vec3(1.25, .60, .20) * exp(-dot(d, d) * .085) * (1. - dd));
    // la lumière du local déborde sur l'herbe : par les deux côtés ouverts, par la porte et par la fenêtre
    vec2 h = max(aS - vec2(4.7, 4.1), 0.); float o = max(smoothstep(3.7, 5.4, vMonde.z), smoothstep(4.3, 6., -vMonde.x)) * exp(-length(h) * .60), ar = -4.1 - vMonde.z, dr = vMonde.x - 4.7;
    o += .9 * step(0., ar) * smoothstep(.95 + ar * .42, .45 + ar * .20, abs(vMonde.x - .62)) * exp(-ar * .42) + .7 * step(.3, dr) * smoothstep(.75 + dr * .42, .30 + dr * .20, abs(vMonde.z + 1.22)) * exp(-dr * .42);
    aL += uLampes * (1. - dd) * vec3(1.35, .80, .33) * min(1., o) * exp(-max(0., vMonde.y - 1.4) * .7); }
  if (dd > .01) { float d = ${N(JOUR.x)} - vMonde.x, s = .010 + .011 * d; vec2 q = vec2(vMonde.z + d * ${N(JOUR.pz)} - (${N(JOUR.z)}), vMonde.y + d * ${N(JOUR.py)} - ${N(JOUR.y)}), a = abs(q);
    aL += uSoleil * dd * step(.22, d) * smoothstep(${N(JOUR.l)} + s, ${N(JOUR.l)} - s, a.x) * smoothstep(${N(JOUR.h)} + s, ${N(JOUR.h)} - s, a.y) * (1. - .8 * smoothstep(.030 + s * .5, .008, a.x)) * (1. - .8 * smoothstep(.030 + s * .5, .008, abs(q.y - .04))); }
  if (uFeu > .01) { vec3 p = vMonde - vec3(3.5, .5, 2.7); aL += uFeu * dd * vec3(.36, .15, .03) * exp(-dot(p, p) * .13); }
  vec3 aF = aB * aL;
  if (flaque > .01) { vec3 v = normalize(vMonde - cameraPosition); vec2 p = vMonde.xz; float f = .30 + .70 * pow(1. - min(1., -v.y), 2.), o = .5 + .5 * sin(p.x * 2.1 + sin(p.y * 3.3)) * sin(p.y * 1.7 + 2. * sin(p.x * 1.1)); vec3 ciel = uVoile.rgb * mix(vec3(.13, .18, .22), vec3(.40, .50, .58), smoothstep(.25, .95, o)); float l = exp(-max(0., vMonde.z - 4.5) * .55) * smoothstep(5.6, 3.4, abs(p.x)) * step(4.2, p.y); ciel += uLampes * vec3(1., .62, .27) * l * smoothstep(.55, 1., o) * .30; aF = mix(aF, mix(aF * .35, ciel, .55 + .45 * f), flaque * .94); }
  outgoingLight = mix(aF, uVoile.rgb, uVoile.a * (1. - dd) * smoothstep(uDebut, uDebut + 19., length(vMonde.xz)));
  outgoingLight = mix(outgoingLight, uVoile.rgb, uBrume * (1. - dd) * smoothstep(26., 105., length(vMonde.xz)) * exp(-max(0., vMonde.y - 6.) * .05));
  { float l = dot(outgoingLight, vec3(.25, .65, .10)); outgoingLight = max(vec3(0.), mix(vec3(l), outgoingLight, 1.12)); outgoingLight = mix(outgoingLight, outgoingLight * outgoingLight * (3. - 2. * min(outgoingLight, vec3(1.))) , .28 * step(l, .98)); }
  #include <opaque_fragment>`;
export const ambiant = {
  avecOmbres: false, /* à choisir avant de construire le décor : un téléphone modeste s'en passe */
  ombre: { carte: U.uOmbre, vers: U.uVers },
  lampes: 0, uDehors: U.uDehors, uNeige: U.uNeige, uLampes: U.uLampes, uSaison: U.uSaison, uFeu: U.uFeu, uSoleil: U.uSoleil, uVert: U.uVert, uGivre: U.uGivre, uGazon: U.uGazon, uJet: U.uJet,
  /** À chaque image : la caméra regarde (0, y, z) ; part = hauteur de l'horizon dans l'écran (0 centre, 1 tout en haut). */
  courber(cam, inc, part = .70, debut = 11.5, bosse = 4.2) {
    const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; U.uSens.value.set(-e[8] / l, -e[10] / l); const a = Math.asin(Math.max(-1, Math.min(1, e[9]))), p = a - Math.atan(Math.tan(cam.fov / 2 * Math.PI / 180) * part), t = Math.tan(p), D = -(cam.position.x * U.uSens.value.x + cam.position.z * U.uSens.value.y), C = cam.position.y - bosse - t * (D + debut);
    if (p < .02 || C < 1.2) { const k = C < 1.2 && p >= .02 ? .3 : 0; U.uPli.value.set(k ? t * t / 4.8 : 0, debut, k ? 2.4 / t : 999, t); return; } U.uPli.value.set(t * t / (4 * C), debut, 2 * C / t, t);
  },
  brancher(s, neige, verni, genre) {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', 'varying vec3 vMonde; uniform vec4 uPli; uniform vec2 uSens;' + (genre === 1 ? ' varying vec4 vPoli;' : '') + '\n#include <common>').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mW = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nmW = instanceMatrix * mW;\n#endif\nvMonde = (modelMatrix * mW).xyz;' + PLI + (genre === 1 ? POLI : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', (ambiant.avecOmbres ? '#define OMBRES\n' : '') + (neige ? '#define PEUT_NEIGER\n' : '') + (verni ? '#define VERNI\n' : '') + (genre === 1 ? '#define POLI\nvarying vec4 vPoli;\n' : genre === 2 ? '#define FEUILLAGE\n' : genre === 3 ? '#define HERBE\n' : '') + 'varying vec3 vMonde; uniform vec3 uDehors, uDedans, uSoleil; uniform vec4 uVoile, uSaison; uniform float uDebut, uLampes, uNeige, uPluie, uFeu, uBrume, uVert, uGivre, uJet; uniform sampler2D uGazon;\n#ifdef OMBRES\nuniform highp sampler2DShadow uOmbre; uniform highp mat4 uVers;\n#endif\n#include <common>').replace('#include <opaque_fragment>', FRAG);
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
  const m = MOMENTS[moment], t = TEMPS[temps], V = a => v3(...a), r = { ciel: m.ciel.map(c3), dehors: V(m.dehors), dedans: V(m.dedans), perso: V(m.perso), soleil: V(m.soleil), lampes: m.lampes, jet: m.jet, voile: c3(m.voile), force: m.force, debut: m.debut, brume: m.brume, etoiles: m.etoiles, neige: 0, pluie: 0 }; if (!t) return r;
  const sombre = moment === 'soir' ? v3(.26, .25, .36) : moment === 'nuit' ? v3(.10, .13, .22) : moment === 'matin' ? v3(1, .94, .88) : v3(1, 1, 1);
  r.ciel = r.ciel.map((c, i) => c.lerp(c3(t.ciel[i]).multiply(sombre), .85)); r.dehors.multiply(V(t.dehors)); r.dedans.multiply(V(t.dedans)); r.lampes = Math.max(r.lampes, t.lampes); r.soleil.multiplyScalar(t.ombre); r.jet *= t.ombre * .8; r.voile.lerp(c3(t.voile).multiply(sombre), .85); r.force = Math.max(r.force, t.force); r.debut = Math.min(r.debut, t.debut); r.brume = Math.max(r.brume, .6); r.etoiles = 0; r.neige = temps === 'neige' ? 1 : 0; r.pluie = temps === 'pluie' ? 1 : 0; return r;
}

/** Gouttes ou flocons : un seul objet, animé par la carte graphique, jamais au-dessus de la pièce. */
function chute(neige) {
  const n = neige ? 1100 : 1300, P = [], A = []; let g = 11; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, dans = (x, z) => Math.abs(x) < 5.1 && Math.abs(z) < 4.5;
  while (P.length / 3 < n * (neige ? 1 : 4)) { const x = (h() - .5) * 34, z = (h() - .5) * 34; if (dans(x, z)) continue; let H = 10; for (let e = 0; e < 14; e += .4) if (dans(x + .41 * e, z - .91 * e)) { H = Math.min(10, e * .55); break; } if (H < .8) continue; const p = h(), k = h(); for (let i = 0; i < (neige ? 1 : 4); i++) { P.push(x, H, z); A.push(p, k, i); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('sort', new THREE.Float32BufferAttribute(A, 3));
  if (!neige) { const I = []; for (let i = 0; i < P.length / 3; i += 4) I.push(i, i + 1, i + 3, i, i + 3, i + 2); G.setIndex(I); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, force: { value: 0 }, px: { value: 1 }, teinte: LUMIERE },
    vertexShader: neige ? `attribute vec3 sort; uniform float t, px; varying float a; void main() { float H = position.y, y = H * fract(sort.x - t * (.75 + .5 * sort.y) / H); vec3 p = vec3(position.x + sin(t * .9 + sort.y * 40.) * .35, y - .1, position.z + cos(t * .7 + sort.x * 40.) * .3); a = smoothstep(0., .4, y) * smoothstep(H, H - .5, y); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = px * (.05 + .05 * sort.y) / -q.z; }`
      : `attribute vec3 sort; uniform float t; varying float a; varying float c; void main() { float haut = floor(sort.z * .5), cote = mod(sort.z, 2.) * 2. - 1., H = position.y, y = H * fract(sort.x - t * (10. + 4. * sort.y) / H) + haut * (.40 + 1.05 * sort.y * sort.y); a = (1. - haut) * smoothstep(H + .5, H - .2, y); c = cote; vec4 q = modelViewMatrix * vec4(position.x + y * .10, y - .1, position.z, 1.); q.x += cote * (.0060 + .0085 * sort.y * sort.y); gl_Position = projectionMatrix * q; }`,
    fragmentShader: neige ? `uniform float force; varying float a; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), force * a * .95 * smoothstep(.5, .25, d)); }` : `uniform float force; varying float a, c; void main() { gl_FragColor = vec4(.90, .95, .99, force * a * a * (1. - c * c) * .80); }` });
  const o = neige ? new THREE.Points(G, m) : new THREE.Mesh(G, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false; return o;
}

/** Le rayon visible dans la pièce, et la poussière qui y flotte. Force : part de « soleil ». */
export function rayon(couche) {
  const J = JOUR, P = [], A = [], I = [], n = 7; for (let k = 0; k < n; k++) { const z = J.z + (k / (n - 1) * 2 - 1) * J.l * .92; for (const [x, haut] of [[0, 1], [0, 0], [1, 1], [1, 0]]) { const y0 = J.y + (haut ? 1 : -1) * J.h, d = x ? y0 / J.py : 0; P.push(J.x - d, y0 - d * J.py, z - d * J.pz); A.push(x, haut); } const o = k * 4; I.push(o, o + 1, o + 3, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('pos', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); const com = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const r = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...com, uniforms: { uSoleil: U.uSoleil }, vertexShader: 'attribute vec2 pos; varying vec2 q; void main() { q = pos; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uSoleil; varying vec2 q; void main() { float a = smoothstep(0., .16, q.y) * smoothstep(1., .84, q.y) * (1. - q.x * .82) * smoothstep(0., .06, q.x); gl_FragColor = vec4(uSoleil * a * .070, 1.); }' })); r.layers.set(couche); r.frustumCulled = false; r.renderOrder = 3;
  const m = 46, D = []; for (let i = 0; i < m; i++) D.push(Math.random(), Math.random(), Math.random()); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(D, 3));
  const p = new THREE.Points(G, new THREE.ShaderMaterial({ ...com, uniforms: { uSoleil: U.uSoleil, t: { value: 0 }, px: { value: 1 } }, vertexShader: `uniform float t, px; varying float a; void main() { vec3 s = position; float k = fract(s.x + t * .006 * (s.y - .5)), h = fract(s.y - t * .009 * (.4 + s.z)); float d = .3 + k * 2.6; vec3 p = vec3(${N(J.x)} - d, ${N(J.y)} + (h * 2. - 1.) * ${N(J.h)} - d * ${N(J.py)} + sin(t * .4 + s.z * 40.) * .03, ${N(J.z)} + (fract(s.z + sin(t * .05 + s.x * 9.) * .06) * 2. - 1.) * ${N(J.l)} - d * ${N(J.pz)}); a = step(.05, p.y) * smoothstep(0., .15, h) * smoothstep(1., .85, h) * smoothstep(0., .1, k) * smoothstep(1., .9, k) * (.55 + .45 * sin(t * 1.3 + s.x * 50.)); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = max(1.5, px * (.018 + .014 * s.y) / -q.z); }`, fragmentShader: 'uniform vec3 uSoleil; varying float a; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uSoleil * a * .95 * smoothstep(.5, .1, d), 1.); }' })); p.frustumCulled = false; p.renderOrder = 5;
  return { r, p };
}

/** Ciel de nuit : les étoiles, un peu de Voie lactée, et la lune avec son halo. */
function firmament() {
  let g = 77; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, P = [], A = [], r = 186; for (let i = 0; i < 1150; i++) { const lait = i > 720, a = -Math.PI * 1.06 + h() * Math.PI * 1.12; let e = .02 + Math.pow(h(), 1.3) * .62; if (lait) e = Math.max(.03, .34 + .30 * (a + Math.PI / 2) + (h() + h() + h() - 1.5) * .13); P.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); A.push(lait ? .5 + h() * .5 : h() < .10 ? 2.0 + h() * .7 : .8 + h() * .8, h()); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('ast', new THREE.Float32BufferAttribute(A, 2));
  const o = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { force: { value: 0 }, px: { value: 800 } }, vertexShader: 'attribute vec2 ast; uniform float px; varying vec3 c; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = max(1.6, ast.x * px * .0042); c = mix(vec3(.72, .82, 1.), vec3(1., .90, .74), step(.72, ast.y)) * min(1., .40 + ast.x * .35); }', fragmentShader: 'uniform float force; varying vec3 c; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(c * force * smoothstep(.5, .08, d), 1.); }' })); o.frustumCulled = false;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); { const f = x.createRadialGradient(128, 128, 20, 128, 128, 128); f.addColorStop(0, 'rgba(190,210,255,.50)'); f.addColorStop(.35, 'rgba(150,180,240,.16)'); f.addColorStop(1, 'rgba(120,150,220,0)'); x.fillStyle = f; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fbf6e6'; x.beginPath(); x.arc(128, 128, 40, 0, 7); x.fill(); x.fillStyle = 'rgba(176,178,186,.55)'; for (const [a, b, s] of [[114, 116, 11], [139, 112, 7], [124, 143, 9], [146, 135, 6], [109, 137, 5]]) { x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); l.position.set(70, 36, -165); l.scale.setScalar(26); for (const q of [o, l]) { q.layers.set(1); q.renderOrder = -5; q.visible = false; } return { o, l };
}

export class Ambiance {
  constructor(scene) {
    this.scene = scene; const c = this.toile = document.createElement('canvas'); c.width = 4; c.height = 128; this.fond = new THREE.CanvasTexture(c); this.fond.colorSpace = THREE.SRGBColorSpace; scene.background = this.fond; this.pluie = chute(false); this.neige = chute(true); scene.add(this.pluie, this.neige); this.nuit = firmament(); scene.add(this.nuit.o, this.nuit.l); this.t = 0; const y = rayon(1); this.poussiere = y.p; this.rai = y.r; scene.add(y.r, y.p);
  }
  regler(a, direct) { const l = lireAmbiance(a), cle = l.moment + '/' + l.temps; if (cle === this.cle) return; this.cle = cle; this.ch = l; this.but = cible(l); this.k = 0; if (direct || !this.ici) { this.ici = cible(l); this.k = 1; this.poser(); } }
  poser() {
    const i = this.ici, x = this.toile.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128), c = new THREE.Color(); [0, .3, .5, 1].forEach((p, k) => g.addColorStop(p, c.setRGB(...i.ciel[k]).getStyle())); x.fillStyle = g; x.fillRect(0, 0, 4, 128); this.fond.needsUpdate = true;
    U.uSoleil.value.copy(i.soleil); U.uDehors.value.copy(i.dehors); U.uDedans.value.copy(i.dedans); U.uVoile.value.set(...i.voile, i.force); U.uDebut.value = i.debut; U.uJet.value = this.ombres ? i.jet : 0; U.uBrume.value = i.brume; { const { o, l } = this.nuit; o.visible = l.visible = i.etoiles > .02; o.material.uniforms.force.value = i.etoiles; l.material.opacity = Math.max(0, i.etoiles * 2 - 1); } U.uLampes.value = ambiant.lampes = i.lampes; U.uNeige.value = i.neige; U.uPluie.value = i.pluie; LUMIERE.value.copy(i.perso); for (const [o, f] of [[this.pluie, i.pluie], [this.neige, i.neige]]) { o.visible = f > .01; o.material.uniforms.force.value = f; }
  }
  /** px : hauteur de l'image en pixels, pour la taille des flocons */
  animer(dt, px) {
    this.nuit.o.material.uniforms.px.value = px;
    this.t = (this.t + dt) % 3600; this.change = false; this.pluie.material.uniforms.t.value = this.neige.material.uniforms.t.value = this.t; this.neige.material.uniforms.px.value = this.poussiere.material.uniforms.px.value = px * 2.2; this.poussiere.material.uniforms.t.value = this.t; this.poussiere.visible = this.rai.visible = U.uSoleil.value.x > .04; if (this.k >= 1) return; this.change = true;
    this.k = Math.min(1, this.k + dt / 1.8); const a = this.ici, b = this.but, q = this.k >= 1 ? 1 : 1 - Math.exp(-dt * 3.2); for (const n in b) if (n === 'ciel') a.ciel.forEach((c, i) => c.lerp(b.ciel[i], q)); else if (typeof b[n] === 'number') a[n] += (b[n] - a[n]) * q; else a[n].lerp(b[n], q); this.poser();
  }
  liberer() { this.fond.dispose(); }
}
