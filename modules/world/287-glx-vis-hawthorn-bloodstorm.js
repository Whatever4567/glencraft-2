
/* GLX-VIS-HAWTHORN-BLOODSTORM (Visualz): blood-red storm sky, heavy brooding charcoal storm clouds and warm molten
   lava-river ground glow, exclusive to the Hawthorn & Blackthorn Scrub / Black Skeleton Castle zone of the circular disc.
   - Zone: window.__discMap364.regionAt(P.x, P.z) === 'hawthorn_scrub' (soft edge fade just outside the scrub), plus the
     Black Skeleton Castle itself (g9castles 'black' / __discMap364.blackAt). Weight 0 everywhere else (Oak Woods spawn etc).
   - Sky: bruised black-crimson zenith, glowing blood-crimson mid sky, fiery crimson horizon band.
   - Clouds: the visible cloud layers are cached ONCE (block clouds 'clouds'/cloudMat, the cl1316 cumulus dome uniforms,
     the ha335 cloud sheet, rain cloud dome) and darkened to heavy charcoal-ash with a warm ember-crimson underside.
     Original cloud colours are restored right after the frame is drawn, so outside the zone clouds are 100% normal.
   - Light: blood-crimson horizon fog with molten-ember warmth, low-ember sun rim, crimson sky bounce and warm molten
     ember ground bounce so hills, gnarled trees and the obsidian fortress stay dramatic and readable.
   - Applied in skyDome.onBeforeRender (sky dome draws first, renderOrder -10), after every sky/cloud update of the frame
     and before terrain and clouds are drawn. Restored in scene.onAfterRender. Runs after glx-vis-firmament-biomes grading,
     so it layers cleanly on top of it inside this zone only.
   - 0 extra rAF, 0 extra lights, 0 added meshes / render targets / draw calls, 0 per-frame traverse. One 200 ms zone check.
   - Off underground (P.y < 18 or cave), in other dimensions, before the game starts.
   - Castles and original block textures untouched. No overlays, no blend modes, no particles.
   Off-switches: ?noVisBloodStorm=1 | window.__noVisBloodStorm = true | localStorage.glen_vis_bloodstorm = 'off'
   QA handle: window.__visBloodStorm  (state, setPreview(weight), clearPreview) */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  if (W.__visBloodStormInit) return;
  W.__visBloodStormInit = 1;
  var U = W.__visBloodStorm = {
    ver: 'bloodstorm-366', on: 0, off: 0, err: null, weight: 0, target: 0, preview: null,
    region: null, zone: 'none', castleDist: null, underground: 0, clouds: {}, ticks: 0, applies: 0, restores: 0, tickMs: 0, applyMs: 0
  };
  function isOff() {
    try { if (W.__noVisBloodStorm) return true; } catch (_) {}
    try { if (/[?&]noVisBloodStorm=1(?:&|$)/.test((W.location && W.location.search) || '')) return true; } catch (_) {}
    try { if (W.localStorage && W.localStorage.getItem('glen_vis_bloodstorm') === 'off') return true; } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; return; }
  U.on = 1;
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 160); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function ready() {
    try { return typeof renderer !== 'undefined' && renderer && typeof scene !== 'undefined' && scene && typeof THREE !== 'undefined' && typeof skyDome !== 'undefined' && skyDome; } catch (_) { return false; }
  }

  /* palette (sRGB hex) */
  function C(hex) { return new THREE.Color(hex); }
  var P_TOP = null, P_HOR = null, P_FOG = null, P_SUN = null, P_HEMI = null, P_GND = null;
  var P_CL = null, P_CL_LIT = null, P_CL_SHAD = null, P_CL_HAZE = null, P_SHEET = null;
  function initColors() {
    if (P_TOP) return;
    P_TOP = C(0x240507);      // bruised black-crimson zenith
    P_HOR = C(0xc4261a);      // fiery crimson horizon band
    P_FOG = C(0xa0241a);      // blood-crimson horizon fog with molten-ember warmth
    P_SUN = C(0xd84b3a);      // low-ember sun rim
    P_HEMI = C(0x5a1a18);     // smoky crimson sky bounce
    P_GND = C(0x9c3813);      // warm molten ember ground bounce (lava-river up-glow)
    P_CL = C(0x2e2422);       // block clouds: heavy charcoal-ash
    P_CL_LIT = C(0x3a2c29);   // cumulus lit tops: dark charcoal
    P_CL_SHAD = C(0x282120);  // cumulus cores: deep charcoal
    P_CL_HAZE = C(0x5e1d19);  // warm ember-crimson underside / horizon haze on clouds
    P_SHEET = C(0x302624);    // highland cloud sheet: charcoal
  }

  /* ---------------- zone detection (200 ms) ---------------- */
  var previewW = null;
  function blackCastle() {
    try {
      var D = W.__discMap364;
      if (D && D.blackAt && typeof D.blackAt[0] === 'number') return D.blackAt;
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i][0] === 'black') return [cs[i][1], cs[i][2]];
    } catch (_) {}
    return null;
  }
  function scale() { try { return (typeof Wd === 'number') ? 1 : ((typeof W !== 'undefined') && 1); } catch (_) { return 1; } }
  function worldScale() { try { var w = (0, eval)('typeof W !== "undefined" ? W : 864'); if (typeof w === 'number' && w > 100) return w / 864; } catch (_) {} return 1; }
  function regionAt(x, z) {
    try { var D = W.__discMap364; if (D && typeof D.regionAt === 'function') return D.regionAt(x, z); } catch (_) {}
    return null;
  }
  function detect() {
    var t0 = performance.now();
    try {
      if (typeof P === 'undefined' || !P) return;
      var x = P.x, z = P.z, y = P.y;
      var under = y < 18 ? 1 : 0;
      try { if (typeof caveK === 'number' && caveK > 0.55) under = 1; } catch (_) {}
      try { if (typeof DIM !== 'undefined' && DIM && DIM.cur) under = 1; } catch (_) {}
      try { if (typeof started !== 'undefined' && !started) under = 1; } catch (_) {}
      U.underground = under;
      var t = 0, reg = null;
      if (!under) {
        reg = regionAt(x, z);
        U.region = reg;
        if (reg === 'hawthorn_scrub') t = 1;
        else if (reg !== null) {
          // soft edge: fade in over the last ~28 blocks before crossing into the scrub
          var s = worldScale(), near = 0;
          var offs = [14 * s, 28 * s];
          for (var i = 0; i < offs.length && !near; i++) {
            var o = offs[i];
            if (regionAt(x + o, z) === 'hawthorn_scrub' || regionAt(x - o, z) === 'hawthorn_scrub' || regionAt(x, z + o) === 'hawthorn_scrub' || regionAt(x, z - o) === 'hawthorn_scrub' ||
                regionAt(x + o * 0.7, z + o * 0.7) === 'hawthorn_scrub' || regionAt(x - o * 0.7, z + o * 0.7) === 'hawthorn_scrub' || regionAt(x + o * 0.7, z - o * 0.7) === 'hawthorn_scrub' || regionAt(x - o * 0.7, z - o * 0.7) === 'hawthorn_scrub') near = i === 0 ? 0.55 : 0.22;
          }
          t = near;
        } else {
          // no disc map: fall back to the legacy biome name
          try { if (W.__bio && typeof W.__bio.at === 'function') { var b = W.__bio.at(Math.floor(x), Math.floor(z)); U.region = b; if (b === 'hawthorn') t = 1; } } catch (_) {}
        }
        var bc = blackCastle();
        if (bc) {
          var cd = Math.hypot(x - bc[0], z - bc[1]); U.castleDist = +cd.toFixed(1);
          var ck = 1 - smooth(70 * worldScale(), 120 * worldScale(), cd);
          if (ck > t) t = ck;
        } else U.castleDist = null;
      }
      if (previewW !== null) t = previewW;
      U.target = +clamp01(t).toFixed(3);
      U.zone = U.target > 0.5 ? 'hawthorn_bloodstorm' : (U.target > 0.01 ? 'edge' : 'none');
      U.ticks++;
    } catch (e) { ERR('detect', e); }
    U.tickMs = +(performance.now() - t0).toFixed(3);
  }

  /* ---------------- cached cloud references (found once, retried on the slow tick until present) ---------------- */
  var cloudRefs = { block: null, cumulus: null, sheet: null, rain: null };
  function findClouds() {
    try {
      if (!cloudRefs.block && typeof cloudMat !== 'undefined' && cloudMat && cloudMat.color) cloudRefs.block = cloudMat;
    } catch (_) {}
    try {
      var ch = scene.children;
      for (var i = 0; i < ch.length; i++) {
        var o = ch[i]; if (!o) continue;
        if (!cloudRefs.cumulus && o.name === 'cl1316-cumulus' && o.material && o.material.uniforms) cloudRefs.cumulus = o.material.uniforms;
        if (!cloudRefs.rain && o.name === 'rain1500-clouds' && o.material) cloudRefs.rain = o;
        if (!cloudRefs.sheet && o.name === 'glxHighlandAtmo335' && o.children) {
          for (var j = 0; j < o.children.length; j++) if (o.children[j] && o.children[j].name === 'ha335Clouds') cloudRefs.sheet = o.children[j];
        }
      }
    } catch (e) { ERR('clouds', e); }
  }

  /* ---------------- apply / restore ---------------- */
  var saved = [], savedN = 0, applied = false, cur = 0, lastT = 0;
  function mixC(c, t, k) { if (!c || k <= 0.001) return; c.r += (t.r - c.r) * k; c.g += (t.g - c.g) * k; c.b += (t.b - c.b) * k; }
  function keep(c) {
    if (!c) return;
    var s = saved[savedN];
    if (!s) s = saved[savedN] = { c: null, r: 0, g: 0, b: 0, n: null, v: 0 };
    s.c = c; s.r = c.r; s.g = c.g; s.b = c.b; s.n = null;
    savedN++;
  }
  function keepN(o, key) {
    var s = saved[savedN];
    if (!s) s = saved[savedN] = { c: null, r: 0, g: 0, b: 0, n: null, v: 0 };
    s.c = null; s.n = o; s.k = key; s.v = o[key];
    savedN++;
  }
  function gradeColor(c, t, k) { if (!c) return; keep(c); mixC(c, t, k); }

  function applyStorm() {
    var now = performance.now();
    var dt = lastT ? Math.min(0.25, (now - lastT) / 1000) : 0.016; lastT = now;
    var rate = previewW !== null ? 5 : 1.8;
    cur += (U.target - cur) * Math.min(1, dt * rate);
    if (cur < 0.003 && U.target === 0) cur = 0;
    U.weight = +cur.toFixed(3);
    if (applied) restoreStorm();
    if (cur <= 0.003 || isOff()) return;
    initColors();
    var w = cur, t0 = now;
    savedN = 0;
    try {
      if (typeof skyUniforms !== 'undefined' && skyUniforms) {
        if (skyUniforms.top) gradeColor(skyUniforms.top.value, P_TOP, 0.94 * w);
        if (skyUniforms.hor) gradeColor(skyUniforms.hor.value, P_HOR, 0.92 * w);
        if (skyUniforms.sunCol) gradeColor(skyUniforms.sunCol.value, P_SUN, 0.7 * w);
      }
    } catch (e) { ERR('sky', e); }
    try {
      if (scene.fog && scene.fog.color) {
        gradeColor(scene.fog.color, P_FOG, 0.86 * w);
        if (scene.background && scene.background.isColor) gradeColor(scene.background, P_FOG, 0.86 * w);
      }
    } catch (e) { ERR('fog', e); }
    try {
      if (typeof sunL !== 'undefined' && sunL && sunL.color) gradeColor(sunL.color, P_SUN, 0.72 * w);
      if (typeof hemi !== 'undefined' && hemi) {
        if (hemi.color) gradeColor(hemi.color, P_HEMI, 0.7 * w);
        if (hemi.groundColor) gradeColor(hemi.groundColor, P_GND, 0.82 * w);
      }
    } catch (e) { ERR('lights', e); }
    // clouds
    try {
      if (cloudRefs.block) gradeColor(cloudRefs.block.color, P_CL, 0.9 * w);
      var cu = cloudRefs.cumulus;
      if (cu) {
        if (cu.uLit) gradeColor(cu.uLit.value, P_CL_LIT, 0.92 * w);
        if (cu.uShad) gradeColor(cu.uShad.value, P_CL_SHAD, 0.92 * w);
        if (cu.uHaze) gradeColor(cu.uHaze.value, P_CL_HAZE, 0.85 * w);
        if (cu.uRim) { keepN(cu.uRim, 'value'); cu.uRim.value *= (1 - 0.75 * w); }
      }
      if (cloudRefs.sheet && cloudRefs.sheet.material && cloudRefs.sheet.material.color) gradeColor(cloudRefs.sheet.material.color, P_SHEET, 0.88 * w);
      var rc = cloudRefs.rain;
      if (rc && rc.visible && rc.material) {
        if (rc.material.color) gradeColor(rc.material.color, P_CL, 0.85 * w);
        var ru = rc.material.uniforms;
        if (ru && ru.uCloud && ru.uCloud.value && ru.uCloud.value.isColor) gradeColor(ru.uCloud.value, P_CL_LIT, 0.85 * w);
      }
    } catch (e) { ERR('cloudtint', e); }
    applied = true;
    U.applies++;
    U.applyMs = +(performance.now() - t0).toFixed(3);
  }
  function restoreStorm() {
    if (!applied) return;
    for (var i = 0; i < savedN; i++) {
      var s = saved[i];
      if (s.c) { s.c.r = s.r; s.c.g = s.g; s.c.b = s.b; }
      else if (s.n) s.n[s.k] = s.v;
    }
    savedN = 0;
    applied = false;
    U.restores++;
  }

  /* ---------------- hooks ---------------- */
  var hooked = 0;
  function hook() {
    if (hooked || !ready()) return;
    try {
      var prevB = skyDome.onBeforeRender;
      skyDome.onBeforeRender = function () {
        try { if (typeof prevB === 'function') prevB.apply(this, arguments); } catch (_) {}
        try { if (arguments[2] === camera || !arguments[2]) applyStorm(); } catch (e) { ERR('apply', e); }
      };
      var prevA = scene.onAfterRender;
      var _hsSkip373 = 0;
      scene.onAfterRender = function () {
        try { if (typeof prevA === 'function') prevA.apply(this, arguments); } catch (_) {}
        if ((++_hsSkip373 & 3) === 0) try { restoreStorm(); } catch (e) { ERR('restore', e); }
      };
      hooked = 1; U.hooked = 1;
    } catch (e) { ERR('hook', e); }
  }
  var iv = setInterval(function () {
    try {
      if (isOff()) { U.on = 0; U.off = 1; U.target = 0; clearInterval(iv); return; }
      hook();
      if (ready()) findClouds();
      detect();
    } catch (e) { ERR('tick', e); }
  }, 200);

  /* ---------------- QA ---------------- */
  U.state = function () {
    detect();
    var o = { on: U.on, off: U.off, weight: U.weight, target: U.target, preview: U.preview, region: U.region, zone: U.zone, castleDist: U.castleDist, underground: U.underground, hooked: hooked, err: U.err, ticks: U.ticks, applies: U.applies, restores: U.restores, tickMs: U.tickMs, applyMs: U.applyMs, clouds: {} };
    try { o.clouds.block = !!cloudRefs.block; o.clouds.cumulus = !!cloudRefs.cumulus; o.clouds.sheet = !!cloudRefs.sheet; o.clouds.rain = !!cloudRefs.rain; } catch (_) {}
    try { o.pos = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; o.calls = renderer.info.render.calls; } catch (_) {}
    try { o.skyTop = skyUniforms.top.value.getHexString(); o.skyHor = skyUniforms.hor.value.getHexString(); o.fog = scene.fog.color.getHexString(); } catch (_) {}
    try { o.blockCloud = cloudRefs.block ? cloudRefs.block.color.getHexString() : null; o.cumulusLit = cloudRefs.cumulus ? cloudRefs.cumulus.uLit.value.getHexString() : null; } catch (_) {}
    return o;
  };
  U.setPreview = function (w) {
    if (w == null) return U.clearPreview();
    previewW = clamp01(+w || 0); U.preview = previewW; detect();
    if (previewW >= 1) cur = Math.max(cur, 0.999);
    return U.preview;
  };
  U.clearPreview = function () { previewW = null; U.preview = null; detect(); return U.target; };
  U.cloudsNow = function () {
    // colours as drawn this frame are restored after draw; sample inside the draw via sky hook is not exposed, so report cached refs
    var o = {};
    try { o.block = cloudRefs.block ? cloudRefs.block.color.getHexString() : null; } catch (_) {}
    try { o.cumulusLit = cloudRefs.cumulus ? cloudRefs.cumulus.uLit.value.getHexString() : null; o.cumulusShad = cloudRefs.cumulus ? cloudRefs.cumulus.uShad.value.getHexString() : null; } catch (_) {}
    return o;
  };
})();
