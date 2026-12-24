// Personnage personnalisé : un des 40, plus quelques changements, écrits en une courte ligne de texte.
// Exemple : « 12-p3-b2-l1 » = le personnage 12, peau n° 3, barbe n° 2, lunettes n° 1. Un simple numéro reste valable.
import { MODELES, tissus as T } from './modeles.js';

export const COUL_POIL = ['noir', 'brun', 'chatain', 'clair', 'blond', 'roux', 'gris', 'blanc'];
export const COUL_PEAU = ['clair', 'rose', 'beige', 'mat', 'brun', 'fonce', 'ebene'];
export const COUL_YEUX = ['#5a3a24', '#7d6432', '#5b7a5a', '#4b7f9e', '#6f8fa3'];
/** Couleurs et motifs des vêtements, dans l'ordre des boutons. */
export const TISSUS = [['Olive', '#5d6d3f'], ['Sapin', '#375440'], ['Kaki', '#857850'], ['Sable', '#b6a27a'], ['Marron', '#6b4c30'], ['Bleu', '#35566b'], ['Gris', '#6f7472'], ['Noir', '#34363a'], ['Rouge', '#a63a30'], ['Orange', '#f6720f'], ['Camouflage', T.camo()], ['Roseaux', T.bois()], ['Carreaux rouges', T.buffle], ['Carreaux bruns', T.brunCar], ['Carreaux gris', T.grisCar]];

/** Chaque réglage : sa lettre, son nom et ses choix. « pour » : h ou f, quand le choix n'existe que pour l'un. */
export const REGLAGES = {
  p: { n: 'Peau', c: ['Très claire', 'Claire', 'Beige', 'Mate', 'Brune', 'Foncée', 'Très foncée'] },
  m: { n: 'Forme du visage', c: ['Ovale', 'Rond', 'Carré', 'Long', 'Fin'], v: ['ovale', 'rond', 'carre', 'long', 'fin'] },
  y: { n: 'Yeux', c: ['Marron', 'Noisette', 'Verts', 'Bleus', 'Gris'] },
  o: { n: 'Expression', c: ['Sourire', 'Grand sourire', 'En coin', 'Rieur', 'Sérieux'], v: ['sourire', 'dents', 'coin', 'rire', 'serieux'] },
  r: { n: 'Âge', c: ['Jeune', 'Adulte', 'Ancien'] },
  l: { n: 'Lunettes', c: ['Sans', 'Rondes', 'Carrées', 'Aviateur', 'De soleil'], v: ['', 'rondes', 'rectangle', 'aviateur', 'soleil'] },
  c: { n: 'Coupe', pour: 'h', c: ['Courte', 'Mèche', 'En épis', 'Raie', 'Dégarnie', 'Rasée', 'Chauve'], v: ['court', 'meche', 'epis', 'raie', 'degarni', 'ras', 'chauve'] },
  k: { n: 'Coupe', pour: 'f', c: ['Longue', 'Ondulée', 'Carré', 'Queue', 'Nattes', 'Bouclée', 'Chignon'], v: ['long', 'ondule', 'carre', 'queue', 'nattes', 'boucle', 'chignon'] },
  q: { n: 'Couleur', c: ['Noir', 'Brun', 'Châtain', 'Châtain clair', 'Blond', 'Roux', 'Gris', 'Blanc'] },
  b: { n: 'Barbe', pour: 'h', c: ['Sans', 'De 3 jours', 'Courte', 'Fournie', 'Longue', 'Bouc', 'Moustache', 'Collier'], v: ['aucune', 'troisjours', 'courte', 'pleine', 'longue', 'bouc', 'moustache', 'collier'] },
  f: { n: 'Coiffe', c: ['Sans', 'Casquette', 'Bonnet', 'Bob', 'Gavroche', 'Chapeau', 'Chapka'], v: ['', 'casquette', 'bonnet', 'bob', 'gavroche', 'chapeau', 'chapka'] },
  g: { n: 'Couleur de la coiffe', c: TISSUS.map(t => t[0]) },
  a: { n: 'Casque antibruit', c: ['Sans', 'Vert', 'Orange'], v: ['', '#5b7050', '#e8622a'] },
  h: { n: 'Haut', c: ['T-shirt', 'Pull', 'Chemise', 'Polaire', 'Veste', 'Parka', 'Doudoune', 'Ciré'], v: ['tshirt', 'pull', 'chemise', 'polaire', 'veste', 'parka', 'doudoune', 'cire'] },
  t: { n: 'Couleur du haut', c: TISSUS.map(t => t[0]) },
  i: { n: 'Gilet', c: ['Sans', 'Fluo', 'À poches', 'Matelassé'], v: ['', 'fluo', 'poches', 'matelasse'] },
  j: { n: 'Pantalon', c: ['Jean', 'Olive', 'Kaki', 'Sable', 'Marron', 'Gris', 'Camouflage', 'Roseaux'] },
  s: { n: 'Carrure', c: ['Fine', 'Moyenne', 'Large', 'Ronde'] },
  w: { n: 'Modèle', c: ['Sans', 'À verrou', 'Linéaire', 'Semi-automatique', 'À levier', 'Express superposé', 'Express juxtaposé', 'Kipplauf', 'Stutzen'] },
  u: { n: 'Crosse', c: ['Noyer', 'Noyer clair', 'Noyer foncé', 'Noire', 'Verte', 'Camouflage'] },
  v: { n: 'Visée', c: ['Mire ouverte', 'Lunette', 'Point rouge'] },
};
const PANT = [null, '#5d6440', '#857850', '#b6a27a', '#6b4c30', '#4c5a55', T.camo(), T.bois()];

/** Lit un choix : numéro ou texte → { n, r }, ou null s'il n'est pas valable. */
export function lire(a) {
  const M = String(a ?? '').split('-'), n = Number(M[0]); if (!Number.isInteger(n) || n < 1 || n > 40) return null; const r = {}, sexe = MODELES[n].sexe;
  for (const x of M.slice(1)) { const R = REGLAGES[x[0]], i = Number(x.slice(1)); if (R && x.length > 1 && Number.isInteger(i) && i >= 0 && i < R.c.length && (!R.pour || R.pour === sexe)) r[x[0]] = i; }
  return { n, r };
}
/** Écrit toujours les réglages dans le même ordre : même personnage, même texte. */
export const ecrire = (n, r) => { const t = Object.keys(REGLAGES).filter(k => r[k] != null).map(k => k + r[k]); return t.length ? n + '-' + t.join('-') : n; };
/** La clé d'un personnage : un numéro, ou le texte d'un personnage personnalisé. 0 si rien de valable. */
export const cle = a => { const x = lire(a); return x ? ecrire(x.n, x.r) : 0; };
/** Le même personnage sans sa carabine : elle se pose par-dessus, sans remodeler le corps. */
export const sansArme = a => { const x = lire(a); if (!x) return 0; const { w, u, v, ...r } = x.r; return ecrire(x.n, r); };
/** Crosse et visée d'origine de chaque modèle, dans l'ordre de « w ». */
export const ORIGINE = [null, [0, 1], [2, 1], [3, 2], [0, 0], [0, 0], [0, 0], [0, 1], [0, 0]];
export const base = a => lire(a)?.n || 0;

const etoffe = (haut, i) => { const c = TISSUS[i][1]; if (typeof c !== 'string') return c; return haut === 'pull' ? T.laine(c) : haut === 'polaire' ? T.poilu(c) : haut === 'tshirt' ? T.uni(c) : haut === 'doudoune' ? T.uni(c, .12) : T.toile(c); };
const DEFAUT = { tshirt: 6, pull: 1, chemise: 13, polaire: 0, veste: 10, parka: 0, doudoune: 1, cire: 4 };
const MEMOIRE = new Map();
/** Description complète d'un personnage, prête à modeler. */
export function modele(a) {
  if (typeof a === 'number') return MODELES[a]; const deja = MEMOIRE.get(a); if (deja) return deja; const x = lire(a); if (!x) return MODELES[1];
  const b = MODELES[x.n], v = { ...b }, r = x.r, val = k => REGLAGES[k].v[r[k]];
  if (r.p != null) v.peau = COUL_PEAU[r.p]; if (r.y != null) v.yeux = COUL_YEUX[r.y]; if (r.q != null) v.poil = COUL_POIL[r.q];
  if (r.m != null) v.forme = val('m'); if (r.o != null) v.bouche = val('o'); if (r.r != null) { v.rides = r.r; v.age = r.r === 2 ? 1 : 0; }
  if (r.l != null) v.lunettes = val('l'); if (r.c != null) v.coupe = val('c'); if (r.k != null) v.coupe = val('k'); if (r.b != null) v.barbe = val('b'); if (r.a != null) v.casque = val('a');
  if (r.f != null) { v.coiffe = val('f'); if (v.coiffe !== b.coiffe) { v.cCoiffe = T.toile('#857850'); v.insigne = v.coiffe === 'casquette' ? 1 : 0; v.plume = v.coiffe === 'chapeau' ? 1 : 0; } }
  if (r.g != null) { const c = TISSUS[r.g][1]; v.cCoiffe = typeof c !== 'string' ? c : v.coiffe === 'bonnet' ? T.uni(c) : T.toile(c); }
  if (r.h != null && val('h') !== b.haut) { v.haut = val('h'); v.cHaut = etoffe(v.haut, DEFAUT[v.haut]); v.ouvert = v.empiecement = v.salopette = v.manchesLongues = 0; v.cHaut2 = v.dessous = undefined; v.capuche = undefined; if (r.i == null && ['parka', 'doudoune', 'cire'].includes(v.haut)) v.gilet = ''; }
  if (r.t != null) { v.cHaut = etoffe(v.haut, r.t); v.cHaut2 = undefined; v.empiecement = 0; if (!v.ouvert) v.dessous = undefined; }
  if (r.i != null && val('i') !== b.gilet) { v.gilet = val('i'); v.cGilet = v.gilet === 'fluo' ? T.uni('#f6720f') : v.gilet === 'poches' ? T.toile('#5d6d3f') : T.uni('#40554c', .10); if (v.gilet) { v.ouvert = v.salopette = v.sac = 0; } }
  if (r.j != null) { v.salopette = 0; if (r.j) { const c = PANT[r.j]; v.pantalon = 'cargo'; v.cPant = typeof c === 'string' ? T.toile(c) : c; v.revers = v.chaussure === 'botte' ? 0 : b.revers; } else { v.pantalon = 'jean'; v.cPant = T.jean('#4a6a8c'); v.revers = v.chaussure === 'botte' ? 0 : 1; } }
  if (r.s != null) { v.ventre = [0, 0, .15, .8][r.s]; v.carrure = [.92, 1, 1.12, 1.10][r.s]; }
  if (r.w) v.arme = { m: r.w - 1, b: r.u ?? ORIGINE[r.w][0], v: r.v ?? ORIGINE[r.w][1] };
  MEMOIRE.set(a, v); if (MEMOIRE.size > 120) MEMOIRE.delete(MEMOIRE.keys().next().value); return v;
}
