
/* GLX-MEM-CONTEXT-372: Long-session GPU/RAM leak pruner, Android WebGL context-loss recovery guard,
   and mobile 844x390 touch hit-target hardening.
   Off-switch: ?noMemContext372=1 | window.__noMemContext372 | localStorage.glen_nomemcontext372 === '1' */
(function glxMemContext372(WIN) {
  'use strict';
  if (!WIN || WIN.__memContext372) return;

  function isOff() {
    var q = '';
    try { q = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
    var ls = false;
    try { ls = !!(WIN.localStorage && WIN.localStorage.getItem('glen_nomemcontext372') === '1'); } catch (_) {}
    return /[?&]noMemContext372=1/.test(q) || !!WIN.__noMemContext372 || ls;
  }
  if (isOff()) return;

  var U = WIN.__memContext372 = {
    ver: '1.2.372',
    on: 1,
    lost: 0,
    restored: 0,
    ctxLost: 0,
    visResumes: 0,
    prunedWild: 0,
    prunedBeasts: 0,
    prunedNameCache: 0,
    prunedOpMap: 0,
    tpSweeps: 0,
    lastSweepMs: 0,
    err: null,
    sweepNow: null,
    auditTouch: null
  };

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }

  /* ---------------- 1. Mobile 844x390 touch overlap CSS guard ---------------- */
  function installTouchCss() {
    try {
      if (!document || !document.head || document.getElementById('glx-mem-context-372-css')) return;
      var st = document.createElement('style');
      st.id = 'glx-mem-context-372-css';
      st.textContent =
        /* Read-only TARDIS flight telemetry pill should never block top-center look-drag gestures */
        '#tardisFlyTop347{pointer-events:none!important;}' +
        /* Ensure hidden full-screen overlays never intercept touch events */
        'body:not(.inmenu) #menu.hidden,.ovl.hidden,#notesUI.hidden,#pnUI.hidden{pointer-events:none!important;}';
      document.head.appendChild(st);
    } catch (e) { ERR('css', e); }
  }
  installTouchCss();

  /* ---------------- 2. Detached record & unbounded cache pruner ---------------- */
  function isAttachedTo(obj, root) {
    var p = obj, d = 0;
    while (p && d < 48) {
      if (p === root) return true;
      p = p.parent;
      d++;
    }
    return false;
  }

  function pruneRecords(mod, keyRec, keyKind, counterKey) {
    if (!mod || !Array.isArray(mod.records) || !mod.records.length) return 0;
    if (typeof scene === 'undefined' || !scene) return 0;
    var recs = mod.records, removed = 0;
    for (var i = recs.length - 1; i >= 0; i--) {
      var rec = recs[i];
      if (!rec || !rec.root || !isAttachedTo(rec.root, scene)) {
        try {
          if (rec && rec.root) {
            if (rec.prevOBR) rec.root.onBeforeRender = rec.prevOBR;
            else if (rec.root.onBeforeRender) rec.root.onBeforeRender = function () {};
            if (rec.root.userData) {
              if (rec.root.userData[keyRec] === rec) delete rec.root.userData[keyRec];
              if (keyKind && rec.root.userData[keyKind]) delete rec.root.userData[keyKind];
            }
          }
          if (rec && rec.added) rec.added.length = 0;
          if (rec && rec.hidden) rec.hidden.length = 0;
        } catch (_) {}
        recs.splice(i, 1);
        removed++;
      }
    }
    if (removed) U[counterKey] = (U[counterKey] || 0) + removed;
    return removed;
  }

  function pruneNameCache(rootObj) {
    if (!rootObj || !rootObj.__c336m || typeof rootObj.__c336m.size !== 'number') return 0;
    var m = rootObj.__c336m;
    if (!m.size) return 0;
    var now = performance.now(), removed = 0;
    m.forEach(function (entry, k) {
      if (!entry) { m.delete(k); removed++; return; }
      if (entry.o) {
        if (entry.o.name !== k || !isAttachedTo(entry.o, rootObj)) {
          m.delete(k);
          removed++;
        }
      } else if (now - entry.t > 5000) {
        m.delete(k);
        removed++;
      }
    });
    if (m.size > 512) {
      var excess = m.size - 384;
      var it = m.keys();
      for (var i = 0; i < excess; i++) {
        var nxt = it.next();
        if (nxt.done) break;
        m.delete(nxt.value);
        removed++;
      }
    }
    U.prunedNameCache += removed;
    return removed;
  }

  function pruneC324Op() {
    var c324 = WIN.__c324;
    if (!c324 || !c324.op || typeof c324.op.size !== 'number') return 0;
    var op = c324.op;
    if (op.size <= 2048) return 0;
    var removed = 0;
    var pcx = null, pcz = null;
    try {
      if (typeof P !== 'undefined' && P && typeof C !== 'undefined' && C > 0) {
        pcx = Math.floor(P.x / C);
        pcz = Math.floor(P.z / C);
      }
    } catch (_) {}
    if (pcx !== null) {
      op.forEach(function (_, k) {
        if (op.size <= 1024) return;
        var sep = k.indexOf(',');
        if (sep > 0) {
          var cx = +k.slice(0, sep), cz = +k.slice(sep + 1);
          if (Math.abs(cx - pcx) > 48 || Math.abs(cz - pcz) > 48) {
            op.delete(k);
            removed++;
          }
        }
      });
    }
    if (op.size > 1536) {
      var dropN = op.size - 1024;
      var it = op.keys();
      for (var i = 0; i < dropN; i++) {
        var nxt = it.next();
        if (nxt.done) break;
        op.delete(nxt.value);
        removed++;
      }
    }
    U.prunedOpMap += removed;
    return removed;
  }

  var lastPx = null, lastPz = null, tpTimer = 0;
  function sweepCaches(isTeleport) {
    var t0 = performance.now();
    try {
      pruneRecords(WIN.__wildlife4k367, '__wl367rec', '__wl367style', 'prunedWild');
      pruneRecords(WIN.__highlandBeasts4k368, '__hb368rec', '__hb368kind', 'prunedBeasts');
      if (typeof scene !== 'undefined' && scene) pruneNameCache(scene);
      if (typeof vmScene !== 'undefined' && vmScene) pruneNameCache(vmScene);
      if (WIN.__fpVm333 && WIN.__fpVm333.scene) pruneNameCache(WIN.__fpVm333.scene);
      pruneC324Op();
      if (isTeleport) {
        U.tpSweeps++;
        if (WIN.__visOverloadGuard && typeof WIN.__visOverloadGuard.sweepNow === 'function') {
          try { WIN.__visOverloadGuard.sweepNow(true); } catch (_) {}
        }
      }
    } catch (e) { ERR('sweep', e); }
    U.lastSweepMs = +(performance.now() - t0).toFixed(2);
  }
  U.sweepNow = sweepCaches;

  function scheduleTpSweep() {
    if (tpTimer) clearTimeout(tpTimer);
    tpTimer = setTimeout(function () {
      tpTimer = 0;
      if (!document.hidden && !U.ctxLost) sweepCaches(true);
    }, 800);
  }

  /* Hook Firmament disc map teleport once __discMapUi366 is mounted */
  var tpHooked = 0;
  function hookDiscTeleport() {
    if (tpHooked) return true;
    var dm = WIN.__discMapUi366;
    if (!dm || typeof dm.teleport !== 'function') return false;
    var origTp = dm.teleport;
    dm.teleport = function () {
      var res = origTp.apply(this, arguments);
      if (res) scheduleTpSweep();
      return res;
    };
    tpHooked = 1;
    return true;
  }

  /* ---------------- 3. Android WebGL context-loss & visibility recovery ---------------- */
  var ctxHooked = 0, ctxLost = false, savedPR = 0, hiddenAt = 0;

  function markTexturesForUpload(rootObj, seen) {
    if (!rootObj || typeof rootObj.traverse !== 'function') return;
    rootObj.traverse(function (o) {
      if (!o || !o.material) return;
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      for (var i = 0; i < mats.length; i++) {
        var m = mats[i];
        if (!m) continue;
        for (var k in m) {
          var v = m[k];
          if (!v || !v.isTexture || seen.has(v)) continue;
          seen.add(v);
          /* Never re-flag freed compressed textures or textures without image backing */
          if (v.isCompressedTexture && (!v.mipmaps || !v.mipmaps.length)) continue;
          if (v.image || (v.mipmaps && v.mipmaps.length)) {
            try { v.needsUpdate = true; } catch (_) {}
          }
        }
      }
    });
  }

  function hookWebGLRecovery() {
    if (ctxHooked) return true;
    var R = (typeof renderer !== 'undefined' && renderer) || WIN.renderer;
    if (!R || !R.domElement) return false;
    ctxHooked = 1;

    /* Pause render calls cleanly while context is lost so zero WebGL errors fire */
    if (typeof R.render === 'function' && !R.render.__mc372Wrapped) {
      var baseRender = R.render;
      var guardedRender = function () {
        if (ctxLost) return;
        return baseRender.apply(this, arguments);
      };
      guardedRender.__mc372Wrapped = 1;
      R.render = guardedRender;
    }

    var cv = R.domElement;
    cv.addEventListener('webglcontextlost', function (e) {
      try { e.preventDefault(); } catch (_) {}
      ctxLost = true;
      U.ctxLost = 1;
      U.lost++;
      try { savedPR = R.getPixelRatio ? R.getPixelRatio() : 1; } catch (_) {}
    }, false);

    cv.addEventListener('webglcontextrestored', function () {
      ctxLost = false;
      U.ctxLost = 0;
      U.restored++;
      try {
        if (typeof R.resetState === 'function') R.resetState();
        var pr = savedPR || Math.min(WIN.devicePixelRatio || 1, 1.5);
        if (typeof R.setPixelRatio === 'function') R.setPixelRatio(pr);
        var vw = Math.max(1, WIN.innerWidth || 844);
        var vh = Math.max(1, WIN.innerHeight || 390);
        if (typeof R.setSize === 'function') R.setSize(vw, vh, false);
        if (typeof camera !== 'undefined' && camera) {
          camera.aspect = vw / vh;
          camera.updateProjectionMatrix();
        }
        if (typeof onResize === 'function') {
          try { onResize(); } catch (_) {}
        }
        var seen = new Set();
        if (typeof scene !== 'undefined' && scene) markTexturesForUpload(scene, seen);
        if (typeof vmScene !== 'undefined' && vmScene) markTexturesForUpload(vmScene, seen);
        if (WIN.__fpVm333 && WIN.__fpVm333.scene) markTexturesForUpload(WIN.__fpVm333.scene, seen);
        if (WIN.__c324 && typeof WIN.__c324.tickNow === 'function') {
          try { WIN.__c324.tickNow(); } catch (_) {}
        }
        WIN.requestAnimationFrame(function () {
          try {
            if (!ctxLost && typeof scene !== 'undefined' && typeof camera !== 'undefined') {
              R.render(scene, camera);
            }
          } catch (_) {}
        });
      } catch (e) { ERR('restore', e); }
    }, false);

    return true;
  }

  document.addEventListener('visibilitychange', function () {
    try {
      if (document.hidden) {
        hiddenAt = performance.now();
        return;
      }
      U.visResumes++;
      var now = performance.now();
      /* Prevent giant dt jump after Android app-switch or screen lock */
      try { if (typeof frame === 'function') frame._t = now; } catch (_) {}
      var R = (typeof renderer !== 'undefined' && renderer) || WIN.renderer;
      if (R) {
        var gl = null;
        try { gl = R.getContext && R.getContext(); } catch (_) {}
        if (gl && typeof gl.isContextLost === 'function') {
          ctxLost = !!gl.isContextLost();
          U.ctxLost = ctxLost ? 1 : 0;
        }
        if (!ctxLost && hiddenAt && now - hiddenAt > 1500) {
          var vw = Math.max(1, WIN.innerWidth || 844);
          var vh = Math.max(1, WIN.innerHeight || 390);
          try {
            if (typeof R.setSize === 'function') R.setSize(vw, vh, false);
            if (typeof camera !== 'undefined' && camera) {
              camera.aspect = vw / vh;
              camera.updateProjectionMatrix();
            }
          } catch (_) {}
          WIN.requestAnimationFrame(function () {
            try {
              if (!ctxLost && typeof scene !== 'undefined' && typeof camera !== 'undefined') {
                R.render(scene, camera);
              }
            } catch (_) {}
          });
        }
      }
    } catch (e) { ERR('vis', e); }
  });

  /* ---------------- 4. Mobile touch hit-target QA helper ---------------- */
  U.auditTouch = function () {
    var ids = ['hotbar', 'glx-map-btn-338', 'bPause', 'bJump', 'bB', 'stickBase'];
    var out = {};
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], el = document.getElementById(id);
      if (!el) { out[id] = 'missing'; continue; }
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) { out[id] = 'hidden'; continue; }
      var hit = document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.5);
      var ok = !!(hit && (hit === el || el.contains(hit) || (id === 'stickBase' && hit.id === 'stickZone')));
      out[id] = ok ? 'ok' : ('blocked:' + (hit ? (hit.id || hit.className || hit.tagName) : 'none'));
    }
    return out;
  };

  /* ---------------- Boot & lightweight 10s maintenance loop ---------------- */
  hookWebGLRecovery();
  hookDiscTeleport();

  setInterval(function () {
    try {
      installTouchCss();
      if (!ctxHooked) hookWebGLRecovery();
      if (!tpHooked) hookDiscTeleport();
      if (document.hidden || ctxLost) return;
      var jumped = false;
      if (typeof P !== 'undefined' && P && isFinite(P.x) && isFinite(P.z)) {
        if (lastPx !== null && Math.hypot(P.x - lastPx, P.z - lastPz) > 80) jumped = true;
        lastPx = P.x;
        lastPz = P.z;
      }
      sweepCaches(jumped);
    } catch (e) { ERR('tick', e); }
  }, 10000);
})(typeof window !== 'undefined' ? window : this);
