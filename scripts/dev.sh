#!/usr/bin/env bash
# Local dev entrypoint: keeps a stable port so NEXT_PUBLIC_* URLs (Clerk, OAuth, etc.)
# stay aligned with http://localhost:3000. Next's default behavior is to try 3001, 3002…
# when the port is busy, which breaks redirects without updating every env URL.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="${PORT:-3000}"

free_port_from_stale_next_dev() {
  if ! command -v lsof >/dev/null 2>&1; then
    return 0
  fi

  local pids
  pids="$(lsof -tiTCP:"${PORT}" -sTCP:LISTEN 2>/dev/null || true)"
  if [[ -z "${pids}" ]]; then
    return 0
  fi

  for pid in ${pids}; do
    local cmd target="" ppid pcmd
    cmd="$(ps -p "${pid}" -o args= 2>/dev/null || true)"
    # Turbo dev: the TCP listener is often "next-server …" whose parent is "node … next dev …".
    # Do not match next-server alone — production `next start` uses the same listener name.
    if echo "${cmd}" | grep -qiE '[[:space:]/]next[[:space:]]+dev([[:space:]]|$)'; then
      target="${pid}"
    elif echo "${cmd}" | grep -qi 'next-server'; then
      ppid="$(ps -p "${pid}" -o ppid= 2>/dev/null | tr -d ' ')"
      if [[ -n "${ppid}" && "${ppid}" != "0" ]]; then
        pcmd="$(ps -p "${ppid}" -o args= 2>/dev/null || true)"
        if echo "${pcmd}" | grep -qiE '[[:space:]/]next[[:space:]]+dev([[:space:]]|$)'; then
          target="${ppid}"
        fi
      fi
    fi
    if [[ -n "${target}" ]]; then
      echo "Port ${PORT} was held by a stale Next.js dev session (pid ${target}); stopping it."
      kill "${target}" 2>/dev/null || true
      local waited=0
      while [[ ${waited} -lt 40 ]]; do
        if ! lsof -tiTCP:"${PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
          return 0
        fi
        sleep 0.25
        waited=$((waited + 1))
      done
      kill -9 "${target}" 2>/dev/null || true
    fi
  done
}

cd "${ROOT_DIR}"
free_port_from_stale_next_dev

# Explicit --port disables Next's dev-only "try next port" behavior (see next-dev.js allowRetry).
exec "${ROOT_DIR}/node_modules/.bin/next" dev --turbo --hostname localhost --port "${PORT}"
