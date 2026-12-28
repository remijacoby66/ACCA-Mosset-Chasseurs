// Chasseurs sculptés sur ordinateur puis allégés : une tête et une tenue, posées sur le squelette commun. Chaque fichier n'est demandé qu'une fois.
import * as THREE from './vendor/three.module.min.js';
import { ambiant, LUMIERE } from './ambiance.js';
import { degonfler, robe } from './decor.js';

const MORCEAUX = new Map();
function lireForme(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), B = b.subarray(4 + n), { nv, nf } = t; let o = 0;
  const un = (N, nc, A) => { const a = new A(N * nc); for (let c = 0; c < nc; c++) { let v = 0; for (let i = 0; i < N; i++) { v = (v + B[o + i]) & 255; a[i * nc + c] = v; } o += N; } return a; }, deux = (N, nc) => { const a = new Uint16Array(N * nc); for (let c = 0; c < nc; c++) { let v = 0; for (let i = 0; i < N; i++) { v = (v + B[o + i] + (B[o + N + i] << 8)) & 65535; a[i * nc + c] = v; } o += N * 2; } return a; };
  const q = deux(nv, 3), p = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++) p[i] = t.mn[i % 3] + q[i] / 65535 * (t.mx[i % 3] - t.mn[i % 3]); const N = un(nv, 3, Int8Array), uv = deux(nv, 2); let si, sw;
  if (t.os) { si = un(nv, 4, Uint8Array); sw = un(nv, 4, Uint8Array); } else { si = new Uint8Array(nv * 4); sw = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { si[i * 4] = 2; sw[i * 4] = 255; } } return { nv, nf, p, N, uv, si, sw, ix: deux(nf * 3, 1), mx: t.mx };
}
/** Un morceau (corps ou tête) : sa forme et son image. Rendu avec lacher() quand plus personne ne s'en sert. */
function morceau(base, nom, niveau) {
  const cle = base + nom; let m = MORCEAUX.get(cle); if (!m) { m = { n: 0, cle }; m.p = Promise.all([degonfler(base + 'gens/' + nom + '.bin'), robe(base, niveau)('gens/' + nom + '.webp')]).then(([b, t]) => (m.map = t, m.f = lireForme(b), m)); m.p.catch(() => MORCEAUX.delete(cle)); MORCEAUX.set(cle, m); } m.n++; return m.p;
}
const lacher = m => { if (--m.n > 0) return; MORCEAUX.delete(m.cle); m.map?.dispose(); };
export async function chargerFini(base, corps, tete, niveau) {
  const [C, T] = await Promise.all([morceau(base, 'corps-' + corps, niveau), morceau(base, 'tete-' + tete, niveau)]), g = new THREE.BufferGeometry(), a = C.f, b = T.f, joint = (A, k, nc, norm) => { const r = new A(( a.nv + b.nv) * nc); r.set(a[k]); r.set(b[k], a.nv * nc); return new THREE.BufferAttribute(r, nc, norm); };
  g.setAttribute('position', joint(Float32Array, 'p', 3)); g.setAttribute('normal', joint(Int8Array, 'N', 3, true)); g.setAttribute('uv', joint(Uint16Array, 'uv', 2, true)); g.setAttribute('skinIndex', joint(Uint8Array, 'si', 4)); g.setAttribute('skinWeight', joint(Uint8Array, 'sw', 4, true));
  const ix = new Uint16Array((a.nf + b.nf) * 3); ix.set(a.ix); for (let i = 0; i < b.nf * 3; i++) ix[a.nf * 3 + i] = b.ix[i] + a.nv; g.setIndex(new THREE.BufferAttribute(ix, 1)); g.addGroup(0, a.nf * 3, 0); g.addGroup(a.nf * 3, b.nf * 3, 1); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.3);
  return { g, haut: b.mx[1], maps: [C.map, T.map], lacher: () => { lacher(C); lacher(T); } };
}
/** Même lumière que les autres chasseurs ; la tête a une peau plus douce. */
export function matieresFini(maps) {
  const v = x => ({ value: x }), u = { eclat: v(0), oeil: v(0), sourcils: v(0), parle: v(0), regard: v(new THREE.Vector4()), armeA: v(new THREE.Vector4()), armeB: v(new THREE.Vector4()), lumiere: LUMIERE };
  return { u, m: maps.map((map, i) => { const m = new THREE.MeshBasicMaterial({ map }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNm, vPm;').replace('#include <project_vertex>', '#include <project_vertex>\nvNm = (modelMatrix * vec4(objectNormal, 0.)).xyz; vPm = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNm, vPm; uniform float eclat; uniform vec3 lumiere; uniform vec4 armeA, armeB;').replace('#include <color_fragment>', `vec3 c = diffuseColor.rgb, n = normalize(vNm), S = normalize(vec3(.38, .72, .72)), v = normalize(cameraPosition - vPm); float l = dot(n, S), k = smoothstep(-.60, .90, l), f = pow(1. - max(dot(n, v), 0.), 3.), om = 1.;
      if (armeA.w > 0.) { vec3 ab = armeB.xyz - armeA.xyz, q = vPm + S * .03; float t = clamp(dot(q - armeA.xyz, ab) / dot(ab, ab), 0., 1.); om = mix(.62, 1., smoothstep(.5, 1.7, length(q - armeA.xyz - ab * t) / mix(armeA.w, armeB.w, t))); }
      vec3 lu = mix(vec3(${i ? '.62,.50,.48' : '.46,.42,.46'}), vec3(1.16, 1.11, 1.05), k * om) * mix(vec3(.90, .86, .84), vec3(1.04), n.y * .5 + .5); float h = max(dot(n, normalize(S + v)), 0.);
      diffuseColor.rgb = (c * lu + (c * .8 + .03) * vec3(1., .96, .90) * f * .34 * smoothstep(-.4, .7, n.y + l * .4) + (c * .4 + .02) * pow(h, ${i ? '18.' : '9.'}) * ${i ? '.22' : '.10'} * om) * lumiere * (1. + eclat * .14);`); };
    m.customProgramCacheKey = () => 'fini' + i; return m; }) };
}
