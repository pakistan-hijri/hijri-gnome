# 04 — Preferences: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

Dependencies: milestone 00 for settings; milestones 02–03 for the keys.

## 1. Structure

`prefs.js` exports a default class extending `ExtensionPreferences` and
implements `fillPreferencesWindow(window)`:

```js
fillPreferencesWindow(window) {
    const settings = this.getSettings();
    const page = new Adw.PreferencesPage();
    window.add(page);
    page.add(buildLocationGroup(settings, api));
    page.add(buildCalendarGroup(settings));
    page.add(buildPanelGroup(settings));
    page.add(buildDisplayGroup(settings, api));
    page.add(buildAboutGroup(this));
    window.set_default_size(560, 720);
}
```

Each `build*Group` lives in `src/ui/prefs/*.js` and returns an
`Adw.PreferencesGroup`. Controls use `settings.bind(key, row, 'active'|'selected', …)`
where the binding is direct; string enums use an explicit `notify::selected`
handler mapping index ↔ value, because `Adw.ComboRow` binds to an index or a
model, not a string.

## 2. City and profile pickers

Cities come from `/cities.json`; the row starts with the four known cities so it
is usable before the fetch resolves, then updates its model when the fetch
completes. Profiles are static (the API contract), so they populate
synchronously from `PROFILE_LABELS`.

A `Gtk.StringList` backs each `ComboRow`; the selected index maps to the value
list. When the stored value is unrecognised, the row selects the default and
writes it back.

## 3. Display group coverage row

An `Adw.ActionRow` with a spinner while `/hijri/index.json` loads; on success it
shows `Published through <confirmed_through> · <confirmed_days> confirmed days`.
On failure it shows "Unavailable; using cached data".

## 4. Instant application

Bindings write GSettings immediately, and the running extension listens for
`changed::*` to re-render. There is no Apply button. Placement changes re-add
the indicator; convention changes re-decorate the calendar and refresh the
panel.

## 5. Reset

`Reset to defaults` iterates the schema's keys and calls `settings.reset(key)`,
then shows a brief toast via `Adw.Toast`.

## 6. Testing strategy

- Preferences are UI-bound; the testable parts are the value↔index mapping
  helpers in `src/ui/prefs/choices.js`, covered by table-driven Node tests.
- Headless smoke cannot open a GTK window; instead `prefs.js` is parsed by
  `node --check` and imported in the smoke build to catch syntax errors.

## 7. Open decisions

- **OD-04-1 — Apply model.** _Resolved:_ instant apply, matching GNOME 42+ HIG.
- **OD-04-2 — Offline city list.** _Resolved:_ bundle the four known cities as
  a fallback constant, refreshed from the API when online.
