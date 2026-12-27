
/* GLX-BOAT-SHIELD-ANI-362 (Animations): Loch Boat Buoyancy, Rowing & Targe Brace Pack.
   Pairs with Modelz's 4K Clinker Wooden Loch Boat and 4K Forged Wood & Iron Highland Targe:
   1) Loch Boats (window.boats): gentle Highland loch wave bob, roll, bow-lift when moving,
      and hull turn-bank on every visible boat within 36 blocks.
   2) 1P Rowing Rhythm (when window.riding is active): smooth paired oar-pull motion on
      vm333_armL / vm333_armR (vm333_gripR untouched, 0.0000 restore drift).
   3) Highland Targe Guard & Impact Brace: smooth offhand shield raise on vm333_armL / vm333_handL
      while blocking + crisp 140ms damped recoil when absorbing a hit.
   Safety: zero extra rAF loops (piggybacks on renderer.render instance), zero per-frame
   allocations, zero per-frame scene.traverse, 0.0000 restore drift, auto-yields when
   dt > 19ms or __aniTurbo361.tier >= 1.
   Off-switches: ?noBoatShieldAni362=1, window.__noBoatShieldAni362, localStorage.glen_noboatshieldani362='1'.
   Telemetry: window.__boatShieldAni362. */
(function glxBoatShieldAni362(W) {
  'use strict';
  if (W.__boatShieldAni362Init) return;
  W.__boatShieldAni362Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noBoatShieldAni362=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noBoatShieldAni362 = true;

  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.glen_noboatshieldani362 === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return offQ || !!W.__noBoatShieldAni362 || lsOff();
  }

  var U = W.__boatShieldAni362 = {
    ver: '1.2.362',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    boatFrames: 0,
    rowFrames: 0,
    braceFrames: 0,
    blockImpacts: 0,
    skippedBudget: 0,
    frames: 0
  };

  function findChild(root, name, depth) {
    if (!root || depth > 4) return null;
    if (root.name === name) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findChild(ch[i], name, depth + 1);
      if (r) return r;
    }
    return null;
  }

  var vmRoot = null, armL = null, armR = null, handL = null;
  function resolveVm() {
    var vm = W.__fpVm333;
    var sc = vm && vm.scene;
    if (!sc) return false;
    if (sc === vmRoot && armL && armR) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    return !!(armL || armR);
  }

  function isBlockingNow() {
    var p = W.P || W.player;
    if (p && (p.blocking || p.isBlocking || p.shieldUp)) return true;
    if (W.__shieldBlocking || W.shieldBlocking) return true;
    if (W.__aniState && W.__aniState.blocking) return true;
    return false;
  }

  function getPlayerHp() {
    var p = W.P || W.player;
    if (p && typeof p.hp === 'number') return p.hp;
    if (typeof W.hp === 'number') return W.hp;
    return -1;
  }

  var BOAT_CAP = 12;
  var bMeshes = new Array(BOAT_CAP);
  var bOrigY = new Float32Array(BOAT_CAP);
  var bOrigRx = new Float32Array(BOAT_CAP);
  var bOrigRz = new Float32Array(BOAT_CAP);
  var bCount = 0;

  var dArmLx = 0, dArmLy = 0, dArmLz = 0, dArmLrx = 0, dArmLrz = 0;
  var dArmRx = 0, dArmRy = 0, dArmRz = 0, dArmRrx = 0;
  var dHandLrx = 0;
  var vmApplied = false;

  var rowPhase = 0;
  var rowBlend = 0;
  var braceBlend = 0;
  var impactTimer = 0;
  var lastHp = -1;
  var lastNow = 0;

  function preRender(now) {
    vmApplied = false;
    bCount = 0;

    if (isOff()) {
      U.on = 0; U.off = 1;
      return;
    }
    U.on = 1; U.off = 0;

    var dt = lastNow ? (now - lastNow) : 16.67;
    lastNow = now;
    if (dt < 4) dt = 4;
    if (dt > 50) dt = 50;
    U.frames++;

    var sec = dt * 0.001;
    var tSec = now * 0.001;
    var budgetTight = (dt > 19.0) || !!(W.__aniTurbo361 && W.__aniTurbo361.tier >= 1);

    // 1) 1P Rowing Rhythm & Targe Shield Brace (vm333_armL/R & handL only; vm333_gripR untouched)
    var in1P = (typeof W.camMode === 'undefined') || W.camMode === 0;
    if (in1P && resolveVm()) {
      var riding = W.riding || null;
      var targetRow = riding ? 1 : 0;
      rowBlend += (targetRow - rowBlend) * Math.min(1, sec * 8.0);

      var blk = !riding && isBlockingNow();
      var targetBrace = blk ? 1 : 0;
      braceBlend += (targetBrace - braceBlend) * Math.min(1, sec * 12.0);

      var curHp = getPlayerHp();
      if (blk && lastHp >= 0 && curHp >= 0 && curHp < lastHp) {
        impactTimer = 0.14;
        U.blockImpacts++;
      }
      if (curHp >= 0) lastHp = curHp;
      if (impactTimer > 0) impactTimer = Math.max(0, impactTimer - sec);

      dArmLx = dArmLy = dArmLz = dArmLrx = dArmLrz = 0;
      dArmRx = dArmRy = dArmRz = dArmRrx = 0;
      dHandLrx = 0;

      if (rowBlend > 0.005) {
        var rSpd = 0;
        if (riding && typeof riding.vx === 'number' && typeof riding.vz === 'number') {
          rSpd = Math.sqrt(riding.vx * riding.vx + riding.vz * riding.vz);
        }
        rowPhase += sec * (2.2 + Math.min(5.0, rSpd * 1.4));
        var pull = Math.sin(rowPhase);
        var lift = Math.cos(rowPhase);
        var amp = rowBlend * (0.35 + Math.min(0.65, rSpd * 0.25));
        dArmLz += (-0.032 * pull) * amp;
        dArmLy += (0.016 * lift) * amp;
        dArmLrx += (0.14 * pull) * amp;
        dArmRz += (-0.032 * pull) * amp;
        dArmRy += (0.016 * lift) * amp;
        dArmRrx += (0.14 * pull) * amp;
        U.rowFrames++;
      }

      if (braceBlend > 0.005) {
        var imp = impactTimer > 0 ? Math.sin((impactTimer / 0.14) * Math.PI) : 0;
        dArmLx += (0.045) * braceBlend;
        dArmLy += (0.032 - 0.014 * imp) * braceBlend;
        dArmLz += (-0.038 + 0.028 * imp) * braceBlend;
        dArmLrx += (-0.22 + 0.12 * imp) * braceBlend;
        dArmLrz += (-0.18) * braceBlend;
        dHandLrx += (0.08 * imp) * braceBlend;
        U.braceFrames++;
      }

      if (rowBlend > 0.005 || braceBlend > 0.005) {
        if (armL) {
          armL.position.x += dArmLx; armL.position.y += dArmLy; armL.position.z += dArmLz;
          armL.rotation.x += dArmLrx; armL.rotation.z += dArmLrz;
        }
        if (armR) {
          armR.position.x += dArmRx; armR.position.y += dArmRy; armR.position.z += dArmRz;
          armR.rotation.x += dArmRrx;
        }
        if (handL) handL.rotation.x += dHandLrx;
        vmApplied = true;
      }
    }

    if (budgetTight) {
      U.skippedBudget++;
      return;
    }

    // 2) Wooden Loch Boats wave buoyancy, bow-lift & turn-bank (direct array walk, <= 36 blocks)
    var boats = W.boats;
    if (boats && boats.length) {
      var p = W.P || W.player;
      var px = p ? (typeof p.x === 'number' ? p.x : (p.position ? p.position.x : 0)) : 0;
      var pz = p ? (typeof p.z === 'number' ? p.z : (p.position ? p.position.z : 0)) : 0;
      for (var i = 0; i < boats.length && bCount < BOAT_CAP; i++) {
        var b = boats[i];
        var bm = b && (b.mesh || b.group);
        if (!bm || !bm.visible || !bm.position) continue;
        var dx = bm.position.x - px, dz = bm.position.z - pz;
        if (dx * dx + dz * dz > 1296) continue;
        var vx = typeof b.vx === 'number' ? b.vx : 0;
        var vz = typeof b.vz === 'number' ? b.vz : 0;
        var spd = Math.sqrt(vx * vx + vz * vz);
        var curYaw = bm.rotation ? bm.rotation.y : 0;
        var dYaw = (typeof b._prevYaw362 === 'number') ? (curYaw - b._prevYaw362) : 0;
        b._prevYaw362 = curYaw;
        if (dYaw > 3.14159) dYaw -= 6.28318;
        if (dYaw < -3.14159) dYaw += 6.28318;

        var waveBob = Math.sin(tSec * 2.1 + i * 1.3) * 0.045;
        var waveRoll = Math.sin(tSec * 1.7 + i * 2.1) * 0.032 + Math.max(-0.12, Math.min(0.12, -dYaw * 2.4));
        var bowPitch = Math.cos(tSec * 1.9 + i * 0.9) * 0.022 - Math.min(0.08, spd * 0.025);

        bMeshes[bCount] = bm;
        bOrigY[bCount] = bm.position.y;
        bOrigRx[bCount] = bm.rotation.x;
        bOrigRz[bCount] = bm.rotation.z;
        bm.position.y = bOrigY[bCount] + waveBob;
        bm.rotation.x = bOrigRx[bCount] + bowPitch;
        bm.rotation.z = bOrigRz[bCount] + waveRoll;
        bCount++;
        U.boatFrames++;
      }
    }
  }

  function postRender() {
    if (vmApplied) {
      if (armL) {
        armL.position.x -= dArmLx; armL.position.y -= dArmLy; armL.position.z -= dArmLz;
        armL.rotation.x -= dArmLrx; armL.rotation.z -= dArmLrz;
      }
      if (armR) {
        armR.position.x -= dArmRx; armR.position.y -= dArmRy; armR.position.z -= dArmRz;
        armR.rotation.x -= dArmRrx;
      }
      if (handL) handL.rotation.x -= dHandLrx;
      vmApplied = false;
    }
    for (var i = 0; i < bCount; i++) {
      var bm = bMeshes[i];
      bm.position.y = bOrigY[i];
      bm.rotation.x = bOrigRx[i];
      bm.rotation.z = bOrigRz[i];
      bMeshes[i] = null;
    }
    bCount = 0;
  }

  U._preRender = preRender;
  U._postRender = postRender;

  function tryHook() {
    var r = W.renderer;
    if (!r || typeof r.render !== 'function') return false;
    if (r.__boatShieldAni362Wrapped) return true;
    var origRender = r.render;
    r.render = function boatShieldAni362Render(sc, cam) {
      var t = (W.performance && W.performance.now) ? W.performance.now() : Date.now();
      try { preRender(t); } catch (_) {}
      try {
        return origRender.call(this, sc, cam);
      } finally {
        try { postRender(); } catch (_) {}
      }
    };
    r.__boatShieldAni362Wrapped = 1;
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
