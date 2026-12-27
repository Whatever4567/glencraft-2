
/* ===================== GLX-HIGHLAND-GLENS-WEIRS-363 (Earth Accuracy 3d): mountain burns, Pictish cross-slabs & hill-fort ring ramparts =====================
   1) 2-3 stepped Scottish mountain burns: shallow 2-wide terraced water streams with stone / cobble / gravel banks and mossy cobble stepping-weirs (native blocks).
   2) 1-2 Iron-Age dun hill-forts: concentric dry-stone and turf ring ramparts on high plateaus, one recessed gateway, central mossy foundation ring (native blocks).
   3) 3-4 carved Pictish cross-slabs on stepped mossy stone plinths (1 instanced draw call, 0 lights, 0 extra rAF).
   Sculpted once per world load. Never touches castles, spawn, curved castle paths, villages, trees, player-placed blocks or earlier landmark features.
   Never edits block textures.
   Off-switches: ?noGlensWeirs363=1, window.__noGlensWeirs363 = true, localStorage.glen_noglensweirs363 = '1'.
   QA: window.__glensWeirs363 = { stats(), teleportTo(index) }. */
(function glxHighlandGlensWeirs363(WIN) {
  'use strict';
  var U = WIN.__glensWeirs363 = {
    ver: 'gw363-1', enabled: 1, worldKey: null, lockedOrigin: null, runs: 0, ticks: 0, walkChecks: 0,
    burnsBuilt: 0, hillFortsBuilt: 0, crossSlabsBuilt: 0, drawCalls: 0,
    blocksModified: 0, chunksDirtied: 0, minSpawnDist: null, minCastleClearance: null, protectedBlocksSkipped: 0,
    points: [], alreadyApplied: 0, markerWritten: 0, ms: 0, castles: 0, hideReason: null, slabsVisible: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }

  function isOff() {
    try { if (WIN.__noGlensWeirs363) return true; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noGlensWeirs363') >= 0) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_noglensweirs363') === '1') return true; } catch (_) {}
    return false;
  }
  if (isOff()) {
    U.enabled = 0;
    U.stats = function () { return { enabled: 0, off: 1, drawCalls: 0, burnsBuilt: 0, hillFortsBuilt: 0, crossSlabsBuilt: 0, points: [], minSpawnDist: null, minCastleClearance: null, blocksModified: 0, chunksDirtied: 0, err: null }; };
    U.teleportTo = function () { return null; };
    return;
  }

  function ready() {
    try {
      return typeof started !== 'undefined' && !!started && typeof world !== 'undefined' && !!world &&
        typeof W === 'number' && typeof H === 'number' && typeof D === 'number' && W >= 96 && D >= 96;
    } catch (_) { return false; }
  }
  function overworld() {
    try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen); } catch (_) { return true; }
  }

  function hsh(x, z, s) {
    var h = (((x | 0) * 374761393) ^ ((z | 0) * 668265263) ^ ((s | 0) * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, z, s) {
    var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    var a = hsh(xi, zi, s), b = hsh(xi + 1, zi, s), c = hsh(xi, zi + 1, s), d = hsh(xi + 1, zi + 1, s);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  function B(x, y, z) { if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return -1; return world[ID(x, y, z)]; }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 5 && s < H - 5) return s | 0; } } catch (_) {}
    try { if (typeof SEA === 'number') return SEA | 0; } catch (_) {}
    return 41;
  }

  var AIR = 0, WATER = 5, LAVA = 52, MOSS = 144, GRAVEL = 202;
  var NAT = null, PLANTB = null, GROUND = null;
  function buildSets() {
    var t = T;
    NAT = {}; PLANTB = {}; GROUND = {};
    if (t.GRAVEL !== undefined) GRAVEL = t.GRAVEL;
    [t.GRASS, t.DIRT, t.STONE, t.HEATHER, t.WATER, t.SAND, t.PEAT, t.COBBLE, t.MOSSYBRICK, t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL,
      t.BLUEBELL, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.DIAMONDORE, t.REDORE, t.LAVA, t.MUD, t.SANDSTONE, t.DEEPSLATE,
      t.GRAVEL, 142, 144, 202, 238, 239, 209].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) NAT[i] = 1; } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) NAT[j] = 1; } catch (_) {}
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    [t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL, t.BLUEBELL, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [t.GRASS, t.DIRT, t.HEATHER, t.PEAT, t.STONE, t.COBBLE, t.MOSSYBRICK, t.GRAVEL, 142, 144, t.SAND, t.MUD, 202].forEach(function (b) { if (b !== undefined) GROUND[b] = 1; });
  }
  function isLeafLog(b) {
    try { return !!((typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b])); } catch (_) { return false; }
  }
  function isPlaced(i) { try { return typeof placedSet !== 'undefined' && placedSet && placedSet.has(i); } catch (_) { return false; } }

  var COLCACHE = null;
  function colInfo(x, z) {
    if (COLCACHE) {
      var ck = x * D + z, hit = COLCACHE[ck];
      if (hit) return hit;
    }
    var top = -1, prot = false, tree = false;
    for (var y = H - 1; y >= 1; y--) {
      var i = ID(x, y, z), b = world[i];
      if (!b) continue;
      if (isPlaced(i)) { prot = true; break; }
      if (isLeafLog(b)) { tree = true; continue; }
      if (!NAT[b]) { prot = true; break; }
      if (b !== WATER && b !== LAVA && !PLANTB[b]) { top = y; break; }
    }
    var info = { top: top, prot: prot, tree: tree, surf: top >= 0 ? world[ID(x, top, z)] : 0 };
    if (COLCACHE && x >= 0 && z >= 0 && x < W && z < D) COLCACHE[x * D + z] = info;
    return info;
  }
  function forgetCol(x, z) { if (COLCACHE && x >= 0 && z >= 0 && x < W && z < D) COLCACHE[x * D + z] = null; }

  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({ k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28 }); }
    } catch (_) {}
    try { var bc = WIN.__gb6 && WIN.__gb6.blackC ? WIN.__gb6.blackC() : null; if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 28 }); } catch (_) {}
    return out;
  }
  function castleClear(cs, x, z) {
    var m = Infinity;
    for (var i = 0; i < cs.length; i++) { var d = Math.hypot(x - cs[i].x, z - cs[i].z) - cs[i].r; if (d < m) m = d; }
    return m;
  }
  function spawnOrigin() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length) return [g9spawn[0] | 0, g9spawn[2] | 0, 'g9spawn']; } catch (_) {}
    try { var q = WIN.__qr1398; if (q && q.spawn && q.spawn.length) return [q.spawn[0] | 0, (q.spawn[2] !== undefined ? q.spawn[2] : q.spawn[1]) | 0, 'qr']; } catch (_) {}
    try { if (typeof P !== 'undefined' && P) return [Math.floor(P.x), Math.floor(P.z), 'player']; } catch (_) {}
    return [W >> 1, D >> 1, 'center'];
  }
  function curve(ax, az, bx, bz, ph) {
    var L = Math.hypot(bx - ax, bz - az), N = Math.max(4, Math.ceil(L)), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, pts = [];
    var amp = Math.min(22, L * 0.1);
    for (var t = 0; t <= N; t++) { var f = t / N, tap = Math.sin(Math.PI * f), off = tap * (amp * Math.sin(f * 6.283 * 0.9 + ph) + amp * 0.4 * Math.sin(f * 6.283 * 2.3 + ph * 1.7)); pts.push([ax + ux * t + nx * off, az + uz * t + nz * off]); }
    for (var p = 0; p < 3; p++) for (var i = 1; i < pts.length - 1; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4; pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; }
    return pts;
  }
  var PATHS = null;
  function buildPathMask(sx, sz, cs) {
    PATHS = new Uint8Array(W * D);
    function stamp(pts) {
      for (var i = 0; i < pts.length; i++) {
        var px = Math.round(pts[i][0]), pz = Math.round(pts[i][1]);
        for (var dx = -4; dx <= 4; dx++) for (var dz = -4; dz <= 4; dz++) {
          var x = px + dx, z = pz + dz; if (x < 0 || z < 0 || x >= W || z >= D) continue;
          PATHS[x * D + z] = 1;
        }
      }
    }
    var ph = 0.7;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], L = Math.hypot(c.x - sx, c.z - sz); if (L < c.r + 14) continue;
      var ux = (c.x - sx) / L, uz = (c.z - sz) / L;
      stamp(curve(sx + 0.5 + ux * 4, sz + 0.5 + uz * 4, c.x - ux * (c.r + 3), c.z - uz * (c.r + 3), ph += 1.3));
    }
    var spots = [[-16, 4], [13, -9], [17, 6], [11, 16]];
    for (i = 0; i < spots.length; i++) stamp(curve(sx + 0.5, sz + 0.5, sx + 0.5 + spots[i][0], sz + 0.5 + spots[i][1], ph += 0.9));
  }
  function onPath(x, z) { return !!(PATHS && x >= 0 && z >= 0 && x < W && z < D && PATHS[x * D + z]); }

  var OTHERS = [];
  function gatherOthers() {
    OTHERS = [];
    function add(list, defR) {
      if (!list || !list.length) return;
      for (var i = 0; i < list.length; i++) {
        var q = list[i]; if (!q) continue;
        var x = q.x, z = q.z; if (typeof x !== 'number' || typeof z !== 'number') continue;
        var r = typeof q.r === 'number' ? q.r : (typeof q.radius === 'number' ? q.radius : defR);
        if (q.type === 'ridge' || q.kind === 'ridge') r = Math.max(r, 30);
        OTHERS.push({ x: x, z: z, r: r });
      }
    }
    var names = ['__landmarks350', '__landmarks347', '__livingHighlands360', '__dramaticHighlands361', '__auroraBrochs362'];
    for (var n = 0; n < names.length; n++) {
      try {
        var api = WIN[names[n]]; if (!api || typeof api.stats !== 'function') continue;
        var s = api.stats(); if (!s) continue;
        add(s.landmarks, 9); add(s.points, 9);
      } catch (_) {}
    }
  }
  function occupy(x, z, rad) {
    if (!OCC) return;
    var R = Math.ceil(rad);
    for (var dx = -R; dx <= R; dx++) for (var dz = -R; dz <= R; dz++) {
      if (dx * dx + dz * dz > rad * rad) continue;
      var xx = x + dx, zz = z + dz;
      if (xx < 0 || zz < 0 || xx >= W || zz >= D) continue;
      OCC[xx * D + zz] = 1;
    }
  }
  function occupied(x, z) { return !!(OCC && x >= 0 && z >= 0 && x < W && z < D && OCC[x * D + z]); }
  function nearOther(x, z, r) {
    for (var i = 0; i < OTHERS.length; i++) { var o = OTHERS[i]; if (Math.hypot(x - o.x, z - o.z) < o.r + r + 4) return true; }
    return false;
  }

  var TOUCH = null, OCC = null, modified = 0, skippedProt = 0;
  var MINSP = Infinity, MINCC = Infinity;
  function put(x, y, z, v) {
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= H - 8) return false;
    var i = ID(x, y, z);
    if (isPlaced(i)) { skippedProt++; return false; }
    var o = world[i];
    if (o === v) return false;
    if (o && !NAT[o]) { skippedProt++; return false; }
    world[i] = v; modified++;
    TOUCH[x * D + z] = 1;
    forgetCol(x, z);
    var ds = Math.hypot(x - ORIGIN[0], z - ORIGIN[1]); if (ds < MINSP) MINSP = ds;
    var dc = castleClear(CS, x, z); if (dc < MINCC) MINCC = dc;
    return true;
  }

  var SEA = 41, CS = [], ORIGIN = [0, 0], MARGIN = 10;
  var SLABS = [];

  function columnSafe(x, z, spawnMin, castleMin) {
    if (x < MARGIN || z < MARGIN || x >= W - MARGIN || z >= D - MARGIN) return null;
    if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < spawnMin) return null;
    if (castleClear(CS, x, z) < castleMin) return null;
    if (onPath(x, z)) return null;
    if (occupied(x, z)) return null;
    var ci = colInfo(x, z);
    if (ci.prot || ci.tree || ci.top < 1) return null;
    if (ci.top <= SEA) return null;
    if (ci.surf === WATER) return null;
    if (!GROUND[ci.surf]) return null;
    return ci;
  }
  function footprintOK(cx, cz, R, spawnMin, castleMin) {
    var tops = [], lo = Infinity, hi = -Infinity;
    for (var x = cx - R - 1; x <= cx + R + 1; x++) for (var z = cz - R - 1; z <= cz + R + 1; z++) {
      if (Math.hypot(x - cx, z - cz) > R + 1.5) continue;
      var ci = columnSafe(x, z, spawnMin, castleMin);
      if (!ci) return null;
      if (ci.top < lo) lo = ci.top;
      if (ci.top > hi) hi = ci.top;
      tops.push(ci.top);
    }
    if (!tops.length) return null;
    if (nearOther(cx, cz, R)) return null;
    for (var p = 0; p < U.points.length; p++) { var q = U.points[p]; if (Math.hypot(cx - q.x, cz - q.z) < q.r + R + 8) return null; }
    tops.sort(function (a, b) { return a - b; });
    return { lo: lo, hi: hi, med: tops[tops.length >> 1] };
  }
  function bankMat(x, z, seed) {
    var r = hsh(x, z, seed);
    if (r < 0.38) return T.STONE;
    if (r < 0.74) return T.COBBLE;
    return GRAVEL;
  }
  function clearAbove(x, y0, z, y1) {
    for (var y = y0; y <= y1; y++) {
      var b = B(x, y, z);
      if (b > 0 && (NAT[b] || PLANTB[b]) && b !== WATER) put(x, y, z, AIR);
    }
  }

  /* ================= Feature 2: Iron-Age hill-fort ring ramparts ================= */
  function buildForts(seed) {
    var cand = [], x, z;
    for (x = 16; x < W - 16; x += 16) for (z = 16; z < D - 16; z += 16) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 62) continue;
      if (castleClear(CS, x, z) < 40) continue;
      var ci = colInfo(x, z);
      if (ci.top < SEA + 6 || ci.prot || ci.tree) continue;
      cand.push({ x: x, z: z, score: ci.top * 0.06 + hsh(x, z, seed + 5) });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var built = 0, want = 1 + (hsh(seed, 3, seed) < 0.55 ? 1 : 0);
    for (var c = 0; c < cand.length && built < want; c++) {
      var q = cand[c];
      var outer = 9 + Math.round(hsh(q.x, q.z, seed + 8) * 2);
      var fp = footprintOK(q.x, q.z, outer + 2, 50 + outer + 2, 26 + outer + 2);
      if (!fp || fp.hi - fp.lo > 3) continue;
      sculptFort(q.x, q.z, outer, fp, seed + built * 19);
      built++;
    }
    U.hillFortsBuilt = built;
  }
  function sculptFort(cx, cz, outer, fp, seed) {
    var base = fp.med;
    var inner = outer - 4;
    var gateA = hsh(cx, cz, seed + 2) * 6.2832;
    var before = modified;
    var R = outer + 2;
    for (var x = cx - R; x <= cx + R; x++) for (var z = cz - R; z <= cz + R; z++) {
      var dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d > outer + 1.6) continue;
      var ang = Math.atan2(dz, dx);
      var da = Math.abs(((ang - gateA + 9.4248) % 6.2832) - 3.1416);
      var gate = da < 0.22;
      var ci = colInfo(x, z), top = ci.top;
      for (var fy = top + 1; fy < base; fy++) put(x, fy, z, T.STONE);
      clearAbove(x, base + 1, z, Math.max(top + 1, base + 6));
      var outerRing = Math.abs(d - outer) <= 1.15;
      var innerRing = Math.abs(d - inner) <= 0.95;
      var coreRing = Math.abs(d - 2.4) <= 0.75;
      if (gate && (outerRing || innerRing)) {
        put(x, base, z, hsh(x, z, seed + 4) < 0.5 ? T.COBBLE : T.STONE);
        continue;
      }
      if (outerRing || innerRing) {
        var n = vnoise(Math.cos(ang) * 2.4 + 4, Math.sin(ang) * 2.4 + 4, seed + 7);
        var hgt = Math.round((outerRing ? 3.2 : 2.6) + n * 1.6);
        hgt = clamp(hgt, 2, 4);
        put(x, base, z, T.STONE);
        for (var wy = 1; wy <= hgt; wy++) {
          var rr = hsh(x, wy, z + seed);
          var mat = rr < 0.4 ? T.STONE : (rr < 0.75 ? T.COBBLE : T.MOSSYBRICK);
          if (wy === hgt && rr > 0.55) mat = T.HEATHER;
          if (wy === hgt && rr < 0.12) continue;
          put(x, base + wy, z, mat);
        }
        continue;
      }
      if (coreRing) {
        put(x, base, z, MOSS);
        put(x, base + 1, z, hsh(x, z, seed + 9) < 0.5 ? T.MOSSYBRICK : T.COBBLE);
        continue;
      }
      if (d < 1.6) { put(x, base, z, hsh(x, z, seed + 10) < 0.45 ? MOSS : T.COBBLE); continue; }
      put(x, base, z, hsh(x, z, seed + 11) < 0.22 ? T.HEATHER : (hsh(x, z, seed + 12) < 0.5 ? T.GRASS : ci.surf));
    }
    if (modified > before) {
      U.points.push({ kind: 'hillfort', type: 'hillfort', x: cx, y: base, z: cz, r: outer + 2, outer: outer });
      occupy(cx, cz, outer + 4);
    }
  }

  /* ================= Feature 1: stepped mountain burns ================= */
  var DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  function traceBurn(sx, sz, seed, wantLen) {
    var path = [{ x: sx, z: sz, top: colInfo(sx, sz).top }];
    var px = sx, pz = sz, prev = -1;
    for (var step = 0; step < wantLen; step++) {
      var best = null, bestScore = -1e9;
      var here = colInfo(px, pz).top;
      for (var d = 0; d < 8; d++) {
        if (prev >= 0 && ((d + 4) % 8) === prev) continue;
        var nx = px + DIRS[d][0], nz = pz + DIRS[d][1];
        var ci = columnSafe(nx, nz, 36, 24);
        if (!ci) continue;
        var drop = here - ci.top;
        if (drop < -1 || drop > 2) continue;
        var meander = (vnoise(nx / 4.5, nz / 4.5, seed + 3) - 0.5) * 1.4;
        var score = drop * 2.2 + meander + hsh(nx, nz, seed + step) * 0.35;
        if (prev >= 0) {
          var turn = Math.min(Math.abs(d - prev), 8 - Math.abs(d - prev));
          score -= turn * 0.35;
        }
        if (score > bestScore) { bestScore = score; best = { x: nx, z: nz, top: ci.top, d: d }; }
      }
      if (!best) break;
      var seen = false;
      for (var i = 0; i < path.length; i++) if (path[i].x === best.x && path[i].z === best.z) seen = true;
      if (seen) break;
      path.push({ x: best.x, z: best.z, top: best.top });
      px = best.x; pz = best.z; prev = best.d;
    }
    return path;
  }
  function burnCorridorOK(path, spawnMin, castleMin) {
    var cells = {};
    for (var i = 0; i < path.length; i++) {
      var a = path[i], b = path[Math.min(path.length - 1, i + 1)];
      var dx = b.x - a.x, dz = b.z - a.z;
      if (!dx && !dz && i > 0) { dx = a.x - path[i - 1].x; dz = a.z - path[i - 1].z; }
      var len = Math.hypot(dx, dz) || 1;
      var px = -dz / len, pz = dx / len;
      for (var s = -2; s <= 2; s++) {
        var x = Math.round(a.x + px * s), z = Math.round(a.z + pz * s);
        var key = x + ',' + z;
        if (cells[key]) continue;
        cells[key] = 1;
        if (!columnSafe(x, z, spawnMin, castleMin)) return false;
        if (nearOther(x, z, 2)) return false;
        if (occupied(x, z)) return false;
        for (var p = 0; p < U.points.length; p++) {
          var q = U.points[p];
          if (Math.hypot(x - q.x, z - q.z) < q.r + 3) return false;
        }
      }
    }
    return true;
  }
  function buildBurns(seed) {
    var cand = [], x, z;
    for (x = 14; x < W - 14; x += 4) for (z = 14; z < D - 14; z += 4) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 48) continue;
      if (castleClear(CS, x, z) < 32) continue;
      var ci = colInfo(x, z);
      if (ci.top < SEA + 7 || ci.prot || ci.tree) continue;
      cand.push({ x: x, z: z, score: ci.top * 0.05 + hsh(x, z, seed + 15) });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var built = 0, want = 2 + (hsh(seed, 9, seed) < 0.5 ? 1 : 0);
    for (var c = 0; c < cand.length && built < want; c++) {
      var q = cand[c];
      var wantLen = 18 + Math.floor(hsh(q.x, q.z, seed + 16) * 15);
      if (wantLen > 32) wantLen = 32;
      var path = traceBurn(q.x, q.z, seed + built * 7, wantLen);
      if (path.length < 18 || path.length > 33) continue;
      var drop = path[0].top - path[path.length - 1].top;
      if (drop < 3) continue;
      if (!burnCorridorOK(path, 36, 24)) continue;
      sculptBurn(path, seed + built * 23);
      built++;
    }
    U.burnsBuilt = built;
  }
  function sculptBurn(path, seed) {
    var before = modified;
    var waterLevels = [];
    var prevW = path[0].top - 1;
    for (var i = 0; i < path.length; i++) {
      var target = path[i].top - 1;
      if (target > prevW) target = prevW;
      if (prevW - target > 1) target = prevW - 1;
      waterLevels.push(target);
      prevW = target;
    }
    var channel = {}, banks = {};
    for (i = 0; i < path.length; i++) {
      var a = path[i], b = path[Math.min(path.length - 1, i + 1)];
      var dx = b.x - a.x, dz = b.z - a.z;
      if (!dx && !dz && i > 0) { dx = a.x - path[i - 1].x; dz = a.z - path[i - 1].z; }
      var ux = dx, uz = dz;
      if (Math.abs(dx) >= Math.abs(dz)) { ux = dx < 0 ? -1 : 1; uz = 0; }
      else { ux = 0; uz = dz < 0 ? -1 : 1; }
      var px = -uz, pz = ux;
      var wy = waterLevels[i];
      var c0x = a.x, c0z = a.z;
      var c1x = a.x + px, c1z = a.z + pz;
      channel[c0x + ',' + c0z] = { x: c0x, z: c0z, wy: wy };
      channel[c1x + ',' + c1z] = { x: c1x, z: c1z, wy: wy };
      var bks = [[a.x - px, a.z - pz], [a.x + px * 2, a.z + pz * 2]];
      for (var bi = 0; bi < 2; bi++) {
        var bk = bks[bi][0] + ',' + bks[bi][1];
        if (!banks[bk]) banks[bk] = { x: bks[bi][0], z: bks[bi][1], wy: wy };
      }
    }
    for (var ck in channel) {
      var col = channel[ck];
      var ci = colInfo(col.x, col.z), top = ci.top, wy = col.wy;
      for (var fy = top; fy > wy; fy--) put(col.x, fy, col.z, AIR);
      clearAbove(col.x, wy + 1, col.z, Math.max(top + 2, wy + 3));
      put(col.x, wy, col.z, WATER);
      put(col.x, wy - 1, col.z, hsh(col.x, col.z, seed + 2) < 0.55 ? GRAVEL : T.STONE);
    }
    for (var bk2 in banks) {
      if (channel[bk2]) continue;
      var bank = banks[bk2];
      if (occupied(bank.x, bank.z)) continue;
      var bci = colInfo(bank.x, bank.z), btop = bci.top, bwy = bank.wy;
      if (btop < 1) continue;
      var want = bwy + 1;
      for (var by = btop + 1; by <= want; by++) put(bank.x, by, bank.z, bankMat(bank.x, bank.z, seed + 3));
      var surfY = Math.max(btop, want);
      put(bank.x, surfY, bank.z, hsh(bank.x, bank.z, seed + 5) < 0.3 ? MOSS : bankMat(bank.x, bank.z, seed + 4));
      clearAbove(bank.x, surfY + 1, bank.z, surfY + 3);
    }
    var wi = Math.floor(path.length * (0.38 + hsh(seed, 4, seed) * 0.24));
    var wa = path[wi], wb = path[Math.min(path.length - 1, wi + 1)];
    var wdx = wb.x - wa.x, wdz = wb.z - wa.z;
    var wux = wdx, wuz = wdz;
    if (Math.abs(wdx) >= Math.abs(wdz)) { wux = wdx < 0 ? -1 : 1; wuz = 0; }
    else { wux = 0; wuz = wdz < 0 ? -1 : 1; }
    var wpx = -wuz, wpz = wux;
    var wwy = waterLevels[wi];
    var weirCells = [[wa.x, wa.z], [wa.x + wpx, wa.z + wpz]];
    for (var ws = 0; ws < weirCells.length; ws++) {
      var sx = weirCells[ws][0], sz = weirCells[ws][1];
      put(sx, wwy, sz, hsh(sx, sz, seed + 6) < 0.45 ? MOSS : T.COBBLE);
    }
    if (modified > before) {
      for (var oi = 0; oi < path.length; oi++) occupy(path[oi].x, path[oi].z, 4);
      var mid = path[path.length >> 1];
      U.points.push({ kind: 'burn', type: 'burn', x: mid.x, y: waterLevels[path.length >> 1], z: mid.z, r: 8, length: path.length, drop: path[0].top - path[path.length - 1].top, weir: { x: wa.x, z: wa.z } });
    }
  }

  /* ================= Feature 3: Pictish cross-slab plinths ================= */
  function buildSlabs(seed) {
    var cand = [], x, z;
    for (x = 12; x < W - 12; x += 3) for (z = 12; z < D - 12; z += 3) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 40) continue;
      if (castleClear(CS, x, z) < 28) continue;
      var ci = colInfo(x, z);
      if (ci.top < SEA + 2 || ci.prot || ci.tree) continue;
      cand.push({ x: x, z: z, score: ci.top * 0.03 + hsh(x, z, seed + 31) });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var built = 0, want = 3 + (hsh(seed, 11, seed) < 0.5 ? 1 : 0);
    for (var c = 0; c < cand.length && built < want; c++) {
      var q = cand[c];
      var fp = footprintOK(q.x, q.z, 3, 34 + 3, 22 + 3);
      if (!fp || fp.hi - fp.lo > 2) continue;
      sculptPlinth(q.x, q.z, fp, seed + built * 5);
      built++;
    }
    U.crossSlabsBuilt = built;
  }
  function sculptPlinth(cx, cz, fp, seed) {
    var base = fp.med;
    var before = modified;
    for (var x = cx - 1; x <= cx + 1; x++) for (var z = cz - 1; z <= cz + 1; z++) {
      var ci = colInfo(x, z), top = ci.top;
      for (var fy = top + 1; fy <= base; fy++) put(x, fy, z, T.STONE);
      clearAbove(x, base + 1, z, base + 6);
      put(x, base + 1, z, hsh(x, z, seed) < 0.4 ? MOSS : T.MOSSYBRICK);
    }
    put(cx, base + 2, cz, T.COBBLE);
    put(cx + 1, base + 2, cz, T.MOSSYBRICK);
    put(cx - 1, base + 2, cz, T.MOSSYBRICK);
    put(cx, base + 2, cz + 1, T.COBBLE);
    put(cx, base + 2, cz - 1, T.COBBLE);
    put(cx, base + 3, cz, MOSS);
    if (modified > before) {
      var yaw = hsh(cx, cz, seed + 2) * 6.2832;
      U.points.push({ kind: 'cross', type: 'cross', x: cx, y: base + 3, z: cz, r: 4, yaw: yaw });
      occupy(cx, cz, 5);
      SLABS.push({ x: cx + 0.5, y: base + 4, z: cz + 0.5, yaw: yaw });
    }
  }
  function scanPlinths() {
    SLABS = [];
    var found = [];
    for (var x = 2; x < W - 2; x++) for (var z = 2; z < D - 2; z++) {
      for (var y = 4; y < H - 10; y++) {
        if (B(x, y, z) !== MOSS) continue;
        if (B(x, y - 1, z) !== T.COBBLE) continue;
        if (B(x + 1, y - 1, z) !== T.MOSSYBRICK || B(x - 1, y - 1, z) !== T.MOSSYBRICK) continue;
        if (B(x, y - 2, z) !== T.MOSSYBRICK && B(x, y - 2, z) !== MOSS) continue;
        found.push({ x: x, y: y, z: z });
      }
    }
    for (var i = 0; i < found.length && SLABS.length < 4; i++) {
      var f = found[i];
      SLABS.push({ x: f.x + 0.5, y: f.y + 1, z: f.z + 0.5, yaw: hsh(f.x, f.z, 363) * 6.2832 });
      var known = false;
      for (var p = 0; p < U.points.length; p++) if (U.points[p].kind === 'cross' && U.points[p].x === f.x && U.points[p].z === f.z) known = true;
      if (!known) U.points.push({ kind: 'cross', type: 'cross', x: f.x, y: f.y, z: f.z, r: 4 });
    }
    U.crossSlabsBuilt = SLABS.length;
  }

  /* ================= persistence marker ================= */
  var MARK = 144;
  function markerCells() {
    var mx = Math.min(W - 4, W - 2), mz = Math.min(W - 4, D - 2);
    return [[3, 3], [mx, mz]];
  }
  function hasMarker() {
    try { var m = markerCells(); return world[ID(m[0][0], 0, m[0][1])] === MARK && world[ID(m[1][0], 0, m[1][1])] === MARK; } catch (_) { return false; }
  }
  function writeMarker() {
    try { var m = markerCells(); world[ID(m[0][0], 0, m[0][1])] = MARK; world[ID(m[1][0], 0, m[1][1])] = MARK; U.markerWritten = 1; } catch (_) {}
  }

  function run() {
    var t0 = performance.now();
    buildSets();
    SEA = seaLevel();
    CS = castles(); U.castles = CS.length;
    var so = spawnOrigin();
    ORIGIN = [so[0], so[1]]; U.lockedOrigin = [so[0], so[1], so[2]];
    buildPathMask(ORIGIN[0], ORIGIN[1], CS);
    gatherOthers();
    var seed = 363 + ((typeof gSeed !== 'undefined' ? gSeed | 0 : 0) & 65535);
    TOUCH = new Uint8Array(W * D); OCC = new Uint8Array(W * D); COLCACHE = new Array(W * D); modified = 0; skippedProt = 0; MINSP = Infinity; MINCC = Infinity;
    U.points = []; SLABS = []; U.burnsBuilt = U.hillFortsBuilt = U.crossSlabsBuilt = 0;
    try { buildForts(seed); } catch (e) { ERR('forts', e); }
    try { buildBurns(seed); } catch (e) { ERR('burns', e); }
    try { buildSlabs(seed); } catch (e) { ERR('slabs', e); }
    var chunks = {}, nc = 0, CHv = (typeof CH === 'number' && CH > 0) ? CH : 26;
    for (var x = 0; x < W; x++) for (var z = 0; z < D; z++) if (TOUCH[x * D + z]) {
      try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
      var ck = Math.floor(x / CHv) + ',' + Math.floor(z / CHv); if (!chunks[ck]) { chunks[ck] = 1; nc++; }
    }
    U.chunksDirtied = nc;
    U.blocksModified = modified;
    U.protectedBlocksSkipped = skippedProt;
    if (modified > 0) writeMarker();
    U.minSpawnDist = isFinite(MINSP) ? +MINSP.toFixed(1) : null;
    U.minCastleClearance = isFinite(MINCC) ? +MINCC.toFixed(1) : null;
    U.runs++;
    U.ms = Math.round(performance.now() - t0);
    placeSlabs();
  }

  /* ================= Pictish slab meshes ================= */
  var THREE_ = null, mesh = null, tex = null, hooked = false;
  function makeTexture(TH) {
    var c = WIN.document.createElement('canvas'); c.width = 256; c.height = 256;
    var g = c.getContext('2d');
    var img = g.createImageData(256, 256), px = img.data;
    for (var y = 0; y < 256; y++) for (var x = 0; x < 256; x++) {
      var n = vnoise(x / 18, y / 18, 11) * 0.55 + vnoise(x / 6, y / 6, 19) * 0.3 + hsh(x, y, 7) * 0.15;
      var lichen = vnoise(x / 11, y / 11, 41);
      var r = 62 + n * 28, gg = 64 + n * 26, b = 68 + n * 24;
      if (lichen > 0.68) { r = r * 0.72 + 78; gg = gg * 0.62 + 96; b = b * 0.55 + 48; }
      var o = (y * 256 + x) * 4;
      px[o] = r; px[o + 1] = gg; px[o + 2] = b; px[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    function carve(draw) {
      g.save();
      g.strokeStyle = 'rgba(28,30,34,0.85)';
      g.fillStyle = 'rgba(36,38,42,0.55)';
      g.lineWidth = 3;
      g.lineCap = 'round';
      draw();
      g.restore();
      g.save();
      g.strokeStyle = 'rgba(168,170,166,0.35)';
      g.lineWidth = 1.2;
      g.translate(-1, -1);
      draw();
      g.restore();
    }
    /* right strip is plain granite for slab edges */
    carve(function () {
      var cx = 104, cy = 78;
      g.beginPath(); g.arc(cx, cy, 46, 0, 6.2832); g.stroke();
      g.beginPath(); g.arc(cx, cy, 34, 0, 6.2832); g.stroke();
      g.beginPath();
      g.moveTo(cx, 18); g.lineTo(cx, 168);
      g.moveTo(cx - 52, cy); g.lineTo(cx + 52, cy);
      g.stroke();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(cx, 28); g.lineTo(cx, 158);
      g.moveTo(cx - 42, cy); g.lineTo(cx + 42, cy);
      g.stroke();
    });
    carve(function () {
      g.lineWidth = 2.4;
      for (var row = 0; row < 2; row++) {
        var y0 = 176 + row * 36;
        g.strokeRect(28, y0, 150, 28);
        for (var k = 0; k < 5; k++) {
          var x0 = 36 + k * 28;
          g.beginPath();
          g.moveTo(x0, y0 + 14);
          g.bezierCurveTo(x0 + 8, y0 + 2, x0 + 18, y0 + 2, x0 + 24, y0 + 14);
          g.bezierCurveTo(x0 + 18, y0 + 26, x0 + 8, y0 + 26, x0, y0 + 14);
          g.stroke();
        }
      }
    });
    var tx = new TH.CanvasTexture(c);
    tx.minFilter = TH.LinearFilter; tx.magFilter = TH.LinearFilter; tx.generateMipmaps = false;
    tx.wrapS = TH.ClampToEdgeWrapping; tx.wrapT = TH.ClampToEdgeWrapping;
    return tx;
  }
  function slabGeometry(TH) {
    var hw = 0.58, hh = 1.45, hd = 0.16;
    var faces = [
      { n: [0, 0, 1], v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], face: 1 },
      { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], face: 1 },
      { n: [1, 0, 0], v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], face: 0 },
      { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], face: 0 },
      { n: [0, 1, 0], v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], face: 0 },
      { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], face: 0 }
    ];
    var pos = [], nor = [], uv = [], idx = [];
    for (var f = 0; f < faces.length; f++) {
      var fc = faces[f], base = pos.length / 3;
      var uvs = fc.face ? [[0.02, 0.02], [0.78, 0.02], [0.78, 0.98], [0.02, 0.98]] : [[0.84, 0.08], [0.98, 0.08], [0.98, 0.92], [0.84, 0.92]];
      for (var i = 0; i < 4; i++) {
        pos.push(fc.v[i][0], fc.v[i][1], fc.v[i][2]);
        nor.push(fc.n[0], fc.n[1], fc.n[2]);
        uv.push(uvs[i][0], uvs[i][1]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    var geo = new TH.BufferGeometry();
    geo.setAttribute('position', new TH.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new TH.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }
  function placeSlabs() {
    if (!SLABS.length) { if (mesh) mesh.visible = false; U.drawCalls = mesh ? 1 : 0; return; }
    THREE_ = WIN.THREE;
    if (!THREE_ || typeof scene === 'undefined' || !scene || !THREE_.InstancedMesh) return;
    try {
      if (!mesh) {
        tex = makeTexture(THREE_);
        var mat = new THREE_.MeshLambertMaterial({ map: tex });
        mesh = new THREE_.InstancedMesh(slabGeometry(THREE_), mat, 4);
        mesh.name = 'glx_pictish_cross_363';
        mesh.frustumCulled = false;
        mesh.count = 0;
        scene.add(mesh);
      }
      var dummy = new THREE_.Object3D();
      var n = Math.min(4, SLABS.length);
      for (var i = 0; i < n; i++) {
        var s = SLABS[i];
        dummy.position.set(s.x, s.y + 1.45, s.z);
        dummy.rotation.set(0, s.yaw || 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      U.drawCalls = 1;
      U.crossSlabsBuilt = n;
    } catch (e) { ERR('mesh', e); }
  }
  function gate() {
    try {
      if (typeof started !== 'undefined' && !started) return 'menu';
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return 'dimension';
      if (typeof cityGen !== 'undefined' && cityGen) return 'city';
      var td = WIN.__tardisDim347; if (td && (td.active || td.inVortex)) return 'tardis';
      if (WIN.__tardisInterior || WIN.__inTardis) return 'tardis';
      if (typeof P !== 'undefined' && P && P.y < -8) return 'underground';
      if (WIN.__uw) return 'underwater';
      if (typeof camera !== 'undefined' && camera && typeof getB === 'function') {
        if (getB(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === WATER) return 'underwater';
      }
      if (typeof caveDepth === 'function' && typeof P !== 'undefined' && P) { try { if (caveDepth() > 6) return 'underground'; } catch (_) {} }
    } catch (_) {}
    return null;
  }
  function frame() {
    if (!mesh && SLABS.length) placeSlabs();
    if (!mesh) return;
    var why = gate();
    U.hideReason = why;
    var show = !why && mesh.count > 0 && overworld();
    mesh.visible = !!show;
    U.slabsVisible = show ? 1 : 0;
  }
  function hook() {
    if (hooked) return;
    try {
      if (typeof scene === 'undefined' || !scene) return;
      var prev = scene.onBeforeRender;
      scene.onBeforeRender = function () {
        try { if (typeof prev === 'function') prev.apply(this, arguments); } catch (_) {}
        try { frame(); } catch (e) { ERR('frame', e); }
      };
      hooked = true;
    } catch (e) { ERR('hook', e); }
  }

  var lastWorld = null, sessionSeen = 0, wasStarted = false;
  function worldKey() {
    var id = '';
    try { if (typeof current !== 'undefined' && current && current.id !== undefined) id = String(current.id); } catch (_) {}
    return W + 'x' + H + 'x' + D + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0) + ':' + id + ':s' + sessionSeen;
  }
  function tick() {
    U.ticks++;
    try {
      var st = false; try { st = typeof started !== 'undefined' && !!started; } catch (_) {}
      if (st && !wasStarted) sessionSeen++;
      wasStarted = st;
      hook();
      if (!ready() || !overworld()) { frame(); return; }
      var k = worldKey();
      if (world === lastWorld && U.worldKey === k) { U.walkChecks++; frame(); return; }
      lastWorld = world; U.worldKey = k;
      if (!U.lockedOrigin) {
        var so = spawnOrigin();
        ORIGIN = [so[0], so[1]]; U.lockedOrigin = [so[0], so[1], so[2]];
      }
      if (hasMarker()) {
        U.alreadyApplied++;
        buildSets();
        scanPlinths();
        placeSlabs();
        return;
      }
      run();
    } catch (e) { ERR('tick', e); }
  }

  function groundTop(x, z) {
    try { for (var y = H - 1; y >= 1; y--) { var b = world[ID(x, y, z)]; if (b && b !== WATER && !PLANTB_SAFE(b)) return y; } } catch (_) {}
    return SEA + 2;
  }
  function PLANTB_SAFE(b) { try { return (typeof PLANT !== 'undefined' && PLANT[b]) || isLeafLog(b); } catch (_) { return false; } }
  function teleportTo(index) {
    try {
      var pts = U.points; if (!pts.length || typeof P === 'undefined' || !P) return null;
      var i = ((index | 0) % pts.length + pts.length) % pts.length, q = pts[i];
      var dist = q.kind === 'hillfort' ? 18 : 12;
      var bx = q.x + dist * 0.72, bz = q.z + dist * 0.72;
      var g = groundTop(Math.floor(bx), Math.floor(bz));
      P.x = bx; P.z = bz; P.y = Math.max(g, q.y) + 2.4;
      var dx = q.x - P.x, dz = q.z - P.z, dy = (q.y + 2) - (P.y + 1.6);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      return { index: i, point: q, viewer: { x: P.x, y: P.y, z: P.z } };
    } catch (e) { ERR('teleport', e); return null; }
  }
  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    o.slabMeshes = mesh ? 1 : 0;
    o.slabInstances = mesh ? mesh.count : 0;
    return JSON.parse(JSON.stringify(o));
  };
  U.teleportTo = teleportTo;
  U.tick = tick;

  setTimeout(tick, 1400);
  setInterval(tick, 5000);
})(typeof window !== 'undefined' ? window : this);
