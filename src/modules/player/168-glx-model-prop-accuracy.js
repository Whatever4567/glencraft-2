
/* GLX-MODEL-PROP-ACCURACY (v1.2.326, Modelz): additive 1P + 3P hand, grip, held-item seating, and weapon-switch accuracy pass.
   Fixes on main (b92460f):
   1) 1P Axe misclassification & detached float: axes (44,45,93,97,125) were missing from handsFp1285 KIND_BY_ID/seat,
      falling back to 'block' pose. Enforces proper closed-fist 'axe' kind, aligned seat, and forward blade orientation.
   2) 1P Pickaxe held by iron head: rotates x100Model pickaxe into forward striking plane and shifts leather grip into fist.
   3) 1P Torch floating flame / hidden shaft: seats x100Model torch shaft & sconce cleanly in fist and hides orphan detached flame sprites.
   4) 1P Pistol invisible / ghost left hand: restores pistol visibility when hidden by voxelizer/layer mask, seats grip in trigger hand,
      and suppresses ghost left hand outside reload.
   5) 1P Sword & Bucket seating: shifts sword hilt down into palm below crossguard; aligns bucket bail cleanly inside fist.
   6) 3P Palm-side clearance & forward tool orientation: pushes pick/axe/bucket/pistol/block/sword/torch cleanly onto the palm side
      (eliminating -6.8cm to -11.5cm back-of-hand clipping) and points pick/axe heads forward.
   7) 3P Musket 45m outlier / black spike guard: detects and hides any unbounded (>3m) or non-finite child mesh and seats musket safely on hand.R.
   8) Weapon switch cleanliness: immediate kind/seat sync on slot switch with near-plane clearance guard.
   Purely additive, zero old code deleted, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noModelPropAcc=1 or window.__noModelPropAcc = true. Stats: window.__modelPropAcc. */
(function modelPropAccuracy(W) {
  'use strict';
  const T = W.THREE;
  if (!T) return;

  let qs = '';
  try { qs = String(location.search || ''); } catch (_) {}
  try { if (/[?&]noModelPropAcc=(1|true|yes)?(&|#|$)/i.test(qs)) W.__noModelPropAcc = true; } catch (_) {}

  const U = W.__modelPropAcc = {
    ver: 'propacc-1',
    on: 0,
    off: 0,
    err: null,
    frames1p: 0,
    frames3p: 0,
    heldFixed: 0,
    axeKindFixed: 0,
    pistolRestored: 0,
    torchOrphansHidden: 0,
    musketSpikesFixed: 0,
    swapsSynced: 0,
    palmPushCount: 0,
    avgPalmPushCm: 0,
    hooked: { uh: 0, sync: 0, sent: 0, setHeld: 0, handMesh: 0 }
  };

  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String((e && e.stack) || e).slice(0, 240); };
  const isOff = () => {
    const o = !!W.__noModelPropAcc;
    U.off = o ? 1 : 0;
    if (o) U.on = 0;
    return o;
  };

  const PI = Math.PI;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  function getSelId() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }
  function getHeldId() { try { return typeof heldId !== 'undefined' ? (parseInt(heldId) || 0) : 0; } catch (_) { return 0; } }
  function getCamMode() { try { return typeof camMode !== 'undefined' ? camMode : (W.camMode || 0); } catch (_) { return 0; } }
  function getIT() { try { return (typeof IT !== 'undefined' && IT) || W.IT || {}; } catch (_) { return {}; } }
  function getTOOL() { try { return (typeof TOOL !== 'undefined' && TOOL) || W.TOOL || {}; } catch (_) { return {}; } }
  function getGUN() { try { return (typeof GUN !== 'undefined' && GUN) || W.GUN || {}; } catch (_) { return {}; } }
  function getHeld1p() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }
  function getHand1p() { try { return typeof hand !== 'undefined' ? hand : (W.hand || null); } catch (_) { return null; } }
  function getHeld3p() { try { return typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; } catch (_) { return null; } }
  function getWM() { try { return typeof worldModel !== 'undefined' ? worldModel : (W.worldModel || null); } catch (_) { return null; } }

  function isReloading() {
    try { if (typeof gunReloadT !== 'undefined' && gunReloadT > 0) return true; } catch (_) {}
    try { if (typeof gunReload !== 'undefined' && gunReload > 0) return true; } catch (_) {}
    try { if (typeof rlT !== 'undefined' && rlT > 0) return true; } catch (_) {}
    try { const PM = W.__pm1359; if (PM && PM.on && PM.p > 0.001) return true; } catch (_) {}
    return false;
  }

  function classifyId(id) {
    id = +id || 0;
    if (!id) return 'empty';
    const it = getIT(), tl = getTOOL(), gun = getGUN();
    if (id === 212 || id === it.PISTOL) return 'pistol';
    if (id === 213 || id === it.MUSKET) return 'musket';
    if (gun && gun[id]) return id === 212 ? 'pistol' : 'musket';
    if (id === 67 || id === 257 || id === it.TORCH) return 'torch';
    if (id === 39 || id === 48 || id === 201 || id === it.BUCKET || id === it.WATERB || id === it.LAVAB) return 'bucket';
    const td = tl && tl[id];
    if (td) {
      if (td[0] === 'axe') return 'axe';
      if (td[0] === 'pick') return 'pick';
      if (td[0] === 'sword') return 'sword';
      if (td[0] === 'shovel') return 'shovel';
      if (td[0] === 'hoe') return 'hoe';
    }
    if (id === 44 || id === 45 || id === 93 || id === 97 || id === 125 || id === it.WAXE || id === it.SAXE || id === it.IAXE || id === it.GAXE || id === it.DAXE) return 'axe';
    if (id === 40 || id === 41 || id === 92 || id === 96 || id === 124 || id === 264 || id === it.WPICK || id === it.SPICK || id === it.IPICK || id === it.GPICK || id === it.DPICK) return 'pick';
    if (id === 42 || id === 43 || id === 94 || id === 98 || id === 126 || id === 217 || id === 266 || id === it.WSWORD || id === it.SSWORD || id === it.ISWORD || id === it.GSWORD || id === it.DSWORD || id === it.SILVERSWORD) return 'sword';
    return 'other';
  }

  // ---- Pre-allocated scratch math (ZERO per-frame allocations) ----
  const vP = new T.Vector3();
  const vA = new T.Vector3();
  const vB = new T.Vector3();
  const vC = new T.Vector3();
  const vF = new T.Vector3();
  const vD = new T.Vector3();
  const vSz = new T.Vector3();
  const UP = new T.Vector3(0, 1, 0);
  const qH = new T.Quaternion();
  const qS = new T.Quaternion();
  const qP = new T.Quaternion();
  const qD = new T.Quaternion();
  const qT = new T.Quaternion();
  const qCur = new T.Quaternion();
  const mInv = new T.Matrix4();
  const bTmp = new T.Box3();

  // ---- 1ST-PERSON HAND SEATS & MODEL ALIGNMENT ----
  const FP_SEAT = {
    axe:    { sx: 1, rx: 0.0, ry: 0, rz: 0, x: -0.02, y: 0.01, z: 0.01, scale: 1.52 },
    pick:   { sx: 1, rx: 0.0, ry: 0, rz: 0, x: -0.02, y: 0.01, z: 0.01, scale: 1.52 },
    sword:  { sx: 1, rx: 0.0, ry: 0, rz: 0, x:  0.00, y: 0.01, z: 0.01, scale: 1.56 },
    torch:  { sx: 1, rx: 0.0, ry: 0, rz: 0, x:  0.00, y: 0.01, z: 0.01, scale: 1.46 },
    bucket: { sx: 1, rx: 0.08, ry: 0, rz: 0, x: 0.00, y: 0.03, z: -0.02, scale: 1.28 },
    pistol: { sx: 1, rx: 0.0, ry: 0, rz: 0, x:  0.00, y: 0.02, z: 0.00, scale: 1.18 }
  };

  const FP_X100_ALIGN = {
    pick:   { px: 0.00, py:  0.30, pz:  0.00, rx: 0.00, ry:  PI / 2, rz: -0.42, s: 1.04 },
    axe:    { px: 0.00, py:  0.13, pz:  0.00, rx: 0.00, ry:  PI / 2, rz: 0.00, s: 1.00 },
    sword:  { px: 0.00, py:  0.055, pz: 0.00, rx: 0.00, ry:  0.00,   rz: 0.00, s: 0.96 },
    torch:  { px: 0.00, py:  0.18, pz:  0.00, rx: 0.00, ry:  0.00,   rz: 0.00, s: 1.32 }
  };

  const ONE_HAND_FP = { axe: 1, pick: 1, sword: 1, torch: 1, bucket: 1, shovel: 1, hoe: 1 };
  const AXE_FIST_P = [1.32, 1.38, 1.38, 1.28];
  const AXE_FIST_D = [1.36, 1.40, 1.40, 1.32];

  let lastSel1p = -1;
  let lastHeldChild = null;
  let sent1p = null;
  const alignedSet = new WeakSet();

  function flexBone(bn, ang) {
    if (!bn || !bn.userData || !bn.userData.bindQ) return;
    const ax = bn.userData.flexAxis;
    if (ax) {
      qT.setFromAxisAngle(ax, ang);
      bn.quaternion.copy(bn.userData.bindQ).multiply(qT);
    }
  }

  function applyAxeFistCurl(sR) {
    if (!sR || !sR.prox || !sR.dist) return;
    for (let i = 0; i < 4; i++) {
      flexBone(sR.prox[i], AXE_FIST_P[i]);
      flexBone(sR.dist[i], AXE_FIST_D[i]);
    }
    if (sR.thumb) {
      flexBone(sR.thumb[0], 1.04);
      flexBone(sR.thumb[1], 0.92);
    }
  }

  function sync1pHeldItem(id, kind) {
    const h = getHeld1p();
    if (!h) return;
    const firstChild = h.children[0] || null;
    const changed = (id !== lastSel1p) || (firstChild !== lastHeldChild);
    if (changed) {
      lastSel1p = id;
      lastHeldChild = firstChild;
      U.swapsSynced++;
    }

    // 1) Pistol visibility guard: restore real pistol meshes if glx-cube-items zeroed their layers.mask
    if (kind === 'pistol') {
      let visReal = 0, hiddenReal = 0, cubeCnt = 0;
      h.traverse((o) => {
        if (!o.isMesh) return;
        if (o.name === 'cubeItem' || (o.userData && o.userData.cubeItem)) {
          cubeCnt++;
          return;
        }
        if (o.userData && o.userData.__ciMask) hiddenReal++;
        else if (o.visible && o.layers.mask !== 0) visReal++;
      });
      if (hiddenReal > 0 || (cubeCnt > 0 && visReal === 0)) {
        h.traverse((o) => {
          if (!o.isMesh) return;
          if (o.name === 'cubeItem' || (o.userData && o.userData.cubeItem)) {
            o.visible = false;
            return;
          }
          if (o.userData && o.userData.__ciMask) {
            o.layers.mask = o.userData.__ciMask;
            o.visible = true;
          }
        });
        try {
          if (W.__cubeItems && W.__cubeItems.cur && W.__cubeItems.cur.id === id) {
            W.__cubeItems.cur.frames = -1;
          }
        } catch (_) {}
        U.pistolRestored++;
        U.heldFixed++;
      }
      return;
    }

    // 2) For x100Model tools/swords/torch in 1P: ensure crisp x100Model is visible & aligned to fist
    const al = FP_X100_ALIGN[kind];
    if (al) {
      let needsCheck = changed || !firstChild || !alignedSet.has(firstChild) || (firstChild.userData && firstChild.userData.__propAccId !== id);
      // Also re-check if cubeItems ran after us and hid x100Model
      if (!needsCheck && kind === 'torch' && firstChild && firstChild.userData.__propAccKids !== firstChild.children.length) { needsCheck = true; }
      if (!needsCheck && W.__cubeItems && W.__cubeItems.cur && W.__cubeItems.cur.id === id && W.__cubeItems.cur.voxels) {
        if (W.__noLoadFix330 || (firstChild && firstChild.userData && firstChild.userData.__propAccX100 && !firstChild.userData.__propAccX100.visible)) needsCheck = true;
      }
      if (!needsCheck) return;

      let x100Node = null;
      let hasCube = false;
      h.traverse((o) => {
        if (o.name === 'x100Model') x100Node = o;
        if (o.name === 'cubeItem' || (o.userData && o.userData.cubeItem)) hasCube = true;
      });
      if (x100Node) {
        if (hasCube) {
          h.traverse((o) => {
            if (!o.isMesh) return;
            if (o.name === 'cubeItem' || (o.userData && o.userData.cubeItem)) o.visible = false;
          });
          x100Node.traverse((o) => {
            if (o.isMesh) {
              if (o.userData && o.userData.__ciMask) o.layers.mask = o.userData.__ciMask;
              else if (o.layers.mask === 0) o.layers.mask = 1;
              o.visible = true;
            }
          });
          try {
            if (W.__cubeItems && W.__cubeItems.cur && W.__cubeItems.cur.id === id) {
              W.__cubeItems.cur.frames = -1;
            }
          } catch (_) {}
        }
        x100Node.visible = true;
        x100Node.position.set(al.px, al.py, al.pz);
        x100Node.rotation.set(al.rx, al.ry, al.rz);
        x100Node.scale.setScalar(al.s);
        x100Node.updateMatrixWorld(true);

        if (kind === 'torch') {
          h.traverse((o) => {
            if (o === h || o === x100Node) return;
            let p = o;
            while (p) { if (p === x100Node) return; p = p.parent; }
            if (o.isSprite || (o.userData && (o.userData.fp1347Flame || o.userData.fpSpark || o.userData.flame || o.userData.glow1249 || o.userData.spark1249))) {
              if (o.visible) {
                o.visible = false;
                U.torchOrphansHidden++;
              }
            }
          });
        }

        if (firstChild) {
          if (firstChild.userData) firstChild.userData.__propAccX100 = x100Node;
          alignedSet.add(firstChild);
          firstChild.userData.__propAccId = id;
          firstChild.userData.__propAccKids = firstChild.children.length;
        }
        U.heldFixed++;
      }
    }
  }

  function apply1pHandSeat() {
    if (isOff()) return;
    if (!W.__noLoadFix330 && (typeof started === 'undefined' || !started)) return;
    if (getCamMode() !== 0) return;
    const id = getSelId();
    const kind = classifyId(id);
    U.on = 1;
    U.frames1p++;

    const H = W.__handsFp1285;
    if (H && H.seat) {
      if (!H.seat.axe) H.seat.axe = Object.assign({}, FP_SEAT.axe);
      const seatCfg = FP_SEAT[kind];
      if (seatCfg) {
        if (!H.seat[kind]) H.seat[kind] = Object.assign({}, seatCfg);
        else {
          const s = H.seat[kind];
          s.sx = seatCfg.sx; s.rx = seatCfg.rx; s.ry = seatCfg.ry; s.rz = seatCfg.rz;
          s.x = seatCfg.x; s.y = seatCfg.y; s.z = seatCfg.z; s.scale = seatCfg.scale;
        }
      }

      if (kind === 'axe' && H.kind !== 'axe') {
        H.kind = 'axe';
        U.axeKindFixed++;
      }

      if (H.sides) {
        const sR = H.sides.R;
        const sL = H.sides.L;
        if (sR && sR.wrap && seatCfg) {
          const t = H.tune || {};
          sR.wrap.position.set((t.x || 0) + seatCfg.x, (t.y || 0) + seatCfg.y, (t.z || 0) + seatCfg.z);
          sR.wrap.rotation.set((t.rx || 0) + seatCfg.rx, (t.ry || 0) + seatCfg.ry, (t.rz || 0) + seatCfg.rz);
          const sc = seatCfg.scale != null ? seatCfg.scale : (t.scale == null ? 1 : t.scale);
          const sx = seatCfg.sx != null ? seatCfg.sx : (t.sx == null ? 1 : t.sx);
          sR.wrap.scale.set(sc * sx, sc, sc);
          if (kind === 'axe') applyAxeFistCurl(sR);
          sR.wrap.updateMatrixWorld(true);
        }
        if (sL && sL.wrap) {
          if (ONE_HAND_FP[kind] || (kind === 'pistol' && !isReloading())) {
            sL.wrap.visible = false;
          }
        }
      }
    }

    if (kind === 'pistol' && !isReloading()) {
      try {
        const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig();
        if (rig && rig.userData && rig.userData.L) rig.userData.L.visible = false;
      } catch (_) {}
    }

    const hd = getHand1p();
    if (hd && hd.position && hd.position.z > -0.32) {
      hd.position.z = -0.32;
    }

    sync1pHeldItem(id, kind);
  }

  function wrapHandMeshes() {
    try {
      const H = W.__handsFp1285;
      if (!H || !H.sides) return;
      for (const side of ['R', 'L']) {
        const st = H.sides[side];
        if (!st || !Array.isArray(st.meshes)) continue;
        for (let i = 0; i < st.meshes.length; i++) {
          const m = st.meshes[i];
          if (!m || !m.onBeforeRender || m.onBeforeRender.__modelPropAcc) continue;
          const orig = m.onBeforeRender;
          const wrapped = function () {
            const r = orig.apply(this, arguments);
            try { if (!isOff() && (W.__noLoadFix330 || (typeof started !== 'undefined' && started && W.__propAccLastF !== (W.__frames || 0)))) { W.__propAccLastF = W.__frames || 0; apply1pHandSeat(); } } catch (e) { ERR('handBR', e); }
            return r;
          };
          wrapped.__modelPropAcc = 1;
          m.onBeforeRender = wrapped;
          U.hooked.handMesh = 1;
        }
      }
    } catch (e) { ERR('wrapHand', e); }
  }

  function mkSentinel() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
    g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e-4);
    const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
    const s = new T.Mesh(g, m);
    s.name = 'modelPropAccSentinel';
    s.renderOrder = -999999990;
    s.frustumCulled = false;
    s.castShadow = false;
    s.receiveShadow = false;
    s.userData.armSwitchKeep = 1;
    s.userData.noCull = 1;
    s.onBeforeRender = function () {
      if (!W.__noLoadFix330 && (typeof started === 'undefined' || !started)) return;
      try { apply1pHandSeat(); } catch (e) { ERR('draw1p', e); }
    };
    return s;
  }

  function attachSentinel() {
    try {
      const rig = W.__fpa && W.__fpa.rig && W.__fpa.rig();
      if (!rig) return;
      if (!sent1p) sent1p = mkSentinel();
      if (sent1p.parent !== rig) rig.add(sent1p);
      sent1p.visible = !isOff();
      U.hooked.sent = 1;
    } catch (e) { ERR('sent', e); }
  }

  // ---- 3RD-PERSON PALM-SIDE SEATING & MUSKET SPIKE GUARD ----
  const rigCache = new WeakMap();
  const musketChildCount = new WeakMap();
  let palmPushSumCm = 0;

  function getRigBones(root) {
    let c = rigCache.get(root);
    if (c) return c;
    c = { handR: null, sock: null };
    root.traverse((o) => {
      const n = o.name;
      if (!c.handR && (n === 'hand.R' || n === 'handR')) c.handR = o;
      if (!c.sock && (n === 'weapon_grip_slot0' || n === 'hand_R_grip')) c.sock = o;
    });
    rigCache.set(root, c);
    return c;
  }

  const TP_MIN_PALM = {
    sword:  0.032,
    pick:   0.036,
    axe:    0.038,
    bucket: 0.042,
    torch:  0.034,
    block:  0.052,
    pistol: 0.028,
    musket: 0.020,
    other:  0.032
  };

  function guardMusket3p(hm, handR, forceScan) {
    const prevN = musketChildCount.get(hm);
    if (forceScan || prevN !== hm.children.length) {
      musketChildCount.set(hm, hm.children.length);
      hm.updateMatrixWorld(true);
      hm.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.visible) return;
        const pos = o.geometry.attributes && o.geometry.attributes.position;
        if (!pos) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox;
        if (!bb || !isFinite(bb.min.x) || !isFinite(bb.max.x) || !isFinite(bb.min.y) || !isFinite(bb.max.y)) {
          o.visible = false;
          U.musketSpikesFixed++;
          return;
        }
        bTmp.copy(bb).applyMatrix4(o.matrixWorld);
        bTmp.getSize(vSz);
        if (!isFinite(vSz.x) || !isFinite(vSz.y) || !isFinite(vSz.z) || vSz.x > 3.0 || vSz.y > 3.0 || vSz.z > 3.0) {
          o.visible = false;
          U.musketSpikesFixed++;
        }
      });
    }
    handR.getWorldPosition(vA);
    hm.getWorldPosition(vB);
    const dist = vA.distanceTo(vB);
    if (!isFinite(dist) || dist > 1.2) {
      hm.position.set(0.0, 0.02, 0.04);
      hm.scale.setScalar(clamp(hm.scale.x || 0.85, 0.5, 1.1));
      hm.updateMatrixWorld(true);
      U.musketSpikesFixed++;
    }
  }

  function apply3pAccuracy(modelArg) {
    if (isOff()) return;
    if (!getCamMode()) return;
    const wm = getWM();
    if (!wm || (modelArg && modelArg !== wm)) return;
    const near = wm.userData && wm.userData.pilot && wm.userData.pilot.near;
    if (!near || !near.root) return;
    const hm = getHeld3p();
    if (!hm || !hm.parent || !hm.visible) return;

    const R = getRigBones(near.root);
    if (!R.handR || !R.sock) return;

    const id = getHeldId() || getSelId();
    const kind = classifyId(id);
    U.on = 1;
    U.frames3p++;

    wm.updateWorldMatrix(true, false);
    R.handR.updateWorldMatrix(true, false);

    if (kind === 'musket') {
      guardMusket3p(hm, R.handR, false);
    }

    if (kind === 'pick' || kind === 'axe') {
      hm.updateWorldMatrix(true, false);
      hm.getWorldQuaternion(qCur);
      vC.set(0, 1, 0).applyQuaternion(qCur).normalize();
      wm.getWorldQuaternion(qP);
      vF.set(0, 0, -1).applyQuaternion(qP); vF.y = 0; vF.normalize();
      vD.copy(vF).multiplyScalar(0.42).addScaledVector(UP, 0.91).normalize();
      qT.setFromUnitVectors(vC, vD);
      qD.copy(qT).multiply(qCur);
      hm.parent.getWorldQuaternion(qS);
      qD.premultiply(qS.invert());
      hm.quaternion.copy(qD);
      hm.updateMatrixWorld(true);
    }

    const minPalm = TP_MIN_PALM[kind] != null ? TP_MIN_PALM[kind] : TP_MIN_PALM.other;
    R.handR.getWorldPosition(vA);
    R.handR.getWorldQuaternion(qH);
    vB.set(0, 0, 1).applyQuaternion(qH).normalize();

    const _tpCache = hm.userData || (hm.userData = {});
    if (!W.__noLoadFix330 && _tpCache.__prop3pId === id && _tpCache.__prop3pPush) {
      hm.position.x += _tpCache.__prop3pPush[0];
      hm.position.y += _tpCache.__prop3pPush[1];
      hm.position.z += _tpCache.__prop3pPush[2];
      return;
    }
    bTmp.setFromObject(hm);
    if (!bTmp.isEmpty()) {
      bTmp.getCenter(vC);
      bTmp.getSize(vSz);
      if (kind === 'musket' && (!isFinite(vSz.x) || vSz.length() > 3.5)) {
        guardMusket3p(hm, R.handR, true);
        bTmp.setFromObject(hm);
        if (!bTmp.isEmpty()) { bTmp.getCenter(vC); bTmp.getSize(vSz); }
      }
      if (isFinite(vC.x) && vSz.length() < 3.5) {
        const signed = vD.copy(vC).sub(vA).dot(vB);
        if (signed < minPalm) {
          const push = Math.min(0.18, minPalm - signed);
          hm.parent.updateWorldMatrix(true, false);
          mInv.copy(hm.parent.matrixWorld).invert();
          vP.copy(vA).addScaledVector(vB, push).applyMatrix4(mInv);
          vF.copy(vA).applyMatrix4(mInv);
          vP.sub(vF);
          hm.position.add(vP);
          hm.updateMatrixWorld(true);
          _tpCache.__prop3pId = id; _tpCache.__prop3pPush = [vP.x, vP.y, vP.z];
          U.palmPushCount++;
          palmPushSumCm += push * 100;
          U.avgPalmPushCm = +(palmPushSumCm / U.palmPushCount).toFixed(1);
        } else { _tpCache.__prop3pId = id; _tpCache.__prop3pPush = [0, 0, 0]; }
      }
    }
  }

  function installHooks() {
    if (isOff()) {
      if (sent1p) sent1p.visible = false;
      return;
    }

    try {
      const fn = typeof updateHand === 'function' ? updateHand : W.updateHand;
      if (typeof fn === 'function' && !fn.__modelPropAcc) {
        const w = function () {
          const r = fn.apply(this, arguments);
          try { if (!isOff()) apply1pHandSeat(); } catch (e) { ERR('uh', e); }
          return r;
        };
        for (const k in fn) if (!(k in w)) try { w[k] = fn[k]; } catch (_) {}
        w.__modelPropAcc = 1;
        W.updateHand = w;
        try { updateHand = w; } catch (_) {}
        U.hooked.uh = 1;
      }
    } catch (e) { ERR('hookUh', e); }

    try {
      const fn = typeof setHeld === 'function' ? setHeld : W.setHeld;
      if (typeof fn === 'function' && !fn.__modelPropAcc) {
        const w = function (id) {
          const r = fn.apply(this, arguments);
          try {
            if (!isOff()) {
              const cid = +id || getSelId();
              sync1pHeldItem(cid, classifyId(cid));
            }
          } catch (e) { ERR('setHeld', e); }
          return r;
        };
        for (const k in fn) if (!(k in w)) try { w[k] = fn[k]; } catch (_) {}
        w.__modelPropAcc = 1;
        W.setHeld = w;
        try { setHeld = w; } catch (_) {}
        U.hooked.setHeld = 1;
      }
    } catch (e) { ERR('hookSetHeld', e); }

    try {
      const P1 = W.__pilot1235;
      if (P1 && typeof P1.sync === 'function' && P1.sync.__aniX100 && !P1.sync.__modelPropAcc) {
        const orig = P1.sync;
        const w = function (model) {
          const r = orig.apply(this, arguments);
          try { if (!isOff()) apply3pAccuracy(model); } catch (e) { ERR('sync3p', e); }
          return r;
        };
        for (const k in orig) if (!(k in w)) try { w[k] = orig[k]; } catch (_) {}
        w.__modelPropAcc = 1;
        P1.sync = w;
        U.hooked.sync = 1;
      }
    } catch (e) { ERR('hookSync', e); }

    attachSentinel();
    wrapHandMeshes();
  }

  installHooks();
  let pollN = 0;
  const iv = setInterval(() => {
    installHooks();
    if (++pollN > 100000) clearInterval(iv);
  }, 400);
  U.tick = installHooks;
})(typeof window !== 'undefined' ? window : this);
