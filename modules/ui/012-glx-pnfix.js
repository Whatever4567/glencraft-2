
/* GLX-PNFIX (v1.2.279): the Patch notes button always opens the CURRENT notes, while the game is still loading and from the loaded main menu (tap or controller).
   Cause: the current notes panel (GLX-C114, #pnUI) expects every notes entry to be a list, but the newest entries in window.PATCH_NOTES are plain text,
   so opening it crashed (n.map is not a function) and nothing showed. While the big page was still loading, before the current notes list further down the
   page had been read, the same panel opened with only its old built-in list (newest v1.2.0), which looked outdated.
   Fix: turn plain-text notes into a one-item list before the panel opens, and while the current notes list has not loaded yet, hold the press and open the
   current notes as soon as it has. The old GLX-C86 panel (#notesUI) stays hidden. Old code is not deleted.
   Off: ?noPnFix=1 or window.__noPnFix = 1. */
(function pnFix(W) {
  var off = false;
  try { off = !!W.__noPnFix || /[?&]noPnFix=1\b/.test(location.search); } catch (_) {}
  var U = W.__pnFix = {on: !off, fixed: 0, held: 0, opened: 0, wrapped: 0, err: null};
  if (off) return;
  var SEL = '#pnMenuBtn,#pnTitleBtn,#pnPauseBtn,#notesBtn,[data-testid="pause-icon-patch-notes"]';
  function notesArr(n) { return Array.isArray(n) ? n : (typeof n === 'string' && n.trim() ? [n] : (n == null ? [] : [String(n)])); }
  function normalize() {
    try {
      var A = W.PATCH_NOTES; if (Array.isArray(A)) for (var i = 0; i < A.length; i++) { var e = A[i]; if (e && typeof e === 'object' && !Array.isArray(e.notes)) { e.notes = notesArr(e.notes); U.fixed++; } }
      var N = W.NEW_NOTES; if (Array.isArray(N)) for (var j = 0; j < N.length; j++) { var f = N[j]; if (Array.isArray(f) && !Array.isArray(f[1])) f[1] = notesArr(f[1]); }
    } catch (e) { U.err = 'norm ' + e; }
  }
  function ready() { return Array.isArray(W.PATCH_NOTES) && W.PATCH_NOTES.length > 0; }
  function wrap() {
    try {
      var C = W.__c114; if (!C || typeof C.open !== 'function' || C.open.__pnFix) return;
      var o = C.open; var w = function () { normalize(); return o.apply(this, arguments); }; w.__pnFix = 1; w.__orig = o; C.open = w; U.wrapped++;
    } catch (e) { U.err = 'wrap ' + e; }
  }
  var pending = 0;
  function openNow() {
    wrap(); normalize();
    try { if (W.__c114 && typeof W.__c114.open === 'function') { W.__c114.open(); U.opened++; } } catch (e) { U.err = 'open ' + e; }
  }
  function request() {
    if (ready()) { openNow(); return; }
    U.held++;
    if (pending) return;
    var t0 = Date.now();
    pending = setInterval(function () {
      if (ready()) { clearInterval(pending); pending = 0; openNow(); }
      else if (document.readyState === 'complete' || Date.now() - t0 > 60000) { clearInterval(pending); pending = 0; if (ready()) openNow(); }
    }, 100);
  }
  // presses on any patch notes button: we open the current panel ourselves (old handlers are not run, old code stays)
  function onPress(e) {
    try {
      var t = e.target; if (!t || !t.closest) return;
      var b = t.closest(SEL); if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation();
      request();
    } catch (err) { U.err = 'press ' + err; }
  }
  document.addEventListener('click', onPress, true);
  // keep the old GLX-C86 panel from ever showing
  try { var st = document.createElement('style'); st.id = 'glx-pnfix-css'; st.textContent = '#notesUI{display:none!important}#pnUI{z-index:2147482000!important}'; (document.head || document.documentElement).appendChild(st); } catch (_) {}
  var iv = setInterval(wrap, 250); wrap();
  document.addEventListener('DOMContentLoaded', function () { wrap(); normalize(); });
  W.addEventListener('load', function () { wrap(); normalize(); setTimeout(function () { clearInterval(iv); }, 5000); });
})(window);
