# Agent practices

How work is done in this repository. These are project rules, not tool or
environment settings: they say what this codebase expects of anyone working on
it, and they are written for AI coding agents because that is often who is
implementing a milestone.

Normative code shape lives in [`style-guide.md`](./style-guide.md); the design
rationale lives in each milestone's `design.md` and in
[`architecture.md`](./architecture.md).

## 1. Read the spec before you implement

Each milestone in this directory is the design record: `requirements.md`
(testable acceptance criteria with stable IDs), `design.md` (rationale,
interfaces, failure modes — read this first), and `tasks.md` (the checklist,
each task citing the requirement IDs it satisfies). Implement against the spec,
not against a guess about what the feature should be.

## 2. Do not silently resolve an open decision

Every `design.md` ends with a numbered `OD-xx` list. These are choices the
project owner has reserved. Surface them — ask — rather than picking a value you
cannot justify. When one _is_ decided, record the resolution and its reasoning
in the design.

## 3. Commits

- Small, focused commits made along the way, not one large commit at the end.
- Labelled, human-readable messages — `feat`, `fix`, `chore`, `docs`, `test` —
  with an optional scope, e.g. `feat(calendar): …`.
- One concern per commit, and a commit should build and pass tests on its own.
- No `Co-authored-by` trailers for agents or tooling.

## 4. Every run leaves a report

A development run is not finished until its report exists:

- `docs/dev-runs/<run>.md` — what was built, how it is shaped, how to run and
  test it, how it was validated, the commit walkthrough, and known gaps.

`docs/` is intentionally untracked: it holds working records, while `specs/` is
the committed, normative documentation.

## 5. Validate in a real shell

Green unit tests are necessary but not sufficient. A run is validated by loading
the built extension in `gnome-shell --headless`, enabling it over D-Bus, and
confirming it reaches `ACTIVE` with no JS error, plus a live check against
`https://pakistan-hijri.github.io/hijri-api`. Record the commands and the result
in the run report.

## 6. Change as little as the spec requires

Make the smallest change that satisfies the requirement. Do not add features,
configurability, or abstractions the task did not ask for, and do not pre-build
for hypothetical future milestones. Delete code that is no longer used.

## 7. Respect the boundaries

`extension → ui → domain → {api, config}`, with `render` pure and shared. The API
client validates and returns typed data; it does not format. Domain code is pure
and does not fetch, read files, or touch St. Renderers compose labels and decide
no policy. UI composes actors and owns the lifecycle.

Two invariants are load-bearing and must not be bypassed:

1. **The extension never merges or invents date/prayer data.** It reads the
   published `hijri-api` contract and surfaces its confidence.
2. **A missing Hijri number is the honest state for an uncovered day.**

## 8. Leave the build green

Before considering work done: `npm run lint`, `npm test`, `npm run schema:check`,
and `npm run smoke` all pass. Run them yourself; do not rely on CI to catch a
failure you could have seen locally.

## 9. Refactoring

Follow the neatcode procedure: pin behaviour with tests, extract one module at a
time, run the tests, and keep refactoring separate from behaviour changes. Never
rewrite a large module in a single pass and never weaken a failing test.
