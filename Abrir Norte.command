#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
export HOST=127.0.0.1 PORT=4277
unset DATABASE_URL NORTE_DIR NORTE_PASSWORD
url="http://127.0.0.1:4277"
norte_ready() {
  curl -fsS --max-time 2 "$url/ready" 2>/dev/null | grep -q 'norte-2027'
}
if norte_ready; then
  open "$url"
  exit
fi
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 24 ? 1 : 0)'; then
  echo "Norte requiere Node.js 24 o superior."
  exit 1
fi
if [[ ! -d node_modules ]]; then npm ci; fi
if [[ ! -f dist/index.html ]]; then npm run build; fi
echo "Norte está iniciando en tu Mac. Mantén esta ventana abierta mientras lo usas."
(
  for intento in {1..50}; do
    if norte_ready; then open "$url"; exit; fi
    sleep 0.2
  done
) &
exec node server.mjs
