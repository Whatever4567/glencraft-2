
/* GLX-COASTAL-STACKS-ICEWALL-375: stepped coastal basalt sea stacks, sea arches and tidal rock pools
   around the Britain and Ireland coasts, plus glacial ice-wall serac spires, snow-and-stone ice arches
   and crevasse overlooks along the inner Ice Wall rim. Native 1 m blocks only.
   Eight lazy regional sites: 5 coastal (West Scotland / Hebrides basalt, North Scotland Caithness,
   Snowdonia slate headland, West Ireland Atlantic sea arches, South Britain pale-stone headland)
   and 3 glacial serac sites at iceIn - 95 on well-spaced bearings.
   0 extra draw calls, 0 lights, 0 extra animation loops, 0 fetches.
   Lazy: the first tick only computes the 8 site centres (0 block writes, no terrain scans). Shoreline and
   ice-rim snapping happens at stamp time. A site is stamped once when the player comes within 300 blocks
   on a later tick, or by teleportTo / stampAllForTest / tick({stampAll:true}).
   Off-switches: ?noCoastalStacks375=1, window.__noCoastalStacks375, localStorage.glen_nocoastalstacks375 === '1'. */
(function glxCoastalStacksIcewall375(WIN) {
  'use strict';
  if (!WIN || WIN.__coastalStacks375) return;

  var U = WIN.__coastalStacks375 = {
    ver: 'coastal-stacks-icewall-375', enabled: 1, built: 0, runs: 0, ticks: 0, mapMode: '', sites: 0, stampedCount: 0,
    savedMask: 0, markerWritten: 0, startupMs: 0, startupBlocks: 0, blocksModified: 0, outsideCells: 0,
    stackColumns: 0, archColumns: 0, poolColumns: 0, cliffColumns: 0, pathColumns: 0, seaColumns: 0,
    seracColumns: 0, iceArchColumns: 0, crevasseColumns: 0, skippedGuard: 0, maxCrown: 0,
    minSpawnDist: null, minCastleClearance: null, minSettlementDist: null,
    roadCells: 0, lavaCells: 0, caveMouthCells: 0, stoneworkCells: 0, riverLochCells: 0,
    iceInnerRadius: null, radiiScale: 1, drawCalls: 0, lights: 0, anchors: [], points: [], liveDisabled: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noCoastalStacks375) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noCoastalStacks375=1/.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nocoastalstacks375') === '1') return true; } catch (_) {}
    return false;
  }
  function G(name) { try { return WIN[name]; } catch (_) { return undefined; } }
  function gv(name) { try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {} return G(name); }

  var W = 864, H = 90, D = 864, SEA = 41, T = {}, world = null;
  function sync() {
    W = gv('W') || 864; H = gv('H') || 90; D = gv('D') || 864; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 41;
  }
  function ID(x, y, z) { return (x * H + y) * D + z; }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  var GETB = null, SETB = null, MARKD = null, PSET = null;
  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    try { if (typeof GETB === 'function') return GETB(x, y, z) || 0; } catch (_) {}
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; return !!(PSET && PSET.has(ID(x, y, z))); } catch (_) { return false; }
  }

  var AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, HEATHER = 4, WATER = 5, SAND = 6, COBBLE = 12, LAVA = 52;
  var SANDSTONE = 77, MOSS = 144, REDSAND = 150, SLATE = 152, WHITE = 156, COLBASALT = 200, GRAVEL = 202;
  var DARKBRICK = 228, BLACKSTONE = 248, DARKCOBBLE = 249, SNOWPACK = 255, MOSSBLOCK = 401, DARKSTONE = 405, BASALT = 406;
  var PLANTB = {}, TREEB = {}, NATB = {};
  function buildSets() {
    GRASS = T.GRASS !== undefined ? T.GRASS : 1; DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    STONE = T.STONE !== undefined ? T.STONE : 3; WATER = T.WATER !== undefined ? T.WATER : 5;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12; LAVA = T.LAVA !== undefined ? T.LAVA : 52;
    PLANTB = {}; TREEB = {}; NATB = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, 238, 239, 100].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [T.LOG, T.LEAVES, 8, 9, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253, 134].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    [GRASS, DIRT, STONE, 4, SAND, 7, COBBLE, 133, MOSS, 142, SLATE, WHITE, SANDSTONE, REDSAND, GRAVEL, COLBASALT, 189, SNOWPACK, 178, 79, 161, MOSSBLOCK, DARKSTONE, DARKCOBBLE, BASALT, BLACKSTONE, DARKBRICK].forEach(function (b) { if (b !== undefined) NATB[b] = 1; });
  }

  var modified = 0, outsideN = 0;
  function put(x, y, z, v) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (y < 1 || y > Math.min(H - 2, 88)) return false;
    if (isPlaced(x, y, z)) return false;
    var o = getv(x, y, z);
    if (o === v) return false;
    if (o === LAVA) return false;
    if (inStored(x, z)) {
      if (!world) return false;
      world[ID(x, y, z)] = v;
      try { if (typeof MARKD === 'function') MARKD(x, z); } catch (_) {}
    } else {
      var ok = false;
      try { if (typeof SETB === 'function') { SETB(x, y, z, v); ok = true; } } catch (_) {}
      try {
        var e = WIN.__c320;
        if (e && e.edits) { if (e.edits.get(x + ',' + y + ',' + z) !== v) { e.edits.set(x + ',' + y + ',' + z, v); e.dirty = 1; } ok = true; }
      } catch (_) {}
      if (!ok) return false;
      outsideN++;
    }
    modified++;
    if (v !== AIR && v !== WATER && y > U.maxCrown) U.maxCrown = y;
    return true;
  }
  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }

  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() { return ((typeof W === 'number' && W > 0) ? W / 864 : 1); }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale() * 2.2; return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function iceIn() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.radii === 'function') { var r = dm.radii(); if (r && isFinite(r.iceIn)) return r.iceIn; } } catch (_) {}
    return 2140 * discScale() * 2.2;
  }
  function regionAt(x, z) {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(Math.round(x), Math.round(z)) || ''); } catch (_) {}
    return '';
  }
  var CTR = [0, 0], ICE = 2140, DISC = false, CS = [], SP = null, ST = [];
  function castles() {
    var out = [];
    try {
      var cs = gv('g9castles') || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); }
    } catch (_) {}
    try { var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null; if (bc && bc.length >= 3) out.push([+bc[1], +bc[2]]); } catch (_) {}
    try {
      var packs = [WIN.__blackCastle371, WIN.__blackCastleBlocks372, WIN.__highlandCastlesBlocks372, WIN.__blackCastleLava369];
      for (var p = 0; p < packs.length; p++) {
        var b3 = packs[p]; if (!b3 || typeof b3.stats !== 'function') continue;
        var s3 = b3.stats(); if (!s3) continue;
        var pts = s3.points || [];
        if (s3.center && isFinite(s3.center.x)) out.push([+s3.center.x, +s3.center.z]);
        for (var q = 0; q < pts.length; q++) { var pt = pts[q]; if (pt && isFinite(pt.x) && isFinite(pt.z)) out.push([+pt.x, +pt.z]); }
      }
    } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { var sp = gv('g9spawn'); if (sp && sp.length >= 3) return [sp[0], sp[2]]; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    return null;
  }
  function settlements() {
    var out = [];
    try {
      var fs = WIN.__firmamentSettlements365;
      if (fs && typeof fs.stats === 'function') {
        var st = fs.stats(), pts = st && st.points;
        if (pts && pts.length) for (var i = 0; i < pts.length; i++) {
          var p = pts[i]; if (!p) continue;
          if (typeof p.length === 'number') { if (p.length >= 3) out.push([+p[1], +p[2]]); else if (p.length === 2) out.push([+p[0], +p[1]]); }
          else if (isFinite(p.x) && isFinite(p.z)) out.push([+p.x, +p.z]);
        }
      }
    } catch (_) {}
    return out;
  }
  var ROADAPI = null, LAVAAPI = null, CAVEAPI = null, STONEAPI = null, RIVERAPI = null;
  function bindGuards() {
    ROADAPI = null; LAVAAPI = null; CAVEAPI = null; STONEAPI = null; RIVERAPI = null;
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') ROADAPI = R; } catch (_) {}
    try { var L = WIN.__blackCastleLava369; if (L && typeof L.isLava === 'function') LAVAAPI = L; } catch (_) {}
    try { var C = WIN.__naturalCaves372; if (C && typeof C.isCaveMouth === 'function') CAVEAPI = C; } catch (_) {}
    try { var S = WIN.__celticStonework373; if (S && (typeof S.isStonework === 'function' || typeof S.isBridge === 'function')) STONEAPI = S; } catch (_) {}
    try { var V = WIN.__ukRiversLochs374; if (V && (typeof V.isLoch === 'function' || typeof V.isRiver === 'function')) RIVERAPI = V; } catch (_) {}
  }
  function onRoad(x, z) { if (!ROADAPI) return false; try { return !!ROADAPI.isOnRoad(x, z); } catch (_) { return false; } }
  function isLavaAt(x, z) { if (!LAVAAPI) return false; try { return !!LAVAAPI.isLava(x, z); } catch (_) { return false; } }
  function isMouth(x, z) { if (!CAVEAPI) return false; try { return !!CAVEAPI.isCaveMouth(x, z); } catch (_) { return false; } }
  function isStone(x, z) {
    if (!STONEAPI) return false;
    try { if (typeof STONEAPI.isStonework === 'function' && STONEAPI.isStonework(x, z)) return true; } catch (_) {}
    try { if (typeof STONEAPI.isBridge === 'function' && STONEAPI.isBridge(x, z)) return true; } catch (_) {}
    return false;
  }
  function isRiverLoch(x, z) {
    if (!RIVERAPI) return false;
    try { if (typeof RIVERAPI.isLoch === 'function' && RIVERAPI.isLoch(x, z)) return true; } catch (_) {}
    try { if (typeof RIVERAPI.isRiver === 'function' && RIVERAPI.isRiver(x, z)) return true; } catch (_) {}
    return false;
  }

  var COLC = new Map();
  function column(x, z) {
    x = Math.round(x); z = Math.round(z);
    var k = (x + 8192) * 16384 + (z + 8192), c = COLC.get(k);
    if (c) return c;
    var top = -1, water = 0, built = 0, lava = 0;
    for (var y = Math.min(H - 2, 88); y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b) continue;
      if (b === WATER) { water = 1; continue; }
      if (b === LAVA) lava = 1;
      if (PLANTB[b] || TREEB[b]) continue;
      if (top < 0) top = y;
      if (!NATB[b]) built = 1;
      if (isPlaced(x, y, z)) built = 1;
      if (top >= 0 && y < top - 6) break;
    }
    c = { top: top, water: water, built: built, lava: lava };
    COLC.set(k, c);
    return c;
  }

  var SPAWN_R = 36, CASTLE_R = 28, SETTLE_R = 16;
  function zoneOK(x, z, serac) {
    if (DISC) {
      var rr = Math.hypot(x - CTR[0], z - CTR[1]);
      if (rr >= ICE - 8) return false;
      var reg = regionAt(x, z);
      if (reg === 'ice_wall' || reg === 'outer_realms' || reg === 'space') return false;
      if (serac && rr < ICE - 170) return false;
    } else {
      if (x < 3 || z < 3 || x >= W - 3 || z >= D - 3) return false;
    }
    return true;
  }
  function guardReason(x, z, serac) {
    x = Math.round(x); z = Math.round(z);
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < SPAWN_R) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < CASTLE_R) return false;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < SETTLE_R) return false;
    if (onRoad(x, z)) return 'road';
    if (isLavaAt(x, z)) return 'lava';
    if (isMouth(x, z)) return 'mouth';
    if (isStone(x, z)) return 'stone';
    if (isRiverLoch(x, z)) return 'river';
    if (!zoneOK(x, z, serac)) return 'zone';
    var c = column(x, z);
    if (c.lava || c.built) return 'built';
    return '';
  }
  function guardOK(x, z, serac) { return guardReason(x, z, serac) === ''; }

  /* ---------------- sites ---------------- */
  /* coastal anchors in disc-local units, near the nominal shoreline; (dx,dz) points out to sea */
  var ANCH = [
    { name: 'west_scotland_hebrides_basalt', kind: 'coast', style: 'basalt', lx: -286, lz: -700, dx: -1, dz: 0 },
    { name: 'north_scotland_caithness_stacks', kind: 'coast', style: 'caithness', lx: 10, lz: -924, dx: 0, dz: -1 },
    { name: 'snowdonia_slate_headland', kind: 'coast', style: 'slate', lx: -421, lz: 400, dx: -1, dz: 0 },
    { name: 'west_ireland_atlantic_arches', kind: 'coast', style: 'moher', lx: -944, lz: 0, dx: -1, dz: 0 },
    { name: 'south_britain_pale_headland', kind: 'coast', style: 'pale', lx: -360, lz: 917, dx: 0, dz: 1 },
    { name: 'ice_rim_seracs_north', kind: 'serac', style: 'glacial', bearing: 200 },
    { name: 'ice_rim_seracs_east', kind: 'serac', style: 'glacial', bearing: 330 },
    { name: 'ice_rim_seracs_south', kind: 'serac', style: 'glacial', bearing: 75 }
  ];
  function chooseSite(a, idx) {
    var k = DISC ? ICE / 2140 : 1;
    var bx, bz, dx = a.dx || 0, dz = a.dz || 0;
    if (DISC) {
      if (a.kind === 'serac') {
        var ang = a.bearing * Math.PI / 180;
        dx = Math.cos(ang); dz = Math.sin(ang);
        var rr = ICE - 95;
        bx = Math.round(CTR[0] + dx * rr); bz = Math.round(CTR[1] + dz * rr);
      } else {
        bx = Math.round(CTR[0] + a.lx * k); bz = Math.round(CTR[1] + a.lz * k);
      }
    } else {
      var m = Math.max(64, Math.round(Math.min(W, D) * 0.1));
      var fb = [[m, m], [W - 1 - m, m], [m, D - 1 - m], [W - 1 - m, D - 1 - m], [W >> 1, m], [W >> 1, D - 1 - m], [m, D >> 1], [W - 1 - m, D >> 1]];
      bx = fb[idx][0]; bz = fb[idx][1];
      if (a.kind === 'serac') { dx = (bx < W / 2) ? -1 : 1; dz = 0; }
      else if (a.dx === 0) { dx = 0; dz = (bz < D / 2) ? -1 : 1; }
      else { dx = (bx < W / 2) ? -1 : 1; dz = 0; }
    }
    return {
      index: idx, name: a.name, kind: a.kind, style: a.style, dx: dx, dz: dz,
      x: bx, z: bz, ax: bx, az: bz, resolved: 0, stamped: 0, saved: 0, planned: 0, stampMs: null, blocks: 0,
      region: '', stack: {}, arch: {}, serac: {}, all: {}, walks: [], view: null, counts: null
    };
  }

  /* ---------- markers at (13,0,13) and (W-14,0,W-14) ---------- */
  var SIG = 223, MARK_BASE = 660;
  function savedMask() {
    try {
      if (!world || W < 32 || D < 32) return 0;
      var a = world[ID(13, 0, 13)], b = world[ID(W - 14, 0, W - 14)];
      if (b !== SIG) return 0;
      if (a >= MARK_BASE && a <= MARK_BASE + 255) return a - MARK_BASE;
      return 0;
    } catch (_) { return 0; }
  }
  function writeMask(mask) {
    try {
      if (!world || W < 32 || D < 32) return;
      world[ID(13, 0, 13)] = MARK_BASE + (mask & 255);
      world[ID(W - 14, 0, W - 14)] = SIG;
      U.markerWritten = 1;
    } catch (_) {}
  }
  function currentMask() {
    var m = 0;
    for (var i = 0; i < SITES.length; i++) if (SITES[i].stamped) m |= (1 << i);
    return m;
  }
  function ready() {
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    if (!world || !world.length) return false;
    try { var dm = WIN.__discMap364; if (dm && dm.on !== 0 && !dm.built && W >= 600) return false; } catch (_) {}
    return true;
  }

  var SITES = [], lastWorld = null;
  function prepare() {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    sync(); buildSets();
    try { PSET = gv('placedSet') || null; } catch (_) { PSET = null; }
    try { GETB = gv('getB'); } catch (_) { GETB = null; }
    try { SETB = gv('setB'); } catch (_) { SETB = null; }
    try { MARKD = gv('markDirty'); } catch (_) { MARKD = null; }
    DISC = discOn();
    CTR = DISC ? discCenter() : [W / 2, D / 2];
    ICE = iceIn();
    U.iceInnerRadius = DISC ? +ICE.toFixed(1) : null;
    U.radiiScale = DISC ? +(ICE / 2140).toFixed(3) : 1;
    U.mapMode = DISC ? 'disc' : 'fallback';
    CS = castles(); SP = spawnXZ(); ST = settlements(); bindGuards();
    COLC = new Map(); SITES = [];
    modified = 0; outsideN = 0; U.maxCrown = 0;
    var mask = savedMask();
    U.savedMask = mask;
    for (var i = 0; i < ANCH.length; i++) {
      var s = chooseSite(ANCH[i], i);
      s.saved = (mask & (1 << i)) ? 1 : 0;
      if (s.saved) s.stamped = 1;
      SITES.push(s);
    }
    U.sites = SITES.length;
    U.built = 1; U.runs++;
    lastWorld = world;
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    U.startupMs = +(t1 - t0).toFixed(2);
    U.startupBlocks = modified;
    refreshStats();
  }

  function key(x, z) { return Math.round(x) + ',' + Math.round(z); }
  function l2w(site, u, v) {
    var px = -site.dz, pz = site.dx;
    return [Math.round(site.x + site.dx * u + px * v), Math.round(site.z + site.dz * u + pz * v)];
  }
  function axisSnap(site) {
    if (Math.abs(site.dx) >= Math.abs(site.dz)) { site.dx = site.dx >= 0 ? 1 : -1; site.dz = 0; }
    else { site.dz = site.dz >= 0 ? 1 : -1; site.dx = 0; }
  }
  function isSeaCol(x, z) {
    if (DISC) { var reg = regionAt(x, z); if (reg === 'ocean') return true; }
    var c = column(x, z);
    return !!(c.water && c.top < SEA);
  }

  /* local footprint extents */
  var CU0 = -24, CU1 = 32, CV = 19;       /* coastal: u inland negative, seaward positive */
  var SU0 = -16, SU1 = 16, SV = 18;       /* serac */

  function footprintCells(site) {
    var cells = [];
    var u0 = site.kind === 'coast' ? CU0 : SU0, u1 = site.kind === 'coast' ? CU1 : SU1, vm = site.kind === 'coast' ? CV : SV;
    for (var u = u0; u <= u1; u += 4) for (var v = -vm; v <= vm; v += 4) cells.push([u, v]);
    return cells;
  }
  function scoreAt(site, x, z, dx, dz) {
    var save = [site.x, site.z, site.dx, site.dz];
    site.x = x; site.z = z; site.dx = dx; site.dz = dz;
    var cells = footprintCells(site), bad = 0, sea = 0, land = 0;
    var serac = site.kind === 'serac';
    for (var i = 0; i < cells.length; i++) {
      var p = l2w(site, cells[i][0], cells[i][1]);
      if (!guardOK(p[0], p[1], serac)) { bad++; continue; }
      if (isSeaCol(p[0], p[1])) sea++; else land++;
    }
    var shoreBonus = 0;
    if (!serac && DISC) {
      var inl = l2w(site, -16, 0), out = l2w(site, 20, 0);
      if (isSeaCol(inl[0], inl[1])) shoreBonus -= 30;
      if (!isSeaCol(out[0], out[1])) shoreBonus -= 30;
      if (sea < 8 || land < 8) shoreBonus -= 20;
    }
    if (serac && DISC) {
      var rr = Math.hypot(x - CTR[0], z - CTR[1]);
      shoreBonus -= Math.abs(rr - (ICE - 95)) * 0.5;
    }
    site.x = save[0]; site.z = save[1]; site.dx = save[2]; site.dz = save[3];
    return { bad: bad, score: -bad * 100 + shoreBonus };
  }
  function plannedPathLocal(site) {
    var out = [];
    if (site.kind === 'coast') {
      for (var v = -15; v <= 15; v++) out.push([-15, v]);
      var sy = SEA + 24, su = -14, sv = 15, dir = -1, runLen = 0;
      out.push([su, sv]);
      while (sy > SEA + 1) {
        sy -= 1;
        if (runLen >= 3 && su < -3) { su += 1; runLen = 0; }
        else { sv += dir; runLen++; if (sv <= -15 || sv >= 15) dir = -dir; }
        out.push([su, sv]);
      }
      var vStart = sv + (dir > 0 ? -1 : 1);
      for (var v2 = vStart; v2 >= -16 && v2 <= 16; v2 += (dir > 0 ? -1 : 1)) out.push([1, v2]);
      var cu = su;
      while (cu !== 1) { cu += (cu < 1 ? 1 : -1); out.push([cu, sv]); }
    } else {
      for (var v3 = -15; v3 <= 15; v3++) { out.push([-12, v3]); out.push([-13, v3]); }
      out.push([-9, 0]); out.push([-8, 0]); out.push([-7, 0]);
    }
    return out;
  }
  function pathGuardHits(site, x, z, dx, dz) {
    var save = [site.x, site.z, site.dx, site.dz];
    site.x = x; site.z = z; site.dx = dx; site.dz = dz;
    axisSnap(site);
    var pts = plannedPathLocal(site), hits = 0;
    var serac = site.kind === 'serac';
    for (var i = 0; i < pts.length; i++) {
      var p = l2w(site, pts[i][0], pts[i][1]);
      if (!guardOK(p[0], p[1], serac)) hits++;
      /* width cell beside the path */
      var q = l2w(site, pts[i][0], pts[i][1] + (site.kind === 'coast' ? -1 : 1));
      if (!guardOK(q[0], q[1], serac)) hits += 0.25;
    }
    site.x = save[0]; site.z = save[1]; site.dx = save[2]; site.dz = save[3];
    return hits;
  }
  function resolveSite(site) {
    if (site.resolved) return;
    site.resolved = 1;
    var k = DISC ? ICE / 2140 : 1;
    var step = Math.max(6, Math.round(8 * Math.min(k, 2.2)));
    var best = null, bestScore = -1e9, bestBad = 1e9;
    var maxRing = DISC ? 14 : 8;
    for (var ring = 0; ring <= maxRing; ring++) {
      var n = ring === 0 ? 1 : 12;
      for (var t = 0; t < n; t++) {
        var ang = (t / n) * Math.PI * 2 + site.index * 0.5;
        var x = Math.round(site.ax + Math.cos(ang) * ring * step);
        var z = Math.round(site.az + Math.sin(ang) * ring * step);
        var dx = site.dx, dz = site.dz;
        if (site.kind === 'serac' && DISC) {
          var vx = x - CTR[0], vz = z - CTR[1], L = Math.hypot(vx, vz) || 1;
          dx = vx / L; dz = vz / L;
          var rr = L;
          if (Math.abs(rr - (ICE - 95)) > 40) continue;
        }
        var sc = scoreAt(site, x, z, dx, dz);
        var ph = pathGuardHits(site, x, z, dx, dz);
        var rank = ph * 1000 + sc.bad;
        if (rank < bestBad || (rank === bestBad && sc.score > bestScore)) { bestBad = rank; bestScore = sc.score; best = [x, z, dx, dz, rank, ph]; }
      }
      if (best && best[5] === 0 && best[4] < 1000 && ring >= 1 && (!DISC || site.kind === 'serac' || bestScore > -10)) break;
      if (best && best[5] === 0 && ring >= 4) break;
    }
    if (best) { site.x = best[0]; site.z = best[1]; site.dx = best[2]; site.dz = best[3]; }
    axisSnap(site);
    site.region = DISC ? regionAt(site.x, site.z) : 'fallback';
  }

  /* ---------------- materials ---------------- */
  function pick(x, z, s, list) {
    var r = hsh(Math.floor(x / 2), Math.floor(z / 2), s), acc = 0;
    for (var i = 0; i < list.length; i++) { acc += list[i][1]; if (r < acc) return list[i][0]; }
    return list[list.length - 1][0];
  }
  /* cliff / stack face material with strata bands (bands 2-4 thick, shifting along the face) */
  function faceMat(site, x, y, z, rel) {
    var shift = Math.floor(hsh(Math.floor((x + z) / 8), site.index, 9) * 3);
    var band = Math.floor((rel + shift) / 3);
    var st = site.style;
    if (st === 'basalt') {
      if (rel >= 1 && rel <= 12 && hsh(x * 3 + z, z, 4) < 0.30 && ((rel - 1) % 7) < 5) return COLBASALT;
      if (band % 3 === 2) return BLACKSTONE;
      return pick(x, y + z, 5, [[BASALT, 0.62], [COLBASALT, 0.2], [BLACKSTONE, 0.18]]);
    }
    if (st === 'caithness') {
      if (band % 4 === 3) return SLATE;
      return pick(x, y + z, 6, [[DARKSTONE, 0.5], [SLATE, 0.3], [STONE, 0.2]]);
    }
    if (st === 'slate') {
      var diag = Math.floor((x + z + Math.floor(y / 2)) / 3) % 2;
      if (band % 4 === 3) return DARKCOBBLE;
      return diag ? pick(x, y + z, 7, [[SLATE, 0.6], [DARKSTONE, 0.4]]) : pick(x, y + z, 8, [[DARKSTONE, 0.55], [SLATE, 0.3], [DARKCOBBLE, 0.15]]);
    }
    if (st === 'moher') {
      if (rel === 13 || rel === 14 || rel === 20 || rel === 21) return hsh(x, z, 3) < 0.7 ? SANDSTONE : WHITE;
      if (band % 3 === 1) return STONE;
      return pick(x, y + z, 9, [[DARKSTONE, 0.7], [STONE, 0.2], [DARKCOBBLE, 0.1]]);
    }
    /* pale */
    if (band % 3 === 2) return SANDSTONE;
    return pick(x, y + z, 10, [[WHITE, 0.55], [SANDSTONE, 0.25], [STONE, 0.2]]);
  }
  function crownMat(site, x, z) {
    if (site.style === 'basalt') return pick(x, z, 11, [[GRASS, 0.6], [HEATHER, 0.25], [BASALT, 0.15]]);
    if (site.style === 'slate') return pick(x, z, 12, [[GRASS, 0.5], [SLATE, 0.3], [HEATHER, 0.2]]);
    if (site.style === 'pale') return pick(x, z, 13, [[GRASS, 0.7], [WHITE, 0.3]]);
    return pick(x, z, 14, [[GRASS, 0.65], [HEATHER, 0.35]]);
  }
  function shoreMat(site, x, z) {
    if (site.style === 'basalt') return pick(x, z, 15, [[BASALT, 0.4], [COLBASALT, 0.3], [GRAVEL, 0.3]]);
    if (site.style === 'pale') return pick(x, z, 16, [[SAND, 0.4], [WHITE, 0.3], [GRAVEL, 0.3]]);
    return pick(x, z, 17, [[GRAVEL, 0.4], [STONE, 0.3], [SAND, 0.3]]);
  }
  function pathMat(site, x, z) {
    if (site.style === 'basalt') return pick(x, z, 18, [[BASALT, 0.5], [GRAVEL, 0.5]]);
    if (site.style === 'slate') return pick(x, z, 19, [[SLATE, 0.6], [GRAVEL, 0.4]]);
    if (site.style === 'pale') return pick(x, z, 20, [[WHITE, 0.5], [GRAVEL, 0.5]]);
    return pick(x, z, 21, [[GRAVEL, 0.6], [STONE, 0.4]]);
  }

  /* ---------------- column writers ---------------- */
  function clearAbove(x, z, fromY, toY) {
    for (var y = fromY; y <= toY && y <= H - 2; y++) {
      var b = getv(x, y, z);
      if (b) put(x, y, z, AIR);
    }
  }
  function solidTopScan(x, z) {
    for (var y = H - 2; y >= 1; y--) { var b = getv(x, y, z); if (b && b !== WATER && !PLANTB[b] && !TREEB[b]) return y; }
    return 0;
  }
  /* fill a solid column up to topY (inclusive) ; face material by rel height; crown material on top */
  function buildSolid(site, x, z, topY, topMat, kindFace) {
    topY = Math.min(topY, 88);
    var cur = solidTopScan(x, z);
    if (cur > topY) clearAbove(x, z, topY + 1, Math.min(H - 2, cur + 6));
    var lo = Math.max(1, Math.min(cur, topY) - 2);
    if (cur < SEA - 6) lo = Math.max(1, SEA - 6);
    for (var y = lo; y < topY; y++) {
      var b = getv(x, y, z);
      if (y > cur || b === WATER || b === AIR || PLANTB[b] || TREEB[b] || y >= topY - 14) {
        put(x, y, z, kindFace(y - SEA));
      }
    }
    put(x, topY, z, topMat);
    clearAbove(x, z, topY + 1, Math.min(H - 2, Math.max(cur, topY) + 8));
  }
  function buildSea(x, z, floorY, bedMat) {
    var cur = solidTopScan(x, z);
    floorY = Math.max(2, floorY);
    if (cur > floorY) clearAbove(x, z, floorY + 1, Math.min(H - 2, cur + 8));
    for (var y = Math.max(1, Math.min(cur, floorY) - 1); y < floorY; y++) { var b = getv(x, y, z); if (!b || b === WATER) put(x, y, z, STONE); }
    put(x, floorY, z, bedMat);
    for (var y2 = floorY + 1; y2 <= SEA; y2++) put(x, y2, z, WATER);
    clearAbove(x, z, SEA + 1, Math.min(H - 2, Math.max(cur, SEA) + 8));
  }

  function surfSolidY(x, z) {
    for (var y = H - 2; y >= 1; y--) { var b = getv(x, y, z); if (b && b !== WATER) return y; }
    return -1;
  }
  function standY(x, z) { return surfSolidY(x, z) + 1; }
  function standOK(x, z) {
    var y = surfSolidY(x, z);
    if (y < 1) return false;
    if (getv(x, y, z) === WATER) return false;
    var a1 = getv(x, y + 1, z), a2 = getv(x, y + 2, z);
    if (a1 && a1 !== WATER) return false;
    if (a2 && a2 !== WATER) return false;
    return true;
  }

  /* ---------------- coastal site ---------------- */
  function coastProfile(u, v, idx) {
    /* returns {kind, top} ; kind: crown, cliff, platform, sea */
    var wob = Math.round(Math.sin(v * 0.23 + idx * 1.7) * 1.6 + Math.sin(v * 0.51 + idx) * 0.8);
    var uu = u - wob * 0.0;
    var crownTop = SEA + 24;
    if (uu <= -12) {
      var t = crownTop - (uu <= -20 ? 1 : 0) + ((Math.abs(v) % 9 === 4 && uu > -22) ? -1 : 0);
      return { kind: 'crown', top: t };
    }
    if (uu <= -9) return { kind: 'cliff', top: SEA + 22 - (Math.abs(v) % 7 === 2 ? 1 : 0) };
    if (uu <= -7) return { kind: 'cliff', top: SEA + 16 };
    if (uu <= -5) return { kind: 'cliff', top: SEA + 10 + (Math.abs(v) % 5 === 1 ? 1 : 0) };
    if (uu <= -3) return { kind: 'cliff', top: SEA + 5 };
    if (uu <= 2) return { kind: 'platform', top: SEA + 1 - ((uu >= 1 && Math.abs(v) % 6 === 3) ? 1 : 0) };
    return { kind: 'sea', top: SEA - 3 - (uu > 14 ? 1 : 0) };
  }

  var STACKS = [[13, -11, 2, 21], [21, -3, 2, 17], [15, 6, 1, 14], [25, 12, 2, 19]];
  /* arch: legs and opening along v, at u 6..9 */
  var ARCH_U0 = 6, ARCH_U1 = 9;

  function planCoast(site, write) {
    var idx = site.index;
    site.stack = {}; site.arch = {}; site.serac = {}; site.all = {}; site.walks = []; site.view = null;
    var counts = { stack: 0, arch: 0, pool: 0, cliff: 0, path: 0, sea: 0, serac: 0, iceArch: 0, crevasse: 0, skipped: 0 };
    var okCache = new Map();
    function ok(x, z) {
      var k = key(x, z);
      if (okCache.has(k)) return okCache.get(k);
      var r = guardOK(x, z, false);
      okCache.set(k, r);
      if (!r) counts.skipped++;
      return r;
    }
    function mark(x, z, kind) {
      var k = key(x, z);
      site.all[k] = 1;
      if (kind === 'stack') { site.stack[k] = 1; counts.stack++; }
      else if (kind === 'arch') { site.arch[k] = 1; site.stack[k] = 1; counts.arch++; }
      else if (kind) counts[kind] = (counts[kind] || 0) + 1;
    }
    var face = function (rel) { return faceMat(site, this && this.x || 0, 0, 0, rel); };

    /* path plan (local coords) with target heights */
    var crownY = SEA + 24;
    var overlook = [], stair = [], shore = [];
    for (var v = -15; v <= 15; v++) overlook.push({ u: -15, v: v, y: crownY });
    /* stepped cliffside stair: switchback cut along the cliff face (moves along v, one block seaward
       every 3 steps), descending exactly 1 per step from the crown down to the tidal platform */
    var sy = crownY, su = -14, sv = 15, dir = -1, runLen = 0;
    stair.push({ u: su, v: sv, y: sy });
    while (sy > SEA + 1) {
      sy -= 1;
      if (runLen >= 3 && su < -3) { su += 1; runLen = 0; }
      else { sv += dir; runLen++; if (sv <= -15 || sv >= 15) dir = -dir; }
      stair.push({ u: su, v: sv, y: sy });
    }
    var stairEndU = su, stairEndV = sv;
    var vStart = stairEndV + (dir > 0 ? -1 : 1);
    for (var v2 = vStart; v2 >= -16 && v2 <= 16; v2 += (dir > 0 ? -1 : 1)) shore.push({ u: 1, v: v2, y: SEA + 1 });
    if (stairEndU !== 1) {
      /* join the stair foot to the shore path with a flat connector (in walking order) */
      var conn = [], cu = stairEndU;
      while (cu !== 1) { cu += (cu < 1 ? 1 : -1); conn.push({ u: cu, v: stairEndV, y: SEA + 1 }); }
      shore = conn.concat(shore);
    }
    var pathSet = new Map();
    function addPath(list) { for (var i = 0; i < list.length; i++) { var p = list[i]; for (var dv = 0; dv <= 1; dv++) pathSet.set((p.u) + ',' + (p.v - dv), p.y); } }
    addPath(overlook); addPath(stair); addPath(shore);

    /* pools on platform */
    var pools = [[-1, -8, 2], [0, -1, 2], [-1, 7, 1]];

    for (var u = CU0; u <= CU1; u++) {
      for (var v3 = -CV; v3 <= CV; v3++) {
        var pw = l2w(site, u, v3), x = pw[0], z = pw[1];
        if (!ok(x, z)) continue;
        var prof = coastProfile(u, v3, idx);
        var pk = u + ',' + v3;
        var isPath = pathSet.has(pk);
        var faceF = (function (xx, zz) { return function (rel) { return faceMat(site, xx, 0, zz, rel); }; })(x, z);

        /* stacks */
        var inStack = null;
        for (var s = 0; s < STACKS.length; s++) {
          var S = STACKS[s];
          var d = Math.max(Math.abs(u - S[0]), Math.abs(v3 - S[1]));
          var rr = Math.hypot(u - S[0], v3 - S[1]);
          if (rr <= S[2] + 0.45) { inStack = { s: S, rr: rr, d: d }; break; }
        }
        /* arch */
        var inArch = (u >= ARCH_U0 && u <= ARCH_U1 && v3 >= -6 && v3 <= 3);
        if (inStack && u >= 4) {
          var S2 = inStack.s;
          var topRel = S2[3];
          var shrink = inStack.rr > S2[2] - 0.6 ? 2 + ((u + v3) % 2) : 0;
          if (inStack.rr > S2[2] - 0.05 && ((u * 3 + v3) % 3 === 0)) shrink += 1;
          var top = SEA + topRel - shrink;
          if (write) buildSolid(site, x, z, top, faceF(top - SEA), faceF);
          mark(x, z, 'stack');
          continue;
        }
        if (inArch) {
          var leg = (v3 <= -4) || (v3 >= 1);
          var roofBase = SEA + 6, roofTop = SEA + 8 + ((u === ARCH_U0 + 1 || u === ARCH_U1 - 1) ? 1 : 0);
          if (leg) {
            var lt = roofTop - ((v3 === -6 || v3 === 3) ? 1 : 0);
            if (write) buildSolid(site, x, z, lt, faceF(lt - SEA), faceF);
          } else {
            if (write) {
              buildSea(x, z, SEA - 3, shoreMat(site, x, z));
              for (var y = roofBase; y <= roofTop; y++) put(x, y, z, y === roofBase && site.style === 'moher' ? DARKBRICK : faceF(y - SEA));
            }
          }
          mark(x, z, 'arch');
          continue;
        }
        if (prof.kind === 'sea') {
          if (write) buildSea(x, z, prof.top, shoreMat(site, x, z));
          mark(x, z, 'sea');
          continue;
        }
        /* tidal pools */
        var inPool = false;
        if (prof.kind === 'platform' && !isPath) {
          for (var q = 0; q < pools.length; q++) {
            var P = pools[q];
            if (Math.hypot((u - P[0]) * 1.2, v3 - P[1]) <= P[2]) { inPool = true; break; }
          }
        }
        if (inPool) {
          if (write) {
            buildSea(x, z, SEA - 1, shoreMat(site, x, z));
          }
          mark(x, z, 'pool');
          continue;
        }
        var topY = prof.top, topM;
        if (isPath) { topY = pathSet.get(pk); topM = pathMat(site, x, z); }
        else if (prof.kind === 'crown') topM = crownMat(site, x, z);
        else if (prof.kind === 'platform') topM = (prof.top <= SEA) ? WATER : shoreMat(site, x, z);
        else topM = faceF(topY - SEA);
        if (prof.kind === 'platform' && prof.top <= SEA && !isPath) {
          if (write) buildSea(x, z, SEA - 2, shoreMat(site, x, z));
          mark(x, z, 'pool');
          continue;
        }
        if (write) {
          buildSolid(site, x, z, topY, topM, faceF);
          /* moss on wet cliff ledges */
          if (!isPath && prof.kind === 'cliff' && hsh(x, z, 31) < 0.12) put(x, topY, z, MOSS);
        }
        mark(x, z, isPath ? 'path' : 'cliff');
      }
    }
    function toWorldWalk(list) {
      var out = [];
      for (var i = 0; i < list.length; i++) { var p = l2w(site, list[i].u, list[i].v); if (okCache.get(key(p[0], p[1])) !== false) out.push({ x: p[0], z: p[1] }); }
      return out;
    }
    site.walks = [toWorldWalk(overlook), toWorldWalk(stair), toWorldWalk(shore)];
    var vp = l2w(site, -15, 0);
    site.view = { x: vp[0], z: vp[1] };
    site.counts = counts;
    site.planned = 1;
  }

  /* ---------------- glacial serac site ---------------- */
  function iceMat(x, y, z) {
    var r = hsh(Math.floor(x / 2), Math.floor((y + z) / 2), 41);
    if (r < 0.05) return DARKSTONE;
    if (r < 0.09) return STONE;
    if (r < 0.13) return DARKCOBBLE;
    return SNOWPACK;
  }
  var SERACS = [[-2, -12, 1, 9], [3, -7, 1, 12], [-4, 12, 1, 8], [4, 14, 1, 10], [8, -13, 1, 7]];
  /* ice arch centred at u 2, opening along v between legs */
  function planSerac(site, write) {
    site.stack = {}; site.arch = {}; site.serac = {}; site.all = {}; site.walks = []; site.view = null;
    var counts = { stack: 0, arch: 0, pool: 0, cliff: 0, path: 0, sea: 0, serac: 0, iceArch: 0, crevasse: 0, skipped: 0 };
    var okCache = new Map();
    function ok(x, z) {
      var k = key(x, z);
      if (okCache.has(k)) return okCache.get(k);
      var r = guardOK(x, z, true);
      okCache.set(k, r);
      if (!r) counts.skipped++;
      return r;
    }
    function mark(x, z, kind) {
      var k = key(x, z);
      site.all[k] = 1;
      if (kind === 'serac' || kind === 'iceArch') site.serac[k] = 1;
      counts[kind] = (counts[kind] || 0) + 1;
    }
    var shelf = SEA + 3;          /* frozen shelf surface */
    var ledge = SEA + 6;          /* raised lookout ledge */
    var look = [], steps = [];
    for (var v = -15; v <= 15; v++) look.push({ u: -12, v: v, y: ledge });
    /* steps from shelf up to ledge: 3 steps of 1 */
    /* from the ledge edge (u -10, ledge) down 1 per step onto the shelf (u -7) */
    steps.push({ u: -9, v: 0, y: ledge - 1 });
    steps.push({ u: -8, v: 0, y: ledge - 2 });
    steps.push({ u: -7, v: 0, y: shelf });
    var pathSet = new Map();
    for (var i = 0; i < look.length; i++) { pathSet.set(look[i].u + ',' + look[i].v, look[i].y); pathSet.set((look[i].u - 1) + ',' + look[i].v, look[i].y); }
    for (var j = 0; j < steps.length; j++) { pathSet.set(steps[j].u + ',' + steps[j].v, steps[j].y); pathSet.set(steps[j].u + ',' + (steps[j].v + 1), steps[j].y); }
    /* approach on shelf leading to steps */
    for (var u0 = -7; u0 <= -7; u0++) {}

    for (var u = SU0; u <= SU1; u++) {
      for (var v2 = -SV; v2 <= SV; v2++) {
        var pw = l2w(site, u, v2), x = pw[0], z = pw[1];
        if (!ok(x, z)) continue;
        var iceF = (function (xx, zz) { return function () { return iceMat(xx, 0, zz); }; })(x, z);
        var pk = u + ',' + v2;
        /* serac spires */
        var sp = null;
        for (var q = 0; q < SERACS.length; q++) {
          var S = SERACS[q];
          if (Math.max(Math.abs(u - S[0]), Math.abs(v2 - S[1])) <= S[2]) { sp = S; break; }
        }
        var archZone = (u >= 0 && u <= 4 && v2 >= -3 && v2 <= 4);
        var crev = ((v2 === -9 || v2 === 9) && u >= -6 && u <= 10 && !sp);
        if (sp) {
          var uneven = Math.floor(hsh(u, v2, 44) * 3) - 1;
          var top = shelf + sp[3] + uneven;
          var overhang = (u === sp[0] + sp[2] + 0) ? 0 : 0;
          if (write) {
            buildSolid(site, x, z, top, SNOWPACK, function (rel) { return iceMat(x, rel, z); });
          }
          mark(x, z, 'serac');
          continue;
        }
        if (archZone) {
          var leg = (v2 <= -2) || (v2 >= 3);
          if (leg) {
            var lt = shelf + 9 - ((v2 === -3 || v2 === 4) ? 1 : 0) + ((u === 2) ? 1 : 0);
            if (write) buildSolid(site, x, z, lt, SNOWPACK, function (rel) { return iceMat(x, rel, z); });
          } else {
            if (write) {
              buildSolid(site, x, z, shelf, SNOWPACK, function (rel) { return iceMat(x, rel, z); });
              for (var y = shelf + 6; y <= shelf + 8; y++) put(x, y, z, y === shelf + 6 && hsh(x, z, 5) < 0.25 ? DARKSTONE : SNOWPACK);
            }
          }
          mark(x, z, 'iceArch');
          continue;
        }
        if (crev && !pathSet.has(pk)) {
          var depth = 3 + Math.floor(hsh(u, v2, 46) * 3);
          if (write) {
            buildSolid(site, x, z, shelf, SNOWPACK, function (rel) { return iceMat(x, rel, z); });
            for (var yc = shelf; yc > shelf - depth; yc--) put(x, yc, z, AIR);
            put(x, shelf - depth, z, DARKSTONE);
          }
          mark(x, z, 'crevasse');
          continue;
        }
        var topY = shelf, mat = SNOWPACK;
        if (u <= -10) { topY = ledge; }
        if (pathSet.has(pk)) { topY = pathSet.get(pk); mat = (hsh(x, z, 47) < 0.2) ? DARKCOBBLE : SNOWPACK; }
        else if (u <= -10) mat = SNOWPACK;
        else mat = hsh(Math.floor(x / 2), Math.floor(z / 2), 48) < 0.08 ? DARKSTONE : SNOWPACK;
        /* stepped rim toward the ice wall */
        if (u >= 13 && !pathSet.has(pk)) topY = shelf - 1;
        if (write) buildSolid(site, x, z, topY, mat, function (rel) { return iceMat(x, rel, z); });
        mark(x, z, pathSet.has(pk) ? 'path' : 'shelf');
      }
    }
    function toWorldWalk(list) {
      var out = [];
      for (var i2 = 0; i2 < list.length; i2++) { var p = l2w(site, list[i2].u, list[i2].v); if (okCache.get(key(p[0], p[1])) !== false) out.push({ x: p[0], z: p[1] }); }
      return out;
    }
    var approach = [{ u: -8, v: 0 }, { u: -9, v: 0 }];
    site.walks = [toWorldWalk(look), toWorldWalk(steps.concat(approach))];
    var vp = l2w(site, -12, 0);
    site.view = { x: vp[0], z: vp[1] };
    site.counts = counts;
    site.planned = 1;
  }

  function planAndBuild(site, write) {
    resolveSite(site);
    if (site.kind === 'coast') planCoast(site, write); else planSerac(site, write);
  }

  function stampSite(i, write) {
    var site = SITES[i];
    if (!site || site.stamped) return 0;
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var before = modified;
    COLC = new Map();
    planAndBuild(site, write);
    COLC = new Map();
    site.stamped = 1;
    site.blocks = modified - before;
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    site.stampMs = +(t1 - t0).toFixed(1);
    if (write) writeMask(currentMask() | savedMask());
    refreshStats();
    return 1;
  }

  function refreshStats() {
    U.stampedCount = SITES.filter(function (s) { return s.stamped; }).length;
    U.blocksModified = modified;
    U.outsideCells = outsideN;
    var tot = {};
    U.anchors = SITES.map(function (s, i) {
      if (s.counts) for (var k in s.counts) tot[k] = (tot[k] || 0) + (s.counts[k] || 0);
      var rr = DISC ? +Math.hypot(s.x - CTR[0], s.z - CTR[1]).toFixed(1) : null;
      return { index: i, name: s.name, kind: s.kind, style: s.style, x: s.x, z: s.z, radius: rr, region: s.region, stamped: s.stamped, saved: s.saved, stampMs: s.stampMs, blocks: s.blocks, view: s.view, counts: s.counts || null };
    });
    U.stackColumns = tot.stack || 0; U.archColumns = tot.arch || 0; U.poolColumns = tot.pool || 0; U.cliffColumns = tot.cliff || 0;
    U.pathColumns = tot.path || 0; U.seaColumns = tot.sea || 0; U.seracColumns = tot.serac || 0; U.iceArchColumns = tot.iceArch || 0;
    U.crevasseColumns = tot.crevasse || 0; U.skippedGuard = tot.skipped || 0;
    U.points = SITES.map(function (s, i) { return { kind: s.kind === 'coast' ? 'coastal_stacks' : 'icewall_seracs', name: s.name, index: i, x: s.x, z: s.z }; });
    var ms = null, mc = null, mt = null;
    var road = 0, lava = 0, mouth = 0, stone = 0, riv = 0;
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      if (!s.planned) continue;
      for (var kk in s.all) {
        var p = kk.split(','), x = +p[0], z = +p[1];
        if (SP) { var ds = Math.hypot(x - SP[0], z - SP[1]); if (ms === null || ds < ms) ms = ds; }
        for (var c = 0; c < CS.length; c++) { var dc = Math.hypot(x - CS[c][0], z - CS[c][1]); if (mc === null || dc < mc) mc = dc; }
        for (var t = 0; t < ST.length; t++) { var dt = Math.hypot(x - ST[t][0], z - ST[t][1]); if (mt === null || dt < mt) mt = dt; }
        if (onRoad(x, z)) road++;
        if (isLavaAt(x, z)) lava++;
        if (isMouth(x, z)) mouth++;
        if (isStone(x, z)) stone++;
        if (isRiverLoch(x, z)) riv++;
      }
    }
    U.minSpawnDist = ms === null ? null : +ms.toFixed(1);
    U.minCastleClearance = mc === null ? null : +mc.toFixed(1);
    U.minSettlementDist = mt === null ? null : +mt.toFixed(1);
    U.roadCells = road; U.lavaCells = lava; U.caveMouthCells = mouth; U.stoneworkCells = stone; U.riverLochCells = riv;
  }

  function stampAllForTest() {
    try {
      if (isOff()) return 0;
      sync();
      if (!ready()) return 0;
      if (!U.built || lastWorld !== world) prepare();
      var n = 0;
      for (var i = 0; i < SITES.length; i++) if (stampSite(i, !SITES[i].saved)) n++;
      return n;
    } catch (e) { ERR('stampAll', e); return 0; }
  }
  function playerXZ() {
    try { var P = gv('P'); if (P && isFinite(P.x) && isFinite(P.z)) return [P.x, P.z]; } catch (_) {}
    return null;
  }
  var PROX = 300;
  function proximityStamp() {
    var p = playerXZ();
    if (!p) return;
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      if (s.stamped) continue;
      var d = Math.min(Math.hypot(p[0] - s.x, p[1] - s.z), Math.hypot(p[0] - s.ax, p[1] - s.az));
      if (d <= PROX) stampSite(i, !s.saved);
    }
  }
  function tick(opts) {
    U.ticks++;
    try {
      if (isOff()) { U.enabled = 0; return; }
      U.enabled = 1;
      sync();
      if (!ready()) return;
      if (!U.built || lastWorld !== world) { prepare(); if (!(opts && opts.stampAll)) return; }
      if (opts && opts.stampAll) { for (var i = 0; i < SITES.length; i++) stampSite(i, !SITES[i].saved); return; }
      proximityStamp();
    } catch (e) { ERR('tick', e); }
  }
  function ensurePlanned(i) {
    var s = SITES[i];
    if (s && !s.planned) { try { COLC = new Map(); planAndBuild(s, false); } catch (e) { ERR('plan', e); } }
    return s;
  }
  function query(kind, x, z) {
    var k = key(x, z);
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      if (!s.stamped && !s.saved) continue;
      ensurePlanned(i);
      if (s[kind][k]) return true;
    }
    return false;
  }
  function isSeaStack(x, z) { try { return query('stack', Math.round(x), Math.round(z)); } catch (_) { return false; } }
  function isSerac(x, z) { try { return query('serac', Math.round(x), Math.round(z)); } catch (_) { return false; } }
  function teleportTo(index) {
    try {
      sync();
      if (isOff()) return null;
      if (!ready()) return null;
      if (!U.built || lastWorld !== world) prepare();
      if (!SITES.length) return null;
      var i = ((index | 0) % SITES.length + SITES.length) % SITES.length;
      var s = SITES[i];
      if (!s.stamped) stampSite(i, !s.saved);
      ensurePlanned(i);
      if (!s.view || !standOK(s.view.x, s.view.z)) {
        var found = null;
        for (var w = 0; w < s.walks.length && !found; w++) for (var q = 0; q < s.walks[w].length && !found; q++) {
          var c = s.walks[w][q];
          if (standOK(c.x, c.z)) found = { x: c.x, z: c.z };
        }
        if (found) s.view = found;
      }
      var P = gv('P');
      var v = s.view;
      if (P && v) {
        P.x = v.x + 0.5; P.z = v.z + 0.5; P.y = standY(v.x, v.z);
        P.yaw = Math.atan2(-(s.x - v.x), -(s.z - v.z)); P.pitch = -0.2;
        try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      }
      return { index: i, name: s.name, site: { x: s.x, z: s.z }, viewer: P ? { x: P.x, y: P.y, z: P.z } : v };
    } catch (e) { ERR('teleport', e); return null; }
  }
  function walksOf(i) { var s = SITES[i]; if (!s) return []; ensurePlanned(i); return s.walks || []; }

  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    try { return JSON.parse(JSON.stringify(o)); } catch (_) { return o; }
  };
  U.isSeaStack = isSeaStack;
  U.isSerac = isSerac;
  U.teleportTo = teleportTo;
  U.stampAllForTest = stampAllForTest;
  U.walksOf = walksOf;
  U.disable = function () { U.liveDisabled = 1; U.enabled = 0; };
  U.enable = function () { U.liveDisabled = 0; U.enabled = 1; tick(); };
  U.tick = tick;

  try { WIN.setTimeout(tick, 1800); } catch (_) {}
  try { WIN.setInterval(tick, 5000); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
