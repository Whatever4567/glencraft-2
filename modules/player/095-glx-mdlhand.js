
/* GLX-MDLHAND (v1.2.191, Modelz): realistic skin on the first-person empty hand (and every FP hold).
   What draws the FP hand today: the hands-fp-1285 GLOVE clone of the third-person player hand
   (SkinnedMesh "GLOVE_|_<side>_articulated_finger_0_1", material HeadSkin_CC0_toned, MeshStandardMaterial,
   2048 head-skin atlas), on the __fpa wrist, coming out of the Scottish_Linen cuff. 1285 grades it to a flat
   desaturated cream with very faint shader cues, which reads as smooth plastic.
   This patch keeps the mesh, bones, names, rest pose, weights, seats and grip poses exactly as they are and
   swaps only the material on the FP glove (through 1285's own material lock) for a clone of it with:
   - a natural light-tan skin tone rebuilt from the head-skin texel (no cream desaturation), with redder
     knuckles and fingertips, pinker palm, tan back of hand, faint blue-green veins and mottling;
   - a procedural, tileable 512 px skin detail texture (pores + polygonal skin micro-relief + mottle + water
     droplets; generated for Glencraft, CC0, tools/hand-source/gen_hand_skin_mdl.py), mapped triplanar in
     bind space so it sticks to the skin when the fingers bend; turned into a bump with screen derivatives
     together with stronger knuckle domes, knuckle creases, tendons, veins and palm lines from 1285's
     baked hand coordinates;
   - nails: pinker bed, pale free edge, darker cuticle line, glossier than skin;
   - cheap subsurface warmth: a red-shifted wrap fill and a soft rim (a few ALU ops, no extra passes);
   - wet mode: window.__rainWet (0-1) if defined, else the rain patch's own wetness (__rain1471.wet);
     raises gloss, darkens the skin a little, beads droplets (bump + tiny glints).
   One shared material per source material, one texture, no per-frame allocations (a 250 ms sync).
   window.__noMdlHand = true puts the 1285 material back (switches live). */
(function mdlHand(W) {
  const U = W.__mdlHand = {err: null, on: 0, ready: 0, mats: 0, meshes: 0, swaps: 0, wet: 0, wetSrc: '', L: 0,
    TEX: 'assets/tex/hand-skin-detail-mdl.webp',
    TILE: 0.022,        // metres of skin per pore tile
    DROP: 0.055,        // metres per droplet tile
    MICRO: 0.00014,     // micro bump height (m)
    SHAPE: 0.00070,     // knuckle / tendon / vein bump height (m)
    WARM: 0.55, ROUGH: 0.58, NAIL_ROUGH: 0.26};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  let tex = null, tick = 0; const made = new Map(); const meshes = [];
  const uni = {uMdlTex: {value: null}, uMdlScale: {value: 40}, uMdlDropScale: {value: 30}, uMdlWet: {value: 0},
    uMdlMicro: {value: U.MICRO}, uMdlShape: {value: U.SHAPE}, uMdlWarm: {value: 0.55}};
  function loadTex() {
    const T = W.THREE; if (!T || tex) return;
    tex = new T.TextureLoader().load(U.TEX, t => { t.needsUpdate = true; U.ready = 1; }, undefined, e => ERR('tex', e));
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.anisotropy = 4; tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter;   // data texture: linear, not sRGB
    uni.uMdlTex.value = tex;
  }
  const VERT_DECL = '\nvarying vec3 vMdlP;\nvarying vec3 vMdlN;';
  const FRAG_DECL = `
varying vec3 vMdlP;
varying vec3 vMdlN;
uniform sampler2D uMdlTex;
uniform float uMdlScale, uMdlDropScale, uMdlWet, uMdlMicro, uMdlShape, uMdlWarm;
vec3 mdlTri(vec3 p, vec3 w) { return texture2D(uMdlTex, p.yz).rgb * w.x + texture2D(uMdlTex, p.zx).rgb * w.y + texture2D(uMdlTex, p.xy).rgb * w.z; }
`;
  // after 1285's tone block (it replaced lights_physical_fragment with its block + the include again)
  const FRAG_TONE = `
  float mdlDrop = 0.0;
  {
    vec3 tw = pow(abs(normalize(vMdlN)), vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
    vec3 dt = mdlTri(vMdlP * uMdlScale, tw);
    float hA = vHand1285.x, hF = vHand1285.y, hN = vHand1285.z;
    float dors = smoothstep(0.05, 0.40, hN), palmM = smoothstep(0.05, 0.40, -hN);
    float fing = smoothstep(1.02, 1.12, hA);
    float kn = clamp(vKnk1282 * 1.8, 0.0, 1.0), cr = smoothstep(0.20, 0.85, vCrease1282), nl = smoothstep(0.12, 0.55, vNail1282);
    /* natural light-tan skin from the head-skin texel's own variation (no cream grade) */
    #ifdef USE_MAP
      float tl = dot(texelColor.rgb, vec3(0.30, 0.54, 0.16));
    #else
      float tl = 0.5;
    #endif
    float sh = clamp(0.94 + 0.16 * (tl - 0.55), 0.86, 1.02);
    vec3 skin = vec3(0.790, 0.545, 0.430) * sh;                         // ~ sRGB 229,194,174 light tan
    skin = mix(skin, vec3(0.810, 0.530, 0.470) * sh, palmM * 0.65);    // pinker palm
    skin = mix(skin, vec3(0.760, 0.530, 0.400) * sh, dors * (1.0 - fing) * 0.5);   // tan back of hand
    skin = mix(skin, skin * vec3(1.03, 0.92, 0.90), clamp(kn * 0.9 + fing * smoothstep(1.55, 1.95, hA) * 0.6, 0.0, 1.0));   // red knuckles, fingertips
    skin *= 1.0 + (dt.g - 0.5) * 0.40;                                 // mottle and freckles
    float g = 1.5 + (hF - 1.5) / mix(0.55, 1.0, clamp(hA, 0.0, 1.0));
    float back = dors * smoothstep(0.10, 0.28, hA) * (1.0 - smoothstep(0.90, 1.00, hA));
    float vM = back * smoothstep(0.12, 0.30, hA) * (1.0 - smoothstep(0.62, 0.82, hA));
    float vein = vM * (exp(-pow((hF - (1.80 + 0.35 * sin(hA * 4.0 + 0.8))) / 0.14, 2.0)) + 0.6 * exp(-pow((hF - (0.50 + 0.22 * sin(hA * 5.0 + 2.1))) / 0.12, 2.0)));
    skin = mix(skin, skin * vec3(0.80, 0.86, 0.92), clamp(vein, 0.0, 1.0) * 0.45);
    skin *= 1.0 - cr * 0.22 - (1.0 - dt.r) * 0.06;                       // creases and pores darken
    /* nails: pink bed, pale free edge, darker cuticle ring */
    vec3 nailC = vec3(0.860, 0.600, 0.580) * sh;
    nailC = mix(nailC, vec3(0.880, 0.780, 0.720), smoothstep(0.80, 1.00, vNail1282));
    float cut = smoothstep(0.10, 0.20, vNail1282) * (1.0 - smoothstep(0.20, 0.34, vNail1282));
    skin = mix(skin, nailC, nl);
    skin *= 1.0 - cut * 0.18;
    /* wet: darker, glossier, beaded droplets */
    float wet = uMdlWet;
    if (wet > 0.01) {
      vec3 dw = pow(abs(normalize(vMdlN)), vec3(6.0)); dw /= (dw.x + dw.y + dw.z);
      mdlDrop = mdlTri(vMdlP * uMdlDropScale + vec3(0.37, 0.11, 0.73), dw).b * smoothstep(0.0, 0.6, wet) * (1.0 - nl * 0.5) * 0.7;
      skin *= 1.0 - 0.10 * wet;
    }
    diffuseColor.rgb = skin;
    float rough = mix(0.58, 0.26, nl);
    rough += (0.5 - dt.r) * 0.10 + cr * 0.12 - kn * 0.06;
    rough = mix(rough, 0.30, wet * 0.85);
    rough = mix(rough, 0.18, smoothstep(0.05, 0.4, mdlDrop));
    roughnessFactor = clamp(rough, 0.04, 1.0);
  }
`;
  // after normal_fragment_maps: micro + shape bump (screen-space derivatives, like 1285's DETAIL_GLSL)
  const FRAG_BUMP = `
  {
    vec3 tw = pow(abs(normalize(vMdlN)), vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
    float mh = mdlTri(vMdlP * uMdlScale, tw).r;
    float hA = vHand1285.x, hF = vHand1285.y, hN = vHand1285.z;
    float dors = smoothstep(0.05, 0.40, hN), palmM = smoothstep(0.05, 0.40, -hN);
    float laneM = smoothstep(-0.50, -0.15, hF) * (1.0 - smoothstep(3.15, 3.50, hF));
    float back = dors * smoothstep(0.10, 0.28, hA) * (1.0 - smoothstep(0.90, 1.00, hA));
    float g = 1.5 + (hF - 1.5) / mix(0.55, 1.0, clamp(hA, 0.0, 1.0));
    float gM = smoothstep(-0.40, 0.00, g) * (1.0 - smoothstep(3.00, 3.40, g));
    float tend = back * gM * pow(max(0.0, cos(6.2832 * g)), 4.0);
    float kb = dors * laneM * exp(-pow((hA - 1.0) / 0.10, 2.0)) * pow(max(0.0, cos(6.2832 * hF)), 1.5);
    float vM = back * smoothstep(0.12, 0.30, hA) * (1.0 - smoothstep(0.62, 0.82, hA));
    float vein = vM * (exp(-pow((hF - (1.80 + 0.35 * sin(hA * 4.0 + 0.8))) / 0.14, 2.0)) + 0.6 * exp(-pow((hF - (0.50 + 0.22 * sin(hA * 5.0 + 2.1))) / 0.12, 2.0)));
    float pc = palmM * smoothstep(0.12, 0.24, hA) * (1.0 - smoothstep(0.92, 1.00, hA));
    float heart = exp(-pow((hA - (0.86 - 0.045 * hF)) / 0.022, 2.0)) * smoothstep(-0.10, 0.60, hF);
    float headL = exp(-pow((hA - (0.66 + 0.05 * (hF - 1.2))) / 0.022, 2.0)) * smoothstep(-0.40, 0.20, hF) * (1.0 - smoothstep(2.40, 3.00, hF));
    float lifeF = 0.95 - 1.25 * pow(clamp((hA - 0.12) / 0.78, 0.0, 1.0), 1.5);
    float life = exp(-pow((hF - lifeF) / 0.10, 2.0)) * smoothstep(0.14, 0.28, hA) * (1.0 - smoothstep(0.82, 0.92, hA));
    float pcr = pc * max(max(heart, headL), life);
    float cr = smoothstep(0.20, 0.85, vCrease1282);
    float H = (tend * 0.20 + kb * 0.80 + vein * 0.30 + vKnk1282 * 0.35 - pcr * 0.35 - cr * 0.45) * uMdlShape + (mh - 0.5) * uMdlMicro;
    H += mdlDrop * 0.0009;
    vec3 sP = -vViewPosition;
    vec3 sX = dFdx(sP), sY = dFdy(sP);
    vec2 dHv = vec2(dFdx(H), dFdy(H));
    vec3 r1 = cross(sY, normal), r2 = cross(normal, sX);
    float det = dot(sX, r1);
    if (abs(det) > 1.0e-12) {
      vec3 grd = sign(det) * (dHv.x * r1 + dHv.y * r2);
      normal = normalize(abs(det) * normal - grd);
    }
  }
`;
  // after lights_fragment_end: subsurface-ish warmth, droplet glints
  const FRAG_LIGHT = `
  {
    vec3 vd = normalize(vViewPosition);
    float ndv = clamp(dot(normal, vd), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 3.0);
    vec3 warm = diffuseColor.rgb * vec3(0.55, 0.16, 0.10);
    reflectedLight.indirectDiffuse += warm * (0.10 + 0.28 * rim) * uMdlWarm * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse * 0.35 + vec3(0.04));
    if (mdlDrop > 0.02) {
      vec3 hv = normalize(vd + normalize(vec3(0.35, 0.80, 0.45)));
      reflectedLight.directSpecular += vec3(0.9, 0.95, 1.0) * smoothstep(0.15, 0.6, mdlDrop) * pow(max(dot(normal, hv), 0.0), 160.0) * 0.18;
    }
  }
`;
  function makeMat(src) {
    let m = made.get(src); if (m) return m;
    const T = W.THREE; m = src.clone(); m.name = src.name + '_mdlhand';
    const prev = src.onBeforeCompile, prevKey = src.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      if (typeof prev === 'function') prev.call(this, sh, r);
      try {
        if (sh.fragmentShader.indexOf('vHand1285') < 0 || sh.fragmentShader.indexOf('vMdlP') >= 0) { U.noHook = (U.noHook || 0) + 1; return; }
        for (const k in uni) sh.uniforms[k] = uni[k];
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + VERT_DECL)
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMdlP = transformed; vMdlN = objectNormal;');
        let f = sh.fragmentShader.replace('#include <common>', '#include <common>' + FRAG_DECL);
        const li = f.lastIndexOf('#include <lights_physical_fragment>');
        if (li < 0) { U.noHook = (U.noHook || 0) + 1; return; }
        f = f.slice(0, li) + FRAG_TONE + f.slice(li);
        // normal_fragment_maps runs before the tone block; declare mdlDrop up front and compute bump after the tone (needs mdlDrop)
        f = f.replace('float mdlDrop = 0.0;', 'mdlDrop = 0.0;').replace('void main() {', 'float mdlDrop;\nvoid main() {');
        const lp = f.lastIndexOf('#include <lights_physical_fragment>');
        f = f.slice(0, lp) + FRAG_BUMP + f.slice(lp);
        f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_LIGHT);
        sh.fragmentShader = f; U.hooked = (U.hooked || 0) + 1;
      } catch (e) { ERR('obc', e); }
    };
    if (prev) for (const k of Object.keys(prev)) m.onBeforeCompile[k] = prev[k];
    m.onBeforeCompile.__mdlHand = 1;
    m.customProgramCacheKey = function () { return (typeof prevKey === 'function' ? prevKey.call(this) : '') + '|mdlhand1'; };
    m.extensions = Object.assign({}, src.extensions || {}, {derivatives: true});
    m.roughness = U.ROUGH; m.metalness = 0; m.needsUpdate = true;
    made.set(src, m); U.mats = made.size; return m;
  }
  function isGlove(o) { return o && o.isMesh && o.userData && o.userData.fpTpHand1285 && o.userData.__fpMatLock; }
  function scan() {
    const R = W.__fpa && typeof W.__fpa.rig === 'function' ? W.__fpa.rig() : null; if (!R) return;
    R.traverse(o => { if (!isGlove(o) || o.userData.mdlHand) return;
      const src = o.userData.__fpMat; if (!src || !/Skin/i.test(src.name || '') || !o.geometry.attributes.aHand1285) return;
      o.userData.mdlHand = {orig: src, mat: makeMat(src)}; meshes.push(o); U.meshes = meshes.length;
      if (!U.L) { const a = o.geometry.attributes.aHand1285; let s = 0, n = 0; for (let i = 0; i < a.count; i += 7) { s += a.getW(i); n++; } U.L = n ? s / n : 0; setScale(o); } });
  }
  function setScale(o) {
    // bind-space units per metre, from the back-of-hand (wrist to knuckle line, aHand.x 0..1) box: ~0.095 m on a man's hand
    const p = o.geometry.attributes.position, a = o.geometry.attributes.aHand1285; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, n = 0;
    for (let i = 0; i < p.count; i++) { const h = a.getX(i); if (!(h > 0.02 && h <= 1.0)) continue; n++;
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const ext = n ? Math.max(x1 - x0, y1 - y0, z1 - z0) : 0.095; U.ext = +ext.toFixed(4); U.extN = n;
    const upm = (ext > 0.02 && ext < 50) ? ext / 0.095 : 1; U.unitsPerM = +upm.toFixed(3);
    uni.uMdlScale.value = 1 / (U.TILE * upm); uni.uMdlDropScale.value = 1 / (U.DROP * upm);
  }
  function wetTarget() {
    if (typeof W.__rainWet === 'number') { U.wetSrc = '__rainWet'; return Math.max(0, Math.min(1, W.__rainWet)); }
    const r = W.__rain1471; if (r && !W.__noRain1471 && typeof r.wet === 'number') { U.wetSrc = '__rain1471.wet'; return Math.max(0, Math.min(1, r.wet)); }
    U.wetSrc = 'none'; return 0;
  }
  function sync() {
    try {
      const off = W.__noMdlHand === true;
      if (!off) { loadTex(); if (meshes.length < 2 || (++tick & 7) === 0) scan(); }   // rig rescan at 0.5 Hz once both gloves are found
      const want = !off && U.ready;
      for (let i = 0; i < meshes.length; i++) { const o = meshes[i], s = o.userData.mdlHand, m = want ? s.mat : s.orig;
        if (o.userData.__fpMat !== m) { o.userData.__fpMat = m; U.swaps++; } }
      U.on = want ? 1 : 0;
      const t = wetTarget(); U.wet += (t - U.wet) * 0.35; if (Math.abs(t - U.wet) < 0.002) U.wet = t;
      uni.uMdlWet.value = U.wet;
    } catch (e) { ERR('sync', e); }
  }
  try {
    if (W.__noMdlHand === true) U.skipped = 1; else loadTex();
    let _mhn = 0; const _mhIv = setInterval(() => { sync(); if (meshes.length >= 2 && ++_mhn >= 16) { clearInterval(_mhIv); setInterval(sync, 2000); } }, 250); sync();
  } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
