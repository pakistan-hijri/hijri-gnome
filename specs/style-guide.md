# Style Guide

Project-wide rules, applying to every milestone. Milestone-specific rationale
lives in `specs/<milestone>/design.md`; this file covers how code should _read_,
not what it should do. It adapts the sibling repositories' TypeScript standards
to GJS, with the [neatcode](https://github.com/shaheeranser/neatcode) placement
and refactoring practices folded in.

## 1. One concern per file

Each file holds one type, one adapter, or one clearly bounded piece of logic. If
you cannot name a file for what it does without reaching for "utils", "helpers",
or "common", it holds more than one concern.

**Bad** — a grab-bag whose only shared trait is that the functions are small:

```js
// src/utils.js
export function parseApiDate(s) { ... }
export function formatTime(iso) { ... }
export function hashUrl(url) { ... }
export function pickColor(confidence) { ... }
```

**Good** — one file per concern, named for the concern:

```js
src / domain / date.js; // civil date arithmetic and rollover
src / render / time.js; // time formatting for the panel
src / api / cache.js; // URL-keyed JSON cache
src / render / text.js; // confidence labels
```

## 2. Placement before writing

Before adding code, run the neatcode placement protocol:

1. State the responsibility in one sentence.
2. Search for the module that already owns it; the module map is
   `specs/architecture.md` §5.
3. Match by responsibility, not by the file that happens to be open.
4. If nothing fits, create a module with a concrete name and a one-line
   responsibility docstring.

State the decision before writing: "Adding X to `path` because it owns Y." If the
sentence needs an "and", split the work.

## 3. Comments describe behaviour and intent

A comment exists to say what the code accomplishes for the system and why —
especially when the reason is not obvious. It must not restate operations the
reader can already see.

Every module starts with a one-line responsibility docstring. That is the only
block comment allowed. No banners, ASCII rules, or section headers.

## 4. Prefer self-explanatory code

If a better name or a clearer structure can carry the intent, do that instead of
writing a comment. A comment that exists only to explain a name is a signal to
rename.

```js
// Bad
if (now.getTime() >= maghrib.getTime()) { ... }

// Good
const afterMaghrib = now.getTime() >= maghrib.getTime();
if (afterMaghrib) { ... }
```

## 5. JavaScript shape

- ES2022 modules only. Relative imports carry the `.js` extension.
- Named exports only. No default except the two GNOME entry points
  (`extension.js` default class, `prefs.js` default class).
- Prefer plain objects and functions. Use a class only when it owns state or a
  lifetime (a cache, a client, an actor wrapper).
- Do not use `!` or casts to silence the checker; handle the missing case.
- Soft thresholds, used as signals rather than verdicts: 300 code lines per
  file, 50 lines per function, nesting depth 4.

## 6. Tests are part of the design

Tests are written with the code, not bolted on afterwards.

- **Table-driven by default.** Rows carry a behaviour name and fixed inputs.
- **Deterministic and offline.** Fake the clock and fetch; use temporary cache
  directories. No live API calls in unit tests.
- **Regression tests.** A bug fix includes a test that fails before the fix.
- **Test files sit beside the code's domain**, under `test/`, named
  `<area>.test.js`.

## 7. Inject what you depend on

A function or class takes what it needs — a clock, a fetch function, a cache, a
settings store — so a test can pass a fake. Reaching for `new Date()`,
`globalThis`, or a module-level singleton inside logic makes behaviour
untestable. Construction and wiring belong in `extension.js` and `prefs.js`.

```js
// Good: the clock and transport are seams a test can fill.
export function nextEventOnDay(now, day, meta, ramadan) { ... }

// Bad: the current instant is welded in.
export function nextEventOnDay(day) { const now = new Date(); ... }
```

## 8. Errors and validation

- Validate untrusted external JSON at the boundary, in `src/api/schema.js`.
- Throw a typed `HijriError` subclass with a stable code and a human message;
  keep the original error as `cause`.
- Never discard the original error. Wrap with enough context to locate the
  failure.
- Expected bad input is an error to handle, not a crash. No exception may escape
  a timer tick; it is logged once and the UI degrades.
- A malformed API payload is a data error, not a stack trace on screen.

## 9. Naming and imports

- Name files after their responsibility: `calendarPatch.js`, `panelIndicator.js`
  — not `misc.js`.
- Constants that mirror the external contract (profile ids, confidence values)
  live in one place and use the API's spelling.
- Prefer direct imports over re-export layers.

## 10. Dependencies

The standard library and GNOME typelibs come first. There are no runtime npm
dependencies. Node packages are dev-only (ESLint, Prettier) and never ship in the
extension bundle.

## 11. UI hygiene

- Follow the shell theme: layout in `stylesheet.css`, colours inherited or
  expressed as opacity over the theme foreground. Do not hard-code white/black.
- Everything that mutates the shell must be reversible in `disable()`.
- Feature-detect shell internals; a missing symbol disables one feature, never
  throws.

## 12. Security

- Treat API responses and remote strings as hostile until validated.
- Escape remote strings before Pango markup.
- Cache keys are SHA-256 hashes of the URL, so a crafted base URL cannot escape
  the cache directory.
- Write cache files under the user's own directories.
