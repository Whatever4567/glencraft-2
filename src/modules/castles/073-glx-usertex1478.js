
/* ===================== GLX-USERTEX1478 (v1.2.194, Visualz): Frankie Maxwell's photos
   on moss, cobblestone, house bricks, castle stone bricks, blackstone, gravel,
   dirt, heather, lava, magma, flowstone, hanging moss and hellrock.
   Each photo is made seamless (half-period roll blend), lightly graded toward the block's
   current colours so it still reads as itself, pre-sharpened with wrap-around filtering,
   and saved at 1024 px; phones and TVs load at 512 px. Written into the block's current
   canvas (wins over TEX1403 cobblestone and stone_bricks, TEX1470 house_brick and gravel,
   TEX1472 moss_block, TEX1393 dirt). Written into the current image so earlier painters cannot swap it back.
   Dirt is only the dirt block — grass_side and grass_top are never painted, so grass sides and blades do not shift.
   Lava: the photo is written into the existing lava map. GLX-C265's flowing crust (assets/flow/lava_c.jpg),
   emissive pulse and the map's UV scroll are left alone, on the same material. Magma keeps its unlit (MeshBasic) glow.
   a backup of what was there is kept. Originals stay in the game.
   A sixth photo (mossy cobblestone) is in assets/tex/mossy_cobble-1478.webp only: the game
   has no mossy cobble block (T.MOSSYCOBBLE is referenced in world gen but is never assigned,
   and every use falls back to cobble). Window.__noPhotoMossyCobble is reserved but unused;
   this patch does not add a new block. Blackstone uses the existing Blackstone block
   (T.BLACKSTONE / key blackstone) — already a 4-course brick map, no separate "blackstone
   bricks" or polished-blackstone-bricks block exists, and none is added.
   Castle stone bricks: the photo keeps its own colours. GLX-BRICK1459 is left in place but is
   marked already-done (__b1459 = 1) on this canvas so it does not retint the photo toward cobble+
   stone (that retint muddies the photo). Turning the photo off restores the previous map and lets
   BRICK1459 retint as before. NEVER touched here: CLANCOBBLE, CLANCOBBLEDAMP, all wood,
   grass and grass_side, all leaves, glass.
   Sources and grading: tools/tex-polish-source/make_usertex1478.py and SOURCES.md.
   Off (all): window.__noUserTex = 1 (or localStorage glen_usertex = 'off', or ?nousertex);
   __userTex.set(0) at runtime. Per-block: window.__noMossPhoto, __noPhotoCobble,
   __noPhotoBrick, __noPhotoStoneBrick, __noPhotoBlackstone, __noPhotoGravel, __noPhotoDirt, __noPhotoHeather,
   __noPhotoLava, __noPhotoMagma, __noPhotoFlowstone, __noPhotoHangMoss, __noPhotoHellrock
   (or glen_* / ?no… matching the names). ===================== */
(function userTex1478(WIN) {
  const U = WIN.__userTex = {on: 0, err: null, loaded: 0, painted: {}, swapped: {}, restored: 0, size: 0, keys: [], fights: 0, skipped: {}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  function offAll() {
    try { if (WIN.__noUserTex || WIN.__noUserTex1478) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_usertex') === 'off') return true; } catch (_) {}
    try { if (/[?&]nousertex\b/.test(WIN.location.search || '')) return true; } catch (_) {}
    return false;
  }
  /* sub-flags: [window, query, localStorage] */
  const FLAG = {
    moss_block: ['__noMossPhoto', 'nomossphoto', 'glen_mossphoto'],
    cobblestone: ['__noPhotoCobble', 'nophotocobble', 'glen_photocobble'],
    house_brick: ['__noPhotoBrick', 'nophotobrick', 'glen_photobrick'],
    stone_bricks: ['__noPhotoStoneBrick', 'nophotostonebrick', 'glen_photostonebrick'],
    blackstone: ['__noPhotoBlackstone', 'nophotoblackstone', 'glen_photoblackstone'],
    gravel: ['__noPhotoGravel', 'nophotogravel', 'glen_photogravel'],
    dirt: ['__noPhotoDirt', 'nophotodirt', 'glen_photodirt'],
    heather: ['__noPhotoHeather', 'nophotoheather', 'glen_photoheather'],
    lava: ['__noPhotoLava', 'nophotolava', 'glen_photolava'],
    magma: ['__noPhotoMagma', 'nophotomagma', 'glen_photomagma'],
    flowstone: ['__noPhotoFlowstone', 'nophotoflowstone', 'glen_photoflowstone'],
    hmoss: ['__noPhotoHangMoss', 'nophotohangmoss', 'glen_photohangmoss'],
    hellrock: ['__noPhotoHellrock', 'nophotohellrock', 'glen_photohellrock']
  };
  function keyOff(key) {
    if (offAll()) return true;
    const f = FLAG[key]; if (!f) return false;
    try { if (WIN[f[0]]) return true; } catch (_) {}
    try { if (new RegExp('[?&]' + f[1] + '\\b').test(WIN.location.search || '')) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem(f[2]) === 'off') return true; } catch (_) {}
    return false;
  }
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const TV = /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku/i.test(ua);
  const LOW = !!((typeof touchMode !== 'undefined' && touchMode) || TV || /Android|iPhone|iPad|Mobile/i.test(ua));
  const CAP = WIN.__isIOS ? 256 : (LOW ? 512 : 1024);
  U.size = CAP; U.low = LOW ? 1 : 0;
  const FILE = {moss_block: 'moss_block', cobblestone: 'cobblestone', house_brick: 'house_brick', stone_bricks: 'stone_bricks', blackstone: 'blackstone', gravel: 'gravel', dirt: 'dirt', heather: 'heather', lava: 'lava', magma: 'magma', flowstone: 'flowstone', hmoss: 'hmoss', hellrock: 'hellrock'};
  /* never ours, whatever is added above later (castle brick, clan cobble, wood, grass, leaves, glass) */
  const NEVER = /^(grass_top|grass_side|glass|CLANCOBBLE|CLANCOBBLEDAMP)$|^(leaves|log_|planks)/;
  Object.keys(FILE).forEach(function (k) { if (NEVER.test(k)) delete FILE[k]; });
  U.keys = Object.keys(FILE);
  if (offAll()) { U.off = 1; return; }
  const IMG = {};
  const BAK = new Map();
  const SWP = {};
  const SIG = {};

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
  function isOurs(cur, key) {
    if (!cur || cur.__tp1478 !== key) return false;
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
    const src = IMG[FILE[key]]; if (!src) return false;
    let cur = current(key); if (!cur) return false;
    if (isOurs(cur, key)) return true;
    if (cur.getContext && (cur.width | 0) >= 8) {
      if (!LOW && !WIN.__isIOS && !BAK.has(cur)) {
        const b = document.createElement('canvas'); b.width = cur.width; b.height = cur.height;
        b.getContext('2d').drawImage(cur, 0, 0);
        BAK.set(cur, {w: cur.width, h: cur.height, px: b, b1459: cur.__b1459 ? 1 : 0, k: key});
      }
      const s = Math.min(CAP, Math.max(cur.width, cur.height));
      if (cur.width !== s || cur.height !== s) { cur.width = s; cur.height = s; }
      draw(cur, src, s, s);
      cur.__tp1478 = key;
      /* keep the photo's colours: tell GLX-BRICK1459 this canvas is already handled so it
         does not retint stone_bricks toward cobble+stone (that retint muddies the photo). */
      if (key === 'stone_bricks') cur.__b1459 = 1;
      SIG[key] = avg1(cur);
      U.painted[key] = (U.painted[key] || 0) + 1;
      touch(key, cur);
    } else {
      const s = CAP, c = document.createElement('canvas'); c.width = c.height = s;
      draw(c, src, s, s); c.__tp1478 = key;
      if (key === 'stone_bricks') c.__b1459 = 1;
      SIG[key] = avg1(c);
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
        const key = c.__tp1478;
        c.width = b.w; c.height = b.h; draw(c, b.px, b.w, b.h);
        c.__tp1478 = 0; c.__b1459 = b.b1459;
        if (key) touch(key, c);
      } catch (e) { ERR('restoreIn', e); }
    });
    BAK.clear();
    for (const key in SWP) { try { const o = SWP[key].old; if (o) touch(key, o); } catch (e) { ERR('restoreSw', e); } }
    for (const key in SWP) delete SWP[key];
    for (const key in SIG) delete SIG[key];
    try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {}
    U.on = 0; U.restored++;
  }
  function pass() {
    if (offAll()) { if (U.on) restore(); return; }
    if (!U.loaded) return;
    let any = 0;
    for (let i = 0; i < U.keys.length; i++) {
      const k = U.keys[i];
      if (keyOff(k)) continue;
      const cur = current(k);
      if (cur && !isOurs(cur, k) && (U.fights < 40)) { try { if (paint(k)) any = 1; } catch (e) { ERR('paint ' + k, e); } }
    }
    if (any) { U.on = 1; try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {} }
  }
  U.pass = pass;
  U.set = function (on) {
    try { WIN.__noUserTex = on ? 0 : 1; if (WIN.localStorage) { if (on) WIN.localStorage.removeItem('glen_usertex'); else WIN.localStorage.setItem('glen_usertex', 'off'); } } catch (_) {}
    if (on) pass(); else restore();
    return U.on;
  };
  function hook(name) {
    try {
      const P = WIN[name];
      if (!P || typeof P.pass !== 'function' || P._u1478) return;
      P._u1478 = 1;
      const orig = P.pass;
      P.pass = function () {
        const r = orig.apply(this, arguments);
        try { pass(); } catch (_) {}
        return r;
      };
    } catch (_) {}
  }
  function load() {
    const v = (typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '1478');
    const files = Array.from(new Set(Object.values(FILE)));
    let left = files.length;
    files.forEach(function (f) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = function () { IMG[f] = im; if (--left === 0) { U.loaded = 1; pass(); } };
      im.onerror = function () { ERR('load', f); if (--left === 0) { U.loaded = 1; pass(); } };
      im.src = 'assets/tex/' + f + '-1478.webp?v=' + v;
    });
  }
  function boot() {
    let n = 0;
    const iv = setInterval(function () {
      try {
        hook('__texPolish');
        hook('__texPolish2');
        const ready = typeof texDone !== 'undefined' && typeof texTotal !== 'undefined' && texDone >= texTotal && typeof texCache !== 'undefined';
        if (ready || ++n > 240) { clearInterval(iv); if (!offAll()) load(); }
      } catch (e) { ERR('boot', e); clearInterval(iv); }
    }, 250);
    setInterval(function () { try { pass(); hook('__texPolish'); hook('__texPolish2'); } catch (e) { ERR('pass', e); } }, 500);
  }
  try { boot(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
