
/* ===================== GLX-LAGHUB1469: one place for every lag fix.
   1) window.__lagHub is the index of every performance / lag fix in the game: id, off switch, what it does, and
      whether it is on right now (__lagHub.list(), __lagHub.table()). Nothing is moved: each fix stays where it was
      and keeps its own behaviour. The full map with line numbers and PRs is docs/LAG-MAP.md.
   2) Lag debug overlay, off by default: ?lagdebug, or tap the version label 5 times on the title screen.
      fps, frame time p50/p95, JS time, draw calls, triangles, chunks, JS heap, quality, render distance, pixel
      ratio and which fixes are on. Updates twice a second; when it is closed nothing runs.
   3) Smooth 30 (phones and TVs that have not picked a quality preset): the game draws a steady 30 fps on an even
      beat (every 2nd vsync at 60 Hz, 3rd at 90 Hz, 4th at 120 Hz) instead of a 60 fps that keeps dropping frames.
      Touch, keys and the controller are still read every drawn frame. Off: window.__noSmooth30_1469 = 1 or
      ?nosmooth30, or the 30 fps button in the overlay.
   4) Lite display (same devices): drawing settings only, no texture, image or model is changed. Caps the
      pixel ratio at 1.25. Off: window.__noLiteDisp1469 = 1 or ?nolitedisp, or the Lite button in the overlay.
   Off switch for all of it: window.__noLagHub1469 = 1 before load, or ?nolaghub1469. ===================== */
(function lagHub1469(WIN) {
  'use strict';
  const QS = String((WIN.location && WIN.location.search) || '');
  const qp = n => new RegExp('[?&]' + n + '(?:[=&]|$)').test(QS);
  const H = WIN.__lagHub = {version: 'laghub-1469', on: 0, err: null};
  const ERR = (w, e) => { if (!H.err) H.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  if (WIN.__noLagHub1469 || qp('nolaghub1469')) { H.off = 1; return; }
  H.on = 1;
  const LS = k => { try { return WIN.localStorage.getItem(k); } catch (_) { return null; } };
  const LSset = (k, v) => { try { WIN.localStorage.setItem(k, v); } catch (_) {} };
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const lowDev = !!((WIN.__terr1441 && WIN.__terr1441.lowDev) || (typeof touchMode !== 'undefined' && touchMode) ||
    /Android|iPhone|iPad|Mobile|SMART-TV|SmartTV|TV Safari|CrKey|AFT|BRAVIA|WebOS|webOS|Tizen|AppleTV|Cutt|Roku|HbbTV|PlayStation|Xbox/i.test(ua));
  const picked = !!LS('glen_q');   /* a quality preset chosen in Settings */
  H.lowDev = lowDev; H.picked = picked;

  /* ---------- 1. the registry ----------
     [id, area, off flag(s), state object on window, what it does, ?query off switch] */
  const REG = [
    ['FPS1414', 'frame', ['__noFps1414', '__noUncap1414', '__noBudget1414'], '__fps1414', 'Performance mode no longer capped at 30 fps; chunk meshing budget scaled down on 90/120 Hz screens'],
    ['PERF1286', 'frame', '__noGov1286', '__perf1286', 'Frame-rate governor: lower pixel ratio when GPU-bound, shorter view when CPU-bound, back up when there is headroom; bones re-uploaded only when they change'],
    ['GUARD-B6', 'frame', '', 'perfGuard', 'Old phone guard: under ~40 fps for 3 s gives fewer torch lights and lower resolution (2 steps max)'],
    ['C79-DYNRES', 'frame', '__noDynRes', '', 'Old timer-based phone resolution changer (PERF1286 switches it off and replaces it)'],
    ['C160', 'frame', '', '__c160', 'Block textures readied once at the start (no hitch reaching a castle) and a frame-spike counter'],
    ['TERR1441', 'view', '__noTerr1441', '__terr1441', 'Phones/TVs with no preset start on Phone quality and a 3-chunk view, fog hides the edge', 'noterr1441'],
    ['B9E', 'view', '', '', 'Chunk streaming: only chunks near you have meshes'],
    ['C70', 'view', '', '', 'Render distance setting counted in chunks'],
    ['C79', 'view', '', '__c79', 'Lag fix: cave culling, render-distance streaming, idle lights skipped'],
    ['PERF1261', 'view', '', '__perf1261', 'Render distance caps the work: chunks past it are not meshed and get unloaded; fog and far plane stay inside it'],
    ['FIX1277', 'view', '', '', 'The laggy 1.2.76 cave / view-distance change reverted'],
    ['C296', 'lod', '', '__c296', 'Far LOD: past ~40 blocks a chunk draws only its merged terrain mesh, no plant instances'],
    ['C88', 'lod', '', '', 'Small cross plants (ferns, reeds, flowers) only draw near you'],
    ['C79-CAVECULL', 'cull', '__noCaveCull', '', 'Cave faces under the surface are not meshed while you are above ground'],
    ['C79-DC', 'cull', '__noDC', '', 'Phones: tiny or far objects are skipped before each draw'],
    ['CV1417', 'cull', '__noCV1417', '__cv1417', 'Caves: a visibility trace draws only the cave chunks you can actually see'],
    ['CV1417-OCC', 'cull', ['__noCV1417', '__noCV1417occ'], '', 'Cave chunks hidden behind rock are not drawn'],
    ['CV1417-VEIL', 'cull', ['__noCV1417', '__noCV1417veil'], '', 'Cave seams remeshed once, when the neighbours are ready'],
    ['C397', 'cull', '', '__c397', 'Deep drops: cull floor far below the sea'],
    ['C79-TA', 'draw', '__noTA', '', 'All block textures in one texture array, so terrain needs fewer draws', 'nota'],
    ['C89', 'draw', '__noBioTint', '', 'Biome grass tint baked into terrain vertices (no extra texture lookup)'],
    ['C150', 'draw', '', '', 'Castle decor: one atlas, two merged meshes per castle'],
    ['PERF1222', 'draw', '', '__perf1222', 'Railings and fences: one shared merged shape each (1 draw instead of ~26)'],
    ['V1304', 'draw', '', '__v1304', 'HD torches merged to one mesh per material; world models culled by distance'],
    ['B7-SUNHALO', 'draw', '', '', 'Sun rays: one halo sprite instead of a full-screen overlay with a per-frame ray march'],
    ['PERF1282', 'rig', '', '', 'View-model cull updates camera matrices once per frame, not per mesh (rig code, listed only)'],
    ['PERF-B6', 'sim', '', '', 'Mob caps (12 total) and despawning'],
    ['C195', 'sim', '', '__c195', 'Lag spikes: tree-monster spot search no longer scans the whole world; far or deep cave mobs cleared'],
    ['FIX1278', 'sim', '', '__fix1278', 'Rain, drops, animations and mobs only run near you'],
    ['C59', 'load', '', '', 'Faster world encoding; autosave spread across frames'],
    ['LOAD1285', 'load', '', '', 'Cooperative yields during world generation'],
    ['LOAD1289', 'load', '', '', 'Yields inside big castle fills so one keep cannot block for seconds'],
    ['QR1398', 'load', '__noQR1398', '__qr1398', 'Quick Resume: spawn area first, the rest streams in behind you'],
    ['YP1410', 'load', '__noYP1410', '', 'Pending yield resolved so the cave carve chain never stalls'],
    ['PY1415', 'load', '__noPY1415', '', 'Cave carve sliced across frames in play; a fresh world skips an extra full save'],
    ['CAVE1427', 'load', '__noCave1427', '__cave1427', 'Spawn-ring caves carved on the loading screen, the rest after the land is done'],
    ['ASSETFIX1468', 'load', '__noAssetFix1468', '__assetFix1468', 'Model loader file (lib.js) loaded once; 3 missing title pictures no longer requested', 'noassetfix1468'],
    ['ANIPOOL', 'sim', '__noAniPool', '__aniPool', 'Third-person player pose reuses its objects instead of making garbage every frame; hidden body not posed'],
    ['RAIN1440', 'fx', '__noRain1440', '__rain1440', 'Rain: preallocated capped pools, GPU splashes, drop count backs off when frames run long'],
    ['RAIN1471', 'fx', '__noRain1471', '__rain1471', 'Rain sculpt pass with phone-sized pools'],
    ['WATER1450', 'fx', '__noWater1450', '__water1450', 'Water look with no extra render passes; Fast / Performance get the cheap path'],
    ['PART1461', 'fx', '__noPart1461', '__part1461', 'Block-break chips reuse a small capped pool'],
    ['LEAF1462', 'fx', '__noLeafFall1462', '__leaf1462', 'Falling leaves share the capped particle pool'],
    ['EMBER1463', 'fx', '__noEmber1463', '__ember1463', 'Fewer embers on phones, Fast graphics and Performance mode'],
    ['TEXF1470', 'tex', '__noTexFilter1470', '', 'Texture filtering for the low tiers (Visualz)', 'notexfilter'],
    ['GRASS1434', 'grass', '__noGrass1434', '__grass1434', 'Grass top texture (Grook, listed only)'],
    ['GRASS1435', 'grass', '__noGrass1435', '__grass1435', '3D grass phone tier: fewer blades, no far ring, rebuilt only when you cross blocks (Grook, listed only)'],
    ['GRASS1458-V2', 'grass', '__noGrassV2', '', 'Cheap V2 grass as the default (Grook, listed only)'],
    ['FOL1464', 'grass', '__noFol1464', '__fol1464', 'Breakable grass, flowers and trees on new worlds; 3D overlay grass off by default (Grook, listed only)'],
    ['FRAMEFIX1359', 'rig', '__noFrameFix1359', '', 'Pistol rest-frame jitter fix (FP rig, listed only)'],
    ['SMOOTH30-1469', 'frame', '__noSmooth30_1469', '', 'Smooth 30: steady 30 fps on an even beat for phones/TVs with no preset', 'nosmooth30'],
    ['CHUNKSLICE1470', 'view', ['__noChunkSlice1470', '__noGenSlice1470', '__noFastConv1470', '__noGenThrottle1470'], '__chunkSlice1470', 'DEFAULT OFF (opt-in ?chunkslice): New land never freezes: one shared chunk-meshing budget per frame (far chunks queued nearest/in-view first), short background-generation slices while playing, only after frames with headroom (or every 3rd frame on phones), native ore-conversion scan', 'nochunkslice'],
    ['POSTSLICE1470', 'view', '__noPostSlice1470', '__postSlice1470', 'DEFAULT OFF (opt-in ?chunkslice): New worlds: cave/tunnel/ravine carving (C131) pauses between frames instead of one multi-second freeze; identical result', 'nopostslice'],
    ['POSTSCAN1470', 'view', '__noPostScan1470', '__postScan1470', 'DEFAULT OFF (opt-in ?chunkslice): New worlds: C131 column scan reads the world in memory order with a lookup table (same result, much faster)', 'nopostscan'],
    ['LITEDISP1469', 'display', '__noLiteDisp1469', '', 'Lite display: pixel ratio capped at 1.25 for phones/TVs with no preset (no textures touched)', 'nolitedisp'],
    ['KTX2PLAYER', 'load', '__noKtx2Player', '__ktx2Player', 'Player model loader support for KTX2 (compressed GPU textures, about 4x less GPU memory) and meshopt (smaller download): lazy, vendored, falls back to the PNG/JPG file; nothing is switched on until a compressed model is mapped', 'noKtx2Player']
  ];
  const ONK = {PERF1286: 1, TERR1441: 1};
  function stateOf(r) {
    const fl = Array.isArray(r[2]) ? r[2] : (r[2] ? [r[2]] : []);
    for (const f of fl) if (WIN[f]) return 'off';
    if (r[5] && qp(r[5])) return 'off';
    if (r[0] === 'SMOOTH30-1469') return S.active ? 'on' : 'off';
    if (r[0] === 'LITEDISP1469') return D.active ? 'on' : 'off';
    if (r[3]) {
      let o; try { o = WIN[r[3]]; } catch (_) {}
      if (o == null) return 'absent';
      if (o.err === 'flag' || o.off === 1 || o.off === true || o.skipped) return 'off';
      if (ONK[r[0]] && (o.on === 0 || o.on === false)) return 'off';   /* for these, "on" means installed (for rain it only means raining now) */
    }
    return 'on';
  }
  H.registry = REG;
  H.count = REG.length;
  H.list = () => REG.map(r => ({id: r[0], area: r[1], flag: Array.isArray(r[2]) ? r[2].join(' | ') : (r[2] || null), what: r[4], state: stateOf(r), on: stateOf(r) === 'on'}));
  H.table = () => { const l = H.list(); try { console.table(l.map(x => ({id: x.id, area: x.area, flag: x.flag, state: x.state}))); } catch (_) {} return l; };
  H.offList = () => REG.filter(r => stateOf(r) === 'off').map(r => r[0]);

  /* ---------- shared outer frame hook (installed only when smooth 30 or the overlay needs it) ---------- */
  const S = H.smooth30 = {flag: '__noSmooth30_1469', want: false, active: false, target: 30, k: 1, hz: 60, acc: 0, prev: 0, drawn: 0, skipped: 0, why: ''};
  let wrapped = false, rec = null, cap = null;
  function hzNow() { try { const G = WIN.__perf1286; if (G && G.hzSamples > 0 && G.hz > 0) return G.hz; } catch (_) {} return 60; }
  function wrapFrame() {
    if (wrapped) return true;
    try {
      if (typeof frame !== 'function') return false;
      const f0 = frame;
      const w = function (now) {
        if (S.active) {
          const p = S.prev; S.prev = now; const dt = p ? now - p : 0;
          if (dt > 0 && dt < 250) {
            const hz = S.hz = hzNow(), vs = 1000 / hz, k = S.k = hz >= 45 ? Math.max(1, Math.round(hz / S.target)) : 1, T = k * vs;
            S.acc += dt;
            if (S.acc < T - vs * 0.5) { S.skipped++; requestAnimationFrame(frame); return; }
            S.acc -= T; if (S.acc > vs || S.acc < -vs) S.acc = 0;
          } else S.acc = 0;
        }
        S.drawn++;
        if (rec || cap) {
          let inf = null, ar = true;
          if (rec) { try { inf = renderer.info; ar = inf.autoReset; inf.autoReset = false; inf.reset(); } catch (_) { inf = null; } }   /* overlay open: count every draw of the frame, not just the last pass */
          const t0 = performance.now();
          try { return f0.apply(this, arguments); } finally {
            const d = performance.now() - t0;
            if (inf) { try { H.lastCalls = inf.render.calls; H.lastTris = inf.render.triangles; inf.autoReset = ar; } catch (_) {} }
            if (rec) rec.add(now, d); if (cap && cap.length < 40000) cap.push(now, d);
          }
        }
        return f0.apply(this, arguments);
      };
      for (const k in f0) try { w[k] = f0[k]; } catch (_) {}
      w.__lagHub1469 = 1;
      frame = w;   /* the game's loop re-reads the global "frame" each tick */
      wrapped = true;
      return true;
    } catch (e) { ERR('frame', e); return false; }
  }
  /* test hook: capture(true) starts recording [timestamp, JS ms] of every drawn frame; capture(false) returns them */
  H.capture = function (on) { const out = cap; if (on) { wrapFrame(); cap = []; } else cap = null; return out; };
  /* At a capped 30 fps the old phone guard (GUARD-B6) would read "under 40 fps" as lag and cut lights and resolution.
     While smooth 30 is holding its beat (frames under 42 ms) its low-fps timer is kept at zero; real lag still counts. */
  let lightsHooked = false;
  function hookLights() {
    if (lightsHooked) return;
    try {
      if (typeof updateLights !== 'function') return;
      const ul = updateLights;
      updateLights = function (dt) {
        try { if (S.active && dt > 0 && dt < 0.042 && typeof perfGuard !== 'undefined' && perfGuard) perfGuard.lowT = 0; } catch (_) {}
        return ul.apply(this, arguments);
      };
      for (const k in ul) try { updateLights[k] = ul[k]; } catch (_) {}
      lightsHooked = true;
    } catch (e) { ERR('lights', e); }
  }

  /* ---------- 3. smooth 30 ---------- */
  const s30Off = () => true; /* v1.2.353: unlocked native refresh rate up to 120 FPS */
  (function () {
    const u = LS('glen_smooth30');
    if (s30Off()) { S.want = false; S.why = 'flag'; }
    else if (u === 'on' || u === 'off') { S.want = u === 'on'; S.why = 'user'; }
    else { S.want = lowDev && !picked; S.why = lowDev ? (picked ? 'preset picked' : 'phone/TV default') : 'desktop'; }
  })();
  S.set = function (on, save) {
    on = !!on && !s30Off();
    if (on) { if (!wrapFrame()) return false; hookLights(); }
    S.prev = 0; S.acc = 0; S.active = on;
    if (save) LSset('glen_smooth30', on ? 'on' : 'off');
    return S.active;
  };
  if (S.want) S.set(true);

  /* ---------- 4. lite display: drawing settings only ---------- */
  const D = H.liteDisp = {flag: '__noLiteDisp1469', want: false, active: false, prCap: 1.25, prev: null, why: '', fixes: 0};
  const ldOff = () => !!(WIN.__noLiteDisp1469 || qp('nolitedisp'));
  (function () {
    const u = LS('glen_litedisp');
    if (ldOff()) { D.want = false; D.why = 'flag'; }
    else if (u === 'on' || u === 'off') { D.want = u === 'on'; D.why = 'user'; }
    else { D.want = lowDev && !picked; D.why = lowDev ? (picked ? 'preset picked' : 'phone/TV default') : 'desktop'; }
  })();
  function getPR() { try { return renderer.getPixelRatio(); } catch (_) { return 1; } }
  function setPR(v) { try { renderer.setPixelRatio(v); if (typeof resize === 'function') resize(); return true; } catch (e) { ERR('pr', e); return false; } }
  function capPR() {
    if (!D.active) return;
    try {
      const G = WIN.__perf1286;
      if (G && G.prMax != null && G.prMax > D.prCap) { G.prMax = D.prCap; if (G.prMin != null && G.prMin > G.prMax) G.prMin = G.prMax; }
      if (getPR() > D.prCap + 0.01) { setPR(D.prCap); D.fixes++; }
    } catch (e) { ERR('cap', e); }
  }
  let ldTimer = 0;
  D.set = function (on, save) {
    on = !!on && !ldOff();
    if (on && !D.active) {
      const G = WIN.__perf1286;
      D.prev = {pr: getPR(), prMax: G ? G.prMax : null, prMin: G ? G.prMin : null};
      D.active = true; capPR();
      if (!ldTimer) ldTimer = setInterval(capPR, 2000);   /* settings screens and resizes can raise it again */
    } else if (!on && D.active) {
      D.active = false;
      if (ldTimer) { clearInterval(ldTimer); ldTimer = 0; }
      try { const G = WIN.__perf1286, p = D.prev; if (p) { if (G && p.prMax != null) { G.prMax = p.prMax; G.prMin = p.prMin; } if (p.pr > getPR() + 0.01) setPR(p.pr); } } catch (e) { ERR('undo', e); }
    }
    if (save) LSset('glen_litedisp', on ? 'on' : 'off');
    return D.active;
  };
  D.state = () => ({active: D.active, why: D.why, pr: +getPR().toFixed(2), prCap: D.prCap, prMax: WIN.__perf1286 ? WIN.__perf1286.prMax : null});
  if (D.want) D.set(true);

  /* ---------- 2. debug overlay ---------- */
  const N = 240;
  function Ring() { this.t = new Float64Array(N); this.j = new Float32Array(N); this.i = 0; this.n = 0; }
  Ring.prototype.add = function (t, j) { this.t[this.i] = t; this.j[this.i] = j; this.i = (this.i + 1) % N; if (this.n < N) this.n++; };
  const pct = (a, p) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
  function stats() {
    const r = rec, o = {fps: 0, p50: 0, p95: 0, js95: 0};
    if (!r || r.n < 3) return o;
    const now = performance.now(), iv = [], js = [];
    let prev = -1, inSec = 0;
    for (let k = 0; k < r.n; k++) {
      const idx = (r.i - r.n + k + N) % N, t = r.t[idx];
      if (now - t <= 1000) inSec++;
      if (now - t <= 2000) { js.push(r.j[idx]); if (prev >= 0) iv.push(t - prev); }
      prev = t;
    }
    o.fps = inSec; o.p50 = pct(iv.slice(), 0.5); o.p95 = pct(iv, 0.95); o.js95 = pct(js, 0.95);
    return o;
  }
  H.stats = () => {
    const s = stats(), out = {fps: s.fps, ft50: +s.p50.toFixed(1), ft95: +s.p95.toFixed(1), js95: +s.js95.toFixed(1)};
    if (H.lastCalls != null) { out.calls = H.lastCalls; out.tris = H.lastTris; } else { try { const ri = renderer.info.render; out.calls = ri.calls; out.tris = ri.triangles; } catch (_) {} }
    try { out.chunks = (typeof chunkObjs !== 'undefined' && chunkObjs) ? chunkObjs.size : null; } catch (_) {}
    try { const m = performance.memory; if (m) out.heapMB = Math.round(m.usedJSHeapSize / 1048576); } catch (_) {}
    try { out.quality = typeof QUALITY !== 'undefined' ? QUALITY : null; } catch (_) {}
    try { out.gfx = typeof GFX !== 'undefined' ? GFX : null; } catch (_) {}
    try { out.rdist = SET.rdist; out.perfMode = !!SET.perf; } catch (_) {}
    out.pr = +getPR().toFixed(2);
    out.smooth30 = S.active; out.liteDisp = D.active;
    let on = 0; for (const r of REG) if (stateOf(r) === 'on') on++;
    out.fixesOn = on; out.fixes = REG.length; out.fixesOff = H.offList();
    return out;
  };
  let box = null, txt = null, b30 = null, bLd = null, tick = 0;
  const btnCss = 'font:600 11px system-ui,sans-serif;margin:4px 4px 0 0;padding:3px 7px;border:1px solid #888;border-radius:4px;background:#222;color:#fff';
  function paint() {
    if (!box) return;
    const s = H.stats();
    txt.textContent =
      s.fps + ' fps  ft p50 ' + s.ft50 + ' / p95 ' + s.ft95 + ' ms  js95 ' + s.js95 + '\n' +
      'draws ' + (s.calls == null ? '-' : s.calls) + '  tris ' + (s.tris == null ? '-' : s.tris) + '  chunks ' + (s.chunks == null ? '-' : s.chunks) + (s.heapMB != null ? '  heap ' + s.heapMB + 'MB' : '') + '\n' +
      'q ' + s.quality + ' / ' + s.gfx + (s.perfMode ? ' perf' : '') + '  rd ' + s.rdist + '  pr ' + s.pr + '\n' +
      'fixes on ' + s.fixesOn + '/' + s.fixes + (s.fixesOff.length ? '  off: ' + s.fixesOff.join(' ') : '');
    b30.textContent = '30fps ' + (S.active ? 'ON' : 'off');
    bLd.textContent = 'Lite ' + (D.active ? 'ON' : 'off');
  }
  H.show = function () {
    if (box) return true;
    try {
      wrapFrame();
      rec = new Ring();
      box = document.createElement('div'); box.id = 'lagHub1469';
      box.style.cssText = 'position:fixed;top:6px;right:6px;z-index:2147483000;max-width:330px;padding:6px 8px;background:rgba(0,0,0,.72);color:#bff7c4;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;border-radius:6px;pointer-events:auto;white-space:pre-wrap';
      txt = document.createElement('div'); box.appendChild(txt);
      const row = document.createElement('div');
      b30 = document.createElement('button'); b30.style.cssText = btnCss; b30.onclick = e => { e.stopPropagation(); S.set(!S.active, true); paint(); };
      bLd = document.createElement('button'); bLd.style.cssText = btnCss; bLd.onclick = e => { e.stopPropagation(); D.set(!D.active, true); paint(); };
      const bx = document.createElement('button'); bx.style.cssText = btnCss; bx.textContent = 'close'; bx.onclick = e => { e.stopPropagation(); H.hide(); };
      row.appendChild(b30); row.appendChild(bLd); row.appendChild(bx); box.appendChild(row);
      ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation(), {passive: true}));
      document.body.appendChild(box);
      paint(); tick = setInterval(paint, 500);
      H.visible = true;
      return true;
    } catch (e) { ERR('show', e); return false; }
  };
  H.hide = function () {
    if (tick) { clearInterval(tick); tick = 0; }
    if (box) { try { box.remove(); } catch (_) {} }
    box = txt = b30 = bLd = null; rec = null; H.visible = false;
  };
  H.toggle = () => (box ? (H.hide(), false) : H.show());
  /* 5 taps on the version label (it ignores pointer events, so the tap is matched by position) */
  try {
    let taps = 0, t0 = 0;
    document.addEventListener('pointerdown', e => {
      const v = document.getElementById('verTag');
      if (!v || !v.offsetParent) return;
      const r = v.getBoundingClientRect();
      if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return;
      const now = performance.now();
      if (now - t0 > 2500) taps = 0;
      t0 = now;
      if (++taps >= 5) { taps = 0; H.toggle(); }
    }, {capture: true, passive: true});
  } catch (e) { ERR('tap', e); }
  if (qp('lagdebug')) {
    if (document.body) H.show(); else WIN.addEventListener('DOMContentLoaded', () => H.show());
  }
  try { console.info('GLX-LAGHUB1469: ' + REG.length + ' lag fixes indexed; smooth30 ' + (S.active ? 'on' : 'off') + ', lite display ' + (D.active ? 'on' : 'off') + '. ?lagdebug for the overlay.'); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
