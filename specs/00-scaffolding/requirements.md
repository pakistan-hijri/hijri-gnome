# 00 — Scaffolding: Requirements

## 1. Purpose

Establish the extension skeleton, settings schema, data client, and pure domain
core that every later milestone builds on. This milestone ships no visible UI
beyond a stub that proves the extension loads and can read settings and data.

## 2. Scope

**In scope**

- A valid GNOME Shell extension package (`metadata.json`, `extension.js`,
  `prefs.js`, schema, stylesheet).
- GSettings schema with documented defaults.
- Soup 3 HTTP client with timeout, one retry, and a URL-keyed cache.
- Pure domain helpers: Pakistan civil-date arithmetic and day rollover.
- Unit tests for the client and domain helpers.

**Out of scope**

- Any calendar or panel UI (milestones 02 and 03).
- Prayer scheduling (milestone 03).
- Preferences UI (milestone 04).

Requirement IDs use `SCF-<AREA>-<n>`.

## 3. Functional requirements

### 3.1 Package

- **SCF-PKG-1** — The extension SHALL declare `uuid`, `name`, `description`,
  `shell-version`, `settings-schema`, and `url` in `metadata.json`.
- **SCF-PKG-2** — `extension.js` SHALL export a default class extending
  `Extension` with `enable()` and `disable()`.
- **SCF-PKG-3** — `disable()` SHALL reverse every change `enable()` makes and
  drop every reference so the extension can be enabled again cleanly.
- **SCF-PKG-4** — The extension SHALL bundle a compiled GSettings schema named
  `org.gnome.shell.extensions.hijri`.

### 3.2 Settings

- **SCF-SET-1** — Settings SHALL define `city` (default `karachi`), `profile`
  (default `sunni_hanafi`), `convention` (default `after-maghrib`),
  `time-format` (default `12h`), `api-base-url`, and the panel/calendar toggles
  introduced by later milestones.
- **SCF-SET-2** — The settings wrapper SHALL expose a change signal so the
  extension can react without polling.
- **SCF-SET-3** — Invalid stored values SHALL fall back to defaults rather than
  throwing.

### 3.3 Data client

- **SCF-API-1** — The client SHALL fetch `cities.json`, `hijri/index.json`,
  `hijri/calendar/<year>.json`, and `prayer/<city>/<profile>/<year>.json` from
  the configured base URL.
- **SCF-API-2** — A request SHALL time out after 10 seconds and be retried once
  for network errors and 5xx responses.
- **SCF-API-3** — A 4xx response SHALL not be retried and SHALL surface as a
  typed error naming the route.
- **SCF-API-4** — Every payload SHALL be validated for the fields the extension
  reads; an invalid payload SHALL be an error, never partial data.
- **SCF-API-5** — Responses SHALL be cached by URL with the TTLs in
  `architecture.md` §7; a stale entry SHALL be served when the network fails.
- **SCF-API-6** — Year files SHALL be memoized in memory for the session.

### 3.4 Date domain

- **SCF-DATE-1** — `todayInPakistan(now)` SHALL return the civil date in
  `Asia/Karachi` as `YYYY-MM-DD`, independent of the machine timezone.
- **SCF-DATE-2** — `addDays`, `weekday`, and `isValidIsoDate` SHALL be pure and
  correct across month and year boundaries.
- **SCF-DATE-3** — `resolveDisplayDate` SHALL advance one day when the
  convention is after-Maghrib and `now >= maghrib`, and SHALL NOT advance for
  the midnight convention or a missing Maghrib.

## 4. Non-functional requirements

- **SCF-NFR-1** — Domain code SHALL be testable under Node with no GNOME
  typelibs.
- **SCF-NFR-2** — Cache writes SHALL be atomic and confined to the cache
  directory.
- **SCF-NFR-3** — Enabling the extension SHALL NOT log errors in a headless
  shell smoke test.

## 5. Traceability

See `tasks.md`. Layout is in `design.md`.
