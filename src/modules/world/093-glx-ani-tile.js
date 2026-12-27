
/* GLX-ANITILE (v1.2.188, Animations step 6b): held blocks get a bevelled tile.
   Every plain held block (the 0.16 m cube makeItemMesh builds with the world's BLOCK_MATS) now uses ONE shared
   bevelled cube geometry (4x4 vertices per face, 108 triangles, smooth 45 degree edge normals, the same six
   material groups and UV layout as BoxGeometry, so no extra draw calls) with baked per-face shade (top 1.0,
   east/west 0.90, north/south 0.80, bottom 0.70) on a copy of the block material made once per block type
   (vertexColors on; map, colour and shader hooks follow the world material). Granite stone (FP1347) and any
   block whose mesh another patch has already changed are left exactly as they were.
   Third person: the held block on the character is scaled to the same world size as in first person
   (TP/FP size ratio was 1.42). Grip data (U.POSE) is not touched.
   window.__noAniTile = 1 turns it off for newly built held items. Stats: window.__aniTile. */
(function aniTile(W) {
  'use strict';
  const U = W.__aniTile = {err: null, ver: 'anitile-1', made: 0, mats: 0, tp: 0, kTp: 0.705};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  let GEO = null; const MC = new Map();
  const SH = [0.90, 0.90, 1.0, 0.70, 0.80, 0.80];   // BoxGeometry face order: +x -x +y -y +z -z
  function geo() {
    if (GEO) return GEO;
    const T = THREE, h = 0.08, b = 0.0032, hi = h - b, P = [], N = [], UV = [], C = [], I = [], G = [];
    // the same planes as THREE.BoxGeometry (u, v, w axes, u/v directions, face sign)
    const F = [[2, 1, 0, -1, -1, 1], [2, 1, 0, 1, -1, -1], [0, 2, 1, 1, 1, 1], [0, 2, 1, 1, -1, -1], [0, 1, 2, 1, -1, 1], [0, 1, 2, -1, -1, -1]];
    const S = [-h, -hi, hi, h], p = [0, 0, 0], c = [0, 0, 0];
    let vb = 0, start = 0;
    for (let f = 0; f < 6; f++) {
      const [u, v, w, ud, vd, ws] = F[f];
      for (let iy = 0; iy < 4; iy++) for (let ix = 0; ix < 4; ix++) {
        const x = S[ix], y = S[iy];
        p[u] = x * ud; p[v] = y * vd; p[w] = h * ws;
        for (let k = 0; k < 3; k++) c[k] = Math.max(-hi, Math.min(hi, p[k]));
        let dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        P.push(c[0] + dx * b, c[1] + dy * b, c[2] + dz * b); N.push(dx, dy, dz);
        UV.push((x + h) / (2 * h), 1 - (y + h) / (2 * h)); C.push(SH[f], SH[f], SH[f]);
      }
      for (let iy = 0; iy < 3; iy++) for (let ix = 0; ix < 3; ix++) {
        const a = vb + ix + 4 * iy, bb = vb + ix + 4 * (iy + 1), cc = vb + ix + 1 + 4 * (iy + 1), d = vb + ix + 1 + 4 * iy;
        I.push(a, bb, d, bb, cc, d);
      }
      G.push([start, 54, f]); start += 54; vb += 16;
    }
    const g = new T.BufferGeometry();
    g.setIndex(I); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    for (const [s0, n, m] of G) g.addGroup(s0, n, m);
    g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.aniTile = 1;
    return (GEO = g);
  }
  function copyMat(src) {
    let m = MC.get(src); if (m) return m;
    m = src.clone(); m.vertexColors = true; m.userData = Object.assign({}, src.userData, {aniTileOf: 1});
    if (src.onBeforeCompile) m.onBeforeCompile = src.onBeforeCompile;
    if (src.customProgramCacheKey) m.customProgramCacheKey = src.customProgramCacheKey;
    m.__aniSrc = src; MC.set(src, m); U.mats++; return m;
  }
  function follow(m) { const s = m && m.__aniSrc; if (!s) return; if (m.map !== s.map) { m.map = s.map; } if (m.color && s.color && !m.color.equals(s.color)) m.color.copy(s.color); m.opacity = s.opacity; m.visible = s.visible; }
  U.follow = follow;
  function tile(g, id) {
    if (W.__noAniTile || !g || !g.userData || !g.userData.block || g.userData.fp1347 || id === 3 || g.children.length !== 1) return g;
    const m = g.children[0]; if (!m.isMesh || !m.geometry || m.geometry.type !== 'BoxGeometry' || m.children.length) return g;
    const pr = m.geometry.parameters; if (!pr || Math.abs(pr.width - 0.16) > 1e-6 || Math.abs(pr.height - 0.16) > 1e-6 || Math.abs(pr.depth - 0.16) > 1e-6) return g;
    let src; try { src = BLOCK_MATS[id]; } catch (_) { return g; }
    if (!src) return g;
    if (Array.isArray(src)) { if (!Array.isArray(m.material) || m.material.length !== src.length || m.material.some((x, i) => x !== src[i])) return g; }
    else if (m.material !== src) return g;   // only the untouched world material
    m.geometry = geo(); m.material = Array.isArray(src) ? src.map(copyMat) : copyMat(src);   // a new array each time; the copies inside are shared
    g.userData.aniTile = 1; m.userData.aniTile = 1; U.made++; return g;
  }
  function install() {
    if (typeof makeItemMesh !== 'function' || makeItemMesh.__aniTile) return typeof makeItemMesh === 'function';
    const prev = makeItemMesh;
    const w = function (id) { const g = prev.apply(this, arguments); try { return tile(g, id); } catch (e) { ERR('tile', e); return g; } };
    w.__aniTile = 1; Object.keys(prev).forEach(k => { if (!(k in w)) try { w[k] = prev[k]; } catch (_) {} });
    W.makeItemMesh = w; try { makeItemMesh = w; } catch (_) {} return true;
  }
  // third person: the same world size as in first person (scale the block inside the socket, the socket itself is untouched)
  U.tpFix = function () {
    try { if (W.__noAniTile || typeof heldMesh3p === 'undefined' || !heldMesh3p || !heldMesh3p.userData.aniTile) return;
      const m = heldMesh3p.children[0]; if (m && !m.userData.aniTp) { m.scale.multiplyScalar(U.kTp); m.userData.aniTp = 1; U.tp++; } } catch (e) { ERR('tp', e); }
  };
  U.tick = function () { try { const h = typeof held !== 'undefined' && held && held.children[0]; if (h && h.userData.aniTile) { const m = h.children[0].material; if (Array.isArray(m)) m.forEach(follow); else follow(m); } } catch (e) { ERR('follow', e); } };
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
