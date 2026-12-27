
/* GLX-ARMS-HD-ANI-348 (Animations): 1P Arm Feel (Map & Jetpack) + HD Wildlife Animation Sync.
   1) Map (IT.MAP / 410): soft breathing, gentle walking steadiness (dampens harsh bob a little) and a
      soft page-check tilt on vm333_armR / vm333_armL.
   2) Jetpack (IT.JETPACK / 291): tiny mechanical idle micro-hum and banking tilt while moving or airborne
      on vm333_armR only (vm333_gripR is never written).
   3) Hotbar slot-swap ready pop: snappy 180ms cubic-out dip-and-settle on vm333_armR rotation.x.
   4) HD wildlife & black cat sync: upright S-curve tail swish + ear-twitch for the black cat, subtle
      head-bob + ear-perk for Skulpter's upgraded HD wildlife, within 22 blocks on phone (28 desktop),
      respecting window.__aniLod339 skip / behind-camera flags; sonic-frozen mobs stay smoothly alive.
   Every offset is applied in onBeforeRender and restored to the exact base values in onAfterRender,
   so Frankie's working arm / hand / grip positioning is 100% untouched.
   Off-switch: ?noArmsHdAni348=1 or window.__noArmsHdAni348 = true. Telemetry: window.__armsHdAni348.
   Locked 60fps: zero new THREE objects, zero per-frame allocations, zero eval, zero per-frame scene.traverse. */
(function glxArmsHdAni348(W) {
  'use strict';
  if (W.__armsHdAni348Init) return;
  W.__armsHdAni348Init = 1;

  var qs = ''; try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false; try { offQ = /[?&]noArmsHdAni348=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noArmsHdAni348 = true;

  var U = W.__armsHdAni348 = {
    ver: '1.2.348', on: 1, ticks: 0, exits: 0, fpHooked: 0,
    heldId: 0, mapOn: 0, jetOn: 0, mapFrames: 0, jetFrames: 0, swapPops: 0, swapPhase: 0,
    mobsWrapped: 0, catFrames: 0, wildFrames: 0, lodSkipped: 0, farSkipped: 0, frozenLive: 0,
    restored: 0, maxDrift: 0, phone: 0, cutSq: 784, cockpitArms: 'untouched (parented to stick pivot)', err: null
  };
  function isOff() { return offQ || !!W.__noArmsHdAni348; }
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function halted() { return (typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started); }
  function nowSec() { return ((W.performance && W.performance.now) ? W.performance.now() : Date.now()) * 0.001; }

  var phone = false;
  try {
    var lod = W.__aniLod339;
    if (lod && typeof lod.phone !== 'undefined') phone = !!lod.phone;
    else phone = /Android|iPhone|iPad|Mobile/i.test(String((W.navigator && W.navigator.userAgent) || ''));
  } catch (_) {}
  U.phone = phone ? 1 : 0;
  U.cutSq = phone ? 484 : 784;

  /* ======================= Held item id (slot cached) ======================= */
  var heldId = 0, idMap = 410, idJet = 291;
  function readHeld() {
    var id = -1;
    try { if (typeof selId !== 'undefined') id = +selId || 0; } catch (_) {}
    if (id < 0) { try { var v = W.__fpVm333; if (v) id = +v.lastId || 0; } catch (_) {} }
    if (id < 0) id = 0;
    try { if (typeof IT !== 'undefined' && IT) { if (IT.MAP) idMap = IT.MAP; if (IT.JETPACK) idJet = IT.JETPACK; } } catch (_) {}
    heldId = id;
    U.heldId = id;
    return id;
  }

  /* ======================= 1P arms ======================= */
  var armR = null, armL = null, gripR = null;
  var SV = [];
  for (var si = 0; si < 4; si++) SV.push({ o: null, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 });
  var svN = 0;

  function saveApply(o, dx, dy, dz, rx, ry, rz) {
    if (!o || !o.position || !o.rotation || svN >= 4) return;
    var s = SV[svN++];
    s.o = o;
    s.px = o.position.x; s.py = o.position.y; s.pz = o.position.z;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    o.position.x = s.px + dx; o.position.y = s.py + dy; o.position.z = s.pz + dz;
    o.rotation.x = s.rx + rx; o.rotation.y = s.ry + ry; o.rotation.z = s.rz + rz;
  }
  function restoreArms() {
    for (var i = svN - 1; i >= 0; i--) {
      var s = SV[i], o = s.o;
      o.position.x = s.px; o.position.y = s.py; o.position.z = s.pz;
      o.rotation.x = s.rx; o.rotation.y = s.ry; o.rotation.z = s.rz;
      s.o = null;
    }
    if (svN) U.restored++;
    svN = 0;
  }

  /* Slot-swap ready pop state */
  var lastHeld = -1, swapStart = -1, SWAP_LEN = 0.18, wasHalted = false;
  function swapCurve(now) {
    if (swapStart < 0) { U.swapPhase = 0; return 0; }
    var u = (now - swapStart) / SWAP_LEN;
    if (u >= 1 || u < 0) { swapStart = -1; U.swapPhase = 0; return 0; }
    U.swapPhase = u;
    var k = 1 - u, e = 1 - k * k * k;          /* cubic-out */
    return Math.sin(Math.PI * e) * (1 - 0.35 * u); /* 0 at start and end, crisp dip */
  }

  var bobSm = 0;
  function armsBefore() {
    if (svN) restoreArms();            /* safety: never let a missed after-render accumulate */
    if (isOff() || halted()) { wasHalted = true; swapStart = -1; Lrx = 0; Lrz = 0; Ldy = 0; return; }
    var id = readHeld();
    var now = nowSec();
    if (lastHeld < 0) lastHeld = id;
    else if (id !== lastHeld) {
      lastHeld = id;
      if (!wasHalted) { swapStart = now; U.swapPops++; }
    }
    wasHalted = false;

    var wp = 0, bob = 0;
    try { if (typeof walkPhase !== 'undefined') wp = +walkPhase || 0; } catch (_) {}
    try { if (typeof bobAmt !== 'undefined') bob = +bobAmt || 0; } catch (_) {}
    bobSm += (bob - bobSm) * 0.1;

    var rxR = 0, ryR = 0, rzR = 0, dyR = 0, rxL = 0, rzL = 0, dyL = 0;
    var pop = swapCurve(now);
    if (pop !== 0) rxR += -0.055 * pop;   /* tiny ready-settle dip, grip stays seated */

    if (id === idMap) {
      U.mapOn = 1; U.jetOn = 0; U.mapFrames++;
      var br = Math.sin(now * 1.45);
      rxR += br * 0.010; rxL += br * 0.008;
      /* gentle walking steadiness: counter a share of the harsh vertical bob */
      var damp = clamp(bobSm, 0, 1) * Math.sin(wp * 2.0) * 0.0045;
      dyR -= damp; dyL -= damp;
      var pg = Math.sin(now * 0.55);
      rzR += pg * 0.012; rzL -= pg * 0.009;     /* soft page-check tilt */
      ryR += Math.sin(now * 0.37) * 0.006;
    } else if (id === idJet) {
      U.mapOn = 0; U.jetOn = 1; U.jetFrames++;
      rxR += Math.sin(now * 38.0) * 0.0022;      /* mechanical idle micro-hum */
      dyR += Math.sin(now * 41.0) * 0.0009;
      var air = 0, moving = 0;
      try {
        if (typeof P !== 'undefined' && P) {
          if (P.onGround === false || P.onG === false || (+P.vy || 0) > 0.2) air = 1;
          var vx = +P.vx || 0, vz = +P.vz || 0;
          if (vx * vx + vz * vz > 0.25 || bob > 0.15) moving = 1;
        }
      } catch (_) {}
      if (air || moving) {
        var bank = Math.sin(wp * 1.0) * (air ? 0.030 : 0.018);
        rzR += bank;
        rxR += air ? -0.020 : -0.008;
      }
    } else { U.mapOn = 0; U.jetOn = 0; }

    /* Hard bounds: offsets stay tiny so nothing floats out of the fist or clips the camera */
    rxR = clamp(rxR, -0.07, 0.07); ryR = clamp(ryR, -0.03, 0.03); rzR = clamp(rzR, -0.045, 0.045);
    dyR = clamp(dyR, -0.008, 0.008);
    rxL = clamp(rxL, -0.04, 0.04); rzL = clamp(rzL, -0.03, 0.03); dyL = clamp(dyL, -0.008, 0.008);

    if (rxR || ryR || rzR || dyR) saveApply(armR, 0, dyR, 0, rxR, ryR, rzR);
    Ldx = 0; Ldy = dyL; Lrx = rxL; Lrz = rzL;
  }
  var Ldx = 0, Ldy = 0, Lrx = 0, Lrz = 0, lOn = 0;
  var LS = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 };
  function armLBefore() {
    if (lOn) armLAfter();
    if (!armL || isOff() || halted()) return;
    if (!(Lrx || Lrz || Ldy)) return;
    LS.px = armL.position.x; LS.py = armL.position.y; LS.pz = armL.position.z;
    LS.rx = armL.rotation.x; LS.ry = armL.rotation.y; LS.rz = armL.rotation.z;
    armL.position.y = LS.py + Ldy;
    armL.rotation.x = LS.rx + Lrx; armL.rotation.z = LS.rz + Lrz;
    lOn = 1;
  }
  function armLAfter() {
    if (!lOn || !armL) { lOn = 0; return; }
    armL.position.x = LS.px; armL.position.y = LS.py; armL.position.z = LS.pz;
    armL.rotation.x = LS.rx; armL.rotation.y = LS.ry; armL.rotation.z = LS.rz;
    lOn = 0;
  }
  function wrapArmL(a) {
    if (!a || a.__armsHdAni348WrappedL) return;
    var prevB = a.onBeforeRender, prevA = a.onAfterRender;
    a.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { armLBefore(); } catch (e) { ERR('armLBefore', e); armLAfter(); }
    };
    a.onAfterRender = function () {
      try { armLAfter(); } catch (e) { ERR('armLAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    a.__armsHdAni348WrappedL = true;
  }
  function armsAfter() { restoreArms(); }

  function wrapArmR(a) {
    if (!a || a.__armsHdAni348Wrapped) return;
    var prevB = a.onBeforeRender, prevA = a.onAfterRender;
    a.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { armsBefore(); } catch (e) { ERR('armsBefore', e); restoreArms(); }
    };
    a.onAfterRender = function () {
      try { armsAfter(); } catch (e) { ERR('armsAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    a.__armsHdAni348Wrapped = true;
  }
  function tryHookFp() {
    try {
      var vm = W.__fpVm333;
      if (!vm) return;
      var sc = vm.vmScene || vm.scene;
      if (!sc || typeof sc.getObjectByName !== 'function') return;
      var aR = sc.getObjectByName('vm333_armR');
      var aL = sc.getObjectByName('vm333_armL');
      var gR = sc.getObjectByName('vm333_gripR');
      if (aL && aL !== armL) { armL = aL; wrapArmL(aL); }
      if (gR) gripR = gR;
      if (aR && aR !== armR) { armR = aR; wrapArmR(aR); }
      if (armR && armR.__armsHdAni348Wrapped) U.fpHooked = 1;
    } catch (e) { ERR('hookFp', e); }
  }

  /* ======================= HD wildlife & black cat ======================= */
  var MS = [];
  for (var mj = 0; mj < 6; mj++) MS.push({ o: null, rx: 0, ry: 0, rz: 0 });
  var msN = 0;
  function addRot(o, ax, v) {
    if (!o || !o.rotation || msN >= 6 || v === 0) return;
    var s = MS[msN++];
    s.o = o; s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    if (ax === 0) o.rotation.x = s.rx + v; else if (ax === 1) o.rotation.y = s.ry + v; else o.rotation.z = s.rz + v;
  }
  function restoreMobFrom(g) {
    if (!g || !g.__a348n) return;
    var base = g.__a348base | 0;
    g.__a348n = 0;
    for (var i = msN - 1; i >= base; i--) {
      var s = MS[i], o = s.o;
      o.rotation.x = s.rx; o.rotation.y = s.ry; o.rotation.z = s.rz;
      s.o = null;
    }
    msN = base;
  }
  function isCat(m) {
    return m.kind === 'blackcat' || m.look === 'cat' || m.kind === 'cat' || m.kind === 'scottish_wildcat';
  }
  function frozen(m, g) {
    if (m.__sonicFrozen || m.sonicFrozen || m.frozen) return true;
    var ud = g && g.userData;
    return !!(ud && (ud.__sonicFrozen || ud.sonicFrozen || ud.frozen));
  }
  function partsOf(m, g) {
    var p = m.parts || (g.userData && g.userData.parts) || null;
    if ((!p || !p.head) && g.userData && g.userData.__hdMatchFallbackRig) p = g.userData.__hdMatchFallbackRig;
    return p;
  }
  function mobBefore(m, g) {
    if (g.__a348n) restoreMobFrom(g);
    if (isOff() || halted()) return;
    if (m.__aniLodSkip === 1 || m.__aniLodBehind === 1) { U.lodSkipped++; return; }
    var px = 0, pz = 0, py = 0;
    try { if (typeof P !== 'undefined' && P) { px = P.x; py = P.y; pz = P.z; } } catch (_) {}
    var dx = g.position.x - px, dz = g.position.z - pz, dy = g.position.y - py;
    var dSq = dx * dx + dz * dz + dy * dy;
    var cut = U.cutSq;
    var L = W.__aniLod339;
    if (L && typeof L.phone !== 'undefined' && !!L.phone !== phone) { phone = !!L.phone; U.phone = phone ? 1 : 0; cut = phone ? 484 : 784; U.cutSq = cut; }
    if (dSq > cut) { U.farSkipped++; return; }
    var p = partsOf(m, g);
    if (!p) return;
    g.__a348base = msN;
    var t = nowSec();
    var ph = (m.id ? (m.id % 97) * 0.37 : 0) + (g.position.x * 0.13 + g.position.z * 0.07);
    if (frozen(m, g)) U.frozenLive++;
    var n0 = msN;
    if (isCat(m)) {
      U.catFrames++;
      var tl = p.tail;
      if (tl) {
        /* graceful upright S-curve: slow base sway with a lighter tip-lag wave */
        addRot(tl, 2, Math.sin(t * 1.7 + ph) * 0.16 + Math.sin(t * 3.4 + ph + 0.9) * 0.05);
        addRot(tl, 0, Math.sin(t * 1.1 + ph) * 0.05);
      }
      var hd = p.head || m.head;
      if (hd) {
        var tw = Math.sin(t * 0.9 + ph);
        var perk = tw > 0.93 ? (tw - 0.93) / 0.07 : 0;   /* occasional quick ear twitch */
        addRot(hd, 2, perk * 0.06 * (Math.sin(t * 30) > 0 ? 1 : -1));
        addRot(hd, 1, Math.sin(t * 0.6 + ph) * 0.04);
      }
    } else {
      U.wildFrames++;
      var h2 = p.head || m.head;
      if (h2 && !m.bird && !m.cave) {
        addRot(h2, 0, Math.sin(t * 1.3 + ph) * 0.025);   /* subtle head-bob */
        var pk = Math.sin(t * 0.5 + ph * 1.7);
        if (pk > 0.9) addRot(h2, 2, ((pk - 0.9) / 0.1) * 0.035);  /* alert ear-perk */
      }
    }
    g.__a348n = msN - n0;
  }
  function wrapMob(m) {
    var g = m.g || m.group || m.mesh || m.root;
    if (!g || typeof g !== 'object') return;
    if (g.__armsHdAni348Mob === m) return;
    g.__armsHdAni348Mob = m;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { mobBefore(m, g); } catch (e) { ERR('mobBefore', e); restoreMobFrom(g); }
    };
    g.onAfterRender = function () {
      try { restoreMobFrom(g); } catch (e) { ERR('mobAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    U.mobsWrapped++;
  }
  function scanMobs() {
    try { if (typeof mobs !== 'undefined' && mobs) for (var i = 0; i < mobs.length; i++) if (mobs[i]) wrapMob(mobs[i]); } catch (_) {}
    try {
      var sw = W.__scottishWildlife335;
      if (sw && sw.active) for (var j = 0; j < sw.active.length; j++) if (sw.active[j]) wrapMob(sw.active[j]);
    } catch (_) {}
  }

  /* ======================= driver (scan only, animation runs in render hooks) ======================= */
  var lastScan = 0;
  function tick(ts) {
    try {
      U.on = isOff() ? 0 : 1;
      if (!isOff()) {
        U.ticks++;
        if (!halted()) {
          if (!U.fpHooked || (U.ticks & 31) === 0) tryHookFp();
          if (ts - lastScan > 500) { lastScan = ts; scanMobs(); }
        } else U.exits++;
      }
    } catch (e) { ERR('tick', e); }
    if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(tick);
  }
  if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(tick);
  else if (typeof W.setInterval === 'function') W.setInterval(function () { tick(nowSec() * 1000); }, 250);

  U.debug = function () {
    return { armR: armR, armL: armL, gripR: gripR, heldId: heldId, pending: svN, mobPending: msN };
  };
})(typeof window !== 'undefined' ? window : this);
