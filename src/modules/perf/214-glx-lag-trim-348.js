
/* GLX-LAG-TRIM-348 (v1.2.348): Lightweight additive guard state for menu-credit 400ms reflow skip & foliage 350ms already-built fast-path.
   Off-switch: ?noLagTrim348=1 | window.__noLagTrim348 = 1 | localStorage.glen_nolagtrim348 = '1'. */
(function (W) {
  'use strict';
  var off = false;
  try {
    if (W.__noLagTrim348) off = true;
    var qs = (typeof location !== 'undefined' && location.search) ? String(location.search) : '';
    if (/[?&]noLagTrim348=1(?:&|$)/i.test(qs)) off = true;
    if (W.localStorage && W.localStorage.getItem('glen_nolagtrim348') === '1') off = true;
  } catch (_) {}
  if (off) W.__noLagTrim348 = 1;
  W.__lagTrim348 = { ver: '1.2.348-lagtrim', on: off ? 0 : 1, off: off ? 1 : 0, menuCreditSkips: 0, foliageFastSkips: 0 };
  function pinTopNote() {
    try {
      var A = W.PATCH_NOTES;
      if (!Array.isArray(A)) return;
      var idx = A.findIndex(function (n) { return n && n.v === 'v1.2.401'; });
      if (idx > 0) { var item = A.splice(idx, 1)[0]; A.unshift(item); }
    } catch (_) {}
  }
  setTimeout(pinTopNote, 300);
  setTimeout(pinTopNote, 1500);
})(typeof window !== 'undefined' ? window : this);
