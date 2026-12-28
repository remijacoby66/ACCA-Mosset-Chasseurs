// D'une photo à un personnage. Trois étapes : le téléphone mesure le visage, l'IA reconnaît la coupe, la barbe et les lunettes, puis elle compare le résultat à la photo et corrige.
import { REGLAGES, COUL_PEAU, COUL_POIL } from './recette.js';
import { MODELES, teintes } from './modeles.js';
import { MESURES } from './fin.js';
import { mesurer, doser, deviner, versLab, versHex } from './mesure.js';

const borne = (x, a, b) => Math.min(b, Math.max(a, x)), sansAccent = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Ce que l'IA doit reconnaître : [nom dans sa réponse, réglage, ce qu'il faut regarder]. */
const CHOIX = sexe => [
  ['peau', 'p', 'teint réel de la personne, sans te laisser tromper par une photo sombre ou un flash'],
  sexe === 'f' ? ['coupe', 'k', 'Longue = longs et lisses ; Ondulée = longs avec des vagues ; Carré = coupés à la mâchoire ; Queue, Chignon, Chignon bas = attachés ; À frange = frange sur le front ; Garçonne = très courts'] : ['coupe', 'c', 'Courte = courts et peignés ; Petite frange = courts, couchés vers l’avant sur le front ; Mèche = volume relevé au-dessus du front ; En épis = dressés en pointes ; Raie = raie nette sur le côté, coiffure classique ; Dégarnie = front et golfes très dégagés, cheveux sur les côtés ; Rasée = tondus très court ; Chauve = aucun cheveu ; En arrière = plaqués vers l’arrière ; Mi-longue = raides jusqu’à la mâchoire ; Longue ondulée = ondulés ou bouclés, jusqu’à la mâchoire, au cou ou plus ; Bouclée = courts et bouclés ; Crépue = courts et crépus'],
  ['cheveux', 'q', 'couleur dominante des cheveux ; poivre et sel = Gris'],
  ...(sexe === 'f' ? [] : [['barbe', 'b', 'De 3 jours = ombre ou poils très courts ; Taillée = barbe courte et nette, plus sombre sous la mâchoire, on devine la peau ; Courte = barbe complète bien couvrante ; Fournie = barbe complète épaisse ; Longue = dépasse nettement le menton ; Bouc = menton et moustache seulement ; Collier = sans moustache'], ['couleur_barbe', 'P', 'souvent plus grise ou plus rousse que les cheveux']]),
  ['lunettes', 'l', 'Aviateur et De soleil ont des verres foncés'], ['couleur_lunettes', 'O', 'couleur de la monture'],
  ['coiffe', 'f', 'chapeau ou casquette porté sur la photo'], ['age', 'r', 'Jeune = moins de 30 ans ; Adulte = 30 à 55 ans, petites rides ; Ancien = plus de 55 ans, rides marquées'],
  ['yeux', 'y', 'couleur de l’iris'], ['particularites', 'M', 'seulement si c’est bien visible'], ['expression', 'o', 'Grand sourire = on voit les dents'], ['carrure', 's', 'd’après le visage, le cou et les épaules'],
];
/** Ce que l'IA juge mieux qu'une mesure, de -1 à 1. */
const JUGE = [['vj', 'joues'], ['se', 'epaisseur_sourcils'], ['sc', 'teinte_sourcils'], ['or', 'oreilles']];
const nomMesure = k => MESURES.find(m => m[0] === k), explique = ([k, nom]) => { const [, n, a, b] = nomMesure(k); return `"${nom}": nombre de -1 à 1 (${n.toLowerCase()} : -1 = ${a.toLowerCase()}, 0 = comme la moyenne des gens, 1 = ${b.toLowerCase()})`; };
const listes = sexe => CHOIX(sexe).map(([nom, k, aide]) => `"${nom}": ${REGLAGES[k].c.map(x => `"${x}"`).join(' | ')}  (${aide})`).join('\n');

/** 1re question à l'IA, avec la photo du visage. */
export const consigne = sexe => `Voici la photo d’une personne qui veut un personnage de dessin animé qui lui ressemble. C’est sa propre photo. Ne dis pas qui c’est : décris seulement ce qui se voit.
Regarde bien chaque détail, puis choisis pour chaque ligne la valeur la plus ressemblante, recopiée exactement.
${listes(sexe)}
${JUGE.map(explique).join('\n')}
Si un détail est caché ou incertain, mets null. Réponds seulement avec un objet JSON contenant ces clés.`;

/** 2e question : une seule image, la photo à gauche et le personnage à droite. etat : les valeurs en place. */
export const consigneComparer = (sexe, etat) => `L’image montre, à gauche, la photo d’une personne et, à droite, son personnage de dessin animé, qui doit lui ressembler. Le style (grands yeux, formes simples) est normal : ne le corrige pas. Cherche ce qui empêche de la reconnaître.
Réglages en place : ${JSON.stringify(etat)}
Choix possibles :
${listes(sexe)}
Mesures possibles, à corriger par petites touches, de -0.6 à 0.6 (négatif = vers le premier mot, positif = vers le second) :
${MESURES.map(([k, n, a, b]) => `"${k}": ${n} (${a} / ${b})`).join('\n')}
Réponds seulement avec un objet JSON : {"choix": {…seulement les réglages à changer…}, "mesures": {…seulement les mesures à corriger, 6 au plus…}}. Si le personnage est déjà ressemblant, réponds {"choix": {}, "mesures": {}}. Compare les proportions du visage, la coupe, la barbe, les sourcils et les couleurs.`;

/** Réponse de l'IA (objet ou texte) → { choix: { réglage: numéro }, mesures } ; tout ce qui n'est pas prévu est ignoré. */
export function lireReponse(rep, sexe) {
  let o = rep; if (typeof o === 'string') { const t = o.match(/\{[\s\S]*\}/); try { o = JSON.parse(t ? t[0] : o); } catch { o = null; } } if (!o || typeof o !== 'object') return null;
  const src = o.choix && typeof o.choix === 'object' ? o.choix : o, choix = {}, mesures = {};
  for (const [nom, k] of CHOIX(sexe)) { const x = src[nom]; if (x == null) continue; const i = REGLAGES[k].c.findIndex(c => sansAccent(c) === sansAccent(x)); if (i >= 0) choix[k] = i; }
  for (const [k, nom] of JUGE) if (o[nom] != null && isFinite(+o[nom])) mesures[k] = borne(+o[nom], -1, 1);
  if (o.mesures && typeof o.mesures === 'object') for (const [k] of MESURES) if (o.mesures[k] != null && isFinite(+o.mesures[k])) mesures[k] = borne(+o.mesures[k], -.6, .6);
  return { choix, mesures };
}

/** La couleur mesurée, ramenée vers une couleur sûre : une photo est souvent trop jaune, trop sombre ou brûlée par le flash. */
const accorder = (mes, sure, k) => { const a = versLab(sure); return versHex(mes ? a.map((v, i) => v + borne(mes[i] - v, i ? -12 : -16, i ? 12 : 16) * k) : a); };
const proche = (mes, cles, table) => { let b = 0, d = 1e9; cles.forEach((c, i) => { const l = versLab(table[c]), e = (l[0] - mes[0]) ** 2 + (l[1] - mes[1]) ** 2 + (l[2] - mes[2]) ** 2; if (e < d) { d = e; b = i; } }); return b; };

/** Une chevelure se fait de l'ombre à elle-même : la photo la donne plus sombre et plus terne qu'on ne la voit. Plus elle a de couleur (blonde, rousse), plus on l'éclaircit. */
const raviver = c => { if (!c) return c; const [L, a, b] = c, v = borne((Math.hypot(a, b) - 15) / 8, 0, 1), roux = v * borne((a / Math.max(b, 1) - .46) / .10, 0, 1); return [L + 13 * v - 5 * roux, a + 14 * roux, b + 8 * v]; };

/** Personnage de départ quand celui du chasseur est de l'autre genre. */
export const DEPART = { h: 20, f: 3 };
/** Mesures du téléphone + réponse de l'IA → { n, r }. La tenue choisie par le chasseur est gardée ; seule la tête change. */
export function composer({ n, r }, sexe, mes, ia) {
  if (MODELES[n].sexe !== sexe) { n = DEPART[sexe]; r = Object.fromEntries(Object.entries(r).filter(([k]) => 'htgijWVDCRwuvZQXBLFGA'.includes(k))); }
  const vu = mes ? deviner(mes.signes, sexe, mes.poil, mes.peau) : {}, c = { ...vu, ...(ia?.choix || {}), ...(vu.y && mes.signes.sur ? { y: vu.y } : {}) }, x = { ...r }, f = mes ? doser(mes.brut) : {}; if (sexe === 'f') for (const k of ['vm', 'vc', 'vh']) if (f[k] > 0) f[k] *= .4; /* v545 : une mâchoire forte ressort trop sur un personnage de femme */ for (const k of ['c', 'k', 'q', 'b', 'P', 'l', 'O', 'f', 'g', 'H', 'r', 'y', 'M', 'o', 'I', 'U', 'm', 'N', 'S', 'E', 'p']) delete x[k];
  Object.assign(x, { a: 0, f: 0, l: 0, M: 0, r: 1, o: 0, y: 0 }, c); const cc = sexe === 'f' ? 'k' : 'c'; x[cc] ??= 0; if (sexe === 'h') x.b ??= 0; if (!x.l) delete x.O; if (!x.b || x.P === x.q) delete x.P;
  const cheveu = raviver(mes?.poil); x.p ??= mes?.peau ? proche(mes.peau, COUL_PEAU, teintes.peau) : 2; x.q ??= cheveu ? proche(cheveu, COUL_POIL, teintes.poil) : 1;
  Object.assign(f, ia?.mesures); if (mes?.sourcil && f.sc == null && mes.poil) f.sc = borne((mes.poil[0] - mes.sourcil[0]) / 75, -1, 1);
  f.peau = accorder(mes?.peau, teintes.peau[COUL_PEAU[x.p]], .55); f.poil = accorder(cheveu, teintes.poil[COUL_POIL[x.q]], x.f || x[cc] === 6 && sexe === 'h' ? 0 : .60); x.$ = f; return { n, r: x };
}
/** Applique les corrections demandées par l'IA après comparaison. */
export function corriger({ n, r }, sexe, rep) {
  const x = { ...r, ...rep.choix }, f = { ...r.$ }; for (const k in rep.mesures) f[k] = borne((f[k] || 0) + rep.mesures[k], -1, 1);
  if (rep.choix.p != null && rep.choix.p !== r.p) f.peau = accorder(versLab(f.peau), teintes.peau[COUL_PEAU[x.p]], .4); if (rep.choix.q != null && rep.choix.q !== r.q) f.poil = accorder(versLab(f.poil), teintes.poil[COUL_POIL[x.q]], .4);
  if (!x.l) delete x.O; if (!x.b || x.P === x.q) delete x.P; x.$ = f; return { n, r: x };
}
/** Les réglages en place, avec les mots de la question. */
export const etat = ({ r }, sexe) => Object.fromEntries(CHOIX(sexe).filter(([, k]) => r[k] != null).map(([nom, k]) => [nom, REGLAGES[k].c[r[k]]]));

/** Découpe la tête dans la photo, au format demandé. */
export function decouper(cv, cadre, px = 640) { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.fillStyle = '#dfe6d6'; x.fillRect(0, 0, px, px); x.imageSmoothingQuality = 'high'; const k = px / cadre[2]; x.drawImage(cv, -cadre[0] * k, -cadre[1] * k, cv.width * k, cv.height * k); return c; }
const jpeg = c => new Promise((ok, ko) => c.toBlob(b => (b ? ok(b) : ko(new Error('photo illisible'))), 'image/jpeg', .88));

/**
 * Fait tout le travail. cv : la photo (canvas) ; o : { depart: { n, r }, sexe, base: dossier de MediaPipe, demander(consigne, image) → réponse de l'IA, portrait(n, r) → adresse d'image du personnage de face, etape(texte), montrer({ n, r }) }.
 * Rend { n, r, visage: canvas de la tête, ia: true si l'IA a répondu, avis: remarque pour le chasseur }. Erreur « visage » si on n'en voit pas.
 */
export async function ressembler(cv, o) {
  o.etape('Je mesure ton visage…'); let mes = null, panne = false; try { mes = await mesurer(cv, o.base, o.selfie); } catch (e) { panne = true; console.warn('mesure', e); } if (!mes && !panne) throw new Error('visage');
  const cadre = mes?.cadre || [0, 0, Math.min(cv.width, cv.height)], visage = decouper(cv, cadre), avis = mes?.nb > 1 ? 'plusieurs' : mes?.tourne > 20 ? 'tourne' : '';
  o.etape('L’IA regarde ta coupe, ta barbe, tes lunettes…'); let ia = null, erreur = null; try { ia = lireReponse(await o.demander(consigne(o.sexe), await jpeg(visage), { mode: 'perso', sexe: o.sexe }), o.sexe); if (ia && !Object.keys(ia.choix).length) ia = null; } catch (e) { erreur = e; console.warn('ia', e); }
  if (!ia && !mes) throw erreur || new Error('ia'); let R = composer(o.depart, o.sexe, mes, ia); await o.montrer(R);
  if (ia) for (let tour = 0; tour < 2; tour++) { o.etape(tour ? 'Dernières retouches…' : 'L’IA compare avec ta photo…'); try {
    const im = new Image(); im.src = await o.portrait(R); await im.decode(); const c = document.createElement('canvas'); c.width = 1040; c.height = 520; const x = c.getContext('2d'); x.fillStyle = '#dfe6d6'; x.fillRect(0, 0, 1040, 520); x.drawImage(visage, 0, 0, 512, 520); x.drawImage(im, 528, 0, 512, 512);
    const rep = lireReponse(await o.demander(consigneComparer(o.sexe, etat(R, o.sexe)), await jpeg(c), { mode: 'perso2', sexe: o.sexe, etat: etat(R, o.sexe) }), o.sexe); if (!rep || !Object.keys(rep.choix).length && !Object.keys(rep.mesures).length) break; for (const k in rep.mesures) rep.mesures[k] *= tour ? .3 : .5; /* petites touches : le visage doit rester harmonieux */ R = corriger(R, o.sexe, rep); await o.montrer(R); } catch (e) { console.warn('comparaison', e); break; } }
  return { ...R, visage, ia: !!ia, mes: !!mes, erreur, avis };
}
/** Les valeurs permises pour chaque réglage, avec les mots de la question. Sert au serveur, qui refuse le reste. */
export const choixPossibles = sexe => Object.fromEntries(CHOIX(sexe).map(([nom, k]) => [nom, REGLAGES[k].c]));
