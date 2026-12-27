
/* ===================== GLX-VIS326 (v1.2.326, Visualz): Next-Gen Highland Shaderpack Pass.
   1) Zero-lookup per-pixel surface micro-relief & Blinn-Phong sun specular glint on window.__TA.mat
      using dFdx/dFdy of sampled luminance (Mikkelsen surface-gradient bump, 0 extra texture lookups),
      plus damp albedo & sky/sun Fresnel wet-surface sheen during rain.
   2) Directional Mie sun-scatter aerial perspective (warm sunlit gold toward sun, cool Scottish slate-blue
      away from sun, fiery dusk glow), height-based Highland valley mist, crevice AO depth, and filmic
      lighting contrast with albedo-multiplied sky shadow bounce.
   3) Next-level Highland loch water on waterMat: crisp animated dual-layer wave micro-normals,
      sharp Schlick Fresnel sky/cloud/sunset reflection, deep emerald-teal loch translucency, and
      dancing sun specular sparkle path.
   0 extra draw calls, 0 extra textures, 0 per-frame JS allocations, 0 scene.traverse per frame.
   Old code untouched; nothing deleted. Castles untouched.
   Off switch: window.__noNextGen = 1, window.__noVis326 = 1, ?noNextGen=1, ?novis326=1,
   or localStorage glen_nextgen='off' / glen_vis326='off'. ===================== */
(function vis326(WIN) {
  'use strict';
  const U = WIN.__glxVis326 = {on: 0, off: 0, err: null, ta: 0, water: 0, frames: 0, ver: '1.2.326'};
  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 260); };
  try {
    let off = !!(WIN.__noNextGen || WIN.__noVis326);
    try { if (/[?&](nonextgen|novis326)(=1)?\b/i.test(location.search)) off = true; } catch (_) {}
    try {
      if (localStorage.getItem('glen_nextgen') === 'off' || localStorage.getItem('glen_vis326') === 'off') off = true;
    } catch (_) {}
    if (off) { U.off = 1; return; }
    if (typeof THREE === 'undefined') { U.err = 'missing THREE'; return; }
    U.on = 1;

    // Shared allocation-free uniforms updated once per frame in renderer.render wrapper
    const UNI = {
      uNgSunDir: {value: new THREE.Vector3(0.4, 0.85, 0.35)},
      uNgSunCol: {value: new THREE.Color(1.0, 0.94, 0.82)},
      uNgSkyTop: {value: new THREE.Color(0.32, 0.56, 0.88)},
      uNgSkyHor: {value: new THREE.Color(0.76, 0.86, 0.95)},
      uNgDay:    {value: 1.0},
      uNgDusk:   {value: 0.0},
      uNgWet:    {value: 0.0},
      uNgTime:   {value: 0.0},
      uNgMistY:  {value: 34.0},
      uNgGate:   {value: 1.0}
    };
    U.u = UNI;

    /* ---- 1) Patch shared terrain material window.__TA.mat (WebGL2, compile-once) ---- */
    function patchTA() {
      try {
        const m = WIN.__TA && WIN.__TA.mat;
        if (!m || m.userData.__vis326ta) return;
        let vs = m.vertexShader || '', fs = m.fragmentShader || '';
        const tm = /vec4 t = texture\(uArr, vUvL[^;]*;/.exec(fs);
        const om = /gl_FragColor = vec4\(t\.rgb \* \([^;]*;/.exec(fs);
        if (vs.indexOf('#include <begin_vertex>') < 0 || !tm || !om) {
          U.taSkip = (vs.indexOf('#include <begin_vertex>') < 0 ? 'bv ' : '') + (!tm ? 'tex ' : '') + (!om ? 'out ' : '');
          return;
        }
        const TEXL = tm[0], OUTL = om[0];

        const V_DECL = 'varying vec3 vNgW;\nvarying vec3 vNgN;\nvarying float vNgLitS;\nvarying float vNgAo;\n';
        const V_BODY = [
          '#include <begin_vertex>',
          ' vNgW = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          ' vNgN = normalize(mat3(modelMatrix) * normal);',
          ' vNgLitS = litS > 0.0 ? litS : 1.0;',
          ' vNgAo = aoD;'
        ].join('\n');
        vs = V_DECL + vs.replace('#include <begin_vertex>', V_BODY);

        const F_DECL = [
          'varying vec3 vNgW;',
          'varying vec3 vNgN;',
          'varying float vNgLitS;',
          'varying float vNgAo;',
          'uniform vec3 uNgSunDir;',
          'uniform vec3 uNgSunCol;',
          'uniform vec3 uNgSkyTop;',
          'uniform vec3 uNgSkyHor;',
          'uniform float uNgDay;',
          'uniform float uNgDusk;',
          'uniform float uNgWet;',
          'uniform float uNgMistY;',
          'uniform float uNgGate;'
        ].join('\n') + '\n';

        const F_LUMA = 'float ngRawLum = dot(t.rgb, vec3(0.299, 0.587, 0.114));';

        const F_SHADE = [
          '{',
          '  if (uNgGate > 0.5) {',
          '    vec3 ngN0 = normalize(vNgN);',
          '    vec3 ngVVec = cameraPosition - vNgW;',
          '    float ngDist = length(ngVVec);',
          '    float ngGrass = smoothstep(0.02, 0.10, t.g - t.b) * smoothstep(-0.10, 0.05, t.g - t.r) * (1.0 - smoothstep(0.45, 0.75, t.b));',
          '    vec3 ngV = ngVVec / max(ngDist, 0.0001);',
          '    float ngFade = 1.0 - smoothstep(16.0, 48.0, ngDist);',
          '    vec3 ngN = ngN0;',
          '    // Zero-lookup Mikkelsen surface-gradient micro-relief from sampled texture luminance',
          '    vec3 ngDpx = dFdx(vNgW);',
          '    vec3 ngDpy = dFdy(vNgW);',
          '    float ngDlx = dFdx(ngRawLum);',
          '    float ngDly = dFdy(ngRawLum);',
          '    {',
          '      vec3 ngRx = cross(ngDpy, ngN0);',
          '      vec3 ngRy = cross(ngN0, ngDpx);',
          '      float ngDet = dot(ngDpx, ngRx);',
          '      float ngAbsDet = abs(ngDet);',
          '      if (ngAbsDet > 1e-6) {',
          '        vec3 ngSg = (ngRx * ngDlx + ngRy * ngDly) * (sign(ngDet) / ngAbsDet);',
          '        float ngSgL = length(ngSg);',
          '        if (ngSgL > 4.5) ngSg *= (4.5 / ngSgL);',
          '        ngN = normalize(ngN0 - ngSg * (0.28 * ngFade * mix(1.0, 0.55, ngGrass)));',
          '      }',
          '    }',
          '    float ngSky = vNgLitS;',
          '    float ngNdL0 = max(dot(ngN0, uNgSunDir), 0.0);',
          '    float ngNdL1 = max(dot(ngN, uNgSunDir), 0.0);',
          '    // 1) Crisp 3D micro-relief sun/shadow depth on every block face',
          '    float ngRel = clamp((ngNdL1 - ngNdL0) * 2.15, -0.42, 0.62) * mix(1.0, 0.55, ngGrass) * uNgDay * ngSky;',
          '    gl_FragColor.rgb *= (1.0 + ngRel);',
          '    // 2) Grounded block-corner crevice depth',
          '    gl_FragColor.rgb *= (1.0 - clamp(vNgAo, 0.0, 1.0) * 0.26 * (1.0 - smoothstep(48.0, 64.0, ngDist)));',
          '    // 3) Warm sunlit face boost & fiery golden-hour glow + cool Highland sky shadow bounce (albedo-multiplied)',
          '    float ngSunFace = smoothstep(0.03, 0.70, ngNdL1) * uNgDay * ngSky;',
          '    vec3 ngSunTint = mix(vec3(1.12, 1.04, 0.91), vec3(1.18, 0.96, 0.78), uNgDusk);',
          '    gl_FragColor.rgb *= mix(vec3(1.0), ngSunTint, ngSunFace * (0.50 + 0.48 * uNgDusk));',
          '    float ngShd = (1.0 - smoothstep(0.0, 0.55, ngNdL1)) * uNgDay * ngSky;',
          '    vec3 ngBounce = mix(vec3(0.08, 0.16, 0.30), vec3(0.18, 0.11, 0.28), uNgDusk);',
          '    gl_FragColor.rgb += t.rgb * ngBounce * ngShd;',
          '    // 4) Blinn-Phong sun specular glint on micro-ridges (stronger on stone/wood, softer on grass)',
          '    vec3 ngHv = uNgSunDir + ngV; vec3 ngH = ngHv / max(length(ngHv), 1e-5);',
          '    float ngNdH = max(dot(ngN, ngH), 0.0);',
          '    float ngVeg = smoothstep(0.02, 0.10, t.g - t.b) * smoothstep(-0.10, 0.05, t.g - t.r);',
          '    float ngHard = mix(1.0, 0.34, ngVeg);',
          '    float ngSpPow = ngNdH * ngNdH; ngSpPow = ngSpPow * ngSpPow; ngSpPow = ngSpPow * ngSpPow; ngSpPow = ngSpPow * ngSpPow;',
          '    float ngSpec = ngSpPow * (ngVeg > 0.5 ? 1.0 : ngSpPow) * ngNdL1 * ngHard * (0.38 + 0.48 * uNgDusk) * uNgDay * ngSky * ngFade;',
          '    gl_FragColor.rgb += uNgSunCol * ngSpec * (0.35 + 0.65 * ngRawLum);',
          '    // 5) Realistic wet-surface sheen during rain',
          '    if (uNgWet > 0.01) {',
          '      float ngUp = smoothstep(0.55, 0.88, ngN0.y);',
          '      float ngW = clamp(uNgWet, 0.0, 1.0) * ngUp * ngSky;',
          '      gl_FragColor.rgb *= (1.0 - 0.18 * ngW);',
          '      float ngF0 = 1.0 - clamp(dot(ngN, ngV), 0.0, 1.0);',
          '      float ngF2 = ngF0 * ngF0; float ngFres = ngF2 * ngF2;',
          '      vec3 ngWetSky = mix(uNgSkyHor, uNgSkyTop, 0.35) * (0.35 + 0.65 * uNgDay);',
          '      gl_FragColor.rgb = mix(gl_FragColor.rgb, ngWetSky, ngFres * 0.62 * ngW);',
          '      float ngWSp = ngSpPow * ngSpPow * ngSpPow * 0.95 * ngW * uNgDay;',
          '      gl_FragColor.rgb += uNgSunCol * ngWSp;',
          '    }',
          '    // 6) Filmic contrast & saturation curve (crisp sunlit highlights, rich shadows, zero washout)',
          '    vec3 ngC = gl_FragColor.rgb;',
          '    float ngCL = dot(ngC, vec3(0.2126, 0.7152, 0.0722));',
          '    ngC = mix(vec3(ngCL), ngC, 1.08 + 0.04 * uNgDusk);',
          '    float ngGL = dot(ngC, vec3(0.2126, 0.7152, 0.0722));',
          '    ngC = mix(ngC, mix(vec3(ngGL), ngC, 0.88) * vec3(0.90, 0.96, 0.97), ngGrass);',
          '    float ngMx = max(ngC.r, max(ngC.g, ngC.b));',
          '    gl_FragColor.rgb = ngC / (0.86 + 0.20 * ngMx);',
          '  }',
          '}'
        ].join('\n');

        const F_HAZE = [
          '#ifdef USE_FOG',
          '  if (uNgGate > 0.5) {',
          '    vec3 ngViewDir = normalize(vNgW - cameraPosition);',
          '    float ngSunAmt = max(dot(ngViewDir, uNgSunDir), 0.0);',
          '    float ngMie = ngSunAmt * ngSunAmt * ngSunAmt;',
          '    vec3 ngCoolHaze = mix(mix(fogColor, uNgSkyHor * vec3(0.78, 0.89, 1.10), 0.55), vec3(0.32, 0.25, 0.48), uNgDusk);',
          '    vec3 ngWarmHaze = mix(vec3(1.0, 0.93, 0.74), vec3(1.0, 0.52, 0.18), uNgDusk);',
          '    vec3 ngAirCol = mix(ngCoolHaze, ngWarmHaze, ngMie * (0.62 + 0.38 * uNgDusk));',
          '    float ngAerF = smoothstep(fogNear * 0.22, fogFar * 1.02, fogDepth);',
          '    float ngMh = clamp(1.0 - max(0.0, vNgW.y - uNgMistY) / 16.0, 0.0, 1.0);',
          '    ngMh = ngMh * ngMh;',
          '    float ngMistF = ngMh * smoothstep(14.0, 54.0, fogDepth) * (0.30 + 0.26 * uNgDusk) * uNgDay;',
          '    float ngAirK = clamp(ngAerF * (0.56 + 0.40 * uNgDusk + 0.28 * ngMie) + ngMistF, 0.0, 0.94);',
          '    gl_FragColor.rgb = mix(gl_FragColor.rgb, ngAirCol, ngAirK * uNgDay);',
          '  }',
          '#endif'
        ].join('\n');

        fs = F_DECL + fs;
        fs = fs.replace(TEXL, TEXL + '\n' + F_LUMA);
        fs = fs.replace(OUTL, OUTL + '\n' + F_SHADE);
        if (fs.indexOf('#include <fog_fragment>') >= 0) {
          fs = fs.replace('#include <fog_fragment>', '#include <fog_fragment>\n' + F_HAZE);
        }

        m.vertexShader = vs;
        m.fragmentShader = fs;
        m.extensions = Object.assign(m.extensions || {}, {derivatives: true});
        Object.assign(m.uniforms, UNI);
        m.userData.__vis326ta = 1;
        m.needsUpdate = true;
        U.ta = 1;
      } catch (e) { ERR('patchTA', e); }
    }

    /* ---- 2) Patch Highland Loch Water (waterMat, compile-once via onBeforeCompile) ---- */
    function patchWater() {
      try {
        if (typeof waterMat === 'undefined' || !waterMat || waterMat.userData.__vis326w) return;
        waterMat.userData.__vis326w = 1;
        const prevObc = waterMat.onBeforeCompile;
        const prevKey = waterMat.customProgramCacheKey;
        const W_VDECL = 'varying vec3 vNgWP;\nvarying vec3 vNgWN;\n';
        const W_VBODY = [
          '#include <project_vertex>',
          '#ifdef USE_INSTANCING',
          '  vNgWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;',
          '  vNgWN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * objectNormal));',
          '#else',
          '  vNgWP = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          '  vNgWN = normalize(mat3(modelMatrix) * objectNormal);',
          '#endif'
        ].join('\n');
        const W_FDECL = [
          'varying vec3 vNgWP;',
          'varying vec3 vNgWN;',
          'uniform vec3 uNgSunDir;',
          'uniform vec3 uNgSunCol;',
          'uniform vec3 uNgSkyTop;',
          'uniform vec3 uNgSkyHor;',
          'uniform float uNgDay;',
          'uniform float uNgDusk;',
          'uniform float uNgTime;',
          'uniform float uNgGate;'
        ].join('\n') + '\n';
        const W_FBODY = [
          '{',
          '  if (uNgGate > 0.5 && gl_FrontFacing) {',
          '    float ngWTop = smoothstep(0.45, 0.85, vNgWN.y);',
          '    if (ngWTop > 0.01) {',
          '      vec3 ngWVv = cameraPosition - vNgWP; vec3 ngWV = ngWVv / max(length(ngWVv), 1e-5);',
          '      vec2 ngWp = vNgWP.xz;',
          '      float ngWt = uNgTime;',
          '      // Crisp animated dual-layer + micro-ripple wave normal (fast trig)',
          '      float ngWx = cos(ngWp.x * 2.2 + ngWp.y * 0.85 + ngWt * 1.85) * 0.105',
          '                 + cos(ngWp.x * 5.0 - ngWp.y * 3.6 - ngWt * 2.55) * 0.062',
          '                 + sin(ngWp.x * 9.4 + ngWp.y * 6.1 + ngWt * 3.30) * 0.028;',
          '      float ngWz = sin(ngWp.y * 2.1 - ngWp.x * 1.05 + ngWt * 1.55) * 0.105',
          '                 - sin(ngWp.y * 4.7 + ngWp.x * 3.2 - ngWt * 2.25) * 0.062',
          '                 + cos(ngWp.y * 8.6 - ngWp.x * 5.7 + ngWt * 3.05) * 0.028;',
          '      vec3 ngWN = normalize(vec3(-ngWx, 1.0, -ngWz));',
          '      // Sharp Schlick Fresnel (pow4 via 2 multiplies)',
          '      float ngNdV = clamp(dot(ngWN, ngWV), 0.0, 1.0);',
          '      float ngF1 = 1.0 - ngNdV; float ngF2 = ngF1 * ngF1;',
          '      float ngFres = 0.08 + 0.92 * (ngF2 * ngF2);',
          '      // Reflected sky gradient + soft Highland cloud wisps + warm sun horizon glow',
          '      vec3 ngWR = reflect(-ngWV, ngWN);',
          '      float ngRy = clamp(ngWR.y, 0.0, 1.0);',
          '      vec3 ngRefl = mix(uNgSkyHor, uNgSkyTop, smoothstep(0.0, 0.62, ngRy));',
          '      float ngCld = smoothstep(0.22, 0.82, 0.5 + 0.5 * sin(ngWR.x * 4.2 + ngWt * 0.08) * cos(ngWR.z * 3.7 - ngWt * 0.06));',
          '      vec3 ngCldCol = mix(vec3(0.98, 0.99, 1.0), vec3(1.0, 0.65, 0.36), uNgDusk);',
          '      ngRefl = mix(ngRefl, ngCldCol, ngCld * smoothstep(0.04, 0.34, ngRy) * 0.42);',
          '      float ngRSun = max(dot(ngWR, uNgSunDir), 0.0);',
          '      float ngRSun3 = ngRSun * ngRSun * ngRSun;',
          '      vec3 ngReflGlow = mix(vec3(1.0, 0.94, 0.78), vec3(1.0, 0.50, 0.18), uNgDusk);',
          '      ngRefl = mix(ngRefl, ngReflGlow, ngRSun3 * (0.55 + 0.42 * uNgDusk));',
          '      ngRefl *= (0.16 + 0.84 * uNgDay);',
          '      // Deep Scottish Highland loch emerald-teal base when looking straight down (keeps caustics & shore foam)',
          '      vec3 ngLoch = mix(vec3(0.02, 0.17, 0.19), vec3(0.04, 0.09, 0.16), uNgDusk) * (0.22 + 0.78 * uNgDay);',
          '      vec3 ngBase = mix(ngLoch, gl_FragColor.rgb * vec3(0.70, 1.04, 0.96), 0.48);',
          '      vec3 ngOut = mix(ngBase, ngRefl, ngFres * (0.86 + 0.12 * uNgDusk));',
          '      // Dancing sun specular sparkle path across the waves',
          '      vec3 ngWHv = uNgSunDir + ngWV; vec3 ngWH = ngWHv / max(length(ngWHv), 1e-5);',
          '      float ngWNH = max(dot(ngWN, ngWH), 0.0);',
          '      float ngWs2 = ngWNH * ngWNH; float ngWs4 = ngWs2 * ngWs2; float ngWs8 = ngWs4 * ngWs4; float ngWs16 = ngWs8 * ngWs8;',
          '      float ngWs32 = ngWs16 * ngWs16; float ngWs64 = ngWs32 * ngWs32; float ngWs128 = ngWs64 * ngWs64;',
          '      float ngWSp = ngWs128 * ngWs32 * ngWs8 * ngWs2 * 4.2 + ngWs16 * ngWs8 * 0.55;',
          '      ngWSp *= uNgDay * ngWTop;',
          '      ngOut += uNgSunCol * ngWSp;',
          '      gl_FragColor.rgb = mix(gl_FragColor.rgb, ngOut, ngWTop);',
          '      gl_FragColor.a = clamp(max(gl_FragColor.a, mix(0.74, 0.98, ngFres) + ngWSp * 0.35), 0.48, 0.98);',
          '    }',
          '  }',
          '}'
        ].join('\n');

        waterMat.onBeforeCompile = function (sh, r) {
          if (typeof prevObc === 'function') prevObc.call(this, sh, r);
          try {
            if (sh.vertexShader.indexOf('vNgWP') >= 0) return;
            if (sh.vertexShader.indexOf('#include <project_vertex>') < 0 || sh.fragmentShader.indexOf('#include <tonemapping_fragment>') < 0) return;
            sh.vertexShader = W_VDECL + sh.vertexShader.replace('#include <project_vertex>', () => W_VBODY);
            sh.fragmentShader = W_FDECL + sh.fragmentShader.replace('#include <tonemapping_fragment>', () => W_FBODY + '\n#include <tonemapping_fragment>');
            Object.assign(sh.uniforms, UNI);
            U.water++;
          } catch (e) { ERR('waterSh', e); }
        };
        waterMat.customProgramCacheKey = function () {
          let k = ''; try { k = prevKey ? String(prevKey.call(this)) : ''; } catch (_) {}
          return k + '|vis326w';
        };
        waterMat.needsUpdate = true;
      } catch (e) { ERR('patchWater', e); }
    }

    let blocksOn = !!WIN.__enableNextGenBlocks;
    try { if (/[?&]nextGenBlocks=1\b/i.test(location.search)) blocksOn = true; } catch (_) {}
    try { if (localStorage.getItem('glen_nextgen_blocks') === 'on') blocksOn = true; } catch (_) {}
    U.blocksOptIn = blocksOn ? 1 : 0;
    if (blocksOn) patchTA();
    patchWater();
    setTimeout(() => { if (blocksOn) patchTA(); patchWater(); }, 1800);
    setTimeout(() => { if (blocksOn) patchTA(); patchWater(); }, 5500);

    /* ---- 3) Allocation-free per-frame uniform sync ---- */
    function syncUniforms(cam) {
      try {
        const dim = (typeof DIM !== 'undefined' && DIM && DIM.cur) ? 1 : 0;
        const mainCam = (typeof camera === 'undefined' || !cam || cam === camera) ? 1 : 0;
        UNI.uNgGate.value = (dim || !mainCam) ? 0 : 1;
        if (dim || !mainCam) return;

        if (typeof waterUniforms !== 'undefined' && waterUniforms && waterUniforms.uTime) {
          UNI.uNgTime.value = waterUniforms.uTime.value;
        } else {
          UNI.uNgTime.value = performance.now() * 0.001;
        }

        let sy = 0.6;
        if (typeof skyUniforms !== 'undefined' && skyUniforms) {
          const sd = skyUniforms.sunDir && skyUniforms.sunDir.value;
          if (sd && sd.lengthSq() > 1e-6) {
            UNI.uNgSunDir.value.copy(sd).normalize();
            sy = UNI.uNgSunDir.value.y;
          }
          if (skyUniforms.top && skyUniforms.top.value) UNI.uNgSkyTop.value.copy(skyUniforms.top.value);
          if (skyUniforms.hor && skyUniforms.hor.value) UNI.uNgSkyHor.value.copy(skyUniforms.hor.value);
          if (skyUniforms.sunCol && skyUniforms.sunCol.value) UNI.uNgSunCol.value.copy(skyUniforms.sunCol.value);
        }
        const dl = typeof daylight === 'number' ? daylight : 1;
        const cave = typeof caveL === 'number' ? caveL : 0;
        const wd = (typeof weather !== 'undefined' && weather && weather.dark) || 0;
        const clear = (1 - cave) * (1 - wd * 0.65);
        const dusk = Math.max(0, 1 - Math.abs(sy - 0.12) * 2.8) * clear;
        UNI.uNgDusk.value = dusk;
        UNI.uNgDay.value = Math.max(0, Math.min(1, dl * 1.15 + dusk * 0.40)) * (1 - cave);

        if (dusk > 0.01) {
          UNI.uNgSunCol.value.r = Math.min(1.0, UNI.uNgSunCol.value.r * (1.0 + 0.18 * dusk));
          UNI.uNgSunCol.value.g *= (1.0 - 0.28 * dusk);
          UNI.uNgSunCol.value.b *= (1.0 - 0.58 * dusk);
        }

        const wet = (WIN.__wetU && typeof WIN.__wetU.value === 'number') ? WIN.__wetU.value : 0;
        UNI.uNgWet.value = wet;

        const sea = (typeof WIN.__seaNow === 'function') ? WIN.__seaNow() : 32;
        UNI.uNgMistY.value = sea + 3.0;
        U.frames++;
      } catch (e) { ERR('sync', e); }
    }

    try {
      if (typeof renderer !== 'undefined' && renderer && renderer.render && !renderer.__vis326) {
        const rd0 = renderer.render;
        renderer.__vis326 = 1;
        renderer.render = function (sc, cam) {
          const g0 = UNI.uNgGate.value;
          try { if (sc === scene) syncUniforms(cam || camera); else UNI.uNgGate.value = 0; } catch (_) {}
          try { return rd0.apply(this, arguments); } finally { UNI.uNgGate.value = g0; }
        };
      }
    } catch (e) { ERR('renderWrap', e); }
  } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
