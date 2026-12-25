// Le local de chasse et ses alentours. Toute la forme, les couleurs et les ombres sont calculées d'avance (local.bin) : le téléphone n'a plus qu'à afficher.
import * as THREE from './vendor/three.module.min.js';
import { LIT } from './tableau.js';
import { ambiant } from './ambiance.js';
import { Dehors, SAISONS, saisonActuelle } from './dehors.js';
import { Foret } from './foret.js';
import { dresser, TABLE } from './mobilier.js';

export const SALLE = { L: 9.4, P: 8.2, H: 2.79 };           // largeur, profondeur, hauteur (m)
export const PORTE = { x: .62, l: 1.12, h: 2.02 };
export const CENTRE = { x: -.1, z: .55 };
/** Ampoules de la guirlande : x, y, z à la suite. */
const LAMPIONS = [-4.344,2.574,-3.915,-4.012,2.508,-3.902,-3.68,2.508,-3.902,-3.348,2.574,-3.915,-2.835,2.574,-3.915,-2.503,2.508,-3.902,-2.172,2.508,-3.902,-1.84,2.574,-3.915,-1.327,2.574,-3.915,-0.995,2.508,-3.902,-0.663,2.508,-3.902,-0.331,2.574,-3.915,0.181,2.574,-3.915,0.513,2.508,-3.902,0.845,2.508,-3.902,1.177,2.574,-3.915,1.69,2.574,-3.915,2.022,2.508,-3.902,2.353,2.508,-3.902,2.685,2.574,-3.915,3.198,2.574,-3.915,3.53,2.508,-3.902,3.862,2.508,-3.902,4.194,2.574,-3.915,4.485,2.54,-2.669,4.472,2.478,-2.37,4.472,2.478,-2.07,4.485,2.54,-1.771,4.485,2.54,-1.309,4.472,2.478,-1.01,4.472,2.478,-0.71,4.485,2.54,-0.411,4.485,2.54,0.051,4.472,2.478,0.35,4.472,2.478,0.65,4.485,2.54,0.949,4.485,2.54,1.411,4.472,2.478,1.71,4.472,2.478,2.01,4.485,2.54,2.309,4.485,2.54,2.771,4.472,2.478,3.07,4.472,2.478,3.37,4.485,2.54,3.669];
/** Calque de ce qui ne bouge jamais : dessiné une fois, puis gardé en mémoire (voir cliche.js). */
export const FIXE = 1;
const X = SALLE.L / 2, Z = SALLE.P / 2;
let graine = 7; const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

export async function degonfler(u) { // zlib → octets, avec un secours pour les vieux téléphones
  const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await r.arrayBuffer());
  if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  return (await import('./degonfler.js')).degonfler(b);
}
export function lireLots(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))).lots, B = b.subarray(4 + n), r = {};
  for (const k in t) {
    const m = t[k], nv = m.nv; let o = m.o; const g = new THREE.BufferGeometry();
    const seize = (nc, mn, mx) => { const a = new Float32Array(nv * nc); for (let c = 0; c < nc; c++) { let v = 0; const e = (mx[c] - mn[c]) / 65535; for (let i = 0; i < nv; i++) { v = (v + B[o + i] + (B[o + nv + i] << 8)) & 65535; a[i * nc + c] = mn[c] + v * e; } o += nv * 2; } return new THREE.BufferAttribute(a, nc); };
    g.setAttribute('position', seize(3, m.mn, m.mx));
    if (m.c) { const a = new Uint8Array(nv * 3); for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0; i < nv; i++) { v = (v + B[o + i]) & 255; a[i * 3 + c] = v; } o += nv; } g.setAttribute('lum', new THREE.BufferAttribute(a, 3, true)); }
    if (m.um) g.setAttribute('uv', seize(2, m.um, m.uM));
    const ix = nv > 65535 ? new Uint32Array(m.ni) : new Uint16Array(m.ni); let v = 0; for (let i = 0; i < m.ni; i++) { const z = B[o + i] | B[o + m.ni + i] << 8 | B[o + 2 * m.ni + i] << 16; v += z & 1 ? -((z + 1) >> 1) : z >> 1; ix[i] = v; }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
    if (m.ni2) { o += m.ni * 3; const i2 = nv > 65535 ? new Uint32Array(m.ni2) : new Uint16Array(m.ni2); v = 0; for (let i = 0; i < m.ni2; i++) { const z = B[o + i] | B[o + m.ni2 + i] << 8 | B[o + 2 * m.ni2 + i] << 16; v += z & 1 ? -((z + 1) >> 1) : z >> 1; i2[i] = v; } g.userData = { fin: g.index, leger: new THREE.BufferAttribute(i2, 1) }; } r[k] = g;
  }
  return r;
}
// couleur et lumière déjà mêlées, rangées sur un octet par une racine carrée
// genre : 1 = carrosseries et vitres (reflets), 2 = feuillage qui change avec la saison
export const matiere = (o, genre = 0) => { const m = new THREE.MeshBasicMaterial(o); m.onBeforeCompile = s => { ambiant.brancher(s, 1, 0, genre); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lum; varying vec3 vLum;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLum = lum*lum*1.8;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLum;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vLum;'); }; m.customProgramCacheKey = () => 'cuit' + (o.map ? 1 : 0) + genre; return m; };
const peinte = (o, neige = 0, verni = 0, genre = 0) => { const m = new THREE.MeshBasicMaterial(o); m.onBeforeCompile = s => ambiant.brancher(s, neige, verni, genre); m.customProgramCacheKey = () => 'peint' + neige + verni + genre; return m; };

/** Redessine le nom sur la pancarte en bois, à sa place dans la planche d'images. */
function ecrireEnseigne(t, [x, y, w, h], nom) {
  const i = t.image, c = document.createElement('canvas'); c.width = i.naturalWidth || i.width; c.height = i.naturalHeight || i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.clearRect(x, y, w, h);
  let p = 74; const f = () => { g.font = `700 ${p}px Georgia,"DejaVu Serif","Noto Serif",serif`; }; f(); while (g.measureText(nom).width > w - 24 && p > 30) { p -= 2; f(); } while (g.measureText(nom).width > w - 24 && nom.length > 4) nom = nom.replace(/.…?$/, '…');
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [d, s] of [[2, '#ecc48c'], [0, '#2e1608']]) { g.fillStyle = s; g.fillText(nom, x + w / 2 + d, y + h / 2 + d); if (d) { g.lineWidth = 2; g.strokeStyle = s; g.strokeText(nom, x + w / 2 + d, y + h / 2 + d); } }
  t.image = c; t.needsUpdate = true;
}

/** Image prête à l'emploi : décodée à côté, sans figer l'écran, et réduite à « l » points de large sur les téléphones modestes. */
const BITMAP = typeof createImageBitmap === 'function' && /Chrome\/(\d+)/.test(navigator.userAgent) && +RegExp.$1 >= 80;
async function image(u, l = 0) {
  if (BITMAP) try { const r = await fetch(u); if (!r.ok) throw 0; const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (l) { o.resizeWidth = l; o.resizeQuality = 'medium'; } const i = await createImageBitmap(await r.blob(), o), t = new THREE.Texture(i); t.flipY = false; t.needsUpdate = true; t.addEventListener('dispose', () => i.close?.()); return t; } catch { /* on passe par la voie habituelle */ }
  return new Promise((ok, ko) => new THREE.TextureLoader().load(u, ok, undefined, ko));
}
const enHiver = n => n === 'hiver';
export async function construireLocal(base, enseigne, saison = 'auto', niveau = 0) {
  const scene = new THREE.Group(), img = (u, w = 0) => image(base + u, niveau > 1 ? w : 0).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = niveau > 1 ? 4 : 8; return t; }), vieille = u => new Promise((ok, ko) => new THREE.TextureLoader().load(base + u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, ko));
  const [tBois, tSol, tPres, tCarte, tObj, jObj, octets, tSoies, tPoil, tGazon] = await Promise.all([img('decor/bois.webp'), img('decor/sol.webp', 1024), img('decor/pres.webp'), img('decor/carte.webp'), vieille('decor/objets.webp'), fetch(base + 'decor/objets.json').then(r => r.json()), degonfler(base + 'decor/local.bin'), img('decor/soies.webp'), img('decor/poil.webp'), img('decor/gazon.webp')]); tGazon.wrapS = tGazon.wrapT = THREE.RepeatWrapping; tGazon.colorSpace = THREE.NoColorSpace; ambiant.uGazon.value = tGazon; for (const t of [tSoies, tPoil]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (enseigne && enseigne !== 'ACCA MOSSET') ecrireEnseigne(tObj, jObj.o.panneau.r, enseigne); tBois.wrapS = tBois.wrapT = THREE.RepeatWrapping; const G = lireLots(octets);
  let niv = Math.min(3, niveau), foret = null;
  const pose = (g, m) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.layers.set(FIXE); scene.add(o); return o; };
  pose(G.bois, matiere({ map: tBois })); pose(G.uni, matiere({})); const cartes = pose(G.objets, matiere({ map: tObj, alphaTest: .5, side: THREE.DoubleSide, alphaToCoverage: true })); cartes.userData.sansOmbre = true;
  { const g = new THREE.PlaneGeometry(SALLE.L, SALLE.P).rotateX(-Math.PI / 2); pose(g, peinte({ map: tSol }, 0, 1)); }
  const nu = o => { o.userData.sansOmbre = true; return o; }; nu(pose(G.pres, peinte({ map: tPres }, 1, 0, 3))); nu(pose(G.loin, matiere({}, 3))); pose(G.voitures, matiere({}, 1)); foret = new Foret(scene, matiere, FIXE, niv); const congeres = nu(pose(G.neige, matiere({}))), lisse = matiere({ side: THREE.DoubleSide }), soies = matiere({ map: tSoies, side: THREE.DoubleSide }), poil = matiere({ map: tPoil, side: THREE.DoubleSide }); pose(G.trophees, lisse); pose(G.soies, soies); pose(G.poil, poil); nu(pose(G.loinuni, matiere({ side: THREE.DoubleSide }))); 
  const tOmb = toile(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(38,18,8,.75)'); g.addColorStop(.55, 'rgba(38,18,8,.45)'); g.addColorStop(1, 'rgba(38,18,8,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  // la grande table, ses bancs et leurs ombres au sol
  { const T = dresser(), ombre = (x, z, l, p, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tRect, transparent: true, opacity: o, depthWrite: false })); m.layers.set(FIXE); m.position.set(x, .004, z); scene.add(m); }, tRect = toile(128, 64, (c, w, h) => { c.filter = 'blur(7px)'; c.fillStyle = 'rgb(38,18,8)'; c.fillRect(14, 14, w - 28, h - 28); });
    ombre(TABLE.x, TABLE.z + .04, TABLE.l * 1.18, TABLE.p * 1.55, .62); ombre(TABLE.x, TABLE.z - .78, 3.9, .52, .55); for (const s of [1, -1]) ombre(TABLE.x + s * 2.12, TABLE.z + .04, .62, .60, .6); pose(T.bois, matiere({ map: tBois })); pose(T.uni, matiere({})); }
  // lueurs, flammes et fumée
  const tLueur = toile(128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,120,.75)'); g.addColorStop(.35, 'rgba(255,170,80,.28)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const lutin = (t, x, y, z, s, o = {}) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, ...o })); p.position.set(x, y, z); p.scale.setScalar(s); scene.add(p); return p; }, plus = { blending: THREE.AdditiveBlending, opacity: .6 };
  const FEU = [-8.2, -.12, 7.4], POELE = [X - .54, 3.45, 3.05], lueurs = [lutin(tLueur, -1.02, 2.2, -Z + .4, 1.7, plus), lutin(tLueur, X - .7, 1.12, -1.95, 1.0, plus), lutin(tLueur, X - 1.05, .55, 3.05, 1.3, plus), lutin(tLueur, FEU[0], .35, FEU[2], 3.0, { ...plus, depthTest: false })];
  // guirlande : une petite lueur par ampoule, un seul dessin
  const gLamp = new THREE.BufferGeometry(); gLamp.setAttribute('position', new THREE.Float32BufferAttribute(LAMPIONS, 3)); const mLamp = new THREE.PointsMaterial({ map: tLueur, size: .55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 }), guirlande = new THREE.Points(gLamp, mLamp); guirlande.frustumCulled = false; scene.add(guirlande);
  // lueur du poêle qui danse sur le plancher
  const braise = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tLueur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: '#ff9a4a' })); braise.position.set(X - 1.75, .012, 2.75); braise.renderOrder = 2; scene.add(braise);
  const tFlamme = toile(64, 96, c => { const f = (k, a) => { c.fillStyle = a; c.beginPath(); c.moveTo(32, 92 - 84 * k); c.bezierCurveTo(32 + 34 * k, 92 - 44 * k, 32 + 26 * k, 92, 32, 93); c.bezierCurveTo(32 - 26 * k, 92, 32 - 30 * k, 92 - 40 * k, 32, 92 - 84 * k); c.fill(); }; f(1, '#f2701c'); f(.72, '#ffa62e'); f(.42, '#ffe27a'); });
  const flammes = [[0, 0, 1], [.16, .1, .72], [-.17, .06, .68], [.03, -.16, .6]].map(([x, z, s]) => { const p = lutin(tFlamme, FEU[0] + x, FEU[1] + .1, FEU[2] + z, 1); p.center.set(.5, 0); p.userData.s = s; return p; });
  const tFum = toile(64, 64, c => { const g = c.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, 'rgba(245,242,236,.8)'); g.addColorStop(1, 'rgba(245,242,236,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), fumees = [[...POELE, .55], [FEU[0], .9, FEU[2], .8]].flatMap(([x, y, z, s]) => [0, 1, 2, 3].map(i => { const p = lutin(tFum, x, y, z, s); p.userData = { x, y, z, s, k: i / 4 }; return p; }));

  /* ---------- supports de texte : carte, tableau, registre ---------- */
  const plaque = (t, w, h, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), peinte({ map: t })); o.layers.set(FIXE); o.applyMatrix4(m); scene.add(o); return o; };
  const bx = X - .5, bzz = -1.35, tx = CENTRE.x, tz = CENTRE.z, mTab = M(3.7, 1.72, -Z + .068);
  const oCarte = plaque(tCarte, 1.42, .9, M(2.02, 1.7, -Z + .068)); plaque(tCarte, .92, .6, M(X - .058, 1.78, -2.55, 0, -Math.PI / 2)); plaque(tCarte, .74, .5, M(bx - .08, .812, bzz + .05, -Math.PI / 2, 0, Math.PI / 2 - .1));
  let tTab; const oTab = plaque(tTab = toile(768, 560, () => {}), 1.34, .98, mTab);
  function prelevements(liste, bilan) {
    const c = tTab.image.getContext('2d'), w = 768, h = 560; c.fillStyle = '#2f4f43'; c.fillRect(0, 0, w, h); graine = 5; for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .035})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 120, 14 + rnd() * 26, rnd(), 0, 7); c.fill(); }
    c.fillStyle = '#fff6e0'; c.textAlign = 'center'; c.font = '800 74px "Nunito","Trebuchet MS",sans-serif'; c.fillText(bilan ? 'Bilan du jour' : 'Prélèvements', w / 2, 88); c.strokeStyle = 'rgba(255,246,224,.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(90, 112); c.lineTo(w - 90, 116); c.stroke();
    const l = (liste || []).filter(x => x.nombre > 0).slice(0, bilan ? 4 : 5); c.font = '700 60px "Nunito","Trebuchet MS",sans-serif'; if (!l.length) { c.fillStyle = 'rgba(255,246,224,.75)'; c.fillText(bilan ? 'Pas de prélèvement' : 'Aucun pour le moment', w / 2, bilan ? 270 : 320); if (bilan) c.fillText('Belle sortie quand même', w / 2, 350); }
    if (bilan?.texte) { c.strokeStyle = 'rgba(255,246,224,.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(120, h - 92); c.lineTo(w - 120, h - 94); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#ffe3a3'; let p = 50; do c.font = `700 ${p}px "Nunito","Trebuchet MS",sans-serif`; while (c.measureText(bilan.texte).width > w - 80 && (p -= 3) > 24); c.fillText(bilan.texte, w / 2, h - 34); c.font = '700 60px "Nunito","Trebuchet MS",sans-serif'; }
    l.forEach((x, i) => { const y = 192 + i * 82; c.textAlign = 'left'; c.fillStyle = '#fff6e0'; c.fillText(x.espece, 74, y); c.textAlign = 'right'; c.fillStyle = '#ffb35c'; c.fillText(String(x.nombre), w - 80, y); }); tTab.needsUpdate = true;
  }
  prelevements([]);
  const tReg = toile(512, 340, () => {}); plaque(tReg, .6, .4, M(tx, .742, tz + .02, -Math.PI / 2, 0, -.10)); { const m = M(tx, .731, tz + .02, 0, -.10), g = new THREE.Mesh(new THREE.BoxGeometry(.66, .018, .45), peinte({ color: '#8a4329' })); g.layers.set(FIXE); g.applyMatrix4(m); scene.add(g); }
  function registre(signes) {
    const c = tReg.image.getContext('2d'); c.fillStyle = '#fbf5e4'; c.fillRect(0, 0, 512, 340); const g = c.createLinearGradient(216, 0, 296, 0); g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(.5, 'rgba(90,60,30,.5)'); g.addColorStop(1, 'rgba(90,60,30,0)'); c.fillStyle = g; c.fillRect(216, 0, 80, 340); c.strokeStyle = '#b9b7c9'; c.lineWidth = 2; for (let y = 62; y < 330; y += 27) { c.beginPath(); c.moveTo(24, y); c.lineTo(232, y); c.moveTo(280, y); c.lineTo(488, y); c.stroke(); }
    c.fillStyle = '#7a3b26'; c.font = '800 26px sans-serif'; c.fillText('Signatures', 50, 40); graine = 3; c.strokeStyle = '#27408f'; c.lineWidth = 3; for (let i = 0; i < Math.min(signes, 20); i++) { const x = i < 10 ? 34 : 290, y = 56 + (i % 10) * 27; c.beginPath(); c.moveTo(x, y); for (let k = 1; k < 9; k++) c.quadraticCurveTo(x + k * 15 - 8, y - 18 * rnd(), x + k * 15, y - 5 * rnd()); c.stroke(); } tReg.needsUpdate = true;
  }
  registre(0);

  const dehors = new Dehors(scene, matiere, tOmb);

  return { pelages: { soies, poil, lisse },
    scene, carte: oCarte, dehors, peinte,
    /** 0 : tout le détail ; 1 et 2 : décor allégé ; 3 : encore moins d'herbe et de feuilles */
    alleger(n) { niv = dehors.niv = Math.min(3, n); for (const k of ['bois', 'uni', 'voitures', 'poil', 'soies', 'trophees']) if (G[k] && G[k].userData.leger) G[k].setIndex(n ? G[k].userData.leger : G[k].userData.fin); },
    prelevements, registre, tOmb, tLueur,
    zones: {
      carte: { p: new THREE.Vector3(2.02, 1.72, -Z + .1), t: [1.55, 1.05, .3], pin: new THREE.Vector3(1.7, 2.3, -Z + .1), n: 'Carte', halo: [2.5, 1.9] },
      prelevements: { p: new THREE.Vector3(3.72, 1.78, -Z + .1), t: [1.45, 1.1, .3], pin: new THREE.Vector3(3.72, 2.4, -Z + .1), n: 'Prélèvements', halo: [2.4, 2.0] },
      bureau: { p: new THREE.Vector3(bx, .9, bzz), t: [1.0, .8, 1.85], pin: new THREE.Vector3(bx, 1.32, bzz + .1), n: 'Bureau', halo: [1.9, 1.5] },
      registre: { p: new THREE.Vector3(tx, .72, tz), t: [1.1, .4, .75], pin: new THREE.Vector3(tx - .12, .42, tz + .3), n: 'Signatures', halo: [1.5, 1.0] },
      tirage: { p: new THREE.Vector3(tx, .95, tz), t: [.7, .6, .7], pin: new THREE.Vector3(tx, 1.30, tz), n: 'Tirage des parts', halo: [1.5, 1.4], cache: true },
      tableau: { p: new THREE.Vector3(LIT.x, LIT.y + .2, LIT.z), t: [LIT.l, .6, LIT.p + .3], pin: new THREE.Vector3(LIT.x - .2, LIT.y + .15, LIT.z - LIT.p / 2 - .28), n: 'Tableau de chasse', halo: [.01, .01], cache: true },
    },
    animer(t) {
      congeres.visible = ambiant.uNeige.value > .5; foret.feuillage(!enHiver(dehors.n)); // l'hiver, les feuillus n'ont plus que leurs branches
      const f = .5 + .5 * Math.sin(t * 9) * Math.sin(t * 5.3 + 1); const l = 1 + ambiant.lampes * .75; lueurs[0].material.opacity = (.42 + .06 * f) * l; lueurs[1].material.opacity = .4 * l; mLamp.opacity = .20 + .55 * Math.min(1, ambiant.lampes); mLamp.size = .42 + .34 * Math.min(1, ambiant.lampes); lueurs[2].material.opacity = (.35 + .25 * f) * l * (1 + .15 * ambiant.uFeu.value); lueurs[2].scale.setScalar(1.3 + .9 * ambiant.uFeu.value); lueurs[3].material.opacity = (.45 + .25 * f) * l; lueurs[0].scale.setScalar(1.7 * (.6 + .4 * l)); lueurs[3].scale.setScalar(3 * (.6 + .4 * l));
      const dan = .72 + .16 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 2) + .12 * Math.sin(t * 13.7 + Math.sin(t * 2)); braise.material.opacity = dan * (.10 + .34 * Math.min(1, ambiant.lampes) + .22 * ambiant.uFeu.value);
      flammes.forEach((p, i) => { const s = p.userData.s; p.scale.set(s * (.62 + .07 * Math.sin(t * 11 + i * 2)), s * (.95 + .16 * Math.sin(t * 8.3 + i * 1.7) + .08 * Math.sin(t * 17 + i)), 1); });
      for (const p of fumees) { const u = p.userData, k = (t * .16 + u.k) % 1; p.position.set(u.x + k * .45 + Math.sin(k * 6 + u.k * 9) * .1, u.y + k * 1.7, u.z - k * .2); p.scale.setScalar(u.s * (.35 + k * 1.2)); p.material.opacity = .55 * Math.min(1, k * 6) * (1 - k); }
    },
  };
}
