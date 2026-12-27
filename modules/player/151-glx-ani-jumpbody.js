
/* GLX-ANIJUMPBODY (v1.2.269, Animations): jump and landing now move the body, not only the first-person hand.
   Phases, driven by the player's own ground state (physics is unchanged):
   - anticipation crouch: a short knee bend right as the jump launches (the jump itself is instant, so this is the launch compression);
   - takeoff arm swing: third-person arms swing up through the rise;
   - air tuck: knees draw up while airborne, stronger toward the apex and on the way down;
   - landing absorb: a crouch on landing scaled by window.__aniState.landImpact, easing out as that value decays.
   Added straight onto the pilot body's bones after every __pilot1235 sync (so it shows on the skinned body and comes after the
   gait foot plant), not onto the old control rig that sync copies from. Third person: thighs, knees and arm swing (the held item
   is re-placed on the hand); first person: the look-down legs. The kilt still caps the thigh. The body root is not lowered.
   Gun holds keep their arms. Nothing deleted. Allocation-free. window.__noAniJumpBody = 1 turns it off. Stats: window.__aniJumpBody. */
(function aniJumpBody(W) {
  'use strict';
  const U = W.__aniJumpBody = {on: 0, err: null, ver: 'anijumpbody-2', phase: 'idle', crouch: 0, arm: 0, tuck: 0, absorb: 0, jumps: 0, lands: 0, tp: 0, fp: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let wasG = true, airT = 0, sinceLand = 9, lastImpact = 0, lastNow = 0, lastFrame = -2;
  const PH = {antic: 0, arm: 0, tuck: 0, absorb: 0};
  const off = () => !!W.__noAniJumpBody;
  function gunHeld() { try { return typeof GUN !== 'undefined' && !!GUN[selId]; } catch (_) { return false; } }
  function tick() {
    const now = performance.now() / 1000;
    let dt = lastNow ? now - lastNow : 0.016;
    lastNow = now;
    let f = -1; try { f = renderer.info.render.frame; } catch (_) {}
    if (f === lastFrame) dt = 0; else lastFrame = f;
    dt = dt > 0 ? Math.min(0.1, dt) : 0;
    let g = true, vy = 0;
    try { g = !!P.onGround; vy = +P.vy || 0; } catch (_) {}
    if (wasG && !g && vy > 0.4) { airT = 0; U.jumps++; }
    if (!g) airT += dt;
    if (!wasG && g) { sinceLand = 0; U.lands++; try { lastImpact = W.__aniState ? +W.__aniState.landImpact || 0 : 0; } catch (_) { lastImpact = 0; } }
    else sinceLand += dt;
    wasG = g;
    let impact = 0;
    try { impact = W.__aniState ? +W.__aniState.landImpact || 0 : 0; } catch (_) {}
    if (impact > lastImpact) lastImpact = impact;
    // anticipation crouch: peaks ~70 ms after launch, gone by ~180 ms
    const antic = (!g && airT < 0.22) ? Math.sin(Math.PI * sst(0, 0.20, airT)) : 0;
    // takeoff arm swing: rises after the crouch, through the ascent
    const arm = (!g && vy > 0.2) ? sst(0.04, 0.16, airT) * (1 - sst(0.28, 0.48, airT)) : 0;
    // air tuck: builds once the launch crouch is done
    const tuck = !g ? sst(0.10, 0.32, airT) : 0;
    // landing absorb follows aniState.landImpact (0..1), which decays over ~0.4 s
    const absorb = g ? clamp(impact, 0, 1) : 0;
    U.crouch = Math.round(antic * 1000) / 1000;
    U.arm = Math.round(arm * 1000) / 1000;
    U.tuck = Math.round(tuck * 1000) / 1000;
    U.absorb = Math.round(absorb * 1000) / 1000;
    U.phase = !g ? (antic > 0.35 ? 'crouch' : (arm > 0.2 ? 'takeoff' : 'air')) : (absorb > 0.05 ? 'absorb' : 'idle');
    PH.antic = antic; PH.arm = arm; PH.tuck = tuck; PH.absorb = absorb; return PH;
  }
  // ---- bone adds, applied after every pilot sync (sync restores the bones to rest first, so nothing stacks) ----
  const T = W.THREE;
  const qA = T && new T.Quaternion(), qP = T && new T.Quaternion(), qR = T && new T.Quaternion(), vAx = T && new T.Vector3(), vL = T && new T.Vector3(), vW = T && new T.Vector3();
  const BN = {th: ['thigh.R', 'thigh.L'], sh: ['shin.R', 'shin.L'], ua: ['upper_arm.R', 'upper_arm.L']};
  const cacheB = new WeakMap();
  function bones(p) {
    let c = cacheB.get(p); if (c) return c;
    c = {th: [], sh: [], ua: [], fth: [], fsh: [], fua: [], sock: []};
    const nb = p.near && p.near.bones, fb = p.far && p.far.bones;
    for (let i = 0; i < 2; i++) {
      c.th[i] = nb && nb[BN.th[i]]; c.sh[i] = nb && nb[BN.sh[i]]; c.ua[i] = nb && nb[BN.ua[i]];
      c.fth[i] = fb && fb[BN.th[i]]; c.fsh[i] = fb && fb[BN.sh[i]]; c.fua[i] = fb && fb[BN.ua[i]];
      try { c.sock[i] = p.near.root.getObjectByName('weapon_grip_slot' + i) || null; } catch (_) { c.sock[i] = null; }
    }
    cacheB.set(p, c); return c;
  }
  // rotate a bone by ang about a world axis (premultiplied in world space)
  function rotW(b, axisW, ang) {
    if (!b || !ang) return;
    if (b.parent) { b.parent.getWorldQuaternion(qP); qP.invert(); vL.copy(axisW).applyQuaternion(qP); } else vL.copy(axisW);
    qA.setFromAxisAngle(vL.normalize(), ang); b.quaternion.premultiply(qA);
  }
  function copyFar(a, f) { if (a && f) f.quaternion.copy(a.quaternion); }
  function applyBones(wm, ph, tp) {
    const u = wm.userData, p = u && u.pilot; if (!p || !p.near) return 0;
    const c = bones(p); if (!c.th[0] || !c.th[1]) return 0;
    const kneeAdd = Math.min(0.85, ph.antic * 0.42 + ph.tuck * 0.55 + ph.absorb * 0.48);
    const thighAdd = Math.min(0.45, ph.antic * 0.18 + ph.tuck * 0.38 + ph.absorb * 0.16);
    if (kneeAdd + thighAdd < 1e-4 && !(tp && ph.arm > 1e-4)) return 0;
    wm.getWorldQuaternion(qR);
    vAx.set(1, 0, 0).applyQuaternion(qR);                 // model X in world: the thigh/knee flex axis
    const kilt = !(p.equipment && p.equipment[2]);
    for (let i = 0; i < 2; i++) {
      let a = SG.th * thighAdd;
      if (kilt && u.legs && u.legs[i]) { const x = u.legs[i].rotation.x, cx = Math.max(-0.52, Math.min(0.52, x)); a = Math.max(-0.52, Math.min(0.52, x + a)) - cx; } // the kilt still caps the thigh
      rotW(c.th[i], vAx, a);
      if (c.th[i]) c.th[i].updateMatrixWorld(true);
      rotW(c.sh[i], vAx, SG.kn * kneeAdd);
      if (c.sh[i]) c.sh[i].updateMatrixWorld(true);
      copyFar(c.th[i], c.fth[i]); copyFar(c.sh[i], c.fsh[i]);
    }
    if (tp && u.arms && !gunHeld() && ph.arm > 1e-4) {
      try { if (u.torso) { u.torso.getWorldQuaternion(qP); vAx.set(1, 0, 0).applyQuaternion(qP); } } catch (_) {}
      for (let slot = 0; slot < 2; slot++) {
        const a = u.arms[slot]; if (!a || (a.userData && a.userData.pilotTarget)) continue;
        const bi = slot ? 0 : 1;                           // arms[1] is the right arm (GLX-TPR1279), bones 'upper_arm.R'
        const b = c.ua[bi]; if (!b) continue;
        rotW(b, vAx, SG.ar * ph.arm * 0.55); b.updateMatrixWorld(true); copyFar(b, c.fua[bi]);
        // keep the held item on the hand: re-place the grip at its socket, as sync does
        const grip = a.userData.grip, sock = c.sock[1 - slot];
        if (grip && grip.parent && sock) { sock.getWorldPosition(vW); grip.parent.updateWorldMatrix(true, false); grip.position.copy(grip.parent.worldToLocal(vW)); grip.updateMatrixWorld(true); }
      }
    }
    return 1;
  }
  // flex signs (model-space X, as the legacy controls: a squat is thigh -x, knee +x): thigh forward, knee bend, arm forward. window.__aniJumpBodySign to retune.
  const SG = W.__aniJumpBodySign || {th: -1, kn: 1, ar: -1};
  function model() { try { return typeof worldModel !== 'undefined' ? worldModel : null; } catch (_) { return null; } }

  function wrapSync(prior) {
    const w = function (m) {
      const r = prior.apply(this, arguments);
      try {
        if (off() || !T) { U.on = 0; return r; }
        const wm = model(); if (!wm || m !== wm) return r;
        const ph = tick();
        const tp = !!(typeof camMode !== 'undefined' && camMode);
        if (applyBones(wm, ph, tp)) { U.on = 1; if (tp) U.tp++; else U.fp++; } else U.on = 0;
      } catch (e) { ERR('sync', e); }
      return r;
    };
    for (const k in prior) if (!(k in w)) try { w[k] = prior[k]; } catch (_) {}
    w.__aniJumpBody = 1;
    return w;
  }
  function install() {
    const P1 = W.__pilot1235;
    if (P1 && typeof P1.sync === 'function') { if (!P1.sync.__aniJumpBody) P1.sync = wrapSync(P1.sync); return true; }
    return false;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
