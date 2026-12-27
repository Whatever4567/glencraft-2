
/* GLX-KTX2PLAYER (v1.2.287, Bugz): loader support for a KTX2 + meshopt player model. Loader side only: no model is switched on by default.
   Why: the player GLB ships PNG/JPG textures, which sit in GPU memory fully decoded (4 bytes a pixel, about 150 MB for the v3.1 buff
   model); KTX2 (Basis ETC1S/UASTC) stays compressed on the GPU (1 byte a pixel, about 4x less) and meshopt shrinks the geometry download.
   What it adds, all lazy and only for player GLB files (scottish-base / scottish-buff / scottish-far / crystal-armour):
     - a map from an original player file to a compressed sibling: window.__ktx2PlayerMap = {'<part of the original url>': '<compressed glb url>'}
       (empty on purpose until the rebuilt model exists), or for testing ?ktx2test=<compressed glb url> which stands in for
       scottish-base-v2/scottish-base-with-jetpack.glb. With no entry a player load is passed through completely untouched.
     - for a mapped load only: the vendored MeshoptDecoder (the one in lib.js, else assets/models/ktx2/meshopt_decoder.js) and a lazy,
       shared THREE.KTX2Loader (assets/models/ktx2/, Basis transcoder vendored, no CDN): detectSupport(renderer), 1 worker on phones/TVs
       (2 on desktop), created on the first KTX2 texture and disposed 3 s after the last one.
     - after load, quantized / interleaved attributes are copied to flat Float32 (the game's old player patches read geometry .array as
       flat floats, same reason as GLX-MDLPHONENEAR's flatten); textures and everything else untouched.
   Fallback: if the compressed file fails to load, parse, transcode or flatten (or nothing happens for 30 s), the original PNG/JPG file is
   loaded exactly as before and the compressed path stays off for the rest of the session (__ktx2Player.broken = 1, .err says why).
   Off (before load): window.__noKtx2Player = true or ?noKtx2Player=1 (a pure pass-through, nothing is loaded or patched). */
(function ktx2Player(W) {
  const U = W.__ktx2Player = {err: null, on: 0, hits: 0, mapped: 0, fallback: 0, ktx2: 0, flat: 0, broken: 0, patched: 0, url: null, disposed: 0};
  try {
    const QS = String((W.location && W.location.search) || '');
    if (W.__noKtx2Player === true || /[?&]noKtx2Player(?:=(?!0(?:&|$)|false)|&|$)/i.test(QS)) { U.skipped = 1; U.off = 1; return; }
    const T = W.THREE; if (!T) { U.err = 'no THREE'; return; }
    const P = 'assets/models/ktx2/', VQ = '?v=1.2.287';
    const ua = String((W.navigator && W.navigator.userAgent) || '');
    const lowDev = /Android|iPhone|iPad|Mobile|SMART-TV|SmartTV|TV Safari|CrKey|AFT|BRAVIA|WebOS|webOS|Tizen|AppleTV|Cutt|Roku|HbbTV|PlayStation|Xbox/i.test(ua);
    const testM = QS.match(/[?&]ktx2test=([^&]+)/i), TEST = testM ? decodeURIComponent(testM[1]) : null;
    const isPlayer = u => /scottish-(?:base|buff|far)|crystal-armour/.test(u);
    const mapFor = u => {
      const m = W.__ktx2PlayerMap;
      if (m && typeof m === 'object') for (const k in m) if (m[k] && u.indexOf(k) >= 0) return m[k];
      if (TEST && u.indexOf('scottish-base-v2/scottish-base-with-jetpack.glb') >= 0) return TEST;
      return null;
    };
    const scripts = {};
    const loadScript = src => scripts[src] || (scripts[src] = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = () => res(); s.onerror = () => { delete scripts[src]; rej(new Error('cannot load ' + src)); };
      document.head.appendChild(s); }));
    // detectSupport needs the renderer's extension list: use the game's own renderer, else a throwaway context.
    const rdr = () => {
      try { if (typeof renderer !== 'undefined' && renderer && renderer.extensions) return renderer; } catch (_) {}
      try { if (W.renderer && W.renderer.extensions) return W.renderer; } catch (_) {}
      const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      const r = {extensions: {has: n => !!(gl && gl.getExtension(n))}};
      r.done = () => { try { const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (_) {} };
      return r;
    };
    // ---- lazy, shared KTX2Loader (one instance, 1-2 workers), disposed after the last texture ----
    let real = null, realP = null, pend = 0, idleT = 0, stall = null;
    const getReal = () => realP || (realP = loadScript(P + 'ktx2loader-r128.js' + VQ).then(() => {
      if (!T.KTX2Loader || !T.BasisTextureLoader) throw new Error('KTX2Loader missing');
      const L = new T.KTX2Loader(); L.setTranscoderPath(P); L.setWorkerLimit(lowDev ? 1 : 2);
      const r = rdr(); L.detectSupport(r); if (r.done) r.done();
      U.support = L.basisLoader && L.basisLoader.workerConfig; U.ktx2 = 1; real = L; return L; }));
    const settle = () => { if (--pend > 0) return; clearTimeout(idleT);
      idleT = setTimeout(() => { if (pend > 0 || !real) return; try { real.dispose(); } catch (_) {} real = null; realP = null; U.disposed++; }, 3000); };
    const proxy = {
      isKtx2Proxy: true,
      load(url, onLoad, onProgress, onError) {
        pend++; clearTimeout(idleT); if (stall) stall();
        getReal().then(L => L.load(url, t => { settle(); onLoad && onLoad(t); }, onProgress, e => { settle(); onError && onError(e); }))
          .catch(e => { settle(); U.err = 'ktx2 ' + String(e && e.message || e).slice(0, 140); onError && onError(e); });
      }
    };
    // ---- GLX-KTX2PLAYER-FREE (same block, same ?noKtx2Player off switch; sub-switch ?noKtx2Free=1 / window.__noKtx2Free keeps the mip data) ----
    // r128 uploads a CompressedTexture from texture.mipmaps[i].data and then keeps that JS copy forever (about 38 MB for the KTX2
    // v3.1 phone model). Once three has uploaded it (texture.onUpdate fires right after the upload), drop the copies. If the graphics
    // context is ever lost, three rebuilds its texture list and would upload them again from nothing, so in that case the page reloads
    // (the game's own way of recovering) instead of showing a blank player.
    const FREE = !(W.__noKtx2Free === true || /[?&]noKtx2Free(?:=(?!0(?:&|$)|false)|&|$)/i.test(QS));
    const FREE2 = !(W.__noKtx2Free2 === true || /[?&]noKtx2Free2=1/i.test(QS)); U.free2 = FREE2 ? 1 : 0; U.clonesArmed = 0; /* GLX-KTX2FREE2 off: ?noKtx2Free2=1 */
    U.free = FREE ? 1 : 0; U.freed = 0; U.freedBytes = 0; U.armed = 0; U.ctxReload = 0;
    const freedTex = [];
    const freeTex = t => {
      if (!t || t.__k2freed || !t.mipmaps || !t.mipmaps.length) return;
      let b = 0, n = 0;
      if (FREE2) {
        /* GLX-KTX2FREE2 (1.2.306): r128's Texture.clone() copies the mipmaps ARRAY but shares the mip OBJECTS, so nulling m.data on
           the first upload also emptied every clone made before it (player material clones uploaded later -> "compressedTexImage2D
           parameter 7 is not of type ArrayBufferView" and a solid black material). Now this texture just drops its own references
           (fresh mip records with no data); clones keep theirs until they upload, then drop them too (clones are armed below). */
        t.mipmaps = t.mipmaps.map(m => { if (m && m.data && m.data.byteLength > 0) { b += m.data.byteLength; n++; } return m ? {width: m.width, height: m.height, data: null} : m; });
      } else for (const m of t.mipmaps) if (m && m.data && m.data.byteLength > 0) { b += m.data.byteLength; m.data = null; n++; }
      t.__k2freed = 1; t.needsUpdate = false; U.freed++; U.freedBytes += b; freedTex.push(t);
      /* GLX-KTX2FREE2: once the data is gone, a later "needsUpdate = true" (e.g. the anisotropy pass) would make three re-upload
         empty mips -> compressedTexImage2D error and a black material. Keep the uploaded texture instead (count it). */
      if (FREE2) try { Object.defineProperty(t, 'needsUpdate', {configurable: true, get: function () { return false; }, set: function (v) { if (v === true) U.reuploadBlocked = (U.reuploadBlocked || 0) + 1; }}); } catch (_) {}
    };
    // GLX-KTX2FREE2: a clone made before the first upload keeps the mip data and frees its own references after its own upload
    const armClone = t => { if (t.__k2cloneArmed) return; t.__k2cloneArmed = 1; const pc = t.clone;
      t.clone = function () { const c = pc.apply(this, arguments);
        try { if (c && c.isCompressedTexture && c.mipmaps && c.mipmaps.length && c.mipmaps[0] && c.mipmaps[0].data) { U.clonesArmed++;
          const cp = c.onUpdate; c.onUpdate = function (tx) { try { if (cp) cp.call(this, tx); } catch (_) {} try { freeTex(c); } catch (_) {} c.onUpdate = cp || null; }; armClone(c); } } catch (_) {}
        return c; }; };
    const armFree = gltf => { if (!FREE) return; const seen = new Set();
      gltf.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) for (const k in m) { const t = m[k];
          if (t && t.isTexture && t.isCompressedTexture && !seen.has(t)) { seen.add(t); U.armed++;
            const prev = t.onUpdate;
            t.onUpdate = function (tx) { try { if (prev) prev.call(this, tx); } catch (_) {} try { freeTex(t); } catch (e) { U.freeErr = String(e).slice(0, 120); } t.onUpdate = prev || null; };
            if (FREE2) armClone(t); } } }); };
    const onCtx = () => { if (!FREE || !freedTex.length || U.ctxReload) return; U.ctxReload = 1;
      try { console.warn('GLX-KTX2PLAYER: graphics context lost after compressed player textures were freed; reloading the page'); } catch (_) {}
      try { W.location.reload(); } catch (_) {} };
    try { const cv = (typeof renderer !== 'undefined' && renderer && renderer.domElement) || (W.renderer && W.renderer.domElement);
      if (cv && cv.addEventListener) { cv.addEventListener('webglcontextlost', onCtx, false); } else W.addEventListener && W.addEventListener('webglcontextlost', onCtx, false); } catch (_) {}
    const needMeshopt = () => (W.MeshoptDecoder && W.MeshoptDecoder.supported !== false) ? Promise.resolve(W.MeshoptDecoder)
      : loadScript(P + 'meshopt_decoder.js' + VQ).then(() => { if (!W.MeshoptDecoder) throw new Error('MeshoptDecoder missing'); return W.MeshoptDecoder; });
    // ---- flat Float32 copies of quantized / interleaved attributes (joint indices stay integers) ----
    const G = ['getX', 'getY', 'getZ', 'getW'];
    const flatAttr = (A, keepInt) => {
      if (!A) return A;
      const inter = !!A.isInterleavedBufferAttribute, arr = inter ? A.data.array : A.array;
      if (!inter && (arr instanceof Float32Array || (keepInt && !A.normalized))) return A;
      const asF = !keepInt || !!A.normalized, n = A.count, k = A.itemSize, C = asF ? Float32Array : arr.constructor, out = new C(n * k);
      // GLX-BUFFPLAYER2 1.2.304 fix: r128's getX() returns the raw integer of a normalized (KHR_mesh_quantization) attribute,
      // so scale it back to -1..1 / 0..1 here (positions, normals, uvs, skin weights); before this the quantized body came out ~30000x too big.
      const den = (asF && A.normalized) ? (arr instanceof Int8Array ? 127 : arr instanceof Uint8Array ? 255 : arr instanceof Int16Array ? 32767 : arr instanceof Uint16Array ? 65535 : 1) : 1;
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const v = A[G[j]](i); out[i * k + j] = den === 1 ? v : Math.max(v / den, -1); }
      const B = new T.BufferAttribute(out, k, asF ? false : A.normalized); B.name = A.name; U.flat++; return B;
    };
    const flatten = gltf => { gltf.scene.traverse(o => { const g = o.geometry; if (!g || !g.attributes) return;
      for (const nm in g.attributes) { const a = g.attributes[nm], b = flatAttr(a, /^JOINTS_/.test(nm)); if (b !== a) g.setAttribute(nm, b); }
      if (g.morphAttributes) for (const nm in g.morphAttributes) { const arr = g.morphAttributes[nm]; for (let i = 0; i < arr.length; i++) arr[i] = flatAttr(arr[i], false); } }); };
    const patch = L => {
      if (!L || !L.prototype || typeof L.prototype.load !== 'function' || L.prototype.load.ktx2Player) return;
      const prior = L.prototype.load;
      L.prototype.load = function (url, onLoad, onProgress, onError) {
        let to = null;
        try { if (typeof url === 'string' && !U.broken && W.__noKtx2Player !== true && isPlayer(url)) to = mapFor(url); } catch (e) { U.err = 'map ' + String(e).slice(0, 120); }
        if (!to) return prior.apply(this, arguments);                 // not mapped: exactly the old path
        U.hits++; U.mapped++; U.on = 1; U.url = to;
        const self = this; let settled = false, timer = 0;
        const arm = () => { clearTimeout(timer); timer = setTimeout(() => back('stalled 30 s'), 30000); };
        stall = arm;
        const back = why => { if (settled) return; settled = true; clearTimeout(timer); stall = null; U.fallback++; U.broken = 1; U.on = 0;
          U.err = String(why && why.message || why).slice(0, 160);
          try { console.warn('GLX-KTX2PLAYER: using the PNG/JPG player file (' + U.err + ')'); } catch (_) {}
          return prior.call(self, url, onLoad, onProgress, onError); };
        needMeshopt().then(md => {
          self.setMeshoptDecoder(md); self.setKTX2Loader(proxy); arm();
          prior.call(self, to, g => { if (settled) return;
              try { flatten(g); } catch (e) { return back('flatten ' + e); }
              try { armFree(g); } catch (e) { U.freeErr = 'arm ' + String(e).slice(0, 100); }
              settled = true; clearTimeout(timer); stall = null; if (onLoad) return onLoad(g); },
            e => { if (e && e.lengthComputable !== undefined) { arm(); } if (onProgress) onProgress(e); },
            e => back(e || 'load failed'));
        }).catch(back);
      };
      L.prototype.load.ktx2Player = 1; U.patched = 1;
    };
    // GLTFLoader appears later (assets/models/lib.js). Chain behind the GLX-MDLPHONENEAR setter if it installed one.
    const d = Object.getOwnPropertyDescriptor(T, 'GLTFLoader'), prevSet = d && d.set; let cur = d && ('value' in d) ? d.value : undefined;
    const install = () => Object.defineProperty(T, 'GLTFLoader', {configurable: true, enumerable: true, get: () => cur,
      set: v => { cur = v; if (prevSet) { try { prevSet.call(T, v); } catch (_) {} } try { patch(v); } catch (e) { U.err = String(e).slice(0, 200); } install(); }});
    if (cur) patch(cur);
    install();
  } catch (e) { U.err = String(e && e.stack || e).slice(0, 240); }
})(typeof window !== 'undefined' ? window : this);
