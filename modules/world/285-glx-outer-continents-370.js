
/* GLX-OUTER-CONTINENTS-370: lush outer continents inside the Firmament Ice Wall.
   Crisp 1-block stepped concentric terraced emerald hills, winding emerald valley rivers
   with mossy / cobble / gravel banks and shallow stone fords, and Snowdonia-style
   switchback mountain trails (2-3 blocks wide, max 1-block steps) with slate cairns.
   Inland dry / sandy ground in the sculpted zones becomes emerald highland turf;
   coastal shingle stays only at the shorelines.
   Pure native-block craftsmanship: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noOuterContinents370=1, window.__noOuterContinents370, localStorage.glen_nooutercontinents370 === '1'. */
(function glxOuterContinents370(WIN) {
  'use strict';
  if (!WIN || WIN.__outerContinents370) return;

  var U = WIN.__outerContinents370 = {
    ver: 'outer-continents-370-2', enabled: 1, built: 0, runs: 0, ticks: 0, alreadyApplied: 0,
    markerWritten: 0, mapMode: '', hubs: 0, terracedHills: 0, terraceCells: 0, rivers: 0, riverCells: 0,
    fords: 0, trails: 0, trailCells: 0, cairns: 0, maxTrailStep: 0, turfConverted: 0, desertLeft: 0,
    blocksModified: 0, outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0,
    minSpawnDist: null, minCastleClearance: null, minSettlementDist: null, maxRadius: 0, iceInnerRadius: null,
    iceWallEdits: 0, oceanEdits: 0, coreEdits: 0, skippedColumns: 0, hubCenters: [], points: [],
    liveDisabled: 0, err: null, ms: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noOuterContinents370) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noOuterContinents370=1/.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_nooutercontinents370') === '1') return true; } catch (_) {}
    return false;
  }

  function G(name) { try { return WIN[name]; } catch (_) { return undefined; } }
  function gv(name) {
    /* indirect eval reads the game's global lexical bindings (let/const/var) */
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    return G(name);
  }

  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  var W = 864, H = 90, D = 864, SEA = 31, T = null, world = null;
  function sync() {
    W = gv('W') || 864; H = gv('H') || 90; D = gv('D') || 864; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 31;
  }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    try { if (typeof getB === 'function') return getB(x, y, z) || 0; } catch (_) {}
    return 0;
  }

  var NAT = {}, PLANTB = {}, TREEB = {}, DRY = {};
  var GRASS = 1, DIRT = 2, STONE = 3, HEATHER = 4, WATER = 5, SAND = 6, COBBLE = 12, GRAVEL = 202, SLATE = 152, MOSS = 144, MARK = 152;
  function buildSets() {
    NAT = {}; PLANTB = {}; TREEB = {}; DRY = {};
    GRASS = T.GRASS !== undefined ? T.GRASS : 1;
    DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    STONE = T.STONE !== undefined ? T.STONE : 3;
    HEATHER = T.HEATHER !== undefined ? T.HEATHER : 4;
    WATER = T.WATER !== undefined ? T.WATER : 5;
    SAND = T.SAND !== undefined ? T.SAND : 6;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    GRAVEL = T.GRAVEL !== undefined ? T.GRAVEL : 202;
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    MOSS = T.MOSS !== undefined ? T.MOSS : 144;
    MARK = SLATE;
    [GRASS, DIRT, STONE, HEATHER, WATER, SAND, T.PEAT, COBBLE, T.MOSSYBRICK, T.MUD, T.SANDSTONE, T.RSAND,
      T.DEEPSLATE, GRAVEL, T.SNOW, T.PACKSNOW, SLATE, T.PODZOL, MOSS, T.MOSSBLK, T.COALORE, T.IRONORE,
      T.COPPERORE, T.GOLDORE, 142, 144, 202, 238, 239, 134].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, 238, 239, 134].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) { TREEB[i] = 1; NAT[i] = 1; } } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) { TREEB[j] = 1; NAT[j] = 1; } } catch (_) {}
    [T.LOG, T.LEAVES, T.ROTLOG, T.ROTLEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    [SAND, T.SANDSTONE, T.RSAND, 150].forEach(function (b) { if (b !== undefined) DRY[b] = 1; });
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; return typeof placedSet !== 'undefined' && placedSet && placedSet.has(ID(x, y, z)); } catch (_) { return false; }
  }

  var modified = 0, outsideN = 0, TOUCH = {};
  function put(x, y, z, v) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 1 || y >= H - 3) return false;
    if (isPlaced(x, y, z)) return false;
    var o = getv(x, y, z);
    if (o === v) return false;
    if (inStored(x, z)) {
      if (!world) return false;
      world[ID(x, y, z)] = v;
      try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
    } else {
      var ok = false;
      try {
        var e = WIN.__c320;
        if (e && e.edits) { if (e.edits.get(x + ',' + y + ',' + z) !== v) { e.edits.set(x + ',' + y + ',' + z, v); e.dirty = 1; } ok = true; }
      } catch (_) {}
      try { if (typeof setB === 'function') { setB(x, y, z, v); ok = true; } } catch (_) {}
      try {
        var e2 = WIN.__c320;
        if (e2 && e2.edits && e2.edits.get(x + ',' + y + ',' + z) !== v) { e2.edits.set(x + ',' + y + ',' + z, v); e2.dirty = 1; ok = true; }
      } catch (_) {}
      if (!ok) return false;
      outsideN++;
    }
    modified++;
    TOUCH[Math.floor(x / 26) + ',' + Math.floor(z / 26)] = 1;
    return true;
  }

  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }

  /* ---------- world mode ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.scale === 'function') { var s0 = dm.scale(); if (s0 > 0) return s0; } } catch (_) {}
    return ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2;
  }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale(); return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function iceIn() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.radii === 'function') { var r = dm.radii(); if (r && isFinite(r.iceIn)) return r.iceIn; } } catch (_) {}
    return 2140 * discScale();
  }
  function regionAt(x, z) {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return dm.regionAt(x, z) || ''; } catch (_) {}
    return '';
  }

  /* outer continent ellipses from glx-disc-map-364 outerLand(): [cx, cz, rx, rz] in disc-local units */
  var OUTER = [
    [-40, -1580, 340, 200], [-1580, 180, 360, 280], [1560, -260, 320, 380], [180, 1620, 400, 240],
    [1280, 1080, 280, 240], [-1280, -1080, 260, 220], [1180, -1180, 240, 200], [-1100, 1200, 280, 220]
  ];
  var HUBNAME = ['north_outer', 'west_outer', 'east_outer', 'south_outer', 'southeast_outer', 'northwest_outer', 'northeast_outer', 'southwest_outer'];

  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || gv('g9castles') || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2]]); }
    } catch (_) {}
    try {
      var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null;
      if (bc && bc.length >= 3) out.push([+bc[1], +bc[2]]);
    } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { var sp = (typeof g9spawn !== 'undefined' && g9spawn) || gv('g9spawn'); if (sp && sp.length >= 3) return [sp[0], sp[2]]; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    return null;
  }
  function settlements() {
    var out = [];
    try {
      var fs = WIN.__firmamentSettlements365;
      if (fs && typeof fs.stats === 'function') {
        var st = fs.stats(), pts = st && st.points;
        if (pts && pts.length) for (var i = 0; i < pts.length; i++) { var p = pts[i]; if (!p) continue;
          if (typeof p.length === 'number') { if (p.length >= 3) out.push([+p[1], +p[2]]); else if (p.length === 2) out.push([+p[0], +p[1]]); }
          else if (isFinite(p.x) && isFinite(p.z)) out.push([+p.x, +p.z]); }
      }
    } catch (_) {}
    return out;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }

  var CS = [], SP = null, ST = [], CTR = [0, 0], SC = 1, ICE = 2140, DISC = false;
  function ck(x, z) { return x + ',' + z; }

  function colTop(x, z) {
    for (var y = Math.min(H - 2, SEA + 48); y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || b === WATER || PLANTB[b] || TREEB[b]) continue;
      return y;
    }
    return -1;
  }
  function colBlocked(x, z) {
    for (var y = Math.min(H - 2, SEA + 56); y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b) continue;
      if (!NAT[b] && !PLANTB[b] && !TREEB[b]) return true;
      if (isPlaced(x, y, z)) return true;
    }
    return false;
  }
  function clearOK(x, z) {
    if (SP && Math.hypot(x - SP[0], z - SP[1]) < 40) return false;
    for (var i = 0; i < CS.length; i++) if (Math.hypot(x - CS[i][0], z - CS[i][1]) < 24) return false;
    for (var j = 0; j < ST.length; j++) if (Math.hypot(x - ST[j][0], z - ST[j][1]) < 14) return false;
    return true;
  }
  function zoneOK(x, z) {
    if (DISC) {
      var rr = Math.hypot(x - CTR[0], z - CTR[1]);
      if (rr >= ICE - 10 * SC) return false;
      var reg = regionAt(x, z);
      if (reg !== 'outer_continent') return false;
    } else {
      if (x < 2 || z < 2 || x >= W - 2 || z >= D - 2) return false;
    }
    if (!clearOK(x, z)) return false;
    if (onRoad(x, z)) return false;
    return true;
  }

  /* ---------- plan ---------- */
  var PLAN = {};      /* key -> {x, z, y, kind, top} kind: turf, hill, river, bank, ford, trail, cairn */
  var TRAIL = {}, RIVER = {}, HUBS = [];
  var ORDER = [];


  /* Live disc radii. v1.2.365: iceIn 2140. An enlarged Firmament (iceIn ~4708) scales the
     outer ring; hub placement follows the live iceIn and snaps onto outer_continent land. */
  var BASE_ICE_IN = 2140;
  function radiiScale() {
    var k = ICE / (BASE_ICE_IN * SC);
    if (!isFinite(k) || k <= 0) k = 1;
    return k;
  }
  function landAt(x, z) {
    if (regionAt(x, z) !== 'outer_continent') return false;
    return Math.hypot(x - CTR[0], z - CTR[1]) < ICE - 16 * SC;
  }
  function snapToLand(x, z, maxR) {
    if (landAt(x, z)) return [x, z];
    for (var r = 6; r <= maxR; r += 6) {
      var n = Math.max(8, Math.round(r * 0.9));
      for (var a = 0; a < n; a++) {
        var an = a / n * Math.PI * 2;
        var px = Math.round(x + Math.cos(an) * r), pz = Math.round(z + Math.sin(an) * r);
        if (landAt(px, pz)) return [px, pz];
      }
    }
    return null;
  }
  function placeHub(o) {
    var k = radiiScale();
    var bx = Math.round(CTR[0] + o[0] * SC), bz = Math.round(CTR[1] + o[1] * SC);
    var sx = Math.round(CTR[0] + o[0] * SC * k), sz = Math.round(CTR[1] + o[1] * SC * k);
    var cands = Math.abs(k - 1) < 0.02 ? [[bx, bz, 'base']] : [[sx, sz, 'scaled'], [bx, bz, 'base']];
    for (var i = 0; i < cands.length; i++) {
      if (landAt(cands[i][0], cands[i][1])) return cands[i];
    }
    for (var j = 0; j < cands.length; j++) {
      var sn = snapToLand(cands[j][0], cands[j][1], Math.round(Math.max(o[2], o[3]) * SC * Math.max(1, k)));
      if (sn) return [sn[0], sn[1], cands[j][2] + '_snap'];
    }
    return cands[0];
  }

  function hubsList() {
    var out = [];
    if (DISC) {
      /* 6 showcase valleys spread around the outer ring (north, west, east, south, south-east, north-west) */
      var pick = [0, 1, 2, 3, 4, 5];
      for (var pi = 0; pi < pick.length; pi++) {
        var i = pick[pi];
        var o = OUTER[i];
        var c = placeHub(o);
        out.push({ name: HUBNAME[i], lx: o[0], lz: o[1], rx: o[2], rz: o[3], x: c[0], z: c[1], place: c[2] });
      }
      U.mapMode = 'disc';
    } else {
      /* fallback stored world: small showcase valleys in the four corners, core stays clear */
      var m = Math.round(Math.min(W, D) * 0.17);
      var cs = [[m, m], [W - 1 - m, m], [m, D - 1 - m], [W - 1 - m, D - 1 - m]];
      for (var k = 0; k < cs.length; k++) out.push({ name: 'corner_' + k, lx: 0, lz: 0, rx: 70, rz: 70, x: cs[k][0], z: cs[k][1], small: 1 });
      U.mapMode = 'fallback';
    }
    return out;
  }

  function setPlan(x, z, y, kind, top, pri) {
    var k = ck(x, z), p = PLAN[k];
    if (p && p.pri > pri) return;
    if (!p) { p = PLAN[k] = { x: x, z: z }; ORDER.push(k); }
    p.y = y; p.kind = kind; p.top = top; p.pri = pri;
  }

  function medianTop(hx, hz, rad) {
    var vals = [];
    for (var a = 0; a < 24; a++) {
      var an = a / 24 * Math.PI * 2;
      for (var rr = rad * 0.55; rr <= rad; rr += rad * 0.2) {
        var x = Math.round(hx + Math.cos(an) * rr), z = Math.round(hz + Math.sin(an) * rr);
        if (!zoneOK(x, z)) continue;
        var t = colTop(x, z);
        if (t > SEA) vals.push(t);
      }
    }
    if (!vals.length) return SEA + 5;
    vals.sort(function (a, b) { return a - b; });
    return vals[Math.floor(vals.length / 2)];
  }

  function turfTop(x, z, hill) {
    var n = hsh(x, z, 3);
    if (hill && n > 0.93) return HEATHER;
    if (n > 0.965) return MOSS;
    if (n > 0.945) return HEATHER;
    return GRASS;
  }

  function planHub(hb, idx) {
    var s = DISC ? SC : 1;
    var size = Math.min(hb.rx, hb.rz);
    var R = 44 * (DISC ? s : 1);
    if (hb.small) R = Math.max(24, Math.min(40, Math.min(W, D) * 0.11));
    var hx = hb.x, hz = hb.z;
    /* frame: u points outward from the disc centre (toward the coast side), v across */
    var ux, uz;
    if (DISC) { var dl = Math.hypot(hx - CTR[0], hz - CTR[1]) || 1; ux = (hx - CTR[0]) / dl; uz = (hz - CTR[1]) / dl; }
    else { ux = hx < W / 2 ? -0.7071 : 0.7071; uz = hz < D / 2 ? -0.7071 : 0.7071; }
    var vx = -uz, vz = ux;
    var base = medianTop(hx, hz, R);
    base = Math.max(SEA + 3, Math.min(base, H - 22));
    var rings = 8;
    var hillR = R * 0.40;
    var hills = [
      { x: hx - ux * R * 0.50 - vx * R * 0.05, z: hz - uz * R * 0.50 - vz * R * 0.05, r: hillR, rings: 8 },
      { x: hx + ux * R * 0.52 + vx * R * 0.22, z: hz + uz * R * 0.52 + vz * R * 0.22, r: hillR * 0.82, rings: 6 }
    ];
    var hub = { name: hb.name, x: hx, z: hz, R: R, base: base, ux: ux, uz: uz, vx: vx, vz: vz, hills: hills, idx: idx };
    var x0 = Math.floor(hx - R - 2), x1 = Math.ceil(hx + R + 2), z0 = Math.floor(hz - R - 2), z1 = Math.ceil(hz + R + 2);
    var terr = 0;
    for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) {
      var d = Math.hypot(x - hx, z - hz);
      if (d > R) continue;
      if (!zoneOK(x, z)) { U.skippedColumns++; continue; }
      var lvl = 0, inHill = 0;
      for (var h = 0; h < hills.length; h++) {
        var hh = hills[h], dh = Math.hypot(x - hh.x, z - hh.z);
        if (dh > hh.r) continue;
        inHill = 1;
        var band = hh.r / (hh.rings + 1);
        var L = Math.floor((hh.r - dh) / band);
        if (L > hh.rings) L = hh.rings;
        if (L > lvl) lvl = L;
      }
      var y = base + lvl;
      /* outer blend: ease the valley floor back to the untouched ground over the last 10 blocks */
      if (d > R - 10 && lvl === 0) {
        var ot = colTop(x, z);
        if (ot > 0) {
          var t = (R - d) / 10;
          y = Math.round(ot + (base - ot) * t);
        }
      }
      var topB = turfTop(x, z, inHill);
      if (inHill) {
        var bandN = hsh(Math.floor(x / 3), Math.floor(z / 3), 21);
        if (lvl >= 5) topB = bandN > 0.55 ? SLATE : (bandN > 0.25 ? STONE : HEATHER);
        else if (lvl >= 3) topB = bandN > 0.62 ? HEATHER : (bandN > 0.5 ? MOSS : GRASS);
        else if (lvl >= 1) topB = bandN > 0.78 ? HEATHER : (bandN > 0.7 ? MOSS : GRASS);
        /* crisp stone / slate cliff outcrops on the rim of each upper terrace */
        if (lvl >= 3) {
          var rim = false;
          for (var q = 0; q < hills.length && !rim; q++) {
            var hq = hills[q], dq = Math.hypot(x - hq.x, z - hq.z);
            if (dq > hq.r) continue;
            var bq = hq.r / (hq.rings + 1);
            var lq = Math.min(hq.rings, Math.floor((hq.r - dq) / bq));
            if (lq !== lvl) continue;
            var edge = (hq.r - lq * bq) - dq;
            if (edge < 1.15 && hsh(x, z, 22) > 0.38) rim = true;
          }
          if (rim) topB = hsh(x, z, 23) > 0.5 ? SLATE : STONE;
        }
      } else {
        var vb = hsh(Math.floor(x / 4), Math.floor(z / 4), 24);
        if (vb > 0.8) topB = HEATHER; else if (vb > 0.68) topB = MOSS;
      }
      setPlan(x, z, y, inHill ? 'hill' : 'turf', topB, 1);
      if (!inHill && lvl === 0 && d < R - 12 && hsh(x, z, 25) > 0.992) {
        PLAN[ck(x, z)].boulder = 1 + (hsh(x, z, 26) > 0.6 ? 1 : 0);
      }
      if (inHill) terr++;
    }
    hub.terraceCells = terr;
    U.terraceCells += terr;
    U.terracedHills += hills.length;

    /* river: winds along v through the valley between the hills, then bends outward to the coast */
    var riverPts = [];
    var halfLen = R * 0.92;
    var steps = Math.ceil(halfLen * 2);
    for (var i = 0; i <= steps; i++) {
      var tv = -halfLen + (i / steps) * halfLen * 2;
      var bend = tv > R * 0.35 ? (tv - R * 0.35) * 0.55 : 0;
      var wob = Math.sin(tv * 0.075 + idx * 1.7) * R * 0.07 + Math.sin(tv * 0.19 + idx) * R * 0.025;
      var ou = -R * 0.02 + wob + bend;
      riverPts.push([hx + vx * tv + ux * ou, hz + vz * tv + uz * ou, tv]);
    }
    var riverN = 0, fordN = 0, fordCells = [], fordStoneCells = 0;
    var width = 1.6;
    var fordAt = [-R * 0.55, R * 0.05, R * 0.5];
    for (var p = 0; p < riverPts.length; p++) {
      var rp = riverPts[p];
      var isFord = false;
      for (var f = 0; f < fordAt.length; f++) if (Math.abs(rp[2] - fordAt[f]) < 1.2) isFord = true;
      for (var dx = -5; dx <= 5; dx++) for (var dz = -5; dz <= 5; dz++) {
        var cx = Math.round(rp[0]) + dx, cz = Math.round(rp[1]) + dz;
        var dd = Math.hypot(cx + 0 - rp[0], cz - rp[1]);
        if (dd > 4.6) continue;
        if (Math.hypot(cx - hx, cz - hz) > R - 6) continue;
        if (!zoneOK(cx, cz)) continue;
        var k = ck(cx, cz), pl = PLAN[k];
        if (!pl) continue;
        var floorY = base;
        if (dd <= width + 0.35) {
          if (isFord) {
            var stone = ((cx * 3 + cz * 5) % 3) !== 0;
            if (stone) setPlan(cx, cz, floorY, 'ford', hsh(cx, cz, 29) > 0.6 ? MOSS : COBBLE, 4);
            else setPlan(cx, cz, floorY - 1, 'river', WATER, 5);
            fordStoneCells++;
          } else {
            setPlan(cx, cz, floorY - 1, 'river', WATER, 5);
          }
        } else if (dd <= width + 2.4) {
          if (pl.pri >= 4) continue;
          var bt = hsh(cx, cz, 9) > 0.42 ? MOSS : (hsh(cx, cz, 10) > 0.5 ? COBBLE : GRAVEL);
          var by = pl.kind === 'hill' ? pl.y : base;
          setPlan(cx, cz, by, 'bank', bt, 3);
        }
      }
      if (isFord) fordCells.push([Math.round(rp[0]), Math.round(rp[1])]);
    }
    hub.fords = fordCells;

    /* switchback trail: climbs the river-facing flank of the main hill from the nearest ford to the summit overlook */
    var mh = hills[0];
    var trail = [];
    var startF = fordCells.length ? fordCells[0] : [hx, hz];
    var bestFd = 1e9;
    for (var q = 0; q < fordCells.length; q++) { var fd = Math.hypot(fordCells[q][0] - mh.x, fordCells[q][1] - mh.z); if (fd < bestFd) { bestFd = fd; startF = fordCells[q]; } }
    /* approach axis points from the hill centre toward the ford (river side) */
    var ax = startF[0] - mh.x, az = startF[1] - mh.z;
    /* snap the climb axis to the grid so switchback legs are straight block rows */
    if (Math.abs(ax) >= Math.abs(az)) { ax = ax >= 0 ? 1 : -1; az = 0; } else { az = az >= 0 ? 1 : -1; ax = 0; }
    var px = -az, pz = ax;
    var ringsN = mh.rings;
    var spacing = 3.2;
    /* keep every switchback leg on the approach flank: never march past the summit */
    var fitSpacing = (mh.r + 2.5 - 1.0) / Math.max(1, ringsN);
    if (fitSpacing < spacing) spacing = Math.max(2.4, fitSpacing);
    var footA = mh.r + 2.5;
    var legHalf = Math.max(5, mh.r * 0.55);
    function P(a, b, lvl) { return [mh.x + ax * a + px * b, mh.z + az * a + pz * b, lvl]; }
    /* ford position in hill frame */
    var fa = (startF[0] - mh.x) * ax + (startF[1] - mh.z) * az;
    var fb = (startF[0] - mh.x) * px + (startF[1] - mh.z) * pz;
    /* connector: from the ford bank to the start end of leg 0, staying outside the flank */
    var dir = 1;
    var startB = -legHalf;
    var connA = Math.max(footA, Math.min(fa - 2, footA + 6));
    var cN = Math.ceil(Math.abs(fa - 1.5 - connA) + Math.abs(fb - startB)) + 1;
    for (var c = 0; c <= cN; c++) {
      var t2 = c / Math.max(1, cN);
      var ca, cb;
      if (t2 < 0.5) { ca = (fa - 1.5) + (connA - (fa - 1.5)) * (t2 / 0.5); cb = fb; }
      else { ca = connA; cb = fb + (startB - fb) * ((t2 - 0.5) / 0.5); }
      trail.push(P(ca, cb, 0));
    }
    if (Math.abs(connA - footA) > 0.01) {
      var mN = Math.ceil(Math.abs(connA - footA));
      for (var m0 = 1; m0 <= mN; m0++) trail.push(P(connA + (footA - connA) * (m0 / mN), startB, 0));
    }
    var aNow = footA;
    for (var lg = 0; lg <= ringsN; lg++) {
      var legN = Math.ceil(legHalf * 2);
      for (var s2 = 0; s2 <= legN; s2++) {
        var off = dir * (-legHalf + (s2 / legN) * legHalf * 2);
        trail.push(P(aNow, off, lg));
      }
      if (lg === ringsN) break;
      var aNext = lg + 1 >= ringsN ? Math.min(aNow - spacing, 1.5) : aNow - spacing;
      if (lg + 1 >= ringsN) aNext = 0;
      var endB = dir * legHalf;
      var tN = Math.max(1, Math.ceil(Math.abs(aNow - aNext)));
      for (var u = 1; u <= tN; u++) trail.push(P(aNow + (aNext - aNow) * (u / tN), endB, lg + 1));
      aNow = aNext;
      dir = -dir;
    }
    hub.trailStart = startF;
    hub.summit = [Math.round(mh.x), Math.round(mh.z)];
    hub.trail = trail;
    hub.trailCells = stampTrail(hub, trail, base);
    HUBS.push(hub);
  }

  function stampTrail(hub, trail, base) {
    var cells = {}, seq = [], cairnN = 0, count = 0;
    var lastKey = '';
    for (var i = 0; i < trail.length; i++) {
      var cx = Math.round(trail[i][0]), cz = Math.round(trail[i][1]);
      var k0 = ck(cx, cz);
      if (k0 === lastKey) continue;
      lastKey = k0;
      seq.push([cx, cz, trail[i][2]]);
    }
    /* fill gaps so consecutive path cells are 4-connected */
    var filled = [];
    for (var j = 0; j < seq.length; j++) {
      if (j > 0) {
        var ax0 = seq[j - 1][0], az0 = seq[j - 1][1];
        var bx0 = seq[j][0], bz0 = seq[j][1];
        var guard = 0;
        while ((Math.abs(bx0 - ax0) + Math.abs(bz0 - az0)) > 1 && guard++ < 20) {
          if (Math.abs(bx0 - ax0) >= Math.abs(bz0 - az0)) ax0 += bx0 > ax0 ? 1 : -1; else az0 += bz0 > az0 ? 1 : -1;
          filled.push([ax0, az0, seq[j][2]]);
        }
      }
      filled.push(seq[j]);
    }
    /* enforce max 1-block step along the sequence */
    var prevH = null;
    for (var m = 0; m < filled.length; m++) {
      var want = base + filled[m][2];
      if (prevH !== null) { if (want > prevH + 1) want = prevH + 1; if (want < prevH - 1) want = prevH - 1; }
      filled[m][3] = want;
      prevH = want;
    }
    var centers = {};
    function stampOne(wx, wz, fy, isCenter) {
      if (!zoneOK(wx, wz)) return;
      var kk = ck(wx, wz), pl = PLAN[kk];
      if (!pl) return;
      if (pl.kind === 'river') return;
      if (pl.kind === 'ford') { TRAIL[kk] = pl.y; return; }
      if (!isCenter && centers[kk]) return;
      if (cells[kk] !== undefined && !isCenter) return;
      if (isCenter && centers[kk]) return;
      var top = hsh(wx, wz, 14) > 0.7 ? SLATE : (hsh(wx, wz, 15) > 0.45 ? COBBLE : GRAVEL);
      setPlan(wx, wz, fy, 'trail', top, 6);
      if (cells[kk] === undefined) count++;
      cells[kk] = fy; TRAIL[kk] = fy;
      if (isCenter) centers[kk] = 1;
    }
    for (var n = 0; n < filled.length; n++) stampOne(filled[n][0], filled[n][1], filled[n][3], true);
    for (var n2 = 0; n2 < filled.length; n2++) {
      var fx = filled[n2][0], fz = filled[n2][1], fy = filled[n2][3];
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var d0 = 0; d0 < 4; d0++) {
        var wx = fx + dirs[d0][0], wz = fz + dirs[d0][1], kk2 = ck(wx, wz);
        if (centers[kk2] || cells[kk2] !== undefined) continue;
        if (hsh(wx, wz, 12) > 0.62) continue;
        /* do not widen onto a cell that touches a centre of a different height */
        var clash = false;
        for (var d1 = 0; d1 < 4; d1++) {
          var nk = ck(wx + dirs[d1][0], wz + dirs[d1][1]);
          if (centers[nk] && TRAIL[nk] !== fy) clash = true;
        }
        if (clash) continue;
        stampOne(wx, wz, fy, false);
      }
    }
    /* cairns beside the trail every ~14 path cells */
    for (var c2 = 8; c2 < filled.length - 2; c2 += 14) {
      var qx = filled[c2][0], qz = filled[c2][1];
      var placedC = false;
      for (var t = 0; t < 8 && !placedC; t++) {
        var ox = [2, -2, 0, 0, 2, -2, 2, -2][t], oz = [0, 0, 2, -2, 2, 2, -2, -2][t];
        var sx = qx + ox, sz = qz + oz, sk = ck(sx, sz);
        if (cells[sk] !== undefined || !zoneOK(sx, sz)) continue;
        var sp = PLAN[sk];
        if (!sp || sp.kind === 'river' || sp.kind === 'ford' || sp.pri >= 6) continue;
        setPlan(sx, sz, sp.y, 'cairn', SLATE, 7);
        PLAN[sk].cairnH = 2 + (c2 % 28 === 8 ? 1 : 0);
        cairnN++; placedC = true;
        hub.cairnPts = hub.cairnPts || [];
        hub.cairnPts.push([sx, sz, sp.y]);
      }
    }
    hub.trailSeq = filled; hub.centerKeys = centers;
    U.cairns += cairnN;
    U.trailCells += count;
    return count;
  }



  function addOverlooks(hub) {
    if (!hub || !hub.trailSeq) return;
    var seq = hub.trailSeq, made = 0;
    hub.overlooks = [];
    for (var i = 2; i < seq.length - 2; i++) {
      var a = seq[i - 1], b = seq[i], c = seq[i + 1];
      var d1x = b[0] - a[0], d1z = b[1] - a[1], d2x = c[0] - b[0], d2z = c[1] - b[1];
      var turn = (d1x !== d2x || d1z !== d2z);
      var rise = b[3] !== a[3];
      var riseNext = c[3] !== b[3] || (seq[i + 2] && seq[i + 2][3] !== b[3]);
      if (!rise && !riseNext) continue;
      if (!turn && !rise) continue;
      if (made >= 4) break;
      var k0 = ck(b[0], b[1]);
      if (TRAIL[k0] === undefined) continue;
      var ty = TRAIL[k0];
      /* platform on the outer side of the turn */
      var ox = d1x !== 0 ? 0 : (b[0] >= hub.x ? 1 : -1);
      var oz = d1x !== 0 ? (b[1] >= hub.z ? 1 : -1) : 0;
      var placed = 0;
      for (var s1 = 2; s1 <= 3; s1++) for (var s2 = -1; s2 <= 1; s2++) {
        var px = b[0] + ox * s1 + (ox ? 0 : s2), pz = b[1] + oz * s1 + (oz ? 0 : s2);
        if (!zoneOK(px, pz)) continue;
        var kk = ck(px, pz), pl = PLAN[kk];
        if (!pl || pl.kind === 'river' || pl.kind === 'trail' || pl.kind === 'ford') continue;
        if (TRAIL[kk] !== undefined) continue;
        setPlan(px, pz, ty, 'trail', (s1 === 3 && s2 === 0) ? SLATE : (hsh(px, pz, 30) > 0.5 ? COBBLE : SLATE), 6);
        TRAIL[kk] = ty;
        placed++;
      }
      if (placed) {
        made++;
        hub.overlooks.push({ x: b[0] + ox * 2, z: b[1] + oz * 2, y: ty });
        var cx2 = b[0] + ox * 3, cz2 = b[1] + oz * 3, ck2 = ck(cx2, cz2);
        if (PLAN[ck2] && TRAIL[ck2] === ty) {
          PLAN[ck2].kind = 'cairn'; PLAN[ck2].cairnH = 2; PLAN[ck2].top = SLATE;
          delete TRAIL[ck2];
          U.cairns++;
        }
      }
    }
    U.overlooks = (U.overlooks || 0) + made;
  }

  function fixTrailSteps() {
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var pass = 0; pass < 6; pass++) {
      var changed = 0;
      var keys = Object.keys(TRAIL);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (TRAIL[k] === undefined) continue;
        var parts = k.split(','), x = +parts[0], z = +parts[1];
        var h = TRAIL[k];
        var center = false;
        for (var hh = 0; hh < HUBS.length; hh++) if (HUBS[hh].centerKeys && HUBS[hh].centerKeys[k]) center = true;
        for (var d = 0; d < 4; d++) {
          var nk = ck(x + dirs[d][0], z + dirs[d][1]);
          if (TRAIL[nk] === undefined) continue;
          if (Math.abs(TRAIL[nk] - h) <= 1) continue;
          /* drop a side cell (prefer the lower priority side) back to its terrain */
          var drop = k;
          var nCenter = false;
          for (var h2 = 0; h2 < HUBS.length; h2++) if (HUBS[h2].centerKeys && HUBS[h2].centerKeys[nk]) nCenter = true;
          if (center && !nCenter) drop = nk;
          else if (!center && nCenter) drop = k;
          else if (!center && !nCenter) drop = TRAIL[k] > TRAIL[nk] ? k : nk;
          else continue;
          var pl = PLAN[drop];
          if (!pl) continue;
          var dp = drop.split(','), dx0 = +dp[0], dz0 = +dp[1];
          /* restore terrain height from neighbours that are not trail */
          var terr = null;
          for (var d2 = 0; d2 < 4; d2++) {
            var mk = ck(dx0 + dirs[d2][0], dz0 + dirs[d2][1]);
            var mp = PLAN[mk];
            if (mp && mp.kind !== 'trail' && mp.kind !== 'river' && mp.kind !== 'cairn') { terr = mp.y; break; }
          }
          if (terr === null) terr = pl.y;
          pl.kind = 'hill'; pl.top = turfTop(dx0, dz0, true); pl.y = terr; pl.pri = 1;
          delete TRAIL[drop];
          changed++;
        }
      }
      if (!changed) break;
    }
  }

  /* ---------- write ---------- */

  function isShore(x, z, top) {
    if (top <= SEA + 2) return true;
    for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) {
      if (!dx && !dz) continue;
      var reg = DISC ? regionAt(x + dx, z + dz) : '';
      if (reg === 'ocean') return true;
      var t = colTop(x + dx, z + dz);
      if (t >= 0 && t < SEA && getv(x + dx, t + 1, z + dz) === WATER) return true;
    }
    return false;
  }

  function applyColumn(p, write) {
    var x = p.x, z = p.z;
    var top = colTop(x, z);
    if (top < 1) return;
    if (colBlocked(x, z)) { U.skippedColumns++; return; }
    var y = p.y;
    if (y < SEA + 1) y = SEA + 1;
    if (y > H - 8) y = H - 8;
    var kind = p.kind;
    var surf = getv(x, top, z);
    if (!write) {
      if (kind === 'river') RIVER[ck(x, z)] = 1;
      return;
    }
    var rr = Math.hypot(x - CTR[0], z - CTR[1]);
    if (DISC && rr >= ICE - 10 * SC) { U.iceWallEdits++; return; }
    /* remove trees / plants standing on this column */
    for (var yy = top + 1; yy < Math.min(H - 2, top + 14); yy++) {
      var b = getv(x, yy, z);
      if (!b) { if (yy > y + 4) break; continue; }
      if (TREEB[b] || PLANTB[b]) put(x, yy, z, 0);
      else break;
    }
    if (kind === 'river') {
      for (var ya = Math.max(top, y) + 1; ya <= Math.min(H - 3, Math.max(top, y) + 14); ya++) { var ba = getv(x, ya, z); if (ba && ba !== WATER) put(x, ya, z, 0); else if (!ba && ya > top + 1 && ya > y + 1) break; }
      for (var yc = top; yc > y; yc--) put(x, yc, z, 0);
      put(x, y, z, WATER);
      if (y - 1 >= 1) put(x, y - 1, z, WATER);
      if (y - 2 >= 1) put(x, y - 2, z, hsh(x, z, 28) > 0.7 ? COBBLE : GRAVEL);
      for (var yw = y + 1; yw <= SEA && yw <= top; yw++) { /* keep channel wet up to sea if below */ }
      RIVER[ck(x, z)] = 1;
      U.riverCells++;
      return;
    }
    /* solid column up to y */
    if (y > top) {
      for (var yf = top; yf < y; yf++) put(x, yf, z, DIRT);
    } else if (y < top) {
      for (var yd = top; yd > y; yd--) put(x, yd, z, 0);
    }
    for (var ye = y + 1; ye <= Math.max(top, y) + 0; ye++) put(x, ye, z, 0);
    var topBlk = p.top;
    if (DRY[surf]) {
      if (y <= SEA + 2 && isShore(x, z, top)) topBlk = surf; /* keep coastal shingle only at low shorelines */
      else if (DRY[topBlk] || kind === 'turf' || kind === 'hill') { if (DRY[topBlk]) topBlk = GRASS; U.turfConverted++; }
    }
    if (DRY[topBlk] && y > SEA + 2) topBlk = GRASS;
    put(x, y, z, topBlk);
    if (y - 1 >= 1 && y - 1 !== top) { var below = getv(x, y - 1, z); if (!below || below === WATER) put(x, y - 1, z, DIRT); }
    if (p.boulder && (kind === 'turf' || kind === 'hill')) {
      put(x, y + 1, z, hsh(x, z, 27) > 0.5 ? MOSS : COBBLE);
      if (p.boulder > 1) put(x, y + 2, z, MOSS);
      U.boulders = (U.boulders || 0) + 1;
    }
    if (kind === 'cairn') {
      var ch = p.cairnH || 2;
      for (var cy = 1; cy <= ch; cy++) put(x, y + cy, z, cy === ch ? STONE : SLATE);
    }
    if (kind === 'hill' || kind === 'turf') {
      /* count leftover dry surface */
    }
  }

  function measureClear() {
    var ms = Infinity, mc = Infinity, mt = Infinity, mr = 0;
    for (var i = 0; i < ORDER.length; i++) {
      var p = PLAN[ORDER[i]];
      if (SP) ms = Math.min(ms, Math.hypot(p.x - SP[0], p.z - SP[1]));
      for (var c = 0; c < CS.length; c++) mc = Math.min(mc, Math.hypot(p.x - CS[c][0], p.z - CS[c][1]));
      for (var s = 0; s < ST.length; s++) mt = Math.min(mt, Math.hypot(p.x - ST[s][0], p.z - ST[s][1]));
      if (DISC) mr = Math.max(mr, Math.hypot(p.x - CTR[0], p.z - CTR[1]));
    }
    U.minSpawnDist = isFinite(ms) ? +ms.toFixed(1) : null;
    U.minCastleClearance = isFinite(mc) ? +mc.toFixed(1) : null;
    U.minSettlementDist = isFinite(mt) ? +mt.toFixed(1) : null;
    U.maxRadius = +mr.toFixed(1);
  }

  function trailStepCheck() {
    var mx = 0;
    for (var h = 0; h < HUBS.length; h++) {
      var seq = HUBS[h].trailSeq || [];
      for (var i = 1; i < seq.length; i++) {
        var a = seq[i - 1], b = seq[i];
        if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) continue;
        var ya = TRAIL[ck(a[0], a[1])], yb = TRAIL[ck(b[0], b[1])];
        if (ya === undefined || yb === undefined) continue;
        mx = Math.max(mx, Math.abs(ya - yb));
      }
    }
    U.maxTrailStep = mx;
  }

  function recordPoints() {
    var pts = [];
    for (var i = 0; i < HUBS.length; i++) {
      var h = HUBS[i];
      pts.push({ kind: 'valley', hub: h.name, index: i, x: h.x, y: h.base, z: h.z });
      if (!h.planned || !h.summit || !h.hills) continue;
      pts.push({ kind: 'summit', hub: h.name, index: i, x: h.summit[0], y: h.base + h.hills[0].rings, z: h.summit[1] });
      if (h.trailStart) pts.push({ kind: 'ford', hub: h.name, index: i, x: h.trailStart[0], y: h.base, z: h.trailStart[1] });
      var cp = h.cairnPts || [];
      for (var c = 0; c < cp.length; c++) pts.push({ kind: 'cairn', hub: h.name, index: i, x: cp[c][0], y: cp[c][1], z: cp[c][2] });
    }
    U.points = pts;
  }

  /* ---------- markers ---------- */
  function markerCells() { return [[8, 8], [W - 9, W - 9]]; }
  /* (8,0,8) stores 160 + bitmask of valleys already stamped in this saved world.
     Legacy value 152 (from the earlier all-at-once build) means every valley was stamped. */
  var MARK_BASE = 160;
  function savedMask() {
    try {
      if (!world || W - 9 >= D) return 0;
      var a = world[ID(8, 0, 8)], b = world[ID(W - 9, 0, W - 9)];
      if (b !== MARK) return 0;
      if (a === MARK) return 63;
      if (a >= MARK_BASE && a <= MARK_BASE + 63) return a - MARK_BASE;
      return 0;
    } catch (_) { return 0; }
  }
  function writeMask(mask) {
    try {
      if (W - 9 >= D || !world) return;
      world[ID(8, 0, 8)] = MARK_BASE + (mask & 63);
      world[ID(W - 9, 0, W - 9)] = MARK;
      U.markerWritten = 1;
    } catch (_) {}
  }

  function ready() {
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    if (!world || !world.length) return false;
    try { var dm = WIN.__discMap364; if (dm && dm.on !== 0 && !dm.built && W >= 600) return false; } catch (_) {}
    return true;
  }

  var lastWorld = null, PREP = [];
  function prepare() {
    var t0 = Date.now();
    sync(); buildSets();
    DISC = discOn();
    SC = discScale();
    CTR = DISC ? discCenter() : [W / 2, D / 2];
    ICE = iceIn();
    U.iceInnerRadius = DISC ? +ICE.toFixed(1) : null;
    U.radiiScale = DISC ? +radiiScale().toFixed(3) : 1;
    CS = castles(); SP = spawnXZ(); ST = settlements();
    PLAN = {}; ORDER = []; TRAIL = {}; RIVER = {}; HUBS = [];
    modified = 0; outsideN = 0; TOUCH = {};
    U.terraceCells = 0; U.terracedHills = 0; U.riverCells = 0; U.trailCells = 0; U.cairns = 0;
    U.turfConverted = 0; U.skippedColumns = 0; U.iceWallEdits = 0; U.riverCellsPlanned = 0;
    PREP = hubsList();
    var mask = savedMask();
    U.savedMask = mask;
    HUBS = PREP.map(function (hb, i) {
      return { name: hb.name, x: hb.x, z: hb.z, base: null, idx: i, stamped: 0, planned: 0, saved: (mask & (1 << i)) ? 1 : 0,
        prep: hb, stampMs: null, blocks: 0, place: hb.place || '' };
    });
    U.hubs = HUBS.length;
    U.stampedCount = 0;
    U.hubCenters = HUBS.map(function (h) { return { name: h.name, x: h.x, z: h.z, stamped: 0, place: h.place }; });
    U.points = HUBS.map(function (h, i) { return { kind: 'valley', hub: h.name, index: i, x: h.x, y: null, z: h.z }; });
    U.built = 1; U.runs++;
    U.startupMs = Date.now() - t0;
    U.startupBlocks = modified;
    lastWorld = world;
  }

  function refreshStats() {
    U.stampedCount = HUBS.filter(function (h) { return h.stamped; }).length;
    U.rivers = HUBS.filter(function (h) { return h.planned; }).length;
    U.trails = U.rivers;
    U.hubCenters = HUBS.map(function (h) { return { name: h.name, x: h.x, z: h.z, base: h.base, stamped: h.stamped, saved: h.saved, stampMs: h.stampMs, blocks: h.blocks, place: h.place }; });
    measureClear();
    trailStepCheck();
    recordPoints();
    U.blocksModified = modified;
    U.outsideCells = outsideN;
    U.chunksDirtied = Object.keys(TOUCH).length;
    U.drawCalls = 0; U.lights = 0;
  }

  function stampHub(i, forceWrite) {
    var h = HUBS[i];
    if (!h || h.stamped) return false;
    var t0 = Date.now();
    var before = modified;
    var startOrder = ORDER.length;
    var beforeHubs = HUBS.length;
    planHub(h.prep, i);
    /* planHub pushes the planned hub; merge it back into the prepared slot */
    var planned = HUBS.length > beforeHubs ? HUBS.pop() : null;
    if (planned) {
      planned.prep = h.prep; planned.saved = h.saved; planned.place = h.place;
      planned.stamped = 0; planned.planned = 1;
      HUBS[i] = planned;
    }
    fixTrailSteps();
    addOverlooks(HUBS[i]);
    fixTrailSteps();
    var write = forceWrite ? true : !h.saved;
    for (var k = startOrder; k < ORDER.length; k++) applyColumn(PLAN[ORDER[k]], write);
    h = HUBS[i];
    h.stamped = 1; h.planned = 1;
    h.blocks = modified - before;
    h.stampMs = Date.now() - t0;
    if (write) {
      var mask = savedMask() | (1 << i);
      writeMask(mask);
      U.savedMask = mask;
    }
    U.alreadyApplied = h.saved && !forceWrite ? 1 : U.alreadyApplied;
    refreshStats();
    return true;
  }

  function stampAllForTest() {
    try {
      if (isOff()) return 0;
      sync();
      if (!ready()) return 0;
      if (!U.built || lastWorld !== world) prepare();
      var n = 0;
      for (var i = 0; i < HUBS.length; i++) if (stampHub(i)) n++;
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
    for (var i = 0; i < HUBS.length; i++) {
      var h = HUBS[i];
      if (h.stamped) continue;
      if (Math.hypot(p[0] - h.x, p[1] - h.z) <= PROX) stampHub(i);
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
      if (opts && opts.stampAll) { for (var i = 0; i < HUBS.length; i++) stampHub(i); return; }
      proximityStamp();
    } catch (e) { ERR('tick', e); }
  }

  function isOnTrail(x, z) { return TRAIL[ck(Math.floor(x), Math.floor(z))] !== undefined; }
  function isRiver(x, z) { return RIVER[ck(Math.floor(x), Math.floor(z))] === 1; }

  function groundTop(x, z) {
    for (var y = H - 1; y >= 1; y--) { var b = getv(x, y, z); if (b && b !== WATER && !PLANTB[b] && !TREEB[b]) return y; }
    return SEA + 2;
  }
  function teleportTo(index) {
    try {
      sync(); buildSets();
      if (isOff()) return null;
      if (!U.built || lastWorld !== world) { if (!ready()) return null; prepare(); }
      if (!HUBS.length) return null;
      var i = ((index | 0) % HUBS.length + HUBS.length) % HUBS.length;
      if (!isOff()) stampHub(i);
      var h = HUBS[i];
      var P = gv('P');
      var vx = h.x + h.ux * h.R * 0.55 + h.vx * h.R * 0.1, vz = h.z + h.uz * h.R * 0.55 + h.vz * h.R * 0.1;
      var g = groundTop(Math.floor(vx), Math.floor(vz));
      if (P) {
        P.x = vx; P.z = vz; P.y = Math.max(g, h.base) + 6;
        var dx = h.x - vx, dz = h.z - vz, dy = (h.base + 3) - (P.y + 1.6);
        P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      }
      return { index: i, hub: h.name, target: { x: h.x, y: h.base, z: h.z }, viewer: P ? { x: P.x, y: P.y, z: P.z } : null };
    } catch (e) { ERR('teleport', e); return null; }
  }

  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    o.points = U.points.slice();
    o.hubCenters = U.hubCenters.slice();
    try { return JSON.parse(JSON.stringify(o)); } catch (_) { return o; }
  };
  U.isOnTrail = isOnTrail;
  U.isRiver = isRiver;
  U.teleportTo = teleportTo;
  U.disable = function () { U.liveDisabled = 1; U.enabled = 0; };
  U.enable = function () { U.liveDisabled = 0; tick(); };
  U.tick = tick;
  U.stampAllForTest = stampAllForTest;
  U.stampValley = function (i) { try { if (!U.built || lastWorld !== world) prepare(); return stampHub(i | 0); } catch (e) { ERR('stampValley', e); return false; } };

  try { WIN.setTimeout(tick, 1600); } catch (_) {}
  try { WIN.setInterval(tick, 5000); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
