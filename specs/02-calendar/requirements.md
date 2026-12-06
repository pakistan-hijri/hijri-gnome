# 02 — Calendar integration: Requirements

## 1. Purpose

Integrate the Hijri calendar into the GNOME clock menu by decorating the shell's
own calendar in place: a Hijri month name in the header, a Hijri day number in
each Gregorian cell, a today marker that respects the Maghrib convention, and an
optional Hijri details row in the clock menu.

## 2. Scope

**In scope**

- Decorate `Main.panel.statusArea.dateMenu._calendar` without replacing it.
- Hijri header line under the Gregorian month label.
- Hijri day number beneath the Gregorian number in each day cell.
- Today highlight consistent with the Maghrib convention.
- Reaction to month navigation and to new data.
- A Hijri details row in the clock menu's displays column (today's Hijri date,
  confidence, Ramadan note).

**Out of scope**

- The top-bar indicator (milestone 03).
- Preferences (milestone 04).

Requirement IDs use `CAL-<AREA>-<n>`.

## 3. Functional requirements

### 3.1 Decoration

- **CAL-DEC-1** — The extension SHALL reuse the shell's `Calendar` instance and
  SHALL NOT remove or replace it.
- **CAL-DEC-2** — Each day cell SHALL show the Gregorian day number as the shell
  does, with the Hijri day number on a second, smaller line.
- **CAL-DEC-3** — The cell SHALL be laid out so both numbers are vertically
  centred and the cell keeps the shell's circular today background.
- **CAL-DEC-4** — A cell whose Gregorian date is outside coverage SHALL show
  only the Gregorian number.
- **CAL-DEC-5** — The decoration SHALL update when the user navigates months
  and when data for the new month arrives, without rebuilding the calendar.

### 3.2 Header

- **CAL-HDR-1** — The header SHALL append a smaller Hijri month-and-year line
  beneath the Gregorian month label, e.g. `Jumada al-Thani 1448`.
- **CAL-HDR-2** — When the Gregorian month touches two Hijri months, the header
  SHALL show both, e.g. `Jumada al-Thani – Rajab 1448`.
- **CAL-HDR-3** — The header line SHALL reflect the Hijri month(s) of the
  displayed Gregorian month, updating on navigation.

### 3.3 Today marker

- **CAL-TOD-1** — The cell marked as today SHALL correspond to the display date
  resolved with the configured convention.
- **CAL-TOD-2** — When the convention is after-Maghrib and the current instant
  is past Maghrib, the Hijri number shown for "today" SHALL be the advanced
  day, matching the shell's own today highlight only when they coincide.

### 3.4 Details row

- **CAL-DET-1** — When enabled, the clock menu SHALL show a Hijri details row
  with today's Hijri date, the month name in English and Urdu, and the
  confidence label.
- **CAL-DET-2** — During Ramadan the row SHALL show Sehri and Iftar times for
  the selected city and profile.
- **CAL-DET-3** — The row SHALL hide gracefully when data is unavailable.

### 3.5 Configuration touchpoints

- **CAL-CFG-1** — Settings SHALL control whether the calendar decoration and the
  details row are each enabled.

## 4. Non-functional requirements

- **CAL-NFR-1** — Decoration SHALL be idempotent: repeated redraws MUST NOT
  nest labels or leak actors.
- **CAL-NFR-2** — `disable()` SHALL restore each day cell to the shell's
  original single-label content.
- **CAL-NFR-3** — The extension SHALL tolerate shell versions 45–50 by
  feature-detecting `_buttons`, `_monthLabel`, and the update method.

## 5. Traceability

See `tasks.md`.
