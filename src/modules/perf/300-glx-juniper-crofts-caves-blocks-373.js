
/* GLX-JUNIPER-CROFTS-CAVES-BLOCKS-373: Juniper Moor Irish Croft Villages & Rare Lucky-Charm Stone Cave Shrines
   built from REAL 1x1x1 Glencraft world blocks (native chunk mesher: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops).
   - 2 lush green Irish croft hamlets: 4-5 dry-stone & mossy cobble croft cottages each, deep foundations, stepped turf/heather/slate
     pitched roofs, squat gable chimneys, recessed shuttered windows, timber-framed doorways, furnished hollow interiors
     (flagged floor, stone hearth, loft beams, block bed & bench), winding cobble lanes, mossy dry-stone paddock walls with stiles,
     stone well and peat stacks.
   - 3 rare hidden Lucky-Charm Stone Cave Shrines tucked into mossy rocky hillside rocky rises: standing-stone entrance, stepped mossy
     tunnel, vaulted cavern with stalactites, pillars, shallow pool and a carved Celtic stone altar inlaid with crystal & gold.
   Lazy proximity stamping: sites are planned up front, blocks are only written when the player comes within ~120 blocks
   (or teleportTo(i) is called).
   Off-switches: ?noJuniperCrofts373=1, window.__noJuniperCrofts373, localStorage.glen_nojunipercrofts373 === '1'. */
(function glxJuniperCroftsCavesBlocks373(WIN) {
  'use strict';
  if (!WIN || WIN.__juniperCrofts373) return;

  var U = WIN.__juniperCrofts373 = {
    ver: 'juniper-crofts-caves-blocks-373-1', enabled: 1, planned: 0, built: 0, runs: 0, ticks: 0,
    blockCount: 0, villages: 0, crofts: 0, caves: 0, stampedSites: 0, sites: [], points: [],
    chunksDirtied: 0, outsideCells: 0, drawCalls: 0, lights: 0, mapMode: '', placementMode: '',
    minSpawnDist: null, minCastleClearance: null, roadCellsSkipped: 0, restored: 0, journal: 0, err: null, ms: 0,
    proximity: 120, liveDisabled: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noJuniperCrofts373) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noJuniperCrofts373=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nojunipercrofts373') === '1') return true; } catch (_) {}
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
    sync();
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

  /* ---------- native block palette ---------- */
  var GRASS = 1, DIRT = 2, STONE = 3, HEATH = 4, WATER = 5, PEAT = 7, LOG = 8, PLANK = 10, COBBLE = 12, SBRICK = 28, MBRICK = 29;
  var MOSS = 144, SLATE = 152, FENCE = 162, PEATB = 220, GOLD = 75, CRYS = 245, JUNI = 250, DSCOB = 249, DARK = 405, GRAVEL = 202;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    function pick(v, d) { return v !== undefined ? v : d; }
    GRASS = pick(T.GRASS, 1); DIRT = pick(T.DIRT, 2); STONE = pick(T.STONE, 3); HEATH = pick(T.HEATHER, 4); WATER = pick(T.WATER, 5);
    PEAT = pick(T.PEAT, 7); LOG = pick(T.LOG, 8); PLANK = pick(T.PLANKS, 10); COBBLE = pick(T.COBBLE, 12);
    SBRICK = pick(T.STONEBRICK, 28); MBRICK = pick(T.MOSSYBRICK, 29); MOSS = pick(T.MOSS, 144); SLATE = pick(T.SLATE, 152);
    FENCE = pick(T.FENCE, 162); PEATB = pick(T.PEATBRICK, 220); GOLD = pick(T.GOLDBLOCK, 75);
    CRYS = T.CRYCYAN !== undefined ? T.CRYCYAN : (T.DIAMONDBLOCK !== undefined ? T.DIAMONDBLOCK : 259);
    JUNI = pick(T.JUNIPERLEAVES, 250); DSCOB = pick(T.DSCOBBLE, 249); DARK = pick(T.DARKSTONE, pick(T.DEEPSLATE, 133)); GRAVEL = pick(T.GRAVEL, 202);
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, T.REEDS, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[WATER] = 1; LIQ[pick(T.LAVA, 52)] = 1;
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
  function regionAt(x, z) { try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || ''); } catch (_) {} return ''; }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = (W / 864) * 2.2; return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function castles() {
    var out = [];
    try { var cs = gv('g9castles') || []; for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); } } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm) { if (dm.blackAt) out.push([+dm.blackAt[0], +dm.blackAt[dm.blackAt.length - 1]]); if (dm.skelAt) for (var j = 0; j < dm.skelAt.length; j++) out.push([+dm.skelAt[j][1], +dm.skelAt[j][2]]); } } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { var g = gv('g9spawn'); if (g && g.length >= 3) return [g[0], g[2]]; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  /* existing Juniper huts & lucky-charm caves from the disc map (local disc coords) */
  var EXISTING = [[-700, -20], [-660, 60], [-740, 90], [-700, 40], [-760, -40], [-640, 120]];

  var CS = [], SP = null;
  function clearOfCastles(cx, cz, rad) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i][0], cz - CS[i][1]) - rad; if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz, rad) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) - rad : Infinity; }
  function roadHits(cx, cz, rad) {
    var n = 0;
    for (var dx = -rad; dx <= rad; dx += 2) for (var dz = -rad; dz <= rad; dz += 2) if (dx * dx + dz * dz <= rad * rad && onRoad(cx + dx, cz + dz)) n++;
    return n;
  }
  function dryGreen(cx, cz, rad) {
    var lo = Infinity, hi = -Infinity, wet = 0, n = 0;
    for (var dx = -rad; dx <= rad; dx += 3) for (var dz = -rad; dz <= rad; dz += 3) {
      if (dx * dx + dz * dz > rad * rad) continue;
      var y = surf(cx + dx, cz + dz), b = getv(cx + dx, y, cz + dz);
      n++;
      if (LIQ[b] || b === T.SAND) wet++;
      if (y < lo) lo = y; if (y > hi) hi = y;
    }
    return { wet: wet, slope: hi - lo, n: n };
  }

  var SITES = [];
  function planSites() {
    CS = castles(); SP = spawnXZ();
    SITES = [];
    var disc = discOn();
    U.mapMode = disc ? 'disc' : 'fallback';
    var cands = [];
    if (disc) {
      var c = discCenter(), s = ((W / 864) * 2.2);
      for (var lx = -1000; lx <= -380; lx += 6) for (var lz = -420; lz <= -60; lz += 6) {
        var x = Math.round(c[0] + lx * s), z = Math.round(c[1] + lz * s);
        if (regionAt(x, z) !== 'juniper_moor') continue;
        var near = false;
        for (var e = 0; e < EXISTING.length; e++) if (Math.hypot(lx - EXISTING[e][0], lz - EXISTING[e][1]) < 34) near = true;
        if (near) continue;
        /* keep inside the moor, away from its edges */
        var edge = false;
        for (var q = 0; q < 4; q++) { var ex = x + [26, -26, 0, 0][q], ez = z + [0, 0, 26, -26][q]; if (regionAt(ex, ez) !== 'juniper_moor') edge = true; }
        if (edge) continue;
        cands.push([x, z, hsh(lx, lz, 373)]);
      }
    } else {
      for (var fx = 24; fx < W - 24; fx += 6) for (var fz = 24; fz < D - 24; fz += 6) {
        var y0 = surf(fx, fz), b0 = getv(fx, y0, fz);
        if (b0 !== GRASS && b0 !== HEATH && b0 !== MOSS) continue;
        cands.push([fx, fz, hsh(fx, fz, 373) + (b0 === HEATH ? 0.3 : 0)]);
      }
    }
    cands.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
    var kinds = [['village', 24], ['village', 24], ['cave', 15], ['cave', 15], ['cave', 15]];
    var chosen = [];
    for (var ki = 0; ki < kinds.length; ki++) {
      var kind = kinds[ki][0], rad = kinds[ki][1];
      var best = null, bs = -1e9;
      for (var ci = 0; ci < cands.length; ci++) {
        var cx = cands[ci][0], cz = cands[ci][1];
        if (!disc && (cx < rad + 3 || cz < rad + 3 || cx > W - rad - 4 || cz > D - rad - 4)) continue;
        if (spawnDist(cx, cz, rad) < 40) continue;
        if (clearOfCastles(cx, cz, rad) < 36) continue;
        var sep = Infinity;
        for (var s2 = 0; s2 < chosen.length; s2++) sep = Math.min(sep, Math.hypot(cx - chosen[s2].x, cz - chosen[s2].z));
        if (sep < 80) continue;
        if (roadHits(cx, cz, rad) > 0) continue;
        var dg = dryGreen(cx, cz, rad);
        if (dg.wet > 0) continue;
        var score = cands[ci][2] * 2 - dg.slope * (kind === 'village' ? 0.6 : 0.15) + (kind === 'cave' ? dg.slope * 0.25 : 0);
        if (score > bs) { bs = score; best = [cx, cz]; }
      }
      if (!best) { U.placementMode = 'partial'; continue; }
      chosen.push({ kind: kind, x: best[0], z: best[1], r: rad, stamped: 0, blocks: 0, crofts: 0 });
    }
    SITES = chosen;
    if (!U.placementMode) U.placementMode = disc ? 'juniper_moor' : 'green_upland';
    var ms = Infinity, mc = Infinity;
    for (var i = 0; i < SITES.length; i++) { ms = Math.min(ms, spawnDist(SITES[i].x, SITES[i].z, SITES[i].r)); mc = Math.min(mc, clearOfCastles(SITES[i].x, SITES[i].z, SITES[i].r)); }
    U.minSpawnDist = isFinite(ms) ? +ms.toFixed(1) : null;
    U.minCastleClearance = isFinite(mc) ? +mc.toFixed(1) : null;
    U.planned = 1;
  }

  /* ---------- blueprint (world coordinates) ---------- */
  var PLAN = new Map(), KIND = new Map(), ROADSKIP = 0;
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (y < 2 || y > H - 2) return;
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function AIR(x, y, z, kind) { P(x, y, z, 0, kind || 'air'); }

  function stoneMix(x, y, z, s) {
    var h = hsh(x * 2 + y, z * 2 - y, s || 3);
    if (h > 0.86) return MBRICK;
    if (h < 0.12) return STONE;
    if (h < 0.3) return SBRICK;
    return COBBLE;
  }
  function mossyMix(x, y, z, s) {
    var h = hsh(x * 3, z * 3 + y, s || 9);
    if (h > 0.7) return MOSS;
    if (h > 0.45) return MBRICK;
    if (h < 0.12) return DSCOB;
    return COBBLE;
  }
  function rockMix(x, y, z) {
    var h = hsh(x + y * 2, z - y, 21);
    if (h > 0.8) return MOSS;
    if (h > 0.55) return MBRICK;
    if (h < 0.18) return SLATE;
    return STONE;
  }

  /* rotate local (u, v) by quarter turns: v is the door direction */
  function rot(u, v, r) {
    r = ((r % 4) + 4) % 4;
    if (r === 0) return [u, v];
    if (r === 1) return [v, -u];
    if (r === 2) return [-u, -v];
    return [-v, u];
  }

  var POINTS = [];
  function addPoint(kind, x, y, z, site) { POINTS.push({ kind: kind, x: x, y: y, z: z, site: SITES.indexOf(site) }); }

  /* ---------- croft cottage ---------- */
  /* local: u across (-4..4 walls, eaves -5..5), v depth (-5..5 walls), door at v=+5 */
  function croft(site, cx, cz, r, F, salt, wide) {
    var hw = wide ? 4 : 3;          /* wall half width */
    var hd = 5;                     /* wall half depth */
    function W_(u, v, y, b, kind) { var p = rot(u, v, r); P(cx + p[0], y, cz + p[1], b, kind); }
    function L_(u, v) { var p = rot(u, v, r); return [cx + p[0], cz + p[1]]; }
    var u, v, y;
    /* foundation & floor */
    for (u = -hw; u <= hw; u++) for (v = -hd; v <= hd; v++) {
      var w = L_(u, v);
      var ng = surf(w[0], w[1]);
      var fb = Math.min(F, ng) - 6;
      for (y = fb; y < F; y++) W_(u, v, y, (y >= F - 2 && (Math.abs(u) === hw || Math.abs(v) === hd)) ? stoneMix(w[0], y, w[1], 4) : (hsh(w[0], w[1], y) > 0.5 ? COBBLE : STONE), 'foundation');
      var edge = Math.abs(u) === hw || Math.abs(v) === hd;
      if (!edge) W_(u, v, F, ((u + v) & 1) ? SLATE : (hsh(w[0], w[1], 8) > 0.7 ? COBBLE : SLATE), 'floor');
    }
    /* walls */
    for (y = F + 1; y <= F + 4; y++) {
      for (u = -hw; u <= hw; u++) for (v = -hd; v <= hd; v++) {
        var isWall = Math.abs(u) === hw || Math.abs(v) === hd;
        var ww = L_(u, v);
        if (isWall) {
          var corner = Math.abs(u) === hw && Math.abs(v) === hd;
          var b = corner ? SBRICK : stoneMix(ww[0], y, ww[1], 5);
          if (y === F + 1 && hsh(ww[0], ww[1], 6) > 0.55) b = MBRICK;
          W_(u, v, y, b, 'wall');
        } else {
          W_(u, v, y, 0, 'room');
        }
      }
    }
    /* timber wall plate course at top of walls (eaves band) */
    for (u = -hw; u <= hw; u++) { W_(u, -hd, F + 4, LOG, 'plate'); W_(u, hd, F + 4, LOG, 'plate'); }
    for (v = -hd; v <= hd; v++) { W_(-hw, v, F + 4, LOG, 'plate'); W_(hw, v, F + 4, LOG, 'plate'); }
    /* doorway: timber framed, open & walkable */
    W_(0, hd, F + 1, 0, 'door'); W_(0, hd, F + 2, 0, 'door');
    W_(-1, hd, F + 1, LOG, 'doorframe'); W_(-1, hd, F + 2, LOG, 'doorframe');
    W_(1, hd, F + 1, LOG, 'doorframe'); W_(1, hd, F + 2, LOG, 'doorframe');
    W_(0, hd, F + 3, LOG, 'lintel');
    W_(0, hd + 1, F, SLATE, 'step');
    /* recessed shuttered windows on the long side walls and back */
    var wins = [[-hw, -2], [-hw, 2], [hw, -2], [hw, 2], [-2, -hd], [2, -hd]];
    if (hw === 3) wins = [[-hw, -2], [-hw, 2], [hw, -2], [hw, 2], [-2, -hd], [2, -hd]];
    for (var wi = 0; wi < wins.length; wi++) {
      var wu = wins[wi][0], wv = wins[wi][1];
      W_(wu, wv, F + 2, 0, 'window'); W_(wu, wv, F + 3, 0, 'window');
      /* recess: push the dark reveal one block inward by making the opening, backing is inner face */
      var inU = wu === -hw ? wu + 1 : wu === hw ? wu - 1 : wu;
      var inV = wv === -hd ? wv + 1 : wv;
      if (wu === -hw || wu === hw || wv === -hd) {
        /* keep interior clear; the dark block sits in the wall plane behind the opening -> move reveal to wall and opening stays */
      }
      /* shutters: timber boards flanking the opening on the outer face */
      if (wu === -hw || wu === hw) {
        W_(wu, wv - 1, F + 2, PLANK, 'shutter'); W_(wu, wv + 1, F + 2, PLANK, 'shutter');
        W_(wu, wv, F + 1, SBRICK, 'sill');
      } else {
        W_(wu - 1, wv, F + 2, PLANK, 'shutter'); W_(wu + 1, wv, F + 2, PLANK, 'shutter');
        W_(wu, wv, F + 1, SBRICK, 'sill');
      }
    }
    /* gable ends: stone triangles above the wall plate */
    var roofBase = F + 5;
    /* stepped pitched roof: courses along u */
    var half = hw + 1;
    var courses = [];
    for (var k = 0; k <= half; k++) courses.push(half - k); /* u extent per level */
    for (var lvl = 0; lvl <= half; lvl++) {
      var ext = half - lvl;
      y = roofBase + lvl;
      for (v = -hd - 1; v <= hd + 1; v++) {
        for (u = -ext; u <= ext; u++) {
          var rw = L_(u, v);
          var b2;
          var hr = hsh(rw[0] * 2 + Math.floor(rw[1] / 2), rw[1], 51 + salt);
          if (lvl === 0) b2 = SLATE;                                   /* slate eaves course */
          else if (lvl === half) b2 = SLATE;                           /* slate ridge */
          else if (Math.abs(v) >= hd) b2 = hr > 0.8 ? MOSS : GRASS;    /* turf over the gables */
          else b2 = hr > 0.86 ? HEATH : (hr > 0.42 ? MOSS : GRASS);    /* living turf roof with moss & heather patches */
          /* only the shell: outer course blocks and the slope surface; interior under roof stays hollow above ceiling? fill slope surface only */
          if (Math.abs(u) === ext || lvl === half || Math.abs(v) === hd + 1 || Math.abs(v) === hd) W_(u, v, y, b2, 'roof');
          else if (lvl === 0) W_(u, v, y, 0, 'loft');
        }
      }
    }
    /* gable fill: between wall top and roof underside at v = +-hd */
    for (var ge = -1; ge <= 1; ge += 2) {
      v = ge * hd;
      for (lvl = 0; lvl < half; lvl++) {
        ext = half - lvl;
        y = roofBase + lvl;
        for (u = -ext + 1; u <= ext - 1; u++) {
          var gw = L_(u, v);
          W_(u, v, y, stoneMix(gw[0], y, gw[1], 7), 'gable');
        }
      }
    }
    /* loft ceiling: timber boards at wall top inside so loft is closed, beams below */
    /* squat stone gable chimney on the back gable */
    var chTop = roofBase + half + 2;
    for (y = F + 3; y <= chTop; y++) {
      W_(-1, -hd, y, y > roofBase + half - 1 ? stoneMix(cx, y, cz, 11) : Pg(L_(-1, -hd)[0], y, L_(-1, -hd)[1]) || COBBLE, 'chimney');
      W_(0, -hd, y, y >= chTop - 0 ? 0 : stoneMix(cx + 1, y, cz, 12), 'chimney_flue');
      W_(1, -hd, y, y > roofBase + half - 1 ? stoneMix(cx + 2, y, cz, 13) : COBBLE, 'chimney');
    }
    W_(-1, -hd, chTop, SLATE, 'chimney'); W_(1, -hd, chTop, SLATE, 'chimney');
    W_(0, -hd, chTop, 0, 'flue');
    W_(-1, -hd - 1, chTop, SLATE, 'chimney_cap'); W_(1, -hd - 1, chTop, SLATE, 'chimney_cap'); W_(0, -hd - 1, chTop, SLATE, 'chimney_cap');
    W_(-1, -hd, chTop + 1, SLATE, 'chimney_cap'); W_(1, -hd, chTop + 1, SLATE, 'chimney_cap');

    /* interior: hearth on back wall */
    W_(0, -hd + 1, F + 1, 0, 'hearth');
    W_(-1, -hd + 1, F + 1, SBRICK, 'hearth'); W_(1, -hd + 1, F + 1, SBRICK, 'hearth');
    W_(0, -hd + 1, F, DARK, 'hearth_ash');
    W_(-1, -hd + 1, F + 2, SBRICK, 'hearth'); W_(1, -hd + 1, F + 2, SBRICK, 'hearth'); W_(0, -hd + 1, F + 2, SLATE, 'hearth_lintel');
    W_(0, -hd, F + 1, DARK, 'hearth_back'); W_(0, -hd, F + 2, DARK, 'hearth_back');
    W_(0, -hd + 1, F + 1, PEATB, 'hearth_peat');
    /* built-in block bed along left wall */
    for (v = -hd + 1; v <= -hd + 3; v++) {
      W_(-hw + 1, v, F + 1, v === -hd + 1 ? PLANK : 257, 'bed');
    }
    W_(-hw + 1, -hd + 1, F + 1, PLANK, 'bed_head');
    /* bench along right wall */
    W_(hw - 1, 0, F + 1, PLANK, 'bench'); W_(hw - 1, 1, F + 1, PLANK, 'bench');
    W_(hw - 1, -2, F + 1, LOG, 'stool');
    /* timber loft beams across the room under the roof */
    for (v = -hd + 2; v <= hd - 2; v += 3) for (u = -hw + 1; u <= hw - 1; u++) W_(u, v, F + 4, LOG, 'beam');
    /* table */
    W_(0, 1, F + 1, PLANK, 'table');

    var d = L_(0, hd + 2);
    addPoint('croft_door', d[0], F + 1, d[1], site);
    var inside = L_(0, hd - 2);
    site.interiors.push([inside[0], F + 1, inside[1]]);
    site.crofts++;
    var doorOut = L_(0, hd + 1);
    return { door: [doorOut[0], F, doorOut[1]], F: F };
  }

  /* ---------- hamlet ---------- */
  function groundAt(x, z) { return surf(x, z); }
  function medianOf(vals) { vals.sort(function (a, b) { return a - b; }); return vals[Math.floor(vals.length / 2)]; }

  function buildVillage(site) {
    var CX = site.x, CZ = site.z;
    site.interiors = [];
    var crofts = site.variant ? [
      [-11, 9, 1, 0], [11, 7, 3, 1], [-12, -6, 1, 1], [11, -8, 3, 0], [1, -17, 0, 0]
    ] : [
      [-11, 8, 1, 1], [11, 9, 3, 0], [-11, -7, 1, 0], [12, -6, 3, 1], [0, -17, 0, 1]
    ];
    var doors = [];
    for (var i = 0; i < crofts.length; i++) {
      var c = crofts[i];
      var cx = CX + c[0], cz = CZ + c[1];
      var vals = [];
      for (var dx = -4; dx <= 4; dx++) for (var dz = -5; dz <= 5; dz++) vals.push(groundAt(cx + dx, cz + dz));
      var F = medianOf(vals);
      var res = croft(site, cx, cz, c[2], F, i, c[3]);
      doors.push(res.door);
    }
    /* winding cobble lane: from south entrance up through the hamlet, with branches to each door */
    var lane = {};
    function laneCell(x, z) { lane[x + ',' + z] = 1; }
    var prev = null;
    for (var z = CZ + 24; z >= CZ - 14; z--) {
      var lx = CX + Math.round(2.2 * Math.sin((z - CZ) * 0.21));
      for (var w2 = -1; w2 <= 1; w2++) laneCell(lx + w2, z);
      prev = lx;
    }
    /* branches: from each door straight toward lane */
    var branchEnds = [];
    for (var d = 0; d < doors.length; d++) {
      var dd = doors[d];
      var target = CX + Math.round(2.2 * Math.sin((dd[2] - CZ) * 0.21));
      var step = dd[0] < target ? 1 : -1;
      for (var x = dd[0]; x !== target + step; x += step) { laneCell(x, dd[2]); laneCell(x, dd[2] + (d % 2 ? 1 : -1)); if (x === target) break; }
      branchEnds.push(dd);
    }
    /* lane heights: follow terrain, smoothed to step <= 1, pinned to door thresholds */
    var LH = {}, keys = Object.keys(lane);
    for (var k2 = 0; k2 < keys.length; k2++) { var pp = keys[k2].split(','); LH[keys[k2]] = groundAt(+pp[0], +pp[1]); }
    for (var d2 = 0; d2 < doors.length; d2++) { var dk = doors[d2][0] + ',' + doors[d2][2]; if (LH[dk] !== undefined) LH[dk] = doors[d2][1]; }
    for (var it = 0; it < 40; it++) {
      for (var k3 = 0; k3 < keys.length; k3++) {
        var q = keys[k3].split(','), qx = +q[0], qz = +q[1];
        var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var n = 0; n < 4; n++) {
          var nk = (qx + nb[n][0]) + ',' + (qz + nb[n][1]);
          if (LH[nk] === undefined) continue;
          if (LH[keys[k3]] > LH[nk] + 1) LH[keys[k3]] = LH[nk] + 1;
        }
      }
    }
    site.lane = [];
    for (var k4 = 0; k4 < keys.length; k4++) {
      var q2 = keys[k4].split(','), x4 = +q2[0], z4 = +q2[1], h4 = LH[keys[k4]];
      if (onRoad(x4, z4)) { ROADSKIP++; continue; }
      var ng4 = groundAt(x4, z4);
      for (var y4 = Math.min(h4, ng4) - 4; y4 < h4; y4++) P(x4, y4, z4, hsh(x4, z4, y4) > 0.6 ? GRAVEL : COBBLE, 'lane_fill');
      P(x4, h4, z4, hsh(x4, z4, 14) > 0.78 ? MBRICK : (hsh(x4, z4, 15) > 0.85 ? GRAVEL : COBBLE), 'lane');
      for (var yc = h4 + 1; yc <= h4 + 3; yc++) P(x4, yc, z4, 0, 'lane_air');
      site.lane.push([x4, h4, z4]);
    }
    /* blend lane edges: step terrain beside lane if difference > 1 (kerb of mossy stones) */

    /* stone well near the lane */
    var wx = CX + 5, wz = CZ + 1;
    var wg = groundAt(wx, wz);
    for (var ax = -1; ax <= 1; ax++) for (var az = -1; az <= 1; az++) {
      var ring = Math.abs(ax) + Math.abs(az) >= 1;
      var gx = wx + ax, gz = wz + az;
      if (lane[gx + ',' + gz] && ring && !(Math.abs(ax) === 1 && Math.abs(az) === 1)) continue;
      for (var yf = wg - 4; yf < wg; yf++) P(gx, yf, gz, COBBLE, 'well_base');
      if (ax === 0 && az === 0) { P(gx, wg - 1, gz, WATER, 'well_water'); P(gx, wg, gz, 0, 'well_water'); P(gx, wg - 2, gz, WATER, 'well_water'); }
      else P(gx, wg, gz, (Math.abs(ax) === 1 && Math.abs(az) === 1) ? SBRICK : mossyMix(gx, wg, gz, 2), 'well');
      if (ring) P(gx, wg + 1, gz, (Math.abs(ax) === 1 && Math.abs(az) === 1) ? mossyMix(gx, wg, gz, 3) : 0, 'well_rim');
      for (var ya = wg + 2; ya <= wg + 5; ya++) if (!(Math.abs(ax) === 1 && Math.abs(az) === 1)) P(gx, ya, gz, 0, 'well_air');
    }
    P(wx - 1, wg + 1, wz - 1, SBRICK, 'well'); P(wx + 1, wg + 1, wz - 1, SBRICK, 'well');
    P(wx - 1, wg + 2, wz - 1, LOG, 'well_post'); P(wx - 1, wg + 3, wz - 1, LOG, 'well_post');
    P(wx + 1, wg + 2, wz - 1, LOG, 'well_post'); P(wx + 1, wg + 3, wz - 1, LOG, 'well_post');
    P(wx - 1, wg + 2, wz + 1, LOG, 'well_post'); P(wx - 1, wg + 3, wz + 1, LOG, 'well_post');
    P(wx + 1, wg + 2, wz + 1, LOG, 'well_post'); P(wx + 1, wg + 3, wz + 1, LOG, 'well_post');
    for (var rx = -1; rx <= 1; rx++) for (var rz = -1; rz <= 1; rz++) P(wx + rx, wg + 4, wz + rz, SLATE, 'well_roof');
    P(wx, wg + 5, wz, SLATE, 'well_roof');
    P(wx, wg + 3, wz - 1, LOG, 'well_beam'); P(wx, wg + 3, wz + 1, LOG, 'well_beam');
    addPoint('well', wx, wg + 1, wz + 2, site);

    /* mossy dry-stone paddock walls with stiles */
    function wallLine(x0, z0, x1, z1, stileAt) {
      var n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
      for (var s = 0; s <= n; s++) {
        var x = Math.round(x0 + (x1 - x0) * s / n), z = Math.round(z0 + (z1 - z0) * s / n);
        if (lane[x + ',' + z]) continue;
        if (onRoad(x, z)) continue;
        var g = groundAt(x, z);
        if (LIQ[getv(x, g, z)]) continue;
        for (var yb = g - 2; yb < g; yb++) P(x, yb, z, COBBLE, 'wall_base');
        if (s === stileAt) {
          /* stile: a low step block on each side + lower wall */
          P(x, g + 1, z, SLATE, 'stile');
          continue;
        }
        P(x, g + 1, z, mossyMix(x, g, z, 4), 'drystone');
        if (hsh(x, z, 16) > 0.35) P(x, g + 2, z, hsh(x, z, 17) > 0.5 ? mossyMix(x, g, z, 5) : COBBLE, 'drystone');
        if (hsh(x, z, 18) > 0.8) P(x, g + 2, z, MOSS, 'drystone_cap');
      }
    }
    var X0 = CX - 22, X1 = CX + 22, Z0 = CZ - 24, Z1 = CZ + 20;
    wallLine(X0, Z0, X1, Z0, 20);
    wallLine(X0, Z0, X0, Z1, 14);
    wallLine(X1, Z0, X1, Z1, 30);
    wallLine(X0, Z1, CX - 4, Z1, 8);
    wallLine(CX + 4, Z1, X1, Z1, 9);
    /* inner paddock divisions */
    wallLine(CX - 21, CZ + 1, CX - 16, CZ + 1, 3);
    wallLine(CX + 16, CZ - 1, CX + 21, CZ - 1, 2);
    wallLine(CX + 17, CZ - 20, CX + 17, CZ - 12, 4);

    /* neat peat stacks beside crofts */
    var stacks = [[-6, 14], [6, 13], [-6, -12], [7, -13]];
    for (var st = 0; st < stacks.length; st++) {
      var sx = CX + stacks[st][0], sz = CZ + stacks[st][1];
      if (lane[sx + ',' + sz]) continue;
      var sg = groundAt(sx, sz);
      for (var px = 0; px < 2; px++) for (var pz = 0; pz < 3; pz++) {
        if (lane[(sx + px) + ',' + (sz + pz)]) continue;
        var g2 = groundAt(sx + px, sz + pz);
        for (var yy = Math.min(g2, sg) - 1; yy <= sg; yy++) P(sx + px, yy, sz + pz, yy === sg ? GRASS : DIRT, 'stack_base');
        P(sx + px, sg + 1, sz + pz, PEATB, 'peat_stack');
        if (pz === 1 || px === 0) P(sx + px, sg + 2, sz + pz, (px + pz) % 2 ? PEATB : PEAT, 'peat_stack');
      }
      P(sx, sg + 3, sz + 1, PEATB, 'peat_stack');
    }
    /* low juniper bushes dotted around the paddocks */
    var bushes = [[-18, 12], [18, 14], [-19, -16], [19, -18], [-8, 18], [9, -21], [-17, -3]];
    for (var bu = 0; bu < bushes.length; bu++) {
      var bx = CX + bushes[bu][0], bz = CZ + bushes[bu][1];
      if (lane[bx + ',' + bz]) continue;
      var bg = groundAt(bx, bz);
      P(bx, bg + 1, bz, LOG, 'bush_stem');
      P(bx + 1, bg + 1, bz, JUNI, 'bush'); P(bx - 1, bg + 1, bz, JUNI, 'bush'); P(bx, bg + 1, bz + 1, JUNI, 'bush'); P(bx, bg + 1, bz - 1, JUNI, 'bush');
      P(bx, bg + 2, bz, JUNI, 'bush');
    }
    addPoint('hamlet_lane', CX, groundAt(CX, CZ + 22) + 1, CZ + 22, site);
    addPoint('hamlet_center', CX, groundAt(CX, CZ) + 1, CZ, site);
  }

  /* ---------- lucky-charm cave shrine ---------- */
  function buildCave(site) {
    var CX = site.x, CZ = site.z;
    site.interiors = [];
    var vals = [];
    for (var dx = -12; dx <= 12; dx += 2) for (var dz = -14; dz <= 12; dz += 2) vals.push(groundAt(CX + dx, CZ + dz));
    var S = medianOf(vals);
    site.S = S;
    var CF = S - 6;             /* cavern floor */
    var r = 0;   /* entrance faces +z; sites vary by position only */
    function W_(u, v, y, b, kind) { var p = rot(u, v, r); P(CX + p[0], y, CZ + p[1], b, kind); }
    function L_(u, v) { var p = rot(u, v, r); return [CX + p[0], CZ + p[1]]; }
    function G_(u, v) { var p = L_(u, v); return groundAt(p[0], p[1]); }
    var u, v, y;

    /* mossy rocky hillside rocky rise: rises from the entrance side (v large) toward the back (v small) */
    for (u = -13; u <= 13; u++) for (v = -15; v <= 13; v++) {
      var e = Math.hypot(u / 12.5, (v + 2) / 13.5);
      if (e > 1) continue;
      var g = G_(u, v);
      var rise = Math.round((1 - e * e) * 7 + 1.2 * Math.sin(u * 0.7 + v * 0.4) * (1 - e));
      /* front slope gentler so the approach climbs in steps */
      if (v > 4) rise = Math.min(rise, Math.max(0, Math.round((13 - v) * 0.9)));
      var top = Math.max(g, S + rise);
      var w = L_(u, v);
      for (y = Math.min(g, S) - 2; y <= top; y++) {
        var hs1 = hsh(Math.floor(w[0] / 2), Math.floor(w[1] / 2), 31);
        var b = y === top ? (rise <= 1 ? (hs1 > 0.5 ? MOSS : GRASS) : (hs1 > 0.62 ? MOSS : (hs1 > 0.3 ? rockMix(w[0], y, w[1]) : (hs1 > 0.15 ? SLATE : MBRICK)))) : rockMix(w[0], y, w[1]);
        if (y === top && rise <= 0) continue;
        W_(u, v, y, b, 'rocky rise');
      }
      for (y = top + 1; y <= top + 6; y++) { var ob = getv(w[0], y, w[1]); if (TREEB[ob] || PLANTB[ob]) W_(u, v, y, 0, 'clear'); }
    }
    /* jagged boulder crowns */
    var boulders = [[-7, -6, 2], [6, -8, 3], [-9, 0, 2], [8, -1, 2], [3, -11, 2], [-3, -12, 3]];
    for (var bi = 0; bi < boulders.length; bi++) {
      var bu = boulders[bi][0], bv = boulders[bi][1], bh = boulders[bi][2];
      for (var ox = -1; ox <= 1; ox++) for (var oz = -1; oz <= 1; oz++) {
        var hh = bh - Math.abs(ox) - Math.abs(oz) + (hsh(bu + ox, bv + oz, 33) > 0.6 ? 1 : 0);
        var w3 = L_(bu + ox, bv + oz);
        var base = S + Math.round((1 - Math.min(1, Math.hypot((bu) / 12.5, (bv + 2) / 13.5)) ** 2) * 7 + 1);
        for (y = base - 1; y <= base + hh; y++) W_(bu + ox, bv + oz, y, y === base + hh && hsh(w3[0], w3[1], 34) > 0.5 ? MOSS : rockMix(w3[0], y, w3[1]), 'boulder');
      }
    }

    /* entrance approach: stepped path from outside up to the threshold (step <= 1) */
    var entranceG = G_(0, 11);
    /* tunnel: from v=9 down to v=-1, descending 1 per step pair */
    var tunFloor = {};
    var fy = entranceG;
    for (v = 12; v >= -2; v--) {
      if (v <= 9 && v >= -1 && ((9 - v) % 1 === 0) && v < 9) fy = fy - 1;
      tunFloor[v] = fy;
    }
    /* ensure descent reaches CF at v=-2 */
    /* recompute linearly if mismatch */
    var startF = entranceG, endF = CF;
    var stepsNeeded = startF - endF;
    fy = startF;
    var vv = 9;
    tunFloor = {};
    for (v = 12; v >= 9; v--) tunFloor[v] = startF;
    var remaining = stepsNeeded;
    var span = 9 - (-2);
    for (v = 8; v >= -2; v--) {
      var want = Math.round(startF - stepsNeeded * (9 - v) / (9 - (-2)));
      if (want > fy) want = fy;
      if (fy - want > 1) want = fy - 1;
      fy = want;
      tunFloor[v] = fy;
    }
    tunFloor[-2] = Math.min(tunFloor[-2], CF);
    site.tun = tunFloor;

    for (v = 12; v >= -2; v--) {
      var f = tunFloor[v];
      var halfW = v >= 9 ? 1 : 1;
      for (u = -halfW; u <= halfW; u++) {
        var w4 = L_(u, v);
        for (y = f - 3; y < f; y++) W_(u, v, y, mossyMix(w4[0], y, w4[1], 6), 'tunnel_floor_base');
        W_(u, v, f, hsh(w4[0], w4[1], 35) > 0.7 ? MOSS : (hsh(w4[0], w4[1], 36) > 0.5 ? MBRICK : COBBLE), 'tunnel_floor');
        for (y = f + 1; y <= f + 3; y++) W_(u, v, y, 0, 'tunnel');
        /* ceiling */
        W_(u, v, f + 4, rockMix(w4[0], f + 4, w4[1]), 'tunnel_roof');
      }
      for (var sd = -1; sd <= 1; sd += 2) {
        var w5 = L_(sd * 2, v);
        for (y = f - 2; y <= f + 4; y++) W_(sd * 2, v, y, mossyMix(w5[0], y, w5[1], 7), 'tunnel_wall');
      }
    }
    /* approach path outside entrance */
    for (v = 13; v <= 17; v++) for (u = -1; u <= 1; u++) {
      var w6 = L_(u, v);
      var g6 = groundAt(w6[0], w6[1]);
      var h6 = entranceG;
      for (y = Math.min(g6, h6) - 3; y < h6; y++) W_(u, v, y, COBBLE, 'path_base');
      W_(u, v, h6, mossyMix(w6[0], h6, w6[1], 8), 'path');
      for (y = h6 + 1; y <= h6 + 3; y++) W_(u, v, y, 0, 'path_air');
    }

    /* standing stones flanking the entrance + lintel */
    var ef = tunFloor[9];
    [[-3, 10], [3, 10], [-4, 8], [4, 8]].forEach(function (sp, idx) {
      var hgt = idx < 2 ? 5 : 4;
      var w7 = L_(sp[0], sp[1]);
      var base = surfPlanTop(w7[0], w7[1], S);
      for (y = base; y <= base + hgt; y++) W_(sp[0], sp[1], y, y === base + hgt ? MOSS : (hsh(w7[0], y, w7[1], 37) > 0.6 ? MBRICK : SLATE), 'standing_stone');
      if (idx < 2) W_(sp[0], sp[1], base + hgt, GOLD && hsh(w7[0], w7[1], 38) > 0.7 ? SBRICK : MOSS, 'standing_stone');
    });
    /* carved lintel over the entrance mouth */
    for (u = -2; u <= 2; u++) W_(u, 9, tunFloor[9] + 4, u === 0 ? SBRICK : mossyMix(CX + u, 0, CZ, 9), 'lintel');
    W_(0, 9, tunFloor[9] + 5, SBRICK, 'lintel_key');
    W_(0, 9, tunFloor[9] + 4, CRYS, 'lintel_charm');

    /* vaulted cavern shrine */
    var ccV = -8;
    for (u = -9; u <= 9; u++) for (v = ccV - 7; v <= ccV + 7; v++) {
      var ex = u / 8.2, ez = (v - ccV) / 6.2;
      var ee = ex * ex + ez * ez;
      if (ee > 1) continue;
      var w8 = L_(u, v);
      for (y = CF - 4; y < CF; y++) W_(u, v, y, rockMix(w8[0], y, w8[1]), 'cavern_base');
      W_(u, v, CF, hsh(w8[0], w8[1], 39) > 0.72 ? MOSS : (hsh(w8[0], w8[1], 40) > 0.45 ? MBRICK : DSCOB), 'cavern_floor');
      var vault = Math.round(6 * Math.sqrt(Math.max(0, 1 - ee))) + 1; /* height of ceiling above floor */
      for (y = CF + 1; y <= CF + vault; y++) W_(u, v, y, 0, 'cavern');
      for (y = CF + vault + 1; y <= CF + vault + 2; y++) W_(u, v, y, rockMix(w8[0], y, w8[1]), 'cavern_roof');
      /* walls around */
    }
    /* cavern shell walls: ring outside ellipse */
    for (u = -11; u <= 11; u++) for (v = ccV - 9; v <= ccV + 9; v++) {
      var ex2 = u / 8.2, ez2 = (v - ccV) / 6.2;
      var ee2 = ex2 * ex2 + ez2 * ez2;
      if (ee2 <= 1) continue;
      var ex3 = u / 10.2, ez3 = (v - ccV) / 8.2;
      if (ex3 * ex3 + ez3 * ez3 > 1) continue;
      var w9 = L_(u, v);
      for (y = CF - 3; y <= CF + 8; y++) W_(u, v, y, mossyMix(w9[0], y, w9[1], 10), 'cavern_wall');
    }
    /* shallow subterranean pool on one side */
    for (u = 4; u <= 6; u++) for (v = ccV - 3; v <= ccV - 1; v++) {
      if (Math.abs(u - 5) + Math.abs(v - (ccV - 2)) > 2) continue;
      W_(u, v, CF, WATER, 'pool');
      W_(u, v, CF - 1, SLATE, 'pool_bed');
    }
    /* rim stones */
    [[3, ccV - 2], [5, ccV], [5, ccV - 4], [7, ccV - 2]].forEach(function (sp) { W_(sp[0], sp[1], CF, MOSS, 'pool_rim'); });

    /* pillars & stalactites */
    var pillars = [[-5, ccV - 3], [-5, ccV + 3], [5, ccV + 3], [-6, ccV], [6, ccV + 1]];
    for (var pi = 0; pi < pillars.length; pi++) {
      var pu = pillars[pi][0], pv = pillars[pi][1];
      for (y = CF + 1; y <= CF + 5; y++) W_(pu, pv, y, y === CF + 1 || y === CF + 5 ? MBRICK : mossyMix(CX, y, CZ + pi, 11), 'pillar');
    }
    var stal = [[-3, ccV - 4], [2, ccV - 5], [-2, ccV + 4], [3, ccV + 2], [-6, ccV - 1], [0, ccV - 6], [4, ccV - 5], [-4, ccV + 1]];
    for (var si = 0; si < stal.length; si++) {
      var su = stal[si][0], sv = stal[si][1];
      var ex4 = su / 8.2, ez4 = (sv - ccV) / 6.2;
      var ee4 = ex4 * ex4 + ez4 * ez4;
      var vault2 = Math.round(6 * Math.sqrt(Math.max(0, 1 - ee4))) + 1;
      var len = 1 + (si % 3);
      for (var sl = 0; sl < len; sl++) W_(su, sv, CF + vault2 - sl, sl === len - 1 ? SLATE : rockMix(CX + su, sl, CZ + sv), 'stalactite');
    }

    /* carved Celtic stone altar at the centre */
    for (u = -2; u <= 2; u++) for (v = ccV - 2; v <= ccV + 2; v++) {
      if (Math.abs(u) === 2 && Math.abs(v - ccV) === 2) continue;
      W_(u, v, CF + 1, (Math.abs(u) === 2 || Math.abs(v - ccV) === 2) ? SBRICK : SLATE, 'altar_dais');
    }
    /* altar block */
    for (u = -1; u <= 1; u++) for (v = ccV - 1; v <= ccV + 1; v++) W_(u, v, CF + 2, SBRICK, 'altar');
    /* Celtic cross inlay on altar top */
    W_(0, ccV, CF + 3, CRYS, 'altar_charm');
    W_(0, ccV - 1, CF + 3, GOLD, 'altar_gold'); W_(0, ccV + 1, CF + 3, GOLD, 'altar_gold');
    W_(-1, ccV, CF + 3, GOLD, 'altar_gold'); W_(1, ccV, CF + 3, GOLD, 'altar_gold');
    W_(0, ccV, CF + 2, CRYS, 'altar_core');
    /* corner charm stones */
    [[-2, ccV - 1], [2, ccV - 1], [-2, ccV + 1], [2, ccV + 1]].forEach(function (sp) { W_(sp[0], sp[1], CF + 2, CRYS, 'charm_stone'); });
    [[-1, ccV - 2], [1, ccV - 2], [-1, ccV + 2], [1, ccV + 2]].forEach(function (sp) { W_(sp[0], sp[1], CF + 2, GOLD, 'charm_stone'); });
    /* carved knot band on dais edge */
    W_(0, ccV + 2, CF + 1, CRYS, 'knot'); W_(0, ccV - 2, CF + 1, CRYS, 'knot');

    /* connect the stepped tunnel through the cavern shell into the shrine (carved last so nothing plugs it) */
    for (v = 1; v >= ccV + 4; v--) {
      var f2 = tunFloor[v] !== undefined ? tunFloor[v] : CF;
      if (v <= ccV + 6) f2 = Math.max(CF, Math.min(f2, CF + 1));
      if (v <= ccV + 5) f2 = CF;
      for (u = -1; u <= 1; u++) {
        var w10 = L_(u, v);
        for (y = f2 - 2; y < f2; y++) W_(u, v, y, mossyMix(w10[0], y, w10[1], 6), 'tunnel_floor_base');
        W_(u, v, f2, hsh(w10[0], w10[1], 35) > 0.6 ? MOSS : MBRICK, 'tunnel_floor');
        for (y = f2 + 1; y <= f2 + 3; y++) W_(u, v, y, 0, 'tunnel');
        if (f2 + 4 > CF) W_(u, v, f2 + 4, rockMix(w10[0], f2 + 4, w10[1]), 'tunnel_roof');
      }
      for (var sd2 = -1; sd2 <= 1; sd2 += 2) {
        var w11 = L_(sd2 * 2, v);
        for (y = f2 - 1; y <= f2 + 3; y++) if (Pg(w11[0], y, w11[1]) !== 0) W_(sd2 * 2, v, y, mossyMix(w11[0], y, w11[1], 7), 'tunnel_wall');
      }
    }

    var ap = L_(0, 16);
    addPoint('cave_entrance', ap[0], entranceG + 1, ap[1], site);
    var al = L_(0, ccV + 3);
    site.altar = [al[0], CF + 1, al[1]];
    site.interiors.push(site.altar);
    addPoint('cave_altar', site.altar[0], site.altar[1], site.altar[2], site);
    var mo = L_(0, 10);
    addPoint('cave_mouth', mo[0], tunFloor[9] + 1, mo[1], site);
  }
  function surfPlanTop(x, z, S) {
    var k;
    for (var y = H - 2; y >= 1; y--) {
      if (PLAN.has(lk(x, y, z)) && PLAN.get(lk(x, y, z))) return y + 1;
    }
    return groundAt(x, z) + 1;
  }

  /* ---------- placement of a planned site ---------- */
  function stampSite(site) {
    if (site.stamped) return;
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    PLAN = new Map(); KIND = new Map();
    var before = POINTS.length;
    if (site.kind === 'village') buildVillage(site); else buildCave(site);
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); cols[p[0] + ',' + p[2]] = 1; });
    var count = 0;
    for (var ck in cols) {
      var cp = ck.split(','), x = +cp[0], z = +cp[1];
      if (onRoad(x, z)) { ROADSKIP++; continue; }
      var ys = [];
      for (var y = 1; y <= H - 2; y++) if (PLAN.has(lk(x, y, z))) ys.push(y);
      if (!ys.length) continue;
      var lo = ys[0], hi = ys[ys.length - 1];
      var ng = surf(x, z);
      /* fill gap between plan bottom and terrain so nothing floats */
      var lowestSolid = -1;
      for (var yi = 0; yi < ys.length; yi++) if (PLAN.get(lk(x, ys[yi], z))) { lowestSolid = ys[yi]; break; }
      /* only prop up a planned block that sits just above lower ground (never fill up to roof eaves) */
      if (lowestSolid > 0 && lowestSolid > ng + 1 && lowestSolid <= ng + 2 && KIND.get(lk(x, lowestSolid, z)) !== 'roof') {
        for (var yf = ng; yf < lowestSolid; yf++) put(x, yf, z, yf === ng ? GRASS : DIRT);
      }
      for (var j = 0; j < ys.length; j++) {
        var b = PLAN.get(lk(x, ys[j], z));
        put(x, ys[j], z, b);
        if (b) count++;
      }
      /* clear trees / plants left above the structure */
      for (var ya = hi + 1; ya <= Math.min(H - 2, hi + 14); ya++) {
        var ob = getv(x, ya, z);
        if (ob && (TREEB[ob] || PLANTB[ob]) && !isPlaced(x, ya, z)) put(x, ya, z, 0);
        else if (ob) break;
      }
    }
    site.stamped = 1;
    site.blocks = count;
    U.blockCount += count;
    U.stampedSites++;
    if (site.kind === 'village') { U.villages++; U.crofts += site.crofts; } else U.caves++;
    U.built = U.stampedSites;
    U.outsideCells = outsideN;
    U.chunksDirtied = Object.keys(TOUCH).length;
    U.roadCellsSkipped = ROADSKIP;
    U.ms += Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
    refreshStats();
  }

  function refreshStats() {
    U.sites = SITES.map(function (s, i) { return { index: i, kind: s.kind, x: s.x, z: s.z, stamped: s.stamped, blocks: s.blocks, crofts: s.crofts }; });
    var pts = [];
    for (var i = 0; i < SITES.length; i++) pts.push({ kind: SITES[i].kind, index: i, x: SITES[i].x, y: surf(SITES[i].x, SITES[i].z) + 1, z: SITES[i].z });
    for (var j = 0; j < POINTS.length; j++) pts.push(POINTS[j]);
    U.points = pts;
    U.journal = ORIG.size;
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
  function playerXZ() {
    try { var P = gv('P'); if (P && isFinite(P.x)) return [P.x, P.z]; } catch (_) {}
    return null;
  }

  var seenWorld = null;
  function tick() {
    U.ticks++;
    try {
      if (isOff()) { U.enabled = 0; return; }
      U.enabled = 1;
      if (!ready()) return;
      if (seenWorld !== world) {
        seenWorld = world;
        ORIG = new Map(); modified = 0; outsideN = 0; TOUCH = {};
        POINTS = [];
        palette();
        planSites();
        U.villages = 0; U.crofts = 0; U.caves = 0; U.stampedSites = 0; U.blockCount = 0;
        refreshStats();
        U.runs++;
      }
      var p = playerXZ();
      if (!p) return;
      for (var i = 0; i < SITES.length; i++) {
        var s = SITES[i];
        if (!s.stamped && Math.hypot(p[0] - s.x, p[1] - s.z) <= U.proximity) stampSite(s);
      }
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
    o.villagesPlanned = SITES.filter(function (s) { return s.kind === 'village'; }).length;
    o.cavesPlanned = SITES.filter(function (s) { return s.kind === 'cave'; }).length;
    return o;
  };
  U.teleportTo = function (i) {
    try {
      if (!ready()) return false;
      if (seenWorld !== world || !U.planned) { seenWorld = null; tick(); }
      if (typeof i !== 'number') i = 0;
      var s = SITES[i];
      if (!s) return false;
      if (!s.stamped) stampSite(s);
      var P = gv('P'); if (!P) return false;
      var tx = s.x, tz = s.z;
      var cand = U.points.filter(function (q) { return q.index === undefined && q.site === SITES.indexOf(s) && (q.kind === 'hamlet_lane' || q.kind === 'cave_entrance'); })[0];
      if (cand) { tx = cand.x; tz = cand.z; }
      var ty = surf(tx, tz) + 1;
      for (var yy = Math.min(H - 3, ty + 10); yy >= Math.max(1, ty - 12); yy--) {
        if (getv(tx, yy, tz) && !getv(tx, yy + 1, tz) && !getv(tx, yy + 2, tz)) { ty = yy + 1; break; }
      }
      P.x = tx + 0.5; P.y = ty + 0.01; P.z = tz + 0.5;
      try { if (P.vel) { P.vel.x = 0; P.vel.y = 0; P.vel.z = 0; } } catch (_) {}
      return [P.x, P.y, P.z];
    } catch (e) { ERR('teleport', e); return false; }
  };
  U.disable = function () {
    U.liveDisabled = 1; U.enabled = 0;
    try { restoreAll(); } catch (e) { ERR('disable', e); }
    for (var i = 0; i < SITES.length; i++) { SITES[i].stamped = 0; SITES[i].blocks = 0; }
    U.built = 0; U.stampedSites = 0; U.villages = 0; U.crofts = 0; U.caves = 0; U.blockCount = 0;
    refreshStats();
  };
  U.enable = function () {
    U.liveDisabled = 0;
    tick();
  };
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b]); }); return out; };
  U.tick = tick;
  U.stampSite = function (i) { if (SITES[i]) stampSite(SITES[i]); };

  try { setTimeout(tick, 2400); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
