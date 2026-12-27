
/* GLX-ICE-WALL-GATE-BLOCKS-374: Ice Wall Glacial Fortress Gate built from REAL 1x1x1 Glencraft world blocks.
   Monumental carved glacial gateway piercing the Ice Wall ring toward the Outer Realms:
   - Pointed stepped ice-and-deepslate gateway arch, 9 wide walkable passage, 16+ high, deepslate ribs, packed-snow buttresses,
     cyan-crystal icicle / serac teeth along the soffit and crown
   - Twin octagonal frozen bastions flanking the gateway, crenellated deepslate battlements, recessed glacial embrasures,
     frozen watch-chambers, jagged packed-snow / crystal glacier crowns
   - Broad stepped deepslate-and-snow ceremonial staircase (step 1) up to and straight through the gateway,
     interior spiral staircases (step 1) up to the bastion battlements and the bridge-walk over the gate
   - Stepped glacial wall wings with serac buttresses blending into the Ice Wall / snow ridge
   Lazy proximity stamping: the site is located once the world is ready, 0 blocks written until the player is within 140 blocks
   or teleportTo() is called. Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noIceWallGate374=1, window.__noIceWallGate374, localStorage.glen_noicewallgate374 === '1'. */
(function glxIceWallGateBlocks374(WIN) {
  'use strict';
  if (!WIN || WIN.__iceWallGate374) return;

  var U = WIN.__iceWallGate374 = {
    ver: 'ice-wall-gate-blocks-374', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, bastions: 0, archHeight: 0, passageWidth: 0, passageClear: 0, wallWings: 0, stairCells: 0, bridgeCells: 0,
    crystalBlocks: 0, stamped: 0, outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0, rafLoops: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', facing: '', siteRadius: null, iceIn: null, iceOut: null,
    roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 140, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noIceWallGate374) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noIceWallGate374=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_noicewallgate374') === '1') return true; } catch (_) {}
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

  var CS = [], SP = null;
  var FOOT = 58;
  function busyHits(cx, cz, face) {
    var n = 0, wet = 0;
    for (var a = -FOOT; a <= FOOT; a += 4) for (var b = -44; b <= 44; b += 4) {
      var x, z;
      if (face === 'n' || face === 's') { x = cx + a; z = cz + b; } else { x = cx + b; z = cz + a; }
      if (onRoad(x, z) || packBusy(x, z)) n++;
      if (waterTop(x, z)) wet++;
      else { var t = getv(x, naturalTop(x, z), z); if (t && LIQ[t]) wet++; }
    }
    return n + wet * 2;
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i].x, cz - CS[i].z); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function flatScore(cx, cz) {
    var vals = [];
    for (var dx = -40; dx <= 40; dx += 8) for (var dz = -30; dz <= 30; dz += 8) vals.push(naturalTop(cx + dx, cz + dz));
    return Math.max.apply(null, vals) - Math.min.apply(null, vals);
  }
  function regionAt(x, z) { try { return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) { return ''; } }

  var FACE = 'n';
  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var cands = [];
    if (discOn()) {
      var c = discCenter(), R = discRadii();
      var rm = (R.iceIn + R.iceOut) / 2;
      U.iceIn = +R.iceIn.toFixed(1); U.iceOut = +R.iceOut.toFixed(1);
      U.mapMode = 'disc';
      /* cardinal points keep the gate axis-aligned with the ring so every block stays a crisp cube column */
      var dirs = [['n', 0, -1], ['s', 0, 1], ['e', 1, 0], ['w', -1, 0]];
      for (var d = 0; d < dirs.length; d++) {
        for (var off = 0; off <= 6; off++) {
          var shift = (off === 0 ? 0 : (off % 2 ? 1 : -1) * Math.ceil(off / 2) * 12);
          var bx = c[0] + dirs[d][1] * rm, bz = c[1] + dirs[d][2] * rm;
          var cx, cz;
          if (dirs[d][1] === 0) { cx = Math.round(bx + shift); cz = Math.round(bz); }
          else { cx = Math.round(bx); cz = Math.round(bz + shift); }
          cands.push({ x: cx, z: cz, face: dirs[d][0], pen: d * 3 + off, r: rm });
        }
      }
    } else {
      U.mapMode = 'fallback';
      U.region = 'northern_snow_ridge';
      var px = SP ? SP[0] : W / 2;
      var baseX = Math.round(clamp(px, FOOT + 4, W - FOOT - 5));
      var baseZ = Math.round(clamp(Math.min(SP ? SP[1] : D / 2, D / 2) - 90, 46, D - 47));
      if (baseZ < 46) baseZ = 46;
      for (var k = 0; k < 40; k++) {
        var sx = (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 8);
        var cx2 = Math.round(clamp(baseX + sx, FOOT + 4, W - FOOT - 5));
        for (var zz = 0; zz < 3; zz++) {
          var cz2 = Math.round(clamp(baseZ + zz * 10, 46, D - 47));
          cands.push({ x: cx2, z: cz2, face: 'n', pen: k + zz * 2, r: null });
        }
      }
    }
    var best = null, bestScore = Infinity;
    for (var i = 0; i < cands.length; i++) {
      var cd = cands[i];
      if (U.mapMode !== 'disc' && (cd.x < FOOT + 2 || cd.x > W - FOOT - 3 || cd.z < 44 || cd.z > D - 45)) continue;
      if (spawnDist(cd.x, cd.z) < 40 + FOOT) continue;
      if (clearOfCastles(cd.x, cd.z) < 36 + FOOT) continue;
      var hits = busyHits(cd.x, cd.z, cd.face);
      if (hits > 0) continue;
      var fs = U.mapMode === 'disc' ? 0 : flatScore(cd.x, cd.z);
      var score = cd.pen + fs * 3;
      if (score < bestScore) { bestScore = score; best = cd; }
    }
    if (!best) {
      best = cands[0];
      U.placementMode = 'target_relaxed';
    } else U.placementMode = best.pen === 0 ? (U.mapMode === 'disc' ? 'ice_wall_north' : 'north_snow_ridge') : 'shifted_clear';
    FACE = best.face;
    U.facing = FACE;
    if (U.mapMode === 'disc') { U.region = regionAt(best.x, best.z); U.siteRadius = +Math.hypot(best.x - discCenter()[0], best.z - discCenter()[1]).toFixed(1); }
    U.minSpawnDist = +spawnDist(best.x, best.z).toFixed(1);
    var cc = clearOfCastles(best.x, best.z);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return [best.x, best.z];
  }

  /* local -> world. local +lz points to the inner (approach) side, local -lz to the Outer Realms. */
  function l2w(lx, lz) {
    if (FACE === 'n') return [CX + lx, CZ + lz];
    if (FACE === 's') return [CX - lx, CZ - lz];
    if (FACE === 'e') return [CX - lz, CZ + lx];
    return [CX + lz, CZ - lx];
  }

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

  var FLOOR = 3;      /* passage floor block rel y */
  var DECK = 33;      /* battlement / bridge deck floor block rel y */
  var WALLZ = 9;      /* glacial wall half depth */
  var MAXREL = 44;

  function iceMix(x, y, z, salt) {
    /* clean glacial ice: packed-snow body, calm horizontal strata of dark stone / slate every 7 courses,
       cyan crystal only as short deliberate veins clustered along a few strata */
    var course = ((y % 7) + 7) % 7;
    var band = Math.floor(y / 7);
    var run = hsh(Math.floor(x / 4) + band * 3, Math.floor(z / 4) - band * 2, salt || 4);
    if (course === 0 && y > 1 && run > 0.42) return run > 0.8 ? DARK : DCOBBLE;
    if (course === 3 && run > 0.86) return CRY;
    if (course === 5 && run < 0.06) return SLATE;
    return PACK;
  }
  function stoneMix(x, y, z, salt) {
    var h = hsh(Math.floor(x / 2) + Math.floor(y / 2), Math.floor(z / 2) * 3, salt || 6);
    if (h > 0.8) return DBRICK;
    if (h > 0.45) return DEEP;
    if (h > 0.2) return DARK;
    return DCOBBLE;
  }

  function octIn(dx, dz, r) {
    var ax = Math.abs(dx), az = Math.abs(dz);
    var k = r === 9 ? 13 : r === 8 ? 12 : r === 7 ? 10 : r === 6 ? 9 : r === 5 ? 7 : r === 4 ? 6 : r + Math.floor(r * 0.45);
    return ax <= r && az <= r && ax + az <= k;
  }

  var COUNTS = {};
  var TREADS = [];
  var TREADS = [];

  function wallWingTop(ax) {
    /* stepped glacial wall wings beyond the bastions */
    if (ax <= 28) return 30;
    var t = ax - 28;
    var top = 29 - Math.floor(t * 0.62);
    var jag = Math.floor(hsh(ax, 1, 21) * 3) - 1;
    if (t % 5 === 0) jag += 2;
    return Math.max(6, top + jag);
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map();
    COUNTS = { bastions: 0, stairs: 0, bridge: 0, crystal: 0, wings: 0 };
    TREADS = [];
    var x, y, z, ax;

    /* 1. glacial wall body across the gate, with stepped wings */
    for (x = -56; x <= 56; x++) {
      ax = Math.abs(x);
      var top = ax <= 28 ? 30 : wallWingTop(ax);
      var hz = ax <= 28 ? WALLZ : (ax <= 40 ? 8 : ax <= 50 ? 7 : 5);
      if (ax > 28) COUNTS.wings = 2;
      for (z = -hz; z <= hz; z++) {
        var edge = Math.abs(z) === hz;
        var tt = top;
        if (edge && ax > 28) tt = top - 1;
        /* stepped batter: upper courses step back */
        for (y = -7; y <= tt; y++) {
          if (y > tt - 3 && Math.abs(z) > hz - 1 && ax > 30 && hsh(x, z + y, 3) > 0.7) continue;
          var b = iceMix(x, y, z, 4);
          if (y <= 0) b = hsh(x, z + y, 8) > 0.5 ? DCOBBLE : (hsh(x, z, y) > 0.5 ? DARK : DEEP);
          if (y === tt) b = hsh(x, z, 9) > 0.82 ? CRY : PACK;
          P(x, y, z, b, ax > 28 ? 'wing' : 'wall');
        }
        /* crenellations on wing tops */
        if (ax > 29 && ((x + 64) % 3 === 0)) {
          P(x, tt + 1, hz, stoneMix(x, tt, hz, 2), 'crenel');
          P(x, tt + 1, -hz, stoneMix(x, tt, hz, 3), 'crenel');
          if ((x + 64) % 6 === 0) { P(x, tt + 2, hz, PACK, 'crenel'); }
        }
      }
    }

    /* 2. serac buttresses on both faces of the wings and beside the gate */
    var butt = [-52, -45, -38, -31, 31, 38, 45, 52, -8, 8];
    for (var bi = 0; bi < butt.length; bi++) {
      var bx = butt[bi];
      ax = Math.abs(bx);
      var wt = ax <= 28 ? 26 : wallWingTop(ax);
      var bhz = ax <= 28 ? WALLZ : (ax <= 40 ? 8 : ax <= 50 ? 7 : 5);
      var bh = Math.max(5, wt - 2 - (bi % 3));
      var wide = ax <= 28 ? 1 : 1;
      for (var s = -1; s <= 1; s += 2) {
        for (var d = 1; d <= 4; d++) {
          var hgt = bh - (d - 1) * Math.ceil(bh / 5);
          if (d === 4) hgt = Math.min(hgt, 5);
          for (var w = -wide; w <= wide; w++) {
            if (Math.abs(w) === wide && d >= 3) continue;
            for (y = -6; y <= hgt; y++) {
              var zz = s * (bhz + d);
              var bb = y <= 0 ? DCOBBLE : iceMix(bx + w, y, zz, 5);
              if (y === hgt) bb = (d === 1 && hsh(bx + w, zz, 12) > 0.6) ? CRY : PACK;
              P(bx + w, y, zz, bb, 'buttress');
            }
          }
        }
        /* serac crown spike */
        P(bx, bh + 1, s * (bhz + 1), PACK, 'serac');
        P(bx, bh + 2, s * (bhz + 1), CRY, 'crystal');
      }
    }

    /* 3. central gatehouse mass above the arch, between the bastions */
    for (x = -11; x <= 11; x++) {
      ax = Math.abs(x);
      for (z = -WALLZ - 1; z <= WALLZ + 1; z++) {
        var gt = 31;
        if (Math.abs(z) === WALLZ + 1 && ax > 9) continue;
        for (y = 20; y <= gt; y++) {
          if (!solidP(x, y, z) || y >= 20) P(x, y, z, iceMix(x, y, z, 7), 'gatehouse');
        }
      }
    }

    /* 4. twin octagonal bastions */
    var BC = [-19, 19];
    for (var q = 0; q < 2; q++) buildBastion(BC[q], q);
    COUNTS.bastions = 2;

    /* 5. carve the gateway passage and pointed arch */
    carveArch();

    /* 6. ceremonial stairs approach and rear descent */
    buildCauseway();

    /* 7. bridge-walk over the gate + interior stairs */
    buildBridge();
    for (var q2 = 0; q2 < 2; q2++) buildBastionInterior(BC[q2], q2);

    /* 8. arch dressing: ribs, soffit teeth, crown */
    dressArch();
  }

  function buildBastion(cx, idx) {
    var y, dx, dz;
    for (dx = -10; dx <= 10; dx++) for (dz = -10; dz <= 10; dz++) {
      var x = cx + dx, z = dz;
      for (y = -8; y <= DECK + 1; y++) {
        var r = 9;
        if (y <= 2) r = 10;
        else if (y <= 6) r = 9;
        if (!octIn(dx, dz, r)) continue;
        var b;
        if (y <= 1) b = hsh(x, z + y, 14) > 0.5 ? DCOBBLE : DARK;
        else if (y <= 3) b = stoneMix(x, y, z, 15);
        else b = iceMix(x, y, z, 16 + idx);
        /* deepslate pilaster strips on the octagon corners / faces */
        var face = (Math.abs(dx) === r) || (Math.abs(dz) === r) || (Math.abs(dx) + Math.abs(dz) === (r === 9 ? 13 : r === 10 ? 14 : 13));
        if (face && y > 3 && y < DECK - 1) {
          var stripe = (Math.abs(dx) === r && (Math.abs(dz) % 4 === 0)) || (Math.abs(dz) === r && (Math.abs(dx) % 4 === 0));
          if (stripe) b = stoneMix(x, y, z, 17);
          if (((y - 4) % 8) === 0) b = stoneMix(x, y, z, 18); /* string course */
        }
        P(x, y, z, b, 'bastion');
      }
    }
  }

  function soffit(ax) {
    /* pointed stepped arch: clear height above the passage floor */
    if (ax <= 0) return FLOOR + 21;
    if (ax === 1) return FLOOR + 20;
    if (ax === 2) return FLOOR + 19;
    if (ax === 3) return FLOOR + 17;
    return FLOOR + 15;
  }

  function carveArch() {
    for (var x = -4; x <= 4; x++) {
      var top = soffit(Math.abs(x));
      for (var z = -WALLZ - 2; z <= WALLZ + 2; z++) {
        for (var y = FLOOR + 1; y <= top; y++) P(x, y, z, 0, 'passage');
      }
    }
    /* passage floor: dressed deepslate slabs */
    for (var x2 = -4; x2 <= 4; x2++) for (var z2 = -WALLZ - 2; z2 <= WALLZ + 2; z2++) {
      P(x2, FLOOR, z2, ((x2 + z2) & 1) ? DEEP : (hsh(x2, z2, 19) > 0.7 ? DBRICK : SLATE), 'floor');
    }
  }

  function dressArch() {
    /* deepslate arch ring (voussoirs) on the front and rear faces, following the pointed soffit */
    var faces = [WALLZ, -WALLZ, WALLZ + 1, -(WALLZ + 1)];
    for (var f = 0; f < faces.length; f++) {
      var z = faces[f];
      if (Math.abs(z) > WALLZ) continue;
      for (var x = -6; x <= 6; x++) {
        var ax = Math.abs(x);
        if (ax <= 4) {
          var s = soffit(ax);
          P(x, s + 1, z, (ax % 2 === 0) ? DBRICK : DEEP, 'rib');
          if (Math.abs(z) === WALLZ) P(x, s + 2, z, ax === 0 ? CRY : stoneMix(x, s, z, 22), 'rib');
        } else {
          for (var y = FLOOR + 1; y <= FLOOR + 16; y++) P(x, y, z, (y % 3 === 0) ? DBRICK : DEEP, 'rib');
        }
      }
      /* jamb bases */
      for (var sx = -1; sx <= 1; sx += 2) for (var y2 = FLOOR + 1; y2 <= FLOOR + 3; y2++) { P(sx * 5, y2, z, DBRICK, 'rib'); P(sx * 6, y2, z, DCOBBLE, 'rib'); }
    }
    /* deepslate ribs across the tunnel soffit every 4 blocks */
    for (var zz = -WALLZ + 2; zz <= WALLZ - 2; zz += 4) {
      for (var x3 = -4; x3 <= 4; x3++) {
        var s3 = soffit(Math.abs(x3));
        P(x3, s3 + 1, zz, DEEP, 'rib');
        if (Math.abs(x3) === 4) for (var y3 = FLOOR + 1; y3 <= s3; y3++) if (y3 % 1 === 0 && Pg(4 * (x3 < 0 ? -1 : 1) + 0, y3, zz) !== undefined) P(x3 + (x3 < 0 ? -1 : 1), y3, zz, (y3 % 4 === 0) ? DBRICK : DEEP, 'rib');
      }
    }
    /* cyan-crystal icicle / serac teeth hanging from the soffit, only at the tunnel mouths and only 1-2 long so the passage stays 14+ clear */
    for (var m = 0; m < 4; m++) {
      var mz = [WALLZ, WALLZ - 1, -WALLZ, -WALLZ + 1][m];
      for (var x4 = -4; x4 <= 4; x4++) {
        var ax4 = Math.abs(x4);
        if (ax4 === 0 || ax4 === 2) continue;
        var s4 = soffit(ax4);
        var len = (ax4 === 4) ? 1 : (hsh(x4, mz, 23) > 0.5 ? 2 : 1);
        for (var d = 1; d <= len; d++) P(x4, s4 - d + 1, mz, CRY, 'icicle');
      }
    }
    /* monumental pointed stepped crown over the gate, rising above the bridge parapet, deepslate ribbed edges, crystal apex and serac teeth */
    for (var zc = -(WALLZ + 1); zc <= WALLZ + 1; zc++) {
      if (Math.abs(zc) < WALLZ - 2) continue; /* keep the bridge-walk between the faces open */
      var faceC = Math.abs(zc) >= WALLZ;
      for (var x5 = -9; x5 <= 9; x5++) {
        var a5 = Math.abs(x5);
        var topC = a5 <= 1 ? 41 : a5 <= 2 ? 39 : a5 <= 4 ? 37 : a5 <= 6 ? 35 : a5 <= 8 ? 33 : 32;
        if (!faceC && zc % 3 !== 0 && a5 > 6) topC = Math.min(topC, 33);
        for (var y5 = 32; y5 <= topC; y5++) {
          var b5;
          if (y5 === topC) b5 = PACK;
          else if (faceC && (a5 === 9 || a5 === 6 || a5 === 3) ) b5 = (y5 % 2 === 0) ? DEEP : DBRICK;
          else if (faceC && y5 === 33) b5 = DBRICK;
          else b5 = iceMix(x5, y5, zc, 25);
          P(x5, y5, zc, b5, 'crown');
        }
        if (faceC) {
          if (a5 === 0) { P(0, 42, zc, CRY, 'crystal'); P(0, 43, zc, CRY, 'crystal'); }
          else if (a5 === 2) P(x5, topC + 1, zc, CRY, 'crystal');
          else if (a5 === 5) P(x5, topC + 1, zc, PACK, 'crown');
          else if (a5 === 7) P(x5, topC + 1, zc, CRY, 'crystal');
        }
      }
    }
    /* crystal keystone under the apex on both faces */
    P(0, soffit(0) + 2, WALLZ, CRY, 'crystal');
    P(0, soffit(0) + 2, -WALLZ, CRY, 'crystal');
  }

  function causewayHeight(az) {
    /* az = distance from centre along the passage axis, approach side positive */
    var a = Math.abs(az);
    if (a <= 24) return FLOOR;
    if (a <= 27) return 2;
    if (a <= 30) return 1;
    return 0;
  }

  function buildCauseway() {
    for (var z = -40; z <= 42; z++) {
      var az = Math.abs(z);
      if (az <= WALLZ) continue;
      var h = causewayHeight(z);
      var hw = az <= 24 ? 5 : az <= 34 ? 6 : 7;
      for (var x = -hw; x <= hw; x++) {
        var axx = Math.abs(x);
        for (var y = -6; y <= h; y++) {
          var b;
          if (y === h) {
            var edge = axx >= hw - 0;
            if (edge) b = stoneMix(x, y, z, 27);
            else if (axx === 0) b = (az % 6 === 0) ? CRY : DEEP;
            else if (axx === hw - 1) b = DBRICK;
            else b = (hsh(Math.floor(x / 2), Math.floor(z / 2), 29) > 0.78) ? SLATE : PACK;
          } else if (y >= h - 1) b = stoneMix(x, y, z, 31);
          else b = hsh(x, y + z, 32) > 0.5 ? DCOBBLE : DARK;
          P(x, y, z, b, y === h ? 'stair' : 'stairbase');
        }
        /* low kerb walls flanking the causeway, stepped with it */
        if (axx === hw) {
          P(x, h + 1, z, (az % 4 === 0) ? stoneMix(x, h, z, 33) : PACK, 'kerb');
          if (az % 8 === 0) { P(x, h + 2, z, stoneMix(x, h, z, 34), 'kerb'); P(x, h + 3, z, CRY, 'crystal'); }
        }
      }
    }
    /* clear air above the causeway walking surface */
    for (var z2 = -40; z2 <= 42; z2++) {
      if (Math.abs(z2) <= WALLZ) continue;
      var h2 = causewayHeight(z2);
      var hw2 = Math.abs(z2) <= 24 ? 5 : Math.abs(z2) <= 34 ? 6 : 7;
      for (var x2 = -hw2 + 1; x2 <= hw2 - 1; x2++) for (var y2 = h2 + 1; y2 <= h2 + 4; y2++) {
        if (solidP(x2, y2, z2) && KIND.get(lk(x2, y2, z2)) !== 'buttress') continue;
        P(x2, y2, z2, 0, 'air');
      }
    }
  }

  function buildBridge() {
    /* walkable bridge-walk over the gate between the bastions, deck at DECK */
    for (var x = -12; x <= 12; x++) {
      for (var z = -2; z <= 2; z++) {
        var az = Math.abs(z);
        if (az <= 1) {
          P(x, DECK, z, ((x + z) & 1) ? DEEP : (hsh(x, z, 35) > 0.6 ? SLATE : DBRICK), 'bridge');
          for (var y = DECK + 1; y <= DECK + 4; y++) P(x, y, z, 0, 'air');
          COUNTS.bridge++;
        } else {
          /* parapet with crenellations */
          P(x, DECK, z, stoneMix(x, DECK, z, 36), 'parapet');
          P(x, DECK + 1, z, ((x + 40) % 2 === 0) ? stoneMix(x, DECK, z, 37) : PACK, 'parapet');
          if ((x + 40) % 4 === 0) P(x, DECK + 2, z, PACK, 'parapet');
        }
      }
      /* support corbels under the bridge edges */
      if (Math.abs(x) <= 10) { P(x, DECK - 1, 2, iceMix(x, DECK, 2, 38), 'bridge'); P(x, DECK - 1, -2, iceMix(x, DECK, -2, 38), 'bridge'); }
    }
  }

  function ringPath(cx) {
    /* ordered 4-connected loop of interior cells hugging the bastion wall */
    var inside = function (dx, dz) { return octIn(dx, dz, 6); };
    var ring = [];
    for (var dx = -7; dx <= 7; dx++) for (var dz = -7; dz <= 7; dz++) {
      if (!inside(dx, dz)) continue;
      var edge = false;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) if (!inside(dx + nb[i][0], dz + nb[i][1])) edge = true;
      if (edge) ring.push([dx, dz]);
    }
    ring.sort(function (a, b) { return Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]); });
    var path = [];
    for (var k = 0; k < ring.length; k++) {
      var a = ring[k], b = ring[(k + 1) % ring.length];
      path.push(a);
      if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 2) {
        var c1 = [b[0], a[1]], c2 = [a[0], b[1]];
        var pick = inside(c1[0], c1[1]) ? c1 : c2;
        path.push(pick);
      }
    }
    return path;
  }

  function buildBastionInterior(cx, idx) {
    var dx, dz, y;
    var inside = function (a, b) { return octIn(a, b, 6); };
    /* frozen watch-chamber: hollow interior above the chamber floor */
    for (dx = -6; dx <= 6; dx++) for (dz = -6; dz <= 6; dz++) {
      if (!inside(dx, dz)) continue;
      P(cx + dx, FLOOR, dz, ((dx + dz) & 1) ? DEEP : (hsh(cx + dx, dz, 39) > 0.7 ? SLATE : DARK), 'chamberfloor');
      for (y = FLOOR + 1; y <= DECK - 1; y++) P(cx + dx, y, dz, 0, 'chamber');
    }
    /* doorway from the gateway passage into the chamber, through the pier */
    var dir = cx < 0 ? 1 : -1; /* toward the gate */
    var x0 = cx < 0 ? -12 : 5, x1 = cx < 0 ? -5 : 12;
    for (var x = x0; x <= x1; x++) for (dz = -1; dz <= 1; dz++) {
      for (y = FLOOR + 1; y <= FLOOR + 5; y++) P(x, y, dz, 0, 'door');
      P(x, FLOOR, dz, ((x + dz) & 1) ? DEEP : SLATE, 'floor');
    }
    /* doorway lintel */
    for (var xd = x0; xd <= x1; xd++) for (var zd = -1; zd <= 1; zd++) P(xd, FLOOR + 6, zd, DBRICK, 'rib');

    /* spiral staircase around the chamber wall, step height 1 */
    var path = ringPath(cx);
    /* rotate path so it starts next to the doorway (inner side, toward the gate) */
    var startIdx = 0, bestD = 1e9;
    for (var i = 0; i < path.length; i++) {
      var d = Math.abs(path[i][0] - dir * 6) + Math.abs(path[i][1]);
      if (d < bestD) { bestD = d; startIdx = i; }
    }
    var ordered = path.slice(startIdx).concat(path.slice(0, startIdx));
    var h = FLOOR; /* first tread at chamber floor level */
    var last = null;
    var n = ordered.length;
    for (var s = 0; s < n; s++) {
      var c = ordered[s];
      if (s > 0 && h < DECK - 1) h++;
      var sx = cx + c[0], sz = c[1];
      for (y = FLOOR; y <= h; y++) {
        var b = y === h ? (((s & 1) ? DEEP : SLATE)) : (y % 5 === 0 ? DBRICK : stoneMix(sx, y, sz, 40));
        P(sx, y, sz, b, 'stair');
      }
      for (y = h + 1; y <= Math.min(DECK + 4, h + 4); y++) {
        if (y === DECK && false) continue;
        P(sx, y, sz, 0, 'stairair');
      }
      COUNTS.stairs++;
      TREADS.push([sx, sz, h, cx]);
      last = [sx, h, sz, c[0], c[1]];
      if (h >= DECK - 1) {  }
    }
    /* deck: fill the bastion top as a walkable floor */
    for (dx = -7; dx <= 7; dx++) for (dz = -7; dz <= 7; dz++) {
      if (!octIn(dx, dz, 7)) continue;
      P(cx + dx, DECK, dz, ((dx + dz) & 1) ? DEEP : (hsh(cx + dx, dz, 41) > 0.65 ? SLATE : DBRICK), 'deck');
    }
    /* re-open stair headroom where the deck covered the top treads: the last treads rise to DECK-1, so carve the deck cell above them and the player steps up onto the deck */
    /* stairwell exit: open every high tread through the deck so each step keeps 2 clear blocks of headroom */
    for (var t = 0; t < TREADS.length; t++) {
      if (TREADS[t][3] !== cx) continue;
      if (TREADS[t][2] >= DECK - 3) {
        for (y = TREADS[t][2] + 1; y <= DECK + 3; y++) P(TREADS[t][0], y, TREADS[t][1], 0, 'stairair');
      }
    }
    /* open the course above the deck inside the parapet so the deck itself is the walking surface */
    for (dx = -7; dx <= 7; dx++) for (dz = -7; dz <= 7; dz++) {
      if (!octIn(dx, dz, 7)) continue;
      for (y = DECK + 1; y <= DECK + 3; y++) if (solidP(cx + dx, y, dz) && KIND.get(lk(cx + dx, y, dz)) !== 'glaciercrown') P(cx + dx, y, dz, 0, 'deckair');
    }
    /* battlement parapet on the outer octagon ring */
    for (dx = -9; dx <= 9; dx++) for (dz = -9; dz <= 9; dz++) {
      if (!octIn(dx, dz, 9) || octIn(dx, dz, 7)) continue;
      var x2 = cx + dx;
      P(x2, DECK + 1, dz, stoneMix(x2, DECK, dz, 42), 'parapet');
      var merlon = ((dx + dz + 40) % 2 === 0);
      if (merlon) P(x2, DECK + 2, dz, hsh(x2, dz, 43) > 0.7 ? PACK : stoneMix(x2, DECK, dz, 44), 'parapet');
    }
    /* recessed glacial embrasures: niches cut into the outer wall faces at two heights */
    var emb = [[0, 9], [0, -9], [9, 0], [-9, 0]];
    for (var e = 0; e < emb.length; e++) {
      for (var lv = 0; lv < 2; lv++) {
        var ey = lv ? 24 : 13;
        var ex = emb[e][0], ez = emb[e][1];
        var nx = Math.sign(ex), nz = Math.sign(ez);
        for (var dd = 0; dd <= 1; dd++) {
          for (y = ey; y <= ey + 3; y++) P(cx + ex - nx * dd, y, ez - nz * dd, 0, 'embrasure');
        }
        P(cx + ex - nx * 2, ey - 1, ez - nz * 2, SLATE, 'embrasure');
      }
    }
    /* jagged glacier crown: chunky stepped packed-snow serac towers on the parapet ring, crystal tips, uneven heights */
    var corners = [[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]];
    for (var k = 0; k < corners.length; k++) {
      var kx = cx + corners[k][0], kz = corners[k][1];
      var cardinal = k < 4;
      var tall = (cardinal ? 7 : 5) + Math.floor(hsh(kx, kz, 45) * 3);
      for (var up = 0; up <= tall; up++) {
        var y = DECK + 2 + up;
        var cells;
        if (up < 3) cells = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
        else if (up < tall - 2) cells = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
        else if (up < tall) cells = [[0, 0], [1, 0]];
        else cells = [[0, 0]];
        for (var ci = 0; ci < cells.length; ci++) {
          var px = kx + cells[ci][0], pz = kz + cells[ci][1];
          /* stay on the parapet ring, never over the walkable deck */
          var ddx = px - cx, ddz = pz;
          if (octIn(ddx, ddz, 7)) continue;
          if (!octIn(ddx, ddz, 10)) continue;
          P(px, y, pz, (up > 1 && hsh(px, pz + y, 46) > 0.88) ? CRY : PACK, 'glaciercrown');
        }
      }
      P(kx, DECK + 3 + tall, kz, CRY, 'crystal');
    }
    /* central frozen watch-chamber roof lantern? no: keep the deck open. Add a crystal beacon block cluster on the inner parapet corners only */
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, FY = 44, SITE = null, seenWorld = null;
  function medianGround() {
    var vals = [];
    for (var a = -40; a <= 40; a += 8) for (var b = -30; b <= 30; b += 10) {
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
  function place() {
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    FY = medianGround();
    if (FY + MAXREL > 88) FY = 88 - MAXREL;
    buildPlan();
    connectPlan();
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); var ck = p[0] + ',' + p[2]; (cols[ck] = cols[ck] || []).push([+p[1], b, KIND.get(k) || '']); });
    var blockCount = 0, maxTop = FY, minRel = 0;
    var keys = Object.keys(cols);
    for (var ci = 0; ci < keys.length; ci++) {
      var cp = keys[ci].split(','), lx = +cp[0], lz = +cp[1];
      var w = l2w(lx, lz), wx = w[0], wz = w[1];
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = naturalTop(wx, wz);
      var list = cols[keys[ci]].sort(function (a, b) { return a[0] - b[0]; });
      /* foundation: fill from below the lower of natural ground / plan bottom up to rel 0 */
      var planBottom = list.length ? list[0][0] : 0;
      var bottomY = Math.max(1, Math.min(nat - 2, FY + Math.min(planBottom, -6)));
      var byRel = {};
      for (var i = 0; i < list.length; i++) byRel[list[i][0]] = list[i];
      for (var y = bottomY; y <= FY; y++) {
        var rel = y - FY;
        var e = byRel[rel];
        if (e) {
          if (e[1] === 0) put(wx, y, wz, y === nat ? getv(wx, y, wz) : (getv(wx, y, wz) || PACK));
          else put(wx, y, wz, e[1]);
        } else if (y <= nat || y <= FY) {
          var cur = getv(wx, y, wz);
          if (!cur || LIQ[cur] || PLANTB[cur] || TREEB[cur]) put(wx, y, wz, y >= FY - 2 ? PACK : STONE);
          else if (y > nat) put(wx, y, wz, PACK);
        }
      }
      /* above floor */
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
      /* clear natural terrain / trees above the column that the plan does not occupy, within the footprint only when the column is part of the build */
      var clearTo = Math.min(H - 2, Math.max(FY + Math.max(highest, 0), nat) + 14);
      var surfKind = list.length ? list[list.length - 1] : null;
      for (var yc = FY + 1; yc <= clearTo; yc++) {
        if (written[yc]) continue;
        var ob = getv(wx, yc, wz);
        if (ob && !isPlaced(wx, yc, wz)) put(wx, yc, wz, 0);
      }
      if (topPlan > maxTop) maxTop = topPlan;
    }
    /* blend apron: snow skirt around the footprint so the gate sits in a snow ridge, only replacing ground tops, step-limited */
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
    var pts = [
      pt('approach', 0, FLOOR + 1, 38),
      pt('steps', 0, FLOOR + 1, 20),
      pt('gateway', 0, FLOOR + 1, 0),
      pt('outer_realms', 0, FLOOR + 1, -36),
      pt('west_chamber', -19, FLOOR + 1, 0),
      pt('east_chamber', 19, FLOOR + 1, 0),
      pt('bridge', 0, DECK + 1, 0),
      pt('west_battlement', -19, DECK + 1, 3),
      pt('east_battlement', 19, DECK + 1, 3)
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
    var cry = 0;
    PLAN.forEach(function (b) { if (b === CRY) cry++; });
    U.crystalBlocks = cry;
    U.bastions = COUNTS.bastions; U.wallWings = COUNTS.wings; U.stairCells = COUNTS.stairs; U.bridgeCells = COUNTS.bridge;
    U.passageWidth = 9;
    U.archHeight = soffit(0) - FLOOR;
    U.passageClear = soffit(4) - FLOOR;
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
      if (!ready()) return false;
      if (seenWorld !== world) { seenWorld = world; U.built = 0; U.siteReady = 0; }
      if (!U.siteReady) locate();
      if (!U.built && !isOff()) { U.forced = 1; run(); }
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
