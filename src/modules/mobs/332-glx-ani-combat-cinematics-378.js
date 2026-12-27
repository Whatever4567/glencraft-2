
/* GLX-ANI-COMBAT-CINEMATICS-378 (Animations): boss telegraph readability, block-place / jump-crit snap, uphill climb lean.
   1. Boss combat telegraph and stagger polish (Ancient Yew Elder and Black Skeleton Lord, culled beyond 40 blocks,
      Sonic-freeze safe): late-telegraph poise right before heavy slams, cleaves and grabs. The weapon and both limbs
      lift high and hold, the head locks onto the player and the torso braces, so the strike reads clearly on phone
      and TV. This sits on top of the base wind-up and the 371 spine twist / knee bend without doubling that motion.
      A sharp damped stagger kickback plays only on big player hits (HP drop of 8 or more, or 5 percent of max HP or
      more), reduced while the 371 pass (which already kicks back on every HP drop) is active.
   2. 1P block-place and jump-crit follow-through (vmScene before/after): crisp forward-and-down wrist flick when a
      block is placed (placeT / 'place' swing rising edge, or triggerPlaceSnap()), and an extra-heavy diagonal
      downward cleave with a brief wrist impact hold and spring recovery on a swing while falling
      (airborne and vy below -0.6, or triggerCritSnap()).
   3. 3P uphill slope lean and sprint-halt settle: forward torso pitch, head counter-tilt and higher knee drive when
      climbing steep slopes (smoothed height gain per horizontal distance while grounded), plus a forward momentum
      check that rocks back upright with knee and arm absorb when stopping from a full sprint (reduced while the
      370 pass is active so the settle never doubles).
   Every offset is added just before the draw and removed right after (exact 0.0000 restore, fixed typed stores).
   vm333_gripR / vm333_gripL are never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks per frame, 0 lights, 0 particles.
   Off: ?noAniCombatCine378 (any case, bare or =1), window.__noAniCombatCine378, localStorage.glen_noanicombatcine378='1'.
   Handle: window.__aniCombatCine378. */
(function glxAniCombatCine378(W) {
  'use strict';
  if (W.__aniCombatCine378Init) return;
  W.__aniCombatCine378Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniCombatCine378(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanicombatcine378') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniCombatCine378 || lsOff(); }

  var U = W.__aniCombatCine378 = {
    ver: '1.2.378',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    frames: 0,
    frames1p: 0,
    bossesSeen: 0,
    yewTelegraph: 0,
    skelTelegraph: 0,
    bigHits: 0,
    smallHitsIgnored: 0,
    culled: 0,
    frozenSkipped: 0,
    stag371K: 1,
    placeSnaps: 0,
    critSnaps: 0,
    placeK: 0,
    critK: 0,
    slope: 0,
    slopeK: 0,
    sprintHalts: 0,
    haltK: 0,
    halt370K: 1,
    turboSleep: 0,
    errors: 0
  };

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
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
  var JS = mkJournal(320);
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
  function gv(name, dflt) {
    try {
      switch (name) {
        case 'swingT': return (typeof swingT !== 'undefined') ? swingT : dflt;
        case 'swingKind': return (typeof swingKind !== 'undefined') ? swingKind : dflt;
        case 'placeT': return (typeof placeT !== 'undefined') ? placeT : dflt;
        case 'sprinting': return (typeof sprinting !== 'undefined') ? sprinting : dflt;
      }
    } catch (_) {}
    return dflt;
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

  /* ======================= 1. bosses ======================= */
  function classifyBoss(m) {
    if (!m) return 0;
    var g = m.g || m.group || null;
    var ud = g && g.userData;
    if (ud && ud.bossType === 'yew') return 1;
    if (ud && ud.bossType === 'black_skeleton') return 2;
    if (m.bossType === 'yew' || m.yewBoss) return 1;
    if (m.bossType === 'black_skeleton' || m.blackSkeletonBoss || m.blackBoss) return 2;
    var nm = g && g.name;
    if (nm === 'yew_elder_boss') return 1;
    if (nm === 'black_skeleton_boss') return 2;
    if (ud && ud.kind366 === 'yew_elder_boss') return 1;
    if (ud && ud.kind366 === 'black_skeleton_boss') return 2;
    return 0;
  }
  function bossCache(m, g) {
    var c = m.__acc378;
    if (c && c.g === g && c.n === g.children.length) return c;
    var arms = (m.arms && m.arms.length) ? m.arms : null;
    c = {
      g: g, n: g.children.length,
      body: findChild(g, 'boss_body', 0) || m.body || null,
      head: findChild(g, 'boss_head', 0) || m.head || null,
      armL: findChild(g, 'boss_armL', 0) || (arms && arms[0]) || null,
      armR: findChild(g, 'boss_armR', 0) || (arms && arms[1]) || null,
      weapon: findChild(g, 'boss_weapon', 0) || null,
      handL: findChild(g, 'boss_handL', 0) || null,
      handR: findChild(g, 'boss_handR', 0) || null,
      lastHp: (typeof m.hp === 'number') ? m.hp : -1,
      sx: 0, sv: 0, tel: 0
    };
    if (!c.body) c.body = findChild(g, 'torso', 0);
    if (!c.head) c.head = findChild(g, 'head', 0);
    try { m.__acc378 = c; } catch (_) {}
    return c;
  }

  /* telegraph strength: 0 early in the wind-up, 1 in the poised hold right before the strike */
  function telegraphOf(type, ph, pt) {
    if (type === 1) {
      if (ph === 'wind') return smooth01((pt - 0.30) / 0.55);
      if (ph === 'slamwind') return smooth01((pt - 0.25) / 0.55);
      if (ph === 'grabwind') return smooth01((pt - 0.15) / 0.50);
      return 0;
    }
    /* Black Skeleton Lord has no named wind phase: the opening of a cleave or lunge is the wind-up */
    if (ph === 'cleave') return pt < 0.24 ? smooth01(pt / 0.16) : 0;
    if (ph === 'lunge') return pt < 0.28 ? smooth01(pt / 0.20) : 0;
    if (ph === 'wind' || ph === 'slamwind') return smooth01((pt - 0.2) / 0.5);
    return 0;
  }

  function stepBoss(m, type, sec, p, stagK) {
    var g = m.g || m.group || null;
    if (!g || !g.position || g.visible === false) return;
    if (m.dead || (typeof m.hp === 'number' && m.hp <= 0)) return;
    var dx = p.x - g.position.x, dy = p.y - g.position.y, dz = p.z - g.position.z;
    if (dx * dx + dy * dy + dz * dz > 1600) { U.culled++; return; }
    if (sonicFrozen(m, g)) { U.frozenSkipped++; return; }
    var c = bossCache(m, g);
    U.bossesSeen++;

    /* big-hit detection */
    var maxHp = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : (type === 1 ? 80 : 160);
    var hp = (typeof m.hp === 'number') ? m.hp : maxHp;
    if (c.lastHp >= 0 && hp < c.lastHp) {
      var drop = c.lastHp - hp;
      if (drop >= 8 || drop >= maxHp * 0.05) {
        c.sv += 7.0 * clamp(drop / 8, 1, 1.8);
        U.bigHits++;
      } else U.smallHitsIgnored++;
    }
    c.lastHp = hp;
    c.sv += (-150 * c.sx - 11 * c.sv) * sec;
    c.sx += c.sv * sec;
    if (!finite(c.sx) || !finite(c.sv)) { c.sx = 0; c.sv = 0; }
    c.sx = clamp(c.sx, -0.6, 1.2);

    var ph = typeof m.phase === 'string' ? m.phase : '';
    var pt = (typeof m.phaseT === 'number' && finite(m.phaseT)) ? m.phaseT : 0;
    var want = telegraphOf(type, ph, pt);
    /* snap into the poise quickly, release fast once the strike lands */
    c.tel = damp(c.tel, want, want > c.tel ? 14 : 22, sec);
    var tk = c.tel;
    if (tk < 0.002) tk = 0;

    var body = c.body, head = c.head, armL = c.armL, armR = c.armR, weapon = c.weapon;
    if (tk > 0) {
      var grab = ph === 'grabwind';
      var heavy = type === 1 ? 1 : 0.85;
      /* high limb elevation: arms lift further overhead (negative x raises the limb) and hold */
      if (grab) {
        if (armL) addRot(JS, armL, -0.62 * tk * heavy, 0.34 * tk, -0.22 * tk);
        if (armR) addRot(JS, armR, -0.62 * tk * heavy, -0.34 * tk, 0.22 * tk);
      } else if (type === 1 && ph === 'wind') {
        if (armR) addRot(JS, armR, -0.70 * tk, 0, 0.30 * tk);
        if (armL) addRot(JS, armL, -0.18 * tk, 0, -0.10 * tk);
      } else {
        if (armL) addRot(JS, armL, -0.66 * tk * heavy, 0, -0.16 * tk);
        if (armR) addRot(JS, armR, -0.66 * tk * heavy, 0, 0.16 * tk);
      }
      if (weapon) addRot(JS, weapon, -0.45 * tk * heavy, 0, 0.12 * tk);
      if (c.handR) addRot(JS, c.handR, -0.20 * tk, 0, 0);
      if (c.handL && (grab || ph !== 'wind')) addRot(JS, c.handL, -0.20 * tk, 0, 0);
      /* braced torso: chest lifts and opens, slight backward arch */
      if (body) { addRot(JS, body, -0.10 * tk * heavy, 0, 0); addPos(JS, body, 0, 0.06 * tk * heavy, 0); }
      /* poised head lock: chin tucked down toward the player, held still (no sway) */
      if (head) addRot(JS, head, 0.16 * tk, 0, 0);
      if (type === 1) U.yewTelegraph++; else U.skelTelegraph++;
    }

    /* sharp damped big-hit stagger kickback */
    var s = c.sx * stagK;
    if (!tiny(s)) {
      if (body) { addRot(JS, body, -0.30 * s, 0.06 * s, 0.10 * s); addPos(JS, body, 0, 0, -0.16 * s); }
      if (head) addRot(JS, head, -0.34 * s, -0.10 * s, 0.06 * s);
      if (armL) addRot(JS, armL, 0.26 * s, 0, -0.20 * s);
      if (armR) addRot(JS, armR, 0.26 * s, 0, 0.20 * s);
      if (weapon) addRot(JS, weapon, 0.20 * s, 0, 0);
    }
  }

  function stepBosses(p) {
    var stagK = packOn('__aniBossFauna371', '__noAniBossFauna371') ? 0.35 : 1;
    U.stag371K = stagK;
    U.bossesSeen = 0; U.culled = 0; U.frozenSkipped = 0; U.yewTelegraph = 0; U.skelTelegraph = 0;
    var list = null;
    try { list = (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { list = W.mobs || null; }
    if (!list || !list.length) return;
    var n = list.length; if (n > 200) n = 200;
    for (var i = 0; i < n; i++) {
      var m = list[i];
      if (!m) continue;
      var bt = classifyBoss(m);
      if (bt) stepBoss(m, bt, secNow, p, stagK);
    }
  }

  /* ======================= 2. 1P place snap and jump-crit ======================= */
  var prevPlaceT = 0, prevSwingT = 0, prevSwingKind = '';
  var plX = 0, plV = 0, crX = 0, crV = 0, crAge = 99, crHold = 0;
  var manualPlace = 0, manualCrit = 0;
  function firePlace() { plV += 9.0; U.placeSnaps++; }
  function fireCrit() { crV += 11.0; crAge = 0; U.critSnaps++; }

  function step1PState(p) {
    var sec = secNow;
    var pt = +gv('placeT', 0) || 0;
    var st = +gv('swingT', 0) || 0;
    var sk = gv('swingKind', '');
    var placed = false;
    if (pt > 0.001 && prevPlaceT <= 0.001) placed = true;
    if (!placed && sk === 'place' && st > prevSwingT + 0.01) placed = true;
    if (manualPlace) { placed = true; manualPlace = 0; }
    if (placed) firePlace();
    prevPlaceT = pt;

    var swingStart = st > prevSwingT + 0.01 && sk !== 'place';
    var vy = (typeof p.vy === 'number' && finite(p.vy)) ? p.vy : 0;
    var falling = !p.onGround && vy < -0.6;
    if ((swingStart && falling) || manualCrit) fireCrit();
    manualCrit = 0;
    prevSwingT = st; prevSwingKind = sk;

    /* place flick spring: quick out, clean damped return */
    plV += (-210 * plX - 17 * plV) * sec;
    plX += plV * sec;
    if (!finite(plX) || !finite(plV)) { plX = 0; plV = 0; }
    plX = clamp(plX, -0.5, 1.1);

    /* crit: heavy downward drive, brief impact hold, then spring recovery */
    crAge += sec;
    if (crHold > 0) {
      crHold -= sec;
    } else {
      crV += (-120 * crX - 12 * crV) * sec;
      crX += crV * sec;
      if (crX > 0.92 && crV > 0 && crAge < 0.2) { crHold = 0.07; crV = 0; }
    }
    if (!finite(crX) || !finite(crV)) { crX = 0; crV = 0; }
    crX = clamp(crX, -0.6, 1.2);
    if (tiny(plX) && plV < 1e-4 && plV > -1e-4) { plX = 0; plV = 0; }
    if (tiny(crX) && crV < 1e-4 && crV > -1e-4 && crHold <= 0) { crX = 0; crV = 0; }
    U.placeK = plX; U.critK = crX;
  }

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
    var rNode = (armR && armR.visible !== false) ? armR : null;
    var lNode = (armL && armL.visible !== false) ? armL : null;
    if (plX !== 0) {
      var f = plX;
      /* forward-and-down flick of the placing hand, small counter on the off hand */
      if (rNode) { addPos(JV, rNode, 0, -0.030 * f, -0.045 * f); addRot(JV, rNode, 0.20 * f, -0.04 * f, 0.05 * f); }
      if (handR) addRot(JV, handR, 0.26 * f, 0, 0.06 * f);
      if (lNode) { addPos(JV, lNode, 0, -0.008 * f, -0.010 * f); addRot(JV, lNode, 0.05 * f, 0, -0.02 * f); }
    }
    if (crX !== 0) {
      var k = crX;
      /* extra-heavy diagonal downward cleave */
      if (rNode) { addPos(JV, rNode, -0.030 * k, -0.060 * k, -0.050 * k); addRot(JV, rNode, 0.42 * k, -0.10 * k, 0.26 * k); }
      if (handR) addRot(JV, handR, 0.30 * k, 0, 0.18 * k);
      if (lNode) { addPos(JV, lNode, 0.010 * k, -0.020 * k, -0.015 * k); addRot(JV, lNode, 0.14 * k, 0, -0.08 * k); }
    }
  }

  /* ======================= 3. 3P slope lean and sprint-halt ======================= */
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

  var sPrevX = null, sPrevY = 0, sPrevZ = 0, sSpd = 0, slopeS = 0, slopeK = 0, kneePh = 0;
  var wasSprint = 0, relT = 0, sprintPeak = 0, hX = 0, hV = 0, hAge = 99;
  function step3P(p) {
    var sec = secNow;
    var wm = getWM();
    var dx = 0, dy = 0, dz = 0;
    if (sPrevX !== null) { dx = p.x - sPrevX; dy = p.y - sPrevY; dz = p.z - sPrevZ; }
    sPrevX = p.x; sPrevY = p.y; sPrevZ = p.z;
    var hd = Math.sqrt(dx * dx + dz * dz);
    var spd = hd / sec;
    if (!finite(spd) || spd > 30) { spd = 0; hd = 0; }
    sSpd = damp(sSpd, spd, 10, sec);
    var grounded = !!p.onGround;

    /* slope = height gain per horizontal distance, only while grounded and moving */
    var raw = 0;
    if (grounded && hd > 0.004 && finite(dy)) raw = clamp(dy / hd, -1.2, 1.2);
    slopeS = damp(slopeS, raw, 5, sec);
    var up = grounded ? smooth01((slopeS - 0.10) / 0.45) * clamp(sSpd / 1.5, 0, 1) : 0;
    slopeK = damp(slopeK, up, 6, sec);
    kneePh += sec * (4 + sSpd * 1.6);

    /* sprint-halt: was sprinting (or fast), now stopped on the ground */
    var spr = !!gv('sprinting', false) || sSpd > 5.2;
    if (spr && grounded) sprintPeak = Math.max(sprintPeak, sSpd);
    if (spr && grounded) { wasSprint = 1; relT = 0; }
    else if (wasSprint) {
      relT += sec;
      if (!grounded || relT > 0.45) { wasSprint = 0; sprintPeak = 0; }
      else if (sSpd < 3.2 && sprintPeak > 4.6 && hAge > 0.5) {
        hV += 6.5 * clamp(sprintPeak / 6, 0.7, 1.3);
        hAge = 0;
        wasSprint = 0;
        sprintPeak = 0;
        U.sprintHalts++;
      }
    }
    hAge += sec;
    hV += (-95 * hX - 12 * hV) * sec;
    hX += hV * sec;
    if (!finite(hX) || !finite(hV)) { hX = 0; hV = 0; }
    hX = clamp(hX, -0.6, 1.1);
    if (tiny(hX) && hV < 1e-4 && hV > -1e-4) { hX = 0; hV = 0; }

    var haltK = packOn('__aniRefine370', '__noAniRefine370') ? 0.45 : 1;
    U.halt370K = haltK;
    U.slope = slopeS; U.slopeK = slopeK; U.haltK = hX;

    if (!wm || wm.visible === false || !resolveRig(wm)) return;
    var sleep = turboSleep();
    U.turboSleep = sleep ? 1 : 0;

    var sk = slopeK;
    if (sk > 0.002) {
      torsoRot(0.26 * sk, 0, 0);
      if (B.head) addRot(JS, B.head, -0.16 * sk, 0, 0);
      /* higher knee drive, alternating */
      var alt = Math.sin(kneePh);
      var lA = 0.5 + 0.5 * alt, rA = 0.5 - 0.5 * alt;
      if (B.thL) addRot(JS, B.thL, -0.34 * sk * lA, 0, 0);
      if (B.thR) addRot(JS, B.thR, -0.34 * sk * rA, 0, 0);
      if (B.shL) addRot(JS, B.shL, 0.30 * sk * lA, 0, 0);
      if (B.shR) addRot(JS, B.shR, 0.30 * sk * rA, 0, 0);
      if (B.uaL) addRot(JS, B.uaL, -0.10 * sk, 0, -0.06 * sk);
      if (B.uaR) addRot(JS, B.uaR, -0.10 * sk, 0, 0.06 * sk);
    }
    var h = hX * haltK;
    if (!tiny(h)) {
      /* forward momentum check, rocking back upright; knees and arms absorb */
      torsoRot(0.20 * h, 0, 0);
      if (B.head) addRot(JS, B.head, -0.08 * h, 0, 0);
      var ab = Math.abs(h);
      if (B.thL) addRot(JS, B.thL, -0.16 * ab, 0, 0);
      if (B.thR) addRot(JS, B.thR, -0.16 * ab, 0, 0);
      if (B.shL) addRot(JS, B.shL, 0.22 * ab, 0, 0);
      if (B.shR) addRot(JS, B.shR, 0.22 * ab, 0, 0);
      if (B.uaL) addRot(JS, B.uaL, -0.24 * h, 0, -0.10 * ab);
      if (B.uaR) addRot(JS, B.uaR, -0.24 * h, 0, 0.10 * ab);
    }
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null;
  function sceneBefore() {
    if (JS.n) restore(JS);
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    var fresh = stepClock();
    var p = getP();
    if (!p || halted()) return;
    stepBosses(p);
    if (camM() !== 0) {
      if (fresh || !stepped) { /* state stepped below once */ }
      step3P(p);
    } else {
      /* keep 3P trackers current while in first person so switching view does not fake a slope or halt */
      sPrevX = p.x; sPrevY = p.y; sPrevZ = p.z;
    }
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
    var fresh = stepClock();
    if (fresh || !stepped) step1PState(p);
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
    if (sc === vmRef && sc.__glxAniCombatCine378VmHooked) return true;
    if (sc.__glxAniCombatCine378VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniCombatCine378VmHooked = 1;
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
    if (sc.__glxAniCombatCine378Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniCombatCine378Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U.triggerPlaceSnap = function () { manualPlace = 1; return true; };
  U.triggerCritSnap = function () { manualCrit = 1; return true; };
  U.stats = function () {
    return {
      ver: U.ver, active: U.active, off: isOff() ? 1 : 0, hookedScene: U.hookedScene, hookedVm: U.hookedVm,
      frames: U.frames, frames1p: U.frames1p, bossesSeen: U.bossesSeen, yewTelegraph: U.yewTelegraph, skelTelegraph: U.skelTelegraph,
      bigHits: U.bigHits, smallHitsIgnored: U.smallHitsIgnored, culled: U.culled, frozenSkipped: U.frozenSkipped, stag371K: U.stag371K,
      placeSnaps: U.placeSnaps, critSnaps: U.critSnaps, placeK: U.placeK, critK: U.critK,
      slope: U.slope, slopeK: U.slopeK, sprintHalts: U.sprintHalts, haltK: U.haltK, halt370K: U.halt370K,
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
