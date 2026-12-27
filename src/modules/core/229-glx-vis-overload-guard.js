
/* ===================== GLX-VIS-OVERLOAD-GUARD v2 (Visualz): Exact GPU Orphan Geometry, InstancedMesh & Texture Reclaimer =====================
   Problem on 1.2.348: When players teleport across the island or roam through biomes, despawned wildlife (finishBag / buildWildlife),
   baked mob skins, and merged prop geometries are removed from scene without calling .dispose(). Because Three.js only frees WebGL
   buffers when .dispose() fires, renderer.info.memory.geometries and live WebGLBuffer counts climb monotonically across teleports.
   Fix (purely additive, zero old code changed):
   - Hooks THREE.BufferGeometry, THREE.InstancedMesh, and THREE.Texture addEventListener('dispose', ...) & dispose() so we track the
     EXACT set of GPU-uploaded resources currently held by Three.js (zero false positives).
   - After teleports (>80 blocks horizontal or >35 vertical) and on a light periodic timer (12s), walks scene, vmScene, chunkObjs,
     and overlay scenes to collect reachable geometries, instanced meshes, and textures.
   - Calls .dispose() on GPU-uploaded resources that are no longer reachable in any active scene graph (safe even for cached JS
     geometries: Three.js .dispose() frees only WebGL buffers while keeping JS attribute arrays intact for seamless re-upload if reused).
   - Off-switches: ?noVisOverloadGuard=1 | window.__noVisOverloadGuard = true | localStorage.glen_vis_overload_guard === 'off'
   - Castles, original block textures, and GAME_VERSION untouched.
   - QA: window.__visOverloadGuard ============================================================================================================= */
(function glxVisOverloadGuard(WIN) {
  'use strict';
  if (!WIN) return;

  var U = WIN.__visOverloadGuard = {
    ver: 'vis-og-2',
    on: 1,
    sweeps: 0,
    tpSweeps: 0,
    geoFreed: 0,
    imFreed: 0,
    texFreed: 0,
    trackedGeo: 0,
    trackedIM: 0,
    trackedTex: 0,
    lastMs: 0,
    err: null,
    sweepNow: null
  };

  function isOff() {
    try { if (WIN.__noVisOverloadGuard) return true; } catch (_) {}
    try {
      var q = new URLSearchParams(WIN.location && WIN.location.search || '');
      var v = q.get('noVisOverloadGuard') || q.get('novisoverloadguard');
      if (v && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_vis_overload_guard') === 'off') return true;
    } catch (_) {}
    return false;
  }

  if (isOff()) { U.on = 0; return; }

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }

  var gpuGeos = new Map();
  var gpuIMs = new Map();
  var gpuTexs = new Map();

  function installHooks() {
    var T3 = WIN.THREE;
    if (!T3) return false;
    try {
      if (T3.BufferGeometry && T3.BufferGeometry.prototype && !T3.BufferGeometry.prototype.__vzOg2) {
        var BGP = T3.BufferGeometry.prototype;
        BGP.__vzOg2 = 1;
        var oBGAdd = BGP.addEventListener;
        var oBGDisp = BGP.dispose;
        BGP.addEventListener = function (type, fn) {
          if (type === 'dispose' && !gpuGeos.has(this)) {
            gpuGeos.set(this, { seenAt: performance.now(), miss: 0 });
          }
          return oBGAdd.apply(this, arguments);
        };
        BGP.dispose = function () {
          gpuGeos.delete(this);
          return oBGDisp.apply(this, arguments);
        };
      }

      if (T3.InstancedMesh && T3.InstancedMesh.prototype && !T3.InstancedMesh.prototype.__vzOg2) {
        var IMP = T3.InstancedMesh.prototype;
        IMP.__vzOg2 = 1;
        var oIMAdd = IMP.addEventListener;
        var oIMDisp = IMP.dispose;
        IMP.addEventListener = function (type, fn) {
          if (type === 'dispose' && !gpuIMs.has(this)) {
            gpuIMs.set(this, { seenAt: performance.now(), miss: 0 });
          }
          return oIMAdd.apply(this, arguments);
        };
        IMP.dispose = function () {
          gpuIMs.delete(this);
          return oIMDisp.apply(this, arguments);
        };
      }

      if (T3.Texture && T3.Texture.prototype && !T3.Texture.prototype.__vzOg2) {
        var TXP = T3.Texture.prototype;
        TXP.__vzOg2 = 1;
        var oTXAdd = TXP.addEventListener;
        var oTXDisp = TXP.dispose;
        TXP.addEventListener = function (type, fn) {
          if (type === 'dispose' && !gpuTexs.has(this)) {
            if (!this.isRenderTargetTexture && !this.isFramebufferTexture && !this.isDepthTexture &&
                !this.isCubeTexture && !this.isCompressedTexture && !this.isVideoTexture && this.image) {
              gpuTexs.set(this, { seenAt: performance.now(), miss: 0 });
            }
          }
          return oTXAdd.apply(this, arguments);
        };
        TXP.dispose = function () {
          gpuTexs.delete(this);
          return oTXDisp.apply(this, arguments);
        };
      }
      return true;
    } catch (e) {
      ERR('hooks', e);
      return false;
    }
  }

  function collectMaterialTextures(mat, reachTex) {
    if (!mat) return;
    if (Array.isArray(mat)) {
      for (var i = 0; i < mat.length; i++) collectMaterialTextures(mat[i], reachTex);
      return;
    }
    for (var k in mat) {
      var v = mat[k];
      if (v && v.isTexture) reachTex.add(v);
    }
    if (mat.uniforms) {
      for (var uk in mat.uniforms) {
        var uv = mat.uniforms[uk] && mat.uniforms[uk].value;
        if (!uv) continue;
        if (uv.isTexture) reachTex.add(uv);
        else if (Array.isArray(uv)) {
          for (var j = 0; j < uv.length; j++) {
            if (uv[j] && uv[j].isTexture) reachTex.add(uv[j]);
          }
        }
      }
    }
  }

  function walkRoot(root, reachGeo, reachIM, reachTex) {
    if (!root || typeof root.traverse !== 'function') return;
    if (root.background && root.background.isTexture) reachTex.add(root.background);
    if (root.environment && root.environment.isTexture) reachTex.add(root.environment);
    root.traverse(function (o) {
      if (!o) return;
      if (o.isInstancedMesh) reachIM.add(o);
      if (o.geometry) reachGeo.add(o.geometry);
      if (o.material) collectMaterialTextures(o.material, reachTex);
    });
  }

  function runSweep(isTeleport) {
    if (isOff()) { U.on = 0; return 0; }
    try {
      if (typeof started === 'undefined' || !started) return 0;
      if (typeof scene === 'undefined' || !scene) return 0;
      if (!gpuGeos.size && !gpuIMs.size && !gpuTexs.size) return 0;

      var t0 = performance.now();
      var reachGeo = new Set();
      var reachIM = new Set();
      var reachTex = new Set();

      walkRoot(scene, reachGeo, reachIM, reachTex);
      try { if (typeof vmScene !== 'undefined' && vmScene) walkRoot(vmScene, reachGeo, reachIM, reachTex); } catch (_) {}
      try {
        if (typeof chunkObjs !== 'undefined' && chunkObjs && typeof chunkObjs.forEach === 'function') {
          chunkObjs.forEach(function (g) { walkRoot(g, reachGeo, reachIM, reachTex); });
        }
      } catch (_) {}
      try { if (WIN.__rain1500 && WIN.__rain1500.ovScene) walkRoot(WIN.__rain1500.ovScene, reachGeo, reachIM, reachTex); } catch (_) {}

      var now = performance.now();
      var geoNeed = isTeleport ? 1 : 2;
      var geoGrace = isTeleport ? 1200 : 3000;
      var freed = 0;

      var dropGeos = [];
      gpuGeos.forEach(function (info, geo) {
        if (reachGeo.has(geo)) {
          info.miss = 0;
        } else {
          info.miss++;
          if (info.miss >= geoNeed && (now - info.seenAt) >= geoGrace) {
            dropGeos.push(geo);
          }
        }
      });
      for (var i = 0; i < dropGeos.length; i++) {
        try {
          dropGeos[i].dispose();
          U.geoFreed++;
          freed++;
        } catch (e) { ERR('geoDisp', e); }
      }

      var dropIMs = [];
      gpuIMs.forEach(function (info, im) {
        if (reachIM.has(im)) {
          info.miss = 0;
        } else {
          info.miss++;
          if (info.miss >= 2 && (now - info.seenAt) >= 2500) {
            dropIMs.push(im);
          }
        }
      });
      for (var j = 0; j < dropIMs.length; j++) {
        try {
          dropIMs[j].dispose();
          U.imFreed++;
          freed++;
        } catch (e) { ERR('imDisp', e); }
      }

      var dropTexs = [];
      gpuTexs.forEach(function (info, tex) {
        if (reachTex.has(tex)) {
          info.miss = 0;
        } else {
          info.miss++;
          if (info.miss >= 2 && (now - info.seenAt) >= 4500) {
            dropTexs.push(tex);
          }
        }
      });
      for (var k = 0; k < dropTexs.length; k++) {
        try {
          dropTexs[k].dispose();
          U.texFreed++;
          freed++;
        } catch (e) { ERR('texDisp', e); }
      }

      U.sweeps++;
      if (isTeleport) U.tpSweeps++;
      U.trackedGeo = gpuGeos.size;
      U.trackedIM = gpuIMs.size;
      U.trackedTex = gpuTexs.size;
      U.lastMs = +(performance.now() - t0).toFixed(2);
      return freed;
    } catch (e) {
      ERR('sweep', e);
      return 0;
    }
  }

  U.sweepNow = function () { return runSweep(true); };

  var hooked = installHooks();
  var lastX = NaN, lastY = NaN, lastZ = NaN;
  var lastPeriodic = 0;
  var tpTimer1 = 0, tpTimer2 = 0;

  setInterval(function () {
    if (isOff()) { U.on = 0; return; }
    if (!hooked) hooked = installHooks();
    try {
      if (typeof started === 'undefined' || !started) return;
      if (typeof paused !== 'undefined' && paused) return;
      if (typeof P === 'undefined' || !P) return;

      var now = performance.now();
      if (!isNaN(lastX)) {
        var dx = P.x - lastX, dy = P.y - lastY, dz = P.z - lastZ;
        var horiz = Math.hypot(dx, dz);
        if (horiz > 80 || Math.abs(dy) > 35) {
          if (tpTimer1) clearTimeout(tpTimer1);
          if (tpTimer2) clearTimeout(tpTimer2);
          tpTimer1 = setTimeout(function () { tpTimer1 = 0; runSweep(true); }, 1500);
          tpTimer2 = setTimeout(function () { tpTimer2 = 0; runSweep(true); }, 4200);
        }
      }
      lastX = P.x; lastY = P.y; lastZ = P.z;

      if (now - lastPeriodic >= 45000) {
        lastPeriodic = now;
        runSweep(false);
      }
    } catch (e) {
      ERR('tick', e);
    }
  }, 1200);
})(typeof window !== 'undefined' ? window : this);
