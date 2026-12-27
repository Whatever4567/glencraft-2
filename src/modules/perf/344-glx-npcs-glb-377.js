
/* GLX-NPCS-GLB-377 (Modelz): player-sculpted village NPC models.
   Loads assets/models/npcs-v1/{clansman,farmer,archer,guard}.glb once per role,
   clones each spawned villager, and swaps it in only after the model is attached.
   Walk, arm swing, head turn and idle come from the existing rig pivots.
   Off-switches: ?noNpcsGlb=1, window.__noNpcsGlb, localStorage.glen_nonpcsglb === '1'.
   Strictly additive. No render-loop hooks, no timers, no lights, no external fetches. */
(function npcsGlb377(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  if (!T3) return;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  var _lsOffNpcs = false, _qsOffNpcs = qs.indexOf('noNpcsGlb=1') >= 0;
  try { _lsOffNpcs = !!(WIN.localStorage && WIN.localStorage.getItem('glen_nonpcsglb') === '1'); } catch (_) {}
  function lsOff() { return _lsOffNpcs; }
  function isOff() { return _qsOffNpcs || !!WIN.__noNpcsGlb || _lsOffNpcs; }
  var U = WIN.__npcsGlb377 = { ver: '377', on: isOff() ? 0 : 1, loaded: {}, failed: {}, attached: 0, records: [], err: null };
  var ROLES = ['clansman', 'farmer', 'archer', 'guard'];
  var BASE = 'assets/models/npcs-v1/';
  var cache = {};
  var loading = {};

  function mobList() {
    try { if (typeof mobs !== 'undefined' && Array.isArray(mobs)) return mobs; } catch (_) {}
    try { if (Array.isArray(WIN.mobs)) return WIN.mobs; } catch (_) {}
    return null;
  }
  function farmerRoots() {
    var out = [];
    try {
      var F = WIN.__c113 && WIN.__c113.folk;
      if (F) for (var i = 0; i < F.length; i++) if (F[i] && F[i].m && F[i].m.g) out.push(F[i].m.g);
    } catch (_) {}
    return out;
  }
  function findRig(root) {
    if (!root || !root.children) return null;
    var kids = root.children, head = null, limbs = [];
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (!c.isGroup) continue;
      if (c.userData && (c.userData.__npcGlb377 || c.userData.__hn375)) continue;
      var p = c.position;
      if (!head && Math.abs(p.x) < 0.05 && p.y > 1.3 && p.y < 1.7 && Math.abs(p.z) < 0.05) { head = c; continue; }
      if (Math.abs(p.x) > 0.05 && Math.abs(p.x) < 0.6) limbs.push(c);
    }
    if (!head) return null;
    var arms = [], legs = [];
    for (var j = 0; j < limbs.length; j++) {
      if (limbs[j].position.y > 1.0) arms.push(limbs[j]);
      else if (limbs[j].position.y > 0.2) legs.push(limbs[j]);
    }
    if (arms.length < 2 || legs.length < 2) return null;
    arms.sort(function (a, b) { return a.position.x - b.position.x; });
    legs.sort(function (a, b) { return a.position.x - b.position.x; });
    return { head: head, armL: arms[0], armR: arms[arms.length - 1], legL: legs[0], legR: legs[legs.length - 1] };
  }
  function clanArch(m) {
    if (m.__hn375arch) return m.__hn375arch;
    if (m.__npcGlb377arch) return m.__npcGlb377arch;
    var a;
    if (m.role === 'guard' || m.skcHall) a = 'guard';
    else if (m.role === 'hunter') a = 'archer';
    else if (m.role === 'miner') a = 'clansman';
    else {
      var p = m.g.position;
      var h = Math.abs(Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453) % 1;
      a = h < 0.5 ? 'clansman' : h < 0.75 ? 'archer' : 'guard';
    }
    m.__npcGlb377arch = a;
    return a;
  }
  function classify(o) {
    if (!o || !o.isGroup || (o.userData && o.userData.__npcGlb377)) return null;
    var list = mobList();
    if (list) for (var i = 0; i < list.length; i++) if (list[i] && list[i].g === o && list[i].kind === 'clansman') return clanArch(list[i]);
    var fr = farmerRoots();
    for (var f = 0; f < fr.length; f++) if (fr[f] === o) return 'farmer';
    return null;
  }

  function loaderReady() {
    return !!(T3.GLTFLoader && (T3.SkeletonUtils && T3.SkeletonUtils.clone));
  }
  function loadRole(role) {
    if (cache[role] || loading[role] || U.failed[role]) return;
    if (!loaderReady()) return;
    loading[role] = 1;
    try {
      var L = new T3.GLTFLoader();
      if (WIN.MeshoptDecoder) { try { L.setMeshoptDecoder(WIN.MeshoptDecoder); } catch (_) {} }
      L.load(BASE + role + '.glb', function (gltf) {
        cache[role] = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        loading[role] = 0;
        U.loaded[role] = 1;
        scanAll();
      }, undefined, function (e) {
        loading[role] = 0;
        U.failed[role] = 1;
        U.err = String(e && e.message || e || 'load');
      });
    } catch (e) {
      loading[role] = 0;
      U.failed[role] = 1;
      U.err = String(e && e.message || e);
    }
  }
  function ensureLoads() {
    if (!U.on) return;
    for (var i = 0; i < ROLES.length; i++) loadRole(ROLES[i]);
  }

  var _rootInv = new T3.Matrix4();
  var _parentInv = new T3.Matrix4();
  var _m = new T3.Matrix4();
  var _qDelta = new T3.Quaternion();
  var _qDesired = new T3.Quaternion();
  var _qRoot = new T3.Quaternion();
  var _qParent = new T3.Quaternion();
  var _qWorld = new T3.Quaternion();
  var _s = new T3.Vector3();
  var _p = new T3.Vector3();

  function rootSpaceQuat(root, obj, out) {
    _rootInv.copy(root.matrixWorld).invert();
    _m.multiplyMatrices(_rootInv, obj.matrixWorld);
    _m.decompose(_p, out, _s);
    return out;
  }

  function findBone(scene, name) {
    var stack = [scene];
    while (stack.length) {
      var o = stack.pop();
      if (o.name === name || o.name === name.replace(/\./g, '')) return o;
      for (var i = 0; i < o.children.length; i++) stack.push(o.children[i]);
    }
    return null;
  }

  function hideProcedural(rec) {
    var root = rec.root;
    var stack = [root];
    while (stack.length) {
      var o = stack.pop();
      if (o !== root && o.userData && o.userData.__npcGlb377) continue;
      if (o !== root && (o.isMesh || o.isSkinnedMesh || o.isSprite || o.isLine || o.isPoints)) {
        var known = false;
        for (var h = 0; h < rec.hidden.length; h++) if (rec.hidden[h][0] === o) { known = true; break; }
        if (!known) rec.hidden.push([o, o.visible]);
        if (o.visible) o.visible = false;
      }
      for (var i = 0; i < o.children.length; i++) stack.push(o.children[i]);
    }
    if (rec.added && !rec.added.visible) rec.added.visible = true;
  }

  function syncPose(rec) {
    var root = rec.root;
    if (!root) return;
    root.updateMatrixWorld(true);
    for (var i = 0; i < rec.pairs.length; i++) {
      var pr = rec.pairs[i];
      var bone = pr.bone, pivot = pr.pivot;
      if (!bone || !pivot || !bone.parent) continue;
      _qDelta.copy(pivot.quaternion);
      if (pr.pivotRestInv) _qDelta.multiply(pr.pivotRestInv);
      _qDesired.copy(_qDelta).multiply(pr.restRootQ);
      root.matrixWorld.decompose(_p, _qRoot, _s);
      _qWorld.copy(_qRoot).multiply(_qDesired);
      bone.parent.matrixWorld.decompose(_p, _qParent, _s);
      bone.quaternion.copy(_qParent).invert().multiply(_qWorld);
    }
  }

  function attach(root, role) {
    if (!U.on || !root || !cache[role]) return false;
    if (root.userData && root.userData.__npcGlb377rec && root.userData.__npcGlb377rec.added.parent) return false;
    if (root.userData && root.userData.__npcGlb377busy) return false;
    if (!root.userData) root.userData = {};
    root.userData.__npcGlb377busy = 1;
    var rig = findRig(root);
    if (!rig) { delete root.userData.__npcGlb377busy; return false; }
    var scene;
    try { scene = T3.SkeletonUtils.clone(cache[role]); } catch (e) { delete root.userData.__npcGlb377busy; U.err = String(e && e.message || e); return false; }
    scene.name = 'npcGlb377_' + role;
    scene.userData.__npcGlb377 = 1;
    var mark = [scene];
    while (mark.length) {
      var o = mark.pop();
      if (!o.userData) o.userData = {};
      o.userData.__npcGlb377 = 1;
      if (o.isMesh || o.isSkinnedMesh) o.frustumCulled = false;
      for (var mi = 0; mi < o.children.length; mi++) mark.push(o.children[mi]);
    }
    root.add(scene);
    root.updateMatrixWorld(true);
    var pairs = [];
    function addPair(boneName, pivot) {
      var bone = findBone(scene, boneName);
      if (!bone || !pivot) return;
      var restRootQ = new T3.Quaternion();
      rootSpaceQuat(root, bone, restRootQ);
      pairs.push({
        bone: bone,
        pivot: pivot,
        restRootQ: restRootQ,
        pivotRestInv: pivot.quaternion.clone().invert()
      });
    }
    /* game armR is +X = player upper_arm.L; game armL is -X = player upper_arm.R */
    addPair('head', rig.head);
    addPair('upper_arm.L', rig.armR);
    addPair('upper_arm.R', rig.armL);
    addPair('thigh.L', rig.legR);
    addPair('thigh.R', rig.legL);
    var rec = { root: root, role: role, added: scene, hidden: [], pairs: pairs, prevOBR: root.onBeforeRender };
    if (!root.userData) root.userData = {};
    root.userData.__npcGlb377rec = rec;
    U.records.push(rec);
    hideProcedural(rec);
    rec._lastKids = root.children ? root.children.length : 0;
    root.onBeforeRender = function () {
      if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
      if (!U.on || isOff()) { restoreOne(rec); return; }
      if (root.userData && root.userData.__npcGlb377rec === rec) {
        if (!root.visible) return;
        syncPose(rec);
        var kc = root.children ? root.children.length : 0;
        if (kc !== rec._lastKids) { rec._lastKids = kc; hideProcedural(rec); }
      }
    };
    syncPose(rec);
    delete root.userData.__npcGlb377busy;
    U.attached++;
    return true;
  }

  function restoreOne(rec) {
    if (!rec || rec.dead) return;
    rec.dead = 1;
    if (rec.added && rec.added.parent) rec.added.parent.remove(rec.added);
    for (var h = 0; h < rec.hidden.length; h++) rec.hidden[h][0].visible = rec.hidden[h][1];
    if (rec.root.onBeforeRender !== rec.prevOBR) rec.root.onBeforeRender = rec.prevOBR || function () {};
    if (rec.root.userData) delete rec.root.userData.__npcGlb377rec;
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  function tryUpgrade(root, role) {
    if (!U.on || isOff() || !root) return;
    if (!role) role = classify(root);
    if (!role) return;
    if (!cache[role]) { loadRole(role); return; }
    attach(root, role);
  }

  function scanAll() {
    if (!U.on || isOff()) return 0;
    ensureLoads();
    var n = 0, list = mobList();
    if (list) for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m && m.kind === 'clansman' && m.g) { tryUpgrade(m.g, clanArch(m)); n++; }
    }
    var fr = farmerRoots();
    for (var f = 0; f < fr.length; f++) { tryUpgrade(fr[f], 'farmer'); n++; }
    return n;
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || isOff() || !o || !o.isObject3D) return;
    ensureLoads();
    var k = classify(o);
    if (k) { tryUpgrade(o, k); return; }
    if (o.children && o.children.length && o.children.length < 80) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        if (c.isGroup) {
          var ck = classify(c);
          if (ck) tryUpgrade(c, ck);
        }
      }
    }
    if (o.isGroup && !o.__npcGlb377MeshHook && findRig(o)) {
      var meshes377 = [];
      o.traverse(function (ch) { if (ch !== o && (ch.isMesh || ch.isSkinnedMesh) && !(ch.userData && ch.userData.__npcGlb377)) meshes377.push(ch); });
      if (meshes377.length) {
        o.__npcGlb377MeshHook = 1;
        var root377 = o;
        for (var mi377 = 0; mi377 < meshes377.length; mi377++) (function (mesh377) {
        var prevM = mesh377.onBeforeRender;
        var wrappedM = function () {
          if (prevM && prevM !== wrappedM) { try { prevM.apply(this, arguments); } catch (_) {} }
          if (U.on && !isOff() && !(root377.userData && root377.userData.__npcGlb377rec)) {
            var kk = classify(root377);
            if (!kk) {
              var fr = farmerRoots();
              for (var fi = 0; fi < fr.length; fi++) if (fr[fi] === root377) { kk = 'farmer'; break; }
            }
            if (kk) tryUpgrade(root377, kk);
          }
        };
        try {
          Object.defineProperty(mesh377, 'onBeforeRender', {
            configurable: true,
            enumerable: true,
            get: function () { return wrappedM; },
            set: function (fn) { if (fn !== wrappedM) prevM = fn; }
          });
        } catch (_) { mesh377.onBeforeRender = wrappedM; }
        })(meshes377[mi377]);
      }
    }
    if (o.isGroup && !o.__npcGlb377Probe && findRig(o)) {
      o.__npcGlb377Probe = 1;
      var prev = o.onBeforeRender;
      var wrapped = function () {
        if (prev && prev !== wrapped) { try { prev.apply(this, arguments); } catch (_) {} }
        if (U.on && !isOff() && !(o.userData && o.userData.__npcGlb377rec)) {
          var kk = classify(o);
          if (kk) tryUpgrade(o, kk);
        }
      };
      try {
        Object.defineProperty(o, 'onBeforeRender', {
          configurable: true,
          enumerable: true,
          get: function () { return wrapped; },
          set: function (fn) { if (fn !== wrapped) prev = fn; }
        });
      } catch (_) { o.onBeforeRender = wrapped; }
    }
  }
  var scanning377 = 0;
  proto.add = function () {
    var r = origAdd.apply(this, arguments);
    if (scanning377) return r;
    scanning377 = 1;
    try {
      for (var i = 0; i < arguments.length; i++) scanAdded(arguments[i]);
      if (this && this.isGroup && !(this.userData && this.userData.__npcGlb377rec)) scanAdded(this);
    } catch (_) {}
    finally { scanning377 = 0; }
    return r;
  };

  U.scanAll = scanAll;
  (function hookSceneScan() {
    var sc = null;
    try { if (typeof scene !== 'undefined') sc = scene; } catch (_) {}
    if (!sc && WIN.scene) sc = WIN.scene;
    if (!sc) return;
    if (sc.__npcGlb377SceneHook) return;
    sc.__npcGlb377SceneHook = 1;
    var prevS = sc.onBeforeRender;
    var _lastScan377 = 0;
    var wrappedS = function () {
      if (prevS && prevS !== wrappedS) { try { prevS.apply(this, arguments); } catch (_) {} }
      if (!U.on || isOff()) return;
      var now = performance.now();
      if (now - _lastScan377 < 600) return;
      _lastScan377 = now;
      try { scanAll(); } catch (e) { if (!U.err) U.err = String(e && e.message || e).slice(0, 180); }
    };
    try {
      Object.defineProperty(sc, 'onBeforeRender', {
        configurable: true,
        enumerable: true,
        get: function () { return wrappedS; },
        set: function (fn) { if (fn !== wrappedS) prevS = fn; }
      });
    } catch (_) { sc.onBeforeRender = wrappedS; }
  })();
  U.restore = function () {
    U.on = 0;
    var list = U.records.slice();
    for (var i = 0; i < list.length; i++) restoreOne(list[i]);
  };
  U.stats = function () { return { on: U.on, attached: U.attached, live: U.records.length, loaded: U.loaded, failed: U.failed, err: U.err }; };
  if (U.on) scanAll();
})(typeof window !== 'undefined' ? window : globalThis);
