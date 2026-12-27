
/* GLX-ANIHANDMAGNET (v1.2.268, Animations): hands stay on what they hold, fingers never bend backwards, guns lag less.
   Runs once per drawn pass, at the very last moment before the first-person arms are drawn (a tiny invisible sentinel that
   draws first; nothing else is drawn by it), so it sits after every other pose layer (1347 musket seat, the gun grip, C350's
   viewmodel pass) without wrapping anything they own.
   - Gun carrier: the gun grip layer re-poses the gun inside the viewmodel pass after the scene matrices were already built, so
     the gun was drawn where it used to be while the hands were seated on the re-posed gun (hands floating beside the musket).
     The carrier's world matrices are refreshed here, so the drawn gun is the gun the hands are on.
   - Arms: the drawn forearm hangs rigidly off the hand, so when a later layer turned the hand (gun seats, tool grips) the
     forearm swung with it (lying across the screen). It is now turned about the wrist to point at an elbow solved from the
     shoulder (two-bone IK, elbow down and outward), with the wrist bend capped.
   - Fingers: the 1285 glove flex axis was flipped on some joints (positive curl bent them back); it is corrected, and every
     finger and thumb joint is clamped to flex 0..1.6 rad with no hyperextension.
   - Lag: the viewmodel coverage cull (a full traverse with per-mesh screen boxes every frame, guns only) runs when the view
     actually changes (held item, aim blend) or every 4th frame, re-hiding the same walls in between.
   Nothing deleted, allocation-free per frame. window.__noAniHandMagnet = 1 turns it all off; window.__noAniGunLag = 1 only the
   cull throttle. Stats: window.__aniHandMagnet. */
(function aniHandMagnet(W) {
  'use strict';
  const T = W.THREE; if (!T) return;
  const U = W.__aniHandMagnet = {ver: 'anihandmagnet-1', err: null, n: 0, carrier: 0, ik: 0, slide: 0, wristMax: 0, gapMm: 0, gapMaxMm: 0,
    flexFixed: 0, oor: 0, clamped: 0, cullFull: 0, cullSkip: 0, sentinel: 0, measure: 0,
    cfg: {wristLim: 1.05, flexMax: 1.6, thumbMin: -0.12, cullEvery: 4, cullDk: 0.04}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const off = () => !!W.__noAniHandMagnet;
  const V = () => new T.Vector3();
  const LU = 0.38, LF = 0.36, YAX = new T.Vector3(0, 1, 0);
  // temps
  const tM = new T.Matrix4(), tQ = new T.Quaternion(), tQ2 = new T.Quaternion(), tQ3 = new T.Quaternion();
  const vA = V(), vB = V();
  // ---------------- sentinel: our hook, first in the opaque list of whichever pass draws the arms ----------------
  let sent = null, sentRig = null;
  function mkSentinel() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e-4);
    const m = new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, depthTest: false});
    const s = new T.Mesh(g, m);
    s.name = 'aniHandMagnetSentinel'; s.renderOrder = -1e9; s.frustumCulled = false; s.castShadow = false; s.receiveShadow = false;
    s.userData.armSwitchKeep = 1; s.userData.aniHandMagnet = 1; s.userData.noCull = 1;
    s.onBeforeRender = onDraw;
    return s;
  }
  function attach() {
    try {
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig(); if (!rig) return;
      if (!sent) sent = mkSentinel();
      if (sent.parent !== rig) { rig.add(sent); sentRig = rig; U.sentinel++; }
      sent.visible = true;
    } catch (e) { ERR('attach', e); }
  }
  // ---------------- 1) stale gun carrier ----------------
  let ggFrames = -1;
  function staleFix() {
    try {
      if (typeof hand === 'undefined' || !hand || !hand.parent || !hand.visible) return;
      // the gun grip layer re-poses the gun carrier inside the viewmodel pass, after the scene matrices were built, and only
      // refreshes the carrier chain (updateWorldMatrix(true, false)), so the gun's own meshes kept last pose's matrices
      const G = W.__aniGunGrip; const f = G ? G.frames : 0;
      if (f === ggFrames) return; ggFrames = f;
      if (typeof held !== 'undefined' && held && held.parent) held.updateMatrixWorld(true); else hand.updateMatrixWorld(true);
      U.carrier++;
    } catch (e) { ERR('stale', e); }
  }
  // ---------------- 2) forearm follows the hand: aim the drawn forearm (1279 / 1280, rigid on the hand) at an IK elbow ----------------
  // The drawn first-person arm is the glove on the hand plus a straight forearm hung off the wrist along the hand's -Y.
  // When a later layer turns the hand (gun seats, tool grips), that forearm swung with it (e.g. lying across the screen).
  // Here the elbow is solved from the shoulder (two-bone, pole down and outward), the wrist bend is capped, and the forearm
  // is turned about the wrist to point at that elbow. Absolute target each frame, so nothing stacks.
  const wS = V(), wT = V(), wE = V(), wD = V(), wP = V(), wH = V(), wA0 = V(), qW = new T.Quaternion(), qPar = new T.Quaternion();
  const NY = new T.Vector3(0, -1, 0);
  function aimFa(fa, h, side, cfgLim) {
    if (!fa || !fa.visible || !fa.parent) return;
    if (!fa.userData.magQ0) fa.userData.magQ0 = fa.quaternion.clone();
    fa.updateWorldMatrix(true, false);
    wT.setFromMatrixPosition(fa.matrixWorld);                       // wrist end of the forearm
    // shoulder: the __fpa shoulder for this side, in the arm's space
    const arm = h.parent; if (!arm || !arm.userData || !arm.userData.p) return;
    wS.copy(arm.userData.p.up.position).applyMatrix4(arm.matrixWorld);
    wD.subVectors(wT, wS); let L = wD.length(); if (L < 0.05) return;
    const mx = LU + LF - 0.004; if (L > mx) { wS.addScaledVector(wD, (L - mx) / L); wD.multiplyScalar(mx / L); L = mx; U.slide++; }
    wD.multiplyScalar(1 / L);
    const ca = Math.max(-1, Math.min(1, (LU * LU + L * L - LF * LF) / (2 * LU * L))), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    // pole: down and outward in view space
    arm.parent.getWorldQuaternion(qPar);
    wP.set(side * 0.7, -1, 0.35).applyQuaternion(qPar);
    wP.addScaledVector(wD, -wP.dot(wD)); if (wP.lengthSq() < 1e-8) return; wP.normalize();
    wE.copy(wS).addScaledVector(wD, LU * ca).addScaledVector(wP, LU * sa);
    // forearm direction (wrist -> elbow), wrist bend capped against the hand's own back axis (-Y)
    wD.subVectors(wE, wT); if (wD.lengthSq() < 1e-8) return; wD.normalize();
    h.getWorldQuaternion(qW); wH.copy(NY).applyQuaternion(qW);       // straight-wrist forearm direction
    let ang = Math.acos(Math.max(-1, Math.min(1, wD.dot(wH))));
    const lim = cfgLim;
    if (ang > lim) { wA0.crossVectors(wH, wD); if (wA0.lengthSq() > 1e-10) { wA0.normalize(); wD.copy(wH).applyAxisAngle(wA0, lim); ang = lim; } }
    if (ang > U.wristMax) U.wristMax = +ang.toFixed(3);
    // current forearm axis in world, turn it onto wD about the wrist
    fa.getWorldQuaternion(qW); wA0.copy(NY).applyQuaternion(qW);
    tQ.setFromUnitVectors(wA0, wD);
    qW.premultiply(tQ);
    fa.parent.getWorldQuaternion(qPar); qPar.invert();
    fa.quaternion.copy(qPar.multiply(qW));
    fa.updateMatrixWorld(true);
    U.ik++;
  }
  function arm(a) {
    const p = a && a.userData && a.userData.p; if (!p || !p.h) return;
    if (!a.visible || !p.h.visible) return;
    const side = a.userData.side || 1, h = p.h;
    aimFa(h.userData.forearm1279, h, side, U.cfg.wristLim);
    aimFa(h.userData.forearm1280, h, side, U.cfg.wristLim);
  }
  function restoreFa() {
    try {
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig(); if (!rig) return;
      for (const S of ['R', 'L']) { const a = rig.userData[S], h = a && a.userData.p && a.userData.p.h; if (!h) continue;
        for (const fa of [h.userData.forearm1279, h.userData.forearm1280]) if (fa && fa.userData.magQ0) { fa.quaternion.copy(fa.userData.magQ0); fa.userData.magQ0 = null; } }
    } catch (_) {}
  }
  // ---------------- 3) fingers: flex axis + clamp ----------------
  const fixed = new WeakSet();
  function flexFix(bone) {
    const u = bone.userData; if (!u || !u.along || !u.dorsal || !u.flex || fixed.has(bone)) return;
    fixed.add(bone);
    vA.crossVectors(u.along, u.dorsal).negate(); if (vA.lengthSq() < 1e-8) return; vA.normalize();
    if (u.flex.dot(vA) < 0) { if (!u.flexOrigMag) u.flexOrigMag = u.flex.clone(); u.flex.copy(vA); U.flexFixed++; return 1; }
    return 0;
  }
  function clampBone(bone, lo, hi) {
    const u = bone && bone.userData; if (!u || !u.bindQ || !u.along || !u.dorsal) return 0;
    tQ.copy(u.bindQ).invert().multiply(bone.quaternion);       // rotation relative to bind
    vA.copy(u.along).applyQuaternion(tQ);
    const ang = Math.atan2(-vA.dot(u.dorsal), vA.dot(u.along)); // + toward the palm
    let to = ang; if (ang < lo) to = lo; else if (ang > hi) to = hi;
    if (to === ang) return 0;
    U.oor++;
    if (U.measure) return 0;
    vB.crossVectors(u.along, u.dorsal).negate().normalize();     // true flex axis
    tQ2.setFromAxisAngle(vB, to - ang);
    tQ3.copy(tQ2).multiply(tQ);                                  // corrected relative rotation
    bone.quaternion.copy(u.bindQ).multiply(tQ3);
    bone.updateMatrixWorld(true);
    U.clamped++;
    return 1;
  }
  let fingerTick = 0, repose = 0;
  function fingers(perFrame) {
    const H = W.__handsFp1285; if (!H || !H.sides) return;
    let anyFix = 0;
    for (let s = 0; s < 2; s++) {
      const st = H.sides[s ? 'L' : 'R']; if (!st) continue;
      if (!perFrame) {
        for (let i = 0; i < 4; i++) { if (st.prox[i]) anyFix |= flexFix(st.prox[i]) || 0; if (st.dist[i]) anyFix |= flexFix(st.dist[i]) || 0; }
        if (st.thumb[0]) anyFix |= flexFix(st.thumb[0]) || 0; if (st.thumb[1]) anyFix |= flexFix(st.thumb[1]) || 0;
        continue;
      }
      const hi = U.cfg.flexMax; let ch = 0;
      for (let i = 0; i < 4; i++) { ch += clampBone(st.prox[i], 0, hi); ch += clampBone(st.dist[i], 0, hi); }
      ch += clampBone(st.thumb[0], U.cfg.thumbMin, hi); ch += clampBone(st.thumb[1], 0, hi);
      // the skin matrices for this draw were built before us: rebuild them when a joint was clamped
      if (ch && st.skeleton) { try { st.skeleton.update(); } catch (_) {} }
    }
    if (anyFix && !U.measure) { try { if (H.poseKind && H.kind) H.poseKind(H.kind); repose++; U.repose = repose; } catch (e) { ERR('repose', e); } }
  }
  // ---------------- guard: the held item must stay near the lens; otherwise fall back to vanilla for 2 s ----------------
  let tripUntil = 0; const gV = V();
  function guard(cam) {
    try {
      if (typeof held === 'undefined' || !held) return true;
      const g = held.children[0]; if (!g) return true;
      g.updateWorldMatrix(true, false); gV.setFromMatrixPosition(g.matrixWorld);
      const c = cam && cam.matrixWorld ? cam.matrixWorld.elements : null; if (!c) return true;
      const dx = gV.x - c[12], dy = gV.y - c[13], dz = gV.z - c[14], d2 = dx * dx + dy * dy + dz * dz;
      const hs = (typeof hand !== 'undefined' && hand) ? hand.scale.x : 1;
      if (!(d2 < 4) || !isFinite(d2) || !(hs > 0.02 && hs < 50)) {
        U.trip = (U.trip || 0) + 1; tripUntil = performance.now() + 2000; restoreFa();
        U.tripInfo = {d: +Math.sqrt(d2).toFixed(2), hs: +(+hs).toFixed(4), gs: +g.scale.x.toFixed(4)};
        return false;
      }
    } catch (e) { ERR('guard', e); }
    return true;
  }
  // ---------------- per draw ----------------
  let lastFrame = -1;
  function onDraw(r, sc, cam) {
    if (off()) return;
    try {
      const fr = r && r.info && r.info.render ? r.info.render.frame : 0;
      if (fr === lastFrame) return; lastFrame = fr;
      if (typeof camMode !== 'undefined' && camMode !== 0) return;
      if (performance.now() < tripUntil) return;
      if (!guard(cam)) return;
      if (!W.__noAniMagStale) staleFix();
      const rig = sentRig; if (!rig || !rig.visible) return;
      if (!U.measure && !W.__noAniMagFa) { arm(rig.userData.R); arm(rig.userData.L); }
      if (!W.__noAniMagClamp) fingers(1);
      U.n++;
    } catch (e) { ERR('draw', e); }
  }
  // ---------------- lag: coverage cull throttle ----------------
  let cullWrapped = null, cullN = 0, lastK = -1, lastHeld = null, lastSel = -1;
  function wrapCull() {
    try {
      const hf = W.__heldFrame1251; if (!hf || typeof hf.cullVm !== 'function') return;
      if (hf.cullVm === cullWrapped) return;
      const orig = hf.cullVm;
      const f = function (root, cam) {
        if (off() || W.__noAniGunLag) return orig.apply(this, arguments);
        let k = 0; try { k = +((W.__vm && W.__vm.k) || 0); } catch (_) {}
        let hc = null, sl = -1; try { hc = held && held.children[0]; sl = selId; } catch (_) {}
        cullN++;
        if (cullN >= U.cfg.cullEvery || Math.abs(k - lastK) > U.cfg.cullDk || hc !== lastHeld || sl !== lastSel) {
          cullN = 0; lastK = k; lastHeld = hc; lastSel = sl; U.cullFull++;
          return orig.apply(this, arguments);
        }
        // in between: keep the cull's forced matrix update (some carriers do not auto-update and rely on it),
        // skip only the per-mesh screen boxes; the walls found last time stay hidden (others may have shown them again)
        try { if (root) root.updateMatrixWorld(true); if (cam) cam.updateMatrixWorld(true); } catch (_) {}
        const L = hf._culled; if (L) for (let i = 0; i < L.length; i++) if (L[i]) L[i].visible = false;
        U.cullSkip++;
        return hf.lastDump;
      };
      f.__aniHandMagnet = 1; cullWrapped = f; hf.cullVm = f;
    } catch (e) { ERR('cull', e); }
  }
  // ---------------- boot ----------------
  function tick() {
    if (off()) { if (sent) sent.visible = false; restoreFa(); return; }
    attach(); wrapCull();
    if (++fingerTick % 4 === 0) fingers(0);
  }
  try { setInterval(tick, 250); tick(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
