# 03 — Panel indicator: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

Dependencies: milestones 00–02.

## 1. Widget

`PanelIndicator` extends `PanelMenu.Button`, created with
`new PanelIndicator(extension)` and added with:

```js
this._indicator = new PanelIndicator(ext);
Main.panel.addToStatusArea('hijri-indicator', this._indicator, position, box);
```

The button holds a horizontal `St.BoxLayout` with an optional `St.Icon` and one
or two `St.Label`s. Only meaningful fragments are added, so the fallback for
"next prayer only" and "date only" needs no placeholder.

## 2. Refresh loop

A single `GLib.timeout_add_seconds(PRIORITY_DEFAULT, 30, tick)` recomputes the
countdown from the already-loaded data and updates label text. A `WallClock`
`notify::clock` connection gives a precise minute boundary for the date change.
Both are removed in `destroy()`. Because prayer files are memoized, the tick does
no I/O; a year rollover triggers one fetch, guarded by an in-flight flag.

## 3. Resolution

`resolvePanelView({ now, settings, calendar, prayer })` is pure and returns:

```js
{
  hijri: { day, month, year, monthName, confidence } | null,
  next: { id, label, at, minutes, isTomorrow } | null,
  ramadan: boolean,
  ok: boolean,
}
```

It reuses `resolveDisplayDate` for the Hijri date and `nextEvent` for the
countdown, so the indicator and the CLI agree. The label formatter in
`src/render/panel.js` turns the view into the short string.

## 4. Label formats

| Content          | Label                       |
| ---------------- | --------------------------- |
| date             | `2 Jumada II`               |
| next             | `Maghrib 5:45 PM`           |
| next + countdown | `Maghrib 5:45 PM · 1h 26m`  |
| both             | `2 Jumada II · Asr 4:09 PM` |
| Ramadan next     | `Iftar 5:45 PM · 12m`       |

The separator is a middle dot; the countdown is omitted when more than 12 hours
away to avoid noise, controlled by a setting.

## 5. Menu

```
  Hijri
  2 Jumada al-Thani 1448
  Karachi · Sunni (Hanafi)
  ─────────────────────
  Fajr      5:28 AM
  Sunrise   6:47 AM
  Dhuhr    12:16 PM
  Asr       4:09 PM   ▸ next
  Maghrib   5:45 PM
  Isha      7:04 PM
  ─────────────────────
  Preferences…
```

Rows are non-reactive `St.BoxLayout`s inside `PopupMenu.PopupMenuItem` variants;
the "Preferences…" item calls `extension.openPreferences()`.

## 6. Placement

GSettings `panel-box` (enum string: `left|center|right`) and `panel-position`
(int, default 0). On a settings change the extension destroys and re-adds the
indicator. `addToStatusArea` refuses a duplicate role, so removal happens first.

### 6.1 Inner padding

The indicator's own breathing room is applied to the label inside it, not to
the panel button. `PanelMenu.Button` sizes from the theme lengths
`-natural-hpadding`/`-minimum-hpadding`, which belong to the panel's overall
layout and should stay under the user's control; widening them would push the
indicator away from its neighbour rather than give the prayer text room.

Padding the label instead keeps the extra space around the text:

```css
.hijri-panel-label {
  padding: 0 6px;
}
```

Because the label can be narrow (`Maghrib 5:45 PM`) a few pixels each side is
enough to stop it looking pinched without changing the indicator's footprint.

## 7. Testing strategy

- `test/domain/schedule.test.js`: next-event ordering, countdown rounding,
  Ramadan labels, tomorrow fallback.
- `test/render/panel.test.js`: label formatting for every content mode and time
  format.
- Headless smoke: indicator added when enabled, removed on disable, label
  non-empty when data is available.

## 8. Open decisions

- **OD-03-1 — Countdown cadence.** _Resolved:_ 30-second tick; the label shows
  minutes so a 30-second cadence keeps it accurate without busy-waiting.
- **OD-03-2 — Countdown threshold.** _Resolved:_ hide beyond 12 hours by
  default; settings can keep it always on.
- **OD-03-3 — Menu scope.** _Resolved:_ the six prayers, the date, the city and
  profile, and a Preferences entry. No alarm controls in this milestone.
