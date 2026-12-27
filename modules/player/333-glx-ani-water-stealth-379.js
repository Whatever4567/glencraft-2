
/* GLX-ANI-WATER-STEALTH-379 (Animations): water wade and shore-exit feel, crouch poise, guard / archer watch.
   1. Water wade and shore exit (1P and 3P): shallow wading (feet in water, body above it: swimming and not swimDeep,
      or in water while grounded) while moving gets a heavy rhythmic knee lift and arm counter-balance in 3P and a
      subtle drag sway in 1P. Deep swimming is left to the 373 breaststroke, and the wade is reduced while 373 is
      driving its swim strokes. Stepping out of water onto dry land fires a smooth damped step-out weight settle.
   2. Crouch poise (1P and 3P): crouching near wildlife (within 18 blocks) or down in caverns (P.y below 18) drives a
      low tucked 3P torso / head poise with slow cautious arm balance, and a calm damped 1P low-crouch poise that keeps
      a held torch / lantern level (wrist pitch counter-levelled, sway damped). Reduced while the 373 crouch is active.
   3. Highland guard / archer / hunter watch (clansmen, culled past 40 blocks, Sonic-freeze safe, sleeps under
      __aniTurbo361): dignified weight shift (reduced while 372 is active) and slow left-right perimeter head scans
      when the player is not right next to them. When a hostile mob (zombie, skeleton, spider, huntsman, boss and
      other hostile kinds) comes within 16 blocks, a crisp ready bow / spear-ready stance with the head locked on it.
   Every offset is added just before the draw and removed right after (exact 0.0000 restore, fixed typed stores).
   vm333_gripR / vm333_gripL are never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks per frame, 0 lights, 0 particles.
   Off: ?noAniWaterStealth379 (any case, bare or =1), window.__noAniWaterStealth379, localStorage.glen_noaniwaterstealth379='1'.
   Handle: window.__aniWaterStealth379. */
(function glxAniWaterStealth379(W) {
  'use strict';
  if (W.__aniWaterStealth379Init) return;
  W.__aniWaterStealth379Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniWaterStealth379(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noaniwaterstealth379') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniWaterStealth379 || lsOff(); }

  var U = W.__aniWaterStealth379 = {
    ver: '1.2.379', active: 0, off: isOff() ? 1 : 0, hookedScene: 0, hookedVm: 0,
    frames: 0, frames1p: 0,
    shallow: 0, deep: 0, wadeK: 0, wadeFrames: 0, wade373K: 1,
    shoreExits: 0, exitK: 0,
    crouchK: 0, crouchWhy: 0, crouch373K: 1, lightHeld: 0, crouchFrames: 0,
    guardsSeen: 0, scanFrames: 0, readyFrames: 0, culled: 0, frozenSkipped: 0, watch372K: 1,
    turboSleep: 0, errors: 0
  };

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function tiny(v) { return v < 1e-6 && v > -1e-6; }

  /* ---------- fixed save/restore journals (no per-frame allocations) ---------- */
  function mkJournal(cap) {
    return {
      cap: cap, n: 0, o: new Array(cap),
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
  var JS = mkJournal(420);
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
  function findName(root, n1, n2, n3, depth) {
    if (!root || depth > 5) return null;
    var nm = root.name;
    if (nm && (nm === n1 || nm === n2 || nm === n3)) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findName(ch[i], n1, n2, n3, depth + 1);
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
  function sonicFrozen(m, g) {
    var s = W.__sonic338;
    if (!s || typeof s.isFrozen !== 'function') return false;
    try {
      if (s.isFrozen(m)) return true;
      if (g && g !== m && s.isFrozen(g)) return true;
    } catch (_) {}
    return false;
  }
  function packOn(h, flag) {
    var a = W[h];
    if (!a || a.off) return false;
    if (W[flag]) return false;
    return true;
  }
  function getMobs() {
    try { if (typeof mobs !== 'undefined' && mobs) return mobs; } catch (_) {}
    return W.mobs || null;
  }
  function ridingNow() {
    try { if (typeof riding !== 'undefined' && riding) return true; } catch (_) {}
    return !!W.riding;
  }

  /* ---------- clock ---------- */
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

  /* ======================= player sensing (shared by 1P and 3P) ======================= */
  function swimFlag(p) {
    try { if (typeof swimming !== 'undefined' && swimming) return true; } catch (_) {}
    if (W.swimming) return true;
    try { if (p && (p.swimming || p.inWater)) return true; } catch (_) {}
    return false;
  }
  function deepFlag() {
    try { if (typeof swimDeep !== 'undefined' && swimDeep) return true; } catch (_) {}
    return !!W.swimDeep;
  }
  function crouchNow() {
    try { if (typeof sneakHeld !== 'undefined' && sneakHeld) return true; } catch (_) {}
    if (W.sneakHeld) return true;
    var S = W.__aniState;
    if (S && S.crouch > 0.5) return true;
    return false;
  }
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
      var nm = N && N[sid] ? String(N[sid]).toLowerCase() : '';
      if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0) v = 1;
    } catch (_) {}
    if (!v && (sid === 67 || sid === 216)) v = 1;
    hLight = v;
    return v;
  }
  function wildlifeNear(p, r) {
    var sw = W.__scottishWildlife335, list = sw && sw.active;
    var r2 = r * r, i, n, g, dx, dz;
    if (list && list.length) {
      n = list.length; if (n > 64) n = 64;
      for (i = 0; i < n; i++) {
        g = list[i] && (list[i].group || list[i].g);
        if (!g || !g.position || g.visible === false) continue;
        dx = g.position.x - p.x; dz = g.position.z - p.z;
        if (dx * dx + dz * dz <= r2) return true;
      }
    }
    var ms = getMobs();
    if (ms && ms.length) {
      n = ms.length; if (n > 200) n = 200;
      for (i = 0; i < n; i++) {
        var m = ms[i];
        if (!m || !m.g || !m.g.position) continue;
        if (m.hostile || m.kind === 'clansman') continue;
        if (typeof m.hp === 'number' && m.hp <= 0) continue;
        dx = m.g.position.x - p.x; dz = m.g.position.z - p.z;
        if (dx * dx + dz * dz <= r2) return true;
      }
    }
    return false;
  }

  var pPrevX = null, pPrevZ = 0, pSpd = 0;
  var shallowK = 0, wadePh = 0, wasWet = 0, wetAge = 0, exX = 0, exV = 0;
  var crouchK = 0, crouchPh = 0, wildAge = 99, wildNear = 0;
  function stepPlayer(p) {
    var sec = secNow;
    var dx = 0, dz = 0;
    if (pPrevX !== null) { dx = p.x - pPrevX; dz = p.z - pPrevZ; }
    pPrevX = p.x; pPrevZ = p.z;
    var spd = Math.sqrt(dx * dx + dz * dz) / sec;
    if (!finite(spd) || spd > 30) spd = 0;
    pSpd = damp(pSpd, spd, 8, sec);

    var riding = ridingNow();
    var wet = !riding && swimFlag(p);
    var deep = wet && (deepFlag() || (!p.onGround && !p.inShallow));
    var shallow = wet && !deep;
    U.shallow = shallow ? 1 : 0; U.deep = deep ? 1 : 0;

    /* wade only in shallow water while moving; deep swim belongs to 373 */
    var moving = pSpd > 0.25;
    var wade373 = packOn('__aniWorldLife373', '__noAniWorldLife373') ? 0.55 : 1;
    U.wade373K = wade373;
    shallowK = damp(shallowK, (shallow && moving) ? wade373 : 0, 6, sec);
    if (shallowK > 0.003) {
      wadePh += sec * (3.2 + pSpd * 0.9);
      if (wadePh > 1e6) wadePh %= 6.283185;
      U.wadeFrames++;
    }
    U.wadeK = shallowK;

    /* shore exit: left the water and now on dry ground */
    if (wet) { wasWet = 1; wetAge = 0; }
    else if (wasWet) {
      wetAge += sec;
      if (p.onGround || wetAge > 0.6) {
        wasWet = 0;
        exV += 5.2;
        U.shoreExits++;
      }
    }
    exV += (-70 * exX - 10 * exV) * sec;
    exX += exV * sec;
    if (!finite(exX) || !finite(exV)) { exX = 0; exV = 0; }
    exX = clamp(exX, -0.6, 1.1);
    if (tiny(exX) && exV < 1e-4 && exV > -1e-4) { exX = 0; exV = 0; }
    U.exitK = exX;

    /* crouch poise: crouching near wildlife or underground */
    var cr = !riding && !wet && crouchNow();
    var why = 0;
    if (cr) {
      if (p.y < 18) why = 2;
      else {
        wildAge += sec;
        if (wildAge > 0.25) { wildAge = 0; wildNear = wildlifeNear(p, 18) ? 1 : 0; }
        if (wildNear) why = 1;
      }
    }
    U.crouchWhy = why;
    var c373 = packOn('__aniWorldLife373', '__noAniWorldLife373') ? 0.4 : 1;
    U.crouch373K = c373;
    crouchK = damp(crouchK, why ? c373 : 0, 6, sec);
    if (crouchK > 0.003) {
      crouchPh += sec * (0.9 + Math.min(1, pSpd) * 0.8);
      if (crouchPh > 1e6) crouchPh %= 6.283185;
      U.crouchFrames++;
    }
    U.crouchK = crouchK;
    U.lightHeld = heldLight();
  }

  /* ======================= 1P ======================= */
  var vmRoot = null, armL = null, armR = null, handL = null, handR = null;
  function resolveVm(sc) {
    if (!sc) return false;
    if (sc === vmRoot && (armR || armL) && (armR || armL).parent) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    handR = findChild(sc, 'vm333_handR', 0);
    return !!(armL || armR || handL || handR);
  }
  function apply1P() {
    var aL = (armL && armL.visible !== false) ? armL : null;
    var aR = (armR && armR.visible !== false) ? armR : null;
    var wk = shallowK;
    if (wk > 0.003) {
      /* wading drag: slow heavy side sway, arms push forward against the water, alternating lift */
      var s = Math.sin(wadePh), c = Math.cos(wadePh);
      if (aR) { addPos(JV, aR, s * 0.010 * wk, Math.max(0, c) * 0.014 * wk, 0.018 * wk); addRot(JV, aR, (-0.05 - Math.max(0, c) * 0.06) * wk, 0, s * 0.035 * wk); }
      if (aL) { addPos(JV, aL, s * 0.010 * wk, Math.max(0, -c) * 0.014 * wk, 0.018 * wk); addRot(JV, aL, (-0.05 - Math.max(0, -c) * 0.06) * wk, 0, s * 0.035 * wk); }
    }
    var e = exX;
    if (!tiny(e)) {
      /* step-out settle: arms dip with the body weight and spring back */
      if (aR) { addPos(JV, aR, 0, -0.030 * e, 0.010 * e); addRot(JV, aR, 0.09 * e, 0, 0.03 * e); }
      if (aL) { addPos(JV, aL, 0, -0.030 * e, 0.010 * e); addRot(JV, aL, 0.09 * e, 0, -0.03 * e); }
    }
    var q = crouchK;
    if (q > 0.003) {
      /* calm low poise: arms drawn in and lowered, very small damped sway */
      var sw = Math.sin(crouchPh) * 0.004;
      var light = U.lightHeld;
      if (aR) { addPos(JV, aR, -0.012 * q, -0.035 * q, 0.020 * q); addRot(JV, aR, 0.05 * q, 0, sw * q); }
      if (aL) { addPos(JV, aL, 0.012 * q, -0.035 * q, 0.020 * q); addRot(JV, aL, 0.05 * q, 0, -sw * q); }
      if (light) {
        /* keep the held torch / lantern level: wrist pitch counters the arm drop, no extra sway */
        if (handR) addRot(JV, handR, -0.05 * q, 0, -sw * q);
        if (handL) addRot(JV, handL, -0.05 * q, 0, sw * q);
      }
    }
  }

  /* ======================= 3P player ======================= */
  var rigRoot = null;
  var B = { pelvis: null, spine1: null, spine2: null, head: null, thL: null, thR: null, shL: null, shR: null, uaL: null, uaR: null, torso: null };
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
      B.head = findChild(root, 'head', 0) || findChild(root, 'neck', 0);
      B.thL = findChild(root, 'thigh.L', 0);
      B.thR = findChild(root, 'thigh.R', 0);
      B.shL = findChild(root, 'shin.L', 0);
      B.shR = findChild(root, 'shin.R', 0);
      B.uaL = findChild(root, 'upper_arm.L', 0);
      B.uaR = findChild(root, 'upper_arm.R', 0);
      B.torso = null;
      return !!(B.spine1 || B.pelvis || B.thL);
    }
    if (u && (u.torso || u.arms || u.head)) {
      rigRoot = wm;
      B.pelvis = null; B.spine1 = null; B.spine2 = null;
      B.torso = u.torso || null;
      B.head = u.head || null;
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
    var wm = getWM();
    if (!wm || wm.visible === false || !resolveRig(wm)) return;
    var wk = shallowK;
    if (wk > 0.003) {
      /* heavy knee lift against water resistance, arms counter-balance out to the sides, torso leans in */
      var s = Math.sin(wadePh), c = Math.cos(wadePh);
      var lA = Math.max(0, c), rA = Math.max(0, -c);
      if (B.thL) addRot(JS, B.thL, -0.42 * wk * lA, 0, 0);
      if (B.thR) addRot(JS, B.thR, -0.42 * wk * rA, 0, 0);
      if (B.shL) addRot(JS, B.shL, 0.46 * wk * lA, 0, 0);
      if (B.shR) addRot(JS, B.shR, 0.46 * wk * rA, 0, 0);
      if (B.uaL) addRot(JS, B.uaL, -0.10 * wk, 0, (-0.30 - s * 0.08) * wk);
      if (B.uaR) addRot(JS, B.uaR, -0.10 * wk, 0, (0.30 - s * 0.08) * wk);
      torsoRot(0.10 * wk, 0, s * 0.035 * wk);
      if (B.pelvis) addPos(JS, B.pelvis, 0, -0.03 * wk + Math.abs(s) * 0.012 * wk, 0);
    }
    var e = exX;
    if (!tiny(e)) {
      /* step-out weight settle: knees bend, torso dips forward, arms drop a touch */
      var ab = Math.abs(e);
      torsoRot(0.14 * e, 0, 0);
      if (B.head) addRot(JS, B.head, -0.06 * e, 0, 0);
      if (B.thL) addRot(JS, B.thL, -0.18 * ab, 0, 0);
      if (B.thR) addRot(JS, B.thR, -0.18 * ab, 0, 0);
      if (B.shL) addRot(JS, B.shL, 0.26 * ab, 0, 0);
      if (B.shR) addRot(JS, B.shR, 0.26 * ab, 0, 0);
      if (B.pelvis) addPos(JS, B.pelvis, 0, -0.035 * ab, 0);
      if (B.uaL) addRot(JS, B.uaL, 0.10 * e, 0, -0.06 * ab);
      if (B.uaR) addRot(JS, B.uaR, 0.10 * e, 0, 0.06 * ab);
    }
    var q = crouchK;
    if (q > 0.003) {
      /* low tucked poise, head lowered but eyes forward, slow cautious arm balance */
      var sw = Math.sin(crouchPh);
      torsoRot(0.20 * q, 0, sw * 0.012 * q);
      if (B.head) addRot(JS, B.head, -0.12 * q, 0, 0);
      if (B.thL) addRot(JS, B.thL, -0.22 * q, 0, 0);
      if (B.thR) addRot(JS, B.thR, -0.22 * q, 0, 0);
      if (B.shL) addRot(JS, B.shL, 0.30 * q, 0, 0);
      if (B.shR) addRot(JS, B.shR, 0.30 * q, 0, 0);
      if (B.pelvis) addPos(JS, B.pelvis, 0, -0.05 * q, 0);
      if (B.uaL) addRot(JS, B.uaL, -0.22 * q, 0, (-0.10 + sw * 0.03) * q);
      if (B.uaR) addRot(JS, B.uaR, -0.22 * q, 0, (0.10 - sw * 0.03) * q);
    }
  }

  /* ======================= 3. guard / archer watch ======================= */
  var POOL = 64, poolN = 0, pool = new Array(POOL);
  for (var pi = 0; pi < POOL; pi++) pool[pi] = { seed: 0, t: 0, scan: 0, ready: 0, yaw: 0, pitch: 0, seen: 0 };
  function stateOf(o, idx, x, z) {
    var s = o.__aws379;
    if (s) return s;
    if (poolN < POOL) s = pool[poolN++];
    else s = pool[idx % POOL];
    s.seed = ((idx * 2.399963 + x * 0.731 + z * 0.419) % 6.283185 + 6.283185) % 6.283185;
    s.t = s.seed * 2.7; s.scan = 0; s.ready = 0; s.yaw = 0; s.pitch = 0;
    try { o.__aws379 = s; } catch (_) {}
    return s;
  }
  function isWatcher(m) {
    var r = m.role;
    if (r === 'guard' || r === 'hunter' || r === 'archer') return true;
    if (m.act === 'guard') return true;
    return false;
  }
  function isHostile(m) {
    if (!m || m.kind === 'clansman') return false;
    if (m.hostile) return true;
    var k = m.kind;
    if (!k) return false;
    if (k === 'zombie' || k === 'skeleton' || k === 'blackskel' || k === 'blazeskel' || k === 'spider' || k === 'nspider' || k === 'huntsman' || k === 'creeper' || k === 'guardian') return true;
    if (m.bossType || m.yewBoss || m.blackSkeletonBoss) return true;
    return false;
  }
  function stepGuards(p) {
    var sec = secNow;
    var list = getMobs();
    if (!list || !list.length) return;
    var sleep = turboSleep();
    U.turboSleep = sleep ? 1 : 0;
    var w372 = packOn('__aniVillagers372', '__noAniVillagers372') ? 0.35 : 1;
    U.watch372K = w372;
    var n = list.length; if (n > 200) n = 200;
    var i, j;
    U.guardsSeen = 0;
    for (i = 0; i < n; i++) {
      var m = list[i];
      if (!m || m.kind !== 'clansman' || !isWatcher(m)) continue;
      var g = m.g;
      if (!g || !g.position || g.visible === false) continue;
      if (typeof m.hp === 'number' && m.hp <= 0) continue;
      var gp = g.position;
      var dx = p.x - gp.x, dy = p.y - gp.y, dz = p.z - gp.z;
      var d2 = dx * dx + dz * dz;
      if (d2 > 1600 || dy > 24 || dy < -24) { U.culled++; continue; }
      if (sonicFrozen(m, g)) { U.frozenSkipped++; continue; }
      U.guardsSeen++;
      var s = stateOf(m, i, gp.x, gp.z);
      s.t += sec;

      /* nearest hostile within 16 blocks */
      var best = null, bestD = 256;
      for (j = 0; j < n; j++) {
        var h = list[j];
        if (!h || h === m || !isHostile(h) || !h.g || !h.g.position) continue;
        if (typeof h.hp === 'number' && h.hp <= 0) continue;
        var hx = h.g.position.x - gp.x, hz = h.g.position.z - gp.z, hy = h.g.position.y - gp.y;
        if (hy > 10 || hy < -10) continue;
        var hd = hx * hx + hz * hz;
        if (hd < bestD) { bestD = hd; best = h; }
      }
      var fighting = m.act === 'fight' || (m.swingT > 0);
      s.ready = damp(s.ready, best ? 1 : 0, best ? 7 : 3, sec);

      var head = m.head || findName(g, 'head', 'Head', 'en336_clan_head', 0);
      var arms = m.arms;
      var aL = (arms && arms[0]) || findName(g, 'armL', 'UpperArm.L', 'leftArm', 0);
      var aR = (arms && arms[1]) || findName(g, 'armR', 'UpperArm.R', 'rightArm', 0);
      var legs = m.legs;
      var lL = (legs && legs[0]) || null, lR = (legs && legs[1]) || null;
      var torso = findName(g, 'glx_clan350_torso', 'en336_clan_torso', 'body', 0);
      if (torso === g || torso === head) torso = null;

      var moving = !!m.moving;
      var calm = (1 - s.ready) * (sleep ? 0 : 1);

      /* dignified weight shift while idle / on watch */
      if (calm > 0.01 && !fighting) {
        var ws = Math.sin(s.t * 0.42 + s.seed) * calm * w372;
        addRot(JS, g, 0, 0, ws * 0.022);
        addPos(JS, g, ws * 0.010, 0, 0);
        if (lL) addRot(JS, lL, 0, 0, -Math.max(0, ws) * 0.025);
        if (lR) addRot(JS, lR, 0, 0, Math.min(0, ws) * 0.025);
      }

      /* slow perimeter scan when the player is not right next to them */
      var scanWant = (d2 > 36 && !moving) ? 1 : 0;
      s.scan = damp(s.scan, scanWant * calm, 2.5, sec);
      var targetYaw = 0, targetPitch = 0;
      if (best) {
        /* head locked toward the foe, in the guard's own facing */
        var face = (g.rotation && finite(g.rotation.y)) ? g.rotation.y : 0;
        var want = Math.atan2(-(best.g.position.x - gp.x), -(best.g.position.z - gp.z)) - face;
        while (want > 3.141593) want -= 6.283185;
        while (want < -3.141593) want += 6.283185;
        targetYaw = clamp(want, -1.25, 1.25);
        var dH = Math.sqrt(bestD) || 1;
        targetPitch = clamp(-(best.g.position.y - gp.y) / dH * 0.5, -0.3, 0.3);
      } else {
        /* deliberate sweep: slow sine with a short hold at each side */
        var ph = Math.sin(s.t * 0.55 + s.seed);
        var held = ph > 0.8 ? 1 : (ph < -0.8 ? -1 : ph / 0.8);
        targetYaw = held * 0.62 * s.scan;
      }
      s.yaw = damp(s.yaw, targetYaw, best ? 6 : 3, sec);
      s.pitch = damp(s.pitch, targetPitch, 5, sec);
      if (head && (!tiny(s.yaw) || !tiny(s.pitch))) addRot(JS, head, s.pitch, s.yaw, 0);
      if (!best && s.scan > 0.05) U.scanFrames++;

      /* ready bow / spear-ready stance */
      var ak = s.ready;
      if (ak > 0.003 && !fighting) {
        U.readyFrames++;
        var archer = m.role === 'hunter' || m.role === 'archer';
        if (archer) {
          if (aL) addRot(JS, aL, -1.05 * ak, 0.10 * ak, -0.08 * ak);
          if (aR) addRot(JS, aR, -0.62 * ak, -0.30 * ak, 0.12 * ak);
        } else {
          if (aR) addRot(JS, aR, -0.78 * ak, -0.08 * ak, 0.10 * ak);
          if (aL) addRot(JS, aL, -0.40 * ak, 0.12 * ak, -0.16 * ak);
        }
        if (torso) addRot(JS, torso, 0.05 * ak, s.yaw * 0.25 * ak, 0);
        if (lL) addRot(JS, lL, -0.06 * ak, 0, -0.05 * ak);
        if (lR) addRot(JS, lR, 0.04 * ak, 0, 0.05 * ak);
      }
    }
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null, playerStepped = 0;
  function sceneBefore() {
    if (JS.n) restore(JS);
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    stepClock();
    var p = getP();
    if (!p || halted()) return;
    stepPlayer(p);
    playerStepped = U.frames;
    if (camM() !== 0) apply3P();
    stepGuards(p);
    U.active = 1;
  }
  function sceneAfter() {
    if (JS.n) restore(JS);
  }
  function vmBefore() {
    if (JV.n) restore(JV);
    if (isOff()) { U.off = 1; return; }
    if (camM() !== 0) return;
    var p = getP();
    if (!p) return;
    stepClock();
    if (playerStepped !== U.frames) { stepPlayer(p); playerStepped = U.frames; }
    if (halted()) return;
    if (!resolveVm(vmRef)) return;
    apply1P();
    U.frames1p++;
  }
  function vmAfter() {
    if (JV.n) restore(JV);
  }
  function attachVm() {
    var vmObj = W.__fpVm333;
    var sc = vmObj && (vmObj.scene || vmObj.vmScene);
    if (!sc) {
      try { if (typeof vmScene !== 'undefined' && vmScene) sc = vmScene; } catch (_) {}
    }
    if (!sc) return false;
    if (sc === vmRef && sc.__glxAniWaterStealth379VmHooked) return true;
    if (sc.__glxAniWaterStealth379VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniWaterStealth379VmHooked = 1;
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
    if (sc.__glxAniWaterStealth379Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniWaterStealth379Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U.stats = function () {
    return {
      ver: U.ver, active: U.active, off: isOff() ? 1 : 0, hookedScene: U.hookedScene, hookedVm: U.hookedVm,
      frames: U.frames, frames1p: U.frames1p, shallow: U.shallow, deep: U.deep, wadeK: U.wadeK, wadeFrames: U.wadeFrames, wade373K: U.wade373K,
      shoreExits: U.shoreExits, exitK: U.exitK, crouchK: U.crouchK, crouchWhy: U.crouchWhy, crouch373K: U.crouch373K, lightHeld: U.lightHeld,
      guardsSeen: U.guardsSeen, scanFrames: U.scanFrames, readyFrames: U.readyFrames, culled: U.culled, frozenSkipped: U.frozenSkipped, watch372K: U.watch372K,
      turboSleep: U.turboSleep, errors: U.errors, pending: JS.n + JV.n
    };
  };
  U._pending = function () { return JV.n + JS.n; };
  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;

  if (isOff()) return;
  attachScene();
  attachVm();
})(typeof window !== 'undefined' ? window : globalThis);
