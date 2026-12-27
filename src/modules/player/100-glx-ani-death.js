
/* GLX-ANIDEATH (v1.2.199, Animations): dying now looks like dying. Before, the view and the body just froze upright under the
   "You died" panel. Now, in first person the view drops to the ground and rolls onto its side; in third person the body
   topples sideways from the feet, pivoting on them. Both fall like a weight (gravity ease-in, ~0.45 s), land with a small
   damped bounce (follow-through), and lie still until you respawn.
   The side it falls to is the open side (it checks the blocks beside you), so the body never goes through a wall; with walls
   on both sides it only slumps a little. Draw-time only: the camera and the body root are moved just before the frame is drawn,
   after every other layer has placed them, and put back right after, so the game, the arm rig, guns and grips see nothing change.
   Not used while riding or swimming. Allocation-free. window.__noAniDeath = 1 turns it off. Stats: window.__aniDeath. */
(function aniDeath(W) {
  'use strict';
  const U = W.__aniDeath = {on: 0, err: null, ver: 'anideath-1', n: 0, t: 0, side: 0, u: 0,
    cfg: {tFall: 0.45, bAmp: 0.07, bK: 9, bW: 22, roll: 1.25, tpRoll: 1.45, minEye: 0.3, lift: 0.14, slump: 0.35}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const RP = new T.Vector3(), RQ = new T.Quaternion(), CP = new T.Vector3(), CQ = new T.Quaternion(), q1 = new T.Quaternion(), ZA = new T.Vector3(0, 0, 1);
  let wasDead = false, t0 = 0, side = 0, amt = 1, saved = 0, savedCam = 0, root = null;
  function curve(t) {
    const c = U.cfg;
    if (t <= 0) return 0;
    if (t < c.tFall) { const x = t / c.tFall; return x * x; }
    const s = t - c.tFall; return 1 - c.bAmp * Math.exp(-s * c.bK) * Math.sin(s * c.bW);
  }
  U.curve = curve;
  function free(x, y, z) { try { return !solid(Math.floor(x), Math.floor(y), Math.floor(z)); } catch (_) { return true; } }
  function pickSide() {
    // the player's right in world space: the camera looks along (-sin yaw, -cos yaw); right = (cos yaw, -sin yaw)
    const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const ok = s => free(P.x + rx * s * 0.9, P.y + 0.4, P.z + rz * s * 0.9) && free(P.x + rx * s * 1.6, P.y + 0.4, P.z + rz * s * 1.6) && free(P.x + rx * s * 0.9, P.y + 1.2, P.z + rz * s * 0.9);
    U.chk = [ok(1) ? 1 : 0, ok(-1) ? 1 : 0, Math.floor(P.x + rx * 0.9), Math.floor(P.y + 0.4), Math.floor(P.z + rz * 0.9)];
    if (ok(1)) { side = 1; amt = 1; } else if (ok(-1)) { side = -1; amt = 1; } else { side = 1; amt = U.cfg.slump; }
  }
  function active() {
    try {
      if (W.__noAniDeath || typeof dead === 'undefined' || !dead || !started) return false;
      if ((typeof riding !== 'undefined' && riding) || (typeof swimming !== 'undefined' && swimming)) return false;
      return true;
    } catch (_) { return false; }
  }
  function track() {
    let d = false; try { d = typeof dead !== 'undefined' && !!dead; } catch (_) {}
    if (d && !wasDead) { t0 = performance.now(); try { pickSide(); } catch (e) { ERR('side', e); side = 1; amt = U.cfg.slump; } U.side = side * amt; U.n++; }
    wasDead = d;
  }
  // body: after every onBeforeRender layer has posed the player model
  function body() {
    if (!active() || typeof camMode === 'undefined' || camMode === 0 || typeof worldModel === 'undefined' || !worldModel || !worldModel.visible) return;
    const t = (performance.now() - t0) / 1000, u = curve(t) * amt, c = U.cfg; U.t = +t.toFixed(3); U.u = +u.toFixed(3);
    root = worldModel; RP.copy(root.position); RQ.copy(root.quaternion); saved = 1;
    q1.setFromAxisAngle(ZA, -side * c.tpRoll * u); root.quaternion.multiply(q1);
    root.position.y += c.lift * Math.min(1, u);
    root.updateMatrix(); root.updateMatrixWorld(true); U.on = 1;
  }
  function cam() {
    if (!active() || typeof camMode === 'undefined' || camMode !== 0) return;
    const t = (performance.now() - t0) / 1000, u = curve(t) * amt, c = U.cfg; U.t = +t.toFixed(3); U.u = +u.toFixed(3);
    CP.copy(camera.position); CQ.copy(camera.quaternion); savedCam = 1;
    const drop = Math.max(0, camera.position.y - (P.y + c.minEye));
    camera.position.y -= drop * Math.min(1.02, u);
    q1.setFromAxisAngle(ZA, side * c.roll * u); camera.quaternion.multiply(q1);
    camera.updateMatrixWorld(true); U.on = 1;
  }
  function restore() {
    if (saved && root) { root.position.copy(RP); root.quaternion.copy(RQ); root.updateMatrix(); root.updateMatrixWorld(true); }
    if (savedCam) { camera.position.copy(CP); camera.quaternion.copy(CQ); camera.updateMatrixWorld(true); }
    saved = 0; savedCam = 0; root = null; U.on = 0;
  }
  function install() {
    if (typeof renderer === 'undefined' || !renderer || typeof scene === 'undefined' || !scene || typeof camera === 'undefined') return false;
    if (renderer.render.__aniDeath) return true;
    const ob = scene.onBeforeRender;
    scene.onBeforeRender = function () {
      if (ob) { try { ob.apply(this, arguments); } catch (_) {} }
      if (arguments[2] === camera && !saved && !savedCam) { try { track(); body(); cam(); } catch (e) { ERR('apply', e); try { restore(); } catch (_) {} } }
    };
    const pr = renderer.render;
    const w = function () { try { return pr.apply(this, arguments); } finally { if (saved || savedCam) { try { restore(); } catch (e) { ERR('restore', e); } } } };
    w.__aniDeath = 1; Object.keys(pr).forEach(k => { if (!(k in w)) try { w[k] = pr[k]; } catch (_) {} });
    renderer.render = w;
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
