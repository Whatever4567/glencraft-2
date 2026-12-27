
/* ===================== GLX-DRAMATIC-HIGHLANDS-361 (Earth Accuracy 3d): dramatic Scottish Highland block-style terrain =====================
   Sculpts, strictly once per world load, directly in the saved world[] using only Glencraft's own native blocks:
     1) 3-4 sweeping stepped Munro / Ben rocky ridges (T.STONE / T.COBBLE cliff strata on steep faces, T.GRASS, T.HEATHER, T.PEAT moor caps,
        smooth blended skirts),
     2) 1-2 crannog-style mossy rocky loch islets plus T.SAND / T.COBBLE / T.GRAVEL shingle shoreline coves,
     3) 2-3 vaulted underground Highland cave grottoes with stepped ledges, stone pillars, shallow T.WATER pools and moss / ore / glow accents,
        each with a stepped entrance stair so they can be explored.
   Zero extra draw calls, zero dynamic lights, zero rAF loops, zero per-frame work. Never touches castles, spawn, curved castle paths,
   villages / buildings, trees or player-placed blocks (placedSet). Never edits block textures.
   Off-switches: ?noDramaticHighlands361=1, window.__noDramaticHighlands361 = true, localStorage.glen_nodramatichighlands361 = '1'.
   QA: window.__dramaticHighlands361 = { stats(), teleportTo(index) }. */
(function glxDramaticHighlands361(WIN) {
  'use strict';
  var U = WIN.__dramaticHighlands361 = {
    ver: 'dh361-1', enabled: 1, worldKey: null, lockedOrigin: null, runs: 0, ticks: 0, walkChecks: 0,
    ridgesBuilt: 0, isletsBuilt: 0, covesBuilt: 0, cavesCarved: 0, entrancesBuilt: 0,
    blocksModified: 0, chunksDirtied: 0, minSpawnDist: null, minCastleClearance: null, protectedBlocksSkipped: 0,
    points: [], alreadyApplied: 0, markerWritten: 0, ms: 0, castles: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }
  function gv(n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } }

  /* ---------------- off-switches ---------------- */
  function isOff() {
    try { if (WIN.__noDramaticHighlands361) return true; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noDramaticHighlands361=1') >= 0) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nodramatichighlands361') === '1') return true; } catch (_) {}
    return false;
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

  /* ---------------- helpers ---------------- */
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
  function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  function B(x, y, z) { if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return -1; return world[ID(x, y, z)]; }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 5 && s < H - 5) return s | 0; } } catch (_) {}
    try { if (typeof SEA === 'number') return SEA | 0; } catch (_) {}
    return 41;
  }

  var AIR = 0, WATER = 5, LAVA = 52;
  var NAT = null, SURF = null, ROCK = null, PLANTB = null;
  function buildSets() {
    var t = T;
    NAT = {}; SURF = {}; ROCK = {}; PLANTB = {};
    [t.GRASS, t.DIRT, t.STONE, t.HEATHER, t.WATER, t.SAND, t.PEAT, t.COBBLE, t.MOSSYBRICK, t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL,
      t.BLUEBELL, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.DIAMONDORE, t.REDORE, t.LAVA, t.MUD, t.SANDSTONE, t.DEEPSLATE,
      142, 144, 202, 238, 239, 209].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) NAT[i] = 1; } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) NAT[j] = 1; } catch (_) {}
    [t.GRASS, t.DIRT, t.HEATHER, t.PEAT, t.STONE, t.COBBLE, 142, 144, t.SAND, t.MUD, 202].forEach(function (b) { if (b !== undefined) SURF[b] = 1; });
    [t.STONE, t.COBBLE, t.DIRT, t.DEEPSLATE, 202, t.SANDSTONE, t.MOSSYBRICK, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.DIAMONDORE, t.REDORE].forEach(function (b) { if (b !== undefined) ROCK[b] = 1; });
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    [t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL, t.BLUEBELL, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
  }
  function isLeafLog(b) {
    try { return !!((typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b])); } catch (_) { return false; }
  }
  function isPlaced(i) { try { return typeof placedSet !== 'undefined' && placedSet && placedSet.has(i); } catch (_) { return false; } }

  /* column analysis: top solid ground, and whether the column holds anything we must not disturb */
  function colInfo(x, z) {
    var top = -1, prot = false, tree = false, surfPlant = 0;
    for (var y = H - 1; y >= 1; y--) {
      var i = ID(x, y, z), b = world[i];
      if (isPlaced(i)) prot = true;
      if (!b) continue;
      if (isLeafLog(b)) tree = true;
      if (!NAT[b]) prot = true;
      if (top < 0 && b !== WATER && b !== LAVA && !PLANTB[b] && !isLeafLog(b)) top = y;
    }
    if (top >= 0) { var ab = B(x, top + 1, z); if (PLANTB[ab]) surfPlant = ab; }
    return { top: top, prot: prot, tree: tree, plant: surfPlant, surf: top >= 0 ? world[ID(x, top, z)] : 0 };
  }
  function waterTop(x, z) { return B(x, seaLevel() - 1, z) === WATER; }

  /* ---------------- castles, spawn, paths ---------------- */
  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({ k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28 }); }
    } catch (_) {}
    try { var bc = WIN.__gb6 && WIN.__gb6.blackC ? WIN.__gb6.blackC() : null; if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 28 }); } catch (_) {}
    return out;
  }
  function castleClear(cs, x, z) { /* distance beyond castle radius */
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
  /* replicate glx-terrain-paths-335 curved castle paths + village lanes so terrain under them never changes */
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

  /* ---------------- edit bookkeeping ---------------- */
  var TOUCH = null, modified = 0, skippedProt = 0;
  function put(x, y, z, v) {
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= H - 8) return false;
    var i = ID(x, y, z);
    if (isPlaced(i)) { skippedProt++; return false; }
    var o = world[i];
    if (o === v) return false;
    if (o && !NAT[o]) { skippedProt++; return false; }
    world[i] = v; modified++;
    TOUCH[x * D + z] = 1;
    return true;
  }

  var SEA = 41, CS = [], ORIGIN = [0, 0], MARGIN = 10;
  function siteOK(x, z, spawnMin, castleMin, allowWater) {
    if (x < MARGIN || z < MARGIN || x >= W - MARGIN || z >= D - MARGIN) return false;
    if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < spawnMin) return false;
    if (castleClear(CS, x, z) < castleMin) return false;
    if (onPath(x, z)) return false;
    return true;
  }

  /* ================= Feature 1: stepped Munro ridges ================= */
  function ridgeLine(rg, t) { /* point on a gently bent ridge spine */
    var bend = Math.sin(t * Math.PI) * rg.bend;
    return [rg.cx + rg.ux * (t - 0.5) * rg.len + rg.nx * bend, rg.cz + rg.uz * (t - 0.5) * rg.len + rg.nz * bend];
  }
  function ridgeDist(rg, x, z) {
    var best = Infinity, bt = 0;
    for (var s = 0; s <= 40; s++) { var p = ridgeLine(rg, s / 40), d = Math.hypot(x - p[0], z - p[1]); if (d < best) { best = d; bt = s / 40; } }
    return [best, bt];
  }
  function buildRidges(seed) {
    var cand = [], gx, gz;
    for (gx = 0; gx < 9; gx++) for (gz = 0; gz < 9; gz++) {
      var x = Math.round((gx + 0.5) * W / 9 + (hsh(gx, gz, seed + 11) - 0.5) * W / 12);
      var z = Math.round((gz + 0.5) * D / 9 + (hsh(gx, gz, seed + 12) - 0.5) * D / 12);
      if (x < 30 || z < 30 || x >= W - 30 || z >= D - 30) continue;
      var ci = colInfo(x, z);
      if (ci.top <= SEA + 1 || waterTop(x, z)) continue;
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 32 + 26) continue;
      if (castleClear(CS, x, z) < 22 + 26) continue;
      cand.push({ x: x, z: z, score: hsh(x, z, seed + 13) + ci.top * 0.004 });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var ridges = [];
    for (var c = 0; c < cand.length && ridges.length < 4; c++) {
      var q = cand[c], ok = true;
      for (var r = 0; r < ridges.length; r++) if (Math.hypot(q.x - ridges[r].cx, q.z - ridges[r].cz) < 70) ok = false;
      if (!ok) continue;
      var ang = hsh(q.x, q.z, seed + 14) * Math.PI;
      var rg = { cx: q.x, cz: q.z, ux: Math.cos(ang), uz: Math.sin(ang), nx: -Math.sin(ang), nz: Math.cos(ang),
        len: 46 + hsh(q.x, q.z, seed + 15) * 22, wid: 15 + hsh(q.x, q.z, seed + 16) * 6,
        amp: 9 + Math.floor(hsh(q.x, q.z, seed + 17) * 6), bend: (hsh(q.x, q.z, seed + 18) - 0.5) * 16 };
      ridges.push(rg);
    }
    var cap = H - 12, built = 0;
    for (var ri = 0; ri < ridges.length; ri++) {
      var R = ridges[ri], reach = Math.ceil(R.len / 2 + R.wid + 12);
      var x0 = Math.max(2, R.cx - reach), x1 = Math.min(W - 3, R.cx + reach), z0 = Math.max(2, R.cz - reach), z1 = Math.min(D - 3, R.cz + reach);
      var w = x1 - x0 + 1, h = z1 - z0 + 1;
      var lift = new Int16Array(w * h), info = new Array(w * h), peak = 0, changed = 0;
      for (var xx = x0; xx <= x1; xx++) for (var zz = z0; zz <= z1; zz++) {
        var k = (xx - x0) * h + (zz - z0);
        var dd = ridgeDist(R, xx, zz), dAcross = dd[0], t = dd[1];
        var wob = 0.82 + 0.36 * vnoise(xx / 9, zz / 9, seed + 21);
        var wid = R.wid * wob;
        if (dAcross >= wid) continue;
        var prof = smooth(1 - dAcross / wid);
        var ends = smooth(Math.min(t, 1 - t) / 0.22);
        var crest = 0.78 + 0.22 * vnoise(xx / 13 + 5, zz / 13 + 5, seed + 22);
        var lf = R.amp * prof * ends * crest;
        /* stepped terraces: flatten into 2-block benches with short risers */
        var bench = Math.floor(lf / 2) * 2, fr = (lf - bench) / 2;
        var st = bench + 2 * smooth((fr - 0.55) / 0.3);
        var L = Math.round(st);
        if (L <= 0) continue;
        if (!siteOK(xx, zz, 32, 22)) continue;
        var ci2 = colInfo(xx, zz);
        info[k] = ci2;
        if (ci2.top <= SEA || ci2.prot || ci2.tree || !SURF[ci2.surf] || waterTop(xx, zz)) { if (ci2.prot) skippedProt++; continue; }
        if (ci2.top + L > cap) L = cap - ci2.top;
        if (L <= 0) continue;
        lift[k] = L;
      }
      /* blend: limit the FINAL surface slope to 2 per block (never steeper than the original ground already was), so skirts roll smoothly */
      var ot = new Int16Array(w * h), ft = new Int16Array(w * h), pass, ch, a, b2, n;
      for (a = 0; a < w; a++) for (b2 = 0; b2 < h; b2++) {
        var ko = a * h + b2, cio = info[ko] || colInfo(x0 + a, z0 + b2);
        info[ko] = cio;
        ot[ko] = cio.top > 0 ? cio.top : SEA;
        ft[ko] = ot[ko] + lift[ko];
      }
      for (pass = 0; pass < 24; pass++) {
        ch = false;
        for (a = 0; a < w; a++) for (b2 = 0; b2 < h; b2++) {
          var ks = a * h + b2; if (!lift[ks]) continue;
          var nb2 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (n = 0; n < 4; n++) {
            var qa = a + nb2[n][0], qb = b2 + nb2[n][1];
            var nf, no;
            if (qa >= 0 && qb >= 0 && qa < w && qb < h) { nf = ft[qa * h + qb]; no = ot[qa * h + qb]; }
            else { var co = colInfo(x0 + qa, z0 + qb); no = co.top > 0 ? co.top : SEA; nf = no; }
            var allow = Math.max(2, Math.abs(ot[ks] - no));
            if (ft[ks] > nf + allow) { ft[ks] = nf + allow; ch = true; }
          }
          if (ft[ks] < ot[ks]) ft[ks] = ot[ks];
          lift[ks] = ft[ks] - ot[ks];
        }
        if (!ch) break;
      }
      function LF(a, b) { return (a < 0 || b < 0 || a >= w || b >= h) ? 0 : lift[a * h + b]; }
      var sumX = 0, sumZ = 0, cnt = 0, topY = 0;
      for (a = 0; a < w; a++) for (b2 = 0; b2 < h; b2++) {
        var k2 = a * h + b2, L2 = lift[k2]; if (L2 <= 0) continue;
        var X = x0 + a, Z = z0 + b2, ci3 = info[k2]; if (!ci3) continue;
        var oldTop = ci3.top, newTop = oldTop + L2;
        var slope = Math.max(Math.abs(L2 - LF(a + 1, b2)), Math.abs(L2 - LF(a - 1, b2)), Math.abs(L2 - LF(a, b2 + 1)), Math.abs(L2 - LF(a, b2 - 1)));
        var steep = slope >= 2;
        var before = modified;
        if (ci3.plant) put(X, oldTop + 1, Z, AIR);
        for (var y = oldTop; y < newTop; y++) {
          var v;
          if (y < newTop - 1) v = (hsh(X, y, Z + seed) < 0.22) ? T.COBBLE : T.STONE;
          else if (y === newTop - 1 && steep) v = hsh(X, Z, seed + 31) < 0.5 ? T.STONE : T.COBBLE;
          else v = T.DIRT;
          if (y === oldTop && (ci3.surf === T.GRASS || ci3.surf === T.HEATHER || ci3.surf === T.PEAT) && y < newTop - 1) v = T.DIRT;
          put(X, y, Z, v);
        }
        var topB;
        if (steep) topB = hsh(X, Z, seed + 32) < 0.55 ? T.STONE : T.COBBLE;
        else {
          var rel = L2 / Math.max(1, R.amp);
          var hv = vnoise(X / 6, Z / 6, seed + 33);
          if (rel > 0.72) topB = hv < 0.55 ? T.HEATHER : (hv < 0.8 ? T.STONE : T.PEAT);
          else if (rel > 0.4) topB = hv < 0.5 ? T.HEATHER : (hv < 0.72 ? T.GRASS : T.PEAT);
          else topB = hv < 0.7 ? T.GRASS : T.HEATHER;
        }
        if (put(X, newTop, Z, topB) || modified > before) {
          changed++; sumX += X; sumZ += Z; cnt++;
          if (newTop > topY) topY = newTop;
          if (L2 > peak) peak = L2;
          if (!steep && ci3.plant && hsh(X, Z, seed + 34) < 0.6) put(X, newTop + 1, Z, ci3.plant);
        }
      }
      if (changed > 40) {
        built++;
        U.points.push({ type: 'ridge', x: Math.round(sumX / cnt), z: Math.round(sumZ / cnt), y: topY, peakLift: peak, columns: changed });
      }
    }
    U.ridgesBuilt = built;
  }

  /* ================= Feature 2: loch islets & shingle coves ================= */
  function buildIslets(seed) {
    var built = 0, cands = [];
    for (var x = 12; x < W - 12; x += 2) for (var z = 12; z < D - 12; z += 2) {
      if (!waterTop(x, z)) continue;
      if (!siteOK(x, z, 36, 24)) continue;
      var open = true, depth = 0;
      for (var dx = -7; dx <= 7 && open; dx++) for (var dz = -7; dz <= 7; dz++) {
        if (dx * dx + dz * dz > 49) continue;
        if (!waterTop(x + dx, z + dz)) { open = false; break; }
      }
      if (!open) continue;
      var yb = SEA - 2; while (yb > 1 && B(x, yb, z) === WATER) yb--;
      depth = (SEA - 1) - yb;
      if (depth < 1) continue;
      cands.push({ x: x, z: z, s: hsh(x, z, seed + 41) });
    }
    cands.sort(function (a, b) { return b.s - a.s; });
    for (var c = 0; c < cands.length && built < 2; c++) {
      var q = cands[c], clash = false;
      for (var p = 0; p < U.points.length; p++) if (U.points[p].type === 'islet' && Math.hypot(q.x - U.points[p].x, q.z - U.points[p].z) < 40) clash = true;
      if (clash) continue;
      var R = 4.2 + hsh(q.x, q.z, seed + 42) * 1.4, rise = 2 + Math.round(hsh(q.x, q.z, seed + 43) * 2), changed = 0, topY = 0;
      for (var ax = Math.floor(q.x - R - 2); ax <= q.x + R + 2; ax++) for (var az = Math.floor(q.z - R - 2); az <= q.z + R + 2; az++) {
        var d = Math.hypot(ax - q.x, az - q.z) * (0.9 + 0.2 * vnoise(ax / 3, az / 3, seed + 44));
        if (d > R + 1.2) continue;
        if (!siteOK(ax, az, 32, 22)) continue;
        var ci = colInfo(ax, az); if (ci.prot) { skippedProt++; continue; }
        var bed = ci.top; if (bed < 1) continue;
        var f = 1 - d / R;
        var top;
        if (d <= R) top = SEA + Math.max(1, Math.round(rise * smooth(f) + 0.4));
        else top = SEA - 1; /* submerged mossy skirt ring */
        if (top <= bed) continue;
        for (var y = bed + 1; y <= top; y++) {
          var v;
          if (y === top && top >= SEA + 1) {
            if (top <= SEA + 1) v = hsh(ax, az, seed + 45) < 0.5 ? T.COBBLE : T.SAND;
            else v = hsh(ax, az, seed + 46) < 0.45 ? 144 : (hsh(ax, az, seed + 46) < 0.75 ? T.GRASS : T.HEATHER);
          } else if (y >= SEA - 1) v = hsh(ax, y, az) < 0.3 ? T.COBBLE : T.STONE;
          else v = hsh(ax, y, az) < 0.2 ? 144 : T.STONE;
          if (put(ax, y, az, v)) changed++;
        }
        if (top > topY) topY = top;
      }
      if (changed > 12) { built++; U.points.push({ type: 'islet', x: q.x, z: q.z, y: topY, blocks: changed }); }
    }
    U.isletsBuilt = built;
  }
  function buildCoves(seed) {
    var coves = 0, changedTotal = 0, cluster = null;
    for (var x = 3; x < W - 3; x++) for (var z = 3; z < D - 3; z++) {
      if (waterTop(x, z)) continue;
      var near = waterTop(x + 1, z) || waterTop(x - 1, z) || waterTop(x, z + 1) || waterTop(x, z - 1);
      if (!near) continue;
      var cv = vnoise(x / 7, z / 7, seed + 51);
      if (cv < 0.58) continue;
      if (!siteOK(x, z, 32, 22)) continue;
      var ci = colInfo(x, z);
      if (ci.prot || ci.tree) { if (ci.prot) skippedProt++; continue; }
      if (ci.top < SEA - 1 || ci.top > SEA + 2) continue;
      if (!(ci.surf === T.GRASS || ci.surf === T.DIRT || ci.surf === T.HEATHER || ci.surf === T.PEAT || ci.surf === 142)) continue;
      var r = hsh(x, z, seed + 52);
      var v = r < 0.45 ? T.SAND : (r < 0.8 ? T.COBBLE : 202);
      if (ci.plant) put(x, ci.top + 1, z, AIR);
      if (put(x, ci.top, z, v)) {
        changedTotal++;
        if (!cluster || Math.hypot(cluster.x - x, cluster.z - z) > 14) { if (cluster) U.points.push(cluster); cluster = { type: 'cove', x: x, z: z, y: ci.top, blocks: 0 }; coves++; }
        cluster.blocks++;
      }
    }
    if (cluster) U.points.push(cluster);
    U.covesBuilt = coves;
    return changedTotal;
  }

  /* ================= Feature 3: underground cave grottoes ================= */
  function buildCaves(seed) {
    var DEEPv = (typeof DEEP === 'number') ? DEEP : 10;
    var yLo = DEEPv + 6, yHi = SEA - 10;
    var built = 0, tries = 0;
    var cands = [];
    for (var gx = 0; gx < 10; gx++) for (var gz = 0; gz < 10; gz++) {
      var x = Math.round((gx + 0.5) * W / 10 + (hsh(gx, gz, seed + 61) - 0.5) * 12);
      var z = Math.round((gz + 0.5) * D / 10 + (hsh(gx, gz, seed + 62) - 0.5) * 12);
      cands.push({ x: x, z: z, s: hsh(x, z, seed + 63) });
    }
    cands.sort(function (a, b) { return b.s - a.s; });
    for (var c = 0; c < cands.length && built < 3 && tries < 60; c++) {
      tries++;
      var q = cands[c];
      if (!siteOK(q.x, q.z, 40, 26)) continue;
      var clash = false;
      for (var p = 0; p < U.points.length; p++) if (U.points[p].type === 'cave' && Math.hypot(q.x - U.points[p].x, q.z - U.points[p].z) < 48) clash = true;
      if (clash) continue;
      var rx = 7 + Math.round(hsh(q.x, q.z, seed + 64) * 2), rz = 6 + Math.round(hsh(q.x, q.z, seed + 65) * 3), ry = 4;
      var surfMin = Infinity, bad = false;
      for (var ax = q.x - rx - 3; ax <= q.x + rx + 3 && !bad; ax++) for (var az = q.z - rz - 3; az <= q.z + rz + 3; az++) {
        if (ax < 2 || az < 2 || ax >= W - 2 || az >= D - 2) { bad = true; break; }
        if (!siteOK(ax, az, 34, 23)) { bad = true; break; }
        var ci = colInfo(ax, az);
        if (ci.prot) { bad = true; skippedProt++; break; }
        if (waterTop(ax, az)) { bad = true; break; }
        if (ci.top < surfMin) surfMin = ci.top;
      }
      if (bad || !isFinite(surfMin)) continue;
      var ceilMax = surfMin - 7; /* >= 6 solid blocks of ceiling below the surface */
      var cyTop = Math.min(yHi, ceilMax);
      var floorY = cyTop - 2 * ry;
      if (floorY < yLo) continue;
      var cy = floorY + ry;
      /* rock check: chamber volume must be mostly solid natural rock and never touch existing air/water/lava voids on its shell */
      var solidN = 0, totN = 0, voidShell = 0;
      for (ax = q.x - rx - 1; ax <= q.x + rx + 1; ax++) for (az = q.z - rz - 1; az <= q.z + rz + 1; az++) for (var y = floorY - 1; y <= cyTop + 2; y++) {
        var b = B(ax, y, az); totN++;
        if (ROCK[b]) solidN++;
        var e = ((ax - q.x) / (rx + 1)) * ((ax - q.x) / (rx + 1)) + ((az - q.z) / (rz + 1)) * ((az - q.z) / (rz + 1)) + ((y - cy) / (ry + 1)) * ((y - cy) / (ry + 1));
        if (e > 1 && (b === AIR || b === WATER || b === LAVA)) voidShell++;
      }
      if (solidN / totN < 0.9 || voidShell > 6) continue;
      var carved = 0;
      var pillars = [[q.x - Math.round(rx * 0.45), q.z - Math.round(rz * 0.4)], [q.x + Math.round(rx * 0.45), q.z + Math.round(rz * 0.4)]];
      for (ax = q.x - rx; ax <= q.x + rx; ax++) for (az = q.z - rz; az <= q.z + rz; az++) {
        var ex = (ax - q.x) / rx, ez = (az - q.z) / rz, rr = ex * ex + ez * ez;
        if (rr > 1) continue;
        var wob = 0.9 + 0.2 * vnoise(ax / 4, az / 4, seed + 66);
        var topC = Math.floor(cy + ry * Math.sqrt(Math.max(0, 1 - rr)) * wob);
        if (topC > cyTop) topC = cyTop;
        var isPillar = false;
        for (var pi = 0; pi < pillars.length; pi++) if (Math.abs(ax - pillars[pi][0]) <= 0 && Math.abs(az - pillars[pi][1]) <= 0) isPillar = true;
        for (pi = 0; pi < pillars.length; pi++) if (Math.hypot(ax - pillars[pi][0], az - pillars[pi][1]) < 1.1) isPillar = true;
        var ledge = rr > 0.62 && !isPillar;
        for (y = floorY + 1; y <= topC; y++) {
          if (isPillar) continue;
          if (ledge && y <= floorY + 2) continue; /* stepped natural rock ledge ring */
          if (put(ax, y, az, AIR)) carved++;
        }
        /* floor */
        var fb = B(ax, floorY, az);
        if (!isPillar && rr < 0.3 && !ledge) put(ax, floorY, az, WATER); /* shallow crystal-clear pool */
        else if (ROCK[fb] || fb === T.DIRT) { var fr = hsh(ax, az, seed + 67); put(ax, floorY, az, fr < 0.18 ? 144 : (fr < 0.36 ? T.COBBLE : T.STONE)); }
        if (ledge && rr > 0.62) { var lb = B(ax, floorY + 2, az); if (lb && hsh(ax, az, seed + 68) < 0.3) put(ax, floorY + 2, az, 144); }
        /* ceiling accents */
        var cb = B(ax, topC + 1, az);
        if (ROCK[cb]) { var cr = hsh(ax, az, seed + 69); if (cr < 0.06) put(ax, topC + 1, az, 209); else if (cr < 0.16) put(ax, topC + 1, az, 144); }
      }
      /* wall ore / moss accents */
      for (ax = q.x - rx - 1; ax <= q.x + rx + 1; ax++) for (az = q.z - rz - 1; az <= q.z + rz + 1; az++) for (y = floorY; y <= cyTop + 1; y++) {
        var wb = B(ax, y, az); if (!ROCK[wb] || wb !== T.STONE) continue;
        var adj = B(ax + 1, y, az) === AIR || B(ax - 1, y, az) === AIR || B(ax, y, az + 1) === AIR || B(ax, y, az - 1) === AIR;
        if (!adj) continue;
        var wr = hsh(ax * 3 + y, az, seed + 70);
        if (wr < 0.05) put(ax, y, az, T.COALORE); else if (wr < 0.08) put(ax, y, az, T.IRONORE); else if (wr < 0.10) put(ax, y, az, T.COPPERORE); else if (wr < 0.2) put(ax, y, az, T.MOSSYBRICK);
      }
      if (carved < 80) continue;
      built++;
      var pt = { type: 'cave', x: q.x, z: q.z, y: floorY + 1, floorY: floorY, carved: carved };
      U.points.push(pt);
      /* stepped entrance stair from the surface down to the chamber edge (2 wide, 3 high headroom) */
      try { pt.entrance = entrance(q, rx, rz, floorY, seed); if (pt.entrance) U.entrancesBuilt++; } catch (e) { ERR('entrance', e); }
    }
    U.cavesCarved = built;
  }
  function entrance(q, rx, rz, floorY, seed) {
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    var start = Math.floor(hsh(q.x, q.z, seed + 71) * 4);
    for (var di = 0; di < 4; di++) {
      var d = dirs[(start + di) % 4], px = -d[1], pz = d[0];
      var ex = q.x + d[0] * (rx - 1), ez = q.z + d[1] * (rz - 1);
      var steps = [], y = floorY, cx = ex, cz = ez, ok = true, guard = 0;
      while (guard++ < 80) {
        cx += d[0]; cz += d[1]; y += 1;
        if (cx < 3 || cz < 3 || cx >= W - 3 || cz >= D - 3) { ok = false; break; }
        var surf = Math.min(colInfo(cx, cz).top, colInfo(cx + px, cz + pz).top);
        steps.push([cx, cz, y]);
        if (y >= surf) break;
      }
      if (!ok || !steps.length) continue;
      /* validate corridor: surface columns safe, nothing protected */
      for (var s = 0; s < steps.length && ok; s++) {
        for (var wdt = 0; wdt < 2 && ok; wdt++) {
          var X = steps[s][0] + px * wdt, Z = steps[s][1] + pz * wdt;
          if (!siteOK(X, Z, 32, 22)) { ok = false; break; }
          var ci = colInfo(X, Z); if (ci.prot) { ok = false; skippedProt++; break; }
          if (waterTop(X, Z)) { ok = false; break; }
          for (var yy = steps[s][2]; yy <= steps[s][2] + 3; yy++) { var bb = B(X, yy, Z); if (bb && !NAT[bb]) { ok = false; break; } if (isPlaced(ID(X, yy, Z))) { ok = false; break; } }
        }
      }
      if (!ok) continue;
      for (s = 0; s < steps.length; s++) {
        for (wdt = 0; wdt < 2; wdt++) {
          X = steps[s][0] + px * wdt; Z = steps[s][1] + pz * wdt;
          var sy = steps[s][2];
          var ci2 = colInfo(X, Z);
          if (ci2.plant && sy + 3 >= ci2.top) put(X, ci2.top + 1, Z, AIR);
          put(X, sy, Z, hsh(X, Z, seed + 72) < 0.5 ? T.COBBLE : T.STONE);
          for (yy = sy + 1; yy <= sy + 3; yy++) put(X, yy, Z, AIR);
        }
      }
      var last = steps[steps.length - 1];
      return { x: last[0], z: last[1], y: last[2] + 1, dir: d };
    }
    return null;
  }

  /* ================= persistence marker (bottom layer, never visible) ================= */
  var MARK = 209;
  function markerAt() { return [1, W - 2]; }
  function hasMarker() { try { var m = markerAt(); return world[ID(m[0], 0, m[1])] === MARK && world[ID(m[1], 0, m[0])] === MARK; } catch (_) { return false; } }
  function writeMarker() { try { var m = markerAt(); world[ID(m[0], 0, m[1])] = MARK; world[ID(m[1], 0, m[0])] = MARK; U.markerWritten = 1; } catch (_) {} }

  /* ================= main pass ================= */
  var lastWorld = null, sessionSeen = 0, wasStarted = false;
  function worldKey() {
    var id = '';
    try { if (typeof current !== 'undefined' && current && current.id !== undefined) id = String(current.id); } catch (_) {}
    return W + 'x' + H + 'x' + D + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0) + ':' + id + ':s' + sessionSeen;
  }
  function run() {
    var t0 = performance.now();
    buildSets();
    SEA = seaLevel();
    CS = castles(); U.castles = CS.length;
    var so = spawnOrigin();
    ORIGIN = [so[0], so[1]]; U.lockedOrigin = [so[0], so[1], so[2]];
    buildPathMask(ORIGIN[0], ORIGIN[1], CS);
    var seed = 361 + ((typeof gSeed !== 'undefined' ? gSeed | 0 : 0) & 65535);
    TOUCH = new Uint8Array(W * D); modified = 0; skippedProt = 0;
    U.points = []; U.ridgesBuilt = U.isletsBuilt = U.covesBuilt = U.cavesCarved = U.entrancesBuilt = 0;
    try { buildRidges(seed); } catch (e) { ERR('ridges', e); }
    try { buildIslets(seed); } catch (e) { ERR('islets', e); }
    try { buildCoves(seed); } catch (e) { ERR('coves', e); }
    try { buildCaves(seed); } catch (e) { ERR('caves', e); }
    /* dirty only touched chunk columns, once */
    var chunks = {}, nc = 0, CHv = (typeof CH === 'number' && CH > 0) ? CH : 26;
    for (var x = 0; x < W; x++) for (var z = 0; z < D; z++) if (TOUCH[x * D + z]) {
      try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
      var ck = Math.floor(x / CHv) + ',' + Math.floor(z / CHv); if (!chunks[ck]) { chunks[ck] = 1; nc++; }
    }
    U.chunksDirtied = nc;
    U.blocksModified = modified;
    U.protectedBlocksSkipped = skippedProt;
    if (modified > 0) writeMarker();
    /* safety stats */
    var ms = Infinity, mc = Infinity;
    for (var p = 0; p < U.points.length; p++) {
      var q = U.points[p];
      ms = Math.min(ms, Math.hypot(q.x - ORIGIN[0], q.z - ORIGIN[1]));
      mc = Math.min(mc, castleClear(CS, q.x, q.z));
    }
    U.minSpawnDist = isFinite(ms) ? +ms.toFixed(1) : null;
    U.minCastleClearance = isFinite(mc) ? +mc.toFixed(1) : null;
    U.runs++;
    U.ms = Math.round(performance.now() - t0);
  }

  function tick() {
    U.ticks++;
    try {
      var st = false; try { st = typeof started !== 'undefined' && !!started; } catch (_) {}
      if (st && !wasStarted) sessionSeen++;
      wasStarted = st;
      if (isOff()) { U.enabled = 0; return; }
      U.enabled = 1;
      if (!ready() || !overworld()) return;
      var k = worldKey();
      if (world === lastWorld && U.worldKey === k) { U.walkChecks++; return; }
      lastWorld = world; U.worldKey = k;
      if (hasMarker()) { U.alreadyApplied++; return; }
      run();
    } catch (e) { ERR('tick', e); }
  }

  function teleportTo(index) {
    try {
      var pts = U.points; if (!pts.length || typeof P === 'undefined' || !P) return null;
      var i = ((index | 0) % pts.length + pts.length) % pts.length, q = pts[i];
      if (q.type === 'cave') {
        P.x = q.x + 0.5; P.z = q.z + 0.5; P.y = q.floorY + 1.05;
        P.yaw = 0.6; P.pitch = 0.05;
      } else {
        var dist = q.type === 'ridge' ? 34 : (q.type === 'islet' ? 13 : 9);
        var bx = q.x + dist * 0.7, bz = q.z + dist * 0.7;
        var g = 0; try { g = groundTop(Math.floor(bx), Math.floor(bz)); } catch (_) {}
        P.x = bx; P.z = bz; P.y = g + 1.2 + (q.type === 'ridge' ? 6 : 2);
        var dx = q.x - P.x, dz = q.z - P.z, dy = (q.y + 1) - (P.y + 1.6);
        P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      }
      try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      return { index: i, point: q, viewer: { x: P.x, y: P.y, z: P.z } };
    } catch (e) { ERR('teleport', e); return null; }
  }
  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    return JSON.parse(JSON.stringify(o));
  };
  U.teleportTo = teleportTo;

  setTimeout(tick, 1100);
  setInterval(tick, 1500);
})(typeof window !== 'undefined' ? window : this);
