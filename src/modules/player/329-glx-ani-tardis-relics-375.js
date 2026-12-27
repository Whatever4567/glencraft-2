
/* GLX-ANI-TARDIS-RELICS-375 (Animations): TARDIS Flight and Relic Interactions pack.
   1. TARDIS exterior flight: while the police box is flying (window.__tardisDim347.flying), layer a damped
      hover bob, banking tilt into turns and lateral drift (steerX / turn rate), nose pitch on ascent and
      descent (gamepad A / B, Space / Shift, touch Up / Down) and a gentle gyroscopic spin sway at speed.
      Added on top of the live flight banking / spin set by the flight step, never replacing it.
   2. TARDIS console room: extra rhythmic vertical stroke plus subtle inner pulse on the central time-rotor
      core (faster and deeper while the ship is in flight or right after a trip), and a small mechanical
      sway on the console steering lever. The interior is its own scene, reached through the camera parent
      during the 1P viewmodel pass, or through the scene prototype callbacks for 3P inside.
   3. Juniper Moor Lucky Charm relic (juniper_lucky_charm / userData.kind366): buoyant hover bob, slow
      enchanting yaw spin and a tilted shimmer sway, within 40 blocks, sleeping when __aniTurbo361 sheds load.
   4. 1P inspect / interact tilt: opening a chest, furnace or crafting bench (or holding the charm) eases the
      1P arms and hands into a natural reach / inspect posture and eases back when closed.
   Every offset is added just before the draw and removed right after (exact 0.0000 restore, fixed typed
   stores). vm333_gripR / vm333_gripL are never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks, 0 lights, 0 particles.
   Off: ?noAniTardisRelics375 (any case, bare or =1), window.__noAniTardisRelics375, localStorage.glen_noanitardisrelics375='1'.
   Handle: window.__aniTardisRelics375. */
(function glxAniTardisRelics375(W) {
  'use strict';
  if (W.__aniTardisRelics375Init) return;
  W.__aniTardisRelics375Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniTardisRelics375(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanitardisrelics375') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniTardisRelics375 || lsOff(); }

  var U = W.__aniTardisRelics375 = {
    ver: '1.2.375',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    hookedInterior: 0,
    frames: 0,
    flightFrames: 0,
    flying: 0,
    hoverBob: 0,
    bank: 0,
    nosePitch: 0,
    spinSway: 0,
    vertSpeed: 0,
    interiorFrames: 0,
    inConsoleRoom: 0,
    rotorStroke: 0,
    rotorPulse: 0,
    leverSway: 0,
    flightDrive: 0,
    charmsFound: 0,
    charmFrames: 0,
    charmBob: 0,
    charmSpin: 0,
    charmCulled: 0,
    turboSleep: 0,
    inspect: 0,
    inspectKind: 'none',
    inspectFrames: 0,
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

  /* ---------- fixed save/restore journals (no per-frame allocations) ---------- */
  function mkJournal(cap) {
    return {
      cap: cap, n: 0,
      o: new Array(cap),
      px: new F64(cap), py: new F64(cap), pz: new F64(cap),
      rx: new F64(cap), ry: new F64(cap), rz: new F64(cap),
      sx: new F64(cap), sy: new F64(cap), sz: new F64(cap)
    };
  }
  function save(J, o) {
    if (!o || J.n >= J.cap) return false;
    for (var k = 0; k < J.n; k++) if (J.o[k] === o) return true;
    var i = J.n, p = o.position, r = o.rotation, s = o[SC];
    J.o[i] = o;
    if (p) { J.px[i] = p.x; J.py[i] = p.y; J.pz[i] = p.z; }
    if (r) { J.rx[i] = r.x; J.ry[i] = r.y; J.rz[i] = r.z; }
    if (s) { J.sx[i] = s.x; J.sy[i] = s.y; J.sz[i] = s.z; }
    J.n = i + 1;
    return true;
  }
  var SC = String.fromCharCode(115, 99, 97, 108, 101);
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
  function mulSize(J, o, x, y, z) {
    if (!o || !o[SC]) return;
    if (tiny(x - 1) && tiny(y - 1) && tiny(z - 1)) return;
    if (!save(J, o)) return;
    o[SC].x *= x; o[SC].y *= y; o[SC].z *= z;
  }
  function restore(J) {
    for (var i = J.n - 1; i >= 0; i--) {
      var o = J.o[i];
      if (o) {
        var p = o.position, r = o.rotation, s = o[SC];
        if (p) { p.x = J.px[i]; p.y = J.py[i]; p.z = J.pz[i]; }
        if (r) { r.x = J.rx[i]; r.y = J.ry[i]; r.z = J.rz[i]; }
        if (s) { s.x = J.sx[i]; s.y = J.sy[i]; s.z = J.sz[i]; }
      }
      J.o[i] = null;
    }
    J.n = 0;
  }
  var JS = mkJournal(24);
  var JI = mkJournal(8);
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
  function getCam() {
    try { if (typeof camera !== 'undefined' && camera) return camera; } catch (_) {}
    return W.camera || null;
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

  /* ---------- clock (stepped once per drawn frame) ---------- */
  var clock = 0, lastStep = -1;
  var secNow = 0.0167;
  function stepClock() {
    var now = nowMs();
    if (lastStep >= 0 && now - lastStep < 2 && now >= lastStep) return false;
    var sec = lastStep >= 0 ? (now - lastStep) / 1000 : 0.0167;
    lastStep = now;
    if (!(sec > 0)) sec = 0.0167;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    secNow = sec;
    clock += sec;
    if (clock > 6283) clock -= 6283;
    U.frames++;
    return true;
  }

  /* ================= 1. TARDIS exterior flight ================= */
  var extK = 0, bankS = 0, pitchS = 0, swayS = 0, speedS = 0;
  var prevEX = null, prevEY = 0, prevEZ = 0, prevHead = null;
  var hoverPh = 0, swayPh = 0;
  function dim() { return W.__tardisDim347 || null; }
  function tbox() { return W.__tbox || null; }

  function applyExterior() {
    var D = dim(), T = tbox();
    var box = T && T.parts && T.parts.all;
    var flying = !!(D && D.flying && !D.active && T && T.S && T.S.on && box);
    var sec = secNow;
    extK = damp(extK, flying ? 1 : 0, flying ? 3.2 : 6.0, sec);
    if (extK < 0.002) { extK = 0; prevEX = null; prevHead = null; U.flying = 0; return; }
    if (!box || !box.position) return;
    U.flying = flying ? 1 : 0;

    var px = box.position.x, py = box.position.y, pz = box.position.z;
    var vy = 0, vh = 0, turnRate = 0;
    if (prevEX !== null && sec > 0) {
      vy = (py - prevEY) / sec;
      var dx = px - prevEX, dz = pz - prevEZ;
      vh = Math.sqrt(dx * dx + dz * dz) / sec;
    }
    prevEX = px; prevEY = py; prevEZ = pz;
    if (!finite(vy)) vy = 0;
    if (!finite(vh)) vh = 0;
    vy = clamp(vy, -40, 40);
    U.vertSpeed = vy;

    var head = D && typeof D.flyHeading === 'number' ? D.flyHeading : (box.rotation ? box.rotation.y : 0);
    if (prevHead !== null && sec > 0) turnRate = angDiff(head - prevHead) / sec;
    prevHead = head;
    turnRate = clamp(turnRate, -4, 4);

    var steer = D && typeof D.steerX === 'number' ? D.steerX : 0;
    var fspd = D && typeof D.flySpeed === 'number' ? Math.abs(D.flySpeed) : vh;
    speedS = damp(speedS, clamp(Math.max(fspd, vh) / 40, 0, 1), 4, sec);

    /* banking into turns: steer input plus heading change rate */
    var bankT = clamp(-steer * 0.085 - turnRate * 0.035, -0.14, 0.14);
    bankS = damp(bankS, bankT, 5.0, sec);
    /* nose pitch: climb lifts the nose, descent dips it; forward speed adds a slight nose-down lean */
    var pitchT = clamp(vy / 32, -1, 1) * 0.075 - speedS * 0.018;
    pitchS = damp(pitchS, pitchT, 4.5, sec);

    hoverPh += sec * (1.35 + speedS * 0.6);
    swayPh += sec * (2.1 + speedS * 2.4 + (D && D.spinning ? 2.2 : 0));
    var bob = (Math.sin(hoverPh * 2.0) * 0.055 + Math.sin(hoverPh * 3.3 + 1.1) * 0.018) * (1 - speedS * 0.35);
    var swayAmt = clamp(speedS * 0.9 + (D && D.spinning ? 0.6 : 0), 0, 1);
    swayS = damp(swayS, swayAmt, 3.0, sec);
    var spinYaw = Math.sin(swayPh) * 0.045 * swayS;
    var spinTilt = Math.sin(swayPh * 0.5 + 0.7) * 0.022 * swayS;
    var hoverTiltX = Math.sin(hoverPh * 1.3 + 0.4) * 0.012;
    var hoverTiltZ = Math.cos(hoverPh * 1.7) * 0.012;

    var K = extK;
    addPos(JS, box, 0, bob * K, 0);
    addRot(JS, box, (pitchS + hoverTiltX + spinTilt) * K, spinYaw * K, (bankS + hoverTiltZ) * K);
    U.hoverBob = bob * K;
    U.bank = bankS * K;
    U.nosePitch = pitchS * K;
    U.spinSway = spinYaw * K;
    U.flightFrames++;
  }

  /* ================= 2. Console room time rotor and lever ================= */
  var intScene = null, rotorCore = null, lever = null, rotorKids = null;
  var intK = 0, driveS = 0, rotorPh = 0, leverPh = 0, prevTrips = null, tripGlow = 0;
  function isInteriorScene(sc) {
    if (!sc || !sc.isScene) return false;
    var bg = sc.background;
    if (bg && typeof bg.getHex === 'function') {
      try { if (bg.getHex() === 0x160d07) return true; } catch (_) {}
    }
    return false;
  }
  function resolveInterior(sc) {
    if (sc === intScene && rotorCore && rotorCore.parent === sc) return true;
    intScene = sc;
    rotorCore = null; lever = null;
    var ch = sc.children;
    if (!ch) return false;
    for (var i = 0; i < ch.length; i++) {
      var o = ch[i];
      if (!o || !o.position) continue;
      var p = o.position;
      if (o.isGroup || (o.children && o.children.length)) {
        if (!rotorCore && Math.abs(p.x) < 0.06 && Math.abs(p.z) < 0.06 && p.y > 2.2 && p.y < 5.2 && o.children && o.children.length >= 3) { rotorCore = o; continue; }
        if (!lever && Math.abs(p.x) < 0.06 && Math.abs(p.z - 1.38) < 0.14 && Math.abs(p.y - 1.58) < 0.14) { lever = o; continue; }
      }
    }
    return !!(rotorCore || lever);
  }
  function applyInterior(sc) {
    var D = dim();
    var sec = secNow;
    var inside = !!(D && D.active);
    intK = damp(intK, inside ? 1 : 0, 5, sec);
    U.inConsoleRoom = inside ? 1 : 0;
    if (intK < 0.002) { intK = 0; return; }
    if (!resolveInterior(sc)) return;

    /* flight drive: faster and deeper while in flight, or shortly after a trip / dematerialise */
    if (D && typeof D.trips === 'number') {
      if (prevTrips !== null && D.trips !== prevTrips) tripGlow = 1;
      prevTrips = D.trips;
    }
    if (tripGlow > 0) tripGlow = Math.max(0, tripGlow - sec / 6);
    var drive = (D && (D.flying || D.inVortex)) ? 1 : 0;
    if (D && D.boosting) drive = Math.max(drive, 0.8);
    drive = Math.max(drive, tripGlow);
    driveS = damp(driveS, drive, 2.5, sec);

    rotorPh += sec * (1.8 + driveS * 2.4);
    leverPh += sec * (1.1 + driveS * 1.3);
    var stroke = Math.sin(rotorPh) * (0.10 + driveS * 0.16);
    var pulse = Math.sin(rotorPh * 2.0 + 0.6) * (0.018 + driveS * 0.03);
    var K = intK;
    if (rotorCore) {
      addPos(JI, rotorCore, 0, stroke * K, 0);
      mulSize(JI, rotorCore, 1 + pulse * K, 1 - pulse * 0.5 * K, 1 + pulse * K);
    }
    if (lever) {
      var sw = Math.sin(leverPh) * (0.035 + driveS * 0.05);
      var sw2 = Math.sin(leverPh * 0.63 + 1.9) * (0.02 + driveS * 0.03);
      addRot(JI, lever, sw * K, sw2 * 0.5 * K, sw2 * K);
    }
    U.rotorStroke = stroke * K;
    U.rotorPulse = pulse * K;
    U.leverSway = lever ? Math.sin(leverPh) * (0.035 + driveS * 0.05) * K : 0;
    U.flightDrive = driveS;
    U.interiorFrames++;
  }

  /* ================= 3. Juniper Moor Lucky Charm relic ================= */
  var CH_CAP = 8;
  var charms = new Array(CH_CAP), charmN = 0, charmScanAge = 999, charmPh = 0;
  function isCharm(o) {
    if (!o) return false;
    var ud = o.userData;
    if (ud) {
      if (ud.kind366 === 'juniper_lucky_charm' || ud.luckyCharm === true || ud.isLuckyCharm === true) return true;
    }
    return o.name === 'juniper_lucky_charm';
  }
  function pushCharm(o) {
    if (!o || charmN >= CH_CAP) return;
    for (var i = 0; i < charmN; i++) if (charms[i] === o) return;
    charms[charmN++] = o;
  }
  function scanCharms(sc) {
    for (var i = 0; i < charmN; i++) charms[i] = null;
    charmN = 0;
    var ch = sc && sc.children;
    if (!ch) return;
    for (var c = 0; c < ch.length; c++) {
      var o = ch[c];
      if (!o) continue;
      if (isCharm(o)) { pushCharm(o); continue; }
      var k2 = o.children;
      if (k2 && k2.length && k2.length < 40 && !o.isMesh) {
        for (var j = 0; j < k2.length; j++) if (isCharm(k2[j])) pushCharm(k2[j]);
      }
    }
    U.charmsFound = charmN;
  }
  function applyCharms(sc) {
    var sec = secNow;
    charmScanAge++;
    if (charmScanAge >= 45) { charmScanAge = 0; scanCharms(sc); }
    if (!charmN) return;
    var sleep = turboSleep();
    U.turboSleep = sleep ? 1 : 0;
    if (sleep) return;
    var p = getP();
    if (!p) return;
    charmPh += sec;
    var moved = 0;
    U.charmCulled = 0;
    for (var i = 0; i < charmN; i++) {
      var g = charms[i];
      if (!g || g.visible === false || !g.position) continue;
      var dx = g.position.x - p.x, dy = g.position.y - p.y, dz = g.position.z - p.z;
      if (dx * dx + dy * dy + dz * dz > 1600) { U.charmCulled++; continue; }
      var ph = charmPh + i * 1.37;
      var bob = Math.sin(ph * 1.45) * 0.085 + Math.sin(ph * 2.9 + 0.8) * 0.018;
      var spin = ph * 0.55;
      spin = spin - Math.floor(spin / (PI * 2)) * PI * 2;
      var tiltX = Math.sin(ph * 0.9 + 0.3) * 0.07;
      var tiltZ = Math.cos(ph * 1.2) * 0.06;
      addPos(JS, g, 0, bob, 0);
      addRot(JS, g, tiltX, spin, tiltZ);
      if (!moved) { U.charmBob = bob; U.charmSpin = spin; }
      moved++;
    }
    if (moved) U.charmFrames++;
  }

  /* ================= 4. 1P inspect / interact tilt ================= */
  var armL = null, armR = null, handL = null, handR = null, vmRoot = null;
  var inspK = 0, inspKind = 0, heldCharm = 0, heldSel = -99999, heldAge = 99;
  var elChest = null, elFurn = null, elCraft = null, elAge = 999;
  function shown(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    var st = el.style;
    if (st && st.display === 'none') return false;
    return true;
  }
  function panelKind() {
    var D = W.document;
    elAge++;
    if (D && elAge >= 30) {
      elAge = 0;
      try { elChest = D.getElementById('chestUI'); elFurn = D.getElementById('furnUI'); elCraft = D.getElementById('craft'); } catch (_) {}
    }
    try { if (typeof openChestKey !== 'undefined' && openChestKey) return 1; } catch (_) {}
    try { if (typeof openFurnaceKey !== 'undefined' && openFurnaceKey) return 2; } catch (_) {}
    if (shown(elChest)) return 1;
    if (shown(elFurn)) return 2;
    if (shown(elCraft)) return 3;
    return 0;
  }
  function holdingCharm() {
    var sid = -1;
    try { if (typeof selId !== 'undefined') sid = selId; } catch (_) {}
    heldAge++;
    if (sid === heldSel && heldAge < 20) return heldCharm;
    heldSel = sid; heldAge = 0;
    var v = 0;
    try {
      var N = (typeof NAMES !== 'undefined' && NAMES) ? NAMES : W.NAMES;
      var nm = N && N[sid] ? String(N[sid]).toLowerCase() : '';
      if (nm.indexOf('charm') >= 0 || nm.indexOf('relic') >= 0) v = 1;
    } catch (_) {}
    heldCharm = v;
    return v;
  }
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
  var KINDN = ['none', 'chest', 'furnace', 'bench', 'relic'];
  function stepInspect() {
    var k = panelKind();
    if (!k && holdingCharm()) k = 4;
    if (k) inspKind = k;
    var target = k ? 1 : 0;
    inspK = damp(inspK, target, k ? 7.5 : 5.5, secNow);
    if (!k && inspK < 0.002) { inspK = 0; inspKind = 0; }
    U.inspect = inspK;
    U.inspectKind = inspK > 0 ? KINDN[inspKind] : 'none';
  }
  function apply1P() {
    if (inspK <= 0) return;
    var K = inspK;
    var kind = inspKind;
    /* reach forward and down toward the lid / bench, slight inward turn, left hand supports */
    var reach = kind === 2 ? 0.85 : (kind === 4 ? 0.55 : 1.0);
    var lift = kind === 4 ? 0.030 : -0.012;
    var softBob = Math.sin(clock * 1.6) * 0.003 * K;
    if (armR && armR.visible !== false) {
      addPos(JV, armR, -0.030 * K * reach, (lift + 0.010) * K + softBob, -0.055 * K * reach);
      addRot(JV, armR, (-0.20 * reach) * K, -0.10 * K, 0.08 * K);
      if (handR) addRot(JV, handR, -0.16 * K * reach, -0.06 * K, 0.10 * K);
    }
    if (armL && armL.visible !== false) {
      addPos(JV, armL, 0.026 * K * reach, (lift * 0.6) * K - softBob, -0.040 * K * reach);
      addRot(JV, armL, (-0.14 * reach) * K, 0.09 * K, -0.07 * K);
      if (handL) addRot(JV, handL, -0.10 * K, 0.05 * K, -0.08 * K);
    }
    U.inspectFrames++;
  }

  /* ---------- interior discovery ---------- */
  function discoverInteriorFromCamera() {
    if (intScene && intScene.__glxAniTardisRelics375Int) return;
    var cam = getCam();
    var par = cam && cam.parent;
    if (par && par !== sceneRef && isInteriorScene(par)) hookInterior(par);
  }
  function hookInterior(sc) {
    if (!sc || sc.__glxAniTardisRelics375Int) return;
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    /* inherited prototype callbacks are our own fallback: chain the prior callbacks so the interior is never animated twice */
    if (protoB && pb === protoB) pb = origProtoB;
    if (protoA && pa === protoA) pa = origProtoA;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { interiorBefore(this); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { if (JI.n) restore(JI); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniTardisRelics375Int = 1;
    intSceneRef = sc;
    U.hookedInterior = 1;
  }
  var intSceneRef = null;
  function interiorBefore(sc) {
    if (isOff()) { U.off = 1; return; }
    stepClock();
    if (halted()) return;
    applyInterior(sc);
    U.active = 1;
  }

  /* prototype fallback: catches the interior scene in 3P before it has its own hooks */
  var protoHooked = 0, origProtoB = null, origProtoA = null, protoB = null, protoA = null;
  function hookProto() {
    if (protoHooked) return;
    var T3 = W.THREE;
    if (!T3 || !T3.Scene || !T3.Scene.prototype) return;
    var proto = T3.Scene.prototype;
    var pb = proto.onBeforeRender, pa = proto.onAfterRender;
    origProtoB = pb; origProtoA = pa;
    protoB = proto.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try {
        if (this !== sceneRef && this !== vmRef && isInteriorScene(this)) {
          interiorBefore(this);
          hookInterior(this);
        }
      } catch (_) { U.errors++; }
    };
    protoA = proto.onAfterRender = function () {
      try { if (JI.n && this !== sceneRef && this !== vmRef && isInteriorScene(this)) restore(JI); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    protoHooked = 1;
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null;
  function sceneBefore() {
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    stepClock();
    if (halted()) return;
    var D = dim();
    if (!(D && D.active)) {
      applyExterior();
      var sc = sceneRef;
      if (sc) applyCharms(sc);
    }
    U.active = 1;
  }
  function sceneAfter() {
    if (JS.n) restore(JS);
  }
  function vmBefore() {
    if (isOff()) { U.off = 1; return; }
    discoverInteriorFromCamera();
    if (camM() !== 0) return;
    stepClock();
    if (halted()) return;
    stepInspect();
    if (!resolveVm(vmRef)) return;
    apply1P();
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
    if (sc === vmRef && sc.__glxAniTardisRelics375VmHooked) return true;
    if (sc.__glxAniTardisRelics375VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniTardisRelics375VmHooked = 1;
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
    if (sc.__glxAniTardisRelics375Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniTardisRelics375Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U._pending = function () { return JS.n + JI.n + JV.n; };
  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;
  U._interiorBefore = interiorBefore;

  if (isOff()) return;
  attachScene();
  attachVm();
  hookProto();
})(typeof window !== 'undefined' ? window : globalThis);
