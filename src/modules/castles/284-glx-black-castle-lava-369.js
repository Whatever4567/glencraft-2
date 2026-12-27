
/* GLX-BLACK-CASTLE-LAVA-369: Black Skeleton Castle volcanic lava valley.
   Dark concentric stepped volcanic terraces (native blocks, 0 draw calls) around the
   Hawthorn Scrub / Black Skeleton Castle valley, plus glowing molten lava rivers and
   branching magma fissures as ONE merged vertex-coloured mesh, plus ONE optional
   THREE.Points draw of drifting embers above the lava. Ground, terraces and lava only.
   Budget: <= 2 draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noBlackCastleLava369=1, window.__noBlackCastleLava369, localStorage.glen_noblackcastlelava369 === '1'. */
(function glxBlackCastleLava369(WIN) {
  'use strict';
  if (!WIN || WIN.__blackCastleLava369) return;

  var U = WIN.__blackCastleLava369 = {
    ver: 'black-castle-lava-369-1', enabled: 1, built: 0, runs: 0, ticks: 0, alreadyApplied: 0,
    markerWritten: 0, terracedHills: 0, terraceRings: 0, lavaRivers: 0, lavaBranches: 0,
    lavaCells: 0, lavaQuads: 0, emberCount: 0, blocksModified: 0, chunksDirtied: 0, outsideCells: 0,
    drawCalls: 0, lights: 0, minSpawnDist: null, minCastleClearance: null, minBlackCastleDist: null,
    roadCellsSkipped: 0, valleyCenter: null, mapMode: '', hiddenUnderground: 0, emberVisible: 0,
    liveDisabled: 0, meshesBuilt: 0, points: [], err: null, ms: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  var _qsOff369 = false, _lsOff369 = false;
  try { _qsOff369 = typeof location !== 'undefined' && /[?&]noBlackCastleLava369=1/.test(location.search || ''); } catch (_) {}
  try { _lsOff369 = typeof localStorage !== 'undefined' && !!localStorage && localStorage.getItem('glen_noblackcastlelava369') === '1'; } catch (_) {}
  function isOff() {
    if (U.liveDisabled || _qsOff369 || _lsOff369) return true;
    try { if (WIN.__noBlackCastleLava369) return true; } catch (_) {}
    return false;
  }

  function G(name) { try { return WIN[name]; } catch (_) { return undefined; } }
  function gv(name) {
    /* indirect eval reads the game's global lexical bindings (let/const/var) */
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    return G(name);
    try {
      switch (name) {
        case 'W': return typeof W !== 'undefined' ? W : undefined;
        case 'H': return typeof H !== 'undefined' ? H : undefined;
        case 'D': return typeof D !== 'undefined' ? D : undefined;
        case 'T': return typeof T !== 'undefined' ? T : undefined;
        case 'world': return typeof world !== 'undefined' ? world : undefined;
        case 'P': return typeof P !== 'undefined' ? P : undefined;
        case 'scene': return typeof scene !== 'undefined' ? scene : undefined;
        case 'started': return typeof started !== 'undefined' ? started : undefined;
        case 'DIM': return typeof DIM !== 'undefined' ? DIM : undefined;
        case 'SEA': return typeof SEA !== 'undefined' ? SEA : undefined;
      }
    } catch (_) {}
    return G(name);
  }

  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  var W = 320, H = 90, D = 320, SEA = 31, T = null, world = null;
  function sync() {
    W = gv('W') || 320; H = gv('H') || 90; D = gv('D') || 320; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 31;
  }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { if (typeof getB === 'function') return getB(x, y, z) || 0; } catch (_) {}
    try { var e = WIN.__c320; if (e && e.edits) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    return 0;
  }

  var NAT = {}, PLANTB = {}, TREEB = {};
  var SLATE = 152, DEEP = 133, OBSID = 189, BASALT = 193, COBBLE = 12, MARK = 189;
  function buildSets() {
    NAT = {}; PLANTB = {}; TREEB = {};
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    DEEP = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133;
    OBSID = T.OBSIDIAN !== undefined ? T.OBSIDIAN : 189;
    BASALT = T.BASALT !== undefined ? T.BASALT : DEEP;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    MARK = OBSID;
    [T.GRASS, T.DIRT, T.STONE, T.HEATHER, T.WATER, T.SAND, T.PEAT, T.COBBLE, T.MOSSYBRICK, T.MUD,
      T.SANDSTONE, T.DEEPSLATE, T.GRAVEL, T.SNOW, T.PACKSNOW, T.SLATE, T.PODZOL, T.COALORE, T.IRONORE,
      T.COPPERORE, T.GOLDORE, T.OBSIDIAN, T.BASALT, T.LAVA, 142, 144, 202, 238, 239, 134].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, 238, 239, 134].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) { TREEB[i] = 1; NAT[i] = 1; } } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) { TREEB[j] = 1; NAT[j] = 1; } } catch (_) {}
    [T.LOG, T.LEAVES, T.ROTLOG, T.ROTLEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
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
    if (TREEB[o]) return false;
    if (o && !NAT[o] && !PLANTB[o]) return false;
    if (inStored(x, z)) {
      if (!world) return false;
      world[ID(x, y, z)] = v;
      try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
    } else {
      var ok = false;
      try { if (typeof setB === 'function') { setB(x, y, z, v); ok = true; } } catch (_) {}
      try {
        var e = WIN.__c320;
        if (e && e.edits && e.edits.get(x + ',' + y + ',' + z) !== v) { e.edits.set(x + ',' + y + ',' + z, v); e.dirty = 1; ok = true; }
      } catch (_) {}
      if (!ok) return false;
      outsideN++;
    }
    modified++;
    TOUCH[Math.floor(x / 26) + ',' + Math.floor(z / 26)] = 1;
    return true;
  }

  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }

  /* ---------- locate the valley ---------- */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() { return ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2; }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale(); return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function blackCastle() {
    try { var cs = (typeof g9castles !== 'undefined' && g9castles) || []; for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i][0] === 'black') return [+cs[i][1], +cs[i][2]]; } catch (_) {}
    try { var G6 = WIN.__gb6; if (G6 && typeof G6.blackC === 'function') { var b = G6.blackC(); if (b && b.length >= 3) return [+b[1], +b[2]]; } } catch (_) {}
    return null;
  }
  /* v1.2.390: the lava valley ALWAYS follows the live Black Skeleton Castle, with no distance cap.
     Order: Skulpter's seated hawthorn castle site (when that pack is on and built),
     then the castle marker g9castles / __gb6 (kept in step with __discMap364.blackAt by the disc map),
     then __discMap364.blackAt, then the 1:1 hawthorn_scrub centre, then the previous -340*s / +800*s target. */
  function pairXZ(p) {
    if (!p || typeof p.length !== 'number' || p.length < 2) return null;
    var x = +p[0], z = +p[1];
    if (!isFinite(x) || !isFinite(z)) return null;
    return [Math.round(x), Math.round(z)];
  }
  function skulpterSite() {
    try {
      var hc = WIN.__hawthornCastle390;
      if (!hc || !hc.site || hc.enabled === 0) return null;
      if (!hc.built && !hc.siteReady) return null;
      try { if (WIN.__noHawthornCastle390) return null; } catch (_) {}
      return pairXZ(hc.site);
    } catch (_) { return null; }
  }
  function discBlackAt() {
    try { var dm = WIN.__discMap364; if (dm && dm.on !== 0 && dm.blackAt) return pairXZ(dm.blackAt); } catch (_) {}
    return null;
  }
  function hawthornCenter() {
    try {
      var dm = WIN.__discMap364;
      if (dm && dm.on !== 0 && typeof dm.hawthornCenter390 === 'function') return pairXZ(dm.hawthornCenter390());
    } catch (_) {}
    return null;
  }
  function liveCastle() {
    var sk = skulpterSite();
    if (sk) { U.centerSource = 'hawthornCastle390'; return sk; }
    var bc = blackCastle();
    var ba = discBlackAt();
    if (bc && isFinite(bc[0]) && isFinite(bc[1])) {
      var bcr = [Math.round(bc[0]), Math.round(bc[1])];
      /* an unmoved legacy marker that disagrees with the published blackAt yields to blackAt */
      var dm = null; try { dm = WIN.__discMap364; } catch (_) {}
      if (ba && dm && dm.blackMoved === 0 && Math.hypot(bcr[0] - ba[0], bcr[1] - ba[1]) >= 20) { U.centerSource = 'discBlackAt'; return ba; }
      U.centerSource = 'blackCastle';
      return bcr;
    }
    if (ba) { U.centerSource = 'discBlackAt'; return ba; }
    return null;
  }
  function valleyCenter() {
    if (discOn()) {
      var live = liveCastle();
      if (live) { U.mapMode = 'disc'; return live; }
      var hc = hawthornCenter();
      if (hc) { U.mapMode = 'disc'; U.centerSource = 'hawthornCenter'; return hc; }
      var c = discCenter(), s = discScale();
      var t = [Math.round(c[0] - 340 * s), Math.round(c[1] + 800 * s)];
      var bc = blackCastle();
      if (bc && Math.hypot(bc[0] - t[0], bc[1] - t[1]) < 20) t = [Math.round(bc[0]), Math.round(bc[1])];
      U.mapMode = 'disc'; U.centerSource = 'legacy';
      return t;
    }
    var b2 = blackCastle();
    if (b2) { U.mapMode = 'castle'; return [Math.round(b2[0]), Math.round(b2[1])]; }
    U.mapMode = 'fallback';
    return null;
  }

  function castles(vc) {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({ k: String(c[0]), x: +c[1], z: +c[2] }); }
    } catch (_) {}
    try {
      var G6 = WIN.__gb6, bc = G6 && typeof G6.blackC === 'function' ? G6.blackC() : null;
      if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({ k: 'black', x: +bc[1], z: +bc[2] });
    } catch (_) {}
    return out;
  }
  function spawnXZ() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length >= 3) return [g9spawn[0], g9spawn[2]]; } catch (_) {}
    try { var dm = WIN.__discMap364; if (dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }

  /* ---------- layout ---------- */
  var VC = null, K = 1, KEEP = 40, OUTER = 78, CS = [], SP = null;
  var LAVA = {};          /* colKey -> surface y */
  var PATHS = [];         /* polylines of [x, z, y] */
  var BASE = SEA + 4;
  function ck(x, z) { return x + ',' + z; }

  function colTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || b === T.WATER || PLANTB[b] || TREEB[b]) continue;
      return y;
    }
    return -1;
  }
  function colBlocked(x, z) {
    /* tree or built column: leave it alone */
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b) continue;
      if (TREEB[b]) return true;
      if (!NAT[b] && !PLANTB[b]) return true;
      if (isPlaced(x, y, z)) return true;
    }
    return false;
  }

  function castleOK(x, z) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) {
      var c = CS[i];
      var d = Math.hypot(x - c.x, z - c.z);
      if (c.k === 'black' && VC && Math.hypot(c.x - VC[0], c.z - VC[1]) < 24) continue; /* the valley's own castle uses KEEP */
      var need = 24;
      if (d < need) return false;
      if (d - need < m) m = d - need;
    }
    return true;
  }
  function spawnOK(x, z) { return !SP || Math.hypot(x - SP[0], z - SP[1]) >= 36; }

  function ringR(base, a, wob, ph) { return base + wob * Math.sin(a * 3 + ph) + wob * 0.5 * Math.sin(a * 7 - ph * 1.3); }

  function planPaths() {
    PATHS = [];
    /* outer lava moat ring around the fortress base */
    var moat = [];
    var n = Math.max(48, Math.round(2 * Math.PI * 45 * K));
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2;
      var r = ringR(45 * K, a, 1.4 * K, 0.7);
      moat.push([VC[0] + Math.cos(a) * r, VC[1] + Math.sin(a) * r]);
    }
    PATHS.push({ pts: moat, kind: 'moat', w: 1.7 * K });
    /* second river winding between the outer terraces, broken into arcs */
    var arcs = [[0.25, 2.35], [2.75, 4.9]];
    for (var q = 0; q < arcs.length; q++) {
      var pts = [], m = Math.max(20, Math.round((arcs[q][1] - arcs[q][0]) * 46 * K / 1.2));
      for (var j = 0; j <= m; j++) {
        var aa = arcs[q][0] + (arcs[q][1] - arcs[q][0]) * j / m;
        var rr = ringR(56.5 * K, aa, 1.8 * K, 2.1 + q);
        pts.push([VC[0] + Math.cos(aa) * rr, VC[1] + Math.sin(aa) * rr]);
      }
      PATHS.push({ pts: pts, kind: 'river', w: 1.5 * K });
    }
    /* branching magma fissures running outward between the hills */
    var outs = [0.55, 1.75, 2.95, 4.2, 5.35];
    for (var o = 0; o < outs.length; o++) {
      var bp = [], steps = 16;
      for (var k2 = 0; k2 <= steps; k2++) {
        var f = k2 / steps;
        var rad = (46.5 + f * 30) * K;
        var ang = outs[o] + 0.22 * Math.sin(f * 5.2 + o * 1.7) + 0.08 * Math.sin(f * 11 + o);
        bp.push([VC[0] + Math.cos(ang) * rad, VC[1] + Math.sin(ang) * rad]);
      }
      PATHS.push({ pts: bp, kind: 'branch', w: (1.25 - 0.45 * 0) * K });
      /* small side crack off each branch */
      var sp2 = [], s0 = 0.45;
      var bx = VC[0] + Math.cos(outs[o]) * (46.5 + s0 * 30) * K, bz = VC[1] + Math.sin(outs[o]) * (46.5 + s0 * 30) * K;
      for (var s3 = 0; s3 <= 7; s3++) {
        var ff = s3 / 7;
        sp2.push([bx + Math.cos(outs[o] + 1.15) * ff * 11 * K + Math.sin(ff * 6) * 0.8, bz + Math.sin(outs[o] + 1.15) * ff * 11 * K]);
      }
      PATHS.push({ pts: sp2, kind: 'crack', w: 0.85 * K });
    }
  }

  function distSeg(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    var t = ((px - ax) * dx + (pz - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }
  function lavaDist(x, z) {
    var best = Infinity, bw = 1;
    for (var p = 0; p < PATHS.length; p++) {
      var pts = PATHS[p].pts;
      for (var i = 0; i < pts.length - 1; i++) {
        var d = distSeg(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) - PATHS[p].w;
        if (d < best) { best = d; bw = PATHS[p].w; }
      }
    }
    return best;
  }

  /* terrace profile: stepped rings rising outward from the valley floor */
  function terraceLevel(r) {
    var rr = r / K;
    if (rr < 49.5) return 0;
    if (rr < 54.5) return 1;
    if (rr < 59.5) return 2;
    if (rr < 65) return 3;
    if (rr < 71) return 4;
    return 5;
  }

  function plan() {
    LAVA = {};
    var R = Math.ceil(OUTER) + 2;
    var cand = {};
    for (var x = VC[0] - R; x <= VC[0] + R; x++) for (var z = VC[1] - R; z <= VC[1] + R; z++) {
      var r = Math.hypot(x - VC[0], z - VC[1]);
      if (r < KEEP || r > OUTER) continue;
      if (lavaDist(x + 0.5, z + 0.5) <= 0) cand[ck(x, z)] = 1;
    }
    return cand;
  }

  function allowed(x, z) {
    var r = Math.hypot(x - VC[0], z - VC[1]);
    if (r < KEEP) return false;
    if (!spawnOK(x, z)) return false;
    if (!castleOK(x, z)) return false;
    if (onRoad(x, z)) { U.roadCellsSkipped++; return false; }
    return true;
  }

  function medianBase() {
    var vals = [];
    for (var i = 0; i < 72; i++) {
      var a = i / 72 * Math.PI * 2;
      var x = Math.round(VC[0] + Math.cos(a) * (KEEP - 2)), z = Math.round(VC[1] + Math.sin(a) * (KEEP - 2));
      var t = colTop(x, z);
      if (t > 1 && getv(x, t, z) !== T.WATER) vals.push(t);
    }
    if (!vals.length) return SEA + 4;
    vals.sort(function (a, b) { return a - b; });
    return vals[vals.length >> 1];
  }

  var MINSP = Infinity, MINCC = Infinity, MINBC = Infinity;
  function noteDist(x, z) {
    if (SP) { var ds = Math.hypot(x - SP[0], z - SP[1]); if (ds < MINSP) MINSP = ds; }
    var db = Math.hypot(x - VC[0], z - VC[1]); if (db < MINBC) MINBC = db;
    for (var i = 0; i < CS.length; i++) {
      var c = CS[i];
      if (c.k === 'black' && Math.hypot(c.x - VC[0], c.z - VC[1]) < 24) continue;
      var d = Math.hypot(x - c.x, z - c.z); if (d < MINCC) MINCC = d;
    }
  }

  function clearAbove(x, z, from) {
    for (var y = from; y <= Math.min(H - 4, from + 6); y++) {
      var b = getv(x, y, z);
      if (!b) continue;
      if (PLANTB[b] || NAT[b]) { if (!TREEB[b]) put(x, y, z, 0); }
    }
  }

  function sculpt(write) {
    var lavaCand = plan();
    BASE = medianBase();
    var rivers = 0, branches = 0;
    for (var p = 0; p < PATHS.length; p++) { if (PATHS[p].kind === 'branch' || PATHS[p].kind === 'crack') branches++; else rivers++; }
    U.lavaRivers = rivers; U.lavaBranches = branches;
    var lavaN = 0, terr = 0, rings = {};
    var R = Math.ceil(OUTER) + 1;
    var surfTop = Math.min(H - 8, BASE + 5);
    for (var x = VC[0] - R; x <= VC[0] + R; x++) for (var z = VC[1] - R; z <= VC[1] + R; z++) {
      var r = Math.hypot(x - VC[0], z - VC[1]);
      if (r < KEEP || r > OUTER) continue;
      if (!allowed(x, z)) continue;
      var top = colTop(x, z);
      if (top < 2) continue;
      if (getv(x, top, z) === T.WATER) continue;
      if (colBlocked(x, z)) continue;
      var isL = !!lavaCand[ck(x, z)];
      noteDist(x, z);
      if (isL) {
        var lvl = terraceLevel(r);
        var bed = Math.max(2, Math.min(top, BASE + lvl) - 1);
        if (bed > BASE + lvl - 1) bed = BASE + lvl - 1;
        if (write) {
          for (var y = top; y > bed; y--) { var bb = getv(x, y, z); if (bb && !TREEB[bb]) put(x, y, z, 0); }
          put(x, bed, z, OBSID);
          /* dark crust rim on the channel lip is handled by neighbours */
          clearAbove(x, z, bed + 1);
        }
        LAVA[ck(x, z)] = bed + 1;
        lavaN++;
        continue;
      }
      var L = terraceLevel(r);
      var target = Math.min(H - 8, BASE + L);
      rings[L] = 1;
      if (write) {
        if (top < target) {
          for (var yy = top + 1; yy <= target; yy++) put(x, yy, z, yy === target ? capBlock(L, x, z) : (L >= 3 ? DEEP : SLATE));
        } else if (top > target) {
          for (var y2 = top; y2 > target; y2--) { var b2 = getv(x, y2, z); if (b2 && !TREEB[b2]) put(x, y2, z, 0); }
        }
        var capNow = getv(x, target, z);
        if (capNow !== capBlock(L, x, z) && (!capNow || NAT[capNow])) put(x, target, z, capBlock(L, x, z));
        clearAbove(x, z, target + 1);
      }
      terr++;
    }
    U.lavaCells = lavaN;
    U.terraceCells = terr;
    U.terraceRings = Object.keys(rings).length;
    U.terracedHills = U.terraceRings;
  }
  function capBlock(L, x, z) {
    var h = hsh(x, z, 3);
    if (L === 0) return h > 0.7 ? DEEP : OBSID;
    if (L === 1) return h > 0.75 ? DEEP : SLATE;
    if (L === 2) return h > 0.8 ? BASALT : SLATE;
    if (L === 3) return h > 0.7 ? SLATE : DEEP;
    if (L === 4) return h > 0.6 ? DEEP : BASALT;
    return h > 0.5 ? DEEP : COBBLE;
  }

  /* ---------- meshes ---------- */
  var lavaMesh = null, emberPts = null, lavaMat = null, emberMat = null, hooked = false;
  function TH() { return WIN.THREE; }

  function buildLavaGeo(TR) {
    var pos = [], col = [], idx = [];
    var quads = 0;
    for (var p = 0; p < PATHS.length; p++) {
      var P0 = PATHS[p], pts = P0.pts, w = P0.w + 0.15;
      /* resample */
      var rs = [];
      for (var i = 0; i < pts.length - 1; i++) {
        var ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        var L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.0));
        for (var s = 0; s < n; s++) rs.push([ax + (bx - ax) * s / n, az + (bz - az) * s / n]);
      }
      rs.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
      var lanes = [-1, -0.45, 0, 0.45, 1];
      var base = pos.length / 3, rows = 0, dist = 0;
      for (var k = 0; k < rs.length; k++) {
        var pr = rs[Math.max(0, k - 1)], nx = rs[Math.min(rs.length - 1, k + 1)];
        var tx = nx[0] - pr[0], tz = nx[1] - pr[1], tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        var cx = rs[k][0], cz = rs[k][1];
        var key = ck(Math.floor(cx), Math.floor(cz));
        var sy = LAVA[key];
        if (sy === undefined) {
          /* nearest lava cell */
          var fx = Math.floor(cx), fz = Math.floor(cz), found = false;
          for (var rr = 1; rr <= 3 && !found; rr++) for (var dx = -rr; dx <= rr && !found; dx++) for (var dz = -rr; dz <= rr && !found; dz++) {
            var v = LAVA[ck(fx + dx, fz + dz)]; if (v !== undefined) { sy = v; found = true; }
          }
          if (sy === undefined) sy = BASE + terraceLevel(Math.hypot(cx - VC[0], cz - VC[1]));
        }
        if (k > 0) dist += Math.hypot(cx - rs[k - 1][0], cz - rs[k - 1][1]);
        for (var l = 0; l < lanes.length; l++) {
          var o = lanes[l] * w;
          pos.push(cx - tz * o, sy + 0.06, cz + tx * o);
          var e = Math.abs(lanes[l]);
          var crust = hsh(Math.floor(dist * 1.3), p, 5) > 0.86 ? 1 : 0;
          if (e < 0.2) col.push(crust ? 0.55 : 1.0, crust ? 0.32 : 0.93, crust ? 0.12 : 0.42, dist);
          else if (e < 0.6) col.push(crust ? 0.45 : 1.0, crust ? 0.2 : 0.58, crust ? 0.08 : 0.12, dist);
          else col.push(0.20, 0.07, 0.05, dist);
        }
        rows++;
      }
      for (var q = 0; q < rows - 1; q++) for (var l2 = 0; l2 < lanes.length - 1; l2++) {
        var a0 = base + q * lanes.length + l2, b0 = a0 + 1, c0 = a0 + lanes.length, d0 = c0 + 1;
        idx.push(a0, c0, b0, b0, c0, d0);
        quads += 2;
      }
    }
    var g = new TR.BufferGeometry();
    g.setAttribute('position', new TR.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new TR.Float32BufferAttribute(col, 4));
    g.setIndex(idx);
    U.lavaQuads = quads;
    return g;
  }

  function lavaMaterial(TR) {
    return new TR.ShaderMaterial({
      vertexColors: true, side: TR.DoubleSide, fog: true,
      uniforms: TR.UniformsUtils.merge([TR.UniformsLib.fog, { uTime: { value: 0 } }]),
      vertexShader: 'varying vec3 vC; varying float vD;\n#include <fog_pars_vertex>\n' +
        'void main(){ vC = color.rgb; vD = color.a; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float uTime; varying vec3 vC; varying float vD;\n#include <fog_pars_fragment>\n' +
        'void main(){ float flow = 0.5 + 0.5 * sin(vD * 0.9 - uTime * 1.6); float pulse = 0.86 + 0.14 * sin(uTime * 2.1 + vD * 0.25);' +
        ' vec3 c = vC * pulse * (0.9 + 0.22 * flow); gl_FragColor = vec4(c, 1.0);\n#include <fog_fragment>\n}'
    });
  }

  function buildEmbers(TR) {
    var keys = Object.keys(LAVA), pos = [], phase = [];
    var n = Math.min(420, Math.max(0, keys.length * 2));
    for (var i = 0; i < n; i++) {
      var k = keys[Math.floor(hsh(i, 7, 9) * keys.length)];
      if (k === undefined) break;
      var xz = k.split(','), x = +xz[0], z = +xz[1];
      pos.push(x + hsh(i, 1, 2), LAVA[k] + 0.3, z + hsh(i, 3, 4));
      phase.push(hsh(i, 5, 6) * 6.283, 4 + hsh(i, 8, 9) * 7, 0.6 + hsh(i, 2, 8));
    }
    var g = new TR.BufferGeometry();
    g.setAttribute('position', new TR.Float32BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new TR.Float32BufferAttribute(phase, 3));
    U.emberCount = pos.length / 3;
    return g;
  }
  function emberMaterial(TR) {
    return new TR.ShaderMaterial({
      transparent: true, depthWrite: false, blending: TR.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uPix: { value: 1 } },
      vertexShader: 'attribute vec3 aPhase; uniform float uTime; uniform float uPix; varying float vA;' +
        'void main(){ float life = mod(uTime * 0.16 * aPhase.z + aPhase.x, 1.0); vec3 p = position;' +
        ' p.y += life * aPhase.y; p.x += sin(uTime * 0.7 + aPhase.x * 3.0) * 0.8; p.z += cos(uTime * 0.6 + aPhase.x * 2.0) * 0.8;' +
        ' vA = (1.0 - life) * smoothstep(0.0, 0.08, life); vec4 mv = modelViewMatrix * vec4(p, 1.0);' +
        ' gl_PointSize = clamp(90.0 * uPix / max(1.0, -mv.z), 1.5, 9.0) * (0.6 + 0.4 * aPhase.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard;' +
        ' float a = (1.0 - r) * vA; gl_FragColor = vec4(1.0, 0.55 + 0.35 * (1.0 - r), 0.15, a * 0.9); }'
    });
  }

  function dropMeshes() {
    try {
      var sc = gv('scene');
      [lavaMesh, emberPts].forEach(function (m) {
        if (!m) return;
        if (sc) sc.remove(m);
        try { if (m.geometry) m.geometry.dispose(); } catch (_) {}
        try { if (m.material) m.material.dispose(); } catch (_) {}
      });
    } catch (_) {}
    lavaMesh = null; emberPts = null; lavaMat = null; emberMat = null;
  }

  function ensureMeshes() {
    var TR = TH(), sc = gv('scene');
    if (!TR || !sc || !VC || !PATHS.length) return;
    try {
      if (!lavaMesh) {
        lavaMat = lavaMaterial(TR);
        lavaMesh = new TR.Mesh(buildLavaGeo(TR), lavaMat);
        lavaMesh.name = 'glxBlackCastleLava369';
        lavaMesh.frustumCulled = false;
        lavaMesh.renderOrder = 1;
        sc.add(lavaMesh);
      }
      if (!emberPts) {
        emberMat = emberMaterial(TR);
        emberPts = new TR.Points(buildEmbers(TR), emberMat);
        emberPts.name = 'glxBlackCastleEmbers369';
        emberPts.frustumCulled = false;
        sc.add(emberPts);
      }
      U.meshesBuilt = 1;
    } catch (e) { ERR('mesh', e); }
  }

  var _ugX = 1e9, _ugY = 1e9, _ugZ = 1e9, _ugVal = false, _ugT = 0;
  function underground() {
    try {
      var p = (typeof P !== 'undefined' && P) ? P : WIN.P;
      if (!p) return false;
      var px = Math.floor(p.x), py = Math.floor(p.y), pz = Math.floor(p.z);
      var now = typeof performance !== 'undefined' ? performance.now() : 0;
      if (px === _ugX && py === _ugY && pz === _ugZ && (now - _ugT) < 500) return _ugVal;
      if ((now - _ugT) < 250 && Math.abs(px - _ugX) <= 1 && Math.abs(pz - _ugZ) <= 1 && Math.abs(py - _ugY) <= 1) return _ugVal;
      _ugX = px; _ugY = py; _ugZ = pz; _ugT = now;
      if (p.y < SEA - 8) { _ugVal = true; return true; }
      var t = colTop(px, pz);
      _ugVal = (t > 0 && p.y < t - 6);
      return _ugVal;
    } catch (_) {}
    return false;
  }

  var t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
  function frame() {
    var off = isOff();
    var dim = false; try { var DM = (typeof DIM !== 'undefined' ? DIM : WIN.DIM); dim = !!(DM && DM.cur); } catch (_) {}
    var under = underground();
    U.hiddenUnderground = under ? 1 : 0;
    var show = !off && !dim && U.built;
    if (lavaMesh) lavaMesh.visible = !!show;
    var es = show && !under;
    if (emberPts) emberPts.visible = !!es;
    U.emberVisible = es ? 1 : 0;
    U.drawCalls = show ? (lavaMesh ? 1 : 0) + (es && emberPts ? 1 : 0) : 0;
    var t = ((typeof performance !== 'undefined' ? performance.now() : 0) - t0) / 1000;
    if (lavaMat) lavaMat.uniforms.uTime.value = t;
    if (emberMat) emberMat.uniforms.uTime.value = t;
  }

  function hook() {
    if (hooked) return;
    try {
      var sc = gv('scene'); if (!sc) return;
      var prev = sc.onBeforeRender;
      sc.onBeforeRender = function () {
        try { if (typeof prev === 'function') prev.apply(this, arguments); } catch (_) {}
        try { frame(); } catch (e) { ERR('frame', e); }
      };
      hooked = true;
    } catch (e) { ERR('hook', e); }
  }

  /* ---------- markers ---------- */
  function markerCells() { return [[7, 7], [W - 8, W - 8]]; }
  function hasMarker() {
    try { var m = markerCells(); if (m[1][1] >= D || m[1][0] >= W) return false; return world[ID(7, 0, 7)] === MARK && world[ID(W - 8, 0, W - 8)] === MARK; } catch (_) { return false; }
  }
  function writeMarker() {
    try { if (W - 8 >= D) return; world[ID(7, 0, 7)] = MARK; world[ID(W - 8, 0, W - 8)] = MARK; U.markerWritten = 1; } catch (_) {}
  }

  function ready() {
    sync();
    if (!world || !T) return false;
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    try { var DM = gv('DIM'); if (DM && DM.cur) return false; } catch (_) {}
    try { if (typeof cityGen !== 'undefined' && cityGen) return false; } catch (_) {}
    var dm = WIN.__discMap364;
    if (dm && dm.on !== 0 && W >= 600 && !dm.sample) return false;
    if (dm && dm.on !== 0 && W >= 600 && dm.blackMoved === 0 && blackCastle()) {
      var c = discCenter(), s = discScale(), bc = blackCastle();
      if (Math.hypot(bc[0] - (c[0] - 340 * s), bc[1] - (c[1] + 800 * s)) >= 20) {
        /* v1.2.390: do not stall forever on the old target; go ahead once the disc map has
           published the castle marker, or when the seated hawthorn castle exists. */
        var published = !!(dm.blackAt && isFinite(+dm.blackAt[0]) && isFinite(+dm.blackAt[1]));
        var seated = false;
        try { var hcs = WIN.__hawthornCastle390; seated = !!(hcs && hcs.site && (hcs.built || hcs.siteReady)); } catch (_) {}
        if (!published && !seated) return false;
      }
    }
    return true;
  }

  function recordPoints() {
    var pts = [{ kind: 'valley_center', x: VC[0], z: VC[1], y: BASE }];
    for (var p = 0; p < PATHS.length; p++) {
      var ps = PATHS[p].pts, step = Math.max(1, Math.floor(ps.length / 6));
      for (var i = 0; i < ps.length; i += step) pts.push({ kind: 'lava_' + PATHS[p].kind, x: Math.round(ps[i][0]), z: Math.round(ps[i][1]) });
    }
    var hr = [52, 57, 62, 68, 75];
    for (var h = 0; h < hr.length; h++) for (var q = 0; q < 4; q++) {
      var a = q * Math.PI / 2 + 0.4 + h * 0.3;
      pts.push({ kind: 'terrace_ring_' + (h + 1), x: Math.round(VC[0] + Math.cos(a) * hr[h] * K), z: Math.round(VC[1] + Math.sin(a) * hr[h] * K) });
    }
    U.points = pts;
    U.valleyCenter = [VC[0], VC[1]];
  }

  var seenWorld = null;
  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    buildSets();
    VC = valleyCenter();
    if (!VC) return;
    K = discOn() ? Math.max(0.7, Math.min(1.6, discScale())) : 1;
    KEEP = 40 * K; OUTER = 78 * K;
    CS = castles(VC); SP = spawnXZ();
    MINSP = Infinity; MINCC = Infinity; MINBC = Infinity; modified = 0; outsideN = 0; TOUCH = {};
    U.roadCellsSkipped = 0;
    planPaths();
    var already = hasMarker();
    sculpt(!already);
    U.alreadyApplied = already ? 1 : 0;
    if (!already && modified > 0) writeMarker();
    U.blocksModified = modified; U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
    U.minSpawnDist = isFinite(MINSP) ? +MINSP.toFixed(1) : null;
    U.minCastleClearance = isFinite(MINCC) ? +MINCC.toFixed(1) : null;
    U.minBlackCastleDist = isFinite(MINBC) ? +MINBC.toFixed(1) : null;
    recordPoints();
    U.built = 1; U.runs++;
    dropMeshes();
    ensureMeshes();
    hook();
    frame();
    U.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
  }

  function tick() {
    U.ticks++;
    try {
      if (isOff()) { U.enabled = 0; frame(); return; }
      U.enabled = 1;
      sync();
      if (!ready()) return;
      if (seenWorld === world && U.built) {
        if (!lavaMesh || !emberPts) { ensureMeshes(); hook(); }
        frame();
        return;
      }
      seenWorld = world;
      U.built = 0;
      run();
    } catch (e) { ERR('tick', e); }
  }

  function isLava(x, z) {
    try {
      if (!U.built || !VC) return false;
      x = Math.floor(x); z = Math.floor(z);
      return !!LAVA[ck(x, z)];
    } catch (_) { return false; }
  }
  function allowedSoft(x, z) { return spawnOK(x, z); }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.points = U.points.slice();
    o.lavaPathCount = PATHS.length;
    return o;
  };
  U.isLava = isLava;
  U.tick = tick;
  U.disable = function () { U.liveDisabled = 1; if (lavaMesh) lavaMesh.visible = false; if (emberPts) emberPts.visible = false; U.drawCalls = 0; };
  U.enable = function () { U.liveDisabled = 0; tick(); frame(); };

  try { setTimeout(tick, 1800); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
