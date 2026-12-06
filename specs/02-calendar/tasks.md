# 02 — Calendar integration: Tasks

- [x] `src/ui/calendarPatch.js`: idempotent cell decoration, header markup,
      `_update`/`_rebuildCalendar` hooks, full `destroy()`. — CAL-DEC-1..5,
      CAL-HDR-1..3, CAL-NFR-1..3
- [x] `src/domain/calendar.js`: consume `buildHijriMonth` for the displayed
      Gregorian month. — CAL-DEC-2..4
- [x] `src/ui/hijriSection.js`: details row with date, month names, confidence,
      Ramadan Sehri/Iftar. — CAL-DET-1..3
- [x] Settings keys `calendar-enabled`, `details-row-enabled`. — CAL-CFG-1
- [x] `stylesheet.css`: cell and details-row styling using theme colors. —
      CAL-NFR-1
- [x] Headless smoke asserts decoration applied and `disable()` restores. —
      CAL-NFR-2
