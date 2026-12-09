#!/bin/bash
# Check extension startup and clock-menu rendering in an isolated GNOME Shell.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
UUID="hijri@pakistan-hijri"
WORK="$(mktemp -d)"
EXT_DIR="$WORK/data/gnome-shell/extensions/$UUID"
LOG="$WORK/shell.log"
INFO="$WORK/info.txt"

trap 'rm -rf "$WORK"' EXIT

command -v gnome-shell >/dev/null 2>&1 || { echo "gnome-shell not found; skipping smoke"; exit 0; }
command -v dbus-run-session >/dev/null 2>&1 || { echo "dbus-run-session not found; skipping smoke"; exit 0; }

mkdir -p "$EXT_DIR/schemas"
cp "$ROOT/metadata.json" "$ROOT/extension.js" "$ROOT/prefs.js" "$ROOT/stylesheet.css" "$EXT_DIR/"
mv "$EXT_DIR/extension.js" "$EXT_DIR/hijri-extension.js"
cp "$ROOT/test/smoke/calendar.js" "$EXT_DIR/extension.js"
cp "$ROOT/test/smoke/panel.js" "$EXT_DIR/panel-smoke.js"
cp -r "$ROOT/src" "$EXT_DIR/"
cp "$ROOT/schemas/org.gnome.shell.extensions.hijri.gschema.xml" "$EXT_DIR/schemas/"
glib-compile-schemas "$EXT_DIR/schemas"

export HOME="$WORK/home"
export XDG_DATA_HOME="$WORK/data"
export XDG_CONFIG_HOME="$WORK/config"
export XDG_CACHE_HOME="$WORK/cache"
export XDG_RUNTIME_DIR="$WORK/runtime"
export UUID LOG INFO
mkdir -p "$HOME" "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME"
mkdir -m 700 "$XDG_RUNTIME_DIR"

cat >"$WORK/run.sh" <<'INNER'
#!/bin/bash
set -euo pipefail
gsettings set org.gnome.shell enabled-extensions "['$UUID']"
gnome-shell --headless --virtual-monitor 1024x768 --no-x11 >"$LOG" 2>&1 &
SHELL_PID=$!
trap 'kill "$SHELL_PID" 2>/dev/null || true; wait "$SHELL_PID" 2>/dev/null || true' EXIT
for ((attempt = 0; attempt < 40; attempt++)); do
    grep -q 'EXTENSION SMOKE' "$LOG" && break
    kill -0 "$SHELL_PID" 2>/dev/null || break
    sleep 0.5
done
gnome-extensions info "$UUID" >"$INFO" 2>&1 || true
INNER
chmod +x "$WORK/run.sh"

dbus-run-session -- "$WORK/run.sh" || true

echo "--- info ---"
grep -E 'Enabled|State' "$INFO" || true

if [ -f "$LOG" ] && grep -q 'JS ERROR' "$LOG"; then
    echo "FAIL: JS error logged"
    grep -A12 -E 'JS ERROR' "$LOG" | tail -60
    exit 1
fi

if ! grep -q 'State: *ACTIVE' "$INFO"; then
    echo "FAIL: extension did not reach ACTIVE"
    [ ! -f "$LOG" ] || tail -40 "$LOG"
    exit 1
fi

if ! grep -q 'EXTENSION SMOKE PASS' "$LOG"; then
    echo "FAIL: clock menu or panel rendering check"
    grep -m1 -A12 'EXTENSION SMOKE FAIL' "$LOG" || tail -40 "$LOG"
    exit 1
fi

echo "SMOKE PASS"
