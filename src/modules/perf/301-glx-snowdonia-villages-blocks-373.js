
/* GLX-SNOWDONIA-VILLAGES-BLOCKS-373: Snowdonia Mountain Clansman Villages & Stone Watchtowers built from REAL 1x1x1 Glencraft world blocks.
   - 2 mountain clansman villages (5 cozy stone huts each) on flattened slate terraces cut into the mountainside
   - 3 tall tapered octagonal highland stone watchtowers (about 20 blocks) overlooking the passes, with interior stone stairs to a crenellated parapet
   - Walkable 1-block-step cobble switchback paths and flagged lanes (zero floating stairs)
   - Hut interiors: flagged floor, recessed stone hearth with glowing magma embers, timber ceiling beams, block bed (plank frame + wool bedding)
   - Dry-stone boundary walls, mossy stone well, stacked timber and peat piles
   Lazy proximity stamping: sites are chosen up front, blocks are only written when the player comes within ~120 blocks (or teleportTo(i) is called).
   Native chunk mesher: 0 extra draw calls, 0 dynamic lights, 0 extra requestAnimationFrame loops.
   Off-switches: ?noSnowdoniaVillages373=1, window.__noSnowdoniaVillages373, localStorage.glen_nosnowdoniavillages373 === '1'. */
(function glxSnowdoniaVillagesBlocks373(WIN) {
  'use strict';
  if (!WIN || WIN.__snowdoniaVillages373) return;

  var U = WIN.__snowdoniaVillages373 = {
    ver: 'snowdonia-villages-blocks-373-1', enabled: 1, planned: 0, ticks: 0, stamped: 0,
    blockCount: 0, villages: 0, huts: 0, watchtowers: 0, pathCells: 0, wells: 0, piles: 0, walls: 0, hearths: 0, beds: 0,
    sites: [], points: [], mapMode: '', placementMode: '', roadCellsSkipped: 0, restored: 0, journal: 0,
    minSpawnDist: null, minCastleClearance: null, drawCalls: 0, lights: 0, rafLoops: 0, err: null, ms: 0, liveDisabled: 0,
    proximity: 120
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noSnowdoniaVillages373) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noSnowdoniaVillages373=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nosnowdoniavillages373') === '1') return true; } catch (_) {}
    return false;
  }
  function gv(name) {
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    try { return WIN[name]; } catch (_) { return undefined; }
  }

  var W = 320, H = 90, D = 320, SEA = 31, T = {}, world = null;
  function sync() {
    W = gv('W') || 320; H = gv('H') || 90; D = gv('D') || 320; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 31;
  }
  function ID(x, y, z) { return (x * H + y) * D + z; }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  function getv(x, y, z) {
    if (y < 0) return 3;
    if (y >= H) return 0;
    try { var g = gv('getB'); if (typeof g === 'function') { var r = g(x, y, z); if (r !== undefined && r !== null) return r || 0; } } catch (_) {}
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; var ps = gv('placedSet'); return !!(ps && ps.has(ID(x, y, z))); } catch (_) { return false; }
  }

  /* journal of original blocks so disable() restores the terrain cleanly */
  var ORIG = new Map();
  var HAD_EDIT = new Map();
  var modified = 0, TOUCH = {};
  function rawWrite(x, y, z, v) {
    var ok = false;
    if (inStored(x, z) && world) {
      world[ID(x, y, z)] = v;
      try { var md = gv('markDirty'); if (typeof md === 'function') md(x, z); } catch (_) {}
      ok = true;
    }
    if (!inStored(x, z)) {
      var streamed = false;
      try { streamed = !!(WIN.__c320 && WIN.__c320.edits); } catch (_) {}
      if (!streamed) return false;
      try { var sb = gv('setB'); if (typeof sb === 'function') { sb(x, y, z, v); ok = true; } } catch (_) {}
      try {
        var e = WIN.__c320;
        if (e && e.edits) { if (e.edits.get(x + ',' + y + ',' + z) !== v) { e.edits.set(x + ',' + y + ',' + z, v); e.dirty = 1; } ok = true; }
      } catch (_) {}
    }
    return ok;
  }
  function put(x, y, z, v) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 1 || y >= H - 1) return false;
    if (isPlaced(x, y, z)) return false;
    var k = x + ',' + y + ',' + z;
    var o = getv(x, y, z);
    if (!ORIG.has(k)) {
      ORIG.set(k, o);
      if (!inStored(x, z)) {
        var had = false;
        try { var e0 = WIN.__c320; had = !!(e0 && e0.edits && e0.edits.has(k)); } catch (_) {}
        HAD_EDIT.set(k, had);
      }
    }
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
      if (!inStored(x, z) && HAD_EDIT.get(k) === false) {
        try {
          var e1 = WIN.__c320;
          if (e1 && e1.edits && e1.edits.has(k)) { e1.edits.delete(k); e1.dirty = 1; }
        } catch (_) {}
      }
    });
    ORIG.clear();
    HAD_EDIT.clear();
    U.restored = n;
    return n;
  }

  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- native block palette ---------- */
  var STONE = 3, COBBLE = 12, SLATE = 152, SBRICK = 28, MOSSY = 29, PLANKS = 10, LOG = 8, WOOL = 32, WOOLB = 71, PEAT = 7, MAG = 208, WATER = 5, SNOWB = 255, MOSS = 144, GRAVEL = 202, DIRT = 2, GRASS = 1;
  var PLANTB = {}, TREEB = {}, LIQ = {}, NAT = {};
  function palette() {
    STONE = T.STONE !== undefined ? T.STONE : 3;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    SBRICK = T.STONEBRICK !== undefined ? T.STONEBRICK : 28;
    MOSSY = T.MOSSYBRICK !== undefined ? T.MOSSYBRICK : 29;
    PLANKS = T.PLANKS !== undefined ? T.PLANKS : 10;
    LOG = T.LOG !== undefined ? T.LOG : 8;
    WOOL = T.WOOL !== undefined ? T.WOOL : 32;
    WOOLB = T.WOOLBLUE !== undefined ? T.WOOLBLUE : WOOL;
    PEAT = T.PEAT !== undefined ? T.PEAT : 7;
    MAG = T.MAGMA !== undefined ? T.MAGMA : 208;
    WATER = T.WATER !== undefined ? T.WATER : 5;
    SNOWB = T.PACKSNOW !== undefined ? T.PACKSNOW : 255;
    MOSS = T.MOSS !== undefined ? T.MOSS : 144;
    GRAVEL = T.GRAVEL !== undefined ? T.GRAVEL : 202;
    DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    GRASS = T.GRASS !== undefined ? T.GRASS : 1;
    PLANTB = {}; TREEB = {}; LIQ = {}; NAT = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[WATER] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
    [GRASS, DIRT, STONE, T.HEATHER, T.SAND, PEAT, GRAVEL, SNOWB, T.SNOW, T.DEEPSLATE, SLATE, 142, MOSS, T.MUD, COBBLE].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
  }
  function surf(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b]) continue;
      return y;
    }
    return SEA;
  }
  function naturalTop(x, z) {
    for (var y = H - 2; y >= 1; y--) { var b = getv(x, y, z); if (NAT[b]) return y; }
    return surf(x, z);
  }
  function isWaterCol(x, z) { var t = surf(x, z); return !!LIQ[getv(x, t, z)]; }

  /* ---------- map helpers ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = ((W > 0) ? W / 864 : 1) * 2.2; return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function discScale() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.scale === 'function') { var s0 = dm.scale(); if (s0 > 0) return s0; } } catch (_) {}
    var c = discCenter();
    var s = (c[1] - (D >> 1)) / 632;
    if (isFinite(s) && s > 0.05) return s;
    return ((W > 0) ? W / 864 : 1) * 2.2;
  }
  function regionAt(x, z) { try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || ''); } catch (_) {} return ''; }
  function castles() {
    var out = [];
    try { var cs = gv('g9castles') || []; for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); } } catch (_) {}
    try { var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null; if (bc && bc.length >= 3) out.push([+bc[1], +bc[2]]); } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { var g = gv('g9spawn'); if (g && g.length >= 3) return [g[0], g[2]]; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  /* points of other packs (settlements, trails, castles) so we keep clear of them */
  var OTHER_APIS = ['__firmamentSettlements365', '__firmamentBiomes365', '__blackCastleBlocks372', '__highlandCastlesBlocks372', '__blackCastleLava369',
    '__outerContinents370', '__villagePolish367', '__pinkWoods369', '__ukRoads368', '__discTrees366', '__landmarks350', '__auroraBrochs362', '__lochSculpt362'];
  function otherPoints() {
    var out = [];
    for (var i = 0; i < OTHER_APIS.length; i++) {
      try {
        var api = WIN[OTHER_APIS[i]];
        if (!api || typeof api.stats !== 'function') continue;
        var st = api.stats(); if (!st) continue;
        var lists = [st.points, st.sites, st.landmarks, st.placements];
        for (var l = 0; l < lists.length; l++) {
          var L = lists[l]; if (!L || typeof L.length !== 'number') continue;
          for (var k = 0; k < L.length && k < 4000; k++) {
            var p = L[k]; if (!p) continue;
            if (typeof p.length === 'number' && p.length >= 2 && typeof p[0] === 'number') out.push([p[0], p.length >= 3 ? p[2] : p[1]]);
            else if (typeof p.x === 'number' && typeof p.z === 'number') out.push([p.x, p.z]);
          }
        }
      } catch (_) {}
    }
    return out;
  }

  /* ---------- site planning (no block writes) ---------- */
  var SITES = [];
  var CS = [], SP = null, OP = [];
  function castleClear(x, z) { var m = Infinity; for (var i = 0; i < CS.length; i++) m = Math.min(m, Math.hypot(x - CS[i][0], z - CS[i][1])); return m; }
  function otherClear(x, z) { var m = Infinity; for (var i = 0; i < OP.length; i++) m = Math.min(m, Math.hypot(x - OP[i][0], z - OP[i][1])); return m; }
  function spawnDist(x, z) { return SP ? Math.hypot(x - SP[0], z - SP[1]) : Infinity; }

  function areaInfo(cx, cz, R, disc) {
    var tops = [], wet = 0, road = 0, bad = 0, n = 0;
    for (var dx = -R; dx <= R; dx += 3) for (var dz = -R; dz <= R; dz += 3) {
      if (dx * dx + dz * dz > R * R) continue;
      var x = cx + dx, z = cz + dz; n++;
      if (disc && regionAt(x, z) !== 'snowdonia') bad++;
      if (!disc && !inStored(x, z)) bad++;
      if (isWaterCol(x, z)) wet++;
      if (onRoad(x, z)) road++;
      tops.push(naturalTop(x, z));
    }
    tops.sort(function (a, b) { return a - b; });
    var med = tops[Math.floor(tops.length / 2)], lo = tops[0], hi = tops[tops.length - 1];
    return { med: med, lo: lo, hi: hi, wet: wet, road: road, bad: bad, n: n, relief: hi - lo };
  }

  function planSites() {
    CS = castles(); SP = spawnXZ(); OP = otherPoints();
    SITES = [];
    var disc = discOn() && W >= 600;
    U.mapMode = disc ? 'disc' : 'fallback';
    var cands = [];
    if (disc) {
      var c = discCenter(), s = discScale();
      var R = Math.round(230 * s);
      var cx0 = Math.round(c[0] - 250 * s), cz0 = Math.round(c[1] + 400 * s);
      for (var x = cx0 - R; x <= cx0 + R; x += 6) for (var z = cz0 - R; z <= cz0 + R; z += 6) {
        if (regionAt(x, z) !== 'snowdonia') continue;
        cands.push([x, z]);
      }
    } else {
      for (var fx = 30; fx < W - 30; fx += 6) for (var fz = 30; fz < D - 30; fz += 6) cands.push([fx, fz]);
    }
    var scored = [];
    for (var i = 0; i < cands.length; i++) {
      var px = cands[i][0], pz = cands[i][1];
      var sd = spawnDist(px, pz);
      if (sd < 130) continue;
      if (castleClear(px, pz) < 36 + 30) continue;
      if (otherClear(px, pz) < 26) continue;
      var ai = areaInfo(px, pz, 24, disc);
      if (ai.bad > 0 || ai.wet > 0 || ai.road > 0) continue;
      if (ai.med <= SEA + 3) continue;
      if (ai.med > H - 26) continue;
      /* prefer mountain slopes: moderate relief, high ground */
      var slopeScore = ai.relief >= 4 && ai.relief <= 18 ? 20 : (ai.relief < 4 ? 4 : 8);
      scored.push({ x: px, z: pz, med: ai.med, relief: ai.relief, score: ai.med * 0.6 + slopeScore + hsh(px, pz, 3) * 3 });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    var want = [
      { kind: 'village', name: 'village_west' },
      { kind: 'village', name: 'village_east' },
      { kind: 'tower', name: 'watchtower_north' },
      { kind: 'tower', name: 'watchtower_mid' },
      { kind: 'tower', name: 'watchtower_south' }
    ];
    function sepOK(x, z, kind) {
      for (var j = 0; j < SITES.length; j++) {
        var s2 = SITES[j];
        var need = (kind === 'village' || s2.kind === 'village') ? 78 : 52;
        if (Math.hypot(x - s2.x, z - s2.z) < need) return false;
      }
      return true;
    }
    for (var w = 0; w < want.length; w++) {
      var pick = null;
      for (var q = 0; q < scored.length; q++) {
        var cd = scored[q];
        if (!sepOK(cd.x, cd.z, want[w].kind)) continue;
        /* villages like gentler terraces, towers like higher ground */
        if (want[w].kind === 'village' && cd.relief > 14) continue;
        pick = cd; break;
      }
      if (!pick) {
        for (var q2 = 0; q2 < scored.length; q2++) { if (sepOK(scored[q2].x, scored[q2].z, want[w].kind)) { pick = scored[q2]; break; } }
      }
      if (!pick) continue;
      SITES.push({ index: SITES.length, kind: want[w].kind, name: want[w].name, x: pick.x, z: pick.z, groundY: pick.med, relief: pick.relief, stamped: 0, variant: SITES.length });
    }
    /* relaxed fallback if the strict scan found too few (still respects spawn and castles) */
    if (SITES.length < 5) {
      U.placementMode = 'relaxed';
      for (var r = 0; r < scored.length && SITES.length < 5; r++) {
        var c3 = scored[r];
        if (!sepOK(c3.x, c3.z, 'tower')) continue;
        var kk = SITES.length < 2 ? 'village' : 'tower';
        SITES.push({ index: SITES.length, kind: kk, name: kk + '_' + SITES.length, x: c3.x, z: c3.z, groundY: c3.med, relief: c3.relief, stamped: 0, variant: SITES.length });
      }
    } else U.placementMode = 'strict';
    if (SITES.length < 5 && !disc) {
      /* last resort grid on dry upland */
      var base = [[70, 70], [230, 80], [80, 240], [240, 230], [160, 150]];
      for (var b = 0; b < base.length && SITES.length < 5; b++) {
        var bx = base[b][0], bz = base[b][1];
        if (spawnDist(bx, bz) < 40 || castleClear(bx, bz) < 36) continue;
        if (!sepOK(bx, bz, 'tower')) continue;
        var kk2 = SITES.length < 2 ? 'village' : 'tower';
        SITES.push({ index: SITES.length, kind: kk2, name: kk2 + '_' + SITES.length, x: bx, z: bz, groundY: naturalTop(bx, bz), relief: 0, stamped: 0, variant: SITES.length });
      }
      U.placementMode = 'grid_fallback';
    }
    var ms = Infinity, mc = Infinity;
    for (var t = 0; t < SITES.length; t++) { ms = Math.min(ms, spawnDist(SITES[t].x, SITES[t].z)); mc = Math.min(mc, castleClear(SITES[t].x, SITES[t].z)); }
    U.minSpawnDist = isFinite(ms) ? +ms.toFixed(1) : null;
    U.minCastleClearance = isFinite(mc) ? +mc.toFixed(1) : null;
    U.planned = 1;
    refreshStats();
  }

  /* ---------- blueprint (local coordinates, y absolute) ---------- */
  var PLAN = new Map(), PROT = {};
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function B(x, y, z, b) { PLAN.set(lk(Math.round(x), Math.round(y), Math.round(z)), b); }
  function BG(x, y, z) { return PLAN.get(lk(Math.round(x), Math.round(y), Math.round(z))); }
  function protect(x, z) { PROT[Math.round(x) + ',' + Math.round(z)] = 1; }

  function stoneMix(x, y, z, salt) {
    var h = hsh(x * 2 + y, z * 2 - y, salt || 5);
    if (h > 0.78) return COBBLE;
    if (h < 0.16) return STONE;
    if (h < 0.30) return SBRICK;
    return SLATE;
  }
  function slateMix(x, y, z) {
    var h = hsh(x + y * 3, z - y, 11);
    if (h > 0.86) return COBBLE;
    if (h < 0.10) return SBRICK;
    return SLATE;
  }
  function flagMix(x, z) {
    var h = hsh(x, z, 23);
    if (h > 0.72) return SLATE;
    if (h < 0.18) return SBRICK;
    return COBBLE;
  }

  /* rotate local hut coords (u across, v depth, door at +v) into site coords */
  function rot(face, u, v) {
    if (face === 0) return [u, v];
    if (face === 1) return [-u, -v];
    if (face === 2) return [v, -u];
    return [-v, u];
  }

  var CNT = { huts: 0, hearths: 0, beds: 0, wells: 0, piles: 0, walls: 0, towers: 0, path: 0 };

  function buildHut(cx, cz, face, FY, salt) {
    function S(u, v, y, b) { var r = rot(face, u, v); B(cx + r[0], y, cz + r[1], b); }
    function G(u, v, y) { var r = rot(face, u, v); return BG(cx + r[0], y, cz + r[1]); }
    var u, v, y;
    /* foundation skirt and deep footing */
    for (u = -5; u <= 5; u++) for (v = -4; v <= 4; v++) {
      var r0 = rot(face, u, v); protect(cx + r0[0], cz + r0[1]);
    }
    /* floor */
    for (u = -4; u <= 4; u++) for (v = -3; v <= 3; v++) S(u, v, FY, (Math.abs(u) === 4 || Math.abs(v) === 3) ? SLATE : flagMix(cx + u, cz + v));
    /* walls 4 high, dry-stone / slate courses with cobble quoins */
    for (y = FY + 1; y <= FY + 4; y++) {
      for (u = -4; u <= 4; u++) for (v = -3; v <= 3; v++) {
        var edge = Math.abs(u) === 4 || Math.abs(v) === 3;
        if (!edge) { S(u, v, y, 0); continue; }
        var corner = Math.abs(u) === 4 && Math.abs(v) === 3;
        var b = corner ? COBBLE : ((y === FY + 1) ? (hsh(u, v, y + salt) > 0.5 ? COBBLE : STONE) : stoneMix(u + cx, y, v + cz, salt));
        if (y === FY + 4 && !corner) b = SLATE;
        S(u, v, y, b);
      }
    }
    /* doorway 1 wide, 3 tall on +v wall, timber lintel */
    S(0, 3, FY + 1, 0); S(0, 3, FY + 2, 0); S(0, 3, FY + 3, 0);
    S(0, 3, FY + 4, LOG);
    S(-1, 3, FY + 1, COBBLE); S(1, 3, FY + 1, COBBLE); S(-1, 3, FY + 2, COBBLE); S(1, 3, FY + 2, COBBLE);
    /* small side windows (open, stone framed) */
    S(-4, 0, FY + 2, 0); S(4, 0, FY + 2, 0);
    S(-4, 0, FY + 3, SLATE); S(4, 0, FY + 3, SLATE);
    /* pitched dark-slate gable roof, ridge along u */
    var layers = [[5, 4], [6, 3], [7, 2], [8, 1], [9, 0]];
    for (var li = 0; li < layers.length; li++) {
      var yy = FY + layers[li][0], ext = layers[li][1];
      for (u = -5; u <= 5; u++) for (v = -ext; v <= ext; v++) {
        var rb = slateMix(cx + u * 2, yy, cz + v);
        if (li === layers.length - 1) rb = (hsh(u, yy, 4) > 0.5 ? SLATE : SBRICK);
        S(u, v, yy, rb);
      }
      /* gable end fill under the slope */
      if (li > 0) {
        for (var gu = -4; gu <= 4; gu += 8) for (v = -ext + 1; v <= ext - 1; v++) {
          if (Math.abs(v) <= ext - 1) S(gu, v, yy - 1, G(gu, v, yy - 1) || stoneMix(cx + gu, yy, cz + v, salt + 2));
        }
      }
    }
    /* gable triangles at both ends */
    for (var ge = -4; ge <= 4; ge += 8) {
      for (v = -2; v <= 2; v++) S(ge, v, FY + 5, Math.abs(v) <= 2 ? stoneMix(cx + ge, FY + 5, cz + v, salt + 3) : 0);
      for (v = -1; v <= 1; v++) S(ge, v, FY + 6, stoneMix(cx + ge, FY + 6, cz + v, salt + 3));
      S(ge, 0, FY + 7, COBBLE);
    }
    /* chimney stack 3x3 over the hearth, rising past the ridge, flue opening at the top */
    for (y = FY + 5; y <= FY + 11; y++) {
      for (u = -3; u <= -1; u++) for (v = -3; v <= -1; v++) {
        var cb = (y >= FY + 10) ? COBBLE : stoneMix(cx + u, y, cz + v, salt + 7);
        S(u, v, y, cb);
      }
    }
    S(-2, -2, FY + 11, 0); S(-2, -2, FY + 10, 0);
    /* recessed stone hearth against the back wall */
    S(-2, -2, FY + 1, MAG);
    S(-3, -2, FY + 1, COBBLE); S(-1, -2, FY + 1, COBBLE);
    S(-3, -1, FY + 1, COBBLE); S(-1, -1, FY + 1, COBBLE);
    S(-2, -2, FY + 2, 0);
    S(-3, -2, FY + 2, SLATE); S(-1, -2, FY + 2, SLATE);
    S(-2, -2, FY + 3, SLATE); S(-3, -2, FY + 3, SLATE); S(-1, -2, FY + 3, SLATE);
    CNT.hearths++;
    /* timber ceiling beams */
    for (v = -2; v <= 2; v += 2) for (u = -3; u <= 3; u++) S(u, v, FY + 4, LOG);
    /* block bed: plank frame with wool bedding and a pale pillow */
    S(2, -2, FY + 1, PLANKS); S(3, -2, FY + 1, WOOL);
    S(2, -1, FY + 1, PLANKS); S(3, -1, FY + 1, WOOL);
    S(2, -2, FY + 2, WOOLB); 
    S(1, -2, FY + 1, LOG); S(1, -1, FY + 1, LOG);
    CNT.beds++;
    /* doorstep slab flush with the terrace */
    S(0, 4, FY, COBBLE);
    CNT.huts++;
  }

  function dryWall(x0, z0, x1, z1, TY, salt) {
    var dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0);
    var x = x0, z = z0, n = 0;
    while (true) {
      var h = 2 + (hsh(x, z, salt) > 0.7 ? 1 : 0);
      for (var y = TY + 1; y <= TY + h; y++) B(x, y, z, y === TY + h ? (hsh(x, z, salt + 1) > 0.5 ? COBBLE : SLATE) : stoneMix(x, y, z, salt));
      protect(x, z);
      n++;
      if (x === x1 && z === z1) break;
      if (x !== x1) x += dx;
      if (z !== z1) z += dz;
    }
    CNT.walls += n;
  }

  function buildWell(cx, cz, TY) {
    for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
      var r = Math.max(Math.abs(dx), Math.abs(dz));
      protect(cx + dx, cz + dz);
      if (r === 2) { B(cx + dx, TY, cz + dz, flagMix(cx + dx, cz + dz)); continue; }
      if (r === 1) {
        var corner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
        B(cx + dx, TY, cz + dz, MOSSY);
        B(cx + dx, TY + 1, cz + dz, corner ? MOSSY : (hsh(dx, dz, 8) > 0.5 ? MOSSY : COBBLE));
        if (corner) B(cx + dx, TY + 2, cz + dz, LOG);
      } else {
        B(cx + dx, TY, cz + dz, WATER);
        B(cx + dx, TY - 1, cz + dz, COBBLE);
      }
    }
    /* timber cross beam and little slate cap over the well */
    B(cx, TY + 3, cz - 1, LOG); B(cx, TY + 3, cz, LOG); B(cx, TY + 3, cz + 1, LOG);
    for (var ax = -1; ax <= 1; ax++) for (var az = -1; az <= 1; az++) B(cx + ax, TY + 4, cz + az, SLATE);
    B(cx, TY + 5, cz, SLATE);
    CNT.wells++;
  }

  function buildPiles(cx, cz, TY, peat) {
    for (var dx = 0; dx < 3; dx++) for (var dz = 0; dz < 2; dz++) {
      protect(cx + dx, cz + dz);
      B(cx + dx, TY + 1, cz + dz, peat ? PEAT : LOG);
      if (dx === 1 || dz === 0) B(cx + dx, TY + 2, cz + dz, peat ? PEAT : LOG);
    }
    B(cx + 1, TY + 3, cz, peat ? PEAT : LOG);
    CNT.piles++;
  }

  /* ---------- switchback path ---------- */
  /* PATHS: list of columns with target top */
  function tracePath(sx, sz, sy, dirx, dirz, TYsite, maxLen) {
    /* switchback centreline: long legs across the slope, short steps outward, height changes by at most 1 */
    var out = [];
    var x = sx, z = sz, y = sy;
    var latx = (dirz !== 0) ? 1 : 0;
    var latz = (dirx !== 0) ? 1 : 0;
    out.push([x, z, y]);
    function stepTo(nx, nz) {
      var nat = naturalTop(CURX + nx, CURZ + nz);
      var ny = y;
      if (y > nat + 0) ny = y - 1;
      else if (y < nat) ny = y + 1;
      x = nx; z = nz; y = ny;
      out.push([x, z, y]);
    }
    var side = 1, legs = 5, legLen = 12;
    for (var leg = 0; leg < legs; leg++) {
      for (var i = 0; i < legLen; i++) stepTo(x + latx * side, z + latz * side);
      var outward = (leg === legs - 1) ? 2 : 3;
      for (var j = 0; j < outward; j++) stepTo(x + dirx, z + dirz);
      side = -side;
    }
    return out;
  }

  function layPath(cells, halfW, dirx, dirz) {
    var lat = dirx !== 0 ? [0, 1] : [1, 0];
    var laid = {};
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      for (var w = -halfW; w <= halfW; w++) {
        var x = c[0] + lat[0] * w, z = c[1] + lat[1] * w;
        var k = x + ',' + z;
        if (laid[k] !== undefined && laid[k] <= c[2]) continue;
        laid[k] = c[2];
      }
    }
    /* smooth: neighbours along path differ by <=1 already; enforce width cells not above neighbours by >1 */
    for (var pass = 0; pass < 3; pass++) {
      for (var kk in laid) {
        var p = kk.split(','), px = +p[0], pz = +p[1];
        var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var d = 0; d < 4; d++) {
          var nk = (px + dirs[d][0]) + ',' + (pz + dirs[d][1]);
          if (laid[nk] !== undefined && laid[nk] > laid[kk] + 1) laid[nk] = laid[kk] + 1;
        }
      }
    }
    var n = 0;
    for (var k2 in laid) {
      var q = k2.split(','), qx = +q[0], qz = +q[1], qy = laid[k2];
      if (PROT[k2] && BG(qx, qy, qz) !== undefined && BG(qx, qy + 1, qz)) continue;
      B(qx, qy, qz, (hsh(qx, qz, 31) > 0.8) ? SLATE : COBBLE);
      for (var yy = qy + 1; yy <= qy + 3; yy++) B(qx, yy, qz, 0);
      PATHCOL[k2] = qy;
      n++;
    }
    /* low dry-stone retaining edges beside the path where it runs above ground */
    for (var k3 in laid) {
      var q3 = k3.split(','), ex = +q3[0], ez = +q3[1];
      var dd = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var e = 0; e < 4; e++) {
        var ax = ex + dd[e][0], az = ez + dd[e][1], ak = ax + ',' + az;
        if (laid[ak] !== undefined || PROT[ak]) continue;
        var adjPath = false;
        for (var f = 0; f < 4; f++) if (laid[(ax + dd[f][0]) + ',' + (az + dd[f][1])] !== undefined) adjPath = true;
        if (!adjPath) continue;
        var nt = naturalTop(CURX + ax, CURZ + az);
        if (laid[k3] - nt >= 2 && hsh(ax, az, 9) > 0.35) EDGE[ak] = Math.min(laid[k3], nt + 2);
      }
    }
    CNT.path += n;
    return laid;
  }
  var PATHCOL = {}, EDGE = {};
  var CURX = 0, CURZ = 0;

  /* ---------- village ---------- */
  function planVillage(site) {
    PLAN = new Map(); PROT = {}; PATHCOL = {}; EDGE = {};
    var TY = site.terraceY;
    var mir = site.variant % 2 === 1 ? -1 : 1;
    /* terrace flags */
    for (var x = -21; x <= 21; x++) for (var z = -19; z <= 17; z++) {
      var edgeD = Math.max(Math.abs(x) - 18, Math.abs(z + 1) - 16);
      if (edgeD > 2) continue;
      B(x, TY, z, edgeD > 0 ? (hsh(x, z, 2) > 0.5 ? SLATE : STONE) : ((Math.abs(x) <= 1 || (z >= 6 && z <= 8 && Math.abs(x) < 16)) ? flagMix(x * mir, z) : (hsh(x, z, 6) > 0.9 ? MOSS : (hsh(x, z, 4) > 0.55 ? GRASS : (hsh(x, z, 4) > 0.3 ? GRASS : HEATH())))));
      for (var ya = TY + 1; ya <= TY + 14; ya++) B(x, ya, z, 0);
    }
    /* central flagged lane running north-south and a cross lane */
    for (var zl = -15; zl <= 17; zl++) for (var xl = -1; xl <= 1; xl++) B(xl, TY, zl, flagMix(xl, zl));
    for (var xc = -16; xc <= 16; xc++) for (var zc = 6; zc <= 8; zc++) B(xc, TY, zc, flagMix(xc, zc));

    var huts = [
      [-11 * mir, -9, mir === 1 ? 2 : 3],
      [11 * mir, -9, mir === 1 ? 3 : 2],
      [-11 * mir, 1, mir === 1 ? 2 : 3],
      [11 * mir, 1, mir === 1 ? 3 : 2],
      [0, -14, 0]
    ];
    for (var h = 0; h < huts.length; h++) buildHut(huts[h][0], huts[h][1], huts[h][2], TY, 5 + h * 3 + site.variant);
    /* doorstep lanes from each side hut to the central lane */
    for (var hh = 0; hh < 4; hh++) {
      var hx = huts[hh][0], hz = huts[hh][1];
      var dir = hx < 0 ? 1 : -1;
      for (var xx = hx + dir * 4; Math.abs(xx) > 1; xx += dir) { B(xx, TY, hz, flagMix(xx, hz)); B(xx, TY, hz + 1, flagMix(xx, hz + 1)); }
    }
    for (var zb = -10; zb <= -8; zb++) B(0, TY, zb, flagMix(0, zb));

    buildWell(6 * mir, 12, TY);
    buildPiles(-7 * mir, 11, TY, 0);
    buildPiles(-7 * mir, 14, TY, 1);
    buildPiles(15 * mir, 10, TY, 1);

    /* dry-stone boundary walls with gaps for the lane and doors */
    dryWall(-20, -18, 20, -18, TY, 3);
    dryWall(-20, -18, -20, 16, TY, 4);
    dryWall(20, -18, 20, 16, TY, 5);
    dryWall(-20, 16, -3, 16, TY, 6);
    dryWall(3, 16, 20, 16, TY, 7);

    /* switchback path descending from the south gate */
    var startZ = 18;
    var cells = tracePath(0, startZ, TY, 0, 1, TY, 90);
    /* widen the gate approach */
    layPath(cells, 1, 0, 1);
    site.pathFoot = cells[cells.length - 1];
    site.hutDoors = huts.map(function (hh2) {
      var r = rot(hh2[2], 0, 2);
      return [hh2[0] + r[0], TY + 1, hh2[1] + r[1]];
    });
  }
  function HEATH() { return T.HEATHER !== undefined ? T.HEATHER : GRASS; }

  /* ---------- watchtower ---------- */
  function octMask(x, z, r) {
    var ax = Math.abs(x), az = Math.abs(z);
    if (ax > r || az > r) return false;
    if (ax + az > Math.floor(r * 1.5) + (r >= 4 ? 1 : 0)) return false;
    return true;
  }
  function planTower(site) {
    PLAN = new Map(); PROT = {}; PATHCOL = {}; EDGE = {};
    var BY = site.terraceY;
    var deckY = Math.min(H - 4, BY + 20);
    var x, z, y;
    /* plinth apron */
    for (x = -11; x <= 11; x++) for (z = -11; z <= 11; z++) {
      if (x * x + z * z > 130) continue;
      protect(x, z);
      B(x, BY, z, (Math.max(Math.abs(x), Math.abs(z)) <= 6) ? SLATE : flagMix(x, z));
      for (y = BY + 1; y <= deckY + 4; y++) B(x, y, z, 0);
    }
    /* tapered octagonal shaft: broad buttressed base, narrower lookout shaft */
    for (y = BY + 1; y < deckY; y++) {
      var r = (y <= BY + 5) ? 6 : 5;
      for (x = -r; x <= r; x++) for (z = -r; z <= r; z++) {
        if (!octMask(x, z, r)) continue;
        var isWall = !octMask(x, z, r - 1);
        if (!isWall) { B(x, y, z, 0); continue; }
        var b = stoneMix(x + site.x, y, z + site.z, 13);
        if ((y - BY) % 5 === 0) b = COBBLE;
        if (y <= BY + 2) b = hsh(x, z, y) > 0.45 ? COBBLE : STONE;
        B(x, y, z, b);
      }
    }
    /* interior floor */
    for (x = -4; x <= 4; x++) for (z = -4; z <= 4; z++) if (octMask(x, z, 5)) B(x, BY, z, flagMix(x, z));
    /* doorway on +z, 1 wide, 3 tall */
    for (y = BY + 1; y <= BY + 3; y++) {
      for (z = 4; z <= 6; z++) B(0, y, z, 0);
    }
    B(0, BY + 4, 6, COBBLE); B(0, BY + 4, 5, COBBLE);
    B(-1, BY + 3, 6, SLATE); B(1, BY + 3, 6, SLATE);
    /* arrow slits */
    var slits = [BY + 8, BY + 13, BY + 17];
    for (var si = 0; si < slits.length; si++) {
      if (slits[si] >= deckY - 2) continue;
      B(-5, slits[si], 0, 0); B(5, slits[si], 0, 0); B(0, slits[si], -5, 0);
      B(-5, slits[si] + 1, 0, 0); B(5, slits[si] + 1, 0, 0); B(0, slits[si] + 1, -5, 0);
    }
    /* spiral stair around the inner wall. One step per column so lower steps stay intact. */
    var ring = [];
    var R = 3;
    for (z = R; z >= -R; z--) ring.push([R, z]);
    for (x = R - 1; x >= -R; x--) ring.push([x, -R]);
    for (z = -R + 1; z <= R; z++) ring.push([-R, z]);
    for (x = -R + 1; x <= R - 1; x++) ring.push([x, R]);
    var order = [];
    var startIdx = 2; /* start beside the doorway, not in it */
    for (var i = 0; i < ring.length; i++) order.push(ring[(startIdx + i) % ring.length]);
    var stepY = BY + 1;
    var last = null;
    var idx = 0;
    var used = {};
    while (stepY <= deckY - 1 && idx < order.length) {
      var c = order[idx];
      var ck = c[0] + ',' + c[1];
      if (used[ck]) break;
      used[ck] = 1;
      if (!(c[0] === 0 && c[1] === R)) {
        B(c[0], stepY, c[1], (idx % 3 === 0) ? COBBLE : SLATE);
        for (var fy = BY + 1; fy < stepY; fy++) B(c[0], fy, c[1], STONE);
        last = [c[0], stepY, c[1]];
      }
      stepY++; idx++;
    }
    /* if the ring was too short, continue with a second non-overlapping inner flight */
    if (stepY <= deckY - 1) {
      var inner = [];
      var R2 = 2;
      for (z = R2; z >= -R2; z--) inner.push([R2, z]);
      for (x = R2 - 1; x >= -R2; x--) inner.push([x, -R2]);
      for (z = -R2 + 1; z <= R2; z++) inner.push([-R2, z]);
      for (x = -R2 + 1; x <= R2 - 1; x++) inner.push([x, R2]);
      for (var k = 0; k < inner.length && stepY <= deckY - 1; k++) {
        var c2 = inner[k];
        if (used[c2[0] + ',' + c2[1]]) continue;
        used[c2[0] + ',' + c2[1]] = 1;
        B(c2[0], stepY, c2[1], SLATE);
        for (var fy2 = BY + 1; fy2 < stepY; fy2++) B(c2[0], fy2, c2[1], STONE);
        last = [c2[0], stepY, c2[1]];
        stepY++;
      }
    }
    /* deck */
    for (x = -5; x <= 5; x++) for (z = -5; z <= 5; z++) {
      if (!octMask(x, z, 5)) continue;
      B(x, deckY, z, flagMix(x, z));
    }
    if (last) {
      /* continue the stair one block at a time until the step just under the deck */
      var guard2 = 0;
      while (last[1] < deckY - 1 && guard2++ < 6) {
        var dirs2 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        var placed2 = false;
        for (var d2 = 0; d2 < 4 && !placed2; d2++) {
          var lx2 = last[0] + dirs2[d2][0], lz2 = last[2] + dirs2[d2][1];
          if (Math.abs(lx2) > 3 || Math.abs(lz2) > 3) continue;
          if (lx2 === 0 && lz2 === 0) continue;
          var ny2 = last[1] + 1;
          B(lx2, ny2, lz2, COBBLE);
          for (var fy3 = BY + 1; fy3 < ny2; fy3++) if (!BG(lx2, fy3, lz2)) B(lx2, fy3, lz2, STONE);
          for (var hy = ny2 + 1; hy <= ny2 + 3; hy++) B(lx2, hy, lz2, 0);
          last = [lx2, ny2, lz2];
          placed2 = true;
        }
        if (!placed2) break;
      }
      B(last[0], deckY, last[2], 0);
      B(last[0], deckY + 1, last[2], 0);
      B(last[0], deckY + 2, last[2], 0);
      /* the step below the top step needs headroom through the deck too */
      var hd = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]];
      for (var hdi = 0; hdi < hd.length; hdi++) {
        var hx = last[0] + hd[hdi][0], hz = last[2] + hd[hdi][1];
        if (Math.abs(hx) > 4 || Math.abs(hz) > 4) continue;
        var stepTop = BG(hx, deckY - 2, hz) || BG(hx, deckY - 3, hz);
        if (stepTop && !BG(hx, deckY - 1, hz)) {
          B(hx, deckY, hz, 0);
          B(hx, deckY + 1, hz, 0);
        }
      }
    }
    /* corbels and crenellated parapet */
    for (x = -6; x <= 6; x++) for (z = -6; z <= 6; z++) {
      if (!octMask(x, z, 6) || octMask(x, z, 5)) continue;
      B(x, deckY - 1, z, COBBLE);
      B(x, deckY, z, SLATE);
      B(x, deckY + 1, z, stoneMix(x + site.x, deckY + 1, z + site.z, 17));
      if ((Math.abs(x) + Math.abs(z)) % 2 === 0) B(x, deckY + 2, z, SLATE);
    }
    /* ember beacon brazier */
    B(0, deckY + 1, 0, MAG);
    B(1, deckY + 1, 0, COBBLE); B(-1, deckY + 1, 0, COBBLE); B(0, deckY + 1, 1, COBBLE); B(0, deckY + 1, -1, COBBLE);
    if (last && last[0] === 0 && last[2] === 0) {
      B(1, deckY + 1, 0, MAG);
    }
    /* stairwell opening: any interior step whose standing headroom meets the deck gets the deck opened above it */
    for (x = -4; x <= 4; x++) for (z = -4; z <= 4; z++) {
      var topStep = 0;
      for (y = deckY - 1; y >= deckY - 4; y--) { if (BG(x, y, z)) { topStep = y; break; } }
      if (!topStep) continue;
      if (deckY - topStep <= 3 && !BG(x, deckY - 1, z)) {
        B(x, deckY, z, 0);
        B(x, deckY + 1, z, 0);
      }
    }
    site.deckY = deckY;
    site.lastStair = last;

    var cells = tracePath(0, 9, BY, 0, 1, BY, 80);
    layPath(cells, 1, 0, 1);
    for (var zz = 6; zz <= 9; zz++) {
      B(0, BY, zz, flagMix(0, zz));
      B(1, BY, zz, flagMix(1, zz));
      B(-1, BY, zz, flagMix(-1, zz));
      for (var yc = BY + 1; yc <= BY + 3; yc++) { B(0, yc, zz, 0); B(1, yc, zz, 0); B(-1, yc, zz, 0); }
    }
    site.pathFoot = cells[cells.length - 1];
  }

  function stampSite(site) {
    if (site.stamped) return;
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    var CX = site.x, CZ = site.z;
    /* terrace height: median of the footprint, limited so roofs stay under the sky */
    var vals = [];
    for (var dx = -16; dx <= 16; dx += 2) for (var dz = -16; dz <= 16; dz += 2) vals.push(naturalTop(CX + dx, CZ + dz));
    vals.sort(function (a, b) { return a - b; });
    var TY = vals[Math.floor(vals.length * 0.55)];
    TY = clamp(TY, SEA + 2, H - 16);
    site.terraceY = TY;
    CURX = CX; CURZ = CZ;
    var before = modified;
    if (site.kind === 'village') planVillage(site); else planTower(site);

    /* columns touched by plan */
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); cols[p[0] + ',' + p[2]] = 1; });
    for (var k in PATHCOL) cols[k] = 1;
    var placedN = 0;
    for (var ck in cols) {
      var cp = ck.split(','), lx = +cp[0], lz = +cp[1];
      var wx = CX + lx, wz = CZ + lz;
      if (onRoad(wx, wz)) { U.roadCellsSkipped++; continue; }
      var lo = H, hi = -1;
      for (var y = 1; y < H - 1; y++) if (PLAN.has(lk(lx, y, lz))) { if (y < lo) lo = y; if (y > hi) hi = y; }
      if (hi < 0) continue;
      var nat = naturalTop(wx, wz);
      /* deep foundation: fill from at least 7 below the lowest planned block (and below natural ground) up to the lowest planned block */
      var fb = Math.max(1, Math.min(lo, nat) - 8);
      for (var yf = fb; yf < lo; yf++) {
        var fbv = yf >= lo - 2 ? STONE : (hsh(wx, wz, yf) > 0.5 ? STONE : (T.DEEPSLATE !== undefined ? T.DEEPSLATE : STONE));
        put(wx, yf, wz, fbv);
      }
      for (var yp = lo; yp <= hi; yp++) {
        if (!PLAN.has(lk(lx, yp, lz))) continue;
        var b = PLAN.get(lk(lx, yp, lz));
        if (b === 0) {
          var ob = getv(wx, yp, wz);
          if (ob) put(wx, yp, wz, 0);
        } else { put(wx, yp, wz, b); placedN++; }
      }
      /* clear terrain, trees and plants above the structure */
      var clearTop = Math.min(H - 2, Math.max(hi, nat) + 12);
      for (var yc = hi + 1; yc <= clearTop; yc++) {
        if (PLAN.has(lk(lx, yc, lz))) continue;
        var ob2 = getv(wx, yc, wz);
        if (ob2 && !LIQ[ob2]) put(wx, yc, wz, 0);
      }
    }
    /* retaining edges */
    for (var ek in EDGE) {
      var ep = ek.split(','), ex = CX + (+ep[0]), ez = CZ + (+ep[1]);
      if (onRoad(ex, ez)) continue;
      var et = EDGE[ek], en = naturalTop(ex, ez);
      for (var ey = Math.max(1, Math.min(en, et) - 4); ey <= et; ey++) put(ex, ey, ez, ey === et ? COBBLE : STONE);
    }
    /* blend the terrace rim into the surrounding mountain with 1-block steps */
    blendRim(site);

    site.stamped = 1;
    site.blocks = placedN;
    U.stamped++;
    U.blockCount += placedN;
    U.ms += Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
    refreshStats();
  }

  function blendRim(site) {
    var CX = site.x, CZ = site.z, TY = site.terraceY;
    var R = site.kind === 'village' ? 24 : 12;
    var inner = site.kind === 'village' ? 20 : 9;
    for (var lx = -R - 6; lx <= R + 6; lx++) for (var lz = -R - 6; lz <= R + 6; lz++) {
      var k = lx + ',' + lz;
      if (PLAN.has(lk(lx, TY, lz)) || PATHCOL[k] || EDGE[k] || PROT[k]) continue;
      var d = Math.max(Math.abs(lx), Math.abs(lz));
      if (site.kind === 'village') d = Math.max(Math.abs(lx) - 0, Math.abs(lz + 1) - 0);
      if (d <= inner || d > R + 6) continue;
      var wx = CX + lx, wz = CZ + lz;
      if (onRoad(wx, wz)) continue;
      var nat = naturalTop(wx, wz);
      if (LIQ[getv(wx, nat, wz)]) continue;
      var step = d - inner;
      var target;
      if (nat > TY) target = Math.min(nat, TY + step);
      else target = Math.max(nat, TY - step);
      if (target === nat) continue;
      if (target > nat) {
        for (var y = nat + 1; y <= target; y++) put(wx, y, wz, y === target ? (nat > SEA + 20 ? STONE : GRASS) : STONE);
      } else {
        for (var y2 = target + 1; y2 <= nat + 6; y2++) { var ob = getv(wx, y2, wz); if (ob && !isPlaced(wx, y2, wz)) put(wx, y2, wz, 0); }
        var tb = getv(wx, target, wz);
        if (!tb) put(wx, target, wz, STONE);
      }
    }
  }

  function refreshStats() {
    var v = 0, t = 0;
    for (var i = 0; i < SITES.length; i++) { if (SITES[i].kind === 'village') v++; else t++; }
    U.villages = v; U.watchtowers = t;
    U.huts = CNT.huts; U.hearths = CNT.hearths; U.beds = CNT.beds; U.wells = CNT.wells; U.piles = CNT.piles; U.walls = CNT.walls; U.pathCells = CNT.path;
    U.journal = ORIG.size;
    U.sites = SITES.map(function (s) { return { index: s.index, kind: s.kind, name: s.name, x: s.x, z: s.z, terraceY: s.terraceY === undefined ? null : s.terraceY, stamped: s.stamped, deckY: s.deckY === undefined ? null : s.deckY }; });
    var pts = [];
    for (var j = 0; j < SITES.length; j++) {
      var s = SITES[j];
      pts.push({ kind: s.kind, index: s.index, name: s.name, x: s.x, y: (s.terraceY === undefined ? s.groundY : s.terraceY) + 1, z: s.z });
      if (s.pathFoot) pts.push({ kind: 'path_foot', index: s.index, x: s.x + s.pathFoot[0], y: s.pathFoot[2] + 1, z: s.z + s.pathFoot[1] });
    }
    U.points = pts;
  }

  function ready() {
    sync();
    if (!world || !T) return false;
    try { var st = gv('started'); if (st !== undefined && !st) return false; } catch (_) {}
    try { var DM = gv('DIM'); if (DM && DM.cur) return false; } catch (_) {}
    try { var cg = gv('cityGen'); if (cg) return false; } catch (_) {}
    var dm = WIN.__discMap364;
    if (dm && dm.on !== 0 && W >= 600 && !dm.built) return false;
    return true;
  }

  function playerXZ() {
    try { var P = gv('P'); if (P && isFinite(P.x)) return [P.x, P.z]; } catch (_) {}
    return null;
  }

  var seenWorld = null;
  function tick() {
    U.ticks++;
    try {
      if (isOff()) { U.enabled = 0; return; }
      U.enabled = 1;
      if (!ready()) return;
      if (seenWorld !== world) {
        if (seenWorld !== null) { ORIG = new Map(); CNT = { huts: 0, hearths: 0, beds: 0, wells: 0, piles: 0, walls: 0, towers: 0, path: 0 }; U.stamped = 0; U.blockCount = 0; for (var ri = 0; ri < SITES.length; ri++) SITES[ri].stamped = 0; }
        seenWorld = world;
        palette();
        planSites();
      }
      if (!U.planned) return;
      var pp = playerXZ();
      if (!pp) return;
      for (var i = 0; i < SITES.length; i++) {
        var s = SITES[i];
        if (s.stamped) continue;
        if (Math.hypot(pp[0] - s.x, pp[1] - s.z) <= U.proximity) stampSite(s);
      }
    } catch (e) { ERR('tick', e); }
  }

  function standY(x, z, hint) {
    var ty = hint;
    for (var yy = Math.min(H - 3, hint + 10); yy >= Math.max(1, hint - 12); yy--) {
      if (getv(x, yy, z) && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
    }
    return ty;
  }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.points = U.points.slice();
    o.sites = U.sites.slice();
    o.drawCalls = 0; o.lights = 0; o.rafLoops = 0;
    o.journal = ORIG.size;
    return o;
  };
  U.teleportTo = function (i) {
    try {
      if (isOff()) return false;
      if (!ready()) return false;
      if (seenWorld !== world || !U.planned) { seenWorld = world; palette(); planSites(); }
      i = (typeof i === 'number' && SITES[i]) ? i : 0;
      var s = SITES[i]; if (!s) return false;
      stampSite(s);
      var P = gv('P'); if (!P) return false;
      var tx = s.x, tz = s.z + (s.pathFoot ? s.pathFoot[1] : 20), hint = s.pathFoot ? s.pathFoot[2] + 1 : (s.terraceY + 1);
      var ty = standY(tx, tz, hint);
      P.x = tx + 0.5; P.y = ty + 0.01; P.z = tz + 0.5;
      try { if (P.vel) { P.vel.x = 0; P.vel.y = 0; P.vel.z = 0; } } catch (_) {}
      return [P.x, P.y, P.z];
    } catch (e) { ERR('teleport', e); return false; }
  };
  U.disable = function () {
    U.liveDisabled = 1; U.enabled = 0;
    try { sync(); restoreAll(); } catch (e) { ERR('disable', e); }
    for (var i = 0; i < SITES.length; i++) SITES[i].stamped = 0;
    U.stamped = 0; U.blockCount = 0;
    CNT = { huts: 0, hearths: 0, beds: 0, wells: 0, piles: 0, walls: 0, towers: 0, path: 0 };
    refreshStats();
  };
  U.enable = function () {
    U.liveDisabled = 0;
    tick();
  };
  U.stampAll = function () { for (var i = 0; i < SITES.length; i++) stampSite(SITES[i]); };
  U.tick = tick;

  try { setTimeout(tick, 2500); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);

