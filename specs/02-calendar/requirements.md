# 02 — Calendar integration: Requirements

## 1. Purpose

Integrate the Hijri calendar into the GNOME clock menu by decorating the shell's
own calendar in place: a Hijri month name in the header, a Hijri day number in
each Gregorian cell, and Hijri dates in the existing clock-menu headings.

## 2. Scope

**In scope**

- Decorate `Main.panel.statusArea.dateMenu._calendar` without replacing it.
- Hijri header line under the Gregorian month label.
- Hijri day number beneath the Gregorian number in each day cell.
- Keep the native today highlight on the current civil date.
- Reaction to month navigation and to new data.
- Hijri dates alongside the dates in the clock menu's existing heading and events title.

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

- **CAL-TOD-1** — The calendar SHALL retain the shell's civil-date highlight.
- **CAL-TOD-2** — The highlighted day's Hijri number SHALL use the published
  mapping for that civil date.

### 3.4 Clock-menu date labels

- **CAL-DET-1** — The heading SHALL show today's Gregorian and Hijri dates on
  separate lines with the same typography.
- **CAL-DET-2** — The events title SHALL include the selected Hijri date when
  the Gregorian date is written out. Relative titles SHALL stand alone.
- **CAL-DET-3** — Labels SHALL omit the Hijri date when coverage is unavailable.

### 3.5 Configuration touchpoints

- **CAL-CFG-1** — The calendar setting SHALL control the cell annotations and
  clock-menu date labels.

## 4. Non-functional requirements

- **CAL-NFR-1** — Decoration SHALL be idempotent: repeated redraws MUST NOT
  nest labels or leak actors.
- **CAL-NFR-2** — `disable()` SHALL restore each day cell to the shell's
  original single-label content.
- **CAL-NFR-3** — The extension SHALL tolerate shell versions 45–50 by
  feature-detecting `_buttons`, `_monthLabel`, and the update method.

## 5. Traceability

See `tasks.md`.
