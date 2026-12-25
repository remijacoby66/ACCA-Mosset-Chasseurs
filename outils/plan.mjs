// Fabrique outils/PLAN.txt : dans quel fichier se trouve chaque fonction. Lancé par outils/assembler.sh
import fs from 'fs';
const J = fs.readdirSync('assets/js').filter(f => /^0.*\.js$/.test(f)).sort(), C = fs.readdirSync('assets/css').filter(f => f.endsWith('.css')).sort();
let o = 'PLAN DU CODE (fabriqué par outils/plan.mjs, ne pas modifier à la main)\n\nLes fichiers sont mis bout à bout dans l\'ordre de leur nom. Un fichier peut remplacer une fonction d\'un fichier d\'avant.\nLes « 04-5-console-a … f » forment un seul bloc (ChiefConsole, l\'espace du chef) : ils ne se lisent pas séparément.\n';
for (const f of J) { const s = fs.readFileSync('assets/js/' + f, 'utf8'), n = [], pas = /^04-5/.test(f) ? 12 : 8;
  for (const l of s.split('\n')) { const m = l.match(new RegExp('^ {0,' + pas + '}(?:async )?function ([A-Za-z_]\\w*)')) || l.match(/^ {0,8}(?:const|let|var) ([A-Za-z_]\w{2,}) *=/) || l.match(/^ {0,8}(V2\.\w+(?:\.\w+)?|SYN\.\w+|ChiefConsole\.\w+) *= /); if (m && !n.includes(m[1])) n.push(m[1]); }
  o += '\n== ' + f + ' (' + s.split('\n').length + ' lignes)\n' + n.join(', ') + '\n'; }
o += '\n== Styles (assets/css)\n'; for (const f of C) { const s = fs.readFileSync('assets/css/' + f, 'utf8'); o += f + ' (' + s.split('\n').length + ' lignes)\n'; }
fs.writeFileSync('outils/PLAN.txt', o);
