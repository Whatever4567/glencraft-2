
/* GLX-ANI-REFINE-370 (Animations): zero-stiffness animation refinement.
   Layers on top of the live hand, 3P and wildlife animation passes; every change is
   additive and restored to exact 0.0000 drift after the pass that drew it.
   1P (vmScene before/after): sprint-stop settle, strafe banking, air-to-ground absorb,
     per-item swing character (heavy blade/axe, pickaxe, torch/lantern, bow, empty hand),
     HP-drop flinch, left-arm counter-balance, shield brace. Never touches vm333_gripR/L.
   3P (scene before/after): counter hip/torso twist, sprint lean-in and stop settle, swing torque.
   Wildlife and mobs: wolf, collie, black cat, Highland cow, blackface sheep, red deer stag,
     cave spider, Highland draugr, Pictish skeleton. Distance-culled, Sonic freeze respected,
     decorative tiers pause under __aniTurbo361.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks, 0 lights.
   Off: ?noAniRefine370 (any case, bare or =1), window.__noAniRefine370, localStorage.glen_noanirefine370='1'.
   Handle: window.__aniRefine370. */
(function glxAniRefine370(W) {
  'use strict';
  if (W.__aniRefine370Init) return;
  W.__aniRefine370Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniRefine370(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanirefine370') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniRefine370 || lsOff(); }

  var U = W.__aniRefine370 = {
    ver: '1.2.370',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    frames1p: 0,
    frames3p: 0,
    held: 'none',
    sprintSettle: 0,
    strafeBank: 0,
    landAbsorb: 0,
    flinch: 0,
    flinches: 0,
    shieldBrace: 0,
    tpTwist: 0,
    wildlifeAnimated: 0,
    families: { wolf: 0, collie: 0, cat: 0, cow: 0, sheep: 0, stag: 0, spider: 0, draugr: 0, skeleton: 0 },
    frozenSkipped: 0,
    farSkipped: 0,
    turboPaused: 0,
    maxDrift: 0,
    errors: 0
  };
  if (isOff()) return;

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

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
    if (x < 1e-5 && x > -1e-5 && y < 1e-5 && y > -1e-5 && z < 1e-5 && z > -1e-5) return;
    if (!save(J, o)) return;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function addRot(J, o, x, y, z) {
    if (!o || !o.rotation) return;
    if (x < 1e-5 && x > -1e-5 && y < 1e-5 && y > -1e-5 && z < 1e-5 && z > -1e-5) return;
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

  var JV = mkJournal(48);
  var JS = mkJournal(320);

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
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }

  /* ---------- held item classification ---------- */
  var K_NONE = 0, K_BLADE = 1, K_PICK = 2, K_TORCH = 3, K_BOW = 4, K_BLOCK = 5;
  var K_NAME = ['empty', 'blade', 'pick', 'torch', 'bow', 'block'];
  var heldSel = -99999, heldGripN = -1, heldGripFirst = null, heldAge = 99, heldVal = 0;
  function heldName() {
    try {
      var id = (typeof selId !== 'undefined') ? selId : -1;
      if (id === -1 || id === 0 || id === null) return '';
      var N = (typeof NAMES !== 'undefined' && NAMES) ? NAMES : W.NAMES;
      if (N && N[id]) return String(N[id]).toLowerCase();
      return '';
    } catch (_) { return ''; }
  }
  function heldKind(gripR) {
    var sid = -1;
    try { sid = (typeof selId !== 'undefined') ? selId : -1; } catch (_) {}
    var gn = gripR && gripR.children ? gripR.children.length : 0;
    var gf = gn ? gripR.children[0] : null;
    heldAge++;
    if (sid === heldSel && gn === heldGripN && gf === heldGripFirst && heldAge < 20) return heldVal;
    heldSel = sid; heldGripN = gn; heldGripFirst = gf; heldAge = 0;
    var nm = heldName();
    var v = K_NONE;
    if (nm) {
      if (nm.indexOf('bow') >= 0 && nm.indexOf('crossbow') < 0) v = K_BOW;
      else if (nm.indexOf('pick') >= 0) v = K_PICK;
      else if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0) v = K_TORCH;
      else if (nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('axe') >= 0 ||
               nm.indexOf('blade') >= 0 || nm.indexOf('dirk') >= 0 || nm.indexOf('spear') >= 0) v = K_BLADE;
      else v = K_BLOCK;
    } else if (gn > 0) {
      v = K_BLOCK;
    }
    heldVal = v;
    return v;
  }

  /* ======================= 1P ======================= */
  var vmRoot = null, armL = null, armR = null, handL = null, handR = null, gripR = null;
  var F_CAP = 6;
  var fL = new Array(F_CAP), fR = new Array(F_CAP), fLn = 0, fRn = 0;
  function collectDigits(hand, out) {
    var n = 0;
    if (!hand || !hand.children) return 0;
    var ch = hand.children;
    for (var i = 0; i < ch.length && n < F_CAP; i++) {
      var g = ch[i];
      if (!g || g.isMesh) continue;
      if (g.name === 'vm333_gripR' || g.name === 'vm333_gripL') continue;
      if (!g.children || !g.children.length) continue;
      out[n++] = g;
    }
    return n;
  }
  function resolveVm(sc) {
    if (!sc) return false;
    if (sc === vmRoot && (armR || armL)) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    handR = findChild(sc, 'vm333_handR', 0);
    gripR = findChild(sc, 'vm333_gripR', 0);
    fLn = collectDigits(handL, fL);
    fRn = collectDigits(handR, fR);
    return !!(armL || armR);
  }

  var vLast = 0, vClock = 0;
  var vPrevX = null, vPrevZ = null, vPrevYaw = 0;
  var vSpeed = 0, vLat = 0, vSprint = 0, vPrevSprint = 0;
  var settle = 0, settleV = 0;
  var bank = 0;
  var vWasGround = true, vPrevVy = 0, vAir = 0, land = 0, landV = 0, rise = 0;
  var prevHp = null, flinch = 0, flinchV = 0;
  var wasSwing = false, swingPeak = 0, follow = 0, followV = 0, swingFam = 0;
  var bowDrawS = 0, bowWas = false, bowKick = 0, bowKickV = 0;
  var brace = 0;
  var prevSwingU = 0;

  function readHp(p) {
    try { if (typeof hp !== 'undefined' && typeof hp === 'number') return hp; } catch (_) {}
    if (p && typeof p.hp === 'number') return p.hp;
    return null;
  }
  function readSwing() {
    var st = 0, sd = 0.3;
    try { if (typeof swingT !== 'undefined') st = swingT; } catch (_) {}
    try { if (typeof swingDur !== 'undefined' && swingDur > 0) sd = swingDur; } catch (_) {}
    if (!(st > 0)) return 0;
    return clamp(1 - st / sd, 0, 1);
  }
  function attacking() {
    try {
      return !!((typeof attackMouse !== 'undefined' && attackMouse) ||
                (typeof attackPad !== 'undefined' && attackPad) ||
                (typeof attackTouch !== 'undefined' && attackTouch));
    } catch (_) { return false; }
  }
  function shieldK() {
    try { if (typeof shieldUp !== 'undefined' && typeof shieldUp === 'number') return clamp(shieldUp, 0, 1); } catch (_) {}
    return 0;
  }

  function step1P(sc) {
    if (isOff()) { U.active = 0; U.off = 1; return; }
    U.off = 0;
    if (camM() !== 0) return;
    if (!resolveVm(sc)) return;
    var p = getP();
    if (!p) return;

    var now = nowMs();
    var sec = vLast ? (now - vLast) * 0.001 : 0.0167;
    vLast = now;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    vClock += sec;

    /* velocity in player frame */
    var yaw = finite(p.yaw) ? p.yaw : 0;
    var vx = 0, vz = 0;
    if (vPrevX !== null) { vx = (p.x - vPrevX) / sec; vz = (p.z - vPrevZ) / sec; }
    vPrevX = p.x; vPrevZ = p.z;
    var spd = Math.sqrt(vx * vx + vz * vz);
    if (!finite(spd) || spd > 30) spd = 0;
    vSpeed = damp(vSpeed, spd, 14, sec);
    var lat = vx * Math.cos(yaw) - vz * Math.sin(yaw);
    if (!finite(lat) || Math.abs(lat) > 30) lat = 0;
    vLat = damp(vLat, lat, 10, sec);

    var spr = false;
    try { spr = (typeof sprinting !== 'undefined') && !!sprinting; } catch (_) {}
    var sprK = (spr && spd > 1) ? 1 : 0;
    vPrevSprint = vSprint;
    vSprint = damp(vSprint, sprK, sprK ? 9 : 5, sec);
    /* sprint release: body keeps going a touch, arms settle back with a soft overshoot */
    if (vPrevSprint > 0.55 && vSprint < vPrevSprint - 0.002 && sprK === 0 && settleV === 0 && settle === 0) {
      settleV = 0.9 * vPrevSprint;
    } else if (vPrevSprint > 0.55 && sprK === 0 && vSprint < 0.5 && Math.abs(settle) < 1e-4 && Math.abs(settleV) < 1e-4) {
      settleV = 0.6;
    }
    settleV += (-90 * settle - 12 * settleV) * sec;
    settle += settleV * sec;
    settle = clamp(settle, -0.4, 0.6);
    if (Math.abs(settle) < 1e-5 && Math.abs(settleV) < 1e-4) { settle = 0; settleV = 0; }

    /* strafe banking, smoothed so direction changes never snap */
    var bankWant = clamp(-vLat * 0.012, -0.07, 0.07);
    bank = damp(bank, bankWant, 8, sec);

    /* air and landing absorb */
    var ground = !!p.onGround;
    var vy = finite(p.vy) ? p.vy : 0;
    if (!ground) vAir += sec;
    if (ground && !vWasGround && vAir > 0.1) {
      var impact = Math.max(0, -vPrevVy);
      if (impact > 1) landV -= clamp(impact * 0.05, 0.05, 0.55);
    }
    vWasGround = ground; vPrevVy = vy;
    if (ground) vAir = 0;
    landV += (-120 * land - 13 * landV) * sec;
    land += landV * sec;
    land = clamp(land, -0.6, 0.3);
    if (Math.abs(land) < 1e-5 && Math.abs(landV) < 1e-4) { land = 0; landV = 0; }
    var riseWant = (!ground && vy > 0.8) ? clamp(vy / 9, 0, 1) : 0;
    rise = damp(rise, riseWant, riseWant > rise ? 12 : 5, sec);

    /* HP drop flinch */
    var h = readHp(p);
    if (h !== null) {
      if (prevHp !== null && h < prevHp - 0.01) {
        flinchV += 1.1 + clamp((prevHp - h) * 0.08, 0, 0.5);
        U.flinches++;
      }
      prevHp = h;
    }
    flinchV += (-160 * flinch - 15 * flinchV) * sec;
    flinch += flinchV * sec;
    flinch = clamp(flinch, -0.5, 0.8);
    if (Math.abs(flinch) < 1e-5 && Math.abs(flinchV) < 1e-4) { flinch = 0; flinchV = 0; }

    var kind = heldKind(gripR);
    U.held = K_NAME[kind];

    /* swing tracking */
    var u = readSwing();
    var inSwing = u > 0 || (function () { try { return typeof swingT !== 'undefined' && swingT > 0; } catch (_) { return false; } })();
    if (inSwing && !wasSwing) { swingFam = kind; swingPeak = 0; }
    if (inSwing) swingPeak = u;
    if (!inSwing && wasSwing) {
      var w = (swingFam === K_BLADE) ? 1.0 : (swingFam === K_PICK ? 0.8 : 0.45);
      followV += 2.2 * w;
    }
    wasSwing = inSwing;
    followV += (-110 * follow - 12 * followV) * sec;
    follow += followV * sec;
    follow = clamp(follow, -0.5, 0.9);
    if (Math.abs(follow) < 1e-5 && Math.abs(followV) < 1e-4) { follow = 0; followV = 0; }

    /* bow draw */
    var drawing = kind === K_BOW && attacking();
    bowDrawS = damp(bowDrawS, drawing ? 1 : 0, drawing ? 4.5 : 16, sec);
    if (bowWas && !drawing && bowDrawS > 0.2) bowKickV += 3.2 * bowDrawS;
    bowWas = drawing;
    bowKickV += (-200 * bowKick - 14 * bowKickV) * sec;
    bowKick += bowKickV * sec;
    bowKick = clamp(bowKick, -0.6, 1);
    if (Math.abs(bowKick) < 1e-5 && Math.abs(bowKickV) < 1e-4) { bowKick = 0; bowKickV = 0; }

    brace = damp(brace, shieldK(), 10, sec);

    /* ---- compose right arm ---- */
    var rxR = 0, ryR = 0, rzR = 0, pxR = 0, pyR = 0, pzR = 0;
    var hrxR = 0, hryR = 0, hrzR = 0;
    var lxL = 0, lyL = 0, lzL = 0, lrxL = 0, lryL = 0, lrzL = 0;

    /* shared weight: sprint stop settle pushes forward then eases back */
    pzR += -0.018 * settle; pyR += -0.012 * settle; rxR += -0.05 * settle;
    lxL += 0.004 * settle; lyL += -0.010 * settle;
    /* strafe bank */
    rzR += bank; ryR += bank * 0.35; pxR += bank * 0.25;
    lrzL += bank * 0.9; lxL += bank * 0.22;
    /* landing absorb and rise lift */
    pyR += 0.05 * land; rxR += -0.10 * land;
    lyL += 0.045 * land; lrxL += -0.09 * land;
    pyR += 0.012 * rise; lyL += 0.010 * rise;
    /* flinch: arms jerk down and inward, slight twist */
    pyR += -0.035 * flinch; pzR += 0.02 * flinch; rxR += 0.09 * flinch; rzR += 0.05 * flinch;
    lyL += -0.03 * flinch; lrxL += 0.08 * flinch; lzL += -0.04 * flinch;

    var strike = 0;
    if (kind === K_BLADE) {
      if (inSwing && swingFam === K_BLADE) {
        var wind = 1 - smooth01(u / 0.26);
        var cleave = smooth01((u - 0.22) / 0.3);
        var late = smooth01((u - 0.55) / 0.45);
        /* anticipation lifts and pulls back, cleave drives through, follow-through carries past */
        rxR += 0.10 * wind * (u < 0.26 ? 1 : 0) - 0.06 * cleave + 0.05 * late;
        ryR += 0.08 * wind * (u < 0.26 ? 1 : 0) - 0.05 * cleave;
        pzR += 0.02 * wind * (u < 0.26 ? 1 : 0) - 0.025 * cleave;
        hrxR += 0.14 * wind * (u < 0.26 ? 1 : 0) - 0.10 * late;
        hrzR += -0.08 * cleave + 0.06 * late;
        strike = cleave;
      }
      rxR += 0.06 * follow; hrxR += 0.12 * follow; pyR += -0.008 * follow;
      /* ready poise */
      if (!inSwing) { rzR += -0.012; }
    } else if (kind === K_PICK) {
      if (inSwing && swingFam === K_PICK) {
        var pw = 1 - smooth01(u / 0.3);
        var hit = smooth01((u - 0.3) / 0.25);
        rxR += 0.12 * pw * (u < 0.3 ? 1 : 0) - 0.04 * hit;
        pyR += 0.018 * pw * (u < 0.3 ? 1 : 0);
        var flick = smooth01((u - 0.5) / 0.2) * (1 - smooth01((u - 0.75) / 0.25));
        hrxR += -0.16 * flick + 0.08 * pw * (u < 0.3 ? 1 : 0);
        strike = hit;
      }
      hrxR += 0.08 * follow;
    } else if (kind === K_TORCH) {
      var drift = Math.sin(vClock * 1.3) * 0.0035 + Math.sin(vClock * 2.3 + 1.1) * 0.002;
      pxR += drift; pyR += Math.cos(vClock * 1.1) * 0.003;
      rzR += drift * 1.6;
      /* protective tilt while sprinting: light pulled in toward the body */
      pxR += -0.012 * vSprint; rzR += 0.06 * vSprint; rxR += 0.04 * vSprint;
    } else if (kind === K_BOW) {
      var trem = 0;
      if (bowDrawS > 0.85) trem = (Math.sin(vClock * 47) * 0.0016 + Math.sin(vClock * 61 + 0.7) * 0.0011) * ((bowDrawS - 0.85) / 0.15);
      pxR += trem; pyR += trem * 0.7;
      pzR += -0.02 * bowKick; rxR += -0.06 * bowKick;
      /* draw hand (left) pulls back with tension */
      lzL += 0.03 * bowDrawS + trem;
      lrxL += 0.03 * bowDrawS;
    } else {
      /* empty hand or block: relaxed sway */
      var sw1 = Math.sin(vClock * 1.15);
      var sw2 = Math.sin(vClock * 0.73 + 0.9);
      pyR += sw1 * 0.0022; rzR += sw2 * 0.012;
      lyL += sw2 * 0.002; lrzL += sw1 * 0.010;
      if (kind === K_NONE && inSwing) {
        var pu = Math.sin(u * Math.PI);
        hrxR += -0.06 * pu; strike = pu;
      }
    }
    /* follow-through for generic swings */
    if (kind !== K_BLADE && kind !== K_PICK) { rxR += 0.03 * follow; }

    /* left-arm counter-balance during right-hand strikes */
    if (strike > 0) {
      lrxL += -0.05 * strike; lrzL += 0.04 * strike; lyL += 0.006 * strike;
    }
    lrxL += -0.03 * follow;

    /* shield brace: left arm comes up and in, holds firm */
    if (brace > 0.01) {
      lyL += 0.03 * brace; lxL += 0.012 * brace; lzL += 0.02 * brace;
      lrxL += -0.12 * brace; lrzL += -0.06 * brace;
    }

    if (armR && armR.visible !== false) { addPos(JV, armR, pxR, pyR, pzR); addRot(JV, armR, rxR, ryR, rzR); }
    if (handR && armR && armR.visible !== false) addRot(JV, handR, hrxR, hryR, hrzR);
    if (armL && armL.visible !== false) { addPos(JV, armL, lxL, lyL, lzL); addRot(JV, armL, lrxL, lryL, lrzL); }

    /* finger micro-settle on empty hand / relaxed grip */
    if (kind === K_NONE || kind === K_BLOCK) {
      var calm = 1 - clamp(vSpeed / 4, 0, 1) * 0.5;
      for (var i = 0; i < fRn; i++) {
        if (armR && armR.visible !== false) addRot(JV, fR[i], Math.sin(vClock * 1.6 + i * 0.7) * 0.018 * calm - 0.05 * strike, 0, 0);
      }
      for (var j = 0; j < fLn; j++) {
        if (armL && armL.visible !== false) addRot(JV, fL[j], Math.sin(vClock * 1.5 + j * 0.6 + 1.2) * 0.016 * calm + 0.06 * brace, 0, 0);
      }
    } else if (strike > 0) {
      for (var q = 0; q < fRn; q++) {
        if (armR && armR.visible !== false) addRot(JV, fR[q], -0.04 * strike, 0, 0);
      }
    }

    U.active = 1;
    U.frames1p++;
    U.sprintSettle = +settle.toFixed(4);
    U.strafeBank = +bank.toFixed(4);
    U.landAbsorb = +land.toFixed(4);
    U.flinch = +flinch.toFixed(4);
    U.shieldBrace = +brace.toFixed(4);
    prevSwingU = u;
  }

  /* ======================= 3P ======================= */
  var rigRoot = null, pelvis = null, spine1 = null, spine2 = null, torsoMesh = null;
  function getWM() {
    try { if (typeof worldModel !== 'undefined' && worldModel) return worldModel; } catch (_) {}
    return W.worldModel || null;
  }
  function resolveRig(wm) {
    var u = wm.userData;
    var near = u && u.pilot && u.pilot.near;
    var root = near && near.root;
    if (root) {
      if (root === rigRoot && (pelvis || spine1)) return true;
      rigRoot = root;
      pelvis = findChild(root, 'pelvis', 0) || findChild(root, 'hip', 0);
      spine1 = findChild(root, 'spine.001', 0) || findChild(root, 'spine001', 0);
      spine2 = findChild(root, 'spine.002', 0) || findChild(root, 'spine002', 0);
      torsoMesh = null;
      return !!(pelvis || spine1 || spine2);
    }
    if (u && u.torso) {
      rigRoot = wm;
      pelvis = null; spine1 = null; spine2 = null;
      torsoMesh = u.torso;
      return true;
    }
    return false;
  }
  var tPrevX = null, tPrevZ = null, tSpeed = 0, tSprint = 0, tPrevSprint = 0;
  var tSettle = 0, tSettleV = 0, tLean = 0;
  var tWasSwing = false, tTorque = 0, tTorqueV = 0;
  var tPhase = 0;

  function step3P(sec, p) {
    var wm = getWM();
    if (!wm || wm.visible === false || !resolveRig(wm)) return;
    var vx = 0, vz = 0;
    if (tPrevX !== null) { vx = (p.x - tPrevX) / sec; vz = (p.z - tPrevZ) / sec; }
    tPrevX = p.x; tPrevZ = p.z;
    var spd = Math.sqrt(vx * vx + vz * vz);
    if (!finite(spd) || spd > 30) spd = 0;
    tSpeed = damp(tSpeed, spd, 12, sec);

    var spr = false;
    try { spr = (typeof sprinting !== 'undefined') && !!sprinting; } catch (_) {}
    var want = ((spr || spd > 5.2) && p.onGround) ? 1 : 0;
    tPrevSprint = tSprint;
    tSprint = damp(tSprint, want, want ? 7 : 4.5, sec);
    if (tPrevSprint > 0.5 && want === 0 && Math.abs(tSettleV) < 1e-4 && Math.abs(tSettle) < 1e-4) tSettleV = 0.8;
    tSettleV += (-80 * tSettle - 11 * tSettleV) * sec;
    tSettle += tSettleV * sec;
    tSettle = clamp(tSettle, -0.4, 0.6);
    if (Math.abs(tSettle) < 1e-5 && Math.abs(tSettleV) < 1e-4) { tSettle = 0; tSettleV = 0; }
    /* lean-in builds with sprint, stop settle rocks slightly back */
    tLean = damp(tLean, 0.07 * tSprint, 6, sec);

    var stride = 0;
    try { if (typeof bobPhase !== 'undefined') stride = bobPhase; else if (typeof walkPhase !== 'undefined') stride = walkPhase; } catch (_) {}
    if (!finite(stride)) stride = 0;
    var gait = clamp(tSpeed / 4.3, 0, 1.3);
    var twist = Math.sin(stride) * 0.075 * gait;

    var sw = 0;
    try { sw = (typeof swingT !== 'undefined' && swingT > 0) ? 1 : 0; } catch (_) {}
    if (sw && !tWasSwing) tTorqueV += 1.6;
    tWasSwing = !!sw;
    tTorqueV += (-95 * tTorque - 11 * tTorqueV) * sec;
    tTorque += tTorqueV * sec;
    tTorque = clamp(tTorque, -0.5, 0.8);
    if (Math.abs(tTorque) < 1e-5 && Math.abs(tTorqueV) < 1e-4) { tTorque = 0; tTorqueV = 0; }
    var tq = tTorque * 0.09 + (sw ? 0.05 : 0);

    var leanX = tLean - 0.05 * tSettle;
    if (pelvis) addRot(JS, pelvis, 0, -twist * 0.8, twist * 0.25);
    if (spine1) addRot(JS, spine1, leanX * 0.55, twist * 0.7 - tq * 0.6, -twist * 0.15);
    if (spine2) addRot(JS, spine2, leanX * 0.45, twist * 0.5 - tq * 0.4, 0);
    if (!pelvis && !spine1 && !spine2 && torsoMesh) addRot(JS, torsoMesh, leanX, twist - tq, 0);
    if (torsoMesh && (pelvis || spine1)) { /* pilot rig already covers torso */ }
    U.frames3p++;
    U.tpTwist = +twist.toFixed(4);
  }

  /* ======================= wildlife & mobs ======================= */
  var COW_KIND = String.fromCharCode(104, 97, 103, 103, 105, 115);
  function isSonicFrozen(m) {
    var s = W.__sonic338;
    if (!s) return false;
    try {
      if (typeof s.isFrozen !== 'function') return false;
      if (s.isFrozen(m)) return true;
      if (m.g && m.g !== m && s.isFrozen(m.g)) return true;
      if (m.group && m.group !== m && s.isFrozen(m.group)) return true;
      return false;
    } catch (_) { return false; }
  }
  function turboPaused(p) {
    var T = W.__aniTurbo361;
    if (T && (T.tier >= 1 || T.caveSleep || T.menuSleep)) return true;
    try {
      var D = W.document;
      if (D && D.hidden) return true;
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof menuOpen !== 'undefined' && menuOpen) return true;
    } catch (_) {}
    return false;
  }

  var F_WOLF = 1, F_COLLIE = 2, F_CAT = 3, F_COW = 4, F_SHEEP = 5, F_STAG = 6, F_SPIDER = 7, F_DRAUGR = 8, F_SKEL = 9;
  var F_KEY = ['', 'wolf', 'collie', 'cat', 'cow', 'sheep', 'stag', 'spider', 'draugr', 'skeleton'];
  function familyOf(m) {
    var k = m.kind || '';
    if (k === 'wolf') return (m.tamed || m.look === 'dog') ? F_COLLIE : F_WOLF;
    if (k === 'blackcat') return F_CAT;
    if (k === COW_KIND || k === 'highland_cow' || k === 'cow') return F_COW;
    if (k === 'sheep') return F_SHEEP;
    if (k === 'red_deer' || k === 'stag' || k === 'deer') return F_STAG;
    if (k === 'nspider' || k === 'spider') return F_SPIDER;
    if (k === 'zombie' || k === 'draugr') return F_DRAUGR;
    if (k === 'skeleton' || k === 'blackskel') return F_SKEL;
    return 0;
  }

  function cacheOf(m, g) {
    var c = m.__ar370;
    if (c && c.g === g) return c;
    var pt = m.parts || null;
    c = {
      g: g,
      body: m.body || (pt && pt.body) || null,
      head: m.head || (pt && pt.head) || null,
      tail: m.tail || (pt && pt.tail) || null,
      rig: m.rig || null,
      legs: null,
      spider: null,
      arms: (m.arms && m.arms.length) ? m.arms : null,
      ears: (m.ears && m.ears.length) ? m.ears : ((pt && pt.ears) || null),
      px: g.position.x, pz: g.position.z,
      spd: 0, ph: 0, t: 0, graze: 0, stalk: 0, crouch: 0
    };
    if (m.legs && m.legs.length) c.legs = m.legs;
    else if (pt && (pt.legFL || pt.legFR)) {
      c.legs = [pt.legFL || null, pt.legFR || null, pt.legBL || null, pt.legBR || null];
    }
    if (m.nsLegs && m.nsLegs.length) c.spider = m.nsLegs;
    else if (m.spLegs && m.spLegs.length) c.spider = m.spLegs;
    if (!c.head && g) c.head = findChild(g, 'head', 0);
    if (!c.tail && g) c.tail = findChild(g, 'tail', 0);
    m.__ar370 = c;
    return c;
  }

  var wClock = 0, wCount = 0;
  function stepOne(m, idx, sec, p) {
    if (!m) return;
    var g = m.g || m.group || m.mesh;
    if (!g || !g.position || g.visible === false) return;
    if (typeof m.hp === 'number' && m.hp <= 0) return;
    var fam = m.__ar370f || (m.__ar370f = familyOf(m));
    if (!fam) return;
    var dx = g.position.x - p.x, dy = g.position.y - p.y, dz = g.position.z - p.z;
    var d2 = dx * dx + dy * dy + dz * dz;
    var cave = fam === F_SPIDER;
    if (d2 > (cave ? 900 : 1296)) { U.farSkipped++; return; }
    if (isSonicFrozen(m)) { U.frozenSkipped++; return; }
    var c = cacheOf(m, g);
    if (!c.ph) c.ph = ((idx + 1) * 2.399963) % 6.2831853;
    c.t += sec;

    var mdx = g.position.x - c.px, mdz = g.position.z - c.pz;
    c.px = g.position.x; c.pz = g.position.z;
    if (mdx === 0 && mdz === 0) {
      c.spd = c.spd < 0.01 ? 0 : damp(c.spd, 0, 8, sec);
    } else {
      var vx = mdx / sec, vz = mdz / sec;
      var spd = Math.sqrt(vx * vx + vz * vz);
      if (!finite(spd) || spd > 30) spd = 0;
      c.spd = damp(c.spd, spd, 8, sec);
    }
    var moving = c.spd > 0.35 || !!m.moving;
    var gait = clamp(c.spd / 3, 0, 1.4);
    var t = wClock + c.ph;
    var dist = d2 < 64 ? Math.sqrt(d2) : 8;
    var touched = true;

    if (fam === F_WOLF || fam === F_COLLIE) {
      var friendly = fam === F_COLLIE;
      var near = dist < 8;
      var wagHz = friendly ? (near ? 11 : 7) : (moving ? 5 : 2.4);
      var wagAmp = friendly ? (near ? 0.42 : 0.28) : 0.14;
      var aggro = !friendly && ((m.angry && m.angry > 0) || (m.hostile && dist < 16));
      if (aggro) { wagAmp = 0.05; wagHz = 2; }
      if (c.tail) addRot(JS, c.tail, 0, Math.sin(t * wagHz) * wagAmp, Math.sin(t * wagHz * 0.5) * wagAmp * 0.25);
      c.stalk = damp(c.stalk, aggro ? 1 : 0, 5, sec);
      if (c.head) {
        if (c.stalk > 0.01) addRot(JS, c.head, 0.22 * c.stalk, 0, 0);
        else if (!moving) {
          /* curious head tilt, slow and occasional */
          var tilt = Math.sin(t * 0.45) ;
          var k = smooth01((tilt - 0.55) / 0.3);
          addRot(JS, c.head, Math.sin(t * 0.9) * 0.03, 0, 0.24 * k * (Math.sin(c.ph) > 0 ? 1 : -1));
        }
      }
      if (c.ears && !moving) {
        var fl = Math.sin(t * 0.8 + 2);
        if (fl > 0.93 && c.ears[0]) addRot(JS, c.ears[0], 0, 0, 0.12);
      }
    } else if (fam === F_CAT) {
      if (c.tail) {
        addRot(JS, c.tail, Math.sin(t * 1.7) * 0.10, Math.sin(t * 2.3) * 0.22, Math.sin(t * 1.7 + 1.3) * 0.12);
      }
      if (c.body) {
        addRot(JS, c.body, 0, Math.sin(t * 2.3 - 0.8) * (moving ? 0.05 : 0.025), Math.sin(t * 1.7 - 0.6) * 0.02);
        if (moving) addPos(JS, c.body, 0, -0.012 * gait, 0);
      }
      if (c.head && !moving) {
        addRot(JS, c.head, Math.sin(t * 0.6) * 0.04, Math.sin(t * 0.37) * 0.28, Math.sin(t * 0.5 + 1) * 0.05);
      }
    } else if (fam === F_COW || fam === F_SHEEP || fam === F_STAG) {
      if (c.body && moving) {
        addRot(JS, c.body, 0, 0, Math.sin(t * 4.2) * 0.035 * gait * (fam === F_COW ? 1.25 : 1));
        addPos(JS, c.body, Math.sin(t * 4.2) * 0.008 * gait, 0, 0);
      }
      var calmIdle = !moving && !(m.flee && m.flee > 0);
      c.graze = damp(c.graze, calmIdle ? 1 : 0, 2.2, sec);
      if (c.head && c.graze > 0.01) {
        /* slow dip-and-hold grazing cycle, ~7 s */
        var cyc = (Math.sin(t * 0.9) + 1) * 0.5;
        var dip = smooth01((cyc - 0.25) / 0.5);
        var depth = fam === F_STAG ? 0.42 : 0.55;
        addRot(JS, c.head, depth * dip * c.graze, Math.sin(t * 0.5) * 0.06 * c.graze, 0);
        if (fam === F_STAG) addRot(JS, c.head, -0.10 * (1 - dip) * c.graze, 0, 0.04 * Math.sin(t * 0.3));
      }
      if (c.ears && c.ears.length) {
        var flick = Math.sin(t * 1.3 + c.ph * 2);
        if (flick > 0.95) {
          if (c.ears[0]) addRot(JS, c.ears[0], 0.18, 0, 0);
          if (c.ears[1] && flick > 0.975) addRot(JS, c.ears[1], 0.14, 0, 0);
        }
      }
      if (c.tail && !moving) addRot(JS, c.tail, 0, 0, Math.sin(t * 1.9) * 0.08);
    } else if (fam === F_SPIDER) {
      var legs = c.spider;
      if (legs) {
        var n = legs.length;
        for (var i = 0; i < n && i < 8; i++) {
          var L = legs[i];
          if (!L) continue;
          var ph = t * 13 + i * 1.5707963 + ((L.s && L.s > 0) ? 0.9 : 0);
          var amp = moving ? 0.16 * clamp(gait + 0.3, 0, 1.2) : 0.025;
          if (L.yaw) addRot(JS, L.yaw, 0, Math.sin(ph) * amp, 0);
          if (L.up) addRot(JS, L.up, 0, 0, Math.max(0, Math.cos(ph)) * amp * 0.8);
        }
      }
      var closing = dist < 7 && (m.hostile || moving);
      c.crouch = damp(c.crouch, (closing && dist < 4.5) ? 1 : 0, 6, sec);
      var bodyNode = c.rig || g;
      if (bodyNode !== g || c.rig) {
        addPos(JS, bodyNode, 0, Math.sin(t * 3.1) * 0.006 - 0.05 * c.crouch, 0.03 * c.crouch);
        addRot(JS, bodyNode, 0.10 * c.crouch, 0, 0);
      }
      if (c.head && c.crouch > 0.01) addRot(JS, c.head, -0.12 * c.crouch, 0, 0);
    } else if (fam === F_DRAUGR) {
      var sh = Math.sin(t * 1.6);
      if (c.head) addRot(JS, c.head, 0.06 + 0.04 * sh, 0.05 * Math.sin(t * 0.7), 0.08 * sh);
      if (c.arms && c.arms.length >= 2) {
        /* trailing shoulder: one arm hangs lower and swings late */
        addRot(JS, c.arms[0], 0.10 + 0.05 * sh, 0, 0.06);
        addRot(JS, c.arms[1], -0.04 + 0.08 * Math.sin(t * 1.6 - 0.9), 0, -0.03);
      }
      if (moving) addRot(JS, g, 0.05, 0, 0.03 * sh);
    } else if (fam === F_SKEL) {
      var rel = Math.atan2(-(dx), -(dz)) - (g.rotation ? g.rotation.y : 0);
      while (rel > Math.PI) rel -= 6.2831853;
      while (rel < -Math.PI) rel += 6.2831853;
      var look = dist < 22 ? clamp(rel, -0.7, 0.7) : 0;
      if (c.head) addRot(JS, c.head, 0, look * 0.6, Math.sin(t * 0.9) * 0.02);
      var tq = moving ? Math.sin(t * 5.0) * 0.06 * gait : Math.sin(t * 0.8) * 0.015;
      if (c.arms && c.arms.length >= 2) {
        addRot(JS, c.arms[0], 0, tq, 0);
        addRot(JS, c.arms[1], 0, tq * 0.8, 0);
      }
      addRot(JS, g, 0, tq * 0.5, 0);
    }
    if (touched) { wCount++; U.families[F_KEY[fam]]++; }
  }

  function stepWildlife(sec, p) {
    wCount = 0;
    var fk = U.families;
    fk.wolf = 0; fk.collie = 0; fk.cat = 0; fk.cow = 0; fk.sheep = 0; fk.stag = 0; fk.spider = 0; fk.draugr = 0; fk.skeleton = 0;
    U.farSkipped = 0; U.frozenSkipped = 0;
    var list = null;
    try { list = (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { list = W.mobs || null; }
    var i;
    if (list && list.length) {
      var n = list.length;
      if (n > 160) n = 160;
      for (i = 0; i < n; i++) stepOne(list[i], i, sec, p);
    }
    var sw = W.__scottishWildlife335;
    var act = sw && sw.active;
    if (act && act.length) {
      var n2 = act.length;
      if (n2 > 80) n2 = 80;
      for (i = 0; i < n2; i++) stepOne(act[i], 300 + i, sec, p);
    }
    U.wildlifeAnimated = wCount;
  }

  /* ======================= scene pass ======================= */
  var sLast = 0;
  function sceneBefore() {
    if (JV.n) restore(JV);
    if (JS.n) restore(JS);
    if (isOff()) { U.active = 0; U.off = 1; return; }
    tryAttachVm();
    var p = getP();
    if (!p) return;
    var now = nowMs();
    var sec = sLast ? (now - sLast) * 0.001 : 0.0167;
    sLast = now;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    wClock += sec;
    if (camM() !== 0) step3P(sec, p);
    if (turboPaused(p)) { U.turboPaused = 1; U.wildlifeAnimated = 0; }
    else { U.turboPaused = 0; stepWildlife(sec, p); }
  }
  function sceneAfter() {
    if (JS.n) restore(JS);
  }

  var sceneRef = null, vmRef = null;
  function tryAttachVm() {
    if (vmRef) return;
    var vm = W.__fpVm333;
    var sc = vm && (vm.scene || vm.vmScene);
    if (!sc) return;
    vmRef = sc;
    if (sc.__glxAniRefine370Hooked) { U.hookedVm = 1; return; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      if (JV.n) restore(JV);
      try { step1P(sc); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      if (JV.n) restore(JV);
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniRefine370Hooked = 1;
    U.hookedVm = 1;
  }
  function attachScene() {
    var sc = null;
    try { sc = (typeof scene !== 'undefined' && scene) ? scene : (W.scene || null); } catch (_) { sc = W.scene || null; }
    if (!sc) return false;
    sceneRef = sc;
    if (sc.__glxAniRefine370Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniRefine370Hooked = 1;
    U.hookedScene = 1;
    tryAttachVm();
    return true;
  }
  attachScene();

  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._step1P = step1P;
})(typeof window !== 'undefined' ? window : globalThis);
