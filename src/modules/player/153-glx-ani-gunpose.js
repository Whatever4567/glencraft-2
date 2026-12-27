
/* GLX-ANIGUNPOSE (v1.2.275, Animations): the pistol and the musket are held in a proper ready pose.
   First person (phone 844x390 and TV): the musket stock runs into the right shoulder off the bottom-right of the screen,
   the barrel points forward toward the crosshair (only slightly in and up), the right hand is on the wrist of the stock
   and the left hand under the fore-end, with both forearms coming up from below the screen (never across it).
   The pistol is held out low right with the hand clearly round the grip and the barrel toward the crosshair.
   Third person: the musket is held at a ready across the chest, stock at the right shoulder, both hands on it.
   How: the gun grip layer's first-person pose numbers are set (kept and put back when off), the drawn forearms
   (Forearm1279 / 1280, aimed by the hand magnet) are turned about the wrist toward a low elbow while a gun is held,
   and in third person the held musket is turned before the grip layer moves its butt to the shoulder and seats the hands.
   Aiming (ADS) and reloads fade it out exactly like the grip layer. Nothing deleted, no mesh/skin/weight edits.
   Allocation-free per frame. Off: window.__noAniGunPose = 1. Stats: window.__aniGunPose. */
(function aniGunPose(W) {
  'use strict';
  const T = W.THREE; if (!T) return;
  const U = W.__aniGunPose = {ver: 'anigunpose-1', on: 0, err: null, fp: 0, fa: 0, tp: 0, tpSkip: '', cfgSet: 0, glove: 0, reclone: 0,
    cfg: {
      rifle: {butt: [0.300, -0.150, -0.030], dir: [-0.137, 0.060, -0.988]},
      pistol: {rear: [0.285, -0.165, -0.420], dir: [-0.10, 0.05, -1], rY: [0.30, -0.50, -0.80], rZ: [0.85, -0.20, -0.15]},
      elbow: {mR: [0.40, -0.45, -0.05], mL: [0.06, -0.45, -0.25], pR: [0.40, -0.46, -0.10], pL: [-0.10, -0.50, -0.10]},
      glove: 1,
      tp: {rot: 0, yaw: 0.70, pitch: -0.30, fade: 7}
    }};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const off = () => !!W.__noAniGunPose;
  const V = () => new T.Vector3();

  // ---------- 0) quantized GLB geometry: r128 computeBoundingBox/Sphere read the raw Int16 values (32767x too big) ----------
  // The third-person gun copy (realGun) recomputes the FP gun's boxes, which then broke every later musket asset swap
  // (scale ~0, position ~1e8): the first-person musket vanished and the grip layer threw the hand kilometres away.
  function nq(a) { const A = a && a.array; if (!a || !a.normalized || !A) return 1; return A instanceof Int16Array ? 1 / 32767 : A instanceof Int8Array ? 1 / 127 : A instanceof Uint16Array ? 1 / 65535 : A instanceof Uint8Array ? 1 / 255 : 1; }
  try {
    const BG = T.BufferGeometry && T.BufferGeometry.prototype;
    if (BG && !BG.computeBoundingBox.__aniGunPose) {
      const cb = BG.computeBoundingBox, cs = BG.computeBoundingSphere;
      BG.computeBoundingBox = function () { const r = cb.apply(this, arguments);
        try { const a = this.attributes && this.attributes.position, k = nq(a); if (k !== 1 && this.boundingBox && !off()) { this.boundingBox.min.multiplyScalar(k); this.boundingBox.max.multiplyScalar(k); U.bbFix = (U.bbFix || 0) + 1; } } catch (_) {}
        return r; };
      BG.computeBoundingSphere = function () { const r = cs.apply(this, arguments);
        try { const a = this.attributes && this.attributes.position, k = nq(a); if (k !== 1 && this.boundingSphere && !off()) { this.boundingSphere.center.multiplyScalar(k); this.boundingSphere.radius *= k; } } catch (_) {}
        return r; };
      BG.computeBoundingBox.__aniGunPose = 1; BG.computeBoundingSphere.__aniGunPose = 1;
    }
  } catch (e) { ERR('bb', e); }

  // ---------- 0b) third person: the 3P gun is a copy of the FP gun; re-copy it once the FP gun is the real textured model ----------
  // (copied too early it was an invisible root with the flintlock parts masked by the rifle layer: no gun in the hands)
  function hasGlb(o, isP) { let n = 0; const re = isP ? /service_pistol/ : /bolt_action_rifle_7_62/; o.traverse(m => { if (m.isMesh && re.test(m.name || '')) n++; }); return n; }
  function tpFix() {
    try {
      if (off() || typeof camMode === 'undefined' || !camMode) return;
      const hm = typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; if (!hm || !hm.userData || !hm.userData.g3) return;
      const src = typeof held !== 'undefined' && held && held.children[0]; if (!src || !src.userData || !src.userData.gun || !src.userData.c322) return;
      const isP = +src.userData.gun === ((typeof IT !== 'undefined' && IT.PISTOL) || 212);
      const root = hm.children[0];
      if (root && root.visible && hasGlb(hm, isP)) return;
      if (!hasGlb(src, isP)) return;
      if (U.reclone > 40) return;
      hm.userData.g3 = null;                       // the third-person layer copies the FP gun again on its next frame
      U.reclone = (U.reclone || 0) + 1;
      setTimeout(() => { try { const r = hm.children[0]; if (r && !r.visible && hm.visible) { r.visible = true; U.tpShow = (U.tpShow || 0) + 1; } } catch (_) {} }, 120);
    } catch (e) { ERR('tpFix', e); }
  }

  // ---------- 0c) first person: the glove's own arm bones (clavicle, upper arm, forearm) put back in their bind shape relative
  // to the hand and turned about the wrist toward a low elbow (the left one stretched across the screen to an off-screen shoulder).
  // Bone transforms only; the glove mesh, skin and weights are untouched. The hand bone keeps its exact world pose.
  const bM1 = new T.Matrix4(), bM2 = new T.Matrix4(), bM3 = new T.Matrix4(), bHW = new T.Matrix4(), bR = new T.Matrix4(), bT1 = new T.Matrix4(), bT2 = new T.Matrix4(), bL = new T.Matrix4();
  const bPv = V(), bPf = V(), bPe = V(), bQ = new T.Quaternion();
  const boneIx = new WeakMap();
  function chainOf(sk, S) {
    let c = boneIx.get(sk); if (c && c.S === S) return c;
    const bs = sk.bones, ix = n => bs.findIndex(b => b.name === n);
    c = {S, h: ix('hand' + S), fo: ix('forearm' + S), ch: [ix('clavicle' + S), ix('upper_arm' + S), ix('forearm' + S)].filter(i => i >= 0)};
    boneIx.set(sk, c); return c;
  }
  function gloveArm(sk, S, cam, el) {
    const c = chainOf(sk, S); if (c.h < 0 || c.fo < 0 || !el) return 0;
    const bs = sk.bones, hand = bs[c.h]; if (!hand.parent) return 0;
    hand.updateWorldMatrix(true, false); bHW.copy(hand.matrixWorld); bPv.setFromMatrixPosition(bHW);
    bM1.copy(bHW).multiply(sk.boneInverses[c.h]);
    bM2.copy(sk.boneInverses[c.fo]).invert(); bM3.multiplyMatrices(bM1, bM2); bPf.setFromMatrixPosition(bM3);
    bPe.set(el[0], el[1], el[2]).applyMatrix4(cam.matrixWorld);
    bPe.sub(bPv); bPf.sub(bPv); if (bPe.lengthSq() < 1e-8 || bPf.lengthSq() < 1e-8) return 0; bPe.normalize(); bPf.normalize();
    bQ.setFromUnitVectors(bPf, bPe); bR.makeRotationFromQuaternion(bQ);
    bT1.makeTranslation(bPv.x, bPv.y, bPv.z); bT2.makeTranslation(-bPv.x, -bPv.y, -bPv.z); bR.premultiply(bT1).multiply(bT2);
    for (let k = 0; k < c.ch.length; k++) {
      const b = bs[c.ch[k]]; if (!b.parent) continue;
      bM2.copy(sk.boneInverses[c.ch[k]]).invert(); bM3.multiplyMatrices(bM1, bM2).premultiply(bR);
      b.parent.updateWorldMatrix(true, false); bL.copy(b.parent.matrixWorld).invert().multiply(bM3);
      bL.decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true);
    }
    hand.parent.updateWorldMatrix(false, false); bL.copy(hand.parent.matrixWorld).invert().multiply(bHW);
    bL.decompose(hand.position, hand.quaternion, hand.scale); hand.updateMatrixWorld(true);
    if (!isFinite(hand.position.x + hand.position.y + hand.position.z)) return 0;
    return 1;
  }
  const seenSk = new Set();
  function gloves(rig, cam, k) {
    const E = U.cfg.elbow; seenSk.clear();
    rig.traverse(o => {
      if (!o.isSkinnedMesh || !o.visible || !o.skeleton || seenSk.has(o.skeleton)) return;
      const nm = o.name || ''; const S = /_L_/.test(nm) ? 'L' : /_R_/.test(nm) ? 'R' : ''; if (!S) return;
      seenSk.add(o.skeleton);
      const el = k === 'p' ? (S === 'R' ? E.pR : E.pL) : (S === 'R' ? E.mR : E.mL);
      if (gloveArm(o.skeleton, S, cam, el)) { o.skeleton.update(); U.glove++; }
    });
  }

  // ---------- 1) first-person pose numbers for the grip layer ----------
  let orig = null;
  const cp = (d, s) => { d[0] = s[0]; d[1] = s[1]; d[2] = s[2]; };
  function tickCfg() {
    const G = W.__aniGunGrip; if (!G || !G.cfg || !G.cfg.rifle || !G.cfg.pistol) return;
    const R = G.cfg.rifle, Pp = G.cfg.pistol;
    if (!orig) orig = {butt: R.butt.slice(), rdir: R.dir.slice(), rear: Pp.rear.slice(), pdir: Pp.dir.slice(), pY: Pp.rY ? Pp.rY.slice() : null, pZ: Pp.rZ ? Pp.rZ.slice() : null};
    if (off()) { cp(R.butt, orig.butt); cp(R.dir, orig.rdir); cp(Pp.rear, orig.rear); cp(Pp.dir, orig.pdir); if (orig.pY && Pp.rY) cp(Pp.rY, orig.pY); if (orig.pZ && Pp.rZ) cp(Pp.rZ, orig.pZ); U.on = 0; return; }
    cp(R.butt, U.cfg.rifle.butt); cp(R.dir, U.cfg.rifle.dir); cp(Pp.rear, U.cfg.pistol.rear); cp(Pp.dir, U.cfg.pistol.dir);
    if (Pp.rY && U.cfg.pistol.rY) cp(Pp.rY, U.cfg.pistol.rY); if (Pp.rZ && U.cfg.pistol.rZ) cp(Pp.rZ, U.cfg.pistol.rZ);
    U.on = 1; U.cfgSet++;
  }

  // ---------- 2) first-person forearms: from the wrist down toward a low elbow (view space) ----------
  const fE = V(), fT = V(), fD = V(), fA = V(), qW = new T.Quaternion(), qP = new T.Quaternion(), qT = new T.Quaternion(), qB = new T.Quaternion();
  const NY = new T.Vector3(0, -1, 0);
  function aim(fa, cam, el, w) {
    if (!fa || !fa.visible || !fa.parent || !el) return;
    fa.updateWorldMatrix(true, false);
    fT.setFromMatrixPosition(fa.matrixWorld);
    fE.set(el[0], el[1], el[2]).applyMatrix4(cam.matrixWorld);
    fD.subVectors(fE, fT); if (fD.lengthSq() < 1e-8) return; fD.normalize();
    fa.getWorldQuaternion(qW); fA.copy(NY).applyQuaternion(qW);
    qT.setFromUnitVectors(fA, fD);
    if (w < 0.999) { qB.identity(); qT.copy(qB.slerp(qT, w)); }
    qW.premultiply(qT);
    fa.parent.getWorldQuaternion(qP); qP.invert();
    fa.quaternion.copy(qP.multiply(qW));
    fa.updateMatrixWorld(true);
    U.fa++;
  }
  function gunKind() {
    try { if (typeof camMode === 'undefined' || camMode !== 0 || typeof selId === 'undefined' || typeof GUN === 'undefined' || !GUN[selId]) return '';
      return selId === ((typeof IT !== 'undefined' && IT.PISTOL) || 212) ? 'p' : 'm'; } catch (_) { return ''; }
  }
  function onDraw(r, s, cam) {
    try {
      if (off() || !cam || !cam.isCamera) return;
      const G = W.__aniGunGrip; if (!G || !G.cur || !(G.w > 0.01)) return;
      const k = gunKind(); if (!k) return;
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig(); if (!rig) return;
      cam.updateMatrixWorld();
      const E = U.cfg.elbow, w = Math.min(1, G.w);
      for (let i = 0; i < 2; i++) {
        const a = rig.userData[i ? 'L' : 'R'], h = a && a.userData && a.userData.p && a.userData.p.h; if (!h || !a.visible || !h.visible) continue;
        const el = k === 'p' ? (i ? null : E.pR) : (i ? E.mL : E.mR);
        aim(h.userData.forearm1279, cam, el, w); aim(h.userData.forearm1280, cam, el, w);
      }
      if (U.cfg.glove) gloves(rig, cam, k);
      U.fp++;
    } catch (e) { ERR('fa', e); }
  }
  let sent = null;
  function mkSentinel() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e-4);
    const m = new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, depthTest: false});
    const s = new T.Mesh(g, m);
    s.name = 'aniGunPoseSentinel'; s.renderOrder = -999999999; s.frustumCulled = false; s.castShadow = false; s.receiveShadow = false;   // right after the hand magnet's (-1e9)
    s.userData.armSwitchKeep = 1; s.userData.aniGunPose = 1; s.userData.noCull = 1;
    s.onBeforeRender = onDraw;
    return s;
  }
  function attach() {
    try {
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig(); if (!rig) return;
      if (!sent) sent = mkSentinel();
      if (sent.parent !== rig) rig.add(sent);
      sent.visible = true;
    } catch (e) { ERR('attach', e); }
  }

  // ---------- 3) third person: musket at a ready across the chest ----------
  const gcache = new WeakMap();
  const sP = V(), sM = V(), sA = V(), sU = V(), sTg = V();
  function glbMesh(o) { return o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position && /bolt_action_rifle_7_62/.test(o.name || '') && !/scope|glass/i.test((o.name || '') + ' ' + ((o.material && o.material.name) || '')); }
  function measure(hm) {
    // gun axis (butt -> muzzle) and up, in the held mesh's own space
    const c = {ok: 0, a: V(), u: V()};
    try {
      hm.updateWorldMatrix(true, true);
      const inv = new T.Matrix4().copy(hm.matrixWorld).invert(), m2 = new T.Matrix4();
      const pts = [], trig = [];
      hm.traverse(o => {
        if (!glbMesh(o)) return;
        const pa = o.geometry.attributes.position, n = pa.count, st = Math.max(1, Math.floor(n / 500)), A = pa.array;
        const k = !pa.normalized ? 1 : A instanceof Int16Array ? 1 / 32767 : A instanceof Int8Array ? 1 / 127 : A instanceof Uint16Array ? 1 / 65535 : A instanceof Uint8Array ? 1 / 255 : 1;
        m2.multiplyMatrices(inv, o.matrixWorld);
        const isT = /trigger/.test(o.name || '');
        for (let i = 0; i < n; i += st) { sP.set(pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k).applyMatrix4(m2); pts.push(sP.x, sP.y, sP.z); if (isT) trig.push(sP.x, sP.y, sP.z); }
      });
      if (pts.length < 60) return c;
      let mx = 0, my = 0, mz = 0; const N = pts.length / 3;
      for (let i = 0; i < pts.length; i += 3) { mx += pts[i]; my += pts[i + 1]; mz += pts[i + 2]; }
      sM.set(mx / N, my / N, mz / N);
      let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
      for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - sM.x, y = pts[i + 1] - sM.y, z = pts[i + 2] - sM.z; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
      const a = c.a.set(1, 0.3, 0.2).normalize();
      for (let k = 0; k < 40; k++) { const x = xx * a.x + xy * a.y + xz * a.z, y = xy * a.x + yy * a.y + yz * a.z, z = xz * a.x + yz * a.y + zz * a.z; a.set(x, y, z).normalize(); }
      let tmin = 1e9, tmax = -1e9;
      for (let i = 0; i < pts.length; i += 3) { const t = (pts[i] - sM.x) * a.x + (pts[i + 1] - sM.y) * a.y + (pts[i + 2] - sM.z) * a.z; if (t < tmin) tmin = t; if (t > tmax) tmax = t; }
      let tg = sM.clone();
      if (trig.length) { let x = 0, y = 0, z = 0; for (let i = 0; i < trig.length; i += 3) { x += trig[i]; y += trig[i + 1]; z += trig[i + 2]; } tg.set(x / (trig.length / 3), y / (trig.length / 3), z / (trig.length / 3)); }
      const tt = (tg.x - sM.x) * a.x + (tg.y - sM.y) * a.y + (tg.z - sM.z) * a.z;
      if ((tt - tmin) > (tmax - tt)) a.negate();                 // trigger nearer the butt: a runs butt -> muzzle
      const u = c.u.copy(tg).sub(sM); u.addScaledVector(a, -u.dot(a)); if (u.lengthSq() < 1e-12) u.set(0, -1, 0); u.normalize().negate();   // up: away from the trigger
      c.ok = 1;
    } catch (e) { ERR('measure', e); }
    return c;
  }
  const tX = V(), tY = V(), tZ = V(), tF = V(), tL = V(), tR = V(), mB = new T.Matrix4(), mG = new T.Matrix4(), qD = new T.Quaternion(), qG = new T.Quaternion(), qL = new T.Quaternion(), qPar = new T.Quaternion(), qS = new T.Quaternion();
  let wT = 1, lastT = 0;
  function tpAim() { try { return !!((W.__c340 && W.__c340.k > 0.3) || (W.__c288 && W.__c288.aiming) || (W.__c145 && W.__c145.hold)); } catch (_) { return false; } }
  function reloading() { try { return gunReload > 0 && GUN[gunReloadId]; } catch (_) { return false; } }
  function tpPose() {
    const now = performance.now(), dt = lastT ? Math.min(0.1, Math.max(0, (now - lastT) / 1000)) : 0.016; lastT = now;
    if (off() || !U.cfg.tp.rot) { U.tpSkip = 'off'; return; }
    if (typeof camMode === 'undefined' || !camMode || typeof worldModel === 'undefined' || !worldModel || !worldModel.visible) { U.tpSkip = 'cam'; return; }
    const hm = typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; if (!hm || !hm.parent) { U.tpSkip = 'hm'; return; }
    let hid = 0; try { hid = parseInt(heldId) || 0; } catch (_) {}
    if (!GUN[hid] || hid === ((typeof IT !== 'undefined' && IT.PISTOL) || 212)) { U.tpSkip = 'kind'; return; }
    const tgt = (tpAim() || reloading()) ? 0 : 1; wT += (tgt - wT) * (1 - Math.exp(-dt * U.cfg.tp.fade));
    if (wT < 0.002) { U.tpSkip = 'w'; return; }
    let c = gcache.get(hm); if (!c) { c = measure(hm); if (!c.ok) { U.tpSkip = 'measure'; return; } gcache.set(hm, c); }
    // body frame: forward, left, up
    worldModel.getWorldQuaternion(qS);
    tF.set(0, 0, 1).applyQuaternion(qS); tF.y = 0; if (tF.lengthSq() < 1e-8) return; tF.normalize();
    tL.set(tF.z, 0, -tF.x);                                         // left of forward (y up)
    const yaw = U.cfg.tp.yaw, pit = U.cfg.tp.pitch;
    tZ.copy(tF).multiplyScalar(Math.cos(yaw)).addScaledVector(tL, Math.sin(yaw)).normalize();
    tZ.multiplyScalar(Math.cos(pit)).y = Math.sin(pit); tZ.normalize();   // desired barrel (butt -> muzzle), world
    tY.set(0, 1, 0).addScaledVector(tZ, -tZ.y).normalize();               // desired gun up
    tX.crossVectors(tY, tZ).normalize();
    // gun basis in hm space: (u x a, u, a) -> world basis (tX, tY, tZ)
    tR.crossVectors(c.u, c.a).normalize();
    mB.makeBasis(tR, c.u, c.a); qL.setFromRotationMatrix(mB);             // hm-local frame of the gun
    mG.makeBasis(tX, tY, tZ); qG.setFromRotationMatrix(mG);               // desired world frame of the gun
    qD.copy(qL).invert(); qG.multiply(qD);                                 // desired hm world quaternion
    hm.parent.getWorldQuaternion(qPar); qPar.invert(); qG.premultiply(qPar);   // to hm local
    qKeep.copy(hm.quaternion); keepObj = hm;
    hm.quaternion.slerp(qG, wT);
    hm.updateMatrixWorld(true);
    U.tp++; U.tpSkip = '';
  }
  let ourR = null, qKeep = new T.Quaternion(), keepObj = null;
  function hookRender() {
    // wrap once; later wrappers of other layers still call through to us
    try {
      if (ourR || typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      const rd = renderer.render;
      const f = function (sc, cam) {
        if (sc !== (typeof scene !== 'undefined' ? scene : null) || cam !== (typeof camera !== 'undefined' ? camera : null)) return rd.apply(this, arguments);
        keepObj = null;
        try { tpPose(); } catch (e) { ERR('tp', e); }
        try { return rd.apply(this, arguments); }
        finally { if (keepObj) { keepObj.quaternion.copy(qKeep); keepObj = null; } }   // vanilla orientation back after the draw
      };
      f.__aniGunPose = 1; ourR = f; renderer.render = f;
    } catch (e) { ERR('hook', e); }
  }
  function tick() { try { tickCfg(); attach(); hookRender(); tpFix(); } catch (e) { ERR('tick', e); } }
  tick(); setInterval(tick, 250);
})(typeof window !== 'undefined' ? window : this);
