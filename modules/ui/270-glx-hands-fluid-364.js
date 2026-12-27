
/* Glencraft v1.2.364 — 1P Hands & Arms Fluidity & Finger Articulation
   Strictly additive, 0 extra rAF, 0 renderer.render hooks, 0 lights, 0 allocations, 0 material edits.
   Hooks vmScene.onBeforeRender / onAfterRender so it runs right after prepare1pViewmodel()
   and restores every pivot to 0.0000 drift after the viewmodel pass. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  if (W.__glxHandsFluid364Loaded) return;
  W.__glxHandsFluid364Loaded = true;

  var qs = '';
  try { qs = (W.location && W.location.search) ? String(W.location.search) : ''; } catch (_) {}
  var lsOff = false;
  try { lsOff = !!(W.localStorage && W.localStorage.getItem('glen_nohandsfluid364') === '1'); } catch (_) {}
  var qsOff = /[?&]noHandsFluid364(?:=(?:1|true|yes))?(?:&|#|$)/i.test(qs);

  function isOff() {
    if (qsOff || lsOff || W.__noHandsFluid364) return true;
    try { if (W.localStorage && W.localStorage.getItem('glen_nohandsfluid364') === '1') return true; } catch (_) {}
    return false;
  }

  var stats = {
    version: '1.2.364',
    active: false,
    hooked: false,
    frames: 0,
    fingersFoundL: 0,
    fingersFoundR: 0,
    swayX: 0,
    swayY: 0,
    equipAnim: 0,
    clench: 0
  };
  W.__handsFluid364 = stats;

  if (isOff()) return;

  function findByName(root, target, depth) {
    if (!root || depth > 5) return null;
    if (root.name === target) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var hit = findByName(ch[i], target, depth + 1);
      if (hit) return hit;
    }
    return null;
  }

  var vmSceneRef = null;
  var armL = null, armR = null, handL = null, handR = null;

  var F_CAP = 6;
  var fProxL = new Array(F_CAP), fDistL = new Array(F_CAP), fCntL = 0;
  var fProxR = new Array(F_CAP), fDistR = new Array(F_CAP), fCntR = 0;
  var svLpx = new Float64Array(F_CAP), svLdx = new Float64Array(F_CAP);
  var svRpx = new Float64Array(F_CAP), svRdx = new Float64Array(F_CAP);

  function collectDigits(handObj, proxOut, distOut) {
    var cnt = 0;
    if (!handObj || !handObj.children) return 0;
    var ch = handObj.children;
    for (var i = 0; i < ch.length && cnt < F_CAP; i++) {
      var g = ch[i];
      if (!g || g.isMesh) continue;
      if (g.name === 'vm333_gripR' || g.name === 'vm333_gripL') continue;
      if (!g.children || g.children.length === 0) continue;
      var d = null;
      var gc = g.children;
      for (var j = 0; j < gc.length; j++) {
        var c = gc[j];
        if (c && !c.isMesh && c.children && c.children.length > 0) {
          d = c;
          break;
        }
      }
      proxOut[cnt] = g;
      distOut[cnt] = d;
      cnt++;
    }
    return cnt;
  }

  function resolveRig(sc) {
    if (!sc) return false;
    if (sc === vmSceneRef && armR && handR) return true;
    vmSceneRef = sc;
    armL = findByName(sc, 'vm333_armL', 0);
    armR = findByName(sc, 'vm333_armR', 0);
    handL = armL ? findByName(armL, 'vm333_handL', 0) : findByName(sc, 'vm333_handL', 0);
    handR = armR ? findByName(armR, 'vm333_handR', 0) : findByName(sc, 'vm333_handR', 0);
    fCntL = collectDigits(handL, fProxL, fDistL);
    fCntR = collectDigits(handR, fProxR, fDistR);
    stats.fingersFoundL = fCntL;
    stats.fingersFoundR = fCntR;
    return !!(armL || armR);
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  var lastT = 0;
  var prevYaw = 0, prevPitch = 0, hasLook = false;
  var swayX = 0, swayY = 0, swayVx = 0, swayVy = 0;
  var prevSel = -999, equipT = 0;
  var swingSmooth = 0, placeSmooth = 0;
  var phase = 0;

  var applied = false;
  var bALpx = 0, bALpy = 0, bALpz = 0, bALrx = 0, bALry = 0, bALrz = 0;
  var bARpx = 0, bARpy = 0, bARpz = 0, bARrx = 0, bARry = 0, bARrz = 0;
  var bHLrx = 0, bHLry = 0, bHLrz = 0;
  var bHRrx = 0, bHRry = 0, bHRrz = 0;
  var lookBuf = new Float32Array(2);

  function readLook(out) {
    var p = W.P || W.player;
    var cam = W.camera;
    if (p && typeof p.yaw === 'number' && typeof p.pitch === 'number') {
      out[0] = p.yaw;
      out[1] = p.pitch;
      return true;
    }
    if (cam && cam.rotation) {
      out[0] = cam.rotation.y || 0;
      out[1] = cam.rotation.x || 0;
      return true;
    }
    return false;
  }

  function readSlotId() {
    var p = W.P || W.player;
    if (typeof W.sel === 'number') return W.sel;
    if (p && typeof p.sel === 'number') return p.sel;
    var vmObj = W.__fpVm333;
    if (vmObj && typeof vmObj.lastId === 'number') return vmObj.lastId;
    return -1;
  }

  function applyPreRender(sc) {
    applied = false;
    if (isOff()) { stats.active = false; return; }
    var cm = (typeof W.camMode === 'number') ? W.camMode : 0;
    if (cm !== 0) { stats.active = false; return; }
    if (!resolveRig(sc)) { stats.active = false; return; }

    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var dt = lastT > 0 ? clamp((now - lastT) * 0.001, 0.001, 0.05) : 0.016;
    lastT = now;
    phase += dt;

    // 1) Camera-look angular velocity -> critically-damped spring sway
    if (readLook(lookBuf)) {
      if (hasLook) {
        var dyaw = clamp(angleDiff(lookBuf[0], prevYaw), -0.35, 0.35);
        var dpitch = clamp(lookBuf[1] - prevPitch, -0.35, 0.35);
        swayVx += (-dyaw * 14.0) * dt;
        swayVy += (-dpitch * 11.0) * dt;
      }
      prevYaw = lookBuf[0];
      prevPitch = lookBuf[1];
      hasLook = true;
    }
    var ax = -68.0 * swayX - 15.5 * swayVx;
    var ay = -68.0 * swayY - 15.5 * swayVy;
    swayVx += ax * dt;
    swayVy += ay * dt;
    swayX = clamp(swayX + swayVx * dt, -0.055, 0.055);
    swayY = clamp(swayY + swayVy * dt, -0.045, 0.045);

    // 2) Hotbar item-switch smooth equip flourish
    var curSel = readSlotId();
    if (prevSel !== -999 && curSel !== prevSel) {
      equipT = 1.0;
    }
    prevSel = curSel;
    if (equipT > 0) {
      equipT = Math.max(0, equipT - dt * 5.2);
    }
    var eqCurve = equipT * equipT;

    // 3) Swing, place, and movement state
    var swK = 0;
    try {
      var st = typeof W.swingT === 'number' ? W.swingT : 0;
      var sd = (typeof W.swingD === 'number' && W.swingD > 0) ? W.swingD : 0.3;
      if (st > 0) swK = Math.sin((1 - Math.max(0, st) / sd) * Math.PI);
    } catch (_) {}
    var plK = 0;
    try {
      var pt = typeof W.placeT === 'number' ? W.placeT : 0;
      if (pt > 0) plK = Math.sin(clamp(pt / 0.2, 0, 1) * Math.PI);
    } catch (_) {}

    var alpha = 1 - Math.exp(-dt * 18.0);
    swingSmooth += (swK - swingSmooth) * alpha;
    placeSmooth += (plK - placeSmooth) * alpha;

    var ba = (typeof W.bobAmt === 'number') ? clamp(W.bobAmt, 0, 1.5) : 0;
    var wp = (typeof W.walkPhase === 'number') ? W.walkPhase : (phase * 4.0);
    var idleWave = Math.sin(phase * 1.85);
    var idleWave2 = Math.cos(phase * 1.32);

    var clench = clamp(swingSmooth * 0.85 + placeSmooth * 0.55, 0, 1);

    if (armL && armL.visible) {
      bALpx = armL.position.x; bALpy = armL.position.y; bALpz = armL.position.z;
      bALrx = armL.rotation.x; bALry = armL.rotation.y; bALrz = armL.rotation.z;

      var counterL = swingSmooth * 0.032;
      armL.position.x += swayX * 0.72 - counterL * 0.4;
      armL.position.y += swayY * 0.65 + idleWave * 0.0028 - counterL * 0.25;
      armL.position.z += counterL * 0.7;
      armL.rotation.x += swayY * 0.95 + Math.sin(wp) * 0.028 * ba - swingSmooth * 0.06;
      armL.rotation.y += swayX * 1.15 - swingSmooth * 0.08;
      armL.rotation.z += -swayX * 0.85 + idleWave2 * 0.018;
    }

    if (armR && armR.visible) {
      bARpx = armR.position.x; bARpy = armR.position.y; bARpz = armR.position.z;
      bARrx = armR.rotation.x; bARry = armR.rotation.y; bARrz = armR.rotation.z;

      armR.position.x += swayX * 0.82;
      armR.position.y += swayY * 0.75 - eqCurve * 0.11 + idleWave * 0.003;
      armR.position.z += eqCurve * 0.045;
      armR.rotation.x += swayY * 1.05 - eqCurve * 0.34 - Math.sin(wp) * 0.028 * ba;
      armR.rotation.y += swayX * 1.25 + placeSmooth * 0.07;
      armR.rotation.z += -swayX * 0.95 - idleWave2 * 0.018;
    }

    if (handL && armL && armL.visible) {
      bHLrx = handL.rotation.x; bHLry = handL.rotation.y; bHLrz = handL.rotation.z;
      handL.rotation.x += swayY * 0.85 + idleWave * 0.025 + Math.cos(wp) * 0.03 * ba;
      handL.rotation.y += swayX * 0.75;
      handL.rotation.z += -swayX * 0.55 + Math.sin(wp) * 0.022 * ba;

      for (var i = 0; i < fCntL; i++) {
        var pl = fProxL[i];
        var dl = fDistL[i];
        svLpx[i] = pl.rotation.x;
        var waveL = Math.sin(phase * 2.1 + i * 0.48) * 0.045 + Math.sin(wp + i * 0.35) * 0.04 * ba;
        pl.rotation.x += waveL - clench * 0.10;
        if (dl) {
          svLdx[i] = dl.rotation.x;
          dl.rotation.x += waveL * 0.85 - clench * 0.08;
        }
      }
    }

    if (handR && armR && armR.visible) {
      bHRrx = handR.rotation.x; bHRry = handR.rotation.y; bHRrz = handR.rotation.z;
      var wristLag = (swK - swingSmooth) * 0.24;
      handR.rotation.x += swayY * 0.95 - wristLag - placeSmooth * 0.14 - eqCurve * 0.20 + idleWave * 0.022;
      handR.rotation.y += swayX * 0.85 + swingSmooth * 0.09;
      handR.rotation.z += -swayX * 0.65 - swingSmooth * 0.12 - Math.sin(wp) * 0.025 * ba;

      for (var j = 0; j < fCntR; j++) {
        var pr = fProxR[j];
        var dr = fDistR[j];
        svRpx[j] = pr.rotation.x;
        var waveR = Math.sin(phase * 2.1 + j * 0.48 + 0.6) * 0.042 + Math.sin(wp + j * 0.35) * 0.038 * ba;
        var tightR = -clench * (0.20 + j * 0.025);
        pr.rotation.x += waveR + tightR;
        if (dr) {
          svRdx[j] = dr.rotation.x;
          dr.rotation.x += waveR * 0.85 + tightR * 0.85;
        }
      }
    }

    applied = true;
    stats.active = true;
    stats.frames++;
    stats.swayX = swayX;
    stats.swayY = swayY;
    stats.equipAnim = equipT;
    stats.clench = clench;
  }

  function restorePostRender() {
    if (!applied) return;
    applied = false;
    if (armL && armL.visible) {
      armL.position.set(bALpx, bALpy, bALpz);
      armL.rotation.set(bALrx, bALry, bALrz);
    }
    if (armR && armR.visible) {
      armR.position.set(bARpx, bARpy, bARpz);
      armR.rotation.set(bARrx, bARry, bARrz);
    }
    if (handL && armL && armL.visible) {
      handL.rotation.set(bHLrx, bHLry, bHLrz);
      for (var i = 0; i < fCntL; i++) {
        fProxL[i].rotation.x = svLpx[i];
        if (fDistL[i]) fDistL[i].rotation.x = svLdx[i];
      }
    }
    if (handR && armR && armR.visible) {
      handR.rotation.set(bHRrx, bHRry, bHRrz);
      for (var j = 0; j < fCntR; j++) {
        fProxR[j].rotation.x = svRpx[j];
        if (fDistR[j]) fDistR[j].rotation.x = svRdx[j];
      }
    }
  }

  function attachVmScene() {
    var vmObj = W.__fpVm333;
    var sc = vmObj && vmObj.scene;
    if (!sc) return false;
    if (sc.__glxHandsFluid364Hooked) {
      stats.hooked = true;
      return true;
    }
    var prevBefore = sc.onBeforeRender;
    var prevAfter = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof prevBefore === 'function') {
        try { prevBefore.apply(this, arguments); } catch (_) {}
      }
      try { applyPreRender(sc); } catch (_) {}
    };
    sc.onAfterRender = function () {
      try { restorePostRender(); } catch (_) {}
      if (typeof prevAfter === 'function') {
        try { prevAfter.apply(this, arguments); } catch (_) {}
      }
    };
    sc.__glxHandsFluid364Hooked = true;
    stats.hooked = true;
    return true;
  }

  var tries = 0;
  function tryAttach() {
    if (isOff() || attachVmScene()) return;
    if (++tries < 20 && typeof setTimeout === 'function') {
      setTimeout(tryAttach, tries < 6 ? 250 : 750);
    }
  }
  tryAttach();
})();
