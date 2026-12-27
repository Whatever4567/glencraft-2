
/* GLX-VIS-FIRMAMENT-BIOMES (Visualz, for v1.2.364): biome-aware lighting, sky, sun/hemi and loch/sea water mood grading
   inspired by the circular Firmament / Ice-Wall British Isles map.
   - Reads the live biome map (window.__bio.at), the Black castle position (g9castles 'black'), elevation and the
     UK ice wall bounds (window.__ukb) and smoothly blends a mood palette for each region:
       Scots Pine Highlands / Snowdonia snow: crisp alpine sun, cool glacial sky rim, snow-glint contrast
       Heather Moor (rowan) / Juniper Moor: heather-violet horizon accent, warm peat-ground bounce, deep Atlantic water
       Oak Woods (Glencraft Spawn): warm golden sunlit woodland; Emerald Glens (blackthorn): lush sunlit warmth, emerald-teal water
       Yew Woods: brooding emerald-slate ancient tone with subtle eerie distance fog (visibility kept crisp)
       Alder Fens / Birch Woods: soft northern silver-birch light, cool reed-water reflections
       Hawthorn Dark Woods: moody twilight-green/amber forest tone without crushing visibility
       Black Skeleton Castle zone ONLY: dramatic crimson-red mist (fog + ambient/sun glow), strictly nowhere else
       Ice Wall rim: gleaming glacial cyan-white arctic bounce light and crisp crystalline horizon shimmer
       Outer edge: sky deepens toward deep-space midnight blue-black, existing stars brighten (night / high edge)
   - Zero extra draw calls, meshes, lights or render targets. No per-frame traverse. Detection runs at ~5 Hz on one
     small timer; the colour grade is applied once per frame right before the main scene draw (after updateSky).
   - Surface grading switches off underground (P.y < 18 or cave), in other dimensions, and keeps nights readable.
   - Castles and original block textures untouched. No overlays, no blend modes, no particles.
   Off-switches: ?noVisFirmament=1 | window.__noVisFirmament = true | localStorage.glen_vis_firmament = 'off'
   QA handle: window.__visFirmament */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  if (W.__visFirmamentInit) return;
  W.__visFirmamentInit = 1;
  var U = W.__visFirmament = {
    ver: 'firmament-364', on: 0, off: 0, err: null,
    biome: null, zone: 'none', weights: {}, rim: 0, edge: 0, castle: 0, castleDist: null, wallDist: null,
    elev: 0, snow: 0, day: 1, night: 0, underground: 0, preview: null,
    ticks: 0, applies: 0, frames: 0, hooked: 0, detectMs: 0
  };
  function isOff() {
    try { if (W.__noVisFirmament) return true; } catch (_) {}
    try { if (/[?&]noVisFirmament=1(?:&|$)/.test((W.location && W.location.search) || '')) return true; } catch (_) {}
    try { if (W.localStorage && W.localStorage.getItem('glen_vis_firmament') === 'off') return true; } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; return; }
  U.on = 1;
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 160); }
  function ready() {
    try { return typeof renderer !== 'undefined' && renderer && typeof scene !== 'undefined' && scene && typeof THREE !== 'undefined'; } catch (_) { return false; }
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }

  /* ---------------- mood palettes ----------------
     Each palette: fog / sky horizon / sky top / sun / hemi sky / hemi ground / water as [r,g,b] targets with strengths,
     plus fogFar multiplier, star boost and sun intensity multiplier. Strengths are deliberately moderate so daytime
     stays vivid and crisp. */
  var PAL = {
    pine:     { fog: [0.74, 0.84, 0.94, 0.30], hor: [0.70, 0.82, 0.95, 0.34], top: [0.30, 0.48, 0.82, 0.22], sun: [0.96, 0.98, 1.00, 0.30], hemi: [0.86, 0.92, 1.00, 0.22], ground: [0.62, 0.70, 0.78, 0.18], water: [0.16, 0.42, 0.62, 0.30], far: 1.0, stars: 0.10, sunI: 1.06 },
    snowdonia:{ fog: [0.80, 0.88, 0.97, 0.36], hor: [0.76, 0.86, 0.98, 0.40], top: [0.28, 0.46, 0.84, 0.26], sun: [0.98, 0.99, 1.00, 0.36], hemi: [0.90, 0.95, 1.00, 0.26], ground: [0.78, 0.84, 0.92, 0.26], water: [0.18, 0.46, 0.66, 0.30], far: 1.0, stars: 0.12, sunI: 1.10 },
    heather:  { fog: [0.70, 0.60, 0.78, 0.30], hor: [0.66, 0.52, 0.76, 0.42], top: [0.36, 0.40, 0.70, 0.16], sun: [1.00, 0.90, 0.78, 0.22], hemi: [0.86, 0.76, 0.92, 0.22], ground: [0.52, 0.36, 0.30, 0.34], water: [0.08, 0.24, 0.42, 0.42], far: 1.0, stars: 0.06, sunI: 1.0 },
    juniper:  { fog: [0.68, 0.60, 0.80, 0.28], hor: [0.62, 0.50, 0.78, 0.40], top: [0.34, 0.38, 0.72, 0.16], sun: [1.00, 0.92, 0.80, 0.20], hemi: [0.84, 0.76, 0.94, 0.22], ground: [0.48, 0.36, 0.34, 0.30], water: [0.08, 0.26, 0.44, 0.40], far: 1.0, stars: 0.06, sunI: 1.0 },
    oak:      { fog: [0.92, 0.86, 0.66, 0.22], hor: [0.96, 0.86, 0.60, 0.30], top: [0.36, 0.58, 0.86, 0.10], sun: [1.00, 0.86, 0.56, 0.46], hemi: [1.00, 0.94, 0.76, 0.26], ground: [0.62, 0.56, 0.30, 0.30], water: [0.10, 0.52, 0.50, 0.40], far: 1.0, stars: 0.0, sunI: 1.08 },
    emerald:  { fog: [0.74, 0.88, 0.72, 0.22], hor: [0.72, 0.88, 0.66, 0.28], top: [0.32, 0.58, 0.80, 0.10], sun: [1.00, 0.94, 0.70, 0.34], hemi: [0.90, 0.98, 0.80, 0.24], ground: [0.40, 0.58, 0.28, 0.30], water: [0.06, 0.56, 0.50, 0.46], far: 1.0, stars: 0.0, sunI: 1.06 },
    yew:      { fog: [0.40, 0.50, 0.50, 0.46], hor: [0.40, 0.52, 0.52, 0.50], top: [0.22, 0.34, 0.40, 0.30], sun: [0.82, 0.90, 0.84, 0.30], hemi: [0.66, 0.78, 0.74, 0.28], ground: [0.26, 0.36, 0.28, 0.30], water: [0.08, 0.30, 0.32, 0.40], far: 0.84, stars: 0.04, sunI: 0.94 },
    alder:    { fog: [0.74, 0.80, 0.82, 0.26], hor: [0.74, 0.80, 0.84, 0.32], top: [0.42, 0.54, 0.72, 0.14], sun: [0.92, 0.94, 0.98, 0.26], hemi: [0.84, 0.90, 0.94, 0.22], ground: [0.40, 0.42, 0.36, 0.24], water: [0.22, 0.36, 0.40, 0.42], far: 0.96, stars: 0.02, sunI: 0.98 },
    birch:    { fog: [0.84, 0.88, 0.92, 0.26], hor: [0.86, 0.89, 0.94, 0.32], top: [0.46, 0.60, 0.84, 0.14], sun: [0.98, 0.98, 1.00, 0.30], hemi: [0.94, 0.96, 1.00, 0.24], ground: [0.62, 0.64, 0.56, 0.20], water: [0.30, 0.48, 0.60, 0.36], far: 1.0, stars: 0.02, sunI: 1.04 },
    hawthorn: { fog: [0.40, 0.46, 0.36, 0.34], hor: [0.46, 0.48, 0.34, 0.42], top: [0.24, 0.30, 0.34, 0.26], sun: [0.96, 0.80, 0.52, 0.30], hemi: [0.62, 0.70, 0.56, 0.26], ground: [0.34, 0.30, 0.18, 0.30], water: [0.10, 0.26, 0.24, 0.40], far: 0.92, stars: 0.04, sunI: 0.96 },
    blackcastle: { fog: [0.62, 0.08, 0.06, 0.78], hor: [0.66, 0.10, 0.08, 0.80], top: [0.36, 0.08, 0.10, 0.62], sun: [1.00, 0.36, 0.24, 0.70], hemi: [0.92, 0.30, 0.24, 0.66], ground: [0.50, 0.12, 0.08, 0.60], water: [0.40, 0.10, 0.10, 0.50], far: 0.80, stars: 0.0, sunI: 1.0 },
    icewall:  { fog: [0.84, 0.95, 1.00, 0.55], hor: [0.82, 0.95, 1.00, 0.62], top: [0.40, 0.66, 0.92, 0.34], sun: [0.92, 0.98, 1.00, 0.40], hemi: [0.86, 0.96, 1.00, 0.40], ground: [0.80, 0.92, 1.00, 0.42], water: [0.30, 0.62, 0.78, 0.40], far: 1.0, stars: 0.20, sunI: 1.10 },
    deepspace:{ fog: [0.03, 0.04, 0.11, 0.70], hor: [0.04, 0.05, 0.14, 0.78], top: [0.01, 0.015, 0.06, 0.86], sun: [0.80, 0.86, 1.00, 0.30], hemi: [0.40, 0.46, 0.72, 0.30], ground: [0.20, 0.24, 0.40, 0.30], water: [0.06, 0.12, 0.30, 0.40], far: 1.0, stars: 1.0, sunI: 1.0 }
  };
  var KEYS = Object.keys(PAL);
  var BIOME_MOOD = { pine: 'pine', rowan: 'heather', juniper: 'juniper', oak: 'oak', blackthorn: 'emerald', yew: 'yew', alder: 'alder', birch: 'birch', hawthorn: 'hawthorn' };
  var PREVIEW_ALIAS = { blackskeletoncastle: 'blackcastle', black: 'blackcastle', redmist: 'blackcastle', crimson: 'blackcastle', oakwoods: 'oak', yewwoods: 'yew', ice: 'icewall', glacier: 'icewall', icewallrim: 'icewall', outer: 'deepspace', outeredge: 'deepspace', space: 'deepspace', stars: 'deepspace', highland: 'pine', highlandpine: 'pine', scotspine: 'pine', heathermoor: 'heather', peat: 'heather', junipermoor: 'juniper', emeraldglens: 'emerald', alderfens: 'alder', birchwoods: 'birch', hawthorndarkwoods: 'hawthorn', darkwoods: 'hawthorn' };

  /* ---------------- detection (≈5 Hz) ---------------- */
  var TGT = {}, CUR = {};
  for (var ki = 0; ki < KEYS.length; ki++) { TGT[KEYS[ki]] = 0; CUR[KEYS[ki]] = 0; }
  var previewKey = null, lastDetect = 0;

  function worldScale() {
    try { var w = (0, eval)('typeof W !== "undefined" ? W : 864'); if (typeof w === 'number' && w > 100) return w / 864; } catch (_) {}
    return 1;
  }
  function blackCastle() {
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i][0] === 'black') return cs[i];
      var G = W.__gb6;
      if (G && G.OS && G.OS.black && typeof G.OS.black.X === 'number') return ['black', G.OS.black.X, G.OS.black.Z];
      if (G && typeof G.blackC === 'function') { var b = G.blackC(); if (b) return ['black', b.x != null ? b.x : b[1], b.z != null ? b.z : b[2]]; }
      if (G && typeof G.castles === 'function') { var L = G.castles() || []; for (var j = 0; j < L.length; j++) if (L[j] && L[j][0] === 'black') return L[j]; }
      if (G && typeof G.site === 'function') { var st = G.site('black'); if (st && typeof st.x === 'number') return ['black', st.x, st.z]; }
    } catch (_) {}
    return null;
  }
  function wallDistance(x, z) {
    try {
      var K = W.__ukb;
      if (K && typeof K.X0 === 'number') return Math.min(x - K.X0, K.X1 - x, z - K.Z0, K.Z1 - z);
    } catch (_) {}
    return 1e9;
  }
  function groundSnow(x, z) {
    try {
      if (typeof g9top !== 'function' || typeof getB !== 'function') return 0;
      var xi = Math.floor(x), zi = Math.floor(z), y = g9top(xi, zi), b = getB(xi, y, zi);
      var sn = (typeof T !== 'undefined') ? T.SNOW : 255;
      return (b === sn || b === 255) ? 1 : 0;
    } catch (_) { return 0; }
  }
  function detect() {
    var t0 = performance.now();
    try {
      if (typeof P === 'undefined' || !P) return;
      var x = P.x, z = P.z, y = P.y;
      var bio = null;
      try { if (W.__bio && typeof W.__bio.at === 'function') bio = W.__bio.at(Math.floor(x), Math.floor(z)); } catch (_) {}
      U.biome = bio;
      var dl = 1; try { dl = typeof daylight === 'number' ? daylight : 1; } catch (_) {}
      U.day = +dl.toFixed(3);
      U.night = +clamp01((0.35 - dl) / 0.35).toFixed(3);
      var under = y < 18 ? 1 : 0;
      try { if (typeof caveK === 'number' && caveK > 0.55) under = 1; } catch (_) {}
      try { if (typeof DIM !== 'undefined' && DIM && DIM.cur) under = 1; } catch (_) {}
      try { if (typeof started !== 'undefined' && !started) under = 1; } catch (_) {}
      U.underground = under;
      var elev = y; U.elev = +elev.toFixed(1);
      var snow = groundSnow(x, z); U.snow = snow;

      for (var i = 0; i < KEYS.length; i++) TGT[KEYS[i]] = 0;
      var zone = 'none';
      if (!under) {
        var mood = BIOME_MOOD[bio] || null;
        if (mood) { TGT[mood] = 1; zone = mood; }
        // high / snowy ground reads as Snowdonia-style alpine
        var alpine = snow;   // snow-covered ground reads as Snowdonia-style alpine (player height alone is not elevation)
        if (alpine > 0.01) { TGT.snowdonia = Math.max(TGT.snowdonia, alpine); if (mood) TGT[mood] *= (1 - 0.7 * alpine); if (alpine > 0.5) zone = 'snowdonia'; }

        // Ice Wall rim and outer edge
        var wd = wallDistance(x, z); U.wallDist = wd > 1e8 ? null : +wd.toFixed(1);
        var scale = worldScale();
        var rim = 1 - smooth(30 * scale, 170 * scale, wd);
        var edge = 1 - smooth(0, 70 * scale, wd);
        U.rim = +rim.toFixed(3); U.edge = +edge.toFixed(3);
        if (rim > 0.01) { TGT.icewall = rim; for (var j = 0; j < KEYS.length; j++) { var kk = KEYS[j]; if (kk !== 'icewall' && kk !== 'deepspace' && kk !== 'blackcastle') TGT[kk] *= (1 - 0.85 * rim); } if (rim > 0.5) zone = 'icewall'; }
        if (edge > 0.01) { TGT.deepspace = edge; TGT.icewall *= (1 - 0.6 * edge); if (edge > 0.5) zone = 'deepspace'; }

        // Black Skeleton Castle zone: crimson mist exclusive to this zone (overrides everything else inside it)
        var bc = blackCastle(), ck = 0;
        if (bc) {
          var cd = Math.hypot(x - bc[1], z - bc[2]); U.castleDist = +cd.toFixed(1);
          var cs2 = worldScale();
          ck = 1 - smooth(62 * cs2, 112 * cs2, cd);
        } else U.castleDist = null;
        U.castle = +ck.toFixed(3);
        if (ck > 0.001) { for (var q = 0; q < KEYS.length; q++) if (KEYS[q] !== 'blackcastle') TGT[KEYS[q]] *= (1 - ck); TGT.blackcastle = ck; if (ck > 0.5) zone = 'blackcastle'; }
      } else { U.rim = 0; U.edge = 0; U.castle = 0; }

      if (previewKey) {
        for (var p = 0; p < KEYS.length; p++) TGT[KEYS[p]] = 0;
        TGT[previewKey] = 1; zone = previewKey;
      }
      U.zone = zone;
      var wts = {}; for (var r = 0; r < KEYS.length; r++) if (CUR[KEYS[r]] > 0.005) wts[KEYS[r]] = +CUR[KEYS[r]].toFixed(3);
      U.weights = wts;
      U.ticks++;
    } catch (e) { ERR('detect', e); }
    U.detectMs = +(performance.now() - t0).toFixed(3);
  }

  /* ---------------- grading ---------------- */
  var tmp = null, lastFrame = -1, lastNow = 0;
  var waterBase = null, waterApplied = null;
  function blendTargets() {
    // returns blended palette offsets weighted by CUR
    var acc = { fog: [0, 0, 0, 0], hor: [0, 0, 0, 0], top: [0, 0, 0, 0], sun: [0, 0, 0, 0], hemi: [0, 0, 0, 0], ground: [0, 0, 0, 0], water: [0, 0, 0, 0], far: 0, stars: 0, sunI: 0, sum: 0 };
    for (var i = 0; i < KEYS.length; i++) {
      var w = CUR[KEYS[i]]; if (w <= 0.002) continue;
      var p = PAL[KEYS[i]]; acc.sum += w;
      var parts = ['fog', 'hor', 'top', 'sun', 'hemi', 'ground', 'water'];
      for (var j = 0; j < parts.length; j++) { var n = parts[j], a = p[n]; acc[n][0] += a[0] * w; acc[n][1] += a[1] * w; acc[n][2] += a[2] * w; acc[n][3] += a[3] * w; }
      acc.far += (p.far - 1) * w; acc.stars += p.stars * w; acc.sunI += (p.sunI - 1) * w;
    }
    if (acc.sum > 1) { var s = 1 / acc.sum; var parts2 = ['fog', 'hor', 'top', 'sun', 'hemi', 'ground', 'water']; for (var m = 0; m < parts2.length; m++) { var q = acc[parts2[m]]; q[0] *= s; q[1] *= s; q[2] *= s; q[3] *= s; } acc.far *= s; acc.stars *= s; acc.sunI *= s; }
    return acc;
  }
  function mixC(c, t, k) { if (!c || k <= 0.001) return; c.r += (t[0] - c.r) * k; c.g += (t[1] - c.g) * k; c.b += (t[2] - c.b) * k; }

  function grade(now) {
    var dt = lastNow ? Math.min(0.5, (now - lastNow) / 1000) : 0.016; lastNow = now;
    var rate = previewKey ? 6 : 1.6;
    var any = 0;
    for (var i = 0; i < KEYS.length; i++) { var k = KEYS[i]; CUR[k] += (TGT[k] - CUR[k]) * Math.min(1, dt * rate); if (CUR[k] < 0.002 && TGT[k] === 0) CUR[k] = 0; any += CUR[k]; }
    // restore water base when nothing to grade
    if (any <= 0.002) { restoreWater(); return; }
    var A = blendTargets();
    var dl = U.day, night = U.night;
    var dayK = 1 - 0.45 * night;          // keep nights readable silver-blue: gentler grading at night
    try {
      if (scene.fog && scene.fog.color) {
        var fk = A.fog[3] * (CUR.blackcastle > 0.01 ? 1 : dayK);
        mixC(scene.fog.color, A.fog, Math.min(0.9, fk));
        if (scene.background && scene.background.isColor) scene.background.copy(scene.fog.color);
        if (A.far < -0.001 && scene.fog.far) { var f = 1 + Math.max(-0.25, A.far); scene.fog.far *= f; scene.fog.near *= (1 + (f - 1) * 0.5); }
      }
    } catch (e) { ERR('fog', e); }
    try {
      if (typeof skyUniforms !== 'undefined' && skyUniforms) {
        if (skyUniforms.hor && skyUniforms.hor.value) mixC(skyUniforms.hor.value, A.hor, Math.min(0.9, A.hor[3]));
        if (skyUniforms.top && skyUniforms.top.value) mixC(skyUniforms.top.value, A.top, Math.min(0.92, A.top[3] * (CUR.deepspace > 0.01 ? 1 : dayK)));
        if (skyUniforms.sunCol && skyUniforms.sunCol.value) mixC(skyUniforms.sunCol.value, A.sun, A.sun[3] * 0.6 * dayK);
      }
    } catch (e) { ERR('sky', e); }
    try {
      if (typeof sunL !== 'undefined' && sunL) {
        mixC(sunL.color, A.sun, Math.min(0.85, A.sun[3]) * dayK);
        if (A.sunI) sunL.intensity *= 1 + A.sunI * dayK;
      }
      if (typeof hemi !== 'undefined' && hemi) {
        mixC(hemi.color, A.hemi, Math.min(0.8, A.hemi[3]) * (1 - 0.3 * night));
        if (hemi.groundColor) mixC(hemi.groundColor, A.ground, Math.min(0.8, A.ground[3]) * (1 - 0.3 * night));
      }
    } catch (e) { ERR('lights', e); }
    gradeWater(A);
    gradeStars(A, now, night);
    U.applies++;
  }
  function restoreWater() {
    try {
      if (waterBase && typeof waterMat !== 'undefined' && waterMat && waterMat.color && waterApplied && waterMat.color.getHex() === waterApplied) waterMat.color.copy(waterBase);
    } catch (_) {}
    waterApplied = null;
  }
  function gradeWater(A) {
    try {
      if (typeof waterMat === 'undefined' || !waterMat || !waterMat.color) return;
      if (!waterBase) waterBase = new THREE.Color();
      var c = waterMat.color;
      if (!(waterApplied !== null && c.getHex() === waterApplied)) waterBase.copy(c);
      c.copy(waterBase);
      mixC(c, A.water, Math.min(0.7, A.water[3]) * (1 - 0.35 * U.night));
      waterApplied = c.getHex();
    } catch (e) { ERR('water', e); }
  }
  var starBaseSize = null;
  function gradeStars(A, now, night) {
    try {
      if (typeof stars === 'undefined' || !stars || !stars.material) return;
      var m = stars.material;
      var boost = A.stars;
      if (boost <= 0.002) return;
      // deep-space edge: stars come out strongly; elsewhere only a faint crisp boost at night
      var ds = CUR.deepspace;
      var want = ds > 0.01 ? Math.max(m.opacity, (0.55 + 0.45 * night) * ds) : m.opacity;
      if (ds <= 0.01) want = Math.min(1, m.opacity + 0.25 * boost * night);
      var tw = 1 + 0.08 * Math.sin(now * 0.004) * Math.max(ds, night);
      m.opacity = Math.min(1, want * tw);
      if (ds > 0.01) { if (starBaseSize === null) starBaseSize = m.size; m.size = starBaseSize * (1 + 0.6 * ds); if (!stars.visible && m.opacity > 0.02) stars.visible = true; }
      else if (starBaseSize !== null && m.size !== starBaseSize) m.size = starBaseSize;
    } catch (e) { ERR('stars', e); }
  }

  /* ---------------- hooks ---------------- */
  function hookRender() {
    if (U.hooked || !ready()) return;
    var prev = renderer.render;
    renderer.render = function (sc, cam) {
      var main = false;
      try { main = sc === scene; } catch (_) {}
      if (main && !isOff()) {
        try {
          var fr = renderer.info && renderer.info.render ? renderer.info.render.frame : -2;
          if (fr !== lastFrame) {
            lastFrame = fr; U.frames++;
            var now = performance.now();
            if (now - lastDetect > 1000) detect();
            grade(now);
          }
        } catch (e) { ERR('frame', e); }
      }
      return prev.apply(this, arguments);
    };
    U.hooked = 1;
  }
  function boot() {
    if (isOff()) { U.on = 0; U.off = 1; restoreWater(); return; }
    if (!ready()) return;
    try { hookRender(); } catch (e) { ERR('boot', e); }
  }
  var iv = setInterval(function () {
    try {
      if (isOff()) { U.on = 0; U.off = 1; restoreWater(); clearInterval(iv); return; }
      if (!U.hooked) boot();
      var _now = performance.now();
      if (U.hooked && _now - lastDetect < 900) return;
      lastDetect = _now;
      detect();
    } catch (e) { ERR('tick', e); }
  }, 200);
  boot();

  /* ---------------- QA helpers ---------------- */
  U.previewMood = function (name) {
    if (name == null || name === '' || name === 'off' || name === 'auto') { previewKey = null; U.preview = null; detect(); return U.zone; }
    var k = String(name).toLowerCase().replace(/[^a-z]/g, '');
    k = PAL[k] ? k : PREVIEW_ALIAS[k];
    if (!k) return null;
    previewKey = k; U.preview = k; detect();
    for (var i = 0; i < KEYS.length; i++) CUR[KEYS[i]] = TGT[KEYS[i]];
    return k;
  };
  U.clearPreview = function () { return U.previewMood(null); };
  U.previewBlackCastle = function () { return U.previewMood('blackcastle'); };
  U.previewOak = function () { return U.previewMood('oak'); };
  U.previewYew = function () { return U.previewMood('yew'); };
  U.previewIceWall = function () { return U.previewMood('icewall'); };
  U.previewDeepSpace = function () { return U.previewMood('deepspace'); };
  U.moods = KEYS.slice();
  U.detect = detect;
  U.state = function () {
    detect();
    var o = { biome: U.biome, zone: U.zone, preview: U.preview, weights: {}, rim: U.rim, edge: U.edge, castle: U.castle, castleDist: U.castleDist, wallDist: U.wallDist, elev: U.elev, snow: U.snow, underground: U.underground, day: U.day, night: U.night, err: U.err, applies: U.applies, ticks: U.ticks, detectMs: U.detectMs };
    for (var i = 0; i < KEYS.length; i++) o.weights[KEYS[i]] = +CUR[KEYS[i]].toFixed(3);
    try { o.fog = scene.fog.color.getHexString(); o.fogFar = +scene.fog.far.toFixed(1); o.skyTop = skyUniforms.top.value.getHexString(); o.skyHor = skyUniforms.hor.value.getHexString(); o.water = waterMat.color.getHexString(); o.stars = +stars.material.opacity.toFixed(3); o.calls = renderer.info.render.calls; } catch (_) {}
    return o;
  };
})();
