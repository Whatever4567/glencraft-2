
/* ===================== GLX-TEX1472 (v1.2.177, Visualz): 4K-look texture polish, phase 2.
   Ten more block maps get the phase-1 treatment (CC0 photo scans graded INTO the colours they already had, wrap-around
   filtering so they tile, 1024 px; phones and TVs 512 px): coal, iron, copper and diamond ore (only the plain stone
   under the ore is new; the ore pieces are drawn by the game's own GLX-C107 painter exactly as before, same shapes and
   places), red sandstone (same 16 courses x 8 half-bond blocks), white stone, roof tiles, tarmac, paving slab (one slab per
   block with a narrow joint) and moss. Sources and grading: tools/tex-polish-source/make_tex1472.py and SOURCES.md.
   Lands the same way as GLX-TEX1470 (written into the block's current canvas, a backup kept, texture array uploads once).
   NEVER touched here: stone_bricks / GLX-BRICK1459, all wood, grass and grass_side, all leaves, glass, the TEX1470 blocks.
   Originals stay in the game.
   Off: window.__noTexPolish2 = 1 (or localStorage glen_texpolish2 = 'off', or ?notexpolish2); __texPolish2.set(0) at runtime. ===================== */
(function texPolish1472(WIN) {
  const U = WIN.__texPolish2 = {on: 0, err: null, loaded: 0, painted: {}, swapped: {}, restored: 0, size: 0, keys: [], fights: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  function offNow() {
    try { if (WIN.__noTexPolish2) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_texpolish2') === 'off') return true; } catch (_) {}
    try { if (/[?&]notexpolish2\b/.test(WIN.location.search || '')) return true; } catch (_) {}
    return false;
  }
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const TV = /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku/i.test(ua);
  const LOW = !!((typeof touchMode !== 'undefined' && touchMode) || TV || /Android|iPhone|iPad|Mobile/i.test(ua));
  const CAP = WIN.__isIOS ? 256 : (LOW ? 512 : 1024);
  U.size = CAP; U.low = LOW ? 1 : 0;
  /* phase-2 blocks. The four ores share one polished stone; their ore pieces come from GLX-C107 (see ORE below). */
  const FILE = {coal_ore: 'orebase', iron_ore: 'orebase', copper_ore: 'orebase', diamond_ore: 'orebase',
    red_sandstone: 'red_sandstone', white_stone: 'white_stone', tile_roof: 'tile_roof', asphalt: 'asphalt', pavement: 'pavement', moss_block: 'moss_block'};
  const ORE = {coal_ore: 1, iron_ore: 1, copper_ore: 1, diamond_ore: 1};
  /* never ours, whatever is added above later (castle brick, wood, grass, leaves, glass) */
  const NEVER = /^(stone_bricks|grass_top|grass_side|glass)$|^(leaves|log_|planks)/;
  Object.keys(FILE).forEach(function (k) { if (NEVER.test(k)) delete FILE[k]; });
  U.keys = Object.keys(FILE);
  if (offNow()) { U.off = 1; return; }
  const IMG = {};            // file -> loaded <img>
  const BAK = new Map();     // canvas -> {w, h, px: canvas copy, b1459}
  const SWP = {};            // key -> {old image, nu canvas}

  function texsFor(key) {
    const ts = new Set();
    try { if (typeof texCache !== 'undefined' && texCache[key]) ts.add(texCache[key]); } catch (_) {}
    try { if (typeof matCache !== 'undefined' && matCache[key] && matCache[key].map) ts.add(matCache[key].map); } catch (_) {}
    try {
      if (typeof FACES !== 'undefined' && typeof BLOCK_MATS !== 'undefined') {
        for (const id in FACES) {
          const f = FACES[id];
          if (!(f === key || (Array.isArray(f) && f.indexOf(key) >= 0))) continue;
          const mm = BLOCK_MATS[id]; if (!mm) continue;
          [].concat(mm).forEach(function (m, i) { if (m && m.map && (f === key || f[i] === key)) ts.add(m.map); });
        }
      }
    } catch (_) {}
    return ts;
  }
  /* the picture the world actually draws for this key: the block material first (chunks and the texture array read it) */
  function current(key) {
    let im = null;
    try {
      if (typeof FACES !== 'undefined' && typeof BLOCK_MATS !== 'undefined') {
        for (const id in FACES) {
          const f = FACES[id];
          if (f !== key && !(Array.isArray(f) && f.indexOf(key) >= 0)) continue;
          const mm = [].concat(BLOCK_MATS[id] || []);
          const i = Array.isArray(f) ? f.indexOf(key) : 0;
          const m = mm[i] || mm[0];
          if (m && m.map && m.map.image) { im = m.map.image; break; }
        }
      }
    } catch (_) {}
    if (!im) try { im = (typeof texCache !== 'undefined' && texCache[key] && texCache[key].image) || (typeof texImg !== 'undefined' && texImg[key]) || null; } catch (_) {}
    return im;
  }
  function avg1(c) {
    try { const s = document.createElement('canvas'); s.width = s.height = 1; const g = s.getContext('2d'); g.drawImage(c, 0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data; return (d[0] << 16) | (d[1] << 8) | d[2]; } catch (_) { return null; }
  }
  function touch(key, c) {
    try { if (typeof texImg !== 'undefined') texImg[key] = c; } catch (_) {}
    texsFor(key).forEach(function (t) { if (t.image !== c) t.image = c; t.needsUpdate = true; });
    try { const a = avg1(c); if (a != null && typeof AVG !== 'undefined') AVG[key] = a; } catch (_) {}
  }
  function draw(c, src, w, h) {
    const g = c.getContext('2d');
    g.save(); g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, w, h); g.restore();
  }
  /* ore: draw the polished stone, then let GLX-C107 paint its ore pieces over it (same seed, same shapes and places).
     Without C107 the ore is left alone, so an ore block never loses its ore. */
  const ORE_C = {};
  function oreSrc(key, base) {
    try {
      const C = WIN.__c107; if (!C || typeof C.paint !== 'function') return null;
      if (ORE_C[key]) return ORE_C[key];
      const b = document.createElement('canvas'); b.width = b.height = CAP;
      b.getContext('2d').drawImage(base, 0, 0, CAP, CAP);
      const c = C.paint(key, b);
      if (c && c.width) { ORE_C[key] = c; return c; }
    } catch (e) { ERR('ore ' + key, e); }
    return null;
  }
  function paint(key) {
    let src = IMG[FILE[key]]; if (!src) return false;
    if (ORE[key]) src = oreSrc(key, src); if (!src) return false;
    let cur = current(key); if (!cur) return false;
    if (cur.__tp1472) return true;
    if (cur.getContext && (cur.width | 0) >= 8) {
      /* in place: keep a copy of what was there, shrink to the device cap, write the polished map */
      if (!LOW && !WIN.__isIOS && !BAK.has(cur)) {
        const b = document.createElement('canvas'); b.width = cur.width; b.height = cur.height;
        b.getContext('2d').drawImage(cur, 0, 0);
        BAK.set(cur, {w: cur.width, h: cur.height, px: b, b1459: cur.__b1459 ? 1 : 0});
      }
      const s = Math.min(CAP, Math.max(cur.width, cur.height));
      if (cur.width !== s || cur.height !== s) { cur.width = s; cur.height = s; }
      draw(cur, src, s, s);
      cur.__tp1472 = key;
      /* (no GLX-BRICK1459 hand-off here: none of the phase-2 blocks is a brick it retints) */
      U.painted[key] = (U.painted[key] || 0) + 1;
      touch(key, cur);
    } else {
      /* a plain image: swap in a canvas (the old image is kept for off) */
      const s = CAP, c = document.createElement('canvas'); c.width = c.height = s;
      draw(c, src, s, s); c.__tp1472 = key;
      if (SWP[key] && SWP[key].nu) U.fights++;
      SWP[key] = {old: cur, nu: c};
      U.swapped[key] = (U.swapped[key] || 0) + 1;
      touch(key, c);
    }
    return true;
  }
  function restore() {
    BAK.forEach(function (b, c) {
      try {
        const key = c.__tp1472;
        c.width = b.w; c.height = b.h; draw(c, b.px, b.w, b.h);
        c.__tp1472 = 0; c.__b1459 = b.b1459;
        if (key) touch(key, c);
      } catch (e) { ERR('restoreIn', e); }
    });
    BAK.clear();
    for (const key in SWP) { try { const o = SWP[key].old; if (o) touch(key, o); } catch (e) { ERR('restoreSw', e); } }
    for (const key in SWP) delete SWP[key];
    try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {}
    U.on = 0; U.restored++;
  }
  function pass() {
    if (offNow()) { if (U.on) restore(); return; }
    if (!U.loaded) return;
    let any = 0;
    for (let i = 0; i < U.keys.length; i++) {
      const k = U.keys[i]; const cur = current(k);
      if (cur && !cur.__tp1472 && (U.fights < 40)) { try { if (paint(k)) any = 1; } catch (e) { ERR('paint ' + k, e); } }
    }
    if (any) { U.on = 1; try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {} }
  }
  U.pass = pass;
  U.set = function (on) {
    try { WIN.__noTexPolish2 = on ? 0 : 1; if (WIN.localStorage) { if (on) WIN.localStorage.removeItem('glen_texpolish2'); else WIN.localStorage.setItem('glen_texpolish2', 'off'); } } catch (_) {}
    if (on) pass(); else restore();
    return U.on;
  };
  function load() {
    const v = (typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '1472');
    const files = Array.from(new Set(Object.values(FILE)));
    let left = files.length;
    files.forEach(function (f) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = function () { IMG[f] = im; if (--left === 0) { U.loaded = 1; pass(); } };
      im.onerror = function () { ERR('load', f); if (--left === 0) { U.loaded = 1; pass(); } };
      im.src = 'assets/tex/' + f + '-1472.webp?v=' + v;
    });
  }
  function boot() {
    let n = 0;
    const iv = setInterval(function () {
      try {
        const ready = typeof texDone !== 'undefined' && typeof texTotal !== 'undefined' && texDone >= texTotal && typeof texCache !== 'undefined';
        if (ready || ++n > 240) { clearInterval(iv); if (!offNow()) load(); }
      } catch (e) { ERR('boot', e); clearInterval(iv); }
    }, 250);
    /* cheap watchdog: a few property checks per second; paints only when a new picture shows up for one of the keys */
    setInterval(function () { try { pass(); } catch (e) { ERR('pass', e); } }, 1000);
  }
  try { boot(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
