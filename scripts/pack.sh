#!/bin/bash
# Build an installable .shell-extension.zip using the official packer.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$ROOT/build"
UUID="hijri@pakistan-hijri"

rm -rf "$BUILD"
mkdir -p "$BUILD/stage/schemas"

STAGE="$BUILD/stage"
cp "$ROOT/metadata.json" "$ROOT/extension.js" "$ROOT/prefs.js" "$ROOT/stylesheet.css" "$STAGE/"
cp -r "$ROOT/src" "$STAGE/"
cp "$ROOT/schemas/org.gnome.shell.extensions.hijri.gschema.xml" "$STAGE/schemas/"

(
    cd "$STAGE"
    glib-compile-schemas schemas
    gnome-extensions pack --force \
        --extra-source=src \
        --schema=schemas/org.gnome.shell.extensions.hijri.gschema.xml \
        --out-dir="$BUILD" \
        . >/dev/null
)

rm -rf "$STAGE"
echo "Packed: $BUILD/$UUID.shell-extension.zip"
