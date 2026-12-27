
/* GLX-FP-ANI-335 (for v1.2.336): purely additive first-person animation polish layered on top of
   glx-fp-viewmodel-333's camera-locked vm333_armL / vm333_armR rig. Never touches sleeve/skin
   materials, textures, grip sockets or held-item fitting; never enables any legacy arm rig.
   Off-switch: ?noFpAni335=1 or window.__noFpAni335 = true.
   Zero per-frame allocations, zero per-frame scene traversal (arms cached once when the rig is built). */
(function glxFpAni335(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('noFpAni335=1') >= 0;
  if (offQ) W.__noFpAni335 = true;
  function isOff() { return offQ || W.__noFpAni335 === true; }

  var D = W.__fpAni335 = {
    ver: '1.2.336', on: isOff() ? 0 : 1, off: isOff() ? 1 : 0,
    frames: 0, kind: '', phase: 'idle', equipK: 0, swingK: 0, placeK: 0, swimK: 0,
    swayX: 0, swayY: 0, landK: 0, pickGripFixed: 0, cached: 0, hookedAdd: 0, sceneHooked: 0, restores: 0, err: null
  };
  function ERR(where, e) { if (!D.err) D.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }

  // ---- cached rig refs (filled once when the 333 rig adds its arms) ----
  var rig = null, armL = null, armR = null, handL = null, handR = null, gripR = null, vmScene = null;

  function cacheFromRig(r) {
    if (!r || rig === r) return;
    var L = null, R = null, kids = r.children || [];
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (!c) continue;
      if (c.name === 'vm333_armL') L = c;
      else if (c.name === 'vm333_armR') R = c;
    }
    if (!L || !R) return;
    rig = r; armL = L; armR = R; handL = null; handR = null; gripR = null;
    var j, k2, g2;
    for (j = 0; j < L.children.length; j++) if (L.children[j] && L.children[j].name === 'vm333_handL') handL = L.children[j];
    for (k2 = 0; k2 < R.children.length; k2++) if (R.children[k2] && R.children[k2].name === 'vm333_handR') handR = R.children[k2];
    if (handR && handR.children) {
      for (g2 = 0; g2 < handR.children.length; g2++) if (handR.children[g2] && handR.children[g2].name === 'vm333_gripR') gripR = handR.children[g2];
    }
    vmScene = r.parent || null;
    D.cached = 1;
    hookScene();
  }

  function hookScene() {
    if (!vmScene || vmScene.__fpAni335Hooked) return;
    var prevB = vmScene.onBeforeRender, prevA = vmScene.onAfterRender;
    vmScene.onBeforeRender = function () {
      if (typeof prevB === 'function') { try { prevB.apply(this, arguments); } catch (_) {} }
      try { beforeDraw(); } catch (e) { ERR('before', e); try { restore(); } catch (_) {} }
    };
    vmScene.onAfterRender = function () {
      try { restore(); } catch (e) { ERR('after', e); }
      if (typeof prevA === 'function') { try { prevA.apply(this, arguments); } catch (_) {} }
    };
    vmScene.__fpAni335Hooked = 1;
    D.sceneHooked = 1;
  }

  function hookAdd() {
    var T = (typeof THREE !== 'undefined' && THREE) || W.THREE || null;
    if (!T || !T.Object3D || !T.Object3D.prototype) return false;
    var P3 = T.Object3D.prototype;
    if (P3.add && P3.add.__fpAni335) return true;
    var origAdd = P3.add;
    var wrapAdd = function (o) {
      var r = origAdd.apply(this, arguments);
      try {
        if (o && o.name === 'glx_fp_viewmodel_333') cacheFromRig(o);
        else if (o && (o.name === 'vm333_armL' || o.name === 'vm333_armR') && this && this.name === 'glx_fp_viewmodel_333') cacheFromRig(this);
      } catch (e) { ERR('add', e); }
      return r;
    };
    for (var k in origAdd) if (!(k in wrapAdd)) try { wrapAdd[k] = origAdd[k]; } catch (_) {}
    wrapAdd.__fpAni335 = true;
    P3.add = wrapAdd;
    D.hookedAdd = 1;
    return true;
  }
  if (!hookAdd()) {
    var tries = 0;
    var iv = setInterval(function () { if (hookAdd() || ++tries > 200) clearInterval(iv); }, 50);
  }

  // ---- state (scalars only) ----
  var lastNow = 0;
  var lastSel = -1, equipT = 99;
  var lastSwingT = 0, lastPlaceT = 0;
  var swingStart = -1, swingDur = 0.3;
  var placeStart = -1;
  var swimBlend = 0, swimPhase = 0;
  var lastYaw = null, lastPitch = null, swayX = 0, swayY = 0;
  var wasGround = true, landK = 0, airT = 0;
  var applied = false;

  // saved base transforms (restore after draw so nothing accumulates)
  var sLx = 0, sLy = 0, sLz = 0, sLrx = 0, sLry = 0, sLrz = 0, sLhX = 0, sLhY = 0, sLhZ = 0;
  var sRx = 0, sRy = 0, sRz = 0, sRrx = 0, sRry = 0, sRrz = 0, sRhX = 0, sRhY = 0, sRhZ = 0;
  var sGx = 0, sGy = 0, sGz = 0, sGrx = 0, sGry = 0, sGrz = 0, gripSaved = false;

  function hasModelzPick(g) {
    if (!g || !g.children) return false;
    for (var i = 0; i < g.children.length; i++) {
      var c = g.children[i];
      if (!c || !c.visible) continue;
      if (c.name && c.name.indexOf('fpTool335_pick') === 0) return true;
      if (c.children && c.children.length) {
        for (var j = 0; j < c.children.length; j++) {
          var cc = c.children[j];
          if (cc && cc.visible && cc.name && cc.name.indexOf('fpTool335_pick') === 0) return true;
        }
      }
    }
    return false;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function easeOutCubic(t) { t = clamp(t, 0, 1); var u = 1 - t; return 1 - u * u * u; }

  function getSel() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }
  function getSwingT() { try { return typeof swingT !== 'undefined' ? (+swingT || 0) : 0; } catch (_) { return 0; } }
  function getSwingD() { try { return typeof swingD !== 'undefined' ? (+swingD || 0.3) : 0.3; } catch (_) { return 0.3; } }
  function getPlaceT() { try { return typeof placeT !== 'undefined' ? (+placeT || 0) : 0; } catch (_) { return 0; } }
  function kindOf(id) {
    try { var v = W.__fpVm333; if (v && v.lastId === id && v.lastKind) return v.lastKind; } catch (_) {}
    return id ? 'other' : 'empty';
  }
  function isSwim() {
    try {
      if (typeof swimming !== 'undefined' && swimming) return true;
      if (W.swimDeep) return true;
      if (typeof inWater !== 'undefined' && inWater && typeof P !== 'undefined' && P && !P.onGround) return true;
    } catch (_) {}
    return false;
  }
  function yawNow() { try { return typeof P !== 'undefined' && P ? (+P.yaw || 0) : 0; } catch (_) { return 0; } }
  function pitchNow() { try { return typeof P !== 'undefined' && P ? (+P.pitch || 0) : 0; } catch (_) { return 0; } }
  function groundNow() { try { return typeof P !== 'undefined' && P ? !!P.onGround : true; } catch (_) { return true; } }

  function save() {
    sLx = armL.position.x; sLy = armL.position.y; sLz = armL.position.z;
    sLrx = armL.rotation.x; sLry = armL.rotation.y; sLrz = armL.rotation.z;
    sRx = armR.position.x; sRy = armR.position.y; sRz = armR.position.z;
    sRrx = armR.rotation.x; sRry = armR.rotation.y; sRrz = armR.rotation.z;
    if (handL) { sLhX = handL.rotation.x; sLhY = handL.rotation.y; sLhZ = handL.rotation.z; }
    if (handR) { sRhX = handR.rotation.x; sRhY = handR.rotation.y; sRhZ = handR.rotation.z; }
    if (gripR) {
      sGx = gripR.position.x; sGy = gripR.position.y; sGz = gripR.position.z;
      sGrx = gripR.rotation.x; sGry = gripR.rotation.y; sGrz = gripR.rotation.z;
      gripSaved = true;
    } else { gripSaved = false; }
  }
  function restore() {
    if (!applied || !armL || !armR) { applied = false; return; }
    armL.position.set(sLx, sLy, sLz); armL.rotation.set(sLrx, sLry, sLrz);
    armR.position.set(sRx, sRy, sRz); armR.rotation.set(sRrx, sRry, sRrz);
    if (handL) handL.rotation.set(sLhX, sLhY, sLhZ);
    if (handR) handR.rotation.set(sRhX, sRhY, sRhZ);
    if (gripR && gripSaved) {
      gripR.position.set(sGx, sGy, sGz);
      gripR.rotation.set(sGrx, sGry, sGrz);
      gripSaved = false;
    }
    applied = false;
    D.restores++;
  }

  // additive accumulators for this draw
  var Rx = 0, Ry = 0, Rz = 0, Rrx = 0, Rry = 0, Rrz = 0, Rhx = 0, Rhy = 0, Rhz = 0;
  var Lx = 0, Ly = 0, Lz = 0, Lrx = 0, Lry = 0, Lrz = 0, Lhx = 0, Lhy = 0, Lhz = 0;
  function zeroAcc() {
    Rx = Ry = Rz = Rrx = Rry = Rrz = Rhx = Rhy = Rhz = 0;
    Lx = Ly = Lz = Lrx = Lry = Lrz = Lhx = Lhy = Lhz = 0;
  }

  function beforeDraw() {
    if (!armL || !armR || !rig) return;
    if (applied) restore();
    var now = performance.now();
    var dt = lastNow ? (now - lastNow) / 1000 : 0.016;
    lastNow = now;
    dt = clamp(dt, 0.001, 0.1);

    var id = getSel();
    var kind = kindOf(id);
    var st = getSwingT(), sd = getSwingD(), pt = getPlaceT();
    var swim = isSwim();

    // equip detection
    if (lastSel < 0) lastSel = id;
    else if (id !== lastSel) { lastSel = id; equipT = 0; }
    equipT += dt;

    // swing trigger: rising edge of the game's swing timer, tracked on our own clock so the
    // 3-phase arc always plays fully even when mining shortens swingD
    if (st > lastSwingT + 1e-4) {
      swingStart = now;
      swingDur = clamp(sd > 0 ? sd : 0.3, 0.2, 0.36);
      if (swingDur < 0.26) swingDur = 0.26;
    }
    lastSwingT = st;
    if (pt > lastPlaceT + 1e-4) placeStart = now;
    lastPlaceT = pt;

    // look inertia
    var y = yawNow(), p = pitchNow();
    if (lastYaw === null) { lastYaw = y; lastPitch = p; }
    var dy = y - lastYaw; lastYaw = y;
    while (dy > Math.PI) dy -= 6.283185307;
    while (dy < -Math.PI) dy += 6.283185307;
    var dp = p - lastPitch; lastPitch = p;
    var decay = Math.exp(-dt * 7.5);
    swayX = clamp(swayX * decay + dy * 0.55, -0.045, 0.045);
    swayY = clamp(swayY * decay + dp * 0.55, -0.035, 0.035);

    // landing cushion
    var g = groundNow();
    if (!g) airT += dt;
    if (g && !wasGround && airT > 0.18) landK = 1;
    if (g) airT = 0;
    wasGround = g;
    landK *= Math.exp(-dt * 6.5);
    if (landK < 0.002) landK = 0;

    // swim blend
    var target = swim ? 1 : 0;
    swimBlend += (target - swimBlend) * Math.min(1, dt * 6);
    if (Math.abs(swimBlend - target) < 0.002) swimBlend = target;
    if (swimBlend > 0) swimPhase += dt * 3.3;

    D.frames++;
    D.kind = kind;
    D.on = isOff() ? 0 : 1; D.off = isOff() ? 1 : 0;

    if (isOff() || !rig.visible) {
      D.phase = 'idle'; D.equipK = 0; D.swingK = 0; D.placeK = 0; D.swimK = swimBlend;
      return;
    }

    zeroAcc();
    var phase = 'idle';
    var swK = 0, plK = 0;

    // ---- swim strokes (both arms, same connected 333 rig) ----
    if (swimBlend > 0.001) {
      var b = smoother(swimBlend);
      var th = swimPhase;
      // C2-continuous asymmetric cycle: slow reach/glide, stronger pull
      var s1 = Math.sin(th), c1 = Math.cos(th);
      var pull = 0.5 - 0.5 * Math.cos(th);            // 0..1
      var glide = Math.sin(th + 0.6);
      var bob = Math.sin(th * 0.5) * 0.010;
      var bare = (kind === 'empty') || !id;
      // left arm: forward reach then outward/back sweep
      Lz += (-0.035 * c1 - 0.012 * glide) * b;
      Lx += (-0.030 * pull + 0.012) * b;
      Ly += (0.018 * s1 + bob) * b;
      Lry += (-0.16 * s1) * b;
      Lrx += (0.10 * c1) * b;
      Lrz += (0.10 * pull) * b;
      Lhx += (-0.12 * s1) * b;
      if (bare) {
        // symmetric breaststroke on the right arm
        Rz += (-0.035 * c1 - 0.012 * glide) * b;
        Rx += (0.030 * pull - 0.012) * b;
        Ry += (0.018 * s1 + bob) * b;
        Rry += (0.16 * s1) * b;
        Rrx += (0.10 * c1) * b;
        Rrz += (-0.10 * pull) * b;
        Rhx += (-0.12 * s1) * b;
      } else {
        // stabilized right-arm forward paddle carrying the item: small steady motion only
        Rz += (-0.012 * c1) * b;
        Ry += (0.008 * s1 + bob) * b;
        Rrx += (0.04 * c1) * b;
        Rrz += (-0.03 * s1) * b;
      }
      phase = 'swim';
    }
    var land = 1 - swimBlend;

    // ---- swing / place (land only, faded out while swimming) ----
    var swingP = -1;
    if (swingStart >= 0) {
      swingP = (now - swingStart) / 1000 / swingDur;
      if (swingP >= 1) { swingStart = -1; swingP = -1; }
    }
    var placeP = -1;
    if (placeStart >= 0) {
      placeP = (now - placeStart) / 1000 / 0.22;
      if (placeP >= 1) { placeStart = -1; placeP = -1; }
    }

    if (swingP >= 0 && land > 0.01) {
      var q = swingP;
      if (kind === 'sword') {
        // diagonal cross-body slash: small wind-up, fast diagonal cut, clean return
        var wS = smoother(q / 0.18) * (1 - smoother((q - 0.18) / 0.12));
        var cut = smoother((q - 0.18) / 0.24);
        var ret = 1 - smoother((q - 0.46) / 0.54);
        var s = cut * ret;
        swK = Math.max(wS, s);
        Rx += (0.035 * wS - 0.115 * s) * land;
        Ry += (0.035 * wS - 0.045 * s) * land;
        Rz += (0.025 * wS - 0.045 * s) * land;
        Rrx += (0.22 * wS - 0.20 * s) * land;
        Rry += (-0.18 * wS + 0.42 * s) * land;
        Rrz += (-0.20 * wS + 0.62 * s) * land;
        Rhz += (0.30 * s - 0.10 * wS) * land;
        Rhx += (-0.18 * s) * land;
        Lx += 0.012 * s * land; Lry += 0.05 * s * land;
        phase = q < 0.18 ? 'slash-windup' : (q < 0.46 ? 'slash' : 'slash-return');
      } else if (kind === 'empty' || !id) {
        // bare-hand punch: snappy forward jab, slight forearm twist, shoulder follow-through
        var jw = smoother(q / 0.16) * (1 - smoother((q - 0.16) / 0.10));
        var jab = smoother((q - 0.16) / 0.18) * (1 - smoother((q - 0.40) / 0.60));
        swK = Math.max(jw, jab);
        Rz += (0.030 * jw - 0.095 * jab) * land;
        Rx += (0.012 * jw - 0.030 * jab) * land;
        Ry += (0.012 * jw - 0.010 * jab) * land;
        Rrx += (0.10 * jw - 0.12 * jab) * land;
        Rrz += (0.28 * jab) * land;
        Rry += (0.10 * jab) * land;
        phase = q < 0.16 ? 'punch-windup' : (q < 0.40 ? 'punch' : 'punch-return');
      } else if (kind === 'block' || kind === 'torch') {
        // holding a block: swing acts like a short tap
        var tp = Math.sin(Math.PI * smoother(q));
        swK = tp;
        Rz += -0.035 * tp * land; Ry += -0.015 * tp * land; Rrx += -0.18 * tp * land;
        phase = 'tap';
      } else {
        // weighty mining swing: wind-up raise -> fast downward strike -> damped recovery
        var wM = smoother(q / 0.24) * (1 - smoother((q - 0.26) / 0.16));
        var strikeRaw = (q - 0.26) / 0.20;
        var strike = strikeRaw <= 0 ? 0 : (strikeRaw >= 1 ? 1 : strikeRaw * strikeRaw); // accelerating strike
        var rec = 1 - smoother((q - 0.50) / 0.50);
        var m = strike * rec;
        // small damped rebound after impact
        var reb = q > 0.50 ? Math.sin((q - 0.50) * 14) * Math.exp(-(q - 0.50) * 7) * 0.12 : 0;
        m += reb * strike;
        swK = Math.max(wM, Math.min(1, m));
        Ry += (0.050 * wM - 0.075 * m) * land;
        Rz += (0.030 * wM - 0.060 * m) * land;
        Rx += (0.020 * wM - 0.035 * m) * land;
        Rrx += (0.36 * wM - 0.66 * m) * land;
        Rry += (kind === 'pick' ? (-0.04 * wM + 0.06 * m) : (-0.10 * wM + 0.16 * m)) * land;
        Rrz += (kind === 'pick' ? (-0.05 * wM + 0.06 * m) : (-0.12 * wM + 0.16 * m)) * land;
        Rhx += (0.12 * wM - 0.30 * m) * land;
        // left-arm brace counterbalance (only when the left arm is shown)
        Lx += -0.010 * m * land; Ly += 0.012 * m * land; Lrz += -0.06 * m * land;
        phase = q < 0.26 ? 'mine-windup' : (q < 0.50 ? 'mine-strike' : 'mine-recover');
      }
    }

    if (placeP >= 0 && land > 0.01 && !(swingP >= 0 && kind !== 'block' && kind !== 'torch')) {
      // crisp forward-downward press pulse with subtle wrist tilt
      var pp = placeP;
      var press = pp < 0.38 ? smoother(pp / 0.38) : (1 - smoother((pp - 0.38) / 0.62));
      plK = press;
      Rz += -0.050 * press * land;
      Ry += -0.032 * press * land;
      Rrx += -0.20 * press * land;
      Rhx += -0.16 * press * land;
      Rrz += 0.06 * press * land;
      Lx += -0.006 * press * land; Ly += -0.006 * press * land;
      if (phase === 'idle') phase = 'place';
    } else if (placeP >= 0) {
      plK = 0;
    }

    // ---- equip dip-and-pull-up (~0.22s ease-out) ----
    var eq = 0;
    if (equipT < 0.22) {
      eq = 1 - easeOutCubic(equipT / 0.22);
      Ry += -0.110 * eq; Rx += 0.018 * eq; Rrx += -0.30 * eq; Rrz += -0.10 * eq;
      Ly += -0.090 * eq; Lrx += -0.24 * eq;
      if (phase === 'idle') phase = 'equip';
    }

    // ---- look sway + landing cushion (shared, subtle) ----
    Rx += swayX; Ry += swayY - 0.030 * landK;
    Lx += swayX * 0.9; Ly += swayY * 0.9 - 0.030 * landK;
    Rry += swayX * 0.9; Rrx += -swayY * 0.8 + 0.08 * landK;
    Lry += swayX * 0.8; Lrx += -swayY * 0.8 + 0.08 * landK;
    if (phase === 'idle' && landK > 0.05) phase = 'land';
    if (phase === 'idle' && (Math.abs(swayX) > 0.004 || Math.abs(swayY) > 0.004)) phase = 'sway';

    save();
    applied = true;
    armR.position.set(sRx + Rx, sRy + Ry, sRz + Rz);
    armR.rotation.set(sRrx + Rrx, sRry + Rry, sRrz + Rrz);
    armL.position.set(sLx + Lx, sLy + Ly, sLz + Lz);
    armL.rotation.set(sLrx + Lrx, sLry + Lry, sLrz + Lrz);
    if (handR) handR.rotation.set(sRhX + Rhx, sRhY + Rhy, sRhZ + Rhz);
    if (handL) handL.rotation.set(sLhX + Lhx, sLhY + Lhy, sLhZ + Lhz);
    // Pickaxe grip fix: seat handle straight through closed fist with head pointing forward (-Z)
    D.pickGripFixed = 0;
    if (gripR && kind === 'pick') {
      var mzPick = hasModelzPick(gripR);
      gripR.position.set(0.002, -0.014, -0.072);
      if (mzPick) {
        // Modelz sculpted pickaxe already builds its front needle along -Z
        gripR.rotation.set(-0.14, 0.04, 0.85);
        D.pickGripFixed = 'modelz';
      } else {
        // Base buildToolModel pickaxe builds its long swept spike along -X -> rotate -90 deg around Y to point -Z
        gripR.rotation.set(-0.14, -1.52, 0.85);
        D.pickGripFixed = 'base';
      }
    }

    D.phase = phase;
    D.equipK = eq;
    D.swingK = swK;
    D.placeK = plK;
    D.swimK = swimBlend;
    D.swayX = swayX; D.swayY = swayY; D.landK = landK;
  }
})(typeof window !== 'undefined' ? window : this);
