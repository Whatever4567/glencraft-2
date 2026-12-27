
/* GLX-HIGHLAND-LANDMARKS-335 (Skulpter): 3D Scottish Highland Landmarks & Cave Formations for 1.2.336.
   Strictly additive pure-3D vertex-coloured sculpted BufferGeometry (zero textures touched, zero old code edited).
   Surface (1 merged draw call):
     - Neolithic Standing Stone Circles (Callanish / Clava style) on open Highland plateaus
     - Hilltop Drystone Walker Cairns on high ridges and summits
     - Ancient Pictish Carved Monoliths with 3D geometric relief bars and rings
     - Faceted Mossy Highland Boulders and Hollow Fallen Pine/Birch Logs
   Underground Caves (2 merged draw calls):
     - Tapered 3D Cave Stalactites (ceilings) and Stalagmites (floors) in spacious caverns (>=3 blocks clearance)
     - Glowing Hexagonal Smoky-Quartz & Heather-Amethyst Crystal Clusters in deep cave pockets
   Safety:
     - Castles read-only (g9castles / __gb6.blackC) with generous r+14 exclusion; Clansmen & spawn untouched.
     - Zero per-frame allocations; builds once per world seed/size change.
     - Off-switches: ?noLandmarks335=1, window.__noLandmarks335 = true, localStorage.noLandmarks335 === '1'. */
(function glxHighlandLandmarks335(WIN) {
  'use strict';

  var U = WIN.__skulpterLandmarks335 = {
    ver: 'landmarks335-1',
    on: 0,
    off: 0,
    builds: 0,
    circles: 0,
    cairns: 0,
    monoliths: 0,
    boulders: 0,
    logs: 0,
    stalactites: 0,
    stalagmites: 0,
    crystals: 0,
    drawCalls: 0,
    err: null
  };

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }

  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('noLandmarks335') === '1'); } catch (_) { return false; }
  }

  function isOff() {
    var q = '';
    try { q = String(WIN.location.search || ''); } catch (_) {}
    return q.indexOf('noLandmarks335=1') >= 0 || !!WIN.__noLandmarks335 || lsOff();
  }

  function ready() {
    try {
      return typeof started !== 'undefined' && !!started &&
        typeof world !== 'undefined' && !!world &&
        typeof scene !== 'undefined' && !!scene &&
        typeof THREE !== 'undefined' && !!THREE &&
        typeof W === 'number' && typeof H === 'number' && typeof D === 'number';
    } catch (_) {
      return false;
    }
  }

  function overworld() {
    try {
      return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen);
    } catch (_) {
      return true;
    }
  }

  function hsh(x, z, s) {
    var h = ((x * 374761393) ^ (z * 668265263) ^ (s * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function softB(b) {
    try { return !b || (typeof PLANT !== 'undefined' && PLANT[b] === 1) || (typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b]); } catch (_) { return !b; }
  }

  function IDX(x, y, z) {
    return (x * H + y) * D + z;
  }

  function groundTop(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= D) return -1;
    for (var y = H - 2; y > 0; y--) {
      var b = world[IDX(x, y, z)];
      if (b && !softB(b)) return y;
    }
    return 0;
  }

  function castles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (c && c.length >= 3) {
          out.push({ k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 38 : 30 });
        }
      }
    } catch (_) {}
    try {
      var bc = WIN.__gb6 && WIN.__gb6.blackC ? WIN.__gb6.blackC() : null;
      if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) {
        out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 30 });
      }
    } catch (_) {}
    return out;
  }

  function nearCastle(cs, x, z, pad) {
    for (var i = 0; i < cs.length; i++) {
      var dx = x - cs[i].x, dz = z - cs[i].z, r = cs[i].r + (pad || 14);
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  function spawnXZ() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length >= 3) return [g9spawn[0], g9spawn[2]]; } catch (_) {}
    try { if (typeof P !== 'undefined' && P) return [Math.floor(P.x), Math.floor(P.z)]; } catch (_) {}
    return [W >> 1, D >> 1];
  }

  function isNaturalSurface(b) {
    var grass = (typeof T !== 'undefined' && T.GRASS) ? T.GRASS : 1;
    var dirt = (typeof T !== 'undefined' && T.DIRT) ? T.DIRT : 2;
    var stone = (typeof T !== 'undefined' && T.STONE) ? T.STONE : 3;
    var heather = (typeof T !== 'undefined' && T.HEATHER) ? T.HEATHER : 4;
    var peat = (typeof T !== 'undefined' && T.PEAT) ? T.PEAT : 7;
    return b === grass || b === dirt || b === stone || b === heather || b === peat;
  }

  function isCaveRock(b) {
    if (!b) return false;
    var stone = (typeof T !== 'undefined' && T.STONE) ? T.STONE : 3;
    var cobble = (typeof T !== 'undefined' && T.COBBLE) ? T.COBBLE : 12;
    var slate = (typeof T !== 'undefined' && T.SLATE) ? T.SLATE : 152;
    var wstone = (typeof T !== 'undefined' && T.WSTONE) ? T.WSTONE : 156;
    var flow = (typeof T !== 'undefined' && T.FLOWSTONE) ? T.FLOWSTONE : 47;
    var echo = (typeof T !== 'undefined' && T.ECHOSLATE) ? T.ECHOSLATE : 128;
    var basalt = (typeof T !== 'undefined' && T.BASALTCOL) ? T.BASALTCOL : 200;
    return b === stone || b === cobble || b === slate || b === wstone || b === flow || b === echo || b === basalt;
  }

  /* ---------------- low-level faceted geometry builder ---------------- */
  function makeBuf() {
    return { p: [], n: [], c: [] };
  }

  function pushTri(mb, ax, ay, az, bx, by, bz, cx, cy, cz, col, shade) {
    var ux = bx - ax, uy = by - ay, uz = bz - az;
    var vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy;
    var ny = uz * vx - ux * vz;
    var nz = ux * vy - uy * vx;
    var nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    var dirShade = (0.86 + 0.14 * Math.max(-0.5, ny) + 0.06 * nx) * (shade || 1);
    var r = Math.min(1, Math.max(0, col[0] * dirShade));
    var g = Math.min(1, Math.max(0, col[1] * dirShade));
    var b = Math.min(1, Math.max(0, col[2] * dirShade));
    mb.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    mb.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    mb.c.push(r, g, b, r, g, b, r, g, b);
  }

  function pushQuad(mb, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, col, shade) {
    pushTri(mb, ax, ay, az, bx, by, bz, cx, cy, cz, col, shade);
    pushTri(mb, ax, ay, az, cx, cy, cz, dx, dy, dz, col, shade);
  }

  function rotPt(x, y, z, rx, ry, rz) {
    var cy = Math.cos(ry), sy = Math.sin(ry);
    var cx = Math.cos(rx), sx = Math.sin(rx);
    var cz = Math.cos(rz), sz = Math.sin(rz);
    /* Z then X then Y */
    var x1 = x * cz - y * sz, y1 = x * sz + y * cz, z1 = z;
    var y2 = y1 * cx - z1 * sx, z2 = y1 * sx + z1 * cx, x2 = x1;
    return [x2 * cy + z2 * sy, y2, -x2 * sy + z2 * cy];
  }

  function addBox(mb, ox, oy, oz, sx, sy, sz, rx, ry, rz, col, shade) {
    var hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    var raw = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]
    ];
    var v = [];
    for (var i = 0; i < 8; i++) {
      var p = rotPt(raw[i][0], raw[i][1], raw[i][2], rx || 0, ry || 0, rz || 0);
      v.push([p[0] + ox, p[1] + oy, p[2] + oz]);
    }
    var faces = [
      [4, 5, 6, 7], [1, 0, 3, 2], [3, 7, 6, 2],
      [0, 1, 5, 4], [5, 1, 2, 6], [0, 4, 7, 3]
    ];
    for (var f = 0; f < 6; f++) {
      var q = faces[f];
      pushQuad(mb,
        v[q[0]][0], v[q[0]][1], v[q[0]][2],
        v[q[1]][0], v[q[1]][1], v[q[1]][2],
        v[q[2]][0], v[q[2]][1], v[q[2]][2],
        v[q[3]][0], v[q[3]][1], v[q[3]][2],
        col, shade);
    }
  }

  /* Tapered multi-sided prism / spire / monolith / stalactite / crystal */
  function addPrism(mb, ox, oy, oz, rBot, rTop, h, sides, rx, ry, rz, colBot, colTop, squashZ, pointedTop, seed) {
    var n = sides || 6;
    var sz = squashZ || 1;
    var bot = [], top = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var jB = seed ? (0.86 + hsh(i * 13, seed, 5) * 0.28) : 1;
      var jT = seed ? (0.84 + hsh(i * 17, seed, 9) * 0.30) : 1;
      var pb = rotPt(Math.cos(a) * rBot * jB, 0, Math.sin(a) * rBot * sz * jB, rx || 0, ry || 0, rz || 0);
      bot.push([pb[0] + ox, pb[1] + oy, pb[2] + oz]);
      var pt = rotPt(Math.cos(a) * rTop * jT, h, Math.sin(a) * rTop * sz * jT, rx || 0, ry || 0, rz || 0);
      top.push([pt[0] + ox, pt[1] + oy, pt[2] + oz]);
    }
    var midCol = [(colBot[0] + colTop[0]) * 0.5, (colBot[1] + colTop[1]) * 0.5, (colBot[2] + colTop[2]) * 0.5];
    for (var k = 0; k < n; k++) {
      var kn = (k + 1) % n;
      var fc = (k & 1) ? midCol : colBot;
      if (pointedTop && rTop <= 0.015) {
        var apex = rotPt(0, h, 0, rx || 0, ry || 0, rz || 0);
        pushTri(mb, bot[k][0], bot[k][1], bot[k][2], bot[kn][0], bot[kn][1], bot[kn][2], apex[0] + ox, apex[1] + oy, apex[2] + oz, colTop, 1.0);
      } else {
        pushQuad(mb,
          bot[k][0], bot[k][1], bot[k][2],
          bot[kn][0], bot[kn][1], bot[kn][2],
          top[kn][0], top[kn][1], top[kn][2],
          top[k][0], top[k][1], top[k][2],
          fc, 1.0);
      }
    }
    if (!pointedTop || rTop > 0.015) {
      var tipH = pointedTop ? h + rTop * 1.45 : h + (seed ? rTop * 0.16 : 0);
      var tc = rotPt(0, tipH, 0, rx || 0, ry || 0, rz || 0);
      var tcx = tc[0] + ox, tcy = tc[1] + oy, tcz = tc[2] + oz;
      for (var t = 0; t < n; t++) {
        var tn = (t + 1) % n;
        pushTri(mb, top[t][0], top[t][1], top[t][2], top[tn][0], top[tn][1], top[tn][2], tcx, tcy, tcz, colTop, 1.05);
      }
    }
  }

  /* ---------------- colour palettes (vertex colours only) ---------------- */
  var GRANITE_DARK = [0.40, 0.42, 0.44];
  var GRANITE_MID  = [0.51, 0.53, 0.55];
  var GRANITE_PALE = [0.62, 0.64, 0.63];
  var SLATE_DARK   = [0.33, 0.36, 0.40];
  var SLATE_MID    = [0.45, 0.48, 0.52];
  var SLATE_LIGHT  = [0.57, 0.60, 0.62];
  var MOSS_DEEP    = [0.27, 0.39, 0.21];
  var MOSS_BRIGHT  = [0.37, 0.49, 0.26];
  var LICHEN_GOLD  = [0.58, 0.60, 0.40];
  var BARK_PINE    = [0.38, 0.27, 0.18];
  var BARK_DARK    = [0.26, 0.18, 0.12];
  var WOOD_HOLLOW  = [0.16, 0.11, 0.08];
  var CAVE_BASE    = [0.34, 0.35, 0.37];
  var CAVE_TIP     = [0.50, 0.50, 0.48];
  var CAVE_WET     = [0.42, 0.41, 0.38];
  var QUARTZ_BASE  = [0.46, 0.72, 0.88];
  var QUARTZ_TIP   = [0.76, 0.93, 1.00];
  var AMETHYST_B   = [0.54, 0.34, 0.78];
  var AMETHYST_T   = [0.80, 0.62, 0.98];

  /* ---------------- 1. Neolithic Standing Stone Circle ---------------- */
  function addStoneCircle(mb, cx, baseY, cz, seed) {
    var count = 7 + (seed % 3);
    var radius = 4.6 + hsh(seed, 3, 11) * 0.7;
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + (hsh(seed, i, 17) - 0.5) * 0.16;
      var sx = cx + Math.cos(ang) * radius;
      var sz = cz + Math.sin(ang) * radius;
      var gx = Math.floor(sx), gz = Math.floor(sz);
      var gy = groundTop(gx, gz);
      var sy = (gy > 0 ? gy + 1 : baseY) - 0.22;
      var isSentinel = (i === 0);
      var h = isSentinel ? (3.5 + hsh(seed, i, 23) * 0.55) : (2.35 + hsh(seed, i, 29) * 0.95);
      var rB = isSentinel ? 0.52 : (0.38 + hsh(seed, i, 31) * 0.12);
      var rT = rB * (0.58 + hsh(seed, i, 37) * 0.18);
      var leanOut = 0.05 + hsh(seed, i, 41) * 0.08;
      var rx = Math.sin(ang) * leanOut;
      var rz = -Math.cos(ang) * leanOut;
      /* mossy collar around base */
      addPrism(mb, sx, sy, sz, rB * 1.28, rB * 1.05, 0.42, 6, 0, ang, 0, MOSS_DEEP, MOSS_BRIGHT, 0.68, false, seed + i * 7);
      /* tall chiselled granite monolith */
      addPrism(mb, sx, sy + 0.10, sz, rB, rT, h, 5, rx, ang + 1.57, rz, GRANITE_DARK, GRANITE_PALE, 0.52, true, seed + i * 13);
      /* pale Highland lichen patch on upper flank */
      if (i % 2 === 0) {
        addBox(mb, sx + Math.cos(ang) * (-rB * 0.45), sy + h * 0.62, sz + Math.sin(ang) * (-rB * 0.45),
          0.14, h * 0.28, rT * 0.72, 0, ang, 0, LICHEN_GOLD, 1.0);
      }
    }
    /* central flat altar slab resting on two weathered heel stones */
    var ay = baseY - 0.16;
    var altarYaw = hsh(seed, 9, 53) * Math.PI;
    addBox(mb, cx - Math.cos(altarYaw) * 0.62, ay + 0.34, cz - Math.sin(altarYaw) * 0.62, 0.48, 0.68, 0.78, 0, altarYaw, 0.04, GRANITE_DARK, 0.95);
    addBox(mb, cx + Math.cos(altarYaw) * 0.62, ay + 0.34, cz + Math.sin(altarYaw) * 0.62, 0.48, 0.68, 0.78, 0, altarYaw, -0.05, GRANITE_DARK, 0.95);
    addBox(mb, cx, ay + 0.78, cz, 2.05, 0.28, 1.24, 0.02, altarYaw, -0.02, GRANITE_MID, 1.02);
    addBox(mb, cx + 0.22, ay + 0.93, cz - 0.14, 0.72, 0.08, 0.46, 0, altarYaw + 0.2, 0, MOSS_BRIGHT, 1.0);
    U.circles++;
  }

  /* ---------------- 2. Scottish Hilltop Drystone Cairn ---------------- */
  function addCairn(mb, cx, baseY, cz, seed) {
    var y = baseY - 0.18;
    var tiers = 7;
    for (var i = 0; i < tiers; i++) {
      var t = i / (tiers - 1);
      var r = 1.18 * (1 - t * 0.74) + (hsh(seed, i, 71) - 0.5) * 0.08;
      var th = 0.22 + (1 - t) * 0.10;
      var ox = (hsh(seed, i, 73) - 0.5) * 0.10;
      var oz = (hsh(seed, i, 79) - 0.5) * 0.10;
      var yaw = hsh(seed, i, 83) * Math.PI * 2;
      var colB = (i === 0) ? MOSS_DEEP : ((i & 1) ? SLATE_DARK : SLATE_MID);
      var colT = (i === tiers - 1) ? SLATE_LIGHT : ((i & 1) ? SLATE_MID : GRANITE_MID);
      addPrism(mb, cx + ox, y, cz + oz, r, r * 0.90, th, 6, 0, yaw, 0, colB, colT, 0.86, false, seed + i * 19);
      y += th * 0.92;
    }
    /* pointed summit capstone */
    addPrism(mb, cx, y - 0.02, cz, 0.28, 0.06, 0.36, 5, 0.04, seed, -0.04, SLATE_MID, GRANITE_PALE, 0.85, true, seed + 99);
    /* 3 mossy base stones around footing */
    for (var s = 0; s < 3; s++) {
      var a = s * 2.094 + hsh(seed, s, 89);
      addPrism(mb, cx + Math.cos(a) * 1.15, baseY - 0.18, cz + Math.sin(a) * 1.15, 0.42, 0.28, 0.34, 5, 0, a, 0, MOSS_DEEP, SLATE_MID, 0.82, false, seed + s * 23);
    }
    U.cairns++;
  }

  /* ---------------- 3. Ancient Pictish Carved Monolith ---------------- */
  function addPictishMonolith(mb, cx, baseY, cz, yaw, seed) {
    var y = baseY - 0.20;
    var h = 2.65 + hsh(seed, 2, 101) * 0.65;
    /* mossy footing stones */
    addPrism(mb, cx, y, cz, 0.72, 0.56, 0.38, 6, 0, yaw, 0, MOSS_DEEP, MOSS_BRIGHT, 0.68, false, seed + 5);
    /* main tapered slate slab */
    addPrism(mb, cx, y + 0.12, cz, 0.50, 0.34, h, 4, 0.03, yaw, -0.02, SLATE_DARK, SLATE_LIGHT, 0.42, true, seed + 11);
    /* 3D sculpted Pictish geometric reliefs on front face (step bar + concentric ring) */
    var nx = Math.sin(yaw), nz = Math.cos(yaw);
    var fx = cx + nx * 0.22, fz = cz + nz * 0.22;
    /* upper ring relief (4 bevelled segments) */
    var ringY = y + h * 0.66;
    addBox(mb, fx, ringY + 0.18, fz, 0.34, 0.07, 0.06, 0, yaw, 0, GRANITE_PALE, 1.08);
    addBox(mb, fx, ringY - 0.18, fz, 0.34, 0.07, 0.06, 0, yaw, 0, GRANITE_PALE, 1.08);
    addBox(mb, fx - Math.cos(yaw) * 0.15, ringY, fz + Math.sin(yaw) * 0.15, 0.07, 0.36, 0.06, 0, yaw, 0, GRANITE_PALE, 1.05);
    addBox(mb, fx + Math.cos(yaw) * 0.15, ringY, fz - Math.sin(yaw) * 0.15, 0.07, 0.36, 0.06, 0, yaw, 0, GRANITE_PALE, 1.05);
    /* lower Z-rod diagonal & twin step bars */
    var barY = y + h * 0.36;
    addBox(mb, fx, barY + 0.12, fz, 0.40, 0.06, 0.06, 0, yaw, 0, LICHEN_GOLD, 1.04);
    addBox(mb, fx, barY, fz, 0.42, 0.06, 0.06, 0, yaw, 0.46, LICHEN_GOLD, 1.04);
    addBox(mb, fx, barY - 0.12, fz, 0.40, 0.06, 0.06, 0, yaw, 0, LICHEN_GOLD, 1.04);
    U.monoliths++;
  }

  /* ---------------- 4. Mossy Highland Boulder ---------------- */
  function addBoulder(mb, cx, baseY, cz, seed) {
    var y = baseY - 0.18;
    var r = 0.52 + hsh(seed, 1, 131) * 0.55;
    var h = r * (0.68 + hsh(seed, 2, 137) * 0.36);
    var yaw = hsh(seed, 3, 139) * Math.PI * 2;
    addPrism(mb, cx, y, cz, r, r * 0.62, h, 6, 0.04, yaw, -0.04, GRANITE_DARK, GRANITE_MID, 0.78, false, seed + 3);
    /* moss cap */
    addPrism(mb, cx, y + h * 0.72, cz, r * 0.66, r * 0.34, h * 0.34, 6, 0, yaw + 0.4, 0, MOSS_DEEP, MOSS_BRIGHT, 0.80, false, seed + 17);
    /* companion side rock */
    var a = yaw + 1.1;
    addPrism(mb, cx + Math.cos(a) * r * 0.82, y, cz + Math.sin(a) * r * 0.82, r * 0.48, r * 0.28, h * 0.58, 5, 0, a, 0, SLATE_DARK, SLATE_MID, 0.85, false, seed + 29);
    U.boulders++;
  }

  /* ---------------- 5. Fallen Hollow Pine/Birch Log ---------------- */
  function addHollowLog(mb, cx, baseY, cz, yaw, seed) {
    var y = baseY - 0.08;
    var len = 2.6 + hsh(seed, 1, 151) * 1.4;
    var rad = 0.34 + hsh(seed, 2, 157) * 0.10;
    /* 6 thick bark staves around a dark hollow bore */
    var staves = 6;
    for (var i = 0; i < staves; i++) {
      var a = (i / staves) * Math.PI * 2;
      var ly = rad + Math.sin(a) * rad * 0.82;
      var lz = Math.cos(a) * rad * 0.82;
      var p = rotPt(0, ly, lz, 0, yaw, 0);
      var stagger = (hsh(seed, i, 163) - 0.5) * 0.24;
      var col = (i === 1 || i === 2) ? MOSS_DEEP : ((i & 1) ? BARK_PINE : BARK_DARK);
      addBox(mb, cx + p[0], y + p[1], cz + p[2], len + stagger, rad * 0.56, rad * 0.52, a, yaw, 0, col, 1.0);
    }
    /* dark hollow inner shadow plug recessed inside */
    addBox(mb, cx, y + rad, cz, len * 0.72, rad * 0.78, rad * 0.78, 0, yaw, 0, WOOD_HOLLOW, 0.85);
    /* snapped side branch stub */
    var bx = cx + Math.cos(yaw) * (len * 0.18), bz = cz - Math.sin(yaw) * (len * 0.18);
    addPrism(mb, bx, y + rad * 1.35, bz, 0.13, 0.07, 0.55, 5, 0.45, yaw + 0.8, 0.32, BARK_PINE, BARK_DARK, 1.0, false, seed + 41);
    U.logs++;
  }

  /* ---------------- 6. Cave Stalactites, Stalagmites & Crystals ---------------- */
  function addStalactiteCluster(mb, cx, ceilY, cz, maxDrop, seed) {
    var count = 1 + (seed % 2);
    for (var i = 0; i < count; i++) {
      var ox = i === 0 ? 0 : (hsh(seed, i, 173) - 0.5) * 0.52;
      var oz = i === 0 ? 0 : (hsh(seed, i, 179) - 0.5) * 0.52;
      var len = Math.min(maxDrop, (i === 0 ? 0.75 : 0.42) + hsh(seed, i, 181) * 0.75);
      var rad = (i === 0 ? 0.24 : 0.14) + hsh(seed, i, 191) * 0.09;
      /* negative height hangs downward from ceiling */
      addPrism(mb, cx + ox, ceilY + 0.06, cz + oz, rad, 0.01, -len, 5, 0, hsh(seed, i, 193) * 6.28, 0, CAVE_BASE, CAVE_TIP, 1.0, true, seed + i * 11);
      U.stalactites++;
    }
  }

  function addStalagmiteCluster(mb, cx, floorY, cz, maxRise, seed) {
    var count = 1 + ((seed >> 1) % 2);
    for (var i = 0; i < count; i++) {
      var ox = i === 0 ? 0 : (hsh(seed, i, 197) - 0.5) * 0.50;
      var oz = i === 0 ? 0 : (hsh(seed, i, 199) - 0.5) * 0.50;
      var len = Math.min(maxRise, (i === 0 ? 0.65 : 0.38) + hsh(seed, i, 211) * 0.68);
      var rad = (i === 0 ? 0.27 : 0.16) + hsh(seed, i, 223) * 0.10;
      addPrism(mb, cx + ox, floorY - 0.06, cz + oz, rad, 0.02, len, 5, 0, hsh(seed, i, 227) * 6.28, 0, CAVE_WET, CAVE_TIP, 1.0, true, seed + i * 13);
      U.stalagmites++;
    }
  }

  function addCrystalCluster(mb, cx, y, cz, isFloor, isAmethyst, seed) {
    var colB = isAmethyst ? AMETHYST_B : QUARTZ_BASE;
    var colT = isAmethyst ? AMETHYST_T : QUARTZ_TIP;
    var spikes = 3 + (seed % 3);
    var dir = isFloor ? 1 : -1;
    for (var i = 0; i < spikes; i++) {
      var ang = (i / spikes) * Math.PI * 2 + hsh(seed, i, 233) * 0.5;
      var tilt = (i === 0) ? 0.08 : (0.28 + hsh(seed, i, 239) * 0.34);
      var len = ((i === 0) ? 0.68 : (0.36 + hsh(seed, i, 241) * 0.30)) * dir;
      var rad = (i === 0) ? 0.13 : (0.08 + hsh(seed, i, 251) * 0.04);
      var rx = Math.sin(ang) * tilt * dir;
      var rz = -Math.cos(ang) * tilt * dir;
      addPrism(mb, cx, y - dir * 0.04, cz, rad, rad * 0.55, len, 6, rx, ang, rz, colB, colT, 1.0, true, 0);
    }
    U.crystals++;
  }

  function toGeo(mb) {
    if (!mb.p.length) return null;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(mb.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(mb.n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(mb.c, 3));
    return geo;
  }

  /* ---------------- scene root & build ---------------- */
  var root = null;
  var surfaceMesh = null, caveRockMesh = null, crystalMesh = null;

  function clearMeshes() {
    var list = [surfaceMesh, caveRockMesh, crystalMesh];
    for (var i = 0; i < list.length; i++) {
      if (list[i]) {
        if (root) root.remove(list[i]);
        if (list[i].geometry) list[i].geometry.dispose();
        if (list[i].material) list[i].material.dispose();
      }
    }
    surfaceMesh = caveRockMesh = crystalMesh = null;
    U.drawCalls = 0;
  }

  function ensureRoot() {
    if (root && root.parent === scene) return;
    root = new THREE.Group();
    root.name = 'skulpterHighlandLandmarks335';
    scene.add(root);
  }

  function isFlatArea(x, z, r, refY) {
    for (var dx = -r; dx <= r; dx += Math.max(1, r)) {
      for (var dz = -r; dz <= r; dz += Math.max(1, r)) {
        var g = groundTop(x + dx, z + dz);
        if (g <= (typeof SEA !== 'undefined' ? SEA : 20) || Math.abs(g - refY) > 1) return false;
        var b = world[IDX(x + dx, g, z + dz)];
        if (!isNaturalSurface(b)) return false;
      }
    }
    return true;
  }

  function buildAll() {
    clearMeshes();
    U.circles = U.cairns = U.monoliths = U.boulders = U.logs = 0;
    U.stalactites = U.stalagmites = U.crystals = 0;

    var cs = castles();
    var sp = spawnXZ(), sx = sp[0], sz = sp[1];
    var sea = typeof SEA !== 'undefined' ? SEA : 20;
    var seedBase = (typeof gSeed !== 'undefined' && gSeed) ? (gSeed | 0) : 1337;
    var surfBuf = makeBuf();
    var caveBuf = makeBuf();
    var crysBuf = makeBuf();
    var used = [];

    function farFromUsed(x, z, minD) {
      for (var i = 0; i < used.length; i++) {
        var dx = used[i][0] - x, dz = used[i][1] - z;
        if (dx * dx + dz * dz < minD * minD) return false;
      }
      return true;
    }

    function validSurfaceSpot(x, z, margin, padCastle) {
      if (x < margin || z < margin || x >= W - margin || z >= D - margin) return false;
      if (Math.hypot(x - sx, z - sz) < 16) return false;
      if (nearCastle(cs, x, z, padCastle || 14)) return false;
      return true;
    }

    /* A. Neolithic Standing Stone Circles (up to 2) */
    for (var ci = 0; ci < 36 && U.circles < 2; ci++) {
      var ang = hsh(seedBase, ci, 11) * Math.PI * 2;
      var dist = 24 + hsh(seedBase, ci, 13) * Math.min(54, Math.max(20, Math.min(W, D) * 0.34));
      var x = Math.floor(sx + Math.cos(ang) * dist);
      var z = Math.floor(sz + Math.sin(ang) * dist);
      if (!validSurfaceSpot(x, z, 10, 18) || !farFromUsed(x, z, 28)) continue;
      var g = groundTop(x, z);
      if (g <= sea + 1) continue;
      if (!isFlatArea(x, z, 4, g)) continue;
      addStoneCircle(surfBuf, x + 0.5, g + 1, z + 0.5, seedBase + ci * 31);
      used.push([x, z]);
    }

    /* B. Scottish Hilltop Drystone Cairns (up to 5 on local summits) */
    var step = Math.max(8, Math.floor(Math.min(W, D) / 18));
    var peaks = [];
    for (var px = 12; px < W - 12; px += step) {
      for (var pz = 12; pz < D - 12; pz += step) {
        if (!validSurfaceSpot(px, pz, 8, 16)) continue;
        var pg = groundTop(px, pz);
        if (pg < sea + 6) continue;
        var pb = world[IDX(px, pg, pz)];
        if (!isNaturalSurface(pb)) continue;
        if (!isFlatArea(px, pz, 1, pg)) continue;
        peaks.push({ x: px, z: pz, y: pg });
      }
    }
    peaks.sort(function (a, b) { return b.y - a.y; });
    for (var pi = 0; pi < peaks.length && U.cairns < 5; pi++) {
      var pk = peaks[pi];
      if (!farFromUsed(pk.x, pk.z, 22)) continue;
      addCairn(surfBuf, pk.x + 0.5, pk.y + 1, pk.z + 0.5, seedBase + pi * 43);
      used.push([pk.x, pk.z]);
    }

    /* C. Ancient Pictish Carved Monoliths (up to 4) */
    for (var mi = 0; mi < 40 && U.monoliths < 4; mi++) {
      var ma = hsh(seedBase, mi, 47) * Math.PI * 2;
      var md = 18 + hsh(seedBase, mi, 53) * Math.min(64, Math.max(18, Math.min(W, D) * 0.38));
      var mx = Math.floor(sx + Math.cos(ma) * md);
      var mz = Math.floor(sz + Math.sin(ma) * md);
      if (!validSurfaceSpot(mx, mz, 8, 15) || !farFromUsed(mx, mz, 16)) continue;
      var mg = groundTop(mx, mz);
      if (mg <= sea + 1 || !isFlatArea(mx, mz, 1, mg)) continue;
      var faceSpawn = Math.atan2(sx - mx, sz - mz);
      addPictishMonolith(surfBuf, mx + 0.5, mg + 1, mz + 0.5, faceSpawn, seedBase + mi * 59);
      used.push([mx, mz]);
    }

    /* D. Mossy Highland Boulders (up to 28) & Fallen Hollow Logs (up to 10) */
    for (var bi = 0; bi < 120 && (U.boulders < 28 || U.logs < 10); bi++) {
      var bx = 6 + Math.floor(hsh(seedBase, bi, 67) * Math.max(1, W - 12));
      var bz = 6 + Math.floor(hsh(seedBase, bi, 71) * Math.max(1, D - 12));
      if (!validSurfaceSpot(bx, bz, 6, 14) || !farFromUsed(bx, bz, 9)) continue;
      var bg = groundTop(bx, bz);
      if (bg <= sea) continue;
      var bb = world[IDX(bx, bg, bz)];
      if (!isNaturalSurface(bb)) continue;
      if (U.logs < 10 && bi % 3 === 0 && isFlatArea(bx, bz, 2, bg)) {
        addHollowLog(surfBuf, bx + 0.5, bg + 1, bz + 0.5, hsh(seedBase, bi, 73) * Math.PI * 2, seedBase + bi * 17);
        used.push([bx, bz]);
      } else if (U.boulders < 28 && isFlatArea(bx, bz, 1, bg)) {
        addBoulder(surfBuf, bx + 0.5, bg + 1, bz + 0.5, seedBase + bi * 23);
        used.push([bx, bz]);
      }
    }

    /* E & F. Underground Cave Stalactites, Stalagmites & Deep Glowing Crystal Clusters */
    var caveStep = Math.max(4, Math.floor(Math.min(W, D) / 36));
    var maxStal = 90, maxCrys = 32;
    for (var cx = 6; cx < W - 6 && (U.stalactites + U.stalagmites < maxStal * 2 || U.crystals < maxCrys); cx += caveStep) {
      for (var cz = 6; cz < D - 6; cz += caveStep) {
        if (nearCastle(cs, cx, cz, 8)) continue;
        var topY = groundTop(cx, cz);
        if (topY < 14) continue;
        var maxScanY = Math.min(H - 6, topY - 5);
        for (var y = 4; y < maxScanY; y++) {
          if (world[IDX(cx, y, cz)] !== 0) continue;
          /* count contiguous vertical air pocket */
          var yEnd = y;
          while (yEnd < maxScanY && world[IDX(cx, yEnd, cz)] === 0) yEnd++;
          var airH = yEnd - y;
          if (airH >= 3) {
            var floorB = world[IDX(cx, y - 1, cz)];
            var ceilB = world[IDX(cx, yEnd, cz)];
            var r = hsh(cx * 3 + y, cz * 5 + yEnd, seedBase + 307);
            if (isCaveRock(ceilB) && U.stalactites < maxStal && r < 0.36) {
              addStalactiteCluster(caveBuf, cx + 0.5, yEnd, cz + 0.5, Math.min(1.55, airH * 0.36), (cx * 31 + cz * 17 + y) | 0);
            }
            if (isCaveRock(floorB) && U.stalagmites < maxStal && r > 0.25 && r < 0.62) {
              addStalagmiteCluster(caveBuf, cx + 0.5, y, cz + 0.5, Math.min(1.35, airH * 0.32), (cx * 19 + cz * 29 + y) | 0);
            }
            if (y < sea - 3 && U.crystals < maxCrys && r > 0.78) {
              if (isCaveRock(floorB)) {
                addCrystalCluster(crysBuf, cx + 0.5, y, cz + 0.5, true, r > 0.89, (cx * 41 + cz * 13 + y) | 0);
              } else if (isCaveRock(ceilB)) {
                addCrystalCluster(crysBuf, cx + 0.5, yEnd, cz + 0.5, false, r > 0.89, (cx * 43 + cz * 11 + y) | 0);
              }
            }
          }
          y = yEnd;
        }
      }
    }

    ensureRoot();
    var gSurf = toGeo(surfBuf);
    if (gSurf) {
      surfaceMesh = new THREE.Mesh(gSurf, new THREE.MeshLambertMaterial({ vertexColors: true }));
      surfaceMesh.name = 'skulpterLandmarksSurface';
      root.add(surfaceMesh);
      U.drawCalls++;
    }
    var gCave = toGeo(caveBuf);
    if (gCave) {
      caveRockMesh = new THREE.Mesh(gCave, new THREE.MeshLambertMaterial({ vertexColors: true }));
      caveRockMesh.name = 'skulpterCaveRock';
      root.add(caveRockMesh);
      U.drawCalls++;
    }
    var gCrys = toGeo(crysBuf);
    if (gCrys) {
      crystalMesh = new THREE.Mesh(gCrys, new THREE.MeshLambertMaterial({
        vertexColors: true,
        emissive: new THREE.Color(0x1e324a),
        emissiveIntensity: 0.75
      }));
      crystalMesh.name = 'skulpterCaveCrystals';
      root.add(crystalMesh);
      U.drawCalls++;
    }
    U.builds++;
  }

  /* ---------------- lifecycle ---------------- */
  var active = false;
  var builtKey = '';

  function worldKey() {
    var s = spawnXZ();
    return W + 'x' + H + 'x' + D + ':' + s[0] + ',' + s[1] + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0);
  }

  function tick() {
    try {
      if (isOff()) {
        U.off = 1;
        if (active) {
          active = false;
          U.on = 0;
          clearMeshes();
          if (root) root.visible = false;
        }
        return;
      }
      U.off = 0;
      if (!ready()) return;
      active = true;
      U.on = 1;
      var ow = overworld();
      if (root) root.visible = ow;
      if (!ow) return;
      var k = worldKey();
      if (k !== builtKey) {
        builtKey = k;
        buildAll();
      }
    } catch (e) {
      ERR('tick', e);
    }
  }

  U.rebuild = function () { builtKey = ''; tick(); };
  U.stats = function () {
    return {
      ver: U.ver, on: U.on, off: U.off, builds: U.builds,
      circles: U.circles, cairns: U.cairns, monoliths: U.monoliths,
      boulders: U.boulders, logs: U.logs,
      stalactites: U.stalactites, stalagmites: U.stalagmites, crystals: U.crystals,
      drawCalls: U.drawCalls, err: U.err
    };
  };

  if (isOff()) U.off = 1;
  setInterval(tick, 950);
})(typeof window !== 'undefined' ? window : this);
