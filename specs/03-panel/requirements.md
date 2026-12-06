# 03 — Panel indicator: Requirements

## 1. Purpose

Add an optional top-bar indicator showing the Hijri date and the next prayer
with a countdown. It must be independent of the clock: users choose the panel
box (left, centre, right) and the position, and whether it shows the date, the
next prayer, or both.

## 2. Scope

**In scope**

- A `PanelMenu.Button` with a configurable label.
- Next-prayer resolution with the Maghrib rollover and Ramadan labels.
- Per-minute countdown refresh.
- A dropdown menu with today's prayer list and quick actions.
- Placement controls in settings.

**Out of scope**

- Notifications or alarms at prayer time (explicitly deferred).
- Alternative calculations beyond the API's profiles.

Requirement IDs use `PAN-<AREA>-<n>`.

## 3. Functional requirements

### 3.1 Presence and placement

- **PAN-PLC-1** — The indicator SHALL be hidden by default and shown when the
  user enables it.
- **PAN-PLC-2** — The user SHALL choose the panel box: left, centre, or right.
- **PAN-PLC-3** — The user SHALL choose an index position within the box.
- **PAN-PLC-4** — Changing placement SHALL move the indicator without
  restarting the shell.
- **PAN-PLC-5** — `disable()` SHALL remove the indicator and its menu.

### 3.2 Content

- **PAN-CNT-1** — The user SHALL choose the content: Hijri date, next prayer
  with countdown, or both.
- **PAN-CNT-2** — With "next prayer", the label SHALL read like `Maghrib 5:45 PM`
  and, when enabled, append a countdown `· 1h 26m`.
- **PAN-CNT-3** — With "Hijri date", the label SHALL show the Hijri day and month
  short form, e.g. `2 Jumada II`.
- **PAN-CNT-4** — An optional icon SHALL be shown before the text.
- **PAN-CNT-5** — During Ramadan, Fajr SHALL be labelled Sehri and Maghrib
  Iftar in both the label and the menu.

### 3.3 Countdown

- **PAN-TIM-1** — The countdown SHALL refresh at least once per minute.
- **PAN-TIM-2** — After the last prayer, the label SHALL switch to tomorrow's
  Fajr.
- **PAN-TIM-3** — The countdown SHALL respect the configured 12/24-hour time
  format for the absolute time.

### 3.4 Menu

- **PAN-MNU-1** — Clicking the indicator SHALL open a menu listing today's six
  prayer times, the Hijri date, and the active city and profile.
- **PAN-MNU-2** — The menu SHALL mark the next prayer.
- **PAN-MNU-3** — The menu SHALL offer "Open Preferences".
- **PAN-MNU-4** — The menu SHALL be keyboard navigable via the shell's
  `PopupMenu` infrastructure.

### 3.5 Rollover

- **PAN-ROL-1** — The displayed Hijri date in the label SHALL use the configured
  convention (after-Maghrib default).
- **PAN-ROL-2** — The next-prayer calculation SHALL be independent of the
  convention: it is the next instant after `now`, always.

## 4. Non-functional requirements

- **PAN-NFR-1** — The indicator SHALL never throw from a timer tick; errors log
  once and the label falls back to a muted dash.
- **PAN-NFR-2** — Network access SHALL happen only when a year file is missing
  or stale, never on every tick.

## 5. Traceability

See `tasks.md`.
