
/* GLX-V1313UI (b1312-v1.2.112, t1318): user's voxel loading screen + chunky gold
   GLENCRAFT logo. Old serif wordmark (.glogo ::after text / svg, #start h1) is
   HIDDEN via CSS, not deleted. Loading screen: clean voxel sunset backdrop
   (1920 / 3840 when width*dpr >= 2560), logo left of centre, gold-framed green
   bar under it, status / % / version stacked left-aligned under the bar. */
(function v1313ui() {
  const U = window.__v1313ui = {err: null, ok: 0, logos: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  try {
    const LOGO = 'assets/ui/logo-glencraft-blocky-gold.webp';
    const four = (function () { try { return (innerWidth * (devicePixelRatio || 1)) >= 2560; } catch (_) { return false; } })();
    const BG = four ? 'bg/voxel-sunset-4k.webp' : 'bg/voxel-sunset.webp';
    U.bg = BG;
    const css = [
      /* hide old wordmark everywhere the new logo replaces it */
      'html body .glogo.v1313has::after{content:none!important;display:none!important}',
      'html body .glogo.v1313has > svg{display:none!important}',
      'html body #start .panel h1.v1313old{display:none!important}',
      'html body .glogo.v1313has{display:flex!important;justify-content:center;align-items:flex-start}',
      'html body .glogo > img.v1313logo{display:block;width:min(86vw,820px,calc(26vh * 4.685));height:auto;max-width:100%;margin:0 auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6));pointer-events:none;user-select:none}',
      '@media (orientation:landscape) and (max-height:500px){html body .glogo > img.v1313logo{width:min(56vw,calc(24vh * 4.685))}}',
      'html body #scr-title .glogo.v1313has, html body #scr-boot .glogo.v1313has{padding-top:max(10px,env(safe-area-inset-top))}',
      'img.v1313logo.v1313start{display:block;width:min(100%,340px);height:auto;margin:0 auto 8px}',
      /* loading screen */
      '#scr-loading.v1313{--lw:clamp(240px,43vw,1700px);background:#140c10!important}',
      '#scr-loading.v1313 > .v1313bg{position:absolute;inset:0;z-index:0;background:#140c10 url(' + BG + ') 62% 50%/cover no-repeat;pointer-events:none}',
      '#scr-loading.v1313 > .c122bg, #scr-loading.v1313 > .spin-blocks, #scr-loading.v1313 .c3d{display:none!important}',
      '#scr-loading.v1313 > .glogo{display:none!important}',
      '#v1313col{position:absolute;z-index:2;left:max(11.5vw,env(safe-area-inset-left),12px);top:35vh;width:var(--lw);display:flex;flex-direction:column;align-items:flex-start;gap:0}',
      '#v1313col > img.v1313logo{display:block;width:100%;height:auto;filter:drop-shadow(0 calc(var(--lw)*.012) calc(var(--lw)*.014) rgba(0,0,0,.75));pointer-events:none;user-select:none}',
      'html body #scr-loading.v1313 #v1313col #loadW.liquid1285, html body #scr-loading.v1313 #v1313col #loadW{position:relative;width:calc(var(--lw)*1.04)!important;max-width:none!important;margin:calc(var(--lw)*.035) 0 0 calc(var(--lw)*-.01)!important;height:clamp(12px,calc(var(--lw)*.04),60px)!important;border:clamp(2px,calc(var(--lw)*.006),8px) solid #e8b44a!important;border-radius:clamp(4px,calc(var(--lw)*.012),18px)!important;background:linear-gradient(180deg,#050403,#1b1308)!important;overflow:visible!important;box-shadow:0 0 0 clamp(1px,calc(var(--lw)*.003),4px) #6b4210,0 0 calc(var(--lw)*.02) rgba(255,190,80,.45),inset 0 2px 4px rgba(0,0,0,.8)!important}',
      'html body #scr-loading.v1313 #v1313col #loadW .load-fill, html body #scr-loading.v1313 #v1313col #loadW > i{border-radius:clamp(2px,calc(var(--lw)*.008),12px);background-color:#3fd21e!important;background-image:linear-gradient(180deg,#e8ffb0 0%,#59ec2c 30%,#25b812 70%,#137a0a 100%)!important;box-shadow:0 0 calc(var(--lw)*.015) rgba(90,255,60,.6)}',
      '#v1313col #loadW > .v1313cap{position:absolute;top:50%;width:clamp(8px,calc(var(--lw)*.026),40px);height:calc(100% + clamp(8px,calc(var(--lw)*.026),40px));transform:translateY(-50%);background:linear-gradient(180deg,#fff0b0,#e8b44a 45%,#8a5a14);border:clamp(1px,calc(var(--lw)*.003),4px) solid #5a3608;border-radius:3px;box-shadow:0 0 8px rgba(255,190,80,.5);pointer-events:none;z-index:3}',
      '#v1313col #loadW > .v1313cap.l{left:calc(clamp(4px,calc(var(--lw)*.013),20px) * -1)}',
      '#v1313col #loadW > .v1313cap.r{right:calc(clamp(4px,calc(var(--lw)*.013),20px) * -1)}',
      'html body #scr-loading.v1313 #v1313col #loadTip, html body #scr-loading.v1313 #v1313col #loadPct, html body #scr-loading.v1313 #v1313col #loadDbg{text-align:left!important;color:#ffd98a!important;font-family:GlenBold,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif!important;font-weight:800!important;text-shadow:0 2px 0 #3a2304,0 0 10px rgba(0,0,0,.85)!important;opacity:1!important;max-width:none!important;letter-spacing:.01em!important;margin-left:calc(var(--lw)*.015)!important}',
      'html body #scr-loading.v1313 #v1313col #loadTip{font-size:clamp(13px,calc(var(--lw)*.04),58px)!important;margin-top:calc(var(--lw)*.03)!important;line-height:1.2!important}',
      'html body #scr-loading.v1313 #v1313col #loadPct{font-size:clamp(20px,calc(var(--lw)*.065),96px)!important;margin-top:calc(var(--lw)*.012)!important;line-height:1.1!important;color:#ffe2a0!important}',
      'html body #scr-loading.v1313 #v1313col #loadDbg{font-size:clamp(10px,calc(var(--lw)*.028),40px)!important;margin-top:calc(var(--lw)*.01)!important;line-height:1.2!important;color:#f3dfb0!important}',
      '@media (orientation:portrait){#scr-loading.v1313{--lw:min(86vw,760px)}#v1313col{left:max(7vw,env(safe-area-inset-left));top:28vh}#scr-loading.v1313 > .v1313bg{background-position:58% 50%}}',
      '@media (orientation:portrait){html body #scr-title .glogo > img.v1313logo, html body #scr-boot .glogo > img.v1313logo{width:min(76vw,640px)}}',
      'html body #pauseTitle .v1313oldtxt{display:none!important}',
      'html body #pauseTitle img.v1313pause{display:block;width:min(70vw,300px);height:auto;margin:0 auto 4px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.6))}',
      'html body #pauseTitle.v1313has::before{display:none!important}',
      '@media (orientation:landscape) and (max-height:500px){#scr-loading.v1313{--lw:min(43vw,96vh * 2)}#v1313col{top:30vh;left:max(9vw,env(safe-area-inset-left),12px)}}'
    ].join('\n');
    const st = document.createElement('style'); st.id = 'v1313css'; st.textContent = css; document.head.appendChild(st);
    function mkLogo(extra) {
      const im = new Image(); im.className = 'v1313logo' + (extra ? ' ' + extra : '');
      im.alt = 'Glencraft'; im.decoding = 'async'; im.draggable = false; im.src = LOGO; return im;
    }
    function upgrade(root) {
      (root || document).querySelectorAll('.glogo').forEach(function (g) {
        if (g.querySelector(':scope > img.v1313logo')) { g.classList.add('v1313has'); return; }
        g.classList.add('v1313has'); g.insertBefore(mkLogo(), g.firstChild); U.logos++;
      });
    }
    upgrade(document);
    try {
      const h1 = document.querySelector('#start .panel h1');
      if (h1 && !h1.classList.contains('v1313old')) { h1.classList.add('v1313old'); h1.parentNode.insertBefore(mkLogo('v1313start'), h1); U.logos++; }
    } catch (e) { ERR('start', e); }
    /* overlays that clone .glogo later (c263 reset screen) */
    try {
      new MutationObserver(function (ms) {
        for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.classList.contains('glogo') || n.querySelector && n.querySelector('.glogo'))) upgrade(n.parentNode || n);
      }).observe(document.body, {childList: true, subtree: false});
    } catch (e) { ERR('mo', e); }
    const L = document.getElementById('scr-loading');
    if (L) {
      L.classList.add('v1313');
      const bg = document.createElement('div'); bg.className = 'v1313bg'; bg.setAttribute('aria-hidden', 'true');
      L.insertBefore(bg, L.firstChild);
      const col = document.createElement('div'); col.id = 'v1313col'; col.setAttribute('data-testid', 'loading-voxel-column');
      col.appendChild(mkLogo('v1313load'));
      ['loadW', 'loadTip', 'loadPct', 'loadDbg'].forEach(function (id) { const el = document.getElementById(id); if (el) col.appendChild(el); });
      L.appendChild(col);
      const bar = document.getElementById('loadW');
      if (bar) ['l', 'r'].forEach(function (s) { const c = document.createElement('b'); c.className = 'v1313cap ' + s; c.setAttribute('aria-hidden', 'true'); bar.appendChild(c); });
    }
    /* pause header: c292 writes 'Glencraft<span class=c292b>GAME PAUSED</span>' */
    function fixPause() {
      try {
        const t = document.getElementById('pauseTitle'); if (!t) return;
        for (const n of [...t.childNodes]) {
          if (n.nodeType === 3 && /glencraft/i.test(n.textContent)) {
            const sp = document.createElement('span'); sp.className = 'v1313oldtxt'; t.insertBefore(sp, n); sp.appendChild(n);
          }
        }
        if (t.querySelector('.v1313oldtxt') && !t.querySelector('img.v1313pause')) { t.classList.add('v1313has'); t.insertBefore(mkLogo('v1313pause'), t.firstChild); U.logos++; }
      } catch (e) { ERR('pause', e); }
    }
    fixPause(); setInterval(fixPause, 500);
    U.ok = 1;
  } catch (e) { ERR('init', e); }
})();
