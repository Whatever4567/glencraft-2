
/* GLX-THEMEV13 (v1.2.374): song 1 plays Muzic's Theme v13 master, built on Frankie's original recording (music/main-warm/01_glencraft_theme_v13.ogg).
   Earlier masters stay untouched. Off: window.__noThemeV13 = 1, ?noThemeV13=1 (bare or =1, any case), or localStorage glen_noThemeV13 = '1' (falls back to v12). */
(function themeV13(WIN) {
  try {
    var U = WIN && WIN.__mainOst;
    if (!U || U.off) return;
    var off = !!(WIN.__noThemeV13 ||
      (typeof location !== "undefined" && /[?&]nothemev13(?:=[^&]*)?(?:&|$)/i.test(location.search)) ||
      (function () { try { return localStorage.getItem("glen_noThemeV13") === "1"; } catch (_) { return false; } })());
    var active = !off && U.themeV4 === 1; /* Glencraft 2: v5/v10/v12 wrappers removed; v4 is the last remaining gate */
    U.themeV13 = active ? 1 : 0;
    if (!active) return;
    var V13_SRC = "music/main-warm/01_glencraft_theme_v13.ogg";
    var M = U.players && U.players.M;
    if (!M || typeof M.attach !== "function" || M.attach.__glxThemeV13) return;
    var origAttach = M.attach;
    var wrapped = function (item) {
      var res = origAttach.apply(this, arguments);
      try {
        if (item && !item.src && item.file === "01_glencraft_theme.ogg" && M.a && String(M.a.src || "").indexOf("01_glencraft_theme_v13.ogg") === -1) {
          M.a.src = V13_SRC;
          try { M.a.load(); } catch (_) {}
        }
      } catch (_) {}
      return res;
    };
    wrapped.__glxThemeV13 = 1;
    M.attach = wrapped;
    if (M.a && M.item && !M.item.src && M.item.file === "01_glencraft_theme.ogg" && String(M.a.src || "").indexOf("01_glencraft_theme_v13.ogg") === -1) {
      var wasPlaying = !M.a.paused;
      var pos = M.a.currentTime || 0;
      M.a.src = V13_SRC;
      try { M.a.load(); } catch (_) {}
      if (pos > 0) { M.seek = pos; }
      if (wasPlaying) { try { M.a.play().catch(function () {}); } catch (_) {} }
    }
  } catch (e) {
    try { if (WIN && WIN.__mainOst && !WIN.__mainOst.err) WIN.__mainOst.err = "themeV13 " + String(e); } catch (_) {}
  }
})(typeof window !== "undefined" ? window : this);
