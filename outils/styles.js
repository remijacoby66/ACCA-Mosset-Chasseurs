// Fabrique assets/app.css : les fichiers assets/css/*.css mis bout à bout, sans commentaires ni espaces inutiles.
// Les règles et leur ordre ne changent pas. Utilise « esbuild » (npm i esbuild) ; sans lui, les styles sont mis bout à bout tels quels.
// La 1re ligne porte une empreinte : elle sert à voir si app.css a été modifié à la main.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const racine = path.join(__dirname, '..'), cible = path.join(racine, 'assets/app.css'), dossier = path.join(racine, 'assets/css');
const empreinte = t => crypto.createHash('md5').update(t).digest('hex').slice(0, 12);
if (fs.existsSync(cible)) {
  const vieux = fs.readFileSync(cible, 'utf8'), m = /^\/\*([0-9a-f]{12})\*\/\n/.exec(vieux);
  if (m && empreinte(vieux.slice(m[0].length)) !== m[1]) { console.log('ARRÊT : assets/app.css a été modifié à la main. Reporter le changement dans assets/css.'); process.exit(1); }
}
let css = fs.readdirSync(dossier).filter(f => f.endsWith('.css')).sort().map(f => fs.readFileSync(path.join(dossier, f), 'utf8')).join('');
let outil; for (const p of ['esbuild', '/tmp/t/node_modules/esbuild', '/opt/npm-tools/node_modules/esbuild', __dirname + '/node_modules/esbuild']) { try { outil = require(p); break; } catch (e) {} }
if (outil) css = outil.transformSync(css, { loader: 'css', minifyWhitespace: true, legalComments: 'none', charset: 'utf8' }).code;
fs.writeFileSync(cible, '/*' + empreinte(css) + '*/\n' + css);
console.log('assets/app.css assemblé' + (outil ? ' et compacté' : ' sans compactage') + ' (' + Buffer.byteLength(css) + ' octets)');
