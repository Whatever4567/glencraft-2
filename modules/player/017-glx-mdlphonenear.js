
/* GLX-MDLPHONENEAR (v1.2.276, Modelz + Skulpter): phone-budget near mesh for the player.
   On Phone quality the player's near model loads scottish-base-near-jetpack.glb instead of
   scottish-base-with-jetpack.glb: Skulpter's player-sculpt3-near.glb (70,501 tris instead of 113,815, with real chest,
   stomach and back depth; same 40 bones, bind matrices, rest pose, node names, material slots and morph targets; jetpack,
   gloves, sleeves, legs, shirt and sash keep their exact vertex count and order; only head skin, hair, eyes, kilt tartan
   and sporran are rebuilt; tools/near-source/rig-diff-sculpt3-near.txt). The file stores attributes interleaved, so they
   are flattened once after load (see flatten below).
   Only the URL of that one file is swapped, through THREE.GLTFLoader before the player loads (so this block sits just
   before the pilot runtime block, the one place it can run in time); the far model, the
   crystal armour file and TV/desktop are untouched. Off (before load): window.__noMdlPhoneNear = true or ?nophonenear. */
(function mdlPhoneNear(W) {
  const U = W.__mdlPhoneNear = {err: null, on: 0, hits: 0, phone: 0, url: null};
  try {
    if (W.__noMdlPhoneNear === true || /[?&]nophonenear/i.test(location.search)) { U.skipped = 1; return; }
    const T = W.THREE; if (!T) { U.err = 'no THREE'; return; }
    const SRC = 'scottish-base-v2/scottish-base-with-jetpack.glb', DST = 'assets/models/scottish-base-v2/scottish-base-near-jetpack.glb?v=1.2.276';
    const isPhone = () => { try { return typeof QUALITY !== 'undefined' && QUALITY === 'phone'; } catch (_) { return false; } };
    // Skulpter's file stores each primitive's attributes interleaved (one buffer, stride 52/68). Older game code reads and
    // writes geometry attributes through .array as if they were flat (e.g. the torso widening), which tears an interleaved
    // buffer apart (positions overwrite the joint indices: spikes). So de-interleave everything once, right after load.
    const flatAttr = A => { if (!A || !A.isInterleavedBufferAttribute) return A; const n = A.count, k = A.itemSize, C = A.data.array.constructor, out = new C(n * k), G = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) out[i * k + j] = A[G[j]](i);
      const B = new T.BufferAttribute(out, k, A.normalized); B.name = A.name; return B; };
    const flatten = gltf => { U.flat = 0; gltf.scene.traverse(o => { const g = o.geometry; if (!g || !g.attributes) return;
      for (const nm in g.attributes) { const A = g.attributes[nm]; if (A && A.isInterleavedBufferAttribute) { g.setAttribute(nm, flatAttr(A)); U.flat++; } }
      if (g.morphAttributes) for (const nm in g.morphAttributes) { const arr = g.morphAttributes[nm]; for (let i = 0; i < arr.length; i++) if (arr[i] && arr[i].isInterleavedBufferAttribute) { arr[i] = flatAttr(arr[i]); U.flat++; } } }); };
    const patch = L => {
      if (!L || !L.prototype || L.prototype.load.mdlPhoneNear) return;
      const prior = L.prototype.load;
      L.prototype.load = function (url, onLoad, onProgress, onError) {
        try {
          if (typeof url === 'string' && url.indexOf(SRC) >= 0 && W.__noMdlPhoneNear !== true && isPhone()) {
            U.hits++; U.on = 1; U.phone = 1; U.url = DST;
            const self = this, fail = onError;
            // if the phone file cannot be loaded, fall back to the original file
            return prior.call(this, DST, function (gltf) { try { flatten(gltf); } catch (e) { U.err = 'flatten ' + String(e).slice(0, 160); } return onLoad && onLoad(gltf); }, onProgress, function (e) { U.err = 'load ' + String(e && e.message || e).slice(0, 120); U.on = 0; return prior.call(self, url, onLoad, onProgress, fail); });
          }
        } catch (e) { U.err = String(e).slice(0, 200); }
        return prior.apply(this, arguments);
      };
      L.prototype.load.mdlPhoneNear = 1; U.patched = 1;
    };
    // This block sits just before the pilot runtime block, which starts loading the player as soon as GLTFLoader
    // exists. GLTFLoader comes from assets/models/lib.js (async), so patch it now or the moment lib.js sets it.
    if (T.GLTFLoader) patch(T.GLTFLoader);
    else Object.defineProperty(T, 'GLTFLoader', {configurable: true, enumerable: true, get: function () { return undefined; },
      set: function (v) { Object.defineProperty(T, 'GLTFLoader', {configurable: true, enumerable: true, writable: true, value: v}); try { patch(v); } catch (e) { U.err = String(e).slice(0, 200); } }});
  } catch (e) { U.err = String(e && e.stack || e).slice(0, 240); }
})(typeof window !== 'undefined' ? window : this);
