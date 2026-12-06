# 01 — Data client: Requirements

## 1. Purpose

Formalize the validated-data client and Hijri month model that the calendar and
panel consume. This milestone turns raw payloads into typed domain objects and
builds the month grid the calendar UI paints.

## 2. Scope

**In scope**

- Wire-to-domain mappers for cities, index, calendar files, and prayer files.
- `buildHijriMonth` producing a per-day Hijri map for the Gregorian month the
  shell is displaying.
- Coverage handling: days outside published data carry no Hijri number.
- Unit tests for mapping and month assembly.

**Out of scope**

- Painting the calendar (milestone 02).
- Prayer schedule resolution (milestone 03).

Requirement IDs use `DAT-<AREA>-<n>`.

## 3. Functional requirements

### 3.1 Mapping

- **DAT-MAP-1** — Every mapper SHALL reject a payload missing a field the
  extension reads, with an error naming the missing path.
- **DAT-MAP-2** — `hijri` days SHALL be keyed by Gregorian date and expose
  `day`, `month`, `year`, `monthName { en, ur }`, and `confidence`.
- **DAT-MAP-3** — `prayer` days SHALL be keyed by Gregorian date and expose the
  six ISO times plus the file's `sehri_offset_min` and `iftar_offset_min`.

### 3.2 Month assembly

- **DAT-MON-1** — `buildHijriMonth({ year, month, days })` SHALL return a map
  from each Gregorian date in the displayed Gregorian month to its Hijri day
  entry, or omit the date when it is outside coverage.
- **DAT-MON-2** — The result SHALL include `gregorian` (the date), `hijri`, and
  the Hijri `monthName` for the header.
- **DAT-MON-3** — When the displayed month spans two Hijri months, the header
  SHALL report the Hijri month of the month's midpoint, and the function SHALL
  expose both month names it touches.
- **DAT-MON-4** — The confidence for the header SHALL be the single value when
  every covered day agrees, otherwise `mixed`.

### 3.3 Coverage

- **DAT-COV-1** — A date before `coverage_start` or after the last published day
  SHALL map to `null`, never to a guessed date.
- **DAT-COV-2** — The client SHALL expose `coverageStart`, `confirmedThrough`,
  and `hijriYears` from the index for the UI to reason about.

## 4. Non-functional requirements

- **DAT-NFR-1** — Month assembly SHALL be pure over the loaded year file and an
  injected "today" date.
- **DAT-NFR-2** — Assembly SHALL be O(days in month), not O(days in year).

## 5. Traceability

See `tasks.md`.
