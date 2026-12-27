
/* GLX-MENUS-339 (v1.2.339, Dezign): Nothing Phone 844x390 landscape polish for the Title screen (#scr-title.m65 + #m65btns),
   game picker (#scr-pick), World Select (#scr-worlds), Create world (#scr-create), Pause menu, Settings (#pause.titleMode /
   #pause .panel:not(.c292main)), and the boot + world Loading screens (#scr-boot, #scr-loading.v1313).
   Additive only: injects one <style id="glx-menus-339-css">. Zero per-frame work: no frame callbacks and no timers.
   Off: window.__noMenus339 = 1, ?noMenus339=1, localStorage.glen_menus339 = 'off'. Active only on phone landscape
   (body.touch / coarse pointer, landscape, height <= 520px) via html.glx-m339-on. Complements glx-phone-hud-339 (no shared overrides
   that fight it: panel max-height, overlay padding and the pause logo width are left to it). */
(function glxMenus339(W) {
  'use strict';
  var D = W.document, U = W.__menus339 = { on: false, off: false, ver: 'm339-1' };
  function offNow() {
    if (W.__noMenus339) return true;
    try { if (/[?&]noMenus339=1\b/.test(String(W.location.search || ''))) return true; } catch (_) {}
    try { if (W.localStorage && W.localStorage.getItem('glen_menus339') === 'off') return true; } catch (_) {}
    return false;
  }
  function mq(q) { try { return !!(W.matchMedia && W.matchMedia(q).matches); } catch (_) { return false; } }
  function phoneLand() {
    var b = D.body, touch = !!(b && b.classList && b.classList.contains('touch'));
    var w = W.innerWidth || 0, h = W.innerHeight || 0;
    return (touch || mq('(pointer: coarse)')) && w > h && h > 0 && h <= 520;
  }
  var P = 'html.glx-m339-on ';
  var M = '@media (max-height: 520px) and (orientation: landscape){';
  var M2 = '@media (max-height: 460px) and (orientation: landscape){';
  var css = [
    /* ---------- shared: instant taps, no 300ms delay ---------- */
    P + '#menu button,' + P + '#menu .tile,' + P + '#menu a.gtaCard,' + P + '#pause button,' + P + '#pause input,' + P + '#pause select,' + P + '#menu input,' + P + '#menu select{touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
    P + '#menu .tile:active,' + P + '#m65btns .tile:active,' + P + '#pause .btn:active,' + P + '#pause .seg button:active,' + P + '#setTabs>button:active,' + P + '#menu .gtaCard:active{transform:scale(.97)!important;transition:none!important;filter:none!important;}',

    M,
    /* ---------- Title screen ---------- */
    /* logo: crisp, no drop-shadow blur pass; capped so it never crowds the left button column */
    P + '#scr-title .glogo>img.v1313logo,' + P + '#scr-boot .glogo>img.v1313logo,' + P + '#pauseTitle img.v1313pause,' + P + '#v1313col>img.v1313logo{filter:none!important;}',
    P + '#scr-title.m65 .glogo>img.v1313logo{width:min(52vw,calc(22vh * 4.685))!important;max-height:24vh!important;}',
    /* slideshow shading: plain gradients, no blend pass */
    P + '#m65ss::before,' + P + '#m65ss::after{mix-blend-mode:normal!important;}',
    P + '#glenBg .mist{filter:none!important;}',
    /* left button column: Play + Settings, thumb-sized, clear of the logo and of the bottom version tag */
    P + '#m65btns{top:56%!important;transform:translateY(-50%)!important;gap:12px!important;width:min(32vw,250px)!important;left:max(22px,env(safe-area-inset-left))!important;}',
    P + '#m65btns #playBtn,' + P + '#m65btns #setBtn{height:50px!important;min-height:50px!important;font-size:20px!important;border-radius:10px!important;box-shadow:0 2px 6px rgba(0,0,0,.45)!important;}',
    P + '#m65btns #playBtn:focus-visible,' + P + '#m65btns #setBtn:focus-visible,' + P + '#m65btns .tile.focus{outline:3px solid #f8cf71!important;outline-offset:2px!important;}',
    /* top-right GlenTheftAuto badge: comfortable tap size, clear of the fullscreen button */
    P + '#scr-title #glenGtaLogo{min-height:44px!important;min-width:72px!important;}',
    P + '#verTag{left:max(12px,env(safe-area-inset-left))!important;bottom:max(8px,env(safe-area-inset-bottom))!important;font-size:12px!important;}',
    /* game picker: two cards side by side, both fully inside 390px height */
    P + '#scr-pick{padding:max(8px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))!important;box-sizing:border-box!important;justify-content:center!important;overflow:hidden!important;}',
    P + '#scr-pick .gtaPickRow{flex-direction:row!important;gap:18px!important;}',
    P + '#scr-pick .gtaCard{min-height:44px!important;max-height:calc(100dvh - 96px)!important;}',
    P + '#scr-pick .gtaCard img{max-height:min(150px,38vh)!important;width:auto!important;}',

    /* ---------- World Select ---------- */
    P + '#scr-worlds,' + P + '#scr-create,' + P + '#scr-confirm{align-items:flex-start!important;justify-content:center!important;overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;',
    '  padding:max(8px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))!important;box-sizing:border-box!important;}',
    P + ':is(#scr-worlds,#scr-create,#scr-confirm) .titlecol{max-height:calc(100dvh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;min-height:0!important;gap:8px!important;padding:0!important;box-sizing:border-box!important;overflow:visible!important;}',
    P + '#scr-worlds .mtitle,' + P + '#scr-create .mtitle,' + P + '#scr-confirm .mtitle{font-size:24px!important;margin:0!important;line-height:1.15!important;}',
    P + '#scr-worlds .titlecol>div:nth-child(2){font-size:12px!important;line-height:1.3!important;}',
    /* the list itself scrolls (an earlier accent rule forced overflow:visible, so long lists spilled off a 390px screen) */
    'html.glx-m339-on body #worldTiles{flex:1 1 auto!important;min-height:0!important;max-height:calc(100dvh - 150px)!important;overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;',
    '  grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;padding:6px 8px!important;align-content:start!important;}',
    'html.glx-m339-on body #worldTiles .tile{min-height:56px!important;height:auto!important;padding:8px 12px!important;box-sizing:border-box!important;}',
    'html.glx-m339-on body #worldTiles .tile.new{grid-column:1/-1!important;min-height:48px!important;}',
    'html.glx-m339-on body #worldTiles .wrow{gap:10px!important;min-width:0!important;}',
    'html.glx-m339-on body #worldTiles .wrow .world{min-width:0!important;}',
    'html.glx-m339-on body #worldTiles .tile.del{flex:0 0 92px!important;min-height:48px!important;align-items:center!important;}',
    'html.glx-m339-on body #worldTiles .tile:is(.focus,:hover,:active,:focus-visible){transform:none!important;outline:3px solid #f8cf71!important;outline-offset:-3px!important;}',
    P + '#scr-worlds #worldsBack{flex:0 0 150px!important;height:44px!important;min-height:44px!important;align-self:flex-start!important;}',
    /* Create world + delete confirm */
    P + '#scr-create #worldName{min-height:44px!important;padding:8px 12px!important;font-size:17px!important;}',
    P + '#scr-create #modeSeg{gap:12px!important;}',
    P + '#scr-create #modeSeg button{height:46px!important;min-height:46px!important;font-size:17px!important;}',
    P + '#scr-create #modeInfo{min-height:0!important;font-size:12px!important;}',
    P + '#scr-create .tilerow,' + P + '#scr-confirm .tilerow{gap:12px!important;}',
    P + '#scr-create #createBack,' + P + '#scr-create #createGo{height:48px!important;min-height:48px!important;}',
    P + '#scr-confirm .tile{min-height:48px!important;height:48px!important;}',

    /* ---------- Pause menu (in game) ---------- */
    P + '#pause:not(.titleMode) .panel{width:min(600px,calc(100vw - 32px - env(safe-area-inset-left) - env(safe-area-inset-right)))!important;background-color:rgba(11,15,21,.92)!important;}',
    P + '#pause:not(.titleMode) .panel.c292main>.btns{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important;}',
    P + '#pause:not(.titleMode) .panel.c292main>.btns>.btn{width:100%!important;min-height:44px!important;margin:0!important;}',
    P + '#pause:not(.titleMode) .panel.c292main>.btns>#resumeBtn{grid-column:1/-1!important;min-height:48px!important;font-size:17px!important;}',
    P + '#pause:not(.titleMode) .panel.c292main>.btns>#c293ic{grid-column:1/-1!important;margin-top:0!important;gap:12px!important;}',
    P + '#pause #c293ic button{width:52px!important;height:44px!important;min-height:44px!important;}',
    P + '#pause .panel .btn:focus-visible,' + P + '#pause .panel .btn.focus{outline:3px solid #f8cf71!important;outline-offset:2px!important;}',

    /* ---------- Settings (title Settings + pause > Settings) ---------- */
    P + '#pause.titleMode .panel,' + P + '#pause:not(.titleMode) .panel:not(.c292main){width:min(780px,calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)))!important;background-color:rgba(11,15,21,.92)!important;}',
    /* two columns of rows so more settings show at once on a 390px-tall screen */
    P + '#pause .panel .c163pane{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px;row-gap:2px;}',
    P + '#pause .panel .c163pane{display:grid!important;}',
    P + '#pause .panel .c163pane>*{min-width:0!important;}',
    P + '#pause .panel .c163pane>.btn,' + P + '#pause .panel .c163pane>.keys,' + P + '#pause .panel .c163pane>p,' + P + '#pause .panel .c163pane>#hdCredit,' + P + '#pause .panel .c163pane>#c277row{grid-column:1/-1!important;}',
    P + '#pause .panel .set{margin:4px 0!important;gap:4px!important;font-size:13px!important;}',
    P + '#pause .panel .set.inline{flex-wrap:wrap!important;gap:4px 10px!important;}',
    /* thumb-friendly sliders and toggles */
    P + '#pause .panel input[type=range]{min-height:38px!important;height:38px!important;touch-action:manipulation;}',
    P + '#pause .panel .seg button,' + P + '#pause .panel .set button{min-height:40px!important;}',
    /* tabs stay reachable at the top, Back stays reachable at the bottom */
    P + '#pause #setTabs{position:sticky!important;top:0!important;z-index:3!important;background:rgba(11,15,21,.96)!important;padding:4px 0 6px!important;gap:6px!important;}',
    P + '#pause #setTabs>button{min-height:40px!important;font-size:13px!important;}',
    P + '#pause #setTabs>button.on{border-color:#f8cf71!important;}',
    P + '#pause.titleMode #settingsBack,' + P + '#pause #c292back{position:sticky!important;bottom:0!important;z-index:3!important;min-height:44px!important;width:100%!important;box-shadow:0 -6px 10px rgba(11,15,21,.9)!important;}',

    /* ---------- Loading screens (boot + world loading) ---------- */
    P + '#scr-boot{gap:14px!important;padding-bottom:max(8px,env(safe-area-inset-bottom))!important;box-sizing:border-box!important;overflow:hidden!important;}',
    P + '#scr-boot .glogo>img.v1313logo{width:min(48vw,calc(20vh * 4.685))!important;}',
    P + '#scr-boot .bootbar{box-shadow:none!important;height:10px!important;}',
    P + '#scr-boot .bootbar i{box-shadow:none!important;}',
    P + '#scr-boot .boottip{font-size:13px!important;}',
    P + '#scr-loading.v1313 #v1313col{top:26vh!important;max-height:calc(74vh - max(8px,env(safe-area-inset-bottom)))!important;}',
    P + '#scr-loading.v1313 #v1313col>img.v1313logo{width:min(100%,calc(20vh * 4.685))!important;}',
    'html.glx-m339-on body #scr-loading.v1313 #v1313col #loadW.liquid1285{box-shadow:inset 0 1px 2px rgba(0,0,0,.6)!important;overflow:hidden!important;}',
    'html.glx-m339-on body #scr-loading.v1313 #v1313col #loadW .load-fill{box-shadow:inset 0 1px 0 rgba(255,255,255,.45)!important;filter:none!important;}',
    P + '#v1313col #loadW>.v1313cap{box-shadow:none!important;}',
    P + '#scr-loading #loadTip{font-size:14px!important;}',
    P + '#scr-loading #loadPct{font-size:20px!important;}',
    '}',

    M2,
    P + '#m65btns #playBtn,' + P + '#m65btns #setBtn{height:46px!important;min-height:46px!important;}',
    'html.glx-m339-on body #worldTiles{max-height:calc(100dvh - 140px)!important;}',
    P + '#pause .panel .c163pane{column-gap:14px;}',
    '}'
  ].join('\n');

  function remove() {
    var s = D.getElementById('glx-menus-339-css'); if (s && s.parentNode) s.parentNode.removeChild(s);
    D.documentElement.classList.remove('glx-m339-on'); U.on = false;
  }
  function apply() {
    if (offNow()) { U.off = true; remove(); return; }
    U.off = false;
    var on = phoneLand();
    D.documentElement.classList.toggle('glx-m339-on', on);
    U.on = on;
    if (!D.getElementById('glx-menus-339-css')) {
      var st = D.createElement('style'); st.id = 'glx-menus-339-css'; st.textContent = css;
      (D.head || D.documentElement).appendChild(st);
    }
  }
  U.apply = apply; U.disable = function () { W.__noMenus339 = 1; remove(); };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', apply); else apply();
  W.addEventListener('load', apply);
  W.addEventListener('resize', apply);
  W.addEventListener('orientationchange', apply);
})(typeof window !== 'undefined' ? window : this);
