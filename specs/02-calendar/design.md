# 02 — Calendar integration: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

Dependencies: milestones 00 and 01.

## 1. Integration approach

The shell's `Calendar` (`resource:///org/gnome/shell/ui/calendar.js`) builds a
`Clutter.GridLayout` of `St.Button` cells. Each cell is created in
`_rebuildCalendar()` with a `label` and stored in `this._buttons`. `_update()`
re-runs on navigation and data changes.

Two observations drove the design, confirmed against shell 45–50 and in a
headless shell:

1. `Calendar._buttons` is a stable array of day buttons, each carrying the
   `_date` it represents.
2. Each button's child is a `Clutter.Text`; setting the button's `child`
   property to a `St.BoxLayout` is accepted and renders correctly.

So the extension decorates in place:

- Wrap each button's label in a vertical `St.BoxLayout` with the original label
  first and a small dimmed Hijri label second.
- Hook `_update` and `_rebuildCalendar` so decoration re-applies after the
  shell rebuilds cells and after month changes.

The extension does **not** subclass or replace `Calendar`, which keeps the
event source, keyboard navigation, and theming intact.

## 2. Decoration algorithm

```
decorate(calendar):
  plan = buildHijriMonth(current Gregorian year, month)
  for each button in calendar._buttons:
      date = format(button._date)
      hijri = plan.days.get(date)
      if button._hijriBox is undefined:
          child = button.get_child()          # Clutter.Text
          box = new St.BoxLayout(VERTICAL, centered)
          box.add_child(child)
          hijriLabel = new St.Label({ style_class: 'hijri-cell-day' })
          box.add_child(hijriLabel)
          button.set_child(box)
          button._hijriOrig = child; button._hijriBox = box; button._hijriLabel = hijriLabel
      hijriLabel.text = hijri ? String(hijri.day) : ''
      hijriLabel.visible = hijri != null
      button.add_style_class_name('hijri-cell')
      if hijri: button.add_style_class_name('hijri-cell-has-day')
  calendar._hijriPlan = plan
```

`_update` hook:

```
const orig = calendar._update;
calendar._update = function (...args) {
    orig.apply(this, args);
    extension.decorateCalendar(this);
};
```

`_rebuildCalendar` creates fresh buttons, so `_update` (called right after)
re-wraps any un-wrapped buttons. The check `if (button._hijriBox === undefined)`
makes the pass idempotent.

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
first line names both.

## 4. Today marker

The shell marks today from its own clock. The extension's Hijri number uses the
display date from `resolveDisplayDate`, so after Maghrib on a given civil day
the extension shows the next Islamic day's number while the shell still
highlights the civil day. The requirement is explicit: the Hijri numbers are
authoritative for the Islamic date; the shell's highlight is unchanged. The
details row always states the resolved Hijri date in words, so there is no
ambiguity.

## 5. Details row

Inserted into `dateMenu._displaysSection.child` (the `datemenu-displays-box`),
above the events section, as a non-reactive `St.BoxLayout` styled like
`events-button`/`world-clocks-button`:

```
Hijri
2 Jumada al-Thani 1448                      جمادی الثانی
Confirmed
[Ramadan: Sehri 5:28 AM · Iftar 5:45 PM]
```

It updates on each data/settings change. It is always visible when enabled,
including before any events exist, so the clock menu consistently shows the
Hijri date.

## 6. Version tolerance

| Symbol             | 45  | 46–50 | Use                           |
| ------------------ | --- | ----- | ----------------------------- |
| `_buttons`         | yes | yes   | enumerate cells               |
| `_monthLabel`      | yes | yes   | header markup                 |
| `_rebuildCalendar` | yes | yes   | re-hook after weekdate change |
| `_displaysSection` | yes | yes   | details row host              |

The extension reads these defensively; a missing symbol logs once and disables
that feature rather than throwing.

## 7. Stylesheet

```css
.hijri-cell {
  padding: 0;
}
.hijri-cell .hijri-cell-day {
  font-size: 0.7em;
  font-weight: normal;
}
.hijri-cell.hijri-cell-has-day .hijri-cell-day {
  color: rgba(255, 255, 255, 0.65);
}
```

Colours are expressed with alpha over the theme's foreground so they follow
light and dark variants. The extension does not set a background on the cell, so
the shell's `calendar-today` accent background remains intact.

## 8. Testing strategy

- `test/domain/calendar.test.js` covers the model; the decoration itself is
  validated by the headless smoke test: after enable + menu open, `_buttons`
  all carry `_hijriBox`, and a sample cell's Hijri label text equals the model.
- `disable()` restores children; asserted in the smoke test by re-reading a
  button's child type.

## 9. Open decisions

- **OD-02-1 — Cell layout.** _Resolved:_ stacked numbers, Hijri under
  Gregorian, because the shell cell is a fixed 3em circle that cannot fit two
  numbers side by side.
- **OD-02-2 — Month straddling.** _Resolved:_ show both Hijri month names.
- **OD-02-3 — Shell highlight divergence after Maghrib.** _Resolved:_ leave the
  shell highlight; the Hijri numbers and the details row carry the Islamic
  date. Changing the shell's `sameDay` would fight other extensions.
