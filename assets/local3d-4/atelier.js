// Atelier en arrière-plan : modèle les personnages sans jamais figer l'image.
import { modeler } from './modelage.js';

onmessage = e => { const { id, n, q } = e.data; try { const r = modeler(n, q); postMessage({ id, r }, Object.values(r.d).map(a => a.buffer)); } catch (x) { postMessage({ id, erreur: String(x) }); } };
postMessage({ pret: 1 });
