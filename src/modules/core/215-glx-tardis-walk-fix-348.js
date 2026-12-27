
/* ======================================================================================
   GLX-TARDIS-WALK-FIX-348 (Glencraft v1.2.348 candidate)
   Bug: inside the v1.2.347 dedicated TARDIS interior, the phone touch joystick did nothing.
   glx-tardis-dimension-347's interior mover (stepInteriorMove) reads the bare names joyX / joyY,
   which do not exist anywhere in the game; the real touch joystick writes tjx / tjy. So only
   keyboard keys moved the player inside, and on the Nothing Phone (touch only) the player
   was stuck on the spot. Same typo exists in the flight mover (touchHold buttons cover it).
   Fix (additive): publish window.joyX / window.joyY from the real tjx / tjy every frame while
   inside the interior, so the existing 347 interior mover (speed, console / wall / floor
   collision, door auto-exit) receives the touch joystick. Desktop WASD is untouched.
   Off-switch: ?noTardisWalkFix=1 | window.__noTardisWalkFix = 1 | localStorage.glen_notardiswalkfix = '1'
   ====================================================================================== */
(function glxTardisWalkFix348(WIN) {
  'use strict';
  if (!WIN || WIN.__tardisWalkFix348) return;
  function isOff() {
    try { if (WIN.__noTardisWalkFix) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noTardisWalkFix') || q.get('notardiswalkfix');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notardiswalkfix') === '1') return true; } catch (_) {}
    return false;
  }
  var F = WIN.__tardisWalkFix348 = { v: 348, on: 0, off: 0, hooked: 0, feeds: 0, joyX: 0, joyY: 0, err: null };
  if (isOff()) { F.off = 1; return; }
  F.on = 1;

  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function feed() {
    try {
      var D = WIN.__tardisDim347;
      if (!D || !D.active || isOff()) return;
      var jx = 0, jy = 0;
      try { if (typeof tjx !== 'undefined') jx = num(tjx); } catch (_) {}
      try { if (typeof tjy !== 'undefined') jy = num(tjy); } catch (_) {}
      if (Math.abs(jx) < 0.02) jx = 0;
      if (Math.abs(jy) < 0.02) jy = 0;
      WIN.joyX = jx;
      WIN.joyY = jy;
      F.joyX = jx; F.joyY = jy;
      if (jx || jy) F.feeds++;
    } catch (e) { if (!F.err) F.err = String(e && e.message || e).slice(0, 160); }
  }

  function install() {
    try {
      if (typeof updatePlayer !== 'function') { setTimeout(install, 150); return; }
      var D = WIN.__tardisDim347;
      // Wait until the 347 interior hook is in place so this wrapper stays the outermost one.
      if (!D || (!D._hooked && !D.off)) { setTimeout(install, 150); return; }
      if (updatePlayer.__twf348) { F.hooked = 1; return; }
      var prev = updatePlayer;
      var wrapped = function () {
        feed();
        return prev.apply(this, arguments);
      };
      wrapped.__twf348 = 1;
      updatePlayer = wrapped;
      try { WIN.updatePlayer = wrapped; } catch (_) {}
      F.hooked = 1;
    } catch (e) { F.err = String(e && e.message || e).slice(0, 160); }
  }
  // Keep outermost if a later wrapper is ever added, and keep feeding between frames.
  setTimeout(install, 400);
  /* v1.2.355: no infinite updatePlayer re-wrap ping-pong */

  F.stats = function () {
    var D = WIN.__tardisDim347;
    return { v: 348, on: F.on, off: F.off, hooked: F.hooked, feeds: F.feeds, joyX: F.joyX, joyY: F.joyY, active: !!(D && D.active), err: F.err };
  };
})(typeof window !== 'undefined' ? window : this);
