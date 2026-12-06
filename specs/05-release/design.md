# 05 — Release: Design

Requirements: [`requirements.md`](./requirements.md). Tasks:
[`tasks.md`](./tasks.md).

## 1. Build

`make` orchestrates shell commands; a small `scripts/` set keeps them readable.
`gnome-extensions pack` (the official packer) includes `metadata.json`,
`extension.js`, `prefs.js`, `stylesheet.css`, `schemas/`, plus anything passed
as `--extra-source`. The `src/` tree is passed as one extra source.

```
build/
  hijri@pakistan-hijri.shell-extension.zip
```

The zip is what a user installs with
`gnome-extensions install --force <zip>` and what extensions.gnome.org accepts.

## 2. Install

```
install:
	copy tree to $(EXT_DIR)
	glib-compile-schemas $(EXT_DIR)/schemas
	@echo "Log out and back in, then enable via Extensions app"
```

`uninstall` removes `$(EXT_DIR)`.

## 3. CI

`.github/workflows/ci.yml` on Ubuntu with `gnome-shell` and tooling installed:

1. `npm ci`
2. `npm run lint` (ESLint + Prettier check)
3. `npm test` (`node --test`)
4. `glib-compile-schemas --strict --dry-run schemas`
5. `npm run smoke` under `dbus-run-session -- gnome-shell --headless`

The smoke test enables the extension over D-Bus and fails if the shell logs a
JS error or the extension does not reach `ACTIVE`.

## 4. Docs

- README: hero, install, features, screenshots, configuration table, data
  provenance, confidence, contributing, license.
- CONTRIBUTING: build/test/lint, commit style, PR checklist, "read specs first".
- AGENTS.md: entry point pointing at `specs/`.
- SECURITY, CODE_OF_CONDUCT: as in sibling repositories.
- `docs/dev-runs/` untracked; `specs/` committed and normative.

## 5. Publish checklist

1. Bump `version` in `metadata.json`, `meson`-free.
2. `make pack`; install the zip locally; verify both features and prefs.
3. Tag `vX.Y.Z`; attach the zip to the GitHub release.
4. Submit the zip to extensions.gnome.org for review.

## 6. Testing strategy

The release milestone is validated by running the CI script locally against a
headless shell and recording the result in `docs/dev-runs/`.

## 7. Open decisions

- **OD-05-1 — Packer.** _Resolved:_ `gnome-extensions pack`, the official tool,
  so the zip layout matches reviewer expectations.
- **OD-05-2 — Node only for tooling.** _Resolved:_ runtime is dependency-free
  GJS; Node is only for lint and unit tests of pure modules.
