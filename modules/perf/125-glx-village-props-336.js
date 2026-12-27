
/* GLX-VILLAGE-PROPS-336 (Skulpter — 1.2.336 Wave):
   Hand-crafted 3D Scottish Highland Village Props, Mossy Stone Bridges & Campfires.
   Strictly additive pure-3D vertex-coloured BufferGeometry (zero textures touched, zero old code edited).
   2 merged draw calls max across the whole world, zero per-frame allocations:
     1. Mossy Arched Scottish Stone Bridges across narrow loch channels (or mossy stone loch jetties on wide shores)
     2. Highland Campfires with stone hearth rings, crossed logs, split-log benches, stacked firewood & live flickering 3D flames
     3. Spoked Wooden Highland Carts with 8-spoke iron-rimmed wheels, slatted rails, pulling shafts & firewood cargo
     4. Iron-Hooped Oak Barrels & Braced Timber Crates clustered beside camps and carts
   Safety:
     - Castles read-only (g9castles / __gb6.blackC) with r+14 exclusion; Clansmen & spawn untouched.
     - Off-switches: ?noVillageProps336=1, window.__noVillageProps336 = true, localStorage.noVillageProps336 === '1'. */
(function glxVillageProps336(WIN) {
  'use strict';

  var U = WIN.__skulpterVillageProps336 = {
    ver: 'vprops336-1',
    on: 0,
    off: 0,
    builds: 0,
    bridges: 0,
    jetties: 0,
    campfires: 0,
    benches: 0,
    carts: 0,
    barrels: 0,
    crates: 0,
    drawCalls: 0,
    err: null
  };

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 180);
  }

  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('noVillageProps336') === '1'); } catch (_) { return false; }
  }

  function isOff() {
    var q = '';
    try { q = String(WIN.location.search || ''); } catch (_) {}
    return q.indexOf('noVillageProps336=1') >= 0 || !!WIN.__noVillageProps336 || lsOff();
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

  function waterId() { return (typeof T !== 'undefined' && T.WATER) ? T.WATER : 5; }
  function isNaturalDry(b) {
    var grass = (typeof T !== 'undefined' && T.GRASS) ? T.GRASS : 1;
    var dirt = (typeof T !== 'undefined' && T.DIRT) ? T.DIRT : 2;
    var stone = (typeof T !== 'undefined' && T.STONE) ? T.STONE : 3;
    var heather = (typeof T !== 'undefined' && T.HEATHER) ? T.HEATHER : 4;
    var sand = (typeof T !== 'undefined' && T.SAND) ? T.SAND : 6;
    var peat = (typeof T !== 'undefined' && T.PEAT) ? T.PEAT : 7;
    return b === grass || b === dirt || b === stone || b === heather || b === sand || b === peat;
  }

  /* ---------------- low-level faceted BufferGeometry builders ---------------- */
  function makeBuf() { return { p: [], n: [], c: [] }; }

  function pushTri(mb, ax, ay, az, bx, by, bz, cx, cy, cz, col, shade) {
    var ux = bx - ax, uy = by - ay, uz = bz - az;
    var vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy;
    var ny = uz * vx - ux * vz;
    var nz = ux * vy - uy * vx;
    var nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    var ds = (0.85 + 0.15 * Math.max(-0.5, ny) + 0.05 * nx) * (shade || 1);
    var r = Math.min(1, Math.max(0, col[0] * ds));
    var g = Math.min(1, Math.max(0, col[1] * ds));
    var b = Math.min(1, Math.max(0, col[2] * ds));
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

  function addCyl(mb, ox, oy, oz, rBot, rTop, h, sides, rx, ry, rz, colBot, colTop, capTop) {
    var n = sides || 8;
    var bot = [], top = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var pb = rotPt(Math.cos(a) * rBot, 0, Math.sin(a) * rBot, rx || 0, ry || 0, rz || 0);
      var pt = rotPt(Math.cos(a) * rTop, h, Math.sin(a) * rTop, rx || 0, ry || 0, rz || 0);
      bot.push([pb[0] + ox, pb[1] + oy, pb[2] + oz]);
      top.push([pt[0] + ox, pt[1] + oy, pt[2] + oz]);
    }
    for (var k = 0; k < n; k++) {
      var kn = (k + 1) % n;
      var col = (k & 1) ? colTop : colBot;
      pushQuad(mb,
        bot[k][0], bot[k][1], bot[k][2],
        bot[kn][0], bot[kn][1], bot[kn][2],
        top[kn][0], top[kn][1], top[kn][2],
        top[k][0], top[k][1], top[k][2],
        col, 1.0);
    }
    if (capTop !== false) {
      var tc = rotPt(0, h, 0, rx || 0, ry || 0, rz || 0);
      for (var t = 0; t < n; t++) {
        var tn = (t + 1) % n;
        pushTri(mb, top[t][0], top[t][1], top[t][2], top[tn][0], top[tn][1], top[tn][2], tc[0] + ox, tc[1] + oy, tc[2] + oz, colTop, 1.04);
      }
    }
  }

  /* ---------------- vertex colour palette ---------------- */
  var STONE_DARK   = [0.38, 0.40, 0.42];
  var STONE_MID    = [0.50, 0.52, 0.54];
  var STONE_PALE   = [0.60, 0.61, 0.60];
  var MOSS_DARK    = [0.26, 0.39, 0.21];
  var MOSS_MID     = [0.36, 0.49, 0.26];
  var OAK_LIGHT    = [0.52, 0.37, 0.22];
  var OAK_MID      = [0.42, 0.29, 0.17];
  var OAK_DARK     = [0.30, 0.20, 0.12];
  var BIRCH_PALE   = [0.72, 0.69, 0.63];
  var CHAR_WOOD    = [0.18, 0.14, 0.12];
  var ASH_BED      = [0.24, 0.23, 0.24];
  var IRON_FORGED  = [0.24, 0.26, 0.29];
  var BURLAP_TAN   = [0.64, 0.56, 0.42];
  var EMBER_GLOW   = [0.95, 0.36, 0.08];
  var FLAME_CORE   = [1.00, 0.86, 0.34];
  var FLAME_OUTER  = [0.98, 0.50, 0.10];

  /* ---------------- 1. Mossy Arched Scottish Stone Bridge ---------------- */
  function addStoneBridge(mb, cx, baseY, cz, span, yaw) {
    /* span runs along local X from -span/2 to +span/2; bridge width = 2.6 along local Z */
    var segs = Math.max(7, Math.min(13, span + 3));
    var halfW = 1.25;
    var archRise = Math.min(1.45, 0.55 + span * 0.11);
    var totalLen = span + 2.4;

    function localToWorld(lx, ly, lz) {
      var p = rotPt(lx, ly, lz, 0, yaw, 0);
      return [cx + p[0], baseY + p[1], cz + p[2]];
    }

    /* stone bank abutments */
    for (var side = -1; side <= 1; side += 2) {
      var ax = side * (totalLen * 0.5 - 0.55);
      var ap = localToWorld(ax, -0.35, 0);
      addBox(mb, ap[0], ap[1], ap[2], 1.35, 1.30, halfW * 2.18, 0, yaw, 0, STONE_DARK, 0.96);
      /* corner stone bollards */
      for (var bz = -1; bz <= 1; bz += 2) {
        var bp = localToWorld(ax + side * 0.25, 0.55, bz * (halfW + 0.06));
        addBox(mb, bp[0], bp[1], bp[2], 0.42, 0.82, 0.42, 0, yaw, 0, STONE_MID, 1.02);
        var mp = localToWorld(ax + side * 0.25, 0.98, bz * (halfW + 0.06));
        addBox(mb, mp[0], mp[1], mp[2], 0.46, 0.10, 0.46, 0, yaw, 0, MOSS_MID, 1.0);
      }
    }

    /* arched deck voussoirs & mossy parapet walls */
    var segLen = totalLen / segs;
    for (var i = 0; i < segs; i++) {
      var u = ((i + 0.5) / segs) * 2 - 1; /* -1..+1 */
      var lx = u * (totalLen * 0.5);
      var archY = archRise * (1 - u * u);
      var slope = -2 * archRise * u / (totalLen * 0.5);
      var rz = Math.atan(slope);

      /* cobbled stone deck */
      var dp = localToWorld(lx, archY + 0.08, 0);
      addBox(mb, dp[0], dp[1], dp[2], segLen * 1.08, 0.34, halfW * 2.0, 0, yaw, rz, (i & 1) ? STONE_MID : STONE_PALE, 1.0);

      /* curved under-arch rib */
      var rp = localToWorld(lx, archY - 0.16, 0);
      addBox(mb, rp[0], rp[1], rp[2], segLen * 1.05, 0.26, halfW * 1.84, 0, yaw, rz, STONE_DARK, 0.92);

      /* twin low drystone parapet walls + mossy coping */
      for (var pz = -1; pz <= 1; pz += 2) {
        var wp = localToWorld(lx, archY + 0.52, pz * (halfW - 0.12));
        addBox(mb, wp[0], wp[1], wp[2], segLen * 1.04, 0.56, 0.28, 0, yaw, rz, (i % 3 === 0) ? STONE_DARK : STONE_MID, 1.0);
        var cp = localToWorld(lx, archY + 0.84, pz * (halfW - 0.12));
        addBox(mb, cp[0], cp[1], cp[2], segLen * 1.06, 0.12, 0.34, 0, yaw, rz, (i % 2 === 0) ? MOSS_MID : STONE_PALE, 1.03);
      }
    }
    U.bridges++;
  }

  /* Fallback weathered Highland stone & timber loch jetty */
  function addStoneJetty(mb, cx, baseY, cz, yaw) {
    function l2w(lx, ly, lz) {
      var p = rotPt(lx, ly, lz, 0, yaw, 0);
      return [cx + p[0], baseY + p[1], cz + p[2]];
    }
    /* mossy stone shore footing */
    var fp = l2w(0.3, -0.1, 0);
    addBox(mb, fp[0], fp[1], fp[2], 1.4, 0.9, 2.2, 0, yaw, 0, STONE_DARK, 0.98);
    /* oak timber deck planks stepping 4.6 blocks out over the loch */
    for (var i = 0; i < 10; i++) {
      var lx = 0.8 + i * 0.42;
      var dp = l2w(lx, 0.36, 0);
      addBox(mb, dp[0], dp[1], dp[2], 0.36, 0.10, 1.95, 0, yaw, 0, (i & 1) ? OAK_MID : OAK_LIGHT, 1.0);
    }
    /* twin side stringers + mooring posts */
    for (var s = -1; s <= 1; s += 2) {
      var sp = l2w(2.7, 0.24, s * 0.82);
      addBox(mb, sp[0], sp[1], sp[2], 4.2, 0.16, 0.16, 0, yaw, 0, OAK_DARK, 0.96);
      for (var p = 0; p < 3; p++) {
        var pp = l2w(1.2 + p * 1.65, -0.25, s * 0.88);
        addCyl(mb, pp[0], pp[1], pp[2], 0.13, 0.11, 1.38, 6, 0, 0, 0, OAK_DARK, OAK_MID, true);
      }
    }
    U.jetties++;
  }

  /* ---------------- 2. Highland Campfire with Split-Log Seats ---------------- */
  function addCampfire(mb, flameBuf, cx, baseY, cz, yaw, seed) {
    var y = baseY - 0.06;
    /* ash bed */
    addCyl(mb, cx, y, cz, 0.72, 0.68, 0.08, 8, 0, 0, 0, ASH_BED, ASH_BED, true);

    /* ring of 9 faceted hearth stones */
    for (var i = 0; i < 9; i++) {
      var a = (i / 9) * Math.PI * 2 + (hsh(seed, i, 11) - 0.5) * 0.12;
      var r = 0.78 + hsh(seed, i, 13) * 0.08;
      var sx = cx + Math.cos(a) * r, sz = cz + Math.sin(a) * r;
      var col = (i % 3 === 0) ? MOSS_DARK : ((i & 1) ? STONE_DARK : STONE_MID);
      addBox(mb, sx, y + 0.14, sz, 0.34, 0.28 + hsh(seed, i, 17) * 0.08, 0.28, 0.06, a, -0.05, col, 1.0);
    }

    /* 5 crossed charred firewood logs */
    for (var l = 0; l < 5; l++) {
      var la = (l / 5) * Math.PI * 2 + yaw;
      var lx = cx + Math.cos(la) * 0.22, lz = cz + Math.sin(la) * 0.22;
      addBox(mb, lx, y + 0.24, lz, 0.88, 0.13, 0.13, 0.42, la, 0.34, (l & 1) ? OAK_DARK : CHAR_WOOD, 0.96);
    }

    /* glowing ember coals + 3 flame tongues (in emissive flameBuf) */
    for (var e = 0; e < 4; e++) {
      var ea = e * 1.57 + 0.4;
      addBox(flameBuf, cx + Math.cos(ea) * 0.18, y + 0.12, cz + Math.sin(ea) * 0.18, 0.20, 0.10, 0.18, 0, ea, 0, EMBER_GLOW, 1.15);
    }
    addCyl(flameBuf, cx, y + 0.16, cz, 0.22, 0.02, 0.78, 5, 0.05, yaw, -0.04, FLAME_OUTER, FLAME_CORE, true);
    addCyl(flameBuf, cx + 0.14, y + 0.14, cz - 0.10, 0.14, 0.01, 0.54, 5, -0.08, yaw + 1.1, 0.07, FLAME_OUTER, FLAME_CORE, true);
    addCyl(flameBuf, cx - 0.12, y + 0.14, cz + 0.12, 0.13, 0.01, 0.48, 5, 0.09, yaw + 2.3, -0.08, EMBER_GLOW, FLAME_OUTER, true);

    /* 2-3 weathered split-log benches around the campfire */
    var benchCount = 2 + (seed % 2);
    for (var b = 0; b < benchCount; b++) {
      var ba = yaw + b * 2.15 + 0.35;
      var dist = 2.05 + hsh(seed, b, 29) * 0.25;
      var bx = cx + Math.cos(ba) * dist, bz = cz + Math.sin(ba) * dist;
      var benchYaw = ba + Math.PI * 0.5;
      var bg = groundTop(Math.floor(bx), Math.floor(bz));
      var by = (bg > 0 ? bg + 1 : baseY) - 0.06;
      /* split-log seat plank + rounded bark underside */
      addBox(mb, bx, by + 0.44, bz, 1.85, 0.18, 0.46, 0, benchYaw, 0, OAK_LIGHT, 1.02);
      addBox(mb, bx, by + 0.31, bz, 1.82, 0.14, 0.36, 0, benchYaw, 0, OAK_DARK, 0.94);
      /* twin notched log legs */
      for (var lg = -1; lg <= 1; lg += 2) {
        var lp = rotPt(lg * 0.64, 0, 0, 0, benchYaw, 0);
        addCyl(mb, bx + lp[0], by, bz + lp[2], 0.16, 0.14, 0.34, 6, 0, 0, 0, OAK_DARK, OAK_MID, true);
      }
      U.benches++;
    }
    U.campfires++;
  }

  /* ---------------- 3. Spoked Wooden Highland Cart ---------------- */
  function addWoodenCart(mb, cx, baseY, cz, yaw, seed) {
    var y = baseY;
    function l2w(lx, ly, lz) {
      var p = rotPt(lx, ly, lz, 0, yaw, 0);
      return [cx + p[0], y + p[1], cz + p[2]];
    }

    /* axle + 2 spoked wooden wheels with iron rims */
    var axP = l2w(0, 0.56, 0);
    addBox(mb, axP[0], axP[1], axP[2], 0.14, 0.14, 1.76, 0, yaw, 0, OAK_DARK, 0.95);
    for (var s = -1; s <= 1; s += 2) {
      var wz = s * 0.86;
      var hub = l2w(0, 0.56, wz);
      addBox(mb, hub[0], hub[1], hub[2], 0.22, 0.22, 0.18, 0, yaw, 0, IRON_FORGED, 1.0);
      /* 8 spokes + 8 rim segments */
      var wheelR = 0.54;
      for (var sp = 0; sp < 8; sp++) {
        var a = (sp / 8) * Math.PI * 2;
        var spP = l2w(Math.cos(a) * wheelR * 0.5, 0.56 + Math.sin(a) * wheelR * 0.5, wz);
        addBox(mb, spP[0], spP[1], spP[2], wheelR * 0.94, 0.06, 0.06, 0, yaw, a, OAK_MID, 1.0);
        var rmP = l2w(Math.cos(a) * wheelR, 0.56 + Math.sin(a) * wheelR, wz);
        addBox(mb, rmP[0], rmP[1], rmP[2], 0.11, 0.45, 0.10, 0, yaw, a, OAK_DARK, 0.98);
        var irP = l2w(Math.cos(a) * (wheelR + 0.04), 0.56 + Math.sin(a) * (wheelR + 0.04), wz);
        addBox(mb, irP[0], irP[1], irP[2], 0.04, 0.46, 0.11, 0, yaw, a, IRON_FORGED, 1.0);
      }
    }

    /* cart bed planks (slight gentle forward tilt of -0.09 rad) */
    var tilt = -0.08;
    var bedP = l2w(0, 0.72, 0);
    addBox(mb, bedP[0], bedP[1], bedP[2], 2.10, 0.12, 1.42, 0, yaw, tilt, OAK_LIGHT, 1.0);

    /* slatted side rails & front/rear boards */
    for (var rs = -1; rs <= 1; rs += 2) {
      var sz = rs * 0.68;
      for (var post = -1; post <= 1; post++) {
        var pp = l2w(post * 0.88, 1.05, sz);
        addBox(mb, pp[0], pp[1], pp[2], 0.10, 0.64, 0.10, 0, yaw, tilt, OAK_DARK, 0.98);
      }
      var topRail = l2w(0, 1.32, sz);
      addBox(mb, topRail[0], topRail[1], topRail[2], 2.08, 0.10, 0.09, 0, yaw, tilt, OAK_MID, 1.0);
      var midRail = l2w(0, 1.04, sz);
      addBox(mb, midRail[0], midRail[1], midRail[2], 2.08, 0.10, 0.08, 0, yaw, tilt, OAK_LIGHT, 1.0);
    }
    var backP = l2w(-1.02, 1.05, 0);
    addBox(mb, backP[0], backP[1], backP[2], 0.10, 0.62, 1.38, 0, yaw, tilt, OAK_MID, 0.98);
    var frontP = l2w(1.02, 1.00, 0);
    addBox(mb, frontP[0], frontP[1], frontP[2], 0.10, 0.52, 1.38, 0, yaw, tilt, OAK_MID, 0.98);

    /* twin pulling shafts resting on the ground ahead of cart */
    for (var sh = -1; sh <= 1; sh += 2) {
      var shP = l2w(1.75, 0.42, sh * 0.46);
      addBox(mb, shP[0], shP[1], shP[2], 1.55, 0.09, 0.09, 0, yaw, -0.34, OAK_DARK, 0.96);
    }

    /* firewood logs & burlap cargo bundle inside cart bed */
    for (var fl = 0; fl < 4; fl++) {
      var fp = l2w(-0.42, 0.88 + (fl >= 2 ? 0.18 : 0), -0.32 + (fl % 2) * 0.30);
      addBox(mb, fp[0], fp[1], fp[2], 0.86, 0.18, 0.18, 0.15 * fl, yaw + 0.05, tilt, (fl & 1) ? BIRCH_PALE : OAK_DARK, 1.0);
    }
    var cargoP = l2w(0.40, 1.00, 0.08);
    addBox(mb, cargoP[0], cargoP[1], cargoP[2], 0.72, 0.44, 0.82, 0, yaw + 0.14, tilt, BURLAP_TAN, 1.0);
    U.carts++;
  }

  /* ---------------- 4. Iron-Hooped Oak Barrel & Braced Timber Crate ---------------- */
  function addBarrel(mb, cx, baseY, cz, yaw) {
    var y = baseY - 0.04;
    /* lower tapered half + upper tapered half (bulging staves) */
    addCyl(mb, cx, y, cz, 0.32, 0.38, 0.44, 8, 0, yaw, 0, OAK_DARK, OAK_MID, false);
    addCyl(mb, cx, y + 0.44, cz, 0.38, 0.32, 0.44, 8, 0, yaw, 0, OAK_MID, OAK_LIGHT, true);
    /* twin forged-iron barrel hoops */
    addCyl(mb, cx, y + 0.16, cz, 0.365, 0.375, 0.07, 8, 0, yaw, 0, IRON_FORGED, IRON_FORGED, false);
    addCyl(mb, cx, y + 0.64, cz, 0.375, 0.365, 0.07, 8, 0, yaw, 0, IRON_FORGED, IRON_FORGED, false);
    U.barrels++;
  }

  function addCrate(mb, cx, baseY, cz, size, yaw) {
    var s = size || 0.76;
    var y = baseY + s * 0.5 - 0.04;
    addBox(mb, cx, y, cz, s, s, s, 0, yaw, 0, OAK_LIGHT, 1.0);
    /* dark timber edge framing */
    var f = s * 0.51;
    addBox(mb, cx, y + s * 0.44, cz, s * 1.05, 0.09, s * 1.05, 0, yaw, 0, OAK_DARK, 0.96);
    addBox(mb, cx, y - s * 0.44, cz, s * 1.05, 0.09, s * 1.05, 0, yaw, 0, OAK_DARK, 0.96);
    var dp = rotPt(0, 0, f, 0, yaw, 0);
    addBox(mb, cx + dp[0], y, cz + dp[2], s * 0.92, 0.09, 0.05, 0, yaw, 0.78, OAK_MID, 0.98);
    U.crates++;
  }

  function addSupplyCluster(mb, cx, baseY, cz, yaw, seed) {
    addBarrel(mb, cx, baseY, cz, yaw);
    var p2 = rotPt(0.84, 0, 0.18, 0, yaw, 0);
    addBarrel(mb, cx + p2[0], baseY, cz + p2[2], yaw + 0.6);
    var p3 = rotPt(0.35, 0, -0.82, 0, yaw, 0);
    addCrate(mb, cx + p3[0], baseY, cz + p3[2], 0.78, yaw + 0.22);
    if (seed % 2 === 0) {
      addCrate(mb, cx + p3[0], baseY + 0.76, cz + p3[2], 0.56, yaw + 0.55);
    }
  }

  function toGeo(mb) {
    if (!mb.p.length) return null;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(mb.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(mb.n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(mb.c, 3));
    return geo;
  }

  /* ---------------- scene lifecycle & live flame flicker ---------------- */
  var root = null;
  var staticMesh = null;
  var flameMesh = null;
  var rafId = 0;

  function clearMeshes() {
    if (staticMesh) {
      if (root) root.remove(staticMesh);
      if (staticMesh.geometry) staticMesh.geometry.dispose();
      if (staticMesh.material) staticMesh.material.dispose();
      staticMesh = null;
    }
    if (flameMesh) {
      if (root) root.remove(flameMesh);
      if (flameMesh.geometry) flameMesh.geometry.dispose();
      if (flameMesh.material) flameMesh.material.dispose();
      flameMesh = null;
    }
    U.drawCalls = 0;
  }

  function ensureRoot() {
    if (root && root.parent === scene) return;
    root = new THREE.Group();
    root.name = 'skulpterVillageProps336';
    scene.add(root);
  }

  function isFlatDry(x, z, r, refY, sea) {
    var wid = waterId();
    for (var dx = -r; dx <= r; dx += Math.max(1, r)) {
      for (var dz = -r; dz <= r; dz += Math.max(1, r)) {
        var g = groundTop(x + dx, z + dz);
        if (g <= sea || Math.abs(g - refY) > 1) return false;
        var b = world[IDX(x + dx, g, z + dz)];
        if (b === wid || !isNaturalDry(b)) return false;
      }
    }
    return true;
  }

  function buildAll() {
    clearMeshes();
    U.bridges = U.jetties = U.campfires = U.benches = U.carts = U.barrels = U.crates = 0;

    var cs = castles();
    var sp = spawnXZ(), sx = sp[0], sz = sp[1];
    var sea = typeof SEA !== 'undefined' ? SEA : 20;
    var wid = waterId();
    var seedBase = (typeof gSeed !== 'undefined' && gSeed) ? (gSeed | 0) : 3361;
    var statBuf = makeBuf();
    var flamBuf = makeBuf();
    var used = [];

    function farFromUsed(x, z, minD) {
      for (var i = 0; i < used.length; i++) {
        var dx = used[i][0] - x, dz = used[i][1] - z;
        if (dx * dx + dz * dz < minD * minD) return false;
      }
      return true;
    }

    function validSpot(x, z, margin, padC) {
      if (x < margin || z < margin || x >= W - margin || z >= D - margin) return false;
      if (Math.hypot(x - sx, z - sz) < 14) return false;
      if (nearCastle(cs, x, z, padC || 14)) return false;
      return true;
    }

    /* 1. Mossy Arched Stone Bridges across narrow water channels (up to 4) */
    var step = Math.max(4, Math.floor(Math.min(W, D) / 32));
    for (var bx = 10; bx < W - 10 && U.bridges < 4; bx += step) {
      for (var bz = 10; bz < D - 10 && U.bridges < 4; bz += step) {
        if (!validSpot(bx, bz, 8, 16) || !farFromUsed(bx, bz, 22)) continue;
        var wg = groundTop(bx, bz);
        if (wg < 1 || world[IDX(bx, wg, bz)] !== wid) continue;
        /* test E-W (dir=0) and N-S (dir=1) narrow crossings of 4..8 blocks */
        for (var dir = 0; dir < 2 && U.bridges < 4; dir++) {
          var dx = dir === 0 ? 1 : 0, dz = dir === 0 ? 0 : 1;
          var neg = 0, pos = 0;
          while (neg < 6 && bx - dx * (neg + 1) > 4 && bz - dz * (neg + 1) > 4 &&
                 world[IDX(bx - dx * (neg + 1), groundTop(bx - dx * (neg + 1), bz - dz * (neg + 1)), bz - dz * (neg + 1))] === wid) neg++;
          while (pos < 6 && bx + dx * (pos + 1) < W - 5 && bz + dz * (pos + 1) < D - 5 &&
                 world[IDX(bx + dx * (pos + 1), groundTop(bx + dx * (pos + 1), bz + dz * (pos + 1)), bz + dz * (pos + 1))] === wid) pos++;
          var span = neg + pos + 1;
          if (span < 3 || span > 8) continue;
          var xA = bx - dx * (neg + 1), zA = bz - dz * (neg + 1);
          var xB = bx + dx * (pos + 1), zB = bz + dz * (pos + 1);
          var gA = groundTop(xA, zA), gB = groundTop(xB, zB);
          if (gA < wg || gB < wg || Math.abs(gA - gB) > 2 || Math.abs(gA - wg) > 3 || Math.abs(gB - wg) > 3) continue;
          if (!isNaturalDry(world[IDX(xA, gA, zA)]) || !isNaturalDry(world[IDX(xB, gB, zB)])) continue;
          var midX = (xA + xB) * 0.5 + 0.5;
          var midZ = (zA + zB) * 0.5 + 0.5;
          var deckY = Math.max(gA, gB, wg) + 1;
          addStoneBridge(statBuf, midX, deckY, midZ, span, dir === 0 ? 0 : Math.PI * 0.5);
          used.push([midX, midZ]);
          break;
        }
      }
    }

    /* Fallback: if < 2 bridges found, add up to 2 mossy stone/oak loch jetties on scenic shorelines */
    for (var jx = 10; jx < W - 10 && (U.bridges + U.jetties) < 3; jx += step) {
      for (var jz = 10; jz < D - 10 && (U.bridges + U.jetties) < 3; jz += step) {
        if (!validSpot(jx, jz, 8, 16) || !farFromUsed(jx, jz, 24)) continue;
        var jg = groundTop(jx, jz);
        if (jg < sea || jg > sea + 2) continue;
        if (!isNaturalDry(world[IDX(jx, jg, jz)])) continue;
        var dirs = [[1, 0, 0], [-1, 0, Math.PI], [0, 1, -Math.PI * 0.5], [0, -1, Math.PI * 0.5]];
        for (var d = 0; d < 4; d++) {
          var wx = jx + dirs[d][0] * 3, wz = jz + dirs[d][1] * 3;
          var wTop = groundTop(wx, wz);
          if (wTop > 0 && world[IDX(wx, wTop, wz)] === wid) {
            addStoneJetty(statBuf, jx + 0.5, jg + 1, jz + 0.5, dirs[d][2]);
            used.push([jx, jz]);
            break;
          }
        }
      }
    }

    /* 2. Highland Campfires with Split-Log Seats (up to 5) + paired Barrel/Crate clusters */
    for (var ci = 0; ci < 50 && U.campfires < 5; ci++) {
      var ca = hsh(seedBase, ci, 19) * Math.PI * 2;
      var cd = 18 + hsh(seedBase, ci, 23) * Math.min(54, Math.max(18, Math.min(W, D) * 0.34));
      var x = Math.floor(sx + Math.cos(ca) * cd);
      var z = Math.floor(sz + Math.sin(ca) * cd);
      if (!validSpot(x, z, 8, 16) || !farFromUsed(x, z, 20)) continue;
      var g = groundTop(x, z);
      if (!isFlatDry(x, z, 3, g, sea)) continue;
      var cyaw = hsh(seedBase, ci, 31) * Math.PI * 2;
      addCampfire(statBuf, flamBuf, x + 0.5, g + 1, z + 0.5, cyaw, seedBase + ci * 37);
      /* drop a cozy barrel/crate cluster 3 blocks off to the side of the camp */
      var sx2 = x + Math.round(Math.cos(cyaw + 1.1) * 3);
      var sz2 = z + Math.round(Math.sin(cyaw + 1.1) * 3);
      var sg2 = groundTop(sx2, sz2);
      if (sg2 > sea && Math.abs(sg2 - g) <= 1 && isNaturalDry(world[IDX(sx2, sg2, sz2)])) {
        addSupplyCluster(statBuf, sx2 + 0.5, sg2 + 1, sz2 + 0.5, cyaw + 0.4, seedBase + ci * 41);
      }
      used.push([x, z]);
    }

    /* 3. Spoked Wooden Highland Carts (up to 4) + standalone Barrel/Crate drops */
    for (var ki = 0; ki < 55 && U.carts < 4; ki++) {
      var ka = hsh(seedBase, ki, 53) * Math.PI * 2;
      var kd = 16 + hsh(seedBase, ki, 59) * Math.min(58, Math.max(16, Math.min(W, D) * 0.36));
      var kx = Math.floor(sx + Math.cos(ka) * kd);
      var kz = Math.floor(sz + Math.sin(ka) * kd);
      if (!validSpot(kx, kz, 8, 15) || !farFromUsed(kx, kz, 16)) continue;
      var kg = groundTop(kx, kz);
      if (!isFlatDry(kx, kz, 2, kg, sea)) continue;
      var kyaw = hsh(seedBase, ki, 61) * Math.PI * 2;
      addWoodenCart(statBuf, kx + 0.5, kg + 1, kz + 0.5, kyaw, seedBase + ki * 47);
      if (ki % 2 === 0) {
        var bx2 = kx + Math.round(Math.cos(kyaw + 1.57) * 2.2);
        var bz2 = kz + Math.round(Math.sin(kyaw + 1.57) * 2.2);
        var bg2 = groundTop(bx2, bz2);
        if (bg2 > sea && Math.abs(bg2 - kg) <= 1 && isNaturalDry(world[IDX(bx2, bg2, bz2)])) {
          addSupplyCluster(statBuf, bx2 + 0.5, bg2 + 1, bz2 + 0.5, kyaw, seedBase + ki * 53);
        }
      }
      used.push([kx, kz]);
    }

    ensureRoot();
    var gStat = toGeo(statBuf);
    if (gStat) {
      staticMesh = new THREE.Mesh(gStat, new THREE.MeshLambertMaterial({ vertexColors: true }));
      staticMesh.name = 'skulpterVillageProps336';
      root.add(staticMesh);
      U.drawCalls++;
    }
    var gFlam = toGeo(flamBuf);
    if (gFlam) {
      flameMesh = new THREE.Mesh(gFlam, new THREE.MeshBasicMaterial({ vertexColors: true }));
      flameMesh.name = 'skulpterCampfireFlames336';
      root.add(flameMesh);
      U.drawCalls++;
    }
    U.builds++;
  }

  var active = false;
  var builtKey = '';

  function worldKey() {
    var s = spawnXZ();
    return W + 'x' + H + 'x' + D + ':' + s[0] + ',' + s[1] + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0);
  }

  function flickerLoop(ts) {
    if (!active) { rafId = 0; return; }
    if (flameMesh && root && root.visible) {
      var t = (ts || 0) * 0.011;
      flameMesh.position.y = Math.sin(t) * 0.025 + Math.cos(t * 2.3) * 0.015;
    }
    if (typeof WIN.requestAnimationFrame === 'function') {
      rafId = WIN.requestAnimationFrame(flickerLoop);
    }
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
      if (!active) {
        active = true;
        U.on = 1;
        if (!rafId && typeof WIN.requestAnimationFrame === 'function') {
          rafId = WIN.requestAnimationFrame(flickerLoop);
        }
      }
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
      bridges: U.bridges, jetties: U.jetties, campfires: U.campfires,
      benches: U.benches, carts: U.carts, barrels: U.barrels, crates: U.crates,
      drawCalls: U.drawCalls, err: U.err
    };
  };

  if (isOff()) U.off = 1;
  setInterval(tick, 950);
})(typeof window !== 'undefined' ? window : this);
