// Corps et vêtements : tout est modelé autour des mêmes sections du buste.
import { Z } from './zones.js';
import { PI, sin, cos, abs, min, max, hypot, rad, borne, mel, pal, add, nrm, vec, sca, courbe, bruit, hasard, coutures, OS } from './forme.js';
import { HT } from './tete.js';

const S0 = { h: [[.56, .128, .098, 0], [.62, .150, .108, 0], [.70, .150, .108, .002], [.80, .149, .108, .004], [.92, .160, .108, .003], [1.02, .167, .104, -.001], [1.075, .162, .093, -.005], [1.115, .137, .082, -.007], [1.145, .092, .070, -.006], [1.175, .064, .060, -.004]],
  f: [[.56, .132, .100, -.002], [.62, .154, .112, -.002], [.70, .143, .104, 0], [.80, .128, .096, .002], [.92, .143, .110, .010], [1.02, .152, .101, .004], [1.075, .149, .088, -.004], [1.115, .127, .077, -.007], [1.145, .086, .066, -.006], [1.175, .058, .055, -.004]] };
const sg = (v, e) => Math.sign(v) * abs(v) ** e, sqrtp = x => Math.sqrt(max(0, x));
/** Repères des articulations (côté x > 0). */
export const ART = { hanche: [.084, .635, 0], genou: [.094, .355, .004], cheville: [.101, .085, -.004], epaule: [.166, 1.080, -.002], coude: [.208, .862, -.010], poignet: [.226, .664, .012] };

export function buste(v) {
  const c = courbe(S0[v.sexe === 'f' ? 'f' : 'h']), vt = v.ventre || 0;
  /** point du buste à l'angle a (0 devant), hauteur y, décalé de e */
  return (a, y, e = 0) => { const [w, d, z] = c(y), n = 2 / 2.35, g = vt * Math.exp(-(((y - .76) / .13) ** 2)), s = sin(a), k = cos(a); return [sg(s, n) * (w + e + g * .018), y, z + sg(k, n) * (d + e + (k > 0 ? g * .045 : g * .008))]; };
}
/** le bas des vestes suit un peu les cuisses, pour ne pas être traversé en marchant */
const pan = p => p[1] < .70 ? [OS.tor, p[0] > 0 ? OS.jd : OS.jg, .62 * pal(.70, .57, p[1]) * min(1, abs(p[0]) / .055)] : [OS.tor, OS.tor, 0], sommeil = pan, tissu = (u, w, p) => [Math.atan2(p[0], p[2]) * .15, p[1]];

export function habiller(m, v) {
  const s2 = a => sin(a) ** 4;
  const H = v.haut, B = buste(v), ep = { tshirt: .006, pull: .010, chemise: .009, polaire: .019, veste: .019, parka: .025, doudoune: .021, cire: .022 }[H] ?? .010, bas = { tshirt: .635, pull: .630, chemise: .610, polaire: .622, veste: .605, parka: .535, doudoune: .620, cire: .580 }[H] ?? .62;
  const ouvert = !!v.ouvert && !['tshirt', 'pull'].includes(H), salop = v.salopette && ['tshirt', 'pull', 'chemise'].includes(H), nu = m.k(52, 22), os = pan;
  cou(m);
  /* coque : tour de buste, fermé ou ouvert devant selon a0(y) */
  const coque = (y0, y1, e, z, o = {}) => m.surface(o.nu || nu, o.nv || m.k(24, 11), (u, w) => {
    const y = mel(y0, y1, w), A = o.a0 ? o.a0(y) : 0; let a = mel(A, 2 * PI - A, u), E = e; const b = o.a0 ? min(u, 1 - u) : 1;
    if (A > .001 && b < .001) E -= .012; const h = y - y0, ev = (o.evase || 0) * pal(.20, 0, h); let k = 0;
    if (o.bouffe) k = o.bouffe * (abs(sin((y - y0) * PI / .052)) ** .55 - .5); else if (o.plis !== 0) k = (o.plis || .0032) * pal(0, .05, h) * (bruit(a * 1.6 + 3, y * 13, 4) * .5 + sin(y * 62 + 2.4 * sin(a * 2 + 1)) * .5 * pal(.98, .8, y) * pal(0, .06, h));
    if (w === 0) { E -= .012; } else if (w === 1) E -= .010; return B(a, y + (w === 0 ? .008 : 0), E + ev + k); },
    { f: o.a0 ? 0 : 1, r: 0, z, os: sommeil, uv: tissu, co: o.co && ((u, w) => { const y = mel(y0, y1, w), A = o.a0 ? o.a0(y) : 0, a = mel(A, 2 * PI - A, u); return coutures(...o.co(a > PI ? a - 2 * PI : a, y)); }), ao: (u, w) => { const y = mel(y0, y1, w), a = u * 2 * PI; let k = 1 - .30 * pal(1.10, 1.16, y) - .22 * Math.exp(-(((abs(sin(a)) - 1) / .12) ** 2)) * pal(.70, .95, y) * pal(1.06, 1.0, y); if (o.col) { const d = min(a, 2 * PI - a), b = 1.150 - .034 * (1 + .95 * Math.exp(-(((d - .25) / .22) ** 2))) * mel(.95, .66, s2(a)) - .020 * pal(.25, .95, cos(a)); k *= 1 - .50 * pal(b - .016, b + .002, y); } if (o.bouffe) k *= .72 + .28 * abs(sin((y - y0) * PI / .052)) ** .5; return k; }, ...o.s });
  const E = { m, B, coque, v, ep, bas, H, ouvert, nu };
  // dessous, visible au col et par la veste ouverte
  if (H !== 'tshirt' && H !== 'pull') { m.surface(m.k(28, 14), m.k(ouvert ? 18 : 8, 6), (u, w) => B((u - .5) * 2.4, mel(ouvert ? bas + .014 : .96, 1.150, w), .003), { r: 0, z: Z.dessous, os: OS.tor, uv: tissu, ao: (u, w) => (ouvert ? .62 + .38 * sin(u * PI) : .8) }); col(m, B, 'rond', Z.dessous, .004); }

  if (ouvert && v.henley && !v.gilet) { patte(E, -.055, .055, .985, 1.142, .0065, Z.dessous); for (let i = 0; i < 3; i++) bouton(m, B, 0, 1.012 + i * .045, .0078, .0050); }
  const V = ouvert ? (y => mel(.30, .50, pal(.85, 1.14, y))) : null, V2 = y => .24 * pal(1.10, 1.15, y);
  if (H === 'tshirt' || H === 'pull') { coque(bas, 1.158, ep, Z.haut, { co: H === 'tshirt' ? (a, y) => [y - bas - .016] : 0 }); col(m, B, 'rond', H === 'pull' ? Z.haut2 : Z.haut, H === 'pull' ? .012 : .009); if (H === 'pull') bandeBas(E, Z.haut2, .034); }
  else {
    coque(bas, 1.155, ep, Z.haut, { a0: ouvert ? V : V2, col: H === 'chemise' || H === 'cire', evase: EVASE[H] || .006, bouffe: H === 'doudoune' ? .013 : 0, nv: H === 'doudoune' ? m.k(52, 26) : H === 'parka' ? m.k(28, 12) : 0, co: H === 'doudoune' ? 0 : (a, y) => [y - (abs(a) < 1.6 ? 1.045 - .012 * a * a : 1.030), (abs(a) - 1.62) * .15, y - bas - .018, ...(H === 'parka' ? [y - .800] : [])] });
    if (H === 'polaire' && v.empiecement) m.surface(nu, m.k(10, 5), (u, w) => B(u * 2 * PI, mel(1.015, 1.158, w), ep + (w === 0 ? -.004 : .0035)), { f: 1, z: Z.haut2, os: OS.tor, uv: tissu });
    if (H === 'polaire' || H === 'doudoune') bandeBas(E, H === 'polaire' ? Z.haut : Z.haut2, .020);
    if (['parka', 'veste', 'cire', 'chemise'].includes(H)) ourlet(E, EVASE[H] || .006, ouvert ? V(bas) : 0, H === 'chemise' ? .0022 : .0045, H === 'chemise' ? .014 : .024);
    // fermeture
    if (!ouvert) {
      if (H === 'polaire' || H === 'doudoune' || H === 'veste') { trait(E, 0, bas + .012, 1.115, ep + .003, .0042, Z.haut2); trait(E, 0, bas + .014, 1.118, ep + .0052, .0019, Z.metal); pave(m, B(0, 1.095, ep + .010), [.0042, .012, .0032], { z: Z.metal, os: OS.tor }); }
      else { patte(E, -.03, H === 'parka' ? .30 : .22, bas + .013, 1.10, ep + .0045, Z.haut); const n = H === 'chemise' ? 6 : 5; if (!v.gilet) for (let i = 0; i < n; i++) if (H !== 'parka' || i % 2 === 0) bouton(m, B, H === 'parka' ? .22 : .09, mel(bas + .05, 1.075, i / (n - 1)), ep + .0060, H === 'chemise' ? .0052 : .0075); }
    } else { for (const s of [1, -1]) { trait(E, y => s * (V(y) + .012), bas + .004, 1.13, ep + .002, H === 'chemise' ? .004 : .0055, Z.haut2); if (H === 'cire' || H === 'chemise') for (let i = 0; i < 5; i++) bouton(m, B, s * (V(mel(bas + .05, 1.06, i / 4)) + .075), mel(bas + .05, 1.06, i / 4), ep + .003, H === 'chemise' ? .005 : .007); } }
    // poches
    if (H === 'parka' || H === 'cire') for (const s of [1, -1]) poche(E, s * .78, bas + .108, .108, .110, ep + .013, Z.haut, .017, 1);
    if (H === 'parka') { const yt = .800; if (!v.gilet) for (const s of [1, -1]) { const p = B(s * .46, yt, ep + .008); m.boudin([p, add(p, [s * .003, -.030, .003]), add(p, [s * .001, -.058, .002])], .0020, { z: Z.cuir, os }, 7, 5); m.boudin([add(p, [s * .001, -.056, .002]), add(p, [0, -.080, .001])], t => { const k = sin(borne(t, .08, .92) * PI) ** .4; return [.0050 * k, .0050 * k]; }, { z: Z.cuir, os }, 6, 7); m.boule(p, [.0050, .0050, .0030], { z: Z.metal, os }, 8, 5); poche(E, s * .74, .975, .040, .070, ep, Z.haut, .005, 0); } if (v.colFourrure) colFourrure(m, B, ep); }
    if (H === 'veste' && !v.gilet) for (const s of [1, -1]) { poche(E, s * .80, bas + .092, .100, .098, ep, Z.haut, .014, 1); poche(E, s * .68, .985, .076, .078, ep, Z.haut, .011, 1); }
    if (H === 'chemise' && !v.gilet) for (const s of ouvert ? [1, -1] : [1]) poche(E, s * (ouvert ? .86 : .62), .985, .056, .062, ep, Z.haut, .004, 1);
    if (H === 'polaire' || H === 'doudoune') for (const s of [1, -1]) fente(E, s, bas + .07, ep);
    if (v.colFourrure && H !== 'parka' && v.capu) colFourrure(m, B, ep);
    if (H === 'polaire' && v.logo !== 0) m.boule(B(.62, 1.01, ep + .001), [.0125, .0125, .0045], { z: Z.cuir, os: OS.tor });
    col(m, B, v.capu ? 'capuche' : H === 'polaire' || H === 'doudoune' ? 'montant' : H === 'parka' || (H === 'veste' && v.capuche !== 0) ? 'capuche' : 'revers', H === 'cire' || H === 'chemise' && 0 ? Z.haut2 : Z.haut, ep, ouvert, H);
  }
  const f0 = m.nb; manches(m, v, H, ep); fondre(m, B, ep, f0, m.nb);
  if (salop) salopette(E); else pantalonHaut(m, v, B);
  jambes(m, v); m.paire(() => pied(m, v));
  if (v.gilet && v.gilet !== 'aucun') gilet(E); if (v.ceinture || v.ceinturon) ceinture(E, v); if (v.sac) sac(E); if (v.cou) foulard(m, B, v); if (v.jumelles) jumelles(E); if (v.trompe) trompe(E); if (v.radio) radio(E);
}

/** Adoucit la lumière à la couture des manches : buste et bras se lisent comme un seul vêtement. */
function fondre(m, B, ep, i1, i2) {
  const { epaule: E, coude: C } = ART, S = add(E, [-.036, .034, 0]), d = add(C, S, -1), L2 = sca(d, d), mele = (i, n, k) => { const q = nrm([0, 1, 2].map(c => mel(m.N[i * 3 + c], n[c], k))); for (let c = 0; c < 3; c++) m.N[i * 3 + c] = q[c]; };
  for (let i = 0; i < i2; i++) {
    const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], s = x < 0 ? -1 : 1, zo = m.Z[i]; if (y < .96 || y > 1.17 || abs(x) < .09 || (zo !== Z.haut && zo !== Z.haut2)) continue;
    if (i < i1) { const p = [x * s - S[0], y - S[1], z - S[2]], t = borne(sca(p, d) / L2), q = add(p, d, -t), k = pal(.095, .058, hypot(...q)) * .55; if (k > 0) mele(i, nrm([(q[0] + .02) * s, q[1] + .03, q[2]]), k); }
    else { const a = Math.atan2(x, z), b = B(a, y, ep), k = pal(.045, 0, hypot(x, z) - hypot(b[0], b[2])) * .6 * pal(.96, 1.02, y); if (k > 0) { const n = nrm(vec(add(B(a + .03, y, ep), b, -1), add(B(a, y + .01, ep), b, -1))), g = n[0] * x + n[2] * z < 0 ? -1 : 1; mele(i, n.map(c => c * g), k); } }
  }
}

/** Bord de capuche en fourrure, posé sur les épaules. */
function colFourrure(m, B, ep) {
  const h = hasard(17), dens = m.q > .85 ? 1 : m.q > .5 ? .34 : .16, os = OS.tor, C = a => { const k = pal(1, -.6, cos(a)), b = B(a, 1.125 - .040 * pal(.45, 1, cos(a)), ep + .020 + .020 * k); return [b[0], b[1] + .016 * k, b[2]]; }, R = a => .017 + .012 * pal(.7, -.7, cos(a)), A = .34, P = (a, t) => { const c = C(a), n = nrm([c[0], 0, c[2]]), r = R(a); return [add(add(c, n, r * cos(t)), [0, 1, 0], r * sin(t)), nrm(add([0, sin(t), 0], n, cos(t)))]; };
  m.surface(m.k(44, 18), m.k(12, 7), (u, w) => P(mel(A, 2 * PI - A, u), w * 2 * PI)[0], { r: 1, z: Z.fourrure, os, uv: (u, w) => [w * .1, u * .9], ao: (u, w) => .72 + .28 * sin(w * 2 * PI + .6) });
  const L = []; for (let i = 0; i < 2000 * dens; i++) { const a = mel(A, 2 * PI - A, h()), t = mel(-1.4, 2.6, h()), [p, n] = P(a, t), l = .018 * (.7 + h() * .7); L.push([p, n, add(add(p, n, l * .75), [(h() - .5) * .014, -l * .45, (h() - .5) * .014]), .0024 / Math.sqrt(dens) ** .8, [t * .03, a * .15], .74 + .26 * sin(t + .6)]); } m.poils(L, { z: Z.fourrure, os });
}
function cou(m) { m.surface(m.k(20, 10), m.k(7, 4), (u, w) => { const a = u * 2 * PI, y = mel(1.115, HT[1] - .13, w), r = .054 + .016 * pal(1.17, 1.12, y); return [r * sin(a), y, -.004 + r * cos(a) * .98]; }, { f: 1, z: Z.peau, os: p => [OS.tor, OS.tet, pal(1.14, 1.23, p[1])], uv: () => [9, 9], ao: (u, w, p) => mel(.92, .16, pal(1.128, 1.182, p[1])) }); }
function trait(E, a, y0, y1, e, l, z) { const n = 10, P = Array.from({ length: n + 1 }, (_, i) => { const y = mel(y0, y1, i / n); return E.B(typeof a === 'function' ? a(y) : a, y, e); }); E.m.boudin(P, [l, l * .7].length && (() => [l, l * .62]), { z, os: pan, dehors: p => nrm([p[0], 0, p[2]]), uv: (u, w) => [u * .02, w * (y1 - y0)] }, 14, 6); }
/** pièce de tissu posée sur le buste, aux bords arrondis */
function piece(E, f, e, h, z, o = {}) { return E.m.surface(E.m.k(o.nu || 14, 7), E.m.k(o.nv || 12, 6), (u, w) => { const [a, y] = f(u, w), b = min(u, 1 - u) * 2, c = min(w, 1 - w) * 2, k = (1 - (1 - min(1, b / .20)) ** 2) * (1 - (1 - min(1, c / .20)) ** 2); return E.B(a, y, e - .003 + (h + .003) * sqrtp(k)); }, { z, os: pan, uv: tissu, co: o.t && ((u, w) => .0012 + min(min(u, 1 - u) * o.t[0], min(w, 1 - w) * o.t[1])), ao: (u, w) => .46 + .54 * min(1, min(u, 1 - u, w, 1 - w) * 11), ...o }); }
function patte(E, a0, a1, y0, y1, e, z) { E.m.surface(6, E.m.k(18, 8), (u, w) => { const y = mel(y0, y1, w); return E.B(mel(a0, a1, u), y, e - (u === 0 || u === 1 ? .008 : 0) + .0012 * sin(y * 50)); }, { z, os: pan, uv: tissu, ao: u => u === 0 || u === 1 ? .5 : 1 }); }
function bouton(m, B, a, y, e, r) { const c = B(a, y, e), i = m.nb; m.boule(c, [r, r, r * .55], { z: Z.bouton, os: pan }, 9, 5); }
function poche(E, a, y, l, h, e, z, ep, rabat) {
  const R = .150, d = l / R / 2; piece(E, (u, w) => [mel(a - d, a + d, u), mel(y - h / 2, y + h / 2, w)], e, ep, z, { t: [l, h] });
  if (rabat) { piece(E, (u, w) => [mel(a - d * 1.06, a + d * 1.06, u), mel(y + h * .14 - .004 * sin(u * PI), y + h * .56, w)], e + ep * .55, ep * .75, z, { nv: 9, t: [l * 1.06, h * .42] }); if (rabat === 1) bouton(E.m, E.B, a, y + h * .25, e + ep * 1.3, .0058); }
}
function fente(E, s, y, e) { E.m.boudin([0, .5, 1].map(t => E.B(s * mel(.86, .66, t), y + t * .085, e + .002)), .0032, { z: Z.haut2, os: pan, dehors: p => nrm([p[0], 0, p[2]]) }, 6, 5); }
const EVASE = { parka: .026, cire: .018, polaire: .004, doudoune: .002 };
/** Ourlet épais au bas des vestes. */
function ourlet(E, ev, A, h, l) { E.m.surface(E.nu, E.m.k(8, 5), (u, w) => { const y = mel(E.bas - .004, E.bas + l, w), b = min(u, 1 - u) === 0 && A ? .5 : 1; return E.B(mel(A, 2 * PI - A, u), y, E.ep + ev * pal(.20, 0, y - E.bas) + (h + .010) * sqrtp(1 - abs(w * 2 - 1) ** 5) * b - .010); }, { f: A ? 0 : 1, z: Z.haut, os: pan, uv: tissu, ao: (u, w) => .55 + .45 * sin(borne(w, .08, .92) * PI) ** .5 }); }
function bandeBas(E, z, h) { E.m.surface(E.nu, 5, (u, w) => E.B(u * 2 * PI, E.bas - .012 + h * w, E.ep + .0015 - (w === 0 || w === 1 ? .010 : 0) + .0010 * cos(u * 2 * PI * 40)), { f: 1, z, os: pan, uv: tissu, ao: (u, w) => w === 1 ? .6 : 1 }); }
/** pavé aux angles doux */
export function pave(m, c, t, o, n = 4.5) { const p = 2 / n; return m.surface(m.k(20, 12), m.k(12, 8), (u, w) => { const a = u * 2 * PI, b = (w - .5) * PI, k = sg(cos(b), p); return [c[0] + t[0] * k * sg(sin(a), p), c[1] + t[1] * sg(sin(b), p), c[2] + t[2] * k * sg(cos(a), p)]; }, { f: 1, uv: (u, w) => [u * .2, w * .1], ...o }); }

function col(m, B, g, z, ep, ouvert, H) {
  const os = OS.tor, U = m.k(40, 18);
  if (g === 'rond') return m.surface(U, 7, (u, w) => { const a = u * 2 * PI, t = w * 2 * PI, y = 1.150 - .012 * cos(a), b = B(a, y, ep - .002), n = nrm([b[0], 0, b[2]]); return add(add(b, n, .0062 * cos(t)), [0, 1, 0], .0085 * sin(t)); }, { f: 1, r: 1, z, os, uv: (u, w) => [u * .5, w * .03] });
  if (g === 'montant') {   // col droit, fendu devant
    const pr = courbe([[0, 1.128, .010], [.12, 1.138, .017], [.40, 1.168, .021], [.50, 1.190, .020], [.58, 1.186, .012], [.80, 1.155, .005], [1, 1.12, 0]]), A = ouvert ? .52 : .055;
    return m.surface(U, m.k(13, 8), (u, w) => { const a = mel(A, 2 * PI - A, u), [y, e] = pr(w), av = cos(a), b = B(a, min(1.150, y), 0), n = nrm([b[0], 0, b[2]]), h = max(0, y - 1.150), bd = min(u, 1 - u) === 0 ? .55 : 1; const q = add(b, n, .004 + e * bd + h * .10); q[1] = y - .016 * max(0, av) * pal(1.14, 1.18, y); return q; }, { z, os, uv: (u, w) => [u * .5, w * .1], ao: (u, w) => w > .58 ? .5 : 1 - .3 * pal(.2, 0, w) });
  }
  if (g === 'capuche') {   // capuche rabattue : bourrelet derrière, revers devant
    m.surface(U, m.k(16, 10), (u, w) => { const a = mel(.10, 2 * PI - .10, u), t = w * 2 * PI, ar = pal(-.1, -1, cos(a)), bd = sqrtp(min(1, min(u, 1 - u) / .05)), R = (.0165 + .016 * ar) * (.35 + .65 * bd), y = 1.140 - .050 * pal(.55, 1, cos(a)) + .010 * ar, b = B(a, min(y, 1.15), ep * .5 + .010 + .012 * ar), n = nrm([b[0], 0, b[2]]); return add(add(b, n, R * cos(t) * (1 + .5 * ar)), [0, 1, 0], R * 1.25 * sin(t) + .004 * bruit(a * 3, t) - .012 * ar * cos(t)); }, { r: 1, z, os, uv: (u, w) => [u * .6, w * .12], ao: (u, w) => .72 + .28 * sin(w * 2 * PI + .8) });
    if (H === 'parka' || H === 'veste') m.paire(() => m.boudin([[.10, 1.118], [.13, 1.085], [.12, 1.052]].map(([a, y]) => B(a * 1.4, y, ep + .008)), .0021, { z: Z.haut2, os }, 5, 5)); return;
  }
  // col à revers (chemise, veste huilée) : monte le long du cou puis se rabat, avec deux pointes devant
  const L = H === 'cire' ? .050 : .040, A = ouvert ? .46 : .09, zc = H === 'cire' ? Z.haut2 : z, pr = courbe([[0, .004, 1.128, 0], [.22, .008, 1.166, 0], [.34, .013, 1.176, 0], [.46, .021, 1.171, .05], [.93, .024, 1.168, 1], [1, .018, 1.166, 1]]);
  m.surface(U, m.k(14, 9), (u, w) => { const a = mel(A, 2 * PI - A, u), dv = pal(.25, .95, cos(a)), cote = abs(sin(a)), [r, y, s] = pr(w), l = L * (1 + .95 * Math.exp(-(((min(a, 2 * PI - a) - A - .16) / .22) ** 2))), R = r + ep * .6 * s + l * s * mel(.34, .62, cote * cote) + .010 * dv * s, x = sin(a), z = cos(a); const q = [(.062 + R) * x + Math.sign(x) * .006 * dv * s, y - l * s * mel(.95, .66, cote * cote) - .020 * dv + .004 * pal(0, -1, z) + .0012 * sin(a * 7) * s, -.004 + (.060 + R) * z], b = B(a, min(q[1], 1.150), ep + .0055 + .007 * s), k = s > 0 ? max(1, hypot(b[0], b[2]) / hypot(q[0], q[2])) : 1; return [q[0] * k, q[1], q[2] * k]; }, { r: 1, z: zc, os, uv: (u, w) => [u * .6, w * .07], ao: (u, w) => w < .28 ? .55 : 1 - .25 * pal(.95, 1, w) });
}

/* ---------------------------------------------------------------- bras et mains */
function manches(m, v, H, ep) {
  const { epaule: A, coude: C, poignet: P } = ART, court = H === 'tshirt' && !v.manchesLongues, g = { tshirt: 1, pull: 1.06, chemise: 1.05, polaire: 1.20, veste: 1.21, parka: 1.27, doudoune: 1.28, cire: 1.22 }[H] || 1.05, k = v.sexe === 'f' ? .90 : 1;
  const R0 = courbe([[0, .0605], [.14, .0605], [.35, .0545], [.52, .0505], [.75, .0480], [.93, .0425], [1, .0415]]), R = t => R0(t) * (t < .15 ? sqrtp(1 - ((.15 - t) / .15) ** 2) : 1), S = add(A, [-.036, .034, 0]), L = t => t < .53 ? add(S, add(C, S, -1), t / .53) : add(C, add(P, C, -1), (t - .53) / .47), axe = t => { const e = .10, a = L(max(0, t - e)), b = L(min(1, t + e)); return t < .1 || t > .9 ? L(t) : [0, 1, 2].map(i => (a[i] + b[i]) / 2 * .4 + L(t)[i] * .6); };
  const os = p => { const y = p[1]; return y > 1.0 ? [OS.tor, OS.bd, pal(.095, .150, p[0]) * .25 + .75] : [OS.bd, OS.bd2, pal(C[1] + .068, C[1] - .068, y)]; };
  const tube = (t0, t1, f, z, nv, o = {}) => m.surface(m.k(22, 11), nv, (u, w) => { const t = mel(t0, t1, t0 ? w : w < .3 ? .15 * (1 - cos(w / .3 * PI / 2)) / 1 : mel(.15, 1, (w - .3) / .7)), c = axe(t), d = nrm(add(axe(min(1, t + .03)), axe(max(0, t - .03)), -1)), a = u * 2 * PI, X = nrm(vec([0, 0, 1], d)), Y = vec(d, X), r = f(t, a, w); return add(add(c, X, cos(a) * r), Y, sin(a) * r); }, { f: 1, z, os, uv: (u, w) => [u * .30, -mel(t0, t1, w) * .42], co: o.co && ((u, w) => o.co(u, w)), ao: (u, w, p) => (1 - .42 * pal(.03, -.05, p[0] - axe(mel(t0, t1, w))[0]) * pal(1.06, .98, p[1]) * pal(.62, .8, p[1])) * (o.ao ? o.ao(w) : 1), ...o.s });
  m.paire(() => {
    if (court) tube(.40, 1, t => R(t) * .74 * k * (1 - .24 * pal(.84, 1, t)), Z.peau, m.k(14, 8), { s: { uv: () => [9, 9] } });
    const fin = court ? .42 : .955, pl = (t, a) => H === 'doudoune' ? .0085 * (abs(sin(t * PI * 8.2)) ** .55 - .5) : (.0019 * sin(t * 58 + 1.6 * sin(a)) * Math.exp(-(((t - .53) / .13) ** 2)) * (1.2 + cos(a)) + .0014 * sin(t * 90 + a) * pal(.78, .92, t) + .0016 * bruit(a * 1.2, t * 9, 6)) * (g > 1.1 ? .85 : .7);
    tube(0, fin, (t, a, w) => (w === 0 ? .0005 : R(t) * g * k + pl(t, a) * pal(.1, .25, t)) - (w === 1 && court ? .010 : 0), Z.haut, m.k(H === 'doudoune' ? 40 : 26, H === 'doudoune' ? 24 : 12));
    if (court) tube(.385, .425, (t, a, w) => R(t) * g * k + .0015 - (w === 0 ? .008 : w === 1 ? R(t) * .45 : 0), Z.haut, 4, { ao: w => w === 1 ? .35 : 1 });
    else { const zc = H === 'pull' || H === 'polaire' && v.empiecement ? Z.haut2 : Z.haut, l = H === 'parka' || H === 'cire' ? .10 : .07; tube(1 - l, 1.0, (t, a, w) => R(t) * (g * .98 + .06) * k + (H === 'pull' ? .0008 * cos(a * 20) : .001) - (w === 0 ? .006 : w > .9 ? R(t) * .62 : 0), zc, m.k(6, 5), { ao: w => w > .9 ? .35 : w === 0 ? .6 : 1 }); if (H === 'chemise' || H === 'cire') { const q = add(L(.968), nrm([.75, 0, .66]), R(.968) * (g * .98 + .06) * k + .0022); m.boule(q, .0048, { z: Z.bouton, os: OS.bd2 }, 7, 4); } }
    if (m.q > .85 && H !== 'pull') for (const t of court ? [.396] : [.935, .985]) if (!(H === 'doudoune')) m.surface(m.k(26, 12), 4, (u, w) => { const c = axe(t), d = nrm(add(axe(min(1, t + .03)), axe(t - .03), -1)), a = u * 2 * PI, X = nrm(vec([0, 0, 1], d)), Y = vec(d, X), b = w * 2 * PI, r0 = R(t) * (court ? g : g * .98 + .06) * k + (court ? .0015 : .0011) + .0009 * cos(b); return add(add(add(c, X, cos(a) * r0), Y, sin(a) * r0), d, .0010 * sin(b)); }, { f: 1, r: 1, z: Z.haut, os, uv: () => [0, 0], ao: .42 });
    main(m, P, k, v.gants, court ? .77 : .66);
  });
  if (v.brassard) { const i0 = m.nb, f = l => (t, a, w) => R(t) * g * k + (w === 0 || w === 1 ? -.003 : l) + .0010 * sin(a * 2 + t * 40); tube(.225, .345, f(.0062), Z.fluo, 5); tube(.268, .302, f(.0076), Z.bande, 4); for (let i = i0; i < m.nb; i++) { m.P[i * 3] *= -1; m.N[i * 3] *= -1; for (const j of [0, 1]) m.S[i * 2 + j] = { [OS.bd]: OS.bg, [OS.bd2]: OS.bg2 }[m.S[i * 2 + j]] ?? m.S[i * 2 + j]; } m.retourner(i0); }
  // écusson cousu sur une manche, montre à l'autre poignet
  if (v.ecusson && !court) { const c = axe(.30), n = nrm([.93, .10, .36]), r = R(.30) * g * k; medaille(m, add(c, n, r + .0005), n, .022, Z.cuir, Z.metal, OS.bd); }
  if (v.montre && !v.gants) { const q = add(P, [.0005, -.008, .002]), i0 = m.nb, rr = .0285 * (k * .95 + .05); m.surface(m.k(20, 10), 5, (u, w) => { const a = u * 2 * PI, e = [0, .0028, .0034, .0034, .0028, 0][Math.round(w * 5)]; return add(q, [(rr + e) * cos(a), (w - .5) * .017, (rr * .98 + e) * sin(a)]); }, { f: 1, r: 1, z: Z.noir, os: OS.bd2 }); medaille(m, add(q, [rr + .0015, 0, 0]), [1, 0, 0], .0125, Z.ecran, Z.metal, OS.bd2); for (let i = i0; i < m.nb; i++) { m.P[i * 3] *= -1; m.N[i * 3] *= -1; m.S[i * 2] = OS.bg2; m.S[i * 2 + 1] = OS.bg2; } m.retourner(i0); }
}
/** Rond légèrement bombé, cerclé, posé sur une surface de normale n. */
export function medaille(m, c, n, r, z, z2, os) {
  const X = nrm(vec(abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), Y = vec(n, X), p = (a, q, h) => add(add(add(c, X, cos(a) * q), Y, sin(a) * q), n, h);
  m.surface(m.k(20, 10), 4, (u, w) => p(u * 2 * PI, r * w, .0026 + .0016 * (1 - w * w)), { f: 1, r: 1, z, os, uv: (u, w) => [w * r * cos(u * 6.283), w * r * sin(u * 6.283)] });
  m.surface(m.k(20, 10), 5, (u, w) => { const t = w * 2 * PI; return p(u * 2 * PI, r + .0020 * cos(t), .0018 + .0024 * sin(t)); }, { f: 1, r: 0, z: z2, os });
  if (r > .018) for (const [h, l, b] of [[.72, .26, .30], [.40, .38, -.06], [.04, .50, -.46]]) m.surface(2, 1, (u, w) => add(add(add(c, Y, r * (w ? b : h)), X, r * l * (u - .5) * 2 * w), n, .0050), { r: 1, z: z2, os });   // petit sapin
}
function main(m, P, k, gants, long) {   // la paume regarde la cuisse, le pouce est devant
  const z = gants ? Z.cuir : Z.peau, os = OS.md, uv = () => [9, 9], K = .95 * k + .05, W = add(P, [.001, -.004, .002]), g = gants ? 1.10 : 1, D = (p, r, n = 7, f = 0) => m.boudin(p, r, { z, os, uv, dehors: () => [1, 0, 0], ao: (u, w) => (1 - f * abs(cos(u * 2 * PI)) ** 3) * mel(.72, 1, pal(.05, .30, w)) }, n, 9);
  // poignet et paume : un seul volume, arrondi au bout, avec le renflement du pouce
  m.surface(m.k(22, 11), m.k(18, 9), (u, w) => { const a = u * 2 * PI, y = mel(.030, -.074, w), [l, e, dz] = PAUME(w), s = (w === 0 ? .02 : w > .80 ? max(.02, sqrtp(1 - ((w - .80) / .20) ** 2)) : 1) * mel(long, 1, pal(.10, .42, w)), c = cos(a), n = sin(a), th = Math.exp(-(((w - .52) / .20) ** 2)) * pal(.1, .9, n) * .0055; return add(W, [(sg(c, .9) * e * s - .004 * pal(.3, 1, w) - th * .5 * pal(.4, -.6, c)) * g * K, y * K, (sg(n, .85) * l * s + dz + th) * K]); }, { f: 1, z, os: p => [OS.bd2, OS.md, pal(P[1] + .016, P[1] - .012, p[1])], uv, ao: (u, w) => .62 + .38 * pal(0, .22, w) });
  // doigts : trois phalanges, des jointures à peine marquées, le bout plus fin
  const jointure = s => 1 + .055 * Math.exp(-(((s - .42) / .07) ** 2)) + .045 * Math.exp(-(((s - .70) / .06) ** 2)), nz = m.q > .85 ? 13 : 9;
  for (let i = 0; i < 4; i++) { const f = i - 1.5, l = [.055, .062, .058, .045][i], r = [.0106, .0110, .0106, .0094][i] * g, b = add(W, [-.003 * K, (-.055 + .0035 * abs(f)) * K, (.003 - f * .0150) * K]), c = [.009, .011, .014, .018][i], o = -f * .0032;
    D([b, add(b, [.0005, -l * .30 * K, o * .4]), add(b, [-c * .42, -l * .62 * K, o * .8]), add(b, [-c * 1.05, -l * .88 * K, o]), add(b, [-c * 1.75, -l * 1.10 * K, o * .9])], s => { const q = s < .82 ? 1 : sqrtp(1 - ((s - .82) / .185) ** 2), k = r * K * q * jointure(s) * (1.03 - .22 * s); return [k + .0003, k * .96 + .0003]; }, nz, .34);
    if (m.q > .85 && !gants) m.boule(add(b, [-c * 1.36 + r * .60 * K, -l * .975 * K, o]), [.0021 * K, .0064 * K, .0056 * K], { z: k < 1 ? Z.levre : Z.peau, os, uv: () => [9, 9], ao: 1 }, 9, 6); }
  // pouce : il part du bas de la paume, se plie une fois, ongle vers l'avant
  const t = add(W, [-.006 * K, -.016 * K, .013 * K]); D([t, add(t, [-.002, -.013 * K, .013 * K]), add(t, [-.006, -.030 * K, .0225 * K]), add(t, [-.0095, -.046 * K, .0255 * K]), add(t, [-.013, -.059 * K, .0235 * K])], s => { const q = s < .80 ? 1 : sqrtp(1 - ((s - .80) / .205) ** 2), r = (mel(.0148, .0108, pal(0, .85, s)) + .0010 * Math.exp(-(((s - .60) / .09) ** 2))) * g * K; return [r * q + .0003, r * q * .94 + .0003]; }, nz + 1);
  if (m.q > .85 && !gants) m.boule(add(t, [-.0068 * K, -.0505 * K, .0318 * K]), [.0056 * K, .0070 * K, .0036 * K], { z: k < 1 ? Z.levre : Z.peau, os, uv: () => [9, 9], ao: 1 }, 9, 6);
}
const PAUME = courbe([[0, .026, .025, 0], [.18, .0265, .0235, 0], [.42, .0305, .0200, .002], [.72, .0330, .0150, .001], [.90, .0325, .0125, .0], [1, .031, .011, 0]]);

/* ---------------------------------------------------------------- jambes et pieds */
const TOP = { basse: .098, brodequin: .122, botte: .330, basket: .090 };
function pantalonHaut(m, v, B) { m.surface(m.k(40, 18), m.k(9, 5), (u, w) => { const y = mel(.592, .725, w), k = w === 0 ? .15 : 1, b = B(u * 2 * PI, y, .003 - .034 * pal(.62, .575, y)); return [b[0] * k, y - (w === 0 ? .012 : 0), b[2] * k]; }, { f: 1, z: Z.pantalon, os: p => p[1] > .64 ? [OS.tor, OS.tor, 0] : [OS.tor, p[0] > 0 ? OS.jd : OS.jg, .5 * pal(.64, .56, p[1]) * min(1, abs(p[0]) / .05)], uv: tissu, ao: (u, w) => mel(.72, .95, w) }); }
export const osJambe = p => { const y = p[1]; return y > .50 ? [OS.tor, OS.jd, pal(.70, .60, y)] : y > .16 ? [OS.jd, OS.jd2, pal(ART.genou[1] + .05, ART.genou[1] - .05, y)] : [OS.jd2, OS.pd, pal(.115, .075, y)]; };
const vague = x => (.5 + .5 * sin(x)) ** 1.6 - .35;
function jambes(m, v) {
  const ch = v.chaussure || 'brodequin', slim = v.pantalon === 'slim' || v.sexe === 'f' && v.pantalon === 'jean' ? .88 : v.sexe === 'f' ? .94 : 1, dedans = ch === 'botte', revers = !dedans && v.revers && !v.guetres, guetres = !dedans && v.guetres, bout = dedans ? TOP.botte - .012 : revers ? .134 : .070;
  const R = courbe([[.066, .067, .075], [.13, .0650, .073], [.22, .0665, .075], [.355, .0695, .0775], [.48, .0755, .086], [.58, .0810, .099], [.66, .078, .100]]), cx = courbe([[.08, ART.cheville[0], -.002], [.355, ART.genou[0], .004], [.60, .079, .002], [.66, .076, 0]]);
  const J = (a, y, e, r = 1) => { const [x, z] = cx(y), [w, d] = R(y); return [x + (w * slim * r + e) * sg(sin(a), .92), y, z + (d * slim * r + e) * sg(cos(a), .92)]; };
  m.paire(() => {
    m.surface(m.k(26, 12), m.k(28, 13), (u, w) => { const a = u * 2 * PI, y = mel(bout, .66, w), t = pal(bout + .10, bout, y); let e = .0030 * vague(y * 78 + 1.8 * sin(a)) * Math.exp(-(((y - .35) / .060) ** 2)) * (1.15 - cos(a)) + .0062 * vague(y * 118 + 1.3 * sin(a + 1)) * t * (dedans ? 0 : 1); if (dedans) e += .012 * pal(.44, .36, y) * pal(.318, .345, y); if (w === 0 && !revers) e -= .012; if (w === 1) e -= .014; return J(a, y, e); }, { f: 1, z: Z.pantalon, os: osJambe, uv: (u, w) => [u * .42, mel(bout, .66, w)], co: (u, w) => { const y = mel(bout, .66, w), a = u * 2 * PI; return coutures((a - PI / 2) * .062, (a - PI * 1.5) * .062, y - bout - .014, ...(v.pantalon === 'cargo' ? [y - .425 + .010 * cos(a)] : [])); }, ao: (u, w, p) => (1 - .40 * pal(.050, .015, p[0]) * pal(.30, .55, p[1]) - .25 * pal(.60, .66, p[1])) * (w === 0 ? .5 : 1) });
    if (revers) m.surface(m.k(26, 12), 6, (u, w) => J(u * 2 * PI, .112 + .046 * w, w === 0 || w === 1 ? -.004 : .0065), { f: 1, z: Z.revers, os: osJambe, uv: (u, w) => [u * .42, w * .05], ao: (u, w) => w === 1 ? .6 : 1 });
    if (guetres) {   // guêtres : du soulier jusque sous le genou, lacées sur le côté
      m.surface(m.k(26, 12), m.k(16, 9), (u, w) => { const a = u * 2 * PI, y = mel(.058, .325, w); return J(a, y, (w === 0 || w === 1 ? -.004 : .0105) + .010 * pal(.115, .062, y) * (1 + .5 * cos(a)) + .0016 * vague(y * 95 + 1.4 * sin(a))); }, { f: 1, z: Z.guetre, os: osJambe, uv: (u, w) => [u * .42, w * .26], co: (u, w) => { const a = u * 2 * PI, y = mel(.058, .325, w); return coutures((a - rad(72)) * .066, y - .070); }, ao: (u, w) => w === 1 ? .6 : 1 });
      m.surface(m.k(26, 12), 4, (u, w) => J(u * 2 * PI, .292 + .017 * w, w === 0 || w === 1 ? .006 : .0145), { f: 1, z: Z.ceinture, os: osJambe, uv: (u, w) => [u * .42, w * .02] }); m.boule(J(rad(66), .300, .0155), [.0090, .0080, .0040], { z: Z.metal, os: OS.jd2 }, 8, 5);
      for (let i = 0; i < 5; i++) m.boule(J(rad(80), .095 + i * .042, .0125), .0042, { z: Z.metal, os: OS.jd2 }, 7, 4);
    }
    const plaque = (a0, a1, y0, y1, h, e0 = 0) => m.surface(m.k(10, 6), m.k(10, 6), (u, w) => { const b = min(u, 1 - u) * 2, c = min(w, 1 - w) * 2, k = (1 - (1 - min(1, b / .22)) ** 2) * (1 - (1 - min(1, c / .22)) ** 2); return J(mel(a0, a1, u), mel(y0, y1, w), e0 - .003 + (h + .003) * sqrtp(k)); }, { z: Z.pantalon, os: osJambe, uv: (u, w) => [u * .1, mel(y0, y1, w)], co: (u, w) => .0012 + min(min(u, 1 - u) * (a1 - a0) * .075, min(w, 1 - w) * (y1 - y0)), ao: (u, w) => .6 + .4 * min(1, min(u, 1 - u, w, 1 - w) * 9) });
    if (v.pantalon === 'cargo') { plaque(rad(46), rad(122), .408, .520, .017); plaque(rad(43), rad(125), .484, .540, .013, .012); const q = J(rad(85), .500, .027); m.boule(q, [.003, .0045, .0045], { z: Z.bouton, os: OS.jd }, 7, 4); }
    // couture de côté et poche
    m.boudin([[rad(50), .655], [rad(62), .625], [rad(84), .605]].map(([a, y]) => J(a, y, .001)), .0016, { z: Z.pantalon, os: osJambe, ao: .45 }, 6, 4);
  });
}
function pied(m, v) {
  const g = v.chaussure === 'brodequin' && !v.revers ? 'basse' : v.chaussure || 'basse', h = TOP[g], bot = g === 'botte', i0 = m.nb, K = v.sexe === 'f' ? 1.02 : 1.12, C = [ART.cheville[0] + .006, 0, -.004], ys = .024;
  const zf = courbe([[0, .138], [.026, .146], [.050, .143], [.070, .124], [.088, .084], [.105, .056], [.15, bot ? .058 : .054], [.33, .069]]), zb = courbe([[0, -.060], [.03, -.064], [.08, -.058], [.15, bot ? -.060 : -.058], [.33, -.066]]), hw = courbe([[0, .050], [.030, .054], [.060, .051], [.09, .049], [.15, bot ? .053 : .050], [.33, .067]]);
  const pt = (a, y, e) => { const f = zf(y) * K + e, b = zb(y) * K - e, zc = (f + b) / 2, l = (f - b) / 2, z = cos(a), t = pal(.11, .05, y), w = (hw(y) * K + e) * (1 - .16 * t * pal(.1, -1, z)) * (1 - .05 * t * pal(.55, 1, z)); return [C[0] + w * sg(sin(a), .88) + .004 * t * pal(0, 1, z), y, C[2] + zc + l * sg(z, .90)]; }, os = p => p[1] > .16 ? [OS.jd2, OS.jd2, 0] : [OS.jd2, OS.pd, pal(.125, .085, p[1])], N = m.k(30, 14);
  m.surface(N, m.k(bot ? 26 : 18, bot ? 12 : 9), (u, w) => { const a = u * 2 * PI, q = w < .8 || bot ? w ** (bot ? 1.5 : 1.15) : mel(.8 ** 1.15, 1, (w - .8) / .2), y = mel(ys - .004, h, q); return pt(a, y, w === 1 ? -.008 : bot ? .0012 * sin(y * 120) * pal(.12, .09, y) * pal(.05, .07, y) : .0014 * sin(y * 150 + a) * pal(.06, .085, y)); }, { f: 1, z: Z.chaussure, os, uv: (u, w) => [u * .3, w * h], ao: (u, w) => w === 1 ? .4 : .72 + .28 * pal(0, .15, w) });
  // semelle
  m.surface(m.k(72, 14), 8, (u, w) => { const a = u * 2 * PI, [y, e] = [[0, -.05], [0, -.004], [.003, .006], [.015, .0085], [.025, .0085], [.0315, .0070], [.0335, .002], [.0335, -.008], [.0335, -.02]][Math.round(w * 8)]; const cr = !bot && g !== 'basket' && w > .1 && w < .5 ? .0011 * (Math.round(u * 72) % 6 < 3 ? 1 : -1.6) : 0, q = pt(a, .026, e + cr); const c = pal(-.030, -.012, q[2]) * pal(.028, .008, q[2]); return [q[0], y + (y < .004 ? .007 * c : 0), q[2]]; }, { f: 1, z: Z.semelle, os: OS.pd, uv: (u, w) => [u * .3, w * .05], ao: (u, w) => w < .2 ? .5 : .85 });
  if (bot) { m.surface(N, 6, (u, w) => pt(u * 2 * PI, mel(h - .020, h + .004, w), [.000, .0035, .0045, .0045, .0035, -.002, -.012][Math.round(w * 6)]), { f: 1, z: Z.lacet, os: OS.jd2, uv: (u, w) => [u * .3, w * .02] }); m.surface(N, 5, (u, w) => pt(u * 2 * PI, mel(h - .062, h - .044, w), [.0005, .0030, .0036, .0036, .0030, .0005][Math.round(w * 5)]), { f: 1, z: Z.lacet, os: OS.jd2, uv: (u, w) => [u * .3, w * .02] }); { const c = pt(PI / 2, h - .053, .006); m.boudin([[0, .013, .012], [0, .013, -.012], [0, -.013, -.012], [0, -.013, .012], [0, .013, .012]].map(q => add(c, q)), .0019, { z: Z.metal, os: OS.jd2, dehors: () => [1, 0, 0] }, 24, 6); } m.surface(m.k(8, 5), 3, (u, w) => pt(mel(-.34, .34, u), mel(h - .046, h - .026, w), u === 0 || u === 1 || w === 0 || w === 1 ? -.001 : .0032), { z: Z.metal, os: OS.jd2 }); m.surface(m.k(14, 8), 5, (u, w) => pt(mel(-.9, .9, u), mel(.030, .056, w), w === 0 || w === 1 || u === 0 || u === 1 ? -.002 : .0022), { z: Z.chaussure, os: OS.pd, uv: (u, w) => [u * .1, w * .03] }); }
  else {
    m.surface(N, 5, (u, w) => pt(u * 2 * PI, mel(h - .016, h + .004, w), [-.004, .0045, .0065, .006, .002, -.012][Math.round(w * 5)]), { f: 1, z: Z.lacet, os, uv: (u, w) => [u * .3, w * .02] });
    const n = g === 'basse' || g === 'basket' ? 3 : 5; for (let i = 0; i < n; i++) { const y = mel(.066, h - .020, i / (n - 1)), l = .40 + .25 * (i / n), P = [-1, -.5, 0, .5, 1].map(t => pt(t * l, y + (i % 2 ? 1 : -1) * t * .0025, .0032 - .0025 * t * t)); m.boudin(P, .0040, { z: Z.lacet, os }, 7, 5); if (m.q > .85) for (const t of [P[0], P[4]]) m.boule(t, .0046, { z: Z.metal, os }, 7, 4); }
    m.paire2?.(); for (const s of [1, -1]) m.boudin([0, .5, 1].map(t => pt(s * mel(.42, .66, t), mel(.058, h - .012, t), .0012)), .0026, { z: Z.chaussure, os, ao: .6 }, 8, 5);
    const y = h - .022, c = pt(0, y, .007); for (const s of [1, -1]) m.boudin([c, add(c, [s * .012, .007, .003]), add(c, [s * .023, .001, .002]), add(c, [s * .013, -.005, .003]), c], .0023, { z: Z.lacet, os }, 9, 5);
    m.boudin(Array.from({ length: 9 }, (_, i) => pt(mel(-1.15, 1.15, i / 8), .036 + .026 * sin(i / 8 * PI) ** .8, .0006)), .0016, { z: Z.chaussure, os: OS.pd, ao: .5 }, 14, 5);
  }
  // pied tourné vers l'extérieur
  for (let i = i0; i < m.nb; i++) { const y = m.P[i * 3 + 1], q = .20 * pal(.20, .10, y), x = m.P[i * 3] - C[0], z = m.P[i * 3 + 2] - C[2], c = cos(q), s = sin(q); m.P[i * 3] = C[0] + c * x + s * z; m.P[i * 3 + 2] = C[2] - s * x + c * z; const a = m.N[i * 3], b = m.N[i * 3 + 2]; m.N[i * 3] = c * a + s * b; m.N[i * 3 + 2] = -s * a + c * b; }
}

/* ---------------------------------------------------------------- par-dessus */
function gilet(E) {
  const { m, B, coque, v } = E, g = v.gilet, e = E.ep + (E.H === 'doudoune' ? .012 : .011), y0 = max(E.bas - .012, .585), fluo = g === 'fluo', yv = fluo ? .925 : g === 'matelasse' ? 1.09 : 1.03, a0 = y => .66 * pal(yv, 1.15, y), y1 = 1.142, z = Z.gilet;
  coque(y0, y1, e, z, { a0, evase: .005, plis: fluo ? .0018 : .0026, bouffe: g === 'matelasse' ? .012 : 0, nv: g === 'matelasse' ? m.k(48, 24) : 0 });
  // emmanchures
  m.paire(() => { const A = [ART.epaule[0] - .012, 1.080, -.002], n = nrm([.95, .26, 0]), X = [0, 0, 1], Y = vec(n, X), R = (v.sexe === 'f' ? .058 : .064) * ({ parka: 1.14, doudoune: 1.18, veste: 1.10, polaire: 1.10, cire: 1.12 }[E.H] || 1.03); m.surface(m.k(26, 13), 8, (u, w) => { const a = u * 2 * PI, t = w * 2 * PI, r = R + .0055 * cos(t); return add(add(add(A, X, cos(a) * r), Y, sin(a) * (r - .012)), n, .013 * sin(t) - .010); }, { f: 1, r: 1, z, os: OS.tor, uv: (u, w) => [u * .4, w * .05] }); });
  const bd = (z, r) => { for (const s of [1, -1]) m.boudin(Array.from({ length: 15 }, (_, i) => { const y = mel(y0 + (fluo ? .003 : .012), fluo ? y1 : 1.112, i / 14); return B(s * (a0(y) + .028), y, e + .002); }), () => [r, r * .8], { z, os: pan, dehors: p => nrm([p[0], 0, p[2]]) }, 20, 6); };
  if (fluo) {
    bd(Z.bord, .0046); m.surface(E.nu, 4, (u, w) => B(u * 2 * PI, y0 - .003 + .012 * w, e + (w === 0 || w === 1 ? -.004 : .0022)), { f: 1, z: Z.bord, os: pan });
    trait(E, 0, y0 + .010, yv, e + .004, .0022, Z.metal);
    const h = .034, yb = .800; m.surface(E.nu, 4, (u, w) => B(mel(.045, 2 * PI - .045, u), yb + h * w, e + (w === 0 || w === 1 ? -.002 : .0034)), { z: Z.bande, os: OS.tor, uv: (u, w) => [u * .95, w * h] });
    for (const c of [0, PI]) for (const s of [1, -1]) m.surface(4, m.k(14, 7), (u, w) => { const y = mel(yb + h, 1.136, w), x = s * mel(.66, .88, u) * (c ? .9 : 1); return B(c + x * (c ? -1 : 1), y, e + (u === 0 || u === 1 ? -.002 : .0036)); }, { r: s < 0 !== !!c ? 1 : 0, z: Z.bande, os: OS.tor, uv: (u, w) => [u * .034, w * .3] });
    for (const s of [1, -1]) { poche(E, s * .72, y0 + .086, .108, .104, e, z, .015, 1); poche(E, s * .74, .975, .072, .084, e, z, .011, 2); }
  } else if (g === 'poches') {
    bd(z, .0045); trait(E, 0, y0 + .012, yv, e + .003, .0026, Z.metal); for (const s of [1, -1]) { poche(E, s * .76, y0 + .092, .108, .106, e, z, .017, 1); poche(E, s * .74, .972, .082, .080, e, z, .013, 1); }
  } else { col(m, B, 'montant', z, e); trait(E, 0, y0 + .012, yv, e + .004, .0026, Z.metal); for (const s of [1, -1]) fente(E, s, y0 + .05, e + .004); }
  E.dessus = e;
}
const dessus = E => E.dessus || E.ep;
function ceinture(E, v) { const { m, B } = E, e = dessus(E) + .008, y = max(.665, E.bas + .045); m.surface(E.nu, 5, (u, w) => B(u * 2 * PI, y + .030 * w, e + (w === 0 || w === 1 ? -.012 : 0)), { f: 1, z: Z.ceinture, os: OS.tor, uv: (u, w) => [u * .9, w * .03] }); pave(m, B(0, y + .015, e + .004), [.019, .017, .005], { z: Z.metal, os: OS.tor }, 6); pave(m, B(0, y + .015, e + .0062), [.012, .010, .005], { z: Z.ceinture, os: OS.tor }, 6);
  if (v.ceinturon) auCeinturon(m, B, y + .015, e, v.ceinturon); if (!v.ceinture) return;
  m.paire(() => { const c = B(.88, y + .006, e + .010), i = m.nb, q = nrm([c[0], 0, c[2]]), an = Math.atan2(q[0], q[2]), r = p => add(c, [cos(an) * p[0] + sin(an) * p[2], p[1], -sin(an) * p[0] + cos(an) * p[2]]); const tourne = j => { for (; j < m.nb; j++) { const p = r(m.P.slice(j * 3, j * 3 + 3)), n = m.N.slice(j * 3, j * 3 + 3); m.P.splice(j * 3, 3, ...p); m.N.splice(j * 3, 3, cos(an) * n[0] + sin(an) * n[2], n[1], -sin(an) * n[0] + cos(an) * n[2]); } }; pave(m, [0, 0, 0], [.042, .040, .021], { z: Z.cuir, os: OS.tor }, 5); pave(m, [0, .020, .004], [.0445, .023, .021], { z: Z.cuir, os: OS.tor }, 5); pave(m, [0, .004, .026], [.0075, .010, .003], { z: Z.metal, os: OS.tor }); tourne(i); }); }
/** Accroché au ceinturon : 1 couteau dans son étui, 2 cartouches, 3 gourde. */
function auCeinturon(m, B, y, e, n) {
  const os = OS.tor, deh = p => nrm([p[0], 0, p[2]]), pt = (a, dy, d) => { const b = B(a, max(.62, y + dy), e + d); return [b[0], y + dy, b[2]]; };
  if (n === 1) { const a = 1.18, etui = [.012, -.030, -.075, -.118].map(d => pt(a, d, .011)); m.boudin(etui, s => { const k = s > .86 ? sqrtp(1 - ((s - .86) / .145) ** 2) : 1; return [(.0165 - .003 * s) * k + .001, .0085 * k + .001]; }, { z: Z.cuir, os, dehors: deh, uv: (u, w) => [u * .05, w * .13] }, 12, 10); m.boudin([pt(a, .010, .012), pt(a, .018, .012)], () => [.0175, .0075], { z: Z.metal, os, dehors: deh }, 3, 10); m.boudin([.018, .040, .062, .080].map(d => pt(a, d, .012)), s => { const k = s > .8 ? sqrtp(1 - ((s - .8) / .205) ** 2) : 1; return [(.0098 + .0016 * sin(s * 9)) * k + .001, .0088 * k + .001]; }, { z: Z.bouton, os, dehors: deh }, 10, 10); m.boule(pt(a, -.012, .0205), .0036, { z: Z.metal, os }, 8, 5); }
  if (n === 2) m.paire(() => { for (let i = 0; i < 5; i++) { const a = .19 + i * .105; m.boudin([pt(a, -.028, .008), pt(a, .028, .008)], s => { const k = min(1, sqrtp((1 - s) * 9)); return [.0082 * k + .0006, .0082 * k + .0006]; }, { z: Z.elast, os }, 5, 9); m.boudin([pt(a, -.033, .008), pt(a, -.017, .008)], .0088, { z: Z.metal, os }, 3, 9); m.boudin([pt(a - .046, .004, .010), pt(a, .004, .0185), pt(a + .046, .004, .010)], () => [.0068, .0016], { z: Z.ceinture, os, dehors: deh }, 7, 6); } });
  if (n === 3) { const a = -1.22, c = pt(a, -.055, .020), n0 = deh(c), t = [n0[2], 0, -n0[0]]; m.surface(m.k(26, 12), m.k(14, 8), (u, w) => { const p = u * 2 * PI, q = w * PI, x = .040 * sg(sin(q), .8) * sin(p), z = .019 * sg(sin(q), .8) * cos(p); return add(add(add(c, t, x), n0, z), [0, .050 * cos(q), 0]); }, { f: 1, r: 1, z: Z.guetre, os, uv: (u, w) => [u * .2, w * .1] }); m.boudin([add(c, [0, .044, 0]), add(c, [0, .064, 0])], .0100, { z: Z.noir, os }, 4, 10); m.boudin([add(add(c, n0, .010), [0, .058, 0]), add(add(c, n0, .0225), [0, .020, 0]), add(add(c, n0, .0215), [0, -.030, 0])], () => [.0062, .0018], { z: Z.cuir, os, dehors: deh }, 8, 6); m.boule(add(add(c, n0, .0245), [0, .012, 0]), .0036, { z: Z.metal, os }, 8, 5); }
}
function sac(E) { const { m, B } = E, e = dessus(E), os = OS.tor, z = -.118 - e; pave(m, [0, .905, z - .055], [.118, .165, .062], { z: Z.sac, os, uv: (u, w) => [u * .5, w * .35] }, 3.6); pave(m, [0, 1.045, z - .058], [.122, .040, .070], { z: Z.sac, os, uv: (u, w) => [u * .5, w * .1] }, 3.4); pave(m, [0, .835, z - .118], [.082, .070, .026], { z: Z.sac, os }, 4); pave(m, [0, .885, z - .122], [.086, .022, .027], { z: Z.sac2, os }, 4); for (const s of [1, -1]) { pave(m, [s * .126, .845, z - .052], [.022, .070, .040], { z: Z.sac, os }, 4); m.boudin([[s * .058, 1.085, z - .020], [s * .058, 1.05, z - .130], [s * .058, .955, z - .124]], () => [.009, .003], { z: Z.sac2, os }, 9, 6); m.boudin([[s * .070, 1.075, z + .01], [s * .078, 1.137 + e, -.03], [s * .080, 1.128 + e, .03], ...[1.06, 1.0, .93, .86].map((y, i) => B(s * [.52, .56, .68, .95][i], y, e + .006)), [s * (.150 + e), .800, z * .2], [s * .105, .770, z + .01]], () => [.0165, .0052], { z: Z.sac2, os, dehors: p => nrm([p[0] * .5, p[1] > 1.08 ? 1 : 0, p[2] + .02]) }, 30, 8); }
  m.boudin([[-.028, 1.075, z - .03], [-.018, 1.112, z - .034], [.018, 1.112, z - .034], [.028, 1.075, z - .03]], .005, { z: Z.sac2, os }, 8, 6); }
function foulard(m, B, v) {
  const gr = !['parka', 'veste', 'cire'].includes(v.haut) ? 0 : v.haut === 'cire' || v.haut === 'veste' && v.capuche === 0 ?   .042 : .036, os = p => [OS.tor, OS.tet, pal(1.15, 1.24, p[1]) * .4], cote = (t, n) => .0030 * (abs(sin(t * n)) ** .7 - .6);
  // chaque tour est un boudin aplati, avec de grosses côtes de laine
  for (const [y0, r0, e0, pe, ph] of [[1.140, .094, .0255, .012, .3], [1.178, .082, .0245, -.013, 2.2]]) m.surface(m.k(54, 22), m.k(26, 10), (u, w) => { const a = u * 2 * PI, t = w * 2 * PI, av = cos(a), pli = .0035 * sin(a * 3 + ph + 2 * sin(t)), r = r0 + gr + .012 * av, e = e0 + pli + (m.q > .5 ? cote(t + a * .35, 5) : 0); return [(r + e * .88 * cos(t)) * sin(a), y0 + gr * .35 - .020 * pal(-.2, 1, av) + pe * sin(a) + e * 1.05 * sin(t), .002 + (r + e * .88 * cos(t)) * cos(a)]; }, { f: 1, r: 1, z: Z.cou, os, uv: (u, w) => [w * .15, u * .55], ao: (u, w) => (.70 + .30 * sin(w * 2 * PI + .5)) * (.80 + .20 * abs(sin((w * 2 * PI + u * 2.2) * 5)) ** .6) });
  const z0 = B(0, 1.05, 0)[2] + (gr ? .013 : .004); if (v.cou === 2) return; for (const [x0, x1, y1, e] of [[.018, .036, .93, .030], [-.012, -.018, .965, .022]]) { const P = [[x0, 1.150, .100 + gr], [x0 * 1.2, 1.110, .112 + gr], [mel(x0, x1, .6), 1.04, z0 + e], [x1, y1, B(0, y1, 0)[2] + e + (gr ? .017 : .004)]]; m.boudin(P, s => [(.030 + .004 * s) * (s > .98 ? .96 : 1), .0085 * (s > .985 ? .4 : 1)], { z: Z.cou, os: OS.tor, carre: 3, dehors: () => [0, 0, 1], uv: (u, w) => [u * .13, w * .22], ao: u => .78 + .22 * abs(sin(u * 2 * PI * 4)) }, 18, 20);
    const h = hasard(4); for (let i = 0; i < 7; i++) { const q = add(P[3], [(i - 3) * .0085, .002, 0]); m.boudin([q, add(q, [(h() - .5) * .004, -.012, .001]), add(q, [(h() - .5) * .008, -.026, 0])], .0026, { z: Z.cou, os: OS.tor }, 4, 5); } }
}
function jumelles(E) { const { m, B } = E, e = dessus(E), os = OS.tor, y = .905, c = B(0, y, e + .034), cyl = (p, L, z) => { const n = L.length - 1; m.surface(m.k(18, 10), n, (u, w) => { const [h, r] = L[Math.round(w * n)], a = u * 2 * PI; return add(p, [r * sin(a), h, r * cos(a)]); }, { f: 1, z, os, r: 1, uv: (u, w) => [u * .2, w * .1] }); };
  for (const s of [1, -1]) { const p = add(c, [s * .031, 0, 0]); cyl(p, [[.058, 0], [.058, .017], [.055, .0195], [.040, .0195], [.034, .017], [.018, .0235], [-.030, .0255], [-.054, .0285], [-.062, .0285], [-.062, .023], [-.055, 0]].reverse().map(x => x).reverse(), Z.noir); cyl(add(p, [0, .001, 0]), [[.0585, 0], [.0585, .012]], Z.verre); m.surface(m.k(18, 10), 3, (u, w) => { const a = u * 2 * PI, h = -.026 + .012 * w; return add(p, [(.0262 + .0012 * sin(w * PI)) * sin(a), h, (.0262 + .0012 * sin(w * PI)) * cos(a)]); }, { f: 1, z: Z.metal, os }); }
  pave(m, add(c, [0, .010, .002]), [.014, .026, .010], { z: Z.noir, os }); m.boule(add(c, [0, .040, .002]), [.0095, .012, .0095], { z: Z.metal, os });
  m.paire(() => m.boudin([add(c, [.048, .036, -.002]), B(.42, .99, e + .008), B(.62, 1.07, e + .008), [.092, 1.135 + e * .8, .020], [.080, 1.158 + e * .5, -.030], [.040, 1.158 + e * .5, -.080 - e]], () => [.0075, .0028], { z: Z.noir, os, dehors: p => nrm([p[0] * .7, p[1] > 1.1 ? 1 : 0, p[2]]) }, 18, 6)); }
function trompe(E) { const { m, B } = E, e = dessus(E), os = OS.tor, c = B(-.66, .76, e + .030), P = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI * 2.6 + .6, r = .052 + .004 * i / 16; return add(c, [r * cos(a) * .55, r * sin(a), r * cos(a) * .8 + .010 * i / 16]); }); const f = P[16]; P.push(add(f, [-.012, .030, .022]), add(f, [-.022, .058, .040])); m.boudin(P, s => { const r = s < .80 ? .0052 + .004 * s : .0084 + .030 * ((s - .80) / .2) ** 2.2; return [r, r]; }, { z: Z.metal, os }, 60, 9);
  m.boudin([B(-.62, .82, e + .012), B(-.50, .96, e + .008), B(-.05, 1.07, e + .008), [.085, 1.135 + e * .8, .022], [.115, 1.128 + e * .8, -.03], B(2.5, 1.02, e + .006), B(3.5, .90, e + .006), B(4.6, .84, e + .010)], () => [.0085, .003], { z: Z.cuir, os, dehors: p => nrm([p[0], p[1] > 1.11 ? .12 : 0, p[2]]) }, 34, 6); }
function radio(E) { const { m, B } = E, e = dessus(E), os = OS.tor, c = B(.60, 1.0, e + .016), t = add(c, [0, 0, 0]); pave(m, t, [.0205, .038, .0135], { z: Z.noir, os }, 5); m.boudin([add(t, [.012, .034, 0]), add(t, [.0125, .062, -.001]), add(t, [.013, .100, -.004])], s => [.0050 - .0012 * s, .0050 - .0012 * s], { z: Z.noir, os }, 6, 7); m.boule(add(t, [-.008, .041, 0]), [.0055, .0065, .0055], { z: Z.metal, os }, 8, 5); pave(m, add(t, [0, .014, .0125]), [.0135, .0095, .0022], { z: Z.ecran, os }); for (let i = 0; i < 6; i++) pave(m, add(t, [((i % 3) - 1) * .0095, -.008 - Math.floor(i / 3) * .010, .0128]), [.0032, .003, .002], { z: Z.metal, os }, 3); }
function salopette(E) { const { m, B, v } = E, e = E.ep + .007, os = OS.tor, z = Z.pantalon;
  m.surface(E.nu, m.k(12, 6), (u, w) => B(u * 2 * PI, mel(.598, .795, w), e + (w === 1 ? -.010 : 0) + .002 * bruit(u * 9, w * 5)), { f: 1, z, os: p => p[1] > .64 ? [OS.tor, OS.tor, 0] : [OS.tor, p[0] > 0 ? OS.jd : OS.jg, .5 * pal(.64, .56, p[1]) * min(1, abs(p[0]) / .05)], uv: tissu });
  m.surface(E.nu, 4, (u, w) => B(u * 2 * PI, .775 + .026 * w, e + (w === 0 || w === 1 ? -.004 : .003)), { f: 1, z, os, uv: tissu, ao: (u, w) => w === 0 ? .5 : 1 });
  const la = w => mel(.92, .66, pal(0, 1, w)); piece(E, (u, w) => [mel(-1, 1, u) * la(w), mel(.785, 1.02, w)], e, .0055, z, { nu: 22, nv: 14 }); piece(E, (u, w) => [mel(-.40, .40, u), mel(.870, .965, w)], e + .005, .0050, z); trait(E, 0, .872, .962, e + .010, .0012, z);
  for (const s of [1, -1]) { m.boudin([B(s * .55, .985, e + .011), B(s * .55, 1.05, e + .007), [s * .092, 1.128 + e, .045], [s * .092, 1.140 + e, -.01], B(PI - s * .5, 1.07, e + .004), B(PI - s * .35, .94, e + .004), B(PI - s * .22, .79, e + .004)], () => [.0165, .0038], { z, os, dehors: p => nrm([p[0] * .4, p[1] > 1.1 ? 1 : 0, p[2]]) }, 28, 8); pave(m, B(s * .55, .992, e + .017), [.0135, .012, .0035], { z: Z.metal, os }, 5); m.boule(B(s * .55, .968, e + .012), [.006, .006, .004], { z: Z.metal, os }, 9, 5); } }

/* ---------------------------------------------------------------- lunettes et casque antibruit */
export function lunettes(m, v, V) {
  const g = v.lunettes; if (!g || g === 'aucune') return; const o = V.oeil, os = OS.tet, sol = g === 'soleil', T = p => add(p, HT), rond = g === 'rondes', av = g === 'aviateur', x0 = o.x + .003, y0 = o.y - .002, W = rond ? .049 : .052, H = rond ? .047 : sol ? .038 : .037, n = rond ? 2 : av ? 2.2 : 3.4, z0 = max(V.face(.030, .004), o.z + o.r) + .010, ep = av ? .0028 : rond ? .0040 : .0050;
  const tour = a => { const s = sin(a), c = cos(a); let x = sg(c, 2 / n) * W, y = sg(s, 2 / n) * H; if (av && y < 0) y *= 1.15; if (av) x *= 1 - .10 * pal(0, -H, y) * 1; return [x0 + x, y0 + y, z0 - .55 * max(0, x) ** 1.6 * 1.4 - .06 * abs(y)]; };
  m.paire(() => {
    const N = m.k(34, 18); m.surface(N, m.k(8, 5), (u, w) => { const a = u * 2 * PI, t = w * 2 * PI, p = tour(a), q = nrm([p[0] - x0, p[1] - y0, 0]); return T([p[0] + q[0] * ep * cos(t), p[1] + q[1] * ep * cos(t), p[2] + ep * 1.1 * sin(t)]); }, { f: 1, r: 0, z: Z.monture, os });
    if (sol || av) m.surface(N, 4, (u, w) => { const p = tour(u * 2 * PI), k = w; return T([mel(x0, p[0], k), mel(y0, p[1], k), mel(z0 + .004, p[2], k * k)]); }, { f: 1, r: 1, z: Z.verre, os, uv: (u, w, p) => [0, (p[1] - HT[1]) * 14] });
    const e = tour(rad(12)), ox = sortieX(V); m.boudin([e, add(e, [.010, .002, -.012]), [ox + .006, o.y + .012, .06], [ox + .008, o.y + .012, .0], [ox + .004, o.y - .004, -.035]].map(T), () => [.0034, .0056], { z: Z.monture, os, dehors: () => [0, 1, 0] }, 14, 6);
  });
  const p = tour(rad(165)); m.boudin([[p[0], p[1] + .006, p[2]], [0, p[1] + .011, z0 + .003], [-p[0], p[1] + .006, p[2]]].map(T), ep * .85, { z: Z.monture, os }, 8, 6);
}
const sortieX = V => { let t = .3; for (let i = 0; i < 40; i++) { const e = V.crane(t, .01, .02); if (abs(e) < 1e-4) break; t -= e * .9; } return t; };
export function casque(m, v, V) {
  if (!v.casque) return; const os = OS.tet, T = p => add(p, HT), x = sortieX(V), c = v.coiffe && v.coiffe !== 'aucune', gros = /boucle|afro/.test(v.coupe) && !c, up = c ? .262 : gros ? .285 : .248, X = x + (gros ? .055 : .020);
  const P = Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI; return T([(X + .022) * cos(a), .012 + (up - .012) * sin(a) ** .9, -.022]); }); m.boudin(P, () => [.0125, .0048], { z: Z.mousse, os, dehors: p => nrm([p[0], p[1] - HT[1], 0]) }, 30, 9); m.boudin(P.slice(3, 12).map(p => add(p, [0, -.004, 0])), () => [.0165, .0075], { z: Z.mousse, os, dehors: p => nrm([p[0], p[1] - HT[1], 0]) }, 20, 9);
  m.paire(() => { const k = [X + .004, -.012, -.018], L = [[-.014, .044], [.004, .050], [.012, .049], [.012, .053], [.020, .055], [.036, .051], [.044, .040], [.046, .020], [.046, 0]], n = L.length - 1; for (const [a, b, z] of [[0, 3, Z.mousse], [3, 8, Z.casque]]) m.surface(m.k(28, 14), b - a, (u, w) => { const [h, r] = L[a + Math.round(w * (b - a))], t = u * 2 * PI; return T([k[0] + h, k[1] + r * 1.18 * sin(t), k[2] + r * .92 * cos(t)]); }, { f: 1, r: 1, z, os }); m.boudin([T([X + .024, .055, -.022]), T([X + .040, .035, -.022]), T([X + .046, .008, -.020])], () => [.007, .003], { z: Z.metal, os }, 6, 6); });
}
