/* Weather — 7-day forecast for Frederick, MD (21702) via Open-Meteo (no API key). */
(() => {
  'use strict';

  const LAT = 39.4437, LON = -77.4275; // Frederick, MD 21702
  const API =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${LAT}&longitude=${LON}` +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset' +
    '&temperature_unit=fahrenheit&wind_speed_unit=mph' +
    '&timezone=America%2FNew_York&forecast_days=7';

  // ---- WMO weather codes -> { label, icon } ----
  function describe(code, isDay = 1) {
    if (code === 0) return { label: 'Clear', icon: isDay ? 'sun' : 'moon' };
    if (code === 1) return { label: 'Mostly clear', icon: isDay ? 'sun' : 'moon' };
    if (code === 2) return { label: 'Partly cloudy', icon: 'partly' };
    if (code === 3) return { label: 'Overcast', icon: 'cloud' };
    if (code === 45 || code === 48) return { label: 'Fog', icon: 'fog' };
    if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'drizzle' };
    if ((code >= 61 && code <= 67) || code === 80 || code === 81 || code === 82)
      return { label: 'Rain', icon: 'rain' };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86)
      return { label: 'Snow', icon: 'snow' };
    if (code >= 95) return { label: 'Thunderstorms', icon: 'storm' };
    return { label: '—', icon: 'cloud' };
  }

  // ---- Inline SVG icon set ----
  const CLOUD_PATH =
    'M14 30a8 8 0 0 1 .9-15.95A10 10 0 0 1 34.4 16a7.5 7.5 0 0 1-.9 14.95Z';
  function svg(inner) {
    return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  }
  const ICONS = {
    sun: svg(`<circle cx="24" cy="24" r="9" fill="#ffb01f"/>
      <g stroke="#ffb01f" stroke-width="3" stroke-linecap="round">
        <line x1="24" y1="4" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="44"/>
        <line x1="4" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="44" y2="24"/>
        <line x1="9.9" y1="9.9" x2="14.1" y2="14.1"/><line x1="33.9" y1="33.9" x2="38.1" y2="38.1"/>
        <line x1="9.9" y1="38.1" x2="14.1" y2="33.9"/><line x1="33.9" y1="14.1" x2="38.1" y2="9.9"/>
      </g>`),
    moon: svg(`<path d="M38 30.5A16 16 0 0 1 17.5 10 16 16 0 1 0 38 30.5Z" fill="#8e8e93"/>`),
    partly: svg(`<circle cx="18" cy="17" r="8" fill="#ffb01f"/>
      <path d="${CLOUD_PATH}" transform="translate(2 4)" fill="#c7ccd4"/>`),
    cloud: svg(`<path d="${CLOUD_PATH}" transform="translate(0 2)" fill="#aeb4bd"/>`),
    fog: svg(`<path d="${CLOUD_PATH}" transform="translate(0 -3) scale(0.92)" fill="#c3c8cf"/>
      <g stroke="#9aa0a8" stroke-width="3" stroke-linecap="round">
        <line x1="10" y1="34" x2="38" y2="34"/><line x1="14" y1="41" x2="34" y2="41"/>
      </g>`),
    drizzle: svg(`<path d="${CLOUD_PATH}" transform="translate(0 -3) scale(0.92)" fill="#aeb4bd"/>
      <g stroke="#3e9bff" stroke-width="3" stroke-linecap="round">
        <line x1="16" y1="34" x2="15" y2="39"/><line x1="25" y1="34" x2="24" y2="39"/><line x1="34" y1="34" x2="33" y2="39"/>
      </g>`),
    rain: svg(`<path d="${CLOUD_PATH}" transform="translate(0 -3) scale(0.92)" fill="#9aa0a8"/>
      <g stroke="#3e9bff" stroke-width="3" stroke-linecap="round">
        <line x1="16" y1="33" x2="13.5" y2="42"/><line x1="25" y1="33" x2="22.5" y2="42"/><line x1="34" y1="33" x2="31.5" y2="42"/>
      </g>`),
    snow: svg(`<path d="${CLOUD_PATH}" transform="translate(0 -3) scale(0.92)" fill="#c3c8cf"/>
      <g fill="#7fb6e8">
        <circle cx="16" cy="37" r="2.4"/><circle cx="25" cy="41" r="2.4"/><circle cx="34" cy="37" r="2.4"/>
      </g>`),
    storm: svg(`<path d="${CLOUD_PATH}" transform="translate(0 -3) scale(0.92)" fill="#7d838c"/>
      <path d="M25 30 19 40h5l-2 8 8-11h-5l3-7Z" fill="#ffcc00"/>`),
  };
  const icon = (name) => ICONS[name] || ICONS.cloud;

  const $ = (id) => document.getElementById(id);

  function fmtTime(iso) {
    return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function renderCurrent(cur, daily) {
    const d = describe(cur.weather_code, cur.is_day);
    $('heroTemp').textContent = `${Math.round(cur.temperature_2m)}°`;
    $('heroCondText').textContent = d.label;
    $('heroCondIcon').innerHTML = icon(d.icon);
    $('heroHiLo').textContent =
      `H: ${Math.round(daily.temperature_2m_max[0])}°  L: ${Math.round(daily.temperature_2m_min[0])}°`;

    const stats = [
      ['Feels like', `${Math.round(cur.apparent_temperature)}°`],
      ['Humidity', `${cur.relative_humidity_2m}%`],
      ['Wind', `${Math.round(cur.wind_speed_10m)} mph`],
      ['Sunrise', fmtTime(daily.sunrise[0])],
      ['Sunset', fmtTime(daily.sunset[0])],
    ];
    $('weatherStats').innerHTML = stats
      .map(([k, v]) => `<div class="stat-pill">${k} <strong>${v}</strong></div>`)
      .join('');
  }

  function renderForecast(daily) {
    const cards = daily.time.map((iso, i) => {
      const date = new Date(iso + 'T12:00:00');
      const d = describe(daily.weather_code[i]);
      const precip = daily.precipitation_probability_max[i] ?? 0;
      return `
        <div class="day-card${i === 0 ? ' today' : ''}" style="animation-delay:${i * 60}ms">
          <div class="day-name">${i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
          <div class="day-date">${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
          <div class="day-icon" title="${d.label}">${icon(d.icon)}</div>
          <div class="day-hi">${Math.round(daily.temperature_2m_max[i])}°</div>
          <div class="day-lo">${Math.round(daily.temperature_2m_min[i])}°</div>
          <div class="day-precip${precip >= 20 ? '' : ' dry'}">💧 ${precip}%</div>
        </div>`;
    });
    $('forecast').innerHTML = cards.join('');
  }

  // Sky gradient + night mode based on local time of day.
  function paintSky() {
    const h = new Date().getHours();
    const sky = $('heroSky');
    sky.classList.remove('sky-morning', 'sky-evening', 'sky-night');
    document.querySelector('.hero').classList.remove('night');
    if (h >= 5 && h < 10) sky.classList.add('sky-morning');
    else if (h >= 17 && h < 20) sky.classList.add('sky-evening');
    else if (h >= 20 || h < 5) {
      sky.classList.add('sky-night');
      document.querySelector('.hero').classList.add('night');
    }
  }

  async function loadWeather() {
    try {
      const res = await fetch(API, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      renderCurrent(data.current, data.daily);
      renderForecast(data.daily);
    } catch (err) {
      $('heroCondText').textContent = 'Weather unavailable';
      $('forecast').innerHTML =
        `<div class="forecast-error">Couldn’t load the forecast right now. It’ll retry automatically.</div>`;
    }
  }

  paintSky();
  setInterval(paintSky, 5 * 60 * 1000);
  loadWeather();
  setInterval(loadWeather, 30 * 60 * 1000); // refresh every 30 min
})();
