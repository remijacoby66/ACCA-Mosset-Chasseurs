#!/bin/sh
# Fabrique assets/local3d-NN (ce que les téléphones chargent) à partir des sources lisibles de outils/local3d.
# Usage : sh outils/local3d/construire.sh assets/local3d-20     (nécessite esbuild : npm i esbuild, chemin dans $ESBUILD)
S="$(cd "$(dirname "$0")" && pwd)/src"; D="$1"; E="${ESBUILD:-npx --yes esbuild}"; [ -d "$D" ] || exit 1
rm -f "$D"/*.js; rm -rf "$D/vendor/three.module.min.js"
$E "$S/local-chasse.js" "$S/createur.js" "$S/atelier.js" --bundle --splitting --format=esm --minify --target=es2020 --legal-comments=none --entry-names=[name] --chunk-names=m-[name]-[hash] --outdir="$D" --log-level=warning || exit 1
ls "$D"/*.js | sed 's/.*\///'
