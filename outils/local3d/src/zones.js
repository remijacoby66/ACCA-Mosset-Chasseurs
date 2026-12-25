// Zones, motifs et genres de matière, partagés par le modelage et l'affichage.
/** Zones de couleur : chacune a 3 teintes, un motif et un genre de matière. */
export const Z = Object.fromEntries(['peau', 'levre', 'oeil', 'cil', 'sourcil', 'cheveux', 'barbe', 'bouche', 'coiffe', 'coiffe2', 'coiffe3', 'haut', 'haut2', 'dessous', 'gilet', 'bande', 'bord', 'pantalon', 'ceinture', 'cuir', 'chaussure', 'semelle', 'lacet', 'monture', 'verre', 'casque', 'mousse', 'metal', 'noir', 'bouton', 'cou', 'sac', 'sac2', 'fourrure', 'elast', 'ecran', 'revers', 'fluo', 'herbe', 'guetre'].map((n, i) => [n, i]));
export const NZ = Object.keys(Z).length;
export const MOTIF = { uni: 0, camo: 1, carreaux: 2, ecossais: 3, jean: 4, maille: 5, polaire: 6, toile: 7, roseaux: 8 };
export const GENRE = { tissu: 0, peau: 1, poil: 2, oeil: 3, bouche: 4, brillant: 5, reflet: 6, metal: 7, fourrure: 8, verre: 9 };
