/* GLX-LOAD1289 timer gate: while the world loader is generating in slices,
   game timers and frame callbacks wait, exactly as they did when generate()
   was one synchronous call. Otherwise timers in the yield gaps (map preview,
   edge caches, ...) read a half-built world and the generated world changes.
   Intervals skip their ticks. Timeouts that expire during a gap are re-armed
   on a native macrotask after generate returns (not run inside flush), so a
   timing-dependent flush cannot change the world before the caller snapshots
   it. Frame callbacks are remembered by function identity and one rAF is
   scheduled after generate, not a burst of every skipped frame. The loading
   meter's own callbacks are marked __tgFree and keep running. */
(function () { try {
  var W = window, G = W.__tgate = {q: [], skipped: 0, deferred: 0, rafs: []};
  var held = function () { try { var L = W.__glenLoad; return !!(L && L.held); } catch (_) { return false; } };
  /* Before generate starts (loading screen just shown), timeouts, frames and interval ticks wait for at most 3s, then generate holds them until it finishes. */
  var pre = function () { try { var L = W.__glenLoad; return !!(L && L.gateHold && performance.now() < (L.gateUntil || 0)); } catch (_) { return false; } };
  var nST = W.setTimeout, nSI = W.setInterval, nRAF = W.requestAnimationFrame;
  W.setTimeout = function (fn, ms) { if (typeof fn !== 'function') return nST.apply(W, arguments); var a = Array.prototype.slice.call(arguments, 2);
    return nST.call(W, function () { if ((held() || pre()) && !fn.__tgFree) { G.deferred++; G.q.push(function () { fn.apply(W, a); }); return; } return fn.apply(W, a); }, ms); };
  W.setInterval = function (fn, ms) { if (typeof fn !== 'function') return nSI.apply(W, arguments); var a = Array.prototype.slice.call(arguments, 2);
    var _effMs = ms; if (!W.__noRealPerf351 && (W.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0) && !fn.__tgFree) { if (ms >= 150 && ms < 250) _effMs = 350; else if (ms >= 250 && ms <= 800) _effMs = Math.max(ms * 3, 1800); else if (ms > 800 && ms <= 1600) _effMs = Math.max(ms * 2, 2500); } return nSI.call(W, function () { if ((held() || pre()) && !fn.__tgFree) { G.skipped++; return; } return fn.apply(W, a); }, _effMs); };
  if (nRAF) W.requestAnimationFrame = function (fn) { if (typeof fn !== 'function') return nRAF.apply(W, arguments);
    if (!held() && !pre()) return nRAF.call(W, fn);
    return nRAF.call(W, function (t) { if ((held() || pre()) && !fn.__tgFree) { G.deferred++; if (G.rafs.indexOf(fn) < 0) G.rafs.push(fn); return; } return fn(t); }); };
  G.flush = function () {
    var q = G.q; G.q = [];
    var rafs = G.rafs; G.rafs = [];
    /* Re-arm expired timeouts on a later turn — not on this stack — so
       generate() callers (and the world hash) see a sync-generate world. */
    for (var i = 0; i < q.length; i++) { (function (cb) { nST.call(W, function () { try { cb(); } catch (e) { try { console.warn('tgate', e); } catch (_) {} } }, 0); })(q[i]); }
    for (var j = 0; j < rafs.length; j++) { (function (fn) { if (nRAF) nRAF.call(W, function (t) { try { fn(t); } catch (e) { try { console.warn('tgate', e); } catch (_) {} } }); })(rafs[j]); }
  };
} catch (_) {} })();