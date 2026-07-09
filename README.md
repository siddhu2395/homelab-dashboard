# Sidwala Homelab Dashboard

Apple-style homelab dashboard: a full-bleed hero with a 3D-tilt render of the house and
current conditions, a 7-day Frederick, MD forecast, and the service grid with live
reachability status.

## Features

- **Weather** — everything lives in the hero: current conditions and the
  feels-like/humidity/wind/sunrise/sunset pills on the left, a frosted-glass 7-day
  forecast panel on the right. Data from [Open-Meteo](https://open-meteo.com/)
  (free, no API key), refreshed every 30 minutes. When editing css/js, bump the
  `?v=` query on the asset links in index.html so browsers pick up the new files.
- **House hero** — dashboard clock (time + date) above an illustrated render of the
  241 Edwin Rd townhome row. 241 is the first unit on the street and gets its own
  character: warm lit windows, bay window, red front door, stone base, porch light,
  flag, planter, and a "241" plaque — plus a Tesla Model Y and Hyundai Santa Fe on the
  two-car driveway. An India-time pill under the clock flips between sun/day and
  moon/night styling so IST is readable at a glance. Pointer tilt and scroll parallax
  included. Drop a
  real photo at `site/assets/house.jpg` and it automatically replaces the illustration;
  the photo is gitignored so it never leaves your network.
- **Day / night scene** — the sun rises low in the morning, sits high during the day,
  and sets orange in the evening; clear nights get a moon, twinkling stars, and the
  street lamp + porch light switch on. Preview with `?phase=morning|day|evening|night`
  (combines with `?wx=`).
- **Market ticker** — scrolling tape under the hero with live quotes (CNBC public
  quote API, no key). VOO, AMD, VXUS, VT, NTSK always included. Refreshes every 60s;
  hover to pause.
- **Live weather theme** — the hero matches current conditions *and* time of day:
  animated rain and snow (canvas particles), drifting clouds, fog banks, lightning
  flashes for thunderstorms, a sun glow on clear days, and matching sky palettes for
  morning / day / evening / night. Preview any theme with a URL param:
  `?wx=clear|partly|cloudy|fog|drizzle|rain|snow|storm`. All motion respects
  `prefers-reduced-motion`.
- **Services** — grouped cards with status probing (browser `no-cors` reachability),
  search (`/` to focus), add/edit/delete, export/import JSON, reset to defaults.
  Config lives in the browser's localStorage under the key `sidwala-homelab-v2`, the
  same key as the previous dashboard, so existing customizations carry over.

## Local testing (Docker)

```sh
docker compose up -d
# open http://localhost:8085
```

Or without Docker:

```sh
cd site && python3 -m http.server 8085
```

## Deployment (sidwalaub01)

The site is static — nginx serving `site/`. On the Ubuntu server:

```sh
git clone <repo-url> ~/homelab-dashboard
cd ~/homelab-dashboard

# stop/remove the old container, then:
docker rm -f dashboard
docker compose up -d
```

To update later:

```sh
cd ~/homelab-dashboard && git pull   # nginx serves the files live; no restart needed
```

## Notes

- Status probes to https services with self-signed certs (UDM Pro, UNAS Pro) show
  offline until the cert is trusted in the browser once — or set their status check
  to *off*.
- Weather is fetched client-side from `api.open-meteo.com`, so browsers need internet
  access; the server itself doesn't.

## Welcome animation

`site/assets/welcome.html` (the "Sidwala Labs Welcome" design) plays full-screen for
~10 seconds on the first visit of each browser session, then fades into the dashboard.
Click anywhere or hit Skip to dismiss early; append `?welcome` to replay it. Skipped
automatically under `prefers-reduced-motion`. To update it, replace that file with a
new export.
