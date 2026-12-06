# Architecture

The system overview for `hijri-gnome`. Milestone-specific rationale lives in
`specs/<milestone>/design.md`; this document records the stable shape those
milestones share.

## 1. Problem and audience

A Pakistani GNOME desktop user wants the Hijri date and, optionally, the next
prayer to be visible without opening a terminal: in the clock menu calendar and
on the top bar. The dates and times must be trustworthy, auditable, and honest
about uncertainty. The extension is a reader of
[`hijri-api`](https://github.com/pakistan-hijri/hijri-api), not a second source
of truth.

Goals:

- A Hijri calendar integrated into the GNOME clock menu, reusing the shell's
  own calendar so it looks and behaves natively.
- On each Gregorian calendar cell, the corresponding Hijri day beneath it, and
  the Hijri month name in the calendar header.
- An optional top-bar indicator showing the Hijri date and the next prayer with
  a countdown, positionable independently of the clock.
- A preferences window that follows the GNOME Human Interface Guidelines.
- Correct handling of the Islamic day boundary at Maghrib.
- Ramadan-aware Sehri/Iftar labels.
- Offline tolerance through a bounded local cache.

Non-goals:

- Computing Hijri dates or prayer times locally.
- Supporting cities or calculation methods the API does not publish.
- Replacing the shell's Gregorian calendar; the extension augments it.
- Accounts, telemetry, or network writes.

## 2. Data source contract

Base URL: `https://pakistan-hijri.github.io/hijri-api`, overridable in settings.

| Route                                           | Purpose                                                                                 |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/cities.json`                                  | Onboarding and validation: `id`, `name`, `province`, coordinates, timezone.             |
| `/hijri/index.json`                             | Coverage start, generated time, baseline, available Hijri years.                        |
| `/hijri/calendar/<hijriYear>.json`              | `days[YYYY-MM-DD]` → Hijri date, month names, confidence, optional sources.             |
| `/prayer/<city>/<profile>/<gregorianYear>.json` | Metadata, Sehri/Iftar offsets, `days[YYYY-MM-DD].times` as ISO datetimes with `+05:00`. |

Profiles published by the API: `sunni_hanafi`, `sunni_asr1`, `shia_jafari`.
Cities today: `karachi`, `lahore`, `peshawar`, `quetta`. Both lists are treated
as external data.

Confidence is part of the contract. `confirmed` means a verified month-start
record exists; `estimated`, `predicted`, and `unconfirmed` are not official. The
extension surfaces the value; it never upgrades or rewrites it.

## 3. Design principles

1. **Read, don't compute.** All dates and prayer times come from the API. The
   only time arithmetic is comparing instants, adding a day, applying the
   published Sehri/Iftar offsets, and formatting.
2. **Augment, don't fork.** The clock menu calendar is the shell's `Calendar`;
   the extension decorates it in place rather than replacing it.
3. **Pure core, shell adapters at the edges.** Resolution and formatting are
   pure functions over typed data plus an injected clock. Network, filesystem,
   settings, and St actors live behind adapters.
4. **Uncertainty is visible.** Non-confirmed months carry a warning in the
   calendar header and the indicator tooltip.
5. **Follow the user's theme.** Colours come from the shell theme and the
   desktop accent colour; nothing is hard-coded where a theme variable exists.
6. **Small modules with one reason to change.** The module map in §5 is
   authoritative.

## 4. Execution flow

```mermaid
flowchart TD
    clock["GNOME WallClock tick"] --> settings["settings: city, profile, convention"]
    settings --> fetch["api: cached year files"]
    fetch --> resolve["domain: civil date → Hijri + rollover"]
    resolve --> calendar["domain: month grid model"]
    resolve --> panel["domain: next prayer"]
    calendar --> patch["ui: decorate clock-menu Calendar"]
    panel --> indicator["ui: panel indicator"]
    resolve --> header["ui: Hijri header line"]
```

The refresh loop is owned by the extension, not the calendar. A single
`WallClock` tick every minute drives the panel countdown; the calendar is
re-decorated whenever it rebuilds, whenever the displayed month changes, and
whenever new data lands.

## 5. Module map

```
extension.js             entry point: wire settings, data, UI
prefs.js                 preferences window
src/
  api/
    http.js              Soup 3 GET with timeout and one retry
    cache.js             URL-keyed JSON cache with TTLs and stale fallback
    schema.js            shape validation for every external payload
    client.js            HijriApi: cities, index, calendar year, prayer year
  domain/
    date.js              Pakistan civil-date arithmetic, weekday, add days
    calendar.js          build the Hijri month grid from published days
    schedule.js          prayer ordering, next event, Ramadan offsets
    view.js              compose today/panel/calendar view models
  config/
    schema.js            settings defaults, vocabularies, validation
    paths.js             cache directory resolution
  render/
    time.js              ISO → 12/24-hour display, countdown text
    text.js              month-name and confidence helpers
  ui/
    panelIndicator.js    optional top-bar indicator
    calendarPatch.js     decorate the clock-menu calendar in place
    hijriSection.js      Hijri row in the clock menu displays column
  lib/
    emitter.js           minimal typed event emitter
    settings.js          Gio.Settings wrapper with change signals
```

Dependency direction is `extension → ui → domain → {api, config}`, with `render`
pure and shared. `domain` and `render` import only standard library types; they
do not import St, Gio, Soup, or the shell.

## 6. Date semantics

All civil dates are `YYYY-MM-DD` in `Asia/Karachi`.

- **Default convention: after Maghrib.** Before today's Maghrib, the display
  date is the civil date. At or after it, the display date advances one civil
  day. Settings can switch to midnight.
- **Calendar cells** are keyed by Gregorian date, exactly as the shell lays them
  out, so no re-indexing is needed.
- **Ramadan:** a display day with `month === 9` gets
  `sehriEnds = fajr + sehri_offset_min` and `iftar = maghrib + iftar_offset_min`.
  Outside Ramadan the pair is absent.
- **Next event:** the next instant strictly after `now` among Fajr, Sunrise,
  Dhuhr, Asr, Maghrib, and Isha for the display day, loading the next day's
  Fajr when required.

## 7. Configuration and cache

Settings live in a GSettings schema bundled with the extension. Cache files
live under `$XDG_CACHE_HOME/hijri-gnome/` (or `~/.cache/hijri-gnome/`).

Cache TTLs:

| Data                                   | TTL      | Reason                                   |
| -------------------------------------- | -------- | ---------------------------------------- |
| `/cities.json`                         | 7 days   | Changes rarely.                          |
| `/hijri/index.json`                    | 7 days   | Coverage metadata changes slowly.        |
| `/hijri/calendar/<year>.json`          | 12 hours | Confirmations can land after a sighting. |
| `/prayer/<city>/<profile>/<year>.json` | 30 days  | Precomputed and stable for the year.     |

On network failure the client uses stale cache of any age and logs one warning.
Cache writes are atomic: write a temporary file in the same directory, then
rename.

## 8. Failure modes

| Failure                                      | Behaviour                                                          |
| -------------------------------------------- | ------------------------------------------------------------------ |
| Network unavailable, fresh cache exists      | Serve cache silently if within TTL.                                |
| Network unavailable, only stale cache exists | Serve stale data and log one warning.                              |
| Network unavailable, no cache                | Panel shows a muted dash; the calendar keeps its Gregorian layout. |
| Date before `coverage_start`                 | That cell carries no Hijri number.                                 |
| Date beyond published years                  | Cells outside coverage carry no Hijri number.                      |
| Prayer year not published                    | The panel indicator hides its prayer line.                         |
| Unknown city/profile                         | Fall back to the documented default and note it in preferences.    |

The extension never shows partial or invented data. A missing Hijri number is
the honest representation of an uncovered day.

## 9. Testing strategy

- **Unit tests** cover date arithmetic, rollover, month-grid assembly, next-event
  selection, Sehri/Iftar offsets, cache TTL and stale fallback, and time
  formatting. They run under Node against the pure modules.
- **Fakes at the seams:** a fetch function, a clock, a temporary cache
  directory. No live network in the suite.
- **Headless smoke** loads the built extension in `gnome-shell --headless`,
  enables it over D-Bus, and asserts it reaches `ACTIVE` without a JS error. It
  is a manual or CI-optional step, recorded in `docs/`.
- **Live smoke** against the published API is manual and recorded.

## 10. Dependencies

Runtime: GLib, Gio, Soup 3, St, Clutter, Shell — all provided by GNOME Shell.
No third-party JavaScript dependencies. Build and test tooling is Node-based
(ESLint, Prettier, Vitest) and never ships in the extension bundle.

## 11. Open decisions

- **OD-00-1 — GNOME Shell support range.** _Resolved:_ 45 through 50. The
  calendar internals used here are stable across that range; the extension
  feature-detects what it needs.
- **OD-00-2 — Calendar integration approach.** _Resolved:_ decorate the
  shell's existing calendar in place; do not replace it.
- **OD-00-3 — Panel placement.** _Resolved:_ a `PanelMenu.Button` added with
  `Main.panel.addToStatusArea`, with a configurable box (left/center/right) and
  position, so it is independent of the clock.
- **OD-00-4 — Data source.** _Resolved:_ read `hijri-api` only; no local
  computation.
