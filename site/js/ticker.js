/* Market ticker tape — live quotes from CNBC's public quote service (no API key,
   CORS-enabled). VOO, AMD, VXUS, VT, NTSK are always included. */
(() => {
  'use strict';

  const SYMBOLS = ['VOO', 'AMD', 'VXUS', 'VT', 'NTSK',
    'AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'SPY', 'QQQ'];
  const API = 'https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol' +
    '?symbols=' + SYMBOLS.join('|') +
    '&requestMethod=itv&noform=1&partnerId=2&fund=1&output=json';

  const tracks = document.querySelectorAll('.ticker-track');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function render(quotes) {
    const items = quotes.map((q) => {
      const dir = q.changetype === 'UP' ? 'up' : q.changetype === 'DOWN' ? 'down' : 'flat';
      const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '·';
      return `<span class="tk"><strong>${esc(q.symbol)}</strong> $${esc(q.last)}` +
        ` <span class="tk-chg ${dir}">${arrow} ${esc(q.change_pct || '')}</span></span>`;
    }).join('');
    // content doubled so the -50% scroll loops seamlessly
    tracks.forEach((t) => { t.innerHTML = items + items; });
  }

  async function load() {
    try {
      const res = await fetch(API, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      let quotes = data?.FormattedQuoteResult?.FormattedQuote || [];
      if (!Array.isArray(quotes)) quotes = [quotes];
      quotes = quotes.filter((q) => q && q.last);
      if (quotes.length) render(quotes);
    } catch { /* keep the previous tape contents */ }
  }

  load();
  setInterval(load, 60000);
})();
