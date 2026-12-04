/* Shared shell for every portal page: one sidebar, one top bar, four roles.
   Pages call App.mount({...}). Sample state is kept in localStorage (per browser) so flows can be clicked through. */
(function () {
  var D = window.DBT_DATA;
  var mem = {};

  /* ---------- storage ---------- */
  var store = {
    get: function (k, seed) {
      try { var v = localStorage.getItem('dbt-' + k); if (v !== null) return JSON.parse(v); } catch (e) { if (k in mem) return mem[k]; }
      return seed === undefined ? undefined : JSON.parse(JSON.stringify(seed));
    },
    set: function (k, v) { try { localStorage.setItem('dbt-' + k, JSON.stringify(v)); } catch (e) { mem[k] = v; } },
    reset: function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('dbt-') === 0 && k !== 'dbt-theme-v2') localStorage.removeItem(k); }); } catch (e) {} mem = {}; }
  };

  /* ---------- roles and menus ---------- */
  var ROLES = {
    client: { pid: 'p3', label: 'Client', name: 'Aisha Khan', email: 'aisha.khan@gmail.com', companies: ['c1'], owner: true, tenant: 'aisha.khan@gmail.com', home: 'dashboard.html', homeName: 'Overview', area: 'Client workspace', member: { name: 'Mia Fischer', email: 'mia.fischer@company1.example', companies: ['c1'] } },
    multi: { pid: 'p8', label: 'Multi-company client', name: 'Diego Alvarez', email: 'diego@acme.co', companies: ['c1', 'c2', 'elite'], owner: true, tenant: 'diego@acme.co', home: 'companies.html', homeName: 'Companies', area: 'Client workspace', member: { name: 'Priya Shah', email: 'priya.shah@acme.co', companies: ['c2', 'elite'] } },
    guest: { pid: 'p6', label: 'Guest', name: 'Jordan Lee', email: 'jordan@example.com', companies: ['c1'], owner: false, tenant: 'aisha.khan@gmail.com', home: 'dashboard.html', homeName: 'Overview', area: 'Guest access' },
    admin: { pid: 'p1', label: 'Admin', name: 'Khan Abid', email: 'khan@gmail.com', companies: [], owner: true, home: 'admin.html', homeName: 'Admin overview', area: 'Admin' }
  };
  var CLIENT_NAV = [['dashboard.html', 'Overview'], ['market.html', 'Market activity'], ['trades.html', 'Trade history'], ['comparison.html', 'Peer comparison'], ['reports.html', 'Reports'], ['accounting.html', 'Statements & Subscription'], ['tickets.html', 'Support']];
  var COMPANY_NAV = CLIENT_NAV.filter(function (n) { return n[0] !== 'tickets.html'; });
  var NAV = {
    client: CLIENT_NAV,
    multi: [['companies.html', 'Companies']].concat(CLIENT_NAV),
    guest: [['dashboard.html', 'Overview'], ['market.html', 'Market activity'], ['trades.html', 'Trade history'], ['comparison.html', 'Peer comparison'], ['reports.html', 'Reports']],
    admin: [['admin.html', 'Admin overview'], ['companies.html', 'Companies'], ['publish.html', 'Publish documents'], ['signup-links.html', 'Client sign-up links'], ['access-requests.html', 'Access requests'], ['profile-reviews.html', 'Profile reviews'], ['users.html', 'Users'], ['admin-subscriptions.html', 'Subscriptions'], ['access-log.html', 'Access log'], ['tickets.html', 'Support tickets'], ['wireframes.html', 'Screen map']]
  };

  /* Profile dropdown (opens from the signed-in name in the top bar). The order below is fixed by the client.
     `roles` mirrors the roles passed to App.mount on each destination page, so the menu never offers a page the person cannot open.
     `company` items belong to one company: they show for a client only while they have a company, and for an admin only inside a company workspace. */
  var ACCOUNT_MENU = [
    { href: 'account.html', label: 'My account', roles: ['client', 'multi', 'guest', 'admin'] },
    { href: 'company.html', label: 'Company profile', roles: ['client', 'multi', 'guest', 'admin'], company: true },
    { href: 'team.html', label: 'Team', roles: ['client', 'multi', 'admin'], company: true },
    { href: 'data-health.html', label: 'Data health', roles: ['admin'] }
  ];
  function accountMenu(role, inCompany) {
    return ACCOUNT_MENU.filter(function (it) { return it.roles.indexOf(role) >= 0 && (!it.company || inCompany); });
  }

  function defaultSession(role) {
    var r = ROLES[role];
    return { role: role, name: r.name, email: r.email, companies: r.companies.slice(), owner: r.owner, tenant: r.tenant };
  }
  function session() {
    var s = store.get('session');
    if (!s || !ROLES[s.role]) { s = defaultSession('client'); store.set('session', s); }
    return s;
  }
  function login(role) {
    var pid = ROLES[role].pid, p = pid && store.get('people', D.PEOPLE).filter(function (x) { return x.id === pid; })[0];
    if (p) { store.set('session', { role: role, name: p.name, email: p.email, companies: (p.companies || []).slice(), owner: !!p.owner, tenant: p.tenant }); }
    else store.set('session', defaultSession(role));
    store.set('company', null); return ROLES[role].home;
  }
  function setSession(s) { store.set('session', s); store.set('company', null); }

  /* ---------- helpers ---------- */
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return Number(n).toLocaleString('en-GB'); }
  function badge(cls, text) { return '<span class="bd ' + cls + '">' + esc(text) + '</span>'; }
  function chips(ids) {
    if (!ids || !ids.length) return '<span class="text-cap">&mdash;</span>';
    return '<span class="chip-list">' + ids.map(function (i) { var n = (D.COMPANIES[i] || { name: i }).name; return '<span class="chip" title="' + esc(n) + '">' + esc(n) + '</span>'; }).join('') + '</span>';
  }
  function logo(size) { size = size || 28; return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 3 30 29H2z" fill="#F2B705"/><path d="M16 12 21.5 23h-11z" fill="#0A1220"/></svg><span class="text-sm font-semibold tracking-widest">DELTABLOCK</span>'; }
  function today() { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date()); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(d); }
  function token(prefix) { return (prefix || 't') + '-' + Math.random().toString(36).slice(2, 8); }
  function absUrl(rel) { try { return new URL(rel, location.href).href; } catch (e) { return rel; } }
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function typeLabel(p) { return p.type === 'admin' ? 'Admin' : p.type === 'guest' ? 'Guest' : ((p.manages && p.manages.length) ? 'Company manager' : 'Colleague'); }
  /* Role names shown to the signed-in person: Admin, Guest, Company manager or Colleague. */
  function roleName(m) { return m.role === 'admin' ? 'Admin' : m.role === 'guest' ? 'Guest' : (m.manages && m.manages.length ? 'Company manager' : 'Colleague'); }

  /* Currency, time zone and date helpers (round 7). Companies default to EUR and UTC; the SGX company carries its own. */
  function cur(co) { co = co || {}; return { code: co.cur || 'EUR', sym: co.sym || '€', tz: co.tz || 'UTC', tzName: co.tzName || 'UTC' }; }
  function money(co, v, d) { return cur(co).sym + Number(v).toFixed(d == null ? 3 : d); }
  function fmtDay(iso) { return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z')); }
  function span(a, b) {
    var f = function (iso, y) { return new Intl.DateTimeFormat('en-GB', y ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z')); };
    return f(a, a.slice(0, 4) !== b.slice(0, 4)) + ' – ' + f(b, true);
  }
  function monthsBack(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - n); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
  /* Data date, period and time zone shown on every data page; warns when the feed is delayed. */
  function dataBar(co, periodHtml, warn) {
    var ok = !co.feed || co.feed[0] === 'ok', c = cur(co);
    var line = '<div class="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-cap" data-databar>' + (co.feed ? badge(co.feed[0], co.feed[1]) : '') +
      '<span>Latest data <b class="mono text-ink">' + esc(co.last || 'not available') + '</b></span><span>Period <b class="text-ink">' + periodHtml + '</b></span><span>Times in <b class="text-ink">' + esc(c.tzName) + '</b></span></div>';
    if (ok || warn === false) return line;
    return '<div class="card mb-3 flex gap-3 border-l-4 p-4" style="border-left-color:#F2B705" role="status"><span class="bd warn shrink-0 self-start">Data delayed</span><p class="text-sm text-mut">Trade data feed: ' + esc(String(co.feed[1]).toLowerCase()) + '. The latest data is from ' + esc(co.last || 'an unknown time') + ', so recent figures may be incomplete until it catches up.</p></div>' + line;
  }
  /* Target status per company (last 30 days): on target, off target or no data. */
  function targetStatus(id) {
    var co = D.COMPANIES[id], K = D.KPI[id];
    if (!co || !K || co.timTarget == null || co.sprTarget == null) return { state: 'none', issues: [] };
    var k = K['30d'], issues = [], ms = medianSpread(id, 30), spr = ms === null ? k.spr : ms;
    if (k.tim < co.timTarget) issues.push('Time in market ' + k.tim.toFixed(1) + '% (target ' + co.timTarget + '%)');
    if (spr > co.sprTarget) issues.push('Median spread ' + spr.toFixed(1) + ' bps (target ' + co.sprTarget + ' bps)');
    return { state: issues.length ? 'off' : 'on', issues: issues };
  }
  function targetBadge(t) { return t.state === 'on' ? badge('ok', 'On target') : t.state === 'off' ? badge('warn', 'Off target') : badge('dr', 'No target data'); }
  /* Ticket status wording differs by viewer: clients see whose turn it is; Deltablock sees what it has to do. */
  function ticketStatus(status, admin) {
    if (admin) return TICKET_STATUS[status] || ['dr', status];
    return status === 'ours' ? ['inf', 'With Deltablock'] : status === 'client' ? ['warn', 'Waiting for your reply'] : (TICKET_STATUS[status] || ['dr', status]);
  }
  function daysUntil(iso) { return Math.round((Date.parse(iso) - Date.parse(D.TODAY)) / 86400000); }
  function pending() { return store.get('requests', D.REQUESTS).filter(function (r) { return r.status === 'pending'; }).length; }
  function profilePending() { return (store.get('profile-reviews', []) || []).filter(function (r) { return r.status === 'pending'; }).length; }

  /* Deterministic sample series per company so every page agrees: price, volume, spread. */
  function rng(seed) { var x = seed >>> 0; return function () { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  function seedOf(id) { var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }
  function series(id, n, salt) {
    var c = D.COMPANIES[id], r = rng(seedOf(id) + (salt || 0)), p = c.price * 0.93, out = [];
    for (var i = 0; i < n; i++) { p += (r() - 0.46) * c.price * 0.03; p = Math.max(c.price * 0.75, Math.min(c.price * 1.18, p)); out.push({ p: p, v: c.vol30 / 30 * (0.35 + r() * 1.3), s: c.spread30 * (0.8 + r() * 0.45) }); }
    var k = c.price / out[n - 1].p; out.forEach(function (x) { x.p *= k; });
    return out;
  }
  function fmtDate(iso) { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z')); }
  function addIso(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  /* ---------- median reporting ----------
     The client reports medians instead of arithmetic averages, because a few extreme trading days distort an average.
     median() works on a copy: sort numerically, take the middle value, or the mean of the two middle values when the count is even. */
  function median(vals) {
    var a = (vals || []).filter(function (v) { return v !== null && v !== undefined && v !== '' && isFinite(Number(v)); }).map(Number).sort(function (x, y) { return x - y; });
    var n = a.length, h = n >> 1;
    return n ? (n % 2 ? a[h] : (a[h - 1] + a[h]) / 2) : null;
  }
  var DAYS = 364, dayCache = {}; /* daily observations kept per company; 364 days = the 12-month range on Market activity */
  var PERIOD_DAYS = { '24h': 1, '7d': 7, '30d': 30 }; /* reporting periods on Overview and Market activity, as numbers of daily observations */
  function splitInt(r, n, total, lo, hi, wts) { /* integers that add up exactly to total */
    var w = [], sum = 0, i; for (i = 0; i < n; i++) { w.push((wts ? wts[i] : 1) * (lo + r() * (hi - lo))); sum += w[i]; }
    var out = [], acc = 0; for (i = 0; i < n; i++) { out.push(Math.floor(total * w[i] / sum)); acc += out[i]; }
    var rem = total - acc; i = 0; while (rem > 0) { out[i % n]++; rem--; i++; }
    return out;
  }
  /* n positive values (mostly steady, the odd wide-spread day) whose arithmetic mean is exactly `mean`. */
  function skewed(r, n, mean) {
    var w = [], sum = 0, i, x;
    for (i = 0; i < n; i++) { x = 0.9 + r() * 0.2; if (r() < 0.1) x *= 1.5 + r(); w.push(x); sum += x; }
    return w.map(function (v) { return v / sum * n * mean; });
  }
  /* One consistent daily model per company. Segment totals are pinned to the same KPI figures the Overview uses
     (24h, 7d, 30d, since contract start), so volumes, shares and chart bars always agree.
     Every day also carries a spread observation (s, bps). The daily spreads are illustrative sample data: their arithmetic mean over the last 24 hours,
     7 days and 30 days equals the KPI spread, so the existing average stays a valid mean of the same data while the median is calculated from the days. */
  function dailyModel(co) {
    var K = D.KPI[co.id]; if (!K) return null;
    var sub = window.App.subs()[co.id], key = co.id + '|' + ((sub && sub.startIso) || '');
    if (dayCache[key]) return dayCache[key];
    var N = DAYS, r = rng(seedOf(co.id) + 4242), price = series(co.id, N, 5), tot = new Array(N), del = new Array(N), i;
    var daysSince = sub && sub.startIso ? Math.round((Date.parse(D.TODAY) - Date.parse(sub.startIso)) / 86400000) : N;
    var s0 = Math.max(0, N - 1 - daysSince);
    var d24 = Math.round(K['24h'].vol * K['24h'].share / 100), d7 = Math.round(K['7d'].vol * K['7d'].share / 100), d30 = Math.round(K['30d'].vol * K['30d'].share / 100), dS = Math.round(K.since.vol * K.since.share / 100);
    var segs = [[N - 1, N - 1, K['24h'].vol, d24], [N - 7, N - 2, K['7d'].vol - K['24h'].vol, d7 - d24], [N - 30, N - 8, K['30d'].vol - K['7d'].vol, d30 - d7]];
    if (s0 < N - 30) segs.push([s0, N - 31, K.since.vol - K['30d'].vol, dS - d30]);
    segs.forEach(function (g) { var n = g[1] - g[0] + 1, t = splitInt(r, n, g[2], 0.6, 1.4), dl = splitInt(r, n, g[3], 0.8, 1.2, t); for (var k = 0; k < n; k++) { tot[g[0] + k] = t[k]; del[g[0] + k] = dl[k]; } });
    var avg = co.vol30 / 30; for (i = 0; i < (s0 < N - 30 ? s0 : N - 30); i++) { tot[i] = Math.round(avg * (0.5 + r() * 1.0)); del[i] = 0; }
    /* daily spread observations: nested windows pinned so the mean of the last 1, 7 and 30 days equals the KPI figures */
    var rs = rng(seedOf(co.id) + 8181), sp = new Array(N), k1 = K['24h'].spr, k7 = K['7d'].spr, k30 = K['30d'].spr;
    function fill(a, b, mean) { var v = skewed(rs, b - a + 1, mean > 0 ? mean : k30); for (var k = 0; k < v.length; k++) sp[a + k] = v[k]; }
    sp[N - 1] = k1; fill(N - 7, N - 2, (7 * k7 - k1) / 6); fill(N - 30, N - 8, (30 * k30 - 7 * k7) / 23); fill(0, N - 31, k30);
    var days = []; for (i = 0; i < N; i++) days.push({ iso: addIso(D.TODAY, i - (N - 1)), p: price[i].p, tot: tot[i], del: del[i], oth: tot[i] - del[i], s: sp[i] });
    return (dayCache[key] = { days: days, d24: d24, d30: d30, dS: dS, K: K, sub: sub });
  }
  function nDays(per) { return typeof per === 'number' ? per : PERIOD_DAYS[per]; }
  /* The `per` daily observations that end `back` days before the latest day. */
  function windowOf(m, per, back) { var n = nDays(per), end = m.days.length - (back || 0); return m.days.slice(Math.max(0, end - n), end); }
  function medianOf(id, field, per, back) { var co = D.COMPANIES[id], m = co && dailyModel(co); return m ? median(windowOf(m, per, back).map(function (x) { return x[field]; })) : null; }
  function medianSpread(id, per, back) { return medianOf(id, 's', per, back); }
  function medianVolume(id, per, back) { return medianOf(id, 'tot', per, back); }
  /* Time in market: ONE source for Overview and Market activity (KPI[id][period].tim), so both pages always show the same figure for a period. */
  function timeInMarket(id, per) {
    var K = D.KPI[id], k = K && K[per], co = D.COMPANIES[id]; if (!k) return null;
    var tgt = co && co.timTarget != null ? co.timTarget : null;
    return { value: k.tim, delta: k.timD, target: tgt, met: tgt == null ? null : k.tim >= tgt };
  }
  /* Peer figures with the daily-volume reference swapped in for the first measure (see PEER_GROUPS[].daily in data.js). */
  function peerView(g) {
    var d = g.daily, v = { id: g.id, name: g.name, n: g.n, median: g.median.slice(), lo: g.lo.slice(), hi: g.hi.slice(), range: g.range.slice() };
    if (d) { v.median[0] = d.median; v.lo[0] = d.lo; v.hi[0] = d.hi; v.range[0] = d.range; }
    return v;
  }
  /* Data health summary for Admin overview, from the same D.FEEDS the Data health page lists. */
  function feedHealth() {
    var f = D.FEEDS || [], bad = f.filter(function (x) { return x[5][0] !== 'ok'; }).length;
    return { total: f.length, attention: bad, ok: f.length - bad, state: !f.length ? 'none' : bad ? 'attention' : 'healthy' };
  }
  /* Market depth: shares available to buy and sell close to the current price. Illustrative sample (no live order book). */
  function marketDepth(co) {
    var M = D.MARKET[co.id], d = M && M.depth, b, s, r, base;
    if (d) { b = d.buy; s = d.sell; }
    else { r = rng(seedOf(co.id) + 777); base = (co.vol30 || 0) / 30; b = Math.round(base * (5 + r() * 2) / 100) * 100; s = Math.round(base * (5 + r() * 2) / 100) * 100; }
    return { buy: b, sell: s, total: b + s };
  }

  /* Peer position of a company against an anonymised peer group (30-day figures; volume and spread are medians of the daily observations). */
  var MEASURES = [['Median daily volume', 'shares', 'vol'], ['Median spread', 'bps', 'spr'], ['Time at minimum spread', '%', 'tim'], ['Market turnover', '%', 'turn']];
  function fmtM(i, v) { return i === 0 ? num(Math.round(v)) : i === 1 ? Number(v).toFixed(1) : i === 2 ? Number(v).toFixed(1) + '%' : Number(v).toFixed(2) + '%'; }
  function position(id, g) {
    var k = D.KPI[id]['30d'], pv = peerView(g);
    return MEASURES.map(function (m, i) {
      var v = i === 0 ? medianVolume(id, 30) : i === 1 ? medianSpread(id, 30) : null;
      if (v === null) v = k[m[2]];
      var med = pv.median[i], d = (v - med) / med, st;
      if (Math.abs(d) < 0.1) st = ['inf', 'Near median'];
      else { var up = d > 0; st = [(i === 1 ? !up : up) ? 'ok' : 'warn', up ? 'Above median' : 'Below median']; }
      return { label: m[0], unit: m[1], value: fmtM(i, v), median: fmtM(i, med), range: pv.range[i], state: st };
    });
  }
  function spark(vals) {
    var w = 70, h = 24, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = (mx - mn) || 1;
    return '<svg viewBox="0 0 70 24" class="h-6 w-16" aria-hidden="true"><path d="' + vals.map(function (v, i) { return (i ? 'L' : 'M') + (i * w / (vals.length - 1)).toFixed(1) + ',' + (h - 2 - (v - mn) / rg * (h - 4)).toFixed(1); }).join('') + '" fill="none" stroke-width="1.6" class="c-spark"/></svg>';
  }

  function copy(text) {
    var done = function () { toast('Link copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { window.prompt('Copy this link', text); });
    else window.prompt('Copy this link', text);
  }

  var toastTimer;
  function toast(msg, kind) {
    var t = document.getElementById('toast'); if (!t) return;
    t.innerHTML = '<span class="bd ' + (kind === 'err' ? 'bad' : 'ok') + '">' + (kind === 'err' ? 'Check' : 'Done') + '</span>' + esc(msg);
    t.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, kind === 'err' ? 6000 : 3600);
  }
  function openModal(id) { var m = document.getElementById(id); if (m) { m.classList.add('open'); var f = m.querySelector('input,select,textarea'); if (f) setTimeout(function () { f.focus(); }, 30); } }
  function closeModals() { document.querySelectorAll('.modal.open').forEach(function (m) { m.classList.remove('open'); }); }
  document.addEventListener('click', function (e) {
    var o = e.target.closest && e.target.closest('[data-open]');
    if (o) { e.preventDefault(); openModal(o.getAttribute('data-open')); return; }
    var c = e.target.closest && e.target.closest('[data-close]');
    if (c) { e.preventDefault(); closeModals(); return; }
    if (e.target.classList && e.target.classList.contains('modal')) closeModals();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModals(); });

  /* ---------- schema normalisation (additive; never resets or overwrites saved prototype data) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function lc(v) { return String(v == null ? '' : v).trim().toLowerCase(); }
  function uniq(a) { return (a || []).filter(function (x, i, arr) { return arr.indexOf(x) === i; }); }
  function isoLocal(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function isoOf(label) { var t = Date.parse(label); return isNaN(t) ? null : isoLocal(new Date(t)); }
  function todayIso() { return isoLocal(new Date()); }
  function rand(n) { return Math.random().toString(36).slice(2, 2 + (n || 6)); }

  function normPerson(p) {
    p.companies = Array.isArray(p.companies) ? p.companies : [];
    if (p.type === 'admin' || p.type === 'guest') p.manages = [];
    else {
      if (!Array.isArray(p.manages)) {
        p.manages = (p.type === 'client' && p.owner) ? p.companies.slice() : [];
        if (p.id === 'p9' && lc(p.email) === 'priya.shah@acme.co' && p.companies.indexOf('c2') >= 0) p.manages = ['c2'];
      }
      p.manages = p.manages.filter(function (c) { return p.companies.indexOf(c) >= 0; });
    }
    return p;
  }
  function normLink(l) {
    l.companies = Array.isArray(l.companies) ? l.companies : [];
    if (!l.expiresIso) l.expiresIso = isoOf(l.expires);
    if (!l.createdIso) l.createdIso = isoOf(l.created);
    if (l.status === 'used') { if (l.email && !l.usedBy) l.usedBy = l.email; if (l.name && !l.usedByName) l.usedByName = l.name; }
    delete l.name; delete l.email; /* links are company-based: no reserved person */
    return l;
  }

  /* Companies created by an admin and approved profile edits are layered over the sample companies. */
  (function mergeCompanies() {
    (store.get('companies-extra', []) || []).forEach(function (c) { if (c && c.id && !D.COMPANIES[c.id]) { D.COMPANIES[c.id] = c; D.ORDER.push(c.id); } });
    var ov = store.get('profile-approved', {}) || {};
    Object.keys(ov).forEach(function (id) { if (D.COMPANIES[id]) Object.keys(ov[id]).forEach(function (k) { D.COMPANIES[id][k] = ov[id][k]; }); });
    var sb = store.get('subs', null) || {};
    Object.keys(sb).forEach(function (id) { var t = sb[id] && sb[id].targets; if (t && D.COMPANIES[id]) { D.COMPANIES[id].timTarget = t.tim; D.COMPANIES[id].sprTarget = t.spr; } });
  })();

  /* One-time migration of data saved by earlier versions. Only touches keys that already exist. */
  (function migrate() {
    var SCHEMA = 3;
    if (store.get('schema', 0) >= SCHEMA) return;
    var raw = function (k) { try { var v = localStorage.getItem('dbt-' + k); return v === null ? undefined : JSON.parse(v); } catch (e) { return undefined; } };
    try {
      var pl = raw('people'); if (pl) store.set('people', pl.map(normPerson));
      var ll = raw('links'); if (ll) store.set('links', ll.map(normLink));
      /* Old single "profile-<id>" pending edit becomes a proper review record. */
      var reviews = raw('profile-reviews') || [], changed = false;
      D.ORDER.forEach(function (id) {
        var old = raw('profile-' + id);
        if (old && old.vals) {
          var ch = {}, co = D.COMPANIES[id];
          Object.keys(old.vals).forEach(function (k) { if (String(old.vals[k]) !== String(co[k] == null ? '' : co[k])) ch[k] = { from: co[k] == null ? '' : co[k], to: old.vals[k] }; });
          if (Object.keys(ch).length) reviews.push({ id: 'PR' + (100 + reviews.length + 1), company: id, status: 'pending', submittedLabel: old.at || today(), submittedAt: new Date().toISOString(), by: { name: 'Client user', email: '' }, changes: ch });
          changed = true;
        }
        if (old !== undefined) { try { localStorage.removeItem('dbt-profile-' + id); } catch (e) {} }
      });
      if (changed) store.set('profile-reviews', reviews);
    } catch (e) { return; }
    store.set('schema', SCHEMA);
  })();

  /* ---------- identity and permissions (single source of truth: the people list) ---------- */
  function people() { return store.get('people', D.PEOPLE).map(normPerson); }
  function savePeople(p) { store.set('people', p); }
  function links() { return store.get('links', D.LINKS).map(normLink); }
  function personByEmail(email, list) { var e = lc(email); return (list || people()).filter(function (p) { return lc(p.email) === e; })[0]; }
  function roleOf(p) { return p.type === 'admin' ? 'admin' : p.type === 'guest' ? 'guest' : (p.companies.length > 1 ? 'multi' : 'client'); }

  /* Who is signed in right now. Company access and manager rights are always read from the people list, never from the cached session. */
  function resolve(s) {
    var p = personByEmail(s.email), r = { role: s.role, name: s.name, email: s.email, companies: (s.companies || []).slice(), manages: [], owner: s.owner !== false, person: p || null };
    if (p) {
      r.name = p.name; r.role = roleOf(p); r.owner = !!p.owner;
      r.companies = p.type === 'admin' ? [] : p.companies.slice(); r.manages = p.type === 'admin' ? [] : p.manages.slice();
    } else if (s.role === 'guest') r.manages = [];
    r.companies = r.companies.filter(function (id) { return !!D.COMPANIES[id]; });
    if (r.role === 'admin') { r.allowed = D.ORDER.slice(); r.manages = D.ORDER.slice(); }
    else { r.allowed = r.companies.slice(); r.manages = r.manages.filter(function (id) { return r.allowed.indexOf(id) >= 0; }); if (r.role === 'guest') r.manages = []; }
    if (!ROLES[r.role]) r.role = 'client';
    return r;
  }
  function me() { return resolve(session()); }
  var can = {
    me: me,
    admin: function () { return me().role === 'admin'; },
    view: function (id) { return !!D.COMPANIES[id] && me().allowed.indexOf(id) >= 0; },
    manage: function (id) { var m = me(); return !!D.COMPANIES[id] && m.role !== 'guest' && m.manages.indexOf(id) >= 0; },
    editProfile: function (id) { var m = me(); return !!D.COMPANIES[id] && m.role !== 'admin' && m.role !== 'guest' && m.manages.indexOf(id) >= 0; },
    page: function (roles) { return !roles || roles.indexOf(me().role) >= 0; }
  };
  function fail(msg) { return { ok: false, error: msg }; }
  function good(extra) { var r = { ok: true }; for (var k in extra) r[k] = extra[k]; return r; }
  function newId(prefix, list) { var n = 0; list.forEach(function (x) { var m = String(x.id).match(/(\d+)$/); if (m) n = Math.max(n, +m[1]); }); return prefix + (n + 1); }

  function setSessionFor(p) {
    var role = roleOf(p);
    setSession({ role: role, name: p.name, email: p.email, companies: p.companies.slice(), owner: !!p.owner, tenant: p.tenant });
    return ROLES[role].home;
  }
  /* Prototype sign-in by email (no password is checked or stored). Only active accounts can sign in. */
  function loginEmail(email) {
    var p = personByEmail(email);
    if (!p) return fail('No account uses that email address. Ask your administrator, or request access.');
    if (p.status !== 'active') return fail('That account has not been set up yet. Open the invitation link you were given.');
    return good({ home: setSessionFor(p) });
  }
  function switchCompany(id) {
    if (!can.view(id)) return false;
    store.set('company', id); return true;
  }

  /* ---------- company-based sign-up links ---------- */
  function linkState(l) {
    if (l.status === 'used') return 'used';
    if (l.status === 'expired') return 'expired';
    if (l.expiresIso && l.expiresIso < todayIso()) return 'expired';
    return 'unused';
  }
  function matchCompany(text) {
    var t = lc(text).replace(/\s+/g, ' ');
    if (!t) return null;
    var hit = D.ORDER.filter(function (id) { var c = D.COMPANIES[id]; return [c.name, c.legal, c.code].some(function (v) { return lc(v).replace(/\s+/g, ' ') === t; }); })[0];
    return hit || null;
  }
  function createLink(companies, days) {
    if (!can.admin()) return fail('Only administrators can create sign-up links.');
    var cos = uniq(companies || []).filter(function (id) { return !!D.COMPANIES[id]; });
    if (!cos.length) return fail('Choose at least one company.');
    days = +days; if (!(days >= 1 && days <= 90)) return fail('Choose how long the link stays valid.');
    var ls = links(), tk; do { tk = 'lnk-' + rand(6); } while (ls.some(function (l) { return l.token === tk; }));
    var d = new Date(); d.setDate(d.getDate() + days);
    var l = { id: newId('L', ls), token: tk, companies: cos, created: today(), createdIso: todayIso(), expires: addDays(days), expiresIso: isoLocal(d), status: 'unused', createdBy: me().email };
    ls.unshift(l); store.set('links', ls); return good({ link: l });
  }
  function revokeLink(id) {
    if (!can.admin()) return fail('Only administrators can revoke links.');
    var ls = links(), l = ls.filter(function (x) { return x.id === id; })[0];
    if (!l) return fail('Link not found.');
    if (linkState(l) !== 'unused') return fail('Only unused links can be revoked.');
    l.status = 'expired'; l.revokedOn = today(); store.set('links', ls); return good({});
  }
  var DUP_MSG = 'An account with this email address already exists. Please log in to continue. If you need access to another company, contact your administrator.';
  function validatePassword(pw, pw2) {
    if (!pw || pw.length < 12) return 'Use at least 12 characters for the password.';
    if (pw !== pw2) return 'The two passwords do not match.';
    return '';
  }
  function registerFromLink(tokenValue, d) {
    var ls = links(), l = ls.filter(function (x) { return x.token === tokenValue; })[0];
    if (!tokenValue || !l) return { ok: false, code: 'invalid', error: 'This sign-up link is not valid.' };
    var st = linkState(l);
    if (st === 'used') return { ok: false, code: 'used', error: 'This link was already used.' };
    if (st === 'expired') return { ok: false, code: 'expired', error: 'This link has expired.' };
    var name = String(d.name || '').trim().replace(/\s+/g, ' '), email = String(d.email || '').trim();
    if (name.length < 2) return { ok: false, code: 'field', field: 'name', error: 'Enter your name.' };
    if (!EMAIL_RE.test(email)) return { ok: false, code: 'field', field: 'email', error: 'Enter a valid email address.' };
    var pe = validatePassword(d.password, d.confirm);
    if (pe) return { ok: false, code: 'field', field: 'password', error: pe };
    var pl = people();
    if (personByEmail(email, pl)) return { ok: false, code: 'duplicate', error: DUP_MSG };
    var cos = l.companies.filter(function (id) { return !!D.COMPANIES[id]; });
    if (!cos.length) return { ok: false, code: 'invalid', error: 'The companies for this link no longer exist. Ask your administrator for a new link.' };
    var p = { id: 'p' + Date.now().toString(36) + rand(3), name: name, email: email, type: 'client', owner: true, companies: cos.slice(), manages: cos.slice(), tenant: email, status: 'active', via: 'Sign-up link', linkId: l.id };
    pl.push(p); savePeople(pl);
    l.status = 'used'; l.usedOn = today(); l.usedBy = email; l.usedByName = name; store.set('links', ls);
    return good({ person: p, home: setSessionFor(p) });
  }
  /* Team and admin invitations (a person record already exists, status "pending"). */
  function inviteByToken(t) { return people().filter(function (p) { return p.token === t && p.status === 'pending' && (p.type === 'colleague' || p.type === 'admin' || p.type === 'guest'); })[0]; }
  function acceptInvite(t, d) {
    var pl = people(), p = pl.filter(function (x) { return x.token === t && x.status === 'pending'; })[0];
    if (!p) return { ok: false, code: 'invalid', error: 'This invitation is not valid or was already used.' };
    var name = String(d.name || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) return { ok: false, code: 'field', error: 'Enter your name.' };
    var pe = validatePassword(d.password, d.confirm);
    if (pe) return { ok: false, code: 'field', error: pe };
    p.name = name; p.status = 'active'; delete p.token; savePeople(pl);
    return good({ person: p, home: setSessionFor(p) });
  }

  /* ---------- Team (company-based) ---------- */
  function teamOf(companyId) {
    return people().filter(function (p) {
      return p.type !== 'admin' && p.companies.indexOf(companyId) >= 0 && (p.status === 'active' || (p.status === 'pending' && p.via === 'Team invite'));
    }).sort(function (a, b) { return (b.manages.indexOf(companyId) >= 0) - (a.manages.indexOf(companyId) >= 0) || a.name.localeCompare(b.name); });
  }
  function managersOf(companyId) { return people().filter(function (p) { return p.type !== 'admin' && p.status === 'active' && p.manages.indexOf(companyId) >= 0; }); }
  function scopeOf(m) { return m.role === 'admin' ? D.ORDER.slice() : m.manages.slice(); }
  function inviteMember(d) {
    var m = me();
    if (m.role === 'guest') return fail('Guests have read-only access.');
    var email = String(d.email || '').trim();
    if (!EMAIL_RE.test(email)) return fail('Enter a valid email address.');
    var cos = uniq(d.companies || []);
    if (!cos.length) return fail('Choose at least one company.');
    for (var i = 0; i < cos.length; i++) if (!can.manage(cos[i])) return fail('You can only invite people to companies whose Team you manage.');
    var pl = people();
    if (personByEmail(email, pl)) return fail('That email already has an account or an invitation. An administrator can add company access from Users → Edit access.');
    var type = d.type === 'guest' ? 'guest' : 'colleague', name = String(d.name || '').trim() || email.split('@')[0];
    var p = { id: 'p' + Date.now().toString(36) + rand(3), name: name, email: email, type: type, companies: cos, manages: [], tenant: (m.person && m.person.tenant) || m.email, status: 'pending', via: 'Team invite', invitedBy: m.name, invitedByEmail: m.email, token: type + '-' + rand(8) };
    pl.push(p); savePeople(pl); return good({ person: p });
  }
  function memberGuard(p, m) {
    if (!p || p.type === 'admin') return 'That person cannot be changed here.';
    if (lc(p.email) === lc(m.email)) return 'You cannot change your own access.';
    var scope = scopeOf(m);
    if (!p.companies.some(function (c) { return scope.indexOf(c) >= 0; })) return 'That person is not on a company you manage.';
    if (m.role !== 'admin' && p.manages.some(function (c) { return scope.indexOf(c) >= 0; })) return 'Only an administrator can change a company manager’s access.';
    return '';
  }
  function updateMemberAccess(personId, selected) {
    var m = me(), pl = people(), p = pl.filter(function (x) { return x.id === personId; })[0], g = memberGuard(p, m);
    if (g) return fail(g);
    selected = uniq(selected || []);
    for (var i = 0; i < selected.length; i++) if (!can.manage(selected[i])) return fail('You can only change access for companies you manage.');
    var scope = scopeOf(m), keep = p.companies.filter(function (c) { return scope.indexOf(c) < 0; }), next = keep.concat(selected);
    if (!next.length) return fail('Keep at least one company, or use Remove to take away all access.');
    p.companies = next; p.manages = p.manages.filter(function (c) { return next.indexOf(c) >= 0; });
    savePeople(pl); return good({});
  }
  function removeMember(personId, companyId) {
    var m = me(), pl = people(), p = pl.filter(function (x) { return x.id === personId; })[0], g = memberGuard(p, m);
    if (g) return fail(g);
    if (companyId && !can.manage(companyId)) return fail('You can only remove people from companies you manage.');
    var scope = companyId ? [companyId] : scopeOf(m);
    p.companies = p.companies.filter(function (c) { return scope.indexOf(c) < 0; });
    p.manages = p.manages.filter(function (c) { return p.companies.indexOf(c) >= 0; });
    if (!p.companies.length) pl = pl.filter(function (x) { return x.id !== personId; });
    savePeople(pl); return good({ deleted: !p.companies.length });
  }
  /* Administrators only: set company access and per-company manager rights for any non-admin. */
  function setAccessAdmin(personId, companies, manages) {
    if (!can.admin()) return fail('Only administrators can change company access here.');
    var pl = people(), p = pl.filter(function (x) { return x.id === personId; })[0];
    if (!p || p.type === 'admin') return fail('That person cannot be changed here.');
    var cos = uniq(companies || []).filter(function (id) { return !!D.COMPANIES[id]; });
    if (!cos.length) return fail('Choose at least one company.');
    p.companies = cos; p.manages = p.type === 'guest' ? [] : uniq(manages || []).filter(function (c) { return cos.indexOf(c) >= 0; });
    savePeople(pl); return good({});
  }
  function removePerson(personId) {
    if (!can.admin()) return fail('Only administrators can remove users.');
    var pl = people(), p = pl.filter(function (x) { return x.id === personId; })[0];
    if (!p) return fail('User not found.');
    if (lc(p.email) === lc(me().email)) return fail('You cannot remove your own account.');
    if (p.type === 'admin' && p.status !== 'pending') return fail('Active administrators cannot be removed here.');
    savePeople(pl.filter(function (x) { return x.id !== personId; })); return good({});
  }
  function addAdmin(d) {
    if (!can.admin()) return fail('Only administrators can add administrators.');
    var first = String(d.first || '').trim().replace(/\s+/g, ' '), last = String(d.last || '').trim().replace(/\s+/g, ' '), email = String(d.email || '').trim();
    if (!first) return { ok: false, field: 'first', error: 'Enter a first name.' };
    if (!last) return { ok: false, field: 'last', error: 'Enter a last name.' };
    if (!EMAIL_RE.test(email)) return { ok: false, field: 'email', error: 'Enter a valid email address.' };
    var pl = people();
    if (personByEmail(email, pl)) return { ok: false, field: 'email', error: 'A user with this email address already exists. Existing clients are not converted to administrators.' };
    var m = me(), p = { id: 'p' + Date.now().toString(36) + rand(3), name: first + ' ' + last, first: first, last: last, email: email, type: 'admin', companies: [], manages: [], status: 'pending', via: 'Added by ' + m.name, invitedBy: m.name, token: 'admin-' + rand(8) };
    pl.push(p); savePeople(pl); return good({ person: p });
  }

  /* ---------- companies ---------- */
  function normName(v) { return lc(v).replace(/[^a-z0-9]+/g, ' ').trim(); }
  var CURRENCIES = { EUR: '€', SGD: 'S$' };
  function createCompany(d) {
    if (!can.admin()) return fail('Only administrators can add companies.');
    var e = {}, name = String(d.name || '').trim().replace(/\s+/g, ' '), legal = String(d.legal || '').trim().replace(/\s+/g, ' '), exch = String(d.exch || '').trim(), code = String(d.code || '').trim().toUpperCase();
    if (name.length < 2 || name.length > 60) e.name = 'Enter a display name (2 to 60 characters).';
    if (legal.length < 2 || legal.length > 90) e.legal = 'Enter the legal name (2 to 90 characters).';
    if (!exch) e.exch = 'Choose or enter the stock exchange.';
    if (!/^[A-Z0-9][A-Z0-9.\-]{0,9}$/.test(code)) e.code = 'Use 1 to 10 letters, numbers, dots or dashes.';
    var email = String(d.email || '').trim();
    if (email && !EMAIL_RE.test(email)) e.email = 'Enter a valid email address.';
    var phone = String(d.phone || '').trim();
    if (phone && !/^[+()\d\s.\-]{5,25}$/.test(phone)) e.phone = 'Use digits, spaces, + ( ) - only.';
    function opt(key, label, intOnly) {
      var v = String(d[key] == null ? '' : d[key]).trim();
      if (v === '') return null;
      var n = Number(v.replace(/,/g, ''));
      if (!isFinite(n) || n < 0 || (key === 'price' && n === 0) || (intOnly && Math.floor(n) !== n)) { e[key] = label; return null; }
      return n;
    }
    var price = opt('price', 'Enter a price above zero, for example 1.250.'), vol = opt('vol30', 'Enter a whole number of shares.', true), spr = opt('spread30', 'Enter the spread in basis points, for example 14.2.');
    var pct = function (k) { var v = String(d[k] || '').trim(); if (v && !/^\d{1,3}(\.\d+)?%?$/.test(v)) e[k] = 'Enter a percentage such as 12%.'; return v; };
    var insiders = pct('insiders'), institutions = pct('institutions');
    var cnt = function (k) { var v = String(d[k] || '').trim(); if (v && !/^[\d][\d,. ]*$/.test(v)) e[k] = 'Use digits and separators only.'; return v; };
    var shares = cnt('shares'), flt = cnt('float');
    if (!e.name || !e.legal || !e.exch || !e.code) {
      var nn = normName(name), nl = normName(legal);
      D.ORDER.forEach(function (id) {
        var c = D.COMPANIES[id];
        if (!e.name && (normName(c.name) === nn || normName(c.legal) === nn)) e.name = 'A company called “' + c.name + '” already exists.';
        if (!e.legal && (normName(c.legal) === nl || normName(c.name) === nl)) e.legal = '“' + c.legal + '” is already on the Companies page.';
        if (!e.code && lc(c.exch) === lc(exch) && lc(c.code) === lc(code)) e.code = 'Code ' + c.code + ' on ' + c.exch + ' already belongs to ' + c.name + '.';
      });
    }
    var ccy = CURRENCIES[d.cur] ? d.cur : 'EUR';
    if (Object.keys(e).length) return { ok: false, errors: e, error: 'Please fix the highlighted fields.' };
    var base = code.toLowerCase().replace(/[^a-z0-9]/g, '') || 'co', id = base, n = 1;
    while (D.COMPANIES[id]) { n++; id = base + n; }
    var feeds = { none: ['dr', 'Not connected'], ok: ['ok', 'Up to date'], warn: ['warn', 'Delayed'] };
    var c = { id: id, name: name, legal: legal, exch: exch, code: code, custom: true, cur: ccy, sym: CURRENCIES[ccy], createdAt: today(), createdBy: me().email,
      price: price, vol30: vol, spread30: spr, trades30: null, value30: null, feed: feeds[d.feed] || feeds.none, last: null, timTarget: null, sprTarget: null, fee: null,
      shares: shares, float: flt, insiders: insiders, institutions: institutions, email: email, phone: phone, address: String(d.address || '').trim() };
    var extra = store.get('companies-extra', []) || [];
    extra.push(c); store.set('companies-extra', extra);
    D.COMPANIES[id] = c; D.ORDER.push(id);
    return good({ company: c });
  }

  /* ---------- company profile review ---------- */
  var PROFILE_FIELDS = [['legal', 'Legal name', 'text'], ['exch', 'Listed exchange', 'text'], ['shares', 'Shares outstanding', 'text'], ['float', 'Float', 'text'], ['insiders', 'Held by insiders', 'text'], ['institutions', 'Held by institutions', 'text'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['address', 'Address', 'text']];
  function profileReviews() { return store.get('profile-reviews', []) || []; }
  function pendingReview(companyId) { return profileReviews().filter(function (r) { return r.company === companyId && r.status === 'pending'; })[0]; }
  function submitProfile(companyId, vals) {
    if (!can.editProfile(companyId)) return fail('Only a company manager of this company can submit profile changes.');
    var co = D.COMPANIES[companyId], e = {}, clean = {};
    PROFILE_FIELDS.forEach(function (f) { clean[f[0]] = String((vals || {})[f[0]] == null ? '' : vals[f[0]]).trim().replace(/\s+/g, ' ').slice(0, f[0] === 'address' ? 200 : 120); });
    if (!clean.legal) e.legal = 'Legal name is required.';
    if (!clean.exch) e.exch = 'Listed exchange is required.';
    if (clean.email && !EMAIL_RE.test(clean.email)) e.email = 'Enter a valid email address.';
    if (clean.phone && !/^[+()\d\s.\-]{5,25}$/.test(clean.phone)) e.phone = 'Use digits, spaces, + ( ) - only.';
    if (clean.insiders && !/^\d{1,3}(\.\d+)?%?$/.test(clean.insiders)) e.insiders = 'Enter a percentage such as 12%.';
    if (clean.institutions && !/^\d{1,3}(\.\d+)?%?$/.test(clean.institutions)) e.institutions = 'Enter a percentage such as 48%.';
    if (clean.shares && !/^[\d][\d,. ]*$/.test(clean.shares)) e.shares = 'Use digits and separators only.';
    if (clean.float && !/^[\d][\d,. ]*$/.test(clean.float)) e.float = 'Use digits and separators only.';
    if (Object.keys(e).length) return { ok: false, errors: e, error: 'Please fix the highlighted fields.' };
    var ch = {};
    PROFILE_FIELDS.forEach(function (f) { var cur = co[f[0]] == null ? '' : String(co[f[0]]); if (clean[f[0]] !== cur) ch[f[0]] = { from: cur, to: clean[f[0]] }; });
    if (!Object.keys(ch).length) return fail('Nothing has changed compared with the approved profile.');
    var all = profileReviews(), m = me(), rec = pendingReview(companyId);
    if (rec) { all = all.map(function (r) { return r.id === rec.id ? rec : r; }); rec.changes = ch; rec.submittedLabel = today(); rec.submittedAt = new Date().toISOString(); rec.by = { name: m.name, email: m.email }; }
    else { rec = { id: newId('PR', all.length ? all : [{ id: 'PR100' }]), company: companyId, status: 'pending', submittedLabel: today(), submittedAt: new Date().toISOString(), by: { name: m.name, email: m.email }, changes: ch }; all.unshift(rec); }
    store.set('profile-reviews', all); return good({ review: rec });
  }
  function withdrawProfile(companyId) {
    if (!can.editProfile(companyId)) return fail('Only a company manager of this company can withdraw profile changes.');
    var all = profileReviews(), rec = all.filter(function (r) { return r.company === companyId && r.status === 'pending'; })[0];
    if (!rec) return fail('There is nothing pending.');
    rec.status = 'withdrawn'; rec.reviewedLabel = today(); store.set('profile-reviews', all); return good({});
  }
  function reviewProfile(id, decision, note) {
    var m = me();
    if (m.role !== 'admin') return fail('Only administrators can review profile changes.');
    var all = profileReviews(), r = all.filter(function (x) { return x.id === id; })[0];
    if (!r) return fail('Request not found.');
    if (r.status !== 'pending') return fail('This request has already been ' + r.status + '.');
    if (r.by && r.by.email && lc(r.by.email) === lc(m.email)) return fail('You cannot review your own request.');
    if (decision !== 'approve' && decision !== 'reject') return fail('Unknown decision.');
    if (decision === 'approve') {
      var ov = store.get('profile-approved', {}) || {}; ov[r.company] = ov[r.company] || {};
      Object.keys(r.changes).forEach(function (k) { ov[r.company][k] = r.changes[k].to; if (D.COMPANIES[r.company]) D.COMPANIES[r.company][k] = r.changes[k].to; });
      store.set('profile-approved', ov);
    }
    r.status = decision === 'approve' ? 'approved' : 'rejected'; r.reviewedBy = { name: m.name, email: m.email }; r.reviewedLabel = today(); r.reviewedAt = new Date().toISOString(); r.note = String(note || '').trim().slice(0, 300);
    store.set('profile-reviews', all); return good({ review: r });
  }


  /* ---------- admin: correct a company's details (applied straight away, no review) ---------- */
  function updateCompanyAdmin(id, vals) {
    if (!can.admin()) return fail('Only administrators can correct company details.');
    var co = D.COMPANIES[id]; if (!co) return fail('Company not found.');
    var e = {}, clean = {}, keys = [['name', 120], ['code', 20]].concat(PROFILE_FIELDS.map(function (f) { return [f[0], f[0] === 'address' ? 200 : 120]; }));
    keys.forEach(function (k) { clean[k[0]] = String((vals || {})[k[0]] == null ? '' : vals[k[0]]).trim().replace(/\s+/g, ' ').slice(0, k[1]); });
    clean.code = clean.code.toUpperCase();
    if (clean.name.length < 2 || clean.name.length > 60) e.name = 'Enter a display name (2 to 60 characters).';
    if (!/^[A-Z0-9][A-Z0-9.\-]{0,9}$/.test(clean.code)) e.code = 'Use 1 to 10 letters, numbers, dots or dashes.';
    if (!clean.legal) e.legal = 'Legal name is required.';
    if (!clean.exch) e.exch = 'Listed exchange is required.';
    if (clean.email && !EMAIL_RE.test(clean.email)) e.email = 'Enter a valid email address.';
    if (clean.phone && !/^[+()\d\s.\-]{5,25}$/.test(clean.phone)) e.phone = 'Use digits, spaces, + ( ) - only.';
    if (clean.insiders && !/^\d{1,3}(\.\d+)?%?$/.test(clean.insiders)) e.insiders = 'Enter a percentage such as 12%.';
    if (clean.institutions && !/^\d{1,3}(\.\d+)?%?$/.test(clean.institutions)) e.institutions = 'Enter a percentage such as 48%.';
    if (clean.shares && !/^[\d][\d,. ]*$/.test(clean.shares)) e.shares = 'Use digits and separators only.';
    if (clean.float && !/^[\d][\d,. ]*$/.test(clean.float)) e.float = 'Use digits and separators only.';
    var ccy = CURRENCIES[(vals || {}).cur] ? vals.cur : (co.cur || 'EUR'), pv = String((vals || {}).price == null ? '' : vals.price).trim().replace(/,/g, ''), pn = pv === '' ? null : Number(pv);
    if (pn !== null && (!isFinite(pn) || pn <= 0)) e.price = 'Enter a price above zero, for example 0.245.';
    D.ORDER.forEach(function (oid) {
      if (oid === id) return; var c = D.COMPANIES[oid];
      if (!e.name && (normName(c.name) === normName(clean.name) || normName(c.legal) === normName(clean.name))) e.name = 'A company called “' + c.name + '” already exists.';
      if (!e.code && lc(c.exch) === lc(clean.exch) && lc(c.code) === lc(clean.code)) e.code = 'Code ' + c.code + ' on ' + c.exch + ' already belongs to ' + c.name + '.';
    });
    if (Object.keys(e).length) return { ok: false, errors: e, error: 'Please fix the highlighted fields.' };
    var ch = [], ov = store.get('profile-approved', {}) || {}; ov[id] = ov[id] || {};
    keys.forEach(function (k) { var cur0 = co[k[0]] == null ? '' : String(co[k[0]]); if (clean[k[0]] !== cur0) { ch.push(k[0]); ov[id][k[0]] = clean[k[0]]; co[k[0]] = clean[k[0]]; } });
    if (ccy !== (co.cur || 'EUR')) { ch.push('cur'); ov[id].cur = ccy; ov[id].sym = CURRENCIES[ccy]; co.cur = ccy; co.sym = CURRENCIES[ccy]; }
    if (pn !== null && pn !== co.price) { ch.push('price'); ov[id].price = pn; co.price = pn; }
    if (!ch.length) return fail('Nothing has changed.');
    store.set('profile-approved', ov); return good({ changed: ch });
  }

  /* ---------- publishing documents (admin) ---------- */
  var DOC_LIMIT = 1000000; /* prototype: the PDF is kept in this browser, so keep it small */
  function docs() { return store.get('docs', []) || []; }
  function docsFor(companyId, kind) { return docs().filter(function (d) { return d.company === companyId && d.kind === kind; }).sort(function (a, b) { return a.dateIso < b.dateIso ? 1 : a.dateIso > b.dateIso ? -1 : (a.at < b.at ? 1 : -1); }); }
  /* Reports for a company: the sample history (existing companies only) plus anything an admin has published. A new client starts empty. */
  function reportsFor(co) {
    var base = co.custom ? [] : D.REPORTS.map(function (r) { return { title: r[0], period: r[1], dateLabel: r[2], dateIso: isoOf(r[2]) || '', href: r[3], file: true }; });
    var pub = docsFor(co.id, 'report').map(function (d) { return { id: d.id, title: d.title, period: d.period, dateLabel: fmtDate(d.dateIso), dateIso: d.dateIso, href: d.file && d.file.data, name: d.file && d.file.name, published: true }; });
    return pub.concat(base).sort(function (a, b) { return a.dateIso < b.dateIso ? 1 : a.dateIso > b.dateIso ? -1 : 0; });
  }
  function publishDoc(d) {
    if (!can.admin()) return fail('Only administrators can publish documents.');
    var e = {}, kind = d.kind === 'statement' ? 'statement' : d.kind === 'report' ? 'report' : '';
    if (!kind) e.kind = 'Choose Report or Statement.';
    if (!d.company || !D.COMPANIES[d.company]) e.company = 'Choose the company this is for.';
    var title = String(d.title || '').trim().replace(/\s+/g, ' '), period = String(d.period || '').trim().replace(/\s+/g, ' ');
    if (title.length < 2 || title.length > 90) e.title = 'Enter a title (2 to 90 characters).';
    if (!period || period.length > 40) e.period = 'Enter the period it covers, for example September 2026.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.dateIso || '')) || isNaN(Date.parse(d.dateIso))) e.dateIso = 'Choose the publish date.';
    var f = d.file;
    if (!f || !f.name) e.file = 'Attach the PDF to publish.';
    else if (!/\.pdf$/i.test(f.name)) e.file = 'The file must be a PDF.';
    else if (f.size > DOC_LIMIT) e.file = 'Prototype limit: choose a PDF under 1 MB.';
    var amount = null, pay = null;
    if (kind === 'statement') {
      var a = String(d.amount == null ? '' : d.amount).trim().replace(/,/g, '');
      amount = Number(a); if (a === '' || !isFinite(amount) || amount < 0) e.amount = 'Enter the amount in EUR, for example 4800.';
      if (d.pay === 'due') { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.dueIso || ''))) e.dueIso = 'Choose the due date.'; else pay = ['warn', 'Due ' + fmtDate(d.dueIso)]; }
      else pay = ['ok', 'Paid'];
    }
    if (Object.keys(e).length) return { ok: false, errors: e, error: 'Please fix the highlighted fields.' };
    var all = docs(), m = me(), rec = { id: newId('DOC', all.length ? all : [{ id: 'DOC0' }]), kind: kind, company: d.company, title: title, period: period, dateIso: d.dateIso, amount: amount, pay: pay,
      file: { name: f.name, size: f.size, data: f.data || null }, by: m.name, at: new Date().toISOString() };
    all.unshift(rec); store.set('docs', all); return good({ doc: rec });
  }
  function unpublishDoc(id) {
    if (!can.admin()) return fail('Only administrators can remove published documents.');
    var all = docs(), r = all.filter(function (x) { return x.id === id; })[0];
    if (!r) return fail('Document not found.');
    store.set('docs', all.filter(function (x) { return x.id !== id; })); return good({ doc: r });
  }


  /* ---------- tickets: statuses ---------- */
  var SUB_STATUS = { active: ['ok', 'Active'], ending: ['warn', 'Ending'], ended: ['bad', 'Ended'] };
  var TICKET_STATUS = { ours: ['warn', 'Needs our reply'], client: ['inf', 'Waiting on client'], done: ['ok', 'Resolved'] };
  var TICKET_MIGRATE = { await: 'client', prog: 'ours' }; /* saved tickets from earlier versions */
  var WEBSITE_PAGES = ['overview', 'market activity', 'trade history', 'peer comparison', 'reports', 'statements', 'subscription', 'company profile', 'team', 'support'];

  /* ---------- My account (a person can only change their own details; role and company access are never touched) ---------- */
  var DEFAULT_PW = 'prototype-password'; /* simulation: sign-in never checks passwords; this is the starting "current password" shown in the prototype */
  function simHash(v) { var h = 5381; v = String(v); for (var i = 0; i < v.length; i++) h = ((h << 5) + h + v.charCodeAt(i)) >>> 0; return 'sim-' + h.toString(36); }
  function splitName(p) { if (p.first || p.last) return [p.first || '', p.last || '']; var t = String(p.name || '').trim().split(/\s+/); return [t[0] || '', t.slice(1).join(' ')]; }
  function updateAccount(d) {
    var m = me();
    if (!m.person) return fail('Your account record was not found. Sign in again.');
    var first = String(d.first || '').trim().replace(/\s+/g, ' '), last = String(d.last || '').trim().replace(/\s+/g, ' '), email = String(d.email || '').trim(), e = {};
    if (!first) e.first = 'Enter your first name.'; else if (first.length > 60) e.first = 'Use at most 60 characters.';
    if (!last) e.last = 'Enter your last name.'; else if (last.length > 60) e.last = 'Use at most 60 characters.';
    if (!EMAIL_RE.test(email)) e.email = 'Enter a valid email address.';
    var pl = people(), p = pl.filter(function (x) { return x.id === m.person.id; })[0];
    if (!e.email && lc(email) !== lc(p.email) && personByEmail(email, pl)) e.email = 'Another account already uses this email address.';
    if (Object.keys(e).length) return { ok: false, errors: e, error: 'Please fix the highlighted fields.' };
    var old = p.email;
    p.first = first; p.last = last; p.name = first + ' ' + last; p.email = email;
    if (lc(old) !== lc(email)) {
      pl.forEach(function (x) { if (x.id !== p.id) { if (lc(x.tenant) === lc(old)) x.tenant = email; if (lc(x.invitedByEmail) === lc(old)) x.invitedByEmail = email; } });
      if (lc(p.tenant) === lc(old)) p.tenant = email;
      var ls = links(), lch = false; ls.forEach(function (l) { if (lc(l.usedBy) === lc(old)) { l.usedBy = email; lch = true; } }); if (lch) store.set('links', ls);
      var rv = profileReviews(), rch = false; rv.forEach(function (r) { if (r.by && lc(r.by.email) === lc(old)) { r.by.email = email; r.by.name = p.name; rch = true; } }); if (rch) store.set('profile-reviews', rv);
    }
    savePeople(pl);
    var s = session(); s.name = p.name; s.email = p.email; s.tenant = p.tenant; store.set('session', s);
    return good({ person: p });
  }
  function changePassword(current, next, confirm) {
    var m = me(); if (!m.person) return fail('Your account record was not found. Sign in again.');
    var pl = people(), p = pl.filter(function (x) { return x.id === m.person.id; })[0], e = {};
    if (!current) e.current = 'Enter your current password.';
    else if (simHash(current) !== (p.pwSim || simHash(DEFAULT_PW))) e.current = 'The current password is not correct.';
    var pe = validatePassword(next, confirm);
    if (pe) e[pe.indexOf('match') >= 0 ? 'confirm' : 'next'] = pe;
    else if (!e.current && next === current) e.next = 'Choose a password that is different from the current one.';
    if (Object.keys(e).length) return { ok: false, errors: e, error: 'Your password was not changed. Please check the highlighted fields.' };
    p.pwSim = simHash(next); savePeople(pl); return good({});
  }

  /* ---------- shell ---------- */
  function shell(ctx, opts) {
    var r = ctx.roleInfo, s = ctx.s;
    var nav = NAV[s.role];
    var activeHref = opts.navFor || (opts.page + '.html');
    var scopedCo = opts.scoped && ctx.co;
    var coMode = s.role === 'admin' && !!scopedCo; /* admin inside a company: show that company's pages, with a way back */
    if (coMode) nav = COMPANY_NAV;
    var items = (coMode ? '<a href="admin.html">&larr; Admin overview</a><a href="companies.html">&larr; All companies</a><div class="nav-label">Company workspace</div><div class="nav-co">' + esc(ctx.co.name) + '</div>' : '') + nav.map(function (n) {
      var on = n[0] === activeHref;
      var cnt = n[0] === 'access-requests.html' ? pending() : n[0] === 'profile-reviews.html' ? profilePending() : 0;
      var count = cnt ? '<span class="navcount" data-count="' + n[0] + '">' + cnt + '</span>' : '';
      return '<a href="' + n[0] + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(n[1]) + count + '</a>';
    }).join('');
    var help = (s.role === 'client' || s.role === 'multi') ? '<div class="m-3 rounded-xl bg-white/5 p-4 text-xs text-[#AEB8CE]">Need help? <a href="tickets.html?new=1" class="!m-0 !inline !p-0 text-white underline">Open a support ticket</a>.</div>' : '';

    var crumb = '<span>' + esc(r.area) + '</span>';
    if (s.role === 'admin' && scopedCo) crumb += '<span>/</span><a class="hover:underline" href="companies.html">Companies</a><span>/</span><span class="crumb-co">' + esc(ctx.co.name) + '</span>';
    crumb += '<span>/</span><span class="font-medium text-ink">' + esc(opts.crumb || opts.title) + '</span>';

    var switcher = '';
    if (scopedCo) {
      if (ctx.allowed.length > 1) {
        switcher = '<label class="hidden items-center gap-2 text-xs text-mut sm:flex">Company <select id="company-switch" class="inp !w-40 !py-1.5" aria-label="Company">' +
          ctx.allowed.map(function (id) { return '<option value="' + id + '"' + (id === ctx.co.id ? ' selected' : '') + '>' + esc(D.COMPANIES[id].name) + '</option>'; }).join('') + '</select></label>';
      } else {
        switcher = '<span class="chip hidden sm:inline-flex">' + esc(ctx.co.name) + '</span>';
      }
    }
    /* Profile dropdown: the signed-in name opens My account, Company profile, Team, Data health (admins), the theme switch and Sign out.
       Which items appear comes from ACCOUNT_MENU (same roles as each destination page). Company items need a company: for an admin only inside a company workspace. */
    var inCompany = s.role === 'admin' ? !!scopedCo : !!ctx.co;
    var pmItems = accountMenu(s.role, inCompany).map(function (it) {
      var on = it.href === activeHref;
      return '<a role="menuitem" tabindex="-1" class="pm-item' + (on ? ' on' : '') + '" href="' + it.href + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</a>';
    }).join('');
    var pmActive = accountMenu(s.role, inCompany).some(function (it) { return it.href === activeHref; });
    var darkNow = document.documentElement.dataset.theme === 'dark';
    var profile = '<div class="pm" data-profile-menu><button type="button" id="profile-btn" class="pm-btn' + (pmActive ? ' on' : '') + '" aria-haspopup="menu" aria-expanded="false" aria-controls="profile-menu" aria-label="Account menu. Signed in as ' + esc(s.name) + ', ' + esc(roleName(ctx)) + '">' +
      '<span class="grid h-8 w-8 shrink-0 place-items-center" style="color:#F2B705" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.25"/><path d="M5.5 20c.35-3.45 2.75-5.5 6.5-5.5s6.15 2.05 6.5 5.5"/></svg></span>' +
      '<span class="hidden text-left leading-tight sm:block"><span class="block text-sm font-semibold text-ink">' + esc(s.name) + '</span><span class="block text-xs text-cap">' + esc(roleName(ctx)) + '</span></span>' +
      '<svg class="pm-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<div class="pm-menu" id="profile-menu" role="menu" aria-labelledby="profile-btn" hidden>' + pmItems +
      '<div class="pm-sep" role="separator"></div>' +
      '<button type="button" role="menuitemcheckbox" tabindex="-1" class="pm-item pm-theme" data-theme-toggle data-theme-switch aria-checked="' + darkNow + '"><span>Dark mode</span><span class="pm-switch" aria-hidden="true"><i></i></span></button>' +
      '<div class="pm-sep" role="separator"></div>' +
      '<a role="menuitem" tabindex="-1" class="pm-item" href="login.html">Sign out</a></div></div>';

    return '<input id="responsive-nav" class="sr-only" type="checkbox"><label class="nav-backdrop" for="responsive-nav" aria-label="Close navigation"></label>' +
      '<div class="flex min-h-screen"><aside class="side responsive-side flex w-52 shrink-0 flex-col" aria-label="Main">' +
      '<a class="flex h-16 items-center gap-3 border-b border-white/10 px-5 text-white" href="' + r.home + '" aria-label="DeltaBlock home">' + logo(28) + '</a>' +
      '<nav class="flex-1 py-4">' + items + '</nav>' + help + '</aside>' +
      '<div class="min-w-0 flex-1"><header class="flex h-14 items-center border-b bg-surf px-6"><label class="btn mobile-menu" for="responsive-nav" aria-label="Open navigation"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></label>' +
      '<div class="hidden items-center gap-2 text-sm text-cap sm:flex">' + crumb + '</div>' +
      '<div class="ml-auto flex items-center gap-3">' + switcher + profile + '</div></header>' +
      '<main id="main" class="mx-auto max-w-[1280px] p-6 md:p-8"></main></div></div><div id="overlays"></div><div id="toast" class="toast" role="status" aria-live="polite"></div>';
  }

  function denied(ctx) {
    var r = ctx.roleInfo;
    return '<div class="card mx-auto mt-10 max-w-lg p-8 text-center"><h1 class="text-xl font-semibold">This page is not part of your access</h1><p class="mt-2 text-sm text-mut">' + esc(r.label) + ' accounts do not include this page' + (ctx.role === 'guest' ? ' (guests have read-only access to Overview, Market activity, Trade history, Peer comparison, Reports and Company profile only)' : '') + '. Your menus show everything you can open.</p><a class="btn btn-p mt-6" href="' + r.home + '">Go to ' + esc(r.homeName) + '</a></div>';
  }

  function noData(ctx) {
    var co = ctx.co, vals = [];
    if (co.price != null) vals.push(['Reference price', money(co, co.price)]);
    if (co.vol30 != null) vals.push(['Volume, last 30 days', num(co.vol30) + ' shares']);
    if (co.spread30 != null) vals.push(['Median spread, last 30 days', Number(co.spread30).toFixed(1) + ' bps']);
    var extra = vals.length ? '<dl class="mx-auto mt-5 grid max-w-sm gap-2 text-left text-sm">' + vals.map(function (v) { return '<div class="flex justify-between gap-4 border-t pt-2"><dt class="text-cap">' + v[0] + '</dt><dd class="mono">' + v[1] + '</dd></div>'; }).join('') + '</dl><p class="mt-2 text-xs text-cap">Values entered by an administrator when the company was added.</p>' : '';
    var act = ctx.role === 'admin' ? '<a class="btn btn-p" href="data-health.html">Open Data health</a> <a class="btn" href="companies.html">Back to Companies</a>' : '<a class="btn btn-p" href="tickets.html?new=1&subject=' + encodeURIComponent('Market data for ' + co.name) + '">Ask support</a>';
    return '<div class="card mx-auto mt-10 max-w-xl p-8 text-center"><span class="bd dr">Not available yet</span><h1 class="mt-3 text-xl font-semibold">No market data for ' + esc(co.name) + ' yet</h1><p class="mt-2 text-sm text-mut">No trade or reference-price feed has been connected for this company, so no figures are shown rather than made-up ones.</p>' + extra + '<div class="mt-6 flex flex-wrap justify-center gap-2">' + act + '</div></div>';
  }
  function noCompany(ctx) {
    return '<div class="card mx-auto mt-10 max-w-lg p-8 text-center"><h1 class="text-xl font-semibold">No company access yet</h1><p class="mt-2 text-sm text-mut">Your account is not linked to a company. Contact your administrator.</p><a class="btn btn-p mt-6" href="login.html">Back to sign in</a></div>';
  }

  /* ---------- page states (loading, error, empty) for the prototype ---------- */
  function sk(w, h, extra) { return '<div class="sk" style="width:' + w + ';height:' + h + 'px;' + (extra || '') + '"></div>'; }
  function skeleton(kind, title) {
    var cards = '<div class="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">' + [1, 2, 3, 4].map(function () { return '<div class="card p-4">' + sk('50%', 12) + sk('70%', 28, 'margin-top:12px') + sk('40%', 10, 'margin-top:10px') + '</div>'; }).join('') + '</div>';
    var block = function (h) { return '<div class="card p-5">' + sk('30%', 16) + sk('100%', h, 'margin-top:16px') + '</div>'; };
    var body = kind === 'table'
      ? '<div class="card p-5">' + sk('100%', 36) + [1, 2, 3, 4, 5, 6].map(function () { return sk('100%', 20, 'margin-top:14px'); }).join('') + '</div>'
      : kind === 'chart' ? '<div class="mb-5">' + block(260) + '</div><div class="grid gap-5 md:grid-cols-3">' + [1, 2, 3].map(function () { return block(70); }).join('') + '</div>'
      : cards + '<div class="grid gap-5 lg:grid-cols-3"><div class="space-y-5 lg:col-span-2">' + block(120) + block(120) + '</div>' + block(180) + '</div>';
    return '<div role="status" aria-busy="true" aria-live="polite"><span class="sr-only">Loading ' + esc(title) + '</span><div class="mb-6"><h1 class="page-title">' + esc(title) + '</h1><div class="mt-3">' + sk('min(420px,80%)', 14) + '</div></div>' + body + '</div>';
  }
  function errorCard(ctx, title) {
    var act = ctx.role === 'client' || ctx.role === 'multi' ? '<a class="btn" href="tickets.html?new=1&subject=' + encodeURIComponent('Problem loading ' + title) + '">Contact support</a>' : ctx.role === 'admin' ? '<a class="btn" href="data-health.html">Open Data health</a>' : '';
    return '<div class="mb-6"><h1 class="page-title">' + esc(title) + '</h1></div><div class="card mx-auto max-w-xl border-l-4 p-8" style="border-left-color:var(--bad)" role="alert"><span class="bd bad">Something went wrong</span><h2 class="mt-3 text-xl font-semibold">We could not load ' + esc(title) + '</h2><p class="mt-2 text-sm text-mut">The data did not arrive, so nothing is shown rather than figures that may be wrong. Nothing has been lost or changed. Try again in a moment.</p><div class="mt-6 flex flex-wrap gap-2"><button type="button" class="btn btn-p" data-retry>Try again</button>' + act + '</div><p class="mt-4 text-xs text-cap">Prototype example of a failed request. Reference: ERR-503-' + esc((ctx.co && ctx.co.code) || 'PAGE') + '</p></div>';
  }
  function stateBar(cur) {
    var o = [['', 'Normal'], ['loading', 'Loading'], ['error', 'Error'], ['empty', 'Empty']];
    return '<div class="card mt-8 flex flex-wrap items-center justify-between gap-3 border-dashed p-3 text-xs text-cap" data-state-bar><span>Prototype: preview this page as</span><div class="seg" role="group" aria-label="Page state">' + o.map(function (x) { return '<button type="button" data-state="' + x[0] + '" aria-pressed="' + (x[0] === cur) + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
  }
  function genericEmpty(opts) { return '<div class="mb-6"><h1 class="page-title">' + esc(opts.title) + '</h1></div><div class="card mx-auto max-w-lg p-8 text-center"><span class="bd dr">Nothing here yet</span><p class="mt-3 text-sm text-mut">There is nothing to show on this page yet.</p></div>'; }
  function goState(v) { var u = new URL(location.href); if (v) u.searchParams.set('state', v); else u.searchParams.delete('state'); location.href = u.toString(); }

  function buildCtx() {
    var s = session(), r = resolve(s), cur = store.get('company');
    if (!cur || r.allowed.indexOf(cur) < 0) cur = r.allowed[0];
    var ctx = { s: { role: r.role, name: r.name, email: r.email, companies: r.companies, owner: r.owner, tenant: s.tenant }, role: r.role, roleInfo: ROLES[r.role], allowed: r.allowed, manages: r.manages,
      co: cur ? D.COMPANIES[cur] : null, admin: r.role === 'admin' };
    ctx.canManage = function (id) { return can.manage(id || (ctx.co && ctx.co.id)); };
    ctx.owner = r.manages.length > 0;
    return ctx;
  }

  /* Profile dropdown behaviour: click the name to open or close; Escape, a click outside or Tab closes it; arrow keys, Home and End move between items. */
  function wireProfileMenu() {
    var wrap = document.querySelector('[data-profile-menu]'); if (!wrap) return;
    var btn = wrap.querySelector('.pm-btn'), menu = wrap.querySelector('.pm-menu');
    function items() { return [].slice.call(menu.querySelectorAll('[role^="menuitem"]')); }
    function isOpen() { return !menu.hidden; }
    function open(focusAt) {
      menu.hidden = false; btn.setAttribute('aria-expanded', 'true');
      if (focusAt !== null) { var it = items(); (it[focusAt < 0 ? it.length - 1 : focusAt] || it[0]).focus(); }
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      menu.hidden = true; btn.setAttribute('aria-expanded', 'false');
      if (returnFocus) btn.focus();
    }
    btn.addEventListener('click', function (e) { if (isOpen()) close(false); else open(e.detail === 0 ? 0 : null); }); /* detail 0 = opened with the keyboard */
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(e.key === 'ArrowDown' ? 0 : -1); }
    });
    menu.addEventListener('keydown', function (e) {
      var it = items(), i = it.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); it[(i + 1) % it.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); it[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); it[it.length - 1].focus(); }
      else if (e.key === 'Tab') close(false);
    });
    document.addEventListener('click', function (e) { if (isOpen() && !wrap.contains(e.target)) close(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(true); } });
  }

  function mount(opts) {
    var root = document.getElementById('root');
    var qc = qs('company'); if (qc && can.view(qc)) store.set('company', qc); /* e.g. admin overview links straight into one company */
    var ctx = buildCtx();
    document.title = (opts.title || '') + ' | Deltablock';
    var ok = !opts.roles || opts.roles.indexOf(ctx.role) >= 0;
    root.innerHTML = shell(ctx, opts);
    wireProfileMenu();
    var main = document.getElementById('main'), overlays = document.getElementById('overlays');

    function paint() {
      ctx = buildCtx();
      ctx.refresh = paint;
      ok = !opts.roles || opts.roles.indexOf(ctx.role) >= 0;
      if (!ok) { main.innerHTML = denied(ctx); overlays.innerHTML = ''; return; }
      if (opts.scoped && !ctx.co) { main.innerHTML = noCompany(ctx); overlays.innerHTML = ''; return; }
      var st = opts.states ? (qs('state') || '') : '';
      if (st === 'loading' || st === 'error' || st === 'empty') {
        main.innerHTML = (st === 'loading' ? skeleton(opts.skeleton || 'cards', opts.title) : st === 'error' ? errorCard(ctx, opts.title) : (opts.empty ? opts.empty(ctx) : (opts.needsData && ctx.co ? noData(ctx) : genericEmpty(opts)))) + stateBar(st);
        overlays.innerHTML = '';
        main.querySelectorAll('[data-state]').forEach(function (b) { b.addEventListener('click', function () { goState(b.getAttribute('data-state')); }); });
        var rt = main.querySelector('[data-retry]'); if (rt) rt.addEventListener('click', function () { goState(''); });
        return;
      }
      if (opts.needsData && ctx.co && !D.KPI[ctx.co.id]) { main.innerHTML = noData(ctx); overlays.innerHTML = ''; return; }
      main.innerHTML = opts.render(ctx) + (opts.states ? stateBar('') : '');
      if (opts.states) main.querySelectorAll('[data-state]').forEach(function (b) { b.addEventListener('click', function () { goState(b.getAttribute('data-state')); }); });
      overlays.innerHTML = typeof opts.extra === 'function' ? opts.extra(ctx) : (opts.extra || '');
      if (opts.after) opts.after(ctx, main, overlays);
    }
    paint();
    var sw = document.getElementById('company-switch');
    if (sw) sw.addEventListener('change', function () {
      if (!switchCompany(sw.value)) { toast('You do not have access to that company.', 'err'); sw.value = ctx.co ? ctx.co.id : ''; return; }
      document.querySelectorAll('.crumb-co').forEach(function (n) { n.textContent = D.COMPANIES[sw.value].name; });
      paint();
      toast('Showing ' + D.COMPANIES[sw.value].name);
    });
    return ctx;
  }

  window.App = { D: D, store: store, ROLES: ROLES, NAV: NAV, session: session, login: login, setSession: setSession, defaultSession: defaultSession,
    esc: esc, num: num, badge: badge, chips: chips, logo: logo, today: today, addDays: addDays, token: token, absUrl: absUrl, qs: qs, typeLabel: typeLabel, roleName: roleName, cur: cur, money: money, fmtDay: fmtDay, span: span, monthsBack: monthsBack, dataBar: dataBar, targetStatus: targetStatus, targetBadge: targetBadge, ticketStatus: ticketStatus, SUB_STATUS: SUB_STATUS,
    updateCompanyAdmin: updateCompanyAdmin, docs: docs, docsFor: docsFor, reportsFor: reportsFor, publishDoc: publishDoc, unpublishDoc: unpublishDoc, DOC_LIMIT: DOC_LIMIT,
    median: median, dailyModel: dailyModel, windowOf: windowOf, medianOf: medianOf, medianSpread: medianSpread, medianVolume: medianVolume, PERIOD_DAYS: PERIOD_DAYS, timeInMarket: timeInMarket, peerView: peerView, feedHealth: feedHealth, marketDepth: marketDepth, accountMenu: accountMenu, ACCOUNT_MENU: ACCOUNT_MENU,
    daysUntil: daysUntil, pending: pending, rng: rng, MEASURES: MEASURES, position: position, spark: spark, fmtM: fmtM, seedOf: seedOf, series: series, fmtDate: fmtDate, addIso: addIso, copy: copy, toast: toast, openModal: openModal, closeModals: closeModals, mount: mount,
    people: people, savePeople: savePeople, links: links, saveLinks: function (l) { store.set('links', l); },
    can: can, me: me, resolve: resolve, personByEmail: personByEmail, loginEmail: loginEmail, switchCompany: switchCompany, EMAIL_RE: EMAIL_RE, lc: lc,
    linkState: linkState, matchCompany: matchCompany, createLink: createLink, revokeLink: revokeLink, registerFromLink: registerFromLink, inviteByToken: inviteByToken, acceptInvite: acceptInvite, DUP_MSG: DUP_MSG,
    teamOf: teamOf, managersOf: managersOf, inviteMember: inviteMember, updateMemberAccess: updateMemberAccess, removeMember: removeMember, setAccessAdmin: setAccessAdmin, removePerson: removePerson, addAdmin: addAdmin,
    createCompany: createCompany, CURRENCIES: CURRENCIES, splitName: splitName, isoOf: isoOf, fmtIso: fmtDate, PROFILE_FIELDS: PROFILE_FIELDS, profileReviews: profileReviews, pendingReview: pendingReview, submitProfile: submitProfile, withdrawProfile: withdrawProfile, reviewProfile: reviewProfile, profilePending: profilePending,
    requests: function () { return store.get('requests', D.REQUESTS); }, saveRequests: function (r) { store.set('requests', r); },
    subs: function () {
      var x = store.get('subs', D.SUB);
      D.ORDER.forEach(function (id) {
        if (!x[id]) { x[id] = { plan: 'Not assigned', term: '—', start: '—', end: '—', renewal: '—', renewIso: null, status: ['dr', 'Not assigned'], services: [], none: true }; return; }
        var s = x[id], d = D.SUB[id];
        delete s.doc; /* the contract document is never shown */
        if (s.none) return;
        if (!s.statusKey) s.statusKey = (s.status && /ended|expired/i.test(s.status[1])) ? 'ended' : (s.status && /ending/i.test(s.status[1])) ? 'ending' : 'active';
        s.status = SUB_STATUS[s.statusKey] || SUB_STATUS.active;
        s.services = Array.isArray(s.services) ? s.services : [];
        if (s.services.some(function (v) { return WEBSITE_PAGES.indexOf(lc(v[0])) >= 0; })) s.services = d ? d.services.map(function (v) { return v.slice(); }) : s.services.filter(function (v) { return WEBSITE_PAGES.indexOf(lc(v[0])) < 0; });
        if (!s.startIso) s.startIso = (d && d.start === s.start && d.startIso) || isoOf(s.start) || (s.renewIso ? addIso(s.renewIso, -365) : null);
        if (!s.autoRenew) s.autoRenew = (d && d.autoRenew) || 'Renews annually';
      });
      return x;
    }, saveSubs: function (x) { store.set('subs', x); },
    tickets: function () { return store.get('tickets', D.TICKETS).map(function (t) { t.status = TICKET_MIGRATE[t.status] || t.status; return t; }); }, TICKET_STATUS: TICKET_STATUS, updateAccount: updateAccount, changePassword: changePassword, PROTOTYPE_PASSWORD: DEFAULT_PW, saveTickets: function (t) { store.set('tickets', t); } };
})();
