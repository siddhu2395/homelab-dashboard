# Sidwala Homelab Dashboard

Apple-style homelab dashboard: a full-bleed hero with a 3D-tilt render of the house and
current conditions, a 7-day Frederick, MD forecast, and the service grid with live
reachability status.

## Features

- **Weather** — current conditions + 7-day forecast for Frederick, MD 21702 via
  [Open-Meteo](https://open-meteo.com/) (free, no API key). Refreshes every 30 minutes.
- **House hero** — illustrated render of the 241 Edwin Rd townhome row (3-story units,
  front-load garages, stone bases, dormers, a "241" plaque on the end unit) with pointer
  tilt and scroll parallax. Drop a real photo at `site/assets/house.jpg` and it
  automatically replaces the illustration; the photo is gitignored so it never leaves
  your network.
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
