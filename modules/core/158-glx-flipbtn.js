
/* GLX-FLIPBTN (v1.2.281): the on-screen Full screen button becomes a rotate/flip button.
   Each tap switches between upright (portrait) and sideways (landscape): it goes full screen first if needed
   (Android only allows screen.orientation.lock in full screen), then locks the other orientation.
   While you choose upright, the old "Rotate your phone" landscape-only cover (GLX-LAND1293) is held off so you can play upright.
   If locking is not supported or refused, nothing breaks: the button just does nothing harmful.
   Old full screen code is not deleted. Off: ?noFlipBtn=1 or window.__noFlipBtn = 1 (old Full screen button). */
(function flipBtn(W) {
  var off = false;
  try { off = !!W.__noFlipBtn || /[?&]noFlipBtn=1\b/.test(location.search); } catch (_) {}
  var F = W.__flipBtn = {on: !off, want: null, taps: 0, locked: 0, refused: 0};
  if (off) return;
  var ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3.5 9.5A9 9 0 0 1 6 5.2"/><path d="M3.2 6.2l.3 3.4 3.3-.6"/><path d="M20.5 14.5A9 9 0 0 1 18 18.8"/><path d="M20.8 17.8l-.3-3.4-3.3.6"/></svg>';
  function isPortrait() { return (W.innerWidth || 0) < (W.innerHeight || 0); }
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function ensureFs(cb) {
    try {
      if (fsEl()) { cb(); return; }
      var el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) { cb(); return; }
      var p = req.call(el);
      if (p && p.then) p.then(cb, cb); else cb();
    } catch (_) { cb(); }
  }
  function lock(mode) {
    try {
      var o = (W.screen && (W.screen.orientation || W.screen.mozOrientation)) || null;
      if (o && typeof o.lock === 'function') {
        var p = o.lock(mode);
        if (p && p.then) p.then(function () { F.locked++; }, function () { F.refused++; });
      } else F.refused++;
    } catch (_) { F.refused++; }
  }
  function setPortraitAllowed(on) {
    try {
      var L = W.__glenLandscape; if (!L) return;
      if (!L.__flipWrap && typeof L.sync === 'function') {
        var os = L.sync;
        var ws = function () { var r = os.apply(this, arguments); try { release(); } catch (_) {} return r; };
        L.__flipWrap = 1; L.__flipOrigSync = os; L.sync = ws;
      }
      F.allowPortrait = !!on;
      release();
    } catch (e) { F.err = String(e); }
  }
  function release() {
    if (!F.allowPortrait) return;
    var L = W.__glenLandscape;
    var wasBlocked = !!(L && L.blocked);
    if (L) L.blocked = false;
    hideCover();
    if (wasBlocked) { try { if (typeof resize === 'function') resize(); } catch (_) {} }
  }
  function hideCover() {
    if (!F.allowPortrait) return;
    try { var el = document.getElementById('glenRotate'); if (el && el.classList.contains('on')) { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); } } catch (_) {}
    try { document.documentElement.classList.remove('glen-portrait-lock'); } catch (_) {}
  }
  // The early landscape script listens with its own local sync, so keep clearing its cover while upright is chosen.
  try { const _rel = () => { try { if (F.allowPortrait) release(); } catch (_) {} }; W.addEventListener('resize', _rel); W.addEventListener('orientationchange', _rel); } catch (_) {}
  function tap(e) {
    try { if (e) { e.stopPropagation(); e.preventDefault(); } } catch (_) {}
    F.taps++;
    var cur = F.want || (isPortrait() ? 'portrait' : 'landscape');
    var want = cur === 'portrait' ? 'landscape' : 'portrait';
    F.want = want;
    setPortraitAllowed(want === 'portrait');
    ensureFs(function () { lock(want); });
  }
  function setup() {
    var b = document.getElementById('fsBtn');
    if (!b || b.__flip) return !!b;
    // v1.2.282: keep the Full screen button; the flip button is a separate button placed to its left.
    var nb = b.cloneNode(false);
    nb.id = 'flipBtn';
    nb.__flip = 1; nb.innerHTML = ICON; nb.title = 'Flip: upright or sideways'; nb.setAttribute('aria-label', 'Flip between upright and sideways');
    nb.dataset.testid = 'flip-orientation-button';
    b.parentNode.insertBefore(nb, b);
    nb.addEventListener('click', tap);
    try {
      var st = document.createElement('style');
      st.textContent = '#flipBtn{position:fixed;z-index:2147483002;width:40px;height:40px;border-radius:10px;display:block!important}'
        + '#flipBtn svg{display:block;margin:auto;pointer-events:none}#fsBtn{z-index:2147483002!important;display:block!important}'
        + 'body.fs #fsBtn{display:block!important}';
      (function place() {
        try {
          var f = document.getElementById('fsBtn'), k = document.getElementById('flipBtn');
          if (f && k) {
            var r = f.getBoundingClientRect();
            if (r.width) { k.style.top = r.top + 'px'; k.style.right = (window.innerWidth - r.left + 8) + 'px'; }
          }
        } catch (_) {}
        if (W.__noLoadFix330) { try { window.requestAnimationFrame(place); } catch (_) {} }
        else if (!W.__flipPlaced330) { W.__flipPlaced330 = 1; try { W.addEventListener('resize', place); W.addEventListener('orientationchange', place); setTimeout(place, 800); } catch (_) {} }
      })();
      document.head.appendChild(st);
    } catch (_) {}
    F.ready = 1;
    return true;
  }
  if (!setup()) { var iv = setInterval(function () { if (setup()) clearInterval(iv); }, 500); setTimeout(function () { clearInterval(iv); }, 60000); }
})(typeof window !== 'undefined' ? window : this);
