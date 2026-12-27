
/* GLX-YEW-ELDER-SHRINE-BLOCKS-373: Ancient Yew Elder Boss Secret Clearing Shrine built from REAL 1x1x1 Glencraft world blocks.
   Mossy megalithic stone circle & gnarled root shrine at the Ancient Yew Elder boss clearing in the Yew Woods (zero mountains):
   - Grand gnarled entrance trilithon archway on the southern approach, wrapped in thick dark yew roots, with a worn mossy flagstone walkway
   - Outer stone circle: 12 towering carved mossy standing menhirs (9-14 tall, rooted 6 deep) + 4 stepped trilithon portals, low broken ring-wall segments
   - Central low stepped mossy dais (step 1) with a carved altar table, entwined yew roots and emerald/amber rune inlays
   - 4 ancient corner sentinel root-pillars: gnarled dark yew trunks with blocky evergreen tufts
   Lazy proximity stamping: nothing is written until the player comes within ~120 blocks (or teleportTo() is called).
   Native chunk mesher only: 0 extra draw calls, 0 dynamic lights, 0 extra animation loops.
   Off-switches: ?noYewElderShrine373=1, window.__noYewElderShrine373, localStorage.glen_noyeweldershrine373 === '1'. */
(function glxYewElderShrineBlocks373(WIN) {
  'use strict';
  if (!WIN || WIN.__yewElderShrine373) return;

  var U = WIN.__yewElderShrine373 = {
    ver: 'yew-elder-shrine-blocks-373', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, menhirs: 0, arches: 0, portals: 0, sentinels: 0, runeBlocks: 0, rootBlocks: 0, pathCells: 0, daisCells: 0, wallCells: 0,
    outsideCells: 0, chunksDirtied: 0, drawCalls: 0, lights: 0, mountains: 0,
    minSpawnDist: null, minCastleClearance: null, center: null, site: null, groundY: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 120, playerDist: null, forced: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noYewElderShrine373) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noYewElderShrine373=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage && localStorage.getItem('glen_noyeweldershrine373') === '1') return true; } catch (_) {}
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
  var MOSSY = 29, BRICK = 28, COBBLE = 12, STONE = 3, SLATE = 152, MOSS = 144, MOSSB = 401, POD = 142;
  var YEW = 143, YEWLEAF = 240, GRASS = 1, DIRT = 2, AMBER = 75, EMER = 240, WHITE = 156, GRAVEL = 202;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    MOSSY = T.MOSSYBRICK !== undefined ? T.MOSSYBRICK : 29;
    BRICK = T.STONEBRICK !== undefined ? T.STONEBRICK : 28;
    COBBLE = T.COBBLE !== undefined ? T.COBBLE : 12;
    STONE = T.STONE !== undefined ? T.STONE : 3;
    SLATE = T.SLATE !== undefined ? T.SLATE : 152;
    MOSS = T.MOSS !== undefined ? T.MOSS : 144;
    MOSSB = T.MOSSBLK !== undefined ? T.MOSSBLK : 401;
    POD = T.PODZOL !== undefined ? T.PODZOL : 142;
    YEW = T.YEWLOG !== undefined ? T.YEWLOG : 143;
    YEWLEAF = T.YEWLEAVES !== undefined ? T.YEWLEAVES : 240;
    GRASS = T.GRASS !== undefined ? T.GRASS : 1;
    DIRT = T.DIRT !== undefined ? T.DIRT : 2;
    AMBER = T.GOLDBLOCK !== undefined ? T.GOLDBLOCK : 75;
    EMER = YEWLEAF;
    WHITE = T.WSTONE !== undefined ? T.WSTONE : 156;
    GRAVEL = T.GRAVEL !== undefined ? T.GRAVEL : 202;
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[T.WATER !== undefined ? T.WATER : 5] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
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
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    /* stay clear of other packs' trails, rivers and lava where they expose a query */
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }

  var CS = [], SP = null;
  var FOOT = 36;
  function roadHits(cx, cz) {
    var n = 0;
    for (var dx = -FOOT; dx <= FOOT; dx += 3) for (var dz = -FOOT; dz <= FOOT; dz += 3) {
      if (dx * dx + dz * dz > FOOT * FOOT) continue;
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
    for (var dx = -20; dx <= 20; dx += 5) for (var dz = -20; dz <= 20; dz += 5) vals.push(surf(cx + dx, cz + dz));
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    return mx - mn;
  }

  function chooseSite() {
    CS = castles(); SP = spawnXZ();
    var target;
    if (discOn()) {
      var c = discCenter(), s = discScale();
      target = [Math.round(c[0] + 498.0859375 * s), Math.round(c[1] + 886.8359375 * s)];
      U.mapMode = 'disc';
      try { U.region = String(WIN.__discMap364.regionAt(target[0], target[1]) || ''); } catch (_) { U.region = ''; }
    } else {
      var px = SP ? SP[0] : W / 2, pz = SP ? SP[1] : D / 2;
      target = [Math.round(clamp(px + 70, FOOT + 3, W - FOOT - 4)), Math.round(clamp(pz - 70, FOOT + 3, D - FOOT - 4))];
      U.mapMode = 'fallback';
      U.region = 'woodland';
    }
    var best = null, bestScore = Infinity;
    var maxR = U.mapMode === 'disc' ? 24 : 90;
    for (var r = 0; r <= maxR; r += 4) {
      var n = r === 0 ? 1 : Math.max(8, Math.round(r * 1.5));
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2;
        var cx = Math.round(target[0] + Math.cos(a) * r), cz = Math.round(target[1] + Math.sin(a) * r);
        if (U.mapMode !== 'disc' && (cx < FOOT + 2 || cz < FOOT + 2 || cx > W - FOOT - 3 || cz > D - FOOT - 3)) continue;
        if (spawnDist(cx, cz) < 40 + FOOT * 0.0) continue;
        if (clearOfCastles(cx, cz) < 36 + 0) continue;
        if (roadHits(cx, cz) > 0) continue;
        var fs = U.mapMode === 'disc' ? 0 : flatScore(cx, cz);
        var score = fs * 10 + r;
        if (score < bestScore) { bestScore = score; best = [cx, cz]; }
      }
      if (best && (U.mapMode === 'disc' || bestScore < 25)) break;
    }
    if (!best) { best = target; U.placementMode = 'target_relaxed'; }
    else U.placementMode = (best[0] === target[0] && best[1] === target[1]) ? 'boss_clearing' : 'clearing_shifted';
    U.minSpawnDist = +spawnDist(best[0], best[1]).toFixed(1);
    var cc = clearOfCastles(best[0], best[1]);
    U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
    return best;
  }

  /* ---------- blueprint (local coords, y relative to floor FY; floor surface block sits at rel 0) ---------- */
  var PLAN = new Map();
  var KIND = new Map();
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function P(x, y, z, b, kind) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    var k = lk(x, y, z);
    PLAN.set(k, b);
    if (kind) KIND.set(k, kind); else KIND.delete(k);
  }
  function Pg(x, y, z) { return PLAN.get(lk(Math.round(x), Math.round(y), Math.round(z))); }
  function has(x, y, z) { return PLAN.has(lk(Math.round(x), Math.round(y), Math.round(z))); }

  function stoneMix(x, y, z, salt) {
    /* coherent weathered courses: mossy stone body, cobble footing course, occasional slate seam */
    var course = ((y % 4) + 4) % 4;
    var h = hsh(Math.floor(x / 2) * 3 + y, Math.floor(z / 2) * 5, salt || 5);
    if (course === 0 && h > 0.55) return COBBLE;
    if (h > 0.90) return SLATE;
    if (h < 0.16) return BRICK;
    return MOSSY;
  }
  function mossTop(x, z, salt) { return hsh(x, z, salt || 9) > 0.35 ? MOSSB : MOSS; }

  var COUNTS = { menhirs: 0, portals: 0, sentinels: 0, runes: 0, roots: 0, path: 0, dais: 0, wall: 0 };
  function root(x, y, z) { P(x, y, z, YEW, 'root'); }
  function rune(x, y, z, amber) { P(x, y, z, amber ? AMBER : EMER, 'rune'); }

  /* standing menhir: tall weathered slab, slightly tapered, leaning by a stepped offset, carved rune face */
  function menhir(cx, cz, hgt, salt, leanX, leanZ) {
    /* tangential width 2, depth 2: crisp slab standing stones with clear gaps between them */
    var radial = Math.abs(cx) >= Math.abs(cz); /* slab faces the centre */
    for (var y = -6; y <= hgt; y++) {
      var t = Math.max(0, y) / hgt;
      var ox = (y > 3 && leanX) ? Math.round(leanX * Math.floor((y - 3) / 4)) : 0;
      var oz = (y > 3 && leanZ) ? Math.round(leanZ * Math.floor((y - 3) / 4)) : 0;
      var pox = (y - 1 > 3 && leanX) ? Math.round(leanX * Math.floor((y - 4) / 4)) : 0;
      var poz = (y - 1 > 3 && leanZ) ? Math.round(leanZ * Math.floor((y - 4) / 4)) : 0;
      var stepped = (ox !== pox || oz !== poz); /* keep the lean face-connected */
      var wHalf = 1;
      var dHalf = 0;
      var a0 = 0;
      if (y < -2) { dHalf = 1; }
      for (var a = -1; a <= 0; a++) {
        for (var b = -dHalf; b <= dHalf; b++) {
          var x = cx + ox + (radial ? b : a);
          var z = cz + oz + (radial ? a : b);
          var blk;
          if (y === hgt) blk = mossTop(x, z, salt);
          else if (y < 0) blk = hsh(x, z, y) > 0.5 ? COBBLE : STONE;
          else blk = stoneMix(x, y, z, salt);
          if (y > 0 && y < hgt && hsh(x * 2, z * 2 + y, salt) > 0.88) blk = MOSSB;
          P(x, y, z, blk, 'menhir');
          if (stepped) P(cx + pox + (radial ? b : a), y, cz + poz + (radial ? a : b), blk, 'menhir');
        }
      }
    }
    /* stepped weathered crown, set straight on top of the two top blocks */
    var cox = (leanX && hgt > 3 ? Math.round(leanX * Math.floor((hgt - 3) / 4)) : 0);
    var coz = (leanZ && hgt > 3 ? Math.round(leanZ * Math.floor((hgt - 3) / 4)) : 0);
    P(cx + cox - (radial ? 0 : 1), hgt + 1, cz + coz - (radial ? 1 : 0), mossTop(cx, cz, salt + 2), 'menhir');
    if (salt % 2 === 1) P(cx + cox, hgt + 1, cz + coz, MOSSB, 'menhir');
    /* carved rune groove down the inward face */
    var ix = cx - Math.sign(cx) * (radial ? 1 : 0), iz = cz - Math.sign(cz) * (radial ? 0 : 1);
    if (cx === 0) ix = cx;
    if (cz === 0) iz = cz;
    var face = [[Math.round(hgt * 0.35), 0], [Math.round(hgt * 0.5), 1], [Math.round(hgt * 0.65), 0]];
    for (var f = 0; f < face.length; f++) {
      var fy = face[f][0];
      var fx = cx + (leanX && fy > 3 ? Math.round(leanX * Math.floor((fy - 3) / 4)) : 0);
      var fz = cz + (leanZ && fy > 3 ? Math.round(leanZ * Math.floor((fy - 3) / 4)) : 0);
      if (radial) fx -= Math.sign(cx) * 1; else fz -= Math.sign(cz) * 1;
      if (face[f][1]) rune(fx, fy, fz, salt % 2 === 0); else P(fx, fy, fz, SLATE, 'carve');
      if (!face[f][1]) P(fx, fy + 1, fz, MOSSB, 'carve');
    }
    /* moss skirt & roots gripping the base */
    for (var d = 0; d < 4; d++) {
      var dx = [1, -1, 0, 0][d], dz = [0, 0, 1, -1][d];
      var sx = cx + dx * 2, sz = cz + dz * 2;
      if (hsh(sx, sz, salt) > 0.4) P(sx, 0, sz, MOSSB, 'floor');
      if (hsh(sx, sz, salt + 3) > 0.55) { root(sx + dx, 0, sz + dz); root(sx, -1, sz); }
    }
    COUNTS.menhirs++;
  }

  /* stepped trilithon portal: two uprights + heavy lintel with stepped cap stones */
  function trilithon(cx, cz, axis, hgt, halfGap, salt, grand) {
    /* axis 'x': opening runs along x (portal faces north/south); axis 'z': opening runs along z */
    var up = grand ? 2 : 1; /* upright half thickness along tangent */
    var dep = grand ? 1 : 1;
    var offs = [-(halfGap + 1 + up - 1), (halfGap + 1 + up - 1)];
    if (grand) offs = [-(halfGap + 2), (halfGap + 2)];
    for (var u = 0; u < 2; u++) {
      for (var y = -6; y <= hgt; y++) {
        for (var a = -up; a <= up; a++) {
          for (var b = -dep; b <= dep; b++) {
            if (grand && y > hgt - 2 && Math.abs(a) === up && Math.abs(b) === dep) continue;
            var x, z;
            if (axis === 'x') { x = cx + offs[u] + a; z = cz + b; }
            else { x = cx + b; z = cz + offs[u] + a; }
            var blk = y === hgt ? mossTop(x, z, salt + u) : (y < 0 ? (hsh(x, z, y) > 0.5 ? COBBLE : STONE) : stoneMix(x, y, z, salt + u));
            if (y > 1 && y < hgt && hsh(x + y, z - y, salt) > 0.86) blk = MOSSB;
            P(x, y, z, blk, 'portal');
          }
        }
      }
    }
    var span = Math.abs(offs[1]) + up + (grand ? 1 : 1);
    for (var s = -span; s <= span; s++) {
      for (var b2 = -dep; b2 <= dep; b2++) {
        var lx2, lz2;
        if (axis === 'x') { lx2 = cx + s; lz2 = cz + b2; } else { lx2 = cx + b2; lz2 = cz + s; }
        P(lx2, hgt + 1, lz2, stoneMix(lx2, hgt + 1, lz2, salt + 4), 'lintel');
        P(lx2, hgt + 2, lz2, Math.abs(b2) === dep && hsh(lx2, lz2, 3) > 0.5 ? MOSSB : stoneMix(lx2, hgt + 2, lz2, salt + 5), 'lintel');
      }
    }
    /* stepped cap stones rising to the middle */
    var steps = grand ? 3 : 2;
    for (var st = 0; st < steps; st++) {
      var w = span - 1 - st * (grand ? 2 : 2);
      for (var s2 = -w; s2 <= w; s2++) {
        var cx3, cz3;
        if (axis === 'x') { cx3 = cx + s2; cz3 = cz; } else { cx3 = cx; cz3 = cz + s2; }
        P(cx3, hgt + 3 + st, cz3, st === steps - 1 ? mossTop(cx3, cz3, salt) : stoneMix(cx3, st, cz3, salt + 6), 'lintel');
        if (grand) {
          if (axis === 'x') { P(cx3, hgt + 3 + st, cz3 + 1, stoneMix(cx3, st, cz3, 8), 'lintel'); P(cx3, hgt + 3 + st, cz3 - 1, stoneMix(cx3, st, cz3, 9), 'lintel'); }
          else { P(cx3 + 1, hgt + 3 + st, cz3, stoneMix(cx3, st, cz3, 8), 'lintel'); P(cx3 - 1, hgt + 3 + st, cz3, stoneMix(cx3, st, cz3, 9), 'lintel'); }
        }
      }
    }
    /* keystone rune under the lintel centre, facing the approach */
    if (axis === 'x') rune(cx, hgt + 1, cz + dep, grand ? 0 : 1); else rune(cx + dep, hgt + 1, cz, 1);
    COUNTS.portals++;
  }

  function gnarledArchRoots(cx, cz, hgt, halfGap) {
    /* thick dark yew roots climbing both uprights, crossing over the lintel and gripping the ground */
    var sides = [-1, 1];
    for (var s = 0; s < 2; s++) {
      var sd = sides[s];
      var ux = cx + sd * (halfGap + 2);
      for (var y = 0; y <= hgt + 2; y++) {
        var wob = Math.round(Math.sin(y * 0.55 + s * 2.1) * 1.0);
        var zz = cz + 2 + (y % 5 === 0 ? 0 : 0);
        root(ux + wob, y, cz + 2);
        root(ux + wob + sd, y, cz + 2);
        if (y % 2 === 0) root(ux + wob, y, cz + 3);
        if (y % 3 === 1) root(ux + wob, y, cz + 1);
        if (y % 4 === 2) root(ux + sd * 3, y, cz + wob % 2);
        if (y > 2 && y % 3 === 0) root(ux - wob, y, cz - 2);
      }
      /* roots spilling out across the ground */
      var gx = ux + sd * 2;
      for (var g = 0; g < 5; g++) {
        root(gx + sd * Math.floor(g / 2), g % 2 === 0 ? 0 : 0, cz + 3 + g - 1);
        if (g < 3) root(gx + sd * g, -1, cz - 3 - Math.floor(g / 2));
      }
      root(ux + sd * 3, 1, cz + 2);
      /* small evergreen tufts caught in the roots */
      P(ux + sd * 1, hgt - 3, cz + 2, YEWLEAF, 'tuft');
      P(ux + sd * 2, Math.round(hgt * 0.45), cz + 2, YEWLEAF, 'tuft');
    }
    /* roots draped over the lintel top */
    var top = hgt + 3 + 3;
    for (var x = -halfGap - 3; x <= halfGap + 3; x++) {
      if ((x + 20) % 2 === 0) root(cx + x, hgt + 3, cz + 2);
      if ((x + 20) % 3 === 0) root(cx + x, hgt + 4, cz + 1);
    }
    for (var hx = -2; hx <= 2; hx++) root(cx + hx, hgt + 6, cz);
    root(cx - 3, hgt + 5, cz); root(cx + 3, hgt + 5, cz);
    /* hanging root tips from the lintel underside at the sides (never blocking the opening) */
    root(cx - halfGap, hgt, cz + 2); root(cx + halfGap, hgt, cz + 2);
    root(cx - halfGap, hgt - 1, cz + 2); root(cx + halfGap, hgt - 1, cz + 2);
  }

  function sentinel(cx, cz, salt) {
    /* gnarled ancient yew root-pillar: thick stepped trunk, twisting, with blocky evergreen tufts */
    var hgt = 17 + Math.floor(hsh(cx, cz, salt) * 4);
    var x = cx, z = cz;
    var nodes = [];
    for (var y = -6; y <= hgt; y++) {
      if (y > 3 && hsh(y, salt, 5) > 0.66) {
        if (hsh(y, salt, 6) > 0.5) x += hsh(y, salt, 7) > 0.5 ? 1 : -1; else z += hsh(y, salt, 8) > 0.5 ? 1 : -1;
        root(x, y - 1, z);
      }
      var rad = y < 3 ? 1 : (y < hgt - 5 ? 1 : 0);
      for (var dx = -rad; dx <= rad; dx++) for (var dz = -rad; dz <= rad; dz++) {
        if (rad === 1 && Math.abs(dx) === 1 && Math.abs(dz) === 1 && (y > 1 || hsh(dx + cx, dz + cz, y) > 0.5) && y > 6) continue;
        P(x + dx, y, z + dz, YEW, 'sentinel');
      }
      if (y < 4 && y >= 0) { /* buttress roots swelling at the foot */
        P(x + 2, y - 1, z, YEW, 'sentinel'); P(x - 2, y - 1, z, YEW, 'sentinel');
        P(x, y - 1, z + 2, YEW, 'sentinel'); P(x, y - 1, z - 2, YEW, 'sentinel');
      }
      nodes.push([x, y, z]);
    }
    /* sprawling ground roots */
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (var d = 0; d < dirs.length; d++) {
      var len = 3 + Math.floor(hsh(d, salt, 21) * 3);
      var rx = cx, rz = cz;
      for (var s = 1; s <= len; s++) {
        /* face-connected steps: diagonal roots advance one axis at a time */
        if (dirs[d][0] && dirs[d][1]) { if (s % 2 === 1) rx += dirs[d][0]; else rz += dirs[d][1]; }
        else { rx += dirs[d][0]; rz += dirs[d][1]; }
        if (s % 3 === 0 && hsh(s, d, salt) > 0.5 && !(dirs[d][0] && dirs[d][1])) { if (dirs[d][0]) rz += hsh(s, d, 22) > 0.5 ? 1 : -1; else rx += hsh(s, d, 22) > 0.5 ? 1 : -1; }
        root(rx, s < 3 ? 0 : -1, rz);
        if (s === 3) root(rx, 0, rz);
        if (s < 2) root(rx, 1, rz);
      }
    }
    /* twisted branches with blocky evergreen tufts */
    var nb = 5;
    for (var b = 0; b < nb; b++) {
      var ni = Math.floor(nodes.length * (0.5 + 0.42 * (b / nb)));
      var nd = nodes[clamp(ni, 0, nodes.length - 1)];
      var bx = nd[0], by = nd[1], bz = nd[2];
      var dd = dirs[(b * 3 + salt) % 8];
      var len2 = 3 + Math.floor(hsh(b, salt, 17) * 3);
      for (var s2 = 0; s2 < len2; s2++) {
        if (s2 % 2 === 0) {
          if (dd[0] && dd[1]) { bx += dd[0]; P(bx, by, bz, YEW, 'branch'); bz += dd[1]; }
          else { bx += dd[0]; bz += dd[1]; }
        } else by++;
        P(bx, by, bz, YEW, 'branch');
      }
      /* solid blocky tuft: plus-shaped cluster, 3 wide, 2 tall */
      for (var tx = -1; tx <= 1; tx++) for (var tz = -1; tz <= 1; tz++) {
        if (Math.abs(tx) + Math.abs(tz) > 1 && hsh(tx + bx, tz + bz, b) > 0.55) continue;
        P(bx + tx, by + 1, bz + tz, YEWLEAF, 'tuft');
      }
      P(bx, by + 2, bz, YEWLEAF, 'tuft');
      if (dd[0] && dd[1]) { P(bx + dd[0], by, bz, YEWLEAF, 'tuft'); P(bx + dd[0], by, bz + dd[1], YEWLEAF, 'tuft'); }
      else P(bx + dd[0], by, bz + dd[1], YEWLEAF, 'tuft');
      P(bx, by - 1, bz, YEWLEAF, 'tuft');
    }
    /* crown tuft */
    var top = nodes[nodes.length - 1];
    for (var qx = -1; qx <= 1; qx++) for (var qz = -1; qz <= 1; qz++) P(top[0] + qx, top[1] + 1, top[2] + qz, YEWLEAF, 'tuft');
    P(top[0], top[1] + 2, top[2], YEWLEAF, 'tuft');
    for (var sd2 = -1; sd2 <= 1; sd2 += 2) {
      P(top[0] + sd2, top[1], top[2], YEWLEAF, 'tuft'); P(top[0] + 2 * sd2, top[1], top[2], YEWLEAF, 'tuft');
      P(top[0], top[1], top[2] + sd2, YEWLEAF, 'tuft'); P(top[0], top[1], top[2] + 2 * sd2, YEWLEAF, 'tuft');
      P(top[0] + sd2, top[1] - 1, top[2], YEWLEAF, 'tuft'); P(top[0], top[1] - 1, top[2] + sd2, YEWLEAF, 'tuft');
    }
    COUNTS.sentinels++;
  }

  var RING_R = 16.5;
  var PATH = [], DAIS = [], WALLS = [];
  function buildPlan() {
    PLAN = new Map(); KIND = new Map();
    COUNTS = { menhirs: 0, portals: 0, sentinels: 0, runes: 0, roots: 0, path: 0, dais: 0, wall: 0 };
    PATH = []; DAIS = []; WALLS = [];
    var stations = 16;
    for (var i = 0; i < stations; i++) {
      var ang = i / stations * Math.PI * 2; /* 0 = east, PI/2 = south */
      var cx = Math.round(Math.cos(ang) * RING_R), cz = Math.round(Math.sin(ang) * RING_R);
      if (i % 4 === 0) {
        var axis = (i % 8 === 0) ? 'z' : 'x';
        trilithon(cx, cz, axis, i === 4 ? 12 : 11, 2, 11 + i, false);
      } else {
        var hgt = 11 + Math.floor(hsh(i, 3, 77) * 5); /* 11-15 tall */
        var leanX = 0, leanZ = 0;
        if (hsh(i, 4, 78) > 0.45) { if (Math.abs(cx) > Math.abs(cz)) leanX = cx > 0 ? 1 : -1; else leanZ = cz > 0 ? 1 : -1; }
        menhir(cx, cz, hgt, 20 + i, leanX, leanZ);
      }
    }
    /* low broken mossy ring-wall segments between the standing stones (1 block high, step-over) */
    for (var a2 = 0; a2 < 720; a2++) {
      var an = a2 / 720 * Math.PI * 2;
      var seg = Math.floor(((an / (Math.PI * 2)) * 16 + 0.5)) ;
      var frac = ((an / (Math.PI * 2)) * 16 + 0.5) - seg;
      if (frac < 0.30 || frac > 0.70) continue;
      if (hsh(a2, 1, 90) > 0.82) continue;
      var wx = Math.round(Math.cos(an) * (RING_R + 0.2)), wz = Math.round(Math.sin(an) * (RING_R + 0.2));
      if (has(wx, 1, wz)) continue;
      var wb = hsh(wx, wz, 12) > 0.7 ? MOSSB : (hsh(wx, wz, 13) > 0.5 ? MOSSY : COBBLE);
      P(wx, 1, wz, wb, 'wall');
      P(wx, 0, wz, MOSSY, 'wallbase');
      P(wx, -1, wz, COBBLE, 'wallbase');
      WALLS.push([wx, wz]);
    }

    /* grand gnarled entrance archway on the southern approach */
    var AZ = 24;
    trilithon(0, AZ, 'x', 18, 3, 41, true);
    gnarledArchRoots(0, AZ, 18, 3);
    COUNTS.portals--; /* counted as the grand arch, not a ring portal */

    /* worn mossy flagstone ceremonial walkway from the approach straight into the ring & up to the dais */
    for (var z = 6; z <= 34; z++) {
      var hw = z > 30 ? 1 : 2;
      for (var x = -hw; x <= hw; x++) {
        if (Math.abs(x) === hw && hw === 2 && hsh(x, z, 15) > 0.7) continue;
        var fb = hsh(x, z, 16);
        var blk = fb > 0.78 ? MOSS : (fb > 0.56 ? COBBLE : (fb > 0.22 ? MOSSY : BRICK));
        if (has(x, 1, z) && KIND.get(lk(x, 1, z)) !== 'wall') continue;
        P(x, 0, z, blk, 'path');
        PATH.push([x, z]);
      }
      if (z % 6 === 0) { P(-3, 0, z, MOSSB, 'path'); P(3, 0, z, MOSSB, 'path'); }
    }

    /* central low stepped circular mossy dais: outer step +1, inner crown +2 (step height 1, walkable) */
    for (var dx = -7; dx <= 7; dx++) for (var dz = -7; dz <= 7; dz++) {
      var r = Math.hypot(dx, dz);
      if (r <= 6.4) {
        var rim = r > 5.4;
        P(dx, 0, dz, MOSSY, 'daisbase');
        P(dx, 1, dz, rim ? (hsh(dx, dz, 31) > 0.55 ? MOSSB : MOSSY) : (hsh(dx, dz, 31) > 0.6 ? MOSSY : (hsh(dx, dz, 32) > 0.5 ? BRICK : COBBLE)), 'dais');
        DAIS.push([dx, dz, 1]);
      }
      if (r <= 4.3) {
        var edge = r > 3.3;
        P(dx, 2, dz, edge ? (hsh(dx, dz, 33) > 0.45 ? MOSSB : MOSSY) : stoneMix(dx, 2, dz, 34), 'dais');
        DAIS.push([dx, dz, 2]);
      }
    }
    /* rune ring inlaid around the outer dais step */
    for (var k = 0; k < 16; k++) {
      var ra = k / 16 * Math.PI * 2;
      var rx = Math.round(Math.cos(ra) * 5.6), rz = Math.round(Math.sin(ra) * 5.6);
      if (Math.abs(rx) <= 2 && rz > 0) continue;
      rune(rx, 1, rz, k % 2 === 0);
    }

    /* carved Celtic altar table on the dais crown: 4 legs, open shadow gap, heavy carved slab */
    var legs = [[-3, -1], [3, -1], [-3, 1], [3, 1]];
    for (var lg = 0; lg < legs.length; lg++) {
      P(legs[lg][0], 3, legs[lg][1], MOSSY, 'altar');
      P(legs[lg][0], 4, legs[lg][1], hsh(lg, 1, 36) > 0.5 ? BRICK : MOSSY, 'altar');
    }
    P(0, 3, 0, BRICK, 'altar'); P(0, 4, 0, MOSSY, 'altar');
    for (var ax = -3; ax <= 3; ax++) for (var az = -1; az <= 1; az++) {
      var rimA = Math.abs(ax) === 3 || Math.abs(az) === 1;
      P(ax, 5, az, rimA ? (hsh(ax, az, 37) > 0.6 ? MOSSB : MOSSY) : BRICK, 'altar');
    }
    /* rune inlay across the altar slab */
    rune(0, 5, 0, 0); rune(-1, 5, 0, 1); rune(1, 5, 0, 1); rune(-2, 5, 0, 0); rune(2, 5, 0, 0);
    /* carved offering stone on the slab centre */
    P(0, 6, 0, SLATE, 'altar');
    rune(0, 6, 0, 1);

    /* thick blocky yew roots entwining the altar legs and spilling down over the dais steps */
    var rootsPath = [
      /* west roots climbing the west legs and curling over the slab end */
      [-5, 1, -2], [-4, 1, -2], [-4, 2, -2], [-4, 2, -1], [-4, 3, -1], [-4, 4, -1], [-4, 5, -1], [-4, 6, -1], [-3, 6, -1], [-3, 6, 0],
      [-5, 1, 2], [-4, 1, 1], [-4, 2, 1], [-4, 3, 1], [-4, 4, 1], [-4, 5, 1], [-3, 6, 1],
      /* east roots */
      [5, 1, 2], [4, 1, 2], [4, 2, 2], [4, 2, 1], [4, 3, 1], [4, 4, 1], [4, 5, 1], [4, 6, 1], [3, 6, 1], [3, 6, 0],
      [5, 1, -2], [4, 1, -1], [4, 2, -1], [4, 3, -1], [4, 4, -1], [4, 5, -1], [3, 6, -1],
      /* north roots climbing the back of the altar */
      [-1, 1, -6], [0, 1, -6], [0, 1, -5], [0, 2, -5], [0, 2, -4], [0, 2, -3], [1, 2, -3], [1, 3, -2], [1, 4, -2], [1, 5, -2], [1, 6, -1],
      /* south roots spilling toward the walkway (kept low so the approach stays open) */
      [1, 1, 6], [0, 1, 6], [-1, 1, 5], [-2, 1, 5], [-2, 2, 4], [-2, 2, 3],
      /* ground roots snaking away across the arena floor */
      [-6, 0, 2], [-7, 0, 3], [-8, 0, 3], [6, 0, -2], [7, 0, -3], [8, 0, -3], [6, 0, 4], [-6, 0, -4], [7, 0, 1], [-7, 0, -1]
    ];
    for (var q = 0; q < rootsPath.length; q++) root(rootsPath[q][0], rootsPath[q][1], rootsPath[q][2]);
    rune(-5, 1, 0, 1); rune(5, 1, 0, 0);

    /* 4 ancient corner sentinel root-pillars */
    var SP4 = [[22, 22], [-22, 22], [22, -22], [-22, -22]];
    for (var s4 = 0; s4 < 4; s4++) sentinel(SP4[s4][0], SP4[s4][1], 50 + s4);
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
      for (var rr = 8; rr <= 20; rr += 6) vals.push(naturalTop(Math.round(CX + Math.cos(an) * rr), Math.round(CZ + Math.sin(an) * rr)));
    }
    vals.sort(function (p, q) { return p - q; });
    return vals[Math.floor(vals.length / 2)];
  }

  var ROADSKIP = 0;
  var FLOOR = new Map(); /* column -> target surface rel height */
  function columnTarget(lx, lz, natRel) {
    var r = Math.hypot(lx, lz);
    if (r <= 27) return 0;
    /* gently terraced blend out to the natural forest floor, max step 1 per block */
    var t = clamp((r - 27) / 8, 0, 1);
    var want = Math.round(natRel * t);
    return want;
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
        var done = false;
        /* bridge to a face neighbour of a connected block (corner/edge contact) */
        for (var dx = -1; dx <= 1 && !done; dx++) for (var dy = -1; dy <= 1 && !done; dy++) for (var dz = -1; dz <= 1 && !done; dz++) {
          if (!dx && !dy && !dz) continue;
          var ck = (x2 + dx) + ',' + (y2 + dy) + ',' + (z2 + dz);
          if (!conn.has(ck)) continue;
          var mids = [];
          if (dx) mids.push((x2 + dx) + ',' + y2 + ',' + z2);
          if (dy) mids.push(x2 + ',' + (y2 + dy) + ',' + z2);
          if (dz) mids.push(x2 + ',' + y2 + ',' + (z2 + dz));
          for (var mi = 0; mi < mids.length && !done; mi++) {
            var mk = mids[mi];
            if (solid.has(mk)) continue;
            var mp = mk.split(',');
            P(+mp[0], +mp[1], +mp[2], solid.get(loose[j]), KIND.get(loose[j]) || 'root');
            solid.set(mk, solid.get(loose[j]));
            done = true; fixed++;
          }
          if (!done && mids.length) {
            var mk2 = mids[0], mp2 = mk2.split(',');
            if (!solid.has(mk2)) { P(+mp2[0], +mp2[1], +mp2[2], solid.get(loose[j]), 'root'); solid.set(mk2, solid.get(loose[j])); done = true; fixed++; }
          }
        }
        if (!done) {
          /* drop straight down to the nearest connected block or the ground */
          for (var yy = y2 - 1; yy >= -6; yy--) {
            var dk = x2 + ',' + yy + ',' + z2;
            if (conn.has(dk) || yy === 0) break;
            if (!solid.has(dk)) { P(x2, yy, z2, solid.get(loose[j]), 'root'); solid.set(dk, solid.get(loose[j])); fixed++; }
          }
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
    var RMAX = 42;
    var blockCount = 0;
    var maxTop = FY;
    /* gather plan columns */
    var cols = {};
    PLAN.forEach(function (b, k) { var p = k.split(','); var ck = p[0] + ',' + p[2]; (cols[ck] = cols[ck] || []).push([+p[1], b, KIND.get(k)]); });

    for (var lx = -RMAX; lx <= RMAX; lx++) for (var lz = -RMAX; lz <= RMAX; lz++) {
      var r = Math.hypot(lx, lz);
      var inApproach = lz > 0 && Math.abs(lx) <= 6 && lz <= 35;
      if (r > 41 && !inApproach) continue;
      var wx = CX + lx, wz = CZ + lz;
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = naturalTop(wx, wz);
      var natRel = nat - FY;
      var tgt = columnTarget(lx, lz, natRel);
      if (inApproach && r > 27) tgt = Math.round(natRel * clamp((Math.max(r, lz) - 27) / 8, 0, 1));
      var list = cols[lx + ',' + lz] || [];
      /* surface block */
      var surfB = null, surfRel = tgt;
      var groundish = [];
      for (var i = 0; i < list.length; i++) if (list[i][0] <= 0 && list[i][1]) groundish.push(list[i]);
      var topGround = null;
      for (var g = 0; g < groundish.length; g++) if (groundish[g][0] === 0) topGround = groundish[g];
      if (tgt === 0) {
        if (topGround) surfB = topGround[1];
        else {
          var fh = hsh(lx, lz, 61);
          var patch = hsh(Math.floor(lx / 3), Math.floor(lz / 3), 62);
          surfB = patch > 0.74 ? MOSS : (patch < 0.08 ? POD : GRASS);
          if (fh > 0.93) surfB = MOSS;
        }
      } else {
        surfB = natRel === tgt ? null : GRASS;
      }
      var surfY = FY + tgt;
      var bottom = Math.max(1, Math.min(surfY, nat) - 7);
      for (var y = bottom; y < surfY; y++) {
        var under = null;
        for (var u = 0; u < groundish.length; u++) if (groundish[u][0] === y - FY) under = groundish[u][1];
        put(wx, y, wz, under || (y >= surfY - 3 ? DIRT : STONE));
      }
      if (surfB !== null) put(wx, surfY, wz, surfB);
      /* below-ground plan blocks deeper than bottom */
      for (var dgi = 0; dgi < groundish.length; dgi++) {
        var gy = FY + groundish[dgi][0];
        if (gy < bottom && groundish[dgi][0] < 0) put(wx, gy, wz, groundish[dgi][1]);
      }
      /* above-surface plan blocks */
      var topPlan = surfY;
      var above = list.filter(function (e) { return e[0] > 0; }).sort(function (p, q) { return p[0] - q[0]; });
      var clearFrom = surfY + 1;
      if (tgt !== 0 && !above.length) {
        /* outer blend: keep natural terrain but shave/raise to target */
        if (nat > surfY) { for (var yc = surfY + 1; yc <= nat + 12; yc++) { var ob = getv(wx, yc, wz); if (ob && !isPlaced(wx, yc, wz)) put(wx, yc, wz, 0); } }
        continue;
      }
      var written = {};
      for (var ai = 0; ai < above.length; ai++) {
        var yy = FY + above[ai][0];
        put(wx, yy, wz, above[ai][1]);
        written[yy] = 1;
        if (above[ai][1]) blockCount++;
        if (yy > topPlan) topPlan = yy;
      }
      /* clear everything else above the surface up to the old canopy */
      var clearTo = Math.min(SKY, Math.max(topPlan, nat) + 24);
      for (var yk = clearFrom; yk <= clearTo; yk++) {
        if (written[yk]) continue;
        var ob2 = getv(wx, yk, wz);
        if (ob2 && !isPlaced(wx, yk, wz)) put(wx, yk, wz, 0);
      }
      if (topPlan > maxTop) maxTop = topPlan;
    }
    /* plan blocks below ground in columns (roots / foundations) are already handled for rel<0 only if listed in groundish; handle deep ones */
    U.blockCount = blockCount;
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
    if (dm && dm.on !== 0 && W >= 600 && !dm.sample) return false;
    return true;
  }

  function recordPoints() {
    var pts = [
      { kind: 'approach', x: CX, y: FY + 1, z: CZ + 33 },
      { kind: 'entrance_arch', x: CX, y: FY + 1, z: CZ + 24 },
      { kind: 'south_portal', x: CX, y: FY + 1, z: CZ + 15 },
      { kind: 'altar', x: CX, y: FY + 2, z: CZ + 3 },
      { kind: 'arena_center', x: CX, y: FY + 3, z: CZ },
      { kind: 'arena_west', x: CX - 10, y: FY + 1, z: CZ },
      { kind: 'arena_east', x: CX + 10, y: FY + 1, z: CZ },
      { kind: 'arena_north', x: CX, y: FY + 1, z: CZ - 10 }
    ];
    for (var i = 1; i < 16; i += 2) {
      var ang = i / 16 * Math.PI * 2;
      pts.push({ kind: 'menhir', x: CX + Math.round(Math.cos(ang) * RING_R), y: FY + 10, z: CZ + Math.round(Math.sin(ang) * RING_R) });
    }
    var SP4 = [[22, 22], [-22, 22], [22, -22], [-22, -22]];
    for (var s = 0; s < 4; s++) pts.push({ kind: 'sentinel', x: CX + SP4[s][0], y: FY + 18, z: CZ + SP4[s][1] });
    U.points = pts;
  }

  function countKinds() {
    var m = 0, p = 0, s = 0, ru = 0, ro = 0, pa = 0, da = 0, wa = 0;
    var seenMen = {};
    KIND.forEach(function (kind) {
      if (kind === 'rune') ru++;
      else if (kind === 'root' || kind === 'branch' || kind === 'sentinel') ro++;
      else if (kind === 'path') pa++;
      else if (kind === 'dais') da++;
      else if (kind === 'wall') wa++;
    });
    U.menhirs = COUNTS.menhirs; U.portals = COUNTS.portals; U.arches = COUNTS.portals + 1; U.sentinels = COUNTS.sentinels;
    U.runeBlocks = ru; U.rootBlocks = ro; U.pathCells = pa; U.daisCells = da; U.wallCells = wa;
  }

  var SITE = null, seenWorld = null, APPLIED_WORLD = null;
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
    APPLIED_WORLD = world;
    U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
    countKinds();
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
      if (seenWorld !== world) {
        seenWorld = world;
        U.built = 0; U.siteReady = 0; ORIG = new Map();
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
    o.drawCalls = 0; o.lights = 0; o.mountains = 0;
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
    seenWorld = null; U.built = 0;
    tick();
  };
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b, KIND.get(k) || '']); }); return out; };
  U.tick = tick;

  try { setTimeout(tick, 2500); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
