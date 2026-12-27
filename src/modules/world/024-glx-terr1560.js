
/* ===================== GLX-TERR1560 (v1.2.260, t1560): open land and living plants on a New world.
   1) New and Reset survival worlds use the classic UK-map land again (the open spawn glen by the river
      with the village, woods per biome and the castles at the map edges) instead of the 2x sculpted
      Highlands, which handed control before its woods and plants were built (trees appeared a minute
      later, leaves were written after the chunks had meshed) and dropped the player on bare stone peaks.
      Saved 2x worlds still load as they are. The 2x land: window.__newTerrain1560 = 1 or ?newterrain1560.
      Off (whole patch): window.__noTerr1560 = 1.
   2) The breakable plant pass (GLX-FOL1464: grass, two-block grass, wildflowers, heather thistles,
      ferns under pine, reeds by alder) runs as soon as the world is playable, not ~90 s later.
   3) Real tall grass blocks use the photo grass from the grass block's turf (the texture the visual
      3D grass used), painted into the crossed-quad plant picture, one shared material. The visual
      fade-in grass layers (GRASS1435 overlay and C81 tufts) stay off for the whole session.
      Off: window.__noGrassTex1560 = 1.
   Approach: Minecraft-style decoration at generation (features placed before the player enters), and
   crossed-quad plants sharing one material per chunk, as before. Old code is untouched.
   ===================== */
(function terr1560(WIN) {
  const U = WIN.__terr1560 = {err: null, on: 0, land: 'classic', asked: 0, fol: null, folMs: 0, tex: 0, c81: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 240); };
  if (WIN.__noTerr1560) { U.err = 'flag'; return; }
  let NEWT = false;
  try { NEWT = !!WIN.__newTerrain1560 || /(?:\?|&)newterrain1560\b/.test(location.search || ''); } catch (_) {}
  U.on = 1;

  /* ---- 1) classic land for new worlds ---- */
  if (NEWT) U.land = '2x';
  else {
    try {
      const V = WIN.__v1308;
      if (V) {
        let raw = V.want;
        Object.defineProperty(V, 'want', {
          configurable: true, enumerable: true,
          get() { return 0; },
          set(v) { raw = v; if (v) U.asked++; }
        });
        V.wantRaw = () => raw;
      } else U.err = 'no v1308';
    } catch (e) { ERR('want', e); }
  }

  /* ---- 2) plants as soon as the world is playable ---- */
  try {
    let seen = 0;
    const iv = setInterval(() => {
      try {
        const F = WIN.__fol1464;
        if (!F || typeof F.decorate !== 'function') return;
        const st = typeof started !== 'undefined' && started;
        const ld = typeof screen !== 'undefined' && screen === 'loading';
        if (!st || ld) { seen = 0; return; }
        if (F.done || (typeof DIM !== 'undefined' && DIM && DIM.cur)) return;
        if (WIN.__glenLoad && (__glenLoad.held || __glenLoad._softHold)) return;
        if (++seen < 2) return;
        const t0 = performance.now();
        F.decorate('t1560');
        U.folMs = Math.round(performance.now() - t0);
        U.fol = {done: F.done, plants: F.plants, trees: F.trees, why: F.why};
      } catch (e) { ERR('fol', e); }
    }, 150);
  } catch (e) { ERR('fol0', e); }

  /* ---- 3) photo grass on the real tall grass blocks; visual grass layers stay off ---- */
  try {
    setInterval(() => {
      try {
        if (WIN.__noGrass1435 === 0) return;
        const im = WIN.__c81tuft;
        if (im && im.visible) { im.visible = false; try { im.layers.set(30); } catch (_) {} U.c81++; }
      } catch (_) {}
    }, 1000);
  } catch (e) { ERR('c81', e); }

  if (!WIN.__noGrassTex1560 && typeof THREE !== 'undefined') {
    const S = 256;
    function paint(side) {
      const w = side.width || side.naturalWidth, h = side.height || side.naturalHeight;
      if (!(w > 8 && h > 8)) return null;
      const sc = document.createElement('canvas'); sc.width = w; sc.height = h;
      const sg = sc.getContext('2d'); sg.drawImage(side, 0, 0);
      const d = sg.getImageData(0, 0, w, h).data;
      /* the green photo fringe at the top of the grass block side (same cut as GRASS1435) */
      let cut = (h * 0.3) | 0;
      for (let y = (h * 0.08) | 0; y < h; y++) { let gr = 0, n = 0; for (let x = 0; x < w; x += 4) { const o = (y * w + x) * 4; gr += d[o + 1] - d[o]; n++; } if (n && gr / n < 10) { cut = y; break; } }
      cut = Math.max(8, Math.min(cut, (h * 0.4) | 0));
      let R = 0, G = 0, B = 0, n = 0;
      for (let y = 0; y < cut; y += 2) for (let x = 0; x < w; x += 3) { const o = (y * w + x) * 4; if (d[o + 1] - d[o] >= 12) { R += d[o]; G += d[o + 1]; B += d[o + 2]; n++; } }
      const avg = n ? [R / n | 0, G / n | 0, Math.min(B / n, G / n * 0.6) | 0] : [86, 132, 52];
      U.avg = avg;
      /* fringe stretched tall so its photo blades run along each painted blade */
      const pc = document.createElement('canvas'); pc.width = 48; pc.height = S;
      const pg = pc.getContext('2d'); pg.fillStyle = `rgb(${avg[0]},${avg[1]},${avg[2]})`; pg.fillRect(0, 0, 48, S);
      pg.globalAlpha = 0.9; pg.drawImage(sc, 0, 0, w, cut, 0, 0, 48, S);
      const c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d');
      let sd = 1560; const Rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const pat = g.createPattern(pc, 'repeat');
      const NB = 30;
      for (let i = 0; i < NB; i++) {
        const back = i < NB * 0.45;
        const x0 = S * (0.1 + Rn() * 0.8), hg = S * (back ? 0.5 + Rn() * 0.45 : 0.4 + Rn() * 0.5), bend = (Rn() - 0.5) * S * 0.32, bw = 6 + Rn() * 7;
        g.save();
        g.beginPath();
        g.moveTo(x0 - bw / 2, S);
        g.quadraticCurveTo(x0 - bw * 0.35 + bend * 0.25, S - hg * 0.55, x0 + bend, S - hg);
        g.quadraticCurveTo(x0 + bw * 0.35 + bend * 0.25, S - hg * 0.55, x0 + bw / 2, S);
        g.closePath();
        g.translate(Rn() * 48, 0);
        g.fillStyle = pat; g.fill();
        g.restore();
        /* shade: darker roots and back blades, lit tips */
        g.save(); g.globalCompositeOperation = 'source-atop';
        const gr = g.createLinearGradient(0, S, 0, S - hg);
        gr.addColorStop(0, back ? 'rgba(10,22,6,0.32)' : 'rgba(14,28,8,0.22)');
        gr.addColorStop(0.55, back ? 'rgba(10,22,6,0.18)' : 'rgba(0,0,0,0)');
        gr.addColorStop(1, 'rgba(235,245,170,0.16)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x0 - bw / 2, S);
        g.quadraticCurveTo(x0 - bw * 0.35 + bend * 0.25, S - hg * 0.55, x0 + bend, S - hg);
        g.quadraticCurveTo(x0 + bw * 0.35 + bend * 0.25, S - hg * 0.55, x0 + bw / 2, S);
        g.closePath(); g.fill();
        g.restore();
      }
      /* hard alpha so alphaTest never shows a halo */
      const id = g.getImageData(0, 0, S, S), a = id.data;
      for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
      /* the plant material is tinted per biome (C80), so lift the photo greens to a light base like the
         original tuft picture; otherwise the tint darkens them to near black */
      let sg2 = 0, sn = 0; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { sg2 += a[i + 1]; sn++; }
      const kk = sn ? Math.min(3, 205 / Math.max(1, sg2 / sn)) : 1; U.lift = +kk.toFixed(2);
      for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { a[i] = Math.min(255, a[i] * kk * 1.04); a[i + 1] = Math.min(255, a[i + 1] * kk); a[i + 2] = Math.min(255, a[i + 2] * kk * 1.25); }
      g.putImageData(id, 0, 0);
      return c;
    }
    let tries = 0;
    const iv = setInterval(() => {
      try {
        if (++tries > 600) { clearInterval(iv); return; }
        const M = (typeof PLANT_MATS !== 'undefined' && typeof T !== 'undefined') ? PLANT_MATS[T.TALLGRASS] : null;
        const side = (typeof texImg !== 'undefined' && texImg && texImg.grass_side) || null;
        if (!M || !M.map || !M.map.image || !side || side.complete === false) return;
        const iw = M.map.image.width || 0; if (!(iw > 8)) return;
        const cv = paint(side); if (!cv) return;
        const t = M.map.clone(); t.image = cv; t.needsUpdate = true;
        t.__t1560 = 1;
        M.map = t; M.needsUpdate = true;     /* C149 rebuilds its plant atlas from this as tile 0 */
        U.tex = 1; U.texAt = Math.round(performance.now());
        clearInterval(iv);
      } catch (e) { ERR('tex', e); clearInterval(iv); }
    }, 500);
  }
})(typeof window !== 'undefined' ? window : this);
