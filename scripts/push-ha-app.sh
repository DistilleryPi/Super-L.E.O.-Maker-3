#!/usr/bin/env bash
# Install or update the Super L.E.O. Math app on Home Assistant.
#
# Usage: scripts/push-ha-app.sh user@home-assistant   (or set HA_HOST)
#
# Copies homeassistant/super_leo_math/ plus dist/ (as www/) to /local_apps/super_leo_math/ over SSH
# (the Terminal & SSH app), then installs the app, or rebuilds it when the version in config.yaml
# has gone up. Never copies data/. Progress lives in the app's own /data and is not touched.
set -euo pipefail

HOST="${1:-${HA_HOST:?usage: scripts/push-ha-app.sh user@home-assistant (or set HA_HOST)}}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP=super_leo_math
SLUG="local_$APP"
REV="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo unknown)"
DIRTY="$(git -C "$ROOT" status --porcelain -- dist homeassistant 2>/dev/null | grep -q . && echo '+dirty' || true)"

ssh "$HOST" "rm -rf /local_apps/$APP.new && mkdir -p /local_apps/$APP.new/www"
tar -C "$ROOT/homeassistant/$APP" --exclude=__pycache__ -cf - . | ssh "$HOST" "tar -xf - -C /local_apps/$APP.new"
tar -C "$ROOT/dist" -cf - . | ssh "$HOST" "tar -xf - -C /local_apps/$APP.new/www"
echo "$REV$DIRTY" | ssh "$HOST" "cat > /local_apps/$APP.new/SOURCE_REVISION"
ssh "$HOST" "rm -rf /local_apps/$APP && mv /local_apps/$APP.new /local_apps/$APP && ha store reload >/dev/null"
INSTALLED="$(ssh "$HOST" "ha apps info $SLUG --raw-json | jq -r .data.version")"
if [ "$INSTALLED" = null ]; then
  ssh "$HOST" "ha apps install $SLUG"
  # The ha CLI cannot turn on the sidebar panel; the Supervisor API can.
  ssh "$HOST" "curl -fsS -X POST -H \"Authorization: Bearer \$SUPERVISOR_TOKEN\" -H 'Content-Type: application/json' http://supervisor/addons/$SLUG/options -d '{\"ingress_panel\": true}' >/dev/null"
else
  ssh "$HOST" "ha apps update $SLUG"
fi
ssh "$HOST" "ha apps start $SLUG >/dev/null 2>&1 || true; ha apps info $SLUG --raw-json | jq -c '{version: .data.version, state: .data.state, panel: .data.ingress_panel}'"
echo "Super L.E.O. Math $REV$DIRTY is on $HOST"
