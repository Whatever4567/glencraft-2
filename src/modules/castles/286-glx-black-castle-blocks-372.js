
/* GLX-BLACK-CASTLE-BLOCKS-372: Monumental Black Skeleton Castle built from REAL 1x1x1 Glencraft world blocks.
   Soaring 73-block-tall obsidian-black Gothic cathedral-fortress in a carved volcanic lava-river valley:
   - Stepped dark basalt crag & terraced volcanic hills with deep solid foundations (0 floating blocks)
   - Cascading 4-tier pyramid of 20 towers & 120+ needle-sharp Gothic spires, pinnacles & flying buttresses
   - Hollow 28-block-tall vaulted cathedral grand hall with ribbed columns, throne dais & deeply recessed crimson lancets
   - Walkable arched basalt causeway bridging organic branching molten lava rivers into the pointed-arch gatehouse
   - Walkable crenellated ramparts reached by courtyard stairs + tall gnarled dead black-wood hawthorns
   Uses Glencraft's native chunk mesher: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noBlackCastleBlocks372=1, window.__noBlackCastleBlocks372, localStorage.glen_noblackcastleblocks372 === '1'. */
(function glxBlackCastleBlocks372(WIN) {
  'use strict';
  if (!WIN || WIN.__blackCastleBlocks372) return;

  var U = WIN.__blackCastleBlocks372 = {
    ver: 'black-castle-blocks-372-3', enabled: 1, built: 0, runs: 0, ticks: 0, alreadyApplied: 0,
    blockCount: 0, castles: 0, towers: 0, spires: 0, windows: 0, trees: 0, lavaCells: 0, causewaySteps: 0,
    rampartCells: 0, hallCells: 0, outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, groundY: null, valleyY: null, floorY: null, topY: null,
    heightAboveValley: null, mapMode: '', placementMode: '', roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noBlackCastleBlocks372) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noBlackCastleBlocks372=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_noblackcastleblocks372') === '1') return true; } catch (_) {}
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

  /* ---------- native block palette ---------- */
  var OBS = 189, BLK = 248, BAS = 406, DRK = 405, DEEP = 133, SLATE = 152, COBBLE = 12, MAG = 208, LAVA = 52, WOOD = 138;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    OBS = T.OBSIDIAN !== undefined ? T.OBSIDIAN : 189;
    BLK = T.BLACKSTONE !== undefined ? T.BLACKSTONE : 248;
    BAS = T.BASALT !== undefined ? T.BASALT : (T.BASALTCOL !== undefined ? T.BASALTCOL : BLK);
    DRK = T.DARKSTONE !== undefined ? T.DARKSTONE : DEEP;
    DEEP = T.DEEPSLATE !== undefined ? T.DEEPSLATE : 133;
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    MAG = T.MAGMA !== undefined ? T.MAGMA : 208;
    LAVA = T.LAVA !== undefined ? T.LAVA : 52;
    WOOD = T.ROTLOG !== undefined ? T.ROTLOG : 138;
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[T.WATER !== undefined ? T.WATER : 5] = 1; LIQ[LAVA] = 1;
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
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && typeof dm.regionAt === 'function'); } catch (_) { return false; } }
  function discScale() { return ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2; }
  function discCenter() {
    try { var dm = WIN.__discMap364; if (dm && typeof dm.center === 'function') { var c = dm.center(); if (c && isFinite(c[0])) return [c[0], c[1]]; } } catch (_) {}
    var s = discScale(); return [(W >> 1) - 298 * s, (D >> 1) + 632 * s];
  }
  function blackCastle() {
    try { var cs = gv('g9castles') || []; for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i][0] === 'black') return [+cs[i][1], +cs[i][2]]; } catch (_) {}
    try { var G6 = WIN.__gb6; if (G6 && typeof G6.blackC === 'function') { var b = G6.blackC(); if (b && b.length >= 3) return [+b[1], +b[2]]; } } catch (_) {}
    return null;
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
  function earthLava(x, z) {
    try { var L = WIN.__blackCastleLava369; if (L && typeof L.isLava === 'function') return !!L.isLava(x, z); } catch (_) {}
    return false;
  }

  var SITE = null, CS = [], SP = null;
  var FOOT = 58; /* organic volcanic caldera + branching lava rivers radius */
  function roadHits(cx, cz) {
    var n = 0;
    for (var dx = -FOOT; dx <= FOOT; dx += 3) for (var dz = -FOOT; dz <= FOOT; dz += 3) if (dx * dx + dz * dz <= FOOT * FOOT && onRoad(cx + dx, cz + dz)) n++;
    return n;
  }
  function clearOfCastles(cx, cz, own) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) {
      var c = CS[i];
      if (own && Math.hypot(c.x - own[0], c.z - own[1]) < 3) continue;
      var d = Math.hypot(cx - c.x, cz - c.z);
      if (d < m) m = d;
    }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }

  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var target = null, own = null;
    if (discOn() && W >= 600) {
      var c = discCenter(), s = discScale();
      target = [Math.round(c[0] - 340 * s), Math.round(c[1] + 800 * s)];
      var bc = blackCastle();
      if (bc && Math.hypot(bc[0] - target[0], bc[1] - target[1]) < 20) target = [Math.round(bc[0]), Math.round(bc[1])];
      own = target;
      U.mapMode = 'disc';
    } else {
      var b2 = blackCastle();
      if (b2) { target = [Math.round(b2[0]), Math.round(b2[1])]; own = target; U.mapMode = 'castle'; }
      else {
        var px = SP ? SP[0] : W / 2, pz = SP ? SP[1] : D / 2;
        target = [Math.round(clamp(px - 75, FOOT + 4, W - FOOT - 5)), Math.round(clamp(pz + 75, FOOT + 4, D - FOOT - 5))];
        U.mapMode = 'fallback';
      }
    }
    var best = null;
    for (var r = 0; r <= 60 && !best; r += 4) {
      var n = r === 0 ? 1 : 16;
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2;
        var cx = Math.round(target[0] + Math.cos(a) * r), cz = Math.round(target[1] + Math.sin(a) * r);
        if (U.mapMode !== 'disc' && (cx < FOOT + 2 || cz < FOOT + 2 || cx > W - FOOT - 3 || cz > D - FOOT - 3)) continue;
        if (spawnDist(cx, cz) < 40) continue;
        if (clearOfCastles(cx, cz, own) < 40) continue;
        if (roadHits(cx, cz) > 0) continue;
        best = [cx, cz];
        break;
      }
    }
    if (!best) { best = target; U.placementMode = 'target_relaxed'; }
    else U.placementMode = (best[0] === target[0] && best[1] === target[1]) ? 'target' : 'target_shifted';
    U.minSpawnDist = +spawnDist(best[0], best[1]).toFixed(1);
    var cc = clearOfCastles(best[0], best[1], own);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return best;
  }

  /* ---------- blueprint state ---------- */
  var CX = 0, CZ = 0, G = 38, VY = 15, FY = 27, SKY = 88;
  var PLAN = new Map();      /* local key -> block id (0 = explicit air) */
  var KIND = new Map();      /* local key -> architectural kind */
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (y < 2 || y > SKY) return;
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind);
  }
  function Pg(x, y, z) { return PLAN.get(lk(Math.round(x), Math.round(y), Math.round(z))); }
  function AIR(x, y, z) { P(x, y, z, 0, 'air'); }

  function wallBlock(x, y, z, salt) {
    var h = hsh(x * 3 + y * 5, z * 3 - y * 2, salt || 5);
    if (h > 0.84) return BLK;
    if (h < 0.14) return DRK;
    return OBS;
  }
  function trimBlock(x, y, z) {
    return hsh(x + y, z - y, 17) > 0.45 ? BAS : BLK;
  }
  function cragBlock(x, y, z, top) {
    var h = hsh(x * 2, z * 2, y);
    if (y === top) return h > 0.72 ? BLK : (h > 0.36 ? BAS : DRK);
    return h > 0.65 ? DRK : (h > 0.25 ? BAS : DEEP);
  }

  /* ---------- volcanic caldera & organic winding lava river network ---------- */
  var RIVERS = [];
  var MOUNDS = [];
  function planVolcanicValley() {
    RIVERS = [];
    /* Dramatic organic branching molten lava rivers snaking across the terraced volcanic hills
       and climbing right out onto the outer volcanic slopes so they glow vividly from every angle! */
    var specs = [
      /* 4 main meandering volcanic rivers wrapping organically around the crag */
      { a0: 0.35, a1: 2.30, r0: 27, r1: 38, w0: 2.6, w1: 1.7, wob: 3.8, ph: 0.5 },
      { a0: 2.05, a1: 4.10, r0: 28, r1: 40, w0: 2.7, w1: 1.8, wob: 4.1, ph: 1.8 },
      { a0: 3.90, a1: 5.85, r0: 27, r1: 39, w0: 2.5, w1: 1.7, wob: 3.5, ph: 3.0 },
      { a0: 5.70, a1: 6.68, r0: 28, r1: 37, w0: 2.4, w1: 1.6, wob: 3.1, ph: 4.3 },
      /* 6 bold outward branching lava rivers climbing onto the stepped foreground & side hills */
      { a0: 0.72, a1: 1.15, r0: 30, r1: 55, w0: 2.5, w1: 1.3, wob: 3.4, ph: 0.2, branch: 1 },
      { a0: 1.78, a1: 2.28, r0: 31, r1: 56, w0: 2.6, w1: 1.3, wob: 3.6, ph: 1.4, branch: 1 },
      { a0: 2.78, a1: 3.32, r0: 30, r1: 54, w0: 2.4, w1: 1.2, wob: 3.2, ph: 2.6, branch: 1 },
      { a0: 3.82, a1: 4.38, r0: 31, r1: 55, w0: 2.5, w1: 1.3, wob: 3.5, ph: 3.8, branch: 1 },
      { a0: 4.88, a1: 5.42, r0: 30, r1: 54, w0: 2.4, w1: 1.2, wob: 3.1, ph: 5.0, branch: 1 },
      { a0: 5.95, a1: 6.45, r0: 30, r1: 53, w0: 2.3, w1: 1.2, wob: 2.9, ph: 0.9, branch: 1 },
      /* 4 secondary glowing magma forks snaking between the dark hillocks */
      { a0: 1.05, a1: 0.48, r0: 37, r1: 53, w0: 1.8, w1: 1.0, wob: 2.2, ph: 2.1, branch: 1 },
      { a0: 2.15, a1: 1.55, r0: 38, r1: 54, w0: 1.8, w1: 1.0, wob: 2.3, ph: 3.7, branch: 1 },
      { a0: 3.25, a1: 2.65, r0: 37, r1: 52, w0: 1.7, w1: 1.0, wob: 2.1, ph: 4.9, branch: 1 },
      { a0: 4.35, a1: 4.92, r0: 38, r1: 53, w0: 1.7, w1: 1.0, wob: 2.0, ph: 1.3, branch: 1 }
    ];
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i], pts = [], N = sp.branch ? 18 : 26;
      for (var k = 0; k <= N; k++) {
        var t = k / N;
        var ang = sp.a0 + (sp.a1 - sp.a0) * t;
        var rad = sp.r0 + (sp.r1 - sp.r0) * t + sp.wob * Math.sin(t * Math.PI * 2.2 + sp.ph) + (sp.wob * 0.38) * Math.cos(t * Math.PI * 4.0 - sp.ph);
        var hw = sp.w0 + (sp.w1 - sp.w0) * t + 0.35 * Math.sin(t * Math.PI * 5 + sp.ph);
        pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad, hw]);
      }
      RIVERS.push(pts);
    }
    /* 11 stepped dark volcanic hill mounds nestled between the branching lava rivers */
    MOUNDS = [
      [29, 23, 12, 7], [-30, 22, 12, 7], [39, 3, 13, 8], [-40, -2, 13, 8],
      [28, -28, 13, 8], [-29, -27, 12, 7], [0, -39, 14, 9],
      [18, 39, 11, 6], [-19, 38, 11, 6], [42, 28, 11, 6], [-42, 26, 11, 6]
    ];
  }

  function distSeg(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    var t = l2 > 1e-6 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }
  function riverInfo(lx, lz) {
    var best = 99, bestHw = 0;
    for (var i = 0; i < RIVERS.length; i++) {
      var pts = RIVERS[i];
      for (var k = 0; k < pts.length - 1; k++) {
        var d = distSeg(lx, lz, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]);
        var hw = (pts[k][2] + pts[k + 1][2]) * 0.5;
        if (d - hw < best - bestHw) { best = d; bestHw = hw; }
      }
    }
    return { d: best, hw: bestHw, inside: best <= bestHw, bank: best > bestHw && best <= bestHw + 1.6 };
  }

  function cragRadius(ang) {
    return 26.5 + 2.4 * Math.sin(ang * 3 + 0.5) + 1.6 * Math.sin(ang * 7 + 1.8) + 0.9 * Math.cos(ang * 11);
  }
  function cragTop(lx, lz) {
    var r = Math.hypot(lx, lz), ang = Math.atan2(lz, lx);
    var R = cragRadius(ang);
    if (r > R) return null;
    var f = r / R;
    var lv = Math.floor((1 - f) * 13.0 + 0.55 * Math.sin(ang * 5 + r * 0.28));
    lv = clamp(lv, 1, FY - VY);
    return VY + lv;
  }

  /* Organic irregular volcanic valley & terraced hills (no uniform circular edge!) */
  function valleyOuterR(ang) {
    return 53 + 5.2 * Math.sin(ang * 3 + 0.4) + 3.4 * Math.cos(ang * 5 - 0.8) + 2.1 * Math.sin(ang * 7 + 1.7);
  }
  function valleySurface(lx, lz, natY) {
    var r = Math.hypot(lx, lz), ang = Math.atan2(lz, lx);
    var rimOut = valleyOuterR(ang);
    if (r > rimOut) return null;
    var rimIn = 34 + 3.5 * Math.sin(ang * 4 + 0.9) + 1.8 * Math.cos(ang * 7);
    /* base volcanic floor + stepped dark hill mounds */
    var h = VY + 1 + Math.round(1.2 * Math.sin(lx * 0.13) + 1.2 * Math.cos(lz * 0.12));
    for (var i = 0; i < MOUNDS.length; i++) {
      var m = MOUNDS[i], dm = Math.hypot(lx - m[0], lz - m[1]);
      if (dm < m[2]) {
        var step = Math.floor((1 - dm / m[2]) * m[3] + 0.35 * Math.sin(dm * 0.75 + i));
        if (VY + 1 + step > h) h = VY + 1 + step;
      }
    }
    /* gentle stepped rise from volcanic basin out to surrounding terrain */
    if (r > rimIn) {
      var t = clamp((r - rimIn) / (rimOut - rimIn), 0, 1);
      var smooth = t * t * (3 - 2 * t);
      h = Math.round(h + (natY - h) * smooth);
    }
    return clamp(h, VY, Math.max(G + 6, natY));
  }

  /* ---------- fortress geometry: 4-tier cascading Gothic pyramid ---------- */
  /* Tier 1: Outer curtain bastion spire-turrets (reaching y ~ 50-54) */
  var OUTER_TURRETS = [
    [-12, 20, 2, 14, 13], [12, 20, 2, 14, 13],
    [-21, 12, 2, 13, 12], [21, 12, 2, 13, 12],
    [-23, -3, 2, 14, 13], [23, -3, 2, 14, 13],
    [-17, -17, 2, 14, 13], [17, -17, 2, 14, 13],
    [0, -23, 2, 16, 14]
  ];
  var CURTAIN_RING = [
    [-6, 22], [-12, 20], [-21, 12], [-23, -3], [-17, -17], [0, -23],
    [17, -17], [23, -3], [21, 12], [12, 20], [6, 22]
  ];

  /* Tier 2: Mid-tier cascading Gothic spires:
     - 4 Grand Inner Flanking Towers (7x7 shafts, soaring needle spires to y ~ 74-75!)
     - 4 Transept / Side Belfries (5x5 shafts, needle spires to y ~ 62-64!) */
  var MID_TOWERS = [
    [-13, 11, 3, 26, 21], [13, 11, 3, 26, 21],
    [-13, -11, 3, 27, 21], [13, -11, 3, 27, 21],
    [-18, 0, 2, 20, 17], [18, 0, 2, 20, 17],
    [-7, -17, 2, 19, 16], [7, -17, 2, 19, 16]
  ];

  var WINDOWS = 0, TOWERCOUNT = 0, SPIRECOUNT = 0, RAMP = [], HALL = [];

  function insideRing(x, z) {
    var inside = false;
    for (var i = 0, j = CURTAIN_RING.length - 1; i < CURTAIN_RING.length; j = i++) {
      var xi = CURTAIN_RING[i][0], zi = CURTAIN_RING[i][1], xj = CURTAIN_RING[j][0], zj = CURTAIN_RING[j][1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
    }
    if (Math.abs(x) <= 7 && z >= 18 && z <= 24) return true;
    return inside;
  }

  /* Razor-sharp Gothic needle spire: graceful long taper with chamfered corners,
     crisp dark-basalt crocket spikes on cardinal ridges, and a long 1x1 needle tip. */
  function gothicSpire(cx, cz, y0, tipY, w0, salt) {
    var tip = Math.min(SKY, tipY);
    var h = tip - y0 + 1;
    if (h < 3) { for (var yy = y0; yy <= tip; yy++) P(cx, yy, cz, OBS, 'spire'); SPIRECOUNT++; return tip; }
    var widths = [];
    for (var w = w0; w >= 1; w -= 2) widths.push(w);
    while (widths.length > h) widths.shift();
    var weights = [];
    for (var i = 0; i < widths.length; i++) {
      var ww = widths[i];
      if (ww === 1) weights.push(2.2);
      else if (ww === 3) weights.push(1.8);
      else if (ww === 5) weights.push(1.4);
      else weights.push(1.0);
    }
    var wsum = weights.reduce(function (a, b) { return a + b; }, 0);
    var y = y0;
    for (var t = 0; t < widths.length; t++) {
      var w2 = widths[t], hw = (w2 - 1) / 2;
      var n = (t === widths.length - 1) ? (tip - y + 1) : Math.max(1, Math.round(h * weights[t] / wsum));
      if (t < widths.length - 1 && y + n > tip - (widths.length - 1 - t)) n = Math.max(1, tip - (widths.length - 1 - t) - y);
      for (var k = 0; k < n && y <= tip; k++, y++) {
        for (var dx = -hw; dx <= hw; dx++) for (var dz = -hw; dz <= hw; dz++) {
          if (w2 >= 5 && Math.abs(dx) === hw && Math.abs(dz) === hw) continue;
          if (w2 >= 7 && (Math.abs(dx) + Math.abs(dz) >= hw * 2 - 1)) continue;
          var edge = Math.abs(dx) === hw || Math.abs(dz) === hw || w2 === 1;
          var b = (k === 0 && w2 > 1) ? BAS : (edge ? wallBlock(cx + dx, y, cz + dz, salt + 9) : BLK);
          if (w2 === 1 && y >= tip - 2) b = (y === tip ? BAS : OBS);
          P(cx + dx, y, cz + dz, b, 'spire');
        }
        /* gothic crocket spikes jutting on cardinal faces at base of 3x3..7x7 tiers */
        if (w2 >= 3 && w2 <= 7 && k === 0 && hw + 1 <= 4) {
          var c = hw + 1;
          P(cx + c, y, cz, BAS, 'spire'); P(cx - c, y, cz, BAS, 'spire');
          P(cx, y, cz + c, BAS, 'spire'); P(cx, y, cz - c, BAS, 'spire');
          if (y + 1 <= tip - 2) {
            P(cx + c, y + 1, cz, BLK, 'spire'); P(cx - c, y + 1, cz, BLK, 'spire');
            P(cx, y + 1, cz + c, BLK, 'spire'); P(cx, y + 1, cz - c, BLK, 'spire');
          }
        }
      }
    }
    SPIRECOUNT++;
    return tip;
  }

  function pinnacle(px, pz, y0, h) {
    var tip = Math.min(SKY, y0 + h - 1);
    for (var y = y0; y <= tip; y++) {
      P(px, y, pz, y === y0 ? BAS : (y === tip ? BAS : (y % 2 === 0 ? BLK : OBS)), 'pinnacle');
    }
    SPIRECOUNT++;
  }

  /* Deeply recessed, haunting crimson Gothic lancet window */
  function recessedLancet(wx, wz, nx, nz, y0, hw, h, deep) {
    var px = -nz, pz = nx;
    var inX = wx - nx, inZ = wz - nz;
    var in2X = wx - nx * 2, in2Z = wz - nz * 2;
    for (var a = -hw - 1; a <= hw + 1; a++) {
      P(wx + px * a, y0 - 1, wz + pz * a, BAS, 'sill');
    }
    for (var y = 0; y < h; y++) {
      for (var s = -1; s <= 1; s += 2) {
        P(wx + px * s * (hw + 1), y0 + y, wz + pz * s * (hw + 1), BLK, 'windowframe');
      }
      for (var b = -hw; b <= hw; b++) {
        var isMullion = (hw >= 1 && b === 0);
        var isTransom = (h >= 6 && y === Math.floor(h * 0.55));
        if (isMullion || isTransom) {
          P(wx + px * b, y0 + y, wz + pz * b, OBS, 'windowframe');
          P(inX + px * b, y0 + y, inZ + pz * b, MAG, 'window');
        } else {
          AIR(wx + px * b, y0 + y, wz + pz * b);
          P(inX + px * b, y0 + y, inZ + pz * b, MAG, 'window');
          if (deep) P(in2X + px * b, y0 + y, in2Z + pz * b, OBS, 'windowback');
        }
      }
    }
    var yy = y0 + h;
    if (hw >= 1) {
      P(wx - px * 2, yy, wz - pz * 2, BLK, 'windowframe'); P(wx + px * 2, yy, wz + pz * 2, BLK, 'windowframe');
      P(wx - px, yy, wz - pz, OBS, 'windowframe'); P(wx + px, yy, wz + pz, OBS, 'windowframe');
      AIR(wx, yy, wz); P(inX, yy, inZ, MAG, 'window');
      P(wx - px, yy + 1, wz - pz, BLK, 'windowframe'); P(wx + px, yy + 1, wz + pz, BLK, 'windowframe');
      P(wx, yy + 1, wz, BAS, 'windowframe'); P(inX, yy + 1, inZ, OBS, 'windowframe');
      P(wx, yy + 2, wz, BLK, 'windowframe');
    } else {
      P(wx - px, yy, wz - pz, BLK, 'windowframe'); P(wx + px, yy, wz + pz, BLK, 'windowframe');
      AIR(wx, yy, wz); P(inX, yy, inZ, MAG, 'window');
      P(wx, yy + 1, wz, BAS, 'windowframe');
      P(inX, yy + 1, inZ, OBS, 'windowframe');
    }
    WINDOWS++;
  }

  function gothicTower(tx, tz, hw, bodyH, spireH, salt) {
    var top = FY + bodyH;
    var base = VY - 10;
    for (var dx = -hw; dx <= hw; dx++) for (var dz = -hw; dz <= hw; dz++) {
      var edge = Math.abs(dx) === hw || Math.abs(dz) === hw;
      var corner = Math.abs(dx) === hw && Math.abs(dz) === hw;
      for (var y = base; y <= top; y++) {
        if (y <= FY) {
          P(tx + dx, y, tz + dz, y === FY ? (edge ? BLK : OBS) : cragBlock(tx + dx, y, tz + dz, -999), 'tower');
          continue;
        }
        if (edge) {
          var b = corner ? BLK : wallBlock(tx + dx, y, tz + dz, salt);
          if ((y - FY) % 6 === 0) b = BAS; /* crisp dark-basalt string courses */
          P(tx + dx, y, tz + dz, b, 'tower');
        } else {
          if ((y - FY) % 8 === 0) P(tx + dx, y, tz + dz, SLATE, 'towerfloor');
          else AIR(tx + dx, y, tz + dz);
        }
      }
      if (corner) {
        var ox = dx + Math.sign(dx), oz = dz + Math.sign(dz);
        var lim1 = top - 3, lim2 = top - 10;
        for (var y1 = base; y1 <= lim1; y1++) P(tx + ox, y1, tz + dz, y1 > FY && (y1 - FY) % 6 === 5 ? BAS : BLK, 'buttress');
        for (var y2 = base; y2 <= lim1 - 1; y2++) P(tx + dx, y2, tz + oz, y2 > FY && (y2 - FY) % 6 === 5 ? BAS : BLK, 'buttress');
        if (hw >= 3) {
          for (var y3 = base; y3 <= lim2; y3++) {
            P(tx + ox + Math.sign(dx), y3, tz + dz, y3 === lim2 ? BAS : OBS, 'buttress');
            P(tx + dx, y3, tz + oz + Math.sign(dz), y3 === lim2 ? BAS : OBS, 'buttress');
          }
          P(tx + ox, lim1 + 1, tz + dz, BAS, 'pinnacle');
          P(tx + dx, lim1, tz + oz, BAS, 'pinnacle');
        }
      }
    }
    var faces = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    var rows = bodyH >= 24 ? [7, 17] : (bodyH >= 15 ? [7] : [5]);
    for (var f = 0; f < 4; f++) {
      var nx = faces[f][0], nz = faces[f][1];
      for (var r = 0; r < rows.length; r++) {
        var wy = FY + rows[r];
        if (wy + 5 > top - 1) continue;
        recessedLancet(tx + nx * hw, tz + nz * hw, nx, nz, wy, 0, bodyH >= 24 ? 4 : 3, true);
      }
    }
    for (var dx2 = -hw; dx2 <= hw; dx2++) for (var dz2 = -hw; dz2 <= hw; dz2++) {
      var e2 = Math.abs(dx2) === hw || Math.abs(dz2) === hw;
      if (!e2) continue;
      var mer = ((dx2 + dz2 + 40) % 2 === 0);
      P(tx + dx2, top + 1, tz + dz2, mer ? BAS : OBS, 'crenel');
      if (Math.abs(dx2) === hw && Math.abs(dz2) === hw) pinnacle(tx + dx2, tz + dz2, top + 2, hw >= 3 ? 6 : 4);
    }
    for (var ax = -hw + 1; ax <= hw - 1; ax++) for (var az = -hw + 1; az <= hw - 1; az++) P(tx + ax, top, tz + az, BLK, 'roof');
    gothicSpire(tx, tz, top + 1, top + spireH, hw >= 3 ? 5 : 3, salt);
    TOWERCOUNT++;
  }

  function flyingButtress(px, pz, wx, wz, yPier, yWall) {
    var base = VY - 10;
    for (var y = base; y <= yPier; y++) {
      P(px, y, pz, y > FY && (y - FY) % 5 === 4 ? BAS : BLK, 'buttress');
      if (y <= yPier - 4) {
        var sx = Math.sign(px - wx), sz = Math.sign(pz - wz);
        if (sx) P(px + sx, y, pz, OBS, 'buttress');
        if (sz) P(px, y, pz + sz, OBS, 'buttress');
      }
    }
    pinnacle(px, pz, yPier + 1, 6);
    var steps = Math.max(4, Math.ceil(Math.hypot(wx - px, wz - pz) * 1.4));
    for (var i = 1; i < steps; i++) {
      var t = i / steps;
      var bx = Math.round(px + (wx - px) * t);
      var bz = Math.round(pz + (wz - pz) * t);
      var by = Math.round(yPier - 2 + (yWall - (yPier - 2)) * Math.sin(t * Math.PI * 0.5));
      P(bx, by, bz, BLK, 'buttress');
      P(bx, by + 1, bz, BAS, 'buttress');
      if (i % 3 === 0) P(bx, by + 2, bz, OBS, 'buttress');
    }
  }

  /* ---------- full fortress & volcanic valley blueprint ---------- */
  var WALL_COLS = {};
  var CAUSE = [];
  var LAVA_COLS = [];

  function buildPlan() {
    PLAN = new Map(); KIND = new Map(); WALL_COLS = {}; CAUSE = []; LAVA_COLS = [];
    WINDOWS = 0; TOWERCOUNT = 0; SPIRECOUNT = 0; RAMP = []; HALL = [];
    planVolcanicValley();

    var lx, lz, y;
    /* 1. Jagged stepped dark basalt crag rooted deep into the volcanic basin */
    for (lx = -30; lx <= 30; lx++) for (lz = -30; lz <= 30; lz++) {
      var ct = cragTop(lx, lz);
      if (ct === null) continue;
      var jt = (hsh(lx, lz, 11) > 0.90 && ct < FY - 1) ? 1 : 0;
      for (y = VY - 10; y <= ct + jt; y++) P(lx, y, lz, cragBlock(lx, lz, y, ct + jt), 'crag');
    }
    for (var k = 0; k < 54; k++) {
      var a = hsh(k, 1, 21) * Math.PI * 2, rr = 18 + hsh(k, 2, 21) * 9;
      var jx = Math.round(Math.cos(a) * rr), jz = Math.round(Math.sin(a) * rr);
      var t2 = cragTop(jx, jz);
      if (t2 === null || t2 >= FY - 1) continue;
      if (Math.abs(jx) <= 5 && jz > 14) continue;
      var hh = 2 + Math.floor(hsh(k, 3, 21) * 4);
      for (y = t2; y <= t2 + hh; y++) P(jx, y, jz, y === t2 + hh ? BAS : BLK, 'crag');
    }

    /* 2. Flatten inner courtyard plateau to FY & explicitly clear courtyard headroom */
    for (lx = -24; lx <= 24; lx++) for (lz = -24; lz <= 24; lz++) {
      if (!insideRing(lx, lz)) continue;
      for (y = VY - 10; y < FY; y++) if (Pg(lx, y, lz) === undefined) P(lx, y, lz, cragBlock(lx, y, lz, -999), 'crag');
      var pat = ((lx + lz + 100) % 4 === 0) ? BLK : (((lx - lz + 100) % 6 === 0) ? DRK : OBS);
      P(lx, FY, lz, pat, 'courtyard');
      for (y = FY + 1; y <= FY + 14; y++) AIR(lx, y, lz);
    }

    /* 3. Outer crenellated curtain walls */
    for (var r = 0; r < CURTAIN_RING.length - 1; r++) {
      var ax = CURTAIN_RING[r][0], az = CURTAIN_RING[r][1], bx = CURTAIN_RING[r + 1][0], bz = CURTAIN_RING[r + 1][1];
      var len = Math.hypot(bx - ax, bz - az), steps = Math.ceil(len * 2.2);
      var nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (var s = 0; s <= steps; s++) {
        var t = s / steps, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
        for (var o = -2; o <= 1; o++) {
          var qx = Math.round(px + nx * (o + 0.5)), qz = Math.round(pz + nz * (o + 0.5));
          WALL_COLS[qx + ',' + qz] = 1;
        }
      }
    }
    var wallTop = FY + 8;
    var nb4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var wk in WALL_COLS) {
      var wp = wk.split(','), wx = +wp[0], wz = +wp[1];
      var d0 = Math.hypot(wx, wz), outerE = false, innerE = false;
      for (var n = 0; n < 4; n++) {
        var mx = wx + nb4[n][0], mz = wz + nb4[n][1];
        if (WALL_COLS[mx + ',' + mz]) continue;
        if (Math.hypot(mx, mz) > d0) outerE = true; else innerE = true;
      }
      for (y = VY - 10; y <= wallTop; y++) {
        var bb = y <= FY ? (y === FY ? BLK : cragBlock(wx, y, wz, -999)) : (((y - FY) % 4 === 0) ? BAS : wallBlock(wx, y, wz, 3));
        P(wx, y, wz, bb, 'curtain');
      }
      if (outerE) {
        var mer = ((wx + wz + 100) % 2 === 0);
        P(wx, wallTop + 1, wz, mer ? BAS : OBS, 'crenel');
        if (mer) P(wx, wallTop + 2, wz, BLK, 'crenel');
      } else if (innerE) {
        P(wx, wallTop + 1, wz, ((wx + wz + 100) % 2 === 0) ? BLK : OBS, 'crenel');
      } else {
        P(wx, wallTop, wz, SLATE, 'rampart');
        for (var yr = wallTop + 1; yr <= wallTop + 3; yr++) AIR(wx, yr, wz);
        RAMP.push([wx, wallTop, wz]);
      }
    }

    /* 4. Grand Pointed-Arch Gothic Gatehouse at +Z (z = 19..24, x = -6..6) */
    var gz0 = 19, gz1 = 24;
    for (lx = -6; lx <= 6; lx++) for (lz = gz0; lz <= gz1; lz++) {
      for (y = VY - 10; y <= FY + 14; y++) {
        var gb = y <= FY ? (y === FY ? SLATE : cragBlock(lx, y, lz, -999)) : (((y - FY) % 5 === 0) ? BAS : wallBlock(lx, y, lz, 4));
        P(lx, y, lz, gb, 'gatehouse');
      }
    }
    for (lz = gz0 - 1; lz <= gz1 + 1; lz++) {
      for (lx = -1; lx <= 1; lx++) for (y = FY + 1; y <= FY + 5; y++) AIR(lx, y, lz);
      AIR(0, FY + 6, lz); AIR(0, FY + 7, lz);
    }
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      for (y = FY + 1; y <= FY + 7; y++) P(s2 * 2, y, gz1 + 1, BLK, 'gate');
      for (y = FY + 1; y <= FY + 12; y++) P(s2 * 4, y, gz1 + 1, y % 4 === 0 ? BAS : BLK, 'gate');
      pinnacle(s2 * 4, gz1 + 1, FY + 13, 5);
    }
    P(-1, FY + 6, gz1 + 1, BAS, 'gate'); P(1, FY + 6, gz1 + 1, BAS, 'gate');
    P(-1, FY + 7, gz1 + 1, BAS, 'gate'); P(1, FY + 7, gz1 + 1, BAS, 'gate');
    P(0, FY + 8, gz1 + 1, BAS, 'gate'); P(0, FY + 9, gz1 + 1, OBS, 'gate');
    recessedLancet(0, gz1, 0, 1, FY + 10, 0, 3, true);
    gothicTower(-6, 22, 2, 18, 15, 41);
    gothicTower(6, 22, 2, 18, 15, 42);
    for (lx = -4; lx <= 4; lx++) {
      P(lx, FY + 15, gz1, (lx % 2 === 0) ? BAS : OBS, 'crenel');
      P(lx, FY + 15, gz0, (lx % 2 === 0) ? BAS : OBS, 'crenel');
    }
    gothicSpire(0, gz1, FY + 15, FY + 24, 3, 43);

    /* 5. Outer bastion spire-turrets */
    for (var ot = 0; ot < OUTER_TURRETS.length; ot++) {
      var o2 = OUTER_TURRETS[ot];
      gothicTower(o2[0], o2[1], o2[2], o2[3], o2[4], 50 + ot);
    }

    /* 6. Mid-tier cascading Gothic flanking towers & transept belfries */
    for (var mt = 0; mt < MID_TOWERS.length; mt++) {
      var m2 = MID_TOWERS[mt];
      gothicTower(m2[0], m2[1], m2[2], m2[3], m2[4], 70 + mt);
    }

    /* 7. Monumental Central Cathedral Keep & Vaulted Grand Hall (15x15 nave, FY to FY+28) */
    var K = 7, naveTop = FY + 28;
    for (lx = -K; lx <= K; lx++) for (lz = -K; lz <= K; lz++) {
      var edge = Math.abs(lx) === K || Math.abs(lz) === K;
      var corner = Math.abs(lx) === K && Math.abs(lz) === K;
      for (y = VY - 10; y <= naveTop; y++) {
        if (y < FY) { P(lx, y, lz, cragBlock(lx, y, lz, -999), 'keep'); continue; }
        if (y === FY) {
          var fl = edge ? BLK : (((lx + lz + 40) % 2 === 0) ? OBS : DRK);
          P(lx, y, lz, fl, 'keep');
          if (!edge) HALL.push([lx, y, lz]);
          continue;
        }
        if (edge) {
          var kb = corner ? BLK : wallBlock(lx, y, lz, 6);
          if ((y - FY) % 7 === 0) kb = BAS;
          P(lx, y, lz, kb, 'keep');
        } else AIR(lx, y, lz);
      }
      if (corner) {
        var ox = lx + Math.sign(lx), oz = lz + Math.sign(lz);
        for (y = VY - 10; y <= naveTop - 2; y++) {
          if (y >= FY + 1 && y <= FY + 5) continue;
          P(ox, y, lz, y > FY && (y - FY) % 7 === 6 ? BAS : BLK, 'buttress');
          P(lx, y, oz, y > FY && (y - FY) % 7 === 6 ? BAS : BLK, 'buttress');
        }
        pinnacle(ox, lz, naveTop - 1, 6);
        pinnacle(lx, oz, naveTop - 1, 6);
      }
    }
    /* Ribbed Gothic vaulted ceiling inside the Grand Hall */
    for (var vr = 0; vr < 4; vr++) {
      var inr = K - 1 - vr, vy = naveTop - 4 + vr;
      for (lx = -inr; lx <= inr; lx++) for (lz = -inr; lz <= inr; lz++) {
        if (Math.abs(lx) === inr || Math.abs(lz) === inr) P(lx, vy, lz, vr === 3 ? BAS : BLK, 'vault');
      }
    }
    for (lx = -3; lx <= 3; lx++) for (lz = -3; lz <= 3; lz++) P(lx, naveTop, lz, OBS, 'vault');
    for (var rb = -K + 1; rb <= K - 1; rb++) { P(rb, naveTop - 4, 0, BAS, 'vault'); P(0, naveTop - 4, rb, BAS, 'vault'); }
    var PIL = [[-4, -4], [4, -4], [-4, 4], [4, 4]];
    for (var p = 0; p < PIL.length; p++) {
      for (y = FY + 1; y <= naveTop - 5; y++) P(PIL[p][0], y, PIL[p][1], (y - FY) % 6 === 0 ? BAS : BLK, 'pillar');
      for (var d4 = 0; d4 < 4; d4++) P(PIL[p][0] + nb4[d4][0], naveTop - 5, PIL[p][1] + nb4[d4][1], BAS, 'pillar');
    }
    /* Grand pointed cathedral entrance on +Z face (clear both K and K+1!) */
    for (lz = K; lz <= K + 2; lz++) {
      for (lx = -1; lx <= 1; lx++) for (y = FY + 1; y <= FY + 5; y++) AIR(lx, y, lz);
      AIR(0, FY + 6, lz); AIR(0, FY + 7, lz);
    }
    for (var s3 = -1; s3 <= 1; s3 += 2) for (y = FY + 1; y <= FY + 7; y++) P(s3 * 2, y, K + 1, BLK, 'gate');
    P(-1, FY + 6, K + 1, BAS, 'gate'); P(1, FY + 6, K + 1, BAS, 'gate');
    P(0, FY + 7, K + 1, BAS, 'gate'); P(0, FY + 8, K + 1, OBS, 'gate');
    /* Obsidian Throne Dais & crimson magma braziers */
    for (lx = -2; lx <= 2; lx++) for (lz = -K + 1; lz <= -K + 2; lz++) P(lx, FY + 1, lz, BLK, 'throne');
    for (lx = -1; lx <= 1; lx++) P(lx, FY + 2, -K + 1, OBS, 'throne');
    P(0, FY + 3, -K + 1, OBS, 'throne'); P(0, FY + 4, -K + 1, OBS, 'throne'); P(0, FY + 5, -K + 1, BAS, 'throne');
    P(-1, FY + 3, -K + 1, BLK, 'throne'); P(1, FY + 3, -K + 1, BLK, 'throne');
    P(-3, FY + 1, -K + 1, BLK, 'throne'); P(-3, FY + 2, -K + 1, MAG, 'throne');
    P(3, FY + 1, -K + 1, BLK, 'throne'); P(3, FY + 2, -K + 1, MAG, 'throne');

    /* Deeply recessed Cathedral Lancet Windows */
    recessedLancet(0, K, 0, 1, FY + 11, 1, 8, false);
    recessedLancet(0, -K, 0, -1, FY + 11, 1, 8, false);
    recessedLancet(K, 0, 1, 0, FY + 11, 1, 8, false);
    recessedLancet(-K, 0, -1, 0, FY + 11, 1, 8, false);
    recessedLancet(-4, K, 0, 1, FY + 12, 0, 5, false); recessedLancet(4, K, 0, 1, FY + 12, 0, 5, false);
    recessedLancet(-4, -K, 0, -1, FY + 12, 0, 5, false); recessedLancet(4, -K, 0, -1, FY + 12, 0, 5, false);
    recessedLancet(K, -4, 1, 0, FY + 12, 0, 5, false); recessedLancet(K, 4, 1, 0, FY + 12, 0, 5, false);
    recessedLancet(-K, -4, -1, 0, FY + 12, 0, 5, false); recessedLancet(-K, 4, -1, 0, FY + 12, 0, 5, false);
    recessedLancet(0, -K, 0, -1, FY + 3, 1, 5, false);
    recessedLancet(K, -3, 1, 0, FY + 3, 0, 4, false); recessedLancet(K, 3, 1, 0, FY + 3, 0, 4, false);
    recessedLancet(-K, -3, -1, 0, FY + 3, 0, 4, false); recessedLancet(-K, 3, -1, 0, FY + 3, 0, 4, false);

    for (lx = -K; lx <= K; lx++) for (lz = -K; lz <= K; lz++) {
      if (Math.abs(lx) === K || Math.abs(lz) === K) P(lx, naveTop + 1, lz, ((lx + lz + 40) % 2 === 0) ? BAS : OBS, 'crenel');
    }
    for (var nc = 0; nc < 4; nc++) pinnacle((nc & 1) ? K : -K, (nc & 2) ? K : -K, naveTop + 2, 7);

    /* 8. Upper Cathedral Belfry / Lantern Tier (11x11, naveTop+1..naveTop+10) */
    var UHW = 5, belfryTop = naveTop + 10;
    for (lx = -UHW; lx <= UHW; lx++) for (lz = -UHW; lz <= UHW; lz++) {
      var ue = Math.abs(lx) === UHW || Math.abs(lz) === UHW;
      var uc = Math.abs(lx) === UHW && Math.abs(lz) === UHW;
      for (y = naveTop + 1; y <= belfryTop; y++) {
        if (ue) P(lx, y, lz, uc ? BLK : (((y - naveTop) % 5 === 0) ? BAS : wallBlock(lx, y, lz, 8)), 'keep');
        else AIR(lx, y, lz);
      }
    }
    for (lx = -UHW + 1; lx <= UHW - 1; lx++) for (lz = -UHW + 1; lz <= UHW - 1; lz++) P(lx, belfryTop, lz, BLK, 'roof');
    recessedLancet(0, UHW, 0, 1, naveTop + 3, 0, 5, true);
    recessedLancet(0, -UHW, 0, -1, naveTop + 3, 0, 5, true);
    recessedLancet(UHW, 0, 1, 0, naveTop + 3, 0, 5, true);
    recessedLancet(-UHW, 0, -1, 0, naveTop + 3, 0, 5, true);
    for (lx = -UHW; lx <= UHW; lx++) for (lz = -UHW; lz <= UHW; lz++) {
      if (Math.abs(lx) === UHW || Math.abs(lz) === UHW) P(lx, belfryTop + 1, lz, ((lx + lz + 40) % 2 === 0) ? BAS : OBS, 'crenel');
    }
    for (var bc2 = 0; bc2 < 4; bc2++) pinnacle((bc2 & 1) ? UHW : -UHW, (bc2 & 2) ? UHW : -UHW, belfryTop + 2, 9);

    /* 9. THE GREAT CENTRAL NEEDLE SPIRE: 23+ blocks of razor-sharp Gothic taper up to SKY! */
    var dFaces = [[0, 4], [0, -4], [4, 0], [-4, 0]];
    for (var df = 0; df < 4; df++) pinnacle(dFaces[df][0], dFaces[df][1], belfryTop + 1, 5);
    gothicSpire(0, 0, belfryTop + 1, SKY, 9, 2);

    /* 10. Sweeping Stepped Flying Buttresses */
    var FBD = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var fb = 0; fb < 4; fb++) {
      var fx = FBD[fb][0], fz = FBD[fb][1];
      flyingButtress(fx * 11, fz * 11, fx * K, fz * K, FY + 18, FY + 25);
      for (var us = 1; us < 4; us++) {
        var ut = us / 4;
        var ux = Math.round(fx * K + (fx * UHW - fx * K) * ut);
        var uz = Math.round(fz * K + (fz * UHW - fz * K) * ut);
        var uy = naveTop + 2 + Math.round(ut * 5);
        P(ux, uy, uz, BAS, 'buttress'); P(ux, uy + 1, uz, OBS, 'buttress');
      }
    }

    /* 11. Walkable Courtyard Stairs to the Western Rampart Wall-Walk (unobstructed!) */
    buildRampartStairs(wallTop);

    /* 12. Monumental Arched Basalt Causeway-Bridge */
    buildCauseway();

    U.windows = WINDOWS;
    U.towers = TOWERCOUNT + 1;
    U.spires = SPIRECOUNT;
  }

  function buildRampartStairs(wallTop) {
    /* Place an unobstructed 2-wide solid staircase in the wide-open west courtyard lane:
       x = -12..-11 (clear of [-13,11] which ends at z=8, and clear of [-7..7] keep!),
       climbing along z = 6 down to z = -2 (9 steps from FY up to wallTop = FY+8),
       then a solid bridge-landing west along z = -4..-2 from x = -12 out to the west curtain wall-walk at x = -22! */
    var rise = wallTop - FY; /* 8 */
    for (var i = 0; i <= rise; i++) {
      var z = 6 - i; /* 6 down to -2 */
      var top = FY + i;
      for (var lx = -12; lx <= -11; lx++) {
        for (var y = VY - 10; y <= top; y++) P(lx, y, z, y === top ? SLATE : cragBlock(lx, y, z, -999), 'stairs');
        for (var y2 = top + 1; y2 <= top + 4; y2++) AIR(lx, y2, z);
      }
    }
    /* Solid elevated landing bridging cleanly from stair top (x=-12..-11, z=-2) onto the west curtain wall-walk (x=-22, z=-4..-3) */
    for (var lx2 = -22; lx2 <= -13; lx2++) for (var lz2 = -4; lz2 <= -2; lz2++) {
      for (var y3 = VY - 10; y3 <= wallTop; y3++) P(lx2, y3, lz2, y3 === wallTop ? SLATE : (Pg(lx2, y3, lz2) || cragBlock(lx2, y3, lz2, -999)), 'stairs');
      for (var y4 = wallTop + 1; y4 <= wallTop + 4; y4++) AIR(lx2, y4, lz2);
    }
    /* Open arched courtyard ambulatory passages around the front keep corners (x=+-8..9, z=6..9) and stair foot */
    for (var sgn = -1; sgn <= 1; sgn += 2) {
      for (var ax0 = 8; ax0 <= 9; ax0++) for (var az0 = 6; az0 <= 9; az0++) {
        for (var y0 = FY + 1; y0 <= FY + 4; y0++) AIR(sgn * ax0, y0, az0);
      }
    }
    for (var ax = -12; ax <= -9; ax++) for (var az = 6; az <= 7; az++) {
      for (var y5 = FY + 1; y5 <= FY + 4; y5++) AIR(ax, y5, az);
    }
  }

  function buildCauseway() {
    CAUSE = [];
    var zOuter = 56, zGate = 24;
    var yCur = G;
    for (var lz = zOuter; lz >= zGate; lz--) {
      var distLeft = lz - zGate;
      var diff = yCur - FY;
      if (lz < zOuter - 1 && (zOuter - lz) % 2 === 0) {
        if (diff > 0) yCur--;
        else if (diff < 0) yCur++;
      }
      if (distLeft <= Math.abs(yCur - FY)) {
        if (yCur > FY) yCur--;
        else if (yCur < FY) yCur++;
      }
      var top = yCur;
      var isPier = (lz % 6 === 0) || lz <= 29 || lz >= 51;
      for (var lx = -3; lx <= 3; lx++) {
        var edge = Math.abs(lx) === 3;
        var yBot = isPier ? (VY - 10) : (top - 2);
        if (!isPier) {
          var mod = ((lz % 6) + 6) % 6;
          var archDrop = (mod === 1 || mod === 5) ? 4 : ((mod === 2 || mod === 4) ? 2 : 1);
          yBot = top - archDrop;
          for (var ya = VY + 1; ya < yBot; ya++) if (Pg(lx, ya, lz) === undefined) AIR(lx, ya, lz);
        }
        for (var y = yBot; y <= top; y++) {
          var b = y === top ? (edge ? BLK : (((lx + lz + 100) % 3 === 0) ? COBBLE : SLATE)) : (edge ? BLK : cragBlock(lx, y, lz, -999));
          P(lx, y, lz, b, 'causeway');
        }
        for (var y2 = top + 1; y2 <= top + 5; y2++) {
          if (KIND.get(lk(lx, y2, lz)) !== 'gatehouse') AIR(lx, y2, lz);
        }
        if (edge) {
          if (lz % 3 === 0) { P(lx, top + 1, lz, BAS, 'causeway'); P(lx, top + 2, lz, OBS, 'causeway'); }
          else P(lx, top + 1, lz, BLK, 'causeway');
        }
      }
      CAUSE.push([0, top, lz]);
    }
    U.causewaySteps = CAUSE.length;
  }

  /* ---------- world placement ---------- */
  function naturalTop(x, z) {
    var NAT = {};
    [T.GRASS, T.DIRT, T.STONE, T.HEATHER, T.SAND, T.PEAT, T.GRAVEL, T.SNOW, DEEP, SLATE, 142, 144, T.MUD, T.WATER].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (NAT[b]) return y;
    }
    return surf(x, z);
  }

  function medianGround() {
    var vals = [];
    for (var a = 0; a < 48; a++) {
      var an = a / 48 * Math.PI * 2;
      for (var rr = 58; rr <= 66; rr += 4) {
        var x = Math.round(CX + Math.cos(an) * rr), z = Math.round(CZ + Math.sin(an) * rr);
        vals.push(naturalTop(x, z));
      }
    }
    vals.sort(function (p, q) { return p - q; });
    return vals[Math.floor(vals.length / 2)];
  }

  var ROADSKIP = 0;
  function place() {
    modified = 0; outsideN = 0; TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    G = medianGround();
    SKY = H - 2;
    VY = clamp(G - 23, 13, 15);
    FY = VY + 12; /* crag plateau at y ~ 27, central needle spire at y = 88 -> 73 blocks tall! */
    buildPlan();

    var maxY = 0;
    PLAN.forEach(function (b, k) { if (b) { var y = +k.split(',')[1]; if (y > maxY) maxY = y; } });
    U.topY = maxY; U.valleyY = VY; U.floorY = FY; U.groundY = G; U.heightAboveValley = maxY - VY;

    var blockCount = 0, lavaN = 0;
    /* Phase A: Carve volcanic valley, stepped dark volcanic hills, and glowing stepped molten lava rivers */
    var RMAX = 62;
    for (var lx = -RMAX; lx <= RMAX; lx++) for (var lz = -RMAX; lz <= RMAX; lz++) {
      var wx = CX + lx, wz = CZ + lz;
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var natY = naturalTop(wx, wz);
      var vs = valleySurface(lx, lz, natY);
      if (vs === null) continue;
      var inCrag = cragTop(lx, lz) !== null;
      var ri = riverInfo(lx, lz);
      if (!inCrag) {
        /* Lava rivers follow the stepped volcanic hill terraces all the way out to the outer hills! */
        var isLavaCell = ri.inside && Math.hypot(lx, lz) < valleyOuterR(Math.atan2(lz, lx)) - 2 && !earthLava(wx, wz);
        if (isLavaCell) {
          var lavaY = clamp(vs - 1, VY, Math.max(VY, G - 1));
          var fBot = Math.max(1, lavaY - 8);
          for (var yl = fBot; yl < lavaY; yl++) put(wx, yl, wz, yl === lavaY - 1 ? OBS : BAS);
          var crust = (ri.d > ri.hw * 0.78 && hsh(lx, lz, 44) > 0.62);
          put(wx, lavaY, wz, crust ? MAG : LAVA);
          lavaN++;
          LAVA_COLS.push([lx, lavaY, lz]);
          for (var yc = lavaY + 1; yc <= Math.min(SKY, Math.max(natY, G) + 38); yc++) {
            var ob = getv(wx, yc, wz);
            if (ob && !isPlaced(wx, yc, wz)) put(wx, yc, wz, 0);
          }
        } else {
          var fBot2 = Math.max(1, Math.min(vs, natY) - 8);
          for (var yh = fBot2; yh <= vs; yh++) {
            var vb = yh === vs ? (ri.bank ? (hsh(lx, lz, 7) > 0.5 ? OBS : BLK) : cragBlock(lx, yh, lz, vs)) : (yh >= vs - 2 ? BAS : DEEP);
            put(wx, yh, wz, vb);
          }
          for (var yc2 = vs + 1; yc2 <= Math.min(SKY, Math.max(natY, G) + 38); yc2++) {
            var ob2 = getv(wx, yc2, wz);
            if (ob2 && !isPlaced(wx, yc2, wz)) put(wx, yc2, wz, 0);
          }
        }
      } else {
        /* Clear old terrain above the crag inside the castle footprint so zero stray stone lingers in courtyards/arches */
        for (var yc3 = FY + 1; yc3 <= Math.min(SKY, Math.max(natY, G) + 38); yc3++) {
          var ob3 = getv(wx, yc3, wz);
          if (ob3 && !isPlaced(wx, yc3, wz)) put(wx, yc3, wz, 0);
        }
      }
    }

    /* Phase B: Write the monumental 1x1x1 Gothic cathedral-fortress blueprint */
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); cols[p[0] + ',' + p[2]] = 1; });
    for (var ck in cols) {
      var cp = ck.split(','), px = +cp[0], pz = +cp[1];
      var wx2 = CX + px, wz2 = CZ + pz;
      if (onRoad(wx2, wz2)) { ROADSKIP++; continue; }
      var topPlan = -1, lowPlan = H;
      for (var y = 1; y <= SKY; y++) if (PLAN.has(lk(px, y, pz))) { if (y > topPlan) topPlan = y; if (y < lowPlan) lowPlan = y; }
      var isOpenArch = (KIND.get(lk(px, lowPlan, pz)) === 'air');
      if (!isOpenArch) {
        var ng2 = naturalTop(wx2, wz2);
        var fb = Math.max(1, Math.min(lowPlan, VY - 10, ng2 - 10));
        for (var y2 = fb; y2 < lowPlan; y2++) put(wx2, y2, wz2, cragBlock(px, y2, pz, -999));
      }
      for (var y3 = lowPlan; y3 <= topPlan; y3++) {
        if (!PLAN.has(lk(px, y3, pz))) continue;
        var b3 = PLAN.get(lk(px, y3, pz));
        put(wx2, y3, wz2, b3);
        if (b3) blockCount++;
      }
      var clearTo = Math.min(SKY, Math.max(topPlan, G) + 38);
      for (var y4 = topPlan + 1; y4 <= clearTo; y4++) {
        var ob4 = getv(wx2, y4, wz2);
        if (ob4 && !isPlaced(wx2, y4, wz2)) put(wx2, y4, wz2, 0);
      }
    }

    /* Phase C: Smoothly blend causeway outer foot into natural terrain */
    blendFoot();

    /* Phase D: Plant tall gnarled dead black-wood hawthorn trees on the volcanic hills & banks */
    U.trees = plantTrees();
    U.lavaCells = lavaN;
    U.blockCount = blockCount;
    U.roadCellsSkipped = ROADSKIP;
  }

  function blendFoot() {
    var prevTop = null;
    for (var i = 0; i < CAUSE.length; i++) if (CAUSE[i][2] === 56) prevTop = CAUSE[i][1];
    if (prevTop === null) return;
    var lz = 57;
    for (var guard = 0; guard < 12; guard++, lz++) {
      var wz = CZ + lz;
      var ng = naturalTop(CX, wz);
      if (Math.abs(prevTop - ng) <= 1) break;
      var top = prevTop + (ng > prevTop ? 1 : -1);
      for (var lx = -3; lx <= 3; lx++) {
        var wx = CX + lx;
        if (onRoad(wx, wz)) continue;
        for (var y = Math.max(1, Math.min(ng, top) - 8); y <= top; y++) put(wx, y, wz, y === top ? (Math.abs(lx) === 3 ? BLK : SLATE) : BAS);
        for (var y2 = top + 1; y2 <= top + 4; y2++) { var ob = getv(wx, y2, wz); if (ob && !isPlaced(wx, y2, wz)) put(wx, y2, wz, 0); }
      }
      CAUSE.push([0, top, lz]);
      prevTop = top;
    }
  }

  function plantTrees() {
    var planted = 0, spots = [];
    for (var i = 0; i < 650 && spots.length < 20; i++) {
      var a = hsh(i, 7, 31) * Math.PI * 2;
      var rr = 28 + hsh(i, 8, 31) * 25;
      var lx = Math.round(Math.cos(a) * rr), lz = Math.round(Math.sin(a) * rr);
      if (lz > 18 && Math.abs(lx) <= 7) continue;
      if (cragTop(lx, lz) !== null) continue;
      if (riverInfo(lx, lz).inside) continue;
      var ok = true;
      for (var s = 0; s < spots.length; s++) if (Math.hypot(lx - spots[s][0], lz - spots[s][1]) < 7.5) ok = false;
      var wx = CX + lx, wz = CZ + lz;
      if (onRoad(wx, wz) || earthLava(wx, wz)) ok = false;
      var topB = getv(wx, surf(wx, wz), wz);
      if (LIQ[topB]) ok = false;
      if (ok) spots.push([lx, lz]);
    }
    for (var t = 0; t < spots.length; t++) { deadTree(CX + spots[t][0], CZ + spots[t][1], t); planted++; }
    return planted;
  }

  function deadTree(wx, wz, salt) {
    var g = surf(wx, wz);
    if (LIQ[getv(wx, g, wz)]) return;
    var hgt = 9 + Math.floor(hsh(wx, wz, salt) * 5);
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (var d = 0; d < dirs.length; d++) {
      if (hsh(d, salt, 3) < 0.35) continue;
      var rx = wx + dirs[d][0], rz = wz + dirs[d][1];
      if (onRoad(rx, rz)) continue;
      for (var yr = g - 2; yr <= g + 1; yr++) put(rx, yr, rz, WOOD);
      if (hsh(d, salt, 4) > 0.52) {
        var r2x = rx + dirs[d][0], r2z = rz + dirs[d][1];
        if (!onRoad(r2x, r2z)) put(r2x, g, r2z, WOOD);
      }
    }
    var x = wx, z = wz, nodes = [];
    for (var y = 0; y <= hgt; y++) {
      if (y > 2 && hsh(y, salt, 5) > 0.62) {
        var step = hsh(y, salt, 6) > 0.5 ? 1 : -1;
        if (hsh(y, salt, 8) > 0.5) x += step; else z += step;
        put(x, g + y - 1, z, WOOD);
      }
      put(x, g + y, z, WOOD);
      if (y < 4) put(x + (salt % 2 ? 1 : -1), g + y, z, WOOD);
      nodes.push([x, g + y, z]);
    }
    var nb = 5 + Math.floor(hsh(wx, wz, 12) * 3);
    for (var b = 0; b < nb; b++) {
      var ni = Math.floor(nodes.length * (0.42 + 0.52 * hsh(b, salt, 13)));
      var nd = nodes[clamp(ni, 0, nodes.length - 1)];
      var bx = nd[0], by = nd[1], bz = nd[2];
      var dx = hsh(b, salt, 14) > 0.5 ? 1 : -1, dz = hsh(b, salt, 15) > 0.5 ? 1 : -1;
      var useX = hsh(b, salt, 16) > 0.5;
      var len = 4 + Math.floor(hsh(b, salt, 17) * 4);
      for (var s = 0; s < len; s++) {
        if (s % 2 === 0) { if (useX) bx += dx; else bz += dz; }
        else by++;
        if (onRoad(bx, bz)) break;
        put(bx, by, bz, WOOD);
        if (s >= 2 && hsh(s, b + salt, 18) > 0.68) {
          put(bx, by + 1, bz, WOOD);
          if (hsh(s, b + salt, 19) > 0.5) put(bx + (useX ? 0 : dx), by + 1, bz + (useX ? dz : 0), WOOD);
        }
      }
    }
    put(x, g + hgt + 1, z, WOOD);
  }

  /* ---------- reload markers ---------- */
  var MARK = 248, MARK_ORIG = null;
  function markerCells() { return [[9, 9], [W - 10, W - 10]]; }
  function hasMarker() {
    try { var m = markerCells(); if (m[1][1] >= D || m[1][0] >= W) return false; return world[ID(9, 0, 9)] === MARK && world[ID(W - 10, 0, W - 10)] === MARK; } catch (_) { return false; }
  }
  function writeMarker() {
    try {
      if (W - 10 >= D) return;
      if (!MARK_ORIG) MARK_ORIG = [world[ID(9, 0, 9)], world[ID(W - 10, 0, W - 10)]];
      world[ID(9, 0, 9)] = MARK; world[ID(W - 10, 0, W - 10)] = MARK;
    } catch (_) {}
  }
  function clearMarker() {
    try {
      if (!MARK_ORIG || W - 10 >= D) return;
      world[ID(9, 0, 9)] = MARK_ORIG[0]; world[ID(W - 10, 0, W - 10)] = MARK_ORIG[1];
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
    if (dm && dm.on !== 0 && W >= 600 && dm.blackMoved === 0 && blackCastle()) {
      var c = discCenter(), s = discScale(), bc = blackCastle();
      if (Math.hypot(bc[0] - (c[0] - 340 * s), bc[1] - (c[1] + 800 * s)) >= 20) return false;
    }
    return true;
  }

  function recordPoints() {
    var pts = [
      { kind: 'castle_center', x: CX, y: FY, z: CZ },
      { kind: 'causeway_foot', x: CX, y: G + 1, z: CZ + 56 },
      { kind: 'gatehouse', x: CX, y: FY + 1, z: CZ + 22 },
      { kind: 'grand_hall', x: CX, y: FY + 1, z: CZ },
      { kind: 'throne', x: CX, y: FY + 2, z: CZ - 6 },
      { kind: 'spire_tip', x: CX, y: U.topY, z: CZ }
    ];
    for (var i = 0; i < MID_TOWERS.length; i++) pts.push({ kind: 'tower', x: CX + MID_TOWERS[i][0], y: FY + MID_TOWERS[i][3], z: CZ + MID_TOWERS[i][1] });
    for (var j = 0; j < OUTER_TURRETS.length; j++) pts.push({ kind: 'turret', x: CX + OUTER_TURRETS[j][0], y: FY + OUTER_TURRETS[j][3], z: CZ + OUTER_TURRETS[j][1] });
    for (var r = 0; r < RAMP.length; r += 8) pts.push({ kind: 'rampart_walk', x: CX + RAMP[r][0], y: RAMP[r][1] + 1, z: CZ + RAMP[r][2] });
    for (var m = 0; m < LAVA_COLS.length; m += 40) pts.push({ kind: 'lava_river', x: CX + LAVA_COLS[m][0], y: LAVA_COLS[m][1], z: CZ + LAVA_COLS[m][2] });
    U.points = pts;
  }

  var APPLIED_WORLD = null, seenWorld = null;
  var LAZY_FORCE = false;
  /* v1.2.368: the 72k-block castle stamps lazily, only once the player comes within ~350 blocks (or teleportTo is used) */
  function nearSite368() {
    try {
      var P = gv('P'); if (!P) return false;
      var s = chooseSite(); if (!s) return true;
      return Math.hypot(P.x - s[0], P.z - s[1]) < 350;
    } catch (_) { return true; }
  }
  function run() {
    var tA = (typeof performance !== 'undefined' ? performance.now() : 0);
    palette();
    SITE = chooseSite();
    CX = SITE[0]; CZ = SITE[1];
    place();
    U.alreadyApplied = 0;
    if (modified > 0) writeMarker();
    APPLIED_WORLD = world;
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
    U.center = [CX, CZ];
    U.castles = 1;
    U.rampartCells = RAMP.length; U.hallCells = HALL.length;
    recordPoints();
    U.built = 1; U.runs++;
    U.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - tA));
  }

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
    o.drawCalls = 0; o.lights = 0;
    o.journal = ORIG.size;
    return o;
  };
  U.teleportTo = function (where) {
    try {
      if (!U.built) { LAZY_FORCE = true; try { tick(); } finally { LAZY_FORCE = false; } }
      var P = gv('P'); if (!P || !U.center) return false;
      var p = U.points.filter(function (q) { return q.kind === (where || 'causeway_foot'); })[0] || U.points[1];
      var ty = p.y;
      for (var yy = Math.min(H - 3, p.y + 8); yy >= Math.max(1, p.y - 10); yy--) {
        if (getv(p.x, yy, p.z) && !getv(p.x, yy + 1, p.z) && !getv(p.x, yy + 2, p.z)) { ty = yy + 1; break; }
      }
      P.x = p.x + 0.5; P.y = ty + 0.01; P.z = p.z + 0.5;
      try { if (P.vel) { P.vel.x = 0; P.vel.y = 0; P.vel.z = 0; } } catch (_) {}
      return [P.x, P.y, P.z];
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
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b]); }); return out; };
  U.tick = tick;

  try { setTimeout(tick, 2200); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
