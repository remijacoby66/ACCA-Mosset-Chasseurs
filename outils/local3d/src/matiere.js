// Matières des personnages : tissus dessinés par calcul (aucune image à charger) et lumière douce.
import * as THREE from './vendor/three.module.min.js';
import { LUMIERE } from './ambiance.js';
import { Z, NZ, MOTIF, GENRE } from './zones.js';
export { Z, NZ, MOTIF, GENRE };
import { bruit, hasard, borne, pal, hypot, sin, cos, PI, abs, max, min } from './forme.js';

const T = 512;
/** Bruit qui se raccorde d'un bord à l'autre. */
const br = (x, y, f, g) => { const w = (u, v) => bruit((x + u) * f + g * 17, (y + v) * f + g * 31, g), a = x, b = y; return (w(0, 0) * (1 - a) * (1 - b) + w(-1, 0) * a * (1 - b) + w(0, -1) * (1 - a) * b + w(-1, -1) * a * b); };
/** Chaque motif rend [part de la 2e teinte, part de la 3e, relief 0..1 (0,5 neutre)] */
const DESSINS = [
  (x, y) => [0, 0, .5 + br(x, y, 40, 3) * .05],
  (x, y) => { const d = br(x, y, 5, 5) * .06, a = br(x + d, y + d, 4.5, 1) + br(x, y, 11, 2) * .45, b = br(x - d, y + d, 5.5, 4) + br(x, y, 13, 6) * .4, c = br(x, y, 9, 8) + br(x, y, 22, 9) * .3; return [pal(.05, .11, a), pal(.17, .23, b), .5 + (c > .3 ? -.16 : 0) + br(x, y, 34, 7) * .05]; },
  (x, y) => { const b = v => pal(.0, .03, v % .5) * (1 - pal(.25, .28, v % .5)), h = b(x), v = b(y), r = (Math.floor((x + y) * 128) & 1) * .16; return [(h + v) * .5 * (.92 + r * .5), 0, .5]; },
  (x, y) => { const l = (v, c, e) => 1 - pal(e, e + .012, abs(v - c)), h = l(x, .3, .16), v = l(y, .3, .16), f = max(l(x, .72, .012), l(y, .72, .012), l(x, .8, .012), l(y, .8, .012)); return [(h + v) * .46, f * .75, .5]; },
  (x, y) => { const s = ((x * 48 + y * 48) % 1), f = br(x, y * .3, 60, 5); return [borne(.25 + f * .20 + (s < .35 ? .18 : 0)), 0, .5 + br(x, y, 6, 3) * .06]; },
  (x, y) => { const c = (x * 10) % 1, r = sin(c * PI), k = ((y * 22 + (c < .5 ? c : 1 - c) * 1.2) % 1); return [0, 0, .25 + .3 * r + .06 * sin(k * 2 * PI) * r]; },
  (x, y) => [0, 0, .5 + br(x, y, 26, 2) * .10 + br(x, y, 60, 6) * .09],
  (x, y) => { const a = sin(x * 90 * 2 * PI) * .03, b = sin(y * 90 * 2 * PI) * .03; return [borne(br(x, y, 7, 4) * .35), 0, .5 + a + b + br(x, y, 30, 3) * .05]; },
  null,
];
function feuillage() {        // camouflage « sous-bois » : taches fondues, branches et feuilles, aux bords lisses
  const n = T * T, A = new Float32Array(n), B = new Float32Array(n), S = new Float32Array(n).fill(.5), h = hasard(77), Q = T / 256;
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const x = i / T, y = j / T, d = br(x, y, 9, 5) * .05, k = j * T + i; A[k] = pal(.02, .10, br(x + d, y - d, 5, 2) + br(x, y, 12, 3) * .35) * .72; B[k] = pal(.14, .20, br(x - d, y + d, 6, 8) + br(x, y, 15, 9) * .35) * .55; S[k] = .5 + br(x, y, 20, 4) * .07; }
  // o : longueur, demi-largeur, angle, courbure ; q : 0 sombre, 1 claire, 2 teinte de fond
  const feuille = (cx, cy, L, l, a, q, cb, tige) => { const c = cos(a), s = sin(a), R = Math.ceil(L + 2); for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const p = u * c + v * s, r = -u * s + v * c - cb * (p / L) ** 2 * L, t = p / L, w = tige ? l * (1.1 - .6 * abs(t)) : l * Math.sqrt(max(0, 1 - t * t)) * (1 - .35 * t); if (abs(t) > 1) continue; const o = borne((w - abs(r)) / 1.4 + .5); if (o <= 0) continue;
    const k = ((cy + v + T * 2) % T | 0) * T + ((cx + u + T * 2) % T | 0), fa = q === 0 ? 1 : 0, fb = q === 1 ? 1 : 0; A[k] += (fa - A[k]) * o; B[k] += (fb - B[k]) * o; const ner = tige ? 0 : 1 - borne(abs(r) / 1.6); S[k] += (.5 - .07 * ner + (r > 0 ? .035 : -.025) - S[k]) * o; } };
  for (let i = 0; i < 150; i++) { const t = i % 5; if (t < 1) feuille(h() * T, h() * T, (34 + h() * 30) * Q, (1.5 + h() * 1.6) * Q, h() * 6.3, i % 2, (h() - .5) * .8, 1); else feuille(h() * T, h() * T, (8 + h() * 8) * Q, (3.6 + h() * 3.2) * Q, h() * 6.3, i % 3, (h() - .5) * .5, 0); }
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
/** appli : l'image des tissus sert à tous les locaux ; sans ceci, elle garde un lien vers chaque local déjà fermé (10 Mo à chaque ouverture). À appeler avant de fermer un rendu ; elle se renvoie toute seule à la carte graphique si on s'en sert encore. */
export const lacherMotifs = () => { if (motifs) motifs.dispose(); };
export function texMotifs() {
  if (motifs) return motifs; const d = new Uint8Array(T * T * 4 * DESSINS.length);
  DESSINS.forEach((f, l) => { const g = f || feuillage(); for (let j = 0, k = l * T * T * 4; j < T; j++) for (let i = 0; i < T; i++, k += 4) { const v = f ? f((i + .5) / T, (j + .5) / T) : g(j * T + i); d[k] = borne(v[0]) * 255; d[k + 1] = borne(v[1]) * 255; d[k + 2] = borne(v[2]) * 255; d[k + 3] = 255; } });
  return motifs = enTexture(d);
}

const TETE_V = `
attribute vec4 zo; attribute vec2 mv;
uniform vec3 teinte[${NZ * 3}]; uniform vec4 genre[${NZ}]; uniform float oeil; uniform float sourcils; uniform float parle; uniform vec3 axe;
flat varying vec3 c1; flat varying vec3 c2; flat varying vec3 c3; flat varying vec4 ge; varying vec2 vT; varying vec3 vN; varying vec3 vP; varying float vO; varying float vC; varying vec3 vR;`;
const CORPS_V = `
vec3 transformed = position; vR = position; vec3 nn = normal; int iz = int(zo.x + .5);
if (abs(mv.x) > .0001) { float an = mv.x * oeil, ca = cos(an), sa = sin(an); vec2 q = transformed.yz - axe.yz; transformed.yz = axe.yz + vec2(ca*q.x - sa*q.y, sa*q.x + ca*q.y); nn.yz = vec2(ca*nn.y - sa*nn.z, sa*nn.y + ca*nn.z); }
transformed.y += mv.y > 0. ? mv.y * sourcils : mv.y * parle;
{ mat4 bm = skinWeight.x*getBoneMatrix(skinIndex.x) + skinWeight.y*getBoneMatrix(skinIndex.y); vN = normalize((modelMatrix * bindMatrixInverse * bm * bindMatrix * vec4(nn, 0.)).xyz); }
c1 = teinte[iz*3]; c2 = teinte[iz*3+1]; c3 = teinte[iz*3+2]; ge = genre[iz]; vT = uv; vO = zo.y / 255.; vC = (zo.z / 255. - .5) * .05;`;
const TETE_F = `
flat varying vec3 c1; flat varying vec3 c2; flat varying vec3 c3; flat varying vec4 ge; varying vec2 vT; varying vec3 vN; varying vec3 vP; varying float vO; varying float vC; varying vec3 vR;
uniform mediump sampler2DArray motifs; uniform float eclat; uniform vec3 lumiere; uniform vec4 regard; uniform vec4 fard; uniform float peint; uniform vec3 oeilP; uniform vec3 poil; uniform vec4 bouche; uniform vec2 rides; uniform vec4 armeA; uniform vec4 armeB;
// ombre portée par la carabine : distance entre le rayon qui va vers la lumière et l'axe de l'arme, plus grosse à la crosse
float ombreArme(vec3 p, vec3 n, vec3 l) { vec3 d = armeB.xyz - armeA.xyz, w = p + n * .004 - armeA.xyz; float a = dot(d, d), b = dot(d, l), c = dot(d, w), e = dot(l, w), k = max(a - b*b, 1e-5), t = clamp((c - b*e) / k, 0., 1.), s = max(0., b*t - e); vec3 q = w + l*s - d*t; float r = mix(armeA.w, armeB.w, smoothstep(.0, .75, t)), f = .006 + s*.16; return (1. - smoothstep(r - f*.6, r + f, length(q))) * smoothstep(.0, .02, s) * smoothstep(-.1, .25, dot(n, l)) * exp(-s*1.6); }
// l'arme cache aussi un peu de ciel au vêtement qu'elle frôle : pénombre large et douce, tout autour
float presArme(vec3 p, vec3 n) { vec3 d = armeB.xyz - armeA.xyz, w = p - armeA.xyz; float t = clamp(dot(w, d)/dot(d, d), 0., 1.), r = mix(armeA.w, armeB.w, smoothstep(.0, .75, t)); vec3 q = w - d*t; float e = max(length(q) - r*.6, .001); return clamp(dot(n, -q)/(e + r), 0., 1.) * exp(-e*e/(.0022 + r*.05)); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d*clamp(dot(q,d)/dot(d,d), 0., 1.)); }
float h1(float x) { return fract(sin(x*127.1)*43758.5453); }
float n1(float x) { float i = floor(x), f = x - i; f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f*f*(3.-2.*f); return mix(mix(h1(i.x+i.y*57.), h1(i.x+1.+i.y*57.), f.x), mix(h1(i.x+i.y*57.+57.), h1(i.x+i.y*57.+58.), f.x), f.y); }
// plis du tissu, en mètres : coudes, aisselles, taille, genoux, chevilles
float vg(float x) { float s = .5 + .5*sin(x); return s*s*(1.6 - .6*s) - .38; }   // pli : une arête fine entre deux creux larges
float plis(vec3 p) {
  float x = abs(p.x), a = atan(p.x - sign(p.x)*.19, p.z), h = 0., b = smoothstep(.150, .185, x) * smoothstep(.60, .66, p.y);
  h += b * (.0036 * vg(p.y*84. + 1.9*sin(a + .6)) * exp(-pow((p.y-.862)/.058, 2.)) + .0026 * vg(p.y*104. + 1.4*sin(a*1. + 2.)) * exp(-pow((p.y-.705)/.034, 2.)));   // coude, poignet
  vec2 q = vec2(x-.150, p.y-1.005); float d = length(q); h += .0030 * vg(atan(q.y, q.x + .012)*4.5 + d*26.) * smoothstep(.012,.05,d) * exp(-d*d*150.) * (1.-b*.75);   // aisselle
  float t = (1.-b) * smoothstep(.56, .64, p.y); h += t * .0024 * vg(p.y*66. + 2.2*sin(p.x*13. + 1.) + x*24.) * exp(-pow((p.y-.735)/.060, 2.)) * smoothstep(.02,.10,x);
  float j = smoothstep(.62, .56, p.y); h += j * (.0032 * vg(p.y*80. + 1.7*sin(p.x*34.)) * exp(-pow((p.y-.352)/.050, 2.)) + .0046 * vg(p.y*112. + 1.2*sin(p.x*30. + 1.)) * smoothstep(.185,.10,p.y) + .0030 * vg((x*1.5 + p.y)*64.) * exp(-pow((p.y-.565)/.040, 2.)) * smoothstep(.13,.05,x));
  return h; }`;
const CORPS_F = `
vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N;
vec3 L = normalize(vec3(.38,.72,.72)), H = normalize(L + V); float g = ge.x, lis = ge.w; vec3 col = c1; float brille = 0., pu = 24., ao = vO; vec3 ombre = vec3(.50,.45,.52); float ndv = max(dot(N,V), 0.);
vec4 mo = texture(motifs, vec3(vT * ge.z, ge.y)); if (ge.y > 3.5 && ge.y < 4.5) mo.r = mix(.30, mo.r, .42);   // jean : moins de stries
if (g < .5) { col = mix(mix(c1,c2,mo.r),c3,mo.g) * (.5 + mo.b); brille = lis;
  vec3 dx = dFdx(vP), dy = dFdy(vP); float pr = length(dx) + length(dy), net = 1. - smoothstep(.006, .016, pr), h = plis(vR); vec2 dh = vec2(dFdx(h), dFdy(h));   // relief seulement quand on est assez près pour le voir
  if (net > .01) { vec3 r1 = cross(dy, N), r2 = cross(N, dx); float de = dot(dx, r1); N = normalize(abs(de)*N - sign(de)*(clamp(dh.x,-pr,pr)*r1 + clamp(dh.y,-pr,pr)*r2) * 3.0 * net); if (!gl_FrontFacing) N = -N; col *= 1. + clamp(h*62., -.20, .12) * net; }
  { float dc = abs(vC), pc = fwidth(vC) + .0002, vu = 1. - smoothstep(.0016, .0045, pc); if (dc < .012 && vu > .01) { float creux = 1. - smoothstep(.0006, .0016 + pc, dc), fil = (1. - smoothstep(.0005, .0009 + pc, abs(dc - .0046))) * smoothstep(.18, .34, abs(fract((vR.x*.7 + vR.y + vR.z*.75)*130.) - .5)); col *= 1. - .42*creux*vu; ao *= 1. - .36*(1. - smoothstep(.0, .0045, dc))*vu; col = mix(col, col*1.28 + .035, fil*.75*vu); } } }
else if (g < 1.5) {
  ombre = vec3(.77,.61,.56); brille = max(.10, lis); pu = lis > .1 ? 46. : 20.;
  vec2 f = vT; if (f.x > 5.) { float o = smoothstep(.160,.178,abs(vR.x)) * step(1.25, vR.y); col = mix(col, col*vec3(1.03,.80,.74), o*.55); }
  if (f.x < 5.) {
    { float cote = smoothstep(.010,.085,vR.z), pf = cote*(1. - smoothstep(.35, 1.1, fwidth(f.x)*620.)); col *= 1. + (n2(f*34. + 7.) - .5)*.050*cote + (n2(f*620.) - .5)*.075*pf; col = mix(col, col*vec3(1.02,.93,.90), smoothstep(.50,.85,n2(f*52. + 21.))*.35*cote); }   // grain et petites nuances de la peau
    { float ax = abs(f.x), yb = bouche.x, wb = bouche.y; vec2 e = vec2(ax, f.y);
      col *= 1. + .05*exp(-dot((e-vec2(.0,yb-.052))*vec2(24.,34.),(e-vec2(.0,yb-.052))*vec2(24.,34.)));                                      // rondeur du menton
      col = mix(col, col*vec3(.82,.60,.54), .42*exp(-pow(e.x/.028,2.) - pow((e.y - yb + .017 + bouche.w*.9)/.0058,2.)));                    // creux sous la lèvre
      vec2 co = vec2(wb + .006, yb + bouche.z*1.05 + .001); col = mix(col, col*vec3(.78,.54,.48), .50*exp(-dot(e-co,e-co)*34000.));                // coin de la bouche
      vec2 A = vec2(.033, yb + .047), B = vec2(max(wb + .018, .060), yb + .006), Mi = (A+B)*.5 + vec2(.0040,.0035); float dn = min(seg(e,A,Mi), seg(e,Mi,B)); float fo = .05 + .16*rides.x + .06*rides.y; col = mix(col, col*vec3(.80,.57,.50), fo*exp(-pow(dn/.0052,2.)) * smoothstep(yb+.052,yb+.034,e.y)*smoothstep(yb+.002,yb+.016,e.y)); col *= 1. + .035*exp(-pow((dn-.012)/.008,2.))*smoothstep(.03,.06,ax);   // pli du sourire
      if (rides.x > .5) { vec2 c = e - vec2(.108,.002); float l = length(c), a = atan(c.y, c.x), k = rides.x*.5; float pt = min(min(abs(a),abs(a-.55)),abs(a+.55))*l; col = mix(col, col*vec3(.80,.58,.51), .55*k*exp(-pow(pt/.0014,2.))*smoothstep(.008,.013,l)*smoothstep(.034,.018,l)*step(0.,c.x)*step(1.5,rides.x));   // pattes d'oie
        float w1 = f.y - .098 - .006*cos(f.x*30.), w2 = f.y - .118 - .006*cos(f.x*27.+.3); col = mix(col, col*vec3(.86,.66,.60), .42*k*(exp(-pow(w1/.0017,2.)) + .8*exp(-pow(w2/.0017,2.)))*smoothstep(.075,.035,ax));
        vec2 g = e - vec2(.066,.004); float rg = length(g*vec2(.92,1.)); col = mix(col, col*vec3(.82,.60,.55), .34*k*exp(-pow((rg-.063)/.0030,2.))*smoothstep(-.030,-.052,g.y)); } }
    vec2 j = vec2(abs(f.x) - .098, f.y + .062); col = mix(col, col * vec3(1.02,.74,.68), exp(-dot(j,j)*300.) * fard.x * 1.05);
    j = vec2(f.x, f.y + .058); col *= mix(vec3(1.), vec3(1.03,.77,.71), exp(-dot(j,j)*1100.)*.55);
    vec2 o = vec2(abs(f.x) - oeilP.x, f.y - oeilP.y) / (.968 * oeilP.z); float ro = length(o * vec2(.94,1.)), hautO = smoothstep(.004,.030,o.y), px = fwidth(ro) + .0008;
    col = mix(col, col * vec3(.70,.47,.42), hautO * smoothstep(-.046,-.012,o.x) * exp(-pow((ro-.0580)/(.0018+px*.5), 2.)) * .55);                      // pli de la paupière
    col = mix(col, col * vec3(.90,.68,.63), hautO * smoothstep(.058,.050,ro) * (.16 + .55*fard.w));                          // paupière
    col = mix(col, col * vec3(.90,.70,.66), smoothstep(-.012,-.032,o.y) * smoothstep(-.050,-.010,o.x) * exp(-pow((ro-.061)/.0065, 2.)) * (.05 + .08*rides.x));          // creux sous l'œil
    col *= 1. + .055 * exp(-dot(vec2(f.x,f.y-.075),vec2(f.x,f.y-.075))*190.) + .05 * exp(-pow(f.x/.010,2.)) * smoothstep(-.05,-.02,f.y) * smoothstep(.03,.0,f.y);   // front et arête du nez
    j = vec2((abs(f.x) - .0165) * 1.15, f.y + .062); float ai = length(j); col *= mix(vec3(1.), vec3(.86,.68,.63), exp(-pow((ai - .0125)/.0045, 2.)) * smoothstep(-.004,.010,j.x) * .55);   // pli des ailes du nez
    j = vec2(f.x, f.y + .083); col *= mix(vec3(1.), vec3(.90,.76,.72), exp(-pow(j.x/.0045,2.) - pow(j.y/.008,2.)) * .5);   // creux au-dessus de la lèvre
    j = vec2(f.x + .006, f.y + .046); brille += .22 * exp(-dot(j,j)*2600.);   // petit reflet au bout du nez
    if (peint > .5) { vec2 q = mat2(.94,-.34,.34,.94) * vec2(abs(f.x) - .096, f.y + .060); float b = (n2(f*90.) - .5) * .008, l = smoothstep(.044,.030,abs(q.x) + b), d1 = smoothstep(.0082,.0062,abs(q.y - .0115) + b*.35), d2 = smoothstep(.0082,.0062,abs(q.y + .0115) + b*.35); vec2 t = vec2(f.x, f.y - .098); float d3 = smoothstep(.0075,.0055,abs(t.y) + b*.35) * smoothstep(.050,.036,abs(t.x) + b); col = mix(col, vec3(.075,.095,.035), max(d1*l, d3)*.88); col = mix(col, vec3(.035,.026,.017), d2*l*.88); }   // peinture de camouflage
    if (fard.y > 1.5) {   // barbe taillée court : des poils peints sur la peau, plus serrés le long de la mâchoire, plus clairs sur la moustache
      float ax = abs(f.x), yb = bouche.x, wb = bouche.y, br = (n2(f*70. + 3.) - .5);
      float li = mix(mix(yb - .006, yb + .014, smoothstep(.055, .104, ax)), .010, pow(smoothstep(.096, .146, ax), 1.6)) + br*.014, ba = smoothstep(.010, -.020, f.y - li);
      float bouc = step(2.5, fard.y); ba *= 1. - mix(.80, .25, bouc)*exp(-pow((ax - .027)/.017, 2.) - pow((f.y - yb + .034)/.014, 2.));   // peau visible de chaque côté de la mouche
      ba *= mix(1., smoothstep(wb + .036, wb + .022, ax + br*.008), bouc);
      float bas = smoothstep(yb + .012, yb - .066, f.y + br*.014), ma = max(smoothstep(yb - mix(.024, .004, bouc), yb - mix(.056, .034, bouc), f.y + br*.012), smoothstep(.078, .112, ax)*mix(.42, 1., bas));
      float ymo = yb + .0315 - .021*pow(ax/(wb + .014), 2.), mou = smoothstep(.0145, .0065, abs(f.y - ymo) + br*.006) * smoothstep(wb + .030, wb + .012, ax);
      float cot = smoothstep(.017, .006, seg(vec2(ax, f.y), vec2(wb + .014, yb + .012), vec2(wb + .020, yb - .040)) + br*.006), mche = exp(-pow(ax/.013, 2.) - pow((f.y - yb + .030 + bouche.w*.8)/.009, 2.));
      float lev = smoothstep(.92, 1.22, length(vec2(ax/(wb + .009), (f.y - yb - bouche.z*.35 + bouche.w*.35)/(.0135 + bouche.w*.62))));
      float d = max(max(ba*mix(mix(.62, .92, bouc), 1., ma), mou*mix(.86, 1., bouc)), max(cot*mix(.80, 1., bouc), mche*.80)) * lev * smoothstep(-.006, .030, vR.z);
      float pente = ax*1.1, s1 = n2(vec2((f.x + sign(f.x)*f.y*.45)*1150., (f.y)*230. + 11.)), s2 = n2(vec2((f.x - f.y*.30)*1500. + 31., f.y*310.)), st = s1*.60 + s2*.40;
      float loin = smoothstep(.35, 1.2, fwidth(f.x)*640.), op = mix(smoothstep(1.02 - d*1.05, 1.16 - d*.80, st + .10), d*.86, loin); d *= 1. - .16*exp(-pow(ax/.034, 2.) - pow((f.y - yb + .060)/.022, 2.)); op *= 1. - .16*exp(-pow(ax/.036, 2.) - pow((f.y - yb + .058)/.022, 2.)); vec3 pb = mix(poil*1.30 + vec3(.080,.052,.032), poil*.46, ma*.95) * mix(.72 + .62*s2, 1., loin);
      col = mix(col, mix(col*vec3(.72,.60,.54), poil*1.3 + .06, .35), d*.72); col = mix(col, pb, clamp(op, 0., 1.)*mix(.70, .90, ma)); brille *= 1. - .6*d; }
    else if (fard.y > .01) { float m = smoothstep(-.070,-.112, f.y + .018*cos(abs(f.x)*26.)) ; m = max(m, smoothstep(.07,.115,abs(f.x)) * smoothstep(.0,-.05,f.y)); col = mix(col, mix(col*.62, poil, .35), m * fard.y * smoothstep(-.004,.110,vR.z) * (.70 + .5*n2(f*560.))); }
    if (fard.z > .01) { float t = 0.; for (int k = 0; k < 2; k++) { vec2 q = mat2(.80,.60,-.60,.80) * f * (k == 0 ? 92. : 131.) + 40. + float(k)*13.7, ce = floor(q); float ha = h1(ce.x*3.17 + ce.y*17.31 + float(k)); vec2 o = vec2(h1(ce.x*5.3 + ce.y*9.1), h1(ce.x*7.3 + ce.y*2.7)) - .5; float ra = .10 + .16*h1(ce.y*5.7 + ce.x*1.9), d = length(fract(q) - .5 - o*.62), af = fwidth(q.x)*.7 + .07; t = max(t, step(.50, ha) * (1. - smoothstep(ra-af, ra+af, d)) * (.55 + .45*h1(ha*9.))); } t *= smoothstep(.112,.060,abs(f.x)) * smoothstep(.036,.012,abs(f.y+.040 - .10*max(0.,abs(f.x)-.05))); col = mix(col, col*vec3(.78,.56,.43), t*fard.z*.9); }
  } }
else if (g < 2.5) {
  float s = n1(vT.x*7.)*.55 + n1(vT.x*23.+vT.y*2.)*.45, cl = dot(c1, vec3(.3,.6,.1)); col = mix(c2, c1, .42 + .58*smoothstep(.10,.75,s)); col = mix(col, mix(c1,c3,.5), .26*smoothstep(.25,1.3,vT.y));   // racines plus sombres, pointes plus claires
  float px = fwidth(vT.x)*150., pres = 1. - smoothstep(.35, 1.1, px), fi = n1(vT.x*150. + n1(vT.y*6.)*2.), fm = n1(vT.x*58. + n1(vT.y*8.)*1.6); float fg = n1(vT.x*17. + n1(vT.y*5.)*1.2); col *= .66 + .38*fm + .28*fg; col *= 1. + (fi - .5) * .62 * pres;
  vec3 T3 = normalize(cross(N, vec3(N.z,.25,-N.x))); float an = dot(normalize(L + V), T3), hau = smoothstep(-.15,.75,N.y);
  float b1 = pow(max(0., 1. - abs(an*1.05 + (s-.5)*.16 + (fm-.5)*.14 - .05)), 6.), b2 = pow(max(0., 1. - abs(an*1.05 + (fm-.5)*.20 + .22)), 16.);
  col += (c3*.75 + c1*.35 + .05) * (b1*mix(.80, 1.30, smoothstep(.02,.12,cl)) + b2*.60) * hau * lis * (1. - .60*cl) * (.75 + .5*fi*pres); ombre = mix(vec3(.46,.38,.38), vec3(.62,.50,.42), cl); brille = 0.; }
else if (g < 3.5) {
  vec2 e = vT - regard.xy; float r = length(e), aa = min(fwidth(r) + .004, .3); float bl = length(vT); col = c1 * mix(vec3(.84,.76,.78), vec3(1.), smoothstep(1.04,.50,bl)); col = mix(col, col*vec3(1.,.86,.84), .5*smoothstep(.62,.98,abs(vT.x)));
  float R = regard.z * (1. + aa*.55), q = r/R, ir = 1. - smoothstep(R-aa*1.4, R+aa*1.1, r), an = atan(e.y, e.x), fib = n1(an*13.+20.)*.6 + n1(an*37.+q*3.)*.4;
  vec3 clair = c2*1.75 + vec3(.03,.03,.025), iris = mix(clair*1.12, c2*.62, smoothstep(-.80,.75, e.y/R));                       // plus lumineux en bas
  iris *= .78 + .44*fib*smoothstep(.35,.7,q); iris += (c2*1.3 + vec3(.10,.07,.02)) * exp(-pow((q-.56)/.11,2.)) * .42;       // couronne claire autour de la pupille
  iris = mix(iris, c2*.20, smoothstep(.76, 1.0, q)*.88); iris = mix(vec3(.014,.011,.014), iris, smoothstep(R*.45-aa, R*.47+aa, r)); col = mix(col, iris, ir);
  col *= mix(.55, 1., smoothstep(.86,.30, vT.y)); vec2 b1 = vT - regard.xy*.85 - vec2(-.13,.20), b2 = vT - regard.xy*.85 + vec2(-.15,.20); float w = 1. - smoothstep(.112-aa,.112+aa,length(b1)); w = max(w, .28*(1. - smoothstep(.03-aa,.085+aa,length(b2)))) * (1. - .92*smoothstep(.06,.17,aa));  diffuseColor.rgb = mix(col * mix(vec3(.76,.72,.76), vec3(1.), smoothstep(-.6,.5,dot(N,L))) * mix(.6,1.,ao), vec3(1.), w) * (1. + eclat*.12);
  brille = -1.; }
else if (g < 4.5) {
  float y = vT.y, x = vT.x; vec3 dent = vec3(.945,.925,.885) * (1. - .13*smoothstep(.40,.5,abs(fract(x*4.2)-.5))); col = mix(vec3(.20,.035,.035), vec3(.80,.30,.30), smoothstep(.30,.10,y) * (1.-smoothstep(.35,.62,abs(x))) * step(1.5, ge.w)); float bas = mix(.0, .47 + .10*x*x, step(1.5, ge.w)); col = mix(col, dent, smoothstep(bas-.05, bas+.05, y)); col *= mix(1., .52, smoothstep(.80,1.02,y)) * (1. - .45*smoothstep(.72,1.02,abs(x))); ombre = vec3(.8); }
else if (g < 5.5) { col = mix(mix(c1,c2,mo.r),c3,mo.g)*(.5+mo.b); brille = lis; pu = 60.; }
else if (g < 6.5) { vec2 q = abs(fract(vT*vec2(150.)) - .5); float px = fwidth(vT.x)*150.; col = c1 * (.86 + .22*pow(ndv, 2.)) * (1. - .10*smoothstep(.38,.48,max(q.x,q.y))*(1.-smoothstep(.2,.6,px))); brille = .22; }
else if (g < 7.5) { col = c1 * (.55 + .75*smoothstep(-.3,.9,N.y + N.x*.4)); brille = .8; pu = 40.; }
else if (g < 8.5) { float px = 1. - smoothstep(.25, .9, fwidth(vT.x)*420.), me = n2(vT*vec2(46.,30.)), fi = n2(vec2(vT.x*420. + 2.5*n2(vT*70.), vT.y*62.)), s = me*.62 + mix(.5, fi, px)*.26 + .12; col = mix(mix(c2,c1,.30), c1*1.10, smoothstep(.12,.72,s)); col *= 1. + (fi-.5)*.16*px; col += c1*pow(1.-ndv, 2.)*.28; ombre = vec3(.56,.48,.44); }
else { col = mix(c1, c2, smoothstep(-.6,.9,N.y+vT.y)); brille = .9; pu = 90.; }
if (brille > -.5) {   // éclairage de studio : une grande lumière douce devant, le ciel, un rebond du sol, un léger contre-jour
  if (g < .5 && ge.y > 4.5 && ge.y < 5.5) ao = mix(ao, 1., .35);   // la laine laisse passer la lumière
  bool peau = g > .5 && g < 1.5;
  { float cx = length((vR.xz - vec2(0.,.015))*vec2(.85,1.)), a = smoothstep(1.00,1.19,vR.y)*(1.-smoothstep(1.225,1.27,vR.y))*(1.-smoothstep(.05,.235,cx)); ao *= 1. - (peau ? .34 : g > .5 || ge.y > 4.5 && ge.y < 5.5 ? .18 : .44)*a;   // la tête fait de l'ombre au cou, au col et aux épaules
    float ja = smoothstep(.64,.52,vR.y)*smoothstep(.16,.42,vR.y); ao *= 1. - .30*ja*smoothstep(-.1,.9,-N.x*sign(vR.x))*(1.-smoothstep(.02,.10,abs(vR.x))); } float l = dot(N, L), oa = armeA.w > 0. ? 1. - (1. - .72*ombreArme(vP, N, L)) * (1. - .62*presArme(vP, N)) : 0., k = smoothstep(-.60, 1.0, l) * (1. - oa);
  vec3 lum = mix(ombre, vec3(1.17,1.135,1.085), k); lum *= mix(vec3(.90,.86,.84), vec3(1.05,1.05,1.07), smoothstep(-.9, .8, N.y));
  float cr = ao*ao*(3. - 2.*ao), dens = mix(.72, 1., smoothstep(.0, .72, ndv));   // les bords s'assombrissent doucement, comme un volume mat
  lum *= mix(peau ? vec3(.66,.44,.37) : vec3(.27,.23,.27), vec3(1.), mix(cr, ao, .35)); lum *= mix(peau ? vec3(.96,.80,.74) : vec3(.86,.84,.88), vec3(1.), dens*2.5 - 1.5);
  lum *= mix(vec3(1.), vec3(.40,.35,.40), oa); ao *= 1. - .5*oa;
  if (peau) lum += vec3(.040,.008,.0) * exp(-pow((l-.05)/.34, 2.)) * ao;   // la peau rougit là où la lumière s'arrête
  vec3 c = col * lum; float fr = pow(1. - ndv, 4.); c += (col*.8 + .05) * vec3(1.,.96,.88) * fr * .30 * smoothstep(-.3,.7,N.y + l*.4) * ao; c += (col*.7 + .03) * vec3(.80,.92,1.) * fr * .22 * smoothstep(.15,.85,-l) * ao;
  float nh = max(dot(N,H),0.); c += vec3(1.,.97,.92) * (pow(nh, pu) * brille + pow(nh, 7.) * (peau ? .085 : .012 + .25*lis*step(g, 6.5)) * smoothstep(.0,.6,l)) * ao; { float gr = dot(c, vec3(.3,.59,.11)); c = max(vec3(0.), mix(vec3(gr), c, peau ? .95 : g > 1.5 && g < 2.5 ? 1. : 1.09)); vec3 k1 = min(c, 1.); c = mix(c, k1*k1*(3. - 2.*k1), peau || (g > 1.5 && g < 2.5) ? .12 : .28); }   // un peu plus de contraste et de couleur
  diffuseColor.rgb = c * lumiere * (1. + eclat*.14); }`;

/** Matière d'un personnage : t = { zone: { c: [3 couleurs], motif, ech, genre, lis } } */
export function matiere(t, r) {
  const teinte = Array.from({ length: NZ * 3 }, () => new THREE.Color(.5, .5, .5)), genre = Array.from({ length: NZ }, () => new THREE.Vector4());
  const u = { lumiere: LUMIERE, teinte: { value: teinte }, genre: { value: genre }, oeil: { value: 0 }, sourcils: { value: 0 }, parle: { value: 0 }, axe: { value: new THREE.Vector3() }, motifs: { value: texMotifs() }, eclat: { value: 0 }, regard: { value: new THREE.Vector4(0, 0, .5, 0) }, fard: { value: new THREE.Vector4() }, peint: { value: 0 }, oeilP: { value: new THREE.Vector3(.067, .002, 1) }, bouche: { value: new THREE.Vector4(-.113, .045, .01, 0) }, rides: { value: new THREE.Vector2() }, armeA: { value: new THREE.Vector4() }, armeB: { value: new THREE.Vector4() }, poil: { value: new THREE.Color() } };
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
  if (r.axe) u.axe.value.set(...r.axe); if (r.iris) u.regard.value.z = r.iris; if (r.fard) u.fard.value.set(...r.fard); u.peint.value = r.peint || 0; if (r.bouche) u.bouche.value.set(...r.bouche); if (r.rides) u.rides.value.set(...r.rides); if (r.poil) u.poil.value.set(r.poil); if (r.oeilP) u.oeilP.value.set(...r.oeilP);
}
