
/* GLX-SPAWN-SAUCER-357 (v1.2.357): the sculpted 4K Dread Saucer (same mesh builder as the night saucer) hovers near the
   settled world spawn, day and night, 26 blocks east and 4 blocks south, 22 blocks above the ground there, clear of the TARDIS.
   It waits until the game has started and the world spawn has settled (no temporary [8, 8] loading spot), and re-anchors
   if the spawn later settles somewhere else. Display only: no drones, no beams, no damage.
   Slow spin + light pulse on a 100 ms timer (no render hook, no scene scan).
   Off: ?noSpawnSaucer357=1 or window.__noSpawnSaucer357 = 1. */
(function spawnSaucer357(WIN) {
  'use strict';
  var U = WIN.__spawnSaucer357 = { placed: false, err: null, off: false };
  try { if (WIN.__noSpawnSaucer357 || /[?&]noSpawnSaucer357=1/.test(String(location.search || ''))) { U.off = true; return; } } catch (_) {}
  var DX = 26, DZ = 4, UP = 22;
  var g = null, beacon = null, core = null, anchor = null, target = null;
  function top(x, z) {
    try { for (var y = 120; y > 0; y--) { var b = getB(Math.floor(x), y, Math.floor(z)); if (b !== T.AIR && b !== T.WATER) return y + 1; } } catch (_) {}
    return 30;
  }
  // settled spawn: game started, and either g9spawn or the player is past the temporary [8, 8] loading spot
  function settledSpawn() {
    try { if (typeof started === 'undefined' || !started) return null; } catch (_) { return null; }
    var sp = null;
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length && g9spawn[0] > 32 && g9spawn[2] > 32) sp = [g9spawn[0], g9spawn[2]]; } catch (_) {}
    try {
      if (!sp && typeof P !== 'undefined' && P && P.x > 32 && P.z > 32) sp = [Math.floor(P.x), Math.floor(P.z)];
    } catch (_) {}
    return sp;
  }
  function wanted(sp) {
    var x = sp[0] + 0.5 + DX, z = sp[1] + 0.5 + DZ;
    var y = top(x, z) + UP;
    try { if (typeof P !== 'undefined' && P && isFinite(P.y)) y = Math.max(y, P.y + 12); } catch (_) {}
    return { x: x, y: y, z: z };
  }
  function place() {
    if (g) return true;
    var N = WIN.__nightUfo, T3 = WIN.THREE;
    if (!N || typeof N.buildUfoMesh !== 'function' || !T3 || typeof scene === 'undefined' || !scene) return false;
    var sp = settledSpawn();
    if (!sp) return false;
    // require the settled spawn to stay the same for 1.5 s
    var key = sp[0] + ',' + sp[1], now = performance.now();
    if (U.spKey !== key) { U.spKey = key; U.spSince = now; return false; }
    if (now - U.spSince < 1500) return false;
    var w = wanted(sp);
    var built = N.buildUfoMesh(T3);
    g = built.group; g.name = 'glx_spawn_saucer357';
    beacon = built.beaconMat; core = built.coreMat;
    g.traverse(function (o) {
      if (o.name && /tractor/.test(o.name)) o.visible = false;
      o.matrixAutoUpdate = false;
    });
    g.matrixAutoUpdate = true;
    g.position.set(w.x, w.y, w.z);
    g.updateMatrix();
    scene.add(g);
    anchor = [sp[0], sp[1]]; target = null;
    U.placed = true; U.spawn = anchor.slice(); U.pos = { x: w.x, y: w.y, z: w.z }; U.group = g;
    var t0 = performance.now(), lastMs = t0, lastAnchorMs = t0, yieldY = 0;
    U.tickFrame = function (nowMs) {
      try {
        if (!g || !g.parent) return;
        if (typeof paused !== 'undefined' && paused) { lastMs = nowMs || performance.now(); return; }
        var now = typeof nowMs === 'number' ? nowMs : performance.now();
        var dt = Math.min(0.05, Math.max(0, (now - lastMs) * 0.001));
        lastMs = now;
        var t = (now - t0) * 0.001;
        U.tick = (U.tick || 0) + 1;
        // re-anchor if the world spawn later settles somewhere else (cheap check, twice a second)
        if (now - lastAnchorMs >= 500 && !target) {
          lastAnchorMs = now;
          try {
            if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length && g9spawn[0] > 32 && g9spawn[2] > 32 &&
                Math.hypot(g9spawn[0] - anchor[0], g9spawn[2] - anchor[1]) > 40) {
              anchor = [g9spawn[0], g9spawn[2]]; target = wanted(anchor); U.spawn = anchor.slice(); U.moves = (U.moves || 0) + 1;
            }
          } catch (_) {}
        }
        if (target) {
          var k = 1 - Math.exp(-dt * 2.2);
          U.pos.x += (target.x - U.pos.x) * k; U.pos.z += (target.z - U.pos.z) * k; U.pos.y += (target.y - U.pos.y) * k;
          if (Math.abs(target.x - U.pos.x) < 0.05 && Math.abs(target.z - U.pos.z) < 0.05) { U.pos.x = target.x; U.pos.z = target.z; U.pos.y = target.y; target = null; }
          g.position.x = U.pos.x; g.position.z = U.pos.z;
        }
        // Yield cleanly upward & hide while active night battle saucer is overhead (no twin-saucer collision)
        var nightUfoOn = false;
        try {
          var nu = WIN.__nightUfo;
          if (nu && typeof nu.stats === 'function') nightUfoOn = !!nu.stats().ufoActive;
        } catch (_) {}
        var wantYield = nightUfoOn ? 46 : 0;
        yieldY += (wantYield - yieldY) * (1 - Math.exp(-dt * 3.0));
        g.visible = yieldY < 38;
        if (!g.visible) return;
        g.rotation.y = t * 0.45;
        g.position.y = U.pos.y + Math.sin(t * 0.8) * 0.35 + yieldY;
        g.updateMatrix();
        var pulse = 0.76 + 0.24 * Math.sin(t * 7);
        if (beacon && beacon.color) beacon.color.setRGB(pulse, pulse, pulse);
        if (core && core.color) core.color.setRGB(0.82 + 0.18 * pulse, 0.92 + 0.08 * pulse, 1.0);
      } catch (e) { U.err = String(e).slice(0, 120); }
    };
    return true;
  }
  var tries = 0;
  var boot = setInterval(function () { try { if (place() || ++tries > 1200) clearInterval(boot); } catch (e) { U.err = String(e).slice(0, 120); } }, 250);
})(typeof window !== 'undefined' ? window : this);
