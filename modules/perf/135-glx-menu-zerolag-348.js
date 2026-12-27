
/* GLX-MENU-ZEROLAG-348: keeps every Glencraft menu responsive on phone.
   1. While a menu is open, html.glx-mzl348-menu turns on the light CSS pass above (no blur / drop-shadow /
      backdrop blur / blend modes / endless decorative animations, lighter shadows on repeated tiles).
   2. Duplicate copies of the identical #scr-title.m65 stylesheet (200+ repeats) are disabled, keeping the
      LAST copy so the cascade result is unchanged; this makes every style recalculation cheaper.
   3. The 3D renderer keeps drawing behind menus, but at most ~2 frames per second on the title/world
      backdrop and ~4 per second behind in-game menus (pause, bag, chest, furnace, notes, map, death).
      Off-screen target passes (icons, shadows) always go through. Full rate resumes the instant it closes.
   4. Background icon finishing (data: image loads that end in canvas encoding) and idle icon builders are
      paced while a menu is open and released as soon as it closes, or when the bag/chest/furnace needs them.
   Never active on the boot or loading screens or during Play transitions.
   Off-switch: ?noMenuZeroLag348=1 or window.__noMenuZeroLag348 = 1. Strictly additive. */
(function glxMenuZeroLag348(W) {
  'use strict';
  if (W.__menuZeroLag348) return;
  var D = W.document;
  var U = W.__menuZeroLag348 = { ver: '1.2.348-menu', on: 0, menu: 0, kind: '', dupDisabled: 0, skipped: 0, passed: 0,
    heldImg: 0, releasedImg: 0, heldIdle: 0, opens: 0, checks: 0, err: null };
  function off() {
    try {
      if (W.__noMenuZeroLag348) return true;
      var qs = String((W.location && W.location.search) || '');
      if (/[?&]noMenuZeroLag348=1(?:&|$)/.test(qs)) return true;
    } catch (_) {}
    return false;
  }
  if (off()) { U.off = 1; return; }
  U.on = 1;
  var HTML = D.documentElement;

  /* ---------- duplicate stylesheet copies ---------- */
  function dedupe() {
    try {
      var list = D.querySelectorAll('style');
      var groups = new Map();
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (s.id || s.disabled) continue;
        var t = s.textContent;
        if (!t || t.length < 400 || t.indexOf('#scr-title.m65') !== 0) continue;
        var arr = groups.get(t);
        if (!arr) { arr = []; groups.set(t, arr); }
        arr.push(s);
      }
      groups.forEach(function (arr) {
        for (var k = 0; k < arr.length - 1; k++) {
          try { arr[k].disabled = true; arr[k].setAttribute('data-glx-mzl348-dup', '1'); U.dupDisabled++; } catch (_) {}
        }
      });
    } catch (e) { U.err = 'dedupe ' + e; }
  }
  dedupe();
  W.addEventListener('load', function () { setTimeout(dedupe, 1500); });

  /* ---------- menu detection (class checks only, no layout reads) ---------- */
  function E(id) { return D.getElementById(id); }
  function scrOn(id) { var e = E(id); return !!(e && e.classList.contains('on')); }
  function ovlShown(id) { var e = E(id); return !!(e && !e.classList.contains('hidden')); }
  var menuOpen = false, kind = '', needsIcons = false;
  function detect() {
    try {
      if (scrOn('scr-loading') || scrOn('scr-boot')) return '';
      var st = false; try { st = (typeof started !== 'undefined') && !!started; } catch (_) {}
      if (!st) {
        if (ovlShown('pause')) return 'settings';
        var pn0 = E('pnUI'); if (pn0 && pn0.classList.contains('on')) return 'notes';
        if (scrOn('scr-title')) return 'title';
        if (scrOn('scr-worlds')) return 'worlds';
        if (scrOn('scr-create')) return 'create';
        if (scrOn('scr-confirm')) return 'confirm';
        if (scrOn('scr-pick')) return 'pick';
        return '';
      }
      var ld = E('scr-loading'); if (ld && ld.classList.contains('on')) return '';
      var mn = E('menu'); if (mn && mn.classList.contains('on')) return '';
      if (ovlShown('pause')) return 'pause';
      if (ovlShown('craft')) return 'craft';
      if (ovlShown('chestUI')) return 'chest';
      if (ovlShown('furnUI')) return 'furnace';
      if (ovlShown('dead')) return 'dead';
      var pn = E('pnUI'); if (pn && pn.classList.contains('on')) return 'notes';
      var mp = E('map1357'); if (mp && mp.classList.contains('on')) return 'map';
      var au = E('arcUI'); if (au && !au.classList.contains('hidden')) return '';
      return '';
    } catch (e) { U.err = 'detect ' + e; return ''; }
  }

  /* ---------- held background icon work ---------- */
  var heldImgs = [], heldIdle = [];
  var srcDesc = null;
  try { srcDesc = Object.getOwnPropertyDescriptor(W.HTMLImageElement.prototype, 'src'); } catch (_) {}
  function releaseImgs(all) {
    if (!heldImgs.length || !srcDesc) return;
    var n = all ? heldImgs.length : 1;
    for (var i = 0; i < n && heldImgs.length; i++) {
      var it = heldImgs.shift();
      try { it[0].__mzl348Held = 0; srcDesc.set.call(it[0], it[1]); U.releasedImg++; } catch (_) {}
    }
  }
  function releaseIdle(all) {
    if (!heldIdle.length) return;
    var ric = W.__mzl348NativeRIC || W.requestIdleCallback;
    var n = all ? heldIdle.length : 1;
    for (var i = 0; i < n && heldIdle.length; i++) {
      var it = heldIdle.shift();
      try { if (ric) ric.call(W, it[0], it[1]); else W.setTimeout(it[0], 16); } catch (_) {}
    }
  }
  if (srcDesc && srcDesc.set && srcDesc.get) {
    try {
      Object.defineProperty(W.HTMLImageElement.prototype, 'src', {
        configurable: true, enumerable: srcDesc.enumerable,
        get: function () { return srcDesc.get.call(this); },
        set: function (v) {
          try {
            if (menuOpen && !needsIcons && typeof v === 'string' && v.lastIndexOf('data:image', 0) === 0 && !this.isConnected) {
              this.__mzl348Held = 1; heldImgs.push([this, v]); U.heldImg++; return;
            }
          } catch (_) {}
          return srcDesc.set.call(this, v);
        }
      });
    } catch (e) { U.err = 'src ' + e; }
  }
  try {
    var ric0 = W.requestIdleCallback;
    if (typeof ric0 === 'function') {
      W.__mzl348NativeRIC = ric0;
      W.requestIdleCallback = function (fn, opts) {
        try {
          if (menuOpen && !needsIcons && typeof fn === 'function' && heldIdle.length < 400) {
            heldIdle.push([fn, opts]); U.heldIdle++; return 0;
          }
        } catch (_) {}
        return ric0.apply(W, arguments);
      };
    }
  } catch (e) { U.err = 'ric ' + e; }

  /* ---------- renderer pacing ---------- */
  var lastPass = 0, forceNext = true;
  function gapFor() { return (kind === 'title' || kind === 'worlds' || kind === 'create' || kind === 'confirm' || kind === 'pick' || kind === 'settings') ? 500 : 250; }
  function installRender() {
    try {
      var r = null;
      try { r = (typeof renderer !== 'undefined' && renderer) || W.renderer || null; } catch (_) { r = W.renderer || null; }
      if (!r || typeof r.render !== 'function') return;
      if (U.__renderHooked || r.render.__mzl348) return;
      U.__renderHooked = 1;
      var prev = r.render;
      var wrapped = function (sc, cam) {
        if (menuOpen) {
          var tgt = null;
          try { tgt = r.getRenderTarget ? r.getRenderTarget() : null; } catch (_) {}
          if (!tgt) {
            var now = performance.now();
            if (!forceNext && now - lastPass < gapFor()) { U.skipped++; return; }
            if (forceNext || now - lastPass >= gapFor()) { lastPass = now; forceNext = false; }
          }
        }
        U.passed++;
        return prev.apply(this, arguments);
      };
      wrapped.__mzl348 = 1;
      r.render = wrapped;
    } catch (e) { U.err = 'render ' + e; }
  }

  /* ---------- state sync ---------- */
  var wasOff = false;
  function sync() {
    U.checks++;
    if (off()) {
      if (!wasOff) {
        wasOff = true; menuOpen = false; kind = '';
        HTML.classList.remove('glx-mzl348-menu');
        try { var d = D.querySelectorAll('style[data-glx-mzl348-dup]'); for (var i = 0; i < d.length; i++) d[i].disabled = false; } catch (_) {}
        releaseImgs(true); releaseIdle(true);
      }
      U.menu = 0; return;
    }
    var k = detect();
    var open = !!k;
    needsIcons = (k === 'craft' || k === 'chest' || k === 'furnace');
    if (open !== menuOpen || k !== kind) {
      if (open && !menuOpen) { U.opens++; forceNext = true; }
      menuOpen = open; kind = k; U.menu = open ? 1 : 0; U.kind = k;
      HTML.classList.toggle('glx-mzl348-menu', open);
      if (!open || needsIcons) { releaseImgs(true); releaseIdle(true); }
    } else if (open && !needsIcons) {
      releaseImgs(false); releaseIdle(false);
    } else if (!open && (heldImgs.length || heldIdle.length)) {
      releaseImgs(true); releaseIdle(true);
    }
    installRender();
  }
  U.sync = sync;
  U.state = function () { return { menu: menuOpen, kind: kind, heldImgs: heldImgs.length, heldIdle: heldIdle.length, skipped: U.skipped, passed: U.passed, dupDisabled: U.dupDisabled }; };

  var mo = null;
  function start() {
    try {
      mo = new MutationObserver(function () { sync(); });
      mo.observe(D.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    } catch (e) { U.err = 'mo ' + e; }
    W.addEventListener('resize', function () { forceNext = true; });
    W.setInterval(sync, 150);
    sync();
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : this);
