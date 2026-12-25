#!/bin/sh
# Remet les anciens gros fichiers (04-chef.js, 08-confort.js, app.css…) à la place des petits. Contenu identique.
# Sert à réunir une livraison faite avec l'ancien découpage. Ensuite : node outils/decouper.mjs
cd "$(dirname "$0")/.." || exit 1
node -e "
const fs=require('fs'),M=JSON.parse(fs.readFileSync('outils/decoupe.json'));
for(const [f,L] of Object.entries(M)){ if(!L.every(x=>fs.existsSync(x[0]))){console.log('déjà regroupé :',f);continue}
 fs.writeFileSync(f,L.map(x=>fs.readFileSync(x[0],'utf8')).join('')); L.forEach(x=>fs.unlinkSync(x[0])); console.log('regroupé :',f); }"
