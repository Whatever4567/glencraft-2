
/* GLX-ANIHURT (v1.2.200, Animations): taking damage now has a hit reaction instead of only the red flash.
   First person: the view kicks (pitch up and a roll to one side) and springs back (damped spring, ~0.35 s), bigger for bigger hits.
   Third person: the body flinches - the torso snaps back and the head jerks, then they spring back to the pose.
   Additive and draw-time only: applied just before the frame is drawn (after every other layer has placed the camera and
   posed the body) and put back right after, so movement, aiming, the arm rig, guns and grips see nothing change.
   Not while dead (the death fall owns that). Allocation-free. window.__noAniHurt = 1 turns it off. Stats: window.__aniHurt. */
(function aniHurt(W) {
  'use strict';
  const U = W.__aniHurt = {on: 0, err: null, ver: 'anihurt-1', n: 0, x: 0,
    cfg: {w: 26, z: 0.42, kick: 9.5, kickN: 2.2, kickMax: 22, pitch: 0.55, roll: 1.0, torso: 1.6, head: 2.4}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const CQ = new T.Quaternion(), TQ = new T.Quaternion(), HQ = new T.Quaternion(), q1 = new T.Quaternion(), E = new T.Euler();
  let x = 0, v = 0, last = 0, sgn = 1, savedCam = 0, tb = null, hb = null, lastHp = null;
  function kick(n) { const c = U.cfg; v += Math.min(c.kickMax, c.kick + c.kickN * Math.max(0, n)); sgn = -sgn; U.n++; }
  function step() {
    const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    try { const h = typeof hp === 'number' ? hp : null; if (h !== null && lastHp !== null && h < lastHp && !(typeof dead !== 'undefined' && dead) && !W.__noAniHurt) kick(lastHp - h); lastHp = h; } catch (_) {}
    if (dt > 0 && (x !== 0 || v !== 0)) { const c = U.cfg, n = Math.ceil(dt / 0.008), h = dt / n; for (let i = 0; i < n; i++) { v += (-c.w * c.w * x - 2 * c.z * c.w * v) * h; x += v * h; } if (Math.abs(x) < 1e-5 && Math.abs(v) < 1e-4) { x = 0; v = 0; } }
    U.x = +x.toFixed(4);
  }
  function sharedStep(buf, i, dt) {
    const c = U.cfg; let hx = buf[i], hv = buf[i + 1];
    if (dt > 0 && (hx !== 0 || hv !== 0)) { const n = Math.ceil(dt / 0.008), h = dt / n; for (let k = 0; k < n; k++) { hv += (-c.w * c.w * hx - 2 * c.z * c.w * hv) * h; hx += hv * h; } if (Math.abs(hx) < 1e-5 && Math.abs(hv) < 1e-4) { hx = 0; hv = 0; } }
    buf[i] = hx; buf[i + 1] = hv; return hx;
  }
  U.sharedStep = sharedStep;
  function apply(cam) {
    if (W.__noAniHurt || x === 0) return;
    try { if (typeof dead !== 'undefined' && dead) return; } catch (_) {}
    const c = U.cfg;
    if (typeof camMode !== 'undefined' && camMode === 0) {
      CQ.copy(cam.quaternion); savedCam = 1;
      E.set(x * c.pitch, 0, x * c.roll * sgn); q1.setFromEuler(E); cam.quaternion.multiply(q1); cam.updateMatrixWorld(true); U.on = 1;
    } else if (typeof worldModel !== 'undefined' && worldModel && worldModel.visible && worldModel.userData) {
      const u = worldModel.userData; tb = u.torso || null; hb = u.head || null;
      if (tb) { TQ.copy(tb.quaternion); E.set(-x * c.torso * 0.6, 0, x * c.torso * 0.25 * sgn); q1.setFromEuler(E); tb.quaternion.multiply(q1); tb.updateMatrix(); }
      if (hb) { HQ.copy(hb.quaternion); E.set(-x * c.head * 0.6, x * c.head * 0.3 * sgn, 0); q1.setFromEuler(E); hb.quaternion.multiply(q1); hb.updateMatrix(); }
      if (tb || hb) { worldModel.updateMatrixWorld(true); U.on = 1; }
    }
  }
  function restore(cam) {
    if (savedCam) { cam.quaternion.copy(CQ); cam.updateMatrixWorld(true); savedCam = 0; }
    if (tb || hb) { if (tb) { tb.quaternion.copy(TQ); tb.updateMatrix(); } if (hb) { hb.quaternion.copy(HQ); hb.updateMatrix(); } try { worldModel.updateMatrixWorld(true); } catch (_) {} tb = hb = null; }
    U.on = 0;
  }
  function install() {
    if (typeof renderer === 'undefined' || !renderer || typeof scene === 'undefined' || !scene || typeof camera === 'undefined') return false;
    if (renderer.render.__aniHurt) return true;
    const ob = scene.onBeforeRender;
    scene.onBeforeRender = function () {
      if (ob) { try { ob.apply(this, arguments); } catch (_) {} }
      if (arguments[2] === camera && !savedCam && !tb && !hb) { try { step(); apply(camera); } catch (e) { ERR('apply', e); try { restore(camera); } catch (_) {} } }
    };
    const pr = renderer.render;
    const w = function () { try { return pr.apply(this, arguments); } finally { if (savedCam || tb || hb) { try { restore(camera); } catch (e) { ERR('restore', e); } } } };
    w.__aniHurt = 1; Object.keys(pr).forEach(k => { if (!(k in w)) try { w[k] = pr[k]; } catch (_) {} });
    renderer.render = w;
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
