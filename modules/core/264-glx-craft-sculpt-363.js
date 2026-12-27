
/* GLX-CRAFT-SCULPT-363 (Skulpter): Ancient Highland Camp & Shore Craft Pack.
   Hide-and-timber lean-to shelter, carved stone grinding quern, woven hazel weir basket, carved Celtic spiral boundary stone.
   Strictly additive single script before </html>. Original block textures, castles, Clansmen and HD models untouched.
   Budget: 4 InstancedMesh draw calls, 0 dynamic lights, 0 requestAnimationFrame loops.
   Off-switches: ?noCraftSculpt363=1, window.__noCraftSculpt363, localStorage.glen_nocraftsculpt363 === '1',
   plus window.__craftSculpt363.disable() / .enable(). */
(function glxCraftSculpt363(WIN) {
  'use strict';
  if (!WIN) return;

  var STATE = {
    ver: 'craft-sculpt-363-1',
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
    try { if (WIN.__noCraftSculpt363) return true; } catch (_) {}
    try {
      var q = new URLSearchParams(WIN.location.search || '');
      var v = q.get('noCraftSculpt363');
      if (v === '1' || v === 'true' || v === '') return true;
      if (q.has('noCraftSculpt363') && v !== '0' && v !== 'false') return true;
      v = q.get('nocraftsculpt363');
      if (v === '1' || v === 'true') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_nocraftsculpt363') === '1') return true;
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
  var HOOKS = ['__landmarks350', '__dramaticHighlands361', '__livingHighlands360', '__auroraBrochs362', '__worldSculpt350', '__lochSculpt362', '__glensWeirs363'];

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
      __glensWeirs363: ['glx-highland-glens-weirs-363', 'glx-glens-weirs-363']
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

  /* ---------------- geometry buffer ---------------- */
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
  function addBoulder(buf, cx, cy, cz, rx, ry, rz, cell, col, seed, opt) {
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
        var wob = 1 + lump * Math.sin(th * 3 + seed * 1.3) * Math.sin(phi * 2 + seed * 0.7)
          + lump * 0.6 * Math.sin(th * 5 - phi * 3 + seed * 2.1)
          + lump * 0.35 * Math.cos(th * 2 + phi * 4 + seed);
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
        if (opt.lichenTop && upness > 0.45 && hsh(ix * 7 + iy, seed * 3, 9) > 0.55) {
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
     size: [hx, hy, hz]; opt: taperTop, rot, seed, mossTop (fraction of height from top that is mossy), strata */
  function addMegalith(buf, cx, cy, cz, hx, hy, hz, cell, col, opt) {
    opt = opt || {};
    var seed = opt.seed || 1;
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
        var wob = 1 + 0.09 * Math.sin(a * 3 + seed * 1.7 + iy * 0.9) + 0.05 * Math.cos(a * 5 - seed + iy * 1.3);
        var lp = [ex * hx * sc * wob, y + (iy > 0 && iy < levels ? (hsh(s, iy, seed) - 0.5) * hy * 0.08 : 0), ez * hz * sc * wob];
        if (iy === levels && opt.roughTop) lp[1] += (hsh(s, 3, seed) - 0.5) * hy * 0.12;
        var wp = xform(lp, opt.rot, tr);
        var ao = 0.66 + 0.34 * v;
        if (opt.aoBase != null) ao *= opt.aoBase;
        var useCell = cell, cr = col[0], cg = col[1], cb = col[2];
        if (opt.mossFrac && v > 1 - opt.mossFrac && hsh(s, iy, seed + 5) > 0.25) { useCell = C_MOSSG; cr = 0.66; cg = 0.8; cb = 0.52; }
        if (opt.mossBase && v < opt.mossBase) { useCell = C_MOSSG; cr = 0.62; cg = 0.76; cb = 0.5; }
        if (opt.lichen && hsh(s * 3 + 1, iy * 5 + 2, seed) > 0.8) { useCell = C_LICHEN; cr = 1.0; cg = 1.02; cb = 0.95; }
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

  /* Tube along spine. spine items: [x,y,z,r]. opt: sides, ridges, ridgeAmp, seed, cap0, cap1, tint(v, a, y) -> [r,g,b,cell] */
  function addTube(buf, spine, sides, cell, col, opt) {
    opt = opt || {};
    var ridges = opt.ridges || 0, ridgeAmp = opt.ridgeAmp || 0, seed = opt.seed || 1;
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
          ridge += ridgeAmp * Math.sin(a * ridges + seed * 1.7 + i * 0.35);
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
    return addTube(buf, spine, opt.sides || 7, cell, col, { ridges: opt.ridges == null ? 4 : opt.ridges, ridgeAmp: opt.ridgeAmp == null ? 0.06 : opt.ridgeAmp, seed: opt.seed || 1, cap0: opt.cap0, cap1: opt.cap1, tint: opt.tint, vRepeat: opt.vRepeat || 2, capCell: opt.capCell });
  }

  /* rope lashing: several turns around a point, in a plane given by axis */
  function lashing(buf, cx, cy, cz, axis, R, turns, ropeR) {
    var coil = [];
    var steps = Math.round(turns * 12);
    var ax = axis;
    for (var s = 0; s <= steps; s++) {
      var t = s / steps;
      var ang = t * turns * Math.PI * 2;
      var off = (t - 0.5) * turns * ropeR * 1.9;
      var px, py, pz;
      if (ax === 'y') { px = cx + Math.cos(ang) * R; py = cy + off; pz = cz + Math.sin(ang) * R; }
      else if (ax === 'x') { px = cx + off; py = cy + Math.cos(ang) * R; pz = cz + Math.sin(ang) * R; }
      else { px = cx + Math.cos(ang) * R; py = cy + Math.sin(ang) * R; pz = cz + off; }
      coil.push([px, py, pz, ropeR]);
    }
    addTube(buf, coil, 5, C_ROPE, [1.0, 0.94, 0.82], { seed: 3 });
  }

  /* ---------------- 1. Hide-and-Timber Lean-To Shelter ---------------- */
  /* open front faces +Z. Poles buried to -0.35. */
  function buildLeanto() {
    var b = new Buf();
    var bark = [0.92, 0.88, 0.82];
    var pine = [0.78, 0.66, 0.52];
    var hide = [0.96, 0.9, 0.82];
    var XL = -1.55, XR = 1.55;
    var zF = 1.05, yF = 2.25;     /* front ridge ends */
    var zB = -1.2, yB = 0.5;      /* back eave ends */
    function roofY(z) { return yF + (yB - yF) * ((zF - z) / (zF - zB)); }
    var ends = [XL, XR];
    for (var e = 0; e < 2; e++) {
      var x = ends[e];
      /* front tall pole, leaning slightly back, forked top */
      pole(b, x + (e ? 0.04 : -0.04), -0.35, zF + 0.08, x, yF + 0.12, zF - 0.04, 0.105, 0.085, C_BIRCH, bark, { seed: 3 + e, bend: 0.03, bz: 1, sides: 8 });
      /* short fork prong holding the ridge */
      pole(b, x, yF - 0.25, zF - 0.02, x + (e ? 0.06 : -0.06), yF + 0.2, zF + 0.12, 0.05, 0.035, C_BIRCH, bark, { seed: 9 + e, sides: 6 });
      /* rear short pole */
      pole(b, x, -0.35, zB - 0.02, x + (e ? -0.03 : 0.03), yB + 0.1, zB, 0.095, 0.075, C_BARKP, pine, { seed: 5 + e, sides: 7 });
      /* sloping side pole (rafter) from front ridge down to rear top: forms the A-frame side */
      pole(b, x, yF + 0.02, zF, x, yB + 0.02, zB - 0.08, 0.075, 0.065, C_BARKP, pine, { seed: 7 + e, sides: 7 });
      /* diagonal brace */
      pole(b, x, 0.55, zF + 0.02, x, yB + 0.55, zB + 0.55, 0.045, 0.04, C_BIRCH, bark, { seed: 11 + e, sides: 6 });
      /* lashings at the ridge joint and rear joint */
      lashing(b, x, yF - 0.02, zF, 'x', 0.15, 3.2, 0.028);
      lashing(b, x, yB + 0.02, zB, 'x', 0.13, 2.6, 0.026);
    }
    /* ridge pole across the front, lashed on top of the front poles, ends jutting out */
    pole(b, XL - 0.38, yF + 0.1, zF + 0.02, XR + 0.4, yF + 0.13, zF - 0.02, 0.085, 0.075, C_BIRCH, bark, { seed: 4, bend: 0.025, bz: 1, sides: 8 });
    /* rear eave pole */
    pole(b, XL - 0.25, yB + 0.08, zB - 0.02, XR + 0.25, yB + 0.06, zB, 0.065, 0.06, C_BARKP, pine, { seed: 6, sides: 7 });
    /* inner rafters */
    var raf = [-0.78, 0, 0.78];
    for (var r = 0; r < raf.length; r++) {
      var rx = raf[r];
      pole(b, rx, yF + 0.0, zF + 0.02, rx + 0.02, yB - 0.02, zB - 0.12, 0.05, 0.045, C_BARKP, pine, { seed: 13 + r, sides: 6 });
      lashing(b, rx, yF + 0.06, zF, 'z', 0.12, 2.4, 0.022);
    }
    /* hide canopy: panels between rafters, draped over ridge and down past the rear eave, slight sag */
    var xs = [XL - 0.12, -0.78, 0, 0.78, XR + 0.12];
    function canopy(buf, back) {
      var nu = 40, nv = 16;
      addGrid(buf, nu, nv, C_HIDE, hide, function (u, v) {
        var x = (XL - 0.12) + u * ((XR + 0.12) - (XL - 0.12));
        var z = (zF + 0.1) - v * ((zF + 0.1) - (zB - 0.34));
        var y = roofY(Math.max(zB, Math.min(zF, z))) + 0.1;
        if (z > zF) y = yF + 0.1 - (z - zF) * 1.6;
        /* panel sag between rafters */
        var seg = 0;
        for (var s = 0; s < xs.length - 1; s++) if (x >= xs[s] - 1e-6) seg = s;
        var f = (x - xs[seg]) / (xs[seg + 1] - xs[seg]);
        var sag = Math.sin(Math.max(0, Math.min(1, f)) * Math.PI) * 0.07 * Math.sin(v * Math.PI);
        y -= sag;
        /* scalloped lower hem at the back */
        if (v > 0.97) y += 0.03 * Math.sin(u * 40);
        /* over the ridge the hide rolls */
        if (v < 0.06) y += 0.02;
        var ao = 0.78 + 0.22 * (1 - v) ;
        if (back) ao *= 0.62;
        var t = back ? [0.72, 0.64, 0.54] : hide;
        /* darker weathered patches */
        if (!back && hsh(Math.floor(u * 9), Math.floor(v * 5), 77) > 0.78) t = [0.82, 0.72, 0.6];
        return [x, y - (back ? 0.025 : 0), z, ao, C_HIDE, t, 3, 2];
      }, back);
    }
    canopy(b, false);
    canopy(b, true);
    /* side hide flaps hanging from the side rafters, part way down */
    for (var sd = 0; sd < 2; sd++) {
      var sx0 = sd ? XR + 0.1 : XL - 0.1;
      addGrid(b, 10, 6, C_HIDE, hide, function (u, v) {
        var z = (zF - 0.15) - u * ((zF - 0.15) - (zB + 0.1));
        var top = roofY(z) + 0.08;
        var drop = 0.55 + 0.25 * Math.sin(u * Math.PI);
        var y = top - v * drop;
        var x = sx0 + (sd ? 1 : -1) * (0.05 * v + 0.03 * Math.sin(u * 9 + v * 3));
        return [x, y, z, 0.7 + 0.25 * (1 - v), C_HIDE, sd ? [0.9, 0.82, 0.72] : hide, 2, 1];
      }, false);
      addGrid(b, 10, 6, C_HIDE, hide, function (u, v) {
        var z = (zF - 0.15) - u * ((zF - 0.15) - (zB + 0.1));
        var top = roofY(z) + 0.08;
        var drop = 0.55 + 0.25 * Math.sin(u * Math.PI);
        var y = top - v * drop;
        var x = sx0 + (sd ? 1 : -1) * (0.05 * v + 0.03 * Math.sin(u * 9 + v * 3)) - (sd ? 0.02 : -0.02);
        return [x, y, z, 0.55, C_HIDE, [0.66, 0.58, 0.48], 2, 1];
      }, true);
    }
    /* hide hem lashed to rear eave: cord ties */
    for (var t2 = 0; t2 < 5; t2++) {
      var tx = XL + 0.3 + t2 * 0.62;
      addTube(b, [[tx, yB + 0.02, zB - 0.3, 0.018], [tx + 0.02, yB + 0.1, zB - 0.05, 0.018], [tx, yB - 0.08, zB + 0.02, 0.018]], 4, C_ROPE, [0.98, 0.92, 0.8], { seed: t2 });
    }
    /* mossy river stones anchoring the back edge of the hide */
    var stones = [
      [-1.45, -1.62, 0.3], [-0.95, -1.7, 0.26], [-0.42, -1.64, 0.32], [0.12, -1.72, 0.27],
      [0.62, -1.63, 0.31], [1.12, -1.7, 0.25], [1.55, -1.6, 0.28], [-1.75, -1.3, 0.22], [1.8, -1.28, 0.22]
    ];
    for (var st = 0; st < stones.length; st++) {
      var S = stones[st];
      addBoulder(b, S[0], 0.02, S[1], S[2], S[2] * 0.62, S[2] * 0.85, C_GRANITE, [0.8, 0.79, 0.75], 20 + st, {
        seg: 8, rings: 5, lump: 0.2, flattenBottom: true, rot: [0, hsh(st, 1, 5) * 3, 0], mossBelow: 0.1
      });
    }
    /* a couple of stones at the front pole feet */
    addBoulder(b, XL - 0.2, -0.02, zF + 0.22, 0.22, 0.12, 0.18, C_GRANITE, [0.78, 0.77, 0.73], 41, { seg: 7, rings: 4, lump: 0.2, flattenBottom: true, mossBelow: 0.04 });
    addBoulder(b, XR + 0.22, -0.02, zF + 0.18, 0.2, 0.11, 0.17, C_GRANITE, [0.78, 0.77, 0.73], 42, { seg: 7, rings: 4, lump: 0.2, flattenBottom: true, mossBelow: 0.04 });
    /* ground sheet of hides inside, laid flat */
    addGrid(b, 8, 6, C_HIDE, [0.8, 0.72, 0.62], function (u, v) {
      var x = -1.2 + u * 2.4, z = 0.75 - v * 1.6;
      var y = 0.025 + 0.012 * Math.sin(u * 12) * Math.sin(v * 9);
      return [x, y, z, 0.7, C_HIDE, [0.78, 0.68, 0.56], 2, 1.5];
    }, false);
    return finishBuf(b, false);
  }

  /* ---------------- 2. Carved Stone Grinding Quern ---------------- */
  function buildQuern() {
    var b = new Buf();
    var gran = [0.86, 0.85, 0.82];
    var slab = [0.74, 0.74, 0.7];
    /* flat mossy hearth slab */
    addBoulder(b, 0, -0.02, 0, 0.98, 0.1, 0.9, C_GRANITE, slab, 3, { seg: 11, rings: 4, lump: 0.1, flattenBottom: true, mossBelow: 0.0 });
    addBoulder(b, 0.8, -0.04, 0.52, 0.26, 0.06, 0.22, C_GRANITE, slab, 4, { seg: 8, rings: 4, lump: 0.22, flattenBottom: true, mossBelow: 0.06 });
    addBoulder(b, -0.82, -0.03, -0.42, 0.26, 0.07, 0.22, C_GRANITE, slab, 6, { seg: 7, rings: 4, lump: 0.2, flattenBottom: true, mossBelow: 0.02 });
    /* lower stone: thick faceted disc with raised rim, dished grinding face */
    addLathe(b, [
      [0.0, 0.06, 0.55],
      [0.6, 0.06, 0.6],
      [0.64, 0.12, 0.72],
      [0.63, 0.3, 0.84],
      [0.62, 0.4, 0.95],
      [0.6, 0.45, 1.02],
      [0.52, 0.45, 1.0],
      [0.5, 0.4, 0.8],
      [0.3, 0.385, 0.74],
      [0.07, 0.38, 0.66, C_CREVICE, [0.45, 0.44, 0.42]],
      [0.0, 0.34, 0.5, C_CREVICE, [0.35, 0.34, 0.33]]
    ], 18, C_GRANITE, gran, { facet: 0.025, facets: 11 });
    /* upper rotating stone: domed disc with recessed central hopper */
    addLathe(b, [
      [0.0, 0.385, 0.5, C_CREVICE, [0.3, 0.3, 0.29]],
      [0.05, 0.385, 0.5, C_CREVICE, [0.3, 0.3, 0.29]],
      [0.53, 0.39, 0.55],
      [0.56, 0.44, 0.78],
      [0.555, 0.56, 0.9],
      [0.53, 0.62, 1.0],
      [0.46, 0.65, 1.02],
      [0.3, 0.665, 1.0],
      [0.2, 0.65, 0.96],
      [0.17, 0.6, 0.8],
      [0.13, 0.5, 0.62],
      [0.1, 0.47, 0.5, C_CREVICE, [0.5, 0.49, 0.47]],
      [0.0, 0.465, 0.42, C_CREVICE, [0.32, 0.31, 0.3]]
    ], 20, C_GRANITE, gran, { facet: 0.018, facets: 13 });
    /* carved oak turning handle peg set near the rim of the upper stone */
    var hx = 0.36, hz = 0.12;
    pole(b, hx, 0.58, hz, hx + 0.015, 1.08, hz - 0.01, 0.055, 0.045, C_OAK, [0.86, 0.76, 0.62], { seed: 2, sides: 8, ridges: 3, ridgeAmp: 0.05, capCell: C_END });
    return finishBuf(b, false);
  }

  /* ---------------- 3. Woven Hazel Weir Basket ---------------- */
  /* local +X = mouth, pointing toward the shore. Placed at the water surface; stakes driven to -1.55. */
  function buildWickerTrap() {
    var b = new Buf();
    var hazel = [0.92, 0.8, 0.6];
    var willow = [0.8, 0.66, 0.46];
    var stake = [0.74, 0.64, 0.5];
    var xTip = -1.15, xMouth = 0.95;
    var cy = 0.34;
    function axisY(x) { return cy - 0.06 * (x - xTip) / (xMouth - xTip); }
    function rad(x) {
      var t = (x - xTip) / (xMouth - xTip);
      /* slim tail swelling to a belly then narrowing slightly to the mouth rim */
      var r = 0.05 + 0.5 * Math.pow(t, 0.8);
      if (t > 0.82) r -= (t - 0.82) * 0.35;
      return r;
    }
    /* woven body shell (double sided) with darkened gaps */
    function shell(flip) {
      addGrid(b, 26, 22, C_WICKER, hazel, function (u, v) {
        var x = xTip + u * (xMouth - xTip);
        var a = v * Math.PI * 2;
        var r = rad(x) * (1 + 0.025 * Math.sin(a * 11 + u * 20));
        var ao = (0.7 + 0.3 * Math.max(0, Math.sin(a))) * (flip ? 0.55 : 1);
        if (u < 0.08) ao *= 0.8;
        return [x, axisY(x) + Math.sin(a) * r, Math.cos(a) * r, ao, C_WICKER, flip ? [0.6, 0.5, 0.36] : hazel, 3, 4];
      }, flip);
    }
    shell(false);
    shell(true);
    /* lengthwise willow ribs */
    var ribs = 11;
    for (var i = 0; i < ribs; i++) {
      var a0 = (i / ribs) * Math.PI * 2 + 0.1;
      var spine = [];
      for (var k = 0; k <= 12; k++) {
        var x = xTip - 0.02 + (k / 12) * (xMouth - xTip + 0.08);
        var xx = Math.min(x, xMouth + 0.06);
        var r = rad(Math.max(xx, xTip)) + 0.018;
        spine.push([xx, axisY(xx) + Math.sin(a0) * r, Math.cos(a0) * r, 0.022 * (0.6 + 0.4 * Math.min(1, k / 3))]);
      }
      addTube(b, spine, 4, C_WILLOW, willow, { seed: i, ridges: 2, ridgeAmp: 0.08 });
    }
    /* crisscross weaving bands: hoops plus two opposing helices */
    var hoops = [0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 0.97];
    for (var h = 0; h < hoops.length; h++) {
      var xh = xTip + hoops[h] * (xMouth - xTip);
      var rh = rad(xh) + 0.03;
      var ring = [];
      for (var s = 0; s <= 28; s++) {
        var a1 = (s / 28) * Math.PI * 2;
        var wob = 1 + 0.02 * Math.sin(a1 * ribs);
        ring.push([xh + 0.012 * Math.sin(a1 * ribs), axisY(xh) + Math.sin(a1) * rh * wob, Math.cos(a1) * rh * wob, 0.02]);
      }
      addTube(b, ring, 4, C_WICKER, [0.98, 0.86, 0.64], { seed: h, cap0: false, cap1: false });
    }
    for (var dir = -1; dir <= 1; dir += 2) {
      for (var st = 0; st < 3; st++) {
        var hel = [];
        for (var q = 0; q <= 40; q++) {
          var t = q / 40;
          var x2 = xTip + 0.08 + t * (xMouth - xTip - 0.1);
          var a2 = dir * t * Math.PI * 3.2 + st * Math.PI * 2 / 3;
          var r2 = rad(x2) + 0.04;
          hel.push([x2, axisY(x2) + Math.sin(a2) * r2, Math.cos(a2) * r2, 0.014]);
        }
        addTube(b, hel, 4, C_WILLOW, [0.86, 0.72, 0.5], { seed: st + dir, cap0: false, cap1: false });
      }
    }
    /* mouth rim ring */
    var rm = rad(xMouth) + 0.035;
    var rim = [];
    for (var s2 = 0; s2 <= 30; s2++) {
      var a3 = (s2 / 30) * Math.PI * 2;
      rim.push([xMouth + 0.02, axisY(xMouth) + Math.sin(a3) * rm, Math.cos(a3) * rm, 0.035]);
    }
    addTube(b, rim, 5, C_WILLOW, [0.84, 0.7, 0.48], { seed: 2, cap0: false, cap1: false });
    /* inward funnel throat: open cone narrowing into the basket */
    addGrid(b, 6, 22, C_WICKER, [0.7, 0.58, 0.4], function (u, v) {
      var x = xMouth - 0.02 - u * 0.62;
      var a = v * Math.PI * 2;
      var r = (rm - 0.05) * (1 - u) + 0.15 * u;
      return [x, axisY(x) + Math.sin(a) * r, Math.cos(a) * r, 0.5 + 0.3 * u, C_WICKER, [0.72, 0.6, 0.42], 2, 3];
    }, false);
    addGrid(b, 6, 22, C_WICKER, [0.7, 0.58, 0.4], function (u, v) {
      var x = xMouth - 0.02 - u * 0.62;
      var a = v * Math.PI * 2;
      var r = (rm - 0.05) * (1 - u) + 0.15 * u;
      return [x, axisY(x) + Math.sin(a) * r, Math.cos(a) * r, 0.75, C_WICKER, [0.86, 0.74, 0.54], 2, 3];
    }, true);
    var rt = 0.16;
    var throat = [];
    for (var s3 = 0; s3 <= 20; s3++) {
      var a4 = (s3 / 20) * Math.PI * 2;
      throat.push([xMouth - 0.64, axisY(xMouth - 0.64) + Math.sin(a4) * rt, Math.cos(a4) * rt, 0.022]);
    }
    addTube(b, throat, 4, C_WILLOW, willow, { seed: 4, cap0: false, cap1: false });
    /* tail binding */
    addTube(b, [[xTip - 0.06, axisY(xTip), 0, 0.07], [xTip + 0.08, axisY(xTip), 0, 0.075]], 6, C_ROPE, [0.95, 0.88, 0.72], { seed: 1 });

    /* two rough-split timber anchoring stakes driven into the bed, leaning gently toward the shore */
    var stakes = [
      { x: 0.62, z: 0.5, lean: 0.16 },
      { x: -0.35, z: -0.36, lean: 0.12 }
    ];
    for (var p = 0; p < stakes.length; p++) {
      var S = stakes[p];
      var top = 0.62 - p * 0.12;
      pole(b, S.x - S.lean * 1.6, -1.55, S.z, S.x + S.lean * 0.6, top, S.z, 0.075, 0.06, C_OAK, stake, { seed: 6 + p, sides: 6, ridges: 3, ridgeAmp: 0.12, cap1: false });
      /* split jagged crown */
      for (var q2 = 0; q2 < 3; q2++) {
        var ox = (q2 - 1) * 0.035;
        pole(b, S.x + S.lean * 0.6 + ox, top - 0.04, S.z + (q2 % 2) * 0.03, S.x + S.lean * 0.65 + ox * 1.4, top + 0.08 + hsh(q2, p, 3) * 0.12, S.z + (q2 % 2) * 0.035, 0.028, 0.012, C_END, [0.86, 0.76, 0.6], { seed: q2, sides: 4 });
      }
      /* cord lashing stake to basket */
      var by = axisY(S.x);
      addTube(b, [[S.x + S.lean * 0.3, 0.3, S.z, 0.02], [S.x, by + 0.05, S.z * 0.8, 0.02], [S.x - 0.05, by - 0.1, S.z * 0.72, 0.02]], 4, C_ROPE, [0.98, 0.92, 0.8], { seed: p });
      lashing(b, S.x + S.lean * 0.35, 0.32, S.z, 'y', 0.085, 2.5, 0.018);
    }
    return finishBuf(b, false);
  }

  /* ---------------- 4. Carved Celtic Spiral Boundary Stone ---------------- */
  function buildSpiralStone() {
    var b = new Buf();
    var gran = [0.84, 0.83, 0.8];
    var hx = 0.5, hz = 0.27;
    var y0 = -0.6, y1 = 2.55;
    var levels = 12, sides = 4;
    /* outline in plan: rounded rectangle via superellipse, front face +Z flattened for the carved panel */
    function outline(a, v, seedOff) {
      var ca = Math.cos(a), sa = Math.sin(a);
      var k = 0.55;
      var ex = Math.sign(ca) * Math.pow(Math.abs(ca), k);
      var ez = Math.sign(sa) * Math.pow(Math.abs(sa), k);
      return [ex, ez];
    }
    /* Build as a loft with many angular samples; front face (|a near pi/2|) flattened */
    var N = 40;
    var rings = [];
    for (var iy = 0; iy <= levels; iy++) {
      var v = iy / levels;
      var y = y0 + (y1 - y0) * v;
      var taper = 1 - 0.16 * v + 0.03 * Math.sin(v * Math.PI);
      var ring = [];
      for (var s = 0; s <= N; s++) {
        var a = ((s % N) / N) * Math.PI * 2;
        var o = outline(a);
        var wob = 1 + 0.05 * Math.sin(a * 3 + iy * 0.8) + 0.03 * Math.cos(a * 7 - iy * 1.1);
        var x = o[0] * hx * taper * wob;
        var z = o[1] * hz * taper * wob;
        /* flatten the front face for carving */
        if (z > 0 && Math.abs(o[1]) > 0.92) z = hz * taper * 0.98;
        var yy = y;
        if (iy === levels) yy += Math.sin(a * 2 + 0.6) * 0.05 + Math.sin(a * 3) * 0.025 - 0.02;
        var ao = 0.62 + 0.38 * Math.min(1, v * 1.6);
        var cr = gran[0], cg = gran[1], cb = gran[2];
        var cell = C_GRANITE;
        /* lichen kept on the granite cell (tint only) so neighbouring vertices never blend UVs across atlas cells */
        if (hsh(s * 3 + 1, iy * 5 + 2, 4) > 0.86) { cr = 1.0; cg = 1.01; cb = 0.94; }
        /* organic moss staining creeping up from the foot: soft noise-thresholded blend, fading with height */
        var mossN = 0.5 + 0.3 * Math.sin(a * 3 + 1.2) * Math.cos(v * 9 + a) + 0.2 * Math.sin(a * 7 - v * 14);
        var mossH = 0.2 - v * 0.55;
        if (v < 0.36 && mossN < mossH + 0.42 && iy > 0) {
          var mt = Math.min(1, (mossH + 0.42 - mossN) * 3) * Math.min(1, (0.36 - v) / 0.12);
          cr = cr * (1 - mt) + 0.6 * mt; cg = cg * (1 - mt) + 0.72 * mt; cb = cb * (1 - mt) + 0.46 * mt;
        }
        var uv = cellUV(cell, s / N * 2, v * 2);
        ring.push(b.vert(x, yy, z, uv[0], uv[1], cr * ao, cg * ao, cb * ao));
      }
      rings.push(ring);
    }
    for (var i2 = 0; i2 < levels; i2++) {
      for (var s2 = 0; s2 < N; s2++) b.quadR(rings[i2][s2], rings[i2][s2 + 1], rings[i2 + 1][s2 + 1], rings[i2 + 1][s2]);
    }
    /* top cap */
    var tc = b.vert(0, y1 + 0.0, 0, cellUV(C_GRANITE, 0.5, 0.5)[0], cellUV(C_GRANITE, 0.5, 0.5)[1], gran[0], gran[1], gran[2]);
    for (var s3 = 0; s3 < N; s3++) b.tri(tc, rings[levels][s3], rings[levels][s3 + 1]);
    var bc = b.vert(0, y0, 0, 0.5, 0.5, 0.3, 0.3, 0.3);
    for (var s4 = 0; s4 < N; s4++) b.tri(bc, rings[0][s4 + 1], rings[0][s4]);

    var frontZ = hz * 0.98;
    /* recessed carved panel: a darker inset plate sitting just proud? Recess reads by a raised border frame around a darker field */
    var panelY0 = 0.55, panelY1 = 2.15, panelHX = 0.36;
    function faceZ(y) {
      var v = (y - y0) / (y1 - y0);
      var taper = 1 - 0.16 * v + 0.03 * Math.sin(v * Math.PI);
      return hz * taper * 0.98;
    }
    /* darker recessed field */
    addGrid(b, 6, 10, C_GRANITE, [0.7, 0.69, 0.66], function (u, v) {
      var x = -panelHX + u * panelHX * 2;
      var y = panelY0 + v * (panelY1 - panelY0);
      var edge = Math.min(u, 1 - u, v, 1 - v);
      var shade = 0.8 + 0.2 * Math.min(1, edge / 0.12);
      return [x, y, faceZ(y) + 0.006, shade, C_GRANITE, [0.7, 0.69, 0.66], 1, 2];
    }, false);
    /* raised border frame: four rounded ridges */
    var fr = 0.035;
    function frameBar(x0, y0b, x1, y1b) {
      var spine = [];
      for (var k = 0; k <= 8; k++) {
        var t = k / 8;
        var x = x0 + (x1 - x0) * t, y = y0b + (y1b - y0b) * t;
        spine.push([x, y, faceZ(y) + 0.02, fr]);
      }
      addTube(b, spine, 6, C_GRANITE, [0.95, 0.94, 0.9], { seed: 2, ridges: 2, ridgeAmp: 0.05 });
    }
    var bx = panelHX + 0.04;
    frameBar(-bx, panelY0 - 0.04, bx, panelY0 - 0.04);
    frameBar(-bx, panelY1 + 0.04, bx, panelY1 + 0.04);
    frameBar(-bx, panelY0 - 0.04, -bx, panelY1 + 0.04);
    frameBar(bx, panelY0 - 0.04, bx, panelY1 + 0.04);

    /* triple spiral (triskelion): three spiral arms from a shared centre */
    var cyS = 1.36, cz0;
    function relief(spinePts, r) {
      var spine = [];
      for (var k = 0; k < spinePts.length; k++) {
        var x = spinePts[k][0], y = spinePts[k][1];
        spine.push([x, y, faceZ(y) + 0.012 + r * 0.55, r * (spinePts[k][2] == null ? 1 : spinePts[k][2])]);
      }
      addTube(b, spine, 6, C_GRANITE, [1.02, 1.0, 0.96], { seed: 5, ridges: 0 });
    }
    for (var arm = 0; arm < 3; arm++) {
      var base = arm * Math.PI * 2 / 3 - Math.PI / 2;
      var pts = [];
      var steps = 34;
      for (var q = 0; q <= steps; q++) {
        var t = q / steps;
        /* start near centre, curl outward then spiral in: classic triple spiral */
        var ang = base + t * Math.PI * 2.35;
        var rad = 0.035 + 0.2 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) ;
        if (t > 0.55) rad = 0.2 * (1 - (t - 0.55) * 0.55) + 0.035;
        /* position of spiral centre offset from middle */
        var ox = Math.cos(base) * 0.15, oy = Math.sin(base) * 0.15;
        var x = ox + Math.cos(ang) * rad * 0.9;
        var y = cyS + oy + Math.sin(ang) * rad * 0.9;
        pts.push([x, y, 0.75 + 0.25 * (1 - t)]);
      }
      relief(pts, 0.03);
    }
    /* central joining knot ring */
    var knot = [];
    for (var s5 = 0; s5 <= 18; s5++) {
      var a5 = (s5 / 18) * Math.PI * 2;
      knot.push([Math.cos(a5) * 0.06, cyS + Math.sin(a5) * 0.06]);
    }
    relief(knot, 0.024);
    /* lower knotwork band: interlaced loops */
    for (var lp = 0; lp < 3; lp++) {
      var lx = -0.2 + lp * 0.2;
      var loop = [];
      for (var s6 = 0; s6 <= 20; s6++) {
        var a6 = (s6 / 20) * Math.PI * 2;
        loop.push([lx + Math.cos(a6) * 0.085, 0.8 + Math.sin(a6) * 0.12]);
      }
      relief(loop, 0.02);
    }
    /* organic moss at the foot: small irregular clumps blended around the base, flattened */
    var moss = [
      [0.0, 0.02, 0.3, 0.3, 0.07], [0.4, 0.02, 0.2, 0.22, 0.07], [-0.42, 0.02, 0.2, 0.22, 0.06],
      [0.22, 0.02, -0.3, 0.26, 0.06], [-0.24, 0.02, -0.3, 0.24, 0.06], [0.52, 0.01, -0.05, 0.16, 0.05],
      [-0.54, 0.01, -0.06, 0.16, 0.05], [0.12, 0.02, 0.32, 0.18, 0.06]
    ];
    for (var m = 0; m < moss.length; m++) {
      var M = moss[m];
      addBoulder(b, M[0], M[1], M[2], M[3], M[4], M[3] * 0.75, C_MOSSG, [0.66, 0.74, 0.52], 30 + m, {
        seg: 9, rings: 4, lump: 0.2, flattenBottom: true, rot: [0, hsh(m, 2, 6) * 3, 0]
      });
    }
    /* small footing stones */
    addBoulder(b, 0.55, -0.05, 0.28, 0.2, 0.1, 0.16, C_GRANITE, [0.76, 0.75, 0.72], 51, { seg: 7, rings: 4, lump: 0.22, flattenBottom: true, mossBelow: 0.02 });
    addBoulder(b, -0.5, -0.05, -0.26, 0.22, 0.11, 0.17, C_GRANITE, [0.76, 0.75, 0.72], 52, { seg: 7, rings: 4, lump: 0.22, flattenBottom: true, mossBelow: 0.02 });
    return finishBuf(b, false);
  }

  function prototypes() {
    if (protoCache) return protoCache;
    protoCache = {
      leanto: buildLeanto(),
      quern: buildQuern(),
      wicker_trap: buildWickerTrap(),
      spiral_stone: buildSpiralStone()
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
  function noiseFill(ctx, x, y, s, base, amp, seed) {
    ctx.fillStyle = base;
    ctx.fillRect(x, y, s, s);
    for (var i = 0; i < 1100; i++) {
      var px = x + hsh(i, seed, 1) * s;
      var py = y + hsh(i, seed, 2) * s;
      var k = (hsh(i, seed, 3) - 0.5) * amp;
      ctx.fillStyle = k > 0 ? 'rgba(255,255,255,' + (k * 0.35) + ')' : 'rgba(0,0,0,' + (-k * 0.4) + ')';
      ctx.fillRect(px, py, 1 + hsh(i, seed, 4) * 3, 1 + hsh(i, seed, 5) * 2);
    }
  }
  function speckles(ctx, x, y, s, n, color, rmin, rmax, seed) {
    for (var i = 0; i < n; i++) {
      ctx.fillStyle = color;
      ctx.beginPath();
      var r = rmin + hsh(i, seed, 3) * (rmax - rmin);
      ctx.ellipse(x + hsh(i, seed, 1) * s, y + hsh(i, seed, 2) * s, r, r * (0.6 + hsh(i, seed, 4) * 0.5), hsh(i, seed, 5) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function streaks(ctx, x, y, s, n, color, seed, vertical) {
    for (var i = 0; i < n; i++) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.8 + hsh(i, seed, 3) * 1.8;
      ctx.beginPath();
      var p = hsh(i, seed, 1) * s;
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
    paintCell(ctx, C_GRANITE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#76736b', 0.7, 11);
      speckles(ctx, x, y, s, 70, 'rgba(50,48,44,0.35)', 1.5, 4, 12);
      speckles(ctx, x, y, s, 40, 'rgba(190,188,178,0.3)', 1, 3, 13);
      streaks(ctx, x, y, s, 10, 'rgba(40,38,34,0.25)', 14, false);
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
    paintCell(ctx, C_OAK, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#6e563c', 0.5, 41);
      streaks(ctx, x, y, s, 34, 'rgba(40,28,16,0.38)', 42, true);
      streaks(ctx, x, y, s, 12, 'rgba(150,124,90,0.25)', 43, true);
      speckles(ctx, x, y, s, 10, 'rgba(30,22,14,0.45)', 2, 5, 44);
    });
    paintCell(ctx, C_END, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#a98a60', 0.35, 51);
      ctx.strokeStyle = 'rgba(80,56,30,0.45)';
      for (var i = 1; i < 9; i++) { ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, i * 13, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(40,28,16,0.5)';
      ctx.beginPath(); ctx.moveTo(x + s * 0.5, y); ctx.lineTo(x + s * 0.46, y + s); ctx.stroke();
    });
    paintCell(ctx, C_ROPE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#b3975f', 0.4, 61);
      ctx.strokeStyle = 'rgba(80,60,30,0.5)';
      ctx.lineWidth = 2;
      for (var i = 0; i < 22; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * 12); ctx.lineTo(x + s, y + i * 12 + 9); ctx.stroke(); }
    });
    paintCell(ctx, C_ALGAE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#3f5a34', 0.6, 71);
      speckles(ctx, x, y, s, 50, 'rgba(70,100,48,0.5)', 3, 8, 72);
      speckles(ctx, x, y, s, 25, 'rgba(24,36,20,0.45)', 2, 5, 73);
      streaks(ctx, x, y, s, 14, 'rgba(30,24,16,0.3)', 74, true);
    });
    paintCell(ctx, C_ADZE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#9a7a52', 0.4, 81);
      /* hand-adzed scallop marks */
      for (var r = 0; r < 8; r++) {
        for (var c2 = 0; c2 < 6; c2++) {
          var ox = x + c2 * 44 + (r % 2) * 20, oy = y + r * 32;
          ctx.strokeStyle = 'rgba(70,48,26,0.35)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(ox + 20, oy + 8, 20, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        }
      }
      streaks(ctx, x, y, s, 10, 'rgba(60,40,22,0.25)', 82, false);
    });
    paintCell(ctx, C_BARK, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#4a3a2a', 0.6, 91);
      streaks(ctx, x, y, s, 26, 'rgba(22,16,10,0.5)', 92, false);
      speckles(ctx, x, y, s, 20, 'rgba(90,80,60,0.35)', 2, 5, 93);
    });
    paintCell(ctx, C_CREVICE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#2e2e2b', 0.4, 101);
    });
    paintCell(ctx, C_WET, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#3c342a', 0.5, 111);
      streaks(ctx, x, y, s, 24, 'rgba(18,14,10,0.45)', 112, true);
    });
    paintCell(ctx, C_PADDLE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#a5845a', 0.35, 121);
      streaks(ctx, x, y, s, 22, 'rgba(70,48,26,0.3)', 122, false);
    });
    paintCell(ctx, C_HIDE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#8a6a48', 0.45, 141);
      speckles(ctx, x, y, s, 40, 'rgba(60,40,24,0.28)', 4, 14, 142);
      speckles(ctx, x, y, s, 26, 'rgba(170,140,100,0.25)', 3, 10, 143);
      /* fine hide streaks pores and stretched creases */
      speckles(ctx, x, y, s, 220, 'rgba(50,32,18,0.22)', 0.8, 1.8, 144);
      streaks(ctx, x, y, s, 9, 'rgba(58,38,22,0.28)', 145, false);
      streaks(ctx, x, y, s, 6, 'rgba(190,160,120,0.18)', 146, true);
    });
    paintCell(ctx, C_WICKER, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#9a7a4e', 0.35, 151);
      /* over-under woven bands */
      for (var wy = 0; wy < 8; wy++) {
        for (var wx = 0; wx < 8; wx++) {
          var horiz = (wx + wy) % 2 === 0;
          var ox = x + wx * 32, oy = y + wy * 32;
          ctx.fillStyle = horiz ? 'rgba(176,146,96,0.55)' : 'rgba(120,90,52,0.5)';
          if (horiz) ctx.fillRect(ox + 1, oy + 6, 30, 20);
          else ctx.fillRect(ox + 6, oy + 1, 20, 30);
          ctx.fillStyle = 'rgba(50,34,18,0.35)';
          if (horiz) ctx.fillRect(ox, oy + 26, 32, 3);
          else ctx.fillRect(ox + 26, oy, 3, 32);
        }
      }
    });
    paintCell(ctx, C_BIRCH, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#d8d2c4', 0.25, 161);
      /* dark horizontal birch lenticels and scars */
      for (var bi = 0; bi < 34; bi++) {
        var by = y + hsh(bi, 162, 1) * s;
        var bx = x + hsh(bi, 162, 2) * s;
        var bl = 10 + hsh(bi, 162, 3) * 40;
        ctx.fillStyle = 'rgba(40,34,28,' + (0.45 + hsh(bi, 162, 4) * 0.35) + ')';
        ctx.fillRect(bx, by, bl, 1.5 + hsh(bi, 162, 5) * 3);
      }
      speckles(ctx, x, y, s, 16, 'rgba(120,110,96,0.3)', 3, 8, 163);
    });
    paintCell(ctx, C_WILLOW, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#8c7048', 0.4, 171);
      streaks(ctx, x, y, s, 30, 'rgba(52,36,18,0.35)', 172, true);
      streaks(ctx, x, y, s, 10, 'rgba(190,164,116,0.25)', 173, true);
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
    var seed = 0;
    try { seed = (typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 0; } catch (_) {}
    var s0 = getBlock(Math.floor(W * 0.5), Math.min(H - 2, 40), Math.floor(D * 0.5));
    var s1 = getBlock(Math.floor(W * 0.25), Math.min(H - 2, 35), Math.floor(D * 0.75));
    return W + 'x' + H + 'x' + D + ':' + seed + ':' + s0 + ':' + s1;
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
      root.name = 'glxCraftSculpt363';
    }
    if (!root.parent && typeof scene !== 'undefined' && scene) scene.add(root);
    return root;
  }

  var _m = null, _q = null, _p = null, _s = null, _qy = null, _qp = null, _axY = null, _axZ = null;
  /* yaw around world Y, then pitch around local Z (tilts the local +X bow down when pitch < 0) */
  function compose(x, y, z, ry, sc, pitch) {
    if (!_m) {
      _m = new THREE.Matrix4(); _q = new THREE.Quaternion();
      _p = new THREE.Vector3(); _s = new THREE.Vector3();
      _qy = new THREE.Quaternion(); _qp = new THREE.Quaternion();
      _axY = new THREE.Vector3(0, 1, 0); _axZ = new THREE.Vector3(0, 0, 1);
    }
    _p.set(x, y, z);
    _qy.setFromAxisAngle(_axY, ry || 0);
    _qp.setFromAxisAngle(_axZ, pitch || 0);
    _q.copy(_qy).multiply(_qp);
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
      im.setMatrixAt(i, compose(it.x, it.y, it.z, it.ry, it.sc, it.pitch));
    }
    im.instanceMatrix.needsUpdate = true;
    ensureRoot().add(im);
    meshes.push(im);
    STATE.instanceCount += list.length;
    STATE.drawCalls += 1;
    return im;
  }

  var RADIUS = { leanto: 2.6, quern: 1.2, wicker_trap: 1.6, spiral_stone: 1.0 };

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
    var wseed = 363;
    try { wseed = ((typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 363) + 363; } catch (_) {}

    var lists = { leanto: [], quern: [], wicker_trap: [], spiral_stone: [] };
    var placed = [];
    var counts = { leanto: 0, quern: 0, wicker_trap: 0, spiral_stone: 0 };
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
      if (placed.length && selfClear(x, z) < 12) return false;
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

    function dryFoot(cx, cz, rad) {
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
      return { minT: minT, maxT: maxT };
    }

    function localRelief(cx, cz) {
      var c0 = column(cx, cz);
      if (!c0) return null;
      var sum = 0, n = 0, lower = 0;
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4;
        var c = column(Math.round(cx + Math.cos(ang) * 9), Math.round(cz + Math.sin(ang) * 9));
        if (!c) continue;
        var t = c.water ? c.bed : c.top;
        sum += t; n++;
        if (t < c0.top) lower++;
      }
      return { top: c0.top, avg: n ? sum / n : c0.top, lower: lower };
    }

    var range = Math.min(110, Math.max(36, Math.min(W, D) * 0.42));

    /* --- lean-to shelters on dry Highland glens / clearings --- */
    var leantos = 0;
    for (var li = 0; li < 520 && leantos < 3; li++) {
      var angL = hsh(wseed + 3, li, 21) * Math.PI * 2;
      var distL = 30 + hsh(wseed + 5, li, 22) * range;
      var lx = Math.floor(sx + Math.cos(angL) * distL), lz = Math.floor(sz + Math.sin(angL) * distL);
      if (!valid(lx + 0.5, lz + 0.5, 8, RADIUS.leanto)) continue;
      var fpL = dryFoot(lx, lz, 2);
      if (!fpL || fpL.minT <= sea + 1 || fpL.maxT - fpL.minT > 1) continue;
      lists.leanto.push({ x: lx + 0.5, y: fpL.minT, z: lz + 0.5, ry: hsh(li, 3, 23) * Math.PI * 2, sc: 0.95 + hsh(li, 4, 24) * 0.12 });
      record('leanto', lx + 0.5, fpL.minT, lz + 0.5, { groundTop: fpL.minT });
      leantos++;
    }

    /* --- grinding querns on dry Highland camp clearings --- */
    var querns = 0;
    for (var qi = 0; qi < 620 && querns < 4; qi++) {
      var angQ = hsh(wseed + 7, qi, 31) * Math.PI * 2;
      var distQ = 28 + hsh(wseed + 9, qi, 32) * range;
      var qx = Math.floor(sx + Math.cos(angQ) * distQ), qz = Math.floor(sz + Math.sin(angQ) * distQ);
      if (!valid(qx + 0.5, qz + 0.5, 7, RADIUS.quern)) continue;
      var fpQ = dryFoot(qx, qz, 1);
      if (!fpQ || fpQ.minT <= sea + 1 || fpQ.maxT - fpQ.minT > 1) continue;
      lists.quern.push({ x: qx + 0.5, y: fpQ.minT, z: qz + 0.5, ry: hsh(qi, 3, 33) * Math.PI * 2, sc: 0.95 + hsh(qi, 4, 34) * 0.12 });
      record('quern', qx + 0.5, fpQ.minT, qz + 0.5, { groundTop: fpQ.minT });
      querns++;
    }

    /* --- spiral boundary stones on dry Highland ridges / clearings --- */
    var spirals = 0;
    for (var pi = 0; pi < 620 && spirals < 4; pi++) {
      var angS = hsh(wseed + 11, pi, 35) * Math.PI * 2;
      var distS = 34 + hsh(wseed + 13, pi, 36) * range;
      var px = Math.floor(sx + Math.cos(angS) * distS), pz = Math.floor(sz + Math.sin(angS) * distS);
      if (!valid(px + 0.5, pz + 0.5, 7, RADIUS.spiral_stone)) continue;
      var fpS = dryFoot(px, pz, 1);
      if (!fpS || fpS.minT <= sea + 2 || fpS.maxT - fpS.minT > 1) continue;
      var relS = localRelief(px, pz);
      if (!relS || relS.top < sea + 3) continue;
      if (relS.top < relS.avg - 0.5 && pi < 480) continue;
      lists.spiral_stone.push({ x: px + 0.5, y: fpS.minT, z: pz + 0.5, ry: hsh(pi, 3, 37) * Math.PI * 2, sc: 0.95 + hsh(pi, 4, 38) * 0.12 });
      record('spiral_stone', px + 0.5, fpS.minT, pz + 0.5, { groundTop: fpS.minT });
      spirals++;
    }

    /* --- shoreline scan for woven weir baskets in shallow loch edges --- */
    var shore = [];
    var step = 2;
    var R = Math.ceil(range + 20);
    for (var gx = Math.max(4, sx - R); gx < Math.min(W - 4, sx + R); gx += step) {
      for (var gz = Math.max(4, sz - R); gz < Math.min(D - 4, sz + R); gz += step) {
        var c = column(gx, gz);
        if (!c || !c.water) continue;
        if (c.depth < 0.5 || c.depth > 1.5) continue;
        var landDir = null;
        var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var d1 = 0; d1 < 4; d1++) {
          var lc = column(gx + dirs[d1][0] * 2, gz + dirs[d1][1] * 2);
          if (lc && !lc.water && isNaturalGround(lc.block)) { landDir = dirs[d1]; break; }
        }
        if (landDir) shore.push({ x: gx, z: gz, c: c, land: landDir });
      }
    }
    shore.sort(function (a, b2) { return hsh(a.x, a.z, wseed) - hsh(b2.x, b2.z, wseed); });

    var traps = 0;
    for (var si = 0; si < shore.length && traps < 4; si++) {
      var s = shore[si];
      var tx = s.x + 0.5, tz = s.z + 0.5;
      if (!valid(tx, tz, 6, RADIUS.wicker_trap)) continue;
      /* mouth (+X) points toward the shore, tilted gently up toward it */
      var ry = Math.atan2(-s.land[1], s.land[0]);
      lists.wicker_trap.push({ x: tx, y: s.c.top, z: tz, ry: ry, sc: 0.95 + hsh(si, 2, 42) * 0.1, pitch: 0.08 });
      record('wicker_trap', tx, s.c.top, tz, { waterSurface: s.c.top, bed: s.c.bed, depth: s.c.depth, mouthToShore: [s.land[0], s.land[1]] });
      traps++;
    }

    var P0 = prototypes();
    var mat = makeOpaqueMat();
    STATE.drawCalls = 0;
    STATE.instanceCount = 0;
    addInstanced(lists.leanto, P0.leanto, mat, 'glxCraftSculpt363_leanto');
    addInstanced(lists.quern, P0.quern, mat, 'glxCraftSculpt363_quern');
    addInstanced(lists.wicker_trap, P0.wicker_trap, mat, 'glxCraftSculpt363_wicker_trap');
    addInstanced(lists.spiral_stone, P0.spiral_stone, mat, 'glxCraftSculpt363_spiral_stone');

    STATE.built = 1;
    STATE.worldKey = worldId;
    STATE.counts = counts;
    STATE.shoreCandidates = shore.length;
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
    var nan = 0, lights = 0, inst = 0, draws = 0, tris = 0;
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
              tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
            }
          }
        });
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
      shoreCandidates: STATE.shoreCandidates,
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
  WIN.__craftSculpt363 = api;

  if (typeof WIN.setInterval === 'function') {
    WIN.setTimeout(tick, 1100);
    WIN.setInterval(tick, 5000);
  }
})(typeof window !== 'undefined' ? window : this);
