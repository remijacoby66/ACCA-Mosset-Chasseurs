#!/bin/sh
# Assemble les 8 morceaux de assets/js en un seul fichier assets/app.js (chargé par l'application, comme un seul programme).
# À lancer après chaque modification d'un fichier de assets/js.
cd "$(dirname "$0")/.." && cat assets/js/0*.js > assets/app.js && echo "assets/app.js assemblé ($(wc -c < assets/app.js) octets)"
