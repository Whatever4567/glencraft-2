
/* GLX-SONIC-ANI-338 (Animations):
   1) First-person Sonic Screwdriver idle aim + forward zap extension & micro-buzz animation
      (synced with Modelz's sculpted Sonic Screwdriver inside vm333_gripR).
   2) Frozen-mob world-position lock (including flying birds mid-air) that keeps ALL limb,
      wing, tail, head, and breathing animations 100% alive until a second zap unfreezes them.
   3) Purely additive, zero per-frame allocations, zero per-frame scene.traverse, instant
      paused/!started early-exit so first-person movement stays locked at 60fps on phone.
   Off-switch: ?noSonicAni338=1 or window.__noSonicAni338 = true.
   API & Telemetry: window.__sonicAni338. */
(function glxSonicAni338(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = false; try { offQ = /[?&]noSonicAni338=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noSonicAni338 = true;
  var isOff = function () { return offQ || !!W.__noSonicAni338; };

  var U = W.__sonicAni338 = {
    ver: '1.2.338',
    on: isOff() ? 0 : 1,
    ticks: 0,
    fpHooked: 0,
    sonicHeld: 0,
    zapCount: 0,
    frozenCount: 0,
    frozenBirds: 0,
    err: null
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 180);
  };
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // ---- 1. Sonic Screwdriver 1st-Person Detection & Zap Animation ----
  var armRRef = null, gripRRef = null;
  var lastChildRef = null, lastSelId = -999, isSonic = false;
  var zapT = 0, lastSwing = 0, lastPlace = 0, lastNowS = 0;

  function checkSonicName(str) {
    if (!str) return false;
    var s = String(str).toLowerCase();
    return s.indexOf('sonic') >= 0 || s.indexOf('screwdriver') >= 0;
  }

  function refreshSonicHeld() {
    if (W.__sonicActive === true || (W.__sonic338 && typeof W.__sonic338.isHolding === 'function' && W.__sonic338.isHolding())) { isSonic = true; U.sonicHeld = 1; return; }
    var ch = (gripRRef && gripRRef.children && gripRRef.children.length) ? gripRRef.children[0] : null;
    var sid = -1;
    try {
      if (typeof selId !== 'undefined') sid = +selId || 0;
      else if (typeof hotbar !== 'undefined' && typeof sel !== 'undefined' && hotbar && hotbar[sel]) sid = +hotbar[sel].id || 0;
    } catch (_) {}
    if (ch === lastChildRef && sid === lastSelId) return;
    lastChildRef = ch;
    lastSelId = sid;
    var found = false;
    if (ch && (checkSonicName(ch.name) || (ch.userData && (ch.userData.isSonic || ch.userData.__sonic)))) {
      found = true;
    }
    if (!found && sid > 0) {
      try {
        if (typeof W.__sonicItemId === 'number' && sid === W.__sonicItemId) found = true;
        else if (typeof itemName === 'function' && checkSonicName(itemName(sid))) found = true;
      } catch (_) {}
    }
    isSonic = found;
    U.sonicHeld = found ? 1 : 0;
  }

  function triggerZap(dur) {
    zapT = Math.max(zapT, typeof dur === 'number' && dur > 0.1 ? dur : 0.65);
    U.zapCount++;
  }
  U.triggerZap = triggerZap;
  if (typeof W.addEventListener === 'function') {
    W.addEventListener('glx:sonic-zap', function () { triggerZap(0.65); });
    W.addEventListener('glx:sonic-buzz', function () { triggerZap(0.5); });
  }

  function wrapArmR(arm) {
    if (!arm || arm.__sonic338Wrapped) return;
    var prevB = arm.onBeforeRender, prevA = arm.onAfterRender;
    var sv = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, on: false };
    arm.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      if (isOff() || !isSonic) { sv.on = false; return; }
      sv.px = arm.position.x; sv.py = arm.position.y; sv.pz = arm.position.z;
      sv.rx = arm.rotation.x; sv.ry = arm.rotation.y; sv.rz = arm.rotation.z;
      sv.on = true;

      // Upright Doctor-style ready poise + subtle hum micro-sway
      var hum = Math.sin(lastNowS * 5.2) * 0.004;
      arm.position.y += 0.022 + hum;
      arm.rotation.x += 0.12;
      arm.rotation.z -= 0.06;

      if (zapT > 0.005) {
        // Smooth forward extension toward target + crisp 28Hz sonic buzz vibration
        var env = Math.sin(clamp(zapT / 0.65, 0, 1) * Math.PI);
        var buzz = Math.sin(lastNowS * 175.0) * 0.0055 * env;
        var buzzR = Math.cos(lastNowS * 190.0) * 0.024 * env;
        arm.position.x -= 0.048 * env - buzz;
        arm.position.y += 0.046 * env + buzz * 0.6;
        arm.position.z -= 0.115 * env;
        arm.rotation.x += 0.28 * env + buzzR;
        arm.rotation.y += 0.10 * env;
        arm.rotation.z -= 0.08 * env - buzzR * 0.5;
      }
    };
    arm.onAfterRender = function () {
      if (sv.on) {
        arm.position.set(sv.px, sv.py, sv.pz);
        arm.rotation.set(sv.rx, sv.ry, sv.rz);
        sv.on = false;
      }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    arm.__sonic338Wrapped = true;
  }

  function tryHookFp() {
    try {
      var vm = W.__fpVm333;
      if (!vm) return;
      var sc = vm.scene || vm.vmScene;
      if (!sc || typeof sc.getObjectByName !== 'function') return;
      var aR = sc.getObjectByName('vm333_armR');
      var gR = sc.getObjectByName('vm333_gripR');
      if (aR && aR !== armRRef) { wrapArmR(aR); armRRef = aR; }
      if (gR && gR !== gripRRef) gripRRef = gR;
      if (armRRef) U.fpHooked = 1;
    } catch (e) { ERR('hookFp', e); }
  }

  // ---- 2. Frozen Mob Position Lock + Alive Animations (Ground & Mid-Air Birds) ----
  function isMobFrozen(m) {
    if (!m) return false;
    if (W.__sonic338 && typeof W.__sonic338.isFrozen === 'function' && W.__sonic338.isFrozen(m)) return true;
    if (m.__sonicFrozen || m.sonicFrozen || m.frozen) return true;
    var r = m.g || m.mesh || m.root;
    if (r && r.userData && (r.userData.__sonicFrozen || r.userData.sonicFrozen || r.userData.frozen)) return true;
    return false;
  }

  function freezeMob(m) {
    if (!m) return false;
    m.__sonicFrozen = true;
    m.sonicFrozen = true;
    var r = m.g || m.mesh || m.root;
    if (r) {
      if (!r.userData) r.userData = {};
      r.userData.__sonicFrozen = true;
      r.userData.sonicFrozen = true;
    }
    return true;
  }

  function unfreezeMob(m) {
    if (!m) return false;
    m.__sonicFrozen = false;
    m.sonicFrozen = false;
    m.frozen = false;
    m.__sLock = null;
    var r = m.g || m.mesh || m.root;
    if (r && r.userData) {
      r.userData.__sonicFrozen = false;
      r.userData.sonicFrozen = false;
      r.userData.frozen = false;
    }
    return true;
  }

  function toggleFreeze(m) {
    if (!m) return false;
    if (isMobFrozen(m)) { unfreezeMob(m); return false; }
    freezeMob(m);
    return true;
  }
  U.isMobFrozen = isMobFrozen;
  U.freezeMob = freezeMob;
  U.unfreezeMob = unfreezeMob;
  U.toggleFreeze = toggleFreeze;

  function isBirdOrFlyer(m) {
    if (!m) return false;
    if (m.isBird || m.flying || m.wingL || m.wingR || m.wings) return true;
    var k = m.kind || m.species || m.type || '';
    if (!k) return false;
    return k === 'pigeon' || k === 'robin' || k === 'crow' || k === 'seagull' ||
      k === 'eagle' || k === 'owl' || k === 'bat' || k === 'hawk' || k === 'bird' || k === 'ptarmigan';
  }

  function lockAndAnimateMob(m, nowS, idx) {
    var root = m.g || m.mesh || m.root || null;
    if (!isMobFrozen(m)) {
      if (m.__sLock) m.__sLock = null;
      return 0;
    }

    // Snapshot exact world position & yaw on first frozen frame (works mid-air!)
    if (!m.__sLock) {
      var lx = (typeof m.x === 'number') ? m.x : (root && root.position ? root.position.x : 0);
      var ly = (typeof m.y === 'number') ? m.y : (root && root.position ? root.position.y : 0);
      var lz = (typeof m.z === 'number') ? m.z : (root && root.position ? root.position.z : 0);
      var ry = (root && root.rotation) ? root.rotation.y : (typeof m.yaw === 'number' ? m.yaw : 0);
      m.__sLock = { x: lx, y: ly, z: lz, ry: ry, seed: (idx * 1.37) % 6.283 };
    }
    var L = m.__sLock;

    // Hard-pin position & kill drift/gravity so even mid-air birds never fall or jitter
    if (typeof m.x === 'number') m.x = L.x;
    if (typeof m.y === 'number') m.y = L.y;
    if (typeof m.z === 'number') m.z = L.z;
    if (typeof m.vx === 'number') m.vx = 0;
    if (typeof m.vy === 'number') m.vy = 0;
    if (typeof m.vz === 'number') m.vz = 0;
    if (typeof m.moving === 'boolean') m.moving = false;
    if (root && root.position) {
      root.position.x = L.x;
      root.position.y = L.y;
      root.position.z = L.z;
    }
    if (root && root.rotation) {
      root.rotation.y = L.ry;
    }

    // Keep ALL animations 100% alive while suspended in place!
    var ph = nowS + L.seed;
    var flyer = isBirdOrFlyer(m);
    if (flyer) {
      // Mid-air hovering wingbeat cycle + subtle body bob pitch + curious head look
      var flap = Math.sin(ph * 11.5) * 0.68;
      if (m.wingL && m.wingL.rotation) m.wingL.rotation.z = flap;
      if (m.wingR && m.wingR.rotation) m.wingR.rotation.z = -flap;
      if (m.wings && m.wings.length >= 2) {
        if (m.wings[0] && m.wings[0].rotation) m.wings[0].rotation.z = flap;
        if (m.wings[1] && m.wings[1].rotation) m.wings[1].rotation.z = -flap;
      }
      if (m.parts) {
        if (m.parts.wingL && m.parts.wingL.rotation) m.parts.wingL.rotation.z = flap;
        if (m.parts.wingR && m.parts.wingR.rotation) m.parts.wingR.rotation.z = -flap;
      }
      if (m.head && m.head.rotation) {
        m.head.rotation.y = Math.sin(ph * 2.4) * 0.32;
        m.head.rotation.x = Math.sin(ph * 1.7) * 0.12;
      }
      if (m.tail && m.tail.rotation) {
        m.tail.rotation.x = Math.sin(ph * 5.8) * 0.16;
      }
      return 2; // frozen bird/flyer
    }

    // Ground/humanoid/quadruped mobs: breathing, alert head-look, tail wag, idle arm sway
    var breath = Math.sin(ph * 3.1);
    if (m.head && m.head.rotation) {
      m.head.rotation.y = Math.sin(ph * 1.55) * 0.28;
      m.head.rotation.x = breath * 0.06;
    }
    if (m.tail && m.tail.rotation) {
      m.tail.rotation.z = Math.sin(ph * 6.8) * 0.26;
    }
    if (m.arms && m.arms.length >= 2) {
      var sway = Math.sin(ph * 2.2) * 0.11;
      if (m.arms[0] && m.arms[0].rotation) m.arms[0].rotation.x = sway;
      if (m.arms[1] && m.arms[1].rotation) m.arms[1].rotation.x = -sway;
    }
    if (m.parts) {
      if (m.parts.head && m.parts.head.rotation) m.parts.head.rotation.y = Math.sin(ph * 1.55) * 0.28;
      if (m.parts.tail && m.parts.tail.rotation) m.parts.tail.rotation.z = Math.sin(ph * 6.8) * 0.26;
    }
    return 1; // frozen ground mob
  }

  function sweepFrozenMobs(nowS) {
    var total = 0, birds = 0, res = 0, i = 0;
    // 1. Base game animals
    if (typeof animals !== 'undefined' && Array.isArray(animals)) {
      for (i = 0; i < animals.length; i++) {
        res = lockAndAnimateMob(animals[i], nowS, i);
        if (res) { total++; if (res === 2) birds++; }
      }
    }
    // 2. Base game hostile mobs (if separate array)
    if (typeof mobs !== 'undefined' && Array.isArray(mobs) && mobs !== (typeof animals !== 'undefined' ? animals : null)) {
      for (i = 0; i < mobs.length; i++) {
        res = lockAndAnimateMob(mobs[i], nowS, i + 200);
        if (res) { total++; if (res === 2) birds++; }
      }
    }
    // 3. Skulpter Scottish wildlife & zone birds
    var sw = W.__scottishWildlife335;
    if (sw && Array.isArray(sw.active)) {
      for (i = 0; i < sw.active.length; i++) {
        res = lockAndAnimateMob(sw.active[i], nowS, i + 500);
        if (res) { total++; if (res === 2) birds++; }
      }
    }
    U.frozenCount = total;
    U.frozenBirds = birds;
  }

  var lastMs = 0, poll = 0;
  function tick(nowMs) {
    W.requestAnimationFrame(tick);
    if (isOff()) return;
    if ((typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started)) {
      lastMs = nowMs;
      return;
    }
    if (!lastMs) lastMs = nowMs;
    var dt = Math.min(0.08, Math.max(0.001, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    var nowS = nowMs * 0.001;
    lastNowS = nowS;
    U.ticks++;

    if ((++poll % 25 === 1) && !U.fpHooked) tryHookFp();

    refreshSonicHeld();
    if (isSonic) {
      var sw = (typeof swingT !== 'undefined' && typeof swingT === 'number') ? swingT : 0;
      var pl = (typeof placeT !== 'undefined' && typeof placeT === 'number') ? placeT : 0;
      if (sw > lastSwing + 0.05 || pl > lastPlace + 0.05) triggerZap(0.65);
      lastSwing = sw;
      lastPlace = pl;
      if (typeof W.__sonicZapT === 'number' && W.__sonicZapT > zapT) zapT = W.__sonicZapT;
    }
    if (zapT > 0) zapT = Math.max(0, zapT - dt);

    try { sweepFrozenMobs(nowS); } catch (e) { ERR('frozen', e); }
  }

  if (typeof W.requestAnimationFrame === 'function') {
    W.requestAnimationFrame(tick);
  }
})(typeof window !== 'undefined' ? window : this);
