
/* GLX-TERRAIN-PATHS-335 (Earth Accuracy 3d): Scottish biome-matched flowers, lower natural foliage density,
   clean foliage card edges, spawn clearing detail, building-foot blending and natural curved paths from spawn
   to every castle approach and the spawn village landmarks. Strictly additive: no old code edited or deleted.
   Visual-only world of overlays and temporary per-chunk mesh swaps: the saved world blocks are never changed.
   Castles are read-only (nothing is drawn or swapped inside castle grounds).
   Off-switch: ?noTerrainPaths=1, window.__noTerrainPaths = true, or localStorage.noTerrainPaths === '1'. */
(function glxTerrainPaths335(WIN) {
  'use strict';
  var U = WIN.__terrainPaths335 = {ver: 'tp335-1', on: 0, chunks: 0, thinned: 0, remapped: 0, kept: 0, paths: 0,
    pathQuads: 0, mounds: 0, boulders: 0, skirts: 0, edgesFixed: 0, builds: 0, ms: 0, hooked: 0, err: null};
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 180); }
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('noTerrainPaths') === '1'); } catch (_) { return false; } }
  function isOff() { var q = ''; try { q = String(location.search || ''); } catch (_) {} return q.indexOf('noTerrainPaths=1') >= 0 || !!WIN.__noTerrainPaths || lsOff(); }
  function ready() { try { return typeof started !== 'undefined' && !!started && typeof world !== 'undefined' && !!world && typeof buildChunk === 'function' && typeof chunkObjs !== 'undefined'; } catch (_) { return false; } }
  function overworld() { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen); } catch (_) { return true; } }
  function hsh(x, z, s) { var h = ((x * 374761393) ^ (z * 668265263) ^ (s * 2246822519)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function placed(i) { try { return typeof placedSet !== 'undefined' && placedSet && placedSet.has(i); } catch (_) { return false; } }
  var IDX = function (x, y, z) { return (x * H + y) * D + z; };
  function softB(b) { try { return !b || PLANT[b] === 1 || LEAFY[b] || LOGGY[b]; } catch (_) { return !b; } }

  /* ---------------- castles (read-only) ---------------- */
  var castleCache = null, castleKey = '';
  function castles() {
    var out = [], key = '';
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) { out.push({k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28}); } }
    } catch (_) {}
    try { var bc = WIN.__gb6 && __gb6.blackC ? __gb6.blackC() : null; if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({k: 'black', x: +bc[1], z: +bc[2], r: 28}); } catch (_) {}
    key = out.map(function (o) { return o.k + o.x + ',' + o.z; }).join('|') + ':' + W;
    if (castleCache && key === castleKey) return castleCache;
    castleKey = key; castleCache = out; return out;
  }
  function nearCastle(x, z, pad) { var cs = castles(); for (var i = 0; i < cs.length; i++) { var dx = x - cs[i].x, dz = z - cs[i].z, r = cs[i].r + (pad || 0); if (dx * dx + dz * dz < r * r) return true; } return false; }
  var _spCache340 = null, _spKey340 = '';
  function spawnXZ() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length) return [g9spawn[0], g9spawn[2]]; } catch (_) {}
    if (!window.__noPerf340) {
      var wk = (typeof W !== 'undefined' ? W : 0) + 'x' + (typeof D !== 'undefined' ? D : 0);
      if (_spCache340 && _spKey340 === wk) return _spCache340;
      try { if (typeof P !== 'undefined' && P) { _spCache340 = [Math.floor(P.x), Math.floor(P.z)]; _spKey340 = wk; return _spCache340; } } catch (_) {}
    }
    try { if (typeof P !== 'undefined' && P) return [Math.floor(P.x), Math.floor(P.z)]; } catch (_) {}
    return [W >> 1, D >> 1];
  }

  /* ---------------- ground sampling ---------------- */
  var _gtCache351 = null;
  function groundTop(x, z) { /* highest non-plant, non-leaf block (cached) */
    if (x < 0 || z < 0 || x >= W || z >= D) return -1;
    if (_gtCache351) {
      var ck = (x << 12) | z;
      var cv = _gtCache351.get(ck);
      if (cv !== undefined) return cv;
      var res = 0;
      for (var y = H - 2; y > 0; y--) { var b = world[IDX(x, y, z)]; if (b && !softB(b)) { res = y; break; } }
      _gtCache351.set(ck, res);
      return res;
    }
    for (var y = H - 2; y > 0; y--) { var b = world[IDX(x, y, z)]; if (b && !softB(b)) return y; }
    return 0;
  }
  function nearWater(x, z, r) {
    var sea = SEA;
    for (var dx = -r; dx <= r; dx++) for (var dz = -r; dz <= r; dz++) {
      var X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= D) continue;
      for (var y = sea + 3; y >= sea - 2 && y > 0; y--) if (world[IDX(X, y, Z)] === T.WATER) return true;
      var t = groundTop(X, Z); if (t >= 0 && t <= sea) return true;
    }
    return false;
  }
  function nearLeaves(x, z, r) {
    for (var dx = -r; dx <= r; dx++) for (var dz = -r; dz <= r; dz++) {
      var X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= D) continue;
      var gt = groundTop(X, Z);
      for (var y = gt + 1; y <= Math.min(H - 2, gt + 14); y++) { var b = world[IDX(X, y, Z)]; if (b && (LEAFY[b] || LOGGY[b])) return true; }
    }
    return false;
  }
  function slope(x, z, g) { var m = 0, d = [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (var i = 0; i < 4; i++) { var t = groundTop(x + d[i][0], z + d[i][1]); if (t >= 0) m = Math.max(m, Math.abs(t - g)); } return m; }

  /* ---------------- a) Scottish flora + lower density (temporary swap during chunk meshing) ---------------- */
  var FLOWER = null;
  function flowerSet() {
    if (FLOWER) return FLOWER;
    FLOWER = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.FERN, T.REEDS].forEach(function (id) { if (id != null) FLOWER[id] = 1; });
    return FLOWER;
  }
  function biomeKind(x, z, g, ground) {
    if (ground === T.SAND || nearWater(x, z, 2)) return 'shore';
    var wood = ground === (T.PODZOL || -1) || ground === (T.MOSS || -1) || nearLeaves(x, z, 3);
    if (wood) return 'wood';
    var hi = g - SEA;
    if (ground === T.HEATHER || hi >= 14 || slope(x, z, g) >= 2) return 'moor';
    return 'glen';
  }
  function pickFlora(kind, x, z) {
    var r = hsh(x, z, 91), FE = T.FERN, RE = T.REEDS;
    if (kind === 'shore') return RE || T.TALLGRASS;
    if (kind === 'wood') return r < 0.55 ? T.BLUEBELL : (r < 0.88 ? (FE || T.BLUEBELL) : T.TALLGRASS);
    if (kind === 'moor') return r < 0.5 ? T.THISTLE : T.TALLGRASS; /* tall grass carries the purple heather undergrowth look */
    /* glen: golden / white meadow wildflowers */
    return r < 0.38 ? T.DANDELION : r < 0.7 ? T.DAFFODIL : r < 0.82 ? T.BLUEBELL : T.TALLGRASS;
  }
  function keepChance(id, kind) {
    var grass = id === T.TALLGRASS;
    if (kind === 'glen') return grass ? 0.5 : 0.62;
    if (kind === 'moor') return grass ? 0.55 : 0.66;
    if (kind === 'wood') return grass ? 0.6 : 0.7;
    return grass ? 0.6 : 0.75;
  }
  var swapLog = [];
  function swapChunk(cx, cz) {
    swapLog.length = 0; _gtCache351 = new Map();
    var F = flowerSet(), x0 = cx * CH, z0 = cz * CH, x1 = Math.min(W, x0 + CH), z1 = Math.min(D, z0 + CH);
    for (var x = x0; x < x1; x++) for (var z = z0; z < z1; z++) {
      var col = x * H * D + z, g = -1;
      for (var y = H - 2; y > 0; y--) { var b = world[col + y * D]; if (b && !softB(b)) { g = y; break; } }
      if (g < 1 || g + 1 >= H - 1) continue;
      var top = g + 1, ground = world[col + g * D], i0 = col + top * D;
      if (!F[world[i0]]) continue;
      if (placed(i0) || nearCastle(x, z, 0)) continue;
      var kind = biomeKind(x, z, g, ground);
      var id = world[i0], keep = hsh(x, z, 17) < keepChance(id, kind) || hsh(x >> 2, z >> 2, 23) > 0.82 && hsh(x, z, 29) < 0.8;
      if (onPath(x, z) && id === T.TALLGRASS && hsh(x, z, 61) < 0.6) keep = false;
      /* upper block of double-tall grass */
      var up = top + 1 < H ? col + (top + 1) * D : -1, hasUp = up >= 0 && F[world[up]];
      if (!keep) {
        swapLog.push(i0, id); world[i0] = 0; U.thinned++;
        if (hasUp) { swapLog.push(up, world[up]); world[up] = 0; }
        continue;
      }
      U.kept++;
      if (id !== T.TALLGRASS) {
        var want = pickFlora(kind, x, z);
        if (want && want !== id) { swapLog.push(i0, id); world[i0] = want; U.remapped++; }
      } else if (kind === 'shore' && T.REEDS && hsh(x, z, 41) < 0.35) {
        swapLog.push(i0, id); world[i0] = T.REEDS; U.remapped++;
        if (hasUp) { swapLog.push(up, world[up]); world[up] = 0; }
      } else if (kind === 'wood' && T.FERN && hsh(x, z, 43) < 0.3) {
        swapLog.push(i0, id); world[i0] = T.FERN; U.remapped++;
        if (hasUp) { swapLog.push(up, world[up]); world[up] = 0; }
      }
    }
  }
  function restoreSwap() { for (var i = 0; i < swapLog.length; i += 2) world[swapLog[i]] = swapLog[i + 1]; swapLog.length = 0; }

  /* clean the dark alpha fringe on any foliage cards that are still drawn (standalone, no 3D foliage pass) */
  var edgeSaved = [];
  function fixEdges() {
    try {
      var ids = flowerSet();
      for (var k in ids) {
        var m = PLANT_MATS[k]; if (!m) continue; m = Array.isArray(m) ? m : [m];
        for (var j = 0; j < m.length; j++) {
          var mm = m[j]; if (!mm || mm.userData.__tp335) continue;
          mm.userData.__tp335 = {a: mm.alphaTest, p: mm.alphaToCoverage};
          if (mm.alphaTest < 0.5) mm.alphaTest = 0.5;
          mm.alphaToCoverage = true;
          if (mm.map) { mm.map.premultiplyAlpha = false; }
          mm.needsUpdate = true; edgeSaved.push(mm); U.edgesFixed++;
        }
      }
    } catch (e) { ERR('edges', e); }
  }
  function unfixEdges() { for (var i = 0; i < edgeSaved.length; i++) { var m = edgeSaved[i], s = m.userData.__tp335; if (s) { m.alphaTest = s.a; m.alphaToCoverage = s.p; delete m.userData.__tp335; m.needsUpdate = true; } } edgeSaved = []; U.edgesFixed = 0; }

  /* ---------------- overlay geometry helpers ---------------- */
  function MB() { this.p = []; this.c = []; this.n = []; }
  MB.prototype.tri = function (a, b, c, col, k) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l; ny /= l; nz /= l; if (ny < -0.2) { nx = -nx; ny = -ny; nz = -nz; }
    var q = [a, b, c, a, c, b];
    for (var i = 0; i < 6; i++) { this.p.push(q[i][0], q[i][1], q[i][2]); this.c.push(col[0] * k, col[1] * k, col[2] * k); this.n.push(nx * 0.35, ny * 0.35 + 0.65 * (ny < 0 ? -1 : 1), nz * 0.35); }
  };
  MB.prototype.quad = function (a, b, c, d, col, k) { this.tri(a, b, c, col, k); this.tri(a, c, d, col, k); };
  function meshOf(mb, name, order) {
    if (!mb.p.length) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(mb.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(mb.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(mb.c, 3));
    g.computeBoundingSphere();
    var m = new THREE.Mesh(g, OVERMAT); m.name = name; m.renderOrder = order || 0; m.matrixAutoUpdate = false; m.frustumCulled = true;
    return m;
  }
  var OVERMAT = null, root = null;
  function ensureRoot() {
    if (!OVERMAT) OVERMAT = new THREE.MeshBasicMaterial({vertexColors: (THREE.VertexColors || true), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2});
    if (!root) { root = new THREE.Group(); root.name = 'glxTerrainPaths335'; }
    if (!root.parent && typeof scene !== 'undefined') scene.add(root);
  }
  function clearRoot() { if (!root) return; while (root.children.length) { var c = root.children.pop(); try { c.geometry.dispose(); } catch (_) {} } if (root.parent) root.parent.remove(root); }

  var GRASS_C = [0.36, 0.52, 0.24], MOSS_C = [0.30, 0.42, 0.20], STONE_C = [0.46, 0.47, 0.45], SOIL_C = [0.40, 0.31, 0.20], DIRT_C = [0.45, 0.35, 0.22], COBBLE_C = [0.55, 0.54, 0.50];
  function groundish(b) { return b === T.GRASS || b === T.HEATHER || b === T.DIRT || b === (T.MOSS || -2) || b === (T.PODZOL || -2) || b === T.PEAT; }

  /* ---------------- b1) spawn clearing detail ---------------- */
  function buildSpawnDetail() {
    var sp = spawnXZ(), sx = sp[0], sz = sp[1], R = 34, mb = new MB(), mbB = new MB(), flat = 0, n = 0;
    var hs = [];
    for (var a = 0; a < 24; a++) { var x = Math.round(sx + Math.cos(a / 24 * 6.283) * 18), z = Math.round(sz + Math.sin(a / 24 * 6.283) * 18); var t = groundTop(x, z); if (t > 0) hs.push(t); }
    if (hs.length < 8) return;
    hs.sort(function (p, q) { return p - q; }); var med = hs[hs.length >> 1];
    for (var i = 0; i < hs.length; i++) if (Math.abs(hs[i] - med) <= 1) flat++;
    U.spawnFlat = +(flat / hs.length).toFixed(2);
    /* low rolling contours: gentle domes, taller toward the rim of the clearing so the middle stays walkable-looking */
    for (var gx = sx - R; gx <= sx + R; gx += 5) for (var gz = sz - R; gz <= sz + R; gz += 5) {
      var cx = gx + (hsh(gx, gz, 3) - 0.5) * 3, cz = gz + (hsh(gx, gz, 5) - 0.5) * 3, d = Math.hypot(cx - sx, cz - sz);
      if (d < 5 || d > R) continue;
      var X = Math.round(cx), Z = Math.round(cz), g = groundTop(X, Z); if (g <= SEA || !groundish(world[IDX(X, g, Z)])) continue;
      if (world[IDX(X, g + 1, Z)] && !softB(world[IDX(X, g + 1, Z)])) continue;
      if (nearCastle(X, Z, 2) || hsh(gx, gz, 7) > 0.62) continue;
      var rad = 1.6 + hsh(gx, gz, 11) * 1.8, hgt = (0.18 + hsh(gx, gz, 13) * 0.22) * Math.min(1, 0.45 + d / R), SEG = 7;
      var top = [cx, g + 1 + hgt, cz], ring = [];
      for (var s = 0; s < SEG; s++) { var an = s / SEG * 6.283, rr = rad * (0.85 + hsh(gx + s, gz, 15) * 0.3), rx = cx + Math.cos(an) * rr, rz = cz + Math.sin(an) * rr; var gt = groundTop(Math.floor(rx), Math.floor(rz)); ring.push([rx, (gt > 0 ? gt : g) + 1.01, rz]); }
      var k = 0.92 + hsh(gx, gz, 19) * 0.14, col = hsh(gx, gz, 21) < 0.3 ? MOSS_C : GRASS_C;
      for (s = 0; s < SEG; s++) mb.tri(top, ring[s], ring[(s + 1) % SEG], col, k);
      U.mounds++;
      if (hsh(gx, gz, 27) < 0.28) boulder(mbB, cx + rad * 0.6, cz - rad * 0.5, 0.45 + hsh(gx, gz, 31) * 0.4);
    }
    var m1 = meshOf(mb, 'tp335SpawnContours'), m2 = meshOf(mbB, 'tp335SpawnBoulders'); if (m1) root.add(m1); if (m2) root.add(m2);
  }
  function boulder(mb, cx, cz, s) {
    var X = Math.floor(cx), Z = Math.floor(cz), g = groundTop(X, Z); if (g <= SEA || nearCastle(X, Z, 1)) return;
    var y0 = g + 1, SEG = 6, lo = [], hi = [], hgt = s * 0.8;
    for (var i = 0; i < SEG; i++) { var an = i / SEG * 6.283 + hsh(X, Z, 2), r1 = s * (0.85 + hsh(X + i, Z, 4) * 0.3), r2 = r1 * 0.62; lo.push([cx + Math.cos(an) * r1, y0 - 0.05, cz + Math.sin(an) * r1]); hi.push([cx + Math.cos(an) * r2, y0 + hgt * (0.8 + hsh(X, Z + i, 6) * 0.3), cz + Math.sin(an) * r2]); }
    var top = [cx, y0 + hgt * 1.05, cz], mossy = hsh(X, Z, 8) < 0.6;
    for (i = 0; i < SEG; i++) { var j = (i + 1) % SEG; mb.quad(lo[i], lo[j], hi[j], hi[i], STONE_C, 0.9 + (i % 2) * 0.08); mb.tri(top, hi[i], hi[j], mossy ? MOSS_C : STONE_C, 1.0); }
    U.boulders++;
  }

  /* ---------------- b2) building-foot blending (non-castle structures) ---------------- */
  function builtGround(b) {
    try { return b === T.PLANKS || b === T.COBBLE || b === T.STONEBRICK || b === T.MOSSYBRICK || b === (T.HARL || -2) || b === (T.BRICK || -2) || b === T.LOG; } catch (_) { return false; }
  }
  function buildSkirts() {
    var mb = new MB(), count = 0, LIMIT = 6000;
    for (var x = 2; x < W - 2 && count < LIMIT; x++) for (var z = 2; z < D - 2; z++) {
      var g = groundTop(x, z); if (g <= SEA) continue;
      var b = world[IDX(x, g, z)]; if (!builtGround(b) || nearCastle(x, z, 3)) continue;
      var d = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var X = x + d[i][0], Z = z + d[i][1], t = groundTop(X, Z); if (t <= SEA) continue;
        var nb = world[IDX(X, t, Z)]; if (!groundish(nb) || builtGround(nb)) continue;
        if (nearCastle(X, Z, 3)) continue;
        /* soft soil / moss skirt sloping from the wall foot out onto the ground */
        var y0 = Math.max(t, g - 1) + 1, inner, outer, e = 0.02;
        if (d[i][0] === 1) { inner = [[x + 1, y0 + 0.22, z], [x + 1, y0 + 0.22, z + 1]]; outer = [[x + 1.9, t + 1 + e, z - 0.1], [x + 1.9, t + 1 + e, z + 1.1]]; }
        else if (d[i][0] === -1) { inner = [[x, y0 + 0.22, z + 1], [x, y0 + 0.22, z]]; outer = [[x - 0.9, t + 1 + e, z + 1.1], [x - 0.9, t + 1 + e, z - 0.1]]; }
        else if (d[i][1] === 1) { inner = [[x + 1, y0 + 0.22, z + 1], [x, y0 + 0.22, z + 1]]; outer = [[x + 1.1, t + 1 + e, z + 1.9], [x - 0.1, t + 1 + e, z + 1.9]]; }
        else { inner = [[x, y0 + 0.22, z], [x + 1, y0 + 0.22, z]]; outer = [[x - 0.1, t + 1 + e, z - 0.9], [x + 1.1, t + 1 + e, z - 0.9]]; }
        var col = hsh(X, Z, 33) < 0.45 ? MOSS_C : hsh(X, Z, 35) < 0.5 ? GRASS_C : SOIL_C;
        mb.quad(inner[0], inner[1], outer[1], outer[0], col, 0.95);
        count++; U.skirts++;
      }
    }
    var m = meshOf(mb, 'tp335BuildingSkirts'); if (m) root.add(m);
  }

  /* ---------------- c) natural curved paths ---------------- */
  var PATHSET = null;
  function curve(ax, az, bx, bz, ph) {
    var L = Math.hypot(bx - ax, bz - az), N = Math.max(4, Math.ceil(L)), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, pts = [];
    var amp = Math.min(22, L * 0.1);
    for (var t = 0; t <= N; t++) { var f = t / N, tap = Math.sin(Math.PI * f), off = tap * (amp * Math.sin(f * 6.283 * 0.9 + ph) + amp * 0.4 * Math.sin(f * 6.283 * 2.3 + ph * 1.7)); pts.push([ax + ux * t + nx * off, az + uz * t + nz * off]); }
    for (var p = 0; p < 3; p++) for (var i = 1; i < pts.length - 1; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4; pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; }
    return pts;
  }
  function layPath(mb, pts) {
    var quads = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), nz = Math.cos(ang);
      var xa = Math.floor(a[0]), za = Math.floor(a[1]);
      if (xa < 2 || za < 2 || xa >= W - 2 || za >= D - 2) continue;
      var ga = groundTop(xa, za); if (ga <= SEA) continue;
      if (world[IDX(xa, ga, za)] === T.WATER) continue;
      if (nearCastle(a[0], a[1], 1)) continue;
      var wHalf = 1.05, eHalf = 1.55;
      function P(px, pz, o, lift) { var X = px + nx * o, Z = pz + nz * o, g = groundTop(Math.floor(X), Math.floor(Z)); if (g < 0) g = ga; return [X, Math.max(g, ga - 1) + 1 + lift, Z]; }
      var L0 = P(a[0], a[1], -eHalf, 0.025), L1 = P(a[0], a[1], -wHalf, 0.035), R1 = P(a[0], a[1], wHalf, 0.035), R0 = P(a[0], a[1], eHalf, 0.025);
      var M0 = P(b[0], b[1], -eHalf, 0.025), M1 = P(b[0], b[1], -wHalf, 0.035), S1 = P(b[0], b[1], wHalf, 0.035), S0 = P(b[0], b[1], eHalf, 0.025);
      var k = 0.9 + hsh(xa, za, 51) * 0.16;
      mb.quad(L1, R1, S1, M1, DIRT_C, k);
      var ec = hsh(xa, za, 53) < 0.5 ? COBBLE_C : GRASS_C;
      mb.quad(L0, L1, M1, M0, ec, 0.98); mb.quad(R1, R0, S0, S1, ec, 0.98);
      quads++;
      var key = xa * 4096 + za; PATHSET.add(key);
    }
    return quads;
  }
  function buildPaths() {
    PATHSET = new Set();
    var sp = spawnXZ(), sx = sp[0] + 0.5, sz = sp[1] + 0.5, mb = new MB(), cs = castles(), ph = 0.7;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], L = Math.hypot(c.x - sx, c.z - sz); if (L < c.r + 14) continue;
      var ux = (c.x - sx) / L, uz = (c.z - sz) / L;
      var ax = sx + ux * 4, az = sz + uz * 4, bx = c.x - ux * (c.r + 3), bz = c.z - uz * (c.r + 3); /* stops outside the castle grounds */
      var q = layPath(mb, curve(ax, az, bx, bz, ph += 1.3)); if (q) { U.paths++; U.pathQuads += q; }
    }
    /* short curved lanes from spawn to the village cottages around it */
    var spots = [[-16, 4], [13, -9], [17, 6], [11, 16]];
    for (i = 0; i < spots.length; i++) {
      var tx = sx + spots[i][0], tz = sz + spots[i][1]; if (tx < 3 || tz < 3 || tx >= W - 3 || tz >= D - 3 || nearCastle(tx, tz, 2)) continue;
      var q2 = layPath(mb, curve(sx, sz, tx, tz, ph += 0.9)); if (q2) { U.paths++; U.pathQuads += q2; }
    }
    var m = meshOf(mb, 'tp335Paths', 1); if (m) root.add(m);
  }
  function onPath(x, z) { return PATHSET && PATHSET.has(x * 4096 + z); }

  /* ---------------- lifecycle ---------------- */
  var active = false, builtKey = '', hooked = false, baseBC = null;
  function worldKey() { var s = spawnXZ(); return W + 'x' + D + ':' + s[0] + ',' + s[1] + ':' + castleKey + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0); }
  function overlaysOn() { var q = ''; try { q = String(location.search || ''); } catch (_) {} return q.indexOf('tp335Overlays=1') >= 0 || !!WIN.__tp335Overlays; }
  function rebuildOverlays() {
    ensureRoot(); clearRoot(); ensureRoot();
    U.mounds = U.boulders = U.skirts = U.paths = U.pathQuads = 0;
    if (!overlaysOn()) { U.overlaysSkipped = 1; return; }
    var t0 = performance.now();
    try { buildPaths(); } catch (e) { ERR('paths', e); }
    try { buildSpawnDetail(); } catch (e) { ERR('spawn', e); }
    try { buildSkirts(); } catch (e) { ERR('skirts', e); }
    U.ms = Math.round(performance.now() - t0);
  }
  function rebuildAllChunks() { try { dirtyAll = true; } catch (_) {} }
  function hook() {
    if (hooked) return;
    baseBC = buildChunk;
    buildChunk = function (cx, cz) {
      var did = false;
      try { if (active && !isOff() && overworld()) { swapChunk(cx, cz); did = true; U.chunks++; } } catch (e) { ERR('swap', e); if (did) restoreSwap(); did = false; }
      try { return baseBC.apply(this, arguments); }
      finally { if (did) restoreSwap(); }
    };
    hooked = true; U.hooked = 1;
  }
  function tick() {
    try {
      var off = isOff();
      if (off) { if (active) { active = false; U.on = 0; clearRoot(); unfixEdges(); builtKey = ''; rebuildAllChunks(); } return; }
      if (!ready() || !overworld()) return;
      if (!active) { active = true; U.on = 1; hook(); fixEdges(); rebuildAllChunks(); }
      castles();
      var k = worldKey();
      if (k !== builtKey) { builtKey = k; rebuildOverlays(); rebuildAllChunks(); }
      if (root && !root.parent && typeof scene !== 'undefined') scene.add(root);
    } catch (e) { ERR('tick', e); }
  }
  setInterval(tick, 700);
  U.stats = function () { return JSON.parse(JSON.stringify(U, function (kk, v) { return typeof v === 'function' ? undefined : v; })); };
})(typeof window !== 'undefined' ? window : this);
