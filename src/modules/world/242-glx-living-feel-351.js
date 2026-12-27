
/* GLX-LIVING-FEEL-351 (Animations): Living World & 1P Combat-Feel Pack.
   1) 1P Combat & Movement Feel (vm333_armL/R & vm333_handL/R only; vm333_gripR untouched):
      - Smooth strafe-tilt and camera turn-lag inertia for weighted arm motion.
      - Crisp crouch/sneak arm settle (gentle lower and inward brace).
      - Punchy mining/sword swing follow-through and off-hand recoil counter-balance.
   2) 4K Clansmen Living Highland Presence:
      - Gentle Highland breeze ripple on kilt/plaid/tassel pivots.
      - Dynamic guard/alert stance (targe brace + vigilant head scan) when hostiles or Night UFO
        are within 24 blocks, yielding cleanly whenever glx-ani-perfection-349 is talking.
   3) 4K Wildlife & Hostile Mob Living Reactions:
      - Proximity head-tracking toward player (<= 10 blocks) + natural ear/tail micro-flicks on
        friendly wildlife (Highland cows, sheep, deer, cats, wolves).
      - Crisp 200ms damped hit-flinch recoil pulse on hostile mobs when HP drops.
   Safety: zero extra rAF loops (piggybacks on renderer.render instance), zero per-frame
   allocations, zero per-frame tree walks, 0.0000 restore drift, Sonic freeze respected,
   auto-skips dt > 20ms or distance > 36 blocks.
   Off-switches: ?noLivingFeel351=1, window.__noLivingFeel351, localStorage.glen_nolivingfeel351='1'.
   Telemetry: window.__livingFeel351. */
(function glxLivingFeel351(W) {
  'use strict';
  if (W.__livingFeel351Init) return;
  W.__livingFeel351Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noLivingFeel351=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noLivingFeel351 = true;

  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.glen_nolivingfeel351 === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return offQ || !!W.__noLivingFeel351 || lsOff();
  }

  var U = W.__livingFeel351 = {
    ver: '1.2.351',
    on: isOff() ? 0 : 1,
    hooked: 0,
    frames: 0,
    fpFrames: 0,
    worldFrames: 0,
    dtSkipped: 0,
    farSkipped: 0,
    frozenSkipped: 0,
    crouchFrames: 0,
    swingPulses: 0,
    clanBreezeFrames: 0,
    clanAlertFrames: 0,
    clanTalkYields: 0,
    wildLookFrames: 0,
    wildFlickFrames: 0,
    hostileFlinches: 0,
    restored: 0,
    maxDrift: 0,
    err: null
  };

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 160);
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function wrapPi(a) {
    while (a > Math.PI) a -= 6.283185307179586;
    while (a < -Math.PI) a += 6.283185307179586;
    return a;
  }
  function nowMs() {
    return (W.performance && typeof W.performance.now === 'function') ? W.performance.now() : (+new Date());
  }
  function halted() {
    try {
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof started !== 'undefined' && !started) return true;
    } catch (_) {}
    return false;
  }
  function getP() {
    try { return (typeof P !== 'undefined' && P) ? P : (W.P || null); } catch (_) { return W.P || null; }
  }
  function getMobs() {
    try { return (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { return W.mobs || null; }
  }
  function getScene() {
    try { return (typeof scene !== 'undefined' && scene) ? scene : (W.scene || null); } catch (_) { return W.scene || null; }
  }
  function getRenderer() {
    try { return (typeof renderer !== 'undefined' && renderer) ? renderer : (W.renderer || null); } catch (_) { return W.renderer || null; }
  }
  function isSonicFrozen(m) {
    try {
      return !!(W.__sonic338 && typeof W.__sonic338.isFrozen === 'function' && W.__sonic338.isFrozen(m));
    } catch (_) { return false; }
  }

  /* ===================== Pre-allocated Restore Stack (Zero Per-Frame Allocs) ===================== */
  var RS_MAX = 320;
  var RS = [];
  var rsN = 0;
  for (var ri = 0; ri < RS_MAX; ri++) {
    RS.push({ o: null, pos: 0, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 });
  }

  function pushFull(o, dx, dy, dz, rx, ry, rz) {
    if (!o || !o.position || !o.rotation || rsN >= RS_MAX) return;
    if (dx === 0 && dy === 0 && dz === 0 && rx === 0 && ry === 0 && rz === 0) return;
    var s = RS[rsN++];
    s.o = o; s.pos = 1;
    s.px = o.position.x; s.py = o.position.y; s.pz = o.position.z;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    o.position.x = s.px + dx; o.position.y = s.py + dy; o.position.z = s.pz + dz;
    o.rotation.x = s.rx + rx; o.rotation.y = s.ry + ry; o.rotation.z = s.rz + rz;
  }

  function pushRot(o, rx, ry, rz) {
    if (!o || !o.rotation || rsN >= RS_MAX) return;
    if (rx === 0 && ry === 0 && rz === 0) return;
    var s = RS[rsN++];
    s.o = o; s.pos = 0;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    o.rotation.x = s.rx + rx; o.rotation.y = s.ry + ry; o.rotation.z = s.rz + rz;
  }

  function restoreTo(base) {
    for (var i = rsN - 1; i >= base; i--) {
      var s = RS[i], o = s.o;
      if (o) {
        if (s.pos) {
          o.position.x = s.px; o.position.y = s.py; o.position.z = s.pz;
        }
        o.rotation.x = s.rx; o.rotation.y = s.ry; o.rotation.z = s.rz;
        var dr = Math.abs(o.rotation.x - s.rx) + Math.abs(o.rotation.y - s.ry) + Math.abs(o.rotation.z - s.rz);
        if (s.pos) dr += Math.abs(o.position.x - s.px) + Math.abs(o.position.y - s.py) + Math.abs(o.position.z - s.pz);
        if (dr > U.maxDrift) U.maxDrift = dr;
        s.o = null;
      }
    }
    if (rsN > base) U.restored += (rsN - base);
    rsN = base;
  }

  /* ===================== Bounded Non-Traverse Child Lookup (One-Time Cache) ===================== */
  function findChild(root, name, depth) {
    if (!root || !root.children || depth > 4) return null;
    var ch = root.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c) continue;
      if (c.name === name) return c;
    }
    if (depth < 4) {
      for (var j = 0; j < ch.length; j++) {
        var sub = findChild(ch[j], name, depth + 1);
        if (sub) return sub;
      }
    }
    return null;
  }

  function findChildAny(root, n0, n1, n2, n3, depth) {
    if (!root || !root.children || depth > 4) return null;
    var ch = root.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c) continue;
      var nm = c.name;
      if (nm === n0 || nm === n1 || nm === n2 || nm === n3) return c;
    }
    if (depth < 4) {
      for (var j = 0; j < ch.length; j++) {
        var sub = findChildAny(ch[j], n0, n1, n2, n3, depth + 1);
        if (sub) return sub;
      }
    }
    return null;
  }

  /* ===================== 1) 1P Combat & Movement Feel ===================== */
  var armL = null, armR = null, handL = null, handR = null;
  var fpHavePrev = false;
  var fpPrevYaw = 0, fpPrevPitch = 0, fpPrevX = 0, fpPrevZ = 0;
  var lagYaw = 0, lagPitch = 0, strafeSm = 0;
  var crouchK = 0;
  var prevSwing = 0, swingPulseT = -1;
  var fpLastStepMs = -1;

  function resolveFpParts(sc) {
    if (armR && armL && armR.parent && armL.parent) return true;
    var root = null;
    try {
      var vm = W.__fpVm333;
      if (vm && vm.vs) root = vm.vs;
    } catch (_) {}
    if (!root) root = sc;
    if (!root) return false;
    armL = findChild(root, 'vm333_armL', 0);
    armR = findChild(root, 'vm333_armR', 0);
    handL = armL ? findChild(armL, 'vm333_handL', 0) : findChild(root, 'vm333_handL', 0);
    handR = armR ? findChild(armR, 'vm333_handR', 0) : findChild(root, 'vm333_handR', 0);
    return !!(armL || armR);
  }

  function isSneaking(p) {
    try {
      if (typeof sneakHeld !== 'undefined' && sneakHeld) return true;
    } catch (_) {}
    if (W.sneakHeld) return true;
    if (p && (p.crouching || p.sneaking || p.crouch || p.sneak)) return true;
    return false;
  }

  function readSwingVal(p) {
    var sv = 0;
    try { if (typeof swingT !== 'undefined' && swingT > 0) sv = +swingT; } catch (_) {}
    if (!sv && W.swingT > 0) sv = +W.swingT;
    if (!sv && p && p.swingT > 0) sv = +p.swingT;
    return sv;
  }

  function stepFp(dt, tms) {
    if (fpLastStepMs === tms) return;
    fpLastStepMs = tms;
    var p = getP();
    if (!p) return;

    var yaw = +p.yaw || 0;
    var pitch = +p.pitch || 0;
    var px = +p.x || 0;
    var pz = +p.z || 0;

    if (!fpHavePrev) {
      fpPrevYaw = yaw; fpPrevPitch = pitch; fpPrevX = px; fpPrevZ = pz;
      fpHavePrev = true;
    }

    var dYaw = clamp(wrapPi(yaw - fpPrevYaw), -0.35, 0.35);
    var dPitch = clamp(pitch - fpPrevPitch, -0.25, 0.25);
    var dx = px - fpPrevX;
    var dz = pz - fpPrevZ;
    fpPrevYaw = yaw; fpPrevPitch = pitch; fpPrevX = px; fpPrevZ = pz;

    /* project horizontal movement onto camera right axis */
    var invDt = dt > 0.001 ? (1 / dt) : 60;
    var vx = (typeof p.vx === 'number' && Math.abs(p.vx) > 0.001) ? p.vx : (dx * invDt);
    var vz = (typeof p.vz === 'number' && Math.abs(p.vz) > 0.001) ? p.vz : (dz * invDt);
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var strafeV = clamp(vx * cy + vz * sy, -6, 6) / 6;

    var aYaw = clamp(dt * 12, 0, 1);
    var aStr = clamp(dt * 10, 0, 1);
    lagYaw += (clamp(dYaw * 2.4, -0.18, 0.18) - lagYaw) * aYaw;
    lagPitch += (clamp(dPitch * 1.8, -0.12, 0.12) - lagPitch) * aYaw;
    strafeSm += (strafeV - strafeSm) * aStr;

    var crTarget = isSneaking(p) ? 1 : 0;
    crouchK += (crTarget - crouchK) * clamp(dt * 14, 0, 1);

    var sv = readSwingVal(p);
    if (sv > prevSwing + 0.02 || (sv > 0.01 && prevSwing <= 0.01)) {
      swingPulseT = 0;
      U.swingPulses++;
    }
    prevSwing = sv;

    if (swingPulseT >= 0) {
      swingPulseT += dt;
      if (swingPulseT >= 0.22) swingPulseT = -1;
    }
  }

  function applyFp(sc) {
    if (!resolveFpParts(sc)) return;
    /* inertia + strafe tilt */
    var swX = -lagYaw * 0.075 - strafeSm * 0.014;
    var swY = -lagPitch * 0.045;
    var swRoll = -strafeSm * 0.055 - lagYaw * 0.22;
    var swRy = -lagYaw * 0.30;
    var swRx = -lagPitch * 0.24;

    /* crouch settle */
    var cDy = -0.028 * crouchK;
    var cIn = 0.016 * crouchK;
    var cRoll = 0.055 * crouchK;
    var cRx = 0.040 * crouchK;
    if (crouchK > 0.05) U.crouchFrames++;

    /* punchy swing follow-through & off-hand counter-balance */
    var sp = 0, wrSnap = 0;
    if (swingPulseT >= 0) {
      var u = swingPulseT / 0.22;
      sp = Math.sin(u * Math.PI) * Math.exp(-u * 2.2);
      wrSnap = (u < 0.35 ? (u / 0.35) : Math.cos((u - 0.35) / 0.65 * Math.PI * 1.35) * Math.exp(-(u - 0.35) * 3.0));
    }

    if (armR) {
      pushFull(
        armR,
        swX - cIn - 0.008 * sp,
        swY + cDy - 0.014 * sp,
        -0.024 * sp,
        swRx + cRx + 0.11 * sp,
        swRy - 0.06 * sp,
        swRoll + cRoll - 0.07 * sp
      );
    }
    if (armL) {
      pushFull(
        armL,
        swX + cIn + 0.010 * sp,
        swY + cDy + 0.008 * sp,
        0.018 * sp,
        swRx + cRx - 0.075 * sp,
        swRy + 0.05 * sp,
        swRoll - cRoll + 0.08 * sp
      );
    }
    if (handR) {
      pushRot(
        handR,
        0.16 * wrSnap - lagPitch * 0.12,
        -lagYaw * 0.18 - 0.07 * wrSnap,
        -0.09 * wrSnap - strafeSm * 0.03
      );
    }
    if (handL) {
      pushRot(
        handL,
        -0.08 * sp - lagPitch * 0.10,
        -lagYaw * 0.14 + 0.05 * sp,
        0.07 * sp - strafeSm * 0.03
      );
    }
    U.fpFrames++;
  }

  /* ===================== 2) 4K Clansmen Living Highland Presence ===================== */
  var HOSTILE_MAP = {
    skeleton: 1, blackskel: 1, bskel: 1, black_skeleton: 1,
    spider: 1, nspider: 1, zombie: 1, mossy: 1, guardian: 1,
    imp: 1, treeman: 1, voidclad_drone: 1, wraith: 1, phantom: 1
  };
  var FRIENDLY_MAP = {
    cow: 1, hcow: 1, highland_cow: 1, sheep: 1, deer: 1, stag: 1,
    cat: 1, bcat: 1, blackcat: 1, black_cat: 1,
    wolf: 1, dog: 1, fox: 1, hare: 1, otter: 1, badger: 1, goat: 1, horse: 1, pony: 1
  };

  function isHostileMob(m) {
    return !!(m && (m.hostile || HOSTILE_MAP[m.kind]));
  }
  function isFriendlyWild(m) {
    if (!m || m.kind === 'clansman' || isHostileMob(m)) return false;
    return !!(FRIENDLY_MAP[m.kind] || m.friendly || m.__wildlife335);
  }

  var ufoCached = null;
  function getActiveUfo(sc) {
    if (ufoCached && ufoCached.parent) return ufoCached;
    ufoCached = null;
    if (sc && sc.children) {
      var ch = sc.children;
      for (var i = 0; i < ch.length; i++) {
        if (ch[i] && ch[i].name === 'glx_night_ufo') { ufoCached = ch[i]; break; }
      }
    }
    return ufoCached;
  }

  function isClanTalking(m, tms) {
    if (!m) return false;
    if (m.__talking) return true;
    var ap = m.__ap349s;
    if (ap && ap.talkEnd > tms) return true;
    return false;
  }

  function ensureMobCache(m, idx) {
    var st = m.__lf351;
    if (st && st.g === m.g) return st;
    var g = m.g;
    var head = m.head || findChild(g, 'head', 0);
    var armL0 = (m.arms && m.arms[0]) ? m.arms[0] : findChild(g, 'armL', 0);
    var armR0 = (m.arms && m.arms[1]) ? m.arms[1] : findChild(g, 'armR', 0);
    var targe = findChild(g, 'targe', 0);
    var kilt = findChildAny(g, 'glx_clan350_kilt_plaid', 'glx_clan350_hd_plaid', 'kilt', 'plaid', 0);
    var tassel = findChildAny(g, 'tassel', 'sash', 'sporran', 'glx_clan350_hardware', 0);
    var ear0 = (m.ears && m.ears[0]) ? m.ears[0] : findChild(g, 'ear0', 0);
    var ear1 = (m.ears && m.ears[1]) ? m.ears[1] : findChild(g, 'ear1', 0);
    var tail = m.tail || findChild(g, 'tail', 0);
    var torso = m.torso || findChild(g, 'torso', 0);
    st = {
      g: g,
      head: head,
      armL: armL0,
      armR: armR0,
      targe: targe,
      kilt: kilt,
      tassel: tassel,
      ear0: ear0,
      ear1: ear1,
      tail: tail,
      torso: torso,
      ph: ((idx + 1) * 1.6180339) % 6.2831853,
      alertK: 0,
      lookYaw: 0,
      lookPitch: 0,
      flickCd: 1.2 + (((idx * 73) % 100) * 0.025),
      flickT: -1,
      lastHp: (typeof m.hp === 'number') ? m.hp : -1,
      lastFlash: (typeof m.flash === 'number') ? m.flash : 0,
      flinchT: -1
    };
    m.__lf351 = st;
    return st;
  }

  function hasDangerWithin24(m, list, ufo) {
    var mp = m.g.position;
    if (ufo && ufo.parent) {
      var nu = W.__nightUfo;
      if (!nu || typeof nu.isActive !== 'function' || nu.isActive()) {
        var ux = ufo.position.x - mp.x, uz = ufo.position.z - mp.z;
        if (ux * ux + uz * uz <= 576) return true;
      }
    }
    if (list) {
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if (!o || o === m || !o.g || !isHostileMob(o)) continue;
        if (typeof o.hp === 'number' && o.hp <= 0) continue;
        var op = o.g.position;
        var dx = op.x - mp.x, dy = op.y - mp.y, dz = op.z - mp.z;
        if (dx * dx + dy * dy + dz * dz <= 576) return true;
      }
    }
    return false;
  }

  function applyClansman(m, st, dt, tsec, tms, list, ufo) {
    if (m.sleeping) return;
    /* Highland breeze ripple on kilt / plaid / tassel */
    var breezeA = Math.sin(tsec * 2.3 + st.ph) * 0.018 + Math.sin(tsec * 4.7 + st.ph * 1.7) * 0.009;
    var breezeB = Math.cos(tsec * 1.9 + st.ph * 0.8) * 0.014;
    if (st.kilt) {
      pushRot(st.kilt, clamp(breezeB, -0.022, 0.022), 0, clamp(breezeA, -0.030, 0.030));
      U.clanBreezeFrames++;
    }
    if (st.tassel && st.tassel !== st.kilt) {
      pushRot(st.tassel, clamp(breezeB * 1.2, -0.025, 0.025), 0, clamp(breezeA * 1.25, -0.035, 0.035));
    }

    /* Dynamic guard/alert stance; yield cleanly when talking */
    var talking = isClanTalking(m, tms);
    if (talking) {
      st.alertK += (0 - st.alertK) * clamp(dt * 10, 0, 1);
      U.clanTalkYields++;
      return;
    }

    var danger = hasDangerWithin24(m, list, ufo);
    st.alertK += ((danger ? 1 : 0) - st.alertK) * clamp(dt * 6, 0, 1);
    if (st.alertK > 0.02) {
      var ak = st.alertK;
      if (st.armL && !(m.swing > 0)) {
        pushRot(st.armL, -0.24 * ak, 0.08 * ak, 0.10 * ak);
      }
      if (st.targe) {
        pushRot(st.targe, 0.04 * ak, 0.12 * ak, 0);
      }
      if (st.head) {
        var scan = Math.sin(tsec * 2.1 + st.ph) * 0.18 * ak;
        pushRot(st.head, -0.04 * ak, scan, 0);
      }
      U.clanAlertFrames++;
    }
  }

  /* ===================== 3) 4K Wildlife & Hostile Mob Living Reactions ===================== */
  function applyFriendlyWild(m, st, dt, tsec, p, dSq) {
    /* Proximity head-tracking within 10 blocks (dSq <= 100) */
    var tgtYaw = 0, tgtPitch = 0;
    if (dSq <= 100 && st.head && p) {
      var mp = m.g.position;
      var dx = p.x - mp.x;
      var dz = p.z - mp.z;
      var hDist = Math.sqrt(dx * dx + dz * dz) || 0.001;
      var worldYaw = Math.atan2(dx, dz);
      var relYaw = wrapPi(worldYaw - (+m.g.rotation.y || 0));
      if (Math.abs(relYaw) < 1.35) {
        tgtYaw = clamp(relYaw * 0.65, -0.55, 0.55);
        var dy = (p.y + 1.4) - (mp.y + 0.9);
        tgtPitch = clamp(-Math.atan2(dy, hDist) * 0.45, -0.25, 0.28);
      }
    }
    var aLook = clamp(dt * 7, 0, 1);
    st.lookYaw += (tgtYaw - st.lookYaw) * aLook;
    st.lookPitch += (tgtPitch - st.lookPitch) * aLook;
    if (st.head && (Math.abs(st.lookYaw) > 0.004 || Math.abs(st.lookPitch) > 0.004)) {
      pushRot(st.head, st.lookPitch, st.lookYaw, 0);
      U.wildLookFrames++;
    }

    /* Natural ear/tail micro-flicks */
    if (st.flickT >= 0) {
      st.flickT += dt;
      if (st.flickT >= 0.18) {
        st.flickT = -1;
        st.flickCd = 2.0 + ((st.ph * 1.7 + tsec * 0.3) % 2.4);
      }
    } else {
      st.flickCd -= dt;
      if (st.flickCd <= 0) st.flickT = 0;
    }

    var flick = 0;
    if (st.flickT >= 0) {
      flick = Math.sin((st.flickT / 0.18) * Math.PI) * 0.22;
    }
    var wag = Math.sin(tsec * 3.8 + st.ph) * 0.08 + flick * 0.45;
    var anyFlick = false;
    if (st.ear0 && flick > 0.002) { pushRot(st.ear0, 0, 0, flick); anyFlick = true; }
    if (st.ear1 && flick > 0.002) { pushRot(st.ear1, 0, 0, -flick * 0.8); anyFlick = true; }
    if (st.tail) { pushRot(st.tail, 0, wag, wag * 0.35); anyFlick = true; }
    if (anyFlick) U.wildFlickFrames++;
  }

  function applyHostileMob(m, st, dt) {
    /* Detect HP drop or hit flash jump */
    var hpNow = (typeof m.hp === 'number') ? m.hp : -1;
    var flNow = (typeof m.flash === 'number') ? m.flash : 0;
    if (st.lastHp >= 0 && hpNow >= 0 && hpNow < st.lastHp) {
      st.flinchT = 0.20;
      U.hostileFlinches++;
    } else if (flNow > st.lastFlash + 0.05 && st.flinchT < 0) {
      st.flinchT = 0.20;
      U.hostileFlinches++;
    }
    st.lastHp = hpNow;
    st.lastFlash = flNow;

    if (st.flinchT >= 0) {
      var elapsed = 0.20 - st.flinchT;
      var u = clamp(elapsed / 0.20, 0, 1);
      var k = Math.sin(u * Math.PI) * Math.exp(-elapsed * 7.5);
      st.flinchT -= dt;
      if (st.flinchT < 0) st.flinchT = -1;

      var target = st.torso || m.g;
      pushFull(target, 0, 0.045 * k, 0, -0.22 * k, 0, 0.06 * k);
      if (st.head && st.head !== target) {
        pushRot(st.head, -0.16 * k, 0, 0);
      }
    }
  }

  function applyWorld(sc, dt, tms) {
    var p = getP();
    if (!p) return;
    var tsec = tms * 0.001;
    var list = getMobs();
    var ufo = getActiveUfo(sc);

    if (list && list.length) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (!m || !m.g || !m.g.position) continue;
        if (typeof m.hp === 'number' && m.hp <= 0) continue;

        var mp = m.g.position;
        var dx = mp.x - p.x, dy = mp.y - p.y, dz = mp.z - p.z;
        var dSq = dx * dx + dy * dy + dz * dz;
        if (dSq > 1296) { U.farSkipped++; continue; }

        if (isSonicFrozen(m)) { U.frozenSkipped++; continue; }

        var st = ensureMobCache(m, i);
        if (m.kind === 'clansman') {
          applyClansman(m, st, dt, tsec, tms, list, ufo);
        } else if (isHostileMob(m)) {
          applyHostileMob(m, st, dt);
        } else if (isFriendlyWild(m)) {
          applyFriendlyWild(m, st, dt, tsec, p, dSq);
        }
      }
    }

    /* Optional Scottish wildlife registry (window.__scottishWildlife335.active) */
    var sw = W.__scottishWildlife335;
    if (sw && sw.active && sw.active.length) {
      var act = sw.active;
      for (var j = 0; j < act.length; j++) {
        var w = act[j];
        if (!w || !w.g || !w.g.position) continue;
        var wp = w.g.position;
        var wdx = wp.x - p.x, wdy = wp.y - p.y, wdz = wp.z - p.z;
        var wdSq = wdx * wdx + wdy * wdy + wdz * wdz;
        if (wdSq > 1296) { U.farSkipped++; continue; }
        if (isSonicFrozen(w)) { U.frozenSkipped++; continue; }
        var wst = ensureMobCache(w, 200 + j);
        applyFriendlyWild(w, wst, dt, tsec, p, wdSq);
      }
    }
    U.worldFrames++;
  }

  /* ===================== Piggyback on renderer.render (Zero Extra rAF) ===================== */
  var lastFrameMs = 0;
  var curFrameDt = 0.0166;
  var curFrameSkip = false;
  var curFrameStamp = -1;

  function beginFrameClock(tms) {
    /* If VM pass runs immediately after world pass (< 2ms), reuse same frame dt/skip */
    if (curFrameStamp >= 0 && (tms - curFrameStamp) < 2.0) return;
    curFrameStamp = tms;
    var dtMs = lastFrameMs ? (tms - lastFrameMs) : 16.6;
    lastFrameMs = tms;
    if (dtMs > 20.0) {
      curFrameSkip = true;
      curFrameDt = 0.0166;
      U.dtSkipped++;
    } else {
      curFrameSkip = false;
      curFrameDt = dtMs > 0.5 ? (dtMs * 0.001) : 0.0166;
    }
  }

  function installRenderHook() {
    if (U.hooked) return true;
    var rd = getRenderer();
    if (!rd || typeof rd.render !== 'function') return false;
    if (rd.render.__glxLivingFeel351) { U.hooked = 1; return true; }

    var origRender = rd.render;
    var wrapped = function glxLivingFeel351Render(sc, cam) {
      if (isOff() || halted()) {
        U.on = isOff() ? 0 : 1;
        return origRender.call(this, sc, cam);
      }
      U.on = 1;
      var tms = nowMs();
      beginFrameClock(tms);
      if (curFrameSkip) {
        return origRender.call(this, sc, cam);
      }

      var base = rsN;
      try {
        U.frames++;
        var vm = W.__fpVm333;
        var mainSc = getScene();
        var isVmPass = !!(vm && vm.vs && sc === vm.vs);
        var isMainPass = !isVmPass && (!mainSc || sc === mainSc);

        if (isVmPass || (!vm || !vm.vs)) {
          stepFp(curFrameDt, tms);
          applyFp(sc);
        }
        if (isMainPass) {
          applyWorld(sc, curFrameDt, tms);
        }
      } catch (e) {
        ERR('preRender', e);
        restoreTo(base);
      }

      try {
        return origRender.call(this, sc, cam);
      } finally {
        try { restoreTo(base); } catch (e2) { ERR('restore', e2); }
      }
    };
    wrapped.__glxLivingFeel351 = 1;
    rd.render = wrapped;
    U.hooked = 1;
    return true;
  }

  /* Attach immediately if renderer exists; otherwise poll briefly until ready, then clear */
  var attachIv = null;
  if (!installRenderHook() && typeof W.setInterval === 'function') {
    var tries = 0;
    attachIv = W.setInterval(function () {
      try {
        if (isOff() || installRenderHook() || ++tries > 60) {
          W.clearInterval(attachIv);
          attachIv = null;
        }
      } catch (e) {
        ERR('attach', e);
        W.clearInterval(attachIv);
        attachIv = null;
      }
    }, 250);
  }

  U.install = installRenderHook;
  U.resetClock = function () { lastFrameMs = 0; curFrameStamp = -1; fpLastStepMs = -1; };
})(typeof window !== 'undefined' ? window : this);
