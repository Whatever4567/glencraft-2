
/* GLX-ANI-COMBAT-FEEL-374 (Animations): Combat & Action Feel pack, 1P + 3P.
   1. Mining / felling impact bounce: when a pickaxe or axe strike lands while breaking a block
      (swing-strike crest, mining strike-cycle change, block-break reset), a sharp damped bounce-back plus
      wrist shock on the 1P right arm / hand, and a crisp torso + shoulder kick-back pulse on the 3P rig.
   2. Bow: full-draw muscular micro-tremor on the draw hand + taut 3P archer shoulder pull; the instant
      the draw is let go after a real draw, a snappy spring-back release kick and follow-through settle.
   3. Shield: raise detection (shieldUp), parry window (first 0.25 s of a raise), impact jolt when a blow
      lands while blocking (HP drop or knockback) or via window.__aniCombatFeel374.triggerBlockJolt():
      shield arm kicked back and angled, 3P torso braced back, firm damped recovery.
   4. Jump-sprint airborne momentum lean: forward lean + rise lift easing into a descending tuck on the
      1P arms; 3P sprint-leap posture (forward torso pitch, trailing rear leg, raised lead knee, balanced arms).
   5. Cave / night light-bearing posture: torch or lantern held underground or at dusk / night is raised
      a little higher and forward, smoothly damped in and out (1P and 3P).
   Layers additively on top of glx-highland-motion-363, glx-hands-fluid-364 and glx-ani-refine-370
   (small amplitudes, render-callback order keeps every restore exact). Offsets are added just before the
   draw and removed right after (exact 0.0000 restore, fixed typed stores). vm333_gripR / vm333_gripL never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks, 0 lights.
   Off: ?noAniCombatFeel374 (any case, bare or =1), window.__noAniCombatFeel374, localStorage.glen_noanicombatfeel374='1'.
   Handle: window.__aniCombatFeel374. */
(function glxAniCombatFeel374(W) {
  'use strict';
  if (W.__aniCombatFeel374Init) return;
  W.__aniCombatFeel374Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniCombatFeel374(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanicombatfeel374') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniCombatFeel374 || lsOff(); }

  var U = W.__aniCombatFeel374 = {
    ver: '1.2.374',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    frames: 0,
    frames1p: 0,
    frames3p: 0,
    held: 'none',
    mining: 0,
    mineImpacts: 0,
    mineImpact: 0,
    bowDraw: 0,
    bowTremor: 0,
    bowReleases: 0,
    bowKick: 0,
    shieldUp: 0,
    parryWindow: 0,
    parries: 0,
    blockJolts: 0,
    blockJolt: 0,
    leap: 0,
    leapFrames: 0,
    lightRaise: 0,
    dark: 0,
    pausedSkipped: 0,
    errors: 0
  };

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  var PI = Math.PI;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function tiny(v) { return v < 1e-6 && v > -1e-6; }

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
  var JV = mkJournal(24);
  var JS = mkJournal(32);

  function findChild(root, name, depth) {
    if (!root || depth > 7) return null;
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
  function pausedNow() {
    try {
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof started !== 'undefined' && !started) return true;
      if (typeof dead !== 'undefined' && dead) return true;
    } catch (_) {}
    return false;
  }
  function g(name, dflt) {
    try {
      switch (name) {
        case 'swingT': return (typeof swingT !== 'undefined') ? swingT : dflt;
        case 'swingDur': return (typeof swingDur !== 'undefined') ? swingDur : dflt;
        case 'swingKind': return (typeof swingKind !== 'undefined') ? swingKind : dflt;
        case 'shieldUp': return (typeof shieldUp !== 'undefined') ? shieldUp : dflt;
        case 'sprinting': return (typeof sprinting !== 'undefined') ? sprinting : dflt;
        case 'hp': return (typeof hp !== 'undefined') ? hp : dflt;
        case 'selId': return (typeof selId !== 'undefined') ? selId : dflt;
        case 'caveK': return (typeof caveK !== 'undefined') ? caveK : dflt;
        case 'daylight': return (typeof daylight !== 'undefined') ? daylight : dflt;
        case 'isNight': return (typeof isNight !== 'undefined') ? isNight : dflt;
      }
    } catch (_) {}
    return dflt;
  }
  function attacking() {
    try {
      return !!((typeof attackMouse !== 'undefined' && attackMouse) ||
                (typeof attackPad !== 'undefined' && attackPad) ||
                (typeof attackTouch !== 'undefined' && attackTouch));
    } catch (_) { return false; }
  }
  function mineObj() {
    try { if (typeof mine !== 'undefined' && mine) return mine; } catch (_) {}
    return W.mine || null;
  }

  /* ---------- held item classification (cached) ---------- */
  var K_NONE = 0, K_PICK = 1, K_AXE = 2, K_BOW = 3, K_LIGHT = 4, K_OTHER = 5;
  var K_NAME = ['none', 'pick', 'axe', 'bow', 'light', 'other'];
  var hSel = -99999, hAge = 99, hVal = 0;
  function heldKind() {
    var sid = g('selId', -1);
    hAge++;
    if (sid === hSel && hAge < 20) return hVal;
    hSel = sid; hAge = 0;
    var v = K_NONE;
    if (sid && sid !== -1) {
      var tk = '';
      try {
        var TL = (typeof TOOL !== 'undefined' && TOOL) ? TOOL : W.TOOL;
        if (TL && TL[sid]) tk = String(TL[sid][0] || '');
      } catch (_) {}
      var nm = '';
      try {
        var N = (typeof NAMES !== 'undefined' && NAMES) ? NAMES : W.NAMES;
        if (N && N[sid]) nm = String(N[sid]).toLowerCase();
      } catch (_) {}
      if (tk === 'pick' || nm.indexOf('pickaxe') >= 0) v = K_PICK;
      else if (tk === 'axe' || (nm.indexOf('axe') >= 0 && nm.indexOf('pickaxe') < 0)) v = K_AXE;
      else if (nm.indexOf('crossbow') < 0 && (nm.indexOf('bow') >= 0 )) v = K_BOW;
      else if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0 || sid === 67 || sid === 216) v = K_LIGHT;
      else {
        var isBow = false;
        try { if (typeof IT !== 'undefined' && IT && IT.BOW && sid === IT.BOW) isBow = true; } catch (_) {}
        v = isBow ? K_BOW : K_OTHER;
      }
    }
    hVal = v;
    return v;
  }

  /* ---------- shared action state (stepped once per drawn frame) ---------- */
  var clock = 0, lastStep = -1, lastNow = 0;
  var kind = 0;

  /* mining impact */
  var mineImp = 0, mineImpV = 0, prevU = 0, wasSwing = false, prevPulse = null, prevMineKey = null, prevMineT = 0;
  var mineActive = 0;

  /* bow */
  var bowS = 0, bowWas = false, bowPeak = 0, bowK = 0, bowKV = 0, tremPh = 0;

  /* shield */
  var shS = 0, shPrev = 0, raiseAge = 99, jolt = 0, joltV = 0, parryPulse = 0, parryV = 0;
  var prevHp = null, prevKb = 0, manualJolt = 0;

  /* leap */
  var leapK = 0, riseK = 0, fallK = 0, prevX = null, prevZ = null, hSpd = 0, leadSide = 1, airT = 0;

  /* light */
  var lightK = 0, darkK = 0;

  function spring(x, v, k, c, sec) {
    v += (-k * x - c * v) * sec;
    x += v * sec;
    return v;
  }

  function fireMineImpact(w) {
    mineImpV += w;
    U.mineImpacts++;
  }

  function stepShared(p) {
    var now = nowMs();
    if (lastStep >= 0 && now - lastStep < 3 && now >= lastStep) return;
    var sec = lastStep >= 0 ? (now - lastStep) / 1000 : 0.0167;
    lastStep = now;
    if (!(sec > 0)) sec = 0.0167;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    clock += sec;
    U.frames++;

    if (pausedNow()) { U.pausedSkipped++; return; }

    kind = heldKind();
    U.held = K_NAME[kind];

    /* ---- 1. mining / felling impact ---- */
    var M = mineObj();
    var mKey = M ? M.key : null;
    var mT = M && typeof M.t === 'number' ? M.t : 0;
    var pulse = M && typeof M._swB === 'number' ? M._swB : null;
    var st = g('swingT', 0), sd = g('swingDur', 0.3);
    if (!(sd > 0)) sd = 0.3;
    var inSwing = st > 0;
    var u = inSwing ? clamp(1 - st / sd, 0, 1) : 0;
    var tool = kind === K_PICK || kind === K_AXE;
    var mining = !!(mKey !== null && mKey !== undefined);
    mineActive = damp(mineActive, (mining && tool) ? 1 : 0, 12, sec);
    U.mining = mining ? 1 : 0;
    if (tool) {
      var w = kind === K_AXE ? 1.0 : 0.9;
      /* strike crest: swing passes the contact point */
      if (inSwing && mining && prevU < 0.5 && u >= 0.5) fireMineImpact(3.4 * w);
      /* mining pulse advanced (new strike cycle started on the same block) */
      else if (mining && pulse !== null && prevPulse !== null && pulse !== prevPulse && mKey === prevMineKey) fireMineImpact(2.6 * w);
      /* block broke: progress reset while a block was being broken */
      if (tool && prevMineKey !== null && prevMineKey !== undefined && (mKey === null || mKey === undefined) && prevMineT > 0.05) fireMineImpact(3.0 * w);
    }
    prevU = inSwing ? u : 0;
    wasSwing = inSwing;
    prevPulse = pulse;
    prevMineKey = mKey;
    prevMineT = mT;
    mineImpV = spring(mineImp, mineImpV, 210, 15, sec);
    mineImp += mineImpV * sec;
    mineImp = clamp(mineImp, -0.6, 1.1);
    if (Math.abs(mineImp) < 1e-5 && Math.abs(mineImpV) < 1e-4) { mineImp = 0; mineImpV = 0; }
    U.mineImpact = mineImp;

    /* ---- 2. bow ---- */
    var drawing = kind === K_BOW && attacking();
    bowS = damp(bowS, drawing ? 1 : 0, drawing ? 4.2 : 18, sec);
    if (drawing && bowS > bowPeak) bowPeak = bowS;
    if (bowWas && !drawing) {
      if (bowPeak > 0.35) { bowKV += 4.2 * bowPeak; U.bowReleases++; }
      bowPeak = 0;
    }
    bowWas = drawing;
    if (!drawing && bowS < 0.002) bowS = 0;
    bowKV = spring(bowK, bowKV, 230, 13, sec);
    bowK += bowKV * sec;
    bowK = clamp(bowK, -0.6, 1.1);
    if (Math.abs(bowK) < 1e-5 && Math.abs(bowKV) < 1e-4) { bowK = 0; bowKV = 0; }
    tremPh += sec;
    if (tremPh > 1000) tremPh -= 1000;
    U.bowDraw = bowS;
    U.bowKick = bowK;

    /* ---- 3. shield ---- */
    var su = g('shieldUp', 0);
    if (typeof su !== 'number' || !finite(su)) su = 0;
    su = clamp(su, 0, 1);
    if (shPrev < 0.12 && su >= 0.12) { raiseAge = 0; parryV += 1.6; U.parries++; }
    shPrev = su;
    raiseAge += sec;
    shS = su;
    var blocking = su > 0.5;
    var h = g('hp', null);
    if (typeof h !== 'number') h = (p && typeof p.hp === 'number') ? p.hp : null;
    var kb = 0;
    if (p) { var kx = p.kbx || 0, kz = p.kbz || 0; kb = Math.sqrt(kx * kx + kz * kz); if (!finite(kb)) kb = 0; }
    var hitNow = false;
    if (h !== null && prevHp !== null && h < prevHp - 0.001) hitNow = true;
    if (kb > prevKb + 0.8) hitNow = true;
    if (hitNow && blocking) { joltV += 4.0 + (raiseAge < 0.25 ? 1.2 : 0); U.blockJolts++; }
    if (manualJolt) { joltV += 4.6; U.blockJolts++; manualJolt = 0; }
    prevHp = h;
    prevKb = kb;
    joltV = spring(jolt, joltV, 150, 13, sec);
    jolt += joltV * sec;
    jolt = clamp(jolt, -0.5, 1.2);
    if (Math.abs(jolt) < 1e-5 && Math.abs(joltV) < 1e-4) { jolt = 0; joltV = 0; }
    parryV = spring(parryPulse, parryV, 120, 14, sec);
    parryPulse += parryV * sec;
    if (Math.abs(parryPulse) < 1e-5 && Math.abs(parryV) < 1e-4) { parryPulse = 0; parryV = 0; }
    U.shieldUp = su;
    U.parryWindow = (su > 0.12 && raiseAge < 0.25) ? 1 : 0;
    U.blockJolt = jolt;

    /* ---- 4. jump-sprint leap ---- */
    var vx = 0, vz = 0;
    if (p && prevX !== null) { vx = (p.x - prevX) / sec; vz = (p.z - prevZ) / sec; }
    if (p) { prevX = p.x; prevZ = p.z; }
    var spd = Math.sqrt(vx * vx + vz * vz);
    if (!finite(spd) || spd > 30) spd = 0;
    hSpd = damp(hSpd, spd, 10, sec);
    var spr = !!g('sprinting', false);
    var ground = p ? !!p.onGround : true;
    var vy = p && finite(p.vy) ? p.vy : 0;
    if (!ground) airT += sec; else airT = 0;
    var leapWant = (!ground && (spr || hSpd > 5.0) && hSpd > 3.6 && airT > 0.03) ? clamp((hSpd - 3.0) / 3.0, 0, 1) : 0;
    leapK = damp(leapK, leapWant, leapWant > leapK ? 9 : (ground ? 14 : 7), sec);
    if (leapK < 0.002) leapK = 0;
    var riseWant = leapWant > 0 && vy > 0.3 ? clamp(vy / 7, 0, 1) : 0;
    var fallWant = leapWant > 0 && vy < -0.6 ? clamp(-vy / 9, 0, 1) : 0;
    riseK = damp(riseK, riseWant, 8, sec);
    fallK = damp(fallK, fallWant, 8, sec);
    if (ground && p) {
      var ph = 0;
      try { if (typeof walkPhase !== 'undefined') ph = walkPhase; } catch (_) {}
      if (finite(ph)) leadSide = Math.sin(ph) >= 0 ? 1 : -1;
    }
    U.leap = leapK;
    if (leapK > 0.05) U.leapFrames++;

    /* ---- 5. cave / night light posture ---- */
    var ck = g('caveK', 0);
    if (typeof ck !== 'number' || !finite(ck)) ck = 0;
    var dl = g('daylight', 1);
    if (typeof dl !== 'number' || !finite(dl)) dl = 1;
    var night = !!g('isNight', false);
    var duskK = clamp((0.6 - dl) / 0.45, 0, 1);
    if (night && duskK < 0.8) duskK = 0.8;
    var underK = clamp((ck - 0.15) / 0.4, 0, 1);
    if (p && finite(p.y) && p.y < 18 && ck > 0.05) underK = Math.max(underK, clamp((18 - p.y) / 10, 0, 1) * 0.8);
    var darkWant = Math.max(duskK, underK);
    darkK = damp(darkK, darkWant, 3.2, sec);
    var lightWant = kind === K_LIGHT ? darkK : 0;
    lightK = damp(lightK, lightWant, lightWant > lightK ? 4.5 : 3.5, sec);
    if (lightK < 0.002) lightK = 0;
    U.lightRaise = lightK;
    U.dark = darkK;
  }

  /* ---------- 1P ---------- */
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
  function tremorAmt() {
    if (kind !== K_BOW || bowS <= 0.8) return 0;
    var f = (bowS - 0.8) / 0.2;
    return (Math.sin(tremPh * 58) * 0.0022 + Math.sin(tremPh * 83 + 1.3) * 0.0014) * f;
  }

  function apply1P() {
    var rOn = armR && armR.visible !== false;
    var lOn = armL && armL.visible !== false;
    /* 1. mining impact: arm bounces back toward the body, wrist snaps up, small shock twist */
    if (mineImp !== 0) {
      if (rOn) {
        addPos(JV, armR, 0.006 * mineImp, 0.016 * mineImp, 0.048 * mineImp);
        addRot(JV, armR, 0.30 * mineImp, 0.05 * mineImp, -0.08 * mineImp);
      }
      if (rOn && handR) addRot(JV, handR, 0.40 * mineImp, 0, 0.12 * mineImp);
    }
    /* 2. bow tremor + release kick */
    var tr = tremorAmt();
    if (tr !== 0) {
      U.bowTremor = tr;
      if (lOn) { addPos(JV, armL, tr, tr * 0.6, tr * 0.8); addRot(JV, armL, tr * 2.2, 0, tr * 1.6); }
      if (lOn && handL) addRot(JV, handL, tr * 3.0, tr * 1.5, 0);
      if (rOn) addPos(JV, armR, -tr * 0.4, tr * 0.3, 0);
    } else U.bowTremor = 0;
    if (bowK !== 0) {
      if (lOn) { addPos(JV, armL, 0, 0.012 * bowK, 0.060 * bowK); addRot(JV, armL, 0.16 * bowK, -0.06 * bowK, 0); }
      if (rOn) { addPos(JV, armR, 0, -0.008 * bowK, -0.040 * bowK); addRot(JV, armR, -0.14 * bowK, 0.05 * bowK, 0); }
    }
    /* 3. shield jolt + parry set: left (shield) arm kicked back and angled */
    if (lOn && (jolt !== 0 || parryPulse !== 0)) {
      var jj = jolt;
      addPos(JV, armL, -0.018 * jj, -0.020 * jj, 0.065 * jj);
      addRot(JV, armL, 0.24 * jj, 0.12 * jj, -0.18 * jj);
      addRot(JV, armL, -0.09 * parryPulse, 0, 0.06 * parryPulse);
      if (handL) addRot(JV, handL, 0.16 * jj, 0, -0.10 * jj);
    }
    /* 4. jump-sprint leap: forward momentum lean, rise lift, descending tuck */
    if (leapK > 0) {
      var L = leapK;
      var fwd = -0.030 * L - 0.012 * riseK * L + 0.010 * fallK * L;
      var lift = 0.016 * riseK * L - 0.014 * fallK * L;
      var pitch = -0.10 * L - 0.05 * riseK * L + 0.09 * fallK * L;
      if (rOn) { addPos(JV, armR, 0, lift, fwd); addRot(JV, armR, pitch, 0, -0.02 * L); }
      if (lOn) { addPos(JV, armL, 0, lift * 0.9, fwd * 0.9); addRot(JV, armL, pitch * 0.9, 0, 0.02 * L); }
    }
    /* 5. light-bearing posture: torch arm higher and forward, slight inward angle */
    if (lightK > 0 && rOn) {
      var K = lightK;
      addPos(JV, armR, -0.012 * K, 0.045 * K, -0.040 * K);
      addRot(JV, armR, -0.16 * K, -0.05 * K, 0.06 * K);
      if (handR) addRot(JV, handR, -0.05 * K, 0, 0);
      var fl = Math.sin(clock * 2.1) * 0.0025 * K;
      addPos(JV, armR, 0, fl, 0);
    }
  }

  /* ---------- 3P ---------- */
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
    /* 1. mining impact kick-back: torso rocks back, right shoulder kicks back */
    if (mineImp !== 0) {
      torsoRot(-0.30 * mineImp, 0.16 * mineImp, 0);
      if (B.uaR) addRot(JS, B.uaR, 0.42 * mineImp, 0, -0.10 * mineImp);
    }
    /* 2. bow: taut shoulder pull at full draw, release kick settles */
    if (kind === K_BOW && bowS > 0.6) {
      var t = (bowS - 0.6) / 0.4;
      var tr = tremorAmt();
      if (B.uaL) addRot(JS, B.uaL, -0.05 * t, -0.06 * t, tr * 3);
      torsoRot(0, -0.03 * t, 0);
    }
    if (bowK !== 0) {
      if (B.uaL) addRot(JS, B.uaL, 0.22 * bowK, 0.08 * bowK, 0);
      if (B.uaR) addRot(JS, B.uaR, -0.05 * bowK, 0, 0);
      torsoRot(-0.07 * bowK, 0.09 * bowK, 0);
    }
    /* 3. shield jolt: torso braced back */
    if (jolt !== 0) {
      torsoRot(-0.24 * jolt, -0.07 * jolt, 0.05 * jolt);
      if (B.uaL) addRot(JS, B.uaL, 0.26 * jolt, 0.10 * jolt, -0.14 * jolt);
    }
    /* 4. sprint-leap posture */
    if (leapK > 0) {
      var L = leapK;
      torsoRot(0.16 * L + 0.04 * riseK * L - 0.05 * fallK * L, 0, 0);
      var lead = leadSide > 0 ? B.thL : B.thR;
      var rear = leadSide > 0 ? B.thR : B.thL;
      var leadShin = leadSide > 0 ? B.shL : B.shR;
      var rearShin = leadSide > 0 ? B.shR : B.shL;
      var tuck = 0.6 + 0.4 * fallK;
      if (lead) addRot(JS, lead, -0.55 * L * tuck, 0, 0);
      if (leadShin) addRot(JS, leadShin, 0.70 * L * tuck, 0, 0);
      if (rear) addRot(JS, rear, 0.42 * L, 0, 0);
      if (rearShin) addRot(JS, rearShin, 0.25 * L, 0, 0);
      if (B.uaL) addRot(JS, B.uaL, 0.22 * L, 0, -0.18 * L);
      if (B.uaR) addRot(JS, B.uaR, -0.26 * L, 0, 0.18 * L);
    }
    /* 5. light-bearing posture */
    if (lightK > 0) {
      var K = lightK;
      if (B.uaR) addRot(JS, B.uaR, -0.38 * K, -0.06 * K, 0.08 * K);
      torsoRot(0, 0.03 * K, 0);
    }
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null;
  function sceneBefore() {
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    var p = getP();
    if (!p) return;
    stepShared(p);
    if (pausedNow()) return;
    var wm = getWM();
    if (!wm || wm.visible === false) return;
    if (camM() === 0 && !wm.visible) return;
    if (!resolveRig(wm)) return;
    apply3P();
    U.frames3p++;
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
    stepShared(p);
    if (pausedNow()) return;
    if (!resolveVm(vmRef)) return;
    apply1P();
    U.frames1p++;
    U.active = 1;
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
    if (sc === vmRef && sc.__glxAniCombatFeel374VmHooked) return true;
    if (sc.__glxAniCombatFeel374VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniCombatFeel374VmHooked = 1;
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
    if (sc.__glxAniCombatFeel374Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniCombatFeel374Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U.triggerBlockJolt = function () { manualJolt = 1; return true; };
  U._pending = function () { return JV.n + JS.n; };
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;
  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;

  if (isOff()) return;
  attachScene();
  attachVm();
})(typeof window !== 'undefined' ? window : globalThis);
