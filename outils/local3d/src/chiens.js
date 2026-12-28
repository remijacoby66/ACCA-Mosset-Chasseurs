// Les chiens du local : cinq races inventées pour le décor. Une forme lisse par race (decor/chiens.bin), un squelette, et des poses calculées : debout, assis, couché, jeu.
import * as THREE from './vendor/three.module.min.js';
import { ambiant } from './ambiance.js';
import { pelage, vetir } from './fourrure.js';

const { sin, cos, abs, min, max, PI, hypot, atan2, acos } = Math, borne = (v, a, b) => min(b, max(a, v)), mel = (a, b, k) => a + (b - a) * k, pal = (a, b, v) => { v = borne((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const [RAC, POI, COU, TET, QU1, QU2, AG, AD, PG, PD, OG, OD] = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 15], PARENT = [-1, 0, 1, 2, 0, 4, 1, 6, 1, 8, 0, 10, 0, 12, 3, 3, 7, 9, 11, 13];
/** fige : sans squelette (gibier) */
export const MAT = fige => { const e = { value: 0 }, m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
  ambiant.brancher(s, 0); s.uniforms.eclat = e; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ombre; varying float vOm; varying vec3 vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOm = ombre; vNm = (modelMatrix * vec4(' + (fige ? 'normal' : 'objectNormal') + ', 0.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOm; varying vec3 vNm; uniform float eclat;').replace('#include <color_fragment>', `vec3 c = vColor * vColor; vec3 n = normalize(vNm); float l = dot(n, normalize(vec3(.38,.72,.72))), k = smoothstep(-.45,.95,l);
    vec3 lu = mix(vec3(.46,.40,.44), vec3(1.15,1.11,1.04), k) * mix(vec3(.92,.89,.87), vec3(1.03), n.y*.5+.5) * mix(vec3(.40,.34,.36), vec3(1.), vOm); vec3 v = normalize(cameraPosition - vMonde); float f = pow(1. - max(dot(n,v),0.), 3.); diffuseColor.rgb = (c * lu + (c*.7 + .04) * f * .35 * smoothstep(-.6,.5,n.y) + pow(max(dot(n, normalize(normalize(vec3(.38,.72,.72)) + v)), 0.), 30.) * .10 * vOm) * (1. + eclat * .14);`); };
  m.customProgramCacheKey = () => fige ? 'gibier' : 'chien'; return m; };

export async function chargerChiens(lire) {
  const b = await lire('decor/chiens.bin'), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), T = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), B = b.slice(4 + n);
  return T.map(t => { const { nv, nf } = t; let o = t.o; const bloc = (nc, oct, f) => { const a = f(nv * nc); for (let c = 0; c < nc; c++) { let v = 0; for (let i = 0; i < nv; i++) { v = oct === 2 ? (v + B[o + i] + (B[o + nv + i] << 8)) & 65535 : (v + B[o + i]) & 255; a[i * nc + c] = v; } o += nv * oct; } return a; }, g = new THREE.BufferGeometry();
    const q = bloc(3, 2, k => new Float32Array(k)); for (let i = 0; i < q.length; i++) q[i] = t.mn[i % 3] + q[i] / 65535 * (t.mx[i % 3] - t.mn[i % 3]); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(bloc(3, 1, k => new Int8Array(k)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(bloc(3, 1, k => new Uint8Array(k)), 3, true)); g.setAttribute('ombre', new THREE.BufferAttribute(bloc(1, 1, k => new Uint8Array(k)), 1, true));
    const os = bloc(2, 1, k => new Uint8Array(k)), w = bloc(1, 1, k => new Uint8Array(k)), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { si[i * 4] = os[i * 2]; si[i * 4 + 1] = os[i * 2 + 1]; sw[i * 4] = w[i]; sw[i * 4 + 1] = 255 - w[i]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    const ix = new Uint16Array(nf * 3); let v = 0; for (let i = 0; i < nf * 3; i++) { v = (v + B[o + i] + (B[o + nf * 3 + i] << 8)) & 65535; ix[i] = v; } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .35, 0), .9); return { n: t.n, r: t.r, os: t.os, g }; });
}

/* poses : hauteur et inclinaison du bassin, pose des pattes (avant, puis en long depuis leur aplomb), tête, queue */
const POSES = {
  debout: { y: 1, p: 0, av: 0, ar: 0, cou: 0, tet: 0, qu: .15 },
  assis: { y: .33, p: -.76, av: .07, ar: -.17, cou: -.10, tet: .34, qu: -.95 },
  couche: { y: .36, p: 0, av: -.24, ar: -.16, cou: .10, tet: 0, qu: -.75 },
  dort: { y: .34, p: 0, av: -.26, ar: -.16, cou: .95, tet: .15, qu: -.85 },
  jeu: { y: 1.02, p: .46, av: -.20, ar: .02, cou: -.34, tet: -.05, qu: .75 },
};
/** long : longueur du poil (m) ; brins : finesse ; boucle : poil en bataille ; mu : longueur du museau */
const ROBES = {
  epagneul: { long: .0135, brins: 190, fin: 120, bas: .25, brille: .35, mu: .255 }, bruno: { long: .0060, brins: 260, fin: 170, bas: .25, brille: .75, mu: .27 }, bleu: { long: .0060, brins: 260, fin: 170, bas: .29, brille: .45, mu: .28 },
  griffon: { long: .0250, brins: 120, fin: 80, bas: .2, brille: .25, boucle: 1, mu: .24 }, teckel: { long: .0055, brins: 280, fin: 190, bas: .13, brille: .85, mu: .25 },
};
export class Chien {
  constructor(M, taille = 1) {
    const R = ROBES[M.n]; this.M = M; this.r = M.n; const O = M.os, os = O.map(() => new THREE.Bone()); O.forEach((p, i) => { const k = PARENT[i], q = k < 0 ? [0, 0, 0] : O[k]; os[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (k >= 0) os[k].add(os[i]); }); this.os = os;
    const m = this.mesh = new THREE.SkinnedMesh(M.g, pelage(R.fin, R.bas, R.brille)); m.add(os[0]); m.bind(new THREE.Skeleton(os)); m.boundingSphere = M.g.boundingSphere; this.o = new THREE.Group(); this.o.add(m); this.o.scale.setScalar(taille); this.taille = taille; this.poils = vetir(m, { ...R, nez: [O[TET][0] - R.mu, O[TET][1] + .02] });
    this.P = { ...POSES.debout }; this.but = 'debout'; this.pas = 0; this.v = 0; this.ph = Math.random() * 9; this.h = O[RAC][1]; this.lp = [AG, AD, PG, PD].map(k => { const a = O[k], b = O[k + 1]; return { k, l1: hypot(b[0] - a[0], b[1] - a[1]), l2: b[1] - .030, a1: atan2(b[0] - a[0], -(b[1] - a[1])), x: b[0], av: k < PG }; }); this.regard = 0; this.regardV = 0; this.content = 0;
  }
  get position() { return this.o.position; }
  pose(n) { this.but = n; }
  /** v : vitesse en m/s */
  animer(dt, t, v) {
    const O = this.M.os, os = this.os, H = this.h, P = this.P, tt = t + this.ph, q = POSES[v > .08 ? 'debout' : this.but] || POSES.debout, k = 1 - Math.exp(-dt * 5.5); for (const c in P) P[c] += (q[c] - P[c]) * k; this.v += (v / this.taille - this.v) * min(1, dt * 7); const m = min(1, this.v / .5), C = this.content; this.pas += dt * (this.v * 8.5 / (H / .42));
    const resp = sin(tt * 2.1) * .004 * (1 - m), y = max(H * P.y, this.M.r * .86) + abs(sin(this.pas)) * .012 * m + resp, p = (P.p < 0 ? -min(-P.p, Math.asin(borne((this.lp[0].l1 + this.lp[0].l2 + .062 - y) / (O[RAC][0] - O[AG][0]), .05, .95))) : P.p) + sin(this.pas * 2) * .012 * m, xr = O[RAC][0]; os[RAC].position.set(xr, y, 0); os[RAC].rotation.set(sin(this.pas) * .03 * m, 0, p); os[POI].rotation.set(0, sin(this.pas) * .03 * m, sin(tt * 2.1) * .012 * (1 - m));
    // pattes : pied posé au sol, genou déduit
    this.lp.forEach((L, i) => { const b = O[L.k], c = cos(p), s = sin(p), dx = b[0] - xr, dy = b[1] - O[RAC][1], hx = xr + dx * c - dy * s, hy = y + dx * s + dy * c, f = this.pas + (i === 0 || i === 3 ? 0 : PI), av = sin(f), l = max(0, cos(f)); let fx = L.x + (L.av ? P.av : P.ar) * (H / .42) + (-av * .115) * m * (H / .42), fy = .030 + l * .060 * m * (H / .42);
      const ex = fx - hx, ey = fy - hy, d = borne(hypot(ex, ey), abs(L.l1 - L.l2) + .004, L.l1 + L.l2 - .0005), dir = atan2(ex, -ey), a = acos(borne((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1)), g = acos(borne((L.l1 * L.l1 + L.l2 * L.l2 - d * d) / (2 * L.l1 * L.l2), -1, 1)), sens = 1;   // coude et jarret vers l'arrière
      const w1 = dir + a * sens, w2 = w1 - (PI - g) * sens; os[L.k].rotation.set(0, 0, w1 - L.a1 - p); os[L.k + 1].rotation.set(0, 0, w2 - (w1 - L.a1)); os[16 + i].rotation.set(0, 0, -w2 + l * .5 * m); });
    this.regard += ((m > .4 ? 0 : this.regardV) - this.regard) * min(1, dt * 3.5); const dor = this.but === 'dort' && m < .1 ? 1 : 0, e = 1 - dor;
    os[COU].rotation.set(0, this.regard * .45 * e, P.cou - p * .6 + sin(tt * .9) * .03 * e + sin(this.pas * 2) * .04 * m + (this.tete || 0) * .5); os[TET].rotation.set((sin(tt * .37) > .8 ? .22 : 0) * e * (1 - m), this.regard * .6 * e, P.tet + (this.tete || 0) * .5 + sin(tt * 1.3) * .02);
    const f = C ? 15 : m > .3 ? 11 : 6, amp = (C ? .75 : m > .3 ? .42 : sin(tt * .45) > .1 ? .38 : .06) * e; os[QU1].rotation.set(0, sin(tt * f) * amp, P.qu * .7); os[QU2].rotation.set(0, sin(tt * f - .7) * amp * .8, P.qu * .4);
    const o = sin(this.pas * 2 + .8) * .16 * m + sin(tt * 1.7) * .02; os[OG].rotation.set(-.05 - abs(o) * .8, 0, o); os[OD].rotation.set(.05 + abs(o) * .8, 0, o);
  }
  liberer() { this.poils(); this.mesh.material.dispose(); this.mesh.skeleton.dispose(); }
}

/* ================= la vie de la meute ================= */
const au = l => l[Math.floor(Math.random() * l.length)], tourne = e => atan2(sin(e), cos(e));
/** Quelques chiens dans le local. lieu : {L, P, centre, table, sieges, poele, chemin(a, b), libre(x, z), chasseurs(), soir()} */
export class Meute {
  constructor(scene, modeles, lieu) { this.s = scene; this.M = modeles; this.l = lieu; this.L = []; this.t = 0; this.appel = 0; this.combien(3); }
  /** Une place où un chien peut s'arrêter : ni meuble, ni chasseur, ni autre chien */
  _place(x, z, d, gens = this.l.chasseurs()) {
    const l = this.l, [c, r] = [l.centre, Math.hypot(x - l.centre.x, z - l.centre.z)]; return x > -l.L / 2 + .7 && x < l.L / 2 - (z > -2.4 && z < 1.9 ? 1.45 : 1.1) && z > -l.P / 2 + 1.15 && z < l.P / 2 - .45 && r > 1.12 && c && !(x < -3.4 && (z < -.45 || z > 1.75)) && hypot(x - 2.75, z - 2.95) > .95 && l.libre(x, z)
      && !gens.some(h => hypot(h.x - x, h.z - z) < .62 || h.place && hypot(h.place[0] - x, h.place[1] - z) < .62) && !this.L.some(o => o !== d && hypot((o.but || o).x - x, (o.but || o).z - z) < .85);
  }
  _coin(d, pres, rayon = 9) { const g = this.l.chasseurs(); for (let i = 0; i < 60; i++) { const a = Math.random() * 2 * PI, r = pres ? .5 + Math.random() * rayon : 0, x = pres ? pres.x + cos(a) * r : (Math.random() - .5) * this.l.L, z = pres ? pres.z + sin(a) * r : (Math.random() - .5) * this.l.P; if (this._place(x, z, d, g)) return { x, z }; } return null; }
  combien(n) {
    n = min(n, this.M.length); while (this.L.length > n) { const d = this.L.pop(); if (d.jeu) this._finJeu(d); this.s.remove(d.c.o); d.c.liberer(); }
    while (this.L.length < n) { const m = this.M[this.L.length], c = new Chien(m, .92), d = { c, x: 0, z: 0, cap: Math.random() * 6 - 3, v: 0, chemin: [], but: null, etat: '', t: 1 + Math.random() * 5, coince: 0 }, p = this._coin(d); if (!p) { c.liberer(); break; } d.x = p.x; d.z = p.z; c.pose(d.pose = au(['assis', 'couche', 'debout'])); this.L.push(d); this.s.add(c.o); for (let i = 0; i < 20; i++) c.animer(.05, 0, 0); }
  }
  _va(d, p, etat, allure = .85) { d.but = p; d.chemin = [...this.l.chemin([d.x, d.z], [p.x, p.z]), [p.x, p.z]]; d.etat = etat; d.allure = allure; d.coince = 0; d.c.pose('debout'); d.t = 99; d.duree = 0; }
  _pose(d, p, t) { d.c.pose(d.pose = p); d.t = t; }
  _finJeu(d) { for (const o of [d, d.jeu]) if (o) { o.jeu = null; o.vers = null; o.etat = ''; o.t = .5 + Math.random() * 2; o.c.content = 0; o.c.pose('debout'); } }
  /** Un chien calme près de ce chasseur, pour une caresse */
  calme(h) { return this.L.filter(d => !d.ami && !d.jeu && !d.chemin.length && !d.vers && d.pose !== 'dort').sort((a, b) => hypot(a.x - h.x, a.z - h.z) - hypot(b.x - h.x, b.z - h.z))[0] || null; }
  /** On vient de toucher ce chien : il est tout content. */
  toucher(d) { if (!d.jeu && !d.ami && !d.chemin.length) this._pose(d, d.pose === 'jeu' ? 'assis' : 'jeu', 2.2); d.fete = 2.2; }
  /** Un chasseur arrive : un chien va le saluer. */
  accueillir(h) { const d = this.L.filter(o => !o.ami && !o.jeu && !o.vers && o.etat !== 'salue')[0]; if (d && Math.random() < .6) d.salue = { h, t: 3.5 }; }
  _choisir(d, vif) {
    const l = this.l, g = l.chasseurs(), r = Math.random(), assis = g.filter(h => h.p?.banc && !h.chemin.length); if (!vif) return this._pose(d, d.pose || 'assis', 9);
    if (l.soir() && r < .5) { const p = this._coin(d, { x: l.poele[0] - 1.2, z: l.poele[1] - 1 }, 2.4); if (p) { d.apres = 'dort'; return this._va(d, p, 'repos', .7); } }
    if (assis.length && r < .30 && !this.L.some(o => o !== d && o.vers)) { const h = au(assis), b = h.place, k = abs(b[2]) > .9 ? [b[0] - Math.sign(b[2]) * .75, b[1] - .45] : [b[0] + (Math.random() < .5 ? -.45 : .45), b[1] - .85]; if (this._place(k[0], k[1], d, g.filter(o => o !== h))) { this._va(d, { x: k[0], z: k[1] }, 'mendie'); d.vers = h; return; } }
    if (r < .52) { const o = this.L.filter(o => o !== d && !o.ami && !o.jeu && !o.vers && !o.chemin.length && o.pose !== 'dort').sort((a, b) => hypot(a.x - d.x, a.z - d.z) - hypot(b.x - d.x, b.z - d.z))[0]; if (o && !this.L.some(q => q.jeu)) { const p = this._coin(o, o, 1.4), a = p && [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: p.x + cos(i * PI / 4) * 1.02, z: p.z + sin(i * PI / 4) * 1.02 })).filter(q => this._place(q.x, q.z, o) && hypot(q.x - p.x, q.z - p.z) > .9)[0]; if (a) { d.jeu = o; o.jeu = d; this._va(o, p, 'jeu', 1.3); this._va(d, a, 'jeu', 1.5); d.manche = 3; return; } } }
    if (r < .86 || d.pose === 'debout') { const p = this._coin(d); if (p) { d.apres = au(['assis', 'assis', 'couche', 'couche', 'debout']); return this._va(d, p, 'repos', .7 + Math.random() * .35); } }
    this._pose(d, au(['assis', 'couche', 'dort', 'debout']), 5 + Math.random() * 8);
  }
  animer(dt, vif) {
    this.t += dt; const g = this.l.chasseurs();
    for (const d of this.L) {
      const c = d.c; let vise = null, regarde = null; d.fete = max(0, (d.fete || 0) - dt); if (d.ami && !(g.includes(d.ami) && d.ami.occ?.[4]?.chien === d)) d.ami = null; if (d.vers && !(d.vers.p?.banc && g.includes(d.vers))) { d.vers = null; if (!d.chemin.length) d.t = min(d.t, .4); }
      if (d.salue && ((d.salue.t -= dt) < 0) && !d.ami && !d.jeu) { const h = d.salue.h; d.salue = null; if (g.includes(h) && vif) { const p = this._coin(d, h, .5); if (p) { this._va(d, p, 'salue', 1.35); d.hote = h; } } }
      if (d.chemin.length) {
        const [x, z] = d.chemin[0], dx = x - d.x, dz = z - d.z, q = hypot(dx, dz), der = d.chemin.length === 1, cap = atan2(dz, -dx), e = tourne(cap - d.cap), va = d.allure * max(0, 1 - abs(e) * .75) * (der ? min(1, .3 + q * 1.8) : 1); d.v += (va - d.v) * min(1, dt * 6); d.cap += borne(e * min(1, dt * 6), -dt * 5, dt * 5); const p = d.v * dt; d.duree += dt;
        d.x += -cos(d.cap) * p * .55 + (q > .001 ? dx / q * min(p, q) * .45 : 0); d.z += sin(d.cap) * p * .55 + (q > .001 ? dz / q * min(p, q) * .45 : 0);
        // on contourne les jambes et les autres chiens
        for (const o of [...g, ...this.L]) if (o !== d && !(o.p && o.p.banc && d.vers === o)) { const ox = d.x - o.x, oz = d.z - o.z, w = hypot(ox, oz), R = o.c ? .55 : .48; if (w < R && w > .001) { const f = (R - w) * min(1, dt * 7); d.x += ox / w * f + oz / w * f * .8; d.z += oz / w * f - ox / w * f * .8; } }
        if (q < (der ? .09 : .22) || d.duree > 14) { d.chemin.shift(); if (!d.chemin.length || d.duree > 14) this._arrive(d); }
      } else {
        d.v += (0 - d.v) * min(1, dt * 9);
        if (d.jeu) { const o = d.jeu; vise = atan2(o.z - d.z, -(o.x - d.x)); if (d.manche != null && !o.chemin.length && (d.t -= dt) < 0) { if (--d.manche < 0) { d.manche = null; this._finJeu(d); } else { const a = d.manche % 2; d.c.pose(a ? 'jeu' : 'debout'); o.c.pose(a ? 'debout' : 'jeu'); d.saut = a ? 0 : .5; o.saut = a ? .5 : 0; d.t = 1.3 + Math.random() * .8; } } else if (d.manche == null && !o.jeu) d.jeu = null; }
        else if (d.ami) { d.t = max(d.t, 2); if (!d.ami.chemin.length) regarde = d.ami; }
        else if (d.vers) { vise = atan2(d.vers.z - d.z, -(d.vers.x - d.x)); if ((d.t -= dt) < 0) { d.vers = null; this._choisir(d, vif); } }
        else { if (d.etat === 'salue' && d.hote) vise = atan2(d.hote.z - d.z, -(d.hote.x - d.x)); if ((d.t -= dt) < 0) { d.etat = ''; d.hote = null; this._choisir(d, vif); } else if (d.pose !== 'dort' && sin(this.t * .23 + c.ph) > .2) { let b = 2.4; for (const h of g) { const q = hypot(h.x - d.x, h.z - d.z); if (q < b) { b = q; regarde = h; } } } }
        if (vise != null) d.cap += tourne(vise - d.cap) * min(1, dt * 5);
      }
      if (d.saut > 0) d.saut = max(0, d.saut - dt); const caresse = d.ami && !d.ami.chemin.length; c.content = caresse || d.fete || d.jeu || d.etat === 'salue' || d.vers && !d.chemin.length ? 1 : 0; c.regardV = regarde ? borne(tourne(atan2(regarde.z - d.z, -(regarde.x - d.x)) - d.cap), -1.1, 1.1) : 0; c.tete = d.vers && !d.chemin.length ? -.28 : caresse ? -.10 : 0;
      c.o.position.set(d.x, d.saut ? abs(sin(d.saut * 2 * PI)) * .09 : 0, d.z); c.o.rotation.y = d.cap; c.animer(dt, this.t, d.v);
    }
  }
  _arrive(d) { d.chemin = []; d.but = null; const e = d.etat; if (e === 'jeu') { d.t = .4; d.c.pose('debout'); d.pose = 'debout'; } else if (e === 'mendie') this._pose(d, 'assis', 7 + Math.random() * 6); else if (e === 'salue') this._pose(d, 'assis', 3.5); else { this._pose(d, d.apres || 'assis', d.apres === 'dort' ? 25 : 6 + Math.random() * 9); d.apres = null; } }
  liberer() { for (const d of this.L) { this.s.remove(d.c.o); d.c.liberer(); } this.L = []; }
}
