# 00 — Scaffolding: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

## 1. Goals and boundaries

This milestone builds the load-bearing core: a package GNOME Shell accepts, a
settings surface later milestones extend, a validating data client, and pure
date helpers. UI is deliberately absent so the core can be tested without a
compositor.

## 2. Package shape

```
metadata.json            uuid, name, shell-version, settings-schema
extension.js             Extension subclass; wiring only
prefs.js                 filled in milestone 04
stylesheet.css           filled by milestone 02
schemas/                 org.gnome.shell.extensions.hijri.gschema.xml
src/...                  client, domain, config, render, ui
```

`metadata.json` lists `"shell-version": ["45", "46", "47", "48", "49", "50"]`.
The schema id is `org.gnome.shell.extensions.hijri`.

## 3. Settings schema

```xml
<schema id="org.gnome.shell.extensions.hijri"
        path="/org/gnome/shell/extensions/hijri/">
  <key name="city" type="s"><default>'karachi'</default></key>
  <key name="profile" type="s"><default>'sunni_hanafi'</default></key>
  <key name="convention" type="s"><default>'after-maghrib'</default></key>
  <key name="time-format" type="s"><default>'12h'</default></key>
  <key name="api-base-url" type="s">
    <default>'https://pakistan-hijri.github.io/hijri-api'</default>
  </key>
</schema>
```

`city` and `profile` accept the API's vocabulary. The settings wrapper validates
string enums in code because the vocabulary is external data; a value the API
stops publishing falls back to the default.

## 4. Data client

`HijriApi` owns a `Soup.Session` with `timeout = 10`. A request:

1. Reads a fresh cache entry within TTL and returns it.
2. Otherwise performs a GET. Network errors and 5xx retry once.
3. Validates the parsed JSON with the shape validators in `schema.js`.
4. Writes the raw body to the cache and returns the parsed object.
5. On failure, falls back to any stale cache entry and logs one warning.

The cache is one JSON envelope per URL: `{ url, fetchedAt, body }`, filename is
the SHA-256 of the URL. Writes go to a temp file then `replace_contents`, which
is atomic on the same filesystem.

Year files are memoized by key (`calendar/<year>`, `prayer/<city>/<profile>/<year>`)
so a redraw never refetches.

## 5. Date helpers

`todayInPakistan` uses `Intl.DateTimeFormat` with an explicit
`timeZone: 'Asia/Karachi'` and `formatToParts`, so the result is independent of
the shell's local timezone. `addDays` shifts in UTC to avoid DST artifacts.
`weekday` returns 0–6 (Sunday–Saturday) computed at Karachi noon.

`resolveDisplayDate` is the single place the Maghrib convention is applied:

```js
if (convention === 'midnight' || maghrib === undefined)
  return { displayDate: civilDate, afterMaghrib: false };
return now >= new Date(maghrib)
  ? { displayDate: addDays(civilDate, 1), afterMaghrib: true }
  : { displayDate: civilDate, afterMaghrib: false };
```

## 6. Testing strategy

- `test/api/client.test.js`: fake fetch, fake cache, table-driven cases for
  fresh hit, retry, 4xx no-retry, stale fallback, invalid payload.
- `test/api/cache.test.js`: TTL boundaries, stale read, atomic write under a
  temp directory.
- `test/domain/date.test.js`: rollover around Maghrib, midnight convention,
  month/year boundaries, `todayInPakistan` across timezones.

Tests import the ES modules directly. Because the modules avoid GNOME typelibs,
they run under plain Node with `node --test`.

## 7. Open decisions

- **OD-00-1 — Test runner.** _Resolved:_ `node --test` with a tiny assertion
  helper, avoiding a bundler for pure modules; no runtime dependency.
- **OD-00-2 — Settings vocabulary source.** _Resolved:_ validate in code against
  constants that mirror the API, not GSettings `<choices>`, so a schema change
  cannot break loading.
