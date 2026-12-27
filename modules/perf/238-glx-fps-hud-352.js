
/* GLX-FPS-HUD-352 (updated v1.2.355):
   1. Live FPS pill (#hudFPS) right beside top-left coordinates (#hudXYZ), 4 Hz updates, zero per-frame layout flushes.
   2. Crisp Phone Display Lock: keeps landscape & portrait DPR sharp (1.35-1.5 on high-DPR phones, never dropping to 0.8!). */
(function () {
  var W = typeof window !== 'undefined' ? window : globalThis;
  W.__noSmooth30_1469 = 1;
  var U = W.__fpsHud352 = { ver: '1.2.355', fps: 0, lockedDpr: 0, err: null };

  // 1. Live FPS pill
  var el = null, sp = null, lastXyzW = -1, lastXyzLen = -1, lastShow = false;
  function ensureEl() {
    if (el && el.isConnected) return el;
    var hud = document.getElementById('hud');
    if (!hud) return null;
    el = document.getElementById('hudFPS');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hudFPS';
      el.setAttribute('data-testid', 'hud-fps');
      el.innerHTML = '<span>--</span><i>FPS</i>';
      hud.appendChild(el);
    }
    sp = el.querySelector('span');
    return el;
  }

  function alignToCoords() {
    try {
      var xyz = document.getElementById('hudXYZ');
      if (!xyz || !el) return;
      var w = xyz.offsetWidth;
      if (w > 20 && w !== lastXyzW) {
        lastXyzW = w;
        el.style.left = (xyz.offsetLeft + w + 6) + 'px';
      }
    } catch (_) {}
  }

  var frames = 0, lastSample = performance.now(), lastText = '';
  function tickFps(now) {
    frames++;
    var dt = now - lastSample;
    if (dt >= 250) {
      var fps = Math.round((frames * 1000) / dt);
      U.fps = fps;
      frames = 0;
      lastSample = now;
      try {
        var on = (typeof started !== 'undefined' && !!started);
        if (ensureEl()) {
          if (on !== lastShow) {
            lastShow = on;
            el.style.display = on ? 'block' : 'none';
            if (on) { lastXyzW = -1; alignToCoords(); }
          }
          if (on && sp) {
            var _xEl = document.getElementById('hudXYZ'); var _xLen = _xEl ? _xEl.textContent.length : 0; if (lastXyzW <= 20 || _xLen !== lastXyzLen) { lastXyzLen = _xLen; alignToCoords(); }
            var txt = String(fps);
            if (txt !== lastText) {
              lastText = txt;
              sp.textContent = txt;
              sp.style.color = fps >= 55 ? '#86efac' : (fps >= 30 ? '#fde047' : '#fca5a5');
            }
          }
        }
      } catch (e) { U.err = String(e); }
    }
    requestAnimationFrame(tickFps);
  }
  tickFps.__tgFree = 1;
  requestAnimationFrame(tickFps);

  // 2. Crisp Phone Display Lock (stops dynamic-resolution scripts from dropping landscape DPR below 1.5!)
  function lockCrispDpr() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.setPixelRatio !== 'function') return false;
      var nat = W.devicePixelRatio || 1;
      var isPhone = (W.innerWidth <= 960 || W.innerHeight <= 960) && ((navigator.maxTouchPoints || 0) > 0 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''));
      if (!isPhone || nat < 1.5) return true;
      var minPr = Math.min(nat, W.__isIOS ? 1.0 : 1.35);
      var targetPr = Math.min(nat, W.__isIOS ? 1.25 : 1.5);
      if (!renderer.__crispDpr353) {
        var origSetPR = renderer.setPixelRatio.bind(renderer);
        renderer.setPixelRatio = function (pr) {
          var clamped = Math.max(minPr, Math.min(targetPr, Number(pr) || targetPr));
          U.lockedDpr = +clamped.toFixed(2);
          return origSetPR(clamped);
        };
        renderer.__crispDpr353 = 1;
      }
      var cur = typeof renderer.getPixelRatio === 'function' ? renderer.getPixelRatio() : 1;
      if (cur < minPr - 0.01 || cur > targetPr + 0.01) {
        renderer.setPixelRatio(targetPr);
        if (typeof resize === 'function') resize();
      } else {
        U.lockedDpr = +cur.toFixed(2);
      }
      return true;
    } catch (e) { U.err = String(e); return false; }
  }
  var dprTries = 0;
  var dprIv = setInterval(function () {
    if (lockCrispDpr() && ++dprTries >= 4) clearInterval(dprIv);
    else if (++dprTries > 30) clearInterval(dprIv);
  }, 500);
  W.addEventListener('orientationchange', function () { setTimeout(lockCrispDpr, 250); });
  W.addEventListener('resize', function () { setTimeout(lockCrispDpr, 200); });
})();
