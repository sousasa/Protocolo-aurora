#!/usr/bin/env bash
# Protocolo Aurora — inicia o jogo no navegador, sem sudo.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

SEM_NAVEGADOR=0
if [[ "${1:-}" == "--sem-navegador" ]]; then
  SEM_NAVEGADOR=1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 não foi encontrado."
  echo "No Linux Mint ele costuma vir instalado. Sem ele, abra o arquivo index.html no navegador."
  exit 1
fi

PORT="$(python3 - <<'PY'
import socket
for port in range(8765, 8865):
    sock = socket.socket()
    try:
        sock.bind(("127.0.0.1", port))
        sock.close()
        print(port)
        break
    except OSError:
        sock.close()
else:
    raise SystemExit("Nenhuma porta livre entre 8765 e 8864.")
PY
)"

URL="http://127.0.0.1:${PORT}/"

python3 -m http.server "$PORT" --bind 127.0.0.1 >/tmp/protocolo-aurora-server.log 2>&1 &
SERVER_PID=$!

cleanup() {
  if kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

for _ in $(seq 1 30); do
  if python3 - "$PORT" <<'PY'
import socket, sys
port = int(sys.argv[1])
sock = socket.socket()
sock.settimeout(0.2)
try:
    sock.connect(("127.0.0.1", port))
except OSError:
    raise SystemExit(1)
else:
    sock.close()
PY
  then
    break
  fi
  sleep 0.1
done

echo "Protocolo Aurora está em ${URL}"
echo "Deixe este terminal aberto enquanto joga. Para encerrar, pressione Ctrl+C."
echo "Clique em INICIAR no jogo para ouvir a trilha e os efeitos originais."

if [[ "$SEM_NAVEGADOR" -eq 0 ]]; then
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v gio >/dev/null 2>&1; then
    gio open "$URL" >/dev/null 2>&1 || true
  else
    echo "Abra o endereço acima no navegador."
  fi
fi

wait "$SERVER_PID"
