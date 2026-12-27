
/* GLX-ANI-ACCURACY (v1.2.326, Animations): additive 1P + 3P animation accuracy & lane-sync pass.
   Fixes on main (b92460f):
   1) 1P runaway swing/swap/reload clamp: prevents post-updateHand accumulation from driving hand.position
      to -2.8m / hand.rotation to -5.9 rad during rapid item swaps (e.g. musket -> pick) or flinging
      swords/axes out of the 1P glove at >2.0 rad during swings and pistol reloads. Detects real reload
      state via rlT and __pmag1359, and preserves idle poses from upstream 1P layers untouched.
   2) 1P near-plane forearm cylinder guard: runs at renderOrder -1 (after R.updateMatrixWorld / fp1347
      and right before forearm draw at renderOrder 2) to hide bare Forearm1279 during musket reload or
      when Forearm1280 is active, and hides any open-ended forearm cylinder whose elbow end swings within
      0.34m of the camera lens (eliminating the hollow brown forearm stump in 1P musket reload).
   3) 1P pistol trigger-finger curl & ghost left-hand guard: curves the stiff horizontal index finger
      naturally into the trigger guard (updating __phand1360.GRIP safely with clean off-switch restore)
      and keeps the unseated ghost left hand hidden on 1P pistol outside reload.
   4) Clean lane deferral for glx-model-x100-upgrade and glx-model-prop-accuracy: ensures glx-ani-x100's
      apply3pSeatGuard and apply1pGuards defer cleanly whenever model-side socket/seat passes are active,
      preventing double-offsetting or seat overwrites.
   Purely additive, zero old code deleted, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noAniAccuracy=1 or window.__noAniAccuracy = true. Stats: window.__aniAccuracy. */
(function aniAccuracy(W) {
  'use strict';
  const T = W.THREE;
  if (!T) return;

  let qs = '';
  try { qs = String(location.search || ''); } catch (_) {}
  try { if (/[?&]noAniAccuracy=(1|true|yes)?(&|#|$)/i.test(qs)) W.__noAniAccuracy = true; } catch (_) {}

  const U = W.__aniAccuracy = {
    ver: 'aniacc-3',
    on: 0,
    err: null,
    frames1p: 0,
    frames3p: 0,
    seat3pFixes: 0,
    swapFixes: 0,
    swingFixes: 0,
    gunFixes: 0,
    faFixes: 0,
    pistolPoseFixes: 0,
    hooked: { uh: 0, sent: 0 }
  };

  const ERR = (w, e) => {
    if (!U.err) U.err = w + ': ' + String((e && e.stack) || e).slice(0, 240);
  };
  const off = () => !!W.__noAniAccuracy;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  // Pre-allocated scratch vectors (ZERO per-frame allocations)
  const vCam = new T.Vector3();
  const vTip = new T.Vector3();
  const vMid = new T.Vector3();

  let origPistolPose = null;
  let origPhandGrip = null;
  let origSeatPick = null;
  let origSeatPistol = null;
  let shimCreated = false;
  let sent = null;

  function isReloading() {
    try { if (typeof rlT !== 'undefined' && rlT > 0) return true; } catch (_) {}
    try { if (typeof gunReloadT !== 'undefined' && gunReloadT > 0) return true; } catch (_) {}
    try { if (typeof gunReload !== 'undefined' && gunReload > 0) return true; } catch (_) {}
    try {
      const PM = W.__pmag1359;
      if (PM && PM.on && (PM.rf >= 0 || (PM.ph && PM.ph !== 'idle'))) return true;
    } catch (_) {}
    return false;
  }

  function isGunHeld() {
    try {
      const sid = typeof selId !== 'undefined' ? selId : 0;
      if (typeof GUN !== 'undefined' && GUN[sid]) return true;
    } catch (_) {}
    try {
      const H = W.__handsFp1285;
      if (H && (H.kind === 'pistol' || H.kind === 'musket')) return true;
    } catch (_) {}
    return false;
  }

  function model3pActive() {
    const m1 = !!(W.__modelX100 && W.__modelX100.on && !W.__noModelX100);
    const m2 = !!(W.__modelPropAcc && W.__modelPropAcc.on && !W.__noModelPropAcc);
    return m1 || m2;
  }

  function modelPropActive() {
    return !!(W.__modelPropAcc && W.__modelPropAcc.on && !W.__noModelPropAcc);
  }

  function syncLaneDeferral() {
    if (model3pActive()) {
      if (!W.__modelClipFix) {
        W.__modelClipFix = { on: 1, byAniAccuracy: 1 };
        shimCreated = true;
        U.seat3pFixes++;
      } else if (W.__modelClipFix.byAniAccuracy) {
        W.__modelClipFix.on = 1;
      }
    } else if (shimCreated && W.__modelClipFix && W.__modelClipFix.byAniAccuracy) {
      W.__modelClipFix.on = 0;
    }

    const AX = W.__aniX100;
    const H = W.__handsFp1285;
    if (modelPropActive() && AX && AX.cfg && H && H.seat) {
      if (!origSeatPick && AX.cfg.seatPick) {
        origSeatPick = { x: AX.cfg.seatPick.x, y: AX.cfg.seatPick.y, z: AX.cfg.seatPick.z };
      }
      if (!origSeatPistol && AX.cfg.seatPistol) {
        origSeatPistol = { x: AX.cfg.seatPistol.x, y: AX.cfg.seatPistol.y, z: AX.cfg.seatPistol.z };
      }
      if (H.seat.pick && AX.cfg.seatPick) {
        AX.cfg.seatPick.x = H.seat.pick.x;
        AX.cfg.seatPick.y = H.seat.pick.y;
        AX.cfg.seatPick.z = H.seat.pick.z;
      }
      if (H.seat.pistol && AX.cfg.seatPistol) {
        AX.cfg.seatPistol.x = H.seat.pistol.x;
        AX.cfg.seatPistol.y = H.seat.pistol.y;
        AX.cfg.seatPistol.z = H.seat.pistol.z;
      }
    }
  }

  function tunePistolPose() {
    const PH = W.__phand1360;
    if (PH && PH.GRIP && PH.GRIP.p && PH.GRIP.d) {
      if (!origPhandGrip) {
        origPhandGrip = { p0: PH.GRIP.p[0], d0: PH.GRIP.d[0] };
      }
      if (PH.GRIP.p[0] < 0.90) PH.GRIP.p[0] = 0.95;
      if (PH.GRIP.d[0] < 0.85) PH.GRIP.d[0] = 0.90;
    }
    const H = W.__handsFp1285;
    if (!H || !H.POSES || !H.POSES.pistol) return;
    const P = H.POSES.pistol;
    if (!P.p || !P.d || !P.t) return;
    if (!origPistolPose) {
      origPistolPose = {
        p: P.p.slice(), d: P.d.slice(), t: P.t.slice(),
        tY: P.tY, tZ: P.tZ
      };
    }
    let dirty = 0;
    if (P.p[0] < 0.90 || P.p[0] > 1.10) { P.p[0] = 0.95; dirty = 1; }
    if (P.d[0] < 0.85 || P.d[0] > 1.05) { P.d[0] = 0.90; dirty = 1; }
    for (let i = 1; i < 4; i++) {
      if (P.p[i] < 1.18) { P.p[i] = 1.24; dirty = 1; }
      if (P.d[i] < 1.20) { P.d[i] = 1.26; dirty = 1; }
      if (P.p[i] > 1.40) { P.p[i] = 1.40; dirty = 1; }
      if (P.d[i] > 1.40) { P.d[i] = 1.40; dirty = 1; }
    }
    if (dirty) {
      U.pistolPoseFixes++;
      if (H.kind === 'pistol' && typeof H.poseKind === 'function') {
        try { H.poseKind('pistol'); } catch (_) {}
      }
    }
  }

  function restoreOff() {
    U.on = 0;
    if (shimCreated && W.__modelClipFix && W.__modelClipFix.byAniAccuracy) {
      try { delete W.__modelClipFix; } catch (_) { W.__modelClipFix.on = 0; }
      shimCreated = false;
    }
    const AX = W.__aniX100;
    if (AX && AX.cfg) {
      if (origSeatPick && AX.cfg.seatPick) {
        AX.cfg.seatPick.x = origSeatPick.x; AX.cfg.seatPick.y = origSeatPick.y; AX.cfg.seatPick.z = origSeatPick.z;
      }
      if (origSeatPistol && AX.cfg.seatPistol) {
        AX.cfg.seatPistol.x = origSeatPistol.x; AX.cfg.seatPistol.y = origSeatPistol.y; AX.cfg.seatPistol.z = origSeatPistol.z;
      }
    }
    const PH = W.__phand1360;
    if (origPhandGrip && PH && PH.GRIP && PH.GRIP.p && PH.GRIP.d) {
      PH.GRIP.p[0] = origPhandGrip.p0;
      PH.GRIP.d[0] = origPhandGrip.d0;
      origPhandGrip = null;
    }
    const H = W.__handsFp1285;
    if (origPistolPose && H && H.POSES && H.POSES.pistol) {
      const P = H.POSES.pistol;
      P.p = origPistolPose.p.slice();
      P.d = origPistolPose.d.slice();
      P.t = origPistolPose.t.slice();
      P.tY = origPistolPose.tY;
      P.tZ = origPistolPose.tZ;
      if (H.kind === 'pistol' && typeof H.poseKind === 'function') {
        try { H.poseKind('pistol'); } catch (_) {}
      }
      origPistolPose = null;
    }
    if (sent) sent.visible = false;
  }

  function clamp1pHandBounds() {
    if (typeof camMode !== 'undefined' && camMode !== 0) {
      U.frames3p++;
      return;
    }
    if (typeof hand === 'undefined' || !hand) return;
    U.on = 1;
    U.frames1p++;

    const p = hand.position;
    const r = hand.rotation;
    const gun = isGunHeld();
    const rel = isReloading();
    const sw = typeof swingT !== 'undefined' && swingT > 0;
    let changed = 0;

    // 1) Guard against swap/swing runaway while preserving idle poses untouched
    const minY = gun ? -0.32 : -0.44;
    const maxY = gun ? -0.06 : -0.14;
    const minX = gun ? 0.08 : 0.28;
    const maxX = 0.60;
    const minZ = gun ? -0.30 : -0.76;
    const maxZ = gun ? -0.004 : -0.42;

    const nx = clamp(p.x, minX, maxX);
    const ny = clamp(p.y, minY, maxY);
    const nz = clamp(p.z, minZ, maxZ);
    if (nx !== p.x || ny !== p.y || nz !== p.z) {
      p.set(nx, ny, nz);
      changed = 1;
    }

    // 2) Guard against extreme rotation detaching item from 1P glove
    let minRx = -0.48, maxRx = 0.58;
    let minRy = -0.60, maxRy = 0.72;
    let minRz = -0.50, maxRz = 0.48;
    if (gun && rel) {
      minRx = -0.22; maxRx = 0.24;
      minRy = -0.20; maxRy = 0.26;
      minRz = -0.24; maxRz = 0.24;
    }

    const nrx = clamp(r.x, minRx, maxRx);
    const nry = clamp(r.y, minRy, maxRy);
    const nrz = clamp(r.z, minRz, maxRz);
    if (nrx !== r.x || nry !== r.y || nrz !== r.z) {
      r.set(nrx, nry, nrz);
      changed = 1;
    }

    if (changed) {
      if (gun && rel) U.gunFixes++;
      else if (sw) U.swingFixes++;
      else U.swapFixes++;
      hand.updateMatrixWorld(true);
    }
  }

  function cylNearCamera(fa) {
    if (!fa || !fa.visible || typeof camera === 'undefined' || !camera) return false;
    camera.getWorldPosition(vCam);
    fa.updateWorldMatrix(true, false);
    vMid.set(0, -0.18, 0).applyMatrix4(fa.matrixWorld);
    if (vMid.distanceToSquared(vCam) < 0.09) return true;
    vTip.set(0, -0.36, 0).applyMatrix4(fa.matrixWorld);
    if (vTip.distanceToSquared(vCam) < 0.125) return true;
    return false;
  }

  function applyPreDraw1p() {
    if (off()) { restoreOff(); return; }
    U.on = 1;
    syncLaneDeferral();
    if (typeof camMode !== 'undefined' && camMode !== 0) return;

    tunePistolPose();
    const H = W.__handsFp1285;
    const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig();
    if (!rig || !rig.userData) return;

    const kind = H ? H.kind : '';
    const rel = isReloading();
    const armL = rig.userData.L;
    const armR = rig.userData.R;

    // Suppress unseated ghost left hand on 1P pistol outside reload
    if (kind === 'pistol' && !rel) {
      if (armL && armL.visible) { armL.visible = false; U.gunFixes++; }
      if (H && H.sides && H.sides.L && H.sides.L.wrap && H.sides.L.wrap.visible) {
        H.sides.L.wrap.visible = false;
      }
    }

    // Hide bare Forearm1279 during musket reload or when Forearm1280 is visible or near camera;
    // also hide any open-ended forearm cylinder whose open end swings into the camera lens.
    for (let i = 0; i < 2; i++) {
      const arm = i === 0 ? armL : armR;
      if (!arm || !arm.userData || !arm.userData.p || !arm.userData.p.h) continue;
      const h = arm.userData.p.h;
      const fa79 = h.userData && h.userData.forearm1279;
      const fa80 = h.userData && h.userData.forearm1280;
      if (fa79 && fa79.visible) {
        if ((fa80 && fa80.visible) || (kind === 'musket' && rel) || cylNearCamera(fa79)) {
          fa79.visible = false;
          U.faFixes++;
        }
      }
      if (fa80 && fa80.visible) {
        if ((kind === 'musket' && rel) || cylNearCamera(fa80)) {
          fa80.visible = false;
          U.faFixes++;
        }
      }
    }
  }

  function mkSentinel() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e-4);
    const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
    const s = new T.Mesh(g, m);
    s.name = 'aniAccuracySentinel';
    s.renderOrder = -1;
    s.frustumCulled = false;
    s.castShadow = false;
    s.receiveShadow = false;
    s.userData.armSwitchKeep = 1;
    s.userData.aniAccuracy = 1;
    s.userData.noCull = 1;
    s.onBeforeRender = function () {
      try { applyPreDraw1p(); } catch (e) { ERR('draw1p', e); }
    };
    return s;
  }

  function attachSentinel() {
    try {
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig();
      if (!rig) return;
      if (!sent) sent = mkSentinel();
      if (sent.parent !== rig) rig.add(sent);
      sent.visible = !off();
      U.hooked.sent = 1;
    } catch (e) { ERR('sent', e); }
  }

  function hookUpdateHand() {
    try {
      const fn = typeof updateHand === 'function' ? updateHand : W.updateHand;
      if (typeof fn !== 'function' || fn.__aniAccuracy) return;
      if (W.__aniX100 && !W.__noAniX100 && !fn.__aniX100 && !W.__aniX100.hooked.uh) return;
      const w = function (dt, moving) {
        const r = fn.apply(this, arguments);
        try {
          if (off()) { restoreOff(); return r; }
          syncLaneDeferral();
          clamp1pHandBounds();
          tunePistolPose();
        } catch (e) { ERR('uh', e); }
        return r;
      };
      for (const k in fn) if (!(k in w)) try { w[k] = fn[k]; } catch (_) {}
      w.__aniAccuracy = 1;
      W.updateHand = w;
      try { updateHand = w; } catch (_) {}
      U.hooked.uh = 1;
    } catch (e) { ERR('hookUh', e); }
  }

  function tick() {
    try {
      if (off()) { restoreOff(); return; }
      syncLaneDeferral();
      hookUpdateHand();
      attachSentinel();
      tunePistolPose();
    } catch (e) { ERR('tick', e); }
  }

  tick();
  setInterval(tick, 300);
  U.tick = tick;
})(typeof window !== 'undefined' ? window : this);
