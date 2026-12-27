
/* GLX-TARDIS-HUD-357 (v1.2.357, Dezign):
   Strictly additive (+N / -0) polish for TARDIS flight controls, clansman subtitles & chat,
   and zero-lag TARDIS helm telemetry & vortex edge vignette on Nothing Phone (844x390) + desktop/TV.
   Off-switch: ?noTardisHud357=1 or window.__noTardisHud357 = 1.
   Zero backdrop-filter, zero blur, zero blend modes, zero per-frame loops, compass untouched (OFF by default). */
(function () {
  var W = typeof window !== 'undefined' ? window : globalThis;
  var D = typeof document !== 'undefined' ? document : null;
  if (!W || !D || W.__tardisHud357) return;

  function isOff() {
    try {
      if (W.__noTardisHud357) return true;
      var qs = (typeof location !== 'undefined' && location.search) ? location.search : '';
      if (/[?&]noTardisHud357=(1|true)(?:&|$)/i.test(qs)) return true;
    } catch (_) {}
    return false;
  }

  var U = W.__tardisHud357 = {
    ver: '1.2.357',
    on: 0,
    off: 0,
    phone: 0,
    flying: 0,
    inVortex: 0,
    boostHold: 0,
    err: null
  };

  if (isOff()) { U.off = 1; return; }

  var STYLE_ID = 'glx-tardis-hud-357-css';
  var VFX_ID = 'glx-tardis-vfx-357';
  var TEL_ID = 'tardisHudTel357';
  var styleEl = null;
  var vfxEl = null;
  var telEl = null;
  var wiredHud = null;
  var lastTelTxt = '';
  var lastVfxMode = '';
  var lastPx = null, lastPz = null, lastPy = null, lastTs = 0;
  var smoothSpd = 0;

  var CSS = [
    /* --- 1. Cohesive crisp styling (all viewports, zero blur lag) --- */
    'html.glx-th357-on #glx-clan-sub-349{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '  background:rgba(10,16,13,.92)!important;',
    '  border:1.5px solid rgba(224,180,76,.84)!important;',
    '  box-shadow:0 4px 14px rgba(0,0,0,.52)!important;',
    '  font-family:system-ui,"Segoe UI",sans-serif!important;',
    '  contain:layout style;',
    '}',
    'html.glx-th357-on #glx-clan-chat-349{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '  background:rgba(10,16,13,.95)!important;',
    '  border:1.5px solid rgba(224,180,76,.88)!important;',
    '  box-shadow:0 6px 18px rgba(0,0,0,.6)!important;',
    '  font-family:system-ui,"Segoe UI",sans-serif!important;',
    '  contain:layout style;',
    '}',
    'html.glx-th357-on #glx-clan-talk-btn-349{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '  background:rgba(12,20,16,.92)!important;',
    '  border:1.5px solid rgba(224,180,76,.86)!important;',
    '  box-shadow:0 3px 10px rgba(0,0,0,.45)!important;',
    '  touch-action:manipulation!important;',
    '}',
    'html.glx-th357-on #tardisFlyTop347{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '  background:rgba(13,10,7,.90)!important;',
    '  border:1.5px solid rgba(224,180,76,.88)!important;',
    '  box-shadow:0 3px 12px rgba(0,0,0,.5)!important;',
    '  font-family:system-ui,"Segoe UI",sans-serif!important;',
    '  white-space:nowrap;',
    '  contain:layout style;',
    '}',
    'html.glx-th357-on #tardisHudTel357{',
    '  display:inline-flex;align-items:center;gap:6px;margin-left:2px;',
    '  color:#c9d9eb;font-size:11px;font-weight:700;letter-spacing:.03em;',
    '}',
    'html.glx-th357-on #tardisHudTel357 .led{',
    '  width:7px;height:7px;border-radius:50%;background:#48d6ff;flex:none;',
    '  transition:background-color .15s ease;',
    '}',
    'html.glx-th357-on.glx-th357-vortex #tardisHudTel357 .led{background:#66e0ff;}',
    'html.glx-th357-on.glx-th357-boost #tardisHudTel357 .led{background:#ffd257;}',
    'html.glx-th357-on #tardisFlyBar347{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '  background:rgba(13,10,7,.88)!important;',
    '  border:1.5px solid rgba(224,180,76,.84)!important;',
    '  box-shadow:0 4px 16px rgba(0,0,0,.54)!important;',
    '  font-family:system-ui,"Segoe UI",sans-serif!important;',
    '  contain:layout style;',
    '}',
    'html.glx-th357-on #tardisFlyBar347 button{',
    '  font-family:system-ui,"Segoe UI",sans-serif!important;',
    '  letter-spacing:.01em;transition:transform .08s ease,border-color .12s ease,background .12s ease;',
    '}',
    'html.glx-th357-on #tardisFlyBar347 button[data-act="spin"],',
    'html.glx-th357-on #tardisFlyBar347 button[data-act="view"],',
    'html.glx-th357-on #tardisFlyBar347 button[data-act="vortex"],',
    'html.glx-th357-on #tardisFlyBar347 button[data-act="land"]{',
    '  touch-action:manipulation!important;',
    '}',
    'html.glx-th357-on #tardisFlyBar347 button.glx-hold-on{',
    '  transform:scale(.95)!important;',
    '  border-color:#fff0b3!important;',
    '  background:linear-gradient(180deg,#e6b03c,#9e6b14)!important;',
    '  color:#170d03!important;',
    '}',
    'html.glx-th357-on #tardisPrompt347{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;',
    '  background:rgba(14,10,7,.92)!important;',
    '  border:1.5px solid rgba(224,180,76,.86)!important;',
    '  box-shadow:0 4px 14px rgba(0,0,0,.5)!important;',
    '  font-family:system-ui,"Segoe UI",sans-serif!important;',
    '}',

    /* --- 2. Zero-lag TARDIS Vortex & Boost edge vignette (opacity only, no blur/blend) --- */
    '#' + VFX_ID + '{',
    '  position:fixed;inset:0;pointer-events:none;z-index:250;opacity:0;',
    '  transition:opacity .22s ease;',
    '}',
    'html.glx-th357-on.glx-th357-vortex #' + VFX_ID + '{',
    '  opacity:1;',
    '  background:radial-gradient(ellipse at center,rgba(12,48,128,0) 58%,rgba(26,112,235,.22) 86%,rgba(84,196,255,.36) 100%);',
    '}',
    'html.glx-th357-on.glx-th357-boost:not(.glx-th357-vortex) #' + VFX_ID + '{',
    '  opacity:1;',
    '  background:radial-gradient(ellipse at center,rgba(120,76,12,0) 64%,rgba(228,172,56,.18) 90%,rgba(255,214,102,.30) 100%);',
    '}',

    /* --- 3. Nothing Phone landscape (844x390 & similar <= 500px height): ZERO-OVERLAP LAYOUT --- */
    '@media (orientation:landscape) and (max-height:500px){',
    /* Talk to Clansman button: move out of top-right shoulder button zone (bRB/bMine sit at top:60px right:12..146) */
    '  html.glx-th357-on #glx-clan-talk-btn-349{',
    '    top:calc(8px + var(--sat))!important;right:156px!important;left:auto!important;',
    '    padding:5px 10px!important;font-size:11px!important;min-height:28px!important;',
    '  }',
    /* Clansman subtitle in normal 1P gameplay: centered in safe middle corridor (x ~262..582), above hotbar/statBar/itemName */
    '  html.glx-th357-on #glx-clan-sub-349{',
    '    left:53%!important;bottom:104px!important;top:auto!important;',
    '    transform:translateX(-50%)!important;',
    '    width:min(340px,calc(100vw - 480px))!important;min-width:260px!important;max-width:348px!important;',
    '    padding:6px 10px!important;border-radius:10px!important;',
    '  }',
    '  html.glx-th357-on #glx-clan-sub-349 .hdr{font-size:10.5px!important;margin-bottom:2px!important;}',
    '  html.glx-th357-on #glx-clan-sub-349 .meta{font-size:10px!important;}',
    '  html.glx-th357-on #glx-clan-sub-349 .line{font-size:11.5px!important;line-height:1.28!important;}',

    /* Clansman chat panel in normal 1P gameplay: centered in safe corridor, above hotbar/statBar/itemName */
    '  html.glx-th357-on #glx-clan-chat-349{',
    '    left:53%!important;bottom:102px!important;top:auto!important;',
    '    transform:translateX(-50%)!important;',
    '    width:min(344px,calc(100vw - 476px))!important;min-width:268px!important;max-width:356px!important;',
    '    padding:6px 9px!important;border-radius:11px!important;',
    '  }',
    '  html.glx-th357-on #glx-clan-chat-349 .top{margin-bottom:4px!important;font-size:11px!important;}',
    '  html.glx-th357-on #glx-clan-input-349{padding:5px 8px!important;font-size:12px!important;min-height:28px!important;}',
    '  html.glx-th357-on #glx-clan-send-349{padding:5px 11px!important;font-size:11.5px!important;min-height:28px!important;touch-action:manipulation!important;}',

    /* When chat is open during 1P gameplay, lift subtitle cleanly above chat */
    '  html.glx-th357-on.glx-th357-chat-open:not(.glx-th357-flying) #glx-clan-sub-349{',
    '    bottom:182px!important;top:auto!important;',
    '  }',

    /* TARDIS context prompt bar (outside near TARDIS): compact in safe corridor */
    '  html.glx-th357-on #tardisPrompt347{',
    '    left:53%!important;bottom:102px!important;transform:translateX(-50%)!important;',
    '    padding:5px 9px!important;gap:6px!important;border-radius:11px!important;max-width:356px!important;',
    '  }',
    '  html.glx-th357-on #tardisPrompt347 button{padding:5px 9px!important;font-size:11.5px!important;min-height:30px!important;touch-action:manipulation!important;}',
    '  html.glx-th357-on.glx-th357-prompt-open:not(.glx-th357-flying):not(.glx-th357-chat-open) #glx-clan-sub-349{',
    '    bottom:154px!important;',
    '  }',

    /* TARDIS Flight Top Telemetry Pill: sits cleanly below Open Map button (y 36..70) */
    '  html.glx-th357-on #tardisFlyTop347{',
    '    top:calc(74px + var(--sat))!important;left:50%!important;transform:translateX(-50%)!important;',
    '    padding:4px 10px!important;gap:6px!important;border-radius:10px!important;',
    '    font-size:11px!important;line-height:1.15!important;',
    '  }',
    '  html.glx-th357-on #tardisHudTel357{font-size:10.5px!important;gap:5px!important;}',

    /* TARDIS Auto-Fly Trip Pill: sits cleanly below TARDIS top pill */
    '  html.glx-th357-on #tardisTripPill348{',
    '    top:calc(104px + var(--sat))!important;left:50%!important;transform:translateX(-50%)!important;',
    '    padding:4px 10px!important;font-size:11px!important;',
    '  }',
    '  html.glx-th357-on #tardisTripPill348 button{min-height:26px!important;padding:3px 9px!important;font-size:11px!important;}',

    /* TARDIS Flight Control Dock: ergonomic 2-row compact grid in safe center corridor (x ~269..625, y ~225..305) */
    '  html.glx-th357-on #tardisFlyBar347{',
    '    left:53%!important;bottom:84px!important;top:auto!important;transform:translateX(-50%)!important;',
    '    display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;',
    '    gap:5px!important;padding:6px 7px!important;border-radius:12px!important;',
    '    width:min(356px,calc(100vw - 460px))!important;min-width:316px!important;max-width:360px!important;',
    '  }',
    '  html.glx-th357-on #tardisFlyBar347 button{',
    '    padding:5px 4px!important;font-size:10.5px!important;line-height:1.1!important;',
    '    border-radius:8px!important;min-height:31px!important;white-space:nowrap!important;',
    '    overflow:hidden!important;text-overflow:ellipsis!important;',
    '  }',
    '  html.glx-th357-on #tardisFlyBar347 button[data-act="vortex"]{grid-column:span 2!important;}',

    /* Hide transient item-name pill while actively flying TARDIS so flight dock never overlaps it */
    '  html.glx-th357-on.glx-th357-flying #itemName{display:none!important;}',
    /* Hide transient item-name pill while clansman chat / TARDIS prompt is open so it never shows through them */
    '  html.glx-th357-on.glx-th357-chat-open #itemName,',
    '  html.glx-th357-on.glx-th357-prompt-open #itemName{display:none!important;}',
    /* Hide the TARDIS proximity prompt while clansman chat is open (it sits behind the chat panel) */
    '  html.glx-th357-on.glx-th357-chat-open #tardisPrompt347{display:none!important;}',

    /* Subtitle during TARDIS flight: lifted cleanly above flight dock (y ~158..218) */
    '  html.glx-th357-on.glx-th357-flying:not(.glx-th357-chat-open) #glx-clan-sub-349{',
    '    bottom:172px!important;top:auto!important;',
    '  }',

    /* Chat + Subtitle simultaneously during TARDIS flight: chat above dock (y ~156..218), subtitle compact under top telemetry (y ~104..150) */
    '  html.glx-th357-on.glx-th357-flying.glx-th357-chat-open #glx-clan-chat-349{',
    '    bottom:170px!important;top:auto!important;',
    '  }',
    '  html.glx-th357-on.glx-th357-flying.glx-th357-chat-open #glx-clan-sub-349{',
    '    top:calc(104px + var(--sat))!important;bottom:auto!important;',
    '    padding:4px 9px!important;',
    '  }',
    '  html.glx-th357-on.glx-th357-flying.glx-th357-chat-open #glx-clan-sub-349 .line{',
    '    font-size:11px!important;line-height:1.2!important;',
    '    display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;',
    '  }',
    '  html.glx-th357-on.glx-th357-flying.glx-th357-chat-open #glx-clan-sub-349 .hdr{',
    '    margin-bottom:1px!important;',
    '  }',
    '}'
  ].join('\n');

  function ensureStyle() {
    if (styleEl && styleEl.parentNode) return;
    styleEl = D.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = D.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.textContent = CSS;
      (D.head || D.documentElement).appendChild(styleEl);
    }
  }

  function ensureVfx() {
    if (!D.body) return;
    if (!vfxEl || !vfxEl.isConnected) {
      vfxEl = D.getElementById(VFX_ID);
      if (!vfxEl) {
        vfxEl = D.createElement('div');
        vfxEl.id = VFX_ID;
        D.body.appendChild(vfxEl);
      }
    }
  }

  function ensureTelemetry() {
    var topBar = D.getElementById('tardisFlyTop347');
    if (!topBar) return null;
    if (!telEl || !telEl.isConnected) {
      telEl = D.getElementById(TEL_ID);
      if (!telEl) {
        telEl = D.createElement('span');
        telEl.id = TEL_ID;
        telEl.innerHTML = '· <span class="led"></span><span class="txt">SPD 0 · HDG N</span>';
        topBar.appendChild(telEl);
      }
    }
    return telEl;
  }

  function wireHoldFeedback() {
    var bar = D.getElementById('tardisFlyBar347');
    if (!bar || wiredHud === bar) return;
    wiredHud = bar;
    var holdActs = ['up', 'down', 'boost'];
    for (var i = 0; i < holdActs.length; i++) {
      (function (act) {
        var btn = bar.querySelector('button[data-act="' + act + '"]');
        if (!btn) return;
        var on = function () {
          btn.classList.add('glx-hold-on');
          if (act === 'boost') {
            U.boostHold = 1;
            D.documentElement.classList.add('glx-th357-boost');
          }
        };
        var off = function () {
          btn.classList.remove('glx-hold-on');
          if (act === 'boost') {
            U.boostHold = 0;
            D.documentElement.classList.remove('glx-th357-boost');
          }
        };
        btn.addEventListener('pointerdown', on, { passive: true });
        btn.addEventListener('pointerup', off, { passive: true });
        btn.addEventListener('pointercancel', off, { passive: true });
        btn.addEventListener('pointerleave', off, { passive: true });
      })(holdActs[i]);
    }
  }

  var DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function headingLabel(rad) {
    var deg = ((-rad * 180 / Math.PI) % 360 + 360) % 360;
    return DIRS[Math.round(deg / 45) % 8];
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    var st = el.style && el.style.display;
    if (st === 'none') return false;
    if (st && st !== '') return true;
    try { return getComputedStyle(el).display !== 'none'; } catch (_) { return false; }
  }

  function syncState() {
    try {
      if (isOff()) { disable(); return; }
      ensureStyle();
      ensureVfx();
      var de = D.documentElement;
      de.classList.add('glx-th357-on');
      U.on = 1;
      U.phone = (W.innerHeight <= 500 && W.innerWidth > W.innerHeight) ? 1 : 0;

      var dim = W.__tardisDim347;
      var flyHud = D.getElementById('tardisFlyHud347');
      var flying = !!(dim && dim.flying) || isVisible(flyHud);
      var inVortex = !!(dim && dim.inVortex);
      var chatOpen = isVisible(D.getElementById('glx-clan-chat-349'));
      var promptOpen = !flying && isVisible(D.getElementById('tardisPrompt347'));

      U.flying = flying ? 1 : 0;
      U.inVortex = inVortex ? 1 : 0;

      de.classList.toggle('glx-th357-flying', flying);
      de.classList.toggle('glx-th357-vortex', flying && inVortex);
      de.classList.toggle('glx-th357-chat-open', chatOpen);
      de.classList.toggle('glx-th357-prompt-open', promptOpen);
      if (!flying && U.boostHold) {
        U.boostHold = 0;
        de.classList.remove('glx-th357-boost');
      }

      if (flying) {
        wireHoldFeedback();
        var tel = ensureTelemetry();
        if (tel) {
          var txtEl = tel.querySelector('.txt');
          var now = performance.now();
          var T = W.__tbox;
          var spd = 0;
          if (T && T.S) {
            if (lastPx !== null && now > lastTs) {
              var dt = Math.max(0.05, (now - lastTs) / 1000);
              var dist = Math.hypot(T.S.x - lastPx, T.S.y - lastPy, T.S.z - lastPz);
              spd = dist / dt;
            }
            lastPx = T.S.x; lastPy = T.S.y; lastPz = T.S.z; lastTs = now;
          }
          smoothSpd = smoothSpd * 0.55 + spd * 0.45;
          var hdg = (dim && typeof dim.flyHeading === 'number') ? headingLabel(dim.flyHeading) : 'N';
          var nextTxt = inVortex ? ('WARP · HDG ' + hdg) : ('SPD ' + Math.round(smoothSpd) + ' · HDG ' + hdg);
          if (txtEl && nextTxt !== lastTelTxt) {
            lastTelTxt = nextTxt;
            txtEl.textContent = nextTxt;
          }
        }
      } else {
        lastPx = null; lastTs = 0; smoothSpd = 0;
      }
    } catch (e) {
      U.err = String(e && e.message || e);
    }
  }

  function disable() {
    try {
      var de = D.documentElement;
      de.classList.remove('glx-th357-on', 'glx-th357-flying', 'glx-th357-vortex', 'glx-th357-boost', 'glx-th357-chat-open', 'glx-th357-prompt-open');
      if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
      if (vfxEl && vfxEl.parentNode) vfxEl.parentNode.removeChild(vfxEl);
      if (telEl && telEl.parentNode) telEl.parentNode.removeChild(telEl);
      styleEl = null; vfxEl = null; telEl = null;
    } catch (_) {}
    U.on = 0; U.off = 1;
  }

  U.sync = syncState;
  U.disable = disable;

  var iv = null;
  function boot() {
    syncState();
    if (iv) clearInterval(iv);
    iv = setInterval(syncState, 250);
    try { W.addEventListener('resize', syncState, { passive: true }); } catch (_) {}
    try { W.addEventListener('orientationchange', function () { setTimeout(syncState, 200); }, { passive: true }); } catch (_) {}
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
