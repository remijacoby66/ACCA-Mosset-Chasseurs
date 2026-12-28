// Modelage d'un personnage : du calcul pur, sans affichage. Sert à la page et à l'atelier en arrière-plan.
import { Modele } from './forme.js';
import { volumes, modelerTete, barbe, HT, placeBouche } from './tete.js';
import { cheveux, coiffe } from './coiffure.js';
import { habiller, lunettes, casque, medaille } from './corps.js';
import { Z } from './zones.js';
import { nrm, add, OS } from './forme.js';
import { modele } from './recette.js';
import { occlure } from './occlusion.js';

/** Le point d'une pièce le plus proche de p : sa place et sa normale. */
function poser(m, zones, p) { let b = -1, d = 1e9; for (let i = 0; i < m.nb; i++) if (zones.includes(m.Z[i])) { const q = (m.P[i * 3] - p[0]) ** 2 + (m.P[i * 3 + 1] - p[1]) ** 2 + (m.P[i * 3 + 2] - p[2]) ** 2; if (q < d) { d = q; b = i; } } return b < 0 ? null : [m.P.slice(b * 3, b * 3 + 3), nrm(m.N.slice(b * 3, b * 3 + 3))]; }
function objets(m, v, V) {
  if (v.visage === 3) { const b = placeBouche(v), s = poser(m, [Z.peau, Z.levre], [.030, HT[1] + V.oeil.y + b[0] - .002, .165]); if (s) { const p = add(s[0], s[1], -.004), P = [p, add(p, [.026, .000, .026]), add(p, [.058, -.006, .044]), add(p, [.094, -.024, .050])], os = OS.tet; m.boudin(P, .0026, { z: Z.herbe, os }, 12, 6); for (let i = 0; i < 7; i++) { const q = add(P[3], [-.026 + i * .0050, .0085 - i * .0022, -.011 + i * .0022]); for (const c of [1, -1]) m.boule(add(q, [.001, .0032 * c, 0]), [.0050, .0030, .0030], { z: Z.herbe, os }, 6, 4); } } }
  if (v.insigne && v.coiffe) { const s = poser(m, v.coiffe === 'bonnet' ? [Z.coiffe2] : v.coiffe === 'chapka' ? [Z.fourrure] : [Z.coiffe], [0, HT[1] + (v.coiffe === 'bonnet' || v.coiffe === 'chapka' ? .150 : .185), .20]); if (s) medaille(m, s[0], s[1], .024, Z.cuir, Z.metal, OS.tet); }
  if (v.plume && v.coiffe) { const s = poser(m, v.coiffe === 'bonnet' ? [Z.coiffe2] : v.coiffe === 'chapka' ? [Z.fourrure, Z.coiffe] : [Z.coiffe3, Z.coiffe], [.19, HT[1] + .125, .03]); if (s) { const [p, n] = s, q = add(p, n, .006); for (const [z, a, l] of [[Z.elast, -.05, .15], [Z.cuir, .015, .19]]) m.boudin([q, add(q, [.012, l * .5, a - .02]), add(q, [.004, l, a * 2.4 - .06])], t => [.017 * Math.sin(Math.min(1, .08 + t) * Math.PI) ** .6 + .0008, .0022], { z, os: OS.tet, dehors: () => [.35, 0, .94], uv: (u, w) => [u * .1, w * .1] }, 12, 8); } }
  if (v.boucles) m.paire(() => { const s = poser(m, [Z.peau], [.178, HT[1] - .060, -.010]); if (s) { const p = add(s[0], [.004, -.004, .002]); m.boule(p, .0085, { z: Z.metal, os: OS.tet }, 9, 6); } });
}

/** Ombre douce sur le front, juste sous la visière, le bonnet ou la frange. */
function ombreFront(m, v) {
  const C = [Z.coiffe, Z.coiffe2, Z.fourrure, Z.cheveux], n = 24, bas = new Float32Array(n).fill(9), tour = (x, z) => Math.atan2(x, z) / 1.5 * (n / 2) + n / 2;
  for (let i = 0; i < m.nb; i++) { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2] - HT[2]; if (z < .03 || y < HT[1] + .045 || !C.includes(m.Z[i])) continue; const k = Math.floor(tour(x, z)); if (k >= 0 && k < n && y < bas[k]) bas[k] = y; }
  const lis = bas.map((b, k) => { let s = 0, p = 0; for (let d = -2; d <= 2; d++) { const c = bas[k + d]; if (c < 8) { s += c; p++; } } return p ? s / p : 9; }), f = v.coiffe ? .50 : .30, l = v.coiffe ? .034 : .020;
  for (let i = 0; i < m.nb; i++) { if (m.Z[i] !== Z.peau) continue; const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2] - HT[2]; if (z < .03 || y < HT[1]) continue; const b = lis[Math.min(n - 1, Math.max(0, Math.floor(tour(x, z))))]; if (b < 8) m.O[i] *= 1 - f * Math.exp(-Math.max(0, b - y) / l); }
}

/** Les mèches prennent la lumière ensemble, comme une chevelure, et non une par une comme des boudins. */
function adoucir(m, v, faire) {
  const i0 = m.nb; faire(); if (['bouclettes', 'boucle', 'tresses', 'nattes'].includes(v.coupe)) return;
  for (let i = i0; i < m.nb; i++) { if (m.Z[i] !== Z.cheveux) continue; const p = m.P.slice(i * 3, i * 3 + 3), d = [p[0] - HT[0], (p[1] - HT[1] + .02) * .9, p[2] - HT[2] + .012], k = p[1] > HT[1] - .06 ? .58 : .34, l = Math.hypot(...d) || 1, n = nrm([0, 1, 2].map(j => m.N[i * 3 + j] * (1 - k) + d[j] / l * k)); for (let j = 0; j < 3; j++) m.N[i * 3 + j] = n[j]; m.O[i] = 1 - (1 - m.O[i]) * .80; }
}

export function modeler(n, q) {
  const v = modele(n), m = new Modele(q), V = volumes(v), c = !!v.coiffe; modelerTete(m, v, V); barbe(m, v, V); m.arceau = !!v.casque && !c; adoucir(m, v, () => cheveux(m, v, V, c)); coiffe(m, v, V); casque(m, v, V); lunettes(m, v, V); objets(m, v, V); ombreFront(m, v);
  let haut = 0; for (let i = 1; i < m.P.length; i += 3) if (m.P[i] > haut) haut = m.P[i];
  const i0 = m.nb; habiller(m, v); m.ombrer(i0, m.nb, [[0, HT[1] - .06, .02, .17, .30]]); occlure(m); return { haut, yeux: [0, HT[1] + V.oeil.y, HT[2] + V.oeil.z], d: m.donnees() };
}
