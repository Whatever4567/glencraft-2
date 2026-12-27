
/* ===================== GLX-DEEP-CAVES-338 (Earth Accuracy 3d): deep open caves load smoothly, no unloaded holes, no black overlays =====================
   Root causes found on v1.2.337 (b4cd177):
   1) glx-fix329 hides the whole surface chunk group (blockGroup) once P.y < -14 under a roof, and glx-tpcaveperf hides it below y -52.
      blockGroup draws every block from Y0 up, including the Y0 undersides that seal the roof of the first deep cave layer
      (lush cavern ceilings sit at y -2..-5, open shafts and cave mouths reach Y0/Y1). Hiding it removes those roofs and shaft walls,
      so the near-black cave background (0x0b0a0e) shows through as black holes / black bands. When the player then rises above -14
      while still below -52, fix329 drops its saved flag without restoring, and blockGroup can stay hidden.
   2) GLX-TPCAVEPERF turns off the 1.2.150 cave visibility mesher (cv1417) and the cave1403 corridor keep-set below y -4, so the deep
      earth mesher (c324) only keeps a ring of RN 2..3 chunks (about 52..78 blocks) on phones, while the deep render wrap sets
      fog.far = 150. Far cavern walls past the meshed ring are simply not drawn and the black background shows = unloaded holes.
   3) The deep cave background / fog colour is 0x0b0a0e (almost pure black), so any gap reads as a pitch-black patch.
   Fix (strictly additive, nothing deleted, no textures touched, castles untouched):
   - while the player is in the deep layers, blockGroup and earth324 are kept visible (checked right before each world draw through
     scene.onBeforeRender, so there is never a hidden frame);
   - a modest keep ring (phone 4, desktop 5 chunks) is fed to c324 through cave1403.c324Keep while deep, so cavern walls out to the
     fog distance are meshed; c324 builds them nearest first in its own time budget, and we only top up chunks that are missing,
     at most once per 400 ms, never during a vertical band change;
   - deep background / fog colour is lifted to a dark stone-slate floor (never pitch black). No full-screen black DOM overlay tied to caves
     was found (sleepFade / flash / hurt are event effects and are left alone), so no CSS is added.
   Cost: no per-frame allocations, no scene.traverse, one small ring scan every 400 ms while deep.
   Off-switches: ?noDeepCaves338=1, window.__noDeepCaves338 = true, localStorage.glen_nodeepcaves338 = '1'.
   QA: window.__deepCaves338.stats(). ===================================================================== */
(function glxDeepCaves338(WIN) {
  'use strict';
  if (!WIN) return;
  var U = WIN.__deepCaves338 = {
    ver: 'dc338-1', on: 1, deep: 0, frames: 0, bgRestored: 0, earthRestored: 0, keepAdded: 0, keepSize: 0,
    slateLifts: 0, ringScans: 0, missingNear: 0, err: null
  };
  function offNow() {
    try { if (WIN.__noDeepCaves338) return true; } catch (_) {}
    try { var q = new URLSearchParams(WIN.location.search || ''); if (q.get('noDeepCaves338') === '1' || q.get('nodeepcaves338') === '1') return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nodeepcaves338') === '1') return true; } catch (_) {}
    return false;
  }
  if (offNow()) { U.on = 0; }
  var ERR = function (w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); };
  var isPhone = false;
  try { isPhone = /Android|iPhone|iPad|Mobile/i.test((WIN.navigator && navigator.userAgent) || ''); } catch (_) {}
  U.phone = isPhone ? 1 : 0;

  function inDeep() {
    try {
      if (typeof started === 'undefined' || !started) return false;
      if (typeof DIM !== 'undefined' && DIM.cur) return false;
      if (typeof P === 'undefined' || !P) return false;
      if (WIN.__tbox && WIN.__tbox.inside) return false;
      return P.y < -4;
    } catch (_) { return false; }
  }

  /* ---------- 1) keep the surface group (Y0 roof seal) and the deep earth group visible ---------- */
  var earthRoot = null, earthAt = 0;
  function earth() {
    var now = performance.now();
    if (earthRoot && earthRoot.parent) return earthRoot;
    if (earthAt && now - earthAt < 2000) return earthRoot;
    earthAt = now;
    try { earthRoot = (typeof scene !== 'undefined' && scene && scene.getObjectByName) ? scene.getObjectByName('earth324') : null; } catch (_) { earthRoot = null; }
    return earthRoot;
  }
  function keepVisible() {
    try { if (typeof blockGroup !== 'undefined' && blockGroup && !blockGroup.visible) { blockGroup.visible = true; U.bgRestored++; } } catch (e) { ERR('bg', e); }
    try { var er = earth(); if (er && !er.visible) { er.visible = true; U.earthRestored++; } } catch (e) { ERR('er', e); }
  }

  /* ---------- 2) deep keep ring for the c324 mesher ---------- */
  var ringKeys = [], lastRing = 0, lastPC = '', wasDeep = false;
  function keepSet() { try { var c = WIN.__cave1403; return (c && !WIN.__noCave1403 && c.c324Keep) ? c.c324Keep : null; } catch (_) { return null; } }
  function protectKeep(set) {
    if (!set || set.__dc338) return;
    try {
      var cl0 = set.clear;
      set.clear = function () { if (U.on && !offNow() && inDeep()) return set; return cl0.call(set); };
      set.__dc338 = 1;
    } catch (e) { ERR('prot', e); }
  }
  function releaseRing() {
    var set = keepSet();
    if (set && ringKeys.length) { for (var i = 0; i < ringKeys.length; i++) set.delete(ringKeys[i]); }
    ringKeys.length = 0; lastPC = '';
  }
  function topUpRing() {
    var set = keepSet(); if (!set) return;
    protectKeep(set);
    var ch = (typeof CH === 'number' && CH > 0) ? CH : 26;
    var R = isPhone ? 4 : 5;
    var pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
    var pc = pcx + ',' + pcz + ',' + Math.floor(P.y / 8);
    var now = performance.now();
    if (pc === lastPC && now - lastRing < 1500) return;
    lastRing = now; U.ringScans++;
    /* drop our old keys that fell outside the new ring */
    for (var i = ringKeys.length - 1; i >= 0; i--) {
      var p = ringKeys[i], c1 = p.indexOf(','), kx = +p.slice(0, c1), kz = +p.slice(c1 + 1);
      if (Math.max(Math.abs(kx - pcx), Math.abs(kz - pcz)) > R) { set.delete(p); ringKeys.splice(i, 1); }
    }
    for (var dx = -R; dx <= R; dx++) for (var dz = -R; dz <= R; dz++) {
      var k = (pcx + dx) + ',' + (pcz + dz);
      if (!set.has(k)) { set.add(k); if (ringKeys.indexOf(k) < 0) ringKeys.push(k); U.keepAdded++; }
    }
    lastPC = pc; U.keepSize = set.size;
    /* nearby surface chunks (Y0 roof seal) missing? queue them */
    try {
      if (typeof chunkObjs !== 'undefined' && chunkObjs && typeof dirtyCh !== 'undefined' && dirtyCh) {
        var miss = 0;
        for (var ax = -2; ax <= 2; ax++) for (var az = -2; az <= 2; az++) {
          var id = (pcx + ax) * 64 + (pcz + az);
          if (pcx + ax < 0 || pcz + az < 0) continue;
          if (!chunkObjs.has(id)) { dirtyCh.add(id); miss++; }
        }
        U.missingNear = miss;
      }
    } catch (e) { ERR('surf', e); }
  }

  /* ---------- 3) dark stone-slate floor for deep background + fog ---------- */
  var SLATE = null, tmp = null;
  function liftCol(c) {
    if (!c || !c.isColor) return;
    if (!SLATE) { SLATE = new c.constructor(0x232830); tmp = new c.constructor(); }
    /* luminance in linear space */
    var l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    var floorL = 0.0175;
    if (l < floorL) {
      var t = Math.min(1, (floorL - l) / floorL);
      tmp.copy(c); c.lerp(SLATE, 0.55 + 0.45 * t); U.slateLifts++;
    }
  }
  function liftDeep() {
    try {
      if (typeof scene === 'undefined' || !scene) return;
      if (scene.background && scene.background.isColor) liftCol(scene.background);
      if (scene.fog && scene.fog.color) liftCol(scene.fog.color);
      if (typeof hemi !== 'undefined' && hemi && hemi.intensity < 0.2) hemi.intensity = 0.2;
    } catch (e) { ERR('slate', e); }
  }

  /* ---------- draw-time hook ---------- */
  function beforeDraw() {
    try {
      var off = offNow();
      if (off) { if (U.on) { U.on = 0; if (wasDeep) { releaseRing(); wasDeep = false; } } return; }
      U.on = 1;
      var deep = inDeep();
      U.deep = deep ? 1 : 0;
      if (!deep) { if (wasDeep) { releaseRing(); wasDeep = false; } return; }
      wasDeep = true;
      U.frames++;
      keepVisible();
      liftDeep();
      var now = performance.now();
      if (!beforeDraw._t || now - beforeDraw._t > 400) { beforeDraw._t = now; topUpRing(); }
    } catch (e) { ERR('draw', e); }
  }
  function hook() {
    try {
      if (typeof scene === 'undefined' || !scene) return false;
      if (scene.__dc338) return true;
      var prev = scene.onBeforeRender;
      scene.onBeforeRender = function () {
        if (typeof prev === 'function' && prev !== noop) { try { prev.apply(this, arguments); } catch (_) {} }
        beforeDraw(arguments[0]);
      };
      scene.__dc338 = 1;
      return true;
    } catch (e) { ERR('hook', e); return false; }
  }
  var noop = function () {};
  if (!hook()) { var hi = setInterval(function () { if (hook()) clearInterval(hi); }, 500); }

  U.stats = function () {
    var bg = null, er = null;
    try { bg = (typeof blockGroup !== 'undefined' && blockGroup) ? (blockGroup.visible ? 1 : 0) : null; } catch (_) {}
    try { var e = earth(); er = e ? (e.visible ? 1 : 0) : null; } catch (_) {}
    return { ver: U.ver, on: U.on, off: offNow() ? 1 : 0, deep: U.deep, frames: U.frames, blockGroupVisible: bg, earthVisible: er,
      bgRestored: U.bgRestored, earthRestored: U.earthRestored, keepAdded: U.keepAdded, keepSize: U.keepSize, ringScans: U.ringScans,
      missingNear: U.missingNear, slateLifts: U.slateLifts, phone: U.phone, err: U.err };
  };
  U._beforeDraw = beforeDraw;
})(typeof window !== 'undefined' ? window : this);
