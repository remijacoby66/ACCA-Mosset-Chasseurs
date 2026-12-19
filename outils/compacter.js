// Retire l'indentation à l'intérieur des gabarits HTML (`...`) : le rendu est identique (les retours à la ligne restent).
// Utilisé par assembler.sh avant la minification. Nécessite le paquet « acorn » (npm i acorn).
const fs = require('fs');
let acorn; for (const p of ['acorn', '/tmp/t/node_modules/acorn', __dirname + '/node_modules/acorn']) { try { acorn = require(p); break; } catch (e) {} }
const [inp, outp] = process.argv.slice(2);
let src = fs.readFileSync(inp, 'utf8');
if (!acorn) { fs.writeFileSync(outp, src); console.log('acorn absent : gabarits non compactés'); process.exit(0); }
const ast = acorn.parse(src, { ecmaVersion: 'latest' }), ed = [];
(function w(n) {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'TemplateElement') { const raw = src.slice(n.start, n.end), nw = raw.replace(/\n[ \t]+/g, '\n'); if (nw !== raw) ed.push([n.start, n.end, nw]); }
  for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(w); else if (v && typeof v.type === 'string') w(v); }
})(ast);
ed.sort((a, b) => b[0] - a[0]).forEach(([a, b, t]) => { src = src.slice(0, a) + t + src.slice(b); });
fs.writeFileSync(outp, src);
