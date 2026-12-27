
/* GLX-LOCH-CRANNOG-BLOCKS-376: Highland Loch Crannog Island Village built from REAL 1x1x1 Glencraft world blocks.
   Authentic ancient Scottish Iron-Age crannog settlement standing out over calm Highland loch water:
   - Shallow loch basin at sea level with mossy stone and cobble banks (carved where the chosen Scots pine spot is dry land)
   - Large circular central crannog deck on thick oak and Scots pine log pilings driven into the loch bed, cobble rubble caissons at the waterline
   - Two satellite crannog islets linked to the main deck by short timber walkways on rooted pilings
   - Walkable stepped timber-and-stone causeway from the dry Highland shore, stone abutment piers, log rail posts with warm glowrock lantern caps
   - Timber palisade around the main deck with a defensive gate archway facing the causeway
   - Four hollow Iron-Age roundhouses: grand Chieftain roundhouse plus clan roundhouses, dry-stone and timber-post walls,
     stepped conical turf, heather and slate roofs with a smoke-vent oculus, arched timber doorways, sunken stone hearth rings with glowing embers,
     sleeping benches, roof-support ring posts, storage alcoves and carved standing markers
   - Stepping-down wooden boat jetty with mooring posts, glowrock beacon post and two solid-block wooden curragh boats moored alongside
   Lazy proximity stamping: the site is located once the world is ready, 0 blocks written until the player is within 132 blocks
   or teleportTo() is called. Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noLochCrannog376=1, window.__noLochCrannog376, localStorage.glen_nolochcrannog376 === '1'. */
(function glxLochCrannogBlocks376(WIN) {
  'use strict';
  if (!WIN || WIN.__lochCrannog376) return;

  var U = WIN.__lochCrannog376 = {
    ver: 'loch-crannog-blocks-376', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, pilingBlocks: 0, deckBlocks: 0, causewayCells: 0, roundhouseBlocks: 0, roofBlocks: 0, palisadeBlocks: 0,
    jettyBlocks: 0, boatBlocks: 0, glowBlocks: 0, waterCells: 0, carvedCells: 0, roundhouses: 0, satellites: 0,
    stamped: 0, outsideCells: 0, chunksDirtied: 0,
    drawCalls: 0, lights: 0, rafLoops: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, seaY: null, deckY: null, bedY: null, topY: null,
    mapMode: '', placementMode: '', region: '', facing: '', shoreTop: null, carvedLoch: 0,
    roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 132, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noLochCrannog376) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noLochCrannog376=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nolochcrannog376') === '1') return true; } catch (_) {}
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
  var GRASS = 1, DIRT = 2, STONE = 3, HEATH = 4, WATER = 5, SAND = 6, PEAT = 7, LOG = 8, PLANK = 10, COBBLE = 12;
  var SBRICK = 28, MBRICK = 29, PINE = 135, YEW = 143, MOSS = 144, SLATE = 152, GRAVEL = 202, MAGMA = 208, GLOW = 209;
  var PPLANK = 229, YPLANK = 234, MOSSB = 401;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    GRASS = 1; DIRT = 2; STONE = 3; HEATH = 4; WATER = T.WATER !== undefined ? T.WATER : 5; SAND = 6; PEAT = 7;
    LOG = 8; PLANK = 10; COBBLE = 12; SBRICK = 28; MBRICK = 29; PINE = 135; YEW = 143; MOSS = 144; SLATE = 152;
    GRAVEL = 202; MAGMA = 208; GLOW = 209; PPLANK = 229; YPLANK = 234; MOSSB = 401;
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
    return 0;
  }
  function isWaterCol(x, z) {
    var t = naturalTop(x, z);
    if (t < SEA && getv(x, SEA, z) === WATER) return true;
    return false;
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
    try { var P0 = gv('P'); if (P0) return [P0.x, P0.z]; } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava'], ['__outerRealms371', 'isMonolith'],
      ['__ukRoads368', 'isOnTrail'], ['__highlandGlens363', 'isRiver']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }
  function regionAt(x, z) { try { return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) { return ''; } }

  var CS = [], SP = null;
  var FOOTX = 42, ZMIN = -50, ZMAX = 62;   /* local footprint: x -42..42, z -50 (open loch) .. 62 (shore) */
  function l2wSite(cx, cz, face, lx, lz) {
    if (face === 'n') return [cx + lx, cz + lz];
    if (face === 's') return [cx - lx, cz - lz];
    if (face === 'e') return [cx - lz, cz + lx];
    return [cx + lz, cz - lx];
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i].x, cz - CS[i].z); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function insideStoredFoot(cx, cz, face) {
    if (U.mapMode === 'disc') return true;
    var corners = [[-FOOTX - 2, ZMIN - 2], [FOOTX + 2, ZMIN - 2], [-FOOTX - 2, ZMAX + 2], [FOOTX + 2, ZMAX + 2]];
    for (var i = 0; i < 4; i++) {
      var w = l2wSite(cx, cz, face, corners[i][0], corners[i][1]);
      if (!inStored(w[0], w[1])) return false;
    }
    return true;
  }
  function siteEval(cx, cz, face) {
    /* returns null if blocked, else {score, water, shore} */
    var busy = 0, water = 0, lava = 0, cols = 0, shoreDry = 0, shoreN = 0, shoreTops = [], lochTops = [];
    for (var a = -FOOTX; a <= FOOTX; a += 4) for (var b = ZMIN; b <= ZMAX; b += 4) {
      var w = l2wSite(cx, cz, face, a, b), x = w[0], z = w[1];
      if (onRoad(x, z) || packBusy(x, z)) busy++;
      var t = naturalTop(x, z);
      if (getv(x, t, z) === (T.LAVA !== undefined ? T.LAVA : 52)) lava++;
      cols++;
      var wet = isWaterCol(x, z);
      if (wet) water++;
      if (b >= 48) { shoreN++; if (!wet && t >= SEA) { shoreDry++; shoreTops.push(t); } }
      if (b <= 30 && b >= -40 && Math.abs(a) <= 34) lochTops.push(t);
    }
    if (busy || lava) return null;
    shoreTops.sort(function (p, q) { return p - q; });
    lochTops.sort(function (p, q) { return p - q; });
    var shoreMed = shoreTops.length ? shoreTops[Math.floor(shoreTops.length / 2)] : SEA + 2;
    var lochMed = lochTops.length ? lochTops[Math.floor(lochTops.length / 2)] : SEA;
    var shoreRough = shoreTops.length ? shoreTops[shoreTops.length - 1] - shoreTops[0] : 0;
    var waterFrac = water / Math.max(1, cols);
    var dryFrac = shoreDry / Math.max(1, shoreN);
    var score = -waterFrac * 60 - dryFrac * 30 + Math.max(0, shoreMed - (SEA + 6)) * 2 + shoreRough * 1.5 + Math.max(0, lochMed - (SEA + 10)) * 1.0;
    return { score: score, waterFrac: waterFrac, dryFrac: dryFrac, shoreMed: shoreMed };
  }

  var FACE = 'n';
  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var bases = [];
    if (discOn()) {
      U.mapMode = 'disc';
      var c = discCenter(), s = discScale();
      /* Scots pine Highlands of the disc map sit around local (10, -700) */
      for (var lx = -230; lx <= 250; lx += 14) for (var lz = -930; lz <= -520; lz += 14) {
        var wx = Math.round(c[0] + lx * s), wz = Math.round(c[1] + lz * s);
        bases.push({ x: wx, z: wz });
      }
    } else {
      U.mapMode = 'fallback';
      for (var gx = 8; gx <= W - 9; gx += 8) for (var gz = 8; gz <= D - 9; gz += 8) bases.push({ x: gx, z: gz });
    }
    var faces = ['n', 'e', 's', 'w'];
    var best = null, bestScore = Infinity;
    for (var i = 0; i < bases.length; i++) {
      var bx = bases[i].x, bz = bases[i].z;
      if (spawnDist(bx, bz) < 40 + 64) continue;
      if (clearOfCastles(bx, bz) < 36 + 64) continue;
      if (U.mapMode === 'disc') {
        var rg = regionAt(bx, bz);
        if (rg !== 'scots_pine' && rg !== 'ocean') continue;
        if (rg === 'ocean') {
          /* coastal water only counts when it lies beside the Scots pine Highlands */
          var near = false;
          for (var q = 0; q < 8 && !near; q++) {
            var ang = q * Math.PI / 4;
            if (regionAt(Math.round(bx + Math.cos(ang) * 60), Math.round(bz + Math.sin(ang) * 60)) === 'scots_pine') near = true;
          }
          if (!near) continue;
        }
      }
      for (var f = 0; f < 4; f++) {
        var face = faces[f];
        if (!insideStoredFoot(bx, bz, face)) continue;
        var ev = siteEval(bx, bz, face);
        if (!ev) continue;
        var sc = ev.score + f * 0.01;
        if (sc < bestScore) { bestScore = sc; best = { x: bx, z: bz, face: face, ev: ev }; }
      }
    }
    if (!best) {
      var fx = Math.round(W / 2), fz = Math.round(D / 2);
      best = { x: fx, z: fz, face: 'n', ev: null };
      U.placementMode = 'centre_relaxed';
    } else {
      U.placementMode = (best.ev && best.ev.waterFrac > 0.25 ? 'open_water_' : 'carved_loch_') + U.mapMode;
    }
    FACE = best.face;
    U.facing = FACE;
    U.region = U.mapMode === 'disc' ? regionAt(best.x, best.z) : 'fallback_highland';
    U.minSpawnDist = +spawnDist(best.x, best.z).toFixed(1);
    var cc = clearOfCastles(best.x, best.z);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return [best.x, best.z];
  }
  function l2w(lx, lz) { return l2wSite(CX, CZ, FACE, lx, lz); }

  /* ---------- blueprint (local coords; y is relative to SEA) ---------- */
  var PLAN = new Map();
  var KIND = new Map();
  var TERR = new Map();     /* terrain columns: loch bed / banks / shore shelf */
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function solidP(x, y, z) { var v = PLAN.get(lk(x, y, z)); return v !== undefined && v !== 0; }
  function isStruct(x, y, z) { var k = lk(x, y, z); return PLAN.has(k) && KIND.get(k) !== 'air'; }

  var BED = -4;        /* loch bed block rel y (top of bed) */
  var DK = 2;          /* deck top block rel y (SEA + 2) */
  var MAIN_R = 15.4;
  var SATS = [
    { x: -27, z: 3, r: 7.6, house: { x: -28, z: 3, r: 4.6, dx: 1, dz: 0 } },
    { x: 26, z: -7, r: 7.2, house: { x: 27, z: -7, r: 4.4, dx: -1, dz: 0 } }
  ];
  var HOUSES = [
    { x: 0, z: -4, r: 7.2, wall: 5, rise: 1.0, dx: 0, dz: 1, big: 1, name: 'chieftain' },
    { x: -9, z: 8, r: 4.7, wall: 4, rise: 1.0, dx: 0.55, dz: -0.83, big: 0, name: 'clan_west' },
  ];
  var SHORE_TOP = SEA + 3;   /* world y of shore shelf top, set at placement */
  var SHORE_REL = 3;

  function deckMix(x, z, seed) {
    var h = hsh(x, z, seed || 11);
    if (h > 0.86) return YPLANK;
    if (h > 0.62) return PPLANK;
    if (h > 0.56) return LOG;
    return PLANK;
  }
  function underMix(x, z) { var h = hsh(x, z, 21); return h > 0.7 ? PINE : LOG; }

  /* deck masks */
  function inMain(x, z) { return Math.hypot(x, z) <= MAIN_R; }
  function satOf(x, z) { for (var i = 0; i < SATS.length; i++) if (Math.hypot(x - SATS[i].x, z - SATS[i].z) <= SATS[i].r) return i; return -1; }
  function onWalk(x, z) {
    /* west walkway */
    if (x >= -27 && x <= -14 && Math.abs(z - 3) <= 1) return 1;
    /* east walkway */
    if (x >= 14 && x <= 26 && Math.abs(z + 7) <= 1) return 2;
    return 0;
  }
  function onCauseway(x, z) { return z >= 14 && z <= 58 && Math.abs(x) <= 2; }
  function jettyTop(z) {
    if (z >= -24) return DK;
    if (z >= -30) return DK - 1;
    return DK - 1;
  }
  function onJetty(x, z) { return z <= -14 && z >= -35 && Math.abs(x) <= 1; }

  function buildDecks() {
    for (var x = -FOOTX; x <= FOOTX; x++) for (var z = ZMIN; z <= 20; z++) {
      var d = Math.hypot(x, z);
      var s = satOf(x, z), wk = onWalk(x, z);
      if (inMain(x, z) || s >= 0 || wk) {
        var rim = (inMain(x, z) && d > MAIN_R - 1.1) || (s >= 0 && Math.hypot(x - SATS[s].x, z - SATS[s].z) > SATS[s].r - 1.0);
        P(x, DK, z, rim ? ((x + z) % 3 === 0 ? PINE : LOG) : deckMix(x, z, 11), 'deck');
        P(x, DK - 1, z, rim ? LOG : underMix(x, z), 'deck');
      }
    }
  }

  function piling(x, z, topRel, kind) {
    var b = ((x + z) & 1) ? PINE : LOG;
    for (var y = BED; y <= topRel; y++) if (!solidP(x, y, z) || y < DK - 1) P(x, y, z, b, kind || 'piling');
  }
  function caisson(x, z) {
    var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < nb.length; i++) {
      var nx = x + nb[i][0], nz = z + nb[i][1];
      for (var y = -1; y <= 0; y++) {
        if (isStruct(nx, y, nz)) continue;
        var h = hsh(nx, nz, 31 + y);
        P(nx, y, nz, h > 0.72 ? MOSSB : (h > 0.4 ? COBBLE : STONE), 'caisson');
      }
      if (hsh(nx, nz, 37) > 0.55 && !isStruct(nx, BED + 1, nz)) P(nx, BED + 1, nz, COBBLE, 'caisson');
    }
  }
  function buildPilings() {
    for (var x = -FOOTX; x <= FOOTX; x++) for (var z = ZMIN; z <= 20; z++) {
      var d = Math.hypot(x, z);
      var s = satOf(x, z);
      var deck = inMain(x, z) || s >= 0 || onWalk(x, z);
      if (!deck) continue;
      var perim = (inMain(x, z) && d > MAIN_R - 1.1);
      if (s >= 0 && Math.hypot(x - SATS[s].x, z - SATS[s].z) > SATS[s].r - 1.0) perim = true;
      var grid = (((x % 3) + 3) % 3 === 0) && (((z % 3) + 3) % 3 === 0);
      var per = perim && (((x + z) % 2 + 2) % 2 === 0);
      if (grid || per) {
        piling(x, z, DK - 2, 'piling');
        if (per || hsh(x, z, 41) > 0.5) caisson(x, z);
      }
    }
  }

  /* ---------- causeway ---------- */
  var CAUSE = {};   /* z -> top rel */
  function buildCauseway() {
    var zShore = 57;
    var top = SHORE_REL;
    /* walk from shore end toward the deck, stepping down/up by at most 1 every 2 blocks */
    var tops = {};
    var cur = SHORE_REL;
    for (var z = zShore; z >= 14; z--) {
      tops[z] = cur;
      if (z <= 17) { tops[z] = DK; continue; }
    }
    /* recompute with spacing: change by 1 every 2 blocks until reaching DK, finish at DK by z 17 */
    cur = SHORE_REL;
    var since = 0;
    for (var z2 = zShore; z2 >= 14; z2--) {
      if (z2 <= 17) { tops[z2] = DK; continue; }
      tops[z2] = cur;
      if (cur !== DK) {
        since++;
        var remaining = z2 - 18;
        var need = Math.abs(cur - DK);
        if (since >= 2 || remaining <= need * 2) { cur += (cur > DK ? -1 : 1); since = 0; }
      }
    }
    for (var z3 = zShore; z3 >= 14; z3--) {
      var t = tops[z3];
      CAUSE[z3] = t;
      var stone = z3 >= 52;
      for (var x = -2; x <= 2; x++) {
        var edge = Math.abs(x) === 2;
        var b;
        if (stone) b = edge ? MBRICK : (((x + z3) % 4 === 0) ? MBRICK : COBBLE);
        else b = edge ? LOG : deckMix(x, z3, 13);
        P(x, t, z3, b, 'causeway');
        /* body: stone causeway solid; timber causeway has a log under-deck */
        if (stone) { for (var y = t - 1; y >= BED; y--) P(x, y, z3, y <= -1 ? (hsh(x, z3, 5) > 0.5 ? STONE : COBBLE) : COBBLE, 'causeway'); }
        else {
          P(x, t - 1, z3, edge ? PINE : underMix(x, z3), 'causeway');
        }
      }
      if (!stone) {
        /* cross beams and pilings */
        if (((z3 % 3) + 3) % 3 === 0) {
          for (var sx = -1; sx <= 1; sx += 2) {
            piling(sx * 2, z3, t - 2, 'piling');
            caisson(sx * 2, z3);
          }
          for (var bx = -1; bx <= 1; bx++) if (!solidP(bx, t - 2, z3)) P(bx, t - 2, z3, LOG, 'beam');
        }
        /* rail posts with glowrock lantern caps */
        if (((z3 % 4) + 4) % 4 === 1) {
          for (var rs = -1; rs <= 1; rs += 2) {
            var rx = rs * 2;
            P(rx, t + 1, z3, PINE, 'rail');
            P(rx, t + 2, z3, GLOW, 'lantern');
          }
        } else if (((z3 % 4) + 4) % 4 !== 0) {
          /* low rail between posts */
        }
      } else {
        /* stone abutment piers flank the shore end */
        if (z3 === 54 || z3 === 57) {
          for (var ps = -1; ps <= 1; ps += 2) {
            for (var py = BED; py <= t + 2; py++) P(ps * 3, py, z3, py === t + 2 ? MBRICK : (py > 0 ? COBBLE : STONE), 'pier');
            P(ps * 3, t + 3, z3, GLOW, 'lantern');
          }
        }
      }
    }
    /* shore shelf approach: extend stone paving onto the shore */
    for (var zs = 58; zs <= 61; zs++) {
      CAUSE[zs] = SHORE_REL;
      for (var xs = -3; xs <= 3; xs++) {
        P(xs, SHORE_REL, zs, (Math.abs(xs) === 3) ? MBRICK : (((xs + zs) % 3 === 0) ? COBBLE : GRAVEL), 'shore');
      }
    }
  }

  /* ---------- palisade ---------- */
  function buildPalisade() {
    var R = 14.3;
    for (var x = -17; x <= 17; x++) for (var z = -17; z <= 17; z++) {
      var d = Math.hypot(x, z);
      if (Math.abs(d - R) > 0.55) continue;
      /* gate facing causeway (+z) */
      if (z > 0 && Math.abs(x) <= 1) continue;
      /* openings where walkways leave */
      if (x < 0 && Math.abs(z - 3) <= 1) continue;
      if (x > 0 && Math.abs(z + 7) <= 1) continue;
      /* opening to jetty (-z) */
      if (z < 0 && Math.abs(x) <= 1) continue;
      var tall = ((x + z) % 2 + 2) % 2 === 0;
      for (var y = DK + 1; y <= DK + 3; y++) P(x, y, z, ((x * 3 + z) % 3 === 0) ? PINE : LOG, 'palisade');
      P(x, DK + 4, z, tall ? PINE : LOG, 'palisade');
      if (tall) P(x, DK + 5, z, YEW, 'palisade');
    }
    /* gate archway posts and lintel */
    for (var gs = -1; gs <= 1; gs += 2) {
      var gx = gs * 2;
      for (var gy = DK + 1; gy <= DK + 6; gy++) P(gx, gy, 14, gy >= DK + 5 ? PINE : LOG, 'gate');
      P(gx, DK + 7, gy0(), YEW, 'gate');
    }
    for (var lx = -2; lx <= 2; lx++) P(lx, DK + 5, 14, LOG, 'gate');
    for (var lx2 = -1; lx2 <= 1; lx2++) P(lx2, DK + 6, 14, PPLANK, 'gate');
    P(0, DK + 7, 14, GLOW, 'lantern');
    /* walkway side gates: tall posts flanking the openings */
    var sides = [[-14, 1], [-14, 5], [14, -9], [14, -5]];
    for (var si = 0; si < sides.length; si++) {
      var px = sides[si][0], pz = sides[si][1];
      if (!solidP(px, DK, pz)) continue;
      for (var yy = DK + 1; yy <= DK + 5; yy++) P(px, yy, pz, LOG, 'gate');
      P(px, DK + 6, pz, GLOW, 'lantern');
    }
  }
  function gy0() { return 14; }

  /* ---------- roundhouses ---------- */
  function wallBlock(x, y, z, base, wall) {
    var h = hsh(x * 2 + y, z * 2 - y, 51);
    var lvl = y - base;
    if (lvl <= 1) return h > 0.8 ? MBRICK : (h > 0.35 ? COBBLE : STONE);
    /* wattle and timber: vertical posts with woven panels */
    var post = ((x * 7 + z * 3) % 4 + 4) % 4 === 0;
    if (post) return h > 0.5 ? PINE : LOG;
    if (lvl === wall) return LOG;
    return h > 0.75 ? YPLANK : (h > 0.4 ? PPLANK : PLANK);
  }
  function roofBlock(lvl, h) {
    if (lvl <= 1) return h > 0.8 ? MOSS : SLATE;
    if (lvl <= 3) return h > 0.85 ? MOSSB : (h > 0.6 ? SLATE : PEAT);
    if (lvl <= 5) return h > 0.8 ? HEATH : (h > 0.45 ? MOSSB : MOSS);
    return h > 0.7 ? HEATH : (h > 0.35 ? GRASS : MOSSB);
  }
  var HOUSE_INFO = [];
  function buildRoundhouse(hh) {
    var hx = hh.x, hz = hh.z, R = hh.r;
    var base = DK;
    var wallTop = base + hh.wall;
    var eave = R + 1.2;
    var doorW = hh.big ? 1.6 : 1.25;
    function isDoor(dx, dz, d) {
      if (d < R - 1.2) return false;
      var along = dx * hh.dx + dz * hh.dz;
      if (along <= 0) return false;
      var perp = Math.abs(dx * hh.dz - dz * hh.dx);
      return perp <= doorW;
    }
    var x0 = Math.floor(hx - eave - 1), x1 = Math.ceil(hx + eave + 1);
    for (var x = x0; x <= x1; x++) for (var z = Math.floor(hz - eave - 1); z <= Math.ceil(hz + eave + 1); z++) {
      var dx = x - hx, dz = z - hz, d = Math.hypot(dx, dz);
      var door = isDoor(dx, dz, d);
      /* interior clear */
      if (d < R - 0.75) {
        for (var cy = base + 1; cy <= wallTop + 14; cy++) P(x, cy, z, 0, 'air');
      }
      /* wall */
      if (d >= R - 0.75 && d <= R + 0.3) {
        for (var y = base + 1; y <= wallTop; y++) {
          if (door && y <= base + 3) { P(x, y, z, 0, 'air'); continue; }
          P(x, y, z, wallBlock(x, y, z, base, hh.wall), 'wall');
        }
        /* clear above wall before roof */
        for (var ya = wallTop + 1; ya <= wallTop + 14; ya++) if (!solidP(x, ya, z)) P(x, ya, z, 0, 'air');
      }
      /* doorway clear outside wall too */
      if (door && d > R + 0.3 && d <= R + 1.6) {
        for (var yd = base + 1; yd <= base + 3; yd++) P(x, yd, z, 0, 'air');
      }
      /* roof: stepped cone */
      if (d <= eave) {
        var lvl = Math.floor((eave - d) * hh.rise + 0.0001);
        var ry = wallTop + 1 + lvl;
        if (d < 1.25) {
          /* smoke-vent oculus: open at the apex, ring of stone around it one course up */
          for (var yo = wallTop + 1; yo <= ry + 2; yo++) P(x, yo, z, 0, 'air');
          continue;
        }
        var rb = roofBlock(lvl, hsh(x, z, 61));
        if (d < 2.3) rb = hsh(x, z, 62) > 0.5 ? SLATE : STONE;
        /* rafter underside: log ribs radiating */
        var ang = Math.atan2(dz, dx);
        var rib = Math.abs(((ang / (Math.PI / 6)) % 1 + 1) % 1 - 0.5) > 0.44;
        P(x, ry, z, rb, 'roof');
        /* thick stepped courses: the block under each roof block ties diagonal steps together face to face */
        if (ry - 1 > base + 3 && !solidP(x, ry - 1, z)) P(x, ry - 1, z, (rib && d > 2.3 && d < R - 0.2) ? PINE : rb, 'roof');
        else if (rib && d > 2.3 && d < R - 0.2 && !solidP(x, ry - 1, z)) P(x, ry - 1, z, PINE, 'rafter');
      }
    }
    /* oculus crown ring */
    for (var ox = x0; ox <= x1; ox++) for (var oz = Math.floor(hz - eave - 1); oz <= Math.ceil(hz + eave + 1); oz++) {
      var od = Math.hypot(ox - hx, oz - hz);
      if (od >= 1.25 && od < 2.3) {
        var olvl = Math.floor((eave - od) * hh.rise + 0.0001);
        P(ox, wallTop + 2 + olvl, oz, hsh(ox, oz, 63) > 0.5 ? SLATE : COBBLE, 'roof');
        if (!solidP(ox, wallTop + 1 + olvl, oz)) P(ox, wallTop + 1 + olvl, oz, SLATE, 'roof');
      }
    }
    /* door lintel and timber door posts */
    var ddx = hh.dx, ddz = hh.dz;
    var px = -ddz, pz = ddx;
    for (var s = -1; s <= 1; s += 2) {
      var postR = R - 0.2;
      var qx = Math.round(hx + ddx * postR + px * s * (doorW + 0.6));
      var qz = Math.round(hz + ddz * postR + pz * s * (doorW + 0.6));
      for (var qy = base + 1; qy <= base + 3; qy++) P(qx, qy, qz, LOG, 'doorpost');
    }
    var lx0 = Math.round(hx + ddx * (R - 0.2)), lz0 = Math.round(hz + ddz * (R - 0.2));
    for (var l = -Math.ceil(doorW); l <= Math.ceil(doorW); l++) {
      var lxp = Math.round(lx0 + px * l), lzp = Math.round(lz0 + pz * l);
      P(lxp, base + 4, lzp, LOG, 'lintel');
    }
    /* interior: sunken stone hearth ring with glowing embers */
    var fx = hx, fz = hz;
    for (var ax = -2; ax <= 2; ax++) for (var az = -2; az <= 2; az++) {
      var hd = Math.hypot(ax, az);
      if (hd > 2.4) continue;
      if (hd > 1.3) { P(fx + ax, base, fz + az, hsh(fx + ax, fz + az, 71) > 0.5 ? COBBLE : STONE, 'hearth'); P(fx + ax, base + 1, fz + az, hsh(fx + ax, fz + az, 72) > 0.6 ? MBRICK : COBBLE, 'hearth'); }
      else {
        P(fx + ax, base - 1, fz + az, COBBLE, 'hearth');
        P(fx + ax, base, fz + az, (ax === 0 && az === 0) ? MAGMA : (hsh(fx + ax, fz + az, 73) > 0.5 ? GLOW : MAGMA), 'ember');
      }
    }
    /* roof-support ring posts */
    var nPosts = hh.big ? 8 : 6;
    var pr = R - 2.3;
    for (var pi = 0; pi < nPosts; pi++) {
      var pa = (pi + 0.5) * Math.PI * 2 / nPosts;
      var ppx = Math.round(hx + Math.cos(pa) * pr), ppz = Math.round(hz + Math.sin(pa) * pr);
      if (isDoor(ppx - hx, ppz - hz, Math.hypot(ppx - hx, ppz - hz) + 1)) continue;
      var pd = Math.hypot(ppx - hx, ppz - hz);
      var topR = wallTop + 1 + Math.floor((eave - pd) * hh.rise + 0.0001) - 1;
      for (var py = base + 1; py <= topR; py++) if (!solidP(ppx, py, ppz)) P(ppx, py, ppz, pi % 2 ? PINE : LOG, 'post');
    }
    /* sleeping benches along the inner wall, away from the door */
    for (var bx = x0; bx <= x1; bx++) for (var bz = Math.floor(hz - eave - 1); bz <= Math.ceil(hz + eave + 1); bz++) {
      var bd = Math.hypot(bx - hx, bz - hz);
      if (bd < R - 2.0 || bd > R - 0.8) continue;
      var bdx = bx - hx, bdz = bz - hz;
      var along = bdx * hh.dx + bdz * hh.dz;
      if (along > -0.5) continue;   /* benches on the far side from the door */
      if (solidP(bx, base + 1, bz)) continue;
      var bh = hsh(bx, bz, 81);
      P(bx, base + 1, bz, bh > 0.66 ? PEAT : (bh > 0.33 ? HEATH : PPLANK), 'bench');
    }
    /* storage alcoves: low cobble shelves flanking the door inside */
    for (var ss = -1; ss <= 1; ss += 2) {
      var sr = R - 1.6;
      var sax = Math.round(hx + ddx * sr * 0.55 + px * ss * sr * 0.85);
      var saz = Math.round(hz + ddz * sr * 0.55 + pz * ss * sr * 0.85);
      if (!solidP(sax, base + 1, saz)) P(sax, base + 1, saz, COBBLE, 'shelf');
      if (!solidP(sax, base + 2, saz) && hh.big) P(sax, base + 2, saz, hsh(sax, saz, 91) > 0.5 ? YPLANK : PLANK, 'shelf');
    }
    /* carved standing marker beside the hearth */
    var mx = Math.round(hx - ddx * 3.2 + px * 2.2), mz = Math.round(hz - ddz * 3.2 + pz * 2.2);
    if (Math.hypot(mx - hx, mz - hz) < R - 1.2) {
      for (var my = base + 1; my <= base + (hh.big ? 3 : 2); my++) P(mx, my, mz, my === base + 2 ? MBRICK : STONE, 'marker');
    }
    HOUSE_INFO.push({ x: hx, z: hz, r: R, name: hh.name });
  }

  /* ---------- jetty and boats ---------- */
  function buildJetty() {
    for (var z = -15; z >= -35; z--) {
      var t = jettyTop(z);
      for (var x = -1; x <= 1; x++) {
        P(x, t, z, Math.abs(x) === 1 ? ((z % 3 === 0) ? LOG : PPLANK) : deckMix(x, z, 15), 'jetty');
        P(x, t - 1, z, underMix(x, z), 'jetty');
      }
      if (((z % 3) + 3) % 3 === 0 || z === -35) {
        for (var s = -1; s <= 1; s += 2) {
          var mxp = s * 2;
          for (var y = BED; y <= t + 2; y++) P(mxp, y, z, (s > 0) ? LOG : PINE, 'mooring');
          if (z === -35) P(mxp, t + 3, z, GLOW, 'beacon');
        }
        for (var bx = -1; bx <= 1; bx++) if (!solidP(bx, t - 2, z)) P(bx, t - 2, z, LOG, 'beam');
      }
    }
    /* beacon post at the jetty head centre */
    for (var by = jettyTop(-35) + 1; by <= jettyTop(-35) + 4; by++) P(0, by, -35, LOG, 'beacon');
    P(0, jettyTop(-35) + 5, -35, GLOW, 'beacon');
    /* two solid-block curragh boats moored alongside */
    buildBoat(5, -27, 1);
    buildBoat(-5, -22, -1);
  }
  function buildBoat(cx, cz, side) {
    /* hull aligned along z, length 9, beam 3 */
    for (var dz = -4; dz <= 4; dz++) {
      var z = cz + dz;
      var half = Math.abs(dz) >= 4 ? 0 : (Math.abs(dz) === 3 ? 1 : 1);
      for (var dx = -half; dx <= half; dx++) {
        var x = cx + dx;
        var end = Math.abs(dz) === 4;
        /* hull bottom resting at the waterline */
        P(x, 0, dz + cz, end ? LOG : YPLANK, 'boat');
        P(x, -1, dz + cz, PPLANK, 'boat');
        var edge = Math.abs(dx) === half;
        if (edge || end) P(x, 1, z, end ? LOG : (hsh(x, z, 95) > 0.5 ? PPLANK : PLANK), 'boat');
        else P(x, 1, z, 0, 'air');
        if (end) P(x, 2, z, LOG, 'boat');
      }
    }
    /* thwart benches */
    for (var tx = -1; tx <= 1; tx++) { P(cx + tx, 1, cz - 1, PPLANK, 'boat'); P(cx + tx, 1, cz + 2, PPLANK, 'boat'); }
    /* support pilings under the hull down to the bed, plus mooring tie to the jetty */
    for (var pz = -2; pz <= 2; pz += 4) for (var y = BED; y <= -2; y++) P(cx, y, cz + pz, LOG, 'piling');
    var tieX0 = side > 0 ? 2 : -2, tieX1 = side > 0 ? cx - 2 : cx + 2;
    var step = side > 0 ? 1 : -1;
    for (var tx2 = tieX0; side > 0 ? tx2 <= tieX1 : tx2 >= tieX1; tx2 += step) {
      if (!solidP(tx2, 1, cz)) P(tx2, 1, cz, LOG, 'mooring');
    }
  }

  /* ---------- terrain: loch basin, banks, shore shelf ---------- */
  function terrD(x, z) {
    var dz = z + 2;
    if (dz > 0) dz *= 0.92;
    return Math.hypot(x / 41, dz / 45);
  }
  function buildTerrain() {
    TERR = new Map();
    for (var x = -FOOTX - 4; x <= FOOTX + 4; x++) for (var z = ZMIN - 4; z <= ZMAX + 2; z++) {
      var d = terrD(x, z);
      var shoreShelf = z >= 50 && Math.abs(x) <= 9;
      if (shoreShelf && d < 1.3) { TERR.set(x + ',' + z, { kind: 'shelf' }); continue; }
      if (d < 1.0) TERR.set(x + ',' + z, { kind: 'bed' });
      else if (d < 1.2) TERR.set(x + ',' + z, { kind: 'bank', t: (d - 1.0) / 0.2 });
    }
  }

  function solidifyRoofs() {
    /* stepped cone courses must share faces: fill the vertical step beside each lower neighbour roof block */
    var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var pass = 0; pass < 3; pass++) {
      var add = [];
      PLAN.forEach(function (b, k) {
        if (!b || KIND.get(k) !== 'roof') return;
        var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
        for (var n = 0; n < 4; n++) {
          var nx = x + nb[n][0], nz = z + nb[n][1];
          if (solidP(nx, y, nz)) continue;
          if (PLAN.get(lk(nx, y, nz)) === 0) continue;
          if (solidP(nx, y - 1, nz)) add.push([nx, y, nz, b]);
        }
      });
      for (var i = 0; i < add.length; i++) P(add[i][0], add[i][1], add[i][2], add[i][3], 'roof');
    }
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map(); HOUSE_INFO = [];
    SHORE_REL = SHORE_TOP - SEA;
    buildTerrain();
    buildDecks();
    buildPilings();
    buildCauseway();
    buildJetty();
    for (var i = 0; i < HOUSES.length; i++) buildRoundhouse(HOUSES[i]);
    for (var s = 0; s < SATS.length; s++) {
      var sh = SATS[s].house;
      buildRoundhouse({ x: sh.x, z: sh.z, r: sh.r, wall: 4, rise: 1.0, dx: sh.dx, dz: sh.dz, big: 0, name: 'clan_satellite_' + s });
    }
    buildPalisade();
    solidifyRoofs();
    /* walkway rail posts */
    for (var wx = -24; wx <= -17; wx += 3) { for (var ws = -1; ws <= 1; ws += 2) { var wz = 3 + ws * 1; if (solidP(wx, DK, wz)) { P(wx, DK + 1, wz, PINE, 'rail'); } } }
    U.roundhouses = HOUSE_INFO.length;
    U.satellites = SATS.length;
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, SITE = null, seenWorld = null;
  var ROADSKIP = 0;

  function shoreMedian() {
    var vals = [];
    for (var a = -8; a <= 8; a += 2) for (var b = 52; b <= 61; b += 3) {
      var w = l2w(a, b);
      var t = naturalTop(w[0], w[1]);
      if (isWaterCol(w[0], w[1])) t = SEA;
      vals.push(t);
    }
    vals.sort(function (p, q) { return p - q; });
    return vals[Math.floor(vals.length / 2)];
  }

  function bedBlock(x, z) { var h = hsh(x, z, 101); return h > 0.8 ? GRAVEL : (h > 0.55 ? SAND : (h > 0.3 ? GRAVEL : DIRT)); }
  function bankBlock(x, z, top) {
    var h = hsh(x, z, 103);
    if (top <= SEA) return h > 0.6 ? COBBLE : (h > 0.3 ? STONE : GRAVEL);
    if (top === SEA + 1) return h > 0.7 ? MOSSB : (h > 0.4 ? MOSS : COBBLE);
    return h > 0.75 ? HEATH : (h > 0.4 ? GRASS : MOSSB);
  }

  function place() {
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    var sm = shoreMedian();
    SHORE_TOP = clamp(sm, SEA + 1, SEA + 14);
    buildPlan();
    var blockCount = 0, maxTop = SEA, waterN = 0, carved = 0, counts = {};
    /* gather columns */
    var cols = {};
    function colKey(x, z) { return x + ',' + z; }
    PLAN.forEach(function (b, k) { var p = k.split(','); cols[p[0] + ',' + p[2]] = 1; });
    TERR.forEach(function (v, k) { cols[k] = 1; });
    var keys = Object.keys(cols);
    for (var ci = 0; ci < keys.length; ci++) {
      var cp = keys[ci].split(','), lx = +cp[0], lz = +cp[1];
      var w = l2w(lx, lz), wx = w[0], wz = w[1];
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = naturalTop(wx, wz);
      var terr = TERR.get(colKey(lx, lz));
      var written = {};
      var groundTop = nat;   /* top solid ground after terrain shaping */
      if (terr) {
        if (terr.kind === 'bank' && nat < SEA && getv(wx, SEA, wz) === WATER) terr = null;
        if (terr && terr.kind === 'bed') {
          var bedY = SEA + BED;
          if (nat > bedY) carved++;
          for (var yb = Math.min(nat, bedY) - 1; yb <= bedY; yb++) {
            if (yb < 1) continue;
            if (yb === bedY || yb >= bedY - 1) put(wx, yb, wz, bedBlock(wx + yb, wz));
            else if (getv(wx, yb, wz) === 0 || LIQ[getv(wx, yb, wz)]) put(wx, yb, wz, STONE);
          }
          for (var yw = bedY + 1; yw <= SEA; yw++) { put(wx, yw, wz, WATER); waterN++; written[yw] = 1; }
          groundTop = bedY;
        } else if (terr && terr.kind === 'bank') {
          var natT = isWaterCol(wx, wz) ? SEA - 1 : nat;
          var target = Math.round((SEA + BED) + terr.t * (Math.max(natT, SEA + 2) - (SEA + BED)));
          if (terr.t > 0.85) target = Math.max(target, Math.min(natT, SEA + 6));
          target = clamp(target, SEA + BED, SEA + 8);
          var from = Math.min(nat, target) - 1;
          for (var yk = from; yk <= target; yk++) {
            if (yk < 1) continue;
            var cur = getv(wx, yk, wz);
            if (yk === target) put(wx, yk, wz, bankBlock(wx, wz, yk - SEA));
            else if (yk > nat || !cur || LIQ[cur] || PLANTB[cur] || TREEB[cur]) put(wx, yk, wz, yk >= target - 2 ? DIRT : STONE);
          }
          for (var yc = target + 1; yc <= SEA; yc++) { put(wx, yc, wz, WATER); waterN++; written[yc] = 1; }
          groundTop = target;
        } else if (terr && terr.kind === 'shelf') {
          var st = SHORE_TOP;
          for (var ys = Math.min(nat, st) - 1; ys <= st; ys++) {
            if (ys < 1) continue;
            var cs = getv(wx, ys, wz);
            if (ys === st) { if (!PLAN.has(lk(lx, st - SEA, lz))) put(wx, ys, wz, hsh(wx, wz, 107) > 0.7 ? GRAVEL : (hsh(wx, wz, 108) > 0.5 ? GRASS : COBBLE)); }
            else if (ys > nat || !cs || LIQ[cs] || PLANTB[cs] || TREEB[cs]) put(wx, ys, wz, ys >= st - 2 ? DIRT : STONE);
          }
          groundTop = st;
        }
      }
      /* structure blocks */
      var highest = -999;
      var lowStruct = 999;
      for (var y = -12; y <= 46; y++) {
        var k = lk(lx, y, lz);
        if (!PLAN.has(k)) continue;
        var b = PLAN.get(k);
        var wy = SEA + y;
        if (wy < 1 || wy > 88) continue;
        if (b === 0) {
          if (KIND.get(k) === 'air' && wy > groundTop) { put(wx, wy, wz, 0); written[wy] = 1; }
          continue;
        }
        /* pilings and foundations reach down into the bed */
        put(wx, wy, wz, b);
        written[wy] = 1;
        blockCount++;
        var kd = KIND.get(k) || '';
        counts[kd] = (counts[kd] || 0) + 1;
        if (wy > maxTop) maxTop = wy;
        if (y > highest) highest = y;
        if (y < lowStruct) lowStruct = y;
      }
      /* pilings: if the bed was deeper than BED (natural water deeper), extend piling down */
      if (lowStruct === BED && groundTop < SEA + BED) {
        for (var yp = SEA + BED - 1; yp >= groundTop; yp--) { if (yp < 1) break; put(wx, yp, wz, LOG); }
      }
      /* clear vegetation / terrain above structures and above water in the loch footprint */
      var clearFrom = SEA + 1;
      var clearTo = Math.min(H - 2, Math.max(SEA + Math.max(highest, 1), nat) + 12);
      var inLoch = terr && (terr.kind === 'bed');
      var hasStruct = highest > -999;
      if (inLoch || hasStruct || (terr && terr.kind === 'shelf')) {
        for (var yq = clearFrom; yq <= clearTo; yq++) {
          if (written[yq]) continue;
          var ob = getv(wx, yq, wz);
          if (!ob) continue;
          if (isPlaced(wx, yq, wz)) continue;
          if (terr && terr.kind === 'shelf' && yq <= SHORE_TOP) continue;
          put(wx, yq, wz, 0);
        }
      }
    }
    U.blockCount = blockCount;
    U.waterCells = waterN;
    U.carvedCells = carved;
    U.carvedLoch = carved > 0 ? 1 : 0;
    U.roadCellsSkipped = ROADSKIP;
    U.seaY = SEA; U.deckY = SEA + DK; U.bedY = SEA + BED; U.topY = maxTop; U.shoreTop = SHORE_TOP;
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
    U.pilingBlocks = (counts.piling || 0); U.deckBlocks = counts.deck || 0; U.causewayCells = (counts.causeway || 0) + (counts.shore || 0);
    U.roundhouseBlocks = (counts.wall || 0) + (counts.roof || 0) + (counts.hearth || 0) + (counts.post || 0) + (counts.bench || 0);
    U.roofBlocks = counts.roof || 0; U.palisadeBlocks = (counts.palisade || 0) + (counts.gate || 0);
    U.jettyBlocks = counts.jetty || 0; U.boatBlocks = counts.boat || 0;
    var gl = 0; PLAN.forEach(function (b) { if (b === GLOW) gl++; }); U.glowBlocks = gl;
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
    function pt(kind, lx, rel, lz) { var w = l2w(lx, lz); return { kind: kind, x: w[0], y: SEA + rel, z: w[1] }; }
    U.points = [
      pt('shore', 0, SHORE_TOP - SEA + 1, 60),
      pt('causeway', 0, (CAUSE[36] !== undefined ? CAUSE[36] : DK) + 1, 36),
      pt('gate', 0, DK + 1, 14),
      pt('deck', 0, DK + 1, 11),
      pt('chieftain', 0, DK + 1, -4),
      pt('clan_west', -9, DK + 1, 8),
      pt('clan_east', 9, DK + 1, 8),
      pt('satellite_west', -28, DK + 1, 3),
      pt('satellite_east', 27, DK + 1, -7),
      pt('jetty', 0, DK + 1, -20),
      pt('jetty_head', 0, jettyTop(-34) + 1, -34)
    ];
  }

  function locate() {
    palette();
    SITE = chooseSite();
    CX = SITE[0]; CZ = SITE[1];
    U.site = [CX, CZ]; U.center = [CX, CZ];
    U.siteReady = 1;
    SHORE_TOP = clamp(shoreMedian(), SEA + 1, SEA + 14);
    recordPoints();
  }

  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    palette();
    place();
    recordPoints();
    U.built = 1; U.stamped = 1; U.runs++;
    U.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
  }

  function playerNear() {
    try {
      var P0 = gv('P');
      if (!P0 || !SITE) return false;
      var d = Math.hypot(P0.x - SITE[0], P0.z - SITE[1]);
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
      var b = getv(x, yy, z);
      if (b && !LIQ[b] && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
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
      var P0 = gv('P'); if (!P0 || !SITE) return false;
      var p = U.points.filter(function (q) { return q.kind === (where || 'shore'); })[0] || U.points[0];
      var ty = standY(p.x, p.z, p.y);
      P0.x = p.x + 0.5; P0.y = ty + 0.01; P0.z = p.z + 0.5;
      try { if (P0.vel) { P0.vel.x = 0; P0.vel.y = 0; P0.vel.z = 0; } } catch (_) {}
      return [P0.x, P0.y, P0.z];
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
