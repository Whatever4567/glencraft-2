
/* GLX-STONE-CIRCLE-CAIRN-BLOCKS-375: Highland Megalithic Stone Circle & Sunken Burial Cairn built from REAL 1x1x1 Glencraft world blocks.
   Callanish / Ring-of-Brodgar scale monument on a Scottish Highland heather-moor ridge:
   - Wide ceremonial ring (radius ~21) of 16 towering weathered mossy standing monoliths (12-19 tall, rooted 7 deep, tapered chiselled
     profiles, face-connected leans, mossy crowns, dark-stone / slate rune carvings)
   - Ceremonial northern avenue of paired flanking standing stones leading into the ring
   - Ringed shallow heather-and-moss henge ditch with an earthen outer bank (stepped lips, causeways north & south)
   - Turf-crowned chambered burial cairn at the heart: stepped dry-stone & mossy-cobble kerb-rimmed mound crowned with heather, moss and
     grass turf, megalithic portal doorway (two massive orthostat jambs + heavy mossy capstone lintel)
   - Walkable underground passage grave: stepped mossy stone-lined passage (step 1, headroom 3+) down into a corbelled-vault burial chamber
     with side stone niches, carved standing pillars and a central glowing ancient altar inlaid with glowrock, gold and cyan crystal
   Lazy proximity stamping: the site is computed once on world ready, 0 blocks are written until the player comes within 130 blocks
   (or window.__stoneCircleCairn375.teleportTo() is called). Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noStoneCircleCairn375=1, window.__noStoneCircleCairn375, localStorage.glen_nostonecirclecairn375 === '1'. */
(function glxStoneCircleCairnBlocks375(WIN) {
  'use strict';
  if (!WIN || WIN.__stoneCircleCairn375) return;

  var U = WIN.__stoneCircleCairn375 = {
    ver: 'stone-circle-cairn-blocks-375', enabled: 1, built: 0, stamped: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, monoliths: 0, ringMonoliths: 0, avenueStones: 0, cairnBlocks: 0, chamberBlocks: 0, altarGlowBlocks: 0,
    ditchCells: 0, bankCells: 0, runeBlocks: 0, kerbBlocks: 0, nicheBlocks: 0, pillarBlocks: 0,
    outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, localSite: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 130, playerDist: null, forced: 0, journal: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noStoneCircleCairn375) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noStoneCircleCairn375=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nostonecirclecairn375') === '1') return true; } catch (_) {}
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
    try { var g = gv('getB'); if (typeof g === 'function') return g(x, y, z) || 0; } catch (_) {}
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
  function h3(x, y, z, s) { return hsh(x * 1.7 + y * 3.1, z * 2.3 - y * 1.9, s); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- native block palette ---------- */
  var MOSSY = 29, BRICK = 28, COBBLE = 12, STONE = 3, SLATE = 152, MOSS = 144, MOSSB = 401, POD = 142;
  var DARK = 405, DARKB = 228, DARKC = 249, ECHO = 128, HEATH = 4, PEAT = 7, GRASS = 1, DIRT = 2;
  var GOLD = 75, GLOW = 209, CRYS = 245, GRAVEL = 202, WHITE = 156;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    function pk(v, d) { return v !== undefined ? v : d; }
    MOSSY = pk(T.MOSSYBRICK, 29); BRICK = pk(T.STONEBRICK, 28); COBBLE = pk(T.COBBLE, 12); STONE = pk(T.STONE, 3);
    SLATE = pk(T.SLATE, 152); MOSS = pk(T.MOSS, 144); MOSSB = pk(T.MOSSBLK, 401); POD = pk(T.PODZOL, 142);
    HEATH = pk(T.HEATHER, 4); PEAT = pk(T.PEAT, 7); GRASS = pk(T.GRASS, 1); DIRT = pk(T.DIRT, 2);
    GOLD = pk(T.GOLDBLOCK, 75); GRAVEL = pk(T.GRAVEL, 202); WHITE = pk(T.WSTONE, 156);
    DARK = 405; DARKB = 228; DARKC = 249; ECHO = 128; GLOW = 209; CRYS = 245;
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, T.REEDS, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[pk(T.WATER, 5)] = 1; LIQ[pk(T.LAVA, 52)] = 1;
  }

  function surf(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || LIQ[b]) continue;
      return y;
    }
    return SEA;
  }

  /* ---------- site selection ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function' && W >= 600); } catch (_) { return false; } }
  function regionAt(x, z) { try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || ''); } catch (_) {} return ''; }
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
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); }
    } catch (_) {}
    try {
      var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null;
      if (bc && bc.length >= 3) out.push([+bc[1], +bc[2]]);
    } catch (_) {}
    try {
      var dm = WIN.__discMap364;
      if (dm) {
        if (dm.blackAt && dm.blackAt.length >= 2) out.push([+dm.blackAt[0], +dm.blackAt[1]]);
        if (dm.skelAt) for (var j = 0; j < dm.skelAt.length; j++) { var sk = dm.skelAt[j]; if (sk && sk.length >= 3) out.push([+sk[1], +sk[2]]); }
      }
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
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    /* stay clear of other packs' trails, rivers and lava where they expose a query */
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava'],
      ['__ukRoads368', 'isRiver'], ['__villagePolish367', 'isOnRoad'], ['__terrainPaths335', 'isOnPath']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }
  /* other packs' landmark points (castles, shrines, sanctuaries, villages) */
  var OTHER = [];
  function otherPoints() {
    var out = [];
    var names = ['__yewElderShrine373', '__pinkSanctuary374', '__juniperCrofts373', '__snowdoniaVillages373', '__oakVillage374',
      '__highlandCastlesBlocks372', '__blackCastleBlocks372', '__blackCastle371', '__iceWallGate374', '__firmamentSettlements365',
      '__outerCitadelBlocks375', '__scottishHarbourBlocks375', '__pinkWoodsSanctuary374'];
    for (var i = 0; i < names.length; i++) {
      try {
        var A = WIN[names[i]]; if (!A) continue;
        var pts = [];
        if (typeof A.stats === 'function') { var st = A.stats(); if (st) { if (st.site) pts.push(st.site); if (st.center && st.center.length >= 2) pts.push(st.center); if (st.sites) for (var q = 0; q < st.sites.length; q++) pts.push(st.sites[q]); } }
        if (A.site) pts.push(A.site);
        for (var p = 0; p < pts.length; p++) {
          var pt = pts[p]; if (!pt) continue;
          if (Array.isArray(pt) && pt.length >= 2 && isFinite(+pt[0])) out.push([+pt[0], +pt[pt.length >= 3 ? 2 : 1]]);
          else if (typeof pt === 'object' && isFinite(+pt.x) && isFinite(+pt.z)) out.push([+pt.x, +pt.z]);
        }
      } catch (_) {}
    }
    return out;
  }

  var CS = [], SP = null;
  var FOOT = 40; /* footprint radius incl. avenue & blend */
  function roadHits(cx, cz) {
    var n = 0;
    for (var dx = -FOOT; dx <= FOOT; dx += 4) for (var dz = -FOOT - 12; dz <= FOOT; dz += 4) {
      if (onRoad(cx + dx, cz + dz) || packBusy(cx + dx, cz + dz)) n++;
    }
    return n;
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i][0], cz - CS[i][1]); if (d < m) m = d; }
    return m;
  }
  function clearOfOthers(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < OTHER.length; i++) { var d = Math.hypot(cx - OTHER[i][0], cz - OTHER[i][1]); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function groundInfo(cx, cz) {
    var vals = [], wet = 0, heath = 0, n = 0;
    for (var dx = -30; dx <= 30; dx += 6) for (var dz = -42; dz <= 30; dz += 6) {
      var x = cx + dx, z = cz + dz, y = surf(x, z);
      vals.push(y); n++;
      var b = getv(x, y, z);
      if (LIQ[b] || b === 6 || LIQ[getv(x, y + 1, z)]) wet++;
      if (b === HEATH) heath++;
    }
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    vals.sort(function (a, b) { return a - b; });
    return { range: mx - mn, med: vals[Math.floor(vals.length / 2)], wet: wet, heath: heath / n };
  }

  function chooseSite() {
    CS = castles(); SP = spawnXZ(); OTHER = otherPoints();
    var cands = [];
    if (discOn()) {
      U.mapMode = 'disc';
      var c = discCenter(), s = discScale();
      /* scenic heather-moor ridge on the western / north-western side of the Heather Moor, well away from the Pink Woods centre (30,-80) */
      var anchors = [[-120, -150], [-140, -120], [-90, -180], [-150, -90], [150, -160], [170, -120], [-60, -190], [120, -190]];
      for (var a = 0; a < anchors.length; a++) {
        for (var r = 0; r <= 36; r += 6) {
          var n = r === 0 ? 1 : 10;
          for (var i = 0; i < n; i++) {
            var an = i / n * Math.PI * 2;
            var lx = anchors[a][0] + Math.cos(an) * r, lz = anchors[a][1] + Math.sin(an) * r;
            cands.push([Math.round(c[0] + lx * s), Math.round(c[1] + lz * s), a * 40 + r, lx, lz]);
          }
        }
      }
    } else {
      U.mapMode = 'fallback';
      var px = SP ? SP[0] : W / 2, pz = SP ? SP[1] : D / 2;
      var fa = [[-78, -78], [78, -78], [-78, 78], [78, 78], [0, -100], [-100, 0], [100, 0], [0, 100]];
      for (var f = 0; f < fa.length; f++) {
        for (var r2 = 0; r2 <= 30; r2 += 6) {
          var n2 = r2 === 0 ? 1 : 8;
          for (var j = 0; j < n2; j++) {
            var an2 = j / n2 * Math.PI * 2;
            cands.push([Math.round(clamp(px + fa[f][0] + Math.cos(an2) * r2, FOOT + 3, W - FOOT - 4)), Math.round(clamp(pz + fa[f][1] + Math.sin(an2) * r2, FOOT + 15, D - FOOT - 4)), f * 30 + r2, 0, 0]);
          }
        }
      }
    }
    var best = null, bestScore = -Infinity, relaxed = null, relaxedScore = -Infinity;
    for (var k = 0; k < cands.length; k++) {
      var cx = cands[k][0], cz = cands[k][1];
      if (U.mapMode !== 'disc' && (cx < FOOT + 2 || cz < FOOT + 14 || cx > W - FOOT - 3 || cz > D - FOOT - 3)) continue;
      var sd = spawnDist(cx, cz), cd = clearOfCastles(cx, cz), od = clearOfOthers(cx, cz);
      if (sd < 40 + FOOT) continue;
      if (cd < 36 + FOOT) continue;
      if (od < 60 + FOOT) continue;
      var gi = groundInfo(cx, cz);
      if (gi.wet > 0) continue;
      if (gi.med < SEA + 2 || gi.med > H - 26) continue;
      var reg = '';
      if (U.mapMode === 'disc') {
        reg = regionAt(cx, cz);
        if (reg !== 'heather_moor') continue;
        var edgeBad = false;
        for (var q = 0; q < 8; q++) { var ea = q / 8 * Math.PI * 2; if (regionAt(Math.round(cx + Math.cos(ea) * FOOT), Math.round(cz + Math.sin(ea) * FOOT)) !== 'heather_moor') { edgeBad = true; break; } }
        if (edgeBad) continue;
      }
      /* ridge preference: higher ground, gently rolling (not dead flat, not cliffy) */
      var score = gi.med * 3 - Math.abs(gi.range - 3) * 2 + gi.heath * 12 - cands[k][2] * 0.15;
      if (score > relaxedScore) { relaxedScore = score; relaxed = [cx, cz, reg, gi]; }
      if (roadHits(cx, cz) > 0) continue;
      if (score > bestScore) { bestScore = score; best = [cx, cz, reg, gi]; }
    }
    if (best) U.placementMode = U.mapMode === 'disc' ? 'heather_moor_ridge' : 'moorland_ridge';
    else if (relaxed) { best = relaxed; U.placementMode = 'ridge_relaxed_roads'; }
    else {
      U.placementMode = 'target_fallback';
      if (U.mapMode === 'disc') { var cc = discCenter(), ss = discScale(); best = [Math.round(cc[0] - 120 * ss), Math.round(cc[1] - 150 * ss), regionAt(Math.round(cc[0] - 120 * ss), Math.round(cc[1] - 150 * ss))]; }
      else { var qx = SP ? SP[0] : W / 2, qz = SP ? SP[1] : D / 2; best = [Math.round(clamp(qx - 80, FOOT + 3, W - FOOT - 4)), Math.round(clamp(qz - 80, FOOT + 15, D - FOOT - 4)), '']; }
    }
    U.region = best[2] || (U.mapMode === 'disc' ? regionAt(best[0], best[1]) : 'moorland');
    if (U.mapMode === 'disc') { var c3 = discCenter(), s3 = discScale(); U.localSite = [+((best[0] - c3[0]) / s3).toFixed(1), +((best[1] - c3[1]) / s3).toFixed(1)]; }
    U.minSpawnDist = +spawnDist(best[0], best[1]).toFixed(1);
    var ccl = clearOfCastles(best[0], best[1]);
    U.minCastleClearance = isFinite(ccl) ? +ccl.toFixed(1) : null;
    var ocl = clearOfOthers(best[0], best[1]);
    U.minOtherPackDist = isFinite(ocl) ? +ocl.toFixed(1) : null;
    return [best[0], best[1]];
  }

  /* ---------- blueprint (local coords; y relative to floor FY; the floor surface block sits at rel 0) ---------- */
  var PLAN = new Map();
  var KIND = new Map();
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (y > 88 - 0 && false) return;
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function hasP(x, y, z) { return PLAN.has(lk(x, y, z)); }
  function AIR(x, y, z, kind) { P(x, y, z, 0, kind || 'air'); }

  var RING_R = 21;
  var COUNTS = {};
  function resetCounts() { COUNTS = { ring: 0, avenue: 0, runes: 0, ditch: 0, bank: 0, kerb: 0 }; }

  /* weathered Highland megalith mix: stone / cobble / mossy stone with dark-stone & slate seams */
  function megalithMix(x, y, z, salt) {
    var h = h3(x, y, z, salt || 5);
    var course = ((y % 5) + 5) % 5;
    if (course === 0 && h > 0.62) return COBBLE;
    if (h > 0.90) return SLATE;
    if (h > 0.80) return DARK;
    if (h < 0.14) return MOSSY;
    if (h < 0.30) return DARKC;
    return STONE;
  }
  function mossTop(x, z, salt) { var h = hsh(x, z, salt || 9); return h > 0.45 ? MOSSB : (h > 0.2 ? MOSS : HEATH); }
  function dryMix(x, y, z, salt) {
    var h = h3(x, y, z, salt || 21);
    if (h > 0.86) return MOSSY;
    if (h > 0.72) return MOSS;
    if (h > 0.42) return COBBLE;
    if (h > 0.18) return STONE;
    return DARKC;
  }
  function turfMix(x, z, salt) {
    var p = hsh(Math.floor(x / 2), Math.floor(z / 2), salt || 41);
    var h = hsh(x, z, (salt || 41) + 1);
    if (p > 0.62) return h > 0.25 ? HEATH : MOSS;
    if (p > 0.34) return h > 0.3 ? MOSSB : MOSS;
    if (p > 0.12) return h > 0.35 ? GRASS : MOSS;
    return h > 0.5 ? PEAT : HEATH;
  }
  function moorFloor(x, z) {
    var p = hsh(Math.floor(x / 3), Math.floor(z / 3), 62);
    var h = hsh(x, z, 63);
    if (p > 0.50) return h > 0.12 ? HEATH : MOSS;
    if (p > 0.28) return h > 0.35 ? HEATH : GRASS;
    if (p > 0.12) return h > 0.55 ? MOSS : HEATH;
    return h > 0.5 ? PEAT : HEATH;
  }

  /* standing monolith: 3-wide slab facing the centre, tapered chiselled profile, stepped lean, mossy crown, rune face */
  function monolith(cx, cz, hgt, salt, lean, kind, faceDX, faceDZ) {
    var radial = Math.abs(cx) >= Math.abs(cz);
    var tx = radial ? 0 : 1, tz = radial ? 1 : 0; /* tangent axis */
    var rx = radial ? 1 : 0, rz = radial ? 0 : 1; /* radial axis */
    if (kind === 'avenue') { tx = 1; tz = 0; rx = 0; rz = 1; radial = false; }
    var lx = lean ? (lean[0] || 0) : 0, lz = lean ? (lean[1] || 0) : 0;
    var rFaceBack = 0;
    function off(y) { if (y <= 4 || (!lx && !lz)) return [0, 0]; var st = Math.floor((y - 4) / 5); return [lx * st, lz * st]; }
    for (var y = -7; y <= hgt; y++) {
      var t = Math.max(0, y) / hgt;
      var o = off(y), po = off(y - 1);
      var stepped = (o[0] !== po[0] || o[1] !== po[1]);
      var halfT = 1, halfR = 1, r0 = -1, r1 = 0;      /* 3 wide x 2 deep slab */
      if (y < -3) { r0 = -1; r1 = 1; }                /* broad buried footing */
      if (t > 0.62) halfT = 1;
      if (t > 0.84) { halfT = (salt % 3 === 0) ? 0 : 1; }
      if (y === hgt && salt % 2 === 0) halfT = 0;     /* chiselled pointed crown */
      var cells = [];
      for (var a = -halfT; a <= halfT; a++) for (var b = r0; b <= r1; b++) cells.push([a, b]);
      /* chipped corners on the upper shaft */
      for (var ci = 0; ci < cells.length; ci++) {
        var a2 = cells[ci][0], b2 = cells[ci][1];
        if (t > 0.7 && Math.abs(a2) === halfT && halfT === 1 && h3(cx + a2, y, cz + b2, salt + 4) > 0.8) continue;
        var x = cx + o[0] + tx * a2 + rx * b2, z = cz + o[1] + tz * a2 + rz * b2;
        var blk;
        if (y < 0) blk = h3(x, y, z, 3) > 0.5 ? COBBLE : STONE;
        else blk = megalithMix(x, y, z, salt);
        if (y > 1 && h3(Math.floor(x / 1), y, z, salt + 7) > 0.93) blk = MOSSB;
        P(x, y, z, blk, kind);
        if (stepped) {
          var sx = cx + po[0] + tx * a2 + rx * b2, sz = cz + po[1] + tz * a2 + rz * b2;
          P(sx, y, sz, blk, kind);
        }
      }
    }
    /* mossy crown cap sitting on the top course */
    var co = off(hgt);
    P(cx + co[0], hgt + 1, cz + co[1], mossTop(cx, cz, salt), kind);
    if (salt % 2 === 1) {
      P(cx + co[0] + rx * rFaceBack, hgt + 1, cz + co[1] + rz * rFaceBack, hsh(cx, cz, salt) > 0.5 ? MOSSB : MOSS, kind);
    }
    /* carved rune face toward the centre (avenue stones face the avenue) */
    var fdx = faceDX, fdz = faceDZ;
    /* inward face of the 2-deep slab: radial offsets -1..0; pick the side facing the centre */
    var inb = 0;
    if (radial) inb = (cx > 0) ? -1 : 0; else inb = (cz > 0) ? -1 : 0;
    var rows = [Math.round(hgt * 0.28), Math.round(hgt * 0.42), Math.round(hgt * 0.56), Math.round(hgt * 0.70)];
    for (var f = 0; f < rows.length; f++) {
      var fy = rows[f];
      var fo = off(fy);
      var fx = cx + fo[0] + fdx, fz = cz + fo[1] + fdz;
      if (kind !== 'avenue') { fx = cx + fo[0] + (radial ? inb : 0); fz = cz + fo[1] + (radial ? 0 : inb); }
      var rb;
      if (f === 1 || f === 2) rb = (salt + f) % 2 ? DARK : ECHO; else rb = SLATE;
      P(fx, fy, fz, rb, 'rune');
      COUNTS.runes++;
      if (f === 1) { P(fx + tx * 0 + (tx ? 1 : 0), fy, fz + (tz ? 1 : 0), SLATE, 'rune'); COUNTS.runes++; }
      if (f === 2) { P(fx - (tx ? 1 : 0), fy, fz - (tz ? 1 : 0), DARKB, 'rune'); COUNTS.runes++; }
    }
    /* vertical rune groove */
    var go = off(Math.round(hgt * 0.5));
    if (kind !== 'avenue') P(cx + go[0] + (radial ? inb : 0), Math.round(hgt * 0.5) - 1, cz + go[1] + (radial ? 0 : inb), DARK, 'rune');
    else P(cx + go[0] + fdx, Math.round(hgt * 0.5) - 1, cz + go[1] + fdz, DARK, 'rune');
    COUNTS.runes++;
    /* moss skirt gripping the base */
    for (var d = 0; d < 4; d++) {
      var dx = [1, -1, 0, 0][d], dz = [0, 0, 1, -1][d];
      var mx = cx + dx * 2, mz = cz + dz * 2;
      if (hsh(mx, mz, salt) > 0.45 && !hasP(mx, 1, mz)) P(mx, 0, mz, hsh(mx, mz, salt + 1) > 0.5 ? MOSSB : MOSS, 'skirt');
    }
  }

  function buildRing() {
    for (var i = 0; i < 16; i++) {
      var ang = -Math.PI / 2 + (i + 0.5) * Math.PI * 2 / 16;
      var cx = Math.round(Math.cos(ang) * RING_R), cz = Math.round(Math.sin(ang) * RING_R);
      var hgt = 12 + Math.floor(hsh(i, 7, 77) * 7); /* 12-18 */
      if (i === 0 || i === 15) hgt = 19;            /* tall portal stones flanking the northern avenue entrance */
      if (i === 7 || i === 8) hgt = Math.max(hgt, 16);
      var lean = [0, 0];
      if (hsh(i, 4, 78) > 0.5) {
        if (Math.abs(cx) >= Math.abs(cz)) lean = [cx > 0 ? 1 : -1, 0]; else lean = [0, cz > 0 ? 1 : -1];
        if (hsh(i, 9, 79) > 0.7) lean = [-lean[0], -lean[1]];
      }
      var radial = Math.abs(cx) >= Math.abs(cz);
      var fdx = radial ? -Math.sign(cx) : 0, fdz = radial ? 0 : -Math.sign(cz);
      monolith(cx, cz, hgt, 11 + i, lean, 'monolith', fdx, fdz);
      COUNTS.ring++;
    }
  }

  var AVENUE = []; /* [z, floorRel] */
  function avenueFloor(z) { return 0; }
  function buildAvenue() {
    /* paved ceremonial way from the far north end down into the ring */
    for (var z = -52; z <= -19; z++) {
      for (var x = -2; x <= 2; x++) {
        if (Math.abs(x) === 2 && hsh(x, z, 15) > 0.72) continue;
        var fb = hsh(x, z, 16);
        var blk = fb > 0.80 ? MOSS : (fb > 0.55 ? COBBLE : (fb > 0.25 ? SLATE : (fb > 0.12 ? DARKC : STONE)));
        P(x, 0, z, blk, 'avenue_path');
      }
    }
    var stations = [-27, -32, -37, -42, -47];
    for (var s = 0; s < stations.length; s++) {
      var zz = stations[s];
      for (var sd = -1; sd <= 1; sd += 2) {
        var hgt = 6 + Math.floor(hsh(s, sd + 2, 81) * 4) + (s === 0 ? 2 : 0); /* 6-11 */
        var lean = hsh(s, sd + 5, 82) > 0.6 ? [sd, 0] : [0, 0];
        monolith(sd * 5, zz, hgt, 31 + s * 2 + (sd > 0 ? 1 : 0), lean, 'avenue', -sd, 0);
        COUNTS.avenue++;
      }
    }
    /* low recumbent sentinel slabs beside the avenue mouth */
    [[-8, -24], [8, -24]].forEach(function (p, idx) {
      for (var x = -1; x <= 1; x++) {
        P(p[0] + x, 1, p[1], megalithMix(p[0] + x, 1, p[1], 44 + idx), 'recumbent');
        P(p[0] + x, 0, p[1], COBBLE, 'recumbent');
      }
      P(p[0], 2, p[1], MOSSB, 'recumbent');
    });
  }

  function onCauseway(x, z) {
    if (Math.abs(x) <= 3 && z < 0) return true;  /* northern avenue causeway */
    if (Math.abs(x) <= 2 && z > 0) return true;  /* southern causeway */
    return false;
  }
  function buildHenge() {
    for (var x = -32; x <= 32; x++) for (var z = -32; z <= 32; z++) {
      var r = Math.hypot(x, z);
      if (r < 23.3 || r > 31.2) continue;
      if (onCauseway(x, z)) {
        if (r >= 23.3 && r <= 31.2 && Math.abs(x) <= 2) {
          var cb = hsh(x, z, 17);
          P(x, 0, z, cb > 0.7 ? MOSS : (cb > 0.4 ? COBBLE : SLATE), 'causeway');
        }
        continue;
      }
      if (r < 24.2) continue; /* inner lip at ground level */
      if (r < 26.6) {
        /* shallow ditch floor, one block down */
        var db = hsh(x, z, 18), dp = hsh(Math.floor(x / 2), Math.floor(z / 2), 19);
        P(x, -1, z, dp > 0.55 ? (db > 0.3 ? HEATH : MOSS) : (db > 0.5 ? MOSSB : (db > 0.25 ? MOSS : PEAT)), 'ditch');
        COUNTS.ditch++;
      } else if (r < 27.4) {
        continue; /* outer lip at ground level */
      } else if (r < 30.4) {
        /* earthen outer bank, one block high, turf & heather crowned */
        var bb = hsh(x, z, 20);
        P(x, 0, z, bb > 0.75 ? PEAT : DIRT, 'bank');
        var tb = hsh(Math.floor(x / 2), Math.floor(z / 2), 22);
        P(x, 1, z, tb > 0.5 ? HEATH : (tb > 0.25 ? GRASS : (bb > 0.6 ? MOSS : PEAT)), 'bank');
        if (hsh(x, z, 23) > 0.93) P(x, 1, z, COBBLE, 'bank');
        COUNTS.bank++;
      }
    }
  }

  /* ---------- chambered burial cairn ---------- */
  var CF = -7;              /* chamber floor rel */
  var PORTAL_Z = -11;       /* portal plane */
  function passageFloor(z) {
    if (z <= -10) return 0;
    if (z >= -3) return CF;
    return -(z + 10) + 0; /* z -9 -> -1 ... z -3 -> -7 */
  }
  function moundTop(x, z) {
    /* crisp stepped cairn: broad dry-stone terraces rising to a turf-crowned summit */
    var r = Math.hypot(x, z);
    if (r > 11.3) return -1;
    if (r > 10.0) return 1;
    if (r > 8.6) return 3;
    if (r > 7.0) return 5;
    if (r > 5.2) return 7;
    if (r > 3.2) return 8;
    return 9;
  }
  function buildCairn() {
    var x, z, y;
    /* mound body */
    for (x = -13; x <= 13; x++) for (z = -13; z <= 13; z++) {
      var top = moundTop(x, z);
      if (top < 0) continue;
      var r = Math.hypot(x, z);
      for (y = -1; y <= top; y++) {
        var b;
        if (y === top) {
          if (top >= 7) b = turfMix(x, z, 41);
          else if (top >= 5) b = hsh(x, z, 52) > 0.7 ? turfMix(x, z, 42) : dryMix(x, y, z, 23);
          else b = hsh(x, z, 53) > 0.86 ? MOSSB : dryMix(x, y, z, 24);
        } else if (y === top - 1 && top <= 5 && top >= 3) {
          b = h3(x, y, z, 26) > 0.5 ? COBBLE : STONE; /* exposed terrace riser courses */
        } else b = dryMix(x, y, z, 25);
        P(x, y, z, b, 'cairn');
      }
    }
    /* kerb ring of upright dry-stone slabs around the mound foot, gap at the northern portal */
    for (var k = 0; k < 72; k++) {
      var an = k / 72 * Math.PI * 2;
      var kx = Math.round(Math.cos(an) * 11.6), kz = Math.round(Math.sin(an) * 11.6);
      if (kz < -8 && Math.abs(kx) <= 3) continue;
      if (Math.hypot(kx, kz) < 10.9) continue;
      if (hasP(kx, 1, kz) && KIND.get(lk(kx, 1, kz)) === 'cairn' && moundTop(kx, kz) >= 1) continue;
      var kh = hsh(kx, kz, 26) > 0.7 ? 2 : 1;
      for (y = -1; y <= kh; y++) P(kx, y, kz, y === kh ? (hsh(kx, kz, 27) > 0.5 ? MOSSB : MOSS) : dryMix(kx, y, kz, 28), 'kerb');
      COUNTS.kerb++;
    }
    /* turf crown stones: small summit cairn of stacked blocks */
    P(0, 10, 0, MOSSB, 'cairn'); P(1, 10, 0, HEATH, 'cairn'); P(0, 10, 1, MOSS, 'cairn'); P(-1, 10, 0, GRASS, 'cairn'); P(0, 10, -1, HEATH, 'cairn');
    P(0, 11, 0, HEATH, 'cairn');

    /* forecourt in front of the portal */
    for (z = -17; z <= -12; z++) for (x = -3; x <= 3; x++) {
      if (Math.abs(x) === 3 && hsh(x, z, 29) > 0.6) continue;
      var fbv = hsh(x, z, 30);
      P(x, 0, z, fbv > 0.75 ? MOSS : (fbv > 0.45 ? SLATE : (fbv > 0.2 ? COBBLE : DARKC)), 'forecourt');
      for (y = 1; y <= 4; y++) if (hasP(x, y, z) && KIND.get(lk(x, y, z)) !== 'kerb') AIR(x, y, z, 'forecourt_air');
    }

    /* stepped passage grave: from the portal down to the chamber */
    for (z = -10; z <= -3; z++) {
      var f = passageFloor(z);
      for (x = -1; x <= 1; x++) {
        for (y = f - 2; y < f; y++) P(x, y, z, dryMix(x, y, z, 31), 'passage_base');
        P(x, f, z, hsh(x, z, 32) > 0.7 ? MOSS : (hsh(x, z, 33) > 0.5 ? MOSSY : (hsh(x, z, 34) > 0.5 ? SLATE : COBBLE)), 'passage_floor');
        for (y = f + 1; y <= f + 3; y++) AIR(x, y, z, 'passage');
        P(x, f + 4, z, hsh(x, z, 35) > 0.5 ? SLATE : DARKC, 'passage_roof');
      }
      for (var sd = -1; sd <= 1; sd += 2) {
        for (y = f - 1; y <= f + 4; y++) P(sd * 2, y, z, y === f + 1 && hsh(sd, z, 36) > 0.8 ? MOSSB : dryMix(sd * 2, y, z, 37), 'passage_wall');
      }
    }
    /* passage side slabs: tall orthostats lining the passage, visible as wall courses */

    /* corbelled-vault burial chamber */
    for (x = -8; x <= 8; x++) for (z = -6; z <= 8; z++) {
      var ex = x / 5.6, ez = (z - 1) / 4.8;
      var ee = ex * ex + ez * ez;
      var ex2 = x / 7.4, ez2 = (z - 1) / 6.6;
      var shell = ex2 * ex2 + ez2 * ez2;
      if (shell > 1) continue;
      if (ee <= 1) {
        for (y = CF - 3; y < CF; y++) P(x, y, z, dryMix(x, y, z, 38), 'chamber_base');
        P(x, CF, z, hsh(x, z, 39) > 0.72 ? MOSS : (hsh(x, z, 40) > 0.5 ? SLATE : (hsh(x, z, 54) > 0.5 ? DARKC : MOSSY)), 'chamber_floor');
        var vault = 4 + Math.round(3 * Math.sqrt(Math.max(0, 1 - ee))); /* air height above floor: 4..7 */
        for (y = CF + 1; y <= CF + vault; y++) AIR(x, y, z, 'chamber');
        for (y = CF + vault + 1; y <= CF + vault + 2; y++) P(x, y, z, hsh(x, y, z, 55) > 0.5 ? SLATE : dryMix(x, y, z, 56), 'chamber_roof');
      } else {
        for (y = CF - 2; y <= CF + 8; y++) {
        var wb = ((y - CF) % 3 === 0) ? (h3(x, y, z, 57) > 0.5 ? SLATE : DARKC) : (h3(x, y, z, 58) > 0.78 ? MOSSB : (h3(x, y, z, 59) > 0.45 ? MOSSY : COBBLE));
        P(x, y, z, wb, 'chamber_wall');
      }
      }
    }
    /* re-open the passage into the chamber (the chamber shell may have plugged it) */
    for (z = -5; z <= -3; z++) {
      var f2 = passageFloor(z);
      for (x = -1; x <= 1; x++) {
        P(x, f2, z, hsh(x, z, 32) > 0.6 ? MOSS : MOSSY, 'passage_floor');
        for (y = f2 + 1; y <= f2 + 3; y++) AIR(x, y, z, 'passage');
      }
    }
    /* chamber mouth: keep passage height where it meets the chamber */
    for (x = -1; x <= 1; x++) { for (y = CF + 1; y <= CF + 4; y++) AIR(x, y, -3, 'passage'); }

    /* side stone niches / alcoves in the east & west chamber walls */
    [[-1, 1], [1, 1]].forEach(function (n) {
      var sx = n[0];
      for (var nx = 6; nx <= 6; nx++) for (var nz = 0; nz <= 2; nz++) {
        var wx = sx * nx;
        P(wx, CF, nz, SLATE, 'niche_floor');
        for (y = CF + 1; y <= CF + 3; y++) AIR(wx, y, nz, 'niche');
        P(wx, CF + 4, nz, SLATE, 'niche_roof');
        P(sx * 7, CF, nz, dryMix(sx * 7, CF, nz, 58), 'niche_wall');
        for (y = CF + 1; y <= CF + 3; y++) P(sx * 7, y, nz, dryMix(sx * 7, y, nz, 58), 'niche_wall');
      }
      /* niche shelf with grave goods stones: carved dark stone & a small crystal */
      P(sx * 6, CF + 1, 0, DARKB, 'niche_shelf');
      P(sx * 6, CF + 1, 2, DARKB, 'niche_shelf');
      P(sx * 6, CF + 2, 0, DARK, 'niche_urn');
      P(sx * 6, CF + 2, 2, CRYS, 'niche_crystal');
      /* niche side jambs */
      for (y = CF + 1; y <= CF + 3; y++) { P(sx * 5, y, -1, MOSSY, 'niche_jamb'); P(sx * 5, y, 3, MOSSY, 'niche_jamb'); }
    });
    /* north & south end niches */
    for (x = -1; x <= 1; x++) {
      P(x, CF, 6, SLATE, 'niche_floor');
      for (y = CF + 1; y <= CF + 3; y++) AIR(x, y, 6, 'niche');
      P(x, CF + 4, 6, SLATE, 'niche_roof');
      for (y = CF + 1; y <= CF + 3; y++) P(x, y, 7, dryMix(x, y, 7, 59), 'niche_wall');
    }
    P(0, CF + 1, 6, DARKB, 'niche_shelf'); P(0, CF + 2, 6, GOLD, 'niche_gold');

    /* carved standing pillars inside the chamber */
    [[-3, -1], [3, -1], [-3, 3], [3, 3]].forEach(function (p, idx) {
      for (y = CF + 1; y <= CF + 5; y++) {
        var pb = (y === CF + 1 || y === CF + 5) ? MOSSY : megalithMix(p[0], y, p[1], 60 + idx);
        P(p[0], y, p[1], pb, 'pillar');
      }
      P(p[0], CF + 3, p[1] + (p[1] < 1 ? 0 : 0), (idx % 2) ? DARK : SLATE, 'pillar_rune');
      /* carved rune on the pillar face toward the altar */
      var fx = p[0] + (p[0] > 0 ? -1 : 1);
      P(fx, CF + 3, p[1], idx % 2 ? ECHO : DARK, 'pillar_rune');
    });

    /* central glowing ancient altar */
    for (x = -2; x <= 2; x++) for (z = -1; z <= 3; z++) {
      if (Math.abs(x) === 2 && (z === -1 || z === 3)) continue;
      var rim = Math.abs(x) === 2 || z === -1 || z === 3;
      P(x, CF + 1, z, rim ? MOSSY : SLATE, 'altar_dais');
    }
    for (x = -1; x <= 1; x++) for (z = 0; z <= 2; z++) {
      P(x, CF + 2, z, (Math.abs(x) === 1 || z !== 1) ? DARKB : DARK, 'altar');
    }
    /* altar top slab with glowing inlay: glowrock core, gold cross, cyan crystal corners */
    for (x = -1; x <= 1; x++) for (z = 0; z <= 2; z++) P(x, CF + 3, z, SLATE, 'altar_top');
    P(0, CF + 3, 1, GLOW, 'altar_glow');
    P(-1, CF + 3, 1, GOLD, 'altar_glow'); P(1, CF + 3, 1, GOLD, 'altar_glow');
    P(0, CF + 3, 0, GOLD, 'altar_glow'); P(0, CF + 3, 2, GOLD, 'altar_glow');
    P(-1, CF + 3, 0, CRYS, 'altar_glow'); P(1, CF + 3, 0, CRYS, 'altar_glow');
    P(-1, CF + 3, 2, CRYS, 'altar_glow'); P(1, CF + 3, 2, CRYS, 'altar_glow');
    /* glowing crystal crown hovering? no: standing crystal set on the altar, supported */
    P(0, CF + 4, 1, CRYS, 'altar_glow');
    P(0, CF + 2, 1, GLOW, 'altar_core');
    /* glowrock set into the dais rim */
    P(-2, CF + 1, 1, GLOW, 'altar_glow'); P(2, CF + 1, 1, GLOW, 'altar_glow');
    P(0, CF + 1, -1, CRYS, 'altar_glow'); P(0, CF + 1, 3, CRYS, 'altar_glow');

    /* megalithic portal doorway: two massive orthostat jambs + heavy mossy capstone lintel */
    for (var js = -1; js <= 1; js += 2) {
      for (var jx = 2; jx <= 3; jx++) for (var jz = -12; jz <= -11; jz++) {
        for (y = -3; y <= 6; y++) {
          var jb = y < 0 ? COBBLE : megalithMix(js * jx, y, jz, 70 + js);
          if (y > 0 && h3(js * jx, y, jz, 71) > 0.88) jb = MOSSB;
          P(js * jx, y, jz, jb, 'portal_jamb');
        }
        P(js * jx, 7, jz, mossTop(js * jx, jz, 72), 'portal_jamb');
      }
      /* rune on the jamb front face */
      P(js * 2, 3, -12, DARK, 'rune'); P(js * 2, 4, -12, SLATE, 'rune');
    }
    /* lintel: heavy capstone spanning the jambs, two courses, mossy crown */
    for (x = -3; x <= 3; x++) for (z = -12; z <= -11; z++) {
      P(x, 4, z, Math.abs(x) === 3 ? MOSSY : (hsh(x, z, 73) > 0.5 ? SLATE : DARKC), 'portal_lintel');
      P(x, 5, z, hsh(x, z, 74) > 0.5 ? MOSSY : COBBLE, 'portal_lintel');
    }
    for (x = -2; x <= 2; x++) P(x, 6, -12, hsh(x, 1, 75) > 0.5 ? MOSSB : MOSS, 'portal_lintel');
    P(0, 4, -12, DARK, 'rune');
    /* portal opening: 3 wide, headroom from floor 0 */
    for (x = -1; x <= 1; x++) for (z = -12; z <= -11; z++) {
      P(x, 0, z, hsh(x, z, 76) > 0.5 ? MOSSY : SLATE, 'portal_floor');
      for (y = 1; y <= 3; y++) AIR(x, y, z, 'portal');
    }
    /* keep lintel above opening */
    for (x = -1; x <= 1; x++) for (z = -12; z <= -11; z++) { P(x, 4, z, Math.abs(x) === 0 && z === -12 ? DARK : (hsh(x, z, 73) > 0.5 ? SLATE : DARKC), 'portal_lintel'); P(x, 5, z, hsh(x, z, 74) > 0.5 ? MOSSY : COBBLE, 'portal_lintel'); }
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map();
    resetCounts();
    buildHenge();
    buildAvenue();
    buildRing();
    buildCairn();
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, FY = 44;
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
      for (var rr = 8; rr <= 26; rr += 6) vals.push(naturalTop(Math.round(CX + Math.cos(an) * rr), Math.round(CZ + Math.sin(an) * rr)));
    }
    vals.sort(function (p, q) { return p - q; });
    var m = vals[Math.floor(vals.length / 2)];
    return clamp(m, 14, H - 24);
  }

  var ROADSKIP = 0;
  var FLAT_R = 34, BLEND = 8;
  function inFoot(lx, lz) {
    var r = Math.hypot(lx, lz);
    if (r <= FLAT_R + BLEND) return true;
    if (lz < 0 && Math.abs(lx) <= 12 && lz >= -56 - BLEND) return true;
    return false;
  }
  function flatDist(lx, lz) {
    /* distance outside the flat ceremonial plateau */
    var r = Math.hypot(lx, lz);
    var d = r - FLAT_R;
    if (lz < 0 && Math.abs(lx) <= 12) d = Math.min(d, Math.max(Math.abs(lx) - 12, -56 - lz, 0) + (r > FLAT_R ? 0 : 0));
    if (lz < 0 && Math.abs(lx) <= 12 && lz >= -56) d = Math.min(d, 0);
    return d;
  }

  function connectPlan() {
    var solid = new Map();
    PLAN.forEach(function (b, k) { if (b) solid.set(k, b); });
    var conn = new Set(), q = [];
    solid.forEach(function (b, k) { if (+k.split(',')[1] <= 0) { conn.add(k); q.push(k); } });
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
        var p2 = loose[j].split(','), x2 = +p2[0], y2 = +p2[1], z2 = +p2[2];
        for (var yy = y2 - 1; yy >= -8; yy--) {
          var dk = x2 + ',' + yy + ',' + z2;
          if (solid.has(dk) && PLAN.get(dk) === 0) break;
          if (conn.has(dk) || yy <= 0) { if (!solid.has(dk) && yy <= 0) { P(x2, yy, z2, solid.get(loose[j]), 'support'); solid.set(dk, solid.get(loose[j])); fixed++; } break; }
          if (!solid.has(dk)) { P(x2, yy, z2, solid.get(loose[j]), 'support'); solid.set(dk, solid.get(loose[j])); fixed++; }
        }
      }
      conn = new Set(); q = [];
      solid.forEach(function (b, k) { if (+k.split(',')[1] <= 0) { conn.add(k); q.push(k); } });
      flood();
    }
    U.connectors = fixed;
  }

  function place() {
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    FY = medianGround();
    buildPlan();
    connectPlan();
    var SKY = H - 2;
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); var ck = p[0] + ',' + p[2]; (cols[ck] = cols[ck] || []).push([+p[1], b, KIND.get(k) || '']); });
    var blockCount = 0, maxTop = FY;
    var R = FLAT_R + BLEND + 1;
    for (var lx = -R; lx <= R; lx++) for (var lz = -58 - BLEND; lz <= R; lz++) {
      if (!inFoot(lx, lz)) continue;
      var wx = CX + lx, wz = CZ + lz;
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = naturalTop(wx, wz);
      var natRel = nat - FY;
      var dOut = flatDist(lx, lz);
      var list = cols[lx + ',' + lz] || [];
      if (dOut > 0) {
        /* outer blend: terrace natural ground toward the plateau, step <= 1 per block */
        var t = clamp(dOut / BLEND, 0, 1);
        var tgt = Math.round(natRel * t);
        var surfY0 = FY + tgt;
        if (nat > surfY0) {
          for (var yc = surfY0 + 1; yc <= Math.min(SKY, nat + 20); yc++) { var ob = getv(wx, yc, wz); if (ob && !isPlaced(wx, yc, wz)) put(wx, yc, wz, 0); }
        } else if (nat < surfY0) {
          for (var yf = Math.max(1, nat); yf < surfY0; yf++) put(wx, yf, wz, yf >= surfY0 - 3 ? DIRT : STONE);
          put(wx, surfY0, wz, moorFloor(lx, lz));
        }
        continue;
      }
      /* flat plateau: surface rel 0, unless ditch (-1) */
      var isDitch = false, isBank = false;
      for (var i = 0; i < list.length; i++) { if (list[i][2] === 'ditch') isDitch = true; if (list[i][2] === 'bank') isBank = true; }
      var surfRel = isDitch ? -1 : 0;
      var planAt = {};
      for (var j = 0; j < list.length; j++) planAt[list[j][0]] = list[j];
      var surfY = FY + surfRel;
      var bottom = Math.max(1, Math.min(surfY, nat, FY - 11) - 1);
      for (var y = bottom; y < surfY; y++) {
        var rel = y - FY;
        if (planAt[rel] !== undefined) { put(wx, y, wz, planAt[rel][1]); if (planAt[rel][1]) blockCount++; }
        else put(wx, y, wz, y >= surfY - 3 ? DIRT : STONE);
      }
      /* deep planned blocks below bottom (roots) */
      for (var dgi = 0; dgi < list.length; dgi++) {
        var gy = FY + list[dgi][0];
        if (list[dgi][0] < surfRel && gy < bottom && gy >= 1) put(wx, gy, wz, list[dgi][1]);
      }
      /* surface */
      if (planAt[surfRel] !== undefined) put(wx, surfY, wz, planAt[surfRel][1]);
      else put(wx, surfY, wz, moorFloor(lx, lz));
      /* above surface */
      var topPlan = surfY;
      var written = {};
      for (var ai = 0; ai < list.length; ai++) {
        if (list[ai][0] <= surfRel) continue;
        var yy = FY + list[ai][0];
        if (yy > H - 2) continue;
        if (yy > 88) continue;
        put(wx, yy, wz, list[ai][1]);
        written[yy] = 1;
        if (list[ai][1]) { blockCount++; if (yy > topPlan) topPlan = yy; }
      }
      var clearTo = Math.min(SKY, Math.max(topPlan, nat) + 22);
      for (var yk = surfY + 1; yk <= clearTo; yk++) {
        if (written[yk]) continue;
        var ob2 = getv(wx, yk, wz);
        if (ob2 && !isPlaced(wx, yk, wz)) put(wx, yk, wz, 0);
      }
      if (topPlan > maxTop) maxTop = topPlan;
    }
    U.blockCount = blockCount;
    U.roadCellsSkipped = ROADSKIP;
    U.floorY = FY; U.groundY = FY; U.topY = maxTop;
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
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
    if (!SITE) return;
    var pts = [];
    function add(kind, lx, rel, lz) { pts.push({ kind: kind, x: CX + lx, y: FY + rel, z: CZ + lz }); }
    add('approach', 0, 1, -54);
    add('avenue', 0, 1, -40);
    add('avenue_mouth', 0, 1, -24);
    add('ring', 0, 1, -17);
    add('portal', 0, 1, -13);
    add('passage', 0, passageFloor(-7) + 1, -7);
    add('chamber', 0, CF + 1, -2);
    add('altar', 0, CF + 1, -1);
    add('cairn_side', 14, 1, 0);
    add('south', 0, 1, 24);
    U.points = pts;
  }

  function countKinds() {
    var cairn = 0, chamber = 0, glow = 0, niche = 0, pillar = 0;
    KIND.forEach(function (kind, k) {
      var b = PLAN.get(k);
      if (!b) return;
      if (kind === 'cairn' || kind === 'kerb' || kind === 'portal_jamb' || kind === 'portal_lintel') cairn++;
      if (kind.indexOf('chamber') === 0 || kind.indexOf('passage') === 0 || kind.indexOf('niche') === 0 || kind === 'pillar' || kind === 'pillar_rune' || kind.indexOf('altar') === 0) chamber++;
      if (kind === 'altar_glow' || kind === 'altar_core') glow++;
      if (kind.indexOf('niche') === 0) niche++;
      if (kind === 'pillar') pillar++;
    });
    U.monoliths = COUNTS.ring + COUNTS.avenue;
    U.ringMonoliths = COUNTS.ring; U.avenueStones = COUNTS.avenue;
    U.cairnBlocks = cairn; U.chamberBlocks = chamber; U.altarGlowBlocks = glow;
    U.runeBlocks = COUNTS.runes; U.ditchCells = COUNTS.ditch; U.bankCells = COUNTS.bank; U.kerbBlocks = COUNTS.kerb;
    U.nicheBlocks = niche; U.pillarBlocks = pillar;
  }

  var SITE = null, seenWorld = null;
  function locate() {
    palette();
    SITE = chooseSite();
    CX = SITE[0]; CZ = SITE[1];
    U.site = [CX, CZ]; U.center = [CX, CZ];
    U.siteReady = 1;
    FY = medianGround();
    recordPoints();
  }

  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    palette();
    place();
    countKinds();
    recordPoints();
    U.built = 1; U.stamped = 1; U.runs++;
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
    o.drawCalls = 0; o.lights = 0;
    o.journal = ORIG.size;
    return o;
  };
  function standY(x, z, hint) {
    var ty = hint;
    for (var yy = Math.min(H - 3, hint + 8); yy >= Math.max(1, hint - 10); yy--) {
      if (getv(x, yy, z) && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
    }
    return ty;
  }
  U.teleportTo = function (where) {
    try {
      if (!ready()) return false;
      if (seenWorld !== world) { seenWorld = world; U.built = 0; U.stamped = 0; U.siteReady = 0; }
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
    U.built = 0; U.stamped = 0;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    seenWorld = null; U.built = 0; U.stamped = 0;
    tick();
  };
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b, KIND.get(k) || '']); }); return out; };
  U.tick = tick;

  try { setTimeout(tick, 2500); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
