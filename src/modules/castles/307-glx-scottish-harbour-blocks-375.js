
/* GLX-SCOTTISH-HARBOUR-BLOCKS-375: Scottish Coastal Harbour & Iron-Age Cliff Broch built from REAL 1x1x1 Glencraft world blocks.
   Lazy proximity stamping: nothing is written until the player comes within ~130 blocks (or teleportTo() is called).
   Off-switches: ?noScottishHarbour375=1, window.__noScottishHarbour375, localStorage.glen_noscottishharbour375 === '1'. */
(function glxScottishHarbourBlocks375(WIN) {
  'use strict';
  if (!WIN || WIN.__scottishHarbour375) return;

  var U = WIN.__scottishHarbour375 = {
    ver: 'scottish-harbour-blocks-375', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, jettyBlocks: 0, boathouseBlocks: 0, brochBlocks: 0, pathBlocks: 0, quayBlocks: 0, terrainBlocks: 0,
    outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 130, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noScottishHarbour375) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noScottishHarbour375=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_noscottishharbour375') === '1') return true; } catch (_) {}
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
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var g = gv('getB'); if (typeof g === 'function') return g(x, y, z) || 0; } catch (_) {}
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; var ps = gv('placedSet'); return !!(ps && ps.has(ID(x, y, z))); } catch (_) { return false; }
  }

  /* journal of original blocks so disable() restores the terrain cleanly */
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

  /* ---------- native block palette (live game.html ids) ---------- */
  var MOSSY = 29, BRICK = 28, COBBLE = 12, STONE = 3, SLATE = 152, MOSS = 144, MOSSB = 401, POD = 142;
  var YEW = 143, GRASS = 1, DIRT = 2, GOLD = 75, GLOW = 209, WHITE = 156, GRAVEL = 202, DARKB = 228, WATER = 5;
  var PINKW = 258, BLOSS = 134, HEATHER = 4, PURPLEW = 70;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    function pk(name, d) { return T[name] !== undefined ? T[name] : d; }
    MOSSY = pk('MOSSYBRICK', 29); BRICK = pk('STONEBRICK', 28); COBBLE = pk('COBBLE', 12); STONE = pk('STONE', 3);
    SLATE = pk('SLATE', 152); MOSS = pk('MOSS', 144); MOSSB = pk('MOSSBLK', 401); POD = pk('PODZOL', 142);
    YEW = pk('YEWLOG', 143); GRASS = pk('GRASS', 1); DIRT = pk('DIRT', 2); GOLD = pk('GOLDBLOCK', 75);
    GLOW = pk('GLOWROCK', 209); WHITE = pk('WSTONE', 156); GRAVEL = pk('GRAVEL', 202); WATER = pk('WATER', 5);
    PINKW = pk('WOOLPINK', 258); BLOSS = pk('BLOSSOM', 134); HEATHER = pk('HEATHER', 4); PURPLEW = pk('WOOLPURPLE', 70);
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.FERN, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, BLOSS, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 191, 192, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[WATER] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
  }

  function surf(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b]) continue;
      return y;
    }
    return SEA;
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
  function regionAt(x, z) { try { var r = WIN.__discMap364.regionAt(x, z); return r == null ? '' : String(r); } catch (_) { return ''; } }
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
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function' && R.enabled !== false) return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava'],
      ['__glensWeirs363', 'isRiver'], ['__lochSculpt362', 'isWater'], ['__ukRoads368', 'isOnTrail']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }
  var CS = [], SP = null;
  var FOOT = 34;
  function roadHits(cx, cz) {
    var n = 0;
    for (var dx = -FOOT; dx <= FOOT; dx += 3) for (var dz = -FOOT; dz <= FOOT; dz += 3) {
      if (Math.abs(dx) > 30 && Math.abs(dz) > 32) continue;
      if (onRoad(cx + dx, cz + dz) || packBusy(cx + dx, cz + dz)) n++;
    }
    return n;
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i].x, cz - CS[i].z); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function flatScore(cx, cz) {
    var vals = [];
    for (var dx = -24; dx <= 24; dx += 6) for (var dz = -26; dz <= 26; dz += 6) vals.push(surf(cx + dx, cz + dz));
    return Math.max.apply(null, vals) - Math.min.apply(null, vals);
  }
  function wetScore(cx, cz) {
    var n = 0;
    for (var dx = -24; dx <= 24; dx += 4) for (var dz = -26; dz <= 26; dz += 4) { var t = surf(cx + dx, cz + dz); if (LIQ[getv(cx + dx, t, cz + dz)]) n++; }
    return n;
  }

  /* ---------- extra native ids ---------- */
  var LOG = 8, PLANK = 10, PINE = 135, PINEP = 229, SAND = 6, PEAT = 7, DARKST = 405, DARKC = 249, SANDST = 77, DARKROCK = 406;
  var _pal0 = palette;
  palette = function () {
    _pal0();
    function pk(name, d) { return T[name] !== undefined ? T[name] : d; }
    LOG = pk('LOG', 8); PLANK = pk('PLANKS', 10); PINE = 135; PINEP = 229; SAND = pk('SAND', 6); PEAT = pk('PEAT', 7);
  };

  /* ---------- local frame: u across the shore, v toward the sea ---------- */
  var DIRV = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var DIR = 0, CX = 0, CZ = 0;
  function toWorld(u, v) {
    var d = DIRV[DIR];
    var dx = d[0], dz = d[1];
    /* left vector (-dz, dx) keeps the frame unmirrored */
    return [Math.round(CX + v * dx - u * dz), Math.round(CZ + v * dz + u * dx)];
  }

  /* heights, absolute */
  var QUAY = 43, CREST = 57, SEABED = 36;
  var UMIN = -36, UMAX = 36, VMIN = -46, VMAX = 40;

  /* column terrain: key u,v -> {top, kind} kind: land/quay/water/cliff/crest */
  var COLS = new Map();
  /* structures: key u,y,v -> [block, kind] absolute y */
  var STR = new Map();
  var WALK = []; /* recorded walk targets local [u,v,standY] */

  function ck(u, v) { return u + ',' + v; }
  function setCol(u, v, top, kind, surfB) { COLS.set(ck(u, v), { top: top, kind: kind, surf: surfB }); }
  function getCol(u, v) { return COLS.get(ck(u, v)); }
  function putS(u, y, v, b, kind) { STR.set(u + ',' + y + ',' + v, [b, kind || 'misc']); }
  function getS(u, y, v) { var e = STR.get(u + ',' + y + ',' + v); return e ? e[0] : undefined; }
  function delS(u, y, v) { STR.delete(u + ',' + y + ',' + v); }

  function dryMix(u, y, v, seed) {
    /* Highland drystane: 60% cobble / 25% stone / 15% mossy or moss, clustered by course */
    var course = ((y % 3) + 3) % 3;
    var h = hsh(Math.floor(u / 2) * 3 + Math.floor(y / 1), Math.floor(v / 2) * 5 + course, seed || 5);
    if (h < 0.58) return COBBLE;
    if (h < 0.82) return STONE;
    if (h < 0.92) return MOSSY;
    return course === 0 ? MOSS : STONE;
  }
  function cliffMix(u, y, v) {
    /* stratified sea cliff: dark bands with pale sandstone ledges */
    var band = ((y - SEA) % 9 + 9) % 9;
    var h = hsh(Math.floor(u / 3), Math.floor(v / 3) + y, 21);
    if (band === 4 || band === 5) return h > 0.35 ? SANDST : STONE;
    if (h < 0.55) return DARKST;
    if (h < 0.8) return STONE;
    return DARKC;
  }
  function flagMix(u, v) {
    var h = hsh(Math.floor((u + 50) / 2), Math.floor((v + 50) / 2), 33);
    var g = hsh(u, v, 34);
    if (h < 0.45) return g > 0.82 ? MOSSY : COBBLE;
    if (h < 0.75) return g > 0.7 ? COBBLE : STONE;
    if (h < 0.9) return g > 0.6 ? MOSSY : SLATE;
    return g > 0.5 ? STONE : MOSS;
  }

  /* ================= terrain: cove, quay shelf, sea cliff, headland crest ================= */
  function shoreEdge(u) { return 3 + Math.round(1.4 * Math.sin(u * 0.21) + 0.8 * Math.sin(u * 0.47 + 1.3)); }
  function cliffToe(u) { return -5 + Math.round(1.2 * Math.sin(u * 0.17 + 0.4)); }
  function cliffTop(u) { return -17 + Math.round(1.3 * Math.sin(u * 0.13 + 2.0)); }

  function buildTerrain() {
    COLS = new Map(); STR = new Map();
    for (var u = UMIN; u <= UMAX; u++) for (var v = VMIN; v <= VMAX; v++) {
      var au = Math.abs(u);
      var top, kind, sb;
      var se = shoreEdge(u), ct = cliffToe(u), cp = cliffTop(u);
      if (v >= se + 1) {
        /* open sea / cove water */
        var depth = v - se;
        top = depth < 3 ? SEA - 2 : SEABED + (hsh(u, v, 8) > 0.6 ? 1 : 0);
        kind = 'water'; sb = WATER;
        if (au > 27 && v < se + 6) { top = SEA - 1; sb = hsh(u, v, 9) > 0.5 ? GRAVEL : SAND; } /* shingle horns of the cove */
      } else if (v >= ct + 1) {
        /* harbour quay shelf and shingle shore */
        top = QUAY;
        kind = 'quay';
        sb = au > 25 ? (hsh(u, v, 10) > 0.5 ? GRAVEL : SAND) : flagMix(u, v);
        if (v >= se - 1 && au > 23) { top = QUAY - 1; sb = GRAVEL; }
      } else if (v >= cp + 1) {
        /* sea-cliff face: steep stratified rock rising ~2 blocks per block inland, with broken ledges */
        var jag = Math.round(1.3 * Math.sin(u * 0.31 + 0.7) + 0.9 * Math.sin(u * 0.73));
        var faceToe = ct - 1 + Math.round(jag * 0.5), faceTop = cp + 3 + Math.round(jag * 0.4);
        if (v >= faceToe) { top = QUAY + 1 + (hsh(u, v, 14) > 0.7 ? 1 : 0); }
        else if (v <= faceTop) { top = CREST - (hsh(u, v, 15) > 0.8 ? 1 : 0); }
        else {
          var f = (faceToe - v) / Math.max(1, faceToe - faceTop);
          top = Math.round((QUAY + 2) + f * (CREST - QUAY - 2));
          /* narrow ledges every few courses */
          if ((top - QUAY) % 5 === 0 && hsh(Math.floor(u / 3), top, 16) > 0.5) top -= 0;
        }
        kind = 'cliff'; sb = cliffMix(u, top, v);
        if (top >= CREST - 1 && hsh(u, v, 17) > 0.55) sb = hsh(u, v, 18) > 0.5 ? GRASS : MOSS;
      } else {
        /* headland crest */
        top = CREST + (v < cp - 14 ? Math.round(hsh(Math.floor(u / 4), Math.floor(v / 4), 12) * 1.2) : 0);
        kind = 'crest';
        var hh = hsh(Math.floor(u / 3), Math.floor(v / 3), 13);
        sb = hh > 0.72 ? HEATHER : (hh < 0.12 ? MOSS : GRASS);
      }
      /* round the headland sides down toward the shore */
      if (au > 28 && kind !== 'water') {
        var k2 = (au - 28) / 8;
        if (kind === 'crest' || kind === 'cliff') top = Math.round(top - k2 * (top - QUAY));
      }
      setCol(u, v, top, kind, sb);
    }
  }

  /* ================= 1. harbour jetty, slipway, quay ================= */
  var JETTY_END = 28;
  function buildJetty() {
    /* heavy battered pier from the quay out into the cove */
    for (var v = 2; v <= JETTY_END; v++) {
      var halfTop = v >= JETTY_END - 3 ? 4 : 3;        /* pierhead widens */
      for (var u = -halfTop - 2; u <= halfTop + 2; u++) {
        var au = Math.abs(u);
        var c = getCol(u, v);
        if (au <= halfTop) {
          setCol(u, v, QUAY, 'jetty', flagMix(u, v));
        } else if (au === halfTop + 1) {
          /* battered shoulder just under the deck */
          setCol(u, v, Math.max(c.top, QUAY - 2), 'jetty', dryMix(u, QUAY - 2, v, 41));
        }
      }
    }
    /* pierhead rounded corners */
    for (var s = -1; s <= 1; s += 2) { setCol(s * 4, JETTY_END, QUAY - 1, 'jetty', COBBLE); }
    /* low weathered kerb stones along the pier edges, broken rhythm */
    for (var v2 = 6; v2 <= JETTY_END - 1; v2++) for (var s2 = -1; s2 <= 1; s2 += 2) {
      if (v2 % 5 === 0) continue;
      putS(s2 * 3, QUAY + 1, v2, hsh(v2, s2, 42) > 0.5 ? COBBLE : STONE, 'jetty');
    }
    /* weathered stone bollards and timber mooring posts */
    var posts = [[-3, 9], [3, 9], [-3, 15], [3, 15], [-3, 21], [3, 21], [-4, 26], [4, 26]];
    for (var i = 0; i < posts.length; i++) {
      var pu = posts[i][0], pv = posts[i][1];
      if (i % 2 === 0) { putS(pu, QUAY + 1, pv, STONE, 'jetty'); putS(pu, QUAY + 2, pv, COBBLE, 'jetty'); }
      else { putS(pu, QUAY + 1, pv, PINE, 'jetty'); putS(pu, QUAY + 2, pv, PINE, 'jetty'); putS(pu, QUAY + 3, pv, LOG, 'jetty'); }
    }
    /* pierhead beacon cairn: stepped dry-stone cairn with a warm glowrock heart */
    var bv = JETTY_END - 1;
    for (var cu = -1; cu <= 1; cu++) for (var cv = -1; cv <= 1; cv++) putS(cu, QUAY + 1, bv + cv, dryMix(cu, QUAY + 1, bv + cv, 43), 'jetty');
    for (var cu2 = -1; cu2 <= 1; cu2++) { putS(cu2, QUAY + 2, bv, COBBLE, 'jetty'); }
    putS(0, QUAY + 2, bv - 1, STONE, 'jetty'); putS(0, QUAY + 2, bv + 1, MOSSY, 'jetty');
    putS(0, QUAY + 3, bv, GLOW, 'jetty');
    putS(0, QUAY + 4, bv, SLATE, 'jetty');
    /* cairn sits at the pierhead centre; keep the pierhead walk around it: shift cairn to the tip */
    /* slipway: gentle stepped stone ramp descending straight into the water, east of the pier */
    for (var sv = 3; sv <= 16; sv++) {
      var drop = Math.floor((sv - 3) / 2);          /* one block down every 2 blocks */
      var st = QUAY - drop;
      for (var su = 6; su <= 10; su++) {
        var edge = su === 6 || su === 10;
        setCol(su, sv, st, 'slip', edge ? dryMix(su, st, sv, 44) : (hsh(su, sv, 45) > 0.7 ? COBBLE : SLATE));
      }
    }
    /* slipway side cheeks */
    for (var sv2 = 3; sv2 <= 14; sv2++) {
      var st2 = QUAY - Math.floor((sv2 - 3) / 2);
      /* cheeks sit on the slip edge course, rooted down into the sea bed */
      var cA = getCol(5, sv2), cB = getCol(11, sv2);
      for (var cy1 = Math.min(SEABED, st2) - 1; cy1 <= st2 + 1; cy1++) { if (cy1 > (cA ? cA.top : st2)) putS(5, cy1, sv2, dryMix(5, cy1, sv2, 46), 'jetty'); }
      for (var cy2 = Math.min(SEABED, st2) - 1; cy2 <= st2 + 1; cy2++) { if (cy2 > (cB ? cB.top : st2)) putS(11, cy2, sv2, dryMix(11, cy2, sv2, 46), 'jetty'); }
    }
  }

  /* ================= 2. timber-and-slate boathouses ================= */
  var HOUSES = [];
  function buildBoathouse(u0, u1, side) {
    var v0 = -3, v1 = 5;        /* v1 faces the water */
    var floor = QUAY;
    var wallTop = floor + 4;    /* walls rise 4 above floor */
    var uc = Math.round((u0 + u1) / 2);
    for (var u = u0; u <= u1; u++) for (var v = v0; v <= v1; v++) {
      var edge = u === u0 || u === u1 || v === v0 || v === v1;
      setCol(u, v, floor, 'house', edge ? dryMix(u, floor, v, 51) : (hsh(u, v, 52) > 0.75 ? STONE : (hsh(u, v, 53) > 0.5 ? COBBLE : PINEP)));
      if (!edge) continue;
      for (var y = floor + 1; y <= wallTop; y++) {
        var b = dryMix(u, y, v, 54);
        if (y === floor + 1 && hsh(u, v, 55) > 0.6) b = MOSSY;
        /* timber framing posts at corners and beside doors */
        if ((u === u0 || u === u1) && (v === v0 || v === v1)) b = PINE;
        putS(u, y, v, b, 'house');
      }
    }
    /* doorways: water-facing (v1) and lane-facing (v0), 2 wide, 3 high, timber framed with log lintels */
    for (var dv = 0; dv < 2; dv++) {
      var vv = dv ? v1 : v0;
      for (var du = uc - 1; du <= uc; du++) for (var dy = floor + 1; dy <= floor + 3; dy++) delS(du, dy, vv);
      putS(uc - 2, floor + 1, vv, PINE, 'house'); putS(uc - 2, floor + 2, vv, PINE, 'house'); putS(uc - 2, floor + 3, vv, PINE, 'house');
      putS(uc + 1, floor + 1, vv, PINE, 'house'); putS(uc + 1, floor + 2, vv, PINE, 'house'); putS(uc + 1, floor + 3, vv, PINE, 'house');
      for (var lu = uc - 2; lu <= uc + 1; lu++) putS(lu, floor + 4, vv, LOG, 'house');
      /* stone threshold apron outside each doorway, level with the floor, so the quay meets the door */
      var ov = dv ? vv + 1 : vv - 1;
      for (var au2 = uc - 2; au2 <= uc + 1; au2++) {
        setCol(au2, ov, floor, 'quay', flagMix(au2, ov));
        for (var ay = floor + 1; ay <= floor + 4; ay++) delS(au2, ay, ov);
      }
      if (!dv) for (var ov2 = v0 - 2; ov2 >= v0 - 4; ov2--) for (var au3 = uc - 2; au3 <= uc + 1; au3++) {
        var cc2 = getCol(au3, ov2);
        if (cc2 && cc2.top > floor + (v0 - 1 - ov2)) { setCol(au3, ov2, floor + (v0 - 1 - ov2), 'quay', flagMix(au3, ov2)); }
        for (var ay2 = floor + 1 + (v0 - 1 - ov2); ay2 <= floor + 5 + (v0 - 1 - ov2); ay2++) delS(au3, ay2, ov2);
      }
    }
    /* pitched stepped slate roof, ridge along v (gables face water and lane) */
    var half = Math.ceil((u1 - u0) / 2);
    for (var k = 0; k <= half + 1; k++) {
      var y2 = wallTop + 1 + k;
      var ua = u0 - 1 + k, ub = u1 + 1 - k;
      if (ua > ub) break;
      for (var v3 = v0 - 1; v3 <= v1 + 1; v3++) {
        var rb = hsh(ua, v3 + k, 56) > 0.8 ? DARKST : SLATE;
        if (ua === ub) { putS(ua, y2, v3, hsh(v3, k, 57) > 0.5 ? DARKC : SLATE, 'house'); continue; }
        putS(ua, y2, v3, rb, 'house');
        putS(ub, y2, v3, hsh(ub, v3, 58) > 0.8 ? DARKC : SLATE, 'house');
        /* fill gable ends under the roof slope */
        if (v3 === v0 || v3 === v1) {
          for (var gy = wallTop + 1; gy < y2; gy++) {
            if (getS(ua, gy, v3) === undefined) putS(ua, gy, v3, hsh(ua, gy, 59) > 0.7 ? PINEP : dryMix(ua, gy, v3, 60), 'house');
            if (getS(ub, gy, v3) === undefined) putS(ub, gy, v3, hsh(ub, gy, 61) > 0.7 ? PINEP : dryMix(ub, gy, v3, 60), 'house');
          }
        }
      }
      if (ua >= ub) break;
    }
    /* close gable triangles fully */
    for (var v4i = 0; v4i < 2; v4i++) {
      var vg = v4i ? v1 : v0;
      for (var gu = u0; gu <= u1; gu++) {
        var distEdge = Math.min(gu - u0 + 1, u1 - gu + 1);
        var roofY = wallTop + 1 + distEdge;
        for (var yy = wallTop + 1; yy < roofY; yy++) if (getS(gu, yy, vg) === undefined && !(Math.abs(gu - uc + 0.5) <= 1 && yy <= floor + 4)) putS(gu, yy, vg, hsh(gu, yy, 62) > 0.75 ? PINE : dryMix(gu, yy, vg, 63), 'house');
      }
    }
    /* gable chimney on the lane gable */
    var chu = side < 0 ? u0 + 1 : u1 - 1;
    for (var cy = wallTop + 1; cy <= wallTop + 7; cy++) putS(chu, cy, v0, cy === wallTop + 7 ? SLATE : dryMix(chu, cy, v0, 64), 'house');
    /* interior: timber cross beams under the roof */
    for (var bv2 = v0 + 2; bv2 <= v1 - 2; bv2 += 3) for (var bu = u0; bu <= u1; bu++) putS(bu, wallTop + 1, bv2, PINE, 'house'); /* beams rest on both side wall heads */
    /* dry-stone storage benches along the side walls */
    for (var sv = v0 + 2; sv <= v1 - 2; sv++) { putS(u0 + 1, floor + 1, sv, dryMix(u0 + 1, floor + 1, sv, 65), 'house'); }
    /* plank work rack and coiled-rope posts along the other side */
    for (var rv = v0 + 2; rv <= v1 - 2; rv++) { putS(u1 - 1, floor + 1, rv, PINEP, 'house'); if (rv % 2 === 0) putS(u1 - 1, floor + 2, rv, LOG, 'house'); }
    HOUSES.push({ u0: u0, u1: u1, v0: v0, v1: v1, uc: uc, floor: floor });
  }

  /* ================= 3. stepped cliff path ================= */
  var PATH = [];
  function buildPath() {
    PATH = [];
    /* legs run across the cliff face, each rising; landings turn the climb */
    var legs = [
      { v: -6, u0: 24, u1: 6, y0: QUAY, y1: QUAY + 6 },
      { v: -10, u0: 6, u1: 24, y0: QUAY + 6, y1: QUAY + 11 },
      { v: -14, u0: 24, u1: 4, y0: QUAY + 11, y1: CREST }
    ];
    var cells = {};
    function mark(u, v, y) { cells[u + ',' + v] = y; PATH.push([u, v, y]); }
    /* approach from the quay up to the first leg */
    for (var av = 1; av >= -6; av--) mark(24, av, QUAY);
    for (var li = 0; li < legs.length; li++) {
      var L = legs[li];
      var dir = L.u1 > L.u0 ? 1 : -1;
      var n = Math.abs(L.u1 - L.u0);
      var rise = L.y1 - L.y0;
      for (var s = 0; s <= n; s++) {
        var u = L.u0 + dir * s;
        var y = L.y0 + Math.round(rise * s / n);
        for (var w = 0; w < 3; w++) mark(u, L.v + w, y);
      }
      /* landing joining to next leg */
      if (li < legs.length - 1) {
        var N = legs[li + 1];
        for (var lv = L.v; lv <= N.v + 2; lv++) for (var lw = 0; lw < 3; lw++) {
          var uu = L.u1 + (dir * -1) * 0;
          mark(L.u1 + (L.u1 > 12 ? lw : -lw), lv, L.y1);
        }
      }
    }
    /* top landing onto the crest toward the broch */
    for (var tv = -14; tv >= -18; tv--) for (var tu = 3; tu <= 6; tu++) mark(tu, tv, CREST);
    for (var key in cells) {
      var p = key.split(','), u2 = +p[0], v2 = +p[1], y2 = cells[key];
      setCol(u2, v2, y2, 'path', hsh(u2, v2, 71) > 0.7 ? COBBLE : (hsh(u2, v2, 72) > 0.5 ? STONE : SLATE));
    }
    /* low dry-stone retaining parapet on the seaward lip of each leg */
    for (var key2 in cells) {
      var q = key2.split(','), u3 = +q[0], v3 = +q[1];
      var below = cells[u3 + ',' + (v3 + 1)];
      if (below !== undefined) continue;
      var seawardIsPath = cells[u3 + ',' + (v3 - 1)] !== undefined && cells[u3 + ',' + (v3 + 1)] === undefined;
      if (!seawardIsPath) continue;
      if ((u3 + v3) % 6 === 0) continue;
      putS(u3, cells[key2] + 1, v3, dryMix(u3, cells[key2] + 1, v3, 73), 'path');
    }
    U.pathCells = Object.keys(cells).length;
  }

  /* ================= 4. Iron-Age broch ================= */
  var BC = { u: 0, v: -31 };
  var BROCH_H = 20;
  function ringR(y) { /* outer radius taper */
    var t = clamp((y - CREST) / BROCH_H, 0, 1);
    return 10.4 - 1.9 * t;
  }
  function buildBroch() {
    var cu = BC.u, cv = BC.v;
    var yTop = CREST + BROCH_H;          /* lookout floor level */
    var RI0 = 4.6, RI1 = 6.0;            /* inner shell */
    var GO = 7.7;                        /* gallery outer edge */
    function rOut(y) { var t = clamp((y - CREST) / BROCH_H, 0, 1); return 10.3 - 1.7 * t * t * 0.6 - 1.2 * t; }
    /* foundation platform & court floor */
    for (var u = cu - 12; u <= cu + 12; u++) for (var v = cv - 12; v <= cv + 12; v++) {
      var d = Math.hypot(u - cu, v - cv);
      if (d > 11.4) continue;
      var fl = d < RI0 ? (hsh(u, v, 81) > 0.72 ? STONE : (hsh(u, v, 80) > 0.85 ? MOSSY : COBBLE)) : dryMix(u, CREST, v, 82);
      setCol(u, v, CREST, 'broch', fl);
    }
    /* battered base course skirt */
    for (var u0 = cu - 12; u0 <= cu + 12; u0++) for (var v0 = cv - 12; v0 <= cv + 12; v0++) {
      var d0 = Math.hypot(u0 - cu, v0 - cv);
      if (d0 > 10.4 && d0 <= 11.4 && hsh(u0, v0, 89) > 0.35) putS(u0, CREST + 1, v0, dryMix(u0, CREST + 1, v0, 90), 'broch');
    }
    /* double-shell wall */
    for (var y = CREST + 1; y < yTop; y++) {
      var ro = rOut(y);
      for (var u2 = cu - 12; u2 <= cu + 12; u2++) for (var v2 = cv - 12; v2 <= cv + 12; v2++) {
        var d2 = Math.hypot(u2 - cu, v2 - cv);
        var inner = d2 >= RI0 && d2 < RI1;
        var outer = d2 >= GO && d2 <= ro;
        if (!inner && !outer) continue;
        var b = dryMix(u2, y, v2, 83);
        if (y <= CREST + 3 && hsh(u2, v2 + y, 84) > 0.66) b = MOSSY;
        /* scarcement ledge: inner shell projects into the court at mid height */
        putS(u2, y, v2, b, 'broch');
      }
    }
    /* scarcement ledge ring inside the court */
    for (var u3 = cu - 6; u3 <= cu + 6; u3++) for (var v3 = cv - 6; v3 <= cv + 6; v3++) {
      var d3 = Math.hypot(u3 - cu, v3 - cv);
      if (d3 >= RI0 - 1.0 && d3 < RI0 && hsh(u3, v3, 91) > 0.25) putS(u3, CREST + 11, v3, SLATE, 'broch');
    }
    /* wall-head lookout ring floor */
    var roT = rOut(yTop);
    for (var u4 = cu - 12; u4 <= cu + 12; u4++) for (var v4 = cv - 12; v4 <= cv + 12; v4++) {
      var d4 = Math.hypot(u4 - cu, v4 - cv);
      if (d4 >= RI0 && d4 <= roT) putS(u4, yTop, v4, hsh(u4, v4, 85) > 0.72 ? SLATE : (hsh(u4, v4, 95) > 0.5 ? COBBLE : STONE), 'broch');
    }
    /* parapet: outer lip taller, inner lip low, weathered gaps */
    for (var u5 = cu - 12; u5 <= cu + 12; u5++) for (var v5 = cv - 12; v5 <= cv + 12; v5++) {
      var d5 = Math.hypot(u5 - cu, v5 - cv);
      if (d5 > roT - 1.0 && d5 <= roT && hsh(u5, v5, 86) > 0.15) {
        putS(u5, yTop + 1, v5, dryMix(u5, yTop + 1, v5, 87), 'broch');
        if (hsh(u5, v5, 96) > 0.6) putS(u5, yTop + 2, v5, hsh(u5, v5, 97) > 0.5 ? COBBLE : STONE, 'broch');
      }
      if (d5 >= RI0 && d5 < RI0 + 0.9 && hsh(u5, v5, 88) > 0.5) putS(u5, yTop + 1, v5, COBBLE, 'broch');
    }
    /* low lintelled entrance passage on the seaward side (+v), 1 wide with guard cell recesses */
    var roB = rOut(CREST + 1);
    for (var v6 = cv + 4; v6 <= cv + Math.ceil(roB) + 1; v6++) {
      for (var y6 = CREST + 1; y6 <= CREST + 3; y6++) { delS(cu, y6, v6); }
      delS(cu + 1, CREST + 1, v6); delS(cu + 1, CREST + 2, v6);
      /* lintel */
      if (v6 >= cv + Math.round(roB) - 1) { putS(cu, CREST + 4, v6, STONE, 'broch'); putS(cu + 1, CREST + 3, v6, STONE, 'broch'); }
    }
    /* central stone hearth with warm glow */
    for (var hu = -1; hu <= 1; hu++) for (var hv = -1; hv <= 1; hv++) {
      if (!hu && !hv) { putS(cu, CREST + 1, cv, GLOW, 'broch'); continue; }
      if (!hu || !hv) putS(cu + hu, CREST + 1, cv + hv, COBBLE, 'broch');
      else putS(cu + hu, CREST + 1, cv + hv, STONE, 'broch');
    }
    /* intramural stair: circular route kept inside the gallery, joined 4-connected, rising one block at a time */
    function galOk(u, v) { var d = Math.hypot(u - cu, v - cv); return d >= RI1 + 0.05 && d <= GO - 0.05; }
    var route = [];
    var aStart = Math.PI * 0.5 + 0.55, aEnd = aStart + Math.PI * 2 * 1.2;
    var prevC = null;
    for (var sa = 0; sa <= 240; sa++) {
      var aa = aStart + (aEnd - aStart) * sa / 240;
      var bestC = null, bestD = 1e9;
      for (var ou = -9; ou <= 9; ou++) for (var ov = -9; ov <= 9; ov++) {
        if (!galOk(cu + ou, cv + ov)) continue;
        var ddA = Math.hypot(ou - Math.cos(aa) * 6.85, ov - Math.sin(aa) * 6.85);
        if (ddA < bestD) { bestD = ddA; bestC = [cu + ou, cv + ov]; }
      }
      if (!bestC) continue;
      if (!prevC) { route.push(bestC); prevC = bestC; continue; }
      var pu = prevC[0], pv = prevC[1], guard = 0;
      while ((pu !== bestC[0] || pv !== bestC[1]) && guard++ < 10) {
        var opts = [];
        if (pu !== bestC[0]) opts.push([pu + (bestC[0] > pu ? 1 : -1), pv]);
        if (pv !== bestC[1]) opts.push([pu, pv + (bestC[1] > pv ? 1 : -1)]);
        var pick = null;
        for (var oi = 0; oi < opts.length; oi++) if (galOk(opts[oi][0], opts[oi][1])) { pick = opts[oi]; break; }
        if (!pick) pick = opts[0];
        pu = pick[0]; pv = pick[1];
        if (pu !== prevC[0] || pv !== prevC[1]) route.push([pu, pv]);
      }
      prevC = [pu, pv];
    }
    /* drop consecutive duplicates */
    route = route.filter(function (c, ix) { return ix === 0 || c[0] !== route[ix - 1][0] || c[1] !== route[ix - 1][1]; });
    /* clear gallery */
    for (var u7 = cu - 10; u7 <= cu + 10; u7++) for (var v7 = cv - 10; v7 <= cv + 10; v7++) {
      var d7 = Math.hypot(u7 - cu, v7 - cv);
      if (d7 < RI1 - 0.2 || d7 >= GO + 0.2) continue;
      for (var y7 = CREST + 1; y7 < yTop; y7++) delS(u7, y7, v7);
    }
    var nR = route.length;
    var riseAt = [];
    for (var ri = 0; ri < nR; ri++) riseAt.push(Math.round(ri * (BROCH_H - 1) / (nR - 1)));
    for (var ri2 = 0; ri2 < nR; ri2++) {
      var rc = route[ri2], hgt = riseAt[ri2];
      if (hgt <= 0) continue;
      var yT = CREST + hgt;
      if (yT >= yTop) continue;
      if (getS(rc[0], yT, rc[1]) === undefined) putS(rc[0], yT, rc[1], ri2 % 3 === 0 ? STONE : COBBLE, 'broch');
      for (var ys = yT - 1; ys > CREST; ys--) {
        if (getS(rc[0], ys, rc[1]) !== undefined) break;
        var under = false;
        for (var q2 = 0; q2 < ri2; q2++) if (route[q2][0] === rc[0] && route[q2][1] === rc[1] && CREST + riseAt[q2] >= ys - 2) under = true;
        if (under) break;
        putS(rc[0], ys, rc[1], dryMix(rc[0], ys, rc[1], 98), 'broch');
      }
    }
    /* headroom above every route cell */
    for (var ri3 = 0; ri3 < nR; ri3++) {
      var rc3 = route[ri3], base3 = CREST + riseAt[ri3];
      for (var yh = base3 + 1; yh <= base3 + 3 && yh < yTop; yh++) delS(rc3[0], yh, rc3[1]);
    }
    /* doorway from court into stair foot through inner shell */
    var foot = route[0];
    for (var uD = cu - 9; uD <= cu + 9; uD++) for (var vD = cv - 9; vD <= cv + 9; vD++) {
      var dD = Math.hypot(uD - cu, vD - cv);
      if (dD < RI0 - 0.3 || dD > RI1 + 0.3) continue;
      var aD = Math.atan2(vD - cv, uD - cu), aF = Math.atan2(foot[1] - cv, foot[0] - cu);
      var daD = Math.atan2(Math.sin(aD - aF), Math.cos(aD - aF));
      if (Math.abs(daD) * Math.max(dD, 1) <= 1.1) for (var yD = CREST + 1; yD <= CREST + 3; yD++) delS(uD, yD, vD);
    }
    /* stair head: continue rising onto the lookout ring */
    var head = route[nR - 1];
    var lastRise = riseAt[nR - 1];
    var hx = head[0], hv = head[1];
    var outU = Math.round(cu + (hx - cu) * 1.0), outV = hv;
    var stepCells = [];
    for (var hh = lastRise + 1; hh <= BROCH_H; hh++) stepCells.push(hh);
    /* place remaining rises on the head cell and its inward neighbour */
    var hlist = [[hx, hv]];
    var inU = hx + (hx > cu ? -1 : 1);
    hlist.push([inU, hv]);
    var hi2 = 0;
    for (var hh2 = lastRise + 1; hh2 < BROCH_H; hh2++) {
      var hc = hlist[Math.min(hi2, hlist.length - 1)];
      putS(hc[0], CREST + hh2, hc[1], COBBLE, 'broch');
      hi2++;
    }
    for (var h3 = 0; h3 < hlist.length; h3++) for (var yh3 = yTop; yh3 <= yTop + 3; yh3++) delS(hlist[h3][0], yh3, hlist[h3][1]);
    U.routeLen = nR; U.routeDbg = route.map(function (c, ix) { return [c[0], c[1], riseAt[ix]]; });
    U.stairFoot = [foot[0], foot[1], CREST];
    U.stairTop = [hx, hv, yTop];

    /* stair head: opening in the lookout floor where the last tread arrives, keep floor walkable around */
    U.stairTop = [cu - 5, cv - 5, yTop];
    U.stairFoot = [cu + 4, cv + 5, CREST];
    var bzu = cu + 5, bzv = cv - 1;
    for (var bu = -1; bu <= 1; bu++) for (var bv = -1; bv <= 1; bv++) if (Math.abs(bu) + Math.abs(bv) === 1) putS(bzu + bu, yTop + 1, bzv + bv, COBBLE, 'broch');
    putS(bzu, yTop + 1, bzv, GLOW, 'broch');
    U.brazier = [bzu, bzv];
  }

  function buildPlan() {
    HOUSES = [];
    buildTerrain();
    buildJetty();
    buildBoathouse(-22, -12, -1);
    buildBoathouse(13, 22, 1);
    buildPath();
    buildBroch();
  }

  /* ---------- site selection ---------- */
  function discSample(x, z) { try { var dm = WIN.__discMap364; if (dm && typeof dm.sample === 'function') return dm.sample(x, z); } catch (_) {} return null; }
  function isSeaCell(x, z) {
    var sm = discSample(x, z);
    if (sm) return sm.region === 'ocean' || sm.h < -0.2;
    var t = surf(x, z);
    return LIQ[getv(x, t, z)] || t < SEA;
  }
  function isLandCell(x, z) {
    var sm = discSample(x, z);
    if (sm) return sm.region !== 'ocean' && sm.h >= 0.4 && !sm.void;
    var t = surf(x, z);
    return !LIQ[getv(x, t, z)] && t >= SEA;
  }
  var SCOT = { scots_pine: 1, birch_woods: 1, heather_moor: 1 };
  function footClear(cx, cz) {
    if (spawnDist(cx, cz) < 40 + 30) return false;
    if (clearOfCastles(cx, cz) < 36 + 30) return false;
    for (var dx = -40; dx <= 40; dx += 5) for (var dz = -40; dz <= 40; dz += 5) {
      if (onRoad(cx + dx, cz + dz) || packBusy(cx + dx, cz + dz)) return false;
    }
    return true;
  }
  function shoreDir(x, z) {
    /* choose the cardinal that reaches open sea soonest, with land inland */
    var best = -1, bestK = 1e9;
    for (var d = 0; d < 4; d++) {
      var dx = DIRV[d][0], dz = DIRV[d][1];
      var kSea = -1;
      for (var k = 2; k <= 40; k += 2) { if (isSeaCell(x + dx * k, z + dz * k)) { kSea = k; break; } }
      if (kSea < 0) continue;
      var land = 0;
      for (var m = 6; m <= 30; m += 6) if (isLandCell(x - dx * m, z - dz * m)) land++;
      if (land < 3) continue;
      if (kSea < bestK) { bestK = kSea; best = d; }
    }
    return best;
  }
  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var disc = discOn();
    var best = null;
    if (disc) {
      U.mapMode = 'disc';
      var c = discCenter(), s = discScale();
      var cands = [];
      for (var lz = -940; lz <= 120; lz += 8) for (var lx = -400; lx <= 420; lx += 8) {
        var x = Math.round(c[0] + lx * s), z = Math.round(c[1] + lz * s);
        var reg = regionAt(x, z);
        if (!SCOT[reg]) continue;
        if (!isLandCell(x, z)) continue;
        var nearSea = false;
        for (var d = 0; d < 4 && !nearSea; d++) for (var k = 4; k <= 36 && !nearSea; k += 4) if (isSeaCell(x + DIRV[d][0] * k, z + DIRV[d][1] * k)) nearSea = true;
        if (!nearSea) continue;
        cands.push([x, z, reg]);
      }
      var bestScore = -1e9;
      for (var i = 0; i < cands.length; i++) {
        var q = cands[i];
        if (!footClear(q[0], q[1])) continue;
        var dir = shoreDir(q[0], q[1]);
        if (dir < 0) continue;
        var inland = surf(q[0] - DIRV[dir][0] * 40, q[1] - DIRV[dir][1] * 40);
        var score = (q[2] === 'scots_pine' ? 30 : 0) + Math.min(inland - SEA, 26) - (q[2] === 'birch_woods' ? 4 : 0);
        if (score > bestScore) { bestScore = score; best = [q[0], q[1], dir, q[2]]; }
      }
      U.placementMode = best ? 'scottish_shoreline' : '';
    } else {
      U.mapMode = 'fallback';
    }
    if (!best) {
      /* fallback worlds (or no disc shoreline found): coastal site, cove carved into the shore */
      var px = SP ? Math.round(SP[0]) : (W >> 1), pz = SP ? Math.round(SP[1]) : (D >> 1);
      var pick = null, pickScore = -1e9;
      for (var r = 56; r <= 140 && !pick; r += 6) {
        var n = Math.max(12, Math.round(r * 0.8));
        for (var j = 0; j < n; j++) {
          var a = j / n * Math.PI * 2;
          var fx = Math.round(px + Math.cos(a) * r), fz = Math.round(pz + Math.sin(a) * r);
          if (inStored(fx, fz) && (fx < 46 || fz < 46 || fx > W - 47 || fz > D - 47)) continue;
          if (!footClear(fx, fz)) continue;
          var dSea = shoreDir(fx, fz);
          var score2 = (dSea >= 0 ? 100 : 0) - r * 0.1;
          if (score2 > pickScore) { pickScore = score2; pick = [fx, fz, dSea >= 0 ? dSea : 0, 'coast']; }
        }
      }
      if (!pick) pick = [Math.round(clamp(px + 80, 46, W - 47)), Math.round(clamp(pz + 60, 46, D - 47)), 0, 'coast'];
      best = pick;
      U.placementMode = disc ? 'disc_shore_relaxed' : 'fallback_coastal_cove';
    }
    DIR = best[2];
    U.region = best[3];
    U.seaDir = DIRV[DIR].slice();
    U.minSpawnDist = +spawnDist(best[0], best[1]).toFixed(1);
    var cc = clearOfCastles(best[0], best[1]);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return [best[0], best[1]];
  }

  /* ---------- world placement ---------- */
  function naturalTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || LIQ[b]) continue;
      return y;
    }
    return 1;
  }
  function fromWorld(wx, wz) {
    var d = DIRV[DIR], dx = d[0], dz = d[1];
    var rx = wx - CX, rz = wz - CZ;
    var v = rx * dx + rz * dz;
    var u = -rx * dz + rz * dx;
    return [Math.round(u), Math.round(v)];
  }

  function place() {
    modified = 0; outsideN = 0; TOUCH = {};
    ORIG = new Map();
    buildPlan();
    var kinds = { jetty: 0, house: 0, broch: 0, path: 0, quay: 0, terrain: 0 };
    var blockCount = 0, maxTop = 0;
    var BL = 10; /* blend ring */
    var colsByKey = {};
    STR.forEach(function (e, k) {
      var p = k.split(',');
      var ck2 = p[0] + ',' + p[2];
      (colsByKey[ck2] = colsByKey[ck2] || []).push([+p[1], e[0], e[1]]);
    });
    for (var u = UMIN - BL; u <= UMAX + BL; u++) for (var v = VMIN - BL; v <= VMAX + BL; v++) {
      var w = toWorld(u, v), wx = w[0], wz = w[1];
      var col = getCol(u, v);
      var nat = naturalTop(wx, wz);
      var inside = !!col;
      var top, sb, kind;
      if (inside) { top = col.top; sb = col.surf; kind = col.kind; }
      else {
        var du = u < UMIN ? UMIN - u : (u > UMAX ? u - UMAX : 0);
        var dv = v < VMIN ? VMIN - v : (v > VMAX ? v - VMAX : 0);
        var dist = Math.max(du, dv);
        var eu = clamp(u, UMIN, UMAX), ev = clamp(v, VMIN, VMAX);
        var ec = getCol(eu, ev);
        var t = clamp(dist / (BL + 1), 0, 1);
        top = Math.round(ec.top * (1 - t) + nat * t);
        kind = 'blend';
        sb = null;
        if (top <= SEA && ec.kind === 'water' && t < 0.6) { kind = 'water'; }
      }
      if (onRoad(wx, wz)) continue;
      var list = colsByKey[u + ',' + v];
      var water = kind === 'water' || (top < SEA && kind !== 'slip' && kind !== 'jetty');
      if (kind === 'slip' && top < SEA) water = false;
      var bottom = Math.max(1, Math.min(top, nat, SEABED) - 3);
      /* solid ground up to top */
      for (var y = bottom; y <= top; y++) {
        var b;
        if (y === top) {
          if (sb !== null && sb !== undefined) b = sb;
          else b = top <= SEA ? (hsh(u, v, 91) > 0.5 ? SAND : GRAVEL) : (nat === top ? getv(wx, y, wz) || GRASS : GRASS);
          if (y === top && (sb === null || sb === undefined) && top < SEA) b = SAND;
        } else if (y > top - 3) {
          b = kind === 'cliff' ? cliffMix(u, y, v) : (top <= SEA + 1 ? SAND : DIRT);
        } else b = kind === 'cliff' || kind === 'crest' ? cliffMix(u, y, v) : STONE;
        if (kind === 'jetty' && y < top) b = y > SEA - 2 ? dryMix(u, y, v, 92) : (y > SEABED ? cliffMix(u, y, v) : STONE);
        if (kind === 'slip' && y < top) b = dryMix(u, y, v, 93);
        put(wx, y, wz, b);
      }
      if (water) {
        for (var yw = top + 1; yw <= SEA; yw++) put(wx, yw, wz, WATER);
      }
      var clearFrom = water ? SEA + 1 : top + 1;
      var written = {};
      var topPlan = top;
      if (list) {
        list.sort(function (p, q) { return p[0] - q[0]; });
        for (var i = 0; i < list.length; i++) {
          var yy = list[i][0];
          if (yy > H - 2 || yy <= top) continue;
          put(wx, yy, wz, list[i][1]);
          written[yy] = 1;
          if (list[i][1]) {
            blockCount++;
            var kd = list[i][2];
            if (kd === 'jetty') kinds.jetty++;
            else if (kd === 'house') kinds.house++;
            else if (kd === 'broch') kinds.broch++;
            else if (kd === 'path') kinds.path++;
            else kinds.quay++;
          }
          if (yy > topPlan) topPlan = yy;
        }
      }
      if (inside && (kind === 'jetty' || kind === 'slip' || kind === 'quay')) { blockCount++; kinds.jetty += kind === 'jetty' || kind === 'slip' ? 1 : 0; if (kind === 'quay') kinds.quay++; }
      var clearTo = Math.min(H - 2, Math.max(topPlan, nat) + 24);
      for (var yk = clearFrom; yk <= clearTo; yk++) {
        if (written[yk]) continue;
        var ob = getv(wx, yk, wz);
        if (ob) put(wx, yk, wz, 0);
      }
      if (topPlan > maxTop) maxTop = topPlan;
    }
    /* carve walk-through openings straight into the world: broch entrance passage + stair-foot door, boathouse doorways */
    function carve(u, v, y0, y1) {
      var w = toWorld(u, v);
      for (var y = y0; y <= y1; y++) { var b = getv(w[0], y, w[1]); if (b && !LIQ[b] && !isPlaced(w[0], y, w[1])) put(w[0], y, w[1], 0); }
    }
    function levelFloor(u, v, fy, surfB) {
      var w = toWorld(u, v);
      var nat = naturalTop(w[0], w[1]);
      for (var y = Math.max(1, fy - 4); y < fy; y++) if (!getv(w[0], y, w[1]) || LIQ[getv(w[0], y, w[1])]) put(w[0], y, w[1], STONE);
      put(w[0], fy, w[1], surfB);
      for (var y2 = fy + 1; y2 <= fy + 3; y2++) { var b2 = getv(w[0], y2, w[1]); if (b2 && !isPlaced(w[0], y2, w[1])) put(w[0], y2, w[1], 0); }
    }
    var roE = 10.4;
    for (var ve = BC.v + 4; ve <= BC.v + Math.ceil(roE) + 2; ve++) {
      carve(BC.u, ve, CREST + 1, CREST + 3);
      carve(BC.u + 1, ve, CREST + 1, CREST + 2);
      levelFloor(BC.u, ve, CREST, COBBLE);
      levelFloor(BC.u + 1, ve, CREST, COBBLE);
      carve(BC.u, ve, CREST + 1, CREST + 3);
      carve(BC.u + 1, ve, CREST + 1, CREST + 2);
    }
    for (var hi = 0; hi < HOUSES.length; hi++) {
      var Hs = HOUSES[hi];
      for (var sdv = 0; sdv < 2; sdv++) {
        var dvv = sdv ? Hs.v1 : Hs.v0;
        for (var ddu = Hs.uc - 1; ddu <= Hs.uc; ddu++) {
          carve(ddu, dvv, QUAY + 1, QUAY + 3);
          var outV = sdv ? dvv + 1 : dvv - 1;
          levelFloor(ddu, outV, QUAY, COBBLE);
          if (!sdv) for (var k3 = 2; k3 <= 4; k3++) {
            var w3 = toWorld(ddu, dvv - k3);
            var want = QUAY + (k3 - 1);
            var nt = naturalTop(w3[0], w3[1]);
            if (nt > want || true) {
              for (var y3 = want + 1; y3 <= Math.max(nt, want) + 4; y3++) { var b3 = getv(w3[0], y3, w3[1]); if (b3 && !isPlaced(w3[0], y3, w3[1])) put(w3[0], y3, w3[1], 0); }
              for (var y4 = want - 3; y4 < want; y4++) put(w3[0], y4, w3[1], STONE);
              put(w3[0], want, w3[1], flagMix(ddu, dvv - k3));
            }
          }
        }
      }
    }
    /* stair head: from the highest walkable intramural tread, climb step by step out onto the lookout ring */
    (function () {
      var yTop = CREST + BROCH_H;
      function W2(u, v) { return toWorld(u, v); }
      function sb(u, y, v) { var w = W2(u, v); return getv(w[0], y, w[1]); }
      function sol(u, y, v) { var b = sb(u, y, v); return !!b && !LIQ[b]; }
      function standL(u, y, v) { return sol(u, y - 1, v) && !sb(u, y, v) && !sb(u, y + 1, v); }
      var RT = U.routeDbg || [];
      var nodes = {};
      for (var ri = 0; ri < RT.length; ri++) {
        var u = RT[ri][0], v = RT[ri][1];
        for (var y = CREST + 1; y <= yTop + 1; y++) if (standL(u, y, v)) nodes[u + ',' + y + ',' + v] = 1;
      }
      /* flood from route foot at court level */
      var foot = RT.length ? RT[0] : null;
      if (!foot) return;
      var seen = {}, q = [];
      for (var y0 = CREST + 1; y0 <= CREST + 2; y0++) { var k0 = foot[0] + ',' + y0 + ',' + foot[1]; if (nodes[k0]) { seen[k0] = 1; q.push(k0); } }
      var best = null;
      while (q.length) {
        var k = q.pop(), p = k.split(','), cu3 = +p[0], cy = +p[1], cv3 = +p[2];
        if (!best || cy > best.y) best = { u: cu3, v: cv3, y: cy };
        var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var d = 0; d < 4; d++) for (var dy = -1; dy <= 1; dy++) {
          var nk = (cu3 + dirs[d][0]) + ',' + (cy + dy) + ',' + (cv3 + dirs[d][1]);
          if (nodes[nk] && !seen[nk]) { seen[nk] = 1; q.push(nk); }
        }
      }
      if (!best) return;
      /* climb from best.y (standing) to lookout standing yTop+1 */
      var dirs2 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      var curU = best.u, curV = best.v, standY = best.y;
      var used = {}; used[best.u + ',' + best.v] = 1;
      var guard = 0;
      var log = [];
      while (standY < yTop + 1 && guard++ < 8) {
        var pick = null;
        for (var d2 = 0; d2 < 4 && !pick; d2++) {
          var nu = curU + dirs2[d2][0], nv = curV + dirs2[d2][1];
          var dn = Math.hypot(nu - BC.u, nv - BC.v);
          if (dn < 5.0 || dn > 8.6) continue;
          if (used[nu + ',' + nv]) continue;
          pick = [nu, nv];
        }
        if (!pick) break;
        var w = W2(pick[0], pick[1]);
        var treadTop = standY; /* new standing = standY+1, so tread block at standY */
        for (var yy = treadTop; yy > CREST; yy--) { if (yy < treadTop && getv(w[0], yy, w[1])) break; if (yy < treadTop && treadTop - yy > 2) break; put(w[0], yy, w[1], yy === treadTop ? COBBLE : STONE); }
        for (var ya = treadTop + 1; ya <= Math.max(treadTop + 3, yTop + 2); ya++) {
          if (ya === yTop && treadTop + 1 > yTop) break;
          var bb = getv(w[0], ya, w[1]);
          if (bb && !isPlaced(w[0], ya, w[1])) put(w[0], ya, w[1], 0);
        }
        var wc = W2(curU, curV);
        for (var yc2 = treadTop + 1; yc2 <= treadTop + 3; yc2++) { var bq2 = getv(wc[0], yc2, wc[1]); if (bq2 && !isPlaced(wc[0], yc2, wc[1])) put(wc[0], yc2, wc[1], 0); }
        log.push([pick[0], pick[1], treadTop]);
        used[pick[0] + ',' + pick[1]] = 1;
        curU = pick[0]; curV = pick[1]; standY = treadTop + 1;
      }
      /* open onto lookout: ensure a lookout floor cell adjacent to the last step */
      var wl = W2(curU, curV);
      if (standY >= yTop) {
        for (var d3 = 0; d3 < 4; d3++) {
          var nu3 = curU + dirs2[d3][0], nv3 = curV + dirs2[d3][1];
          var dn3 = Math.hypot(nu3 - BC.u, nv3 - BC.v);
          if (dn3 < 4.6 || dn3 > 8.8) continue;
          if (used[nu3 + ',' + nv3]) continue;
          var w4 = W2(nu3, nv3);
          if (!getv(w4[0], yTop, w4[1])) put(w4[0], yTop, w4[1], COBBLE);
          for (var yq = yTop + 1; yq <= yTop + 2; yq++) { var bq = getv(w4[0], yq, w4[1]); if (bq && !isPlaced(w4[0], yq, w4[1])) put(w4[0], yq, w4[1], 0); }
        }
      }
      U.stairHead = { best: best, log: log, standY: standY };
    })();
    U.blockCount = blockCount;
    U.jettyBlocks = kinds.jetty; U.boathouseBlocks = kinds.house; U.brochBlocks = kinds.broch;
    U.pathBlocks = kinds.path; U.quayBlocks = kinds.quay;
    U.floorY = QUAY; U.groundY = QUAY; U.topY = maxTop;
    U.boathouses = HOUSES.length;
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
    function P3(kind, u, v, y) { var w = toWorld(u, v); return { kind: kind, x: w[0], y: y, z: w[1], u: u, v: v }; }
    U.points = [
      P3('approach', 0, 8, QUAY + 1),
      P3('jetty', 0, 18, QUAY + 1),
      P3('pierhead', 2, 26, QUAY + 1),
      P3('slipway', 8, 6, QUAY + 1),
      P3('quay', -6, 0, QUAY + 1),
      P3('boathouse_west', -17, 1, QUAY + 1),
      P3('boathouse_east', 17, 1, QUAY + 1),
      P3('cliff_path', 24, -6, QUAY + 1),
      P3('headland', 4, -20, CREST + 1),
      P3('broch', BC.u, BC.v + 12, CREST + 1),
      P3('broch_court', BC.u + 2, BC.v, CREST + 1),
      P3('broch_lookout', U.stairTop ? U.stairTop[0] : BC.u, U.stairTop ? U.stairTop[1] : BC.v, (U.stairTop ? U.stairTop[2] : CREST + BROCH_H) + 1)
    ];
  }

  var SITE = null, seenWorld = null;
  function locate() {
    palette();
    SITE = chooseSite();
    CX = SITE[0]; CZ = SITE[1];
    U.site = [CX, CZ]; U.center = [CX, CZ];
    U.siteReady = 1;
    recordPoints();
  }
  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    palette();
    place();
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
    recordPoints();
    U.built = 1; U.runs++;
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
      if (seenWorld !== world) { seenWorld = world; U.built = 0; U.siteReady = 0; ORIG = new Map(); }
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
    o.drawCalls = 0; o.lights = 0;
    o.journal = ORIG.size;
    o.stamped = U.built;
    return o;
  };
  function standY(x, z, hint) {
    var ty = hint;
    for (var yy = Math.min(H - 3, hint + 8); yy >= Math.max(1, hint - 10); yy--) {
      if (getv(x, yy, z) && !LIQ[getv(x, yy, z)] && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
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
    U.built = 0;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    seenWorld = null; U.built = 0; U.forced = 0;
    tick();
  };
  U.local = function (u, v) { return toWorld(u, v); };
  U.frame = function () { return { cx: CX, cz: CZ, dir: DIR, quay: QUAY, crest: CREST }; };
  U.tick = tick;

  try { setTimeout(tick, 2500); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
