
/* GLX-BUFFPLAYER (v1.2.286, Modelz + Grook): the buff kilted Highlander player (assets/models/scottish-buff-v1, v3.1).
   Swaps only the near player file, through THREE.GLTFLoader before the player loads (so this block sits just before the
   pilot runtime block, like GLX-MDLPHONENEAR):
   - TV/desktop: scottish-base-with-jetpack.glb -> scottish-buff-with-jetpack.glb (110,867 tris, was 113,815);
   - Phone (GLX-MDLPHONENEAR path, same phone test and __noMdlPhoneNear switch): -> scottish-buff-near-jetpack.glb
     (67,382 tris, was 70,501). The far LOD (16 m+) and the crystal armour file stay as they are.
   Rig: 58 joints, 0-39 identical to the live rig, 40-57 = finger .03, kilt_FL/FR/BL/BR/L/R, sporran_01/02 (+ sockets
   hand_R_grip, hand_L_grip, camera_eye). Kilt/sporran bones are driven by Animations (not here); at rest they hold the pose.
   For this model only:
   - the pilot's 40-joint "Pilot skeleton mismatch" check accepts 58 joints (scene.userData.buffPlayer1286);
   - the load-time kilt reweight in __mergeScottish1236 is undone (the GLB's authored kilt weights are put back);
   - GLX-MDLCLOTH's shader sway is switched off (window.__noMdlCloth), or the kilt would swing twice;
   - torsoSides1262's added side panels are skipped on the linen shirt (the model has its own side panels); first-person
     hide of the torso, sash-back hide (aBack1284) and the glove patches (1282/1285) still run (topology was appended).
   Interleaved attributes (the phone file) are flattened once after load (old code writes through .array).
   Textures (v3.1): colour maps LinearEncoding (?buffSrgb=1 keeps sRGB), occlusion on uv2 (TEXCOORD_1).
   If a buff file fails to load, the original file loads instead (and on phone GLX-MDLPHONENEAR's sculpt3 mesh).
   Off (before load): ?noBuffPlayer=1 or window.__noBuffPlayer = true restores the current model. No per-frame work. */
(function buffPlayer(W) {
  const U = W.__buffPlayer = {err: null, on: 0, hits: 0, phone: 0, url: null, flat: 0, kiltRestored: 0, noSides: 0, cloth: null, skipped: 0};
  try {
    if (W.__noBuffPlayer === true || /[?&]noBuffPlayer=1/i.test(location.search)) { U.skipped = 1; return; }
    const T = W.THREE; if (!T) { U.err = 'no THREE'; return; }
    const SRC = 'scottish-base-v2/scottish-base-with-jetpack.glb', V = '?v=1.2.310' /* GLX-BUFFV4 1.2.310: v5 files (was ?v=1.2.309); 1.2.309: v4.2 files (was ?v=1.2.306); 1.2.306: v4 files under the same names, cache key bumped (was ?v=1.2.304, ?v=1.2.286) */,
      TV = 'assets/models/scottish-buff-v1/scottish-buff-with-jetpack.glb' + V, PH = 'assets/models/scottish-buff-v1/scottish-buff-near-jetpack.glb' + V;
    const isPhone = () => { try { return typeof QUALITY !== 'undefined' && QUALITY === 'phone'; } catch (_) { return false; } };
    /* GLX-BUFFPLAYER2 (v1.2.304, Grook): v3.2 kilted Highlander + compressed siblings. The KTX2 player loader (GLX-KTX2PLAYER,
       outer wrapper) maps the base player url to the buff .ktx2.glb (ETC1S colour/ORM + UASTC normals + meshopt, about 4x less GPU
       texture memory); this wrapper then sees that url and runs the same buff prep on it. If the compressed file fails, the KTX2
       loader falls back to the base url, which this wrapper swaps to the PNG/JPG buff file exactly as before.
       Off: ?noKtx2Player=1 (PNG/JPG buff files only), ?noBuffPlayer=1 (old player). */
    const KSUB = 'scottish-buff-v1/scottish-buff-', KTV = 'assets/models/scottish-buff-v1/scottish-buff-with-jetpack.ktx2.glb?v=1.2.310',
      KPH = 'assets/models/scottish-buff-v1/scottish-buff-near-jetpack.ktx2.glb?v=1.2.310';
    try {
      if (!(W.__noKtx2Player === true || /[?&]noKtx2Player(?:=(?!0(?:&|$)|false)|&|$)/i.test(location.search))) {
        const M = W.__ktx2PlayerMap = (W.__ktx2PlayerMap && typeof W.__ktx2PlayerMap === 'object') ? W.__ktx2PlayerMap : {};
        if (!Object.getOwnPropertyDescriptor(M, SRC)) Object.defineProperty(M, SRC, {enumerable: true, configurable: true,
          get: () => (W.__noBuffPlayer === true || !U.patched) ? null : ((isPhone() && W.__noMdlPhoneNear !== true) ? KPH : KTV)});
        U.ktx2Map = 1;
      }
    } catch (e) { U.err = 'ktx2map ' + String(e).slice(0, 120); }
    const flatAttr = A => { if (!A || !A.isInterleavedBufferAttribute) return A; const n = A.count, k = A.itemSize, C = A.data.array.constructor, out = new C(n * k), G = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = A[G[j]](i);
      const B = new T.BufferAttribute(out, k, A.normalized); B.name = A.name; return B; };
    const flatten = gltf => { gltf.scene.traverse(o => { const g = o.geometry; if (!g || !g.attributes) return;
      for (const nm in g.attributes) { const A = g.attributes[nm]; if (A && A.isInterleavedBufferAttribute) { g.setAttribute(nm, flatAttr(A)); U.flat++; } }
      if (g.morphAttributes) for (const nm in g.morphAttributes) { const arr = g.morphAttributes[nm]; for (let i = 0; i < arr.length; i++) if (arr[i] && arr[i].isInterleavedBufferAttribute) { arr[i] = flatAttr(arr[i]); U.flat++; } } }); };
    // v3.1 textures (Grook): colour maps are authored for LinearEncoding here (the pilot's display transfer does the output
    // curve), ?buffSrgb=1 / window.__buffSrgb = true keeps GLTFLoader's sRGBEncoding for comparison. Occlusion (ORM R) uses
    // TEXCOORD_1 = uv2 in r128; if a primitive has an aoMap but no uv2, uv2 shares uv (TEXCOORD_1 = TEXCOORD_0 in the file).
    const texPrep = gltf => { const enc = (W.__buffSrgb === true || /[?&]buffSrgb=1/i.test(location.search)) ? T.sRGBEncoding : T.LinearEncoding, seen = new Set();
      U.enc = enc === T.LinearEncoding ? 'linear' : 'srgb'; U.maps = 0; U.uv2 = 0; U.aoMaps = 0;
      gltf.scene.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material], g = o.geometry;
        for (const m of ms) { if (!m) continue;
          for (const k of ['map', 'emissiveMap']) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); if (t.encoding !== enc) { t.encoding = enc; t.needsUpdate = true; } U.maps++; } }
          if (m.aoMap) { U.aoMaps++; if (g && !g.attributes.uv2 && g.attributes.uv) { g.setAttribute('uv2', g.attributes.uv); U.uv2++; } }
          m.needsUpdate = true; } }); };
    /* GLX-BUFFV4 (preview 1.2.306, Grook): v4 Highlander (anatomical CC0 base-mesh arms + fitted linen shirt, v3.1 face).
       a) Two dark spikes above the head in 1.2.304: torsoSides1262 (1.2.82 side panels for the old 40-bone shirt) skipped only the
          linen primitive; the v3.2 torso's sash / buttons / strap / buckle primitives carry COLOR_0, so the "vertex-coloured shirt"
          test built four extra side panels bound with the old 40-bone layout, which landed about 0.4 m above the head.
          Fix: every mesh of the buff torso is flagged. Off: ?noBuffSidesAll=1 (back to linen-only flagging).
       b) Player-only look (GLX-BUFFV4LOOK): a tiny procedural sky/ground PMREM env map on the player's materials so steel,
          buckles, leather edges and eyes catch light instead of going flat/black; warm wrap lighting on skin (shadows stay warm);
          a soft cloth rim sheen on linen/hose. One 256 px PMREM made once, shared, no per-frame cost.
          Off: ?noBuffV4Look=1 / window.__noBuffV4Look = true. */
    const noSidesAllOff = () => W.__noBuffSidesAll === true || /[?&]noBuffSidesAll=1/i.test(location.search);
    const v4LookOff = () => W.__noBuffV4Look === true || /[?&]noBuffV4Look=1/i.test(location.search);
    let ENV4 = null;
    /* GLX-BUFFV4ENV (1.2.306 preview fix): the PMREM env map (half-float render targets) came out invalid on the Android lab GPU and
       turned the whole player solid black. Default is now a tiny 8-bit 32 px sky/ground cube map built on the CPU (same sky as before,
       mipmapped, sRGB, no render targets, no float textures, ~25 KB of GPU memory). Old PMREM path: ?buffEnvPmrem=1. */
    const envCubeOn = () => !(W.__buffEnvPmrem === true || /[?&]buffEnvPmrem=1/i.test(location.search));
    const env4cube = () => {
      const N = 32, faces = [], sun = [0.45, 0.62, 0.35], rim = [-0.6, 0.35, -0.5];
      const nz = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
      const S = nz(sun), Rr = nz(rim), mix = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.min(b, Math.max(a, x));
      const enc = x => Math.round(255 * cl(x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055, 0, 1));
      const dirs = [(u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v], (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]];
      for (let f = 0; f < 6; f++) { const data = new Uint8Array(N * N * 4);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const d = nz(dirs[f]((2 * x + 1) / N - 1, (2 * y + 1) / N - 1)), h = d[1]; let c;
          if (h > 0) { const t = cl(h * 1.4, 0, 1); c = [mix(0.80, 0.32, t), mix(0.85, 0.46, t), mix(0.92, 0.70, t)]; }
          else { const t = cl(-h * 2.5, 0, 1); c = [mix(0.40, 0.17, t), mix(0.36, 0.16, t), mix(0.31, 0.14, t)]; }
          const ks = Math.pow(Math.max(d[0] * S[0] + d[1] * S[1] + d[2] * S[2], 0), 48) * 4.0, kr = 0.6 * Math.pow(Math.max(d[0] * Rr[0] + d[1] * Rr[1] + d[2] * Rr[2], 0), 12);
          const o = (y * N + x) * 4; data[o] = enc(c[0] + ks + kr * 0.9); data[o + 1] = enc(c[1] + ks * 0.93 + kr * 0.95); data[o + 2] = enc(c[2] + ks * 0.82 + kr); data[o + 3] = 255; }
        const dt = new T.DataTexture(data, N, N, T.RGBAFormat); dt.needsUpdate = true; faces.push(dt); }
      const ct = new T.CubeTexture(faces); ct.format = T.RGBAFormat; ct.encoding = T.sRGBEncoding; ct.generateMipmaps = true;
      ct.minFilter = T.LinearMipmapLinearFilter; ct.magFilter = T.LinearFilter; ct.needsUpdate = true; U.env = 'cube'; return ct;
    };
    const env4 = () => {
      if (ENV4) return ENV4;
      if (envCubeOn()) { try { ENV4 = env4cube(); return ENV4; } catch (e) { U.err = U.err || ('env4cube ' + String(e).slice(0, 100)); return null; } }
      let R = null; try { R = (typeof renderer !== 'undefined') ? renderer : null; } catch (_) {}
      if (!R || !T.PMREMGenerator) return null;
      const sc = new T.Scene(), geo = new T.SphereGeometry(10, 32, 16);
      const mat = new T.ShaderMaterial({side: T.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = d.y;' +
          ' vec3 sky = mix(vec3(0.80,0.85,0.92), vec3(0.32,0.46,0.70), clamp(h * 1.4, 0.0, 1.0));' +
          ' vec3 gnd = mix(vec3(0.40,0.36,0.31), vec3(0.17,0.16,0.14), clamp(-h * 2.5, 0.0, 1.0));' +
          ' vec3 c = h > 0.0 ? sky : gnd; c += vec3(1.0,0.93,0.82) * pow(max(dot(d, normalize(vec3(0.45,0.62,0.35))), 0.0), 48.0) * 4.0;' +
          ' c += vec3(0.9,0.95,1.0) * 0.6 * pow(max(dot(d, normalize(vec3(-0.6,0.35,-0.5))), 0.0), 12.0); gl_FragColor = vec4(c, 1.0); }'});
      sc.add(new T.Mesh(geo, mat));
      try { const pm = new T.PMREMGenerator(R); ENV4 = pm.fromScene(sc, 0).texture; pm.dispose(); } catch (e) { U.err = U.err || ('env4 ' + String(e).slice(0, 100)); }
      geo.dispose(); mat.dispose(); return ENV4;
    };
    const SKIN_DIFF = 'reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * irradiance * BRDF_Diffuse_Lambert( material.diffuseColor );';
    const SKIN_WRAP = 'float wNL4 = saturate( ( dot( geometry.normal, directLight.direction ) + 0.45 ) / 1.45 ); vec3 wIrr4 = wNL4 * directLight.color;\n' +
      '#ifndef PHYSICALLY_CORRECT_LIGHTS\n wIrr4 *= PI;\n#endif\n' +
      'vec3 wTint4 = mix( vec3( 1.0, 0.60, 0.46 ), vec3( 1.0 ), smoothstep( 0.0, 0.55, dotNL ) );\n' +
      'reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * wIrr4 * wTint4 * BRDF_Diffuse_Lambert( material.diffuseColor );';
    const hook4 = (m, kind) => {
      if (!m || m.__v4hook) return; m.__v4hook = kind;
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        if (typeof prev === 'function') prev.call(this, sh, r);
        if (kind === 'skin') {
          const ch = T.ShaderChunk.lights_physical_pars_fragment;
          if (ch && ch.indexOf(SKIN_DIFF) >= 0 && sh.fragmentShader.indexOf('#include <lights_physical_pars_fragment>') >= 0)
            sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', ch.replace(SKIN_DIFF, SKIN_WRAP));
        }
        if (kind === 'cloth' && sh.fragmentShader.indexOf('#include <output_fragment>') >= 0)
          sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>',
            'outgoingLight += diffuseColor.rgb * 0.10 * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );\n#include <output_fragment>');
      };
      m.customProgramCacheKey = function () { return (typeof prevKey === 'function' ? prevKey.call(this) : '') + '|v4' + kind; };
      m.needsUpdate = true;
    };
    const v4look = gltf => {
      if (v4LookOff()) { U.v4look = 0; return; }
      const env = env4(); let n = 0;
      gltf.scene.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) { if (!m || !m.isMeshStandardMaterial) continue; const nm = m.name || '';
          let k = 0.3, kind = '';
          if (/Silver|Cantle|Brass|Gunmetal|Steel|Iron/i.test(nm)) k = 1.0;
          else if (/Leather|Brogue|Bracer|Tassel|Harness/i.test(nm)) k = 0.55;
          else if (/Eyes/i.test(nm)) { k = 1.2; m.roughness = Math.min(m.roughness, 0.12); }
          else if (/Skin/i.test(nm)) { k = 0.32; kind = 'skin'; }
          else if (/Linen|Hose/i.test(nm)) { k = 0.2; kind = 'cloth'; }
          else if (/Tartan|Kilt|Fur|Garter/i.test(nm)) k = 0.18;
          if (env) { m.envMap = env; m.envMapIntensity = k; }
          if (kind) hook4(m, kind);
          m.needsUpdate = true; n++; } });
      U.v4look = n;
    };

    /* GLX-BUFFREALLOOK (v5.2 preview): real-person look on the buff player only. Procedural micro-detail normals
       (skin pores, cloth weave, leather grain, hair strands) faded with distance so they don't shimmer far away;
       warm subsurface glow at the shadow edge and warm rim scatter on skin; dual-lobe oil specular on skin;
       cloth grazing sheen and fold cavity contrast; leather grain sheen; silver gleam; wet eye catchlights;
       directional strand sheen on hair. Adds to the v4 look, removes nothing. Off: ?noRealLook=1 / window.__noRealLook = true. */
    const realLookOff = () => W.__noRealLook === true || /[?&]noRealLook=1/i.test(location.search);
    const RL_PARS = [
      'varying vec2 vRlUv;',
      'float rlHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }',
      'float rlNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );',
      '  float a = rlHash( i ), b = rlHash( i + vec2( 1.0, 0.0 ) ), c = rlHash( i + vec2( 0.0, 1.0 ) ), d = rlHash( i + vec2( 1.0, 1.0 ) );',
      '  return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ); }',
      'float rlH( vec2 uv, float k ) {',
      '  if ( k < 1.5 ) { float pores = rlNoise( uv * 1100.0 ); float fine = rlNoise( uv * 2300.0 + 7.3 ); return pores * 0.65 + fine * 0.35; }',
      '  if ( k < 2.5 ) { vec2 q = uv * 520.0; float wx = sin( q.x * 6.2832 ) * 0.5 + 0.5, wy = sin( q.y * 6.2832 ) * 0.5 + 0.5;',
      '    float over = step( 0.5, fract( floor( q.x ) * 0.5 + floor( q.y ) * 0.5 ) ); float weave = mix( wx, wy, over );',
      '    return weave * 0.75 + rlNoise( uv * 1400.0 ) * 0.25; }',
      '  if ( k < 3.5 ) { float g = rlNoise( uv * 650.0 ); float g2 = rlNoise( uv * 1500.0 + 3.1 ); return smoothstep( 0.25, 0.8, g ) * 0.7 + g2 * 0.3; }',
      '  if ( k < 4.5 ) { float s = rlNoise( vec2( uv.x * 2600.0, uv.y * 70.0 ) ); return s; }',
      '  return 0.5; }'
    ].join( '\n' );
    const RL_VERT_PARS = 'varying vec2 vRlUv;';
    const rlNormal = (kind) => {
      const k = { skin: 1, cloth: 2, leather: 3, hair: 4 }[kind] || 0;
      const amp = { skin: 0.55, cloth: 0.9, leather: 0.8, hair: 0.35 }[kind] || 0;
      if (!k) return '';
      return [
        '{',
        '  float rlD = length( vViewPosition );',
        '  float rlFade = 1.0 - smoothstep( 1.2, 5.0, rlD );',
        '  vec2 rlUv = vRlUv;',
        '  float rlE = 0.0009;',
        '  float rlH0 = rlH( rlUv, ' + k.toFixed( 1 ) + ' );',
        '  vec2 rlDH = vec2( rlH( rlUv + vec2( rlE, 0.0 ), ' + k.toFixed( 1 ) + ' ) - rlH0, rlH( rlUv + vec2( 0.0, rlE ), ' + k.toFixed( 1 ) + ' ) - rlH0 );',
        '  vec3 rlSp = - vViewPosition;',
        '  vec3 rlSx = dFdx( rlSp ), rlSy = dFdy( rlSp );',
        '  vec3 rlR1 = cross( rlSy, normal ), rlR2 = cross( normal, rlSx );',
        '  float rlDet = dot( rlSx, rlR1 );',
        '  vec3 rlGrad = sign( rlDet ) * ( dFdx( rlUv ).x * rlDH.x * rlR1 + dFdy( rlUv ).y * rlDH.y * rlR2 );',
        '  vec3 rlN = normalize( abs( rlDet ) * normal - rlGrad * ' + (amp * 40).toFixed( 2 ) + ' * rlFade );',
        '  if ( dot( rlN, rlN ) > 0.5 ) normal = normalize( mix( normal, rlN, 0.85 ) );',
        '  float rlCav = smoothstep( 0.15, 0.6, rlH0 );',
        '  diffuseColor.rgb *= mix( 1.0, mix( ' + (kind === 'skin' ? '0.95' : '0.86') + ', 1.04, rlCav ), rlFade );',
        '}'
      ].join( '\n' );
    };
    const rlOut = (kind) => {
      const L = [];
      L.push( '{',
        '  vec3 rlV = normalize( vViewPosition );',
        '  float rlNV = saturate( dot( normal, rlV ) );',
        '  float rlFr = pow( 1.0 - rlNV, 4.0 );',
        '  vec3 rlLd = vec3( 0.3, 0.8, 0.5 ); vec3 rlLc = vec3( 1.0 );',
        '  #if NUM_DIR_LIGHTS > 0',
        '    rlLd = directionalLights[ 0 ].direction; rlLc = directionalLights[ 0 ].color;',
        '  #endif',
        '  float rlNL = dot( normal, rlLd );',
        '  vec3 rlH = normalize( rlLd + rlV );',
        '  float rlNH = saturate( dot( normal, rlH ) );',
        '  float rlLit = saturate( rlNL * 1.5 + 0.2 );' );
      if (kind === 'skin') L.push(
        '  float rlTerm = smoothstep( -0.35, 0.05, rlNL ) * ( 1.0 - smoothstep( 0.05, 0.5, rlNL ) ) * saturate( rlNL + 0.6 );',
        '  outgoingLight += diffuseColor.rgb * vec3( 0.55, 0.12, 0.06 ) * rlTerm * 0.55 * rlLc;',
        '  outgoingLight += diffuseColor.rgb * vec3( 1.0, 0.32, 0.2 ) * rlFr * 0.22 * saturate( 0.35 - rlNL + 0.5 );',
        '  float rlOilN = pow( rlNH, 140.0 ) * 0.22;',
        '  float rlOilB = pow( rlNH, 14.0 ) * 0.045;',
        '  outgoingLight += vec3( 1.0, 0.93, 0.86 ) * ( rlOilN + rlOilB ) * rlLit * rlLc;',
        '  outgoingLight += vec3( 1.0, 0.96, 0.92 ) * rlFr * 0.05;' );
      if (kind === 'cloth') L.push(
        '  float rlSheen = pow( 1.0 - rlNV, 2.5 );',
        '  outgoingLight += mix( diffuseColor.rgb, vec3( 1.0 ), 0.35 ) * rlSheen * 0.16 * ( 0.4 + 0.6 * rlLit );',
        '  outgoingLight += vec3( 1.0 ) * pow( rlNH, 10.0 ) * 0.035 * rlLit * rlLc;' );
      if (kind === 'leather') L.push(
        '  outgoingLight += vec3( 1.0, 0.92, 0.82 ) * pow( rlNH, 36.0 ) * 0.16 * rlLit * rlLc;',
        '  outgoingLight += vec3( 0.9, 0.8, 0.7 ) * pow( rlNH, 6.0 ) * 0.03 * rlLit;',
        '  outgoingLight += diffuseColor.rgb * rlFr * 0.25;' );
      if (kind === 'metal') L.push(
        '  outgoingLight += vec3( 1.0, 0.99, 0.96 ) * pow( rlNH, 220.0 ) * 0.9 * rlLit * rlLc;',
        '  outgoingLight += reflectedLight.indirectSpecular * 0.35;',
        '  outgoingLight += vec3( 0.95, 0.97, 1.0 ) * rlFr * 0.18;' );
      if (kind === 'eye') L.push(
        '  outgoingLight += vec3( 1.0 ) * pow( rlNH, 900.0 ) * 2.2 * rlLit;',
        '  outgoingLight += vec3( 0.9, 0.95, 1.0 ) * pow( rlNH, 60.0 ) * 0.08 * rlLit;',
        '  outgoingLight += reflectedLight.indirectSpecular * 0.5;',
        '  outgoingLight += vec3( 1.0 ) * pow( 1.0 - rlNV, 5.0 ) * 0.12;' );
      if (kind === 'hair') L.push(
        '  float rlBand = pow( sqrt( max( 1.0 - rlNH * rlNH, 0.0 ) ), 18.0 );',
        '  float rlShift = rlNoise( vec2( vRlUv.x * 900.0, vRlUv.y * 12.0 ) );',
        '  outgoingLight += vec3( 0.75, 0.66, 0.58 ) * rlBand * ( 0.10 + 0.16 * rlShift ) * rlLit * rlLc;',
        '  outgoingLight += diffuseColor.rgb * rlFr * 0.35;' );
      L.push( '}' );
      return L.join( '\n' );
    };
    const hookReal = (m, kind) => {
      if (!m || m.__rlHook) return; m.__rlHook = kind;
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        if (typeof prev === 'function') prev.call(this, sh, r);
        let fs = sh.fragmentShader, vs = sh.vertexShader;
        const hasUv = fs.indexOf( 'varying vec2 vUv;' ) >= 0;
        if (vs.indexOf( 'void main()' ) >= 0 && vs.indexOf( 'vRlUv' ) < 0) {
          vs = RL_VERT_PARS + '\n' + vs;
          const uvExpr = vs.indexOf( 'attribute vec2 uv;' ) >= 0 || vs.indexOf( 'attribute vec2 uv;' ) >= 0 ? 'uv' : 'vec2( 0.0 )';
          vs = vs.replace( '#include <uv_vertex>', '#include <uv_vertex>\n vRlUv = ' + uvExpr + ';' );
          if (vs.indexOf( 'vRlUv = ' ) < 0) vs = vs.replace( 'void main() {', 'void main() {\n vRlUv = ' + uvExpr + ';' );
        }
        if (fs.indexOf( 'vRlUv' ) < 0) fs = RL_PARS + '\n' + fs;
        const nb = rlNormal( kind );
        if (nb && fs.indexOf( '#include <normal_fragment_maps>' ) >= 0)
          fs = fs.replace( '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nb );
        const ob = rlOut( kind );
        const anchor = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
        if (fs.indexOf( anchor ) >= 0) fs = fs.replace( anchor, ob + '\n' + anchor );
        sh.fragmentShader = fs; sh.vertexShader = vs;
      };
      m.customProgramCacheKey = function () { return ( typeof prevKey === 'function' ? prevKey.call( this ) : '' ) + '|rl' + kind; };
      m.needsUpdate = true;
    };
    const realLook = gltf => {
      if (realLookOff()) { U.reallook = 0; return; }
      let n = 0;
      gltf.scene.traverse( o => { if ( !o.isMesh ) return; const ms = Array.isArray( o.material ) ? o.material : [ o.material ];
        for ( const m of ms ) { if ( !m || !m.isMeshStandardMaterial ) continue; const nm = m.name || '';
          let kind = '';
          if ( /^Pack_/i.test( nm ) ) continue;
          if ( /Eyes/i.test( nm ) ) { kind = 'eye'; m.roughness = Math.min( m.roughness, 0.06 ); m.envMapIntensity = Math.max( m.envMapIntensity || 1, 1.6 ); }
          else if ( /Hair/i.test( nm ) ) kind = 'hair';
          else if ( /Lash|Brow/i.test( nm ) ) continue;
          else if ( /Silver|Cantle|SporranPlate/i.test( nm ) ) { kind = 'metal'; m.envMapIntensity = Math.max( m.envMapIntensity || 1, 1.35 ); }
          else if ( /Leather|Brogue|Bracer|Tassel/i.test( nm ) ) kind = 'leather';
          else if ( /Skin/i.test( nm ) ) { kind = 'skin'; if ( !m.__rlTint ) { m.__rlTint = 1; m.color.r *= 1.3; m.color.g *= 0.9; m.color.b *= 0.66; } }
          else if ( /Linen|Hose|Tartan|Kilt|Undershirt|Garter|Fur/i.test( nm ) ) { kind = 'cloth'; if ( /Undershirt/i.test( nm ) && !m.__rlTint ) { m.__rlTint = 1; m.color.set( 0xe9e3d2 ); } }
          if ( !kind ) continue;
          hookReal( m, kind ); n++; } } );
      U.reallook = n;
    };
    const find = (r, n) => r.getObjectByName(n) || r.getObjectByName(T.PropertyBinding.sanitizeNodeName(n));
    // __mergeScottish1236 (pilot block) rewrites the kilt's skin weights onto pelvis + thighs at load. The buff file has
    // authored kilt-bone weights, so keep them: save before, put back after. Only for the buff scene.
    const wrapMerge = () => {
      const prior = W.__mergeScottish1236; if (typeof prior !== 'function' || prior.buff1286) return;
      const wrapped = function (T2, base, old, far) {
        const sc = base && base.scene, mine = !!(sc && sc.userData.buffPlayer1286), saved = [];
        if (mine) { const k = find(sc, 'visual_kilt_clothing'); if (k) k.traverse(o => { if (o.isSkinnedMesh) saved.push([o, o.geometry.attributes.skinIndex, o.geometry.attributes.skinWeight]); }); }
        const r = prior.apply(this, arguments);
        if (mine) {
          for (const [o, si, sw] of saved) { o.geometry.setAttribute('skinIndex', si); o.geometry.setAttribute('skinWeight', sw); U.kiltRestored++; }
          // torsoSides1262 skips meshes already flagged (it still adds them to the first-person hide): flag the linen shirt only
          const t = find(sc, 'visual_torso_outfit'); if (t) t.traverse(o => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
            if ((m && /Linen|eee6d6/i.test(m.name || '')) || !noSidesAllOff()) { o.userData.torsoSides1262 = 1; o.userData.buffNoSides1286 = 1; U.noSides++; } });
          if (U.cloth === null) { U.cloth = W.__noMdlCloth === true ? 1 : 0; W.__noMdlCloth = true; }
          sc.userData.scottish1236.buff1286 = 1;
        }
        return r;
      };
      wrapped.buff1286 = 1; W.__mergeScottish1236 = wrapped;
    };
    const patch = L => {
      if (!L || !L.prototype || L.prototype.load.buff1286) return;
      const prior = L.prototype.load;
      L.prototype.load = function (url, onLoad, onProgress, onError) {
        try {
          if (typeof url === 'string' && url.indexOf(KSUB) >= 0 && url.indexOf('.ktx2.glb') >= 0 && W.__noBuffPlayer !== true) {
            // GLX-BUFFPLAYER2: compressed buff file handed in by GLX-KTX2PLAYER: same prep, no swap; errors go back to its fallback
            U.hits++; U.url = url; U.ktx2 = 1; U.phone = url.indexOf('near-jetpack') >= 0 ? 1 : 0;
            return prior.call(this, url, function (gltf) {
              try { flatten(gltf); texPrep(gltf); try { v4look(gltf); } catch (e) { U.err = U.err || ('v4look ' + String(e).slice(0, 120)); } try { realLook(gltf); } catch (e) { U.err = U.err || ('reallook ' + String(e).slice(0, 120)); } gltf.scene.userData.buffPlayer1286 = 1; wrapMerge(); U.on = 1; } catch (e) { U.err = 'prep ' + String(e).slice(0, 160); }
              return onLoad && onLoad(gltf);
            }, onProgress, function (e) { U.ktx2 = 0; U.err = 'ktx2 ' + String(e && e.message || e).slice(0, 120); return onError && onError(e); });
          }
          /* GLX-BUFFFAR (1.2.306 preview, Grook): the far LOD (16 m+) now uses the v4 far file (scottish-buff-far.glb: 1 material,
             vertex-coloured from the v4 model, 7,806 tris with the pack, same 58-joint rig) instead of the old v2 far body, so he
             keeps the v4 look at a distance. If it fails, the old far file loads as before. Off: ?noBuffFar=1 / window.__noBuffFar = true. */
          if (typeof url === 'string' && url.indexOf('scottish-base-v2/scottish-far.glb') >= 0 && W.__noBuffPlayer !== true &&
              !(W.__noBuffFar === true || /[?&]noBuffFar=1/i.test(location.search))) {
            const self = this, FARU = 'assets/models/scottish-buff-v1/scottish-buff-far.glb' + V; U.farUrl = FARU;
            return prior.call(this, FARU, function (gltf) {
              try { flatten(gltf); texPrep(gltf); gltf.scene.userData.buffPlayer1286 = 1; gltf.scene.userData.buffFar = 1; wrapMerge(); U.far = 1; } catch (e) { U.err = 'farprep ' + String(e).slice(0, 160); }
              return onLoad && onLoad(gltf);
            }, onProgress, function (e) { U.far = 0; U.err = 'far ' + String(e && e.message || e).slice(0, 120); return prior.call(self, url, onLoad, onProgress, onError); });
          }
          if (typeof url === 'string' && url.indexOf(SRC) >= 0 && W.__noBuffPlayer !== true) {
            const ph = isPhone() && W.__noMdlPhoneNear !== true, dst = ph ? PH : TV, self = this;
            U.hits++; U.url = dst; U.phone = ph ? 1 : 0;
            return prior.call(this, dst, function (gltf) {
              try { flatten(gltf); texPrep(gltf); try { v4look(gltf); } catch (e) { U.err = U.err || ('v4look ' + String(e).slice(0, 120)); } try { realLook(gltf); } catch (e) { U.err = U.err || ('reallook ' + String(e).slice(0, 120)); } gltf.scene.userData.buffPlayer1286 = 1; wrapMerge(); U.on = 1; } catch (e) { U.err = 'prep ' + String(e).slice(0, 160); }
              return onLoad && onLoad(gltf);
            }, onProgress, function (e) { U.err = 'load ' + String(e && e.message || e).slice(0, 120); U.on = 0; return prior.call(self, url, onLoad, onProgress, onError); });
          }
        } catch (e) { U.err = String(e).slice(0, 200); }
        return prior.apply(this, arguments);
      };
      L.prototype.load.buff1286 = 1; U.patched = 1;
    };
    // GLX-MDLPHONENEAR (just above) has already patched GLTFLoader or put a one-shot setter on THREE.GLTFLoader for lib.js.
    // Wrap on top of either: this wrapper runs first, so on a buff load failure the original call still goes through it.
    if (T.GLTFLoader) patch(T.GLTFLoader);
    else { const d = Object.getOwnPropertyDescriptor(T, 'GLTFLoader'), prevSet = d && d.set;
      Object.defineProperty(T, 'GLTFLoader', {configurable: true, enumerable: true, get: function () { return undefined; },
        set: function (v) { if (prevSet) { try { prevSet.call(T, v); } catch (e) { U.err = String(e).slice(0, 200); } }
          Object.defineProperty(T, 'GLTFLoader', {configurable: true, enumerable: true, writable: true, value: v}); try { patch(v); } catch (e) { U.err = String(e).slice(0, 200); } }}); }
    // if the player still failed (pilot error), give the cloth sway back to the old avatar
    U.check = () => { try { const P = W.__pilot1235; if (P && P.error && U.cloth !== null) { W.__noMdlCloth = U.cloth === 1; U.on = 0; U.err = U.err || ('pilot ' + P.error); } } catch (_) {} };
    setTimeout(U.check, 30000);
  } catch (e) { U.err = String(e && e.stack || e).slice(0, 240); }
})(typeof window !== 'undefined' ? window : this);
