
/* GLX-ANIHOLD3P (v1.2.288, Animations): in third person the arm holding an item moves like an arm again.
   Before: with a tool, block or other item in hand, the third-person animation (__tpa) put the right arm at one fixed
   angle (upper arm and elbow both -0.55 rad) every frame, and the gait, idle and spring layers skip the holding arm, so
   the arm and hand stayed frozen while the legs walked and ran; the item kept a fixed tilt from the view, and the fingers
   stayed open (0.35) around it.
   Now, just before the pilot rig poses the bones (a wrap of __pilot1235.sync, outside the other layers):
   - the holding arm keeps a per-item base pose and swings with the same stride clock as the legs (window.__aniGait),
     smaller than a free arm, with a little bob and more elbow bend on the forward swing and when running:
       tools and swords: carried low and ready, swinging; blocks: held out in front, small swing; light items: held low,
       almost a free swing;
   - a use swing: tools wind up and strike down past the base pose and settle; blocks push forward; light items lift;
   - the fingers close around the item (tools tightest);
   - equip, unequip and switching items blend over 0.2 s from the pose the arm was in (no snap); on unequip the free swing
     is blended in on the bones after the rig has posed them, because the gait layer re-writes the free arm;
   - right after the rig has posed the bones the item is seated on the hand socket (hand_R_grip on the 58-joint buff model
     when present, weapon_grip_slot0 on the current 40-joint model) and tilts with the arm;
   - rifles keep the GLX-ANIGUNPOSE2 chest pose with a subtle stride bob of the hands; pistols are left as they were;
   - the free arm keeps its normal swing (the gait layer).
   Bone refs are cached once per rig (no traverse per frame); allocation-free per frame. Off: window.__noHoldAnim3p = 1 or
   ?noHoldAnim3p=1. Stats: window.__aniHold3p. */
(function aniHold3p(W) {
  'use strict';
  const T = W.THREE; if (!T) return;
  try { if (/[?&]noHoldAnim3p=1/.test(location.search)) W.__noHoldAnim3p = 1; } catch (_) {}
  if (W.__aniHold3p && W.__aniHold3p.kill) W.__aniHold3p.kill();   // lab re-injection only
  const U = W.__aniHold3p = {ver: 'anihold3p-1', on: 0, err: null, hook: 0, n: 0, post: 0, kind: '', w: 0, blend: 0, use: 0, sock: '', armX: 0, elX: 0, out: 0, rifle: 0,
    cfg: {
      // base [upper arm x, elbow x], stride swing (rad), extra swing when running, bob (rad), item pitch, finger curl
      tool:  {arm: -0.30, el: -0.80, sw: 0.26, swRun: 0.16, bob: 0.035, pitch: 0.50, curl: 1.55},
      block: {arm: -0.78, el: -0.62, sw: 0.09, swRun: 0.05, bob: 0.025, pitch: -0.15, curl: 1.05},
      light: {arm: -0.14, el: -0.42, sw: 0.40, swRun: 0.20, bob: 0.020, pitch: -0.15, curl: 1.20},
      blendS: 0.2, elFwd: 0.55, elRun: 0.30, rifleBob: 0.012
    }};
  let off0 = 0;
  const off = () => !!W.__noHoldAnim3p || off0;
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const vA = new T.Vector3(), vB = new T.Vector3(), AX = new T.Vector3(), qA = new T.Quaternion(), qB = new T.Quaternion(), qM = new T.Quaternion(), mA = new T.Matrix4();
  const eA = new T.Euler(0, 0, 0, 'YXZ'), eB = new T.Euler(0, 0, 0, 'XYZ');
  // ---- per-frame state ----
  const S = {last: 0, dt: 0, hm: null, kind: '', w: 0, from: [0, 0], cur: [0, 0], free: [0, 0], blendT: 1, outT: 1, outFrom: [0, 0], fingers: 0.35, rifleBase: null, rifleArr: null};
  // ---- bone cache, once per rig ----
  const cache = new WeakMap();
  const strip = n => String(n || '').replace(/[.:\s]/g, '');
  function rigRefs(r) {
    let c = cache.get(r); if (c) return c;
    c = {sock: null, sockName: '', upper: null, fore: null};
    try {
      const want = {hand_R_grip: 1, weapon_grip_slot0: 1, upper_armR: 1, forearmR: 1};
      const got = {};
      r.root.traverse(o => { const k = strip(o.name); if (want[k] && !got[k]) got[k] = o; });
      c.sock = got.hand_R_grip || got.weapon_grip_slot0 || null; c.sockName = got.hand_R_grip ? 'hand_R_grip' : got.weapon_grip_slot0 ? 'weapon_grip_slot0' : '';
      c.upper = (r.bone && r.bone('upper_arm.R')) || got.upper_armR || null;
      c.fore = (r.bone && r.bone('forearm.R')) || got.forearmR || null;
    } catch (e) { ERR('refs', e); }
    cache.set(r, c); return c;
  }
  function kindOf(hm) {
    if (!hm) return '';
    let hid = 0; try { hid = parseInt(heldId) || 0; } catch (_) {}
    try { if (typeof GUN !== 'undefined' && GUN[hid]) return hid === ((typeof IT !== 'undefined' && IT.PISTOL) || 212) ? 'pistol' : 'rifle'; } catch (_) {}
    const d = hm.userData || {};
    return d.tool ? 'tool' : d.block ? 'block' : 'light';
  }
  function useK() {   // 0..1 progress of the current use swing, -1 when none
    try {
      if (!(swingT > 0)) return -1;
      let dur = 0.3; try { if (typeof swingDur !== 'undefined' && swingDur > 0) dur = swingDur; else if (typeof swingD !== 'undefined' && swingD > 0) dur = swingD; } catch (_) {}
      return clamp(1 - swingT / dur, 0, 1);
    } catch (_) { return -1; }
  }
  function gaitSig() {   // right-arm stride signal (-1..1) and gait weight, same formula as GLX-ANIGAIT
    const G = W.__aniGait; let gw = 0, ph = 0, beta = 0.6, sp = 0;
    try { sp = +(W.__tpa && W.__tpa.sp) || 0; } catch (_) {}
    if (G && !W.__noAniGait && G.on) { gw = +G.w || 0; ph = +G.ph || 0; beta = +G.beta || 0.6; }
    else { gw = sst(0.15, 0.9, sp); ph = (W.performance ? performance.now() : 0) / 1000 * (2.2 + sp * 1.55) * 0.5; }
    const uu = (((ph + PI) / TAU) % 1 + 1) % 1, wq = uu < beta ? 0.5 * uu / beta : 0.5 + 0.5 * (uu - beta) / (1 - beta);
    S.sig = Math.cos(TAU * wq); S.gw = gw; S.ph = ph; S.run = sst(1.6, 3.4, sp);
  }
  function target(kind, out) {
    const C = U.cfg[kind] || U.cfg.light, gw = S.gw, run = S.run;
    const swing = -(C.sw + C.swRun * run) * S.sig * gw;                 // matches the free arm's direction convention
    const bob = C.bob * Math.sin(2 * S.ph) * gw;
    let x = C.arm + swing + bob, e = C.el - U.cfg.elRun * run * gw - U.cfg.elFwd * Math.max(0, -(swing));
    const k = useK(); U.use = k < 0 ? 0 : +k.toFixed(2);
    if (k >= 0) {
      if (kind === 'tool') {
        const up = sst(0, 0.38, k), down = sst(0.38, 0.62, k), back = sst(0.62, 1, k);
        x += -1.45 * up * (1 - down) + 0.40 * down * (1 - back);   // wind up, strike down past the base, settle
        e += -0.45 * up * (1 - down) + 0.25 * down * (1 - back);
      } else if (kind === 'block') { const s = Math.sin(PI * k); x += -0.45 * s; e += 0.35 * s; }
      else { const s = Math.sin(PI * k); x += -0.55 * s; e += -0.2 * s; }
    }
    out[0] = x; out[1] = e;
  }
  const tgt = [0, 0];
  // ---- before the rig poses the bones ----
  function pre(model) {
    if (off()) { if (S.rifleArr && S.rifleBase != null) { S.rifleArr[1] = S.rifleBase; } U.on = 0; return 0; }
    let wm = null; try { wm = worldModel; } catch (_) {}
    if (!wm || model !== wm || typeof camMode === 'undefined' || !camMode) { U.on = 0; return 0; }
    const u = wm.userData; if (!u || !u.arms || !u.pilot || !u.arms[1]) { U.on = 0; return 0; }
    U.on = 1;
    const now = performance.now() / 1000, dt0 = now - S.last;
    const step = dt0 > 0.002; if (step) { S.dt = Math.min(0.1, dt0); S.last = now; }
    let hm = null; try { hm = typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; } catch (_) {}
    if (hm && (!hm.parent || !hm.visible)) hm = null;
    const kind = kindOf(hm);
    gaitSig();
    // rifles: chest pose stays GLX-ANIGUNPOSE2's; add a subtle stride bob of the hands through its wrist config
    const G2 = W.__aniGunPose2;
    if (G2 && G2.cfg && G2.cfg.tp && G2.cfg.tp.wrist) { const a = G2.cfg.tp.wrist; if (S.rifleArr !== a) { S.rifleArr = a; S.rifleBase = a[1]; } a[1] = S.rifleBase + (kind === 'rifle' ? U.cfg.rifleBob * Math.sin(2 * S.ph) * S.gw : 0); }
    const arm = u.arms[1], el = arm.userData && arm.userData.el;
    const holds = kind === 'tool' || kind === 'block' || kind === 'light';
    if (hm !== S.hm || kind !== S.kind) {   // equip, unequip or switch: blend from where the arm is now
      if (holds && S.hm && (S.kind === 'tool' || S.kind === 'block' || S.kind === 'light')) { S.from[0] = S.cur[0]; S.from[1] = S.cur[1]; }
      else if (holds) { S.from[0] = S.free[0]; S.from[1] = S.free[1]; }
      if (holds) S.blendT = 0;
      if (!holds && S.w > 0.01) { S.outFrom[0] = S.cur[0]; S.outFrom[1] = S.cur[1]; S.outT = 0; }
      S.hm = hm; S.kind = kind;
    }
    U.kind = kind;
    if (step) { S.blendT = Math.min(1, S.blendT + S.dt / U.cfg.blendS); S.outT = Math.min(1, S.outT + S.dt / U.cfg.blendS); }
    if (!holds) { S.w = 0; U.w = 0; return S.outT < 1 ? 2 : 0; }
    target(kind, tgt);
    const b = sst(0, 1, S.blendT); U.blend = +b.toFixed(2);
    const x = S.from[0] + (tgt[0] - S.from[0]) * b, e = S.from[1] + (tgt[1] - S.from[1]) * b;
    arm.rotation.x = x; if (el) el.rotation.x = e;
    S.cur[0] = x; S.cur[1] = e; S.w = 1; U.w = 1; U.armX = +x.toFixed(3); U.elX = +e.toFixed(3);
    // fingers close round the item (legacy order little/ring/middle/index on the right forearm)
    try { const fe = u.fore && u.fore[1], hn = fe && fe.children.find(c => c.userData.hand), fg = hn && hn.userData.fg;   // children.find: no allocation
      if (fg) { const C = U.cfg[kind], c = 0.35 + (C.curl - 0.35) * b; for (let i = 0; i < fg.length; i++) fg[i].rotation.x = c; } } catch (_) {}
    return 1;
  }
  // ---- after the rig has posed the bones ----
  function post(model, mode) {
    const u = model.userData, p = u.pilot, r = p && p.near; if (!r) return;
    const R = rigRefs(r); U.sock = R.sockName;
    const arm = u.arms[1], el = arm.userData && arm.userData.el;
    if (mode === 2) {   // unequip: the gait wrote the free swing into the controls; ease the bones from the last held pose
      const b = 1 - sst(0, 1, S.outT); if (b < 0.001 || !R.upper || arm.userData.pilotTarget) return;   // gun holds keep their own arms
      model.getWorldQuaternion(qM); AX.set(1, 0, 0).applyQuaternion(qM);
      const dx = (S.outFrom[0] - arm.rotation.x) * b, de = (S.outFrom[1] - (el ? el.rotation.x : 0)) * b;
      rotWorld(R.upper, AX, dx); if (R.fore) rotWorld(R.fore, AX, de);
      U.out++; return;
    }
    // seat the item on the hand socket and tilt it with the arm
    let hm = S.hm; if (!hm || !hm.parent || !R.sock) return;
    const C = U.cfg[S.kind] || U.cfg.light, k = useK();
    R.sock.updateWorldMatrix(true, false); vA.setFromMatrixPosition(R.sock.matrixWorld);
    if (hm.userData && hm.userData.block) vA.y += 0.02;
    let yaw = 0; try { yaw = P.yaw; } catch (_) {}
    const tilt = (S.cur[0] - C.arm) * 0.9 + (S.cur[1] - C.el) * 0.5;
    eA.set(C.pitch + tilt - (S.kind === 'tool' && k >= 0 ? 0.35 * Math.sin(PI * k) : 0), yaw, 0); qA.setFromEuler(eA);
    try { const c = held && held.children[0]; if (c && hm.userData.tool) { eB.set(c.rotation.x, c.rotation.y, c.rotation.z); qB.setFromEuler(eB); qA.multiply(qB); } } catch (_) {}
    hm.parent.updateWorldMatrix(true, false); mA.copy(hm.parent.matrixWorld).invert();
    hm.position.copy(vA).applyMatrix4(mA);
    hm.parent.getWorldQuaternion(qB).invert(); hm.quaternion.copy(qB).multiply(qA);
    hm.updateMatrixWorld(true); U.post++;
  }
  function rotWorld(bn, axis, ang) { if (!bn || !ang || !bn.parent) return; qA.setFromAxisAngle(axis, ang); bn.getWorldQuaternion(qB); qA.multiply(qB); bn.parent.getWorldQuaternion(qM).invert(); bn.quaternion.copy(qM.multiply(qA)); bn.updateMatrixWorld(true); }
  // free-arm pose as the rig used it (after the gait layer wrote it) - the start of the next equip blend
  function noteFree(model) { try { const a = model.userData.arms[1], el = a.userData && a.userData.el; S.free[0] = a.rotation.x; S.free[1] = el ? el.rotation.x : 0; } catch (_) {} }
  let hooked = null;
  function hook() {
    try {
      const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return;
      if (P1.sync.__aniHold3p) return;
      const o = P1.sync;
      const f = function (model) {
        let m = 0; try { m = pre(model); } catch (e) { ERR('pre', e); }
        const r = o.apply(this, arguments);
        try { if (m) post(model, m); else if (U.on && !S.hm) noteFree(model); } catch (e) { ERR('post', e); }
        return r;
      };
      for (const k in o) if (!(k in f)) try { f[k] = o[k]; } catch (_) {}   // keep other modules' markers
      f.__aniHold3p = 1; f.__orig = o; P1.sync = f; hooked = f; U.hook++;
    } catch (e) { ERR('hook', e); }
  }
  hook(); let n = 0; const iv = setInterval(() => { hook(); if (++n > 240) clearInterval(iv); }, 500);
  U.kill = () => { off0 = 1; clearInterval(iv); };
})(typeof window !== 'undefined' ? window : this);
