
/* GLX-ANI-PERFECTION-349 (Animations): 60fps Jump/Landing Arm Weight + Sprint Momentum +
   Night UFO & VoidClad Battle Drone Living Hover/Scan + Clansmen Live Talking Body Language.
   1) 1P arms (vm333_armR / vm333_armL only, vm333_gripR never written): jump takeoff lag dip
      (<= 0.012 vertical, <= 0.045 rad pitch), landing cushion spring scaled by fall speed that
      settles in ~220ms, sprint momentum dip, whisper turn/strafe inertia sway (<= 0.03 rad).
   2) Night UFO (glx_night_ufo / ufo_hull): eerie banking hover-tilt + slow hover bob.
      VoidClad bronze battle drones (glx_voidclad_drone / drone_dome_pivot) within 48 blocks:
      precision optic scan twitch + hover bob. Safe no-op when none are spawned.
   3) Clansmen talking body language: listens to glx:clansman-voice, non-destructively observes
      window.__c100.voice, and proximity chat (player within 6 blocks in front). Smooth
      turn-to-face, rhythmic head nod + forearm gesture phrasing, and pointing at an overhead
      Night UFO or nearby hostile (warn/rally) while glancing back at the player. 22-block
      cutoff, sleeping clansmen untouched, Sonic-frozen clansmen still animate.
   Every offset is applied in onBeforeRender and restored exactly in onAfterRender (0.0000 drift).
   Off-switch: ?noAniPerfection349=1 or window.__noAniPerfection349 = true.
   Telemetry: window.__aniPerfection349. Zero extra rAF, zero per-frame allocations, zero eval. */
(function glxAniPerfection349(W) {
  'use strict';
  if (W.__aniPerfection349Init) return;
  W.__aniPerfection349Init = 1;

  var qs = ''; try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false; try { offQ = /[?&]noAniPerfection349=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noAniPerfection349 = true;

  var U = W.__aniPerfection349 = {
    ver: '1.2.349', on: offQ ? 0 : 1, ticks: 0, exits: 0,
    fpHooked: 0, armFrames: 0, takeoffs: 0, landings: 0, maxArmDy: 0, maxArmPitch: 0, maxArmSway: 0,
    ufoFound: 0, ufoFrames: 0, dronesFound: 0, droneFrames: 0,
    clansWrapped: 0, clanFrames: 0, voiceHooked: 0, voiceEvents: 0, talks: 0, proxTalks: 0,
    turnFrames: 0, nodFrames: 0, pointFrames: 0, sleepingSkipped: 0,
    restored: 0, maxDrift: 0, err: null
  };
  function isOff() { return offQ || !!W.__noAniPerfection349; }
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function halted() { return (typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function wrapPi(a) { while (a > Math.PI) a -= 6.283185307; while (a < -Math.PI) a += 6.283185307; return a; }
  function PX() { try { return (typeof P !== 'undefined' && P) ? P : null; } catch (_) { return null; } }

  /* ======================= shared restore stack (preallocated once) ======================= */
  var RS = [], msN = 0;
  for (var i0 = 0; i0 < 64; i0++) RS.push({ o: null, m: 0, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 });
  function addFull(o, dx, dy, dz, rx, ry, rz) {
    if (!o || !o.rotation || !o.position || msN >= 64) return;
    var s = RS[msN++];
    s.o = o; s.m = 1;
    s.px = o.position.x; s.py = o.position.y; s.pz = o.position.z;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    o.position.x = s.px + dx; o.position.y = s.py + dy; o.position.z = s.pz + dz;
    o.rotation.x = s.rx + rx; o.rotation.y = s.ry + ry; o.rotation.z = s.rz + rz;
  }
  function addRot(o, ax, v) {
    if (!o || !o.rotation || msN >= 64 || v === 0) return;
    var s = RS[msN++];
    s.o = o; s.m = 0;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    if (ax === 0) o.rotation.x = s.rx + v; else if (ax === 1) o.rotation.y = s.ry + v; else o.rotation.z = s.rz + v;
  }
  function restoreFrom(owner) {
    if (!owner || !owner.__ap349n) return;
    var base = owner.__ap349base | 0;
    owner.__ap349n = 0;
    var drift = 0;
    for (var i = msN - 1; i >= base; i--) {
      var s = RS[i], o = s.o;
      if (s.m === 1) {
        o.position.x = s.px; o.position.y = s.py; o.position.z = s.pz;
      }
      o.rotation.x = s.rx; o.rotation.y = s.ry; o.rotation.z = s.rz;
      s.o = null;
    }
    msN = base;
    U.restored++;
    if (drift > U.maxDrift) U.maxDrift = drift;
  }

  /* ======================= 1) 1P jump / landing / sprint arm weight ======================= */
  var armR = null, armL = null, fpAppliedT = -1, fpOwner = null;
  var armDy = 0, armPitch = 0, armSwayX = 0, armRoll = 0;
  var prevOnG = true, prevVy = 0, haveG = false;
  var takeT = -1, landT = -1, landAmp = 0;
  var prevYaw = 0, haveYaw = false, yawSm = 0, lastArmMs = 0;
  var prevPx = 0, prevPz = 0, havePos = false, spdSm = 0, latSm = 0;

  function stepArms(tms) {
    var p = PX(); if (!p) return;
    var dt = lastArmMs ? (tms - lastArmMs) * 0.001 : 0.016;
    lastArmMs = tms;
    if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
    var onG = !(p.onGround === false || p.onG === false);
    var vy = +p.vy || 0;
    if (!haveG) { prevOnG = onG; prevVy = vy; haveG = true; }
    if (prevOnG && !onG && vy > 1.0) { takeT = 0; U.takeoffs++; }
    if (!prevOnG && onG) { landT = 0; landAmp = clamp(Math.abs(prevVy) / 5.0, 0.55, 1); U.landings++; }
    prevOnG = onG; prevVy = vy;

    var dy = 0, pitch = 0;
    if (takeT >= 0) {
      takeT += dt;
      var e = takeT / 0.16;
      if (e >= 1) takeT = -1;
      else { var k = Math.sin(e * Math.PI); dy -= 0.011 * k; pitch -= 0.042 * k; }
    }
    if (landT >= 0) {
      landT += dt;
      if (landT > 0.24) landT = -1;
      else {
        var sp = Math.exp(-landT * 20.0) * Math.cos(landT * 26.0) * landAmp;
        dy -= 0.012 * sp; pitch += 0.040 * sp;
      }
    }
    /* sprint momentum: arms settle slightly lower/back while running on the ground */
    var hs = 0, lat = 0;
    if (havePos) {
      var dxp = (+p.x || 0) - prevPx, dzp = (+p.z || 0) - prevPz;
      hs = Math.sqrt(dxp * dxp + dzp * dzp) / dt;
      var yaw0 = +p.yaw || 0;
      var rx = Math.cos(yaw0), rz = -Math.sin(yaw0);
      lat = (dxp * rx + dzp * rz) / dt;
    }
    prevPx = +p.x || 0; prevPz = +p.z || 0; havePos = true;
    if (hs > 40) hs = 0;
    spdSm += (hs - spdSm) * Math.min(1, dt * 6.0);
    var sprint = onG ? clamp((spdSm - 4.3) / 2.2, 0, 1) : 0;
    dy -= 0.004 * sprint; pitch += 0.012 * sprint;

    /* turn / strafe inertia sway */
    var yaw = +p.yaw || 0;
    var yr = 0;
    if (haveYaw) yr = wrapPi(yaw - prevYaw) / dt;
    prevYaw = yaw; haveYaw = true;
    yr = clamp(yr, -6, 6);
    yawSm += (yr - yawSm) * Math.min(1, dt * 10.0);
    latSm += (clamp(lat, -12, 12) - latSm) * Math.min(1, dt * 8.0);
    var sway = clamp(-yawSm * 0.009 - latSm * 0.0022, -0.03, 0.03);

    armDy = clamp(dy, -0.012, 0.012);
    armPitch = clamp(pitch, -0.045, 0.045);
    armSwayX = sway;
    armRoll = clamp(sway * 0.6, -0.02, 0.02);
    var ad = Math.abs(armDy); if (ad > U.maxArmDy) U.maxArmDy = ad;
    var ap = Math.abs(armPitch); if (ap > U.maxArmPitch) U.maxArmPitch = ap;
    var as = Math.abs(armSwayX); if (as > U.maxArmSway) U.maxArmSway = as;
  }

  function armsBefore(owner) {
    if (owner.__ap349n) restoreFrom(owner);
    if (isOff() || halted()) return;
    var t = nowMs();
    if (t !== fpAppliedT) { stepArms(t); fpAppliedT = t; }
    if (armDy === 0 && armPitch === 0 && armSwayX === 0) return;
    owner.__ap349base = msN;
    var n0 = msN;
    /* horizontal sway as a tiny lateral shift (<= ~0.006 units) plus roll, kept well inside view */
    addFull(owner, armSwayX * 0.2, armDy, 0, armPitch, armSwayX, armRoll);
    owner.__ap349n = msN - n0;
    fpOwner = owner;
    U.armFrames++;
  }
  function armsAfter(owner) { if (owner.__ap349n) restoreFrom(owner); }
  function wrapArm(a, isR) {
    if (!a || a.__ap349Arm) return;
    a.__ap349Arm = 1;
    var prevB = a.onBeforeRender, prevA = a.onAfterRender;
    a.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { armsBefore(a); } catch (e) { ERR('armsBefore', e); if (a.__ap349n) restoreFrom(a); }
    };
    a.onAfterRender = function () {
      try { armsAfter(a); } catch (e) { ERR('armsAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
  }
  function tryHookFp() {
    try {
      var vm = W.__fpVm333; if (!vm) return;
      var sc = vm.vmScene || vm.scene;
      if (!sc || typeof sc.getObjectByName !== 'function') return;
      var aR = sc.getObjectByName('vm333_armR'), aL = sc.getObjectByName('vm333_armL');
      if (aL && aL !== armL) { armL = aL; wrapArm(aL, false); }
      if (aR && aR !== armR) { armR = aR; wrapArm(aR, true); }
      if (armR && armR.__ap349Arm) U.fpHooked = 1;
    } catch (e) { ERR('hookFp', e); }
  }

  /* ======================= 2) Night UFO + battle drones ======================= */
  var ufoG = null, ufoHull = null, drones = [], droneN = 0;
  function childByName(o, nm) {
    if (!o || !o.children) return null;
    for (var i = 0; i < o.children.length; i++) if (o.children[i] && o.children[i].name === nm) return o.children[i];
    return null;
  }
  function findScene() {
    try { if (typeof scene !== 'undefined' && scene && scene.children) return scene; } catch (_) {}
    try { if (W.scene && W.scene.children) return W.scene; } catch (_) {}
    return null;
  }
  function ufoBefore(g) {
    if (g.__ap349n) restoreFrom(g);
    if (isOff() || halted()) return;
    var t = nowMs() * 0.001;
    g.__ap349base = msN; var n0 = msN;
    var tgt = ufoHull || g;
    addFull(tgt, 0, Math.sin(t * 1.15) * 0.10, 0, Math.sin(t * 0.73) * 0.045, 0, Math.sin(t * 0.51 + 1.1) * 0.055);
    g.__ap349n = msN - n0;
    U.ufoFrames++;
  }
  function droneBefore(g) {
    if (g.__ap349n) restoreFrom(g);
    if (isOff() || halted()) return;
    var p = PX();
    if (p) {
      var dx = g.position.x - p.x, dz = g.position.z - p.z, dy = g.position.y - p.y;
      if (dx * dx + dy * dy + dz * dz > 2304) return;
    }
    var t = nowMs() * 0.001;
    var ph = g.position.x * 0.37 + g.position.z * 0.21;
    g.__ap349base = msN; var n0 = msN;
    addFull(g, 0, Math.sin(t * 2.3 + ph) * 0.045, 0, 0, 0, Math.sin(t * 1.4 + ph) * 0.03);
    var dome = g.__ap349dome || (g.__ap349dome = childByName(g, 'drone_dome_pivot'));
    if (dome) {
      var s = Math.sin(t * 0.9 + ph);
      var tw = s > 0.8 ? (s - 0.8) / 0.2 : 0;           /* quick precision scan twitch */
      addRot(dome, 1, Math.sin(t * 0.6 + ph) * 0.10 + tw * 0.16 * (Math.sin(t * 17.0) > 0 ? 1 : -1));
      addRot(dome, 0, Math.sin(t * 1.7 + ph) * 0.03);
    }
    g.__ap349n = msN - n0;
    U.droneFrames++;
  }
  function hookObj(g, fn, key) {
    if (!g || g[key]) return;
    g[key] = 1;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { fn(g); } catch (e) { ERR('ufoBefore', e); if (g.__ap349n) restoreFrom(g); }
    };
    g.onAfterRender = function () {
      try { if (g.__ap349n) restoreFrom(g); } catch (e) { ERR('ufoAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
  }
  function scanUfo() {
    var sc = findScene();
    ufoG = null; droneN = 0;
    if (sc && sc.children) {
      var ch = sc.children;
      for (var i = 0; i < ch.length; i++) {
        var o = ch[i]; if (!o) continue;
        if (o.name === 'glx_night_ufo') { ufoG = o; ufoHull = childByName(o, 'ufo_hull'); hookObj(o, ufoBefore, '__ap349Ufo'); }
        else if (o.name === 'glx_voidclad_drone') { if (droneN < 16) drones[droneN++] = o; hookObj(o, droneBefore, '__ap349Drone'); }
      }
    }
    U.ufoFound = ufoG ? 1 : 0; U.dronesFound = droneN;
  }

  /* ======================= 3) Clansmen talking body language ======================= */
  var WARN = { ach: 1, grumble: 1, wheesht: 1, hmmph: 1, hmm: 1, warn: 1 };
  var RALLY = { rant: 1, grr: 1, rally: 1, alarm: 1 };
  function hostileKind(k) {
    return k === 'nspider' || k === 'spider' || k === 'skeleton' || k === 'blackskel' || k === 'bskel' ||
      k === 'black_skeleton' || k === 'zombie' || k === 'voidclad_drone';
  }
  function beginTalk(m, kind, ms) {
    if (!m || m.kind !== 'clansman' || m.sleeping) return;
    var st = m.__ap349s || (m.__ap349s = { talkStart: -1, talkEnd: -1, kind: '', turn: 0, nod: 0, gest: 0, point: 0, prox: 0 });
    if (ms > st.talkEnd) st.talkStart = ms;
    st.talkEnd = Math.max(st.talkEnd, ms + 2500);
    st.kind = String(kind || '');
    U.talks++;
  }
  function nearestClan(pos) {
    var best = null, bd = 9;
    try {
      if (typeof mobs === 'undefined' || !mobs || !pos) return null;
      for (var i = 0; i < mobs.length; i++) {
        var m = mobs[i]; if (!m || m.kind !== 'clansman' || !m.g) continue;
        var q = m.g.position, dx = q.x - pos.x, dy = q.y - pos.y, dz = q.z - pos.z, d = dx * dx + dy * dy + dz * dz;
        if (d < bd) { bd = d; best = m; }
      }
    } catch (_) {}
    return best;
  }
  function onVoice(kind, pos, who) {
    try {
      if (kind === 'yawn' || kind === 'mumble') return;
      var m = (who && who.kind === 'clansman') ? who : (who && who.m && who.m.kind === 'clansman') ? who.m : nearestClan(pos);
      if (m) beginTalk(m, kind, nowMs());
    } catch (e) { ERR('onVoice', e); }
  }
  var hookedVoice = null;
  function hookVoice() {
    try {
      var c = W.__c100; if (!c || typeof c.voice !== 'function' || c.voice === hookedVoice) return;
      var orig = c.voice;
      var wrapped = function (kind, pos, who) {
        var r = orig.apply(this, arguments);
        try { if (!isOff()) onVoice(kind, pos, who); } catch (_) {}
        return r;
      };
      wrapped.__ap349 = 1; wrapped.__orig = orig;
      c.voice = wrapped; hookedVoice = wrapped; U.voiceHooked = 1;
    } catch (e) { ERR('hookVoice', e); }
  }
  try {
    if (typeof W.addEventListener === 'function') W.addEventListener('glx:clansman-voice', function (ev) {
      try {
        if (isOff()) return;
        U.voiceEvents++;
        var d = (ev && ev.detail) || {};
        var who = d.who || d.mob || d.clansman || null;
        var pos = d.pos || d.position || (who && who.g && who.g.position) || null;
        var kind = d.kind || d.mood || '';
        if (kind === 'yawn') return;
        var m = (who && who.kind === 'clansman') ? who : nearestClan(pos);
        if (!m && !pos) { /* event without target: nearest clansman to player within 16 blocks */
          var p = PX(); if (p) m = nearestClan({ x: p.x, y: p.y, z: p.z });
          if (m) { var q = m.g.position; if ((q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z) > 256) m = null; }
        }
        if (m) beginTalk(m, kind, nowMs());
      } catch (e) { ERR('voiceEvent', e); }
    });
  } catch (_) {}

  function dangerNear(m, g) {
    /* returns 0 none, or sets dgX/dgZ to danger direction */
    dgX = 0; dgZ = 0; dgUp = 0;
    try {
      var nu = W.__nightUfo;
      if (ufoG && ufoG.parent && (!nu || typeof nu.isActive !== 'function' || nu.isActive())) {
        dgX = ufoG.position.x - g.position.x; dgZ = ufoG.position.z - g.position.z; dgUp = 1; return 1;
      }
    } catch (_) {}
    var k = m.__ap349s ? m.__ap349s.kind : '';
    if (!(WARN[k] || RALLY[k] || m.angryT > 0)) return 0;
    try {
      if (typeof mobs !== 'undefined' && mobs) for (var i = 0; i < mobs.length; i++) {
        var o = mobs[i]; if (!o || o === m || !o.g || !hostileKind(o.kind)) continue;
        if (o.hp !== undefined && !(o.hp > 0)) continue;
        var dx = o.g.position.x - g.position.x, dz = o.g.position.z - g.position.z;
        if (dx * dx + dz * dz < 324) { dgX = dx; dgZ = dz; return 1; }
      }
    } catch (_) {}
    for (var j = 0; j < droneN; j++) {
      var d = drones[j]; if (!d || !d.parent) continue;
      var ex = d.position.x - g.position.x, ez = d.position.z - g.position.z;
      if (ex * ex + ez * ez < 324) { dgX = ex; dgZ = ez; dgUp = 1; return 1; }
    }
    return 0;
  }
  var dgX = 0, dgZ = 0, dgUp = 0;

  function clanBefore(m, g) {
    if (g.__ap349n) restoreFrom(g);
    if (isOff() || halted()) return;
    if (m.sleeping) { U.sleepingSkipped++; var s0 = m.__ap349s; if (s0) { s0.turn = 0; s0.nod = 0; s0.gest = 0; s0.point = 0; } return; }
    var p = PX(); if (!p) return;
    var q = g.position;
    var dx = p.x - q.x, dz = p.z - q.z;
    var dSq = dx * dx + dz * dz + (p.y - q.y) * (p.y - q.y);
    if (dSq > 484) return;
    var ms = nowMs();
    var st = m.__ap349s || (m.__ap349s = { talkStart: -1, talkEnd: -1, kind: '', turn: 0, nod: 0, gest: 0, point: 0, prox: 0, last: ms });
    var dt = (typeof st.last === 'number') ? (ms - st.last) * 0.001 : 0.016; st.last = ms;
    if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;

    var gyaw = g.rotation ? g.rotation.y : 0;
    var dist = Math.sqrt(dx * dx + dz * dz) || 0.0001;
    /* player in front: forward = (sin yaw, cos yaw) */
    var front = (dx * Math.sin(gyaw) + dz * Math.cos(gyaw)) / dist;
    var prox = dist < 6 && front > 0.25 && !m.trading ? 1 : 0;
    if (prox && !st.prox) U.proxTalks++;
    st.prox = prox;
    var talking = (ms < st.talkEnd) || prox;
    if (talking && st.talkStart < 0) st.talkStart = ms;
    if (!talking) st.talkStart = -1;

    var want = talking ? 1 : 0;
    st.turn += (want - st.turn) * Math.min(1, dt * 3.2);
    st.nod += (want - st.nod) * Math.min(1, dt * 4.0);
    var wantPoint = 0;
    if (talking && dangerNear(m, g)) wantPoint = 1;
    st.point += (wantPoint - st.point) * Math.min(1, dt * 4.5);
    if (st.turn < 0.002 && st.nod < 0.002 && st.point < 0.002) return;

    var rel = wrapPi(Math.atan2(dx, dz) - gyaw);
    var t = ms * 0.001;
    var ts = talking && st.talkStart >= 0 ? (ms - st.talkStart) * 0.001 : 0;

    g.__ap349base = msN; var n0 = msN;
    var torso = (m.__ap349torso && m.__ap349torso.parent) ? m.__ap349torso : (m.__ap349torso = (typeof g.getObjectByName === 'function' ? g.getObjectByName('en336_clan_torso') : null) || m.body || null);
    var head = m.head || null;
    /* smooth turn-to-face: torso takes part of the yaw, head the rest (bounded) */
    var tYaw = clamp(rel, -0.35, 0.35) * st.turn * (1 - st.point * 0.6);
    var hYawToPlayer = clamp(rel, -0.75, 0.75) * st.turn;
    if (torso && torso !== g) addRot(torso, 1, tYaw);
    /* pointing: arm R rises toward the danger / sky */
    var pt = st.point;
    if (pt > 0.002 && m.arms && m.arms[1] && !(m.swing > 0)) {
      var arm = m.arms[1];
      addRot(arm, 0, -(dgUp ? 2.35 : 1.5) * pt);
      var dRel = wrapPi(Math.atan2(dgX, dgZ) - gyaw);
      addRot(arm, 1, clamp(dRel, -0.6, 0.6) * 0.5 * pt);
    }
    if (head) {
      /* glance back at the player while pointing */
      var hYaw = pt > 0.002 ? hYawToPlayer * (0.35 + 0.65 * pt) : hYawToPlayer - tYaw * (torso && torso !== g ? 0 : 0);
      addRot(head, 1, hYaw);
      var nod = Math.sin(ts * 7.2) * 0.075 * st.nod * (1 - 0.4 * pt);
      addRot(head, 0, nod - (dgUp ? 0.10 : 0) * pt);
      if (st.nod > 0.05) U.nodFrames++;
    }
    /* expressive forearm gesture phrasing on the left/free arm */
    if (m.arms && m.arms[0] && !(m.swing > 0)) {
      var phr = Math.sin(ts * 3.1); phr = phr * phr;
      var gAmt = (0.10 + 0.22 * phr + Math.sin(ts * 6.4) * 0.04) * st.nod * (1 - pt);
      addRot(m.arms[0], 0, -gAmt);
      addRot(m.arms[0], 2, -0.06 * phr * st.nod * (1 - pt));
    }
    g.__ap349n = msN - n0;
    U.clanFrames++;
    if (st.turn > 0.05) U.turnFrames++;
    if (pt > 0.05) U.pointFrames++;
  }
  function wrapClan(m) {
    var g = m.g; if (!g || g.__ap349Clan === m) return;
    g.__ap349Clan = m;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { clanBefore(m, g); } catch (e) { ERR('clanBefore', e); if (g.__ap349n) restoreFrom(g); }
    };
    g.onAfterRender = function () {
      try { if (g.__ap349n) restoreFrom(g); } catch (e) { ERR('clanAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    U.clansWrapped++;
  }
  function scanClans() {
    try {
      if (typeof mobs !== 'undefined' && mobs) for (var i = 0; i < mobs.length; i++) {
        var m = mobs[i]; if (m && m.kind === 'clansman' && m.g) wrapClan(m);
      }
    } catch (_) {}
  }

  /* ======================= scheduler (interval, no rAF) ======================= */
  var timer = null;
  function tick() {
    try {
      U.on = isOff() ? 0 : 1;
      if (isOff()) return;
      U.ticks++;
      if (halted()) { U.exits++; return; }
      hookVoice();
      if (!U.fpHooked) tryHookFp();
      scanUfo();
      scanClans();
    } catch (e) { ERR('tick', e); }
  }
  if (!offQ && typeof W.setInterval === 'function') { timer = W.setInterval(tick, 500); tick(); }
  U.stop = function () { if (timer !== null) { W.clearInterval(timer); timer = null; } return true; };
  U.debug = function () { return { armR: armR, armL: armL, armDy: armDy, armPitch: armPitch, armSwayX: armSwayX, ufo: ufoG, drones: droneN, pending: msN }; };
})(typeof window !== 'undefined' ? window : this);
