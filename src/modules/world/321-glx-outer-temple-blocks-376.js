
/* GLX-OUTER-TEMPLE-BLOCKS-376: Outer Continent Mossy Stepped Temple and Terraced Aqueduct built from REAL 1x1x1 Glencraft world blocks.
   Monumental overgrown mossy stepped sanctuary on a lush green outer continent, with a terraced stone water aqueduct:
   - Five grand stepped tiers of aged stone bricks, mossy stone bricks, cobble and dark stone bricks with mossy overgrown ledges
   - Grand ceremonial stepped stairway (step 1) climbing every tier to the open-air upper sanctuary, mossy balustrades and glowrock braziers
   - Colonnaded peristyle walkways around the ground court and the lower and middle terraces, thick carved pillars, lintels and mossy capitals
   - Hollow vaulted inner chamber with arched east portal, stone-ribbed vault, flanking alcoves, inlaid floor and glowing sanctuary altar
   - Multi-arched mossy-stone aqueduct carrying spring water from a raised cistern onto the upper sanctuary terrace
   - Cascading side catch-basins down the temple flanks into the lower reflecting pool, crossed by a walkable stone bridge
   Lazy proximity stamping: the site is located once the world is ready, 0 blocks written until the player is within 140 blocks
   or teleportTo() is called. Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noOuterTemple376=1, window.__noOuterTemple376, localStorage.glen_nooutertemple376 === '1'. */
(function glxOuterTempleBlocks376(WIN) {
  'use strict';
  if (!WIN || WIN.__outerTemple376) return;

  var U = WIN.__outerTemple376 = {
    ver: 'outer-temple-blocks-376', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, crystalBlocks: 0, goldBlocks: 0, glowBlocks: 0, waterBlocks: 0, mossyBlocks: 0,
    aqueductCells: 0, stairCells: 0, columnCells: 0, stamped: 0, outsideCells: 0, chunksDirtied: 0,
    drawCalls: 0, lights: 0, rafLoops: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', facing: '', siteRadius: null, iceIn: null,
    roadCellsSkipped: 0, restored: 0, connectors: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 140, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).substring(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noOuterTemple376) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noOuterTemple376=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nooutertemple376') === '1') return true; } catch (_) {}
    return false;
  }
  function gv(name) {
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    try { return WIN[name]; } catch (_) { return undefined; }
  }

  var W = 320, H = 90, D = 320, SEA = 41, T = {}, world = null;
  function sync() {
    W = gv('W') || 320; H = gv('H') || 90; D = gv('D') || 320; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 41;
  }
  function ID(x, y, z) { return (x * H + y) * D + z; }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }

  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    try { var g = gv('getB'); if (typeof g === 'function') return g(x, y, z) || 0; } catch (_) {}
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; var ps = gv('placedSet'); return !!(ps && ps.has(ID(x, y, z))); } catch (_) { return false; }
  }

  var ORIG = new Map();
  var modified = 0, outsideN = 0, TOUCH = {};
  function rawWrite(x, y, z, v) {
    if (inStored(x, z)) {
      if (!world) return false;
      world[ID(x, y, z)] = v;
      try { var md = gv('markDirty'); if (typeof md === 'function') md(x, z); } catch (_) {}
      return true;
    }
    var ok = false;
    try { var sb = gv('setB'); if (typeof sb === 'function') { sb(x, y, z, v); ok = true; } } catch (_) {}
    try {
      var e = WIN.__c320;
      if (e && e.edits && e.edits.get(x + ',' + y + ',' + z) !== v) { e.edits.set(x + ',' + y + ',' + z, v); e.dirty = 1; ok = true; }
    } catch (_) {}
    if (ok) outsideN++;
    return ok;
  }
  function put(x, y, z, v) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 1 || y >= H - 1) return false;
    if (isPlaced(x, y, z)) return false;
    var k = x + ',' + y + ',' + z;
    var o = getv(x, y, z);
    if (!ORIG.has(k)) ORIG.set(k, o);
    if (o === v) return false;
    if (!rawWrite(x, y, z, v)) return false;
    modified++;
    TOUCH[Math.floor(x / 16) + ',' + Math.floor(z / 16)] = 1;
    return true;
  }
  function restoreAll() {
    var n = 0;
    ORIG.forEach(function (o, k) {
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (isPlaced(x, y, z)) return;
      if (getv(x, y, z) !== o) { rawWrite(x, y, z, o); n++; }
    });
    ORIG.clear();
    U.restored = n;
    return n;
  }

  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function hsh3(x, y, z, s) { var n = Math.sin(x * 127.1 + y * 269.5 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- native block palette (live ids) ---------- */
  var GRASS = 1, DIRT = 2, STONE = 3, WATER = 5, COBBLE = 12, SBRICK = 28, MBRICK = 29, DEEP = 133;
  var MOSS = 144, JUNI = 250, MOSSB = 401, DBRICK = 228, GOLD = 75, GLOW = 209, CRY = 245, WSTONE = 156;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    GRASS = T.GRASS !== undefined ? T.GRASS : 1;
    DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    STONE = T.STONE !== undefined ? T.STONE : 3;
    WATER = T.WATER !== undefined ? T.WATER : 5;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    SBRICK = 28; MBRICK = 29;
    DEEP = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133;
    MOSS = T.MOSS !== undefined ? T.MOSS : 144;
    JUNI = 250; MOSSB = T.MOSSBLK !== undefined ? T.MOSSBLK : 401;
    DBRICK = T.DSBRICK !== undefined ? T.DSBRICK : 228;
    GOLD = T.GOLDBLOCK !== undefined ? T.GOLDBLOCK : 75;
    GLOW = T.GLOWROCK !== undefined ? T.GLOWROCK : 209;
    CRY = T.CRYCYAN !== undefined ? T.CRYCYAN : 245;
    WSTONE = 156;
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, 238, 239, 178].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[WATER] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
  }

  function naturalTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || LIQ[b]) continue;
      return y;
    }
    return SEA;
  }
  function waterTop(x, z) {
    var t = naturalTop(x, z);
    var b = getv(x, t + 1, z);
    if (b && LIQ[b]) return true;
    var tb = getv(x, t, z);
    return !!(tb && LIQ[tb]);
  }

  /* ---------- site selection ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function' && W >= 600); } catch (_) { return false; } }
  function discScale() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.scale === 'function') { var s0 = dm.scale(); if (s0 > 0) return s0; } } catch (_) {}
    return ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2;
  }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale(); return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function discRadii() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.radii === 'function') { var r = dm.radii(); if (r && isFinite(r.iceIn) && isFinite(r.iceOut) && r.iceOut > r.iceIn) return r; } } catch (_) {}
    var s = discScale(); return { iceIn: 2140 * s, iceOut: 2380 * s, edge: 3080 * s };
  }
  function castles() {
    var out = [];
    try {
      var cs = gv('g9castles') || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({ k: String(c[0]), x: +c[1], z: +c[2] }); }
    } catch (_) {}
    try {
      var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null;
      if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({ k: 'black', x: +bc[1], z: +bc[2] });
    } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { var dm = WIN.__discMap364; if (discOn() && dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    try { var g = gv('g9spawn'); if (g && g.length >= 3) return [g[0], g[2]]; } catch (_) {}
    try { var P = gv('P'); if (P) return [P.x, P.z]; } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava'], ['__outerRealms371', 'isMonolith']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }
  function regionAt(x, z) { try { return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) { return ''; } }

  var CS = [], SP = null;
  var FOOTX = 38;         /* half width across local x */
  var FRONT = 56;         /* approach plaza reach (local +z) */
  var BACK = 64;          /* aqueduct and spring cistern reach (local -z) */
  var TOPREL = 27;        /* highest planned block rel y */
  function l2wSite(cx, cz, face, lx, lz) {
    if (face === 'n') return [cx + lx, cz + lz];
    if (face === 's') return [cx - lx, cz - lz];
    if (face === 'e') return [cx - lz, cz + lx];
    return [cx + lz, cz - lx];
  }
  function busyHits(cx, cz, face) {
    var n = 0, wet = 0, off = 0;
    for (var a = -FOOTX; a <= FOOTX; a += 3) for (var b = -BACK; b <= FRONT; b += 3) {
      var w = l2wSite(cx, cz, face, a, b), x = w[0], z = w[1];
      if (onRoad(x, z) || packBusy(x, z)) n++;
      if (waterTop(x, z)) wet++;
      if (U.mapMode === 'disc') {
        var rg = regionAt(x, z);
        if (rg && rg !== 'outer_continent') off++;
      }
    }
    return n + wet * 2 + off * 3;
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i].x, cz - CS[i].z); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function groundStats(cx, cz, face) {
    var vals = [];
    for (var a = -30; a <= 30; a += 6) for (var b = -56; b <= 50; b += 6) {
      var w = l2wSite(cx, cz, face, a, b);
      vals.push(naturalTop(w[0], w[1]));
    }
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    vals.sort(function (p, q) { return p - q; });
    return { rough: mx - mn, med: vals[Math.floor(vals.length / 2)], min: mn, max: mx };
  }
  function insideStoredFoot(cx, cz, face) {
    var corners = [[-FOOTX - 2, -BACK - 2], [FOOTX + 2, -BACK - 2], [-FOOTX - 2, FRONT + 2], [FOOTX + 2, FRONT + 2]];
    for (var i = 0; i < 4; i++) {
      var w = l2wSite(cx, cz, face, corners[i][0], corners[i][1]);
      if (!inStored(w[0], w[1])) return false;
    }
    return true;
  }

  /* lush outer continent centres in unscaled disc-local units (glx-disc-map-364 outerLand) */
  var OUTER_C = [[-40, -1580], [-1580, 180], [1560, -260], [180, 1620], [1280, 1080], [-1280, -1080], [1180, -1180], [-1100, 1200]];
  var FACE = 'n';
  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var cands = [];
    if (discOn()) {
      var c = discCenter(), s = discScale();
      U.mapMode = 'disc';
      U.iceIn = +discRadii().iceIn.toFixed(1);
      for (var d = 0; d < OUTER_C.length; d++) {
        for (var ox = -150; ox <= 150; ox += 15) for (var oz = -150; oz <= 150; oz += 15) {
          var cx = Math.round(c[0] + (OUTER_C[d][0] + ox) * s), cz = Math.round(c[1] + (OUTER_C[d][1] + oz) * s);
          cands.push({ x: cx, z: cz, face: 'n', pen: d * 0.3 + (Math.abs(ox) + Math.abs(oz)) * 0.01 });
        }
      }
    } else {
      U.mapMode = 'fallback';
      for (var gx = FOOTX + 3; gx <= W - FOOTX - 4; gx += 8) {
        for (var gz = BACK + 3; gz <= D - FRONT - 4; gz += 8) cands.push({ x: gx, z: gz, face: 'n', pen: 0 });
      }
    }
    var best = null, bestScore = Infinity;
    for (var i = 0; i < cands.length; i++) {
      var cd = cands[i];
      if (U.mapMode !== 'disc' && !insideStoredFoot(cd.x, cd.z, cd.face)) continue;
      if (spawnDist(cd.x, cd.z) < 40 + FRONT) continue;
      if (clearOfCastles(cd.x, cd.z) < 36 + FRONT) continue;
      if (U.mapMode === 'disc') {
        var reg = regionAt(cd.x, cd.z);
        if (reg !== 'outer_continent') continue;
      }
      if (busyHits(cd.x, cd.z, cd.face) > 0) continue;
      var gs = groundStats(cd.x, cd.z, cd.face);
      if (gs.med + TOPREL > 88) continue;
      var score;
      if (U.mapMode === 'disc') score = cd.pen + gs.rough * 2.2 - Math.min(gs.med, 60) * 0.35;
      else score = gs.rough * 4 - gs.med * 2.5;
      if (score < bestScore) { bestScore = score; best = cd; }
    }
    if (!best) {
      /* relaxed: keep region and clearance, allow some roughness */
      for (var j = 0; j < cands.length; j++) {
        var c2 = cands[j];
        if (U.mapMode !== 'disc' && !insideStoredFoot(c2.x, c2.z, c2.face)) continue;
        if (spawnDist(c2.x, c2.z) < 40 + 20) continue;
        if (clearOfCastles(c2.x, c2.z) < 36 + 20) continue;
        if (U.mapMode === 'disc' && regionAt(c2.x, c2.z) !== 'outer_continent') continue;
        var g2 = groundStats(c2.x, c2.z, c2.face);
        var sc2 = g2.rough * 3 + (U.mapMode === 'disc' ? busyHits(c2.x, c2.z, c2.face) * 5 : 0);
        if (sc2 < bestScore) { bestScore = sc2; best = c2; }
      }
      U.placementMode = 'target_relaxed';
    } else U.placementMode = U.mapMode === 'disc' ? 'outer_continent_lush' : 'high_ground_fallback';
    if (!best) best = { x: Math.round(W / 2), z: Math.round(D / 2), face: 'n' };
    FACE = best.face;
    U.facing = FACE;
    if (U.mapMode === 'disc') {
      U.region = regionAt(best.x, best.z);
      var cc0 = discCenter();
      U.siteRadius = +Math.hypot(best.x - cc0[0], best.z - cc0[1]).toFixed(1);
    } else U.region = 'high_ground';
    U.minSpawnDist = +spawnDist(best.x, best.z).toFixed(1);
    var cc = clearOfCastles(best.x, best.z);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return [best.x, best.z];
  }
  function l2w(lx, lz) { return l2wSite(CX, CZ, FACE, lx, lz); }

  /* ---------- blueprint ---------- */
  var PLAN = new Map();
  var KIND = new Map();
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function solidP(x, y, z) { var v = PLAN.get(lk(x, y, z)); return v !== undefined && v !== 0; }

  /* tier table: top block rel y and half-width */
  var TOPY = [0, 4, 8, 12, 16, 20];
  var HALF = [30, 24, 19, 14, 10, 6];
  var NT = 5;

  function masonry(x, y, z, face) {
    /* aged dressed stone in broad patches: stone brick field, mossy clusters, cobble and dark bands */
    var n = hsh3(Math.floor(x / 3), Math.floor(y / 2), Math.floor(z / 3), 3);
    var m = hsh3(x, y, z, 7);
    if (face && (y % 5 === 4)) return m < 0.6 ? DBRICK : MBRICK;
    if (!face) return n < 0.22 ? MBRICK : SBRICK;
    if (n < 0.30) return m < 0.25 ? MOSSB : MBRICK;
    if (n < 0.78) return m < 0.12 ? MBRICK : SBRICK;
    if (n < 0.90) return COBBLE;
    return m < 0.5 ? DBRICK : SBRICK;
  }
  function paving(x, z, y) {
    var n = hsh3(Math.floor(x / 3), y, Math.floor(z / 3), 11);
    if (n < 0.28) return MBRICK;
    if (n < 0.80) return SBRICK;
    if (n < 0.92) return COBBLE;
    return MBRICK;
  }
  function growth(x, z, s) {
    var n = hsh(x, z, s);
    if (n < 0.5) return MOSSB;
    if (n < 0.82) return MOSS;
    return JUNI;
  }

  function tierOf(x, z) {
    var m = Math.max(Math.abs(x), Math.abs(z));
    for (var t = NT; t >= 1; t--) if (m <= HALF[t]) return t;
    return 0;
  }

  /* ground court and plaza paving */
  function buildGround() {
    for (var x = -34; x <= 34; x++) for (var z = -34; z <= 54; z++) {
      var m = Math.max(Math.abs(x), Math.abs(z));
      var inCourt = (Math.abs(x) <= 31 && z >= -31 && z <= 29) || (Math.abs(x) <= 16 && z >= 43 && z <= 53);
      if (!inCourt) continue;
      var border = (Math.abs(x) >= 30 && z <= 29) || z === -31 || (z >= 43 && (Math.abs(x) >= 15 || z === 53));
      if (m <= HALF[1] && Math.abs(z) <= HALF[1] && Math.abs(x) <= HALF[1]) {
        /* pyramid footprint: base course */
      }
      P(x, 0, z, border ? MBRICK : paving(x, z, 0), 'court');
    }
    /* approach plaza edge kerbs and mossy border */
    /* plaza marker posts with braziers at the entrance */
    [[-14, 51], [14, 51]].forEach(function (p) {
      P(p[0], 1, p[1], MBRICK, 'post'); P(p[0], 2, p[1], SBRICK, 'post'); P(p[0], 3, p[1], GOLD, 'brazier'); P(p[0], 4, p[1], GLOW, 'brazier');
    });
  }

  /* lower reflecting pool and walkable stone bridge */
  function buildPool() {
    for (var x = -20; x <= 20; x++) for (var z = 30; z <= 42; z++) {
      var edge = Math.abs(x) === 20 || z === 30 || z === 42;
      if (edge) { P(x, 0, z, (hsh(x, z, 5) < 0.5) ? MBRICK : SBRICK, 'pool_rim'); P(x, -1, z, COBBLE, 'pool_rim'); continue; }
      P(x, 0, z, 0, 'air');
      P(x, -1, z, WATER, 'water');
      P(x, -2, z, ((x + z) % 4 === 0) ? MBRICK : DBRICK, 'pool_floor');
    }
    /* moss on rim corners */
    [[-20, 30], [20, 30], [-20, 42], [20, 42], [-12, 42], [12, 42]].forEach(function (p) { P(p[0], 1, p[1], MOSSB, 'growth'); });
    /* bridge deck x -2..2 at rel 1, parapets at x -3 and 3 */
    for (var z4 = 30; z4 <= 42; z4++) {
      for (var x4 = -2; x4 <= 2; x4++) {
        P(x4, 1, z4, (x4 === 0 && z4 % 3 === 0) ? MBRICK : paving(x4, z4, 1), 'bridge');
        P(x4, 0, z4, SBRICK, 'bridge');
        if (Math.abs(x4) <= 1 && z4 > 30 && z4 < 42) { P(x4, -1, z4, 0, 'air'); }
      }
      for (var s = -1; s <= 1; s += 2) {
        var px = 3 * s;
        P(px, 0, z4, MBRICK, 'bridge');
        P(px, 1, z4, MBRICK, 'bridge');
        P(px, 2, z4, (z4 % 3 === 0) ? SBRICK : MBRICK, 'parapet');
      }
      /* bridge piers down into the pool bed */
      if (z4 === 33 || z4 === 37) for (var x5 = -2; x5 <= 2; x5++) P(x5, -1, z4, COBBLE, 'pier');
    }
    /* braziers at bridge ends */
    [[-3, 30], [3, 30], [-3, 42], [3, 42]].forEach(function (p) { P(p[0], 3, p[1], GOLD, 'brazier'); P(p[0], 4, p[1], GLOW, 'brazier'); });
  }

  /* stepped pyramid body */
  function buildPyramid() {
    for (var t = 1; t <= NT; t++) {
      var h = HALF[t], top = TOPY[t];
      for (var x = -h; x <= h; x++) for (var z = -h; z <= h; z++) {
        var m = Math.max(Math.abs(x), Math.abs(z));
        var inner = t < NT ? HALF[t + 1] : -1;
        for (var y = 1; y <= top; y++) {
          var face = (m === h) || y === top;
          P(x, y, z, masonry(x, y, z, m === h), 'tier' + t);
        }
        /* terrace paving on the exposed ledge */
        if (m > inner) P(x, top, z, paving(x, z, top), 'terrace' + t);
        /* overgrown moss ledges along the outer lip, clustered */
        if (m === h && t < NT && !(z > 0 && Math.abs(x) <= 7)) {
          var g = hsh(x, z, 20 + t);
          if (g < 0.30) P(x, top + 1, z, growth(x, z, t), 'growth');
          else if (g < 0.36) { P(x, top + 1, z, MOSSB, 'growth'); }
        }
        /* hanging moss down the face under ledge growth */
        if (m === h) {
          var g2 = hsh(x * 1.3, z * 0.7, 40 + t);
          if (g2 < 0.16) P(x, top, z, MOSSB, 'growth');
        }
      }
    }
    /* corner pilasters on each tier for a carved silhouette */
    for (var t2 = 1; t2 <= NT; t2++) {
      var h2 = HALF[t2], tp = TOPY[t2], base = t2 === 1 ? 1 : TOPY[t2 - 1] + 1;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
        var cx = c[0] * h2, cz = c[1] * h2;
        for (var y2 = base; y2 <= tp; y2++) P(cx, y2, cz, (y2 === tp) ? SBRICK : DBRICK, 'pilaster');
        P(cx, tp + 1, cz, MBRICK, 'pilaster');
        if (t2 >= 3) { P(cx, tp + 2, cz, GOLD, 'brazier'); P(cx, tp + 3, cz, GLOW, 'brazier'); }
      });
    }
  }

  /* grand ceremonial front stairway, central, step 1 */
  var STAIR = [];
  function buildStairs() {
    STAIR = [];
    /* ground to tier 1: steps at z 25..28 */
    for (var s = 1; s <= 4; s++) {
      var z = HALF[1] + (5 - s);
      for (var x = -3; x <= 3; x++) {
        for (var y = 1; y <= s; y++) P(x, y, z, y === s ? ((x === 0) ? MBRICK : paving(x, z, y)) : masonry(x, y, z, false), 'stair');
        STAIR.push([x, s, z]);
      }
      for (var sd = -1; sd <= 1; sd += 2) {
        /* mossy balustrade cheek beside the stair foot */
        if (s <= 2) P(4 * sd, s + 1, z, MBRICK, 'balustrade');
      }
    }
    /* tier k to tier k+1 */
    for (var k = 1; k < NT; k++) {
      var nf = HALF[k + 1], base = TOPY[k];
      for (var s2 = 1; s2 <= 4; s2++) {
        var zz = nf + (5 - s2), top = base + s2;
        for (var x2 = -3; x2 <= 3; x2++) {
          for (var y3 = base + 1; y3 <= top; y3++) P(x2, y3, zz, y3 === top ? ((x2 === 0) ? MBRICK : paving(x2, zz, y3)) : masonry(x2, y3, zz, false), 'stair');
          STAIR.push([x2, top, zz]);
        }
        for (var sd2 = -1; sd2 <= 1; sd2 += 2) {
          /* keep the terrace exits beside each flight open */
        }
      }
    }
    /* braziers flanking the stair foot and each flight head */
    [[-5, 28], [5, 28]].forEach(function (p) {
      P(p[0], 1, p[1], MBRICK, 'post'); P(p[0], 2, p[1], GOLD, 'brazier'); P(p[0], 3, p[1], GLOW, 'brazier');
    });
    for (var k2 = 1; k2 <= NT; k2++) {
      var zf = HALF[k2], yt = TOPY[k2];
      if (k2 === NT) continue;
      [[-7, zf], [7, zf]].forEach(function (p) {
        if (Math.abs(p[0]) > HALF[k2]) return;
        P(p[0], yt + 1, p[1], MBRICK, 'post'); P(p[0], yt + 2, p[1], GOLD, 'brazier'); P(p[0], yt + 3, p[1], GLOW, 'brazier');
      });
    }
  }

  /* colonnades: ground peristyle court and terrace peristyles on tiers 1 and 2 */
  function colonnadeRing(ring, y0, height, step, skip, thick) {
    var pts = [];
    for (var a = -ring; a <= ring; a += step) {
      pts.push([a, -ring]); pts.push([a, ring]);
      if (Math.abs(a) !== ring) { pts.push([-ring, a]); pts.push([ring, a]); }
    }
    var placed = [];
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], z = pts[i][1];
      if (skip && skip(x, z)) continue;
      placed.push([x, z]);
      var cells = [[0, 0]];
      if (thick) {
        /* 2x2 carved pillar, thickened outward so the walkway stays clear */
        var ox = Math.abs(x) === ring ? (x > 0 ? 1 : -1) : 0;
        var oz = Math.abs(z) === ring ? (z > 0 ? 1 : -1) : 0;
        if (ox && oz) cells = [[0, 0], [ox, 0], [0, oz], [ox, oz]];
        else if (ox) cells = [[0, 0], [ox, 0]];
        else cells = [[0, 0], [0, oz]];
      }
      for (var c = 0; c < cells.length; c++) {
        var px = x + cells[c][0], pz = z + cells[c][1];
        P(px, y0, pz, DBRICK, 'column');
        for (var y = y0 + 1; y < y0 + height - 1; y++) P(px, y, pz, (y === y0 + 2 && hsh(px, pz, 4) < 0.35) ? MBRICK : SBRICK, 'column');
        P(px, y0 + height - 1, pz, MBRICK, 'capital');
        P(px, y0 + height, pz, SBRICK, 'capital');
      }
    }
    /* continuous lintel beam resting directly on the capitals */
    var ly = y0 + height;
    for (var j = 0; j < placed.length; j++) {
      var p = placed[j];
      var dirs = [[1, 0], [0, 1]];
      for (var d = 0; d < 2; d++) {
        var nx = p[0] + dirs[d][0] * step, nz = p[1] + dirs[d][1] * step;
        var ok = placed.some(function (q) { return q[0] === nx && q[1] === nz; });
        if (!ok) continue;
        var onRing = true;
        for (var sgm = 1; sgm < step; sgm++) {
          var mx = p[0] + dirs[d][0] * sgm, mz = p[1] + dirs[d][1] * sgm;
          if (Math.max(Math.abs(mx), Math.abs(mz)) !== ring) onRing = false;
        }
        if (!onRing) continue;
        for (var s2 = 1; s2 < step; s2++) {
          var lx = p[0] + dirs[d][0] * s2, lz = p[1] + dirs[d][1] * s2;
          P(lx, ly, lz, SBRICK, 'lintel');
          if (hsh(lx, lz, 13) < 0.16) P(lx, ly + 2, lz, growth(lx, lz, 3), 'growth');
        }
      }
    }
    return placed.length;
  }
  function buildColonnades() {
    /* ground peristyle: thick pillars on ring 28, open toward the bridge, the east portal and the aqueduct */
    colonnadeRing(28, 1, 7, 7, function (x, z) {
      if (z >= 26 && Math.abs(x) <= 7) return true;
      if (x >= 26 && Math.abs(z) <= 4) return true;
      if (z <= -26 && Math.abs(x) <= 4) return true;
      return false;
    }, true);
    /* tier 1 terrace peristyle */
    colonnadeRing(23, TOPY[1] + 1, 4, 6, function (x, z) {
      if (z >= 20 && Math.abs(x) <= 5) return true;
      return false;
    }, false);
    /* tier 2 terrace peristyle */
    colonnadeRing(18, TOPY[2] + 1, 4, 6, function (x, z) {
      if (z >= 15 && Math.abs(x) <= 5) return true;
      return false;
    }, false);
  }

  /* hollow vaulted inner chamber, entered from the east ground portal */
  function buildChamber() {
    /* chamber void */
    for (var x = -6; x <= 6; x++) for (var z = -6; z <= 6; z++) {
      var e = Math.max(Math.abs(x), Math.abs(z));
      var ceil = 11 - Math.floor(e / 2);       /* vault rises toward the centre */
      for (var y = 1; y < ceil; y++) P(x, y, z, 0, 'air');
      /* vault shell */
      var rib = (x === 0 || z === 0 || Math.abs(x) === Math.abs(z) || e === 6);
      P(x, ceil, z, rib ? DBRICK : (hsh(x, z, 17) < 0.4 ? MBRICK : SBRICK), 'vault');
      if (rib && ceil + 1 <= 14) P(x, ceil + 1, z, DBRICK, 'rib');
      /* floor inlay */
      var f = paving(x, z, 0);
      var r = Math.max(Math.abs(x), Math.abs(z));
      if (r === 5) f = GOLD;
      else if (r === 3) f = MOSSB;
      else if ((x === 0 || z === 0) && r <= 5) f = MBRICK;
      P(x, 0, z, f, 'floor');
    }
    /* flanking alcoves north and south */
    for (var s = -1; s <= 1; s += 2) {
      for (var x2 = -2; x2 <= 2; x2++) for (var z2 = 7; z2 <= 8; z2++) {
        for (var y2 = 1; y2 <= 4; y2++) P(x2, y2, z2 * s, 0, 'air');
        P(x2, 5, z2 * s, DBRICK, 'vault');
      }
      /* alcove shrine: glowrock niche */
      P(0, 1, 8 * s, DBRICK, 'alcove'); P(0, 2, 8 * s, GLOW, 'alcove');
      P(-2, 1, 8 * s, MBRICK, 'alcove'); P(2, 1, 8 * s, MBRICK, 'alcove');
    }
    /* central sanctuary altar */
    for (var x3 = -1; x3 <= 1; x3++) for (var z3 = -1; z3 <= 1; z3++) P(x3, 1, z3, DBRICK, 'dais');
    P(0, 1, 0, GOLD, 'altar');
    P(0, 2, 0, GLOW, 'altar');
    P(0, 3, 0, CRY, 'altar');
    P(0, 4, 0, GLOW, 'altar');
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { P(c[0], 2, c[1], GOLD, 'altar'); P(c[0], 3, c[1], CRY, 'altar'); });
    /* glow inlay at floor centre ring */
    [[-2, 0], [2, 0], [0, -2], [0, 2]].forEach(function (c) { P(c[0], 0, c[1], GLOW, 'floor'); });

    /* east entrance tunnel and grand arched portal */
    for (var x4 = 7; x4 <= 26; x4++) for (var z4 = -2; z4 <= 2; z4++) {
      var top = Math.abs(z4) === 2 ? 5 : 6;
      for (var y4 = 1; y4 <= top; y4++) P(x4, y4, z4, 0, 'air');
      P(x4, 0, z4, (z4 === 0) ? MBRICK : paving(x4, z4, 0), 'tunnel');
    }
    /* portal frame on the east face */
    for (var z5 = -3; z5 <= 3; z5++) {
      if (Math.abs(z5) <= 2) continue;
      for (var y5 = 1; y5 <= 6; y5++) P(24, y5, z5, y5 === 6 ? SBRICK : DBRICK, 'portal');
      P(25, 1, z5, MBRICK, 'portal'); P(25, 2, z5, MBRICK, 'portal');
    }
    /* stepped arch over the portal mouth */
    for (var y6 = 6; y6 <= 7; y6++) for (var z6 = -2; z6 <= 2; z6++) {
      if (y6 === 6 && Math.abs(z6) < 2) continue;
      P(24, y6, z6, DBRICK, 'portal');
    }
    P(24, 8, 0, GOLD, 'portal');
    /* portal braziers */
    [[25, -4], [25, 4]].forEach(function (p) { P(p[0], 1, p[1], MBRICK, 'post'); P(p[0], 2, p[1], GOLD, 'brazier'); P(p[0], 3, p[1], GLOW, 'brazier'); });
    /* tunnel wall dressing: mossy jambs */
    for (var x7 = 8; x7 <= 23; x7 += 3) { P(x7, 1, -3, MBRICK, 'tunnel'); }
  }

  /* upper sanctuary crown */
  function buildCrown() {
    var yt = TOPY[NT];
    /* parapet around the crown edge with openings */
    for (var x = -6; x <= 6; x++) for (var z = -6; z <= 6; z++) {
      var m = Math.max(Math.abs(x), Math.abs(z));
      if (m !== 6) continue;
      if (z === 6 && Math.abs(x) <= 4) continue;          /* stair arrival */
      if (z === -6 && Math.abs(x) <= 1) continue;         /* aqueduct inlet */
      if (Math.abs(x) === 6 && z <= -3 && z >= -5) continue; /* side spillways */
      P(x, yt + 1, z, ((x + z) % 3 === 0) ? SBRICK : MBRICK, 'parapet');
      if (hsh(x, z, 31) < 0.25) P(x, yt + 2, z, MOSSB, 'growth');
    }
    /* corner shrine pillars */
    [[-4, -4], [4, -4], [-4, 4], [4, 4]].forEach(function (c) {
      for (var y = yt + 1; y <= yt + 5; y++) P(c[0], y, c[1], (y === yt + 5) ? SBRICK : (y % 2 ? MBRICK : SBRICK), 'shrine');
      P(c[0], yt + 6, c[1], GOLD, 'brazier');
      P(c[0], yt + 7, c[1], GLOW, 'brazier');
    });
    /* lintels linking shrine pillars, open sky above centre */
    for (var a = -3; a <= 3; a++) {
      P(a, yt + 5, -4, SBRICK, 'shrine'); P(a, yt + 5, 4, SBRICK, 'shrine');
      P(-4, yt + 5, a, SBRICK, 'shrine'); P(4, yt + 5, a, SBRICK, 'shrine');
    }
    /* crown altar */
    for (var x2 = -1; x2 <= 1; x2++) for (var z2 = -1; z2 <= 1; z2++) P(x2, yt + 1, z2, DBRICK, 'dais');
    P(0, yt + 2, 0, GOLD, 'altar'); P(0, yt + 3, 0, CRY, 'altar'); P(0, yt + 4, 0, GLOW, 'altar');
    /* floor inlay */
    for (var x3 = -5; x3 <= 5; x3++) for (var z3 = -5; z3 <= 5; z3++) {
      var r = Math.max(Math.abs(x3), Math.abs(z3));
      if (r === 5 && !(z3 === -5 && Math.abs(x3) <= 1)) P(x3, yt, z3, MBRICK, 'crown');
      if (r === 2) P(x3, yt, z3, (x3 + z3) % 2 ? GOLD : MBRICK, 'crown');
    }
  }

  /* terraced aqueduct from the raised spring cistern to the crown */
  function buildAqueduct() {
    var floor = 22;           /* channel floor rel */
    var z0 = -7, z1 = -52;
    /* channel */
    for (var z = z1; z <= z0; z++) {
      for (var x = -1; x <= 1; x++) {
        P(x, floor, z, (z % 4 === 0) ? MBRICK : SBRICK, 'aqueduct');
        P(x, floor + 1, z, WATER, 'water');
        P(x, floor + 2, z, 0, 'air');
      }
      for (var s = -1; s <= 1; s += 2) {
        P(2 * s, floor, z, MBRICK, 'aqueduct');
        P(2 * s, floor + 1, z, (z % 5 === 0) ? SBRICK : MBRICK, 'aqueduct');
        P(2 * s, floor + 2, z, (z % 5 === 0) ? MOSSB : ((z % 3 === 0) ? MBRICK : SBRICK), 'aqueduct');
        if (hsh(s, z, 23) < 0.18) P(2 * s, floor + 3, z, growth(s, z, 5), 'growth');
      }
    }
    /* piers and arches: piers every 8 */
    var piers = [];
    for (var zp = -10; zp >= -50; zp -= 8) piers.push(zp);
    for (var i = 0; i < piers.length; i++) {
      var pz = piers[i];
      for (var dz = 0; dz <= 1; dz++) for (var x2 = -3; x2 <= 3; x2++) {
        for (var y = 0; y <= floor - 1; y++) {
          var b = masonry(x2, y, pz + dz, Math.abs(x2) === 3);
          if (y % 6 === 5) b = DBRICK;
          P(x2, y, pz + dz, b, 'pier');
        }
      }
      /* pier buttress feet */
      for (var s2 = -1; s2 <= 1; s2 += 2) for (var y2 = 0; y2 <= 2; y2++) P(4 * s2, y2, pz, COBBLE, 'pier');
    }
    /* spans between piers: arcade with stepped arch ring, supporting the channel */
    for (var j = 0; j < piers.length - 1; j++) {
      var a0 = piers[j] - 6, a1 = piers[j] - 1; /* open span z from pier+2 to next pier-1 */
      a0 = piers[j + 1] + 2; a1 = piers[j] - 1;
      var mid = (a0 + a1) / 2;
      for (var zz = a0; zz <= a1; zz++) {
        var dmid = Math.abs(zz - mid);
        /* arch soffit height: higher in the middle */
        var soffit = 15 + (dmid < 1.2 ? 2 : (dmid < 2.4 ? 1 : 0));
        for (var x3 = -2; x3 <= 2; x3++) {
          for (var y3 = soffit; y3 <= floor - 1; y3++) P(x3, y3, zz, (y3 === soffit) ? DBRICK : masonry(x3, y3, zz, false), 'arch');
          for (var y4 = 1; y4 < soffit; y4++) P(x3, y4, zz, 0, 'air');
        }
        for (var s3 = -1; s3 <= 1; s3 += 2) {
          for (var y5 = soffit; y5 <= floor - 1; y5++) P(3 * s3, y5, zz, y5 === soffit ? DBRICK : masonry(3 * s3, y5, zz, true), 'arch');
        }
      }
    }
    /* where the aqueduct crosses the pyramid back, carry it on the tiers: fill under channel down to tier tops is already solid from pyramid; ensure channel reaches crown */
    /* inlet: channel continues onto crown back to z -6..-5, water spills into crown basin */
    for (var z2 = -6; z2 <= -5; z2++) {
      for (var x4 = -1; x4 <= 1; x4++) { P(x4, floor, z2, SBRICK, 'aqueduct'); P(x4, floor + 1, z2, WATER, 'water'); }
      P(-2, floor + 1, z2, MBRICK, 'aqueduct'); P(2, floor + 1, z2, MBRICK, 'aqueduct');
      P(-2, floor + 2, z2, MBRICK, 'aqueduct'); P(2, floor + 2, z2, MBRICK, 'aqueduct');
    }
    /* crown receiving basin at the back of the sanctuary, sunk so water sits below the deck? keep deck level: basin walls */
    /* spill from channel end: water drops at z -5 from rel 23 down to basin */

    /* spring cistern at the head */
    for (var x5 = -6; x5 <= 6; x5++) for (var z3 = -60; z3 <= -53; z3++) {
      var edge = Math.abs(x5) === 6 || z3 === -60 || z3 === -53;
      for (var y6 = 0; y6 <= floor; y6++) P(x5, y6, z3, y6 === floor ? (edge ? MBRICK : SBRICK) : masonry(x5, y6, z3, edge), 'cistern');
      if (!edge && !(z3 === -53 && Math.abs(x5) <= 1)) {
        P(x5, floor, z3, DBRICK, 'cistern');
        P(x5, floor + 1, z3, WATER, 'water');
      }
      if (edge) { P(x5, floor + 1, z3, MBRICK, 'cistern'); P(x5, floor + 2, z3, (x5 + z3) % 2 ? SBRICK : MBRICK, 'cistern'); }
    }
    /* open the cistern mouth into the channel */
    for (var x6 = -1; x6 <= 1; x6++) { P(x6, floor + 1, -53, WATER, 'water'); P(x6, floor + 2, -53, 0, 'air'); P(x6, floor, -53, SBRICK, 'aqueduct'); }
    /* cistern corner posts with glow */
    [[-6, -60], [6, -60], [-6, -53], [6, -53]].forEach(function (p) { P(p[0], floor + 3, p[1], GOLD, 'brazier'); P(p[0], floor + 4, p[1], GLOW, 'brazier'); });
    /* spring source: cyan crystal and glowrock at the cistern back */
    P(0, floor + 1, -59, CRY, 'spring'); P(0, floor + 2, -59, GLOW, 'spring');
    P(-1, floor + 1, -59, GOLD, 'spring'); P(1, floor + 1, -59, GOLD, 'spring');
  }

  /* cascading basins down the east and west flanks, feeding the lower reflecting pool */
  function buildCascades() {
    /* crown basin behind altar is the channel itself; spill sideways from crown sides */
    for (var s = -1; s <= 1; s += 2) {
      /* spill notches on crown sides */
      for (var z = -5; z <= -3; z++) {
        P(6 * s, TOPY[5] + 1, z, WATER, 'water');
      }
      /* for each lower tier, a catch basin on the side terrace near the back, and a fall from the tier above */
      for (var t = 4; t >= 1; t--) {
        var yt = TOPY[t];
        var outer = HALF[t], inner = HALF[t + 1];
        var bx0 = inner + 1, bx1 = outer - 1;
        if (bx1 < bx0) bx1 = bx0;
        /* basin footprint on this terrace: x from bx0..bx1, z -6..-3 */
        for (var xx = bx0; xx <= bx1; xx++) for (var zz = -6; zz <= -3; zz++) {
          var ex = xx * s;
          var rim = (zz === -6 || zz === -3 || xx === bx0 || xx === bx1);
          if (rim) { P(ex, yt + 1, zz, MBRICK, 'basin'); }
          else {
            P(ex, yt, zz, DBRICK, 'basin');
            P(ex, yt + 1, zz, WATER, 'water');
          }
        }
        /* waterfall from the tier above down the face at the inner edge */
        var faceX = inner * s;
        for (var zz2 = -5; zz2 <= -4; zz2++) {
          for (var y = yt + 2; y <= TOPY[t + 1]; y++) P(faceX, y, zz2, WATER, 'water');
        }
      }
      /* from tier 1 basin down to ground channel */
      for (var zz3 = -5; zz3 <= -4; zz3++) {
        for (var y2 = 1; y2 <= TOPY[1]; y2++) P((HALF[1] + 1) * s, y2, zz3, WATER, 'water');
      }
      /* ground channel running forward along the side court into the reflecting pool */
      var gx = (HALF[1] + 3) * s; /* x = 27 */
      for (var zg = -5; zg <= 34; zg++) {
        P(gx, 0, zg, DBRICK, 'channel');
        P(gx, 1, zg, WATER, 'water');
        P((gx + s), 1, zg, MBRICK, 'channel');
        P((gx - s), 1, zg, MBRICK, 'channel');
        P(gx, 0, zg, DBRICK, 'channel');
      }
      /* turn inward into the reflecting pool at z 34 */
      var xA = Math.min(gx, 16 * s), xB = Math.max(gx, 16 * s);
      for (var xi = 16; xi <= 27; xi++) {
        var xw = xi * s;
        P(xw, 0, 34, DBRICK, 'channel');
        P(xw, 1, 34, WATER, 'water');
        P(xw, 1, 33, MBRICK, 'channel');
        P(xw, 1, 35, MBRICK, 'channel');
      }
      /* open the pool rim where the channel enters */
      P(16 * s, 0, 34, WATER, 'water');
    }
    /* mossy spillway lips */
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map();
    buildGround();
    buildPyramid();
    buildStairs();
    buildColonnades();
    buildChamber();
    buildCrown();
    buildPool();
    buildAqueduct();
    buildCascades();
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, FY = 44, SITE = null, seenWorld = null;
  function medianGround() {
    var vals = [];
    for (var a = -30; a <= 30; a += 6) for (var b = -56; b <= 50; b += 6) {
      var w = l2w(a, b);
      vals.push(naturalTop(w[0], w[1]));
    }
    vals.sort(function (p, q) { return p - q; });
    return vals[Math.floor(vals.length / 2)];
  }

  function connectPlan() {
    var solid = new Map();
    PLAN.forEach(function (b, k) { if (b) solid.set(k, b); });
    var conn = new Set(), qq = [];
    solid.forEach(function (b, k) { if (+k.split(',')[1] <= 0) { conn.add(k); qq.push(k); } });
    var D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    function flood() {
      while (qq.length) {
        var p = qq.pop().split(','), x = +p[0], y = +p[1], z = +p[2];
        for (var i = 0; i < 6; i++) {
          var nk = (x + D6[i][0]) + ',' + (y + D6[i][1]) + ',' + (z + D6[i][2]);
          if (solid.has(nk) && !conn.has(nk)) { conn.add(nk); qq.push(nk); }
        }
      }
    }
    flood();
    var fixed = 0;
    for (var guard = 0; guard < 6; guard++) {
      var loose = [];
      solid.forEach(function (b, k) { if (!conn.has(k)) loose.push(k); });
      if (!loose.length) break;
      for (var j = 0; j < loose.length; j++) {
        var p2 = loose[j].split(','), x2 = +p2[0], y2 = +p2[1], z2 = +p2[2];
        var done = false;
        for (var ddx = -1; ddx <= 1 && !done; ddx++) for (var ddy = -1; ddy <= 1 && !done; ddy++) for (var ddz = -1; ddz <= 1 && !done; ddz++) {
          if (!ddx && !ddy && !ddz) continue;
          if (!conn.has((x2 + ddx) + ',' + (y2 + ddy) + ',' + (z2 + ddz))) continue;
          var mids = [];
          if (ddx) mids.push([x2 + ddx, y2, z2]);
          if (ddy) mids.push([x2, y2 + ddy, z2]);
          if (ddz) mids.push([x2, y2, z2 + ddz]);
          for (var mi = 0; mi < mids.length && !done; mi++) {
            var m = mids[mi], mk = lk(m[0], m[1], m[2]);
            if (solid.has(mk) || PLAN.get(mk) === 0) continue;
            P(m[0], m[1], m[2], solid.get(loose[j]) === WATER ? MBRICK : solid.get(loose[j]), 'link');
            solid.set(mk, solid.get(loose[j]));
            done = true; fixed++;
          }
        }
        if (!done) {
          for (var yy = y2 - 1; yy >= -8; yy--) {
            var dk = lk(x2, yy, z2);
            if (conn.has(dk) || yy <= 0) break;
            if (!solid.has(dk) && PLAN.get(dk) !== 0) { P(x2, yy, z2, MBRICK, 'link'); solid.set(dk, MBRICK); fixed++; }
          }
        }
      }
      conn = new Set(); qq = [];
      solid.forEach(function (b, k) { if (+k.split(',')[1] <= 0) { conn.add(k); qq.push(k); } });
      flood();
    }
    U.connectors = fixed;
  }

  var ROADSKIP = 0;
  function planTopRel() {
    var m = 0;
    PLAN.forEach(function (b, k) { if (b) { var y = +k.split(',')[1]; if (y > m) m = y; } });
    return m;
  }
  function place() {
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    FY = medianGround();
    buildPlan();
    var top = planTopRel();
    if (FY + top > 88) FY = 88 - top;
    if (FY < 8) FY = 8;
    connectPlan();
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); var ck = p[0] + ',' + p[2]; (cols[ck] = cols[ck] || []).push([+p[1], b, KIND.get(k) || '']); });
    var blockCount = 0, maxTop = FY;
    var keys = Object.keys(cols);
    for (var ci = 0; ci < keys.length; ci++) {
      var cp = keys[ci].split(','), lx = +cp[0], lz = +cp[1];
      var w = l2w(lx, lz), wx = w[0], wz = w[1];
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = naturalTop(wx, wz);
      var list = cols[keys[ci]].sort(function (a, b) { return a[0] - b[0]; });
      var byRel = {};
      for (var i = 0; i < list.length; i++) byRel[list[i][0]] = list[i];
      var planBottom = list.length ? list[0][0] : 0;
      var bottomY = Math.max(1, Math.min(nat - 3, FY + Math.min(planBottom, -6)));
      for (var y = bottomY; y <= FY; y++) {
        var rel = y - FY;
        var e = byRel[rel];
        if (e) {
          if (e[1] === 0) { if (rel <= 0 || y > nat) put(wx, y, wz, 0); else if (y <= nat && !getv(wx, y, wz)) put(wx, y, wz, COBBLE); }
          else put(wx, y, wz, e[1]);
        } else {
          var cur = getv(wx, y, wz);
          if (!cur || LIQ[cur] || PLANTB[cur] || TREEB[cur]) put(wx, y, wz, y >= FY - 2 ? COBBLE : STONE);
          else if (y > nat) put(wx, y, wz, y >= FY - 2 ? COBBLE : STONE);
        }
      }
      var topPlan = FY;
      var written = {};
      var highest = -999;
      for (var j = 0; j < list.length; j++) {
        if (list[j][0] <= 0) continue;
        var yy = FY + list[j][0];
        if (yy > 88) continue;
        put(wx, yy, wz, list[j][1]);
        written[yy] = 1;
        if (list[j][1]) { blockCount++; if (yy > topPlan) topPlan = yy; }
        if (list[j][0] > highest) highest = list[j][0];
      }
      var clearTo = Math.min(H - 2, Math.max(FY + Math.max(highest, 0), nat) + 12);
      for (var yc = FY + 1; yc <= clearTo; yc++) {
        if (written[yc]) continue;
        var ob = getv(wx, yc, wz);
        if (ob && !isPlaced(wx, yc, wz)) put(wx, yc, wz, 0);
      }
      if (topPlan > maxTop) maxTop = topPlan;
    }
    U.blockCount = blockCount;
    U.roadCellsSkipped = ROADSKIP;
    U.floorY = FY; U.groundY = FY; U.topY = maxTop;
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
  }

  function ready() {
    sync();
    if (!world || !T) return false;
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    try { var DM = gv('DIM'); if (DM && DM.cur) return false; } catch (_) {}
    try { if (typeof cityGen !== 'undefined' && cityGen) return false; } catch (_) {}
    var dm = WIN.__discMap364;
    if (dm && dm.on !== 0 && W >= 600 && !dm.built) return false;
    return true;
  }

  function recordPoints() {
    function pt(kind, lx, rel, lz) { var w = l2w(lx, lz); return { kind: kind, x: w[0], y: FY + rel, z: w[1] }; }
    U.points = [
      pt('approach', 0, 1, 50),
      pt('plaza', 0, 1, 44),
      pt('bridge', 0, 2, 35),
      pt('court', 0, 1, 29),
      pt('colonnade', 26, 1, 10),
      pt('portal', 26, 1, 0),
      pt('chamber', 4, 1, 0),
      pt('altar', 2, 1, 0),
      pt('stair_foot', 0, 1, 29),
      pt('tier1', 8, 5, 21),
      pt('tier2', 8, 9, 16),
      pt('tier3', 7, 13, 12),
      pt('tier4', 6, 17, 8),
      pt('crown', 0, 21, 4),
      pt('aqueduct', 0, 25, -20),
      pt('cistern', 4, 23, -56)
    ];
  }

  function locate() {
    palette();
    SITE = chooseSite();
    CX = SITE[0]; CZ = SITE[1];
    U.site = [CX, CZ]; U.center = [CX, CZ];
    U.siteReady = 1;
    FY = medianGround();
    recordPoints();
  }

  function countKinds() {
    var cry = 0, gold = 0, glow = 0, water = 0, moss = 0, aq = 0, stair = 0, col = 0;
    PLAN.forEach(function (b, k) {
      if (!b) return;
      if (b === CRY) cry++;
      if (b === GOLD) gold++;
      if (b === GLOW) glow++;
      if (b === WATER) water++;
      if (b === MOSS || b === MOSSB || b === JUNI || b === MBRICK) moss++;
      var kd = KIND.get(k) || '';
      if (kd === 'aqueduct' || kd === 'pier' || kd === 'arch' || kd === 'cistern') aq++;
      else if (kd === 'stair' || kd === 'balustrade') stair++;
      else if (kd === 'column' || kd === 'capital' || kd === 'lintel') col++;
    });
    U.crystalBlocks = cry; U.goldBlocks = gold; U.glowBlocks = glow; U.waterBlocks = water; U.mossyBlocks = moss;
    U.aqueductCells = aq; U.stairCells = stair; U.columnCells = col;
  }

  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    palette();
    place();
    countKinds();
    recordPoints();
    U.built = 1; U.stamped = 1; U.runs++;
    U.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
  }

  function playerNear() {
    try {
      var P = gv('P');
      if (!P || !SITE) return false;
      var d = Math.hypot(P.x - SITE[0], P.z - SITE[1]);
      U.playerDist = +d.toFixed(1);
      return d <= U.proximity;
    } catch (_) { return false; }
  }

  function tick() {
    U.ticks++;
    try {
      if (isOff()) { U.enabled = 0; return; }
      U.enabled = 1;
      if (!ready()) return;
      if (seenWorld !== world) {
        seenWorld = world;
        U.built = 0; U.stamped = 0; U.siteReady = 0; ORIG = new Map();
      }
      if (!U.siteReady) locate();
      if (U.built) return;
      if (U.forced || playerNear()) { U.waiting = 0; run(); }
      else U.waiting = 1;
    } catch (e) { ERR('tick', e); }
  }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.points = U.points.map(function (q) { return q; });
    o.drawCalls = 0; o.lights = 0; o.rafLoops = 0;
    o.journal = ORIG.size;
    return o;
  };
  function standY(x, z, hint) {
    var ty = hint;
    for (var yy = Math.min(H - 3, hint + 8); yy >= Math.max(1, hint - 10); yy--) {
      var b0 = getv(x, yy, z);
      if (b0 && !LIQ[b0] && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
    }
    return ty;
  }
  U.teleportTo = function (where) {
    try {
      if (isOff()) return false;
      if (!ready()) return false;
      if (seenWorld !== world) { seenWorld = world; U.built = 0; U.siteReady = 0; }
      if (!U.siteReady) locate();
      if (!U.built) { U.forced = 1; run(); }
      var P = gv('P'); if (!P || !SITE) return false;
      var p = U.points.filter(function (q) { return q.kind === (where || 'approach'); })[0] || U.points[0];
      var ty = standY(p.x, p.z, p.y);
      P.x = p.x + 0.5; P.y = ty + 0.01; P.z = p.z + 0.5;
      try { if (P.vel) { P.vel.x = 0; P.vel.y = 0; P.vel.z = 0; } } catch (_) {}
      return [P.x, P.y, P.z];
    } catch (e) { ERR('teleport', e); return false; }
  };
  U.disable = function () {
    U.liveDisabled = 1; U.enabled = 0; U.forced = 0;
    try { sync(); restoreAll(); } catch (e) { ERR('disable', e); }
    U.built = 0; U.stamped = 0;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    seenWorld = null; U.built = 0; U.stamped = 0;
    tick();
  };
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b, KIND.get(k) || '']); }); return out; };
  U.localToWorld = function (lx, lz) { return l2w(lx, lz); };
  U.tick = tick;

  try { setTimeout(tick, 2500); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
