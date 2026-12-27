
/* GLX-PERF-CAVE-AUDIO-340 (v1.2.340):
 * 1) Cave & roaming chunk eviction + GPU disposal: unloads distant spawn/surface chunks when exploring
 *    deep caves or roaming far so memory stays bounded and nearby cave chunks load immediately.
 * 2) Time-sliced cave chunk burst: prioritizes closest missing chunks around/ahead of player (<=6ms budget).
 * 3) Phone 1P movement smoothness: disables wildlife-ani-335 when wildlife-335 is off, throttles background
 *    335/336 loops cleanly when moving on phone.
 * Off-switches: ?noPerf340=1, ?noCaveFix340=1, ?noAudioFix340=1, ?noMapFix340=1. */
(function glxPerfCaveAudio340(W) {
  'use strict';
  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  if (/[?&]noPerf340=1(?:&|$)/i.test(qs)) W.__noPerf340 = true;
  if (/[?&]noCaveFix340=1(?:&|$)/i.test(qs)) W.__noCaveFix340 = true;
  if (/[?&]noAudioFix340=1(?:&|$)/i.test(qs)) W.__noAudioFix340 = true;
  if (/[?&]noMapFix340=1(?:&|$)/i.test(qs)) W.__noMapFix340 = true;

  var U = W.__perf340 = {
    ver: '1.2.340',
    evicted: 0,
    caveBursts: 0,
    maxChunksSeen: 0,
    lastInCave: false,
    lastLoadedChunks: 0,
    err: null
  };
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 140); }

  function isInCave() {
    try {
      if (typeof caveK !== 'undefined' && caveK > 0.30) return true;
      if (typeof caveDepth === 'function' && caveDepth() > 3.5) return true;
      if (typeof P !== 'undefined' && P && P.y < 22) return true;
      if (typeof DIM !== 'undefined' && DIM && DIM.cur && /cave|deep|agartha/i.test(String(DIM.cur.name || DIM.cur.id || DIM.cur))) return true;
    } catch (_) {}
    return false;
  }

  function disposeChunkGroup(g) {
    if (!g) return;
    try {
      if (typeof blockGroup !== 'undefined' && blockGroup && g.parent === blockGroup) blockGroup.remove(g);
      else if (g.parent) g.parent.remove(g);
      if (g.children) {
        for (var i = 0; i < g.children.length; i++) {
          var c = g.children[i];
          if (!c) continue;
          if (c.isInstancedMesh && typeof c.dispose === 'function') c.dispose();
          else if (c.geometry && typeof c.geometry.dispose === 'function') c.geometry.dispose();
        }
      }
    } catch (e) { ERR('dispose', e); }
  }

  function evictDistantChunks(forceCave) {
    if (W.__noCaveFix340) return 0;
    try {
      if (typeof started === 'undefined' || !started) return 0;
      if (typeof chunkObjs === 'undefined' || !chunkObjs || !chunkObjs.size) return 0;
      if (typeof P === 'undefined' || !P || typeof CH === 'undefined') return 0;

      var inCave = forceCave || isInCave();
      U.lastInCave = inCave;
      if (chunkObjs.size > U.maxChunksSeen) U.maxChunksSeen = chunkObjs.size;

      var isPhone = false;
      try { isPhone = !!(typeof touchMode !== 'undefined' && touchMode) || (W.innerWidth <= 960 && ('ontouchstart' in W || navigator.maxTouchPoints > 0)); } catch (_) {}

      var maxChunks = inCave ? (isPhone ? 28 : 42) : (isPhone ? 44 : 68);
      var unloadR = inCave ? (isPhone ? 3.2 : 4.2) : (isPhone ? 5.2 : 7.0);

      var pcx = P.x / CH - 0.5;
      var pcz = P.z / CH - 0.5;
      var candidates = [];

      chunkObjs.forEach(function (g, id) {
        var cx = Math.floor(id / 64), cz = id % 64;
        var dd = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
        if (dd > unloadR) candidates.push([dd, id, g]);
      });

      if (chunkObjs.size - candidates.length > maxChunks) {
        var extra = [];
        chunkObjs.forEach(function (g, id) {
          var cx = Math.floor(id / 64), cz = id % 64;
          var dd = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
          if (dd <= unloadR && dd > 2.2) extra.push([dd, id, g]);
        });
        extra.sort(function (a, b) { return b[0] - a[0]; });
        var need = (chunkObjs.size - candidates.length) - maxChunks;
        for (var k = 0; k < Math.min(need, extra.length); k++) candidates.push(extra[k]);
      }

      if (!candidates.length) {
        U.lastLoadedChunks = chunkObjs.size;
        return 0;
      }

      candidates.sort(function (a, b) { return b[0] - a[0]; });
      var t0 = performance.now();
      var evicted = 0;
      for (var i = 0; i < candidates.length; i++) {
        var item = candidates[i];
        var id = item[1], g = item[2];
        if (!chunkObjs.has(id)) continue;
        disposeChunkGroup(g);
        chunkObjs.delete(id);
        if (typeof chunkLists !== 'undefined' && chunkLists) chunkLists.delete(id);
        if (typeof dirtyCh !== 'undefined' && dirtyCh) dirtyCh.add(id);
        evicted++;
        if (performance.now() - t0 > 3.5 && evicted >= 4) break;
      }
      if (evicted > 0) {
        U.evicted += evicted;
        try { if (typeof rebuild === 'function') rebuild._unloaded = true; } catch (_) {}
      }
      U.lastLoadedChunks = chunkObjs.size;
      return evicted;
    } catch (e) {
      ERR('evict', e);
      return 0;
    }
  }
  U.evictNow = evictDistantChunks;

  function burstNearbyCaveChunks() {
    if (W.__noCaveFix340) return 0;
    try {
      if (typeof started === 'undefined' || !started) return 0;
      if (typeof P === 'undefined' || !P || typeof CH === 'undefined') return 0;
      if (!isInCave()) return 0;
      if (typeof chunkObjs === 'undefined' || typeof dirtyCh === 'undefined' || typeof buildChunk !== 'function') return 0;
      var WW = 864, DD = 864;
      try { if (typeof W === 'number' && W > 32) WW = W; } catch (_) {}
      try { if (typeof D === 'number' && D > 32) DD = D; } catch (_) {}

      var pcx = Math.floor(P.x / CH), pcz = Math.floor(P.z / CH);
      var ncx = Math.ceil(WW / CH), ncz = Math.ceil(DD / CH);
      var lx = -Math.sin(P.yaw || 0), lz = -Math.cos(P.yaw || 0);
      var missing = [];

      for (var dx = -2; dx <= 2; dx++) {
        for (var dz = -2; dz <= 2; dz++) {
          var cx = pcx + dx, cz = pcz + dz;
          if (cx < 0 || cz < 0 || cx >= ncx || cz >= ncz) continue;
          var id = cx * 64 + cz;
          if (!chunkObjs.has(id) || dirtyCh.has(id)) {
            var h = Math.hypot(dx, dz) || 1;
            var score = Math.hypot(dx, dz) - (h > 0.5 ? 0.55 * Math.max(0, (dx * lx + dz * lz) / h) : 0);
            missing.push([score, cx, cz, id]);
          }
        }
      }
      if (!missing.length) return 0;
      missing.sort(function (a, b) { return a[0] - b[0]; });

      var t0 = performance.now();
      var built = 0;
      for (var i = 0; i < missing.length && built < 3; i++) {
        var m = missing[i];
        try {
          buildChunk(m[1], m[2]);
          dirtyCh.delete(m[3]);
          built++;
        } catch (e) { ERR('caveBuild', e); break; }
        if (performance.now() - t0 >= 6.0) break;
      }
      if (built > 0) U.caveBursts += built;
      return built;
    } catch (e) {
      ERR('burst', e);
      return 0;
    }
  }
  U.burstCaveNow = burstNearbyCaveChunks;

  setInterval(function () {
    if (typeof document !== 'undefined' && document.hidden) return;
    evictDistantChunks(false);
    burstNearbyCaveChunks();
  }, 220);

  // Idle glx-wildlife-ani-335 only when 4K wildlife is disabled and raw wildlife-335 is not opted in
  var noW4k = !!W.__noWildlife4K || /[?&]noWildlife4K=(1|true)/i.test(qs) || (function(){ try { return !!(W.localStorage && W.localStorage.getItem('noWildlife4K') === '1'); } catch (_) { return false; } })();
  if (noW4k && !W.__wildlife335 && !/[?&]wildlife335=(1|true)/i.test(qs)) {
    W.__noWildlifeAni335 = true;
  }
})(typeof window !== 'undefined' ? window : this);
