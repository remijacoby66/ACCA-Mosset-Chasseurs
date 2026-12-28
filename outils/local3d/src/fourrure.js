// Pelage des animaux. De près, une vraie fourrure : la même forme redessinée plusieurs fois, un peu plus loin à chaque fois, en ne gardant que des brins de plus en plus fins. Rien à télécharger.
import * as THREE from './vendor/three.module.min.js';
import { ambiant } from './ambiance.js';

let COUCHES = 8, PAS = 1, NON = false; const TOUS = new Set();
/** Niveau de détail du téléphone : 0 = toute la fourrure, 1 = la moitié, 2 et plus = pelage peint seulement */
export const reglerFourrure = n => { NON = false; COUCHES = [8, 4, 0, 0][Math.min(3, n)]; };
/** px : points d'écran par mètre. De loin, quelques couches suffisent. */
export const ajusterFourrure = px => { const p = px > 230 ? 1 : px > 110 ? 2 : 4; if (p === PAS) return; PAS = p; TOUS.forEach(trier); };
/** Le téléphone peine : on garde le pelage peint seulement */
export const couperFourrure = () => { NON = true; TOUS.forEach(trier); };
const trier = L => L.forEach((s, i) => { s.visible = !NON && (L.length - 1 - i) % PAS === 0; });
/* les brins poussent vers l'extérieur, couchés vers l'arrière et vers le bas ; courts sur le museau et les pieds */
const POUSSE = ` { float nz = length(position.xy - uNez), h = uLong * vPl * mix(.16, 1., smoothstep(.04, .34 * (uLong > .012 ? 1.2 : 1.), nz)) * mix(.12, .42, smoothstep(.02, .10 * uPat, position.y)) * mix(1., 2.38, smoothstep(.55 * uPat, 1.05 * uPat, position.y)) * uC; vec3 co = vec3(.85, -.55, 0.); co -= normal * dot(co, normal); transformed += normal * h * (1. - .30 * uC) + co * h * uC * .95; }`;
const TONTE = `if (vPl < .5) discard; vec3 tq = vP * uBrins; tq.y += tq.x * .15; float tb = br(tq * .34 + 5.), tf = br(tq * mix(vec3(.62,1.,1.), vec3(1.), uBoucle) + uBoucle * 2.2 * tb) * .62 + br(tq * 2.1 + 3.) * .26 + tb * .24; if (tf < mix(.34, .84, uC)) discard;
      `;

/** Pelage : poils dessinés par le calcul, dans le sens du corps. fin : finesse des poils ; bas : hauteur où commencent les pattes */
export function pelage(fin, bas, brille, clair = 1, F = null) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true }), U = m.userData = { fin: { value: fin }, bas: { value: bas }, brille: { value: brille }, eclat: { value: 0 }, clair: { value: clair }, ...(F && { uC: { value: F.c }, uLong: { value: F.long }, uPat: { value: bas }, uBrins: { value: F.brins }, uNez: { value: new THREE.Vector2(...F.nez) }, uBoucle: { value: F.boucle || 0 } }) };
  m.onBeforeCompile = s => {
    ambiant.brancher(s, 0); Object.assign(s.uniforms, { uFin: U.fin, uBas: U.bas, uBrille: U.brille, eclat: U.eclat, uClair: U.clair }); if (F) for (const k of ['uC', 'uLong', 'uPat', 'uBrins', 'uNez', 'uBoucle']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ombre; varying float vOm; varying float vPl; varying vec3 vNm; varying vec3 vP;' + (F ? 'uniform float uC, uLong, uPat; uniform vec2 uNez;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat om = floor(ombre * 255. + .5); vPl = mod(om, 2.); vOm = om / 254.; vP = position; vNm = (modelMatrix * vec4(objectNormal, 0.)).xyz;' + (F ? POUSSE : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vOm; varying float vPl; varying vec3 vNm; varying vec3 vP; uniform float uFin, uBas, uBrille, eclat, uClair;
      float ha(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float br(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ha(i), ha(i + vec3(1,0,0)), f.x), mix(ha(i + vec3(0,1,0)), ha(i + vec3(1,1,0)), f.x), f.y), mix(mix(ha(i + vec3(0,0,1)), ha(i + vec3(1,0,1)), f.x), mix(ha(i + vec3(0,1,1)), ha(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace('#include <color_fragment>', `
      vec3 c = vColor * vColor * mix(uClair, 1., vColor.r) * mix(vec3(1.), vec3(1.04, 1., .95), step(1.01, uClair)); vec3 n = normalize(vNm), S = normalize(vec3(.38,.72,.72));
      float pt = smoothstep(uBas, uBas * .6, vP.y); vec3 q = vP * uFin; q.y += q.x * .22; float a = br(q * mix(vec3(.16,1.,1.), vec3(1.,.16,1.), pt)), b = br(q * 2.3 * mix(vec3(.14,1.,1.), vec3(1.,.14,1.), pt) + 7.);
      float px = length(fwidth(q)); float poil = ((a - .5) * .85 + (b - .5) * .55) * vPl * smoothstep(1.7, .35, px); c *= 1. + poil * .95;
      float l = dot(n, S) + poil * .22, k = smoothstep(-.45, .95, l);
      vec3 lu = mix(vec3(.54,.47,.48), vec3(1.24,1.19,1.10), k) * mix(vec3(.92,.89,.87), vec3(1.03), n.y * .5 + .5) * mix(vec3(.40,.34,.36), vec3(1.), vOm);
      vec3 v = normalize(cameraPosition - vMonde); float f = pow(1. - max(dot(n, v), 0.), 3.), sp = max(dot(n, normalize(S + v)), 0.);
      diffuseColor.rgb = (c * lu + (c * .8 + .05) * f * (.45 + poil * .5) * smoothstep(-.6, .5, n.y) * vPl + pow(sp, 14.) * uBrille * (.6 + poil) * c * vOm * vPl + pow(sp, 60.) * .55 * (1. - vPl) * step(.03, uBrille)) * (1. + eclat * .18);`);
    if (F) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uC, uBrins, uBoucle;').replace('vec3 c = vColor', TONTE + 'vec3 c = vColor').replace('float l = dot(n, S)', 'c *= mix(.66, 1.16, uC) * (.90 + .24 * tf); float l = dot(n, S)');
  }; m.customProgramCacheKey = () => F ? 'fourrure' : 'bete'; return m;
}


/** Habille un animal de sa fourrure. Rend la fonction qui la retire. */
export function vetir(sk, o) {
  const L = [], n = o.long ? COUCHES : 0; for (let i = 1; i <= n; i++) { const m = pelage(o.fin, o.bas, o.brille, o.clair, { c: i / n, long: o.long, brins: o.brins, nez: o.nez, boucle: o.boucle }), s = new THREE.SkinnedMesh(sk.geometry, m); s.bind(sk.skeleton, sk.bindMatrix); s.frustumCulled = false; s.userData.sansOmbre = true; s.renderOrder = 1; sk.add(s); L.push(s); } if (n) { TOUS.add(L); trier(L); }
  return () => { TOUS.delete(L); for (const s of L) { s.removeFromParent(); s.material.dispose(); } L.length = 0; };
}
