
/* GLX-PERF-GOVERNOR-394 (Bugz): In-game Performance Manager & Frame-Budget Governor.
   - Tracks smoothed frame time (EMA) and player movement/running state.
   - Dynamically scales phone display pixelRatio (0.85..1.25), mob render distance & heavy-mob cap,
     and chunk-meshing slice budget (__c324.sliceMs) so running across chunks stays smooth.
   - Strict per-frame work budget API (budgetLeft / canSpend) and safe GPU geometry disposal guard.
   - Zero texture edits or downgrades. Zero castle edits. */
(function perfGovernor394(WIN) {
  'use strict';
  if (WIN.__perfGov394) return;

  function isPhone() {
    try {
      return (typeof QUALITY !== 'undefined' && QUALITY === 'phone') ||
        (typeof touchMode !== 'undefined' && !!touchMode) ||
        (WIN.matchMedia && WIN.matchMedia('(pointer: coarse)').matches);
    } catch (_) { return false; }
  }

  var U = WIN.__perfGov394 = {
    ver: '394',
    on: 1,
    emaMs: 16.7,
    fps: 60,
    tier: 0,           // 0 = smooth, 1 = moderate load, 2 = heavy load / running throttle
    moving: false,
    pr: null,
    mobHideD: 44,
    maxHeavy: 2,
    c324SliceMs: 6,
    disposedGeoms: 0,
    frameStartMs: 0,
    err: null
  };

  var lastFrameT = 0;
  var lastPx = 0, lastPz = 0, moveUntil = 0;
  var lastApplyT = 0;
  var targetPr = null;

  function isMoving() {
    return performance.now() < moveUntil;
  }
  U.isMoving = isMoving;

  function budgetLeft(limitMs) {
    var lim = limitMs || (isMoving() ? 5 : 8);
    var used = performance.now() - (U.frameStartMs || performance.now());
    return Math.max(0, lim - used);
  }
  U.budgetLeft = budgetLeft;
  U.canSpend = function (needMs, limitMs) { return budgetLeft(limitMs) >= (needMs || 1); };

  function safeDispose(root) {
    try {
      if (!root || typeof scene === 'undefined' || !scene) return 0;
      var cands = new Set();
      root.traverse(function (o) {
        if (o && o.geometry && typeof o.geometry.dispose === 'function' && !o.geometry.userData.__shared) {
          cands.add(o.geometry);
        }
      });
      if (!cands.size) return 0;
      scene.traverse(function (o) {
        if (o && o.geometry && cands.has(o.geometry)) cands.delete(o.geometry);
      });
      var n = 0;
      cands.forEach(function (g) { try { g.dispose(); n++; } catch (_) {} });
      U.disposedGeoms += n;
      return n;
    } catch (e) { U.err = String(e); return 0; }
  }
  U.safeDispose = safeDispose;

  function applyPolicy(now) {
    try {
      if (typeof started !== 'undefined' && !started) return;
      var ph = isPhone();
      var mv = now < moveUntil;
      U.moving = mv;

      // Determine pressure tier with hysteresis
      var ema = U.emaMs;
      if (ema > 38 || (mv && ema > 28)) U.tier = 2;
      else if (ema > 26 || (mv && ema > 21)) U.tier = 1;
      else if (ema < 19 && !mv) U.tier = 0;

      // 1. Chunk-meshing slice budget (__c324): keep running stutter-free
      var c324 = WIN.__c324;
      if (c324) {
        var sl = ph ? (mv ? 4 : (U.tier === 2 ? 4 : U.tier === 1 ? 5 : 7)) : (mv ? 6 : 9);
        if (c324.sliceMs !== sl) c324.sliceMs = sl;
        U.c324SliceMs = sl;
      }

      // 2. Dynamic mob render distance & heavy-mob cap on phone
      if (ph) {
        var hd = U.tier === 2 ? 26 : (U.tier === 1 ? 34 : 44);
        var mh = U.tier === 2 ? 1 : 2;
        U.mobHideD = hd;
        U.maxHeavy = mh;
        if (WIN.__mobLag391 && typeof WIN.__mobLag391.setLimits === 'function') {
          WIN.__mobLag391.setLimits(hd, mh);
        }

        // 3. Smooth phone display pixelRatio auto-scaler (textures 100% untouched!)
        if (typeof renderer !== 'undefined' && renderer && typeof renderer.setPixelRatio === 'function') {
          var dpr = Math.min(1.25, WIN.devicePixelRatio || 1);
          var wantPr = U.tier === 2 ? 0.85 : (U.tier === 1 ? 1.0 : dpr);
          var curPr = typeof renderer.getPixelRatio === 'function' ? renderer.getPixelRatio() : dpr;
          if (targetPr === null) targetPr = curPr;
          if (Math.abs(wantPr - curPr) >= 0.08) {
            var nextPr = +(curPr + (wantPr > curPr ? 0.08 : -0.10)).toFixed(2);
            nextPr = Math.max(0.85, Math.min(dpr, nextPr));
            renderer.setPixelRatio(nextPr);
            U.pr = nextPr;
          } else {
            U.pr = +curPr.toFixed(2);
          }
        }
      }
    } catch (e) { U.err = String(e); }
  }

  function tick(ts) {
    WIN.requestAnimationFrame(tick);
    U.frameStartMs = performance.now();
    if (lastFrameT) {
      var dt = ts - lastFrameT;
      if (dt > 0 && dt < 2000) {
        U.emaMs = U.emaMs * 0.88 + dt * 0.12;
        U.fps = +(1000 / Math.max(1, U.emaMs)).toFixed(1);
      }
    }
    lastFrameT = ts;

    // Detect player running/moving
    try {
      var p = typeof P !== 'undefined' ? P : WIN.P;
      if (p) {
        var dx = p.x - lastPx, dz = p.z - lastPz;
        if (dx * dx + dz * dz > 0.0025) {
          moveUntil = U.frameStartMs + 900;
        }
        lastPx = p.x; lastPz = p.z;
      }
    } catch (_) {}

    if (U.frameStartMs - lastApplyT >= 450) {
      lastApplyT = U.frameStartMs;
      applyPolicy(U.frameStartMs);
    }
  }

  if (typeof WIN.requestAnimationFrame === 'function') {
    WIN.requestAnimationFrame(tick);
  }

  U.stats = function () {
    return {
      ver: U.ver, emaMs: +U.emaMs.toFixed(1), fps: U.fps, tier: U.tier,
      moving: U.moving, pr: U.pr, mobHideD: U.mobHideD, maxHeavy: U.maxHeavy,
      c324SliceMs: U.c324SliceMs, disposedGeoms: U.disposedGeoms, err: U.err
    };
  };
})(window);
