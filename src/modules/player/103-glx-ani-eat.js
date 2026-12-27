
/* GLX-ANIEAT (v1.2.204, Animations): using a held item in first person (the 1.1 s "bring it up" move) no longer
   throws the arm up past the top of the screen.
   Before: the core added its own raise on top of a full default swing, so the forearm filled the screen and
   the item left the top edge. Now, only while that use timer runs in first person (never for guns, never in
   third person), the swing's own offset is left out (strikeCurve answers 0 for the core hand only) and the
   hand eases (smootherstep, ~0.14 s) to a pose near the lower middle of the screen, the item tilted toward the
   camera, with a small quick bob (about 4.5 per second) while it is held there, then eases back to rest.
   Applied on the spot where the core sets the hand, once per frame, before the arm is solved, so the arm and
   glove follow it. Nothing is deleted. Allocation-free. window.__noAniEat = 1 turns it off. Stats: window.__aniEat. */
(function aniEat(W) {
  'use strict';
  const U = W.__aniEat = {on: 0, err: null, ver: 'anieat-1', n: 0, act: 0, w: 0, rest: [0, 0, 0, 0, 0, 0], restN: 0,
    cfg: {tIn: 0.14, tOut: 0.16, dur: 1.1, xMul: 0.3, dy: 0.06, dz: 0.03, rx: 0.45, ry: -0.3, rz: 0.12, bob: 0.012, bobR: 0.06, hz: 4.5}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const ss = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  let ctx = 0, pos = null, rot = null, wgt = 0, ph = 0, rec = 0;
  const R = U.rest;
  function isGun() {
    try {
      if (typeof GUN !== 'undefined' && typeof selId !== 'undefined' && GUN[selId]) return true;
      const c = held && held.children && held.children[0];
      if (c && c.userData && (c.userData.gun || c.userData.fp1347 === 'musket' || c.userData.fp1347 === 'pistol')) return true;
    } catch (_) {}
    return false;
  }
  function base() {
    try {
      if (W.__noAniEat || typeof camMode === 'undefined' || camMode !== 0) return false;
      if (typeof hand === 'undefined' || !hand || typeof held === 'undefined' || !held) return false;
      if (W.__vm && W.__vm.on) return false;
      if (W.__swimHide || (typeof heldBy !== 'undefined' && heldBy)) return false;
      if (isGun()) return false;
      return true;
    } catch (_) { return false; }
  }
  const VS = T.Vector3.prototype.set, ES = T.Euler.prototype.set;
  // record: the pose the core sets at rest (no swing, no use) is the reference the use pose is built from
  function pRec(x, y, z) { try { delete this.set; } catch (_) {} R[0] = x; R[1] = y; R[2] = z; return VS.call(this, x, y, z); }
  function rRec(x, y, z, o) { try { delete this.set; } catch (_) {} R[3] = x; R[4] = y; R[5] = z; U.restN++; return ES.call(this, x, y, z, o); }
  function pSet(x, y, z) {
    try { delete this.set; } catch (_) {}
    const c = U.cfg, w = wgt, b = Math.sin(ph) * c.bob * ss((wgt - 0.6) / 0.4);
    return VS.call(this, x + (R[0] * c.xMul - x) * w, y + (R[1] + c.dy + b - y) * w, z + (R[2] + c.dz - z) * w);
  }
  function rSet(x, y, z, o) {
    try { delete this.set; } catch (_) {}
    const c = U.cfg, w = wgt, b = Math.sin(ph) * c.bobR * ss((wgt - 0.6) / 0.4);
    return ES.call(this, x + (R[3] + c.rx + b - x) * w, y + (R[4] + c.ry - y) * w, z + (R[5] + c.rz - z) * w, o);
  }
  function unshadow() { try { if (pos && Object.prototype.hasOwnProperty.call(pos, 'set')) delete pos.set; } catch (_) {} try { if (rot && Object.prototype.hasOwnProperty.call(rot, 'set')) delete rot.set; } catch (_) {} pos = rot = null; }
  function install() {
    if (typeof updateHand !== 'function' || typeof strikeCurve !== 'function') return false;
    if (updateHand.__aniEat) return true;
    const sc = strikeCurve;
    const sc2 = function (t, wind) { if (ctx) return 0; return sc.apply(this, arguments); };
    sc2.__aniEat = 1;
    try { strikeCurve = sc2; } catch (e) { ERR('sc', e); return false; }
    if (strikeCurve !== sc2) { U.err = U.err || 'strikeCurve not writable'; return true; }
    const uh = updateHand;
    const w = function (dt) {
      let ea = 0;
      try { ea = typeof eatAnim !== 'undefined' ? eatAnim : 0; } catch (_) {}
      if (!base()) { U.on = 0; wgt = 0; return uh.apply(this, arguments); }
      if (!(ea > 0)) {
        U.on = 0; wgt = 0;
        let idle = false; try { idle = !(swingT > 0) && !(placeT > 0) && R && rec === 0; } catch (_) {}
        if (idle) { pos = hand.position; rot = hand.rotation; pos.set = pRec; rot.set = rRec; }
        try { return uh.apply(this, arguments); } finally { unshadow(); }
      }
      if (!U.restN) { U.on = 0; return uh.apply(this, arguments); }
      try {
        const c = U.cfg, d = Math.min(0.05, dt || 0), left = Math.max(0, ea - d), el = c.dur - left;
        wgt = ss(el / c.tIn) * ss(left / c.tOut); ph += d * c.hz * 6.283185307179586; if (ph > 1e4) ph -= 6.283185307179586 * 1000;
        U.w = +wgt.toFixed(3);
        pos = hand.position; rot = hand.rotation; pos.set = pSet; rot.set = rSet; ctx = 1; U.on = 1; U.act++;
      } catch (err) { ERR('pre', err); unshadow(); ctx = 0; return uh.apply(this, arguments); }
      try { return uh.apply(this, arguments); } finally { ctx = 0; unshadow(); U.n++; }
    };
    w.__aniEat = 1; Object.keys(uh).forEach(k => { if (!(k in w)) try { w[k] = uh[k]; } catch (_) {} });
    try { updateHand = w; } catch (e) { ERR('uh', e); }
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
