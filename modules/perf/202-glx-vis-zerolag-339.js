
/* ===================== GLX-VIS-ZEROLAG-339 (Visualz): Mali-G615 deep-underground surface-pass cull + zero-opacity sky skip.
   Deep underground (P.y < -14, outside the TARDIS: window.__tbox.inside, overworld only), for the duration of each main-scene
   render only:
   - surface-only sky things are not drawn: skyDome, stars, sunDisc, moonDisc, moonHalo, sunHalo, the clouds, scenery,
     nsky / planets / planets318 / agsky / farUK, and surface weather (rain, snow, splashes, rain1500 clouds / sheets /
     rainbow / mist / drips and the rain1501 overlay scene). Done with material.visible (render-list skip), so other
     scripts that toggle .visible never fight it and nothing stale is left behind. Every prior value is put back right
     after the render.
   - the sun shadow-map pass is skipped (shadowMap.autoUpdate / needsUpdate off + sunL.castShadow off for that render),
     prior values put back right after; one fresh shadow redraw is requested when you climb back up.
   - if the background or fog would be a bright sky colour, it is held at dark Smoo Cave rock #181714 for that render.
   Enter below -14, leave at -12.5 or above (tiny hysteresis, no flicker). Climbing out, entering the TARDIS, another
   dimension, or an off-switch restores everything on the very next render.
   Above ground (touch phones): sky points / sprites / discs whose material opacity is ~0 are skipped for that render
   (invisible anyway, saves the draw).
   Cave lighting, torch glow and the glx-world336 warm #ff9b42 torch bounce are untouched. Zero block textures touched.
   Off switch: ?noVisZeroLag339=1, window.__noVisZeroLag339 = true, localStorage.glen_vis_zerolag_339 = 'off'. */
(function glxVisZeroLag339(WIN) {
  'use strict';
  var U = WIN.__glxVisZeroLag339 = { ver: 'GLX-VIS-ZEROLAG-339', on: 0, under: 0, enters: 0, leaves: 0, renders: 0,
    culled: 0, shadowSkips: 0, bgHeld: 0, zeroSkip: 0, cached: 0, hooked: 0, err: null,
    state: function () { return { on: U.on, under: U.under, enters: U.enters, leaves: U.leaves, cached: U.cached,
      culled: U.culled, shadowSkips: U.shadowSkips, bgHeld: U.bgHeld, zeroSkip: U.zeroSkip, hooked: U.hooked, err: U.err }; } };
  var ERR = function (w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 160); };

  function isOff() {
    if (WIN.__noVisZeroLag339) return true;
    try { if (/[?&]noVisZeroLag339=1(?:&|$)/.test(WIN.location.search)) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_vis_zerolag_339') === 'off') return true; } catch (_) {}
    return false;
  }

  /* cached surface-only objects (filled once lazily, refreshed every 2 s by walking direct children only) */
  var objs = [], mats = [], matObj = [], zeroList = [], lastScan = -1e9;
  var NAME = /^(nsky|planets|planets318|agsky|farUK|scenery|clouds|cloud|cloudLayer|cloudGroup)$|^rain1500-(clouds|sheets|rainbow|mist|drips)$|^rain1504-crowns$|^cl1316|^sky1312/;

  function pushObj(o) {
    if (!o || !o.isObject3D || objs.indexOf(o) >= 0) return;
    objs.push(o);
  }
  function isWeatherPoints(o) {
    if (!o.isPoints || !o.material) return false;
    var s = o.material.size;
    return s === 0.14 || s === 0.09;
  }
  function scanList(list) {
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (!o) continue;
      if ((o.name && NAME.test(o.name)) || isWeatherPoints(o)) pushObj(o);
      else if (o.isInstancedMesh && o.material && o.material.color && o.material.color.getHex() === 0xb4c4d6 && o.material.opacity < 0.5 && o.material.side === 2) pushObj(o);
    }
  }
  function scan(now) {
    lastScan = now;
    try { pushObj(skyDome); } catch (_) {}
    try { pushObj(stars); } catch (_) {}
    try { pushObj(sunDisc); } catch (_) {}
    try { pushObj(moonDisc); } catch (_) {}
    try { pushObj(moonHalo); } catch (_) {}
    try { pushObj(sunHalo); } catch (_) {}
    try { pushObj(rainLines); } catch (_) {}
    try { pushObj(scenery); } catch (_) {}
    try { if (clouds && clouds.length) for (var c = 0; c < clouds.length; c++) pushObj(clouds[c]); } catch (_) {}
    try { scanList(scene.children); } catch (_) {}
    try { var r0 = WIN.__rain1500; if (r0 && r0.ovScene) scanList(r0.ovScene.children); } catch (_) {}
    /* flatten materials once */
    mats.length = 0; matObj.length = 0; zeroList.length = 0;
    for (var k = 0; k < objs.length; k++) collect(objs[k]);
    for (var z = 0; z < objs.length; z++) {
      var q = objs[z];
      var sd = null, md = null; try { sd = sunDisc; } catch (_) {} try { md = moonDisc; } catch (_) {}
      if (q.isPoints || q.isSprite || q === sd || q === md) zeroList.push(q);
    }
    U.cached = objs.length;
  }
  function collect(o) {
    var m = o.material;
    if (m) {
      if (Array.isArray(m)) { for (var i = 0; i < m.length; i++) if (m[i] && mats.indexOf(m[i]) < 0) { mats.push(m[i]); matObj.push(o); } }
      else if (mats.indexOf(m) < 0) { mats.push(m); matObj.push(o); }
    }
    var ch = o.children;
    for (var j = 0; j < ch.length; j++) collect(ch[j]);
  }

  /* saved state (preallocated) */
  var savedMat = [], savedZero = [], zeroObjs = [];
  var under = false;
  var CAVE_BG = 0x181714;

  function wantUnder() {
    try { if (typeof P === 'undefined' || !P) return false; } catch (_) { return false; }
    try { if (typeof started === 'undefined' || !started) return false; } catch (_) { return false; }
    try { if (typeof DIM !== 'undefined' && DIM.cur) return false; } catch (_) {}
    var tb = WIN.__tbox; if (tb && tb.inside) return false;
    if (under) return P.y < -12.5;
    return P.y < -14;
  }

  function bright(col) { return col && col.isColor && (col.r * 0.3 + col.g * 0.5 + col.b * 0.2) > 0.12; }

  function enterCull(rd) {
    var now = performance.now();
    if (now - lastScan > 2000) scan(now);
    var n = 0;
    for (var i = 0; i < mats.length; i++) { var m = mats[i]; savedMat[i] = m.visible; if (m.visible) { m.visible = false; n++; } }
    U.culled = n;
    /* shadow-map pass skip */
    var sm = rd.shadowMap, sl = null; try { sl = sunL; } catch (_) {}
    SH.auto = sm.autoUpdate; SH.need = sm.needsUpdate; SH.cast = sl ? sl.castShadow : null;
    SH.done = 1;
    if (sm.enabled) { sm.autoUpdate = false; sm.needsUpdate = false; if (sl) sl.castShadow = false; U.shadowSkips++; }
    /* background / fog safety: never a bright sky colour behind hidden sky */
    var sc = null; try { sc = scene; } catch (_) {}
    BG.bg = 0; BG.fog = 0;
    if (sc) {
      if (bright(sc.background)) { BG.br = sc.background.r; BG.bgG = sc.background.g; BG.bb = sc.background.b; sc.background.setHex(CAVE_BG); BG.bg = 1; U.bgHeld++; }
      if (sc.fog && bright(sc.fog.color)) { BG.fr = sc.fog.color.r; BG.fg = sc.fog.color.g; BG.fb = sc.fog.color.b; sc.fog.color.setHex(CAVE_BG); BG.fog = 1; }
    }
  }
  var SH = { auto: false, need: false, cast: null, done: 0 };
  var BG = { bg: 0, fog: 0, br: 0, bgG: 0, bb: 0, fr: 0, fg: 0, fb: 0 };

  function leaveCull(rd) {
    for (var i = 0; i < mats.length; i++) mats[i].visible = savedMat[i];
    if (SH.done) {
      var sm = rd.shadowMap, sl = null; try { sl = sunL; } catch (_) {}
      sm.autoUpdate = SH.auto; sm.needsUpdate = SH.need; if (sl && SH.cast !== null) sl.castShadow = SH.cast;
      SH.done = 0;
    }
    var sc = null; try { sc = scene; } catch (_) {}
    if (sc) {
      if (BG.bg && sc.background && sc.background.isColor) sc.background.setRGB(BG.br, BG.bgG, BG.bb);
      if (BG.fog && sc.fog) sc.fog.color.setRGB(BG.fr, BG.fg, BG.fb);
    }
    BG.bg = 0; BG.fog = 0;
  }

  function surfaceZero() {
    var now = performance.now();
    if (now - lastScan > 2000) scan(now);
    zeroObjs.length = 0;
    for (var i = 0; i < zeroList.length; i++) {
      var o = zeroList[i], m = o.material;
      if (o.visible && m && !Array.isArray(m) && m.visible && m.transparent && m.opacity <= 0.003) { m.visible = false; zeroObjs.push(m); }
    }
    if (zeroObjs.length) U.zeroSkip++;
  }
  function surfaceRestore() { for (var i = 0; i < zeroObjs.length; i++) zeroObjs[i].visible = true; zeroObjs.length = 0; }

  var touch = false, busy = 0;
  try { touch = !!touchMode; } catch (_) {}

  function hook() {
    var rd = null; try { rd = renderer; } catch (_) {} if (!rd || typeof rd.render !== 'function') return false;
    if (U.hooked || rd.render.__visZeroLag339) { U.hooked = 1; return true; }
    var prev = rd.render;
    var wrapped = function (sc, cam) {
      var main = false;
      try { main = !!sc && sc === scene; } catch (_) {}
      if (main && busy) main = false;
      if (!main) return prev.apply(this, arguments);
      busy = 1;
      var applied = 0, zeroed = 0;
      try {
        if (isOff()) { if (under) { under = false; U.under = 0; U.leaves++; try { rd.shadowMap.needsUpdate = true; } catch (_) {} } U.on = 0; }
        else {
          U.on = 1;
          var w = wantUnder();
          if (w && !under) { under = true; U.under = 1; U.enters++; }
          else if (!w && under) { under = false; U.under = 0; U.leaves++; rd.shadowMap.needsUpdate = true; }
          if (under) { applied = 1; enterCull(rd); }
          else if (touch) { zeroed = 1; surfaceZero(); }
          U.renders++;
        }
      } catch (e) { ERR('pre', e); }
      try { return prev.apply(this, arguments); }
      finally {
        busy = 0;
        try { if (applied) leaveCull(rd); if (zeroed) surfaceRestore(); } catch (e) { ERR('post', e); }
      }
    };
    wrapped.__visZeroLag339 = 1;
    rd.render = wrapped;
    U.hooked = 1;
    return true;
  }
  if (!hook()) {
    var tries = 0, iv = setInterval(function () { if (hook() || ++tries > 60) clearInterval(iv); }, 500);
  }
})(typeof window !== 'undefined' ? window : this);
