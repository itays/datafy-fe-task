#!/usr/bin/env bash
# Start, check, and stop isolated dev-server instances of the volume review app.
#
#   app.sh start [PORT] [KEY=VALUE ...]  start an instance (default port 3107)
#   app.sh doctor [PORT]                 read-only health check
#   app.sh stop [PORT]                   stop an instance this script started
#   app.sh list                          list instances this script started
#
# State for each instance lives in .verify/run/<port>/ (pid, env, log).
# Evidence belongs in .verify/evidence/ and is never touched by this script.
set -euo pipefail

ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
RUN_ROOT="$ROOT/.verify/run"
TITLE="Storage volume waste review · Datafy"
ALLOWED_ENV="SIMULATE_LATENCY_MS SIMULATE_LOAD_ERROR SIMULATE_SAVE_ERROR VOLUMES_FIXTURE"

die() { echo "error: $*" >&2; exit 1; }
run_dir() { echo "$RUN_ROOT/$1"; }
listener_pid() { lsof -nP -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | head -1 || true; }

start() {
  local port="${1:-3107}"
  [[ "$port" =~ ^[0-9]+$ ]] || die "port must be a number, got '$port'"
  shift || true
  local dir; dir="$(run_dir "$port")"
  [[ -f "$dir/pid" ]] && die "instance on $port already started (pid $(cat "$dir/pid")). Run: $0 stop $port"
  local holder; holder="$(listener_pid "$port")"
  [[ -n "$holder" ]] && die "port $port is held by pid $holder, which this script did not start. Pick another port."

  local env_args=()
  for kv in "$@"; do
    local key="${kv%%=*}"
    [[ " $ALLOWED_ENV " == *" $key "* ]] || die "unknown env '$key'. Allowed: $ALLOWED_ENV"
    env_args+=("$kv")
  done

  mkdir -p "$dir"
  printf '%s\n' "${env_args[@]+"${env_args[@]}"}" > "$dir/env"
  # set -m gives the server its own process group, so stop can kill exactly it.
  set -m
  (cd "$ROOT" && exec env "${env_args[@]+"${env_args[@]}"}" \
    ./node_modules/.bin/vite dev --host 127.0.0.1 --port "$port" --strictPort) \
    > "$dir/log" 2>&1 &
  local pid=$!
  set +m
  echo "$pid" > "$dir/pid"

  # Ready means the API answers and the page renders, not just that the port opens.
  for _ in $(seq 1 60); do
    if ! kill -0 "$pid" 2>/dev/null; then
      tail -20 "$dir/log" >&2; rm -rf "$dir"; die "server exited during startup"
    fi
    if curl -fsS "http://127.0.0.1:$port/api/volumes" >/dev/null 2>&1 \
      && curl -fsS "http://127.0.0.1:$port/" 2>/dev/null | grep -q "$TITLE"; then
      echo "ready: http://127.0.0.1:$port (pid $pid, env: ${env_args[*]:-none})"
      return 0
    fi
    sleep 0.5
  done
  tail -20 "$dir/log" >&2
  die "not ready after 30s; log at $dir/log (instance left running, run: $0 stop $port)"
}

doctor() {
  local port="${1:-3107}"
  local dir; dir="$(run_dir "$port")"
  local ok=1
  [[ -f "$dir/pid" ]] || die "no instance started by this script on $port"
  local pid; pid="$(cat "$dir/pid")"
  if kill -0 "$pid" 2>/dev/null; then echo "process: pid $pid alive"; else echo "process: pid $pid DEAD"; ok=0; fi

  local holder; holder="$(listener_pid "$port")"
  # The listener is vite's node process, a member of our process group.
  if [[ -n "$holder" ]] && [[ "$(ps -o pgid= -p "$holder" | tr -d ' ')" == "$pid" ]]; then
    echo "port: $port owned by our process group"
  else
    echo "port: $port NOT owned by us (listener pid: ${holder:-none})"; ok=0
  fi

  echo "env: $(tr '\n' ' ' < "$dir/env")"
  echo "checkout: $ROOT @ $(git -C "$ROOT" rev-parse --short HEAD) ($(git -C "$ROOT" branch --show-current))"

  local status body
  status="$(curl -s -o /tmp/verify-doctor-$$ -w '%{http_code}' "http://127.0.0.1:$port/api/volumes" || true)"
  body="$(cat /tmp/verify-doctor-$$ 2>/dev/null || true)"; rm -f /tmp/verify-doctor-$$
  echo "api: GET /api/volumes -> $status"
  [[ "$status" == "200" ]] || ok=0
  if [[ "$status" == "200" ]]; then
    echo "totals: $(printf '%s' "$body" | grep -o '"totals":{[^}]*}')"
  fi
  if curl -fsS "http://127.0.0.1:$port/" 2>/dev/null | grep -q "$TITLE"; then
    echo "page: title ok"
  else
    echo "page: title MISSING"; ok=0
  fi
  [[ "$ok" == 1 ]] && echo "doctor: OK" || { echo "doctor: FAIL"; exit 1; }
}

stop() {
  local port="${1:-3107}"
  local dir; dir="$(run_dir "$port")"
  [[ -f "$dir/pid" ]] || { echo "no instance started by this script on $port"; return 0; }
  local pid; pid="$(cat "$dir/pid")"
  kill -TERM -- "-$pid" 2>/dev/null || true
  for _ in $(seq 1 20); do kill -0 "$pid" 2>/dev/null || break; sleep 0.25; done
  kill -KILL -- "-$pid" 2>/dev/null || true
  rm -rf "$dir"
  echo "stopped instance on $port (process group $pid)"
}

list() {
  [[ -d "$RUN_ROOT" ]] || { echo "none"; return 0; }
  local found=0
  for dir in "$RUN_ROOT"/*/; do
    [[ -f "$dir/pid" ]] || continue
    found=1
    echo "$(basename "$dir"): pid $(cat "$dir/pid") env: $(tr '\n' ' ' < "$dir/env")"
  done
  [[ "$found" == 1 ]] || echo "none"
}

cmd="${1:-}"; shift || true
case "$cmd" in
  start) start "$@" ;;
  doctor) doctor "$@" ;;
  stop) stop "$@" ;;
  list) list ;;
  *) sed -n '2,10p' "$0"; exit 2 ;;
esac
