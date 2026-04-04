#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_FILE="${PID_FILE:-/tmp/dopamyn-web-dev.pid}"
LOG_FILE="${LOG_FILE:-/tmp/dopamyn-web-dev.log}"
PORT="${PORT:-3000}"
HOST="${HOST:-localhost}"

find_listener_pid() {
  if command -v lsof >/dev/null 2>&1; then
    lsof -tiTCP:"${PORT}" -sTCP:LISTEN 2>/dev/null | head -n 1
    return 0
  fi

  return 1
}

is_running() {
  local listener_pid
  listener_pid="$(find_listener_pid || true)"
  if [[ -n "${listener_pid}" ]]; then
    echo "${listener_pid}" > "$PID_FILE"
    return 0
  fi

  if [[ ! -f "$PID_FILE" ]]; then
    return 1
  fi

  local pid
  pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -z "${pid}" ]]; then
    return 1
  fi

  if kill -0 "$pid" 2>/dev/null; then
    return 0
  fi

  rm -f "$PID_FILE"
  return 1
}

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

start() {
  if is_running; then
    echo "Dev server already running (pid: $(cat "$PID_FILE"))."
    exit 0
  fi

  rm -f "$PID_FILE"
  cd "$ROOT_DIR"
  free_port_from_stale_next_dev
  nohup "$ROOT_DIR/node_modules/.bin/next" dev --turbo --hostname "$HOST" --port "$PORT" >"$LOG_FILE" 2>&1 &
  local pid=$!

  local max_wait=40
  local elapsed=0
  while [[ $elapsed -lt $max_wait ]]; do
    if curl -fsS "http://${HOST}:${PORT}" >/dev/null 2>&1; then
      local listener_pid
      listener_pid="$(find_listener_pid || true)"
      if [[ -n "${listener_pid}" ]]; then
        echo "${listener_pid}" > "$PID_FILE"
      else
        echo "$pid" > "$PID_FILE"
      fi
      echo "Dev server started on http://localhost:${PORT} (pid: $(cat "$PID_FILE"))."
      echo "Log file: ${LOG_FILE}"
      exit 0
    fi
    sleep 1
    elapsed=$((elapsed + 1))
  done

  echo "Dev server process started (pid: ${pid}) but did not become ready in ${max_wait}s."
  echo "Check logs: ${LOG_FILE}"
  exit 1
}

stop() {
  if ! is_running; then
    rm -f "$PID_FILE"
    echo "Dev server is not running."
    exit 0
  fi

  local pid
  pid="$(cat "$PID_FILE")"
  kill "$pid" 2>/dev/null || true

  for _ in {1..20}; do
    if ! kill -0 "$pid" 2>/dev/null; then
      rm -f "$PID_FILE"
      echo "Stopped dev server (pid: ${pid})."
      exit 0
    fi
    sleep 0.5
  done

  kill -9 "$pid" 2>/dev/null || true
  rm -f "$PID_FILE"
  echo "Force-stopped dev server (pid: ${pid})."
}

status() {
  if is_running; then
    local pid
    pid="$(cat "$PID_FILE")"
    echo "Dev server running (pid: ${pid}) on http://localhost:${PORT} (host bind: ${HOST})"
    exit 0
  fi
  echo "Dev server is not running."
  exit 1
}

restart() {
  "$0" stop >/dev/null 2>&1 || true
  "$0" start
}

case "${1:-}" in
  start) start ;;
  stop) stop ;;
  status) status ;;
  restart) restart ;;
  *)
    echo "Usage: $0 {start|stop|status|restart}"
    exit 2
    ;;
esac
