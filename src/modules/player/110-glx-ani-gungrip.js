
/* GLX-ANIGUNGRIP (v1.2.250, Animations): the pistol and the musket are held properly in first person.
   Measured on live 1.2.194: the pistol palm sat 96 mm off the grip with the index 57 mm off the gun and the barrel tipped up;
   the musket butt floated 14 cm in front of the lens with the barrel turned 15.5 deg left, both hands bunched at a third of
   the gun (the support hand was not under the fore-end) and the support forearm came in from the right.
   Now, at draw time only (after every other layer has posed the frame, restored straight after), in first person at the hip:
   - the gun is re-posed as a rigid whole: musket butt back at the shoulder (at the lens plane, low right), barrel nearly
     straight down the view; pistol held level, low right, barrel nearly straight ahead;
   - the hands are re-seated on the real (textured GLB) gun, measured from its own geometry: musket firing hand round the
     wrist of the stock just behind the trigger, palm on the right side; support hand palm-up under the fore-end at ~60% of
     the length, its forearm running down-left off screen; pistol: the grip sits in the palm, index along the frame toward
     the trigger, the other fingers round the grip;
   - finger curl for the gun holds is set to a firmer wrap (index straighter on the trigger).
   Aiming (ADS) and every reload fade it out smoothly, so the sight picture, the RE4 pistol reload and the musket reload
   are exactly as before. Third person is handled at the end of this file. Nothing deleted; the gun meshes, textures,
   jitter fixes and every other hold are untouched. Allocation-free per frame.
   window.__noAniGunGrip = 1 turns it off. Stats/debug: window.__aniGunGrip. */
(function aniGunGrip(W) {
  'use strict';
  const T = W.THREE; if (!T) return;
  const U = W.__aniGunGrip = {on: 0, err: null, ver: 'anigungrip-7', n: 0, seats: 0, w: 0, frames: 0, dbg: null, onDraw: null,
    cfg: {
      rifle: {butt: [0.165, -0.185, 0.03], dir: [-0.05, 0.035, -1], roll: 0.0,
        rS: 0.00, rY: [0.22, 0.12, 0.96], rZ: [0.15, -0.35, -0.92], rOff: 0.070, rOz: 0.026,
        lS: 0.60, lDrop: 0.012, lY: [0.20, 0.0, 1.0], lZ: [0.0, -1.0, 0.0], lOff: 0.040, lOz: 0.0},
      pistol: {rear: [0.145, -0.105, -0.28], dir: [-0.02, 0.0, -1], roll: 0.0,
        gT: 0.42, lift: 0.012, rY: [0.20, 0.15, 0.96], rZ: [-0.85, 0.20, 0.15], rOff: 0.068, rOz: 0.022},
      fade: 7, tp: 1}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const off = () => !!W.__noAniGunGrip;
  const V = () => new T.Vector3();
  // ---------- temps (allocated once) ----------
  const tM = new T.Matrix4(), tM2 = new T.Matrix4(), tM3 = new T.Matrix4(), tB = new T.Matrix4(), tC = new T.Matrix4();
  const tP = V(), tP2 = V(), tS = V(), tX = V(), tY = V(), tZ = V(), tA = V(), tU = V(), tR = V(), tG = V(), tD = V(), tE = V();
  const tQ = new T.Quaternion(), tQ2 = new T.Quaternion(), tQI = new T.Quaternion();
  const saveHandP = V(), saveHandQ = new T.Quaternion(), saveH = [[V(), new T.Quaternion()], [V(), new T.Quaternion()]];
  const tTL = V(), tTR = V(), tPL = V(), tPR = V();
  U.mlFrac = 0; U.mlMm = 0; U.mlUp = 0; U.mrFrac = 0; U.mrMm = 0; U.mrUp = 0;
  const CUR = {w: 0, isP: false};
  const GF = {a: null, u: null, r: null};
  let wr = 1, lastT = 0, active = 0, gNow = null, kindNow = '', rigObj = null, savedHand = 0, savedH = [0, 0];
  // ---------- gun geometry, measured once per gun object ----------
  const cache = new WeakMap();
  function denorm(attr) {
    const A = attr.array; if (!attr.normalized) return 1;
    return A instanceof Int16Array ? 1 / 32767 : A instanceof Int8Array ? 1 / 127 : A instanceof Uint16Array ? 1 / 65535 : A instanceof Uint8Array ? 1 / 255 : 1;
  }
  function isGlb(o, isP) {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return false;
    const n = o.name || '';
    if (isP) return /service_pistol/.test(n);
    if (!/bolt_action_rifle_7_62/.test(n)) return false;
    return !/scope|glass/i.test(n + ' ' + ((o.material && o.material.name) || ''));
  }
  function sample(g, isP, filt, out) {
    g.updateWorldMatrix(true, true);
    tM.copy(g.matrixWorld).invert();
    g.traverse(o => {
      if (!isGlb(o, isP) || (filt && !filt.test(o.name || ''))) return;
      const pa = o.geometry.attributes.position, k = denorm(pa), n = pa.count, step = Math.max(1, Math.floor(n / 600)), A = pa.array, isz = pa.itemSize;
      const ib = pa.isInterleavedBufferAttribute;
      tM2.multiplyMatrices(tM, o.matrixWorld);
      for (let i = 0; i < n; i += step) {
        if (ib) tP.set(pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k); else tP.set(A[i * isz] * k, A[i * isz + 1] * k, A[i * isz + 2] * k);
        tP.applyMatrix4(tM2); out.push(tP.x, tP.y, tP.z);
      }
    });
    return out;
  }
  function mean(p, o) { let x = 0, y = 0, z = 0; const n = p.length / 3; for (let i = 0; i < p.length; i += 3) { x += p[i]; y += p[i + 1]; z += p[i + 2]; } return o.set(x / n, y / n, z / n); }
  function pca(p, m, o) {
    let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
    for (let i = 0; i < p.length; i += 3) { const x = p[i] - m.x, y = p[i + 1] - m.y, z = p[i + 2] - m.z; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
    o.set(1, 0.3, 0.2).normalize();
    for (let k = 0; k < 40; k++) { const x = xx * o.x + xy * o.y + xz * o.z, y = xy * o.x + yy * o.y + yz * o.z, z = xz * o.x + yz * o.y + zz * o.z; o.set(x, y, z).normalize(); }
    return o;
  }
  function measure(g, isP) {
    const c = {ok: 0};
    try {
      const all = sample(g, isP, null, []); if (all.length < 30) return c;
      const m = mean(all, V());
      const body = isP ? sample(g, true, /slide/, []) : all;
      const mb = mean(body.length >= 30 ? body : all, V());
      const a = pca(body.length >= 30 ? body : all, mb, V());
      const trig = sample(g, isP, /trigger/, []);
      const tg = trig.length ? mean(trig, V()) : m.clone();
      let tmin = 1e9, tmax = -1e9;
      for (let i = 0; i < all.length; i += 3) { const t = (all[i] - mb.x) * a.x + (all[i + 1] - mb.y) * a.y + (all[i + 2] - mb.z) * a.z; if (t < tmin) tmin = t; if (t > tmax) tmax = t; }
      const tt = (tg.x - mb.x) * a.x + (tg.y - mb.y) * a.y + (tg.z - mb.z) * a.z;
      // rifle: the trigger is nearer the butt; pistol: the hammer is at the rear
      let rearNeg = true;
      if (isP) { const hm = sample(g, true, /hammer/, []); if (hm.length) { const h = mean(hm, V()); rearNeg = ((h.x - mb.x) * a.x + (h.y - mb.y) * a.y + (h.z - mb.z) * a.z) < 0; } }
      else rearNeg = (tt - tmin) < (tmax - tt);
      if (!rearNeg) { a.negate(); const t0 = tmin; tmin = -tmax; tmax = -t0; }
      const L = tmax - tmin;
      // up: away from the trigger (it hangs below the bore)
      const u = tg.clone().sub(mb); u.addScaledVector(a, -u.dot(a)); if (u.lengthSq() < 1e-12) u.set(0, -1, 0); u.normalize().negate();
      const r = new T.Vector3().crossVectors(a, u).normalize();
      const O = mb.clone().addScaledVector(a, tmin);   // rear end on the axis
      c.O = O; c.a = a; c.u = u; c.r = r; c.L = L; c.tTrig = (rearNeg ? tt : -tt) - tmin;
      // cross sections: centre and extent along u at a station (gun-space units)
      c.pts = Float32Array.from(all);
      c.secC = new Map();
      c.sec0 = s => { let lo = 1e9, hi = -1e9, su = 0, sr = 0, n = 0; const band = Math.max(0.025, L * 0.06);
        for (let i = 0; i < all.length; i += 3) { const dx = all[i] - O.x, dy = all[i + 1] - O.y, dz = all[i + 2] - O.z, t = dx * a.x + dy * a.y + dz * a.z; if (Math.abs(t - s) > band) continue;
          const uu = dx * u.x + dy * u.y + dz * u.z, rr = dx * r.x + dy * r.y + dz * r.z; if (uu < lo) lo = uu; if (uu > hi) hi = uu; su += uu; sr += rr; n++; }
        return n ? {lo, hi, cu: su / n, cr: sr / n, n} : null; };
      c.sec = s => { const key = Math.round(s * 1e4); if (c.secC.has(key)) return c.secC.get(key); const v = c.sec0(s); if (c.secC.size > 64) c.secC.clear(); c.secC.set(key, v); return v; };
      if (isP) {
        const mg = sample(g, true, /magazine/, []);
        if (mg.length >= 30) { const mm = mean(mg, V()); const ga = pca(mg, mm, V()); if (ga.dot(u) < 0) ga.negate();
          let lo = 1e9, hi = -1e9; for (let i = 0; i < mg.length; i += 3) { const t = (mg[i] - mm.x) * ga.x + (mg[i + 1] - mm.y) * ga.y + (mg[i + 2] - mm.z) * ga.z; if (t < lo) lo = t; if (t > hi) hi = t; }
          c.grip = {m: mm, ax: ga, lo, hi}; }
      }
      // seats in gun space: point G and the hand axes (gun-frame coefficients turned into gun-space vectors)
      c.ok = 1;
    } catch (e) { ERR('measure', e); }
    return c;
  }
  function gunInfo(g, isP0) {
    let c = cache.get(g);
    const isP = isP0 != null ? isP0 : +g.userData.gun === ((typeof IT !== 'undefined' && IT.PISTOL) || 212);
    let n = 0; g.traverse(o => { if (isGlb(o, isP)) n++; });
    if (!c || c.n !== n) { c = n ? measure(g, isP) : {ok: 0}; c.n = n; c.isP = isP; cache.set(g, c); }
    return c;
  }
  const vin = (v, k, c) => v.set(0, 0, 0).addScaledVector(c.a, k[0]).addScaledVector(c.u, k[1]).addScaledVector(c.r, k[2]);
  // ---------- gate ----------
  function gun() {
    try { if (typeof camMode === 'undefined' || camMode !== 0 || typeof held === 'undefined' || !held || typeof hand === 'undefined' || !hand || !hand.visible) return null;
      if (!W.__vm || !W.__vm.on) return null;
      const g = held.children[0]; if (!g || !g.userData || !g.userData.gun || !GUN[selId] || !(cnt(selId) > 0)) return null;
      if (!g.visible || !g.userData.c322) return null;
      return g; } catch (_) { return null; }
  }
  function reloading() { try { return gunReload > 0 && GUN[gunReloadId] && gunReloadId === selId; } catch (_) { return false; } }
  // ---------- pre-render: re-pose the gun carrier (hand) ----------
  function pre() {
    active = 0; gNow = null;
    const now = performance.now(), dt = lastT ? Math.min(0.1, Math.max(0, (now - lastT) / 1000)) : 0.016; lastT = now;
    if (off()) { wr = 1; return; }
    const g = gun(); if (!g) { wr = 1; return; }
    const c = gunInfo(g); if (!c.ok) return;
    const k = Math.max(0, Math.min(1, +W.__vm.k || 0)), e = k * k * (3 - 2 * k);
    const tgt = reloading() ? 0 : 1; wr += (tgt - wr) * (1 - Math.exp(-dt * U.cfg.fade));
    const w = wr * (1 - e); U.w = +w.toFixed(3);
    if (w < 0.002) return;
    const C = c.isP ? U.cfg.pistol : U.cfg.rifle;
    // C350 reparents hand+rig to the viewmodel camera (vc) for the depth-cleared pass, so
    // parent is not always the world camera. Pose in the current parent (view) space.
    if (!hand.parent) return;
    hand.updateMatrix(); g.updateWorldMatrix(false, false);
    tM.identity(); for (let x = g; x && x !== hand; x = x.parent) { x.updateMatrix(); tM.premultiply(x.matrix); }
    tM.premultiply(hand.matrix);                       // g -> view parent (camera or __vm vc)
    tA.copy(c.a).transformDirection(tM); tU.copy(c.u).transformDirection(tM); tR.crossVectors(tA, tU).normalize(); tU.crossVectors(tR, tA).normalize();
    tP.copy(c.O).applyMatrix4(tM);                     // rear end, camera space
    // desired frame
    const d = C.dir; tD.set(d[0], d[1], d[2]).normalize();
    tE.set(0, 1, 0).addScaledVector(tD, -tD.y).normalize();
    if (C.roll) tE.applyAxisAngle(tD, C.roll);
    tX.crossVectors(tD, tE).normalize();
    // rotation current -> desired: Rd * Rc^-1 with bases (r, u, -a)
    tB.makeBasis(tR, tU, tS.copy(tA).negate()); tQ.setFromRotationMatrix(tB);
    tB.makeBasis(tX, tE, tS.copy(tD).negate()); tQ2.setFromRotationMatrix(tB);
    tQI.copy(tQ).invert(); tQ2.multiply(tQI);          // delta rotation
    tQ.identity().slerp(tQ2, w);
    const R = c.isP ? C.rear : C.butt;
    tG.set(R[0], R[1], R[2]);
    // new rear = desired, blended
    tS.copy(tP).applyQuaternion(tQ);                   // where the rear would go after rotation about the camera origin
    tG.lerp(tP, 1 - w);                                // blended target rear
    tG.sub(tS);                                        // translation
    // apply to the hand: M' = Tr * Rq * M
    savedHand = 1; saveHandP.copy(hand.position); saveHandQ.copy(hand.quaternion);
    hand.position.applyQuaternion(tQ).add(tG); hand.quaternion.premultiply(tQ);
    hand.updateMatrix();
    active = 1; gNow = g; kindNow = c.isP ? 'pistol' : 'musket'; U.on = 1; U.frames++;
    CUR.w = w; CUR.isP = c.isP; U.cur = CUR;
  }
  // ---------- seat the hands on the real gun (runs inside the rig's own matrix update, last) ----------
  const seated = [null, null];
  function target(arm, side) {
    // Seat p.h (the measured palm bone). Seating the 1285 wrap in gg4 left the palm unmoved.
    return arm && arm.userData && arm.userData.p && arm.userData.p.h;
  }
  function seatOne(arm, side, idx, G, yv, zv, offY, offZ, wgt) {
    const o = target(arm, side); if (!o || !o.parent) return;
    tY.copy(yv); tZ.copy(zv); tZ.addScaledVector(tY, -tZ.dot(tY)).normalize(); tY.normalize(); tZ.addScaledVector(tY, -tZ.dot(tY)).normalize();
    tX.crossVectors(tY, tZ).normalize();
    tP2.copy(G).addScaledVector(tY, -offY).addScaledVector(tZ, -offZ);
    tC.makeBasis(tX, tY, tZ).setPosition(tP2);
    o.parent.updateWorldMatrix(true, false);
    tC.premultiply(tM3.copy(o.parent.matrixWorld).invert());
    tC.decompose(tS, tQ2, tE);
    if (!isFinite(tS.x + tS.y + tS.z + tQ2.w)) return;
    if (!savedH[idx]) { saveH[idx][0].copy(o.position); saveH[idx][1].copy(o.quaternion); seated[idx] = o; savedH[idx] = 1; }
    if (wgt >= 0.999) { o.position.copy(tS); o.quaternion.copy(tQ2); } else { o.position.lerp(tS, wgt); o.quaternion.slerp(tQ2, wgt); }
    o.updateMatrixWorld(true);
    // reachMm: distance from the palm to the offset seat point (world). mlMm/mrMm stay
    // the distance to the pre-offset station (so rifle L is ~lOff when seated).
    (idx ? tPL : tPR).set(0, 0, 0);
    o.getWorldPosition(idx ? tPL : tPR);
    if (idx) U.mlReach = tPL.distanceTo(tP2) * 1000; else U.mrReach = tPR.distanceTo(tP2) * 1000;
    U.seats++;
  }
  function updateSkins(rig) {
    if (!rig) return;
    const walk = o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.update(); const ch = o.children; for (let i = 0, n = ch.length; i < n; i++) walk(ch[i]); };
    walk(rig);
  }
  function seat(rig) {
    if (!active || !gNow || off()) return;
    const g = gNow, c = cache.get(g); if (!c || !c.ok) return;
    const w = U.cur ? U.cur.w : 0; if (w < 0.002) return;
    g.updateWorldMatrix(true, false);
    const mw = g.matrixWorld;
    const C = c.isP ? U.cfg.pistol : U.cfg.rifle;
    const R = rig.userData.R, Lm = rig.userData.L;
    // world-space gun axes
    tA.copy(c.a).transformDirection(mw); tU.copy(c.u).transformDirection(mw); tR.crossVectors(tA, tU).normalize();
    const gf = GF; GF.a = tA; GF.u = tU; GF.r = tR;
    if (c.isP) {
      if (!c.grip) return;
      const gr = c.grip, t = gr.hi - (gr.hi - gr.lo) * C.gT;
      tG.copy(gr.m).addScaledVector(gr.ax, t).applyMatrix4(mw);
      if (C.lift) tG.addScaledVector(tU, C.lift);
      vin(tD, C.rY, gf); vin(tE, C.rZ, gf);
      tTR.copy(tG);
      seatOne(R, 'R', 0, tG, tD, tE, C.rOff, C.rOz, w);
    } else {
      const sR = c.tTrig + C.rS * c.L, secR = c.sec(sR);
      function at(s, sec) {
        const p = tG.copy(c.O).addScaledVector(c.a, s);
        if (sec) p.addScaledVector(c.u, sec.cu).addScaledVector(c.r, sec.cr);
        return p.applyMatrix4(mw);
      }
      vin(tD, C.rY, gf); vin(tE, C.rZ, gf); tTR.copy(at(sR, secR)); seatOne(R, 'R', 0, tTR, tD, tE, C.rOff, C.rOz, w);
      const sL = C.lS * c.L, secL = c.sec(sL);
      // support hand: station at 60%, on the underside of the wood (sec.lo), then a
      // small further drop along gun-down so the palm sits under the fore-end
      tG.copy(c.O).addScaledVector(c.a, sL);
      if (secL) tG.addScaledVector(c.r, secL.cr).addScaledVector(c.u, secL.lo);
      tG.applyMatrix4(mw);
      tG.addScaledVector(tU, -(C.lDrop != null ? C.lDrop : 0.012));
      U.lWhy = !Lm ? 'noL' : ('lo:' + (secL && +secL.lo.toFixed(3)) + ' drop:' + (C.lDrop || 0.012));
      if (Lm) { vin(tD, C.lY, gf); vin(tE, C.lZ, gf); tTL.copy(tG); seatOne(Lm, 'L', 1, tG, tD, tE, C.lOff, C.lOz, w); }
    }
    try { updateSkins(rig); } catch (e) { ERR('skin', e); }
    try {
      const c2 = cache.get(g);
      if (c2 && c2.ok) {
        g.updateWorldMatrix(true, false);
        const mw = g.matrixWorld;
        const RR = rig.userData.R, LL = rig.userData.L;
        const pR = RR && RR.userData && RR.userData.p && RR.userData.p.h;
        const pL = LL && LL.userData && LL.userData.p && LL.userData.p.h;
        tA.copy(c2.a).transformDirection(mw);
        tU.copy(c2.u).transformDirection(mw);
        tP.copy(c2.O).applyMatrix4(mw);
        // world length of the gun axis (c.L is local); frac must use this
        tS.copy(c2.O).addScaledVector(c2.a, c2.L).applyMatrix4(mw);
        const worldL = tS.distanceTo(tP) || c2.L;
        U.worldL = worldL; U.localL = c2.L; U.isP = c2.isP ? 1 : 0;
        if (pR) {
          pR.getWorldPosition(tPR);
          const s = tPR.dot(tA) - tP.dot(tA);
          U.mrFrac = worldL ? s / worldL : 0;
          U.mrMm = tPR.distanceTo(tTR) * 1000;
          U.mrUp = (tPR.x - tP.x - tA.x*s)*tU.x + (tPR.y - tP.y - tA.y*s)*tU.y + (tPR.z - tP.z - tA.z*s)*tU.z;
        }
        if (pL) {
          pL.getWorldPosition(tPL);
          const s = tPL.dot(tA) - tP.dot(tA);
          U.mlFrac = worldL ? s / worldL : 0;
          U.mlMm = tPL.distanceTo(tTL) * 1000;
          U.mlUp = (tPL.x - tP.x - tA.x*s)*tU.x + (tPL.y - tP.y - tA.y*s)*tU.y + (tPL.z - tP.z - tA.z*s)*tU.z;
        }
      }
    } catch (e) { ERR('meas', e); }
    U.n++;
  }
  function restore() {
    if (U.hold) return;
    try {
      if (savedHand) { hand.position.copy(saveHandP); hand.quaternion.copy(saveHandQ); hand.updateMatrix(); savedHand = 0; }
      if (rigObj) for (let i = 0; i < 2; i++) {
        if (!savedH[i]) continue; savedH[i] = 0;
        const o = seated[i] || (rigObj.userData[i ? 'L' : 'R'] && rigObj.userData[i ? 'L' : 'R'].userData.p && rigObj.userData[i ? 'L' : 'R'].userData.p.h);
        seated[i] = null; if (!o) continue;
        o.position.copy(saveH[i][0]); o.quaternion.copy(saveH[i][1]);
      }
    } catch (e) { ERR('restore', e); }
    active = 0;
  }
  // Do not wrap rig.updateMatrixWorld: 1347's seatMusketHands re-wraps that hook
  // on a tick, copies flags, and would stack with us (gg6 ran tens of thousands
  // of seats/frame-chain). C350 draws the gun and arms in a second pass on
  // __vm.vs / vc via the INNER renderer.render (bypassing any later wrap of
  // renderer.render) after reparenting them onto vc; 1347 then reseats vanilla
  // during that pass's UMW, which is what is actually drawn (gg8/gg10). We trap
  // __vm.vs onBeforeRender (stay last via a setter) and seat after 1347 there.
  function wrapRig() {
    try {
      if (!W.__fpa || !W.__fpa.rig) return;
      const rig = W.__fpa.rig(); if (rig) rigObj = rig;
    } catch (e) { ERR('wrapRig', e); }
  }
  // ---------- finger curl (additive on POSES; restore when off or not holding a gun) ----------
  const POSE = {
    pistol:  { p: [0.18, 1.42, 1.48, 1.36], d: [0.12, 1.22, 1.28, 1.16], t: [0.95, 0.70], tY: 0.55, tZ: 0.32 },
    musket:  { p: [0.28, 1.50, 1.55, 1.42], d: [0.16, 1.28, 1.34, 1.22], t: [1.05, 0.88], tY: 0.68, tZ: 0.40 },
    support: { p: [1.20, 1.32, 1.36, 1.24], d: [1.00, 1.14, 1.18, 1.06], t: [0.55, 0.40], tY: 0.28, tZ: 0.16 }
  };
  let poseOn = 0, poseOld = null;
  function copyPose(dst, src) {
    if (!dst || !src) return;
    dst.p = src.p.slice(); dst.d = src.d.slice(); dst.t = src.t.slice(); dst.tY = src.tY; dst.tZ = src.tZ;
  }
  function applyPoses(on) {
    try {
      const H = W.__handsFp1285; if (!H || !H.POSES) return;
      if (on && !poseOld) {
        poseOld = {};
        for (const k of ['pistol', 'musket', 'support']) if (H.POSES[k]) poseOld[k] = { p: H.POSES[k].p.slice(), d: H.POSES[k].d.slice(), t: H.POSES[k].t.slice(), tY: H.POSES[k].tY, tZ: H.POSES[k].tZ };
      }
      const src = on ? POSE : poseOld;
      if (!src) return;
      for (const k of Object.keys(src)) if (H.POSES[k]) copyPose(H.POSES[k], src[k]);
      const MH = W.__fp1347 && W.__fp1347.mh;
      if (MH) {
        if (on) { MH.rPose = POSE.musket; MH.lPose = POSE.support; }
        else if (poseOld) { if (poseOld.musket) MH.rPose = poseOld.musket; if (poseOld.support) MH.lPose = poseOld.support; }
      }
      if (H.poseKind && H.kind && (H.kind === 'pistol' || H.kind === 'musket')) H.poseKind(H.kind);
      poseOn = on ? 1 : 0;
    } catch (e) { ERR('pose', e); }
  }
  function tickPose() {
    const want = !off() && !!(typeof camMode !== 'undefined' && camMode === 0 && typeof selId !== 'undefined' && typeof GUN !== 'undefined' && GUN[selId]);
    if (want !== !!poseOn) applyPoses(want);
  }

  let ourRender = null, seatGen = 0, lastSeatGen = 0, lastTpGen = 0, wrapLive = 0;
  function hookRender() {
    // Stay on the render path by identity. 1347 may replace renderer.render and
    // copy our flag; never wrap again (that stacked in gg6). Put our function back.
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      if (renderer.render === ourRender) return;
      if (ourRender) {
        // 1347 copies our flag onto a new wrapper that may not call us.
        // Reclaim only then. Leave other wrappers (e.g. __aniState) in place.
        if (renderer.render && renderer.render.__aniGunGrip) renderer.render = ourRender;
        return;
      }
      const rd = renderer.render;
      const f = function (sc, cam) {
        if (sc !== scene || cam !== camera) return rd.apply(this, arguments);
        wrapLive = 1;
        const vmPass = !!((U.vmHooked && W.__vm && W.__vm.on && W.__vm.vs) || (W.__fpVm333 && W.__fpVm333.hooked && W.__fpVm333.hooked.render));
        try { if (!vmPass) { wrapRig(); pre(); } } catch (e) { ERR('pre', e); restore(); wrapLive = 0; }
        let auto = 1;
        try {
          // When C350's viewmodel pass is live, the gun and arms are removed from
          // the world camera, reparented to __vm's vc, and drawn with the INNER
          // renderer.render (vs, vc) — that bypasses this wrapper. Seating happens
          // on __vm.vs onBeforeRender (hookVm). We still wrap the outer render so
          // restore() in finally runs after the VM pass has drawn.
          if (!vmPass) {
            if (sc && typeof sc.autoUpdate === 'boolean') { auto = sc.autoUpdate ? 1 : 0; sc.autoUpdate = false; }
            try { if (sc && sc.updateMatrixWorld) sc.updateMatrixWorld(); } catch (e) { ERR('umw', e); }
            try { if (cam && cam.updateMatrixWorld) cam.updateMatrixWorld(); } catch (_) {}
            try { if (active && rigObj) { seat(rigObj); lastSeatGen = ++seatGen; } } catch (e) { ERR('seat', e); }
            try { tpStep(); lastTpGen = seatGen; } catch (e) { ERR('tp', e); }
          }
          return rd.apply(this, arguments);
        } finally {
          try { if (!vmPass && sc && typeof sc.autoUpdate === 'boolean') sc.autoUpdate = !!auto; } catch (_) {}
          if (active && U.onDraw) { try { U.onDraw(); } catch (_) {} }
          restore();
          wrapLive = 0;
        }
      };
      f.__aniGunGrip = 1; ourRender = f; renderer.render = f;
    } catch (e) { ERR('hook', e); }
  }

  // ---------- third person: butt to the shoulder, hands on the real gun (pilot body) ----------
  let wrT = 1, lastTT = 0, sceneHooked = 0;
  const tpA = V(), tpU = V(), tpO = V(), tpG = V(), tpS = V(), tpF = V(), tpD = V(), tpM = new T.Matrix4();
  function tpAim() { try { return !!((W.__c340 && W.__c340.k > 0.3) || (W.__c288 && W.__c288.aiming) || (W.__c145 && W.__c145.hold)); } catch (_) { return false; } }
  function tpStep() {
    const now = performance.now(), dt = lastTT ? Math.min(0.1, Math.max(0, (now - lastTT) / 1000)) : 0.016; lastTT = now;
    if (off() || !U.cfg.tp) return;
    if (typeof camMode === 'undefined' || !camMode || typeof worldModel === 'undefined' || !worldModel || !worldModel.visible) return;
    const u = worldModel.userData; if (!u || !u.hd || !u.pilot || !u.arms || !W.__pilot1235 || !W.__pilot1235.sync) return;
    const hm = typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; if (!hm || !hm.parent) return;
    let hid = 0; try { hid = parseInt(heldId) || 0; } catch (_) {}
    if (!GUN[hid]) return;
    const isP = hid === ((typeof IT !== 'undefined' && IT.PISTOL) || 212);
    const a1 = u.arms[1], a0 = u.arms[0], t1 = a1 && a1.userData.pilotTarget, t0 = a0 && a0.userData.pilotTarget;
    if (!t1 || !t1.position) return;
    const aim = tpAim();
    const tgt = (aim || reloading()) ? 0 : 1; wrT += (tgt - wrT) * (1 - Math.exp(-dt * U.cfg.fade));
    const w = wrT; if (w < 0.002) return;
    const c = gunInfo(hm, isP); if (!c.ok) return;
    hm.updateWorldMatrix(true, false); const mw = hm.matrixWorld;
    tpA.copy(c.a).transformDirection(mw); tpU.copy(c.u).transformDirection(mw); tR.crossVectors(tpA, tpU).normalize();
    const GFt = GF; GFt.a = tpA; GFt.u = tpU; GFt.r = tR;
    let moved = 0;
    if (!isP) {
      // butt to the shoulder: move the gun along so its rear end sits just in front of the right shoulder pivot
      tpO.copy(c.O).applyMatrix4(mw);
      a1.getWorldPosition(tpS);
      tpF.copy(tpA).setY(0); if (tpF.lengthSq() < 1e-6) tpF.set(0, 0, 1); tpF.normalize();
      tpS.addScaledVector(tpF, 0.06).y -= 0.05;
      tpD.copy(tpS).sub(tpO).multiplyScalar(w);
      if (tpD.lengthSq() > 1e-8 && tpD.lengthSq() < 0.36) {
        hm.getWorldPosition(tpG).add(tpD); tpM.copy(hm.parent.matrixWorld).invert(); tpG.applyMatrix4(tpM); hm.position.copy(tpG); hm.updateMatrixWorld(true); moved = 1;
      }
      const sR = c.tTrig + U.cfg.rifle.rS * c.L, secR = c.sec(sR), sL = U.cfg.rifle.lS * c.L, secL = c.sec(sL);
      if (secR) { tpG.copy(c.O).addScaledVector(c.a, sR).addScaledVector(c.u, secR.cu).addScaledVector(c.r, secR.cr).applyMatrix4(hm.matrixWorld); t1.position.lerp(tpG, w); }
      if (secL && t0 && t0.position) { tpG.copy(c.O).addScaledVector(c.a, sL).addScaledVector(c.u, secL.lo).addScaledVector(c.r, secL.cr).applyMatrix4(hm.matrixWorld); tpG.addScaledVector(tpU, -0.02); t0.position.lerp(tpG, w); }
    } else if (c.grip) {
      // pistol: put the grip in the palm (move the gun so its grip point sits where the hand is)
      const gr = c.grip, t = gr.hi - (gr.hi - gr.lo) * U.cfg.pistol.gT;
      tpG.copy(gr.m).addScaledVector(gr.ax, t).applyMatrix4(mw);
      tpD.copy(t1.position).sub(tpG).multiplyScalar(w);
      if (tpD.lengthSq() < 0.09) { hm.getWorldPosition(tpG).add(tpD); tpM.copy(hm.parent.matrixWorld).invert(); tpG.applyMatrix4(tpM); hm.position.copy(tpG); hm.updateMatrixWorld(true); moved = 1; }
      if (t0 && t0.position && aim) {}
    }
    try { W.__pilot1235.sync(worldModel); } catch (e) { ERR('sync', e); }
    try { worldModel.updateMatrixWorld(true); } catch (_) {}
    U.tpN = (U.tpN || 0) + 1; U.tpMoved = moved; U.tpW = +w.toFixed(3);
  }
  let trappedScene = null, obrPrev = null;
  function hookScene() {
    // If onBeforeRender fires, stay last via a setter trap so replacements cannot
    // drop us. Do not wrap a new function every frame (no stack).
    try {
      if (typeof scene === 'undefined' || !scene) return;
      if (trappedScene === scene && scene.__aniGunGripTrap) return;
      obrPrev = scene.onBeforeRender;
      let inObr = false;
      const ours = function () {
        if (inObr) return;
        inObr = true;
        try {
          try { if (obrPrev && obrPrev !== ours) obrPrev.apply(this, arguments); } catch (_) {}
          try {
            if (U.vmHooked && W.__vm && W.__vm.on && W.__vm.vs) return;
            wrapRig();
            if (!active) pre();
            if (active && rigObj && lastSeatGen !== seatGen + 1) { seat(rigObj); lastSeatGen = seatGen + 1; }
          } catch (e) { ERR('seat', e); }
          try { if (lastTpGen !== lastSeatGen) { tpStep(); lastTpGen = lastSeatGen; } } catch (e) { ERR('tp', e); }
        } finally { inObr = false; }
      };
      ours.__aniGunGrip = 1;
      let oarPrev = scene.onAfterRender, oarTop = null, inOar = false;
      const after = function () {
        if (inOar) return;
        inOar = true;
        try {
          try { if (oarPrev && oarPrev !== after) oarPrev.apply(this, arguments); } catch (_) {}
          if (wrapLive) return;
          try { if (active && U.onDraw) U.onDraw(); } catch (_) {}
          try { restore(); } catch (e) { ERR('oar', e); }
        } finally { inOar = false; }
      };
      after.__aniGunGrip = 1;
      try {
        Object.defineProperty(scene, 'onBeforeRender', {
          configurable: true, enumerable: true,
          get: function () { return ours; },
          set: function (fn) { if (fn && fn !== ours && !fn.__aniGunGrip) obrPrev = fn; }
        });
        Object.defineProperty(scene, 'onAfterRender', {
          configurable: true, enumerable: true,
          get: function () { return oarTop || after; },
          set: function (fn) { if (!fn || fn === after || fn === oarTop || fn.__aniGunGrip) return; oarTop = fn; }
        });
        scene.__aniGunGripTrap = 1;
        trappedScene = scene;
      } catch (e) {
        scene.onBeforeRender = ours;
        try { scene.onAfterRender = after; } catch (_) {}
      }
    } catch (e) { ERR('hookScene', e); }
  }
  let trappedVm = null;
  function hookVm() {
    // C350 draws the gun and arms in a second pass on __vm.vs with the INNER
    // renderer.render, after reparenting hand+rig onto vc. 1347 seats vanilla
    // during that pass's UMW. We stay last on vs.onBeforeRender and seat there.
    try {
      const vs = W.__vm && W.__vm.vs; if (!vs) return;
      if (trappedVm === vs && vs.__aniGunGripTrap) return;
      let vmObr = vs.onBeforeRender;
      const ours = function () {
        try { if (vmObr && vmObr !== ours) vmObr.apply(this, arguments); } catch (_) {}
        try {
          wrapRig();
          pre();
          if (active && rigObj) { seat(rigObj); lastSeatGen = ++seatGen; }
        } catch (e) { ERR('vmSeat', e); }
      };
      ours.__aniGunGrip = 1;
      let vmOar = vs.onAfterRender;
      const after = function () {
        try { if (vmOar && vmOar !== after) vmOar.apply(this, arguments); } catch (_) {}
        if (wrapLive) return; // outer renderer.render finally still has to restore after this draw
        try { if (active && U.onDraw) U.onDraw(); } catch (_) {}
        try { restore(); } catch (e) { ERR('vmOar', e); }
      };
      after.__aniGunGrip = 1;
      try {
        Object.defineProperty(vs, 'onBeforeRender', {
          configurable: true, enumerable: true,
          get: function () { return ours; },
          set: function (fn) { if (fn === ours || (fn && fn.__aniGunGrip)) return; /* capture original once; ignore later assigns so a wrapper of ours cannot recurse */ }
        });
        Object.defineProperty(vs, 'onAfterRender', {
          configurable: true, enumerable: true,
          get: function () { return after; },
          set: function (fn) { if (fn === after || (fn && fn.__aniGunGrip)) return; }
        });
        vs.__aniGunGripTrap = 1;
        trappedVm = vs;
        U.vmHooked = 1;
      } catch (e) {
        vs.onBeforeRender = ours;
        try { vs.onAfterRender = after; } catch (_) {}
        vs.__aniGunGripTrap = 1;
        trappedVm = vs;
        U.vmHooked = 1;
      }
    } catch (e) { ERR('hookVm', e); }
  }
  let _ggTick = 0;
  function boot() {
    if (!U.vmHooked || (++_ggTick & 63) === 0) { hookVm(); hookScene(); hookRender(); }
    tickPose();
    try { requestAnimationFrame(boot); } catch (_) { try { setTimeout(boot, 16); } catch (e) { ERR('raf', e); } }
  }
  boot();
})(typeof window !== 'undefined' ? window : this);
