
/* GLX-FPIMMERSION1 (v1.2.336, Dezign): additive first-person environmental cues + live Highland compass bearing + tactile block-break ring burst.
 * Zero extra WebGL draw calls, zero arm-rig edits, calibrated to Scottish Highland palette (#3f4854 slate, #8ea8c2 frost).
 * Off-switches: window.__noFpImm = 1, ?noFpImm=1, or localStorage.glen_fpimm = 'off'. */
(function (W) {
  'use strict';
  if (W.__glxFpImmInit) return;
  W.__glxFpImmInit = 1;

  function isOff() {
    try {
      if (W.__noFpImm) return true;
      if (typeof location !== 'undefined' && /[?&]noFpImm=1(?:&|$)/i.test(location.search || '')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_fpimm') === 'off') return true;
    } catch (_) {}
    return false;
  }

  var U = W.__glxFpImm = {
    on: isOff() ? 0 : 1,
    ver: '1.2.336-fpimm1',
    dir: 'N',
    alt: 0,
    sprint: 0,
    frost: 0,
    lowHp: 0,
    breaks: 0,
    err: null
  };
  if (isOff()) return;

  var CSS = [
    /* Zero-cost peripheral environmental lens cues (center 100% clear) */
    '#glx-env-rim{',
    '  position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;',
    '  transition:opacity .35s ease-out;',
    '}',
    '#glx-env-rim.sprint{',
    '  opacity:1;',
    '  background:radial-gradient(ellipse 76% 78% at 50% 50%,rgba(0,0,0,0) 64%,rgba(12,18,24,.30) 100%);',
    '}',
    '#glx-env-rim.frost{',
    '  opacity:1;',
    '  background:radial-gradient(ellipse 74% 72% at 50% 50%,rgba(164,186,217,0) 62%,rgba(164,186,217,.22) 92%,rgba(220,236,252,.32) 100%);',
    '}',
    '#glx-env-rim.storm{',
    '  opacity:1;',
    '  background:radial-gradient(ellipse 78% 76% at 50% 50%,rgba(38,44,61,0) 64%,rgba(38,44,61,.26) 100%);',
    '}',
    '#glx-lowhp-rim{',
    '  position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;',
    '  background:radial-gradient(ellipse 72% 72% at 50% 50%,rgba(180,20,28,0) 58%,rgba(190,24,36,.34) 100%);',
    '  transition:opacity .25s ease-out;',
    '}',
    '#glx-lowhp-rim.on{opacity:1;animation:glxHpPulse 1.35s ease-in-out infinite;}',
    '@keyframes glxHpPulse{0%,100%{opacity:.45}50%{opacity:.95}}',
    /* Tactile block-break completion micro-burst around crosshair */
    '#glx-break-pop{',
    '  position:absolute;left:50%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;',
    '  border-radius:50%;border:2px solid #ffe27a;box-shadow:0 0 6px rgba(255,226,122,.7);',
    '  pointer-events:none;opacity:0;transform:scale(.65);',
    '}',
    '#glx-break-pop.pop{animation:glxBreakPop .22s ease-out forwards;}',
    '@keyframes glxBreakPop{0%{opacity:.95;transform:scale(.7)}100%{opacity:0;transform:scale(1.45)}}',
    /* Live Highland compass bearing pill tucked neatly inside #clockW (zero extra screen footprint) */
    '#glx-compass{',
    '  display:inline-flex;align-items:center;gap:3px;',
    '  padding:1px 5px;border-radius:5px;',
    '  background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.14);',
    '  font-size:10px;font-weight:800;letter-spacing:.05em;color:#f5efe0;',
    '}',
    '#glx-compass i{font-style:normal;color:#9ab4cc;font-weight:700;font-size:9.5px;}'
  ].join('\n');

  var DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  var envEl = null, hpEl = null, popEl = null, cmpEl = null;
  var prevMine = 0, lastDir = '', lastAlt = -9999;

  function ensureDom() {
    if (!document.getElementById('glx-fpimm1-css')) {
      var st = document.createElement('style');
      st.id = 'glx-fpimm1-css';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    if (!envEl && document.body) {
      envEl = document.getElementById('glx-env-rim');
      if (!envEl) {
        envEl = document.createElement('div');
        envEl.id = 'glx-env-rim';
        document.body.appendChild(envEl);
      }
    }
    if (!hpEl && document.body) {
      hpEl = document.getElementById('glx-lowhp-rim');
      if (!hpEl) {
        hpEl = document.createElement('div');
        hpEl.id = 'glx-lowhp-rim';
        document.body.appendChild(hpEl);
      }
    }
    var hud = document.getElementById('hud');
    if (hud && !popEl) {
      popEl = document.getElementById('glx-break-pop');
      if (!popEl) {
        popEl = document.createElement('div');
        popEl.id = 'glx-break-pop';
        hud.appendChild(popEl);
      }
    }
    var clk = document.getElementById('clockW');
    if (clk && !cmpEl) {
      cmpEl = document.getElementById('glx-compass');
      if (!cmpEl) {
        cmpEl = document.createElement('span');
        cmpEl.id = 'glx-compass';
        cmpEl.innerHTML = 'N<i>0m</i>';
        clk.appendChild(cmpEl);
      }
    }
  }

  function fireBreakPop() {
    if (!popEl) ensureDom();
    if (!popEl) return;
    popEl.classList.remove('pop');
    void popEl.offsetWidth;
    popEl.classList.add('pop');
    U.breaks++;
  }

  function tick() {
    try {
      if (isOff()) return;
      ensureDom();
      if (typeof started === 'undefined' || !started) return;

      /* 1) Live Highland compass bearing + altitude */
      if (cmpEl && typeof camera !== 'undefined' && camera && camera.rotation) {
        var yaw = (typeof P !== 'undefined' && P && typeof P.yaw === 'number') ? P.yaw : camera.rotation.y;
        var deg = ((-yaw * 180 / Math.PI) % 360 + 360) % 360;
        var dir = DIRS[Math.round(deg / 45) & 7];
        var alt = Math.round(camera.position ? camera.position.y : 0);
        if (dir !== lastDir || Math.abs(alt - lastAlt) >= 2) {
          lastDir = dir;
          lastAlt = alt;
          U.dir = dir;
          U.alt = alt;
          cmpEl.innerHTML = dir + '<i>' + alt + 'm</i>';
        }
      }

      /* 2) Environmental lens rim (frost > sprint > storm, zero-cost CSS) */
      if (envEl) {
        var sprintEl = document.getElementById('sprintTag');
        var isSprint = !!(sprintEl && sprintEl.classList.contains('on'));
        var isFrost = false;
        try {
          var snowY = (typeof SNOW_Y !== 'undefined') ? SNOW_Y : 38;
          if (typeof camera !== 'undefined' && camera && camera.position && camera.position.y > snowY) isFrost = true;
          if (W.__weatherState && W.__weatherState.snow > 0.2) isFrost = true;
        } catch (_) {}
        var isStorm = !!(W.__weatherState && (W.__weatherState.storm > 0.25 || W.__weatherState.rain > 0.45));
        U.sprint = isSprint ? 1 : 0;
        U.frost = isFrost ? 1 : 0;
        envEl.classList.toggle('frost', isFrost);
        envEl.classList.toggle('sprint', !isFrost && isSprint);
        envEl.classList.toggle('storm', !isFrost && !isSprint && isStorm);
      }

      /* 3) Low-health gentle peripheral heartbeat */
      if (hpEl) {
        var heartsEl = document.getElementById('hearts');
        var low = !!(heartsEl && heartsEl.classList.contains('low'));
        U.lowHp = low ? 1 : 0;
        hpEl.classList.toggle('on', low);
      }

      /* 4) Tactile block-break completion micro-burst */
      var curMine = (W.__glxFpHud && typeof W.__glxFpHud.mining === 'number') ? W.__glxFpHud.mining : 0;
      if (prevMine >= 0.72 && curMine <= 0.02) {
        fireBreakPop();
      }
      prevMine = curMine;
    } catch (e) {
      U.err = String((e && e.message) || e);
    }
  }

  function init() {
    ensureDom();
    /* Lightweight 6Hz observer — zero per-frame WebGL or layout cost */
    setInterval(tick, 160);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);

