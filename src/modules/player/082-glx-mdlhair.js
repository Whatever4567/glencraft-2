
/* GLX-MDLHAIR (v1.2.173, Modelz phase 2): smooth, realistic brown hair on the approved Scottish player
   (scottish-base-v2). Diagnosis: no z-fighting (no scalp shows through the hair); the patchy look came
   from the near-black 512 px stripe texture and its strong stripe normal map on twisted lock UVs, which
   alias into contour rings and sparkle on phones. Now, all at runtime, nothing in the GLB is rewritten:
   - one shared hair material for every player: a new 1024 px strand texture (mipmapped, anisotropic 4)
     and a gentle 512 px normal map, both generated procedurally for Glencraft (CC0, source in
     tools/hair-source/gen_hair_1471.py), medium brown, repeated wider across the lock (0.55 x 0.35) so the
     fibres are not finer than a phone pixel;
   - darker roots: a per-vertex shade from each hair vertex's distance to the scalp (computed once);
   - the scalp under the locks is tinted hair-brown so gaps between locks read as depth, not skin;
   - a soft strand sheen (one Kajiya-Kay style highlight along the lock from the sun, a few ALU ops);
   - the far model's hair colour is matched.
   The helm_hair morph, bones, rest pose, the first-person rig, guns and animations are untouched.
   Set window.__noMdlHair = true for the old hair (switches back live). No per-frame allocations. */
(function mdlHair(W) {
  const U = W.__mdlHair = {err: null, on: 0, ready: 0, models: 0, rootVerts: 0, scalpVerts: 0, farVerts: 0,
    TEX: 'assets/tex/hair-strand-1471.webp', NTEX: 'assets/tex/hair-strand-1471-n.webp',
    RU: 0.55, RV: 0.35, NORMAL: 0.45, ROUGH: 0.5, SHEEN: 0.30, TINT: [0.60, 0.50, 0.43], ROOT: 0.45, SCALP: 0.85,
    FAR: [0.042, 0.021, 0.010]};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const THREE_ = () => W.THREE;
  let tex = null, ntex = null, hairMat = null, scalpMat = null;
  const doneGeo = new WeakSet(), doneFar = new WeakSet();
  function loadTextures() {
    const T = THREE_(); if (!T || tex) return;
    const L = new T.TextureLoader(), set = t => { t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(U.RU, U.RV); t.anisotropy = 4; t.needsUpdate = true; };
    let n = 0; const done = () => { if (++n === 2) U.ready = 1; };
    tex = L.load(U.TEX, t => { set(t); done(); }, undefined, e => ERR('tex', e)); tex.encoding = T.sRGBEncoding;
    ntex = L.load(U.NTEX, t => { set(t); done(); }, undefined, e => ERR('ntex', e));
  }
  // chain the pilot's own shader hooks (display transfer) and add ours
  function chain(mat, src, tag, edit) {
    const prev = src.onBeforeCompile, prevKey = src.customProgramCacheKey.bind(src);
    mat.onBeforeCompile = function (shader, renderer) { prev.call(this, shader, renderer); edit(shader); };
    mat.customProgramCacheKey = function () { return prevKey() + '|' + tag; };
  }
  function makeHair(src) {
    const T = THREE_(), m = src.clone();
    m.name = src.name + '_mdlhair'; m.map = tex; m.normalMap = ntex; m.normalScale.set(U.NORMAL, -U.NORMAL);   // glTF normal convention
    m.color.setRGB(U.TINT[0], U.TINT[1], U.TINT[2]); m.roughness = U.ROUGH; m.metalness = 0; m.vertexColors = true;
    chain(m, src, 'mdlhair-1471', shader => {
      shader.uniforms.mdlSheen = {value: U.SHEEN};
      const seam = '#include <tonemapping_fragment>';
      if (!shader.fragmentShader.includes(seam)) throw Error('hair sheen seam missing');
      shader.fragmentShader = 'uniform float mdlSheen;\n' + shader.fragmentShader.replace(seam,
        '#if NUM_DIR_LIGHTS > 0\n{ vec3 hq0 = dFdx( - vViewPosition ), hq1 = dFdy( - vViewPosition ); vec2 hs0 = dFdx( vUv ), hs1 = dFdy( vUv );\n' +
        '  vec3 hN = normalize( normal ); vec3 hB = cross( hq1, hN ) * hs0.y + cross( hN, hq0 ) * hs1.y; float hl = length( hB );\n' +
        '  if ( hl > 1e-10 ) { hB /= hl; vec3 hL = directionalLights[ 0 ].direction; vec3 hH = normalize( hL + normalize( vViewPosition ) );\n' +
        '    float hTH = dot( hB, hH ); float hS = sqrt( max( 0.0, 1.0 - hTH * hTH ) );\n' +
        '    float hSpec = pow( hS, 48.0 ) * clamp( dot( hN, hL ) * 0.6 + 0.4, 0.0, 1.0 );\n' +
        '    gl_FragColor.rgb += directionalLights[ 0 ].color * hSpec * mdlSheen * ( 0.35 + 1.6 * diffuseColor.rgb ); } }\n#endif\n' + seam);
    });
    m.needsUpdate = true; return m;
  }
  function makeScalp(src) {
    const m = src.clone(); m.name = src.name + '_mdlscalp';
    chain(m, src, 'mdlscalp-1471', shader => {
      shader.vertexShader = 'attribute float mdlScalp;\nvarying float vMdlScalp;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMdlScalp = mdlScalp;');
      const seam = '#include <map_fragment>';
      if (!shader.fragmentShader.includes(seam)) throw Error('scalp seam missing');
      shader.fragmentShader = 'varying float vMdlScalp;\n' + shader.fragmentShader.replace(seam, seam + '\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.030, 0.017, 0.010 ), vMdlScalp * ' + U.SCALP.toFixed(2) + ' );');
    });
    m.needsUpdate = true; return m;
  }
  // nearest-distance helper: a coarse grid over the other mesh's vertices (setup only, once per geometry)
  function nearest(srcPos, dstPos, filter, cell, maxD, out) {
    const grid = new Map(), key = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791;
    for (let i = 0; i < dstPos.count; i++) { const y = dstPos.getY(i); if (!filter(y)) continue; const k = key(Math.floor(dstPos.getX(i) / cell), Math.floor(y / cell), Math.floor(dstPos.getZ(i) / cell)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); }
    const R = Math.ceil(maxD / cell);
    for (let i = 0; i < srcPos.count; i++) {
      const x = srcPos.getX(i), y = srcPos.getY(i), z = srcPos.getZ(i), cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); let best = maxD * maxD;
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) { const l = grid.get(key(cx + a, cy + b, cz + c)); if (!l) continue;
        for (const j of l) { const dx = dstPos.getX(j) - x, dy = dstPos.getY(j) - y, dz = dstPos.getZ(j) - z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; } }
      out[i] = Math.sqrt(best);
    }
    return out;
  }
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function prepGeometry(hair, skin) {
    const T = THREE_(), hg = hair.geometry, sg = skin.geometry;
    if (!doneGeo.has(hg)) {
      const d = nearest(hg.attributes.position, sg.attributes.position, y => y > 1.55, 0.006, 0.012, new Float32Array(hg.attributes.position.count)), col = new Float32Array(d.length * 3);
      for (let i = 0; i < d.length; i++) { const k = U.ROOT + (1 - U.ROOT) * sstep(0.0015, 0.009, d[i]); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; if (k < 0.8) U.rootVerts++; }
      hg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); doneGeo.add(hg);
    }
    if (!doneGeo.has(sg)) {
      const d = nearest(sg.attributes.position, hg.attributes.position, () => true, 0.006, 0.012, new Float32Array(sg.attributes.position.count)), k = new Float32Array(d.length);
      for (let i = 0; i < d.length; i++) { k[i] = 1 - sstep(0.003, 0.010, d[i]); if (k[i] > 0.2) U.scalpVerts++; }
      sg.setAttribute('mdlScalp', new T.Float32BufferAttribute(k, 1)); doneGeo.add(sg);
    }
  }
  function prepFar(far) {
    const head = far.regions && far.regions.visual_head_hair_eyes && far.regions.visual_head_hair_eyes.o, recs = [];
    if (head) head.traverse(o => { const c = o.isMesh && o.geometry.attributes.color; if (!c) return;
      let r = o.geometry.userData.mdlHairFar;
      if (!r) { const orig = new Float32Array(c.array), hairIdx = [];
        for (let i = 0; i < c.count; i++) if (c.getX(i) < 0.03 && c.getY(i) < 0.02 && c.getZ(i) < 0.015) hairIdx.push(i);
        const tint = new Float32Array(c.array); for (const i of hairIdx) { tint[i * c.itemSize] = U.FAR[0]; tint[i * c.itemSize + 1] = U.FAR[1]; tint[i * c.itemSize + 2] = U.FAR[2]; }
        r = o.geometry.userData.mdlHairFar = {attr: c, orig, tint, n: hairIdx.length, cur: 0}; U.farVerts += hairIdx.length; }
      recs.push(r); });
    return recs;
  }
  function rec(model, p) {
    let s = model.userData.mdlHair;
    if (s && s.near === p.near) return s;
    s = model.userData.mdlHair = {near: p.near, off: null, hair: [], hairOrig: [], skin: [], skinOrig: [], far: []};
    const head = p.near.regions && p.near.regions.visual_head_hair_eyes && p.near.regions.visual_head_hair_eyes.o;
    let skinMesh = null;
    if (head) head.traverse(o => { if (!o.isMesh) return; const n = o.material && o.material.name || '';
      if (/^HairDeepDarkBrown/.test(n)) { s.hair.push(o); s.hairOrig.push(o.material); }
      else if (/^HeadSkin/.test(n)) { skinMesh = o; s.skin.push(o); s.skinOrig.push(o.material); } });
    if (s.hair.length && skinMesh) {
      prepGeometry(s.hair[0], skinMesh);
      if (!hairMat) hairMat = makeHair(s.hairOrig[0]);
      if (!scalpMat) scalpMat = makeScalp(s.skinOrig[0]);
    }
    try { s.far = prepFar(p.far); } catch (e) { ERR('far', e); }
    U.models++; return s;
  }
  function apply(model) {
    if (!U.ready) return;
    const p = model && model.userData && model.userData.pilot; if (!p || !p.near) return;
    const s = rec(model, p), off = !!W.__noMdlHair;
    if (s.off === off) return;
    s.off = off; U.on = off ? 0 : 1;
    for (let i = 0; i < s.hair.length; i++) s.hair[i].material = off || !hairMat ? s.hairOrig[i] : hairMat;
    for (let i = 0; i < s.skin.length; i++) s.skin[i].material = off || !scalpMat ? s.skinOrig[i] : scalpMat;
    for (const r of s.far) { const want = off ? 0 : 1; if (r.cur !== want) { r.attr.array.set(want ? r.tint : r.orig); r.attr.needsUpdate = true; r.cur = want; } }
  }
  U.apply = apply;
  function install() {
    const P = W.__pilot1235;
    if (!P || typeof P.sync !== 'function' || !THREE_()) return false;
    if (P.sync.mdlHair) return true;
    const prior = P.sync;
    const wrapped = function (model) { const r = prior.call(this, model); try { apply(model); } catch (e) { ERR('apply', e); } return r; };
    for (const k in prior) wrapped[k] = prior[k];   // keep markers such as .mdlFace
    wrapped.mdlHair = true; P.sync = wrapped;
    return true;
  }
  try {
    if (W.__noMdlHair === true) U.skipped = 1;   // switched off before load: never fetch the textures
    else loadTextures();
    if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); }
  } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
