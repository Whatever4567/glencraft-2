
/* GLX-LOAD1314: never leave a twice-scale new world stuck on the loading screen. */
(function load1314() {
  let genDoneAt = 0;
  setInterval(function () {
    try {
      if (typeof W !== 'number' || W < 1600) return;
      const L = window.__glenLoad, V = window.__v1312;
      if (!L) return;
      if (L.genDone && !genDoneAt) genDoneAt = performance.now();
      if (!genDoneAt) return;
      const loadingEl = document.getElementById('scr-loading');
      const loading = (L.uiScreen === 'loading') || (loadingEl && loadingEl.classList.contains('on'));
      /* Only a backstop after terrain is already done: do not interrupt
         smaller worlds or the normal 2x defer-and-enter path. */
      if (L.genDone && L.held && (performance.now() - genDoneAt > 20000)) {
        L.held = 0; L.gateHold = 0;
      }
      if (L.genDone && !L.held && loading && V && !V.spawnReady && (performance.now() - genDoneAt > 25000)) {
        V.spawnReady = 1;
        if (typeof showScreen === 'function') showScreen('none');
        try { started = true; paused = false; } catch (_) {}
      }
    } catch (_) {}
  }, 400);
})();
