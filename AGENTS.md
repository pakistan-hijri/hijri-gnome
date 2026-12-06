# AGENTS.md

Instructions for AI coding agents working in this repository. Tool-agnostic:
nothing here assumes a particular agent product.

The committed, authoritative standards are
[`specs/style-guide.md`](./specs/style-guide.md) (how code should read),
[`specs/agent-practices.md`](./specs/agent-practices.md) (how work is done), and
[`specs/architecture.md`](./specs/architecture.md) (the module map). This file is
the entry point that points at them.

## Read the spec before you implement

`specs/` is the project's design documentation and is committed. Before
implementing a milestone's tasks, read that milestone's documents:

- `specs/<milestone>/requirements.md` — testable acceptance criteria with
  stable requirement IDs.
- `specs/<milestone>/design.md` — the rationale, interfaces, and failure modes.
  **Read this first.** It explains why a mechanism is shaped the way it is.
- `specs/<milestone>/tasks.md` — the checklist, each task citing the requirement
  IDs it satisfies.

Milestones are numbered and build on each other: `00-scaffolding`,
`01-data-client`, `02-calendar`, `03-panel`, `04-preferences`, `05-release`. A
later design may reference an earlier one; earlier ones never depend on later
ones, and you should preserve that direction when editing.

Do not silently resolve an open decision. Each `design.md` ends with a numbered
`OD-xx` list. If your work depends on one, surface it rather than picking a value
you cannot justify.

## Build, test, lint

```sh
npm ci
npm run lint          # ESLint + Prettier check
npm test              # node --test over the pure modules
npm run schema:check  # glib-compile-schemas --strict --dry-run
npm run smoke         # headless gnome-shell enable/ACTIVE assertion
npm run pack          # build/hijri@pakistan-hijri.shell-extension.zip
```

All of these must pass before considering a change done. CI runs the same
commands.

## GJS and GNOME Shell specifics

- The runtime is GJS with GNOME Shell's `St`, `Clutter`, `Shell`, `Gio`, `GLib`,
  and `Soup 3`. There are **no third-party JavaScript dependencies** at runtime;
  Node is only for lint and unit tests of pure modules.
- `src/domain` and `src/render` are pure: no `gi://` GNOME imports except where a
  file explicitly needs one, no shell imports, no filesystem, no network. They
  must run under plain Node so they can be unit tested.
- The UI layer (`src/ui`, `extension.js`, `prefs.js`) is where shell actors,
  settings, and I/O live.
- The extension augments the shell's `Calendar` in place. Do not replace it.
- Any shell-internal symbol used (`_buttons`, `_monthLabel`, `_displaysSection`,
  `_update`, `_rebuildCalendar`) must be feature-detected and restored exactly in
  `disable()`. Extensions must leave the shell as they found it.

## Boundaries you must respect

- **API client** — fetches, validates, caches, and returns typed data. It must
  not format output or read settings.
- **Domain** — pure functions over typed data plus an injected clock. It must not
  fetch, read files, or touch St.
- **Render** — pure label/format composition. It must not fetch or decide policy.
- **UI** — composes domain and render into St actors; owns the lifecycle.
- **Extension** — wiring only: construct, mount, unmount.

Two invariants are easy to break:

1. **The extension never merges or invents date/prayer data.** It reads the
   published `hijri-api` contract and surfaces its confidence; it does not compute
   an alternative calendar or prayer method.
2. **A missing Hijri number is the honest state for an uncovered day.** Never
   guess a date outside coverage.

## Testing expectations

- Table-driven tests by default; table rows carry behaviour names and fixed
  inputs.
- Deterministic and offline: fake the clock, use temporary cache directories. No
  live API calls in unit tests.
- Bug fixes include a regression test that fails before the fix.
- The headless smoke test validates that the extension loads, enables, and
  reaches ACTIVE in a real shell; it is a required gate.

## Commit hygiene

Do not add `Co-authored-by` trailers for agents or tooling. Commits should
reflect the humans responsible for the change. Use small, labelled commits
(`feat(scope):`, `fix(scope):`, `docs:`, `test:`, `chore:`) and leave the build
green at every commit.
