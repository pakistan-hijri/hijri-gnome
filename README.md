# Hijri Calendar for GNOME

Pakistan's sighted Hijri date and prayer times in your GNOME desktop — in the
clock menu calendar and, optionally, the top bar.

`hijri-gnome` reads the published [`hijri-api`](https://github.com/pakistan-hijri/hijri-api)
data and augments GNOME Shell's own calendar in place. It shows the Hijri month
in the calendar header, a Hijri day number in every Gregorian cell, and a
Ramadan-aware prayer indicator you can place anywhere on the panel.

It is a reader of the same audited data as the [`hijri-cli`](https://github.com/pakistan-hijri/hijri-cli),
not a second source of truth: it never computes an alternative calendar or
prayer method, and it surfaces the API's confidence level honestly.

## Features

- **Hijri calendar in the clock menu.** A Hijri month line under the Gregorian
  header (both names when a Gregorian month straddles two Hijri months) and the
  Hijri day beneath each Gregorian day, in the same circular cell the shell
  already draws.
- **Clock-menu dates.** Today's Gregorian and Hijri dates share the heading.
  The events card shows both calendars when it displays an explicit date.
- **Top-bar indicator, independent of the clock.** Choose left, centre, or
  right and choose its position. Show the current prayer, the next prayer,
  both prayers, or a Hijri date mode. Click it for today's full prayer list
  and, during Ramadan, Sehri and Iftar.
- **Follows your theme.** Layout only in CSS; colours inherit from the shell
  theme and your accent so it matches light, dark, and custom themes.
- **Maghrib-aware.** The Islamic day advances at Maghrib by default, or at
  midnight if you prefer.
- **Confidence, made visible.** Confirmed, estimated, predicted, and
  unconfirmed dates are labelled; a missing Hijri number is shown honestly for
  days outside coverage.
- **Offline-tolerant.** A bounded local cache keeps the calendar and indicator
  working without a connection.
- **Native preferences.** A clean `Adw.PreferencesWindow` that applies changes
  immediately.

## Install

### From extensions.gnome.org

Search for **Hijri Calendar** in the Extensions app, or visit its page once
published.

### From a release

```sh
gnome-extensions install --force hijri@pakistan-hijri.shell-extension.zip
```

Then **log out and back in** (GNOME only scans extensions at login on Wayland),
and enable **Hijri Calendar** in the Extensions app.

### From source

```sh
git clone https://github.com/pakistan-hijri/hijri-gnome
cd hijri-gnome
npm ci
npm run pack
gnome-extensions install --force build/hijri@pakistan-hijri.shell-extension.zip
```

Requires GNOME Shell 45–50 and GJS. No runtime npm dependencies; Node is only
used for lint and unit tests.

## Using it

Open the clock menu to see the Hijri date and the annotated calendar. To add the
top-bar indicator, open
**Preferences** from the Extensions app or the indicator's own menu, then turn on
**Show indicator**.

| Preference            | What it does                                                                          |
| --------------------- | ------------------------------------------------------------------------------------- |
| City                  | Karachi, Lahore, Peshawar, or Quetta — drives prayer times                            |
| Prayer profile        | Sunni (Hanafi), Sunni (earlier Asr), or Shia (Jafari)                                 |
| Hijri calendar        | Annotate the clock-menu calendar                                                      |
| Day changes           | After Maghrib (Islamic day) or at midnight (civil day)                                |
| Show indicator        | Add the top-bar indicator                                                             |
| Show                  | Current and next prayer, current only, next only, Hijri date, or date and next prayer |
| Panel box / Position  | Where the indicator sits                                                              |
| Time format           | 12-hour or 24-hour                                                                    |
| Show icon / countdown | Optional icon and time remaining until the next prayer                                |

## Accuracy

Dates carry the API's confidence level:

| Level         | Meaning                                       |
| ------------- | --------------------------------------------- |
| `confirmed`   | A verified month-start record exists          |
| `estimated`   | A past month with no verified entry           |
| `predicted`   | A future month                                |
| `unconfirmed` | The last day, pending a sighting announcement |

Only `confirmed` dates are official. Prayer times are calculated, not observed;
they are guidance, and your local mosque or imambargah is the final authority.
Sehri and Iftar use the same Fajr and Maghrib calculations with the profile's
precaution offsets.

The extension does not maintain a second copy of any date or time.

## Data source

All dates and times come from
[`pakistan-hijri/hijri-api`](https://github.com/pakistan-hijri/hijri-api), a
verified, auditable archive of sighted month starts with confidence levels,
served as static JSON. Responses are validated and cached; a malformed payload is
an error, never partial data.

## Development

```sh
npm ci
npm run lint          # ESLint + Prettier check
npm test              # node --test over the pure modules
npm run schema:check  # glib-compile-schemas --strict --dry-run
npm run smoke         # headless gnome-shell enable + ACTIVE assertion
npm run pack          # build/hijri@pakistan-hijri.shell-extension.zip
```

The design lives in [`specs/`](./specs); start with
[`specs/architecture.md`](./specs/architecture.md). See
[`CONTRIBUTING.md`](./CONTRIBUTING.md) to get a change merged.

## License

MIT — see [LICENSE](./LICENSE).
