# Specifications

`specs/` is the committed, normative design documentation. Read the milestone
you are implementing before writing code; each milestone explains _why_ a
mechanism is shaped the way it is, and carries numbered open decisions (`OD-xx`)
that must not be silently resolved.

Start here:

- [`architecture.md`](./architecture.md) — system overview, data contract,
  module map, failure modes.
- [`style-guide.md`](./style-guide.md) — how code should read.
- [`agent-practices.md`](./agent-practices.md) — how work is done.

Then the milestones, in order. Later milestones may reference earlier ones;
earlier ones never depend on later ones.

| Milestone                             | Scope                                          |
| ------------------------------------- | ---------------------------------------------- |
| [`00-scaffolding`](./00-scaffolding/) | Package, schema, data client, date domain      |
| [`01-data-client`](./01-data-client/) | Mapping and Hijri month assembly               |
| [`02-calendar`](./02-calendar/)       | Clock-menu calendar decoration and details row |
| [`03-panel`](./03-panel/)             | Top-bar indicator                              |
| [`04-preferences`](./04-preferences/) | Preferences window                             |
| [`05-release`](./05-release/)         | Packaging, CI, docs                            |

Each milestone has:

- `requirements.md` — testable acceptance criteria with stable IDs.
- `design.md` — rationale, interfaces, failure modes, open decisions.
- `tasks.md` — the checklist, each task citing the requirements it satisfies.
