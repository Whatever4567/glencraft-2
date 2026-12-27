
/* ===================== GLX-CHUNK-UNLOAD-338 (Earth Accuracy 3d): distant surface chunks & surface props step aside while deep underground =====================
   Why: glx-deep-caves-338 keeps the surface chunk group (blockGroup) visible in deep caves so the Y0 roof seal and open shafts never show
   black holes. That brings back the surface chunk draw calls that glx-fix329 / glx-tpcaveperf skipped underground. This script keeps
   blockGroup visible but, while the player is deep (P.y < -12, overworld, outside the TARDIS), hides only the surface chunk meshes that are
   farther than the overhead keep radius (Chebyshev 3 chunks on phones, 4 on desktop) from the player, spawn chunks included, and hides
   surface-only decorations / wildlife that sit outside that radius. Nearby chunks directly overhead stay drawn.
   Hidden, not disposed: the per-frame chunk culler (cullChunks) rewrites every chunk group's .visible before each draw, and later wrappers
   (cv1417, far-terrain) can switch culled groups back on, so a one-time visible = false would not stick. Instead the hidden groups are
   detached from blockGroup (removed from their parent only). Their geometry, GPU buffers, chunkObjs / chunkLists entries, userData flags and
   the saved world data stay exactly as they were, so nothing is rebuilt and no player-placed block or chunk state can be lost. Disposing was
   rejected: the streamer marks unloaded chunks dirty and would re-mesh them while the player is still underground, and several systems
   (entity sync, snow layers, foliage) read chunkLists / chunkObjs.
   Re-attached groups: buildChunk removes and replaces a chunk group when it rebuilds, and other code can move groups. A throttled sweep
   (every 450 ms or when the player crosses a chunk boundary) re-detaches any tracked chunk whose group is back in blockGroup and picks up
   new distant chunks; a cheap pass over the hidden list before each draw also re-detaches tracked groups that were put back.
   Return to the surface (P.y >= -10; the -11 band keeps the current mode, so no thrashing): hidden chunks and props are put back nearest
   first, a few per draw (phone 3, desktop 6), so the draw-call count climbs gradually with no hitch. Everything is put back at once when the
   player enters the TARDIS, changes dimension, leaves the world, or switches this script off.
   Surface props use their visible flag (saved and given back), never detaching, so nothing an owner despawns can be resurrected.
   Cost: no per-frame allocations, no scene.traverse; while deep, one loop over the hidden lists before each draw.
   Off-switches: ?noChunkUnload338=1, window.__noChunkUnload338 = true, localStorage.glen_nochunkunload338 = '1'.
   QA: window.__chunkUnload338.stats(). ===================================================================== */
(function glxChunkUnload338(WIN) {
  'use strict';
  if (!WIN) return;
  var U = WIN.__chunkUnload338 = {
    ver: 'cu338-1', enabled: 1, active: 0, mode: 'surface', playerChunk: null, keepRadius: 0,
    visibleSurfaceChunks: 0, hiddenSurfaceChunks: 0, unloadedSurfaceChunks: 0, pendingRestoreCount: 0, pausedSurfaceGroups: 0,
    sweeps: 0, redetached: 0, restoredTotal: 0, err: null
  };
  function offNow() {
    try { if (WIN.__noChunkUnload338) return true; } catch (_) {}
    try { var q = new URLSearchParams(WIN.location.search || ''); var v = q.get('noChunkUnload338'); if (v === null) v = q.get('nochunkunload338'); if (v !== null && v !== '0' && v !== 'false') return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nochunkunload338') === '1') return true; } catch (_) {}
    return false;
  }
  var ERR = function (w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); };
  var isPhone = false;
  try { isPhone = /Android|iPhone|iPad|Mobile/i.test((WIN.navigator && WIN.navigator.userAgent) || ''); } catch (_) {}
  try { if (!isPhone && typeof touchMode !== 'undefined' && touchMode) isPhone = true; } catch (_) {}
  U.phone = isPhone ? 1 : 0;
  var KEEP = isPhone ? 3 : 4;
  U.keepRadius = KEEP;
  var PER_FRAME = isPhone ? 3 : 6;

  /* mode: 0 surface, 1 deep (holding distant chunks detached), 2 restoring (staggered put-back) */
  var mode = 0;
  var hidIds = [];      /* chunk ids we detached */
  var props = [];       /* {o: object, s: saved visible, wl: wildlife record or null} */
  var propObjs = [];    /* parallel list for quick lookup */
  var lastSweep = 0, lastPC = '';
  var lx = null, ly = null, lz = null;

  function chSize() { var c = (typeof CH !== 'undefined') ? CH : 26; return (typeof c === 'number' && c > 0) ? c : 26; }
  function chunksMap() { var m = (typeof chunkObjs !== 'undefined') ? chunkObjs : null; return (m && typeof m.get === 'function') ? m : null; }
  function bg() { return (typeof blockGroup !== 'undefined' && blockGroup) ? blockGroup : null; }
  function player() { return (typeof P !== 'undefined' && P) ? P : null; }

  function guardState() {
    try {
      if (typeof started === 'undefined' || !started) return 'notstarted';
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return 'dim';
      if (WIN.__tbox && WIN.__tbox.inside) return 'tardis';
      if (!player()) return 'noP';
      return 'ok';
    } catch (_) { return 'err'; }
  }

  function cheb(id, pcx, pcz) {
    var cx = Math.floor(id / 64), cz = id % 64;
    var dx = Math.abs(cx - pcx), dz = Math.abs(cz - pcz);
    return dx > dz ? dx : dz;
  }
  function dropHiddenAt(i) { hidIds[i] = hidIds[hidIds.length - 1]; hidIds.pop(); }
  function putBackChunk(g, b) {
    if (g && b && g.parent !== b && g.userData && g.userData.__cu338p === b) b.add(g);
    if (g && g.userData && g.userData.__cu338p) delete g.userData.__cu338p;
  }

  /* ---------- chunks ---------- */
  function sweepChunks(pcx, pcz) {
    var m = chunksMap(), b = bg(); if (!m || !b) return;
    U.sweeps++;
    for (var i = hidIds.length - 1; i >= 0; i--) {
      var id = hidIds[i], g = m.get(id);
      if (!g || cheb(id, pcx, pcz) <= KEEP) { putBackChunk(g, b); dropHiddenAt(i); continue; }
      if (g.parent === b) { b.remove(g); g.userData.__cu338p = b; U.redetached++; }
    }
    m.forEach(function (g, id) {
      if (!g || g.parent !== b) return;
      if (cheb(id, pcx, pcz) > KEEP && hidIds.indexOf(id) < 0) { b.remove(g); g.userData.__cu338p = b; hidIds.push(id); }
    });
  }
  function enforceChunks() {
    if (!hidIds.length) return;
    var m = chunksMap(), b = bg(); if (!m || !b) return;
    for (var i = hidIds.length - 1; i >= 0; i--) {
      var g = m.get(hidIds[i]);
      if (!g) { dropHiddenAt(i); continue; }
      if (g.parent === b) { b.remove(g); g.userData.__cu338p = b; U.redetached++; }
    }
  }

  /* ---------- surface-only props ---------- */
  function horizChunkDist(x, z, pcx, pcz) {
    var c = chSize();
    var dx = Math.abs(Math.floor(x / c) - pcx), dz = Math.abs(Math.floor(z / c) - pcz);
    return dx > dz ? dx : dz;
  }
  function propDropAt(k) {
    var e = props[k];
    var j = propObjs.indexOf(e.o); if (j >= 0) { propObjs[j] = propObjs[propObjs.length - 1]; propObjs.pop(); }
    props[k] = props[props.length - 1]; props.pop();
  }
  function propHide(o, wl) {
    if (!o || !o.parent || propObjs.indexOf(o) >= 0) return;
    props.push({ o: o, s: o.visible, wl: wl || null });
    propObjs.push(o);
    o.visible = false;
  }
  function propShow(k) {
    var e = props[k]; if (!e) return;
    try { if (e.s && e.o.parent) e.o.visible = true; } catch (_) {}
    propDropAt(k);
  }
  var NAMED = ['glxTerrainPaths335', 'skulpterVillageProps336', 'skulpterLandmarksSurface'];
  var namedCache = [], namedAt = 0;
  function namedRoots() {
    var now = performance.now();
    if (namedAt && now - namedAt < 3000) return namedCache;
    namedAt = now;
    var sc = (typeof scene !== 'undefined') ? scene : null; namedCache = [];
    if (sc && sc.getObjectByName) for (var i = 0; i < NAMED.length; i++) { try { var o = sc.getObjectByName(NAMED[i]); if (o) namedCache.push(o); } catch (_) {} }
    return namedCache;
  }
  var xz = [0, 0];
  function worldPosXZ(o) {
    /* sum of local positions up the parent chain, no allocation */
    var x = 0, z = 0, n = o, guard = 0;
    while (n && guard++ < 12) { if (n.position) { x += n.position.x; z += n.position.z; } n = n.parent; }
    xz[0] = x; xz[1] = z;
  }
  function sweepProps(pcx, pcz) {
    try {
      var nr = namedRoots();
      for (var i = 0; i < nr.length; i++) {
        var o = nr[i]; if (!o.parent) continue;
        worldPosXZ(o);
        if (horizChunkDist(xz[0], xz[1], pcx, pcz) > KEEP) propHide(o);
      }
      var cl = (typeof clouds !== 'undefined') ? clouds : null;
      if (cl && cl.length) for (var c = 0; c < cl.length; c++) { var co = cl[c]; if (co && co.parent && horizChunkDist(co.position.x, co.position.z, pcx, pcz) > KEEP) propHide(co); }
      var wl = WIN.__scottishWildlife335 && WIN.__scottishWildlife335.active;
      if (wl && wl.length) for (var w = 0; w < wl.length; w++) {
        var r = wl[w]; if (!r || r.cave || !r.group || !r.group.parent) continue;
        if (horizChunkDist(r.group.position.x, r.group.position.z, pcx, pcz) > KEEP) propHide(r.group, r);
      }
    } catch (e) { ERR('props', e); }
    for (var k = props.length - 1; k >= 0; k--) {
      var e = props[k];
      if (!e.o.parent) { propDropAt(k); continue; }
      worldPosXZ(e.o);
      if (horizChunkDist(xz[0], xz[1], pcx, pcz) <= KEEP) propShow(k);
    }
  }
  function enforceProps() {
    for (var k = props.length - 1; k >= 0; k--) {
      var e = props[k];
      if (!e.o.parent) { propDropAt(k); continue; }
      if (e.o.visible) { e.s = true; e.o.visible = false; }
    }
  }

  /* ---------- restore ---------- */
  function restoreAllNow() {
    var m = chunksMap(), b = bg();
    for (var i = 0; i < hidIds.length; i++) { var g = m ? m.get(hidIds[i]) : null; if (g) { putBackChunk(g, b); U.restoredTotal++; } }
    hidIds.length = 0;
    while (props.length) propShow(props.length - 1);
    mode = 0; lastPC = '';
  }
  function restoreStep(pcx, pcz) {
    var m = chunksMap(), b = bg();
    var budget = PER_FRAME;
    while (budget > 0 && hidIds.length) {
      var bi = 0, bd = Infinity;
      for (var i = 0; i < hidIds.length; i++) { var d = cheb(hidIds[i], pcx, pcz); if (d < bd) { bd = d; bi = i; } }
      var id = hidIds[bi]; dropHiddenAt(bi);
      var g = m ? m.get(id) : null;
      if (g) { putBackChunk(g, b); U.restoredTotal++; }
      budget--;
    }
    while (budget > 0 && props.length) {
      /* nearest prop first */
      var bp = props.length - 1, bpd = Infinity;
      for (var k = 0; k < props.length; k++) { worldPosXZ(props[k].o); var pd = horizChunkDist(xz[0], xz[1], pcx, pcz); if (pd < bpd) { bpd = pd; bp = k; } }
      propShow(bp); budget--;
    }
    if (!hidIds.length && !props.length) { mode = 0; lastPC = ''; }
  }

  /* ---------- main ---------- */
  function beforeDraw() {
    try {
      if (offNow()) { U.enabled = 0; if (mode || hidIds.length || props.length) restoreAllNow(); sync(); return; }
      U.enabled = 1;
      var gs = guardState();
      if (gs !== 'ok') { if (mode || hidIds.length || props.length) restoreAllNow(); lx = null; sync(); return; }
      var P = player();
      var jump = false;
      if (lx !== null) { var jx = P.x - lx, jz = P.z - lz, jy = P.y - ly; if (jx * jx + jz * jz > 48 * 48 || Math.abs(jy) > 36) jump = true; }
      lx = P.x; ly = P.y; lz = P.z;
      var c = chSize(), pcx = Math.floor(P.x / c), pcz = Math.floor(P.z / c);
      if (jump && P.y >= -10) { if (mode || hidIds.length || props.length) restoreAllNow(); sync(pcx, pcz); return; }
      if (mode === 0) {
        if (P.y < -12) { mode = 1; lastSweep = 0; }
      } else if (mode === 1) {
        if (P.y >= -10) mode = 2;
      } else if (mode === 2) {
        if (P.y < -12) { mode = 1; lastSweep = 0; }
      }
      var now = performance.now();
      if (mode === 1) {
        var pc = pcx + ',' + pcz;
        if (pc !== lastPC || now - lastSweep > 450) { lastSweep = now; lastPC = pc; sweepChunks(pcx, pcz); sweepProps(pcx, pcz); }
        enforceChunks();
        enforceProps();
      } else if (mode === 2) {
        restoreStep(pcx, pcz);
      }
      sync(pcx, pcz);
    } catch (e) { ERR('draw', e); }
  }
  function sync(pcx, pcz) {
    U.active = mode === 1 ? 1 : 0;
    U.mode = mode === 1 ? 'deep' : mode === 2 ? 'restoring' : 'surface';
    U.hiddenSurfaceChunks = hidIds.length;
    U.pendingRestoreCount = mode === 2 ? hidIds.length + props.length : 0;
    U.pausedSurfaceGroups = props.length;
    if (pcx !== undefined) U.playerChunk = [pcx, pcz];
    var m = chunksMap(), b = bg();
    if (m && b) { var vis = 0; m.forEach(function (g) { if (g && g.parent === b) vis++; }); U.visibleSurfaceChunks = vis; }
  }

  function hook() {
    try {
      var sc = (typeof scene !== 'undefined') ? scene : null;
      if (!sc) return false;
      if (sc.__cu338) return true;
      var prev = sc.onBeforeRender;
      sc.onBeforeRender = function () {
        if (typeof prev === 'function') { try { prev.apply(this, arguments); } catch (_) {} }
        beforeDraw();
      };
      sc.__cu338 = 1;
      return true;
    } catch (e) { ERR('hook', e); return false; }
  }
  if (!hook()) { var hi = setInterval(function () { if (hook()) clearInterval(hi); }, 500); }

  U.stats = function () {
    try { var P = player(), c = chSize(); if (P) sync(Math.floor(P.x / c), Math.floor(P.z / c)); else sync(); } catch (_) {}
    return { ver: U.ver, enabled: U.enabled, off: offNow() ? 1 : 0, active: U.active, mode: U.mode, playerChunk: U.playerChunk, keepRadius: KEEP,
      visibleSurfaceChunks: U.visibleSurfaceChunks, hiddenSurfaceChunks: U.hiddenSurfaceChunks, unloadedSurfaceChunks: U.unloadedSurfaceChunks,
      pendingRestoreCount: U.pendingRestoreCount, pausedSurfaceGroups: U.pausedSurfaceGroups, sweeps: U.sweeps, redetached: U.redetached,
      restoredTotal: U.restoredTotal, phone: U.phone, err: U.err };
  };
  U._beforeDraw = beforeDraw;
})(typeof window !== 'undefined' ? window : this);
