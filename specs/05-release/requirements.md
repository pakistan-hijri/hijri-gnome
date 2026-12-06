# 05 — Release: Requirements

## 1. Purpose

Ship a clean, open-source extension: packaging, CI, documentation, licensing,
and a manual publish checklist suitable for extensions.gnome.org.

## 2. Scope

**In scope**

- Build script producing a `.shell-extension.zip`.
- `make` targets: `install`, `uninstall`, `pack`, `test`, `lint`, `smoke`.
- CI running lint, unit tests, schema compile, and a headless smoke test.
- README, CONTRIBUTING, LICENSE, CODE_OF_CONDUCT, SECURITY, issue templates.
- `AGENTS.md` pointing at `specs/`.

**Out of scope**

- Automatic publishing to extensions.gnome.org (manual review gate).

Requirement IDs use `REL-<AREA>-<n>`.

## 3. Functional requirements

- **REL-BLD-1** — `make pack` SHALL compile the schema and produce
  `build/hijri@pakistan-hijri.shell-extension.zip` containing only runtime
  files.
- **REL-BLD-2** — `make install` SHALL install into
  `$XDG_DATA_HOME/gnome-shell/extensions/<uuid>/` and compile the schema there.
- **REL-BLD-3** — `make uninstall` SHALL remove that directory.
- **REL-CI-1** — CI SHALL run `eslint`, `prettier --check`, `node --test`,
  `glib-compile-schemas --strict`, and the headless smoke on pull requests.
- **REL-DOC-1** — The README SHALL document install, features, screenshots,
  configuration, data provenance, and the confidence model.
- **REL-DOC-2** — `docs/dev-runs/` SHALL hold run reports; `specs/` is
  normative.
- **REL-DOC-3** — Every runtime module SHALL start with a one-line
  responsibility docstring.

## 4. Non-functional requirements

- **REL-NFR-1** — The packaged zip SHALL NOT include tests, specs, or
  `node_modules`.
- **REL-NFR-2** — `metadata.json` `shell-version` SHALL match the tested range.

## 5. Traceability

See `tasks.md`.
