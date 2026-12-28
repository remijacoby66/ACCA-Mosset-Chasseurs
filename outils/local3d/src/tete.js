// Visage : crâne, oreilles, yeux et paupières, sourcils, nez, bouche, barbe.
import { Z } from './zones.js';
import { PI, sin, cos, abs, min, max, hypot, rad, borne, mel, pal, add, nrm, courbe, ell, capsule, unir, creuser, sortie, bruit, hasard, OS } from './forme.js';

/** Centre de la tête dans le personnage (mètres). */
export const HT = [0, 1.405, .005];
export const FORMES = { ovale: { l: 1, m: 1, c: 1, h: 1 }, rond: { l: 1.05, m: 1.13, c: 1.15, h: .97 }, carre: { l: 1.02, m: 1.15, c: 1.4, h: 1 }, fin: { l: .97, m: .97, c: 1.0, h: .97 }, long: { l: .97, m: .97, c: 1.05, h: 1.08 }, coeur: { l: 1.03, m: .95, c: .86, h: .97 }, poire: { l: .98, m: 1.24, c: 1.35, h: 1.02 }, anguleux: { l: .98, m: 1.0, c: 1.55, h: 1.06 }, menu: { l: .94, m: .92, c: .95, h: .94 } };
export const NEZ = { petit: [0.8, 0.76, 0.73], droit: [1, 1, 1], large: [1.38, 1.03, 1], long: [1, 1.2, 1.27], rond: [1.24, 0.89, 1.22], fin: [0.7, 1.07, 1.07], fort: [1.46, 1.27, 1.46], pointu: [0.73, 1.14, 1.57], retrousse: [0.89, 0.62, 1.16], bouton: [1.07, 0.65, 0.81] };
const YO = .002, RO = .0418;
/** Forme, nez et bouche d'un personnage : ceux du modèle, ou les mesures prises sur une photo. */
export const formeDe = v => { const f = v.fin; if (!f) return FORMES[v.forme] || FORMES.ovale; const w = v.sexe === 'f'; return { l: (w ? .895 : .905) + .15 * f.vl, m: (w ? 1.03 : 1.15) + (w ? .24 : .30) * f.vm + .07 * f.vl, c: (w ? 1.12 : 1.40) + .62 * f.vc - .55 * Math.max(0, f.vm + f.vc - .30), h: 1.105 + .21 * f.vh }; };
export const nezDe = v => { const f = v.fin; const w = v.sexe === 'f'; return f ? [(w ? 1.12 : 1.29) + .60 * f.nl, (w ? 1.20 : 1.44) + .50 * f.nh, (w ? 1.02 : 1.26) + .46 * f.np] : NEZ[v.nez] || NEZ.droit; };
export const boucheDe = v => { const B = BOUCHES[v.bouche] || BOUCHES.sourire, f = v.fin; return f ? { ...B, w: B.w * ((v.sexe === 'f' ? 1.20 : 1.32) + .42 * f.bl), s: B.s * (B.o ? .9 : .72) } : B; };
const hautBouche = v => (v.fin ? .015 * v.fin.bh : 0);

/** Volumes de la tête, en coordonnées propres à la tête. */
export function volumes(v) {
  const F0 = formeDe(v), fi = v.fin || {}, XO = .067 * (v.fin ? .985 + .16 * fi.ye : 1), F = v.sexe === 'f' ? F0 : { ...F0, m: F0.m * .955, c: F0.c * 1.12 }, [nl, nh, np] = nezDe(v), h = F.h, jo = (v.joues ?? (v.sexe === 'f' ? 1 : .94)) * (1 + .26 * (fi.vj || 0)), hf = .180 * (1 + .09 * (fi.vf || 0));
  const crane = (x, y, z) => { x = abs(x); let d = ell(x, y - .040, z + .014, .162 * F.l, hf, .176); d = unir(d, ell(x, y + .072 * h, z - .016, .136 * F.m, .122 * h, .138), .075); d = unir(d, ell(x - .012 * F.c, y + .168 * h, z - .068 - (v.menton || 0), .050 * F.c, .044, .052), .080); return d; };
  const base = (x, y, z) => { let d = crane(x, y, z); x = abs(x); d = unir(d, ell(x - .080 * F.l, y + .064, z - .086, .046 * jo, .042, .046), .06); d = creuser(d, ell(x - XO, y - YO, z - .232, .062, .046, .080), .035); return d; };
  const yn = -.060 - (nh - 1) * .05, zn = .181 + (np - 1) * .035;
  const f = (x, y, z) => { let d = base(x, y, z); x = abs(x); if (v.sexe !== 'f') d = unir(d, ell(x - .044, y - .063, z - .143, .040, .012, .017), .026); d = unir(d, capsule(x, y, z, [0, .012, .140], [0, yn + .008, zn - .004], (v.fin ? .0125 : .012) * nl, .0165 * nl), v.fin ? .030 : .030); d = unir(d, ell(x, y - yn, z - zn, .0235 * nl, .0205, .0225), .014); d = unir(d, ell(x - .0205 * nl, y - yn + .004, z - zn + .016, .0130 * nl, .0135, .0170), .015); d = unir(d, ell(x, y + .118, z - .118, .055, .036, .042), .035); return d; };
  const zs = (g => (x, y) => { let t = .32; for (let i = 0; i < 40; i++) { const e = g(x, y, t); if (abs(e) < 2e-5) break; t -= e * .9; if (t < 0) return 0; } return t; });
  const sf = zs(f), sb = zs((x, y, z) => { let d = crane(x, y, z); x = abs(x); return unir(d, ell(x - .080 * F.l, y + .064, z - .086, .046 * jo, .042, .046), .06); });
  const nf = (p, g = f) => { const e = .0012; return nrm([g(p[0] + e, p[1], p[2]) - g(p[0] - e, p[1], p[2]), g(p[0], p[1] + e, p[2]) - g(p[0], p[1] - e, p[2]), g(p[0], p[1], p[2] + e) - g(p[0], p[1], p[2] - e)]); };
  const r = RO * (v.fin ? (v.sexe === 'f' ? .84 : .78) + .20 * fi.yt : v.grandsYeux || 1.05) * 1.09; return { F, f, crane, face: sf, normale: nf, yn, zn, oeil: { x: XO, y: YO, z: sb(XO, YO) - r + (v.fin ? .0048 : .0065), r } };
}
export const dirige = (a, p) => [sin(p) * sin(a), cos(p), sin(p) * cos(a)];
const T = p => add(p, HT), peauUV = (u, v, p) => p[2] > HT[2] ? [p[0], p[1] - HT[1]] : [9, 9];

export function modelerTete(m, v, V) {
  const { f, normale, oeil: o } = V, os = OS.tet, c0 = .5, t0 = .57, g = t => t - c0 / (2 * PI) * (sin(2 * PI * (t - t0)) + sin(2 * PI * t0)), O = [0, -.01, 0];
  const occ = p => { const x = abs(p[0]), y = p[1]; let a = 1; a *= 1 - .30 * exp2(x - o.x, y - o.y - .030, .030) - .22 * exp2(x - .034, y - .012, .020); a *= 1 - .34 * exp2(x, y - V.yn + .026, .017) * (p[2] < V.zn + .004 ? 1 : 0); a *= 1 - .20 * exp2(x, y + .150, .016); a *= 1 - .55 * pal(-.14, -.21, y) * pal(.10, .0, p[2]); return a; };
  m.surface(m.k(68, 26), m.k(54, 20), (u, w) => { const s = u * 2 * PI, a = s - .52 * sin(s), d = dirige(a, g(w) * PI), t = sortie(f, O, d); return T(add(O, d, t)); },
    { f: 1, r: 1, z: Z.peau, os, uv: peauUV, n: p => normale([p[0] - HT[0], p[1] - HT[1], p[2] - HT[2]]), ao: (u, w, p) => occ([p[0] - HT[0], p[1] - HT[1], p[2] - HT[2]]) });
  // narines
  m.paire(() => { const x = .0095 * nezDe(v)[0], y = V.yn - .0185, z = V.zn - .004; m.boule(T([x, y + .0022, z]), [.0052, .0026, .0062], { z: Z.levre, os, ao: .12, uv: () => [9, 9] }, 8, 5); });
  if (!v.sansOreilles) oreilles(m, v, V);
  yeux(m, v, V); sourcils(m, v, V); bouche(m, v, V);
}
const exp2 = (x, y, r) => Math.exp(-(x * x + y * y) / (r * r));

function oreilles(m, v, V) {
  const x0 = sortie(V.crane, [0, -.012, -.012], [1, 0, 0]) - .006, pr = courbe([[0, .62, -.026], [.18, .98, -.010], [.30, 1.05, .003], [.40, .98, .0105], [.50, .84, .0075], [.58, .72, .0005], [.68, .58, .0045], [.78, .42, .0015], [.90, .22, -.009], [1, 0, -.011]]);
  const dc = v.fin ? .16 * v.fin.or : 0, e = nrm([.80 - dc, .05, .55 + dc]), l = nrm([-.55 - dc * 1.4, 0, .80 - dc]);
  m.paire(() => m.surface(m.k(26, 10), m.k(20, 8), (u, w) => { const t = u * 2 * PI, [q, h] = pr(w), s = sin(t), y = .044 * s + .004, z = .0275 * cos(t) * (1 + .16 * s); let p = T([x0, -.014, -.014]); p = add(p, [0, 1, 0], y * q); p = add(p, l, z * q); return add(p, e, h + .012 + (q > .5 ? 0 : 0) - .010 * cos(t) * q); },
    { f: 1, r: 1, z: Z.peau, os: OS.tet, uv: () => [9, 9], ao: (u, w) => w < .1 ? .7 : 1 - .34 * Math.exp(-(((w - .57) / .06) ** 2)) - .52 * pal(.76, .92, w) }));
}

function yeux(m, v, V) {
  const { x, y, z, r } = V.oeil, os = OS.tet, fi = v.fin, haut = rad(fi ? 28.5 + 11 * fi.yo : v.paupiere ?? 38), bas = rad(fi ? -33 : -37), f = v.cils || 0, C = [x, y, z];
  const pt = (R, b, e) => T([C[0] + R * sin(b), C[1] + R * cos(b) * sin(e), C[2] + R * cos(b) * cos(e)]), fente = b => { const s = sin(b), t = fi ? .05 + .22 * fi.yi : v.inclinaison ?? .05; return [haut * (1 - .10 * s * s) + t * s, bas * (1 - .12 * s * s) + t * s]; };
  for (const s of [1, -1]) m.surface(m.k(18, 9), m.k(12, 6), (u, w) => { const b = (u - .5) * PI * .98, e = mel(rad(-62), rad(62), w), p = pt(r, b, e); p[0] *= s; return p; }, { r: s < 0, z: Z.oeil, os, uv: (u, w, p) => [(p[0] - s * x) / r, (p[1] - HT[1] - y) / r], ao: (u, w) => .82 + .18 * sin(u * PI) });
  m.paire(() => {
    const nu = m.k(20, 9), b = u => (u - .5) * PI * .98, ferme = u => { const [h, d] = fente(b(u)); return h - d - rad(3); };
    // paupière du haut, elle tourne pour cligner
    m.surface(nu, m.k(9, 5), (u, w) => { const [h] = fente(b(u)); if (w === 0) return pt(r * .985, b(u), h + .02); return pt(r + .0036, b(u), mel(h, rad(125), (w - .11) / .89)); }, { r: 0, z: Z.peau, os, uv: peauUV, mv: u => [ferme(u), 0], ao: (u, w) => w < .05 ? .55 : 1 - .16 * pal(.45, .8, w) });
    m.surface(nu, m.k(7, 4), (u, w) => { const [, d] = fente(b(u)); if (w === 1) return pt(r * .985, b(u), d - .02); return pt(r + (fi ? .0030 * pal(0, .5, w) - .0045 * (1 - pal(0, .62, w)) : .0030), b(u), mel(rad(-125), d, w / .86)); }, { r: 0, z: Z.peau, os, uv: peauUV, ao: (u, w) => w > .95 ? .7 : 1 });
    // trait de cils
    const ep = f ? (fi ? .19 : .23) : fi ? .135 : .195; m.surface(nu, 4, (u, w) => { const B = b(u), [h] = fente(B), k = sin(u * PI) ** .5, l = ep * (f ? mel(.55, 1.25, u) : 1) * k, e = h + (w - .35) * l; return pt(r + .0040 + .0022 * sin(w * PI) * (f ? 1.4 : 1), B, e); }, { r: 0, z: Z.cil, os, uv: () => [0, 0], mv: u => [ferme(u), 0] });
    if (f) for (let i = 0; i < 5; i++) { const u = .66 + i * .069, B = b(u), [h] = fente(B), A = pt(r + .004, B, h + .02), D = nrm([.28 + i * .22, .74 - i * .11, .36]), l = .0075 + .0032 * i; m.boudin([A, add(add(A, D, l * .55), [0, .0002, 0]), add(add(A, D, l * f), [.001, .0042, 0])], s => [.0040 * (1 - s * .94), .0026 * (1 - s * .9)], { z: Z.cil, os, uv: () => [0, 0], mv: () => [ferme(u), 0] }, 4, 5); }
  });
}

function sourcils(m, v, V) {
  const f0 = v.fin, s = f0 ? { ep: (v.sexe === 'f' ? 1 : 1.22) + .58 * f0.se, arc: (v.sexe === 'f' ? 1 : .86) + 1.0 * f0.sa, inc: (v.sexe === 'f' ? .05 : .30) + .60 * f0.si, y: -.0185 + .013 * f0.sh } : v.sourcil || {}, fin = m.q > .85, e = (s.ep ?? 1) * (fin ? .0092 : .0108), y0 = V.oeil.y + .0605 + (s.y || 0), arc = s.arc ?? 1, inc = (s.inc ?? 0) - .32, x0 = s.x0 ?? .024, x1 = .108;
  m.paire(() => m.surface(m.k(16, 7), m.k(10, 6), (u, w) => { const x = mel(x0, x1, u), k = sin(Math.pow(mel(f0 ? .012 : .045, 1, u), f0 ? .80 : .66) * PI) ** .5 * mel(1, f0 ? .42 : .50, u), y = y0 + arc * ((f0 ? .0155 : .013) * sin(Math.pow(u, 1.25) * PI * .92) - (f0 ? .0165 : .010) * u * u) + inc * (u - .4) * .03, z = V.face(x, y), n = V.normale([x, y, z]), t = w * 2 * PI, up = nrm([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]); return T(add(add([x, y, z], up, cos(t) * e * k), n, (sin(t) * (fin ? .0040 : .0058) + .0010) * k)); }, { z: Z.sourcil, os: OS.tet, r: 1, uv: (u, w) => [w * .9 + u * .6, u * .5], mv: u => [0, 1.5 - 1.3 * u] }));
  if (fin) m.paire(() => { const n = 44, al = hasard(7); for (let i = 0; i < n; i++) { const u = .01 + i / (n - 1) * .84, ha = mel(-.62, .34, al()), mo = .34 + al() * .22, L = [0, .5, 1].map(t => { const q = u + t * (.17 - .04 * u), x = mel(x0, x1, q), y = y0 + arc * ((f0 ? .0155 : .013) * sin(Math.pow(min(1, q), 1.25) * PI * .92) - (f0 ? .0165 : .010) * q * q) + inc * (q - .4) * .03 + e * (ha + mo * t) * mel(1, .42, q), z = V.face(x, y), o = V.normale([x, y, z]); return T(add([x, y, z], o, fin ? .0044 - t * .0014 : .005)); }); m.boudin(L, s => [.00125 * (1 - s * .85), .0011 * (1 - s * .85)], { z: Z.sourcil, os: OS.tet, dehors: p => V.normale([p[0], p[1] - HT[1], p[2] - HT[2]]), uv: (a, w) => [i * .31 + a * .2, w * .4], mv: () => [0, 1.5 - 1.3 * u] }, 5, 5); } });
}

/** Place de la bouche, pour peindre la peau autour : [hauteur, demi-largeur]. */
export const placeBouche = v => { const F = formeDe(v), B = boucheDe(v); return [-.060 - (nezDe(v)[1] - 1) * .05 - .053 * F.h + hautBouche(v), B.w, B.s, B.o]; };
export const BOUCHES = { sourire: { w: .044, o: 0, s: .015 }, coin: { w: .040, o: 0, s: .010, d: .006 }, dents: { w: .049, o: .017, s: .017 }, large: { w: .056, o: .024, s: .021 }, rire: { w: .050, o: .036, s: .016, l: 1 }, petite: { w: .034, o: .010, s: .010 }, serieux: { w: .038, o: 0, s: .002 }, malin: { w: .043, o: 0, s: .013, d: .011 }, franc: { w: .053, o: .015, s: .013 }, timide: { w: .030, o: 0, s: .009 }, ravi: { w: .054, o: .031, s: .022, l: 1 }, moitie: { w: .046, o: .012, s: .013, d: .009 } };
for (const k in BOUCHES) if (BOUCHES[k].o || k === 'sourire') { BOUCHES[k].w *= .99; BOUCHES[k].o *= .94; BOUCHES[k].s *= .94; }
function bouche(m, v, V) {
  const B = boucheDe(v), os = OS.tet, y0 = V.yn - .053 * V.F.h + hautBouche(v), w = B.w, L = v.fin ? (v.sexe === 'f' ? 1.32 : 1.18) + .62 * v.fin.be : v.levres ?? .72, dx = B.d || 0;
  const mid = t => y0 + B.s * t * t * 1.05 + dx * t * .8, haut = t => mid(t) + B.o * .16 * (1 - t * t), bas = t => mid(t) - B.o * (1 - t * t) ** .75;
  const P = (x, y, h) => { const z = V.face(x, y), n = V.normale([x, y, z]); return T(add([x, y, z], n, h)); }, no = p => V.normale([p[0], p[1] - HT[1], p[2] - HT[2]]), nu = m.k(22, 10);
  const parle = t => -max(0, 1 - t * t), nl = m.k(22, 3), suit = q => [0, parle(borne((q * (nl + 2) - 1) / nl) * 2 - 1)];   // le bas de la bouche s'ouvre quand il parle
  m.surface(nu, m.k(7, 4), (u, q) => { const t = (u - .5) * 2, x = t * w; return P(x, mel(bas(t), haut(t), q), B.o ? .0014 : .0004); }, { z: Z.bouche, os, uv: (u, q) => [(u - .5) * 2, q], mv: (u, q) => [0, parle((u - .5) * 2) * (1 - q)] });
  if (!B.o) m.boudin(Array.from({ length: 13 }, (_, i) => { const t = (i / 12 - .5) * 2; return P(t * w, mid(t), .0010); }), s => { const k = sin(borne(s, .02, .98) * PI) ** .5; return [.0027 * k, .0021]; }, { z: Z.levre, os, dehors: no, uv: () => [9, 9], ao: .02 }, 20, 6);
  const lev = (g, ep, sg) => m.boudin(Array.from({ length: 15 }, (_, i) => { const t = (i / 14 - .5) * 2.04, q = borne(t, -1, 1); return P(t * w, g(q) + sg * ep * .62 * sqrtp(1 - q * q), .0004); }), s => { const t = abs(s - .5) * 2, k = (1 - t ** 2.6) ** .6; return [ep * k + .0006, (.0038 * k + .0006) * (.7 + .3 * L)]; }, { z: Z.levre, os, dehors: no, uv: () => [9, 9], ...(sg < 0 && { mv: (u, q) => suit(q) }) }, 22, 8);
  lev(haut, .0050 * L, 1); lev(bas, .0068 * L, -1);
  if (v.grain) { const [x, y] = v.grain; m.boule(P(x, y, .0004), .0030, { z: Z.sourcil, os }, 7, 5); }
}
const sqrtp = x => Math.sqrt(max(0, x));

export const BARBES = ['aucune', 'troisjours', 'courte', 'pleine', 'longue', 'bouc', 'moustache', 'collier'];
export function barbe(m, v, V) {
  const g = v.barbe; if (!g || g === 'aucune' || g === 'troisjours' || g === 'taillee' || g === 'bouc' && v.fin) return; const os = OS.tet, B = boucheDe(v), ym = V.yn - .053 * V.F.h + hautBouche(v) - B.o * .4 + B.s * .3, uv = (u, w) => [u * 9, w * 1.4];
  if (g === 'moustache' || g === 'bouc') m.paire(() => m.boudin([[-.004, V.yn - .030], [.018, V.yn - .029], [.038, V.yn - .036], [.057, V.yn - .050 + B.s * .5], [.068, V.yn - .056 + B.s]].map(([x, y]) => { const z = V.face(x, y); return T(add([x, y, z], V.normale([x, y, z]), .003)); }), s => { const k = Math.sqrt(borne(1.02 - s)) * mel(.8, 1, borne(s * 4)); return [.0135 * k, .0072 * k]; }, { z: Z.barbe, os, dehors: p => V.normale([p[0], p[1] - HT[1], p[2] - HT[2]]), uv: (u, w) => [u * 1.6, w * .5] }, 14, 10));
  if (g === 'pleine' || g === 'longue' || g === 'courte') { const f = g === 'courte' ? .74 : .94; m.paire(() => m.boudin([[-.003, V.yn - .029], [.018, V.yn - .029], [.038, V.yn - .036], [B.w + .010, V.yn - .050 + B.s * .5], [B.w + .024, V.yn - .070 + B.s * .5], [B.w + .028, V.yn - .092]].map(([x, y]) => { const z = V.face(x, y); return T(add([x, y, z], V.normale([x, y, z]), .0015)); }), s => { const k = Math.sqrt(borne(1.02 - s * .55)) * mel(.8, 1, borne(s * 4)); return [.0150 * k * f, .0066 * k * f]; }, { z: Z.barbe, os, dehors: p => V.normale([p[0], p[1] - HT[1], p[2] - HT[2]]), uv: (u, w) => [u * 1.6, w * .5] }, 16, 10)); }
  if (g === 'moustache') return;
  const ep = { courte: .0060, pleine: .0095, longue: .015, bouc: .0085, collier: .010 }[g], A = rad(g === 'bouc' ? (v.fin ? 42 : 34) : 96), chute = g === 'longue' ? .055 : g === 'pleine' ? .009 : g === 'bouc' ? .006 : .001, mou = g !== 'collier' && g !== 'bouc';
  // bord du haut : de la patte devant l'oreille jusqu'au-dessus de la lèvre
  const by = courbe(g === 'bouc' ? (v.fin ? [[0, ym - .016], [.42, ym - .013], [.70, ym + .012], [.90, V.yn - .044], [1, V.yn - .060]] : [[0, -.128], [.5, -.125], [.8, -.134], [1, -.160]]) : g === 'collier' ? [[0, -.150], [.35, -.142], [.62, -.085], [.86, -.030], [1, .020]] : [[0, V.yn - .024], [.20, V.yn - .026], [.36, V.yn - .034], [.58, -.066], [.80, -.036], [1, .022]]);
  const O = [0, -.02, 0], nu = m.k(64, 24), nv = m.k(26, 11);
  m.surface(nu, nv, (u, w) => {
    const s = (u - .5) * 2, k = abs(s), a = s * A, y1 = by(k), y2 = g === 'bouc' ? -.215 : mel(-.215, -.085, pal(.35, 1, k)), y = mel(y1, y2, w), pn = mel(rad(178), rad(150), k);
    // direction qui coupe la peau à la hauteur voulue
    const h = hypot(sin(a), cos(a)), R = .13, p0 = Math.atan2(R, y1 - O[1]), p = mel(p0, g === 'bouc' ? rad(163) : mel(rad(166), rad(128), pal(.3, 1, k)), w), d = dirige(a, p), t = sortie(V.f, O, d), q = add(O, d, t);
    const bord = min(pal(0, .16, w), pal(0, .10, 1 - w), pal(0, .10, 1 - k)), bx = q[0] / (B.w + .010), bz = (q[1] - ym) / (B.o * .62 + .0135), trou = mou && q[2] > .05 ? pal(.86, 1.35, hypot(bx, bz)) : 1;
    const men = Math.exp(-((k * A / rad(40)) ** 2)) * pal(.25, .95, w), gr = (bruit(a * 9, p * 2.2, 2) * .0024 + abs(sin(a * 13 + bruit(a * 3, p * 2) * 2)) * .0014); let e = mel(-.005, ep + gr + men * .004, min(bord, trou)); const r = add(q, V.normale(q), e); r[1] -= chute * men * trou; r[2] += chute * .12 * men; return T(r);
  }, { r: 1, z: Z.barbe, os, uv: (u, w) => [u * 9 + bruit(u * 6, w * 3) * .5, w * 1.1], ao: (u, w) => 1 - .35 * pal(.7, 1, w) });
}
