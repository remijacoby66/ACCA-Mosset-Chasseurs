// Matières des personnages : tissus dessinés par calcul (aucune image à charger) et lumière douce.
import * as THREE from './vendor/three.module.min.js';
import { bruit, hasard, borne, pal, hypot, sin, cos, PI, abs, max, min } from './forme.js';

/** Zones de couleur : chacune a 3 teintes, un motif et un genre de matière. */
export const Z = Object.fromEntries(['peau', 'levre', 'oeil', 'cil', 'sourcil', 'cheveux', 'barbe', 'bouche', 'coiffe', 'coiffe2', 'coiffe3', 'haut', 'haut2', 'dessous', 'gilet', 'bande', 'bord', 'pantalon', 'ceinture', 'cuir', 'chaussure', 'semelle', 'lacet', 'monture', 'verre', 'casque', 'mousse', 'metal', 'noir', 'bouton', 'cou', 'sac', 'sac2', 'fourrure', 'elast', 'ecran', 'revers'].map((n, i) => [n, i]));
export const NZ = Object.keys(Z).length;
export const MOTIF = { uni: 0, camo: 1, carreaux: 2, ecossais: 3, jean: 4, maille: 5, polaire: 6, toile: 7, roseaux: 8 };
export const GENRE = { tissu: 0, peau: 1, poil: 2, oeil: 3, bouche: 4, brillant: 5, reflet: 6, metal: 7, fourrure: 8, verre: 9 };

const T = 256;
/** Bruit qui se raccorde d'un bord à l'autre. */
const br = (x, y, f, g) => { const w = (u, v) => bruit((x + u) * f + g * 17, (y + v) * f + g * 31, g), a = x, b = y; return (w(0, 0) * (1 - a) * (1 - b) + w(-1, 0) * a * (1 - b) + w(0, -1) * (1 - a) * b + w(-1, -1) * a * b); };
/** Chaque motif rend [part de la 2e teinte, part de la 3e, relief 0..1 (0,5 neutre)] */
const DESSINS = [
  (x, y) => [0, 0, .5 + br(x, y, 40, 3) * .05],
  (x, y) => { const d = br(x, y, 5, 5) * .06, a = br(x + d, y + d, 4.5, 1) + br(x, y, 11, 2) * .45, b = br(x - d, y + d, 5.5, 4) + br(x, y, 13, 6) * .4, c = br(x, y, 9, 8) + br(x, y, 22, 9) * .3; return [pal(.05, .11, a), pal(.17, .23, b), .5 + (c > .3 ? -.16 : 0) + br(x, y, 34, 7) * .05]; },
  (x, y) => { const b = v => pal(.0, .03, v % .5) * (1 - pal(.25, .28, v % .5)), h = b(x), v = b(y), r = (Math.floor((x + y) * 128) & 1) * .16; return [(h + v) * .5 * (.92 + r * .5), 0, .5]; },
  (x, y) => { const l = (v, c, e) => 1 - pal(e, e + .012, abs(v - c)), h = l(x, .3, .16), v = l(y, .3, .16), f = max(l(x, .72, .012), l(y, .72, .012), l(x, .8, .012), l(y, .8, .012)); return [(h + v) * .46, f * .75, .5]; },
  (x, y) => { const s = ((x * 48 + y * 48) % 1), f = br(x, y * .3, 60, 5); return [borne(.25 + f * .4 + (s < .35 ? .18 : 0)), 0, .5 + br(x, y, 6, 3) * .06]; },
  (x, y) => { const c = (x * 10) % 1, r = sin(c * PI), k = ((y * 22 + (c < .5 ? c : 1 - c) * 1.2) % 1); return [0, 0, .25 + .3 * r + .06 * sin(k * 2 * PI) * r]; },
  (x, y) => [0, 0, .5 + br(x, y, 26, 2) * .10 + br(x, y, 60, 6) * .09],
  (x, y) => { const a = sin(x * 90 * 2 * PI) * .03, b = sin(y * 90 * 2 * PI) * .03; return [borne(br(x, y, 7, 4) * .35), 0, .5 + a + b + br(x, y, 30, 3) * .05]; },
  null,
];
function feuillage() {        // camouflage « sous-bois » : brindilles et feuilles
  const n = T * T, A = new Float32Array(n), B = new Float32Array(n), S = new Float32Array(n).fill(.5), h = hasard(77);
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const x = i / T, y = j / T; A[j * T + i] = pal(-.05, .25, br(x, y, 6, 2)) * .7; S[j * T + i] = .5 + br(x, y, 18, 4) * .13; }
  const feuille = (cx, cy, L, l, a, q) => { const c = cos(a), s = sin(a), R = Math.ceil(L); for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const p = u * c + v * s, r = -u * s + v * c, w = l * (1 - (p / L) ** 2) * (1 + .25 * sin(p * 1.3)); if (abs(p) > L || abs(r) > w) continue; const k = ((cy + v + T * 2) % T | 0) * T + ((cx + u + T * 2) % T | 0); q === 0 ? (A[k] = 1, B[k] = 0) : q === 1 ? (B[k] = 1) : (A[k] = 0, B[k] = 0); S[k] = .5 + (abs(r) < .8 ? -.14 : r > 0 ? .07 : -.03) - (abs(r) > w - 1 ? .12 : 0); } };
  for (let i = 0; i < 210; i++) { const t = i % 5; feuille(h() * T, h() * T, t < 2 ? 22 + h() * 26 : 9 + h() * 9, t < 2 ? 1.6 + h() * 1.8 : 3.5 + h() * 4, h() * 6.3, i % 3); }
  return i => [A[i], B[i], S[i]];
}
let motifs = null, pret = null;
/** appli : tissus déjà calculés dans decor/tissus.webp (même résultat, ~1 s gagnée) ; sans l'image, calcul comme avant. */
export function chargerMotifs(base) {
  return pret || (pret = (async () => {
    try {
      const i = new Image(); i.src = base + 'decor/tissus.webp'; await i.decode(); const h = T * DESSINS.length; if (i.naturalWidth !== T || i.naturalHeight !== h) return;
      const c = document.createElement('canvas'); c.width = T; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, T, h).data; if (!motifs) motifs = enTexture(new Uint8Array(d.buffer));
    } catch (e) { pret = null; }
  })());
}
const enTexture = d => { const t = new THREE.DataArrayTexture(d, T, T, DESSINS.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
export function texMotifs() {
  if (motifs) return motifs; const d = new Uint8Array(T * T * 4 * DESSINS.length);
  DESSINS.forEach((f, l) => { const g = f || feuillage(); for (let j = 0, k = l * T * T * 4; j < T; j++) for (let i = 0; i < T; i++, k += 4) { const v = f ? f((i + .5) / T, (j + .5) / T) : g(j * T + i); d[k] = borne(v[0]) * 255; d[k + 1] = borne(v[1]) * 255; d[k + 2] = borne(v[2]) * 255; d[k + 3] = 255; } });
  return motifs = enTexture(d);
}

const TETE_V = `
attribute vec4 zo; attribute vec2 mv;
uniform vec3 teinte[${NZ * 3}]; uniform vec4 genre[${NZ}]; uniform float oeil; uniform float sourcils; uniform vec3 axe;
flat varying vec3 c1; flat varying vec3 c2; flat varying vec3 c3; flat varying vec4 ge; varying vec2 vT; varying vec3 vN; varying vec3 vP; varying float vO;`;
const CORPS_V = `
vec3 transformed = position; vec3 nn = normal; int iz = int(zo.x + .5);
if (abs(mv.x) > .0001) { float an = mv.x * oeil, ca = cos(an), sa = sin(an); vec2 q = transformed.yz - axe.yz; transformed.yz = axe.yz + vec2(ca*q.x - sa*q.y, sa*q.x + ca*q.y); nn.yz = vec2(ca*nn.y - sa*nn.z, sa*nn.y + ca*nn.z); }
transformed.y += mv.y * sourcils;
{ mat4 bm = skinWeight.x*getBoneMatrix(skinIndex.x) + skinWeight.y*getBoneMatrix(skinIndex.y); vN = normalize((modelMatrix * bindMatrixInverse * bm * bindMatrix * vec4(nn, 0.)).xyz); }
c1 = teinte[iz*3]; c2 = teinte[iz*3+1]; c3 = teinte[iz*3+2]; ge = genre[iz]; vT = uv; vO = zo.y / 255.;`;
const TETE_F = `
flat varying vec3 c1; flat varying vec3 c2; flat varying vec3 c3; flat varying vec4 ge; varying vec2 vT; varying vec3 vN; varying vec3 vP; varying float vO;
uniform mediump sampler2DArray motifs; uniform float eclat; uniform vec4 regard; uniform vec4 fard; uniform vec3 poil;
float h1(float x) { return fract(sin(x*127.1)*43758.5453); }
float n1(float x) { float i = floor(x), f = x - i; f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f*f*(3.-2.*f); return mix(mix(h1(i.x+i.y*57.), h1(i.x+1.+i.y*57.), f.x), mix(h1(i.x+i.y*57.+57.), h1(i.x+i.y*57.+58.), f.x), f.y); }`;
const CORPS_F = `
vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N;
vec3 L = normalize(vec3(.38,.72,.72)), H = normalize(L + V); float g = ge.x, lis = ge.w; vec3 col = c1; float brille = 0., pu = 24., ao = vO; vec3 ombre = vec3(.50,.45,.52); float ndv = max(dot(N,V), 0.);
vec4 mo = texture(motifs, vec3(vT * ge.z, ge.y));
if (g < .5) { col = mix(mix(c1,c2,mo.r),c3,mo.g) * (.5 + mo.b); brille = lis; }
else if (g < 1.5) {
  ombre = vec3(.76,.55,.50); brille = .09; pu = 18.;
  vec2 f = vT; if (f.x < 5.) {
    vec2 j = vec2(abs(f.x) - .098, f.y + .062); col = mix(col, col * vec3(1.02,.74,.68), exp(-dot(j,j)*420.) * fard.x);
    j = vec2(f.x, f.y + .058); col *= mix(vec3(1.), vec3(1.0,.86,.82), exp(-dot(j,j)*1700.));
    if (fard.y > .01) { float m = smoothstep(-.070,-.112, f.y + .018*cos(abs(f.x)*26.)) ; m = max(m, smoothstep(.07,.115,abs(f.x)) * smoothstep(.0,-.05,f.y)); col = mix(col, mix(col*.62, poil, .35), m * fard.y * (.82 + .3*n2(f*520.))); }
    if (fard.z > .01) { vec2 q = f*vec2(150.,150.); float t = smoothstep(.80,.93,n2(q+3.7)) * smoothstep(.115,.04,abs(f.x)) * smoothstep(.055,.03,abs(f.y+.048)); col = mix(col, col*vec3(.80,.60,.48), t*fard.z); }
  } }
else if (g < 2.5) {
  float s = n1(vT.x*7.)*.55 + n1(vT.x*23.+vT.y*2.)*.45; col = mix(c2, c1, .25 + .75*smoothstep(.15,.7,s)); col = mix(col, c3, smoothstep(.72,.98,s)*.30);
  vec3 T3 = normalize(cross(N, vec3(N.z,.25,-N.x))); float th = dot(N, H) + (s-.5)*.16; brille = lis * smoothstep(.55,1.,s+.35); pu = 26.; col += c3 * pow(max(th,0.), 18.) * .75 * lis; ombre = vec3(.42,.36,.42); brille = 0.; }
else if (g < 3.5) {
  vec2 e = vT - regard.xy; float r = length(e), aa = fwidth(r) + .004; col = c1 * mix(vec3(.80,.78,.84), vec3(1.), smoothstep(1.02,.45,length(vT)));
  aa = min(aa, .3); float R = regard.z * (1. + aa*.55), ir = 1. - smoothstep(R-aa, R+aa, r); float an = atan(e.y, e.x); vec3 iris = mix(c2*1.45, c2*.62, smoothstep(.0,.95, .5 - e.y/R*.75)) * (.86 + .22*n1(an*9.+20.)); iris = mix(iris, c2*.22, smoothstep(R*.76, R, r));
  iris = mix(vec3(.012,.010,.014), iris, smoothstep(R*.46-aa, R*.46+aa, r)); col = mix(col, iris, ir);
  col *= mix(.50, 1., smoothstep(.76,.30, vT.y)); vec2 b1 = vT - regard.xy*.75 - vec2(.15,.17)*1.0, b2 = vT - regard.xy*.75 + vec2(.15,.16); float w = 1. - smoothstep(.105-aa,.105+aa,length(b1*vec2(1.,.88))); w = max(w, .55*(1. - smoothstep(.05-aa,.05+aa,length(b2)))) * (1. - .92*smoothstep(.06,.17,aa)); diffuseColor.rgb = mix(col * mix(vec3(.72,.70,.76), vec3(1.), smoothstep(-.6,.5,dot(N,L))) * mix(.6,1.,ao), vec3(1.), w) * (1. + eclat*.12);
  brille = -1.; }
else if (g < 4.5) {
  float y = vT.y, x = vT.x; vec3 dent = vec3(.97,.955,.93) * (1. - .16*smoothstep(.42,.5,abs(fract(x*5.)-.5)) ); col = mix(vec3(.20,.035,.035), vec3(.80,.30,.30), smoothstep(.30,.10,y) * (1.-smoothstep(.35,.62,abs(x))) * step(1.5, ge.w)); float bas = mix(.0, .47 + .10*x*x, step(1.5, ge.w)); col = mix(col, dent, smoothstep(bas-.05, bas+.05, y)); col *= mix(1., .52, smoothstep(.80,1.02,y)) * (1. - .45*smoothstep(.72,1.02,abs(x))); ombre = vec3(.8); }
else if (g < 5.5) { col = mix(mix(c1,c2,mo.r),c3,mo.g)*(.5+mo.b); brille = lis; pu = 60.; }
else if (g < 6.5) { col = c1 * (.80 + .30*pow(ndv, 2.)) + .10*step(.5, fract(vT.x*90.))*step(.5, fract(vT.y*90.)); brille = .25; }
else if (g < 7.5) { col = c1 * (.55 + .75*smoothstep(-.3,.9,N.y + N.x*.4)); brille = .8; pu = 40.; }
else if (g < 8.5) { float s = n2(vT*vec2(330.,120.))*.6 + n2(vT*140.)*.4; col = mix(c2, c1, smoothstep(.2,.7,s)); col += c1*pow(1.-ndv, 2.)*.45; }
else { col = mix(c1, c2, smoothstep(-.6,.9,N.y+vT.y)); brille = .9; pu = 90.; }
if (brille > -.5) {
  float l = dot(N, L), k = smoothstep(-.45, .95, l); vec3 lum = mix(ombre, vec3(1.13,1.10,1.05), k); lum *= mix(vec3(.93,.90,.88), vec3(1.03,1.03,1.05), N.y*.5+.5);
  lum *= mix(g > .5 && g < 1.5 ? vec3(.60,.38,.33) : vec3(.38,.33,.38), vec3(1.), ao);
  vec3 c = col * lum; float fr = pow(1. - ndv, 3.2); c += (col*.8 + .05) * vec3(1.,.95,.86) * fr * .42 * smoothstep(-.7,.5,N.y + l*.5) * ao;
  c += vec3(1.,.97,.92) * pow(max(dot(N,H),0.), pu) * brille * ao; diffuseColor.rgb = c * (1. + eclat*.14); }`;

/** Matière d'un personnage : t = { zone: { c: [3 couleurs], motif, ech, genre, lis } } */
export function matiere(t, r) {
  const teinte = Array.from({ length: NZ * 3 }, () => new THREE.Color(.5, .5, .5)), genre = Array.from({ length: NZ }, () => new THREE.Vector4());
  const u = { teinte: { value: teinte }, genre: { value: genre }, oeil: { value: 0 }, sourcils: { value: 0 }, axe: { value: new THREE.Vector3() }, motifs: { value: texMotifs() }, eclat: { value: 0 }, regard: { value: new THREE.Vector4(0, 0, .5, 0) }, fard: { value: new THREE.Vector4() }, poil: { value: new THREE.Color() } };
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TETE_V).replace('#include <begin_vertex>', CORPS_V).replace('#include <project_vertex>', '#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TETE_F).replace('#include <map_fragment>', CORPS_F);
  };
  m.customProgramCacheKey = () => 'chasseur-3d'; teindre(u, t, r); return { m, u };
}
/** Change les couleurs sans rien remodeler. */
export function teindre(u, t, r = {}) {
  for (const k in t) { const i = Z[k], d = t[k], [a, b = a, c = b] = d.c; u.teinte.value[i * 3].set(a); u.teinte.value[i * 3 + 1].set(b); u.teinte.value[i * 3 + 2].set(c); u.genre.value[i].set(GENRE[d.genre || 'tissu'], MOTIF[d.motif || 'uni'], d.ech || 3, d.lis ?? .04); }
  if (r.axe) u.axe.value.set(...r.axe); if (r.iris) u.regard.value.z = r.iris; if (r.fard) u.fard.value.set(...r.fard); if (r.poil) u.poil.value.set(r.poil);
}
