
/* GLX-ANIGUNPOSE2 (v1.2.278, Animations): the third-person musket is held at a ready across the chest, and the
   first-person pistol hand comes up from the lower right.
   Third person: the player model's arms are posed by the pilot rig from a wrist target per hand (the third-person
   animation layer sets those targets each frame). Just before the rig solves them, this layer moves the right wrist
   to the stock wrist by the right hip/chest and the left wrist under the fore-end, then right after the rig has posed
   the bones it turns the held musket so its barrel crosses the body up and to the left and seats it exactly on the
   right hand, so the gun stays in the hands and cannot drift. Aiming and reloading fade it out. Rifles only.
   First person: the pistol forearm is aimed from a lower elbow so it rises from the bottom right, not along the screen.
   Aiming down sights is untouched. Allocation-free per frame. Off: window.__noAniGunPose2 = 1. Stats: window.__aniGunPose2. */
(function aniGunPose2(W) {
  'use strict';
  const T = W.THREE; if (!T) return;
  if (W.__aniGunPose2 && W.__aniGunPose2.kill) W.__aniGunPose2.kill();   // lab re-injection only
  const U = W.__aniGunPose2 = {ver: 'anigunpose-2', on: 0, err: null, tp: 0, fp: 0, restore: 0, skip: '', hook: 0, gripErr: 0, gripMax: 0, w: 0, measured: 0,
    cfg: {
      // third person, relative to the body: [right, up, forward] metres from the feet; barrel direction [right, up, forward]
      tp: {wrist: [0.17, 1.12, 0.24], dir: [-0.74, 0.50, 0.18], fore: 0.40, drop: 0.05, cant: 0.25, fade: 7},
      // first person pistol forearm elbow target (camera space)
      pistolElbowR: [0.42, -0.85, -0.05]
    }};
  let off0 = 0;
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const off = () => !!W.__noAniGunPose2 || off0;
  const V = () => new T.Vector3();

  // ---------- third person ----------
  const gcache = new WeakMap();
  const sP = V(), sM = V();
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

  const Fv = V(), Rv = V(), Uv = V(), Dd = V(), Ug = V(), Tr = V(), Tl = V(), Xg = V(), tR = V(), qDes = new T.Quaternion(), qCur = new T.Quaternion(), qPar = new T.Quaternion(), qL = new T.Quaternion(), mB = new T.Matrix4(), mG = new T.Matrix4(), pp = V();
  Uv.set(0, 1, 0);
  let wT = 0, lastT = 0, curHm = null, pend = 0;
  function tpAim() { try { return !!((W.__c340 && W.__c340.k > 0.3) || (W.__c288 && W.__c288.aiming) || (W.__c145 && W.__c145.hold)); } catch (_) { return false; } }
  function reloading() { try { return gunReload > 0 && GUN[gunReloadId]; } catch (_) { return false; } }
  // before the rig solves: set the wrist targets, work out the barrel
  function pre(model) {
    if (off()) { U.skip = 'off'; return 0; }
    if (typeof worldModel === 'undefined' || model !== worldModel || !worldModel.visible || typeof camMode === 'undefined' || !camMode) { U.skip = 'cam'; return 0; }
    const u = worldModel.userData; if (!u || !u.arms || !u.pilot) { U.skip = 'rig'; return 0; }
    const hm = typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; if (!hm || !hm.parent || !hm.visible) { U.skip = 'hm'; return 0; }
    let hid = 0; try { hid = parseInt(heldId) || 0; } catch (_) {}
    if (!GUN[hid] || hid === ((typeof IT !== 'undefined' && IT.PISTOL) || 212)) { U.skip = 'kind'; return 0; }
    const tR1 = u.arms[1].userData.pilotTarget, tL1 = u.arms[0].userData.pilotTarget; if (!tR1 || !tL1) { U.skip = 'tgt'; return 0; }
    const now = performance.now(), dt = lastT ? Math.min(0.1, Math.max(0, (now - lastT) / 1000)) : 0.016; lastT = now;
    wT += (((tpAim() || reloading()) ? 0 : 1) - wT) * (1 - Math.exp(-dt * U.cfg.tp.fade)); U.w = +wT.toFixed(3);
    if (wT < 0.002) { U.skip = 'w'; return 0; }
    let c = gcache.get(hm); if (!c || c.ch !== hm.children[0]) { c = measure(hm); c.ch = hm.children[0]; if (!c.ok) { U.skip = 'measure'; return 0; } gcache.set(hm, c); U.measured++; }
    const C = U.cfg.tp, y = P.yaw;
    Fv.set(-Math.sin(y), 0, -Math.cos(y)); Rv.set(Math.cos(y), 0, -Math.sin(y));
    const bx = P.x, by = worldModel.position.y, bz = P.z;
    Tr.set(bx, by, bz).addScaledVector(Rv, C.wrist[0]).addScaledVector(Uv, C.wrist[1]).addScaledVector(Fv, C.wrist[2]);
    Dd.set(0, 0, 0).addScaledVector(Rv, C.dir[0]).addScaledVector(Uv, C.dir[1]).addScaledVector(Fv, C.dir[2]).normalize();
    Ug.copy(Uv).addScaledVector(Rv, C.cant); Ug.addScaledVector(Dd, -Ug.dot(Dd)).normalize();     // gun up, tilted a little to the right
    Tl.copy(Tr).addScaledVector(Dd, C.fore).addScaledVector(Ug, -C.drop);
    tR1.position.lerp(Tr, wT); tL1.position.lerp(Tl, wT);
    // desired world orientation of the held mesh: gun axis -> Dd, gun up -> Ug
    Xg.crossVectors(Ug, Dd).normalize();
    mG.makeBasis(Xg, Ug, Dd); qDes.setFromRotationMatrix(mG);
    tR.crossVectors(c.u, c.a).normalize(); mB.makeBasis(tR, c.u, c.a); qL.setFromRotationMatrix(mB).invert();
    qDes.multiply(qL);
    curHm = hm; pend = 1; U.skip = '';
    return 1;
  }
  // after the rig has posed the bones: turn the gun and seat it on the right hand
  function post() {
    const hm = curHm; if (!hm || !hm.parent) return;
    hm.getWorldQuaternion(qCur);
    if (wT < 0.999) qCur.slerp(qDes, wT); else qCur.copy(qDes);
    hm.parent.getWorldQuaternion(qPar).invert();
    hm.quaternion.copy(qPar).multiply(qCur);
    hm.position.multiplyScalar(1 - wT);                        // on the hand (the socket), not where the old pose left it
    hm.updateMatrixWorld(true);
    try { const e = worldModel.userData.arms[1].userData.pilotGripError; if (e != null) { U.gripErr = +(e * 1000).toFixed(1); if (U.gripErr > U.gripMax) U.gripMax = U.gripErr; } } catch (_) {}
    U.tp++;
  }
  function hookSync() {
    try {
      const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return;
      if (P1.sync.__agp2) return;
      const o = P1.sync;
      const f = function (model) {
        let on = 0; try { on = pre(model); } catch (e) { ERR('pre', e); }
        const r = o.apply(this, arguments);
        if (on) { try { post(); } catch (e) { ERR('post', e); } }
        return r;
      };
      f.__agp2 = 1; f.__orig = o; P1.sync = f; U.hook++;
    } catch (e) { ERR('hook', e); }
  }

  // ---------- first person pistol: the sleeve and arm bones turned about the wrist so the forearm rises from the lower right ----------
  // (bone transforms only: the glove mesh, skin and weights are untouched; the hand bone keeps its exact world pose)
  const bM1 = new T.Matrix4(), bM2 = new T.Matrix4(), bM3 = new T.Matrix4(), bHW = new T.Matrix4(), bR = new T.Matrix4(), bT1 = new T.Matrix4(), bT2 = new T.Matrix4(), bL = new T.Matrix4();
  const bPv = V(), bPf = V(), bPe = V(), bQ = new T.Quaternion(), bQ2 = new T.Quaternion();
  const boneIx = new WeakMap();
  const svMap = new WeakMap(), applied = [];
  function svOf(sk, n) { let st = svMap.get(sk); if (!st) { st = {on: 0, c: null, sk, m: []}; for (let k = 0; k < n; k++) st.m.push(new T.Matrix4()); svMap.set(sk, st); } if (applied.indexOf(st) < 0) applied.push(st); return st; }
  // put the arm bones back exactly as the game left them (hand keeps its world pose)
  function unapply() {
    for (let i = 0; i < applied.length; i++) {
      const st = applied[i]; if (!st.on) continue; st.on = 0;
      const sk = st.sk, bs = sk.bones, c = st.c, hand = bs[c.h];
      hand.updateWorldMatrix(true, false); bHW.copy(hand.matrixWorld);
      for (let k = 0; k < c.ch.length; k++) { const b = bs[c.ch[k]]; b.matrix.copy(st.m[k]); b.matrix.decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true); }
      hand.parent.updateWorldMatrix(true, false); bL.copy(hand.parent.matrixWorld).invert().multiply(bHW);
      bL.decompose(hand.position, hand.quaternion, hand.scale); hand.updateMatrixWorld(true);
      sk.update(); U.restore++;
    }
  }
  function chainOf(sk, S) {
    let c = boneIx.get(sk); if (c && c.S === S) return c;
    const bs = sk.bones, ix = n => bs.findIndex(b => b.name === n);
    c = {S, h: ix('hand' + S), fo: ix('forearm' + S), ch: [ix('clavicle' + S), ix('upper_arm' + S), ix('forearm' + S)].filter(i => i >= 0)};
    boneIx.set(sk, c); return c;
  }
  function gloveArm(sk, S, cam, el, w) {
    const c = chainOf(sk, S); if (c.h < 0 || c.fo < 0 || !el) return 0;
    const bs = sk.bones, hand = bs[c.h]; if (!hand.parent) return 0;
    hand.updateWorldMatrix(true, false); bHW.copy(hand.matrixWorld); bPv.setFromMatrixPosition(bHW);
    bM1.copy(bHW).multiply(sk.boneInverses[c.h]);
    bM2.copy(sk.boneInverses[c.fo]).invert(); bM3.multiplyMatrices(bM1, bM2); bPf.setFromMatrixPosition(bM3);
    bPe.set(el[0], el[1], el[2]).applyMatrix4(cam.matrixWorld);
    bPe.sub(bPv); bPf.sub(bPv); if (bPe.lengthSq() < 1e-8 || bPf.lengthSq() < 1e-8) return 0; bPe.normalize(); bPf.normalize();
    bQ.setFromUnitVectors(bPf, bPe); if (w < 0.999) { bQ2.identity().slerp(bQ, w); bQ.copy(bQ2); } bR.makeRotationFromQuaternion(bQ);
    bT1.makeTranslation(bPv.x, bPv.y, bPv.z); bT2.makeTranslation(-bPv.x, -bPv.y, -bPv.z); bR.premultiply(bT1).multiply(bT2);
    const st = svOf(sk, c.ch.length); if (!st.on) { for (let k = 0; k < c.ch.length; k++) st.m[k].copy(bs[c.ch[k]].matrix); st.on = 1; st.c = c; }
    for (let k = 0; k < c.ch.length; k++) {
      const b = bs[c.ch[k]]; if (!b.parent) continue;
      bM2.copy(sk.boneInverses[c.ch[k]]).invert(); bM3.multiplyMatrices(bM1, bM2).premultiply(bR);
      b.parent.updateWorldMatrix(true, false); bL.copy(b.parent.matrixWorld).invert().multiply(bM3);
      bL.decompose(b.position, b.quaternion, b.scale); b.updateMatrix(); b.updateMatrixWorld(true);   // the arm bones are frozen (matrixAutoUpdate off): recompose by hand
    }
    hand.parent.updateWorldMatrix(false, false); bL.copy(hand.parent.matrixWorld).invert().multiply(bHW);
    bL.decompose(hand.position, hand.quaternion, hand.scale); hand.updateMatrixWorld(true);
    if (!isFinite(hand.position.x + hand.position.y + hand.position.z)) return 0;
    return 1;
  }

  const seenSk2 = new Set();
  function gunKind() {
    try { return (typeof camMode !== 'undefined' && camMode === 0 && typeof selId !== 'undefined' && selId === ((typeof IT !== 'undefined' && IT.PISTOL) || 212) && GUN[selId]) ? 'p' : ''; } catch (_) { return ''; }
  }
  function onDraw(r, s, cam) {
    try {
      let act = 0;
      const G = W.__aniGunGrip;
      if (!off() && cam && cam.isCamera && G && G.cur && G.w > 0.01 && gunKind()) act = 1;
      if (!act) { if (applied.length) unapply(); return; }
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig(); if (!rig) return;
      cam.updateMatrixWorld();
      const el = U.cfg.pistolElbowR, w = Math.min(1, G.w); seenSk2.clear();
      rig.traverse(o => {
        if (!o.isSkinnedMesh || !o.visible || !o.skeleton || seenSk2.has(o.skeleton) || !/_R_/.test(o.name || '')) return;
        seenSk2.add(o.skeleton);
        if (gloveArm(o.skeleton, 'R', cam, el, w)) { o.skeleton.update(); U.fp++; }
      });
    } catch (e) { ERR('fp', e); }
  }
  let sent = null;
  function mkSentinel() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e-4);
    const m = new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, depthTest: false});
    const s = new T.Mesh(g, m);
    s.name = 'aniGunPose2Sentinel'; s.renderOrder = -999999998; s.frustumCulled = false; s.castShadow = false; s.receiveShadow = false;   // after the hand magnet (-1e9) and the first pose layer (-999999999)
    s.userData.armSwitchKeep = 1; s.userData.aniGunPose = 1; s.userData.noCull = 1;
    s.onBeforeRender = onDraw;
    return s;
  }
  function attach() {
    try {
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig(); if (!rig) return;
      if (!sent) sent = mkSentinel();
      if (sent.parent !== rig) rig.add(sent);
      sent.visible = !off();
    } catch (e) { ERR('attach', e); }
  }
  function tick() { try { hookSync(); attach(); U.on = off() ? 0 : 1; } catch (e) { ERR('tick', e); } }
  const iv = setInterval(tick, 250); tick();
  U.tick = tick; U.kill = function () { clearInterval(iv); off0 = 1; try { unapply(); } catch (_) {} try { if (sent && sent.parent) sent.parent.remove(sent); } catch (_) {} try { const P1 = W.__pilot1235; if (P1 && P1.sync && P1.sync.__agp2 && P1.sync.__orig) P1.sync = P1.sync.__orig; } catch (_) {} };
})(typeof window !== 'undefined' ? window : this);
