# 02 — Calendar integration: Tasks

- [x] `src/ui/calendarPatch.js`: idempotent cell decoration, header markup,
      `_update`/`_rebuildCalendar` hooks, full `destroy()`. — CAL-DEC-1..5,
      CAL-HDR-1..3, CAL-NFR-1..3
- [x] `src/domain/calendar.js`: consume `buildHijriMonth` for the displayed
      Gregorian month. — CAL-DEC-2..4
- [x] `src/ui/eventsDateHijri.js`: decorate the native date labels. — CAL-DET-1..3
- [x] Setting key `calendar-enabled`. — CAL-CFG-1
- [x] Use native theme colors in the day cells. — CAL-NFR-1
- [x] Headless smoke asserts decoration applied and `disable()` restores. —
      CAL-NFR-2
