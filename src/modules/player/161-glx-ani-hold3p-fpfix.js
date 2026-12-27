
/* GLX-ANIHOLD3P-FPFIX (v1.2.288, Animations): the third-person body keeps moving after you switch from first person back to
   third person.
   Before: GLX-ANIGUNGRIP (1.2.250) keeps its scene hook last with a setter trap on scene.onBeforeRender: reading it returns
   its own hook, and any assignment REPLACES the chain it calls first. GLX-ANIHAND (1.2.187, the empty first-person hand)
   reads scene.onBeforeRender (getting the gun-grip hook), wraps it and assigns the wrapper on every first-person frame with
   an empty hand. The trap then made the gun-grip hook call the wrapper, which calls the gun-grip hook again: a loop that
   ends in a silently caught stack overflow every frame, and the original chain (the third-person animation __tpa and the
   pilot rig's __pilot1235.syncAll) was dropped for good. Back in third person nothing posed the player model, so the body
   and the arms holding an item stood frozen (and every frame paid for the overflow).
   Now the trap is replaced (same getter target, nothing deleted): an assigned function becomes the new outermost hook and
   chains to whatever it read, so the gun-grip hook and the chain under it are never replaced. Re-checked every 0.5 s
   (a new world scene gets the same treatment). Off: window.__noHoldAnim3pFpFix = 1 or ?noHoldAnim3pFpFix=1 (falls back
   to the old trap behaviour at once). Stats: window.__aniHold3pFpFix. */
(function aniHold3pFpFix(W) {
  'use strict';
  try { if (/[?&]noHoldAnim3pFpFix=1/.test(location.search)) W.__noHoldAnim3pFpFix = 1; } catch (_) {}
  const U = W.__aniHold3pFpFix = {ver: 'anihold3p-fpfix-1', on: 0, err: null, installs: 0, sets: 0, ignored: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const off = () => !!W.__noHoldAnim3pFpFix;
  function install() {
    try {
      if (typeof scene === 'undefined' || !scene || !scene.__aniGunGripTrap || scene.__aniHold3pFpFix === scene) return;
      const d = Object.getOwnPropertyDescriptor(scene, 'onBeforeRender');
      if (!d || typeof d.get !== 'function' || typeof d.set !== 'function' || !d.configurable) return;
      const og = d.get, os = d.set, sc = scene;
      let top = null;
      Object.defineProperty(sc, 'onBeforeRender', {
        configurable: true, enumerable: true,
        get: function () { if (off()) return og.call(this); return top || og.call(this); },
        set: function (fn) {
          if (off()) { top = null; return os.call(this, fn); }
          const base = og.call(this);
          if (!fn || fn === base || fn === top || fn.__aniGunGrip) { U.ignored++; return; }
          top = fn; U.sets++;          // fn wraps what it read (base or the previous top), so the chain stays whole
        }
      });
      sc.__aniHold3pFpFix = sc; U.installs++; U.on = 1;
    } catch (e) { ERR('install', e); }
  }
  install(); let n = 0; const iv = setInterval(() => { install(); if (++n > 100000) clearInterval(iv); }, 500);
})(typeof window !== 'undefined' ? window : this);
