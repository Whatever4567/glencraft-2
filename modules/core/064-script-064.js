
/* ===================== GLX-GRASS1434 (t1434): the grass block's TOP face uses the same green turf already
   visible on its sides (moss and blades), tiled seamlessly, with no dirt strip. The side texture is left
   alone. Older grass_top maps (including TEX1393) are kept and can be restored. Off: window.__noGrass1434 = 1. ===================== */
(function grass1434(WIN) {
  const U = WIN.__grass1434 = {err: null, on: 0, applied: 0, w: 0, band: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  if (WIN.__noGrass1434) { U.err = 'flag'; return; }

  function srcCanvas() {
    const im = (typeof texImg !== 'undefined' && texImg && texImg.grass_side) ||
      (typeof texCache !== 'undefined' && texCache.grass_side && texCache.grass_side.image);
    if (!im) return null;
    if (im.getContext) return im;
    const c = document.createElement('canvas');
    c.width = im.width || im.naturalWidth; c.height = im.height || im.naturalHeight;
    if (!c.width) return null;
    c.getContext('2d').drawImage(im, 0, 0);
    return c;
  }

  function greenBand(side) {
    const w = side.width, h = side.height, g = side.getContext('2d');
    const row = g.getImageData(0, 0, w, h).data;
    let cut = h;
    for (let y = 0; y < h; y++) {
      let gr = 0, n = 0;
      for (let x = 0; x < w; x += 4) {
        const o = (y * w + x) * 4;
        gr += row[o + 1] - row[o]; n++;
      }
      if (n && gr / n < 6) { cut = y; break; }
    }
    const y0 = Math.max(2, (h * 0.01) | 0);
    const y1 = Math.max(y0 + 8, Math.min(cut - 8, (h * 0.22) | 0));
    U.band = y1 - y0;
    const c = document.createElement('canvas');
    c.width = w; c.height = Math.max(8, y1 - y0);
    c.getContext('2d').drawImage(side, 0, y0, w, y1 - y0, 0, 0, w, y1 - y0);
    return c;
  }

  function makeTop(band) {
    const S = 512, P = 96, rnd = (function (s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })(1434);
    const out = document.createElement('canvas'); out.width = out.height = S;
    const g = out.getContext('2d');
    /* average fill so holes never show dirt */
    const sctx = band.getContext('2d'), bd = sctx.getImageData(0, 0, band.width, band.height).data;
    let r = 0, gv = 0, b = 0, n = 0;
    for (let i = 0; i < bd.length; i += 16) {
      if (bd[i + 1] - bd[i] >= 8) { r += bd[i]; gv += bd[i + 1]; b += bd[i + 2]; n++; }
    }
    g.fillStyle = n ? 'rgb(' + ((r / n) | 0) + ',' + ((gv / n) | 0) + ',' + ((b / n) | 0) + ')' : '#4f9a32';
    g.fillRect(0, 0, S, S);
    const bw = band.width, bh = band.height;
    /* tile the side turf first so no flat holes show through the patches */
    try {
      const pat = g.createPattern(band, 'repeat');
      if (pat) { g.fillStyle = pat; g.fillRect(0, 0, S, S); }
      else { for (let y = 0; y < S; y += Math.max(1, bh)) for (let x = 0; x < S; x += Math.max(1, bw)) g.drawImage(band, x, y); }
    } catch (_) {
      for (let y = 0; y < S; y += Math.max(1, bh)) for (let x = 0; x < S; x += Math.max(1, bw)) g.drawImage(band, x, y);
    }
    const patch = document.createElement('canvas'); patch.width = patch.height = P;
    const pg = patch.getContext('2d');
    const t = document.createElement('canvas'); t.width = t.height = P;
    const tg = t.getContext('2d');
    for (let i = 0; i < 320; i++) {
      const sx = (rnd() * Math.max(1, bw - P)) | 0;
      const sy = (rnd() * Math.max(1, bh - P)) | 0;
      pg.clearRect(0, 0, P, P);
      pg.drawImage(band, sx, sy, P, P, 0, 0, P, P);
      const rot = ((rnd() * 4) | 0) * 90;
      if (rot) {
        tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, P, P);
        tg.translate(P / 2, P / 2); tg.rotate(rot * Math.PI / 180); tg.drawImage(patch, -P / 2, -P / 2);
        pg.clearRect(0, 0, P, P); pg.drawImage(t, 0, 0);
      }
      const dx = (rnd() * (S + P) - P / 2) | 0;
      const dy = (rnd() * (S + P) - P / 2) | 0;
      g.save();
      g.beginPath(); g.arc(dx + P / 2, dy + P / 2, P * 0.42, 0, Math.PI * 2); g.clip();
      g.globalAlpha = 0.85;
      g.drawImage(patch, dx, dy);
      g.restore();
    }
    patch.width = patch.height = t.width = t.height = 0;
    /* wrap-blend seams */
    const W = 32, img = g.getImageData(0, 0, S, S), p = img.data;
    const mix = (a, b, t) => (a + (b - a) * t) | 0;
    for (let i = 0; i < W; i++) {
      const t = i / W, a = t * t * (3 - 2 * t);
      for (let y = 0; y < S; y++) {
        const o1 = (y * S + i) * 4, o2 = (y * S + (S - W + i)) * 4;
        for (let k = 0; k < 3; k++) {
          const l = p[o1 + k], r = p[o2 + k];
          p[o1 + k] = mix(l, r, a); p[o2 + k] = mix(r, l, a);
        }
      }
      for (let x = 0; x < S; x++) {
        const o1 = (i * S + x) * 4, o2 = ((S - W + i) * S + x) * 4;
        for (let k = 0; k < 3; k++) {
          const u = p[o1 + k], d = p[o2 + k];
          p[o1 + k] = mix(u, d, a); p[o2 + k] = mix(d, u, a);
        }
      }
    }
    g.putImageData(img, 0, 0);
    U.w = S;
    return out;
  }

  function applyKey(canvas) {
    const key = 'grass_top';
    try {
      if (typeof texCache !== 'undefined' && texCache[key]) {
        texCache[key].image = canvas; texCache[key].needsUpdate = true;
        texCache[key].wrapS = texCache[key].wrapT = THREE.RepeatWrapping;
      }
    } catch (_) {}
    try { if (typeof texImg !== 'undefined') texImg[key] = canvas; } catch (_) {}
    try {
      if (typeof matCache !== 'undefined' && matCache[key] && matCache[key].map) {
        matCache[key].map.image = canvas; matCache[key].map.needsUpdate = true;
      }
    } catch (_) {}
    try {
      const s = document.createElement('canvas'); s.width = s.height = 1;
      const cg = s.getContext('2d'); cg.drawImage(canvas, 0, 0, 1, 1);
      const d = cg.getImageData(0, 0, 1, 1).data;
      if (typeof AVG !== 'undefined') AVG[key] = (d[0] << 16) | (d[1] << 8) | d[2];
    } catch (_) {}
    try { if (WIN.__TA && __TA.flush) __TA.flush(); } catch (_) {}
    try { if (typeof dirtyAll !== 'undefined') dirtyAll = true; } catch (_) {}
  }

  function run() {
    if (WIN.__noGrass1434) return false;
    const side = srcCanvas();
    if (!side || side.width < 16) return false;
    try {
      const top = makeTop(greenBand(side));
      applyKey(top);
      U.on = 1; U.applied++;
      return true;
    } catch (e) { ERR('run', e); return false; }
  }

  function boot() {
    let n = 0;
    const go = () => {
      if (WIN.__noGrass1434) return true;
      const ready = typeof texImg !== 'undefined' && texImg && texImg.grass_side;
      if (!ready) return false;
      run();
      /* TEX1393 may apply later; do one follow-up so this top stays in place. */
      setTimeout(run, 2500);
      return true;
    };
    if (!go()) {
      const iv = setInterval(() => { if (go() || ++n > 200) clearInterval(iv); }, 200);
    }
  }
  try { boot(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
