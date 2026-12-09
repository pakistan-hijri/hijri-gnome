# 02 — Calendar integration: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

Dependencies: milestones 00 and 01.

## 1. Integration approach

The shell's `Calendar` (`resource:///org/gnome/shell/ui/calendar.js`) builds a
`Clutter.GridLayout` of `St.Button` cells. Each cell is created in
`_rebuildCalendar()` with a `label` and stored in `this._buttons`. `_update()`
re-runs on navigation and data changes.

GNOME Shell applies the day button's theme to its direct `Clutter.Text`
child. Add a smaller second line to that same text actor using Pango markup.
This keeps both numbers in the shell's foreground colour, including today,
selected days, and days from adjacent months. The button and its native size
are preserved.

Attach the decoration as soon as month data is available, including while the
menu is closed. The calendar's mapped notification can fire before its day
buttons map, so using it to add day numbers can miss the entire first open.

### 1.1 Coexisting with month animations

Use the shell's `InjectionManager` to decorate after the current `_update` and
`_rebuildCalendar` methods. This allows other extensions, including Sanket, to
wrap those methods as well. GNOME Shell rebases the extensions in enable order
when one of them is disabled.

Clip painting to the calendar allocation while Hijri decoration is active.
That contains the horizontal translations of day buttons during Sanket's
month animation. Restore the original clip setting on disable.

## 2. Decoration algorithm

Look up each button's civil date in the displayed month's plan. Save the
original text when first decorating a covered date, then set Pango markup
containing the original day and the smaller Hijri day. Each update uses that
saved Gregorian text so repeated updates leave exactly two lines. If a
decorated cell becomes uncovered, or the extension is disabled, restore its
original text.

## 3. Header

`calendar._monthLabel` is a `St.Label`. Its `clutter_text.set_markup()` is
available and accepts Pango markup (verified in a headless shell). The header
becomes:

```
December 2026
<span size="smaller" alpha="70%">Jumada al-Thani 1448</span>
```

The extension stores the shell's original text and re-applies decoration after
`_update`, which sets the label text. When a month touches two Hijri months the
Hijri line names both.

## 4. Today marker

The shell highlights its own civil date. Each Gregorian cell and the
clock-menu heading use the published calendar mapping for their civil date.

## 5. Clock-menu dates

The clock-menu heading shows today's Gregorian and Hijri dates on separate
lines in the shell's date label. They use the same font size and weight. The
heading keeps today's date while the calendar shows another month.

The events title follows the selected date. When GNOME displays a Gregorian
date, append the Hijri date with a middle dot, as in `December 12 · 1 Rajab`.
Include the Hijri year when the Gregorian date is from another year, and
allow the dates to wrap if they exceed the card width. The localized relative
titles `Today`, `Yesterday`, and `Tomorrow` stand alone.

`EventsDateHijri` reuses the shell's labels within the existing layout. It
repaints them after the shell writes to them on selection change and menu open,
and restores the original text and line layout on disable.

## 6. Version tolerance

| Symbol             | 45  | 46–50 | Use                           |
| ------------------ | --- | ----- | ----------------------------- |
| `_buttons`         | yes | yes   | enumerate cells               |
| `_monthLabel`      | yes | yes   | header markup                 |
| `_rebuildCalendar` | yes | yes   | re-hook after weekdate change |
| `_dateLabel`       | yes | yes   | today’s date label            |
| `_title`           | yes | yes   | events date label             |

The extension reads these defensively; a missing symbol logs once and disables
that feature rather than throwing.

## 7. Sizing

Each day uses its existing button size and text alignment. Only the Hijri
line's font size and weight are set in the markup.

## 8. Testing strategy

- The calendar unit tests cover the month plan.
- The headless smoke test opens the clock menu with fixture data, checks the
  two-line day label before any navigation, and repeats the check after a
  month change. It verifies that the grid clips translated day buttons and
  that unmounting restores the labels and the original clipping setting.

## 9. Open decisions

- **OD-02-1 — Cell layout.** _Resolved:_ stacked numbers, Hijri under
  Gregorian, because the shell cell is a fixed 3em circle that cannot fit two
  numbers side by side.
- **OD-02-2 — Month straddling.** _Resolved:_ show both Hijri month names.
- **OD-02-3 — Shell highlight divergence after Maghrib.** _Resolved:_ leave the
  shell highlight and annotate each cell using its own civil date.
