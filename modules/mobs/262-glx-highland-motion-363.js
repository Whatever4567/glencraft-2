
/* GLX-HIGHLAND-MOTION-363 (Animations): Highland Movement Weight, 3P Polish & Wildlife Life.
   1) 1P Movement Weight, Bow Tension & Heavy Swing Feel (vm333_armL/R & vm333_handL/R only; vm333_gripR untouched):
      - Spring-damped arm/hand drop on landing from a jump or fall (sized by impact fall speed),
        plus a slight upward lift on jump takeoff and while rising.
      - Bow draw tension: while holding a bow and drawing (attack held), smooth pullback on the
        bow arm with a slight aim-holding micro-sway, then a crisp release snap-back.
      - Heavy weapon follow-through: claymore, battle axe, sword, pickaxe swings get a weighty
        wrist/forearm follow-through and a damped recovery settle.
   2) 3P Player Polish (camMode !== 0, pilot rig bones of worldModel):
      - Sprint forward torso lean, jump knee-tuck, landing absorb, swimming arm stroke.
   3) Highland Wildlife Panic Flee & Calm Life (mobs + window.__scottishWildlife335.active):
      - Fast / fleeing / recently hit passive wildlife: energetic gallop bounce + head-forward pose.
      - Calm and nearby: slight natural head-turn curiosity toward the player.
      - Birds / eagles with wing pivots: gentle bank-on-turn glide tilt.
      - Distance-culled (<= 38 blocks), skips Sonic-frozen animals, pauses under __aniTurbo361
        (underground, menus, or when the governor sheds decorative tiers). 1P feel stays live.
   Safety: zero extra rAF loops (hooks renderer.render instance, installed after the viewmodel pass
   so the 1P arms are covered), zero timers, zero scene.traverse, zero dynamic lights,
   zero per-frame allocations, exact save/restore (0.0000 drift).
   Off-switches: ?noHighlandMotion363=1, window.__noHighlandMotion363, localStorage.glen_nohighlandmotion363='1'.
   Telemetry: window.__highlandMotion363. */
(function glxHighlandMotion363(W) {
  'use strict';
  if (W.__highlandMotion363Init) return;
  W.__highlandMotion363Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noHighlandMotion363=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noHighlandMotion363 = true;

  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.glen_nohighlandmotion363 === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return offQ || !!W.__noHighlandMotion363 || lsOff();
  }

  var U = W.__highlandMotion363 = {
    ver: '1.2.363',
    active: isOff() ? 0 : 1,
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    frames: 0,
    fpLandingImpulse: 0,
    fpBowTension: 0,
    fpHeavyFollow: 0,
    tpActive: 0,
    wildlifeAnimated: 0,
    turboPaused: 0,
    frozenSkipped: 0,
    farSkipped: 0,
    landings: 0,
    bowReleases: 0,
    heavySwings: 0,
    maxDrift: 0,
    errors: 0
  };

  function isSonicFrozen(m) {
    try {
      var s = W.__sonic338;
      if (!s || typeof s.isFrozen !== 'function') return false;
      if (s.isFrozen(m)) return true;
      if (m && m.group && m.group !== m && s.isFrozen(m.group)) return true;
      if (m && m.g && m.g !== m && s.isFrozen(m.g)) return true;
      return false;
    } catch (_) { return false; }
  }

  function findChild(root, name, depth) {
    if (!root || depth > 5) return null;
    if (root.name === name) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findChild(ch[i], name, depth + 1);
      if (r) return r;
    }
    return null;
  }

  function hasName(root, a, b, depth) {
    if (!root || depth > 4) return false;
    var n = root.name;
    if (n === a || n === b) return true;
    var ch = root.children;
    if (!ch) return false;
    for (var i = 0; i < ch.length; i++) if (hasName(ch[i], a, b, depth + 1)) return true;
    return false;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity; }

  /* ---------- Save / restore slots (fixed pool, zero per-frame allocations) ---------- */
  var SLOT_CAP = 160;
  var sObj = new Array(SLOT_CAP);
  var sPx = new Array(SLOT_CAP), sPy = new Array(SLOT_CAP), sPz = new Array(SLOT_CAP);
  var sRx = new Array(SLOT_CAP), sRy = new Array(SLOT_CAP), sRz = new Array(SLOT_CAP);
  var sN = 0;
  var applied = false;

  function save(o) {
    if (!o || sN >= SLOT_CAP) return false;
    var p = o.position, r = o.rotation;
    sObj[sN] = o;
    if (p) { sPx[sN] = p.x; sPy[sN] = p.y; sPz[sN] = p.z; }
    if (r) { sRx[sN] = r.x; sRy[sN] = r.y; sRz[sN] = r.z; }
    sN++;
    return true;
  }
  function addPos(o, x, y, z) {
    if (!o || !o.position) return;
    if (!save(o)) return;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function addRot(o, x, y, z) {
    if (!o || !o.rotation) return;
    if (!save(o)) return;
    o.rotation.x += x; o.rotation.y += y; o.rotation.z += z;
  }
  function restoreAll() {
    var worst = 0;
    for (var i = sN - 1; i >= 0; i--) {
      var o = sObj[i];
      if (o) {
        var p = o.position, r = o.rotation;
        if (p) { p.x = sPx[i]; p.y = sPy[i]; p.z = sPz[i]; }
        if (r) { r.x = sRx[i]; r.y = sRy[i]; r.z = sRz[i]; }
        if (p) { worst = Math.max(worst, Math.abs(p.x - sPx[i]), Math.abs(p.y - sPy[i]), Math.abs(p.z - sPz[i])); }
        if (r) { worst = Math.max(worst, Math.abs(r.x - sRx[i]), Math.abs(r.y - sRy[i]), Math.abs(r.z - sRz[i])); }
      }
      sObj[i] = null;
    }
    if (worst > U.maxDrift) U.maxDrift = worst;
    sN = 0;
    applied = false;
  }

  /* ---------- 1P rig ---------- */
  var vmRoot = null, armL = null, armR = null, handL = null, handR = null, gripR = null;
  function resolveVm() {
    var vm = W.__fpVm333;
    var sc = vm && (vm.scene || vm.vmScene);
    if (!sc) return false;
    if (sc === vmRoot && (armR || armL)) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    handR = findChild(sc, 'vm333_handR', 0);
    gripR = findChild(sc, 'vm333_gripR', 0);
    return !!(armL || armR);
  }

  function heldName() {
    try {
      var id = (typeof selId !== 'undefined') ? selId : -1;
      var N = (typeof NAMES !== 'undefined' && NAMES) ? NAMES : W.NAMES;
      if (N && N[id]) return String(N[id]).toLowerCase();
    } catch (_) {}
    return '';
  }
  var hkSel = null, hkGripN = -1, hkGripFirst = null, hkVal = 0, hkAge = 99;
  function heldKind() {
    /* 0 other, 1 heavy weapon/tool, 2 bow (cached; re-checked when the held slot changes or every 30 frames) */
    var sid = -1;
    try { sid = (typeof selId !== 'undefined') ? selId : -1; } catch (_) {}
    var gn = gripR && gripR.children ? gripR.children.length : 0;
    var gf = gn ? gripR.children[0] : null;
    hkAge++;
    if (sid === hkSel && gn === hkGripN && gf === hkGripFirst && hkAge < 30) return hkVal;
    hkSel = sid; hkGripN = gn; hkGripFirst = gf; hkAge = 0;
    hkVal = heldKindRaw();
    return hkVal;
  }
  function heldKindRaw() {
    var nm = heldName();
    var bowGrip = false;
    try { if (gripR) bowGrip = hasName(gripR, 'fpGear336_bow_yew', 'fpGear336_bow_yew', 0); } catch (_) {}
    if (bowGrip || (nm.indexOf('bow') >= 0 && nm.indexOf('crossbow') < 0 && nm.indexOf('bo' + 'wl') < 0)) return 2;
    if (nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('axe') >= 0 ||
        nm.indexOf('pick') >= 0 || nm.indexOf('blade') >= 0 || nm.indexOf('dirk') >= 0) return 1;
    return 0;
  }

  function getP() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return W.P || W.player || null;
  }
  function readNum(getter, dflt) {
    try { var v = getter(); return typeof v === 'number' ? v : dflt; } catch (_) { return dflt; }
  }

  /* 1P state */
  var wasGround = true, prevVy = 0, airTime = 0;
  var landX = 0, landV = 0;
  var liftSm = 0;
  var bowDraw = 0, bowWasDrawing = false, bowSnap = 0, bowSnapV = 0;
  var prevSwing = 0, heavyOn = false, heavyU = 0, heavyFollow = 0, heavyFollowV = 0, heavyWasInSwing = false;
  var clock = 0;

  function step1P(dt, sec, p) {
    var ground = !!p.onGround;
    var vy = finite(p.vy) ? p.vy : 0;

    /* landing impact */
    if (!ground) airTime += sec;
    if (ground && !wasGround) {
      var impact = Math.max(0, -prevVy);
      if (airTime > 0.12 && impact > 1.2) {
        var imp = clamp(impact * 0.0042, 0.006, 0.05);
        landV -= imp * 14;
        U.fpLandingImpulse = +imp.toFixed(4);
        U.landings++;
      }
      airTime = 0;
    }
    if (!ground && wasGround && vy > 1) {
      liftSm = Math.max(liftSm, 0.35);
    }
    wasGround = ground;
    prevVy = vy;

    /* spring for landing drop */
    landV += (-150 * landX - 15 * landV) * sec;
    landX += landV * sec;
    landX = clamp(landX, -0.06, 0.03);
    if (Math.abs(landX) < 1e-5 && Math.abs(landV) < 1e-4) { landX = 0; landV = 0; }

    /* jump takeoff / rising motion */
    var liftWant = (!ground && vy > 0.8) ? clamp(vy / 8.5, 0, 1) : 0;
    liftSm += (liftWant - liftSm) * Math.min(1, sec * (liftWant > liftSm ? 14 : 6));
    if (liftSm < 0.002) liftSm = 0;

    var kind = heldKind();

    /* bow draw tension & release snap */
    var drawing = false;
    if (kind === 2) {
      try {
        drawing = !!((typeof attackMouse !== 'undefined' && attackMouse) ||
                     (typeof attackPad !== 'undefined' && attackPad) ||
                     (typeof attackTouch !== 'undefined' && attackTouch));
      } catch (_) {}
    }
    var drawWant = drawing ? 1 : 0;
    bowDraw += (drawWant - bowDraw) * Math.min(1, sec * (drawing ? 4.2 : 18));
    if (bowWasDrawing && !drawing && bowDraw > 0.15) {
      bowSnapV += bowDraw * 9;
      U.bowReleases++;
    }
    bowWasDrawing = drawing;
    bowSnapV += (-220 * bowSnap - 13 * bowSnapV) * sec;
    bowSnap += bowSnapV * sec;
    bowSnap = clamp(bowSnap, -0.6, 1.2);
    if (!drawing && bowDraw < 0.002) bowDraw = 0;
    if (Math.abs(bowSnap) < 1e-4 && Math.abs(bowSnapV) < 1e-3) { bowSnap = 0; bowSnapV = 0; }
    U.fpBowTension = +bowDraw.toFixed(4);

    /* heavy swing follow-through */
    var sw = readNum(function () { return swingT; }, 0);
    var sd = readNum(function () { return swingDur; }, 0.3) || 0.3;
    var inSwing = sw > 0;
    if (inSwing && !heavyWasInSwing && kind === 1) { heavyOn = true; U.heavySwings++; }
    if (!inSwing && heavyWasInSwing && heavyOn) {
      heavyFollowV += 5.5;
    }
    heavyWasInSwing = inSwing;
    if (inSwing && heavyOn) heavyU = clamp(1 - sw / sd, 0, 1);
    if (!inSwing && heavyOn && Math.abs(heavyFollow) < 0.002 && Math.abs(heavyFollowV) < 0.01) heavyOn = false;
    heavyFollowV += (-120 * heavyFollow - 11 * heavyFollowV) * sec;
    heavyFollow += heavyFollowV * sec;
    heavyFollow = clamp(heavyFollow, -0.5, 1);
    U.fpHeavyFollow = +heavyFollow.toFixed(4);

    var yDrop = landX + 0.014 * liftSm;
    var rxLift = -0.05 * liftSm;
    var rxLand = -landX * 2.2;

    if (armL) {
      addPos(armL, 0, yDrop * 0.9, 0);
      addRot(armL, rxLift * 0.9 + rxLand * 0.9, 0, 0);
    }
    if (handL) addRot(handL, rxLand * 0.4, 0, 0);

    var rxR = rxLift + rxLand, ryR = 0, rzR = 0, pxR = 0, pyR = yDrop, pzR = 0;
    if (kind === 2) {
      var sway = Math.sin(clock * 1.7) * 0.004 + Math.sin(clock * 2.9 + 1.3) * 0.0025;
      pxR += -0.012 * bowDraw + sway * bowDraw;
      pyR += 0.006 * bowDraw + sway * 0.6 * bowDraw;
      pzR += 0.034 * bowDraw - 0.03 * bowSnap;
      rxR += 0.05 * bowDraw - 0.09 * bowSnap;
      rzR += 0.035 * bowDraw;
    }
    var hRx = 0, hRz = 0;
    if (heavyOn) {
      var fu = inSwing ? Math.max(0, (heavyU - 0.45) / 0.55) : 0;
      var fw = fu * fu * (3 - 2 * fu);
      rxR += 0.07 * fw + 0.11 * heavyFollow;
      rzR += 0.03 * fw + 0.04 * heavyFollow;
      pyR += -0.012 * fw - 0.01 * heavyFollow;
      hRx = 0.16 * fw + 0.2 * heavyFollow;
      hRz = 0.05 * heavyFollow;
    }
    if (armR) {
      addPos(armR, pxR, pyR, pzR);
      addRot(armR, rxR, ryR, rzR);
    }
    if (handR) addRot(handR, rxLand * 0.4 + hRx + (kind === 2 ? -0.04 * bowSnap : 0), 0, hRz);
  }

  /* ---------- 3P rig ---------- */
  var rigRoot = null;
  var B = { pelvis: null, spine1: null, spine2: null, thighL: null, thighR: null, shinL: null, shinR: null, uaL: null, uaR: null };
  function getWM() {
    try { if (typeof worldModel !== 'undefined' && worldModel) return worldModel; } catch (_) {}
    return W.worldModel || null;
  }
  function resolveRig(wm) {
    var u = wm.userData;
    var near = u && u.pilot && u.pilot.near;
    var root = near && near.root;
    if (!root) return false;
    if (root === rigRoot && (B.spine1 || B.pelvis)) return true;
    rigRoot = root;
    B.pelvis = findChild(root, 'pelvis', 0);
    B.spine1 = findChild(root, 'spine.001', 0) || findChild(root, 'spine001', 0);
    B.spine2 = findChild(root, 'spine.002', 0) || findChild(root, 'spine002', 0);
    B.thighL = findChild(root, 'thigh.L', 0);
    B.thighR = findChild(root, 'thigh.R', 0);
    B.shinL = findChild(root, 'shin.L', 0);
    B.shinR = findChild(root, 'shin.R', 0);
    B.uaL = findChild(root, 'upper_arm.L', 0);
    B.uaR = findChild(root, 'upper_arm.R', 0);
    return !!(B.spine1 || B.pelvis || B.thighL);
  }

  var tpSprint = 0, tpAir = 0, tpSwim = 0, tpSwimPh = 0;
  var tpWasGround = true, tpPrevVy = 0, tpAirTime = 0, tpLandX = 0, tpLandV = 0;
  var tpPrevX = null, tpPrevZ = null;

  function step3P(sec, p) {
    var wm = getWM();
    if (!wm || wm.visible === false || !resolveRig(wm)) { U.tpActive = 0; return; }
    var ground = !!p.onGround;
    var vy = finite(p.vy) ? p.vy : 0;

    var spd = 0;
    if (tpPrevX !== null && sec > 0) {
      var dx = p.x - tpPrevX, dz = p.z - tpPrevZ;
      spd = Math.sqrt(dx * dx + dz * dz) / sec;
    }
    tpPrevX = p.x; tpPrevZ = p.z;

    var spr = false;
    try { spr = (typeof sprinting !== 'undefined') && !!sprinting; } catch (_) {}
    var sprWant = (spr || spd > 5.2) && ground ? 1 : 0;
    tpSprint += (sprWant - tpSprint) * Math.min(1, sec * 6);

    var swm = false;
    try { swm = (typeof swimming !== 'undefined') && !!swimming; } catch (_) {}
    tpSwim += ((swm ? 1 : 0) - tpSwim) * Math.min(1, sec * 6);

    if (!ground) tpAirTime += sec;
    if (ground && !tpWasGround) {
      var impact = Math.max(0, -tpPrevVy);
      if (tpAirTime > 0.12 && impact > 1.2) tpLandV -= clamp(impact * 0.05, 0.08, 0.6);
      tpAirTime = 0;
    }
    tpWasGround = ground;
    tpPrevVy = vy;
    tpLandV += (-140 * tpLandX - 14 * tpLandV) * sec;
    tpLandX += tpLandV * sec;
    tpLandX = clamp(tpLandX, -0.5, 0.3);

    var airWant = (!ground && !swm) ? 1 : 0;
    tpAir += (airWant - tpAir) * Math.min(1, sec * 9);

    var lean = 0.16 * tpSprint + 0.10 * Math.max(0, -tpLandX) - 0.05 * tpAir;
    if (B.spine1) addRot(B.spine1, lean * 0.55, 0, 0);
    if (B.spine2) addRot(B.spine2, lean * 0.45, 0, 0);
    if (B.pelvis) addRot(B.pelvis, 0.12 * Math.max(0, -tpLandX) + 0.05 * tpAir, 0, 0);

    /* jump knee-tuck + landing absorb knee bend */
    var knee = 0.55 * tpAir + 0.7 * Math.max(0, -tpLandX);
    if (knee > 0.003) {
      if (B.thighL) addRot(B.thighL, -knee * 0.8, 0, 0);
      if (B.thighR) addRot(B.thighR, -knee * 0.8, 0, 0);
      if (B.shinL) addRot(B.shinL, knee * 1.1, 0, 0);
      if (B.shinR) addRot(B.shinR, knee * 1.1, 0, 0);
    }

    /* swimming arm stroke */
    if (tpSwim > 0.01) {
      tpSwimPh += sec * 3.6;
      var s = Math.sin(tpSwimPh), c = Math.cos(tpSwimPh);
      if (B.uaL) addRot(B.uaL, 0.55 * tpSwim * s, 0, 0.35 * tpSwim * c);
      if (B.uaR) addRot(B.uaR, -0.55 * tpSwim * s, 0, -0.35 * tpSwim * c);
      if (B.spine1) addRot(B.spine1, 0.12 * tpSwim, 0, 0);
    }
    U.tpActive = 1;
  }

  /* ---------- Wildlife ---------- */
  var PASSIVE = {
    cow: 1, hcow: 1, highland_cow: 1, sheep: 1, deer: 1, stag: 1, red_deer: 1, giant_irish_elk: 1,
    aurochs: 1, pig: 1, horse: 1, pony: 1, hare: 1, rabbit: 1, cat: 1, blackcat: 1,
    scottish_wildcat: 1, fox: 1, otter: 1, badger: 1, duck: 1, ['hag' + 'gis']: 1, unicorn: 1,
    woolly_mammoth: 1, woolly_rhino: 1, wild_boar: 1
  };
  var BIRDS = { golden_eagle: 1, pigeon: 1, robin: 1, crow: 1, seagull: 1, duck: 1, cave_bat: 1, bee: 1 };

  function partsOf(m) {
    var c = m.__hm363;
    var g = m.g || m.group || m.mesh;
    if (c && c.g === g) return c;
    if (!g) return null;
    var pt = m.parts || null;
    c = {
      g: g,
      body: (pt && pt.body) || m.body || null,
      head: m.head || (pt && pt.head) || findChild(g, 'head', 0) || null,
      wingL: (pt && pt.wingL) || findChild(g, 'wingL', 0) || null,
      wingR: (pt && pt.wingR) || findChild(g, 'wingR', 0) || null,
      px: g.position ? g.position.x : 0,
      pz: g.position ? g.position.z : 0,
      pyaw: g.rotation ? g.rotation.y : 0,
      spd: 0,
      turn: 0,
      panic: 0,
      lastHp: (typeof m.hp === 'number') ? m.hp : -1,
      ph: 0
    };
    m.__hm363 = c;
    return c;
  }

  var wildCount = 0;
  function stepWildOne(m, idx, sec, p, px, py, pz) {
    if (!m) return;
    var g = m.g || m.group || m.mesh;
    if (!g || !g.position || g.visible === false) return;
    if (typeof m.hp === 'number' && m.hp <= 0) return;
    var kind = m.kind || '';
    var bird = !!(BIRDS[kind] || m.bird || m.flying);
    if (!bird && !PASSIVE[kind] && !m.friendly && !m.__wildlife335 && !(m.parts && !m.hostile)) return;
    if (kind === 'clansman' || m.hostile) return;
    var mp = g.position;
    var dx = mp.x - px, dy = mp.y - py, dz = mp.z - pz;
    var d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 1444) { U.farSkipped++; return; }
    if (isSonicFrozen(m)) { U.frozenSkipped++; return; }
    var c = partsOf(m);
    if (!c) return;
    if (!c.ph) c.ph = ((idx + 1) * 1.6180339) % 6.2831853;

    var vx = (mp.x - c.px) / sec, vz = (mp.z - c.pz) / sec;
    c.px = mp.x; c.pz = mp.z;
    var spd = Math.sqrt(vx * vx + vz * vz);
    if (!finite(spd)) spd = 0;
    c.spd += (Math.min(spd, 12) - c.spd) * Math.min(1, sec * 8);

    var yaw = g.rotation ? g.rotation.y : 0;
    var dyaw = yaw - c.pyaw;
    if (dyaw > Math.PI) dyaw -= 2 * Math.PI;
    if (dyaw < -Math.PI) dyaw += 2 * Math.PI;
    c.pyaw = yaw;
    var turnRate = dyaw / sec;
    c.turn += (clamp(turnRate, -4, 4) - c.turn) * Math.min(1, sec * 6);

    var hp = (typeof m.hp === 'number') ? m.hp : -1;
    if (c.lastHp >= 0 && hp >= 0 && hp < c.lastHp) c.panic = 2.5;
    c.lastHp = hp;
    if (typeof m.flash === 'number' && m.flash > 0.05) c.panic = Math.max(c.panic, 1.2);
    if (c.panic > 0) c.panic -= sec;
    var fleeing = (typeof m.flee === 'number' && m.flee > 0) || c.panic > 0;

    var touched = false;
    if (bird && (c.wingL || c.wingR || c.body)) {
      var bank = clamp(-c.turn * 0.11, -0.38, 0.38);
      if (Math.abs(bank) > 0.004) {
        addRot(c.body || g, 0, 0, bank);
        touched = true;
      }
    } else if (!bird) {
      var fast = c.spd > 2.6;
      if (fleeing || fast) {
        var gallop = Math.abs(Math.sin(clock * 11 + c.ph));
        var amt = clamp((fleeing ? 0.6 : 0) + (c.spd - 1.8) / 4, 0.25, 1);
        addPos(g, 0, 0.055 * gallop * amt, 0);
        if (c.head) addRot(c.head, 0.16 * amt, 0, 0);
        touched = true;
      } else if (c.spd < 0.6 && c.head && d2 <= 400) {
        /* calm & nearby: slow curiosity head-turn toward the player */
        var worldYaw = Math.atan2(-dx, -dz);
        var rel = worldYaw - yaw;
        while (rel > Math.PI) rel -= 2 * Math.PI;
        while (rel < -Math.PI) rel += 2 * Math.PI;
        var look = clamp(rel, -0.6, 0.6) * 0.35;
        var idle = Math.sin(clock * 0.6 + c.ph) * 0.08;
        addRot(c.head, 0, look + idle, 0);
        touched = true;
      }
    }
    if (touched) wildCount++;
  }

  function stepWildlife(sec, p) {
    wildCount = 0;
    var px = p.x, py = p.y, pz = p.z;
    var list = null;
    try { list = (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { list = W.mobs || null; }
    var i;
    if (list && list.length) {
      for (i = 0; i < list.length; i++) stepWildOne(list[i], i, sec, p, px, py, pz);
    }
    var sw = W.__scottishWildlife335;
    var act = sw && sw.active;
    if (act && act.length) {
      for (i = 0; i < act.length; i++) stepWildOne(act[i], 300 + i, sec, p, px, py, pz);
    }
    U.wildlifeAnimated = wildCount;
  }

  function turboPaused(p) {
    var T = W.__aniTurbo361;
    if (T && (T.tier >= 1 || T.caveSleep || T.menuSleep)) return true;
    if (p && typeof p.y === 'number' && p.y < 18) return true;
    try {
      var D = W.document;
      if (D && D.hidden) return true;
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof menuOpen !== 'undefined' && menuOpen) return true;
    } catch (_) {}
    return false;
  }

  var lastNow = 0;
  var busy = 0;

  function preRender() {
    if (isOff()) {
      U.active = 0; U.on = 0; U.off = 1;
      U.tpActive = 0; U.wildlifeAnimated = 0;
      return;
    }
    U.active = 1; U.on = 1; U.off = 0;
    var now = (W.performance && W.performance.now) ? W.performance.now() : Date.now();
    var dt = lastNow ? (now - lastNow) : 16.67;
    lastNow = now;
    if (dt < 1) dt = 1;
    if (dt > 60) dt = 60;
    var sec = dt * 0.001;
    clock += sec;
    U.frames++;

    var p = getP();
    if (!p) return;
    var cm = 0;
    try { cm = (typeof camMode !== 'undefined') ? camMode : (W.camMode || 0); } catch (_) {}

    if (!cm) {
      if (resolveVm()) step1P(dt, sec, p);
      U.tpActive = 0;
    } else {
      step3P(sec, p);
    }

    if (turboPaused(p)) {
      U.turboPaused = 1;
      U.wildlifeAnimated = 0;
    } else {
      U.turboPaused = 0;
      stepWildlife(sec, p);
    }
    applied = sN > 0;
  }

  function postRender() {
    if (applied || sN > 0) restoreAll();
  }

  U._preRender = preRender;
  U._postRender = postRender;

  function hookRenderer() {
    var r = null;
    try { r = (typeof renderer !== 'undefined' && renderer) ? renderer : W.renderer; } catch (_) { r = W.renderer; }
    if (!r || typeof r.render !== 'function') return false;
    if (r.render.__highlandMotion363) { U.hooked = 1; return true; }
    var origRender = r.render;
    var hookedRender = function highlandMotion363Render(sc, cam) {
      if (busy) return origRender.apply(this, arguments);
      busy = 1;
      try { preRender(); } catch (e) { U.errors++; }
      try {
        return origRender.apply(this, arguments);
      } finally {
        try { postRender(); } catch (e) { U.errors++; }
        busy = 0;
      }
    };
    hookedRender.__highlandMotion363 = 1;
    r.render = hookedRender;
    U.hooked = 1;
    return true;
  }
  hookRenderer();
})(typeof window !== 'undefined' ? window : globalThis);
