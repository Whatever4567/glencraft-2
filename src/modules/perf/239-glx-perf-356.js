
/* GLX-PERF-356 (v1.2.356):
   - Freezes matrixAutoUpdate on static terrain chunks (blockGroup) and static landmark/TARDIS meshes after computing world matrices once, slashing per-frame updateMatrixWorld CPU time.
   - Off-switch: ?noPerf356=1 or window.__noPerf356 = 1 */
(function () {
  var W = typeof window !== 'undefined' ? window : globalThis;
  var U = W.__perf356 = { ver: '1.2.356', on: 0, off: 0, frozen: 0, err: null };
  function isOff() {
    try {
      if (W.__noPerf356) return true;
      if (/[?&]noPerf356=1/.test(W.location && W.location.search || '')) return true;
    } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; return; }
  U.on = 1;

  var STATIC_NAMES = {
    skulpterHighlandLandmarks335: 1,
    skulpterVillageProps336: 1,
    streetViewScottishLandmark350: 1,
    glxPerf350Tardis: 1,
  };
  var ANIM_SKIP = { leafL1261: 1, leafR1261: 1, lamp1261: 1 };

  function freezeTree(root) {
    if (!root || (root.userData && root.userData.__p356Frozen)) return 0;
    var n = 0;
    try {
      root.updateMatrixWorld(true);
      root.traverse(function (o) {
        if (!o || ANIM_SKIP[o.name]) return;
        if (o.matrixAutoUpdate) { o.matrixAutoUpdate = false; n++; }
      });
      if (root.userData) root.userData.__p356Frozen = 1;
    } catch (e) { U.err = String(e); }
    U.frozen += n;
    return n;
  }

  var bgHooked = false;
  function freezeBlockGroup() {
    try {
      if (typeof blockGroup === 'undefined' || !blockGroup) return;
      if (!bgHooked && typeof blockGroup.add === 'function') {
        var origAdd = blockGroup.add;
        blockGroup.add = function () {
          var r = origAdd.apply(this, arguments);
          if (!isOff()) {
            for (var i = 0; i < arguments.length; i++) {
              var ch = arguments[i];
              if (ch && ch.updateMatrixWorld) {
                ch.updateMatrixWorld(true);
                ch.traverse(function (o) { if (o && o.matrixAutoUpdate) { o.matrixAutoUpdate = false; U.frozen++; } });
              }
            }
          }
          return r;
        };
        bgHooked = true;
      }
      if (blockGroup.matrixAutoUpdate) {
        blockGroup.updateMatrixWorld(true);
        blockGroup.matrixAutoUpdate = false;
        U.frozen++;
      }
      var chs = blockGroup.children;
      for (var i = 0; i < chs.length; i++) {
        var c = chs[i];
        if (c && c.matrixAutoUpdate) {
          c.updateMatrixWorld(true);
          c.traverse(function (o) { if (o && o.matrixAutoUpdate) { o.matrixAutoUpdate = false; U.frozen++; } });
        }
      }
    } catch (e) { U.err = String(e); }
  }

  function sweepStatic() {
    if (isOff()) { U.on = 0; U.off = 1; return; }
    if (typeof started === 'undefined' || !started) return;
    freezeBlockGroup();
    try {
      if (typeof scene !== 'undefined' && scene && scene.children) {
        var ch = scene.children;
        for (var i = 0; i < ch.length; i++) {
          var o = ch[i];
          if (!o) continue;
          if (STATIC_NAMES[o.name]) freezeTree(o);
          else if (o.name === 'tardis1261' && o.userData && o.userData.__p350Done && !o.userData.__p356Tardis) {
            o.updateMatrixWorld(true);
            o.traverse(function (c) {
              if (!c || c === o || ANIM_SKIP[c.name]) return;
              if (c.parent && ANIM_SKIP[c.parent.name]) return;
              if (c.matrixAutoUpdate) { c.matrixAutoUpdate = false; U.frozen++; }
            });
            o.userData.__p356Tardis = 1;
          }
        }
      }
    } catch (e) { U.err = String(e); }
  }

  var runs = 0;
  var iv = setInterval(function () {
    sweepStatic();
    if (++runs > 12) clearInterval(iv);
  }, 1500);
})();
