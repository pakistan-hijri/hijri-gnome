# 04 — Preferences: Requirements

## 1. Purpose

A preferences window that follows the GNOME HIG: aligned labelled groups, a
city picker populated from the API, a prayer profile picker, display and
placement controls, and a clear statement about data confidence and calculated
times.

## 2. Scope

**In scope**

- `prefs.js` using `Adw.PreferencesWindow` and `Adw.PreferencesPage`.
- Groups: Location, Calendar, Panel, Display, About.
- City and profile pickers loaded from `hijri-api`, with an offline fallback to
  the known lists.
- Live preview of the panel content on change.
- Reset-to-defaults action.

**Out of scope**

- Custom angles or per-prayer offsets (the API owns calculation).
- API key or account settings (the API is public).

Requirement IDs use `PRF-<AREA>-<n>`.

## 3. Functional requirements

### 3.1 Window

- **PRF-WIN-1** — The window SHALL use `Adw.PreferencesWindow` with pages built
  from `Adw.PreferencesPage` and `Adw.PreferencesGroup`.
- **PRF-WIN-2** — Every control SHALL bind bidirectionally to its GSettings key
  so a change takes effect immediately.
- **PRF-WIN-3** — The window SHALL open from the panel menu and from GNOME's
  Extensions app (`openPreferences`).

### 3.2 Location group

- **PRF-LOC-1** — A `ComboRow` SHALL list cities from `/cities.json`, showing
  name and province; when offline it SHALL list the four known cities.
- **PRF-LOC-2** — A `ComboRow` SHALL list the three prayer profiles with their
  API labels.
- **PRF-LOC-3** — A row SHALL explain that times are calculated and that the
  local mosque is authoritative.

### 3.3 Calendar group

- **PRF-CAL-1** — A `SwitchRow` SHALL enable or disable the Hijri annotation in
  the clock-menu calendar.
- **PRF-CAL-2** — The calendar switch SHALL also control Hijri date labels in
  the clock menu.
- **PRF-CAL-3** — A `ComboRow` SHALL choose the day-boundary convention:
  "After Maghrib (Islamic day)" or "At midnight".

### 3.4 Panel group

- **PRF-PAN-1** — A `SwitchRow` SHALL enable or disable the top-bar indicator.
- **PRF-PAN-2** — A `ComboRow` SHALL choose current and next prayer, current
  prayer, next prayer, Hijri date, or date and next prayer.
- **PRF-PAN-3** — A `ComboRow` SHALL choose the panel box; a `SpinRow` SHALL
  choose the position.
- **PRF-PAN-4** — A `SwitchRow` SHALL toggle the icon and another the
  countdown.

### 3.5 Display group

- **PRF-DSP-1** — A `ComboRow` SHALL choose 12-hour or 24-hour time.
- **PRF-DSP-2** — A row SHALL show the data coverage (`confirmed through …`)
  read from the index, updating when available.

### 3.6 About group

- **PRF-ABT-1** — The About page SHALL name the data source, link to
  `hijri-api`, and state the license.
- **PRF-ABT-2** — A "Reset to defaults" button SHALL reset every key.

## 4. Non-functional requirements

- **PRF-NFR-1** — Building the window SHALL NOT block on the network; rows
  populate when the city list resolves.
- **PRF-NFR-2** — A network failure SHALL degrade to the known lists without an
  error dialog.
- **PRF-NFR-3** — The window SHALL be translatable: all strings wrapped for
  gettext.

## 5. Traceability

See `tasks.md`.
