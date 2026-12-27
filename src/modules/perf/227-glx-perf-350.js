
/* GLX-PERF-350 v2 (v1.2.350, Bugz):
   1. Startup 404 guard: answers never-published assets/world_default.json(.gz) probes locally (0 network 404s).
   2. TARDIS exterior static-mesh merge (tardis1261, leafL1261, leafR1261, lamp1261):
      - Merges static boxes per rigid part (shell, each door leaf, lamp) including depthWrite:false window halo panes
        and vertex-colored solid MeshBasicMaterial boxes sharing texture state.
      - Keeps doorDivider1261 untouched, door leaves rotating as groups, and original meshes in the graph for raycasts.
   3. 1P arm/hand viewmodel rigid-group merge (glx_fp_viewmodel_333 + tardisCockpitHelm347):
      - Strictly preserves all moving pivots intact: vm333_armL, vm333_armR, vm333_handL, vm333_handR,
        vm333_gripR, vm333_gripL, every finger/thumb joint Group, and glx_tardis_armL_348 / glx_tardis_armR_348.
      - Merges only static sibling meshes inside each rigid part by identical material (plus vertex-color merge on
        plain untextured MeshLambertMaterial cuff parts). Zero change to arm/tool position, textures, or animations.
   4. Deep-cave phone pacing (P.y < -14):
      - Clears pending sun shadow-map redraw before main render underground.
      - Keeps __c324.ema >= 5.5 when not holding so _c324Tick builds at most 1 cave column per 55ms tick.
      - Skips unbudgeted __skulpterFoliage3D full-world colourSig scan while deep underground.
   Off-switches: ?noPerf350=1 | window.__noPerf350 = 1 | localStorage.glen_noperf350 = '1'.
   Strictly additive; zero deletions; zero texture changes; zero castle touches. */
(function glxPerf350(W) {
  'use strict';
  if (W.__perf350) return;
  function isOff() {
    try {
      if (W.__noPerf350) return true;
      var qs = (typeof location !== 'undefined' && location.search) ? String(location.search) : '';
      if (/[?&]noPerf350=1(?:&|$)/i.test(qs)) return true;
      if (W.localStorage && W.localStorage.getItem('glen_noperf350') === '1') return true;
    } catch (_) {}
    return false;
  }
  var U = W.__perf350 = {
    ver: '1.2.350-perf-v2', on: 0, off: 0,
    fetchGuarded: 0, tplProbesSkipped: 0,
    tardisMerged: 0, tardisFrom: 0,
    armMerged: 0, armFrom: 0,
    cockpitMerged: 0, cockpitFrom: 0,
    merged: 0, mergedFrom: 0, mergedMeshes: 0, mergeRuns: 0, restored: 0,
    skipped: {}, renderHooked: 0, caveShadowSkips: 0, caveEmaCaps: 0, caveFolSkips: 0, err: null
  };
  if (isOff()) { U.off = 1; return; }
  U.on = 1;

  // ---- 1. startup 404 guard ----
  try {
    if (typeof W.fetch === 'function' && !W.fetch.__p350) {
      var prevFetch = W.fetch;
      var TPL = /(?:^|\/)assets\/world_default\.json(?:\.gz)?$/;
      var wrappedFetch = function (input) {
        try {
          if (!isOff()) {
            var raw = (typeof input === 'string') ? input : (input && typeof input.url === 'string') ? input.url : '';
            if (raw && TPL.test(raw.split('#')[0].split('?')[0])) {
              var abs = new URL(raw, location.href);
              if (abs.origin === location.origin) {
                U.tplProbesSkipped++;
                return Promise.resolve(new Response('', { status: 404, statusText: 'Not Found' }));
              }
            }
          }
        } catch (_) {}
        return prevFetch.apply(this, arguments);
      };
      try { for (var k in prevFetch) wrappedFetch[k] = prevFetch[k]; } catch (_) {}
      wrappedFetch.__p350 = 1;
      W.fetch = wrappedFetch;
      U.fetchGuarded = 1;
    }
  } catch (e) { if (!U.err) U.err = 'fetch:' + String(e); }

  function isPhone() {
    try {
      if (typeof touchMode !== 'undefined' && touchMode) return true;
      if (document.body && document.body.classList.contains('touch')) return true;
      return /Android|iPhone|iPad|Mobile|A001T/i.test((navigator && navigator.userAgent) || '');
    } catch (_) { return false; }
  }

  function isDeepCave() {
    try {
      return typeof started !== 'undefined' && started &&
        typeof P !== 'undefined' && P && P.y < -14 &&
        !(typeof DIM !== 'undefined' && DIM && DIM.cur) &&
        !(W.__tardisDim347 && W.__tardisDim347.active);
    } catch (_) { return false; }
  }

  // ---- 4. deep-cave shadow refresh guard & underground timer pacing (phone only) ----
  function paceDeepCave() {
    try {
      if (isOff() || !isPhone() || !isDeepCave()) return;
      // Cap _c324Tick to 1 column per 55ms tick when not holding on player column
      var c3 = W.__c324;
      if (c3 && !c3.hold) {
        if (typeof c3.ema !== 'number' || c3.ema < 5.5) { c3.ema = 5.5; U.caveEmaCaps++; }
        if (c3.n >= 4 && W.__tpCavePerf && W.__tpCavePerf.burstUntil > performance.now()) { W.__tpCavePerf.burstUntil = 0; U.caveBurstCaps = (U.caveBurstCaps || 0) + 1; }
      }
      // Prevent unbudgeted every-8th-tick full-world foliage colourSig scan while deep underground
      var f3 = W.__skulpterFoliage3D;
      if (f3 && typeof f3.__sigTick === 'number' && (f3.__sigTick % 8) >= 6) {
        f3.__sigTick = 1;
        U.caveFolSkips++;
      }
    } catch (_) {}
  }

  function hookRender() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return false;
      if (U.renderHooked || renderer.render.__p350) { U.renderHooked = 1; return true; }
      var prevRender = renderer.render;
      var wrappedRender = function (sc, cam) {
        try {
          if (!isOff() && sc) {
            if (typeof scene !== 'undefined' && sc === scene) {
              if (isPhone() && isDeepCave()) {
                var sm = renderer.shadowMap;
                if (sm && sm.enabled && sm.needsUpdate) { sm.needsUpdate = false; U.caveShadowSkips++; }
                paceDeepCave();
              }
            } else if (sc.getObjectByName) {
              // Catch overlay viewmodel scenes (glx_fp_viewmodel_333, tardisCockpitHelm347)
              var rig = sc.getObjectByName('glx_fp_viewmodel_333');
              if (rig) {
                var aR = rig.getObjectByName('vm333_armR');
                var aL = rig.getObjectByName('vm333_armL');
                if (aR) { if (!aR.userData.__p350ArmDone) mergeFpArm(aR, tickN < 8); else mergeCuffLate(aR); }
                if (aL) { if (!aL.userData.__p350ArmDone) mergeFpArm(aL, tickN < 8); else mergeCuffLate(aL); }
              }
              var helm = sc.getObjectByName('tardisCockpitHelm347');
              if (helm) {
                var cL = helm.getObjectByName('glx_tardis_armL_348');
                var cR = helm.getObjectByName('glx_tardis_armR_348');
                if (cL && !cL.userData.__p350CockpitDone) mergeCockpitArm(cL);
                if (cR && !cR.userData.__p350CockpitDone) mergeCockpitArm(cR);
              }
            }
          }
        } catch (_) {}
        return prevRender.apply(this, arguments);
      };
      try { for (var k2 in prevRender) wrappedRender[k2] = prevRender[k2]; } catch (_) {}
      wrappedRender.__p350 = 1;
      renderer.render = wrappedRender;
      U.renderHooked = 1;
      return true;
    } catch (e) { if (!U.err) U.err = 'render:' + String(e); return false; }
  }

  // ---- Shared geometry merge helpers ----
  var records = [];
  var hiddenClones = typeof WeakMap === 'function' ? new WeakMap() : null;
  function skip(why) { U.skipped[why] = (U.skipped[why] || 0) + 1; }

  function chainVisible(o, root) {
    var c = o;
    while (c && c !== root) { if (!c.visible) return false; c = c.parent; }
    return true;
  }

  function baseEligible(o, root, allowNoDepthTransparent) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return false;
    if (Array.isArray(o.material) || !o.material) return false;
    if (o.userData && o.userData.__p350Merged) return false;
    if (o.material.userData && o.material.userData.__p350HiddenClone) return false;
    if (o.material.transparent) {
      if (!allowNoDepthTransparent || o.material.depthWrite !== false) return false;
    }
    if (o.customDepthMaterial || o.customDistanceMaterial ||
        (o.onBeforeRender && o.onBeforeRender !== Object.getPrototypeOf(o).onBeforeRender)) return false;
    var g = o.geometry;
    if (!g || !g.attributes || !g.attributes.position) return false;
    if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
    if (g.drawRange && (g.drawRange.start !== 0 || g.drawRange.count !== Infinity)) return false;
    if (!chainVisible(o, root)) return false;
    return true;
  }

  function buildMergedGeo(THREE, root, list, useVertexColor) {
    var inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    var rel = new THREE.Matrix4(), nm = new THREE.Matrix3();
    var names = null, total = 0, idxTotal = 0;
    var parts = [];
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      o.updateWorldMatrix(true, false);
      rel.multiplyMatrices(inv, o.matrixWorld);
      var g = o.geometry;
      var cnt = g.attributes.position.count;
      var ic = g.index ? g.index.count : cnt;
      parts.push({ o: o, rel: rel.clone(), cnt: cnt, ic: ic });
      total += cnt; idxTotal += ic;
      var keys = Object.keys(g.attributes).filter(function (k) { return k !== 'color' || !useVertexColor; }).sort().join(',');
      if (!names) names = keys;
      else if (keys !== names) return null;
    }
    var attrNames = names.split(',');
    var out = new THREE.BufferGeometry();
    for (var a = 0; a < attrNames.length; a++) {
      var an = attrNames[a];
      var src0 = parts[0].o.geometry.attributes[an];
      var item = src0.itemSize;
      var arr = new Float32Array(total * item);
      var off = 0;
      for (var p = 0; p < parts.length; p++) {
        var sa = parts[p].o.geometry.attributes[an];
        if (!sa || sa.itemSize !== item) return null;
        var m4 = parts[p].rel;
        nm.getNormalMatrix(m4);
        for (var v = 0; v < parts[p].cnt; v++) {
          var x = sa.getX(v), y = sa.getY(v), z = sa.getZ(v), w = item > 3 ? sa.getW(v) : 0;
          if (an === 'position') {
            var e = m4.elements;
            var tx = e[0] * x + e[4] * y + e[8] * z + e[12];
            var ty = e[1] * x + e[5] * y + e[9] * z + e[13];
            var tz = e[2] * x + e[6] * y + e[10] * z + e[14];
            x = tx; y = ty; z = tz;
          } else if (an === 'normal') {
            var n = nm.elements;
            var nx = n[0] * x + n[3] * y + n[6] * z;
            var ny = n[1] * x + n[4] * y + n[7] * z;
            var nz = n[2] * x + n[5] * y + n[8] * z;
            var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            x = nx / len; y = ny / len; z = nz / len;
          }
          var base = (off + v) * item;
          arr[base] = x; arr[base + 1] = y; if (item > 2) arr[base + 2] = z; if (item > 3) arr[base + 3] = w;
        }
        off += parts[p].cnt;
      }
      out.setAttribute(an, new THREE.BufferAttribute(arr, item));
    }
    if (useVertexColor) {
      var cols = new Float32Array(total * 3);
      var coff = 0;
      for (var cp = 0; cp < parts.length; cp++) {
        var om = parts[cp].o.material;
        var col = om && om.color ? om.color : { r: 1, g: 1, b: 1 };
        var sc = parts[cp].o.geometry.attributes.color;
        for (var cv = 0; cv < parts[cp].cnt; cv++) {
          var cr = col.r, cg = col.g, cb = col.b;
          if (sc) { cr *= sc.getX(cv); cg *= sc.getY(cv); cb *= sc.getZ(cv); }
          var cb0 = (coff + cv) * 3;
          cols[cb0] = cr; cols[cb0 + 1] = cg; cols[cb0 + 2] = cb;
        }
        coff += parts[cp].cnt;
      }
      out.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    }
    var Idx = total > 65535 ? Uint32Array : Uint16Array;
    var idx = new Idx(idxTotal);
    var io = 0, vo = 0;
    for (var q = 0; q < parts.length; q++) {
      var gg = parts[q].o.geometry;
      if (gg.index) { for (var t = 0; t < parts[q].ic; t++) idx[io++] = gg.index.getX(t) + vo; }
      else { for (var t2 = 0; t2 < parts[q].cnt; t2++) idx[io++] = t2 + vo; }
      vo += parts[q].cnt;
    }
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    out.computeBoundingBox();
    return out;
  }

  function hideSource(src, rec) {
    var orig = src.material;
    var cl = hiddenClones && hiddenClones.get(orig);
    if (!cl) {
      cl = orig.clone();
      cl.visible = false;
      cl.userData = Object.assign({}, orig.userData, { __p350HiddenClone: 1 });
      if (hiddenClones) hiddenClones.set(orig, cl);
    }
    rec.hidden.push({ mesh: src, orig: orig, clone: cl });
    src.material = cl;
  }

  function commitBuckets(THREE, buckets, rec, opts) {
    var created = 0, fromCnt = 0;
    buckets.forEach(function (b) {
      if (b.list.length < 2) return;
      try {
        var geo = buildMergedGeo(THREE, b.root, b.list, !!b.vcol);
        if (!geo) { skip('attrMismatch'); return; }
        var mat = b.mat;
        var ownedMat = false;
        if (b.vcol) {
          mat = b.mat.clone();
          if (mat.color && mat.color.setHex) mat.color.setHex(0xffffff);
          mat.vertexColors = true;
          mat.needsUpdate = true;
          ownedMat = true;
        }
        var mm = new THREE.Mesh(geo, mat);
        mm.name = (opts && opts.name) || 'glxPerf350Merged';
        mm.userData.__p350Merged = 1;
        mm.castShadow = false;
        mm.receiveShadow = false;
        if (opts && opts.noCull) mm.frustumCulled = false;
        mm.renderOrder = b.list[0].renderOrder || 0;
        mm.layers.mask = b.list[0].layers.mask;
        b.root.add(mm);
        rec.merged.push({ mesh: mm, ownedMat: ownedMat });
        for (var j = 0; j < b.list.length; j++) {
          if (opts && opts.hideVis) { var s0 = b.list[j]; rec.hiddenVis = rec.hiddenVis || []; rec.hiddenVis.push({ mesh: s0, prev: s0.visible }); s0.visible = false; }
          else hideSource(b.list[j], rec);
        }
        created++;
        fromCnt += b.list.length;
        U.mergedMeshes++;
        U.mergedFrom += b.list.length;
      } catch (e) { if (!U.err) U.err = 'merge:' + String(e); }
    });
    return { created: created, fromCnt: fromCnt };
  }

  // ---- 2. TARDIS exterior static-mesh merge ----
  var TARDIS_RIGID = { leafL1261: 1, leafR1261: 1, lamp1261: 1 };
  function tardisRigidRoot(o, shell) {
    var c = o.parent;
    while (c && c !== shell) { if (TARDIS_RIGID[c.name]) return c; c = c.parent; }
    return shell;
  }
  function canVertexColorBasic(m) {
    return m && m.type === 'MeshBasicMaterial' && !m.transparent && !m.alphaMap && !m.envMap && !m.specularMap && !m.vertexColors;
  }
  function mergeTardis(shell) {
    var THREE = W.THREE;
    if (!THREE || !shell) return false;
    if (shell.userData.__p350Done) return true;
    shell.updateWorldMatrix(true, true);
    var meshes = [];
    shell.traverse(function (o) { if (o.isMesh) meshes.push(o); });
    if (meshes.length < 12) return false;
    var buckets = new Map();
    for (var i = 0; i < meshes.length; i++) {
      var o = meshes[i];
      if (o.name === 'doorDivider1261' || (o.userData && o.userData.doorDivider1261)) { skip('divider'); continue; }
      var root = tardisRigidRoot(o, shell);
      if (!baseEligible(o, root, true)) { skip('tardisIneligible'); continue; }
      var m = o.material;
      var vcol = canVertexColorBasic(m);
      var mKey = vcol
        ? ('VC_BASIC|' + (m.map ? m.map.uuid : 'nomap') + '|' + (m.side || 0) + '|' + (m.depthWrite ? 1 : 0) + '|' + (m.fog ? 1 : 0))
        : ('UUID|' + m.uuid);
      var key = root.uuid + '|' + mKey + '|' + (o.renderOrder || 0) + '|' + (o.layers ? o.layers.mask : 1);
      var b = buckets.get(key);
      if (!b) buckets.set(key, b = { root: root, mat: m, vcol: vcol, list: [] });
      b.list.push(o);
    }
    var rec = { owner: shell, flag: '__p350Done', merged: [], hidden: [] };
    var res = commitBuckets(THREE, buckets, rec, { name: 'glxPerf350Tardis', hideVis: true });
    shell.userData.__p350Done = 1;
    records.push(rec);
    U.tardisMerged += res.created;
    U.tardisFrom += res.fromCnt;
    U.merged += res.created;
    U.mergeRuns++;
    return true;
  }

  // ---- 3. 1P arm/hand viewmodel rigid-group merge (strictly preserving all moving pivots) ----
  function addToBucket(buckets, root, o, vcol) {
    var m = o.material;
    var mKey = vcol
      ? ('VC_LAMB|' + (m.side || 0) + '|' + (m.flatShading ? 1 : 0) + '|' + (m.fog ? 1 : 0))
      : ('UUID|' + m.uuid);
    var key = root.uuid + '|' + mKey + '|' + (o.renderOrder || 0) + '|' + (o.layers ? o.layers.mask : 1);
    var b = buckets.get(key);
    if (!b) buckets.set(key, b = { root: root, mat: m, vcol: vcol, list: [] });
    b.list.push(o);
  }

  function collectDirectMeshes(grp, root, buckets, vcolMode) {
    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh) continue;
      if (!baseEligible(ch, root, false)) continue;
      var vc = !!(vcolMode && ch.material.type === 'MeshLambertMaterial' && !ch.material.map && !ch.material.bumpMap && !ch.material.normalMap && !ch.material.emissiveMap && !ch.material.vertexColors);
      addToBucket(buckets, root, ch, vc);
    }
  }

  function mergeHandPivot(handG, buckets) {
    // Direct static meshes on vm333_handR/L
    collectDirectMeshes(handG, handG, buckets, false);
    for (var i = 0; i < handG.children.length; i++) {
      var ch = handG.children[i];
      if (!ch || ch.isMesh) continue;
      // Preserve grip socket & equipped tools completely untouched
      if (ch.name === 'vm333_gripR' || ch.name === 'vm333_gripL') continue;
      // Static anatomical sculpt overlay is rigid with handG
      if (ch.name === 'glx_hand_sculpt_348') {
        ch.traverse(function (o) {
          if (o.isMesh && baseEligible(o, handG, false)) addToBucket(buckets, handG, o, false);
        });
        continue;
      }
      // Finger/thumb joint Groups (prox / thumbBase) animate via rotation: keep each joint as its own rigid root!
      collectDirectMeshes(ch, ch, buckets, false);
      for (var j = 0; j < ch.children.length; j++) {
        var dist = ch.children[j];
        if (!dist || dist.isMesh) continue;
        // Distal finger/thumb joint Group (dist / thumbTip) animates independently: keep as its own rigid root!
        collectDirectMeshes(dist, dist, buckets, false);
      }
    }
  }

  function mergeFpArm(armRoot, waitBracer) {
    var THREE = W.THREE;
    if (!THREE || !armRoot) return false;
    if (armRoot.userData.__p350ArmDone) return true;
    // Wait for glx-arms-bracers-348 unless its off-switch is on or timeout elapsed
    if (waitBracer && !armRoot.userData.__arms348Done && !W.__noArmsBracers348) return false;
    armRoot.updateWorldMatrix(true, true);
    var buckets = new Map();
    // Direct static meshes on vm333_armR/L
    collectDirectMeshes(armRoot, armRoot, buckets, false);
    for (var i = 0; i < armRoot.children.length; i++) {
      var ch = armRoot.children[i];
      if (!ch || ch.isMesh) continue;
      if (ch.name === 'vm333_handR' || ch.name === 'vm333_handL') {
        // Moving wrist pivot: merge strictly inside handG and each finger/thumb joint
        mergeHandPivot(ch, buckets);
      } else if (ch.name === 'glx_bracer_348') {
        // Static leather bracer on forearm: rigid with armRoot
        ch.traverse(function (o) {
          if (o.isMesh && baseEligible(o, armRoot, false)) addToBucket(buckets, armRoot, o, false);
        });
      } else if (ch.name === 'fpProps_cuffR' || ch.name === 'fpProps_cuffL') {
        // Static cuff sub-group: merge inside cuff group using vertex colors for plain untextured Lambert meshes
        collectDirectMeshes(ch, ch, buckets, true); ch.userData.__p350CuffDone = 1;
      }
    }
    var rec = { owner: armRoot, flag: '__p350ArmDone', merged: [], hidden: [] };
    var res = commitBuckets(THREE, buckets, rec, { name: 'glxPerf350Arm', noCull: true, hideVis: true });
    armRoot.userData.__p350ArmDone = 1;
    records.push(rec);
    U.armMerged += res.created;
    U.armFrom += res.fromCnt;
    U.merged += res.created;
    U.mergeRuns++;
    return true;
  }

  function mergeCockpitArm(armGrp) {
    var THREE = W.THREE;
    if (!THREE || !armGrp) return false;
    if (armGrp.userData.__p350CockpitDone) return true;
    armGrp.updateWorldMatrix(true, true);
    var buckets = new Map();
    // Keep glx_tardis_armL_348 / glx_tardis_armR_348 pivot intact; merge static children inside armGrp by mat.uuid
    armGrp.traverse(function (o) {
      if (o.isMesh && baseEligible(o, armGrp, false)) addToBucket(buckets, armGrp, o, false);
    });
    var rec = { owner: armGrp, flag: '__p350CockpitDone', merged: [], hidden: [] };
    var res = commitBuckets(THREE, buckets, rec, { name: 'glxPerf350CockpitArm', noCull: true, hideVis: true });
    armGrp.userData.__p350CockpitDone = 1;
    records.push(rec);
    U.cockpitMerged += res.created;
    U.cockpitFrom += res.fromCnt;
    U.merged += res.created;
    U.mergeRuns++;
    return true;
  }

  function restoreAll() {
    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      for (var j = 0; j < rec.merged.length; j++) {
        var entry = rec.merged[j];
        var m = entry.mesh;
        if (m.parent) m.parent.remove(m);
        try { m.geometry.dispose(); } catch (_) {}
        if (entry.ownedMat) { try { m.material.dispose(); } catch (_) {} }
      }
      for (var h = 0; h < rec.hidden.length; h++) {
        var r = rec.hidden[h];
        if (r.mesh.material === r.clone) r.mesh.material = r.orig;
      }
      if (rec.hiddenVis) {
        for (var hv = 0; hv < rec.hiddenVis.length; hv++) {
          var rv = rec.hiddenVis[hv];
          rv.mesh.visible = rv.prev;
        }
      }
      try { if (rec.owner && rec.owner.userData) delete rec.owner.userData[rec.flag]; } catch (_) {}
      U.restored++;
    }
    records.length = 0;
  }

  function findShell() {
    try {
      var t = W.__tbox1261;
      if (t && t._shell && t._shell.name === 'tardis1261') return t._shell;
      if (typeof scene !== 'undefined' && scene && scene.getObjectByName) return scene.getObjectByName('tardis1261') || null;
    } catch (_) {}
    return null;
  }

  var capturedRig = null, capturedHelm = null;
  function hookObjAdd() {
    try {
      var T = W.THREE;
      if (!T || !T.Object3D || !T.Object3D.prototype || !T.Object3D.prototype.add) return false;
      if (T.Object3D.prototype.add.__p350Add) return true;
      var origAdd = T.Object3D.prototype.add;
      var wrappedAdd = function (obj) {
        var r = origAdd.apply(this, arguments);
        try {
          if (!isOff()) {
            for (var i = 0; i < arguments.length; i++) {
              var o = arguments[i];
              if (!o || !o.name) continue;
              if (o.name === 'glx_fp_viewmodel_333') capturedRig = o;
              else if (o.name === 'tardisCockpitHelm347') capturedHelm = o;
            }
          }
        } catch (_) {}
        return r;
      };
      wrappedAdd.__p350Add = 1;
      T.Object3D.prototype.add = wrappedAdd;
      U.addHooked = 1;
      return true;
    } catch (e) { if (!U.err) U.err = 'add:' + String(e); return false; }
  }
  hookObjAdd();

  function findObj(name) {
    if (name === 'glx_fp_viewmodel_333' && capturedRig) return capturedRig;
    if (name === 'tardisCockpitHelm347' && capturedHelm) return capturedHelm;
    try {
      if (typeof camera !== 'undefined' && camera && camera.getObjectByName) {
        var f1 = camera.getObjectByName(name);
        if (f1) return f1;
      }
      if (typeof scene !== 'undefined' && scene && scene.getObjectByName) {
        var f2 = scene.getObjectByName(name);
        if (f2) return f2;
      }
    } catch (_) {}
    return null;
  }

  function mergeCuffLate(armRoot) {
    var THREE = W.THREE;
    if (!THREE || !armRoot) return;
    for (var i = 0; i < armRoot.children.length; i++) {
      var ch = armRoot.children[i];
      if (!ch || (ch.name !== 'fpProps_cuffR' && ch.name !== 'fpProps_cuffL')) continue;
      if (ch.userData && ch.userData.__p350CuffDone) continue;
      ch.updateWorldMatrix(true, true);
      var buckets = new Map();
      collectDirectMeshes(ch, ch, buckets, true);
      var rec = { owner: ch, flag: '__p350CuffDone', merged: [], hidden: [] };
      var res = commitBuckets(THREE, buckets, rec, { name: 'glxPerf350Cuff', noCull: true, hideVis: true });
      ch.userData.__p350CuffDone = 1;
      records.push(rec);
      U.armMerged += res.created;
      U.armFrom += res.fromCnt;
      U.merged += res.created;
    }
  }

  function tryMergeAll(waitBracer) {
    var sh = findShell();
    if (sh && !sh.userData.__p350Done) mergeTardis(sh);
    var rig = findObj('glx_fp_viewmodel_333');
    if (rig) {
      var aR = rig.getObjectByName('vm333_armR');
      var aL = rig.getObjectByName('vm333_armL');
      if (aR) {
        if (!aR.userData.__p350ArmDone) mergeFpArm(aR, waitBracer);
        else mergeCuffLate(aR);
      }
      if (aL) {
        if (!aL.userData.__p350ArmDone) mergeFpArm(aL, waitBracer);
        else mergeCuffLate(aL);
      }
    }
    var helm = findObj('tardisCockpitHelm347');
    if (helm) {
      var cL = helm.getObjectByName('glx_tardis_armL_348');
      var cR = helm.getObjectByName('glx_tardis_armR_348');
      if (cL && !cL.userData.__p350CockpitDone) mergeCockpitArm(cL);
      if (cR && !cR.userData.__p350CockpitDone) mergeCockpitArm(cR);
    }
  }
  var tickN = 0;
  var iv = setInterval(function () {
    try {
      tickN++;
      if (isOff()) { if (records.length) restoreAll(); U.off = 1; U.on = 0; clearInterval(iv); return; }
      if (!U.addHooked) hookObjAdd();
      if (!U.renderHooked) hookRender();
      if (typeof started === 'undefined' || !started) return;
      paceDeepCave();
      tryMergeAll(tickN < 8);
      if (tickN > 1200) clearInterval(iv);
    } catch (e) { if (!U.err) U.err = 'tick:' + String(e); }
  }, 500);
  U.restore = restoreAll;
  U.mergeNow = function () { tryMergeAll(false); return true; };
})(typeof window !== 'undefined' ? window : this);
