/* Weather — 7-day forecast for Frederick, MD (21702) via Open-Meteo (no API key),
   plus a live weather theme for the hero: sky palette, clouds, rain/snow/fog/lightning.
   Preview any theme with ?wx=clear|partly|cloudy|fog|drizzle|rain|snow|storm */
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

  const KINDS = ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'snow', 'storm'];
  const PARAMS = new URLSearchParams(location.search);
  const OVERRIDE = PARAMS.get('wx');
  const PHASE_OVERRIDE = PARAMS.get('phase'); // morning | day | evening | night

  // ---- WMO weather code -> theme kind ----
  function kindFor(code) {
    if (code === 0 || code === 1) return 'clear';
    if (code === 2) return 'partly';
    if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'cloudy';
  }

  // ---- WMO weather codes -> { label, icon } ----
  function describe(code, isDay = 1) {
    const k = kindFor(code);
    const labels = {
      clear: code === 1 ? 'Mostly clear' : 'Clear', partly: 'Partly cloudy',
      cloudy: 'Overcast', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain',
      snow: 'Snow', storm: 'Thunderstorms',
    };
    const icons = {
      clear: isDay ? 'sun' : 'moon', partly: 'partly', cloudy: 'cloud', fog: 'fog',
      drizzle: 'drizzle', rain: 'rain', snow: 'snow', storm: 'storm',
    };
    return { label: labels[k], icon: icons[k] };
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
    const rows = daily.time.map((iso, i) => {
      const date = new Date(iso + 'T12:00:00');
      const d = describe(daily.weather_code[i]);
      const precip = daily.precipitation_probability_max[i] ?? 0;
      return `
        <div class="fc-row${i === 0 ? ' today' : ''}" style="animation-delay:${i * 60}ms">
          <span class="fc-day">${i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' })}</span>
          <span class="fc-icon" title="${d.label}">${icon(d.icon)}</span>
          <span class="fc-precip">${precip >= 20 ? `💧${precip}%` : ''}</span>
          <span class="fc-lo">${Math.round(daily.temperature_2m_min[i])}°</span>
          <span class="fc-hi">${Math.round(daily.temperature_2m_max[i])}°</span>
        </div>`;
    });
    $('forecast').innerHTML =
      `<div class="fc-head">This week in Frederick</div>` + rows.join('');
  }

  // ==================== Weather theme ====================
  let wxKind = OVERRIDE && KINDS.includes(OVERRIDE) ? OVERRIDE : 'clear';

  function phase() {
    if (PHASE_OVERRIDE) return PHASE_OVERRIDE;
    const h = new Date().getHours();
    if (h >= 5 && h < 10) return 'morning';
    if (h >= 10 && h < 17) return 'day';
    if (h >= 17 && h < 20) return 'evening';
    return 'night';
  }

  function skyClass(kind, ph) {
    const night = ph === 'night';
    if (kind === 'clear' || kind === 'partly') {
      if (night) return 'sky-night';
      if (kind === 'partly') return 'sky-partly-day';
      if (ph === 'morning') return 'sky-morning';
      if (ph === 'evening') return 'sky-evening';
      return '';
    }
    const base = kind === 'drizzle' ? 'rain' : kind;
    return `sky-${base}-${night ? 'night' : 'day'}`;
  }

  function updateTheme() {
    const ph = phase();
    const night = ph === 'night';
    document.body.dataset.weather = wxKind;
    document.body.dataset.phase = ph;
    $('heroSky').className = ('hero-sky ' + skyClass(wxKind, ph)).trim();
    const hero = document.querySelector('.hero');
    hero.classList.toggle('night', night); // dims the render, hides the sun
    // light text whenever the sky is dark
    hero.classList.toggle('lite', night || ['storm', 'rain', 'drizzle'].includes(wxKind));
    FX.set(wxKind);
  }

  // ---- Canvas particles: rain, snow, lightning ----
  const FX = (() => {
    const canvas = $('fx'), flash = $('flash');
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let parts = [], mode = 'clear', raf = 0, boltTimer = 0, W = 0, H = 0;

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.width = canvas.offsetWidth * dpr;
      H = canvas.height = canvas.offsetHeight * dpr;
    }

    function spawn() {
      parts = [];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (mode === 'rain' || mode === 'drizzle' || mode === 'storm') {
        const n = mode === 'drizzle' ? 70 : mode === 'storm' ? 210 : 140;
        const slow = mode === 'drizzle' ? 0.55 : 1;
        for (let i = 0; i < n; i++) parts.push({
          x: Math.random() * W, y: Math.random() * H,
          l: (10 + Math.random() * 14) * dpr,
          v: (9 + Math.random() * 7) * dpr * slow,
          d: (mode === 'storm' ? 2.2 : 1.1) * dpr,
        });
      } else if (mode === 'snow') {
        for (let i = 0; i < 110; i++) parts.push({
          x: Math.random() * W, y: Math.random() * H,
          r: (1.2 + Math.random() * 2.2) * dpr,
          v: (0.5 + Math.random() * 1.1) * dpr,
          ph: Math.random() * Math.PI * 2,
          amp: (0.3 + Math.random() * 0.6) * dpr,
        });
      }
    }

    function step() {
      ctx.clearRect(0, 0, W, H);
      if (mode === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (const p of parts) {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          p.ph += 0.012; p.y += p.v; p.x += Math.sin(p.ph) * p.amp;
          if (p.y > H + 4) { p.y = -4; p.x = Math.random() * W; }
        }
      } else {
        ctx.strokeStyle = mode === 'storm' ? 'rgba(190,205,225,0.6)' : 'rgba(160,180,205,0.55)';
        ctx.lineWidth = (mode === 'storm' ? 1.4 : 1.1) * Math.min(window.devicePixelRatio || 1, 2);
        ctx.beginPath();
        for (const p of parts) {
          ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.d, p.y + p.l);
          p.y += p.v; p.x -= p.d * 0.45;
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * (W + 40); }
        }
        ctx.stroke();
      }
      raf = requestAnimationFrame(step);
    }

    function bolt() {
      flash.animate(
        [{ opacity: 0 }, { opacity: 0.55 }, { opacity: 0.05 }, { opacity: 0.3 }, { opacity: 0 }],
        { duration: 650, easing: 'ease-out' });
      boltTimer = setTimeout(bolt, 3500 + Math.random() * 6500);
    }

    function set(kind) {
      // already running this effect — don't restart the particles
      if (kind === mode && (raf || !['rain', 'drizzle', 'storm', 'snow'].includes(kind))) return;
      mode = kind;
      cancelAnimationFrame(raf); raf = 0;
      clearTimeout(boltTimer);
      ctx.clearRect(0, 0, W, H);
      if (reduced) return;
      if (['rain', 'drizzle', 'storm', 'snow'].includes(kind)) {
        size(); spawn();
        raf = requestAnimationFrame(step);
      }
      if (kind === 'storm') boltTimer = setTimeout(bolt, 1200);
    }

    window.addEventListener('resize', () => { if (raf) { size(); spawn(); } });
    return { set };
  })();

  let lastPayload = '';
  let hadError = false;

  async function loadWeather() {
    try {
      const res = await fetch(API, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // only touch the DOM when the data actually changed (keeps animations calm)
      const payload = JSON.stringify([data.current, data.daily]);
      if (payload !== lastPayload || hadError) {
        renderCurrent(data.current, data.daily);
        renderForecast(data.daily);
        lastPayload = payload;
        hadError = false;
      }
      if (!OVERRIDE) wxKind = kindFor(data.current.weather_code);
      updateTheme();
    } catch (err) {
      if (hadError) return; // already showing the error state
      hadError = true;
      $('heroCondText').textContent = 'Weather unavailable';
      $('forecast').innerHTML =
        `<div class="forecast-error">Couldn’t load the forecast right now. It’ll retry automatically.</div>`;
    }
  }

  // scatter twinkling stars across the upper sky (visible on clear nights)
  (() => {
    const wrap = $('stars');
    if (!wrap) return;
    let html = '';
    for (let i = 0; i < 44; i++) {
      const size = (1.2 + Math.random() * 1.6).toFixed(1);
      html += `<span class="star" style="left:${(Math.random() * 100).toFixed(1)}%;` +
        `top:${(Math.random() * 100).toFixed(1)}%;width:${size}px;height:${size}px;` +
        `animation-delay:${(Math.random() * 4).toFixed(1)}s;` +
        `animation-duration:${(2.5 + Math.random() * 3).toFixed(1)}s"></span>`;
    }
    wrap.innerHTML = html;
  })();

  updateTheme();
  loadWeather();
  setInterval(loadWeather, 15000); // live refresh, DOM only updates on change
})();
