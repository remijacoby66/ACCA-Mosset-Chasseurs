// Bêtes sculptées sur ordinateur puis allégées : formes (.bin), robe peinte (une image par bête) et lumière du local.
import * as THREE from './vendor/three.module.min.js';
import { ambiant } from './ambiance.js';

/** lire : octets d'un fichier du décor ; image : une robe. Les robes arrivent à la demande (charger). */
export async function chargerFormes(lire, fichier) {
  const b = await lire(fichier), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), T = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), B = b.subarray(4 + n);
  return T.map(t => {
    const { nv, nf } = t; let o = t.o; const g = new THREE.BufferGeometry();
    const un = (N, nc, A) => { const a = new A(N * nc); for (let c = 0; c < nc; c++) { let v = 0; for (let i = 0; i < N; i++) { v = (v + B[o + i]) & 255; a[i * nc + c] = v; } o += N; } return a; };
    const deux = (N, nc) => { const a = new Uint16Array(N * nc); for (let c = 0; c < nc; c++) { let v = 0; for (let i = 0; i < N; i++) { v = (v + B[o + i] + (B[o + N + i] << 8)) & 65535; a[i * nc + c] = v; } o += N * 2; } return a; };
    const q = deux(nv, 3), p = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++) p[i] = t.mn[i % 3] + q[i] / 65535 * (t.mx[i % 3] - t.mn[i % 3]);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(un(nv, 3, Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(deux(nv, 2), 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(un(nv, 4, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(un(nv, 4, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(deux(nf * 3, 1), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .35, 0), 1.4); return { ...t, g };
  });
}
/** Lumière douce, liseré clair et léger brillant du poil */
export const matiereRobe = (map, brille = .5) => { const e = { value: 0 }, m = new THREE.MeshBasicMaterial({ map }); m.eclat = e; m.onBeforeCompile = s => {
  ambiant.brancher(s, 0); s.uniforms.eclat = e; s.uniforms.uBrille = { value: brille }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\nvNm = (modelMatrix * vec4(objectNormal, 0.)).xyz;\n#else\nvNm = (modelMatrix * vec4(normal, 0.)).xyz;\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNm; uniform float eclat, uBrille;').replace('#include <color_fragment>', `vec3 c = diffuseColor.rgb, n = normalize(vNm), S = normalize(vec3(.38, .72, .72)), v = normalize(cameraPosition - vMonde); float l = dot(n, S), k = smoothstep(-.55, .95, l), f = pow(1. - max(dot(n, v), 0.), 3.);
    vec3 lu = mix(vec3(.44, .39, .42), vec3(1.16, 1.11, 1.04), k) * mix(vec3(.86, .82, .79), vec3(1.05), n.y * .5 + .5); float h = max(dot(n, normalize(S + v)), 0.);
    diffuseColor.rgb = (c * lu + (c * .8 + .03) * f * .40 * smoothstep(-.6, .5, n.y) + (c * .5 + .02) * (pow(h, 10.) * .22 + pow(h, 60.) * .5) * uBrille) * (1. + eclat * .14);`); };
  m.customProgramCacheKey = () => 'robe'; return m; };
