// Lit un visage sur une photo, dans le téléphone : 478 repères, la couleur de la peau et celle des cheveux. La photo n'est ni envoyée ni gardée ici.
// Modèles MediaPipe de Google (licence Apache 2.0), chargés seulement quand on se prend en photo.
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), moy = (...p) => [0, 1, 2].map(i => p.reduce((s, q) => s + q[i], 0) / p.length), borne = (x, a, b) => Math.min(b, Math.max(a, x));
const TRI = l => [...l].sort((a, b) => a - b)[l.length >> 1];

/* Les modèles sont en .bin ; certains hébergeurs refusent ce type, alors ils sont lus en .json (texte base64). */
let outils = null;
/** base : dossier des fichiers de MediaPipe. */
export function preparer(base) {
  return outils || (outils = (async () => { const V = await import(new URL('vision_bundle.mjs', base).href), u = n => new URL(n, base).href, lire = async n => { const r = await fetch(u(n + '.bin')).catch(() => null); if (r?.ok) return new Uint8Array(await r.arrayBuffer()); const t = atob(await (await fetch(u(n + '.json'))).json()); return Uint8Array.from(t, c => c.charCodeAt(0)); }, w = { wasmLoaderPath: u('vision_wasm_internal.js'), wasmBinaryPath: u('vision_wasm_internal.wasm') };
    const visage = await V.FaceLandmarker.createFromOptions(w, { baseOptions: { modelAssetBuffer: await lire('visage'), delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 2, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
    const cheveux = await V.ImageSegmenter.createFromOptions(w, { baseOptions: { modelAssetBuffer: await lire('cheveux'), delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false }).catch(() => null);
    return { visage, cheveux }; })().catch(e => { outils = null; throw e; }));
}
export function ranger() { const o = outils; outils = null; o?.then(x => { x.visage.close(); x.cheveux?.close(); }, () => {}); }

/** Rapports entre les distances du visage, une fois la tête remise bien de face. */
export function rapports(P, forme) {
  const L = D(P[234], P[454]), H = D(P[10], P[152]), oeilD = moy(P[33], P[133]), oeilG = moy(P[362], P[263]), yeux = moy(oeilD, oeilG), lo = (D(P[33], P[133]) + D(P[362], P[263])) / 2, sourire = ((forme.mouthSmileLeft || 0) + (forme.mouthSmileRight || 0)) / 2, ouvre = forme.jawOpen || 0;
  const hs = l => l.reduce((s, i) => s + P[i][1], 0) / l.length, pente = (a, b) => Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]));
  const arc = (i, m, e) => P[m][1] - (P[i][1] + P[e][1]) / 2;
  return { vl: L / H, vm: D(P[172], P[397]) / L, vc: D(P[148], P[377]) / L, vh: (P[2][1] - P[152][1]) / H - .10 * ouvre, vf: (P[10][1] - hs([105, 334])) / H, nl: D(P[129], P[358]) / L - .030 * sourire, nh: (P[168][1] - P[2][1]) / H, np: (P[1][2] - (P[129][2] + P[358][2]) / 2) / L,
    yt: lo / L, ye: D(oeilD, oeilG) / L, yo: (D(P[159], P[145]) + D(P[386], P[374])) / 2 / lo + .05 * sourire, yi: (pente(P[133], P[33]) + pente(P[362], P[263])) / 2,
    sh: (hs([105, 334, 52, 282]) - yeux[1]) / H, sa: (arc(107, 105, 70) + arc(336, 334, 300)) / 2 / L, si: (pente(moy(P[107], P[55]), moy(P[70], P[46])) + pente(moy(P[336], P[285]), moy(P[300], P[276]))) / 2,
    bl: D(P[61], P[291]) / L - .085 * sourire, be: (D(P[0], P[13]) + D(P[14], P[17])) / H + .018 * sourire, bh: (P[2][1] - (P[13][1] + P[14][1]) / 2) / (P[2][1] - P[152][1]), sourire, ouvre };
}
/** Visage moyen et écarts habituels, relevés avec les mêmes repères sur 29 personnes différentes, de face (photos d'essai publiques de dlib, OpenCV, face_recognition…). v545 : avant, les moyennes venaient de visages inventés (mâchoire, menton et bas du visage un peu trop forts pour la plupart des gens). */
export const MOYEN = { vl: [0.8391, 0.0388], vm: [0.8105, 0.021], vc: [0.1863, 0.0102], vh: [0.4171, 0.023], vf: [0.1657, 0.0188], cl: [0.33, 0.0892], cv: [0.5636, 0.0767], nl: [0.2887, 0.017], nh: [0.2884, 0.0149], np: [0.1979, 0.0087], yt: [0.1929, 0.0145], ye: [0.4427, 0.022], yo: [0.3119, 0.0713], yi: [0.064, 0.042], sh: [0.1275, 0.017], sa: [0.0394, 0.0065], si: [-0.0696, 0.0459], bl: [0.3802, 0.0297], be: [0.1115, 0.013], bh: [0.3235, 0.0246] };

const lab = ([r, g, b]) => { const f = x => { x /= 255; return x > .04045 ? ((x + .055) / 1.055) ** 2.4 : x / 12.92; }, R = f(r), G = f(g), B = f(b), h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = h((.4124 * R + .3576 * G + .1805 * B) / .95047), y = h(.2126 * R + .7152 * G + .0722 * B), z = h((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const rgb = ([L, a, b]) => { const y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200, h = t => t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787, X = h(x) * .95047, Y = h(y), Z = h(z) * 1.08883, f = v => { v = borne(v, 0, 1); return Math.round(255 * (v > .0031308 ? 1.055 * v ** (1 / 2.4) - .055 : 12.92 * v)); }; return [f(3.2406 * X - 1.5372 * Y - .4986 * Z), f(-.9689 * X + 1.8758 * Y + .0415 * Z), f(.0557 * X - .2040 * Y + 1.0570 * Z)]; };
export const versLab = c => lab([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), versHex = l => '#' + rgb(l).map(v => v.toString(16).padStart(2, '0')).join('');

/** Médiane des couleurs, en laissant de côté les ombres et les reflets. */
function teinte(px, bas = .30, haut = .85) { if (px.length < 40) return null; const l = px.map(lab).sort((a, b) => a[0] - b[0]).slice(Math.floor(px.length * bas), Math.ceil(px.length * haut)); return [0, 1, 2].map(i => TRI(l.map(c => c[i]))); }

/**
 * Mesure le visage d'une image (canvas). Rend null s'il n'y a pas de visage, sinon
 * { cadre: [x, y, côté] autour de la tête, brut: rapports, peau, poil, sourcil: couleurs Lab ou null, couvert: part de cheveux, tourne: angle en degrés }
 */
export async function mesurer(cv, base, selfie = false) {
  const { visage, cheveux } = await preparer(base), R = visage.detect(cv), W = cv.width, H = cv.height; if (!R.faceLandmarks.length) return null;
  const k = R.faceLandmarks.map((l, i) => [Math.abs(l[454].x - l[234].x), i]).sort((a, b) => b[0] - a[0])[0][1], l = R.faceLandmarks[k], larg = Math.hypot((l[454].x - l[234].x) * W, (l[454].y - l[234].y) * H), foc = (() => { /* de près, le nez grossit et les oreilles reculent. selfie : true = prise à l'instant à bout de bras, un nombre = objectif lu dans la photo (équivalent 35 mm), sinon on devine à la place que prend le visage */
    const dg = Math.hypot(W, H); if (typeof selfie === 'number') return Math.max(selfie / 43.3 * dg, larg * 1.9); const s = Math.max(.66 * dg, larg * 2.3); if (selfie) return s / .85; const t = borne((larg / dg - .16) / .09, 0, 1) * .5; return t ? s / t : 1e9; })(), zc = (l[234].z + l[454].z) / 2 * W, q = l.map(p => { const e = 1 + (p.z * W - zc) / foc; /* de près, le nez grossit et les oreilles reculent : on remet à plat */ return [W / 2 + (p.x * W - W / 2) * e, -(H / 2 + (p.y * H - H / 2) * e), -p.z * W]; }), M = R.facialTransformationMatrixes?.[k]?.data;
  // la matrice donne l'orientation de la tête : on la défait
  let P = q, tourne = 0; if (M) { const c = [0, 4, 8].map(j => { const v = [M[j], M[j + 1], M[j + 2]], n = Math.hypot(...v); return v.map(x => x / n); }), o = q[168]; P = q.map(p => { const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; return c.map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); }); tourne = Math.acos(borne(c[2][2], -1, 1)) * 180 / Math.PI; }
  const f = Object.fromEntries((R.faceBlendshapes?.[k]?.categories || []).map(c => [c.categoryName, c.score])), brut = rapports(P, f);
  const X = cv.getContext('2d', { willReadFrequently: true }), img = X.getImageData(0, 0, W, H).data, pris = (x, y) => { const i = (Math.round(y) * W + Math.round(x)) * 4; return x >= 0 && y >= 0 && x < W && y < H ? [img[i], img[i + 1], img[i + 2]] : null; }, la = Math.hypot(q[454][0] - q[234][0], q[454][1] - q[234][1]);
  const rond = (cs, r) => { const o = []; for (const [cx, cy] of cs) for (let a = -r; a <= r; a += Math.max(1, r / 9)) for (let b = -r; b <= r; b += Math.max(1, r / 9)) if (a * a + b * b <= r * r) { const c = pris(cx + a, cy + b); if (c) o.push(c); } return o; }, au = i => [l[i].x * W, l[i].y * H];
  let peau = teinte(rond([50, 280, 101, 330, 151, 108, 337].map(au), la * .045), .22, .75); const sourcil = teinte(rond([105, 334, 66, 296, 52, 282].map(au), la * .014), .05, .5);
  const xs = l.map(p => p.x * W), ys = l.map(p => p.y * H), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cote = Math.max(x1 - x0, y1 - y0) * 1.75, cadre = [(x0 + x1) / 2 - cote / 2, (y0 + y1) / 2 - cote * .56, cote];
  let poil = null, couvert = 0, masque = null; if (cheveux) try { const s = cheveux.segment(cv), m = s.categoryMask, d = m.getAsUint8Array(), mw = m.width, mh = m.height, o = []; const yb = l[105].y * H, pas = Math.max(1, cote / 160); let n = 0;
    for (let y = Math.max(0, cadre[1]); y < Math.min(H, yb + la * .15); y += pas) for (let x = Math.max(0, cadre[0]); x < Math.min(W, cadre[0] + cote); x += pas) { const v = d[Math.floor(y / H * mh) * mw + Math.floor(x / W * mw)]; if (v === 1) { n++; const c = pris(x, y); if (c) o.push(c); } } // du front vers le haut : où commencent les cheveux, et jusqu'où ils montent
      { const hf = Math.hypot(q[10][0] - q[152][0], q[10][1] - q[152][1]), ux = (q[10][0] - q[152][0]) / hf, uy = -(q[10][1] - q[152][1]) / hf, A = [(l[105].x + l[334].x) / 2 * W, (l[105].y + l[334].y) / 2 * H], D0 = [], F0 = []; for (const de of [-.12, -.06, 0, .06, .12]) { let a = 0, z = 0, vide = 0; for (let t = .03; t < 1.1; t += .01) { const x = A[0] + ux * hf * t - uy * la * de, y = A[1] + uy * hf * t + ux * la * de; if (x < 0 || y < 0 || x >= W || y >= H) break; if (d[Math.floor(y / H * mh) * mw + Math.floor(x / W * mw)] === 1) { if (!a) a = t; z = t; vide = 0; } else if (a && ++vide > 6) break; } if (a) { D0.push(a); F0.push(z); } } if (D0.length > 2) { brut.cl = TRI(D0); brut.cv = TRI(F0); } }
      couvert = n * pas * pas / (la * la); poil = couvert > .04 ? teinte(o, .30, .88) : null; masque = { d: d.slice(), mw, mh }; m.close(); s.close?.(); } catch (e) { console.warn('cheveux', e); }
  // le blanc de l'œil sert de repère : il dit si la photo est sombre ou jaunie, et on corrige la peau, les cheveux et l'iris d'autant
  const blanc = lireBlanc(l, W, H, pris), corr = eclairer(blanc, peau), brutes = { peau, poil }; peau = corr(peau, .75, Math.max(72, peau?.[0] || 0)); poil = corr(poil, .22);
  const signes = lireSignes({ l, W, H, img, pris, la, cheveux: masque, peau, poil, couvert, f });
  if (signes.iris) { signes.irisBrut = signes.iris; signes.sur = !!blanc && (blanc[0] > 55 || signes.iris[0] > 45); signes.iris = corr(signes.iris, .85); };
  return { cadre, brut, peau, poil, sourcil, couvert, tourne, nb: R.faceLandmarks.length, signes, blanc, brutes };
}

const LIN = x => { x /= 255; return x > .04045 ? ((x + .055) / 1.055) ** 2.4 : x / 12.92; }, SRG = v => 255 * (v > .0031308 ? 1.055 * v ** (1 / 2.4) - .055 : 12.92 * v);
/** Couleur du blanc des yeux (Lab), entre l'iris et les coins ; null si l'œil est trop petit, fermé ou caché. */
function lireBlanc(l, W, H, pris) {
  const o = []; if (!l[477]) return null; for (const [c, bords, i, e, h, b] of [[468, [469, 470, 471, 472], 133, 33, 159, 145], [473, [474, 475, 476, 477], 362, 263, 386, 374]]) { const C = [l[c].x * W, l[c].y * H], r = bords.reduce((s, j) => s + Math.hypot(l[j].x * W - C[0], l[j].y * H - C[1]), 0) / 4, ouv = Math.hypot((l[h].x - l[b].x) * W, (l[h].y - l[b].y) * H); if (r < 3.2 || ouv < r * .75) continue;
    for (const j of [i, e]) { const Q = [l[j].x * W, l[j].y * H], d = Math.hypot(Q[0] - C[0], Q[1] - C[1]); for (let t = r * 1.18; t < d * .80; t += .5) for (const n of [-.18, -.05, .08, .2]) { const x = pris(C[0] + (Q[0] - C[0]) * t / d, C[1] + (Q[1] - C[1]) * t / d + n * ouv); if (x) o.push(lab(x)); } } }
  if (o.length < 24) return null; const m = o.sort((a, b) => b[0] - a[0]).slice(o.length * .08 | 0, o.length * .45 | 0); return [0, 1, 2].map(i => TRI(m.map(c => c[i])));
}
/** Une peau foncée reste foncée : on n'éclaircit que si le blanc de l'œil est sombre lui aussi (photo prise dans la pénombre). */
/** Rend une fonction qui corrige une couleur Lab d'après le blanc des yeux. Prudente : une partie seulement de l'écart, jamais plus d'un certain gain. */
function eclairer(blanc, peau) {
  if (!blanc || blanc[0] < 18) return c => c; const w = rgb(blanc).map(LIN), but = 58 - 12 * borne(((peau?.[0] || 60) - 56) / 14, 0, 1), cible = rgb([blanc[0] < but ? but : Math.min(blanc[0], 74), 4, 4]).map(LIN), yW = .2126 * w[0] + .7152 * w[1] + .0722 * w[2], yC = .2126 * cible[0] + .7152 * cible[1] + .0722 * cible[2], exp = borne(yC / yW, .75, 4), tein = w.map((v, i) => borne(cible[i] / yC / (v / yW), .6, 1.7));
  return (c, k = .75, maxi = 0) => { if (!c) return c; if (maxi && exp > 1) { let a = 0, z = k; const cl = n => lab(rgb(c).map(LIN).map(x => SRG(Math.min(1, x * exp ** n))))[0]; if (cl(k) > maxi) { for (let i = 0; i < 9; i++) { const m = (a + z) / 2; cl(m) > maxi ? z = m : a = m; } const v0 = rgb(c).map(LIN).map((x, i) => x * exp ** a * tein[i] ** .45), m0 = Math.max(...v0, 1); return lab(v0.map(x => SRG(x / m0))); } } const v = rgb(c).map(LIN).map((x, i) => x * exp ** k * tein[i] ** Math.min(.8, .25 + k * .4)), m = Math.max(...v, 1); return lab(v.map(x => SRG(x / m))); };
}

/** Ce que le téléphone voit sans l'aide de l'IA : la couleur de l'iris, la barbe et la forme des cheveux. */
function lireSignes({ l, W, H, pris, la, cheveux, peau, poil, couvert, f }) {
  const P = i => [l[i].x * W, l[i].y * H], mel2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], zone = (c, r) => { const o = []; for (let a = -r; a <= r; a += Math.max(1, r / 8)) for (let b = -r; b <= r; b += Math.max(1, r / 8)) if (a * a + b * b <= r * r) { const x = pris(c[0] + a, c[1] + b); if (x) o.push(lab(x)); } return o; };
  const med = o => o.length ? [0, 1, 2].map(i => TRI(o.map(c => c[i]))) : null, S = { };
  // iris : un anneau entre la pupille et le bord, sans les reflets ni l'ombre des cils
  { const o = []; for (const [c, bords] of [[468, [469, 470, 471, 472]], [473, [474, 475, 476, 477]]]) { if (!l[c]) continue; const C = P(c), r = bords.reduce((s, i) => s + Math.hypot(P(i)[0] - C[0], P(i)[1] - C[1]), 0) / 4; if (r < 3) continue; for (let a = 0; a < 48; a++) { const t = a / 48 * 2 * Math.PI; if (Math.sin(t) < -.35) continue; for (const k of [.52, .62, .72, .82]) { const x = pris(C[0] + Math.cos(t) * r * k, C[1] + Math.sin(t) * r * k); if (x) { const L = lab(x); if (L[0] < 88) o.push(L); } } } } S.iris = o.length > 40 ? med(o.sort((a, b) => a[0] - b[0]).slice(o.length * .25 | 0, o.length * .85 | 0)) : null; }
  // barbe : la peau du bas du visage, comparée aux pommettes. L'ombre assombrit sans changer la teinte ; le poil grise la peau et la rend irrégulière.
  { const joue = [...zone(P(50), la * .05), ...zone(P(280), la * .05), ...zone(P(101), la * .045), ...zone(P(330), la * .045)], J = med(joue), rug = o => { const m = med(o); return m ? TRI(o.map(c => Math.abs(c[0] - m[0]))) : 0; }, r0 = rug(joue);
    const mesure = cs => { const o = cs.flatMap(c => zone(c, la * .035)), m = med(o); if (!m || !J) return { n: 0 }; const ch = c => Math.hypot(c[1], c[2]), dL = J[0] - m[0], dC = ch(J) - ch(m) * J[0] / Math.max(12, m[0]); return { dL, dC, r: rug(o) - r0, n: dL * .045 + Math.max(0, dC) * .035 + Math.max(0, rug(o) - r0) * .12 }; };
    S.b = { mo: mesure([mel2(P(2), P(0), .55), mel2(P(98), P(39), .55), mel2(P(327), P(269), .55)]), me: mesure([mel2(P(17), P(152), .62), mel2(P(17), P(148), .62), mel2(P(17), P(377), .62)]), ma: mesure([mel2(P(172), P(57), .16), mel2(P(136), P(57), .14), mel2(P(397), P(287), .16), mel2(P(365), P(287), .14), mel2(P(150), P(57), .12), mel2(P(379), P(287), .12)]), jo: mesure([mel2(P(58), P(50), .12), mel2(P(288), P(280), .12), mel2(P(132), P(50), .12), mel2(P(361), P(280), .12)]) }; }
  // cheveux : jusqu'où ils descendent, leur hauteur au-dessus du front, et de quel côté ils penchent
  if (cheveux) { const { d, mw, mh } = cheveux, poils = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[Math.floor(y / H * mh) * mw + Math.floor(x / W * mw)] === 1, G = P(234), D2 = P(454), cx = (G[0] + D2[0]) / 2, yo = (P(33)[1] + P(263)[1]) / 2, yh = P(10)[1], ym = P(152)[1], hf = ym - yh;
    const part = (x0, x1, y0, y1) => { let n = 0, t = 0; for (let y = y0; y < y1; y += hf / 60) for (let x = x0; x < x1; x += la / 40) { t++; if (poils(x, y)) n++; } return t ? n / t : 0; }, haut = x => { let h = 0; for (let y = yo; y > yh - hf * .9 && y > 0; y -= hf / 90) if (poils(x, y)) h = Math.max(h, (yh - y) / hf); return h; };
    S.c = { bas: Math.max(part(cx - la * .80, cx - la * .50, ym - hf * .25, ym + hf * .25), part(cx + la * .50, cx + la * .80, ym - hf * .25, ym + hf * .25)), cote: Math.max(part(cx - la * .66, cx - la * .47, yo, yo + hf * .35), part(cx + la * .47, cx + la * .66, yo, yo + hf * .35)), haut: haut(cx), hg: haut(cx - la * .28), hd: haut(cx + la * .28), front: part(cx - la * .25, cx + la * .25, yh, yh + hf * .14), dessus: part(cx - la * .22, cx + la * .22, yh - hf * .16, yh), couvert }; }
  // lunettes : un trait net qui traverse le haut du nez, et le bas de la monture sous chaque œil
  { const trait = (A, B, cotes) => { const n = 40, L = []; for (let i = 0; i <= n; i++) { const c = mel2(A, B, i / n), v = cotes.map(d => pris(c[0] + d[0], c[1] + d[1])).filter(Boolean).map(x => lab(x)[0]); if (v.length) L.push(TRI(v)); } let m = 0; for (let i = 5; i < L.length - 5; i++) { const a = (L[i - 5] + L[i - 4]) / 2, z = (L[i + 4] + L[i + 5]) / 2; m = Math.max(m, Math.min(a, z) - L[i], L[i] - Math.max(a, z)); } return m; };
    const ax = [(P(454)[0] - P(234)[0]) / la, (P(454)[1] - P(234)[1]) / la], c5 = [-.03, -.015, 0, .015, .03].map(k => [ax[0] * la * k, ax[1] * la * k]); S.l = { nez: trait(P(9), P(195), c5), g: trait(P(145), P(50), c5), d: trait(P(374), P(280), c5) }; }
  S.sourire = ((f.mouthSmileLeft || 0) + (f.mouthSmileRight || 0)) / 2; S.dents = f.jawOpen || 0; return S;
}

/** Rapports → mesures. Une courbe douce, jamais au maximum : ce qui sort de la moyenne se voit, mais le visage reste harmonieux. */
const FORCE = { vl: .55, vm: .55, vc: .40, vh: .50, vf: .40, cl: .45, cv: .45, nl: .45, nh: .45, np: .35, yt: .45, ye: .40, yo: .45, yi: .35, sh: .50, sa: .45, si: .40, bl: .45, be: .55, bh: .40 };
/** Petits décalages qui rendent les personnages faits d'après photo plus naturels que les modèles : yeux un peu plus petits, sourcils plus près de l'œil. */
const STYLE = { yt: -.38, yo: -.26, sh: -.26 };
/** Étalonnage : l'appli a mesuré ses propres personnages, réglage par réglage (outils/tests/local3d/barbe-taillee/cal.py et solv.py). Une ligne par réglage : de combien le bouger pour chaque écart mesuré sur la photo. À REFAIRE si le modelage de la tête change (tete.js). */
const REGLES = 'vl vm vc vh nl nh ye yo yi sh sa si bl be bh'.split(' '), GAIN = [[0.14,-0.26,0.19,0.1,-0.05,0.05,-0.13,0.01,0.14,0.01,0.02,-0.03,-0.02,-0.02,0.04],[0.08,0.28,-0.16,0.05,0.02,-0.06,-0.03,0.02,0.06,0.03,-0.04,-0.07,-0.01,-0.02,0.05],[0.08,0.16,0.47,-0.09,-0.16,0.13,-0.02,0.01,0.01,0.03,-0.03,0.16,-0.1,-0.05,0.02],[-0.13,0.06,0.06,0.21,-0.01,-0.11,-0.08,0.04,0.11,0.04,0.01,-0.09,-0.0,-0.08,0.05],[0.07,-0.04,0.06,-0.06,0.53,0.12,-0.09,-0.01,0.08,-0.05,0.04,0.02,-0.14,0.01,-0.12],[-0.15,0.1,-0.06,-0.12,-0.1,0.19,-0.04,0.03,0.09,-0.14,-0.03,-0.01,-0.04,0.06,0.05],[0.15,0.02,0.02,0.07,-0.02,-0.01,0.34,-0.04,0.1,-0.01,-0.03,-0.05,0.02,-0.01,0.08],[-0.01,-0.07,-0.06,-0.13,0.03,-0.12,0.11,0.36,0.15,-0.02,-0.07,-0.03,-0.04,0.01,0.05],[0.0,-0.03,0.01,-0.01,-0.01,0.02,0.04,-0.08,0.34,-0.06,0.02,0.01,0.02,0.01,-0.0],[-0.04,0.11,0.11,0.09,0.01,0.03,-0.03,-0.05,-0.01,0.41,0.06,-0.15,-0.07,-0.0,0.02],[0.02,-0.03,-0.03,0.04,-0.05,-0.03,0.09,0.11,0.15,0.14,0.15,-0.02,0.08,-0.07,0.01],[0.05,-0.08,-0.04,-0.02,0.06,-0.02,0.01,-0.08,-0.03,-0.03,0.11,0.37,0.02,0.03,0.06],[0.14,0.02,0.07,0.04,-0.01,-0.0,-0.08,0.08,0.04,0.03,-0.01,0.0,0.46,0.09,-0.08],[-0.06,0.06,0.01,-0.01,-0.04,-0.03,-0.02,-0.01,-0.0,0.04,0.01,-0.05,-0.22,0.5,0.17],[-0.12,0.06,-0.04,-0.05,-0.15,0.14,-0.02,0.05,0.05,-0.11,-0.03,-0.02,-0.0,0.03,-0.27]];
export function doser(brut) {
  const f = {}, e = k => (brut[k] == null ? 0 : (brut[k] - MOYEN[k][0]) / MOYEN[k][1]); for (const k in MOYEN) if (brut[k] != null) f[k] = (STYLE[k] || 0) + (FORCE[k] || .45) * Math.tanh(e(k) * .50);
  const z = REGLES.map(k => 2.2 * Math.tanh(e(k) / 2.2)); REGLES.forEach((k, n) => { if (brut[k] != null) f[k] = (STYLE[k] || 0) + .85 * Math.tanh(FIDELE * GAIN[n].reduce((s, a, m) => s + a * z[m], 0) / .85); });
  if (f.yo != null) f.yo = Math.max(f.yo, -.30); /* jamais l'air endormi, ni la mâchoire en boîte */ if (f.vm != null) f.vm = Math.min(f.vm, .42); if (f.vc != null) f.vc = Math.min(f.vc, .45); for (const k in f) f[k] = borne(f[k], -1, 1); return f;
}
const FIDELE = 1;

/** Signes vus par le téléphone → réglages du personnage (numéros de recette.js). Rien de sûr : rien de rendu. */
export function deviner(S, sexe, poil, peau) {
  const c = {}; if (!S) return c;
  if (S.iris && peau) { const [L, a, b] = S.iris, ch = Math.hypot(a, b); c.y = !S.sur ? 0 : L > 34 && (a < 1.5 || L > 50 && a < 3.5 && b < 4) ? (b < -3 ? 3 : a < -4.5 && b > 6 ? 2 : L > 46 && ch < 8 && b < 1 ? 4 : 5) : L > 40 && ch > 14 && a < 9 ? 1 : 0; }
  if (sexe === 'h' && S.b?.me) { const { mo, me, ma } = S.b; if (me.n >= .8 && mo.n >= .75) c.b = ma.n < 1.15 ? 5 : me.n >= 1.85 && ma.n >= 2.2 ? 3 : 8; else if (me.n >= .8 && ma.n >= 1.2 || ma.n >= 1.8 && ma.r > 5 && mo.n >= .7) c.b = 8; else if (mo.n >= 1.6 && me.n < .35 && mo.r > 1.2) c.b = 6; else if (me.n >= .40 && mo.n >= .6) c.b = 1; else c.b = 0; }
  if (S.l && S.l.nez > 9.5) c.l = 1; const h = S.c; if (h) { const vol = Math.max(h.haut, h.hg, h.hd), dep = Math.abs(h.hg - h.hd);
    if (sexe === 'h') c.c = h.couvert < .035 ? 6 : h.cote > .75 && vol > .42 && h.bas < .5 ? 9 : h.bas > .22 ? (h.cote > .8 ? 14 : 11) : vol < .20 ? 5 : h.cote > .75 && vol > .42 ? 14 : h.cote > .45 && vol > .40 ? 9 : h.front > .30 || h.dessus > .75 ? 13 : vol < .29 ? 4 : vol > .46 ? 1 : dep > .035 || h.haut - Math.min(h.hg, h.hd) > .05 ? 3 : 0;
    else c.k = h.bas > .55 ? (h.front > .30 ? 7 : h.cote > .9 && h.bas > .8 ? 0 : 1) : h.bas > .12 ? 2 : h.cote > .75 && vol > .5 ? 5 : h.cote > .35 ? 10 : 11; }
  if (S.sourire > .45) c.o = S.dents > .02 || S.sourire > .6 ? 1 : 0; return c;
}
