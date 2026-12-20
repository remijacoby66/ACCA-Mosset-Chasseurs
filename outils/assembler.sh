#!/bin/sh
# Assemble les 8 morceaux de assets/js en un seul fichier, puis le compacte (minification) pour les téléphones.
# Les sources lisibles restent dans assets/js ; assets/app.js est le fichier compact chargé par l'application.
# À lancer après chaque modification d'un fichier de assets/js. Sans « npx terser » disponible, le fichier reste non compacté.
cd "$(dirname "$0")/.." || exit 1
# v400 : petit fichier de version, lu par l'appli pour savoir s'il y a une mise à jour (toujours tiré de index.html)
sed -n "s/.*const APP_BUILD_VERSION = '\([^']*\)'.*/\1/p" index.html | head -1 | tr -d '\n' > version.txt
cat assets/js/0*.js > assets/app.src.js
node outils/compacter.js assets/app.src.js assets/app.src.js 2>/dev/null
if npx --yes terser@5 assets/app.src.js --ecma 2020 --compress passes=1,keep_fargs=true --mangle --keep-fnames --comments false -o assets/app.js 2>/dev/null; then
  rm -f assets/app.src.js
  echo "assets/app.js assemblé et compacté ($(wc -c < assets/app.js) octets)"
else
  mv assets/app.src.js assets/app.js
  echo "assets/app.js assemblé sans compactage ($(wc -c < assets/app.js) octets)"
fi
