
/* GLX-ANI-WEATHER-MOUNTS-376 (Animations): Biome storm feel, ride motion and castle / shrine prop motion.
   1. Storm and cold reactivity (1P and 3P): in Highland rain, Hawthorn red-mist storms and Snowdonia snow
      gusts the 1P torch / lantern arm sways with the wind while the wrist tilts back against it to shield
      the flame, and the 3P upper body braces and leans into the gusts. Near the Ice Wall ring or out in the
      Outer Realms a slow cold-air chest rise with a small shiver settle plays on the 1P arms and the 3P
      torso and shoulders while standing idle.
   2. Ride motion (1P and 3P): while aboard a loch vessel or longship, or on a mount, the rider leans into
      turns and braces over wave crests (counter-balance on the 1P arms and the 3P torso / legs). The hull
      itself is left to the 373 living-world pass; only when that pass is absent or switched off does this
      add a tiny complementary crest pitch to the ridden hull. Stepping ashore or dismounting gives a
      damped settle dip on the 1P arms and the 3P legs and torso.
   3. Castle and shrine props: slow heavy pendulum sway on hung iron chains, banners and braziers, and a
      gentle hover with slow tilt on shrine and cave altar stones. Only separately named or tagged objects
      are moved (merged castle / landmark meshes are skipped), culled beyond 40 blocks, sleeping under
      __aniTurbo361, found by a bounded cached child scan (never a full scene walk).
   Every offset is added just before the draw and removed right after (exact 0.0000 restore, fixed typed
   stores). vm333_gripR / vm333_gripL are never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 lights, 0 particles.
   Off: ?noAniWeatherMounts376 (any case, bare or =1), window.__noAniWeatherMounts376, localStorage.glen_noaniweathermounts376='1'.
   Handle: window.__aniWeatherMounts376. */
(function glxAniWeatherMounts376(W) {
  'use strict';
  if (W.__aniWeatherMounts376Init) return;
  W.__aniWeatherMounts376Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniWeatherMounts376(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noaniweathermounts376') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniWeatherMounts376 || lsOff(); }

  var U = W.__aniWeatherMounts376 = {
    ver: '1.2.376',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    frames: 0,
    frames1p: 0,
    frames3p: 0,
    stormK: 0,
    stormKind: 'none',
    biome: '',
    region: '',
    zoneBoost: 1,
    gust: 0,
    torchHeld: 0,
    torchSway: 0,
    wristCounter: 0,
    brace3p: 0,
    coldK: 0,
    coldIdle: 0,
    chestRise: 0,
    shiver: 0,
    riding: 0,
    rideKind: 'none',
    rideTurn: 0,
    rideBank: 0,
    crest: 0,
    hullAdded: 0,
    hullSkippedFor373: 0,
    dismounts: 0,
    settle: 0,
    propsFound: 0,
    hangFound: 0,
    altarFound: 0,
    propSwayed: 0,
    propCulled: 0,
    propSkippedMerged: 0,
    turboSleep: 0,
    refreshes: 0,
    errors: 0
  };

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  var PI = Math.PI;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function tiny(v) { return v < 1e-6 && v > -1e-6; }
  function angDiff(a) { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; }
  function lower(s) { return typeof s === 'string' ? s.toLowerCase() : ''; }

  /* ---------- fixed save/restore journals (no per-frame allocations) ---------- */
  function mkJournal(cap) {
    return {
      cap: cap, n: 0,
      o: new Array(cap),
      px: new F64(cap), py: new F64(cap), pz: new F64(cap),
      rx: new F64(cap), ry: new F64(cap), rz: new F64(cap)
    };
  }
  function save(J, o) {
    if (!o || J.n >= J.cap) return false;
    for (var k = 0; k < J.n; k++) if (J.o[k] === o) return true;
    var i = J.n, p = o.position, r = o.rotation;
    J.o[i] = o;
    if (p) { J.px[i] = p.x; J.py[i] = p.y; J.pz[i] = p.z; }
    if (r) { J.rx[i] = r.x; J.ry[i] = r.y; J.rz[i] = r.z; }
    J.n = i + 1;
    return true;
  }
  function addPos(J, o, x, y, z) {
    if (!o || !o.position) return;
    if (tiny(x) && tiny(y) && tiny(z)) return;
    if (!save(J, o)) return;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function addRot(J, o, x, y, z) {
    if (!o || !o.rotation) return;
    if (tiny(x) && tiny(y) && tiny(z)) return;
    if (!save(J, o)) return;
    o.rotation.x += x; o.rotation.y += y; o.rotation.z += z;
  }
  function restore(J) {
    for (var i = J.n - 1; i >= 0; i--) {
      var o = J.o[i];
      if (o) {
        var p = o.position, r = o.rotation;
        if (p) { p.x = J.px[i]; p.y = J.py[i]; p.z = J.pz[i]; }
        if (r) { r.x = J.rx[i]; r.y = J.ry[i]; r.z = J.rz[i]; }
      }
      J.o[i] = null;
    }
    J.n = 0;
  }
  var JS = mkJournal(96);
  var JV = mkJournal(8);

  function findChild(root, name, depth) {
    if (!root || depth > 6) return null;
    if (root.name === name) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findChild(ch[i], name, depth + 1);
      if (r) return r;
    }
    return null;
  }
  function getP() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return W.P || W.player || null;
  }
  function camM() {
    try { if (typeof camMode !== 'undefined') return camMode | 0; } catch (_) {}
    return (W.camMode | 0) || 0;
  }
  function halted() {
    try {
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof started !== 'undefined' && !started) return true;
      if (typeof dead !== 'undefined' && dead) return true;
    } catch (_) {}
    return false;
  }
  function turboSleep() {
    var t = W.__aniTurbo361;
    return !!(t && (t.tier >= 1 || t.caveSleep || t.menuSleep));
  }
  function sonicFrozen(o) {
    var s = W.__sonic338;
    if (!s || typeof s.isFrozen !== 'function') return false;
    try { return !!s.isFrozen(o); } catch (_) { return false; }
  }
  function inDim() {
    try { if (typeof DIM !== 'undefined' && DIM && DIM.cur) return true; } catch (_) {}
    return false;
  }

  /* ---------- clock (stepped once per drawn frame) ---------- */
  var clock = 0, lastStep = -1, secNow = 0.0167, stepped = false;
  function stepClock() {
    var now = nowMs();
    if (lastStep >= 0 && now - lastStep < 2 && now >= lastStep) { stepped = false; return false; }
    var sec = lastStep >= 0 ? (now - lastStep) / 1000 : 0.0167;
    lastStep = now;
    if (!(sec > 0)) sec = 0.0167;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    secNow = sec;
    clock += sec;
    if (clock > 6283) clock -= 6283;
    U.frames++;
    stepped = true;
    return true;
  }

  /* ================= shared sensing ================= */
  var stormK = 0, stormKind = 0, zoneBoost = 1, gustPh = 0, gustV = 0;
  var coldK = 0, idleK = 0, idleT = 0, prevPX = null, prevPZ = 0, moveSpd = 0;
  var bioName = '', regName = '', senseAge = 99;
  var KINDN = ['none', 'rain', 'storm', 'snow'];

  function stormType() {
    try { if (typeof W.__c68 === 'function') { var c = W.__c68(); if (c && c.type) return String(c.type); } } catch (_) {}
    try { var wv = W[String.fromCharCode(119, 101, 97, 116, 104, 101, 114)]; if (wv && wv.type) return String(wv.type); } catch (_) {}
    return 'clear';
  }
  function snowNow() {
    if (W.__snowing) return true;
    try { if (typeof W.__snowWx === 'function' && W.__snowWx()) return true; } catch (_) {}
    return false;
  }
  function senseZone(p) {
    senseAge++;
    if (senseAge < 20) return;
    senseAge = 0;
    bioName = ''; regName = '';
    try { if (W.__bio && typeof W.__bio.at === 'function') bioName = lower(W.__bio.at(Math.floor(p.x), Math.floor(p.z))); } catch (_) {}
    try { var DM = W.__discMap364; if (DM && typeof DM.regionAt === 'function') regName = lower(DM.regionAt(p.x, p.z)); } catch (_) {}
    var zb = 1;
    if (bioName === 'pine' || regName.indexOf('highland') >= 0 || regName.indexOf('scots_pine') >= 0) zb = 1.25;
    if (bioName === 'hawthorn' || regName.indexOf('hawthorn') >= 0) zb = Math.max(zb, 1.35);
    if (regName.indexOf('snowdonia') >= 0 || snowNow()) zb = Math.max(zb, 1.2);
    /* Black Skeleton Castle red-mist zone */
    try {
      var bk = W.__gb6 && W.__gb6.OS && W.__gb6.OS.black;
      if (bk && typeof bk.X === 'number') {
        var dx = p.x - bk.X, dz = p.z - bk.Z;
        if (dx * dx + dz * dz < 112 * 112) zb = Math.max(zb, 1.3);
      }
    } catch (_) {}
    zoneBoost = zb;
    U.biome = bioName; U.region = regName; U.zoneBoost = zb;
  }
  function coldTarget(p) {
    if (regName === 'ice_wall' || regName === 'outer_realms') return 1;
    var k = 0, disc = false;
    try {
      var DM = W.__discMap364;
      if (DM && typeof DM.radii === 'function') {
        var R = DM.radii();
        if (R && typeof R.iceIn === 'number' && R.iceIn > 100) {
          disc = true;
          /* disc size derived from the ice ring radius */
          var ww = R.iceIn / 2140 / 2.2 * 864;
          var cx = ww / 2, cz = ww / 2;
          var ddx = p.x - cx, ddz = p.z - cz;
          var rr = Math.sqrt(ddx * ddx + ddz * ddz);
          k = clamp((rr - (R.iceIn - 140)) / 120, 0, 1);
        }
      }
    } catch (_) {}
    if (disc) return k;
    try {
      var B = W.__ukb;
      if (B && typeof B.X0 === 'number') {
        var d = Math.min(p.x - B.X0, B.X1 - p.x, p.z - B.Z0, B.Z1 - p.z);
        if (typeof B.out === 'function' && B.out(p.x, p.z)) d = 0;
        k = Math.max(k, clamp((110 - d) / 80, 0, 1));
      }
    } catch (_) {}
    return k;
  }

  /* held torch / lantern */
  var hSel = -99999, hAge = 99, hLight = 0;
  function heldLight() {
    var sid = -1;
    try { if (typeof selId !== 'undefined') sid = selId; } catch (_) {}
    hAge++;
    if (sid === hSel && hAge < 20) return hLight;
    hSel = sid; hAge = 0;
    var v = 0;
    try {
      var N = (typeof NAMES !== 'undefined' && NAMES) ? NAMES : W.NAMES;
      var nm = N && N[sid] ? lower(N[sid]) : '';
      if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0) v = 1;
    } catch (_) {}
    if (!v && (sid === 67 || sid === 216)) v = 1;
    hLight = v;
    return v;
  }

  /* ================= ride sensing ================= */
  var rideWas = 0, rideKind = 0, rideObj = null;
  var prevYaw = null, turnS = 0, prevRY = null, vyS = 0, crestS = 0, bankS = 0;
  var settleX = 0, settleV = 0;
  var RKIND = ['none', 'vessel', 'longship', 'mount'];
  function ridingObj() {
    try { if (typeof riding !== 'undefined' && riding) return riding; } catch (_) {}
    return null;
  }
  function uniMountOn() {
    try { var u = W.__c125; if (u && typeof u.riding === 'function' && u.riding()) return u; } catch (_) {}
    return null;
  }
  function life373On() {
    var a = W.__aniWorldLife373;
    if (!a) return false;
    if (a.off) return false;
    if (W.__noAniWorldLife373) return false;
    return true;
  }

  function stepShared(p) {
    var sec = secNow;
    /* storm strength */
    var t = stormType();
    var snow = snowNow();
    var target = 0, kind = 0;
    if (!inDim()) {
      if (snow && t !== 'clear') { target = t === 'thunder' ? 1 : (t === 'heavy' ? 0.85 : 0.6); kind = 3; }
      else if (t === 'thunder') { target = 1; kind = 2; }
      else if (t === 'heavy') { target = 0.8; kind = 2; }
      else if (t === 'light') { target = 0.5; kind = 1; }
      else if (t !== 'clear' && t) { target = 0.5; kind = 1; }
    }
    try { if (typeof caveK !== 'undefined' && caveK > 0.6) target = 0; } catch (_) {}
    senseZone(p);
    stormK = damp(stormK, target * zoneBoost > 1 ? Math.min(1, target * zoneBoost) : target, 2.2, sec);
    if (target === 0 && stormK < 0.002) stormK = 0;
    if (kind) stormKind = kind;
    gustPh += sec * (1.3 + stormK * 1.6);
    var g = Math.sin(gustPh) * 0.62 + Math.sin(gustPh * 2.37 + 1.1) * 0.26 + Math.sin(gustPh * 0.53 + 0.4) * 0.3;
    gustV = g * stormK;
    U.stormK = stormK; U.stormKind = stormK > 0.01 ? KINDN[stormKind] : 'none'; U.gust = gustV;

    /* movement speed for idle detection */
    if (prevPX !== null && sec > 0) {
      var mx = p.x - prevPX, mz = p.z - prevPZ;
      moveSpd = Math.sqrt(mx * mx + mz * mz) / sec;
      if (!finite(moveSpd)) moveSpd = 0;
    }
    prevPX = p.x; prevPZ = p.z;
    if (moveSpd < 0.35) idleT += sec; else idleT = 0;

    var ct = inDim() ? 0 : coldTarget(p);
    coldK = damp(coldK, ct, 1.6, sec);
    if (ct === 0 && coldK < 0.002) coldK = 0;
    idleK = damp(idleK, (idleT > 0.6 && coldK > 0) ? 1 : 0, 3.0, sec);
    U.coldK = coldK; U.coldIdle = idleK * coldK;

    /* ride state */
    var ro = ridingObj();
    var uni = ro ? null : uniMountOn();
    var on = !!(ro || uni);
    var rk = 0;
    if (ro) rk = ro.c191 ? 2 : (ro.mob ? 3 : 1);
    else if (uni) rk = 3;
    var yaw = 0, ry = p.y, hull = null;
    if (ro) {
      yaw = typeof ro.yaw === 'number' ? ro.yaw : (p.yaw || 0);
      if (typeof ro.y === 'number') ry = ro.y;
      hull = ro.g || null;
    } else if (uni) {
      var ug = uni.uni && uni.uni.g;
      yaw = ug && ug.rotation ? ug.rotation.y : (p.yaw || 0);
      if (ug && ug.position) ry = ug.position.y;
    }
    var rate = 0;
    if (on && prevYaw !== null && rideWas) rate = clamp(angDiff(yaw - prevYaw) / sec, -4, 4);
    prevYaw = on ? yaw : null;
    turnS = damp(turnS, on ? rate : 0, 5, sec);
    var vy = 0;
    if (on && prevRY !== null && rideWas && sec > 0) vy = clamp((ry - prevRY) / sec, -8, 8);
    prevRY = on ? ry : null;
    vyS = damp(vyS, vy, 6, sec);
    /* crest: rising onto a wave lifts, dropping off the back dips; gentle swell keeps a slow rhythm */
    var crestT = on ? clamp(vyS * 0.35, -1, 1) * 0.7 + Math.sin(clock * 1.3 + ry * 0.2) * 0.3 * (rk === 3 ? 0.4 : 1) : 0;
    crestS = damp(crestS, crestT, 5, sec);
    var spd = ro && typeof ro.v === 'number' ? Math.abs(ro.v) : moveSpd;
    if (!finite(spd)) spd = 0;
    var bankT = on ? clamp(turnS * 0.06, -0.16, 0.16) * clamp(0.4 + spd * 0.12, 0.4, 1) : 0;
    bankS = damp(bankS, bankT, 5, sec);

    if (rideWas && !on) {
      settleV += 7.5;
      U.dismounts++;
    }
    rideWas = on ? 1 : 0;
    rideObj = ro;
    rideKind = on ? rk : rideKind;
    /* damped settle spring */
    settleV += (-90 * settleX - 11 * settleV) * sec;
    settleX += settleV * sec;
    if (!finite(settleX) || !finite(settleV)) { settleX = 0; settleV = 0; }
    if (settleX < 1e-5 && settleX > -1e-5 && settleV < 1e-4 && settleV > -1e-4) { settleX = 0; settleV = 0; }

    U.riding = on ? 1 : 0;
    U.rideKind = on ? RKIND[rk] : 'none';
    U.rideTurn = turnS;
    U.rideBank = bankS;
    U.crest = crestS;
    U.settle = settleX;
    U.torchHeld = heldLight();

    /* complementary hull crest pitch only when the 373 pass is not acting on hulls */
    U.hullAdded = 0;
    if (on && ro && hull && rk !== 3) {
      if (life373On()) { U.hullSkippedFor373 = 1; }
      else {
        U.hullSkippedFor373 = 0;
        if (!sonicFrozen(hull)) {
          var hp = crestS * 0.012;
          addRot(JS, hull, hp, 0, 0);
          U.hullAdded = hp;
        }
      }
    }
  }

  /* ================= 1P ================= */
  var vmRoot = null, armL = null, armR = null, handL = null, handR = null;
  function resolveVm(sc) {
    if (!sc) return false;
    if (sc === vmRoot && (armR || armL) && (armR || armL).parent) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    handR = findChild(sc, 'vm333_handR', 0);
    return !!(armL || armR);
  }
  function apply1P() {
    var rOn = armR && armR.visible !== false;
    var lOn = armL && armL.visible !== false;
    /* 1. torch / lantern wind sway with protective wrist counter-tilt */
    if (stormK > 0.01 && hLight && !U.riding) {
      var gs = gustV;
      if (rOn) {
        addPos(JV, armR, gs * 0.010, Math.abs(gs) * -0.004, 0);
        addRot(JV, armR, gs * 0.035, gs * 0.02, gs * 0.075);
        if (handR) addRot(JV, handR, -gs * 0.05, -gs * 0.02, -gs * 0.11);
      }
      if (lOn) addRot(JV, armL, gs * 0.012, 0, gs * 0.02);
      U.torchSway = gs * 0.075;
      U.wristCounter = -gs * 0.11;
    } else { U.torchSway = 0; U.wristCounter = 0; }
    /* cold-air idle chest rise and shiver settle */
    var ck = coldK * idleK;
    if (ck > 0.002) {
      var rise = Math.sin(clock * 1.25) * 0.006 * ck;
      var env = 0.5 + 0.5 * Math.sin(clock * 0.45);
      var sh = (Math.sin(clock * 27) * 0.0016 + Math.sin(clock * 33 + 0.8) * 0.001) * ck * env;
      if (rOn) { addPos(JV, armR, sh, rise, 0); addRot(JV, armR, rise * 1.5, 0, sh * 4); }
      if (lOn) { addPos(JV, armL, -sh, rise * 0.95, 0); addRot(JV, armL, rise * 1.5, 0, -sh * 4); }
      U.chestRise = rise; U.shiver = sh;
    }
    /* 2. rider lean into turns and brace over crests */
    if (U.riding) {
      var bk = bankS, cr = crestS;
      if (rOn) { addPos(JV, armR, -bk * 0.10, -Math.abs(cr) * 0.006 - cr * 0.004, cr * 0.012); addRot(JV, armR, -cr * 0.06, 0, -bk * 0.9); }
      if (lOn) { addPos(JV, armL, -bk * 0.10, -Math.abs(cr) * 0.006 - cr * 0.004, cr * 0.012); addRot(JV, armL, -cr * 0.06, 0, -bk * 0.9); }
    }
    /* stepping ashore settle */
    if (settleX !== 0) {
      var s = settleX;
      if (rOn) { addPos(JV, armR, 0, -0.030 * s, 0.010 * s); addRot(JV, armR, 0.10 * s, 0, 0); }
      if (lOn) { addPos(JV, armL, 0, -0.028 * s, 0.010 * s); addRot(JV, armL, 0.09 * s, 0, 0); }
    }
  }

  /* ================= 3P ================= */
  var rigRoot = null;
  var B = { pelvis: null, spine1: null, spine2: null, thL: null, thR: null, shL: null, shR: null, uaL: null, uaR: null, torso: null };
  function getWM() {
    try { if (typeof worldModel !== 'undefined' && worldModel) return worldModel; } catch (_) {}
    return W.worldModel || null;
  }
  function resolveRig(wm) {
    var u = wm.userData;
    var near = u && u.pilot && u.pilot.near;
    var root = near && near.root;
    if (root) {
      if (root === rigRoot && (B.spine1 || B.pelvis)) return true;
      rigRoot = root;
      B.pelvis = findChild(root, 'pelvis', 0);
      B.spine1 = findChild(root, 'spine.001', 0) || findChild(root, 'spine001', 0);
      B.spine2 = findChild(root, 'spine.002', 0) || findChild(root, 'spine002', 0);
      B.thL = findChild(root, 'thigh.L', 0);
      B.thR = findChild(root, 'thigh.R', 0);
      B.shL = findChild(root, 'shin.L', 0);
      B.shR = findChild(root, 'shin.R', 0);
      B.uaL = findChild(root, 'upper_arm.L', 0);
      B.uaR = findChild(root, 'upper_arm.R', 0);
      B.torso = null;
      return !!(B.spine1 || B.pelvis || B.thL);
    }
    if (u && (u.torso || u.arms)) {
      rigRoot = wm;
      B.pelvis = null; B.spine1 = null; B.spine2 = null;
      B.torso = u.torso || null;
      var arms = u.arms, legs = u.legs;
      B.uaL = arms && arms[0] ? arms[0] : null;
      B.uaR = arms && arms[1] ? arms[1] : null;
      B.thL = legs && legs[0] ? legs[0] : null;
      B.thR = legs && legs[1] ? legs[1] : null;
      B.shL = null; B.shR = null;
      return !!(B.torso || B.uaL || B.thL);
    }
    return false;
  }
  function torsoRot(x, y, z) {
    if (B.spine1 || B.spine2) {
      if (B.spine1) addRot(JS, B.spine1, x * 0.55, y * 0.55, z * 0.55);
      if (B.spine2) addRot(JS, B.spine2, x * 0.45, y * 0.45, z * 0.45);
    } else if (B.torso) addRot(JS, B.torso, x, y, z);
    else if (B.pelvis) addRot(JS, B.pelvis, x * 0.5, y * 0.5, z * 0.5);
  }
  function apply3P() {
    /* storm brace: lean into the gust, shoulders hunched */
    if (stormK > 0.01 && !U.riding) {
      var gs = gustV;
      var lean = 0.05 * stormK + gs * 0.07;
      torsoRot(lean, gs * 0.03, gs * 0.025);
      if (B.uaL) addRot(JS, B.uaL, 0.10 * stormK, 0, -0.06 * stormK);
      if (B.uaR) addRot(JS, B.uaR, 0.10 * stormK, 0, 0.06 * stormK);
      U.brace3p = lean;
    } else U.brace3p = 0;
    /* cold idle */
    var ck = coldK * idleK;
    if (ck > 0.002) {
      var rise = Math.sin(clock * 1.25);
      var env = 0.5 + 0.5 * Math.sin(clock * 0.45);
      var sh = Math.sin(clock * 27) * env;
      torsoRot(-0.018 * rise * ck, 0, 0);
      if (B.uaL) addRot(JS, B.uaL, 0, 0, (-0.012 * ck) + sh * 0.010 * ck - 0.02 * ck);
      if (B.uaR) addRot(JS, B.uaR, 0, 0, (0.012 * ck) - sh * 0.010 * ck + 0.02 * ck);
      if (B.spine2) addPos(JS, B.spine2, 0, 0.004 * rise * ck, 0);
    }
    /* rider lean into turns, brace over crests */
    if (U.riding) {
      torsoRot(crestS * 0.07, turnS * 0.02, bankS * 0.8);
      if (B.thL) addRot(JS, B.thL, 0, 0, -bankS * 0.25);
      if (B.thR) addRot(JS, B.thR, 0, 0, -bankS * 0.25);
    }
    /* dismount settle: knees absorb, torso dips */
    if (settleX !== 0) {
      var s = settleX;
      torsoRot(0.08 * s, 0, 0);
      if (B.thL) addRot(JS, B.thL, -0.22 * s, 0, 0);
      if (B.thR) addRot(JS, B.thR, -0.22 * s, 0, 0);
      if (B.shL) addRot(JS, B.shL, 0.30 * s, 0, 0);
      if (B.shR) addRot(JS, B.shR, 0.30 * s, 0, 0);
      if (B.pelvis && !B.spine1 && !B.torso) addPos(JS, B.pelvis, 0, -0.03 * s, 0);
    }
  }

  /* ================= 3. castle and shrine props ================= */
  var PCAP = 48;
  var propO = new Array(PCAP), propT = new Uint8Array(PCAP), propN = 0;
  var propAge = 999;
  var CHAIN = 'chain', ALT = 'altar', SHR = 'shrine';
  function mergedBig(o) {
    var g = o.geometry;
    if (!g) return false;
    try {
      if (!g.boundingSphere && g.computeBoundingSphere) g.computeBoundingSphere();
      return !!(g.boundingSphere && g.boundingSphere.radius > 8);
    } catch (_) { return false; }
  }
  /* 1 chain, 2 banner, 3 brazier, 4 altar / shrine stone */
  function classify(o) {
    var nm = lower(o.name);
    var ud = o.userData;
    var kk = '';
    if (ud) kk = lower(ud.kind376 || ud.kind373 || ud.kind367 || ud.kind366 || ud.kind || ud.prop || ud.type);
    if (nm.indexOf('lucky_charm') >= 0 || (ud && (ud.luckyCharm || ud.kind366 === 'juniper_lucky_charm'))) return 0;
    if (nm.indexOf('vm333') === 0 || nm.indexOf('preview') >= 0) return 0;
    var s = kk || '';
    if (s.indexOf(ALT) >= 0 || s.indexOf(SHR) >= 0) return 4;
    if (s.indexOf(CHAIN) >= 0 || s.indexOf('cage') >= 0) return 1;
    if (s.indexOf('banner') >= 0) return 2;
    if (s.indexOf('brazier') >= 0) return 3;
    if (!nm) return 0;
    if (nm.indexOf(ALT) >= 0 || nm.indexOf(SHR) >= 0) return 4;
    if (nm.indexOf(CHAIN) >= 0 || nm.indexOf('hung_cage') >= 0) return 1;
    if (nm.indexOf('banner') >= 0) return 2;
    if (nm.indexOf('brazier') >= 0) return 3;
    return 0;
  }
  function addProp(o, t) {
    if (propN >= PCAP) return;
    for (var i = 0; i < propN; i++) if (propO[i] === o) return;
    if (mergedBig(o)) { U.propSkippedMerged++; return; }
    propO[propN] = o; propT[propN] = t; propN++;
  }
  var scanCount = 0;
  function scanKids(o, depth) {
    var ch = o.children;
    if (!ch) return;
    for (var i = 0; i < ch.length; i++) {
      if (++scanCount > 3500) return;
      var c = ch[i];
      if (!c) continue;
      var t = classify(c);
      if (t) { addProp(c, t); continue; }
      if (depth < 3 && !c.isMesh) scanKids(c, depth + 1);
      else if (depth < 2 && c.children && c.children.length && c.children.length < 64) scanKids(c, depth + 1);
    }
  }
  function refreshProps(sc) {
    propAge++;
    if (propAge < 150) return;
    propAge = 0;
    for (var i = 0; i < propN; i++) propO[i] = null;
    propN = 0; scanCount = 0; U.propSkippedMerged = 0;
    if (sc) scanKids(sc, 0);
    var h = 0, a = 0;
    for (var k = 0; k < propN; k++) { if (propT[k] === 4) a++; else h++; }
    U.propsFound = propN; U.hangFound = h; U.altarFound = a;
    U.refreshes++;
  }
  var WXZ = new F64(3);
  function worldPos(o) {
    var p = o.position;
    var x = p ? p.x : 0, y = p ? p.y : 0, z = p ? p.z : 0;
    var par = o.parent, guard = 0;
    while (par && par.position && guard < 6) {
      x += par.position.x || 0; y += par.position.y || 0; z += par.position.z || 0;
      par = par.parent; guard++;
    }
    WXZ[0] = x; WXZ[1] = y; WXZ[2] = z;
  }
  function stepProps(sc, p) {
    refreshProps(sc);
    U.propSwayed = 0; U.propCulled = 0;
    var sleep = turboSleep();
    U.turboSleep = sleep ? 1 : 0;
    if (sleep || !propN) return;
    for (var i = 0; i < propN; i++) {
      var o = propO[i], t = propT[i];
      if (!o || !o.position || o.visible === false || !o.parent) continue;
      worldPos(o);
      var dx = WXZ[0] - p.x, dy = WXZ[1] - p.y, dz = WXZ[2] - p.z;
      if (dx * dx + dy * dy + dz * dz > 1600) { U.propCulled++; continue; }
      if (sonicFrozen(o)) continue;
      var ph = clock + i * 1.31 + WXZ[0] * 0.07 + WXZ[2] * 0.05;
      if (t === 4) {
        var hov = Math.sin(ph * 1.1) * 0.045 + Math.sin(ph * 2.3 + 0.6) * 0.010;
        addPos(JS, o, 0, hov, 0);
        addRot(JS, o, Math.sin(ph * 0.7 + 0.3) * 0.035, Math.sin(ph * 0.23) * 0.05, Math.cos(ph * 0.9) * 0.03);
      } else {
        /* slow heavy pendulum: chains slowest, banners wider, braziers medium */
        var spd = t === 1 ? 0.85 : (t === 2 ? 1.15 : 1.0);
        var amp = t === 1 ? 0.045 : (t === 2 ? 0.06 : 0.035);
        var a = Math.sin(ph * spd) * amp + Math.sin(ph * spd * 2.1 + 0.9) * amp * 0.18;
        var b = Math.sin(ph * spd * 0.77 + 1.7) * amp * 0.6;
        addRot(JS, o, a, 0, b);
      }
      U.propSwayed++;
    }
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null;
  function sceneBefore() {
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    stepClock();
    var p = getP();
    if (!p || halted()) return;
    if (stepped) stepShared(p);
    var wm = getWM();
    if (wm && wm.visible !== false && resolveRig(wm)) { apply3P(); U.frames3p++; }
    if (sceneRef) stepProps(sceneRef, p);
    U.active = 1;
  }
  function sceneAfter() {
    if (JS.n) restore(JS);
  }
  function vmBefore() {
    if (isOff()) { U.off = 1; return; }
    if (camM() !== 0) return;
    var p = getP();
    if (!p) return;
    var fresh = stepClock();
    if (halted()) return;
    if (fresh) stepShared(p);
    if (!resolveVm(vmRef)) return;
    apply1P();
    U.frames1p++;
  }
  function vmAfter() {
    if (JV.n) restore(JV);
  }
  function attachVm() {
    var vmObj = W.__fpVm333;
    var sc = vmObj && vmObj.scene;
    if (!sc) {
      try { if (typeof vmScene !== 'undefined' && vmScene) sc = vmScene; } catch (_) {}
    }
    if (!sc) return false;
    if (sc === vmRef && sc.__glxAniWm376VmHooked) return true;
    if (sc.__glxAniWm376VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniWm376VmHooked = 1;
    vmRef = sc;
    U.hookedVm = 1;
    return true;
  }
  function attachScene() {
    var sc = null;
    try { if (typeof scene !== 'undefined' && scene) sc = scene; } catch (_) {}
    if (!sc) sc = W.scene || null;
    if (!sc) return false;
    sceneRef = sc;
    if (sc.__glxAniWm376Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniWm376Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U._pending = function () { return JV.n + JS.n; };
  U._refresh = function () { propAge = 999; };
  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;

  if (isOff()) return;
  attachScene();
  attachVm();
})(typeof window !== 'undefined' ? window : globalThis);
