
/* GLX-OUTER-CITADEL-BLOCKS-375: Outer Realms Starry-Edge Citadel and Observatory built from REAL 1x1x1 Glencraft world blocks.
   Ancient dark-slate and cyan-crystal observatory citadel perched beside the starry-space drop-off cliff in the Outer Realms:
   - Broad stepped dark-stone and deepslate ceremonial causeway (step 1) with cyan-crystal marker pylons, forecourt and grand arched portal
   - Hollow vaulted octagonal citadel hall with buttressed outer walls, recessed cyan-crystal lancet windows, vaulted stone ceiling ribs,
     central celestial floor ring inlaid with gold and cyan crystal, inner star-altar dais
   - Walkable interior spiral staircase (step 1) climbing to an open-air star-gazing terrace ringed with crenellated deepslate battlements
     and crystal sighting pillars
   - Cantilevered stepped-corbel viewing prow jutting out over the starry drop-off cliff, topped by a slender crystal-crowned observatory spire
   Lazy proximity stamping: the site is located once the world is ready, 0 blocks written until the player is within 140 blocks
   or teleportTo() is called. Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noOuterCitadel375=1, window.__noOuterCitadel375, localStorage.glen_nooutercitadel375 === '1'. */
(function glxOuterCitadelBlocks375(WIN) {
  'use strict';
  if (!WIN || WIN.__outerCitadel375) return;

  var U = WIN.__outerCitadel375 = {
    ver: 'outer-citadel-blocks-375', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, crystalBlocks: 0, goldBlocks: 0, glowBlocks: 0, causewayCells: 0, hallCells: 0, stairCells: 0,
    terraceCells: 0, prowCells: 0, spireCells: 0, stamped: 0, outsideCells: 0, chunksDirtied: 0,
    drawCalls: 0, lights: 0, rafLoops: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', facing: '', siteRadius: null, iceOut: null, edge: null, cliffDist: null,
    roadCellsSkipped: 0, restored: 0, connectors: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 140, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noOuterCitadel375) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noOuterCitadel375=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nooutercitadel375') === '1') return true; } catch (_) {}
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
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- native block palette (live ids) ---------- */
  var PACK = 255, CRY = 245, DEEP = 133, SLATE = 152, DARK = 405, DBRICK = 228, DCOBBLE = 249, STONE = 3, SNOWL = 178;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    PACK = T.PACKSNOW !== undefined ? T.PACKSNOW : 255;
    CRY = T.CRYCYAN !== undefined ? T.CRYCYAN : 245;
    DEEP = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133;
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    DARK = T.DARKSTONE !== undefined ? T.DARKSTONE : 405;
    DBRICK = T.DSBRICK !== undefined ? T.DSBRICK : 228;
    DCOBBLE = T.DSCOBBLE !== undefined ? T.DSCOBBLE : 249;
    STONE = T.STONE !== undefined ? T.STONE : 3;
    SNOWL = 178;
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, 238, 239, 178].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[T.WATER !== undefined ? T.WATER : 5] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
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
    return !!(b && LIQ[b]);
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


  /* ---------- site selection ---------- */
  var CS = [], SP = null;
  var FOOT = 26;          /* half width across local x */
  var BACK = 52;          /* causeway reach toward the approach (local +z) */
  var FRONT = 34;         /* prow reach toward the starry drop-off (local -z) */
  function l2wSite(cx, cz, face, lx, lz) {
    if (face === 'n') return [cx + lx, cz + lz];
    if (face === 's') return [cx - lx, cz - lz];
    if (face === 'e') return [cx - lz, cz + lx];
    return [cx + lz, cz - lx];
  }
  function busyHits(cx, cz, face) {
    var n = 0, wet = 0;
    for (var a = -FOOT; a <= FOOT; a += 3) for (var b = -FRONT; b <= BACK; b += 3) {
      var w = l2wSite(cx, cz, face, a, b), x = w[0], z = w[1];
      if (onRoad(x, z) || packBusy(x, z)) n++;
      if (U.mapMode !== 'disc') {
        if (waterTop(x, z)) wet++;
        else { var t = getv(x, naturalTop(x, z), z); if (t && LIQ[t]) wet++; }
      } else {
        var tb = getv(x, naturalTop(x, z), z);
        if (tb === (T.LAVA !== undefined ? T.LAVA : 52)) wet++;
      }
    }
    return n + wet * 2;
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i].x, cz - CS[i].z); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function groundStats(cx, cz, face) {
    var vals = [];
    for (var a = -20; a <= 20; a += 5) for (var b = -12; b <= 44; b += 7) {
      var w = l2wSite(cx, cz, face, a, b);
      vals.push(naturalTop(w[0], w[1]));
    }
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    vals.sort(function (p, q) { return p - q; });
    return { rough: mx - mn, med: vals[Math.floor(vals.length / 2)] };
  }
  function regionAt(x, z) { try { return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) { return ''; } }
  function insideStoredFoot(cx, cz, face) {
    var corners = [[-FOOT - 2, -FRONT - 2], [FOOT + 2, -FRONT - 2], [-FOOT - 2, BACK + 2], [FOOT + 2, BACK + 2]];
    for (var i = 0; i < 4; i++) {
      var w = l2wSite(cx, cz, face, corners[i][0], corners[i][1]);
      if (!inStored(w[0], w[1])) return false;
    }
    return true;
  }

  var FACE = 'n';
  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var cands = [];
    if (discOn()) {
      var c = discCenter(), R = discRadii();
      U.iceOut = +R.iceOut.toFixed(1); U.edge = +R.edge.toFixed(1);
      U.mapMode = 'disc';
      /* cardinal rays keep the citadel axis square to the rim so every block stays a crisp cube */
      var dirs = [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]];
      var rc = R.edge - 22;   /* hall centre just inside the starry-space drop-off; the prow reaches out over it */
      for (var d = 0; d < dirs.length; d++) {
        for (var off = 0; off <= 8; off++) {
          var shift = (off === 0 ? 0 : (off % 2 ? 1 : -1) * Math.ceil(off / 2) * 10);
          for (var rr = 0; rr < 3; rr++) {
            var rad = rc - rr * 8;
            var bx = c[0] + dirs[d][1] * rad, bz = c[1] + dirs[d][2] * rad;
            var cx, cz;
            if (dirs[d][1] === 0) { cx = Math.round(bx + shift); cz = Math.round(bz); }
            else { cx = Math.round(bx); cz = Math.round(bz + shift); }
            cands.push({ x: cx, z: cz, face: dirs[d][0], pen: d * 0.5 + off * 2 + rr * 3, r: rad });
          }
        }
      }
    } else {
      U.mapMode = 'fallback';
      /* dramatic high-ridge site: scan the stored world for the highest, calmest ridge clear of spawn and castles */
      for (var gx = FOOT + 4; gx <= W - FOOT - 5; gx += 8) {
        for (var gz = FRONT + 4; gz <= D - BACK - 5; gz += 8) {
          cands.push({ x: gx, z: gz, face: 'n', pen: 0, r: null });
        }
      }
    }
    var best = null, bestScore = Infinity;
    for (var i = 0; i < cands.length; i++) {
      var cd = cands[i];
      if (U.mapMode !== 'disc' && !insideStoredFoot(cd.x, cd.z, cd.face)) continue;
      if (spawnDist(cd.x, cd.z) < 40 + BACK) continue;
      if (clearOfCastles(cd.x, cd.z) < 36 + BACK) continue;
      if (busyHits(cd.x, cd.z, cd.face) > 0) continue;
      var gs = groundStats(cd.x, cd.z, cd.face);
      var score;
      if (U.mapMode === 'disc') {
        var reg = regionAt(cd.x, cd.z);
        if (reg && reg !== 'outer_realms') continue;
        score = cd.pen + gs.rough * 1.5;
      } else {
        score = gs.rough * 4 - gs.med * 3;
      }
      if (score < bestScore) { bestScore = score; best = cd; }
    }
    if (!best) {
      best = cands[0] || { x: Math.round(W / 2), z: Math.round(D / 2), face: 'n', pen: 9 };
      U.placementMode = 'target_relaxed';
    } else U.placementMode = U.mapMode === 'disc' ? (best.pen === 0 ? 'starry_edge_north' : 'starry_edge_shifted') : 'high_ridge_fallback';
    FACE = best.face;
    U.facing = FACE;
    if (U.mapMode === 'disc') {
      U.region = regionAt(best.x, best.z);
      var cc0 = discCenter();
      U.siteRadius = +Math.hypot(best.x - cc0[0], best.z - cc0[1]).toFixed(1);
      U.cliffDist = +(discRadii().edge - U.siteRadius).toFixed(1);
    } else U.region = 'high_ridge';
    U.minSpawnDist = +spawnDist(best.x, best.z).toFixed(1);
    var cc = clearOfCastles(best.x, best.z);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return [best.x, best.z];
  }

  /* local -> world. local +lz points to the approach (inland) side, local -lz toward the starry drop-off. */
  function l2w(lx, lz) { return l2wSite(CX, CZ, FACE, lx, lz); }

  /* ---------- blueprint ---------- */
  var PLAN = new Map();
  var KIND = new Map();
  var CANT = {};          /* local columns of the cantilevered prow: no foundation piers below */
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function solidP(x, y, z) { var v = PLAN.get(lk(x, y, z)); return v !== undefined && v !== 0; }

  var GOLD = 75, GLOW = 209, OBS = 189, BLACK = 248, BAS = 406;
  var FL = 4;          /* hall / forecourt floor block rel y */
  var TF = 23;         /* terrace deck floor block rel y */
  var HR = 13;         /* hall outer octagon radius */
  var WALLTOP = 21;    /* top wall course under the terrace */
  var MAXREL = 44;
  var COUNTS = {};

  function octIn(dx, dz, r) {
    var ax = Math.abs(dx), az = Math.abs(dz);
    return ax <= r && az <= r && ax + az <= Math.floor(r * 1.45 + 0.5);
  }
  function wallMix(x, y, z, seed) {
    /* dark slate masonry: deepslate body with dark-stone and dark-brick courses, calm horizontal banding */
    var course = ((y % 6) + 6) % 6;
    var h = hsh(Math.floor(x / 2) + Math.floor(y / 3), Math.floor(z / 2) * 3, seed || 5);
    if (course === 0) return h > 0.5 ? DBRICK : DARK;
    if (h > 0.82) return DARK;
    if (h > 0.66) return BLACK;
    if (h > 0.56) return DCOBBLE;
    return DEEP;
  }
  function paveMix(x, z, seed) {
    var h = hsh(x, z, seed || 9);
    if (h > 0.78) return DARK;
    if (h > 0.55) return DBRICK;
    if (h > 0.4) return SLATE;
    return DEEP;
  }

  function causewayTop(z) {
    /* broad steps, rise 1 every 5 blocks, from rel 0 at the far end up to the forecourt rel 4 */
    if (z >= 46) return 0;
    if (z >= 41) return 1;
    if (z >= 36) return 2;
    if (z >= 31) return 3;
    return FL;
  }

  function buildCauseway() {
    var n = 0;
    for (var z = 52; z >= 15; z--) {
      var t = causewayTop(z);
      var halfW = z <= 24 ? 9 : 6;
      for (var x = -halfW; x <= halfW; x++) {
        var edge = Math.abs(x) === halfW;
        var b;
        if (z <= 24) b = edge ? DBRICK : paveMix(x, z, 3);
        else if (edge) b = DARK;
        else if (x === 0) b = (z % 5 === 0) ? DBRICK : SLATE;
        else b = paveMix(x, z, 4);
        P(x, t, z, b, 'causeway');
        /* solid causeway body down to rel -1 so steps read as stacked stone */
        for (var y = t - 1; y >= -1; y--) P(x, y, z, y <= t - 3 ? BLACK : wallMix(x, y, z, 2), 'causeway');
        n++;
      }
      /* low kerb walls flanking the causeway */
      if (z > 24) {
        for (var s = -1; s <= 1; s += 2) {
          var kx = s * 7;
          P(kx, t, z, DBRICK, 'kerb');
          P(kx, t + 1, z, (z % 4 === 0) ? DARK : DBRICK, 'kerb');
          for (var yy = t - 1; yy >= -1; yy--) P(kx, yy, z, wallMix(kx, yy, z, 2), 'kerb');
        }
      }
    }
    /* cyan-crystal marker pylons in pairs along the causeway */
    var pyl = [48, 40, 32];
    for (var pi = 0; pi < pyl.length; pi++) {
      var pz = pyl[pi], pt = causewayTop(pz);
      for (var ps = -1; ps <= 1; ps += 2) {
        var px = ps * 9;
        for (var dx = 0; dx <= 1; dx++) for (var dz = -1; dz <= 0; dz++) {
          var qx = px + ps * dx, qz = pz + dz;
          for (var fy = -1; fy <= pt; fy++) P(qx, fy, qz, BLACK, 'pylon');
        }
        for (var hy = pt + 1; hy <= pt + 5; hy++) {
          P(px, hy, pz, hy === pt + 3 ? DBRICK : DEEP, 'pylon');
          P(px + ps, hy, pz, DARK, 'pylon');
          P(px, hy, pz - 1, DARK, 'pylon');
          P(px + ps, hy, pz - 1, BLACK, 'pylon');
        }
        P(px, pt + 6, pz, CRY, 'pylon'); P(px + ps, pt + 6, pz, CRY, 'pylon');
        P(px, pt + 6, pz - 1, CRY, 'pylon'); P(px + ps, pt + 6, pz - 1, CRY, 'pylon');
        P(px, pt + 7, pz, CRY, 'pylon');
        P(px, pt + 8, pz, GLOW, 'pylon');
      }
    }
    /* forecourt: flanking obelisks beside the portal approach */
    for (var os = -1; os <= 1; os += 2) {
      var ox = os * 8;
      for (var ax = 0; ax <= 1; ax++) for (var az = 0; az <= 1; az++) {
        for (var oy = FL + 1; oy <= FL + 9; oy++) P(ox + os * ax, oy, 18 + az, oy === FL + 5 ? DBRICK : DEEP, 'obelisk');
      }
      for (var bx = 0; bx <= 1; bx++) for (var bz = 0; bz <= 1; bz++) P(ox + os * bx, FL + 10, 18 + bz, CRY, 'obelisk');
      P(ox, FL + 11, 18, CRY, 'obelisk');
      P(ox, FL + 12, 18, GLOW, 'obelisk');
    }
    COUNTS.causeway = n;
  }

  function hallOuter(x, z) { return octIn(x, z, HR); }
  function hallInner(x, z) { return octIn(x, z, HR - 2); }

  function buildHall() {
    var n = 0;
    /* platform and floor */
    for (var x = -HR - 3; x <= HR + 3; x++) for (var z = -HR - 3; z <= HR + 3; z++) {
      if (!octIn(x, z, HR + 1)) continue;
      for (var y = -2; y < FL; y++) P(x, y, z, y <= -1 ? BLACK : wallMix(x, y, z, 7), 'hall');
      P(x, FL, z, paveMix(x, z, 8), 'hall');
    }
    /* plinth step around the hall base */
    for (var px = -HR - 3; px <= HR + 3; px++) for (var pz = -HR - 3; pz <= HR + 3; pz++) {
      if (octIn(px, pz, HR + 1) || !octIn(px, pz, HR + 3)) continue;
      if (pz > HR - 1) continue; /* front left to the forecourt */
      for (var py = -2; py <= FL - 1; py++) P(px, py, pz, py === FL - 1 ? DBRICK : wallMix(px, py, pz, 7), 'plinth');
    }
    /* walls */
    for (var wx = -HR; wx <= HR; wx++) for (var wz = -HR; wz <= HR; wz++) {
      if (!hallOuter(wx, wz) || hallInner(wx, wz)) continue;
      for (var wy = FL + 1; wy <= WALLTOP; wy++) {
        var b = wallMix(wx, wy, wz, 1);
        if (wy === FL + 1 || wy === 12 || wy === WALLTOP) b = DBRICK;
        P(wx, wy, wz, b, 'hall');
        n++;
      }
    }
    /* interior air */
    for (var ix = -HR; ix <= HR; ix++) for (var iz = -HR; iz <= HR; iz++) {
      if (!hallInner(ix, iz)) continue;
      for (var iy = FL + 1; iy <= TF + 8; iy++) P(ix, iy, iz, 0, 'air');
      P(ix, FL, iz, paveMix(ix, iz, 8), 'floor');
    }
    COUNTS.hall = n;
  }

  function faceCells(side) {
    /* outer-skin cells of one octagon face: side 'e','w','s','n' or diagonals 'ne','nw','se','sw' */
    var out = [];
    for (var x = -HR - 1; x <= HR + 1; x++) for (var z = -HR - 1; z <= HR + 1; z++) {
      if (!hallOuter(x, z) || hallInner(x, z)) continue;
      var f;
      if (x >= HR - 1 && Math.abs(z) <= 5 && x === HR) f = 'e';
      else if (x <= -(HR - 1) && Math.abs(z) <= 5 && x === -HR) f = 'w';
      else if (z >= HR - 1 && Math.abs(x) <= 5 && z === HR) f = 'n';
      else if (z <= -(HR - 1) && Math.abs(x) <= 5 && z === -HR) f = 's';
      else f = (x > 0 ? 'e' : 'w') + (z > 0 ? 'n' : 's');
      if (f === side) out.push([x, z]);
    }
    return out;
  }
  function outward(x, z) {
    /* unit outward step for an outer wall cell */
    var best = null, bd = -1;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var nx = x + dirs[i][0], nz = z + dirs[i][1];
      if (hallOuter(nx, nz)) continue;
      var d = Math.abs(nx) + Math.abs(nz);
      if (d > bd) { bd = d; best = dirs[i]; }
    }
    return best || [0, 0];
  }

  function buildButtresses() {
    /* tall stepped buttresses clasping the eight octagon corners, with crystal-capped pinnacles */
    var corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var c = 0; c < corners.length; c++) {
      var sx = corners[c][0], sz = corners[c][1];
      /* corner cells: outer wall cells where both |x| and |z| are large */
      var cells = [];
      for (var x = -HR - 1; x <= HR + 1; x++) for (var z = -HR - 1; z <= HR + 1; z++) {
        if (!hallOuter(x, z) || hallInner(x, z)) continue;
        if (x * sx < 4 || z * sz < 4) continue;
        if (Math.abs(x) >= HR - 1 && Math.abs(z) <= 5) continue;
        if (Math.abs(z) >= HR - 1 && Math.abs(x) <= 5) continue;
        cells.push([x, z]);
      }
      for (var i = 0; i < cells.length; i++) {
        var cx = cells[i][0], cz = cells[i][1];
        var o = outward(cx, cz);
        for (var k = 1; k <= 3; k++) {
          var top = k === 1 ? WALLTOP + 1 : k === 2 ? 17 : 12;
          var bx = cx + o[0] * k, bz = cz + o[1] * k;
          if (hallOuter(bx, bz)) continue;
          if (bz > HR - 2 && Math.abs(bx) <= 6) continue;
          for (var y = -3; y <= top; y++) {
            var b = y < 0 ? BLACK : wallMix(bx, y, bz, 3);
            if (y === top || y === 12 || y === 17 || y === FL + 1) b = DBRICK;
            P(bx, y, bz, b, 'buttress');
          }
          if (k === 1 && i === Math.floor(cells.length / 2)) {
            P(bx, top + 1, bz, DEEP, 'buttress');
            P(bx, top + 2, bz, CRY, 'buttress');
            P(bx, top + 3, bz, CRY, 'buttress');
          } else if (k === 2) {
            P(bx, top + 1, bz, SLATE, 'buttress');
          }
        }
      }
    }
  }

  function buildWindows() {
    /* recessed cyan-crystal lancets on the flat octagon faces: outer skin opened, crystal set one block in */
    function lancet(face, t, y0, hgt) {
      for (var h = -1; h <= hgt + 1; h++) {
        var y = y0 + h;
        var wide = (h >= 0 && h < hgt) ? 0 : -1;
        for (var w = -1; w <= 1; w++) {
          var outer, inner, jamb;
          if (face === 'e') { outer = [HR, y, t + w]; inner = [HR - 1, y, t + w]; }
          else if (face === 'w') { outer = [-HR, y, t + w]; inner = [-HR + 1, y, t + w]; }
          else { outer = [t + w, y, -HR]; inner = [t + w, y, -HR + 1]; }
          if (w === 0) {
            if (h >= 0 && h <= hgt) {
              P(outer[0], y, outer[2], 0, 'window');
              P(inner[0], y, inner[2], (h >= 2 && h <= 3 && hgt > 4) || (h === 1 && hgt <= 4) ? GLOW : CRY, 'window');
            } else if (h === -1) {
              P(outer[0], y, outer[2], DBRICK, 'frame');
            }
          } else if (h >= -1 && h <= hgt) {
            if (hallOuter(outer[0], outer[2])) P(outer[0], y, outer[2], DBRICK, 'frame');
          }
        }
      }
      /* pointed head: narrow crystal tip */
      var tipO = face === 'e' ? [HR, -HR] : face === 'w' ? [-HR, -HR] : [t, -HR];
    }
    var faces = [['e', [-4, 0, 4]], ['w', [-4, 0, 4]], ['s', [-4, 4]]];
    for (var f = 0; f < faces.length; f++) {
      for (var q = 0; q < faces[f][1].length; q++) {
        lancet(faces[f][0], faces[f][1][q], FL + 3, 6);
        lancet(faces[f][0], faces[f][1][q], 15, 4);
      }
    }
    /* diagonal faces: single tall lancet each */
    var diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var d = 0; d < diag.length; d++) {
      var sx = diag[d][0], sz = diag[d][1];
      var cells = [];
      for (var x = -HR; x <= HR; x++) for (var z = -HR; z <= HR; z++) {
        if (!hallOuter(x, z) || hallInner(x, z)) continue;
        if (x * sx < 5 || z * sz < 5) continue;
        if (Math.abs(x) === HR || Math.abs(z) === HR) continue;
        cells.push([x, z]);
      }
      if (!cells.length) continue;
      cells.sort(function (a, b) { return Math.abs(Math.abs(a[0]) - Math.abs(a[1])) - Math.abs(Math.abs(b[0]) - Math.abs(b[1])); });
      var m = cells[0];
      var o = [sx, sz];
      for (var lvl = 0; lvl < 2; lvl++) {
        var y0 = lvl === 0 ? FL + 3 : 15, hgt = lvl === 0 ? 6 : 4;
        for (var h = 0; h <= hgt; h++) {
          P(m[0], y0 + h, m[1], 0, 'window');
          P(m[0] - o[0], y0 + h, m[1] - o[1], h === 2 ? GLOW : CRY, 'window');
        }
        P(m[0], y0 - 1, m[1], DBRICK, 'frame');
      }
    }
  }

  function buildPortal() {
    /* grand arched portal through the front wall, 5 wide, pointed stepped head */
    for (var z = HR - 3; z <= HR + 4; z++) {
      for (var x = -2; x <= 2; x++) {
        var ax = Math.abs(x);
        var top = ax === 0 ? FL + 10 : ax === 1 ? FL + 9 : FL + 7;
        for (var y = FL + 1; y <= top; y++) P(x, y, z, 0, 'portal');
      }
    }
    /* arch ring and jambs in dark stone bricks with crystal keystone */
    for (var zz = HR - 1; zz <= HR + 1; zz++) {
      for (var s = -1; s <= 1; s += 2) {
        for (var y2 = FL + 1; y2 <= FL + 8; y2++) P(s * 3, y2, zz, DBRICK, 'portal');
        P(s * 3, FL + 8, zz, DARK, 'portal');
        P(s * 2, FL + 8, zz, DBRICK, 'portal');
        P(s * 2, FL + 9, zz, DBRICK, 'portal');
        P(s * 1, FL + 10, zz, DBRICK, 'portal');
      }
      P(0, FL + 11, zz, DBRICK, 'portal');
    }
    P(0, FL + 12, HR, CRY, 'portal');
    P(0, FL + 12, HR - 1, CRY, 'portal');
    /* projecting portal surround: stepped gable over the entrance */
    for (var gx = -5; gx <= 5; gx++) {
      var gh = FL + 12 - Math.abs(gx);
      for (var gy = FL + 9; gy <= gh + 1; gy++) {
        if (gy > FL + 13) continue;
        if (Pg(gx, gy, HR + 1) === 0) continue;
        P(gx, gy, HR + 1, Math.abs(gx) === 5 || gy === gh + 1 ? DBRICK : DEEP, 'gable');
      }
    }
    P(0, FL + 14, HR + 1, CRY, 'gable');
    P(0, FL + 15, HR + 1, GLOW, 'gable');
    /* front steps from forecourt are level: portal floor is FL */
  }

  function buildFloorArt() {
    /* celestial floor ring: gold and cyan crystal inlay, star spokes */
    for (var x = -9; x <= 9; x++) for (var z = -9; z <= 9; z++) {
      if (!hallInner(x, z)) continue;
      var d = Math.hypot(x, z);
      if (d >= 6.4 && d <= 7.5) P(x, FL, z, ((x + z) & 1) ? GOLD : CRY, 'ring');
      else if (d >= 4.4 && d <= 5.2) P(x, FL, z, SLATE, 'ring');
    }
    for (var k = 3; k <= 6; k++) {
      P(k, FL, 0, GOLD, 'ring'); P(-k, FL, 0, GOLD, 'ring');
      P(0, FL, k, GOLD, 'ring'); P(0, FL, -k, GOLD, 'ring');
    }
    /* star-altar dais: two shallow tiers, crystal and glowrock altar stone */
    for (var ax = -3; ax <= 3; ax++) for (var az = -3; az <= 3; az++) {
      if (Math.abs(ax) + Math.abs(az) > 4) continue;
      P(ax, FL + 1, az, (Math.abs(ax) + Math.abs(az) === 4 || Math.abs(ax) === 3) ? DBRICK : DARK, 'dais');
    }
    for (var bx = -1; bx <= 1; bx++) for (var bz = -1; bz <= 1; bz++) {
      P(bx, FL + 2, bz, (bx === 0 && bz === 0) ? GLOW : CRY, 'altar');
    }
    P(0, FL + 3, 0, CRY, 'altar');
    /* astrolabe: upright crystal ring behind the altar on a dark stone stand */
    for (var rx = -3; rx <= 3; rx++) for (var ry = 0; ry <= 6; ry++) {
      var dd = Math.hypot(rx, ry - 3);
      if (dd >= 2.3 && dd <= 3.2) P(rx, FL + 3 + ry, -3, (rx === 0 || ry === 3) ? GOLD : CRY, 'astrolabe');
    }
    /* solid crystal astrolabe disc inside the ring so every ring block is face-connected */
    for (var fx = -2; fx <= 2; fx++) for (var fy = 1; fy <= 5; fy++) {
      if (Math.hypot(fx, fy - 3) < 2.3) P(fx, FL + 3 + fy, -3, (fx === 0 && fy === 3) ? GOLD : CRY, 'astrolabe');
    }
    for (var sy = FL + 1; sy <= FL + 3; sy++) { P(0, sy, -3, DARK, 'astrolabe'); P(-3, sy, -3, DBRICK, 'astrolabe'); P(3, sy, -3, DBRICK, 'astrolabe'); }
    P(0, FL + 4, -3, DARK, 'astrolabe'); P(0, FL + 5, -3, CRY, 'astrolabe');
    P(-3, FL + 3, -3, DBRICK, 'astrolabe'); P(3, FL + 3, -3, DBRICK, 'astrolabe');
    P(-2, FL + 3, -3, DARK, 'astrolabe'); P(2, FL + 3, -3, DARK, 'astrolabe');
  }

  function buildVault() {
    /* vaulted ceiling: terrace slab at TF, ribs springing from the wall heads toward a central oculus ring */
    for (var x = -HR; x <= HR; x++) for (var z = -HR; z <= HR; z++) {
      if (!hallOuter(x, z)) continue;
      P(x, TF, z, paveMix(x, z, 6), 'terrace');
    }
    /* ribs: eight radial ribs, stepping down toward the walls (corbelled courses under the slab) */
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var d = 0; d < dirs.length; d++) {
      var dx = dirs[d][0], dz = dirs[d][1];
      for (var k = 4; k <= HR - 2; k++) {
        var x = dx * k, z = dz * k;
        if (dx !== 0 && dz !== 0) { x = Math.round(dx * k * 0.72); z = Math.round(dz * k * 0.72); }
        if (!hallInner(x, z)) continue;
        var drop = Math.floor((k - 4) / 3);
        for (var y = TF - 1; y >= TF - 1 - drop; y--) P(x, y, z, (k % 3 === 0) ? DBRICK : DARK, 'rib');
        /* rib shoulders widen near the wall */
        if (k >= HR - 4) {
          var sx = dz !== 0 && dx === 0 ? 1 : (dx !== 0 && dz === 0 ? 0 : 1);
          var sz = dx !== 0 && dz === 0 ? 1 : 0;
          if (dx !== 0 && dz !== 0) { sx = 1; sz = -dx * dz; }
          if (hallInner(x + sx, z + sz)) P(x + sx, TF - 1, z + sz, DARK, 'rib');
          if (hallInner(x - sx, z - sz)) P(x - sx, TF - 1, z - sz, DARK, 'rib');
        }
      }
    }
    /* concentric ring ribs */
    for (var rx = -HR; rx <= HR; rx++) for (var rz = -HR; rz <= HR; rz++) {
      if (!hallInner(rx, rz)) continue;
      var dd = Math.hypot(rx, rz);
      if (dd >= 7.4 && dd <= 8.2) P(rx, TF - 1, rz, DBRICK, 'rib');
    }
    /* central oculus: cyan crystal ring with glowrock star, set into the slab */
    for (var ox = -3; ox <= 3; ox++) for (var oz = -3; oz <= 3; oz++) {
      var od = Math.hypot(ox, oz);
      if (od <= 1.5) P(ox, TF, oz, GLOW, 'oculus');
      else if (od <= 2.6) P(ox, TF, oz, CRY, 'oculus');
      else if (od <= 3.4) P(ox, TF, oz, GOLD, 'oculus');
    }
  }

  /* ---------- interior spiral staircase ---------- */
  var SCX = -6, SCZ = 0;
  var STAIR = [];
  function stairPath() {
    /* square helix around the newel; corner cells included so every step is edge-adjacent */
    var ring = [];
    for (var z = -3; z <= 3; z++) ring.push([3, z]);
    for (var x = 2; x >= -3; x--) ring.push([x, 3]);
    for (var z2 = 2; z2 >= -3; z2--) ring.push([-3, z2]);
    for (var x2 = -2; x2 <= 2; x2++) ring.push([x2, -3]);
    return ring;
  }
  function buildStair() {
    var ring = stairPath();
    /* newel core */
    for (var nx = -1; nx <= 1; nx++) for (var nz = -1; nz <= 1; nz++) {
      if (Math.abs(nx) + Math.abs(nz) > 1) continue;
      for (var ny = FL + 1; ny <= TF + 1; ny++) P(SCX + nx, ny, SCZ + nz, ny % 4 === 0 ? DBRICK : DEEP, 'newel');
    }
    /* clear stairwell */
    for (var cx = -3; cx <= 3; cx++) for (var cz = -3; cz <= 3; cz++) {
      if (Math.max(Math.abs(cx), Math.abs(cz)) > 3) continue;
      for (var cy = FL + 1; cy <= TF + 3; cy++) {
        if (Math.abs(cx) <= 1 && Math.abs(cz) <= 1 && Math.abs(cx) + Math.abs(cz) <= 1) continue;
        P(SCX + cx, cy, SCZ + cz, 0, 'air');
      }
    }
    /* entry landing from the hall floor, on the south side of the stairwell */
    var steps = TF - FL; /* 19 rises of 1 to reach the terrace deck */
    var idx = 0;
    var treads = [];
    /* start at ring cell facing the hall centre (east side, x=+3) so the entry is visible from the hall */
    var startIdx = 0;
    for (var i = 0; i < ring.length; i++) if (ring[i][0] === 3 && ring[i][1] === 1) startIdx = i;
    for (var s = 0; s < steps; s++) {
      var cell = ring[(startIdx + s) % ring.length];
      var y = FL + 1 + s;
      var x = SCX + cell[0], z = SCZ + cell[1];
      /* solid stair column from floor up to tread so nothing floats */
      for (var yy = FL + 1; yy < y; yy++) P(x, yy, z, wallMix(x, yy, z, 4), 'stair');
      P(x, y, z, (s % 4 === 0) ? DBRICK : SLATE, 'stair');
      for (var hy = y + 1; hy <= y + 3; hy++) if (hy <= TF + 3 && !(hy === TF && false)) {
        if (Pg(x, hy, z) !== undefined && solidP(x, hy, z) && KIND.get(lk(x, hy, z)) === 'newel') continue;
        P(x, hy, z, 0, 'air');
      }
      treads.push([x, y, z]);
    }
    STAIR = treads;
    /* terrace opening: the last tread sits at TF; open the deck above the approach to it and leave exit onto terrace */
    var last = treads[treads.length - 1];
    P(last[0], TF, last[2], DBRICK, 'stair');
    /* landing beside last tread at terrace level: ensure neighbours on terrace are deck */
    COUNTS.stairs = treads.length;
    U.stairTop = last;
  }

  function buildTerrace() {
    /* crenellated battlements around the terrace edge */
    for (var x = -HR; x <= HR; x++) for (var z = -HR; z <= HR; z++) {
      if (!hallOuter(x, z) || hallInner(x, z)) continue;
      var merlon = ((x + z) & 1) === 0;
      P(x, TF + 1, z, DBRICK, 'battlement');
      if (merlon) P(x, TF + 2, z, DEEP, 'battlement');
      if (merlon && ((x * 3 + z) % 5 === 0)) P(x, TF + 3, z, CRY, 'battlement');
    }
    /* crystal sighting pillars at the four diagonal corners */
    var corners = [[7, 7], [-7, 7], [7, -7], [-7, -7]];
    for (var c = 0; c < corners.length; c++) {
      var px = corners[c][0], pz = corners[c][1];
      if (!hallOuter(px, pz)) continue;
      for (var y = TF + 1; y <= TF + 5; y++) P(px, y, pz, y === TF + 3 ? DBRICK : DEEP, 'sight');
      P(px, TF + 6, pz, CRY, 'sight');
      P(px, TF + 7, pz, GLOW, 'sight');
    }
    /* low crystal sighting posts flanking the prow mouth */
    COUNTS.terrace = 1;
  }

  /* ---------- cantilevered viewing prow ---------- */
  var PROW_START = -(HR + 1);  /* first prow column, just outside the south wall */
  var PROW_LEN = 18;
  function buildProw() {
    var n = 0;
    for (var k = 1; k <= PROW_LEN; k++) {
      var z = PROW_START - k + 1;
      var halfW = k <= 5 ? 5 : k <= 11 ? 4 : 3;
      var bottom = TF - 1 - k;          /* stepped corbel: drops 1 per block outward */
      for (var x = -halfW - 1; x <= halfW + 1; x++) {
        CANT[x + ',' + z] = 1;
        var ax = Math.abs(x);
        for (var y = bottom; y <= TF - 1; y++) {
          var b = wallMix(x, y, z, 6);
          if (y === bottom) b = DBRICK;
          if (ax === halfW + 1 && y < TF - 1) continue; /* side corbel trim only at deck */
          P(x, y, z, b, 'prow');
          n++;
        }
        /* deck */
        if (ax <= halfW) P(x, TF, z, ax === halfW ? DBRICK : paveMix(x, z, 5), 'prow');
        else {
          /* side corbels under the parapet */
          P(x, TF - 1, z, DARK, 'prow');
          P(x, TF, z, DBRICK, 'prow');
        }
      }
      /* parapets */
      for (var s = -1; s <= 1; s += 2) {
        var rx = s * (halfW + 1);
        P(rx, TF + 1, z, DBRICK, 'prow');
        if ((k & 1) === 1) P(rx, TF + 2, z, DEEP, 'prow');
        if (k % 4 === 1) P(rx, TF + 2, z, CRY, 'prow');
      }
    }
    /* prow tip parapet */
    var zt = PROW_START - PROW_LEN + 1;
    for (var tx = -4; tx <= 4; tx++) {
      CANT[tx + ',' + (zt - 1)] = 1;
      P(tx, TF - 1, zt - 1, DBRICK, 'prow');
      P(tx, TF, zt - 1, DBRICK, 'prow');
      P(tx, TF + 1, zt - 1, DBRICK, 'prow');
      if ((tx & 1) === 0) P(tx, TF + 2, zt - 1, DEEP, 'prow');
    }
    /* keel: central stepped corbel rib under the prow, crystal tipped */
    COUNTS.prow = n;
  }

  function buildSpire() {
    /* slender crystal-crowned observatory spire rising from the prow tip */
    var zc = PROW_START - PROW_LEN + 3;
    var base = TF + 1;
    var top = 0;
    for (var y = base; y <= base + 14; y++) {
      var h = y - base;
      var r = h < 4 ? 2 : h < 11 ? 1 : 0;
      for (var x = -r; x <= r; x++) for (var z = -r; z <= r; z++) {
        if (r === 2 && Math.abs(x) === 2 && Math.abs(z) === 2) continue;
        var b = (h % 4 === 3) ? DBRICK : DEEP;
        if (r === 0) b = CRY;
        P(x, y, zc + z, b, 'spire');
        top = y;
      }
    }
    /* crystal crown */
    for (var c = 1; c <= 3; c++) P(0, base + 14 + c, zc, c === 3 ? GLOW : CRY, 'spire');
    P(1, base + 15, zc, CRY, 'spire'); P(-1, base + 15, zc, CRY, 'spire');
    P(0, base + 15, zc + 1, CRY, 'spire'); P(0, base + 15, zc - 1, CRY, 'spire');
    COUNTS.spireTop = base + 15;
  }


  function buildTurrets() {
    /* four octagonal corner turrets rising above the battlements, crystal-crowned */
    var spots = [[12, 8], [-12, 8], [12, -8], [-12, -8]];
    for (var s = 0; s < spots.length; s++) {
      var cx = spots[s][0], cz = spots[s][1];
      var top = TF + 9;
      for (var x = -3; x <= 3; x++) for (var z = -3; z <= 3; z++) {
        if (!octIn(x, z, 3)) continue;
        var inner = octIn(x, z, 1);
        for (var y = -3; y <= top; y++) {
          if (inner && y > FL + 2) { P(cx + x, y, cz + z, 0, 'air'); continue; }
          var b = y < 0 ? BLACK : wallMix(cx + x, y, cz + z, 8);
          if (y === FL + 1 || y === 13 || y === top) b = DBRICK;
          P(cx + x, y, cz + z, b, 'turret');
        }
        /* crenellated crown */
        var edge = !octIn(x + 1, z, 3) || !octIn(x - 1, z, 3) || !octIn(x, z + 1, 3) || !octIn(x, z - 1, 3);
        if (edge && ((x + z) & 1) === 0) { P(cx + x, top + 1, cz + z, DBRICK, 'turret'); P(cx + x, top + 2, cz + z, CRY, 'turret'); }
        else if (edge) P(cx + x, top + 1, cz + z, DEEP, 'turret');
      }
      /* slit windows with crystal */
      var ox = cx > 0 ? 3 : -3;
      for (var wy = FL + 5; wy <= FL + 8; wy++) { P(cx + ox, wy, cz, 0, 'turret'); P(cx + ox - (cx > 0 ? 1 : -1), wy, cz, CRY, 'turret'); }
      for (var wy2 = 16; wy2 <= 19; wy2++) { P(cx + ox, wy2, cz, 0, 'turret'); P(cx + ox - (cx > 0 ? 1 : -1), wy2, cz, CRY, 'turret'); }
      /* crystal spirelet */
      for (var q = 1; q <= 3; q++) P(cx, top + q, cz, q === 3 ? GLOW : CRY, 'turret');
      P(cx, top, cz, DBRICK, 'turret');
    }
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map(); CANT = {}; COUNTS = {};
    buildCauseway();
    buildHall();
    buildButtresses();
    buildWindows();
    buildPortal();
    buildFloorArt();
    buildVault();
    buildStair();
    buildTerrace();
    buildProw();
    buildSpire();
    buildTurrets();
    /* re-open stair headroom after terrace slab */
    for (var i = 0; i < STAIR.length; i++) {
      var t = STAIR[i];
      for (var hy = t[1] + 1; hy <= t[1] + 3; hy++) {
        if (hy <= TF && t[1] < TF) P(t[0], hy, t[2], 0, 'air');
        if (t[1] === TF && hy <= TF + 3) P(t[0], hy, t[2], 0, 'air');
      }
    }
    /* doorway from hall into stairwell: ensure east side opening at floor */
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, FY = 44, SITE = null, seenWorld = null;
  function medianGround() {
    var vals = [];
    for (var a = -20; a <= 20; a += 5) for (var b = -10; b <= 46; b += 7) {
      var w = l2w(a, b);
      vals.push(naturalTop(w[0], w[1]));
    }
    vals.sort(function (p, q) { return p - q; });
    return vals[Math.floor(vals.length / 2)];
  }

  function connectPlan() {
    /* face-connect any corner-only contacts */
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
    for (var guard = 0; guard < 5; guard++) {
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
            P(m[0], m[1], m[2], solid.get(loose[j]), 'link');
            solid.set(mk, solid.get(loose[j]));
            done = true; fixed++;
          }
        }
        if (!done) {
          for (var yy = y2 - 1; yy >= -8; yy--) {
            var dk = lk(x2, yy, z2);
            if (conn.has(dk) || yy <= 0) break;
            if (!solid.has(dk) && PLAN.get(dk) !== 0) { P(x2, yy, z2, solid.get(loose[j]), 'link'); solid.set(dk, solid.get(loose[j])); fixed++; }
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
      var cant = !!CANT[lx + ',' + lz];
      var byRel = {};
      var lowSolid = 999;
      for (var i = 0; i < list.length; i++) { byRel[list[i][0]] = list[i]; if (list[i][1] && list[i][0] < lowSolid) lowSolid = list[i][0]; }
      if (!cant) {
        /* rooted foundation: fill from below natural ground up to rel 0 */
        var planBottom = list.length ? list[0][0] : 0;
        var bottomY = Math.max(1, Math.min(nat - 3, FY + Math.min(planBottom, -7)));
        for (var y = bottomY; y <= FY; y++) {
          var rel = y - FY;
          var e = byRel[rel];
          if (e) {
            if (e[1] === 0) { if (y <= nat) put(wx, y, wz, getv(wx, y, wz) || BLACK); }
            else put(wx, y, wz, e[1]);
          } else {
            var cur = getv(wx, y, wz);
            if (!cur || LIQ[cur] || PLANTB[cur] || TREEB[cur]) put(wx, y, wz, y >= FY - 2 ? DEEP : BLACK);
            else if (y > nat) put(wx, y, wz, y >= FY - 2 ? DEEP : BLACK);
          }
        }
      } else {
        /* cantilevered prow: write only planned corbel blocks, keep the drop-off open beneath */
        for (var yc0 = 0; yc0 < list.length; yc0++) {
          if (list[yc0][0] > 0) continue;
          var yb = FY + list[yc0][0];
          if (yb >= 1 && list[yc0][1]) put(wx, yb, wz, list[yc0][1]);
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
      if (cant) {
        /* open air under the corbels down to the terrain so the prow reads as jutting over the cliff */
        var under = FY + (lowSolid === 999 ? TF : lowSolid) - 1;
        for (var yu = under; yu > nat; yu--) {
          if (yu < 1 || yu > 88) continue;
          if (written[yu]) continue;
          var ub = getv(wx, yu, wz);
          if (ub && !isPlaced(wx, yu, wz)) put(wx, yu, wz, 0);
        }
        if (topPlan > maxTop) maxTop = topPlan;
        continue;
      }
      var clearTo = Math.min(H - 2, Math.max(FY + Math.max(highest, 0), nat) + 10);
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
    var st = U.stairTop || [-3, TF, 0];
    var pts = [
      pt('approach', 0, 1, 50),
      pt('causeway', 0, 3, 38),
      pt('forecourt', 0, FL + 1, 19),
      pt('portal', 0, FL + 1, HR),
      pt('hall', 0, FL + 1, 8),
      pt('altar', 3, FL + 1, 0),
      pt('stair_foot', SCX + 4, FL + 1, 1),
      pt('stair_top', st[0], st[1] + 1, st[2]),
      pt('terrace', 0, TF + 1, 6),
      pt('prow', 0, TF + 1, PROW_START - 4),
      pt('prow_tip', 0, TF + 1, PROW_START - PROW_LEN + 2)
    ];
    U.points = pts;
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
    var cry = 0, gold = 0, glow = 0, cw = 0, hall = 0, st = 0, ter = 0, prow = 0, sp = 0;
    PLAN.forEach(function (b, k) {
      if (!b) return;
      if (b === CRY) cry++;
      if (b === GOLD) gold++;
      if (b === GLOW) glow++;
      var kd = KIND.get(k) || '';
      if (kd === 'causeway' || kd === 'kerb' || kd === 'pylon' || kd === 'obelisk') cw++;
      else if (kd === 'hall' || kd === 'floor' || kd === 'rib' || kd === 'window' || kd === 'dais' || kd === 'altar' || kd === 'ring') hall++;
      else if (kd === 'stair' || kd === 'newel') st++;
      else if (kd === 'terrace' || kd === 'battlement' || kd === 'sight' || kd === 'oculus') ter++;
      else if (kd === 'prow') prow++;
      else if (kd === 'spire') sp++;
    });
    U.crystalBlocks = cry; U.goldBlocks = gold; U.glowBlocks = glow;
    U.causewayCells = cw; U.hallCells = hall; U.stairCells = st; U.terraceCells = ter; U.prowCells = prow; U.spireCells = sp;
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
    o.points = U.points.slice();
    o.drawCalls = 0; o.lights = 0; o.rafLoops = 0;
    o.journal = ORIG.size;
    return o;
  };
  function standY(x, z, hint) {
    var ty = hint;
    for (var yy = Math.min(H - 3, hint + 8); yy >= Math.max(1, hint - 10); yy--) {
      if (getv(x, yy, z) && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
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
