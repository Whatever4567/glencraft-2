
/* GLX-CELTIC-STONEWORK-373: ancient Celtic dry-stone craft and packhorse bridges in native 1 m blocks.
   Eight lazy regional sites:
   Highlands and Birch Woods: battered double-skinned drystane dykes, ruined stone enclosures, bridges.
   Snowdonia: clawdd earth banks, upright slate slab fences, stone hafod shelters, bridges.
   Ireland (Emerald Glens, Killarney Woods, Juniper Moor): lace dry-stone field walls, clochan huts, bridges.
   Oak Woods and Heather Moor: stepped clapper and arched packhorse bridges over short burns.
   Pure native-block craftsmanship: 0 extra draw calls, 0 lights, 0 extra animation loops, 0 fetches.
   Lazy: the first tick only computes the 8 site centres (0 block writes). A site is stamped once when
   the player comes within 300 blocks, or by teleportTo / stampAllForTest / tick({stampAll:true}).
   Off-switches: ?noCelticStonework373=1, window.__noCelticStonework373, localStorage.glen_nocelticstonework373 === '1'. */
(function glxCelticStonework373(WIN) {
  'use strict';
  if (!WIN || WIN.__celticStonework373) return;

  var U = WIN.__celticStonework373 = {
    ver: 'celtic-stonework-373', enabled: 1, built: 0, runs: 0, ticks: 0, mapMode: '', sites: 0, stampedCount: 0,
    savedMask: 0, markerWritten: 0, startupMs: 0, startupBlocks: 0, blocksModified: 0, outsideCells: 0,
    dykeColumns: 0, enclosureColumns: 0, clawddColumns: 0, slateFenceColumns: 0, hafodBlocks: 0,
    laceColumns: 0, clochanBlocks: 0, clapperBridges: 0, packhorseBridges: 0, gatePiers: 0, burns: 0,
    maxBridgeStep: 0, bridgeWalkBad: 0, minSpawnDist: null, minCastleClearance: null, minSettlementDist: null,
    roadCells: 0, lavaCells: 0, caveMouthCells: 0, iceWallCells: 0, oceanColumns: 0, maxRadius: 0,
    iceInnerRadius: null, radiiScale: 1, drawCalls: 0, lights: 0, anchors: [], points: [], liveDisabled: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noCelticStonework373) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noCelticStonework373=1/.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nocelticstonework373') === '1') return true; } catch (_) {}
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

  var AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, HEATHER = 4, WATER = 5, SAND = 6, PEAT = 7, LOG = 8;
  var COBBLE = 12, BRICK = 28, MOSSYBRICK = 29, LAVA = 52, MOSS = 144, SLATE = 152, WHITE = 156;
  var DARKCOBBLE = 249, DARKSTONE = 405, DARKBRICK = 228, PINELOG = 135, MOSSBLOCK = 401, GRAVEL = 202;
  var PLANTB = {}, TREEB = {}, NATB = {};
  function buildSets() {
    GRASS = T.GRASS !== undefined ? T.GRASS : 1; DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    STONE = T.STONE !== undefined ? T.STONE : 3; WATER = T.WATER !== undefined ? T.WATER : 5;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12; LAVA = T.LAVA !== undefined ? T.LAVA : 52;
    HEATHER = T.HEATHER !== undefined ? T.HEATHER : 4; SAND = T.SAND !== undefined ? T.SAND : 6;
    PEAT = T.PEAT !== undefined ? T.PEAT : 7; LOG = T.LOG !== undefined ? T.LOG : 8;
    PLANTB = {}; TREEB = {}; NATB = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, 238, 239, 100].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253, 134].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    [GRASS, DIRT, STONE, HEATHER, SAND, PEAT, COBBLE, 133, MOSS, 142, SLATE, WHITE, GRAVEL, 200, 189, 6, 255, 79, 161, MOSSBLOCK, DARKSTONE, DARKCOBBLE].forEach(function (b) { if (b !== undefined) NATB[b] = 1; });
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
      var packs = [WIN.__blackCastle371, WIN.__blackCastleBlocks372, WIN.__highlandCastlesBlocks372];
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
  var ROADAPI = null, LAVAAPI = null, CAVEAPI = null;
  function bindGuards() {
    ROADAPI = null; LAVAAPI = null; CAVEAPI = null;
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') ROADAPI = R; } catch (_) {}
    try { var L = WIN.__blackCastleLava369; if (L && typeof L.isLava === 'function') LAVAAPI = L; } catch (_) {}
    try { var C = WIN.__naturalCaves372; if (C && typeof C.isCaveMouth === 'function') CAVEAPI = C; } catch (_) {}
  }
  function onRoad(x, z) { if (!ROADAPI) return false; try { return !!ROADAPI.isOnRoad(x, z); } catch (_) { return false; } }
  function isLavaAt(x, z) { if (!LAVAAPI) return false; try { return !!LAVAAPI.isLava(x, z); } catch (_) { return false; } }
  function isMouth(x, z) { if (!CAVEAPI) return false; try { return !!CAVEAPI.isCaveMouth(x, z); } catch (_) { return false; } }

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
  function forgetCol(x, z) { COLC.delete((Math.round(x) + 8192) * 16384 + (Math.round(z) + 8192)); }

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
  function clearCol(x, z, allowRoad) {
    x = Math.round(x); z = Math.round(z);
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < 36) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < 26) return false;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < 14) return false;
    if (!allowRoad && onRoad(x, z)) return false;
    if (isLavaAt(x, z)) return false;
    if (isMouth(x, z)) return false;
    if (!landOK(x, z)) return false;
    var c = column(x, z);
    if (c.top < 0 || c.lava || c.built) return false;
    if (c.water) return false;
    if (c.top < SEA + 1) return false;
    if (c.topb === SAND && c.top <= SEA + 2) return false;
    return true;
  }

  var ANCH = [
    { name: 'highlands', lx: 10, lz: -700, want: 'scots_pine', style: 'highland', bridge: 'clapper' },
    { name: 'birch_woods', lx: 20, lz: -380, want: 'birch_woods', style: 'highland', bridge: 'packhorse' },
    { name: 'snowdonia', lx: -250, lz: 400, want: 'snowdonia', style: 'snowdonia', bridge: 'packhorse' },
    { name: 'emerald_glens', lx: -700, lz: 20, want: 'emerald_glens', style: 'irish', bridge: 'clapper' },
    { name: 'killarney_woods', lx: -690, lz: 240, want: 'killarney_woods', style: 'irish', bridge: 'packhorse' },
    { name: 'juniper_moor', lx: -640, lz: -200, want: 'juniper_moor', style: 'irish', bridge: 'clapper' },
    { name: 'oak_woods', lx: 200, lz: 180, want: 'oak_woods', style: 'bridge', bridge: 'packhorse' },
    { name: 'heather_moor', lx: 30, lz: -80, want: 'heather_moor', style: 'bridge', bridge: 'clapper' }
  ];
  var EXT = 42;

  function regionOK(x, z, want) {
    if (!DISC) return true;
    return regionAt(x, z) === want;
  }
  function siteGentleLite(x, z) {
    var c0 = column(x, z);
    if (c0.top < SEA + 2 || c0.water) return false;
    var c1 = column(x + 14, z), c2 = column(x, z + 14);
    if (c1.top < 0 || c2.top < 0) return false;
    if (Math.abs(c1.top - c0.top) > 6 || Math.abs(c2.top - c0.top) > 6) return false;
    return true;
  }
  function siteGentle(x, z) {
    var c0 = column(x, z);
    if (c0.top < SEA + 2 || c0.water) return false;
    var pts = [[16, 0], [-16, 0], [0, 16], [0, -16]];
    for (var i = 0; i < pts.length; i++) {
      var c = column(x + pts[i][0], z + pts[i][1]);
      if (c.top < 0 || Math.abs(c.top - c0.top) > 5) return false;
    }
    return true;
  }
  function siteClear(x, z) {
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < 36 + EXT) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < 26 + EXT) return false;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < 14 + EXT) return false;
    return landOK(x, z);
  }
  function chooseSite(a, idx) {
    var k = DISC ? ICE / 2140 : 1;
    var bx, bz;
    if (DISC) { bx = Math.round(CTR[0] + a.lx * k); bz = Math.round(CTR[1] + a.lz * k); }
    else {
      var m = Math.max(70, Math.round(Math.min(W, D) * 0.09));
      var fb = [[m, m], [W - 1 - m, m], [m, D - 1 - m], [W - 1 - m, D - 1 - m], [W >> 1, m], [W >> 1, D - 1 - m], [m, D >> 1], [W - 1 - m, D >> 1]];
      bx = fb[idx][0]; bz = fb[idx][1];
    }
    var best = null, fallback = null;
    var step = DISC ? Math.max(6, Math.round(8 * k)) : 8;
    for (var ring = 0; ring <= 10 && !best; ring++) {
      var n = ring === 0 ? 1 : 12;
      for (var t = 0; t < n; t++) {
        var ang = (t / n) * Math.PI * 2 + idx * 0.4;
        var x = Math.round(bx + Math.cos(ang) * ring * step);
        var z = Math.round(bz + Math.sin(ang) * ring * step);
        if (!siteClear(x, z)) continue;
        var c = column(x, z);
        if (c.top < SEA + 2 || c.water || c.built || c.lava) continue;
        if (!fallback) fallback = { x: x, z: z };
        if (!regionOK(x, z, a.want)) continue;
        if (!siteGentleLite(x, z)) continue;
        if (!clearCol(x, z, false) && onRoad(x, z)) continue;
        best = { x: x, z: z };
        break;
      }
    }
    if (!best) best = fallback || { x: bx, z: bz };
    return {
      index: idx, name: a.name, style: a.style, bridge: a.bridge, want: a.want,
      x: best.x, z: best.z, stamped: 0, saved: 0, planned: 0, stampMs: null, blocks: 0,
      region: DISC ? regionAt(best.x, best.z) : 'fallback',
      stone: {}, bridgeCols: {}, walks: [], view: null, counts: {}
    };
  }

  /* ---------- markers at (11,0,11) and (W-12,0,W-12) ---------- */
  var SIG = 186, MARK_BASE = 420;
  function savedMask() {
    try {
      if (!world || W < 26 || D < 26) return 0;
      var a = world[ID(11, 0, 11)], b = world[ID(W - 12, 0, W - 12)];
      if (b !== SIG) return 0;
      if (a >= MARK_BASE && a <= MARK_BASE + 255) return a - MARK_BASE;
      return 0;
    } catch (_) { return 0; }
  }
  function writeMask(mask) {
    try {
      if (!world || W < 26 || D < 26) return;
      world[ID(11, 0, 11)] = MARK_BASE + (mask & 255);
      world[ID(W - 12, 0, W - 12)] = SIG;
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
    modified = 0; outsideN = 0;
    var mask = savedMask();
    U.savedMask = mask;
    for (var i = 0; i < ANCH.length; i++) {
      var s = chooseSite(ANCH[i], i);
      s.saved = (mask & (1 << i)) ? 1 : 0;
      if (s.saved) { planSite(s); s.stamped = 1; }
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

  function mix3(x, z, s, a, b, c, pa, pb) {
    var r = hsh(x, z, s);
    if (r < pa) return a;
    if (r < pa + pb) return b;
    return c;
  }
  function highlandStone(x, z, s) { return mix3(x, z, s, COBBLE, STONE, hsh(x, z, s + 3) < 0.5 ? MOSSYBRICK : MOSS, 0.60, 0.25); }
  function irishStone(x, z, s) { return mix3(x, z, s, WHITE, COBBLE, MOSS, 0.60, 0.25); }
  function clawddFace(x, z, s) { return mix3(x, z, s, DARKCOBBLE, SLATE, hsh(x, z, s + 2) < 0.5 ? DIRT : MOSS, 0.55, 0.30); }
  function hafodStone(x, z, s) { return mix3(x, z, s, DARKCOBBLE, DARKSTONE, MOSS, 0.60, 0.25); }
  function pierStone(x, z, s) { return mix3(x, z, s, COBBLE, STONE, MOSS, 0.65, 0.20); }
  function deckStone(x, z, s) { return hsh(x, z, s) < 0.70 ? STONE : COBBLE; }
  function bridgeBody(x, z, s) { return mix3(x, z, s, COBBLE, STONE, MOSSYBRICK, 0.60, 0.25); }

  function key(x, z) { return Math.round(x) + ',' + Math.round(z); }
  function markStone(site, x, z) { site.stone[key(x, z)] = 1; }
  function markBridge(site, x, z) { site.bridgeCols[key(x, z)] = 1; site.stone[key(x, z)] = 1; }

  function groundY(x, z) { var c = column(x, z); return c.top; }

  function clearAbove(x, z, fromY, toY, write) {
    if (!write) return;
    for (var y = fromY; y <= toY; y++) {
      var b = getv(x, y, z);
      if (!b || b === WATER) continue;
      if (PLANTB[b] || TREEB[b] || b === WATER) put(x, y, z, AIR);
      else if (TREEB[b]) put(x, y, z, AIR);
    }
  }
  function clearSoftAbove(x, z, fromY, toY, write) {
    if (!write) return;
    for (var y = fromY; y <= toY && y < H - 1; y++) {
      var b = getv(x, y, z);
      if (PLANTB[b] || TREEB[b]) put(x, y, z, AIR);
    }
  }

  /* place a solid block and remember the column */
  function place(site, x, z, y, v, write, bridge) {
    x = Math.round(x); z = Math.round(z);
    if (!clearCol(x, z, false)) return false;
    if (bridge) markBridge(site, x, z); else markStone(site, x, z);
    if (!write) return true;
    clearSoftAbove(x, z, y, y + 3, true);
    return put(x, y, z, v);
  }

  function roadNear(x, z) {
    if (onRoad(x, z)) return true;
    return onRoad(x + 1, z) || onRoad(x - 1, z) || onRoad(x, z + 1) || onRoad(x, z - 1);
  }

  /* kinked polyline of columns */
  function wallLine(x0, z0, len, dirx, dirz, salt) {
    var pts = [];
    var x = x0, z = z0;
    var px = -dirz, pz = dirx;
    var kink = 0;
    for (var i = 0; i < len; i++) {
      if (i > 0 && i % (8 + (Math.floor(hsh(i, salt, 4) * 7))) === 0) kink += (hsh(i, salt, 5) < 0.5 ? 1 : -1);
      pts.push([Math.round(x + px * kink), Math.round(z + pz * kink), i]);
      x += dirx; z += dirz;
    }
    return pts;
  }

  function stampDyke(site, pts, write, half) {
    var prevRoad = false;
    for (var n = 0; n < pts.length; n++) {
      var x = pts[n][0], z = pts[n][1], i = pts[n][2];
      var side = [x, z + 1];
      var blocked = !clearCol(x, z, false) || !clearCol(side[0], side[1], false);
      var roadHit = onRoad(x, z) || onRoad(side[0], side[1]) || roadNear(x, z);
      if (roadHit) {
        if (!prevRoad && n > 0) {
          var p = pts[n - 1];
          gatePier(site, p[0], p[1], write);
        }
        prevRoad = true;
        continue;
      }
      if (prevRoad) { gatePier(site, x, z, write); prevRoad = false; }
      if (blocked) continue;
      var g = groundY(x, z);
      if (g < 1) continue;
      var drop = (i % 7 === 0) ? -1 : 0;
      var headVar = ((Math.floor(i / 6) % 2) === 0) ? 0 : 0;
      var base = highlandStone(x, z, 11);
      var through = (i % 4 === 0);
      place(site, x, z, g + 1, base, write, false);
      place(site, side[0], side[1], g + 1, highlandStone(side[0], side[1], 12), write, false);
      var upperWide = through || half;
      var uy = g + 2;
      if (half) {
        place(site, x, z, uy, highlandStone(x, z, 13), write, false);
        var copeH = (i % 5 === 0) ? 0 : 1;
        if (copeH) place(site, x, z, g + 3, (i % 2) ? STONE : COBBLE, write, false);
      } else {
        place(site, x, z, uy, highlandStone(x, z, 13), write, false);
        if (upperWide) place(site, side[0], side[1], uy, STONE, write, false);
        var miss = (i % 5 === 0) || (i % 6 === 0);
        if (!miss) {
          var cope = (i % 2) ? STONE : COBBLE;
          if (i % 6 === 3) cope = MOSS;
          place(site, x, z, g + 3 + headVar, cope, write, false);
        } else if (i % 5 === 0) {
          place(site, x, z, g + 3, MOSS, write, false);
        }
      }
      if (i % 9 === 4) {
        var fx = x + 1, fz = z - 1;
        if (clearCol(fx, fz, false)) {
          var fg = groundY(fx, fz);
          place(site, fx, fz, fg + 1, COBBLE, write, false);
        }
      }
      site.counts.dyke = (site.counts.dyke || 0) + 1;
      U.dykeColumns++;
    }
  }
  function gatePier(site, x, z, write) {
    if (!clearCol(x, z, false)) return;
    var g = groundY(x, z);
    place(site, x, z, g + 1, STONE, write, false);
    place(site, x, z, g + 2, COBBLE, write, false);
    place(site, x, z, g + 3, STONE, write, false);
    place(site, x, z, g + 4, COBBLE, write, false);
    U.gatePiers++;
  }

  function stampEnclosure(site, cx, cz, rad, write) {
    var steps = Math.round(rad * 8);
    for (var i = 0; i < steps; i++) {
      var ang = (i / steps) * Math.PI * 2;
      var wob = Math.round(Math.sin(ang * 3 + site.index) * 1.2);
      var rr = rad + wob;
      var x = Math.round(cx + Math.cos(ang) * rr);
      var z = Math.round(cz + Math.sin(ang) * rr);
      if (ang > 1.2 && ang < 1.7) continue; /* entrance gap */
      if (hsh(x, z, 21) < 0.12) continue; /* ruined gap */
      if (!clearCol(x, z, false)) continue;
      var g = groundY(x, z);
      var h = hsh(x, z, 22) < 0.28 ? 1 : 2;
      if (hsh(x, z, 23) < 0.08) h = 0;
      for (var dy = 1; dy <= h; dy++) place(site, x, z, g + dy, highlandStone(x, z, 24 + dy), write, false);
      if (h >= 2 && hsh(x, z, 25) < 0.35) place(site, x, z, g + 3, hsh(x, z, 26) < 0.5 ? MOSS : STONE, write, false);
      var ix = Math.round(cx + Math.cos(ang) * (rr - 1));
      var iz = Math.round(cz + Math.sin(ang) * (rr - 1));
      if ((ix !== x || iz !== z) && clearCol(ix, iz, false) && h >= 1) place(site, ix, iz, groundY(ix, iz) + 1, highlandStone(ix, iz, 27), write, false);
      site.counts.enclosure = (site.counts.enclosure || 0) + 1;
      U.enclosureColumns++;
    }
  }

  function stampClawdd(site, pts, write) {
    for (var n = 0; n < pts.length; n++) {
      var x = pts[n][0], z = pts[n][1], i = pts[n][2];
      var sx = x, sz = z + 1;
      if (onRoad(x, z) || onRoad(sx, sz) || roadNear(x, z)) {
        if (n > 0) gatePier(site, pts[n - 1][0], pts[n - 1][1], write);
        continue;
      }
      if (!clearCol(x, z, false)) continue;
      var g = groundY(x, z);
      var faceA = clawddFace(x, z, 31);
      place(site, x, z, g + 1, faceA, write, false);
      if (clearCol(sx, sz, false)) {
        var core = (i % 5 === 2) ? DIRT : clawddFace(sx, sz, 32);
        if (i % 5 === 0) core = GRASS;
        place(site, sx, sz, groundY(sx, sz) + 1, core, write, false);
      }
      site.counts.clawdd = (site.counts.clawdd || 0) + 1;
      U.clawddColumns++;
    }
  }

  function stampSlateFence(site, pts, write) {
    for (var n = 0; n < pts.length; n++) {
      var x = pts[n][0], z = pts[n][1], i = pts[n][2];
      if (i % 3 === 2 && hsh(x, z, 41) < 0.55) continue;
      var wob = (Math.floor(i / 4) % 2) ? 1 : 0;
      var zz = z + wob;
      if (!clearCol(x, zz, false) || onRoad(x, zz)) continue;
      var g = groundY(x, zz);
      var h = (i % 2 === 0) ? 2 : 1;
      if (hsh(x, zz, 42) < 0.25) h = 3 - h;
      var b = (i % 3 === 0) ? DARKSTONE : SLATE;
      if (i % 5 === 1) b = DARKSTONE;
      for (var dy = 1; dy <= h; dy++) place(site, x, zz, g + dy, dy === h && hsh(x, zz, 43) < 0.2 ? MOSS : b, write, false);
      site.counts.slate = (site.counts.slate || 0) + 1;
      U.slateFenceColumns++;
    }
  }

  function stampHafod(site, ox, oz, write) {
    /* 10 x 6, long axis x, walls 2 thick on long sides */
    for (var x = 0; x < 10; x++) {
      for (var z = 0; z < 6; z++) {
        var wx = ox + x, wz = oz + z;
        var edgeLong = (z <= 1 || z >= 4);
        var edgeShort = (x === 0 || x === 9);
        var wall = edgeLong || edgeShort;
        var door = (z === 0 && x === 3) || (z === 5 && x === 6) || (z === 1 && x === 3) || (z === 4 && x === 6);
        if (!wall) continue;
        if (!clearCol(wx, wz, false)) continue;
        var g = groundY(wx, wz);
        if (door) {
          if (write) { put(wx, g + 1, wz, AIR); put(wx, g + 2, wz, AIR); }
          markStone(site, wx, wz);
          if (z === 0 || z === 5) place(site, wx, wz, g + 3, SLATE, write, false);
          continue;
        }
        var h = (x % 6 === 0) ? 1 : 2;
        for (var dy = 1; dy <= h; dy++) {
          place(site, wx, wz, g + dy, hafodStone(wx, wz, 51 + dy), write, false);
          U.hafodBlocks++;
        }
      }
    }
    /* low roof ridge 1 above wall head */
    for (var rx = 0; rx < 10; rx++) {
      for (var rz = 1; rz <= 4; rz++) {
        var x2 = ox + rx, z2 = oz + rz;
        if (!clearCol(x2, z2, false)) continue;
        var g2 = groundY(x2, z2);
        var roof = hsh(x2, z2, 55) < 0.60 ? DARKCOBBLE : (hsh(x2, z2, 56) < 0.5 ? HEATHER : GRASS);
        place(site, x2, z2, g2 + 3, roof, write, false);
        U.hafodBlocks++;
      }
    }
    site.counts.hafod = (site.counts.hafod || 0) + 1;
  }

  function stampLace(site, pts, write) {
    for (var n = 0; n < pts.length; n++) {
      var x = pts[n][0], z = pts[n][1], i = pts[n][2];
      if (onRoad(x, z) || roadNear(x, z)) {
        if (n > 0) gatePier(site, pts[n - 1][0], pts[n - 1][1], write);
        continue;
      }
      if (!clearCol(x, z, false)) continue;
      var g = groundY(x, z);
      place(site, x, z, g + 1, irishStone(x, z, 61), write, false);
      var gapEvery = 3 + (i % 3);
      var gap = (i % gapEvery === 0) && i > 0;
      if (!gap) {
        var top = (i % 3 === 0) ? (hsh(x, z, 62) < 0.5 ? STONE : WHITE) : irishStone(x, z, 63);
        place(site, x, z, g + 2, top, write, false);
        if (i % 4 === 1) place(site, x, z, g + 3, WHITE, write, false);
      }
      site.counts.lace = (site.counts.lace || 0) + 1;
      U.laceColumns++;
    }
  }

  function stampClochan(site, cx, cz, write) {
    var outer = 5;
    for (var dx = -outer - 1; dx <= outer + 1; dx++) {
      for (var dz = -outer - 1; dz <= outer + 1; dz++) {
        var x = cx + dx, z = cz + dz;
        var d = Math.hypot(dx, dz);
        if (d > outer + 0.35) continue;
        if (!clearCol(x, z, false)) continue;
        var g = groundY(x, z);
        var door = (dz >= 3 && Math.abs(dx) < 0.6);
        var ring = d >= 2.6;
        if (!ring) {
          /* hollow interior: clear plants only */
          markStone(site, x, z);
          clearSoftAbove(x, z, g + 1, g + 5, write);
          continue;
        }
        if (door) {
          markStone(site, x, z);
          if (write) { put(x, g + 1, z, AIR); put(x, g + 2, z, AIR); }
          place(site, x, z, g + 3, WHITE, write, false);
          continue;
        }
        /* corbel profile */
        var courseMax = 4;
        if (d < 3.4) courseMax = 3;
        if (d < 2.9) courseMax = 2;
        for (var dy = 1; dy <= 2; dy++) { place(site, x, z, g + dy, irishClo(x, z, dy), write, false); U.clochanBlocks++; }
        if (d >= 3.15) {
          var alt = ((Math.abs(dx) + Math.abs(dz)) % 2) === 0;
          if (alt || d >= 3.7) { place(site, x, z, g + 3, irishClo(x, z, 3), write, false); U.clochanBlocks++; }
        }
        if (d >= 3.6) { place(site, x, z, g + 4, irishClo(x, z, 4), write, false); U.clochanBlocks++; }
        if (d >= 4.3) { place(site, x, z, g + 5, hsh(x, z, 71) < 0.5 ? WHITE : MOSS, write, false); U.clochanBlocks++; }
      }
    }
    /* cap */
    if (clearCol(cx, cz, false)) {
      var gc = groundY(cx, cz);
      place(site, cx, cz, gc + 5, WHITE, write, false);
      place(site, cx, cz, gc + 6, MOSSBLOCK, write, false);
      U.clochanBlocks += 2;
    }
    site.counts.clochan = (site.counts.clochan || 0) + 1;
  }
  function irishClo(x, z, s) { return mix3(x, z, s, WHITE, COBBLE, hsh(x, z, s + 8) < 0.5 ? MOSS : MOSSBLOCK, 0.65, 0.20); }

  /* ---------- burns and bridges ---------- */
  function carveBurn(site, cx, cz, alongX, write) {
    /* burn runs perpendicular to the bridge. If bridge runs along X, burn runs along Z. */
    var half = 9;
    for (var t = -half; t <= half; t++) {
      for (var w = -2; w <= 2; w++) {
        var x = alongX ? cx + w : cx + t;
        var z = alongX ? cz + t : cz + w;
        if (!clearCol(x, z, false) && !(column(x, z).water)) {
          if (!landOK(x, z)) continue;
          if (onRoad(x, z) || isLavaAt(x, z) || isMouth(x, z)) continue;
          if (SP && Math.hypot(x - SP[0], z - SP[1]) < 36) continue;
          var bad = false;
          for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < 26) bad = true;
          if (bad) continue;
        }
        if (!landOK(x, z)) continue;
        if (onRoad(x, z) || isLavaAt(x, z) || isMouth(x, z)) continue;
        var g = groundY(x, z);
        if (g < SEA) g = SEA + 2;
        var bed = Math.max(2, g - 2);
        markBridge(site, x, z);
        if (!write) continue;
        for (var y = bed + 1; y <= g + 1; y++) {
          var b = getv(x, y, z);
          if (b === LAVA) continue;
          if (Math.abs(w) <= 1) put(x, y, z, y <= bed + 1 ? WATER : AIR);
          else put(x, y, z, y === g ? (hsh(x, z, 80) < 0.5 ? COBBLE : GRAVEL) : AIR);
        }
        if (Math.abs(w) <= 1) put(x, bed, z, hsh(x, z, 81) < 0.6 ? COBBLE : GRAVEL);
        forgetCol(x, z);
      }
    }
    U.burns++;
  }

  function bridgeBlocked(x, z) {
    /* Bridges may cross a road, but the deck stays continuous and walkable. */
    if (!landOK(x, z)) return true;
    if (isLavaAt(x, z) || isMouth(x, z)) return true;
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < 36) return true;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < 26) return true;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < 14) return true;
    return false;
  }

  function stampClapper(site, cx, cz, alongX, write) {
    carveBurn(site, cx, cz, alongX, write);
    var bankA = groundY(alongX ? cx - 8 : cx, alongX ? cz : cz - 8);
    var bankB = groundY(alongX ? cx + 8 : cx, alongX ? cz : cz + 8);
    if (bankA < 1) bankA = SEA + 3;
    if (bankB < 1) bankB = SEA + 3;
    var base = Math.max(bankA, bankB);
    /* deck profile along bridge axis, 1-block steps */
    var prof = [];
    var coords = [];
    for (var t = -8; t <= 8; t++) {
      var x = alongX ? cx + t : cx;
      var z = alongX ? cz : cz + t;
      coords.push([x, z, t]);
    }
    var rise = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0];
    /* smoother: banks at ground, deck +1 over water */
    var deckTop = base + 1;
    var prev = null;
    var walk = [];
    for (var i = 0; i < coords.length; i++) {
      var t = coords[i][2];
      var x = coords[i][0], z = coords[i][1];
      var target;
      var g = groundY(x, z);
      if (Math.abs(t) >= 7) target = Math.max(g, base);
      else if (Math.abs(t) === 6) target = Math.max(g, base) + (deckTop - Math.max(g, base) > 1 ? 1 : 0);
      else target = deckTop;
      if (Math.abs(t) >= 6) {
        var bank = Math.max(g, SEA + 2);
        if (Math.abs(t) >= 7) target = bank;
        else target = bank + 1 <= deckTop ? Math.min(deckTop, bank + 1) : deckTop;
      }
      if (prev !== null) {
        if (target > prev + 1) target = prev + 1;
        if (target < prev - 1) target = prev - 1;
      }
      prev = target;
      walk.push({ x: x, z: z, y: target, t: t });
      for (var w = -1; w <= 0; w++) {
        var px = alongX ? x : x + w;
        var pz = alongX ? z + w : z;
        if (bridgeBlocked(px, pz)) continue;
        markBridge(site, px, pz);
        if (!write) continue;
        clearSoftAbove(px, pz, target, target + 4, true);
        put(px, target, pz, deckStone(px, pz, 90));
        /* keep headroom */
        for (var hy = target + 1; hy <= target + 3; hy++) {
          var hb = getv(px, hy, pz);
          if (hb && hb !== WATER) put(px, hy, pz, AIR);
        }
      }
      /* piers under deck in the burn, every span */
      if (Math.abs(t) <= 4 && (t === -3 || t === 0 || t === 3)) {
        for (var pw = -1; pw <= 0; pw++) {
          var qx = alongX ? x : x + pw;
          var qz = alongX ? z + pw : z;
          if (bridgeBlocked(qx, qz)) continue;
          var bed = target - 3;
          if (write) {
            for (var yy = Math.max(2, bed); yy < target; yy++) put(qx, yy, qz, pierStone(qx, qz, 91));
          }
          markBridge(site, qx, qz);
        }
      }
      /* low parapet on long clapper, broken */
      if (Math.abs(t) <= 5 && (t % 2 === 0)) {
        var ex1 = alongX ? x : x - 2;
        var ez1 = alongX ? z - 2 : z;
        var ex2 = alongX ? x : x + 1;
        var ez2 = alongX ? z + 1 : z;
        if (!bridgeBlocked(ex1, ez1) && !onRoad(ex1, ez1)) { markBridge(site, ex1, ez1); if (write) put(ex1, target + 1, ez1, hsh(ex1, ez1, 92) < 0.7 ? COBBLE : MOSS); }
        if (!bridgeBlocked(ex2, ez2) && !onRoad(ex2, ez2)) { markBridge(site, ex2, ez2); if (write) put(ex2, target + 1, ez2, hsh(ex2, ez2, 93) < 0.7 ? STONE : COBBLE); }
      }
    }
    site.walks.push(walk);
    site.counts.clapper = (site.counts.clapper || 0) + 1;
    U.clapperBridges++;
  }

  function stampPackhorse(site, cx, cz, alongX, write) {
    carveBurn(site, cx, cz, alongX, write);
    var b1 = groundY(alongX ? cx - 9 : cx, alongX ? cz : cz - 9);
    var b2 = groundY(alongX ? cx + 9 : cx, alongX ? cz : cz + 9);
    if (b1 < 1) b1 = SEA + 3;
    if (b2 < 1) b2 = SEA + 3;
    var base = Math.max(b1, b2);
    var crown = base + 2;
    var walk = [];
    var prev = null;
    for (var t = -9; t <= 9; t++) {
      var x = alongX ? cx + t : cx;
      var z = alongX ? cz : cz + t;
      var at = Math.abs(t);
      var target;
      if (at >= 8) target = base;
      else if (at >= 6) target = base + 1;
      else target = crown;
      if (prev !== null) {
        if (target > prev + 1) target = prev + 1;
        if (target < prev - 1) target = prev - 1;
      }
      prev = target;
      walk.push({ x: x, z: z, y: target, t: t });
      /* width 3: parapet, path, parapet. path is centre w=0 */
      for (var w = -1; w <= 1; w++) {
        var px = alongX ? x : x + w;
        var pz = alongX ? z + w : z;
        if (bridgeBlocked(px, pz)) continue;
        markBridge(site, px, pz);
        if (write) {
          put(px, target, pz, w === 0 ? deckStone(px, pz, 94) : bridgeBody(px, pz, 95));
          for (var hy = target + 1; hy <= target + 3; hy++) {
            var hb = getv(px, hy, pz);
            if (hb && hb !== WATER && w === 0) put(px, hy, pz, AIR);
          }
        }
        /* parapets on edges, broken */
        if (w !== 0 && at <= 6 && (t % 3 !== 0) && !onRoad(px, pz)) {
          if (write) put(px, target + 1, pz, (t % 2) ? COBBLE : STONE);
        }
      }
      /* stepped arch ring and abutments under the deck, opening over the burn */
      if (at <= 5) {
        for (var aw = -1; aw <= 1; aw++) {
          var ax = alongX ? x : x + aw;
          var az = alongX ? z + aw : z;
          if (bridgeBlocked(ax, az)) continue;
          var under = target - 1;
          if (at >= 4) {
            if (write) for (var yy = Math.max(2, target - 4); yy <= under; yy++) put(ax, yy, az, bridgeBody(ax, az, 96));
          } else if (at === 3) {
            if (write) put(ax, under, az, (aw === 0 ? BRICK : DARKBRICK));
            if (write) for (var y2 = Math.max(2, target - 4); y2 < under; y2++) if (Math.abs(aw) === 1) put(ax, y2, az, bridgeBody(ax, az, 97));
          } else {
            if (write) put(ax, under, az, aw === 0 ? BRICK : bridgeBody(ax, az, 98));
          }
          markBridge(site, ax, az);
        }
      } else if (at <= 7) {
        /* abutment footings */
        for (var fw = -1; fw <= 1; fw++) {
          var fx = alongX ? x : x + fw;
          var fz = alongX ? z + fw : z;
          if (bridgeBlocked(fx, fz)) continue;
          if (write) for (var fy = Math.max(2, target - 3); fy < target; fy++) put(fx, fy, fz, bridgeBody(fx, fz, 99));
          markBridge(site, fx, fz);
        }
      }
    }
    site.walks.push(walk);
    site.counts.packhorse = (site.counts.packhorse || 0) + 1;
    U.packhorseBridges++;
  }

  function planSite(site) {
    if (site.planned) return;
    site.stone = {}; site.bridgeCols = {}; site.walks = []; site.counts = {};
    buildSite(site, false);
    site.planned = 1;
    pickView(site);
  }

  function buildSite(site, write) {
    var cx = site.x, cz = site.z;
    var style = site.style;
    if (style === 'highland') {
      stampDyke(site, wallLine(cx - 28, cz - 16, 34, 1, 0, site.index + 1), write, false);
      stampDyke(site, wallLine(cx - 26, cz - 4, 30, 1, 0, site.index + 2), write, true);
      stampDyke(site, wallLine(cx - 22, cz + 8, 28, 1, 0, site.index + 3), write, false);
      stampDyke(site, wallLine(cx - 18, cz - 20, 26, 0, 1, site.index + 4), write, false);
      stampDyke(site, wallLine(cx + 16, cz - 18, 24, 0, 1, site.index + 5), write, true);
      stampDyke(site, wallLine(cx - 30, cz - 28, 40, 1, 0, site.index + 6), write, false);
      stampDyke(site, wallLine(cx - 30, cz + 16, 36, 1, 0, site.index + 7), write, true);
      stampDyke(site, wallLine(cx + 4, cz - 28, 30, 0, 1, site.index + 8), write, false);
      stampDyke(site, wallLine(cx - 32, cz - 8, 28, 0, 1, site.index + 9), write, false);
      stampEnclosure(site, cx - 6, cz - 10, 7, write);
      stampEnclosure(site, cx + 10, cz + 2, 6, write);
      stampDyke(site, wallLine(cx - 36, cz + 6, 34, 0, 1, site.index + 13), write, false);
      stampDyke(site, wallLine(cx - 10, cz - 36, 40, 1, 0, site.index + 14), write, true);
      stampEnclosure(site, cx + 8, cz - 22, 5, write);
      stampDyke(site, wallLine(cx - 34, cz - 34, 46, 1, 0, site.index + 10), write, false);
      stampDyke(site, wallLine(cx - 34, cz + 20, 42, 1, 0, site.index + 11), write, true);
      stampDyke(site, wallLine(cx + 22, cz - 30, 32, 0, 1, site.index + 12), write, false);
    } else if (style === 'snowdonia') {
      stampClawdd(site, wallLine(cx - 28, cz - 14, 36, 1, 0, 11), write);
      stampClawdd(site, wallLine(cx - 24, cz - 2, 32, 1, 0, 12), write);
      stampClawdd(site, wallLine(cx - 20, cz + 10, 28, 1, 0, 13), write);
      stampClawdd(site, wallLine(cx - 16, cz - 18, 22, 0, 1, 14), write);
      stampClawdd(site, wallLine(cx - 30, cz - 26, 40, 1, 0, 17), write);
      stampClawdd(site, wallLine(cx - 28, cz + 16, 36, 1, 0, 18), write);
      stampClawdd(site, wallLine(cx + 6, cz - 26, 28, 0, 1, 19), write);
      stampSlateFence(site, wallLine(cx + 8, cz - 20, 28, 0, 1, 15), write);
      stampSlateFence(site, wallLine(cx + 18, cz - 16, 24, 0, 1, 16), write);
      stampHafod(site, cx - 8, cz - 8, write);
      stampHafod(site, cx + 2, cz + 6, write);
      stampClawdd(site, wallLine(cx - 34, cz - 34, 46, 1, 0, 31), write);
      stampClawdd(site, wallLine(cx - 32, cz + 20, 42, 1, 0, 32), write);
      stampClawdd(site, wallLine(cx - 34, cz - 8, 30, 0, 1, 33), write);
      stampSlateFence(site, wallLine(cx + 26, cz - 22, 30, 0, 1, 34), write);
      stampHafod(site, cx - 20, cz + 4, write);
      stampClawdd(site, wallLine(cx - 36, cz + 6, 32, 0, 1, 41), write);
      stampClawdd(site, wallLine(cx - 8, cz - 36, 40, 1, 0, 42), write);
      stampSlateFence(site, wallLine(cx - 4, cz + 14, 28, 1, 0, 43), write);
      stampHafod(site, cx + 12, cz - 16, write);
      stampClawdd(site, wallLine(cx - 20, cz + 18, 36, 1, 0, 51), write);
      stampClawdd(site, wallLine(cx + 10, cz - 8, 26, 0, 1, 52), write);
      stampSlateFence(site, wallLine(cx - 24, cz - 10, 30, 1, 0, 53), write);
      stampHafod(site, cx - 18, cz - 20, write);
      stampClawdd(site, wallLine(cx + 14, cz + 8, 28, 1, 0, 57), write);
      stampSlateFence(site, wallLine(cx - 30, cz + 12, 26, 0, 1, 58), write);
    } else if (style === 'irish') {
      stampLace(site, wallLine(cx - 28, cz - 16, 36, 1, 0, 21), write);
      stampLace(site, wallLine(cx - 26, cz - 4, 32, 1, 0, 22), write);
      stampLace(site, wallLine(cx - 22, cz + 8, 30, 1, 0, 23), write);
      stampLace(site, wallLine(cx - 18, cz - 20, 26, 0, 1, 24), write);
      stampLace(site, wallLine(cx + 18, cz - 18, 24, 0, 1, 25), write);
      stampLace(site, wallLine(cx - 30, cz - 28, 40, 1, 0, 26), write);
      stampLace(site, wallLine(cx - 28, cz + 16, 36, 1, 0, 27), write);
      stampLace(site, wallLine(cx + 2, cz - 28, 30, 0, 1, 28), write);
      stampClochan(site, cx - 8, cz - 10, write);
      stampClochan(site, cx + 8, cz + 4, write);
      stampClochan(site, cx - 16, cz + 2, write);
      stampLace(site, wallLine(cx - 36, cz + 4, 32, 0, 1, 44), write);
      stampLace(site, wallLine(cx - 6, cz - 36, 40, 1, 0, 45), write);
      stampClochan(site, cx + 14, cz - 18, write);
      stampLace(site, wallLine(cx - 12, cz + 14, 28, 1, 0, 54), write);
      stampLace(site, wallLine(cx - 34, cz - 34, 46, 1, 0, 29), write);
      stampLace(site, wallLine(cx - 32, cz + 20, 42, 1, 0, 30), write);
      stampLace(site, wallLine(cx - 34, cz - 6, 28, 0, 1, 36), write);
    } else {
      stampDyke(site, wallLine(cx - 24, cz - 14, 28, 1, 0, 31), write, false);
      stampDyke(site, wallLine(cx - 20, cz + 12, 24, 1, 0, 32), write, true);
      stampDyke(site, wallLine(cx - 30, cz - 26, 42, 1, 0, 33), write, false);
      stampDyke(site, wallLine(cx - 28, cz + 2, 36, 1, 0, 34), write, true);
      stampDyke(site, wallLine(cx - 8, cz - 26, 28, 0, 1, 35), write, false);
      stampEnclosure(site, cx + 12, cz - 8, 6, write);
      stampDyke(site, wallLine(cx - 36, cz + 6, 32, 0, 1, 46), write, false);
      stampDyke(site, wallLine(cx - 8, cz - 36, 40, 1, 0, 47), write, true);
      stampEnclosure(site, cx - 14, cz - 6, 5, write);
      stampDyke(site, wallLine(cx - 16, cz + 8, 30, 1, 0, 55), write, false);
      stampDyke(site, wallLine(cx + 6, cz - 10, 22, 0, 1, 56), write, true);
      stampDyke(site, wallLine(cx - 26, cz - 6, 24, 1, 0, 59), write, false);
      stampDyke(site, wallLine(cx - 34, cz - 34, 46, 1, 0, 37), write, false);
      stampDyke(site, wallLine(cx - 32, cz + 18, 40, 1, 0, 38), write, true);
      stampDyke(site, wallLine(cx + 24, cz - 28, 30, 0, 1, 39), write, false);
    }
    /* bridge offset south of the field walls */
    var bx = cx, bz = cz + 26;
    var alongX = true;
    if (site.bridge === 'packhorse') stampPackhorse(site, bx, bz, alongX, write);
    else stampClapper(site, bx, bz, alongX, write);
    if (style === 'bridge') {
      if (site.bridge === 'packhorse') stampClapper(site, cx - 22, cz + 26, false, write);
      else stampPackhorse(site, cx + 22, cz + 24, false, write);
    }
  }

  function solidStand(x, z) {
    var c = column(x, z);
    if (c.top < 1 || c.water) return false;
    var above = getv(x, c.top + 1, z);
    var above2 = getv(x, c.top + 2, z);
    if (above && above !== WATER) return false;
    if (above2 && above2 !== WATER) return false;
    return true;
  }
  function pickView(site) {
    var best = null;
    for (var r = 6; r <= 20 && !best; r++) {
      for (var a = 0; a < 16; a++) {
        var ang = a / 16 * Math.PI * 2;
        var x = Math.round(site.x + Math.cos(ang) * r);
        var z = Math.round(site.z + Math.sin(ang) * r);
        if (site.bridgeCols[key(x, z)]) continue;
        if (!landOK(x, z)) continue;
        if (onRoad(x, z)) continue;
        if (!solidStand(x, z)) continue;
        best = { x: x, z: z, y: groundY(x, z) + 1 };
        break;
      }
    }
    if (!best) best = { x: site.x, z: site.z - 8, y: Math.max(2, groundY(site.x, site.z - 8) + 1) };
    site.view = best;
  }

  function stampSite(i, write) {
    var site = SITES[i];
    if (!site || site.stamped) return 0;
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var before = modified;
    site.stone = {}; site.bridgeCols = {}; site.walks = []; site.counts = {};
    buildSite(site, write);
    site.planned = 1;
    COLC = new Map();
    pickView(site);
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
    U.anchors = SITES.map(function (s, i) {
      return { index: i, name: s.name, style: s.style, bridge: s.bridge, x: s.x, z: s.z, region: s.region, stamped: s.stamped, saved: s.saved, stampMs: s.stampMs, blocks: s.blocks, view: s.view };
    });
    U.points = SITES.map(function (s, i) { return { kind: 'celtic_stonework', name: s.name, index: i, x: s.x, z: s.z }; });
    var ms = null, mc = null, mt = null, mr = 0;
    var road = 0, lava = 0, mouth = 0, ice = 0, ocean = 0;
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      if (!s.planned) continue;
      for (var k in s.stone) {
        var p = k.split(','), x = +p[0], z = +p[1];
        if (SP) { var ds = Math.hypot(x - SP[0], z - SP[1]); if (ms === null || ds < ms) ms = ds; }
        for (var c = 0; c < CS.length; c++) { var dc = Math.hypot(x - CS[c][0], z - CS[c][1]); if (mc === null || dc < mc) mc = dc; }
        for (var t = 0; t < ST.length; t++) { var dt = Math.hypot(x - ST[t][0], z - ST[t][1]); if (mt === null || dt < mt) mt = dt; }
        if (DISC) {
          var rr = Math.hypot(x - CTR[0], z - CTR[1]);
          if (rr > mr) mr = rr;
          var reg = regionAt(x, z);
          if (reg === 'ice_wall' || reg === 'outer_realms' || reg === 'space' || rr >= ICE - 8) ice++;
          if (reg === 'ocean') ocean++;
        }
        if (onRoad(x, z) && !s.bridgeCols[k]) road++;
        if (isLavaAt(x, z)) lava++;
        if (isMouth(x, z)) mouth++;
      }
    }
    U.minSpawnDist = ms === null ? null : +ms.toFixed(1);
    U.minCastleClearance = mc === null ? null : +mc.toFixed(1);
    U.minSettlementDist = mt === null ? null : +mt.toFixed(1);
    U.maxRadius = +mr.toFixed(1);
    U.roadCells = road; U.lavaCells = lava; U.caveMouthCells = mouth; U.iceWallCells = ice; U.oceanColumns = ocean;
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
      if (Math.hypot(p[0] - s.x, p[1] - s.z) <= PROX) stampSite(i, !s.saved);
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
    if (s && !s.planned) planSite(s);
    return s;
  }
  function isStonework(x, z) {
    try { for (var i = 0; i < SITES.length; i++) ensurePlanned(i); } catch (_) {}
    var k = key(x, z);
    for (var j = 0; j < SITES.length; j++) if (SITES[j].stone[k]) return true;
    return false;
  }
  function isBridge(x, z) {
    try { for (var i = 0; i < SITES.length; i++) ensurePlanned(i); } catch (_) {}
    var k = key(x, z);
    for (var j = 0; j < SITES.length; j++) if (SITES[j].bridgeCols[k]) return true;
    return false;
  }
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
      if (!s.view) pickView(s);
      var P = gv('P');
      var v = s.view;
      if (P && v) {
        P.x = v.x + 0.5; P.z = v.z + 0.5; P.y = v.y;
        P.yaw = Math.atan2(-(s.x - v.x), -(s.z - v.z)); P.pitch = -0.15;
        try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      }
      return { index: i, name: s.name, site: { x: s.x, z: s.z }, viewer: P ? { x: P.x, y: P.y, z: P.z } : v };
    } catch (e) { ERR('teleport', e); return null; }
  }
  function walksOf(i) { var s = ensurePlanned(i); return s ? s.walks : []; }

  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    try { return JSON.parse(JSON.stringify(o)); } catch (_) { return o; }
  };
  U.isStonework = isStonework;
  U.isBridge = isBridge;
  U.teleportTo = teleportTo;
  U.stampAllForTest = stampAllForTest;
  U.walksOf = walksOf;
  U.disable = function () { U.liveDisabled = 1; U.enabled = 0; };
  U.enable = function () { U.liveDisabled = 0; U.enabled = 1; tick(); };
  U.tick = tick;

  try { WIN.setTimeout(tick, 1800); } catch (_) {}
  try { WIN.setInterval(tick, 5000); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
