#!/bin/bash
# Load the extension in a headless GNOME Shell, enable it over D-Bus, and fail if
# the shell reports a JS error for the extension or the extension never reaches
# ACTIVE. Uses an isolated HOME so the user's session is untouched.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
UUID="hijri@pakistan-hijri"
WORK="$(mktemp -d)"
EXT_DIR="$WORK/data/gnome-shell/extensions/$UUID"
LOG="$WORK/shell.log"
INFO="$WORK/info.txt"

cleanup() {
    if [ -n "${SHELL_PID:-}" ] && kill -0 "$SHELL_PID" 2>/dev/null; then
        kill "$SHELL_PID" 2>/dev/null || true
        wait "$SHELL_PID" 2>/dev/null || true
    fi
    rm -rf "$WORK"
}
trap cleanup EXIT

command -v gnome-shell >/dev/null 2>&1 || { echo "gnome-shell not found; skipping smoke"; exit 0; }
command -v dbus-run-session >/dev/null 2>&1 || { echo "dbus-run-session not found; skipping smoke"; exit 0; }

mkdir -p "$EXT_DIR/schemas"
cp "$ROOT/metadata.json" "$ROOT/extension.js" "$ROOT/prefs.js" "$ROOT/stylesheet.css" "$EXT_DIR/"
cp -r "$ROOT/src" "$EXT_DIR/"
cp "$ROOT/schemas/org.gnome.shell.extensions.hijri.gschema.xml" "$EXT_DIR/schemas/"
glib-compile-schemas "$EXT_DIR/schemas"

export HOME="$WORK/home"
export XDG_DATA_HOME="$WORK/data"
export XDG_CONFIG_HOME="$WORK/config"
export XDG_CACHE_HOME="$WORK/cache"
export UUID LOG INFO
mkdir -p "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME"

cat >"$WORK/run.sh" <<'INNER'
#!/bin/bash
gnome-shell --headless --virtual-monitor 1024x768 --no-x11 >"$LOG" 2>&1 &
SHELL_PID=$!
sleep 9
gnome-extensions enable "$UUID" >/dev/null 2>&1 || true
sleep 4
gnome-extensions info "$UUID" >"$INFO" 2>&1 || true
kill "$SHELL_PID" 2>/dev/null || true
wait "$SHELL_PID" 2>/dev/null || true
INNER
chmod +x "$WORK/run.sh"

dbus-run-session -- "$WORK/run.sh" || true

echo "--- info ---"
grep -E 'Enabled|State' "$INFO" || true

if grep -q 'JS ERROR' "$LOG"; then
    echo "FAIL: JS error logged"
    grep -E 'JS ERROR' "$LOG" | tail -20
    exit 1
fi

if ! grep -q 'State: *ACTIVE' "$INFO"; then
    echo "FAIL: extension did not reach ACTIVE"
    tail -40 "$LOG"
    exit 1
fi

echo "SMOKE PASS"
