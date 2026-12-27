
/* ===================== GLX-HIGHLAND-AURORA-BROCHS-362 (Earth Accuracy 3d): Scottish Northern Lights, Iron-Age broch ruins & peat bog crossings =====================
   1) Mirrie Dancers: two sweeping translucent aurora curtains crowning the northern night sky (2 draw calls, 0 lights, 0 extra rAF,
      animated inside scene.onBeforeRender; night / rain / underground / underwater / TARDIS / city / dimension gated).
   2) 1-2 ancient Iron-Age dry-stone broch watchtower ruins (native blocks, 0 draw calls), sculpted once per world load.
   3) 2-3 shallow Highland peat-moss bog hollows with heather tussocks and curved cobble stepping-stone crossings (native blocks).
   Never touches castles, spawn, curved castle paths, villages / buildings, trees, player-placed blocks (placedSet) or landmark features.
   Never edits block textures.
   Off-switches: ?noAuroraBrochs362=1, window.__noAuroraBrochs362 = true, localStorage.glen_noaurorabrochs362 = '1'.
   QA: window.__auroraBrochs362 = { stats(), teleportTo(index), setNightPreview(on) }. */
(function glxHighlandAuroraBrochs362(WIN) {
  'use strict';
  var U = WIN.__auroraBrochs362 = {
    ver: 'ab362-1', enabled: 1, worldKey: null, lockedOrigin: null, runs: 0, ticks: 0, walkChecks: 0,
    brochsBuilt: 0, bogsBuilt: 0, drawCalls: 0, auroraVisible: 0, auroraOpacity: 0, nightPreview: 0,
    blocksModified: 0, chunksDirtied: 0, minSpawnDist: null, minCastleClearance: null, protectedBlocksSkipped: 0,
    points: [], alreadyApplied: 0, markerWritten: 0, ms: 0, castles: 0, auroraFrames: 0, hideReason: null, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }

  /* ---------------- off-switches ---------------- */
  function isOff() {
    try { if (WIN.__noAuroraBrochs362) return true; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noAuroraBrochs362') >= 0) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_noaurorabrochs362') === '1') return true; } catch (_) {}
    return false;
  }
  if (isOff()) { U.enabled = 0; U.stats = function () { return { enabled: 0, off: 1, drawCalls: 0, brochsBuilt: 0, bogsBuilt: 0, auroraVisible: 0, points: [] }; }; U.teleportTo = function () { return null; }; U.setNightPreview = function () { return null; }; return; }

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
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  function B(x, y, z) { if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return -1; return world[ID(x, y, z)]; }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 5 && s < H - 5) return s | 0; } } catch (_) {}
    try { if (typeof SEA === 'number') return SEA | 0; } catch (_) {}
    return 41;
  }

  var AIR = 0, WATER = 5, LAVA = 52, MOSS = 144;
  var NAT = null, PLANTB = null, GROUND = null;
  function buildSets() {
    var t = T;
    NAT = {}; PLANTB = {}; GROUND = {};
    [t.GRASS, t.DIRT, t.STONE, t.HEATHER, t.WATER, t.SAND, t.PEAT, t.COBBLE, t.MOSSYBRICK, t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL,
      t.BLUEBELL, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.DIAMONDORE, t.REDORE, t.LAVA, t.MUD, t.SANDSTONE, t.DEEPSLATE,
      142, 144, 202, 238, 239, 209].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) NAT[i] = 1; } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) NAT[j] = 1; } catch (_) {}
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    [t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL, t.BLUEBELL, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [t.GRASS, t.DIRT, t.HEATHER, t.PEAT, t.STONE, t.COBBLE, t.MOSSYBRICK, 142, 144, t.SAND, t.MUD, 202].forEach(function (b) { if (b !== undefined) GROUND[b] = 1; });
  }
  function isLeafLog(b) {
    try { return !!((typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b])); } catch (_) { return false; }
  }
  function isPlaced(i) { try { return typeof placedSet !== 'undefined' && placedSet && placedSet.has(i); } catch (_) { return false; } }

  function colInfo(x, z) {
    var top = -1, prot = false, tree = false;
    for (var y = H - 1; y >= 1; y--) {
      var i = ID(x, y, z), b = world[i];
      if (!b) continue;
      if (isPlaced(i)) { prot = true; break; }
      if (isLeafLog(b)) tree = true;
      if (!NAT[b]) prot = true;
      if (top < 0 && b !== WATER && b !== LAVA && !PLANTB[b] && !isLeafLog(b)) top = y;
    }
    return { top: top, prot: prot, tree: tree, surf: top >= 0 ? world[ID(x, top, z)] : 0 };
  }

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

  /* landmark / teammate features: landmarks350 (+347), livingHighlands360, dramaticHighlands361 */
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
    var names = ['__landmarks350', '__landmarks347', '__livingHighlands360', '__dramaticHighlands361'];
    for (var n = 0; n < names.length; n++) {
      try {
        var api = WIN[names[n]]; if (!api || typeof api.stats !== 'function') continue;
        var s = api.stats(); if (!s) continue;
        add(s.landmarks, 9); add(s.points, 9);
      } catch (_) {}
    }
  }
  function nearOther(x, z, r) {
    for (var i = 0; i < OTHERS.length; i++) { var o = OTHERS[i]; if (Math.hypot(x - o.x, z - o.z) < o.r + r + 4) return true; }
    return false;
  }

  /* ---------------- edit bookkeeping ---------------- */
  var TOUCH = null, modified = 0, skippedProt = 0;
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
    var ds = Math.hypot(x - ORIGIN[0], z - ORIGIN[1]); if (ds < MINSP) MINSP = ds;
    var dc = castleClear(CS, x, z); if (dc < MINCC) MINCC = dc;
    return true;
  }

  var SEA = 41, CS = [], ORIGIN = [0, 0], MARGIN = 10;

  /* footprint check: every column within radius+1 must be safe */
  function footprintOK(cx, cz, R, spawnMin, castleMin) {
    var tops = [], lo = Infinity, hi = -Infinity;
    for (var x = cx - R - 1; x <= cx + R + 1; x++) for (var z = cz - R - 1; z <= cz + R + 1; z++) {
      if (Math.hypot(x - cx, z - cz) > R + 1.5) continue;
      if (x < MARGIN || z < MARGIN || x >= W - MARGIN || z >= D - MARGIN) return null;
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < spawnMin) return null;
      if (castleClear(CS, x, z) < castleMin) return null;
      if (onPath(x, z)) return null;
      var ci = colInfo(x, z);
      if (ci.prot || ci.tree || ci.top < 1) return null;
      if (B(x, ci.top, z) === WATER || B(x, seaLevel() - 1, z) === WATER && ci.top < seaLevel()) return null;
      if (ci.top <= SEA) return null;
      if (!GROUND[ci.surf]) return null;
      if (ci.top < lo) lo = ci.top;
      if (ci.top > hi) hi = ci.top;
      tops.push(ci.top);
    }
    if (nearOther(cx, cz, R)) return null;
    for (var p = 0; p < U.points.length; p++) { var q = U.points[p]; if (Math.hypot(cx - q.x, cz - q.z) < q.r + R + 10) return null; }
    tops.sort(function (a, b) { return a - b; });
    return { lo: lo, hi: hi, med: tops[tops.length >> 1] };
  }

  /* ================= Feature 2: Iron-Age broch ruins ================= */
  function buildBrochs(seed) {
    var cand = [], x, z;
    for (x = 14; x < W - 14; x += 16) for (z = 14; z < D - 14; z += 16) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 50) continue;
      if (castleClear(CS, x, z) < 32) continue;
      var ci = colInfo(x, z);
      if (ci.top < SEA + 3 || ci.prot || ci.tree) continue;
      cand.push({ x: x, z: z, score: ci.top * 0.05 + hsh(x, z, seed + 5) });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var built = 0;
    for (var c = 0; c < cand.length && built < 2; c++) {
      var q = cand[c], R = 5;
      var fp = footprintOK(q.x, q.z, R + 1, 42 + R + 2, 24 + R + 2);
      if (!fp || fp.hi - fp.lo > 3) continue;
      sculptBroch(q.x, q.z, fp, seed + built * 17);
      built++;
    }
    U.brochsBuilt = built;
  }
  function sculptBroch(cx, cz, fp, seed) {
    var base = fp.med;                       /* floor level (top block of the floor) */
    var wallH = 7 + Math.floor(hsh(cx, cz, seed + 1) * 4);   /* 7..10 */
    var doorA = hsh(cx, cz, seed + 2) * 6.2832;
    var RO = 5.3, RI = 3.2;
    var before = modified;
    for (var x = cx - 7; x <= cx + 7; x++) for (var z = cz - 7; z <= cz + 7; z++) {
      var dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d > RO + 0.9) continue;
      var ang = Math.atan2(dz, dx);
      var ci = colInfo(x, z), top = ci.top;
      var wall = d >= RI && d <= RO;
      var taper = d > RO - 0.9 ? 1 : 0;       /* outer face steps in near the top */
      if (d > RO + 0.15) { /* apron: mossy skirt blending into the slope */
        if (top < base - 1) { for (var yy = top + 1; yy < base; yy++) put(x, yy, z, T.STONE); put(x, base - 1, z, hsh(x, z, seed + 3) < 0.5 ? MOSS : T.GRASS); }
        continue;
      }
      /* foundation: fill any dip below the floor so the broch never floats */
      for (var fy = top + 1; fy < base; fy++) put(x, fy, z, fy < base - 2 ? T.STONE : T.COBBLE);
      /* floor */
      if (d < RI) put(x, base, z, hsh(x, z, seed + 4) < 0.35 ? MOSS : (hsh(x, z, seed + 6) < 0.5 ? T.COBBLE : T.STONE));
      else put(x, base, z, T.STONE);
      /* clear the interior / wall column of terrain and plants above the floor */
      var clearTop = Math.max(top + 1, base + wallH + 3);
      for (var cy = base + 1; cy <= clearTop; cy++) { var b = B(x, cy, z); if (b > 0 && (NAT[b] || PLANTB[b])) put(x, cy, z, AIR); }
      if (!wall) continue;
      /* wall height with authentic weathered broken parapet */
      var n = vnoise(Math.cos(ang) * 2.2 + 5, Math.sin(ang) * 2.2 + 5, seed + 7);
      var hgt = Math.round(wallH - n * 4.2 - taper * 1.5);
      if (hgt < 3) hgt = 3;
      var da = Math.abs(((ang - doorA + 9.4248) % 6.2832) - 3.1416);
      var isDoor = da < 0.24 && d >= RI - 0.01;
      for (var wy = 1; wy <= hgt; wy++) {
        var y = base + wy;
        if (isDoor && wy <= 3) continue;                 /* low lintelled doorway */
        var r = hsh(x, wy, z + seed);
        var mat = r < 0.42 ? T.STONE : (r < 0.8 ? T.COBBLE : T.MOSSYBRICK);
        if (wy <= 2 && r > 0.7) mat = MOSS;
        if (wy === hgt && r < 0.25) continue;            /* crumbled top stones */
        put(x, y, z, mat);
      }
      if (isDoor) { /* stone lintel over the doorway */
        put(x, base + 4, z, T.STONE);
      }
    }
    /* central ancient stone hearth ring */
    for (var hx = -1; hx <= 1; hx++) for (var hz = -1; hz <= 1; hz++) {
      if (hx === 0 && hz === 0) { put(cx, base, cz, T.PEAT); continue; }
      put(cx + hx, base + 1, cz + hz, (hx === 0 || hz === 0) ? T.COBBLE : T.STONE);
    }
    if (modified > before) {
      U.points.push({ kind: 'broch', type: 'broch', x: cx, y: base, z: cz, r: 7, height: wallH });
    }
  }

  /* ================= Feature 3: peat moss bogs & stepping-stone crossings ================= */
  function buildBogs(seed) {
    var cand = [], x, z;
    for (x = 12; x < W - 12; x += 16) for (z = 12; z < D - 12; z += 16) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 44) continue;
      if (castleClear(CS, x, z) < 30) continue;
      var ci = colInfo(x, z);
      if (ci.top <= SEA + 1 || ci.prot || ci.tree) continue;
      cand.push({ x: x, z: z, score: hsh(x, z, seed + 21) + (ci.surf === T.PEAT || ci.surf === T.HEATHER ? 0.3 : 0) - ci.top * 0.004 });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var built = 0, want = 2 + (hsh(seed, 7, seed) < 0.6 ? 1 : 0);
    for (var c = 0; c < cand.length && built < want; c++) {
      var q = cand[c];
      var R = 5 + Math.round(hsh(q.x, q.z, seed + 22) * 2);
      var fp = footprintOK(q.x, q.z, R + 1, 36 + R + 2, 22 + R + 2);
      if (!fp || fp.hi - fp.lo > 2) continue;
      sculptBog(q.x, q.z, R, fp, seed + built * 13);
      built++;
    }
    U.bogsBuilt = built;
  }
  function sculptBog(cx, cz, R, fp, seed) {
    var lvl = fp.lo;                 /* surrounding ground level; pool surface sits one lower */
    var before = modified;
    var dir = hsh(cx, cz, seed + 1) * 6.2832, ux = Math.cos(dir), uz = Math.sin(dir), nx = -uz, nz = ux;
    var poolR = R - 1.6;
    for (var x = cx - R - 2; x <= cx + R + 2; x++) for (var z = cz - R - 2; z <= cz + R + 2; z++) {
      var dx = x - cx, dz = z - cz;
      var d = Math.hypot(dx, dz) * (0.9 + 0.2 * vnoise(x / 3.1, z / 3.1, seed + 2));
      if (d > R + 0.8) continue;
      var ci = colInfo(x, z), top = ci.top;
      /* level the hollow rim area to lvl */
      for (var fy = top + 1; fy <= lvl; fy++) put(x, fy, z, T.PEAT);
      for (var cyy = lvl + 1; cyy <= Math.max(top + 1, lvl + 1); cyy++) { var bb = B(x, cyy, z); if (bb > 0 && (NAT[bb] || PLANTB[bb])) put(x, cyy, z, AIR); }
      if (d > poolR + 1.2) { put(x, lvl, z, hsh(x, z, seed + 3) < 0.7 ? T.PEAT : T.HEATHER); continue; }   /* outer peat rim */
      if (d > poolR) { put(x, lvl, z, T.PEAT); if (hsh(x, z, seed + 4) < 0.3) put(x, lvl + 1, z, T.HEATHER); continue; } /* recessed dark peat rim */
      /* shallow mire pool: one block of water, recessed one below the rim */
      put(x, lvl, z, AIR);
      put(x, lvl - 1, z, WATER);
      put(x, lvl - 2, z, T.PEAT);
      if (hsh(x, z, seed + 5) < 0.12) put(x, lvl, z, T.HEATHER);   /* mossy heather tussocks rising from the mire */
    }
    /* curved stepping-stone crossing */
    var steps = 0;
    for (var t = -1.05; t <= 1.051; t += 0.2) {
      var along = t * (R + 0.6), side = Math.sin((t + 1.05) / 2.1 * Math.PI) * 1.6;
      var sx = Math.round(cx + ux * along + nx * side), sz = Math.round(cz + uz * along + nz * side);
      if (Math.hypot(sx - cx, sz - cz) > R + 1.2) continue;
      var sb = B(sx, lvl - 1, sz), st2 = B(sx, lvl, sz);
      if (sb === WATER || GROUND[sb] || GROUND[st2] || st2 === T.HEATHER) {
        if (st2 === T.HEATHER) put(sx, lvl, sz, AIR);
        if (sb === WATER || sb === AIR) put(sx, lvl - 1, sz, hsh(sx, sz, seed + 6) < 0.55 ? T.COBBLE : T.STONE);
        else put(sx, lvl, sz, hsh(sx, sz, seed + 6) < 0.55 ? T.COBBLE : T.STONE);
        steps++;
      }
    }
    if (modified > before) U.points.push({ kind: 'bog', type: 'bog', x: cx, y: lvl, z: cz, r: R + 1, steps: steps });
  }

  /* ================= persistence marker (hidden bottom layer) ================= */
  var MARK = 144;
  function markerCells() { return [[2, 2], [W - 3, D - 3]]; }
  function hasMarker() { try { var m = markerCells(); return world[ID(m[0][0], 0, m[0][1])] === MARK && world[ID(m[1][0], 0, m[1][1])] === MARK; } catch (_) { return false; } }
  function writeMarker() { try { var m = markerCells(); world[ID(m[0][0], 0, m[0][1])] = MARK; world[ID(m[1][0], 0, m[1][1])] = MARK; U.markerWritten = 1; } catch (_) {} }

  /* ================= sculpt pass (once per world load) ================= */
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
    gatherOthers();
    var seed = 362 + ((typeof gSeed !== 'undefined' ? gSeed | 0 : 0) & 65535);
    TOUCH = new Uint8Array(W * D); modified = 0; skippedProt = 0; MINSP = Infinity; MINCC = Infinity;
    U.points = []; U.brochsBuilt = U.bogsBuilt = 0;
    try { buildBrochs(seed); } catch (e) { ERR('brochs', e); }
    try { buildBogs(seed); } catch (e) { ERR('bogs', e); }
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
  }

  /* ================= Feature 1: aurora curtains ================= */
  var THREE_ = null, root = null, mats = [], tex = null, hooked = false, lastT = 0, opacity = 0;
  function makeTexture(TH) {
    var c = WIN.document.createElement('canvas'); c.width = 256; c.height = 128;
    var g = c.getContext('2d'), img = g.createImageData(256, 128), px = img.data;
    for (var y = 0; y < 128; y++) {
      var v = y / 127;                 /* 0 bottom .. 1 top (canvas y flipped later by flipY) */
      for (var x = 0; x < 256; x++) {
        var u = x / 256;
        var rays = 0.55 + 0.45 * Math.sin(u * 6.2832 * 23 + Math.sin(u * 6.2832 * 5) * 2.0);
        rays *= 0.7 + 0.3 * Math.sin(u * 6.2832 * 61 + 1.3);
        rays = 0.35 + 0.65 * rays * rays;
        var lower = Math.pow(1 - v, 1.6);             /* bright crisp lower edge */
        var fadeTop = 1 - smooth((v - 0.55) / 0.45);
        var edge = smooth(v / 0.06);
        var a = clamp((0.25 + 0.75 * lower) * fadeTop * edge * rays, 0, 1);
        var k = smooth(v / 0.85);
        var rC = 0.18 + (0.62 - 0.18) * k, gC = 0.98 + (0.42 - 0.98) * k, bC = 0.55 + (0.86 - 0.55) * k;
        if (v < 0.12) { gC = 1.0; rC = 0.25; }
        var o = (y * 256 + x) * 4;
        px[o] = rC * 255; px[o + 1] = gC * 255; px[o + 2] = bC * 255; px[o + 3] = a * 255;
      }
    }
    g.putImageData(img, 0, 0);
    var tx = new TH.CanvasTexture(c);
    tx.wrapS = TH.RepeatWrapping; tx.wrapT = TH.ClampToEdgeWrapping;
    tx.minFilter = TH.LinearFilter; tx.magFilter = TH.LinearFilter; tx.generateMipmaps = false;
    return tx;
  }
  function curtain(TH, R, y0, hgt, a0, a1, segs, phase, amp) {
    var rows = 5, pos = [], uv = [], idx = [];
    for (var i = 0; i <= segs; i++) {
      var f = i / segs, a = a0 + (a1 - a0) * f;
      var rr = R + Math.sin(f * 6.2832 * 1.5 + phase) * 5;
      for (var j = 0; j <= rows; j++) {
        var v = j / rows;
        var sway = Math.sin(f * 6.2832 * 2.2 + phase + v * 1.4) * amp * (0.4 + v);
        pos.push(Math.sin(a) * rr + Math.cos(a) * sway, y0 + v * hgt + Math.sin(f * 6.2832 * 1.2 + phase) * 3 * v, -Math.cos(a) * rr + Math.sin(a) * sway);
        uv.push(f * 3, v);
      }
    }
    for (i = 0; i < segs; i++) for (j = 0; j < rows; j++) {
      var p0 = i * (rows + 1) + j, p1 = p0 + rows + 1;
      idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
    }
    var geo = new TH.BufferGeometry();
    geo.setAttribute('position', new TH.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    var m = new TH.MeshBasicMaterial({ map: mats.length ? tex.clone() : tex, transparent: true, opacity: 0, blending: TH.AdditiveBlending, depthWrite: false, fog: false, side: TH.DoubleSide });
    mats.push(m);
    var mesh = new TH.Mesh(geo, m);
    mesh.frustumCulled = false; mesh.renderOrder = -5; mesh.matrixAutoUpdate = true;
    return mesh;
  }
  function buildAurora() {
    if (root) return true;
    THREE_ = WIN.THREE; if (!THREE_ || typeof scene === 'undefined' || !scene) return false;
    try {
      tex = makeTexture(THREE_);
      root = new THREE_.Group(); root.name = 'glx_aurora_362'; root.visible = false;
      /* northern arc: centred on -Z, sweeping ~150 degrees */
      root.add(curtain(THREE_, 70, 40, 30, -1.35, 1.35, 40, 0.4, 3.0));
      root.add(curtain(THREE_, 82, 46, 28, -1.05, 1.55, 40, 2.3, 3.6));
      scene.add(root);
      U.drawCalls = 2;
      return true;
    } catch (e) { ERR('aurora', e); return false; }
  }
  function nightFactor() {
    try {
      if (typeof daylight === 'number') return 1 - smooth((daylight - 0.04) / 0.5);
      if (typeof isNight !== 'undefined') return isNight ? 1 : 0;
    } catch (_) {}
    return 0;
  }
  function PYY() { try { return (typeof P !== 'undefined' && P) ? P.y : 0; } catch (_) { return 0; } }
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
    if (!root && !buildAurora()) return;
    U.auroraFrames++;
    var now = (WIN.performance && WIN.performance.now) ? WIN.performance.now() : Date.now();
    var dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0.016; if (dt < 0.004) dt = 0.016; lastT = now;
    var why = gate();
    var nf = U.nightPreview ? 1 : nightFactor();
    var target = why ? 0 : nf * 0.85;
    if (!why && !U.nightPreview) {
      try {
        if (typeof weather !== 'undefined' && weather) {
          var wt = weather.type;
          if (wt === 'heavy' || wt === 'thunder') target *= 0.3;
          else if (wt === 'light') target *= 0.75;
        }
      } catch (_) {}
    }
    opacity += (target - opacity) * Math.min(1, dt * 1.6);
    if (opacity < 0.004 && target === 0) opacity = 0;
    U.hideReason = why;
    if (opacity <= 0) {
      if (root.visible) root.visible = false;
      U.auroraVisible = 0; U.auroraOpacity = 0;
      return;
    }
    root.visible = true;
    var t = now / 1000;
    var pulse = 0.86 + 0.14 * Math.sin(t * 0.37) * Math.sin(t * 0.11 + 1.0);
    if (typeof P !== 'undefined' && P) { root.position.x = P.x; root.position.z = P.z; }
    root.position.y = PYY();
    if (tex) { tex.offset.x = (t * 0.012) % 1; }
    mats[0].opacity = opacity * pulse;
    if (mats[1]) { mats[1].opacity = opacity * pulse * 0.7; if (mats[1].map) mats[1].map.offset.x = (-t * 0.008) % 1; }
    U.auroraVisible = 1; U.auroraOpacity = +(opacity * pulse).toFixed(3);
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

  function tick() {
    U.ticks++;
    try {
      var st = false; try { st = typeof started !== 'undefined' && !!started; } catch (_) {}
      if (st && !wasStarted) sessionSeen++;
      wasStarted = st;
      hook();
      if (!ready() || !overworld()) return;
      var k = worldKey();
      if (world === lastWorld && U.worldKey === k) { U.walkChecks++; return; }
      lastWorld = world; U.worldKey = k;
      if (hasMarker()) { U.alreadyApplied++; return; }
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
      var dist = q.kind === 'broch' ? 16 : 13;
      var bx = q.x + dist * 0.7, bz = q.z + dist * 0.7;
      var g = groundTop(Math.floor(bx), Math.floor(bz));
      P.x = bx; P.z = bz; P.y = Math.max(g, q.y) + 2.2;
      var dx = q.x - P.x, dz = q.z - P.z, dy = (q.y + 2) - (P.y + 1.6);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      return { index: i, point: q, viewer: { x: P.x, y: P.y, z: P.z } };
    } catch (e) { ERR('teleport', e); return null; }
  }
  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    o.auroraMeshes = root ? root.children.length : 0;
    return JSON.parse(JSON.stringify(o));
  };
  U.teleportTo = teleportTo;
  U.setNightPreview = function (on) { U.nightPreview = on ? 1 : 0; return U.nightPreview; };
  U.tick = tick;

  setTimeout(tick, 1300);
  setInterval(tick, 1500);
})(typeof window !== 'undefined' ? window : this);
