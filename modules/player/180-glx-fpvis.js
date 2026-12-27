
/* ===================== GLX-FPVIS (Visualz): First-Person Viewmodel Visual Realism.
   Works ONLY on the clean v1.2.333 viewmodel rig (scene group 'glx_fp_viewmodel_333'); never touches the old arm rig,
   never touches geometry, poses, animation or camera bob.
   1) World-synced Highland lighting: the viewmodel key / sky / fill lights follow the live sun direction (in camera space),
      daylight, dusk warmth, night cool, torch warmth and rain gloom.
   2) Material response via cloned viewmodel materials (originals untouched): warm skin wrap + subsurface tint, cloth / wood
      fibre grain with soft oil sheen, forged-metal sun glint + cool sky rim, crevice AO from screen-space normal curvature,
      rain-wet gloss, underwater blue-teal depth tint with animated caustics, wet sheen just after leaving water.
   3) Swimming look: richer underwater depth tint + gentle animated caustic shimmer overlay (CSS only, 0 draw calls).
   4) Phone sharpness: viewmodel texture maps get up to 8x anisotropic filtering (0 extra draw calls, 0 pixel-ratio change).
   Off-switch: ?noFpVis=1, window.__noFpVis = true, localStorage.glen_fpvis = 'off'. When off nothing is hooked.
   Cost: 0 extra draw calls, 0 extra textures, 0 per-frame scene.traverse (small rig walk every 12 frames), compile-once programs. */
(function glxFpVis(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var lsOff = false; try { lsOff = W.localStorage && W.localStorage.getItem('glen_fpvis') === 'off'; } catch (_) {}
  var off = qs.indexOf('noFpVis=1') >= 0 || !!W.__noFpVis || lsOff;
  var V = W.__fpVis = { ver: 'GLX-FPVIS', on: off ? 0 : 1, hooked: 0, vmFrames: 0, mats: 0, clones: 0, aniso: 0, lights: 0, uw: 0, wet: 0, day: 1, err: null, progs: 0 };
  if (off) return;
  var ERR = function (w, e) { if (!V.err) V.err = w + ': ' + String((e && e.message) || e).slice(0, 160); };

  var UNI = {
    uFpSun: { value: null }, uFpSunCol: { value: null }, uFpSky: { value: null },
    uFpDay: { value: 1 }, uFpWet: { value: 0 }, uFpUw: { value: 0 }, uFpTime: { value: 0 }, uFpTorch: { value: 0 }, uFpKind: { value: 4 }
  };
  var T3 = function () { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; };

  var VERT_HEAD = 'varying vec3 vFpN;\nvarying vec3 vFpP;\n';
  var FRAG_HEAD = [
    'varying vec3 vFpN;', 'varying vec3 vFpP;',
    'uniform vec3 uFpSun;', 'uniform vec3 uFpSunCol;', 'uniform vec3 uFpSky;',
    'uniform float uFpDay;', 'uniform float uFpWet;', 'uniform float uFpUw;', 'uniform float uFpTime;', 'uniform float uFpTorch;', 'uniform float uFpKind;', ''
  ].join('\n');
  var FRAG_BODY = [
    '{',
    '  float fpNl = dot(vFpN, vFpN);',
    '  vec3 fpN = vFpN * inversesqrt(max(fpNl, 1e-6));',
    '  float fpVl = dot(vFpP, vFpP);',
    '  vec3 fpV = -vFpP * inversesqrt(max(fpVl, 1e-6));',
    '  vec3 fpL = uFpSun;',
    '  vec3 fpHv = fpL + fpV;',
    '  float fpHl = dot(fpHv, fpHv);',
    '  fpHv *= inversesqrt(max(fpHl, 1e-6));',
    '  float ndl = dot(fpN, fpL);',
    '  float ndh = max(dot(fpN, fpHv), 0.0);',
    '  float ndv = max(dot(fpN, fpV), 0.0);',
    '  float upK = fpN.y * 0.5 + 0.5;',
    '  vec3 dNx = dFdx(fpN);',
    '  vec3 dNy = dFdy(fpN);',
    '  float curv = clamp((length(dNx) + length(dNy)) * 3.0, 0.0, 1.0);',
    '  float fr = 1.0 - ndv; fr = fr * fr;',
    '  float s2 = ndh * ndh; float s4 = s2 * s2; float s8 = s4 * s4; float s16 = s8 * s8; float s32 = s16 * s16; float s64 = s32 * s32;',
    '  float k = uFpKind;',
    '  float skinK = 1.0 - step(0.5, k);',
    '  float clothK = step(0.5, k) * (1.0 - step(1.5, k));',
    '  float woodK = step(1.5, k) * (1.0 - step(2.5, k));',
    '  float metK = step(2.5, k) * (1.0 - step(3.5, k));',
    '  float othK = step(3.5, k);',
    '  vec3 col = gl_FragColor.rgb;',
    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));',
    // crevice AO / grounded contrast
    '  col *= 1.0 - curv * (0.24 * skinK + 0.18 * clothK + 0.18 * woodK + 0.12 * metK + 0.14 * othK);',
    '  col = mix(vec3(lum), col, 1.0 + 0.06 * (1.0 - metK));',
    // skin: warm wrap softness + subsurface tint on the shadow side
    '  float wrap = clamp((ndl + 0.55) / 1.55, 0.0, 1.0);',
    '  float dayC = uFpDay * (1.0 - uFpUw);',
    '  float form = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);',
    '  float armK = skinK + clothK;',
    '  col *= mix(1.0, 0.86 + 0.22 * wrap, skinK);',
    '  col *= mix(1.0, mix(0.74, 1.07, form), dayC * (0.85 * skinK + 0.70 * clothK));',
    '  col = mix(col, col * vec3(0.84, 0.90, 1.04), (1.0 - form) * dayC * 0.55 * armK);',
    '  col += uFpSunCol * form * form * 0.045 * dayC * armK;',
    '  col += vec3(0.16, 0.045, 0.022) * skinK * (1.0 - wrap) * (0.35 + 0.65 * uFpDay) * lum * 1.6;',
    '  col += uFpSunCol * skinK * s16 * 0.07 * max(ndl, 0.0);',
    // cloth: woven fibre, soft sky sheen
    '  float fib = sin(vFpP.x * 900.0) * sin(vFpP.y * 900.0 + vFpP.z * 300.0);',
    '  col *= 1.0 + fib * 0.035 * clothK;',
    '  col += uFpSky * clothK * fr * 0.10 * (0.3 + 0.7 * uFpDay);',
    // wood: long grain along the handle + subtle oil sheen
    '  float gr = sin(vFpP.x * 520.0 + vFpP.z * 210.0 + sin(vFpP.y * 90.0) * 1.7);',
    '  col *= 1.0 + gr * 0.08 * woodK;',
    '  col *= mix(1.0, mix(0.78, 1.10, form), dayC * woodK * 0.8);',
    '  col *= vec3(1.0 + 0.05 * dayC * woodK, 1.0, 1.0 - 0.04 * dayC * woodK);',
    '  col += uFpSunCol * woodK * s16 * 0.16 * max(ndl, 0.0);',
    // metal: crisp sun glint + cool sky rim sheen
    '  col += uFpSunCol * metK * (s64 * 1.25 + s32 * 0.10) * clamp(ndl * 0.5 + 0.5, 0.0, 1.0) * (0.25 + 0.75 * uFpDay);',
    '  col *= mix(1.0, mix(0.82, 1.08, form), dayC * metK * 0.6);',
    '  col += uFpSky * metK * fr * fr * 0.55 * (0.3 + 0.7 * uFpDay);',
    '  col = mix(col, col * (0.92 + 0.16 * upK), metK * 0.6);',
    // other held items (blocks, stone): mild sun sheen
    '  col += uFpSunCol * othK * s16 * 0.05 * max(ndl, 0.0);',
    // sky bounce on upward faces
    '  col += uFpSky * upK * 0.035 * (0.3 + 0.7 * uFpDay);',
    // rain-wet / post-swim gloss: slightly deeper albedo, sharper highlight
    '  float wet = uFpWet;',
    '  col *= mix(1.0, 0.88, wet * (1.0 - metK * 0.5));',
    '  col += mix(uFpSky, uFpSunCol, 0.5) * wet * (s32 * 0.45 + fr * 0.12) * (0.3 + 0.7 * uFpDay);',
    // underwater depth tint + animated caustic shimmer on the viewmodel
    '  float c1 = sin(vFpP.x * 70.0 + uFpTime * 1.7 + sin(vFpP.y * 55.0 - uFpTime * 1.1));',
    '  float c2 = sin(vFpP.y * 63.0 - uFpTime * 1.3 + sin(vFpP.z * 48.0 + uFpTime * 0.8));',
    '  float caus = max(c1 * c2, 0.0); caus = caus * caus;',
    '  col = mix(col, col * vec3(0.50, 0.70, 0.74) + vec3(0.012, 0.030, 0.026), uFpUw * 0.7);',
    '  col += vec3(0.20, 0.28, 0.30) * caus * uFpUw * (0.35 + 0.65 * upK) * (0.3 + 0.7 * uFpDay);',
    // warm torch glow (#ff9b42) with subtle flicker: held torch, night, underground
    '  float fl1 = sin(uFpTime * 9.3); float fl2 = sin(uFpTime * 14.7 + 1.3);',
    '  float flick = 0.88 + 0.08 * fl1 + 0.04 * fl2;',
    '  float tdl = clamp(fpN.z * 0.45 + fpN.y * 0.25 + 0.55, 0.0, 1.0);',
    '  col += vec3(1.0, 0.33, 0.055) * uFpTorch * flick * tdl * (0.10 + 0.22 * lum) * (1.0 - uFpUw * 0.6);',
    // highlight guard: soft shoulder above 1.0 so bright sun glints never clip to flat white',
    '  vec3 over = max(col - 0.92, vec3(0.0));',
    '  col = min(col, vec3(0.92)) + over / (vec3(1.0) + over * 2.2);',
    '  gl_FragColor.rgb = col;',
    '}'
  ].join('\n');

  function getHeldG() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }
  function isArmMesh(mesh) {
    var h = getHeldG(), o = mesh, arm = false;
    while (o) {
      if (h && o === h) return false;               // held item (lives under the grip socket)
      var n = o.name ? String(o.name) : '';
      if (n.indexOf('vm333_') === 0) arm = true;
      o = o.parent;
    }
    return arm;
  }
  function kindOf(mesh, mat, inRig) {
    var c = mat && mat.color;
    if (isArmMesh(mesh)) {
      if (mat && mat.isMeshStandardMaterial) {        // v1.2.334 textured skin / linen / nails
        var ro = typeof mat.roughness === 'number' ? mat.roughness : 0.8;
        if (mat.map && ro >= 0.85) return 1;          // woven linen sleeve / cuff
        return 0;                                      // skin / nails
      }
      if (c) {
        var r = c.r, g = c.g, b = c.b;
        if (r > 0.55 && g > 0.50 && b > 0.40) return 1;
        if (r > 0.08 && r < 0.2 && g < 0.07 && b < 0.03) return 2;
        if (r > 0.12 && r < 0.25 && g > 0.10 && b > 0.05 && b < 0.12 && !mat.map) return 1;
        return 0;
      }
      return 0;
    }
    var nm = ((mesh && mesh.name) || '') + ' ' + ((mat && mat.name) || '');
    nm = nm.toLowerCase();
    var kind = String((W.__fpVm333 && W.__fpVm333.lastKind) || '');
    if (/wood|handle|haft|stick|grip|shaft|bark|leather/.test(nm)) return 2;
    if (/metal|iron|steel|silver|gold|blade|head|diamond|bronze|copper/.test(nm)) return 3;
    if (c) {
      var mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b);
      var sat = mx > 1e-4 ? (mx - mn) / mx : 0;
      if (c.r > c.g && c.g > c.b && sat > 0.3 && c.r < 0.6) return 2; // brown -> wood handle
      if (sat < 0.22 && mx > 0.25) return 3;                    // grey / silver -> metal
    }
    if (kind === 'sword' || kind === 'pick' || kind === 'axe' || kind === 'shovel' || kind === 'hoe') return 3;
    return 4;
  }

  var clones = [];   // {mesh, orig, list}

  function patchMat(src, mesh, inRig) {
    if (!src || !src.isMaterial) return src;
    if (src.userData && src.userData.__fpVisClone) return src;
    var m = src.clone();
    if (!m.userData) m.userData = {};
    m.userData.__fpVisClone = 1;
    m.userData.__mcSkip = 1;
    var kind = kindOf(mesh, src, inRig);
    var ku = { value: kind };
    var prev = src.onBeforeCompile;
    var prevKey = src.customProgramCacheKey;
    m.onBeforeCompile = function (sh, rr) {
      try {
        if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(this, sh, rr);
      } catch (_) {}
      try {
        for (var u in UNI) sh.uniforms[u] = UNI[u];
        sh.uniforms.uFpKind = ku;
        var vs = sh.vertexShader, fs = sh.fragmentShader;
        if (vs.indexOf('vFpN') < 0) {
          vs = VERT_HEAD + vs;
          var anchor = vs.indexOf('#include <fog_vertex>') >= 0 ? '#include <fog_vertex>' : '#include <project_vertex>';
          if (vs.indexOf('transformedNormal') >= 0 && vs.indexOf('mvPosition') >= 0) vs = vs.replace(anchor, anchor + '\n  float fpNlV = dot(transformedNormal, transformedNormal);\n  vFpN = transformedNormal * inversesqrt(max(fpNlV, 1e-8));\n  vFpP = mvPosition.xyz;');
          else vs = vs.replace(anchor, anchor + '\n  vFpN = vec3(0.0, 0.35, 0.94);\n  vFpP = vec3(0.0, 0.0, -0.5);');
        }
        if (fs.indexOf('uFpKind') < 0) {
          if (fs.indexOf('GL_OES_standard_derivatives') < 0) fs = '#ifdef GL_OES_standard_derivatives\n#extension GL_OES_standard_derivatives : enable\n#endif\n' + fs;
          fs = FRAG_HEAD + fs;
          var fa = fs.indexOf('#include <tonemapping_fragment>') >= 0 ? '#include <tonemapping_fragment>' :
                   (fs.indexOf('#include <encodings_fragment>') >= 0 ? '#include <encodings_fragment>' : '#include <dithering_fragment>');
          fs = fs.replace(fa, FRAG_BODY + '\n  ' + fa);
        }
        sh.vertexShader = vs; sh.fragmentShader = fs;
        V.progs++;
      } catch (e) { ERR('shader', e); }
    };
    m.customProgramCacheKey = function () {
      var base = '';
      try { base = prevKey ? prevKey.call(src) : ''; } catch (_) {}
      return base + '|glxfpvis';
    };
    m.needsUpdate = true;
    // sharpness: anisotropic filtering on viewmodel maps
    try {
      var T = T3();
      var rd = getRenderer();
      if (m.map && rd && rd.capabilities) {
        var want = Math.min(8, rd.capabilities.getMaxAnisotropy() || 1);
        if ((m.map.anisotropy || 1) < want) { m.map.anisotropy = want; m.map.needsUpdate = true; V.aniso++; }
      }
    } catch (_) {}
    clones.push(m);
    V.clones++;
    return m;
  }

  function getRenderer() { try { return typeof renderer !== 'undefined' ? renderer : (W.renderer || null); } catch (_) { return null; } }
  function getCamera() { try { return typeof camera !== 'undefined' ? camera : (W.camera || null); } catch (_) { return null; } }
  function getScene() { try { return typeof scene !== 'undefined' ? scene : (W.scene || null); } catch (_) { return null; } }

  function upgradeMesh(o, inRig) {
    if (!o.isMesh || !o.material) return;
    var m = o.material;
    if (Array.isArray(m)) {
      var all = true;
      for (var i = 0; i < m.length; i++) if (!(m[i] && m[i].userData && m[i].userData.__fpVisClone)) all = false;
      if (all) return;
      if (!o.userData) o.userData = {};
      if (!o.userData.__fpVisOrig) { o.userData.__fpVisOrig = m; clones_owner(o); }
      var arr = [];
      for (var j = 0; j < m.length; j++) arr.push(m[j] && m[j].userData && m[j].userData.__fpVisClone ? m[j] : patchMat(m[j], o, inRig));
      o.material = arr;
    } else {
      if (m.userData && m.userData.__fpVisClone) return;
      if (!o.userData) o.userData = {};
      o.userData.__fpVisOrig = m; clones_owner(o);
      o.material = patchMat(m, o, inRig);
    }
    V.mats++;
  }
  var owners = [];
  function clones_owner(o) { if (owners.indexOf(o) < 0) owners.push(o); }

  function walkRig(o, inRig) {
    upgradeMesh(o, inRig);
    var ch = o.children;
    for (var i = 0; i < ch.length; i++) walkRig(ch[i], inRig);
  }

  // ---- lighting sync ----
  var L = { hemi: null, key: null, fill: null };
  var sunV = null, tmpV = null, HC_DUSK = null;
  var wetT = 0, wasUw = false, lastT = 0;
  var L0 = null;
  function saveLights() {
    if (!L.key && !L.hemi) return;
    L0 = {};
    if (L.key) L0.key = { c: L.key.color.clone(), i: L.key.intensity, p: L.key.position.clone() };
    if (L.hemi) L0.hemi = { c: L.hemi.color.clone(), g: L.hemi.groundColor.clone(), i: L.hemi.intensity };
    if (L.fill) L0.fill = { c: L.fill.color.clone(), i: L.fill.intensity, p: L.fill.position.clone() };
  }
  function restoreLights() {
    if (!L0) return;
    try {
      if (L.key && L0.key) { L.key.color.copy(L0.key.c); L.key.intensity = L0.key.i; L.key.position.copy(L0.key.p); }
      if (L.hemi && L0.hemi) { L.hemi.color.copy(L0.hemi.c); L.hemi.groundColor.copy(L0.hemi.g); L.hemi.intensity = L0.hemi.i; }
      if (L.fill && L0.fill) { L.fill.color.copy(L0.fill.c); L.fill.intensity = L0.fill.i; L.fill.position.copy(L0.fill.p); }
    } catch (e) { ERR('restoreLights', e); }
  }
  function findLights(vm) {
    L.hemi = L.key = L.fill = null;
    var ch = vm.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (c.isHemisphereLight) L.hemi = c;
      else if (c.isDirectionalLight) { if (!L.key) L.key = c; else if (!L.fill) L.fill = c; }
    }
    V.lights = (L.hemi ? 1 : 0) + (L.key ? 1 : 0) + (L.fill ? 1 : 0);
  }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }

  function syncLights(vm) {
    var T = T3(); if (!T) return;
    if (!UNI.uFpSun.value) {
      UNI.uFpSun.value = new T.Vector3(0.4, 0.8, 0.45);
      UNI.uFpSunCol.value = new T.Color(1, 0.95, 0.86);
      UNI.uFpSky.value = new T.Color(0.62, 0.74, 0.9);
      sunV = new T.Vector3(); tmpV = new T.Vector3();
    }
    if (!L.key || L.key.parent !== vm) findLights(vm);
    var dl = 1; try { dl = num(daylight, 1); } catch (_) {}
    var wd = 0; try { wd = (typeof weather !== 'undefined' && weather) ? num(weather.dark, 0) : 0; } catch (_) {}
    var cave = 0; try { cave = num(caveK, 0); } catch (_) {}
    var sd = null; try { sd = (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.sunDir) ? skyUniforms.sunDir.value : null; } catch (_) {}
    if (sd) sunV.copy(sd); else sunV.set(0.3, 1, 0.2);
    if (sunV.lengthSq() < 1e-6) sunV.set(0, 1, 0);
    sunV.normalize();
    var night = sunV.y < -0.05;
    if (night) sunV.negate();                 // moon is opposite the sun
    sunV.y = Math.max(sunV.y, 0.08);
    sunV.normalize();
    // world -> camera space (viewmodel lives in camera space, vm camera at origin looking -Z)
    var cam = getCamera();
    if (cam) {
      var e = cam.matrixWorldInverse.elements;
      var x = sunV.x, y = sunV.y, z = sunV.z;
      tmpV.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z);
      if (tmpV.lengthSq() > 1e-6) tmpV.normalize(); else tmpV.copy(sunV);
    } else tmpV.copy(sunV);
    UNI.uFpSun.value.copy(tmpV);

    var sy = sd ? sd.y : 1;
    var dusk = Math.max(0, 1 - Math.abs(sy - 0.04) * 4.5) * (1 - wd);
    if (!L0) saveLights();
    var torch = 0;
    try { var sid = typeof selId !== 'undefined' ? +selId : 0; if (sid === 67 || sid === 257) torch = 1; } catch (_) {}
    var uw = 0; try { uw = W.__uw ? 1 : 0; } catch (_) {}

    if (L.key) {
      L.key.position.copy(tmpV).multiplyScalar(3);
      var kr = 1.0, kg = 0.94 - 0.22 * dusk, kb = 0.85 - 0.38 * dusk;
      if (night) { kr = 0.70; kg = 0.78; kb = 1.0; }
      if (torch) { kr = 1.0; kg = 0.80; kb = 0.55; L.key.color.setHex(0xff9b42); kr = L.key.color.r; kg = L.key.color.g; kb = L.key.color.b; }
      if (!torch) L.key.color.setRGB(kr, kg, kb); if (!night && !torch) L.key.color.setHex(dusk > 0.35 ? 0xffc58a : 0xffe8c4);
      var ki = night ? 0.34 : (0.50 + 0.62 * dl);
      ki *= (1 - wd * 0.55) * (1 - cave * 0.55);
      if (torch) ki = Math.max(ki, 0.55);
      if (uw) ki *= 0.75;
      L.key.intensity = ki;
      UNI.uFpSunCol.value.copy(L.key.color);
    }
    if (L.hemi) {
      if (night) { L.hemi.color.setRGB(0.42, 0.50, 0.72); L.hemi.groundColor.setRGB(0.16, 0.18, 0.22); }
      else { L.hemi.color.setHex(0x9ab4cc); if (dusk > 0.05) L.hemi.color.lerp(HC_DUSK || (HC_DUSK = new (T3()).Color(0xd9a27a)), dusk * 0.45); L.hemi.groundColor.setHex(0x4a463d); }
      var hi = night ? 0.50 : (0.50 + 0.30 * dl);
      hi *= (1 - wd * 0.3) * (1 - cave * 0.45);
      if (torch) hi = Math.max(hi, 0.62);
      L.hemi.intensity = hi;
      UNI.uFpSky.value.copy(L.hemi.color);
    }
    if (L.fill) {
      L.fill.position.set(-tmpV.x * 2.5, 0.6, -tmpV.z * 2.5 + 1.0);
      L.fill.color.setHex(night ? 0x8c9ec4 : 0xb8d0e8);
      L.fill.intensity = (night ? 0.16 : 0.26) * (1 - wd * 0.3);
    }

    // wetness: rain, underwater, and a short drip-dry after leaving water
    var now = (W.performance && performance.now) ? performance.now() * 0.001 : 0;
    var dt = lastT ? Math.min(0.1, now - lastT) : 0.016; lastT = now;
    if (wasUw && !uw) wetT = 6.0;
    wasUw = !!uw;
    if (wetT > 0) wetT = Math.max(0, wetT - dt);
    var raining = 0; try { raining = (typeof weather !== 'undefined' && weather && weather.type && weather.type !== 'clear' && weather.type !== 'snow' && !W.__snowing) ? 1 : 0; } catch (_) {}
    var wet = Math.max(uw ? 0.85 : 0, raining ? 0.55 * (1 - cave) : 0, wetT / 6.0 * 0.8);
    UNI.uFpWet.value += (wet - UNI.uFpWet.value) * Math.min(1, dt * 3);
    UNI.uFpUw.value += (uw - UNI.uFpUw.value) * Math.min(1, dt * 4);
    UNI.uFpTime.value = now % 3600;
    var tTarget = torch ? 1.0 : Math.max((1 - dl) * 0.55 * (1 - wd * 0.5), cave * 0.7);
    if (night && !torch) tTarget = Math.max(tTarget, 0.4);
    UNI.uFpTorch.value += (tTarget - UNI.uFpTorch.value) * Math.min(1, dt * 2.5);
    V.torch = +UNI.uFpTorch.value.toFixed(2);
    UNI.uFpDay.value = dl;
    V.day = +dl.toFixed(2); V.uw = uw; V.wet = +UNI.uFpWet.value.toFixed(2);
    updateOverlay(uw, dl, now);
  }

  // ---- underwater overlay (CSS only) ----
  var ov = null, st = null;
  function ensureOverlay() {
    if (ov || !document.body) return;
    st = document.createElement('style');
    st.id = 'glx-fpvis-css';
    st.textContent = '#glxFpVisUw{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .45s ease;' +
      'background:radial-gradient(ellipse at 50% 45%,rgba(68,82,88,0) 35%,rgba(24,34,32,.40) 100%);}' +
      '#glxFpVisUw i{position:absolute;inset:-12%;display:block;opacity:.55;' +
      'background:repeating-radial-gradient(ellipse at 30% 20%,rgba(164,186,217,.10) 0 3px,rgba(164,186,217,0) 3px 26px),' +
      'repeating-radial-gradient(ellipse at 70% 80%,rgba(142,168,194,.08) 0 2px,rgba(142,168,194,0) 2px 34px);' +
      'animation:glxFpVisCaus 9s ease-in-out infinite alternate;}' +
      '@keyframes glxFpVisCaus{0%{transform:translate3d(0,0,0) scale(1);}50%{transform:translate3d(2.2%,-1.6%,0) scale(1.04);}100%{transform:translate3d(-1.8%,1.4%,0) scale(1.01);}}';
    document.head.appendChild(st);
    ov = document.createElement('div');
    ov.id = 'glxFpVisUw';
    ov.appendChild(document.createElement('i'));
    document.body.appendChild(ov);
  }
  var ovShown = -1;
  function updateOverlay(uw, dl, now) {
    try {
      var fp = 1; try { fp = (typeof camMode !== 'undefined' ? (camMode | 0) === 0 : true) ? 1 : 0; } catch (_) {}
      var want = uw && fp ? 1 : 0;
      if (want && !ov) ensureOverlay();
      if (!ov) return;
      if (want !== ovShown) { ov.style.opacity = want ? String(0.55 + 0.35 * dl) : '0'; ovShown = want; }
    } catch (e) { ERR('overlay', e); }
  }

  // ---- render hook ----
  var tick = 0, vmRig = null;
  function isVmScene(sc) {
    if (!sc || sc === getScene() || !sc.children) return null;
    var ch = sc.children;
    for (var i = 0; i < ch.length; i++) if (ch[i] && ch[i].name === 'glx_fp_viewmodel_333') return ch[i];
    return null;
  }
  function install() {
    try {
      if (W.__noFpVis) return;
      var rd = getRenderer();
      if (V.__renderHooked || !rd || typeof rd.render !== 'function' || rd.render.__fpVis) return;
      V.__renderHooked = 1;
      var vm333 = W.__fpVm333;
      if (!vm333 || !vm333.hooked || !vm333.hooked.render) return;   // wait until the 333 rig owns the pass
      var prev = rd.render;
      var wrapped = function (sc, ca) {
        var rig = null;
        try { rig = isVmScene(sc); } catch (_) {}
        if (rig && W.__noFpVis && V.on) { try { restoreAll(); } catch (_) {} }
        if (rig && V.on && !W.__noFpVis) {
          try {
            vmRig = rig;
            if ((tick++ % 12) === 0) walkRig(rig, true);
            syncLights(sc);
            V.vmFrames++;
          } catch (e) { ERR('vm', e); }
        }
        return prev.apply(this, arguments);
      };
      for (var k in prev) try { wrapped[k] = prev[k]; } catch (_) {}
      wrapped.__fpVis = true;
      rd.render = wrapped;
      V.hooked = 1;
    } catch (e) { ERR('install', e); }
  }
  function restoreAll() {
    try {
      for (var i = 0; i < owners.length; i++) {
        var o = owners[i];
        if (o.userData && o.userData.__fpVisOrig) { o.material = o.userData.__fpVisOrig; o.userData.__fpVisOrig = null; }
      }
      owners.length = 0;
      if (ov) ov.style.opacity = '0';
      restoreLights();
      var rd = getRenderer();
      if (rd && rd.render && rd.render.__fpVis) { /* leave wrapper; it becomes a no-op below */ }
      V.on = 0;
    } catch (e) { ERR('restore', e); }
  }
  V.restore = restoreAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
  var n = 0;
  var iv = setInterval(function () {
    if (W.__noFpVis && V.on) { restoreAll(); clearInterval(iv); return; }
    install();
    if (++n > 300 || V.hooked) clearInterval(iv);
  }, 400);
})(typeof window !== 'undefined' ? window : this);
