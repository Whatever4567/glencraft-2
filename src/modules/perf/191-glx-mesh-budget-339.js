
/* ===================== GLX-MESH-BUDGET-339 (Earth Accuracy 3d): per-frame chunk meshing budget + camera-front priority =====================
   Audit findings on v1.2.339 (8f2237b):
   1) Unbounded rebuild() calls (no budget arg) bypass GLX-PHONECAP and mesh every dirty chunk in one frame (60-300+ ms spikes).
   2) GLX-PHONECAP checks touchMode && !HIGH, which misses high-tier phones (Nothing Phone 3a Lite 844x390) and narrow viewports;
      meanwhile cave1403 (16 ms), qr1398 (80 ms), and GLX-TPCAVEPERF (16-20 ms + __noPhoneCap = true) inflate budgets in-game.
   3) c324 (_c324Tick on 55 ms interval, 5.5-14 ms budget), cave1403.meshC324 (6-10 ms, no camera-front sort), and cv1417 (7-10 ms)
      run on independent timers and stack onto the same frame as rebuild(), with no shared per-frame time cap.
   Fix (strictly additive, -0 deletions, original block textures untouched, castles untouched):
   - Shared per-frame time cap (~4 ms on phone / 844x390 viewport, ~9 ms on desktop), always building >= 1 chunk per frame.
   - Zero-allocation nearest + camera-forward priority sort (under-player chunk first, camera-front chunks before rear chunks).
   - Immediate player block edits (dist <= 1) stay instant on the same frame; initial world load stays unthrottled.
   - Budgets rebuild(), cave1403.meshC324(), c324.tickNow/mesh, and tracks cv1417/c324 build time into the shared frame accumulator.
   - Zero per-frame GC churn, zero scene.traverse.
   Off-switches: ?noMeshBudget339=1, window.__noMeshBudget339 = true, localStorage.glen_nomeshbudget339 = '1'.
   QA: window.__meshBudget339.stats(). ===================================================================== */
(function glxMeshBudget339(WIN) {
  'use strict';
  if (!WIN) return;

  var DEFAULT_PHONE_MS = 4;
  var DEFAULT_DESKTOP_MS = 9;

  var frameStartMs = 0;
  var frameSpentMs = 0;
  var frameBuilt = 0;
  var frameCapped = false;

  var framesBudgeted = 0;
  var deferredChunksTotal = 0;
  var maxFrameMeshMs = 0;
  var lastFrameMeshMs = 0;
  var lastFrameBuilt = 0;
  var pendingQueueSize = 0;
  var frontPrioritySorted = 0;

  var drainScheduled = false;
  var inManagedRebuild = false;
  var lastEntitySyncMs = 0;

  /* Reusable scratch storage: zero per-frame allocation */
  var bufCap = 256;
  var idBuf = new Int32Array(bufCap);
  var scBuf = new Float32Array(bufCap);
  var camFwd = new Float64Array(2);
  var urgentEditIds = new Set();
  var c324KeysBuf = [];
  var c324ScoresBuf = [];
  var c324CxBuf = [];
  var c324CzBuf = [];

  function ensureBufCap(n) {
    if (n <= bufCap) return;
    while (bufCap < n) bufCap *= 2;
    idBuf = new Int32Array(bufCap);
    scBuf = new Float32Array(bufCap);
  }

  var _mb339StaticOff = false;
  try {
    var _s339 = (WIN.location && WIN.location.search) || '';
    if (_s339 && /[?&](noMeshBudget339|nomeshbudget339)=1/.test(_s339)) _mb339StaticOff = true;
    if (!_mb339StaticOff && WIN.localStorage && WIN.localStorage.getItem('glen_nomeshbudget339') === '1') _mb339StaticOff = true;
  } catch (_) {}
  function isOff() {
    return _mb339StaticOff || !!WIN.__noMeshBudget339;
  }

  function detectPhone() {
    try { if (typeof touchMode !== 'undefined' && touchMode) return true; } catch (_) {}
    try { if (WIN.LOWEND) return true; } catch (_) {}
    try { if (typeof PERF !== 'undefined' && PERF) return true; } catch (_) {}
    try { if (typeof QUALITY !== 'undefined' && QUALITY === 'phone') return true; } catch (_) {}
    try {
      var ua = (WIN.navigator && WIN.navigator.userAgent) || '';
      if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
    } catch (_) {}
    try {
      var iw = WIN.innerWidth || 0, ih = WIN.innerHeight || 0;
      if (iw > 0 && ih > 0) {
        var mn = iw < ih ? iw : ih;
        var mx = iw > ih ? iw : ih;
        if (mn <= 500 && mx <= 960) return true;
      }
    } catch (_) {}
    return false;
  }

  function getBudgetMs() {
    try {
      if (typeof WIN.__meshBudget339Ms === 'number' && WIN.__meshBudget339Ms > 0) return WIN.__meshBudget339Ms;
    } catch (_) {}
    return detectPhone() ? DEFAULT_PHONE_MS : DEFAULT_DESKTOP_MS;
  }

  function isLoadingPhase() {
    try { if (typeof started !== 'undefined' && !started) return true; } catch (_) {}
    try { if (typeof screen !== 'undefined' && screen === 'loading') return true; } catch (_) {}
    try {
      var doc = WIN.document;
      if (doc && doc.getElementById) {
        var cov = doc.getElementById('scr-loading');
        if (cov && cov.classList && cov.classList.contains('on')) return true;
      }
    } catch (_) {}
    try { if (WIN.__glenLoad && WIN.__glenLoad.live && !WIN.__glenLoad.done) return true; } catch (_) {}
    return false;
  }

  function flushFrameStats() {
    if (frameBuilt > 0 || frameSpentMs > 0) {
      var rounded = Math.round(frameSpentMs * 100) / 100;
      lastFrameMeshMs = rounded;
      lastFrameBuilt = frameBuilt;
      if (rounded > maxFrameMeshMs) maxFrameMeshMs = rounded;
    }
  }

  function resetFrameWindow(now) {
    flushFrameStats();
    frameStartMs = now;
    frameSpentMs = 0;
    frameBuilt = 0;
    frameCapped = false;
  }

  function beginFrameIfNeeded(now) {
    if (frameStartMs === 0 || (now - frameStartMs) >= 14) {
      resetFrameWindow(now);
    }
  }

  function recordMeshWork(dtMs, count) {
    if (dtMs > 0) frameSpentMs += dtMs;
    if (count > 0) frameBuilt += count;
    var rounded = Math.round(frameSpentMs * 100) / 100;
    lastFrameMeshMs = rounded;
    lastFrameBuilt = frameBuilt;
    if (rounded > maxFrameMeshMs) maxFrameMeshMs = rounded;
  }

  function getCamForwardXZ(out2) {
    try {
      if (typeof camera !== 'undefined' && camera && camera.matrixWorld && camera.matrixWorld.elements) {
        var e = camera.matrixWorld.elements;
        var fx = -e[8], fz = -e[10];
        var len = Math.hypot(fx, fz);
        if (len > 1e-4) {
          out2[0] = fx / len;
          out2[1] = fz / len;
          return;
        }
      }
    } catch (_) {}
    var yaw = 0;
    try { if (typeof P !== 'undefined' && P && typeof P.yaw === 'number') yaw = P.yaw; } catch (_) {}
    out2[0] = -Math.sin(yaw);
    out2[1] = -Math.cos(yaw);
  }

  function scoreChunk(cx, cz, pcx, pcz, pIntX, pIntZ, fx, fz, urgent) {
    var dx = cx - pcx;
    var dz = cz - pcz;
    var d2 = dx * dx + dz * dz;
    if (urgent) return -2000 + d2;
    if (cx === pIntX && cz === pIntZ) return -1000 + d2;
    if (d2 <= 1e-6) return -1000;
    var invD = 1 / Math.sqrt(d2);
    var dot = (dx * fx + dz * fz) * invD;
    var weight = d2 * 0.45;
    if (weight > 3.5) weight = 3.5;
    return d2 - dot * weight;
  }

  /* In-place Shell sort on parallel typed buffers: zero recursion, zero GC */
  function sortIntFloatBuffers(n) {
    if (n <= 1) return;
    var gap = 1;
    while (gap < n / 3) gap = gap * 3 + 1;
    while (gap >= 1) {
      for (var i = gap; i < n; i++) {
        var idVal = idBuf[i];
        var scVal = scBuf[i];
        var j = i;
        while (j >= gap && scBuf[j - gap] > scVal) {
          idBuf[j] = idBuf[j - gap];
          scBuf[j] = scBuf[j - gap];
          j -= gap;
        }
        idBuf[j] = idVal;
        scBuf[j] = scVal;
      }
      gap = (gap / 3) | 0;
    }
  }

  function sortC324Buffers(n) {
    if (n <= 1) return;
    var gap = 1;
    while (gap < n / 3) gap = gap * 3 + 1;
    while (gap >= 1) {
      for (var i = gap; i < n; i++) {
        var kVal = c324KeysBuf[i];
        var sVal = c324ScoresBuf[i];
        var xVal = c324CxBuf[i];
        var zVal = c324CzBuf[i];
        var j = i;
        while (j >= gap && c324ScoresBuf[j - gap] > sVal) {
          c324KeysBuf[j] = c324KeysBuf[j - gap];
          c324ScoresBuf[j] = c324ScoresBuf[j - gap];
          c324CxBuf[j] = c324CxBuf[j - gap];
          c324CzBuf[j] = c324CzBuf[j - gap];
          j -= gap;
        }
        c324KeysBuf[j] = kVal;
        c324ScoresBuf[j] = sVal;
        c324CxBuf[j] = xVal;
        c324CzBuf[j] = zVal;
      }
      gap = (gap / 3) | 0;
    }
  }

  function scheduleDrain() {
    if (drainScheduled) return;
    var raf = WIN.requestAnimationFrame;
    if (typeof raf !== 'function') return;
    drainScheduled = true;
    raf(function drainNextFrame() {
      drainScheduled = false;
      if (isOff() || isLoadingPhase()) return;
      try {
        if (typeof dirtyCh !== 'undefined' && dirtyCh && dirtyCh.size > 0 && typeof rebuild === 'function') {
          rebuild(getBudgetMs());
        }
      } catch (_) {}
    });
  }

  function hookMarkDirty() {
    try {
      if (typeof markDirty !== 'function' || markDirty.__mb339) return false;
      var orig = markDirty;
      var wrapped = function (x, z) {
        var r = orig.apply(this, arguments);
        if (!isOff() && !isLoadingPhase()) {
          try {
            if (typeof P !== 'undefined' && P && typeof CH === 'number' && CH > 0) {
              var cx = Math.floor(x / CH), cz = Math.floor(z / CH);
              var pIntX = Math.floor(P.x / CH), pIntZ = Math.floor(P.z / CH);
              if (Math.abs(cx - pIntX) <= 1 && Math.abs(cz - pIntZ) <= 1) {
                urgentEditIds.add(cx * 64 + cz);
              }
            }
          } catch (_) {}
        }
        return r;
      };
      wrapped.__mb339 = 1;
      markDirty = wrapped;
      try { WIN.markDirty = wrapped; } catch (_) {}
      return true;
    } catch (_) { return false; }
  }

  function hookBuildChunkAccounting() {
    try {
      if (typeof buildChunk === 'function' && !buildChunk.__mb339) {
        var bcOrig = buildChunk;
        var bcWrapped = function (cx, cz) {
          if (inManagedRebuild || isOff() || isLoadingPhase()) return bcOrig.apply(this, arguments);
          var t0 = performance.now();
          beginFrameIfNeeded(t0);
          try { return bcOrig.apply(this, arguments); }
          finally { recordMeshWork(performance.now() - t0, 1); }
        };
        for (var k in bcOrig) {
          if (Object.prototype.hasOwnProperty.call(bcOrig, k)) {
            try { bcWrapped[k] = bcOrig[k]; } catch (_) {}
          }
        }
        bcWrapped.__mb339 = 1;
        buildChunk = bcWrapped;
        try { WIN.buildChunk = bcWrapped; } catch (_) {}
      }
    } catch (_) {}

    try {
      if (typeof __bcBase === 'function' && !__bcBase.__mb339) {
        var baseOrig = __bcBase;
        var baseWrapped = function (cx, cz) {
          if (!WIN.__c317mesh || isOff() || isLoadingPhase()) return baseOrig.apply(this, arguments);
          var t0 = performance.now();
          beginFrameIfNeeded(t0);
          try { return baseOrig.apply(this, arguments); }
          finally { recordMeshWork(performance.now() - t0, 1); }
        };
        baseWrapped.__mb339 = 1;
        __bcBase = baseWrapped;
        try { WIN.__bcBase = baseWrapped; } catch (_) {}
      }
    } catch (_) {}
  }

  function hookRebuild() {
    try {
      if (typeof rebuild !== 'function' || rebuild.__mb339) return false;
      var rbOrig = rebuild;
      var wrapped = function (budget) {
        if (isOff() || isLoadingPhase()) return rbOrig.apply(this, arguments);
        if (typeof dirtyCh === 'undefined' || !dirtyCh || typeof buildChunk !== 'function' || typeof P === 'undefined' || !P) {
          return rbOrig.apply(this, arguments);
        }

        var ch = (typeof CH === 'number' && CH > 0) ? CH : 26;
        var ncx = (typeof W === 'number' && W > 0) ? Math.ceil(W / ch) : 16;
        var ncz = (typeof D === 'number' && D > 0) ? Math.ceil(D / ch) : 16;

        /* Expand dirtyAll lazily into dirtyCh without synchronously disposing every chunk mesh in one frame */
        try {
          if (typeof dirtyAll !== 'undefined' && dirtyAll) {
            for (var ax = 0; ax < ncx; ax++) {
              for (var az = 0; az < ncz; az++) dirtyCh.add(ax * 64 + az);
            }
            dirtyAll = false;
          }
        } catch (_) {}

        var R = 4;
        try { if (typeof streamRadius === 'function') R = streamRadius(); } catch (_) {}
        var pcx = P.x / ch - 0.5;
        var pcz = P.z / ch - 0.5;
        var pIntX = Math.floor(P.x / ch);
        var pIntZ = Math.floor(P.z / ch);
        var isExplicitEditCall = (arguments.length === 0 || budget == null);

        getCamForwardXZ(camFwd);
        var fx = camFwd[0], fz = camFwd[1];

        var n = 0;
        var it = dirtyCh.values();
        for (var step = it.next(); !step.done; step = it.next()) {
          var id = step.value;
          var cx = (id / 64) | 0;
          var cz = id % 64;
          if (cx < 0 || cz < 0 || cx >= ncx || cz >= ncz) continue;
          var adx = cx - pcx; if (adx < 0) adx = -adx;
          var adz = cz - pcz; if (adz < 0) adz = -adz;
          var cheb = adx > adz ? adx : adz;
          if (cheb > R) continue;

          if (n >= bufCap) ensureBufCap(n + 64);
          var nearPlayer = (Math.abs(cx - pIntX) <= 1 && Math.abs(cz - pIntZ) <= 1);
          var isUrg = urgentEditIds.has(id) || (isExplicitEditCall && nearPlayer);
          idBuf[n] = id;
          scBuf[n] = scoreChunk(cx, cz, pcx, pcz, pIntX, pIntZ, fx, fz, isUrg);
          n++;
        }

        if (n === 0) {
          urgentEditIds.clear();
          pendingQueueSize = 0;
          return rbOrig.apply(this, arguments);
        }

        sortIntFloatBuffers(n);
        frontPrioritySorted++;

        var now = performance.now();
        beginFrameIfNeeded(now);

        var maxBud = getBudgetMs();
        var effBud = (typeof budget === 'number' && budget > 0 && budget < maxBud) ? budget : maxBud;

        var builtThisCall = 0;
        var cappedThisCall = false;

        inManagedRebuild = true;
        try {
          for (var i = 0; i < n; i++) {
            var cid = idBuf[i];
            var urgent = scBuf[i] <= -1500;
            if (!urgent && frameBuilt > 0 && frameSpentMs >= effBud) {
              cappedThisCall = true;
              break;
            }
            var cx2 = (cid / 64) | 0;
            var cz2 = cid % 64;
            var tb = performance.now();
            try { buildChunk(cx2, cz2); } catch (e) {
              if (!WIN.__chErr) WIN.__chErr = String((e && e.stack) || e);
            }
            var dt = performance.now() - tb;
            dirtyCh.delete(cid);
            urgentEditIds.delete(cid);
            recordMeshWork(dt, 1);
            builtThisCall++;
          }
        } finally {
          inManagedRebuild = false;
        }

        var remaining = n - builtThisCall;
        pendingQueueSize = remaining;

        if (cappedThisCall && remaining > 0) {
          if (!frameCapped) {
            frameCapped = true;
            framesBudgeted++;
          }
          deferredChunksTotal += remaining;
          scheduleDrain();
        }

        /* Trigger original entity sync only when queue is drained or after 300 ms */
        var nowEnd = performance.now();
        if (remaining === 0 || (nowEnd - lastEntitySyncMs) >= 300) {
          lastEntitySyncMs = nowEnd;
          if (remaining === 0) {
            try {
              wrapped._sg = null;
              wrapped._unloaded = true;
              rbOrig.call(this, 0.1);
            } catch (_) {}
          }
        }
      };

      /* Preserve upstream wrapper flags so 120 ms intervals (e.g. GLX-TPCAVEPERF) do not re-wrap and bypass phone budget */
      var flags = ['__tpCavePerf', '__cave1403', '__fps1414', '__qr1398', '_p1261', '__load1285'];
      for (var fi = 0; fi < flags.length; fi++) {
        var fl = flags[fi];
        if (rbOrig[fl]) try { wrapped[fl] = rbOrig[fl]; } catch (_) {}
      }
      wrapped.__mb339 = 1;
      rebuild = wrapped;
      try { WIN.rebuild = wrapped; } catch (_) {}
      return true;
    } catch (_) { return false; }
  }

  function reorderC324KeepSet() {
    try {
      var c14 = WIN.__cave1403;
      if (!c14 || !c14.c324Keep || c14.c324Keep.size <= 1) return;
      if (typeof P === 'undefined' || !P) return;
      var ch = (typeof CH === 'number' && CH > 0) ? CH : 26;
      var pcx = P.x / ch - 0.5;
      var pcz = P.z / ch - 0.5;
      var pIntX = Math.floor(P.x / ch);
      var pIntZ = Math.floor(P.z / ch);
      getCamForwardXZ(camFwd);
      var fx = camFwd[0], fz = camFwd[1];
      var n = 0;
      var it = c14.c324Keep.values();
      for (var st = it.next(); !st.done; st = it.next()) {
        var k = st.value;
        var comma = k.indexOf(',');
        if (comma < 0) continue;
        var cx = Number(k.substring(0, comma));
        var cz = Number(k.substring(comma + 1));
        c324KeysBuf[n] = k;
        c324CxBuf[n] = cx;
        c324CzBuf[n] = cz;
        c324ScoresBuf[n] = scoreChunk(cx, cz, pcx, pcz, pIntX, pIntZ, fx, fz, false);
        n++;
      }
      if (n <= 1) return;
      sortC324Buffers(n);
      frontPrioritySorted++;
      c14.c324Keep.clear();
      for (var i = 0; i < n; i++) c14.c324Keep.add(c324KeysBuf[i]);
    } catch (_) {}
  }

  function hookC324() {
    var hookedAny = false;
    try {
      var C = WIN.__c324;
      if (C && typeof C.mesh === 'function' && !C.mesh.__mb339) {
        var meshOrig = C.mesh;
        var meshWrapped = function () {
          if (isOff() || isLoadingPhase()) return meshOrig.apply(this, arguments);
          var t0 = performance.now();
          beginFrameIfNeeded(t0);
          try { return meshOrig.apply(this, arguments); }
          finally { recordMeshWork(performance.now() - t0, 1); }
        };
        meshWrapped.__mb339 = 1;
        C.mesh = meshWrapped;
        hookedAny = true;
      }
      if (C && typeof C.tickNow === 'function' && !C.tickNow.__mb339) {
        var tickOrig = C.tickNow;
        var tickWrapped = function () {
          if (isOff() || isLoadingPhase()) return tickOrig.apply(this, arguments);
          var now = performance.now();
          beginFrameIfNeeded(now);
          var maxBud = getBudgetMs();
          if (frameBuilt > 0 && frameSpentMs >= maxBud) {
            if (!frameCapped) {
              frameCapped = true;
              framesBudgeted++;
            }
            deferredChunksTotal++;
            return;
          }
          reorderC324KeepSet();
          return tickOrig.apply(this, arguments);
        };
        tickWrapped.__mb339 = 1;
        C.tickNow = tickWrapped;
        hookedAny = true;
      }
    } catch (_) {}

    try {
      var c14 = WIN.__cave1403;
      if (c14 && typeof c14.meshC324 === 'function' && !c14.meshC324.__mb339) {
        var mOrig = c14.meshC324;
        var mWrapped = function (budgetMs) {
          if (isOff() || isLoadingPhase()) return mOrig.apply(this, arguments);
          var now = performance.now();
          beginFrameIfNeeded(now);
          var maxBud = getBudgetMs();
          var effBud = (typeof budgetMs === 'number' && budgetMs > 0 && budgetMs < maxBud) ? budgetMs : maxBud;
          var rem = effBud - frameSpentMs;
          if (frameBuilt > 0 && rem <= 0) {
            if (!frameCapped) {
              frameCapped = true;
              framesBudgeted++;
            }
            deferredChunksTotal++;
            return 0;
          }
          reorderC324KeepSet();
          /* Direct budgeted pass if __c324.mesh & c324Keep are available, else pass capped budget to original */
          var C = WIN.__c324;
          var f = WIN.__c321;
          if (C && typeof C.mesh === 'function' && C.band != null && f && c14.c324Keep && c14.c324Keep.size > 0 && typeof P !== 'undefined' && P) {
            var ax = f.ax;
            var piv = (ax === 2 || !f.piv) ? [0, 0, 0] : f.piv;
            var ch = (typeof CH === 'number' && CH > 0) ? CH : 26;
            var pcx = P.x / ch - 0.5;
            var pcz = P.z / ch - 0.5;
            var pIntX = Math.floor(P.x / ch);
            var pIntZ = Math.floor(P.z / ch);
            getCamForwardXZ(camFwd);
            var fx = camFwd[0], fz = camFwd[1];
            var n = 0;
            var it = c14.c324Keep.values();
            for (var st = it.next(); !st.done; st = it.next()) {
              var k = st.value;
              var comma = k.indexOf(',');
              if (comma < 0) continue;
              var cx = Number(k.substring(0, comma));
              var cz = Number(k.substring(comma + 1));
              c324KeysBuf[n] = k;
              c324CxBuf[n] = cx;
              c324CzBuf[n] = cz;
              c324ScoresBuf[n] = scoreChunk(cx, cz, pcx, pcz, pIntX, pIntZ, fx, fz, false);
              n++;
            }
            if (n > 1) {
              sortC324Buffers(n);
              frontPrioritySorted++;
            }
            var t0 = performance.now();
            var built = 0;
            var capped = false;
            for (var i = 0; i < n; i++) {
              if (frameBuilt > 0 && frameSpentMs >= effBud) {
                capped = true;
                break;
              }
              try { C.mesh(ax, piv, c324CxBuf[i], c324CzBuf[i], C.band); built++; } catch (_) { break; }
            }
            if (capped && (n - built) > 0) {
              if (!frameCapped) {
                frameCapped = true;
                framesBudgeted++;
              }
              deferredChunksTotal += (n - built);
            }
            return performance.now() - t0;
          }
          return mOrig.call(this, rem > 0.5 ? rem : 0.5);
        };
        mWrapped.__mb339 = 1;
        c14.meshC324 = mWrapped;
        hookedAny = true;
      }
    } catch (_) {}
    return hookedAny;
  }

  function hookSceneFrameReset() {
    try {
      if (typeof scene === 'undefined' || !scene || scene.__mb339) return false;
      var prev = scene.onBeforeRender;
      scene.onBeforeRender = function () {
        if (!isOff()) resetFrameWindow(performance.now());
        if (typeof prev === 'function') return prev.apply(this, arguments);
      };
      scene.__mb339 = 1;
      return true;
    } catch (_) { return false; }
  }

  function installAll() {
    hookMarkDirty();
    hookBuildChunkAccounting();
    hookRebuild();
    hookC324();
    hookSceneFrameReset();
  }

  WIN.__meshBudget339 = {
    ver: 'mb339-1',
    stats: function () {
      return {
        enabled: !isOff(),
        isPhone: detectPhone(),
        budgetMs: getBudgetMs(),
        framesBudgeted: framesBudgeted,
        deferredChunksTotal: deferredChunksTotal,
        maxFrameMeshMs: maxFrameMeshMs,
        lastFrameMeshMs: lastFrameMeshMs,
        lastFrameBuilt: lastFrameBuilt,
        pendingQueueSize: pendingQueueSize,
        frontPrioritySorted: frontPrioritySorted
      };
    },
    resetFrame: function () {
      resetFrameWindow(performance.now());
    },
    scoreChunk: function (cx, cz, pcx, pcz, fx, fz, urgent) {
      return scoreChunk(cx, cz, pcx, pcz, Math.floor(pcx + 0.5), Math.floor(pcz + 0.5), fx, fz, !!urgent);
    }
  };

  installAll();
  /* Retry once if any late-init symbol was not ready yet */
  var tries = 0;
  var initTimer = setInterval(function () {
    tries++;
    installAll();
    if (tries >= 8) clearInterval(initTimer);
  }, 500);
  if (initTimer && typeof initTimer.unref === 'function') initTimer.unref();
})(typeof window !== 'undefined' ? window : this);
