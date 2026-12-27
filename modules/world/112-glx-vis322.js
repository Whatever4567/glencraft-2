
/* ===================== GLX-VIS322 (v1.2.322, Visualz): Highland light, living ground, lit foliage, golden-hour air.
   1) Shadow fill: shadowed terrain, tree leaves and grass tufts get a soft sky bounce added inside their own shaders
      (cool sky blue by day, indigo-violet at dusk), so shadow sides and dark canopies stop going near black.
      Leaves and tufts also get lifted, slightly richer greens.
   2) Ground: pale yellow-green grass is deepened to a natural meadow green, with clearly visible world-space patches
      (lush moss green, meadow emerald, warm dry moorland gold), fine grain and a little extra face contrast.
   3) Golden hour and air: at dawn and dusk the sun goes golden-amber, the sky fill turns violet-blue, and the far
      distance haze leans warm gold; by day the distance haze leans soft sky blue.
   All inside existing shaders and lights: no new meshes, draw calls, textures or render passes.
   Old systems are untouched and nothing is deleted. Off (exact old look): window.__noVis322 = 1,
   ?novis322=1, or localStorage glen_vis322 = 'off'. ===================== */
(function vis322(WIN) {
  const U = WIN.__glxVis322 = {on: 0, err: null, mats: 0, shaders: 0, lightFrames: 0, fol: 0, ta: false};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 240); };
  try {
    let off = !!WIN.__noVis322;
    try { if (/[?&]novis322(=1)?\b/.test(location.search)) off = true; } catch (_) {}
    try { if (localStorage.getItem('glen_vis322') === 'off') off = true; } catch (_) {}
    if (off) { U.off = 1; return; }
    if (typeof THREE === 'undefined' || typeof BLOCK_MATS === 'undefined') { U.err = 'missing THREE/BLOCK_MATS'; return; }
    U.on = 1;

    const FILL = {value: new THREE.Vector3(0, 0, 0)}, HAZE = {value: new THREE.Vector3(0.7, 0.8, 0.95)}, HAZEK = {value: 0}, GATE = {value: 1};
    const V_DECL = 'varying vec3 vVis322W;\nvarying vec3 vVis322N;\n';
    const F_DECL = 'varying vec3 vVis322W;\nvarying vec3 vVis322N;\nuniform vec3 uVis322Fill;\nuniform vec3 uVis322Haze;\nuniform float uVis322Gate;\nuniform float uVis322HazeK;\n' +
      'float vis322H(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n' +
      'float vis322N(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);' +
      ' return mix(mix(vis322H(i), vis322H(i + vec2(1.0, 0.0)), f.x), mix(vis322H(i + vec2(0.0, 1.0)), vis322H(i + vec2(1.0, 1.0)), f.x), f.y); }\n';
    /* ground: deepen pale grass, Highland patches, grain, face contrast */
    const F_GROUND = [
      '{',
      '  float up = smoothstep(0.35, 0.8, vVis322N.y);',
      '  vec3 dc = diffuseColor.rgb;',
      '  float veg = smoothstep(0.02, 0.10, dc.g - dc.b) * smoothstep(-0.10, 0.04, dc.g - dc.r) * (1.0 - smoothstep(0.45, 0.75, dc.b));',
      '  vec2 q = vVis322W.xz;',
      '  float big = vis322N(q * 0.035 + 3.1) * 0.65 + vis322N(q * 0.09 + 11.7) * 0.35;',
      '  float mid = vis322N(q * 0.21 + 27.3);',
      '  float grain = vis322N(q * 1.7 + 5.9);',
      '  vec3 deep = dc * vec3(0.76, 0.90, 0.66) * 0.86;',
      '  float dl0 = dot(deep, vec3(0.3, 0.59, 0.11)); deep = mix(vec3(dl0), deep, 1.22);',
      '  dc = mix(dc, deep, veg * mix(0.45, 1.0, up) * uVis322Gate);',
      '  vec3 mossy = vec3(0.66, 0.88, 0.60);',
      '  vec3 dryg  = vec3(1.20, 1.06, 0.66);',
      '  vec3 moor  = vec3(0.86, 0.98, 0.70);',
      '  vec3 tint = mix(mossy, dryg, smoothstep(0.30, 0.72, big));',
      '  tint = mix(tint, moor, smoothstep(0.55, 0.85, mid) * 0.5);',
      '  tint = mix(vec3(1.0), tint, mix(0.35, 1.0, veg));',
      '  tint = max(vec3(0.0), vec3(1.0) + (tint - vec3(1.0)) * 1.6);',
      '  tint *= 0.90 + 0.20 * grain;',
      '  float k = mix(0.35, 1.0, up);',
      '  dc *= mix(vec3(1.0), tint, k * uVis322Gate);',
      '  float side = 1.0 - smoothstep(0.2, 0.7, abs(vVis322N.y));',
      '  dc *= 1.0 - 0.06 * side * uVis322Gate;',
      '  diffuseColor.rgb = dc;',
      '}'].join('\n');
    /* leaves and tufts: lift dark texels, richer green */
    const F_FOL = [
      '{',
      '  vec3 dc = diffuseColor.rgb;',
      '  dc = mix(dc, pow(max(dc, vec3(0.0)), vec3(0.78)), uVis322Gate);',
      '  float l0 = dot(dc, vec3(0.3, 0.59, 0.11));',
      '  dc = mix(vec3(l0), dc, 1.15);',
      '  dc *= vec3(0.94, 1.04, 0.88);',
      '  diffuseColor.rgb = dc;',
      '}'].join('\n');
    const OUT_FILL = [
      '{',
      '  float vl = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));',
      '  float shd = 1.0 - smoothstep(0.0, 0.45, vl);',
      '  gl_FragColor.rgb += diffuseColor.rgb * uVis322Fill * shd * uVis322Gate;',
      '}'].join('\n');
    const FOG_BODY = ['#ifdef USE_FOG', '#ifdef FOG_EXP2', '  float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );', '#else', '  float fogFactor = smoothstep( fogNear, fogFar, fogDepth );', '#endif',
      '  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
      '  gl_FragColor.rgb = mix( gl_FragColor.rgb, uVis322Haze, fogFactor * uVis322Gate * uVis322HazeK );',
      '#endif'].join('\n');
    function patchShader(sh, fol) {
      try {
        if (sh.vertexShader.indexOf('vVis322W') >= 0) return;
        let v = sh.vertexShader, f = sh.fragmentShader;
        if (v.indexOf('#include <begin_vertex>') < 0 || v.indexOf('#include <beginnormal_vertex>') < 0 || f.indexOf('#include <map_fragment>') < 0 || f.indexOf('gl_FragColor = vec4( outgoingLight, diffuseColor.a );') < 0) return;
        v = V_DECL + v;
        v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec4 vis322P = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n vis322P = instanceMatrix * vis322P;\n#endif\n vVis322W = (modelMatrix * vis322P).xyz; }\n vVis322N = vec3(0.0, 1.0, 0.0);');
        v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { vec3 vis322N = objectNormal;\n#ifdef USE_INSTANCING\n vis322N = mat3(instanceMatrix) * vis322N;\n#endif\n vVis322N = normalize(mat3(modelMatrix) * vis322N); }');
        f = F_DECL + f;
        f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + (fol ? F_FOL : F_GROUND));
        f = f.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );\n' + OUT_FILL);
        const FOG_MIX = /gl_FragColor\.rgb\s*=\s*mix\(\s*gl_FragColor\.rgb\s*,\s*fogColor\s*,\s*fogFactor\s*\)\s*;/;
        if (f.indexOf('#include <fog_fragment>') >= 0) { f = f.replace('#include <fog_fragment>', FOG_BODY); U.fogPatched = (U.fogPatched || 0) + 1; }
        else if (FOG_MIX.test(f)) { f = f.replace(FOG_MIX, function (m0) { return m0 + '\n  gl_FragColor.rgb = mix( gl_FragColor.rgb, uVis322Haze, fogFactor * uVis322Gate * uVis322HazeK );'; }); U.fogPatched = (U.fogPatched || 0) + 1; }
        else U.nofog = (U.nofog || 0) + 1;

        sh.vertexShader = v; sh.fragmentShader = f;
        sh.uniforms.uVis322Fill = FILL; sh.uniforms.uVis322Haze = HAZE; sh.uniforms.uVis322HazeK = HAZEK; sh.uniforms.uVis322Gate = GATE;
        U.shaders++;
      } catch (e) { ERR('shader', e); }
    }
    const done = new Set();
    function hook(m, fol) {
      if (!m || done.has(m) || m.transparent || !(m.isMeshPhongMaterial || m.isMeshLambertMaterial)) return;
      done.add(m);
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) { if (typeof prev === 'function') prev.call(this, sh, r); patchShader(sh, fol); };
      m.customProgramCacheKey = function () { let k = ''; try { k = prevKey ? String(prevKey.call(this)) : ''; } catch (_) {} return k + (fol ? '|vis322f' : '|vis322'); };
      m.needsUpdate = true; U.mats++;
    }
    function hookAll() {
      try {
        const leafMats = new Set();
        if (typeof LEAFY !== 'undefined') for (const k in BLOCK_MATS) { if (LEAFY[k]) [].concat(BLOCK_MATS[k] || []).forEach(m => m && leafMats.add(m)); }
        for (const k in BLOCK_MATS) { const m = BLOCK_MATS[k]; [].concat(m || []).forEach(mm => hook(mm, leafMats.has(mm))); }
        if (typeof PLANT_MATS !== 'undefined') for (const k in PLANT_MATS) { hook(PLANT_MATS[k], true); }
        U.fol = leafMats.size;
      } catch (e) { ERR('hook', e); }
    }
    try {
      if (typeof renderer !== 'undefined' && renderer && renderer.render && !renderer.__vis322) {
        const rd0 = renderer.render; renderer.__vis322 = 1;
        renderer.render = function (sc, cam) {
          const g0 = GATE.value;
          try { GATE.value = (typeof camera !== 'undefined' && cam !== camera) ? 0 : 1; } catch (_) {}
          try { return rd0.apply(this, arguments); } finally { GATE.value = g0; }
        };
      }
    } catch (e) { ERR('gate', e); }
    hookAll();
    /* ---- shared terrain material window.__TA.mat (all solid blocks + FASTLEAF leaves) ---- */
    const TAU = {fill: FILL, haze: HAZE, hazek: HAZEK};
    function patchTA() {
      try {
        const m = window.__TA && window.__TA.mat;
        if (!m || m.userData.__vis322ta) return;
        let vs = m.vertexShader, fs = m.fragmentShader;
        const tm = /vec4 t = texture\(uArr, vUvL[^;]*;/.exec(fs);
        const om = /gl_FragColor = vec4\(t\.rgb \* \([^;]*;/.exec(fs);
        U.taWhy = (vs.indexOf('#include <begin_vertex>') < 0 ? 'bv ' : '') + (tm ? '' : 'tex ') + (om ? '' : 'out ');
        if (U.taWhy) { U.taFs = fs.slice(0, 900); return; }
        const TEXL = tm[0], OUTL = om[0];
        vs = 'varying vec3 vVis322W;\nvarying float vVis322Up;\n' + vs;
        vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n vVis322W = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vVis322Up = normal.y;');
        fs = 'varying vec3 vVis322W;\nvarying float vVis322Up;\nuniform vec3 uVis322Fill;\nuniform vec3 uVis322Haze;\nuniform float uVis322HazeK;\n' + fs;
        const GRADE = [
          '{',
          '  vec3 alb = t.rgb;',
          '  float veg = smoothstep(0.02, 0.10, alb.g - alb.b) * smoothstep(-0.12, 0.04, alb.g - alb.r) * (1.0 - smoothstep(0.45, 0.75, alb.b));',
          '  float up = smoothstep(0.4, 0.8, vVis322Up);',
          '  vec2 p = vVis322W.xz;',
          '  float w1 = sin(p.x * 0.09 + sin(p.y * 0.07) * 1.8);',
          '  float w2 = sin(p.x * 0.041 - p.y * 0.053 + 1.7);',
          '  float pt = 0.5 + 0.5 * (w1 * 0.65 + w2 * 0.35);',
          '  vec3 deep = alb * vec3(0.76, 0.92, 0.66) * 0.88;',
          '  alb = mix(alb, deep, veg * mix(0.45, 1.0, up));',
          '  vec3 tint = mix(vec3(0.74, 0.94, 0.64), vec3(1.16, 1.05, 0.72), pt);',
          '  alb *= mix(vec3(1.0), tint, veg * mix(0.4, 1.0, up) * 0.85);',
          '  t.rgb = alb;',
          '}'].join('\n');
        fs = fs.replace(TEXL, TEXL + '\n' + GRADE);
        const FILLC = [
          '{',
          '  float lit = dot(vDif, vec3(0.3333));',
          '  float shd = 1.0 - smoothstep(0.12, 0.80, lit);',
          '  gl_FragColor.rgb += t.rgb * uVis322Fill * shd;',
          '}'].join('\n');
        fs = fs.replace(OUTL, OUTL + '\n' + FILLC);
        const HAZEC = '\n#ifdef USE_FOG\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, uVis322Haze, smoothstep(fogNear * 0.35, fogFar, fogDepth) * uVis322HazeK);\n#endif';
        if (fs.indexOf('#include <fog_fragment>') >= 0) { fs = fs.replace('#include <fog_fragment>', '#include <fog_fragment>' + HAZEC); U.fogPatched = (U.fogPatched || 0) + 1; }
        else U.nofogTA = 1;
        m.vertexShader = vs; m.fragmentShader = fs;
        m.uniforms.uVis322Fill = FILL; m.uniforms.uVis322Haze = HAZE; m.uniforms.uVis322HazeK = HAZEK;
        m.userData.__vis322ta = 1; m.needsUpdate = true;
        U.ta = true;
      } catch (e) { ERR('ta', e); }
    }
    patchTA();
    let tries = 0; const iv = setInterval(() => { hookAll(); patchTA(); if (++tries > 40) clearInterval(iv); }, 1500);

    /* ---- light, golden hour, distance haze ---- */
    const DAY_FILL = [0.78, 0.88, 1.0], DUSK_FILL = [0.95, 0.78, 0.82];
    const DAY_HAZE = new THREE.Color(0.62, 0.76, 0.95), DUSK_HAZE = new THREE.Color(1.0, 0.70, 0.42);
    if (typeof updateSky === 'function') {
      const base = updateSky;
      updateSky = function (dt) {
        const r = base.apply(this, arguments);
        try {
          if (typeof DIM !== 'undefined' && DIM && DIM.cur) { FILL.value.set(0, 0, 0); return r; }
          const dl = typeof daylight === 'number' ? daylight : 1;
          const cave = typeof caveL === 'number' ? caveL : 0;
          const wd = (typeof weather !== 'undefined' && weather && weather.dark) || 0;
          const p = typeof dayClock === 'number' && typeof CYCLE === 'number' ? dayClock / CYCLE : 0.25;
          const sy = Math.sin(p * Math.PI * 2);
          const low = Math.max(0, 1 - Math.abs(sy - 0.05) * 3.0);
          const clear = (1 - cave) * (1 - wd * 0.7);
          const k = dl * clear;
          const twi = Math.max(0, 1 - Math.abs(sy + 0.05) * 4.0) * clear;   // twilight just after sunset / before sunrise
          /* shadow fill colour */
          const fk = Math.min(1, dl * 1.3 + twi * 0.6) * clear;
          for (let i = 0; i < 3; i++) FILL.value.setComponent(i, (DAY_FILL[i] + (DUSK_FILL[i] - DAY_FILL[i]) * low) * fk * 0.55);
          if (typeof sunL !== 'undefined' && typeof hemi !== 'undefined') {
            if (k > 0.01) {
              if (sy > -0.05) {
                const warm = (0.12 + 0.30 * low) * k;
                sunL.color.r = Math.min(1, sunL.color.r * (1 + 0.05 * low));
                sunL.color.g *= 1 - 0.45 * warm; sunL.color.b *= 1 - 1.0 * warm;
              }
              hemi.color.r *= 1 - (0.12 + 0.10 * low) * k; hemi.color.g *= 1 - 0.03 * k; hemi.color.b = Math.min(1, hemi.color.b * (1 + 0.08 * k));
              hemi.intensity *= 1 + 0.10 * k;
              U.lightFrames++;
            }
          }
          /* distance haze */
          if (typeof scene !== 'undefined' && scene && scene.fog && scene.fog.color) {
            const day = Math.max(0, dl - low) * clear;
            if (day > 0.01) scene.fog.color.lerp(DAY_HAZE, 0.22 * day);
            const gh = low * Math.max(dl, 0.25) * clear;
            if (gh > 0.01) scene.fog.color.lerp(DUSK_HAZE, 0.60 * gh);
          }
          const hz = Math.max(0, dl - low) * clear;
          const hg = low * Math.max(dl, 0.25) * clear;
          if (hg > hz) { HAZE.value.set(1.0, 0.72, 0.42); HAZEK.value = 0.45 * hg; } else { HAZE.value.set(0.66, 0.80, 0.98); HAZEK.value = 0.30 * hz; }
        } catch (e) { ERR('light', e); }
        return r;
      };
    }
  } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
