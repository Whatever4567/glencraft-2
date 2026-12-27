
/* ===================== GLX-WORLD336 (Visualz): Round 3 World Immersion Visual Pass.
   1) Whole-world Highland lighting pillars, pure uniform tuning once per frame at the end of updateSky (0 draw calls):
      rich golden-hour sunset (warm amber/copper sun key, twilight violet-slate sky bounce, warm horizon bloom),
      crisp silver-blue moonlight at night, warm #ff9b42 cave torch bounce, brooding slate storm skies.
   2) Sunlit foliage translucency + gentle Highland breeze on PLANT_MATS (grass, ferns, thistles, wildflowers) and on
      leafy/grass terrain layers of the shared terrain material window.__TA.mat.
   3) Shoreline wet-rock / damp-earth band near the water surface + extra storm damp contrast on outdoor terrain
      (castle STONEBRICK / MOSSYBRICK / BRICK layers excluded by texture layer).
   4) Cloud rim-lighting polish: warm golden-hour sun-lit rims, cool slate undersides, storm slate tops.
   Loch water is NOT touched: glx-vis326 + water1450 already own the loch reflection, depth colour and shoreline foam.
   Complements glx-vis322 / glx-vis326: chains after their hooks, never replaces them.
   Cost: 0 extra draw calls, 0 extra render passes, 0 extra textures, 0 CSS overlays, 0 scene.traverse.
   Off switch: ?noWorld336=1, window.__noWorld336 = true, localStorage.glen_world336 = 'off'. ===================== */
(function glxWorld336(WIN) {
  'use strict';
  var U = WIN.__glxWorld336 = {on: 0, off: 0, err: null, sky: 0, cloud: 0, plants: 0, ta: 0, leafy: 0, frames: 0, ver: 'GLX-WORLD336'};
  var ERR = function (w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); };
  try {
    var off = !!WIN.__noWorld336;
    try { if (/[?&]noWorld336=1\b/.test(location.search)) off = true; } catch (_) {}
    try { if (localStorage.getItem('glen_world336') === 'off') off = true; } catch (_) {}
    if (off) { U.off = 1; return; }
    if (typeof THREE === 'undefined') { U.err = 'missing THREE'; return; }
    U.on = 1;

    var UNI = {
      uW336Sun:   {value: new THREE.Vector3(0.4, 0.85, 0.35)},
      uW336Time:  {value: 0},
      uW336Wind:  {value: 0.25},
      uW336Day:   {value: 1},
      uW336Dusk:  {value: 0},
      uW336Night: {value: 0},
      uW336Storm: {value: 0},
      uW336Wet:   {value: 0},
      uW336Cave:  {value: 0},
      uW336Sea:   {value: 31},
      uW336Gate:  {value: 1},
      uW336StormK:{value: 1},
      uW336LeafL: {value: [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1]},
      uW336CastL: {value: [-1, -1, -1, -1, -1, -1, -1, -1]}
    };
    U.u = UNI;
    var isOff = function () { return !!WIN.__noWorld336; };
    var G_SAFE = 'float w336Safe(float x) { return max(x, 1e-6); }\n';

    /* ================= 1) lighting pillars: uniform tuning at end of updateSky ================= */
    /* Street View 1.2.336 reference pack calibration (real open-licence Scottish photos):
       Loch of Quoys sunset: sun core #f8cf71, horizon glow #e09f3f / #c5863a, ridge shadow #2b1808;
       Smoo Cave: torch #ff9b42, damp cave rock #5d553e / #25241f, cool cave-mouth daylight;
       Ben Nevis storm: cloud deck #494854, steel-blue breaks #8e9bb4 / #a8b2c6;
       Old Man of Storr: Highland sky #87bdf7, distant crag silhouette #3e4428. */
    var C_SUNCORE = new THREE.Color(0xf8cf71), C_HZ_GOLD = new THREE.Color(0xe09f3f), C_HZ_COPPER = new THREE.Color(0xc5863a),
        C_RIDGE = new THREE.Color(0x2b1808), C_TWI_TOP = new THREE.Color(0x4a4668), C_SILVER = new THREE.Color(0xc6d6f5), C_MSKY = new THREE.Color(0x6f86c4),
        C_MGND = new THREE.Color(0x1e2430), C_TORCH = new THREE.Color(0xff9b42), C_CAVE_ROCK = new THREE.Color(0x5d553e),
        C_CAVE_DARK = new THREE.Color(0x25241f), C_MOUTH = new THREE.Color(0xbfd0dc),
        C_STORM_DECK = new THREE.Color(0x494854), C_STORM_STEEL = new THREE.Color(0x8e9bb4), C_STORM_PALE = new THREE.Color(0xa8b2c6),
        C_HSKY = new THREE.Color(0x87bdf7);
    function tuneLights() {
      try {
        if (isOff()) { UNI.uW336Gate.value = 0; return; }
        var dim = (typeof DIM !== 'undefined' && DIM && DIM.cur) ? 1 : 0;
        UNI.uW336Gate.value = dim ? 0 : 1;
        if (dim) return;
        var p = (typeof dayClock === 'number' && typeof CYCLE === 'number') ? dayClock / CYCLE : 0.25;
        var sy = Math.sin(p * Math.PI * 2);
        var dl = typeof daylight === 'number' ? daylight : 1;
        var cave = Math.max(typeof caveL === 'number' ? caveL : 0, typeof caveK === 'number' ? caveK : 0);
        var wd = (typeof weather !== 'undefined' && weather && weather.dark) || 0;
        var ws = WIN.__weatherState;
        var storm = wd;
        if (ws && typeof ws.intensity === 'number' && (ws.type === 'rain' || ws.type === 'storm')) storm = Math.max(storm, ws.intensity * (ws.type === 'storm' ? 1 : 0.7));
        storm = Math.min(1, storm) * (1 - cave);
        var clear = (1 - cave) * (1 - wd * 0.75);
        var isDay = sy > -0.05;
        var gh = Math.max(0, 1 - Math.abs(sy - 0.06) * 3.2) * clear * (isDay ? 1 : 0.4);
        var twi = Math.max(0, 1 - Math.abs(sy + 0.10) * 4.0) * clear;
        var night = Math.max(0, Math.min(1, (-sy - 0.05) * 3.0)) * (1 - cave) * (1 - wd * 0.8);

        if (typeof sunL !== 'undefined' && sunL) {
          if (isDay && gh > 0.01) {
            sunL.color.lerp(C_SUNCORE, 0.34 * gh);
            sunL.color.lerp(C_HZ_GOLD, 0.22 * gh * gh);
          } else if (!isDay && night > 0.01) {
            sunL.color.lerp(C_SILVER, 0.55 * night);
            sunL.intensity *= 1 + 0.10 * night;
          }
        }
        if (typeof hemi !== 'undefined' && hemi) {
          var gk = Math.max(gh, twi);
          if (gk > 0.01) {
            hemi.color.lerp(C_HZ_COPPER, 0.16 * gk);
            if (hemi.groundColor) hemi.groundColor.lerp(C_RIDGE, 0.30 * gk);
          }
          if (night > 0.01) {
            hemi.color.lerp(C_MSKY, 0.35 * night);
            if (hemi.groundColor) hemi.groundColor.lerp(C_MGND, 0.30 * night);
          }
          if (cave > 0.35) {
            var ck = Math.min(1, (cave - 0.35) / 0.5);
            hemi.color.lerp(C_TORCH, 0.14 * ck);
            if (hemi.groundColor) hemi.groundColor.lerp(C_CAVE_DARK, 0.24 * ck);
          } else if (cave > 0.04) {
            hemi.color.lerp(C_MOUTH, 0.18 * (1 - Math.abs(cave - 0.2) / 0.2) * (0.35 + 0.65 * dl));
          }
          if (storm > 0.3) hemi.color.lerp(C_STORM_STEEL, 0.26 * (storm - 0.3) / 0.7);
        }
        if (typeof skyUniforms !== 'undefined' && skyUniforms) {
          var hb = Math.max(gh, twi * 0.8);
          if (hb > 0.01 && skyUniforms.hor) skyUniforms.hor.value.lerp(C_HZ_GOLD, 0.36 * hb);
          if (twi > 0.01 && skyUniforms.top) skyUniforms.top.value.lerp(C_TWI_TOP, 0.22 * twi);
          var dayClear = clear * Math.max(0, Math.min(1, dl)) * (1 - Math.min(1, Math.max(gh, twi))) * (1 - night) * (1 - Math.min(1, storm));
          if (dayClear > 0.01) {
            if (skyUniforms.top) skyUniforms.top.value.lerp(C_HSKY, 0.30 * dayClear);
            if (skyUniforms.hor) skyUniforms.hor.value.lerp(C_HSKY, 0.10 * dayClear);
          }
          if (storm > 0.3) {
            var sk = (storm - 0.3) / 0.7;
            if (skyUniforms.top) skyUniforms.top.value.lerp(C_STORM_DECK, 0.42 * sk);
            if (skyUniforms.hor) skyUniforms.hor.value.lerp(C_STORM_PALE, 0.30 * sk);
          }
        }
        if (typeof scene !== 'undefined' && scene && scene.fog && scene.fog.color) {
          var fb = Math.max(gh, twi * 0.7);
          if (fb > 0.01) scene.fog.color.lerp(C_HZ_COPPER, 0.22 * fb);
          if (storm > 0.3) scene.fog.color.lerp(C_STORM_PALE, 0.22 * (storm - 0.3) / 0.7);
          if (cave > 0.35 && scene.fog) scene.fog.color.lerp(C_CAVE_ROCK, 0.10 * Math.min(1, (cave - 0.35) / 0.5));
          if (scene.background && scene.background.copy) scene.background.copy(scene.fog.color);
        }
        if (typeof cloudMat !== 'undefined' && cloudMat) {
          if (storm > 0.3) cloudMat.color.lerp(C_STORM_STEEL, 0.30 * (storm - 0.3) / 0.7);
          else if (gh > 0.01) cloudMat.color.lerp(C_HZ_COPPER, 0.16 * gh);
        }

        if (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.sunDir) {
          var sd = skyUniforms.sunDir.value;
          if (sd && sd.lengthSq() > 1e-6) { UNI.uW336Sun.value.copy(sd); UNI.uW336Sun.value.multiplyScalar(1 / Math.sqrt(sd.lengthSq())); }
        }
        UNI.uW336Day.value = dl * (1 - cave);
        UNI.uW336Dusk.value = Math.max(gh, twi * 0.6);
        UNI.uW336Night.value = night;
        UNI.uW336Storm.value = storm;
        var wet = (WIN.__wetU && typeof WIN.__wetU.value === 'number') ? WIN.__wetU.value : wd;
        UNI.uW336Wet.value = Math.max(0, Math.min(1, wet)) * (1 - cave);
        UNI.uW336Cave.value = Math.min(1, cave);
        UNI.uW336Sea.value = (typeof WIN.__seaNow === 'function') ? WIN.__seaNow() : (typeof SEA === 'number' ? SEA : 31);
        var wind = 0.25;
        if (ws && typeof ws.wind === 'number') wind = 0.2 + 0.8 * Math.max(0, Math.min(1, ws.wind));
        wind = Math.max(wind, 0.25 + 0.75 * storm);
        UNI.uW336Wind.value = wind;
        UNI.uW336Time.value = (performance.now() * 0.001) % 3600;
        var v326 = WIN.__glxVis326;
        UNI.uW336StormK.value = (v326 && v326.ta) ? 0 : 1;
        U.frames++;
      } catch (e) { ERR('tune', e); }
    }
    try {
      if (typeof updateSky === 'function' && !updateSky.__w336) {
        var us0 = updateSky;
        var usw = function () { var r = us0.apply(this, arguments); tuneLights(); return r; };
        usw.__w336 = 1;
        updateSky = usw;
        try { WIN.updateSky = usw; } catch (_) {}
      }
    } catch (e) { ERR('wrapSky', e); }

    /* ================= 2) sky dome: golden horizon bloom, twilight band, silver moon glow ================= */
    function patchSky() {
      try {
        if (typeof skyDome === 'undefined' || !skyDome || !skyDome.material || skyDome.material.userData.__w336) return;
        var m = skyDome.material, fs = m.fragmentShader || '';
        var anchor = 'gl_FragColor = vec4(c * (1.0 - dark), 1.0);';
        if (fs.indexOf(anchor) < 0 || fs.indexOf('uW336Dusk') >= 0) return;
        var decl = 'uniform float uW336Day;\nuniform float uW336Dusk;\nuniform float uW336Night;\nuniform float uW336Storm;\nuniform float uW336Gate;\n' + G_SAFE;
        var body = [
          'if (uW336Gate > 0.5) {',
          '  vec3 wD = vDir * inversesqrt(w336Safe(dot(vDir, vDir)));',
          '  vec3 wS = sunDir * inversesqrt(w336Safe(dot(sunDir, sunDir)));',
          '  float wHor = 1.0 - smoothstep(0.0, 0.32, abs(wD.y));',
          '  float wToSun = max(dot(vec3(wD.x, 0.0, wD.z), vec3(wS.x, 0.0, wS.z)), 0.0);',
          '  float wTs2 = wToSun * wToSun; float wTs4 = wTs2 * wTs2;',
          '  float wUp = smoothstep(-0.02, 0.25, wD.y);',
          '  float wTs8 = wTs4 * wTs4;',
          '  c += vec3(0.878, 0.624, 0.247) * wHor * 0.12 * uW336Dusk * (1.0 - dark);',
          '  c += vec3(0.773, 0.525, 0.227) * wHor * wTs4 * 0.22 * uW336Dusk * (1.0 - dark);',
          '  c += vec3(0.973, 0.812, 0.443) * wHor * wTs8 * 0.30 * uW336Dusk * (1.0 - dark);',
          '  float wLow = 1.0 - smoothstep(-0.22, 0.03, wD.y);',
          '  c = mix(c, vec3(0.169, 0.094, 0.031), wLow * uW336Dusk * 0.42 * (1.0 - dark));',
          '  c = mix(c, c * vec3(0.88, 0.86, 1.02), uW336Dusk * wUp * 0.28 * (1.0 - dark));',
          '  float wClearD = uW336Day * (1.0 - uW336Storm) * (1.0 - uW336Dusk) * (1.0 - uW336Night);',
          '  c = mix(c, vec3(0.529, 0.741, 0.969), wClearD * (0.10 + 0.16 * wUp) * (1.0 - dark));',
          '  float wMoon = max(dot(wD, -wS), 0.0);',
          '  float wM2 = wMoon * wMoon; float wM4 = wM2 * wM2; float wM8 = wM4 * wM4; float wM16 = wM8 * wM8;',
          '  c += vec3(0.62, 0.70, 0.92) * (wM16 * wM4 * 0.22 + wM4 * 0.05) * uW336Night * (1.0 - uW336Storm) * (1.0 - dark);',
          '  vec3 wStormSky = mix(vec3(0.659, 0.698, 0.776), vec3(0.286, 0.282, 0.329), smoothstep(-0.02, 0.55, wD.y));',
          '  wStormSky = mix(wStormSky, vec3(0.557, 0.608, 0.706), wHor * 0.35);',
          '  c = mix(c, mix(c, wStormSky, 0.62), uW336Storm * 0.70 * (1.0 - dark));',
          '}'
        ].join('\n');
        m.fragmentShader = decl + fs.replace(anchor, body + '\n  ' + anchor);
        Object.assign(m.uniforms, UNI);
        m.userData.__w336 = 1;
        m.needsUpdate = true;
        U.sky = 1;
      } catch (e) { ERR('sky', e); }
    }

    function chain(m, tag, edit) {
      if (!m || !m.userData || m.userData[tag]) return false;
      var prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        if (typeof prev === 'function' && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(this, sh, r);
        try { edit(sh); } catch (e) { ERR(tag, e); }
      };
      m.customProgramCacheKey = function () { var k = ''; try { k = prevKey ? String(prevKey.call(this)) : ''; } catch (_) {} return k + '|' + tag; };
      m.userData[tag] = 1;
      m.needsUpdate = true;
      return true;
    }
    var W_POS = [
      '{ vec4 w336P = vec4(transformed, 1.0);',
      '#ifdef USE_INSTANCING',
      '  w336P = instanceMatrix * w336P;',
      '#endif',
      '  vW336W = (modelMatrix * w336P).xyz; }'
    ].join('\n');

    /* ================= 3) clouds: sun-lit rims, slate undersides ================= */
    function patchClouds() {
      try {
        if (typeof cloudMat === 'undefined' || !cloudMat) return;
        chain(cloudMat, '__w336c', function (sh) {
          if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <tonemapping_fragment>') < 0 || sh.vertexShader.indexOf('#include <project_vertex>') < 0) return;
          sh.vertexShader = 'varying vec3 vW336W;\nvarying vec3 vW336N;\n' + sh.vertexShader
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + W_POS)
            .replace('#include <project_vertex>', 'vW336N = mat3(modelMatrix) * objectNormal; vW336N *= inversesqrt(max(dot(vW336N, vW336N), 1e-8));\n#include <project_vertex>');
          sh.fragmentShader = 'varying vec3 vW336W;\nvarying vec3 vW336N;\nuniform vec3 uW336Sun;\nuniform float uW336Day;\nuniform float uW336Dusk;\nuniform float uW336Night;\nuniform float uW336Storm;\nuniform float uW336Gate;\n' + G_SAFE + sh.fragmentShader.replace('#include <tonemapping_fragment>', [
            'if (uW336Gate > 0.5) {',
            '  vec3 wN = vW336N * inversesqrt(w336Safe(dot(vW336N, vW336N)));',
            '  vec3 wVv = cameraPosition - vW336W;',
            '  vec3 wV = wVv * inversesqrt(w336Safe(dot(wVv, wVv)));',
            '  float wRim = 1.0 - abs(dot(wN, wV)); wRim = wRim * wRim;',
            '  float wLit = max(dot(wN, uW336Sun), 0.0);',
            '  float wUnder = smoothstep(0.1, 0.9, -wN.y);',
            '  vec3 wRimCol = mix(vec3(1.0, 0.91, 0.77), vec3(0.973, 0.812, 0.443), uW336Dusk);',
            '  gl_FragColor.rgb += wRimCol * wRim * (0.10 + 0.55 * wLit) * (0.35 + 0.65 * uW336Dusk) * uW336Day * (1.0 - 0.7 * uW336Storm);',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.773, 0.690, 0.560) + vec3(0.03, 0.022, 0.012), wUnder * 0.45 * uW336Dusk);',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.60, 0.66, 0.78) + vec3(0.02, 0.025, 0.035), wUnder * 0.55 * (0.4 + 0.6 * uW336Day) * (1.0 - uW336Dusk));',
            '  vec3 wStormC = mix(vec3(0.659, 0.698, 0.776), vec3(0.557, 0.608, 0.706), wUnder);',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(gl_FragColor.rgb, wStormC, 0.55), uW336Storm * (0.45 + 0.25 * wUnder));',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(gl_FragColor.rgb, vec3(0.286, 0.282, 0.329), 0.45), uW336Storm * wUnder * 0.35);',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.62, 0.70, 0.92) + vec3(0.01, 0.014, 0.03), uW336Night * 0.6);',
            '}',
            '#include <tonemapping_fragment>'
          ].join('\n'));
          Object.assign(sh.uniforms, UNI);
          U.cloud++;
        });
      } catch (e) { ERR('clouds', e); }
    }

    /* ================= 4) plants: backlit chlorophyll translucency + gentle breeze ================= */
    function patchPlants() {
      try {
        if (typeof PLANT_MATS === 'undefined') return;
        for (var k in PLANT_MATS) {
          var m = PLANT_MATS[k];
          if (!m || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) continue;
          chain(m, '__w336p', function (sh) {
            if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <tonemapping_fragment>') < 0) return;
            var sway = [
              '#include <begin_vertex>',
              W_POS,
              '{ float wTop = smoothstep(0.05, 0.9, position.y);',
              '  float wPh = vW336W.x * 0.55 + vW336W.z * 0.37;',
              '  float wSw = sin(uW336Time * (1.3 + 1.4 * uW336Wind) + wPh) + 0.5 * sin(uW336Time * 2.9 + wPh * 2.3);',
              '  float wAmp = (0.018 + 0.05 * uW336Wind) * wTop * wTop * uW336Gate;',
              '  transformed.x += wSw * wAmp; transformed.z += wSw * wAmp * 0.6; }'
            ].join('\n');
            sh.vertexShader = 'varying vec3 vW336W;\nuniform float uW336Time;\nuniform float uW336Wind;\nuniform float uW336Gate;\n' + sh.vertexShader.replace('#include <begin_vertex>', sway);
            sh.fragmentShader = 'varying vec3 vW336W;\nuniform vec3 uW336Sun;\nuniform float uW336Day;\nuniform float uW336Dusk;\nuniform float uW336Storm;\nuniform float uW336Gate;\n' + G_SAFE + sh.fragmentShader.replace('#include <tonemapping_fragment>', [
              'if (uW336Gate > 0.5) {',
              '  vec3 wVv = vW336W - cameraPosition;',
              '  vec3 wV = wVv * inversesqrt(w336Safe(dot(wVv, wVv)));',
              '  float wBack = max(dot(wV, uW336Sun), 0.0);',
              '  float wB2 = wBack * wBack; float wB4 = wB2 * wB2;',
              '  float wLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
              '  vec3 wGlow = mix(vec3(0.62, 0.86, 0.30), vec3(0.95, 0.78, 0.36), uW336Dusk);',
              '  gl_FragColor.rgb += wGlow * wLum * (0.55 * wB2 + 0.65 * wB4) * uW336Day * (1.0 - 0.6 * uW336Storm);',
              '}',
              '#include <tonemapping_fragment>'
            ].join('\n'));
            Object.assign(sh.uniforms, UNI);
            U.plants++;
          });
        }
      } catch (e) { ERR('plants', e); }
    }

    /* ================= 5) shared terrain material ================= */
    var NLEAF = 16, NCAST = 8;
    function refreshLayers() {
      try {
        var TA = WIN.__TA;
        if (!TA || typeof TA.layers !== 'function' || typeof T === 'undefined') return;
        var leaf = UNI.uW336LeafL.value, cast = UNI.uW336CastL.value, li = 0, ci = 0, i, L;
        leaf.fill(-1); cast.fill(-1);
        var put = function (arr, ids, max) { for (var q = 0; q < ids.length; q++) { var v = ids[q]; if (v >= 0 && arr.indexOf(v) < 0) { var s = arr.indexOf(-1); if (s >= 0 && s < max) arr[s] = v; } } };
        if (typeof LEAFY !== 'undefined') for (i = 0; i < LEAFY.length; i++) if (LEAFY[i]) { L = TA.layers(i); if (L) put(leaf, L, NLEAF); }
        if (T.GRASS !== undefined) { L = TA.layers(T.GRASS); if (L) put(leaf, [L[2]], NLEAF); }
        var cb = [T.STONEBRICK, T.MOSSYBRICK, T.BRICK];
        for (i = 0; i < cb.length; i++) if (cb[i] !== undefined) { L = TA.layers(cb[i]); if (L) put(cast, L, NCAST); }
        U.leafy = leaf.filter(function (x) { return x >= 0; }).length;
        U.castle = cast.filter(function (x) { return x >= 0; }).length;
      } catch (e) { ERR('layers', e); }
    }
    function patchTA() {
      try {
        var m = WIN.__TA && WIN.__TA.mat;
        if (!m || m.userData.__w336ta) return;
        var vs = m.vertexShader || '', fs = m.fragmentShader || '';
        var OUTL = /gl_FragColor = vec4\(t\.rgb \* \([^;]*;/.exec(fs);
        if (vs.indexOf('#include <begin_vertex>') < 0 || !OUTL || vs.indexOf('attribute float lay;') < 0 || vs.indexOf('wetE') < 0) { U.taSkip = 1; return; }
        var leafCmp = [], castCmp = [], i;
        for (i = 0; i < NLEAF; i++) leafCmp.push('(1.0 - step(0.5, abs(vUvL.z - uW336LeafL[' + i + '])))');
        for (i = 0; i < NCAST; i++) castCmp.push('(1.0 - step(0.5, abs(vUvL.z - uW336CastL[' + i + '])))');
        vs = 'varying vec3 vW336W;\nvarying float vW336WetE;\nvarying float vW336LitB;\n' + vs.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n vW336W = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vW336WetE = wetE;\n vW336LitB = litB;');
        var body = [
          '{',
          '  if (uW336Gate > 0.5) {',
          '    vec3 wVv = vW336W - cameraPosition;',
          '    vec3 wV = wVv * inversesqrt(w336Safe(dot(wVv, wVv)));',
          '    float wDist = length(wVv);',
          '    float wLeaf = min(1.0, ' + leafCmp.join(' + ') + ');',
          '    float wCast = min(1.0, ' + castCmp.join(' + ') + ');',
          '    float wSky = smoothstep(0.2, 0.8, vW336WetE);',
          '    float wBack = max(dot(wV, uW336Sun), 0.0);',
          '    float wB2 = wBack * wBack; float wB4 = wB2 * wB2;',
          '    float wLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
          '    vec3 wGlow = mix(vec3(0.60, 0.84, 0.30), vec3(0.95, 0.78, 0.36), uW336Dusk);',
          '    gl_FragColor.rgb += wGlow * wLum * (0.45 * wB2 + 0.55 * wB4) * wLeaf * uW336Day * (1.0 - 0.6 * uW336Storm);',
          '    float wShim = sin(uW336Time * (1.4 + 1.6 * uW336Wind) + vW336W.x * 0.6 + vW336W.z * 0.45);',
          '    gl_FragColor.rgb *= 1.0 + wShim * (0.025 + 0.03 * uW336Wind) * wLeaf * (1.0 - smoothstep(24.0, 60.0, wDist));',
          '    float wH = vW336W.y - uW336Sea;',
          '    float wBand = smoothstep(-0.6, 0.05, wH) * (1.0 - smoothstep(0.55, 1.45, wH)) * (1.0 - wLeaf) * (1.0 - wCast);',
          '    float wGraze = 1.0 - abs(wV.y); wGraze = wGraze * wGraze;',
          '    gl_FragColor.rgb *= 1.0 - 0.20 * wBand;',
          '    gl_FragColor.rgb += mix(vec3(0.529, 0.741, 0.969), vec3(0.878, 0.624, 0.247), uW336Dusk) * wBand * wGraze * 0.16 * (0.25 + 0.75 * uW336Day) * (1.0 - 0.5 * uW336Storm);',
          '    float wDamp = uW336Wet * uW336StormK * wSky * (1.0 - wCast);',
          '    gl_FragColor.rgb *= 1.0 - 0.10 * wDamp;',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.80, 0.86, 0.94) + vec3(0.035, 0.042, 0.05), wDamp * (0.25 + 0.45 * wGraze));',
          '    float wTorch = smoothstep(0.05, 0.8, vW336LitB) * uW336Cave;',
          '    gl_FragColor.rgb += vec3(1.0, 0.608, 0.259) * wLum * wTorch * 0.26;',
          '    float wUnlit = uW336Cave * (1.0 - wTorch) * (1.0 - wCast);',
          '    vec3 wRock = mix(vec3(0.145, 0.141, 0.122), vec3(0.365, 0.333, 0.243), clamp(wLum * 1.8, 0.0, 1.0));',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(gl_FragColor.rgb, wRock, 0.40), wUnlit * 0.55);',
          '    float wMouth = uW336Cave * (1.0 - uW336Cave) * 4.0 * wSky * (1.0 - wTorch) * (1.0 - wCast);',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.84, 0.91, 1.04), wMouth * 0.32);',
          '    float wFar = smoothstep(46.0, 130.0, wDist) * (1.0 - wCast) * (1.0 - uW336Cave);',
          '    float wFarDay = uW336Day * (1.0 - uW336Storm) * (1.0 - uW336Dusk);',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(gl_FragColor.rgb, vec3(0.243, 0.267, 0.157), 0.42), wFar * wFarDay * 0.55);',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.529, 0.741, 0.969), wFar * wFarDay * 0.14);',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(gl_FragColor.rgb, vec3(0.169, 0.094, 0.031), 0.38), wFar * uW336Dusk * (1.0 - uW336Cave) * 0.50);',
          '  }',
          '}'
        ].join('\n');
        fs = 'varying vec3 vW336W;\nvarying float vW336WetE;\nvarying float vW336LitB;\nuniform vec3 uW336Sun;\nuniform float uW336Time;\nuniform float uW336Wind;\n' +
          'uniform float uW336Day;\nuniform float uW336Dusk;\nuniform float uW336Storm;\nuniform float uW336Wet;\nuniform float uW336Cave;\nuniform float uW336Sea;\n' +
          'uniform float uW336Gate;\nuniform float uW336StormK;\nuniform float uW336LeafL[' + NLEAF + '];\nuniform float uW336CastL[' + NCAST + '];\n' + G_SAFE + fs;
        fs = fs.replace(OUTL[0], function () { return OUTL[0] + '\n' + body; });
        m.vertexShader = vs;
        m.fragmentShader = fs;
        Object.assign(m.uniforms, UNI);
        m.userData.__w336ta = 1;
        m.needsUpdate = true;
        U.ta = 1;
        refreshLayers();
      } catch (e) { ERR('ta', e); }
    }

    function installAll() {
      if (isOff()) return;
      patchSky(); patchClouds(); patchPlants(); patchTA(); refreshLayers();
    }
    installAll();
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      installAll();
      if (tries > 20 || (U.sky && U.ta && U.plants)) clearInterval(iv);
    }, 500);
    setInterval(function () { if (!isOff()) { if (!U.ta) patchTA(); refreshLayers(); } }, 3000);
  } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
