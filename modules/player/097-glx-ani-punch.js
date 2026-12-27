
/* GLX-ANIPUNCH (v1.2.193, Animations): the bare-hand punch in first person no longer dips to the bottom edge.
   Only for the EMPTY hand (nothing held) in first person, during the plain 'hit' swing. Guns, tools, held items,
   blocks, grip poses and the jitter fixes never enter this code (the gate below returns first), so they are unchanged.
   How: for that one swing the core hand curve's own punch offset is left out (strikeCurve answers 0 only while the
   core first-person hand runs for an empty-hand hit), and a new punch path is added on the spot where the core sets
   the hand (once per frame, before the arm is solved, so the arm, glove and fist follow it):
   wind-up (a short pull back and down, 0-45 ms), a fast strike forward toward the centre of the screen at about
   hand-rest height that peaks at ~95 ms with a slight overshoot, then a spring settle back to rest by the end of the swing.
   Nothing is deleted; the old curve is still used for every other swing and for third person.
   Allocation-free. window.__noAniPunch = 1 turns it off. Stats: window.__aniPunch. */
(function aniPunch(W) {
  'use strict';
  const U = W.__aniPunch = {on: 0, err: null, ver: 'anipunch-1', n: 0, act: 0, s: 0, who: null,
    cfg: {wind: 0.22, tW: 0.045, tS: 0.095, over: 1.08, tO: 0.13, tR: 0.28, und: 0.07,
      px: -0.18, py: 0.05, pz: -0.26, rx: -0.55, ry: -0.25, rz: 0.05, wpy: -0.03, wpz: 0.05}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const eOut = x => 1 - (1 - x) * (1 - x), eIn = x => x * x, eIO = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  let ctx = 0, wnd = 0, pos = null, rot = null;
  const D = [0, 0, 0, 0, 0, 0];
  // punch curve over elapsed seconds: s < 0 wind-up, s = 1 strike target, > 1 overshoot
  function curve(e) {
    const c = U.cfg;
    if (e < 0) return 0;
    if (e < c.tW) return -c.wind * eOut(e / c.tW);
    if (e < c.tS) return -c.wind + (c.over + c.wind) * eIn((e - c.tW) / (c.tS - c.tW));
    if (e < c.tO) return c.over + (1 - c.over) * eOut((e - c.tS) / (c.tO - c.tS));
    if (e < c.tR) { const u = (e - c.tO) / (c.tR - c.tO); return 1 - eIO(u) - c.und * Math.sin(Math.PI * clamp((u - 0.55) / 0.45, 0, 1)); }
    return 0;
  }
  U.curve = curve;
  function gate() {
    try {
      if (W.__noAniPunch || typeof camMode === 'undefined' || camMode !== 0) return false;
      if (typeof swingT === 'undefined' || !(swingT > 0) || swingKind !== 'hit') return false;
      if (typeof held === 'undefined' || !held || held.children.length !== 0) return false;
      if (typeof selId !== 'undefined' && selId) return false;
      if (W.__vm && W.__vm.on) return false;
      if (W.__swimHide || (typeof eatAnim !== 'undefined' && eatAnim > 0) || (typeof heldBy !== 'undefined' && heldBy)) return false;
      if (typeof hand === 'undefined' || !hand) return false;
      return true;
    } catch (_) { return false; }
  }
  const VS = T.Vector3.prototype.set, ES = T.Euler.prototype.set;
  function pSet(x, y, z) { try { delete this.set; } catch (_) {} if (!U.who) { try { U.who = String(new Error().stack).split('\n').slice(2, 3).join('').trim().slice(0, 120); } catch (_) {} }
    return VS.call(this, x + D[0], y + D[1], z + D[2]); }
  function rSet(x, y, z, o) { try { delete this.set; } catch (_) {} return ES.call(this, x + D[3], y + D[4], z + D[5], o); }
  function unshadow() { try { if (pos && Object.prototype.hasOwnProperty.call(pos, 'set')) delete pos.set; } catch (_) {} try { if (rot && Object.prototype.hasOwnProperty.call(rot, 'set')) delete rot.set; } catch (_) {} pos = rot = null; }
  function install() {
    if (typeof updateHand !== 'function' || typeof strikeCurve !== 'function') return false;
    if (updateHand.__aniPunch) return true;
    const sc = strikeCurve; U.sc0 = sc;
    const sc2 = function (t, wind) { if (ctx && wnd === 0) { wnd = 1; return 0; } return sc.apply(this, arguments); };
    sc2.__aniPunch = 1;
    try { strikeCurve = sc2; } catch (e) { ERR('sc', e); return false; }
    if (strikeCurve !== sc2) { U.err = U.err || 'strikeCurve not writable'; return true; }
    const uh = updateHand;
    const w = function (dt) {
      if (!gate()) { U.on = 0; return uh.apply(this, arguments); }
      try {
        const c = U.cfg, e = Math.max(0, (swingDur || 0.28) - Math.max(0, swingT)) + Math.min(0.05, dt || 0);   // the core counts this frame's dt first
        const s = curve(e), w0 = s < 0 ? -s / c.wind : 0, s1 = Math.max(0, s);
        D[0] = c.px * s1; D[1] = c.py * s1 + c.wpy * w0; D[2] = c.pz * s1 + c.wpz * w0;
        D[3] = c.rx * s1; D[4] = c.ry * s1; D[5] = c.rz * s1;
        U.s = +s.toFixed(3); U.e = +e.toFixed(3);
        pos = hand.position; rot = hand.rotation; pos.set = pSet; rot.set = rSet; ctx = 1; wnd = 0; U.on = 1; U.act++;
      } catch (err) { ERR('pre', err); unshadow(); ctx = 0; return uh.apply(this, arguments); }
      try { return uh.apply(this, arguments); } finally { ctx = 0; unshadow(); U.n++; }
    };
    w.__aniPunch = 1; Object.keys(uh).forEach(k => { if (!(k in w)) try { w[k] = uh[k]; } catch (_) {} });
    try { updateHand = w; } catch (e) { ERR('uh', e); }
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
