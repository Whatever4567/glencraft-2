
/* ===================== GLX-DYNAMIC-STREAM-345 (v1.2.345): Unified Player-Bubble Dynamic Chunk Streaming, Vertical Spiral Eviction & Camera Frustum Culling =====================
   Merges Bugz's glx-dynchunks-345 teleport purge & vicinity eviction with:
   1) Direct budgeted buildChunk path bypassing glx-zerolag-343's 260ms bcQueue throttle & 48-chunk silent drop (keeping zl343's shadow/prop render wins intact).
   2) True horizontal + vertical GPU disposal for BOTH surface chunks (chunkObjs) AND deep-cave / Agartha spiral chunks (earth324 / __c324) + slab cache pruning so descending floor by floor NEVER stacks upper floors in memory.
   3) Instant teleport purge + dirtyAll reset + priority spiral landing pad (surface + __c324.tickNow() for Agartha cliff & crystal city) -> zero void.
   4) Camera frustum culling for both surface chunks and earth324 deep-cave meshes -> zero GPU work on geometry behind the camera while keeping immediate chunks ready for stutter-free turning.
   Off-switches: ?noDynamicStream345=1 | ?noDynChunks345=1 | window.__noDynamicStream345 = 1 | window.__noDynChunks345 = 1 | localStorage.glen_nodynamicstream345 = '1' | localStorage.glen_nodynchunks345 = '1'.
   QA: window.__dynamicStream345.stats() (aliased at window.__dynChunks345.stats()). ====================================================================================== */
(function glxDynamicStream345(WIN) {
  'use strict';
  if (!WIN) return;
  var U = WIN.__dynamicStream345 = WIN.__dynChunks345 = {
    ver: 'ds345-1', on: 1, teleports: 0, evictedSurface: 0, evictedDeep: 0,
    evictedDeepVert: 0, evictedCacheSlabs: 0, landingBuilt: 0, deepTicks: 0,
    voidSaves: 0, frustumCulledSurface: 0, frustumCulledDeep: 0,
    lastReason: '', lastEvicted: 0, tpActive: 0, err: null
  };

  function isOff() {
    try { if (WIN.__noDynamicStream345 || WIN.__noDynChunks345) return true; } catch (_) {}
    try {
      var q = new URLSearchParams(WIN.location.search || '');
      var v = q.get('noDynamicStream345') || q.get('nodynamicstream345') || q.get('noDynChunks345') || q.get('nodynchunks345');
      if (v && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && (
        WIN.localStorage.getItem('glen_nodynamicstream345') === '1' ||
        WIN.localStorage.getItem('glen_nodynchunks345') === '1'
      )) return true;
    } catch (_) {}
    return false;
  }
  if (isOff()) { U.on = 0; return; }

  /* Disable glx-chunk-unload-338's detach-without-dispose cache so it cannot hold stale surface chunks in RAM */
  try { WIN.__noChunkUnload338 = 1; } catch (_) {}

  var ERR = function (w, e) {
    if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220);
  };

  function isPhone() {
    try {
      if (typeof touchMode !== 'undefined' && touchMode) return true;
      return /Android|iPhone|iPad|Mobile/i.test((WIN.navigator && WIN.navigator.userAgent) || '') ||
        (WIN.innerWidth <= 960 && ('ontouchstart' in WIN || (WIN.navigator && WIN.navigator.maxTouchPoints > 0)));
    } catch (_) { return false; }
  }

  function chSize() {
    try { if (typeof CH === 'number' && CH > 0) return CH; } catch (_) {}
    return 26;
  }

  function worldDims() {
    var ww = 864, dd = 864;
    try { if (typeof W === 'number' && W > 32) ww = W; } catch (_) {}
    try { if (typeof D === 'number' && D > 32) dd = D; } catch (_) {}
    return [ww, dd];
  }

  function viewRadius() {
    var ph = isPhone();
    var r = ph ? 3.2 : 4.2;
    try {
      if (typeof streamRadius === 'function') {
        var sr = streamRadius();
        if (sr > 1 && sr < 20) r = Math.min(r, sr);
      }
    } catch (_) {}
    return r;
  }

  function disposeGroup(g) {
    if (!g) return;
    try {
      if (typeof blockGroup !== 'undefined' && blockGroup && g.parent === blockGroup) blockGroup.remove(g);
      else if (g.parent) g.parent.remove(g);
      if (typeof g.traverse === 'function') {
        g.traverse(function (c) {
          if (!c || c === g) return;
          if (c.isInstancedMesh && typeof c.dispose === 'function') c.dispose();
          else if (c.geometry && typeof c.geometry.dispose === 'function') c.geometry.dispose();
        });
      } else if (g.children) {
        for (var i = 0; i < g.children.length; i++) {
          var ch = g.children[i];
          if (!ch) continue;
          if (ch.isInstancedMesh && typeof ch.dispose === 'function') ch.dispose();
          else if (ch.geometry && typeof ch.geometry.dispose === 'function') ch.geometry.dispose();
        }
      }
    } catch (e) { ERR('dispose', e); }
  }

  function hasOpenSkyAbove(px, py, pz) {
    try {
      if (typeof world === 'undefined' || !world || typeof H !== 'number') return false;
      var dims = worldDims(), ww = dims[0], dd = dims[1];
      var ix = Math.floor(px), iz = Math.floor(pz);
      if (ix < 0 || iz < 0 || ix >= ww || iz >= dd) return false;
      var yStart = Math.max(1, Math.floor(py) + 2);
      var hasIdx = (typeof idx === 'function');
      for (var dx = -2; dx <= 2; dx += 2) {
        for (var dz = -2; dz <= 2; dz += 2) {
          var x = ix + dx, z = iz + dz;
          if (x < 0 || z < 0 || x >= ww || z >= dd) continue;
          var solid = false;
          for (var y = yStart; y < H - 1; y++) {
            var b = hasIdx ? world[idx(x, y, z)] : world[(x * H + y) * dd + z];
            if (b && b !== 0) { solid = true; break; }
          }
          if (!solid) return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function isDeepUnderground() {
    try {
      if (typeof P === 'undefined' || !P) return false;
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return false;
      if (P.y >= -10) return false;
      if (P.y < -22) return true;
      return !hasOpenSkyAbove(P.x, P.y, P.z);
    } catch (_) { return false; }
  }

  function getEarth324() {
    try {
      if (typeof scene !== 'undefined' && scene && typeof scene.getObjectByName === 'function') {
        return scene.getObjectByName('earth324') || null;
      }
    } catch (_) {}
    return null;
  }

  /* Bypass glx-zerolag-343's broken 260ms bcQueue throttle for our own budgeted calls only */
  function callBuildChunkDirect(cx, cz) {
    var prevNo343 = WIN.__noZeroLag343;
    WIN.__noZeroLag343 = 1;
    try {
      return buildChunk(cx, cz);
    } finally {
      if (prevNo343 === undefined) delete WIN.__noZeroLag343;
      else WIN.__noZeroLag343 = prevNo343;
    }
  }

  /* 1. Dynamic surface chunk eviction: truly disposes & removes out-of-vicinity chunks from GPU RAM */
  function evictOutOfVicinity(isTeleport) {
    var removed = 0;
    try {
      if (isOff() || typeof started === 'undefined' || !started) return 0;
      if (typeof chunkObjs === 'undefined' || !chunkObjs || !chunkObjs.size) return 0;
      if (typeof P === 'undefined' || !P) return 0;

      var ch = chSize();
      var ph = isPhone();
      var deep = isDeepUnderground();
      var R = viewRadius();

      /* When deep underground under solid rock / in Agartha, evict ALL surface chunks so nothing floats overhead */
      var keepR = deep ? -1 : (isTeleport ? (R + 0.35) : (R + 1.1));
      var maxChunks = deep ? 0 : (ph ? 48 : 76);

      var pcx = P.x / ch - 0.5;
      var pcz = P.z / ch - 0.5;
      var toDrop = [];
      var kept = [];

      chunkObjs.forEach(function (g, id) {
        var cx = Math.floor(id / 64), cz = id % 64;
        var dd = Math.hypot(cx - pcx, cz - pcz);
        if (dd > keepR) toDrop.push([dd, id, g]);
        else kept.push([dd, id, g]);
      });

      if (kept.length > maxChunks) {
        kept.sort(function (a, b) { return b[0] - a[0]; });
        var over = kept.length - maxChunks;
        for (var k = 0; k < over; k++) {
          if (deep || kept[k][0] > 1.5) toDrop.push(kept[k]);
        }
      }

      if (!toDrop.length) return 0;
      toDrop.sort(function (a, b) { return b[0] - a[0]; });

      var t0 = performance.now();
      var maxMs = isTeleport ? 25 : 6;
      for (var i = 0; i < toDrop.length; i++) {
        var id = toDrop[i][1], g = toDrop[i][2];
        if (!chunkObjs.has(id)) continue;
        disposeGroup(g);
        chunkObjs.delete(id);
        try { if (typeof chunkLists !== 'undefined' && chunkLists) chunkLists.delete(id); } catch (_) {}
        /* Do NOT re-dirty evicted out-of-radius chunks; queueVicinityDirty handles chunks when player enters range */
        try { if (typeof dirtyCh !== 'undefined' && dirtyCh) dirtyCh.delete(id); } catch (_) {}
        removed++;
        if (!isTeleport && removed >= 8 && performance.now() - t0 > maxMs) break;
        if (isTeleport && !deep && performance.now() - t0 > maxMs) break;
      }

      if (removed > 0) {
        U.evictedSurface += removed;
        U.lastEvicted = removed;
        try { if (typeof rebuild === 'function') rebuild._unloaded = true; } catch (_) {}
      }
    } catch (e) { ERR('evictSurf', e); }
    return removed;
  }

  /* 2. Dynamic deep-cave / Agartha (__c324 / earth324) horizontal + vertical eviction & slab cache pruning */
  function evictDeepOutOfVicinity(isTeleport) {
    var removed = 0;
    try {
      if (isOff() || typeof started === 'undefined' || !started || typeof P === 'undefined' || !P) return 0;
      var ch = chSize();
      var ph = isPhone();
      var pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      var maxR = ph ? 3 : 4;

      /* Prune cave1403 keep set so c324 can release old keys */
      var c14 = WIN.__cave1403;
      if (c14 && c14.c324Keep && typeof c14.c324Keep.forEach === 'function') {
        var staleKeys = [];
        c14.c324Keep.forEach(function (k) {
          if (typeof k !== 'string') return;
          var comma = k.indexOf(',');
          if (comma < 0) return;
          var kx = Number(k.slice(0, comma)), kz = Number(k.slice(comma + 1));
          if (Math.max(Math.abs(kx - pcx), Math.abs(kz - pcz)) > maxR) staleKeys.push(k);
        });
        for (var i = 0; i < staleKeys.length; i++) {
          Set.prototype.delete.call(c14.c324Keep, staleKeys[i]);
          removed++;
        }
      }

      /* Directly evict horizontal AND vertical (upper/lower spiral floor) meshes from earth324 */
      var C = WIN.__c324;
      var root = getEarth324();
      if (root && root.children && root.children.length) {
        var rx = root.position ? root.position.x : 0;
        var ry = root.position ? root.position.y : 0;
        var rz = root.position ? root.position.z : 0;
        var toEvict = [];
        for (var j = 0; j < root.children.length; j++) {
          var g = root.children[j];
          if (!g || !g.position) continue;
          var gcx = Math.round((g.position.x + rx) / ch) + 1;
          var gcz = Math.round((g.position.z + rz) / ch) + 1;
          var gyCenter = (g.position.y + ry) + 36; /* c324 band height NB = 72 */
          var hDist = Math.max(Math.abs(gcx - pcx), Math.abs(gcz - pcz));
          var vDist = Math.abs(gyCenter - P.y);
          var farH = hDist > (maxR + 0.5);
          var farV = vDist > 52;
          if (farH || farV) {
            toEvict.push([g, gcx, gcz, farV]);
          }
        }
        for (var m = 0; m < toEvict.length; m++) {
          var item = toEvict[m];
          disposeGroup(item[0]);
          removed++;
          if (item[3]) U.evictedDeepVert++;
          /* If still horizontally nearby, mark dirty in c324 so it remeshes cleanly at the current vertical band */
          if (C && C.dirty && Math.max(Math.abs(item[1] - pcx), Math.abs(item[2] - pcz)) <= maxR) {
            C.dirty.add(item[1] + ',' + item[2]);
          }
        }
      }

      /* Prune __c324.cache slabs that are vertically or horizontally far so descending spiral floors never bloat RAM */
      if (C && C.cache && typeof C.cache.forEach === 'function') {
        var maxSlabs = ph ? 320 : 600;
        if (isTeleport || C.cache.size > maxSlabs) {
          var dropSlabs = [];
          C.cache.forEach(function (_val, key) {
            if (typeof key !== 'string') return;
            var bar = key.lastIndexOf('|');
            if (bar < 0) return;
            var parts = key.slice(bar + 1).split(',');
            if (parts.length < 3) return;
            var scx = Number(parts[0]), scz = Number(parts[1]), ssy = Number(parts[2]);
            if (Math.abs(ssy - P.y) > 56 || Math.max(Math.abs(scx - pcx), Math.abs(scz - pcz)) > (maxR + 2)) {
              dropSlabs.push(key);
            }
          });
          for (var s = 0; s < dropSlabs.length; s++) {
            C.cache.delete(dropSlabs[s]);
            U.evictedCacheSlabs++;
          }
        }
      }

      if (C && C.dirty && typeof C.dirty.clear === 'function' && C.dirty.size > 48) {
        C.dirty.clear();
      }
      if (removed > 0) U.evictedDeep += removed;
    } catch (e) { ERR('evictDeep', e); }
    return removed;
  }

  /* 3. Queue ONLY active-bubble vicinity chunks (never distant chunks) */
  function queueVicinityDirty() {
    try {
      if (typeof dirtyCh === 'undefined' || !dirtyCh || typeof P === 'undefined' || !P) return;
      if (isDeepUnderground()) { dirtyCh.clear(); return; }
      var ch = chSize();
      var dims = worldDims(), ncx = Math.ceil(dims[0] / ch), ncz = Math.ceil(dims[1] / ch);
      var R = Math.ceil(viewRadius());
      var pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);

      /* Prune stale out-of-radius entries from dirtyCh so old location is never rebuilt */
      dirtyCh.forEach(function (id) {
        var dcx = Math.floor(id / 64), dcz = id % 64;
        if (Math.max(Math.abs(dcx - pcx), Math.abs(dcz - pcz)) > R + 1) dirtyCh.delete(id);
      });

      var x0 = Math.max(0, pcx - R), x1 = Math.min(ncx - 1, pcx + R);
      var z0 = Math.max(0, pcz - R), z1 = Math.min(ncz - 1, pcz + R);
      for (var cx = x0; cx <= x1; cx++) {
        for (var cz = z0; cz <= z1; cz++) {
          var id = cx * 64 + cz;
          if (typeof chunkObjs === 'undefined' || !chunkObjs.has(id)) dirtyCh.add(id);
        }
      }
    } catch (e) { ERR('qDirty', e); }
  }

  /* 4. Time-budgeted spiral landing & streaming pump (surface + deep c324) */
  var tpUntil = 0;
  var voidGuardUntil = 0;

  function surfNow390() {
    try { if (window.__noSurfCaveSkip390) return false; if (typeof P === 'undefined' || !P || typeof solidTop !== 'function') return false; return !(P.y < solidTop(P.x, P.z) - 3); } catch (_) { return false; }
  }

  function needsDeepPump() {
    try {
      if (typeof P === 'undefined' || !P) return false;
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return false;
      if (P.y < 10) return true;
      var dims = worldDims();
      if (P.z < 24 || P.x < 24 || P.x > dims[0] - 24 || P.z > dims[1] - 24) return true;
    } catch (_) {}
    return false;
  }

  function pumpDeepC324(maxMs, maxTicks) {
    var ran = 0;
    try {
      var C = WIN.__c324;
      if (!C || typeof C.tickNow !== 'function') return 0;
      var t0 = performance.now();
      for (var i = 0; i < maxTicks; i++) {
        C.tickNow();
        ran++;
        U.deepTicks++;
        if (performance.now() - t0 >= maxMs) break;
      }
    } catch (e) { ERR('deepPump', e); }
    return ran;
  }

  function buildNearestVicinitySlice(maxMs, maxCount) {
    var built = 0;
    try {
      if (isOff() || typeof started === 'undefined' || !started || typeof P === 'undefined' || !P) return 0;
      if (needsDeepPump() && performance.now() < tpUntil && !surfNow390()) {
        pumpDeepC324(maxMs, isPhone() ? 2 : 3);
      }
      if (isDeepUnderground()) return 0;
      if (typeof chunkObjs === 'undefined' || !chunkObjs || typeof buildChunk !== 'function') return 0;

      var ch = chSize();
      var dims = worldDims(), ncx = Math.ceil(dims[0] / ch), ncz = Math.ceil(dims[1] / ch);
      var R = Math.ceil(viewRadius());
      var pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      var x0 = Math.max(0, pcx - R), x1 = Math.min(ncx - 1, pcx + R);
      var z0 = Math.max(0, pcz - R), z1 = Math.min(ncz - 1, pcz + R);
      var lx = -Math.sin(P.yaw || 0), lz = -Math.cos(P.yaw || 0);

      var missing = [];
      for (var cx = x0; cx <= x1; cx++) {
        for (var cz = z0; cz <= z1; cz++) {
          var dx = cx - pcx, dz = cz - pcz;
          var d = Math.hypot(dx, dz);
          if (d > R + 0.15) continue;
          var id = cx * 64 + cz;
          if (!chunkObjs.has(id)) {
            var front = d > 0.5 ? Math.max(0, (dx * lx + dz * lz) / d) : 1;
            var score = (d <= 1.5 ? d - 10 : d) - 0.65 * front;
            missing.push([score, cx, cz, id]);
          }
        }
      }

      if (!missing.length) {
        if (tpUntil > 0 && performance.now() > voidGuardUntil - 600) { tpUntil = 0; U.tpActive = 0; }
        return 0;
      }

      missing.sort(function (a, b) { return a[0] - b[0]; });
      var t0 = performance.now();
      for (var i = 0; i < missing.length && built < maxCount; i++) {
        var m = missing[i];
        try {
          callBuildChunkDirect(m[1], m[2]);
          if (typeof dirtyCh !== 'undefined' && dirtyCh) dirtyCh.delete(m[3]);
          built++;
          U.landingBuilt++;
        } catch (e) { ERR('build', e); break; }
        if (performance.now() - t0 >= maxMs) break;
      }
    } catch (e) { ERR('slice', e); }
    return built;
  }

  /* 5. Camera Frustum Culling for BOTH surface chunks and earth324 deep-cave meshes */
  var _fr = null, _fm = null, _fb = null;
  function applyFrustumCull(cam) {
    try {
      if (typeof THREE === 'undefined' || !cam || !cam.projectionMatrix || !cam.matrixWorldInverse) return;
      if (!_fr) { _fr = new THREE.Frustum(); _fm = new THREE.Matrix4(); _fb = new THREE.Box3(); }
      cam.updateMatrixWorld();
      _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      _fr.setFromProjectionMatrix(_fm);

      var ch = chSize();
      var pcx = (typeof P !== 'undefined' && P) ? Math.floor(P.x / ch) : 0;
      var pcz = (typeof P !== 'undefined' && P) ? Math.floor(P.z / ch) : 0;

      /* Frustum-cull earth324 deep-cave / Agartha meshes (previously never frustum-culled!) */
      var root = getEarth324();
      var culledDeep = 0;
      if (root && root.visible && root.children && root.children.length) {
        var rx = root.position ? root.position.x : 0;
        var ry = root.position ? root.position.y : 0;
        var rz = root.position ? root.position.z : 0;
        for (var i = 0; i < root.children.length; i++) {
          var g = root.children[i];
          if (!g || !g.position) continue;
          var gcx = Math.round((g.position.x + rx) / ch) + 1;
          var gcz = Math.round((g.position.z + rz) / ch) + 1;
          if (Math.max(Math.abs(gcx - pcx), Math.abs(gcz - pcz)) <= 1) {
            g.visible = true;
            continue;
          }
          var bx0 = gcx * ch - 4, bz0 = gcz * ch - 4;
          var by0 = (g.position.y + ry) - 4;
          _fb.min.set(bx0, by0, bz0);
          _fb.max.set(bx0 + ch + 8, by0 + 80, bz0 + ch + 8);
          var vis = _fr.intersectsBox(_fb);
          g.visible = vis;
          if (!vis) culledDeep++;
        }
      }
      U.frustumCulledDeep = culledDeep;

      /* Frustum-cull surface chunks (chunkObjs) */
      var culledSurf = 0;
      if (typeof chunkObjs !== 'undefined' && chunkObjs && chunkObjs.size && typeof blockGroup !== 'undefined' && blockGroup && blockGroup.visible) {
        var hh = (typeof H === 'number' && H > 0) ? H : 128;
        chunkObjs.forEach(function (g, id) {
          if (!g) return;
          var cx = Math.floor(id / 64), cz = id % 64;
          if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) <= 1) {
            g.visible = true;
            return;
          }
          _fb.min.set(cx * ch - 2, -4, cz * ch - 2);
          _fb.max.set((cx + 1) * ch + 2, hh + 4, (cz + 1) * ch + 2);
          var vis = _fr.intersectsBox(_fb);
          g.visible = vis;
          if (!vis) culledSurf++;
        });
      }
      U.frustumCulledSurface = culledSurf;
    } catch (e) { ERR('frustum', e); }
  }

  var lastTpAt = 0;
  function onTeleport(reason) {
    if (isOff()) return;
    try {
      var now = performance.now();
      if (reason === 'posJump' && (now - lastTpAt) < 400) return;
      lastTpAt = now;
      if (typeof P !== 'undefined' && P) { lastPx = P.x; lastPy = P.y; lastPz = P.z; }
      U.teleports++;
      U.lastReason = reason || 'jump';
      tpUntil = now + 4500;
      voidGuardUntil = now + 1800;
      U.tpActive = 1;

      /* Prevent dirtyAll from re-queuing all 1,100+ chunks across the entire map */
      try { if (typeof dirtyAll !== 'undefined' && dirtyAll) dirtyAll = false; } catch (_) {}

      /* Update blockGroup visibility immediately for surface vs deep transition */
      var deep = isDeepUnderground();
      try {
        if (typeof blockGroup !== 'undefined' && blockGroup) blockGroup.visible = !deep;
      } catch (_) {}

      /* Immediately drop old area chunks (surface + deep) so GPU RAM & draw calls drop first */
      evictOutOfVicinity(true);
      evictDeepOutOfVicinity(true);
      queueVicinityDirty();

      /* Immediately build player's landing pad (surface and/or c324 deep/cliff) */
      var ph = isPhone();
      buildNearestVicinitySlice(ph ? 16 : 24, ph ? 3 : 5);
    } catch (e) { ERR('onTp', e); }
  }
  U.onTeleport = onTeleport;
  U.evictNow = function () { return evictOutOfVicinity(true) + evictDeepOutOfVicinity(true); };

  /* Hook all known teleport entry points */
  function hookTeleports() {
    try {
      if (typeof safeTeleport === 'function' && !safeTeleport.__ds345) {
        var st0 = safeTeleport;
        var stW = function () {
          var r = st0.apply(this, arguments);
          onTeleport('safeTeleport');
          return r;
        };
        stW.__ds345 = 1;
        safeTeleport = stW;
        try { WIN.safeTeleport = stW; } catch (_) {}
      }
    } catch (_) {}
    try {
      if (WIN.__mapTp && typeof WIN.__mapTp.teleport === 'function' && !WIN.__mapTp.teleport.__ds345) {
        var mt0 = WIN.__mapTp.teleport;
        var mtW = function () {
          var r = mt0.apply(this, arguments);
          onTeleport('mapTp');
          return r;
        };
        mtW.__ds345 = 1;
        WIN.__mapTp.teleport = mtW;
      }
    } catch (_) {}
    try {
      if (WIN.__agw) {
        if (typeof WIN.__agw.toMouth === 'function' && !WIN.__agw.toMouth.__ds345) {
          var tm0 = WIN.__agw.toMouth;
          var tmW = function () {
            var r = tm0.apply(this, arguments);
            if (r) onTeleport('agwMouth');
            return r;
          };
          tmW.__ds345 = 1;
          WIN.__agw.toMouth = tmW;
        }
        if (typeof WIN.__agw.toCity === 'function' && !WIN.__agw.toCity.__ds345) {
          var tc0 = WIN.__agw.toCity;
          var tcW = function () {
            var r = tc0.apply(this, arguments);
            if (r) onTeleport('agwCity');
            return r;
          };
          tcW.__ds345 = 1;
          WIN.__agw.toCity = tcW;
        }
      }
    } catch (_) {}
  }

  var lastPx = null, lastPy = null, lastPz = null, lastDeepY = null, lastChunkKey = '';
  var lastEvictMs = 0;

  function hookRender() {
    try {
      if (U.__renderHooked || typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function' || renderer.render.__ds345) return;
      U.__renderHooked = 1;
      var origRender = renderer.render;
      var wrappedRender = function (sc, cam) {
        var isMain = (typeof scene !== 'undefined' && sc === scene && typeof camera !== 'undefined' && cam === camera);
        if (isMain && !isOff() && typeof started !== 'undefined' && started && typeof P !== 'undefined' && P) {
          var now = performance.now();

          /* Detect any teleport immediately on the very next frame */
          if (lastPx !== null) {
            var dx = P.x - lastPx, dy = P.y - lastPy, dz = P.z - lastPz;
            if (Math.hypot(dx, dz) > 32 || Math.abs(dy) > 20) {
              onTeleport('posJump');
            }
          }
          lastPx = P.x; lastPy = P.y; lastPz = P.z;

          /* Brief void-fall clamp while the player's own chunk is finishing its landing build */
          if (now < voidGuardUntil && typeof P.vy === 'number' && P.vy < 0) {
            var ch = chSize();
            var myId = Math.floor(P.x / ch) * 64 + Math.floor(P.z / ch);
            var surfaceReady = (typeof chunkObjs !== 'undefined' && chunkObjs && chunkObjs.has(myId));
            var deepReady = !!(WIN.__c324 && WIN.__c324.mk);
            if ((needsDeepPump() && !deepReady) || (!isDeepUnderground() && !needsDeepPump() && !surfaceReady)) {
              P.vy = 0;
              U.voidSaves++;
            }
          }

          /* Pump landing chunks fast during teleport window; otherwise gentle background spiral fill */
          var ph = isPhone();
          if (now < tpUntil) {
            U.tpActive = 1;
            buildNearestVicinitySlice(ph ? 10 : 16, ph ? 2 : 4);
          } else {
            if (U.tpActive) U.tpActive = 0;
            /* Steady spiral fill paced cleanly so slow/mobile frames never choke */
            if (!isDeepUnderground() && (now - (U._lastSpiral355 || 0)) >= (ph ? 120 : 50)) {
              U._lastSpiral355 = now;
              buildNearestVicinitySlice(ph ? 4 : 8, ph ? 1 : 2);
            }
          }

          /* Continuous dynamic eviction on chunk crossing, 14m vertical descent, or every 1500ms */
          var ch2 = chSize();
          var deep = isDeepUnderground();
          var ck = Math.floor(P.x / ch2) + ',' + Math.floor(P.z / ch2) + ',' + (deep ? 'd' : 's');
          var vertMove = (lastDeepY === null) || Math.abs(P.y - lastDeepY) >= 14;
          if (ck !== lastChunkKey || vertMove || now - lastEvictMs > 1500) {
            lastChunkKey = ck;
            if (vertMove) lastDeepY = P.y;
            lastEvictMs = now;
            evictOutOfVicinity(false);
            if (deep || needsDeepPump()) evictDeepOutOfVicinity(false);
            if (!deep) queueVicinityDirty();
          }

          /* Enforce surface visibility separation (zero floating overhead surface when deep underground) */
          try {
            if (typeof blockGroup !== 'undefined' && blockGroup) {
              if (deep) blockGroup.visible = false;
              else if (P.y >= -8 && !blockGroup.visible) blockGroup.visible = true;
            }
          } catch (_) {}

          /* Apply camera frustum culling to both surface chunks and earth324 deep-cave meshes */
          applyFrustumCull(cam);
        }
        return origRender.apply(this, arguments);
      };
      wrappedRender.__ds345 = 1;
      renderer.render = wrappedRender;
    } catch (e) { ERR('render', e); }
  }

  U.stats = function () {
    var sz = 0, deepSz = 0, cacheSz = 0;
    try { if (typeof chunkObjs !== 'undefined' && chunkObjs) sz = chunkObjs.size; } catch (_) {}
    try { var r = getEarth324(); if (r && r.children) deepSz = r.children.length; } catch (_) {}
    try { if (WIN.__c324 && WIN.__c324.cache) cacheSz = WIN.__c324.cache.size; } catch (_) {}
    return {
      ver: U.ver, on: U.on, teleports: U.teleports, evictedSurface: U.evictedSurface,
      evictedDeep: U.evictedDeep, evictedDeepVert: U.evictedDeepVert, evictedCacheSlabs: U.evictedCacheSlabs,
      landingBuilt: U.landingBuilt, deepTicks: U.deepTicks, voidSaves: U.voidSaves,
      loadedChunks: sz, loadedDeepChunks: deepSz, c324CacheSlabs: cacheSz,
      frustumCulledSurface: U.frustumCulledSurface, frustumCulledDeep: U.frustumCulledDeep,
      tpActive: U.tpActive, lastReason: U.lastReason, err: U.err
    };
  };

  function init() {
    hookTeleports();
    hookRender();
  }
  init();
  { let _n = 0; const _iv = setInterval(() => { init(); if (++_n >= 40) clearInterval(_iv); }, 600); }
})(typeof window !== 'undefined' ? window : this);
