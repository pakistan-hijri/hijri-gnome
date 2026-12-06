# 01 — Data client: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

Dependencies: milestone 00 for transport, cache, and settings.

## 1. Goals and boundaries

Turn the four raw payloads into typed objects and assemble the Hijri view of a
Gregorian month. Both are pure and testable under Node.

## 2. Mapping

`src/api/schema.js` holds the validators and the wire-to-domain mappers:

```js
export function parseCalendarFile(input) {
  // validates, returns { hijriYear, coverageStart, days: { [gregorian]: HijriDay } }
}
export function parsePrayerFile(input) {
  // returns { meta, days: { [gregorian]: PrayerDay } }
}
```

Validators check exactly the fields the extension reads. Unknown extra fields
are ignored. A missing required field throws `DataError` with the field path.

## 3. Month assembly

The shell's calendar displays one Gregorian month per grid, with leading and
trailing days from adjacent months. The extension needs, for every Gregorian
date it paints, the Hijri day. The natural shape is a lookup keyed by Gregorian
date:

```js
buildHijriMonth({ year, month, days }) → {
  days: Map<"YYYY-MM-DD", { hijri, day, month, year, monthName, confidence }>,
  monthNames: [{ en, ur }],     // one or two Hijri months touched
  headerHijri: { month, year, monthName } | null,
  confidence: "confirmed" | "estimated" | "predicted" | "unconfirmed" | "mixed" | null,
}
```

`year`/`month` are the **Gregorian** year and month-1 the shell is showing. The
function enumerates that Gregorian month's days via `Date`, formats each as
`YYYY-MM-DD`, and looks it up in the year file's `days`. Missing dates are
simply absent from the map, which the UI renders as "no Hijri number".

Header selection: count the Hijri dates per `year-month` across the covered
days; the header uses the Hijri month with the most days in this Gregorian
month. `monthNames` lists every Hijri month touched, in day order, so the header
can show `Jumada al-Thani – Rajab 1448` when a Gregorian month straddles two.

Because the calendar can move to a Gregorian month in a different year file, the
extension loads the year file(s) covering that month before assembling. The
calendar days rarely cross a Hijri year file boundary, so at most two files are
needed; `candidateYears` mirrors the CLI to know which to load.

## 4. Coverage

The index supplies `coverageStart` and the maximum published date per year file.
`buildHijriMonth` only emits days present in the loaded file, so coverage is
enforced by data presence rather than arithmetic. The UI shows a small note in
the header when the displayed month has uncovered days.

## 5. Testing strategy

- `test/api/schema.test.js`: table-driven valid and invalid payloads, asserting
  the error names the offending field.
- `test/domain/calendar.test.js`: month assembly for a full month, a month
  straddling two Hijri months, a month partly before coverage, and a month
  wholly outside coverage.

## 6. Open decisions

- **OD-01-1 — Header Hijri month rule.** _Resolved:_ the Hijri month containing
  the most days of the displayed Gregorian month, with both names shown when
  two are touched. This matches how users read a Gregorian calendar with Hijri
  annotations.
- **OD-01-2 — Uncovered days.** _Resolved:_ omit the Hijri number; never guess.
