// Écrit les questions posées à Flair IA pour « Créer depuis ma photo », à partir de src/selfie.js.
// Usage : node outils/local3d/consignes.mjs selfie-regroupe.mjs sortie.js   (le 1er fichier est src/selfie.js passé dans esbuild --bundle --format=esm)
import fs from 'fs'; import { pathToFileURL } from 'url'; import path from 'path';
const [, , entree, sortie] = process.argv, { consigne, consigneComparer, choixPossibles } = await import(pathToFileURL(path.resolve(entree)).href), R = {};
for (const s of ['h', 'f']) R[s] = { perso: consigne(s), perso2: consigneComparer(s, '§ETAT§').replace('"§ETAT§"', '§ETAT§'), choix: choixPossibles(s) };
fs.writeFileSync(sortie, '// Fabriqué par outils/local3d/consignes.mjs, ne pas modifier à la main.\nexport const CONSIGNES = ' + JSON.stringify(R, null, 1) + ';\n');
