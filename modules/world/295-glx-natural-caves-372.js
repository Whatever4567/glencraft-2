
/* GLX-NATURAL-CAVES-372: natural underground cave networks across Britain, Ireland and the outer continents.
   Each network: a mossy stone and slate hillside cave mouth with a walkable 1-block stepped stone stair
   descending into the earth (headroom 4), winding tunnels linking 2-3 vaulted chambers (ceiling 6-10),
   uneven stepped chamber floors, stalactites, stalagmites and rock pillars, shallow subterranean pools,
   layered geological wall strata (limestone / stone / cobble above, slate / basalt mid, deepslate /
   obsidian low) and glowing mineral seams (glowrock, crystals, diamond, redstone, sunstone, ores).
   Pure native-block craftsmanship: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Lazy: the first tick only picks the 8 anchors (0 block writes); a network is carved once when the
   player comes within 300 blocks of its mouth, or by teleportTo / stampAllForTest / tick({stampAll:true}).
   Off-switches: ?noNaturalCaves372=1, window.__noNaturalCaves372, localStorage.glen_nonaturalcaves372 === '1'. */
(function glxNaturalCaves372(WIN) {
  'use strict';
  if (!WIN || WIN.__naturalCaves372) return;

  var U = WIN.__naturalCaves372 = {
    ver: 'natural-caves-372', enabled: 1, built: 0, runs: 0, ticks: 0, mapMode: '', networks: 0, stampedCount: 0,
    savedMask: 0, markerWritten: 0, startupMs: 0, startupBlocks: 0, blocksModified: 0, outsideCells: 0,
    carvedAir: 0, chambers: 0, mouths: 0, mineralSeams: 0, glowBlocks: 0, strataBlocks: 0, stalactites: 0,
    stalagmites: 0, pillars: 0, pools: 0, arches: 0, maxRampStep: 0, minHeadroom: 99, minFloorY: 999,
    minSpawnDist: null, minCastleClearance: null, minSettlementDist: null, roadCells: 0, lavaCells: 0,
    iceWallCells: 0, oceanColumns: 0, waterBreaches: 0, maxRadius: 0, iceInnerRadius: null, radiiScale: 1,
    drawCalls: 0, lights: 0, anchors: [], points: [], liveDisabled: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noNaturalCaves372) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noNaturalCaves372=1/.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nonaturalcaves372') === '1') return true; } catch (_) {}
    return false;
  }
  function G(name) { try { return WIN[name]; } catch (_) { return undefined; } }
  function gv(name) { try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {} return G(name); }

  var W = 864, H = 90, D = 864, SEA = 31, T = {}, world = null;
  function sync() {
    W = gv('W') || 864; H = gv('H') || 90; D = gv('D') || 864; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 31;
  }
  function ID(x, y, z) { return (x * H + y) * D + z; }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    try { if (typeof GETB === 'function') return GETB(x, y, z) || 0; } catch (_) {}
    return 0;
  }
  var PSET = null, GETB = null, SETB = null, MARKD = null;

  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; var ps = PSET; return !!(ps && ps.has(ID(x, y, z))); } catch (_) { return false; }
  }

  var AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, WATER = 5, COBBLE = 12, MOSSYBRICK = 29, LAVA = 52, DEEPSLATE = 133;
  var MOSS = 144, SLATE = 152, WHITE = 156, OBSIDIAN = 189, BASALT = 200, GRAVEL = 202, FLOWSTONE = 47;
  var GLOWROCK = 209, CRY_CYAN = 245, CRY_VIOLET = 246, CRY_WHITE = 247, SUNSTONE = 184, DIAMOND = 69, REDORE = 91;
  var COAL = 49, COPPER = 51, IRON = 50, GOLD = 68, QUARTZ = 179, SILVER = 181, RUBY = 232, LAZURITE = 233, COBALT = 234;
  var PLANTB = {}, TREEB = {}, NATB = {};
  function buildSets() {
    AIR = 0; GRASS = T.GRASS !== undefined ? T.GRASS : 1; DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    STONE = T.STONE !== undefined ? T.STONE : 3; WATER = T.WATER !== undefined ? T.WATER : 5;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12; LAVA = T.LAVA !== undefined ? T.LAVA : 52;
    DEEPSLATE = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133; COAL = T.COALORE || 49; IRON = T.IRONORE || 50;
    COPPER = T.COPPERORE || 51; GOLD = T.GOLDORE || 68; DIAMOND = T.DIAMONDORE || 69; REDORE = T.REDORE || 91;
    PLANTB = {}; TREEB = {}; NATB = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, 238, 239, 100].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253, 134].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    [GRASS, DIRT, STONE, T.HEATHER, T.SAND, T.PEAT, COBBLE, T.SANDSTONE, DEEPSLATE, MOSS, 142, SLATE, WHITE, GRAVEL,
      BASALT, OBSIDIAN, FLOWSTONE, COAL, IRON, COPPER, GOLD, DIAMOND, REDORE, QUARTZ, SILVER, 6, 255, T.SNOW, T.PACKSNOW
    ].forEach(function (b) { if (b !== undefined) NATB[b] = 1; });
  }
  function isSoft(b) { return !b || b === WATER || !!PLANTB[b]; }

  var modified = 0, outsideN = 0;
  function put(x, y, z, v) {
    if (y < 1 || y >= H - 2) return false;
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
    return true;
  }
  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function hsh3(x, y, z, s) { var n = Math.sin(x * 127.1 + y * 57.3 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }

  /* ---------- world mode ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.scale === 'function') { var s0 = dm.scale(); if (s0 > 0) return s0; } } catch (_) {}
    return ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2;
  }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale(); return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function iceIn() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.radii === 'function') { var r = dm.radii(); if (r && isFinite(r.iceIn)) return r.iceIn; } } catch (_) {}
    return 2140 * discScale();
  }
  function regionAt(x, z) {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || ''); } catch (_) {}
    return '';
  }
  var CTR = [0, 0], ICE = 2140, DISC = false, SC = 1, CS = [], SP = null, ST = [];
  function castles() {
    var out = [];
    try {
      var cs = gv('g9castles') || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); }
    } catch (_) {}
    try { var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null; if (bc && bc.length >= 3) out.push([+bc[1], +bc[2]]); } catch (_) {}
    try { var b3 = WIN.__blackCastle371 || WIN.__blackCastleBlocks372; if (b3 && typeof b3.stats === 'function') { var s3 = b3.stats(); var p3 = s3 && (s3.center || s3.castle); if (p3 && isFinite(p3.x)) out.push([+p3.x, +p3.z]); } } catch (_) {}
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
        if (pts && pts.length) for (var i = 0; i < pts.length; i++) { var p = pts[i]; if (!p) continue;
          if (typeof p.length === 'number') { if (p.length >= 3) out.push([+p[1], +p[2]]); else if (p.length === 2) out.push([+p[0], +p[1]]); }
          else if (isFinite(p.x) && isFinite(p.z)) out.push([+p.x, +p.z]); }
      }
    } catch (_) {}
    return out;
  }
  var ROADAPI = null, LAVAAPI = null;
  function bindGuards() {
    ROADAPI = null; LAVAAPI = null;
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') ROADAPI = R; } catch (_) {}
    try { var L = WIN.__blackCastleLava369; if (L && typeof L.isLava === 'function') LAVAAPI = L; } catch (_) {}
  }
  function onRoad(x, z) { if (!ROADAPI) return false; try { return !!ROADAPI.isOnRoad(x, z); } catch (_) { return false; } }
  function isLavaAt(x, z) { if (!LAVAAPI) return false; try { return !!LAVAAPI.isLava(x, z); } catch (_) { return false; } }

  /* column surface: top solid natural block (plants / trees ignored), and flags */
  var COLC = new Map();
  function column(x, z) {
    var k = (x + 8192) * 16384 + (z + 8192), c = COLC.get(k);
    if (c) return c;
    var top = -1, water = 0, built = 0, lava = 0;
    var yStart = Math.min(H - 2, SEA + 52);
    if (DISC && (x < 0 || z < 0 || x >= W || z >= D)) {
      try {
        var sm0 = DISC.sample(x, z);
        if (sm0) {
          if (sm0.void) { c = { top: -1, water: 0, built: 0, lava: 0 }; COLC.set(k, c); return c; }
          var est = (typeof DISC.topYOf === 'function') ? DISC.topYOf(sm0.h) : Math.round(SEA + sm0.h);
          if (isFinite(est)) yStart = Math.min(yStart, Math.max(SEA + 2, est + 4));
        }
      } catch (_) {}
    }
    for (var y = yStart; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b) continue;
      if (b === WATER) { if (top < 0) water = 1; continue; }
      if (b === LAVA) lava = 1;
      if (PLANTB[b] || TREEB[b]) continue;
      if (top < 0) top = y;
      if (!NATB[b]) built = 1;
      if (isPlaced(x, y, z)) built = 1;
      if (y < top - 10) break;
    }
    c = { top: top, water: water, built: built, lava: lava };
    COLC.set(k, c);
    return c;
  }

  /* clearance for any carved / decorated column */
  function clearCol(x, z) {
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < 40) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < 28) return false;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < 18) return false;
    if (onRoad(x, z)) return false;
    if (isLavaAt(x, z)) return false;
    if (DISC) {
      var rr = Math.hypot(x - CTR[0], z - CTR[1]);
      if (rr >= ICE - 12) return false;
      var reg = regionAt(x, z);
      if (reg === 'ocean' || reg === 'ice_wall' || reg === 'outer_realms' || reg === 'space' || !reg) return false;
    } else {
      if (x < 3 || z < 3 || x >= W - 3 || z >= D - 3) return false;
    }
    var c = column(x, z);
    if (c.top < 0 || c.water || c.lava || c.built) return false;
    if (c.top < SEA + 2) return false;
    return true;
  }
  function dryLandRegion(x, z, want) {
    if (!DISC) return true;
    var reg = regionAt(x, z);
    if (want === 'outer') return reg === 'outer_continent';
    if (want === 'ireland') return reg === 'emerald_glens' || reg === 'killarney_woods' || reg === 'juniper_moor';
    return reg && reg !== 'ocean' && reg !== 'outer_continent' && reg !== 'ice_wall' && reg !== 'outer_realms' && reg !== 'space';
  }

  /* anchors in disc-local units (v1.2.364 map coordinates) */
  var ANCH = [
    { name: 'highlands', lx: 10, lz: -700, want: 'britain' },
    { name: 'snowdonia', lx: -250, lz: 400, want: 'britain' },
    { name: 'oak_woods_hillside', lx: 200, lz: 180, want: 'britain' },
    { name: 'yew_woods', lx: 50, lz: 700, want: 'britain' },
    { name: 'ireland_emerald_glens', lx: -700, lz: 40, want: 'ireland' },
    { name: 'outer_north', lx: -40, lz: -1580, want: 'outer' },
    { name: 'outer_west', lx: -1580, lz: 180, want: 'outer' },
    { name: 'outer_east', lx: 1560, lz: -260, want: 'outer' }
  ];
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /* network shape along the inward axis s (blocks from the mouth lip, s=0) */
  var S_OUT = -4;          /* approach outside the mouth */
  function shapeFor(idx, top) {
    var depth = Math.min(16, top - 12);
    if (depth < 8) depth = Math.max(6, top - 12);
    var chambers = (idx % 3 === 2) ? 2 : 3;
    var segs = [];
    var s = depth + 3;
    for (var c = 0; c < chambers; c++) {
      var len = 15 + ((idx + c) % 3) + (chambers === 2 ? 4 : 0);
      segs.push({ kind: 'tunnel', s0: s, s1: s + 6 });
      s += 6;
      var rx = 8 + ((idx + c) % 2), rz = Math.floor(len / 2) + 1;
      segs.push({ kind: 'chamber', s0: s, s1: s + len, sc: s + len / 2, rx: rx, rz: rz, h: 6 + ((idx * 2 + c) % 5) });
      s += len;
    }
    return { depth: depth, chambers: chambers, segs: segs, sEnd: s + 1 };
  }
  function profileAt(net, s) {
    /* returns {hw, h, chamber} cross-section half width and interior height at axis position s */
    var sh = net.shape;
    if (s < 0) return { hw: 2, h: 4, chamber: null };
    if (s < sh.depth + 3) return { hw: 1, h: 4, chamber: null };
    for (var i = 0; i < sh.segs.length; i++) {
      var g = sh.segs[i];
      if (s >= g.s0 && s < g.s1 + (i === sh.segs.length - 1 ? 1 : 0)) {
        if (g.kind === 'tunnel') {
          var wob = Math.round(Math.sin(s * 0.6 + net.idx) * 1.0);
          return { hw: 1, h: 4, chamber: null, off: wob };
        }
        var t = (s - g.sc) / g.rz;
        var w = g.rx * Math.sqrt(Math.max(0, 1 - t * t));
        return { hw: Math.max(1, Math.round(w)), h: g.h, chamber: g };
      }
    }
    return null;
  }
  function floorAt(net, s) {
    var lip = net.lipY;
    if (s <= 0) return lip;
    if (s >= net.shape.depth) return lip - net.shape.depth;
    return lip - s;
  }

  function netColumns(net) {
    /* list candidate columns with axis coords */
    if (!net.shape) {
      var lt = column(net.mx - net.ux, net.mz - net.uz).top;
      net.shape = shapeFor(net.idx, Math.max(lt, SEA + 8));
    }
    var out = [];
    var ux = net.ux, uz = net.uz, px = -uz, pz = ux;
    for (var s = S_OUT - 1; s <= net.shape.sEnd + 1; s++) {
      for (var q = -12; q <= 12; q++) {
        var x = net.mx + ux * s + px * q, z = net.mz + uz * s + pz * q;
        out.push({ x: x, z: z, s: s, q: q });
      }
    }
    return out;
  }

  function siteOK(net) {
    var ux = net.ux, uz = net.uz, px = -uz, pz = ux;
    var lipTop = column(net.mx - ux, net.mz - uz).top;
    if (lipTop < SEA + 3) return false;
    net.lipY = lipTop;
    net.shape = shapeFor(net.idx, lipTop);
    if (net.shape.depth < 6) return false;
    if (lipTop - net.shape.depth < 6) return false;
    var minTop = 999;
    for (var s = S_OUT - 1; s <= net.shape.sEnd + 1; s++) {
      var pr = profileAt(net, s);
      var lim = pr ? Math.min(12, pr.hw + Math.abs(pr.off || 0) + 2) : 3;
      if (s < 1) lim = 4;
      for (var q = -lim; q <= lim; q++) {
        var x = net.mx + ux * s + px * q, z = net.mz + uz * s + pz * q;
        if (!clearCol(x, z)) return false;
        if (DISC && !dryLandRegion(x, z, net.want)) return false;
        var top = column(x, z).top;
        if (top < minTop) minTop = top;
        if (pr && s >= 1 && Math.abs(q - (pr.off || 0)) <= pr.hw) {
          var f = floorAt(net, s);
          var ceil = f + pr.h;
          if (ceil + 3 <= lipTop && top < ceil + 3) return false;
        }
      }
    }
    net.minTop = minTop;
    return true;
  }

  /* cheap startup check: mouth, lip and a few centre-line samples only (full footprint check runs when the network is carved) */
  function quickSite(net) {
    if (!clearCol(net.mx, net.mz)) return false;
    if (DISC && !dryLandRegion(net.mx, net.mz, net.want)) return false;
    var lipTop = column(net.mx - net.ux, net.mz - net.uz).top;
    if (lipTop < SEA + 3) return false;
    net.lipY = lipTop;
    net.shape = shapeFor(net.idx, lipTop);
    if (net.shape.depth < 6 || lipTop - net.shape.depth < 6) return false;
    var ux = net.ux, uz = net.uz;
    var samples = [-3, net.shape.depth + 6, net.shape.sEnd];
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var x = net.mx + ux * s, z = net.mz + uz * s;
      if (!clearCol(x, z)) return false;
      if (DISC && !dryLandRegion(x, z, net.want)) return false;
      var pr = profileAt(net, s);
      if (pr && s >= 1) {
        var ceil = floorAt(net, s) + pr.h;
        if (ceil + 3 <= lipTop && column(x, z).top < ceil + 3) return false;
      }
    }
    return true;
  }

  function chooseSite(a, idx) {
    /* deterministic anchor coordinate only; terrain checks are deferred to carve time */
    var k = ICE / 2140;
    if (!DISC) k = 1;
    var bx, bz;
    if (DISC) { bx = Math.round(CTR[0] + a.lx * k); bz = Math.round(CTR[1] + a.lz * k); }
    else {
      var m = Math.round(Math.min(W, D) * 0.12);
      var fb = [[m, m], [W - 1 - m, m], [m, D - 1 - m], [W - 1 - m, D - 1 - m], [W >> 1, m], [W >> 1, D - 1 - m], [m, D >> 1], [W - 1 - m, D >> 1]];
      bx = fb[idx][0]; bz = fb[idx][1];
    }
    var net = { idx: idx, name: a.name, want: a.want, mx: bx, mz: bz, ux: 1, uz: 0, pending: 1 };
    net.lipY = SEA + 12;
    net.shape = shapeFor(idx, net.lipY);
    return net;
  }

  function resolveSite(net, i) {
    var best = null, bestScore = -1e9;
    for (var d = 0; d < 4; d++) {
      var cand = { idx: i, name: net.name, want: net.want, mx: net.mx, mz: net.mz, ux: DIRS[d][0], uz: DIRS[d][1] };
      if (!quickSite(cand)) continue;
      if (!siteOK(cand)) continue;
      var ahead = column(cand.mx + cand.ux * 6, cand.mz + cand.uz * 6).top;
      var score = Math.min(6, ahead - cand.lipY) * 2 + hsh(cand.mx, cand.mz, d) * 0.5;
      if (score > bestScore) { bestScore = score; best = cand; }
    }
    if (!best) best = relocate(net, i);
    if (!best) {
      best = { idx: i, name: net.name, want: net.want, mx: net.mx, mz: net.mz, ux: net.ux, uz: net.uz };
      best.lipY = Math.max(SEA + 3, column(best.mx - 1, best.mz).top);
      best.shape = shapeFor(i, best.lipY);
      best.invalid = 1;
    }
    best.pending = 0;
    return best;
  }

  /* ---------- markers ---------- */
  var SIG = 173, MARK_BASE = 300;
  function savedMask() {
    try {
      if (!world || W - 11 < 0 || W - 11 >= D) return 0;
      var a = world[ID(10, 0, 10)], b = world[ID(W - 11, 0, W - 11)];
      if (b !== SIG) return 0;
      if (a >= MARK_BASE && a <= MARK_BASE + 255) return a - MARK_BASE;
      return 0;
    } catch (_) { return 0; }
  }
  function writeMask(mask) {
    try {
      if (!world || W - 11 < 0 || W - 11 >= D) return;
      world[ID(10, 0, 10)] = MARK_BASE + (mask & 255);
      world[ID(W - 11, 0, W - 11)] = SIG;
      U.markerWritten = 1;
    } catch (_) {}
  }

  function ready() {
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    if (!world || !world.length) return false;
    try { var dm = WIN.__discMap364; if (dm && dm.on !== 0 && !dm.earthHook && W >= 600) return false; } catch (_) {}
    return true;
  }

  var NETS = [], lastWorld = null;
  var MOUTH = {}, CAVERN = {};
  function prepare() {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    sync(); buildSets();
    try { PSET = gv('placedSet') || null; } catch (_) { PSET = null; }
    try { GETB = gv('getB'); } catch (_) { GETB = null; }
    try { SETB = gv('setB'); } catch (_) { SETB = null; }
    try { MARKD = gv('markDirty'); } catch (_) { MARKD = null; }
    DISC = discOn(); SC = discScale();
    CTR = DISC ? discCenter() : [W / 2, D / 2];
    ICE = iceIn();
    U.iceInnerRadius = DISC ? +ICE.toFixed(1) : null;
    U.radiiScale = DISC ? +(ICE / 2140).toFixed(3) : 1;
    U.mapMode = DISC ? 'disc' : 'fallback';
    CS = castles(); SP = spawnXZ(); ST = settlements(); bindGuards();
    COLC = new Map(); MOUTH = {}; CAVERN = {}; NETS = [];
    modified = 0; outsideN = 0;
    var mask = savedMask();
    U.savedMask = mask;
    for (var i = 0; i < ANCH.length; i++) {
      var net = chooseSite(ANCH[i], i);
      net.stamped = 0; net.saved = (mask & (1 << i)) ? 1 : 0; net.planned = 0;
      net.stampMs = null; net.blocks = 0; net.minerals = 0;
      NETS.push(net);
      if (net.saved) { if (net.pending) { var rr = resolveSite(net, i); rr.saved = 1; rr.verified = 1; NETS[i] = rr; net = rr; } planNetwork(net); net.stamped = 1; net.blocks = 0; net.stampMs = 0; }
    }
    U.networks = NETS.length;
    U.built = 1; U.runs++;
    lastWorld = world;
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    U.startupMs = +(t1 - t0).toFixed(2);
    U.startupBlocks = modified;
    refreshStats();
  }

  /* ---------- planning (no writes) ---------- */
  function planNetwork(net) {
    if (net.planned) return;
    net.planned = 1;
    var cells = net.cells = {};   /* column key -> {x,z,s,q,floor,ceil,kind,open} */
    var path = net.path = [];
    if (net.invalid) return;
    var ux = net.ux, uz = net.uz, px = -uz, pz = ux;
    var cols = netColumns(net);
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      var pr = profileAt(net, c.s);
      if (!pr) continue;
      var off = pr.off || 0;
      var qq = c.q - off;
      if (Math.abs(qq) > pr.hw) continue;
      if (!clearCol(c.x, c.z)) continue;
      var top = column(c.x, c.z).top;
      var f = floorAt(net, c.s);
      var kind, ceil, open = 0;
      if (c.s < 0) {
        /* approach: follow the outside ground, stepping at most 1 toward the lip */
        kind = 'approach';
        f = top;
        ceil = f + 4;
        open = 1;
      } else if (pr.chamber) {
        kind = 'chamber';
        ceil = f + pr.h;
      } else {
        kind = c.s < 3 ? 'mouth' : (c.s < net.shape.depth + 3 ? 'stair' : 'tunnel');
        ceil = f + pr.h;
      }
      if (kind !== 'approach') {
        if (top <= ceil) { open = 1; }
        if (top < f) continue;
      }
      cells[c.x + ',' + c.z] = { x: c.x, z: c.z, s: c.s, q: c.q, qq: qq, floor: f, ceil: ceil, kind: kind, open: open, hw: pr.hw, top: top, chamber: pr.chamber };
    }
    /* approach smoothing: make the outside approach meet the lip with steps <= 1 */
    var prev = net.lipY;
    for (var s = -1; s >= S_OUT; s--) {
      var kx = net.mx + ux * s, kz = net.mz + uz * s;
      var mid = cells[kx + ',' + kz];
      var want = mid ? mid.top : prev;
      if (want > prev + 1) want = prev + 1;
      if (want < prev - 1) want = prev - 1;
      for (var q2 = -2; q2 <= 2; q2++) {
        var cc2 = cells[(kx + px * q2) + ',' + (kz + pz * q2)];
        if (cc2 && cc2.kind === 'approach') cc2.floor = want;
      }
      prev = want;
    }
    /* chamber floors: uneven natural steps (never on the central walking lane) */
    for (var key in cells) {
      var e = cells[key];
      if (e.kind !== 'chamber') continue;
      if (Math.abs(e.qq) >= 2) {
        var hv = hsh(e.x, e.z, 11 + net.idx);
        if (hv > 0.72) e.floor += 1;
      }
    }
    /* pools: shallow 1-deep pools at the side of chambers */
    net.pools = [];
    for (var ci = 0; ci < net.shape.segs.length; ci++) {
      var g = net.shape.segs[ci];
      if (g.kind !== 'chamber' || g.rx < 6) continue;
      var pside = ((ci + net.idx) % 2) ? 1 : -1;
      var pcx = net.mx + ux * Math.round(g.sc) + px * pside * (g.rx - 2);
      var pcz = net.mz + uz * Math.round(g.sc) + pz * pside * (g.rx - 2);
      net.pools.push({ x: pcx, z: pcz });
    }
    /* centre path for walking checks and queries */
    for (var sp = S_OUT; sp <= net.shape.sEnd; sp++) {
      if (sp > 0 && !cells[(net.mx + ux * sp + px * ((profileAt(net, sp) || {}).off || 0)) + ',' + (net.mz + uz * sp + pz * ((profileAt(net, sp) || {}).off || 0))]) { if (sp > net.shape.sEnd - 3) break; }
      var prof = profileAt(net, sp);
      var o2 = prof ? (prof.off || 0) : 0;
      var xx = net.mx + ux * sp + px * o2, zz = net.mz + uz * sp + pz * o2;
      var cell = cells[xx + ',' + zz];
      if (!cell && sp > 0) continue;
      path.push({ x: xx, z: zz, s: sp, floor: cell ? cell.floor : floorAt(net, sp), ok: !!cell });
    }
    /* register query sets */
    for (var k2 in cells) {
      var e2 = cells[k2];
      if (e2.s >= S_OUT && e2.s <= 2) MOUTH[k2] = net.idx;
      if (e2.s > 2) CAVERN[k2] = net.idx;
    }
  }

  /* ---------- strata & minerals ---------- */
  function strataBlock(x, y, z, f, ceil, idx) {
    var rel = (y - f) / Math.max(1, ceil - f + 1);
    var n = hsh3(x, y, z, 5 + idx);
    if (y <= f - 1 || rel < 0.18) return n > 0.86 ? OBSIDIAN : (n > 0.3 ? DEEPSLATE : BASALT);
    if (rel < 0.55) return n > 0.8 ? BASALT : (n > 0.45 ? SLATE : (n > 0.2 ? DEEPSLATE : STONE));
    return n > 0.82 ? WHITE : (n > 0.6 ? COBBLE : (n > 0.18 ? STONE : SLATE));
  }
  var GLOWSET = {};
  function mineralFor(x, y, z, f, idx) {
    var n = hsh3(x, y, z, 31 + idx);
    if (n < 0.2) return GLOWROCK;
    if (n < 0.34) return CRY_CYAN;
    if (n < 0.46) return CRY_VIOLET;
    if (n < 0.56) return CRY_WHITE;
    if (n < 0.66) return DIAMOND;
    if (n < 0.76) return REDORE;
    if (n < 0.82) return SUNSTONE;
    if (n < 0.87) return QUARTZ;
    if (n < 0.91) return RUBY;
    if (n < 0.94) return LAZURITE;
    if (n < 0.97) return COBALT;
    return GOLD;
  }
  function isGlow(b) { return b === GLOWROCK || b === CRY_CYAN || b === CRY_VIOLET || b === CRY_WHITE || b === DIAMOND || b === REDORE || b === SUNSTONE; }

  function relocate(net, i) {
    var a = ANCH[i];
    var bx = net.mx, bz = net.mz;
    var t0 = performance.now();
    for (var r = 0; r <= 160; r += 6) {
      if (performance.now() - t0 > 35) return null;
      var n = r === 0 ? 1 : Math.max(8, Math.round(r * 0.8));
      for (var q = 0; q < n; q++) {
        if (performance.now() - t0 > 35) return null;
        var an = q / n * Math.PI * 2 + i;
        var x = Math.round(bx + Math.cos(an) * r), z = Math.round(bz + Math.sin(an) * r);
        if (DISC && !dryLandRegion(x, z, a.want)) continue;
        for (var d = 0; d < 4; d++) {
          var cand = { idx: i, name: a.name, want: a.want, mx: x, mz: z, ux: DIRS[d][0], uz: DIRS[d][1] };
          if (!quickSite(cand)) continue;
          if (siteOK(cand)) return cand;
        }
      }
    }
    return null;
  }

  function stampNetwork(i, write) {
    var net = NETS[i];
    if (!net || net.stamped) return false;
    var t0 = Date.now();
    if (!net.verified) {
      net.verified = 1;
      if (net.pending) {
        var rs = resolveSite(net, i);
        rs.stamped = 0; rs.saved = net.saved; rs.planned = 0; rs.verified = 1;
        NETS[i] = rs; net = rs;
      } else if (net.invalid || !siteOK(net)) {
        var alt = relocate(net, i);
        if (alt) { alt.stamped = 0; alt.saved = net.saved; alt.planned = 0; alt.verified = 1; NETS[i] = alt; net = alt; }
      }
    }
    var before = modified;
    planNetwork(net);
    var cells = net.cells;
    var idx = net.idx;
    var minerals = 0, glow = 0, strata = 0, carved = 0, stal = 0, stalag = 0, pillars = 0, pools = 0;
    var ux = net.ux, uz = net.uz, px = -uz, pz = ux;
    if (write && !net.invalid) {
      /* 1. carve interiors and lay floors */
      for (var k in cells) {
        var e = cells[k];
        var x = e.x, z = e.z;
        if (e.kind === 'approach') {
          /* level the approach to the planned step height, keep headroom clear above */
          var top = e.top;
          if (top > e.floor) { for (var y = e.floor + 1; y <= top; y++) { var b = getv(x, y, z); if (b && !isPlaced(x, y, z)) { put(x, y, z, AIR); carved++; } } }
          for (var y2 = top + 1; y2 <= top + 6; y2++) { var b2 = getv(x, y2, z); if (TREEB[b2] || PLANTB[b2]) put(x, y2, z, AIR); }
          if (top < e.floor) { for (var y3 = top + 1; y3 <= e.floor; y3++) put(x, y3, z, y3 === e.floor ? STONE : STONE); }
          var fb = (e.s <= -3) ? (hsh(x, z, 3) > 0.5 ? COBBLE : STONE) : (hsh(x, z, 4) > 0.5 ? SLATE : COBBLE);
          put(x, e.floor, z, fb);
          for (var y4 = e.floor + 1; y4 <= e.floor + 4; y4++) { var b4 = getv(x, y4, z); if (b4 && b4 !== WATER) put(x, y4, z, AIR); }
          continue;
        }
        var f = e.floor, ceil = e.ceil;
        var topY = e.open ? Math.max(ceil, e.top + 1) : ceil;
        for (var yy = f + 1; yy <= topY; yy++) {
          var bb = getv(x, yy, z);
          if (bb === WATER) { U.waterBreaches++; continue; }
          if (bb) { if (put(x, yy, z, AIR)) carved++; }
        }
        /* clear trees / plants above an open mouth trench */
        if (e.open) for (var y5 = topY + 1; y5 <= e.top + 8; y5++) { var b5 = getv(x, y5, z); if (TREEB[b5] || PLANTB[b5]) put(x, y5, z, AIR); }
        /* floor */
        var fl;
        if (e.kind === 'stair' || e.kind === 'mouth') fl = hsh(x, z, 6) > 0.55 ? SLATE : (hsh(x, z, 6) > 0.25 ? STONE : COBBLE);
        else if (e.kind === 'chamber') { var fh = hsh(x, z, 7); fl = fh > 0.8 ? MOSS : (fh > 0.6 ? GRAVEL : (fh > 0.35 ? DEEPSLATE : SLATE)); }
        else fl = hsh(x, z, 8) > 0.5 ? DEEPSLATE : SLATE;
        put(x, f, z, fl);
        if (f < U.minFloorY) U.minFloorY = f;
      }
      /* 2. pools */
      for (var p = 0; p < net.pools.length; p++) {
        var po = net.pools[p];
        for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
          if (Math.abs(dx) + Math.abs(dz) > 1) continue;
          var pk = (po.x + dx) + ',' + (po.z + dz), pe = cells[pk];
          if (!pe || pe.kind !== 'chamber' || Math.abs(pe.qq) < 2) continue;
          put(pe.x, pe.floor, pe.z, WATER);
          put(pe.x, pe.floor - 1, pe.z, hsh(pe.x, pe.z, 9) > 0.5 ? MOSS : GRAVEL);
          pools++;
        }
      }
      /* 3. strata + mineral seams on walls and ceilings */
      var NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var k3 in cells) {
        var e3 = cells[k3];
        if (e3.kind === 'approach') continue;
        var f3 = e3.floor, c3 = e3.ceil;
        for (var n = 0; n < 4; n++) {
          var nx = e3.x + NB[n][0], nz = e3.z + NB[n][1];
          if (cells[nx + ',' + nz]) continue;
          if (!clearCol(nx, nz)) continue;
          for (var wy = f3; wy <= c3 + 1; wy++) {
            var wb = getv(nx, wy, nz);
            if (!wb || wb === WATER || !NATB[wb]) continue;
            var seam = hsh3(Math.floor(nx / 2), Math.floor(wy / 2), Math.floor(nz / 2), 21 + idx);
            if (seam > 0.9 && wy > f3) {
              var mb = mineralFor(nx, wy, nz, f3, idx);
              if (put(nx, wy, nz, mb)) { minerals++; if (isGlow(mb)) glow++; }
            } else {
              if (put(nx, wy, nz, strataBlock(nx, wy, nz, f3, c3, idx))) strata++;
            }
          }
        }
        /* ceiling strata and ceiling mineral ribs */
        if (!e3.open) {
          var cy = c3 + 1, cb = getv(e3.x, cy, e3.z);
          if (cb && cb !== WATER && NATB[cb] && clearCol(e3.x, e3.z)) {
            var rib = (Math.abs(e3.qq) === e3.hw) || ((e3.s % 5) === 0);
            var cs = hsh3(e3.x, cy, e3.z, 23 + idx);
            if (rib && cs > 0.62) {
              var mb2 = mineralFor(e3.x, cy, e3.z, f3, idx);
              if (put(e3.x, cy, e3.z, mb2)) { minerals++; if (isGlow(mb2)) glow++; }
            } else if (put(e3.x, cy, e3.z, strataBlock(e3.x, cy, e3.z, f3, c3 + 2, idx))) strata++;
          }
        }
      }
      /* 3b. second geological shell layer behind the walls and above the ceiling */
      for (var k5 in cells) {
        var e5 = cells[k5];
        if (e5.kind === 'approach') continue;
        for (var n5 = 0; n5 < 4; n5++) {
          var mx5 = e5.x + NB[n5][0], mz5 = e5.z + NB[n5][1];
          if (cells[mx5 + ',' + mz5]) continue;
          var ox5 = mx5 + NB[n5][0], oz5 = mz5 + NB[n5][1];
          if (cells[ox5 + ',' + oz5] || !clearCol(ox5, oz5)) continue;
          for (var wy5 = e5.floor - 1; wy5 <= e5.ceil + 1; wy5++) {
            var wb5 = getv(ox5, wy5, oz5);
            if (!wb5 || wb5 === WATER || !NATB[wb5]) continue;
            var sm5 = hsh3(ox5, wy5, oz5, 27 + idx);
            if (sm5 > 0.93 && wy5 > e5.floor) {
              var mb5 = mineralFor(ox5, wy5, oz5, e5.floor, idx);
              if (put(ox5, wy5, oz5, mb5)) { minerals++; if (isGlow(mb5)) glow++; }
            } else if (put(ox5, wy5, oz5, strataBlock(ox5, wy5, oz5, e5.floor, e5.ceil, idx))) strata++;
          }
        }
        if (!e5.open && clearCol(e5.x, e5.z)) {
          for (var cy5 = e5.ceil + 2; cy5 <= e5.ceil + 3; cy5++) {
            var cb5 = getv(e5.x, cy5, e5.z);
            if (!cb5 || cb5 === WATER || !NATB[cb5]) continue;
            if (cy5 >= e5.top - 2) break;
            if (put(e5.x, cy5, e5.z, strataBlock(e5.x, cy5, e5.z, e5.floor, e5.ceil + 3, idx))) strata++;
          }
        }
      }
      /* 4. stalactites, stalagmites, pillars inside chambers (off the walking lane) */
      for (var k4 in cells) {
        var e4 = cells[k4];
        if (e4.kind !== 'chamber' || Math.abs(e4.qq) < 2) continue;
        var hv = hsh(e4.x, e4.z, 41 + idx);
        var headTop = e4.floor + 3;
        if (hv > 0.9 && Math.abs(e4.qq) >= e4.hw - 1 && e4.ceil - e4.floor >= 6) {
          /* pillar floor to ceiling */
          for (var py = e4.floor + 1; py <= e4.ceil; py++) put(e4.x, py, e4.z, hsh3(e4.x, py, e4.z, 2) > 0.5 ? FLOWSTONE : SLATE);
          pillars++;
        } else if (hv > 0.78) {
          var len = 1 + Math.floor(hsh(e4.x, e4.z, 42) * 3);
          len = Math.min(len, e4.ceil - headTop);
          for (var sy = 0; sy < len; sy++) put(e4.x, e4.ceil - sy, e4.z, sy === len - 1 ? FLOWSTONE : (hsh3(e4.x, sy, e4.z, 3) > 0.5 ? WHITE : STONE));
          if (len > 0) stal++;
        } else if (hv < 0.1) {
          var lh = 1 + (hsh(e4.x, e4.z, 43) > 0.5 ? 1 : 0);
          for (var gy = 1; gy <= lh; gy++) put(e4.x, e4.floor + gy, e4.z, gy === lh ? FLOWSTONE : SLATE);
          stalag++;
        }
      }
      /* 5. mossy stone & slate arch around the mouth lip */
      var ax = net.mx, az = net.mz;
      var lip = net.lipY;
      for (var side = -1; side <= 1; side += 2) {
        var sx = ax + px * side * 3, sz = az + pz * side * 3;
        if (!clearCol(sx, sz)) continue;
        var st = column(sx, sz).top;
        for (var ay = lip + 1; ay <= lip + 5; ay++) {
          if (ay <= st) continue;
          put(sx, ay, sz, hsh3(sx, ay, sz, 8) > 0.6 ? MOSS : (hsh3(sx, ay, sz, 8) > 0.3 ? MOSSYBRICK : SLATE));
        }
        for (var ay2 = st + 1; ay2 < lip + 1; ay2++) put(sx, ay2, sz, SLATE);
      }
      for (var lq = -3; lq <= 3; lq++) {
        var lx2 = ax + px * lq, lz2 = az + pz * lq;
        if (!clearCol(lx2, lz2)) continue;
        var lt = column(lx2, lz2).top;
        var ly = lip + 6;
        if (ly > lt) put(lx2, ly, lz2, Math.abs(lq) === 3 ? SLATE : (hsh(lx2, lz2, 12) > 0.5 ? MOSSYBRICK : SLATE));
        if (ly + 1 > lt && Math.abs(lq) <= 1 && hsh(lx2, lz2, 13) > 0.4) put(lx2, ly + 1, lz2, MOSS);
      }
      U.arches++;
    }
    net.stamped = 1;
    net.blocks = modified - before;
    net.stampMs = Date.now() - t0;
    net.minerals = minerals;
    net.carved = carved;
    if (write) {
      var mask = savedMask() | (1 << i);
      writeMask(mask);
      U.savedMask = mask;
    }
    U.carvedAir += carved; U.mineralSeams += minerals; U.glowBlocks += glow; U.strataBlocks += strata;
    U.stalactites += stal; U.stalagmites += stalag; U.pillars += pillars; U.pools += pools;
    U.chambers += net.invalid ? 0 : net.shape.chambers;
    U.mouths += net.invalid ? 0 : 1;
    refreshStats();
    return true;
  }

  function refreshStats() {
    U.stampedCount = NETS.filter(function (n) { return n.stamped; }).length;
    U.anchors = NETS.map(function (n, i) {
      return { index: i, name: n.name, x: n.mx, z: n.mz, dir: [n.ux, n.uz], lipY: n.lipY, depth: n.shape ? n.shape.depth : null,
        chambers: n.shape ? n.shape.chambers : null, stamped: n.stamped, saved: n.saved, stampMs: n.stampMs, blocks: n.blocks,
        minerals: n.minerals, region: DISC ? regionAt(n.mx, n.mz) : '', invalid: n.invalid ? 1 : 0 };
    });
    U.points = NETS.map(function (n, i) { return { kind: 'cave_mouth', name: n.name, index: i, x: n.mx - n.ux * 3, y: n.lipY + 1, z: n.mz - n.uz * 3 }; });
    measureClear();
    U.blocksModified = modified;
    U.outsideCells = outsideN;
    U.drawCalls = 0; U.lights = 0;
  }
  function measureClear() {
    var ms = null, mc = null, mt = null, mr = 0;
    for (var i = 0; i < NETS.length; i++) {
      var n = NETS[i];
      if (!n.stamped || !n.cells) continue;
      for (var k in n.cells) {
        var c = n.cells[k];
        if (SP) { var ds = Math.hypot(c.x - SP[0], c.z - SP[1]); if (ms === null || ds < ms) ms = ds; }
        for (var j = 0; j < CS.length; j++) { var dc = Math.hypot(c.x - CS[j][0], c.z - CS[j][1]); if (mc === null || dc < mc) mc = dc; }
        for (var q = 0; q < ST.length; q++) { var dt = Math.hypot(c.x - ST[q][0], c.z - ST[q][1]); if (mt === null || dt < mt) mt = dt; }
        if (DISC) { var rr = Math.hypot(c.x - CTR[0], c.z - CTR[1]); if (rr > mr) mr = rr; }
      }
    }
    U.minSpawnDist = ms === null ? null : +ms.toFixed(1);
    U.minCastleClearance = mc === null ? null : +mc.toFixed(1);
    U.minSettlementDist = mt === null ? null : +mt.toFixed(1);
    U.maxRadius = +mr.toFixed(1);
  }

  function stampAllForTest() {
    try {
      if (isOff()) return 0;
      sync();
      if (!ready()) return 0;
      if (!U.built || lastWorld !== world) prepare();
      var n = 0;
      for (var i = 0; i < NETS.length; i++) if (stampNetwork(i, !NETS[i].saved)) n++;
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
    for (var i = 0; i < NETS.length; i++) {
      var n = NETS[i];
      if (n.stamped) continue;
      if (Math.hypot(p[0] - n.mx, p[1] - n.mz) <= PROX) stampNetwork(i, !n.saved);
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
      if (opts && opts.stampAll) { for (var i = 0; i < NETS.length; i++) stampNetwork(i, !NETS[i].saved); return; }
      proximityStamp();
    } catch (e) { ERR('tick', e); }
  }
  function ensurePlanned(i) {
    var n = NETS[i];
    if (n && !n.planned) planNetwork(n);
    return n;
  }
  function isCaveMouth(x, z) {
    try { for (var i = 0; i < NETS.length; i++) ensurePlanned(i); } catch (_) {}
    return MOUTH[Math.floor(x) + ',' + Math.floor(z)] !== undefined;
  }
  function isUndergroundCavern(x, z) {
    try { for (var i = 0; i < NETS.length; i++) ensurePlanned(i); } catch (_) {}
    return CAVERN[Math.floor(x) + ',' + Math.floor(z)] !== undefined;
  }
  function teleportTo(index) {
    try {
      sync();
      if (isOff()) return null;
      if (!ready()) return null;
      if (!U.built || lastWorld !== world) prepare();
      if (!NETS.length) return null;
      var i = ((index | 0) % NETS.length + NETS.length) % NETS.length;
      var n = NETS[i];
      if (!n.stamped) stampNetwork(i, !n.saved);
      n = NETS[i];
      planNetwork(n);
      var P = gv('P');
      var ox = n.mx - n.ux * 5, oz = n.mz - n.uz * 5;
      var cell = n.cells[ox + ',' + oz];
      var fy = cell ? cell.floor : n.lipY;
      if (P) {
        P.x = ox + 0.5; P.z = oz + 0.5; P.y = fy + 1;
        P.yaw = Math.atan2(-n.ux, -n.uz); P.pitch = -0.12;
        try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      }
      return { index: i, name: n.name, mouth: { x: n.mx, y: n.lipY, z: n.mz }, dir: [n.ux, n.uz], viewer: P ? { x: P.x, y: P.y, z: P.z } : null };
    } catch (e) { ERR('teleport', e); return null; }
  }
  function pathOf(i) { var n = ensurePlanned(i); return n ? n.path : []; }

  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    try { return JSON.parse(JSON.stringify(o)); } catch (_) { return o; }
  };
  U.isCaveMouth = isCaveMouth;
  U.isUndergroundCavern = isUndergroundCavern;
  U.teleportTo = teleportTo;
  U.stampAllForTest = stampAllForTest;
  U.pathOf = pathOf;
  U.disable = function () { U.liveDisabled = 1; U.enabled = 0; };
  U.enable = function () { U.liveDisabled = 0; U.enabled = 1; tick(); };
  U.tick = tick;

  try { WIN.setTimeout(tick, 1800); } catch (_) {}
  try { WIN.setInterval(tick, 5000); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
