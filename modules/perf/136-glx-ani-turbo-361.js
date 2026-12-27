
/* GLX-ANI-TURBO-361 (Animations): Adaptive 60fps Phone Animation Governor.
   Protects 60fps on mobile by automatically sleeping secondary animation layers when:
   1) Player is deep underground (P.y < 18): sleeps 6 surface-only wildlife/world/env passes.
   2) Frame time exceeds budget (emaDt > 18.5 ms -> Tier 1 sheds 4 decorative passes;
      emaDt > 24.0 ms -> Tier 2 sheds 3 more secondary wildlife/water passes) with smooth
      hysteresis recovery so there is zero flicker.
   3) Tab is hidden or main/pause menu is open: sleeps all 7 secondary passes.
   1P arms/hands/combat feel, TARDIS, Sonic Screwdriver, and core mob gaits stay 100% live.
   Cost: zero extra rAF loops, zero per-frame allocations, zero scene.traverse, zero eval.
   Off-switches: ?noAniTurbo361=1, window.__noAniTurbo361, localStorage.glen_noaniturbo361='1'.
   Telemetry: window.__aniTurbo361. */
(function glxAniTurbo361(W) {
  'use strict';
  if (W.__aniTurbo361Init) return;
  W.__aniTurbo361Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniTurbo361=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noAniTurbo361 = true;

  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.glen_noaniturbo361 === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return offQ || !!W.__noAniTurbo361 || lsOff();
  }

  var TIER1_FLAGS = [
    '__noPolishAni338',
    '__noWorldMotion336',
    '__noLivingWorldAni335',
    '__noEnvMotion338'
  ];
  var TIER2_FLAGS = [
    '__noWildlifeLife338',
    '__noCombatWater336',
    '__noWildlifeAni335'
  ];
  var CAVE_FLAGS = [
    '__noWorldMotion336',
    '__noWildlifeAni335',
    '__noLivingWorldAni335',
    '__noWildlifeLife338',
    '__noPolishAni338',
    '__noEnvMotion338'
  ];
  var ALL_FLAGS = [
    '__noPolishAni338',
    '__noWorldMotion336',
    '__noLivingWorldAni335',
    '__noEnvMotion338',
    '__noWildlifeLife338',
    '__noCombatWater336',
    '__noWildlifeAni335'
  ];

  var userLocked = {};
  var owned = {};
  var want = {};
  var i, k;
  for (i = 0; i < ALL_FLAGS.length; i++) {
    k = ALL_FLAGS[i];
    userLocked[k] = !!W[k];
    owned[k] = false;
  }

  var U = W.__aniTurbo361 = {
    ver: '1.2.361',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    tier: 0,
    caveSleep: 0,
    menuSleep: 0,
    emaDt: 16.67,
    pausedCount: 0,
    shedEvents: 0,
    restores: 0,
    frames: 0,
    restoreAll: restoreAll
  };

  function setFlag(name, val) {
    if (userLocked[name]) return;
    if (val) {
      if (!owned[name]) {
        W[name] = true;
        owned[name] = true;
      }
    } else if (owned[name]) {
      W[name] = false;
      owned[name] = false;
    }
  }

  function restoreAll() {
    var j, f;
    for (j = 0; j < ALL_FLAGS.length; j++) {
      f = ALL_FLAGS[j];
      if (owned[f] && !userLocked[f]) {
        W[f] = false;
        owned[f] = false;
      }
    }
    U.tier = 0;
    U.caveSleep = 0;
    U.menuSleep = 0;
    U.pausedCount = 0;
  }

  function applyFlags(menuSleep, caveSleep, tier) {
    for (j = 0; j < ALL_FLAGS.length; j++) want[ALL_FLAGS[j]] = false;
    var j, count = 0, f;
    if (menuSleep) {
      for (j = 0; j < ALL_FLAGS.length; j++) want[ALL_FLAGS[j]] = true;
    } else {
      if (caveSleep) {
        for (j = 0; j < CAVE_FLAGS.length; j++) want[CAVE_FLAGS[j]] = true;
      }
      if (tier >= 1) {
        for (j = 0; j < TIER1_FLAGS.length; j++) want[TIER1_FLAGS[j]] = true;
      }
      if (tier >= 2) {
        for (j = 0; j < TIER2_FLAGS.length; j++) want[TIER2_FLAGS[j]] = true;
      }
    }
    for (j = 0; j < ALL_FLAGS.length; j++) {
      f = ALL_FLAGS[j];
      setFlag(f, !!want[f]);
      if (owned[f]) count++;
    }
    U.pausedCount = count;
  }

  function isMenuOrHidden() {
    var D = W.document;
    if (D && D.hidden) return true;
    if (W.paused === true) return true;
    if (D && D.getElementById) {
      var m = D.getElementById('menu');
      if (m && m.style && m.style.display && m.style.display !== 'none') return true;
      var pm = D.getElementById('pauseMenu');
      if (pm && pm.style && pm.style.display && pm.style.display !== 'none') return true;
    }
    return false;
  }

  function isInCave() {
    var p = W.P || W.player;
    if (!p) return false;
    var py = (typeof p.y === 'number') ? p.y : (p.position && typeof p.position.y === 'number' ? p.position.y : 64);
    return py < 18;
  }

  var lastNow = 0;
  var over1Count = 0;
  var over2Count = 0;
  var cool1Count = 0;
  var cool2Count = 0;
  var curTier = 0;
  var prevStateKey = -1;

  function tick(now) {
    if (isOff()) {
      if (U.on) {
        restoreAll();
        U.on = 0;
        U.off = 1;
        prevStateKey = -1;
      }
      return;
    }
    if (!U.on) { U.on = 1; U.off = 0; }

    var dt = lastNow ? (now - lastNow) : 16.67;
    lastNow = now;
    if (dt < 4) dt = 4;
    if (dt > 100) dt = 100;
    U.emaDt = U.emaDt * 0.88 + dt * 0.12;
    U.frames++;

    var menuSleep = isMenuOrHidden();
    var caveSleep = !menuSleep && isInCave();

    if (!menuSleep) {
      if (U.emaDt > 24.0) {
        over2Count++;
        cool2Count = 0;
        cool1Count = 0;
        if (over2Count >= 12 && curTier < 2) {
          curTier = 2;
          U.shedEvents++;
        }
      } else if (U.emaDt > 18.5) {
        over1Count++;
        over2Count = 0;
        cool1Count = 0;
        if (over1Count >= 10 && curTier < 1) {
          curTier = 1;
          U.shedEvents++;
        }
        if (curTier === 2 && U.emaDt < 19.5) {
          cool2Count++;
          if (cool2Count >= 45) {
            curTier = 1;
            cool2Count = 0;
            U.restores++;
          }
        }
      } else {
        over1Count = 0;
        over2Count = 0;
        if (curTier === 2) {
          cool2Count++;
          if (cool2Count >= 45) {
            curTier = 1;
            cool2Count = 0;
            U.restores++;
          }
        } else if (curTier === 1 && U.emaDt < 16.0) {
          cool1Count++;
          if (cool1Count >= 60) {
            curTier = 0;
            cool1Count = 0;
            U.restores++;
          }
        }
      }
    }

    var stateKey = (menuSleep ? 16 : 0) | (caveSleep ? 8 : 0) | curTier;
    if (stateKey !== prevStateKey) {
      prevStateKey = stateKey;
      U.menuSleep = menuSleep ? 1 : 0;
      U.caveSleep = caveSleep ? 1 : 0;
      U.tier = curTier;
      applyFlags(menuSleep, caveSleep, curTier);
    }
  }

  U._tick = tick;

  function tryHook() {
    var r = W.renderer;
    if (!r || typeof r.render !== 'function') return false;
    if (r.__aniTurbo361Wrapped) return true;
    var origRender = r.render;
    r.render = function aniTurbo361Render(sc, cam) {
      try {
        var t = (W.performance && W.performance.now) ? W.performance.now() : Date.now();
        tick(t);
      } catch (_) {}
      return origRender.call(this, sc, cam);
    };
    r.__aniTurbo361Wrapped = 1;
    U.hooked = 1;
    return true;
  }

  if (!tryHook()) {
    var tries = 0;
    var iv = W.setInterval(function () {
      tries++;
      if (tryHook() || tries >= 80) {
        W.clearInterval(iv);
      }
    }, 250);
  }
})(typeof window !== 'undefined' ? window : globalThis);
