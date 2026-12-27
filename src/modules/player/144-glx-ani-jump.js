
/* GLX-ANIJUMP (v1.2.257, Animations): the first-person hand now reacts to jumping and landing.
   Before: the hand stayed glued to the screen while the body jumped and landed. Now a small damped spring
   (about 2.9 Hz, slightly under-damped so it settles with one soft bounce) moves the hand: on take-off it lags
   down a little as the body goes up; on landing it dips in proportion to the landing speed (capped) and springs
   back, with a matching small wrist tilt. Added after the core (and inner layers) set the hand, once per frame,
   so later layers cannot wipe it. Never for guns (their hold is untouched), never while swimming, riding or in a
   vehicle. Nothing deleted. Allocation-free. window.__noAniJump = 1 turns it off. Stats: window.__aniJump. */
(function aniJump(W) {
  'use strict';
  const U = W.__aniJump = {on: 0, err: null, ver: 'anijump-1', n: 0, lands: 0, jumps: 0, y: 0,
    cfg: {w: 16, z: 0.55, jump: -1.15, land: 0.36, landMax: 2.6, minVy: 2.2, rx: 1.15, cap: 0.075, air: 0.0075}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  let x = 0, v = 0, was = true, lastVy = 0, airVy = 0, tgt = 0;
  function isGun() {
    try {
      if (typeof GUN !== 'undefined' && typeof selId !== 'undefined' && GUN[selId]) return true;
      const c = held && held.children && held.children[0];
      if (c && c.userData && (c.userData.gun || c.userData.fp1347 === 'musket' || c.userData.fp1347 === 'pistol')) return true;
    } catch (_) {}
    return false;
  }
  function ok() {
    try {
      if (W.__noAniJump || typeof camMode === 'undefined' || camMode !== 0 || typeof hand === 'undefined' || !hand) return false;
      if (typeof P === 'undefined' || !P) return false;
      // __vm.on is set by the viewmodel overlay pass every frame even with no gun, so it is not a gun test. isGun() is.
      if (W.__swimHide || (typeof swimming !== 'undefined' && swimming) || (typeof heldBy !== 'undefined' && heldBy)) return false;
      if (typeof riding !== 'undefined' && riding) return false;
      if (isGun()) return false;
      return true;
    } catch (_) { return false; }
  }
  function step(dt) {
    const c = U.cfg; let left = Math.min(0.1, dt || 0);
    while (left > 1e-6) { const h = left > 0.008 ? 0.008 : left; left -= h; v += (-c.w * c.w * (x - tgt) - 2 * c.z * c.w * v) * h; x += v * h; }
    if (x > c.cap) { x = c.cap; if (v > 0) v = 0; } else if (x < -c.cap) { x = -c.cap; if (v < 0) v = 0; }
  }
  function install() {
    if (typeof updateHand !== 'function') return false;
    if (updateHand.__aniJump) return true;
    const uh = updateHand;
    const w = function (dt) {
      let g = true, vy = 0;
      try { g = !!P.onGround; vy = +P.vy || 0; } catch (_) {}
      const r = uh.apply(this, arguments);   // core and inner layers set the hand first; the spring is added after, so it stacks with place / hit-stop
      try {
        if (!ok()) { x = 0; v = 0; tgt = 0; airVy = 0; was = g; lastVy = vy; U.y = 0; U.on = 0; return r; }
        const c = U.cfg;
        if (was && !g && vy > 0.5) { v += c.jump; U.jumps++; }
        // landing can zero P.vy in the same frame, so use the fastest downward speed seen while airborne
        if (!g && vy < airVy) airVy = vy;
        if (!was && g) {
          const fall = Math.min(lastVy, airVy);
          if (fall < -c.minVy) { v -= Math.min(c.landMax, (-fall - c.minVy + 1) * c.land); U.lands++; }
          airVy = 0;
        }
        was = g; lastVy = vy;
        // opposite the vertical speed while airborne: lags down on the way up, floats up on the way down
        tgt = g ? 0 : Math.max(-c.cap, Math.min(c.cap, -vy * c.air));
        step(dt);
        if (Math.abs(x) < 1e-5 && Math.abs(v) < 1e-4) { x = 0; v = 0; }
        U.y = Math.round(x * 10000) / 10000;
        if (x !== 0) { hand.position.y += x; hand.rotation.x += x * c.rx; U.on = 1; } else U.on = 0;
        U.n++;
      } catch (err) { ERR('post', err); }
      return r;
    };
    w.__aniJump = 1; Object.keys(uh).forEach(k => { if (!(k in w)) try { w[k] = uh[k]; } catch (_) {} });
    try { updateHand = w; } catch (e) { ERR('uh', e); }
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
