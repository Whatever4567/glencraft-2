
/* ===================== GLX-BRICK1459 (t1459): castle stone brick shade match. The stone brick
   texture is gently retinted and its shade/contrast eased towards the castles' own stone (cobble and
   stone, measured from the loaded textures), so brick courses no longer read as a separate, lighter /
   tinted material on the clan, skeleton and black castles. The pattern and detail are kept (per-pixel
   offset + mild contrast scale only). The original image is kept and restored when off.
   Off: window.__noBrick1459 = 1 (or __brick1459.set(0) at runtime). ===================== */
(function brick1459(WIN) {
  const U = WIN.__brick1459 = {err: null, on: 0, applied: 0, old: null, nu: null, tgt: null, k: 1, A: 0.6};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  const KEY = 'stone_bricks';

  function toCanvas(im) {
    if (!im) return null;
    if (im.getContext) return im;
    const c = document.createElement('canvas');
    c.width = im.width || im.naturalWidth; c.height = im.height || im.naturalHeight;
    if (!c.width) return null;
    c.getContext('2d').drawImage(im, 0, 0);
    return c;
  }
  function img(key) {
    return (typeof texImg !== 'undefined' && texImg && texImg[key]) ||
      (typeof texCache !== 'undefined' && texCache[key] && texCache[key].image) || null;
  }
  function stats(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let r = 0, g = 0, b = 0, l = 0, l2 = 0, n = 0;
    for (let i = 0; i < d.length; i += 8) {
      const L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      r += d[i]; g += d[i + 1]; b += d[i + 2]; l += L; l2 += L * L; n++;
    }
    r /= n; g /= n; b /= n; l /= n;
    return {r: r, g: g, b: b, l: l, sd: Math.sqrt(Math.max(0, l2 / n - l * l))};
  }
  const rgb = (s) => [Math.round(s.r), Math.round(s.g), Math.round(s.b)];

  function build(src) {
    const parts = [['cobblestone', 0.5], ['stone', 0.5]];
    let t = {r: 0, g: 0, b: 0, l: 0, sd: 0}, w = 0;
    for (const [k, wt] of parts) {
      const c = toCanvas(img(k)); if (!c || c.width < 8) continue;
      const s = stats(c); for (const q in t) t[q] += s[q] * wt; w += wt;
    }
    /* fallback: the castle stone measured in-game / reference video (neutral, faintly warm grey) */
    if (!w) t = {r: 112, g: 108, b: 104, l: 109, sd: 30}; else for (const q in t) t[q] /= w;
    const o = stats(src), A = U.A;
    const m = [o.r + (t.r - o.r) * A, o.g + (t.g - o.g) * A, o.b + (t.b - o.b) * A];
    const k = Math.max(0.88, Math.min(1.12, 1 + ((t.sd / Math.max(1, o.sd)) - 1) * 0.35));
    const out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
    const g = out.getContext('2d'); g.drawImage(src, 0, 0);
    const id = g.getImageData(0, 0, out.width, out.height), p = id.data, om = [o.r, o.g, o.b];
    for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c++) {
      const v = (p[i + c] - om[c]) * k + m[c];
      p[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    g.putImageData(id, 0, 0);
    U.old = rgb(o); U.tgt = rgb(t); U.k = +k.toFixed(3); U.nu = rgb(stats(out));
    U.oldSd = +o.sd.toFixed(1); U.tgtSd = +t.sd.toFixed(1);
    return out;
  }

  /* every map / cache entry that shows stone brick (chunks and the texture array read BLOCK_MATS) */
  function maps() {
    const ts = new Set();
    try { if (typeof texCache !== 'undefined' && texCache[KEY]) ts.add(texCache[KEY]); } catch (_) {}
    try { if (typeof matCache !== 'undefined' && matCache[KEY] && matCache[KEY].map) ts.add(matCache[KEY].map); } catch (_) {}
    try {
      if (typeof BLOCK_MATS !== 'undefined' && typeof T !== 'undefined') {
        [].concat(BLOCK_MATS[T.STONEBRICK] || []).forEach(function (m) { if (m && m.map) ts.add(m.map); });
      }
    } catch (_) {}
    return ts;
  }
  function curImg() {
    let im = null;
    try { const bm = typeof BLOCK_MATS !== 'undefined' && typeof T !== 'undefined' && [].concat(BLOCK_MATS[T.STONEBRICK] || [])[0]; if (bm && bm.map) im = bm.map.image; } catch (_) {}
    return im || img(KEY);
  }
  function touch(canvas) {
    try { if (typeof texImg !== 'undefined' && canvas) texImg[KEY] = canvas; } catch (_) {}
    maps().forEach(function (t) { if (canvas && t.image !== canvas) t.image = canvas; t.needsUpdate = true; });
    try {
      const s = document.createElement('canvas'); s.width = s.height = 1;
      const cg = s.getContext('2d'); cg.drawImage(canvas, 0, 0, 1, 1);
      const d = cg.getImageData(0, 0, 1, 1).data;
      if (typeof AVG !== 'undefined') AVG[KEY] = (d[0] << 16) | (d[1] << 8) | d[2];
    } catch (_) {}
    try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {}
  }
  /* Later packs (TEX1403, the brick painter) keep re-asserting their own brick canvas, so the
     retint is written INTO that canvas (a backup of its pixels is kept for off), which avoids a
     swap fight. A plain image is copied to a canvas first. */
  const BAK = new WeakMap(); let last = null;
  function run() {
    if (WIN.__noBrick1459) return false;
    try {
      let cur = curImg();
      if (!cur) return false;
      if (cur.__b1459) return true;
      if (!cur.getContext) { const c = toCanvas(cur); if (!c || c.width < 8) return false; cur = c; }
      if (cur.width < 8) return false;
      const g = cur.getContext('2d');
      const bak = document.createElement('canvas'); bak.width = cur.width; bak.height = cur.height;
      bak.getContext('2d').drawImage(cur, 0, 0); BAK.set(cur, bak);
      const out = build(bak);
      g.globalCompositeOperation = 'copy'; g.drawImage(out, 0, 0); g.globalCompositeOperation = 'source-over';
      cur.__b1459 = 1; last = cur;
      touch(cur); U.on = 1; U.applied++;
      return true;
    } catch (e) { ERR('run', e); return false; }
  }
  function undo() {
    try {
      const c = last, bak = c && BAK.get(c);
      if (!bak) return;
      const g = c.getContext('2d');
      g.globalCompositeOperation = 'copy'; g.drawImage(bak, 0, 0); g.globalCompositeOperation = 'source-over';
      c.__b1459 = 0; touch(c); U.on = 0;
    } catch (e) { ERR('undo', e); }
  }
  U.set = function (on) {
    WIN.__noBrick1459 = on ? 0 : 1;
    if (on) run(); else undo();
    return U.on;
  };
  if (WIN.__noBrick1459) { U.err = 'flag'; }
  function boot() {
    /* cheap watchdog: one property check per second; retints only when a new brick image appears */
    setInterval(function () {
      if (WIN.__noBrick1459) { if (U.on) undo(); return; }
      if (!img(KEY) || !img('cobblestone')) return;
      const c = curImg(); if (c && !c.__b1459) run();
    }, 1000);
  }
  try { boot(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
