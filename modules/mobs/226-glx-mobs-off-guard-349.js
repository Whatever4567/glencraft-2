
/* ===================== GLX-MOBS-OFF-GUARD-349 (v1.2.349) =====================
   Enforces SET.noMobs ("Disable mobs" setting) across all new v1.2.349 wildlife, 4K mobs,
   Night UFO saucer, and VoidClad battle drones.
   - Zero deletions, zero extra rAF, < 0.1ms/tick.
   - Immediately hides/despawns all new wildlife, 4K mobs, UFO & drones when SET.noMobs is ON.
   - Cleanly restores visibility & spawning when SET.noMobs is switched back OFF.
   Off-switch: ?noMobsOffGuard349=1 | window.__noMobsOffGuard349 = 1
*/
(function glxMobsOffGuard349(W) {
  'use strict';
  if (!W || W.__mobsOffGuard349) return;
  try {
    if (W.__noMobsOffGuard349) return;
    var qs = String((W.location && W.location.search) || '');
    if (/[?&]noMobsOffGuard349(=1|=true|&|$)/i.test(qs)) return;
  } catch (_) {}

  var U = W.__mobsOffGuard349 = {
    ver: '1.2.349',
    on: 1,
    hiddenCount: 0,
    ufoDespawns: 0,
    lastNoMobs: false,
    enforceNow: enforce
  };

  function isNoMobs() {
    try {
      if (typeof SET !== 'undefined' && SET && SET.noMobs) return true;
    } catch (_) {}
    return false;
  }

  function isManagedMobName(name) {
    if (!name || typeof name !== 'string') return false;
    return name.indexOf('wildlife_') === 0 ||
      name.indexOf('mobs4kdeep_core_') === 0 ||
      name === 'glx_night_ufo' ||
      name === 'glx_voidclad_drone' ||
      name.indexOf('glx_drone_bolt_') === 0 ||
      name === 'yew_elder_boss' ||
      name === 'black_skeleton_boss';
  }

  function hookSceneAdd() {
    try {
      if (typeof scene === 'undefined' || !scene || typeof scene.add !== 'function' || scene.add.__glxNoMobs349) return;
      var origAdd = scene.add;
      var wrapped = function () {
        var res = origAdd.apply(this, arguments);
        if (isNoMobs()) {
          for (var i = 0; i < arguments.length; i++) {
            var o = arguments[i];
            if (o && isManagedMobName(o.name)) {
              o.visible = false;
              o.__hiddenByNoMobs349 = true;
            }
          }
        }
        return res;
      };
      wrapped.__glxNoMobs349 = 1;
      scene.add = wrapped;
    } catch (_) {}
  }

  function hookUfoApi() {
    try {
      var ufo = W.__nightUfo;
      if (!ufo || ufo.__glxNoMobs349) return;
      ufo.__glxNoMobs349 = 1;
      if (typeof ufo.spawnNow === 'function') {
        var origSpawnNow = ufo.spawnNow;
        ufo.spawnNow = function () {
          if (isNoMobs()) return false;
          return origSpawnNow.apply(this, arguments);
        };
      }
    } catch (_) {}
  }

  function enforce() {
    hookSceneAdd();
    hookUfoApi();
    var off = isNoMobs();
    var _scN = (typeof scene !== 'undefined' && scene && scene.children) ? scene.children.length : -1;
    var _mN = (typeof mobs !== 'undefined' && mobs) ? mobs.length : 0;
    if (off === U.lastNoMobs && (!off || (_mN === 0 && _scN === U._lastScN))) return;
    U._lastScN = _scN;
    var hidden = 0;

    if (off) {
      // 1. Suppress Night UFO & battle drones
      try {
        var ufo = W.__nightUfo;
        if (ufo && typeof ufo.despawnAll === 'function') {
          var st = typeof ufo.stats === 'function' ? ufo.stats() : null;
          if (!st || st.ufoActive || st.drones > 0 || st.bolts > 0) {
            ufo.despawnAll();
            U.ufoDespawns++;
          }
        }
      } catch (_) {}

      // 2. Hide all Scottish wildlife records (including 4K UHD deep wildlife) & block spawns while OFF
      try {
        var sw = W.__scottishWildlife335;
        if (sw && typeof sw.spawn === 'function' && !sw.spawn.__glxNoMobs349) {
          var _origSwSpawn = sw.spawn;
          sw.spawn = function () { if (isNoMobs()) return null; return _origSwSpawn.apply(this, arguments); };
          sw.spawn.__glxNoMobs349 = 1;
        }
        if (sw && Array.isArray(sw.active)) {
          for (var i = 0; i < sw.active.length; i++) {
            var rec = sw.active[i];
            var rg = rec && (rec.group || rec.g);
            if (rg) {
              if (rg.visible) {
                rg.visible = false;
                rg.__hiddenByNoMobs349 = true;
              }
              hidden++;
            }
          }
        }
      } catch (_) {}

      // 3. Hide any managed mob/wildlife/UFO/drone groups directly in scene
      try {
        if (typeof scene !== 'undefined' && scene && Array.isArray(scene.children)) {
          for (var j = 0; j < scene.children.length; j++) {
            var ch = scene.children[j];
            if (ch && isManagedMobName(ch.name)) {
              if (ch.visible) {
                ch.visible = false;
                ch.__hiddenByNoMobs349 = true;
              }
              hidden++;
            }
          }
        }
      } catch (_) {}

      // 4. Hide boss health bars & clear any active boss grab when Disable Mobs is ON
      try {
        var yb = document.getElementById('yewBossBar364'); if (yb) yb.style.display = 'none';
        var bb = document.getElementById('blackBossBar364'); if (bb) bb.style.display = 'none';
        if (typeof heldBy !== 'undefined' && heldBy) heldBy = null;
      } catch (_) {}
      // 5. Trigger standard v127 sweep for core mobs[]
      try {
        if (W.__v127 && typeof W.__v127.sweep === 'function' && typeof mobs !== 'undefined' && mobs.length) {
          W.__v127.sweep();
        }
      } catch (_) {}
    } else if (U.lastNoMobs) {
      // Transition from Disable Mobs ON -> OFF: cleanly restore hidden wildlife/mob groups
      try {
        var sw2 = W.__scottishWildlife335;
        if (sw2 && Array.isArray(sw2.active)) {
          for (var k = 0; k < sw2.active.length; k++) {
            var r2 = sw2.active[k];
            var rg2 = r2 && (r2.group || r2.g);
            if (rg2 && rg2.__hiddenByNoMobs349) {
              rg2.visible = true;
              rg2.__hiddenByNoMobs349 = false;
            }
          }
        }
      } catch (_) {}
      try {
        if (typeof scene !== 'undefined' && scene && Array.isArray(scene.children)) {
          for (var m = 0; m < scene.children.length; m++) {
            var c2 = scene.children[m];
            if (c2 && c2.__hiddenByNoMobs349) {
              c2.visible = true;
              c2.__hiddenByNoMobs349 = false;
            }
          }
        }
      } catch (_) {}
    }

    U.hiddenCount = hidden;
    U.lastNoMobs = off;
  }

  // Instant reaction when player toggles Disable Mobs in Settings UI
  try {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', function (ev) {
        var el = ev && ev.target;
        if (el && el.closest && el.closest('#mobSeg')) {
          setTimeout(enforce, 20);
          setTimeout(enforce, 150);
        }
      }, true);
    }
  } catch (_) {}

  setInterval(enforce, 700);
})(typeof window !== 'undefined' ? window : this);

