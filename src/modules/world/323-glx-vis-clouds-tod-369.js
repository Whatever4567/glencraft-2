
/* GLX-VIS-CLOUDS-TOD-369 (Visualz): volumetric-feel blocky and cumulus clouds plus dynamic time-of-day colour grading.
   - Caches the live cloud references once (blocky cloudMat groups, cl1316-cumulus dome, ha335Clouds sheet, rain1500-clouds deck).
     No per-frame traverse. Cloud look is changed only through existing material colours and shader uniforms.
   - Clouds: lit top vs cool shaded underside contrast, warm golden-amber rim at dawn and sunset, slate-indigo storm belly in rain,
     silver-blue moonlit edges at night. Oak Woods bright midday clouds stay as they are.
   - Time of day: dawn rose-gold horizon with cool slate shadows, midday untouched, sunset molten amber sun (#ffaa5c) with
     copper-rose horizon and violet-blue shadow bounce, night readable silver-blue moonlight (#7ea8d8) over deep-navy bounce.
   - Yields fully to the Hawthorn Scrub blood storm (region hawthorn_scrub or window.__visBloodStorm active).
   - Applied in skyDome.onBeforeRender, every changed value restored in scene.onAfterRender (no leak across frames or zones).
   - Off underground (P.y < 18 or cave), in other dimensions, before the game starts.
   - 0 extra rAF, 0 extra lights, 0 added meshes / render targets / draw calls.
   - Castles and original block textures untouched. No overlays, no blend modes, no particles.
   Off-switches: ?noVisCloudsTod369=1 | window.__noVisCloudsTod369 = true | localStorage.glen_vis_clouds_tod_369 = 'off'
   QA handle: window.__visCloudsTod369  (state, setPreviewPhase('dawn'|'midday'|'sunset'|'night'|'storm'), clearPreview) */
(function () {
  'use strict';
  var WIN = typeof window !== 'undefined' ? window : globalThis;
  if (WIN.__visCloudsTod369Init) return;
  WIN.__visCloudsTod369Init = 1;
  var U = WIN.__visCloudsTod369 = {
    ver: 'clouds-tod-369', on: 0, off: 0, err: null, phase: 'midday', preview: null, region: null, blocked: null, underground: 0,
    w: { dawn: 0, midday: 0, sunset: 0, night: 0, storm: 0 }, strength: 0, clouds: { blocky: 0, cumulus: 0, ha: 0, rain: 0 },
    ticks: 0, applies: 0, restores: 0, tickMs: 0, applyMs: 0, hooked: 0, p: 0, sy: 0
  };
  function isOff() {
    try { if (WIN.__noVisCloudsTod369) return true; } catch (_) {}
    try { if (/[?&]noVisCloudsTod369=1(?:&|$)/.test((WIN.location && WIN.location.search) || '')) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_vis_clouds_tod_369') === 'off') return true; } catch (_) {}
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

  var PAL = null;
  function initColors() {
    if (PAL) return;
    function C(h) { return new THREE.Color(h); }
    PAL = {
      dawnRose: C(0xf2a98e), dawnGold: C(0xffc79a), slate: C(0x4c5c80), dawnSun: C(0xffc49a),
      amber: C(0xffaa5c), copper: C(0xe08a6e), violet: C(0x3b3a6e), sunsetTop: C(0x4a4a8c),
      moon: C(0x7ea8d8), navy: C(0x1c2a4a), nightTop: C(0x0e1a36), silver: C(0xbcd2ee),
      stormLit: C(0x5a6278), stormBelly: C(0x232842), stormSky: C(0x3a4058),
      cloudSlate: C(0x6d7c9c), cloudGold: C(0xffc27a), cloudAmber: C(0xffb066), cloudCopper: C(0xd98a62), cloudSilver: C(0xa9c4e6), plateAmber: C(0xff9a4a), plateCopper: C(0xff8a5a), plateNight: C(0x6f9ad0), plateStorm: C(0x4a4468)
    };
  }

  /* ---------------- cloud reference cache (once) ---------------- */
  var REF = { blocky: null, cumulus: null, ha: null, rain: null, plate: null, nsky: null };
  var cacheTries = 0;
  function cacheClouds() {
    cacheTries++;
    try { if (!REF.blocky && typeof cloudMat !== 'undefined' && cloudMat) REF.blocky = cloudMat; } catch (_) {}
    try { if (!REF.cumulus) REF.cumulus = scene.getObjectByName('cl1316-cumulus') || null; } catch (_) {}
    try { if (!REF.ha) REF.ha = scene.getObjectByName('ha335Clouds') || null; } catch (_) {}
    try { if (!REF.rain) REF.rain = scene.getObjectByName('rain1500-clouds') || null; } catch (_) {}
    try { if (!REF.plate) REF.plate = scene.getObjectByName('sky1312-sunset-plate') || null; } catch (_) {}
    try { if (!REF.nsky) REF.nsky = (WIN.__nsky && WIN.__nsky.dome) || scene.getObjectByName('nsky') || null; } catch (_) {}
    U.clouds.plate = REF.plate ? 1 : 0; U.clouds.nsky = REF.nsky ? 1 : 0;
    U.clouds.blocky = REF.blocky ? 1 : 0;
    U.clouds.cumulus = REF.cumulus ? 1 : 0;
    U.clouds.ha = REF.ha ? 1 : 0;
    U.clouds.rain = REF.rain ? 1 : 0;
  }
  function cloudsCached() { return !!(REF.cumulus && REF.blocky); }

  /* ---------------- zone / phase detection (250 ms) ---------------- */
  function regionAt(x, z) {
    try { var D = WIN.__discMap364; if (D && typeof D.regionAt === 'function') { var r = D.regionAt(x, z); if (r) return String(r); } } catch (_) {}
    return null;
  }
  function bloodStormActive() {
    try { var B = WIN.__visBloodStorm; if (B && B.on && ((B.weight || 0) > 0.01 || (B.target || 0) > 0.01)) return true; } catch (_) {}
    return false;
  }
  var previewKey = null;
  var TW = { dawn: 0, midday: 0, sunset: 0, night: 0, storm: 0 };
  var CW = { dawn: 0, midday: 0, sunset: 0, night: 0, storm: 0 };
  var KEYS = ['dawn', 'midday', 'sunset', 'night', 'storm'];
  function detect() {
    var t0 = performance.now();
    try {
      if (typeof P === 'undefined' || !P) return;
      var under = P.y < 18 ? 1 : 0;
      try { if (typeof caveK === 'number' && caveK > 0.55) under = 1; } catch (_) {}
      try { if (typeof DIM !== 'undefined' && DIM && DIM.cur) under = 1; } catch (_) {}
      try { if (typeof started !== 'undefined' && !started) under = 1; } catch (_) {}
      try { if (WIN.__c295 && WIN.__c295.inside) under = 1; } catch (_) {}
      U.underground = under;
      var reg = regionAt(P.x, P.z);
      U.region = reg;
      var blocked = null;
      if (under) blocked = 'underground';
      else if (reg === 'hawthorn_scrub') blocked = 'hawthorn_scrub';
      else if (bloodStormActive()) blocked = 'bloodstorm';
      U.blocked = blocked;

      var cyc = (typeof CYCLE === 'number' && CYCLE) ? CYCLE : 360;
      var p = (typeof dayClock === 'number') ? ((dayClock / cyc) % 1 + 1) % 1 : 0.25;
      var ang = p * Math.PI * 2;
      var sy = Math.sin(ang) + 0.2;
      var morning = Math.cos(ang) >= 0;
      U.p = +p.toFixed(3); U.sy = +sy.toFixed(3);
      var low = smooth(-0.12, 0.08, sy) * (1 - smooth(0.30, 0.62, sy));
      var night = 1 - smooth(-0.22, 0.06, sy);
      var midday = smooth(0.62, 0.95, sy);
      var dawn = morning ? low * (1 - night) : 0;
      var sunset = morning ? 0 : low * (1 - night);
      var wd = 0; try { wd = weather && weather.dark ? weather.dark : 0; } catch (_) {}
      var storm = smooth(0.25, 0.7, wd);
      if (previewKey) {
        dawn = sunset = night = midday = storm = 0;
        if (previewKey === 'storm') { storm = 1; midday = 0.4; }
        else if (previewKey === 'dawn') dawn = 1;
        else if (previewKey === 'sunset') sunset = 1;
        else if (previewKey === 'night') night = 1;
        else midday = 1;
      }
      TW.dawn = dawn; TW.sunset = sunset; TW.night = night; TW.midday = midday; TW.storm = storm;
      var best = 'midday', bv = -1;
      for (var i = 0; i < KEYS.length; i++) { var v = KEYS[i] === 'storm' ? storm * 1.2 : TW[KEYS[i]]; if (v > bv) { bv = v; best = KEYS[i]; } }
      U.phase = best;
      if (!cloudsCached() && cacheTries < 400) cacheClouds();
      U.ticks++;
    } catch (e) { ERR('detect', e); }
    U.tickMs = +(performance.now() - t0).toFixed(3);
  }

  /* ---------------- apply / restore ---------------- */
  var saved = [], savedN = 0, applied = false, lastT = 0;
  function keep(c) {
    if (!c) return;
    var s = saved[savedN];
    if (!s) s = saved[savedN] = { c: null, r: 0, g: 0, b: 0, n: null, k: null, v: 0 };
    s.c = c; s.r = c.r; s.g = c.g; s.b = c.b; s.n = null;
    savedN++;
  }
  function keepN(o, key) {
    if (!o) return;
    var s = saved[savedN];
    if (!s) s = saved[savedN] = { c: null, r: 0, g: 0, b: 0, n: null, k: null, v: 0 };
    s.c = null; s.n = o; s.k = key; s.v = o[key];
    savedN++;
  }
  function mixC(c, t, k) { if (!c || !t || k <= 0.001) return; c.r += (t.r - c.r) * k; c.g += (t.g - c.g) * k; c.b += (t.b - c.b) * k; }
  function grade(c, t, k) { if (!c || k <= 0.001) return; keep(c); mixC(c, t, k); }
  function scale(c, f) { if (!c) return; keep(c); c.r *= f; c.g *= f; c.b *= f; }
  function uni(mesh, name) {
    try { var m = mesh && mesh.material; if (m && m.uniforms && m.uniforms[name]) return m.uniforms[name]; } catch (_) {}
    return null;
  }

  function strengthNow() {
    /* Oak Woods bright midday: zero change. Storm still allowed to darken cloud bellies outside the midday lock? Keep midday lock strict. */
    var oak = U.region === 'oak_woods';
    var midLock = CW.midday * (1 - CW.storm);
    var s = 1;
    if (oak && !previewKey) s = 1 - midLock;
    if (previewKey === 'midday') s = 0;
    if (U.blocked) s = 0;
    /* pure midday anywhere: nothing to grade */
    var tod = CW.dawn + CW.sunset + CW.night;
    if (tod < 0.01 && CW.storm < 0.01) s = 0;
    return clamp01(s);
  }

  function applyGrade() {
    var now = performance.now();
    var dt = lastT ? Math.min(0.25, (now - lastT) / 1000) : 0.016; lastT = now;
    if (applied) restoreGrade();
    var rate = previewKey ? 6 : 2.2;
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      CW[k] += (TW[k] - CW[k]) * Math.min(1, dt * rate);
      if (CW[k] < 0.003 && TW[k] === 0) CW[k] = 0;
      U.w[k] = +CW[k].toFixed(3);
    }
    if (isOff()) { U.strength = 0; return; }
    var S = strengthNow();
    U.strength = +S.toFixed(3);
    if (S <= 0.003) return;
    initColors();
    var t0 = now;
    savedN = 0;
    var dw = CW.dawn * S, sw = CW.sunset * S, nw = CW.night * S, st = CW.storm * S;
    var shimmer = 0.5 + 0.5 * Math.sin(now * 0.0011);
    try {
      if (typeof skyUniforms !== 'undefined' && skyUniforms) {
        if (skyUniforms.hor) {
          grade(skyUniforms.hor.value, PAL.dawnRose, 0.42 * dw);
          grade(skyUniforms.hor.value, PAL.copper, 0.70 * sw);
          grade(skyUniforms.hor.value, PAL.moon, 0.55 * nw);
          grade(skyUniforms.hor.value, PAL.stormSky, 0.35 * st);
        }
        if (skyUniforms.top) {
          grade(skyUniforms.top.value, PAL.slate, 0.22 * dw);
          grade(skyUniforms.top.value, PAL.sunsetTop, 0.30 * sw);
          grade(skyUniforms.top.value, PAL.nightTop, 0.30 * nw);
          grade(skyUniforms.top.value, PAL.stormBelly, 0.30 * st);
        }
        if (skyUniforms.sunCol) {
          grade(skyUniforms.sunCol.value, PAL.dawnSun, 0.45 * dw);
          grade(skyUniforms.sunCol.value, PAL.amber, 0.60 * sw);
          grade(skyUniforms.sunCol.value, PAL.silver, 0.35 * nw);
        }
      }
    } catch (e) { ERR('sky', e); }
    try {
      if (scene.fog && scene.fog.color) {
        grade(scene.fog.color, PAL.dawnRose, 0.26 * dw);
        grade(scene.fog.color, PAL.copper, 0.32 * sw);
        grade(scene.fog.color, PAL.navy, 0.18 * nw);
        grade(scene.fog.color, PAL.stormSky, 0.22 * st);
        if (scene.background && scene.background.isColor) { keep(scene.background); scene.background.copy(scene.fog.color); }
      }
    } catch (e) { ERR('fog', e); }
    try {
      if (typeof sunL !== 'undefined' && sunL) {
        if (sunL.color) {
          grade(sunL.color, PAL.dawnSun, 0.50 * dw);
          grade(sunL.color, PAL.amber, 0.70 * sw);
          grade(sunL.color, PAL.moon, 0.55 * nw);
        }
        if (nw > 0.01 && typeof sunL.intensity === 'number' && sunL.intensity < 0.62) {
          keepN(sunL, 'intensity');
          sunL.intensity = sunL.intensity + (0.62 - sunL.intensity) * 0.75 * nw;
        }
      }
      if (typeof hemi !== 'undefined' && hemi) {
        if (hemi.color) {
          grade(hemi.color, PAL.dawnGold, 0.22 * dw);
          grade(hemi.color, PAL.amber, 0.20 * sw);
          grade(hemi.color, PAL.moon, 0.65 * nw);
          grade(hemi.color, PAL.stormSky, 0.25 * st);
        }
        if (hemi.groundColor) {
          grade(hemi.groundColor, PAL.slate, 0.45 * dw);
          grade(hemi.groundColor, PAL.violet, 0.50 * sw);
          grade(hemi.groundColor, PAL.navy, 0.40 * nw);
          grade(hemi.groundColor, PAL.stormBelly, 0.35 * st);
        }
        if (nw > 0.01 && typeof hemi.intensity === 'number' && hemi.intensity < 0.78) {
          keepN(hemi, 'intensity');
          hemi.intensity = hemi.intensity + (0.78 - hemi.intensity) * 0.7 * nw;
        }
      }
    } catch (e) { ERR('lights', e); }
    try {
      if (typeof waterMat !== 'undefined' && waterMat) {
        if (waterMat.color) {
          grade(waterMat.color, PAL.dawnRose, 0.18 * dw);
          grade(waterMat.color, PAL.copper, 0.26 * sw);
          grade(waterMat.color, PAL.moon, 0.22 * nw);
          grade(waterMat.color, PAL.stormSky, 0.25 * st);
        }
        if (waterMat.specular && (dw + sw + nw) > 0.01) {
          grade(waterMat.specular, sw > dw ? PAL.amber : PAL.silver, (0.25 + 0.15 * shimmer) * Math.max(dw, sw, nw));
        }
      }
    } catch (e) { ERR('water', e); }
    applyClouds(dw, sw, nw, st);
    try {
      var pm = REF.plate;
      if (pm && pm.visible !== false) {
        var pz = uni(pm, 'uZenith'), ph2 = uni(pm, 'uHor');
        if (pz && pz.value) {
          grade(pz.value, PAL.plateAmber, 0.45 * sw);
          grade(pz.value, PAL.plateNight, 0.35 * nw);
          grade(pz.value, PAL.plateStorm, 0.45 * st);
        }
        if (ph2 && ph2.value) {
          grade(ph2.value, PAL.plateCopper, 0.55 * sw);
          grade(ph2.value, PAL.amber, 0.30 * dw);
          grade(ph2.value, PAL.plateNight, 0.40 * nw);
          grade(ph2.value, PAL.plateStorm, 0.45 * st);
        }
      }
    } catch (e) { ERR('plate', e); }
    try {
      /* night sky dome colours are fixed in its shader: give it a silver-blue moonlight cast through its existing opacity */
      var nd = REF.nsky;
      if (nd && nw > 0.01 && nd.material && nd.material.uniforms && nd.material.uniforms.uK) {
        var uk = nd.material.uniforms.uK;
        if (typeof uk.value === 'number' && uk.value > 0.01) { keepN(uk, 'value'); uk.value = uk.value * (1 - 0.22 * nw); }
      }
    } catch (e) { ERR('nsky', e); }
    applied = true;
    U.applies++;
    U.applyMs = +(performance.now() - t0).toFixed(3);
  }

  function applyClouds(dw, sw, nw, st) {
    try {
      /* blocky clouds: shared Lambert colour (only matters while they are shown) */
      if (REF.blocky && REF.blocky.color) {
        var bc = REF.blocky.color;
        grade(bc, PAL.cloudGold, 0.35 * dw);
        grade(bc, PAL.cloudAmber, 0.40 * sw);
        grade(bc, PAL.cloudSilver, 0.30 * nw);
        grade(bc, PAL.stormLit, 0.45 * st);
      }
    } catch (e) { ERR('blocky', e); }
    try {
      var cm = REF.cumulus;
      if (cm) {
        var lit = uni(cm, 'uLit'), sh = uni(cm, 'uShad'), rim = uni(cm, 'uRim');
        if (lit && lit.value) {
          grade(lit.value, PAL.cloudGold, 0.45 * dw);
          grade(lit.value, PAL.cloudAmber, 0.75 * sw);
          grade(lit.value, PAL.cloudSilver, 0.35 * nw);
          grade(lit.value, PAL.stormLit, 0.40 * st);
        }
        if (sh && sh.value) {
          /* cool shaded underside, deeper contrast; sunset undersides glow warm copper; storm belly slate-indigo */
          grade(sh.value, PAL.cloudSlate, 0.40 * dw);
          grade(sh.value, PAL.cloudCopper, 0.70 * sw);
          grade(sh.value, PAL.navy, 0.35 * nw);
          grade(sh.value, PAL.stormBelly, 0.70 * st);
          var depth = 0.18 * (dw + sw + nw) + 0.22 * st;
          if (depth > 0.01 && sw < 0.5) scale(sh.value, 1 - depth * (1 - sw));
        }
        if (rim && typeof rim.value === 'number') {
          var boost = 0.6 * (dw + sw) + 0.35 * nw;
          if (boost > 0.01) { keepN(rim, 'value'); rim.value = rim.value * (1 + boost); }
        }
      }
    } catch (e) { ERR('cumulus', e); }
    try {
      var ha = REF.ha;
      if (ha && ha.material && ha.material.color) {
        var hc = ha.material.color;
        grade(hc, PAL.cloudGold, 0.30 * dw);
        grade(hc, PAL.cloudAmber, 0.35 * sw);
        grade(hc, PAL.cloudSilver, 0.30 * nw);
        grade(hc, PAL.stormBelly, 0.40 * st);
      }
    } catch (e) { ERR('ha', e); }
    try {
      var rn = REF.rain;
      if (rn && st > 0.01) {
        var fc = uni(rn, 'uFogCol');
        if (fc && fc.value && fc.value !== (scene.fog && scene.fog.color)) grade(fc.value, PAL.stormBelly, 0.35 * st);
      }
    } catch (e) { ERR('rain', e); }
  }

  function restoreGrade() {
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
  function hook() {
    if (U.hooked || !ready()) return;
    try {
      var prevB = skyDome.onBeforeRender;
      skyDome.onBeforeRender = function () {
        try { if (typeof prevB === 'function') prevB.apply(this, arguments); } catch (_) {}
        try { if (arguments[2] === camera || !arguments[2]) applyGrade(); } catch (e) { ERR('apply', e); }
      };
      var prevA = scene.onAfterRender;
      var _ctSkip373 = 0;
      scene.onAfterRender = function () {
        try { if (typeof prevA === 'function') prevA.apply(this, arguments); } catch (_) {}
        if ((++_ctSkip373 & 3) === 0) try { restoreGrade(); } catch (e) { ERR('restore', e); }
      };
      U.hooked = 1;
    } catch (e) { ERR('hook', e); }
  }

  setInterval(function () {
    try { hook(); detect(); } catch (e) { ERR('tick', e); }
  }, 250);

  /* ---------------- QA ---------------- */
  U.state = function () {
    detect();
    var o = { on: U.on, off: U.off, phase: U.phase, preview: U.preview, region: U.region, blocked: U.blocked, underground: U.underground,
      w: { dawn: U.w.dawn, midday: U.w.midday, sunset: U.w.sunset, night: U.w.night, storm: U.w.storm }, strength: U.strength,
      clouds: U.clouds, p: U.p, sy: U.sy, hooked: U.hooked, err: U.err, ticks: U.ticks, applies: U.applies, restores: U.restores, tickMs: U.tickMs, applyMs: U.applyMs };
    try { o.pos = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; o.calls = renderer.info.render.calls; o.dayClock = +dayClock.toFixed(1); } catch (_) {}
    try { o.skyTop = skyUniforms.top.value.getHexString(); o.skyHor = skyUniforms.hor.value.getHexString(); o.fog = scene.fog.color.getHexString(); } catch (_) {}
    try { o.sun = sunL.color.getHexString(); o.sunI = +sunL.intensity.toFixed(3); o.hemi = hemi.color.getHexString(); o.hemiG = hemi.groundColor.getHexString(); o.hemiI = +hemi.intensity.toFixed(3); } catch (_) {}
    try { o.water = waterMat.color.getHexString(); } catch (_) {}
    try { o.blocky = REF.blocky ? REF.blocky.color.getHexString() : null; o.blockyVis = typeof clouds !== 'undefined' && clouds[0] ? !!clouds[0].visible : null; } catch (_) {}
    try { var l = uni(REF.cumulus, 'uLit'), s = uni(REF.cumulus, 'uShad'); o.cumLit = l ? l.value.getHexString() : null; o.cumShad = s ? s.value.getHexString() : null; o.cumVis = REF.cumulus ? !!REF.cumulus.visible : null; } catch (_) {}
    try { o.weather = weather.type + ':' + (+weather.dark).toFixed(2); } catch (_) {}
    return o;
  };
  U.setPreviewPhase = function (name) {
    if (name == null || name === '' || name === 'auto' || name === 'off') return U.clearPreview();
    var k = String(name).toLowerCase().replace(/[^a-z]/g, '');
    if (KEYS.indexOf(k) < 0) return null;
    previewKey = k; U.preview = k; detect();
    return k;
  };
  U.clearPreview = function () { previewKey = null; U.preview = null; detect(); return U.phase; };
})();
