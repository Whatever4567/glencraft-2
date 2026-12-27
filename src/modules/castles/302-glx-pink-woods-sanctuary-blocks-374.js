
/* GLX-PINK-WOODS-SANCTUARY-BLOCKS-374: Pink Woods Blossom Courtyard & Stone Bridge built from REAL 1x1x1 Glencraft world blocks.
   - Arched stone bridge (stepped stone-brick & mossy-cobble arch, weathered parapets, lantern end-posts) over a winding Pink Woods stream
   - Terraced two-level flagstone & mossy-stone blossom courtyard with carved balustrades, mossy retaining walls, reflecting basins and 4 solid-block pink blossom trees
   - Lantern-lit open-sided octagonal ancient stone pavilion on a stepped mossy dais at the crown of the upper terrace, stepped pagoda roof, carved bench & contemplation basin
   Placed in the Pink Woods (Heather Moor region 'heather_moor' on the Firmament disc map).
   Lazy proximity stamping: nothing is written until the player comes within ~120 blocks (or teleportTo() is called).
   Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noPinkSanctuary374=1, window.__noPinkSanctuary374, localStorage.glen_nopinksanctuary374 === '1'. */
(function glxPinkWoodsSanctuaryBlocks374(WIN) {
  'use strict';
  if (!WIN || WIN.__pinkSanctuary374) return;

  var U = WIN.__pinkSanctuary374 = {
    ver: 'pink-woods-sanctuary-blocks-374', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, bridgeBlocks: 0, courtyardBlocks: 0, pavilionBlocks: 0, streamBlocks: 0, treeBlocks: 0, lanternBlocks: 0,
    blossomTrees: 0, basins: 0, outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 120, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noPinkSanctuary374) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noPinkSanctuary374=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nopinksanctuary374') === '1') return true; } catch (_) {}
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

  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var target, disc = discOn();
    if (disc) {
      var c = discCenter(), s = discScale();
      /* Pink Woods = Heather Moor region, centre spot local (30, -80) on __discMap364 */
      target = [Math.round(c[0] + 30 * s), Math.round(c[1] - 80 * s)];
      U.mapMode = 'disc';
      U.region = regionAt(target[0], target[1]);
    } else {
      var px = SP ? SP[0] : W / 2, pz = SP ? SP[1] : D / 2;
      target = [Math.round(clamp(px + 72, 4, W - 5)), Math.round(clamp(pz + 72, 4, D - 5))];
      U.mapMode = 'fallback';
      U.region = 'woodland';
    }
    var best = null, bestScore = Infinity;
    var maxR = disc ? 70 : 80;
    for (var r = 0; r <= maxR; r += 3) {
      var n = r === 0 ? 1 : Math.max(8, Math.round(r * 1.6));
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2;
        var cx = Math.round(target[0] + Math.cos(a) * r), cz = Math.round(target[1] + Math.sin(a) * r);
        if (!disc && (cx < 3 || cz < 3 || cx > W - 4 || cz > D - 4)) continue;
        if (spawnDist(cx, cz) < 40 + FOOT * 0.5) continue;
        if (clearOfCastles(cx, cz) < 36 + FOOT * 0.5) continue;
        if (roadHits(cx, cz) > 0) continue;
        if (disc) {
          /* keep the whole footprint inside the Pink Woods region */
          var inside = true;
          var probes = [[0, 0], [26, 0], [-26, 0], [0, 28], [0, -28], [20, 22], [-20, 22], [20, -22], [-20, -22]];
          for (var p = 0; p < probes.length; p++) if (regionAt(cx + probes[p][0], cz + probes[p][1]) !== 'heather_moor') { inside = false; break; }
          if (!inside) continue;
        }
        var fs = flatScore(cx, cz), ws = wetScore(cx, cz);
        var score = fs * 6 + ws * 8 + r;
        if (score < bestScore) { bestScore = score; best = [cx, cz]; }
      }
      if (best && bestScore < r + 6) break;
    }
    if (!best) {
      /* relaxed: drop the region lock but keep spawn / castle / road clearance */
      for (var r2 = 0; r2 <= 140 && !best; r2 += 4) {
        var n2 = r2 === 0 ? 1 : Math.max(8, Math.round(r2 * 1.2));
        for (var i2 = 0; i2 < n2; i2++) {
          var a2 = i2 / n2 * Math.PI * 2;
          var cx2 = Math.round(target[0] + Math.cos(a2) * r2), cz2 = Math.round(target[1] + Math.sin(a2) * r2);
          if (spawnDist(cx2, cz2) < 40 + FOOT * 0.5 || clearOfCastles(cx2, cz2) < 36 + FOOT * 0.5 || roadHits(cx2, cz2) > 0) continue;
          if (disc && regionAt(cx2, cz2) !== 'heather_moor') continue;
          best = [cx2, cz2]; break;
        }
      }
      U.placementMode = 'clearing_shifted';
    }
    if (!best) { best = target; U.placementMode = 'target_relaxed'; }
    else if (!U.placementMode) U.placementMode = (best[0] === target[0] && best[1] === target[1]) ? (disc ? 'pink_woods_centre' : 'woodland_clearing') : (disc ? 'pink_woods_clearing' : 'woodland_clearing');
    if (disc) U.region = regionAt(best[0], best[1]);
    U.minSpawnDist = +spawnDist(best[0], best[1]).toFixed(1);
    var cc = clearOfCastles(best[0], best[1]);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return best;
  }

  /* ---------- blueprint (local coords; y relative to floor FY; floor surface block sits at rel 0) ---------- */
  var PLAN = new Map();
  var KIND = new Map();
  var SURF = new Map();   /* column -> [rel surface height, block] */
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function S(x, z, h, b) { SURF.set(x + ',' + z, [h, b]); }
  function Sg(x, z) { return SURF.get(x + ',' + z); }

  var HX = 30, ZN = -31, ZS = 32;
  function streamC(x) { return 16 + Math.round(2.2 * Math.sin(x * 0.11 + 0.6) + 0.9 * Math.sin(x * 0.27)); }
  function inFoot(x, z) {
    if (Math.abs(x) > HX || z < ZN || z > ZS) return false;
    var cx = Math.max(0, Math.abs(x) - 22), cz = z > 22 ? z - 22 : (z < -22 ? -22 - z : 0);
    return Math.hypot(cx, cz) <= 9.5;
  }
  function edgeDist(x, z) {
    /* crude distance to footprint edge for blending */
    var d = 99;
    for (var r = 0; r < 12; r++) {
      if (!inFoot(x + r, z) || !inFoot(x - r, z) || !inFoot(x, z + r) || !inFoot(x, z - r)) { d = r; break; }
    }
    return d;
  }

  function stoneMix(x, y, z, salt) {
    var course = ((y % 4) + 4) % 4;
    var h = hsh(Math.floor(x / 2) * 3 + y, Math.floor(z / 2) * 5, salt || 5);
    if (course === 0 && h > 0.5) return COBBLE;
    if (h > 0.90) return SLATE;
    if (h < 0.18) return BRICK;
    return MOSSY;
  }
  function flagMix(x, z, salt) {
    var p = hsh(Math.floor((x + 40) / 2), Math.floor((z + 40) / 2), salt || 3);
    var h = hsh(x, z, (salt || 3) + 1);
    if (p < 0.46) return h > 0.8 ? MOSSY : BRICK;
    if (p < 0.70) return h > 0.75 ? BRICK : WHITE;
    if (p < 0.88) return h > 0.7 ? MOSSY : COBBLE;
    return h > 0.5 ? MOSSY : MOSSB;
  }
  function groundMix(x, z) {
    var p = hsh(Math.floor((x + 50) / 3), Math.floor((z + 50) / 3), 71);
    var h = hsh(x, z, 72);
    if (p > 0.80) return h > 0.5 ? MOSS : MOSSB;
    if (p < 0.16) return h > 0.45 ? HEATHER : GRASS;
    return h > 0.9 ? MOSS : GRASS;
  }

  /* bridge deck walking-surface height per z */
  var DECK = { 28: 0, 27: 1, 26: 1, 25: 2, 24: 2, 23: 3, 22: 3, 21: 4, 20: 4, 19: 5, 18: 5, 17: 5, 16: 5, 15: 5, 14: 5, 13: 5, 12: 4, 11: 4, 10: 3, 9: 3, 8: 2, 7: 2, 6: 1 };
  function isStream(x, z) { var c = streamC(x); return Math.abs(z - c) <= 1; }
  function isBank(x, z) { var c = streamC(x); var d = Math.abs(z - c); return d === 2 || d === 3; }

  var LOWER = function (x, z) { return z >= 0 && z <= 7 && Math.abs(x) <= 17; };
  var UPPER = function (x, z) { return z >= -19 && z <= -1 && Math.abs(x) <= 15; };
  var PAV = { x: 0, z: -11 };
  function oct(dx, dz, r) { dx = Math.abs(dx); dz = Math.abs(dz); return dx <= r && dz <= r && dx + dz <= Math.round(r * 1.5); }

  var TREES = [[-13, 3, 0], [13, 3, 1], [-12, -16, 2], [12, -16, 3]];
  var BASINS = [[-16, -10, 2, 5], [10, 16, 2, 5]];
  function inBasin(x, z) {
    for (var i = 0; i < BASINS.length; i++) { var b = BASINS[i]; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) return true; }
    return false;
  }
  function basinRim(x, z) {
    for (var i = 0; i < BASINS.length; i++) {
      var b = BASINS[i];
      if (x >= b[0] - 1 && x <= b[1] + 1 && z >= b[2] - 1 && z <= b[3] + 1 && !inBasin(x, z)) return true;
    }
    return false;
  }

  function buildGround() {
    SURF = new Map();
    for (var x = -HX - 12; x <= HX + 12; x++) for (var z = ZN - 12; z <= ZS + 12; z++) {
      if (!inFoot(x, z)) continue;
      var c = streamC(x), d = Math.abs(z - c);
      if (d <= 1) { S(x, z, -1, WATER); continue; }
      if (d === 2) { S(x, z, 0, hsh(x, z, 81) > 0.45 ? MOSSB : (hsh(x, z, 82) > 0.5 ? MOSSY : COBBLE)); continue; }
      if (d === 3) { S(x, z, 0, hsh(x, z, 83) > 0.55 ? MOSSB : groundMix(x, z)); continue; }
      if (LOWER(x, z)) {
        if (inBasin(x, z)) { S(x, z, 0, WATER); continue; }
        if (basinRim(x, z)) { S(x, z, 1, hsh(x, z, 84) > 0.3 ? WHITE : BRICK); continue; }
        S(x, z, 1, flagMix(x, z, 4)); continue;
      }
      if (UPPER(x, z)) { S(x, z, 2, flagMix(x, z, 6)); continue; }
      /* worn flagstone approach south of the bridge and side paths */
      if (Math.abs(x) <= 2 && z >= 27) { S(x, z, 0, hsh(x, z, 85) > 0.35 ? flagMix(x, z, 8) : groundMix(x, z)); continue; }
      S(x, z, 0, groundMix(x, z));
    }
    /* petal drifts: fallen pink petals on the grass near the blossom trees and along the stream banks */
    for (var t = 0; t < TREES.length; t++) {
      var tx = TREES[t][0], tz = TREES[t][1];
      for (var dx = -5; dx <= 5; dx++) for (var dz = -5; dz <= 5; dz++) {
        var x2 = tx + dx, z2 = tz + dz, s = Sg(x2, z2);
        if (!s || s[1] === WATER) continue;
        var dd = Math.hypot(dx, dz);
        if (dd < 1.5 || dd > 5.2) continue;
        if (hsh(x2, z2, 90 + t) > 0.62) S(x2, z2, s[0], hsh(x2, z2, 95) > 0.3 ? PINKW : BLOSS);
      }
    }
  }

  /* ---------- arched stone bridge ---------- */
  var BZ0 = 6, BZ1 = 28;
  function deckH(z) { return DECK[z] === undefined ? 0 : DECK[z]; }
  function buildBridge() {
    var c = streamC(0);
    for (var z = BZ0; z <= BZ1; z++) {
      var h = deckH(z);
      var dz = Math.abs(z - c);
      for (var x = -3; x <= 3; x++) {
        var parapet = Math.abs(x) === 3;
        var face = Math.abs(x) >= 2;
        /* arch opening: tall at the crown over the stream, stepping down 1 per block toward the abutments */
        var openTop = dz <= 2 ? 3 : dz === 3 ? 2 : dz === 4 ? 1 : dz === 5 ? 0 : -9;
        for (var y = h - 1; y >= -4; y--) {
          if (y >= 0 && y <= openTop) continue;
          if (y === -1 && dz <= 5 && isStream(x, z)) { P(x, y, z, WATER, 'stream'); continue; } /* stream flows under the arch */
          if (y === -2 && dz <= 5 && isStream(x, z)) { P(x, y, z, hsh(x, z, 23) > 0.5 ? GRAVEL : MOSSY, 'stream'); continue; }
          var bb;
          if (y <= -3) bb = hsh(x, y + z, 14) > 0.5 ? COBBLE : STONE;
          else if (y === openTop + 1 && dz <= 5 && face) bb = (dz % 2 === 0) ? BRICK : WHITE; /* dressed stepped arch ring on the faces */
          else if (y === openTop + 1 && dz <= 5) bb = hsh(x, z, 15) > 0.5 ? BRICK : MOSSY;
          else if (face) bb = stoneMix(x, y, z, 16);
          else bb = stoneMix(x, y, z, 16);
          if (face && y >= 0 && hsh(x * 3, y * 2 + z, 17) > 0.88) bb = MOSSB;
          P(x, y, z, bb, 'bridge');
        }
        /* deck slab (walking surface) */
        var db;
        if (parapet) db = hsh(x, z, 11) > 0.5 ? MOSSY : COBBLE;
        else db = flagMix(x, z, 13);
        P(x, h, z, db, 'bridge');
        /* weathered parapet with slate cope rhythm */
        if (parapet) {
          var pb = (z % 3 === 0) ? SLATE : (hsh(x, z, 18) > 0.8 ? MOSSB : (hsh(x, z, 19) > 0.5 ? MOSSY : BRICK));
          P(x, h + 1, z, pb, 'bridge');
        }
      }
    }
    /* carved stone end-posts with warm lantern blocks */
    var posts = [[-3, BZ1], [3, BZ1], [-3, BZ0], [3, BZ0]];
    for (var p = 0; p < posts.length; p++) {
      var px = posts[p][0], pz = posts[p][1], dh = deckH(pz);
      P(px, dh + 1, pz, BRICK, 'bridge');
      P(px, dh + 2, pz, MOSSY, 'bridge');
      P(px, dh + 3, pz, SLATE, 'bridge');
      P(px, dh + 4, pz, GLOW, 'lantern');
      P(px, dh + 5, pz, SLATE, 'bridge');
    }
    /* mossy wing walls stepping down from the abutments along the banks */
    for (var sd = -1; sd <= 1; sd += 2) {
      for (var w = 4; w <= 8; w++) {
        for (var ze = 0; ze < 2; ze++) {
          var wz = ze ? BZ0 : BZ1;
          var xx = sd * w;
          if (isStream(xx, wz) || !inFoot(xx, wz)) continue;
          var g0 = Sg(xx, wz) ? Sg(xx, wz)[0] : 0;
          var hh = g0 + (w <= 5 ? 1 : 0);
          for (var y2 = -3; y2 <= hh; y2++) P(xx, y2, wz, y2 === hh ? (hsh(xx, wz, 21) > 0.5 ? MOSSB : MOSSY) : stoneMix(xx, y2, wz, 22), 'bridge');
        }
      }
    }
  }

  /* ---------- terraced blossom courtyard ---------- */
  function baluster(x, z, base, salt) {
    /* low carved balustrade: post every 3rd block rises one extra, mossy cope */
    var post = ((x + z) % 3 === 0);
    P(x, base + 1, z, post ? BRICK : (hsh(x, z, salt) > 0.5 ? MOSSY : WHITE), 'court');
    if (post) P(x, base + 2, z, hsh(x, z, salt + 1) > 0.6 ? MOSSB : SLATE, 'court');
  }
  function buildCourtyard() {
    /* mossy retaining wall around the raised terraces (visible faces) */
    /* lower terrace south edge z=7, sides |x|=17 for z 0..7 : retaining face is the side itself, cap with moss */
    /* balustrades */
    for (var x = -17; x <= 17; x++) {
      if (Math.abs(x) <= 3) continue; /* bridge landing opening */
      baluster(x, 7, 1, 31);
    }
    for (var z = 0; z <= 6; z++) { baluster(-17, z, 1, 32); baluster(17, z, 1, 33); }
    /* upper terrace outer balustrade on west/east/north, opening in middle south? south edge is the step from lower */
    for (var z2 = -19; z2 <= -1; z2++) { baluster(-15, z2, 2, 34); baluster(15, z2, 2, 35); }
    for (var x2 = -15; x2 <= 15; x2++) baluster(x2, -19, 2, 36);
    /* step band between terraces: z=-1 is upper (2), z=0 lower (1). Add carved cheek blocks at the stair ends */
    for (var s = -1; s <= 1; s += 2) {
      P(s * 5, 2, 0, WHITE, 'court');
      P(s * 5, 3, 0, SLATE, 'court');
      P(s * 6, 2, 0, MOSSY, 'court');
    }
    /* lantern posts flanking the stair */
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      var lx = s2 * 7;
      P(lx, 2, 0, MOSSY, 'court'); P(lx, 3, 0, BRICK, 'court'); P(lx, 4, 0, SLATE, 'court');
      P(lx, 5, 0, GLOW, 'lantern'); P(lx, 6, 0, SLATE, 'court');
    }
    /* corner lantern posts of the lower terrace */
    var cp = [[-16, 6], [16, 6]];
    for (var c = 0; c < cp.length; c++) {
      P(cp[c][0], 2, cp[c][1], BRICK, 'court'); P(cp[c][0], 3, cp[c][1], MOSSY, 'court');
      P(cp[c][0], 4, cp[c][1], GLOW, 'lantern'); P(cp[c][0], 5, cp[c][1], SLATE, 'court');
    }
    /* reflecting basins: carved rim already in ground; add corner posts */
    for (var i = 0; i < BASINS.length; i++) {
      var b = BASINS[i];
      var corners = [[b[0] - 1, b[2] - 1], [b[1] + 1, b[2] - 1], [b[0] - 1, b[3] + 1], [b[1] + 1, b[3] + 1]];
      for (var k = 0; k < 4; k++) P(corners[k][0], 2, corners[k][1], k % 2 ? MOSSY : SLATE, 'court');
    }
    /* central flagstone medallion on the lower terrace */
    for (var mx = -2; mx <= 2; mx++) for (var mz = 2; mz <= 6; mz++) {
      if (Math.abs(mx) + Math.abs(mz - 4) > 3) continue;
      var mb = (Math.abs(mx) + Math.abs(mz - 4) === 3) ? SLATE : (mx === 0 && mz === 4 ? GOLD : WHITE);
      S(mx, mz, 1, mb);
    }
  }

  /* ---------- solid-block pink blossom trees ---------- */
  function blossomTone(x, y, z, salt) {
    var p = hsh(Math.floor(x / 2) + y, Math.floor(z / 2) - y, salt);
    if (p > 0.86) return BLOSS;
    if (p < 0.10) return PURPLEW;
    return PINKW;
  }
  function buildTree(tx, tz, salt) {
    var base = Sg(tx, tz) ? Sg(tx, tz)[0] : 0;
    var th = 6;
    /* gnarled dark trunk: 2x2 with stepped kinks, rooted 4 deep, buttress roots */
    var ox = 0, oz = 0;
    for (var y = -4; y <= th + 1; y++) {
      if (y === 3) ox = salt % 2 ? 1 : 0;
      if (y === 5) oz = salt % 2 ? 0 : 1;
      for (var dx = 0; dx <= 1; dx++) for (var dz = 0; dz <= 1; dz++) P(tx + ox + dx, base + y, tz + oz + dz, YEW, 'tree');
      if (y === 3 && ox) for (var dz2 = 0; dz2 <= 1; dz2++) P(tx, base + y, tz + dz2, YEW, 'tree');
      if (y === 5 && oz) for (var dx2 = 0; dx2 <= 1; dx2++) P(tx + ox + dx2, base + y, tz, YEW, 'tree');
    }
    for (var d = 0; d < 4; d++) {
      var rx = [2, -1, 0, 1][d], rz = [0, 1, 2, -1][d];
      P(tx + rx, base, tz + rz, YEW, 'tree');
      P(tx + rx, base - 1, tz + rz, YEW, 'tree');
      if (d % 2 === 0) P(tx + rx + (rx > 0 ? 1 : rx < 0 ? -1 : 0), base - 1, tz + rz + (rz > 1 ? 1 : rz < 0 ? -1 : 0), YEW, 'tree');
    }
    /* branches reaching into the crown */
    var by = base + th - 1;
    var brs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var b = 0; b < 4; b++) {
      for (var s = 2; s <= 3; s++) P(tx + ox + brs[b][0] * s + (brs[b][0] ? 0 : 0), by + (s - 2), tz + oz + brs[b][1] * s, YEW, 'tree');
    }
    /* crisp stacked solid canopy: stepped tiers, fully solid (no hollow shells) */
    var tiers = [
      [th, 2, 1], [th + 1, 3, 1], [th + 2, 3, 2], [th + 3, 3, 1], [th + 4, 2, 1], [th + 5, 1, 0]
    ];
    var cx = tx + ox, cz = tz + oz;
    for (var t = 0; t < tiers.length; t++) {
      var yy = base + tiers[t][0], r = tiers[t][1], cut = tiers[t][2];
      for (var ax = -r; ax <= r + 1; ax++) for (var az = -r; az <= r + 1; az++) {
        var ddx = ax < 0 ? -ax : ax - 1, ddz = az < 0 ? -az : az - 1;
        if (ddx + ddz > r + 1 - cut + 1 && cut) continue;
        if (Math.max(ddx, ddz) > r) continue;
        var X = cx + ax, Z = cz + az;
        var prev = Pg(X, yy, Z);
        if (prev === YEW && t < 2) continue;
        P(X, yy, Z, blossomTone(X, yy, Z, 40 + salt), 'blossom');
      }
    }
    /* hanging blossom blocks under the outer rim of the lowest tier */
    var yb = base + th - 1;
    var hang = [[-2, 0], [3, 1], [0, -2], [1, 3], [-2, 2], [3, -1]];
    for (var hgi = 0; hgi < hang.length; hgi++) {
      var hx = cx + hang[hgi][0], hz = cz + hang[hgi][1];
      if (Pg(hx, yb + 1, hz) !== undefined && Pg(hx, yb, hz) === undefined) P(hx, yb, hz, blossomTone(hx, yb, hz, 44 + salt), 'blossom');
    }
  }

  /* ---------- lantern-lit stone pavilion ---------- */
  function buildPavilion() {
    var px = PAV.x, pz = PAV.z;
    /* stepped mossy dais: outer ring rel 3, crown rel 4 */
    for (var dx = -7; dx <= 7; dx++) for (var dz = -7; dz <= 7; dz++) {
      if (oct(dx, dz, 7)) {
        var edge = !oct(dx, dz, 6);
        S(px + dx, pz + dz, 3, edge ? (hsh(dx, dz, 51) > 0.5 ? MOSSY : MOSSB) : flagMix(px + dx, pz + dz, 52));
      }
      if (oct(dx, dz, 5)) {
        var e2 = !oct(dx, dz, 4);
        S(px + dx, pz + dz, 4, e2 ? (hsh(dx, dz, 53) > 0.4 ? MOSSY : BRICK) : flagMix(px + dx, pz + dz, 54));
      }
    }
    /* 8 carved stone-brick pillars on the crown edge */
    var pil = [[-4, -4], [4, -4], [-4, 4], [4, 4], [0, -5], [-5, 0], [5, 0], [-2, 5], [2, 5]];
    for (var i = 0; i < pil.length; i++) {
      var X = px + pil[i][0], Z = pz + pil[i][1];
      for (var y = 5; y <= 10; y++) {
        var pb = (y === 5 || y === 10) ? SLATE : (y === 7 || y === 8 ? BRICK : stoneMix(X, y, Z, 55));
        if (y === 5) pb = MOSSY;
        P(X, y, Z, pb, 'pav');
      }
      P(X, 11, Z, BRICK, 'pav'); /* capital */
    }
    /* architrave ring connecting pillar capitals */
    for (var ax = -5; ax <= 5; ax++) for (var az = -5; az <= 5; az++) {
      if (!oct(ax, az, 5) || oct(ax, az, 4)) continue; /* ring only on the outer band */
      if (Pg(px + ax, 11, pz + az) === undefined) P(px + ax, 11, pz + az, hsh(ax, az, 56) > 0.75 ? MOSSY : BRICK, 'pav');
    }
    /* layered stepped slate & mossy-stone pagoda roof */
    var layers = [
      [12, 7, SLATE], [13, 6, SLATE], [14, 5, MOSSY], [15, 4, SLATE], [16, 3, SLATE], [17, 2, MOSSY], [18, 1, SLATE]
    ];
    for (var L = 0; L < layers.length; L++) {
      var ly = layers[L][0], lr = layers[L][1], lb = layers[L][2];
      for (var bx = -lr; bx <= lr; bx++) for (var bz = -lr; bz <= lr; bz++) {
        if (!oct(bx, bz, lr)) continue;
        var rim = !oct(bx, bz, lr - 1);
        var blk = rim && hsh(bx, bz, 57 + L) > 0.7 ? MOSSB : (hsh(bx + L, bz, 58) > 0.85 ? DARKB : lb);
        if (L === 0 && rim && (Math.abs(bx) === lr || Math.abs(bz) === lr) && (bx + bz) % 2 === 0) blk = SLATE;
        P(px + bx, ly, pz + bz, blk, 'pav');
      }
    }
    /* upturned eave corner tips */
    var tips = [[-7, -3], [-7, 3], [7, -3], [7, 3], [-3, -7], [3, -7], [-3, 7], [3, 7]];
    for (var t = 0; t < tips.length; t++) P(px + tips[t][0], 13, pz + tips[t][1], SLATE, 'pav');
    /* carved stone finial with amber cap */
    P(px, 19, pz, WHITE, 'pav'); P(px, 20, pz, SLATE, 'pav'); P(px, 21, pz, GOLD, 'lantern');
    /* hanging warm lanterns under the eave, attached to the roof above */
    var hl = [[-6, 0], [6, 0], [0, -6], [-3, 6], [3, 6], [-5, -5], [5, -5], [-5, 5], [5, 5]];
    for (var h = 0; h < hl.length; h++) {
      var hx = px + hl[h][0], hz = pz + hl[h][1];
      if (Pg(hx, 12, hz) === undefined) P(hx, 12, hz, SLATE, 'pav');
      P(hx, 11, hz, GLOW, 'lantern');
    }
    /* central carved stone bench & contemplation basin */
    for (var sx = -2; sx <= 2; sx++) {
      P(px + sx, 5, pz - 2, sx === -2 || sx === 2 ? MOSSY : BRICK, 'pav');
    }
    P(px - 2, 6, pz - 2, SLATE, 'pav'); P(px + 2, 6, pz - 2, SLATE, 'pav');
    /* basin: 3x3 carved rim at floor, water in middle */
    for (var qx = -1; qx <= 1; qx++) for (var qz = 1; qz <= 3; qz++) {
      if (qx === 0 && qz === 2) S(px + qx, pz + qz, 3, WATER);
      else S(px + qx, pz + qz, 4, hsh(qx, qz, 59) > 0.5 ? WHITE : BRICK);
    }
    S(px, pz + 2, 3, WATER);
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map();
    buildGround();
    buildBridge();
    buildCourtyard();
    for (var t = 0; t < TREES.length; t++) buildTree(TREES[t][0], TREES[t][1], TREES[t][2]);
    buildPavilion();
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, FY = 36;
  function naturalTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || LIQ[b]) continue;
      return y;
    }
    return SEA;
  }
  function medianGround() {
    var vals = [];
    for (var a = 0; a < 32; a++) {
      var an = a / 32 * Math.PI * 2;
      for (var rr = 8; rr <= 22; rr += 7) vals.push(naturalTop(Math.round(CX + Math.cos(an) * rr), Math.round(CZ + Math.sin(an) * rr)));
    }
    vals.sort(function (p, q) { return p - q; });
    var m = vals[Math.floor(vals.length / 2)];
    return clamp(m, SEA + 2, H - 26);
  }

  function connectPlan() {
    var solid = new Map();
    PLAN.forEach(function (b, k) { if (b && !LIQ[b]) solid.set(k, b); });
    var conn = new Set(), q = [];
    solid.forEach(function (b, k) { if (+k.split(',')[1] <= 5) { conn.add(k); q.push(k); } }); /* structures stand on terraces up to rel 4 */
    var D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    function flood() {
      while (q.length) {
        var p = q.pop().split(','), x = +p[0], y = +p[1], z = +p[2];
        for (var i = 0; i < 6; i++) {
          var nk = (x + D6[i][0]) + ',' + (y + D6[i][1]) + ',' + (z + D6[i][2]);
          if (solid.has(nk) && !conn.has(nk)) { conn.add(nk); q.push(nk); }
        }
      }
    }
    flood();
    var fixed = 0;
    for (var guard = 0; guard < 6; guard++) {
      var loose = [];
      solid.forEach(function (b, k) { if (!conn.has(k)) loose.push(k); });
      if (!loose.length) break;
      for (var j = 0; j < loose.length; j++) {
        var p2 = loose[j].split(','), x2 = +p2[0], y2 = +p2[1];
        for (var yy = y2 - 1; yy >= -6; yy--) {
          var dk = x2 + ',' + yy + ',' + p2[2];
          if (solid.has(dk)) break;
          P(x2, yy, +p2[2], solid.get(loose[j]), KIND.get(loose[j]) || 'court');
          solid.set(dk, solid.get(loose[j])); fixed++;
          if (yy <= 0) break;
        }
      }
      conn = new Set(); q = [];
      solid.forEach(function (b, k) { if (+k.split(',')[1] <= 5) { conn.add(k); q.push(k); } }); /* structures stand on terraces up to rel 4 */
      flood();
    }
    U.connectors = fixed;
  }

  var ROADSKIP = 0;
  function place() {
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    FY = medianGround();
    buildPlan();
    connectPlan();
    var SKY = H - 2;
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); var ck = p[0] + ',' + p[2]; (cols[ck] = cols[ck] || []).push([+p[1], b, KIND.get(k)]); });
    var blockCount = 0, maxTop = FY;
    var kinds = { bridge: 0, court: 0, pav: 0, stream: 0, tree: 0, lantern: 0, blossom: 0 };
    for (var lx = -HX - 12; lx <= HX + 12; lx++) for (var lz = ZN - 12; lz <= ZS + 12; lz++) {
      var wx = CX + lx, wz = CZ + lz;
      var sf = Sg(lx, lz);
      var list = cols[lx + ',' + lz];
      var inside = inFoot(lx, lz);
      var ed = inside ? edgeDist(lx, lz) : 0;
      if (!inside && !list) {
        /* outer blend ring */
        var near = false;
        for (var rr = 1; rr <= 7 && !near; rr++) if (inFoot(lx + rr, lz) || inFoot(lx - rr, lz) || inFoot(lx, lz + rr) || inFoot(lx, lz - rr)) near = true;
        if (!near) continue;
      }
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = naturalTop(wx, wz);
      var natRel = nat - FY;
      var tgt, surfB;
      if (inside && sf) {
        tgt = sf[0]; surfB = sf[1];
        if (ed <= 2 && tgt === 0 && sf[1] !== WATER) {
          var t = ed / 3;
          tgt = Math.round(natRel * (1 - t));
          if (tgt !== 0) surfB = natRel === tgt ? null : GRASS;
        }
      } else {
        /* blend toward natural ground */
        var dist = 99;
        for (var r2 = 1; r2 <= 8; r2++) {
          if (inFoot(lx + r2, lz) || inFoot(lx - r2, lz) || inFoot(lx, lz + r2) || inFoot(lx, lz - r2) || inFoot(lx + r2, lz + r2) || inFoot(lx - r2, lz - r2) || inFoot(lx + r2, lz - r2) || inFoot(lx - r2, lz + r2)) { dist = r2; break; }
        }
        var tt = clamp(dist / 7, 0, 1);
        tgt = Math.round(natRel * tt);
        surfB = (natRel === tgt) ? null : GRASS;
        if (!list && natRel === tgt) continue;
      }
      var surfY = FY + tgt;
      var bottom = Math.max(1, Math.min(surfY, nat) - 6);
      var byRel = {};
      if (list) for (var i = 0; i < list.length; i++) byRel[list[i][0]] = list[i];
      var isWater = surfB === WATER;
      for (var y = bottom; y < surfY; y++) {
        var rel = y - FY;
        var under = byRel[rel] ? byRel[rel][1] : null;
        if (under !== null && under !== undefined && !LIQ[under]) { put(wx, y, wz, under); continue; }
        if (isWater && y === surfY - 1) { put(wx, y, wz, hsh(lx, lz, 66) > 0.55 ? GRAVEL : (hsh(lx, lz, 67) > 0.5 ? MOSSY : STONE)); continue; }
        put(wx, y, wz, y >= surfY - 3 ? DIRT : STONE);
      }
      if (surfB !== null) {
        var sOwn = byRel[tgt];
        put(wx, surfY, wz, sOwn && sOwn[1] ? sOwn[1] : surfB);
      } else if (byRel[tgt] && byRel[tgt][1]) put(wx, surfY, wz, byRel[tgt][1]);
      /* deep plan blocks */
      if (list) for (var dgi = 0; dgi < list.length; dgi++) {
        var gy = FY + list[dgi][0];
        if (gy < bottom && list[dgi][0] < tgt) put(wx, gy, wz, list[dgi][1]);
      }
      var written = {};
      written[surfY] = 1;
      var topPlan = surfY;
      if (list) {
        var above = list.filter(function (e) { return e[0] > tgt; }).sort(function (p, q) { return p[0] - q[0]; });
        for (var ai = 0; ai < above.length; ai++) {
          var yy = FY + above[ai][0];
          if (yy > SKY) continue;
          put(wx, yy, wz, above[ai][1]);
          written[yy] = 1;
          if (above[ai][1] && !LIQ[above[ai][1]]) {
            blockCount++;
            var kd = above[ai][2];
            if (kd === 'bridge') kinds.bridge++;
            else if (kd === 'pav') kinds.pav++;
            else if (kd === 'tree' || kd === 'blossom') kinds.tree++;
            else if (kd === 'lantern') kinds.lantern++;
            else kinds.court++;
          }
          if (yy > topPlan) topPlan = yy;
        }
      }
      var clearTo = Math.min(SKY, Math.max(topPlan, nat) + 26);
      for (var yk = surfY + 1; yk <= clearTo; yk++) {
        if (written[yk]) continue;
        var ob2 = getv(wx, yk, wz);
        if (ob2 && !isPlaced(wx, yk, wz)) put(wx, yk, wz, 0);
      }
      if (topPlan > maxTop) maxTop = topPlan;
    }
    U.blockCount = blockCount;
    U.bridgeBlocks = kinds.bridge; U.courtyardBlocks = kinds.court; U.pavilionBlocks = kinds.pav;
    U.treeBlocks = kinds.tree; U.lanternBlocks = kinds.lantern;
    U.blossomTrees = TREES.length; U.basins = BASINS.length + 1;
    U.roadCellsSkipped = ROADSKIP;
    U.floorY = FY; U.groundY = FY; U.topY = maxTop;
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
    U.points = [
      { kind: 'approach', x: CX, y: FY + 1, z: CZ + 30 },
      { kind: 'bridge', x: CX, y: FY + 5, z: CZ + 16 },
      { kind: 'bridge_south', x: CX, y: FY + 1, z: CZ + 27 },
      { kind: 'courtyard', x: CX, y: FY + 2, z: CZ + 4 },
      { kind: 'lower_terrace', x: CX, y: FY + 2, z: CZ + 4 },
      { kind: 'upper_terrace', x: CX, y: FY + 3, z: CZ - 4 },
      { kind: 'basin_west', x: CX - 13, y: FY + 2, z: CZ + 1 },
      { kind: 'pavilion', x: CX, y: FY + 5, z: CZ - 8 },
      { kind: 'pavilion_inside', x: CX, y: FY + 5, z: CZ - 13 },
      { kind: 'tree', x: CX - 13, y: FY + 8, z: CZ + 3 }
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
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b, KIND.get(k) || '']); }); return out; };
  U.tick = tick;

  try { setTimeout(tick, 2500); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
