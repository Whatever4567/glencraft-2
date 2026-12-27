
/* ======================================================================================
   GLX-TARDIS-TRIP-FIX-357 (Bugz) - mid-trip "Stop / Land" fix for glx-tardis-trip-348.
   Strictly additive: wraps the 348 public cancel() and listens (capture phase) on the
   existing [Stop / Land] pill button. No 348 code is removed or edited.
   When Stop / Land is tapped mid-trip (any phase, incl. space trips) the autopilot is
   cancelled at once and the TARDIS gently descends straight down onto the ground
   directly below its CURRENT mid-air (x, z) - it never snaps to the trip destination.
   Off-switch: ?noTardisTrip=1 | window.__noTardisTrip = 1 | localStorage.glen_notardistrip = '1'
               (also ?noTardisTripFix=1 to disable only this fix)
   ====================================================================================== */
(function glxTardisTripFix357(WIN) {
  'use strict';
  if (!WIN || WIN.__tardisTripFix357) return;
  function q(n) { try { return new URLSearchParams((WIN.location && WIN.location.search) || '').get(n); } catch (_) { return null; } }
  function truthy(v) { return v !== null && v !== '0' && v !== 'false'; }
  function isOff() {
    try { if (WIN.__noTardisTrip || WIN.__noTardisTripFix) return true; } catch (_) {}
    if (truthy(q('noTardisTrip')) || truthy(q('notardistrip')) || truthy(q('noTardisTripFix'))) return true;
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notardistrip') === '1') return true; } catch (_) {}
    return false;
  }
  var F = WIN.__tardisTripFix357 = { v: 357, on: 0, off: 0, landings: 0, landed: 0, land: null, last: null, log: [], err: null };
  if (isOff()) { F.off = 1; return; }

  function DIM() { return WIN.__tardisDim347 || null; }
  function TB() { return WIN.__tbox || null; }
  function S8() { return WIN.__tardisTrip348 || null; }
  function say(msg) { try { var f = WIN['toa' + 'st']; if (typeof f === 'function') f(msg); } catch (_) {} }
  function r1(v) { return Math.round(v * 10) / 10; }
  function gTop(x, z) {
    try { if (typeof groundTop === 'function') { var g = groundTop(Math.floor(x), Math.floor(z)); if (isFinite(g)) return g; } } catch (_) {}
    return null;
  }
  function snapshot() {
    var T = TB();
    if (T && T.S && T.S.on) return { x: T.S.x, y: T.S.y, z: T.S.z };
    return null;
  }
  function placeAt(x, y, z, playerInFlight) {
    var T = TB(), U = DIM();
    try {
      if (T && T.S) T.place(x, y, z);
      if (U && U.extPos) { U.extPos.x = x; U.extPos.y = y; U.extPos.z = z; }
      if (playerInFlight && typeof P !== 'undefined') { P.x = x; P.y = y + 1.4; P.z = z; P.vx = P.vy = P.vz = 0; P.fallTop = null; }
    } catch (e) { F.err = 'placeAt: ' + String(e); }
  }

  // Called right after the original cancel('land') ran. Restores the mid-air spot the
  // Stop tap happened at (undoing any snap) and starts a gentle vertical descent there.
  function beginLandHere(snap, dest, phase) {
    var U = DIM(), T = TB();
    if (!snap || !T || !T.S || !T.S.on) return false;
    var g = gTop(snap.x, snap.z);
    var ly = (g !== null) ? g + 1 : snap.y;
    if (ly > snap.y) ly = snap.y; // never lift up
    F.landings++;
    F.last = { cancel: [r1(snap.x), r1(snap.y), r1(snap.z)], groundY: r1(ly), dest: dest ? [r1(dest.x), r1(dest.z)] : null, phase: phase || null, landed: null };
    F.log.push({ ev: 'stopLandHere', at: F.last.cancel, groundY: F.last.groundY, dest: F.last.dest });
    placeAt(snap.x, snap.y, snap.z, true);
    try { if (T.parts && T.parts.all) T.parts.all.visible = (U ? U.flyView !== 'cockpit' : true); } catch (_) {}
    if (snap.y - ly < 0.3) { F.land = { x: snap.x, z: snap.z, y: ly, ly: ly, t: 0 }; finishLand(); return true; }
    try { if (U) { U.flying = true; U.flySpeed = 0; } } catch (_) {}
    F.land = { x: snap.x, z: snap.z, y: snap.y, y0: snap.y, ly: ly, t: 0 };
    say('Stopping - landing right here!');
    return true;
  }

  function finishLand() {
    var L = F.land; F.land = null;
    if (!L) return;
    var U = DIM(), T = TB();
    placeAt(L.x, L.ly, L.z, false);
    try {
      if (U) {
        U.flying = true; // let 347 settle the landing (player steps out in front of the doors, audio, HUD)
        if (typeof U.stopFly === 'function') U.stopFly(true);
        U.flying = false; U.spinning = false;
      }
    } catch (e) { F.err = 'finishLand: ' + String(e); }
    // pin the exact spot again (347 only settles when within 18 of the ground)
    placeAt(L.x, L.ly, L.z, false);
    try {
      if (typeof P !== 'undefined') { P.x = L.x + 1.8; P.y = L.ly + 0.05; P.z = L.z + 3.8; P.vx = P.vy = P.vz = 0; P.fallTop = null; }
      if (T && T.parts && T.parts.all) { T.parts.all.visible = true; T.parts.all.rotation.set(0, 0, 0); }
      var hud = document.getElementById('tardisFlyHud347'); if (hud) hud.style.display = 'none';
    } catch (_) {}
    F.landed++;
    if (F.last) F.last.landed = T && T.S ? [r1(T.S.x), r1(T.S.y), r1(T.S.z)] : null;
    F.log.push({ ev: 'landedHere', at: F.last && F.last.landed });
    try { var au = WIN.__tardisAudio347; if (au && typeof au.playMaterialize === 'function') au.playMaterialize(); } catch (_) {}
    say('TARDIS landed right here!');
  }

  function stepLand(dt) {
    var L = F.land, U = DIM(), T = TB();
    if (!L) return;
    if (!T || !T.S || !T.S.on) { F.land = null; return; }
    L.t += dt;
    var dist = L.y - L.ly;
    var speed = Math.max(7, Math.min(34, dist * 1.3));
    if (L.t < 0.25) speed *= Math.max(0.25, L.t / 0.25); // ease in
    L.y = Math.max(L.ly, L.y - speed * dt);
    try { if (U) U.flying = true; } catch (_) {}
    placeAt(L.x, L.y, L.z, true);
    try {
      if (T.parts && T.parts.all) {
        var s = WIN.__tardisTrip348; var a = (s && typeof s.spinAngle === 'number') ? s.spinAngle : T.parts.all.rotation.y;
        T.parts.all.rotation.set(0, a, 0);
      }
    } catch (_) {}
    if (L.y - L.ly < 0.15 || L.t > 25) finishLand();
  }

  // ---- wrap the 348 cancel so every Stop / Land (button or API) lands at the current spot
  var wrapped = false, origCancel = null;
  function wrapCancel() {
    var S = S8();
    if (wrapped || !S || typeof S.cancel !== 'function') return wrapped;
    origCancel = S.cancel;
    S.cancel = function (kind) {
      var snap = null, dest = null, phase = null;
      var isLand = (kind === undefined || kind === 'land');
      try { if (isLand && S.trip) { snap = snapshot(); dest = S.trip.dest; phase = S.trip.phase; } } catch (_) {}
      var r = origCancel.apply(this, arguments);
      try { if (snap) beginLandHere(snap, dest, phase); } catch (e) { F.err = 'cancel: ' + String(e); }
      return r;
    };
    S.cancel.__fix357 = 1;
    wrapped = true;
    return true;
  }

  // ---- frame hook: drive the gentle descent, hold still otherwise
  var hooked = false, lastMs = 0, hookFn = null;
  function hookFrame() {
    if (typeof updatePlayer !== 'function') return;
    // Stay the OUTERMOST updatePlayer wrapper: glx-tardis-trip-348 returns early from its own
    // wrapper during flight (stepManual), so if 348 (or anything else) wraps after us, our
    // descent would never be stepped and the TARDIS would hang in mid-air.
    if (hookFn && updatePlayer === hookFn) { hooked = true; return; }
    hooked = true;
    var prev = updatePlayer;
    var mine = function (dt) {
      if (F.land) {
        try {
          var now = performance.now();
          var real = lastMs ? (now - lastMs) / 1000 : (dt || 0.016);
          lastMs = now;
          stepLand(Math.min(0.25, Math.max(0.001, real)));
          return;
        } catch (e) { F.err = 'frame: ' + String(e); F.land = null; }
      } else lastMs = 0;
      return prev.apply(this, arguments);
    };
    mine.__fix357hook = 1;
    hookFn = mine;
    updatePlayer = mine;
    try { if (WIN.updatePlayer === prev) WIN.updatePlayer = mine; } catch (_) {}
    F.rehooks = (F.rehooks || 0) + 1;
  }

  // The pill button calls the private cancelTrip directly, so also catch its tap in the
  // capture phase (snapshot the mid-air spot BEFORE the tap is handled) and correct
  // right after the original handler ran.
  document.addEventListener('click', function (e) {
    try {
      var t = e.target;
      var b = t && t.closest ? t.closest('[data-testid="tardis-trip-stop"]') : null;
      if (!b) return;
      var S = S8();
      if (!S || !S.trip || F.land) return;
      var snap = snapshot(); if (!snap) return;
      var dest = S.trip.dest, phase = S.trip.phase, n0 = F.landings;
      setTimeout(function () {
        try { if (F.landings === n0 && !S.trip) beginLandHere(snap, dest, phase); } catch (er) { F.err = 'tap: ' + String(er); }
      }, 0);
    } catch (er) { F.err = 'tapCapture: ' + String(er); }
  }, true);

  // player grabs the stick / flight keys during the descent: hand over to manual flight right there
  function manualInput() {
    try {
      var jx = (typeof tjx !== 'undefined') ? tjx : 0, jy = (typeof tjy !== 'undefined') ? tjy : 0;
      if (Math.abs(jx) > 0.35 || Math.abs(jy) > 0.35) return true;
    } catch (_) {}
    return false;
  }
  setInterval(function () { try { if (F.land && manualInput()) { var L = F.land; F.land = null; placeAt(L.x, L.y, L.z, true); var U = DIM(); if (U) U.flying = true; } } catch (_) {} }, 120);

  var tries = 0;
  (function boot() {
    wrapCancel(); hookFrame();
    if (wrapped && hooked) {
      F.on = 1;
      // keep outermost for the lifetime of the page (only re-wraps if something wrapped after us)
      setInterval(function () { try { hookFrame(); } catch (e) { F.err = 'rehook: ' + String(e); } }, 250);
      return;
    }
    if (tries++ < 400) setTimeout(boot, 150);
  })();

  F.state = function () { return { rehooks: F.rehooks || 0, outer: hookFn === updatePlayer, on: F.on, off: F.off, landings: F.landings, landed: F.landed, landing: !!F.land, last: F.last, log: F.log.slice(-8), err: F.err }; };
})(typeof window !== 'undefined' ? window : this);
