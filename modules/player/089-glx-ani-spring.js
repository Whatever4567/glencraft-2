
/* GLX-ANISPRING (v1.2.184, Animations step 4): landings ease in and out instead of snapping.
   Before: on landing the first-person camera dropped by up to 28 cm in a single frame (landDip) and the
   third-person body dropped 12 cm and bent its knees in one frame, then came back in a straight line.
   Now both go through a small damped spring (2.5 Hz, damping 0.55, semi-implicit, frame-rate independent):
   the dip builds over ~0.1 s, bottoms out and settles in under half a second with no bounce. First person:
   the spring value stands in for landDip only while a frame is drawn (camera height, the landing nod in
   Immersive movement, the look-down body), so the game's own landDip timing and physics are unchanged.
   Third person: the landing squash (__tpa.land) is re-timed the same way and its knee / hip / torso / arm
   / height parts are corrected by the difference; GLX-ANIGAIT reads the same value while running.
   Guns, the first-person hands and the camera bob are not touched. Allocation-free.
   window.__noAniSpring = 1 (at any time) turns it off. Stats: window.__aniSpring. */
(function aniSpring(W) {
  'use strict';
  const gunHeld = () => { try { return typeof GUN !== 'undefined' && !!GUN[selId]; } catch (_) { return false; } };
  const U = W.__aniSpring = {on: 0, err: null, ver: 'anispring-1', land: 0, cam: 0, raw: 0, hits: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const off = () => !!W.__noAniSpring;
  const W0 = 2 * Math.PI * 2.5, Z = 0.55;
  function spring(s, target, dt) { // semi-implicit Euler, sub-stepped so a slow frame stays stable
    const n = dt > 0.02 ? Math.ceil(dt / 0.016) : 1, h = dt / n;
    for (let i = 0; i < n; i++) { const a = -W0 * W0 * (s.y - target) - 2 * Z * W0 * s.v; s.v += a * h; s.y += s.v * h; }
  }
  const C = {y: 0, v: 0, last: 0}, L = {y: 0, v: 0, last: 0, raw: 0};
  // ---- first person: wrap render(); the spring stands in for landDip while the frame is drawn ----
  function stepCam() {
    const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (C.last || now))); C.last = now;
    let raw = 0; try { raw = +landDip || 0; } catch (_) { return null; }
    if (dt > 0) spring(C, raw, dt);
    if (raw < -0.02 && raw < (C.raw || 0) - 0.02) U.hits++;
    C.raw = raw; U.raw = +raw.toFixed(3); U.cam = +C.y.toFixed(3);
    return raw;
  }
  // ---- third person: re-time __tpa.land ----
  function stepLand() {
    const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (L.last || now))); L.last = now;
    const raw = W.__tpa ? +W.__tpa.land || 0 : 0; if (dt > 0) spring(L, raw * 1.3, dt);
    L.raw = raw; U.land = +Math.max(-0.2, L.y).toFixed(4);
  }
  let lastF = -1;
  function prePose(m) {
    let f = -2; try { f = renderer.info.render.frame; } catch (_) {}
    if (f === lastF) return;           // __tpa can pose twice in one frame: correct the controls once
    lastF = f;
    stepLand();
    const u = m.userData, d = U.land - L.raw; if (Math.abs(d) < 1e-4 || !u || !camMode) return;
    // __tpa: legs x -= up*0.9 with up += land*0.45 ; knee += land*0.8 ; torso x += land*0.15 ; arms x -= land*0.2 ; y -= land*0.12
    for (let i = 0; i < 2; i++) { const leg = u.legs && u.legs[i]; if (leg) { leg.rotation.x -= d * 0.405; const kn = leg.userData.kn; if (kn) kn.rotation.x += d * 0.8; }
      const a = u.arms && u.arms[i]; if (a && !a.userData.pilotTarget && !gunHeld()) a.rotation.x -= d * 0.2; }   // gun holds keep their own arms
    if (gunHeld()) return;   // gun holds keep their own upper body
    if (u.torso) u.torso.rotation.x += d * 0.15;
    m.position.y -= d * 0.12;
  }
  function isWorld(m) { try { return typeof worldModel !== 'undefined' && m === worldModel; } catch (_) { return false; } }
  function wrap(prior) {
    const w = function (model) {
      if (!off() && !gunHeld() && isWorld(model) && model.userData && model.userData.pilot) { U.on = 1; try { prePose(model); } catch (e) { ERR('pre', e); } }
      return prior.apply(this, arguments);
    };
    const g = function () { if (U.nest) return prior.apply(this, arguments); U.nest = 1; try { return w.apply(this, arguments); } finally { U.nest = 0; } };   // a second copy of this layer lower in the chain (another module re-wrapped on top) just passes through
    for (const k in prior) if (!(k in g)) try { g[k] = prior[k]; } catch (_) {}   // keep other modules' markers (mdlFace, mdlHair, ...)
    g.aniFlags = Object.assign({}, prior.aniFlags, {spring: 1}); return g;
  }
  function install() {
    const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return false;
    if (!(P1.sync.aniFlags && P1.sync.aniFlags.spring)) P1.sync = wrap(P1.sync);
    if (typeof render === 'function' && !render.aniSpring) {
      const rd = render; render = function () {
        if (off()) { U.on = 0; return rd.apply(this, arguments); }
        U.on = 1; let raw = null; try { raw = stepCam(); if (raw !== null) landDip = C.y; } catch (e) { ERR('cam', e); }
        try { return rd.apply(this, arguments); } finally { if (raw !== null) { try { landDip = raw; } catch (_) {} } }
      }; render.aniSpring = 1;
    }
    return true;
  }
  try { install(); let n = 0; const iv = setInterval(() => { try { const P1 = W.__pilot1235; if (P1 && P1.sync && !(P1.sync.aniFlags && P1.sync.aniFlags.spring)) install(); } catch (e) { ERR('install', e); } if (++n > 120) clearInterval(iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
