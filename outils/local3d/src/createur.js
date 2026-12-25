// Écran « Mon personnage » : un des 40 comme point de départ, puis quelques réglages. L'aperçu 3D tourne au doigt.
import * as THREE from './vendor/three.module.min.js';
import { Personnages } from './personnages.js';
import { chargerMotifs, lacherMotifs } from './matiere.js';
import { MODELES } from './modeles.js';
import { LUMIERE } from './ambiance.js';
import { chargerGravure, forger, matiereArme, cleArme, photoArme } from './carabines.js';
import { ORIGINE, REGLAGES, TISSUS, COUL_PEAU, COUL_POIL, COUL_YEUX, lire, ecrire, cle, modele } from './recette.js';
/** téléphone modeste : même personnage, modelé un peu moins fin, pour rester rapide */
const MODESTE = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;

const TOUS = Array.from({ length: 40 }, (_, i) => i + 1), ICI = new URL('./', import.meta.url).href, { PI, min, max, tan, exp } = Math;
const SVG = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { annuler: SVG('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), hasard: SVG('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>'), vue: SVG('<circle cx="12" cy="7" r="3.4"/><path d="M5 21c0-5 3-8 7-8s7 3 7 8"/>') };
/* pastilles de couleur */
const PEAUX = ['#f6cfb4', '#f0b899', '#e3a981', '#cf9266', '#a5683f', '#7c4a2d', '#553222'], POILS = ['#26201f', '#4a2f20', '#744a2a', '#a4713f', '#dcb55f', '#b8552a', '#9b9b98', '#eeece6'];
const PANTS = ['#4a6a8c', '#5d6440', '#857850', '#b6a27a', '#6b4c30', '#4c5a55'];
const CAMO = 'radial-gradient(circle at 30% 30%,#8b8a5a 0 22%,transparent 23%),radial-gradient(circle at 72% 42%,#3c4428 0 20%,transparent 21%),radial-gradient(circle at 42% 78%,#a59b72 0 18%,transparent 19%),#5e6a3c', ROSEAU = 'repeating-linear-gradient(62deg,#6f6242 0 3px,#a4926a 3px 5px,#4c4730 5px 9px)';
const CARRO = (a, b) => `repeating-linear-gradient(0deg,${b}aa 0 5px,transparent 5px 11px),repeating-linear-gradient(90deg,${b}aa 0 5px,transparent 5px 11px),${a}`;
const FONDS = TISSUS.map(([, c], i) => typeof c === 'string' ? c : [CAMO, ROSEAU, CARRO('#b3282a', '#2d1719'), CARRO('#a9824f', '#3d2b1e'), CARRO('#d5cdbb', '#4d463c')][i - 10]);
const PASTILLES = { p: PEAUX, y: COUL_YEUX, q: POILS, g: FONDS, t: FONDS, j: PANTS.concat(CAMO, ROSEAU), P: POILS, O: REGLAGES.O.v, C: REGLAGES.C.v, Q: REGLAGES.Q.v, V: REGLAGES.V.v.slice(0, 7).concat(CAMO), u: [...[['#7d4a28', '#4c2814'], ['#c98a4a', '#9a5f2a'], ['#4d2917', '#24110a']].map(([a, b]) => `repeating-linear-gradient(74deg,${b}66 0 2px,transparent 2px 6px,${b}44 6px 7px,transparent 7px 11px),${a}`), '#2a2b2d', '#5a6238', CAMO] };
const ONGLETS = [['modele', 'Modèle', []], ['visage', 'Visage', ['p', 'm', 'o', 'E', 'y', 'S', 'N', 'M', 'r']], ['cheveux', 'Cheveux', ['c', 'k', 'q', 'b', 'P', 'K']], ['tete', 'Coiffe', ['f', 'g', 'l', 'O', 'a']], ['tenue', 'Tenue', ['h', 't', 'i', 'V', 'j', 'D', 'C', 's', 'T']], ['equip', 'Équipement', ['Z', 'Q', 'X', 'B', 'G']], ['arme', 'Carabine', ['w', 'u', 'v']]];
/* cadrage des petites images : buste pour les vêtements ; la coupe se montre sans coiffe */
const BUSTE = { h: 1, i: 1, s: 2, o: 3, y: 3, N: 3, S: 3, E: 3, M: 3, D: 4, Z: 1, X: 1, B: 5 }, TEXTE = 'raTKG';

/** Choix en cours pour un réglage, qu'il vienne du personnage de départ ou d'un changement. -1 : aucun bouton. */
function actuel(n, r, k) {
  if (r[k] != null) return r[k]; if (k === 'w') return 0; if (k === 'u' || k === 'v') return r.w ? ORIGINE[r.w][k === 'u' ? 0 : 1] : -1; const v = modele(ecrire(n, r)), b = MODELES[n], i = (l, x) => l.indexOf(x);
  if (k === 'p') return i(COUL_PEAU, v.peau); if (k === 'q') return i(COUL_POIL, v.poil); if (k === 'y') return i(COUL_YEUX, v.yeux); if (k === 'r') return v.age ? 2 : min(2, v.rides || 0); if (k === 's') return v.ventre > .4 ? 3 : v.carrure > 1.06 ? 2 : v.carrure < .96 ? 0 : 1;
  if (k === 'N') return i(REGLAGES.N.v, v.nez); if (k === 'D') return i(REGLAGES.D.v, v.chaussure || 'basse'); if (k === 'M') return (v.taches ? 1 : 0) + (v.grain ? 2 : 0); if (k === 'K') return v.boucles ? 1 : 0; if (k === 'P') return i(COUL_POIL, v.poil); if (k === 'O') return i(REGLAGES.O.v, v.monture || '#1f1f22');
  if (k === 'T') return v.taille < .965 ? 0 : v.taille > 1.025 ? 2 : 1; if (k === 'Z') return v.cou || 0; if (k === 'X') return v.jumelles ? v.radio ? 4 : 1 : v.radio ? 2 : v.trompe ? 3 : 0; if (k === 'B') return (v.sac ? 1 : 0) + (v.ceinture ? 2 : 0); if (k === 'G') return v.gants ? 1 : v.montre ? 3 : 0;
  if (k === 'E') return v.grandsYeux || v.paupiere || v.inclinaison ? -1 : 0; if (k === 'V') return v.gilet === 'fluo' ? 0 : -1; if (k === 'Q') return i(REGLAGES.Q.v, v.cCou);
  if ('gtjSC'.includes(k)) return -1; const c = { m: 'forme', o: 'bouche', l: 'lunettes', c: 'coupe', k: 'coupe', b: 'barbe', f: 'coiffe', a: 'casque', h: 'haut', i: 'gilet' }[k]; if (k === 'a') return b.casque ? 1 : 0;
  return i(REGLAGES[k].v, v[c] || (k === 'b' ? 'aucune' : '')); }

/**
 * Ouvre l'écran dans « boite ». o : { avatar, pris: { numéro: prénom }, onGarder(cle), onFermer() }
 * Rend { fermer() }. Lance une erreur si le téléphone n'affiche pas la 3D.
 */
export async function creerCreateur(boite, o) {
  const dep = lire(o.avatar) || { n: 1, r: {} }; let { n } = dep, r = { ...dep.r }, onglet = o.onglet || 'modele', mort = false; const pile = [], ini = ecrire(n, r);
  const el = document.createElement('div'); el.className = 'pcr';
  el.innerHTML = `<div class="pcr-v"><canvas aria-label="Aperçu du personnage, à tourner avec le doigt"></canvas><div class="pcr-b"><button type="button" data-a="annuler" aria-label="Annuler le dernier changement">${I.annuler}</button><button type="button" data-a="hasard" aria-label="Au hasard">${I.hasard}</button><button type="button" data-a="vue" aria-label="Voir en entier ou de près">${I.vue}</button></div><i class="pcr-at">Chargement…</i></div><div class="pcr-o" role="tablist">${ONGLETS.map(([k, t]) => `<button type="button" role="tab" data-o="${k}">${t}</button>`).join('')}</div><div class="pcr-c"></div><div class="pcr-f"><button type="button" class="pcr-g" data-a="garder">Enregistrer</button></div>`;
  const cv = el.querySelector('canvas'), corps = el.querySelector('.pcr-c'), at = el.querySelector('.pcr-at'), rendu = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  rendu.setClearColor(0, 0); rendu.toneMapping = THREE.NoToneMapping; boite.replaceChildren(el); LUMIERE.value.set(1, 1, 1); const P = new Personnages(ICI, rendu), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18, 1, .3, 30);
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createRadialGradient(64, 64, 6, 64, 64, 62); d.addColorStop(0, 'rgba(40,34,22,.42)'); d.addColorStop(1, 'rgba(40,34,22,0)'); x.fillStyle = d; x.fillRect(0, 0, 128, 128); const s = new THREE.Mesh(new THREE.PlaneGeometry(1, .8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.rotation.x = -PI / 2; s.position.y = .002; scene.add(s); }

  /* ---- aperçu ---- */
  let perso = null, tour = 0, angle = -.28, vit = 0, pied = false, tir = null, raf = 0, der = 0, t = 0, H = 1.6; const vue = { h: .8, y: 1.35 };
  const taille = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; rendu.setPixelRatio(min(2, devicePixelRatio || 1)); rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }, ro = new ResizeObserver(taille); ro.observe(cv);
  const image = m => { if (mort) return; raf = requestAnimationFrame(image); if (document.hidden || m - der < 15) return; const dt = min(.05, (m - der) / 1000); der = m; t += dt; if (!tir) { angle += vit * dt; vit *= exp(-dt * 4); }
    const k = 1 - exp(-dt * 7), arme = onglet === 'arme' && !pied && perso?.prise, vh = pied ? H + .16 : arme ? 1.12 : .74, vy = pied ? H / 2 + .01 : arme ? 1.045 * (perso.v.taille || 1) : H - .255; vue.h += (vh - vue.h) * k; vue.y += (vy - vue.y) * k; const d = vue.h / 2 / tan(cam.fov * PI / 360) * max(1, .92 / cam.aspect); cam.position.set(0, vue.y + d * .07, d); cam.lookAt(0, vue.y, 0);
    if (perso) { perso.groupe.rotation.y = angle; perso.animer(dt, t, 0); } rendu.render(scene, cam); };
  /* carabine : dans les mains quand on la choisit, dans le dos sinon */
  const mArme = matiereArme(); let gArme = null, cArme = '';
  const equiper = p => { const a = p?.v.arme; if (!p) return; if (!a) return p.porterArme(null); const c = cleArme(a); if (c !== cArme) { gArme?.dispose(); gArme = forger(a, MODESTE ? .7 : 1); cArme = c; } onglet === 'arme' ? p.tenirArme(gArme, mArme, a) : p.porterArme(gArme, mArme); };
  /** Change l'aperçu ; si on touche plusieurs boutons à la suite, seul le dernier compte. */
  const voir = async geste => { const j = ++tour, c = ecrire(n, r); const p = await P.creer(c, MODESTE ? .95 : 1.3); if (mort || j !== tour) return p.liberer(); if (perso) { scene.remove(perso.groupe); p.phase = perso.phase; p.cligne = perso.cligne; perso.liberer(); } equiper(p); perso = p; H = p.hauteur; scene.add(p.groupe); at.hidden = true; if (geste) p.jouer(geste, 1.1); };

  /* ---- petites images, une à une, une fois l'aperçu prêt ---- */
  const VIG = new Map(); let serie = 0, attente = 0;
  const vignettes = (delai = 60) => { const s = ++serie; clearTimeout(attente); attente = setTimeout(async () => { for (const im of corps.querySelectorAll('img[data-c]')) { const c = im.dataset.c, q = im.dataset.q; if (im.dataset.f === c) continue; let u = VIG.get(q + c); if (!u && (q === 'a' || q === 'z')) { await new Promise(k => setTimeout(k, 8)); if (mort || s !== serie) return; const [m, b, v] = c.split(',').map(Number); u = photoArme(rendu, { m, b, v }, q === 'z'); VIG.set(q + c, u); } if (!u) { await new Promise(k => setTimeout(k, 16)); if (mort || s !== serie) return; u = await P.portrait(+c || c, 116, [false, 'buste', true, 'visage', 'pieds', 'dos'][q], .5).catch(() => ''); if (u) VIG.set(q + c, u); if (VIG.size > 260) VIG.delete(VIG.keys().next().value); } if (mort || s !== serie) return; if (u) { im.src = u; im.dataset.f = c; im.classList.add('ok'); } } }, delai); };
  const ATTACHE = { g: 'coiffe', P: 'barbe', O: 'lunettes', V: 'gilet', Q: 'cou' }, utile = x => x && x !== 'aucune' && x !== 'aucun';
  const pour = k => { const R = REGLAGES[k]; return (!R.pour || R.pour === MODELES[n].sexe) && (k !== 'u' && k !== 'v' || r.w) && !(ATTACHE[k] && !utile(modele(ecrire(n, r))[ATTACHE[k]])); };
  const essaiArme = (k, i) => { const x = { ...r, [k]: i }; return x.w ? [x.w - 1, x.u ?? ORIGINE[x.w][0], x.v ?? ORIGINE[x.w][1]].join() : ''; };
  const essai = (k, i) => { const x = { ...r, [k]: i }; if (k === 'c' || k === 'k') { x.f = 0; x.a = 0; } if (k === 'h' && x.i == null && modele(ecrire(n, r)).gilet) x.i = 0; if ('bmoNSEM'.includes(k)) x.a = 0; if (k === 'S' || k === 'E') x.l = 0; if (k === 'X') x.Z = 0; return cle(ecrire(n, x)); };
  let ongletVu = '', cadre = '';
  const dessiner = () => { el.querySelectorAll('[data-o]').forEach(b => { const s = b.dataset.o === onglet; b.classList.toggle('on', s); b.setAttribute('aria-selected', s); }); el.querySelector('[data-a=annuler]').disabled = !pile.length;
    const g = el.querySelector('.pcr-g'); g.textContent = ecrire(n, r) === ini ? 'Garder ce personnage' : 'Enregistrer'; const liste = ONGLETS.find(x => x[0] === onglet)[2].filter(pour), sign = onglet + liste.join() + (onglet === 'modele' ? '' : n); 
    if (sign !== cadre) { cadre = sign; corps.innerHTML = onglet === 'modele' ? `<p>Choisis le plus ressemblant, puis change ce que tu veux dans les autres onglets.</p><div class="pcr-m">${TOUS.map(i => { const q = o.pris?.[i], nom = q ? String(q).replace(/[<>&"]/g, '') : ''; return `<button type="button" data-n="${i}" aria-label="Personnage ${i}${nom ? ', aussi pris par ' + nom : ''}"><img src="${ICI}portraits/${String(i).padStart(2, '0')}.webp" alt="" loading="lazy" draggable="false">${nom ? `<small>${nom}</small>` : ''}</button>`; }).join('')}</div>`
      : liste.map(k => { const R = REGLAGES[k], C = PASTILLES[k]; return `<h4>${R.n}</h4>` + (k === 'w' || k === 'v' ? `<div class="pcr-i pcr-a${k === 'v' ? ' pcr-z' : ''}">${R.c.map((x, i) => `<button type="button" data-k="${k}" data-i="${i}">${k === 'w' && !i ? '<i aria-hidden="true"></i>' : `<img alt="" data-q="${k === 'v' ? 'z' : 'a'}" draggable="false">`}<small>${x}</small></button>`).join('')}</div>` : `<div class="${C ? 'pcr-p' : TEXTE.includes(k) ? 'pcr-t' : 'pcr-i'}">${R.c.map((x, i) => C ? `<button type="button" data-k="${k}" data-i="${i}" style="background:${C[i]}" aria-label="${x}" title="${x}"></button>` : TEXTE.includes(k) ? `<button type="button" data-k="${k}" data-i="${i}">${x}</button>` : `<button type="button" data-k="${k}" data-i="${i}"><img alt="" data-q="${BUSTE[k] || 0}" draggable="false"><small>${x}</small></button>`).join('')}</div>`); }).join(''); if (ongletVu !== onglet) corps.scrollTop = 0; ongletVu = onglet; }
    corps.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n)); const A = {}; corps.querySelectorAll('[data-k]').forEach(b => { const { k, i } = b.dataset; if (A[k] == null) A[k] = actuel(n, r, k); const s = A[k] === +i; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); const im = b.querySelector('img'); if (im) im.dataset.c = k === 'w' || k === 'v' ? essaiArme(k, +i) : essai(k, +i); }); };
  const poser = (N, R, geste, delai) => { pile.push([n, r]); if (pile.length > 60) pile.shift(); n = N; r = R; dessiner(); voir(geste); vignettes(delai); };
  const regler = (k, i) => { const x = { ...r }; delete x[k]; if (actuel(n, x, k) !== i) x[k] = i; if (k === 'f') delete x.g; if (k === 'h') delete x.t; if (k === 'i') delete x.V; if (k === 'D') delete x.C; if (k === 'b') { if (!i) delete x.P; } if (k === 'l' && !i) delete x.O; if (k === 'Z' && !i) delete x.Q; if (!x.w) { delete x.u; delete x.v; } if (cle(ecrire(n, x)) === ecrire(n, r)) return; pied = 'htijsVDCTXBGZQ'.includes(k) ? pied || 'DCTB'.includes(k) : false; if (k === 'B' && i & 1) angle = 2.5; else if (onglet === 'equip' && Math.cos(angle) < 0) angle = -.28; poser(n, x, k === 'o' ? 'oui' : '', 450); };
  const armeDe = ({ w, u, v }) => { const x = {}; if (w) { x.w = w; if (u != null) x.u = u; if (v != null) x.v = v; } return x; };
  const hasard = () => { const de = k => Math.random() * REGLAGES[k].c.length | 0; if (onglet === 'arme') { const { w, u, v, ...x } = r; return poser(n, { ...x, w: 1 + Math.random() * (REGLAGES.w.c.length - 1) | 0, u: de('u'), v: de('v') }, '', 300); } const a = l => l[Math.random() * l.length | 0], N = a(TOUS), x = {}, f = MODELES[N].sexe === 'f'; for (const k of [f ? 'k' : 'c', 'q', 'y', 'o', 'l', 'f', 'h', 'i', 'j', 'N', 'S', 'E', 'Z', 'Q', 'X', 'D', 'C'].concat(f ? [] : 'b')) if (Math.random() < .5) x[k] = Math.random() * REGLAGES[k].c.length | 0; if (x.l && Math.random() < .5) delete x.l; if (x.q != null && (MODELES[N].age || x.q > 5)) delete x.q; poser(N, { ...x, ...armeDe(r) }, 'saut', 300); };
  const aller = k => { onglet = k; pied = k === 'tenue' || k === 'equip' || k === 'modele' && pied; if (perso && !!perso.prise !== (k === 'arme')) equiper(perso); if (k === 'arme') { angle = -.12; vit = 0; } dessiner(); vignettes(); };

  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const { a, n: N, k, i, o: O } = b.dataset; if (O) { aller(O); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } else if (N) { if (+N !== n || Object.keys(r).length) poser(+N, armeDe(r), 'salut'); } else if (k) regler(k, +i); else if (a === 'annuler') { const x = pile.pop(); if (x) { [n, r] = x; dessiner(); voir(); vignettes(300); } } else if (a === 'hasard') hasard(); else if (a === 'vue') pied = !pied; else if (a === 'garder') o.onGarder?.(ecrire(n, r)); });
  cv.addEventListener('pointerdown', e => { tir = { x: e.clientX, a: angle, d: e.clientX, t: e.timeStamp }; vit = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* sans gravité */ } });
  cv.addEventListener('pointermove', e => { if (!tir) return; angle = tir.a + (e.clientX - tir.x) * .011; const d = max(1, e.timeStamp - tir.t); vit = (e.clientX - tir.d) * .011 / d * 1000; tir.d = e.clientX; tir.t = e.timeStamp; });
  const lache = () => { tir = null; vit = max(-6, min(6, vit)); }; cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!mort) o.onPerdu?.(); });
  dessiner(); taille(); await Promise.all([chargerMotifs(ICI), chargerGravure()]); await voir('salut'); if (perso) { vue.h = .74; vue.y = H - .255; } raf = requestAnimationFrame(image); vignettes(400);
  return { fermer() { if (mort) return; mort = true; cancelAnimationFrame(raf); clearTimeout(attente); ro.disconnect(); perso?.liberer(); gArme?.dispose(); mArme.dispose(); P.vider(); lacherMotifs(); rendu.dispose(); rendu.forceContextLoss(); el.remove(); }, change: () => ecrire(n, r) !== ini, get choix() { return ecrire(n, r); }, voir };
}

/** Portrait et figurine d'un personnage personnalisé, pour la carte et les listes : [[portrait, figurine], …] en images prêtes. */
export async function fabriquer(cles, onFait) {
  await chargerMotifs(ICI); const cv = document.createElement('canvas'), rendu = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'low-power' }); rendu.toneMapping = THREE.NoToneMapping; LUMIERE.value.set(1, 1, 1); const P = new Personnages(ICI, rendu);
  try { for (const c of cles) { const k = cle(c); if (!k) continue; const a = await P.portrait(k, 256, false, MODESTE ? .95 : 1.4), b = await P.portrait(k, 400, true, MODESTE ? .95 : 1.4); if (rendu.getContext().isContextLost()) throw new Error('3D perdue'); if (await onFait(c, a, b) === false) break; await new Promise(ok => setTimeout(ok, 60)); } } finally { P.vider(); lacherMotifs(); rendu.dispose(); rendu.forceContextLoss(); }
}
