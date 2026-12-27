
/* ===================== GLX-FIRMAMENT-BIOMES-365 (Earth Accuracy 3d): snowy Highland peaks, Snowdonia switchback trails, outer-ring river valleys =====================
   Matched to the Firmament British Isles map. No ice wall ring is built here (that lane belongs elsewhere) and the older horizon ring is left untouched.
   1) Snowy Highland peaks: native-block snow-capped alpine peaks, exposed granite / cobble ridges and snow-dusted shoulders.
   2) Snowdonia switchback trails: slate-and-cobble winding ascents, max 1-block steps, low dry-stone retaining edges, weathered slate trail cairns.
   3) Lush outer-ring river valleys: winding green-banked water channels with gravel / stone banks, mossy boulders and fen reeds.
   Instanced props: <= 3 draw calls (cairns, mossy boulders, valley reeds). 0 lights, 0 extra rAF.
   Sculpted once per world load. Castles, spawn, paths, villages, trees, player-placed blocks and earlier landmarks stay clear.
   Off-switches: ?noFirmamentBiomes365=1, window.__noFirmamentBiomes365 = true, localStorage.glen_nofirmamentbiomes365 = '1'.
   QA: window.__firmamentBiomes365 = { stats(), teleportTo(index) }. */
(function glxFirmamentBiomes365(WIN) {
  'use strict';
  var U = WIN.__firmamentBiomes365 = {
    ver: 'fb365-1', enabled: 1, worldKey: null, lockedOrigin: null, runs: 0, ticks: 0, walkChecks: 0,
    peaksBuilt: 0, trailsBuilt: 0, riversBuilt: 0, cairnsPlaced: 0, bouldersPlaced: 0, reedsPlaced: 0,
    drawCalls: 0, blocksModified: 0, chunksDirtied: 0, minSpawnDist: null, minCastleClearance: null,
    protectedBlocksSkipped: 0, points: [], alreadyApplied: 0, markerWritten: 0, ms: 0, castles: 0,
    mapMode: 'terrain', trailMaxStep: 0, hideReason: null, propsVisible: 0, waitingForMap: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }

  function isOff() {
    try { if (WIN.__noFirmamentBiomes365) return true; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noFirmamentBiomes365') >= 0) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nofirmamentbiomes365') === '1') return true; } catch (_) {}
    return false;
  }
  if (isOff()) {
    U.enabled = 0;
    U.stats = function () { return { enabled: 0, off: 1, drawCalls: 0, peaksBuilt: 0, trailsBuilt: 0, riversBuilt: 0, points: [], minSpawnDist: null, minCastleClearance: null, blocksModified: 0, chunksDirtied: 0, err: null }; };
    U.teleportTo = function () { return null; };
    return;
  }

  function ready() {
    try {
      return typeof started !== 'undefined' && !!started && typeof world !== 'undefined' && !!world &&
        typeof W === 'number' && typeof H === 'number' && typeof D === 'number' && W >= 96 && D >= 96;
    } catch (_) { return false; }
  }
  function overworld() {
    try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen); } catch (_) { return true; }
  }
  function mapPending() {
    try {
      var dm = WIN.__discMap364;
      if (!dm || dm.on === 0) return false;
      if (dm.built) return false;
      return true;
    } catch (_) { return false; }
  }

  function hsh(x, z, s) {
    var h = (((x | 0) * 374761393) ^ ((z | 0) * 668265263) ^ ((s | 0) * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, z, s) {
    var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    var a = hsh(xi, zi, s), b = hsh(xi + 1, zi, s), c = hsh(xi, zi + 1, s), d = hsh(xi + 1, zi + 1, s);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function ridged(x, z, s) { var n = 1 - Math.abs(2 * vnoise(x, z, s) - 1); return n * n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  function B(x, y, z) { if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return -1; return world[ID(x, y, z)]; }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 5 && s < H - 5) return s | 0; } } catch (_) {}
    try { if (typeof SEA === 'number') return SEA | 0; } catch (_) {}
    return 41;
  }

  var AIR = 0, WATER = 5, LAVA = 52, MOSS = 144, GRAVEL = 202, SLATE = 152, SNOWB = 255;
  var NAT = null, PLANTB = null, GROUND = null;
  function snowId() {
    try { if (T.SNOW !== undefined) return T.SNOW; } catch (_) {}
    try { if (T.PACKSNOW !== undefined) return T.PACKSNOW; } catch (_) {}
    return 255;
  }
  function slateId() { try { if (T.SLATE !== undefined) return T.SLATE; } catch (_) {} return T.COBBLE; }
  function buildSets() {
    var t = T;
    NAT = {}; PLANTB = {}; GROUND = {};
    if (t.GRAVEL !== undefined) GRAVEL = t.GRAVEL;
    SLATE = slateId(); SNOWB = snowId();
    [t.GRASS, t.DIRT, t.STONE, t.HEATHER, t.WATER, t.SAND, t.PEAT, t.COBBLE, t.MOSSYBRICK, t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL,
      t.BLUEBELL, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.DIAMONDORE, t.REDORE, t.LAVA, t.MUD, t.SANDSTONE, t.DEEPSLATE,
      t.GRAVEL, t.SNOW, t.PACKSNOW, t.SLATE, t.PODZOL, 142, 144, 202, 238, 239, 209, 255].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) NAT[i] = 1; } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) NAT[j] = 1; } catch (_) {}
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    [t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL, t.BLUEBELL, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    [t.GRASS, t.DIRT, t.HEATHER, t.PEAT, t.STONE, t.COBBLE, t.MOSSYBRICK, t.GRAVEL, t.SNOW, t.PACKSNOW, t.SLATE, t.SAND, t.MUD, 142, 144, 202, 255].forEach(function (b) { if (b !== undefined) GROUND[b] = 1; });
  }
  function isLeafLog(b) {
    try { return !!((typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b])); } catch (_) { return false; }
  }
  function isPlaced(i) { try { return typeof placedSet !== 'undefined' && placedSet && placedSet.has(i); } catch (_) { return false; } }

  var TOP = null, FLAGS = null;
  function colInfo(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= D) return { top: -1, prot: true, tree: false, surf: 0 };
    var ck = x * D + z;
    if (TOP && TOP[ck] !== -32768) return { top: TOP[ck], prot: !!(FLAGS[ck] & 1), tree: !!(FLAGS[ck] & 2), surf: TOP[ck] >= 0 ? world[ID(x, TOP[ck], z)] : 0 };
    var top = -1, prot = false, tree = false;
    for (var y = H - 1; y >= 1; y--) {
      var i = ID(x, y, z), b = world[i];
      if (isPlaced(i)) prot = true;
      if (!b) continue;
      if (isLeafLog(b)) tree = true;
      if (!NAT[b]) prot = true;
      if (top < 0 && b !== WATER && b !== LAVA && !PLANTB[b] && !isLeafLog(b)) top = y;
    }
    if (TOP) { TOP[ck] = top; FLAGS[ck] = (prot ? 1 : 0) | (tree ? 2 : 0); }
    return { top: top, prot: prot, tree: tree, surf: top >= 0 ? world[ID(x, top, z)] : 0 };
  }
  function forgetCol(x, z) { if (TOP && x >= 0 && z >= 0 && x < W && z < D) TOP[x * D + z] = -32768; }

  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({ k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28 }); }
    } catch (_) {}
    try { var bc = WIN.__gb6 && WIN.__gb6.blackC ? WIN.__gb6.blackC() : null; if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 28 }); } catch (_) {}
    return out;
  }
  function castleClear(cs, x, z) {
    var m = Infinity;
    for (var i = 0; i < cs.length; i++) { var d = Math.hypot(x - cs[i].x, z - cs[i].z) - cs[i].r; if (d < m) m = d; }
    return m;
  }
  function spawnOrigin() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length) return [g9spawn[0] | 0, g9spawn[2] | 0, 'g9spawn']; } catch (_) {}
    try { var q = WIN.__qr1398; if (q && q.spawn && q.spawn.length) return [q.spawn[0] | 0, (q.spawn[2] !== undefined ? q.spawn[2] : q.spawn[1]) | 0, 'qr']; } catch (_) {}
    try { if (typeof P !== 'undefined' && P) return [Math.floor(P.x), Math.floor(P.z), 'player']; } catch (_) {}
    return [W >> 1, D >> 1, 'center'];
  }
  function curve(ax, az, bx, bz, ph) {
    var L = Math.hypot(bx - ax, bz - az), N = Math.max(4, Math.ceil(L)), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, pts = [];
    var amp = Math.min(22, L * 0.1);
    for (var t = 0; t <= N; t++) { var f = t / N, tap = Math.sin(Math.PI * f), off = tap * (amp * Math.sin(f * 6.283 * 0.9 + ph) + amp * 0.4 * Math.sin(f * 6.283 * 2.3 + ph * 1.7)); pts.push([ax + ux * t + nx * off, az + uz * t + nz * off]); }
    for (var p = 0; p < 3; p++) for (var i = 1; i < pts.length - 1; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4; pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; }
    return pts;
  }
  var PATHS = null;
  function buildPathMask(sx, sz, cs) {
    PATHS = new Uint8Array(W * D);
    function stamp(pts) {
      for (var i = 0; i < pts.length; i++) {
        var px = Math.round(pts[i][0]), pz = Math.round(pts[i][1]);
        for (var dx = -4; dx <= 4; dx++) for (var dz = -4; dz <= 4; dz++) {
          var x = px + dx, z = pz + dz; if (x < 0 || z < 0 || x >= W || z >= D) continue;
          PATHS[x * D + z] = 1;
        }
      }
    }
    var ph = 0.7;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], L = Math.hypot(c.x - sx, c.z - sz); if (L < c.r + 14) continue;
      var ux = (c.x - sx) / L, uz = (c.z - sz) / L;
      stamp(curve(sx + 0.5 + ux * 4, sz + 0.5 + uz * 4, c.x - ux * (c.r + 3), c.z - uz * (c.r + 3), ph += 1.3));
    }
    var spots = [[-16, 4], [13, -9], [17, 6], [11, 16]];
    for (i = 0; i < spots.length; i++) stamp(curve(sx + 0.5, sz + 0.5, sx + 0.5 + spots[i][0], sz + 0.5 + spots[i][1], ph += 0.9));
  }
  function onPath(x, z) { return !!(PATHS && x >= 0 && z >= 0 && x < W && z < D && PATHS[x * D + z]); }

  var OTHERS = [];
  function gatherOthers() {
    OTHERS = [];
    function add(list, defR) {
      if (!list || !list.length) return;
      for (var i = 0; i < list.length; i++) {
        var q = list[i]; if (!q) continue;
        var x = q.x, z = q.z; if (typeof x !== 'number' || typeof z !== 'number') continue;
        var r = typeof q.r === 'number' ? q.r : (typeof q.radius === 'number' ? q.radius : defR);
        if (q.type === 'ridge' || q.kind === 'ridge') r = Math.max(r, 30);
        OTHERS.push({ x: x, z: z, r: r });
      }
    }
    var names = ['__landmarks350', '__landmarks347', '__livingHighlands360', '__dramaticHighlands361', '__auroraBrochs362', '__glensWeirs363'];
    for (var n = 0; n < names.length; n++) {
      try {
        var api = WIN[names[n]]; if (!api || typeof api.stats !== 'function') continue;
        var s = api.stats(); if (!s) continue;
        add(s.landmarks, 9); add(s.points, 9);
      } catch (_) {}
    }
  }
  function occupy(x, z, rad) {
    if (!OCC) return;
    var R = Math.ceil(rad);
    for (var dx = -R; dx <= R; dx++) for (var dz = -R; dz <= R; dz++) {
      if (dx * dx + dz * dz > rad * rad) continue;
      var xx = x + dx, zz = z + dz;
      if (xx < 0 || zz < 0 || xx >= W || zz >= D) continue;
      OCC[xx * D + zz] = 1;
    }
  }
  function occupied(x, z) { return !!(OCC && x >= 0 && z >= 0 && x < W && z < D && OCC[x * D + z]); }
  function nearOther(x, z, r) {
    for (var i = 0; i < OTHERS.length; i++) { var o = OTHERS[i]; if (Math.hypot(x - o.x, z - o.z) < o.r + r + 4) return true; }
    return false;
  }

  var TOUCH = null, OCC = null, modified = 0, skippedProt = 0;
  var MINSP = Infinity, MINCC = Infinity;
  function put(x, y, z, v) {
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= H - 6) return false;
    var i = ID(x, y, z);
    if (isPlaced(i)) { skippedProt++; return false; }
    var o = world[i];
    if (o === v) return false;
    if (o && !NAT[o] && !PLANTB[o]) { skippedProt++; return false; }
    world[i] = v; modified++;
    TOUCH[x * D + z] = 1;
    forgetCol(x, z);
    var ds = Math.hypot(x - ORIGIN[0], z - ORIGIN[1]); if (ds < MINSP) MINSP = ds;
    var dc = castleClear(CS, x, z); if (dc < MINCC) MINCC = dc;
    return true;
  }

  var SEA = 41, CS = [], ORIGIN = [0, 0], MARGIN = 8;
  var CAIRNS = [], BOULDERS = [], REEDS = [], TRAILCELLS = [];

  function regionAt(x, z) {
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || '');
    } catch (_) {}
    return '';
  }
  function discCenter() {
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; }
    } catch (_) {}
    return [W / 2, D / 2];
  }
  function discRadii() {
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.radii === 'function') return dm.radii();
    } catch (_) {}
    return null;
  }

  function columnSafe(x, z, spawnMin, castleMin) {
    if (x < MARGIN || z < MARGIN || x >= W - MARGIN || z >= D - MARGIN) { U._cs='margin'; return null; }
    if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < spawnMin) { U._cs="spawn"; return null; }
    if (castleClear(CS, x, z) < castleMin) { U._cs="castle"; return null; }
    if (onPath(x, z)) { U._cs="path"; return null; }
    if (occupied(x, z)) { U._cs="occ"; return null; }
    var ci = colInfo(x, z);
    if (ci.prot || ci.tree || ci.top < 1) { U._cs=ci.prot?"prot":(ci.tree?"tree":"top"); return null; }
    return ci;
  }
  function footprintOK(cx, cz, R, spawnMin, castleMin, allowWater) {
    var lo = Infinity, hi = -Infinity, n = 0, land = 0;
    for (var x = cx - R - 1; x <= cx + R + 1; x++) for (var z = cz - R - 1; z <= cz + R + 1; z++) {
      if (Math.hypot(x - cx, z - cz) > R + 1.2) continue;
      var ci = columnSafe(x, z, spawnMin, castleMin);
      if (!ci) { U._why=U._cs||"unsafe"; return null; }
      if (ci.top <= SEA) { if (!allowWater) return null; }
      else land++;
      if (!allowWater && ci.surf === WATER) return null;
      if (ci.top < lo) lo = ci.top;
      if (ci.top > hi) hi = ci.top;
      n++;
    }
    if (!n) return null;
    if (nearOther(cx, cz, R)) { U._why='other'; return null; }
    for (var p = 0; p < U.points.length; p++) { var q = U.points[p]; if (Math.hypot(cx - q.x, cz - q.z) < (q.r || 8) + R + 6) return null; }
    return { lo: lo, hi: hi, land: land, n: n };
  }

  function setColumnTop(x, z, newTop, fill, surface) {
    var ci = colInfo(x, z);
    if (ci.top < 1) return;
    var y;
    if (newTop > ci.top) {
      for (y = ci.top + 1; y <= newTop; y++) put(x, y, z, y === newTop ? surface : fill);
      for (y = newTop + 1; y <= Math.min(H - 7, newTop + 4); y++) {
        var b = B(x, y, z);
        if (b > 0 && (PLANTB[b] || b === SNOWB)) put(x, y, z, AIR);
      }
    } else if (newTop < ci.top) {
      for (y = ci.top; y > newTop; y--) {
        var bb = B(x, y, z);
        if (bb > 0 && (NAT[bb] || PLANTB[bb])) put(x, y, z, AIR);
      }
      put(x, newTop, z, surface);
    } else {
      put(x, newTop, z, surface);
    }
  }

  /* ================= Feature 1: snowy Highland peaks ================= */
  function peakScoreRegion(x, z) {
    var reg = regionAt(x, z);
    if (!reg) return 0;
    if (reg === 'scots_pine') return 40;
    if (reg === 'birch_woods') return 8;
    if (reg === 'ice_wall' || reg === 'outer_realms' || reg === 'space' || reg === 'ocean') return -80;
    return -6;
  }
  function markBoulder(x, z) {
    var ci = colInfo(x, z);
    if (ci.top < 2 || ci.prot || ci.tree) return;
    if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 36) return;
    if (castleClear(CS, x, z) < 24) return;
    put(x, ci.top, z, MOSS);
  }
  function buildPeaks(seed) {
    var cand = [], step = W >= 700 ? 8 : 4, x, z;
    var disc = !!regionAt(W >> 1, D >> 1) || !!(WIN.__discMap364 && WIN.__discMap364.built);
    for (x = 18; x < W - 18; x += step) for (z = 18; z < D - 18; z += step) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 56) continue;
      if (castleClear(CS, x, z) < 42) continue;
      var ci = colInfo(x, z);
      if (ci.top < SEA + 6 || ci.prot || ci.tree) continue;
      var northBias = disc ? 0 : (1 - z / D) * 10;
      var score = ci.top + northBias + peakScoreRegion(x, z) + hsh(x, z, seed) * 2;
      if (disc && peakScoreRegion(x, z) < 20 && ci.surf !== T.STONE && ci.surf !== SNOWB) continue;
      cand.push({ x: x, z: z, score: score, top: ci.top });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var want = W >= 700 ? 4 : 3, made = 0;
    for (var c = 0; c < cand.length && made < want; c++) {
      var p = cand[c];
      var R = 9 + Math.floor(hsh(p.x, p.z, seed + 3) * 4);
      var fp = footprintOK(p.x, p.z, R, 36, 24, false);
      if (!fp) continue;
      if (fp.hi - fp.lo > 18) continue;
      var base = fp.lo;
      var peakH = clamp(11 + Math.floor(hsh(p.x, p.z, seed + 9) * 6), 10, Math.max(10, H - 10 - base));
      if (base + peakH >= H - 8) peakH = H - 9 - base;
      if (peakH < 8) continue;
      var summit = base;
      for (x = p.x - R; x <= p.x + R; x++) for (z = p.z - R; z <= p.z + R; z++) {
        var dx = x - p.x, dz = z - p.z;
        var ang = Math.atan2(dz, dx);
        var jag = 0.78 + 0.22 * ridged(Math.cos(ang) * 2.2 + 3, Math.sin(ang) * 2.2, seed + 5);
        var d = Math.hypot(dx, dz) / (R * jag);
        if (d > 1) continue;
        if (occupied(x, z)) continue;
        var ci2 = columnSafe(x, z, 36, 24);
        if (!ci2) continue;
        var ridge = ridged(x * 0.11, z * 0.11, seed + 7);
        var rise = Math.round(Math.pow(1 - d, 1.15) * peakH * (0.72 + 0.38 * ridge));
        if (rise < 1) continue;
        var newTop = Math.max(ci2.top, base + rise);
        if (newTop >= H - 7) newTop = H - 8;
        if (newTop <= ci2.top && d > 0.35) continue;
        var rel = (newTop - base) / peakH;
        var surf;
        if (rel > 0.72 || (rel > 0.52 && ridge > 0.45)) surf = SNOWB;
        else if (ridge > 0.62 || rel > 0.42) surf = (hsh(x, z, seed + 11) < 0.45) ? T.COBBLE : T.STONE;
        else surf = (hsh(x, z, seed + 13) < 0.25) ? T.COBBLE : T.STONE;
        if (rel > 0.58 && rel <= 0.72 && hsh(x, z, seed + 17) < 0.55) surf = SNOWB;
        setColumnTop(x, z, newTop, T.STONE, surf);
        if (newTop > summit) summit = newTop;
      }
      occupy(p.x, p.z, R + 2);
      U.points.push({ kind: 'peak', type: 'peak', x: p.x, y: summit, z: p.z, r: R + 2 });
      if (hsh(p.x, p.z, seed + 21) < 0.9) {
        markBoulder(Math.round(p.x + 2.5), Math.round(p.z + 1.5));
        BOULDERS.push({ x: p.x + 2.5, y: summit - 1, z: p.z + 1.5, s: 0.9 + hsh(p.x, p.z, 4) * 0.5, yaw: hsh(p.x, p.z, 8) * 6.28 });
      }
      markBoulder(Math.round(p.x - 3.2), Math.round(p.z - 2.2));
      BOULDERS.push({ x: p.x - 3.2, y: Math.max(base + 2, summit - 4), z: p.z - 2.2, s: 0.7 + hsh(p.z, p.x, 6) * 0.4, yaw: hsh(p.z, p.x, 2) * 6.28 });
      made++;
    }
    U.peaksBuilt = made;
  }

  /* ================= Feature 2: Snowdonia switchback trails ================= */
  function trailRegionOK(x, z) {
    var reg = regionAt(x, z);
    if (!reg) return true;
    if (reg === 'snowdonia') return true;
    return false;
  }
  function buildTrails(seed) {
    var cand = [], step = W >= 700 ? 7 : 4, x, z;
    var disc = !!(WIN.__discMap364 && WIN.__discMap364.regionAt);
    for (x = 22; x < W - 22; x += step) for (z = 22; z < D - 22; z += step) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 52) continue;
      if (castleClear(CS, x, z) < 40) continue;
      if (disc && !trailRegionOK(x, z)) continue;
      var ci = colInfo(x, z);
      if (ci.top < SEA + 5 || ci.prot || ci.tree) continue;
      var rocky = ci.surf === T.STONE || ci.surf === T.COBBLE || ci.surf === SLATE || ci.surf === SNOWB || ci.surf === T.HEATHER || ci.surf === GRAVEL;
      if (!rocky && disc) continue;
      var gx = colInfo(Math.min(W - 2, x + 8), z).top - colInfo(Math.max(1, x - 8), z).top;
      var gz = colInfo(x, Math.min(D - 2, z + 8)).top - colInfo(x, Math.max(1, z - 8)).top;
      var slope = Math.hypot(gx, gz);
      if (slope < 4) continue;
      cand.push({ x: x, z: z, score: slope * 2 + ci.top * 0.15 + (regionAt(x, z) === 'snowdonia' ? 30 : 0) + hsh(x, z, seed + 4), gx: gx, gz: gz, top: ci.top });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    U._trailCand = cand.length;
    var want = 2, made = 0;
    for (var c = 0; c < cand.length && made < want; c++) {
      var p = cand[c];
      var fp = footprintOK(p.x, p.z, 16, 36, 24, false);
      if (!fp) { U._rejFp=(U._rejFp||0)+1; U._whyCount=U._whyCount||{}; U._whyCount[U._why||"points"]= (U._whyCount[U._why||"points"]||0)+1; U._why=null; continue; }
      var gl = Math.hypot(p.gx, p.gz) || 1;
      var ux = p.gx / gl, uz = p.gz / gl;
      if (gl < 0.001) { ux = 1; uz = 0; }
      var lx = -uz, lz = ux;
      var legs = 5, legLen = 12, riseGap = 5;
      var startX = p.x - ux * 12, startZ = p.z - uz * 12;
      var nodes = [];
      var cx = startX, cz = startZ;
      nodes.push([cx, cz]);
      for (var leg = 0; leg < legs; leg++) {
        var side = (leg % 2 === 0) ? 1 : -1;
        cx += lx * side * legLen;
        cz += lz * side * legLen;
        nodes.push([cx, cz]);
        if (leg < legs - 1) {
          cx += ux * riseGap;
          cz += uz * riseGap;
          nodes.push([cx, cz]);
        }
      }
      var cells = [];
      var seen = {};
      function addCell(px, pz) {
        var ix = Math.round(px), iz = Math.round(pz);
        var k = ix + ',' + iz;
        if (seen[k]) return;
        seen[k] = 1;
        cells.push([ix, iz]);
      }
      for (var n = 0; n < nodes.length - 1; n++) {
        var ax = nodes[n][0], az = nodes[n][1], bx = nodes[n + 1][0], bz = nodes[n + 1][1];
        var L = Math.hypot(bx - ax, bz - az), N = Math.max(1, Math.ceil(L * 1.4));
        for (var t = 0; t <= N; t++) {
          var f = t / N;
          var px = ax + (bx - ax) * f, pz = az + (bz - az) * f;
          addCell(px, pz);
          addCell(px + lx * 0.9, pz + lz * 0.9);
        }
      }
      var ok = cells.length >= 24, tops = [];
      if (!ok) { U._rejCells=(U._rejCells||0)+1; U._cells=cells.length; continue; }
      for (var i = 0; i < cells.length; i++) {
        var ci3 = columnSafe(cells[i][0], cells[i][1], 36, 24);
        if (!ci3 || ci3.top <= SEA) { ok = false; break; }
        tops.push(ci3.top);
      }
      if (!ok) { U._rejSafe=(U._rejSafe||0)+1; continue; }
      var startTop = tops[0], endTop = tops[tops.length - 1];
      var climb = clamp(Math.round(cells.length / 7), 6, 16);
      if (endTop > startTop + 3) climb = clamp(endTop - startTop, 6, 18);
      var heights = [];
      for (i = 0; i < cells.length; i++) {
        var f2 = i / Math.max(1, cells.length - 1);
        heights.push(Math.round(startTop + f2 * climb));
      }
      for (var pass = 0; pass < 3; pass++) {
        for (i = 1; i < heights.length; i++) {
          if (heights[i] > heights[i - 1] + 1) heights[i] = heights[i - 1] + 1;
          if (heights[i] < heights[i - 1] - 1) heights[i] = heights[i - 1] - 1;
        }
      }
      var maxStep = 0;
      for (i = 1; i < heights.length; i++) maxStep = Math.max(maxStep, Math.abs(heights[i] - heights[i - 1]));
      if (maxStep > 1) continue;
      var surfTrail = (made % 2 === 0) ? SLATE : T.COBBLE;
      var mid = cells[cells.length >> 1];
      for (i = 0; i < cells.length; i++) {
        var tx = cells[i][0], tz = cells[i][1], th = heights[i];
        if (th >= H - 8) th = H - 9;
        var mat = (i % 5 === 0) ? T.COBBLE : surfTrail;
        setColumnTop(tx, tz, th, T.STONE, mat);
        for (var y = th + 1; y <= th + 3; y++) {
          var ab = B(tx, y, tz);
          if (ab > 0 && (NAT[ab] || PLANTB[ab]) && ab !== WATER) put(tx, y, tz, AIR);
        }
        TRAILCELLS.push([tx, th, tz]);
        occupy(tx, tz, 1.2);
      }
      /* low dry-stone retaining edges on the downhill side */
      for (i = 2; i < cells.length - 2; i += 1) {
        var ex = Math.round(cells[i][0] - ux * 2), ez = Math.round(cells[i][1] - uz * 2);
        if (occupied(ex, ez)) continue;
        var ec = columnSafe(ex, ez, 36, 24);
        if (!ec) continue;
        var edgeTop = heights[i] + 1;
        if (ec.top <= heights[i] + 1) setColumnTop(ex, ez, Math.max(ec.top, edgeTop), T.STONE, hsh(ex, ez, seed) < 0.5 ? T.COBBLE : T.STONE);
      }
      var cairnIdx = [Math.floor(cells.length * 0.18), Math.floor(cells.length * 0.48), Math.floor(cells.length * 0.78)];
      for (var k = 0; k < cairnIdx.length; k++) {
        var cc = cells[cairnIdx[k]];
        var sx = Math.round(cc[0] + lx * 2.2), sz = Math.round(cc[1] + lz * 2.2);
        var sc = columnSafe(sx, sz, 36, 24);
        if (!sc) {
          var raw = colInfo(sx, sz);
          if (raw.top > 1 && !raw.prot && !raw.tree && Math.hypot(sx - ORIGIN[0], sz - ORIGIN[1]) >= 36 && castleClear(CS, sx, sz) >= 24 && !onPath(sx, sz)) sc = raw;
        }
        var cy = heights[cairnIdx[k]] + 1;
        if (sc) {
          if (sc.top - 1 >= 1) put(sx, sc.top - 1, sz, MOSS);
          put(sx, sc.top, sz, SLATE);
          cy = Math.max(sc.top, heights[cairnIdx[k]]) + 1;
        }
        CAIRNS.push({ x: sx + 0.5, y: cy, z: sz + 0.5, yaw: hsh(sx, sz, seed) * 6.28, s: 0.85 + hsh(sx, sz, 3) * 0.3 });
      }
      occupy(p.x, p.z, 8);
      U.points.push({ kind: 'trail', type: 'trail', x: mid[0], y: heights[cells.length >> 1], z: mid[1], r: 14 });
      U.trailMaxStep = Math.max(U.trailMaxStep, maxStep);
      made++;
    }
    U.trailsBuilt = made;
  }

  /* ================= Feature 3: lush outer-ring river valleys ================= */
  function riverRegionOK(x, z) {
    var reg = regionAt(x, z);
    if (!reg) return true;
    return reg === 'outer_continent';
  }
  function buildRivers(seed) {
    var cand = [], step = W >= 700 ? 8 : 5, x, z;
    var disc = !!(WIN.__discMap364 && WIN.__discMap364.regionAt);
    var ctr = discCenter();
    var radii = discRadii();
    for (x = 16; x < W - 16; x += step) for (z = 16; z < D - 16; z += step) {
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 48) continue;
      if (castleClear(CS, x, z) < 36) continue;
      if (disc && !riverRegionOK(x, z)) continue;
      var ci = colInfo(x, z);
      if (ci.prot || ci.tree || ci.top < SEA + 1) continue;
      if (ci.top > SEA + 14) continue;
      var grassy = ci.surf === T.GRASS || ci.surf === T.HEATHER || ci.surf === T.DIRT || ci.surf === T.PEAT || ci.surf === 142;
      if (!grassy && ci.surf !== T.STONE) continue;
      var rr = Math.hypot(x - ctr[0], z - ctr[1]);
      if (!disc) {
        var edge = Math.min(x, z, W - 1 - x, D - 1 - z);
        if (edge > Math.min(W, D) * 0.28) continue;
      } else if (radii && rr > radii.iceIn - 8) continue;
      cand.push({ x: x, z: z, score: (grassy ? 8 : 0) + rr * 0.01 + hsh(x, z, seed + 6) * 3, top: ci.top });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var want = W >= 700 ? 3 : 2, made = 0;
    for (var c = 0; c < cand.length && made < want; c++) {
      var p = cand[c];
      var fp = footprintOK(p.x, p.z, 10, 36, 24, true);
      if (!fp) continue;
      var ang = Math.atan2(p.z - ctr[1], p.x - ctr[0]);
      var tx = -Math.sin(ang), tz = Math.cos(ang);
      if (!disc) { tx = 1; tz = 0.15; var tl = Math.hypot(tx, tz); tx /= tl; tz /= tl; }
      var nx = -tz, nz = tx;
      var len = 42 + Math.floor(hsh(p.x, p.z, seed + 8) * 16);
      var pts = [];
      var ok = true;
      for (var s = 0; s <= len; s++) {
        var wob = Math.sin(s * 0.16 + hsh(p.x, p.z, 2) * 6) * 5.5 + Math.sin(s * 0.07) * 3.2;
        var px = Math.round(p.x + tx * (s - len / 2) + nx * wob);
        var pz = Math.round(p.z + tz * (s - len / 2) + nz * wob);
        var ci4 = columnSafe(px, pz, 36, 24);
        if (!ci4) { ok = false; break; }
        if (disc && regionAt(px, pz) && regionAt(px, pz) !== 'outer_continent' && regionAt(px, pz) !== 'ocean') { ok = false; break; }
        pts.push([px, pz, ci4.top]);
      }
      if (!ok || pts.length < 20) continue;
      var bed = Infinity;
      for (var i = 0; i < pts.length; i++) if (pts[i][2] < bed) bed = pts[i][2];
      bed = clamp(bed - 1, SEA - 1, SEA + 8);
      if (bed < 2) bed = 2;
      var waterY = bed;
      for (i = 0; i < pts.length; i++) {
        var cx = pts[i][0], cz = pts[i][1];
        for (var dxr = -2; dxr <= 2; dxr++) for (var dzr = -2; dzr <= 2; dzr++) {
          if (dxr * dxr + dzr * dzr > 4.2) continue;
          var wx = cx + dxr, wz = cz + dzr;
          var wc = columnSafe(wx, wz, 36, 24);
          if (!wc && !occupied(wx, wz)) continue;
          if (!wc) { wc = colInfo(wx, wz); if (wc.prot || wc.tree || wc.top < 1) continue; if (Math.hypot(wx - ORIGIN[0], wz - ORIGIN[1]) < 36) continue; if (castleClear(CS, wx, wz) < 24) continue; if (onPath(wx, wz)) continue; }
          for (var y = wc.top; y > waterY; y--) {
            var b = B(wx, y, wz);
            if (b > 0 && (NAT[b] || PLANTB[b])) put(wx, y, wz, AIR);
          }
          put(wx, waterY, wz, WATER);
          if (waterY - 1 >= 1) put(wx, waterY - 1, wz, GRAVEL);
          occupy(wx, wz, 1);
        }
        for (var side = -1; side <= 1; side += 2) {
          var bx = Math.round(cx + nx * side * 3.4), bz = Math.round(cz + nz * side * 3.4);
          var bc = columnSafe(bx, bz, 36, 24);
          if (!bc && occupied(bx, bz)) {
            bc = colInfo(bx, bz);
            if (bc.prot || bc.tree || bc.top < 1) bc = null;
            if (bc && (Math.hypot(bx - ORIGIN[0], bz - ORIGIN[1]) < 36 || castleClear(CS, bx, bz) < 24 || onPath(bx, bz))) bc = null;
          }
          if (!bc || bc.surf === WATER) continue;
          if (B(bx, bc.top, bz) === WATER || B(bx, waterY, bz) === WATER) continue;
          var nearWater = false;
          for (var qx = -1; qx <= 1 && !nearWater; qx++) for (var qz = -1; qz <= 1 && !nearWater; qz++) if (B(bx + qx, waterY, bz + qz) === WATER && Math.abs(qx) + Math.abs(qz) === 0) nearWater = true;
          if (B(bx, waterY, bz) === WATER) continue;
          var bankTop = Math.max(bc.top, waterY + 1);
          if (bankTop > waterY + 3) bankTop = waterY + 2;
          var bm = hsh(bx, bz, seed + 19);
          var bmat = bm < 0.55 ? T.GRASS : (bm < 0.8 ? GRAVEL : T.STONE);
          setColumnTop(bx, bz, bankTop, T.DIRT, bmat);
          occupy(bx, bz, 0.6);
          if (i % 7 === 3 && side === 1) {
            if (bankTop - 1 >= 1) put(bx, bankTop - 1, bz, T.PEAT || 7);
            REEDS.push({ x: bx + 0.5, y: bankTop + 1, z: bz + 0.5, yaw: hsh(bx, bz, 5) * 6.28, s: 0.9 + hsh(bx, bz, 9) * 0.4 });
          }
          if (i % 9 === 4 && side === -1) {
            BOULDERS.push({ x: bx + 0.5, y: bankTop + 0.15, z: bz + 0.5, s: 0.65 + hsh(bx, bz, 1) * 0.35, yaw: hsh(bz, bx, 7) * 6.28 });
            put(bx, bankTop, bz, MOSS);
          }
        }
      }
      var mid = pts[pts.length >> 1];
      U.points.push({ kind: 'river', type: 'river', x: mid[0], y: waterY + 1, z: mid[1], r: 16 });
      made++;
    }
    U.riversBuilt = made;
  }

  /* ================= persistence marker ================= */
  var MARK = 144;
  function markerCells() { return [[4, 4], [W - 5, D - 5]]; }
  function hasMarker() {
    try { var m = markerCells(); return world[ID(m[0][0], 0, m[0][1])] === MARK && world[ID(m[1][0], 0, m[1][1])] === MARK; } catch (_) { return false; }
  }
  function writeMarker() {
    try { var m = markerCells(); world[ID(m[0][0], 0, m[0][1])] = MARK; world[ID(m[1][0], 0, m[1][1])] = MARK; U.markerWritten = 1; } catch (_) {}
  }

  function scanProps() {
    CAIRNS = []; BOULDERS = []; REEDS = [];
    U.points = [];
    for (var x = 2; x < W - 2; x++) for (var z = 2; z < D - 2; z++) {
      var ci = colInfo(x, z);
      if (ci.top < 2) continue;
      var surf = ci.surf;
      var below = B(x, ci.top - 1, z);
      if (surf === MOSS) {
        BOULDERS.push({ x: x + 0.5, y: ci.top + 0.2, z: z + 0.5, s: 0.75, yaw: hsh(x, z, 7) * 6.28 });
      } else if (surf === SLATE && below === MOSS) {
        CAIRNS.push({ x: x + 0.5, y: ci.top + 1, z: z + 0.5, yaw: hsh(x, z, 3) * 6.28, s: 0.9 });
        U.points.push({ kind: 'trail', type: 'trail', x: x, y: ci.top, z: z, r: 8 });
      } else if ((surf === T.GRASS || surf === GRAVEL || surf === T.STONE) && below === (T.PEAT || 7)) {
        var wet = false;
        for (var dx = -3; dx <= 3 && !wet; dx++) for (var dz = -3; dz <= 3 && !wet; dz++) {
          for (var yy = Math.max(1, ci.top - 3); yy <= Math.min(H - 2, ci.top + 2); yy++) {
            if (B(x + dx, yy, z + dz) === WATER) { wet = true; break; }
          }
        }
        if (wet) REEDS.push({ x: x + 0.5, y: ci.top + 1, z: z + 0.5, yaw: hsh(x, z, 5) * 6.28, s: 1 });
      }
      if (surf === SNOWB && ci.top > SEA + 16) {
        var summit = true;
        for (var ax = -2; ax <= 2 && summit; ax++) for (var az = -2; az <= 2 && summit; az++) {
          if (!ax && !az) continue;
          var ot = colInfo(x + ax, z + az).top;
          if (ot > ci.top) summit = false;
        }
        if (summit) {
          var near = false;
          for (var p = 0; p < U.points.length; p++) if (U.points[p].kind === 'peak' && Math.hypot(x - U.points[p].x, z - U.points[p].z) < 16) near = true;
          if (!near) U.points.push({ kind: 'peak', type: 'peak', x: x, y: ci.top, z: z, r: 10 });
        }
      }
    }
  }

  function run() {
    var t0 = performance.now();
    buildSets();
    SEA = seaLevel();
    CS = castles(); U.castles = CS.length;
    var so = spawnOrigin();
    ORIGIN = [so[0], so[1]]; U.lockedOrigin = [so[0], so[1], so[2]];
    buildPathMask(ORIGIN[0], ORIGIN[1], CS);
    gatherOthers();
    U.mapMode = (WIN.__discMap364 && WIN.__discMap364.regionAt) ? 'disc' : 'terrain';
    var seed = 365 + ((typeof gSeed !== 'undefined' ? gSeed | 0 : 0) & 65535);
    TOUCH = new Uint8Array(W * D); OCC = new Uint8Array(W * D);
    TOP = new Int16Array(W * D); TOP.fill(-32768); FLAGS = new Uint8Array(W * D);
    modified = 0; skippedProt = 0; MINSP = Infinity; MINCC = Infinity;
    U.points = []; CAIRNS = []; BOULDERS = []; REEDS = []; TRAILCELLS = [];
    U.peaksBuilt = U.trailsBuilt = U.riversBuilt = 0; U.trailMaxStep = 0;
    try { buildTrails(seed); } catch (e) { ERR('trails', e); }
    try { buildPeaks(seed); } catch (e) { ERR('peaks', e); }
    try { buildRivers(seed); } catch (e) { ERR('rivers', e); }
    var chunks = {}, nc = 0, CHv = (typeof CH === 'number' && CH > 0) ? CH : 26;
    for (var x = 0; x < W; x++) for (var z = 0; z < D; z++) if (TOUCH[x * D + z]) {
      try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
      var ck = Math.floor(x / CHv) + ',' + Math.floor(z / CHv); if (!chunks[ck]) { chunks[ck] = 1; nc++; }
    }
    U.chunksDirtied = nc;

    U.blocksModified = modified;
    U.protectedBlocksSkipped = skippedProt;
    if (modified > 0) writeMarker();
    U.minSpawnDist = isFinite(MINSP) ? +MINSP.toFixed(1) : null;
    U.minCastleClearance = isFinite(MINCC) ? +MINCC.toFixed(1) : null;
    U.runs++;
    U.ms = Math.round(performance.now() - t0);
    placeProps();
  }

  /* ================= instanced props ================= */
  var THREE_ = null, cairnMesh = null, boulderMesh = null, reedMesh = null, hooked = false;
  function canvasTex(TH, paint) {
    var c = WIN.document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    paint(g);
    var tx = new TH.CanvasTexture(c);
    tx.minFilter = TH.LinearFilter; tx.magFilter = TH.LinearFilter; tx.generateMipmaps = false;
    return tx;
  }
  function slatePaint(g) {
    for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
      var n = vnoise(x / 14, y / 14, 21) * 0.6 + hsh(x, y, 5) * 0.4;
      var v = 78 + n * 36;
      g.fillStyle = 'rgb(' + (v | 0) + ',' + ((v + 4) | 0) + ',' + ((v + 10) | 0) + ')';
      g.fillRect(x, y, 1, 1);
    }
    g.strokeStyle = 'rgba(40,44,50,0.35)';
    for (var i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 8 + i * 15); g.lineTo(128, 12 + i * 15); g.stroke(); }
  }
  function mossPaint(g) {
    for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
      var n = vnoise(x / 12, y / 12, 31);
      var moss = vnoise(x / 8, y / 8, 44);
      var r = 86 + n * 24, gg = 88 + n * 22, b = 84 + n * 18;
      if (moss > 0.55) { r = 62 + n * 16; gg = 96 + n * 28; b = 48 + n * 12; }
      g.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')';
      g.fillRect(x, y, 1, 1);
    }
  }
  function reedPaint(g) {
    g.fillStyle = '#3f6a32'; g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 18; i++) {
      var x = 4 + i * 7;
      g.strokeStyle = i % 3 === 0 ? '#6d8f3a' : '#2f5a28';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, 126); g.quadraticCurveTo(x + 3, 60, x - 2, 6); g.stroke();
    }
  }
  function boxGeo(TH, boxes) {
    var pos = [], nor = [], uv = [], idx = [];
    var faces = [
      [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
      [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
      [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
      [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
      [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
      [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]
    ];
    for (var b = 0; b < boxes.length; b++) {
      var bx = boxes[b];
      for (var f = 0; f < faces.length; f++) {
        var base = pos.length / 3;
        for (var i = 0; i < 4; i++) {
          var v = faces[f][1][i];
          pos.push(bx.x + v[0] * bx.w, bx.y + v[1] * bx.h, bx.z + v[2] * bx.d);
          nor.push(faces[f][0][0], faces[f][0][1], faces[f][0][2]);
          uv.push(v[0], v[1]);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    var geo = new TH.BufferGeometry();
    geo.setAttribute('position', new TH.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new TH.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }
  function cairnGeo(TH) {
    return boxGeo(TH, [
      { x: -0.42, y: 0, z: -0.36, w: 0.84, h: 0.28, d: 0.72 },
      { x: -0.32, y: 0.26, z: -0.28, w: 0.64, h: 0.24, d: 0.56 },
      { x: -0.22, y: 0.48, z: -0.2, w: 0.46, h: 0.22, d: 0.4 },
      { x: -0.14, y: 0.68, z: -0.12, w: 0.28, h: 0.2, d: 0.26 }
    ]);
  }
  function boulderGeo(TH) {
    return boxGeo(TH, [
      { x: -0.55, y: 0, z: -0.42, w: 1.1, h: 0.55, d: 0.86 },
      { x: -0.32, y: 0.38, z: -0.28, w: 0.7, h: 0.38, d: 0.58 },
      { x: 0.1, y: 0.05, z: -0.2, w: 0.48, h: 0.36, d: 0.5 }
    ]);
  }
  function reedGeo(TH) {
    return boxGeo(TH, [
      { x: -0.04, y: 0, z: -0.03, w: 0.08, h: 1.35, d: 0.06 },
      { x: 0.08, y: 0, z: 0.02, w: 0.06, h: 1.1, d: 0.05 },
      { x: -0.12, y: 0, z: 0.04, w: 0.05, h: 0.95, d: 0.05 },
      { x: 0.02, y: 0, z: -0.12, w: 0.05, h: 1.2, d: 0.05 }
    ]);
  }
  function fillInstances(TH, mesh, list, cap) {
    var dummy = new TH.Object3D();
    var n = Math.min(cap, list.length);
    for (var i = 0; i < n; i++) {
      var s = list[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw || 0, 0);
      var sc = s.s || 1;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    return n;
  }
  function placeProps() {
    THREE_ = WIN.THREE;
    if (!THREE_ || typeof scene === 'undefined' || !scene || !THREE_.InstancedMesh) return;
    try {
      if (!cairnMesh) {
        cairnMesh = new THREE_.InstancedMesh(cairnGeo(THREE_), new THREE_.MeshLambertMaterial({ map: canvasTex(THREE_, slatePaint) }), 12);
        cairnMesh.name = 'glx_firmament_cairns_365'; cairnMesh.frustumCulled = false; cairnMesh.count = 0; scene.add(cairnMesh);
        boulderMesh = new THREE_.InstancedMesh(boulderGeo(THREE_), new THREE_.MeshLambertMaterial({ map: canvasTex(THREE_, mossPaint) }), 24);
        boulderMesh.name = 'glx_firmament_boulders_365'; boulderMesh.frustumCulled = false; boulderMesh.count = 0; scene.add(boulderMesh);
        reedMesh = new THREE_.InstancedMesh(reedGeo(THREE_), new THREE_.MeshLambertMaterial({ map: canvasTex(THREE_, reedPaint), side: THREE_.DoubleSide }), 36);
        reedMesh.name = 'glx_firmament_reeds_365'; reedMesh.frustumCulled = false; reedMesh.count = 0; scene.add(reedMesh);
      }
      U.cairnsPlaced = fillInstances(THREE_, cairnMesh, CAIRNS, 12);
      U.bouldersPlaced = fillInstances(THREE_, boulderMesh, BOULDERS, 24);
      U.reedsPlaced = fillInstances(THREE_, reedMesh, REEDS, 36);
      U.drawCalls = (cairnMesh ? 1 : 0) + (boulderMesh ? 1 : 0) + (reedMesh ? 1 : 0);
    } catch (e) { ERR('mesh', e); }
  }
  function gate() {
    try {
      if (typeof started !== 'undefined' && !started) return 'menu';
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return 'dimension';
      if (typeof cityGen !== 'undefined' && cityGen) return 'city';
      var td = WIN.__tardisDim347; if (td && (td.active || td.inVortex)) return 'tardis';
      if (WIN.__tardisInterior || WIN.__inTardis) return 'tardis';
      if (typeof P !== 'undefined' && P && P.y < -8) return 'underground';
      if (WIN.__uw) return 'underwater';
      if (typeof camera !== 'undefined' && camera && typeof getB === 'function') {
        if (getB(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === WATER) return 'underwater';
      }
      if (typeof caveDepth === 'function' && typeof P !== 'undefined' && P) { try { if (caveDepth() > 6) return 'underground'; } catch (_) {} }
    } catch (_) {}
    return null;
  }
  function frame() {
    if (!cairnMesh && (CAIRNS.length || BOULDERS.length || REEDS.length)) placeProps();
    if (!cairnMesh) return;
    var why = gate();
    U.hideReason = why;
    var show = !why && overworld();
    var noFol = false;
    try { noFol = typeof SET !== 'undefined' && SET && !!SET.noFoliage; } catch (_) {}
    cairnMesh.visible = !!show;
    if (boulderMesh) boulderMesh.visible = !!show;
    if (reedMesh) reedMesh.visible = !!show && !noFol;
    U.propsVisible = show ? 1 : 0;
  }
  function hook() {
    if (hooked) return;
    try {
      if (typeof scene === 'undefined' || !scene) return;
      var prev = scene.onBeforeRender;
      scene.onBeforeRender = function () {
        try { if (typeof prev === 'function') prev.apply(this, arguments); } catch (_) {}
        try { frame(); } catch (e) { ERR('frame', e); }
      };
      hooked = true;
    } catch (e) { ERR('hook', e); }
  }

  var lastWorld = null, sessionSeen = 0, wasStarted = false;
  function worldKey() {
    var id = '';
    try { if (typeof current !== 'undefined' && current && current.id !== undefined) id = String(current.id); } catch (_) {}
    return W + 'x' + H + 'x' + D + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0) + ':' + id + ':s' + sessionSeen;
  }
  function tick() {
    U.ticks++;
    try {
      var st = false; try { st = typeof started !== 'undefined' && !!started; } catch (_) {}
      if (st && !wasStarted) sessionSeen++;
      wasStarted = st;
      hook();
      if (typeof SET !== 'undefined' && SET && SET.noFoliage) { frame(); return; }
      if (!ready() || !overworld()) { frame(); return; }
      if (mapPending()) { U.waitingForMap = 1; return; }
      U.waitingForMap = 0;
      var k = worldKey();
      if (world === lastWorld && U.worldKey === k) { U.walkChecks++; frame(); return; }
      lastWorld = world; U.worldKey = k;
      if (hasMarker()) {
        U.alreadyApplied++;
        buildSets();
        scanProps();
        placeProps();
        return;
      }
      run();
    } catch (e) { ERR('tick', e); }
  }

  function groundTop(x, z) {
    try { for (var y = H - 1; y >= 1; y--) { var b = world[ID(x, y, z)]; if (b && b !== WATER && !PLANTB_SAFE(b)) return y; } } catch (_) {}
    return SEA + 2;
  }
  function PLANTB_SAFE(b) { try { return (typeof PLANT !== 'undefined' && PLANT[b]) || isLeafLog(b); } catch (_) { return false; } }
  function teleportTo(index) {
    try {
      var pts = U.points; if (!pts.length || typeof P === 'undefined' || !P) return null;
      var i = ((index | 0) % pts.length + pts.length) % pts.length, q = pts[i];
      var dist = q.kind === 'peak' ? 22 : 14;
      var bx = q.x + dist * 0.72, bz = q.z + dist * 0.72;
      var g = groundTop(Math.floor(bx), Math.floor(bz));
      P.x = bx; P.z = bz; P.y = Math.max(g, q.y) + 2.6;
      var dx = q.x - P.x, dz = q.z - P.z, dy = (q.y + 2) - (P.y + 1.6);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      return { index: i, point: q, viewer: { x: P.x, y: P.y, z: P.z } };
    } catch (e) { ERR('teleport', e); return null; }
  }
  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    o.points = U.points.slice();
    return JSON.parse(JSON.stringify(o));
  };
  U.teleportTo = teleportTo;
  U.tick = tick;

  setTimeout(tick, 1400);
  setInterval(tick, 5000);
})(typeof window !== 'undefined' ? window : this);
