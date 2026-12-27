
/* GLX-MAPTP (v1.2.290): map marker teleport. On the full-screen map, tap / click a spot (without dragging) to drop or move a
   marker pin; Teleport and Clear buttons appear. Teleport puts you on the safe surface at that (x, z) and closes the map.
   Off switch: window.__noMapTp = 1. The pause-menu Teleport list (spawn, Agartha, friends, builds) is unchanged. */
(function mapTp(WIN) {
  const U = WIN.__mapTp = {err: null, marker: null, placed: 0, tps: 0, last: null};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const off = () => !!WIN.__noMapTp;
  const M7 = () => WIN.__map1357;
  let pin = null, bar = null, lbl = null, built = 0;

  /* ---- chart <-> world ---- */
  let grid = null, gridKey = '';
  function buildGrid() {
    const M = WIN.__map1317; if (!M || !M.worldToCanvas) return null;
    const key = W + 'x' + D; if (grid && gridKey === key) return grid;
    const tw = M.tw || 746, th = M.th || 1024;
    const fast340 = !WIN.__noMapFix340;
    const step = fast340 ? Math.max(12, Math.round(W / 64)) : Math.max(4, Math.round(W / 220)), pts = [];
    // v1.2.340: stay strictly inside playable world [2..W-2, 2..D-2] so clamped out-of-bounds chart edges never hijack taps (~4k pts, <3ms)
    const x0 = fast340 ? 2 : -Math.round(W * 1.5), x1 = fast340 ? W - 2 : W + Math.round(W * 1.5);
    const z0 = fast340 ? 2 : -Math.round(W * 1.5), z1 = fast340 ? D - 2 : D + Math.round(W * 1.5);
    for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) {
      let q = null; try { q = M.worldToCanvas(x + 0.5, z + 0.5); } catch (_) {}
      if (q) pts.push(q[0] / tw, q[1] / th, x + 0.5, z + 0.5);
    }
    grid = {pts, step, tw, th}; gridKey = key; return grid;
  }
  function chartToWorld(u, v) {
    const G = buildGrid(); if (!G) return null; const P0 = G.pts; let bi = -1, bd = Infinity;
    for (let i = 0; i < P0.length; i += 4) { const du = P0[i] - u, dv = P0[i + 1] - v, d = du * du + dv * dv; if (d < bd) { bd = d; bi = i; } }
    if (bi < 0) return null;
    let bx = P0[bi + 2], bz = P0[bi + 3], best = bd;
    const M = WIN.__map1317;
    for (let s = G.step / 2; s >= 0.5; s /= 2) {
      let moved = true, guard = 0;
      while (moved && guard++ < 12) { moved = false;
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue;
          const x = bx + dx * s, z = bz + dz * s; if (!WIN.__noMapFix340 && (x < 1 || z < 1 || x > W - 1 || z > D - 1)) continue; let q = null; try { q = M.worldToCanvas(x, z); } catch (_) {}
          if (!q) continue; const du = q[0] / G.tw - u, dv = q[1] / G.th - v, d = du * du + dv * dv;
          if (d < best) { best = d; bx = x; bz = z; moved = true; } } }
    }
    return [bx, bz, Math.sqrt(best)];
  }
  U.chartToWorld = chartToWorld;
  function worldToChart(x, z) { try { const M = WIN.__map1317, q = M.worldToCanvas(x, z); return q ? [q[0] / (M.tw || 746), q[1] / (M.th || 1024)] : null; } catch (_) { return null; } }

  /* ---- screen <-> chart ---- */
  function screenToChart(sx, sy) {
    const m = M7(); if (!m || !m.open) return null;
    const F = m.fast, vw = WIN.innerWidth, vh = WIN.innerHeight;
    if (F && F.layer && F.layer.style.display !== 'none' && !WIN.__noMap1367) {
      const W0 = F.base ? F.base.width : 1200, H0 = F.base ? F.base.height : 1648, sc = Math.min((vw - 16) / W0, (vh - 16) / H0) * F.cur.z;
      return [(sx - (vw / 2 - F.cur.cx * W0 * sc)) / (W0 * sc), (sy - (vh / 2 - F.cur.cy * H0 * sc)) / (H0 * sc)];
    }
    return null;
  }
  function chartToScreen(u, v) {
    const m = M7(), F = m && m.fast, vw = WIN.innerWidth, vh = WIN.innerHeight;
    if (!(F && F.layer && F.layer.style.display !== 'none' && !WIN.__noMap1367)) return null;
    const W0 = F.base ? F.base.width : 1200, H0 = F.base ? F.base.height : 1648, sc = Math.min((vw - 16) / W0, (vh - 16) / H0) * F.cur.z;
    return [vw / 2 - F.cur.cx * W0 * sc + u * W0 * sc, vh / 2 - F.cur.cy * H0 * sc + v * H0 * sc];
  }

  /* ---- safe surface ---- */
  function colTop(x, z) {   // highest solid block that is not leaves/logs/plants, with room above; water counts as a floor to swim from
    const g = (typeof LEAFY !== 'undefined') ? LEAFY : null, lg = (typeof LOGGY !== 'undefined') ? LOGGY : null, pl = (typeof PLANT !== 'undefined') ? PLANT : null;
    let water = -1;
    for (let y = H - 2; y >= 1; y--) { const b = getB(x, y, z);
      if (b === T.AIR) continue;
      if (b === T.WATER) { if (water < 0) water = y; continue; }
      if ((g && g[b]) || (lg && lg[b]) || (pl && pl[b])) continue;
      if (b === T.LAVA) return {y: -1, lava: 1};
      return {y: y + 1, water: water > y ? water : -1};
    }
    return {y: water >= 0 ? water + 1 : -1, water};
  }
  function safeSpot(x, z) {
    const ok = (a, b) => a >= 1 && b >= 1 && a < W - 1 && b < D - 1;
    const bx = Math.floor(x), bz = Math.floor(z);
    for (let r = 0; r <= 12; r += (r < 4 ? 1 : 2)) for (let a = 0; a < (r ? 12 : 1); a++) {
      const px = Math.round(bx + Math.cos(a * Math.PI / 6) * r), pz = Math.round(bz + Math.sin(a * Math.PI / 6) * r);
      if (!ok(px, pz)) continue;
      const c = colTop(px, pz); if (c.lava || c.y < 1 || c.y > H - 3) continue;
      if (c.water >= 0) continue;   // prefer dry land nearby
      const up1 = getB(px, c.y, pz), up2 = getB(px, c.y + 1, pz);
      if (up1 !== T.AIR || up2 !== T.AIR) continue;
      return [px + 0.5, c.y, pz + 0.5, 0];
    }
    // all water / nothing dry: stand on the water surface (or sea level)
    const c = colTop(bx, bz); const y = c.water >= 0 ? c.water + 1 : (c.y >= 1 ? c.y : (typeof SEA !== 'undefined' ? SEA + 1 : 40));
    return [bx + 0.5, y, bz + 0.5, 1];
  }
  U.safeSpot = safeSpot;

  function rebuildAround(x, z) {
    try { const cx = Math.floor(x / CH), cz = Math.floor(z / CH), R = (typeof streamRadius === 'function' ? streamRadius() : 5) + 1;
      for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) if (i >= 0 && j >= 0 && i * CH < W && j * CH < D) dirtyCh.add(i * 64 + j);
      if (typeof rebuild === 'function') rebuild(40); /* phone: capped to 1 chunk by GLX-PHONECAP, the rest streams in per frame */ } catch (e) { ERR('rebuild', e); }
  }

  function teleport() {
    try {
      const mk = U.marker; if (!mk) return false;
      if (typeof DIM !== 'undefined' && DIM.cur) { try { toast('Leave this realm first'); } catch (_) {} return false; }
      const s = safeSpot(mk.x, mk.z);
      P.x = s[0]; P.y = s[1]; P.z = s[2]; P.vy = 0; P.fallTop = null; P.kbx = P.kbz = 0; P.onGround = false;
      rebuildAround(s[0], s[2]);
      U.tps++; U.last = {marker: [Math.round(mk.x), Math.round(mk.z)], landed: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)], water: s[3]};
      try { M7().closeMap(); } catch (_) {}
      try { toast('Teleported to ' + Math.round(mk.x) + ', ' + Math.round(mk.z)); } catch (_) {}
      return true;
    } catch (e) { ERR('tp', e); return false; }
  }
  U.teleport = teleport;
  function clear() { U.marker = null; sync(); }

  /* ---- UI ---- */
  function build() {
    if (built) return; const ov = document.getElementById('map1357'); if (!ov) return; built = 1;
    const st = document.createElement('style');
    st.textContent = '#mapTpPin{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:3;display:none}' +
      '#mapTpPin svg{position:absolute;left:-17px;top:-40px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}' +
      '#mapTpPin b{position:absolute;left:0;top:6px;transform:translateX(-50%);white-space:nowrap;padding:2px 7px;border-radius:8px;background:rgba(20,14,6,.82);border:1.5px solid #d9b45a;color:#f3dfa6;font:700 12px/1.2 system-ui,sans-serif}' +
      '#mapTpBar{position:absolute;left:50%;bottom:max(34px,calc(env(safe-area-inset-bottom) + 30px));transform:translateX(-50%);display:none;gap:10px;z-index:4}' +
      '#mapTpBar button{min-width:104px;height:46px;border-radius:23px;border:2px solid #d9b45a;font:800 17px system-ui,sans-serif}' +
      '#mapTpGo{background:#d9b45a;color:#1c1408}#mapTpClr{background:rgba(30,22,10,.86);color:#f3dfa6}';
    document.head.appendChild(st);
    pin = document.createElement('div'); pin.id = 'mapTpPin'; pin.setAttribute('data-testid', 'map-tp-pin');
    pin.innerHTML = '<svg width="34" height="42" viewBox="0 0 34 42"><path d="M17 41C9 28 2 22 2 15a15 15 0 0 1 30 0c0 7-7 13-15 26z" fill="#1f8fff" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="15" r="6" fill="#fff"/></svg><b></b>';
    lbl = pin.querySelector('b'); ov.appendChild(pin);
    bar = document.createElement('div'); bar.id = 'mapTpBar';
    bar.innerHTML = '<button id="mapTpGo" data-testid="map-tp-go">Teleport</button><button id="mapTpClr" data-testid="map-tp-clear">Clear</button>';
    ov.appendChild(bar);
    bar.querySelector('#mapTpGo').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); teleport(); });
    bar.querySelector('#mapTpClr').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); clear(); });
    for (const b of bar.querySelectorAll('button')) b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });

    // tap / click (not a drag or pinch) on the map canvas drops the marker
    const onMap = e => e.target && e.target.tagName === 'CANVAS' && ov.contains(e.target); const downs = new Map(); let multi = 0;
    WIN.addEventListener('pointerdown', e => { if (!onMap(e)) return; downs.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); if (downs.size > 1) multi = 1; if (!downs.size || downs.size === 1) multi = multi && downs.size > 1 ? 1 : multi; }, true);
    WIN.addEventListener('pointerup', e => {
      if (!onMap(e)) { downs.delete(e.pointerId); if (!downs.size) multi = 0; return; } const d = downs.get(e.pointerId); downs.delete(e.pointerId);
      const wasMulti = multi; if (!downs.size) multi = 0;
      if (off() || !d || wasMulti) return;
      if (Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 10 || performance.now() - d[2] > 600) return;
      place(e.clientX, e.clientY);
    }, true);
    const cancel = e => { downs.delete(e.pointerId); if (!downs.size) multi = 0; };
    WIN.addEventListener('pointercancel', cancel, true);
  }
  function place(sx, sy) {
    try {
      const c = screenToChart(sx, sy); if (!c) return;
      if (c[0] < 0 || c[0] > 1 || c[1] < 0 || c[1] > 1) return;
      const w = chartToWorld(c[0], c[1]); if (!w) return;
      if (w[0] < 1 || w[1] < 1 || w[0] > W - 1 || w[1] > D - 1) { try { toast('That spot is outside the world'); } catch (_) {} return; }
      const wc = worldToChart(w[0], w[1]) || c; U.marker = {x: w[0], z: w[1], u: wc[0], v: wc[1]}; U.placed++; sync();
    } catch (e) { ERR('place', e); }
  }
  U.place = place;
  let rafOn = 0;
  function sync() {
    const m = M7(), open = !!(m && m.open) && !off();
    if (pin) { const show = open && U.marker; pin.style.display = show ? 'block' : 'none'; bar.style.display = show ? 'flex' : 'none';
      if (show) { const p = chartToScreen(U.marker.u, U.marker.v); if (p) pin.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)';
        lbl.textContent = 'X ' + Math.round(U.marker.x) + '  Z ' + Math.round(U.marker.z); } }
    if (open && U.marker && !rafOn) { rafOn = 1; requestAnimationFrame(tick); }
  }
  function tick() { rafOn = 0; const m = M7(); if (!(m && m.open)) { sync(); return; } sync(); if (U.marker) { rafOn = 1; requestAnimationFrame(tick); } }
  setInterval(() => { try { build(); if (!rafOn) sync(); } catch (e) { ERR('int', e); } }, 200);
})(typeof window !== 'undefined' ? window : this);
