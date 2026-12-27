
/* GLX-SKHANDS (Skulpter, hands model for Animations): the first-person glove hand (the hands-fp-1285 clone of the
   GLOVE | R/L "articulated finger 0" HeadSkin skin, 2220 verts per side, from scottish-base.glb) is re-sculpted onto the
   locked finger pivots, and its skin weights are smoothed, so finger curls (GLX-ANIHAND, GLX-ANIGUNGRIP, GLX-PHAND1360,
   the hand magnet) close into a clean fist instead of tearing.
   Why: in the live mesh each finger sits 14-20 mm palm-side of its .01/.02 pivots and curls away from the bone line,
   and the weights are hard 1/0 splits that do not sit on the pivots, so a curl rotates the finger about a point 7 mm
   outside the skin: knuckle spikes, web tears and palm slivers past ~0.7 rad.
   What changes (geometry and rig weights only, same vertex count, order, UVs, materials and textures):
   - each finger is straightened onto its bone chain with the pivot inside the finger (centre 2 mm dorsal of the pivot),
     length kept, lateral spread kept, fingertip pulps from GLX-ARM1390 kept; the palm/web band is blended smoothly;
   - edge loops are pulled toward each PIP crease (same vertices, more loops on the bend);
   - weights: smooth hand->.01 blend across the MCP (+-10 mm, split between neighbouring fingers on the palm),
     .01->.02 across the PIP (+-9 mm), hand<->forearm across the wrist (+-13 mm); <= 4 influences, sum 1;
   - bones, names, bind matrices, rest pose, sockets, seats, POSES, flex axes and every animation table are untouched;
     - thumb (v2): thumb.R/L.01 and .02 are re-bound onto the real mesh thumb (.01 at the thumb root, .02 at the IP crease, local +Y
       down the thumb, local +X = the curl axis: positive +X curls the thumb across the palm toward the fingers; L is the mirror), its skin
       weights are smooth hand -> .01 -> .02 blends across the web and the IP crease (<= 4 influences, sum 1). Applied to the FP glove's
       own bone copies only (local position/quaternion, bindQ, along/dorsal/flex, boneInverses), never to the shared glTF, so the base and
       buff third-person models keep their original thumbs; the 40 joints, names, parents and every finger bind are unchanged.
   Order: waits for GLX-ARM1390 (applied once), writes the new data into the glove geometry, and only then lets
   GLX-MDLHANDMESH subdivide it (holds that glove with a placeholder until then), so the smooth FP mesh is built from
   the new shape. Third person (the buff player and the base model) is not touched.
   Data: assets/models/sk-hands-v1/skin-R.bin / skin-L.bin (float32 pos xyz, float32 normal xyz, uint8 joints x4,
   float32 weights x4, in glTF accessor order).
   Off (before load): ?noSkHands=1 or window.__noSkHands = true. Stats: window.__skHands. No per-frame work once done. */
(function skHands(W) {
  const U = W.__skHands = {ver: 'skhands-2', err: null, on: 0, loaded: 0, applied: 0, held: 0, late: 0, skipped: 0, sides: {}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  try { if (W.__noSkHands === true || /[?&]noSkHands=1/i.test(location.search)) { U.skipped = 1; return; } } catch (e) { ERR('flag', e); }
  const N = 2220, HOLD = {skHandsHold: 1}, t0 = performance.now();
  const THUMB = {R: {a: {"p":[0.035471,0.029501,0.01443],"q":[0.039026,-0.551813,-0.363879,0.749381]}, b: {"p":[0.0,0.041476,0.0],"q":[-0.025946,0.015027,-0.02805,0.999157]}}, L: {a: {"p":[-0.035471,0.029501,0.01443],"q":[0.039026,0.551813,0.363879,0.749381]}, b: {"p":[-0.0,0.041476,0.0],"q":[-0.025946,-0.015027,0.02805,0.999157]}}}; // local TRS of thumb.01 (in hand.<side>) and thumb.02 (in thumb.01), glTF xyzw
  const PATH = {R: 'assets/models/sk-hands-v1/skin-R.bin', L: 'assets/models/sk-hands-v1/skin-L.bin'};
  // the 40 joints of scottish-base.glb in skin order: the bins carry these indices; the FP glove clone (1285) keeps only
  // part of the skeleton and renumbers it, so indices are mapped by bone name per glove (missing bone -> that side's hand)
  const JOINTS = ["root", "pelvis", "spine.001", "spine.002", "clavicle.L", "upper_arm.L", "forearm.L", "hand.L", "finger.L.0.01", "finger.L.0.02", "finger.L.1.01", "finger.L.1.02", "finger.L.2.01", "finger.L.2.02", "finger.L.3.01", "finger.L.3.02", "thumb.L.01", "thumb.L.02", "clavicle.R", "upper_arm.R", "forearm.R", "hand.R", "finger.R.0.01", "finger.R.0.02", "finger.R.1.01", "finger.R.1.02", "finger.R.2.01", "finger.R.2.02", "finger.R.3.01", "finger.R.3.02", "thumb.R.01", "thumb.R.02", "neck", "head", "thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R"];
  const norm = s => String(s || '').replace(/[\s.:\/\[\]]/g, '');
  const data = {R: null, L: null}; const done = new WeakSet(); let need = 1, failed = 0;
  Promise.all(['R', 'L'].map(side => fetch(PATH[side] + '?v=skh2').then(r => { if (!r.ok) throw new Error('fetch ' + side + ' ' + r.status); return r.arrayBuffer(); })
    .then(b => { if (b.byteLength !== N * 44) throw new Error(side + ' size ' + b.byteLength);
      data[side] = {pos: new Float32Array(b, 0, N * 3), nrm: new Float32Array(b, N * 12, N * 3), ji: new Uint8Array(b, N * 24, N * 4), wt: new Float32Array(b, N * 28, N * 4)}; })))
    .then(() => { U.loaded = 1; need = 1; }).catch(e => { ERR('load', e); failed = 1; need = 1; tick(); });
  const sideOf = o => { const n = String((o && o.name) || '');
    if (/_R_articulated|GLOVE_\|_R_|visual_arm_slot0|\| R\b/.test(n)) return 'R'; if (/_L_articulated|GLOVE_\|_L_|visual_arm_slot1|\| L\b/.test(n)) return 'L';
    const s = o && o.userData && (o.userData.side || o.userData.fpSide); return s === 'R' || s === 'L' ? s : null; };
  const srcGeo = o => { const m = o.userData && o.userData.mdlHandMesh; return m && m !== HOLD && m.orig ? m.orig : o.geometry; };
  const isGlove = o => { if (!(o && o.isSkinnedMesh && o.userData && o.userData.fpTpHand1285)) return false; const g = srcGeo(o);
    return !!(g && g.attributes && g.attributes.position && g.attributes.position.count === N && g.attributes.skinIndex && g.attributes.skinWeight); };
  const ready1390 = () => { const a = W.__arm1390; return W.__noArm1390 || !a || a.applied >= 1 || performance.now() - t0 > 30000; };
  function boneMap(o, side) {
    const bones = o.skeleton && o.skeleton.bones; if (!bones || !bones.length) return null;
    const at = new Map(); for (let i = 0; i < bones.length; i++) at.set(norm(bones[i].name), i);
    const hand = at.get('hand' + side); if (hand === undefined) return null;
    const map = new Uint16Array(JOINTS.length); let miss = 0;
    for (let j = 0; j < JOINTS.length; j++) { const k = at.get(norm(JOINTS[j])); if (k === undefined) { map[j] = hand; miss++; } else map[j] = k; }
    U.boneMiss = miss; U.bones = bones.length; return map;
  }
  const rebound = new WeakSet();
  function rebindThumb(o, side) { // re-bind this glove's own thumb bone copies (never the shared glTF) BEFORE the new skin weights go in
    const sk = o.skeleton; if (!sk) return 0; if (rebound.has(sk)) return 1;
    const T = W.THREE || (typeof THREE !== 'undefined' ? THREE : null); if (!T) { ERR('three', 0); return 0; }
    const bones = sk.bones, at = new Map(); for (let i = 0; i < bones.length; i++) at.set(norm(bones[i].name), i);
    const ih = at.get('hand' + side), i1 = at.get('thumb' + side + '01'), i2 = at.get('thumb' + side + '02');
    if (ih === undefined || i1 === undefined || i2 === undefined) { ERR('thumb bones', side); return 0; }
    const bh = bones[ih], b1 = bones[i1], b2 = bones[i2], D = THUMB[side];
    if (b1.parent !== bh || b2.parent !== b1) { ERR('thumb chain', side); return 0; }
    const Hw = sk.boneInverses[ih].clone().invert();            // the hand's bind-time world matrix (same space the inverses use)
    const L1 = new T.Matrix4().compose(new T.Vector3().fromArray(D.a.p), new T.Quaternion().fromArray(D.a.q), b1.scale);
    const L2 = new T.Matrix4().compose(new T.Vector3().fromArray(D.b.p), new T.Quaternion().fromArray(D.b.q), b2.scale);
    const W1 = new T.Matrix4().multiplyMatrices(Hw, L1), W2 = new T.Matrix4().multiplyMatrices(W1, L2);
    sk.boneInverses[i1].copy(W1).invert(); sk.boneInverses[i2].copy(W2).invert();
    b1.position.fromArray(D.a.p); b1.quaternion.fromArray(D.a.q); b2.position.fromArray(D.b.p); b2.quaternion.fromArray(D.b.q);
    for (const b of [b1, b2]) { const u = b.userData; u.bindQ = b.quaternion.clone();
      u.along = new T.Vector3(0, 1, 0); u.dorsal = new T.Vector3(0, 0, -1); u.flex = new T.Vector3(1, 0, 0); // local +X: positive angle curls toward the palm
      u.len = b === b1 ? b2.position.length() : 0.0236; b.updateMatrix(); }
    rebound.add(sk); U.thumb = (U.thumb || 0) + 1; return 1;
  }
  function write(g, side, o) {
    if (done.has(g)) return 1; const D = data[side]; if (!D) return 0;
    const map = boneMap(o, side); if (!map) { ERR('bones', side); return 0; }
    if (!rebindThumb(o, side)) return 0;
    const A = g.attributes, P = A.position, Nn = A.normal, SI = A.skinIndex, SW = A.skinWeight;
    if (P.isInterleavedBufferAttribute || SI.isInterleavedBufferAttribute || SW.isInterleavedBufferAttribute || (Nn && Nn.isInterleavedBufferAttribute)) { ERR('interleaved', side); return 0; }
    if (SI.itemSize !== 4 || SW.itemSize !== 4) { ERR('itemSize', side); return 0; }
    g.userData = g.userData || {};
    if (!g.userData._skOrig) g.userData._skOrig = {pos: P.array.slice(), nrm: Nn ? Nn.array.slice() : null, si: SI.array.slice(), sw: SW.array.slice()};
    P.array.set(D.pos); P.needsUpdate = true;
    if (Nn) { Nn.array.set(D.nrm); Nn.needsUpdate = true; }
    for (let i = 0; i < N * 4; i++) { SI.array[i] = map[D.ji[i]]; SW.array[i] = D.wt[i]; }
    SI.needsUpdate = true; SW.needsUpdate = true;
    g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.skHands = 1; done.add(g); U.applied++; U.sides[side] = (U.sides[side] || 0) + 1;
    return 1;
  }
  function tick() {
    try {
      const R = W.__fpa && typeof W.__fpa.rig === 'function' ? W.__fpa.rig() : null; if (!R) return;
      let pending = 0;
      R.traverse(o => { if (!isGlove(o)) return; const side = sideOf(o); if (!side) return;
        const g = o.geometry, m = o.userData.mdlHandMesh;
        if (failed) { if (m === HOLD) delete o.userData.mdlHandMesh; return; }
        if (m && m !== HOLD) { // GLX-MDLHANDMESH got here first (should not happen): fix its source geometry (used when __noMdlHandMesh), count it
          if (m.orig && !done.has(m.orig) && U.loaded && ready1390()) { if (write(m.orig, side, o)) U.late++; } return; }
        if (done.has(g)) { if (m === HOLD) delete o.userData.mdlHandMesh; return; }
        if (!m) { o.userData.mdlHandMesh = HOLD; U.held++; }
        if (U.loaded && ready1390() && write(g, side, o)) delete o.userData.mdlHandMesh; else pending++;
      });
      U.on = U.applied > 0 ? 1 : 0; U.ticks = (U.ticks || 0) + 1; need = failed ? 0 : ((pending || !(U.sides.R && U.sides.L)) ? 1 : 0); // keep watching every frame until both FP gloves carry the new data
    } catch (e) { ERR('tick', e); }
  }
  function hook() {
    try { const H = W.__handsFp1285; if (!H || typeof H.updateHand !== 'function' || H.updateHand.__skHands) return;
      const prev = H.updateHand; const f = function () { const r = prev.apply(this, arguments); if (need) tick(); return r; };
      f.__skHands = 1; if (prev.__arm1390) f.__arm1390 = prev.__arm1390; H.updateHand = f; } catch (e) { ERR('hook', e); }
  }
  // 100 ms while something is pending, then a cheap 1 s rescan for re-built gloves (FP rig only, no scene traverse)
  let iv = 0; try { iv = setInterval(() => { hook(); if (need || (iv++ % 10) === 0) tick(); }, 100); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);

/* GLX-ANISKHANDSPOSE (Animations, on top of GLX-SKHANDS, draft; no version bump): retunes the first-person hand poses and seats for the new hands mesh.
   Why: GLX-SKHANDS put the finger and thumb pivots on the real mesh, so the old tables (tuned on the offset mesh) now close too far, the thumb
   twist/swing (tY about +Y, tZ about +Z, tuned when the thumb joints sat 2-6 cm off the mesh) folds the web of the hand, and the seats are a little off.
   Several layers rewrite these tables while you play (GLX-PMAG1359, GLX-PHAND1360 (pose and seat.pistol.y), GLX-ARM1373 (replaces H.seat[k] objects
   and POSES), GLX-ARM1380 (support pose)), so everything here is re-applied once per frame from a wrapper of the game's updateHand(), i.e. after
   those layers and before the frame draws, plus a 100 ms safety tick. Nothing is allocated per frame.
   Pose (only lowers numbers: caps, so it is safe on copies of an already capped table):
     - thumb twist/swing tY/tZ capped: tools, fists, swords 0.32 / 0.21; pistol 0.22 / 0.13; musket 0.27 / 0.16; musket support hand 0.07 / 0.04;
     - finger curls capped at 1.40 rad (knuckle, middle/end), thumb base 1.10, thumb tip 1.00;
     - tables: __handsFp1285.POSES and __fp1347.mh.rPose / lPose; GLX-ANIHAND's empty hand thumb twist thY 0.20 -> 0.08.
   Seat: the right glove (state.wrap, in the hand mount's space) gets an extra offset on top of whatever the other layers set (tune + seat[kind]):
     window.__aniSkHandsPose.off.pick / .pistol = {x, y, z, rx, ry, rz} (pick -4.5 cm x, -3 cm y puts the shaft through the fist; pistol -8 cm x, +2 cm y puts the grip in the hand); zero = unchanged.
   Off: ?noSkHandsPose=1 or window.__noSkHandsPose = true; also off whenever GLX-SKHANDS is off (?noSkHands=1 / window.__noSkHands) or has not applied.
   Turning it off at run time stops new writes (a reload restores the old tables). Stats: window.__aniSkHandsPose. */
(function aniSkHandsPose(W) {
  'use strict';
  const U = W.__aniSkHandsPose = {err: null, ver: 'aniskhandspose-3', on: 0, writes: 0, ticks: 0, frames: 0, hooked: 0,
    off: {pick: {x: -0.045, y: -0.03, z: 0, rx: 0, ry: 0, rz: 0}, pistol: {x: -0.08, y: 0.02, z: 0, rx: 0, ry: 0, rz: 0}}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 200); };
  let qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  const disabled = () => !!(W.__noSkHandsPose || W.__noSkHands || /[?&]noSkHandsPose=1/.test(qs) || /[?&]noSkHands=1/.test(qs));
  const CAP = {pick: [0.32, 0.21], p761: [0.32, 0.21], p760: [0.32, 0.21], sword: [0.32, 0.21], bucket: [0.32, 0.21], torch: [0.32, 0.21],
    axe: [0.32, 0.21], shovel: [0.32, 0.21], hoe: [0.32, 0.21], pistol: [0.22, 0.13], musket: [0.27, 0.16], support: [0.07, 0.04]};
  const KEYS = Object.keys(CAP);
  const SEATK = {pick: 'pick', p761: 'pick', p760: 'pick', pistol: 'pistol'};
  const CAP_P = 1.40, CAP_D = 1.40, CAP_T0 = 1.10, CAP_T1 = 1.00;
  function tune(P, c) {
    if (!P || !P.p || !P.d || !P.t) return 0;
    let ch = 0;
    if (P.tY > c[0]) { P.tY = c[0]; ch = 1; }
    if (P.tZ > c[1]) { P.tZ = c[1]; ch = 1; }
    for (let i = 0; i < 4; i++) { if (P.p[i] > CAP_P) { P.p[i] = CAP_P; ch = 1; } if (P.d[i] > CAP_D) { P.d[i] = CAP_D; ch = 1; } }
    if (P.t[0] > CAP_T0) { P.t[0] = CAP_T0; ch = 1; }
    if (P.t[1] > CAP_T1) { P.t[1] = CAP_T1; ch = 1; }
    if (ch) U.writes++;
    return ch;
  }
  function seatR(H) {
    const st = H.sides && H.sides.R, k = SEATK[H.kind]; if (!st || !st.wrap || !k || !st.wrap.visible) return;
    const o = U.off[k]; if (!o || !(o.x || o.y || o.z || o.rx || o.ry || o.rz)) return;
    const t = H.tune || {}, s = (H.seat && H.seat[H.kind]) || {};
    st.wrap.position.set((t.x || 0) + (s.x || 0) + o.x, (t.y || 0) + (s.y || 0) + o.y, (t.z || 0) + (s.z || 0) + o.z);
    st.wrap.rotation.set((t.rx || 0) + (s.rx || 0) + o.rx, (t.ry || 0) + (s.ry || 0) + o.ry, (t.rz || 0) + (s.rz || 0) + o.rz);
  }
  function apply() {
    const H = W.__handsFp1285, SK = W.__skHands;
    if (disabled() || !H || !H.POSES || !H.attached || !SK || !(SK.applied >= 1)) { U.on = 0; return; }
    U.on = 1; let dirty = 0;
    for (let i = 0; i < KEYS.length; i++) if (tune(H.POSES[KEYS[i]], CAP[KEYS[i]])) dirty = 1;
    const MH = W.__fp1347 && W.__fp1347.mh;
    if (MH) { if (tune(MH.rPose, CAP.musket)) dirty = 1; if (tune(MH.lPose, CAP.support)) dirty = 1; }
    const A = W.__aniHand; if (A && A.cfg && A.cfg.thY > 0.08) A.cfg.thY = 0.08;
    if (dirty && H.poseKind && H.kind) H.poseKind(H.kind);
    seatR(H);
  }
  function tick() { try { U.ticks++; apply(); } catch (e) { ERR('tick', e); } }
  function hook() {
    if (U.hooked) return;
    try {
      if (typeof W.updateHand !== 'function' || W.updateHand.__aniSkp) return;
      const uh = W.updateHand;
      const w = function () { U.frames++; try { apply(); } catch (e) { ERR('frame', e); } return uh.apply(this, arguments); };
      w.__aniSkp = 1; W.updateHand = w; U.hooked = 1;
    } catch (e) { ERR('hook', e); }
  }
  hook(); [500, 2000, 6000, 15000].forEach(function (t) { setTimeout(hook, t); });
  setInterval(tick, 100);
  U.tick = tick;
})(typeof window !== 'undefined' ? window : this);
