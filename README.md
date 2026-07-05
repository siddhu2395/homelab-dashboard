# Sidwala Homelab Dashboard

Apple-style homelab dashboard: a full-bleed hero with a 3D-tilt render of the house and
current conditions, a 7-day Frederick, MD forecast, and the service grid with live
reachability status.

## Features

- **Weather** — current conditions + 7-day forecast for Frederick, MD 21702 via
  [Open-Meteo](https://open-meteo.com/) (free, no API key). Refreshes every 30 minutes.
- **House hero** — 3D-style illustrated render with pointer tilt and scroll parallax.
  The hero sky shifts with the time of day (morning / day / evening / night).
  Drop a real photo at `site/assets/house.jpg` (e.g., a screenshot from Google Maps 3D
  view) and it automatically replaces the illustration. The photo is gitignored so it
  never leaves your network.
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
