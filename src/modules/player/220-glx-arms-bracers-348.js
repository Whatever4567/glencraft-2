
/* Glencraft v1.2.348 — Sculpted 1P Highland Arms, Stitched Leather Bracers & TARDIS Cockpit Pilot Arms
   Strictly additive, zero deletions, zero requestAnimationFrame loops, zero per-frame allocations.
   Off-switch: ?noArmsBracers348=1 or window.__noArmsBracers348 = true.
   Preserves 100% of vm333_armR/L, vm333_handR/L, vm333_gripR/L positions, rotations, scales & finger pivots. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  var W = window;
  if (W.__glxArmsBracers348Loaded) return;
  W.__glxArmsBracers348Loaded = true;
  W.__modelzTardisArms347 = true;

  function isOff() {
    try {
      if (W.__noArmsBracers348) return true;
      var q = W.location && W.location.search;
      if (q && /[?&]noArmsBracers348=1(?:&|$)/.test(q)) return true;
    } catch (_) {}
    return false;
  }
  if (isOff()) return;

  var U = W.__armsBracers348 = {
    v: 348,
    on: true,
    fpUpgraded: false,
    cockpitUpgraded: false,
    glbBracerSynced: false,
    fpMeshesUpgraded: 0,
    fpNailsFixed: 0,
    cockpitArmsBuilt: 0,
    errors: []
  };
  function ERR(tag, e) {
    if (U.errors.length < 12) U.errors.push(tag + ':' + (e && e.message ? e.message : String(e)));
  }
  function T3() { return W.THREE || null; }

  // Deterministic PRNG for consistent crisp procedural fallback textures
  function mulberry32(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clampByte(v) { return v < 0 ? 0 : (v > 255 ? 255 : (v | 0)); }

  function makeCanvas(size) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  function makeTex(T, canvas, repeatX, repeatY, isColor) {
    if (!canvas) return null;
    var tex = new T.CanvasTexture(canvas);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    if (isColor && T.sRGBEncoding !== undefined) tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function skipMat(m) {
    if (!m) return m;
    if (!m.userData) m.userData = {};
    m.userData.__hdArmSkip = 1;
    m.userData.__arms348 = 1;
    return m;
  }

  function prepMesh(m, order) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    if (order) m.renderOrder = order;
    if (!m.userData) m.userData = {};
    m.userData.__arms348 = 1;
    return m;
  }

  // Build 512x512 Highland Linen (Scottish_Linen_v4), Tanned Skin (FP_ArmSkin_v4) & Stitched Leather (FP_BracerLeather)
  function buildProceduralTextures(T) {
    var sz = 512;
    var out = { textures: [] };

    // 1) Weathered Highland Linen (warm #c4b596 mottled slub weave + cloth fold shading)
    var lCol = makeCanvas(sz), lBmp = makeCanvas(sz);
    var cCol = makeCanvas(sz);
    if (lCol && lBmp && cCol) {
      var lc = lCol.getContext('2d'), lb = lBmp.getContext('2d'), cc = cCol.getContext('2d');
      var lImg = lc.createImageData(sz, sz), lbImg = lb.createImageData(sz, sz), cImg = cc.createImageData(sz, sz);
      var ld = lImg.data, lbd = lbImg.data, cd = cImg.data;
      var rng = mulberry32(34801);
      var rowWarp = new Float32Array(sz);
      var colWeft = new Float32Array(sz);
      for (var i = 0; i < sz; i++) {
        rowWarp[i] = (rng() - 0.5) * 14;
        colWeft[i] = (rng() - 0.5) * 14;
      }
      for (var y = 0; y < sz; y++) {
        var wy = Math.sin(y * 0.0613) * 7 + Math.cos(y * 0.147) * 4;
        for (var x = 0; x < sz; x++) {
          var idx = (y * sz + x) * 4;
          var wx = Math.sin(x * 0.049) * 6 + Math.cos((x + y * 0.6) * 0.0368) * 9;
          var slub = ((x & 3) < 2 ? 4 : -3) + ((y & 3) < 2 ? 3 : -4);
          var grain = (rng() - 0.5) * 9 + rowWarp[y] * 0.35 + colWeft[x] * 0.35;
          var shade = wx + wy + slub + grain;
          // Base #c4b596 (196, 181, 150) matching Scottish_Linen_v4
          ld[idx]     = clampByte(196 + shade);
          ld[idx + 1] = clampByte(181 + shade * 0.94);
          ld[idx + 2] = clampByte(150 + shade * 0.84);
          ld[idx + 3] = 255;

          // Cuff slightly deeper weathered linen #b2a07e
          var cShade = shade * 0.92 - 14;
          cd[idx]     = clampByte(182 + cShade);
          cd[idx + 1] = clampByte(166 + cShade * 0.93);
          cd[idx + 2] = clampByte(134 + cShade * 0.82);
          cd[idx + 3] = 255;

          var bv = clampByte(128 + slub * 7 + (rowWarp[y] + colWeft[x]) * 1.4 + (wx + wy) * 1.8);
          lbd[idx] = lbd[idx + 1] = lbd[idx + 2] = bv;
          lbd[idx + 3] = 255;
        }
      }
      lc.putImageData(lImg, 0, 0);
      cc.putImageData(cImg, 0, 0);
      lb.putImageData(lbImg, 0, 0);
      out.linenMap = makeTex(T, lCol, 2, 2, true);
      out.cuffMap  = makeTex(T, cCol, 2, 1, true);
      out.linenBump = makeTex(T, lBmp, 2, 2, false);
      out.textures.push(out.linenMap, out.cuffMap, out.linenBump);
    }

    // 2) Warm Tanned Scottish Skin (FP_ArmSkin_v4 #ab7656 with fine pores & natural warmth)
    var sCol = makeCanvas(sz), sBmp = makeCanvas(sz);
    if (sCol && sBmp) {
      var sc = sCol.getContext('2d'), sb = sBmp.getContext('2d');
      var sImg = sc.createImageData(sz, sz), sbImg = sb.createImageData(sz, sz);
      var sd = sImg.data, sbd = sbImg.data;
      var rng2 = mulberry32(34802);
      for (var y2 = 0; y2 < sz; y2++) {
        var vWave = Math.sin(y2 * 0.049) * 5;
        for (var x2 = 0; x2 < sz; x2++) {
          var idx2 = (y2 * sz + x2) * 4;
          var mottle = Math.sin(x2 * 0.0368 + y2 * 0.0245) * 6 + Math.cos(x2 * 0.085 - y2 * 0.061) * 4 + vWave;
          var pore = (rng2() - 0.5) * 10;
          var freckle = rng2() > 0.996 ? -18 : 0;
          var d = mottle + pore + freckle;
          // Base #ab7656 (171, 118, 86) matching FP_ArmSkin_v4
          sd[idx2]     = clampByte(173 + d);
          sd[idx2 + 1] = clampByte(120 + d * 0.84);
          sd[idx2 + 2] = clampByte(88  + d * 0.72);
          sd[idx2 + 3] = 255;

          var sbv = clampByte(128 + pore * 4.5 + mottle * 1.4 + freckle * 2);
          sbd[idx2] = sbd[idx2 + 1] = sbd[idx2 + 2] = sbv;
          sbd[idx2 + 3] = 255;
        }
      }
      sc.putImageData(sImg, 0, 0);
      sb.putImageData(sbImg, 0, 0);
      out.skinMap  = makeTex(T, sCol, 1, 1, true);
      out.skinBump = makeTex(T, sBmp, 1, 1, false);
      out.textures.push(out.skinMap, out.skinBump);
    }

    // 3) Stitched Dark Highland Leather Bracer fallback (exact match to FP_BracerLeather_base.jpg)
    var bCol = makeCanvas(sz), bBmp = makeCanvas(sz);
    if (bCol && bBmp) {
      var bc = bCol.getContext('2d'), bb = bBmp.getContext('2d');
      var bImg = bc.createImageData(sz, sz), bbImg = bb.createImageData(sz, sz);
      var bd = bImg.data, bbd = bbImg.data;
      var rng3 = mulberry32(34803);
      var bandYs = [84, 256, 428];
      for (var y3 = 0; y3 < sz; y3++) {
        var inBand = false, onStitch = false;
        for (var bi = 0; bi < bandYs.length; bi++) {
          var dy = Math.abs(y3 - bandYs[bi]);
          if (dy < 16) inBand = true;
          if (dy === 17 || dy === 18) onStitch = true;
        }
        for (var x3 = 0; x3 < sz; x3++) {
          var idx3 = (y3 * sz + x3) * 4;
          var pebble = Math.sin(x3 * 0.28 + Math.cos(y3 * 0.24) * 2.1) * 5 + (rng3() - 0.5) * 11;
          var wear = Math.sin(x3 * 0.0245 + y3 * 0.0368) * 10 + Math.cos(x3 * 0.061 - y3 * 0.049) * 6;
          var r = 68 + wear * 0.9 + pebble * 0.5;
          var g = 37 + wear * 0.55 + pebble * 0.35;
          var b = 19 + wear * 0.3 + pebble * 0.2;
          var bv3 = 128 + pebble * 5 + wear * 1.2;
          if (inBand) {
            r *= 0.62; g *= 0.62; b *= 0.62;
            bv3 += 26;
          }
          if (onStitch && (x3 % 10) < 5) {
            r = 126; g = 92; b = 56;
            bv3 = 215;
          }
          bd[idx3]     = clampByte(r);
          bd[idx3 + 1] = clampByte(g);
          bd[idx3 + 2] = clampByte(b);
          bd[idx3 + 3] = 255;
          bbd[idx3] = bbd[idx3 + 1] = bbd[idx3 + 2] = clampByte(bv3);
          bbd[idx3 + 3] = 255;
        }
      }
      bc.putImageData(bImg, 0, 0);
      bb.putImageData(bbImg, 0, 0);
      out.bracerMap  = makeTex(T, bCol, 1.5, 1.0, true);
      out.bracerBump = makeTex(T, bBmp, 1.5, 1.0, false);
      out.textures.push(out.bracerMap, out.bracerBump);
    }

    return out;
  }

  var MATS = null;
  function getMats(T) {
    if (MATS) return MATS;
    var tx = buildProceduralTextures(T);
    MATS = {
      linen: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: tx.linenMap || null,
        bumpMap: tx.linenBump || null,
        bumpScale: 0.008,
        roughness: 0.92,
        metalness: 0.0
      })),
      cuff: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: tx.cuffMap || tx.linenMap || null,
        bumpMap: tx.linenBump || null,
        bumpScale: 0.010,
        roughness: 0.93,
        metalness: 0.0
      })),
      stitch: skipMat(new T.MeshStandardMaterial({
        color: 0x7b684b,
        roughness: 0.90,
        metalness: 0.0
      })),
      bracer: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: tx.bracerMap || null,
        bumpMap: tx.bracerBump || null,
        bumpScale: 0.010,
        roughness: 0.64,
        metalness: 0.06
      })),
      strap: skipMat(new T.MeshStandardMaterial({
        color: 0x2f190d,
        bumpMap: tx.bracerBump || null,
        bumpScale: 0.007,
        roughness: 0.58,
        metalness: 0.08
      })),
      brass: skipMat(new T.MeshStandardMaterial({
        color: 0xc29342,
        roughness: 0.30,
        metalness: 0.88
      })),
      skin: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: tx.skinMap || null,
        bumpMap: tx.skinBump || null,
        bumpScale: 0.0045,
        roughness: 0.80,
        metalness: 0.0
      })),
      skinDark: skipMat(new T.MeshStandardMaterial({
        color: 0xd9bfb0,
        map: tx.skinMap || null,
        bumpMap: tx.skinBump || null,
        bumpScale: 0.0045,
        roughness: 0.82,
        metalness: 0.0
      })),
      nail: skipMat(new T.MeshStandardMaterial({
        color: 0xd4a48a,
        roughness: 0.44,
        metalness: 0.0
      })),
      textures: tx.textures
    };
    return MATS;
  }

  // Harvest live seamless FP_BracerLeather PBR textures directly from Frankie's 3P playerModel GLB
  var lastGlbScanMs = 0;
  function trySyncBracerFromPlayerModel(T) {
    if (U.glbBracerSynced || !MATS) return;
    var now = Date.now();
    if (now - lastGlbScanMs < 1000) return;
    lastGlbScanMs = now;
    var pm = W.playerModel || W.playerMesh || W.__playerModel || null;
    if (!pm || typeof pm.traverse !== 'function') return;

    var found = null;
    pm.traverse(function (o) {
      if (found || !o || !o.isMesh || !o.material) return;
      var arr = Array.isArray(o.material) ? o.material : [o.material];
      for (var i = 0; i < arr.length; i++) {
        var m = arr[i];
        if (!m || !m.name) continue;
        if (/FP_BracerLeather/i.test(m.name) && m.map) {
          found = m;
          return;
        }
      }
    });
    if (!found) return;

    try {
      var bm = MATS.bracer;
      bm.map = found.map;
      if (found.normalMap) {
        bm.normalMap = found.normalMap;
        bm.bumpMap = null;
        if (bm.normalScale && bm.normalScale.set) bm.normalScale.set(0.85, 0.85);
      }
      if (found.roughnessMap) {
        bm.roughnessMap = found.roughnessMap;
        bm.roughness = 0.85;
      }
      bm.metalness = 0.06;
      bm.color.setHex(0xffffff);
      bm.needsUpdate = true;
      U.glbBracerSynced = true;
    } catch (e) { ERR('glbSync', e); }
  }

  /* ============================================================================
     PART 1: Regular 1P Highland Arms & Hands Polish (vm333_armR & vm333_armL)
     ZERO position / rotation / scale changes to arms, hands, grips, or fingers!
     ============================================================================ */
  function upgradeFpArm(T, armRoot, side, mats) {
    if (!armRoot || armRoot.userData.__arms348Done) return;
    armRoot.userData.__arms348Done = 1;

    // 1) Fix fingernails + distal shading + crisp materials on existing meshes
    for (var i = 0; i < armRoot.children.length; i++) {
      var ch = armRoot.children[i];
      if (!ch) continue;
      if (ch.name === 'vm333_handR' || ch.name === 'vm333_handL') {
        var stack = ch.children ? ch.children.slice() : [];
        while (stack.length) {
          var node = stack.pop();
          if (!node) continue;
          if (node.name === 'vm333_gripR' || node.name === 'vm333_gripL') continue;
          if (node.userData && node.userData.__arms348) continue;
          if (node.isMesh) {
            var gt = (node.geometry && node.geometry.type) || '';
            var sc = node.scale;
            var isNail = (gt === 'SphereGeometry' && sc && sc.y < 0.52 && sc.z > 1.12);
            var isPalmPad = (gt === 'SphereGeometry' && sc && sc.x > 1.3 && sc.z > 1.4);
            var isDistal = !!(node.parent && node.parent !== ch && node.parent.position && node.parent.position.z < -0.02);
            if (isNail) {
              node.material = mats.nail;
              U.fpNailsFixed++;
            } else if (isPalmPad || isDistal) {
              node.material = mats.skinDark;
            } else {
              node.material = mats.skin;
            }
            if (!node.userData) node.userData = {};
            node.userData.__hdArmSkip = 1;
            U.fpMeshesUpgraded++;
          }
          if (node.children && node.children.length) {
            for (var ci = 0; ci < node.children.length; ci++) stack.push(node.children[ci]);
          }
        }

        // Add subtle anatomical dorsal hand arch + 4 sculpted MCP knuckle domes + thumb-base pad
        // (Zero changes to handG transform, finger pivots, or gripSocket!)
        if (!ch.getObjectByName('glx_hand_sculpt_348')) {
          var hs = new T.Group();
          hs.name = 'glx_hand_sculpt_348';
          hs.frustumCulled = false;

          // Smooth organic back-of-hand arch blending over the BoxGeometry palm top
          var dorsalGeo = new T.SphereGeometry(0.036, 14, 10);
          var dorsal = prepMesh(new T.Mesh(dorsalGeo, mats.skin));
          dorsal.scale.set(1.02, 0.42, 1.22);
          dorsal.position.set(0, 0.0055, -0.046);
          hs.add(dorsal);

          // 4 sculpted MCP knuckle domes across the knuckle ridge
          var knX = [-side * 0.024, -side * 0.008, side * 0.009, side * 0.025];
          var knGeo = new T.SphereGeometry(0.0098, 10, 8);
          for (var ki = 0; ki < 4; ki++) {
            var kn = prepMesh(new T.Mesh(knGeo, mats.skin));
            kn.scale.set(1.0, 0.88, 1.08);
            kn.position.set(knX[ki], 0.0062, -0.080);
            hs.add(kn);
          }

          // Subtle dorsal tendon ridges running from wrist toward middle knuckles
          var tendGeo = new T.CylinderGeometry(0.0032, 0.0026, 0.052, 6);
          tendGeo.rotateX(Math.PI / 2);
          for (var ti = 0; ti < 3; ti++) {
            var tend = prepMesh(new T.Mesh(tendGeo, mats.skinDark));
            tend.position.set(knX[ti] * 0.85, 0.0115, -0.050);
            hs.add(tend);
          }

          // Sculpted thenar (thumb-base) muscle pad on inner palm
          var thenar = prepMesh(new T.Mesh(new T.SphereGeometry(0.016, 10, 8), mats.skin));
          thenar.scale.set(0.95, 0.72, 1.35);
          thenar.position.set(-side * 0.022, -0.004, -0.030);
          hs.add(thenar);

          ch.add(hs);
        }
        continue;
      }

      if (!ch.isMesh || (ch.userData && ch.userData.__arms348)) continue;
      var gt2 = (ch.geometry && ch.geometry.type) || '';
      var pz = ch.position ? ch.position.z : 0;
      if (gt2 === 'TorusGeometry') {
        ch.material = mats.stitch;
      } else if (gt2 === 'SphereGeometry') {
        ch.material = mats.skin;
      } else if (gt2 === 'CylinderGeometry') {
        if (pz > 0.12) ch.material = mats.linen;
        else if (pz > 0.025) ch.material = mats.cuff;
        else if (pz > 0.005) ch.material = mats.bracer;
        else ch.material = mats.skin;
      }
      U.fpMeshesUpgraded++;
    }

    // 2) Add tailored Stitched Highland Leather Bracer with twin buckled straps & antique brass hardware
    if (!armRoot.getObjectByName('glx_bracer_348')) {
      var bg = new T.Group();
      bg.name = 'glx_bracer_348';
      bg.frustumCulled = false;

      // Tapered leather bracer cuff wrapping cleanly over z = 0.032 .. 0.168
      var brGeo = new T.CylinderGeometry(0.0478, 0.0562, 0.136, 18);
      brGeo.rotateX(Math.PI / 2);
      var brMesh = prepMesh(new T.Mesh(brGeo, mats.bracer));
      brMesh.position.set(0, -0.0038, 0.100);
      bg.add(brMesh);

      // Rolled dark leather welt rims at front & back edges of bracer
      var frontRim = prepMesh(new T.Mesh(new T.TorusGeometry(0.0478, 0.0032, 6, 20), mats.strap));
      frontRim.position.set(0, -0.0032, 0.033);
      bg.add(frontRim);

      var backRim = prepMesh(new T.Mesh(new T.TorusGeometry(0.0560, 0.0035, 6, 20), mats.strap));
      backRim.position.set(0, -0.0044, 0.167);
      bg.add(backRim);

      // Two cinched dark-leather straps + antique brass buckles & rivets on outer-dorsal side
      var strapZ = [0.062, 0.134];
      var strapR = [0.0504, 0.0548];
      for (var si = 0; si < 2; si++) {
        var stGeo = new T.CylinderGeometry(strapR[si], strapR[si] + 0.0008, 0.015, 18);
        stGeo.rotateX(Math.PI / 2);
        var strap = prepMesh(new T.Mesh(stGeo, mats.strap));
        strap.position.set(0, -0.0038, strapZ[si]);
        bg.add(strap);

        // Antique brass buckle frame facing camera-visible upper-outer edge
        var bAngle = side > 0 ? 0.65 : (Math.PI - 0.65);
        var bx = Math.cos(bAngle) * (strapR[si] + 0.0022);
        var by = -0.0038 + Math.sin(bAngle) * (strapR[si] + 0.0022);
        var buckle = prepMesh(new T.Mesh(new T.BoxGeometry(0.018, 0.006, 0.020), mats.brass));
        buckle.position.set(bx, by, strapZ[si]);
        buckle.rotation.z = bAngle - Math.PI / 2;
        bg.add(buckle);

        // Brass rivets flanking dorsal spine of bracer
        for (var rv = -1; rv <= 1; rv += 2) {
          var rAng = Math.PI * 0.5 + rv * 0.42;
          var rx = Math.cos(rAng) * (strapR[si] + 0.0018);
          var ry = -0.0038 + Math.sin(rAng) * (strapR[si] + 0.0018);
          var rivet = prepMesh(new T.Mesh(new T.SphereGeometry(0.0036, 6, 6), mats.brass));
          rivet.position.set(rx, ry, strapZ[si]);
          bg.add(rivet);
        }
      }

      armRoot.add(bg);
    }
  }

  /* ============================================================================
     PART 2: TARDIS Cockpit Helm Pilot Arms (tardisCockpitHelm347)
     Fresh anatomical sculpt matching Frankie's 3P Scottish Highlander sleeves,
     stitched leather bracers, brass buckles, and articulated fingers gripping
     the oak-and-brass analog steering crossbar at y = 0.26, z = 0, r = 0.020!
     ============================================================================ */
  function buildCockpitPilotArm(T, side, mats) {
    var arm = new T.Group();
    arm.name = side > 0 ? 'glx_tardis_armR_348' : 'glx_tardis_armL_348';
    arm.frustumCulled = false;
    var RO = 25;

    // 1) Continuous Forearm Assembly oriented cleanly from Wrist -> Shoulder (zero gaps!)
    var wristPos = new T.Vector3(side * 0.098, 0.236, 0.056);
    var shoulderPos = new T.Vector3(side * 0.34, -0.06, 0.38);
    var forearmDir = new T.Vector3().subVectors(shoulderPos, wristPos);
    var forearmLen = forearmDir.length(); // ~0.495

    var forearm = new T.Group();
    forearm.position.copy(wristPos);
    forearm.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), forearmDir.clone().normalize());
    forearm.frustumCulled = false;
    arm.add(forearm);

    // Smooth wrist skin bridge + rounded wrist joint (z = -0.015 .. 0.036 along forearm)
    var wGeo = new T.CylinderGeometry(0.026, 0.031, 0.052, 14);
    wGeo.rotateX(Math.PI / 2);
    var wMesh = prepMesh(new T.Mesh(wGeo, mats.skin), RO);
    wMesh.position.set(0, 0, 0.012);
    forearm.add(wMesh);

    var wCap = prepMesh(new T.Mesh(new T.SphereGeometry(0.027, 12, 10), mats.skin), RO);
    wCap.scale.set(1.05, 0.85, 1.0);
    wCap.position.set(0, 0, -0.008);
    forearm.add(wCap);

    // Tailored Stitched Highland Leather Bracer (z = 0.032 .. 0.172 along forearm)
    var brGeo = new T.CylinderGeometry(0.0335, 0.0415, 0.142, 18);
    brGeo.rotateX(Math.PI / 2);
    var brMesh = prepMesh(new T.Mesh(brGeo, mats.bracer), RO);
    brMesh.position.set(0, 0, 0.102);
    forearm.add(brMesh);

    // Rolled leather welt rims on bracer
    var fRim = prepMesh(new T.Mesh(new T.TorusGeometry(0.0335, 0.0030, 6, 18), mats.strap), RO);
    fRim.position.set(0, 0, 0.032);
    forearm.add(fRim);

    var bRim = prepMesh(new T.Mesh(new T.TorusGeometry(0.0415, 0.0034, 6, 18), mats.strap), RO);
    bRim.position.set(0, 0, 0.172);
    forearm.add(bRim);

    // Twin leather buckle straps + antique brass buckles + brass studs
    var sZs = [0.062, 0.138];
    var sRs = [0.0358, 0.0400];
    for (var si = 0; si < 2; si++) {
      var stGeo = new T.CylinderGeometry(sRs[si], sRs[si] + 0.0006, 0.014, 18);
      stGeo.rotateX(Math.PI / 2);
      var strap = prepMesh(new T.Mesh(stGeo, mats.strap), RO);
      strap.position.set(0, 0, sZs[si]);
      forearm.add(strap);

      // Brass buckle visible on top-outer flank
      var bAng = side > 0 ? 0.85 : (Math.PI - 0.85);
      var buckle = prepMesh(new T.Mesh(new T.BoxGeometry(0.016, 0.0055, 0.018), mats.brass), RO);
      buckle.position.set(Math.cos(bAng) * (sRs[si] + 0.002), Math.sin(bAng) * (sRs[si] + 0.002), sZs[si]);
      buckle.rotation.z = bAng - Math.PI / 2;
      forearm.add(buckle);

      // Brass rivets on dorsal face
      for (var rv = -1; rv <= 1; rv += 2) {
        var rAng = Math.PI * 0.5 + rv * 0.45;
        var stud = prepMesh(new T.Mesh(new T.SphereGeometry(0.0035, 6, 6), mats.brass), RO);
        stud.position.set(Math.cos(rAng) * (sRs[si] + 0.0018), Math.sin(rAng) * (sRs[si] + 0.0018), sZs[si]);
        forearm.add(stud);
      }
    }

    // Rolled Highland Linen Cuff Fold emerging from behind bracer (z = 0.172 .. 0.218)
    var cuffGeo = new T.CylinderGeometry(0.044, 0.0465, 0.046, 16);
    cuffGeo.rotateX(Math.PI / 2);
    var cuff = prepMesh(new T.Mesh(cuffGeo, mats.cuff), RO);
    cuff.position.set(0, 0, 0.194);
    forearm.add(cuff);

    var stitchRing = prepMesh(new T.Mesh(new T.TorusGeometry(0.0455, 0.0018, 5, 18), mats.stitch), RO);
    stitchRing.position.set(0, 0, 0.214);
    forearm.add(stitchRing);

    // Highland Linen Forearm Sleeve running cleanly back off bottom of screen (z = 0.214 .. forearmLen + 0.08)
    var slLen = Math.max(0.28, forearmLen - 0.16);
    var slGeo = new T.CylinderGeometry(0.044, 0.062, slLen, 16);
    slGeo.rotateX(Math.PI / 2);
    var sleeve = prepMesh(new T.Mesh(slGeo, mats.linen), RO);
    sleeve.position.set(0, 0, 0.214 + slLen * 0.5);
    forearm.add(sleeve);

    // 2) Sculpted Anatomical Pilot Hand Gripping the Oak Crossbar (bar center at y = 0.26, z = 0, r = 0.020)
    var hand = new T.Group();
    hand.position.set(side * 0.088, 0.260, 0.000);
    // Slight inward pronation so the hand sits naturally on the T-bar
    hand.rotation.set(0.10, -side * 0.16, -side * 0.14);
    hand.frustumCulled = false;
    arm.add(hand);

    // Rounded sculpted back-of-hand / palm arching smoothly behind & over the oak bar
    var palm = prepMesh(new T.Mesh(new T.SphereGeometry(0.036, 14, 10), mats.skin), RO);
    palm.scale.set(1.06, 0.56, 1.18);
    palm.position.set(0, 0.015, 0.026);
    hand.add(palm);

    // Lower heel of palm connecting into the wrist bridge
    var heel = prepMesh(new T.Mesh(new T.SphereGeometry(0.028, 12, 8), mats.skinDark), RO);
    heel.scale.set(1.02, 0.72, 1.05);
    heel.position.set(0, -0.002, 0.042);
    hand.add(heel);

    // 4 articulated curled fingers wrapping tightly over top, front, and underside of the oak bar (r = 0.020)
    var fSpecs = [
      { x: -side * 0.023, r: 0.0080, l1: 0.027, l2: 0.024 },
      { x: -side * 0.008, r: 0.0084, l1: 0.029, l2: 0.026 },
      { x:  side * 0.008, r: 0.0080, l1: 0.027, l2: 0.024 },
      { x:  side * 0.023, r: 0.0072, l1: 0.023, l2: 0.020 }
    ];
    for (var fi = 0; fi < 4; fi++) {
      var fs = fSpecs[fi];
      // MCP Knuckle dome on top-back edge of bar
      var kn = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 1.18, 10, 8), mats.skin), RO);
      kn.position.set(fs.x, 0.026, 0.006);
      hand.add(kn);

      // Proximal phalanx curving forward over top of oak bar
      var p1Geo = new T.CylinderGeometry(fs.r * 0.90, fs.r, fs.l1, 10);
      p1Geo.rotateX(Math.PI / 2);
      var p1 = prepMesh(new T.Mesh(p1Geo, mats.skin), RO);
      p1.position.set(fs.x, 0.024, -0.008);
      p1.rotation.x = 0.36;
      hand.add(p1);

      // PIP middle knuckle joint at front-top of bar
      var j1 = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 0.94, 8, 8), mats.skin), RO);
      j1.position.set(fs.x, 0.017, -0.022);
      hand.add(j1);

      // Middle + distal segment curling down around the front face of the oak bar
      var p2Geo = new T.CylinderGeometry(fs.r * 0.78, fs.r * 0.88, fs.l2, 10);
      var p2 = prepMesh(new T.Mesh(p2Geo, mats.skinDark), RO);
      p2.position.set(fs.x, 0.003, -0.025);
      p2.rotation.x = -0.18;
      hand.add(p2);

      // Rounded fingertip tucking under the oak bar
      var tip = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 0.80, 8, 8), mats.skinDark), RO);
      tip.position.set(fs.x, -0.010, -0.022);
      hand.add(tip);

      // Natural fingernail on front of distal phalanx
      var nail = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 0.68, 8, 6), mats.nail), RO);
      nail.scale.set(0.95, 1.25, 0.38);
      nail.position.set(fs.x, -0.006, -0.0285);
      hand.add(nail);
    }

    // Opposable Thumb wrapping around the inner-underside of the oak bar toward the center shaft
    var thenar = prepMesh(new T.Mesh(new T.SphereGeometry(0.016, 10, 8), mats.skin), RO);
    thenar.scale.set(0.9, 0.85, 1.2);
    thenar.position.set(-side * 0.030, 0.005, 0.022);
    hand.add(thenar);

    var t1Geo = new T.CylinderGeometry(0.0088, 0.0105, 0.028, 10);
    t1Geo.rotateX(Math.PI / 2);
    var t1 = prepMesh(new T.Mesh(t1Geo, mats.skin), RO);
    t1.position.set(-side * 0.034, -0.006, 0.004);
    t1.rotation.set(-0.35, side * 0.35, 0);
    hand.add(t1);

    var tJoint = prepMesh(new T.Mesh(new T.SphereGeometry(0.0090, 8, 8), mats.skin), RO);
    tJoint.position.set(-side * 0.032, -0.014, -0.009);
    hand.add(tJoint);

    var t2Geo = new T.CylinderGeometry(0.0076, 0.0088, 0.022, 10);
    t2Geo.rotateZ(Math.PI / 2);
    var t2 = prepMesh(new T.Mesh(t2Geo, mats.skinDark), RO);
    t2.position.set(-side * 0.022, -0.018, -0.012);
    t2.rotation.set(0, side * 0.25, -side * 0.22);
    hand.add(t2);

    var tTip = prepMesh(new T.Mesh(new T.SphereGeometry(0.0078, 8, 8), mats.skinDark), RO);
    tTip.position.set(-side * 0.012, -0.020, -0.013);
    hand.add(tTip);

    var tNail = prepMesh(new T.Mesh(new T.SphereGeometry(0.0058, 8, 6), mats.nail), RO);
    tNail.scale.set(1.2, 0.9, 0.38);
    tNail.position.set(-side * 0.013, -0.020, -0.019);
    hand.add(tNail);

    return arm;
  }

  function upgradeCockpitRig(T, rig) {
    if (!rig || rig.userData.__arms348CockpitDone) return;
    var mats = getMats(T);

    // Find stickPivot (Group child of tardisCockpitHelm347 holding the 2 old boxy arm Groups)
    var stickPivot = null;
    for (var i = 0; i < rig.children.length; i++) {
      var ch = rig.children[i];
      if (!ch || ch.isMesh || ch.isLight || !ch.children) continue;
      var groupKids = 0;
      for (var j = 0; j < ch.children.length; j++) {
        if (ch.children[j] && ch.children[j].type === 'Group' && ch.children[j].children.length >= 6) {
          groupKids++;
        }
      }
      if (groupKids >= 2) {
        stickPivot = ch;
        break;
      }
    }
    if (!stickPivot) return;

    rig.userData.__arms348CockpitDone = 1;

    // Hide the 2 old boxy placeholder arm groups (strictly additive — zero deletions!)
    for (var k = 0; k < stickPivot.children.length; k++) {
      var armOld = stickPivot.children[k];
      if (armOld && armOld.type === 'Group' && armOld.children.length >= 6 &&
          armOld.name !== 'glx_tardis_armL_348' && armOld.name !== 'glx_tardis_armR_348') {
        armOld.visible = false;
      }
    }

    // Attach freshly sculpted Highland pilot arms gripping the oak crossbar
    var armL = buildCockpitPilotArm(T, -1, mats);
    var armR = buildCockpitPilotArm(T, +1, mats);
    stickPivot.add(armL);
    stickPivot.add(armR);
    U.cockpitArmsBuilt = 2;
    U.cockpitUpgraded = true;
  }

  /* ============================================================================
     PART 3: Zero-Lag Scene Discovery via WebGLRenderer.prototype.render
     Short-circuits immediately once both vmScene and cockpitScene are hooked!
     ============================================================================ */
  var hookedVmScene = null;
  var hookedCockpitScene = null;

  function inspectScene(sc) {
    if (!sc || !sc.isScene) return;
    var T = T3();
    if (!T) return;

    // Lazy sync of real FP_BracerLeather PBR maps once playerModel GLB loads
    if (MATS && !U.glbBracerSynced) trySyncBracerFromPlayerModel(T);

    if (!hookedVmScene) {
      var vmRig = null;
      for (var i = 0; i < sc.children.length; i++) {
        if (sc.children[i] && sc.children[i].name === 'glx_fp_viewmodel_333') {
          vmRig = sc.children[i];
          break;
        }
      }
      if (vmRig) {
        hookedVmScene = sc;
        var mats = getMats(T);
        trySyncBracerFromPlayerModel(T);
        var aR = vmRig.getObjectByName('vm333_armR');
        var aL = vmRig.getObjectByName('vm333_armL');
        if (aR) upgradeFpArm(T, aR, +1, mats);
        if (aL) upgradeFpArm(T, aL, -1, mats);
        U.fpUpgraded = true;
        // One-pointer guard so earlier arm patches cannot overwrite our upgraded materials after GLB loads
        var sleeveProbe = aR && aR.children && aR.children[0] ? aR.children[0] : null;
        var prevB = sc.onBeforeRender;
        sc.onBeforeRender = function () {
          if (typeof prevB === "function") prevB.apply(this, arguments);
          if (sleeveProbe && sleeveProbe.material !== mats.linen) {
            if (aR) { aR.userData.__arms348Done = 0; upgradeFpArm(T, aR, +1, mats); }
            if (aL) { aL.userData.__arms348Done = 0; upgradeFpArm(T, aL, -1, mats); }
          }
        };
      }
    }

    if (!hookedCockpitScene) {
      var cRig = null;
      for (var j = 0; j < sc.children.length; j++) {
        if (sc.children[j] && sc.children[j].name === 'tardisCockpitHelm347') {
          cRig = sc.children[j];
          break;
        }
      }
      if (cRig) {
        hookedCockpitScene = sc;
        trySyncBracerFromPlayerModel(T);
        upgradeCockpitRig(T, cRig);
      }
    }
  }

  function wrapRenderer(r) {
    if (U.__renderHooked || !r || typeof r.render !== 'function' || r.render.__armsBracers348) return false;
    U.__renderHooked = 1;
    var orig = r.render;
    var wrapped = function (sc, cam) {
      var needCockpit = !hookedCockpitScene && !!(W.__tardisDim347 && W.__tardisDim347.active);
      if (!hookedVmScene || !U.glbBracerSynced || needCockpit) {
        try { inspectScene(sc); } catch (e) { ERR('inspect', e); }
      }
      return orig.apply(this, arguments);
    };
    wrapped.__armsBracers348 = true;
    r.render = wrapped;
    return true;
  }

  function install() {
    if (isOff()) return;
    var T = T3();
    if (!T) return;
    // 1. Hook global Three.js r128 renderer instance directly (avoid double-wrapping prototype too)
    var instHooked = false;
    try {
      if (typeof renderer !== 'undefined' && renderer) instHooked = wrapRenderer(renderer) || !!renderer.render.__armsBracers348;
      if (!instHooked && W.renderer) instHooked = wrapRenderer(W.renderer) || !!W.renderer.render.__armsBracers348;
    } catch (_) {}
    if (!instHooked && T.WebGLRenderer && T.WebGLRenderer.prototype && T.WebGLRenderer.prototype.render) {
      wrapRenderer(T.WebGLRenderer.prototype);
    }
    // 3. Hook Object3D.prototype.add so any Scene receiving glx_fp_viewmodel_333 or tardisCockpitHelm347 upgrades immediately
    if (T.Object3D && T.Object3D.prototype && T.Object3D.prototype.add && !T.Object3D.prototype.add.__armsBracers348) {
      var origAdd = T.Object3D.prototype.add;
      var wrappedAdd = function (obj) {
        var res = origAdd.apply(this, arguments);
        if (this && this.isScene && obj && (obj.name === 'glx_fp_viewmodel_333' || obj.name === 'tardisCockpitHelm347')) {
          try { inspectScene(this); } catch (e) { ERR('add', e); }
        }
        return res;
      };
      wrappedAdd.__armsBracers348 = true;
      T.Object3D.prototype.add = wrappedAdd;
    }
  }

  // Expose helper for QA / manual trigger
  U.inspectScene = inspectScene;
  U.wrapRenderer = wrapRenderer;
  U.install = install;

  install();
  // Short-lived bootstrap check to catch window.renderer once game init creates it, then stop immediately
  var bootTries = 0;
  var bootTimer = setInterval(function () {
    bootTries++;
    install();
    if ((hookedVmScene && hookedCockpitScene) || bootTries >= 40) {
      clearInterval(bootTimer);
    }
  }, 500);
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
    W.addEventListener('load', install, { once: true });
  }
})();
