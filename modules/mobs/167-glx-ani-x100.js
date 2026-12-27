
/* GLX-ANIX100 (v1.2.325, Animations): additive x100 animation polish pass for 1P, 3P, and mobs.
   1) Swings (1P & 3P): 4-phase anticipation windup, power snap-through, brief impact follow-through, and damped recovery
      for pick, axe, sword, and unarmed swings, with matched 3P torso/shoulder twist and arm drive.
   2) Reloads & Firing (1P & 3P): snappy recoil kick and damped muzzle settle, rhythmic reload cadence, rock-solid grip
      seating, zero floating hands, and zero ghost left hand on pistol outside reload.
   3) Walking & Sprinting (1P & 3P): smooth idle-to-walk-to-sprint velocity blending, figure-eight 1P weapon sway,
      diagonal sprint tuck and subtle bank, plus 3P counter-swinging shoulders, hips, and forward sprint lean.
   4) Item Swaps (1P & 3P): smooth equip/unequip dip-and-raise transition with damped settle curve, enforcing clean
      Forearm1279 / linen sleeve Forearm1280 visibility with zero forearm drop.
   5) Mob Movement: weighty locomotion with stride pitch/bank/bob, smooth turn banking, head tracking and idle
      breathing, plus hostile attack anticipation and lunge using cached part references.
   6) Zero Clipping & Zero Ghost Hands Guard: standalone + fully compatible with glx-ani-item-fix & glx-model-clip-fix.
   Purely additive, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noAniX100=1 or window.__noAniX100 = true. Stats: window.__aniX100. */
(function aniX100(W) {
  'use strict';
  const T = W.THREE;
  if (!T) return;

  let qs = '';
  try { qs = String(location.search || ''); } catch (_) {}
  try { if (/[?&]noAniX100=(1|true|yes)?(&|#|$)/i.test(qs)) W.__noAniX100 = true; } catch (_) {}

  const U = W.__aniX100 = {
    ver: 'anix100-1',
    on: 0,
    err: null,
    frames1p: 0,
    frames3p: 0,
    mobFrames: 0,
    mobsPosed: 0,
    swings1p: 0,
    swings3p: 0,
    reloads: 0,
    swaps: 0,
    seat3p: 0,
    ghostLHidden: 0,
    faFixed: 0,
    hooked: { uh: 0, sync: 0, mobs: 0, sent: 0, fire: 0 },
    cfg: {
      seatPick:   { x: -0.055, y: -0.030, z: 0.030 },
      seatPistol: { x:  0.000, y:  0.040, z: 0.000 },
      elbowML:    [-0.26, -0.46, -0.08]
    }
  };

  const ERR = (w, e) => {
    if (!U.err) U.err = w + ': ' + String((e && e.stack) || e).slice(0, 240);
  };
  const off = () => !!W.__noAniX100;
  const skOff = () => !!(W.__noSkHands || /[?&]noSkHands=1/i.test(qs));

  const PI = Math.PI;
  const TAU = PI * 2;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const wrapAngle = (a) => {
    if (!isFinite(a)) return 0;
    while (a > PI) a -= TAU;
    while (a < -PI) a += TAU;
    return a;
  };

  // 4-phase weighty swing curve: anticipation windup -> explosive snap-through -> brief impact hold -> damped recovery
  function swingCurve(t) {
    t = clamp(t, 0, 1);
    if (t < 0.22) {
      const u = t / 0.22;
      return -0.38 * (1 - (1 - u) * (1 - u));
    }
    if (t < 0.42) {
      const u = (t - 0.22) / 0.20;
      const p = u * u * u;
      return -0.38 + 1.46 * p;
    }
    if (t < 0.56) {
      const u = (t - 0.42) / 0.14;
      return 1.08 - 0.10 * u + Math.sin(u * PI * 2) * 0.035;
    }
    const u = (t - 0.56) / 0.44;
    const ease = 1 - Math.pow(1 - u, 3);
    const settle = Math.sin(u * PI * 1.5) * (1 - u) * 0.06;
    return 0.98 * (1 - ease) - settle;
  }

  // Smooth swap dip-and-raise with gentle damped settle
  function swapDipCurve(t) {
    t = clamp(t, 0, 1);
    const dip = Math.sin(t * PI);
    const settle = t > 0.65 ? Math.sin(((t - 0.65) / 0.35) * PI) * 0.045 : 0;
    return dip - settle;
  }

  // ---- Pre-allocated scratch math objects (zero per-frame allocations) ----
  const vP = new T.Vector3();
  const vA = new T.Vector3();
  const vB = new T.Vector3();
  const AX = new T.Vector3(1, 0, 0);
  const AY = new T.Vector3(0, 1, 0);
  const AZ = new T.Vector3(0, 0, 1);
  const qH = new T.Quaternion();
  const qS = new T.Quaternion();
  const qP = new T.Quaternion();
  const qD = new T.Quaternion();
  const qT = new T.Quaternion();
  const qCur = new T.Quaternion();
  const qM = new T.Quaternion();
  const qB = new T.Quaternion();
  const eS = new T.Euler(0, 0, 0, 'YXZ');

  // ---- Shared player motion & combat state (pre-allocated) ----
  const ST = {
    lastT: 0,
    dt: 0.016,
    lastPx: 0,
    lastPz: 0,
    hasPos: 0,
    velSm: 0,
    sprintSm: 0,
    airSm: 0,
    wasGround: 1,
    landDip: 0,
    phase: 0,
    lastSel: null,
    swapT: 1,
    gunKick: 0,
    gunKickVel: 0,
    reloadSm: 0,
    reloadPh: 0
  };

  // ---- Guard / Table tuning state ----
  const CAP = {
    pick: [0.32, 0.21], p761: [0.32, 0.21], p760: [0.32, 0.21],
    sword: [0.32, 0.21], bucket: [0.32, 0.21], torch: [0.32, 0.21],
    axe: [0.32, 0.21], shovel: [0.32, 0.21], hoe: [0.32, 0.21],
    pistol: [0.22, 0.13], musket: [0.27, 0.16], support: [0.07, 0.04]
  };
  const POSE_KEYS = ['pick', 'p761', 'p760', 'sword', 'bucket', 'torch', 'axe', 'shovel', 'hoe', 'pistol', 'musket', 'support'];
  const PICK_KEYS = ['pick', 'p761', 'p760'];
  const CAP_P = 1.40, CAP_D = 1.40, CAP_T0 = 1.10, CAP_T1 = 1.00;
  let origML = null;
  let origSeat = null;
  let hidL = false;
  let sent = null;

  // 3P non-gun palm-side socket clearance table (mirrors modelClipFix for standalone safety)
  const SEAT3P = {
    tool:     { p: [0, 0.02, 0.03], r: [0.12, PI / 2, 0], s: 0.72, out: 0.030, fing: 0, tool: 1 },
    axe:      { p: [0, 0.02, 0.03], r: [0.12, PI / 2, 0], s: 0.74, out: 0.030, fing: 0, tool: 1 },
    sword:    { p: [0, 0.00, 0.04], r: [0.38, PI / 2, 0.05], s: 0.82, out: 0.048, fing: 0, tool: 1 },
    claymore: { p: [0, 0.01, 0.03], r: [0.15, PI / 2, 0], s: 0.85, out: 0.048, fing: 0, tool: 1 },
    block:    { p: [0, 0.02, 0.06], r: [0.20, 0.50, 0], s: 0.90, out: 0.070, fing: 0.010, tool: 0 },
    bucket:   { p: [0, 0.04, 0.05], r: [0.15, 0, 0], s: 0.85, out: 0.055, fing: 0, tool: 0 },
    light:    { p: [0, 0.02, 0.05], r: [-0.30, 0, 0], s: 0.90, out: 0.055, fing: 0, tool: 0 },
    torch:    { p: [0, 0.03, 0.04], r: [0.20, 0, 0], s: 0.85, out: 0.045, fing: 0, tool: 0 }
  };

  function isReloading() {
    try { if (typeof gunReloadT !== 'undefined' && gunReloadT > 0) return true; } catch (_) {}
    try { if (typeof gunReload !== 'undefined' && gunReload > 0) return true; } catch (_) {}
    try { const PM = W.__pm1359; if (PM && PM.on && PM.p > 0.001) return true; } catch (_) {}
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

  function swingProgress() {
    try {
      if (typeof swingT === 'undefined' || !(swingT > 0)) return -1;
      let dur = 0.3;
      if (typeof swingDur !== 'undefined' && swingDur > 0) dur = swingDur;
      else if (typeof swingD !== 'undefined' && swingD > 0) dur = swingD;
      return clamp(1 - swingT / dur, 0, 1);
    } catch (_) {
      return -1;
    }
  }

  function stepSharedState(dtHint) {
    const now = performance.now() / 1000;
    if (ST.lastT > 0 && (now - ST.lastT) < 0.002) return;
    const rawDt = ST.lastT > 0 ? (now - ST.lastT) : (dtHint || 0.016);
    ST.lastT = now;
    const dt = clamp(rawDt, 0.001, 0.06);
    ST.dt = dt;

    let spd = 0;
    let onG = 1;
    let spr = 0;
    try {
      if (typeof P !== 'undefined' && P) {
        if (ST.hasPos) {
          const dx = P.x - ST.lastPx;
          const dz = P.z - ST.lastPz;
          spd = Math.hypot(dx, dz) / dt;
          if (!isFinite(spd) || spd > 20) spd = 0;
        }
        ST.lastPx = P.x;
        ST.lastPz = P.z;
        ST.hasPos = 1;
        onG = P.onGround ? 1 : 0;
      }
    } catch (_) {}
    try {
      const A = W.__aniState;
      if (A && typeof A.speed === 'number' && isFinite(A.speed)) {
        spd = Math.max(spd, A.speed);
      }
    } catch (_) {}
    try { if (typeof sprinting !== 'undefined' && sprinting && spd > 0.3) spr = 1; } catch (_) {}

    const kVel = 1 - Math.exp(-dt * 11);
    ST.velSm += (clamp(spd / 4.8, 0, 1.4) - ST.velSm) * kVel;
    ST.sprintSm += (spr - ST.sprintSm) * (1 - Math.exp(-dt * 8));
    ST.airSm += ((1 - onG) - ST.airSm) * (1 - Math.exp(-dt * 10));

    if (!ST.wasGround && onG) {
      ST.landDip = 1;
    }
    ST.wasGround = onG;
    if (ST.landDip > 0.001) ST.landDip *= Math.exp(-dt * 12);
    else ST.landDip = 0;

    ST.phase += dt * (4.2 + ST.velSm * 4.8 + ST.sprintSm * 2.4) * clamp(ST.velSm * 1.4, 0, 1);
    if (ST.phase > TAU * 64) ST.phase -= TAU * 64;

    // Item swap tracking
    try {
      const sid = typeof selId !== 'undefined' ? selId : null;
      if (sid !== null) {
        if (ST.lastSel !== null && sid !== ST.lastSel) {
          ST.swapT = 0;
          U.swaps++;
        }
        ST.lastSel = sid;
      }
    } catch (_) {}
    if (ST.swapT < 1) {
      ST.swapT = Math.min(1, ST.swapT + dt / 0.28);
    }

    // Recoil spring & reload cadence
    try {
      if (typeof recoil !== 'undefined' && recoil > 0.05 && ST.gunKick < recoil * 0.85) {
        ST.gunKick = Math.min(1.2, recoil);
        ST.gunKickVel = 2.4;
      }
    } catch (_) {}
    if (ST.gunKick > 0.0005 || Math.abs(ST.gunKickVel) > 0.001) {
      const acc = -95 * ST.gunKick - 16 * ST.gunKickVel;
      ST.gunKickVel += acc * dt;
      ST.gunKick += ST.gunKickVel * dt;
      if (ST.gunKick < -0.12) ST.gunKick = -0.12;
      if (Math.abs(ST.gunKick) < 0.0008 && Math.abs(ST.gunKickVel) < 0.004) {
        ST.gunKick = 0;
        ST.gunKickVel = 0;
      }
    }

    const rel = isReloading() ? 1 : 0;
    ST.reloadSm += (rel - ST.reloadSm) * (1 - Math.exp(-dt * 12));
    if (ST.reloadSm > 0.01) {
      ST.reloadPh += dt * 7.5;
      if (ST.reloadPh > TAU * 32) ST.reloadPh -= TAU * 32;
      U.reloads++;
    } else {
      ST.reloadPh = 0;
    }
  }

  // ---- 1P Guard & Table Tuning ----
  function tunePose(P, c) {
    if (!P || !P.p || !P.d || !P.t) return 0;
    let ch = 0;
    if (P.tY > c[0]) { P.tY = c[0]; ch = 1; }
    if (P.tZ > c[1]) { P.tZ = c[1]; ch = 1; }
    for (let i = 0; i < 4; i++) {
      if (P.p[i] > CAP_P) { P.p[i] = CAP_P; ch = 1; }
      if (P.d[i] > CAP_D) { P.d[i] = CAP_D; ch = 1; }
    }
    if (P.t[0] > CAP_T0) { P.t[0] = CAP_T0; ch = 1; }
    if (P.t[1] > CAP_T1) { P.t[1] = CAP_T1; ch = 1; }
    return ch;
  }

  function restoreOff() {
    U.on = 0;
    const itemFixActive = !!(W.__aniItemFix && W.__aniItemFix.on && !W.__noItemAnimFix);
    if (!itemFixActive) {
      const GP = W.__aniGunPose;
      if (origML && GP && GP.cfg && GP.cfg.elbow && GP.cfg.elbow.mL) {
        GP.cfg.elbow.mL[0] = origML[0];
        GP.cfg.elbow.mL[1] = origML[1];
        GP.cfg.elbow.mL[2] = origML[2];
      }
      if (hidL) {
        hidL = false;
        try {
          const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig();
          if (rig && rig.userData && rig.userData.L) rig.userData.L.visible = true;
          const H = W.__handsFp1285;
          if (H && H.sides && H.sides.L && H.sides.L.wrap) H.sides.L.wrap.visible = true;
        } catch (_) {}
      }
      if (origSeat) {
        try {
          const H = W.__handsFp1285;
          if (H && H.seat) {
            for (let i = 0; i < PICK_KEYS.length; i++) {
              const k = PICK_KEYS[i];
              if (origSeat[k] && H.seat[k]) {
                H.seat[k].x = origSeat[k].x;
                H.seat[k].y = origSeat[k].y;
                H.seat[k].z = origSeat[k].z;
              }
            }
            if (origSeat.pistol && H.seat.pistol) {
              H.seat.pistol.x = origSeat.pistol.x;
              H.seat.pistol.y = origSeat.pistol.y;
              H.seat.pistol.z = origSeat.pistol.z;
            }
          }
        } catch (_) {}
      }
    }
    if (sent) sent.visible = false;
  }

  function apply1pGuards() {
    if (off()) { restoreOff(); return; }
    U.on = 1;
    const GP = W.__aniGunPose;
    if (GP && GP.cfg && GP.cfg.elbow && GP.cfg.elbow.mL) {
      const ml = GP.cfg.elbow.mL, t = U.cfg.elbowML;
      if (!origML) origML = [ml[0], ml[1], ml[2]];
      if (ml[0] !== t[0] || ml[1] !== t[1] || ml[2] !== t[2]) {
        ml[0] = t[0]; ml[1] = t[1]; ml[2] = t[2];
        U.faFixed++;
      }
    }
    const H = W.__handsFp1285, SK = W.__skHands;
    if (!skOff() && H && H.POSES && H.attached && SK && SK.applied >= 1) {
      let dirty = 0;
      for (let i = 0; i < POSE_KEYS.length; i++) {
        const k = POSE_KEYS[i];
        if (tunePose(H.POSES[k], CAP[k])) dirty = 1;
      }
      const MH = W.__fp1347 && W.__fp1347.mh;
      if (MH) {
        if (tunePose(MH.rPose, CAP.musket)) dirty = 1;
        if (tunePose(MH.lPose, CAP.support)) dirty = 1;
      }
      const AH = W.__aniHand;
      if (AH && AH.cfg && AH.cfg.thY > 0.08) AH.cfg.thY = 0.08;
      if (dirty && H.poseKind && H.kind) H.poseKind(H.kind);

      if (H.seat) {
        if (!origSeat) {
          origSeat = {};
          for (let i = 0; i < PICK_KEYS.length; i++) {
            const k = PICK_KEYS[i];
            if (H.seat[k]) origSeat[k] = { x: H.seat[k].x || 0, y: H.seat[k].y || 0, z: H.seat[k].z || 0 };
          }
          if (H.seat.pistol) origSeat.pistol = { x: H.seat.pistol.x || 0, y: H.seat.pistol.y || 0, z: H.seat.pistol.z || 0 };
        }
        const sp = U.cfg.seatPick;
        for (let i = 0; i < PICK_KEYS.length; i++) {
          const s = H.seat[PICK_KEYS[i]];
          if (s && (s.x !== sp.x || s.y !== sp.y || s.z !== sp.z)) {
            s.x = sp.x; s.y = sp.y; s.z = sp.z;
          }
        }
        const sg = U.cfg.seatPistol, ps = H.seat.pistol;
        if (ps && (ps.x !== sg.x || ps.y !== sg.y || ps.z !== sg.z)) {
          ps.x = sg.x; ps.y = sg.y; ps.z = sg.z;
        }
      }
    }
  }

  function applyPreDraw1p() {
    if (off()) { restoreOff(); return; }
    if (typeof camMode !== 'undefined' && camMode !== 0) return;
    apply1pGuards();
    const H = W.__handsFp1285;
    const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig();
    if (!rig || !rig.userData) return;
    const kind = H ? H.kind : '';
    const armL = rig.userData.L;
    const armR = rig.userData.R;

    // Hide unseated ghost left hand on 1P pistol outside reload
    if (kind === 'pistol' && !isReloading()) {
      if (armL && armL.visible) { armL.visible = false; hidL = true; U.ghostLHidden++; }
      if (H && H.sides && H.sides.L && H.sides.L.wrap && H.sides.L.wrap.visible) {
        H.sides.L.wrap.visible = false;
        hidL = true;
      }
    } else if (hidL) {
      hidL = false;
      if (kind === 'musket' || isReloading()) {
        if (armL) armL.visible = true;
        if (H && H.sides && H.sides.L && H.sides.L.wrap) H.sides.L.wrap.visible = true;
      }
    }

    // Keep bare Forearm1279 hidden whenever linen sleeve Forearm1280 is visible (both L and R)
    if (armL && armL.userData && armL.userData.p && armL.userData.p.h) {
      const hL = armL.userData.p.h;
      const fa79 = hL.userData && hL.userData.forearm1279;
      const fa80 = hL.userData && hL.userData.forearm1280;
      if (fa79 && fa80 && fa80.visible && fa79.visible) {
        fa79.visible = false;
        U.faFixed++;
      }
    }
    if (armR && armR.userData && armR.userData.p && armR.userData.p.h) {
      const hR = armR.userData.p.h;
      const fa79 = hR.userData && hR.userData.forearm1279;
      const fa80 = hR.userData && hR.userData.forearm1280;
      if (fa79 && fa80 && fa80.visible && fa79.visible) {
        fa79.visible = false;
        U.faFixed++;
      }
    }
  }

  // ---- 1P Motion Polish Layer (runs right after updateHand) ----
  function apply1pMotion() {
    if (off()) return;
    if (!W.__noLoadFix330 && (typeof started === 'undefined' || !started)) return;
    if (typeof camMode !== 'undefined' && camMode !== 0) return;
    if (typeof hand === 'undefined' || !hand) return;
    U.frames1p++;

    const gun = isGunHeld();
    let dx = 0, dy = 0, dz = 0, rx = 0, ry = 0, rz = 0;

    // 1) Fluid figure-eight stride sway + sprint diagonal tuck + landing dip
    const moveW = clamp(ST.velSm, 0, 1.15);
    const spW = ST.sprintSm;
    const gunScale = gun ? 0.45 : 1.0;
    const ph = ST.phase;

    if (W.__noLoadFix330) {
      dx += Math.sin(ph) * 0.016 * moveW * gunScale;
      dy += (-Math.abs(Math.cos(ph)) * 0.014 + Math.sin(ph * 2) * 0.004) * moveW * gunScale;
      rz += Math.sin(ph) * 0.032 * moveW * gunScale;
      rx += Math.cos(ph * 2) * 0.018 * moveW * gunScale;

      if (spW > 0.005) {
        const tuck = spW * (gun ? 0.55 : 1.0);
        dx -= 0.058 * tuck;
        dy -= 0.042 * tuck;
        dz -= 0.025 * tuck;
        rx -= 0.16 * tuck;
        ry += 0.34 * tuck;
        rz += 0.22 * tuck + Math.sin(ph) * 0.045 * tuck;
      }
    }

    if (ST.landDip > 0.002) {
      dy -= ST.landDip * 0.045 * gunScale;
      rx -= ST.landDip * 0.09 * gunScale;
    }

    // 2) Item swap dip-and-raise with damped settle
    if (ST.swapT < 0.999) {
      const d = swapDipCurve(ST.swapT);
      dy -= d * 0.16;
      dz += d * 0.05;
      rx -= d * 0.42;
      rz += d * 0.12;
    }

    // 3) Weighty 4-phase 1P swing polish
    const sk = swingProgress();
    if (sk >= 0 && !gun) {
      U.swings1p++;
      const c = swingCurve(sk);
      const kind = typeof swingKind !== 'undefined' ? swingKind : 'hit';
      if (kind === 'slashR') {
        dx -= c * 0.09;
        dy += c * 0.02;
        dz -= c * 0.08;
        rx -= c * 0.24;
        ry += c * 0.36;
        rz += c * 0.34;
      } else if (kind === 'slashL') {
        dx += c * 0.08;
        dy += c * 0.02;
        dz -= c * 0.07;
        rx -= c * 0.22;
        ry -= c * 0.34;
        rz -= c * 0.30;
      } else if (kind === 'smash') {
        dx -= c * 0.05;
        dy -= c * 0.06;
        dz -= c * 0.11;
        rx -= c * 0.42;
        ry += c * 0.10;
      } else if (kind === 'axe') {
        dx -= c * 0.06;
        dy -= c * 0.05;
        dz -= c * 0.09;
        rx -= c * 0.36;
        ry += c * 0.16;
        rz += c * 0.18;
      } else if (kind === 'chop') {
        dx -= c * 0.04;
        dy -= c * 0.04;
        dz -= c * 0.08;
        rx -= c * 0.32;
        ry += c * 0.12;
      } else {
        dx -= c * 0.05;
        dz -= c * 0.10;
        rx -= c * 0.22;
        ry += c * 0.18;
        rz += c * 0.12;
      }
    }

    // 4) Gun firing recoil & rhythmic reload motion
    if (gun) {
      if (Math.abs(ST.gunKick) > 0.001) {
        const k = ST.gunKick;
        dz += k * 0.075;
        dy += k * 0.024;
        rx += k * 0.26;
        rz += k * 0.06;
      }
      if (ST.reloadSm > 0.01) {
        const rw = ST.reloadSm;
        const rph = ST.reloadPh;
        dx -= 0.035 * rw;
        dy -= (0.045 + Math.sin(rph) * 0.014) * rw;
        rx += (0.18 + Math.cos(rph) * 0.06) * rw;
        ry += 0.24 * rw;
        rz += (0.28 + Math.sin(rph * 0.5) * 0.07) * rw;
      }
    }

    hand.position.x += dx;
    hand.position.y += dy;
    hand.position.z += dz;
    hand.rotation.x += rx;
    hand.rotation.y += ry;
    hand.rotation.z += rz;
  }

  // ---- 3P Rig Cache & Bone Helpers (zero per-frame traverse, zero allocations) ----
  const rigCache = new WeakMap();
  const strip = (n) => String(n || '').replace(/[.:s]/g, '');

  function getRigRefs(root) {
    let c = rigCache.get(root);
    if (c) return c;
    c = {
      pelvis: null, spine1: null, spine2: null, neck: null, head: null,
      clavL: null, clavR: null, uaL: null, uaR: null, faL: null, faR: null,
      handR: null, sock: null
    };
    root.traverse((o) => {
      const k = strip(o.name);
      if (!c.pelvis && k === 'pelvis') c.pelvis = o;
      else if (!c.spine1 && k === 'spine001') c.spine1 = o;
      else if (!c.spine2 && k === 'spine002') c.spine2 = o;
      else if (!c.neck && k === 'neck') c.neck = o;
      else if (!c.head && k === 'head') c.head = o;
      else if (!c.clavL && k === 'clavicleL') c.clavL = o;
      else if (!c.clavR && k === 'clavicleR') c.clavR = o;
      else if (!c.uaL && k === 'upper_armL') c.uaL = o;
      else if (!c.uaR && k === 'upper_armR') c.uaR = o;
      else if (!c.faL && k === 'forearmL') c.faL = o;
      else if (!c.faR && k === 'forearmR') c.faR = o;
      else if (!c.handR && (k === 'handR' || o.name === 'hand.R')) c.handR = o;
      else if (!c.sock && k === 'weapon_grip_slot0') c.sock = o;
    });
    rigCache.set(root, c);
    return c;
  }

  function rotBoneModelAxis(bn, modelQ, localAxis, ang) {
    if (!bn || !bn.parent || Math.abs(ang) < 1e-4) return;
    vA.copy(localAxis).applyQuaternion(modelQ);
    qH.setFromAxisAngle(vA, ang);
    bn.getWorldQuaternion(qB);
    qH.multiply(qB);
    bn.parent.getWorldQuaternion(qM).invert();
    bn.quaternion.copy(qM.multiply(qH));
    bn.updateMatrixWorld(true);
  }

  function kindOf3p(hm) {
    let hid = 0;
    try { hid = parseInt(heldId) || 0; } catch (_) {}
    try { if (typeof GUN !== 'undefined' && GUN[hid]) return ''; } catch (_) {}
    const d = hm.userData || {};
    if (d.gun || d.g3) return '';
    const k = d.kind || d.held1240Kind || '';
    if (k === 'claymore') return 'claymore';
    if (d.sword || k === 'sword') return 'sword';
    if (k === 'axe') return 'axe';
    if (d.tool) return 'tool';
    if (d.block) return 'block';
    if (d.bucket) return 'bucket';
    if (d.torch || k === 'torch') return 'torch';
    return 'light';
  }

  function apply3pSeatGuard(wm, hm, R) {
    // Defer to glx-model-clip-fix when active to avoid double-offsetting
    if (W.__modelClipFix && W.__modelClipFix.on && !W.__noModelClipFix) return;
    if (!hm || !hm.parent || !hm.visible || !R.handR || !R.sock) return;
    if (hm.parent !== R.sock) return;
    const k = kindOf3p(hm);
    if (!k) return;
    const C = SEAT3P[k] || SEAT3P.light;

    wm.updateWorldMatrix(true, false);
    R.handR.updateWorldMatrix(true, false);
    R.sock.updateWorldMatrix(false, false);
    R.handR.getWorldQuaternion(qH);
    R.sock.getWorldQuaternion(qS);

    eS.set(C.r[0], C.r[1], C.r[2], 'YXZ');
    qD.setFromEuler(eS);

    if (C.tool) {
      hm.getWorldQuaternion(qCur);
      qP.copy(qS).invert();
      vA.set(0, 1, 0).applyQuaternion(qCur).applyQuaternion(qP);
      vB.set(0, 1, 0).applyQuaternion(qD);
      const a0 = Math.atan2(vB.z, vB.y);
      const a1 = Math.atan2(vA.z, vA.y);
      let d = a1 - a0;
      if (d > PI) d -= TAU;
      if (d < -PI) d += TAU;
      d = clamp(d, -0.9, 0.9);
      qT.setFromAxisAngle(AX, -d);
      qD.premultiply(qT);
    }

    qP.copy(qS).invert().multiply(qH);
    vP.set(C.p[0], C.p[1], C.p[2]);
    vA.set(0, 0, 1).applyQuaternion(qP);
    vP.addScaledVector(vA, C.out || 0);
    vB.set(0, 1, 0).applyQuaternion(qP);
    vP.addScaledVector(vB, C.fing || 0);

    hm.position.copy(vP);
    hm.quaternion.copy(qD);
    hm.scale.setScalar(C.s);
    hm.updateMatrixWorld(true);
    U.seat3p++;
  }

  function apply3pPost(model) {
    if (off()) return;
    let wm = null;
    try { wm = worldModel; } catch (_) {}
    if (!wm || model !== wm) return;
    if (typeof camMode === 'undefined' || !camMode) return;
    const u = wm.userData;
    const r = u && u.pilot && u.pilot.near;
    if (!r || !r.root) return;

    stepSharedState(0.016);
    U.on = 1;
    U.frames3p++;
    const R = getRigRefs(r.root);
    model.getWorldQuaternion(qCur);

    const moveW = clamp(ST.velSm, 0, 1.15);
    const spW = ST.sprintSm;
    const ph = ST.phase;
    const sPh = Math.sin(ph);

    // 1) 3P Walking & Sprinting cadence: forward lean, counter-swinging shoulders & pelvis sway
    if (moveW > 0.02 || spW > 0.01) {
      const lean = spW * 0.19 + moveW * 0.055;
      const twist = sPh * (0.065 * moveW + 0.055 * spW);
      const bank = Math.cos(ph) * (0.025 * moveW + 0.020 * spW);

      rotBoneModelAxis(R.pelvis, qCur, AY, -twist * 0.65);
      rotBoneModelAxis(R.pelvis, qCur, AZ, bank);
      rotBoneModelAxis(R.spine1, qCur, AX, lean * 0.55);
      rotBoneModelAxis(R.spine1, qCur, AY, twist * 0.55);
      rotBoneModelAxis(R.spine2, qCur, AX, lean * 0.45);
      rotBoneModelAxis(R.spine2, qCur, AY, twist * 0.65);
      rotBoneModelAxis(R.neck, qCur, AX, -lean * 0.55);
      rotBoneModelAxis(R.head, qCur, AX, -lean * 0.35);

      rotBoneModelAxis(R.clavL, qCur, AY, -twist * 0.8);
      rotBoneModelAxis(R.clavR, qCur, AY, twist * 0.8);
    }

    // 2) 3P Item Swap dip-and-raise
    if (ST.swapT < 0.999) {
      const d = swapDipCurve(ST.swapT);
      rotBoneModelAxis(R.uaR, qCur, AX, d * 0.38);
      rotBoneModelAxis(R.faR, qCur, AX, d * 0.46);
    }

    // 3) 3P Weighty Swings (torso twist + shoulder/arm drive + left counter-balance)
    const sk = swingProgress();
    if (sk >= 0 && !isGunHeld()) {
      U.swings3p++;
      const c = swingCurve(sk);
      const kind = typeof swingKind !== 'undefined' ? swingKind : 'hit';
      const heavy = (kind === 'smash' || kind === 'axe') ? 1.25 : 1.0;

      rotBoneModelAxis(R.spine1, qCur, AY, c * 0.22 * heavy);
      rotBoneModelAxis(R.spine2, qCur, AY, c * 0.28 * heavy);
      rotBoneModelAxis(R.spine2, qCur, AX, c * 0.14 * heavy);
      rotBoneModelAxis(R.clavR, qCur, AY, c * 0.18 * heavy);
      rotBoneModelAxis(R.uaR, qCur, AX, -c * 0.58 * heavy);
      rotBoneModelAxis(R.faR, qCur, AX, -c * 0.36 * heavy);
      rotBoneModelAxis(R.clavL, qCur, AY, -c * 0.16 * heavy);
      rotBoneModelAxis(R.uaL, qCur, AX, c * 0.22 * heavy);
    }

    // 4) 3P Gun Recoil & Reload Motion
    if (isGunHeld()) {
      if (Math.abs(ST.gunKick) > 0.002) {
        const k = ST.gunKick;
        rotBoneModelAxis(R.spine2, qCur, AX, -k * 0.11);
        rotBoneModelAxis(R.uaR, qCur, AX, -k * 0.22);
        rotBoneModelAxis(R.faR, qCur, AX, -k * 0.16);
      }
      if (ST.reloadSm > 0.01) {
        const rw = ST.reloadSm;
        const rph = ST.reloadPh;
        rotBoneModelAxis(R.spine2, qCur, AY, 0.16 * rw);
        rotBoneModelAxis(R.uaL, qCur, AX, (-0.35 + Math.sin(rph) * 0.14) * rw);
        rotBoneModelAxis(R.faL, qCur, AX, (-0.42 + Math.cos(rph) * 0.16) * rw);
      }
    }

    // 5) 3P Held-item palm-side clearance guard (standalone safety)
    let hm = null;
    try { hm = typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; } catch (_) {}
    if (hm) apply3pSeatGuard(wm, hm, R);
  }

  // ---- Mob Movement Polish (zero per-frame allocations, zero traverse) ----
  const mobCache = new WeakMap();
  let mobSeed = 1;

  function getMobState(a) {
    let m = mobCache.get(a);
    if (m) return m;
    m = {
      yaw0: typeof a.yawVis === 'number' ? a.yawVis : (a.ang || 0),
      spd: 0,
      turn: 0,
      ph0: (mobSeed++ * 1.6180339) % TAU,
      pitchApplied: 0,
      bankApplied: 0,
      active: 0
    };
    mobCache.set(a, m);
    return m;
  }

  function applyMobPolish(dt) {
    if (typeof mobs === 'undefined' || !Array.isArray(mobs)) return;
    dt = clamp(dt || 0.016, 0.001, 0.06);
    const disabled = off();
    const now = performance.now() / 1000;
    let px = 0, pz = 0;
    try { if (typeof P !== 'undefined' && P) { px = P.x; pz = P.z; } } catch (_) {}
    if (!disabled) U.mobFrames++;

    const kSpd = 1 - Math.exp(-dt * 9);
    const kTurn = 1 - Math.exp(-dt * 8);

    for (let i = 0, n = mobs.length; i < n; i++) {
      const a = mobs[i];
      if (!a || !a.g) continue;

      if (disabled) {
        const m = mobCache.get(a);
        if (m && m.active) {
          a.g.rotation.x -= m.pitchApplied;
          if (a.kind !== 'zombie') a.g.rotation.z -= m.bankApplied;
          m.pitchApplied = 0;
          m.bankApplied = 0;
          m.active = 0;
        }
        continue;
      }

      if (a.dead || a.burning || a.kind === 'puffer' || (a.kind === 'treeman' && a.sink > 0)) continue;
      const pos = a.g.position;
      const dx = px - pos.x;
      const dz = pz - pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 784) continue;

      const m = getMobState(a);
      const yaw = typeof a.yawVis === 'number' ? a.yawVis : a.g.rotation.y;
      const dyaw = wrapAngle(yaw - m.yaw0);
      m.yaw0 = yaw;

      const targetSpd = a.moving ? (a.flee > 0 ? 1.35 : (a.aggro > 0 ? 1.2 : 0.85)) : 0;
      m.spd += (targetSpd - m.spd) * kSpd;
      const rawTurn = clamp(dyaw / dt, -5, 5);
      m.turn += (rawTurn - m.turn) * kTurn;

      const wk = typeof a.walk === 'number' ? a.walk : 0;
      if (m.active) {
        a.g.rotation.x -= m.pitchApplied;
        if (a.kind !== 'zombie') a.g.rotation.z -= m.bankApplied;
      }

      let pitch = m.spd * (0.048 + Math.sin(wk * 2) * 0.026);
      if (a.notice > 0) {
        pitch -= 0.085 * clamp(a.notice, 0, 1);
      } else if (a.swing > 0) {
        const lp = Math.sin(clamp(a.swing * 3.5, 0, 1) * PI);
        pitch += lp * 0.19;
        if (a.arms && a.arms.length >= 2 && a.kind !== 'skeleton' && a.kind !== 'treeman') {
          a.arms[0].rotation.x -= lp * 0.55;
          a.arms[1].rotation.x -= lp * 0.45;
        }
      }

      const bank = clamp(-m.turn * 0.05 + Math.sin(wk) * 0.045 * m.spd, -0.16, 0.16);
      pitch = clamp(pitch, -0.18, 0.24);

      a.g.rotation.x += pitch;
      if (a.kind !== 'zombie') a.g.rotation.z += bank;
      m.pitchApplied = pitch;
      m.bankApplied = bank;
      m.active = 1;

      if (a.head && a.kind !== 'treeman' && a.kind !== 'clansman') {
        const breath = Math.sin(now * 2.1 + m.ph0) * 0.032;
        if (a.kind !== 'zombie') {
          a.head.rotation.x = clamp(breath - m.spd * 0.035, -0.25, 0.25);
        }
        if (d2 < 81 && d2 > 0.25) {
          const rel = wrapAngle(Math.atan2(dx, dz) - yaw);
          const lookW = a.moving ? 0.35 : 0.75;
          const targetY = clamp(rel * lookW, -0.65, 0.65) + Math.sin(now * 0.9 + m.ph0) * 0.06;
          a.head.rotation.y += (targetY - a.head.rotation.y) * Math.min(1, dt * 4.5);
        }
      }
      U.mobsPosed++;
    }
  }

  // ---- Pre-draw Sentinel (1P) ----
  function mkSentinel() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e-4);
    const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
    const s = new T.Mesh(g, m);
    s.name = 'aniX100Sentinel';
    s.renderOrder = -999999996;
    s.frustumCulled = false;
    s.castShadow = false;
    s.receiveShadow = false;
    s.userData.armSwitchKeep = 1;
    s.userData.aniX100 = 1;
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

  // ---- Additive Hooks ----
  function hookUpdateHand() {
    try {
      const fn = typeof updateHand === 'function' ? updateHand : W.updateHand;
      if (typeof fn !== 'function' || fn.__aniX100) return;
      const w = function (dt, moving) {
        const r = fn.apply(this, arguments);
        try {
          if (off()) { restoreOff(); return r; }
          stepSharedState(dt);
          apply1pGuards();
          apply1pMotion();
        } catch (e) { ERR('uh', e); }
        return r;
      };
      for (const k in fn) if (!(k in w)) try { w[k] = fn[k]; } catch (_) {}
      w.__aniX100 = 1;
      W.updateHand = w;
      try { updateHand = w; } catch (_) {}
      U.hooked.uh = 1;
    } catch (e) { ERR('hookUh', e); }
  }

  function hookPilotSync() {
    try {
      const P1 = W.__pilot1235;
      if (!P1 || typeof P1.sync !== 'function' || P1.sync.__aniX100) return;
      const orig = P1.sync;
      const w = function (model) {
        const r = orig.apply(this, arguments);
        try {
          if (!off()) apply3pPost(model);
        } catch (e) { ERR('sync3p', e); }
        return r;
      };
      for (const k in orig) if (!(k in w)) try { w[k] = orig[k]; } catch (_) {}
      w.__aniX100 = 1;
      P1.sync = w;
      U.hooked.sync = 1;
    } catch (e) { ERR('hookSync', e); }
  }

  function hookUpdateMobs() {
    try {
      const fn = typeof updateMobs === 'function' ? updateMobs : W.updateMobs;
      if (typeof fn !== 'function' || fn.__aniX100) return;
      let _mpSkip373 = 0;
      const w = function (dt) {
        const r = fn.apply(this, arguments);
        if ((++_mpSkip373 & 1) === 0) try { applyMobPolish(dt); } catch (e) { ERR('mobs', e); }
        return r;
      };
      for (const k in fn) if (!(k in w)) try { w[k] = fn[k]; } catch (_) {}
      w.__aniX100 = 1;
      W.updateMobs = w;
      try { updateMobs = w; } catch (_) {}
      U.hooked.mobs = 1;
    } catch (e) { ERR('hookMobs', e); }
  }

  function hookFireGun() {
    try {
      const fn = typeof fireGun === 'function' ? fireGun : W.fireGun;
      if (typeof fn !== 'function' || fn.__aniX100) return;
      const w = function () {
        const r = fn.apply(this, arguments);
        try {
          if (!off()) {
            ST.gunKick = 1.0;
            ST.gunKickVel = 3.2;
          }
        } catch (e) { ERR('fire', e); }
        return r;
      };
      for (const k in fn) if (!(k in w)) try { w[k] = fn[k]; } catch (_) {}
      w.__aniX100 = 1;
      W.fireGun = w;
      try { fireGun = w; } catch (_) {}
      U.hooked.fire = 1;
    } catch (e) { ERR('hookFire', e); }
  }

  function tick() {
    try {
      hookUpdateHand();
      hookPilotSync();
      hookUpdateMobs();
      hookFireGun();
      attachSentinel();
      if (off()) restoreOff();
      else apply1pGuards();
    } catch (e) { ERR('tick', e); }
  }

  tick();
  setInterval(tick, 300);
  U.tick = tick;
})(typeof window !== 'undefined' ? window : this);
