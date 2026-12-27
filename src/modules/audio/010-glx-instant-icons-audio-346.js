
/* GLX-INSTANT-ICONS-AUDIO-346 (v1.2.346): the new menu look and the new menu sounds from the very first frame.
   Why: game.html is one ~40 MB file. The new Highland menu look (GLX-HD-MENUS-335 style + its "glx-hd-menus-on" switch) and the
   new menu sounds (GLX-UI-NAV-AUDIO) sit near the very end, so while the page is still loading the title/menu buttons show the
   older flat look for many seconds, and the older menu sounds (GLX-UISFX1439, which listens on click) play.
   Even after load, a tap fires the new sound on pointerdown and the older sound again on click, so both play together, and on the
   very first tap the older sound is the only one heard because the audio engine is still starting.
   Fix (strictly additive, nothing old removed):
   1) An early copy of the GLX-HD-MENUS-335 stylesheet (id glx-instant-icons-css-346) plus adding body.glx-hd-menus-on the moment
      <body> exists, honouring the HD menus off-switches. The flip button gets its final dark look straight away too.
   2) The older menu sound listener (GLX-UISFX1439 onEv: click / pointerover / focusin / input) is wrapped at registration time and
      stays quiet while the new menu sounds are enabled. Controller menu-move sounds via sfx('click') are untouched.
   3) If the very first tap happens before the audio engine is running, the new menu sound is played as soon as it starts.
   Off: ?noInstantIconsAudio=1, window.__noInstantIconsAudio = 1, localStorage.glen_noinstanticonsaudio = '1'. */
(function glxInstantIconsAudio346(W) {
  'use strict';
  var D = W.document;
  function ls(k) { try { return W.localStorage ? W.localStorage.getItem(k) : null; } catch (_) { return null; } }
  function qs(re) { try { return re.test(String(W.location.search || '')); } catch (_) { return false; } }
  function off() {
    if (W.__noInstantIconsAudio) return true;
    if (qs(/[?&]noInstantIconsAudio=1\b/i)) return true;
    if (ls('glen_noinstanticonsaudio') === '1') return true;
    return false;
  }
  var U = W.__instantIconsAudio346 = { on: 0, off: 0, ver: '346-1', cssEarly: 0, classEarly: 0, gated: 0, blocked: 0, firstTapNew: 0, err: null };
  if (off()) { U.off = 1; return; }
  U.on = 1;
  function hdOff() {
    if (W.__noHdMenus === true || W.__noHdMenus === 1) return true;
    if (qs(/[?&]noHdMenus=1(?:&|$)/i)) return true;
    if (ls('glen_nohdmenus') === '1') return true;
    return false;
  }
  function navOff() {
    if (W.__noUiNavAudio) return true;
    if (qs(/[?&]nouinavaudio\b/i)) return true;
    if (ls('glen_nouinavaudio') === '1') return true;
    var n = W.__uiNavAudio; if (n && n.off) return true;
    return false;
  }

  /* ---------- 1) new menu look from frame 0 ---------- */
  try {
    if (!hdOff() && !D.getElementById('glx-instant-icons-css-346')) {
      var src = D.getElementById('glx-hd-menus-335');
      var css = src ? src.textContent : "/* GLX HD menus 1.2.336: Highland carved granite, aged oak and warm brass. Strictly additive; active only while body.glx-hd-menus-on is present. */\n:root{--glxHdStone:linear-gradient(transparent,transparent);--glxHdOak:linear-gradient(transparent,transparent);--glxHdParch:linear-gradient(transparent,transparent);\n--glxHdBrass:#d9a94a;--glxHdBrassHi:#f6dc92;--glxHdBrassLo:#7a5418;--glxHdInk:#f4ead2;--glxHdMuted:#cdbf9f}\n/* ---- overlay dim: cool mist ---- */\nhtml body.glx-hd-menus-on .ovl:not(#hmA):not(#hmB):not(#hmC){background:radial-gradient(ellipse at 50% 40%,rgba(20,18,14,.42),rgba(4,5,6,.72))!important}\n/* ---- panels: carved granite slab in an aged-oak frame with brass inlay ---- */\nhtml body.glx-hd-menus-on :is(.panel,.npanel,#pnUI .pp,#tradeUI .tp,#enchUI .tp):not(#hmA):not(#hmB):not(#hmC){\nborder:3px solid #2a1b0e!important;border-image:none!important;border-radius:12px!important;\nbackground-color:#26282b!important;\nbackground-image:var(--glxHdStone),linear-gradient(180deg,rgba(58,60,64,.94) 0%,rgba(38,40,44,.96) 55%,rgba(26,27,30,.97) 100%)!important;\nbackground-size:96px 96px,auto!important;background-repeat:repeat,no-repeat!important;\nbox-shadow:0 0 0 1px var(--glxHdBrassLo),0 0 0 3px #4a3119,0 0 0 4px #1a100a,inset 0 1px 0 rgba(255,236,190,.22),inset 0 -2px 0 rgba(0,0,0,.55),inset 2px 0 0 rgba(255,236,190,.06),inset 0 0 26px rgba(0,0,0,.45),0 22px 60px rgba(0,0,0,.7)!important;\ncolor:var(--glxHdInk)!important}\nhtml body.glx-hd-menus-on #dead .panel:not(#hmA):not(#hmB):not(#hmC){box-shadow:0 0 0 1px #8a2a22,0 0 0 3px #4a3119,0 0 0 4px #1a100a,inset 0 1px 0 rgba(255,220,200,.18),inset 0 0 30px rgba(90,10,8,.45),0 22px 60px rgba(0,0,0,.7)!important}\n/* ---- headings: chiselled brass lettering ---- */\nhtml body.glx-hd-menus-on :is(.panel,.npanel,.pp,.tp) :is(h1,h2,h3,.nhead b):not(#hmA):not(#hmB):not(#hmC),\nhtml body.glx-hd-menus-on .mtitle:not(#hmA):not(#hmB):not(#hmC){color:var(--glxHdBrassHi)!important;-webkit-text-fill-color:var(--glxHdBrassHi)!important;letter-spacing:.04em;text-shadow:0 1px 0 #3a2508,0 2px 0 rgba(0,0,0,.6),0 0 10px rgba(217,169,74,.35)!important}\nhtml body.glx-hd-menus-on #dead .panel h1:not(#hmA):not(#hmB):not(#hmC){color:#ffb0a0!important;-webkit-text-fill-color:#ffb0a0!important}\nhtml body.glx-hd-menus-on .panel :is(.sub,.keys,label,span,p,.catname,.note):not(#hmA):not(#hmB):not(#hmC){color:var(--glxHdInk)}\nhtml body.glx-hd-menus-on .panel :is(.sub,.keys,.note,.catname):not(#hmA):not(#hmB):not(#hmC){color:var(--glxHdMuted)!important}\nhtml body.glx-hd-menus-on #pause .panel > div:not(#hmA):not(#hmB):not(#hmC),html body.glx-hd-menus-on .keys b:not(#hmA):not(#hmB):not(#hmC){color:var(--glxHdBrassHi)!important}\nhtml body.glx-hd-menus-on .catname:not(#hmA):not(#hmB):not(#hmC){letter-spacing:.08em;text-transform:uppercase;font-weight:800}\n/* ---- buttons: aged oak planks with brass edging and bevel ---- */\nhtml body.glx-hd-menus-on :is(.panel button,.npanel button,.pp button,#pause button,.tabs button,#tradeUI button,.btn,.tile,.tbtn,.seg button,#modeSeg button,#m65btns #playBtn,#m65btns #setBtn,#resumeBtn,#createGo,#craftGo,.nclose,.btn.primary,.btn.alt):not(#hmA):not(#hmB):not(#hmC):not(.gslot):not(.rec2):not(.rec):not(.slot):not([data-c]){\nborder:2px solid var(--glxHdBrassLo)!important;border-image:none!important;border-radius:9px!important;\nbackground-color:#4a3019!important;\nbackground-image:var(--glxHdOak),linear-gradient(180deg,#6b4726 0%,#543619 48%,#3d2612 100%)!important;background-size:64px 64px,auto!important;\ncolor:#fbf1d8!important;-webkit-text-fill-color:#fbf1d8!important;\ntext-shadow:0 1px 0 rgba(0,0,0,.75)!important;\nbox-shadow:inset 0 1px 0 rgba(255,226,160,.38),inset 0 -3px 0 rgba(0,0,0,.45),inset 1px 0 0 rgba(255,226,160,.12),0 0 0 1px rgba(217,169,74,.45),0 3px 8px rgba(0,0,0,.5)!important}\n/* primary actions: polished brass plate */\nhtml body.glx-hd-menus-on :is(#playBtn,#startBtn,#resumeBtn,#createGo,#craftGo,.btn:not(.alt)):not(#hmA):not(#hmB):not(#hmC):not(.gslot):not(.rec2):not(.slot){\nborder-color:#6b4810!important;background-color:#b8862e!important;\nbackground-image:linear-gradient(180deg,#f3d585 0%,#d9a94a 42%,#a8742a 78%,#8a5c1c 100%)!important;\ncolor:#2a1a06!important;-webkit-text-fill-color:#2a1a06!important;text-shadow:0 1px 0 rgba(255,240,200,.55)!important;\nbox-shadow:inset 0 1px 0 rgba(255,250,225,.75),inset 0 -3px 0 rgba(90,55,10,.55),0 0 0 1px rgba(246,220,146,.55),0 3px 10px rgba(0,0,0,.55)!important}\nhtml body.glx-hd-menus-on :is(#playBtn small,.btn small):not(#hmA):not(#hmB):not(#hmC){-webkit-text-fill-color:inherit!important}\n/* hover / press */\nhtml body.glx-hd-menus-on :is(.panel button,.npanel button,#pause button,.tabs button,.btn,.tile,.seg button,#modeSeg button):not(#hmA):not(#hmB):not(#hmC):not(.gslot):not(.rec2):not(.slot):not([data-c]):hover{filter:brightness(1.12)!important;border-color:var(--glxHdBrass)!important}\nhtml body.glx-hd-menus-on :is(.panel button,.npanel button,#pause button,.tabs button,.btn,.tile,.seg button,#modeSeg button,.tbtn):not(#hmA):not(#hmB):not(#hmC):not(.gslot):not(.rec2):not(.slot):not([data-c]):active{filter:brightness(.9)!important;box-shadow:inset 0 3px 6px rgba(0,0,0,.6),inset 0 -1px 0 rgba(255,226,160,.2),0 0 0 1px rgba(217,169,74,.5)!important}\nhtml body.glx-hd-menus-on :is(.btn,.tile)[disabled]:not(#hmA):not(#hmB):not(#hmC){filter:saturate(.35) brightness(.75)!important}\n/* title tiles: granite face, oak left rail */\nhtml body.glx-hd-menus-on :is(#scr-title .tile,#scr-worlds .tile,#scr-create .tile,.wtile):not(#hmA):not(#hmB):not(#hmC){background-color:#2e3033!important;background-image:var(--glxHdStone),linear-gradient(180deg,#44474b,#2a2c2f)!important;background-size:96px 96px,auto!important;color:#f7eedb!important;-webkit-text-fill-color:#f7eedb!important}\nhtml body.glx-hd-menus-on #scr-title #playBtn:not(#hmA):not(#hmB):not(#hmC){background-color:#b8862e!important;background-image:linear-gradient(180deg,#f3d585 0%,#d9a94a 42%,#a8742a 78%,#8a5c1c 100%)!important;color:#2a1a06!important;-webkit-text-fill-color:#2a1a06!important}\nhtml body.glx-hd-menus-on #scr-title #playBtn small:not(#hmA):not(#hmB):not(#hmC){color:#3a2508!important;-webkit-text-fill-color:#3a2508!important}\nhtml body.glx-hd-menus-on :is(#scr-title .tile small,.wtile small):not(#hmA):not(#hmB):not(#hmC){color:var(--glxHdMuted)!important;-webkit-text-fill-color:var(--glxHdMuted)!important}\n/* ---- tabs, segmented toggles, settings tabs ---- */\nhtml body.glx-hd-menus-on :is(.tabs,.seg,#setTabs,#modeSeg):not(#hmA):not(#hmB):not(#hmC){background-color:rgba(18,14,10,.55);border-radius:10px}\nhtml body.glx-hd-menus-on #setTabs:not(#hmA):not(#hmB):not(#hmC){background-color:rgba(22,17,12,.92)!important;border-bottom:2px solid var(--glxHdBrassLo)!important}\nhtml body.glx-hd-menus-on :is(.tabs button,.seg button,#setTabs button,#modeSeg button,.catbar button):not(#hmA):not(#hmB):not(#hmC):not(.on):not(.sel){color:#d8cbaa!important;-webkit-text-fill-color:#d8cbaa!important}\nhtml body.glx-hd-menus-on :is(.tabs button.on,.tabs button.sel,#setTabs button.on,.catbar button.on,.seg button.on,.seg button.sel,#modeSeg button.on):not(#hmA):not(#hmB):not(#hmC){\nbackground-color:#b8862e!important;background-image:linear-gradient(180deg,#f3d585,#d9a94a 50%,#9c6a22)!important;border-color:#f6dc92!important;\ncolor:#2a1a06!important;-webkit-text-fill-color:#2a1a06!important;text-shadow:0 1px 0 rgba(255,240,200,.5)!important;\nbox-shadow:inset 0 1px 0 rgba(255,250,225,.7),inset 0 -2px 0 rgba(90,55,10,.5),0 0 8px rgba(217,169,74,.45)!important}\n/* ---- slots: recessed carved stone sockets ---- */\nhtml body.glx-hd-menus-on :is(.slot,.gslot,.fslot,.rec2,.rec,.aslot):not(#hmA):not(#hmB):not(#hmC){\nborder:2px solid #1b140d!important;border-image:none!important;border-radius:7px!important;background-color:#1e2023!important;\nbox-shadow:inset 0 3px 6px rgba(0,0,0,.7),inset 0 -1px 0 rgba(255,236,190,.14),0 0 0 1px #5a3c1e,0 1px 0 rgba(217,169,74,.35)!important}\nhtml body.glx-hd-menus-on :is(.rec2.no,.gslot.empty):not(#hmA):not(#hmB):not(#hmC){background-color:#181a1c!important}\nhtml body.glx-hd-menus-on :is(.gslot.hint,.rec2.on,.rec.on):not(#hmA):not(#hmB):not(#hmC){border-color:var(--glxHdBrass)!important;box-shadow:inset 0 3px 6px rgba(0,0,0,.6),0 0 0 1px var(--glxHdBrassLo),0 0 8px rgba(217,169,74,.5)!important}\n/* active hotbar slot: bright gold highlight */\nhtml body.glx-hd-menus-on .slot.sel:not(#hmA):not(#hmB):not(#hmC){border-color:#ffe08a!important;box-shadow:inset 0 2px 5px rgba(0,0,0,.55),0 0 0 2px #d9a94a,0 0 14px rgba(255,214,110,.85)!important}\n/* crisp count pills */\nhtml body.glx-hd-menus-on :is(.slot,.gslot,.fslot,.rec2) b:not(#hmA):not(#hmB):not(#hmC){color:#fff8e4!important;-webkit-text-fill-color:#fff8e4!important;background:rgba(20,14,8,.82);border:1px solid rgba(217,169,74,.7);border-radius:6px;padding:0 3px;line-height:1.25;text-shadow:0 1px 1px #000!important;font-weight:800}\n/* ---- hotbar + HUD glass badges ---- */\nhtml body.glx-hd-menus-on #hotbar:not(#hmA):not(#hmB):not(#hmC){background-color:rgba(30,24,18,.86)!important;background-image:var(--glxHdOak),linear-gradient(180deg,rgba(74,49,25,.9),rgba(40,26,14,.92))!important;background-size:64px 64px,auto!important;border:2px solid #2a1b0e!important;border-radius:11px!important;box-shadow:0 0 0 1px var(--glxHdBrass),inset 0 1px 0 rgba(255,226,160,.25),0 6px 18px rgba(0,0,0,.55)!important}\nhtml body.glx-hd-menus-on :is(#vitals,#toast,#itemName,.glass):not(#hotbar):not(#hmA):not(#hmB):not(#hmC){background-color:rgba(30,31,34,.8)!important;background-image:var(--glxHdStone)!important;background-size:96px 96px!important;border-color:rgba(217,169,74,.6)!important;box-shadow:inset 0 1px 0 rgba(255,236,190,.14),0 4px 14px rgba(0,0,0,.45)!important;color:var(--glxHdInk)}\nhtml body.glx-hd-menus-on #toast:not(#hmA):not(#hmB):not(#hmC){border-left:3px solid var(--glxHdBrass)!important}\n/* ---- sliders: oak groove, brass knob ---- */\nhtml body.glx-hd-menus-on input[type=range]:not(#hmA):not(#hmB):not(#hmC){background-color:#1c140c!important;border:1px solid #5a3c1e!important;box-shadow:inset 0 2px 3px rgba(0,0,0,.7)!important}\nhtml body.glx-hd-menus-on input[type=range]:not(#hmA):not(#hmB):not(#hmC)::-webkit-slider-thumb{background:radial-gradient(circle at 35% 30%,#fff0bf,#d9a94a 55%,#8a5c1c)!important;border:2px solid #4a3119!important;box-shadow:0 0 0 2px var(--glxHdBrass),0 2px 4px rgba(0,0,0,.6)!important}\nhtml body.glx-hd-menus-on input[type=range]:not(#hmA):not(#hmB):not(#hmC)::-moz-range-thumb{background:radial-gradient(circle at 35% 30%,#fff0bf,#d9a94a 55%,#8a5c1c)!important;border:2px solid #4a3119!important;box-shadow:0 0 0 2px var(--glxHdBrass)!important}\n/* ---- text inputs ---- */\nhtml body.glx-hd-menus-on :is(#worldName,input[type=text],.panel input[type=search]):not(#hmA):not(#hmB):not(#hmC){background-color:#efe3c6!important;background-image:var(--glxHdParch)!important;background-size:96px 96px!important;color:#2a1d0e!important;border:2px solid #5a3c1e!important;box-shadow:inset 0 2px 4px rgba(60,40,15,.35),0 0 0 1px var(--glxHdBrassLo)!important}\n/* ---- focus: warm brass ring, clear on touch and TV controller ---- */\nhtml body.glx-hd-menus-on :is(.focus,.padfocus,.navf,button:focus,button:focus-visible,.tile:focus-visible,.slot.focus,.rec.on,.rec2.focus,.gslot.focus,#worldName.focus,#worldName:focus,input:focus-visible):not(#hmA):not(#hmB):not(#hmC){outline:3px solid #ffe08a!important;outline-color:#ffe08a!important;outline-offset:2px!important;box-shadow:0 0 0 5px rgba(217,169,74,.38),0 0 16px rgba(246,220,146,.75)!important}\n/* ---- scrollbars (desktop) ---- */\n@media (pointer:fine){\nhtml body.glx-hd-menus-on :is(.panel,.npanel,.nbody,#recipes,.ovl *)::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#d9a94a,#8a5c1c);border-radius:6px;border:1px solid #3a2508}\nhtml body.glx-hd-menus-on :is(.panel,.npanel,.nbody,#recipes,.ovl *)::-webkit-scrollbar-track{background:rgba(20,14,8,.6)}\n}\n/* ---- notes panels ---- */\nhtml body.glx-hd-menus-on :is(#notesUI .nhead,#notesUI .nfoot):not(#hmA):not(#hmB):not(#hmC){border-color:rgba(217,169,74,.45)!important}\n/* ---- short landscape phones (e.g. 844x390): keep brass ring tidy ---- */\n@media (max-height:430px) and (orientation:landscape){\nhtml body.glx-hd-menus-on :is(.panel,.npanel):not(#hmA):not(#hmB):not(#hmC){border-width:2px!important}\n}\n";
      if (css) {
        var st = D.createElement('style'); st.id = 'glx-instant-icons-css-346';
        st.textContent = css + '\n#flipBtn{background-color:rgba(11,15,21,.86)!important;border:1px solid rgba(124,200,255,.55)!important;color:#fff!important}\n';
        (D.head || D.documentElement).appendChild(st); U.cssEarly = 1;
      }
    }
  } catch (e) { U.err = 'css ' + e; }
  function addClass() {
    try { if (hdOff() || off()) return !!D.body; var b = D.body; if (!b) return false; if (!b.classList.contains('glx-hd-menus-on')) { b.classList.add('glx-hd-menus-on'); U.classEarly = 1; } return true; } catch (_) { return false; }
  }
  if (!addClass()) {
    try {
      var mo = new MutationObserver(function () { if (addClass()) mo.disconnect(); });
      mo.observe(D.documentElement, { childList: true });
      D.addEventListener('readystatechange', function f() { if (addClass()) D.removeEventListener('readystatechange', f); });
    } catch (e) { D.addEventListener('DOMContentLoaded', addClass); }
  }

  /* ---------- 2) older menu sounds stay quiet while the new menu sounds are enabled ---------- */
  try {
    var ET = W.EventTarget && W.EventTarget.prototype;
    if (ET && !ET.addEventListener.__glx346) {
      var origAdd = ET.addEventListener;
      var wrappedAdd = function (type, fn, opts) {
        try {
          if (fn && typeof fn === 'function' && (type === 'click' || type === 'pointerover' || type === 'focusin' || type === 'input') && !off()) {
            var s = Function.prototype.toString.call(fn);
            if (s.indexOf('lastFocusEl') !== -1 && s.indexOf('kindOf(el') !== -1) {
              U.gated++;
              var inner = fn;
              fn = function (ev) { if (!off() && !navOff()) { U.blocked++; return; } return inner.apply(this, arguments); };
            }
          }
        } catch (e) { U.err = 'gate ' + e; }
        return origAdd.call(this, type, fn, opts);
      };
      wrappedAdd.__glx346 = 1;
      ET.addEventListener = wrappedAdd;
    }
  } catch (e) { U.err = 'add ' + e; }

  /* ---------- 3) first tap: play the new menu sound once the audio engine is running ---------- */
  var BACK = /\b(back|close|cancel|exit|quit|return|done|x)\b|[✕✖×]|^(back|close)/i;
  var CONFIRM = /\b(confirm|ok|okay|yes|play|start|create|new world|continue|save|apply|accept|enter|craft|build|equip)\b/i;
  var OPEN = /\b(menu|settings|inventory|map|pause|options|chest|furnace)\b/i;
  function label(el) {
    return ((el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('data-testid'))) || '') +
      ' ' + (el.id || '') + ' ' + String(el.textContent || '').slice(0, 40);
  }
  function classify(t) {
    if (!t || !t.closest) return null;
    if (t.closest('canvas')) return null;
    var inp = t.closest('input, select');
    if (inp) {
      var ty = (inp.type || '').toLowerCase();
      if (ty === 'range' || ty === 'checkbox' || inp.tagName === 'SELECT') return 'toggle';
      if (ty === 'text' || ty === 'password' || ty === 'number' || ty === 'search') return null;
    }
    var el = t.closest('button, .btn, .slot, .gslot, .tab, .tabs > *, .tile, .tbtn, [role=button], [role=tab], a, label, .set');
    if (!el) return null;
    if (el.closest && el.closest('#hotbar')) return 'tab';
    var cls = String(el.className || '');
    if (/\b(slot|gslot|tab)\b/.test(cls) || (el.getAttribute && el.getAttribute('role') === 'tab')) return 'tab';
    var L = label(el);
    if (BACK.test(L)) return 'back';
    if (CONFIRM.test(L)) return 'confirm';
    if (OPEN.test(L)) return 'open';
    return 'tap';
  }
  function g(n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } }
  try {
    D.addEventListener('pointerdown', function (ev) {
      try {
        if (off() || navOff()) return;
        var nav = W.__uiNavAudio; if (!nav || !nav.on || typeof nav.trigger !== 'function') return;
        var ac = g('AC'); if (ac && ac.state === 'running') return;
        var k = classify(ev.target); if (!k) return;
        var before = nav.played, tries = 0;
        var iv = W.setInterval(function () {
          tries++;
          try {
            var n2 = W.__uiNavAudio, a2 = g('AC');
            if (!n2 || off() || navOff()) { W.clearInterval(iv); return; }
            if (n2.played !== before) { W.clearInterval(iv); return; }
            if (a2 && a2.state === 'running') { W.clearInterval(iv); if (n2.trigger(k)) U.firstTapNew++; return; }
          } catch (_) {}
          if (tries > 40) W.clearInterval(iv);
        }, 25);
      } catch (e) { U.err = 'first ' + e; }
    }, { capture: true, passive: true });
  } catch (e) { U.err = 'pd ' + e; }
})(typeof window !== 'undefined' ? window : this);
