
/* ===================== GLX-VIS-NEXTGEN-351 (Visualz): Scottish Shaderpack Realism Pass =====================
   Purely additive (+N / -0, inserted right before </html>). Original block textures & castles 100% untouched.
   Zero haze/mist layers, zero floating particles, zero CSS blend/blur overlays, zero extra render targets,
   0 extra draw calls, 0 extra textures, 0 per-frame JS allocations, 0 full scene.traverse per frame.
   5 Pillars:
     1) Terrain & Block Sculpted Depth (window.__TA.mat): Mikkelsen dFdx/dFdy luminance micro-relief (0 extra lookups),
        warm Highland sun key + cool Scottish sky shadow fill (never crushes dark banks to black), subtle AO crevice depth.
        Castle brick layers (STONEBRICK / MOSSYBRICK / BRICK) 100% excluded by texture layer.
     2) Living 3D Foliage & Canopy Subsurface Glow (PLANT_MATS + leafy terrain layers): sunlit backlit translucency
        on 3D ferns, thistles, shrubs, and tree canopies + silky GPU vertex breeze sway with rooted stems (y > 0.05).
     3) Next-Gen Scottish Loch Water (waterMat single-pass onBeforeCompile): crisp Fresnel sky reflection, sparkling
        golden sun-path specular glint across capillary ripples, rich Highland loch shallow-to-deep slate-teal clarity.
     4) First-Person Held Item Lighting Polish (vm333_gripR / vm333_gripL): grounds over-exposed held blocks/chests
        to match the sculpted 1P leather arm without touching any @Animations pivots.
     5) Atmospheric Scottish Sky, Natural Sun Corona & Deep-Cave Warm Torch Mood (P.y < -6, outside TARDIS):
        richer Highland cerulean zenith-to-horizon curve, crisp optical sun corona (no haze/fog planes), and warm
        flickering #ff9b42 torch bounce against cool damp Smoo-Cave slate underground.
   Off-switches: ?noVisNextGen351=1 | window.__noVisNextGen351 = true | localStorage.glen_vis_nextgen_351 = 'off'
   QA handle: window.__visNextGen351 ===================== */
(function glxVisNextGen351(W) {
  'use strict';
  if (W.__visNextGen351Init) return;
  W.__visNextGen351Init = 1;

  var U = W.__visNextGen351 = {
    ver: 'GLX-VIS-NEXTGEN-351',
    on: 0, off: 0, err: null,
    ta: 0, plants: 0, water: 0, sky: 0, held: 0,
    leafy: 0, castle: 0, frames: 0
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && (e.message || e)) || 'unknown').slice(0, 220);
  };

  function isOff() {
    if (W.__noVisNextGen351) return true;
    try { if (/[?&]noVisNextGen351=1(?:&|$)/i.test(String(W.location && W.location.search || ''))) return true; } catch (_) {}
    try { if (localStorage.getItem('glen_vis_nextgen_351') === 'off') return true; } catch (_) {}
    return false;
  }

  if (isOff()) { U.off = 1; return; }
  if (typeof THREE === 'undefined') { U.err = 'missing THREE'; return; }
  U.on = 1;

  var NLEAF = 16, NCAST = 8;
  var leafArr = new Float32Array(NLEAF).fill(-1);
  var castArr = new Float32Array(NCAST).fill(-1);

  var UNI = {
    uNg351Sun:    { value: new THREE.Vector3(0.42, 0.84, 0.34) },
    uNg351SunCol: { value: new THREE.Color(1.0, 0.95, 0.84) },
    uNg351SkyTop: { value: new THREE.Color(0.28, 0.54, 0.88) },
    uNg351SkyHor: { value: new THREE.Color(0.76, 0.86, 0.95) },
    uNg351Day:    { value: 1.0 },
    uNg351Dusk:   { value: 0.0 },
    uNg351Storm:  { value: 0.0 },
    uNg351Cave:   { value: 0.0 },
    uNg351Time:   { value: 0.0 },
    uNg351Wind:   { value: 0.35 },
    uNg351Sea:    { value: 41.0 },
    uNg351Gate:   { value: 1.0 },
    uNg351LeafL:  { value: leafArr },
    uNg351CastL:  { value: castArr }
  };

  var G_HELPER = 'float ng351Safe(float x) { return max(x, 1e-6); }\n';

  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }

  function chainObc(m, tag, edit) {
    if (!m || !m.userData || m.userData[tag]) return false;
    var prev = m.onBeforeCompile;
    var prevKey = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      if (typeof prev === 'function' && prev !== THREE.Material.prototype.onBeforeCompile) {
        prev.call(this, sh, r);
      }
      try { edit(sh); } catch (e) { ERR(tag, e); }
    };
    m.customProgramCacheKey = function () {
      var k = '';
      try { k = prevKey ? String(prevKey.call(this)) : ''; } catch (_) {}
      return k + '|' + tag;
    };
    m.userData[tag] = 1;
    m.needsUpdate = true;
    return true;
  }

  /* ---- Refresh leafy & castle texture array layer indices ---- */
  function refreshLayers() {
    try {
      var TA = W.__TA;
      if (!TA || typeof TA.layers !== 'function' || typeof T === 'undefined') return;
      leafArr.fill(-1);
      castArr.fill(-1);
      var put = function (arr, ids, max) {
        for (var q = 0; q < ids.length; q++) {
          var v = ids[q];
          if (v >= 0 && arr.indexOf(v) < 0) {
            var s = arr.indexOf(-1);
            if (s >= 0 && s < max) arr[s] = v;
          }
        }
      };
      var i, L;
      if (typeof LEAFY !== 'undefined') {
        for (i = 0; i < LEAFY.length; i++) {
          if (LEAFY[i]) { L = TA.layers(i); if (L) put(leafArr, L, NLEAF); }
        }
      }
      if (T.GRASS !== undefined) {
        L = TA.layers(T.GRASS);
        if (L) put(leafArr, [L[2]], NLEAF);
      }
      var cb = [T.STONEBRICK, T.MOSSYBRICK, T.BRICK];
      for (i = 0; i < cb.length; i++) {
        if (cb[i] !== undefined) { L = TA.layers(cb[i]); if (L) put(castArr, L, NCAST); }
      }
      var lc = 0, cc = 0;
      for (i = 0; i < NLEAF; i++) if (leafArr[i] >= 0) lc++;
      for (i = 0; i < NCAST; i++) if (castArr[i] >= 0) cc++;
      U.leafy = lc;
      U.castle = cc;
    } catch (e) { ERR('layers', e); }
  }

  /* ---- 1) Terrain & Block Sculpted Depth + Canopy Subsurface + Cave Torch Mood ---- */
  function patchTA() {
    try {
      var m = W.__TA && W.__TA.mat;
      if (!m || !m.userData || m.userData.__visNG351) return;
      var vs = m.vertexShader || '', fs = m.fragmentShader || '';
      if (vs.indexOf('#include <begin_vertex>') < 0 || fs.indexOf('#include <tonemapping_fragment>') < 0) return;
      if (vs.indexOf('attribute float aoD;') < 0 || vs.indexOf('attribute float wetE;') < 0) return;

      var leafCmp = [], castCmp = [], i;
      for (i = 0; i < NLEAF; i++) leafCmp.push('(1.0 - step(0.5, abs(vUvL.z - uNg351LeafL[' + i + '])))');
      for (i = 0; i < NCAST; i++) castCmp.push('(1.0 - step(0.5, abs(vUvL.z - uNg351CastL[' + i + '])))');

      vs = [
        'varying vec3 vNg351W;',
        'varying vec3 vNg351N;',
        'varying float vNg351Ao;',
        'varying float vNg351Sky;',
        'varying float vNg351Bl;',
        ''
      ].join('\n') + vs.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '  vNg351W = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        '  vNg351N = normalize(mat3(modelMatrix) * normal);',
        '  vNg351Ao = aoD;',
        '  vNg351Sky = max(wetE, litS);',
        '  vNg351Bl = litB;'
      ].join('\n'));

      var fDecl = [
        'varying vec3 vNg351W;',
        'varying vec3 vNg351N;',
        'varying float vNg351Ao;',
        'varying float vNg351Sky;',
        'varying float vNg351Bl;',
        'uniform vec3 uNg351Sun;',
        'uniform vec3 uNg351SunCol;',
        'uniform vec3 uNg351SkyTop;',
        'uniform vec3 uNg351SkyHor;',
        'uniform float uNg351Day;',
        'uniform float uNg351Dusk;',
        'uniform float uNg351Storm;',
        'uniform float uNg351Cave;',
        'uniform float uNg351Time;',
        'uniform float uNg351Gate;',
        'uniform float uNg351LeafL[' + NLEAF + '];',
        'uniform float uNg351CastL[' + NCAST + '];',
        G_HELPER
      ].join('\n');

      var fBody = [
        '{',
        '  if (uNg351Gate > 0.5) {',
        '    float ngCast = min(1.0, ' + castCmp.join(' + ') + ');',
        '    if (ngCast < 0.5) {',
        '      float ngLeaf = min(1.0, ' + leafCmp.join(' + ') + ');',
        '      vec3 ngN = vNg351N * inversesqrt(ng351Safe(dot(vNg351N, vNg351N)));',
        '      vec3 ngToCam = cameraPosition - vNg351W;',
        '      float ngDist = length(ngToCam);',
        '      vec3 ngV = ngToCam * inversesqrt(ng351Safe(dot(ngToCam, ngToCam)));',
        '      float ngSky = smoothstep(0.15, 0.85, vNg351Sky);',
        '      float ngOut = (1.0 - uNg351Cave) * (1.0 - 0.55 * uNg351Storm);',
        '      float ngLum = dot(t.rgb, vec3(0.299, 0.587, 0.114));',
        '      // 1a) Mikkelsen screen-space luminance micro-relief (0 extra texture lookups)',
        '      float ngNear = 1.0 - smoothstep(14.0, 44.0, ngDist);',
        '      vec3 ngDx = dFdx(vNg351W); vec3 ngDy = dFdy(vNg351W);',
        '      float ngLx = dFdx(ngLum); float ngLy = dFdy(ngLum);',
        '      vec3 ngGrad = (ngDx * ngLx + ngDy * ngLy) * 1.45;',
        '      vec3 ngBumpN = normalize(ngN - clamp(ngGrad, vec3(-0.32), vec3(0.32)) * ngNear);',
        '      float ngNdL0 = max(dot(ngN, uNg351Sun), 0.0);',
        '      float ngNdL1 = max(dot(ngBumpN, uNg351Sun), 0.0);',
        '      float ngRelief = clamp((ngNdL1 - ngNdL0) * 1.65, -0.22, 0.34) * uNg351Day * ngSky * ngOut;',
        '      gl_FragColor.rgb *= (1.0 + ngRelief * mix(1.0, 0.65, ngLeaf));',
        '      // 1b) Directional Highland sun warmth + cool Scottish sky shadow lift (no crushed blacks)',
        '      float ngSunFace = smoothstep(0.05, 0.72, ngNdL1) * uNg351Day * ngSky * ngOut;',
        '      vec3 ngWarmKey = mix(vec3(1.08, 1.03, 0.94), vec3(1.18, 0.95, 0.76), uNg351Dusk);',
        '      gl_FragColor.rgb *= mix(vec3(1.0), ngWarmKey, ngSunFace * 0.68);',
        '      float ngShadowSide = (1.0 - smoothstep(0.0, 0.45, ngNdL0)) * uNg351Day * ngSky * (1.0 - uNg351Cave);',
        '      vec3 ngSkyFill = mix(uNg351SkyTop * 0.24, vec3(0.10, 0.14, 0.24), 0.45);',
        '      gl_FragColor.rgb += t.rgb * ngSkyFill * ngShadowSide * 0.95;',
        '      // Gentle lifted shadow floor on outdoor dark banks so details stay crisp & readable',
        '      float ngCurL = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
        '      float ngDarkLift = smoothstep(0.16, 0.02, ngCurL) * uNg351Day * ngSky * (1.0 - uNg351Cave);',
        '      gl_FragColor.rgb += t.rgb * vec3(0.06, 0.08, 0.11) * ngDarkLift;',
        '      // 1c) Subtle terraced crevice AO contrast & slope top-face sheen',
        '      float ngAoK = 1.0 - clamp(vNg351Ao, 0.0, 1.0) * 0.14 * ngNear;',
        '      gl_FragColor.rgb *= ngAoK;',
        '      vec3 ngH = normalize(uNg351Sun + ngV);',
        '      float ngNdH = max(dot(ngBumpN, ngH), 0.0);',
        '      float ngSp = pow(ngNdH, 20.0) * ngNdL1 * (1.0 - ngLeaf * 0.65) * 0.14 * uNg351Day * ngSky * ngOut * ngNear;',
        '      gl_FragColor.rgb += uNg351SunCol * ngSp * (0.4 + 0.6 * ngLum);',
        '      // 2a) Living canopy & grass sun-translucency subsurface glow',
        '      if (ngLeaf > 0.5) {',
        '        float ngBack = max(dot(-ngV, uNg351Sun), 0.0);',
        '        float ngTopTrans = max(0.0, uNg351Sun.y) * (0.45 + 0.55 * ngSky);',
        '        vec3 ngSssCol = mix(vec3(0.30, 0.54, 0.14), vec3(0.62, 0.42, 0.12), uNg351Dusk);',
        '        float ngSssK = (0.16 * ngTopTrans + 0.42 * ngBack * ngBack) * uNg351Day * ngOut;',
        '        gl_FragColor.rgb += t.rgb * ngSssCol * ngSssK;',
        '      }',
        '      // 5b) Deep-cave warm flickering torch bounce against cool damp Smoo-Cave slate',
        '      if (uNg351Cave > 0.04) {',
        '        float ngFlick = 1.0 + 0.055 * sin(uNg351Time * 7.4) * cos(uNg351Time * 11.3);',
        '        float ngLantern = smoothstep(15.0, 1.8, ngDist) * (0.35 + 0.65 * max(dot(ngN, ngV), 0.0));',
        '        float ngTorch = clamp(smoothstep(0.04, 0.72, vNg351Bl) + ngLantern * 0.52, 0.0, 1.0);',
        '        vec3 ngWarmBounce = vec3(1.0, 0.59, 0.25) * ngFlick;',
        '        gl_FragColor.rgb += t.rgb * ngWarmBounce * ngTorch * 0.34 * uNg351Cave;',
        '        vec3 ngCoolSlate = vec3(0.16, 0.21, 0.27);',
        '        float ngCoolK = (1.0 - ngTorch) * uNg351Cave;',
        '        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.78 + t.rgb * ngCoolSlate * 0.52, ngCoolK * 0.62);',
        '        float ngDampGlint = pow(max(dot(ngBumpN, ngV), 0.0), 12.0) * ngTorch * 0.10 * uNg351Cave * ngNear;',
        '        gl_FragColor.rgb += ngWarmBounce * ngDampGlint;',
        '      }',
        '    }',
        '  }',
        '}'
      ].join('\n');

      m.vertexShader = vs;
      m.fragmentShader = fDecl + fs.replace('#include <tonemapping_fragment>', fBody + '\n#include <tonemapping_fragment>');
      Object.assign(m.uniforms, UNI);
      m.userData.__visNG351 = 1;
      m.needsUpdate = true;
      U.ta = 1;
      refreshLayers();
    } catch (e) { ERR('patchTA', e); }
  }

  /* ---- 2b) Living 3D Foliage Breeze Sway + Sun Backlit Glow (PLANT_MATS) ---- */
  function patchPlants() {
    try {
      if (typeof PLANT_MATS === 'undefined' || !PLANT_MATS) return;
      var skipCob = typeof T !== 'undefined' ? T.COBWEB : -99;
      var skipFire = typeof T !== 'undefined' ? T.FIRE : -99;
      for (var k in PLANT_MATS) {
        var id = +k;
        if (id === skipCob || id === skipFire) continue;
        var m = PLANT_MATS[k];
        if (!m || !m.isMaterial || m.userData.__visNG351p) continue;
        chainObc(m, '__visNG351p', function (sh) {
          if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <tonemapping_fragment>') < 0) return;
          sh.vertexShader = [
            'varying vec3 vNg351PW;',
            'varying float vNg351PH;',
            'uniform float uNg351Time;',
            'uniform float uNg351Wind;',
            'uniform float uNg351Gate;',
            ''
          ].join('\n') + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            '{',
            '  vec4 ngP4 = vec4(transformed, 1.0);',
            '  #ifdef USE_INSTANCING',
            '    ngP4 = instanceMatrix * ngP4;',
            '  #endif',
            '  vec3 ngPW = (modelMatrix * ngP4).xyz;',
            '  float ngTip = clamp((position.y - 0.04) * 1.15, 0.0, 1.0);',
            '  if (uNg351Gate > 0.5 && ngTip > 0.01) {',
            '    float ngPh = uNg351Time * (1.7 + 1.1 * uNg351Wind) + ngPW.x * 0.72 + ngPW.z * 0.58;',
            '    float ngAmp = (0.028 + 0.032 * uNg351Wind) * ngTip * ngTip;',
            '    transformed.x += sin(ngPh) * ngAmp;',
            '    transformed.z += cos(ngPh * 0.83 + 1.1) * ngAmp * 0.78;',
            '  }',
            '  vNg351PW = ngPW;',
            '  vNg351PH = ngTip;',
            '}'
          ].join('\n'));

          sh.fragmentShader = [
            'varying vec3 vNg351PW;',
            'varying float vNg351PH;',
            'uniform vec3 uNg351Sun;',
            'uniform vec3 uNg351SkyTop;',
            'uniform float uNg351Day;',
            'uniform float uNg351Dusk;',
            'uniform float uNg351Storm;',
            'uniform float uNg351Cave;',
            'uniform float uNg351Gate;',
            G_HELPER
          ].join('\n') + sh.fragmentShader.replace('#include <tonemapping_fragment>', [
            '{',
            '  if (uNg351Gate > 0.5 && uNg351Cave < 0.5) {',
            '    vec3 ngV = normalize(vNg351PW - cameraPosition);',
            '    float ngBack = max(dot(ngV, uNg351Sun), 0.0);',
            '    float ngOut = uNg351Day * (1.0 - 0.6 * uNg351Storm);',
            '    float ngLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
            '    vec3 ngGlow = mix(vec3(0.46, 0.74, 0.20), vec3(0.92, 0.68, 0.26), uNg351Dusk);',
            '    float ngRim = (0.14 + 0.34 * vNg351PH) * (0.25 + 0.75 * ngBack * ngBack);',
            '    gl_FragColor.rgb += ngGlow * ngLum * ngRim * ngOut;',
            '    gl_FragColor.rgb += uNg351SkyTop * 0.045 * (1.0 - vNg351PH) * uNg351Day;',
            '  }',
            '}',
            '#include <tonemapping_fragment>'
          ].join('\n'));
          Object.assign(sh.uniforms, UNI);
        });
        U.plants++;
      }
    } catch (e) { ERR('patchPlants', e); }
  }

  /* ---- 3) Next-Gen Scottish Loch Water (single-pass onBeforeCompile polish) ---- */
  function patchWater() {
    try {
      if (typeof waterMat === 'undefined' || !waterMat || waterMat.userData.__visNG351w) return;
      chainObc(waterMat, '__visNG351w', function (sh) {
        if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <tonemapping_fragment>') < 0) return;
        sh.vertexShader = [
          'varying vec3 vNg351WW;',
          'varying vec3 vNg351WN;',
          ''
        ].join('\n') + sh.vertexShader.replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          '  vNg351WW = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          '  vNg351WN = normalize(mat3(modelMatrix) * objectNormal);'
        ].join('\n'));

        sh.fragmentShader = [
          'varying vec3 vNg351WW;',
          'varying vec3 vNg351WN;',
          'uniform vec3 uNg351Sun;',
          'uniform vec3 uNg351SunCol;',
          'uniform vec3 uNg351SkyTop;',
          'uniform vec3 uNg351SkyHor;',
          'uniform float uNg351Day;',
          'uniform float uNg351Dusk;',
          'uniform float uNg351Storm;',
          'uniform float uNg351Cave;',
          'uniform float uNg351Time;',
          'uniform float uNg351Gate;',
          G_HELPER
        ].join('\n') + sh.fragmentShader.replace('#include <tonemapping_fragment>', [
          '{',
          '  if (uNg351Gate > 0.5 && gl_FrontFacing && vNg351WN.y > 0.45 && uNg351Cave < 0.6) {',
          '    vec3 ngV = normalize(cameraPosition - vNg351WW);',
          '    vec2 wp = vNg351WW.xz;',
          '    float wt = uNg351Time;',
          '    // Crisp dual-frequency capillary micro-ripples for sparkling Highland loch water',
          '    float r1 = sin(wp.x * 3.1 + wp.y * 1.4 + wt * 2.15) * 0.085 + cos(wp.x * 6.7 - wp.y * 4.9 - wt * 2.85) * 0.048;',
          '    float r2 = cos(wp.y * 2.9 - wp.x * 1.7 + wt * 1.90) * 0.085 - sin(wp.y * 6.1 + wp.x * 4.3 - wt * 2.60) * 0.048;',
          '    float r3 = sin(wp.x * 13.5 + wp.y * 9.2 + wt * 3.9) * 0.022;',
          '    vec3 ngWN = normalize(vec3(-(r1 + r3), 1.0, -(r2 - r3)));',
          '    float ngNdV = clamp(dot(ngWN, ngV), 0.0, 1.0);',
          '    float ngF1 = 1.0 - ngNdV; float ngFres = 0.06 + 0.94 * ngF1 * ngF1 * ngF1;',
          '    // Rich Highland loch depth tint: clearer emerald-teal looking down -> deep slate-cobalt at mid angles',
          '    vec3 ngShallow = vec3(0.08, 0.34, 0.38);',
          '    vec3 ngDeep    = vec3(0.05, 0.16, 0.28);',
          '    vec3 ngLochCol = mix(ngDeep, ngShallow, smoothstep(0.32, 0.85, ngNdV));',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.55 + ngLochCol * (0.42 + 0.58 * uNg351Day), 0.42);',
          '    // Crisp Fresnel sky reflection',
          '    vec3 ngR = reflect(-ngV, ngWN);',
          '    vec3 ngSkyRef = mix(uNg351SkyHor, uNg351SkyTop, smoothstep(0.0, 0.55, clamp(ngR.y, 0.0, 1.0)));',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, ngSkyRef * (0.28 + 0.72 * uNg351Day), ngFres * 0.42 * (1.0 - 0.35 * uNg351Storm));',
          '    // Sparkling golden sun-path specular glint',
          '    vec3 ngH = normalize(uNg351Sun + ngV);',
          '    float ngNdH = max(dot(ngWN, ngH), 0.0);',
          '    float ngGlint = pow(ngNdH, 96.0) * 1.35 + pow(ngNdH, 18.0) * 0.20;',
          '    vec3 ngSunTint = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.62, 0.26), uNg351Dusk);',
          '    gl_FragColor.rgb += ngSunTint * ngGlint * uNg351Day * (1.0 - 0.75 * uNg351Storm);',
          '  }',
          '}',
          '#include <tonemapping_fragment>'
        ].join('\n'));
        Object.assign(sh.uniforms, UNI);
      });
      U.water = 1;
    } catch (e) { ERR('patchWater', e); }
  }

  /* ---- 5a) Atmospheric Scottish Sky & Crisp Sun Corona (0 extra draw calls, 0 haze/fog) ---- */
  function patchSky() {
    try {
      if (typeof skyDome === 'undefined' || !skyDome || !skyDome.material) return;
      var m = skyDome.material;
      if (!m.fragmentShader || !m.uniforms || m.userData.__visNG351s) return;
      var fs = m.fragmentShader;
      var anchor = 'gl_FragColor = vec4(c * (1.0 - dark), 1.0);';
      if (fs.indexOf(anchor) < 0 || fs.indexOf('vec3 d = normalize(vDir)') < 0) return;

      var decl = [
        'uniform vec3 uNg351Sun;',
        'uniform float uNg351Day;',
        'uniform float uNg351Dusk;',
        'uniform float uNg351Storm;',
        'uniform float uNg351Gate;',
        ''
      ].join('\n');

      var body = [
        'if (uNg351Gate > 0.5) {',
        '  vec3 ngSD = d;',
        '  float ngZen = smoothstep(0.10, 0.88, max(ngSD.y, 0.0));',
        '  float ngClear = uNg351Day * (1.0 - 0.75 * uNg351Storm) * (1.0 - dark);',
        '  // Enrich Scottish Highland cerulean zenith contrast without adding any horizon haze',
        '  vec3 ngZenBoost = mix(vec3(0.19, 0.44, 0.86), vec3(0.24, 0.30, 0.56), uNg351Dusk);',
        '  c = mix(c, mix(c, ngZenBoost, 0.34), ngZen * ngClear);',
        '  // Crisp optical sun corona glow',
        '  float ngSunA = max(dot(ngSD, normalize(uNg351Sun)), 0.0);',
        '  float ngCore = pow(ngSunA, 160.0) * 0.85 + pow(ngSunA, 16.0) * 0.16;',
        '  vec3 ngCoronaCol = mix(vec3(1.0, 0.96, 0.84), vec3(1.0, 0.64, 0.28), uNg351Dusk);',
        '  c += ngCoronaCol * ngCore * ngClear * smoothstep(-0.08, 0.14, uNg351Sun.y);',
        '}'
      ].join('\n');

      m.fragmentShader = decl + fs.replace(anchor, body + '\n  ' + anchor);
      Object.assign(m.uniforms, UNI);
      m.userData.__visNG351s = 1;
      m.needsUpdate = true;
      U.sky = 1;
    } catch (e) { ERR('patchSky', e); }
  }

  /* ---- 4) First-Person Held Item Lighting Polish (zero pivot changes!) ---- */
  function balanceMat(mat) {
    if (!mat || !mat.isMaterial) return mat;
    if (mat.userData && mat.userData.__visNG351Held) return mat;
    var c = mat.clone();
    c.userData = Object.assign({}, mat.userData || {}, { __visNG351Held: 1 });
    if (c.color && (c.color.r + c.color.g + c.color.b) > 2.25) {
      c.color.multiplyScalar(0.76);
    }
    if (c.emissive && (c.emissive.r + c.emissive.g + c.emissive.b) > 0.12) {
      c.emissive.multiplyScalar(0.45);
    }
    if (typeof c.roughness === 'number' && c.roughness < 0.55) {
      c.roughness = 0.68;
    }
    if (typeof c.shininess === 'number' && c.shininess > 30) {
      c.shininess = 22;
    }
    c.needsUpdate = true;
    return c;
  }

  function polishHeldItems() {
    try {
      var roots = [];
      if (typeof vmScene !== 'undefined' && vmScene) {
        var r1 = vmScene.getObjectByName('vm333_gripR');
        var l1 = vmScene.getObjectByName('vm333_gripL');
        if (r1) roots.push(r1);
        if (l1) roots.push(l1);
      }
      if (typeof camera !== 'undefined' && camera) {
        var r2 = camera.getObjectByName('vm333_gripR');
        var l2 = camera.getObjectByName('vm333_gripL');
        if (r2 && roots.indexOf(r2) < 0) roots.push(r2);
        if (l2 && roots.indexOf(l2) < 0) roots.push(l2);
      }
      for (var i = 0; i < roots.length; i++) {
        roots[i].traverse(function (o) {
          if (!o || !o.isMesh || !o.material) return;
          if (o.userData && o.userData.__visNG351HeldDone) return;
          var nm = String(o.name || '').toLowerCase();
          if (/arm|hand|sleeve|bracer|skin|finger|thumb/.test(nm)) return;
          if (Array.isArray(o.material)) {
            o.material = o.material.map(balanceMat);
          } else {
            o.material = balanceMat(o.material);
          }
          o.userData.__visNG351HeldDone = 1;
          U.held++;
        });
      }
    } catch (e) { ERR('held', e); }
  }

  /* ---- Per-frame allocation-free uniform sync ---- */
  var frameTick = 0;
  function syncUniforms(sc, cam) {
    try {
      if (isOff()) { UNI.uNg351Gate.value = 0; return; }
      var dim = (typeof DIM !== 'undefined' && DIM && DIM.cur) ? 1 : 0;
      var mainPass = (typeof scene === 'undefined' || sc === scene);
      if (!mainPass) return;
      UNI.uNg351Gate.value = dim ? 0 : 1;
      if (dim) return;

      UNI.uNg351Time.value = performance.now() * 0.001;
      if (typeof SEA === 'number') UNI.uNg351Sea.value = SEA;

      var sd = (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.sunDir) ? skyUniforms.sunDir.value : null;
      if (sd && (sd.x * sd.x + sd.y * sd.y + sd.z * sd.z) > 1e-6) {
        UNI.uNg351Sun.value.copy(sd).normalize();
      }
      if (typeof skyUniforms !== 'undefined' && skyUniforms) {
        if (skyUniforms.top && skyUniforms.top.value) UNI.uNg351SkyTop.value.copy(skyUniforms.top.value);
        if (skyUniforms.hor && skyUniforms.hor.value) UNI.uNg351SkyHor.value.copy(skyUniforms.hor.value);
        if (skyUniforms.sunCol && skyUniforms.sunCol.value) UNI.uNg351SunCol.value.copy(skyUniforms.sunCol.value);
      } else if (typeof sunL !== 'undefined' && sunL && sunL.color) {
        UNI.uNg351SunCol.value.copy(sunL.color);
      }

      var sy = UNI.uNg351Sun.value.y;
      var dl = num(typeof daylight !== 'undefined' ? daylight : 1, 1);
      var wd = (typeof weather !== 'undefined' && weather && num(weather.dark, 0)) || 0;
      var dusk = Math.max(0, 1 - Math.abs(sy - 0.07) * 3.4) * (1 - wd * 0.7);

      var inTardis = !!(W.__tardisInside || (typeof P !== 'undefined' && P && P.inTardis));
      var py = (typeof P !== 'undefined' && P) ? num(P.y, 30) : 30;
      var depthCave = (!inTardis && py < -6) ? Math.min(1, (-6 - py) / 10) : 0;
      var gCave = Math.max(
        num(typeof caveL !== 'undefined' ? caveL : 0, 0),
        num(typeof caveK !== 'undefined' ? caveK : 0, 0),
        depthCave
      );

      UNI.uNg351Day.value = Math.max(0, Math.min(1, dl)) * (1 - gCave);
      UNI.uNg351Dusk.value = Math.max(0, Math.min(1, dusk)) * (1 - gCave);
      UNI.uNg351Storm.value = Math.max(0, Math.min(1, wd)) * (1 - gCave);
      UNI.uNg351Cave.value = Math.max(0, Math.min(1, gCave));
      UNI.uNg351Wind.value = 0.30 + 0.55 * UNI.uNg351Storm.value;

      if ((frameTick++ % 18) === 0) polishHeldItems();
      U.frames++;
    } catch (e) { ERR('sync', e); }
  }

  function hookRenderer() {
    try {
      if (typeof renderer === 'undefined' || !renderer || !renderer.render || renderer.render.__visNG351) return;
      var orig = renderer.render;
      var wrapped = function (sc, cam) {
        syncUniforms(sc, cam);
        return orig.apply(this, arguments);
      };
      for (var k in orig) { try { wrapped[k] = orig[k]; } catch (_) {} }
      wrapped.__visNG351 = 1;
      renderer.render = wrapped;
    } catch (e) { ERR('hookRenderer', e); }
  }

  function installAll() {
    if (isOff()) return;
    hookRenderer();
    patchTA();
    patchPlants();
    patchWater();
    patchSky();
    refreshLayers();
    polishHeldItems();
  }

  installAll();
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    installAll();
    if (tries > 24 || (U.ta && U.water && U.sky && U.plants > 0)) clearInterval(iv);
  }, 500);
  setInterval(function () {
    if (!isOff()) {
      if (!U.ta) patchTA();
      if (!U.water) patchWater();
      if (!U.sky) patchSky();
      refreshLayers();
    }
  }, 3500);
})(typeof window !== 'undefined' ? window : this);
