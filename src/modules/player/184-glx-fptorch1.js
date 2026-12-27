
/* GLX-FPTORCH1 (v1.2.336, Dezign): additive first-person torch/lantern dynamic surface lighting + subtle firelight edge glow.
 * Calibrated to Scottish Highland lighting palette (#ff9b42 torch bounce, #3f4854 wet slate).
 * Off-switches: window.__noFpTorch = 1, ?noFpTorch=1, or localStorage.glen_fptorch = 'off'. */
(function (W) {
  'use strict';
  if (W.__glxFpTorchInit) return;
  W.__glxFpTorchInit = 1;

  function isOff() {
    try {
      if (W.__noFpTorch) return true;
      if (typeof location !== 'undefined' && /[?&]noFpTorch=1(?:&|$)/i.test(location.search || '')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_fptorch') === 'off') return true;
    } catch (_) {}
    return false;
  }

  var U = W.__glxFpTorch = {
    on: isOff() ? 0 : 1,
    ver: '1.2.336-fptorch1',
    active: 0,
    kind: 'none',
    intensity: 0,
    attached: 0,
    err: null
  };
  if (isOff()) return;

  var CSS = [
    '#glx-torch-glow{',
    '  position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;',
    '  background:radial-gradient(ellipse 68% 62% at 78% 82%,rgba(255,155,66,.22) 0%,rgba(255,128,38,.10) 42%,rgba(255,110,20,0) 76%);',
    '  transition:opacity .28s ease-out;',
    '}',
    '#glx-torch-glow.lantern{',
    '  background:radial-gradient(ellipse 64% 58% at 78% 82%,rgba(255,220,168,.20) 0%,rgba(255,195,120,.09) 44%,rgba(255,180,100,0) 76%);',
    '}'
  ].join('\n');

  var ptLight = null;
  var glowEl = null;
  var smoothK = 0;
  var lastT = 0;
  var rafId = 0;

  function getHeldKind() {
    try {
      if (typeof started === 'undefined' || !started) return 'none';
      if (typeof dead !== 'undefined' && dead) return 'none';
      if (typeof camMode !== 'undefined' && camMode !== 0) return 'none';
      var sid = (typeof selId !== 'undefined') ? selId : 0;
      var has = true;
      try {
        if (typeof MODE !== 'undefined' && MODE && !MODE.infinite && typeof inv !== 'undefined' && inv) {
          has = (inv[sid] || 0) > 0;
        }
      } catch (_) {}
      if (!has) return 'none';
      var torchId = (typeof T !== 'undefined' && T && T.TORCH) ? T.TORCH : 67;
      var qlanternId = (typeof T !== 'undefined' && T && T.QLANTERN) ? T.QLANTERN : 216;
      if (sid === torchId) return 'torch';
      if (sid === 161 || sid === qlanternId) return 'lantern';
    } catch (_) {}
    return 'none';
  }

  function ensureDomAndLight() {
    try {
      if (!document.getElementById('glx-fptorch1-css')) {
        var st = document.createElement('style');
        st.id = 'glx-fptorch1-css';
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
      }
      if (!glowEl) {
        glowEl = document.getElementById('glx-torch-glow');
        if (!glowEl && document.body) {
          glowEl = document.createElement('div');
          glowEl.id = 'glx-torch-glow';
          document.body.appendChild(glowEl);
        }
      }
      if (!ptLight && typeof THREE !== 'undefined' && THREE.PointLight && typeof camera !== 'undefined' && camera) {
        /* Camera-attached warm Highland flame PointLight — zero shadow map, zero per-frame matrix math */
        ptLight = new THREE.PointLight(0xff9b42, 0, 15.5, 1.5);
        ptLight.position.set(0.38, -0.14, -0.68);
        ptLight.userData.__glxFpTorch = 1;
        camera.add(ptLight);
        U.attached = 1;
      }
    } catch (e) {
      U.err = String((e && e.message) || e);
    }
  }

  function step() {
    var now = performance.now();
    try {
      if (isOff()) {
        if (ptLight) ptLight.intensity = 0;
        if (glowEl && glowShown) { glowEl.style.opacity = '0'; glowEl.style.display = 'none'; glowShown = false; }
        return;
      }
      if (!ptLight || !glowEl) ensureDomAndLight();
      var dt = lastT ? Math.min(0.1, (now - lastT) * 0.001) : 0.016;
      lastT = now;

      var kind = getHeldKind();
      U.kind = kind;
      var target = kind === 'none' ? 0 : 1;
      smoothK += (target - smoothK) * Math.min(1, dt * 8.5);
      if (smoothK < 0.004 && target === 0) smoothK = 0;

      if (smoothK <= 0) {
        if (U.active) {
          U.active = 0;
          U.intensity = 0;
          if (ptLight) ptLight.intensity = 0;
          if (glowEl && glowShown) { glowEl.style.opacity = '0'; glowEl.style.display = 'none'; glowShown = false; }
        }
        return;
      }

      U.active = 1;
      var t = now * 0.001;
      var isLantern = kind === 'lantern';

      /* Boost torchlight slightly in dusk/night/caves, keep subtle warm fill in daylight */
      var darkBoost = 1.0;
      try {
        if (typeof sunLight !== 'undefined' && sunLight && typeof sunLight.intensity === 'number') {
          var sunK = Math.max(0, Math.min(1, sunLight.intensity / 1.1));
          darkBoost = 1.38 - 0.48 * sunK;
        }
        if (typeof camera !== 'undefined' && camera && typeof SEA !== 'undefined' && camera.position.y < SEA - 1) {
          darkBoost = Math.max(darkBoost, 1.45);
        }
      } catch (_) {}

      /* Rain/storm wet-surface boost: firelight catches wet Highland slate */
      var wetBoost = 1.0;
      try {
        var ws = W.__weatherState;
        if (ws && (ws.rain > 0.15 || ws.storm > 0.15)) wetBoost = 1.12;
      } catch (_) {}

      var fl = isLantern
        ? (0.96 + 0.03 * Math.sin(t * 4.2) + 0.015 * Math.sin(t * 9.1))
        : (0.90 + 0.065 * Math.sin(t * 7.4) + 0.035 * Math.sin(t * 14.3));

      var inten = smoothK * (isLantern ? 1.85 : 2.15) * darkBoost * wetBoost * fl;
      U.intensity = +inten.toFixed(3);

      if (ptLight) {
        ptLight.intensity = inten;
        ptLight.position.set(0.38 + Math.sin(t * 3.1) * 0.028, -0.14 + Math.cos(t * 5.2) * 0.022, -0.68);
        if (isLantern) {
          ptLight.color.setRGB(1.0, 0.86, 0.66);
          ptLight.distance = 17.0;
        } else {
          ptLight.color.setRGB(1.0, 0.58 + 0.08 * fl, 0.24 + 0.05 * fl);
          ptLight.distance = 15.5;
        }
      }
      if (glowEl) {
        glowEl.classList.toggle('lantern', isLantern);
        var gOp = smoothK * Math.min(0.85, (0.28 + 0.26 * (darkBoost - 0.9)) * fl);
        glowEl.style.opacity = gOp.toFixed(3);
      }
    } catch (e) {
      U.err = String((e && e.message) || e);
    }
  }

  var timerId = 0;
  function init() {
    ensureDomAndLight();
    if (!timerId) timerId = setInterval(step, 50);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);

