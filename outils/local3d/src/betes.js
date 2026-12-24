// Les animaux sauvages du local : formes (decor/betes.bin), pelage, squelette et gestes. Chaque animal a sa démarche ; les pieds sont posés au sol, sans glisser.
import * as THREE from './vendor/three.module.min.js';
import { ambiant } from './ambiance.js';

const { sin, cos, abs, min, max, PI, hypot, atan2, acos, exp, random } = Math, borne = (v, a, b) => min(b, max(a, v)), pal = (a, b, v) => { v = borne((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const [RAC, POI, COU, TET, QU1, QU2, AG, AD, PG, PD, OG, OD, YEUX, QU3] = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 15, 20, 21], PARENT = [-1, 0, 1, 2, 0, 4, 1, 6, 1, 8, 0, 10, 0, 12, 3, 3, 7, 9, 11, 13, 3, 5];

/** Pelage : poils dessinés par le calcul, dans le sens du corps. fin : finesse des poils ; bas : hauteur où commencent les pattes */
function pelage(fin, bas, brille, clair = 1) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true }), U = m.userData = { fin: { value: fin }, bas: { value: bas }, brille: { value: brille }, eclat: { value: 0 }, clair: { value: clair } };
  m.onBeforeCompile = s => {
    ambiant.brancher(s, 0); Object.assign(s.uniforms, { uFin: U.fin, uBas: U.bas, uBrille: U.brille, eclat: U.eclat, uClair: U.clair });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ombre; varying float vOm; varying float vPl; varying vec3 vNm; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat om = floor(ombre * 255. + .5); vPl = mod(om, 2.); vOm = om / 254.; vP = position; vNm = (modelMatrix * vec4(objectNormal, 0.)).xyz;');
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
  }; m.customProgramCacheKey = () => 'bete'; return m;
}

export async function chargerBetes(lire) {
  const b = await lire('decor/betes.bin'), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), T = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), B = b.subarray(4 + n), R = {};
  for (const t of T) { const { nv, nf } = t; let o = t.o; const g = new THREE.BufferGeometry(), un = (nc, A) => { const a = new A(nv * nc); for (let c = 0; c < nc; c++) { let v = 0; for (let i = 0; i < nv; i++) { v = (v + B[o + i]) & 255; a[i * nc + c] = v; } o += nv; } return a; };
    const q = new Float32Array(nv * 3); for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0; i < nv; i++) { v = (v + B[o + i] + (B[o + nv + i] << 8)) & 65535; q[i * 3 + c] = t.mn[c] + v / 65535 * (t.mx[c] - t.mn[c]); } o += nv * 2; }
    g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(un(3, Int8Array), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(un(3, Uint8Array), 3, true)); g.setAttribute('ombre', new THREE.BufferAttribute(un(1, Uint8Array), 1, true));
    const os = un(2, Uint8Array), w = un(1, Uint8Array), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { si[i * 4] = os[i * 2]; si[i * 4 + 1] = os[i * 2 + 1]; sw[i * 4] = w[i]; sw[i * 4 + 1] = 255 - w[i]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    const ix = new Uint16Array(nf * 3); let v = 0; for (let i = 0; i < nf * 3; i++) { v = (v + B[o + i] + (B[o + nf * 3 + i] << 8)) & 65535; ix[i] = v; } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .3, 0), 1.3); R[t.n] = { n: t.n, os: t.os, g }; }
  return R;
}

/* ---------- ce qui change d'une espèce à l'autre ----------
   pas : longueur d'un pas complet (m) à l'allure « lent » ; bond : à partir de cette vitesse, l'animal bondit (0 : toujours) ; genou : -1 = genou vers l'avant (sabots) ; nez : bout du museau */
const P0 = { y: 1, p: 0, av: 0, ar: 0, cou: 0, tet: 0, qu: 0, rond: 0, main: 0, or: 0 };
export const ESPECES = {
  laie: { fin: 62, bas: .30, brille: .55, clair: 2.1, pas: .62, lent: .75, trot: 1.7, leve: .07, genou: -1, nez: [-.86, .31], queue: [.5, 7, .5], taille: 1.02, larg: [1.5, .62] },
  marcassin: { fin: 62, bas: .30, brille: .35, pas: .62, lent: .8, trot: 1.9, leve: .10, genou: -1, nez: [-.86, .31], queue: [.6, 11, .9], taille: .40, larg: [1.5, .66] },
  renard: { fin: 120, bas: .17, brille: .4, pas: .50, lent: .75, trot: 1.5, leve: .05, genou: 1, nez: [-.525, .44], queue: [-.05, 1.6, .22], taille: 1.05, larg: [1.0, .34] },
  blaireau: { fin: 110, bas: .10, brille: .35, pas: .34, lent: .5, trot: 1.1, leve: .03, genou: 1, nez: [-.55, .155], queue: [0, 3, .15], taille: 1.05, larg: [1.0, .42] },
  chevreuil: { fin: 110, bas: .36, brille: .3, pas: .78, lent: .85, trot: 1.9, bond: 2.6, leve: .11, genou: -1, nez: [-.60, .885], queue: [0, 5, .1], taille: 1.0, larg: [1.05, .40] },
  ecureuil: { fin: 260, bas: .02, brille: .4, pas: .20, lent: .3, trot: .5, bond: .15, leve: .02, genou: 1, nez: [-.158, .105], queue: [0, 2.2, .14], taille: 1.35, larg: [.34, .13] },
  lapin: { fin: 190, bas: .03, brille: .25, pas: .30, lent: .3, trot: .5, bond: .1, leve: .03, genou: 1, nez: [-.23, .17], queue: [0, 3, .1], taille: 1.0, larg: [.44, .20] },
};
const POSES = {
  laie: { couche: { y: .47, av: -.10, ar: -.06, cou: .16, tet: .02, qu: .1 }, dort: { y: .46, av: -.12, ar: -.06, cou: .52, tet: -.10, qu: .1, or: -.5 }, assis: { y: .56, p: -.42, ar: -.10 } },
  renard: { assis: { y: .50, p: -.80, av: .06, ar: -.10, cou: .10, tet: .62, qu: -.30 }, couche: { y: .40, av: -.12, ar: -.09, cou: -.02, tet: .02, qu: -.18 }, dort: { y: .39, av: .02, ar: -.09, cou: .62, tet: .10, qu: -.18, rond: 1, or: -.4 }, mulot: { y: 1.05, p: .22, cou: -.35, tet: .75, qu: .2, or: .5 }, jeu: { y: 1.0, p: .42, av: -.12, cou: -.42, tet: .05, qu: .5 } },
  blaireau: { assis: { y: .72, p: -.62, av: .02, ar: -.06, cou: .1, tet: .45 }, couche: { y: .58, av: -.05, ar: -.05, cou: .15 } },
  chevreuil: { couche: { y: .27, av: .16, ar: -.12, cou: -.06, tet: .05 }, dort: { y: .27, av: .16, ar: -.12, cou: .75, tet: .2, rond: .55, or: -.4 } },
  ecureuil: { assis: { y: .92, p: -.82, ar: .0, av: -.02, cou: .25, tet: .55, qu: .70, main: 1 }, debout: { y: 1.25, p: -1.12, cou: .35, tet: .75, qu: .85, main: .55 } },
  lapin: { assis: { y: .92, p: -.34, ar: 0, av: .02, cou: .05, tet: .22 }, debout: { y: 1.12, p: -1.02, cou: .30, tet: .65, main: .45, or: .4 }, couche: { y: .74, av: -.03, ar: -.02, cou: .10, or: -1.1 } },
}; POSES.marcassin = POSES.laie;

export class Bete {
  constructor(M, esp, taille = 1) {
    const E = this.E = ESPECES[esp], O = M.os, os = this.os = O.map(() => new THREE.Bone()); this.esp = esp; this.M = M; O.forEach((p, i) => { const k = PARENT[i], q = k < 0 ? [0, 0, 0] : O[k]; os[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (k >= 0) os[k].add(os[i]); });
    this.mat = pelage(E.fin, E.bas, E.brille, E.clair); const m = this.mesh = new THREE.SkinnedMesh(M.g, this.mat); m.add(os[0]); this.sq = new THREE.Skeleton(os); m.bind(this.sq); m.boundingSphere = M.g.boundingSphere; this.o = new THREE.Group(); this.o.add(m); this.k = E.taille * taille; this.o.scale.setScalar(this.k);
    this.P = { ...P0 }; this.pose = 'debout'; this.ph = random() * 40; this.pas = random(); this.v = 0; this.regard = this.regardV = 0; this.haut = this.hautV = 0; this.vif = 1; this.oreille = [0, 0]; this.peur = 0; this.grat = 0; this.secoue = 0; this.air = 0; this.tour = 0;
    const ph = { [AG]: .25, [AD]: .75, [PG]: 0, [PD]: .5 }; this.L = [AG, AD, PG, PD].map((k, i) => { const a = O[k], b = O[k + 1], f = O[16 + i], av = k < PG; return { k, i, av, l1: hypot(b[0] - a[0], b[1] - a[1]), l2: hypot(f[0] - b[0], f[1] - b[1]), a1: atan2(b[0] - a[0], -(b[1] - a[1])), a2: atan2(f[0] - b[0], -(f[1] - b[1])), fx: f[0], fy: f[1], ph: ph[k], pd: i % 2 ? .5 : 0, s: av ? E.genou : 1 }; });
    this.H = O[RAC][1]; this.sol = this._angle(.012 / this.k); this.boire = this.sol; this.bas = this._angle(this.H * .55);
  }
  /** Rotation du cou qui amène le museau à la hauteur h */
  _angle(h) { const O = this.M.os, C = O[COU], T = O[TET], N = this.E.nez, y = a => { const b = a * .30, tx = T[0] - C[0], ty = T[1] - C[1], nx = N[0] - T[0], ny = N[1] - T[1]; return C[1] + tx * sin(a) + ty * cos(a) + nx * sin(a + b) + ny * cos(a + b); }; let a = 0; while (a < 2.2 && y(a) > h) a += .02; return a; }
  /** 'debout', 'fouille', 'broute', 'renifle', ou une pose de l'espèce */
  prendre(n) { this.pose = n; }
  _but() {
    const P = { ...P0 }, n = this.pose, t = this.t; if (n === 'fouille') { const u = sin(t * 5.1) * .5 + sin(t * 3.3 + 1) * .5; P.cou = this.sol + .03 * u; P.tet = this.sol * .30 - .10 * max(0, u); P.p = .05; P.y = .98; P.or = .2; } else if (n === 'broute' || n === 'boit') { P.cou = this.sol; P.tet = this.sol * .30 + (n === 'boit' ? 0 : .05 * sin(t * 9)); P.p = this.esp === 'chevreuil' ? .10 : .03; P.av = this.esp === 'chevreuil' ? -.08 : 0; } else if (n === 'renifle') { P.cou = this.bas + .10 * sin(t * 2.2); P.tet = .12 + .05 * sin(t * 13); P.or = .3; } else Object.assign(P, (POSES[this.esp] || {})[n]); return P;
  }
  /** v : vitesse en m/s. Rend la hauteur prise par le bond. */
  animer(dt, t, v = 0) {
    this.t = t += this.ph; const E = this.E, O = this.M.os, os = this.os, P = this.P, L0 = this.L, en = v > .06 * this.k; this.v += (v / this.k - this.v) * min(1, dt * 9); const u = this.v, m = pal(.02, .30, u / (E.lent + .001)), q = this._but(), k = 1 - exp(-dt * (this.pose === 'mulot' ? 9 : 5.5));
    if (en) { for (const c of ['y', 'p', 'av', 'ar', 'rond', 'main']) q[c] = P0[c]; if (this.pose !== 'renifle' && this.pose !== 'fouille') { q.cou = 0; q.tet = 0; q.qu = 0; } else { q.cou = this.bas; q.tet = .1; } } for (const c in P) P[c] += (q[c] - P[c]) * k;
    // allure : longueur de pas selon la vitesse, d'où la cadence ; le pied au sol recule exactement à la vitesse du corps
    const bo = E.bond != null ? pal(E.bond * .8, E.bond * 1.2 + .01, u) * m : 0, tr = pal(E.lent * 1.1, E.trot, u) * (1 - bo), S = E.pas * (.55 + .55 * min(2.6, u / E.lent)) * (1 + bo * .5), duty = .66 - .16 * tr - .26 * bo; this.pas = (this.pas + u * dt / S) % 1; const f1 = this.pas, W = f1 * 2 * PI;
    const saut = bo * pal(0, 1, .5 - .5 * cos(W + 2.2)) * S * .13, bal = m * (1 - bo), resp = sin(t * (this.peur ? 6 : 1.9)) * .0045 * this.H * (1 - m) * 2, tr2 = this.secoue > 0 ? sin(t * 38) * min(1, this.secoue * 3) : 0; this.secoue = max(0, this.secoue - dt);
    const y = this.H * P.y + abs(sin(W + .6)) * .018 * this.H * bal * (1 + tr) + resp + saut, p = P.p + bo * .26 * sin(W + .5) + sin(W * 2) * .010 * bal, xr = O[RAC][0], cp = cos(p), sp = sin(p), rx = sin(W) * .025 * bal + tr2 * .16; os[RAC].position.set(xr, y, 0); os[RAC].rotation.set(rx, P.rond * .30 + sin(W) * .03 * bal, p); os[POI].rotation.set(-tr2 * .10, P.rond * .55 - sin(W) * .05 * bal + this.tour * .25, -bo * .22 * sin(W + .5) + sin(t * 1.9) * .008 * (1 - m)); const pp = p - bo * .22 * sin(W + .5);
    // tête
    const cou = P.cou - p * (P.p < -.2 ? .75 : .55) + sin(t * .8) * .02 + sin(W * 2 + 1) * .035 * bal - this.haut * .6, tet = P.tet - this.haut * .45 + sin(t * 1.1 + 2) * .015; this.regard += ((m > .5 ? 0 : this.regardV) - this.regard) * min(1, dt * (this.esp === 'laie' ? 3 : 6)); this.haut += (this.hautV - this.haut) * min(1, dt * 5); os[COU].rotation.set(tr2 * .2, this.regard * .55 + P.rond * .85, cou); os[TET].rotation.set(sin(t * .31) > .86 ? .16 * (1 - m) : 0, this.regard * .45 + P.rond * .55, tet);
    // pattes
    let bx = 0, by = 0; if (P.main > .02) { const C = O[COU], T = O[TET], N = E.nez, a = pp, b = pp + cou, c = b + tet, r = (x, y, g) => [x * cos(g) - y * sin(g), x * sin(g) + y * cos(g)], A0 = r(C[0] - xr, C[1] - O[RAC][1], a), A1 = r(T[0] - C[0], T[1] - C[1], b), A2 = r((N[0] - T[0]) * .85, N[1] - T[1] - .012, c); bx = xr + A0[0] + A1[0] + A2[0]; by = y + A0[1] + A1[1] + A2[1]; }
    for (const L of L0) { const b = O[L.k], g = L.av ? pp : p, cg = cos(g), sg = sin(g); let hx, hy; { const dx = b[0] - xr, dy = b[1] - O[RAC][1]; hx = xr + dx * cp - dy * sp; hy = y + dx * sp + dy * cp; }
      const ph = bo > .5 ? (L.av ? .42 + L.pd * .16 : L.pd * .06) : L.ph + (L.av && tr > .5 ? .25 : 0), c = (f1 + ph) % 1, A = S * duty * m; let ox, h = 0; if (c < duty) ox = -A / 2 + A * (c / duty); else { const w = (c - duty) / (1 - duty), e = w * w * (3 - 2 * w); ox = A / 2 - A * e; h = sin(w * PI) * E.leve * (1 + tr * .7 + bo) * m; }
      let fx = L.fx + (L.av ? P.av : P.ar) + ox, fy = L.fy + h + saut * .9 * (c < duty ? .35 : 1); if (L.av && P.main > .02) { const g2 = P.main, z = sin(t * 11) * .004 * (this.pose === 'assis' ? 1 : 0); fx += (bx - fx) * g2; fy += (by + z - fy) * g2; }
      if (!L.av && this.grat > 0 && L.i === 2) { const g2 = min(1, this.grat * 4); fx += (O[OG][0] * .4 - fx) * g2 * .55; fy += (y * .95 + sin(t * 34) * .03 - fy) * g2; }
      const ex = fx - hx, ey = fy - hy, d = borne(hypot(ex, ey), abs(L.l1 - L.l2) + .002, L.l1 + L.l2 - .0004), di = atan2(ex, -ey), a = acos(borne((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1)), j = acos(borne((L.l1 * L.l1 + L.l2 * L.l2 - d * d) / (2 * L.l1 * L.l2), -1, 1)), w1 = di + a * L.s, w2 = w1 - (PI - j) * L.s;
      const r1 = w1 - L.a1, r2 = w2 - L.a2; os[L.k].rotation.set(0, 0, r1 - g); os[L.k + 1].rotation.set(0, 0, r2 - r1); os[16 + L.i].rotation.set(0, 0, -r2 + (h > 0 ? h / E.leve * .7 : 0) * (E.genou < 0 ? 1 : .8) + (P.y < .62 && E.genou < 0 ? -1.1 * L.s * (1 - P.y) : 0)); }
    this.grat = max(0, this.grat - dt);
    // queue, oreilles, paupières
    const [q0, fq, aq] = E.queue, agi = this.pose === 'fouille' ? 1 : .35 + m * .5, w = sin(t * fq) * aq * agi, ec = this.esp === 'ecureuil' && sin(t * .7) > .55 ? sin(t * 17) * .12 : 0; os[QU1].rotation.set(0, w + P.rond * -.85, q0 + P.qu - p * .5 + ec + this.peur * (this.esp === 'laie' || this.esp === 'marcassin' ? 1.4 : .25) - bo * .1 * sin(W)); os[QU2].rotation.set(0, sin(t * fq - .8) * aq * agi + P.rond * -.80, P.qu * .25 + ec * .8 + (this.esp === 'renard' && !en ? .05 : 0)); os[QU3].rotation.set(0, sin(t * fq - 1.6) * aq * agi * 1.2 + P.rond * -.75, ec);
    for (let i = 0; i < 2; i++) { if (random() < dt * .35) this.oreille[i] = 1; this.oreille[i] = max(0, this.oreille[i] - dt * 3.2); const s = i ? -1 : 1, tic = sin(this.oreille[i] * 12) * this.oreille[i] * .35, r = P.or; os[OG + i].rotation.set(s * (tic + (r < 0 ? -r * .5 : 0)), s * (sin(t * .5 + i * 2.1) > .5 ? .45 : 0) * (1 - m), (r < 0 ? r * -.9 : -r * .25) + bo * .45); }
    if (this.pose === 'dort' && !en) this.oeil = max(0, (this.oeil ?? 1) - dt * 1.5); else { if ((this.cligne = (this.cligne ?? 2) - dt) < 0) this.cligne = 1.6 + random() * 4; this.oeil = this.cligne < .16 ? .1 : 1; } os[YEUX].scale.set(1, max(.08, this.oeil), 1); this.air = saut * this.k;
  }
  /** Position du museau, dans le monde */
  nez(v) { const N = this.E.nez, T = this.M.os[TET]; return this.os[TET].localToWorld(v.set(N[0] - T[0], N[1] - T[1], 0)); }
  coiffer(M) { const b = this.bois = new THREE.SkinnedMesh(M.g, this.mat); b.frustumCulled = false; b.bind(this.sq, this.mesh.bindMatrix); this.mesh.add(b); }
  liberer() { this.mat.dispose(); this.sq.dispose(); }
}

export const AILES = { chouette: { fin: 90, taille: 1.0, bat: 2.6, amp: .75, plane: .6, larg: [.34, .26] }, rougegorge: { fin: 170, taille: 1.45, bat: 11, amp: .95, plane: 0, larg: [.17, .11] } };
export class Oiseau {
  constructor(M, V, esp, taille = 1) {
    this.esp = esp; this.E = AILES[esp]; this.mat = pelage(this.E.fin, .001, .2); this.o = new THREE.Group(); this.k = this.E.taille * taille; this.o.scale.setScalar(this.k); this.C = [M, V].map(m => { const os = m.os.map(() => new THREE.Bone()); m.os.forEach((p, i) => { const k = PARENT[i], q = k < 0 ? [0, 0, 0] : m.os[k]; os[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (k >= 0) os[k].add(os[i]); }); const s = new THREE.SkinnedMesh(m.g, this.mat), sq = new THREE.Skeleton(os); s.add(os[0]); s.bind(sq); s.frustumCulled = false; this.o.add(s); return { s, os, sq, O: m.os }; });
    this.vol = false; this.ph = random() * 50; this.regard = 0; this.regardV = 0; this.pen = 0; this.penV = 0; this.pic = 0; this.gonfle = 0; this.monte = 0; this.fv = 0;
  }
  animer(dt, t) {
    t += this.ph; const [A, B] = this.C, ch = this.esp === 'chouette'; A.s.visible = !this.vol; B.s.visible = this.vol; const { os, O } = this.vol ? B : A; this.regard += (this.regardV - this.regard) * min(1, dt * (ch ? 5 : 16)); this.pen += (this.penV - this.pen) * min(1, dt * 6); if ((this.cl = (this.cl ?? 2) - dt) < 0) this.cl = 2 + random() * 4; os[YEUX].scale.y = this.dort ? .1 : this.cl < .2 ? .1 : 1;
    if (this.vol) { const E = this.E, pl = E.plane && this.monte < .2 ? pal(-.2, .5, sin(t * 1.3)) * E.plane : 0; this.fv += dt * E.bat * 2 * PI * (1 + this.monte * .4) * (1 - pl * .8); const a = sin(this.fv) * E.amp * (1 - pl) - .10, b = sin(this.fv - .9) * E.amp * .7 * (1 - pl) - .05; os[AG].rotation.x = -a; os[AG + 1].rotation.x = -b; os[AD].rotation.x = a; os[AD + 1].rotation.x = b; os[RAC].position.y = O[RAC][1] - sin(this.fv) * .018 * (1 - pl); os[RAC].rotation.z = -this.monte * .35; os[TET].rotation.set(0, 0, this.monte * .3); return; }
    this.pic = max(0, this.pic - dt * 2.6); const b = sin(this.pic * PI), q = sin(t * (ch ? 1.4 : 2.4)) * .012; os[RAC].rotation.set(0, 0, b * .85 + this.pen * .2); os[RAC].scale.setScalar(1 + q + this.gonfle * .09); os[TET].rotation.set(this.pen * (ch ? .5 : .2), this.regard, b * .3 - this.pen * .1); os[QU1].rotation.z = ch ? 0 : (sin(t * 3.1) > .93 ? .3 : 0);
  }
  liberer() { this.mat.dispose(); this.C.forEach(c => c.sq.dispose()); }
}
