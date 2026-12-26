// Personnage personnalisé : un des 40, plus quelques changements, écrits en une courte ligne de texte.
// Exemple : « 12-p3-b2-l1 » = le personnage 12, peau n° 3, barbe n° 2, lunettes n° 1. Un simple numéro reste valable.
import { MODELES, tissus as T } from './modeles.js';
import { ecrireFin, lireFin } from './fin.js';

export const COUL_POIL = ['noir', 'brun', 'chatain', 'clair', 'blond', 'roux', 'gris', 'blanc'];
const COUL_NOMS = ['Noir', 'Brun', 'Châtain', 'Châtain clair', 'Blond', 'Roux', 'Gris', 'Blanc'];
export const COUL_PEAU = ['clair', 'rose', 'beige', 'mat', 'brun', 'fonce', 'ebene'];
export const COUL_YEUX = ['#5a3a24', '#7d6432', '#5b7a5a', '#4b7f9e', '#6f8fa3', '#7c8a7c'];
/** Couleurs et motifs des vêtements, dans l'ordre des boutons. */
export const TISSUS = [['Olive', '#5d6d3f'], ['Sapin', '#375440'], ['Kaki', '#857850'], ['Sable', '#b6a27a'], ['Marron', '#6b4c30'], ['Bleu', '#35566b'], ['Gris', '#6f7472'], ['Noir', '#34363a'], ['Rouge', '#a63a30'], ['Orange', '#f6720f'], ['Camouflage', T.camo()], ['Roseaux', T.bois()], ['Carreaux rouges', T.buffle], ['Carreaux bruns', T.brunCar], ['Carreaux gris', T.grisCar]];

/** Chaque réglage : sa lettre, son nom et ses choix. « pour » : h ou f, quand le choix n'existe que pour l'un. */
export const REGLAGES = {
  p: { n: 'Peau', c: ['Très claire', 'Claire', 'Beige', 'Mate', 'Brune', 'Foncée', 'Très foncée'] },
  m: { n: 'Forme du visage', c: ['Ovale', 'Rond', 'Carré', 'Long', 'Fin'], v: ['ovale', 'rond', 'carre', 'long', 'fin'] },
  y: { n: 'Yeux', c: ['Marron', 'Noisette', 'Verts', 'Bleus', 'Gris', 'Gris-vert'] },
  o: { n: 'Expression', c: ['Sourire', 'Grand sourire', 'En coin', 'Rieur', 'Sérieux'], v: ['sourire', 'dents', 'coin', 'rire', 'serieux'] },
  r: { n: 'Âge', c: ['Jeune', 'Adulte', 'Ancien'] },
  l: { n: 'Lunettes', c: ['Sans', 'Rondes', 'Carrées', 'Aviateur', 'De soleil'], v: ['', 'rondes', 'rectangle', 'aviateur', 'soleil'] },
  c: { n: 'Coupe', pour: 'h', c: ['Courte', 'Mèche', 'En épis', 'Raie', 'Dégarnie', 'Rasée', 'Chauve', 'En brosse', 'En arrière', 'Bouclée', 'Crépue', 'Mi-longue', 'Catogan', 'Petite frange', 'Longue ondulée'], v: ['court', 'meche', 'epis', 'raie', 'degarni', 'ras', 'chauve', 'brosse', 'arriere', 'bouclettes', 'crepu', 'milong', 'catogan', 'frangette', 'vagues'] },
  k: { n: 'Coupe', pour: 'f', c: ['Longue', 'Ondulée', 'Carré', 'Queue', 'Nattes', 'Bouclée', 'Chignon', 'À frange', 'Crépue', 'Petites tresses', 'Garçonne', 'Chignon bas', 'Natte de côté'], v: ['long', 'ondule', 'carre', 'queue', 'nattes', 'boucle', 'chignon', 'frange', 'afro', 'tresses', 'garconne', 'chignonbas', 'natte'] },
  q: { n: 'Couleur', c: ['Noir', 'Brun', 'Châtain', 'Châtain clair', 'Blond', 'Roux', 'Gris', 'Blanc'] },
  b: { n: 'Barbe', pour: 'h', c: ['Sans', 'De 3 jours', 'Courte', 'Fournie', 'Longue', 'Bouc', 'Moustache', 'Collier', 'Taillée'], v: ['aucune', 'troisjours', 'courte', 'pleine', 'longue', 'bouc', 'moustache', 'collier', 'taillee'] },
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
  // Les réglages en majuscule n'ont pas leur propre lettre dans le texte : ils partagent celle d'un autre (voir PAQUETS).
  N: { n: 'Nez', c: ['Petit', 'Droit', 'Large', 'Long', 'Rond', 'Fin', 'Fort', 'Pointu', 'Retroussé'], v: ['petit', 'droit', 'large', 'long', 'rond', 'fin', 'fort', 'pointu', 'retrousse'] },
  S: { n: 'Sourcils', c: ['Fins', 'Normaux', 'Épais', 'Arqués', 'Froncés', 'Doux'], v: [{ ep: .62, arc: 1.1 }, {}, { ep: 1.5, arc: .8 }, { ep: .9, arc: 2.1 }, { ep: 1.2, arc: .6, inc: .75, y: -.005 }, { ep: .9, arc: 1, inc: -.7 }] },
  E: { n: 'Regard', c: ['Normal', 'Grands yeux', 'Rieur', 'En amande', 'Tombant'], v: [{}, { grandsYeux: 1.13, paupiere: 44 }, { paupiere: 19 }, { paupiere: 29, inclinaison: .24 }, { paupiere: 30, inclinaison: -.20 }] },
  M: { n: 'Particularités', c: ['Sans', 'Taches de rousseur', 'Grain de beauté', 'Les deux'] },
  P: { n: 'Couleur de la barbe', pour: 'h', c: COUL_NOMS },
  K: { n: 'Boucles d’oreilles', pour: 'f', c: ['Sans', 'Dorées'] },
  O: { n: 'Couleur des lunettes', c: ['Noires', 'Écaille', 'Dorées', 'Argentées', 'Rouges', 'Bleues'], v: ['#1f1f22', '#6b4326', '#c79a3e', '#a9b0b5', '#a83430', '#34608a'] },
  V: { n: 'Couleur du gilet', c: ['Orange fluo', 'Jaune fluo', 'Olive', 'Sapin', 'Marron', 'Bleu', 'Gris', 'Camouflage'], v: ['#f6720f', '#d9ea1c', '#5d6d3f', '#375440', '#6b4c30', '#35566b', '#4c5a55', T.camo()] },
  D: { n: 'Chaussures', c: ['Bottes', 'Brodequins', 'Chaussures basses'], v: ['botte', 'brodequin', 'basse'] },
  C: { n: 'Couleur des chaussures', c: ['Vert', 'Kaki', 'Marron', 'Fauve', 'Brun foncé', 'Noir', 'Gris', 'Bleu marine'], v: ['#41603a', '#77704a', '#74492d', '#a8743c', '#4a3223', '#2e2f31', '#666b6a', '#2f4256'] },
  T: { n: 'Taille', c: ['Petite', 'Moyenne', 'Grande'], v: [.93, 1, 1.06] },
  Z: { n: 'Autour du cou', c: ['Rien', 'Écharpe', 'Tour de cou'] },
  Q: { n: 'Couleur du tour de cou', c: ['Rouge', 'Bordeaux', 'Orange', 'Moutarde', 'Vert', 'Bleu', 'Gris', 'Noir'], v: ['#b5342c', '#6f2c38', '#e86a1c', '#c98a2e', '#48633f', '#3f5f7a', '#8b8d8a', '#333437'] },
  X: { n: 'Sur la poitrine', c: ['Rien', 'Jumelles', 'Talkie', 'Trompe', 'Jumelles et talkie'] },
  B: { n: 'Sac et ceinture', c: ['Rien', 'Sac à dos', 'Ceinture', 'Les deux'] },
  W: { n: 'Fermeture et col', c: ['Fermé', 'Ouvert', 'À capuche', 'Capuche fourrée', 'Ouvert à capuche'] },
  H: { n: 'Décor de la coiffe', c: ['Aucun', 'Écusson', 'Plume', 'Bande fluo', 'Lampe frontale'] },
  A: { n: 'Posture', c: ['Détendue', 'Une main à la hanche', 'Mains aux hanches', 'Mains aux poches', 'Mains dans le dos', 'Bras croisés'], v: ['libre', 'hanche', 'hanches', 'poches', 'dos', 'croises'] },
  L: { n: 'Accroché au ceinturon', c: ['Rien', 'Couteau', 'Cartouches', 'Gourde'] },
  F: { n: 'Brassard fluo', c: ['Sans', 'Avec'] },
  R: { n: 'Bas du pantalon', c: ['Droit', 'Retroussé', 'Guêtres vertes', 'Guêtres brunes'] },
  I: { n: 'Sur le visage', c: ['Rien', 'Camouflage', 'Joues rouges', 'Brin d’herbe'] },
  U: { n: 'Rouge à lèvres', pour: 'f', c: ['Naturel', 'Rose', 'Rouge', 'Prune'], v: ['', '#cf5a72', '#ad1f2b', '#762a42'] },
  G: { n: 'Mains', c: ['Nues', 'Gants marron', 'Gants noirs', 'Montre'] },
};
/** Deux réglages dans le même nombre : le 1er est le chiffre des unités (9 : comme le modèle), le 2e celui des dizaines, plus un (0 : comme le modèle).
 *  Pour c, k, g et t, qui ont jusqu'à 15 choix, on compte par 16 au lieu de 10 (15 : comme le modèle). « x » porte en plus le brassard : 50 s'il est mis.
 *  r, f, j, y et v sont maintenant écrits avec un autre réglage, mais leur ancienne lettre se lit toujours.
 *  Ainsi les anciens textes restent valables, et le texte reste sous la limite de 90 signes. */
const PAQUETS = { p: ['p', 'r'], m: ['m', 'y'], q: ['q', 'f'], h: ['h', 'j'], u: ['u', 'v'], g: ['g', 'H', 16], t: ['t', 'W', 16], w: ['w', 'A'], o: ['o', 'I'], c: ['c', 'L', 16], y: ['y', 'R'], s: ['s', 'T'], a: ['a', 'B'], b: ['b', 'P'], l: ['l', 'O'], i: ['i', 'V'], k: ['k', 'K', 16], n: ['N', 'S'], e: ['E', 'M'], d: ['D', 'C'], z: ['Z', 'Q'], x: ['X', 'G'] };
/** Chez les femmes, la lettre « c » (coupe des hommes) sert au rouge à lèvres. */
const paquet = (l, n) => l === 'c' && MODELES[n].sexe === 'f' ? ['U', 'L', 16] : PAQUETS[l];
const LETTRES = Object.keys(REGLAGES).filter(k => k >= 'a' && !['r', 'f', 'j', 'v'].includes(k)).concat('n', 'e', 'd', 'z', 'x');
const PANT = [null, '#5d6440', '#857850', '#b6a27a', '#6b4c30', '#4c5a55', T.camo(), T.bois()];

/** Lit un choix : numéro ou texte → { n, r }, ou null s'il n'est pas valable. */
export function lire(a) {
  const [debut, fin] = String(a ?? '').split('~'), M = debut.split('-'), n = Number(M[0]); if (!Number.isInteger(n) || n < 1 || n > 40) return null; const r = {}, sexe = MODELES[n].sexe;
  const mettre = (k, i) => { const R = REGLAGES[k]; if (R && i >= 0 && i < R.c.length && (!R.pour || R.pour === sexe)) r[k] = i; };
  for (const x of M.slice(1)) { let i = Number(x.slice(1)); const l = x[0], D = paquet(l, n); if (x.length < 2 || !Number.isInteger(i) || i < 0 || i > 99 || !(l >= 'a' && l <= 'z')) continue; if (!D) { mettre(l, i); continue; } const b = D[2] || 10; if (l === 'x' && i >= 50) { mettre('F', 1); i -= 50; } if (i % b !== b - 1) mettre(D[0], i % b); mettre(D[1], Math.floor(i / b) - 1); }
  const $ = lireFin(fin); if ($) r.$ = $; // les mesures prises sur une photo
  return { n, r };
}
/** Écrit toujours les réglages dans le même ordre : même personnage, même texte. */
export const ecrire = (n, r) => { const t = LETTRES.map(k => { const D = paquet(k, n); if (!D) return r[k] == null ? '' : k + r[k]; const [A, B, z = 10] = D, a = k === 'y' ? null : r[A], b = r[B], f = k === 'x' && r.F ? 50 : 0; return a == null && b == null && !f ? '' : k + ((a ?? z - 1) + (b == null ? 0 : (b + 1) * z) + f); }).filter(Boolean), f = ecrireFin(r.$); return t.length || f ? [n, ...t].join('-') + f : n; };
/** La clé d'un personnage : un numéro, ou le texte d'un personnage personnalisé. 0 si rien de valable. */
export const cle = a => { const x = lire(a); return x ? ecrire(x.n, x.r) : 0; };
/** Le même personnage sans sa carabine : elle se pose par-dessus, sans remodeler le corps. */
export const sansArme = a => { const x = lire(a); if (!x) return 0; const { w, u, v, ...r } = x.r; return ecrire(x.n, r); };
/** Crosse et visée d'origine de chaque modèle, dans l'ordre de « w ». */
export const ORIGINE = [null, [0, 1], [2, 1], [3, 2], [0, 0], [0, 0], [0, 0], [0, 1], [0, 0]];
export const base = a => lire(a)?.n || 0;

const etoffe = (haut, i) => { const c = TISSUS[i][1]; if (typeof c !== 'string') return c; return haut === 'pull' ? T.laine(c) : haut === 'polaire' ? T.poilu(c) : haut === 'tshirt' ? T.uni(c) : haut === 'doudoune' ? T.uni(c, .12) : T.toile(c); };
const DEFAUT = { tshirt: 6, pull: 1, chemise: 13, polaire: 0, veste: 10, parka: 0, doudoune: 1, cire: 4 };
const cuirDe = (forme, c) => forme === 'botte' ? T.uni(c, .28) : T.toile(c);
const utile = x => x && x !== 'aucun', MEMOIRE = new Map();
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
  if (r.W != null && !['tshirt', 'pull'].includes(v.haut) && !utile(v.gilet)) { v.ouvert = r.W === 1 || r.W === 4 ? 1 : 0; v.capu = r.W > 1 ? 1 : 0; v.capuche = v.capu; v.colFourrure = r.W === 3 ? 1 : 0; }
  if (r.D != null && val('D') !== v.chaussure) { v.chaussure = val('D'); v.cBotte = cuirDe(v.chaussure, v.chaussure === 'botte' ? '#41603a' : '#74492d'); if (v.chaussure === 'botte') v.revers = 0; }
  if (r.C != null) v.cBotte = cuirDe(v.chaussure, val('C'));
  if (r.V != null && v.gilet) { const c = val('V'); v.cGilet = typeof c !== 'string' ? c : v.gilet === 'poches' ? T.toile(c) : T.uni(c, v.gilet === 'matelasse' ? .10 : undefined); }
  if (r.j != null) { v.salopette = 0; if (r.j) { const c = PANT[r.j]; v.pantalon = 'cargo'; v.cPant = typeof c === 'string' ? T.toile(c) : c; v.revers = v.chaussure === 'botte' ? 0 : b.revers; } else { v.pantalon = 'jean'; v.cPant = T.jean('#4a6a8c'); v.revers = v.chaussure === 'botte' ? 0 : 1; } }
  if (r.s != null) { v.ventre = [0, 0, .15, .8][r.s]; v.carrure = [.92, 1, 1.12, 1.10][r.s]; }
  if (r.T != null) v.taille = val('T'); if (r.N != null) v.nez = val('N'); if (r.S != null) v.sourcil = val('S');
  if (r.E != null) { v.grandsYeux = v.paupiere = v.inclinaison = undefined; Object.assign(v, val('E')); }
  if (r.M != null) { v.taches = r.M & 1; v.grain = r.M & 2 ? [-.050, -.080] : 0; }
  if (r.P != null) v.cBarbe = COUL_POIL[r.P]; if (r.K != null) v.boucles = r.K; if (r.O != null) v.monture = val('O');
  if (r.Z != null) { if (r.Z && !v.cou) v.cCou = REGLAGES.Q.v[0]; v.cou = r.Z; } if (r.Q != null) v.cCou = val('Q');
  if (r.X != null) { v.jumelles = r.X === 1 || r.X === 4 ? 1 : 0; v.radio = r.X === 2 || r.X === 4 ? 1 : 0; v.trompe = r.X === 3 ? 1 : 0; }
  if (r.B != null) { v.sac = r.B & 1; v.ceinture = r.B & 2 ? 1 : 0; }
  if (r.G != null) { v.gants = r.G === 1 || r.G === 2 ? 1 : 0; v.montre = r.G === 3 ? 1 : 0; v.cCuir = r.G === 2 ? ['#34353a', '#1f2024'] : undefined; }
  if (r.H != null && v.coiffe) { v.insigne = r.H === 1 ? 1 : 0; v.plume = r.H === 2 ? 1 : 0; v.decor = ['', '', '', 'bande', 'lampe'][r.H]; }
  if (r.A != null) v.pose = val('A'); if (r.L != null) v.ceinturon = r.L; if (r.F) v.brassard = 1; if (r.I != null) v.visage = r.I; if (r.U != null) v.rouge = val('U');
  if (r.R != null && v.chaussure !== 'botte') { v.revers = r.R === 1 ? 1 : 0; v.guetres = r.R > 1 ? r.R - 1 : 0; }
  if (r.$) { const f = r.$; v.fin = f; v.cPeau = f.peau; v.cPoil = f.poil; v.menton = 0; }
  if (r.w) v.arme = { m: r.w - 1, b: r.u ?? ORIGINE[r.w][0], v: r.v ?? ORIGINE[r.w][1] };
  MEMOIRE.set(a, v); if (MEMOIRE.size > 120) MEMOIRE.delete(MEMOIRE.keys().next().value); return v;
}
