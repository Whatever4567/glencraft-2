
/* GLX-MDLHANDMESH (v1.2.194, Modelz): smoother, higher-detail first-person hand shape. Off: window.__noMdlHandMesh = true.
   One Loop smoothing subdivision of the existing hands-fp-1285 GLOVE hand-skin geometry (HeadSkin part), done ONCE per
   geometry at load: ~4x triangles, rounder fingers and fingertips, no faceted silhouettes. Topology is welded by position
   so UV seams do not crack; new vertices blend the skin weights of the SAME bones (top 4, renormalised) and every 1282/1285
   attribute (crease, nail, knuckle, hand frame, cuff cut) is interpolated, so the v1.2.191 skin material keeps working.
   Bones, names, bind matrices, rest pose, flex, POSES, seats, grip tables and __noAniHand are untouched; the mesh object
   is the same, only its geometry is swapped (original kept, restored live by window.__noMdlHandMesh = true).
   Waits for GLX-ARM1390's fingertip sculpt to land first. No per-frame work (2 s rescan for re-built gloves). */
(function mdlHandMesh(W) {
  const U = W.__mdlHandMesh = {err: null, on: 0, built: 0, meshes: 0, swaps: 0, ms: 0, tris: [0, 0], verts: [0, 0]};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const cache = new WeakMap(); const meshes = []; let t0 = performance.now();
  function subdivide(src) {
    const T = W.THREE, tA = performance.now();
    const pos = src.attributes.position, n0 = pos.count, idx = src.index ? src.index.array : null;
    if (!idx) return null;
    const nT = idx.length / 3;
    // weld by position
    const key = new Map(), canon = new Int32Array(n0); let nc = 0; const cp = [];
    for (let i = 0; i < n0; i++) { const k = Math.round(pos.getX(i) * 1e5) + ',' + Math.round(pos.getY(i) * 1e5) + ',' + Math.round(pos.getZ(i) * 1e5);
      let c = key.get(k); if (c === undefined) { c = nc++; key.set(k, c); cp.push(pos.getX(i), pos.getY(i), pos.getZ(i)); } canon[i] = c; }
    // welded edges: count + opposite vertices
    const eKey = (a, b) => a < b ? a * nc + b : b * nc + a;
    const wE = new Map();   // welded edge -> {n, o: [c,d]}
    for (let t = 0; t < nT; t++) for (let e = 0; e < 3; e++) { const a = canon[idx[t * 3 + e]], b = canon[idx[t * 3 + (e + 1) % 3]], c = canon[idx[t * 3 + (e + 2) % 3]];
      const k = eKey(a, b); let r = wE.get(k); if (!r) wE.set(k, r = {n: 0, o: []}); r.n++; r.o.push(c); }
    // welded vertex neighbours + boundary flags
    const nb = Array.from({length: nc}, () => new Set()), bnd = Array.from({length: nc}, () => []);
    wE.forEach((r, k) => { const a = Math.floor(k / nc), b = k % nc; nb[a].add(b); nb[b].add(a); if (r.n === 1) { bnd[a].push(b); bnd[b].push(a); } });
    // even (original) positions
    const evenP = new Float64Array(nc * 3);
    for (let v = 0; v < nc; v++) { const P = [cp[v * 3], cp[v * 3 + 1], cp[v * 3 + 2]];
      if (bnd[v].length >= 2) { const a = bnd[v][0], b = bnd[v][1]; for (let j = 0; j < 3; j++) evenP[v * 3 + j] = 0.75 * P[j] + 0.125 * (cp[a * 3 + j] + cp[b * 3 + j]); }
      else { const m = nb[v].size, beta = m > 3 ? 3 / (8 * m) : 3 / 16; const s = [0, 0, 0]; nb[v].forEach(u => { s[0] += cp[u * 3]; s[1] += cp[u * 3 + 1]; s[2] += cp[u * 3 + 2]; });
        for (let j = 0; j < 3; j++) evenP[v * 3 + j] = (1 - m * beta) * P[j] + beta * s[j]; } }
    // new vertices: originals keep their index; one new vertex per ORIGINAL index pair (keeps UV seams)
    const oE = new Map(); let nn = n0; const pairs = [];
    const newTri = new Uint32Array(nT * 12);
    for (let t = 0; t < nT; t++) { const v = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], m = [0, 0, 0];
      for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], k = a < b ? a * n0 + b : b * n0 + a; let id = oE.get(k); if (id === undefined) { id = nn++; oE.set(k, id); pairs.push(a, b); } m[e] = id; }
      newTri.set([v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]], t * 12); }
    const N = nn, g = new T.BufferGeometry();
    const flat = A => { if (!A.isInterleavedBufferAttribute) return A; const s = A.itemSize, C = A.data.array.constructor, o = new C(A.count * s), G = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < A.count; i++) for (let j = 0; j < s; j++) o[i * s + j] = A[G[j]](i); return {array: o, itemSize: s, normalized: A.normalized}; };
    for (const name in src.attributes) { const A = flat(src.attributes[name]), s = A.itemSize, out = new A.array.constructor(N * s);
      out.set(A.array.subarray(0, n0 * s));
      for (let p = 0; p < pairs.length / 2; p++) { const a = pairs[p * 2], b = pairs[p * 2 + 1], o = (n0 + p) * s;
        if (name === 'skinIndex' || name === 'skinWeight') continue;
        for (let j = 0; j < s; j++) out[o + j] = (A.array[a * s + j] + A.array[b * s + j]) * 0.5; }
      g.setAttribute(name, new T.BufferAttribute(out, s, A.normalized)); }
    // skin weights: merge both endpoints' bone weights, keep the top 4
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, si = SI.array, sw = SW.array, acc = new Map();
    for (let p = 0; p < pairs.length / 2; p++) { const a = pairs[p * 2], b = pairs[p * 2 + 1]; acc.clear();
      for (const v of [a, b]) for (let j = 0; j < 4; j++) { const w = sw[v * 4 + j]; if (w > 0) acc.set(si[v * 4 + j], (acc.get(si[v * 4 + j]) || 0) + w * 0.5); }
      const top = Array.from(acc.entries()).sort((x, y) => y[1] - x[1]).slice(0, 4); let tot = 0; for (const e of top) tot += e[1];
      const o = (n0 + p) * 4; for (let j = 0; j < 4; j++) { si[o + j] = top[j] ? top[j][0] : 0; sw[o + j] = top[j] ? top[j][1] / tot : 0; } }
    // positions: even verts get Loop even rule; edge verts get Loop odd rule (welded topology)
    const P = g.attributes.position.array;
    for (let i = 0; i < n0; i++) { const c = canon[i]; P[i * 3] = evenP[c * 3]; P[i * 3 + 1] = evenP[c * 3 + 1]; P[i * 3 + 2] = evenP[c * 3 + 2]; }
    for (let p = 0; p < pairs.length / 2; p++) { const a = canon[pairs[p * 2]], b = canon[pairs[p * 2 + 1]], r = wE.get(eKey(a, b)), o = (n0 + p) * 3;
      for (let j = 0; j < 3; j++) P[o + j] = (r && r.n === 2) ? 0.375 * (cp[a * 3 + j] + cp[b * 3 + j]) + 0.125 * (cp[r.o[0] * 3 + j] + cp[r.o[1] * 3 + j]) : 0.5 * (cp[a * 3 + j] + cp[b * 3 + j]); }
    g.setIndex(new T.BufferAttribute(N > 65535 ? newTri : new Uint16Array(newTri), 1));
    // smooth normals across UV seams: accumulate on welded positions of the new mesh
    g.deleteAttribute('normal'); g.computeVertexNormals();
    { const Nn = g.attributes.normal.array, wk = new Map(), sum = [];
      for (let i = 0; i < N; i++) { const k = Math.round(P[i * 3] * 1e5) + ',' + Math.round(P[i * 3 + 1] * 1e5) + ',' + Math.round(P[i * 3 + 2] * 1e5); let c = wk.get(k); if (c === undefined) { c = sum.length / 3; wk.set(k, c); sum.push(0, 0, 0); }
        sum[c * 3] += Nn[i * 3]; sum[c * 3 + 1] += Nn[i * 3 + 1]; sum[c * 3 + 2] += Nn[i * 3 + 2]; Nn[i * 3] = c; }
      for (let i = 0; i < N; i++) { const c = Nn[i * 3], x = sum[c * 3], y = sum[c * 3 + 1], z = sum[c * 3 + 2], l = Math.hypot(x, y, z) || 1; Nn[i * 3] = x / l; Nn[i * 3 + 1] = y / l; Nn[i * 3 + 2] = z / l; } }
    if (src.groups) for (const gr of src.groups) g.addGroup(gr.start * 4, gr.count * 4, gr.materialIndex);
    g.userData = Object.assign({}, src.userData, {mdlHandMesh: 1}); g.name = (src.name || '') + '_mdlsub';
    g.computeBoundingBox(); g.computeBoundingSphere();
    U.ms = Math.round((U.ms + performance.now() - tA) * 10) / 10; U.tris = [nT, nT * 4]; U.verts = [n0, N]; U.built++;
    return g;
  }
  function ready1390() { const a = W.__arm1390; return W.__noArm1390 || !a || a.applied >= 1 || performance.now() - t0 > 30000; }
  function scan() {
    const R = W.__fpa && typeof W.__fpa.rig === 'function' ? W.__fpa.rig() : null; if (!R || !ready1390()) return;
    R.traverse(o => { if (!o.isSkinnedMesh || !o.userData || !o.userData.fpTpHand1285 || o.userData.mdlHandMesh) return;
      const g = o.geometry; if (!g || !g.attributes.aHand1285 || !g.attributes.skinIndex || g.attributes.position.count !== 2220) return;
      let s = cache.get(g); if (!s) { s = subdivide(g); if (!s) return; cache.set(g, s); }
      o.userData.mdlHandMesh = {orig: g, sub: s}; meshes.push(o); U.meshes = meshes.length; });
  }
  function sync() {
    try {
      const off = W.__noMdlHandMesh === true;
      if (!off && (meshes.length < 2 || (U.tick = (U.tick || 0) + 1) % 4 === 0)) scan();
      for (let i = 0; i < meshes.length; i++) { const o = meshes[i], s = o.userData.mdlHandMesh, g = off ? s.orig : s.sub; if (o.geometry !== g) { o.geometry = g; U.swaps++; } }
      U.on = !off && meshes.length ? 1 : 0;
    } catch (e) { ERR('sync', e); }
  }
  try { let _n = 0; const _iv = setInterval(() => { sync(); if (U.built >= 1 || ++_n >= 60) clearInterval(_iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);

