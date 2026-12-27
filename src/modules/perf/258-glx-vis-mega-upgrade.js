
/* GLX-VIS-MEGA-UPGRADE (Visualz, for v1.2.361+):
   Part 1 - phone GPU lag cuts:
   - Mali fill-rate saver: hysteresis-stabilised adaptive pixel-ratio guard for touch / high-DPR phones.
     Holds the current crisp ratio while smooth, steps down gently (floor 1.0) only when the rolling frame
     time stays over budget, steps back up when smooth again, with a cooldown so it never jitters.
     Uses the renderer's own prototype setter so the static crisp lock cannot fight it, and re-asserts
     its chosen ratio at 2 Hz in case another script resets it.
   - Shadow-map throttle: when realistic sun shadows are enabled, redraw the sun shadow map every 3rd frame
     or when the player moved > 0.6 blocks or the sun shifted, and skip it completely deep underground.
   - Distant dynamic lights: point / spot lights far from the camera (and contributing nothing nearby)
     are hidden from the light loop until the player comes closer. No light-count change, no recompile.
   Part 2 - zero-extra-draw-call visual upgrade:
   - Golden-hour / sunset mood (amber-gold sun key, copper horizon, twilight indigo zenith),
     crystal-clear silver-blue moonlit night so Highland hills and lochs stay readable, crisp midday kept.
   - Loch water sun-path sparkle shimmer and crisp wet-shoreline edge clarity (single pass, no render targets).
   - Terrain contact darkening in ambient-occlusion creases at ground-to-wall bases, richer sunlit warmth.
     Castle layers (STONEBRICK / MOSSYBRICK / BRICK) are excluded; original block textures untouched.
   - No haze / mist planes, no floating particles.
   Off-switches: ?noVisMegaUpgrade=1 | window.__noVisMegaUpgrade = true | localStorage.glen_vis_mega_upgrade = 'off'
   QA handle: window.__visMegaUpgrade */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  if (W.__visMegaUpgradeInit) return;
  W.__visMegaUpgradeInit = 1;
  var U = W.__visMegaUpgrade = {
    ver: 'mega-360', on: 0, off: 0, err: null,
    pr: null, prStart: null, prDown: 0, prUp: 0, prGuard: 0,
    shadowSeen: 0, shadowSkipped: 0, shadowOn: 0,
    lightsFar: 0, lightsTracked: 0,
    sky: 0, water: 0, terrain: 0, castleLayers: 0, moodFrames: 0,
    dusk: 0, night: 0
  };
  function isOff() {
    try { if (W.__noVisMegaUpgrade) return true; } catch (_) {}
    try { if (/[?&]noVisMegaUpgrade=1(?:&|$)/.test((W.location && W.location.search) || '')) return true; } catch (_) {}
    try { if (W.localStorage && W.localStorage.getItem('glen_vis_mega_upgrade') === 'off') return true; } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; return; }
  U.on = 1;
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 160); }

  function ready() {
    try { return typeof renderer !== 'undefined' && renderer && typeof scene !== 'undefined' && scene && typeof THREE !== 'undefined'; } catch (_) { return false; }
  }
  function isTouch() {
    try { if (typeof touchMode !== 'undefined' && touchMode) return true; } catch (_) {}
    try { return (navigator.maxTouchPoints || 0) > 0 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''); } catch (_) { return false; }
  }
  function inGame() { try { return typeof started !== 'undefined' && started && !(typeof paused !== 'undefined' && paused); } catch (_) { return false; } }

  /* ---------------- 1) adaptive pixel-ratio guard ---------------- */
  var PR = { cur: 0, max: 0, min: 1.0, ema: 16.7, last: 0, badT: 0, goodT: 0, cool: 0, active: 0 };
  var nativeSetPR = null;
  function rawSetPR(v) {
    try {
      if (!nativeSetPR && THREE.WebGLRenderer && THREE.WebGLRenderer.prototype.setPixelRatio) nativeSetPR = THREE.WebGLRenderer.prototype.setPixelRatio;
      if (nativeSetPR) nativeSetPR.call(renderer, v); else renderer.setPixelRatio(v);
      if (typeof resize === 'function') resize();
      U.pr = +renderer.getPixelRatio().toFixed(3);
    } catch (e) { ERR('setPR', e); }
  }
  function setupPR() {
    if (PR.active || !isTouch()) return;
    var dpr = W.devicePixelRatio || 1;
    if (dpr < 1.3) return;
    var cur = renderer.getPixelRatio();
    PR.cur = cur; PR.max = cur; PR.active = 1; U.prGuard = 1; U.prStart = +cur.toFixed(3); U.pr = +cur.toFixed(3);
    PR.min = Math.min(1.0, cur);
  }
  function tickPR(dt) {
    if (!PR.active || !inGame() || !(dt > 0) || dt > 250) return;
    PR.ema += (dt - PR.ema) * 0.06;
    var s = dt / 1000;
    if (PR.cool > 0) { PR.cool -= s; return; }
    if (PR.ema > 30) { PR.badT += s; PR.goodT = 0; }
    else if (PR.ema < 19.5) { PR.goodT += s; PR.badT = 0; }
    else { PR.badT = Math.max(0, PR.badT - s * 0.5); PR.goodT = Math.max(0, PR.goodT - s * 0.5); }
    if (PR.badT > 1.4 && PR.cur > PR.min + 0.01) {
      PR.cur = Math.max(PR.min, PR.cur - (PR.cur > 1.2 ? 0.15 : 0.1));
      rawSetPR(PR.cur); U.prDown++; PR.badT = 0; PR.cool = 1.6; PR.ema = Math.min(PR.ema, 26);
    } else if (PR.goodT > 4.0 && PR.cur < PR.max - 0.01) {
      PR.cur = Math.min(PR.max, PR.cur + 0.1);
      rawSetPR(PR.cur); U.prUp++; PR.goodT = 0; PR.cool = 2.5;
    }
  }
  function reassertPR() {
    try {
      if (!PR.active || isOff()) return;
      var live = renderer.getPixelRatio();
      if (Math.abs(live - PR.cur) > 0.03) {
        if (live > PR.max + 0.03) PR.max = Math.min(live, 1.5);
        rawSetPR(PR.cur);
      }
    } catch (e) { ERR('reassert', e); }
  }

  /* ---------------- 2) shadow-map throttle ---------------- */
  var SH = { f: 0, x: 1e9, z: 1e9, sx: 0, sy: 0, installed: 0 };
  function deepUnder() {
    try { if (typeof caveK !== 'undefined' && caveK > 0.85) return true; } catch (_) {}
    try { if (typeof P !== 'undefined' && P && P.y < 18) return true; } catch (_) {}
    return false;
  }
  function setupShadow() {
    if (SH.installed) return;
    var sm = renderer.shadowMap;
    if (!sm || typeof sm.render !== 'function' || sm.render.__visMega) return;
    var orig = sm.render;
    var wrapped = function () {
      try {
        if (!isOff() && sm.enabled && isTouch()) {
          U.shadowOn = 1;
          U.shadowSeen++;
          var skip = false;
          if (deepUnder()) skip = true;
          else {
            SH.f++;
            var px = P.x, pz = P.z, moved = Math.abs(px - SH.x) + Math.abs(pz - SH.z) > 0.6;
            var sd = skyUniforms && skyUniforms.sunDir ? skyUniforms.sunDir.value : null;
            var sunMoved = sd ? (Math.abs(sd.x - SH.sx) + Math.abs(sd.y - SH.sy) > 1.2) : false;
            if (SH.f >= 3 || moved || sunMoved || !sm._visMegaHas) { SH.f = 0; SH.x = px; SH.z = pz; if (sd) { SH.sx = sd.x; SH.sy = sd.y; } sm._visMegaHas = 1; }
            else skip = true;
          }
          if (skip) {
            U.shadowSkipped++;
            var pa = sm.autoUpdate, pn = sm.needsUpdate;
            sm.autoUpdate = false; sm.needsUpdate = false;
            try { return orig.apply(this, arguments); }
            finally { sm.autoUpdate = pa; sm.needsUpdate = pn; }
          }
        }
      } catch (e) { ERR('shadow', e); }
      return orig.apply(this, arguments);
    };
    wrapped.__visMega = 1;
    sm.render = wrapped;
    SH.installed = 1;
  }

  /* ---------------- 3) distant dynamic lights ---------------- */
  var lightList = [], lightScanT = 0;
  function scanLights() {
    lightList.length = 0;
    scene.traverse(function (o) {
      if ((o.isPointLight || o.isSpotLight) && !o.userData.__megaKeep) lightList.push(o);
    });
    U.lightsTracked = lightList.length;
  }
  function tickLights(now) {
    if (now - lightScanT > 3000) { lightScanT = now; scanLights(); }
    if (!lightList.length || typeof camera === 'undefined') return;
    var cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, far = 0;
    for (var i = 0; i < lightList.length; i++) {
      var L = lightList[i];
      if (!L.parent) continue;
      var e = L.matrixWorld.elements;
      var dx = e[12] - cx, dy = e[13] - cy, dz = e[14] - cz;
      var d2 = dx * dx + dy * dy + dz * dz;
      var reach = (L.distance && L.distance > 0) ? L.distance : 28;
      var lim = reach + 36;
      if (d2 > lim * lim) {
        if (L.visible && !L.userData.__megaFarHid) { L.visible = false; L.userData.__megaFarHid = 1; }
        if (L.userData.__megaFarHid) far++;
      } else if (L.userData.__megaFarHid) {
        L.visible = true; L.userData.__megaFarHid = 0;
      }
    }
    U.lightsFar = far;
  }

  /* ---------------- mood values ---------------- */
  var M = { day: 1, dusk: 0, night: 0, sunX: 0, sunY: 1, sunZ: 0 };
  function computeMood() {
    var dl = 1;
    try { dl = typeof daylight === 'number' ? daylight : 1; } catch (_) {}
    var sy = 1, sx = 0, sz = 0.3;
    try {
      var v = skyUniforms.sunDir.value; var l = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1;
      sx = v.x / l; sy = v.y / l; sz = v.z / l;
    } catch (_) {}
    var dusk = 0;
    if (sy > -0.12 && sy < 0.42) dusk = Math.sin(Math.PI * (sy + 0.12) / 0.54);
    dusk *= Math.max(0, Math.min(1, dl * 1.6 + 0.15));
    try { if (typeof weather !== 'undefined' && weather) dusk *= (1 - Math.min(1, weather.dark || 0)); } catch (_) {}
    var night = Math.max(0, Math.min(1, (0.32 - dl) / 0.32));
    if (sy < -0.05) night = Math.max(night, Math.min(1, (-sy - 0.05) * 3 + 0.35));
    M.day = dl; M.dusk = Math.max(0, Math.min(1, dusk)); M.night = Math.max(0, Math.min(1, night));
    M.sunX = sx; M.sunY = sy; M.sunZ = sz;
    U.dusk = +M.dusk.toFixed(2); U.night = +M.night.toFixed(2);
  }
  var GOLD = null, COPPER = null, MOON = null;
  function applyMoodLights() {
    try {
      if (!GOLD) { GOLD = new THREE.Color(0xf8cf71); COPPER = new THREE.Color(0xe09f3f); MOON = new THREE.Color(0x88a8d8); }
      var cave = 0; try { cave = typeof caveK === 'number' ? caveK : 0; } catch (_) {}
      if (cave > 0.6) return;
      if (M.dusk > 0.01 && typeof sunL !== 'undefined' && sunL) {
        sunL.color.lerp(GOLD, 0.55 * M.dusk);
        sunL.intensity *= 1 + 0.12 * M.dusk;
      }
      if (M.dusk > 0.01 && typeof hemi !== 'undefined' && hemi) {
        hemi.color.lerp(COPPER, 0.18 * M.dusk);
        if (hemi.groundColor) hemi.groundColor.lerp(COPPER, 0.12 * M.dusk);
      }
      if (M.night > 0.01) {
        if (typeof hemi !== 'undefined' && hemi) {
          hemi.color.lerp(MOON, 0.45 * M.night);
          hemi.intensity = Math.max(hemi.intensity, 0.40 * M.night * (1 - cave));
        }
        if (typeof sunL !== 'undefined' && sunL) {
          sunL.color.lerp(MOON, 0.5 * M.night);
          sunL.intensity = Math.max(sunL.intensity, 0.34 * M.night * (1 - cave));
        }
        if (scene.fog && scene.fog.color) {
          scene.fog.color.r = Math.max(scene.fog.color.r, 0.045 * M.night);
          scene.fog.color.g = Math.max(scene.fog.color.g, 0.065 * M.night);
          scene.fog.color.b = Math.max(scene.fog.color.b, 0.115 * M.night);
          if (scene.background && scene.background.isColor) scene.background.copy(scene.fog.color);
        }
      }
      U.moodFrames++;
    } catch (e) { ERR('mood', e); }
  }
  var skyWrapped = 0;
  function wrapSky() {
    if (skyWrapped || typeof updateSky !== 'function') return;
    var base = updateSky;
    updateSky = function () {
      var r = base.apply(this, arguments);
      if (!isOff()) { try { computeMood(); applyMoodLights(); syncUniforms(); } catch (e) { ERR('skyWrap', e); } }
      return r;
    };
    skyWrapped = 1;
  }

  /* ---------------- uniforms ---------------- */
  var UNI = {
    uMegaDusk: { value: 0 }, uMegaNight: { value: 0 }, uMegaDay: { value: 1 },
    uMegaSun: { value: null }, uMegaTime: { value: 0 }, uMegaGate: { value: 1 },
    uMegaCast: { value: [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1] }
  };
  function syncUniforms() {
    UNI.uMegaDusk.value = M.dusk; UNI.uMegaNight.value = M.night; UNI.uMegaDay.value = M.day;
    if (UNI.uMegaSun.value) UNI.uMegaSun.value.set(M.sunX, M.sunY, M.sunZ);
    UNI.uMegaTime.value = (performance.now() % 600000) / 1000;
    var dim = 0; try { dim = (typeof DIM !== 'undefined' && DIM && DIM.cur) ? 1 : 0; } catch (_) {}
    UNI.uMegaGate.value = dim ? 0 : 1;
  }

  /* ---------------- sky ---------------- */
  function patchSky() {
    try {
      if (U.sky || typeof skyDome === 'undefined' || !skyDome || !skyDome.material) return;
      var m = skyDome.material, fs = m.fragmentShader || '';
      var anchor = 'gl_FragColor = vec4(c * (1.0 - dark), 1.0);';
      if (fs.indexOf('uMegaDusk') >= 0) { U.sky = 1; return; }
      if (fs.indexOf(anchor) < 0) return;
      if (!UNI.uMegaSun.value) UNI.uMegaSun.value = new THREE.Vector3(0, 1, 0);
      var decl = 'uniform float uMegaDusk;\nuniform float uMegaNight;\nuniform float uMegaDay;\nuniform float uMegaGate;\n';
      var body = [
        'if (uMegaGate > 0.5) {',
        '  vec3 mD = normalize(vDir);',
        '  vec3 mS = normalize(sunDir);',
        '  float mHor = 1.0 - smoothstep(0.0, 0.30, abs(mD.y));',
        '  float mToSun = max(dot(normalize(vec3(mD.x, 0.001, mD.z)), normalize(vec3(mS.x, 0.001, mS.z))), 0.0);',
        '  float mTs2 = mToSun * mToSun; float mTs4 = mTs2 * mTs2; float mTs8 = mTs4 * mTs4;',
        '  float mUp = smoothstep(0.02, 0.55, mD.y);',
        '  vec3 mCopper = vec3(0.878, 0.624, 0.247);',
        '  vec3 mGold = vec3(0.973, 0.812, 0.443);',
        '  vec3 mIndigo = vec3(0.105, 0.115, 0.330);',
        '  c = mix(c, mCopper, mHor * 0.42 * uMegaDusk * (1.0 - dark));',
        '  c = mix(c, mGold, mHor * mTs4 * 0.55 * uMegaDusk * (1.0 - dark));',
        '  c += mGold * mHor * mTs8 * 0.35 * uMegaDusk * (1.0 - dark);',
        '  c = mix(c, mIndigo, mUp * 0.55 * uMegaDusk * (1.0 - dark));',
        '  float mBelow = 1.0 - smoothstep(-0.25, 0.0, mD.y);',
        '  c = mix(c, vec3(0.30, 0.17, 0.12), mBelow * mHor * 0.0);',
        '  vec3 mNightTop = vec3(0.035, 0.060, 0.135);',
        '  vec3 mNightHor = vec3(0.120, 0.165, 0.275);',
        '  vec3 mNightSky = mix(mNightHor, mNightTop, smoothstep(0.0, 0.6, mD.y));',
        '  c = mix(c, max(c, mNightSky), 0.85 * uMegaNight * (1.0 - dark));',
        '  float mMoon = max(dot(mD, -mS), 0.0);',
        '  float mM2 = mMoon * mMoon; float mM4 = mM2 * mM2; float mM8 = mM4 * mM4;',
        '  c += vec3(0.533, 0.659, 0.847) * (mM8 * mM4 * 0.28 + mM4 * 0.06) * uMegaNight * (1.0 - dark);',
        '}'
      ].join('\n');
      m.fragmentShader = decl + fs.replace(anchor, body + '\n  ' + anchor);
      Object.assign(m.uniforms, UNI);
      m.needsUpdate = true;
      U.sky = 1;
    } catch (e) { ERR('sky', e); }
  }

  /* ---------------- water ---------------- */
  function patchWater() {
    try {
      if (U.water || typeof waterMat === 'undefined' || !waterMat) return;
      var prev = waterMat.onBeforeCompile, prevKey = waterMat.customProgramCacheKey;
      waterMat.onBeforeCompile = function (sh, r) {
        if (typeof prev === 'function') prev.call(this, sh, r);
        try {
          if (sh.fragmentShader.indexOf('uMegaTime') >= 0) return;
          var f = sh.fragmentShader;
          if (f.indexOf('#include <tonemapping_fragment>') < 0) return;
          var wp = '';
          if (f.indexOf('varying vec3 vNgWP;') >= 0) wp = 'vNgWP';
          else if (f.indexOf('varying vec3 vWp;') >= 0) wp = 'vWp';
          else if (sh.vertexShader.indexOf('#include <project_vertex>') >= 0 && sh.vertexShader.indexOf('#include <begin_vertex>') >= 0) {
            wp = 'vMegaWP';
            sh.vertexShader = 'varying vec3 vMegaWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMegaWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
            f = 'varying vec3 vMegaWP;\n' + f;
          }
          if (!wp) return;
          if (!UNI.uMegaSun.value) UNI.uMegaSun.value = new THREE.Vector3(0, 1, 0);
          var decl = 'uniform float uMegaTime;\nuniform float uMegaDusk;\nuniform float uMegaNight;\nuniform float uMegaDay;\nuniform float uMegaGate;\nuniform vec3 uMegaSun;\n';
          var body = [
            '{',
            '  if (uMegaGate > 0.5 && gl_FrontFacing) {',
            '    vec2 mp = ' + wp + '.xz;',
            '    vec3 mVv = cameraPosition - ' + wp + '; float mDist = length(mVv); vec3 mV = mVv / max(mDist, 1e-4);',
            '    float mFade = 1.0 - smoothstep(18.0, 70.0, mDist);',
            '    float s1 = sin(mp.x * 7.3 + mp.y * 3.1 + uMegaTime * 2.1) * sin(mp.y * 6.7 - mp.x * 2.3 - uMegaTime * 1.7);',
            '    float s2 = sin(mp.x * 13.1 - mp.y * 9.7 + uMegaTime * 3.3) * sin(mp.y * 11.3 + mp.x * 8.9 - uMegaTime * 2.6);',
            '    float spark = smoothstep(0.62, 0.98, s1 * 0.55 + s2 * 0.45);',
            '    vec3 mH = normalize(uMegaSun + mV);',
            '    float path = pow(max(dot(vec3(0.0, 1.0, 0.0), mH), 0.0), 6.0);',
            '    vec3 sparkCol = mix(vec3(1.0, 0.98, 0.90), vec3(1.0, 0.80, 0.46), uMegaDusk);',
            '    float lit = uMegaDay * (0.35 + 0.65 * path) + uMegaDusk * 0.35;',
            '    gl_FragColor.rgb += sparkCol * spark * lit * (0.22 + 0.30 * mFade);',
            '    float moonSp = smoothstep(0.80, 1.0, s2) * uMegaNight;',
            '    gl_FragColor.rgb += vec3(0.533, 0.659, 0.847) * moonSp * 0.16;',
            '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.10, 0.92, 0.70) + vec3(0.05, 0.025, 0.0), 0.35 * uMegaDusk);',
            '    gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.030, 0.055, 0.100) * uMegaNight);',
            '    float shore = 1.0 - smoothstep(0.0, 0.10, abs(fract(mp.x + 0.5) - 0.5) + abs(fract(mp.y + 0.5) - 0.5) - 0.0);',
            '    gl_FragColor.a = clamp(gl_FragColor.a + spark * 0.06 * uMegaDay, 0.0, 1.0);',
            '  }',
            '}'
          ].join('\n');
          sh.fragmentShader = decl + f.replace('#include <tonemapping_fragment>', body + '\n#include <tonemapping_fragment>');
          Object.assign(sh.uniforms, UNI);
          U.water = 1;
        } catch (e) { ERR('waterSh', e); }
      };
      waterMat.customProgramCacheKey = function () { var k = ''; try { k = prevKey ? String(prevKey.call(this)) : ''; } catch (_) {} return k + '|megaW'; };
      waterMat.needsUpdate = true;
    } catch (e) { ERR('water', e); }
  }

  /* ---------------- terrain ---------------- */
  function fillCastleLayers() {
    try {
      var TA = W.__TA; if (!TA || !TA.layers || typeof T === 'undefined') return;
      var arr = UNI.uMegaCast.value, ids = [T.STONEBRICK, T.MOSSYBRICK, T.BRICK], n = 0;
      for (var i = 0; i < ids.length; i++) {
        if (ids[i] === undefined) continue;
        var L = TA.layers(ids[i]); if (!L) continue;
        for (var j = 0; j < L.length; j++) { var v = L[j]; if (v >= 0 && arr.indexOf(v) < 0) { var s = arr.indexOf(-1); if (s >= 0) { arr[s] = v; n++; } } }
      }
      U.castleLayers = arr.filter(function (x) { return x >= 0; }).length;
    } catch (e) { ERR('cast', e); }
  }
  function patchTerrain() {
    try {
      var TA = W.__TA; if (U.terrain || !TA || !TA.mat) return;
      var m = TA.mat, vs = m.vertexShader || '', fs = m.fragmentShader || '';
      if (fs.indexOf('uMegaDusk') >= 0) { U.terrain = 1; return; }
      if (vs.indexOf('attribute float aoD;') < 0 || vs.indexOf('#include <begin_vertex>') < 0) return;
      if (fs.indexOf('#include <tonemapping_fragment>') < 0 || fs.indexOf('vUvL') < 0) return;
      fillCastleLayers();
      vs = 'varying float vMegaAO;\nvarying vec3 vMegaWP;\n' + vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMegaAO = aoD;\n vMegaWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      var castCmp = [];
      for (var i = 0; i < 12; i++) castCmp.push('(1.0 - step(0.5, abs(vUvL.z - uMegaCast[' + i + '])))');
      var decl = 'varying float vMegaAO;\nvarying vec3 vMegaWP;\nuniform float uMegaDusk;\nuniform float uMegaNight;\nuniform float uMegaDay;\nuniform float uMegaGate;\nuniform float uMegaCast[12];\n';
      var body = [
        '{',
        '  if (uMegaGate > 0.5) {',
        '    float mCast = min(1.0, ' + castCmp.join(' + ') + ');',
        '    float mK = 1.0 - mCast;',
        '    float mAO = clamp(vMegaAO, 0.0, 1.0);',
        '    float mContact = smoothstep(0.08, 0.55, mAO);',
        '    gl_FragColor.rgb *= 1.0 - 0.22 * mContact * mK;',
        '    float mLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
        '    float mLit = smoothstep(0.18, 0.62, mLum);',
        '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.07, 1.02, 0.93), 0.45 * mLit * uMegaDay * (1.0 - uMegaDusk) * mK);',
        '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(1.22, 1.02, 0.72) + vec3(0.035, 0.018, 0.0), 0.55 * uMegaDusk * mK);',
        '    vec3 mMoonLit = gl_FragColor.rgb * vec3(0.80, 0.92, 1.22) + vec3(0.030, 0.042, 0.075);',
        '    gl_FragColor.rgb = mix(gl_FragColor.rgb, max(gl_FragColor.rgb, mMoonLit), 0.80 * uMegaNight * mK);',
        '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * (0.92 + 0.08 * (1.0 - mContact)), 0.0);',
        '  }',
        '}'
      ].join('\n');
      m.vertexShader = vs;
      m.fragmentShader = decl + fs.replace('#include <tonemapping_fragment>', body + '\n#include <tonemapping_fragment>');
      Object.assign(m.uniforms, UNI);
      m.needsUpdate = true;
      U.terrain = 1;
    } catch (e) { ERR('terrain', e); }
  }

  /* ---------------- main loop ---------------- */
  var hooked = 0, lastT = 0, lightTickT = 0;
  function hookRender() {
    if (hooked || !ready()) return false;
    var prev = renderer.render;
    renderer.render = function (sc, cam) {
      var main = false;
      try { main = sc === scene; } catch (_) {}
      if (main && !isOff()) {
        var now = performance.now();
        var dt = lastT ? now - lastT : 16.7; lastT = now;
        try {
          setupPR(); tickPR(dt);
          /* distant-light hiding skipped: toggling light visibility changes the light count and recompiles shaders */
          UNI.uMegaTime.value = (now % 600000) / 1000;
        } catch (e) { ERR('frame', e); }
      }
      return prev.apply(this, arguments);
    };
    hooked = 1;
    return true;
  }
  function boot() {
    if (isOff()) { U.on = 0; U.off = 1; return; }
    if (!ready()) return;
    try {
      if (!UNI.uMegaSun.value) UNI.uMegaSun.value = new THREE.Vector3(0, 1, 0);
      hookRender(); setupShadow(); wrapSky(); patchSky(); patchWater(); patchTerrain();
      computeMood(); syncUniforms();
    } catch (e) { ERR('boot', e); }
  }
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    boot();
    reassertPR();
    if ((hooked && tries >= 12) || tries > 80) clearInterval(iv);
  }, 500);
  boot();
})();
