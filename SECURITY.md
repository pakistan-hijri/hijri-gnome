# Security Policy

## Supported versions

`hijri-gnome` is pre-1.0. Only the latest release is supported — please
reproduce against it before reporting.

| Version                      | Supported |
| ---------------------------- | --------- |
| Latest release (`0.x`)       | Yes       |
| `main` at the current commit | Yes       |
| Anything older               | No        |

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Use GitHub's private vulnerability reporting on this repository:
[Report a vulnerability](https://github.com/pakistan-hijri/hijri-gnome/security/advisories/new).
If that form is unavailable, email shaheer.anser@gmail.com with
`hijri-gnome security` in the subject.

Include, as far as you can: the version or commit, your GNOME Shell version, a
minimal reproduction, and the impact you believe it has.

## What to expect

This is a small project maintained by one person. Acknowledgement is targeted
within a week, and a fix for a confirmed issue as soon as practical. You will be
credited in the advisory unless you ask not to be.

## Scope

`hijri-gnome` runs inside GNOME Shell, reads untrusted JSON from a remote API,
and writes a local cache. The following areas are worth looking at:

- **API payload handling** — responses are untrusted. A crafted response must
  not crash the shell, exhaust memory, or inject Pango markup or control
  sequences into the UI. Remote strings are escaped before markup rendering.
- **Cache paths** — cache keys are derived from URLs hashed with SHA-256, so a
  crafted base URL cannot escape the cache directory.
- **Privileges** — the extension runs with the user's privileges inside the
  compositor. It must not execute remote content or launch processes.
- **Secret handling** — the extension holds no credentials. It must never log,
  cache, or echo them if that changes.

Out of scope: the accuracy or official status of dates and prayer times. Those
are data-quality issues for
[`hijri-api`](https://github.com/pakistan-hijri/hijri-api), not vulnerabilities
in this extension.
