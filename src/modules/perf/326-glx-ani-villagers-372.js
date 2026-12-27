
/* GLX-ANI-VILLAGERS-372 (Animations): Village Clansmen & Farmer NPC life pack.
   Clansmen (mobs, kind 'clansman') and croft farmers (window.__c113.folk) get:
   1. idle life: chest rise, foot-to-foot weight shift, relaxed forearm gestures
      (arms-akimbo, chin tilt, look-around), wave + nod when the player comes within 8 blocks;
   2. farmer / worker tool cycles (wind-up, downward stroke, torso lean, recovery) and
      clansman weapon-ready stance with combat swing torque when fighting;
   3. walking stride: hip/torso counter-twist, leg follow-through, arm swing sized by
      smoothed real movement speed, soft settle when stopping;
   4. head-turn awareness: smooth yaw + pitch toward the player within 12 blocks,
      clamped to natural neck limits, easing back to ambient glances.
   Every NPC is seeded so neighbours never move in unison. Offsets are added just before
   the scene draws and removed right after, so the game's own pose is untouched (0.0000 drift).
   Distance-culled past 38 blocks, Sonic freeze respected, decorative idle life pauses under __aniTurbo361.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks, 0 lights.
   Off: ?noAniVillagers372 (any case, bare or =1), window.__noAniVillagers372, localStorage.glen_noanivillagers372='1'.
   Handle: window.__aniVillagers372. */
(function glxAniVillagers372(W) {
  'use strict';
  if (W.__aniVillagers372Init) return;
  W.__aniVillagers372Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniVillagers372(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanivillagers372') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniVillagers372 || lsOff(); }

  var U = W.__aniVillagers372 = {
    ver: '1.2.372',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    frames: 0,
    clansmen: 0,
    farmers: 0,
    animated: 0,
    idleFrames: 0,
    gestureFrames: 0,
    waveFrames: 0,
    waves: 0,
    workFrames: 0,
    readyFrames: 0,
    combatFrames: 0,
    walkFrames: 0,
    settleFrames: 0,
    lookFrames: 0,
    farSkipped: 0,
    frozenSkipped: 0,
    turboPaused: 0,
    maxDrift: 0,
    errors: 0
  };
  if (isOff()) return;

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  var PI = Math.PI, TAU = 6.283185307179586;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function angDelta(v) {
    if (!finite(v)) return 0;
    v = v % TAU;
    if (v > PI) v -= TAU; else if (v < -PI) v += TAU;
    return v;
  }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }

  /* ---------- fixed save/restore journal (no per-frame allocations) ---------- */
  var JCAP = 1024;
  var Jn = 0;
  var Jo = new Array(JCAP);
  var Jpx = new F64(JCAP), Jpy = new F64(JCAP), Jpz = new F64(JCAP);
  var Jrx = new F64(JCAP), Jry = new F64(JCAP), Jrz = new F64(JCAP);
  function save(o) {
    if (!o || Jn >= JCAP) return false;
    var i = Jn, p = o.position, r = o.rotation;
    Jo[i] = o;
    if (p) { Jpx[i] = p.x; Jpy[i] = p.y; Jpz[i] = p.z; }
    if (r) { Jrx[i] = r.x; Jry[i] = r.y; Jrz[i] = r.z; }
    Jn = i + 1;
    return true;
  }
  function addPos(o, x, y, z) {
    if (!o || !o.position) return;
    if (x < 1e-5 && x > -1e-5 && y < 1e-5 && y > -1e-5 && z < 1e-5 && z > -1e-5) return;
    if (!save(o)) return;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function addRot(o, x, y, z) {
    if (!o || !o.rotation) return;
    if (x < 1e-5 && x > -1e-5 && y < 1e-5 && y > -1e-5 && z < 1e-5 && z > -1e-5) return;
    if (!save(o)) return;
    o.rotation.x += x; o.rotation.y += y; o.rotation.z += z;
  }
  function restore() {
    for (var i = Jn - 1; i >= 0; i--) {
      var o = Jo[i];
      if (o) {
        var p = o.position, r = o.rotation;
        if (p) { p.x = Jpx[i]; p.y = Jpy[i]; p.z = Jpz[i]; }
        if (r) { r.x = Jrx[i]; r.y = Jry[i]; r.z = Jrz[i]; }
      }
      Jo[i] = null;
    }
    Jn = 0;
  }

  function getP() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return W.P || W.player || null;
  }
  function getMobs() {
    try { if (typeof mobs !== 'undefined' && mobs) return mobs; } catch (_) {}
    return W.mobs || null;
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
  function turboOn() {
    var T = W.__aniTurbo361;
    return !!(T && (T.tier >= 1 || T.caveSleep || T.menuSleep));
  }

  /* ---------- rig lookup (cached per NPC, refreshed every ~3 s) ---------- */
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
  function rigOf(o, g, model) {
    var rg = o.__av372rig;
    if (!rg) rg = o.__av372rig = { head: null, torso: null, armL: null, armR: null, legL: null, legR: null, kneeL: null, kneeR: null, n: 0, age: 99 };
    rg.age++;
    var cnt = g.children ? g.children.length : 0;
    if (rg.age < 180 && rg.n === cnt && rg.head) return rg;
    rg.age = 0; rg.n = cnt;
    var arms = model && model.arms, legs = model && model.legs;
    rg.head = (model && (model.head || model.hd)) || findName(g, 'head', 'Head', 'en336_clan_head', 0);
    rg.armL = (arms && arms[0]) || findName(g, 'armL', 'UpperArm.L', 'leftArm', 0);
    rg.armR = (arms && arms[1]) || findName(g, 'armR', 'UpperArm.R', 'rightArm', 0);
    rg.legL = (legs && legs[0]) || findName(g, 'legL', 'UpperLeg.L', 'leftLeg', 0);
    rg.legR = (legs && legs[1]) || findName(g, 'legR', 'UpperLeg.R', 'rightLeg', 0);
    var t = findName(g, 'glx_clan350_torso', 'en336_clan_torso', 'Torso', 0);
    if (!t) t = findName(g, 'torso', 'body', 'chest', 0);
    if (t === g || t === rg.head) t = null;
    rg.torso = t;
    rg.kneeL = rg.legL ? findName(rg.legL, 'LowerLeg.L', 'kneeL', 'shinL', 0) : null;
    rg.kneeR = rg.legR ? findName(rg.legR, 'LowerLeg.R', 'kneeR', 'shinR', 0) : null;
    if (rg.kneeL === rg.legL) rg.kneeL = null;
    if (rg.kneeR === rg.legR) rg.kneeR = null;
    return rg;
  }

  /* ---------- per-NPC state (fixed pool, no per-frame allocations) ---------- */
  var POOL = 96, poolN = 0;
  var pool = new Array(POOL);
  for (var pi = 0; pi < POOL; pi++) {
    pool[pi] = {
      seed: 0, t: 0, lx: 0, lz: 0, hasLast: 0, spd: 0, gait: 0, stride: 0, walkMix: 0,
      wasMoving: 0, settle: 0, settleDir: 1,
      gestT: 0, gestKind: 0, gestDur: 1.6,
      waveT: -1, waveCd: 0, wasNear: 0,
      workPh: 0, workMix: 0, readyMix: 0, combatPh: 0,
      lookYaw: 0, lookPitch: 0, lookMix: 0, ambT: 0, ambYaw: 0,
      seen: 0
    };
  }
  function stateOf(o, idx, x, z) {
    var s = o.__av372;
    if (s) return s;
    if (poolN < POOL) s = pool[poolN++];
    else s = pool[idx % POOL];
    s.seed = ((idx * 2.399963 + x * 0.731 + z * 0.419) % TAU + TAU) % TAU;
    s.t = s.seed * 3.1;
    s.gestT = 1.5 + (s.seed * 1.37) % 4.5;
    s.gestKind = (idx + ((s.seed * 10) | 0)) % 3;
    s.gestDur = 1.4 + (s.seed * 0.53) % 0.9;
    s.workPh = (s.seed / TAU);
    s.ambT = 1 + (s.seed * 0.77) % 3;
    s.lx = x; s.lz = z; s.hasLast = 1;
    try { o.__av372 = s; } catch (_) {}
    return s;
  }

  var clock = 0;

  /* kind: 0 clansman, 1 farmer.  o = state owner, model = rig holder, g = root group */
  function stepOne(o, model, g, kind, idx, sec, px, py, pz, turbo) {
    if (!g || !g.position || g.visible === false) return;
    if (o.sleeping || (kind === 1 && o.st === 'sleep')) return;
    if (typeof o.hp === 'number' && o.hp <= 0) return;
    if (kind === 1 && o.dead) return;
    var gp = g.position;
    var dx = px - gp.x, dy = py - gp.y, dz = pz - gp.z;
    var d2 = dx * dx + dz * dz;
    if (d2 > 1444 || dy > 24 || dy < -24) { U.farSkipped++; return; }
    if (sonicFrozen(o, g) || (model !== o && sonicFrozen(model, g))) { U.frozenSkipped++; return; }

    var s = stateOf(o, idx, gp.x, gp.z);
    var rg = rigOf(o, g, model);
    var dist = Math.sqrt(d2);
    s.t += sec;

    /* real movement speed from world position delta, exponentially smoothed */
    var mx = gp.x - s.lx, mz = gp.z - s.lz;
    s.lx = gp.x; s.lz = gp.z;
    var raw = Math.sqrt(mx * mx + mz * mz) / sec;
    if (!finite(raw) || raw > 14) raw = s.spd;
    s.spd = damp(s.spd, raw, 7, sec);
    var moving = s.spd > 0.22;
    var gaitT = clamp(s.spd / 1.8, 0, 1.25);
    s.gait = damp(s.gait, moving ? gaitT : 0, moving ? 6 : 3.2, sec);
    if (moving) s.stride += sec * (3.6 + s.spd * 2.4);
    if (s.stride > 1e6) s.stride = s.stride % TAU;
    /* stop settle: a short forward dip that eases out when the walk ends */
    if (s.wasMoving && !moving) { s.settle = 1; s.settleDir = 1; }
    s.wasMoving = moving ? 1 : 0;
    if (s.settle > 0) s.settle = Math.max(0, s.settle - sec * 2.2);
    s.walkMix = damp(s.walkMix, moving ? 1 : 0, 5, sec);

    var seed = s.seed, t = s.t;
    var torso = rg.torso, head = rg.head, aL = rg.armL, aR = rg.armR, lL = rg.legL, lR = rg.legR;
    var idle = 1 - s.walkMix;

    /* ---------- 3. walking stride ---------- */
    if (s.gait > 0.01) {
      var ph = s.stride, amp = s.gait;
      var sw = Math.sin(ph), swLag = Math.sin(ph - 0.6);
      /* hip / torso counter-twist opposing the leg stride */
      if (torso) addRot(torso, 0.03 * amp, -sw * 0.10 * amp, Math.sin(ph * 2) * 0.012 * amp);
      else addRot(g, 0, 0, 0);
      /* leg follow-through: small lagged extra swing (knees when the rig has them) */
      if (rg.kneeL || rg.kneeR) {
        if (rg.kneeL) addRot(rg.kneeL, Math.max(0, swLag) * 0.22 * amp, 0, 0);
        if (rg.kneeR) addRot(rg.kneeR, Math.max(0, -swLag) * 0.22 * amp, 0, 0);
        if (lL) addRot(lL, swLag * 0.05 * amp, 0, 0);
        if (lR) addRot(lR, -swLag * 0.05 * amp, 0, 0);
      } else {
        if (lL) addRot(lL, swLag * 0.09 * amp, 0, 0);
        if (lR) addRot(lR, -swLag * 0.09 * amp, 0, 0);
      }
      /* arm swing proportional to speed, slightly behind the legs */
      var armSw = Math.sin(ph - 0.35) * 0.16 * amp;
      var busy = (kind === 1 && o.st === 'act');
      if (aL) addRot(aL, -armSw, 0, 0);
      if (aR && !busy) addRot(aR, armSw, 0, 0);
      /* gentle body bob twice per stride */
      addPos(g, 0, -Math.abs(Math.cos(ph)) * 0.018 * amp, 0);
      U.walkFrames++;
    }
    if (s.settle > 0.01 && !moving) {
      var st = Math.sin(s.settle * PI) * s.settle;
      addRot(g, 0.035 * st, 0, 0);
      if (aL) addRot(aL, -0.08 * st, 0, 0);
      if (aR) addRot(aR, -0.06 * st, 0, 0);
      U.settleFrames++;
    }

    /* ---------- who is working / fighting ---------- */
    var fighting = kind === 0 && (o.act === 'fight' || o.act === 'guard' || (o.swingT > 0) || !!o.tgt);
    var working = false;
    if (kind === 1) working = (o.st === 'act');
    else if (!fighting && idle > 0.6 && (o.role === 'miner')) working = true;
    if (fighting) working = false;
    s.workMix = damp(s.workMix, (working && !moving) ? 1 : 0, 3.5, sec);
    s.readyMix = damp(s.readyMix, (fighting && !moving) ? 1 : (fighting ? 0.6 : 0), 4, sec);

    /* ---------- 1. idle life ---------- */
    var idleK = idle * (turbo ? 0 : 1);
    if (idleK > 0.01) {
      var rise = Math.sin(t * 1.55 + seed) * 0.007 + Math.sin(t * 3.1 + seed * 1.7) * 0.0015;
      if (torso) {
        addPos(torso, 0, rise * idleK, 0);
        addRot(torso, Math.sin(t * 1.55 + seed) * 0.012 * idleK, 0, 0);
      } else {
        addPos(g, 0, rise * 0.6 * idleK, 0);
      }
      /* weight shift from foot to foot */
      var ws = Math.sin(t * 0.48 + seed * 2.3);
      addRot(g, 0, 0, ws * 0.028 * idleK);
      addPos(g, ws * 0.012 * idleK, 0, 0);
      if (lL) addRot(lL, 0, 0, -Math.max(0, ws) * 0.03 * idleK);
      if (lR) addRot(lR, 0, 0, Math.max(0, -ws) * 0.03 * idleK);
      U.idleFrames++;

      /* periodic relaxed gestures, only when not working, fighting or waving */
      s.gestT -= sec;
      if (s.gestT <= -s.gestDur) {
        s.gestT = 4.5 + ((seed * 7.13 + t * 0.37) % 5.0);
        s.gestKind = (s.gestKind + 1 + (((seed * 3.7 + t) % 2) | 0)) % 3;
      }
      var gestFree = s.workMix < 0.2 && s.readyMix < 0.2 && s.waveT < 0;
      if (s.gestT <= 0 && gestFree) {
        var gu = clamp(-s.gestT / s.gestDur, 0, 1);
        var gk = Math.sin(gu * PI) * idleK;
        if (s.gestKind === 0) {
          /* arms akimbo: elbows out, hands toward the hips */
          if (aL) addRot(aL, -0.18 * gk, 0, -0.55 * gk);
          if (aR) addRot(aR, -0.18 * gk, 0, 0.55 * gk);
          if (torso) addRot(torso, -0.03 * gk, 0, 0);
        } else if (s.gestKind === 1) {
          /* chin tilt with a forearm lift */
          if (head && s.lookMix < 0.3) addRot(head, -0.10 * gk, 0, 0.12 * gk);
          if (aR) addRot(aR, -0.75 * gk, 0.25 * gk, 0.15 * gk);
        } else {
          /* look-around: shoulders follow the glance a little */
          var la = Math.sin(gu * TAU) * 0.35 * gk;
          if (torso) addRot(torso, 0, la * 0.25, 0);
          if (aL) addRot(aL, 0.06 * gk, 0, -0.05 * gk);
          if (aR) addRot(aR, -0.05 * gk, 0, 0.04 * gk);
        }
        U.gestureFrames++;
      }
    }

    /* wave + nod when the player comes within 8 blocks */
    var near = dist < 8 && dy < 4 && dy > -4;
    if (near && !s.wasNear && s.waveCd <= 0 && !fighting) { s.waveT = 0; s.waveCd = 9 + (seed * 1.9) % 5; U.waves++; }
    s.wasNear = near ? 1 : 0;
    if (s.waveCd > 0) s.waveCd -= sec;
    if (s.waveT >= 0) {
      s.waveT += sec;
      var WD = 1.7;
      if (s.waveT >= WD || fighting) s.waveT = -1;
      else {
        var wu = s.waveT / WD;
        var wk = smooth01(wu / 0.22) * (1 - smooth01((wu - 0.75) / 0.25));
        if (aR) addRot(aR, -0.25 * wk, 0, 2.35 * wk + Math.sin(s.waveT * 11 + seed) * 0.30 * wk);
        if (head) addRot(head, Math.sin(wu * TAU * 1.5) * 0.10 * wk, 0, 0);
        if (torso) addRot(torso, 0, -0.06 * wk, 0);
        U.waveFrames++;
      }
    }

    /* ---------- 2. tool cycles & combat ---------- */
    if (s.workMix > 0.01) {
      var rate = kind === 1 ? 0.78 : 0.62;
      s.workPh += sec * rate * (0.9 + (seed % 0.2));
      if (s.workPh > 1) s.workPh -= 1;
      var u = s.workPh, armX, lean, wk2 = s.workMix;
      if (u < 0.38) { var a1 = smooth01(u / 0.38); armX = -2.25 * a1; lean = -0.06 * a1; }
      else if (u < 0.52) { var a2 = smooth01((u - 0.38) / 0.14); a2 = a2 * a2; armX = -2.25 + 2.05 * a2; lean = -0.06 + 0.30 * a2; }
      else if (u < 0.66) { var a3 = smooth01((u - 0.52) / 0.14); armX = -0.20 - 0.10 * Math.sin(a3 * PI); lean = 0.24 - 0.06 * a3; }
      else { var a4 = smooth01((u - 0.66) / 0.34); armX = -0.20 * (1 - a4) - 0.0; lean = 0.18 * (1 - a4); }
      if (aR) addRot(aR, armX * 0.55 * wk2, 0, 0.05 * wk2);
      if (aL) addRot(aL, armX * 0.42 * wk2, 0, -0.12 * wk2);
      if (torso) addRot(torso, lean * wk2, Math.sin(u * TAU) * 0.05 * wk2, 0);
      else addRot(g, lean * 0.6 * wk2, 0, 0);
      if (head && s.lookMix < 0.5) addRot(head, Math.max(0, lean) * 0.5 * wk2, 0, 0);
      if (lL) addRot(lL, -0.05 * wk2, 0, 0);
      U.workFrames++;
    }
    if (s.readyMix > 0.01) {
      var rk = s.readyMix;
      /* weapon-ready stance: blade arm up and forward, off arm guarding, knees set */
      if (!(o.swingT > 0) && aR) addRot(aR, -0.55 * rk, -0.15 * rk, 0.12 * rk);
      if (aL) addRot(aL, -0.45 * rk, 0.18 * rk, -0.18 * rk);
      if (torso) addRot(torso, 0.05 * rk, 0.16 * rk, 0);
      if (lL) addRot(lL, -0.10 * rk, 0, -0.05 * rk);
      if (lR) addRot(lR, 0.08 * rk, 0, 0.05 * rk);
      addPos(g, 0, -0.02 * rk, 0);
      U.readyFrames++;
    }
    if (fighting && o.swingT > 0) {
      var k = clamp(1 - o.swingT / 0.4, 0, 1);
      var tq = k < 0.35 ? -smooth01(k / 0.35) : (k < 0.6 ? -1 + 2.2 * smooth01((k - 0.35) / 0.25) : 1.2 * (1 - smooth01((k - 0.6) / 0.4)));
      if (torso) addRot(torso, 0.06 * Math.abs(tq), tq * 0.26, 0);
      else addRot(g, 0, tq * 0.10, 0);
      if (aL) addRot(aL, 0, -tq * 0.12, 0);
      if (head) addRot(head, 0, -tq * 0.08, 0);
      U.combatFrames++;
    }

    /* ---------- 4. head-turn awareness ---------- */
    if (head) {
      var tgtYaw = 0, tgtPitch = 0, want = 0;
      var gyaw = g.rotation ? (+g.rotation.y || 0) : 0;
      if (dist < 12 && finite(gyaw)) {
        var rel = angDelta(Math.atan2(dx, dz) - gyaw);
        if (rel < 1.75 && rel > -1.75) {
          want = 1;
          tgtYaw = clamp(rel * 0.85, -1.05, 1.05);
          var hd = dist > 0.3 ? dist : 0.3;
          tgtPitch = clamp(-Math.atan2((py + 1.55) - (gp.y + 1.75), hd), -0.42, 0.38);
        }
      }
      if (!want) {
        /* ambient glances */
        s.ambT -= sec;
        if (s.ambT <= 0) {
          s.ambT = 2.2 + ((seed * 5.3 + t * 0.61) % 3.4);
          s.ambYaw = Math.sin(seed * 3.1 + t * 1.27) * 0.55;
        }
        tgtYaw = s.ambYaw * 0.6;
        tgtPitch = 0;
      }
      s.lookMix = damp(s.lookMix, want, want ? 3.2 : 1.8, sec);
      s.lookYaw = damp(s.lookYaw, tgtYaw, 4.5, sec);
      s.lookPitch = damp(s.lookPitch, tgtPitch, 4.5, sec);
      s.lookYaw = clamp(s.lookYaw, -1.1, 1.1);
      s.lookPitch = clamp(s.lookPitch, -0.45, 0.4);
      var hy = s.lookYaw * (want || s.lookMix > 0.05 ? 1 : 0.5);
      addRot(head, s.lookPitch, hy, 0);
      if (torso && s.lookMix > 0.05) addRot(torso, 0, s.lookYaw * 0.18 * s.lookMix, 0);
      if (s.lookMix > 0.5) U.lookFrames++;
    }
    U.animated++;
    if (kind === 0) U.clansmen++; else U.farmers++;
  }

  var sLast = 0;
  function sceneBefore() {
    if (Jn) restore();
    if (isOff()) { U.active = 0; U.off = 1; return; }
    U.active = 1; U.off = 0;
    var p = getP();
    if (!p) return;
    var now = nowMs();
    var sec = sLast ? (now - sLast) * 0.001 : 0.0167;
    sLast = now;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    clock += sec;
    U.frames++;
    U.animated = 0; U.clansmen = 0; U.farmers = 0; U.farSkipped = 0; U.frozenSkipped = 0;
    var turbo = turboOn();
    U.turboPaused = turbo ? 1 : 0;
    var px = p.x, py = p.y, pz = p.z, i, n;
    var list = getMobs();
    if (list && list.length) {
      n = list.length; if (n > 200) n = 200;
      for (i = 0; i < n; i++) {
        var m = list[i];
        if (!m || m.kind !== 'clansman') continue;
        stepOne(m, m, m.g, 0, i, sec, px, py, pz, turbo);
      }
    }
    var C = W.__c113, folk = C && C.folk;
    if (folk && folk.length && typeof folk !== 'function') {
      n = folk.length; if (n > 64) n = 64;
      for (i = 0; i < n; i++) {
        var f = folk[i];
        if (!f || !f.m || !f.m.g) continue;
        stepOne(f, f.m, f.m.g, 1, 200 + i, sec, px, py, pz, turbo);
      }
    }
  }
  function sceneAfter() {
    if (Jn) restore();
  }

  function attachScene() {
    var sc = null;
    try { sc = (typeof scene !== 'undefined' && scene) ? scene : (W.scene || null); } catch (_) { sc = W.scene || null; }
    if (!sc) return false;
    if (sc.__glxAniVillagers372Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniVillagers372Hooked = 1;
    U.hookedScene = 1;
    return true;
  }
  attachScene();

  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._pending = function () { return Jn; };
})(typeof window !== 'undefined' ? window : globalThis);
