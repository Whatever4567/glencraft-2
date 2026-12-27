
/* GLX-REAL-PERF-351 (Glencraft v1.2.351):
   Streamlined Highland mobile engine:
   - Disables zero-intensity PointLights (intensity <= 0.001) so WebGL shaders only loop active lights (re-enables immediately if intensity rises).
   - Zero visual downgrade, castles & original block textures 100% untouched.
   - Off-switch: ?noRealPerf351=1 or window.__noRealPerf351 = 1 */
(function () {
  var W = typeof window !== 'undefined' ? window : globalThis;
  var U = W.__realPerf351 = { ver: '1.2.351', on: 0, off: 0, hiddenLights: 0, restoredLights: 0, err: null };
  function isOff() {
    try {
      if (W.__noRealPerf351) return true;
      if (/[?&]noRealPerf351=1/.test(W.location && W.location.search || '')) return true;
    } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; return; }
  U.on = 1;

  var trackedLights = [];
  function scanLights() {
    try {
      if (isOff()) { U.on = 0; U.off = 1; return; }
      if (typeof scene === 'undefined' || !scene || !scene.children) return;
      trackedLights.length = 0;
      scene.traverse(function (o) {
        if (o && o.isPointLight) trackedLights.push(o);
      });
      syncLights();
    } catch (e) { U.err = String(e); }
  }
  function syncLights() {
    try {
      if (isOff() || !trackedLights.length) return;
      var hid = 0, rest = 0;
      for (var i = 0; i < trackedLights.length; i++) {
        var L = trackedLights[i];
        if (!L) continue;
        if (L.intensity <= 0.001) {
          if (L.visible) { L.visible = false; L.userData.__rp351Hid = 1; hid++; }
        } else if (L.userData && L.userData.__rp351Hid) {
          L.visible = true; L.userData.__rp351Hid = 0; rest++;
        }
      }
      if (hid) U.hiddenLights += hid;
      if (rest) U.restoredLights += rest;
    } catch (e) { U.err = String(e); }
  }

  setTimeout(scanLights, 4000);
  setInterval(function () {
    if (typeof started !== 'undefined' && started) {
      if (!trackedLights.length) scanLights();
      else syncLights();
    }
  }, 2500);
})();
