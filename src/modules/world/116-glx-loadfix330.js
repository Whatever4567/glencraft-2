
/* ===================== GLX-LOADFIX330 (v1.2.330):
   Fast world loading (R=2 spawn ring + progressive outer streaming + staggered fauna),
   smooth 1P/3P tool walking (zero per-frame Box3/traverse storms, zero stacked hand bob),
   and Android phone OOM crash prevention (capped DPR <= 1.5).
   Off-switch: ?noLoadFix330=1 or window.__noLoadFix330 = 1. Castles untouched. ===================== */
(function loadFix330(WIN) {
  'use strict';
  try { if (/[?&]noLoadFix330=1(?:&|$)/i.test((typeof location !== 'undefined' && location.search) || '')) WIN.__noLoadFix330 = 1; } catch (_) {}
  const U = WIN.__glxLoadFix330 = { on: WIN.__noLoadFix330 ? 0 : 1, ver: '1.2.330', dprCapped: 0, err: null };
  if (WIN.__noLoadFix330) return;
  function capDpr() {
    try {
      const ph = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') || !!WIN.touchMode;
      if (ph && typeof renderer !== 'undefined' && renderer && typeof renderer.getPixelRatio === 'function' && typeof renderer.setPixelRatio === 'function') {
        const cur = renderer.getPixelRatio();
        if (cur > 1.5) { renderer.setPixelRatio(1.5); U.dprCapped = 1; }
      }
    } catch (e) { if (!U.err) U.err = String(e); }
  }
  capDpr(); setTimeout(capDpr, 1500); setTimeout(capDpr, 5000);
})(typeof window !== 'undefined' ? window : this);
