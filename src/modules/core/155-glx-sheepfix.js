
/* GLX-SHEEPFIX (v1.2.277, Visualz): the sheep's fleece was drawn about half as bright as the painted texture.
   Cause: GLX-C313 (v1.1.23, `use()` in the block that starts "GLX-C313 (v1.1.23): our own haggis model") tags sheep2_2k/4k.webp as sRGB, but this
   renderer outputs LINEAR (outputEncoding 3000) with ACES and never converts back, so a 160/255 fleece texel lands at 0.36 instead of 0.63. The baked
   vertex colours (~0.64) then darken it again. Block textures are not tagged sRGB (used as-is), so the sheep was the odd one out.
   Fix: on the sheep's own materials only, re-encode the sampled texel back to sRGB inside map_fragment (net = the painted value, like the blocks).
   Per-material shader patch chained after the existing onBeforeCompile; it replaces map_fragment (3 lines in r128). No new texture, no extra
   upload, no per-frame cost. Off: window.__noSheepFix = true (read live, once a second). Pig, cow, haggis and everything else are untouched. */
(function glxSheepFix(W) {
  'use strict';
  const U = W.__glxSheepFix = {ver: 'sheepfix-1', err: null, patched: 0};
  const SF = {value: 1};
  const sync = () => { SF.value = W.__noSheepFix ? 0 : 1; };
  sync(); setInterval(sync, 1000);
  const MAPF = '#ifdef USE_MAP\n  /* sheepfix: as map_fragment, but undo the sRGB decode on the fleece texel */\n  vec4 texelColor = texture2D( map, vUv );\n  texelColor = mapTexelToLinear( texelColor );\n  texelColor = mix( texelColor, LinearTosRGB( texelColor ), sheepFixOn );\n  diffuseColor *= texelColor;\n#endif';
  function patchMat(m) {
    if (!m || !m.userData || m.userData.__sheepFix) return;
    m.userData.__sheepFix = 1;
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = function (sh) {
      try { if (prev) prev.apply(this, arguments); } catch (_) {}
      if (sh.fragmentShader.indexOf('#include <map_fragment>') < 0) return;
      sh.uniforms.sheepFixOn = SF;
      sh.fragmentShader = 'uniform float sheepFixOn;\n' + sh.fragmentShader.replace('#include <map_fragment>', MAPF);
    };
    m.needsUpdate = true; U.patched++;
  }
  function patchModel(root) { root.traverse(o => { if (o.isMesh) for (const mm of [].concat(o.material)) patchMat(mm); }); }
  function install() {
    const C = W.__c135; if (!C || !C.post) return false;
    if (C.__sheepFix) return true; C.__sheepFix = 1;
    C.post.push((a, c, M, m) => { try { if (a && a.kind === 'sheep' && c && c.f === 'sheep2' && m) patchModel(m); } catch (e) { U.err = U.err || String(e); } });
    try { if (typeof mobs !== 'undefined') for (const a of mobs) if (a && a.kind === 'sheep' && a.__hd && a.__hd.m) patchModel(a.__hd.m); } catch (e) { U.err = U.err || String(e); }
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { U.err = String(e); }
})(typeof window !== 'undefined' ? window : this);
