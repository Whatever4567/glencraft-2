
/* GLX-ANISWITCH2 (v1.2.192, Animations step 6a, second take): item switching lowers the old item, swaps at the bottom, raises the new one.
   Replaces the v1.2.188 deferral (GLX-ANISWITCH now passes straight through when this is present): deferring setHeld
   left __fpa gripping the new selection while the old mesh dropped away, so an empty hand showed for ~0.16 s.
   The first-person hand already dips on a switch (__fpa: sin(sw*PI)*0.35 down and back over 0.31 s), but the new
   mesh was shown from the very first frame, so it popped in at full height and then dipped. setHeld still swaps
   at once (selId, held and all gameplay are exactly as before); only the DRAW changes: until the dip reaches its
   bottom (sw = 0.5, about 0.16 s) the old item is drawn in the hand instead of the new one, so the old item goes
   down, the change happens at the bottom, and the new item comes up. The swap is put back after every frame.
   Guns (and the gun viewmodel), third person and forced rebuilds (heldId reset) are left exactly as before.
   window.__noAniSwitch = 1 turns it off (the v1.2.188 card-item hand guard stays in GLX-ANISWITCH). Stats: window.__aniSwitch2. */
(function aniSwitch(W) {
  'use strict';
  const U = W.__aniSwitch2 = {err: null, ver: 'aniswitch-2', kept: 0, drawnOld: 0, pass: 0, guard: 0, lastT: 0, on: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const isGun = id => { try { return typeof GUN !== 'undefined' && !!GUN[id]; } catch (_) { return false; } };
  const fpaOn = () => { try { return !!(W.__fpa && W.__fpa.on); } catch (_) { return false; } };
  const vmOn = () => { try { return !!(W.__vm && W.__vm.on); } catch (_) { return false; } };
  const ok = () => !W.__noAniSwitch && camMode === 0 && fpaOn() && !vmOn();
  let prevSet = null, keep = null, kt = 0, lastNow = 0, swapped = null;
  const KIDS = [];
  function idOf(k) { if (typeof k !== 'string') return null; const i = k.indexOf(':'); return i > 0 ? +k.slice(0, i) : null; }
  function wrapSet(id) {
    let hk0 = null, old = null; try { hk0 = heldId; old = held.children.length === 1 ? held.children[0] : null; } catch (_) {}
    const r = prevSet.apply(this, arguments);
    try {
      const a = idOf(hk0), now = held.children.length === 1 ? held.children[0] : null;
      if (ok() && old && now && now !== old && a !== null && String(a) !== String(id) && !isGun(a) && !isGun(id) && !(old.userData && old.userData.gun)) { keep = old; kt = 0; U.kept++; }
      else if (now !== old) { keep = null; U.pass++; }
    } catch (e) { ERR('set', e); keep = null; }
    try { if (W.__aniTile) __aniTile.tpFix(); } catch (_) {}
    return r;
  }
  function pre() {
    const now = performance.now() / 1000, dt = Math.min(0.05, Math.max(0, now - (lastNow || now))); lastNow = now;
    if (!keep) { U.on = 0; return; }
    kt += dt;
    if (!ok() || kt * 3.2 >= 0.5 || kt > 0.5 || held.children.length !== 1) { U.lastT = +kt.toFixed(3); keep = null; U.on = 0; return; }   // __fpa: sw += dt*3.2, the bottom of the dip is sw = 0.5
    // draw the old item in the hand for this frame only
    KIDS.length = 0; for (let i = 0; i < held.children.length; i++) KIDS.push(held.children[i]);
    for (const k of KIDS) { held.remove(k); }
    held.add(keep); swapped = keep; U.on = 1; U.drawnOld++;
  }
  function post() {
    if (!swapped) return; const o = swapped; swapped = null;
    held.remove(o); for (const k of KIDS) held.add(k); KIDS.length = 0;
  }
  function install() {
    if (typeof setHeld !== 'function' || typeof render !== 'function' || typeof held === 'undefined') return false;
    if (!setHeld.__aniSwitch2) { prevSet = setHeld; const w = function () { try { return wrapSet.apply(this, arguments); } catch (e) { ERR('set', e); keep = null; return prevSet.apply(this, arguments); } };
      w.__aniSwitch2 = 1; Object.keys(prevSet).forEach(k => { if (!(k in w)) try { w[k] = prevSet[k]; } catch (_) {} }); W.setHeld = w; try { setHeld = w; } catch (_) {} }
    if (!render.__aniSwitch2) { const pr = render; const r = function () { try { pre(); } catch (e) { ERR('pre', e); try { post(); } catch (_) {} } try { return pr.apply(this, arguments); } finally { try { post(); } catch (e) { ERR('post', e); } } };
      r.__aniSwitch2 = 1; Object.keys(pr).forEach(k => { if (!(k in r)) try { r[k] = pr[k]; } catch (_) {} }); W.render = r; try { render = r; } catch (_) {} }
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
