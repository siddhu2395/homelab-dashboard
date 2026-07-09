/* Sidwala Homelab — services grid, status probing, edit modal, and page motion. */
(() => {
  'use strict';
  const STORE_KEY = 'sidwala-homelab-v2'; // same key as v2 so saved services carry over

  // ---- Official service logos (dashboard-icons CDN) ----
  const ICONS_CDN = 'https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/';
  const LOGOS = {
    'unifi-gw':   ICONS_CDN + 'unifi.png',
    'unifi-prot': ICONS_CDN + 'unifi-protect.png',
    'ha':         ICONS_CDN + 'home-assistant.png',
    'homebridge': ICONS_CDN + 'homebridge.png',
    'plex':       ICONS_CDN + 'plex.png',
    'portainer':  ICONS_CDN + 'portainer.png',
    'uptime':     ICONS_CDN + 'uptime-kuma.png',
  };

  // ---- Default services ----
  const DEFAULTS = [
    { id: 'unifi-gw',   name: 'UniFi Gateway',   icon: LOGOS['unifi-gw'],   url: 'https://192.168.1.1',                                    desc: 'UDM Pro · network controller', group: 'Network',    check: 'off'  },
    { id: 'unifi-prot', name: 'UniFi Protect',   icon: LOGOS['unifi-prot'], url: 'https://192.168.1.1/protect',                            desc: 'Cameras & doorbell',           group: 'Network',    check: 'off'  },
    { id: 'ha',         name: 'Home Assistant',  icon: LOGOS['ha'],         url: 'https://homeassistant.sidwalalabs.uk/home/overview',     desc: 'Smart home hub',               group: 'Smart Home', check: 'auto' },
    { id: 'homebridge', name: 'Homebridge',      icon: LOGOS['homebridge'], url: 'https://homebridge.sidwalalabs.uk/login',                desc: 'HomeKit bridge',               group: 'Smart Home', check: 'auto' },
    { id: 'plex',       name: 'Plex',            icon: LOGOS['plex'],       url: 'https://plex.sidwalalabs.uk/web/index.html#!/',          desc: 'Media server',                 group: 'Media',      check: 'auto' },
    { id: 'portainer',  name: 'Portainer',       icon: LOGOS['portainer'],  url: 'https://portainer.sidwalalabs.uk/#!/3/docker/dashboard', desc: 'Docker management',            group: 'Apps',       check: 'auto' },
    { id: 'uptime',     name: 'Uptime Kuma',     icon: LOGOS['uptime'],     url: 'https://uptime.sidwalalabs.uk/dashboard',                desc: 'Service monitoring & alerts',  group: 'Apps',       check: 'auto' },
    { id: 'planner',    name: 'Sidwala Planner', icon: '🏠',                url: 'http://192.168.1.50:3000',                               desc: 'Household tasks · Mac Mini',   group: 'Apps',       check: 'auto' }
  ];
  const GROUP_ORDER = ['Smart Home', 'Network', 'Media', 'Apps', 'AI', 'Storage', 'Infrastructure'];

  let services = load();
  let statuses = {};      // id -> 'up' | 'down' | 'checking' | 'nocheck'
  let editingId = null;
  let filter = '';

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          // migrate old emoji icons to official logos for known services
          for (const s of parsed) {
            if (LOGOS[s.id] && !/^https?:\/\//i.test(s.icon || '')) s.icon = LOGOS[s.id];
          }
          return parsed;
        }
      }
    } catch (e) { /* fall through to defaults */ }
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(services)); }

  // ---------- Rendering ----------
  const groupsEl = document.getElementById('groups');
  const emptyEl = document.getElementById('empty');

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c =>
      ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function hostOf(url) {
    try { const u = new URL(url); return u.host + (u.pathname !== '/' ? u.pathname : ''); }
    catch { return url; }
  }

  function render() {
    const q = filter.trim().toLowerCase();
    const visible = services.filter(s =>
      !q || [s.name, s.desc, s.url, s.group].join(' ').toLowerCase().includes(q));

    const groups = {};
    for (const s of visible) (groups[s.group || 'Other'] ??= []).push(s);
    const names = Object.keys(groups).sort((a, b) => {
      const ai = GROUP_ORDER.indexOf(a), bi = GROUP_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
    });

    groupsEl.innerHTML = names.map(g => `
      <section class="group">
        <div class="group-label">
          <h2>${esc(g)}</h2>
          <span class="count">${groups[g].length}</span>
        </div>
        <div class="grid">
          ${groups[g].map(cardHtml).join('')}
        </div>
      </section>`).join('');

    emptyEl.style.display = visible.length ? 'none' : 'block';
    updateGroupDatalist();
    applyStatuses();
  }

  function iconHtml(icon) {
    if (/^https?:\/\//i.test(icon || '')) {
      return `<img src="${esc(icon)}" alt="" loading="lazy" onerror="this.outerHTML='·'">`;
    }
    return esc(icon || '·');
  }

  function cardHtml(s) {
    const st = statuses[s.id] || (s.check === 'off' ? 'nocheck' : 'checking');
    return `
      <a class="card" href="${esc(s.url)}" target="_blank" rel="noopener" data-id="${esc(s.id)}">
        <div class="top">
          <div class="icon">${iconHtml(s.icon)}</div>
          <div>
            <div class="name">${esc(s.name)}</div>
            <div class="desc">${esc(s.desc || '')}</div>
          </div>
        </div>
        <div class="port-line">
          <span class="led ${st}" data-led="${esc(s.id)}"></span>
          <span class="addr">${esc(hostOf(s.url))}</span>
          <span class="status-word ${st}" data-word="${esc(s.id)}">${wordFor(st)}</span>
        </div>
        <span class="edit-actions">
          <button class="mini-btn" data-edit="${esc(s.id)}" title="Edit">✎</button>
          <button class="mini-btn danger-btn" data-del="${esc(s.id)}" title="Delete">✕</button>
        </span>
      </a>`;
  }

  function wordFor(st) {
    return { up: 'Online', down: 'No reply', checking: 'Probing', nocheck: '—' }[st] || '';
  }

  function applyStatuses() {
    for (const s of services) {
      const st = statuses[s.id] || (s.check === 'off' ? 'nocheck' : 'checking');
      const led = document.querySelector(`[data-led="${CSS.escape(s.id)}"]`);
      const word = document.querySelector(`[data-word="${CSS.escape(s.id)}"]`);
      if (led) led.className = 'led ' + st;
      if (word) { word.className = 'status-word ' + st; word.textContent = wordFor(st); }
    }
  }

  function updateGroupDatalist() {
    const dl = document.getElementById('groupList');
    const names = [...new Set([...GROUP_ORDER, ...services.map(s => s.group).filter(Boolean)])];
    dl.innerHTML = names.map(n => `<option value="${esc(n)}">`).join('');
  }

  // ---------- Status probing ----------
  async function probe(service) {
    if (service.check === 'off') { statuses[service.id] = 'nocheck'; return; }
    statuses[service.id] = 'checking'; applyStatuses();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    try {
      // no-cors: an opaque response still means "something answered on that socket"
      await fetch(service.url, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
      statuses[service.id] = 'up';
    } catch {
      statuses[service.id] = 'down';
    } finally {
      clearTimeout(t);
      applyStatuses();
    }
  }
  function probeAll() { services.forEach(probe); }

  // ---------- Modal ----------
  const backdrop = document.getElementById('modalBackdrop');
  const fields = {
    name: document.getElementById('fName'),
    icon: document.getElementById('fIcon'),
    url: document.getElementById('fUrl'),
    desc: document.getElementById('fDesc'),
    group: document.getElementById('fGroup'),
    check: document.getElementById('fCheck'),
  };

  function openModal(service) {
    editingId = service ? service.id : null;
    document.getElementById('modalTitle').textContent = service ? 'Edit service' : 'Add service';
    fields.name.value = service?.name || '';
    fields.icon.value = service?.icon || '';
    fields.url.value = service?.url || '';
    fields.desc.value = service?.desc || '';
    fields.group.value = service?.group || '';
    fields.check.value = service?.check || 'auto';
    backdrop.classList.add('open');
    requestAnimationFrame(() => backdrop.classList.add('visible'));
    fields.name.focus();
  }
  function closeModal() {
    backdrop.classList.remove('visible');
    setTimeout(() => backdrop.classList.remove('open'), 250);
    editingId = null;
  }

  document.getElementById('saveBtn').addEventListener('click', () => {
    const name = fields.name.value.trim();
    let url = fields.url.value.trim();
    if (!name || !url) { alert('Name and URL are required.'); return; }
    if (!/^https?:\/\//i.test(url)) url = 'http://' + url;
    const data = {
      name, url,
      icon: fields.icon.value.trim() || '·',
      desc: fields.desc.value.trim(),
      group: fields.group.value.trim() || 'Other',
      check: fields.check.value,
    };
    if (editingId) {
      const i = services.findIndex(s => s.id === editingId);
      services[i] = { ...services[i], ...data };
      delete statuses[editingId];
    } else {
      services.push({ id: 'svc-' + Date.now().toString(36), ...data });
    }
    save(); render(); probeAll(); closeModal();
  });
  document.getElementById('cancelBtn').addEventListener('click', closeModal);
  backdrop.addEventListener('click', e => { if (e.target === backdrop) closeModal(); });

  // ---------- Card actions (event delegation) ----------
  groupsEl.addEventListener('click', e => {
    const editId = e.target.closest('[data-edit]')?.dataset.edit;
    const delId = e.target.closest('[data-del]')?.dataset.del;
    if (editId || delId) {
      e.preventDefault(); e.stopPropagation();
      if (editId) openModal(services.find(s => s.id === editId));
      if (delId) {
        const s = services.find(x => x.id === delId);
        if (confirm(`Remove "${s.name}" from the dashboard?`)) {
          services = services.filter(x => x.id !== delId);
          delete statuses[delId];
          save(); render();
        }
      }
    }
  });

  // ---------- Toolbar ----------
  const searchEl = document.getElementById('search');
  searchEl.addEventListener('input', () => { filter = searchEl.value; render(); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== searchEl && !backdrop.classList.contains('open')) {
      e.preventDefault(); searchEl.focus();
    }
    if (e.key === 'Escape') {
      if (backdrop.classList.contains('open')) closeModal();
      else if (document.activeElement === searchEl) { searchEl.value = ''; filter = ''; render(); searchEl.blur(); }
    }
  });
  document.getElementById('addBtn').addEventListener('click', () => openModal(null));
  document.getElementById('refreshBtn').addEventListener('click', probeAll);
  const editBtn = document.getElementById('editBtn');
  editBtn.addEventListener('click', () => {
    document.body.classList.toggle('edit-mode');
    editBtn.classList.toggle('editing-on');
    editBtn.textContent = document.body.classList.contains('edit-mode') ? 'Done' : 'Edit';
  });

  // ---------- Export / import / reset ----------
  document.getElementById('exportBtn').addEventListener('click', e => {
    e.preventDefault();
    const blob = new Blob([JSON.stringify(services, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob), download: 'sidwala-homelab-config.json'
    });
    a.click(); URL.revokeObjectURL(a.href);
  });
  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', e => { e.preventDefault(); importFile.click(); });
  importFile.addEventListener('change', () => {
    const f = importFile.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const arr = JSON.parse(r.result);
        if (!Array.isArray(arr)) throw new Error('not an array');
        services = arr.map((s, i) => ({ id: s.id || 'svc-' + i, check: 'auto', ...s }));
        statuses = {}; save(); render(); probeAll();
      } catch { alert('That file is not a valid dashboard config.'); }
      importFile.value = '';
    };
    r.readAsText(f);
  });
  document.getElementById('resetBtn').addEventListener('click', e => {
    e.preventDefault();
    if (confirm('Reset to the default service list? Your customizations will be lost.')) {
      services = JSON.parse(JSON.stringify(DEFAULTS));
      statuses = {}; save(); render(); probeAll();
    }
  });

  // ---------- Welcome animation (once per session; ?welcome replays) ----------
  {
    const overlay = document.getElementById('welcome');
    const WELCOME_KEY = 'sidwala-welcomed';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const force = new URLSearchParams(location.search).has('welcome');
    if (overlay && !reduced && (force || !sessionStorage.getItem(WELCOME_KEY))) {
      sessionStorage.setItem(WELCOME_KEY, '1');
      const frame = document.getElementById('welcomeFrame');
      frame.src = 'assets/welcome.html';
      overlay.hidden = false;
      let gone = false;
      const dismiss = () => {
        if (gone) return;
        gone = true;
        overlay.classList.add('done');
        setTimeout(() => overlay.remove(), 1000); // stops the iframe too
      };
      setTimeout(dismiss, 11000); // the animation runs ~10s
      overlay.addEventListener('click', dismiss);
    } else if (overlay) {
      overlay.remove();
    }
  }

  // ---------- Connectivity tiles (nav) ----------
  const netDot = document.getElementById('netDot');
  const srvDot = document.getElementById('srvDot');
  const setDot = (el, ok) => { el.className = 'net-dot ' + (ok ? 'up' : 'down'); };

  async function probeUrl(url, opts = {}) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    try {
      await fetch(url, { cache: 'no-store', signal: ctrl.signal, ...opts });
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(t);
    }
  }
  async function checkNet() {
    if (!navigator.onLine) { setDot(netDot, false); return; }
    // no-cors probe: resolves whenever the network round-trip succeeds
    setDot(netDot, await probeUrl('https://www.gstatic.com/generate_204', { mode: 'no-cors' }));
  }
  async function checkSrv() {
    // same-origin probe: this browser -> the web server hosting the dashboard
    setDot(srvDot, await probeUrl('css/style.css?ping=' + Date.now(), { method: 'HEAD' }));
  }
  function checkLinks() { checkNet(); checkSrv(); }
  window.addEventListener('online', checkLinks);
  window.addEventListener('offline', () => { setDot(netDot, false); checkSrv(); });
  checkLinks();
  setInterval(checkLinks, 15000);

  // ---------- Clock ----------
  function tick() {
    const now = new Date();
    const t = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const [hm, ap] = t.split(' ');
    document.getElementById('heroClock').innerHTML =
      `${hm}<span class="ampm">${ap || ''}</span>`;
    document.getElementById('heroDate').textContent =
      now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    // India (IST) with a day/night cue
    const istTime = now.toLocaleTimeString('en-US',
      { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    const istHour = parseInt(new Intl.DateTimeFormat('en-US',
      { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(now), 10);
    const istDay = now.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'Asia/Kolkata' });
    const localDay = now.toLocaleDateString('en-US', { weekday: 'short' });
    const daytime = istHour >= 6 && istHour < 18;
    const india = document.getElementById('indiaTime');
    india.className = 'india-time ' + (daytime ? 'ist-day' : 'ist-night');
    india.innerHTML = `${daytime ? '☀️' : '🌙'} India · <strong>${istTime}</strong>` +
      (istDay !== localDay ? ` ${istDay}` : '');
  }
  tick(); setInterval(tick, 5000);

  // ==================== Page motion ====================
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Nav hairline once scrolled
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Scroll reveals
  const observer = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (en.isIntersecting) { en.target.classList.add('in'); observer.unobserve(en.target); }
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  // House tilt (pointer) + parallax (scroll)
  const scene = document.getElementById('scene');
  const tiltEl = document.getElementById('sceneTilt');
  if (!reducedMotion && scene && tiltEl) {
    let rx = 0, ry = 0, py = 0;
    const apply = () =>
      tiltEl.style.transform = `translateY(${py}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    document.querySelector('.hero').addEventListener('pointermove', e => {
      const r = scene.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / r.width;   // -0.5 .. 0.5
      const ny = (e.clientY - (r.top + r.height / 2)) / r.height;
      ry = nx * 7; rx = -ny * 4;
      apply();
    });
    document.querySelector('.hero').addEventListener('pointerleave', () => { rx = ry = 0; apply(); });
    const narrow = window.matchMedia('(max-width: 900px)');
    window.addEventListener('scroll', () => {
      py = narrow.matches ? 0 : Math.min(window.scrollY * 0.12, 60);
      apply();
    }, { passive: true });
  }

  // Optional real photo: drop a file at assets/house.jpg to replace the illustration.
  // Probe with a detached Image and only swap once it has verifiably decoded, so a
  // missing/broken file can never hide the illustration or leave a broken-image box.
  {
    const probe = new Image();
    probe.onload = () => {
      if (!probe.naturalWidth) return;
      const photo = document.getElementById('housePhoto');
      photo.src = probe.src;
      photo.hidden = false;
      document.getElementById('houseArt').style.display = 'none';
    };
    probe.src = 'assets/house.jpg'; // 404s silently if absent; illustration stays
  }

  // ---------- Boot ----------
  render();
  probeAll();
  setInterval(probeAll, 15000);
})();
