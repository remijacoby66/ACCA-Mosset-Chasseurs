// Modelage d'un personnage : du calcul pur, sans affichage. Sert à la page et à l'atelier en arrière-plan.
import { Modele } from './forme.js';
import { volumes, modelerTete, barbe, HT } from './tete.js';
import { cheveux, coiffe } from './coiffure.js';
import { habiller, lunettes, casque } from './corps.js';
import { MODELES } from './modeles.js';

export function modeler(n, q) {
  const v = MODELES[n], m = new Modele(q), V = volumes(v), c = !!v.coiffe; modelerTete(m, v, V); barbe(m, v, V); cheveux(m, v, V, c); coiffe(m, v, V); casque(m, v, V); lunettes(m, v, V);
  let haut = 0; for (let i = 1; i < m.P.length; i += 3) if (m.P[i] > haut) haut = m.P[i];
  const i0 = m.nb; habiller(m, v); m.ombrer(i0, m.nb, [[0, HT[1] - .06, .02, .17, .55]]); return { haut, yeux: [0, HT[1] + V.oeil.y, HT[2] + V.oeil.z], d: m.donnees() };
}
