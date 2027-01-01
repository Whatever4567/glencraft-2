
/* GLX-TARDIS-PORTAL-362 (v1.2.367 Bugz seamless mobile fix):
   - Zero THREE.Scene.prototype.add monkey-patching (reads interior scene via __tardisDim347.getInteriorScene)
   - Zero per-frame scene.traverse() (uses renderer.state.buffers.stencil.setLocked(true) + cached blockers)
   - Zero per-frame allocations, lazy activation only within RANGE (24m) or when inside
   - Seamless bidirectional threshold walk-in / walk-out preserving position, yaw, pitch & velocity
   Off: ?noTardisPortal362=1 | window.__noTardisPortal362 | localStorage.glen_notardisportal362 = '1' */
(function glxTardisPortal362(WIN) {
  'use strict';
  if (!WIN || WIN.__tardisPortal362) return;
  function isOff() {
    try { if (WIN.__noTardisPortal362) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noTardisPortal362');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notardisportal362') === '1') return true; } catch (_) {}
    return false;
  }

  var S362 = WIN.__tardisPortal362 = {
    v: 367, on: 0, off: 0, technique: 'none', stencilBits: -1, hooked: 0,
    portalPasses: 0, crossIn: 0, crossOut: 0, autoOpens: 0, interiorFound: 0,
    lastSkip: '', err: null
  };
  if (isOff()) { S362.off = 1; return; }
  S362.on = 1;

  var DOOR_Z = 11.55;
  var FRONT = 0.85;
  var RANGE = 24;
  var interiorScene = null;
  var extQuad = null, intQuad = null, clearQuad = null, clearScene = null, clearCam = null;
  var vcam = null;
  var maskScene = null;
  var rt = null, rtQuad = null, rtScene = null;
  var prevSdOut = null, prevSdIn = null;
  var busy = 0;
  var blockersChildCount = -1;
  var cachedIntBlockers = [];
  var boundPrevRender = null;

  var _p = null, _n = null, _q = null, _cp = null, _wp = null, _frustum = null, _projMat = null;

  function ERR(w, e) {
    if (!S362.err) S362.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220);
  }
  function D() { return WIN.__tardisDim347 || null; }
  function T() { return WIN.__tbox || null; }

  function ensureInterior() {
    if (interiorScene) return interiorScene;
    var d = D();
    if (!d || typeof d.getInteriorScene !== 'function') return null;
    try {
      var isc = d.getInteriorScene();
      if (!isc) return null;
      interiorScene = isc;
      S362.interiorFound = 1;
      try {
        if (WIN.__tardisInt358 && typeof WIN.__tardisInt358.upgradeScene === 'function' &&
            !(isc.userData && isc.userData.__tardisInt358Done)) {
          WIN.__tardisInt358.upgradeScene(isc);
        }
      } catch (e1) { ERR('up358', e1); }
      try {
        if (WIN.__tardisRoom361 && typeof WIN.__tardisRoom361.upgradeScene === 'function' &&
            !(isc.userData && isc.userData.__tardisRoom361Done)) {
          WIN.__tardisRoom361.upgradeScene(isc);
        }
      } catch (e2) { ERR('up361', e2); }
      refreshInteriorBlockers();
      return interiorScene;
    } catch (e) {
      ERR('build', e);
      return null;
    }
  }

  function doorsOpen() {
    var t = T(), a = WIN.__tbox1260, d = D();
    var l = a ? (a.left || 0) : 0;
    var r = a ? (a.right || 0) : 0;
    var td = (t && t.door) || 0;
    var id = (d && d.active) ? (d.doorOpen || 0) : 0;
    return Math.max(l, r, td, id) > 0.45;
  }

  function refreshInteriorBlockers() {
    if (!interiorScene) return;
    cachedIntBlockers.length = 0;
    blockersChildCount = interiorScene.children ? interiorScene.children.length : 0;
    interiorScene.traverse(function (o) {
      if (!o || !o.isMesh) return;
      var g = o.geometry;
      if (o.parent && Math.abs(o.parent.position.z - DOOR_Z) < 0.25 && Math.abs(o.position.z - 0.14) < 0.03) {
        cachedIntBlockers.push(o);
        return;
      }
      if (g && g.type === 'PlaneGeometry' && g.parameters &&
          Math.abs(g.parameters.width - 2.05) < 0.05 && Math.abs(g.parameters.height - 3.35) < 0.15) {
        cachedIntBlockers.push(o);
      }
    });
  }

  function hideBlockers() {
    try {
      var t = T();
      if (t && t.parts && t.parts.ext) {
        var ch = t.parts.ext.children;
        for (var i = 0; i < ch.length; i++) {
          var o = ch[i];
          if (o && (o.name === 'tardisExtBack347' || o.name === 'tardisExtGlow347') && o.visible) {
            o.visible = false;
          }
        }
      }
      if (t && t.parts) {
        if (t.parts.mask && t.parts.mask.visible) t.parts.mask.visible = false;
        if (t.parts.room && t.parts.room.visible) t.parts.room.visible = false;
      }
      if (interiorScene) {
        var curCount = interiorScene.children ? interiorScene.children.length : 0;
        if (curCount !== blockersChildCount) refreshInteriorBlockers();
        for (var j = 0; j < cachedIntBlockers.length; j++) {
          if (cachedIntBlockers[j].visible) cachedIntBlockers[j].visible = false;
        }
      }
    } catch (e) { ERR('hide', e); }
  }

  function syncInteriorDoorsForOutsideView() {
    var d = D();
    if (!d || d.active || !d.intParts || !d.intParts.doors) return;
    var doors = d.intParts.doors;
    for (var i = 0; i < doors.length; i++) {
      var hg = doors[i];
      if (hg && hg.userData) {
        hg.rotation.y = (hg.userData.side || 1) * 1.65;
      }
    }
  }

  function mkStencilMat(ref, write) {
    var m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: true, side: THREE.DoubleSide });
    m.stencilWrite = true;
    m.stencilRef = ref;
    m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilFail = THREE.KeepStencilOp;
    m.stencilZFail = THREE.KeepStencilOp;
    m.stencilZPass = write ? THREE.ReplaceStencilOp : THREE.KeepStencilOp;
    return m;
  }

  function setup() {
    var t = T();
    FRONT = (t && t.HW) || 0.85;
    _p = new THREE.Vector3();
    _n = new THREE.Vector3();
    _q = new THREE.Vector4();
    _cp = new THREE.Plane();
    _wp = new THREE.Vector3();
    _frustum = new THREE.Frustum();
    _projMat = new THREE.Matrix4();

    maskScene = new THREE.Scene();
    extQuad = new THREE.Mesh(new THREE.PlaneGeometry(1.37, 2.52), mkStencilMat(1, true));
    extQuad.frustumCulled = false;
    maskScene.add(extQuad);

    intQuad = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 3.26), mkStencilMat(1, true));
    intQuad.frustumCulled = false;
    maskScene.add(intQuad);

    clearScene = new THREE.Scene();
    clearCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var cm = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthTest: false });
    cm.stencilWrite = true;
    cm.stencilRef = 1;
    cm.stencilFunc = THREE.EqualStencilFunc;
    cm.stencilFail = THREE.KeepStencilOp;
    cm.stencilZFail = THREE.KeepStencilOp;
    cm.stencilZPass = THREE.KeepStencilOp;
    clearQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cm);
    clearQuad.position.z = -1;
    clearQuad.frustumCulled = false;
    clearScene.add(clearQuad);

    /* Shallow copy of the camera. Camera.clone() in this THREE build ignores its argument and always
       deep-copies, which dragged in the ~300 first-person arm/hand children and JSON-serialised their
       userData (arm rigs, meshes, textures), freezing the game. The portal camera is only a render
       viewpoint, refreshed by copyCam, so copy it without its children. */
    vcam = new camera.constructor().copy(camera, false);
    try {
      var gl = renderer.getContext();
      var attrs = gl.getContextAttributes() || {};
      S362.stencilBits = gl.getParameter(gl.STENCIL_BITS) || 0;
      S362.technique = (attrs.stencil !== false && S362.stencilBits > 0) ? 'stencil' : 'rendertarget';
    } catch (_) {
      S362.technique = 'stencil';
    }
  }

  function oblique(cam, px, py, pz, nx, ny, nz) {
    cam.updateMatrixWorld(true);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    _cp.setFromNormalAndCoplanarPoint(_n.set(nx, ny, nz), _p.set(px, py, pz));
    _cp.applyMatrix4(cam.matrixWorldInverse);
    var cx = _cp.normal.x, cy = _cp.normal.y, cz = _cp.normal.z, cw = _cp.constant;
    var e = cam.projectionMatrix.elements;
    _q.set((Math.sign(cx) + e[8]) / e[0], (Math.sign(cy) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    var dot = cx * _q.x + cy * _q.y + cz * _q.z + cw * _q.w;
    if (Math.abs(dot) < 1e-6) return;
    var k = 2 / dot;
    e[2] = cx * k; e[6] = cy * k; e[10] = cz * k + 1; e[14] = cw * k;
  }

  function copyCam(dst, src) {
    src.updateMatrixWorld(true);
    src.getWorldPosition(dst.position);
    src.getWorldQuaternion(dst.quaternion);
    dst.rotation.setFromQuaternion(dst.quaternion);
    dst.scale.set(1, 1, 1);
    if (dst.fov !== src.fov || dst.aspect !== src.aspect || dst.near !== src.near || dst.far !== src.far) {
      dst.fov = src.fov; dst.aspect = src.aspect; dst.near = src.near; dst.far = src.far;
    }
    dst.projectionMatrix.copy(src.projectionMatrix);
    dst.projectionMatrixInverse.copy(src.projectionMatrixInverse);
    dst.updateMatrixWorld(true);
  }

  function inFrustum(quad) {
    try {
      _projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _frustum.setFromProjectionMatrix(_projMat);
      return _frustum.intersectsObject(quad);
    } catch (_) { return true; }
  }

  function placeQuads() {
    var t = T(), s = t.S;
    extQuad.position.set(s.x, s.y + 0.247 + 1.26, s.z + FRONT + 0.012);
    extQuad.rotation.set(0, 0, 0);
    intQuad.position.set(0, 1.63, DOOR_Z - 0.03);
    intQuad.rotation.set(0, 0, 0);
    extQuad.updateMatrixWorld(true);
    intQuad.updateMatrixWorld(true);
  }

  function drawPortalRT(destScene, quad) {
    var r = renderer;
    var w = Math.max(128, (r.domElement.width >> 1) || 256);
    var h = Math.max(128, (r.domElement.height >> 1) || 256);
    if (!rt) {
      rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false });
      rtScene = new THREE.Scene();
      rtQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt.texture, side: THREE.DoubleSide }));
      rtQuad.frustumCulled = false;
      rtScene.add(rtQuad);
    } else if (rt.width !== w || rt.height !== h) {
      rt.setSize(w, h);
    }
    var prevTarget = r.getRenderTarget();
    var ac = r.autoClear;
    try {
      r.setRenderTarget(rt);
      r.autoClear = true;
      boundPrevRender(destScene, vcam);
      r.setRenderTarget(prevTarget);
      r.autoClear = false;
      rtQuad.position.copy(quad.position);
      rtQuad.rotation.copy(quad.rotation);
      var gp = quad.geometry && quad.geometry.parameters;
      rtQuad.scale.set(gp ? gp.width : 1.4, gp ? gp.height : 2.5, 1);
      rtQuad.updateMatrixWorld(true);
      boundPrevRender(rtScene, camera);
      S362.portalPasses++;
    } finally {
      r.setRenderTarget(prevTarget);
      r.autoClear = ac;
    }
  }

  function drawPortal(destScene, quad, fromInside) {
    var t = T(), s = t.S;
    var r = renderer;
    var ac = r.autoClear;
    var gl = r.getContext();
    var stBuf = r.state && r.state.buffers && r.state.buffers.stencil;
    try {
      copyCam(vcam, camera);
      camera.getWorldPosition(_wp);
      if (!fromInside) {
        vcam.position.set(_wp.x - s.x, _wp.y - s.y, DOOR_Z + (_wp.z - (s.z + FRONT)));
        vcam.updateMatrixWorld(true);
        oblique(vcam, 0, 0, DOOR_Z - 0.01, 0, 0, -1);
      } else {
        vcam.position.set(s.x + _wp.x, s.y + _wp.y, (s.z + FRONT) + (_wp.z - DOOR_Z));
        vcam.updateMatrixWorld(true);
        oblique(vcam, s.x, 0, s.z + FRONT + 0.01, 0, 0, 1);
      }

      if (S362.technique === 'rendertarget' || !stBuf || typeof stBuf.setLocked !== 'function') {
        drawPortalRT(destScene, quad);
        return;
      }

      r.autoClear = false;
      extQuad.visible = !fromInside;
      intQuad.visible = fromInside;
      stBuf.setLocked(false);
      stBuf.setMask(0xff);
      r.clearStencil();
      boundPrevRender(maskScene, camera);

      var cmat = clearQuad.material;
      if (fromInside && destScene.background && destScene.background.isColor) {
        cmat.colorWrite = true;
        cmat.color.copy(destScene.background);
      } else {
        cmat.colorWrite = false;
      }
      boundPrevRender(clearScene, clearCam);

      stBuf.setTest(true);
      stBuf.setMask(0x00);
      stBuf.setFunc(gl.EQUAL, 1, 0xff);
      stBuf.setOp(gl.KEEP, gl.KEEP, gl.KEEP);
      stBuf.setLocked(true);

      var prevInside = t.inside;
      t.inside = false;
      try {
        boundPrevRender(destScene, vcam);
      } finally {
        t.inside = prevInside;
        stBuf.setLocked(false);
        stBuf.setTest(false);
        stBuf.setMask(0xff);
        stBuf.setFunc(gl.ALWAYS, 0, 0xff);
        stBuf.setOp(gl.KEEP, gl.KEEP, gl.KEEP);
      }
      S362.portalPasses++;
    } catch (e) {
      ERR('portal', e);
      try {
        if (stBuf) {
          stBuf.setLocked(false);
          stBuf.setTest(false);
          stBuf.setMask(0xff);
        }
      } catch (_) {}
    } finally {
      r.autoClear = ac;
      try { gl.stencilMask(0xff); } catch (_) {}
    }
  }

  function shouldPortal(fromInside) {
    var t = T(), d = D();
    if (!t || !t.S || !t.S.on || !d || !d.on) { S362.lastSkip = 'noT'; return false; }
    if (d.flying || d.inVortex) { S362.lastSkip = 'fly'; return false; }
    if (typeof started !== 'undefined' && !started) return false;
    var s = t.S;
    if (!fromInside) {
      var dx = P.x - s.x, dz = P.z - s.z;
      if (dx * dx + dz * dz > RANGE * RANGE) { S362.lastSkip = 'far'; return false; }
      if (P.z < s.z + FRONT - 0.15) { S362.lastSkip = 'behind'; return false; }
    } else {
      if (P.z > DOOR_Z + 0.15) { S362.lastSkip = 'behind'; return false; }
    }
    if (!doorsOpen()) { S362.lastSkip = 'closed'; return false; }
    return true;
  }

  function autoOpenDoors() {
    var t = T(), a = WIN.__tbox1260, d = D();
    if (!t || !t.S || !t.S.on || (d && (d.flying || d.inVortex))) return;
    var s = t.S, fz = s.z + FRONT;
    var near = false;
    if (d && d.active) {
      near = Math.abs(P.x) < 2.2 && P.z > DOOR_Z - 4.0;
    } else {
      near = Math.abs(P.x - s.x) < 2.4 && P.z > fz - 0.3 && P.z < fz + 3.6 && Math.abs(P.y - s.y) < 2.5;
    }
    if (near) {
      var opened = false;
      if (a && ((a.left || 0) < 0.5 || (a.right || 0) < 0.5)) {
        a.left = 1; a.right = 1; opened = true;
      }
      if ((t.door || 0) < 0.5) {
        t.door = 1; opened = true;
      }
      if (d && d.active && (d.doorOpen || 0) < 0.5) {
        d.doorOpen = 1; opened = true;
      }
      if (opened) S362.autoOpens++;
    }
  }

  function afterMove(wasActive) {
    var d = D(), t = T();
    if (!d || !t || !t.S || !t.S.on || d.flying || d.inVortex) {
      prevSdOut = prevSdIn = null;
      return;
    }
    autoOpenDoors();
    var s = t.S, fz = s.z + FRONT;
    if (!d.active) {
      var sd = P.z - fz;
      if (wasActive) { prevSdOut = sd; prevSdIn = null; return; }
      if (prevSdOut !== null && prevSdOut > 0 && sd <= 0 && doorsOpen() &&
          Math.abs(P.x - s.x) < 0.78 && P.y > s.y - 0.8 && P.y < s.y + 2.5) {
        var lx = P.x - s.x, ly = P.y - s.y, lz = P.z - fz;
        ensureInterior();
        d.active = true;
        t.inside = true;
        d.entries = (d.entries || 0) + 1;
        d.doorOpen = 1;
        if (d.extPos) { d.extPos.x = s.x; d.extPos.y = s.y; d.extPos.z = s.z; }
        P.x = lx;
        P.y = Math.max(0, ly);
        P.z = DOOR_Z + lz;
        P.fallTop = null;
        try { if (WIN.__tardisAudio347 && WIN.__tardisAudio347.startInteriorHum) WIN.__tardisAudio347.startInteriorHum(); } catch (_) {}
        S362.crossIn++;
        prevSdIn = P.z - DOOR_Z;
        prevSdOut = null;
        return;
      }
      prevSdOut = sd;
    } else {
      var si = P.z - DOOR_Z;
      if (!wasActive) { prevSdIn = si; prevSdOut = null; return; }
      if (prevSdIn !== null && prevSdIn < 0 && si >= 0 && doorsOpen() &&
          Math.abs(P.x) < 1.12 && P.y > -0.8 && P.y < 3.2) {
        var ix = P.x, iy = P.y, iz = P.z - DOOR_Z;
        d.active = false;
        t.inside = false;
        d.exits = (d.exits || 0) + 1;
        P.x = s.x + ix;
        P.y = s.y + Math.max(0, iy);
        P.z = fz + iz;
        P.fallTop = null;
        if (t.parts && t.parts.all) t.parts.all.visible = true;
        try { if (WIN.__tardisAudio347 && WIN.__tardisAudio347.stopInteriorHum) WIN.__tardisAudio347.stopInteriorHum(); } catch (_) {}
        S362.crossOut++;
        prevSdOut = P.z - fz;
        prevSdIn = null;
        return;
      }
      prevSdIn = si;
    }
  }

  function install() {
    if (S362.hooked) return;
    var d = D(), t = T();
    if (!d || !t || typeof renderer === 'undefined' || !renderer ||
        typeof camera === 'undefined' || !camera || typeof THREE === 'undefined' || !d._hooked) {
      setTimeout(install, 150);
      return;
    }
    S362.hooked = 1;
    setup();

    var prevRender = renderer.render;
    boundPrevRender = prevRender.bind(renderer);

    renderer.render = function (sc, cam) {
      if (busy || sc !== scene || cam !== camera || isOff()) {
        return prevRender.apply(this, arguments);
      }
      busy = 1;
      try {
        var res = prevRender.apply(this, arguments);
        try {
          var dim = D();
          if (dim && !dim.active && shouldPortal(false)) {
            var isc = ensureInterior();
            if (isc) {
              hideBlockers();
              syncInteriorDoorsForOutsideView();
              placeQuads();
              if (inFrustum(extQuad)) {
                drawPortal(isc, extQuad, false);
              } else {
                S362.lastSkip = 'frustum';
              }
            }
          } else if (dim && dim.active && shouldPortal(true)) {
            hideBlockers();
            placeQuads();
            if (inFrustum(intQuad)) {
              drawPortal(scene, intQuad, true);
            } else {
              S362.lastSkip = 'frustum';
            }
          }
        } catch (e) { ERR('render', e); }
        return res;
      } finally {
        busy = 0;
      }
    };

    if (typeof updatePlayer === 'function') {
      var prevUp = updatePlayer;
      updatePlayer = function (dt) {
        var d0 = D();
        var wasActive = !!(d0 && d0.active);
        var res = prevUp.apply(this, arguments);
        try { if (!isOff()) afterMove(wasActive); } catch (e) { ERR('move', e); }
        return res;
      };
      try { WIN.updatePlayer = updatePlayer; } catch (_) {}
    }
  }

  S362.stats = function () {
    return {
      v: S362.v, on: S362.on, technique: S362.technique, stencilBits: S362.stencilBits,
      hooked: S362.hooked, portalPasses: S362.portalPasses, crossIn: S362.crossIn,
      crossOut: S362.crossOut, autoOpens: S362.autoOpens, interiorFound: !!interiorScene,
      lastSkip: S362.lastSkip, err: S362.err, active: !!(D() && D().active)
    };
  };
  S362.interior = function () { return interiorScene; };

  setTimeout(install, 250);
})(typeof window !== 'undefined' ? window : this);
