
/* GLX-OAK-VILLAGE-BLOCKS-374: Oak Woods Village Stone Bridge, Forge & Longhouse
   built from REAL 1x1x1 Glencraft world blocks (native chunk mesher: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops).
   - Walkable stepped stone-arch packhorse bridge over a carved Oak Woods stream, mossy abutments, weathered parapets, flagged approaches.
   - Rustic open-front stone-and-timber smithy / forge with slate roof, stone chimney stack, glowing magma firebox, block anvil,
     quenching trough, timber tool rack and fuel pile.
   - Furnished timber-and-stone longhouse hall: stone lower walls, timber-framed gables, steep stepped slate roof, gable chimneys,
     timber porch, shuttered windows, central hearth pit with smoke hood, hall tables & benches, raised chieftain seat, sleeping alcoves.
   - Cobble lane, low mossy dry-stone yard wall with stiles, stone well, hitching posts.
   Lazy proximity stamping: the site is planned once the world is ready, blocks are only written when the player comes within 120 blocks
   (or teleportTo() is called).
   Off-switches: ?noOakVillage374=1, window.__noOakVillage374, localStorage.glen_nooakvillage374 === '1'. */
(function glxOakVillageBlocks374(WIN) {
  'use strict';
  if (!WIN || WIN.__oakVillage374) return;

  var U = WIN.__oakVillage374 = {
    ver: 'oak-village-blocks-374-1', enabled: 1, planned: 0, built: 0, runs: 0, ticks: 0,
    blockCount: 0, bridgeBlocks: 0, forgeBlocks: 0, longhouseBlocks: 0, detailBlocks: 0, streamBlocks: 0, stamped: 0,
    site: null, points: [], chunksDirtied: 0, outsideCells: 0, drawCalls: 0, lights: 0, rafs: 0,
    mapMode: '', placementMode: '', region: '', minSpawnDist: null, minCastleClearance: null,
    restored: 0, journal: 0, err: null, ms: 0, proximity: 120, liveDisabled: 0, floorY: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noOakVillage374) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noOakVillage374=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nooakvillage374') === '1') return true; } catch (_) {}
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
    try { var g = gv('getB'); if (typeof g === 'function') { var r = g(x, y, z); if (r !== undefined && r !== null) return r || 0; } } catch (_) {}
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; var ps = gv('placedSet'); return !!(ps && ps.has(ID(x, y, z))); } catch (_) { return false; }
  }

  /* journal of original blocks so disable() restores the terrain exactly */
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
  var GRASS = 1, DIRT = 2, STONE = 3, WATER = 5, PEAT = 7, LOG = 8, PLANK = 10, COBBLE = 12, SBRICK = 28, MBRICK = 29;
  var IRON = 74, MOSS = 144, SLATE = 152, GRAVEL = 202, MAGMA = 208, DSCOB = 249, DARK = 405, MOSSB = 401, WOOLG = 32, PINELOG = 8, DARKBR = 228;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    function pick(v, d) { return v !== undefined ? v : d; }
    GRASS = pick(T.GRASS, 1); DIRT = pick(T.DIRT, 2); STONE = pick(T.STONE, 3); WATER = pick(T.WATER, 5);
    PEAT = pick(T.PEAT, 7); LOG = pick(T.LOG, 8); PLANK = pick(T.PLANKS, 10); COBBLE = pick(T.COBBLE, 12);
    SBRICK = pick(T.STONEBRICK, 28); MBRICK = pick(T.MOSSYBRICK, 29); IRON = pick(T.IRONBLOCK, 74); MOSS = pick(T.MOSS, 144);
    SLATE = pick(T.SLATE, 152); GRAVEL = pick(T.GRAVEL, 202); MAGMA = pick(T.MAGMA, 208); DSCOB = pick(T.DSCOBBLE, 249);
    DARK = pick(T.DARKSTONE, pick(T.DEEPSLATE, 133)); MOSSB = pick(T.MOSSBLK, MOSS); WOOLG = pick(T.WOOLGREEN, pick(T.WOOL, 32));
    PINELOG = pick(T.PINELOG, LOG); DARKBR = pick(T.DARKBRICK, pick(T.DSBRICK, 228));
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, T.REEDS, 15, 16, 60, 61, 62, 134, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 8, 9, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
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
    try { var cs = gv('g9castles') || []; for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); } } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm) { if (dm.blackAt) out.push([+dm.blackAt[0], +dm.blackAt[dm.blackAt.length - 1]]); if (dm.skelAt) for (var j = 0; j < dm.skelAt.length; j++) out.push([+dm.skelAt[j][1], +dm.skelAt[j][2]]); } } catch (_) {}
    try { var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null; if (bc && bc.length >= 3) out.push([+bc[1], +bc[2]]); } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { var dm = WIN.__discMap364; if (discOn() && dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    try { var g = gv('g9spawn'); if (g && g.length >= 3) return [g[0], g[2]]; } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    /* stay clear of other packs' trails, rivers and lava where they expose a query */
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava'],
      ['__highlandGlensWeirs363', 'isRiver'], ['__lochSculpt362', 'isWater']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }

  /* footprint in local coords (u along the bridge, v along the stream) */
  var U0 = -24, U1 = 46, V0 = -29, V1 = 31;
  var CU = 11, CV = 1;   /* footprint centre offset from the bridge centre */
  var RAD = 40;
  var CS = [], SP = null;
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i][0], cz - CS[i][1]); if (d < m) m = d; }
    return m;
  }
  function busyHits(cx, cz) {
    var n = 0;
    for (var u = U0 - 2; u <= U1 + 2; u += 2) for (var v = V0 - 2; v <= V1 + 2; v += 2) {
      if (onRoad(cx + u, cz + v) || packBusy(cx + u, cz + v)) n++;
    }
    return n;
  }
  function terrainInfo(cx, cz) {
    var vals = [], wet = 0, lava = 0, wood = 0, n = 0;
    for (var u = U0; u <= U1; u += 3) for (var v = V0; v <= V1; v += 3) {
      var y = surf(cx + u, cz + v), b = getv(cx + u, y, cz + v);
      vals.push(y); n++;
      if (b === WATER || b === T.SAND) wet++;
      if (b === T.LAVA || b === MAGMA) lava++;
      if (b === GRASS || b === DIRT || b === PEAT || b === MOSS || b === T.PODZOL || b === MOSSB) wood++;
    }
    vals.sort(function (a, b) { return a - b; });
    var med = vals[Math.floor(vals.length / 2)];
    var lo = vals[Math.floor(vals.length * 0.1)], hi = vals[Math.floor(vals.length * 0.9)];
    return { med: med, slope: hi - lo, wet: wet / n, lava: lava, wood: wood / n };
  }

  var SITE = null;
  function planSite() {
    CS = castles(); SP = spawnXZ();
    SITE = null;
    var disc = discOn();
    U.mapMode = disc ? 'disc' : 'fallback';
    var cands = [];
    if (disc) {
      var c = discCenter(), s = discScale();
      for (var lx = 120; lx <= 290; lx += 3) for (var lz = 90; lz <= 270; lz += 3) {
        var x = Math.round(c[0] + lx * s), z = Math.round(c[1] + lz * s);
        var fx = x + CU, fz = z + CV;
        var reg = '';
        try { reg = String(WIN.__discMap364.regionAt(fx, fz) || ''); } catch (_) {}
        if (reg !== 'oak_woods') continue;
        var dsp = SP ? Math.hypot(fx - SP[0], fz - SP[1]) : 999;
        cands.push([x, z, Math.abs(dsp - 118) , dsp]);
      }
    } else {
      for (var gx = 4 - U0; gx < W - U1 - 4; gx += 4) for (var gz = 4 - V0; gz < D - V1 - 4; gz += 4) {
        var dsp2 = SP ? Math.hypot(gx + CU - SP[0], gz + CV - SP[1]) : 999;
        cands.push([gx, gz, Math.abs(dsp2 - 100), dsp2]);
      }
    }
    var best = null, bs = 1e18, relaxed = 0;
    for (var pass = 0; pass < 2 && !best; pass++) {
      for (var ci = 0; ci < cands.length; ci++) {
        var cx = cands[ci][0], cz = cands[ci][1];
        var fx2 = cx + CU, fz2 = cz + CV;
        var dsp3 = SP ? Math.hypot(fx2 - SP[0], fz2 - SP[1]) : Infinity;
        if (dsp3 - RAD < 48) continue;
        if (clearOfCastles(fx2, fz2) - RAD < 36) continue;
        if (busyHits(cx, cz) > 0) continue;
        var ti = terrainInfo(cx, cz);
        if (ti.lava > 0) continue;
        if (ti.wet > (pass ? 0.35 : 0.12)) continue;
        if (ti.med < SEA + 1) continue;
        if (!disc && ti.wood < (pass ? 0.3 : 0.6)) continue;
        var score = ti.slope * 6 + cands[ci][2] * 0.25 + ti.wet * 40 + (1 - ti.wood) * 10;
        if (score < bs) { bs = score; best = [cx, cz, ti]; relaxed = pass; }
      }
    }
    if (!best) {
      /* last resort: honour clearances only */
      for (var cj = 0; cj < cands.length; cj++) {
        var qx = cands[cj][0], qz = cands[cj][1];
        var d4 = SP ? Math.hypot(qx + CU - SP[0], qz + CV - SP[1]) : Infinity;
        if (d4 - RAD < 48) continue;
        if (clearOfCastles(qx + CU, qz + CV) - RAD < 36) continue;
        best = [qx, qz, terrainInfo(qx, qz)]; relaxed = 2; break;
      }
    }
    if (!best) { U.planned = 0; return; }
    SITE = { x: best[0], z: best[1], stamped: 0, blocks: 0, F: best[2].med };
    U.placementMode = disc ? (relaxed ? 'oak_woods_relaxed' : 'oak_woods') : (relaxed ? 'woodland_relaxed' : 'woodland_stream');
    try { U.region = disc ? String(WIN.__discMap364.regionAt(best[0] + CU, best[1] + CV) || '') : 'woodland'; } catch (_) {}
    var sd = SP ? Math.hypot(best[0] + CU - SP[0], best[1] + CV - SP[1]) - RAD : null;
    U.minSpawnDist = sd === null ? null : +sd.toFixed(1);
    var cc = clearOfCastles(best[0] + CU, best[1] + CV) - RAD;
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    U.planned = 1;
  }

  /* ---------- blueprint ---------- */
  var PLAN = new Map(), KIND = new Map(), PART = new Map();
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind, part) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (y < 2 || y > H - 2) return;
    var k = lk(x, y, z);
    PLAN.set(k, b);
    KIND.set(k, kind || '');
    if (part) PART.set(k, part);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }

  function stoneMix(x, y, z, s) {
    var h = hsh(x * 2 + y, z * 2 - y, s || 3);
    if (h > 0.86) return MBRICK;
    if (h < 0.14) return STONE;
    if (h < 0.32) return SBRICK;
    return COBBLE;
  }
  function wallMix(x, y, z, s) {
    /* weathered courses: mossy footing, cobble / stone-brick body */
    var h = hsh(Math.floor(x / 2) + y * 3, Math.floor(z / 2) * 3 - y, s || 5);
    if (h > 0.84) return MBRICK;
    if (h < 0.16) return STONE;
    if (h < 0.36) return SBRICK;
    return COBBLE;
  }
  function mossyMix(x, y, z, s) {
    var h = hsh(x * 3, z * 3 + y, s || 9);
    if (h > 0.74) return MOSS;
    if (h > 0.42) return MBRICK;
    if (h < 0.12) return DSCOB;
    return COBBLE;
  }
  function slateMix(x, y, z) {
    var h = hsh(x + y, z - y, 17);
    if (h > 0.88) return DARK;
    if (h < 0.08) return DSCOB;
    return SLATE;
  }
  function flagMix(x, z) {
    var h = hsh(x, z, 23);
    if (h > 0.8) return COBBLE;
    if (h > 0.62) return STONE;
    if (h < 0.06) return MBRICK;
    return SLATE;
  }

  var POINTS = [];
  function addPoint(kind, x, y, z) { POINTS.push({ kind: kind, x: x, y: y, z: z }); }

  var CX = 0, CZ = 0, F = 45;
  function WX(u) { return CX + u; }
  function WZ(v) { return CZ + v; }

  /* ground shaping: flatten the village pad to F with a soft blend, carve the stream */
  var BLEND = 5;
  function inFoot(u, v, m) { m = m || 0; return u >= U0 - m && u <= U1 + m && v >= V0 - m && v <= V1 + m; }
  function streamHalf(v) { return 2; }
  function shapeTerrain() {
    for (var u = U0 - BLEND; u <= U1 + BLEND; u++) for (var v = V0 - BLEND; v <= V1 + BLEND; v++) {
      var x = WX(u), z = WZ(v);
      var du = Math.max(U0 - u, u - U1, 0), dv = Math.max(V0 - v, v - V1, 0);
      var dEdge = Math.max(du, dv);
      var ng = surf(x, z);
      var g;
      if (dEdge === 0) g = F;
      else {
        var t = dEdge / (BLEND + 1);
        g = Math.round(F + (ng - F) * t);
        /* step-limit blend later by clamping to neighbour: simple linear is fine for gentle terrain */
      }
      var inStream = Math.abs(u) <= 3 && v >= V0 - BLEND && v <= V1 + BLEND && dEdge <= 2;
      var y;
      if (inStream) {
        var au = Math.abs(u);
        if (au <= 2) {
          /* channel: bed at F-3, water F-2..F-1 */
          for (y = F - 9; y <= F - 3; y++) P(x, y, z, y === F - 3 ? (hsh(x, z, 4) > 0.6 ? GRAVEL : STONE) : STONE, 'stream_bed', 'stream');
          P(x, F - 2, z, WATER, 'stream', 'stream');
          P(x, F - 1, z, WATER, 'stream', 'stream');
          for (y = F; y <= Math.max(F, ng) + 16; y++) P(x, y, z, 0, 'clear', 'stream');
        } else {
          /* bank: mossy stone lip at F-1, bank top F */
          for (y = F - 9; y <= F - 1; y++) P(x, y, z, y >= F - 3 ? mossyMix(x, y, z, 2) : STONE, 'bank', 'stream');
          P(x, F, z, hsh(x, z, 6) > 0.7 ? MOSS : (hsh(x, z, 7) > 0.5 ? GRASS : MOSSB), 'bank_top', 'stream');
          for (y = F + 1; y <= Math.max(F, ng) + 16; y++) P(x, y, z, 0, 'clear', 'stream');
        }
        continue;
      }
      /* land: fill / cut to g */
      for (y = Math.min(g, ng) - 7; y < g; y++) {
        if (y >= ng - 2 || y >= g - 2) P(x, y, z, DIRT, 'ground', 'ground');
        else if (y > ng) P(x, y, z, DIRT, 'ground', 'ground');
      }
      var topB = getv(x, ng, z);
      var top = GRASS;
      if (dEdge > 0 && (topB === GRASS || topB === DIRT || topB === PEAT || topB === MOSS)) top = topB === DIRT ? GRASS : topB;
      if (dEdge === 0 && hsh(x, z, 31) > 0.93) top = MOSS;
      P(x, g, z, top, 'ground_top', 'ground');
      for (y = g + 1; y <= Math.max(g, ng) + 18; y++) P(x, y, z, 0, 'clear', 'ground');
    }
  }

  /* ---------- packhorse bridge ---------- */
  function deckTop(u) {
    var a = Math.abs(u);
    if (a >= 15) return F;
    if (a >= 12) return F + 1;
    if (a >= 9) return F + 2;
    return F + 3;
  }
  function buildBridge() {
    var u, v, y;
    /* bridge body v -3..3 : deck v -2..2, parapets on v=+-2; v=+-3 are the outer arch-ring faces (flush) */
    for (u = -15; u <= 15; u++) {
      var dt = deckTop(u);
      var a = Math.abs(u);
      for (v = -2; v <= 2; v++) {
        var x = WX(u), z = WZ(v);
        var parapet = Math.abs(v) === 2;
        if (a >= 5) {
          /* abutments & approach ramps: solid, rooted deep */
          for (y = F - 9; y <= dt; y++) {
            var b;
            if (y === dt) b = parapet ? mossyMix(x, y, z, 3) : flagMix(x, z);
            else if (y <= F - 2) b = mossyMix(x, y, z, 4);
            else b = stoneMix(x, y, z, 6);
            P(x, y, z, b, 'bridge', 'bridge');
          }
        } else if (a === 4) {
          /* arch springing pier */
          for (y = F - 9; y <= dt; y++) {
            var b2 = y === dt ? (parapet ? mossyMix(x, y, z, 3) : flagMix(x, z)) : (y <= F - 2 ? mossyMix(x, y, z, 4) : (parapet && y >= F ? SBRICK : stoneMix(x, y, z, 6)));
            P(x, y, z, b2, 'bridge', 'bridge');
          }
        } else {
          /* stepped arch: soffit */
          var soffit = a <= 2 ? F + 2 : F + 1;
          for (y = soffit; y <= dt; y++) {
            var b3;
            if (y === dt) b3 = parapet ? mossyMix(x, y, z, 3) : flagMix(x, z);
            else b3 = parapet ? (a === 3 ? MBRICK : SBRICK) : stoneMix(x, y, z, 8);
            P(x, y, z, b3, 'bridge', 'bridge');
          }
          for (y = F - 2; y < soffit; y++) P(x, y, z, y <= F - 1 ? WATER : 0, 'arch_open', 'bridge');
          P(x, F - 3, z, hsh(x, z, 4) > 0.6 ? GRAVEL : STONE, 'stream_bed', 'bridge');
        }
        /* parapets with weathered coping */
        if (parapet && a <= 14) {
          var miss = hsh(u, v, 44) > 0.93;
          if (!miss) P(x, dt + 1, z, hsh(u, v, 45) > 0.7 ? MOSS : (hsh(u, v, 46) > 0.5 ? SLATE : SBRICK), 'parapet', 'bridge');
        }
      }
    }
    /* taller parapet end posts with cap stones */
    [[-14, -2], [-14, 2], [14, -2], [14, 2], [-8, -2], [-8, 2], [8, -2], [8, 2]].forEach(function (p) {
      var dt2 = deckTop(p[0]);
      P(WX(p[0]), dt2 + 1, WZ(p[1]), SBRICK, 'parapet_post', 'bridge');
      P(WX(p[0]), dt2 + 2, WZ(p[1]), SLATE, 'parapet_cap', 'bridge');
    });
    /* cutwaters / abutments: mossy stone buttresses flanking the arch on both faces */
    [-1, 1].forEach(function (s) {
      [-5, -6, 5, 6].forEach(function (uu) {
        var x = WX(uu);
        for (var zz = 3; zz <= 4; zz++) {
          var z = WZ(s * zz);
          var top = zz === 3 ? F + 1 : F;
          for (var y2 = F - 9; y2 <= top; y2++) P(x, y2, z, y2 <= F - 2 ? mossyMix(x, y2, z, 4) : mossyMix(x, y2, z, 5), 'buttress', 'bridge');
          if (hsh(x, z, 12) > 0.5) P(x, top + 1, z, MOSS, 'buttress_moss', 'bridge');
        }
      });
    });
    /* flagged cobble approaches on both sides */
    for (u = -21; u <= -16; u++) for (v = -2; v <= 2; v++) P(WX(u), F, WZ(v), flagMix(WX(u), WZ(v)), 'approach', 'bridge');
    for (u = 16; u <= 18; u++) for (v = -2; v <= 2; v++) P(WX(u), F, WZ(v), flagMix(WX(u), WZ(v)), 'approach', 'bridge');
    addPoint('bridge_west', WX(-19), F + 1, WZ(0));
    addPoint('bridge_crown', WX(0), F + 4, WZ(0));
    addPoint('bridge_east', WX(17), F + 1, WZ(0));
  }

  /* ---------- lanes ---------- */
  var LANE = {};
  function laneCell(u, v, wide) {
    LANE[u + ',' + v] = 1;
  }
  function layLanes() {
    var u, v;
    /* main lane east from bridge */
    for (u = 18; u <= 41; u++) for (v = -1; v <= 1; v++) laneCell(u, v);
    /* branch north to longhouse porch */
    for (v = 2; v <= 5; v++) for (u = 27; u <= 29; u++) laneCell(u, v);
    /* branch south to forge front */
    for (v = -2; v >= -7; v--) for (u = 21; u <= 23; u++) laneCell(u, v);
    /* lane west side approach already flagged; small west path */
    for (u = -23; u <= -21; u++) for (v = -1; v <= 1; v++) laneCell(u, v);
    /* well apron */
    for (u = 33; u <= 37; u++) for (v = 2; v <= 3; v++) laneCell(u, v);
    for (var k in LANE) {
      var p = k.split(','), uu = +p[0], vv = +p[1];
      var x = WX(uu), z = WZ(vv);
      var edge = !LANE[(uu + 1) + ',' + vv] || !LANE[(uu - 1) + ',' + vv] || !LANE[uu + ',' + (vv + 1)] || !LANE[uu + ',' + (vv - 1)];
      P(x, F, z, edge && hsh(x, z, 51) > 0.55 ? COBBLE : flagMix(x, z), 'lane', 'detail');
      P(x, F + 1, z, 0, 'clear', 'detail');
    }
  }

  /* ---------- smithy / forge ---------- */
  /* footprint u 16..28, v -19..-9 ; open front at v = -9 facing the lane (north) */
  function buildForge() {
    var u, v, y;
    var UA = 16, UB = 28, VA = -19, VB = -9;
    function X(u) { return WX(u); } function Z(v) { return WZ(v); }
    /* foundation + flagged floor */
    for (u = UA; u <= UB; u++) for (v = VA; v <= VB; v++) {
      for (y = F - 7; y < F; y++) P(X(u), y, Z(v), y >= F - 2 ? stoneMix(X(u), y, Z(v), 4) : STONE, 'foundation', 'forge');
      P(X(u), F, Z(v), flagMix(X(u), Z(v)), 'floor', 'forge');
    }
    /* walls: stone lower courses, timber framing above */
    for (u = UA; u <= UB; u++) for (v = VA; v <= VB; v++) {
      var side = u === UA || u === UB, back = v === VA, front = v === VB;
      if (!(side || back || front)) {
        for (y = F + 1; y <= F + 5; y++) P(X(u), y, Z(v), 0, 'room', 'forge');
        continue;
      }
      var corner = side && (back || front);
      for (y = F + 1; y <= F + 5; y++) {
        var b;
        if (corner) b = LOG;
        else if (y <= F + 2) b = wallMix(X(u), y, Z(v), 7);
        else if (y === F + 3) b = (u + v) % 3 === 0 ? LOG : wallMix(X(u), y, Z(v), 7);
        else b = ((u + v) % 2 === 0) ? PLANK : LOG;
        if (y === F + 1 && !corner && hsh(X(u), Z(v), 3) > 0.6) b = MBRICK;
        P(X(u), y, Z(v), b, 'wall', 'forge');
      }
    }
    /* timber wall plate */
    for (u = UA; u <= UB; u++) { P(X(u), F + 5, Z(VA), LOG, 'plate', 'forge'); }
    for (v = VA; v <= VB; v++) { P(X(UA), F + 5, Z(v), LOG, 'plate', 'forge'); P(X(UB), F + 5, Z(v), LOG, 'plate', 'forge'); }
    /* open front: wide opening v=VB, u 20..24, 3 high, timber posts & lintel */
    for (u = 20; u <= 24; u++) for (y = F + 1; y <= F + 3; y++) P(X(u), y, Z(VB), 0, 'opening', 'forge');
    for (y = F + 1; y <= F + 3; y++) { P(X(19), y, Z(VB), LOG, 'post', 'forge'); P(X(25), y, Z(VB), LOG, 'post', 'forge'); }
    for (u = 19; u <= 25; u++) P(X(u), F + 4, Z(VB), LOG, 'lintel', 'forge');
    /* front windows either side of the opening */
    [17, 27].forEach(function (wu) {
      P(X(wu), F + 3, Z(VB), 0, 'window', 'forge'); P(X(wu), F + 4, Z(VB), 0, 'window', 'forge');
      P(X(wu), F + 2, Z(VB), SLATE, 'sill', 'forge');
    });
    /* side window openings with shutters */
    [[UA, -14], [UB, -14]].forEach(function (w) {
      P(X(w[0]), F + 3, Z(w[1]), 0, 'window', 'forge'); P(X(w[0]), F + 4, Z(w[1]), 0, 'window', 'forge');
      P(X(w[0]), F + 2, Z(w[1]), SBRICK, 'sill', 'forge');
      var out = w[0] === UA ? -1 : 1;
      P(X(w[0] + out), F + 3, Z(w[1] - 1), PLANK, 'shutter', 'forge'); P(X(w[0] + out), F + 4, Z(w[1] - 1), PLANK, 'shutter', 'forge');
      P(X(w[0] + out), F + 3, Z(w[1] + 1), PLANK, 'shutter', 'forge'); P(X(w[0] + out), F + 4, Z(w[1] + 1), PLANK, 'shutter', 'forge');
    });
    /* steep stepped pitched slate roof, ridge along u at v = -14 */
    var VC = -14;
    for (u = UA - 1; u <= UB + 1; u++) {
      for (v = VA - 1; v <= VB + 1; v++) {
        var d = Math.abs(v - VC);
        var ry = F + 11 - d;       /* d=0 -> F+11 ridge, d=6 -> F+5 eaves */
        if (d > 6) continue;
        var rb = d === 0 ? (hsh(u, v, 2) > 0.5 ? DARK : SLATE) : slateMix(X(u), ry, Z(v));
        if (d === 6) rb = DSCOB;
        P(X(u), ry, Z(v), rb, 'roof', 'forge');
        /* gable fill on the side walls under the roof */
        if ((u === UA || u === UB)) {
          for (y = F + 6; y < ry; y++) {
            var gb = (v === VC || Math.abs(v - VC) === 3) ? LOG : ((y - F) % 2 === 0 ? PLANK : PINELOG);
            P(X(u), y, Z(v), gb, 'gable', 'forge');
          }
        }
        /* close the underside between roof steps: nothing needed, steps are 1 */
      }
    }
    /* roof thickness: a second slate course under each slope so the roof reads solid from inside */
    for (u = UA; u <= UB; u++) for (v = VA; v <= VB; v++) {
      var d2 = Math.abs(v - VC);
      if (d2 > 5) continue;
      var ry2 = F + 11 - d2;
      if (Pg(X(u), ry2 - 1, Z(v)) === undefined || Pg(X(u), ry2 - 1, Z(v)) === 0) {
        if (d2 >= 1) P(X(u), ry2 - 1, Z(v), d2 === 5 ? LOG : slateMix(X(u), ry2, Z(v)), 'roof_inner', 'forge');
      }
    }
    /* heavy stone chimney stack at the back, rising from the hearth through the roof */
    var KU = 22, KV = -18;
    for (y = F + 1; y <= F + 15; y++) {
      for (u = KU - 1; u <= KU + 1; u++) for (v = KV - 1; v <= KV; v++) {
        var edge = u === KU - 1 || u === KU + 1 || v === KV - 1 || v === KV;
        if (y <= F + 4 && u === KU && v === KV) { P(X(u), y, Z(v), 0, 'flue', 'forge'); continue; }
        if (y > F + 4 && u === KU && v === KV) { P(X(u), y, Z(v), DARK, 'flue', 'forge'); continue; }
        P(X(u), y, Z(v), y >= F + 14 ? SLATE : (y <= F + 3 ? wallMix(X(u), y, Z(v), 9) : stoneMix(X(u), y, Z(v), 9)), 'chimney', 'forge');
      }
    }
    /* chimney cap rim */
    for (u = KU - 1; u <= KU + 1; u++) { P(X(u), F + 16, Z(KV - 1), SLATE, 'chimney_cap', 'forge'); P(X(u), F + 16, Z(KV), SLATE, 'chimney_cap', 'forge'); }
    P(X(KU), F + 16, Z(KV), 0, 'flue', 'forge');
    /* glowing forge hearth against the back wall under the chimney */
    for (u = KU - 1; u <= KU + 1; u++) {
      P(X(u), F + 1, Z(KV + 1), DARK, 'hearth', 'forge');
    }
    P(X(KU), F + 1, Z(KV + 1), MAGMA, 'firebox', 'forge');
    P(X(KU - 1), F + 1, Z(KV + 1), DSCOB, 'firebox', 'forge');
    P(X(KU + 1), F + 1, Z(KV + 1), COBBLE, 'firebox', 'forge');
    P(X(KU), F + 2, Z(KV + 1), MAGMA, 'firebox', 'forge');
    P(X(KU - 1), F + 2, Z(KV + 1), DARK, 'hearth', 'forge');
    P(X(KU + 1), F + 2, Z(KV + 1), DARK, 'hearth', 'forge');
    P(X(KU - 1), F + 3, Z(KV + 1), DSCOB, 'hood', 'forge'); P(X(KU), F + 3, Z(KV + 1), DARK, 'hood', 'forge'); P(X(KU + 1), F + 3, Z(KV + 1), DSCOB, 'hood', 'forge');
    /* block anvil on a timber stump */
    P(X(22), F + 1, Z(-13), LOG, 'anvil_stump', 'forge');
    P(X(22), F + 2, Z(-13), IRON, 'anvil', 'forge');
    P(X(23), F + 2, Z(-13), IRON, 'anvil', 'forge');
    P(X(21), F + 2, Z(-13), IRON, 'anvil_horn', 'forge');
    /* quenching trough: stone basin with water */
    for (u = 25; u <= 27; u++) for (v = -13; v <= -12; v++) {
      var rim = u === 27 || v === -13 || v === -12;
      P(X(u), F + 1, Z(v), COBBLE, 'trough', 'forge');
    }
    P(X(26), F + 1, Z(-12), WATER, 'trough_water', 'forge');
    P(X(25), F + 1, Z(-12), WATER, 'trough_water', 'forge');
    P(X(26), F + 1, Z(-13), COBBLE, 'trough', 'forge');
    /* timber tool rack on the west wall */
    for (v = -17; v <= -15; v++) P(X(UA + 1), F + 3, Z(v), LOG, 'tool_rack', 'forge');
    P(X(UA + 1), F + 1, Z(-17), LOG, 'tool_rack', 'forge'); P(X(UA + 1), F + 2, Z(-17), LOG, 'tool_rack', 'forge');
    P(X(UA + 1), F + 1, Z(-15), LOG, 'tool_rack', 'forge'); P(X(UA + 1), F + 2, Z(-15), LOG, 'tool_rack', 'forge');
    P(X(UA + 1), F + 2, Z(-16), IRON, 'tool', 'forge');
    P(X(UA + 1), F + 1, Z(-16), PLANK, 'tool_bench', 'forge');
    /* work bench on east wall */
    P(X(UB - 1), F + 1, Z(-16), PLANK, 'bench', 'forge'); P(X(UB - 1), F + 1, Z(-15), PLANK, 'bench', 'forge');
    /* stacked timber & dark-stone fuel pile outside, west of the smithy */
    for (v = -17; v <= -14; v++) {
      P(X(UA - 2), F + 1, Z(v), (v % 2) ? LOG : PINELOG, 'fuel', 'forge');
      P(X(UA - 3), F + 1, Z(v), LOG, 'fuel', 'forge');
      if (v !== -17) P(X(UA - 2), F + 2, Z(v), PINELOG, 'fuel', 'forge');
    }
    for (v = -13; v <= -12; v++) { P(X(UA - 2), F + 1, Z(v), DARK, 'fuel_stone', 'forge'); P(X(UA - 3), F + 1, Z(v), DSCOB, 'fuel_stone', 'forge'); }
    P(X(UA - 2), F + 2, Z(-12), DARK, 'fuel_stone', 'forge');
    addPoint('forge_front', X(22), F + 1, Z(VB - 1));
    addPoint('forge_door', X(22), F + 1, Z(VB));
    addPoint('forge_inside', X(22), F + 1, Z(-12));
  }

  /* ---------- longhouse hall ---------- */
  /* footprint u 22..34 (width 13), v 7..27 (length 21); porch doorway on the south gable v=7 */
  function buildLonghouse() {
    var u, v, y;
    var UA = 22, UB = 34, VA = 7, VB = 27;
    var UC = 28;
    function X(u) { return WX(u); } function Z(v) { return WZ(v); }
    for (u = UA; u <= UB; u++) for (v = VA; v <= VB; v++) {
      for (y = F - 7; y < F; y++) P(X(u), y, Z(v), y >= F - 2 ? stoneMix(X(u), y, Z(v), 4) : STONE, 'foundation', 'longhouse');
      P(X(u), F, Z(v), ((u + v) & 1) && hsh(X(u), Z(v), 8) > 0.35 ? SLATE : flagMix(X(u), Z(v)), 'floor', 'longhouse');
    }
    /* walls: stone lower (F+1..F+4), timber plate at F+5 */
    for (u = UA; u <= UB; u++) for (v = VA; v <= VB; v++) {
      var wall = u === UA || u === UB || v === VA || v === VB;
      var corner = (u === UA || u === UB) && (v === VA || v === VB);
      if (!wall) { for (y = F + 1; y <= F + 6; y++) P(X(u), y, Z(v), 0, 'room', 'longhouse'); continue; }
      for (y = F + 1; y <= F + 5; y++) {
        var b;
        if (corner) b = SBRICK;
        else if (y === F + 5) b = LOG;
        else b = wallMix(X(u), y, Z(v), 11);
        if (y === F + 1 && !corner && hsh(X(u), Z(v), 13) > 0.55) b = MBRICK;
        if (!corner && y >= F + 2 && y <= F + 4 && (u === UA || u === UB) && (v - VA) % 5 === 0) b = LOG; /* timber posts on long walls */
        P(X(u), y, Z(v), b, 'wall', 'longhouse');
      }
    }
    /* buttresses on long walls */
    [11, 17, 23].forEach(function (bv) {
      [UA - 1, UB + 1].forEach(function (bu) {
        for (y = F - 6; y <= F + 3; y++) P(X(bu), y, Z(bv), y <= F + 1 ? wallMix(X(bu), y, Z(bv), 12) : (y === F + 3 ? SLATE : SBRICK), 'buttress', 'longhouse');
      });
    });
    /* shuttered windows with stone sills on long walls */
    [10, 14, 20, 24].forEach(function (wv) {
      [UA, UB].forEach(function (wu) {
        P(X(wu), F + 2, Z(wv), 0, 'window', 'longhouse'); P(X(wu), F + 3, Z(wv), 0, 'window', 'longhouse');
        var out = wu === UA ? -1 : 1;
        P(X(wu + out), F + 1, Z(wv), SLATE, 'sill', 'longhouse');
        P(X(wu), F + 4, Z(wv), LOG, 'lintel', 'longhouse');
        if (wv !== 11 && wv !== 17 && wv !== 23) {
          P(X(wu + out), F + 2, Z(wv - 1), PLANK, 'shutter', 'longhouse'); P(X(wu + out), F + 3, Z(wv - 1), PLANK, 'shutter', 'longhouse');
          P(X(wu + out), F + 2, Z(wv + 1), PLANK, 'shutter', 'longhouse'); P(X(wu + out), F + 3, Z(wv + 1), PLANK, 'shutter', 'longhouse');
        }
      });
    });
    /* north gable windows */
    [25, 31].forEach(function (wu) {
      P(X(wu), F + 2, Z(VB), 0, 'window', 'longhouse'); P(X(wu), F + 3, Z(VB), 0, 'window', 'longhouse');
      P(X(wu), F + 1, Z(VB + 1), SLATE, 'sill', 'longhouse');
    });
    /* open timber-framed porch doorway on the south gable */
    for (y = F + 1; y <= F + 3; y++) { P(X(UC), y, Z(VA), 0, 'door', 'longhouse'); P(X(UC - 1), y, Z(VA), 0, 'door', 'longhouse'); }
    for (y = F + 1; y <= F + 4; y++) { P(X(UC - 2), y, Z(VA), LOG, 'doorframe', 'longhouse'); P(X(UC + 1), y, Z(VA), LOG, 'doorframe', 'longhouse'); }
    P(X(UC), F + 4, Z(VA), LOG, 'lintel', 'longhouse'); P(X(UC - 1), F + 4, Z(VA), LOG, 'lintel', 'longhouse');
    /* porch: posts, slate canopy */
    [UC - 3, UC + 2].forEach(function (pu) {
      for (y = F - 3; y <= F + 4; y++) P(X(pu), y, Z(VA - 3), y <= F ? STONE : LOG, 'porch_post', 'longhouse');
    });
    for (u = UC - 4; u <= UC + 3; u++) {
      P(X(u), F + 5, Z(VA - 3), LOG, 'porch_beam', 'longhouse');
      for (v = VA - 4; v <= VA - 1; v++) {
        var pd = Math.abs(v - (VA - 2));
        P(X(u), F + 6 + (v >= VA - 2 ? 0 : 0) - (v === VA - 4 || v === VA - 1 ? 1 : 0), Z(v), slateMix(X(u), y, Z(v)), 'porch_roof', 'longhouse');
      }
    }
    /* porch side rails low */
    for (v = VA - 2; v <= VA - 1; v++) { P(X(UC - 3), F + 1, Z(v), PLANK, 'porch_rail', 'longhouse'); P(X(UC + 2), F + 1, Z(v), PLANK, 'porch_rail', 'longhouse'); }
    P(X(UC), F, Z(VA - 1), SLATE, 'step', 'longhouse'); P(X(UC - 1), F, Z(VA - 1), SLATE, 'step', 'longhouse');

    /* steep stepped pitched slate roof: ridge along v at u=UC */
    for (v = VA - 1; v <= VB + 1; v++) {
      for (u = UA - 1; u <= UB + 1; u++) {
        var d = Math.abs(u - UC);
        if (d > 7) continue;
        var ry = F + 13 - d;   /* ridge F+13, eaves d=7 -> F+6 */
        var rb = d === 0 ? DARK : slateMix(X(u), ry, Z(v));
        if (d === 7) rb = hsh(X(u), Z(v), 5) > 0.5 ? DSCOB : SLATE;
        if (d === 3 && hsh(X(u), Z(v), 9) > 0.85) rb = MOSS;
        P(X(u), ry, Z(v), rb, 'roof', 'longhouse');
      }
    }
    /* gable ends: timber-framed upper gables (south & north), filled under the roof */
    [VA, VB].forEach(function (gv2) {
      for (u = UA; u <= UB; u++) {
        var d = Math.abs(u - UC);
        var ry = F + 13 - d;
        for (y = F + 6; y < ry; y++) {
          var b;
          var dd = u - UC;
          if (u === UC || Math.abs(dd) === 3 || Math.abs(dd) === 6) b = LOG;
          else if (y === F + 6 || y === F + 9) b = LOG;
          else if ((y + u) % 4 === 0) b = PINELOG;
          else b = PLANK;
          P(X(u), y, Z(gv2), b, 'gable', 'longhouse');
        }
      }
      /* diagonal braces hint */
      P(X(UC - 2), F + 7, Z(gv2), LOG, 'gable', 'longhouse');
      P(X(UC + 2), F + 7, Z(gv2), LOG, 'gable', 'longhouse');
    });
    /* gable-end roof verge boards */
    [VA - 1, VB + 1].forEach(function (gv3) {
      for (u = UA - 1; u <= UB + 1; u++) {
        var d = Math.abs(u - UC); if (d > 7) continue;
        P(X(u), F + 13 - d, Z(gv3), d === 0 ? DARK : LOG, 'verge', 'longhouse');
      }
    });
    /* stone gable chimneys on both gables, rising beside the ridge */
    [VA, VB].forEach(function (gv4, gi) {
      var cu = UC + 2;
      for (y = F + 6; y <= F + 16; y++) {
        for (u = cu - 1; u <= cu; u++) for (var dv = -1; dv <= 0; dv++) {
          var zz = gv4 + (gi === 0 ? dv : -dv);
          P(X(u), y, Z(zz), y >= F + 15 ? SLATE : stoneMix(X(u), y, Z(zz), 14), 'chimney', 'longhouse');
        }
      }
      P(X(cu - 1), F + 17, Z(gv4), SLATE, 'chimney_cap', 'longhouse'); P(X(cu), F + 17, Z(gv4), SLATE, 'chimney_cap', 'longhouse');
    });

    /* ---- interior ---- */
    /* timber roof rafters: tie beams across at F+6 every 4 along v, and collar beams */
    for (v = VA + 2; v <= VB - 2; v += 4) {
      for (u = UA + 1; u <= UB - 1; u++) P(X(u), F + 6, Z(v), LOG, 'tie_beam', 'longhouse');
      for (y = F + 7; y <= F + 9; y++) {
        var inset = y - (F + 6);
        P(X(UA + inset), y, Z(v), LOG, 'rafter', 'longhouse');
        P(X(UB - inset), y, Z(v), LOG, 'rafter', 'longhouse');
      }
      for (u = UC - 2; u <= UC + 2; u++) P(X(u), F + 10, Z(v), LOG, 'collar', 'longhouse');
    }
    /* ridge beam inside */
    for (v = VA + 1; v <= VB - 1; v++) P(X(UC), F + 12, Z(v), LOG, 'ridge_beam', 'longhouse');

    /* central stone hearth pit with smoke hood */
    for (u = UC - 1; u <= UC + 1; u++) for (v = 16; v <= 18; v++) {
      var rim = u !== UC || v !== 17;
      P(X(u), F, Z(v), rim ? COBBLE : MAGMA, rim ? 'hearth_rim' : 'hearth_fire', 'longhouse');
    }
    P(X(UC), F, Z(17), MAGMA, 'hearth_fire', 'longhouse');
    /* smoke hood: dark stone canopy above hearth, carried on 4 timber posts */
    [[UC - 2, 15], [UC + 2, 15], [UC - 2, 19], [UC + 2, 19]].forEach(function (p) {
      for (y = F + 1; y <= F + 7; y++) P(X(p[0]), y, Z(p[1]), LOG, 'hood_post', 'longhouse');
    });
    for (u = UC - 2; u <= UC + 2; u++) for (v = 15; v <= 19; v++) {
      var e = Math.max(Math.abs(u - UC), Math.abs(v - 17));
      P(X(u), F + 8, Z(v), e === 2 ? DSCOB : DARK, 'hood', 'longhouse');
      if (e <= 1) P(X(u), F + 9, Z(v), DARK, 'hood', 'longhouse');
    }
    P(X(UC), F + 10, Z(17), DSCOB, 'hood_flue', 'longhouse');
    P(X(UC), F + 11, Z(17), DSCOB, 'hood_flue', 'longhouse');

    /* long timber hall tables & benches */
    [11, 23].forEach(function (tv) {
      [UA + 3, UB - 3].forEach(function (tu) {
        for (v = tv - 2; v <= tv + 2; v++) {
          P(X(tu), F + 1, Z(v), PLANK, 'hall_table', 'longhouse');
          var bs = tu < UC ? -1 : 1;
          P(X(tu + bs * 2), F + 1, Z(v), PINELOG, 'bench', 'longhouse');
        }
      });
    });
    /* raised chieftain seat at the north end on a stone dais */
    for (u = UC - 2; u <= UC + 2; u++) for (v = VB - 3; v <= VB - 1; v++) P(X(u), F + 1, Z(v), (u === UC - 2 || u === UC + 2) ? SBRICK : SLATE, 'dais', 'longhouse');
    P(X(UC), F + 2, Z(VB - 2), PLANK, 'chieftain_seat', 'longhouse');
    P(X(UC), F + 3, Z(VB - 1), LOG, 'chieftain_back', 'longhouse');
    P(X(UC), F + 4, Z(VB - 1), LOG, 'chieftain_back', 'longhouse');
    P(X(UC - 1), F + 2, Z(VB - 2), LOG, 'chieftain_arm', 'longhouse');
    P(X(UC + 1), F + 2, Z(VB - 2), LOG, 'chieftain_arm', 'longhouse');
    P(X(UC), F + 5, Z(VB - 1), SBRICK, 'chieftain_crest', 'longhouse');
    /* steps up to the dais */
    P(X(UC), F + 1, Z(VB - 4), COBBLE, 'dais_step', 'longhouse');

    /* sleeping alcoves with block beds along the side walls */
    [[UA + 1, 13], [UB - 1, 13], [UA + 1, 21], [UB - 1, 21]].forEach(function (p) {
      var dir = p[0] < UC ? 1 : -1;
      for (v = p[1] - 1; v <= p[1] + 1; v++) {
        P(X(p[0]), F + 1, Z(v), PLANK, 'bed_frame', 'longhouse');
        P(X(p[0] + dir), F + 1, Z(v), PLANK, 'bed_frame', 'longhouse');
      }
      P(X(p[0]), F + 2, Z(p[1] - 1), WOOLG, 'bed_pillow', 'longhouse');
      P(X(p[0] + dir), F + 2, Z(p[1] - 1), WOOLG, 'bed_pillow', 'longhouse');
      /* alcove posts & canopy beam */
      P(X(p[0] + dir * 2), F + 1, Z(p[1] - 2), LOG, 'alcove_post', 'longhouse');
      P(X(p[0] + dir * 2), F + 2, Z(p[1] - 2), LOG, 'alcove_post', 'longhouse');
      P(X(p[0] + dir * 2), F + 3, Z(p[1] - 2), LOG, 'alcove_post', 'longhouse');
      P(X(p[0] + dir * 2), F + 1, Z(p[1] + 2), LOG, 'alcove_post', 'longhouse');
      P(X(p[0] + dir * 2), F + 2, Z(p[1] + 2), LOG, 'alcove_post', 'longhouse');
      P(X(p[0] + dir * 2), F + 3, Z(p[1] + 2), LOG, 'alcove_post', 'longhouse');
    });
    addPoint('longhouse_door', X(UC), F + 1, Z(VA));
    addPoint('longhouse_porch', X(UC), F + 1, Z(VA - 2));
    addPoint('longhouse_inside', X(UC - 3), F + 1, Z(15));
    addPoint('longhouse_hearth', X(UC), F + 1, Z(14));
  }

  /* ---------- village details ---------- */
  function dykeBlock(x, y, z) {
    var h = hsh(x, z + y, 61);
    if (h > 0.82) return MOSS;
    if (h > 0.66) return MBRICK;
    if (h < 0.2) return STONE;
    return COBBLE;
  }
  function buildDetails() {
    var u, v, y;
    /* low mossy dry-stone yard wall around the village (east side), with stiles */
    var segs = [];
    /* south run */
    for (u = 14; u <= 43; u++) segs.push([u, -25, 0]);
    /* east run */
    for (v = -25; v <= 29; v++) segs.push([43, v, 1]);
    /* north run */
    for (u = 14; u <= 43; u++) segs.push([u, 29, 0]);
    /* west runs on the east bank, leaving the bridge approach open */
    for (v = -25; v <= -5; v++) segs.push([14, v, 1]);
    for (v = 5; v <= 29; v++) segs.push([14, v, 1]);
    /* west bank short walls flanking the approach */
    for (v = -6; v <= -4; v++) segs.push([-22, v, 1]);
    for (v = 4; v <= 6; v++) segs.push([-22, v, 1]);
    var stiles = { '30,-25': 1, '43,12': 1, '24,29': 1, '14,-15': 1, '14,18': 1 };
    for (var i = 0; i < segs.length; i++) {
      u = segs[i][0]; v = segs[i][1];
      var x = WX(u), z = WZ(v);
      if (Math.abs(u) <= 3) continue;
      var stile = stiles[u + ',' + v];
      for (y = F - 3; y < F; y++) P(x, y, z, COBBLE, 'wall_foundation', 'detail');
      if (stile) {
        P(x, F + 1, z, SLATE, 'stile_step', 'detail');
        continue;
      }
      P(x, F + 1, z, dykeBlock(x, 1, z), 'yard_wall', 'detail');
      var top = hsh(x, z, 62);
      if (top > 0.18) P(x, F + 2, z, top > 0.8 ? MOSS : (top > 0.5 ? STONE : COBBLE), 'yard_cope', 'detail');
    }
    /* stile side steps (outside) so step height <= 1 from both sides */
    Object.keys(stiles).forEach(function (k) {
      var p = k.split(','), su = +p[0], sv = +p[1];
      var horiz = sv === -25 || sv === 29;
      var ou = horiz ? 0 : (su === 43 ? 1 : -1), ov = horiz ? (sv === 29 ? 1 : -1) : 0;
      P(WX(su + ou), F + 1, WZ(sv + ov), SLATE, 'stile_step', 'detail');
      P(WX(su - ou), F + 1, WZ(sv - ov), SLATE, 'stile_step', 'detail');
      P(WX(su + ou), F, WZ(sv + ov), COBBLE, 'stile_base', 'detail');
      P(WX(su - ou), F, WZ(sv - ov), COBBLE, 'stile_base', 'detail');
    });

    /* stone well */
    var WU = 35, WV = 6;
    for (u = WU - 1; u <= WU + 1; u++) for (v = WV - 1; v <= WV + 1; v++) {
      var x2 = WX(u), z2 = WZ(v);
      var mid = u === WU && v === WV;
      for (y = F - 6; y <= F - 1; y++) P(x2, y, z2, mid ? (y >= F - 3 ? WATER : STONE) : COBBLE, 'well_shaft', 'detail');
      if (mid) { P(x2, F, z2, WATER, 'well_water', 'detail'); P(x2, F + 1, z2, 0, 'well_water', 'detail'); }
      else {
        P(x2, F, z2, mossyMix(x2, F, z2, 8), 'well_ring', 'detail');
        var corner = Math.abs(u - WU) === 1 && Math.abs(v - WV) === 1;
        P(x2, F + 1, z2, corner ? SBRICK : mossyMix(x2, F + 1, z2, 8), 'well_ring', 'detail');
      }
    }
    [WU - 1, WU + 1].forEach(function (pu) { for (y = F + 2; y <= F + 5; y++) P(WX(pu), y, WZ(WV), LOG, 'well_post', 'detail'); });
    for (u = WU - 2; u <= WU + 2; u++) {
      P(WX(u), F + 5, WZ(WV - 1), slateMix(WX(u), 5, WZ(WV)), 'well_roof', 'detail');
      P(WX(u), F + 6, WZ(WV), DARK, 'well_roof', 'detail');
      P(WX(u), F + 5, WZ(WV + 1), slateMix(WX(u), 5, WZ(WV)), 'well_roof', 'detail');
    }
    P(WX(WU), F + 4, WZ(WV), LOG, 'well_windlass', 'detail');
    addPoint('well', WX(WU), F + 1, WZ(WV + 3));

    /* hitching posts */
    [[19, 3], [25, 3], [31, -3], [36, -3]].forEach(function (p) {
      var x3 = WX(p[0]), z3 = WZ(p[1]);
      for (y = F - 2; y <= F + 2; y++) P(x3, y, z3, LOG, 'hitch_post', 'detail');
    });
    for (u = 20; u <= 24; u++) P(WX(u), F + 2, WZ(3), PINELOG, 'hitch_rail', 'detail');
    for (u = 32; u <= 35; u++) P(WX(u), F + 2, WZ(-3), PINELOG, 'hitch_rail', 'detail');

    /* a few mossy boulders & log piles for village texture */
    [[38, -8], [18, 22], [-16, 12], [-17, -14], [39, 20]].forEach(function (p, idx) {
      var x4 = WX(p[0]), z4 = WZ(p[1]);
      if (LANE[p[0] + ',' + p[1]]) return;
      P(x4, F + 1, z4, mossyMix(x4, 1, z4, 3), 'boulder', 'detail');
      P(x4 + 1, F + 1, z4, idx % 2 ? COBBLE : MOSSB, 'boulder', 'detail');
      if (idx % 2 === 0) P(x4, F + 2, z4, MOSS, 'boulder', 'detail');
    });
    addPoint('lane', WX(20), F + 1, WZ(0));
    addPoint('village', WX(CU), F + 1, WZ(CV));
  }

  function buildAll() {
    PLAN = new Map(); KIND = new Map(); PART = new Map(); POINTS = []; LANE = {};
    shapeTerrain();
    buildBridge();
    layLanes();
    buildForge();
    buildLonghouse();
    buildDetails();
  }

  /* ---------- stamping ---------- */
  var COUNTS = {};
  function stampSite() {
    if (!SITE || SITE.stamped) return;
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    CX = SITE.x; CZ = SITE.z; F = SITE.F;
    /* re-evaluate floor from current terrain median (robust if terrain differs from planning) */
    buildAll();
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); cols[p[0] + ',' + p[2]] = 1; });
    var count = 0; COUNTS = { bridge: 0, forge: 0, longhouse: 0, detail: 0, stream: 0 };
    for (var ck in cols) {
      var cp = ck.split(','), x = +cp[0], z = +cp[1];
      if (onRoad(x, z)) continue;
      var ys = [];
      for (var y = 1; y <= H - 2; y++) if (PLAN.has(lk(x, y, z))) ys.push(y);
      if (!ys.length) continue;
      var hi = ys[ys.length - 1];
      for (var j = 0; j < ys.length; j++) {
        var k = lk(x, ys[j], z);
        var b = PLAN.get(k);
        put(x, ys[j], z, b);
        if (b) {
          count++;
          var pt = PART.get(k) || 'detail';
          if (pt === 'ground') pt = 'detail';
          COUNTS[pt] = (COUNTS[pt] || 0) + 1;
        }
      }
      for (var ya = hi + 1; ya <= Math.min(H - 2, hi + 16); ya++) {
        var ob = getv(x, ya, z);
        if (ob && (TREEB[ob] || PLANTB[ob]) && !isPlaced(x, ya, z)) put(x, ya, z, 0);
        else if (ob) break;
      }
    }
    SITE.stamped = 1;
    SITE.blocks = count;
    U.blockCount = count;
    U.bridgeBlocks = COUNTS.bridge || 0;
    U.forgeBlocks = COUNTS.forge || 0;
    U.longhouseBlocks = COUNTS.longhouse || 0;
    U.detailBlocks = COUNTS.detail || 0;
    U.streamBlocks = COUNTS.stream || 0;
    U.stamped = 1; U.built = 1;
    U.floorY = F;
    U.outsideCells = outsideN;
    U.chunksDirtied = Object.keys(TOUCH).length;
    U.ms += Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
    refreshStats();
  }

  function refreshStats() {
    var pts = [];
    if (SITE) {
      pts.push({ kind: 'village', x: SITE.x + CU, y: (SITE.F || surf(SITE.x, SITE.z)) + 1, z: SITE.z + CV });
      for (var j = 0; j < POINTS.length; j++) pts.push(POINTS[j]);
    }
    U.points = pts;
    U.site = SITE ? { x: SITE.x, z: SITE.z, stamped: SITE.stamped, blocks: SITE.blocks, floorY: SITE.F } : null;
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
        planSite();
        U.stamped = 0; U.built = 0; U.blockCount = 0; U.bridgeBlocks = 0; U.forgeBlocks = 0; U.longhouseBlocks = 0;
        refreshStats();
        U.runs++;
      }
      var p = playerXZ();
      if (!p || !SITE) return;
      if (!SITE.stamped && Math.hypot(p[0] - (SITE.x + CU), p[1] - (SITE.z + CV)) <= U.proximity) stampSite();
    } catch (e) { ERR('tick', e); }
  }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.points = U.points.slice();
    o.drawCalls = 0; o.lights = 0; o.rafs = 0;
    o.journal = ORIG.size;
    return o;
  };
  U.teleportTo = function (where) {
    try {
      if (isOff()) return false;
      if (!ready()) return false;
      if (seenWorld !== world || !U.planned) { seenWorld = null; tick(); }
      if (!SITE) return false;
      if (!SITE.stamped) stampSite();
      var P = gv('P'); if (!P) return false;
      var want = 'lane';
      if (where === 'bridge' || where === 1) want = 'bridge_west';
      else if (where === 'forge' || where === 2) want = 'forge_front';
      else if (where === 'longhouse' || where === 3) want = 'longhouse_porch';
      else if (where === 'well') want = 'well';
      var cand = null;
      for (var i = 0; i < POINTS.length; i++) if (POINTS[i].kind === want) cand = POINTS[i];
      var tx = cand ? cand.x : SITE.x + CU, tz = cand ? cand.z : SITE.z + CV;
      var ty = cand ? cand.y : F + 1;
      for (var yy = Math.min(H - 3, ty + 8); yy >= Math.max(1, ty - 8); yy--) {
        if (getv(tx, yy, tz) && !LIQ[getv(tx, yy, tz)] && !getv(tx, yy + 1, tz) && !getv(tx, yy + 2, tz)) { ty = yy + 1; break; }
      }
      P.x = tx + 0.5; P.y = ty + 0.01; P.z = tz + 0.5;
      try { if (P.vel) { P.vel.x = 0; P.vel.y = 0; P.vel.z = 0; } } catch (_) {}
      return [P.x, P.y, P.z];
    } catch (e) { ERR('teleport', e); return false; }
  };
  U.disable = function () {
    U.liveDisabled = 1; U.enabled = 0;
    try { restoreAll(); } catch (e) { ERR('disable', e); }
    if (SITE) { SITE.stamped = 0; SITE.blocks = 0; }
    U.built = 0; U.stamped = 0; U.blockCount = 0; U.bridgeBlocks = 0; U.forgeBlocks = 0; U.longhouseBlocks = 0;
    refreshStats();
  };
  U.enable = function () {
    U.liveDisabled = 0;
    tick();
  };
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b, PART.get(k) || '']); }); return out; };
  U.tick = tick;
  U.stamp = stampSite;

  try { setTimeout(tick, 2400); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
