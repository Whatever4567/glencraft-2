
/* ===================== GLX-TEX1470 (v1.2.171, Visualz): 4K-look texture polish, phase 1.
   Five block maps get a photo-real pass, graded INTO the colours they already had so every block still reads as itself:
   house bricks (same 8-course half-bond layout and palette as the GLX-C121 painter, with CC0 clay grain, worn arrises,
   recessed mortar), gravel (CC0 river shingle), packed snow + snow layer (CC0
   wind crust), harl (CC0 roughcast) and slate roof (CC0 slates). Sources and grading: tools/tex-polish-source/.
   How it lands: when a block's current picture is a painted canvas (the C121 brick painter re-asserts its own canvas on a
   timer), the new pixels are written INTO that canvas (a backup is kept), so nothing swaps back and forth and the texture
   array uploads each layer once. GLX-BRICK1459 then retints the new brick exactly as before (its mark is cleared).
   A plain image is swapped for a canvas. Phones and TVs get 512 px canvases, other devices 1024 px.
   Wood, grass (incl. grass_side), leaves and all other blocks are untouched. Originals stay in the game.
   Off: window.__noTexPolish = 1 (or localStorage glen_texpolish = 'off', or ?notexpolish); __texPolish.set(0) at runtime. ===================== */
(function texPolish1470(WIN) {
  const U = WIN.__texPolish = {on: 0, err: null, loaded: 0, painted: {}, swapped: {}, restored: 0, size: 0, keys: [], fights: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  function offNow() {
    try { if (WIN.__noTexPolish) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_texpolish') === 'off') return true; } catch (_) {}
    try { if (/[?&]notexpolish\b/.test(WIN.location.search || '')) return true; } catch (_) {}
    return false;
  }
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const TV = /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku/i.test(ua);
  const LOW = !!((typeof touchMode !== 'undefined' && touchMode) || TV || /Android|iPhone|iPad|Mobile/i.test(ua));
  const CAP = WIN.__isIOS ? 256 : (LOW ? 512 : 1024);
  U.size = CAP; U.low = LOW ? 1 : 0;
  /* stone_bricks is gated out at 1.2.171 (Frankie: the castle brick is already handled by GLX-BRICK1459 and the castle work), so the
     castle stone brick renders exactly as before. Its map, assets/tex/stone_bricks-1470.webp, stays in the tree, unused.
     const FILE_1470_FULL = {stone_bricks: 'stone_bricks', house_brick: 'house_brick', gravel: 'gravel', packsnow: 'snow', snow_layer: 'snow', harl: 'harl', slate_roof: 'slate_roof'}; */
  const FILE = {house_brick: 'house_brick', gravel: 'gravel', packsnow: 'snow', snow_layer: 'snow', harl: 'harl', slate_roof: 'slate_roof'};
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
  function paint(key) {
    const src = IMG[FILE[key]]; if (!src) return false;
    let cur = current(key); if (!cur) return false;
    if (cur.__tp1470) return true;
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
      cur.__tp1470 = key;
      if (cur.__b1459) cur.__b1459 = 0;   /* let GLX-BRICK1459 retint the new brick, as it did the old one */
      U.painted[key] = (U.painted[key] || 0) + 1;
      touch(key, cur);
    } else {
      /* a plain image: swap in a canvas (the old image is kept for off) */
      const s = CAP, c = document.createElement('canvas'); c.width = c.height = s;
      draw(c, src, s, s); c.__tp1470 = key;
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
        const key = c.__tp1470;
        c.width = b.w; c.height = b.h; draw(c, b.px, b.w, b.h);
        c.__tp1470 = 0; c.__b1459 = b.b1459;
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
      if (cur && !cur.__tp1470 && (U.fights < 40)) { try { if (paint(k)) any = 1; } catch (e) { ERR('paint ' + k, e); } }
    }
    if (any) { U.on = 1; try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {} }
  }
  U.pass = pass;
  U.set = function (on) {
    try { WIN.__noTexPolish = on ? 0 : 1; if (WIN.localStorage) { if (on) WIN.localStorage.removeItem('glen_texpolish'); else WIN.localStorage.setItem('glen_texpolish', 'off'); } } catch (_) {}
    if (on) pass(); else restore();
    return U.on;
  };
  function load() {
    const v = (typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '1470');
    const files = Array.from(new Set(Object.values(FILE)));
    let left = files.length;
    files.forEach(function (f) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = function () { IMG[f] = im; if (--left === 0) { U.loaded = 1; pass(); } };
      im.onerror = function () { ERR('load', f); if (--left === 0) { U.loaded = 1; pass(); } };
      im.src = 'assets/tex/' + f + '-1470.webp?v=' + v;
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
