# Contributing

Thanks for taking the time to contribute. This document covers how to build and
test `hijri-gnome` locally, the code style we expect, and how to get a change
merged.

## Before you open a PR

**Open an issue first for anything non-trivial.** A new feature, a change to the
panel or calendar behaviour, a new shell-internal dependency, or anything
touching the API boundary should be discussed before code is written. This keeps
implementation aligned with the design in `specs/`.

Small, obviously-correct fixes (typos, a clear bug with an obvious fix, a missing
test for existing behaviour) can go straight to a PR.

## Building and testing

`hijri-gnome` is a GJS GNOME Shell extension. Node 22 or newer is required only
for lint and tests.

```sh
npm ci
npm run lint          # ESLint + Prettier check
npm test              # node --test over the pure modules
npm run schema:check  # glib-compile-schemas --strict --dry-run
npm run smoke         # headless gnome-shell enable + ACTIVE assertion
npm run pack          # build an installable zip
```

All of these must pass. CI runs the same commands.

### Installing a build

```sh
npm run pack
gnome-extensions install --force build/hijri@pakistan-hijri.shell-extension.zip
```

On Wayland, log out and back in to pick up a new or updated extension, then
enable it in the Extensions app.

### Testing on a specific GNOME Shell version

The extension targets 45–50. The smoke test loads the built extension in
`gnome-shell --headless` under an isolated `HOME`, enables it over D-Bus, and
fails if the shell logs a JS error or the extension never reaches `ACTIVE`.

## Code style

- One concern per file; name files for their responsibility.
- Pure modules (`src/domain`, `src/render`) must not import St, Gio, Soup, or the
  shell, so they run under plain Node.
- Every module starts with a one-line responsibility docstring.
- No third-party runtime dependencies.
- Full rules in [`specs/style-guide.md`](./specs/style-guide.md).

## Commit style

Small, labelled commits: `feat(calendar): …`, `fix(panel): …`, `docs: …`,
`test: …`, `chore: …`. One concern per commit; the build stays green at every
commit. Do not add `Co-authored-by` trailers for agents or tooling.

## Pull requests

- Describe what changed and link the issue.
- Note anything a reviewer should know: decisions, tradeoffs, follow-ups.
- Keep unrelated refactors out of the PR.
- If you changed behaviour, update the relevant `specs/<milestone>/` documents.

## Reporting wrong dates or times

Dates and times are data-quality issues for
[`hijri-api`](https://github.com/pakistan-hijri/hijri-api), not bugs in this
extension. If the calendar shows a wrong date, include the date, city, and the
confidence level shown, and file it against `hijri-api`. If the extension
_displays_ correct data incorrectly, that is a bug here.
