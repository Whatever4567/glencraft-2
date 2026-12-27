
/* GLX-COASTAL-CLIFFS-PEAKS-367 (Earth Accuracy 3d)
   Terraced coastal sea cliffs, white shoreline surf, jagged snow-capped alpine peaks,
   golden sunset sea reflection, concentric terraced emerald hills, winding valley streams,
   and true sculpted 3D volumetric distant alpine mountains replacing flat horizon silhouette rings.
   Native-block terrain uses 0 draw calls. Meshes: 1 volumetric range + 1 surf + 1 sea reflection + 1 warm horizon glow.
   Off-switches: ?noCoastalPeaks367=1, window.__noCoastalPeaks367 = true, localStorage.glen_nocoastalpeaks367 = '1'.
   QA: window.__coastalPeaks367 = { stats(), teleportTo(index), setTimePreview(t) }. */
(function glxCoastalCliffsPeaks367(WIN) {
  'use strict';
  var U = WIN.__coastalPeaks367 = {
    ver: 'cp367-1', enabled: 1, worldKey: null, lockedOrigin: null, runs: 0, ticks: 0, walkChecks: 0,
    cliffsBuilt: 0, peaksBuilt: 0, emeraldHillsBuilt: 0, valleyStreamsBuilt: 0, surfQuads: 0,
    seaReflectionActive: 0, drawCalls: 0, blocksModified: 0, chunksDirtied: 0,
    minSpawnDist: null, minCastleClearance: null, points: [], alreadyApplied: 0, markerWritten: 0,
    suppressedFlatHorizon: false, volumetric3DPeaks: 0, volumetricDepth: 0, hideReason: null,
    propsVisible: 0, waitingForMap: 0, err: null, previewT: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }

  function isOff() {
    try { if (WIN.__noCoastalPeaks367) return true; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noCoastalPeaks367') >= 0) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nocoastalpeaks367') === '1') return true; } catch (_) {}
    return false;
  }
  if (isOff()) {
    U.enabled = 0;
    U.stats = function () {
      return { enabled: 0, off: 1, drawCalls: 0, cliffsBuilt: 0, peaksBuilt: 0, emeraldHillsBuilt: 0, valleyStreamsBuilt: 0,
        surfQuads: 0, seaReflectionActive: 0, points: [], minSpawnDist: null, minCastleClearance: null,
        blocksModified: 0, chunksDirtied: 0, suppressedFlatHorizon: false, volumetric3DPeaks: 0, err: null };
    };
    U.teleportTo = function () { return null; };
    U.setTimePreview = function () { return null; };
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

  function hsh(x, z, s) {
    var h = (((x | 0) * 374761393) ^ ((z | 0) * 668265263) ^ ((s | 0) * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, z, s) {
    var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    var a = hsh(xi, zi, s), b = hsh(xi + 1, zi, s), c = hsh(xi, zi + 1, s), d = hsh(xi + 1, zi + 1, s);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function ridged(x, z, s) { var n = 1 - Math.abs(2 * vnoise(x, z, s) - 1); return n * n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var ID = function (x, y, z) { return (x * H + y) * D + z; };
  function B(x, y, z) { if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return -1; return world[ID(x, y, z)]; }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 5 && s < H - 5) return s | 0; } } catch (_) {}
    try { if (typeof SEA === 'number') return SEA | 0; } catch (_) {}
    return 41;
  }

  var AIR = 0, WATER = 5, LAVA = 52, GRAVEL = 202, SLATE = 152, SNOWB = 255;
  var NAT = null, PLANTB = null;
  function snowId() {
    try { if (T.SNOW !== undefined) return T.SNOW; } catch (_) {}
    try { if (T.PACKSNOW !== undefined) return T.PACKSNOW; } catch (_) {}
    return 255;
  }
  function buildSets() {
    var t = T;
    NAT = {}; PLANTB = {};
    if (t.GRAVEL !== undefined) GRAVEL = t.GRAVEL;
    if (t.SLATE !== undefined) SLATE = t.SLATE;
    SNOWB = snowId();
    [t.GRASS, t.DIRT, t.STONE, t.HEATHER, t.WATER, t.SAND, t.PEAT, t.COBBLE, t.MOSSYBRICK, t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL,
      t.BLUEBELL, t.COALORE, t.IRONORE, t.COPPERORE, t.GOLDORE, t.DIAMONDORE, t.REDORE, t.LAVA, t.MUD, t.SANDSTONE, t.DEEPSLATE,
      t.GRAVEL, t.SNOW, t.PACKSNOW, t.SLATE, t.PODZOL, 142, 144, 202, 238, 239, 209, 255].forEach(function (b) { if (b !== undefined) NAT[b] = 1; });
    NAT[0] = 1;
    try { if (typeof LEAFY !== 'undefined') for (var i = 0; i < 1024; i++) if (LEAFY[i]) NAT[i] = 1; } catch (_) {}
    try { if (typeof LOGGY !== 'undefined') for (var j = 0; j < 1024; j++) if (LOGGY[j]) NAT[j] = 1; } catch (_) {}
    try { if (typeof PLANT !== 'undefined') for (var k = 0; k < 1024; k++) if (PLANT[k]) PLANTB[k] = 1; } catch (_) {}
    [t.TALLGRASS, t.THISTLE, t.DANDELION, t.DAFFODIL, t.BLUEBELL, 238, 239].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
  }
  function isLeafLog(b) {
    try { return !!((typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b])); } catch (_) { return false; }
  }
  function isPlaced(i) { try { return typeof placedSet !== 'undefined' && placedSet && placedSet.has(i); } catch (_) { return false; } }

  var TOP = null, FLAGS = null;
  function colInfo(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= D) return { top: -1, prot: true, tree: false, surf: 0, water: false };
    var ck = x * D + z;
    if (TOP && TOP[ck] !== -32768) return { top: TOP[ck], prot: !!(FLAGS[ck] & 1), tree: !!(FLAGS[ck] & 2), surf: TOP[ck] >= 0 ? world[ID(x, TOP[ck], z)] : 0, water: !!(FLAGS[ck] & 4) };
    var top = -1, prot = false, tree = false, water = false;
    for (var y = H - 1; y >= 1; y--) {
      var i = ID(x, y, z), b = world[i];
      if (isPlaced(i)) prot = true;
      if (!b) continue;
      if (b === WATER) water = true;
      if (isLeafLog(b)) tree = true;
      if (!NAT[b]) prot = true;
      if (top < 0 && b !== WATER && b !== LAVA && !PLANTB[b] && !isLeafLog(b)) top = y;
    }
    if (top < 0 && water) top = SEA - 1;
    if (TOP) { TOP[ck] = top; FLAGS[ck] = (prot ? 1 : 0) | (tree ? 2 : 0) | (water ? 4 : 0); }
    return { top: top, prot: prot, tree: tree, surf: top >= 0 ? world[ID(x, top, z)] : 0, water: water };
  }
  function forgetCol(x, z) { if (TOP && x >= 0 && z >= 0 && x < W && z < D) TOP[x * D + z] = -32768; }
  function isSea(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= D) return false;
    if (B(x, SEA - 1, z) === WATER) return true;
    var ci = colInfo(x, z);
    if (ci.water && ci.top < SEA) return true;
    return false;
  }
  function seaNear(x, z, rad) {
    for (var dx = -rad; dx <= rad; dx++) for (var dz = -rad; dz <= rad; dz++) {
      if (!dx && !dz) continue;
      if (isSea(x + dx, z + dz)) return true;
    }
    return false;
  }
  function isLand(x, z) {
    var ci = colInfo(x, z);
    return ci.top >= SEA && ci.surf !== WATER && !ci.prot;
  }

  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({ k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28 }); }
    } catch (_) {}
    try { var bc = WIN.__gb6 && WIN.__gb6.blackC ? WIN.__gb6.blackC() : null; if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 28 }); } catch (_) {}
    return out;
  }
  function castleClear(cs, x, z) {
    var m = Infinity;
    for (var i = 0; i < cs.length; i++) { var d = Math.hypot(x - cs[i].x, z - cs[i].z) - cs[i].r; if (d < m) m = d; }
    return m;
  }
  function spawnOrigin() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length) return [g9spawn[0] | 0, g9spawn[2] | 0, 'g9spawn']; } catch (_) {}
    try { var q = WIN.__qr1398; if (q && q.spawn && q.spawn.length) return [q.spawn[0] | 0, (q.spawn[2] !== undefined ? q.spawn[2] : q.spawn[1]) | 0, 'qr']; } catch (_) {}
    try { if (typeof P !== 'undefined' && P) return [Math.floor(P.x), Math.floor(P.z), 'player']; } catch (_) {}
    return [W >> 1, D >> 1, 'center'];
  }
  function curve(ax, az, bx, bz, ph) {
    var L = Math.hypot(bx - ax, bz - az), N = Math.max(4, Math.ceil(L)), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, pts = [];
    var amp = Math.min(22, L * 0.1);
    for (var t = 0; t <= N; t++) { var f = t / N, tap = Math.sin(Math.PI * f), off = tap * (amp * Math.sin(f * 6.283 * 0.9 + ph) + amp * 0.4 * Math.sin(f * 6.283 * 2.3 + ph * 1.7)); pts.push([ax + ux * t + nx * off, az + uz * t + nz * off]); }
    for (var p = 0; p < 3; p++) for (var i = 1; i < pts.length - 1; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4; pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; }
    return pts;
  }
  var PATHS = null;
  function buildPathMask(sx, sz, cs) {
    PATHS = new Uint8Array(W * D);
    function stamp(pts) {
      for (var i = 0; i < pts.length; i++) {
        var px = Math.round(pts[i][0]), pz = Math.round(pts[i][1]);
        for (var dx = -7; dx <= 7; dx++) for (var dz = -7; dz <= 7; dz++) {
          var x = px + dx, z = pz + dz; if (x < 0 || z < 0 || x >= W || z >= D) continue;
          PATHS[x * D + z] = 1;
        }
      }
    }
    var ph = 0.7;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], L = Math.hypot(c.x - sx, c.z - sz); if (L < c.r + 14) continue;
      var ux = (c.x - sx) / L, uz = (c.z - sz) / L;
      stamp(curve(sx + 0.5 + ux * 4, sz + 0.5 + uz * 4, c.x - ux * (c.r + 3), c.z - uz * (c.r + 3), ph += 1.3));
    }
    var spots = [[-16, 4], [13, -9], [17, 6], [11, 16]];
    for (i = 0; i < spots.length; i++) stamp(curve(sx + 0.5, sz + 0.5, sx + 0.5 + spots[i][0], sz + 0.5 + spots[i][1], ph += 0.9));
  }
  function onPath(x, z) { return !!(PATHS && x >= 0 && z >= 0 && x < W && z < D && PATHS[x * D + z]); }

  var OTHERS = [];
  function gatherOthers() {
    OTHERS = [];
    function add(list, defR) {
      if (!list || !list.length) return;
      for (var i = 0; i < list.length; i++) {
        var q = list[i]; if (!q) continue;
        var x = q.x, z = q.z; if (typeof x !== 'number' || typeof z !== 'number') continue;
        var r = typeof q.r === 'number' ? q.r : (typeof q.radius === 'number' ? q.radius : defR);
        OTHERS.push({ x: x, z: z, r: r });
      }
    }
    var names = ['__landmarks350', '__landmarks347', '__livingHighlands360', '__dramaticHighlands361', '__auroraBrochs362', '__glensWeirs363',
      '__firmamentBiomes365', '__firmamentSettlements365', '__villagePolish367', '__worldSculpt350', '__lochSculpt362', '__craftSculpt363'];
    for (var n = 0; n < names.length; n++) {
      try {
        var api = WIN[names[n]]; if (!api || typeof api.stats !== 'function') continue;
        var s = api.stats(); if (!s) continue;
        add(s.landmarks, 9); add(s.points, 9); add(s.placements, 8);
      } catch (_) {}
    }
  }
  function nearOther(x, z, r) {
    for (var i = 0; i < OTHERS.length; i++) { var o = OTHERS[i]; if (Math.hypot(x - o.x, z - o.z) < o.r + r + 3) return true; }
    return false;
  }

  var TOUCH = null, modified = 0, skippedProt = 0;
  var MINSP = Infinity, MINCC = Infinity;
  var SEA = 41, CS = [], ORIGIN = [0, 0], MARGIN = 8;
  function put(x, y, z, v) {
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= H - 6) return false;
    if ((x === 5 && z === 5) || (x === W - 6 && z === D - 6)) return false;
    var i = ID(x, y, z);
    if (isPlaced(i)) { skippedProt++; return false; }
    var o = world[i];
    if (o === v) return false;
    if (o && !NAT[o] && !PLANTB[o]) { skippedProt++; return false; }
    world[i] = v; modified++;
    TOUCH[x * D + z] = 1;
    forgetCol(x, z);
    var ds = Math.hypot(x - ORIGIN[0], z - ORIGIN[1]); if (ds < MINSP) MINSP = ds;
    var dc = castleClear(CS, x, z); if (dc < MINCC) MINCC = dc;
    return true;
  }

  function columnSafe(x, z, spawnMin, castleMin) {
    if (x < MARGIN || z < MARGIN || x >= W - MARGIN || z >= D - MARGIN) return null;
    if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < spawnMin) return null;
    if (castleClear(CS, x, z) < castleMin) return null;
    if (onPath(x, z)) return null;
    if (nearOther(x, z, 2)) return null;
    var ci = colInfo(x, z);
    if (ci.prot || ci.tree || ci.top < 1) return null;
    return ci;
  }
  function footprintOK(cx, cz, R, spawnMin, castleMin, allowWater) {
    for (var x = cx - R - 1; x <= cx + R + 1; x++) for (var z = cz - R - 1; z <= cz + R + 1; z++) {
      if (Math.hypot(x - cx, z - cz) > R + 1.2) continue;
      if (x < MARGIN || z < MARGIN || x >= W - MARGIN || z >= D - MARGIN) return false;
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < spawnMin) return false;
      if (castleClear(CS, x, z) < castleMin) return false;
      if (onPath(x, z)) return false;
      if (nearOther(x, z, 1)) return false;
      var ci = colInfo(x, z);
      if (ci.prot || ci.tree) return false;
      if (!allowWater && (ci.top < SEA || ci.surf === WATER)) return false;
    }
    for (var p = 0; p < U.points.length; p++) {
      var q = U.points[p];
      if (Math.hypot(cx - q.x, cz - q.z) < (q.r || 8) + R + 4) return false;
    }
    return true;
  }
  function setColumnTop(x, z, newTop, fill, surface) {
    var ci = colInfo(x, z);
    if (ci.top < 1 || ci.prot || ci.tree) return;
    newTop = clamp(newTop | 0, 2, H - 10);
    var y;
    if (newTop > ci.top) {
      for (y = ci.top + 1; y <= newTop; y++) put(x, y, z, y === newTop ? surface : fill);
      for (y = newTop + 1; y <= Math.min(H - 7, newTop + 5); y++) {
        var b = B(x, y, z);
        if (b > 0 && (PLANTB[b] || b === SNOWB)) put(x, y, z, AIR);
      }
    } else if (newTop < ci.top) {
      for (y = ci.top; y > newTop; y--) {
        var bb = B(x, y, z);
        if (bb > 0 && (NAT[bb] || PLANTB[bb])) put(x, y, z, AIR);
      }
      put(x, newTop, z, surface);
    } else {
      put(x, newTop, z, surface);
    }
  }
  function paintBody(x, z, fromY, toY, mat) {
    for (var y = fromY; y <= toY; y++) {
      var b = B(x, y, z);
      if (b === WATER) continue;
      if (b === 0) put(x, y, z, mat);
      else if (NAT[b] || PLANTB[b]) put(x, y, z, mat);
    }
  }

  function regionAt(x, z) {
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.regionAt === 'function') return String(dm.regionAt(x, z) || '');
    } catch (_) {}
    return '';
  }

  /* ================= coastal terraced headlands ================= */
  var CLIFFS = [];
  function seawardOf(x, z) {
    var sx = 0, sz = 0, n = 0;
    for (var dx = -4; dx <= 4; dx++) for (var dz = -4; dz <= 4; dz++) {
      if (!dx && !dz) continue;
      if (isSea(x + dx, z + dz)) { sx += dx; sz += dz; n++; }
    }
    if (!n) return null;
    var L = Math.hypot(sx, sz); if (L < 0.2) return null;
    return [sx / L, sz / L];
  }
  function buildCliffs(salt) {
    var cand = [];
    var step = (W > 700) ? 4 : 2;
    for (var x = MARGIN + 2; x < W - MARGIN - 2; x += step) for (var z = MARGIN + 2; z < D - MARGIN - 2; z += step) {
      if (!isLand(x, z)) continue;
      var seaN = 0;
      for (var rdx = -5; rdx <= 5; rdx++) for (var rdz = -5; rdz <= 5; rdz++) {
        if (!rdx && !rdz) continue;
        if (isSea(x + rdx, z + rdz)) seaN++;
      }
      if (!seaN) continue;
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 36) continue;
      if (castleClear(CS, x, z) < 24) continue;
      var sw = seawardOf(x, z); if (!sw) continue;
      var ci = colInfo(x, z);
      if (ci.prot || ci.tree) continue;
      var reg = regionAt(x, z);
      var score = seaN * 2 + hsh(x, z, salt) * 3 + Math.min(6, ci.top - SEA);
      if (reg === 'ocean' || reg === 'ice_wall' || reg === 'space') score -= 4;
      cand.push({ x: x, z: z, sx: sw[0], sz: sw[1], score: score, top: ci.top });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var made = 0;
    for (var c = 0; c < cand.length && made < 3; c++) {
      var sh = cand[c];
      var far = true;
      for (var k = 0; k < CLIFFS.length; k++) if (Math.hypot(sh.x - CLIFFS[k].x, sh.z - CLIFFS[k].z) < 46) far = false;
      if (!far) continue;
      if (!footprintOK(sh.x, sh.z, 16, 36, 24, true)) continue;
      var tx = -sh.sz, tz = sh.sx;
      var lip = SEA + 6 + Math.floor(hsh(sh.x, sh.z, salt + 3) * 3);
      var changed = 0;
      for (var t = -18; t <= 18; t++) {
        var sweep = Math.sin((t + 18) / 36 * Math.PI);
        if (sweep < 0.18) continue;
        for (var s = -3; s <= 16; s++) {
          var x = Math.round(sh.x - sh.sx * s + tx * t);
          var z = Math.round(sh.z - sh.sz * s + tz * t);
          if (s < 0) {
            if (!isSea(x, z) && colInfo(x, z).top > SEA) continue;
            if (!columnSafe(x, z, 36, 24) && !isSea(x, z)) continue;
            if (castleClear(CS, x, z) < 24) continue;
            if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 36) continue;
            if (onPath(x, z)) continue;
            var jag = hsh(x, z, salt + 9);
            if (s <= -1 && jag > 0.42) {
              var bh = SEA - 1 + (jag > 0.78 ? 2 : (jag > 0.6 ? 1 : 0));
              var bed = 2;
              for (var yy = SEA - 4; yy <= bh; yy++) if (B(x, yy, z) === WATER || B(x, yy, z) === 0 || NAT[B(x, yy, z)]) put(x, yy, z, (jag > 0.7 ? T.COBBLE : T.STONE));
              changed++;
            }
            if (s === -2 && jag > 0.86) {
              var stackTop = SEA + 3 + Math.floor(jag * 3);
              for (yy = Math.max(2, SEA - 3); yy <= stackTop; yy++) put(x, yy, z, yy === stackTop ? T.COBBLE : T.STONE);
              changed++;
            }
            continue;
          }
          var ci2 = columnSafe(x, z, 36, 24);
          if (!ci2) continue;
          if (ci2.top < SEA - 1) continue;
          var inland = s;
          var terrace = 0;
          if (inland >= 2) terrace = Math.floor((inland - 2) / 3) * (hsh(Math.round(t / 4), inland, salt) > 0.55 ? 2 : 1);
          var target = lip + terrace + Math.round((vnoise(t * 0.18, s * 0.18, salt) - 0.5) * 1.2);
          if (s <= 1) target += (hsh(x, z, salt + 5) > 0.62 ? 1 : 0) - (hsh(x, z, salt + 6) > 0.78 ? 1 : 0);
          target = clamp(target, SEA + 4, H - 10);
          if (ci2.top > target + 5) continue;
          var cliffZone = s <= 2.2;
          var surf = cliffZone ? ((hsh(x, z, salt + 2) > 0.5) ? T.STONE : T.COBBLE) : T.GRASS;
          if (!cliffZone && terrace === 0 && s < 4) surf = T.GRASS;
          setColumnTop(x, z, target, cliffZone ? T.STONE : T.DIRT, surf);
          if (cliffZone) paintBody(x, z, Math.max(2, SEA - 2), target - 1, hsh(x, z, salt + 4) > 0.45 ? T.STONE : T.COBBLE);
          changed++;
        }
      }
      if (changed < 40) continue;
      CLIFFS.push({ x: sh.x, z: sh.z, sx: sh.sx, sz: sh.sz, y: lip });
      U.points.push({ kind: 'cliff', type: 'cliff', x: sh.x, y: lip, z: sh.z, r: 18 });
      made++;
    }
    U.cliffsBuilt = made;
  }

  /* ================= snow-capped alpine peaks ================= */
  var PEAKS = [];
  function buildPeaks(salt) {
    var cand = [];
    var step = (W > 700) ? 6 : 3;
    for (var x = MARGIN + 8; x < W - MARGIN - 8; x += step) for (var z = MARGIN + 8; z < D - MARGIN - 8; z += step) {
      var ci = columnSafe(x, z, 48, 26);
      if (!ci || ci.top < SEA + 2) continue;
      if (isSea(x, z)) continue;
      var reg = regionAt(x, z);
      if (reg === 'ocean' || reg === 'ice_wall' || reg === 'space' || reg === 'outer_realms') continue;
      if (reg === 'yew_woods' || reg === 'hawthorn_scrub') continue;
      if (!reg) {
        var cx0 = W * 0.5, cz0 = D * 0.5;
        var north = z < cz0 - 8;
        var west = x < cx0 - 8;
        if (!north && !west) continue;
        if (z > cz0 + 18 && !west) continue;
      } else {
        var cx1 = W * 0.5, cz1 = D * 0.5;
        try {
          var dm = WIN.__discMap364;
          if (dm && typeof dm.center === 'function') { var cc = dm.center(); if (cc && isFinite(cc[0])) { cx1 = cc[0]; cz1 = cc[1]; } }
        } catch (_) {}
        if (z > cz1 + 40 && reg !== 'snowdonia' && x > cx1 - 40) continue;
      }
      var score = ci.top + ridged(x * 0.03, z * 0.03, salt) * 8 + hsh(x, z, salt) * 2;
      if (reg === 'snowdonia') score += 28;
      else if (reg === 'scots_pine') score += 18;
      else if (reg === 'outer_continent') score += 6;
      cand.push({ x: x, z: z, score: score, top: ci.top });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var made = 0;
    for (var c = 0; c < cand.length && made < 3; c++) {
      var pk = cand[c];
      var R = 12;
      if (!footprintOK(pk.x, pk.z, R, 48, 26, false)) continue;
      var sep = true;
      for (var k = 0; k < PEAKS.length; k++) if (Math.hypot(pk.x - PEAKS[k].x, pk.z - PEAKS[k].z) < 34) sep = false;
      if (!sep) continue;
      var rise = 12 + Math.floor(hsh(pk.x, pk.z, salt + 8) * 6);
      var base = pk.top;
      var summit = clamp(base + rise, base + 10, H - 10);
      rise = summit - base;
      if (rise < 10) continue;
      var wrote = 0;
      for (var dx = -R - 1; dx <= R + 1; dx++) for (var dz = -R - 1; dz <= R + 1; dz++) {
        var x = pk.x + dx, z = pk.z + dz;
        var d = Math.hypot(dx, dz);
        var ang = Math.atan2(dz, dx);
        var wob = 1 + 0.16 * Math.sin(ang * 3 + salt) + 0.08 * Math.sin(ang * 5 - 1.2);
        var dn = d / (R * wob);
        if (dn > 1) continue;
        var ci2 = columnSafe(x, z, 48, 26);
        if (!ci2) continue;
        var ridge = ridged(x * 0.11, z * 0.11, salt + 4);
        var spur = Math.pow(Math.abs(Math.cos(ang * 2.0 + 0.4)), 3);
        var shape = Math.pow(1 - dn, 1.15) * (0.62 + 0.38 * ridge) + spur * Math.pow(1 - dn, 1.8) * 0.22;
        var target = Math.round(base + rise * shape);
        if (dn < 0.12) target = Math.max(target, summit - (dn < 0.05 ? 0 : 1));
        target = clamp(target, ci2.top, H - 10);
        if (target <= ci2.top && dn > 0.2) {
          if (dn < 0.85 && ci2.surf !== SNOWB) {
            /* keep existing height but expose rock on steep shoulders */
          } else continue;
        }
        var rel = (target - base) / Math.max(1, rise);
        var gully = ridge < 0.38 && rel > 0.42;
        var surf;
        if (rel > 0.68 || gully || (rel > 0.55 && ridge > 0.62)) surf = SNOWB;
        else if (rel > 0.28) surf = (hsh(x, z, salt + 1) > 0.5 ? T.STONE : (SLATE || T.COBBLE));
        else surf = (hsh(x, z, salt + 2) > 0.7 ? T.COBBLE : T.STONE);
        if (target > ci2.top) setColumnTop(x, z, target, rel > 0.35 ? T.STONE : T.DIRT, surf);
        else if (rel > 0.25) put(x, ci2.top, z, surf);
        if (rel > 0.32) paintBody(x, z, Math.max(ci2.top - 2, target - 6), Math.max(2, target - 1), hsh(x, z, salt + 7) > 0.5 ? T.STONE : SLATE);
        wrote++;
      }
      if (wrote < 30) continue;
      PEAKS.push({ x: pk.x, z: pk.z, y: summit });
      U.points.push({ kind: 'peak', type: 'peak', x: pk.x, y: summit, z: pk.z, r: 14 });
      made++;
    }
    U.peaksBuilt = made;
  }

  /* ================= concentric terraced emerald hills ================= */
  var HILLS = [];
  function buildHills(salt) {
    var cand = [];
    var step = (W > 700) ? 6 : 3;
    for (var x = MARGIN + 10; x < W - MARGIN - 10; x += step) for (var z = MARGIN + 10; z < D - MARGIN - 10; z += step) {
      var ci = columnSafe(x, z, 34, 24);
      if (!ci || ci.top <= SEA + 1 || ci.surf === WATER) continue;
      var reg = regionAt(x, z);
      if (reg === 'ocean' || reg === 'ice_wall' || reg === 'space') continue;
      var score = hsh(x, z, salt + 11) * 6 + (ci.surf === T.GRASS ? 4 : 0) - Math.abs(ci.top - (SEA + 6)) * 0.15;
      if (reg === 'oak_woods' || reg === 'emerald_glens' || reg === 'birch_woods') score += 5;
      cand.push({ x: x, z: z, score: score, top: ci.top });
    }
    cand.sort(function (a, b) { return b.score - a.score; });
    var made = 0;
    for (var c = 0; c < cand.length && made < 4; c++) {
      var hl = cand[c];
      var R = 13 + (made % 2);
      if (!footprintOK(hl.x, hl.z, R, 34, 24, false)) continue;
      var okSep = true;
      for (var k = 0; k < HILLS.length; k++) {
        var dd = Math.hypot(hl.x - HILLS[k].x, hl.z - HILLS[k].z);
        if (dd < 30) okSep = false;
      }
      if (!okSep) continue;
      var base = hl.top;
      var dome = 6 + (made % 3);
      var wrote = 0;
      for (var dx = -R - 2; dx <= R + 2; dx++) for (var dz = -R - 2; dz <= R + 2; dz++) {
        var x = hl.x + dx, z = hl.z + dz;
        var d = Math.hypot(dx, dz);
        var ang = Math.atan2(dz, dx);
        var wob = 1 + 0.10 * Math.sin(ang * 3 + made) + 0.06 * Math.sin(ang * 5 + salt * 0.01);
        var dn = d / (R * wob);
        if (dn > 1.02) continue;
        var ci2 = columnSafe(x, z, 34, 24);
        if (!ci2 || ci2.top < SEA) continue;
        var raw = dome * (1 - dn * dn);
        var terr = Math.floor(raw + 0.001);
        if (terr < 0) terr = 0;
        var target = base + terr;
        if (ci2.top > target + 3) continue;
        var surf = T.GRASS;
        setColumnTop(x, z, Math.max(target, Math.min(ci2.top, target)), T.DIRT, surf);
        if (target >= ci2.top) setColumnTop(x, z, target, T.DIRT, surf);
        else if (ci2.top - target <= 2) setColumnTop(x, z, target, T.DIRT, surf);
        wrote++;
      }
      if (wrote < 40) continue;
      HILLS.push({ x: hl.x, z: hl.z, y: base + dome, r: R, base: base });
      U.points.push({ kind: 'emerald_hill', type: 'emerald_hill', x: hl.x, y: base + dome, z: hl.z, r: R });
      made++;
    }
    U.emeraldHillsBuilt = made;
  }

  /* ================= winding valley streams ================= */
  function buildStreams(salt) {
    var made = 0;
    if (HILLS.length < 2) {
      U.valleyStreamsBuilt = 0;
      return;
    }
    var pairs = [];
    for (var i = 0; i < HILLS.length; i++) for (var j = i + 1; j < HILLS.length; j++) {
      pairs.push({ a: HILLS[i], b: HILLS[j], d: Math.hypot(HILLS[i].x - HILLS[j].x, HILLS[i].z - HILLS[j].z) });
    }
    pairs.sort(function (p, q) { return p.d - q.d; });
    for (var p = 0; p < pairs.length && made < 1; p++) {
      var A = pairs[p].a, Bh = pairs[p].b;
      var mx = (A.x + Bh.x) / 2, mz = (A.z + Bh.z) / 2;
      var vx = Bh.x - A.x, vz = Bh.z - A.z, L = Math.hypot(vx, vz) || 1;
      var px = -vz / L, pz = vx / L;
      var half = 22;
      var cells = [];
      var bad = 0, good = 0;
      for (var t = -half; t <= half; t++) {
        var me = Math.sin(t * 0.22 + salt + made) * 3.2 + Math.sin(t * 0.09 + 1.7) * 1.6;
        var cx = mx + px * t + (vx / L) * me;
        var cz = mz + pz * t + (vz / L) * me;
        cells.push([cx, cz, t]);
      }
      for (var n = 0; n < cells.length; n++) {
        var ci = columnSafe(Math.round(cells[n][0]), Math.round(cells[n][1]), 28, 24);
        if (!ci) bad++; else good++;
      }
      if (good < cells.length * 0.62) continue;
      var poolAt = Math.floor(cells.length * (0.35 + 0.3 * hsh(Math.round(mx), Math.round(mz), salt)));
      var carved = 0;
      for (n = 0; n < cells.length; n++) {
        var wide = (Math.abs(n - poolAt) <= 2) ? 4 : (n % 7 === 0 ? 3 : 2);
        var tx = cells[Math.min(cells.length - 1, n + 1)][0] - cells[Math.max(0, n - 1)][0];
        var tz = cells[Math.min(cells.length - 1, n + 1)][1] - cells[Math.max(0, n - 1)][1];
        var tl = Math.hypot(tx, tz) || 1;
        var nx = -tz / tl, nz = tx / tl;
        for (var w = -wide - 1; w <= wide + 1; w++) {
          var x = Math.round(cells[n][0] + nx * w);
          var z = Math.round(cells[n][1] + nz * w);
          var ci2 = columnSafe(x, z, 28, 24);
          if (!ci2 || ci2.top <= SEA) continue;
          var hillCore = false;
          for (var h = 0; h < HILLS.length; h++) if (Math.hypot(x - HILLS[h].x, z - HILLS[h].z) < 5) hillCore = true;
          if (hillCore) continue;
          if (Math.abs(w) <= wide * 0.5) {
            var bed = ci2.top;
            put(x, bed, z, WATER);
            if (bed - 1 > 1 && B(x, bed - 1, z) !== WATER) put(x, bed - 1, z, GRAVEL);
            carved++;
          } else if (Math.abs(w) <= wide * 0.5 + 1.2) {
            put(x, ci2.top, z, (hsh(x, z, salt + 3) > 0.45) ? GRAVEL : T.GRASS);
          }
        }
      }
      if (carved < 12) continue;
      U.points.push({ kind: 'stream', type: 'stream', x: Math.round(mx), y: colInfo(Math.round(mx), Math.round(mz)).top, z: Math.round(mz), r: 12 });
      made++;
    }
    U.valleyStreamsBuilt = made;
  }


  function buildYewStream(salt) {
    var cx = W * 0.5, cz = D * 0.5;
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.center === 'function') { var cc = dm.center(); if (cc && isFinite(cc[0])) { cx = cc[0]; cz = cc[1]; } }
    } catch (_) {}
    var best = null;
    var step = (W > 700) ? 8 : 4;
    for (var x = MARGIN + 12; x < W - MARGIN - 12; x += step) for (var z = MARGIN + 12; z < D - MARGIN - 12; z += step) {
      var reg = regionAt(x, z);
      var south = z > cz + 24;
      if (reg) {
        if (reg !== 'yew_woods') continue;
      } else if (!south) continue;
      var ci = columnSafe(x, z, 28, 24);
      if (!ci || ci.top <= SEA + 1) continue;
      var score = (reg === 'yew_woods' ? 40 : 0) + (z - cz) * 0.05 + hsh(x, z, salt + 21);
      if (!best || score > best.score) best = { x: x, z: z, score: score };
    }
    if (!best) return 0;
    var cells = [];
    for (var t = -26; t <= 26; t++) {
      var me = Math.sin(t * 0.20 + 0.8) * 3.4 + Math.sin(t * 0.08 + 2.1) * 1.8;
      cells.push([best.x + me, best.z + t]);
    }
    var poolAt = Math.floor(cells.length * 0.55);
    var carved = 0;
    for (var n = 0; n < cells.length; n++) {
      var wide = (Math.abs(n - poolAt) <= 2) ? 4 : (n % 6 === 0 ? 3 : 2);
      var tx = cells[Math.min(cells.length - 1, n + 1)][0] - cells[Math.max(0, n - 1)][0];
      var tz = cells[Math.min(cells.length - 1, n + 1)][1] - cells[Math.max(0, n - 1)][1];
      var tl = Math.hypot(tx, tz) || 1;
      var nx = -tz / tl, nz = tx / tl;
      for (var w = -wide - 1; w <= wide + 1; w++) {
        var xx = Math.round(cells[n][0] + nx * w);
        var zz = Math.round(cells[n][1] + nz * w);
        var ci2 = columnSafe(xx, zz, 28, 24);
        if (!ci2 || ci2.top <= SEA) continue;
        if (Math.abs(w) <= wide * 0.5) {
          put(xx, ci2.top, zz, WATER);
          if (ci2.top - 1 > 1) put(xx, ci2.top - 1, zz, GRAVEL);
          carved++;
        } else if (Math.abs(w) <= wide * 0.5 + 1.2) {
          put(xx, ci2.top, zz, (hsh(xx, zz, salt + 5) > 0.5) ? GRAVEL : T.GRASS);
        }
      }
    }
    if (carved < 10) return 0;
    U.points.push({ kind: 'stream', type: 'yew_stream', x: best.x, y: colInfo(best.x, best.z).top, z: best.z, r: 12 });
    U.yewStreamBuilt = 1;
    return 1;
  }

  /* ================= persistence marker ================= */
  var MARK = 144;
  function markerCells() { return [[5, 5], [W - 6, D - 6]]; }
  function hasMarker() {
    try { var m = markerCells(); return world[ID(m[0][0], 0, m[0][1])] === MARK && world[ID(m[1][0], 0, m[1][1])] === MARK; } catch (_) { return false; }
  }
  function writeMarker() {
    try { var m = markerCells(); world[ID(m[0][0], 0, m[0][1])] = MARK; world[ID(m[1][0], 0, m[1][1])] = MARK; U.markerWritten = 1; } catch (_) {}
  }

  function scanFeatures() {
    U.points = [];
    CLIFFS = []; PEAKS = []; HILLS = [];
    var cliffs = 0, peaks = 0;
    var step = (W > 700) ? 3 : 2;
    for (var x = 4; x < W - 4; x += step) for (var z = 4; z < D - 4; z += step) {
      var ci = colInfo(x, z);
      if (ci.top < 2) continue;
      if ((ci.surf === T.STONE || ci.surf === T.COBBLE || ci.surf === SLATE) && ci.top >= SEA + 5) {
        var nearSea = false;
        for (var dx = -3; dx <= 3 && !nearSea; dx++) for (var dz = -3; dz <= 3 && !nearSea; dz++) if (isSea(x + dx, z + dz)) nearSea = true;
        if (nearSea) {
          var known = false;
          for (var p = 0; p < CLIFFS.length; p++) if (Math.hypot(x - CLIFFS[p].x, z - CLIFFS[p].z) < 28) known = true;
          if (!known) { CLIFFS.push({ x: x, z: z, y: ci.top }); U.points.push({ kind: 'cliff', type: 'cliff', x: x, y: ci.top, z: z, r: 16 }); cliffs++; }
        }
      }
      if (ci.surf === SNOWB && ci.top > SEA + 14) {
        var summit = true;
        for (dx = -2; dx <= 2 && summit; dx++) for (dz = -2; dz <= 2 && summit; dz++) {
          if (!dx && !dz) continue;
          if (colInfo(x + dx, z + dz).top > ci.top) summit = false;
        }
        if (summit) {
          known = false;
          for (p = 0; p < PEAKS.length; p++) if (Math.hypot(x - PEAKS[p].x, z - PEAKS[p].z) < 18) known = true;
          if (!known) { PEAKS.push({ x: x, z: z, y: ci.top }); U.points.push({ kind: 'peak', type: 'peak', x: x, y: ci.top, z: z, r: 12 }); peaks++; }
        }
      }
    }
    if (!U.cliffsBuilt) U.cliffsBuilt = Math.min(3, cliffs);
    if (!U.peaksBuilt) U.peaksBuilt = Math.min(3, peaks);
  }

  function run() {
    var t0 = performance.now();
    buildSets();
    SEA = seaLevel();
    CS = castles();
    var so = spawnOrigin();
    ORIGIN = [so[0], so[1]]; U.lockedOrigin = [so[0], so[1], so[2]];
    buildPathMask(ORIGIN[0], ORIGIN[1], CS);
    gatherOthers();
    var salt = 367 + ((typeof gSeed !== 'undefined' ? gSeed | 0 : 0) & 65535);
    TOUCH = new Uint8Array(W * D);
    TOP = new Int16Array(W * D); TOP.fill(-32768); FLAGS = new Uint8Array(W * D);
    modified = 0; skippedProt = 0; MINSP = Infinity; MINCC = Infinity;
    U.points = []; CLIFFS = []; PEAKS = []; HILLS = [];
    U.cliffsBuilt = U.peaksBuilt = U.emeraldHillsBuilt = U.valleyStreamsBuilt = 0;
    try { buildCliffs(salt); } catch (e) { ERR('cliffs', e); }
    try { buildPeaks(salt); } catch (e) { ERR('peaks', e); }
    try { buildHills(salt); } catch (e) { ERR('hills', e); }
    try { buildStreams(salt); } catch (e) { ERR('streams', e); }
    try { U.valleyStreamsBuilt += buildYewStream(salt); } catch (e) { ERR('yewstream', e); }
    var chunks = {}, nc = 0, CHv = (typeof CH === 'number' && CH > 0) ? CH : 26;
    for (var x = 0; x < W; x++) for (var z = 0; z < D; z++) if (TOUCH[x * D + z]) {
      try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
      var ck = Math.floor(x / CHv) + ',' + Math.floor(z / CHv); if (!chunks[ck]) { chunks[ck] = 1; nc++; }
    }
    U.chunksDirtied = nc;
    U.blocksModified = modified;
    if (modified > 0) writeMarker();
    U.minSpawnDist = isFinite(MINSP) ? +MINSP.toFixed(1) : null;
    U.minCastleClearance = isFinite(MINCC) ? +MINCC.toFixed(1) : null;
    U.runs++;
    U.ms = Math.round(performance.now() - t0);
    try { collectSurf(); } catch (e) { ERR('surf', e); }
    placeMeshes();
  }

  /* ================= meshes ================= */
  var THREE_ = null, hooked = false;
  var surfMesh = null, rangeMesh = null, reflMesh = null, glowMesh = null;
  var SURF = [];
  var hiddenRings = [];
  var dummy = null;
  var reflTime = 0;

  function collectSurf() {
    SURF = [];
    buildSets();
    SEA = seaLevel();
    var step = 1;
    for (var x = 3; x < W - 3 && SURF.length < 140; x += step) for (var z = 3; z < D - 3 && SURF.length < 140; z += step) {
      if (!isSea(x, z)) continue;
      var land = null, best = 0;
      var dirs = [];
      for (var ddx = -3; ddx <= 3; ddx++) for (var ddz = -3; ddz <= 3; ddz++) if (ddx || ddz) dirs.push([ddx, ddz]);
      for (var i = 0; i < dirs.length; i++) {
        var lx = x + dirs[i][0], lz = z + dirs[i][1];
        var ci = colInfo(lx, lz);
        if (ci.top >= SEA + 3 && ci.surf !== WATER) { land = dirs[i]; best = ci.top; break; }
      }
      if (!land) continue;
      if (Math.hypot(x - ORIGIN[0], z - ORIGIN[1]) < 20) continue;
      var yaw = Math.atan2(land[0], land[1]);
      SURF.push({ x: x + 0.5 + land[0] * 0.15, y: SEA - 0.12, z: z + 0.5 + land[1] * 0.15, yaw: yaw, sx: land[0], sz: land[1], ph: hsh(x, z, 19) * 6.28 });
    }
    U.surfQuads = SURF.length;
  }

  function canvasTex(TH, paint) {
    try {
      if (!WIN.document || !WIN.document.createElement) return null;
      var c = WIN.document.createElement('canvas'); c.width = 128; c.height = 128;
      var g = c.getContext && c.getContext('2d');
      if (!g) return null;
      paint(g);
      var tx = new TH.CanvasTexture(c);
      tx.minFilter = TH.LinearFilter; tx.magFilter = TH.LinearFilter; tx.generateMipmaps = false;
      return tx;
    } catch (_) { return null; }
  }
  function foamPaint(g) {
    g.clearRect(0, 0, 128, 128);
    for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
      var n = vnoise(x / 10, y / 16, 8);
      var band = Math.exp(-Math.pow((y - 64) / 36, 2));
      var a = clamp(band * (0.45 + n * 0.7), 0, 1);
      var v = 230 + n * 25;
      g.fillStyle = 'rgba(' + (v | 0) + ',' + (v | 0) + ',255,' + a.toFixed(3) + ')';
      g.fillRect(x, y, 1, 1);
    }
  }

  function hideFlatRings() {
    try {
      if (typeof scene === 'undefined' || !scene) return;
      var names = { glxOuterMunros351: 1, glxInnerFoothills351: 1 };
      scene.traverse(function (o) {
        if (!o || !o.name) return;
        if (names[o.name]) {
          if (hiddenRings.indexOf(o) < 0) hiddenRings.push(o);
          o.visible = false;
        }
      });
      U.suppressedFlatHorizon = hiddenRings.length > 0;
    } catch (e) { ERR('hideRings', e); }
  }

  function hexRGB(hex) {
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  }
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function buildRangeGeo(TH) {
    var pos = [], col = [], idx = [];
    var clusters = [
      { a: 3.42, span: 0.28, peaks: 4, h: 38 },
      { a: 3.85, span: 0.42, peaks: 4, h: 36 },
      { a: 4.55, span: 0.48, peaks: 5, h: 40 },
      { a: 5.20, span: 0.40, peaks: 3, h: 34 },
      { a: 5.75, span: 0.32, peaks: 3, h: 32 }
    ];
    var peakCount = 0;
    var radius = 92, depth = 26;
    var cDark = hexRGB(0x2a313b), cMid = hexRGB(0x454f5c), cGully = hexRGB(0x1c222b);
    var cMoss = hexRGB(0x2f4a2d), cSnow = hexRGB(0xe6eef7), cSnowHi = hexRGB(0xffffff);
    function heightAt(ang, rad, cl) {
      var da = ang - cl.a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      var u = da / cl.span;
      if (Math.abs(u) > 1) return -1;
      var along = Math.cos(u * Math.PI * 0.5);
      along = along * along;
      var v = (rad - (radius - depth * 0.5)) / depth;
      if (v < 0 || v > 1) return -1;
      var cross = Math.sin(Math.PI * v);
      cross = Math.pow(cross, 0.72);
      var crest = 0;
      for (var p = 0; p < cl.peaks; p++) {
        var pu = -0.78 + (p + 0.5) * (1.56 / cl.peaks) + 0.06 * Math.sin(p * 2.3 + cl.a);
        var pv = 0.42 + 0.16 * Math.sin(p * 1.7 + cl.a * 2);
        var du = (u - pu) * 2.4;
        var dv = (v - pv) * 2.1;
        var spike = Math.exp(-(du * du * 3.2 + dv * dv * 2.4));
        crest = Math.max(crest, spike * (0.72 + 0.28 * ((p % 2) ? 1 : 0.7)));
      }
      var spur = Math.pow(Math.abs(Math.sin(u * Math.PI * cl.peaks + v * 2.2)), 4) * (1 - Math.abs(v - 0.5) * 1.2);
      var gully = Math.pow(Math.abs(Math.sin(u * Math.PI * (cl.peaks + 1) * 1.3 + 0.6)), 2);
      var h = cl.h * along * cross * (0.42 + 0.58 * crest) + spur * 7 * along * cross - gully * 5.5 * along * cross;
      h += (vnoise(ang * 3.1, rad * 0.08, 21) - 0.5) * 3.2 * along;
      return { h: Math.max(0.4, h), gully: gully, crest: crest, v: v, along: along };
    }
    for (var c = 0; c < clusters.length; c++) {
      var cl = clusters[c];
      peakCount += cl.peaks;
      var NA = 22, NR = 9;
      var base = pos.length / 3;
      for (var ia = 0; ia <= NA; ia++) {
        var u = ia / NA;
        var ang = cl.a + (u - 0.5) * cl.span * 2;
        for (var ir = 0; ir <= NR; ir++) {
          var v = ir / NR;
          var rad = radius - depth * 0.5 + v * depth;
          var hs = heightAt(ang, rad, cl);
          var h = hs === -1 ? 0.2 : hs.h;
          var x = Math.cos(ang) * rad;
          var z = Math.sin(ang) * rad;
          var y = h - 4;
          pos.push(x, y, z);
          var gully = hs === -1 ? 0 : hs.gully;
          var crest = hs === -1 ? 0 : hs.crest;
          var rel = h / Math.max(1, cl.h);
          var rgb;
          if (rel < 0.22) rgb = mix3(cMoss, cDark, rel / 0.22);
          else rgb = mix3(cDark, cMid, clamp((rel - 0.22) / 0.5, 0, 1));
          if (gully > 0.55 && rel > 0.18 && rel < 0.78) rgb = mix3(rgb, cGully, clamp((gully - 0.55) / 0.45, 0, 1) * 0.85);
          var snowLine = 0.58 - gully * 0.16 - (hs !== -1 && hs.v > 0.35 && hs.v < 0.7 ? 0.04 : 0);
          if (rel > snowLine && crest > 0.18) rgb = mix3(cSnow, cSnowHi, clamp((rel - snowLine) / 0.3, 0, 1));
          else if (rel > snowLine + 0.08) rgb = mix3(rgb, cSnow, 0.65);
          col.push(rgb[0], rgb[1], rgb[2]);
        }
      }
      var stride = NR + 1;
      for (ia = 0; ia < NA; ia++) for (ir = 0; ir < NR; ir++) {
        var a0 = base + ia * stride + ir;
        var b0 = a0 + stride;
        idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
    var geo = new TH.BufferGeometry();
    geo.setAttribute('position', new TH.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new TH.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    if (geo.toNonIndexed) geo = geo.toNonIndexed();
    geo.computeVertexNormals();
    U.volumetric3DPeaks = peakCount;
    var minR = Infinity, maxR = 0;
    for (var i = 0; i < pos.length; i += 3) {
      var rr = Math.hypot(pos[i], pos[i + 2]);
      if (rr < minR) minR = rr;
      if (rr > maxR) maxR = rr;
    }
    U.volumetricDepth = +(maxR - minR).toFixed(2);
    return geo;
  }

  function buildReflGeo(TH) {
    var pos = [], col = [], idx = [];
    var segs = 28, strips = 5;
    for (var i = 0; i <= segs; i++) {
      var f = i / segs;
      var z = f * 70;
      var half = 1.2 + f * 7.5;
      for (var s = 0; s <= strips; s++) {
        var u = s / strips;
        var x = (u - 0.5) * 2 * half;
        pos.push(x, 0, z);
        var edge = 1 - Math.abs(u - 0.5) * 2;
        var along = Math.sin(Math.PI * Math.min(1, f * 1.05)) ;
        col.push(1.0, 0.62 + 0.2 * edge, 0.22 + 0.15 * edge, edge * along);
      }
    }
    var stride = strips + 1;
    for (i = 0; i < segs; i++) for (s = 0; s < strips; s++) {
      var a = i * stride + s, b = a + stride;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    var geo = new TH.BufferGeometry();
    geo.setAttribute('position', new TH.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new TH.Float32BufferAttribute(col, 4));
    geo.setIndex(idx);
    return geo;
  }

  function reflMaterial(TH) {
    return new TH.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: TH.DoubleSide,
      uniforms: { uTime: { value: 0 }, uGain: { value: 1 }, uMoon: { value: 0 } },
      vertexShader: 'attribute vec4 color; varying vec4 vC; varying vec2 vP; void main(){ vC = color; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uTime; uniform float uGain; uniform float uMoon; varying vec4 vC; varying vec2 vP; void main(){ float shimmer = 0.65 + 0.35 * sin(vP.y * 0.55 + uTime * 1.7 + sin(vP.x * 0.8 + uTime)); float a = vC.a * shimmer * uGain; vec3 gold = vec3(1.0, 0.62, 0.22); vec3 silver = vec3(0.78, 0.84, 0.95); vec3 c = mix(gold, silver, uMoon); gl_FragColor = vec4(c * (0.75 + 0.35 * shimmer), a); }'
    });
  }
  function glowMaterial(TH) {
    return new TH.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: TH.DoubleSide,
      blending: TH.AdditiveBlending,
      uniforms: { uGain: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uGain; varying vec2 vUv; void main(){ float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y; float a = (1.0 - x * x) * smoothstep(0.0, 0.25, y) * (1.0 - smoothstep(0.45, 1.0, y)); vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.78, 0.38), y); gl_FragColor = vec4(c, a * uGain * 0.55); }'
    });
  }

  function placeMeshes() {
    THREE_ = WIN.THREE;
    if (!THREE_ || typeof scene === 'undefined' || !scene) return;
    try {
      if (!rangeMesh) {
        rangeMesh = new THREE_.Mesh(buildRangeGeo(THREE_), new THREE_.MeshLambertMaterial({ vertexColors: true, fog: true }));
        rangeMesh.name = 'glxVolumetricAlps367';
        rangeMesh.frustumCulled = false;
        rangeMesh.renderOrder = -5;
        scene.add(rangeMesh);
      }
      if (!surfMesh && THREE_.InstancedMesh) {
        var fg = new THREE_.PlaneGeometry(1.7, 1.15);
        fg.rotateX(-Math.PI / 2);
        var fm = new THREE_.MeshBasicMaterial({ color: 0xf4fbff, map: canvasTex(THREE_, foamPaint), transparent: true, opacity: 0.82, depthWrite: false, side: THREE_.DoubleSide, fog: true });
        surfMesh = new THREE_.InstancedMesh(fg, fm, 140);
        surfMesh.name = 'glxCoastSurf367';
        surfMesh.frustumCulled = false;
        surfMesh.count = 0;
        scene.add(surfMesh);
        dummy = new THREE_.Object3D();
      }
      if (surfMesh && dummy) {
        var n = Math.min(140, SURF.length);
        for (var i = 0; i < n; i++) {
          var s = SURF[i];
          dummy.position.set(s.x, s.y, s.z);
          dummy.rotation.set(0, s.yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          surfMesh.setMatrixAt(i, dummy.matrix);
        }
        surfMesh.count = n;
        surfMesh.instanceMatrix.needsUpdate = true;
        U.surfQuads = n;
      }
      if (!reflMesh) {
        reflMesh = new THREE_.Mesh(buildReflGeo(THREE_), reflMaterial(THREE_));
        reflMesh.name = 'glxSunsetSeaPath367';
        reflMesh.frustumCulled = false;
        reflMesh.renderOrder = 2;
        scene.add(reflMesh);
      }
      if (!glowMesh) {
        var gg = new THREE_.PlaneGeometry(78, 26);
        glowMesh = new THREE_.Mesh(gg, glowMaterial(THREE_));
        glowMesh.name = 'glxWarmHorizonGlow367';
        glowMesh.frustumCulled = false;
        glowMesh.renderOrder = -4;
        scene.add(glowMesh);
      }
      U.drawCalls = (rangeMesh ? 1 : 0) + (surfMesh ? 1 : 0) + (reflMesh ? 1 : 0) + (glowMesh ? 1 : 0);
    } catch (e) { ERR('mesh', e); }
  }

  function gate() {
    try {
      if (typeof started !== 'undefined' && !started) return 'menu';
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return 'dimension';
      if (typeof cityGen !== 'undefined' && cityGen) return 'city';
      var td = WIN.__tardisDim347; if (td && (td.active || td.inVortex)) return 'tardis';
      if (WIN.__tardisInterior || WIN.__inTardis) return 'tardis';
      if (typeof P !== 'undefined' && P && P.y < -8) return 'underground';
      if (WIN.__uw) return 'underwater';
      if (typeof camera !== 'undefined' && camera && typeof getB === 'function') {
        if (getB(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === WATER) return 'underwater';
      }
      if (typeof caveDepth === 'function' && typeof P !== 'undefined' && P) { try { if (caveDepth() > 6) return 'underground'; } catch (_) {} }
    } catch (_) {}
    return null;
  }

  function sunState() {
    var sx = 0.6, sy = 0.2, sz = 0.3;
    try {
      if (typeof skyUniforms !== 'undefined' && skyUniforms && skyUniforms.sunDir) {
        sx = skyUniforms.sunDir.value.x; sy = skyUniforms.sunDir.value.y; sz = skyUniforms.sunDir.value.z;
      }
    } catch (_) {}
    if (U.previewT !== null && U.previewT !== undefined) {
      var t = U.previewT;
      if (t === 'sunset' || t === 'dusk') { sx = -0.85; sy = 0.12; sz = 0.28; }
      else if (t === 'sunrise' || t === 'dawn') { sx = 0.85; sy = 0.12; sz = 0.28; }
      else if (t === 'night') { sx = 0.2; sy = -0.6; sz = 0.3; }
      else if (t === 'noon' || t === 'midday') { sx = 0.1; sy = 0.95; sz = 0.2; }
      else if (typeof t === 'number') {
        var ang = t * Math.PI * 2;
        sx = Math.cos(ang) * 90; sy = Math.sin(ang) * 90; sz = 30;
      }
    }
    var L = Math.hypot(sx, sy, sz) || 1;
    return { x: sx / L, y: sy / L, z: sz / L };
  }
  function raining() {
    try { return typeof weather !== 'undefined' && weather && weather.type && weather.type !== 'clear'; } catch (_) { return false; }
  }

  function frame() {
    hideFlatRings();
    if (!rangeMesh) placeMeshes();
    var why = gate();
    U.hideReason = why;
    var show = !why && overworld();
    if (rangeMesh) rangeMesh.visible = !!show;
    if (surfMesh) surfMesh.visible = !!show;
    var px = 0, pz = 0, py = SEA;
    try {
      if (typeof camera !== 'undefined' && camera && camera.position) { px = camera.position.x; pz = camera.position.z; }
      else if (typeof P !== 'undefined' && P) { px = P.x; pz = P.z; }
    } catch (_) {}
    if (rangeMesh && show) {
      rangeMesh.position.set(px, SEA - 2, pz);
      var camFar = 130;
      try { if (typeof camera !== 'undefined' && camera && camera.far > 40) camFar = camera.far; } catch (_) {}
      var sc = Math.max(0.55, Math.min(1.15, Math.min(camFar * 0.76, 118) / 92));
      rangeMesh.scale.set(sc, 1, sc);
    }
    if (surfMesh && show && dummy && SURF.length) {
      reflTime += 0.016;
      var n = Math.min(140, SURF.length);
      for (var i = 0; i < n; i++) {
        var s = SURF[i];
        var osc = Math.sin(reflTime * 1.4 + s.ph) * 0.28;
        dummy.position.set(s.x + s.sx * osc, s.y, s.z + s.sz * osc);
        dummy.rotation.set(0, s.yaw, 0);
        var sca = 1 + Math.sin(reflTime * 1.1 + s.ph) * 0.12;
        dummy.scale.set(sca, 1, 0.85 + sca * 0.15);
        dummy.updateMatrix();
        surfMesh.setMatrixAt(i, dummy.matrix);
      }
      surfMesh.instanceMatrix.needsUpdate = true;
    }
    var sun = sunState();
    var low = sun.y > -0.02 && sun.y < 0.38;
    var night = sun.y < -0.08;
    var wet = raining();
    var reflOn = !!show && !wet && (low || night);
    U.seaReflectionActive = reflOn ? 1 : 0;
    if (reflMesh) {
      reflMesh.visible = reflOn;
      if (reflOn) {
        var dirx = night ? -sun.x : sun.x;
        var dirz = night ? -sun.z : sun.z;
        var dl = Math.hypot(dirx, dirz) || 1;
        dirx /= dl; dirz /= dl;
        reflMesh.position.set(px + dirx * 6, SEA - 0.03, pz + dirz * 6);
        reflMesh.rotation.set(0, Math.atan2(dirx, dirz), 0);
        if (reflMesh.material.uniforms) {
          reflMesh.material.uniforms.uTime.value = reflTime;
          reflMesh.material.uniforms.uMoon.value = night && !low ? 1 : 0;
          var gain = low ? clamp((0.38 - sun.y) / 0.28, 0.25, 1) : 0.45;
          reflMesh.material.uniforms.uGain.value = gain;
        }
      }
    }
    if (glowMesh) {
      var glowOn = !!show && !wet && low;
      glowMesh.visible = glowOn;
      if (glowOn) {
        var gx = sun.x, gz = sun.z, gl = Math.hypot(gx, gz) || 1;
        gx /= gl; gz /= gl;
        glowMesh.position.set(px + gx * 86, SEA + 10, pz + gz * 86);
        glowMesh.lookAt(px, SEA + 8, pz);
        if (glowMesh.material.uniforms) glowMesh.material.uniforms.uGain.value = clamp((0.4 - sun.y) / 0.3, 0.2, 1);
      }
    }
    U.propsVisible = show ? 1 : 0;
    if (!show) U.drawCalls = 0;
    else U.drawCalls = (rangeMesh ? 1 : 0) + (surfMesh ? 1 : 0) + (reflMesh ? 1 : 0) + (glowMesh ? 1 : 0);
  }

  function hook() {
    if (hooked) return;
    try {
      if (typeof scene === 'undefined' || !scene) return;
      var prev = scene.onBeforeRender;
      scene.onBeforeRender = function () {
        try { if (typeof prev === 'function') prev.apply(this, arguments); } catch (_) {}
        try { frame(); } catch (e) { ERR('frame', e); }
      };
      hooked = true;
    } catch (e) { ERR('hook', e); }
  }

  var lastWorld = null, sessionSeen = 0, wasStarted = false;
  function worldKey() {
    var id = '';
    try { if (typeof current !== 'undefined' && current && current.id !== undefined) id = String(current.id); } catch (_) {}
    return W + 'x' + H + 'x' + D + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0) + ':' + id + ':s' + sessionSeen;
  }
  function tick() {
    U.ticks++;
    try {
      var st = false; try { st = typeof started !== 'undefined' && !!started; } catch (_) {}
      if (st && !wasStarted) sessionSeen++;
      wasStarted = st;
      hook();
      if (!ready() || !overworld()) { frame(); return; }
      if (mapPending()) { U.waitingForMap = 1; return; }
      U.waitingForMap = 0;
      var k = worldKey();
      if (world === lastWorld && U.worldKey === k) { U.walkChecks++; frame(); return; }
      lastWorld = world; U.worldKey = k;
      if (hasMarker()) {
        U.alreadyApplied++;
        buildSets();
        SEA = seaLevel();
        CS = castles();
        var so = spawnOrigin();
        ORIGIN = [so[0], so[1]]; U.lockedOrigin = [so[0], so[1], so[2]];
        TOP = new Int16Array(W * D); TOP.fill(-32768); FLAGS = new Uint8Array(W * D);
        scanFeatures();
        collectSurf();
        placeMeshes();
        frame();
        return;
      }
      run();
      hideFlatRings();
    } catch (e) { ERR('tick', e); }
  }

  function groundTop(x, z) {
    try { for (var y = H - 1; y >= 1; y--) { var b = world[ID(x, y, z)]; if (b && b !== WATER && !PLANTB[b]) return y; } } catch (_) {}
    return SEA + 2;
  }
  function teleportTo(index) {
    try {
      var pts = U.points; if (!pts.length || typeof P === 'undefined' || !P) return null;
      var i = ((index | 0) % pts.length + pts.length) % pts.length, q = pts[i];
      var dist = q.kind === 'peak' ? 22 : 16;
      var bx = q.x + dist * 0.72, bz = q.z + dist * 0.72;
      var g = groundTop(Math.floor(bx), Math.floor(bz));
      P.x = bx; P.z = bz; P.y = Math.max(g, q.y) + 2.6;
      var dx = q.x - P.x, dz = q.z - P.z, dy = (q.y + 2) - (P.y + 1.6);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      try { P.vx = 0; P.vy = 0; P.vz = 0; } catch (_) {}
      return { index: i, point: q, viewer: { x: P.x, y: P.y, z: P.z } };
    } catch (e) { ERR('teleport', e); return null; }
  }
  U.stats = function () {
    var o = {}; for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.off = isOff() ? 1 : 0;
    o.points = U.points.slice();
    o.enabled = U.enabled;
    return JSON.parse(JSON.stringify(o));
  };
  U.teleportTo = teleportTo;
  U.setTimePreview = function (t) { U.previewT = (t === undefined ? null : t); try { frame(); } catch (e) { ERR('preview', e); } return U.previewT; };
  U.tick = tick;

  setTimeout(tick, 1200);
  setInterval(tick, 5000);
})(typeof window !== 'undefined' ? window : this);
