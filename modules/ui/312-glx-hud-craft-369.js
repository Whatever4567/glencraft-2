
/* GLX-HUD-CRAFT-369 (Dezign): Highland slate-stone and antique-gold HUD craft.
   - Adds html.glx-hc369 so the static sheet above styles the hotbar, pause menu and Firmament map.
   - Adds a small "Firmament Map" header plaque to the map overlay once it exists.
   - Biome nameplate: checked on a coarse 500 ms timer only. Writes to the DOM only when the region actually changes.
     The first region seen after play starts is recorded silently. No requestAnimationFrame, no per-frame work.
   Off-switch: ?noHudCraft369=1, window.__noHudCraft369 = 1, localStorage.glen_hudcraft369 = 'off'. */
(function glxHudCraft369(WIN) {
  'use strict';
  if (!WIN || WIN.__hudCraft369) return;
  var D = WIN.document;
  var U = WIN.__hudCraft369 = { on: 0, checks: 0, shows: 0, region: '', lastShown: '', writes: 0, head: 0, err: null };
  function off() {
    try { if (WIN.__noHudCraft369) return true; } catch (_) {}
    try { if (/[?&]noHudCraft369=1(?:&|$)/i.test(String(WIN.location.search || ''))) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_hudcraft369') === 'off') return true; } catch (_) {}
    return false;
  }
  if (off()) {
    U.off = 1;
    var s0 = D.getElementById('glx-hud-craft-369-css');
    if (s0 && s0.parentNode) s0.parentNode.removeChild(s0);
    return;
  }
  D.documentElement.classList.add('glx-hc369');
  U.on = 1;

  var NAMES = {
    oak_woods: ['Oak Woods', 'Britain'],
    scots_pine: ['Scots Pine Highlands', 'Scotland'],
    birch_woods: ['Silver Birch Woods', 'Northern Lowlands'],
    heather_moor: ['Heather Moor', 'Britain'],
    alder_fens: ['Alder Fens', 'Britain'],
    snowdonia: ['Snowdonia Slate Peaks', 'Wales'],
    yew_woods: ['Yew Woods', 'Britain'],
    hawthorn_scrub: ['Hawthorn Scrub', 'Britain'],
    juniper_moor: ['Juniper Moor', 'Ireland'],
    emerald_glens: ['Emerald Glens', 'Ireland'],
    killarney_woods: ['Killarney Woods', 'Ireland'],
    outer_continent: ['Outer Continent', 'Beyond the Isles'],
    ice_wall: ['Ice Wall', 'Outer Edge'],
    outer_realms: ['Outer Realms', 'Outer Edge'],
    ocean: ['Open Sea', 'Firmament Waters'],
    space: ['Deep Space', 'Outer Edge']
  };

  var banner = null, hideT = 0;
  function ensureBanner() {
    if (banner && banner.parentNode) return banner;
    banner = D.getElementById('glxBiomeBanner369');
    if (!banner) {
      banner = D.createElement('div');
      banner.id = 'glxBiomeBanner369';
      banner.setAttribute('aria-live', 'polite');
      banner.setAttribute('data-testid', 'biome-banner-369');
      banner.innerHTML = '<span class="hc369t"></span><span class="hc369s"></span>';
      (D.body || D.documentElement).appendChild(banner);
    }
    return banner;
  }
  function showBanner(key) {
    var n = NAMES[key] || [String(key).replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }), 'Firmament'];
    var b = ensureBanner();
    var t = b.querySelector('.hc369t'), s = b.querySelector('.hc369s');
    if (t.textContent !== n[0]) t.textContent = n[0];
    if (s.textContent !== n[1]) s.textContent = n[1];
    b.classList.remove('on');
    void b.offsetWidth;
    b.classList.add('on');
    U.writes++;
    U.shows++;
    U.lastShown = key;
    if (hideT) WIN.clearTimeout(hideT);
    hideT = WIN.setTimeout(function () { hideT = 0; if (banner) banner.classList.remove('on'); }, 3200);
  }
  U.show = showBanner;

  function playing() {
    try {
      if (typeof started === 'undefined' || !started) return false;
      if (typeof dead !== 'undefined' && dead) return false;
      return typeof P !== 'undefined' && P && isFinite(P.x) && isFinite(P.z);
    } catch (_) { return false; }
  }
  function regionNow() {
    var d = WIN.__discMap364;
    if (!d || typeof d.regionAt !== 'function') return '';
    try { return String(d.regionAt(P.x, P.z) || ''); } catch (_) { return ''; }
  }

  var seen = '', pending = '', pendingN = 0;
  function ensureMapHead() {
    if (U.head) return;
    var ov = D.getElementById('map1357');
    if (!ov) return;
    if (!D.getElementById('glxMapHead369')) {
      var h = D.createElement('div');
      h.id = 'glxMapHead369';
      h.setAttribute('data-testid', 'firmament-map-head-369');
      h.textContent = 'Firmament Map';
      ov.appendChild(h);
    }
    U.head = 1;
  }
  function check() {
    U.checks++;
    try {
      ensureMapHead();
      if (!playing()) return;
      var r = regionNow();
      if (!r) return;
      if (!seen) { seen = r; U.region = r; return; }
      if (r === seen) { pending = ''; pendingN = 0; return; }
      /* boundary guard: a new region must hold for two coarse checks before the nameplate shows */
      if (r !== pending) { pending = r; pendingN = 1; return; }
      pendingN++;
      if (pendingN < 2) return;
      seen = r; U.region = r; pending = ''; pendingN = 0;
      showBanner(r);
    } catch (e) { if (!U.err) U.err = String((e && e.message) || e).slice(0, 160); }
  }
  U.check = check;
  U.timer = WIN.setInterval(check, 500);
})(typeof window !== 'undefined' ? window : this);
