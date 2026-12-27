
/* GLX-UK-ROADS-PINKWOODS-368 (Earth Accuracy 3d)
   Full UK and Ireland winding path network plus Pink Woods rosy-pink terraced hills and winding blue streams.
   Native blocks only: 0 extra draw calls, 0 dynamic lights, 0 extra rAF, 0 external fetches.
   Sculpted once per world load. Castles, houses, trees and player-placed blocks stay untouched.
   Off-switches: ?noUkRoads368=1, window.__noUkRoads368 = true, localStorage.glen_noukroads368 = '1'.
   QA: window.__ukRoads368 = { stats(), isOnRoad(x, z), teleportTo(index) }. */
(function glxUkRoadsPinkwoods368(WIN) {
  'use strict';
  var U = WIN.__ukRoads368 = {
    ver: 'ukr368-1', enabled: 1, worldKey: null, lockedOrigin: null, runs: 0, ticks: 0, walkChecks: 0,
    roadSegments: 0, roadCells: 0, pinkHillsBuilt: 0, pinkStreamsBuilt: 0,
    blocksModified: 0, chunksDirtied: 0, minCastleClearance: null, minSpawnDistPink: null,
    points: [], alreadyApplied: 0, markerWritten: 0, outsideCells: 0, fordCells: 0,
    maxRoadStep: 0, oceanPaved: 0, mapMode: '', routes: [], waitingForMap: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }

  function isOff() {
    try { if (WIN.__noUkRoads368) return true; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noUkRoads368') >= 0) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_noukroads368') === '1') return true; } catch (_) {}
    return false;
  }
  if (isOff()) {
    U.enabled = 0;
    U.stats = function () {
      return { enabled: 0, off: 1, roadSegments: 0, roadCells: 0, pinkHillsBuilt: 0, pinkStreamsBuilt: 0,
        blocksModified: 0, chunksDirtied: 0, minCastleClearance: null, points: [], err: null };
    };
    U.isOnRoad = function () { return false; };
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

  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  function getv(x, y, z) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world[ID(x, y, z)];
    try { if (typeof getB === 'function') return getB(x, y, z); } catch (_) {}
    return 0;
  }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 5 && s < H - 5) return s | 0; } } catch (_) {}
    try { if (typeof SEA === 'number') return SEA | 0; } catch (_) {}
    return 41;
  }

  var NAT = {}, PLANTB = {}, TREEB = {}, GRAVEL = 202, BLOSSOM = 134, MARK = 134;
  function buildSets() {
    var t = T;
    NAT = {}; PLANTB = {}; TREEB = {};
    if (t.GRAVEL !== undefined) GRAVEL = t.GRAVEL;
    if (t.BLOSSOM !== undefined) BLOSSOM = t.BLOSSOM;
    [t.GRASS, t.DIRT, t.STONE, t.HEATHER, t.WATER, t.SAND, t.PEAT, t.COBBLE, t.MOSSYBRICK, t.TALLGRASS, t.THISTLE,
      t.DANDELION, t.DAFFODIL, t.BLUEBELL, t.MUD, t.SANDSTONE, t.DEEPSLATE, t.GRAVEL, t.SNOW, t.PACKSNOW, t.SLATE,
      t.PODZOL, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.BLOSSOM,
      142, 144, 202, 238, 239, 134].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    [t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL, t.BLUEBELL, t.BLOSSOM, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) { TREEB[i] = 1; NAT[i] = 1; } } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) { TREEB[j] = 1; NAT[j] = 1; } } catch (_) {}
    [t.LOG, t.LEAVES, t.BLOSSOM, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
  }
  function isPlacedStored(x, y, z) {
    try {
      if (!inStored(x, z)) return false;
      return typeof placedSet !== 'undefined' && placedSet && placedSet.has(ID(x, y, z));
    } catch (_) { return false; }
  }
  function editedOutside(x, y, z) {
    if (inStored(x, z)) return false;
    try {
      var e = WIN.__c320;
      if (e && e.edits && e.edits.has(x + ',' + y + ',' + z)) return true;
    } catch (_) {}
    return false;
  }

  var TOPC = {};
  function colKey(x, z) { return x + ',' + z; }
  function forgetCol(x, z) { delete TOPC[colKey(x, z)]; }
  function colInfo(x, z) {
    var ck = colKey(x, z);
    if (TOPC[ck]) return TOPC[ck];
    var top = -1, prot = false, tree = false, waterTop = -1, bed = -1;
    for (var y = H - 1; y >= 1; y--) {
      var b = getv(x, y, z);
      if (isPlacedStored(x, y, z) || editedOutside(x, y, z)) prot = true;
      if (!b) continue;
      if (TREEB[b]) tree = true;
      if (!NAT[b] && !PLANTB[b]) prot = true;
      if (top < 0 && b !== T.WATER && b !== T.LAVA && !PLANTB[b] && !TREEB[b]) top = y;
      if (waterTop < 0 && b === T.WATER) waterTop = y;
    }
    if (waterTop >= 0) {
      bed = waterTop;
      while (bed >= 1 && getv(x, bed, z) === T.WATER) bed--;
    }
    var surf = top >= 0 ? getv(x, top, z) : 0;
    var info = { top: top, prot: prot, tree: tree, surf: surf, waterTop: waterTop, bed: bed,
      waterDepth: waterTop >= 0 && bed >= 0 ? (waterTop - bed) : 0 };
    TOPC[ck] = info;
    return info;
  }

  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i]; if (!c || c.length < 3) continue;
        out.push({ k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28 });
      }
    } catch (_) {}
    try {
      var bc = WIN.__gb6 && WIN.__gb6.blackC ? WIN.__gb6.blackC() : null;
      if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black' && Math.hypot(o.x - (+bc[1]), o.z - (+bc[2])) < 2; }))
        out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 28 });
    } catch (_) {}
    return out;
  }
  function castleClear(cs, x, z) {
    var m = Infinity;
    for (var i = 0; i < cs.length; i++) {
      var d = Math.hypot(x - cs[i].x, z - cs[i].z) - cs[i].r;
      if (d < m) m = d;
    }
    return m;
  }
  function spawnOrigin() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length >= 3) return [g9spawn[0] | 0, g9spawn[2] | 0, 'g9spawn']; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s && s.length >= 3) return [s[0] | 0, s[2] | 0, 'oak']; } } catch (_) {}
    try { if (typeof P !== 'undefined' && P) return [Math.floor(P.x), Math.floor(P.z), 'player']; } catch (_) {}
    return [W >> 1, D >> 1, 'center'];
  }

  function discOn() {
    try { return !!(WIN.__discMap364 && typeof WIN.__discMap364.regionAt === 'function'); } catch (_) { return false; }
  }
  function regionAt(x, z) {
    try { if (discOn()) return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) {}
    return '';
  }
  function discScale() {
    try { if (typeof W === 'number' && W > 0) return (W / 864) * 2.2; } catch (_) {}
    return 1;
  }
  function discCenter() {
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; }
    } catch (_) {}
    var s = discScale();
    return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function fromLocal(lx, lz) {
    var c = discCenter(), s = discScale();
    return [Math.round(c[0] + lx * s), Math.round(c[1] + lz * s)];
  }

  var SEA = 41, CS = [], ORIGIN = [0, 0];
  var ROAD = {}, ROADH = {}, modified = 0, TOUCH = {}, outsideTouch = 0;
  var MINCC = Infinity, PINKMIN = Infinity;

  function isRoad(x, z) { return !!ROAD[colKey(Math.round(x), Math.round(z))]; }
  function markRoad(x, z, h) { ROAD[colKey(x, z)] = 1; if (h !== undefined) ROADH[colKey(x, z)] = h; }

  function deepOcean(x, z) {
    var reg = regionAt(x, z);
    var ci = colInfo(x, z);
    if (reg === 'space' || reg === 'ice_wall') return true;
    if (ci.waterDepth >= 2 && (reg === 'ocean' || reg === '' || ci.waterTop <= SEA + 1)) {
      if (reg === 'ocean' || ci.waterDepth >= 2 && ci.bed < SEA - 1) return true;
    }
    if (reg === 'ocean') {
      if (ci.waterDepth >= 2) return true;
      if (ci.surf === T.WATER && ci.waterDepth >= 2) return true;
      if (ci.top < SEA && ci.waterTop >= 0 && ci.waterDepth >= 2) return true;
      try {
        var sm = WIN.__discMap364 && WIN.__discMap364.sample ? WIN.__discMap364.sample(x, z) : null;
        if (sm && sm.region === 'ocean' && sm.h < -0.4) return true;
      } catch (_) {}
    }
    if (ci.waterDepth >= 3) return true;
    return false;
  }
  function shallowWater(x, z) {
    var ci = colInfo(x, z);
    if (ci.waterTop < 0) return false;
    if (deepOcean(x, z)) return false;
    return ci.waterDepth >= 1 && ci.waterDepth <= 2;
  }

  function put(x, y, z, v, kind) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 1 || y >= H - 4) return false;
    if (isPlacedStored(x, y, z) || editedOutside(x, y, z)) return false;
    var o = getv(x, y, z);
    if (o === v) return false;
    if (o && !NAT[o] && !PLANTB[o]) return false;
    if (TREEB[o] && v !== o) return false;
    if (inStored(x, z)) {
      world[ID(x, y, z)] = v;
    } else {
      try { if (typeof setB === 'function') setB(x, y, z, v); else return false; } catch (_) { return false; }
      outsideTouch++;
    }
    modified++;
    TOUCH[colKey(x, z)] = 1;
    forgetCol(x, z);
    var dc = castleClear(CS, x, z);
    if (dc < MINCC) MINCC = dc;
    if (kind === 'pink') {
      var ds = Math.hypot(x - ORIGIN[0], z - ORIGIN[1]);
      if (ds < PINKMIN) PINKMIN = ds;
    }
    return true;
  }

  function hsh(x, z, s) {
    var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function curve(ax, az, bx, bz, ph) {
    var L = Math.hypot(bx - ax, bz - az) || 1;
    var N = Math.max(6, Math.ceil(L));
    var ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, pts = [];
    var amp = Math.min(28, Math.max(6, L * 0.08));
    for (var t = 0; t <= N; t++) {
      var f = t / N, tap = Math.sin(Math.PI * f);
      var off = tap * (amp * Math.sin(f * 6.283 * 1.15 + ph) + amp * 0.35 * Math.sin(f * 6.283 * 2.4 + ph * 1.6));
      pts.push([ax + (bx - ax) * f + nx * off, az + (bz - az) * f + nz * off]);
    }
    for (var p = 0; p < 4; p++) for (var i = 1; i < pts.length - 1; i++) {
      pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4;
      pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4;
    }
    return pts;
  }

  function pushCastles(pts) {
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], z = pts[i][1];
      for (var c = 0; c < CS.length; c++) {
        var cc = CS[c], need = cc.r + 22;
        var dx = x - cc.x, dz = z - cc.z, d = Math.hypot(dx, dz);
        if (d < need) {
          if (d < 0.001) { dx = 1; dz = 0; d = 1; }
          pts[i][0] = cc.x + dx / d * need;
          pts[i][1] = cc.z + dz / d * need;
        }
      }
    }
    for (var p = 0; p < 2; p++) for (var k = 1; k < pts.length - 1; k++) {
      pts[k][0] = (pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4;
      pts[k][1] = (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4;
    }
    return pts;
  }

  function landSpot(x, z, nx, nz) {
    x = Math.round(x); z = Math.round(z);
    if (!deepOcean(x, z)) return [x, z];
    for (var rad = 2; rad <= 36; rad += 2) {
      for (var s = -1; s <= 1; s += 2) {
        var px = Math.round(x + nx * rad * s), pz = Math.round(z + nz * rad * s);
        if (!deepOcean(px, pz) && castleClear(CS, px, pz) >= 20) return [px, pz];
      }
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4;
        var qx = Math.round(x + Math.cos(ang) * rad), qz = Math.round(z + Math.sin(ang) * rad);
        if (!deepOcean(qx, qz) && castleClear(CS, qx, qz) >= 20) return [qx, qz];
      }
    }
    return null;
  }

  function densify(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var x = Math.round(pts[i][0]), z = Math.round(pts[i][1]);
      if (!out.length || out[out.length - 1][0] !== x || out[out.length - 1][1] !== z) out.push([x, z]);
      if (i === pts.length - 1) break;
      var x2 = Math.round(pts[i + 1][0]), z2 = Math.round(pts[i + 1][1]);
      var steps = Math.max(Math.abs(x2 - x), Math.abs(z2 - z));
      for (var s = 1; s < steps; s++) {
        var ix = Math.round(x + (x2 - x) * s / steps), iz = Math.round(z + (z2 - z) * s / steps);
        if (out[out.length - 1][0] !== ix || out[out.length - 1][1] !== iz) out.push([ix, iz]);
      }
    }
    return out;
  }

  function groundForRoad(x, z) {
    var ci = colInfo(x, z);
    if (ci.waterTop >= 0 && ci.waterDepth > 0 && ci.bed >= 0) return ci.waterTop;
    return ci.top;
  }

  function clearAbove(x, y, z, n) {
    for (var k = 1; k <= n; k++) {
      var yy = y + k;
      if (yy >= H - 2) break;
      var b = getv(x, yy, z);
      if (!b) continue;
      if (TREEB[b]) return false;
      if (b && !NAT[b] && !PLANTB[b] && b !== T.WATER) return false;
      put(x, yy, z, T.AIR);
    }
    return true;
  }

  function layCell(x, z, target, block, edge) {
    if (castleClear(CS, x, z) < 20) return false;
    if (deepOcean(x, z)) { return false; }
    var ci = colInfo(x, z);
    if (ci.prot || ci.tree) return false;
    if (ci.top < 1 && ci.waterTop < 0) return false;
    var ford = shallowWater(x, z);
    if (ford) {
      var wy = ci.waterTop;
      put(x, wy, z, T.COBBLE, 'road');
      clearAbove(x, wy, z, 3);
      markRoad(x, z, wy);
      U.fordCells++;
      return true;
    }
    if (ci.waterDepth >= 2) return false;
    var top = ci.top;
    if (top < 1) return false;
    if (target < SEA) target = SEA;
    if (target > H - 8) target = H - 8;
    if (target > top) {
      for (var y = top + 1; y < target; y++) put(x, y, z, T.DIRT, 'road');
      put(x, target, z, block, 'road');
    } else if (target < top) {
      for (var y2 = top; y2 > target; y2--) put(x, y2, z, T.AIR, 'road');
      put(x, target, z, block, 'road');
    } else {
      put(x, target, z, block, 'road');
    }
    clearAbove(x, target, z, 3);
    markRoad(x, z, target);
    return true;
  }

  function paintRoute(pts, style) {
    pts = densify(pts);
    if (pts.length < 2) return 0;
    var hs = [];
    for (var i = 0; i < pts.length; i++) {
      var g = groundForRoad(pts[i][0], pts[i][1]);
      hs.push(g < 1 ? SEA + 2 : g);
    }
    for (var p = 0; p < 3; p++) for (var s = 1; s < hs.length - 1; s++) hs[s] = (hs[s - 1] + hs[s] * 2 + hs[s + 1]) / 4;
    for (var it = 0; it < hs.length + 2; it++) {
      var moved = 0;
      for (var a = 1; a < hs.length; a++) {
        if (hs[a] > hs[a - 1] + 1) { hs[a] = hs[a - 1] + 1; moved = 1; }
        if (hs[a] < hs[a - 1] - 1) { hs[a] = hs[a - 1] - 1; moved = 1; }
      }
      for (var b = hs.length - 2; b >= 0; b--) {
        if (hs[b] > hs[b + 1] + 1) { hs[b] = hs[b + 1] + 1; moved = 1; }
        if (hs[b] < hs[b + 1] - 1) { hs[b] = hs[b + 1] - 1; moved = 1; }
      }
      if (!moved) break;
    }
    var laid = 0;
    for (var i2 = 0; i2 < pts.length; i2++) {
      var x = pts[i2][0], z = pts[i2][1];
      var dx = 0, dz = 0;
      if (i2 < pts.length - 1) { dx = pts[i2 + 1][0] - x; dz = pts[i2 + 1][1] - z; }
      else { dx = x - pts[i2 - 1][0]; dz = z - pts[i2 - 1][1]; }
      var L = Math.hypot(dx, dz) || 1;
      var nx = -dz / L, nz = dx / L;
      var target = Math.round(hs[i2]);
      var width = (hsh(x, z, 3) > 0.55) ? 1 : 1;
      for (var o = -width; o <= width; o++) {
        var px = Math.round(x + nx * o), pz = Math.round(z + nz * o);
        if (px === 6 && pz === 6) continue;
        if (px === W - 7 && pz === D - 7) continue;
        var block;
        if (style === 'spine') block = (o === 0) ? T.COBBLE : GRAVEL;
        else if (style === 'ireland') block = (o === 0 && hsh(px, pz, 8) > 0.45) ? T.COBBLE : (hsh(px, pz, 9) > 0.5 ? GRAVEL : T.DIRT);
        else block = (o === 0 && hsh(px, pz, 5) > 0.72) ? T.COBBLE : (o === 0 ? GRAVEL : (hsh(px, pz, 6) > 0.5 ? T.DIRT : GRAVEL));
        if (layCell(px, pz, target, block, o !== 0)) laid++;
      }
    }
    return laid;
  }

  function routeBetween(a, b, ph, style, name) {
    var pts = curve(a[0], a[1], b[0], b[1], ph);
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    var nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    var cleaned = [];
    for (var i = 0; i < pts.length; i++) {
      var spot = landSpot(pts[i][0], pts[i][1], nx, nz);
      if (spot) cleaned.push(spot);
    }
    if (cleaned.length < 2) return 0;
    pushCastles(cleaned);
    var laid = paintRoute(cleaned, style);
    if (laid > 0) {
      U.roadSegments++;
      U.routes.push(name);
      var mid = cleaned[cleaned.length >> 1];
      U.points.push({ kind: 'road', name: name, x: mid[0], y: groundForRoad(mid[0], mid[1]) + 1, z: mid[1] });
    }
    return laid;
  }

  function anchors() {
    var A = {};
    if (discOn()) {
      A.oak = fromLocal(200, 180);
      A.heather = fromLocal(30, -80);
      A.birch = fromLocal(20, -380);
      A.highlands = fromLocal(10, -700);
      A.yew = fromLocal(50, 700);
      A.hawthorn = fromLocal(-340, 800);
      A.alder = fromLocal(430, 340);
      A.snowdonia = fromLocal(-250, 400);
      A.juniper = fromLocal(-700, -160);
      A.emerald = fromLocal(-700, 30);
      A.killarney = fromLocal(-680, 230);
      A.coastE = fromLocal(520, 120);
      A.coastW = fromLocal(-180, 40);
      U.mapMode = 'disc';
    } else {
      var sx = ORIGIN[0], sz = ORIGIN[1];
      var sc = Math.max(0.45, Math.min(W, D) / 864);
      A.oak = [sx, sz];
      A.heather = [Math.round(sx - 40 * sc), Math.round(sz - 180 * sc)];
      A.birch = [Math.round(sx - 50 * sc), Math.round(sz - 320 * sc)];
      A.highlands = [Math.round(sx - 60 * sc), Math.round(sz - 460 * sc)];
      A.yew = [Math.round(sx - 30 * sc), Math.round(sz + 200 * sc)];
      A.hawthorn = [Math.round(sx - 180 * sc), Math.round(sz + 280 * sc)];
      A.alder = [Math.round(sx + 180 * sc), Math.round(sz + 80 * sc)];
      A.snowdonia = [Math.round(sx - 220 * sc), Math.round(sz + 90 * sc)];
      A.juniper = [Math.round(sx - 360 * sc), Math.round(sz - 160 * sc)];
      A.emerald = [Math.round(sx - 360 * sc), Math.round(sz + 10 * sc)];
      A.killarney = [Math.round(sx - 340 * sc), Math.round(sz + 180 * sc)];
      A.coastE = [Math.round(sx + 240 * sc), Math.round(sz - 20 * sc)];
      A.coastW = [Math.round(sx - 140 * sc), Math.round(sz - 40 * sc)];
      U.mapMode = 'fallback';
    }
    A.oak = [ORIGIN[0], ORIGIN[1]];
    return A;
  }


  function relaxRoadHeights() {
    var keys = Object.keys(ROAD);
    for (var it = 0; it < 24; it++) {
      var moved = 0;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var h = ROADH[k];
        if (h === undefined) continue;
        var p = k.split(','), x = +p[0], z = +p[1];
        var nbs = [[1,0],[-1,0],[0,1],[0,-1]];
        for (var n = 0; n < 4; n++) {
          var nk = (x + nbs[n][0]) + ',' + (z + nbs[n][1]);
          if (ROADH[nk] === undefined) continue;
          if (ROADH[nk] > h + 1) { ROADH[nk] = h + 1; moved = 1; }
        }
      }
      if (!moved) break;
    }
    for (var j = 0; j < keys.length; j++) {
      var kk = keys[j];
      var hh = ROADH[kk];
      if (hh === undefined) continue;
      var q = kk.split(','), xx = +q[0], zz = +q[1];
      var ci = colInfo(xx, zz);
      if (ci.prot || ci.tree) continue;
      if (shallowWater(xx, zz)) continue;
      var surf = ci.top;
      var block = getv(xx, surf, zz);
      if (block !== T.COBBLE && block !== GRAVEL && block !== T.DIRT && block !== T.COBBLE) {
        /* surface may have been raised; scan */
      }
      var roadY = -1, roadB = 0;
      for (var y = Math.min(H - 5, Math.max(surf, hh) + 3); y >= 1; y--) {
        var b = getv(xx, y, zz);
        if (b === T.COBBLE || b === GRAVEL || b === T.DIRT) { roadY = y; roadB = b; break; }
        if (b && b !== T.AIR && !PLANTB[b]) break;
      }
      if (roadY < 0) continue;
      if (roadY === hh) continue;
      if (hh > roadY) {
        for (var yy = roadY; yy < hh; yy++) put(xx, yy, zz, T.DIRT, 'road');
        put(xx, hh, zz, roadB, 'road');
      } else {
        for (var y2 = roadY; y2 > hh; y2--) put(xx, y2, zz, T.AIR, 'road');
        put(xx, hh, zz, roadB, 'road');
      }
      clearAbove(xx, hh, zz, 3);
    }
  }

  function buildRoads() {
    var A = anchors();
    U.anchors = A;
    routeBetween(A.oak, A.heather, 0.4, 'spine', 'oak-heather');
    routeBetween(A.heather, A.birch, 1.1, 'spine', 'heather-birch');
    routeBetween(A.birch, A.highlands, 1.8, 'spine', 'birch-highlands');
    routeBetween(A.oak, A.yew, 2.2, 'spine', 'oak-yew');
    routeBetween(A.yew, A.hawthorn, 2.7, 'spine', 'yew-hawthorn');
    routeBetween(A.oak, A.alder, 0.9, 'cross', 'oak-alder');
    routeBetween(A.oak, A.snowdonia, 1.5, 'cross', 'oak-snowdonia');
    routeBetween(A.alder, A.coastE, 2.0, 'cross', 'alder-coast');
    routeBetween(A.coastE, A.heather, 2.5, 'cross', 'coast-heather');
    routeBetween(A.snowdonia, A.hawthorn, 0.6, 'cross', 'snowdonia-hawthorn');
    routeBetween(A.snowdonia, A.coastW, 1.3, 'cross', 'snowdonia-coast');
    routeBetween(A.coastW, A.heather, 1.9, 'cross', 'coast-heather-west');
    routeBetween(A.juniper, A.emerald, 0.8, 'ireland', 'juniper-emerald');
    routeBetween(A.emerald, A.killarney, 1.6, 'ireland', 'emerald-killarney');
    routeBetween(A.killarney, A.juniper, 2.4, 'ireland', 'killarney-juniper-loop');
    relaxRoadHeights();
    var n = 0;
    for (var k in ROAD) n++;
    U.roadCells = n;
  }

  function pinkRegionOK(x, z) {
    if (!discOn()) return true;
    var reg = regionAt(x, z);
    return reg === 'heather_moor' || reg === '';
  }
  function pinkSafe(x, z) {
    if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 32) return false;
    if (castleClear(CS, x, z) < 22) return false;
    if (isRoad(x, z)) return false;
    for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) if (isRoad(x + dx, z + dz)) return false;
    var ci = colInfo(x, z);
    if (ci.prot || ci.tree || ci.top < SEA + 1) return false;
    if (deepOcean(x, z)) return false;
    if (!pinkRegionOK(x, z)) return false;
    return true;
  }

  function setTerraceColumn(x, z, newTop) {
    var ci = colInfo(x, z);
    if (ci.prot || ci.tree || ci.top < 1) return false;
    if (isRoad(x, z)) return false;
    if (newTop > H - 8) newTop = H - 8;
    if (newTop < SEA + 1) return false;
    var top = ci.top;
    if (newTop > top) {
      for (var y = top + 1; y < newTop; y++) put(x, y, z, T.DIRT, 'pink');
      put(x, newTop, z, T.HEATHER, 'pink');
    } else if (newTop < top) {
      for (var y2 = top; y2 > newTop; y2--) put(x, y2, z, T.AIR, 'pink');
      put(x, newTop, z, T.HEATHER, 'pink');
    } else {
      put(x, top, z, T.HEATHER, 'pink');
    }
    for (var k = 1; k <= 3; k++) {
      var b = getv(x, newTop + k, z);
      if (!b) continue;
      if (TREEB[b]) break;
      if (PLANTB[b] || NAT[b]) put(x, newTop + k, z, T.AIR, 'pink');
    }
    return true;
  }

  var HILLS = [];
  function buildPinkHills() {
    HILLS = [];
    var base = discOn() ? fromLocal(30, -80) : [Math.round(ORIGIN[0] - 20), Math.round(ORIGIN[1] - 160)];
    var offsets = [[0, 0], [46, -28], [-42, 34], [18, 52], [-16, -48], [60, 20]];
    var built = 0;
    for (var i = 0; i < offsets.length && built < 3; i++) {
      var cx = base[0] + offsets[i][0], cz = base[1] + offsets[i][1];
      var found = null;
      for (var rad = 0; rad <= 28 && !found; rad += 4) {
        for (var a = 0; a < 8; a++) {
          var x = Math.round(cx + Math.cos(a * 0.785) * rad), z = Math.round(cz + Math.sin(a * 0.785) * rad);
          if (!pinkSafe(x, z)) continue;
          var ok = true;
          for (var dx = -16; dx <= 16 && ok; dx += 4) for (var dz = -16; dz <= 16 && ok; dz += 4) {
            if (dx * dx + dz * dz > 18 * 18) continue;
            if (!pinkSafe(x + dx, z + dz)) ok = false;
          }
          if (ok) found = [x, z];
        }
      }
      if (!found) continue;
      var ci = colInfo(found[0], found[1]);
      var baseTop = ci.top;
      var R = 18;
      var changed = 0;
      for (var dx2 = -R; dx2 <= R; dx2++) for (var dz2 = -R; dz2 <= R; dz2++) {
        var d = Math.hypot(dx2, dz2);
        if (d > R) continue;
        var x2 = found[0] + dx2, z2 = found[1] + dz2;
        if (!pinkSafe(x2, z2) && !(dx2 === 0 && dz2 === 0)) {
          if (isRoad(x2, z2) || castleClear(CS, x2, z2) < 22) continue;
          var c2 = colInfo(x2, z2);
          if (c2.prot || c2.tree) continue;
          if (Math.hypot(x2 - ORIGIN[0], z2 - ORIGIN[1]) < 32) continue;
        }
        var level = d > 14 ? 0 : d > 9 ? 1 : d > 4 ? 2 : 3;
        if (setTerraceColumn(x2, z2, baseTop + level)) changed++;
      }
      if (changed > 30) {
        built++;
        HILLS.push({ x: found[0], z: found[1], y: baseTop + 3, r: R });
        U.points.push({ kind: 'pink-hill', x: found[0], y: baseTop + 4, z: found[1] });
      }
    }
    U.pinkHillsBuilt = built;
  }

  function carveStream(ax, az, bx, bz, ph) {
    var pts = densify(curve(ax, az, bx, bz, ph));
    var laid = 0;
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], z = pts[i][1];
      var dx = i < pts.length - 1 ? pts[i + 1][0] - x : x - pts[Math.max(0, i - 1)][0];
      var dz = i < pts.length - 1 ? pts[i + 1][1] - z : z - pts[Math.max(0, i - 1)][1];
      var L = Math.hypot(dx, dz) || 1;
      var nx = -dz / L, nz = dx / L;
      for (var o = -2; o <= 2; o++) {
        var px = Math.round(x + nx * o), pz = Math.round(z + nz * o);
        if (isRoad(px, pz)) continue;
        if (castleClear(CS, px, pz) < 22) continue;
        if (Math.hypot(px - ORIGIN[0], pz - ORIGIN[1]) < 32) continue;
        var ci = colInfo(px, pz);
        if (ci.prot || ci.tree || ci.top < 2) continue;
        if (Math.abs(o) <= 1) {
          var bed = Math.max(SEA - 1, ci.top - 1);
          if (ci.top > bed + 1) {
            for (var y = ci.top; y > bed + 1; y--) put(px, y, pz, T.AIR, 'pink');
          }
          put(px, bed, pz, GRAVEL, 'pink');
          put(px, bed + 1, pz, T.WATER, 'pink');
          for (var k = 2; k <= 3; k++) {
            var b = getv(px, bed + k, pz);
            if (b && !TREEB[b] && (NAT[b] || PLANTB[b])) put(px, bed + k, pz, T.AIR, 'pink');
          }
          laid++;
        } else {
          put(px, ci.top, pz, (Math.abs(o) === 2 && hsh(px, pz, 4) > 0.5) ? GRAVEL : T.HEATHER, 'pink');
        }
      }
    }
    return laid;
  }

  function buildPinkStreams() {
    var built = 0;
    if (HILLS.length >= 2) {
      var n = carveStream(HILLS[0].x + 16, HILLS[0].z, HILLS[1].x - 16, HILLS[1].z, 0.7);
      if (n > 8) { built++; U.points.push({ kind: 'pink-stream', x: Math.round((HILLS[0].x + HILLS[1].x) / 2), y: HILLS[0].y, z: Math.round((HILLS[0].z + HILLS[1].z) / 2) }); }
    }
    if (HILLS.length >= 3) {
      var n2 = carveStream(HILLS[1].x, HILLS[1].z + 16, HILLS[2].x, HILLS[2].z - 16, 1.9);
      if (n2 > 8) built++;
    } else if (HILLS.length === 1) {
      var h = HILLS[0];
      var n3 = carveStream(h.x - 28, h.z + 20, h.x + 30, h.z + 26, 1.2);
      if (n3 > 8) built++;
    }
    if (HILLS.length >= 1 && built < 1) {
      var hh = HILLS[0];
      var n4 = carveStream(hh.x - 24, hh.z - 22, hh.x + 26, hh.z + 18, 2.2);
      if (n4 > 8) built++;
    }
    /* small calm pool beside the first stream */
    if (HILLS.length) {
      var p = HILLS[0];
      var px = p.x + 8, pz = p.z + 20;
      var pool = 0;
      for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
        if (dx * dx + dz * dz > 5) continue;
        var x = px + dx, z = pz + dz;
        if (isRoad(x, z) || castleClear(CS, x, z) < 22) continue;
        if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 32) continue;
        var ci = colInfo(x, z);
        if (ci.prot || ci.tree || ci.top < 2) continue;
        var bed = Math.max(SEA - 1, ci.top - 1);
        put(x, bed, z, GRAVEL, 'pink');
        put(x, bed + 1, z, T.WATER, 'pink');
        pool++;
      }
      if (pool > 4 && built < 2) built++;
    }
    U.pinkStreamsBuilt = built;
  }

  function markerCells() { return [[6, 6], [W - 7, D - 7]]; }
  function hasMarker() {
    try {
      var m = markerCells();
      return world[ID(m[0][0], 0, m[0][1])] === MARK && world[ID(m[1][0], 0, m[1][1])] === MARK;
    } catch (_) { return false; }
  }
  function writeMarker() {
    try {
      var m = markerCells();
      world[ID(m[0][0], 0, m[0][1])] = MARK;
      world[ID(m[1][0], 0, m[1][1])] = MARK;
      U.markerWritten = 1;
    } catch (_) {}
  }

  function measureSteps() {
    var maxStep = 0;
    for (var k in ROAD) {
      var p = k.split(','), x = +p[0], z = +p[1], h = ROADH[k];
      if (h === undefined) continue;
      var nbs = [[1, 0], [0, 1]];
      for (var i = 0; i < nbs.length; i++) {
        var nk = (x + nbs[i][0]) + ',' + (z + nbs[i][1]);
        if (ROADH[nk] === undefined) continue;
        var st = Math.abs(h - ROADH[nk]);
        if (st > maxStep) maxStep = st;
      }
    }
    U.maxRoadStep = maxStep;
  }

  function run() {
    var t0 = performance.now();
    buildSets();
    SEA = seaLevel();
    CS = castles();
    U.castles = CS.length;
    var so = spawnOrigin();
    if (!U.lockedOrigin) U.lockedOrigin = [so[0], so[1]];
    ORIGIN = [U.lockedOrigin[0], U.lockedOrigin[1]];
    ROAD = {}; ROADH = {}; TOPC = {}; TOUCH = {}; modified = 0; outsideTouch = 0;
    MINCC = Infinity; PINKMIN = Infinity;
    U.roadSegments = 0; U.routes = []; U.points = []; U.fordCells = 0; U.oceanPaved = 0;
    buildRoads();
    buildPinkHills();
    buildPinkStreams();
    var dirty = 0;
    for (var key in TOUCH) {
      var pp = key.split(','), x = +pp[0], z = +pp[1];
      if (inStored(x, z)) {
        try { if (typeof markDirty === 'function') markDirty(x, z); dirty++; } catch (_) {}
      }
    }
    if (outsideTouch) {
      try { if (WIN.__c320) WIN.__c320.dirty = 1; } catch (_) {}
      try { if (WIN.__c324 && WIN.__c324.cache && WIN.__c324.cache.clear) WIN.__c324.cache.clear(); } catch (_) {}
    }
    U.blocksModified = modified;
    U.chunksDirtied = dirty;
    U.outsideCells = outsideTouch;
    U.minCastleClearance = isFinite(MINCC) ? +MINCC.toFixed(1) : null;
    U.minSpawnDistPink = isFinite(PINKMIN) ? +PINKMIN.toFixed(1) : null;
    measureSteps();
    if (modified > 0) writeMarker();
    U.runs++;
    U.ms = Math.round(performance.now() - t0);
  }

  function worldKey() {
    try { return String(W) + 'x' + String(D) + 'x' + String(H) + ':' + (typeof gSeed !== 'undefined' ? gSeed : ''); } catch (_) { return 'w'; }
  }
  var seenWorld = null, seenKey = null;

  function tick() {
    U.ticks++;
    try {
      if (!ready() || !overworld()) return;
      if (mapPending()) { U.waitingForMap = 1; return; }
      U.waitingForMap = 0;
      var key = worldKey();
      if (seenWorld === world && seenKey === key) {
        U.walkChecks++;
        return;
      }
      if (hasMarker()) {
        seenWorld = world; seenKey = key;
        U.alreadyApplied = 1;
        if (!U.lockedOrigin) {
          var so = spawnOrigin();
          U.lockedOrigin = [so[0], so[1]];
        }
        return;
      }
      seenWorld = world; seenKey = key;
      U.lockedOrigin = null;
      run();
    } catch (e) { ERR('tick', e); }
  }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.off = isOff() ? 1 : 0;
    o.points = U.points.slice();
    o.routes = U.routes.slice();
    return o;
  };
  U.isOnRoad = function (x, z) { return isRoad(x, z); };
  U.teleportTo = function (index) {
    try {
      var pts = U.points; if (!pts.length || typeof P === 'undefined' || !P) return null;
      var i = ((index | 0) % pts.length + pts.length) % pts.length, q = pts[i];
      P.x = q.x + 2.5; P.z = q.z + 2.5; P.y = (q.y || SEA + 2) + 2.2;
      var dx = q.x - P.x, dz = q.z - P.z;
      P.yaw = Math.atan2(-dx, -dz); P.pitch = -0.35;
      try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      return { index: i, point: q };
    } catch (e) { ERR('teleport', e); return null; }
  };
  U.tick = tick;

  setTimeout(tick, 1600);
  setInterval(tick, 5000);
})(typeof window !== 'undefined' ? window : this);
