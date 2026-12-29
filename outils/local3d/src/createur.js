// Écran « Mon personnage » : on choisit un des 40 chasseurs sculptés et sa carabine, ou on fait dessiner son portrait d'après une photo. L'aperçu 3D tourne au doigt.
import * as THREE from './vendor/three.module.min.js';
import { Personnages } from './personnages.js';
import { chargerMotifs, lacherMotifs } from './matiere.js';
import { MODELES, RETIRES } from './modeles.js';
import { LUMIERE } from './ambiance.js';
import { chargerGravure, forger, matiereArme, cleArme, photoArme } from './carabines.js';
import { ORIGINE, REGLAGES, lire, ecrire, cle } from './recette.js';
/** téléphone modeste : même personnage, modelé un peu moins fin, pour rester rapide */
const MODESTE = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;

const PROPOSES = Array.from({ length: 40 }, (_, i) => i + 1).filter(n => !RETIRES.includes(n)), ICI = new URL('./', import.meta.url).href, { PI, min, max, tan, exp } = Math;
const SVG = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { tenue: SVG('<path d="M4 15a8 8 0 0 1 16 0"/><path d="M20 15H4"/><path d="M4 15c-1.4 0-2 .8-2 1.6 0 .9.8 1.4 2 1.4h9"/><path d="M12 7V5.6"/>'), annuler: SVG('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), hasard: SVG('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>'), photo: SVG('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>'), vue: SVG('<circle cx="12" cy="7" r="3.4"/><path d="M5 21c0-5 3-8 7-8s7 3 7 8"/>') };
const ONGLETS = [['modele', 'Personnage', []], ['arme', 'Carabine', ['w', 'u', 'v']]];

/** Choix en cours pour un réglage, qu'il vienne du personnage de départ ou d'un changement. -1 : aucun bouton. */
const actuel = (n, r, k) => r[k] != null ? r[k] : k === 'w' ? 0 : r.w ? ORIGINE[r.w][k === 'u' ? 0 : 1] : -1;

/**
 * Ouvre l'écran dans « boite ». o : { avatar, pris: { numéro: prénom }, onGarder(cle), onFermer() }
 * o.selfie, facultatif : { pret, connecte, demander(photo, tenue, { sexe, coiffe }) → { tete }, habiller(boite, tete, { sexe, garder, fermer, refaire }), note: où va la photo }. Il ajoute « Mon portrait d'après photo » ; onGarder(clé, planche).
 * o.dessin : figurine du dessin déjà enregistré.
 * Rend { fermer() }. Lance une erreur si le téléphone n'affiche pas la 3D.
 */
export async function creerCreateur(boite, o) { dispatchEvent(new Event('lc-ranger'));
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
  const vignettes = (delai = 60) => { const s = ++serie; clearTimeout(attente); attente = setTimeout(async () => { for (const im of corps.querySelectorAll('img[data-c]')) { const c = im.dataset.c, q = im.dataset.q; if (im.dataset.f === c) continue; let u = VIG.get(q + c); if (!u && (q === 'a' || q === 'z')) { await new Promise(k => setTimeout(k, 8)); if (mort || s !== serie) return; const [m, b, v] = c.split(',').map(Number); u = photoArme(rendu, { m, b, v }, q === 'z'); VIG.set(q + c, u); } if (!u) { await new Promise(k => setTimeout(k, 16)); if (mort || s !== serie) return; u = ''; if (u) VIG.set(q + c, u); if (VIG.size > 260) VIG.delete(VIG.keys().next().value); } if (mort || s !== serie) return; if (u) { im.src = u; im.dataset.f = c; im.classList.add('ok'); } } }, delai); };
  const pour = k => k === 'w' || !!r.w;
  const essaiArme = (k, i) => { const x = { ...r, [k]: i }; return x.w ? [x.w - 1, x.u ?? ORIGINE[x.w][0], x.v ?? ORIGINE[x.w][1]].join() : ''; };
  let ongletVu = '', cadre = '';
  const dessiner = () => { el.querySelectorAll('[data-o]').forEach(b => { const s = b.dataset.o === onglet; b.classList.toggle('on', s); b.setAttribute('aria-selected', s); }); el.querySelector('[data-a=annuler]').disabled = !pile.length;
    const g = el.querySelector('.pcr-g'); g.textContent = ecrire(n, r) === ini ? 'Garder ce personnage' : 'Enregistrer'; const liste = ONGLETS.find(x => x[0] === onglet)[2].filter(pour), sign = onglet + liste.join();
    if (sign !== cadre) { cadre = sign; corps.innerHTML = onglet === 'modele' ? `${o.selfie ? `<button type="button" class="pcr-se" data-a="selfie">${I.photo}<span><b>${o.dessin ? 'Refaire mon portrait' : 'Mon portrait d’après photo'}</b><small>Flair IA te dessine dans le même style</small></span></button>` : ''}${o.dessin && o.selfie?.habiller ? '<button type="button" class="pcr-se pcr-se2" data-a="tenue">' + I.tenue + '<span><b>L’habiller</b><small>Chapeau, veste, bottes… tu le vois tout de suite</small></span></button>' : ''}${o.dessin ? '<button type="button" class="pcr-l" data-a="oter">Retirer mon portrait</button>' : ''}<p>${o.selfie ? 'Ou choisis' : 'Choisis'} le chasseur qui te ressemble le plus.</p><div class="pcr-m">${PROPOSES.concat(RETIRES.filter(i => i === parseInt(o.avatar, 10))).map(i => { const q = o.pris?.[i], nom = q ? String(q).replace(/[<>&"]/g, '') : ''; return `<button type="button" data-n="${i}" aria-label="Personnage ${i}${nom ? ', aussi pris par ' + nom : ''}"><img src="${ICI}portraits/${String(i).padStart(2, '0')}.webp" alt="" loading="lazy" draggable="false">${nom ? `<small>${nom}</small>` : ''}</button>`; }).join('')}</div>`
      : liste.map(k => { const R = REGLAGES[k]; return `<h4>${R.n}</h4><div class="pcr-i pcr-a${k === 'v' ? ' pcr-z' : ''}">${R.c.map((x, i) => `<button type="button" data-k="${k}" data-i="${i}">${k === 'w' && !i ? '<i aria-hidden="true"></i>' : `<img alt="" data-q="${k === 'v' ? 'z' : 'a'}" draggable="false">`}<small>${x}</small></button>`).join('')}</div>`; }).join(''); if (ongletVu !== onglet) corps.scrollTop = 0; ongletVu = onglet; }
    corps.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n)); corps.querySelectorAll('[data-k]').forEach(b => { const { k, i } = b.dataset, s = actuel(n, r, k) === +i; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); const im = b.querySelector('img'); if (im) im.dataset.c = essaiArme(k, +i); }); };
  const poser = (N, R, geste, delai) => { pile.push([n, r]); if (pile.length > 60) pile.shift(); n = N; r = R; dessiner(); voir(geste); vignettes(delai); };
  const regler = (k, i) => { const x = armeDe({ ...r, [k]: i }); if (ecrire(n, x) !== ecrire(n, r)) poser(n, x, '', 450); };
  const armeDe = ({ w, u, v }) => { const x = {}; if (w) { x.w = w; if (u != null) x.u = u; if (v != null) x.v = v; } return x; };
  const hasard = () => { const de = k => Math.random() * REGLAGES[k].c.length | 0; if (onglet === 'arme') return poser(n, { w: 1 + Math.random() * (REGLAGES.w.c.length - 1) | 0, u: de('u'), v: de('v') }, '', 300); const l = PROPOSES.filter(i => i !== n); poser(l[Math.random() * l.length | 0], armeDe(r), 'saut', 300); };
  const aller = k => { onglet = k; pied = k === 'modele' && pied; if (perso && !!perso.prise !== (k === 'arme')) equiper(perso); if (k === 'arme') { angle = -.12; vit = 0; } dessiner(); vignettes(); };

  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const { a, n: N, k, i, o: O } = b.dataset; if (O) { aller(O); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } else if (N) { if (+N !== n || Object.keys(r).length) poser(+N, armeDe(r), 'salut'); } else if (k) regler(k, +i); else if (a === 'annuler') { const x = pile.pop(); if (x) { [n, r] = x; dessiner(); voir(); vignettes(300); } } else if (a === 'hasard') hasard(); else if (a === 'vue') pied = !pied; else if (a === 'selfie') ouvrirSelfie(); else if (a === 'tenue') ouvrirTenue(); else if (a === 'oter') o.onOter?.(); else if (a === 'garder') o.onGarder?.(ecrire(n, r)); });

  /* ---- son portrait d'après une photo ---- */
  let calque = null, occupe = false; const T = 512;
  const fermerSelfie = () => { calque?.remove(); calque = null; };
  const lirePhoto = async f => { const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; await im.decode(); const k = min(1, 1600 / max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } };
  const choisirPhoto = camera => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (camera) i.setAttribute('capture', 'user'); i.style.display = 'none'; calque.append(i); i.onchange = () => { const f = i.files?.[0]; i.remove(); ok(f || null); }; i.click(); });
  /** Tenue demandée : le personnage choisi, en pied, sur le même fond que le dessin. */
  const tenue = async () => { const im = new Image(); im.src = `${ICI}figurines/${String(n).padStart(2, '0')}.webp`; await im.decode(); const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = T; x.fillStyle = '#c4c6cb'; x.fillRect(0, 0, T, T); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, T, T); return c.toDataURL('image/jpeg', .92); };
  function ouvrirSelfie(message = '') {
    if (occupe) return; fermerSelfie(); let sexe = MODELES[n].sexe === 'f' ? 'f' : 'h', photo = null; const v = { x: 0, y: 0, k: 1 }; calque = document.createElement('div'); calque.className = 'pcr-s pcr-s2';
    if (!o.selfie.pret) { calque.innerHTML = `<h4>Mon portrait d’après photo</h4><p>${o.selfie.connecte ? 'Le dessin d’après photo n’est pas disponible pour l’instant (réseau ?). Réessaie plus tard, ou choisis un chasseur dans la liste.' : 'Pour ce dessin, connecte-toi avec ton adresse mail et ton code. En attendant, tu peux choisir un chasseur dans la liste.'}</p><button type="button" class="pcr-g pcr-g2" data-c="non">D’accord</button>`; calque.onclick = e => { if (e.target.closest('[data-c]')) { e.stopPropagation(); fermerSelfie(); } }; el.append(calque); return; }
    calque.innerHTML = `<p class="pcr-er" role="alert"${message ? '' : ' hidden'}></p><div class="pcr-sa"><h4>Mon portrait d’après photo</h4><ul><li>De face, le visage bien éclairé</li><li>Sans casquette ni lunettes de soleil</li><li>Ensuite, tu l’habilles comme tu veux : chapeau, veste, bottes…</li></ul></div><div class="pcr-sr" hidden><canvas width="${T}" height="${T}" aria-label="Ta photo, à déplacer avec le doigt"></canvas><i></i></div><label class="pcr-sz" hidden><span>Place ton visage dans le rond</span><input type="range" min="0" max="100" value="0" aria-label="Agrandir la photo"></label><div class="pcr-t"><button type="button" data-s="h">Homme</button><button type="button" data-s="f">Femme</button></div><button type="button" class="pcr-g" data-c="go" hidden>Dessiner mon portrait</button><button type="button" class="pcr-g" data-c="cam">Prendre ma photo</button><button type="button" class="pcr-g pcr-g2" data-c="img">Choisir une photo</button><small>${o.selfie.note || ''}</small><button type="button" class="pcr-l" data-c="non">Annuler</button>`;
    const q = s => calque.querySelector(s), cp = q('.pcr-sr canvas'), x = cp.getContext('2d'), zoom = q('.pcr-sz input'); q('.pcr-er').textContent = message;
    const genre = () => calque.querySelectorAll('[data-s]').forEach(b => { const on = b.dataset.s === sexe; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); genre(); el.append(calque);
    const cadrer = () => { const b = T / min(photo.width, photo.height), k = b * v.k, w = photo.width * k, h = photo.height * k; v.x = min(0, max(T - w, v.x)); v.y = min(0, max(T - h, v.y)); x.fillStyle = '#ddd'; x.fillRect(0, 0, T, T); x.imageSmoothingQuality = 'high'; x.drawImage(photo, v.x, v.y, w, h); };
    zoom.oninput = () => { const k = 1 + zoom.value / 100 * 3, f = k / v.k; v.x = T / 2 - (T / 2 - v.x) * f; v.y = T / 2 - (T / 2 - v.y) * f; v.k = k; cadrer(); };
    let pr = null; cp.onpointerdown = e => { pr = [e.clientX, e.clientY]; try { cp.setPointerCapture(e.pointerId); } catch { /* sans gravité */ } }; cp.onpointermove = e => { if (!pr) return; const k = T / cp.clientWidth; v.x += (e.clientX - pr[0]) * k; v.y += (e.clientY - pr[1]) * k; pr = [e.clientX, e.clientY]; cadrer(); }; cp.onpointerup = cp.onpointercancel = () => { pr = null; };
    calque.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.s) { sexe = b.dataset.s; return genre(); } const c = b.dataset.c; if (c === 'non') return fermerSelfie(); if (c === 'go') return photo && lancer(cp.toDataURL('image/jpeg', .9), sexe);
      const f = await choisirPhoto(c === 'cam'); if (!f || !calque) return; try { photo = await lirePhoto(f); } catch { q('.pcr-er').hidden = false; q('.pcr-er').textContent = 'Cette photo ne s’ouvre pas. Essaie avec une autre.'; return; }
      v.k = 1; zoom.value = 0; const k = T / min(photo.width, photo.height); v.x = (T - photo.width * k) / 2; v.y = (T - photo.height * k) * .35; cadrer(); q('.pcr-er').hidden = true; for (const [a, h] of [['.pcr-sa', true], ['.pcr-sr', false], ['.pcr-sz', false], ['[data-c=go]', false]]) q(a).hidden = h; for (const a of ['cam', 'img']) q(`[data-c=${a}]`).classList.add('pcr-g2'); q('[data-c=cam]').textContent = 'Reprendre la photo'; calque.scrollTop = 0; });
  }
  /* ---- v565 : l'habillage en direct, dessiné par l'appli (o.selfie.habiller) ; tete = la tête qu'on vient de dessiner, rien = le portrait déjà gardé ---- */
  async function ouvrirTenue(tete) {
    if (occupe) return; if (!calque) { calque = document.createElement('div'); el.append(calque); } calque.className = 'pcr-s pcr-s2 hab'; calque.innerHTML = '<div class="pcr-w"><i></i><b role="status">Ton personnage arrive…</b></div>'; const k = calque;
    try { await o.selfie.habiller(k, tete || null, { sexe: MODELES[n].sexe === 'f' ? 'f' : 'h', garder: (planche, choix, t) => o.onGarder?.(ecrire(n, armeDe(r)), planche, choix, t), fermer: fermerSelfie, refaire: () => ouvrirSelfie() }); } catch (e) { console.warn('habits', e); if (!mort && calque === k) ouvrirSelfie(/illisible|introuvable/.test(e?.message || '') ? 'Ton portrait n’a pas pu être relu. Refais-le avec une photo.' : 'Les habits ne sont pas arrivés (réseau ?). Réessaie dans un moment.'); }
  }
  async function lancer(photo, sexe) {
    if (occupe) return; occupe = true; calque.innerHTML = '<div class="pcr-w"><i></i><b role="status">Flair IA dessine ton portrait…</b><small>Environ une demi-minute. Garde l’appli ouverte.</small></div>';
    try { const R = await o.selfie.demander(photo, await tenue(), { sexe, coiffe: false }); if (mort) return; occupe = false; ouvrirTenue(R.tete); } catch (e) { if (mort) return; occupe = false; ouvrirSelfie(/fond|illisible|introuvable/.test(e?.message || '') ? 'Le dessin est raté cette fois. Recommence, avec une photo bien de face.' : e?.message || 'Ça n’a pas marché cette fois. Vérifie le réseau et réessaie.'); console.warn('dessin', e); } finally { occupe = false; }
  }
  cv.addEventListener('pointerdown', e => { tir = { x: e.clientX, a: angle, d: e.clientX, t: e.timeStamp }; vit = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* sans gravité */ } });
  cv.addEventListener('pointermove', e => { if (!tir) return; angle = tir.a + (e.clientX - tir.x) * .011; const d = max(1, e.timeStamp - tir.t); vit = (e.clientX - tir.d) * .011 / d * 1000; tir.d = e.clientX; tir.t = e.timeStamp; });
  const lache = () => { tir = null; vit = max(-6, min(6, vit)); }; cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!mort) o.onPerdu?.(); });
  dessiner(); taille(); await Promise.all([chargerMotifs(ICI), chargerGravure()]); await voir('salut'); if (perso) { vue.h = .74; vue.y = H - .255; } raf = requestAnimationFrame(image); vignettes(400);
  return { fermer() { if (mort) return; mort = true; cancelAnimationFrame(raf); clearTimeout(attente); ro.disconnect(); perso?.liberer(); gArme?.dispose(); mArme.dispose(); P.vider(); lacherMotifs(); rendu.dispose(); rendu.forceContextLoss(); el.remove(); }, change: () => ecrire(n, r) !== ini, get choix() { return ecrire(n, r); }, voir, image: px => P.portrait(ecrire(n, r), px, false, 1.4) };
}

/** v548 : le même personnage qui réagit : [content, en place], en images prêtes. */
export async function gestes(c, px = 360) { const k = cle(c); if (!k) return null; dispatchEvent(new Event('lc-ranger'));
  await chargerMotifs(ICI); const cv = document.createElement('canvas'), rendu = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'low-power' }); rendu.toneMapping = THREE.NoToneMapping; LUMIERE.value.set(1, 1, 1); const P = new Personnages(ICI, rendu);
  try { const L = []; for (const g of ['content', 'place']) L.push(await P.portrait(k, px, true, MODESTE ? .95 : 1.4, g)); if (rendu.getContext().isContextLost()) throw new Error('3D perdue'); return L; } finally { P.vider(); lacherMotifs(); rendu.dispose(); rendu.forceContextLoss(); }
}

/** Portrait et figurine d'un personnage personnalisé, pour la carte et les listes : [[portrait, figurine], …] en images prêtes. */
export async function fabriquer(cles, onFait) { dispatchEvent(new Event('lc-ranger'));
  await chargerMotifs(ICI); const cv = document.createElement('canvas'), rendu = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'low-power' }); rendu.toneMapping = THREE.NoToneMapping; LUMIERE.value.set(1, 1, 1); const P = new Personnages(ICI, rendu);
  try { for (const c of cles) { const k = cle(c); if (!k) continue; const a = await P.portrait(k, 256, false, MODESTE ? .95 : 1.4), b = await P.portrait(k, 400, true, MODESTE ? .95 : 1.4); if (rendu.getContext().isContextLost()) throw new Error('3D perdue'); if (await onFait(c, a, b) === false) break; await new Promise(ok => setTimeout(ok, 60)); } } finally { P.vider(); lacherMotifs(); rendu.dispose(); rendu.forceContextLoss(); }
}
