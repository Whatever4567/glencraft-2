
/* Bugz mob lag pass: distance + view culling for mob roots, re-enable per-mesh view culling on mob sculpts,
   cached ground height for roaming wildlife, wild beasts kept rare and only in the pine wood,
   common farm animals kept, small creatures placed beside trees. */
(function (WIN) {
  'use strict';
  if (WIN.__mobLag391) return;
  var U = WIN.__mobLag391 = { ver: 1, hidden: 0, culledMeshes: 0, wildRemoved: 0, treePlaced: 0, frames: 0, err: null };
  var BEAST = { red_deer: 1, wild_boar: 1, giant_irish_elk: 1, aurochs: 1, brown_bear: 1, eurasian_lynx: 1, scottish_wildcat: 1, wolf: 1, deer: 1, stag: 1, elk: 1, bull: 1, highland_bull: 1, woolly_mammoth: 1, woolly_rhino: 1 };
  var TREE_KINDS = { haggis: 1 };
  var frustum = null, proj = null, sph = null;

  function phone() {
    try { return (typeof QUALITY !== 'undefined' && QUALITY === 'phone') || (typeof touchMode !== 'undefined' && !!touchMode) || (WIN.matchMedia && WIN.matchMedia('(pointer: coarse)').matches); } catch (_) { return true; }
  }
  function noMobs() { try { return typeof SET !== 'undefined' && SET && !!SET.noMobs; } catch (_) { return false; } }
  function regionAt(x, z) {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(Math.floor(x), Math.floor(z)) || ''); } catch (_) {}
    return '';
  }
  function inPine(x, z) { return regionAt(x, z) === 'scots_pine'; }

  /* ---------- wild beasts: rare, pine wood only ---------- */
  function beastCount() {
    var n = 0;
    try { var sw = WIN.__scottishWildlife335; if (sw && sw.active) for (var i = 0; i < sw.active.length; i++) if (sw.active[i] && BEAST[sw.active[i].kind]) n++; } catch (_) {}
    try { if (typeof mobs !== 'undefined') for (var j = 0; j < mobs.length; j++) if (mobs[j] && BEAST[mobs[j].kind]) n++; } catch (_) {}
    return n;
  }
  function beastAllowed(kind, x, z) {
    if (!BEAST[kind]) return true;
    if (!inPine(x, z)) return false;
    if (beastCount() >= (phone() ? 2 : 3)) return false;
    return Math.random() < 0.35;
  }
  function hookWildlife() {
    try {
      var sw = WIN.__scottishWildlife335;
      if (!sw || typeof sw.spawn !== 'function' || sw.spawn.__mobLag391) return;
      var orig = sw.spawn;
      var w = function (kind, x, z) {
        try { var az = arguments.length >= 4 ? arguments[3] : arguments[2]; if (!beastAllowed(kind, +arguments[1] || 0, +az || 0)) return null; } catch (_) {}
        return orig.apply(this, arguments);
      };
      w.__mobLag391 = 1;
      sw.spawn = w;
    } catch (e) { U.err = String(e); }
  }
  function pruneWild() {
    try {
      var sw = WIN.__scottishWildlife335;
      if (!sw || !sw.active) return;
      var kept = 0, capB = phone() ? 2 : 3;
      for (var i = sw.active.length - 1; i >= 0; i--) {
        var rec = sw.active[i];
        if (!rec || !BEAST[rec.kind] || !rec.group) continue;
        var p = rec.group.position;
        var ok = inPine(p.x, p.z) && kept < capB;
        if (ok) { kept++; continue; }
        if (rec.group.parent) rec.group.parent.remove(rec.group);
        sw.active.splice(i, 1);
        U.wildRemoved++;
      }
    } catch (e) { U.err = String(e); }
    try {
      if (typeof mobs === 'undefined' || typeof removeMob !== 'function') return;
      var kept2 = 0, cap2 = phone() ? 2 : 3;
      for (var k = mobs.length - 1; k >= 0; k--) {
        var a = mobs[k];
        if (!a || !a.g || !BEAST[a.kind] || a.tamed || a.boss || a.yewBoss) continue;
        var q = a.g.position;
        if (inPine(q.x, q.z) && kept2 < cap2) { kept2++; continue; }
        try { removeMob(a); U.wildRemoved++; } catch (_) {}
      }
    } catch (e) { U.err = String(e); }
  }

  /* ---------- small creatures beside trees ---------- */
  function isLog(x, y, z) { try { var b = getB(x, y, z); return !!(typeof LOGGY !== 'undefined' && LOGGY[b]); } catch (_) { return false; } }
  function nearTree(x, y, z, rad) {
    var ix = Math.floor(x), iz = Math.floor(z), iy = Math.floor(y);
    for (var dx = -rad; dx <= rad; dx++) for (var dz = -rad; dz <= rad; dz++) for (var dy = -1; dy <= 3; dy++) if (isLog(ix + dx, iy + dy, iz + dz)) return true;
    return false;
  }
  function treeSpotNear(px, pz) {
    for (var t = 0; t < 36; t++) {
      var ang = Math.random() * 6.2832, r = 8 + Math.random() * 22;
      var x = Math.floor(px + Math.sin(ang) * r), z = Math.floor(pz + Math.cos(ang) * r);
      var top;
      try { top = groundTop(x, z); } catch (_) { continue; }
      if (!(top > SEA)) continue;
      if (!nearTree(x, top + 1, z, 3)) continue;
      try { if (solid(x, top + 1, z) || solid(x, top + 2, z)) continue; } catch (_) { continue; }
      return [x + 0.5, top + 1, z + 0.5];
    }
    return null;
  }
  function placeByTree(a) {
    try {
      if (!a || !a.g || !TREE_KINDS[a.kind] || typeof P === 'undefined') return;
      var p = a.g.position;
      if (nearTree(p.x, p.y, p.z, 4)) return;
      var s = treeSpotNear(P.x, P.z);
      if (s) { p.set(s[0], s[1], s[2]); U.treePlaced++; }
    } catch (e) { U.err = String(e); }
  }
  function hookSpawnMob() {
    try {
      if (typeof spawnMob !== 'function' || spawnMob.__mobLag391) return;
      var orig = spawnMob;
      var w = function (kind) {
        var r = orig.apply(this, arguments);
        if (r && TREE_KINDS[kind]) placeByTree(r);
        if (r && BEAST[kind] && r.g && !r.tamed) {
          var q = r.g.position;
          if (!inPine(q.x, q.z)) { try { removeMob(r); U.wildRemoved++; } catch (_) {} return null; }
        }
        return r;
      };
      w.__mobLag391 = 1;
      try { spawnMob = w; } catch (_) {}
      try { WIN.spawnMob = w; } catch (_) {}
    } catch (e) { U.err = String(e); }
  }

  /* ---------- cached ground height for roaming wildlife ---------- */
  function hookGround() {
    try {
      if (typeof groundTop !== 'function' || groundTop.__mobLag391) return;
      var orig = groundTop;
      var cache = new Map();
      var w = function (x, z) {
        var ix = Math.floor(x), iz = Math.floor(z);
        var key = ix * 100000 + iz;
        var now = performance.now();
        var hit = cache.get(key);
        if (hit && now - hit.t < 1500) return hit.y;
        var y = orig.apply(this, arguments);
        if (cache.size > 4000) cache.clear();
        cache.set(key, { y: y, t: now });
        return y;
      };
      w.__mobLag391 = 1;
      // Only cache if nothing else depends on instant block edits under mobs; edits invalidate within 1.5s.
      groundTop = w;
    } catch (e) { U.err = String(e); }
  }

  /* ---------- distance + view culling ---------- */
  var seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  function enableMeshCull(root) {
    if (!root || (seen && seen.has(root))) return;
    if (seen) seen.add(root);
    root.traverse(function (o) {
      if ((o.isMesh || o.isSkinnedMesh) && o.frustumCulled === false) {
        // skinned bounds can be stale; only re-enable for plain meshes
        if (!o.isSkinnedMesh) { o.frustumCulled = true; U.culledMeshes++; }
      }
    });
  }
  function roots(out) {
    try { if (typeof mobs !== 'undefined' && mobs) for (var i = 0; i < mobs.length; i++) { var a = mobs[i]; if (a && a.g) { a.g.__ml391Kind = a.kind; out.push(a.g); } } } catch (_) {}
    try { var sw = WIN.__scottishWildlife335; if (sw && sw.active) for (var j = 0; j < sw.active.length; j++) { var r = sw.active[j]; var g = r && (r.group || r.g); if (g) out.push(g); } } catch (_) {}
    return out;
  }
  var list = [];
  var heavy = [];
  function capHeavy(arr) {
    if (!phone()) return;
    var mh = U._dynMaxHeavy || 2;
    var caps = { clansman: mh, treeman: mh };
    for (var kind in caps) {
      heavy.length = 0;
      for (var i = 0; i < arr.length; i++) {
        var g = arr[i];
        if (g.__ml391Kind !== kind || !g.visible) continue;
        var dx = g.position.x - P.x, dz = g.position.z - P.z;
        heavy.push([dx * dx + dz * dz, g]);
      }
      if (heavy.length <= caps[kind]) continue;
      heavy.sort(function (a, b) { return a[0] - b[0]; });
      for (var j = caps[kind]; j < heavy.length; j++) {
        var gg = heavy[j][1];
        gg.visible = false;
        gg.__ml391Hid = 1;
        U.capped = (U.capped || 0) + 1;
      }
    }
  }
  function govern(cam) {
    try {
      if (!cam || typeof P === 'undefined' || !P) return;
      if (typeof started !== 'undefined' && !started) return;
      if (noMobs()) return;
      var T3 = WIN.THREE;
      if (!T3) return;
      if (!frustum) { frustum = new T3.Frustum(); proj = new T3.Matrix4(); sph = new T3.Sphere(); }
      cam.updateMatrixWorld();
      proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      frustum.setFromProjectionMatrix(proj);
      var ph = phone();
      var baseHide = (ph && U._dynHideD) ? U._dynHideD : (ph ? 44 : 72);
      var hideD = baseHide, showD = Math.max(18, baseHide - 4);
      list.length = 0;
      roots(list);
      U.frames++;
      for (var i = 0; i < list.length; i++) {
        var g = list[i];
        var dx = g.position.x - P.x, dz = g.position.z - P.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        var far = g.__ml391Far ? d > showD : d > hideD;
        g.__ml391Far = far;
        var hide = far;
        if (!hide) {
          sph.center.set(g.position.x, g.position.y + 1.2, g.position.z);
          sph.radius = 6;
          if (!frustum.intersectsSphere(sph)) hide = true;
        }
        if (hide) {
          if (g.visible) { g.visible = false; g.__ml391Hid = 1; U.hidden++; }
        } else if (g.__ml391Hid) {
          g.__ml391Hid = 0;
          g.visible = true;
        }
        if (!hide && (U.frames & 31) === 0) enableMeshCull(g);
      }
      capHeavy(list);
    } catch (e) { U.err = String(e); }
  }
  function hookRender() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      if (renderer.render.__mobLag391) { renderer.__mobLag391Installed = 1; return; }
      /* Root lag fix: see glx-foliage-bend-394. Install the governor wrapper once per renderer, never re-stack it. */
      if (renderer.__mobLag391Installed) return;
      var orig = renderer.render;
      var w = function (sc, cam) {
        try { if (typeof scene !== 'undefined' && sc === scene && typeof camera !== 'undefined' && cam === camera) govern(cam); } catch (_) {}
        return orig.apply(this, arguments);
      };
      w.__mobLag391 = 1;
      renderer.render = w;
      renderer.__mobLag391Installed = 1;
    } catch (e) { U.err = String(e); }
  }

  /* Merge static sibling meshes under the same rigid parent, baking local matrices. Animated pivots stay separate. */
  function attrKey(g) {
    var ks = Object.keys(g.attributes).sort();
    var out = [];
    for (var i = 0; i < ks.length; i++) {
      var a = g.attributes[ks[i]];
      out.push(ks[i] + ':' + a.itemSize + ':' + (a.normalized ? 1 : 0));
    }
    return out.join('|');
  }
  function mergeable(o) {
    if (!o || !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return false;
    if (!o.visible || o.children.length) return false;
    if (!o.geometry || !o.geometry.isBufferGeometry || !o.geometry.attributes.position) return false;
    if (Array.isArray(o.material) || !o.material) return false;
    if (o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) return false;
    if (o.onBeforeRender && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender && o.onBeforeRender.name !== '') return false;
    if (o.customDepthMaterial || o.customDistanceMaterial) return false;
    return true;
  }
  function bake(mesh, parent) {
    mesh.updateMatrix();
    var g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    var m = mesh.matrix.clone();
    if (mesh !== parent) {
      /* mesh is direct child; its matrix is relative to parent */
    }
    g.applyMatrix4(m);
    return g;
  }
  function mergeParent(node) {
    var groups = [];
    var kids = node.children;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (!mergeable(c) || c.userData.__ml392merged) continue;
      var key = c.material.uuid + '|' + attrKey(c.geometry) + '|' + (c.renderOrder || 0) + '|' + (c.castShadow ? 1 : 0);
      var slot = null;
      for (var s = 0; s < groups.length; s++) if (groups[s].key === key) { slot = groups[s]; break; }
      if (!slot) { slot = { key: key, list: [] }; groups.push(slot); }
      slot.list.push(c);
    }
    for (var gi = 0; gi < groups.length; gi++) {
      var listm = groups[gi].list;
      if (listm.length < 2) continue;
      var geos = [];
      var total = 0;
      for (var k = 0; k < listm.length; k++) {
        var bg = bake(listm[k], node);
        geos.push(bg);
        total += bg.attributes.position.count;
      }
      var names = Object.keys(geos[0].attributes);
      var merged = new THREE.BufferGeometry();
      for (var ni = 0; ni < names.length; ni++) {
        var nm = names[ni];
        var src0 = geos[0].attributes[nm];
        var arr = new src0.array.constructor(total * src0.itemSize);
        var off = 0;
        var ok = true;
        for (var q = 0; q < geos.length; q++) {
          var at = geos[q].attributes[nm];
          if (!at) { ok = false; break; }
          arr.set(at.array, off);
          off += at.array.length;
        }
        if (!ok) { merged = null; break; }
        merged.setAttribute(nm, new THREE.BufferAttribute(arr, src0.itemSize, src0.normalized));
      }
      if (!merged) continue;
      var mm = new THREE.Mesh(merged, listm[0].material);
      mm.name = 'ml392_merged';
      mm.userData.__ml392merged = 1;
      try { var su = listm[0].userData || {}; for (var uk in su) if (uk !== '__ml392merged') mm.userData[uk] = su[uk]; } catch (_) {}
      mm.layers.mask = listm[0].layers.mask;
      mm.frustumCulled = true;
      mm.castShadow = listm[0].castShadow;
      mm.receiveShadow = listm[0].receiveShadow;
      mm.renderOrder = listm[0].renderOrder;
      for (var h = 0; h < listm.length; h++) {
        listm[h].visible = false;
        listm[h].userData.__ml392hidden = 1;
      }
      node.add(mm);
      U.mergedFrom = (U.mergedFrom || 0) + listm.length;
      U.mergedTo = (U.mergedTo || 0) + 1;
    }
  }
  function mergeRoot(root) {
    if (!root) return;
    var nodes = [];
    root.traverse(function (o) { nodes.push(o); });
    for (var i = 0; i < nodes.length; i++) mergeParent(nodes[i]);
    root.userData.__ml392done = 1;
  }
  function mergeAll() {
    try {
      if (typeof started !== 'undefined' && !started) return;
      if (noMobs()) return;
      var pg = WIN.__perfGov394;
      if (pg && pg.isMoving && pg.isMoving()) return;
      var arr = [];
      roots(arr);
      var t0 = performance.now();
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].userData && arr[i].userData.__ml392done) continue;
        mergeRoot(arr[i]);
        if (performance.now() - t0 > 2.5) break;
      }
    } catch (e) { U.err = String(e); }
  }

  function maintain() {
    hookWildlife(); hookSpawnMob(); hookRender(); pruneWild(); mergeAll();
  }
  setInterval(maintain, 1000);
  maintain();
  U.beastAllowed = beastAllowed;
  U.govern = govern;
  U.setLimits = function (hideD, maxHeavy) {
    U._dynHideD = hideD;
    U._dynMaxHeavy = maxHeavy;
  };
})(window);
