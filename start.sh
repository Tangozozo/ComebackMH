#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERREUR] Node.js 20+ est requis : https://nodejs.org/" >&2
  exit 1
fi

if [ ! -f "site/index.html" ]; then
  echo "[INFO] Dossier site/ absent ou incomplet. Consultez README.md." >&2
  exit 1
fi

URL="http://localhost:${PORT:-2013}/home"
echo "Démarrage de ComebackMH sur ${URL} ..."
if command -v open >/dev/null 2>&1; then
  (sleep 1 && open "$URL") &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "$URL") &
fi

exec node server.mjs
