
/* GLX-UK-RIVERS-LOCHS-374: carved mountain tarns and Highland lochs, stepped mossy-slate cliff waterfalls,
   plunge pools, and winding burns and valley rivers across Britain and Ireland, in native 1 m blocks.
   Eight lazy regional sites. Each site: recessed tarn (2-3 deep) ringed by rocky shores and a walkable
   lakeside path, 3-5 stepped waterfall ledges into a crystal plunge pool, then a winding burn with rocky
   gravel banks and natural stepping-stone crossings.
   0 extra draw calls, 0 lights, 0 extra animation loops, 0 fetches.
   Lazy: the first tick only computes the 8 site centres (0 block writes, no terrain scans). A site is
   snapped to safe ground and stamped once when the player comes within 300 blocks on a later tick,
   or by teleportTo / stampAllForTest / tick({stampAll:true}).
   Off-switches: ?noRiversLochs374=1, window.__noRiversLochs374, localStorage.glen_noriverslochs374 === '1'. */
(function glxUkRiversLochs374(WIN) {
  'use strict';
  if (!WIN || WIN.__ukRiversLochs374) return;

  var U = WIN.__ukRiversLochs374 = {
    ver: 'uk-rivers-lochs-374', enabled: 1, built: 0, runs: 0, ticks: 0, mapMode: '', sites: 0, stampedCount: 0,
    savedMask: 0, markerWritten: 0, startupMs: 0, startupBlocks: 0, blocksModified: 0, outsideCells: 0,
    lochColumns: 0, waterfallColumns: 0, plungeColumns: 0, riverColumns: 0, shoreColumns: 0, pathColumns: 0,
    steppingStones: 0, skippedGuard: 0, maxCrown: 0, maxPathStep: 0,
    minSpawnDist: null, minCastleClearance: null, minSettlementDist: null,
    roadCells: 0, lavaCells: 0, caveMouthCells: 0, stoneworkCells: 0, iceWallCells: 0, oceanColumns: 0,
    iceInnerRadius: null, radiiScale: 1, drawCalls: 0, lights: 0, anchors: [], points: [], liveDisabled: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noRiversLochs374) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noRiversLochs374=1/.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_noriverslochs374') === '1') return true; } catch (_) {}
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

  var AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, WATER = 5, SAND = 6, COBBLE = 12, LAVA = 52;
  var MOSS = 144, SLATE = 152, WHITE = 156, GRAVEL = 202, DARKBRICK = 228, DARKCOBBLE = 249, DARKSTONE = 405;
  var MOSSBLOCK = 401, PODZOL = 142;
  var PLANTB = {}, TREEB = {}, NATB = {};
  function buildSets() {
    GRASS = T.GRASS !== undefined ? T.GRASS : 1; DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    STONE = T.STONE !== undefined ? T.STONE : 3; WATER = T.WATER !== undefined ? T.WATER : 5;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12; LAVA = T.LAVA !== undefined ? T.LAVA : 52;
    PLANTB = {}; TREEB = {}; NATB = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, 238, 239, 100].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [T.LOG, T.LEAVES, 8, 9, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253, 134].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    [GRASS, DIRT, STONE, 4, SAND, 7, COBBLE, 133, MOSS, PODZOL, SLATE, WHITE, GRAVEL, 200, 189, 255, 79, 161, MOSSBLOCK, DARKSTONE, DARKCOBBLE, 406, 248, 228].forEach(function (b) { if (b !== undefined) NATB[b] = 1; });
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
  function mix3(x, z, s, a, b, c, pa, pb) { var r = hsh(Math.floor(x / 2), Math.floor(z / 2), s); return r < pa ? a : (r < pa + pb ? b : c); }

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
  var ROADAPI = null, LAVAAPI = null, CAVEAPI = null, STONEAPI = null;
  function bindGuards() {
    ROADAPI = null; LAVAAPI = null; CAVEAPI = null; STONEAPI = null;
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') ROADAPI = R; } catch (_) {}
    try { var L = WIN.__blackCastleLava369; if (L && typeof L.isLava === 'function') LAVAAPI = L; } catch (_) {}
    try { var C = WIN.__naturalCaves372; if (C && typeof C.isCaveMouth === 'function') CAVEAPI = C; } catch (_) {}
    try { var S = WIN.__celticStonework373; if (S && (typeof S.isStonework === 'function' || typeof S.isBridge === 'function')) STONEAPI = S; } catch (_) {}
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

  var COLC = new Map();
  function column(x, z) {
    x = Math.round(x); z = Math.round(z);
    var k = (x + 8192) * 16384 + (z + 8192), c = COLC.get(k);
    if (c) return c;
    var top = -1, water = 0, built = 0, lava = 0, topb = 0;
    var yHi = Math.min(H - 2, SEA + 46), yLo = 1;
    while (yLo < yHi) {
      var mid = (yLo + yHi + 1) >> 1;
      if (getv(x, mid, z)) yLo = mid; else yHi = mid - 1;
    }
    var yStart = getv(x, yLo, z) ? yLo : 0;
    for (var y = yStart; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b) continue;
      if (b === WATER) { if (top < 0) water = 1; continue; }
      if (b === LAVA) lava = 1;
      if (PLANTB[b] || TREEB[b]) continue;
      if (top < 0) { top = y; topb = b; }
      if (!NATB[b]) built = 1;
      if (isPlaced(x, y, z)) built = 1;
      if (y < top - 8) break;
    }
    c = { top: top, water: water, built: built, lava: lava, topb: topb };
    COLC.set(k, c);
    return c;
  }

  var SPAWN_R = 36, CASTLE_R = 28, SETTLE_R = 16;
  function landOK(x, z) {
    if (DISC) {
      var rr = Math.hypot(x - CTR[0], z - CTR[1]);
      if (rr >= ICE - 16) return false;
      var reg = regionAt(x, z);
      if (!reg || reg === 'ocean' || reg === 'ice_wall' || reg === 'outer_realms' || reg === 'space') return false;
    } else {
      if (x < 4 || z < 4 || x >= W - 4 || z >= D - 4) return false;
    }
    return true;
  }
  function guardOK(x, z) {
    x = Math.round(x); z = Math.round(z);
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < SPAWN_R) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < CASTLE_R) return false;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < SETTLE_R) return false;
    if (onRoad(x, z)) return false;
    if (isLavaAt(x, z)) return false;
    if (isMouth(x, z)) return false;
    if (isStone(x, z)) return false;
    if (!landOK(x, z)) return false;
    return true;
  }
  function clearCol(x, z) {
    if (!guardOK(x, z)) return false;
    var c = column(x, z);
    if (c.top < 0 || c.lava || c.built) return false;
    return true;
  }

  /* anchors in disc-local units; flow axis dx,dz points downhill along the valley */
  var ANCH = [
    { name: 'highlands_scots_pine', lx: 10, lz: -700, want: 'scots_pine', style: 'highland', dx: 1, dz: 0 },
    { name: 'birch_woods', lx: 20, lz: -380, want: 'birch_woods', style: 'highland', dx: 0, dz: 1 },
    { name: 'snowdonia', lx: -250, lz: 400, want: 'snowdonia', style: 'snowdonia', dx: 1, dz: 0 },
    { name: 'heather_moor', lx: 30, lz: -80, want: 'heather_moor', style: 'highland', dx: 0, dz: 1 },
    { name: 'oak_woods', lx: 200, lz: 180, want: 'oak_woods', style: 'lowland', dx: 1, dz: 0 },
    { name: 'ireland_emerald_glens', lx: -700, lz: 20, want: 'emerald_glens', style: 'irish', dx: 0, dz: 1 },
    { name: 'ireland_killarney_woods', lx: -690, lz: 240, want: 'killarney_woods', style: 'irish', dx: 1, dz: 0 },
    { name: 'ireland_juniper_moor', lx: -640, lz: -200, want: 'juniper_moor', style: 'irish', dx: 0, dz: 1 }
  ];

  function chooseSite(a, idx) {
    /* deterministic anchor coordinate only; terrain snapping is deferred to stamp time */
    var k = DISC ? ICE / 2140 : 1;
    var bx, bz;
    if (DISC) { bx = Math.round(CTR[0] + a.lx * k); bz = Math.round(CTR[1] + a.lz * k); }
    else {
      var m = Math.max(70, Math.round(Math.min(W, D) * 0.1));
      var fb = [[m, m], [W - 1 - m, m], [m, D - 1 - m], [W - 1 - m, D - 1 - m], [W >> 1, m], [W >> 1, D - 1 - m], [m, D >> 1], [W - 1 - m, D >> 1]];
      bx = fb[idx][0]; bz = fb[idx][1];
    }
    return {
      index: idx, name: a.name, want: a.want, style: a.style, dx: a.dx, dz: a.dz,
      x: bx, z: bz, ax: bx, az: bz, resolved: 0, stamped: 0, saved: 0, planned: 0, stampMs: null, blocks: 0,
      region: '', loch: {}, fall: {}, river: {}, all: {}, walks: [], view: null, WL: 0
    };
  }

  /* ---------- markers at (12,0,12) and (W-13,0,W-13) ---------- */
  var SIG = 197, MARK_BASE = 540;
  function savedMask() {
    try {
      if (!world || W < 30 || D < 30) return 0;
      var a = world[ID(12, 0, 12)], b = world[ID(W - 13, 0, W - 13)];
      if (b !== SIG) return 0;
      if (a >= MARK_BASE && a <= MARK_BASE + 255) return a - MARK_BASE;
      return 0;
    } catch (_) { return 0; }
  }
  function writeMask(mask) {
    try {
      if (!world || W < 30 || D < 30) return;
      world[ID(12, 0, 12)] = MARK_BASE + (mask & 255);
      world[ID(W - 13, 0, W - 13)] = SIG;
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

  /* ---------- layout in local (u along flow, v across) ---------- */
  var U_MIN = -40, U_MAX = 50, V_MAX = 19;
  var TU = -27, RU = 10, RV = 8;        /* tarn ellipse */
  var FALL0 = -16, FALL1 = -6;          /* waterfall ledges */
  var PU = -1, PRU = 5, PRV = 5;        /* plunge pool */
  var RIV0 = 5, RIV1 = 46;              /* winding burn */
  function riverOff(u, idx) { return Math.round(Math.sin(u * 0.17 + idx * 1.3) * 3.2 + Math.sin(u * 0.41 + idx) * 1.1); }
  function localToWorld(site, u, v) {
    var px = -site.dz, pz = site.dx;
    return [site.x + site.dx * u + px * v, site.z + site.dz * u + pz * v];
  }
  function inTarn(u, v) { var a = (u - TU) / RU, b = v / RV; return a * a + b * b; }
  function inPlunge(u, v) { var a = (u - PU) / PRU, b = v / PRV; return a * a + b * b; }

  function footprintScore(site, x, z) {
    /* returns -1 if unusable, else count of guard-clear sample columns (higher is better) */
    var save = [site.x, site.z];
    site.x = x; site.z = z;
    var ok = 0, bad = 0, tops = [], water = 0;
    for (var u = U_MIN; u <= U_MAX; u += 1) for (var v = -V_MAX; v <= V_MAX; v += 1) {
      var p = localToWorld(site, u, v);
      if (!guardOK(p[0], p[1])) { bad++; continue; }
      if ((u % 6 + 6) % 6 !== 0 || (v % 6 + 6) % 6 !== 0) continue;
      var c = column(p[0], p[1]);
      if (c.top < SEA + 2 || c.water) water++;
      if (c.built || c.lava) bad++;
      tops.push(c.top);
      ok++;
    }
    site.x = save[0]; site.z = save[1];
    if (bad > 0 || water > 0 || !tops.length) return -1;
    var mn = Math.min.apply(null, tops), mx = Math.max.apply(null, tops);
    if (mn < SEA + 4) return -1;
    var regionPen = 0;
    if (DISC && regionAt(x, z) !== site.want) regionPen = 40;
    return ok * 2 - (mx - mn) * 3 - regionPen;
  }

  function resolveSite(site) {
    if (site.resolved) return;
    site.resolved = 1;
    var k = DISC ? ICE / 2140 : 1;
    var step = Math.max(8, Math.round(10 * Math.min(k, 2.2)));
    var best = null, bestScore = -1e9, fallback = null;
    for (var ring = 0; ring <= 7; ring++) {
      var n = ring === 0 ? 1 : 10;
      for (var t = 0; t < n; t++) {
        var ang = (t / n) * Math.PI * 2 + site.index * 0.7;
        var x = Math.round(site.ax + Math.cos(ang) * ring * step);
        var z = Math.round(site.az + Math.sin(ang) * ring * step);
        var sc = footprintScore(site, x, z);
        if (sc < 0) { if (!fallback && guardOK(x, z) && landOK(x, z)) fallback = [x, z]; continue; }
        if (sc > bestScore) { bestScore = sc; best = [x, z]; }
      }
      if (best && ring >= 1) break;
    }
    var pick = best || fallback || [site.ax, site.az];
    site.x = pick[0]; site.z = pick[1];
    site.region = DISC ? regionAt(site.x, site.z) : 'fallback';
  }

  function key(x, z) { return Math.round(x) + ',' + Math.round(z); }

  /* palette by region style */
  function rockMix(site, x, z, s) {
    if (site.style === 'snowdonia') return mix3(x, z, s, SLATE, DARKCOBBLE, DARKSTONE, 0.55, 0.30);
    if (site.style === 'irish') return mix3(x, z, s, WHITE, COBBLE, STONE, 0.45, 0.35);
    if (site.style === 'lowland') return mix3(x, z, s, COBBLE, STONE, DARKCOBBLE, 0.50, 0.35);
    return mix3(x, z, s, DARKSTONE, STONE, DARKCOBBLE, 0.50, 0.30);
  }
  function shoreMix(site, x, z, s) {
    var r = hsh(Math.floor(x / 2), Math.floor(z / 2), s);
    if (r < 0.34) return GRAVEL;
    if (r < 0.62) return COBBLE;
    if (r < 0.82) return MOSS;
    return site.style === 'snowdonia' ? SLATE : (site.style === 'irish' ? WHITE : DARKCOBBLE);
  }
  function bedMix(site, x, z, s) {
    if (site.style === 'snowdonia') return mix3(x, z, s, DARKCOBBLE, SLATE, MOSS, 0.5, 0.3);
    return mix3(x, z, s, DARKCOBBLE, COBBLE, GRAVEL, 0.45, 0.3);
  }
  function cliffMix(site, x, y, z) {
    var band = Math.floor((y + Math.floor(hsh(Math.floor(x / 7), Math.floor(z / 7), 9) * 3)) / 3);
    var base = site.style === 'snowdonia' ? SLATE : (site.style === 'irish' ? COBBLE : DARKSTONE);
    if (band % 3 === 0) return base;
    if (band % 3 === 1) return site.style === 'irish' ? WHITE : DARKCOBBLE;
    return hsh(x, z, y) < 0.3 ? MOSS : STONE;
  }

  /* set a column: solid up to surfY with top material, air (or nothing) above; returns */
  function realTop(x, z) {
    for (var y = H - 2; y >= 1; y--) { var b = getv(x, y, z); if (b && b !== WATER && !PLANTB[b] && !TREEB[b]) return y; }
    return 0;
  }
  function shapeSolid(x, z, surfY, mat, fillMat, write) {
    if (!write) return;
    var top = realTop(x, z);
    surfY = Math.min(surfY, 88);
    if (top > surfY) {
      for (var y = surfY + 1; y <= Math.min(H - 2, Math.max(top + 1, surfY + 1) + 24); y++) {
        var b = getv(x, y, z);
        if (b && b !== LAVA) put(x, y, z, AIR);
      }
    } else if (top < surfY) {
      for (var y2 = Math.max(1, top + 1); y2 < surfY; y2++) put(x, y2, z, fillMat);
    }
    put(x, surfY, z, mat);
    /* clear plants / trees a little above so paths stay open */
    for (var y3 = surfY + 1; y3 <= surfY + 3 && y3 < H - 1; y3++) { var b3 = getv(x, y3, z); if (PLANTB[b3] || TREEB[b3]) put(x, y3, z, AIR); }
  }
  function shapeWater(x, z, floorY, waterY, bed, write) {
    if (!write) return;
    floorY = Math.max(2, floorY);
    for (var y = waterY + 1; y <= Math.min(H - 2, waterY + 30); y++) { var b = getv(x, y, z); if (b && b !== LAVA) put(x, y, z, AIR); }
    put(x, floorY, z, bed);
    for (var y2 = floorY + 1; y2 <= waterY; y2++) put(x, y2, z, WATER);
    /* make sure the bed rests on solid ground */
    for (var y3 = floorY - 1; y3 >= Math.max(1, floorY - 4); y3--) { if (!getv(x, y3, z) || getv(x, y3, z) === WATER) put(x, y3, z, STONE); else break; }
  }

  function planAndBuild(site, write) {
    resolveSite(site);
    site.loch = {}; site.fall = {}; site.river = {}; site.all = {}; site.walks = []; site.view = null;
    var idx = site.index;
    /* water level of the tarn: recessed 2 below the lowest sampled ground near the tarn, but never below SEA+3 */
    var tops = [];
    for (var a = 0; a < 12; a++) {
      var ang = a / 12 * Math.PI * 2;
      var p = localToWorld(site, TU + Math.cos(ang) * (RU + 3), Math.sin(ang) * (RV + 3));
      var c = column(p[0], p[1]);
      if (c.top > 0) tops.push(c.top);
    }
    var c0 = column(site.x, site.z).top;
    if (c0 > 0) tops.push(c0);
    tops.sort(function (m, n) { return m - n; });
    var med = tops.length ? tops[Math.floor(tops.length / 2)] : SEA + 10;
    var WL = Math.max(SEA + 4, Math.min(med - 2, 80));
    site.WL = WL;
    var depth = 3;
    var nSteps = 4 + (idx % 2);            /* 4 or 5 ledges */
    var drop = nSteps + 1;                 /* total fall from tarn to plunge */
    var PL = WL - drop;                    /* plunge pool water level */
    if (PL < SEA + 1) { PL = SEA + 1; }
    var ring = [], ledge = [], cross = [];
    var counts = { loch: 0, fall: 0, plunge: 0, river: 0, shore: 0, path: 0, steps: 0, skipped: 0 };

    function mark(kind, x, z) {
      var k = key(x, z);
      site.all[k] = 1;
      if (kind === 'loch') site.loch[k] = 1;
      else if (kind === 'fall') site.fall[k] = 1;
      else if (kind === 'river') site.river[k] = 1;
    }
    function usable(x, z) {
      if (!clearCol(x, z)) { counts.skipped++; return false; }
      return true;
    }

    for (var u = U_MIN; u <= U_MAX; u++) {
      for (var v = -V_MAX; v <= V_MAX; v++) {
        var pw = localToWorld(site, u, v), x = pw[0], z = pw[1];
        var t = inTarn(u, v), pl = inPlunge(u, v);
        var handled = false;

        /* ---- tarn ---- */
        if (t <= 1.0) {
          handled = true;
          var outlet = (u > TU + RU - 3 && Math.abs(v) <= 1);
          if (!usable(x, z)) continue;
          mark('loch', x, z);
          var dd = t < 0.35 ? depth : (t < 0.75 ? depth - 1 : 1);
          if (outlet) dd = 1;
          shapeWater(x, z, WL - dd, WL, bedMix(site, x, z, 3), write);
          counts.loch++;
          continue;
        }
        if (t <= 1.45 && u < FALL0 + 1) {
          handled = true;
          if (!usable(x, z)) continue;
          mark('loch', x, z);
          shapeSolid(x, z, WL + 1, shoreMix(site, x, z, 5), rockMix(site, x, z, 6), write);
          counts.shore++;
          continue;
        }
        if (t <= 2.05 && u < FALL0 + 1) {
          handled = true;
          if (!usable(x, z)) continue;
          mark('loch', x, z);
          var wob = hsh(Math.floor(x / 3), Math.floor(z / 3), 7) < 0.3 ? 1 : 0;
          shapeSolid(x, z, WL + 1, wob ? MOSS : (hsh(x, z, 8) < 0.5 ? GRAVEL : COBBLE), rockMix(site, x, z, 6), write);
          counts.path++;
          continue;
        }
        if (t <= 2.6 && u < FALL0 - 2) {
          /* outer rocky rim rising into the hillside, broken by boulders */
          handled = true;
          if (!usable(x, z)) continue;
          var nat = column(x, z).top;
          var target = Math.max(WL + 2, Math.min(nat, WL + 3 + Math.round((t - 2.05) * 3)));
          if (hsh(x, z, 11) < 0.12) target += 1;
          mark('loch', x, z);
          shapeSolid(x, z, target, hsh(x, z, 12) < 0.25 ? MOSS : rockMix(site, x, z, 13), rockMix(site, x, z, 13), write);
          continue;
        }

        /* ---- waterfall ledges ---- */
        if (u >= FALL0 && u <= FALL1) {
          var seg = (u - FALL0) / ((FALL1 - FALL0 + 1) / nSteps);
          var ledgeIdx = Math.min(nSteps - 1, Math.floor(seg));
          var lw = WL - 1 - Math.round((ledgeIdx + 1) * (drop - 1) / nSteps);
          if (Math.abs(v) <= 2) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('fall', x, z);
            if (Math.abs(v) <= 1) {
              /* cascading water on the ledge, lip stone at the drop edge */
              var lip = (seg - ledgeIdx) > 0.75;
              shapeWater(x, z, lw - 1, lw, lip ? rockMix(site, x, z, 15) : bedMix(site, x, z, 16), write);
              if (lip && write) put(x, lw, z, WATER);
            } else {
              shapeSolid(x, z, lw + 1, hsh(x, z, 17) < 0.35 ? MOSS : cliffMix(site, x, lw, z), cliffMix(site, x, lw, z), write);
            }
            counts.fall++;
            continue;
          }
          if (Math.abs(v) <= 4) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('fall', x, z);
            /* stepped cliff walls flanking the falls, banded strata */
            var wallTop = WL + 2 + (Math.abs(v) === 4 ? 1 : 0) + (hsh(x, z, 18) < 0.25 ? 1 : 0);
            shapeSolid(x, z, wallTop, hsh(x, z, 19) < 0.3 ? MOSS : cliffMix(site, x, wallTop, z), cliffMix(site, x, wallTop, z), write);
            continue;
          }
          if (v >= 5 && v <= 7) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('fall', x, z);
            /* walkable viewing ledge beside the falls: descends 1 per block along the flow */
            var prog = (u - FALL0) / (FALL1 - FALL0);
            var ly = Math.round((WL + 1) - prog * ((WL + 1) - (PL + 1)));
            shapeSolid(x, z, ly, hsh(x, z, 20) < 0.3 ? GRAVEL : shoreMix(site, x, z, 21), rockMix(site, x, z, 22), write);
            counts.path++;
            continue;
          }
          if ((v >= 8 && v <= 10) || (v <= -5 && v >= -9)) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('fall', x, z);
            var nat2 = column(x, z).top;
            var prog2 = (u - FALL0) / (FALL1 - FALL0);
            var side = Math.round((WL + 2) - prog2 * ((WL + 2) - (PL + 2)));
            var tt = Math.max(side, Math.min(nat2, side + 2));
            shapeSolid(x, z, tt, hsh(x, z, 23) < 0.2 ? MOSSBLOCK : rockMix(site, x, z, 24), rockMix(site, x, z, 24), write);
            continue;
          }
        }

        /* ---- plunge pool ---- */
        if (pl <= 1.0 && !(u >= RIV0 && Math.abs(v - riverOff(u, idx)) <= 1)) {
          handled = true;
          if (!usable(x, z)) continue;
          mark('fall', x, z);
          var pd = pl < 0.55 ? 2 : 1;
          shapeWater(x, z, PL - pd, PL, bedMix(site, x, z, 25), write);
          counts.plunge++;
          continue;
        }
        if (pl <= 1.6 && u < RIV0 + 1 && u > FALL1) {
          handled = true;
          if (!usable(x, z)) continue;
          mark('fall', x, z);
          shapeSolid(x, z, PL + 1, hsh(x, z, 26) < 0.3 ? MOSS : (hsh(x, z, 27) < 0.5 ? DARKCOBBLE : shoreMix(site, x, z, 28)), rockMix(site, x, z, 29), write);
          counts.shore++;
          continue;
        }
        if (pl <= 2.1 && u < RIV0 + 1 && u > FALL1) {
          handled = true;
          if (!usable(x, z)) continue;
          mark('fall', x, z);
          var bh = PL + 1 + (hsh(x, z, 30) < 0.18 ? 1 : 0);
          shapeSolid(x, z, bh, hsh(x, z, 31) < 0.35 ? MOSS : rockMix(site, x, z, 32), rockMix(site, x, z, 32), write);
          continue;
        }

        /* ---- winding burn / valley river ---- */
        if (u >= RIV0 && u <= RIV1) {
          var off = riverOff(u, idx);
          var q = v - off;
          var rdrop = Math.floor((u - RIV0) / 14);       /* gentle 1-block drops */
          var RW = Math.max(SEA + 1, PL - rdrop);
          if (Math.abs(q) <= 1.5) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('river', x, z);
            var crossHere = ((u - RIV0) % 13 === 6);
            if (crossHere) {
              /* natural stepping stones: tops level with the banks */
              shapeSolid(x, z, RW + 1, hsh(x, z, 33) < 0.3 ? MOSS : (site.style === 'snowdonia' ? SLATE : COBBLE), bedMix(site, x, z, 34), write);
              counts.steps++;
            } else {
              shapeWater(x, z, RW - (Math.abs(q) < 0.6 ? 2 : 1), RW, bedMix(site, x, z, 35), write);
            }
            counts.river++;
            continue;
          }
          if (Math.abs(q) <= 3.5) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('river', x, z);
            shapeSolid(x, z, RW + 1, shoreMix(site, x, z, 36), rockMix(site, x, z, 37), write);
            counts.shore++;
            continue;
          }
          if (Math.abs(q) <= 5.5) {
            handled = true;
            if (!usable(x, z)) continue;
            mark('river', x, z);
            var nat3 = column(x, z).top;
            var bank = RW + 2;
            var tb = nat3 > bank + 2 ? bank + 1 + Math.round(hsh(x, z, 38)) : Math.max(bank, Math.min(nat3, bank + 1));
            shapeSolid(x, z, tb, hsh(x, z, 39) < 0.45 ? GRASS : (hsh(x, z, 40) < 0.5 ? GRAVEL : MOSS), DIRT, write);
            continue;
          }
        }
        if (handled) continue;
      }
    }
    function crossHere2(u) { return ((u - RIV0) % 13 === 6); }

    /* route a walk around guarded cells (roads etc.) with a short 4-connected detour */
    function passable(x, z) { return clearCol(x, z); }
    function detour(a, b) {
      var best = null;
      for (var side = 0; side < 2 && !best; side++) {
        var prev = {}, q = [[a[0], a[1], 0]], qi = 0, found = null;
        prev[a[0] + ',' + a[1]] = null;
        while (qi < q.length && qi < 900) {
          var cur = q[qi++];
          if (cur[0] === b[0] && cur[1] === b[1]) { found = cur; break; }
          if (cur[2] >= 14) continue;
          var nb = side === 0 ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[0, 1], [1, 0], [0, -1], [-1, 0]];
          for (var k = 0; k < 4; k++) {
            var nx = cur[0] + nb[k][0], nz = cur[1] + nb[k][1], kk = nx + ',' + nz;
            if (kk in prev) continue;
            if (Math.abs(nx - a[0]) + Math.abs(nz - a[1]) > 16) continue;
            if (!(nx === b[0] && nz === b[1]) && !passable(nx, nz)) continue;
            if (nx === b[0] && nz === b[1] && !passable(nx, nz)) continue;
            prev[kk] = cur[0] + ',' + cur[1];
            q.push([nx, nz, cur[2] + 1]);
          }
        }
        if (found) {
          var path = [], key0 = b[0] + ',' + b[1];
          while (key0) { var pp = key0.split(','); path.push([+pp[0], +pp[1]]); key0 = prev[key0]; }
          path.reverse();
          best = path;
        }
      }
      return best;
    }
    function routeWalk(cells, closed) {
      /* returns { segs: [connected passable runs], cells: flat list } ; runs break where a guard (road) cannot be detoured */
      var seq = cells.slice();
      if (closed && seq.length > 2) {
        /* rotate so the sequence starts just after a blocked cell, if any */
        for (var r0 = 0; r0 < seq.length; r0++) {
          if (!passable(seq[r0][0], seq[r0][1])) { seq = seq.slice(r0 + 1).concat(seq.slice(0, r0 + 1)); break; }
        }
      }
      var segs = [], cur = [];
      for (var i = 0; i < seq.length; i++) {
        var c = seq[i];
        if (!passable(c[0], c[1])) { if (cur.length) segs.push(cur); cur = []; continue; }
        if (cur.length) {
          var last = cur[cur.length - 1];
          if (Math.abs(last[0] - c[0]) + Math.abs(last[1] - c[1]) > 1) {
            var d = detour(last, c);
            if (!d) { segs.push(cur); cur = []; }
            else for (var j = 1; j < d.length - 1; j++) cur.push(d[j]);
          }
        }
        cur.push([c[0], c[1]]);
      }
      if (cur.length) segs.push(cur);
      if (closed && segs.length > 1) {
        /* join last and first run if they touch around the closure */
        var a = segs[segs.length - 1], b = segs[0];
        var la = a[a.length - 1], fb = b[0];
        var gp = Math.abs(la[0] - fb[0]) + Math.abs(la[1] - fb[1]);
        if (gp <= 1) { segs[0] = a.concat(b); segs.pop(); }
        else { var d3 = detour(la, fb); if (d3) { segs[0] = a.concat(d3.slice(1, -1)).concat(b); segs.pop(); } }
      }
      var flat = [], isClosed = 0;
      for (var sgi = 0; sgi < segs.length; sgi++) flat = flat.concat(segs[sgi]);
      if (closed && segs.length === 1 && segs[0].length > 2) {
        var fa = segs[0][0], la2 = segs[0][segs[0].length - 1];
        var gc = Math.abs(fa[0] - la2[0]) + Math.abs(fa[1] - la2[1]);
        if (gc <= 1) isClosed = 1;
        else { var d4 = detour(la2, fa); if (d4) { for (var j4 = 1; j4 < d4.length - 1; j4++) segs[0].push(d4[j4]); isClosed = 1; } }
      }
      flat = [];
      for (var sgj = 0; sgj < segs.length; sgj++) flat = flat.concat(segs[sgj]);
      return { segs: segs, cells: flat, closed: isClosed };
    }

    /* viewing ledge beside the falls: one column per block along the flow, dropping at most 1 per block */
    var ledgeCells = [];
    for (var lu = FALL0 - 1; lu <= FALL1 + 1; lu++) {
      var lpw = localToWorld(site, lu, 16);
      ledgeCells.push([lpw[0], lpw[1], lu]);
    }
    var total = (WL + 1) - (PL + 1);
    var ledgeOpen = 0;
    var ledgeRoute = routeWalk(ledgeCells.map(function (c) { return [c[0], c[1]]; }), false);
    var ledgeSegs = [];
    if (ledgeRoute.broken >= 100) ledgeOpen++;
    var ledgeSeq = ledgeRoute.cells;
    for (var li = 0; li < ledgeSeq.length; li++) {
      var lx = ledgeSeq[li][0], lz = ledgeSeq[li][1];
      if (!usable(lx, lz)) { ledgeOpen++; continue; }
      var lyv = (WL + 1) - Math.min(total, Math.round(li * total / Math.max(1, ledgeSeq.length - 1)));
      mark('fall', lx, lz);
      shapeSolid(lx, lz, lyv, hsh(lx, lz, 20) < 0.3 ? GRAVEL : shoreMix(site, lx, lz, 21), rockMix(site, lx, lz, 22), write);
      ledge.push({ x: lx, z: lz });
    }
    ledgeSegs = ledgeRoute.segs.map(function (sg) { return sg.map(function (c) { return { x: c[0], z: c[1] }; }); });
    for (var lsi = 0; lsi < ledgeSegs.length; lsi++) if (ledgeSegs[lsi].length > 1) { ledgeSegs[lsi].kind = 'ledge'; site.walks.push(ledgeSegs[lsi]); }

    /* stepping-stone crossings: bank to bank, tops level with the banks, only where every column is clear */
    for (var cu0 = RIV0 + 6; cu0 <= RIV1 - 2; cu0 += 13) {
      var off0 = riverOff(cu0, idx);
      var rdrop0 = Math.floor((cu0 - RIV0) / 14);
      var RW0 = Math.max(SEA + 1, PL - rdrop0);
      var cells = [], okAll = true;
      for (var qq = -3; qq <= 3; qq++) {
        var cpw = localToWorld(site, cu0, off0 + qq);
        cells.push([cpw[0], cpw[1], qq]);
        if (!clearCol(cpw[0], cpw[1])) okAll = false;
      }
      if (!okAll) continue;
      var cw = [];
      for (var ci = 0; ci < cells.length; ci++) {
        var ccx = cells[ci][0], ccz = cells[ci][1];
        mark('river', ccx, ccz);
        if (Math.abs(cells[ci][2]) <= 1.5) {
          shapeSolid(ccx, ccz, RW0 + 1, hsh(ccx, ccz, 33) < 0.3 ? MOSS : (site.style === 'snowdonia' ? SLATE : COBBLE), bedMix(site, ccx, ccz, 34), write);
          counts.steps++;
        } else {
          shapeSolid(ccx, ccz, RW0 + 1, shoreMix(site, ccx, ccz, 36), rockMix(site, ccx, ccz, 37), write);
        }
        cw.push({ x: ccx, z: ccz });
      }
      cw.kind = 'cross';
      site.walks.push(cw);
    }

    /* continuous lakeside ring path: parametric ellipse, grid-connected, flat at WL+1 */
    function connect(list) {
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        if (out.length) {
          var q0 = out[out.length - 1];
          var cx = q0[0], cz = q0[1];
          var guard = 0;
          while ((cx !== p[0] || cz !== p[1]) && guard++ < 20) {
            if (cx !== p[0]) cx += (p[0] > cx ? 1 : -1);
            else if (cz !== p[1]) cz += (p[1] > cz ? 1 : -1);
            if (cx !== p[0] || cz !== p[1]) out.push([cx, cz]);
            else break;
            if (cx === p[0] && cz === p[1]) break;
          }
        }
        out.push([p[0], p[1]]);
      }
      return out;
    }
    var raw = [];
    for (var ai = 0; ai < 240; ai++) {
      var aa = ai / 240 * Math.PI * 2;
      var wp = localToWorld(site, TU + Math.cos(aa) * RU * 1.75, Math.sin(aa) * RV * 1.75);
      var rx = Math.round(wp[0]), rz = Math.round(wp[1]);
      if (!raw.length || raw[raw.length - 1][0] !== rx || raw[raw.length - 1][1] !== rz) raw.push([rx, rz]);
    }
    if (raw.length > 1 && raw[0][0] === raw[raw.length - 1][0] && raw[0][1] === raw[raw.length - 1][1]) raw.pop();
    raw.push([raw[0][0], raw[0][1]]);
    var ringCells = connect(raw);
    ringCells.pop();
    var ringOpen = 0;
    var ringRoute = routeWalk(ringCells, true);
    ringCells = ringRoute.cells;
    for (var ri = 0; ri < ringCells.length; ri++) {
      var rcx = ringCells[ri][0], rcz = ringCells[ri][1];
      if (!usable(rcx, rcz)) { ringOpen++; continue; }
      mark('loch', rcx, rcz);
      shapeSolid(rcx, rcz, WL + 1, hsh(rcx, rcz, 8) < 0.5 ? GRAVEL : COBBLE, rockMix(site, rcx, rcz, 6), write);
      ring.push({ x: rcx, z: rcz });
    }
    for (var rsi = ringRoute.segs.length - 1; rsi >= 0; rsi--) if (ringRoute.segs[rsi].length > 1) { var rseg = ringRoute.segs[rsi].map(function (c) { return { x: c[0], z: c[1] }; }); rseg.kind = 'ring'; rseg.closed = !!ringRoute.closed; site.walks.unshift(rseg); } if (false) site.walks.unshift(ringRoute.segs[rsi].map(function (c) { return { x: c[0], z: c[1] }; }));

    /* viewing spot: on the lakeside path, solid and open above */
    var view = null;
    for (var r = 0; r < ring.length && !view; r++) {
      var rp = ring[r];
      if (standOK(rp.x, rp.z)) view = { x: rp.x, z: rp.z, y: standY(rp.x, rp.z) };
    }
    for (var l = 0; l < ledge.length && !view; l++) {
      var lp = ledge[l];
      if (standOK(lp.x, lp.z)) view = { x: lp.x, z: lp.z, y: standY(lp.x, lp.z) };
    }
    if (!view) {
      var best = null;
      for (var rr = 2; rr <= 30 && !best; rr++) for (var aa = 0; aa < 16 && !best; aa++) {
        var vx = Math.round(site.x + Math.cos(aa / 16 * Math.PI * 2) * rr), vz = Math.round(site.z + Math.sin(aa / 16 * Math.PI * 2) * rr);
        if (guardOK(vx, vz) && standOK(vx, vz)) best = { x: vx, z: vz, y: standY(vx, vz) };
      }
      view = best || { x: site.x, z: site.z, y: Math.max(2, column(site.x, site.z).top + 1) };
    }
    site.view = view;
    site.counts = counts;
    site.planned = 1;
  }
  function surfSolidY(x, z) {
    for (var y = H - 2; y >= 1; y--) { var b = getv(x, y, z); if (b && b !== WATER) return y; }
    return -1;
  }
  function standY(x, z) { return surfSolidY(x, z) + 1; }
  function standOK(x, z) {
    var y = surfSolidY(x, z);
    if (y < 1) return false;
    var a1 = getv(x, y + 1, z), a2 = getv(x, y + 2, z);
    if (a1 && a1 !== WATER) return false;
    if (a2 && a2 !== WATER) return false;
    if (getv(x, y, z) === WATER) return false;
    return true;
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
    var tot = { loch: 0, fall: 0, plunge: 0, river: 0, shore: 0, path: 0, steps: 0, skipped: 0 };
    U.anchors = SITES.map(function (s, i) {
      if (s.counts) for (var k in tot) tot[k] += s.counts[k] || 0;
      return { index: i, name: s.name, style: s.style, x: s.x, z: s.z, region: s.region, stamped: s.stamped, saved: s.saved, stampMs: s.stampMs, blocks: s.blocks, waterLevel: s.WL, view: s.view, counts: s.counts || null };
    });
    U.lochColumns = tot.loch; U.waterfallColumns = tot.fall; U.plungeColumns = tot.plunge; U.riverColumns = tot.river;
    U.shoreColumns = tot.shore; U.pathColumns = tot.path; U.steppingStones = tot.steps; U.skippedGuard = tot.skipped;
    U.points = SITES.map(function (s, i) { return { kind: 'uk_rivers_lochs', name: s.name, index: i, x: s.x, z: s.z }; });
    var ms = null, mc = null, mt = null;
    var road = 0, lava = 0, mouth = 0, stone = 0, ice = 0, ocean = 0;
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      if (!s.planned) continue;
      for (var kk in s.all) {
        var p = kk.split(','), x = +p[0], z = +p[1];
        if (SP) { var ds = Math.hypot(x - SP[0], z - SP[1]); if (ms === null || ds < ms) ms = ds; }
        for (var c = 0; c < CS.length; c++) { var dc = Math.hypot(x - CS[c][0], z - CS[c][1]); if (mc === null || dc < mc) mc = dc; }
        for (var t = 0; t < ST.length; t++) { var dt = Math.hypot(x - ST[t][0], z - ST[t][1]); if (mt === null || dt < mt) mt = dt; }
        if (DISC) {
          var rr = Math.hypot(x - CTR[0], z - CTR[1]);
          var reg = regionAt(x, z);
          if (reg === 'ice_wall' || reg === 'outer_realms' || reg === 'space' || rr >= ICE - 8) ice++;
          if (reg === 'ocean') ocean++;
        }
        if (onRoad(x, z)) road++;
        if (isLavaAt(x, z)) lava++;
        if (isMouth(x, z)) mouth++;
        if (isStone(x, z)) stone++;
      }
    }
    U.minSpawnDist = ms === null ? null : +ms.toFixed(1);
    U.minCastleClearance = mc === null ? null : +mc.toFixed(1);
    U.minSettlementDist = mt === null ? null : +mt.toFixed(1);
    U.roadCells = road; U.lavaCells = lava; U.caveMouthCells = mouth; U.stoneworkCells = stone; U.iceWallCells = ice; U.oceanColumns = ocean;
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
  function isLoch(x, z) { try { return query('loch', Math.round(x), Math.round(z)); } catch (_) { return false; } }
  function isWaterfall(x, z) { try { return query('fall', Math.round(x), Math.round(z)); } catch (_) { return false; } }
  function isRiver(x, z) { try { return query('river', Math.round(x), Math.round(z)); } catch (_) { return false; } }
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
          if (standOK(c.x, c.z)) found = { x: c.x, z: c.z, y: standY(c.x, c.z) };
        }
        if (found) s.view = found;
      }
      var P = gv('P');
      var v = s.view;
      if (P && v) {
        P.x = v.x + 0.5; P.z = v.z + 0.5; P.y = standOK(v.x, v.z) ? standY(v.x, v.z) : v.y;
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
  U.isLoch = isLoch;
  U.isRiver = isRiver;
  U.isWaterfall = isWaterfall;
  U.teleportTo = teleportTo;
  U.stampAllForTest = stampAllForTest;
  U.walksOf = walksOf;
  U.disable = function () { U.liveDisabled = 1; U.enabled = 0; };
  U.enable = function () { U.liveDisabled = 0; U.enabled = 1; tick(); };
  U.tick = tick;

  try { WIN.setTimeout(tick, 1800); } catch (_) {}
  try { WIN.setInterval(tick, 5000); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
