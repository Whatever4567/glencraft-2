
/* GLX-VIS-BIOME-POLISH-368 (Visualz): Yew Woods, Pink Woods / Heather Moor, Highland peaks & Ice Wall, Outer Realms aurora polish.
   - Reads the live circular disc map (window.__discMap364.regionAt) with the legacy biome map (window.__bio.at) as fallback:
       yew_woods                      deep emerald-pine mist, mossy-emerald horizon, emerald shade bounce, slate-emerald water
       heather_moor (Pink Woods)      warm rosy golden-hour glow, heather-rose horizon, rose-gold sun, rosy ground bounce
       scots_pine / snowdonia / ice_wall   crisp glacial alpine sun-glint, ice-blue sky, clear fog, cyan-white snow bounce
       outer_realms / space           starry midnight-indigo firmament with a subtle emerald-cyan aurora horizon rim
   - Oak Woods spawn and Hawthorn & Blackthorn Scrub (blood-storm zone) stay at weight 0, so they are untouched.
   - Applied in skyDome.onBeforeRender (after the frame's sky update and after glx-vis-firmament-biomes grading) and every
     changed colour / fog distance / star value is restored in scene.onAfterRender, so nothing leaks when leaving a zone.
   - 0 extra rAF, 0 extra lights, 0 added meshes / render targets / draw calls, 0 per-frame traverse. One 200 ms zone check.
   - Off underground (P.y < 18 or cave), in other dimensions, before the game starts.
   - Castles and original block textures untouched. No overlays, no blend modes, no particles.
   Off-switches: ?noVisBiomePolish368=1 | window.__noVisBiomePolish368 = true | localStorage.glen_vis_biome_polish_368 = 'off'
   QA handle: window.__visBiomePolish368  (state, setPreview('yew'|'pink'|'icewall'|'aurora'), clearPreview) */
(function () {
  'use strict';
  var WIN = typeof window !== 'undefined' ? window : globalThis;
  if (WIN.__visBiomePolish368Init) return;
  WIN.__visBiomePolish368Init = 1;
  var U = WIN.__visBiomePolish368 = {
    ver: 'biome-polish-368', on: 0, off: 0, err: null, region: null, biome: null, zone: 'none', weight: 0, target: 0,
    weights: { yew: 0, pink: 0, icewall: 0, aurora: 0 }, preview: null, underground: 0, blocked: null, radius: null,
    ticks: 0, applies: 0, restores: 0, tickMs: 0, applyMs: 0, hooked: 0
  };
  function isOff() {
    try { if (WIN.__noVisBiomePolish368) return true; } catch (_) {}
    try { if (/[?&]noVisBiomePolish368=1(?:&|$)/.test((WIN.location && WIN.location.search) || '')) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_vis_biome_polish_368') === 'off') return true; } catch (_) {}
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

  /* palettes: colour targets + mix strengths, fogFar multiplier, star boost */
  var PAL = null;
  function C(h) { return new THREE.Color(h); }
  function initColors() {
    if (PAL) return;
    PAL = {
      yew:     { fog: [C(0x3e6b58), 0.42], hor: [C(0x3e6b58), 0.55], top: [C(0x2f5a6a), 0.28], sun: [C(0xdfeede), 0.25], hemi: [C(0x6f9a86), 0.30], gnd: [C(0x2a4538), 0.55], water: [C(0x1f4a44), 0.50], far: 0.90, stars: 0 },
      pink:    { fog: [C(0xd9a6b0), 0.34], hor: [C(0xd49aa8), 0.55], top: [C(0x8f86c8), 0.18], sun: [C(0xffe1d4), 0.60], hemi: [C(0xf2c6c8), 0.30], gnd: [C(0x6e5352), 0.55], water: [C(0x8a6a86), 0.40], far: 1.0, stars: 0 },
      icewall: { fog: [C(0xcfe9f8), 0.40], hor: [C(0xb8def5), 0.62], top: [C(0x7fbdec), 0.40], sun: [C(0xf4fbff), 0.50], hemi: [C(0xd8f0ff), 0.40], gnd: [C(0x90b8d4), 0.55], water: [C(0x3f86b0), 0.40], far: 1.10, stars: 0.05 },
      aurora:  { fog: [C(0x0d4b52), 0.88], hor: [C(0x0e5858), 0.94], top: [C(0x030816), 0.96], sun: [C(0x6aa8a4), 0.55], hemi: [C(0x163848), 0.72], gnd: [C(0x0c2428), 0.70], water: [C(0x0a2438), 0.70], far: 1.0, stars: 1 }
    };
  }
  var ZONES = ['yew', 'pink', 'icewall', 'aurora'];
  var PREVIEW_ALIAS = { yew: 'yew', yewwoods: 'yew', pink: 'pink', pinkwoods: 'pink', heather: 'pink', heathermoor: 'pink', rowan: 'pink', icewall: 'icewall', ice: 'icewall', highlands: 'icewall', highland: 'icewall', scotspine: 'icewall', snowdonia: 'icewall', aurora: 'aurora', outer: 'aurora', outerrealms: 'aurora', space: 'aurora' };

  /* ---------------- zone detection (200 ms) ---------------- */
  var TGT = { yew: 0, pink: 0, icewall: 0, aurora: 0 }, CUR = { yew: 0, pink: 0, icewall: 0, aurora: 0 };
  var previewKey = null;
  function regionAt(x, z) {
    try { var D = WIN.__discMap364; if (D && typeof D.regionAt === 'function') { var r = D.regionAt(x, z); if (r) return String(r); } } catch (_) {}
    return null;
  }
  function bioAt(x, z) {
    try { if (WIN.__bio && typeof WIN.__bio.at === 'function') return WIN.__bio.at(Math.floor(x), Math.floor(z)); } catch (_) {}
    return null;
  }
  function radiusAt(x, z) {
    try {
      var D = WIN.__discMap364;
      if (D && typeof D.center === 'function') { var c = D.center(); return { r: Math.hypot(x - c[0], z - c[1]), R: typeof D.radii === 'function' ? D.radii() : null }; }
    } catch (_) {}
    return null;
  }
  function bloodStormActive() {
    try { var B = WIN.__visBloodStorm; if (B && B.on && ((B.weight || 0) > 0.01 || (B.target || 0) > 0.01)) return true; } catch (_) {}
    return false;
  }
  function zoneForRegion(reg, bio) {
    if (reg === 'yew_woods') return 'yew';
    if (reg === 'heather_moor' || reg === 'pink_woods') return 'pink';
    if (reg === 'scots_pine' || reg === 'snowdonia' || reg === 'ice_wall') return 'icewall';
    if (reg === 'outer_realms' || reg === 'space') return 'aurora';
    if (reg === null) {
      if (bio === 'yew') return 'yew';
      if (bio === 'rowan') return 'pink';
      if (bio === 'pine') return 'icewall';
    }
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
      for (var i = 0; i < ZONES.length; i++) TGT[ZONES[i]] = 0;
      var zone = 'none', blocked = null;
      var reg = regionAt(x, z), bio = bioAt(x, z);
      U.region = reg; U.biome = bio;
      if (under) blocked = 'underground';
      else if (reg === 'oak_woods') blocked = 'oak_woods';
      else if (reg === 'hawthorn_scrub' || (reg === null && bio === 'hawthorn')) blocked = 'hawthorn_scrub';
      else if (bloodStormActive()) blocked = 'bloodstorm';
      if (!blocked) {
        var zk = zoneForRegion(reg, bio);
        if (zk) TGT[zk] = 1;
        // approaching the Ice Wall from inside: glacial glint fades in over the last stretch before the wall
        var rd = radiusAt(x, z);
        if (rd && rd.R && typeof rd.R.iceIn === 'number') {
          U.radius = +rd.r.toFixed(1);
          if (rd.r < rd.R.iceIn && reg !== 'hawthorn_scrub') {
            var near = smooth(rd.R.iceIn - 150, rd.R.iceIn - 20, rd.r);
            if (near > 0.01 && reg !== 'oak_woods') {
              TGT.icewall = Math.max(TGT.icewall, near);
              if (near > 0.5) { TGT.yew *= (1 - near); TGT.pink *= (1 - near); }
            }
          }
        }
        var best = 0;
        for (var j = 0; j < ZONES.length; j++) if (TGT[ZONES[j]] > best) { best = TGT[ZONES[j]]; zone = ZONES[j]; }
        if (best <= 0.01) zone = 'none';
      }
      if (previewKey) {
        for (var p = 0; p < ZONES.length; p++) TGT[ZONES[p]] = 0;
        if (!under) { TGT[previewKey] = 1; zone = previewKey; blocked = null; }
      }
      U.blocked = blocked;
      U.zone = zone;
      var t = 0; for (var q = 0; q < ZONES.length; q++) t += TGT[ZONES[q]];
      U.target = +clamp01(t).toFixed(3);
      U.ticks++;
    } catch (e) { ERR('detect', e); }
    U.tickMs = +(performance.now() - t0).toFixed(3);
  }

  /* ---------------- apply / restore ---------------- */
  var saved = [], savedN = 0, applied = false, lastT = 0;
  var cloudCache = { cumulus: null, ha: null, rain: null, haTried: 0, rainTried: 0 };
  var cloudRestore = [];
  function mixC(c, t, k) { if (!c || k <= 0.001) return; c.r += (t.r - c.r) * k; c.g += (t.g - c.g) * k; c.b += (t.b - c.b) * k; }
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
  function gradeColor(c, t, k) { if (!c || k <= 0.001) return; keep(c); mixC(c, t, k); }

  function applyPolish() {
    var now = performance.now();
    var dt = lastT ? Math.min(0.25, (now - lastT) / 1000) : 0.016; lastT = now;
    var rate = previewKey ? 5 : 1.6;
    if (applied) restorePolish();
    var any = 0;
    for (var i = 0; i < ZONES.length; i++) {
      var k = ZONES[i];
      CUR[k] += (TGT[k] - CUR[k]) * Math.min(1, dt * rate);
      if (CUR[k] < 0.003 && TGT[k] === 0) CUR[k] = 0;
      any += CUR[k];
      U.weights[k] = +CUR[k].toFixed(3);
    }
    U.weight = +clamp01(any).toFixed(3);
    if (any <= 0.003 || isOff()) return;
    initColors();
    var t0 = now;
    savedN = 0;
    var dl = 1; try { dl = typeof daylight === 'number' ? daylight : 1; } catch (_) {}
    var night = clamp01((0.35 - dl) / 0.35);
    var dayK = 1 - 0.35 * night;
    var shimmer = 0.5 + 0.5 * Math.sin(now * 0.0009);
    try {
      if (typeof skyUniforms !== 'undefined' && skyUniforms) {
        for (var a = 0; a < ZONES.length; a++) {
          var zn = ZONES[a], w = CUR[zn]; if (w <= 0.003) continue;
          var p = PAL[zn];
          if (skyUniforms.top) {
            if (zn === 'aurora') {
              keep(skyUniforms.top.value);
              var tc = skyUniforms.top.value, kt = Math.min(1, 0.985 * w);
              tc.r += (p.top[0].r - tc.r) * kt; tc.g += (p.top[0].g - tc.g) * kt; tc.b += (p.top[0].b - tc.b) * kt;
            } else gradeColor(skyUniforms.top.value, p.top[0], p.top[1] * w);
          }
          if (skyUniforms.hor) {
            if (zn === 'aurora') {
              // deep emerald-cyan aurora rim; keep it dark enough that daytime blue cannot wash it out
              keep(skyUniforms.hor.value);
              var hc = skyUniforms.hor.value, ka = p.hor[1] * w;
              var ar = 0.045 + 0.020 * shimmer, ag = 0.300 + 0.070 * shimmer, ab = 0.300 + 0.060 * shimmer;
              hc.r += (ar - hc.r) * ka; hc.g += (ag - hc.g) * ka; hc.b += (ab - hc.b) * ka;
            } else gradeColor(skyUniforms.hor.value, p.hor[0], p.hor[1] * w);
          }
          if (skyUniforms.sunCol) gradeColor(skyUniforms.sunCol.value, p.sun[0], p.sun[1] * 0.6 * w * dayK);
        }
      }
    } catch (e) { ERR('sky', e); }
    try {
      if (scene.fog) {
        var farK = 1;
        for (var b = 0; b < ZONES.length; b++) {
          var z2 = ZONES[b], w2 = CUR[z2]; if (w2 <= 0.003) continue;
          var p2 = PAL[z2];
          if (scene.fog.color) gradeColor(scene.fog.color, p2.fog[0], p2.fog[1] * w2 * (z2 === 'aurora' ? 1 : dayK));
          farK *= 1 + (p2.far - 1) * w2;
        }
        if (scene.fog.color && scene.background && scene.background.isColor) { keep(scene.background); scene.background.copy(scene.fog.color); }
        if (Math.abs(farK - 1) > 0.002) {
          if (typeof scene.fog.far === 'number') { keepN(scene.fog, 'far'); scene.fog.far *= farK; }
          if (typeof scene.fog.near === 'number') { keepN(scene.fog, 'near'); scene.fog.near *= 1 + (farK - 1) * 0.6; }
        }
      }
    } catch (e) { ERR('fog', e); }
    try {
      for (var c = 0; c < ZONES.length; c++) {
        var z3 = ZONES[c], w3 = CUR[z3]; if (w3 <= 0.003) continue;
        var p3 = PAL[z3];
        if (typeof sunL !== 'undefined' && sunL && sunL.color) gradeColor(sunL.color, p3.sun[0], p3.sun[1] * w3 * dayK);
        if (typeof hemi !== 'undefined' && hemi) {
          if (hemi.color) gradeColor(hemi.color, p3.hemi[0], p3.hemi[1] * w3 * (1 - 0.3 * night));
          if (hemi.groundColor) gradeColor(hemi.groundColor, p3.gnd[0], p3.gnd[1] * w3 * (1 - 0.3 * night));
        }
        if (typeof waterMat !== 'undefined' && waterMat && waterMat.color) gradeColor(waterMat.color, p3.water[0], p3.water[1] * w3 * (1 - 0.3 * night));
      }
      if (CUR.aurora > 0.003) {
        var auL = CUR.aurora;
        if (typeof sunL !== 'undefined' && sunL && typeof sunL.intensity === 'number') {
          keepN(sunL, 'intensity');
          sunL.intensity *= 1 - 0.62 * auL;
        }
        if (typeof hemi !== 'undefined' && hemi && typeof hemi.intensity === 'number') {
          keepN(hemi, 'intensity');
          hemi.intensity *= 1 - 0.48 * auL;
        }
      }
    } catch (e) { ERR('lights', e); }
    try {
      var auC = CUR.aurora;
      if (auC > 0.02) {
        try { if (typeof WIN.__bp368HideClouds === 'function') WIN.__bp368HideClouds(auC); } catch (e) { ERR('clouds2', e); }
        if (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.texK && typeof skyUniforms.texK.value === 'number') {
          keepN(skyUniforms.texK, 'value');
          skyUniforms.texK.value *= (1 - auC);
        }
        if (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.dark && typeof skyUniforms.dark.value === 'number') {
          keepN(skyUniforms.dark, 'value');
          skyUniforms.dark.value = Math.min(0.72, skyUniforms.dark.value + 0.42 * auC);
        }
        if (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.sunK && typeof skyUniforms.sunK.value === 'number') {
          keepN(skyUniforms.sunK, 'value');
          skyUniforms.sunK.value *= (1 - 0.75 * auC);
        }
        try {
          var plate = WIN.__sky1312 && WIN.__sky1312.plateMesh;
          if (plate) {
            keepN(plate, 'visible');
            if (auC > 0.35) plate.visible = false;
          }
          var pmat = WIN.__sky1312 && WIN.__sky1312.plateMat;
          if (pmat && pmat.uniforms && pmat.uniforms.uAlpha && typeof pmat.uniforms.uAlpha.value === 'number') {
            keepN(pmat.uniforms.uAlpha, 'value');
            pmat.uniforms.uAlpha.value *= (1 - auC);
          }
        } catch (_) {}
        var hideK = Math.min(1, auC);
        function hideCloud(obj) {
          if (!obj) return;
          keepN(obj, 'visible');
          if (hideK > 0.35) obj.visible = false;
          if (obj.material && typeof obj.material.opacity === 'number') {
            keepN(obj.material, 'opacity');
            obj.material.opacity *= (1 - hideK);
          }
        }
        try {
          var cl = WIN.__cl1316 && WIN.__cl1316.mesh;
          if (!cl) cl = cloudCache.cumulus;
          if (!cl && scene.getObjectByName) { cl = scene.getObjectByName('cl1316-cumulus'); cloudCache.cumulus = cl; }
          hideCloud(cl);
        } catch (_) {}
        try {
          if (typeof clouds !== 'undefined' && clouds && clouds.length) {
            if (typeof cloudMat !== 'undefined' && cloudMat && typeof cloudMat.opacity === 'number') {
              keepN(cloudMat, 'opacity');
              cloudMat.opacity *= (1 - hideK);
            }
            for (var ci = 0; ci < clouds.length; ci++) hideCloud(clouds[ci]);
          }
        } catch (_) {}
        try {
          if (!cloudCache.ha && !cloudCache.haTried && scene.getObjectByName) { cloudCache.ha = scene.getObjectByName('ha335Clouds'); cloudCache.haTried = 1; }
          hideCloud(cloudCache.ha);
        } catch (_) {}
        try {
          if (!cloudCache.rain && !cloudCache.rainTried && scene.getObjectByName) { cloudCache.rain = scene.getObjectByName('rain1500-clouds'); cloudCache.rainTried = 1; }
          hideCloud(cloudCache.rain);
        } catch (_) {}
      }
    } catch (e) { ERR('clouds', e); }
    try {
      if (typeof stars !== 'undefined' && stars && stars.material) {
        var au = CUR.aurora, iw = CUR.icewall;
        if (au > 0.003) {
          var m = stars.material;
          keepN(m, 'opacity'); keepN(stars, 'visible');
          var want = (0.94 + 0.04 * night) * au;
          m.opacity = Math.min(1, Math.max(m.opacity, want));
          if (typeof m.size === 'number') {
            keepN(m, 'size');
            m.size = Math.max(m.size, 2.4);
          }
          if (m.opacity > 0.02) stars.visible = true;
        } else if (iw > 0.003 && night > 0.05) {
          keepN(stars.material, 'opacity');
          stars.material.opacity = Math.min(1, stars.material.opacity + 0.15 * iw * night);
        }
      }
    } catch (e) { ERR('stars', e); }
    applied = true;
    U.applies++;
    U.applyMs = +(performance.now() - t0).toFixed(3);
  }
  function restoreClouds() {
    for (var i = 0; i < cloudRestore.length; i++) {
      var s = cloudRestore[i];
      if (!s || !s.o) continue;
      s.o.visible = s.vis;
      if (s.op != null && s.o.material) s.o.material.opacity = s.op;
      s.o.__bp368saved = 0;
    }
    cloudRestore.length = 0;
  }
  function restorePolish() {
    try { restoreClouds(); } catch (e) { ERR('cloudrestore', e); }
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

  function hideAuroraClouds(auC) {
    WIN.__bp368HideClouds = hideAuroraClouds;
    if (!(auC > 0.02)) return;
    var hideK = Math.min(1, auC);
    function hideCloud(obj) {
      if (!obj) return;
      if (!obj.__bp368saved) {
        obj.__bp368saved = 1;
        cloudRestore.push({ o: obj, vis: obj.visible, op: (obj.material && typeof obj.material.opacity === 'number') ? obj.material.opacity : null });
      }
      if (hideK > 0.35) obj.visible = false;
      if (obj.material && typeof obj.material.opacity === 'number') obj.material.opacity = 0;
    }
    try {
      var cl = WIN.__cl1316 && WIN.__cl1316.mesh;
      if (!cl) cl = cloudCache.cumulus;
      if (!cl && scene.getObjectByName) { cl = scene.getObjectByName('cl1316-cumulus'); cloudCache.cumulus = cl; }
      hideCloud(cl);
      if (cl && !cl.__bp368hide) {
        cl.__bp368hide = 1;
        var prevC = cl.onBeforeRender;
        cl.onBeforeRender = function () {
          try { if (typeof prevC === 'function') prevC.apply(this, arguments); } catch (_) {}
          try { if (CUR.aurora > 0.35) this.visible = false; } catch (_) {}
        };
      }
    } catch (_) {}
    try {
      if (typeof clouds !== 'undefined' && clouds && clouds.length) {
        for (var ci = 0; ci < clouds.length; ci++) hideCloud(clouds[ci]);
      }
    } catch (_) {}
    try {
      var plate = WIN.__sky1312 && WIN.__sky1312.plateMesh;
      if (plate) {
        if (applied) keepN(plate, 'visible');
        if (auC > 0.35) plate.visible = false;
      }
    } catch (_) {}
    U.cloudHidden = 1;
  }

      var prevB = skyDome.onBeforeRender;
      skyDome.onBeforeRender = function () {
        try { if (typeof prevB === 'function') prevB.apply(this, arguments); } catch (_) {}
        try { if (arguments[2] === camera || !arguments[2]) applyPolish(); } catch (e) { ERR('apply', e); }
      };
      try {
        if (!WIN.__visBiomePolish368RenderHook && renderer && typeof renderer.render === 'function') {
          WIN.__visBiomePolish368RenderHook = 1;
          var prevR = renderer.render;
          renderer.render = function (sc, cam) {
            try {
              WIN.__bp368HideClouds = hideAuroraClouds;
              if (sc === scene && CUR.aurora > 0.35) hideAuroraClouds(CUR.aurora);
              if (sc === scene && CUR.aurora > 0.2 && typeof stars !== 'undefined' && stars) {
                if (!stars.__bp368starSaved) {
                  stars.__bp368starSaved = 1;
                  stars.__bp368starVis = stars.visible;
                }
                stars.visible = true;
                if (stars.material) {
                  if (stars.__bp368starOp == null) stars.__bp368starOp = stars.material.opacity;
                  stars.material.opacity = Math.max(stars.material.opacity, 0.94 * CUR.aurora);
                  if (typeof stars.material.size === 'number') {
                    if (stars.__bp368starSize == null) stars.__bp368starSize = stars.material.size;
                    stars.material.size = Math.max(stars.material.size, 2.6);
                  }
                }
              } else if (sc === scene && stars && stars.__bp368starSaved && CUR.aurora <= 0.2) {
                stars.visible = stars.__bp368starVis;
                if (stars.material && stars.__bp368starOp != null) stars.material.opacity = stars.__bp368starOp;
                if (stars.material && stars.__bp368starSize != null) stars.material.size = stars.__bp368starSize;
                stars.__bp368starSaved = 0;
                stars.__bp368starOp = null;
                stars.__bp368starSize = null;
              }
            } catch (e) { ERR('prehide', e); }
            return prevR.apply(this, arguments);
          };
        }
      } catch (e) { ERR('renderhook', e); }
      var prevA = scene.onAfterRender;
      var restoreDepth = 0;
      var _bpSkip373 = 0;
      scene.onAfterRender = function () {
        if (restoreDepth > 0) return;
        restoreDepth++;
        try { if (typeof prevA === 'function') prevA.apply(this, arguments); } catch (_) {}
        if ((++_bpSkip373 & 3) === 0) try { restorePolish(); } catch (e) { ERR('restore', e); }
        restoreDepth--;
      };
      U.hooked = 1;
    } catch (e) { ERR('hook', e); }
  }
  var iv = setInterval(function () {
    try {
      if (isOff()) { U.on = 0; U.off = 1; for (var i = 0; i < ZONES.length; i++) TGT[ZONES[i]] = 0; clearInterval(iv); return; }
      hook();
      detect();
    } catch (e) { ERR('tick', e); }
  }, 200);

  /* ---------------- QA ---------------- */
  U.state = function () {
    detect();
    var o = { on: U.on, off: U.off, region: U.region, biome: U.biome, zone: U.zone, weight: U.weight, target: U.target, weights: { yew: U.weights.yew, pink: U.weights.pink, icewall: U.weights.icewall, aurora: U.weights.aurora }, preview: U.preview, blocked: U.blocked, underground: U.underground, radius: U.radius, hooked: U.hooked, err: U.err, ticks: U.ticks, applies: U.applies, restores: U.restores, tickMs: U.tickMs, applyMs: U.applyMs };
    try { o.pos = [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)]; o.calls = renderer.info.render.calls; } catch (_) {}
    try { o.skyTop = skyUniforms.top.value.getHexString(); o.skyHor = skyUniforms.hor.value.getHexString(); o.fog = scene.fog.color.getHexString(); o.fogFar = +scene.fog.far.toFixed(1); } catch (_) {}
    try { o.stars = +stars.material.opacity.toFixed(3); o.starsVisible = !!stars.visible; } catch (_) {}
    try { o.water = waterMat.color.getHexString(); o.hemiG = hemi.groundColor.getHexString(); o.sun = sunL.color.getHexString(); } catch (_) {}
    return o;
  };
  U.setPreview = function (name) {
    if (name == null || name === '' || name === 'off' || name === 'auto') return U.clearPreview();
    var k = String(name).toLowerCase().replace(/[^a-z]/g, '');
    k = PREVIEW_ALIAS[k] || null;
    if (!k) return null;
    previewKey = k; U.preview = k; detect();
    return k;
  };
  U.clearPreview = function () { previewKey = null; U.preview = null; detect(); return U.zone; };
})();
