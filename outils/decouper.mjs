// Recoupe les gros fichiers en petits, aux repères notés dans outils/decoupe.json (première ligne de chaque morceau).
// Usage : node outils/decouper.mjs     (après outils/regrouper.sh et la réunion d'une livraison)
import fs from 'fs';
const M = JSON.parse(fs.readFileSync('outils/decoupe.json', 'utf8'));
fs.mkdirSync('assets/css', { recursive: true });
for (const [f, L] of Object.entries(M)) {
  const css = f.endsWith('.css');
  if (!fs.existsSync(f) || (css && L.every(x => fs.existsSync(x[0])))) { console.log('déjà découpé :', f); continue; }
  const s = fs.readFileSync(f, 'utf8'), l = s.split('\n');
  const deb = L.map(([n, r]) => { if (!r) return 0; const t = l.map((x, i) => x.slice(0, 160) === r ? i : -1).filter(i => i >= 0); if (t.length !== 1) throw new Error(f + ' : repère ' + (t.length ? 'en double' : 'introuvable') + ' pour ' + n + '\n  ' + r); return t[0]; });
  if (deb.some((d, i) => i && d <= deb[i - 1])) throw new Error(f + ' : repères dans le désordre');
  const out = deb.map((d, i) => l.slice(d, deb[i + 1]).join('\n') + (i + 1 < deb.length ? '\n' : ''));
  if (out.join('') !== s) throw new Error(f + ' : contenu différent, rien écrit');
  out.forEach((t, i) => fs.writeFileSync(L[i][0], t)); if (!css) fs.unlinkSync(f); console.log('découpé :', f, '→', L.length);
}
