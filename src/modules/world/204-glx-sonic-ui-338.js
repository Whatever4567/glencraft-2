
/* GLX-SONIC-UI-338 (Dezign, v1.2.338): Sonic Screwdriver HUD + phone touch UI. Additive only.
   1) Crisp inline-SVG Sonic Screwdriver icon (silver shaft, gold #f8cf71 collar, cyan #42f5e6 / #8cf7ff emitter)
      laid over the hotbar slot and bag slots that hold it (count badge and tap handlers untouched).
   2) Small micro-hint "#glx-sonic-tip-338" ("Sonic Screwdriver - Aim & Zap to Freeze") for ~3s after selecting it.
   3) Phone "ZAP" button "#glx-sonic-zap-338", shown only on touch while the Sonic Screwdriver is held and the game is live.
      Press = ONE zap: window.__sonic338.zap() (Modelz GLX-SONIC-338, freeze/unfreeze toggle on the aimed mob),
      fallback useItem() when GLX-SONIC-338 is absent, plus window.__sonicAni338.triggerZap() for the arm buzz.
   4) Status pill "#glx-sonic-status-338": "Frozen: <mob>" / "Unfrozen: <mob>" for 1.5s, driven by the
      'glx:sonic-zap' event that GLX-SONIC-338 fires for USE / hit / controller / ZAP button zaps.
   Off-switches: window.__noSonicUi338 = true, ?noSonicUi338=1, localStorage.glen_sonicui338 = 'off'.
   No animation-frame loops, no blur filters, no blend modes; one 180ms change-detected interval. */
(function glxSonicUi338(W) {
  'use strict';
  function isOff() {
    try { if (W.__noSonicUi338) return true; } catch (_) {}
    try { if (/[?&]noSonicUi338=(1|true|yes)?(&|#|$)/i.test(String(location.search || ''))) return true; } catch (_) {}
    try { if (W.localStorage && W.localStorage.getItem('glen_sonicui338') === 'off') return true; } catch (_) {}
    return false;
  }
  var U = W.__sonicUi338 = {
    ver: '1.2.338', on: 0, itemId: 0, held: 0, zapVisible: 0, icons: 0,
    zaps: 0, zapVia: '', statusShown: 0, lastStatus: '', err: null,
    showStatus: function (frozen, name) { showStatus(!!frozen, name); },
    triggerZap: function () { return doZap(); },
    refresh: function () { tick(); }
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }
  if (isOff()) { U.on = 0; U.bypassed = true; return; }
  U.on = 1;

  var ICON_SVG = '<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="glxSu338Steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6f7782"/>' +
    '<stop offset=".45" stop-color="#eef2f6"/><stop offset="1" stop-color="#7d858f"/></linearGradient>' +
    '<radialGradient id="glxSu338Glow"><stop offset="0" stop-color="#eaffff"/><stop offset=".45" stop-color="#8cf7ff"/>' +
    '<stop offset="1" stop-color="#42f5e6" stop-opacity=".15"/></radialGradient></defs>' +
    '<g transform="rotate(38 24 24)">' +
    '<rect x="20" y="24" width="8" height="19" rx="2.4" fill="url(#glxSu338Steel)" stroke="#3b4149" stroke-width=".8"/>' +
    '<path d="M21.5 28h5M21.5 31h5M21.5 34h5M21.5 37h5" stroke="#4b525b" stroke-width=".7"/>' +
    '<rect x="18.8" y="20.5" width="10.4" height="4" rx="1" fill="#f8cf71" stroke="#9a7422" stroke-width=".7"/>' +
    '<rect x="20.4" y="11" width="7.2" height="10" rx="1.6" fill="url(#glxSu338Steel)" stroke="#3b4149" stroke-width=".8"/>' +
    '<rect x="22.6" y="12.5" width="1.4" height="7" rx=".6" fill="#ffffff" opacity=".8"/>' +
    '<rect x="26.8" y="14" width="2.2" height="4" rx=".7" fill="#c9ced6" stroke="#3b4149" stroke-width=".5"/>' +
    '<circle cx="24" cy="8.2" r="6.2" fill="url(#glxSu338Glow)"/>' +
    '<circle cx="24" cy="8.2" r="2.6" fill="#eaffff"/><circle cx="24" cy="8.2" r="2.6" fill="none" stroke="#42f5e6" stroke-width=".9"/>' +
    '</g></svg>';
  var ZAP_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">' +
    '<path d="M13.5 2 5 13.5h5.2L9.4 22 19 10h-5.4z" fill="#eaffff" stroke="#42f5e6" stroke-width="1"/>' +
    '<path d="M20.5 5.5a6 6 0 0 1 0 6" fill="none" stroke="#8cf7ff" stroke-width="1.4" stroke-linecap="round"/></svg>';
  var TIP_TEXT = 'Sonic Screwdriver \u00b7 Aim & Zap to Freeze';

  var CSS = [
    '#glx-sonic-zap-338{position:fixed;z-index:7;display:none;align-items:center;justify-content:center;gap:4px;',
    'right:calc(244px + env(safe-area-inset-right,0px));',
    'bottom:calc(var(--slot,52px) + 44px + env(safe-area-inset-bottom,0px) + var(--statH,0px));',
    'width:58px;height:52px;border-radius:26px;box-sizing:border-box;padding:0;margin:0;',
    'border:2px solid #42f5e6;background:rgba(8,22,28,.86);color:#eaffff;',
    'font:800 13px/1 system-ui,sans-serif;letter-spacing:.06em;text-shadow:0 1px 2px #000;',
    'box-shadow:0 0 10px rgba(66,245,230,.55),inset 0 0 8px rgba(140,247,255,.25);',
    'touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;cursor:pointer}',
    '#glx-sonic-zap-338.on{display:flex}',
    '#glx-sonic-zap-338.prs{background:rgba(24,86,92,.95);transform:scale(.93);box-shadow:0 0 16px rgba(140,247,255,.9)}',
    'body.padOn #glx-sonic-zap-338,body.inmenu #glx-sonic-zap-338{display:none!important}',
    '@media (orientation:portrait){#glx-sonic-zap-338{right:calc(14px + env(safe-area-inset-right,0px));',
    'bottom:calc(var(--slot,52px) + 250px + env(safe-area-inset-bottom,0px) + var(--statH,0px))}}',
    '#glx-sonic-status-338{position:fixed;left:50%;top:calc(52px + env(safe-area-inset-top,0px));transform:translateX(-50%);',
    'z-index:62;display:none;align-items:center;gap:7px;pointer-events:none;white-space:nowrap;',
    'padding:5px 13px 5px 10px;border-radius:14px;background:rgba(14,20,28,.88);border:1.5px solid #6ff5ff;color:#eafcff;',
    'font:700 14px/1.2 system-ui,sans-serif;text-shadow:0 1px 2px #000;opacity:0;transition:opacity .22s ease}',
    '#glx-sonic-status-338.on{display:flex;opacity:1}',
    '#glx-sonic-status-338.unf{border-color:#f8cf71;color:#fff3d6}',
    '#glx-sonic-status-338 i{width:9px;height:9px;border-radius:50%;background:#6ff5ff;box-shadow:0 0 7px #6ff5ff;display:inline-block}',
    '#glx-sonic-status-338.unf i{background:#f8cf71;box-shadow:0 0 7px #f8cf71}',
    'html.glx-c336-compass-opt #glx-sonic-status-338{top:calc(78px + env(safe-area-inset-top,0px))}',
    '#glx-sonic-tip-338{position:fixed;left:50%;transform:translateX(-50%);z-index:8;display:none;pointer-events:none;white-space:nowrap;',
    'bottom:calc(var(--slot,52px) + 46px + env(safe-area-inset-bottom,0px) + var(--statH,0px));',
    'padding:3px 10px;border-radius:10px;background:rgba(8,22,28,.82);border:1px solid rgba(66,245,230,.7);color:#d9fffb;',
    'font:700 12px/1.3 system-ui,sans-serif;text-shadow:0 1px 2px #000;opacity:0;transition:opacity .3s ease}',
    '#glx-sonic-tip-338.on{display:block;opacity:1}',
    '.glx-sonic-ico-338{position:absolute;left:8%;top:6%;width:84%;height:84%;pointer-events:none;z-index:1;display:block}',
    '.glx-sonic-ico-338 svg{display:block;width:100%;height:100%;filter:drop-shadow(0 1px 1px rgba(0,0,0,.7))}',
    '#hotbar .slot>.glx-sonic-ico-338~b,.gslot>.glx-sonic-ico-338~b{z-index:2}'
  ].join('');

  var zapBtn = null, pill = null, tip = null, built = false;
  var tipUntil = 0, lastSelSeen = -1, pillTimer = 0, pillHideTimer = 0;

  function sonicId() {
    try {
      var s = W.__sonic338;
      if (s && typeof s.itemId === 'number' && s.itemId > 0) return s.itemId;
      if (typeof IT !== 'undefined' && IT && typeof IT.SONIC === 'number') return IT.SONIC;
      if (typeof NAMES !== 'undefined' && NAMES) {
        for (var k in NAMES) {
          var n = String(NAMES[k] || '').toLowerCase();
          if (n.indexOf('sonic') >= 0 && n.indexOf('screwdriver') >= 0) return +k;
        }
      }
    } catch (e) { ERR('sonicId', e); }
    return 0;
  }
  function isSonicItem(id) {
    var sid = sonicId();
    if (sid && +id === sid) return true;
    try {
      if (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) {
        var n = String(NAMES[id]).toLowerCase();
        return n.indexOf('sonic') >= 0 || n.indexOf('screwdriver') >= 0;
      }
    } catch (_) {}
    return false;
  }
  function holding() {
    try {
      var s = W.__sonic338;
      if (s && typeof s.isHolding === 'function' && s.itemId) return !!s.isHolding();
      var sid = sonicId();
      if (!sid || typeof selId === 'undefined' || +selId !== sid) return false;
      if (typeof cnt === 'function' && cnt(sid) <= 0) return false;
      return true;
    } catch (_) { return false; }
  }
  function live() {
    try {
      if (typeof started !== 'undefined' && !started) return false;
      if (typeof dead !== 'undefined' && dead) return false;
      if (typeof menuOpen !== 'undefined' && menuOpen) return false;
      if (typeof paused !== 'undefined' && paused) return false;
    } catch (_) {}
    return true;
  }
  function isTouch() {
    try { if (document.body && document.body.classList.contains('touch')) return true; } catch (_) {}
    try { if (W.matchMedia && W.matchMedia('(pointer:coarse)').matches) return true; } catch (_) {}
    return false;
  }

  function build() {
    if (built || !document.body) return;
    var st = document.createElement('style'); st.id = 'glx-sonic-ui-338-css'; st.textContent = CSS;
    document.head.appendChild(st);
    zapBtn = document.createElement('button');
    zapBtn.id = 'glx-sonic-zap-338'; zapBtn.type = 'button';
    zapBtn.setAttribute('data-testid', 'sonic-zap-338');
    zapBtn.setAttribute('aria-label', 'Zap with Sonic Screwdriver');
    zapBtn.innerHTML = ZAP_SVG + '<span>ZAP</span>';
    zapBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      zapBtn.classList.add('prs');
      setTimeout(function () { if (zapBtn) zapBtn.classList.remove('prs'); }, 140);
      doZap();
    }, { passive: false });
    zapBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
    document.body.appendChild(zapBtn);
    pill = document.createElement('div');
    pill.id = 'glx-sonic-status-338'; pill.setAttribute('role', 'status'); pill.setAttribute('aria-live', 'polite');
    pill.innerHTML = '<i></i><span></span>';
    document.body.appendChild(pill);
    tip = document.createElement('div');
    tip.id = 'glx-sonic-tip-338'; tip.textContent = TIP_TEXT;
    document.body.appendChild(tip);
    built = true;
  }

  function cleanName(n) {
    var s = String(n == null ? '' : n).replace(/_/g, ' ').trim();
    if (!s) return 'Mob';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function showStatus(frozen, name) {
    if (isOff()) return;
    build();
    if (!pill) return;
    var txt = (frozen ? 'Frozen: ' : 'Unfrozen: ') + cleanName(name);
    pill.lastChild.textContent = txt;
    pill.classList.toggle('unf', !frozen);
    pill.style.display = 'flex';
    pill.classList.add('on');
    U.statusShown++; U.lastStatus = txt;
    if (pillTimer) clearTimeout(pillTimer);
    if (pillHideTimer) clearTimeout(pillHideTimer);
    pillTimer = setTimeout(function () {
      pill.classList.remove('on');
      pillHideTimer = setTimeout(function () { if (pill && !pill.classList.contains('on')) pill.style.display = 'none'; }, 240);
    }, 1500);
  }
  W.addEventListener('glx:sonic-zap', function (ev) {
    try {
      var d = ev && ev.detail;
      if (!d || !d.hit || isOff()) return;
      showStatus(!!d.frozen, d.name);
    } catch (e) { ERR('zapEvent', e); }
  });

  var lastZapMs = 0;
  function doZap() {
    var now = Date.now();
    if (now - lastZapMs < 200) return null;
    lastZapMs = now;
    if (!holding() || !live()) return null;
    U.zaps++;
    try {
      var a = W.__sonicAni338;
      if (a && typeof a.triggerZap === 'function') a.triggerZap();
    } catch (e) { ERR('ani', e); }
    var res = null;
    try {
      var s = W.__sonic338;
      if (s && typeof s.zap === 'function' && !s.bypassed) { res = s.zap(); U.zapVia = 'sonic338.zap'; }
      else if (typeof useItem === 'function') { useItem(); U.zapVia = 'useItem'; }
    } catch (e) { ERR('zap', e); }
    return res;
  }

  function decorateIcons() {
    var sid = sonicId();
    U.itemId = sid;
    var list = [];
    var hb = document.getElementById('hotbar');
    if (hb) for (var i = 0; i < hb.children.length; i++) list.push(hb.children[i]);
    var bags = document.querySelectorAll('#invHot .gslot[title],#invGrid .gslot[title]');
    for (var b = 0; b < bags.length; b++) list.push(bags[b]);
    var n = 0;
    for (var j = 0; j < list.length; j++) {
      var el = list[j], t = el.getAttribute && el.getAttribute('title');
      var isS = false;
      if (t) { var tl = t.toLowerCase(); isS = tl.indexOf('sonic') >= 0 && tl.indexOf('screwdriver') >= 0; }
      if (!isS && sid && el.dataset && el.dataset.testid === 'hotbar-slot-sonic-screwdriver') isS = true;
      var ico = el.querySelector ? el.querySelector(':scope > .glx-sonic-ico-338') : null;
      if (isS) {
        n++;
        if (!ico) {
          ico = document.createElement('span');
          ico.className = 'glx-sonic-ico-338';
          ico.innerHTML = ICON_SVG;
          el.insertBefore(ico, el.firstChild);
        }
      } else if (ico) ico.remove();
    }
    U.icons = n;
  }

  function setCls(el, cls, on) { if (el && el.classList.contains(cls) !== on) el.classList.toggle(cls, on); }

  function tick() {
    try {
      if (document.hidden) return;
      if (isOff()) { teardown(); return; }
      build();
      if (!built) return;
      decorateIcons();
      var h = holding(), lv = live();
      U.held = h ? 1 : 0;
      var showZap = h && lv && isTouch();
      setCls(zapBtn, 'on', showZap);
      U.zapVisible = showZap ? 1 : 0;
      var cur = (typeof selId !== 'undefined') ? +selId : -1;
      if (cur !== lastSelSeen) {
        lastSelSeen = cur;
        tipUntil = (h && lv) ? Date.now() + 3000 : 0;
      }
      if (!h || !lv) tipUntil = 0;
      setCls(tip, 'on', tipUntil > Date.now());
    } catch (e) { ERR('tick', e); }
  }
  function teardown() {
    [zapBtn, pill, tip, document.getElementById('glx-sonic-ui-338-css')].forEach(function (x) { if (x && x.parentNode) x.parentNode.removeChild(x); });
    var icos = document.querySelectorAll('.glx-sonic-ico-338');
    for (var i = 0; i < icos.length; i++) icos[i].remove();
    zapBtn = pill = tip = null; built = false; U.on = 0;
  }

  function boot() { build(); tick(); setInterval(tick, 350); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : this);
