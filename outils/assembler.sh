#!/bin/sh
# Assemble les morceaux de assets/js en un seul fichier, puis le compacte (minification) pour les téléphones.
# Les sources lisibles restent dans assets/js ; assets/app.js est le fichier compact chargé par l'application.
# À lancer après chaque modification d'un fichier de assets/js. Sans « npx terser » disponible, le fichier reste non compacté.
cd "$(dirname "$0")/.." || exit 1
# v400 : petit fichier de version, lu par l'appli pour savoir s'il y a une mise à jour (toujours tiré de index.html)
sed -n "s/.*const APP_BUILD_VERSION = '\([^']*\)'.*/\1/p" index.html | head -1 | tr -d '\n' > version.txt
LC_ALL=C; export LC_ALL  # ordre des fichiers toujours le même : celui de leur nom (01-1, 01-2 … 09, 09a …)
# Les styles : assets/css/*.css mis bout à bout dans assets/app.css (ne pas modifier app.css à la main)
cat assets/css/*.css > /tmp/app.css.$$
if ! cmp -s /tmp/app.css.$$ assets/app.css; then
  for f in assets/css/*.css; do [ "$f" -nt assets/app.css ] && neuf=1; done
  if [ -z "$neuf" ]; then rm -f /tmp/app.css.$$; echo "ARRÊT : assets/app.css a été modifié à la main. Reporter le changement dans assets/css, ou lancer outils/decouper.mjs."; exit 1; fi
  cat /tmp/app.css.$$ > assets/app.css
fi
rm -f /tmp/app.css.$$
cat assets/js/0*.js > assets/app.src.js
node outils/compacter.js assets/app.src.js assets/app.src.js 2>/dev/null
if npx --yes terser@5 assets/app.src.js --ecma 2020 --compress passes=1,keep_fargs=true --mangle --keep-fnames --comments false -o assets/app.js 2>/dev/null; then
  rm -f assets/app.src.js
  echo "assets/app.js assemblé et compacté ($(wc -c < assets/app.js) octets)"
else
  mv assets/app.src.js assets/app.js
  echo "assets/app.js assemblé sans compactage ($(wc -c < assets/app.js) octets)"
fi
node outils/plan.mjs 2>/dev/null || true  # met à jour outils/PLAN.txt (où se trouve chaque fonction)
