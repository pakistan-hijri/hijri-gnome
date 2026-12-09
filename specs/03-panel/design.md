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

A single 30-second timer updates the current prayer, next prayer, and
countdown. Prayer year files are memoized by the client. The resolver uses
today's timetable and checks the adjacent day when needed around midnight.

## 3. Prayer status

The civil day in Pakistan selects the prayer timetable. The configured
Maghrib or midnight rollover selects the Hijri date separately. This keeps
Maghrib and Isha on the civil schedule during the evening, even after the
Hijri date advances. Before Fajr, use the previous day's published Isha when
available. Sunrise ends the Fajr slot, so the indicator reads “Between
prayers” until Dhuhr. The next prayer skips sunrise.

Ramadan fasting times use the civil day's Hijri month. Sehri and Iftar keep
their published offsets and appear in the menu beside the regular prayer
schedule.

## 4. Label formats

| Setting                         | Label                           |
| ------------------------------- | ------------------------------- |
| Current and next, countdown on  | `Asr · Maghrib in 1h 26m`       |
| Current and next, countdown off | `Asr · Maghrib 5:45 PM`         |
| Current prayer                  | `Asr`                           |
| Next prayer, countdown on       | `Maghrib 5:45 PM · 1h 26m`      |
| Hijri date                      | `2 Jumada II`                   |
| Date and next prayer            | `2 Jumada II · Maghrib 5:45 PM` |

Current and next prayer is the default. Existing stored display preferences
keep their values. The countdown switch applies wherever the next prayer
appears, and countdowns beyond 12 hours use the scheduled start time.

## 5. Menu

The panel uses a compact label, with the timetable available on click. The
menu shows the Hijri date, location, a current and next prayer summary, and
the civil day's timetable. Matching prayer rows are bold and carry “Now”
or “Next”. If the current or next prayer belongs to an adjacent day, the
summary still names it. Sehri and Iftar appear at the end of the timetable
during Ramadan.

Rows use native GNOME popup menu items. The Preferences entry calls
`extension.openPreferences()`.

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

- `test/schedule.test.js` covers prayer boundaries, the sunrise gap, Ramadan
  offsets, and service resolution across Maghrib and midnight.
- `test/panel.test.js` covers panel content modes, time formats, and countdown
  formatting.
- Headless verification checks the panel label and timetable in GNOME Shell.

## 8. Open decisions

- **OD-03-1 — Countdown cadence.** _Resolved:_ 30-second tick; the label shows
  minutes so a 30-second cadence keeps it accurate without busy-waiting.
- **OD-03-2 — Countdown threshold.** _Resolved:_ hide beyond 12 hours by
  default, and allow the countdown to be disabled.
- **OD-03-3 — Menu scope.** _Resolved:_ the timetable, prayer status, location,
  Hijri date, and Preferences. Ramadan fasting times appear when available.
