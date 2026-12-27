
/* ===================== GLX-TEXSWEEP3 (v1.2.267, Visualz): every-block texture sweep, batch 3.
   Photoreal, seamless, 1024 px maps (phones and TVs load at 512 px) for:
     mossy_bricks (Mossy stone bricks, id 29), deepslate_bricks (228), deepslate_tiles (229),
     peatbrick (Peat bricks, 220), hellbrick (Hell brick, 210), mars_bricks (199), moon_bricks (195),
     road_white (Road marking, 159), basaltblk (Basalt, 406), columnar_basalt (200),
     mars_stone (196) and moon_basalt (193).
   Each masonry block keeps its current bond, grout, moss or column layout; mars stone keeps its
   horizontal beds. Each map is written into the block's CURRENT canvas when that is a canvas
   and the textures get needsUpdate, so icon rebuilders that read the canvas pick it up.
   Image (data-URL) maps are swapped for a canvas, the same way GLX-USERTEX1478 / TEXSWEEP1 / TEXSWEEP3 do it.
   A backup of what was there is kept and comes back when it is switched off. Nothing deleted.
   NEVER touched here: wood, grass_top, grass_side, leaves, glass, stone_bricks, CLANCOBBLE,
   CLANCOBBLEDAMP, the TEX1470 / TEX1472 / USERTEX1478 / TEXSWEEP1 / TEXSWEEP3 keys, and Grook's
   GLX-TEX1497 keys (furnace, bookshelf, enchanting table, lazurite, silver ore, cobweb, fern,
   reeds, fence, railings, keep markers).
   Sources and grading: tools/tex-polish-source/make_texsweep3.py and SOURCES.md (CC0, Poly Haven).
   Off (all): window.__noTexSweep3 = 1 (or localStorage glen_texsweep3 = 'off', or ?notexsweep3);
   __texSweep3.set(0) at runtime. Per-block: window.__noSw3<Name>, e.g. __noSw3MossyBricks,
   __noSw3Peatbrick (or ?nosw3mossybricks / localStorage glen_sw3mossybricks = 'off'; names in U.flags). ===================== */
(function texSweep3(WIN) {
  const U = WIN.__texSweep3 = {on: 0, err: null, loaded: 0, painted: {}, swapped: {}, restored: 0, size: 0, keys: [], fights: 0, skipped: {}, flags: {}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  function offAll() {
    try { if (WIN.__noTexSweep3) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_texsweep3') === 'off') return true; } catch (_) {}
    try { if (/[?&]notexsweep3\b/.test(WIN.location.search || '')) return true; } catch (_) {}
    return false;
  }
  const KEYS = ['mossy_bricks', 'deepslate_bricks', 'deepslate_tiles', 'peatbrick', 'hellbrick', 'mars_bricks', 'moon_bricks', 'road_white', 'basaltblk', 'columnar_basalt', 'mars_stone', 'moon_basalt'];
  /* never ours, whatever is added above later */
  const NEVER = /^(grass_top|grass_side|glass|CLANCOBBLE|CLANCOBBLEDAMP|furnace_|bookshelf|ench_|lazurite_ore|silver_ore|cobweb|fern|reeds|fence|railing|keep_|cave_iri|cave_pearl|cave_cream|cave_pool|cave_rose|cave_light|farmland_top|glowgrass|sandstone|moss_block|cobblestone|house_brick|stone_bricks|blackstone|gravel|heather|flowstone|hellrock|podzol_top|podzol_side|ds_cobble|darkstone|hbedrock)|^(leaves|log_|planks|mplank)|^(sand|peat|dirt|lava|magma|hmoss|stone|deepslate|mud|mossblk|soulsand|concrete|kerb)$/;
  const NAME = k => k.split('_').map(s => s[0].toUpperCase() + s.slice(1)).join('').replace('Top', '');
  const FLAG = {};
  KEYS.forEach(function (k) { if (NEVER.test(k)) return; const n = NAME(k); FLAG[k] = ['__noSw3' + n, 'nosw3' + n.toLowerCase(), 'glen_sw3' + n.toLowerCase()]; U.flags[k] = FLAG[k][0]; });
  U.keys = Object.keys(FLAG);
  function keyOff(key) {
    if (offAll()) return true;
    const f = FLAG[key]; if (!f) return true;
    try { if (WIN[f[0]]) return true; } catch (_) {}
    try { if (new RegExp('[?&]' + f[1] + '\\b').test(WIN.location.search || '')) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem(f[2]) === 'off') return true; } catch (_) {}
    return false;
  }
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const TV = /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku/i.test(ua);
  const LOW = !!((typeof touchMode !== 'undefined' && touchMode) || TV || /Android|iPhone|iPad|Mobile/i.test(ua) || (typeof PERF !== 'undefined' && PERF));
  const CAP = WIN.__isIOS ? 256 : (LOW ? 512 : 1024);
  U.size = CAP; U.low = LOW ? 1 : 0;
  if (offAll()) { U.off = 1; return; }
  const IMG = {}, BAK = new Map(), SWP = {}, SIG = {}, CHK = {}, ORIG = {};
  /* ORIG: a copy of the very first map seen per key. If another pack later copies OUR map into a fresh canvas and we
     paint that one too, its backup would be our own map; restore then uses ORIG instead. */
  function copyOf(c) { const b = document.createElement('canvas'); b.width = c.width || c.naturalWidth; b.height = c.height || c.naturalHeight; b.getContext('2d').drawImage(c, 0, 0); return b; }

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
  /* cheap check every pass; the 1 px read-back (to catch another painter drawing over our canvas) only every 4 s per key */
  function isOurs(cur, key) {
    if (!cur || cur.__tsw3 !== key) return false;
    const now = Date.now();
    if (CHK[key] && now - CHK[key] < 4000) return true;
    CHK[key] = now;
    const a = avg1(cur);
    return a != null && a === SIG[key];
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
    if (keyOff(key)) { U.skipped[key] = 1; return false; }
    const src = IMG[key]; if (!src) return false;
    const cur = current(key); if (!cur) return false;
    if (isOurs(cur, key)) return true;
    if (!LOW && !WIN.__isIOS && !ORIG[key]) { try { ORIG[key] = copyOf(cur); } catch (e) { ERR('orig', e); } }
    if (cur.getContext && (cur.width | 0) >= 8) {
      if (!LOW && !WIN.__isIOS && !BAK.has(cur)) {
        const ca = avg1(cur), mine = SIG[key] != null && ca != null && [16, 8, 0].every(function (sh) { return Math.abs(((ca >> sh) & 255) - ((SIG[key] >> sh) & 255)) <= 3; });
        const b = mine && ORIG[key] ? ORIG[key] : copyOf(cur);
        if (mine) U.copies = (U.copies || 0) + 1;
        BAK.set(cur, {w: mine && ORIG[key] ? ORIG[key].width : cur.width, h: mine && ORIG[key] ? ORIG[key].height : cur.height, px: b, k: key});
      }
      const s = Math.min(CAP, Math.max(cur.width, cur.height, 256));
      if (cur.width !== s || cur.height !== s) { cur.width = s; cur.height = s; }
      draw(cur, src, s, s);
      cur.__tsw3 = key; SIG[key] = avg1(cur); CHK[key] = Date.now();
      U.painted[key] = (U.painted[key] || 0) + 1;
      touch(key, cur);
    } else {
      const s = CAP, c = document.createElement('canvas'); c.width = c.height = s;
      draw(c, src, s, s); c.__tsw3 = key;
      SIG[key] = avg1(c); CHK[key] = Date.now();
      if (SWP[key] && SWP[key].nu) U.fights++;
      SWP[key] = {old: cur, nu: c};
      U.swapped[key] = (U.swapped[key] || 0) + 1;
      touch(key, c);
    }
    return true;
  }
  function restoreKey(key) {
    BAK.forEach(function (b, c) {
      if (c.__tsw3 !== key) return;
      try { c.width = b.w; c.height = b.h; draw(c, b.px, b.w, b.h); c.__tsw3 = 0; touch(key, c); BAK.delete(c); } catch (e) { ERR('restoreIn', e); }
    });
    if (SWP[key]) { try { const o = SWP[key].old; if (o) touch(key, o); } catch (e) { ERR('restoreSw', e); } delete SWP[key]; }
    delete SIG[key]; delete CHK[key];
  }
  function restore() {
    U.keys.forEach(restoreKey);
    try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {}
    U.on = 0; U.restored++;
  }
  function pass() {
    if (offAll()) { if (U.on) restore(); return; }
    if (!U.loaded) return;
    let any = 0;
    for (let i = 0; i < U.keys.length; i++) {
      const k = U.keys[i];
      if (keyOff(k)) { if (SIG[k] != null) { restoreKey(k); any = 1; } continue; }
      const cur = current(k);
      if (cur && !isOurs(cur, k) && (U.fights < 40)) { try { if (paint(k)) any = 1; } catch (e) { ERR('paint ' + k, e); } }
    }
    if (any) { U.on = 1; try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {} }
  }
  U.pass = pass;
  U.set = function (on) {
    try { WIN.__noTexSweep3 = on ? 0 : 1; if (WIN.localStorage) { if (on) WIN.localStorage.removeItem('glen_texsweep3'); else WIN.localStorage.setItem('glen_texsweep3', 'off'); } } catch (_) {}
    if (on) { if (!U.loaded && !U.loading) load(); pass(); } else restore();
    return U.on;
  };
  function hook(name) {
    try {
      const P = WIN[name];
      if (!P || typeof P.pass !== 'function' || P._sw1) return;
      P._sw1 = 1;
      const orig = P.pass;
      P.pass = function () { const r = orig.apply(this, arguments); try { pass(); } catch (_) {} return r; };
    } catch (_) {}
  }
  function load() {
    U.loading = 1;
    const v = (typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : 'sw1');
    let left = U.keys.length;
    U.keys.forEach(function (k) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = function () { IMG[k] = im; if (--left === 0) { U.loaded = 1; pass(); } };
      im.onerror = function () { ERR('load', k); if (--left === 0) { U.loaded = 1; pass(); } };
      im.src = 'assets/tex/' + k + '-sw3.webp?v=' + v;
    });
  }
  function boot() {
    let n = 0;
    const iv = setInterval(function () {
      try {
        const ready = typeof texDone !== 'undefined' && typeof texTotal !== 'undefined' && texDone >= texTotal && typeof texCache !== 'undefined';
        if (ready || ++n > 240) { clearInterval(iv); if (!offAll()) load(); }
      } catch (e) { ERR('boot', e); clearInterval(iv); }
    }, 250);
    setInterval(function () { try { hook('__texPolish'); hook('__texPolish2'); hook('__userTex'); pass(); } catch (e) { ERR('pass', e); } }, 1000);
  }
  try { boot(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
