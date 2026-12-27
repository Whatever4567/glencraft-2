
(function () {
  var mode = null;
  var pend = [];
  function underNow() {
    try {
      if (typeof P === 'undefined' || !P || typeof solidTop !== 'function') return false;
      return P.y < solidTop(P.x, P.z) - 3;
    } catch (_) { return false; }
  }
  function drain() {
    try {
      if (!pend.length) return;
      var c = window.__c324;
      var pcx = Math.floor(P.x / CH), pcz = Math.floor(P.z / CH);
      pend.sort(function (a, b) { return (Math.abs(b[0] - pcx) + Math.abs(b[1] - pcz)) - (Math.abs(a[0] - pcx) + Math.abs(a[1] - pcz)); });
      var n = 0;
      while (pend.length && n < 6) {
        var q = pend.pop(); n++;
        if (q[0] >= 0 && q[1] >= 0) { try { dirtyCh.add(q[0] * 64 + q[1]); } catch (_) {} }
        if (c && c.dirty) c.dirty.add(q[0] + ',' + q[1]);
      }
    } catch (_) {}
  }
  setInterval(function () {
    try {
      if (typeof started === 'undefined' || !started || typeof P === 'undefined' || !P) return;
      var under = underNow();
      if (mode === null) { mode = under; return; }
      if (under !== mode) {
        mode = under;
        var pcx = Math.floor(P.x / CH), pcz = Math.floor(P.z / CH);
        var R = 6;
        try { if (window.__c324 && typeof window.__c324.RN === 'function') R = Math.max(3, Math.min(8, window.__c324.RN() + 1)); } catch (_) {}
        pend = [];
        for (var cx = pcx - R; cx <= pcx + R; cx++) for (var cz = pcz - R; cz <= pcz + R; cz++) pend.push([cx, cz]);
      }
      drain();
    } catch (_) {}
  }, 120);
})();
