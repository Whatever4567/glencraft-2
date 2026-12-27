
/* GLX-OUTER-REALMS-371: uncharted Outer Realms strictly beyond the Firmament Ice Wall, out to the disc edge.
   Six lazy proximity-stamped realm sites, each crafted from native blocks:
   dramatic 1-block stepped concentric terraced emerald valleys (lush grass, moss and heather bands,
   slate / stone upper cliff rims, mossy valley boulders, inland sand turned to emerald turf),
   rugged stepped slate / stone / cobble coastal headlands with sea stacks and rocky coves,
   ancient weathered monolith ridges (standing megaliths, trilithon arches, stepped ridge rings),
   and crisp sheer stepped basalt / obsidian / slate drop-off cliffs with stone lookout promontories
   overlooking the starry void past the disc edge, reached by safe 1-block stepped approaches.
   Pure native-block craftsmanship: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noOuterRealms371=1, window.__noOuterRealms371, localStorage.glen_noouterrealms371 === '1'. */
(function glxOuterRealms371(WIN) {
  'use strict';
  if (!WIN || WIN.__outerRealms371) return;

  var U = WIN.__outerRealms371 = {
    ver: 'outer-realms-371', enabled: 1, built: 0, runs: 0, ticks: 0, mapMode: '', sites: 0, stampedCount: 0,
    terracedHills: 0, terraceCells: 0, headlands: 0, headlandCells: 0, seaStacks: 0, coves: 0, coveCells: 0,
    monoliths: 0, trilithons: 0, ridgeCells: 0, cliffCells: 0, lookouts: 0, approachCells: 0, maxApproachStep: 0,
    boulders: 0, turfConverted: 0, desertLeft: 0, blocksModified: 0, outsideCells: 0, chunksDirtied: 0,
    drawCalls: 0, lights: 0, minRadius: null, maxRadius: null, insideIceOutEdits: 0, beyondEdgeEdits: 0,
    skippedColumns: 0, startupMs: null, startupBlocks: 0, savedMask: 0, markerWritten: 0,
    radii: null, siteCenters: [], points: [], liveDisabled: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noOuterRealms371) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noOuterRealms371=1/.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_noouterrealms371') === '1') return true; } catch (_) {}
    return false;
  }

  function G(name) { try { return WIN[name]; } catch (_) { return undefined; } }
  function gv(name) {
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
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    try { if (typeof getB === 'function') { var b = getB(x, y, z) || 0; if (b) return b; } } catch (_) {}
    try { var e2 = WIN.__c320; if (e2 && typeof e2.earth === 'function') return e2.earth(x, y, z) || 0; } catch (_) {}
    return 0;
  }

  var NAT = {}, PLANTB = {}, TREEB = {}, DRY = {};
  var GRASS = 1, DIRT = 2, STONE = 3, HEATHER = 4, WATER = 5, SAND = 6, COBBLE = 12, GRAVEL = 202, SLATE = 152,
      MOSS = 144, PODZOL = 142, DEEPSLATE = 133, BASALT = 193, OBSIDIAN = 189, MOSSYBRICK = 28, MARK = 152;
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
    PODZOL = T.PODZOL !== undefined ? T.PODZOL : 142;
    DEEPSLATE = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133;
    BASALT = T.BASALT !== undefined ? T.BASALT : (T.MOONBASALT !== undefined ? T.MOONBASALT : 193);
    OBSIDIAN = T.OBSIDIAN !== undefined ? T.OBSIDIAN : 189;
    MOSSYBRICK = T.MOSSYBRICK !== undefined ? T.MOSSYBRICK : 28;
    MARK = SLATE;
    [GRASS, DIRT, STONE, HEATHER, WATER, SAND, T.PEAT, COBBLE, MOSSYBRICK, T.MUD, T.SANDSTONE, T.RSAND,
      DEEPSLATE, GRAVEL, T.SNOW, T.PACKSNOW, SLATE, PODZOL, MOSS, T.MOSSBLK, BASALT, OBSIDIAN, T.BLACKSTONE,
      T.COALORE, T.IRONORE, T.COPPERORE, T.GOLDORE, 142, 144, 202, 238, 239, 134].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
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
    if (y < 1 || y >= H - 2) return false;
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

  /* ---------- world mode and live disc radii ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() { return (typeof W === 'number' && W > 0) ? W / 864 : 1; }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale() * 2.2; return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function liveRadii() {
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.radii === 'function') {
        var r = dm.radii();
        if (r && isFinite(r.iceIn) && isFinite(r.iceOut) && isFinite(r.edge) && r.edge > r.iceOut && r.iceOut > 0) return { iceIn: r.iceIn, iceOut: r.iceOut, edge: r.edge, src: 'live' };
      }
    } catch (_) {}
    var s = discScale() * 2.2;
    return { iceIn: 2140 * s, iceOut: 2380 * s, edge: 3080 * s, src: 'fallback' };
  }
  function regionAt(x, z) {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.regionAt === 'function') return dm.regionAt(x, z) || ''; } catch (_) {}
    return '';
  }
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

  var CS = [], SP = null, ST = [], CTR = [0, 0], RAD = null, DISC = false;
  function ck(x, z) { return x + ',' + z; }
  function rad(x, z) { return Math.hypot(x - CTR[0], z - CTR[1]); }

  function colTop(x, z) {
    var y = Math.min(H - 2, SEA + 50);
    if (DISC && RAD) {
      var rr = rad(x, z);
      if (rr > RAD.iceOut && rr < RAD.edge + 8) {
        var hint = Math.min(H - 2, SEA + 24);
        if (!getv(x, hint, z)) y = hint;
      }
    }
    for (; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || b === WATER || PLANTB[b] || TREEB[b]) continue;
      return y;
    }
    return -1;
  }
  function colBlocked(x, z, top) {
    var yTop = Math.min(H - 2, Math.max(SEA + 56, (top || 0) + 18));
    var yBot = top > 0 ? Math.max(1, top - 12) : 1;
    for (var y = yTop; y >= yBot; y--) {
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
  /* Strictly beyond the Ice Wall: every edited column must sit in iceOut < r < edge (disc mode)
     and belong to the outer_realms region. */
  function zoneOK(x, z) {
    if (DISC) {
      var rr = rad(x, z);
      if (rr <= RAD.iceOut + 4) return false;
      if (rr >= RAD.edge - 2) return false;
      var reg = regionAt(x, z);
      if (reg && reg !== 'outer_realms') return false;
    } else {
      if (x < 2 || z < 2 || x >= W - 2 || z >= D - 2) return false;
      if (Math.hypot(x - W / 2, z - D / 2) < Math.min(W, D) * 0.3) return false;
    }
    if (!clearOK(x, z)) return false;
    return true;
  }

  /* ---------- sites ---------- */
  var SITES = [], PLAN = {}, ORDER = [], MONO = {}, CLIFF = {}, APPROACH = {};
  var SITE_NAMES = ['north_realm', 'north_east_realm', 'south_east_realm', 'south_realm', 'south_west_realm', 'north_west_realm'];
  function sitesList() {
    var out = [];
    if (DISC) {
      var band = RAD.edge - RAD.iceOut;
      var rc = RAD.edge - 64;
      if (rc - 50 < RAD.iceOut + 8) rc = RAD.iceOut + 8 + 50;
      if (rc + 50 > RAD.edge - 3) rc = RAD.edge - 3 - 50;
      for (var i = 0; i < 6; i++) {
        var an = -Math.PI / 2 + i * Math.PI / 3 + 0.17;
        var x = Math.round(CTR[0] + Math.cos(an) * rc), z = Math.round(CTR[1] + Math.sin(an) * rc);
        /* nudge along the ring if the nominal spot is not outer_realms land */
        if (regionAt(x, z) && regionAt(x, z) !== 'outer_realms') {
          for (var k = 1; k <= 12; k++) {
            var a2 = an + k * 0.05, x2 = Math.round(CTR[0] + Math.cos(a2) * rc), z2 = Math.round(CTR[1] + Math.sin(a2) * rc);
            if (regionAt(x2, z2) === 'outer_realms') { x = x2; z = z2; break; }
          }
        }
        out.push({ name: SITE_NAMES[i], x: x, z: z, ang: an, band: band });
      }
      U.mapMode = 'disc';
    } else {
      var m = Math.round(Math.min(W, D) * 0.14);
      var cs = [[m, m], [W >> 1, m], [W - 1 - m, m], [W - 1 - m, D - 1 - m], [W >> 1, D - 1 - m], [m, D - 1 - m]];
      for (var q = 0; q < 6; q++) out.push({ name: 'edge_' + q, x: cs[q][0], z: cs[q][1], ang: Math.atan2(cs[q][1] - D / 2, cs[q][0] - W / 2), small: 1 });
      U.mapMode = 'fallback';
    }
    return out;
  }

  function setPlan(x, z, y, kind, top, pri) {
    x = Math.round(x); z = Math.round(z);
    if (!zoneOK(x, z)) { return false; }
    var k = ck(x, z), p = PLAN[k];
    if (p && p.site !== CUR) return false;
    if (p && p.pri > pri) return false;
    if (!p) { p = PLAN[k] = { x: x, z: z, site: CUR }; ORDER.push(k); }
    p.y = y; p.kind = kind; p.top = top; p.pri = pri; p.stack = null; p.boulder = 0; p.water = 0;
    return true;
  }
  var CUR = -1;

  function medianTop(hx, hz, rad0) {
    var vals = [];
    for (var a = 0; a < 24; a++) {
      var an = a / 24 * Math.PI * 2;
      for (var rr = rad0 * 0.3; rr <= rad0; rr += rad0 * 0.25) {
        var x = Math.round(hx + Math.cos(an) * rr), z = Math.round(hz + Math.sin(an) * rr);
        var t = colTop(x, z);
        if (t > SEA - 2) vals.push(t);
      }
    }
    if (!vals.length) return SEA + 6;
    vals.sort(function (a, b) { return a - b; });
    return vals[Math.floor(vals.length / 2)];
  }
  function turfTop(x, z, lvl, rings) {
    var n = hsh(x, z, 3);
    if (lvl >= rings - 1) return n > 0.55 ? SLATE : STONE;
    if (lvl >= rings - 3) return n > 0.62 ? HEATHER : (n > 0.3 ? GRASS : MOSS);
    if (n > 0.9) return HEATHER;
    if (n > 0.82) return MOSS;
    return GRASS;
  }

  function planSite(site, idx) {
    CUR = idx;
    var R = site.small ? Math.max(22, Math.min(32, Math.min(W, D) * 0.1)) : 34;
    var hx = site.x, hz = site.z;
    var ux = Math.cos(site.ang), uz = Math.sin(site.ang);
    if (!DISC) { var dl = Math.hypot(hx - W / 2, hz - D / 2) || 1; ux = (hx - W / 2) / dl; uz = (hz - D / 2) / dl; }
    var vx = -uz, vz = ux;
    var base = medianTop(hx, hz, R * 0.8);
    base = Math.max(SEA + 4, Math.min(base, H - 24));
    site.R = R; site.base = base; site.ux = ux; site.uz = uz; site.vx = vx; site.vz = vz;
    function WX(a, b) { return hx + ux * a + vx * b; }
    function WZ(a, b) { return hz + uz * a + vz * b; }
    var M = R + 10;
    var x, z, a, b, k, p, d;

    /* feature layout in the site frame: a runs outward toward the disc edge, b runs across */
    var hills = [
      { a: -11, b: -8, r: R * 0.46, rings: 8 },
      { a: -18, b: 13, r: R * 0.31, rings: 6 }
    ];
    site.hills = hills.map(function (h) { return { x: Math.round(WX(h.a, h.b)), z: Math.round(WZ(h.a, h.b)), r: h.r, rings: h.rings }; });
    var hillMade = [0, 0];
    var ra = -4, rb = 21, ridgeR = 10;
    var ha = 2, hb = -19;
    var coveA = ha + 4, coveB = hb - 8;
    var cliffStart = R - 14;
    var lookA = cliffStart + 5;
    var apA0 = 5, apA1 = cliffStart - 1;
    var coveN = 0, headN = 0;
    site.monoliths = []; site.stacks = [];

    /* ONE world-grid pass: every integer column is classified exactly once (no rotated-grid holes) */
    for (x = Math.floor(hx - M); x <= Math.ceil(hx + M); x++) for (z = Math.floor(hz - M); z <= Math.ceil(hz + M); z++) {
      var dx = x - hx, dz = z - hz;
      a = dx * ux + dz * uz; b = dx * vx + dz * vz;
      d = Math.hypot(a, b);
      if (d > M) continue;
      k = ck(x, z);
      if (d > R) {
        /* fringe: turn leftover inland sand into emerald turf without reshaping */
        if (!zoneOK(x, z)) continue;
        var ft = colTop(x, z);
        if (ft > SEA + 2 && DRY[getv(x, ft, z)]) { PLAN[k] = { x: x, z: z, site: idx, y: ft, kind: 'fringe', top: GRASS, pri: 0 }; ORDER.push(k); }
        continue;
      }
      /* 1. emerald turf bowl */
      setPlan(x, z, base, 'turf', turfTop(x, z, 0, 9), 1);
      p = PLAN[k];
      if (!p || p.site !== idx) continue;

      /* 2. stepped emerald valley hills */
      for (var hi = 0; hi < hills.length; hi++) {
        var hh = hills[hi];
        var dd = Math.hypot(a - hh.a, b - hh.b);
        var wob = (hsh(Math.floor(x / 3), Math.floor(z / 3), 5) - 0.5) * 1.6;
        if (dd > hh.r + wob) continue;
        var band = hh.r / hh.rings;
        var lvl = hh.rings - Math.floor(Math.max(0, dd + wob * 0.3) / band);
        if (lvl < 1) lvl = 1;
        if (lvl > hh.rings) lvl = hh.rings;
        var top = turfTop(x, z, lvl, hh.rings);
        var frac = (Math.max(0, dd + wob * 0.3) / band) % 1;
        if (frac > 0.82 && lvl < hh.rings && hsh(x, z, 6) > 0.45) top = hsh(x, z, 7) > 0.5 ? SLATE : STONE;
        if (setPlan(x, z, base + lvl, 'hill', top, 2)) { hillMade[hi]++; U.terraceCells++; }
      }

      /* 4. monolith ridge: three stepped tiers */
      var dr = Math.hypot(a - ra, b - rb);
      if (dr <= ridgeR + 2.5) {
        var ry = dr > ridgeR ? base + 1 : (dr > ridgeR - 3 ? base + 2 : base + 3);
        var rt = dr > ridgeR ? (hsh(x, z, 14) > 0.5 ? GRASS : MOSS) : (hsh(x, z, 15) > 0.7 ? STONE : (hsh(x, z, 16) > 0.5 ? SLATE : MOSS));
        if (setPlan(x, z, ry, 'ridge', rt, 3)) U.ridgeCells++;
      }

      /* 5. coastal headland: stepped slate / stone / cobble tiers */
      var e = Math.hypot((a - ha) / 16, (b - hb) / 12);
      var wob2 = (hsh(Math.floor(x / 4), Math.floor(z / 4), 19) - 0.5) * 0.12;
      if (e <= 1 + wob2) {
        var lvl2 = e < 0.35 ? 5 : e < 0.6 ? 4 : e < 0.82 ? 3 : 2;
        var ht = hsh(x, z, 20);
        var htop = lvl2 >= 5 ? (ht > 0.6 ? SLATE : STONE) : lvl2 >= 3 ? (ht > 0.66 ? COBBLE : (ht > 0.33 ? SLATE : STONE)) : (ht > 0.5 ? COBBLE : GRAVEL);
        if (setPlan(x, z, base + lvl2, 'headland', htop, 3)) headN++;
      }
      /* rocky cove with water and cobble / gravel shore */
      var ec = Math.hypot((a - coveA) / 6.5, (b - coveB) / 4.5);
      if (ec <= 1 && d <= R - 1) {
        p = PLAN[k];
        var wy = Math.max(SEA, base - 2);
        if (ec < 0.72) { p.y = wy; p.kind = 'cove'; p.top = WATER; p.pri = 4; p.water = 1; p.stack = null; coveN++; }
        else { p.y = wy + 1; p.kind = 'shore'; p.top = hsh(x, z, 21) > 0.5 ? COBBLE : GRAVEL; p.pri = 4; p.stack = null; }
      }

      /* 6. sheer stepped drop-off cliff bands toward the disc edge */
      if (a >= cliffStart) {
        var step = Math.floor((a - cliffStart) / 3.2);
        var cy = step <= 0 ? base + 4 : step === 1 ? base + 1 : step === 2 ? base - 3 : base - 7;
        var cn = hsh(x, z, 22);
        var ctop = step === 0 ? (cn > 0.5 ? SLATE : STONE) : step === 1 ? (cn > 0.55 ? BASALT : SLATE) : step === 2 ? (cn > 0.5 ? BASALT : DEEPSLATE) : (cn > 0.6 ? OBSIDIAN : BASALT);
        p = PLAN[k];
        p.y = cy; p.kind = 'cliff'; p.top = ctop; p.pri = 3; p.stack = null;
        CLIFF[k] = 1; U.cliffCells++;
      }
      /* lookout promontory jutting toward the edge, flat stone deck with a low parapet */
      if (a >= cliffStart - 1 && a <= lookA + 3 && Math.abs(b) <= 3 && !(a > lookA + 1 && Math.abs(b) > 1)) {
        p = PLAN[k];
        p.y = base + 4; p.kind = 'lookout'; p.top = (Math.abs(b) >= 2.5 || a >= lookA + 2) ? SLATE : (hsh(x, z, 23) > 0.5 ? STONE : COBBLE); p.pri = 6; p.stack = null;
        CLIFF[k] = 1;
        if ((Math.abs(b) >= 2.5 && a >= cliffStart + 1) || (a >= lookA + 2 && Math.abs(b) <= 1)) {
          if (!(a >= lookA + 2 && Math.abs(b) < 0.5)) p.stack = { h: 1, mat: SLATE, cap: 0, kind: 'parapet' };
        }
      }
      /* safe stepped approach from the valley floor up to the lookout deck: 1-block steps, 3 wide */
      if (a >= apA0 - 0.5 && a <= apA1 + 0.5 && Math.abs(b) <= 1.5) {
        var t = (a - apA0) / Math.max(1, apA1 - apA0);
        var ay = base + Math.max(0, Math.min(4, Math.round(t * 4)));
        p = PLAN[k];
        p.y = ay; p.kind = 'approach'; p.top = Math.abs(b) < 0.5 ? (hsh(x, z, 24) > 0.5 ? COBBLE : GRAVEL) : SLATE; p.pri = 6; p.stack = null; p.boulder = 0;
        APPROACH[k] = ay; U.approachCells++;
      }
    }
    for (var hm = 0; hm < 2; hm++) if (hillMade[hm]) U.terracedHills++;
    if (headN) { U.headlands++; U.headlandCells += headN; }
    if (coveN) { U.coves++; U.coveCells += coveN; }
    U.lookouts++;
    site.lookout = [Math.round(WX(lookA, 0)), base + 4, Math.round(WZ(lookA, 0))];
    site.approachStart = [Math.round(WX(apA0, 0)), base, Math.round(WZ(apA0, 0))];

    /* approach step check between neighbouring approach cells */
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (k in APPROACH) {
      var parts = k.split(','), ax = +parts[0], az = +parts[1];
      for (var q = 0; q < 4; q++) {
        var nk = ck(ax + dirs[q][0], az + dirs[q][1]);
        if (APPROACH[nk] === undefined) continue;
        U.maxApproachStep = Math.max(U.maxApproachStep, Math.abs(APPROACH[nk] - APPROACH[k]));
      }
    }

    /* 3. mossy valley boulders on the floor between features */
    var boulders = 0;
    for (var bi = 0; bi < 60 && boulders < 9; bi++) {
      a = -R * 0.7 + hsh(hx + bi, hz, 11) * R * 1.0;
      b = -R * 0.8 + hsh(hx, hz + bi, 12) * R * 1.6;
      x = Math.round(WX(a, b)); z = Math.round(WZ(a, b)); k = ck(x, z); p = PLAN[k];
      if (!p || p.site !== idx || p.kind !== 'turf') continue;
      p.boulder = hsh(x, z, 13) > 0.6 ? 2 : 1;
      boulders++;
    }

    /* standing megaliths around the ridge ring */
    var stones = 7;
    for (var si = 0; si < stones; si++) {
      var sa = (si / stones) * Math.PI * 2 + 0.3;
      if (si === 1 || si === 4) continue;
      x = Math.round(WX(ra + Math.cos(sa) * (ridgeR - 1.5), rb + Math.sin(sa) * (ridgeR - 1.5)));
      z = Math.round(WZ(ra + Math.cos(sa) * (ridgeR - 1.5), rb + Math.sin(sa) * (ridgeR - 1.5)));
      k = ck(x, z); p = PLAN[k];
      if (!p || p.site !== idx) continue;
      var mh = 5 + Math.floor(hsh(x, z, 17) * 3);
      var mat = si % 3 === 0 ? BASALT : (si % 3 === 1 ? SLATE : STONE);
      p.stack = { h: mh, mat: mat, cap: hsh(x, z, 18) > 0.5 ? MOSS : SLATE, kind: 'monolith' };
      p.kind = 'monolith'; p.pri = 5;
      MONO[k] = 1; U.monoliths++;
      site.monoliths.push([x, p.y, z]);
    }
    x = Math.round(WX(ra, rb)); z = Math.round(WZ(ra, rb)); k = ck(x, z); p = PLAN[k];
    if (p && p.site === idx) {
      p.stack = { h: 8, mat: BASALT, cap: MOSS, kind: 'monolith' }; p.kind = 'monolith'; p.pri = 5;
      MONO[k] = 1; U.monoliths++; site.monoliths.push([x, p.y, z]);
    }
    /* two trilithon arches: two uprights with a lintel across */
    [1, 4].forEach(function (ti) {
      var ta = (ti / stones) * Math.PI * 2 + 0.3;
      var ca = ra + Math.cos(ta) * (ridgeR - 1.5), cb = rb + Math.sin(ta) * (ridgeR - 1.5);
      var tx = -Math.sin(ta), tz = Math.cos(ta);
      var cols = [];
      [-1.5, 1.5].forEach(function (o) {
        var px = Math.round(WX(ca + tx * o, cb + tz * o)), pz = Math.round(WZ(ca + tx * o, cb + tz * o));
        var pk = ck(px, pz), pp = PLAN[pk];
        if (!pp || pp.site !== idx) return;
        pp.stack = { h: 5, mat: SLATE, cap: 0, kind: 'trilithon' }; pp.kind = 'monolith'; pp.pri = 5;
        MONO[pk] = 1; cols.push(pp);
      });
      if (cols.length === 2) {
        var mx = Math.round((cols[0].x + cols[1].x) / 2), mz = Math.round((cols[0].z + cols[1].z) / 2);
        var mk = ck(mx, mz), mp = PLAN[mk];
        if (mp && mp.site === idx && !(mx === cols[0].x && mz === cols[0].z) && !(mx === cols[1].x && mz === cols[1].z)) {
          mp.y = Math.min(cols[0].y, cols[1].y);
          mp.stack = { h: 0, lintel: 6, mat: STONE, kind: 'lintel' }; mp.kind = 'monolith'; mp.pri = 5; MONO[mk] = 1;
        }
        U.trilithons++;
      }
    });

    /* sea stacks standing in the cove */
    [[coveA - 2, coveB], [coveA + 3, coveB + 1], [coveA + 1, coveB - 2]].forEach(function (s, ix) {
      x = Math.round(WX(s[0], s[1])); z = Math.round(WZ(s[0], s[1])); k = ck(x, z); p = PLAN[k];
      if (!p || p.site !== idx || p.kind !== 'cove') return;
      var sh = 5 + ix * 2;
      p.stack = { h: sh, mat: ix === 1 ? BASALT : SLATE, cap: ix === 2 ? MOSS : SLATE, kind: 'stack', from: p.y - 1 };
      p.kind = 'stack';
      U.seaStacks++; site.stacks.push([x, p.y, z]);
    });
  }

  /* ---------- write ---------- */
  function applyColumn(p, write) {
    var x = p.x, z = p.z;
    if (DISC) {
      var rr = rad(x, z);
      if (rr <= RAD.iceOut) { U.insideIceOutEdits++; return; }
      if (rr >= RAD.edge) { U.beyondEdgeEdits++; return; }
    }
    var top = colTop(x, z);
    if (top < 1) top = SEA;
    if (colBlocked(x, z, top)) { U.skippedColumns++; return; }
    if (!write) return;
    var y = p.y;
    if (y < 3) y = 3;
    if (y > H - 14) y = H - 14;
    var surf = getv(x, top, z);
    var clearTo = Math.min(H - 2, Math.max(top, y) + 12);
    for (var yy = top + 1; yy <= clearTo; yy++) {
      var b = getv(x, yy, z);
      if (!b) continue;
      if (TREEB[b] || PLANTB[b] || NAT[b]) put(x, yy, z, 0);
      else break;
    }
    if (p.kind === 'cove') {
      for (var yc = top; yc > y; yc--) put(x, yc, z, 0);
      put(x, y, z, WATER);
      if (y - 1 >= 1) put(x, y - 1, z, hsh(x, z, 28) > 0.6 ? COBBLE : GRAVEL);
      if (p.stack) writeStack(p, x, z, p.stack.from !== undefined ? p.stack.from : y);
      return;
    }
    if (y > top) {
      for (var yf = top; yf < y; yf++) put(x, yf, z, yf >= y - 3 ? DIRT : STONE);
    } else if (y < top) {
      for (var yd = top; yd > y; yd--) put(x, yd, z, 0);
    }
    if (p.kind === 'fringe') { if (DRY[surf]) { put(x, y, z, GRASS); U.turfConverted++; } return; }
    var topBlk = p.top;
    if (DRY[surf] && y > SEA + 2) {
      if (DRY[topBlk] || p.kind === 'turf' || p.kind === 'hill') { if (DRY[topBlk]) topBlk = GRASS; U.turfConverted++; }
    }
    if (DRY[topBlk] && y > SEA + 2) topBlk = GRASS;
    if (p.kind === 'cliff' && y < SEA && topBlk !== WATER) { /* keep cliff face solid above the drop */ }
    put(x, y, z, topBlk);
    if (y - 1 >= 1) { var below = getv(x, y - 1, z); if (!below || below === WATER) put(x, y - 1, z, p.kind === 'cliff' ? BASALT : DIRT); }
    if (p.kind === 'cliff' && y < top) {
      /* exposed cliff strata: band the cut face with basalt / deepslate */
      for (var ys = y - 1; ys > Math.max(1, y - 4); ys--) { var sb = getv(x, ys, z); if (sb && sb !== WATER && hsh(x, ys, 29) > 0.55) put(x, ys, z, ys % 2 ? BASALT : DEEPSLATE); }
    }
    if (p.boulder && (p.kind === 'turf' || p.kind === 'hill')) {
      put(x, y + 1, z, hsh(x, z, 27) > 0.5 ? MOSS : COBBLE);
      if (p.boulder > 1) put(x, y + 2, z, MOSS);
      U.boulders++;
    }
    if (p.stack) writeStack(p, x, z, y);
  }
  function writeStack(p, x, z, fromY) {
    var s = p.stack;
    if (s.kind === 'lintel') {
      put(x, p.y + s.lintel, z, s.mat);
      return;
    }
    for (var i = 1; i <= s.h; i++) {
      var m = s.mat;
      if (s.kind === 'monolith' && hsh(x, fromY + i, 31) > 0.82) m = MOSS;
      if (s.kind === 'stack' && i % 3 === 0) m = DEEPSLATE;
      put(x, fromY + i, z, m);
    }
    if (s.cap) put(x, fromY + s.h + 1, z, s.cap);
  }

  /* ---------- markers: (9,0,9) = 160 + bitmask, (W-10,0,W-10) = slate ---------- */
  var MARK_BASE = 160;
  function savedMask() {
    try {
      if (!world || W - 10 < 0 || W - 10 >= D) return 0;
      var a = world[ID(9, 0, 9)], b = world[ID(W - 10, 0, W - 10)];
      if (b !== MARK) return 0;
      if (a >= MARK_BASE && a <= MARK_BASE + 63) return a - MARK_BASE;
      return 0;
    } catch (_) { return 0; }
  }
  function writeMask(mask) {
    try {
      if (!world || W - 10 < 0 || W - 10 >= D) return;
      world[ID(9, 0, 9)] = MARK_BASE + (mask & 63);
      world[ID(W - 10, 0, W - 10)] = MARK;
      U.markerWritten = 1;
    } catch (_) {}
  }

  function ready() {
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    if (!world || !world.length) return false;
    try { var dm = WIN.__discMap364; if (dm && dm.on !== 0 && !dm.built && W >= 600) return false; } catch (_) {}
    return true;
  }

  var lastWorld = null;
  function prepare() {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    sync(); buildSets();
    DISC = discOn();
    CTR = DISC ? discCenter() : [W / 2, D / 2];
    RAD = liveRadii();
    U.radii = DISC ? { iceIn: +RAD.iceIn.toFixed(1), iceOut: +RAD.iceOut.toFixed(1), edge: +RAD.edge.toFixed(1), src: RAD.src } : null;
    CS = castles(); SP = spawnXZ(); ST = settlements();
    PLAN = {}; ORDER = []; MONO = {}; CLIFF = {}; APPROACH = {};
    modified = 0; outsideN = 0; TOUCH = {};
    U.terracedHills = 0; U.terraceCells = 0; U.headlands = 0; U.headlandCells = 0; U.seaStacks = 0; U.coves = 0; U.coveCells = 0;
    U.monoliths = 0; U.trilithons = 0; U.ridgeCells = 0; U.cliffCells = 0; U.lookouts = 0; U.approachCells = 0; U.maxApproachStep = 0;
    U.boulders = 0; U.turfConverted = 0; U.skippedColumns = 0; U.insideIceOutEdits = 0; U.beyondEdgeEdits = 0;
    var mask = savedMask();
    U.savedMask = mask;
    SITES = sitesList().map(function (s, i) {
      s.idx = i; s.stamped = 0; s.saved = (mask & (1 << i)) ? 1 : 0; s.stampMs = null; s.blocks = 0; s.base = null;
      return s;
    });
    U.sites = SITES.length;
    U.stampedCount = 0;
    U.built = 1; U.runs++;
    lastWorld = world;
    refreshStats();
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    U.startupMs = +(t1 - t0).toFixed(3);
    U.startupBlocks = modified;
  }

  function refreshStats() {
    U.stampedCount = SITES.filter(function (s) { return s.stamped; }).length;
    U.siteCenters = SITES.map(function (s) {
      return { name: s.name, index: s.idx, x: s.x, z: s.z, radius: DISC ? +rad(s.x, s.z).toFixed(1) : null, base: s.base, stamped: s.stamped, saved: s.saved, stampMs: s.stampMs, blocks: s.blocks };
    });
    var mn = Infinity, mx = 0;
    for (var i = 0; i < ORDER.length; i++) {
      var p = PLAN[ORDER[i]];
      var r = rad(p.x, p.z);
      if (r < mn) mn = r;
      if (r > mx) mx = r;
    }
    U.minRadius = isFinite(mn) ? +mn.toFixed(1) : null;
    U.maxRadius = mx ? +mx.toFixed(1) : null;
    var pts = [];
    for (var j = 0; j < SITES.length; j++) {
      var s = SITES[j];
      pts.push({ kind: 'realm', site: s.name, index: j, x: s.x, y: s.base, z: s.z });
      if (!s.stamped) continue;
      if (s.lookout) pts.push({ kind: 'lookout', site: s.name, index: j, x: s.lookout[0], y: s.lookout[1], z: s.lookout[2] });
      var mo = s.monoliths || [];
      for (var m = 0; m < mo.length; m++) pts.push({ kind: 'monolith', site: s.name, index: j, x: mo[m][0], y: mo[m][1], z: mo[m][2] });
    }
    U.points = pts;
    U.blocksModified = modified;
    U.outsideCells = outsideN;
    U.chunksDirtied = Object.keys(TOUCH).length;
    U.drawCalls = 0; U.lights = 0;
  }

  function stampSite(i, forceWrite) {
    var s = SITES[i];
    if (!s || s.stamped) return false;
    var t0 = Date.now();
    var before = modified;
    var startOrder = ORDER.length;
    planSite(s, i);
    var write = forceWrite ? true : !s.saved;
    for (var k = startOrder; k < ORDER.length; k++) applyColumn(PLAN[ORDER[k]], write);
    s.stamped = 1;
    s.blocks = modified - before;
    s.stampMs = Date.now() - t0;
    if (write) {
      var mask = savedMask() | (1 << i);
      writeMask(mask);
      U.savedMask = mask;
    }
    refreshStats();
    return true;
  }

  function ensurePrepared() {
    sync();
    if (!ready()) return false;
    if (!U.built || lastWorld !== world) prepare();
    return true;
  }
  function stampAllForTest() {
    try {
      if (isOff()) return 0;
      if (!ensurePrepared()) return 0;
      var n = 0;
      for (var i = 0; i < SITES.length; i++) if (stampSite(i)) n++;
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
    for (var i = 0; i < SITES.length; i++) {
      var s = SITES[i];
      if (s.stamped) continue;
      if (Math.hypot(p[0] - s.x, p[1] - s.z) <= PROX) stampSite(i);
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
      if (opts && opts.stampAll) { for (var i = 0; i < SITES.length; i++) stampSite(i); return; }
      proximityStamp();
    } catch (e) { ERR('tick', e); }
  }

  function isMonolith(x, z) { return MONO[ck(Math.floor(x), Math.floor(z))] === 1; }
  function isCliffEdge(x, z) { return CLIFF[ck(Math.floor(x), Math.floor(z))] === 1; }

  function groundTop(x, z) {
    for (var y = H - 1; y >= 1; y--) { var b = getv(x, y, z); if (b && b !== WATER && !PLANTB[b] && !TREEB[b]) return y; }
    return SEA + 2;
  }
  function teleportTo(index) {
    try {
      sync(); buildSets();
      if (isOff()) return null;
      if (!ensurePrepared()) return null;
      if (!SITES.length) return null;
      var i = ((index | 0) % SITES.length + SITES.length) % SITES.length;
      stampSite(i);
      var s = SITES[i];
      var P = gv('P');
      var tgt = s.lookout || [s.x, s.base || SEA + 4, s.z];
      var vx = s.approachStart ? s.approachStart[0] : s.x, vz = s.approachStart ? s.approachStart[2] : s.z;
      var g = groundTop(Math.floor(vx), Math.floor(vz));
      if (P) {
        P.x = vx; P.z = vz; P.y = g + 3;
        var dx = tgt[0] - vx, dz = tgt[2] - vz, dy = (tgt[1] + 1) - (P.y + 1.6);
        P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      }
      return { index: i, site: s.name, target: { x: tgt[0], y: tgt[1], z: tgt[2] }, viewer: P ? { x: P.x, y: P.y, z: P.z } : null };
    } catch (e) { ERR('teleport', e); return null; }
  }

  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    o.points = U.points.slice();
    o.siteCenters = U.siteCenters.slice();
    try { return JSON.parse(JSON.stringify(o)); } catch (_) { return o; }
  };
  U.isMonolith = isMonolith;
  U.isCliffEdge = isCliffEdge;
  U.teleportTo = teleportTo;
  U.stampAllForTest = stampAllForTest;
  U.disable = function () { U.liveDisabled = 1; U.enabled = 0; };
  U.enable = function () { U.liveDisabled = 0; U.enabled = 1; tick(); };
  U.tick = tick;

  try { WIN.setTimeout(tick, 1800); } catch (_) {}
  try { WIN.setInterval(tick, 5000); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
