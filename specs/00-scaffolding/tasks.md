# 00 — Scaffolding: Tasks

Each task cites the requirement IDs it satisfies.

- [x] Create `metadata.json` with uuid, name, description, shell-version range,
      settings-schema, url. — SCF-PKG-1
- [x] Add `schemas/org.gnome.shell.extensions.hijri.gschema.xml` and a
      `compile:schema` script. — SCF-SET-1, SCF-PKG-4
- [x] `src/config/schema.js`: defaults and vocabulary validation. — SCF-SET-3
- [x] `src/lib/settings.js`: Gio.Settings wrapper with a change signal. —
      SCF-SET-2
- [x] `src/api/http.js`: Soup 3 GET, timeout, one retry. — SCF-API-1..3
- [x] `src/api/cache.js`: URL-keyed cache, TTL, stale fallback, atomic write. —
      SCF-API-5, SCF-NFR-2
- [x] `src/api/schema.js`: shape validators for all four payloads. — SCF-API-4
- [x] `src/api/client.js`: `HijriApi` with per-route methods and memoization. —
      SCF-API-1, SCF-API-6
- [x] `src/domain/date.js`: civil-date arithmetic and rollover. — SCF-DATE-1..3
- [x] `extension.js`: minimal `Extension` subclass that constructs the client
      and reads settings. — SCF-PKG-2, SCF-PKG-3
- [x] Tests for cache, client, and date. — SCF-NFR-1
- [x] Headless smoke: extension reaches ACTIVE with no error. — SCF-NFR-3
