#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
target=${1:-}
if [[ ! "$target" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]; then
  echo "Usage: bash scripts/deploy.sh USER@HOST" >&2
  exit 2
fi

npm ci
npm test
npm run build

# Upload only built static assets and Node sources. The database stays on the host.
remote_dir=$(ssh "$target" 'set -eu
  command -v node >/dev/null
  node -e "if (!require(\"node:sqlite\").DatabaseSync) process.exit(1)"
  node --input-type=module -e "if (!import.meta.main) process.exit(1)"
  systemctl --user show-environment >/dev/null
  mkdir -p "$HOME/.local/share/daylist" "$HOME/.config/systemd/user"
  cd "$HOME/.local/share/daylist"
  mktemp -d release.XXXXXXXX')
[[ "$remote_dir" =~ ^release\.[[:alnum:]]+$ ]] || exit 1
tar -cf - frontend/dist backend/package.json backend/server.js backend/tasks.js |
  ssh "$target" "tar -xf - -C ~/.local/share/daylist/$remote_dir"
ssh "$target" "bash -s -- $remote_dir" <<'REMOTE'
set -euo pipefail
cd "$HOME/.local/share/daylist"
unit="$HOME/.config/systemd/user/daylist.service"
if [[ -e "$unit" ]] && ! grep -q '^# Managed by Daylist$' "$unit"; then
  echo "Existing unmanaged unit: $unit" >&2
  exit 1
fi
cat > "$unit" <<UNIT
# Managed by Daylist
[Unit]
Description=Daylist personal dashboard

[Service]
WorkingDirectory=%h/.local/share/daylist/$1
Environment=DB_PATH=%h/.local/share/daylist/tasks.sqlite
ExecStart=$(command -v node) backend/server.js
Restart=on-failure
UMask=0077

[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload
systemctl --user enable daylist.service
systemctl --user restart daylist.service
sleep 1
systemctl --user is-active --quiet daylist.service
node -e "fetch('http://127.0.0.1:3000/api/tasks').then(r=>r.json()).then(a=>{if(!Array.isArray(a))process.exit(1)})"
REMOTE
echo "Daylist is running. Keep this tunnel open and visit http://127.0.0.1:3000"
exec ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:3000:127.0.0.1:3000 "$target"
