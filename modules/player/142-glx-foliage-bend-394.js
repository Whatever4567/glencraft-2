
/* GLX-FOL394: walkable foliage + bend-over reaction when the player walks through it.
   1) Leaf / needle / bush / blossom blocks (and raised heather bushes) no longer block the player,
      except when they are the floor directly under the player's feet (so you can still stand on them).
      Trunks, stone, dirt and grass ground stay solid. Looking at / breaking foliage is unchanged (raycast uses getB).
   2) fol361 3D foliage (grass, bracken, gorse, heather, ferns, flowers...) and leaf/bush faces in the shared
      terrain mesh bend away from the player in the vertex shader. One uniform update per frame, no extra draws. */
(function () {
  'use strict';
  if (window.__folBend394) return;
  var U = window.__folBend394 = { ver: 394, solidWraps: 0, mats: 0, leafMats: 0, terrain: 0, frames: 0, err: null, leafLayers: [] };
  var FOL = new Uint8Array(1024);
  [4, 9, 134, 146, 147, 148, 149, 215, 240, 250, 252, 253, 402].forEach(function (b) { FOL[b] = 1; });
  var LEAF_IDS = [9, 134, 146, 147, 148, 149, 215, 240, 250, 252, 253, 402];

  /* ---------------- 1) walkable foliage ---------------- */
  function isFol(b) {
    if (!b) return false;
    if (FOL[b]) return true;
    try { if (typeof LEAFY !== 'undefined' && LEAFY && LEAFY[b]) return true; } catch (_) {}
    return false;
  }
  U.isFol = isFol;
  function hookSolid() {
    try {
      if (typeof solid !== 'function' || solid._fb394) return;
      var so = solid;
      var w = function (x, y, z) {
        var r = so.apply(this, arguments);
        if (!r) return r;
        try {
          if (y < 0 || y >= H) return r;
          var b = getB(x, y, z);
          if (!isFol(b)) return r;
          // floor directly under the feet stays solid so the player can stand on top of foliage
          if (typeof P !== 'undefined' && P && (y + 1) <= P.y + 0.3) return r;
          return false;
        } catch (_) { return r; }
      };
      w._fb394 = 1;
      solid = w;
      U.solidWraps++;
    } catch (e) { U.err = 'solid ' + e; }
  }

  /* ---------------- 2) bend shader ---------------- */
  var uni = {
    uPlayerBendPos: { value: new THREE.Vector3(0, -9999, 0) },
    uPlayerBendVel: { value: new THREE.Vector2(0, 0) },
    uBendTime: { value: 0 },
    uBendOn: { value: 1 }
  };
  var leafLay = { value: new Float32Array(32).fill(-1) };
  var leafN = { value: 0 };
  U.uni = uni;

  var BEND_PARS = [
    'uniform vec3 uPlayerBendPos;',
    'uniform vec2 uPlayerBendVel;',
    'uniform float uBendTime;',
    'uniform float uBendOn;',
    'uniform float uLeafLay394[32];',
    'uniform float uLeafLayN394;',
    'vec3 glxBend394(vec3 wp, float mask, float leafK) {',
    '  if (mask < 0.5 || uBendOn < 0.5) return vec3(0.0);',
    '  vec2 d = wp.xz - uPlayerBendPos.xz;',
    '  float dist = length(d);',
    '  float R = mix(2.8, 3.1, leafK);',
    '  if (dist >= R) return vec3(0.0);',
    '  float dyv = wp.y - uPlayerBendPos.y;',
    '  float vy = 1.0 - smoothstep(1.6, 3.2, abs(dyv - 0.6));',
    '  float f = smoothstep(R, 0.15, dist) * vy;',
    '  if (f <= 0.001) return vec3(0.0);',
    '  vec2 dir = dist > 0.001 ? d / dist : vec2(0.0, 1.0);',
    '  float h = clamp(dyv / 0.95, 0.0, 1.0);',
    '  h = h * h * (3.0 - 2.0 * h);',
    '  float sp = length(uPlayerBendVel);',
    '  float wob = sin(uBendTime * 8.5 + wp.x * 2.3 + wp.z * 1.9) * (0.05 + 0.07 * min(sp, 6.0) / 6.0);',
    '  vec2 side = vec2(-dir.y, dir.x);',
    '  float str = mix(1.55, 0.85, leafK);',
    '  vec2 push = (dir * str + side * wob) * f * h;',
    '  float down = f * h * mix(0.42, 0.22, leafK);',
    '  return vec3(push.x, -down, push.y);',
    '}'
  ].join('\n');

  function addUniforms(sh, leaf) {
    sh.uniforms.uPlayerBendPos = uni.uPlayerBendPos;
    sh.uniforms.uPlayerBendVel = uni.uPlayerBendVel;
    sh.uniforms.uBendTime = uni.uBendTime;
    sh.uniforms.uBendOn = uni.uBendOn;
    sh.uniforms.uLeafLay394 = leafLay;
    sh.uniforms.uLeafLayN394 = leafN;
  }
  function injectLambert(sh) {
    if (sh.vertexShader.indexOf('glxBend394') >= 0) return;
    addUniforms(sh, false);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND_PARS);
    var body = [
      '#include <begin_vertex>',
      '{',
      '  vec4 glxW394 = vec4(transformed, 1.0);',
      '  #ifdef USE_INSTANCING',
      '    glxW394 = instanceMatrix * glxW394;',
      '  #endif',
      '  glxW394 = modelMatrix * glxW394;',
      '  transformed += glxBend394(glxW394.xyz, 1.0, 0.0);',
      '}'
    ].join('\n');
    if (sh.vertexShader.indexOf('#include <begin_vertex>') >= 0) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', body);
  }
  function injectTerrain(sh) {
    if (sh.vertexShader.indexOf('glxBend394') >= 0) return;
    addUniforms(sh, true);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND_PARS);
    var body = [
      '#include <begin_vertex>',
      '{',
      '  float glxLeaf394 = 0.0;',
      '  for (int i = 0; i < 32; i++) { if (float(i) >= uLeafLayN394) break; if (abs(lay - uLeafLay394[i]) < 0.5) { glxLeaf394 = 1.0; break; } }',
      '  vec3 glxW394 = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      '  transformed += glxBend394(glxW394, glxLeaf394, 1.0);',
      '}'
    ].join('\n');
    if (sh.vertexShader.indexOf('#include <begin_vertex>') >= 0) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', body);
  }
  function hookMat(m, kind) {
    if (!m || m.userData.fb394) return;
    m.userData.fb394 = 1;
    var prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      try { if (typeof prev === 'function') prev.call(this, sh, r); } catch (_) {}
      try { if (kind === 'terrain') injectTerrain(sh); else injectLambert(sh); } catch (e) { U.err = 'inject ' + e; }
    };
    m.customProgramCacheKey = function () { var k = ''; try { k = prevKey ? String(prevKey.call(this)) : ''; } catch (_) {} return k + '|fb394'; };
    m.needsUpdate = true;
    if (kind === 'terrain') U.terrain++; else if (kind === 'leaf') U.leafMats++; else U.mats++;
  }
  function hookMats() {
    try {
      var fm = null;
      // fol361 material: the one tagged userData.fol361
      if (typeof scene !== 'undefined' && scene) {
        scene.traverse(function (o) {
          if (!o.isMesh || !o.userData || !o.userData.fol3d361) return;
          var m = o.material; if (m && m.userData && m.userData.fol361) hookMat(m, 'fol');
        });
      }
      // leaf / bush block materials that keep their own mesh
      if (typeof BLOCK_MATS !== 'undefined') {
        for (var i = 0; i < LEAF_IDS.length; i++) {
          var bm = BLOCK_MATS[LEAF_IDS[i]]; if (!bm) continue;
          [].concat(bm).forEach(function (m) { if (m && (m.isMeshLambertMaterial || m.isMeshPhongMaterial)) hookMat(m, 'leaf'); });
        }
      }
      // shared terrain material (merged leaves / bushes)
      var ta = window.__TA && window.__TA.mat;
      if (ta && ta.vertexShader && ta.vertexShader.indexOf('attribute float lay') >= 0) hookMat(ta, 'terrain');
    } catch (e) { U.err = 'mats ' + e; }
  }
  function refreshLeafLayers() {
    try {
      var TA = window.__TA; if (!TA || typeof TA.layers !== 'function') return;
      var arr = leafLay.value, n = 0, seen = {};
      for (var i = 0; i < LEAF_IDS.length; i++) {
        var L = null; try { L = TA.layers(LEAF_IDS[i]); } catch (_) {}
        if (!L) continue;
        for (var k = 0; k < L.length; k++) { var v = L[k]; if (v == null || seen[v] || n >= 32) continue; seen[v] = 1; arr[n++] = v; }
      }
      for (var q = n; q < 32; q++) arr[q] = -1;
      leafN.value = n;
      U.leafLayers = Array.prototype.slice.call(arr, 0, n);
    } catch (e) { U.err = 'layers ' + e; }
  }

  /* ---------------- per-frame uniform update (inside the existing render call) ---------------- */
  var lastX = null, lastZ = null, lastT = 0, scanT = 0, vx = 0, vz = 0;
  function tick() {
    try {
      hookSolid();
      var now = performance.now();
      if (now - scanT > 700) { scanT = now; hookMats(); refreshLeafLayers(); }
      if (typeof P === 'undefined' || !P) return;
      var dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0.016; lastT = now;
      if (lastX !== null && dt > 0) {
        var nvx = (P.x - lastX) / dt, nvz = (P.z - lastZ) / dt;
        if (Math.abs(nvx) < 40 && Math.abs(nvz) < 40) { var a = Math.min(1, dt * 8); vx += (nvx - vx) * a; vz += (nvz - vz) * a; }
      }
      lastX = P.x; lastZ = P.z;
      uni.uPlayerBendPos.value.set(P.x, P.y, P.z);
      uni.uPlayerBendVel.value.set(vx, vz);
      uni.uBendTime.value = now / 1000;
      var off = false;
      try { off = (typeof SET !== 'undefined' && SET && !!SET.noFoliage); } catch (_) {}
      uni.uBendOn.value = off ? 0 : 1;
      U.frames++;
    } catch (e) { U.err = 'tick ' + e; }
  }
  function hookRender() {
    try {
      if (typeof renderer === 'undefined' || !renderer || !renderer.render) return;
      if (renderer.render._fb394) { renderer._fb394Installed = 1; return; }
      /* Root lag fix: the 1 s maintenance interval re-ran this hook whenever another script had wrapped
         renderer.render on top, which hid _fb394 and stacked a fresh duplicate wrapper every time (the mob-lag
         governor did the same, so the two kept leap-frogging and the per-frame render chain grew without bound).
         Once installed, this hook stays in the chain underneath later wrappers, so never install it twice. */
      if (renderer._fb394Installed) return;
      var rr = renderer.render;
      var w = function (sc, cam) { if (typeof camera !== 'undefined' && cam === camera) tick(); return rr.apply(this, arguments); };
      w._fb394 = 1;
      renderer.render = w;
      renderer._fb394Installed = 1;
    } catch (e) { U.err = 'render ' + e; }
  }
  hookSolid(); hookRender();
  var iv = setInterval(function () { hookSolid(); hookRender(); hookMats(); }, 1000);
  U.stop = function () { clearInterval(iv); };
})();
