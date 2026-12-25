// Cheveux, casquettes, bonnets et chapeaux.
import { Z } from './zones.js';
import { PI, sin, cos, abs, min, max, hypot, rad, borne, mel, pal, add, nrm, courbe, ell, unir, sortie, bruit, hasard, OS } from './forme.js';
import { HT, dirige } from './tete.js';
import { pave } from './corps.js';
import { coutures } from './forme.js';

const O = [0, .02, -.012], T = p => add(p, HT);
/** Bord des cheveux : angle depuis le sommet, selon le tour de tête (0 devant, 180 derrière). */
const BORDS = {
  homme: [[0, 47], [22, 48], [40, 53], [54, 66], [66, 82], [74, 100], [82, 101], [90, 84], [104, 90], [122, 112], [150, 124], [180, 127]],
  recul: [[0, 40], [16, 38], [34, 32], [48, 52], [62, 80], [74, 99], [82, 100], [90, 84], [104, 90], [122, 112], [150, 124], [180, 127]],
  femme: [[0, 49], [24, 50], [44, 57], [58, 72], [70, 92], [80, 104], [92, 108], [110, 114], [130, 120], [180, 130]],
  raie: [[0, 40], [24, 43], [44, 54], [58, 72], [70, 92], [80, 104], [92, 108], [110, 114], [130, 120], [180, 130]],
  frange: [[0, 62], [24, 63], [44, 67], [58, 76], [70, 94], [80, 104], [92, 108], [110, 114], [130, 120], [180, 130]],
};
const B = Object.fromEntries(Object.entries(BORDS).map(([k, l]) => [k, courbe(l.map(([a, b]) => [a, rad(b)]))]));
const tour = a => { a = abs(a) % (2 * PI); return (a > PI ? 2 * PI - a : a) * 180 / PI; };

function outils(m, v, V) {
  const crane = V.crane, C = (a, p, e = 0) => { const d = dirige(a, p), t = sortie(crane, O, d); return add(O, d, t + e); };
  const dir = p => nrm(add(p, O, -1)), sur = (d, e = 0) => { d = nrm(d); return add(O, d, sortie(crane, O, d) + e); }, deh = p => nrm([p[0] - HT[0], (p[1] - HT[1] - O[1]) * .9, p[2] - HT[2] - O[2]]);
  /** Une mèche ; de près, elle se divise en brins plus fins, de longueurs différentes. */
  const gerbe = (P, r, o, ns, nt) => {
    if (1) return m.boudin(P, r, o, m.q > .85 ? ns + 6 : ns, m.q > .85 ? nt + 3 : nt); const n = P.length - 1, L = P.map((p, i) => { const t = nrm(add(P[min(n, i + 1)], P[max(0, i - 1)], -1)), h = o.dehors(p); return [nrm([t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]]), h]; }), R = r(.35), g = P[0][0] * 91 + P[n][2] * 57 + P[n][0] * 33;
    for (const j of [-1, 0, 1]) { const f = 1 - (j ? .05 + .13 * abs(sin(g + j * 2)) : .02 * abs(sin(g))), Q = P.map((p, i) => { const s = i / n, x = s * f * n, a = min(n - 1, Math.floor(x)), q = add(P[a], add(P[a + 1], P[a], -1), x - a); return add(add(q, L[a][0], j * R[0] * (.50 + .16 * s * (j * sin(g) + 1))), L[a][1], (j ? -.10 : .16) * R[1] * (1 - s)); }); m.boudin(Q, s => { const [a, b] = r(s); const e = 1 - .62 * s ** 2.2; return [a * .52 * e, b * .80 * e]; }, { ...o, uv: (u, w) => { const q = o.uv(u, w); return [q[0] * .55 + j * 1.7, q[1]]; } }, ns, 7); }
  };
  /** calotte qui suit le bord des cheveux */
  const calotte = (bord, ep, o = {}) => {
    const b = B[bord], nu = m.k(o.nu || 72, 28), nv = m.k(o.nv || 18, 9), s = o.sillons ?? 9, A = o.ampl ?? .0022;
    m.surface(nu, nv, (u, w) => { const a = u * 2 * PI, P = b(tour(a)), q = 1 - (1 - w) ** 1.35, p = q * P, e0 = typeof ep === 'function' ? ep(a, p, q) : ep, k = pal(0, bord === 'homme' && m.q > .85 ? .26 : .13, 1 - q), g = A * (abs(sin(a * s + bruit(a * 1.4, q * 2) * 1.6)) - .5) * pal(.15, .5, q); return T(C(a, p, mel(-.004, max(.002, e0 + g), sqrtp(k)))); },
      { f: 1, r: 1, z: Z.cheveux, os: OS.tet, uv: (u, w) => [u * 34 + bruit(u * 9, w * 3) * .7, w * .8], ao: (u, w) => .86 + .14 * pal(0, .3, 1 - w) });
  };
  /** mèche balayée sur le crâne, de d0 vers d1 (directions), hauteur e0 → em → e1 */
  const balaye = (d0, d1, e0, em, e1, l, o = {}) => { d0 = nrm(d0); d1 = nrm(d1); const P = []; for (let i = 0; i <= 6; i++) { const s = i / 6, d = nrm([0, 1, 2].map(k => mel(d0[k], d1[k], s) + (o.cote ? o.cote[k] * sin(s * PI) : 0))); P.push(T(sur(d, s < (o.pic || .5) ? mel(e0, em, pal(0, o.pic || .5, s)) : mel(em, e1, pal(o.pic || .5, 1, s))))); } if (o.bout) P[6] = add(P[6], o.bout);
    return gerbe(P, s => { const k = (o.pic ? sqrtp(min(1, s * 14 + .04)) : min(1, .45 + s * 2.2)) * sqrtp(1 - Math.pow(s, o.pt || 3.2)); const q = o.pic ? pal(-.06, .34, s) : 1; return [l * (o.pic ? .55 + .45 * q : 1) * k + .0008, (o.h || l * .55) * k * (.30 + .70 * q) + .0008]; }, { z: Z.cheveux, os: OS.tet, dehors: deh, uv: (u, w) => [cos(u * 2 * PI) * 1.1 + (o.g || 0), w * .8], ao: (u, w) => mel(.62, 1, pal(-.4, .6, -sin(u * 2 * PI))) }, o.ns || 9, 9); };
  /** mèche qui tombe : part du crâne en (a, p) puis descend librement */
  const tombe = (a, p, long, l, o = {}) => {
    const P = [], pl = rad(o.pl || 92), n = 5; for (let i = 0; i <= n; i++) { const q = mel(p, pl, i / n), aa = a + (o.va || 0) * (1 - i / n); P.push(C(aa, q, mel(o.e0 ?? .006, o.e1 ?? .020, i / n))); }
    const b = P[n], d = nrm([sin(a), 0, cos(a)]), N = 7, ro = o.ro ?? -.10; for (let i = 1; i <= N; i++) { const s = i / N, y = b[1] - long * s, w = (o.onde || 0) * sin(s * (o.tours || 2) * 2 * PI + (o.ph || 0)) * min(1, s * 2.5), r = (o.ev ?? .02) * sin(s * PI * .9) + ro * long * s * s; P.push([b[0] + d[0] * r + d[2] * w, y, b[2] + d[2] * r - d[0] * w * .9 + (o.av || 0) * s]); }
    const Q = P.map(T), yc = HT[1] - .13; return gerbe(Q, s => { const k = min(1, .55 + s * 2.4) * (o.plein ? sqrtp(1 - Math.pow(s, 14)) : sqrtp(1 - Math.pow(s, 9))); return [l * k + .001, (o.h || l * .42) * k + .001]; }, { z: Z.cheveux, os: p => [OS.tet, OS.chv, pal(yc + .02, yc - .20, p[1]) * .9], dehors: p => nrm([p[0] - HT[0], .05, p[2] - HT[2] - O[2]]), uv: (u, w) => [cos(u * 2 * PI) * 1.3 + (o.g || 0), w * 1.6], ao: (u, w) => mel(.55, 1, pal(-.5, .6, -sin(u * 2 * PI))) }, o.ns || 18, 9);
  };
  /** Lisière des cheveux courts : de petites pointes couchées qui débordent un peu, sur les tempes, derrière les oreilles et dans la nuque. */
  const lisiere = (sous, dev = 0, ep = .011) => { return; const b = B.homme, h = hasard(31), n = m.k(66, 40); for (let r = sous ? 1 : 0; r < 2; r++) for (let i = 0; i < n; i++) { const a = rad(mel(dev, 360 - dev, (i + r * .5) / n)), k = tour(a); if (k > 76 && k < 94) continue; if (k < 44) { if (r || sous) continue; const P = b(k) - rad(.5 + h() * 2), Q = []; for (let j = 0; j <= 4; j++) { const t = j / 4; Q.push(T(C(a - t * rad(9), P - rad(30 + h() * 5) * t, ep * mel(.05, 2.9, 1 - (1 - t) ** 1.7)))); } const L = .0078 + h() * .003, g = h() * 9; m.boudin(Q, t => { const q = sqrtp(min(1, t * 5 + .02)) * (1 - .3 * t); return [L * q + .0004, .0050 * q + .0004]; }, { z: Z.cheveux, os: OS.tet, dehors: deh, uv: (u, w) => [cos(u * 2 * PI) * .5 + g, w * .6], ao: (u, w) => mel(.80, 1, pal(-.4, .6, -sin(u * 2 * PI))) }, 7, 6); continue; } const s = a > PI ? -1 : 1, P = b(k), l = rad(mel(19, 28, h())) * (r ? 1 : 1.5), fin = P - (r ? 0 : rad(13)) + rad(mel(-1.5, 3.2, h())), av = rad(mel(-9, -3, h())) * s * pal(40, 95, k), Q = []; for (let j = 0; j <= 3; j++) { const t = j / 3; Q.push(T(C(a - av * (1 - t), fin - l * (1 - t), mel(r ? ep * .5 : ep, r ? .0004 : ep * .45, t ** 1.3)))); }
    const L = .0090 + h() * .0035, g = h() * 9; m.boudin(Q, t => { const q = min(1, .5 + t * 2) * (1 - t ** 1.9); return [L * q + .0004, .0040 * q + .0004]; }, { z: Z.cheveux, os: OS.tet, dehors: deh, uv: (u, w) => [cos(u * 2 * PI) * .7 + g, w * .5], ao: (u, w) => mel(.74, 1, pal(-.4, .6, -sin(u * 2 * PI))) }, 6, 6); } };
  /** Mèche folle : fine, détachée du reste, pour casser le bord trop net. */
  const folle = (d0, d1, e0, em, e1, l, g) => { return; const P = []; d0 = nrm(d0); d1 = nrm(d1); for (let i = 0; i <= 4; i++) { const s = i / 4; P.push(T(sur([0, 1, 2].map(k => mel(d0[k], d1[k], s)), s < .5 ? mel(e0, em, s * 2) : mel(em, e1, s * 2 - 1)))); } m.boudin(P, s => { const k = min(1, .4 + s * 3) * sqrtp(1 - s ** 1.8); return [l * k + .0004, l * .5 * k + .0004]; }, { z: Z.cheveux, os: OS.tet, dehors: deh, uv: (u, w) => [cos(u * 2 * PI) * .5 + g, w * .6], ao: .96 }, 8, 5); };
  return { C, sur, dir, deh, calotte, balaye, tombe, lisiere, folle };
}
const sqrtp = x => Math.sqrt(max(0, x)), vecteur = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** chaque coupe : f(outils, m, sous) ; sous = une coiffe est posée dessus */
export const COUPES = {
  chauve: () => {},
  ras: ({ calotte, lisiere }, m, sous) => { calotte('homme', .0045, { ampl: 0 }); lisiere(sous, 0, .005); },
  // des nappes de longues mèches, du haut du crâne vers le front
  court: ({ calotte, balaye }, m, sous) => { calotte('homme', sous ? .006 : (a, p, q) => .008 + .012 * (1 - pal(.40, .92, q))); if (sous) return; const fi = m.q > .6 ? 1.55 : 1, h = hasard(5); for (const [n0, za, zb, e, l0] of [[7, .10, -1.25, .030, .038], [8, .62, -.75, .038, .036], [12, 1.06, -.25, .042, .034]]) { const n = Math.round(n0 * fi), l = l0 / fi ** .72; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) / ((n - 1) / 2); balaye([x * .74 + .04 + (h() - .5) * .10, .80 - .16 * x * x, za + .10 - .34 * x * x + (h() - .5) * .12], [x * .66 - .26 + (h() - .5) * .34, .92 + (h() - .5) * .14, zb + (h() - .5) * .30], -.004, e * (.82 + h() * .42), .010, l * (.72 + h() * .62), { g: h() * 9, h: .017, cote: [-.05, .10, 0], pt: 2.6, ns: 14, f: fi, pic: .34 }); } } },
  meche: ({ calotte, balaye }, m, sous) => { calotte('homme', sous ? .006 : (a, p, q) => .008 + .012 * (1 - pal(.40, .92, q))); if (sous) return; const fi = m.q > .6 ? 1.55 : 1, h = hasard(8); for (const [n0, za, zb, e, l0] of [[7, .05, -1.25, .036, .040], [8, .58, -.80, .050, .038], [12, 1.10, -.30, .057, .034]]) { const n = Math.round(n0 * fi), l = l0 / fi ** .72; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = t * 2 - 1; balaye([x * .72 + .02 + (h() - .5) * .08, .80 - .16 * x * x, za + .10 - .34 * x * x + (h() - .5) * .10], [x * .62 - .50 + (h() - .5) * .28, .90 - .10 * t + (h() - .5) * .12, zb + .10 * t + (h() - .5) * .26], -.004, e * (.72 + .28 * sin(PI * mel(.25, .95, t))) + (h() - .4) * .020, .012, l * (.72 + h() * .62), { g: h() * 9, h: .020, cote: [-.10, .14, .04], pt: 2.3, ns: 16, pic: .30 }); } } },
  epis: ({ calotte, balaye }, m, sous) => { calotte('homme', sous ? .006 : (a, p, q) => .008 + .012 * (1 - pal(.40, .92, q))); if (sous) return; const fi = m.q > .6 ? 1.55 : 1, h = hasard(3); for (const [n0, za, zb, e, l0] of [[7, .02, -1.15, .034, .036], [8, .52, -.55, .044, .034], [11, 1.08, .06, .048, .031]]) { const n = Math.round(n0 * fi), l = l0 / fi ** .72; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) / ((n - 1) / 2); balaye([x * .74 + .04, .80 - .16 * x * x, za + .10 - .34 * x * x], [x * .86 - .06 + (h() - .5) * .30, .95 - .18 * x * x, zb + (h() - .5) * .20], -.004, e, e * .95 + .006 + h() * .014, l + h() * .006, { g: h() * 9, h: .018, pt: 1.9, ns: 14, f: fi, pic: .36 }); } } },
  raie: ({ calotte, balaye, lisiere, folle }, m, sous) => { calotte('homme', sous ? .006 : (a, p, q) => .008 + .014 * (1 - pal(.42, .92, q))); lisiere(sous); if (sous) return; const h = hasard(9); for (let i = 0; i < 8; i++) folle([.40 - i * .06, .94, .95 - i * .24], [-.60 - h() * .15, .74 + h() * .12, 1.0 - i * .24], .034, .052, .020 + h() * .014, .007 + h() * .003, h() * 9); for (let r = 0; r < 6; r++) { const z = .86 - r * .34; for (let i = 0; i < 2; i++) balaye([.52, .92, z - .16], [-.62 - i * .16, .80 - i * .22, z + .02 - i * .05], .006, .038 - i * .010, .012, .031 + h() * .005, { g: h() * 9, h: .016, cote: [0, .16, .06] }); balaye([.50, .92, z - .10], [.98, .30, z - .16], .006, .016, .006, .026, { g: h() * 9, h: .010 }); } },
  degarni: ({ calotte }) => calotte('recul', (a, p, q) => mel(-.004, .012, pal(.35, .8, q)), { nv: 24 }),
  carre: (o, m, sous) => longue(o, sous, { g: 4, n: 17, long: .125, dev: .118, l: .034, h: .014, ro: -.20, ev: .014, plein: 1, av: .012 }),
  frange: (o, m, sous) => longue(o, sous, { g: 14, n: 17, long: .13, dev: .12, l: .037, h: .017, ro: -.18, ev: .014, plein: 1, av: .012, frange: 1 }),
  long: (o, m, sous) => longue(o, sous, { g: 6, n: 19, long: .30, dev: .31, l: .040, h: .019, ro: -.08, ev: .020, av: .050, onde: .005, tours: 1 }),
  ondule: (o, m, sous) => longue(o, sous, { g: 12, n: 21, long: .30, dev: .32, l: .041, h: .023, ro: -.02, ev: .040, av: .048, onde: .016, tours: 1.8, e: .012 }),
  boucle: ({ calotte, C }, m, sous) => boucles(m, C, calotte, sous, 1),
  afro: ({ calotte, C }, m, sous) => boucles(m, C, calotte, sous, .45),
  chignon: ({ calotte, sur }, m, sous) => { calotte('raie', .010, { sillons: 13, ampl: .0035 }); if (sous) return; const h = hasard(2), c = add(T(sur([0, 1, -.35], .035)), [0, .012, 0]); m.boule(c, [.062, .050, .060], { z: Z.cheveux, os: OS.tet, uv: (u, w) => [u * 14, w] }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 13, r = sqrtp(1 - y * y), d = [r * sin(a), y * .8, r * cos(a)]; m.boule(add(c, d, .050), .021 + h() * .005, { z: Z.cheveux, os: OS.tet, uv: (u, w) => [u * 5 + i, w], ao: (u, w, p) => .75 + .25 * pal(.02, .07, hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])) }, 9, 6); } },
  queue: ({ calotte, sur }, m, sous) => { calotte('raie', .010, { sillons: 12, ampl: .003 }); const b = T(sur([0, sous ? .05 : .45, -1], .012)); m.boule(add(b, [0, 0, -.006]), [.024, .024, .018], { z: Z.elast, os: OS.tet }); const h = hasard(7); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, e = [sin(a) * .020, cos(a) * .014, 0]; m.boudin([b, add(add(b, e), [0, .004, -.045]), add(add(b, e, 1.7), [0, -.075, -.085]), add(add(b, e, 1.5), [0, -.18, -.080]), add(add(b, e, .3), [0, -.28 - h() * .03, -.052])], s => { const k = min(1, .5 + s * 3) * sqrtp(1 - s ** 4); return [.028 * k + .001, .021 * k + .001]; }, { z: Z.cheveux, os: p => [OS.tet, OS.chv, pal(b[1], b[1] - .2, p[1])], uv: (u, w) => [cos(u * 2 * PI) + i * 1.7, w], ao: .92 }, 14, 9); } },
  tresses: ({ calotte, tombe }, m, sous) => { calotte('raie', sous ? .006 : .010, { sillons: 14, ampl: .004 }); const h = hasard(15); for (let r = 0; r < 2; r++) for (let i = 0; i < 19; i++) { const a = rad(mel(-172, 172, (i + r * .5) / 19)); if (abs(a) < rad(r ? 66 : 58)) continue; const k = tour(a); tombe(a, rad(sous ? 62 : 24 + r * 16), (k > 110 ? .20 : .22) + h() * .06, .0135, { g: h() * 9, e1: .018 + r * .010, ev: .018 + h() * .012, ro: .02, h: .0125, plein: 1, av: k < 95 ? .035 : 0, onde: .004, tours: 2, ph: i, ns: 16 }); } },
  nattes: ({ calotte, C }, m, sous) => { calotte('raie', sous ? .007 : .012, { sillons: 10, ampl: .003 }); m.paire(() => { const b = T(C(rad(108), rad(112), .012)); for (let i = 0; i < 9; i++) { const s = i / 8; for (const c of [-1, 1]) { const q = [b[0] + .018 - s * .030 + c * .012, b[1] - .012 - i * .028 - (c > 0 ? .014 : 0), b[2] + .015 + s * .115 - s * s * .02]; m.boule(q, [.0205 - s * .005, .0215, .0185 - s * .004], { z: Z.cheveux, os: p => [OS.tet, OS.chv, pal(b[1], b[1] - .2, p[1])], uv: (u, w) => [u * 4 + i, w], ao: .92 }, 10, 7); } } const f = [b[0] - .012, b[1] - .275, b[2] + .11]; m.boule(f, [.015, .010, .014], { z: Z.elast, os: OS.chv }, 8, 5); m.boule(add(f, [0, -.026, .002]), [.017, .026, .015], { z: Z.cheveux, os: OS.chv, uv: (u, w) => [u * 5, w] }, 9, 6); }); },
};
/** cheveux longs : raie, mèches de devant qui encadrent le visage, puis rideau de mèches jusqu'à la nuque */
function longue({ calotte, tombe, balaye }, sous, c) {
  if (sous) c = { ...c, ev: c.ev * .45, ro: c.ro - .05 }; const h = hasard(c.g), e = sous ? -.010 : c.e || 0, t = (s, a, p, long, l, o) => tombe(s * a, p, long, l, { g: h() * 9, h: c.h, ro: c.ro, ev: c.ev, plein: c.plein, onde: c.onde || 0, tours: (c.tours || 0) + h() * .3, ph: a * 2 + h(), ns: c.onde > .01 ? 24 : 17, ...o, va: (o.va || 0) * s });
  calotte(c.frange ? 'frange' : 'raie', sous ? .007 : .014 + e);
  for (let i = 0; i < c.n; i++) { const a = rad(mel(86, 274, i / (c.n - 1))), k = tour(a); t(1, a, rad(sous ? 62 : 24), mel(c.dev, c.long, pal(90, 130, k)) + h() * .02, c.l, { e1: .022 + e, e0: sous ? -.004 : .006, av: k < 100 ? c.av * .6 : 0 }); }
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) t(s, rad((sous ? 84 : 80) - i * 6), rad(sous ? 66 : 34 - i * 7), c.dev + h() * .02, c.l * (sous ? .90 : .92), { h: c.h * (sous ? .45 : 1), pl: 90, e0: sous ? -.004 : .012, e1: .026 + e + i * (sous ? .002 : .004), va: sous ? 0 : -rad(62 - i * 8), av: c.av });
  if (c.frange && !sous) for (let i = 0; i < 9; i++) { const x = (i - 4) / 4; balaye([x * .5, 1, .35], [x * .92, .42 - .06 * h() + .05 * x * x, 1], .012, .030, .012, .027, { g: h() * 9, h: .012, pt: 8 }); }
}

function boucles(m, C, calotte, sous, vol) {
  const h = hasard(21), b = B.femme; calotte('femme', (a, p, q) => (sous ? .008 : .03 * vol + .012) + (q > .5 && !sous ? .012 * vol : 0), { ampl: .003 }); const n = m.q > .7 ? 150 : 84;
  for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.62, a = i * 2.39996, p = Math.acos(borne(y, -1, 1)), t = tour(a), P = b(t); if (p > P + (t > 62 ? .30 * vol : .02) || (sous && p < rad(74))) continue; const bas = pal(rad(60), rad(105), p), e = (.040 + .055 * bas) * vol + .010, r = (.021 + .009 * vol) * (.85 + h() * .4), c = T(C(a, p, e)), d = nrm(add(c, HT, -1));
    // boucle : petite spirale de volume
    const L = nrm([d[2], (h() - .5) * .8, -d[0]]), U = [d[1] * L[2] - d[2] * L[1], d[2] * L[0] - d[0] * L[2], d[0] * L[1] - d[1] * L[0]], P2 = [], tr = 1.75, f = h() * 6, nj = 14; for (let j = 0; j <= nj; j++) { const s = j / nj, g = f + s * tr * 2 * PI, R = r * (1 - .35 * s); P2.push(add(add(add(c, L, cos(g) * R), U, sin(g) * R), d, s * r * .9)); }
    m.boudin(P2, s => { const k = sqrtp(1 - s ** 5); return [r * .42 * k * (1 - .25 * s) + .001, r * .46 * k * (1 - .25 * s) + .001]; }, { z: Z.cheveux, os: OS.tet, uv: (u, w) => [cos(u * 2 * PI) * .8 + i * 1.3, w], ao: (u, w, p) => mel(.55, 1, pal(-.012, .022, (p[0] - c[0]) * d[0] + (p[1] - c[1]) * d[1] + (p[2] - c[2]) * d[2])) }, m.q > .85 ? 20 : 11, 6); }
}

export function cheveux(m, v, V, sous) { const o = outils(m, v, V); (COUPES[v.coupe] || COUPES.court)(o, m, sous); }

/* ------------------------------------------------------------------ coiffes */
export const COIFFES = {
  aucune: null,
  casquette(m, V, o) {
    dome(m, o, { ep: .017, haut: .036, bord: a => rad(mel(56, 82, pal(25, 112, a))), coutures: 6 }); m.boule(T(o.C(0, 0, .053)), [.012, .006, .012], { z: Z.coiffe, os: OS.tet, uv: () => [0, 0] }, 9, 5);
    visiere(m, o, { p: 54, larg: 63, av: .142, chute: .036, bombe: .046 });
    for (const a of [-125, -62, 62, 125]) { const d = o.dir(o.C(rad(a), rad(34))), c = T(o.C(rad(a), rad(34), .0365)); m.surface(m.k(14, 7), 4, (u, w) => { const t = u * 2 * PI, h = w * 2 * PI, x = nrm([d[2], 0, -d[0]]), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], r = .0044 + .0012 * cos(h); return add(add(add(c, x, r * cos(t)), y, r * sin(t)), d, .0014 * sin(h)); }, { f: 1, r: 1, z: Z.coiffe2, os: OS.tet, uv: () => [0, 0], ao: .8 }); }
    reglage(m, o);
  },
  bonnet(m, V, o) {
    const n = 34, ny = m.k(20, 9), nu = m.q > .7 ? n * 4 : n * 2, cote = (a, k) => .0030 * k * cos(a * n);
    m.surface(nu, ny, (u, w) => { const a = u * 2 * PI, p = w * rad(60), e = .030 + .034 * (1 - pal(0, .75, w)) + .012 * sin(w * PI); return T(o.C(a, p, e + cote(a, pal(.02, .35, w)))); }, { f: 1, r: 1, z: Z.coiffe, os: OS.tet, uv: () => [0, 0], ao: (u, w) => (.80 + .20 * cos(u * 2 * PI * n)) * (1 - .3 * pal(.86, 1, w)) });
    const pr = courbe([[0, 50, .024], [.16, 51, .046], [.5, 60, .050], [.84, 70, .044], [.94, 71.5, .032], [1, 70, .012]]);
    m.surface(nu, m.k(12, 7), (u, w) => { const a = u * 2 * PI, [p, e] = pr(w), t = mel(0, 9, pal(30, 130, tour(a))); return T(o.C(a, rad(p + t), e + cote(a, pal(0, .2, w) * pal(0, .1, 1 - w)))); }, { f: 1, r: 1, z: Z.coiffe2, os: OS.tet, uv: () => [0, 0], ao: (u, w) => .80 + .20 * cos(u * 2 * PI * n) });
  },
  pompon(m, V, o) { COIFFES.bonnet(m, V, o); const c = T(o.C(0, 0, .092)), h = hasard(3); m.boule(c, .040, { z: Z.coiffe3, os: OS.tet, uv: (u, w) => [u * .2, w * .2] }); for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, a = i * 2.4, r = sqrtp(1 - y * y); m.boule(add(c, [r * sin(a), y, r * cos(a)], .034), .013, { z: Z.coiffe3, os: OS.tet, uv: (u, w) => [u * .1 + i, w * .1] }, 6, 4); } },
  bob(m, V, o) { dome(m, o, { ep: .014, haut: .030, plat: .6, bord: () => rad(63) }); bord(m, o, { p: 62, l: .085, tombe: .050, ourlets: 3 }); ruban(m, o, 52, 63, Z.coiffe3, .0185); },
  chapeau(m, V, o) {
    dome(m, o, { ep: .015, haut: .062, plat: .85, bord: () => rad(62), pince: 1 }); bord(m, o, { p: 61, l: .098, tombe: .014, releve: .020 }); ruban(m, o, 47, 62, Z.coiffe3, .0195);
  },
  gavroche(m, V, o) {
    const pr = courbe([[0, 0, .034], [.35, 26, .040], [.62, 46, .050], [.80, 59, .044], [.92, 66, .024], [1, 68, .006]]);
    m.surface(m.k(64, 28), m.k(22, 11), (u, w) => { const a = u * 2 * PI, [p, e] = pr(w), av = cos(a), c = Math.abs(((u * 8 + .5) % 1) - .5), q = o.C(a, rad(p + (av < 0 ? 12 * -av : 0)), e * (1 + .22 * max(0, av)) - .0022 * exp2(c, .05) * pal(.06, .2, w)); q[2] += .022 * pal(.2, .7, w) * max(0, av); return T(q); }, { f: 1, r: 1, z: Z.coiffe, os: OS.tet, uv: (u, w) => [u * .9, w * .22], ao: (u, w) => 1 - .35 * pal(.84, 1, w) - .18 * exp2(Math.abs(((u * 8 + .5) % 1) - .5), .05) });
    m.boule(T(o.C(0, 0, .035)), [.012, .006, .012], { z: Z.coiffe, os: OS.tet, uv: () => [0, 0] }, 9, 5); visiere(m, o, { p: 59, larg: 56, av: .085, chute: .032, bombe: .012, z: Z.coiffe });
  },
  chapka(m, V, o) {
    dome(m, o, { ep: .022, haut: .022, bord: () => rad(66), coutures: 4 }); const h = hasard(12), dens = m.q > .85 ? 1 : m.q > .5 ? .34 : .16;
    // bande de fourrure : un bourrelet, puis des poils couchés vers le bas et un peu en désordre
    const bande = (a0, a1, pr, nu, n, long) => { const P = courbe(pr), F = (a, w) => { const k = sin(borne((a - a0) / (a1 - a0), .001, .999) * PI) ** .28, [p, e] = P(w); return o.C(a, rad(p), (e + bruit(a * 9, p * .12) * .005) * (.35 + .65 * k)); };
      m.surface(m.k(nu, 9), m.k(14, 8), (u, w) => T(F(mel(a0, a1, u), w)), { r: 1, z: Z.fourrure, os: OS.tet, uv: (u, w) => [u * (a1 - a0) * .19, w * .1], ao: (u, w) => .72 + .28 * sin(w * PI) });
      const L = []; for (let i = 0; i < n * dens; i++) { const a = mel(a0 + .02, a1 - .02, h()), w = mel(.10, .93, h()), p = F(a, w), da = .01, nn = nrm(vecteur(add(F(a, min(1, w + .02)), p, -1), add(F(a + da, w), p, -1))), t = nrm(add(F(a + (h() - .5) * .16, min(1, w + .10)), p, -1)), l = long * (.7 + h() * .7); L.push([T(add(p, nn, -.003)), nn, T(add(add(p, t, l * .85), nn, l * (.30 + h() * .30))), .0025 / Math.sqrt(dens) ** .8, [a * .19 + h() * .01, w * .1], .72 + .28 * sin(w * PI)]); } m.poils(L, { z: Z.fourrure, os: OS.tet }); };
    bande(rad(-80), rad(80), [[0, 32, .018], [.12, 32, .052], [.5, 49, .074], [.88, 65, .064], [1, 66, .014]], 44, 2600, .021);
    bande(rad(66), rad(294), [[0, 40, .020], [.15, 42, .048], [.6, 62, .056], [1, 78, .012]], 50, 1800, .020);
    // oreillettes : cuir dehors, fourrure dedans, qui déborde tout autour
    m.paire(() => { const b = o.C(rad(88), rad(62), .050), P = [b, add(b, [.012, -.055, .004]), add(b, [.014, -.13, .010]), add(b, [.004, -.205, .018]), add(b, [-.008, -.250, .022])].map(T), pt = courbe(P.map((q, i) => [i / 4, ...q])), la = s => sqrtp(1 - borne(s) ** 6) * mel(.060, .044, s) + .002, os = p => [OS.tet, OS.chv, pal(1.28, 1.12, p[1]) * .5];
      m.boudin(P, s => [la(s), .013], { z: Z.coiffe, os, dehors: () => [1, 0, .1], uv: (u, w) => [u * .2, w * .25] }, 14, 16); m.boudin(P.map(p => add(p, [-.016, -.002, .003])), s => [la(s) * 1.16, .026], { z: Z.fourrure, os, dehors: () => [1, 0, .1], uv: (u, w) => [u * .2, w * .25] }, 14, 16);
      const L = []; for (let i = 0; i < 900 * dens; i++) { const s = h() ** .85, t = h() * 2 * PI, c = pt(s), x = cos(t), y = sin(t), bout = s > .93 ? 1 : 0; if (y > .55) continue; const n = nrm([y * .75, bout * -.8 + .05, x]), q = add(add(c, [0, 0, 1], x * la(s) * 1.04), [1, 0, 0], y * .015 - .016), l = .022 * (.7 + h() * .7); L.push([q, n, add(add(q, n, l * .75), [(h() - .5) * .008, -l * .62, (h() - .5) * .010]), .0025 / Math.sqrt(dens) ** .8, [t * .04, s * .25], .86]); } m.poils(L, { z: Z.fourrure, os });
      const e = add(P[4], [0, .006, 0]); m.boudin([e, add(e, [-.004, -.05, .006]), add(e, [-.006, -.09, .008])], .0035, { z: Z.coiffe3, os: OS.chv }, 4, 5); });
  },
  bandeau(m, V, o) { ruban(m, o, 44, 66, Z.coiffe, .020, 8); },
};
const exp2 = (x, r) => Math.exp(-(x * x) / (r * r));

function dome(m, o, { ep, haut, bord, coutures = 0, plat = 0, pince = 0 }) {
  m.surface(m.k(66, 28), m.k(20, 10), (u, w) => {
    const a = u * 2 * PI, q = w < .94 ? w / .94 : 1, P = bord(tour(a)), p = q * P; let e = ep + haut * (1 - pal(.25, .95, q)); if (plat) e += .034 * plat * exp2(q - .60, .24); if (w > .97) e -= .013;
    let c = 0; if (coutures) c = exp2(Math.abs(((u * coutures + .5) % 1) - .5) * sin(p) , .022) * pal(.05, .2, q); const r = o.C(a, p, e - .0022 * c); if (pince) { const s = pal(.5, 0, q); r[1] -= .030 * s * exp2(r[0], .034); const f = exp2(r[0] - .048 * Math.sign(r[0] || 1), .026) * exp2(r[2] - .085, .05); r[1] -= .010 * f * s; r[2] -= .014 * exp2(abs(r[0]) - .052, .026) * pal(.0, .1, r[2]) * pal(.35, .55, q) * pal(.8, .6, q); } return T(r);
  }, { f: 1, r: 1, z: Z.coiffe, os: OS.tet, uv: (u, w) => [u * 1.05, w * .24], co: coutures ? (u, w) => { const q = w < .94 ? w / .94 : 1, a = u * 2 * PI, p = q * bord(tour(a)); return coudre(((((u * coutures + .5) % 1) - .5) / coutures) * 2 * PI * .19 * sin(p) * (Math.floor(u * coutures + .5) % 2 ? -1 : 1), (.955 - w) * .22); } : undefined, ao: (u, w) => (1 - (coutures ? .10 * exp2(Math.abs(((u * coutures + .5) % 1) - .5) * (.3 + w), .02) : 0)) * (w > .965 ? .7 : 1) });
}
/** Ouverture derrière la casquette : les cheveux dans l'arche, son ourlet et la patte de réglage. */
function reglage(m, o) {
  const A = rad(24), h = t => mel(82, 57, Math.sqrt(max(0, 1 - t * t))), P = (t, k, e) => T(o.C(PI + t * A, rad(mel(82.5, h(t), k)), e));
  m.surface(m.k(20, 9), m.k(9, 5), (u, w) => P((u - .5) * 2, w, .0225), { r: 0, z: Z.cheveux, os: OS.tet, uv: (u, w) => [u * 5, w * .5], ao: (u, w) => .50 + .42 * min(1, 2.6 * min(1 - w, .5 - abs(u - .5))) });
  m.boudin(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI; return T(o.C(PI - cos(a) * A * 1.05, rad(83 - 26 * sin(a)), .0215)); }), () => [.0052, .0036], { z: Z.coiffe2, os: OS.tet, dehors: o.deh, uv: () => [0, 0] }, 26, 8);
  m.surface(m.k(20, 9), 5, (u, w) => T(o.C(PI + (u - .5) * 2 * A * 1.05, rad(mel(72.5, 81.5, w)), w === 0 || w === 1 ? .020 : .033)), { r: 1, z: Z.coiffe2, os: OS.tet, uv: (u, w) => [u * .16, w * .02], co: (u, w) => (w - .5) * .02 + .0046 });
}
const coudre = coutures;
function ruban(m, o, p0, p1, z, e, n = 0) { m.surface(m.k(60, 26), 6, (u, w) => { const a = u * 2 * PI; return T(o.C(a, rad(mel(p0, p1, w)), e + .0045 * sin(w * PI) ** .4 + (w > 0 && w < 1 ? .001 : -.005))); }, { f: 1, r: 1, z, os: OS.tet, uv: (u, w) => [u * 1.05, w * .05] }); }
function bord(m, o, { p, l, tombe, releve = 0, ourlets = 0 }) {   // bord rond, avec son dessous
  const N = m.k(20, 11), ep = .0032; m.surface(m.k(72, 30), N, (u, w) => { const a = u * 2 * PI, s = w < .5 ? w * 2 : 2 - w * 2, b = o.C(a, rad(p), .006), d = nrm([sin(a), 0, cos(a)]), c = abs(sin(a)), y = -tombe * s ** 1.4 + releve * c * c * s ** 2 - .006 * (1 - c) * s; const q = add(b, d, l * s * (1 + .04 * cos(2 * a))); q[1] += y + (w < .5 ? ep : -ep) * (1 - s ** 6) + (ourlets && w < .5 ? .0010 * sin(s * ourlets * 4 * PI) : 0); return T(q); },
    { f: 1, r: 1, z: Z.coiffe2, os: OS.tet, uv: (u, w) => [u * 1.2, w * .2], ao: (u, w) => w > .52 ? .55 : 1 - .3 * pal(.12, 0, w) });
}
function visiere(m, o, { p, larg, av, chute, bombe, z = Z.coiffe2 }) {
  const ep = .0054; m.surface(m.k(30, 14), m.k(32, 11), (u, w) => { const t = (u - .5) * 2, a = rad(t * larg), s = w < .5 ? w * 2 : 2 - w * 2, b = o.C(a, rad(p + 9 * t * t), .010), L = av * Math.pow(max(0, 1 - Math.pow(abs(t), 2.6)), .62), kl = L / av, q = [b[0] * (1 + .07 * s * kl), b[1] - (chute * s ** 1.5 + bombe * t * t * s) * kl, b[2] + L * s]; q[1] += (w < .5 ? ep : -ep) * sqrtp(1 - s ** 8) * mel(.25, 1, kl) - .001; return T(q); },
    { r: 0, z, os: OS.tet, uv: (u, w) => [u * .3, w * .2], co: (u, w) => { const s = w < .5 ? w * 2 : 2 - w * 2, d = (1 - s) * av; return d > .020 ? .02 : abs(d - .009) + .0022; }, ao: (u, w) => w > .52 ? .5 : 1 - .3 * pal(.1, 0, w) });
}
/** Ombre portée de la coiffe sur le front. */
export const OMBRE_COIFFE = { casquette: [.115, 1], gavroche: [.110, .8], bob: [.105, .9], chapeau: [.105, .9], bonnet: [.085, .4], pompon: [.085, .4], chapka: [.10, .6], bandeau: [0, 0] };

/** Autour de la coiffe : bande fluo ou lampe frontale. [début, fin, écartement] suivent la forme de chacune. */
const DOME = (ep, haut, plat = 0) => q => ep + haut * (1 - pal(.25, .95, q)) + (plat ? .034 * plat * exp2(q - .60, .24) : 0);
const TOUR = { casquette: [.66, .90, a => rad(mel(56, 82, pal(25, 112, a))), DOME(.017, .036)], bob: [.76, .97, () => rad(63), DOME(.014, .030, .6)], chapeau: [.76, .97, () => rad(62), DOME(.015, .062, .85)], bonnet: [.80, .96, () => rad(70), () => .056], gavroche: [.72, .88, () => rad(68), (q, a) => .056 + .036 * max(0, cos(a))], chapka: [.76, .90, () => rad(66), (q, a) => mel(.061, .079, pal(100, 62, tour(a)))] };
function decor(m, o, v) {
  const t = TOUR[v.coiffe]; if (!t) return; const [q0, q1, P, E] = t, lampe = v.decor === 'lampe', mi = (q0 + q1) / 2, L = (q1 - q0) * (lampe ? .30 : .5), pt = (a, q, e) => T(o.C(a, q * P(tour(a)), E(q, a) + e));
  const anneau = (l, e, z) => m.surface(m.k(60, 26), 5, (u, w) => pt(u * 2 * PI, mi + (w - .5) * 2 * l, w === 0 || w === 1 ? -.004 : e), { f: 1, r: 1, z, os: OS.tet, uv: (u, w) => [u * 1.05, w * .05], ao: (u, w) => w === 0 || w === 1 ? .6 : 1 });
  if (!lampe) { anneau(L, .0045, Z.fluo); anneau(L * .34, .0060, Z.bande); return; }
  anneau(L, .0045, Z.noir); const c = pt(0, mi, .012); pave(m, c, [.029, .019, .011], { z: Z.noir, os: OS.tet }, 5); m.boule(add(c, [0, .001, .010]), [.0165, .0150, .0065], { z: Z.metal, os: OS.tet }, 16, 8); m.boule(add(c, [0, .001, .0135]), [.0125, .0115, .0060], { z: Z.bande, os: OS.tet }, 14, 8);
}
export function coiffe(m, v, V) {
  const f = COIFFES[v.coiffe]; if (!f) return; const i0 = m.nb; const o = outils(m, v, V); f(m, V, o); if (v.decor) decor(m, o, v); // légère inclinaison naturelle vers l'arrière
  return i0;
}
