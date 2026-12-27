
/* GLX-FIRMAMENT-SETTLEMENTS-365 (Skulpter): Firmament Settlements, Caves & Ice Ridges Pack.
   Rustic oak woods village house, Snowdonia slate mountain hut with plank bed, juniper moor croft cottage,
   rare moorland cave mouth, jagged glacial ice wall ridge.
   Strictly additive single script before </html>. Original block textures, castles, Clansmen and HD models untouched.
   Budget: 5 InstancedMesh draw calls, 0 dynamic lights, 0 requestAnimationFrame loops.
   Off-switches: ?noFirmamentSettlements365=1, window.__noFirmamentSettlements365, localStorage.glen_nofirmamentsettlements365 === '1',
   plus window.__firmamentSettlements365.disable() / .enable(). */
(function glxFirmamentSettlements365(WIN) {
  'use strict';
  if (!WIN) return;

  var STATE = {
    ver: 'firmament-settlements-365-1',
    enabled: 1,
    built: 0,
    worldKey: '',
    lockedOrigin: null,
    drawCalls: 0,
    instanceCount: 0,
    counts: {},
    placements: [],
    points: [],
    minSpawnDist: Infinity,
    minCastleClearance: Infinity,
    minOtherDist: Infinity,
    minSelfDist: Infinity,
    clearance: {},
    liveDisabled: 0,
    hiddenUnderground: 0,
    err: null
  };

  var root = null;
  var meshes = [];
  var protoCache = null;
  var texPack = null;

  function ERR(where, e) {
    if (!STATE.err) STATE.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }

  function isOff() {
    if (STATE.liveDisabled) return true;
    try { if (WIN.__noFirmamentSettlements365) return true; } catch (_) {}
    try {
      var q = new URLSearchParams(WIN.location.search || '');
      var v = q.get('noFirmamentSettlements365');
      if (v === '1' || v === 'true' || v === '') return true;
      if (q.has('noFirmamentSettlements365') && v !== '0' && v !== 'false') return true;
      if (q.has('nofirmamentsettlements365')) {
        v = q.get('nofirmamentsettlements365');
        if (v !== '0' && v !== 'false') return true;
      }
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_nofirmamentsettlements365') === '1') return true;
    } catch (_) {}
    return false;
  }

  function ready() {
    try {
      return typeof started !== 'undefined' && !!started &&
        typeof world !== 'undefined' && !!world &&
        typeof scene !== 'undefined' && !!scene &&
        typeof THREE !== 'undefined' && !!THREE &&
        typeof W === 'number' && typeof H === 'number' && typeof D === 'number';
    } catch (_) { return false; }
  }

  function isOverworld() {
    try {
      return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen);
    } catch (_) { return true; }
  }

  function hsh(x, z, s) {
    var h = (((x | 0) * 374761393) ^ ((z | 0) * 668265263) ^ ((s | 0) * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function IDX(x, y, z) { return (x * H + y) * D + z; }

  function getBlock(x, y, z) {
    x = x | 0; y = y | 0; z = z | 0;
    if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return 0;
    return world[IDX(x, y, z)] || 0;
  }

  function isSoft(b) {
    if (!b) return true;
    try {
      if (typeof PLANT !== 'undefined' && PLANT && PLANT[b] === 1) return true;
      if (typeof LEAFY !== 'undefined' && LEAFY && LEAFY[b]) return true;
      if (typeof LOGGY !== 'undefined' && LOGGY && LOGGY[b]) return true;
    } catch (_) {}
    return false;
  }

  function isTreeBlock(b) {
    if (!b) return false;
    try {
      if (typeof LOGGY !== 'undefined' && LOGGY && LOGGY[b]) return true;
      if (typeof LEAFY !== 'undefined' && LEAFY && LEAFY[b]) return true;
    } catch (_) {}
    return b === 8 || b === 9;
  }

  function isWater(b) {
    try { return typeof T !== 'undefined' && T ? b === T.WATER : b === 5; } catch (_) { return b === 5; }
  }

  function isNaturalGround(b) {
    if (!b || isWater(b)) return false;
    try {
      if (typeof T !== 'undefined' && T) {
        return b === T.GRASS || b === T.DIRT || b === T.STONE || b === T.HEATHER || b === T.SAND || b === T.PEAT || b === T.GRAVEL;
      }
    } catch (_) {}
    return b === 1 || b === 2 || b === 3 || b === 4 || b === 6 || b === 7 || b === 202;
  }

  /* top solid/water block index, or -1 */
  function groundTop(x, z) {
    x = x | 0; z = z | 0;
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) return -1;
    for (var y = H - 2; y > 1; y--) {
      var b = world[IDX(x, y, z)];
      if (b && !isSoft(b)) return y;
    }
    return -1;
  }

  /* column descriptor: land -> surface top y (top block + 1); water -> water surface y and bed */
  function column(x, z) {
    var g = groundTop(x, z);
    if (g < 0) return null;
    var b = getBlock(x, g, z);
    var tree = false;
    for (var dy = 1; dy <= 4; dy++) if (isTreeBlock(getBlock(x, g + dy, z))) tree = true;
    if (isWater(b)) {
      var bed = g;
      while (bed > 1 && isWater(getBlock(x, bed, z))) bed--;
      return { water: true, top: g + 1, bed: bed + 1, depth: g - bed, block: b, tree: tree };
    }
    return { water: false, top: g + 1, bed: g + 1, depth: 0, block: b, tree: tree };
  }

  function getSeaLevel() {
    try {
      if (WIN.__seaNow && typeof WIN.__seaNow === 'function') {
        var sn = WIN.__seaNow();
        if (isFinite(sn) && sn > 5 && sn < H - 5) return sn | 0;
      }
    } catch (_) {}
    try { if (typeof SEA === 'number' && SEA > 5 && SEA < H - 5) return SEA | 0; } catch (_) {}
    return 41;
  }

  function readCastles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (c && c.length >= 3 && isFinite(+c[1]) && isFinite(+c[2])) {
          var kind = String(c[0] || '');
          out.push({ k: kind, x: +c[1], z: +c[2], r: kind === 'citadel' ? 38 : 30 });
        }
      }
    } catch (_) {}
    try {
      var bc = WIN.__gb6 && typeof WIN.__gb6.blackC === 'function' ? WIN.__gb6.blackC() : null;
      if (bc && bc.length >= 3 && isFinite(+bc[1]) && isFinite(+bc[2])) {
        var hasBlack = false;
        for (var j = 0; j < out.length; j++) if (out[j].k === 'black') { hasBlack = true; break; }
        if (!hasBlack) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 32 });
      }
    } catch (_) {}
    return out;
  }

  function castleClearance(cs, x, z) {
    var best = Infinity;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      var d = Math.hypot(x - c.x, z - c.z) - c.r;
      if (d < best) best = d;
    }
    return best;
  }

  /* ---------------- dynamic clearance against other packs ---------------- */
  var HOOKS = ['__landmarks350', '__dramaticHighlands361', '__livingHighlands360', '__auroraBrochs362', '__worldSculpt350', '__lochSculpt362', '__glensWeirs363', '__craftSculpt363', '__firmamentBiomes365'];

  function collectPoints(spots, list, src) {
    if (!list || typeof list.length !== 'number' || typeof list === 'string') return 0;
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p) continue;
      var x, z, r = 0;
      if (typeof p.length === 'number' && typeof p !== 'string') { x = +p[0]; z = +p[1]; if (p.length > 2 && isFinite(+p[2]) && +p[2] > 0 && +p[2] < 40) r = +p[2]; }
      else {
        x = +p.x; z = +p.z;
        if (isFinite(+p.r) && +p.r > 0) r = +p.r;
        else if (isFinite(+p.radius) && +p.radius > 0) r = +p.radius;
        if (p.type === 'standing_stone_circle' || p.type === 'stone_packhorse_bridge') r = Math.max(r, 4);
      }
      if (!isFinite(x) || !isFinite(z)) continue;
      spots.push({ x: x, z: z, need: 12 + r, src: src });
      n++;
    }
    return n;
  }

  function readOtherSpots() {
    var spots = [];
    var seen = {};
    for (var n = 0; n < HOOKS.length; n++) {
      var name = HOOKS[n];
      var count = 0;
      try {
        var api = WIN[name];
        if (api && typeof api.stats === 'function') {
          var st = api.stats();
          if (st) {
            if (typeof st.length === 'number') count += collectPoints(spots, st, name);
            else {
              count += collectPoints(spots, st.points, name);
              count += collectPoints(spots, st.landmarks, name);
              count += collectPoints(spots, st.placements, name);
            }
          }
        } else if (api && typeof api.length === 'number') {
          count += collectPoints(spots, api, name);
        }
      } catch (_) {}
      seen[name] = count;
    }
    /* landmarks 350 scene fallback */
    try {
      var grp = scene && scene.getObjectByName ? scene.getObjectByName('glxLandmarksTerrain350') : null;
      if (grp && grp.children) {
        for (var c = 0; c < grp.children.length; c++) {
          var m = grp.children[c];
          if (!m || !m.isInstancedMesh || !m.instanceMatrix) continue;
          var arr = m.instanceMatrix.array;
          for (var k = 0; k < (m.count || 0); k++) spots.push({ x: arr[k * 16 + 12], z: arr[k * 16 + 14], need: 12 + 8, src: '__landmarks350' });
        }
      }
    } catch (_) {}
    /* world sculpt 350 scene fallback (its root group) */
    try {
      if (!seen.__worldSculpt350) {
        var wr = scene && scene.getObjectByName ? scene.getObjectByName('glxWorldSculpt350') : null;
        if (wr && wr.children) {
          for (var c2 = 0; c2 < wr.children.length; c2++) {
            var m2 = wr.children[c2];
            if (!m2 || !m2.isInstancedMesh || !m2.instanceMatrix) continue;
            var a2 = m2.instanceMatrix.array;
            for (var k2 = 0; k2 < (m2.count || 0); k2++) spots.push({ x: a2[k2 * 16 + 12], z: a2[k2 * 16 + 14], need: 12 + 2, src: '__worldSculpt350' });
          }
        }
      }
    } catch (_) {}
    /* loch sculpt 362 scene fallback (its root group) */
    try {
      if (!seen.__lochSculpt362) {
        var lr = scene && scene.getObjectByName ? scene.getObjectByName('glxLochSculpt362') : null;
        if (lr && lr.children) {
          for (var c3 = 0; c3 < lr.children.length; c3++) {
            var m3 = lr.children[c3];
            if (!m3 || !m3.isInstancedMesh || !m3.instanceMatrix) continue;
            var a3 = m3.instanceMatrix.array;
            for (var k3 = 0; k3 < (m3.count || 0); k3++) spots.push({ x: a3[k3 * 16 + 12], z: a3[k3 * 16 + 14], need: 12 + 2.6, src: '__lochSculpt362' });
          }
        }
      }
    } catch (_) {}
    var fbRoots = { __craftSculpt363: ['glxCraftSculpt363', 2.6], __firmamentBiomes365: ['glxFirmamentBiomes365', 3] };
    for (var fk in fbRoots) {
      try {
        if (seen[fk]) continue;
        var fr = scene && scene.getObjectByName ? scene.getObjectByName(fbRoots[fk][0]) : null;
        if (fr && fr.children) {
          for (var c4 = 0; c4 < fr.children.length; c4++) {
            var m4 = fr.children[c4];
            if (!m4 || !m4.isInstancedMesh || !m4.instanceMatrix) continue;
            var a4 = m4.instanceMatrix.array;
            for (var k4 = 0; k4 < (m4.count || 0); k4++) spots.push({ x: a4[k4 * 16 + 12], z: a4[k4 * 16 + 14], need: 12 + fbRoots[fk][1], src: fk });
          }
        }
      } catch (_) {}
    }
    spots.hookCounts = seen;
    return spots;
  }

  function hookScriptPresent(name, ids) {
    try { if (WIN[name]) return true; } catch (_) {}
    try {
      for (var i = 0; i < ids.length; i++) if (WIN.document && WIN.document.getElementById && WIN.document.getElementById(ids[i])) return true;
    } catch (_) {}
    return false;
  }

  function othersReadyOrAbsent() {
    var ids = {
      __landmarks350: ['glx-landmarks-terrain-350'],
      __dramaticHighlands361: ['glx-dramatic-highlands-361'],
      __livingHighlands360: ['glx-living-highlands-360'],
      __auroraBrochs362: ['glx-highland-aurora-brochs-362', 'glx-aurora-brochs-362'],
      __worldSculpt350: ['glx-world-sculpt-350'],
      __lochSculpt362: ['glx-loch-sculpt-362'],
      __glensWeirs363: ['glx-highland-glens-weirs-363', 'glx-glens-weirs-363'],
      __craftSculpt363: ['glx-craft-sculpt-363'],
      __firmamentBiomes365: ['glx-firmament-biomes-365', 'glx-firmament-sculpt-365']
    };
    for (var n = 0; n < HOOKS.length; n++) {
      var name = HOOKS[n];
      if (!hookScriptPresent(name, ids[name])) continue;
      try {
        var api = WIN[name];
        if (!api || typeof api.stats !== 'function') return false;
        var st = api.stats();
        if (st && typeof st.length !== 'number' && st.built === 0) return false;
      } catch (_) { return false; }
    }
    return true;
  }

  function Buf() { this.p = []; this.uv = []; this.c = []; this.idx = []; }
  Buf.prototype.vert = function (x, y, z, u, v, cr, cg, cb) {
    this.p.push(x, y, z);
    this.uv.push(u, v);
    this.c.push(cr, cg, cb);
    return (this.p.length / 3) - 1;
  };
  Buf.prototype.tri = function (a, b, c) { this.idx.push(a, b, c); };
  Buf.prototype.triR = function (a, b, c) { this.idx.push(a, c, b); };
  Buf.prototype.quad = function (a, b, c, d) { this.idx.push(a, b, c, a, c, d); };
  Buf.prototype.quadR = function (a, b, c, d) { this.idx.push(a, c, b, a, d, c); };

  function cellUV(cell, u, v) {
    var col = cell % 4, row = (cell / 4) | 0;
    var pad = 0.012;
    var u0 = col * 0.25 + pad, v0 = row * 0.25 + pad;
    var u1 = (col + 1) * 0.25 - pad, v1 = (row + 1) * 0.25 - pad;
    u = u - Math.floor(u); v = v - Math.floor(v);
    if (u < 0) u += 1;
    if (v < 0) v += 1;
    return [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v];
  }

  var C_GRANITE = 0, C_MOSSG = 1, C_LICHEN = 2, C_OAK = 3;
  var C_END = 4, C_ROPE = 5, C_ALGAE = 6, C_ADZE = 7;
  var C_BARK = 8, C_CREVICE = 9, C_WET = 10, C_PADDLE = 11;
  var C_HIDE = 12, C_WICKER = 13, C_BIRCH = 14, C_WILLOW = 15;
  var C_BARKP = C_BARK, C_CARVE = C_CREVICE;

  /* transform helper: rotate XYZ then translate */
  function xform(p, rot, tr) {
    var x = p[0], y = p[1], z = p[2];
    if (rot) {
      var rx = rot[0] || 0, ry = rot[1] || 0, rz = rot[2] || 0;
      var y1 = y * Math.cos(rx) - z * Math.sin(rx), z1 = y * Math.sin(rx) + z * Math.cos(rx);
      y = y1; z = z1;
      var x2 = x * Math.cos(rz) - y * Math.sin(rz), y2 = x * Math.sin(rz) + y * Math.cos(rz);
      x = x2; y = y2;
      var x3 = x * Math.cos(ry) + z * Math.sin(ry), z3 = -x * Math.sin(ry) + z * Math.cos(ry);
      x = x3; z = z3;
    }
    return [x + tr[0], y + tr[1], z + tr[2]];
  }

  /* Faceted irregular boulder (icosahedron-like, flat shaded later).
     opt: rot, mossBelow (local y threshold -> moss vertex tint), lichen (count of pale flecks), ao (global), flattenBottom */
  function addBoulder(buf, cx, cy, cz, rx, ry, rz, cell, col, salt, opt) {
    opt = opt || {};
    var seg = opt.seg || 7, ringsN = opt.rings || 5;
    var lump = opt.lump == null ? 0.2 : opt.lump;
    var grid = [];
    var mossCell = opt.mossCell == null ? C_MOSSG : opt.mossCell;
    for (var iy = 0; iy <= ringsN; iy++) {
      var v = iy / ringsN;
      var phi = v * Math.PI;
      var row = [];
      for (var ix = 0; ix <= seg; ix++) {
        var u = ix / seg;
        var th = u * Math.PI * 2;
        var sx = Math.sin(phi) * Math.cos(th), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(th);
        var wob = 1 + lump * Math.sin(th * 3 + salt * 1.3) * Math.sin(phi * 2 + salt * 0.7)
          + lump * 0.6 * Math.sin(th * 5 - phi * 3 + salt * 2.1)
          + lump * 0.35 * Math.cos(th * 2 + phi * 4 + salt);
        if (opt.flattenBottom && sy < 0) wob *= 0.8;
        var lp = [sx * rx * wob, sy * ry * wob, sz * rz * wob];
        var wp = xform(lp, opt.rot, [cx, cy, cz]);
        var upness = sy;
        var ao = upness < -0.15 ? 0.58 + 0.22 * (upness + 1) : 0.84 + 0.16 * upness;
        if (opt.ao) ao *= opt.ao;
        var useCell = cell, cr = col[0], cg = col[1], cb = col[2];
        if (opt.mossBelow != null && lp[1] + cy < opt.mossBelow && upness < 0.55) {
          var mt = Math.min(1, (opt.mossBelow - (lp[1] + cy)) / 0.35);
          useCell = mossCell;
          cr = col[0] * (1 - mt) + 0.62 * mt; cg = col[1] * (1 - mt) + 0.78 * mt; cb = col[2] * (1 - mt) + 0.5 * mt;
        }
        if (opt.lichenTop && upness > 0.45 && hsh(ix * 7 + iy, salt * 3, 9) > 0.55) {
          useCell = C_LICHEN; cr = 1.02; cg = 1.04; cb = 0.96;
        }
        var uv = cellUV(useCell, u * 1.0, v);
        row.push(buf.vert(wp[0], wp[1], wp[2], uv[0], uv[1], cr * ao, cg * ao, cb * ao));
      }
      grid.push(row);
    }
    for (var iy2 = 0; iy2 < ringsN; iy2++) {
      for (var ix2 = 0; ix2 < seg; ix2++) {
        var a = grid[iy2][ix2], b = grid[iy2][ix2 + 1];
        var c = grid[iy2 + 1][ix2], d = grid[iy2 + 1][ix2 + 1];
        if (iy2 > 0) buf.triR(a, c, b);
        if (iy2 < ringsN - 1) buf.triR(b, c, d);
      }
    }
  }

  /* Irregular megalith slab: jittered rounded-corner prism, optionally tapered, flat shaded.
     size: [hx, hy, hz]; opt: taperTop, rot, salt, mossTop (fraction of height from top that is mossy), strata */
  function addMegalith(buf, cx, cy, cz, hx, hy, hz, cell, col, opt) {
    opt = opt || {};
    var salt = opt.salt || 1;
    var sides = opt.sides || 8;
    var levels = opt.levels || 5;
    var taper = opt.taperTop == null ? 0.12 : opt.taperTop;
    var rings = [];
    var tr = [cx, cy, cz];
    for (var iy = 0; iy <= levels; iy++) {
      var v = iy / levels;
      var y = -hy + 2 * hy * v;
      var sc = 1 - taper * v + (opt.bulge || 0) * Math.sin(v * Math.PI);
      var ring = [];
      for (var s = 0; s <= sides; s++) {
        var a = ((s % sides) / sides) * Math.PI * 2 + (opt.phase || 0);
        /* superellipse-ish -> blocky slab outline */
        var ca = Math.cos(a), sa = Math.sin(a);
        var k = 0.78;
        var ex = Math.sign(ca) * Math.pow(Math.abs(ca), k);
        var ez = Math.sign(sa) * Math.pow(Math.abs(sa), k);
        var wob = 1 + 0.09 * Math.sin(a * 3 + salt * 1.7 + iy * 0.9) + 0.05 * Math.cos(a * 5 - salt + iy * 1.3);
        var lp = [ex * hx * sc * wob, y + (iy > 0 && iy < levels ? (hsh(s, iy, salt) - 0.5) * hy * 0.08 : 0), ez * hz * sc * wob];
        if (iy === levels && opt.roughTop) lp[1] += (hsh(s, 3, salt) - 0.5) * hy * 0.12;
        var wp = xform(lp, opt.rot, tr);
        var ao = 0.66 + 0.34 * v;
        if (opt.aoBase != null) ao *= opt.aoBase;
        var useCell = cell, cr = col[0], cg = col[1], cb = col[2];
        if (opt.mossFrac && v > 1 - opt.mossFrac && hsh(s, iy, salt + 5) > 0.25) { useCell = C_MOSSG; cr = 0.66; cg = 0.8; cb = 0.52; }
        if (opt.mossBase && v < opt.mossBase) { useCell = C_MOSSG; cr = 0.62; cg = 0.76; cb = 0.5; }
        if (opt.lichen && hsh(s * 3 + 1, iy * 5 + 2, salt) > 0.8) { useCell = C_LICHEN; cr = 1.0; cg = 1.02; cb = 0.95; }
        var uv = cellUV(useCell, s / sides, v);
        ring.push(buf.vert(wp[0], wp[1], wp[2], uv[0], uv[1], cr * ao, cg * ao, cb * ao));
      }
      rings.push(ring);
    }
    for (var i2 = 0; i2 < levels; i2++) {
      for (var s2 = 0; s2 < sides; s2++) {
        buf.quadR(rings[i2][s2], rings[i2][s2 + 1], rings[i2 + 1][s2 + 1], rings[i2 + 1][s2]);
      }
    }
    /* caps */
    for (var end = 0; end < 2; end++) {
      var ri = end === 0 ? 0 : levels;
      var yy = end === 0 ? -hy : hy;
      var c0 = xform([0, yy, 0], opt.rot, tr);
      var uv0 = cellUV(end === 1 && opt.mossFrac ? C_MOSSG : cell, 0.5, 0.5);
      var shade = end === 0 ? 0.5 : 1.02;
      var cc = end === 1 && opt.mossFrac ? [0.66, 0.8, 0.52] : col;
      var ci = buf.vert(c0[0], c0[1], c0[2], uv0[0], uv0[1], cc[0] * shade, cc[1] * shade, cc[2] * shade);
      for (var s3 = 0; s3 < sides; s3++) {
        if (end === 0) buf.tri(ci, rings[ri][s3 + 1], rings[ri][s3]);
        else buf.tri(ci, rings[ri][s3], rings[ri][s3 + 1]);
      }
    }
  }

  /* Tube along spine. spine items: [x,y,z,r]. opt: sides, ridges, ridgeAmp, salt, cap0, cap1, tint(v, a, y) -> [r,g,b,cell] */
  function addTube(buf, spine, sides, cell, col, opt) {
    opt = opt || {};
    var ridges = opt.ridges || 0, ridgeAmp = opt.ridgeAmp || 0, salt = opt.salt || 1;
    var rings = [], n = spine.length;
    if (n < 2) return;
    var prevN = null;
    for (var i = 0; i < n; i++) {
      var p = spine[i];
      var p0 = spine[Math.max(0, i - 1)], p1 = spine[Math.min(n - 1, i + 1)];
      var tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
      var tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      var nx, ny, nz;
      if (!prevN) {
        var ax = Math.abs(ty) < 0.9 ? 0 : 1, ay = Math.abs(ty) < 0.9 ? 1 : 0;
        nx = ay * tz; ny = -ax * tz; nz = ax * ty - ay * tx;
        var nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      } else {
        var d = prevN[0] * tx + prevN[1] * ty + prevN[2] * tz;
        nx = prevN[0] - tx * d; ny = prevN[1] - ty * d; nz = prevN[2] - tz * d;
        var nl2 = Math.hypot(nx, ny, nz) || 1; nx /= nl2; ny /= nl2; nz /= nl2;
      }
      var bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      prevN = [nx, ny, nz];
      var ring = [];
      var vAlong = i / (n - 1);
      for (var s = 0; s <= sides; s++) {
        var a = (s / sides) * Math.PI * 2;
        var ridge = 1;
        if (ridges) {
          ridge += ridgeAmp * Math.sin(a * ridges + salt * 1.7 + i * 0.35);
          ridge += ridgeAmp * 0.45 * Math.sin(a * (ridges * 2 + 1) + i * 0.8);
        }
        var rr = p[3] * ridge * (opt.ovalZ && (Math.abs(bx) > 0.5 || Math.abs(bz) > 0.5) ? 1 : 1);
        var cx = Math.cos(a), sx = Math.sin(a);
        var x = p[0] + (nx * cx + bx * sx) * rr;
        var y = p[1] + (ny * cx + by * sx) * rr;
        var z = p[2] + (nz * cx + bz * sx) * rr;
        if (opt.scaleZ) z = p[2] + (z - p[2]) * opt.scaleZ;
        var ao = 0.8 + 0.2 * Math.max(0, ny * cx + by * sx);
        if (opt.aoAlong) ao *= opt.aoAlong(vAlong);
        var cr = col[0] * ao, cg = col[1] * ao, cb = col[2] * ao;
        var useCell = cell;
        if (opt.tint) {
          var tt = opt.tint(vAlong, a, y, p);
          if (tt) { cr = tt[0] * ao; cg = tt[1] * ao; cb = tt[2] * ao; if (tt[3] != null) useCell = tt[3]; }
        }
        var uv = cellUV(useCell, s / sides, vAlong * (opt.vRepeat || 1));
        ring.push(buf.vert(x, y, z, uv[0], uv[1], cr, cg, cb));
      }
      rings.push(ring);
    }
    for (var i2 = 0; i2 < n - 1; i2++) {
      for (var s2 = 0; s2 < sides; s2++) {
        buf.quadR(rings[i2][s2], rings[i2][s2 + 1], rings[i2 + 1][s2 + 1], rings[i2 + 1][s2]);
      }
    }
    function cap(ringIndex, spineIndex, flip, cell2, shade) {
      var p = spine[spineIndex];
      var uv = cellUV(cell2 == null ? cell : cell2, 0.5, 0.5);
      var ci = buf.vert(p[0], p[1], p[2], uv[0], uv[1], col[0] * shade, col[1] * shade, col[2] * shade);
      var ring = rings[ringIndex];
      for (var s = 0; s < sides; s++) {
        if (flip) buf.triR(ci, ring[s + 1], ring[s]);
        else buf.triR(ci, ring[s], ring[s + 1]);
      }
    }
    if (opt.cap0 !== false) cap(0, 0, true, opt.capCell, 0.6);
    if (opt.cap1 !== false) cap(n - 1, n - 1, false, opt.capCell, 0.95);
    return rings;
  }

  function finishBuf(buf, flat) {
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.c, 3));
    geo.setIndex(buf.idx);
    if (flat && geo.toNonIndexed) {
      geo = geo.toNonIndexed();
    }
    geo.computeVertexNormals();
    return geo;
  }

  /* ---------------- extra sculpt helpers ---------------- */
  /* generic grid surface. fn(u, v) -> [x, y, z, ao, cell or null, tint or null] */
  function addGrid(buf, nu, nv, cell, col, fn, flip) {
    var grid = [];
    for (var j = 0; j <= nv; j++) {
      var row = [];
      for (var i = 0; i <= nu; i++) {
        var u = i / nu, v = j / nv;
        var q = fn(u, v);
        var c = q[4] == null ? cell : q[4];
        var t = q[5] || col;
        var ao = q[3] == null ? 1 : q[3];
        var uv = cellUV(c, u * (q[6] || 1), v * (q[7] || 1));
        row.push(buf.vert(q[0], q[1], q[2], uv[0], uv[1], t[0] * ao, t[1] * ao, t[2] * ao));
      }
      grid.push(row);
    }
    for (var j2 = 0; j2 < nv; j2++) {
      for (var i2 = 0; i2 < nu; i2++) {
        var a = grid[j2][i2], b = grid[j2][i2 + 1], c2 = grid[j2 + 1][i2], d = grid[j2 + 1][i2 + 1];
        if (flip) { buf.quadR(a, b, d, c2); } else { buf.quad(a, b, d, c2); }
      }
    }
  }

  /* lathe around Y. profile: [[r, y, ao, cell?, tint?], ...] from bottom to top. r==0 -> pole vertex */
  function addLathe(buf, profile, segs, cell, col, opt) {
    opt = opt || {};
    var rings = [];
    for (var k = 0; k < profile.length; k++) {
      var pr = profile[k];
      var ring = [];
      var ao = pr[2] == null ? 1 : pr[2];
      var c = pr[3] == null ? cell : pr[3];
      var t = pr[4] || col;
      if (pr[0] <= 0.0001) {
        var uvp = cellUV(c, 0.5, 0.5);
        var pi = buf.vert(0, pr[1], 0, uvp[0], uvp[1], t[0] * ao, t[1] * ao, t[2] * ao);
        for (var s0 = 0; s0 <= segs; s0++) ring.push(pi);
      } else {
        for (var s = 0; s <= segs; s++) {
          var a = (s / segs) * Math.PI * 2;
          var wob = 1;
          if (opt.facet) wob = 1 + opt.facet * Math.cos(a * (opt.facets || 9) + k * 0.7);
          if (opt.lump) wob += opt.lump * Math.sin(a * 5 + k * 1.9) + opt.lump * 0.5 * Math.cos(a * 3 - k);
          var rr = pr[0] * wob;
          var yy = pr[1] + (opt.roughTop && k === profile.length - 1 ? 0 : 0);
          var uv = cellUV(c, s / segs * 2, k / Math.max(1, profile.length - 1));
          var shade = ao * (0.9 + 0.1 * Math.cos(a - 0.8));
          ring.push(buf.vert(Math.cos(a) * rr, yy, Math.sin(a) * rr, uv[0], uv[1], t[0] * shade, t[1] * shade, t[2] * shade));
        }
      }
      rings.push(ring);
    }
    for (var k2 = 0; k2 < profile.length - 1; k2++) {
      for (var s2 = 0; s2 < segs; s2++) {
        var A = rings[k2][s2], B = rings[k2][s2 + 1], C = rings[k2 + 1][s2 + 1], Dd = rings[k2 + 1][s2];
        if (A === B && C === Dd) continue;
        if (opt.flip) buf.quadR(A, B, C, Dd); else buf.quad(A, B, C, Dd);
      }
    }
  }

  function pole(buf, x0, y0, z0, x1, y1, z1, r0, r1, cell, col, opt) {
    opt = opt || {};
    var steps = opt.steps || 5;
    var spine = [];
    for (var k = 0; k <= steps; k++) {
      var t = k / steps;
      var bend = Math.sin(t * Math.PI) * (opt.bend || 0);
      spine.push([x0 + (x1 - x0) * t + bend * (opt.bx || 0), y0 + (y1 - y0) * t, z0 + (z1 - z0) * t + bend * (opt.bz || 0), r0 + (r1 - r0) * t]);
    }
    return addTube(buf, spine, opt.sides || 7, cell, col, { ridges: opt.ridges == null ? 4 : opt.ridges, ridgeAmp: opt.ridgeAmp == null ? 0.06 : opt.ridgeAmp, salt: opt.salt || 1, cap0: opt.cap0, cap1: opt.cap1, tint: opt.tint, vRepeat: opt.vRepeat || 2, capCell: opt.capCell });
  }


  /* atlas cells (4x4) */
  var C_STONE = 0, C_PLASTER = 4, C_THATCH = 5, C_DOOR = 6;
  var C_SLATE = 7, C_HEATHER = 8, C_PEAT = 9, C_WOOL = 10;
  var C_DARK = 11, C_ICE = 12, C_ICEDEEP = 13, C_PLANK = 14, C_TIMBER = 15;
  var C_OAKB = 3;

  var STONE = [0.92, 0.9, 0.86], MOSS = [0.66, 0.8, 0.52], OAKC = [0.95, 0.86, 0.74];
  var PLASTER = [1.0, 0.97, 0.9], THATCH = [0.98, 0.9, 0.72], SLATE = [0.86, 0.92, 1.0];
  var HEATHER = [0.86, 0.74, 0.82], PEAT = [0.9, 0.8, 0.7], WOOL = [1.0, 0.98, 0.94];
  var ICE = [0.92, 0.98, 1.04], PLANK = [1.0, 0.92, 0.78], DARK = [0.5, 0.5, 0.52];

  /* axis-aligned box (optionally rotated by opt.rot then translated). Faces shaded by orientation for baked AO. */
  function addBox(buf, cx, cy, cz, hx, hy, hz, cell, col, opt) {
    opt = opt || {};
    var faces = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1], 0.86],
      [[-1, 0, 0], [0, 1, 0], [0, 0, -1], 0.74],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0], 1.04],
      [[0, -1, 0], [0, 0, -1], [1, 0, 0], 0.5],
      [[0, 0, 1], [0, 1, 0], [-1, 0, 0], 0.92],
      [[0, 0, -1], [0, 1, 0], [1, 0, 0], 0.7]
    ];
    var hs = [hx, hy, hz];
    for (var f = 0; f < 6; f++) {
      if (opt.skipBottom && f === 3) continue;
      var n = faces[f][0], ua = faces[f][1], va = faces[f][2];
      var hn = Math.abs(n[0]) * hx + Math.abs(n[1]) * hy + Math.abs(n[2]) * hz;
      var hu = Math.abs(ua[0]) * hx + Math.abs(ua[1]) * hy + Math.abs(ua[2]) * hz;
      var hv = Math.abs(va[0]) * hx + Math.abs(va[1]) * hy + Math.abs(va[2]) * hz;
      var ids = [];
      var sh = faces[f][3] * (opt.ao == null ? 1 : opt.ao);
      for (var k = 0; k < 4; k++) {
        var su = (k === 0 || k === 3) ? -1 : 1;
        var sv = (k < 2) ? -1 : 1;
        var lp = [
          n[0] * hn + ua[0] * hu * su + va[0] * hv * sv,
          n[1] * hn + ua[1] * hu * su + va[1] * hv * sv,
          n[2] * hn + ua[2] * hu * su + va[2] * hv * sv
        ];
        var wp = xform(lp, opt.rot, [cx, cy, cz]);
        var s2 = sh;
        if (opt.mossBelow != null && wp[1] < opt.mossBelow && f !== 2) s2 *= 1;
        var useCell = cell, tint = col;
        if (opt.mossBelow != null && wp[1] < opt.mossBelow && f !== 2 && f !== 3) { useCell = C_MOSSG; tint = MOSS; }
        var uv = cellUV(useCell, (su + 1) * 0.5 * (opt.uRep || 1), (sv + 1) * 0.5 * (opt.vRep || 1));
        ids.push(buf.vert(wp[0], wp[1], wp[2], uv[0], uv[1], tint[0] * s2, tint[1] * s2, tint[2] * s2));
      }
      buf.quad(ids[0], ids[1], ids[2], ids[3]);
    }
  }

  /* dry-stone wall face built from courses of individual stones with jitter.
     axis 'x': wall runs along X at fixed z (front/back); axis 'z': runs along Z at fixed x.
     holes: [{a0,a1,y0,y1}] in along-axis coordinate, skipped stones. */
  function stoneCourses(buf, axis, fixed, a0, a1, y0, y1, thick, courses, cell, col, salt, holes, mossTop) {
    var ch = (y1 - y0) / courses;
    for (var c = 0; c < courses; c++) {
      var yb = y0 + c * ch;
      var a = a0 - (c % 2) * 0.0;
      var off = (c % 2) * 0.18;
      var pos = a0;
      var si = 0;
      while (pos < a1 - 0.05) {
        var len = 0.42 + hsh(c * 7 + si, salt, 3) * 0.38;
        if (pos + len > a1) len = a1 - pos;
        var mid = pos + len * 0.5;
        var yc = yb + ch * 0.5 + (hsh(si, c, salt) - 0.5) * 0.03;
        var skip = false;
        if (holes) for (var h = 0; h < holes.length; h++) {
          var H0 = holes[h];
          if (mid > H0.a0 && mid < H0.a1 && yc > H0.y0 && yc < H0.y1) skip = true;
        }
        if (!skip && len > 0.08) {
          var dz = (hsh(si, c, salt + 9) - 0.5) * 0.05;
          var t2 = thick * (0.92 + hsh(si, c, salt + 4) * 0.12);
          var tint = col;
          var cc = cell;
          var r = hsh(si * 3, c, salt + 2);
          if (mossTop != null && yc < mossTop && r > 0.35) { cc = C_MOSSG; tint = MOSS; }
          else if (r > 0.86 && cell === C_STONE) { cc = C_LICHEN; tint = [1.0, 1.0, 0.94]; }
          var shadeK = 0.86 + r * 0.22;
          var tt = [tint[0] * shadeK, tint[1] * shadeK, tint[2] * shadeK];
          var hh = ch * 0.46;
          if (axis === 'x') addBox(buf, mid, yc, fixed + dz, len * 0.49, hh, t2, cc, tt, { rot: [0, 0, (hsh(si, c, salt + 6) - 0.5) * 0.06] });
          else addBox(buf, fixed + dz, yc, mid, t2, hh, len * 0.49, cc, tt, { rot: [(hsh(si, c, salt + 6) - 0.5) * 0.06, 0, 0] });
        }
        pos += len + 0.015;
        si++;
      }
    }
  }

  /* plank door in the XY plane facing +Z (or rotated by ry) */
  function plankDoor(buf, cx, y0, cz, w, h, ry, arched) {
    var n = 5, pw = w / n;
    for (var i = 0; i < n; i++) {
      var x = -w * 0.5 + pw * (i + 0.5);
      var top = h;
      if (arched) {
        var dx = Math.abs(x) / (w * 0.5);
        top = h - (w * 0.5) * (1 - Math.sqrt(Math.max(0, 1 - dx * dx))) * 0.0;
      }
      var lp = xform([x, y0 + top * 0.5, 0], [0, ry, 0], [cx, 0, cz]);
      addBox(buf, lp[0], lp[1], lp[2], pw * 0.47, top * 0.5, 0.045, C_DOOR, [0.92 + (i % 2) * 0.08, 0.86 + (i % 2) * 0.06, 0.76], { rot: [0, ry, 0] });
    }
    for (var b = 0; b < 2; b++) {
      var yy = y0 + h * (b ? 0.76 : 0.22);
      var lp2 = xform([0, yy, 0.05], [0, ry, 0], [cx, 0, cz]);
      addBox(buf, lp2[0], lp2[1], lp2[2], w * 0.48, 0.05, 0.02, C_TIMBER, [0.42, 0.42, 0.44], { rot: [0, ry, 0] });
    }
    var lp3 = xform([w * 0.3, y0 + h * 0.5, 0.06], [0, ry, 0], [cx, 0, cz]);
    addBox(buf, lp3[0], lp3[1], lp3[2], 0.035, 0.035, 0.025, C_TIMBER, [0.3, 0.3, 0.32], { rot: [0, ry, 0] });
  }

  /* ---------------- 1. Rustic Oak Woods Village House ---------------- */
  function buildOakHouse() {
    var b = new Buf();
    var X = 2.6, Z = 2.0;           /* wall half extents */
    var plinthTop = 0.42, wallTop = 2.75;
    /* dry-stone plinth, buried to -0.45 */
    addBox(b, 0, (-0.45 + plinthTop) / 2, 0, X + 0.22, (plinthTop + 0.45) / 2, Z + 0.22, C_STONE, STONE, { mossBelow: 0.05 });
    stoneCourses(b, 'x', Z + 0.24, -X - 0.22, X + 0.22, -0.4, plinthTop, 0.07, 2, C_STONE, STONE, 11, null, 0.02);
    stoneCourses(b, 'x', -Z - 0.24, -X - 0.22, X + 0.22, -0.4, plinthTop, 0.07, 2, C_STONE, STONE, 12, null, 0.02);
    stoneCourses(b, 'z', X + 0.24, -Z - 0.22, Z + 0.22, -0.4, plinthTop, 0.07, 2, C_STONE, STONE, 13, null, 0.02);
    stoneCourses(b, 'z', -X - 0.24, -Z - 0.22, Z + 0.22, -0.4, plinthTop, 0.07, 2, C_STONE, STONE, 14, null, 0.02);
    /* doorstep slabs */
    addBox(b, 0, 0.1, Z + 0.55, 0.62, 0.12, 0.3, C_STONE, [0.86, 0.85, 0.82], { mossBelow: 0.02 });
    addBox(b, 0.02, 0.3, Z + 0.36, 0.56, 0.1, 0.22, C_STONE, [0.9, 0.89, 0.85]);

    /* lime plaster infill core */
    addBox(b, 0, (plinthTop + wallTop) / 2, 0, X - 0.04, (wallTop - plinthTop) / 2, Z - 0.04, C_PLASTER, PLASTER, {});
    /* timber frame: sill, mid rail, top plate on all four sides */
    var rails = [[plinthTop + 0.08, 0.09], [1.62, 0.07], [wallTop - 0.08, 0.1]];
    for (var r = 0; r < rails.length; r++) {
      var yy = rails[r][0], t = rails[r][1];
      addBox(b, 0, yy, Z, X + 0.06, t, 0.07, C_OAKB, OAKC, {});
      addBox(b, 0, yy, -Z, X + 0.06, t, 0.07, C_OAKB, OAKC, {});
      addBox(b, X, yy, 0, 0.07, t, Z + 0.06, C_OAKB, OAKC, {});
      addBox(b, -X, yy, 0, 0.07, t, Z + 0.06, C_OAKB, OAKC, {});
    }
    var midY = (plinthTop + wallTop) / 2, midH = (wallTop - plinthTop) / 2;
    /* posts */
    var px = [-X, -1.3, 0.0, 1.3, X];
    for (var i = 0; i < px.length; i++) {
      var w = (i === 0 || i === px.length - 1) ? 0.11 : 0.075;
      addBox(b, px[i], midY, Z, w, midH, 0.075, C_OAKB, OAKC, {});
      addBox(b, px[i], midY, -Z, w, midH, 0.075, C_OAKB, OAKC, {});
    }
    var pz = [-Z, -0.66, 0.66, Z];
    for (var j = 0; j < pz.length; j++) {
      var w2 = (j === 0 || j === pz.length - 1) ? 0.11 : 0.075;
      addBox(b, X, midY, pz[j], 0.075, midH, w2, C_OAKB, OAKC, {});
      addBox(b, -X, midY, pz[j], 0.075, midH, w2, C_OAKB, OAKC, {});
    }
    /* diagonal braces in lower panels (front + sides) */
    function brace(x, y, z, rz, ry, len) {
      addBox(b, x, y, z, 0.055, len / 2, 0.06, C_OAKB, [0.88, 0.78, 0.66], { rot: [0, ry || 0, rz] });
    }
    brace(-1.95, 1.02, Z + 0.02, 0.62, 0, 1.25);
    brace(1.95, 1.02, Z + 0.02, -0.62, 0, 1.25);
    brace(-0.66, 1.02, -Z - 0.02, -0.6, 0, 1.2);
    brace(0.66, 1.02, -Z - 0.02, 0.6, 0, 1.2);
    addBox(b, X + 0.02, 1.02, -1.33, 0.06, 0.62, 0.055, C_OAKB, [0.88, 0.78, 0.66], { rot: [0.62, 0, 0] });
    addBox(b, -X - 0.02, 1.02, 1.33, 0.06, 0.62, 0.055, C_OAKB, [0.88, 0.78, 0.66], { rot: [-0.62, 0, 0] });

    /* timber door, slightly recessed, with stone lintel */
    addBox(b, 0, plinthTop + 0.98, Z - 0.02, 0.52, 0.98, 0.03, C_DARK, [0.35, 0.3, 0.26], {});
    plankDoor(b, 0, plinthTop + 0.02, Z + 0.005, 0.92, 1.86, 0);
    addBox(b, -0.53, plinthTop + 0.98, Z + 0.05, 0.07, 1.02, 0.07, C_OAKB, OAKC, {});
    addBox(b, 0.53, plinthTop + 0.98, Z + 0.05, 0.07, 1.02, 0.07, C_OAKB, OAKC, {});
    addBox(b, 0, plinthTop + 2.02, Z + 0.06, 0.7, 0.09, 0.09, C_OAKB, OAKC, {});

    /* recessed shuttered windows */
    function windowFront(x, z, ry) {
      /* recess */
      var p = xform([0, 0, -0.05], [0, ry, 0], [x, 1.95, z]);
      addBox(b, p[0], p[1], p[2], 0.36, 0.42, 0.04, C_DARK, [0.22, 0.24, 0.28], { rot: [0, ry, 0] });
      /* frame */
      var fr = [[0, 0.46, 0.44, 0.05], [0, -0.46, 0.44, 0.05]];
      for (var q = 0; q < 2; q++) {
        var pp = xform([fr[q][0], fr[q][1], 0.03], [0, ry, 0], [x, 1.95, z]);
        addBox(b, pp[0], pp[1], pp[2], fr[q][2], fr[q][3], 0.04, C_OAKB, OAKC, { rot: [0, ry, 0] });
      }
      for (var s = -1; s <= 1; s += 2) {
        var pp2 = xform([s * 0.4, 0, 0.03], [0, ry, 0], [x, 1.95, z]);
        addBox(b, pp2[0], pp2[1], pp2[2], 0.05, 0.46, 0.04, C_OAKB, OAKC, { rot: [0, ry, 0] });
        /* open shutter swung outward */
        var pp3 = xform([s * 0.62, 0, 0.16], [0, ry + s * 0.95, 0], [x, 1.95, z]);
        addBox(b, pp3[0], pp3[1], pp3[2], 0.2, 0.42, 0.03, C_DOOR, [0.8, 0.72, 0.6], { rot: [0, ry + s * 0.95, 0] });
        var pp4 = xform([s * 0.62, 0.2, 0.19], [0, ry + s * 0.95, 0], [x, 1.95, z]);
        addBox(b, pp4[0], pp4[1], pp4[2], 0.19, 0.035, 0.012, C_TIMBER, [0.45, 0.42, 0.4], { rot: [0, ry + s * 0.95, 0] });
      }
      /* mullion */
      var pm = xform([0, 0, 0.0], [0, ry, 0], [x, 1.95, z]);
      addBox(b, pm[0], pm[1], pm[2], 0.025, 0.42, 0.03, C_OAKB, OAKC, { rot: [0, ry, 0] });
    }
    windowFront(-1.62, Z, 0);
    windowFront(1.62, Z, 0);
    windowFront(0.0, -Z, Math.PI);
    /* side window on +X */
    (function () {
      addBox(b, X + 0.0, 1.95, 0, 0.04, 0.4, 0.34, C_DARK, [0.22, 0.24, 0.28], {});
      addBox(b, X + 0.05, 1.95, 0, 0.03, 0.4, 0.025, C_OAKB, OAKC, {});
      addBox(b, X + 0.05, 2.4, 0, 0.04, 0.05, 0.42, C_OAKB, OAKC, {});
      addBox(b, X + 0.05, 1.5, 0, 0.04, 0.05, 0.42, C_OAKB, OAKC, {});
    })();

    /* steep gabled roof: ridge along X */
    var eaveZ = Z + 0.55, eaveY = wallTop - 0.05, ridgeY = 4.85, RX = X + 0.5;
    var slopeLen = Math.hypot(eaveZ, ridgeY - eaveY);
    var ang = Math.atan2(ridgeY - eaveY, eaveZ);
    for (var side = -1; side <= 1; side += 2) {
      /* roof base slab */
      var mz = side * eaveZ * 0.5, my = (eaveY + ridgeY) * 0.5;
      addBox(b, 0, my - 0.06 * Math.cos(ang), mz + side * 0.06 * Math.sin(ang), RX, 0.07, slopeLen * 0.5, C_THATCH, [0.72, 0.62, 0.46], { rot: [side * ang, 0, 0] });
      /* wood shingle courses */
      var courses = 9;
      for (var c = 0; c < courses; c++) {
        var t0 = c / courses, t1 = (c + 1.25) / courses;
        var tm = (t0 + Math.min(1, t1)) * 0.5;
        var zz = side * eaveZ * (1 - tm);
        var yy = eaveY + (ridgeY - eaveY) * tm;
        var half = slopeLen * (Math.min(1.02, t1) - t0) * 0.5;
        var nx = Math.sin(ang) * 0, lift = 0.08 + c * 0.004;
        var offZ = side * Math.sin(ang) * lift, offY = Math.cos(ang) * lift;
        var nS = 8;
        for (var sgi = 0; sgi < nS; sgi++) {
          var sx0 = -RX + (2 * RX) * (sgi + 0.5) / nS + ((c % 2) ? 0.0 : 0.0);
          var wob = (hsh(sgi, c + side * 3, 5) - 0.5) * 0.05;
          var tone = 0.82 + hsh(sgi, c, side + 7) * 0.3;
          addBox(b, sx0, yy + offY + wob * 0.3, zz + offZ, (RX / nS) * 0.97, 0.035, half, C_THATCH, [tone, tone * 0.92, tone * 0.76], { rot: [side * ang, 0, 0] });
        }
      }
      /* fascia board at eave */
      addBox(b, 0, eaveY - 0.02, side * (eaveZ + 0.02), RX + 0.02, 0.08, 0.05, C_OAKB, OAKC, {});
    }
    /* ridge beam / capping */
    addBox(b, 0, ridgeY + 0.1, 0, RX + 0.04, 0.09, 0.16, C_OAKB, [0.8, 0.7, 0.58], {});
    /* gable ends: plaster triangle with timber framing */
    for (var g = -1; g <= 1; g += 2) {
      var gx = g * (X + 0.0);
      /* triangle via two tris: build manually */
      var tri = [[-Z + 0.02, wallTop - 0.1], [Z - 0.02, wallTop - 0.1], [0, ridgeY - 0.02]];
      for (var face = 0; face < 2; face++) {
        var xx = gx + (face ? -0.0 : 0.0) + g * (face ? 0.0 : 0.06);
        var ids = [];
        for (var k = 0; k < 3; k++) {
          var uv = cellUV(C_PLASTER, k === 1 ? 1 : (k === 2 ? 0.5 : 0), k === 2 ? 1 : 0);
          var ao = k === 2 ? 0.95 : 0.8;
          ids.push(b.vert(xx, tri[k][1], tri[k][0], uv[0], uv[1], PLASTER[0] * ao, PLASTER[1] * ao, PLASTER[2] * ao));
        }
        if ((g > 0) === (face === 0)) b.tri(ids[0], ids[1], ids[2]); else b.tri(ids[0], ids[2], ids[1]);
      }
      /* gable thickness: close the inner face gap by drawing both sides -> already */
      /* bargeboards along gable slopes */
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        var L = Math.hypot(eaveZ, ridgeY - eaveY);
        addBox(b, gx + g * 0.08, (eaveY + ridgeY) / 2 + 0.05, s2 * eaveZ / 2, 0.05, 0.08, L / 2, C_OAKB, OAKC, { rot: [s2 * ang, 0, 0] });
      }
      /* king post + collar */
      addBox(b, gx + g * 0.07, (wallTop + ridgeY) / 2 - 0.05, 0, 0.05, (ridgeY - wallTop) / 2 - 0.05, 0.06, C_OAKB, OAKC, {});
      addBox(b, gx + g * 0.07, wallTop + 0.75, 0, 0.05, 0.06, 1.25, C_OAKB, OAKC, {});
    }
    /* stone chimney rising through the roof near +X gable */
    var chX = X - 0.35;
    addBox(b, chX, (ridgeY + 5.75) / 2 - 0.6, 0, 0.42, (5.75 - ridgeY) / 2 + 0.75, 0.46, C_STONE, STONE, {});
    stoneCourses(b, 'x', 0.47, chX - 0.42, chX + 0.42, ridgeY - 0.9, 5.6, 0.04, 5, C_STONE, STONE, 21, null, null);
    stoneCourses(b, 'x', -0.47, chX - 0.42, chX + 0.42, ridgeY - 0.9, 5.6, 0.04, 5, C_STONE, STONE, 22, null, null);
    stoneCourses(b, 'z', chX + 0.43, -0.46, 0.46, ridgeY - 0.9, 5.6, 0.04, 5, C_STONE, STONE, 23, null, null);
    stoneCourses(b, 'z', chX - 0.43, -0.46, 0.46, ridgeY - 0.9, 5.6, 0.04, 5, C_STONE, STONE, 24, null, null);
    addBox(b, chX, 5.78, 0, 0.54, 0.1, 0.58, C_STONE, [0.82, 0.8, 0.76], {});
    addBox(b, chX, 5.98, 0, 0.2, 0.12, 0.22, C_DARK, [0.3, 0.28, 0.26], {});
    return finishBuf(b, true);
  }


  /* pitched roof of overlapping slate / thatch slabs. ridge along X. */
  function slabRoof(buf, RX, eaveZ, eaveY, ridgeY, courses, nS, cell, tint, thick, hipX) {
    var ang = Math.atan2(ridgeY - eaveY, eaveZ);
    var slopeLen = Math.hypot(eaveZ, ridgeY - eaveY);
    for (var side = -1; side <= 1; side += 2) {
      var mz = side * eaveZ * 0.5, my = (eaveY + ridgeY) * 0.5;
      addBox(buf, 0, my - 0.05 * Math.cos(ang), mz + side * 0.05 * Math.sin(ang), RX, 0.06, slopeLen * 0.5, cell, [tint[0] * 0.6, tint[1] * 0.6, tint[2] * 0.6], { rot: [side * ang, 0, 0] });
      for (var c = 0; c < courses; c++) {
        var t0 = c / courses, t1 = Math.min(1.03, (c + 1.35) / courses);
        var tm = (t0 + t1) * 0.5;
        var zz = side * eaveZ * (1 - tm);
        var yy = eaveY + (ridgeY - eaveY) * tm;
        var half = slopeLen * (t1 - t0) * 0.5;
        var lift = 0.06;
        var offZ = side * Math.sin(ang) * lift, offY = Math.cos(ang) * lift;
        for (var s = 0; s < nS; s++) {
          var sx = -RX + 2 * RX * (s + 0.5) / nS;
          var tone = 0.82 + hsh(s, c + side * 5, 17) * 0.3;
          var tilt = (hsh(s, c, 19) - 0.5) * 0.05;
          addBox(buf, sx, yy + offY, zz + offZ, (RX / nS) * 0.96, thick, half, cell, [tint[0] * tone, tint[1] * tone, tint[2] * tone], { rot: [side * ang + tilt * side, 0, 0] });
        }
      }
    }
  }
  /* ---------------- 2. Snowdonia Mountain Hut with Bed ---------------- */
  function buildSlateHut() {
    var b = new Buf();
    var X = 2.2, Z = 1.75;
    var wallTop = 2.25;
    /* slate foundation buried -0.45 */
    addBox(b, 0, (-0.45 + 0.25) / 2, 0, X + 0.18, 0.35, Z + 0.18, C_SLATE, [0.7, 0.74, 0.8], {});
    /* interior floor */
    addBox(b, 0, 0.2, 0, X - 0.2, 0.06, Z - 0.2, C_STONE, [0.42, 0.41, 0.4], {});
    var doorW = 1.5, archSpring = 1.3, archTop = 1.3 + doorW * 0.5;
    /* walls: back, sides solid slate courses; front with doorway hole */
    function wallCore(cx, cz, hx, hz) { addBox(b, cx, (0.1 + wallTop) / 2, cz, hx, (wallTop - 0.1) / 2, hz, C_SLATE, [0.62, 0.66, 0.72], {}); }
    wallCore(0, -Z + 0.16, X, 0.16);
    wallCore(X - 0.16, 0, 0.16, Z);
    wallCore(-X + 0.16, 0, 0.16, Z);
    /* front wall pieces either side of doorway + above arch */
    var sideW = (X - doorW * 0.5);
    addBox(b, -(doorW * 0.5 + sideW / 2), (0.1 + wallTop) / 2, Z - 0.16, sideW / 2, (wallTop - 0.1) / 2, 0.16, C_SLATE, [0.62, 0.66, 0.72], {});
    addBox(b, (doorW * 0.5 + sideW / 2), (0.1 + wallTop) / 2, Z - 0.16, sideW / 2, (wallTop - 0.1) / 2, 0.16, C_SLATE, [0.62, 0.66, 0.72], {});
    addBox(b, 0, (archTop + 0.12 + wallTop) / 2, Z - 0.16, doorW * 0.5 + 0.02, (wallTop - archTop - 0.12) / 2, 0.16, C_SLATE, [0.62, 0.66, 0.72], {});
    /* slate coursing on outer faces */
    stoneCourses(b, 'x', -Z - 0.02, -X, X, -0.3, wallTop, 0.06, 7, C_SLATE, SLATE, 31, null, -0.05);
    stoneCourses(b, 'z', X + 0.02, -Z, Z, -0.3, wallTop, 0.06, 7, C_SLATE, SLATE, 32, null, -0.05);
    stoneCourses(b, 'z', -X - 0.02, -Z, Z, -0.3, wallTop, 0.06, 7, C_SLATE, SLATE, 33, null, -0.05);
    stoneCourses(b, 'x', Z + 0.02, -X, X, -0.3, wallTop, 0.06, 7, C_SLATE, SLATE, 34, [{ a0: -doorW * 0.5 - 0.12, a1: doorW * 0.5 + 0.12, y0: -1, y1: archTop + 0.2 }], -0.05);
    /* doorway jambs: tall slate slabs */
    for (var s = -1; s <= 1; s += 2) {
      addBox(b, s * (doorW * 0.5 + 0.1), (0.1 + archSpring) / 2, Z + 0.02, 0.1, (archSpring - 0.1) / 2, 0.2, C_SLATE, [0.8, 0.85, 0.92], {});
    }
    /* arch voussoirs */
    var nv = 9, R = doorW * 0.5 + 0.1;
    for (var v = 0; v < nv; v++) {
      var a = Math.PI * (v + 0.5) / nv;
      var vx = Math.cos(a) * R, vy = archSpring + Math.sin(a) * R;
      addBox(b, vx, vy, Z + 0.02, 0.1, (Math.PI * R / nv) * 0.52, 0.21, C_SLATE, [0.84, 0.88, 0.96], { rot: [0, 0, a - Math.PI / 2] });
    }
    /* dark interior back wall tint already; add shadowed inner side faces */
    addBox(b, 0, 1.1, -Z + 0.33, X - 0.32, 0.95, 0.01, C_DARK, [0.55, 0.52, 0.5], {});

    /* stone hearth against back-left inside */
    addBox(b, -1.25, 0.32, -Z + 0.62, 0.55, 0.08, 0.34, C_STONE, [0.7, 0.68, 0.64], {});
    addBox(b, -1.25, 0.75, -Z + 0.4, 0.55, 0.5, 0.1, C_STONE, STONE, {});
    addBox(b, -1.78, 0.7, -Z + 0.62, 0.08, 0.45, 0.32, C_STONE, STONE, {});
    addBox(b, -0.72, 0.7, -Z + 0.62, 0.08, 0.45, 0.32, C_STONE, STONE, {});
    addBox(b, -1.25, 1.18, -Z + 0.6, 0.64, 0.07, 0.38, C_SLATE, [0.8, 0.84, 0.9], {});
    /* ember bed (emissive-looking warm vertex colour, no light) */
    addBox(b, -1.25, 0.42, -Z + 0.62, 0.38, 0.03, 0.22, C_DARK, [2.2, 1.1, 0.45], {});
    for (var lg = 0; lg < 3; lg++) {
      pole(b, -1.55 + lg * 0.08, 0.47, -Z + 0.5 + lg * 0.1, -0.98 + lg * 0.05, 0.5, -Z + 0.78 - lg * 0.08, 0.05, 0.045, C_TIMBER, [0.6, 0.5, 0.42], { sides: 5, steps: 1 });
    }
    /* flue above hearth up inside wall */
    addBox(b, -1.25, 1.75, -Z + 0.42, 0.34, 0.55, 0.12, C_DARK, [0.4, 0.38, 0.36], {});

    /* interior shadow lining on side walls */
    addBox(b, X - 0.33, 1.1, 0, 0.01, 0.95, Z - 0.32, C_DARK, [0.5, 0.48, 0.46], {});
    addBox(b, -X + 0.33, 1.1, 0.2, 0.01, 0.95, Z - 0.5, C_DARK, [0.5, 0.48, 0.46], {});

    /* wooden plank bed along the back wall, head to the right, visible through the arched doorway */
    var bx0 = -0.15, bx1 = 1.9, bz0 = -Z + 0.36, bz1 = -Z + 1.2;
    for (var lx = 0; lx < 2; lx++) for (var lz = 0; lz < 2; lz++) {
      addBox(b, lx ? bx1 - 0.08 : bx0 + 0.08, 0.36, lz ? bz1 - 0.08 : bz0 + 0.08, 0.06, 0.12, 0.06, C_OAKB, OAKC, {});
    }
    addBox(b, bx0 + 0.04, 0.5, (bz0 + bz1) / 2, 0.04, 0.08, (bz1 - bz0) / 2, C_OAKB, OAKC, {});
    addBox(b, bx1 - 0.04, 0.5, (bz0 + bz1) / 2, 0.04, 0.08, (bz1 - bz0) / 2, C_OAKB, OAKC, {});
    var nb = 4;
    for (var p = 0; p < nb; p++) {
      var pz = bz0 + (bz1 - bz0) * (p + 0.5) / nb;
      addBox(b, (bx0 + bx1) / 2, 0.6, pz, (bx1 - bx0) / 2, 0.025, (bz1 - bz0) / nb * 0.46, C_PLANK, PLANK, {});
    }
    /* wool mattress */
    addBox(b, (bx0 + bx1) / 2, 0.7, (bz0 + bz1) / 2, (bx1 - bx0) / 2 - 0.05, 0.08, (bz1 - bz0) / 2 - 0.04, C_WOOL, [0.86, 0.82, 0.72], {});
    /* folded wool blanket laid across the foot (left end) */
    addBox(b, bx0 + 0.42, 0.81, (bz0 + bz1) / 2, 0.34, 0.035, (bz1 - bz0) / 2 - 0.02, C_WOOL, [0.7, 0.74, 0.84], {});
    /* rolled wool blanket on top of the fold */
    var rollX = bx0 + 0.42;
    addTube(b, [[rollX, 0.95, bz0 + 0.06, 0.12], [rollX, 0.97, (bz0 + bz1) / 2, 0.135], [rollX, 0.95, bz1 - 0.06, 0.12]], 10, C_WOOL, [0.6, 0.66, 0.78], { ridges: 6, ridgeAmp: 0.05, salt: 4, vRepeat: 2 });
    /* pillow at head (right) */
    addBox(b, bx1 - 0.3, 0.84, (bz0 + bz1) / 2, 0.2, 0.07, 0.3, C_WOOL, WOOL, {});
    /* headboard at right end + footboard */
    addBox(b, bx1 + 0.02, 0.82, (bz0 + bz1) / 2, 0.035, 0.36, (bz1 - bz0) / 2, C_PLANK, PLANK, {});
    addBox(b, bx0 - 0.02, 0.66, (bz0 + bz1) / 2, 0.035, 0.2, (bz1 - bz0) / 2, C_PLANK, PLANK, {});

    /* pitched slate roof, ridge along X */
    var eaveZ = Z + 0.42, eaveY = wallTop - 0.02, ridgeY = 3.55, RX = X + 0.4;
    slabRoof(b, RX, eaveZ, eaveY, ridgeY, 7, 9, C_SLATE, SLATE, 0.03, 0);
    var ang = Math.atan2(ridgeY - eaveY, eaveZ);
    /* ridge capping slates */
    addBox(b, 0, ridgeY + 0.08, 0, RX + 0.02, 0.05, 0.14, C_SLATE, [0.7, 0.76, 0.86], {});
    /* gable ends slate triangles */
    for (var g = -1; g <= 1; g += 2) {
      var gx = g * X;
      var tri = [[-Z, wallTop - 0.05], [Z, wallTop - 0.05], [0, ridgeY - 0.02]];
      for (var face = 0; face < 2; face++) {
        var xx = gx + g * (face ? 0.0 : 0.05);
        var ids = [];
        for (var k = 0; k < 3; k++) {
          var uv = cellUV(C_SLATE, k === 1 ? 1 : 0.5, k === 2 ? 1 : 0);
          ids.push(b.vert(xx, tri[k][1], tri[k][0], uv[0], uv[1], SLATE[0] * 0.8, SLATE[1] * 0.8, SLATE[2] * 0.8));
        }
        if ((g > 0) === (face === 0)) b.tri(ids[0], ids[1], ids[2]); else b.tri(ids[0], ids[2], ids[1]);
      }
      for (var s3 = -1; s3 <= 1; s3 += 2) {
        var L = Math.hypot(eaveZ, ridgeY - eaveY);
        addBox(b, gx + g * 0.07, (eaveY + ridgeY) / 2 + 0.04, s3 * eaveZ / 2, 0.045, 0.06, L / 2, C_SLATE, [0.72, 0.78, 0.88], { rot: [s3 * ang, 0, 0] });
      }
    }
    /* chimney stack on ridge above hearth */
    addBox(b, -1.25, 3.75, 0, 0.34, 0.55, 0.36, C_SLATE, [0.74, 0.78, 0.86], {});
    stoneCourses(b, 'x', 0.37, -1.59, -0.91, 3.3, 4.25, 0.035, 4, C_SLATE, SLATE, 41, null, null);
    stoneCourses(b, 'x', -0.37, -1.59, -0.91, 3.3, 4.25, 0.035, 4, C_SLATE, SLATE, 42, null, null);
    addBox(b, -1.25, 4.32, 0, 0.42, 0.07, 0.44, C_SLATE, [0.7, 0.74, 0.82], {});
    /* slate doorstep */
    addBox(b, 0, 0.08, Z + 0.42, 0.75, 0.08, 0.26, C_SLATE, [0.78, 0.82, 0.9], { mossBelow: 0.02 });
    return finishBuf(b, true);
  }

  /* ---------------- 3. Juniper Moor Farmer Cottage ---------------- */
  function buildJuniperCottage() {
    var b = new Buf();
    var X = 2.5, Z = 1.7;
    var wallTop = 1.85;
    addBox(b, 0, (-0.45 + 0.2) / 2, 0, X + 0.2, 0.325, Z + 0.2, C_STONE, [0.72, 0.72, 0.66], { mossBelow: 0.1 });
    var doorW = 0.9;
    addBox(b, 0, (0.1 + wallTop) / 2, 0, X - 0.1, (wallTop - 0.1) / 2, Z - 0.1, C_STONE, [0.7, 0.68, 0.62], {});
    stoneCourses(b, 'x', Z + 0.02, -X, X, -0.4, wallTop, 0.08, 6, C_STONE, STONE, 51, [{ a0: -0.55, a1: 0.55, y0: -1, y1: 1.62 }], 0.35);
    stoneCourses(b, 'x', -Z - 0.02, -X, X, -0.4, wallTop, 0.08, 6, C_STONE, STONE, 52, null, 0.4);
    stoneCourses(b, 'z', X + 0.02, -Z, Z, -0.4, wallTop, 0.08, 6, C_STONE, STONE, 53, null, 0.45);
    stoneCourses(b, 'z', -X - 0.02, -Z, Z, -0.4, wallTop, 0.08, 6, C_STONE, STONE, 54, null, 0.45);
    /* moss cushions creeping over wall tops */
    for (var m = 0; m < 10; m++) {
      var mx = -X + 0.3 + hsh(m, 1, 55) * (2 * X - 0.6);
      var mz = (m % 2 ? 1 : -1) * (Z + 0.02);
      addBoulder(b, mx, wallTop - 0.02, mz, 0.28, 0.08, 0.2, C_MOSSG, MOSS, m + 3, { seg: 6, rings: 3, lump: 0.25 });
    }
    /* timber door + lintel */
    addBox(b, 0, 0.85, Z - 0.04, 0.46, 0.75, 0.03, C_DARK, [0.3, 0.26, 0.22], {});
    plankDoor(b, 0, 0.12, Z + 0.0, 0.84, 1.5, 0);
    addBox(b, 0, 1.7, Z + 0.08, 0.66, 0.1, 0.12, C_STONE, [0.84, 0.82, 0.78], {});
    addBox(b, -0.52, 0.88, Z + 0.06, 0.08, 0.78, 0.1, C_STONE, STONE, {});
    addBox(b, 0.52, 0.88, Z + 0.06, 0.08, 0.78, 0.1, C_STONE, STONE, {});
    /* small shuttered window */
    addBox(b, 1.55, 1.1, Z + 0.02, 0.26, 0.28, 0.04, C_DARK, [0.2, 0.2, 0.22], {});
    addBox(b, 1.9, 1.1, Z + 0.08, 0.12, 0.28, 0.025, C_DOOR, [0.72, 0.64, 0.52], { rot: [0, -0.7, 0] });
    addBox(b, -1.55, 1.1, Z + 0.02, 0.26, 0.28, 0.04, C_DARK, [0.2, 0.2, 0.22], {});
    addBox(b, -1.9, 1.1, Z + 0.08, 0.12, 0.28, 0.025, C_DOOR, [0.72, 0.64, 0.52], { rot: [0, 0.7, 0] });

    /* dark heather-thatched hipped roof: ridge along X, hips on both gable ends */
    var eaveX = X + 0.5, eaveZ = Z + 0.55, eaveY = wallTop - 0.1, ridgeY = 3.3;
    var ridgeHalf = eaveX - (eaveZ) * 0.95;
    function roofY(ax, az) {
      /* height of hip roof surface at (ax, az) */
      var tz = 1 - Math.min(1, Math.abs(az) / eaveZ);
      var tx = 1 - Math.min(1, (Math.abs(ax) - ridgeHalf) / (eaveX - ridgeHalf));
      var t = Math.min(tz, Math.max(0, tx));
      return eaveY + (ridgeY - eaveY) * t;
    }
    /* solid thatch shell (top surface) */
    addGrid(b, 28, 20, C_HEATHER, [0.62, 0.52, 0.58], function (u, v) {
      var ax = -eaveX + 2 * eaveX * u, az = -eaveZ + 2 * eaveZ * v;
      return [ax, roofY(ax, az) - 0.02, az, 0.9];
    });
    /* underside / eave thickness band */
    for (var sd = -1; sd <= 1; sd += 2) {
      addBox(b, 0, eaveY - 0.06, sd * eaveZ, eaveX, 0.07, 0.06, C_HEATHER, [0.42, 0.34, 0.36], {});
      addBox(b, sd * eaveX, eaveY - 0.06, 0, 0.06, 0.07, eaveZ, C_HEATHER, [0.42, 0.34, 0.36], {});
    }
    /* layered heather courses on the two long slopes */
    var courses = 6;
    for (var side = -1; side <= 1; side += 2) {
      for (var c = 0; c < courses; c++) {
        var t0 = c / courses, t1 = Math.min(1, (c + 1.3) / courses);
        var zA = side * eaveZ * (1 - t0), zB = side * eaveZ * (1 - t1);
        var yA = eaveY + (ridgeY - eaveY) * t0, yB = eaveY + (ridgeY - eaveY) * t1;
        var xa = eaveX - (eaveX - ridgeHalf) * t0, xb = eaveX - (eaveX - ridgeHalf) * t1;
        var nS = 12;
        for (var q = 0; q < nS; q++) {
          var f0 = q / nS, f1 = (q + 0.96) / nS;
          var x0 = -xa + 2 * xa * f0, x1 = -xa + 2 * xa * f1;
          var x2 = -xb + 2 * xb * f1, x3 = -xb + 2 * xb * f0;
          if (Math.min(Math.abs(x0), Math.abs(x1)) > Math.max(xa, xb) + 0.01) continue;
          var tone = 0.82 + hsh(q, c + side * 3, 91) * 0.32;
          var lift = 0.05;
          var ids = [];
          var pts = [[x0, yA + lift, zA], [x1, yA + lift, zA], [x2, yB + lift, zB], [x3, yB + lift, zB]];
          for (var kk = 0; kk < 4; kk++) {
            var uv = cellUV(C_HEATHER, kk % 2, kk < 2 ? 0 : 1);
            ids.push(b.vert(pts[kk][0], pts[kk][1], pts[kk][2], uv[0], uv[1], HEATHER[0] * tone, HEATHER[1] * tone, HEATHER[2] * tone));
          }
          b.quad(ids[0], ids[1], ids[2], ids[3]);
          /* course butt edge thickness */
          var e0 = b.vert(pts[0][0], pts[0][1] - 0.06, pts[0][2], uv[0], uv[1], 0.4, 0.34, 0.36);
          var e1 = b.vert(pts[1][0], pts[1][1] - 0.06, pts[1][2], uv[0], uv[1], 0.4, 0.34, 0.36);
          b.quad(e0, e1, ids[1], ids[0]);
        }
      }
    }
    /* hip end courses (triangular ends) */
    for (var e = -1; e <= 1; e += 2) {
      for (var c2 = 0; c2 < courses; c2++) {
        var u0 = c2 / courses, u1 = Math.min(1, (c2 + 1.3) / courses);
        var xA = e * (eaveX - (eaveX - ridgeHalf) * u0), xB = e * (eaveX - (eaveX - ridgeHalf) * u1);
        var yA2 = eaveY + (ridgeY - eaveY) * u0, yB2 = eaveY + (ridgeY - eaveY) * u1;
        var zHa = eaveZ * (1 - u0), zHb = eaveZ * (1 - u1);
        var nZ = Math.max(1, Math.round(zHa / 0.42));
        for (var w = 0; w < nZ; w++) {
          var g0 = w / nZ, g1 = (w + 0.95) / nZ;
          var za0 = -zHa + 2 * zHa * g0, za1 = -zHa + 2 * zHa * g1;
          var zb0 = -zHb + 2 * zHb * g0, zb1 = -zHb + 2 * zHb * g1;
          var tone2 = 0.8 + hsh(w, c2 + e * 5, 93) * 0.32;
          var pts2 = [[xA, yA2 + 0.05, za0], [xA, yA2 + 0.05, za1], [xB, yB2 + 0.05, zb1], [xB, yB2 + 0.05, zb0]];
          var ids2 = [];
          for (var k2 = 0; k2 < 4; k2++) {
            var uv2 = cellUV(C_HEATHER, k2 % 2, k2 < 2 ? 0 : 1);
            ids2.push(b.vert(pts2[k2][0], pts2[k2][1], pts2[k2][2], uv2[0], uv2[1], HEATHER[0] * tone2, HEATHER[1] * tone2, HEATHER[2] * tone2));
          }
          b.quad(ids2[0], ids2[1], ids2[2], ids2[3]);
        }
      }
      /* hip ridge rolls */
      for (var hs = -1; hs <= 1; hs += 2) {
        pole(b, e * eaveX, eaveY + 0.04, hs * eaveZ, e * ridgeHalf, ridgeY + 0.12, 0, 0.11, 0.13, C_HEATHER, [0.72, 0.6, 0.66], { sides: 6, steps: 2 });
      }
    }
    /* ridge thatch roll */
    addTube(b, [[-ridgeHalf - 0.05, ridgeY + 0.1, 0, 0.17], [0, ridgeY + 0.14, 0, 0.19], [ridgeHalf + 0.05, ridgeY + 0.1, 0, 0.17]], 8, C_HEATHER, [0.8, 0.68, 0.74], { salt: 2 });
    /* chimney on ridge */
    addBox(b, -0.4, 3.5, 0, 0.32, 0.5, 0.34, C_STONE, STONE, { mossBelow: 3.3 });
    addBox(b, -0.4, 4.03, 0, 0.4, 0.08, 0.42, C_STONE, [0.8, 0.78, 0.74], {});

    /* low curved dry-stone yard wall in front */
    var wallR = 3.9, segs = 16;
    for (var w = 0; w <= segs; w++) {
      var a = -1.15 + 2.3 * w / segs;
      var wx = Math.sin(a) * wallR, wz = Math.cos(a) * wallR - 0.6;
      if (Math.abs(wx) < 0.75) continue; /* gap for gate in front of door */
      var hgt = 0.62 + hsh(w, 2, 61) * 0.12;
      for (var lv = 0; lv < 3; lv++) {
        var yy = -0.1 + lv * 0.24;
        if (yy > hgt) break;
        var cc = (lv === 0 && hsh(w, lv, 62) > 0.4) ? C_MOSSG : C_STONE;
        var tn = cc === C_MOSSG ? MOSS : STONE;
        addBox(b, wx, yy + 0.1, wz, 0.3, 0.11, 0.2, cc, tn, { rot: [0, -a, (hsh(w, lv, 63) - 0.5) * 0.08] });
      }
      if (w % 3 === 0) addBoulder(b, wx, hgt + 0.02, wz, 0.3, 0.1, 0.22, C_MOSSG, MOSS, w, { seg: 6, rings: 3 });
    }
    /* gate posts */
    for (var gp = -1; gp <= 1; gp += 2) {
      var ga = gp * 0.2;
      addBox(b, Math.sin(ga) * wallR, 0.42, Math.cos(ga) * wallR - 0.6, 0.16, 0.62, 0.16, C_STONE, [0.86, 0.84, 0.8], { mossBelow: 0.05 });
    }
    /* stacked peat blocks by the -X gable */
    var peatX = -X - 0.75;
    for (var row = 0; row < 4; row++) {
      var cnt = row === 3 ? 2 : 3;
      for (var q = 0; q < cnt; q++) {
        var pz = -0.7 + q * 0.62 + (row % 2) * 0.1;
        var pxp = peatX + (row % 2) * 0.06;
        addBox(b, pxp, 0.1 + row * 0.24, pz, 0.3, 0.115, 0.29, C_PEAT, [PEAT[0] * (0.85 + hsh(q, row, 71) * 0.25), PEAT[1] * 0.9, PEAT[2] * 0.9], { rot: [0, (hsh(q, row, 72) - 0.5) * 0.2, 0] });
      }
    }
    return finishBuf(b, true);
  }


  /* ---------------- 4. Rare Moorland Cave Mouth ---------------- */
  function buildCaveMouth() {
    var b = new Buf();
    /* moorland hillside rising behind the mouth (mouth faces +Z), buried to -0.5 */
    addBoulder(b, 0, 0.7, -2.9, 3.9, 2.9, 2.3, C_STONE, [0.84, 0.82, 0.78], 5, { seg: 14, rings: 8, lump: 0.16, mossBelow: 1.4, flattenBottom: true });
    addBoulder(b, -2.9, 0.1, -1.9, 1.6, 1.6, 1.5, C_STONE, [0.82, 0.8, 0.76], 8, { seg: 9, rings: 6, lump: 0.2, mossBelow: 0.9 });
    addBoulder(b, 3.0, 0.0, -2.0, 1.6, 1.5, 1.5, C_STONE, [0.86, 0.84, 0.8], 9, { seg: 9, rings: 6, lump: 0.2, mossBelow: 0.9 });
    addBoulder(b, -0.4, 2.9, -3.2, 2.3, 1.0, 1.6, C_MOSSG, [0.7, 0.82, 0.56], 12, { seg: 10, rings: 5, lump: 0.22 });
    addBoulder(b, 1.8, 2.4, -2.6, 1.4, 0.8, 1.2, C_MOSSG, [0.66, 0.8, 0.54], 13, { seg: 8, rings: 4, lump: 0.22 });

    /* rock mass framing the mouth: left and right buttress crags + brow over the arch */
    addBoulder(b, -2.25, 0.6, -0.9, 1.15, 1.75, 1.1, C_STONE, [0.86, 0.84, 0.8], 21, { seg: 8, rings: 6, lump: 0.18, mossBelow: 0.3 });
    addBoulder(b, 2.25, 0.55, -0.9, 1.15, 1.7, 1.1, C_STONE, [0.88, 0.86, 0.82], 22, { seg: 8, rings: 6, lump: 0.18, mossBelow: 0.3 });
    addBoulder(b, 0, 2.75, -1.2, 2.3, 0.85, 1.0, C_STONE, [0.84, 0.82, 0.78], 23, { seg: 10, rings: 5, lump: 0.18, mossBelow: 2.6 });

    /* dark recessed interior throat, tapering back into the hill */
    var spring = 0.7, Rw = 1.3, Rh = 1.55;
    addGrid(b, 14, 6, C_DARK, DARK, function (u, v) {
      var a = Math.PI * u;
      var shrink = 1 - v * 0.5;
      var x = Math.cos(a) * Rw * shrink;
      var y = -0.5 + Math.sin(a) * (spring + Rh + 0.5) * shrink;
      if (u === 0 || u === 1) y = -0.5;
      var depth = -0.35 - v * 3.4;
      var ao = 0.85 - v * 0.72;
      return [x, y, depth, ao];
    }, true);
    /* throat floor */
    addGrid(b, 6, 6, C_DARK, [0.46, 0.44, 0.42], function (u, v) {
      var hw = Rw * (1 - v * 0.5);
      return [-hw + 2 * hw * u, -0.49 + v * 0.1, 0.25 - v * 4.0, 0.75 - v * 0.55];
    });
    /* inner side walls of the throat entrance (dark rock) */
    for (var sd2 = -1; sd2 <= 1; sd2 += 2) {
      addBox(b, sd2 * (Rw + 0.08), (spring - 0.5) / 2, -0.3, 0.08, (spring + 0.5) / 2, 0.55, C_DARK, [0.5, 0.48, 0.46], {});
    }

    /* cavern archway: granite voussoir blocks around the opening */
    var nv = 11, R = Rw + 0.28;
    for (var v2 = 0; v2 < nv; v2++) {
      var a2 = Math.PI * (v2 + 0.5) / nv;
      var vx = Math.cos(a2) * R, vy = spring + Math.sin(a2) * (Rh + 0.25);
      var tone = 0.84 + hsh(v2, 1, 81) * 0.24;
      var mossy = hsh(v2, 2, 82) > 0.72;
      addBox(b, vx, vy, 0.2, 0.22, 0.27, 0.4, mossy ? C_MOSSG : C_STONE, mossy ? MOSS : [tone, tone * 0.98, tone * 0.94], { rot: [0, 0, a2 - Math.PI / 2] });
    }
    /* jamb blocks */
    for (var s = -1; s <= 1; s += 2) {
      for (var jb = 0; jb < 3; jb++) {
        var mossy2 = jb === 0;
        addBox(b, s * (R + 0.02), -0.32 + jb * 0.42, 0.2, 0.27, 0.2, 0.42, mossy2 ? C_MOSSG : C_STONE, mossy2 ? MOSS : STONE, { rot: [0, (hsh(jb, s, 83) - 0.5) * 0.1, 0] });
      }
    }
    /* keystone */
    addBox(b, 0, spring + Rh + 0.42, 0.24, 0.26, 0.36, 0.46, C_STONE, [0.95, 0.93, 0.88], {});
    /* mossy brow slabs above the arch */
    for (var mb = -2; mb <= 2; mb++) {
      addBoulder(b, mb * 0.62, spring + Rh + 0.95 - Math.abs(mb) * 0.12, 0.05, 0.5, 0.2, 0.42, C_MOSSG, MOSS, 30 + mb, { seg: 6, rings: 3, lump: 0.25 });
    }

    /* weathered timber support props: two posts + lintel just inside the mouth */
    for (var p = -1; p <= 1; p += 2) {
      pole(b, p * 1.02, -0.5, -0.75, p * 0.98, 1.62, -0.78, 0.12, 0.1, C_TIMBER, [0.8, 0.72, 0.62], { sides: 7, steps: 3, salt: p + 3, bend: 0.03, bx: p });
    }
    pole(b, -1.25, 1.72, -0.77, 1.25, 1.7, -0.77, 0.12, 0.12, C_TIMBER, [0.76, 0.68, 0.58], { sides: 6, steps: 2, capCell: C_END });
    pole(b, -0.98, 1.1, -0.77, -0.55, 1.66, -0.77, 0.065, 0.06, C_TIMBER, [0.72, 0.64, 0.56], { sides: 5, steps: 1 });
    pole(b, 0.98, 1.1, -0.77, 0.55, 1.66, -0.77, 0.065, 0.06, C_TIMBER, [0.72, 0.64, 0.56], { sides: 5, steps: 1 });

    /* fallen boulders and moss at the foot */
    addBoulder(b, -2.6, -0.2, 0.9, 0.6, 0.38, 0.5, C_STONE, STONE, 15, { mossBelow: 0.05, lichenTop: true });
    addBoulder(b, 2.7, -0.22, 1.0, 0.5, 0.32, 0.45, C_STONE, STONE, 16, { mossBelow: 0.02, lichenTop: true });
    addBoulder(b, 1.9, -0.3, 1.8, 0.35, 0.2, 0.3, C_MOSSG, MOSS, 17, {});
    addBoulder(b, -1.8, -0.32, 1.9, 0.4, 0.18, 0.32, C_MOSSG, MOSS, 18, {});
    /* worn stone threshold slab */
    addBox(b, 0, -0.42, 0.75, 1.25, 0.1, 0.5, C_STONE, [0.78, 0.76, 0.72], { mossBelow: -0.4 });
    return finishBuf(b, true);
  }

  /* ---------------- 5. Jagged Ice Wall Ridge ---------------- */
  function iceSpire(buf, cx, cz, h, r, lean, dir, salt, base) {
    var sides = 6, levels = 6;
    var rings = [];
    for (var l = 0; l <= levels; l++) {
      var t = l / levels;
      var rr = r * Math.pow(1 - t, 0.85) * (1 + 0.12 * Math.sin(t * 9 + salt));
      if (l === levels) rr = 0.02;
      var ox = Math.cos(dir) * lean * t * t, oz = Math.sin(dir) * lean * t * t;
      var ring = [];
      for (var s = 0; s <= sides; s++) {
        var a = (s % sides) / sides * Math.PI * 2 + salt;
        var wob = 1 + 0.18 * Math.sin(a * 2 + salt * 1.7 + l) + 0.08 * hsh(s, l, salt);
        var x = cx + ox + Math.cos(a) * rr * wob;
        var z = cz + oz + Math.sin(a) * rr * wob * 0.8;
        var y = base + (h - base) * t + (l > 0 && l < levels ? (hsh(s, l, salt + 1) - 0.5) * h * 0.05 : 0);
        var facet = 0.78 + 0.3 * (0.5 + 0.5 * Math.cos(a - 0.7));
        var deep = t < 0.25 ? 0.8 + t : 1;
        var cell = (s % 3 === 0 && t < 0.7) ? C_ICEDEEP : C_ICE;
        var uv = cellUV(cell, s / sides, t);
        var blue = cell === C_ICEDEEP ? [0.7, 0.86, 1.05] : ICE;
        ring.push(buf.vert(x, y, z, uv[0], uv[1], blue[0] * facet * deep, blue[1] * facet * deep, blue[2] * facet * deep));
      }
      rings.push(ring);
    }
    for (var l2 = 0; l2 < levels; l2++) for (var s2 = 0; s2 < sides; s2++) {
      buf.quad(rings[l2][s2], rings[l2][s2 + 1], rings[l2 + 1][s2 + 1], rings[l2 + 1][s2]);
    }
  }

  function buildIceRidge() {
    var b = new Buf();
    var base = -0.6;
    /* fractured crevasse slabs at the foot, tilted */
    var slabs = [
      [-3.2, 0.2, 1.5, 0.9, 0.35, 0.25, 0.3],
      [-1.6, 0.6, 1.2, 1.3, 0.3, -0.2, 0.5],
      [0.4, 0.4, 1.6, 1.0, 0.32, 0.15, -0.35],
      [2.3, 0.5, 1.3, 1.2, 0.3, -0.3, 0.25],
      [3.6, 0.1, 1.0, 0.7, 0.28, 0.35, -0.2],
      [-2.4, -1.2, 1.4, 0.8, 0.3, -0.25, 0.2],
      [1.4, -1.3, 1.5, 0.7, 0.3, 0.2, -0.3],
      [-0.4, 1.5, 1.3, 0.6, 0.26, 0.3, 0.15]
    ];
    for (var i = 0; i < slabs.length; i++) {
      var S = slabs[i];
      var cell = i % 2 ? C_ICEDEEP : C_ICE;
      var tn = i % 2 ? [0.72, 0.86, 1.02] : [0.9, 0.96, 1.02];
      addBox(b, S[0], base + S[3] * 0.55, S[1], S[2] * 0.5, S[3] * 0.6, S[4], cell, tn, { rot: [S[5], hsh(i, 1, 91) * 0.6, S[6]] });
    }
    /* spires */
    var spires = [
      [0.0, -0.2, 6.4, 1.15, 0.5, 0.4, 1],
      [-1.5, -0.4, 5.0, 0.95, 0.7, 2.6, 2],
      [1.6, -0.3, 5.4, 1.0, 0.6, 0.9, 3],
      [-3.0, -0.1, 3.6, 0.8, 0.6, 3.4, 4],
      [3.1, -0.2, 4.1, 0.85, 0.7, 0.2, 5],
      [0.8, -1.4, 3.8, 0.75, 0.4, 1.8, 6],
      [-0.9, -1.5, 3.2, 0.7, 0.5, 4.2, 7],
      [2.3, -1.3, 2.8, 0.65, 0.4, 1.1, 8],
      [-2.2, 1.0, 3.0, 0.7, 0.5, 2.2, 9],
      [0.2, 1.1, 2.6, 0.6, 0.3, 0.5, 10]
    ];
    for (var k = 0; k < spires.length; k++) {
      var P = spires[k];
      iceSpire(b, P[0], P[1], P[2], P[3], P[4], P[5], P[6], base);
    }
    /* snow/ice skirt blending into ground */
    for (var m = 0; m < 9; m++) {
      var a = m / 9 * Math.PI * 2;
      addBoulder(b, Math.cos(a) * 3.6, -0.35, Math.sin(a) * 1.9, 0.9, 0.32, 0.6, C_ICE, [0.95, 0.98, 1.02], m + 20, { seg: 6, rings: 3, lump: 0.25, flattenBottom: true });
    }
    return finishBuf(b, true);
  }

  function prototypes() {
    if (protoCache) return protoCache;
    function clampBottom(geo, floor) {
      var a = geo.attributes.position;
      for (var i = 0; i < a.count; i++) if (a.getY(i) < floor) a.setY(i, floor);
      a.needsUpdate = true;
      geo.computeBoundingBox();
      return geo;
    }
    protoCache = {
      oak_house: buildOakHouse(),
      slate_hut: buildSlateHut(),
      juniper_cottage: buildJuniperCottage(),
      cave_mouth: clampBottom(buildCaveMouth(), -0.55),
      ice_ridge: clampBottom(buildIceRidge(), -0.65)
    };
    return protoCache;
  }

  /* ---------------- textures: procedural atlas ---------------- */
  function makeCanvas(sz) {
    var c = WIN.document.createElement('canvas');
    c.width = sz; c.height = sz;
    return c;
  }
  function paintCell(ctx, cell, fn) {
    var col = cell % 4, row = (cell / 4) | 0;
    var x = col * 256, y = row * 256;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, 256, 256);
    ctx.clip();
    fn(ctx, x, y, 256);
    ctx.restore();
  }
  function noiseFill(ctx, x, y, s, base, amp, salt) {
    ctx.fillStyle = base;
    ctx.fillRect(x, y, s, s);
    for (var i = 0; i < 1100; i++) {
      var px = x + hsh(i, salt, 1) * s;
      var py = y + hsh(i, salt, 2) * s;
      var k = (hsh(i, salt, 3) - 0.5) * amp;
      ctx.fillStyle = k > 0 ? 'rgba(255,255,255,' + (k * 0.35) + ')' : 'rgba(0,0,0,' + (-k * 0.4) + ')';
      ctx.fillRect(px, py, 1 + hsh(i, salt, 4) * 3, 1 + hsh(i, salt, 5) * 2);
    }
  }
  function speckles(ctx, x, y, s, n, color, rmin, rmax, salt) {
    for (var i = 0; i < n; i++) {
      ctx.fillStyle = color;
      ctx.beginPath();
      var r = rmin + hsh(i, salt, 3) * (rmax - rmin);
      ctx.ellipse(x + hsh(i, salt, 1) * s, y + hsh(i, salt, 2) * s, r, r * (0.6 + hsh(i, salt, 4) * 0.5), hsh(i, salt, 5) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function streaks(ctx, x, y, s, n, color, salt, vertical) {
    for (var i = 0; i < n; i++) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.8 + hsh(i, salt, 3) * 1.8;
      ctx.beginPath();
      var p = hsh(i, salt, 1) * s;
      if (vertical) {
        ctx.moveTo(x + p, y);
        for (var k = 0; k <= 8; k++) ctx.lineTo(x + p + Math.sin(k * 0.8 + i) * 3, y + (k / 8) * s);
      } else {
        ctx.moveTo(x, y + p);
        for (var k2 = 0; k2 <= 8; k2++) ctx.lineTo(x + (k2 / 8) * s, y + p + Math.sin(k2 * 0.8 + i) * 3);
      }
      ctx.stroke();
    }
  }


  function buildAtlas() {
    if (!WIN.document || !WIN.document.createElement) return null;
    var c = makeCanvas(1024);
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    function courses(ctx, x, y, s, rows, cols, mortar, salt, jitter) {
      ctx.fillStyle = mortar;
      ctx.fillRect(x, y, s, s);
      var rh = s / rows;
      for (var r = 0; r < rows; r++) {
        var off = (r % 2) * 0.5;
        for (var k = -1; k <= cols; k++) {
          var cw = s / cols;
          var x0 = x + (k + off) * cw + 2;
          var y0 = y + r * rh + 2;
          var tone = 0.82 + hsh(k, r, salt) * 0.3;
          ctx.fillStyle = 'rgba(' + Math.round(jitter[0] * tone) + ',' + Math.round(jitter[1] * tone) + ',' + Math.round(jitter[2] * tone) + ',1)';
          ctx.fillRect(x0, y0 + (hsh(k, r, salt + 1) - 0.5) * 2, cw - 4, rh - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.fillRect(x0, y0, cw - 4, 2);
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          ctx.fillRect(x0, y0 + rh - 6, cw - 4, 2);
        }
      }
    }
    paintCell(ctx, C_STONE, function (ctx, x, y, s) {
      courses(ctx, x, y, s, 6, 4, '#4e4b45', 11, [150, 146, 136]);
      speckles(ctx, x, y, s, 120, 'rgba(60,58,52,0.25)', 1, 3, 12);
      speckles(ctx, x, y, s, 30, 'rgba(96,116,64,0.28)', 3, 8, 13);
    });
    paintCell(ctx, C_MOSSG, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#56683a', 0.7, 21);
      speckles(ctx, x, y, s, 60, 'rgba(90,120,52,0.45)', 3, 9, 22);
      speckles(ctx, x, y, s, 30, 'rgba(36,48,26,0.4)', 2, 6, 23);
      speckles(ctx, x, y, s, 18, 'rgba(120,118,104,0.35)', 2, 5, 24);
    });
    paintCell(ctx, C_LICHEN, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#b9bcae', 0.4, 31);
      speckles(ctx, x, y, s, 40, 'rgba(150,160,130,0.45)', 4, 12, 32);
      speckles(ctx, x, y, s, 30, 'rgba(210,212,200,0.5)', 2, 6, 33);
    });
    paintCell(ctx, C_OAKB, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#5e4630', 0.5, 41);
      streaks(ctx, x, y, s, 34, 'rgba(30,20,10,0.42)', 42, true);
      streaks(ctx, x, y, s, 12, 'rgba(140,112,78,0.25)', 43, true);
      /* adze facets */
      for (var i = 0; i < 26; i++) {
        ctx.strokeStyle = 'rgba(24,16,8,0.3)';
        ctx.lineWidth = 1.4;
        var oy = y + hsh(i, 45, 1) * s, ox = x + hsh(i, 45, 2) * s;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + 6, oy + 14 + hsh(i, 45, 3) * 16); ctx.stroke();
      }
    });
    paintCell(ctx, C_PLASTER, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#d9cfb8', 0.35, 51);
      speckles(ctx, x, y, s, 80, 'rgba(160,146,120,0.25)', 1, 4, 52);
      speckles(ctx, x, y, s, 14, 'rgba(110,100,80,0.25)', 3, 9, 53);
      streaks(ctx, x, y, s, 6, 'rgba(120,110,90,0.18)', 54, true);
    });
    paintCell(ctx, C_THATCH, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#8a6c44', 0.4, 61);
      /* wooden shingle rows with staggered butts */
      for (var r = 0; r < 6; r++) {
        var yy = y + r * s / 6;
        for (var k = 0; k < 6; k++) {
          var xx = x + k * s / 6 + (r % 2) * s / 12;
          var tone = 0.85 + hsh(k, r, 62) * 0.3;
          ctx.fillStyle = 'rgba(' + Math.round(138 * tone) + ',' + Math.round(106 * tone) + ',' + Math.round(66 * tone) + ',0.9)';
          ctx.fillRect(xx + 1, yy + 1, s / 6 - 2, s / 6 - 1);
          ctx.fillStyle = 'rgba(30,20,10,0.45)';
          ctx.fillRect(xx, yy, 2, s / 6);
        }
        ctx.fillStyle = 'rgba(20,12,6,0.5)';
        ctx.fillRect(x, yy + s / 6 - 3, s, 3);
      }
      streaks(ctx, x, y, s, 40, 'rgba(50,34,18,0.25)', 63, true);
    });
    paintCell(ctx, C_DOOR, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#6a4e32', 0.4, 71);
      for (var p = 1; p < 5; p++) { ctx.fillStyle = 'rgba(20,12,6,0.6)'; ctx.fillRect(x + p * s / 5, y, 3, s); }
      streaks(ctx, x, y, s, 30, 'rgba(36,24,12,0.35)', 72, true);
      speckles(ctx, x, y, s, 12, 'rgba(40,40,42,0.6)', 2, 3, 73);
    });
    paintCell(ctx, C_SLATE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#56606c', 0.35, 81);
      for (var r2 = 0; r2 < 7; r2++) {
        var yy2 = y + r2 * s / 7;
        for (var k2 = 0; k2 < 5; k2++) {
          var xx2 = x + k2 * s / 5 + (r2 % 2) * s / 10;
          var tone2 = 0.82 + hsh(k2, r2, 82) * 0.32;
          ctx.fillStyle = 'rgba(' + Math.round(86 * tone2) + ',' + Math.round(96 * tone2) + ',' + Math.round(110 * tone2) + ',0.92)';
          ctx.fillRect(xx2 + 1, yy2 + 1, s / 5 - 2, s / 7 + 2);
          ctx.fillStyle = 'rgba(190,205,220,0.18)';
          ctx.fillRect(xx2 + 2, yy2 + 2, s / 5 - 4, 2);
        }
        ctx.fillStyle = 'rgba(14,18,24,0.55)';
        ctx.fillRect(x, yy2 + s / 7 - 1, s, 2);
      }
      streaks(ctx, x, y, s, 18, 'rgba(150,165,180,0.14)', 83, false);
    });
    paintCell(ctx, C_HEATHER, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#4a3a3e', 0.5, 91);
      for (var i2 = 0; i2 < 900; i2++) {
        var px = x + hsh(i2, 92, 1) * s, py = y + hsh(i2, 92, 2) * s;
        var t = hsh(i2, 92, 3);
        ctx.strokeStyle = t > 0.7 ? 'rgba(120,86,104,0.55)' : (t > 0.35 ? 'rgba(78,62,50,0.6)' : 'rgba(30,24,22,0.55)');
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (hsh(i2, 92, 4) - 0.5) * 4, py + 6 + hsh(i2, 92, 5) * 8); ctx.stroke();
      }
      for (var b2 = 0; b2 < 5; b2++) { ctx.fillStyle = 'rgba(16,12,10,0.35)'; ctx.fillRect(x, y + b2 * s / 5 + s / 5 - 3, s, 3); }
    });
    paintCell(ctx, C_PEAT, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#3e2e22', 0.6, 101);
      speckles(ctx, x, y, s, 160, 'rgba(90,66,40,0.4)', 1, 4, 102);
      streaks(ctx, x, y, s, 16, 'rgba(18,12,8,0.45)', 103, false);
      speckles(ctx, x, y, s, 20, 'rgba(70,84,44,0.3)', 2, 6, 104);
    });
    paintCell(ctx, C_WOOL, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#b8b0a0', 0.25, 111);
      /* woven tartan-like check in muted highland tones */
      for (var i3 = 0; i3 < 8; i3++) {
        ctx.fillStyle = i3 % 2 ? 'rgba(70,84,96,0.35)' : 'rgba(96,70,60,0.25)';
        ctx.fillRect(x + i3 * s / 8, y, s / 16, s);
        ctx.fillRect(x, y + i3 * s / 8, s, s / 16);
      }
      for (var w = 0; w < 64; w++) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y + w * 4, s, 1);
        ctx.fillRect(x + w * 4, y, 1, s);
      }
    });
    paintCell(ctx, C_DARK, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#1c1b1a', 0.5, 121);
      speckles(ctx, x, y, s, 40, 'rgba(60,58,54,0.3)', 2, 6, 122);
    });
    paintCell(ctx, C_ICE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#cfe6f2', 0.3, 131);
      streaks(ctx, x, y, s, 20, 'rgba(255,255,255,0.45)', 132, true);
      streaks(ctx, x, y, s, 12, 'rgba(110,160,200,0.35)', 133, true);
      for (var i4 = 0; i4 < 14; i4++) {
        ctx.strokeStyle = 'rgba(90,140,185,0.35)';
        ctx.lineWidth = 1;
        var sx = x + hsh(i4, 134, 1) * s, sy = y + hsh(i4, 134, 2) * s;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 20 + hsh(i4, 134, 3) * 40, sy + 30 + hsh(i4, 134, 4) * 50); ctx.lineTo(sx + 10, sy + 70); ctx.stroke();
      }
    });
    paintCell(ctx, C_ICEDEEP, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#5f9cc4', 0.35, 141);
      streaks(ctx, x, y, s, 18, 'rgba(30,80,130,0.4)', 142, true);
      streaks(ctx, x, y, s, 10, 'rgba(210,240,255,0.35)', 143, true);
    });
    paintCell(ctx, C_PLANK, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#a0805a', 0.35, 151);
      for (var p2 = 1; p2 < 4; p2++) { ctx.fillStyle = 'rgba(40,26,12,0.55)'; ctx.fillRect(x, y + p2 * s / 4, s, 3); }
      streaks(ctx, x, y, s, 26, 'rgba(70,48,26,0.3)', 152, false);
      speckles(ctx, x, y, s, 8, 'rgba(50,34,18,0.5)', 2, 4, 153);
    });
    paintCell(ctx, C_TIMBER, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#4a3e32', 0.6, 161);
      streaks(ctx, x, y, s, 30, 'rgba(20,16,10,0.5)', 162, true);
      speckles(ctx, x, y, s, 24, 'rgba(80,96,56,0.3)', 2, 6, 163);
      streaks(ctx, x, y, s, 8, 'rgba(120,110,96,0.25)', 164, true);
    });
    var tex = new THREE.CanvasTexture(c);
    tex.flipY = false;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }


  function ensureTextures() {
    if (texPack) return texPack;
    var map = null;
    try { map = buildAtlas(); } catch (e) { ERR('tex', e); }
    texPack = { map: map };
    return texPack;
  }

  function makeOpaqueMat() {
    var t = ensureTextures();
    return new THREE.MeshLambertMaterial({
      map: t.map || null,
      vertexColors: true,
      color: 0xffffff,
      side: THREE.DoubleSide
    });
  }

  /* ---------------- placement ---------------- */
  function computeWorldId() {
    var salt = 0;
    try { salt = (typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 0; } catch (_) {}
    var s0 = getBlock(Math.floor(W * 0.5), Math.min(H - 2, 40), Math.floor(D * 0.5));
    var s1 = getBlock(Math.floor(W * 0.25), Math.min(H - 2, 35), Math.floor(D * 0.75));
    return W + 'x' + H + 'x' + D + ':' + salt + ':' + s0 + ':' + s1;
  }

  function clearRoot() {
    if (!root) return;
    for (var i = root.children.length - 1; i >= 0; i--) {
      var m = root.children[i];
      root.remove(m);
      try { if (m.geometry) m.geometry.dispose(); } catch (_) {}
    }
    meshes = [];
    try { if (root.parent) root.parent.remove(root); } catch (_) {}
    root = null;
    STATE.built = 0;
    STATE.drawCalls = 0;
    STATE.instanceCount = 0;
  }

  function ensureRoot() {
    if (!root) {
      root = new THREE.Group();
      root.name = 'glxFirmamentSettlements365';
    }
    if (!root.parent && typeof scene !== 'undefined' && scene) scene.add(root);
    return root;
  }

  var _m = null, _q = null, _p = null, _s = null;
  function compose(x, y, z, ry, sc) {
    if (!_m) { _m = new THREE.Matrix4(); _q = new THREE.Quaternion(); _p = new THREE.Vector3(); _s = new THREE.Vector3(); }
    _p.set(x, y, z);
    _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0);
    _s.set(sc, sc, sc);
    _m.compose(_p, _q, _s);
    return _m;
  }

  function addInstanced(list, geo, mat, name) {
    if (!list.length || !geo) return null;
    var im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    im.frustumCulled = true;
    im.castShadow = false;
    im.receiveShadow = false;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      im.setMatrixAt(i, compose(it.x, it.y, it.z, it.ry, it.sc));
    }
    im.instanceMatrix.needsUpdate = true;
    ensureRoot().add(im);
    meshes.push(im);
    STATE.instanceCount += list.length;
    STATE.drawCalls += 1;
    return im;
  }

  var TYPES = ['oak_house', 'slate_hut', 'juniper_cottage', 'cave_mouth', 'ice_ridge'];
  var RADIUS = { oak_house: 3.6, slate_hut: 3.0, juniper_cottage: 4.4, cave_mouth: 4.0, ice_ridge: 4.6 };

  /* optional region name lookup: Earth Accuracy's firmament biome hook first, then the game's biomeAt */
  function regionName(x, z) {
    try {
      var fb = WIN.__firmamentBiomes365;
      if (fb) {
        var f = fb.regionAt || fb.biomeAt || fb.region;
        if (typeof f === 'function') { var r = f.call(fb, x, z); if (r != null) return String(r.name || r).toLowerCase(); }
      }
    } catch (_) {}
    try {
      if (typeof biomeAt === 'function') { var b = biomeAt(x, z); if (b != null) return String(b).toLowerCase(); }
    } catch (_) {}
    return '';
  }
  var PREFER = {
    oak_house: ['oak'],
    slate_hut: ['snowdon', 'slate', 'high', 'mountain'],
    juniper_cottage: ['juniper', 'moor', 'heather'],
    cave_mouth: ['cave', 'moor'],
    ice_ridge: ['ice', 'ridge', 'high']
  };
  function regionBonus(type, name) {
    if (!name) return 0;
    var list = PREFER[type];
    for (var i = 0; i < list.length; i++) if (name.indexOf(list[i]) >= 0) return 1;
    return 0;
  }

  function buildWorld(worldId) {
    clearRoot();
    if (isOff() || !ready() || !isOverworld()) return;
    var castles = readCastles();
    var others = readOtherSpots();
    var sx = (typeof P !== 'undefined' && P && isFinite(P.x)) ? P.x : W * 0.5;
    var sz = (typeof P !== 'undefined' && P && isFinite(P.z)) ? P.z : D * 0.5;
    if (!STATE.lockedOrigin || STATE.worldKey !== worldId) STATE.lockedOrigin = [Math.floor(sx), Math.floor(sz)];
    sx = STATE.lockedOrigin[0];
    sz = STATE.lockedOrigin[1];
    var sea = getSeaLevel();
    var wsalt = 365;
    try { wsalt = ((typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 365) + 365; } catch (_) {}

    var lists = { oak_house: [], slate_hut: [], juniper_cottage: [], cave_mouth: [], ice_ridge: [] };
    var placed = [];
    var counts = { oak_house: 0, slate_hut: 0, juniper_cottage: 0, cave_mouth: 0, ice_ridge: 0 };
    var minSpawn = Infinity, minCastle = Infinity, minOther = Infinity, minSelf = Infinity;
    var clearBy = {};
    for (var hn = 0; hn < HOOKS.length; hn++) clearBy[HOOKS[hn]] = null;

    function otherClear(x, z, rad) {
      var worst = Infinity;
      for (var i = 0; i < others.length; i++) {
        var o = others[i];
        var margin = Math.hypot(x - o.x, z - o.z) - o.need - rad * 0.5;
        if (margin < worst) worst = margin;
      }
      return worst;
    }
    function selfClear(x, z) {
      var best = Infinity;
      for (var i = 0; i < placed.length; i++) {
        var d = Math.hypot(x - placed[i][0], z - placed[i][1]);
        if (d < best) best = d;
      }
      return best;
    }
    function valid(x, z, margin, rad) {
      if (x < margin || z < margin || x >= W - margin || z >= D - margin) return false;
      if (Math.hypot(x - sx, z - sz) < 24 + rad * 0.5) return false;
      if (castleClearance(castles, x, z) < 18 + rad * 0.5) return false;
      if (otherClear(x, z, rad) < 0) return false;
      if (placed.length && selfClear(x, z) < 14) return false;
      return true;
    }
    function record(type, x, y, z, extra) {
      placed.push([x, z]);
      var rec = { type: type, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), r: RADIUS[type] };
      if (extra) for (var k in extra) rec[k] = extra[k];
      STATE.placements.push(rec);
      STATE.points.push({ type: type, x: rec.x, y: rec.y, z: rec.z, r: RADIUS[type] });
      var ds = Math.hypot(x - sx, z - sz);
      if (ds < minSpawn) minSpawn = ds;
      var dc = castleClearance(castles, x, z);
      if (dc < minCastle) minCastle = dc;
      for (var i = 0; i < others.length; i++) {
        var o = others[i];
        var d = Math.hypot(x - o.x, z - o.z);
        if (d < minOther) minOther = d;
        if (clearBy[o.src] == null || d < clearBy[o.src]) clearBy[o.src] = d;
      }
      if (placed.length > 1) {
        for (var j = 0; j < placed.length - 1; j++) {
          var dself = Math.hypot(x - placed[j][0], z - placed[j][1]);
          if (dself < minSelf) minSelf = dself;
        }
      }
      counts[type] = (counts[type] || 0) + 1;
    }
    STATE.placements = [];
    STATE.points = [];

    function dryFoot(cx, cz, rad, maxDiff) {
      var minT = 9999, maxT = -9999;
      for (var dx = -rad; dx <= rad; dx++) {
        for (var dz = -rad; dz <= rad; dz++) {
          var c = column(cx + dx, cz + dz);
          if (!c || c.water || c.tree) return null;
          if (!isNaturalGround(c.block)) return null;
          if (c.top < minT) minT = c.top;
          if (c.top > maxT) maxT = c.top;
        }
      }
      if (maxT - minT > maxDiff) return null;
      return { minT: minT, maxT: maxT };
    }
    function isStoneTop(bk) {
      try { if (typeof T !== 'undefined' && T) return bk === T.STONE; } catch (_) {}
      return bk === 3;
    }
    function isHeatherTop(bk) {
      try { if (typeof T !== 'undefined' && T) return bk === T.HEATHER || bk === T.PEAT; } catch (_) {}
      return bk === 4 || bk === 7;
    }
    function slopeAround(cx, cz) {
      var c0 = column(cx, cz);
      if (!c0 || c0.water) return null;
      var lo = c0.top, hi = c0.top;
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4;
        var c = column(Math.round(cx + Math.cos(ang) * 6), Math.round(cz + Math.sin(ang) * 6));
        if (!c) continue;
        var t = c.water ? c.bed : c.top;
        if (t < lo) lo = t;
        if (t > hi) hi = t;
      }
      return { top: c0.top, lo: lo, hi: hi, block: c0.block };
    }
    function edgeDist(x, z) { return Math.min(x, z, W - 1 - x, D - 1 - z); }

    var range = Math.min(120, Math.max(40, Math.min(W, D) * 0.42));

    /* generic sampler: two passes, first prefers matching region / terrain, second relaxes */
    function placeType(type, target, footR, maxDiff, salt, preferFn, faceFn) {
      var got = 0;
      for (var pass = 0; pass < 2 && got < target; pass++) {
        for (var i = 0; i < 900 && got < target; i++) {
          var ang = hsh(wsalt + salt, i, 21 + pass) * Math.PI * 2;
          var dist = 30 + hsh(wsalt + salt + 2, i, 22 + pass) * range;
          var x = Math.floor(sx + Math.cos(ang) * dist), z = Math.floor(sz + Math.sin(ang) * dist);
          if (type === 'ice_ridge') {
            /* ice ridges: sample the wider map so outer edges / high ridges are reachable */
            x = Math.floor(6 + hsh(wsalt + salt, i, 51 + pass) * (W - 12));
            z = Math.floor(6 + hsh(wsalt + salt + 1, i, 52 + pass) * (D - 12));
          }
          if (!valid(x + 0.5, z + 0.5, Math.ceil(footR) + 3, RADIUS[type])) continue;
          var fp = dryFoot(x, z, footR, maxDiff);
          if (!fp || fp.minT <= sea + 1) continue;
          var c0 = column(x, z);
          var rn = regionName(x, z);
          if (pass === 0 && !preferFn(c0, fp, x, z, rn)) continue;
          var ry = faceFn ? faceFn(x, z, i) : hsh(i, salt, 23) * Math.PI * 2;
          lists[type].push({ x: x + 0.5, y: fp.minT, z: z + 0.5, ry: ry, sc: 0.95 + hsh(i, salt, 24) * 0.1 });
          record(type, x + 0.5, fp.minT, z + 0.5, { groundTop: fp.minT, region: rn || null });
          got++;
        }
      }
    }

    placeType('oak_house', 2, 3, 1, 3, function (c0, fp, x, z, rn) {
      return regionBonus('oak_house', rn) || (fp.minT <= sea + 12 && !isStoneTop(c0.block));
    });
    placeType('slate_hut', 2, 3, 2, 7, function (c0, fp, x, z, rn) {
      return regionBonus('slate_hut', rn) || isStoneTop(c0.block) || fp.minT >= sea + 12;
    });
    placeType('juniper_cottage', 2, 4, 1, 11, function (c0, fp, x, z, rn) {
      return regionBonus('juniper_cottage', rn) || isHeatherTop(c0.block);
    });
    placeType('cave_mouth', 2, 3, 3, 15, function (c0, fp, x, z, rn) {
      var sl = slopeAround(x, z);
      return !!sl && (sl.hi - sl.lo) >= 2 && (regionBonus('cave_mouth', rn) || isStoneTop(c0.block) || (sl.hi - sl.lo) >= 3);
    }, function (x, z) {
      /* mouth (+Z) faces downhill */
      var best = null, bestT = Infinity;
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4;
        var c = column(Math.round(x + Math.sin(ang) * 6), Math.round(z + Math.cos(ang) * 6));
        if (!c) continue;
        var t = c.water ? c.bed : c.top;
        if (t < bestT) { bestT = t; best = ang; }
      }
      return best == null ? 0 : best;
    });
    placeType('ice_ridge', 2, 4, 3, 19, function (c0, fp, x, z, rn) {
      return regionBonus('ice_ridge', rn) || edgeDist(x, z) < Math.min(W, D) * 0.14 || fp.minT >= sea + 16;
    });

    var P0 = prototypes();
    var mat = makeOpaqueMat();
    STATE.drawCalls = 0;
    STATE.instanceCount = 0;
    for (var t = 0; t < TYPES.length; t++) {
      addInstanced(lists[TYPES[t]], P0[TYPES[t]], mat, 'glxFirmamentSettlements365_' + TYPES[t]);
    }

    STATE.built = 1;
    STATE.worldKey = worldId;
    STATE.counts = counts;
    STATE.hookCounts = others.hookCounts || {};
    STATE.minSpawnDist = isFinite(minSpawn) ? +minSpawn.toFixed(1) : null;
    STATE.minCastleClearance = isFinite(minCastle) ? +minCastle.toFixed(1) : null;
    STATE.minOtherDist = isFinite(minOther) ? +minOther.toFixed(1) : null;
    STATE.minSelfDist = isFinite(minSelf) ? +minSelf.toFixed(1) : null;
    for (var hk in clearBy) if (clearBy[hk] != null) clearBy[hk] = +clearBy[hk].toFixed(1);
    STATE.clearance = clearBy;
    syncUndergroundVisibility();
  }

  function syncUndergroundVisibility() {
    if (!root) return;
    try {
      var underground = (typeof P !== 'undefined' && P && P.y < -12) ||
        !!(WIN.__chunkUnload338 && WIN.__chunkUnload338.active);
      root.visible = !underground && isOverworld() && !isOff();
      STATE.hiddenUnderground = underground ? 1 : 0;
    } catch (_) {}
  }

  var waitOthers = 0;
  function tick() {
    try {
      if (isOff()) {
        STATE.enabled = 0;
        if (root) {
          if (STATE.liveDisabled) { root.visible = false; return; }
          clearRoot();
        }
        return;
      }
      STATE.enabled = 1;
      if (!ready()) return;
      if (!isOverworld()) { if (root) root.visible = false; return; }
      if (!othersReadyOrAbsent()) {
        waitOthers++;
        if (waitOthers < 8) return;
      }
      var wid = computeWorldId();
      var otherNow = readOtherSpots().length;
      if (!STATE.built || STATE.worldKey !== wid || (STATE._otherN || 0) !== otherNow) {
        STATE._otherN = otherNow;
        buildWorld(wid);
      } else {
        if (root && !root.parent && typeof scene !== 'undefined') scene.add(root);
        syncUndergroundVisibility();
      }
    } catch (e) { ERR('tick', e); }
  }

  function stats() {
    var nan = 0, lights = 0, inst = 0, draws = 0, tris = {};
    try {
      if (root) {
        root.traverse(function (o) {
          if (o.isLight) lights++;
          if (o.isMesh || o.isInstancedMesh) {
            draws++;
            if (o.isInstancedMesh) inst++;
            var g = o.geometry;
            if (g && g.attributes && g.attributes.position) {
              var a = g.attributes.position.array;
              for (var i = 0; i < a.length; i++) if (!isFinite(a[i])) nan++;
            }
          }
        });
      }
      var P1 = prototypes();
      for (var k in P1) {
        var gg = P1[k];
        tris[k] = (gg.index ? gg.index.count : gg.attributes.position.count) / 3;
      }
    } catch (_) {}
    return {
      ver: STATE.ver,
      enabled: STATE.enabled,
      built: STATE.built,
      worldKey: STATE.worldKey,
      lockedOrigin: STATE.lockedOrigin ? STATE.lockedOrigin.slice() : null,
      drawCalls: draws,
      instancedMeshes: inst,
      instanceCount: STATE.instanceCount,
      trianglesPerPrototype: tris,
      counts: STATE.counts,
      placements: STATE.placements.slice(),
      points: STATE.points.slice(),
      minSpawnDist: STATE.minSpawnDist,
      minCastleClearance: STATE.minCastleClearance,
      minOtherDist: STATE.minOtherDist,
      minSelfDist: STATE.minSelfDist,
      clearance: STATE.clearance,
      hookCounts: STATE.hookCounts,
      visible: root ? !!root.visible : false,
      lights: lights,
      nan: nan,
      liveDisabled: STATE.liveDisabled,
      hiddenUnderground: STATE.hiddenUnderground,
      err: STATE.err
    };
  }

  var api = {
    stats: stats,
    prototypes: function () { return prototypes(); },
    atlas: function () { return ensureTextures().map; },
    rebuild: function () { STATE.built = 0; STATE.worldKey = ''; STATE.lockedOrigin = null; tick(); return stats(); },
    disable: function () {
      STATE.liveDisabled = 1;
      STATE.enabled = 0;
      if (root) {
        root.visible = false;
        if (root.parent) root.parent.remove(root);
      }
      return stats();
    },
    enable: function () {
      STATE.liveDisabled = 0;
      if (isOff()) { STATE.enabled = 0; return stats(); }
      STATE.enabled = 1;
      if (!STATE.built) tick();
      else {
        if (root && !root.parent && typeof scene !== 'undefined') scene.add(root);
        syncUndergroundVisibility();
      }
      return stats();
    }
  };
  WIN.__firmamentSettlements365 = api;

  if (typeof WIN.setInterval === 'function') {
    WIN.setTimeout(tick, 1100);
    WIN.setInterval(tick, 5000);
  }
})(typeof window !== 'undefined' ? window : this);
