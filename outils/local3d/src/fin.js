// Les mesures fines d'un visage, prises sur une photo : elles s'ajoutent au personnage pour qu'il ressemble vraiment à quelqu'un.
// Dans le texte du personnage, elles suivent un « ~ » : 6 signes pour la peau, 6 pour les cheveux, puis un signe par mesure.
/** Chaque mesure va de -1 à 1 ; 0 = visage moyen. [nom interne, nom affiché, côté -, côté +] */
export const MESURES = [
  ['vl', 'Largeur du visage', 'Étroit', 'Large'], ['vm', 'Mâchoire', 'Fine', 'Forte'], ['vc', 'Menton', 'Pointu', 'Carré'], ['vh', 'Bas du visage', 'Court', 'Long'], ['vj', 'Joues', 'Creuses', 'Rondes'], ['vf', 'Front', 'Bas', 'Haut'],
  ['cl', 'Départ des cheveux', 'Bas', 'Haut'], ['cv', 'Volume des cheveux', 'Plats', 'Épais'],
  ['nl', 'Largeur du nez', 'Fin', 'Large'], ['nh', 'Longueur du nez', 'Court', 'Long'], ['np', 'Bout du nez', 'Discret', 'Marqué'],
  ['yt', 'Taille des yeux', 'Petits', 'Grands'], ['ye', 'Écart des yeux', 'Serrés', 'Écartés'], ['yo', 'Ouverture des yeux', 'Plissés', 'Ouverts'], ['yi', 'Inclinaison des yeux', 'Tombants', 'En amande'],
  ['sh', 'Hauteur des sourcils', 'Bas', 'Hauts'], ['se', 'Épaisseur des sourcils', 'Fins', 'Épais'], ['sa', 'Arc des sourcils', 'Droits', 'Arqués'], ['si', 'Pente des sourcils', 'Doux', 'Froncés'], ['sc', 'Teinte des sourcils', 'Clairs', 'Foncés'],
  ['bl', 'Largeur de la bouche', 'Petite', 'Grande'], ['be', 'Lèvres', 'Fines', 'Épaisses'], ['bh', 'Hauteur de la bouche', 'Basse', 'Haute'], ['or', 'Oreilles', 'Collées', 'Décollées'],
];
const HEX = /^#[0-9a-f]{6}$/i, N = 17, borne = (x, a, b) => Math.min(b, Math.max(a, x));
/** Mesures → texte. Rend '' s'il n'y a rien. */
export const ecrireFin = f => !f ? '' : '~' + [f.peau, f.poil].map(c => HEX.test(c || '') ? c.slice(1).toLowerCase() : 'zzzzzz').join('') + MESURES.map(([k]) => (Math.round(borne(+f[k] || 0, -1, 1) * N) + N).toString(36)).join('');
/** Texte → mesures, ou null si le texte n'est pas valable. */
export function lireFin(t) {
  if (!new RegExp('^([0-9a-f]{6}|z{6}){2}[0-9a-y]{' + MESURES.length + '}$').test(t || '')) return null; const f = {}, [a, b] = [t.slice(0, 6), t.slice(6, 12)]; if (a[0] !== 'z') f.peau = '#' + a; if (b[0] !== 'z') f.poil = '#' + b;
  MESURES.forEach(([k], i) => { f[k] = (parseInt(t[12 + i], 36) - N) / N; }); return f;
}
