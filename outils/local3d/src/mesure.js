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
export async function mesurer(cv, base) {
  const { visage, cheveux } = await preparer(base), R = visage.detect(cv), W = cv.width, H = cv.height; if (!R.faceLandmarks.length) return null;
  const k = R.faceLandmarks.map((l, i) => [Math.abs(l[454].x - l[234].x), i]).sort((a, b) => b[0] - a[0])[0][1], l = R.faceLandmarks[k], q = l.map(p => [p.x * W, -p.y * H, -p.z * W]), M = R.facialTransformationMatrixes?.[k]?.data;
  // la matrice donne l'orientation de la tête : on la défait
  let P = q, tourne = 0; if (M) { const c = [0, 4, 8].map(j => { const v = [M[j], M[j + 1], M[j + 2]], n = Math.hypot(...v); return v.map(x => x / n); }), o = q[168]; P = q.map(p => { const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; return c.map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); }); tourne = Math.acos(borne(c[2][2], -1, 1)) * 180 / Math.PI; }
  const f = Object.fromEntries((R.faceBlendshapes?.[k]?.categories || []).map(c => [c.categoryName, c.score])), brut = rapports(P, f);
  const X = cv.getContext('2d', { willReadFrequently: true }), img = X.getImageData(0, 0, W, H).data, pris = (x, y) => { const i = (Math.round(y) * W + Math.round(x)) * 4; return x >= 0 && y >= 0 && x < W && y < H ? [img[i], img[i + 1], img[i + 2]] : null; }, la = Math.hypot(q[454][0] - q[234][0], q[454][1] - q[234][1]);
  const rond = (cs, r) => { const o = []; for (const [cx, cy] of cs) for (let a = -r; a <= r; a += Math.max(1, r / 9)) for (let b = -r; b <= r; b += Math.max(1, r / 9)) if (a * a + b * b <= r * r) { const c = pris(cx + a, cy + b); if (c) o.push(c); } return o; }, au = i => [l[i].x * W, l[i].y * H];
  const peau = teinte(rond([50, 280, 101, 330, 151, 108, 337].map(au), la * .045), .22, .75), sourcil = teinte(rond([105, 334, 66, 296, 52, 282].map(au), la * .014), .05, .5);
  const xs = l.map(p => p.x * W), ys = l.map(p => p.y * H), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cote = Math.max(x1 - x0, y1 - y0) * 1.75, cadre = [(x0 + x1) / 2 - cote / 2, (y0 + y1) / 2 - cote * .56, cote];
  let poil = null, couvert = 0; if (cheveux) try { const s = cheveux.segment(cv), m = s.categoryMask, d = m.getAsUint8Array(), mw = m.width, mh = m.height, o = []; const yb = l[105].y * H, pas = Math.max(1, cote / 160); let n = 0;
    for (let y = Math.max(0, cadre[1]); y < Math.min(H, yb + la * .15); y += pas) for (let x = Math.max(0, cadre[0]); x < Math.min(W, cadre[0] + cote); x += pas) { const v = d[Math.floor(y / H * mh) * mw + Math.floor(x / W * mw)]; if (v === 1) { n++; const c = pris(x, y); if (c) o.push(c); } } // du front vers le haut : où commencent les cheveux, et jusqu'où ils montent
      { const hf = Math.hypot(q[10][0] - q[152][0], q[10][1] - q[152][1]), ux = (q[10][0] - q[152][0]) / hf, uy = -(q[10][1] - q[152][1]) / hf, A = [(l[105].x + l[334].x) / 2 * W, (l[105].y + l[334].y) / 2 * H], D0 = [], F0 = []; for (const de of [-.12, -.06, 0, .06, .12]) { let a = 0, z = 0, vide = 0; for (let t = .03; t < 1.1; t += .01) { const x = A[0] + ux * hf * t - uy * la * de, y = A[1] + uy * hf * t + ux * la * de; if (x < 0 || y < 0 || x >= W || y >= H) break; if (d[Math.floor(y / H * mh) * mw + Math.floor(x / W * mw)] === 1) { if (!a) a = t; z = t; vide = 0; } else if (a && ++vide > 6) break; } if (a) { D0.push(a); F0.push(z); } } if (D0.length > 2) { brut.cl = TRI(D0); brut.cv = TRI(F0); } }
      couvert = n * pas * pas / (la * la); poil = couvert > .04 ? teinte(o, .30, .88) : null; m.close(); s.close?.(); } catch (e) { console.warn('cheveux', e); }
  return { cadre, brut, peau, poil, sourcil, couvert, tourne, nb: R.faceLandmarks.length };
}

/** Rapports → mesures de -1 à 1, un peu appuyées : comme une caricature gentille, c'est ce qui sort de la moyenne qui fait reconnaître quelqu'un. */
export function doser(brut) { const f = {}; for (const k in MOYEN) { const [m, e] = MOYEN[k]; if (brut[k] == null) continue; f[k] = borne((brut[k] - m) / e * .48, -1, 1); } return f; }
