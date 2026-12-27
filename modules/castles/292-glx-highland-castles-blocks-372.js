
/* GLX-HIGHLAND-CASTLES-BLOCKS-372: Northern Highland Skeleton Gothic Mountain Castles built from REAL 1x1x1 Glencraft world blocks.
   Two monumental pale-stone Gothic mountain fortresses on northern Highland peaks: stepped dark-slate crag with retaining bastions,
   switchback stone mountain path, lower gatehouse bailey, mid-tier buttressed curtain wall and courtyard, upper Gothic keep with
   hollow great hall, twin dark-slate spires and corner towers, crenellated walkable battlements, snow-dusted ledges.
   Native chunk mesher: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noHighlandCastlesBlocks372=1, window.__noHighlandCastlesBlocks372, localStorage.glen_nohighlandcastlesblocks372 === '1'. */
(function glxHighlandCastlesBlocks372(WIN) {
  'use strict';
  if (!WIN || WIN.__highlandCastlesBlocks372) return;

  var U = WIN.__highlandCastlesBlocks372 = {
    ver: 'highland-castles-blocks-372-1', enabled: 1, built: 0, runs: 0, ticks: 0, alreadyApplied: 0,
    blockCount: 0, castles: 0, towers: 0, windows: 0, pathCells: 0, rampartCells: 0, hallCells: 0,
    outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0,
    minSpawnDist: null, minCastleClearance: null, minSelfDist: null,
    mapMode: '', placementMode: '', roadCellsSkipped: 0, restored: 0, sites: [], points: [], err: null, ms: 0,
    liveDisabled: 0, skyTrim: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noHighlandCastlesBlocks372) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noHighlandCastlesBlocks372=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nohighlandcastlesblocks372') === '1') return true; } catch (_) {}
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
    if (y < 1 || y >= H - 2) return false;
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

  /* ---------- palette (native ids) ---------- */
  var WHITE = 156, HARL = 151, BRICK = 28, MOSS = 29, STONE = 3, COBBLE = 12, SLATE = 152, DEEP = 133, SNOW = 255, GRASS = 1, HEATH = 4;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    WHITE = T.WSTONE !== undefined ? T.WSTONE : 156;
    HARL = T.HARL !== undefined ? T.HARL : 151;
    BRICK = T.STONEBRICK !== undefined ? T.STONEBRICK : 28;
    MOSS = T.MOSSYBRICK !== undefined ? T.MOSSYBRICK : 29;
    STONE = T.STONE !== undefined ? T.STONE : 3;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    DEEP = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133;
    SNOW = T.PACKSNOW !== undefined ? T.PACKSNOW : 255;
    GRASS = T.GRASS !== undefined ? T.GRASS : 1;
    HEATH = T.HEATHER !== undefined ? T.HEATHER : 4;
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[T.WATER !== undefined ? T.WATER : 5] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
  }
  function naturalTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || LIQ[b]) continue;
      return y;
    }
    return SEA;
  }

  /* ---------- location ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() { return ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2; }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale(); return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function regionName(x, z) {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || '').toLowerCase(); } catch (_) {}
    return '';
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
    try { var g = gv('g9spawn'); if (g && g.length >= 3) return [g[0], g[2]]; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    try { var P = gv('P'); if (P) return [P.x, P.z]; } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }

  var FOOT = 50; /* footprint radius including mountain skirt and path */
  var CS = [], SP = null;
  function roadHits(cx, cz) {
    var n = 0;
    for (var dx = -FOOT; dx <= FOOT; dx += 3) for (var dz = -FOOT; dz <= FOOT + 8; dz += 3) if (onRoad(cx + dx, cz + dz)) n++;
    return n;
  }
  function clearanceOK(cx, cz, placed) {
    if (SP && Math.hypot(cx - SP[0], cz - SP[1]) < 48 + FOOT) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(cx - CS[i].x, cz - CS[i].z) < 40 + FOOT * 0.5) return false;
    for (var p = 0; p < placed.length; p++) if (Math.hypot(cx - placed[p][0], cz - placed[p][1]) < 2 * FOOT + 12) return false;
    if (U.mapMode !== 'disc' && (cx < FOOT + 2 || cz < FOOT + 2 || cx > W - FOOT - 3 || cz > D - FOOT - 3)) return false;
    if (roadHits(cx, cz) > 0) return false;
    if (LIQ[getv(cx, naturalTop(cx, cz), cz)]) return false;
    return true;
  }
  function peakScore(cx, cz) {
    var c = naturalTop(cx, cz), s = c * 2;
    for (var a = 0; a < 8; a++) {
      var an = a / 8 * Math.PI * 2;
      s -= Math.abs(naturalTop(Math.round(cx + Math.cos(an) * 14), Math.round(cz + Math.sin(an) * 14)) - c) * 0.15;
    }
    return s;
  }
  function chooseSites() {
    CS = castles(); SP = spawnXZ();
    var cands = [];
    var disc = discOn() && W >= 600;
    U.mapMode = disc ? 'disc' : 'fallback';
    if (disc) {
      var c = discCenter(), s = discScale();
      for (var lx = -300; lx <= 320; lx += 8) for (var lz = -980; lz <= -420; lz += 8) {
        var x = Math.round(c[0] + lx * s), z = Math.round(c[1] + lz * s);
        var rn = regionName(x, z);
        if (rn && rn.indexOf('scots_pine') < 0 && rn.indexOf('highland') < 0) continue;
        cands.push([x, z]);
      }
      U.placementMode = cands.length ? 'north_highlands_region' : 'disc_north_fallback';
      if (!cands.length) {
        for (var lx2 = -300; lx2 <= 320; lx2 += 8) for (var lz2 = -980; lz2 <= -420; lz2 += 8) cands.push([Math.round(c[0] + lx2 * s), Math.round(c[1] + lz2 * s)]);
      }
    } else {
      for (var fx = FOOT + 2; fx < W - FOOT - 2; fx += 6) for (var fz = FOOT + 2; fz < Math.floor(D * 0.5); fz += 6) cands.push([fx, fz]);
      U.placementMode = 'fallback_north_peaks';
    }
    var scored = cands.map(function (p) { return [peakScore(p[0], p[1]), p[0], p[1]]; });
    scored.sort(function (a, b) { return b[0] - a[0]; });
    var placed = [];
    for (var i = 0; i < scored.length && placed.length < 2; i++) {
      var cx = scored[i][1], cz = scored[i][2];
      /* refine to local peak within +-4 */
      var bt = naturalTop(cx, cz);
      for (var ox = -4; ox <= 4; ox++) for (var oz = -4; oz <= 4; oz++) { var t = naturalTop(cx + ox, cz + oz); if (t > bt) { bt = t; } }
      if (!clearanceOK(cx, cz, placed)) continue;
      placed.push([cx, cz]);
    }
    if (placed.length < 2) {
      /* relax road rule */
      for (var j = 0; j < scored.length && placed.length < 2; j++) {
        var qx = scored[j][1], qz = scored[j][2];
        var dup = placed.some(function (p) { return Math.hypot(p[0] - qx, p[1] - qz) < 2 * FOOT + 12; });
        if (dup) continue;
        if (SP && Math.hypot(qx - SP[0], qz - SP[1]) < 48 + FOOT) continue;
        var bad = false;
        for (var k = 0; k < CS.length; k++) if (Math.hypot(qx - CS[k].x, qz - CS[k].z) < 40 + FOOT * 0.5) bad = true;
        if (bad) continue;
        if (U.mapMode !== 'disc' && (qx < FOOT + 2 || qz < FOOT + 2 || qx > W - FOOT - 3 || qz > D - FOOT - 3)) continue;
        placed.push([qx, qz]);
        U.placementMode += '_relaxed';
      }
    }
    return placed;
  }

  /* ================= blueprint =================
  /* ================= monumental blueprint =================
     local coords: +lz toward the front gate / mountain path. All ly values are WORLD y. */
  var PLAN = new Map(), KIND = new Map(), LOCK = new Set();
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) { var k = lk(x, y, z); if (LOCK.has(k)) return; PLAN.set(k, b); if (kind) KIND.set(k, kind); }
  function PF(x, y, z, b, kind) { var k = lk(x, y, z); PLAN.set(k, b); if (kind) KIND.set(k, kind); LOCK.add(k); }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }

  var V = 11, TIP = 87;             /* valley floor block, spire tip limit */
  var LB = 19, MF = 35, KF = 47;    /* floor blocks: lower bailey, mid courtyard, upper keep */
  var WINDOWS = 0, TOWERS = 0, RAMP = [], HALL = [], PATHPTS = [], BUTT = 0;
  var VARIANT = 0;

  function pale(x, y, z, salt) {
    var h = hsh(x * 2 + y, z * 2 - y, salt || 3);
    if (y <= LB + 1) { if (h > 0.7) return DEEP; if (h > 0.4) return SLATE; return COBBLE; }
    if (y <= MF + 2) { if (h > 0.8) return DEEP; if (h > 0.55) return SLATE; if (h > 0.4) return COBBLE; return SLATE; }
    if (y <= MF + 6) { if (h > 0.7) return SLATE; return WHITE; }
    if (h > 0.91) return BRICK;
    if (h > 0.83) return HARL;
    if (h < 0.05) return STONE;
    return WHITE;
  }
  function rock(x, y, z, top) {
    var h = hsh(x, z * 3 + y, 9);
    if (y === top) {
      if (top >= MF - 2 && h > 0.62) return SNOW;
      if (h > 0.84) return MOSS;
      if (h > 0.58) return COBBLE;
      return h > 0.3 ? SLATE : STONE;
    }
    /* strata bands */
    var band = Math.floor(y / 3) % 3;
    if (h > 0.86) return DEEP;
    if (band === 0) return h > 0.45 ? SLATE : DEEP;
    if (band === 1) return h > 0.5 ? STONE : SLATE;
    return h > 0.5 ? SLATE : COBBLE;
  }

  /* jagged mountain: summit plateau at MF-1, plunging to the carved valley V */
  function mtnR(ang) {
    var base = VARIANT ? 33 : 35;
    return base + 3.0 * Math.sin(ang * 3 + 0.4) + 1.8 * Math.sin(ang * 5 + 1.9) + 1.0 * Math.cos(ang * 9 + 0.3) + 0.6 * Math.sin(ang * 13);
  }
  function mtnTop(lx, lz) {
    var d = Math.hypot(lx * (VARIANT ? 0.86 : 1), lz * 0.94);
    var ang = Math.atan2(lz, lx);
    var R = mtnR(ang);
    var plateau = 17;
    if (d <= plateau) return MF - 1;
    var f = Math.min(1.25, (d - plateau) / (R - plateau));
    var t = (MF - 1) - Math.pow(f, 0.92) * (MF - 1 - V);
    /* cliff bands: steep faces broken by narrow ledges */
    t = Math.floor(t);
    var rib = Math.abs(Math.sin(ang * 5 + 0.6 + d * 0.03));
    if (d > plateau + 1 && f < 1.05) {
      if (rib > 0.9) t += 3; else if (rib > 0.8) t += 2; else if (rib > 0.72) t += 1;
      if (rib < 0.08) t -= 2;
    }
    var n = hsh(lx, lz, 4);
    if (n > 0.86) t += 1;
    if (f > 1) t = V + Math.max(0, Math.floor((1.25 - f) * 8));
    return Math.max(V, t);
  }

  /* ---------- primitives ---------- */
  function box(x0, x1, y0, y1, z0, z1, fn, kind) {
    for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) for (var y = y0; y <= y1; y++) P(x, y, z, typeof fn === 'function' ? fn(x, y, z) : fn, kind);
  }
  function clearBox(x0, x1, y0, y1, z0, z1) { box(x0, x1, y0, y1, z0, z1, 0, 'air'); }

  /* tall pointed-arch window cut through a wall: width w (odd), straight height hs, on plane; axis 'x' means wall runs along x */
  function lancet(cx, cz, axis, y0, w, hs, depth) {
    var hw = (w - 1) / 2;
    for (var d = 0; d < depth; d++) {
      for (var o = -hw; o <= hw; o++) {
        for (var y = y0; y < y0 + hs; y++) {
          if (axis === 'x') P(cx + o, y, cz + d, 0, 'window'); else P(cx + d, y, cz + o, 0, 'window');
        }
      }
      /* pointed head: stepped */
      for (var s = 0; s <= hw + 1; s++) {
        var ww = hw - s + (s === 0 ? 0 : 0);
        var top = hw + 1 - s;
        for (var o2 = -hw + s; o2 <= hw - s; o2++) {
          if (s > hw) break;
          if (axis === 'x') P(cx + o2, y0 + hs + s, cz + d, 0, 'window'); else P(cx + d, y0 + hs + s, cz + o2, 0, 'window');
        }
      }
      if (axis === 'x') P(cx, y0 + hs + hw + 1, cz + d, 0, 'window'); else P(cx + d, y0 + hs + hw + 1, cz, 0, 'window');
    }
    /* mullion for wide windows */
    if (w >= 3) for (var d2 = 0; d2 < depth; d2++) for (var y2 = y0; y2 < y0 + hs; y2++) {
      if (axis === 'x') P(cx, y2, cz + d2, BRICK, 'mullion'); else P(cx + d2, y2, cz, BRICK, 'mullion');
    }
    /* pale surround */
    WINDOWS++;
  }

  /* needle spire: square base half-width w0 at y0, tapering to a single block at tip */
  function needle(cx, cz, y0, tip, w0, salt) {
    var h = tip - y0;
    if (h < 3) return;
    for (var y = y0; y <= tip; y++) {
      var f = (y - y0) / h;
      var w = (h >= 18 ? 2 : 1);
      if (f > 0.38) w = 1;
      if (f > 0.86) w = 0;
      if (y >= tip - 2) w = 0;
      for (var dx = -w; dx <= w; dx++) for (var dz = -w; dz <= w; dz++) {
        if (w >= 2 && Math.abs(dx) === w && Math.abs(dz) === w) continue;
        var edge = Math.abs(dx) === w || Math.abs(dz) === w;
        if (w >= 2 && !edge && y < tip - 2) { P(cx + dx, y, cz + dz, SLATE, 'spire'); continue; }
        var b = ((y % 5) === 0) ? BRICK : WHITE;
        /* vertical ribs on the corners and faces */
        if (w >= 1 && (Math.abs(dx) === w && Math.abs(dz) === w)) b = ((y % 4) === 0) ? WHITE : DEEP;
        else if (w >= 2 && (dx === 0 || dz === 0) && edge) b = ((y % 3) === 0) ? DEEP : SLATE;
        P(cx + dx, y, cz + dz, b, 'spire');
      }
      /* corner crockets / pinnacle nubs */
      if (false && w >= 2 && (y - y0) % 4 === 2) {
        P(cx + w + 1, y, cz + w + 1, WHITE, 'crocket'); P(cx - w - 1, y, cz - w - 1, WHITE, 'crocket');
        P(cx + w + 1, y, cz - w - 1, WHITE, 'crocket'); P(cx - w - 1, y, cz + w + 1, WHITE, 'crocket');
      }
      /* lucarnes at the spire foot */
      if (y === y0 + 1 && w >= 2) {
        P(cx, y, cz + w, WHITE, 'lucarne'); P(cx, y + 1, cz + w, WHITE, 'lucarne'); P(cx, y + 2, cz + w, SLATE, 'lucarne');
        P(cx, y, cz - w, WHITE, 'lucarne'); P(cx, y + 1, cz - w, WHITE, 'lucarne'); P(cx, y + 2, cz - w, SLATE, 'lucarne');
      }
      /* snow on ledges */
      if (w >= 1 && f > 0.3 && hsh(y, salt, 8) > 0.5) P(cx + w, y, cz, SNOW, 'snow');
    }
    P(cx, tip, cz, WHITE, 'spire');
  }

  /* square Gothic tower: half width hw, base..top body, crenellated crown with corner pinnacles, needle spire to spireTip */
  function tower(tx, tz, hw, base, top, spireTip, salt, opt) {
    opt = opt || {};
    TOWERS++;
    for (var x = tx - hw; x <= tx + hw; x++) for (var z = tz - hw; z <= tz + hw; z++) {
      var edge = Math.abs(x - tx) === hw || Math.abs(z - tz) === hw;
      var corner = Math.abs(x - tx) === hw && Math.abs(z - tz) === hw;
      for (var y = base; y <= top; y++) {
        if (edge) {
          var b = pale(x, y, z, salt);
          if (corner) b = ((y - base) % 5 === 4) ? BRICK : WHITE;
          else if ((y - base) % 7 === 6) b = BRICK;
          P(x, y, z, b, 'tower');
        } else {
          if ((y - base) % 6 === 0) P(x, y, z, SLATE, 'towerfloor');
          else P(x, y, z, 0, 'air');
        }
      }
    }
    /* clasping corner buttresses stepping in with set-offs */
    for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
      var cxr = tx + sx * hw, czr = tz + sz * hw;
      for (var s = 0; s < 3; s++) {
        var lim = top - 1 - s * Math.floor((top - base) / 4);
        for (var yy = base - 14; yy <= lim; yy++) {
          var bb = ((yy - base) % 7 === 6) ? BRICK : WHITE;
          P(cxr + sx * (s + 1), yy, czr, bb, 'buttress');
          P(cxr, yy, czr + sz * (s + 1), bb, 'buttress');
        }
        P(cxr + sx * (s + 1), lim + 1, czr, SLATE, 'buttress'); P(cxr, lim + 1, czr + sz * (s + 1), SLATE, 'buttress');
      }
    }
    /* tall lancets, two or three rows */
    var faces = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    var rows = top - base > 22 ? [4, 13, 21] : (top - base > 13 ? [4, 12] : [3]);
    for (var f = 0; f < 4; f++) for (var r = 0; r < rows.length; r++) {
      var wy = base + rows[r];
      if (wy + 6 > top) continue;
      var fx = tx + faces[f][0] * hw, fz = tz + faces[f][1] * hw;
      lancet(fx, fz, faces[f][0] !== 0 ? 'z' : 'x', wy, 1, 4, 1);
      /* recessed reveal: dark brick surround sides */
      if (faces[f][0] !== 0) { P(fx, wy + 5, fz, 0, 'window'); }
    }
    /* crown: roof deck, crenellations, corner pinnacles */
    for (var x2 = tx - hw; x2 <= tx + hw; x2++) for (var z2 = tz - hw; z2 <= tz + hw; z2++) {
      var e2 = Math.abs(x2 - tx) === hw || Math.abs(z2 - tz) === hw;
      if (!e2) { P(x2, top, z2, SLATE, 'towerroof'); continue; }
      P(x2, top + 1, z2, ((x2 + z2) & 1) === 0 ? WHITE : BRICK, 'crenel');
      if (((x2 + z2) & 1) === 0) P(x2, top + 2, z2, WHITE, 'crenel');
    }
    if (hw >= 2) for (var sx2 = -1; sx2 <= 1; sx2 += 2) for (var sz2 = -1; sz2 <= 1; sz2 += 2) {
      var px = tx + sx2 * hw, pz = tz + sz2 * hw;
      for (var py = top + 1; py <= top + 4; py++) P(px, py, pz, py === top + 4 ? SLATE : WHITE, 'pinnacle');
      needle(px, pz, top + 5, top + 8, 0, salt);
    }
    if (spireTip > top + 3) {
      /* spire base drum */
      needle(tx, tz, top + 2, spireTip, hw, salt);
    }
  }

  function pinnacle(px, pz, y0, h) {
    for (var y = y0; y < y0 + h - 2; y++) P(px, y, pz, ((y - y0) % 3 === 2) ? BRICK : WHITE, 'pinnacle');
    P(px, y0 + h - 2, pz, SLATE, 'pinnacle'); P(px, y0 + h - 1, pz, WHITE, 'pinnacle');
  }

  /* flying buttress: pier at (px,pz) rising to pierTop, then stepped arch flying to (qx,qz) at wallTop */
  function flying(px, pz, qx, qz, base, pierTop, wallTop) {
    BUTT++;
    var steps = Math.max(Math.abs(qx - px), Math.abs(qz - pz));
    for (var y = base - 12; y <= pierTop; y++) {
      P(px, y, pz, ((y - base) % 6 === 5) ? BRICK : WHITE, 'flypier');
      /* pier thickens lower down */
      if (y < pierTop - 6) { P(px + Math.sign(px - qx), y, pz, WHITE, 'flypier'); }
    }
    pinnacle(px, pz, pierTop + 1, 6);
    for (var s = 1; s < steps; s++) {
      var x = Math.round(px + (qx - px) * s / steps), z = Math.round(pz + (qz - pz) * s / steps);
      var t = s / steps;
      var ay = Math.round(pierTop - 1 + (wallTop - pierTop + 1) * Math.sin(t * Math.PI / 2));
      P(x, ay, z, WHITE, 'flyarch');
      P(x, ay - 1, z, BRICK, 'flyarch');
      if (s % 2 === 0) P(x, ay + 1, z, WHITE, 'flyarch');
    }
  }

  function buildPlan(variant) {
    PLAN = new Map(); KIND = new Map(); LOCK = new Set();
    WINDOWS = 0; TOWERS = 0; RAMP = []; HALL = []; PATHPTS = []; BUTT = 0;
    VARIANT = variant;
    var x, z, y, i;
    TIP = H - 3;
    V = Math.max(5, TIP - 76);
    LB = V + 8; MF = V + 24; KF = V + 36;

    /* ---- jagged mountain crag down to the valley ---- */
    var EXT = 50;
    for (x = -EXT; x <= EXT; x++) for (z = -EXT; z <= EXT + 2; z++) {
      var mt = mtnTop(x, z);
      var d = Math.hypot(x, z);
      if (d > 50) continue;
      for (y = V - 14; y <= mt; y++) P(x, y, z, rock(x, y, z, mt), 'crag');
      for (y = mt + 1; y <= TIP; y++) P(x, y, z, 0, 'carve');
    }

    /* ---- lower bailey terrace (front) ---- */
    for (x = -14; x <= 14; x++) for (z = 10; z <= 27; z++) {
      var eb = Math.abs(x) >= 13 || z >= 26;
      for (y = V - 14; y < LB; y++) P(x, y, z, eb ? (((y - LB) % 5 === 0) ? DEEP : (hsh(x, z, y) > 0.5 ? SLATE : COBBLE)) : COBBLE, 'bastion');
      P(x, LB, z, eb ? BRICK : (((x + z) & 3) === 0 ? BRICK : COBBLE), 'baileyfloor');
      for (y = LB + 1; y <= TIP; y++) P(x, y, z, 0, 'air');
    }
    /* ---- mid courtyard terrace ---- */
    for (x = -18; x <= 18; x++) for (z = -18; z <= 9; z++) {
      for (y = V - 14; y < MF; y++) P(x, y, z, hsh(x, z, y) > 0.55 ? SLATE : (hsh(x, y, z) > 0.5 ? DEEP : COBBLE), 'bastion');
      P(x, MF, z, ((x * 3 + z) % 5 === 0) ? COBBLE : BRICK, 'courtfloor');
      for (y = MF + 1; y <= TIP; y++) P(x, y, z, 0, 'air');
    }

    /* ---- lower bailey curtain + gatehouse ---- */
    for (x = -14; x <= 14; x++) for (z = 10; z <= 27; z++) {
      var onw = Math.abs(x) >= 12 || z >= 25 || z <= 11;
      if (!onw) continue;
      if (z <= 11 && Math.abs(x) < 12) continue; /* back of bailey opens to the courtyard stair */
      for (y = LB + 1; y <= LB + 7; y++) P(x, y, z, pale(x, y, z, 7), 'baileywall');
      var outer = Math.abs(x) === 14 || z === 27 || Math.abs(x) === 12 || z === 25;
      if (Math.abs(x) === 14 || z === 27) { if (((x + z) & 1) === 0) P(x, LB + 8, z, WHITE, 'crenel'); }
      else RAMP.push([x, LB + 7, z]);
    }
    /* bailey corner turrets */
    var bc = [[-13, 26], [13, 26], [-13, 12], [13, 12]];
    for (i = 0; i < bc.length; i++) tower(bc[i][0], bc[i][1], 2, LB - 10, LB + 13, LB + 22, 40 + i);
    /* gatehouse */
    for (x = -5; x <= 5; x++) for (z = 24; z <= 28; z++) for (y = LB + 1; y <= LB + 13; y++) P(x, y, z, pale(x, y, z, 8), 'gatehouse');
    for (x = -1; x <= 1; x++) for (z = 24; z <= 28; z++) for (y = LB + 1; y <= LB + 5; y++) P(x, y, z, 0, 'gate');
    for (z = 24; z <= 28; z++) { P(0, LB + 6, z, 0, 'gate'); }
    for (z = 28; z <= 28; z++) { P(-2, LB + 6, z, BRICK); P(2, LB + 6, z, BRICK); P(-1, LB + 7, z, BRICK); P(1, LB + 7, z, BRICK); P(0, LB + 7, z, 0, 'gate'); P(0, LB + 8, z, BRICK); }
    /* gatehouse tall lancet above the arch */
    lancet(0, 28, 'x', LB + 9, 1, 2, 1);
    for (x = -5; x <= 5; x++) for (z = 24; z <= 28; z++) if ((Math.abs(x) === 5 || z === 24 || z === 28) && ((x + z) & 1) === 0) { P(x, LB + 14, z, WHITE, 'crenel'); P(x, LB + 15, z, WHITE, 'crenel'); }
    for (var gs = -1; gs <= 1; gs += 2) tower(gs * 7, 26, 2, LB - 12, LB + 17, LB + 29, 50 + gs);
    /* arrow slits */
    for (var ax = -10; ax <= 10; ax += 4) { if (Math.abs(ax) < 6) continue; P(ax, LB + 4, 27, 0, 'slit'); P(ax, LB + 5, 27, 0, 'slit'); }

    /* ---- grand stair from lower bailey up to the mid courtyard ---- */
    /* bailey floor LB, courtyard MF: rise MF-LB = 16. Use a straight stepped stair x -3..3 from z=13 down? 
       Place stair going back: each step rises 1, from z=13 (LB+1) to z=-2 (MF). 16 steps. */
    for (i = 0; i < 16; i++) {
      var sz = 12 - i;
      var sy = LB + 1 + i;
      for (x = -3; x <= 3; x++) {
        for (y = V - 10; y <= sy; y++) P(x, y, sz, y === sy ? BRICK : COBBLE, 'stair');
        for (y = sy + 1; y <= sy + 5; y++) P(x, y, sz, 0, 'air');
      }
      for (var sd = -1; sd <= 1; sd += 2) {
        for (y = sy + 1; y <= sy + 3; y++) P(sd * 4, y, sz, pale(sd * 4, y, sz, 19), 'stairwall');
      }
    }

    /* ---- mid curtain wall, 4 thick, buttressed ---- */
    var CW = 19, CZ0 = -19, CZ1 = 10;
    for (x = -CW; x <= CW; x++) for (z = CZ0; z <= CZ1; z++) {
      var ex2 = Math.min(x + CW, CW - x), ez2 = Math.min(z - CZ0, CZ1 - z);
      var dd = Math.min(ex2, ez2);
      if (dd >= 4) continue;
      for (y = V - 12; y <= MF + 9; y++) {
        var wb = pale(x, y, z, 11);
        if (y <= LB) wb = (hsh(x, z, y) > 0.6 ? COBBLE : SLATE);
        else if (y <= MF) wb = hsh(x, y, z) > 0.8 ? COBBLE : pale(x, y, z, 11);
        if ((y - MF) === 9 && dd >= 1 && dd <= 2) wb = BRICK;
        P(x, y, z, wb, 'curtain');
      }
      if (dd === 0 || dd === 3) { if (((x + z) & 1) === 0) { P(x, MF + 10, z, WHITE, 'crenel'); P(x, MF + 11, z, WHITE, 'crenel'); } }
      else RAMP.push([x, MF + 9, z]);
    }
    /* curtain buttresses with pinnacles */
    for (var bx = -15; bx <= 15; bx += 5) {
      if (Math.abs(bx) < 4) continue;
      for (var s2 = 0; s2 < 3; s2++) {
        var zz = CZ0 - 1 - s2;
        for (y = V - 8; y <= MF + 7 - s2 * 3; y++) P(bx, y, zz, pale(bx, y, zz, 12), 'buttress');
        P(bx, MF + 8 - s2 * 3, zz, SLATE, 'buttress');
      }
      pinnacle(bx, CZ0 - 1, MF + 8, 5);
    }
    for (var bz = -14; bz <= 6; bz += 5) {
      for (var s3 = 0; s3 < 3; s3++) {
        for (y = V - 8; y <= MF + 7 - s3 * 3; y++) { P(-CW - 1 - s3, y, bz, pale(bx, y, bz, 13), 'buttress'); P(CW + 1 + s3, y, bz, pale(bx, y, bz, 13), 'buttress'); }
      }
    }
    /* tall curtain lancets */
    for (var lx2 = -12; lx2 <= 12; lx2 += 6) { if (Math.abs(lx2) < 3) continue; lancet(lx2, CZ0, 'x', MF + 3, 1, 4, 1); lancet(lx2, CZ0 + 1, 'x', MF + 3, 1, 4, 1); }
    for (var lz2 = -12; lz2 <= 4; lz2 += 5) { lancet(-CW, lz2, 'z', MF + 3, 1, 4, 1); lancet(CW, lz2, 'z', MF + 3, 1, 4, 1); }
    /* front curtain opening where the grand stair arrives (stair ends at z=-3) */
    /* curtain stair from courtyard up to wall-walk */
    for (i = 0; i < 10; i++) {
      var sz2 = 5 - i;
      for (x = 13; x <= 14; x++) {
        for (y = MF - 6; y <= MF + 1 + i; y++) P(x, y, sz2, y === MF + 1 + i ? BRICK : pale(x, y, sz2, 14), 'rampstair');
        for (y = MF + 2 + i; y <= MF + 4 + i; y++) P(x, y, sz2, 0, 'air');
      }
    }

    /* ---- upper keep ---- */
    var KZ = -7, KW = 8, KD = 7;
    for (x = -KW; x <= KW; x++) for (z = KZ - KD; z <= KZ + KD; z++) {
      var kx = Math.min(x + KW, KW - x), kz = Math.min(z - (KZ - KD), KZ + KD - z);
      var kd = Math.min(kx, kz);
      for (y = MF - 2; y < KF; y++) P(x, y, z, COBBLE, 'keepbase');
      for (y = KF; y <= KF + 20; y++) {
        if (kd >= 2) {
          if (y === KF) P(x, y, z, ((x + z) & 1) ? BRICK : WHITE, 'keepfloor');
          else P(x, y, z, 0, 'air');
        } else {
          var kb = pale(x, y, z, 15);
          if ((y - KF) % 6 === 5) kb = BRICK;
          if (kd === 0 && (x === -KW || x === KW) && (z === KZ - KD || z === KZ + KD)) kb = ((y - KF) % 5 === 4) ? BRICK : WHITE;
          P(x, y, z, kb, 'keep');
        }
      }
      /* vaulted ceiling */
      if (kd >= 2) {
        var inset = kd - 2;
        var cy = KF + 13 + Math.min(4, inset);
        for (y = cy; y <= KF + 20; y++) P(x, y, z, y === cy ? BRICK : pale(x, y, z, 16), 'vault');
        HALL.push([x, KF + 1, z]);
      }
    }
    /* keep roof deck: flat dark slate with crenellated parapet, so the needles soar above it */
    for (x = -KW; x <= KW; x++) for (z = KZ - KD; z <= KZ + KD; z++) {
      P(x, KF + 21, z, SLATE, 'roof');
      if ((x === -KW || x === KW || z === KZ - KD || z === KZ + KD) && ((x + z) & 1) === 0) { P(x, KF + 22, z, WHITE, 'crenel'); P(x, KF + 23, z, WHITE, 'crenel'); }
    }
    /* central soaring needle rising from the keep roof */
    needle(0, KZ, KF + 22, TIP, 3, 77);
    needle(-5, KZ - 4, KF + 22, TIP - 7, 2, 78);
    needle(5, KZ - 4, KF + 22, TIP - 7, 2, 79);

    /* great hall tall lancets, deeply recessed through 2-thick walls */
    for (var hw2 = -5; hw2 <= 5; hw2 += 5) { lancet(hw2, KZ - KD, 'x', KF + 4, 1, 6, 2); if (hw2 !== 0) lancet(hw2, KZ + KD - 1, 'x', KF + 4, 1, 6, 2); }
    for (var hw3 = -4; hw3 <= 4; hw3 += 4) { lancet(-KW, KZ + hw3, 'z', KF + 4, 1, 6, 2); lancet(KW - 1, KZ + hw3, 'z', KF + 4, 1, 6, 2); }
    /* rose-like tall centre window on the rear */
    lancet(0, KZ - KD, 'x', KF + 4, 3, 7, 2);
    /* columns */
    var cols = [[-4, -4], [4, -4], [-4, 3], [4, 3]];
    for (i = 0; i < cols.length; i++) for (y = KF + 1; y <= KF + 13; y++) P(cols[i][0], y, KZ + cols[i][1], (y === KF + 1 || y === KF + 13) ? BRICK : WHITE, 'column');
    /* alcoves */
    for (var sd2 = -1; sd2 <= 1; sd2 += 2) for (y = KF + 1; y <= KF + 3; y++) P(sd2 * (KW - 1), y, KZ, 0, 'alcove');
    /* keep entrance: courtyard MF -> keep KF (rise 12). Stair in front of the keep door */
    var kzF = KZ + KD;
    for (x = -1; x <= 1; x++) {
      for (y = KF + 1; y <= KF + 5; y++) { P(x, y, kzF, 0, 'door'); P(x, y, kzF - 1, 0, 'door'); }
      P(0, KF + 6, kzF, 0, 'door');
    }
    for (i = 0; i < 12; i++) {
      var kz3 = kzF + 12 - i;
      var ky = MF + 1 + i;
      for (x = -2; x <= 2; x++) {
        for (y = MF - 4; y <= ky; y++) P(x, y, kz3, y === ky ? BRICK : COBBLE, 'keepstair');
        for (y = ky + 1; y <= ky + 5; y++) P(x, y, kz3, 0, 'air');
      }
    }
    /* the top step lands at KF in front of door: i=11 -> ky = MF+12 = KF, z = kzF+1 */

    /* ---- flying buttresses from keep to piers ---- */
    for (var fb = -1; fb <= 1; fb += 2) {
      flying(fb * 14, KZ - 4, fb * (KW + 1), KZ - 4, MF, KF + 12, KF + 17);
      flying(fb * 14, KZ + 3, fb * (KW + 1), KZ + 3, MF, KF + 11, KF + 16);
    }

    /* ---- towers, turrets and needle spires ---- */
    var T0 = TIP;
    if (!variant) {
      /* corner curtain towers */
      tower(-17, -17, 3, Math.max(V - 2, mtnTop(-17, -17) - 5), KF + 14, T0 - 6, 21);
      tower(17, -17, 3, Math.max(V - 2, mtnTop(17, -17) - 5), KF + 14, T0 - 6, 22);
      tower(-17, 8, 3, Math.max(V - 2, mtnTop(-17, 8) - 5), KF + 8, T0 - 14, 23);
      tower(17, 8, 3, Math.max(V - 2, mtnTop(17, 8) - 5), KF + 8, T0 - 14, 24);
      /* twin rear spires + central great spire */
      tower(-6, -16, 3, KF - 2, KF + 22, T0 - 2, 25);
      tower(6, -16, 3, KF - 2, KF + 22, T0 - 2, 26);
      tower(0, -17, 3, KF + 2, KF + 26, T0, 27);
      /* keep corner turrets */
      tower(-9, -15, 1, KF + 10, KF + 24, KF + 33, 28);
      tower(9, -15, 1, KF + 10, KF + 24, KF + 33, 29);
      tower(-9, 1, 1, KF + 10, KF + 22, KF + 31, 30);
      tower(9, 1, 1, KF + 10, KF + 22, KF + 31, 31);
      /* cascading flank turrets down the mountain sides */
      tower(-24, -8, 2, Math.max(V - 2, mtnTop(-24, -8) - 5), MF + 12, MF + 26, 32);
      tower(24, -8, 2, Math.max(V - 2, mtnTop(24, -8) - 5), MF + 12, MF + 26, 33);
      tower(-23, 6, 2, Math.max(V - 2, mtnTop(-23, 6) - 5), MF + 6, MF + 19, 34);
      tower(23, 6, 2, Math.max(V - 2, mtnTop(23, 6) - 5), MF + 6, MF + 19, 35);
      tower(-20, -24, 2, Math.max(V - 2, mtnTop(-20, -24) - 5), MF + 8, MF + 22, 36);
      tower(20, -24, 2, Math.max(V - 2, mtnTop(20, -24) - 5), MF + 8, MF + 22, 37);
      tower(0, -27, 2, Math.max(V - 2, mtnTop(0, -27) - 5), MF + 14, MF + 30, 38);
    } else {
      tower(-18, -15, 3, Math.max(V - 2, mtnTop(-18, -15) - 5), KF + 12, T0 - 8, 31);
      tower(18, -15, 3, Math.max(V - 2, mtnTop(18, -15) - 5), KF + 16, T0 - 4, 32);
      tower(-18, 7, 2, Math.max(V - 2, mtnTop(-18, 7) - 5), KF + 4, T0 - 18, 33);
      tower(18, 7, 3, Math.max(V - 2, mtnTop(18, 7) - 5), KF + 6, T0 - 16, 34);
      tower(0, -17, 3, KF, KF + 26, T0, 35);
      tower(-7, -16, 2, KF, KF + 20, T0 - 5, 36);
      tower(8, -16, 2, KF, KF + 22, T0 - 3, 37);
      tower(-10, -14, 1, KF + 10, KF + 23, KF + 32, 38);
      tower(11, -14, 1, KF + 10, KF + 23, KF + 32, 39);
      tower(-26, -4, 2, Math.max(V - 2, mtnTop(-26, -4) - 5), MF + 10, MF + 24, 40);
      tower(26, -6, 2, Math.max(V - 2, mtnTop(26, -6) - 5), MF + 14, MF + 28, 41);
      tower(-24, 8, 2, Math.max(V - 2, mtnTop(-24, 8) - 5), MF + 4, MF + 17, 42);
      tower(24, 8, 2, Math.max(V - 2, mtnTop(24, 8) - 5), MF + 6, MF + 19, 43);
      tower(-14, -26, 2, Math.max(V - 2, mtnTop(-14, -26) - 5), MF + 8, MF + 22, 44);
      tower(14, -26, 2, Math.max(V - 2, mtnTop(14, -26) - 5), MF + 10, MF + 24, 45);
      tower(0, -28, 2, Math.max(V - 2, mtnTop(0, -28) - 5), MF + 14, MF + 30, 46);
    }

    /* recut the grand stair after walls: 1-block steps from the bailey up to the courtyard */
    for (i = 0; i < 16; i++) {
      var rz = 18 - i;
      var ry = LB + 1 + i;
      for (x = -3; x <= 3; x++) {
        for (y = V - 10; y <= ry; y++) P(x, y, rz, y === ry ? BRICK : COBBLE, 'stair');
        for (y = ry + 1; y <= ry + 5; y++) P(x, y, rz, 0, 'air');
      }
    }
    /* courtyard landing */
    for (x = -3; x <= 3; x++) for (z = 2; z <= 3; z++) {
      P(x, MF, z, BRICK, 'courtfloor');
      for (y = MF + 1; y <= MF + 5; y++) P(x, y, z, 0, 'air');
    }
    /* recut keep stair from courtyard up to the keep door */
    for (i = 0; i < 12; i++) {
      var kz4 = (KZ + KD) + 12 - i;
      var ky2 = MF + 1 + i;
      for (x = -2; x <= 2; x++) {
        for (y = MF - 4; y <= ky2; y++) P(x, y, kz4, y === ky2 ? BRICK : COBBLE, 'keepstair');
        for (y = ky2 + 1; y <= ky2 + 5; y++) P(x, y, kz4, 0, 'air');
      }
    }
    for (x = -1; x <= 1; x++) for (z = KZ + KD - 1; z <= KZ + KD; z++) for (y = KF + 1; y <= KF + 5; y++) P(x, y, z, 0, 'door');
    /* side switchback from the courtyard up to the keep door: two flights of 1-block steps */
    for (i = 0; i < 6; i++) {
      var ax = 5 + i, ay = MF + 1 + i;
      for (z = 4; z <= 5; z++) {
        for (y = MF - 3; y <= ay; y++) P(ax, y, z, y === ay ? BRICK : COBBLE, 'hallstair');
        for (y = ay + 1; y <= ay + 4; y++) P(ax, y, z, 0, 'air');
      }
    }
    for (x = 11; x <= 12; x++) for (z = 2; z <= 5; z++) {
      for (y = MF - 3; y <= MF + 6; y++) P(x, y, z, y === MF + 6 ? BRICK : COBBLE, 'hallstair');
      for (y = MF + 7; y <= MF + 11; y++) P(x, y, z, 0, 'air');
    }
    for (i = 0; i < 6; i++) {
      var bx2 = 10 - i, by2 = MF + 7 + i;
      for (z = 2; z <= 3; z++) {
        for (y = MF - 3; y <= by2; y++) P(bx2, y, z, y === by2 ? BRICK : COBBLE, 'hallstair');
        for (y = by2 + 1; y <= by2 + 4; y++) P(bx2, y, z, 0, 'air');
      }
    }
    /* high landing from the top step to the keep door */
    for (x = 1; x <= 5; x++) for (z = 1; z <= 3; z++) {
      if (z === 1 && x > 3) continue;
      for (y = MF - 3; y <= KF; y++) P(x, y, z, y === KF ? BRICK : COBBLE, 'hallstair');
      for (y = KF + 1; y <= KF + 4; y++) P(x, y, z, 0, 'air');
    }
    for (x = -1; x <= 1; x++) for (z = KZ + KD - 1; z <= KZ + KD; z++) for (y = KF + 1; y <= KF + 5; y++) P(x, y, z, 0, 'door');


    /* courtyard stair up to the curtain wall-walk, with a gap through the inner parapet */
    for (i = 0; i < 9; i++) {
      var wz3 = 6 - i, wy3 = MF + 1 + i;
      for (x = -14; x <= -13; x++) {
        for (y = MF - 3; y <= wy3; y++) P(x, y, wz3, y === wy3 ? BRICK : COBBLE, 'wallstair');
        for (y = wy3 + 1; y <= wy3 + 4; y++) P(x, y, wz3, 0, 'air');
      }
    }
    for (x = -17; x <= -13; x++) for (z = -3; z <= -2; z++) {
      for (y = MF - 3; y <= MF + 9; y++) P(x, y, z, y === MF + 9 ? BRICK : COBBLE, 'wallstair');
      for (y = MF + 10; y <= MF + 14; y++) P(x, y, z, 0, 'air');
    }

    /* ---- switchback mountain path from the valley up to the gate ---- */
    var legs = [
      [0, 29, 0, 32],
      [0, 32, 12, 32],
      [12, 32, 12, 37],
      [12, 37, -12, 37],
      [-12, 37, -12, 42],
      [-12, 42, 12, 42],
      [12, 42, 12, 47],
      [12, 47, -4, 47],
      [-4, 47, -4, 52]
    ];
    var cells = [];
    for (i = 0; i < legs.length; i++) {
      var L = legs[i];
      var steps = Math.max(Math.abs(L[2] - L[0]), Math.abs(L[3] - L[1]));
      for (var s = 0; s <= steps; s++) {
        var px = Math.round(L[0] + (L[2] - L[0]) * s / steps), pz = Math.round(L[1] + (L[3] - L[1]) * s / steps);
        if (!cells.length || cells[cells.length - 1][0] !== px || cells[cells.length - 1][1] !== pz) cells.push([px, pz]);
      }
    }
    var horiz = function (idx) {
      var a = cells[Math.max(0, idx - 1)], b = cells[Math.min(cells.length - 1, idx + 1)];
      return Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    };
    var top = LB;
    var rise = LB - V; /* descend to valley */
    for (i = 0; i < cells.length; i++) {
      var want = LB - Math.floor(i * rise / (cells.length - 1));
      if (want < top) top = want;
      if (top < V) top = V;
      var hz = horiz(i);
      for (var w = -2; w <= 2; w++) {
        var qx = cells[i][0] + (hz ? 0 : w), qz = cells[i][1] + (hz ? w : 0);
        var isEdge = Math.abs(w) === 2;
        for (y = V - 14; y < top; y++) PF(qx, y, qz, hsh(qx, qz, y) > 0.5 ? SLATE : COBBLE, 'pathbase');
        PF(qx, top, qz, isEdge ? BRICK : (((qx + qz) % 4 === 0) ? COBBLE : STONE), 'path');
        for (y = top + 1; y <= top + 4; y++) PF(qx, y, qz, 0, 'air');
        if (isEdge && (i % 5 === 0)) PF(qx, top + 1, qz, WHITE, 'pathpost');
        if (isEdge && (i % 5 === 0)) PF(qx, top + 2, qz, SLATE, 'pathpost');
      }
      PATHPTS.push([cells[i][0], top, cells[i][1]]);
    }
    silhouettePass();
  }

  /* silhouette pass: dark crag base, jagged flanking ridges, cascading ramparts, long needles */
  function silhouettePass() {
    var x, y, z, i;
    /* darken the lower outer shell so the fortress rises out of dark slate crag */
    var keys = Array.from(PLAN.keys());
    for (i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (LOCK.has(k)) continue;
      var b = PLAN.get(k);
      if (!b) continue;
      var p = k.split(','), lx = +p[0], ly = +p[1], lz = +p[2];
      if (ly <= V || ly > KF + 4) continue;
      if (b !== WHITE && b !== HARL && b !== BRICK) continue;
      var kind = KIND.get(k) || '';
      if (kind.indexOf('floor') >= 0 || kind === 'path' || kind === 'stair' || kind === 'keepfloor') continue;
      var exposed = false;
      var nb = [[1,0],[-1,0],[0,1],[0,-1]];
      for (var n = 0; n < 4; n++) {
        var ob = Pg(lx + nb[n][0], ly, lz + nb[n][1]);
        if (!ob) exposed = true;
      }
      if (!exposed) continue;
      var h = hsh(lx, lz, ly);
      P(lx, ly, lz, h > 0.72 ? DEEP : (h > 0.35 ? SLATE : COBBLE), kind);
    }
    /* jagged dark ridges flanking and behind the fortress */
    var ridges = VARIANT ? [
      [-38, -6, 11, 72], [-36, -24, 10, 66], [38, -10, 11, 74], [35, -27, 10, 64], [0, -40, 12, 76], [-22, -38, 9, 62], [23, -39, 9, 64], [-40, 16, 8, 48], [40, 14, 8, 50]
    ] : [
      [-39, -4, 11, 74], [-36, -25, 10, 66], [39, -8, 11, 72], [36, -26, 10, 67], [-3, -41, 12, 78], [-23, -38, 9, 63], [22, -40, 9, 62], [-41, 17, 8, 47], [41, 15, 8, 49]
    ];
    for (x = -48; x <= 48; x++) for (z = -48; z <= 50; z++) {
      var d = Math.hypot(x, z);
      if (d > 49) continue;
      var best = V;
      for (i = 0; i < ridges.length; i++) {
        var R = ridges[i];
        var dd = Math.hypot((x - R[0]) * 0.85, (z - R[1]) * 1.05);
        if (dd > R[2] + 4) continue;
        var f = Math.max(0, 1 - dd / (R[2] + 1));
        var ht = V + Math.pow(f, 1.35) * (R[3] - V);
        var jag = Math.abs(Math.sin(x * 0.7 + z * 0.45)) * 3 + (hsh(x, z, 21) > 0.8 ? 2 : 0) - (hsh(x, z, 22) > 0.85 ? 3 : 0);
        ht += jag * f;
        if (ht > best) best = ht;
      }
      best = Math.floor(best);
      if (best <= V + 1) continue;
      /* do not bury existing castle masonry or the path */
      var existTop = -1, masonry = false;
      for (y = TIP; y >= V - 2; y--) {
        var bb = Pg(x, y, z);
        if (bb) { if (existTop < 0) existTop = y; var kd = KIND.get(lk(x, y, z)) || ''; if (kd !== 'crag' && kd !== 'carve' && kd !== 'air') masonry = true; }
      }
      if (masonry && existTop > V + 3) continue;
      if (LOCK.has(lk(x, best, z)) || LOCK.has(lk(x, V, z))) continue;
      if (existTop >= best) continue;
      for (y = V - 14; y <= best; y++) P(x, y, z, rock(x, y, z, best), 'ridge');
      if (best >= 52 && hsh(x, z, 5) > 0.45) P(x, best, z, SNOW, 'ridge');
    }
    /* cascading rampart walls stepping down the front slopes */
    for (var side = -1; side <= 1; side += 2) {
      for (i = 0; i < 7; i++) {
        var rx = side * (16 + i * 3);
        var rz = 24 + i * 3;
        var topw = LB + 6 - i * 2;
        if (topw < V + 4) topw = V + 4;
        for (var t = 0; t < 4; t++) {
          var wx2 = rx + side * t;
          for (var wz4 = rz; wz4 <= rz + 1; wz4++) {
            if (LOCK.has(lk(wx2, LB, wz4))) continue;
            for (y = V - 8; y <= topw; y++) P(wx2, y, wz4, y <= V + 6 ? (hsh(wx2, wz4, y) > 0.5 ? SLATE : DEEP) : pale(wx2, y + 12, wz4, 31), 'cascade');
            if (((wx2 + wz4) & 1) === 0) P(wx2, topw + 1, wz4, WHITE, 'crenel');
          }
        }
        /* turret at each cascade step */
        var tx = rx + side * 1, tz = rz + 1;
        for (y = V - 6; y <= topw + 4; y++) {
          for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
            if (LOCK.has(lk(tx + dx, y, tz + dz))) continue;
            var edge = Math.abs(dx) === 1 || Math.abs(dz) === 1;
            P(tx + dx, y, tz + dz, edge ? (y <= V + 6 ? SLATE : WHITE) : (y === topw + 4 ? SLATE : 0), 'cascade');
          }
        }
        needle(tx, tz, topw + 5, topw + 12 + (i % 3), 1, 90 + i);
      }
    }
    /* stepped pointed gables on the keep faces, below the needles */
    var gables = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (var g = 0; g < 4; g++) {
      var gx = gables[g][0], gz = gables[g][1];
      for (var o = -6; o <= 6; o++) {
        var gh = 8 - Math.abs(o);
        if (gh < 1) continue;
        for (var yy = 0; yy < gh; yy++) {
          var px = gx !== 0 ? gx * 8 : o;
          var pz = gz !== 0 ? gz * 7 - 7 : o - 7;
          if (gz !== 0) pz = -7 + gz * 7;
          if (gx !== 0) px = gx * 8;
          var yb = KF + 21 + yy;
          if (yb > TIP - 8) continue;
          P(px, yb, pz, (yy === gh - 1) ? SLATE : (((o + yy) & 3) === 0 ? BRICK : WHITE), 'gable');
        }
      }
    }
    /* long flanking needles rising from the shoulder turrets */
    var longs = VARIANT ? [[-26, -4, 50, TIP - 3], [26, -6, 52, TIP - 1], [-24, 8, 46, TIP - 12], [24, 8, 48, TIP - 10], [-14, -26, 50, TIP - 5], [14, -26, 52, TIP - 7], [0, -28, 52, TIP]]
                        : [[-24, -8, 50, TIP - 2], [24, -8, 50, TIP - 4], [-23, 6, 46, TIP - 11], [23, 6, 46, TIP - 9], [-20, -24, 50, TIP - 6], [20, -24, 50, TIP - 3], [0, -27, 52, TIP]];
    for (i = 0; i < longs.length; i++) needle(longs[i][0], longs[i][1], longs[i][2], longs[i][3], 1, 120 + i);
    /* stepped gothic spires crowning the main towers */
    function steppedSpire(cx, cz, y0, tip, r0) {
      var h = tip - y0;
      if (h < 6) return;
      for (var y = y0; y <= tip; y++) {
        var f = (y - y0) / h;
        var r = Math.round(r0 * (1 - f));
        if (y >= tip - 1) r = 0;
        for (var dx = -r; dx <= r; dx++) for (var dz = -r; dz <= r; dz++) {
          if (r >= 2 && Math.abs(dx) === r && Math.abs(dz) === r) continue;
          var b = ((y - y0) % 4 === 3) ? BRICK : WHITE;
          if (r >= 1 && Math.abs(dx) === r && Math.abs(dz) === r) b = SLATE;
          P(cx + dx, y, cz + dz, b, 'spire');
        }
        if (r >= 2 && (y - y0) % 3 === 0) {
          P(cx + r + 1, y, cz, WHITE, 'crocket');
          P(cx - r - 1, y, cz, WHITE, 'crocket');
          P(cx, y, cz + r + 1, WHITE, 'crocket');
          P(cx, y, cz - r - 1, WHITE, 'crocket');
        }
      }
    }
    var crowns = VARIANT ? [[-18,-15,58,TIP-6,3],[18,-15,60,TIP-3,3],[0,-17,62,TIP,3],[-7,-16,58,TIP-8,2],[8,-16,60,TIP-5,2],[-18,7,54,TIP-16,2],[18,7,54,TIP-14,2]]
                         : [[-17,-17,58,TIP-5,3],[17,-17,58,TIP-4,3],[0,-17,62,TIP,3],[-6,-16,60,TIP-6,2],[6,-16,60,TIP-5,2],[-17,8,54,TIP-14,2],[17,8,54,TIP-12,2]];
    for (i = 0; i < crowns.length; i++) steppedSpire(crowns[i][0], crowns[i][1], crowns[i][2], crowns[i][3], crowns[i][4]);
    steppedSpire(0, -7, KF + 22, TIP, 3);
    /* central needles lengthened by starting them just above the roof and keeping them thin */
  }

  /* ================= placement ================= */
  var ROADSKIP = 0;
  function buildSite(cx, cz, variant, write) {
    buildPlan(variant);
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); cols[p[0] + ',' + p[2]] = 1; });
    var count = 0, topY = 0, lowFoot = 999;
    for (var ck in cols) {
      var cp = ck.split(','), lx = +cp[0], lz = +cp[1];
      var wx = cx + lx, wz = cz + lz;
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      if (!write) continue;
      var lo = H, hi = -H;
      for (var y = 1; y < H - 2; y++) if (PLAN.has(lk(lx, y, lz))) { if (y < lo) lo = y; if (y > hi && PLAN.get(lk(lx, y, lz))) hi = y; }
      var hiAll = -H;
      for (var ya = 1; ya < H - 2; ya++) if (PLAN.has(lk(lx, ya, lz))) hiAll = ya;
      if (lo > hi) continue;
      var ng = naturalTop(wx, wz);
      var fb = Math.max(1, Math.min(lo, ng - 12, V - 12));
      for (var y2 = fb; y2 < lo; y2++) put(wx, y2, wz, rock(lx, y2, lz, -999));
      for (var y3 = lo; y3 <= hiAll; y3++) {
        if (!PLAN.has(lk(lx, y3, lz))) continue;
        var b = PLAN.get(lk(lx, y3, lz));
        put(wx, y3, wz, b);
        if (b) { count++; if (y3 > topY) topY = y3; }
      }
      /* blend outer valley rim back to natural terrain with gentle stepped slopes */
      var d = Math.hypot(lx, lz);
      var clearFrom = hi + 1;
      if (d > 40 && ng > hi) {
        var rise = Math.min(ng, hi + Math.floor((d - 40) * 1.0));
        for (var y6 = hi + 1; y6 <= rise; y6++) {
          var rb = rock(lx, y6, lz, rise);
          if (y6 === rise) rb = (rise >= ng) ? getv(wx, ng, wz) || GRASS : (hsh(lx, lz, 6) > 0.55 ? HEATH : GRASS);
          if (y6 === rise && LIQ[rb]) rb = GRASS;
          put(wx, y6, wz, rb);
        }
        clearFrom = rise + 1;
      }
      for (var y4 = clearFrom; y4 <= Math.min(H - 3, Math.max(ng, hi) + 2); y4++) {
        var ob = getv(wx, y4, wz);
        if (!ob || isPlaced(wx, y4, wz)) continue;
        put(wx, y4, wz, 0);
      }
    }
    /* slope the land outside the carved valley back up to the natural hills, so the approach is not a cliff */
    if (write) {
      for (var ox = -82; ox <= 82; ox++) for (var oz = -82; oz <= 96; oz++) {
        var od = Math.hypot(ox, oz);
        if (od < 46 || od > 82) continue;
        if (cols[ox + ',' + oz]) continue;
        var owx = cx + ox, owz = cz + oz;
        if (onRoad(owx, owz)) continue;
        var ong = naturalTop(owx, owz);
        var edge = V + 2;
        var wantTop = Math.min(ong, edge + Math.floor((od - 46) * 0.9));
        if (ong <= wantTop) continue;
        for (var oy = wantTop + 1; oy <= ong; oy++) {
          var cur = getv(owx, oy, owz);
          if (cur && !isPlaced(owx, oy, owz)) put(owx, oy, owz, 0);
        }
        if (wantTop < ong) {
          var cap = (hsh(ox, oz, 6) > 0.55 ? HEATH : GRASS);
          put(owx, wantTop, owz, cap);
        }
      }
    }
    return { G: V, FY: KF, blocks: count, topY: topY, valley: V, bailey: LB, court: MF, keep: KF };
  }

  /* blend path foot outward to natural ground if natural is lower than valley (rare) */
  function blendFoot(cx, cz) {
    var last = PATHPTS[PATHPTS.length - 1];
    if (!last) return 0;
    var lx = last[0], lz = last[2] + 1, top = last[1], steps = 0;
    for (var guard = 0; guard < 20; guard++, lz++) {
      var wz = cz + lz, ng = naturalTop(cx + lx, wz);
      if (top <= ng + 1 && ng >= top) break;
      if (top <= ng) break;
      top -= 1;
      if (top < ng) top = ng;
      for (var w = -2; w <= 2; w++) {
        var wx = cx + lx + w;
        if (onRoad(wx, wz)) continue;
        for (var y = Math.max(1, Math.min(ng, top) - 12); y < top; y++) put(wx, y, wz, SLATE);
        put(wx, top, wz, Math.abs(w) === 2 ? BRICK : STONE);
        for (var y2 = top + 1; y2 <= top + 3; y2++) { var ob = getv(wx, y2, wz); if (ob && !isPlaced(wx, y2, wz)) put(wx, y2, wz, 0); }
      }
      PATHPTS.push([lx, top, lz]);
      steps++;
    }
    return steps;
  }

  /* ---------- markers ---------- */
  var MARK = 156;
  function markerCells() { return [[11, 11], [W - 12, W - 12]]; }
  function hasMarker() {
    try { if (W - 12 >= D) return false; return world[ID(11, 0, 11)] === MARK && world[ID(W - 12, 0, W - 12)] === MARK; } catch (_) { return false; }
  }
  var MARK_ORIG = null;
  function writeMarker() {
    try {
      if (W - 12 >= D) return;
      if (!MARK_ORIG) MARK_ORIG = [world[ID(11, 0, 11)], world[ID(W - 12, 0, W - 12)]];
      world[ID(11, 0, 11)] = MARK; world[ID(W - 12, 0, W - 12)] = MARK;
    } catch (_) {}
  }
  function clearMarker() {
    try {
      if (!MARK_ORIG || W - 12 >= D) return;
      world[ID(11, 0, 11)] = MARK_ORIG[0]; world[ID(W - 12, 0, W - 12)] = MARK_ORIG[1];
      MARK_ORIG = null;
    } catch (_) {}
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

  var SITES = [];
  var LAZY_FORCE = false, LAZY_SITES = null, LAZY_WORLD = null;
  /* v1.2.368: the ~448k-block Highland castles stamp lazily, only once the player comes within ~350 blocks (or teleportTo is used) */
  function nearSite368() {
    try {
      var P = gv('P'); if (!P) return false;
      if (!LAZY_SITES || LAZY_WORLD !== world) { LAZY_SITES = chooseSites(); LAZY_WORLD = world; }
      if (!LAZY_SITES || !LAZY_SITES.length) return true;
      for (var i = 0; i < LAZY_SITES.length; i++) if (Math.hypot(P.x - LAZY_SITES[i][0], P.z - LAZY_SITES[i][1]) < 350) return true;
      return false;
    } catch (_) { return true; }
  }
  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    palette();
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0; ORIG = new Map();
    var sites = chooseSites();
    var already = hasMarker();
    SITES = [];
    var total = 0, towers = 0, wins = 0, paths = 0, ramps = 0, halls = 0;
    var pts = [];
    for (var i = 0; i < sites.length; i++) {
      var r = buildSite(sites[i][0], sites[i][1], i, !already);
      if (!already) blendFoot(sites[i][0], sites[i][1]);
      var pp = PATHPTS.slice();
      var rec = { index: i, type: i ? 'ridge_fortress' : 'citadel_fortress', x: sites[i][0], z: sites[i][1], groundY: r.G, valleyY: r.valley, baileyY: r.bailey, courtY: r.court, floorY: r.FY, topY: r.topY, blocks: r.blocks, heightFromValley: r.topY - r.valley, heightFromBailey: r.topY - r.bailey };
      SITES.push(rec);
      total += r.blocks; towers += TOWERS; wins += WINDOWS; paths += pp.length; ramps += RAMP.length; halls += HALL.length;
      pts.push({ kind: 'castle_center', index: i, x: rec.x, y: r.FY, z: rec.z });
      var foot = pp[pp.length - 1];
      if (foot) pts.push({ kind: 'path_foot', index: i, x: rec.x + foot[0], y: foot[1] + 1, z: rec.z + foot[2] });
      pts.push({ kind: 'gatehouse', index: i, x: rec.x, y: LB + 1, z: rec.z + 26 });
      pts.push({ kind: 'courtyard', index: i, x: rec.x + 6, y: MF + 1, z: rec.z + 3 });
      pts.push({ kind: 'great_hall', index: i, x: rec.x, y: KF + 1, z: rec.z - 7 });
      pts.push({ kind: 'spire_tip', index: i, x: rec.x, y: r.topY, z: rec.z - 17 });
      for (var q = 0; q < RAMP.length; q += 14) pts.push({ kind: 'battlement_walk', index: i, x: rec.x + RAMP[q][0], y: RAMP[q][1] + 1, z: rec.z + RAMP[q][2] });
    }
    U.sites = SITES; U.points = pts;
    U.castles = SITES.length; U.blockCount = total; U.towers = towers; U.windows = wins; U.pathCells = paths; U.rampartCells = ramps; U.hallCells = halls;
    U.alreadyApplied = already ? 1 : 0;
    if (!already && modified > 0) writeMarker();
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length; U.roadCellsSkipped = ROADSKIP;
    var ms = Infinity, mc = Infinity;
    for (var s = 0; s < SITES.length; s++) {
      if (SP) ms = Math.min(ms, Math.hypot(SITES[s].x - SP[0], SITES[s].z - SP[1]));
      for (var c = 0; c < CS.length; c++) mc = Math.min(mc, Math.hypot(SITES[s].x - CS[c].x, SITES[s].z - CS[c].z));
    }
    U.minSpawnDist = isFinite(ms) ? +ms.toFixed(1) : null;
    U.minCastleClearance = isFinite(mc) ? +mc.toFixed(1) : null;
    U.minSelfDist = SITES.length === 2 ? +Math.hypot(SITES[0].x - SITES[1].x, SITES[0].z - SITES[1].z).toFixed(1) : null;
    U.built = 1; U.runs++;
    U.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
  }

  var seenWorld = null;
  function tick() {
    U.ticks++;
    try {
      if (isOff()) { U.enabled = 0; return; }
      U.enabled = 1;
      if (!ready()) return;
      if (seenWorld === world && U.built) return;
      if (!LAZY_FORCE && !nearSite368()) { U.deferred = 1; return; }
      U.deferred = 0;
      seenWorld = world;
      U.built = 0;
      run();
    } catch (e) { ERR('tick', e); }
  }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.points = U.points.slice();
    o.sites = U.sites.slice();
    o.drawCalls = 0; o.lights = 0;
    o.journal = ORIG.size;
    return o;
  };
  U.teleportTo = function (index) {
    try {
      if (!U.built) { LAZY_FORCE = true; try { tick(); } finally { LAZY_FORCE = false; } }
      var P0 = gv('P'); if (!P0) return false;
      index = index | 0;
      var p = U.points.filter(function (q) { return q.kind === 'path_foot' && q.index === index; })[0] || U.points.filter(function (q) { return q.index === index; })[0];
      if (!p) return false;
      var ty = p.y;
      for (var yy = Math.min(H - 3, p.y + 6); yy >= Math.max(1, p.y - 8); yy--) {
        if (getv(p.x, yy, p.z) && !getv(p.x, yy + 1, p.z) && !getv(p.x, yy + 2, p.z)) { ty = yy + 1; break; }
      }
      P0.x = p.x + 0.5; P0.y = ty + 0.01; P0.z = p.z + 0.5;
      try { P0.vy = 0; } catch (_) {}
      return [P0.x, P0.y, P0.z];
    } catch (e) { ERR('teleport', e); return false; }
  };
  U.disable = function () {
    U.liveDisabled = 1; U.enabled = 0;
    try { sync(); restoreAll(); clearMarker(); } catch (e) { ERR('disable', e); }
    U.built = 0;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    seenWorld = null; U.built = 0;
    tick();
  };
  U.tick = tick;

  try { setTimeout(tick, 2400); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
