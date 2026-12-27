
/* GLX-PHONE-HUD-339 (v1.2.339, Dezign): additive phone zero-lag HUD pass.
   1) Mali-G615 compositor shield on phone/touch: strips backdrop-filter blur from the .glass HUD pills (#vitals, #clockW, #toast)
      and #fsBtn/#flipBtn, sets every blend-mode overlay to normal, calms continuous filter/box-shadow keyframes,
      trims heavy multi-layer shadows on always-visible phone HUD, contain:layout style on static HUD boxes.
   2) Nothing Phone 844x390 landscape: Open Map button moved below VIEW/MENU, sonic status pill below it, shoulder
      buttons below the full-screen/flip buttons, item name lifted off the hearts/stat row, short-landscape menus
      capped to 100dvh with touch scrolling and 38px+ touch targets.
   3) Compass (#glx-top-compass, #glx-poi-tag, #glx-compass) stays OFF unless ?compass336=1.
   Off-switches: window.__noPhoneHud339 = 1, ?noPhoneHud339=1, localStorage.glen_phonehud339 = 'off'. */
(function (W) {
  'use strict';
  if (W.__glxPhoneHud339) return;
  var U = W.__glxPhoneHud339 = { on: 0, phone: 0, ver: '1.2.339-phonehud1', stripped: 0, compassOpt: 0, err: null };
  function off() {
    try { if (W.__noPhoneHud339) return true; } catch (_) {}
    try { if (/[?&]noPhoneHud339=1(?:&|$)/i.test(location.search || '')) return true; } catch (_) {}
    try { if (localStorage.getItem('glen_phonehud339') === 'off') return true; } catch (_) {}
    return false;
  }
  if (off()) { U.off = 1; return; }
  try { U.compassOpt = /[?&]compass336=1(?:&|$)/.test(location.search || '') || W.__compass336 === 1 ? 1 : 0; } catch (_) {}
  function isPhone() {
    try { if (document.body && document.body.classList.contains('touch')) return true; } catch (_) {}
    try { if (W.matchMedia && (W.matchMedia('(pointer: coarse)').matches || W.matchMedia('(max-height: 500px)').matches)) return true; } catch (_) {}
    return false;
  }
  var P = 'html.glx-ph339-on ';
  var CSS = [
    /* ---------- 1. compositor shield (phone only) ---------- */
    /* backdrop blur: only .glass (#vitals/#clockW/#toast) and #fsBtn/#flipBtn still blur (line 760 already kills the rest) */
    P + '.glass,' + P + '#vitals,' + P + '#clockW,' + P + '#toast,' + P + '#fsBtn,' + P + '#flipBtn{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;}',
    P + '.glass,' + P + '#vitals,' + P + '#clockW{background-color:rgba(11,15,21,.84)!important;}',
    P + '#toast{background-color:rgba(11,15,21,.88)!important;}',
    P + '#fsBtn,' + P + '#flipBtn{background-color:rgba(11,15,21,.86)!important;}',
    P + '.ovl,' + P + '#pause,' + P + '#craft,' + P + '#tplUI,' + P + '#glxModal{',
    '  -webkit-backdrop-filter:none!important;backdrop-filter:none!important;}',
    P + '#pause .panel,' + P + '#craft .panel,' + P + '#chestUI .panel,' + P + '#furnUI .panel,' + P + '#dead .panel,' + P + '#tplUI .pn,' + P + '#glxModal>div{',
    '  background-color:rgba(9,12,18,.92)!important;}',
    /* blend modes over the 3D canvas -> normal */
    P + '#sunRays,' + P + '#uwCaus,' + P + '#l567shim,' + P + '#lavaOv,' + P + '#glx-torch-glow,' + P + '#c244tint{opacity:.3;}',
    P + '#c244tint,' + P + '.c117g::after,' + P + '#m65ss::before,' + P + '#m65ss::after{',
    '  mix-blend-mode:normal!important;}',
    /* continuous filter / box-shadow keyframes -> static (opacity/transform only or none) */
    P + '#sunRays{animation:none!important;}',
    P + '#furnUI .flame.lit{animation:none!important;filter:none!important;}',
    P + '#furnUI .flame.lit i,' + P + '.flame.lit i{animation:none!important;filter:none!important;}',
    P + '.splash{animation:none!important;}',
    P + '#scr-boot .logo{animation:none!important;filter:none!important;}',
    P + '#glenBg .mist{filter:none!important;}',
    /* heavy shadows on always-visible phone HUD -> crisp border + one light shadow */
    P + 'body.touch #hotbar{box-shadow:0 2px 6px rgba(0,0,0,.45)!important;}',
    P + 'body.touch #hotbar .slot.sel{box-shadow:0 0 0 2px rgba(248,207,113,.75)!important;}',
    P + 'body.touch #vitals,' + P + 'body.touch #clockW,' + P + 'body.touch #toast,' + P + 'body.touch #itemName{box-shadow:0 1px 3px rgba(0,0,0,.4)!important;}',
    P + 'body.touch #statBar .row{filter:none!important;}',
    P + 'body.touch .tbtn{box-shadow:none!important;}',
    P + 'body.touch #glx-sonic-zap-338{box-shadow:none!important;}',
    P + 'body.touch #glx-map-btn-338{box-shadow:0 1px 3px rgba(0,0,0,.4)!important;}',
    /* containment on static HUD boxes (no tooltips/overflow depend on them) */
    P + '#vitals,' + P + '#clockW,' + P + '#hotbar,' + P + '#touch,' + P + '#statBar{contain:layout style;}',

    /* ---------- 3. compass OFF by default ---------- */
    'html.glx-ph339-on:not(.glx-ph339-compass) #glx-top-compass,' +
    'html.glx-ph339-on:not(.glx-ph339-compass) #glx-poi-tag,' +
    'html.glx-ph339-on:not(.glx-ph339-compass) #glx-compass{display:none!important;}',

    /* ---------- 2. Nothing Phone 844x390 landscape spacing ---------- */
    '@media (orientation:landscape) and (max-height:500px){',
    /* shoulder buttons sat at top 46px, under #fsBtn/#flipBtn (y 8..48) and under #vitals when a goal shows */
    '  html.glx-ph339-on body.touch #touch .xb.sh{top:calc(60px + var(--sat))!important;}',
    /* Open Map (top centre, y 6..42) covered VIEW (x 383..416) and MENU (x 428..461): drop it under them */
    '  html.glx-ph339-on #glx-map-btn-338{top:calc(36px + var(--sat))!important;height:34px!important;min-height:34px!important;}',
    '  html.glx-ph339-on.glx-ph339-compass #glx-map-btn-338{top:calc(98px + var(--sat))!important;}',
    /* sonic status pill (y 52..80) would sit on the moved Open Map button (y 36..70) */
    '  html.glx-ph339-on #glx-sonic-status-338{top:calc(71px + var(--sat))!important;}',
    '  html.glx-ph339-on.glx-ph339-compass #glx-sonic-status-338{top:calc(136px + var(--sat))!important;}',
    /* item name pill shared the hearts/stat row band (y 312..328) */
    '  html.glx-ph339-on body.touch #itemName{bottom:calc(var(--slot) + 38px + var(--sab) + var(--statH,0px))!important;top:auto!important;}',
    /* sonic hint pill sat on the lifted item-name pill */
    '  html.glx-ph339-on #glx-sonic-tip-338{bottom:calc(var(--slot) + 62px + var(--sab) + var(--statH,0px))!important;}',
    /* menus on a 390px-tall screen */
    '  html.glx-ph339-on .ovl{padding-top:max(8px,var(--sat))!important;padding-bottom:max(8px,var(--sab))!important;}',
    '  html.glx-ph339-on .panel,' + 'html.glx-ph339-on #pause .panel{',
    '    max-height:calc(100dvh - 16px - var(--sat) - var(--sab))!important;overflow-y:auto!important;',
    '    -webkit-overflow-scrolling:touch;overscroll-behavior:contain;}',
    '  html.glx-ph339-on #craft .panel{',
    '    height:calc(100dvh - 16px - var(--sat) - var(--sab))!important;max-height:calc(100dvh - 16px - var(--sat) - var(--sab))!important;',
    '    overflow:hidden!important;}',
    '  html.glx-ph339-on #craft #invPane,' + 'html.glx-ph339-on #craft #recipes,' + 'html.glx-ph339-on #craft #craftTab,' + 'html.glx-ph339-on #craft #charTab{',
    '    overflow-y:auto!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}',
    '  html.glx-ph339-on #craft .panel>.tabs>button,' + 'html.glx-ph339-on #craft .tabs button{min-height:38px!important;font-size:13px!important;}',
    '  html.glx-ph339-on #craft #closeCraft{min-height:38px!important;}',
    '  html.glx-ph339-on #pause .panel .btn,' + 'html.glx-ph339-on #pause .seg button,' + 'html.glx-ph339-on #setTabs>button,' + 'html.glx-ph339-on #tpmBox .btn{min-height:38px!important;}',
    '  html.glx-ph339-on #pauseTitle img.v1313pause{width:min(46vw,190px)!important;margin-bottom:2px!important;}',
    '  html.glx-ph339-on #tplUI .pn,' + 'html.glx-ph339-on #glxModal>div{',
    '    max-height:calc(100dvh - 16px - var(--sat) - var(--sab))!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch;}',
    '  html.glx-ph339-on #tplUI button,' + 'html.glx-ph339-on #glxModal button{min-height:38px!important;}',
    '}'
  ].join('\n');

  var st = null;
  function ensureStyle() {
    if (st && st.parentNode) return;
    st = document.getElementById('glx-phone-hud-339-css');
    if (!st) {
      st = document.createElement('style');
      st.id = 'glx-phone-hud-339-css';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
  }
  /* one-shot cleanup of inline compositor styles on known HUD/overlay elements (no loop) */
  var IDS = ['vitals', 'clockW', 'toast', 'fsBtn', 'flipBtn', 'sunRays', 'uwCaus', 'l567shim', 'lavaOv', 'glx-torch-glow', 'c244tint', 'hotbar', 'itemName'];
  function stripInline() {
    var n = 0;
    for (var i = 0; i < IDS.length; i++) {
      var el = document.getElementById(IDS[i]);
      if (!el || !el.style) continue;
      try {
        if (el.style.backdropFilter) { el.style.backdropFilter = ''; n++; }
        if (el.style.webkitBackdropFilter) { el.style.webkitBackdropFilter = ''; n++; }
        if (el.style.mixBlendMode && el.style.mixBlendMode !== 'normal') { el.style.mixBlendMode = 'normal'; n++; }
      } catch (_) {}
    }
    U.stripped += n;
  }
  function apply() {
    try {
      if (off()) { disable(); return; }
      var ph = isPhone();
      U.phone = ph ? 1 : 0;
      var de = document.documentElement;
      ensureStyle();
      de.classList.toggle('glx-ph339-on', ph);
      de.classList.toggle('glx-ph339-compass', !!U.compassOpt);
      U.on = ph ? 1 : 0;
      if (ph) stripInline();
    } catch (e) { U.err = String(e && e.message || e); }
  }
  function disable() {
    try {
      document.documentElement.classList.remove('glx-ph339-on');
      document.documentElement.classList.remove('glx-ph339-compass');
      if (st && st.parentNode) st.parentNode.removeChild(st);
      st = null;
    } catch (_) {}
    U.on = 0; U.off = 1;
  }
  U.apply = apply; U.disable = disable;
  function boot() {
    apply();
    /* late-created overlays (#sunRays, #uwCaus, #c244tint, #l567shim, #flipBtn) and body.touch arrive after parse:
       two extra one-shot passes, no interval, no animation frame loop */
    setTimeout(apply, 1500);
    setTimeout(apply, 5000);
    try { W.addEventListener('resize', apply, { passive: true }); } catch (_) {}
    try { W.addEventListener('orientationchange', function () { setTimeout(apply, 300); }, { passive: true }); } catch (_) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : this);
