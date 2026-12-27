
/* GLX-LAND1293: phones stay in landscape from the loading screen onward.
   Desktop and TV are not touched. The loading meter keeps running under the overlay. */
(function land1293early(){
  try {
    var W = window;
    var U = W.__glenLandscape = W.__glenLandscape || {
      err: null, phone: false, portrait: false, blocked: false, shown: 0, hides: 0,
      skippedResize: 0, locks: 0, fs: 0, laidLandscape: 0, lastW: 0, lastH: 0
    };
    var ERR = function (w, e) { if (!U.err) U.err = w + ' ' + String(e && e.message || e).slice(0, 220); };
    function isTv() {
      try {
        var ua = navigator.userAgent || '';
        return /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku|Viera|PlayStation|Xbox|Nintendo/i.test(ua);
      } catch (_) { return false; }
    }
    function isPhone() {
      try {
        if (W.__glenForcePhone) return true;
        if (W.__glenForceDesktop) return false;
        if (isTv()) return false;
        var ua = navigator.userAgent || '';
        if (/Windows NT|Macintosh|X11; Linux x86_64|X11; Ubuntu|CrOS|Fedora|Debian/i.test(ua) && !/Mobile|Android|iPhone|iPod/i.test(ua)) return false;
        if (/iPhone|iPod|Android.+Mobile|Opera Mini|IEMobile|BlackBerry|webOS/i.test(ua)) return true;
        var coarse = false, noHover = false;
        try { coarse = matchMedia('(pointer: coarse)').matches; } catch (_) {}
        try { noHover = matchMedia('(hover: none)').matches; } catch (_) {}
        var sw = (screen && screen.width) || W.innerWidth || 0;
        var sh = (screen && screen.height) || W.innerHeight || 0;
        var short = Math.min(sw, sh);
        if (coarse && noHover && short && short <= 620) return true;
        return false;
      } catch (e) { ERR('phone', e); return false; }
    }
    function isPortrait() {
      /* The layout viewport is what glitches positioning. Prefer it over
         screen.orientation, which can lag or stay stale after a resize. */
      var vw = W.innerWidth || 0, vh = W.innerHeight || 0;
      if (vw && vh) return vw < vh;
      try {
        var vv = W.visualViewport;
        if (vv && vv.width && vv.height) return vv.width < vv.height;
      } catch (_) {}
      try {
        var o = screen.orientation || screen.mozOrientation || screen.msOrientation;
        if (o && typeof o.type === 'string') return o.type.indexOf('portrait') === 0;
        if (typeof o === 'string') return o.indexOf('portrait') === 0;
      } catch (_) {}
      return false;
    }
    function mount() {
      try {
        if (document.getElementById('glenRotate')) return document.getElementById('glenRotate');
        var el = document.createElement('div');
        el.id = 'glenRotate';
        el.setAttribute('data-testid', 'rotate-phone-overlay');
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-live', 'polite');
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<div class="glen-rot-ico" aria-hidden="true"><svg viewBox="0 0 64 64" width="86" height="86" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><rect x="18" y="8" width="28" height="48" rx="5"/><path d="M8 28c-2 8 2 20 14 24"/><path d="M56 36c2-8-2-20-14-24"/><path d="M8 28l-5 8M8 28l8 3"/><path d="M56 36l5-8M56 36l-8-3"/></svg></div><div class="glen-rot-msg">Rotate your phone</div><div class="glen-rot-sub">Glencraft plays in landscape</div><button type="button" id="glenPlayAnyway" data-testid="play-anyway-button">Play anyway</button>';
        (document.body || document.documentElement).appendChild(el);
        var isAnyway = function (e) { var t = e && e.target; return !!(t && t.closest && t.closest('#glenPlayAnyway')); };
        var isCornerBtn = function (e) { var t = e && e.target; return !!(t && t.closest && t.closest('#fsBtn,#flipBtn')); };
        var onAnyway = function (e) {
          try { e.preventDefault(); e.stopPropagation(); } catch (_) {}
          try { localStorage.setItem('glen_play_anyway', '1'); } catch (_) {}
          U.playAnyway = true;
          try { sync(); } catch (_) {}
          try { resumeLayout(); } catch (_) {}
        };
        el.addEventListener('pointerdown', function (e) { if (isCornerBtn(e)) return; if (isAnyway(e)) { onAnyway(e); return; } try { e.preventDefault(); e.stopPropagation(); if (U.requestLock) U.requestLock(); } catch (_) {} }, true);
        el.addEventListener('click', function (e) { if (isCornerBtn(e)) return; if (isAnyway(e)) { onAnyway(e); return; } try { e.preventDefault(); e.stopPropagation(); if (U.requestLock) U.requestLock(); } catch (_) {} }, true);
        /* v1.2.282: body is position:fixed, so its buttons can never paint above this <html>-level overlay.
           Move the Full screen + flip buttons into the overlay so both stay visible and tappable. */
        U.liftButtons = function () {
          try {
            var f = document.getElementById('fsBtn'), k = document.getElementById('flipBtn');
            var on = el.classList.contains('on');
            [k, f].forEach(function (b) {
              if (!b) return;
              if (on && b.parentNode !== el) el.appendChild(b);
              if (!on && b.parentNode === el) document.body.appendChild(b);
            });
          } catch (_) {}
        };
        try { new MutationObserver(U.liftButtons).observe(el, {attributes: true, attributeFilter: ['class']}); } catch (_) {}
        setInterval(U.liftButtons, 500);
        return el;
      } catch (e) { ERR('mount', e); return null; }
    }
    function setShown(on) {
      try {
        var el = mount();
        if (!el) return;
        if (on) {
          if (!el.classList.contains('on')) U.shown++;
          el.classList.add('on');
          el.setAttribute('aria-hidden', 'false');
          try { document.documentElement.classList.add('glen-portrait-lock'); } catch (_) {}
        } else {
          if (el.classList.contains('on')) U.hides++;
          el.classList.remove('on');
          el.setAttribute('aria-hidden', 'true');
          try { document.documentElement.classList.remove('glen-portrait-lock'); } catch (_) {}
        }
      } catch (e) { ERR('setShown', e); }
    }
    function holdLandscapeSize() {
      try {
        var w = Math.max(W.innerWidth || 0, W.innerHeight || 0);
        var h = Math.min(W.innerWidth || 0, W.innerHeight || 0);
        if (w < 2 || h < 2) return;
        U.lastW = w; U.lastH = h;
        if (typeof renderer !== 'undefined' && renderer && renderer.setSize) {
          renderer.setSize(w, h, false);
          U.laidLandscape++;
        }
        if (typeof camera !== 'undefined' && camera) {
          camera.aspect = w / h;
          if (camera.updateProjectionMatrix) camera.updateProjectionMatrix();
        }
      } catch (e) { ERR('hold', e); }
    }
    function clearStickyInput() {
      try { if (typeof keys !== 'undefined' && keys) { for (var k in keys) keys[k] = false; } } catch (_) {}
      try { if (typeof jumpReq !== 'undefined') jumpReq = false; } catch (_) {}
      try { if (typeof tjx !== 'undefined') tjx = 0; if (typeof tjy !== 'undefined') tjy = 0; } catch (_) {}
    }
    function resumeLayout() {
      try {
        if (typeof resize === 'function') resize();
      } catch (e) { ERR('resumeResize', e); }
      try { W.dispatchEvent(new Event('resize')); } catch (_) {}
      try { if (W.__statPlace) W.__statPlace(); } catch (_) {}
      setTimeout(function () {
        try { if (typeof resize === 'function' && !U.blocked) resize(); } catch (_) {}
        try { if (!U.blocked) W.dispatchEvent(new Event('resize')); } catch (_) {}
        try { if (W.__statPlace && !U.blocked) W.__statPlace(); } catch (_) {}
      }, 60);
      setTimeout(function () {
        try { if (typeof resize === 'function' && !U.blocked) resize(); } catch (_) {}
        try { if (!U.blocked) W.dispatchEvent(new Event('resize')); } catch (_) {}
        try { if (W.__statPlace && !U.blocked) W.__statPlace(); } catch (_) {}
      }, 280);
    }
    function requestLock() {
      if (!isPhone()) return;
      var go = function () {
        try {
          var o = (screen && (screen.orientation || screen.mozOrientation)) || null;
          if (o && o.lock) {
            U.locks++;
            var p = o.lock('landscape');
            if (p && p.catch) p.catch(function () {});
          }
        } catch (_) {}
      };
      try {
        var el = document.documentElement;
        var req = el.requestFullscreen || el.webkitRequestFullscreen;
        var fsNow = document.fullscreenElement || document.webkitFullscreenElement;
        if (req && !fsNow) {
          U.fs++;
          try {
            var p = req.call(el);
            if (p && p.then) p.then(go).catch(function () { go(); });
            else go();
          } catch (_) { go(); }
        } else go();
      } catch (_) { go(); }
    }
    function sync() {
      try {
        U.phone = isPhone();
        U.portrait = isPortrait();
        var anyway = !!U.playAnyway;
        try { if (!anyway && localStorage.getItem('glen_play_anyway') === '1') { anyway = true; U.playAnyway = true; } } catch (_) {}
        var block = !!(U.phone && U.portrait && !anyway);
        var was = U.blocked;
        U.blocked = block;
        setShown(block);
        if (block) {
          clearStickyInput();
          holdLandscapeSize();
        } else if (was && !block) {
          resumeLayout();
        }
        return U;
      } catch (e) { ERR('sync', e); return U; }
    }
    U.isTv = isTv; U.isPhone = isPhone; U.isPortrait = isPortrait;
    U.sync = sync; U.requestLock = requestLock; U.resumeLayout = resumeLayout;
    U.holdLandscapeSize = holdLandscapeSize; U.mount = mount;
    mount();
    sync();
    try { W.addEventListener('resize', function () { sync(); }, true); } catch (_) {}
    try { W.addEventListener('orientationchange', function () { sync(); setTimeout(sync, 60); setTimeout(sync, 280); }); } catch (_) {}
    try { if (W.visualViewport) W.visualViewport.addEventListener('resize', function () { sync(); }); } catch (_) {}
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { try { mount(); sync(); } catch (_) {} });
    }
  } catch (e) {
    try { window.__glenLandscape = window.__glenLandscape || {}; window.__glenLandscape.err = String(e && e.message || e).slice(0, 220); } catch (_) {}
  }
})();
