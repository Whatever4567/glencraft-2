
/* GLX-MAP-UI-338 (v1.2.338, Dezign): compass OFF by default (opt-in ?compass336=1), a first-person "Open Map"
   button that does not depend on the held sheet being visible, and a fast + pinpoint map marker teleport.
   Additive only. Off switches: window.__noMapUi338 = 1, ?noMapUi338=1, localStorage.glen_mapui338 = 'off'. */
(function (WIN) {
  'use strict';
  if (WIN.__glxMapUi338Init) return;
  WIN.__glxMapUi338Init = 1;
  function flag(name) { try { return new RegExp('[?&]' + name + '=1(?:&|$)', 'i').test(location.search || ''); } catch (_) { return false; } }
  function isOff() {
    try {
      if (WIN.__noMapUi338) return true;
      if (flag('noMapUi338')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_mapui338') === 'off') return true;
    } catch (_) {}
    return false;
  }
  const compassOptIn = () => { try { return WIN.__compass336 === 1 || /[?&]compass336=1\b/.test(location.search || ''); } catch (_) { return false; } };
  const U = WIN.__mapUi338 = {on: isOff() ? 0 : 1, ver: '1.2.338-mapui1', compassOptIn: compassOptIn() ? 1 : 0, marker: null,
    placed: 0, tps: 0, opens: 0, solves: 0, solveMs: 0, lastSolveMs: 0, mode: '', legacyPaused: 0, err: null};
  if (isOff()) return;
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.message) || e).slice(0, 200); };

  /* ================= 1) compass off by default ================= */
  function compassCss() {
    try {
      if (compassOptIn() || document.getElementById('glx-mapui338-nocompass')) return;
      const st = document.createElement('style'); st.id = 'glx-mapui338-nocompass';
      /* hide only the compass pieces; html.glx-c336-on stays so the #craft .panel polish and #glx-craft-tip stay */
      st.textContent = 'html body #hud #glx-top-compass,html body #glx-top-compass,html body #hud #glx-poi-tag,html body #glx-poi-tag,' +
        'html body #clockW #glx-compass,html body #glx-compass{display:none!important;visibility:hidden!important;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { ERR('compass', e); }
  }

  /* ================= helpers ================= */
  const M7 = () => WIN.__map1357;
  const mapOpen = () => { const m = M7(); return !!(m && m.open); };
  const MAP_ID = () => { try { return (typeof IT !== 'undefined' && IT.MAP) || 410; } catch (_) { return 410; } };
  function holdingMap() { try { const id = MAP_ID(); return (selId === id || selId === 410) && cnt(selId) > 0; } catch (_) { return false; } }
  function inPlay() {
    try { return typeof started !== 'undefined' && started && !dead && !menuOpen && !paused && !(typeof DIM !== 'undefined' && DIM && DIM.cur); } catch (_) { return false; }
  }
  function mapInBag() {
    try { const id = MAP_ID(); if (typeof cnt === 'function' && cnt(id) > 0) return true; } catch (_) {}
    try { if (typeof hotbar !== 'undefined' && hotbar) for (const s of hotbar) if (s && (s.id === MAP_ID() || s.id === 410) && s.n > 0) return true; } catch (_) {}
    return false;
  }
  function openMap() {
    try {
      const m = M7(); if (!m || typeof m.openMap !== 'function') return false;
      if (m.open) return true;
      const r = m.openMap();   /* open() only checks live() and U.open: no dependence on the held sheet or HD image */
      if (m.open) { U.opens++; return true; }
      return !!r;
    } catch (e) { ERR('open', e); return false; }
  }
  U.openMap = openMap;

  /* ================= 2) first-person Open Map button ================= */
  let btn = null, mini = null;
  const MAP_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" fill="none" stroke="#f8cf71" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20" stroke="#f8cf71" stroke-width="1.6"/></svg>';
  function uiCss() {
    if (document.getElementById('glx-mapui338-css')) return;
    const st = document.createElement('style'); st.id = 'glx-mapui338-css';
    st.textContent =
      '#glx-map-btn-338{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:61;display:none;align-items:center;gap:7px;' +
      'height:40px;min-width:112px;padding:0 16px;border-radius:20px;border:2px solid #f8cf71;background:rgba(14,18,24,.88);color:#f8e7b8;' +
      'font:800 15px/1 system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 3px 10px rgba(0,0,0,.45);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '#glx-map-btn-338.on{display:flex}#glx-map-btn-338:active{background:rgba(40,46,58,.95)}' +
      'html.glx-c336-compass-opt #glx-map-btn-338{top:calc(36px + env(safe-area-inset-top,0px))}' +
      '@media (max-height:500px){#glx-map-btn-338{height:36px;min-width:104px;font-size:14px;top:calc(6px + env(safe-area-inset-top,0px))}' +
      'html.glx-c336-compass-opt #glx-map-btn-338{top:calc(32px + env(safe-area-inset-top,0px))}}' +
      '#glx-map-mini-338{position:fixed;left:50%;z-index:61;display:none;align-items:center;justify-content:center;width:36px;height:36px;margin-left:64px;border-radius:18px;' +
      'border:1.5px solid rgba(248,207,113,.75);background:rgba(14,18,24,.80);cursor:pointer;touch-action:manipulation;top:calc(8px + env(safe-area-inset-top,0px))}' +
      '#glx-map-mini-338.on{display:flex}' +
      'body.glx-mapui338-on #map1357pill{display:none!important}' +
      'body.glx-mapui338-on #mapTpPin,body.glx-mapui338-on #mapTpBar{display:none!important}' +
      '#glx-tp-pin-338{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:5;display:none}' +
      '#glx-tp-pin-338 svg{position:absolute;left:-16px;top:-40px}' +
      '#glx-tp-pin-338 b{position:absolute;left:0;top:6px;transform:translateX(-50%);white-space:nowrap;padding:2px 8px;border-radius:8px;background:rgba(14,18,24,.88);border:1.5px solid #f8cf71;color:#f8e7b8;font:700 12px/1.2 system-ui,sans-serif}' +
      '#glx-tp-bar-338{position:absolute;left:50%;bottom:max(32px,calc(env(safe-area-inset-bottom,0px) + 28px));transform:translateX(-50%);display:none;align-items:center;gap:8px;z-index:6;' +
      'padding:6px 8px;border-radius:26px;background:rgba(14,18,24,.88);border:1.5px solid rgba(248,207,113,.7)}' +
      '#glx-tp-bar-338.on{display:flex}' +
      '#glx-tp-bar-338 button{min-width:96px;height:42px;border-radius:21px;border:2px solid #f8cf71;font:800 16px system-ui,sans-serif;touch-action:manipulation;cursor:pointer}' +
      '#glx-tp-go-338{background:#f8cf71;color:#1a1408}#glx-tp-clr-338{background:rgba(24,30,40,.9);color:#f8e7b8}' +
      '#glx-tp-hint-338{padding:0 8px;color:#e6dcc0;font:600 13px/1.2 system-ui,sans-serif;white-space:nowrap}' +
      '@media (max-height:500px){#glx-tp-bar-338{bottom:max(26px,calc(env(safe-area-inset-bottom,0px) + 24px));padding:4px 6px}#glx-tp-bar-338 button{height:38px;min-width:88px;font-size:15px}#glx-tp-hint-338{font-size:12px}}';
    document.head.appendChild(st);
    document.body.classList.add('glx-mapui338-on');
    if (compassOptIn()) document.documentElement.classList.add('glx-c336-compass-opt');
  }
  function mkBtn(id, tid, html, fn) {
    let b = document.getElementById(id);
    if (!b) {
      b = document.createElement('button'); b.id = id; b.type = 'button'; b.setAttribute('data-testid', tid); b.innerHTML = html;
      document.body.appendChild(b);
      const go = e => { e.preventDefault(); e.stopPropagation(); openMap(); };
      b.addEventListener('pointerdown', go);
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
    }
    return b;
  }
  function tickButtons() {
    try {
      if (!document.body) return;
      uiCss();
      if (!btn) btn = mkBtn('glx-map-btn-338', 'map-ui-338-open', MAP_SVG + '<span>Open Map</span>', openMap);
      if (!mini) mini = mkBtn('glx-map-mini-338', 'map-ui-338-mini', MAP_SVG, openMap);
      const play = inPlay() && !mapOpen();
      const held = play && holdingMap();
      btn.classList.toggle('on', !!held);
      /* compact shortcut when the map is carried but not in hand */
      mini.classList.toggle('on', !!(play && !held && mapInBag()));
    } catch (e) { ERR('btn', e); }
  }

  /* ================= 3) chart <-> world ================= */
  let coarse = null, coarseKey = '';
  const N = 32;
  function chartOf(x, z) { try { const M = WIN.__map1317; if (!M || !M.worldToCanvas) return null; return M.worldToCanvas(x, z); } catch (_) { return null; } }
  function chartSize() { const M = WIN.__map1317 || {}; return [M.tw || 746, M.th || 1024]; }
  function coarseGrid(W, D) {
    const [tw, th] = chartSize(); const k = W + 'x' + D + ':' + tw + 'x' + th;
    if (coarse && coarseKey === k) return coarse;
    const pts = [], X1 = W - 1, Z1 = D - 1;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = 1 + (X1 - 1) * i / N, z = 1 + (Z1 - 1) * j / N, q = chartOf(x, z);
      if (q) pts.push(q[0], q[1], x, z);
    }
    coarse = pts; coarseKey = k; return pts;
  }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function chartToWorld(u, v) {
    try {
      if (typeof W !== 'number' || typeof D !== 'number') return null;
      const t0 = performance.now();
      const [tw, th] = chartSize(), tu = u * tw, tv = v * th;
      const P = coarseGrid(W, D); let bi = -1, bd = Infinity;
      for (let i = 0; i < P.length; i += 4) { const du = P[i] - tu, dv = P[i + 1] - tv, d = du * du + dv * dv; if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) return null;
      let bx = P[bi + 2], bz = P[bi + 3];
      const X1 = W - 1, Z1 = D - 1;
      let step = Math.max((X1 - 1) / N, (Z1 - 1) / N) / 2;
      while (step >= 0.0625) {
        let moved = false;
        for (let d = 0; d < 8; d++) {
          const x = Math.max(1, Math.min(X1, bx + DIRS[d][0] * step)), z = Math.max(1, Math.min(Z1, bz + DIRS[d][1] * step));
          if (x === bx && z === bz) continue;
          const q = chartOf(x, z); if (!q) continue;
          const du = q[0] - tu, dv = q[1] - tv, dd = du * du + dv * dv;
          if (dd < bd - 1e-12) { bd = dd; bx = x; bz = z; moved = true; }
        }
        if (!moved) step /= 2;
      }
      const ms = performance.now() - t0; U.solves++; U.solveMs += ms; U.lastSolveMs = +ms.toFixed(3);
      return [bx, bz, Math.sqrt(bd)];
    } catch (e) { ERR('c2w', e); return null; }
  }
  U.chartToWorld = chartToWorld;

  /* ================= screen <-> chart (fast FV.layer view AND fallback 2D canvas view) ================= */
  const FB = {rect: null};
  function hookFallbackDraw() {
    try {
      const CP = WIN.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
      if (!CP || CP.__mapUi338) return;
      const d0 = CP.drawImage;
      CP.drawImage = function (img) {
        const r = d0.apply(this, arguments);
        try {
          if (arguments.length === 5 && img && this.canvas && this.canvas.parentNode && this.canvas.parentNode.id === 'map1357') {
            const cv = this.canvas, k = cv.width / (WIN.innerWidth || cv.width || 1);
            FB.rect = {ox: arguments[1] / k, oy: arguments[2] / k, w: arguments[3] / k, h: arguments[4] / k};
          }
        } catch (_) {}
        return r;
      };
      CP.__mapUi338 = 1;
    } catch (e) { ERR('hookDraw', e); }
  }
  function viewRect() {
    const m = M7(); if (!m || !m.open) return null;
    const F = m.fast, vw = WIN.innerWidth, vh = WIN.innerHeight;
    if (F && F.layer && F.layer.style.display !== 'none' && !WIN.__noMap1367) {
      const W0 = F.base ? F.base.width : 1200, H0 = F.base ? F.base.height : 1648;
      const sc = Math.min((vw - 16) / W0, (vh - 16) / H0) * F.cur.z;
      U.mode = 'fast';
      return {ox: vw / 2 - F.cur.cx * W0 * sc, oy: vh / 2 - F.cur.cy * H0 * sc, w: W0 * sc, h: H0 * sc};
    }
    U.mode = 'canvas';
    if (FB.rect) return FB.rect;
    /* fallback before its first paint: zoom 1, centred (same fit rule as geom()) */
    const iw = 1200, ih = 1648, sc = Math.min((vw - 16) / iw, (vh - 16) / ih);
    return {ox: vw / 2 - 0.5 * iw * sc, oy: vh / 2 - 0.5 * ih * sc, w: iw * sc, h: ih * sc};
  }
  function ovOffset() { try { const ov = document.getElementById('map1357'); if (!ov) return [0, 0]; const r = ov.getBoundingClientRect(); return [r.left, r.top]; } catch (_) { return [0, 0]; } }
  function screenToChart(sx, sy) {
    const R = viewRect(); if (!R || !R.w || !R.h) return null;
    const o = ovOffset();
    return [(sx - o[0] - R.ox) / R.w, (sy - o[1] - R.oy) / R.h];
  }
  function chartToScreen(u, v) {
    const R = viewRect(); if (!R) return null;
    const o = ovOffset();
    return [o[0] + R.ox + u * R.w, o[1] + R.oy + v * R.h];
  }
  U.screenToChart = screenToChart; U.chartToScreen = chartToScreen;

  /* ================= marker UI ================= */
  let pin = null, bar = null, pinLbl = null, hint = null, goB = null, clrB = null;
  function buildUi() {
    const ov = document.getElementById('map1357'); if (!ov) return false;
    if (pin && pin.parentNode === ov) return true;
    uiCss();
    pin = document.createElement('div'); pin.id = 'glx-tp-pin-338'; pin.setAttribute('data-testid', 'map-ui-338-pin');
    pin.innerHTML = '<svg width="32" height="42" viewBox="0 0 34 42"><path d="M17 41C9 28 2 22 2 15a15 15 0 0 1 30 0c0 7-7 13-15 26z" fill="#d8302a" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="15" r="6" fill="#fff"/></svg><b></b>';
    pinLbl = pin.querySelector('b'); ov.appendChild(pin);
    bar = document.createElement('div'); bar.id = 'glx-tp-bar-338'; bar.setAttribute('data-testid', 'map-ui-338-bar');
    bar.innerHTML = '<span id="glx-tp-hint-338">Tap anywhere on map to drop pin</span><button id="glx-tp-go-338" data-testid="map-ui-338-go">Teleport Here</button><button id="glx-tp-clr-338" data-testid="map-ui-338-clear">Clear</button>';
    ov.appendChild(bar);
    hint = bar.querySelector('#glx-tp-hint-338'); goB = bar.querySelector('#glx-tp-go-338'); clrB = bar.querySelector('#glx-tp-clr-338');
    goB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); teleport(); });
    clrB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); clearMarker(); });
    for (const b of [goB, clrB]) b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
    return true;
  }
  let lastKey = '';
  function syncUi(force) {
    const m = M7(), open = !!(m && m.open);
    if (!open) { if (pin) pin.style.display = 'none'; if (bar) bar.classList.remove('on'); lastKey = ''; return; }
    if (!buildUi()) return;
    bar.classList.add('on');
    const mk = U.marker;
    goB.style.display = clrB.style.display = mk ? '' : 'none';
    hint.style.display = mk ? 'none' : '';
    if (!mk) { pin.style.display = 'none'; return; }
    const F = m.fast, key = (F ? F.cur.z + ',' + F.cur.cx + ',' + F.cur.cy : '') + '|' + (FB.rect ? FB.rect.ox + ',' + FB.rect.oy + ',' + FB.rect.w : '') + '|' + WIN.innerWidth + 'x' + WIN.innerHeight + '|' + mk.u + ',' + mk.v;
    if (!force && key === lastKey) return;
    lastKey = key;
    const p = chartToScreen(mk.u, mk.v);
    if (p) { pin.style.display = 'block'; pin.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)'; }
    pinLbl.textContent = 'X ' + Math.round(mk.x) + '  Z ' + Math.round(mk.z);
  }
  function placeAt(sx, sy) {
    try {
      const c = screenToChart(sx, sy); if (!c) return false;
      if (c[0] < 0 || c[0] > 1 || c[1] < 0 || c[1] > 1) return false;
      const w = chartToWorld(c[0], c[1]); if (!w) return false;
      if (w[0] < 1 || w[1] < 1 || w[0] > W - 1 || w[1] > D - 1) { try { toast('That spot is outside the world'); } catch (_) {} return false; }
      /* pin sits on the exact tapped pixel; its world spot is the inverse of that chart point */
      U.marker = {x: w[0], z: w[1], u: c[0], v: c[1], err: w[2]};
      try { const MT = WIN.__mapTp; if (MT) MT.marker = {x: w[0], z: w[1], u: c[0], v: c[1]}; } catch (_) {}
      U.placed++; syncUi(1); return true;
    } catch (e) { ERR('place', e); return false; }
  }
  U.placeAt = placeAt;
  function clearMarker() { U.marker = null; try { if (WIN.__mapTp) WIN.__mapTp.marker = null; } catch (_) {} syncUi(1); }
  U.clear = clearMarker;

  /* tap (not drag / pinch) on the map canvas */
  const downs = new Map(); let multi = 0;
  const onCanvas = e => { try { const ov = document.getElementById('map1357'); return !!(e.target && e.target.tagName === 'CANVAS' && ov && ov.contains(e.target)); } catch (_) { return false; } };
  WIN.addEventListener('pointerdown', e => { if (!mapOpen() || !onCanvas(e)) return; downs.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); if (downs.size > 1) multi = 1; }, true);
  WIN.addEventListener('pointerup', e => {
    const d = downs.get(e.pointerId); downs.delete(e.pointerId);
    const wasMulti = multi; if (!downs.size) multi = 0;
    if (!d || wasMulti || !mapOpen() || !onCanvas(e)) return;
    if (Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 10 || performance.now() - d[2] > 600) return;
    placeAt(e.clientX, e.clientY);
  }, true);
  WIN.addEventListener('pointercancel', e => { downs.delete(e.pointerId); if (!downs.size) multi = 0; }, true);

  /* ================= safe landing at the exact marked (x, z) ================= */
  function colScan(x, z) {
    const g = (typeof LEAFY !== 'undefined') ? LEAFY : null, lg = (typeof LOGGY !== 'undefined') ? LOGGY : null, pl = (typeof PLANT !== 'undefined') ? PLANT : null;
    let water = -1, any = 0;
    for (let y = H - 2; y >= 1; y--) {
      const b = getB(x, y, z); if (!b) continue; any = 1;
      if (b === T.WATER) { if (water < 0) water = y; continue; }
      if ((g && g[b]) || (lg && lg[b]) || (pl && pl[b])) continue;
      if (b === T.LAVA) return {y: -1, lava: 1, any};
      return {y: y + 1, water: water > y ? water : -1, any};
    }
    return {y: water >= 0 ? water + 1 : -1, water, any};
  }
  function landAt(mx, mz) {
    const bx = Math.max(1, Math.min(W - 2, Math.floor(mx))), bz = Math.max(1, Math.min(D - 2, Math.floor(mz)));
    const c = colScan(bx, bz);
    if (c.any && !c.lava && c.y >= 1 && c.y <= H - 3) return [bx + 0.5, c.y, bz + 0.5, c.water >= 0 ? 1 : 0];
    if (!c.any && !c.lava) {
      /* column not generated / empty: use the terrain height function, then the pause-menu safeTeleport search */
      try { if (typeof terrainHeight === 'function') { const h = terrainHeight(bx, bz); if (h > 0 && h < H - 3) return [bx + 0.5, Math.floor(h) + 1, bz + 0.5, 0, 'height']; } } catch (_) {}
    }
    /* lava (or nothing usable) right here: nearest safe column within 3 blocks, like the pause-menu spotNear search */
    for (let r = 1; r <= 3; r++) for (let a = 0; a < 8; a++) {
      const px = bx + Math.round(Math.cos(a * Math.PI / 4) * r), pz = bz + Math.round(Math.sin(a * Math.PI / 4) * r);
      if (px < 1 || pz < 1 || px > W - 2 || pz > D - 2) continue;
      const q = colScan(px, pz);
      if (q.any && !q.lava && q.y >= 1 && q.y <= H - 3) return [px + 0.5, q.y, pz + 0.5, q.water >= 0 ? 1 : 0];
    }
    const sy = (typeof SEA !== 'undefined' ? SEA + 1 : 40);
    return [bx + 0.5, sy, bz + 0.5, 1];
  }
  U.landAt = landAt;
  function streamDest(x, z) {
    try {
      const cs = (typeof CH === 'number' && CH) || 26, cx = Math.floor(x / cs), cz = Math.floor(z / cs);
      let R = 5; try { if (typeof streamRadius === 'function') R = streamRadius() + 1; } catch (_) {}
      for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) if (i >= 0 && j >= 0 && i * cs < W && j * cs < D) dirtyCh.add(i * 64 + j);
    } catch (e) { ERR('stream', e); }
    try { if (typeof updateStreaming === 'function') updateStreaming(); } catch (_) {}
    try { if (typeof rebuild === 'function') rebuild(40); } catch (_) {}
    try { const TC = WIN.__tpCavePerf; if (TC && typeof TC.triggerTpBurst === 'function' && !WIN.__noTpCavePerf) TC.triggerTpBurst('mapTp338'); } catch (_) {}
  }
  function teleport() {
    try {
      const mk = U.marker || (WIN.__mapTp && WIN.__mapTp.marker); if (!mk) return false;
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) { try { toast('Leave this realm first'); } catch (_) {} return false; }
      const s = landAt(mk.x, mk.z);
      P.x = s[0]; P.y = s[1]; P.z = s[2]; P.vy = 0; P.fallTop = null;
      try { P.kbx = 0; P.kbz = 0; } catch (_) {}
      try { if ('vx' in P) P.vx = 0; if ('vz' in P) P.vz = 0; } catch (_) {}
      P.onGround = false;
      try { M7().closeMap(); } catch (_) {}
      streamDest(s[0], s[2]);
      U.tps++; U.last = {marker: [+mk.x.toFixed(2), +mk.z.toFixed(2)], landed: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)], water: s[3]};
      U.marker = null; try { if (WIN.__mapTp) WIN.__mapTp.marker = null; } catch (_) {}
      try { toast('Teleported to ' + Math.round(mk.x) + ', ' + Math.round(mk.z)); } catch (_) {}
      return true;
    } catch (e) { ERR('tp', e); return false; }
  }
  U.teleport = teleport;

  /* keep the legacy GLX-MAPTP290 slow path paused (its ~746k-sample buildGrid on first tap), API kept intact */
  let legacyPrev = null, wrappedTp = null;
  function legacyGuard() {
    try {
      const MT = WIN.__mapTp; if (!MT) return;
      if (!WIN.__noMapTp) { legacyPrev = 0; WIN.__noMapTp = 1; U.legacyPaused = 1; }
      if (MT.teleport !== wrappedTp) {
        const prev = MT.teleport;
        wrappedTp = function () {
          if (U.marker || MT.marker) { const had = U.marker; if (!had && MT.marker) U.marker = MT.marker; return teleport(); }
          return prev.apply(this, arguments);
        };
        wrappedTp.__mapUi338 = 1; if (prev && prev.__tpCavePerf) wrappedTp.__tpCavePerf = 1;
        MT.teleport = wrappedTp;
      }
      if (MT.chartToWorld !== chartToWorld) { if (!MT.chartToWorld290) MT.chartToWorld290 = MT.chartToWorld; MT.chartToWorld = chartToWorld; }
    } catch (e) { ERR('legacy', e); }
  }

  function boot() {
    compassCss();
    hookFallbackDraw();
    legacyGuard();
    tickButtons();
    setInterval(function () {
      try {
        if (WIN.__noMapUi338) return;
        compassCss(); tickButtons(); legacyGuard();
        if (mapOpen()) syncUi(0); else if (pin || bar) syncUi(0);
      } catch (e) { ERR('tick', e); }
    }, 150);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : this);
