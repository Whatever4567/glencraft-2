
/* GLX-LOCH-SCULPT-362 (Skulpter): Ancient Highland Loch-Shore & Cairn Pack.
   Mossy stone cairns, ancient standing dolmen arches, weathered timber jetty posts, carved hollow-log dugout canoes.
   Strictly additive single script before </html>. Original block textures, castles, Clansmen and HD models untouched.
   Budget: 4 InstancedMesh draw calls, 0 dynamic lights, 0 requestAnimationFrame loops.
   Off-switches: ?noLochSculpt362=1, window.__noLochSculpt362, localStorage.glen_nolochsculpt362 === '1',
   plus window.__lochSculpt362.disable() / .enable(). */
(function glxLochSculpt362(WIN) {
  'use strict';
  if (!WIN) return;

  var STATE = {
    ver: 'loch-sculpt-362-1',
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
    try { if (WIN.__noLochSculpt362) return true; } catch (_) {}
    try {
      var q = new URLSearchParams(WIN.location.search || '');
      var v = q.get('noLochSculpt362');
      if (v === '1' || v === 'true' || v === '') return true;
      if (q.has('noLochSculpt362') && v !== '0' && v !== 'false') return true;
      v = q.get('nolochsculpt362');
      if (v === '1' || v === 'true') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_nolochsculpt362') === '1') return true;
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
  var HOOKS = ['__landmarks350', '__dramaticHighlands361', '__livingHighlands360', '__auroraBrochs362', '__worldSculpt350'];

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
      __worldSculpt350: ['glx-world-sculpt-350']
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

  /* ---------------- 1. Mossy Stone Cairn ---------------- */
  function buildCairn() {
    var b = new Buf();
    var gran = [0.86, 0.85, 0.82];
    var seed = 1;
    /* broad mossy footing stones, buried to about -0.4 */
    var foot = [
      [0.0, -0.17, 0.0, 0.95, 0.32, 0.9],
      [0.78, -0.21, 0.3, 0.5, 0.26, 0.44],
      [-0.72, -0.2, 0.42, 0.48, 0.25, 0.42],
      [0.25, -0.22, -0.82, 0.5, 0.25, 0.42],
      [-0.45, -0.21, -0.7, 0.44, 0.24, 0.4]
    ];
    for (var f = 0; f < foot.length; f++) {
      var F = foot[f];
      addBoulder(b, F[0], F[1], F[2], F[3], F[4], F[5], C_MOSSG, [0.64, 0.75, 0.54], seed++, {
        seg: 8, rings: 4, lump: 0.22, flattenBottom: true, rot: [0, hsh(f, 2, 7) * 3, 0]
      });
    }
    /* stacked courses of irregular granite stones, each course resting on the one below */
    var layers = [
      { n: 6, rr: 0.5, y: 0.3, sx: 0.46, sy: 0.24 },
      { n: 5, rr: 0.4, y: 0.68, sx: 0.4, sy: 0.22 },
      { n: 4, rr: 0.28, y: 1.02, sx: 0.34, sy: 0.2 },
      { n: 3, rr: 0.16, y: 1.32, sx: 0.28, sy: 0.18 }
    ];
    for (var L = 0; L < layers.length; L++) {
      var ly = layers[L];
      for (var i = 0; i < ly.n; i++) {
        var a = (i / ly.n) * Math.PI * 2 + L * 0.9 + hsh(i, L, 3) * 0.4;
        var rr = ly.rr * (0.88 + hsh(i, L, 4) * 0.24);
        var x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        var y = ly.y + (hsh(i, L, 5) - 0.5) * 0.05;
        var sx = ly.sx * (0.88 + hsh(i, L, 6) * 0.26);
        addBoulder(b, x, y, z, sx * 1.15, ly.sy, sx * 0.95, C_GRANITE, gran, seed++, {
          seg: 7, rings: 4, lump: 0.2, flattenBottom: true,
          rot: [(hsh(i, L, 7) - 0.5) * 0.22, -a + (hsh(i, L, 8) - 0.5) * 0.6, (hsh(i, L, 9) - 0.5) * 0.22],
          lichenTop: true,
          mossBelow: L === 0 ? 0.2 : null,
          ao: 0.8 + 0.2 * (L / 3)
        });
      }
      /* centre stone of each course so the stack reads solid */
      addBoulder(b, (hsh(L, 1, 8) - 0.5) * 0.1, ly.y + 0.02, (hsh(L, 2, 8) - 0.5) * 0.1, ly.sx * 0.9, ly.sy * 0.9, ly.sx * 0.85, C_GRANITE, [0.8, 0.79, 0.76], seed++, {
        seg: 6, rings: 4, lump: 0.18, flattenBottom: true, lichenTop: L > 1
      });
    }
    /* crowning summit stone sitting on the top course */
    addBoulder(b, 0.02, 1.66, -0.01, 0.26, 0.27, 0.23, C_GRANITE, [0.92, 0.9, 0.86], 91, {
      seg: 6, rings: 4, lump: 0.2, rot: [0.1, 0.6, -0.14], lichenTop: true
    });
    /* fallen stones at the foot */
    addBoulder(b, 1.2, -0.26, 0.55, 0.32, 0.17, 0.26, C_MOSSG, [0.66, 0.76, 0.56], 45, { seg: 6, rings: 4, lump: 0.25, flattenBottom: true, rot: [0.2, 1.1, 0.1] });
    addBoulder(b, -0.95, -0.27, -0.85, 0.27, 0.15, 0.24, C_GRANITE, gran, 46, { seg: 6, rings: 4, lump: 0.25, flattenBottom: true, lichenTop: true });
    return finishBuf(b, true);
  }

  /* ---------------- 2. Ancient Standing Dolmen Arch ---------------- */
  function buildDolmen() {
    var b = new Buf();
    var gran = [0.84, 0.83, 0.8];
    /* three rugged tilted upright orthostats, grounded to -0.8 */
    var ups = [
      { x: -1.25, z: 0.25, hx: 0.34, hy: 1.55, hz: 0.62, tilt: 0.07, rz: 0.06, seed: 3 },
      { x: 1.22, z: 0.1, hx: 0.36, hy: 1.48, hz: 0.58, tilt: -0.05, rz: -0.08, seed: 7 },
      { x: -0.05, z: -1.05, hx: 0.66, hy: 1.42, hz: 0.32, tilt: 0.0, rz: 0.03, seed: 11 }
    ];
    for (var i = 0; i < ups.length; i++) {
      var u = ups[i];
      addMegalith(b, u.x, -0.8 + u.hy, u.z, u.hx, u.hy, u.hz, C_GRANITE, gran, {
        sides: 8, levels: 5, taperTop: 0.1, seed: u.seed, rot: [u.tilt, hsh(i, 1, 2) * 0.3 - 0.15, u.rz],
        mossBase: 0.28, lichen: true, roughTop: true
      });
    }
    /* massive weathered sloping capstone resting on the uprights */
    addMegalith(b, -0.02, 2.62, -0.22, 1.95, 0.36, 1.45, C_GRANITE, [0.8, 0.8, 0.77], {
      sides: 10, levels: 3, taperTop: 0.06, seed: 21, rot: [0.07, 0.08, -0.09],
      mossFrac: 0.55, lichen: true, roughTop: true
    });
    /* carved subtle weathered crevices across the capstone top */
    var topY = 2.62 + 0.36;
    var cracks = [
      [[-1.3, 0.55], [-0.7, 0.35], [-0.2, 0.5], [0.4, 0.25]],
      [[0.3, -0.7], [0.8, -0.45], [1.35, -0.6]],
      [[-0.9, -0.2], [-0.5, -0.55], [-0.1, -0.8]]
    ];
    for (var c = 0; c < cracks.length; c++) {
      var pts = cracks[c];
      for (var k = 0; k < pts.length - 1; k++) {
        var x0 = pts[k][0], z0 = pts[k][1], x1 = pts[k + 1][0], z1 = pts[k + 1][1];
        var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        var len = Math.hypot(x1 - x0, z1 - z0);
        var ang = Math.atan2(x1 - x0, z1 - z0);
        var yy = topY - 0.075 + 0.07 * mz - 0.09 * mx;
        addCrevice(b, mx, yy, mz, len, ang);
      }
    }
    /* small packing stones wedged between capstone and upright tops */
    addBoulder(b, -1.2, 2.3, 0.2, 0.22, 0.12, 0.26, C_GRANITE, gran, 31, { seg: 6, rings: 3, lump: 0.2 });
    addBoulder(b, 1.18, 2.26, 0.05, 0.2, 0.12, 0.24, C_GRANITE, gran, 32, { seg: 6, rings: 3, lump: 0.2 });
    /* fallen slab fragment and rubble at the foot */
    addBoulder(b, 1.95, -0.2, 1.25, 0.55, 0.22, 0.38, C_MOSSG, [0.66, 0.76, 0.56], 41, { seg: 7, rings: 4, lump: 0.2, flattenBottom: true, rot: [0.05, 0.7, 0.08] });
    addBoulder(b, -1.9, -0.2, 0.95, 0.3, 0.2, 0.26, C_GRANITE, gran, 42, { seg: 6, rings: 4, lump: 0.25, flattenBottom: true, lichenTop: true });
    return finishBuf(b, true);
  }

  /* thin dark groove lying on the capstone top */
  function addCrevice(buf, cx, cy, cz, len, ang) {
    var hw = 0.035;
    var dx = Math.sin(ang), dz = Math.cos(ang);
    var px = Math.cos(ang) * hw, pz = -Math.sin(ang) * hw;
    var hl = len / 2;
    var uv = cellUV(C_CREVICE, 0.5, 0.5);
    var col = [0.2, 0.2, 0.19];
    var a = buf.vert(cx - dx * hl - px, cy, cz - dz * hl - pz, uv[0], uv[1], col[0], col[1], col[2]);
    var b2 = buf.vert(cx + dx * hl - px, cy, cz + dz * hl - pz, uv[0], uv[1], col[0], col[1], col[2]);
    var c = buf.vert(cx + dx * hl + px, cy, cz + dz * hl + pz, uv[0], uv[1], col[0], col[1], col[2]);
    var d = buf.vert(cx - dx * hl + px, cy, cz - dz * hl + pz, uv[0], uv[1], col[0], col[1], col[2]);
    buf.quad(a, b2, c, d);
    buf.quadR(a, b2, c, d);
  }

  function addBox2(buf, cx, cy, cz, hl, hy, hw, ang) {
    var dx = Math.cos(ang), dz = Math.sin(ang), px = -Math.sin(ang) * hw, pz = Math.cos(ang) * hw;
    var uv = cellUV(C_CREVICE, 0.5, 0.5);
    var col = [0.16, 0.12, 0.08];
    var pts = [
      [cx - dx * hl - px, cy - hy, cz - dz * hl - pz], [cx + dx * hl - px, cy - hy, cz + dz * hl - pz],
      [cx + dx * hl + px, cy - hy, cz + dz * hl + pz], [cx - dx * hl + px, cy - hy, cz - dz * hl + pz],
      [cx - dx * hl - px, cy + hy, cz - dz * hl - pz], [cx + dx * hl - px, cy + hy, cz + dz * hl - pz],
      [cx + dx * hl + px, cy + hy, cz + dz * hl + pz], [cx - dx * hl + px, cy + hy, cz - dz * hl + pz]
    ];
    var ids = pts.map(function (p) { return buf.vert(p[0], p[1], p[2], uv[0], uv[1], col[0], col[1], col[2]); });
    buf.quad(ids[4], ids[5], ids[6], ids[7]);
    buf.quad(ids[0], ids[1], ids[5], ids[4]);
    buf.quad(ids[1], ids[2], ids[6], ids[5]);
    buf.quad(ids[2], ids[3], ids[7], ids[6]);
    buf.quad(ids[3], ids[0], ids[4], ids[7]);
  }

  /* ---------------- 3. Weathered Timber Jetty Posts ---------------- */
  function buildJettyPosts() {
    var b = new Buf();
    var oak = [0.78, 0.7, 0.6];
    var posts = [
      { x: -0.62, z: 0.22, h: 1.55, r: 0.2, lean: 0.05, seed: 2 },
      { x: 0.12, z: 0.78, h: 1.05, r: 0.18, lean: -0.04, seed: 5 },
      { x: 0.78, z: 0.42, h: 2.05, r: 0.22, lean: 0.03, seed: 8 }
    ];
    function oakTint(v, a, y) {
      /* waterline algae / moss band around y -0.25 .. 0.35, wet dark timber below */
      if (y < -0.3) return [0.42, 0.4, 0.34, C_WET];
      if (y < 0.38) {
        var g = 0.5 + 0.5 * Math.sin(a * 3 + y * 5);
        return [0.42 + 0.08 * g, 0.58 + 0.08 * g, 0.34, C_ALGAE];
      }
      return null;
    }
    for (var i = 0; i < posts.length; i++) {
      var p = posts[i];
      var spine = [];
      var steps = 7;
      for (var k = 0; k <= steps; k++) {
        var t = k / steps;
        var y = -1.4 + (p.h + 1.4) * t;
        spine.push([p.x + p.lean * (y + 1.4) * 0.3 + Math.sin(t * 4 + i) * 0.015, y, p.z + Math.cos(t * 3 + i) * 0.012, p.r * (1 - t * 0.12)]);
      }
      addTube(b, spine, 9, C_OAK, oak, { ridges: 5, ridgeAmp: 0.07, seed: p.seed, cap1: false, tint: oakTint, vRepeat: 2 });
      var top = spine[steps];
      /* split weathered top: jagged broken crown with a dark split cleft */
      var nsp = 5;
      for (var q = 0; q < nsp; q++) {
        var a0 = (q / nsp) * Math.PI * 2 + i;
        var hh = 0.08 + hsh(q, i, 14) * 0.2;
        var rr2 = p.r * (0.3 + hsh(q, i, 15) * 0.18);
        var ox = Math.cos(a0) * p.r * 0.48, oz = Math.sin(a0) * p.r * 0.48;
        addTube(b, [[top[0] + ox, top[1] - 0.06, top[2] + oz, rr2], [top[0] + ox * 1.1 + (hsh(q, i, 16) - 0.5) * 0.05, top[1] + hh, top[2] + oz * 1.1, rr2 * 0.55]], 5, C_END, [0.84, 0.74, 0.58], { seed: q + i, ridges: 2, ridgeAmp: 0.1 });
      }
      /* dark split cleft across the crown */
      addBox2(b, top[0], top[1] + 0.01, top[2], p.r * 0.95, 0.035, 0.025, i * 0.8);
    }
    /* coiled hemp mooring rope around the tallest post */
    var tp = posts[2];
    var coil = [];
    var turns = 3.25, steps2 = 40;
    for (var s = 0; s <= steps2; s++) {
      var t2 = s / steps2;
      var ang = t2 * turns * Math.PI * 2 + 0.4;
      var y2 = 0.72 + t2 * 0.42;
      var rr = tp.r * 0.98 + 0.045;
      coil.push([tp.x + tp.lean * (y2 + 1.4) * 0.3 + Math.cos(ang) * rr, y2, tp.z + Math.sin(ang) * rr, 0.045]);
    }
    addTube(b, coil, 5, C_ROPE, [1.0, 0.95, 0.85], { seed: 1 });
    /* loose rope end dropping down the post side */
    var last = coil[steps2];
    addTube(b, [[last[0], last[1], last[2], 0.042], [last[0] + 0.05, last[1] - 0.35, last[2] + 0.06, 0.04], [last[0] + 0.02, last[1] - 0.7, last[2] + 0.12, 0.036]], 5, C_ROPE, [0.96, 0.9, 0.8], { seed: 2 });
    /* rope knot */
    addBoulder(b, coil[0][0], coil[0][1], coil[0][2], 0.08, 0.07, 0.08, C_ROPE, [1.0, 0.94, 0.82], 5, { seg: 5, rings: 3, lump: 0.1 });
    return finishBuf(b, false);
  }

  /* ---------------- 4. Carved Hollow-Log Dugout Canoe ---------------- */
  /* local +X = bow (toward the water). Keel bottom at y ~ -0.03. */
  function buildDugout() {
    var b = new Buf();
    var N = 18, M = 12, L = 4.4;
    var outR = [], inR = [];
    function prof(t) {
      var x = (t - 0.5) * L;
      var e = Math.sin(Math.PI * t);
      var taper = Math.pow(Math.max(e, 0), 0.5);
      if (t > 0.55) taper *= 1 - 0.25 * (t - 0.55) / 0.45;
      if (t < 0.3) taper *= 0.9 + 0.1 * (t / 0.3);
      var hw = 0.52 * taper;
      var sheer = 0.12 * Math.pow(Math.abs(t - 0.5) * 2, 2.5);
      var rimY = 0.2 + 0.3 * Math.pow(Math.max(taper, 0.02), 0.6) + sheer;
      return { x: x, hw: hw, rimY: rimY, taper: taper };
    }
    var botY = -0.03;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var st = prof(t);
      var ro = [], ri = [];
      for (var j = 0; j <= M; j++) {
        var u = j / M;
        var ang = Math.PI * u;
        var cz = -Math.cos(ang);
        var sn = Math.sin(ang);
        var wob = 1 + 0.03 * Math.sin(u * 9 + i * 0.7) + 0.018 * Math.cos(i * 1.9 + u * 4);
        var oz = cz * st.hw * wob;
        var oy = st.rimY - (st.rimY - botY) * Math.pow(sn, 0.72);
        var scar = false;
        var ao = 0.62 + 0.38 * (1 - sn);
        if (oy < 0.03) ao *= 0.85;
        var uv = cellUV(scar ? C_BARK : C_OAK, t * 2, u);
        var base = scar ? [0.52, 0.43, 0.34] : [0.82, 0.71, 0.58];
        ro.push(b.vert(st.x, oy, oz, uv[0], uv[1], base[0] * ao, base[1] * ao, base[2] * ao));
        var inset = 0.07;
        var iz = cz * Math.max(0, st.hw - inset) * wob;
        var floorY = botY + 0.09;
        var iy = (st.rimY - 0.02) - ((st.rimY - 0.02) - floorY) * Math.pow(sn, 0.6);
        var uv2 = cellUV(C_ADZE, t * 3, u);
        var ib = [0.9, 0.76, 0.55];
        var iao = 0.5 + 0.5 * sn; /* darker down in the hollow */
        iao = 0.55 + 0.4 * sn;
        ri.push(b.vert(st.x, iy, iz, uv2[0], uv2[1], ib[0] * iao, ib[1] * iao, ib[2] * iao));
      }
      outR.push(ro); inR.push(ri);
    }
    for (var i2 = 0; i2 < N; i2++) {
      for (var j2 = 0; j2 < M; j2++) {
        b.quad(outR[i2][j2], outR[i2 + 1][j2], outR[i2 + 1][j2 + 1], outR[i2][j2 + 1]);
        b.quadR(inR[i2][j2], inR[i2 + 1][j2], inR[i2 + 1][j2 + 1], inR[i2][j2 + 1]);
      }
      /* gunwale tops */
      b.quadR(outR[i2][0], inR[i2][0], inR[i2 + 1][0], outR[i2 + 1][0]);
      b.quad(outR[i2][M], inR[i2][M], inR[i2 + 1][M], outR[i2 + 1][M]);
    }
    for (var end = 0; end < 2; end++) {
      var si = end === 0 ? 0 : N;
      for (var j3 = 0; j3 < M; j3++) {
        if (end === 0) b.quadR(outR[si][j3], inR[si][j3], inR[si][j3 + 1], outR[si][j3 + 1]);
        else b.quad(outR[si][j3], inR[si][j3], inR[si][j3 + 1], outR[si][j3 + 1]);
      }
    }
    /* cross-thwart bench seats set down inside the hollow, resting on the inner walls */
    function thwart(xc) {
      var st = prof(xc / L + 0.5);
      var hw = Math.max(0.1, st.hw - 0.05);
      var y = st.rimY - 0.1;
      addMegalith(b, xc, y, 0, 0.12, 0.035, hw, C_ADZE, [0.92, 0.78, 0.58], { sides: 4, levels: 1, taperTop: 0, seed: 3, phase: Math.PI / 4 });
    }
    thwart(-0.8);
    thwart(0.7);
    /* carved wooden paddle lying diagonally inside, resting on the thwarts */
    var p0 = [-1.5, 0, -0.2], p1 = [1.15, 0, 0.18];
    function deckY(x) {
      var st = prof(x / L + 0.5);
      return st.rimY - 0.03;
    }
    var paddle = [];
    for (var k = 0; k <= 6; k++) {
      var tt = k / 6;
      var px = p0[0] + (p1[0] - p0[0]) * tt, pz = p0[2] + (p1[2] - p0[2]) * tt;
      paddle.push([px, deckY(px), pz, 0.034]);
    }
    addTube(b, paddle, 6, C_PADDLE, [0.96, 0.85, 0.66], { seed: 2 });
    var dirx = p1[0] - p0[0], dirz = p1[2] - p0[2];
    var dl = Math.hypot(dirx, dirz); dirx /= dl; dirz /= dl;
    var blade = [];
    var widths = [0.035, 0.1, 0.125, 0.1, 0.015];
    for (var q = 0; q < widths.length; q++) {
      var tq = q / (widths.length - 1);
      var bx = p1[0] + dirx * tq * 0.8, bz = p1[2] + dirz * tq * 0.8;
      blade.push([bx, deckY(bx) - 0.005, bz, widths[q]]);
    }
    /* flatten blade vertically */
    var before = b.p.length;
    addTube(b, blade, 6, C_PADDLE, [0.94, 0.82, 0.62], { seed: 4, cap0: false });
    for (var vi = before; vi < b.p.length; vi += 3) {
      var yy = b.p[vi + 1];
      var near = deckY(b.p[vi]) - 0.005;
      b.p[vi + 1] = near + (yy - near) * 0.3;
    }
    addBoulder(b, p0[0] - dirx * 0.04, deckY(p0[0]), p0[2] - dirz * 0.04, 0.05, 0.04, 0.05, C_PADDLE, [0.9, 0.78, 0.6], 9, { seg: 5, rings: 3, lump: 0.05 });
    return finishBuf(b, false);
  }

  function prototypes() {
    if (protoCache) return protoCache;
    protoCache = {
      cairn: buildCairn(),
      dolmen: buildDolmen(),
      jetty_posts: buildJettyPosts(),
      dugout: buildDugout()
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
  function grain(ctx, x, y, s, n, color, seed, vertical) {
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
      grain(ctx, x, y, s, 10, 'rgba(40,38,34,0.25)', 14, false);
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
      grain(ctx, x, y, s, 34, 'rgba(40,28,16,0.38)', 42, true);
      grain(ctx, x, y, s, 12, 'rgba(150,124,90,0.25)', 43, true);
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
      grain(ctx, x, y, s, 14, 'rgba(30,24,16,0.3)', 74, true);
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
      grain(ctx, x, y, s, 10, 'rgba(60,40,22,0.25)', 82, false);
    });
    paintCell(ctx, C_BARK, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#4a3a2a', 0.6, 91);
      grain(ctx, x, y, s, 26, 'rgba(22,16,10,0.5)', 92, false);
      speckles(ctx, x, y, s, 20, 'rgba(90,80,60,0.35)', 2, 5, 93);
    });
    paintCell(ctx, C_CREVICE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#2e2e2b', 0.4, 101);
    });
    paintCell(ctx, C_WET, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#3c342a', 0.5, 111);
      grain(ctx, x, y, s, 24, 'rgba(18,14,10,0.45)', 112, true);
    });
    paintCell(ctx, C_PADDLE, function (ctx, x, y, s) {
      noiseFill(ctx, x, y, s, '#a5845a', 0.35, 121);
      grain(ctx, x, y, s, 22, 'rgba(70,48,26,0.3)', 122, false);
    });
    for (var f = 12; f < 16; f++) paintCell(ctx, f, function (ctx, x, y, s) { noiseFill(ctx, x, y, s, '#76736b', 0.5, 130 + f); });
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
      root.name = 'glxLochSculpt362';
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

  var RADIUS = { cairn: 1.6, dolmen: 2.6, jetty_posts: 1.4, dugout: 2.6 };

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
    var wseed = 362;
    try { wseed = ((typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 362) + 362; } catch (_) {}

    var lists = { cairn: [], dolmen: [], jetty_posts: [], dugout: [] };
    var placed = [];
    var counts = { cairn: 0, dolmen: 0, jetty_posts: 0, dugout: 0 };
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

    /* dry land footprint check */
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

    /* elevation stats for "elevated" test: compare with ring of samples */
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

    /* --- cairns on elevated dry Highland knolls / ridges --- */
    var cairns = 0;
    for (var ci = 0; ci < 420 && cairns < 5; ci++) {
      var ang = hsh(wseed + 3, ci, 21) * Math.PI * 2;
      var dist = 30 + hsh(wseed + 5, ci, 22) * range;
      var cx = Math.floor(sx + Math.cos(ang) * dist), cz = Math.floor(sz + Math.sin(ang) * dist);
      if (!valid(cx + 0.5, cz + 0.5, 8, RADIUS.cairn)) continue;
      var fp = dryFoot(cx, cz, 2);
      if (!fp || fp.minT <= sea + 2 || fp.maxT - fp.minT > 2) continue;
      var rel = localRelief(cx, cz);
      if (!rel || rel.top < sea + 4) continue;
      if (rel.top < rel.avg - 0.5 && ci < 320) continue;
      var y = fp.minT;
      lists.cairn.push({ x: cx + 0.5, y: y, z: cz + 0.5, ry: hsh(ci, 3, 23) * Math.PI * 2, sc: 0.92 + hsh(ci, 4, 24) * 0.2 });
      record('cairn', cx + 0.5, y, cz + 0.5, { groundTop: fp.minT });
      cairns++;
    }

    /* --- dolmens on dramatic dry ridges / clearings --- */
    var dolmens = 0;
    for (var di = 0; di < 520 && dolmens < 3; di++) {
      var ang2 = hsh(wseed + 7, di, 31) * Math.PI * 2;
      var dist2 = 36 + hsh(wseed + 9, di, 32) * range;
      var dx2 = Math.floor(sx + Math.cos(ang2) * dist2), dz2 = Math.floor(sz + Math.sin(ang2) * dist2);
      if (!valid(dx2 + 0.5, dz2 + 0.5, 9, RADIUS.dolmen)) continue;
      var fp2 = dryFoot(dx2, dz2, 3);
      if (!fp2 || fp2.minT <= sea + 2 || fp2.maxT - fp2.minT > 2) continue;
      var rel2 = localRelief(dx2, dz2);
      if (!rel2 || rel2.top < sea + 5) continue;
      if (rel2.lower < 4 && di < 400) continue;
      var y2 = fp2.minT;
      lists.dolmen.push({ x: dx2 + 0.5, y: y2, z: dz2 + 0.5, ry: hsh(di, 3, 33) * Math.PI * 2, sc: 0.95 + hsh(di, 4, 34) * 0.15 });
      record('dolmen', dx2 + 0.5, y2, dz2 + 0.5, { groundTop: fp2.minT });
      dolmens++;
    }

    /* --- shoreline scan for jetty posts and dugouts --- */
    var shore = [];
    var step = 2;
    var R = Math.ceil(range + 20);
    for (var gx = Math.max(4, sx - R); gx < Math.min(W - 4, sx + R); gx += step) {
      for (var gz = Math.max(4, sz - R); gz < Math.min(D - 4, sz + R); gz += step) {
        var c = column(gx, gz);
        if (!c) continue;
        if (c.water) {
          if (c.depth < 1 || c.depth > 2) continue;
          /* shallow water cell next to land */
          var landDir = null;
          var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (var d1 = 0; d1 < 4; d1++) {
            var lc = column(gx + dirs[d1][0] * 2, gz + dirs[d1][1] * 2);
            if (lc && !lc.water && isNaturalGround(lc.block)) { landDir = dirs[d1]; break; }
          }
          if (landDir) shore.push({ x: gx, z: gz, kind: 'water', c: c, land: landDir });
        } else {
          if (!isNaturalGround(c.block) || c.tree) continue;
          var watDir = null, bestDrop = -1;
          var dirs2 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
          for (var d2 = 0; d2 < 8; d2++) {
            var wc = column(gx + dirs2[d2][0] * 2, gz + dirs2[d2][1] * 2);
            if (wc && wc.water) { watDir = dirs2[d2]; break; }
          }
          if (watDir) shore.push({ x: gx, z: gz, kind: 'land', c: c, water: watDir });
        }
      }
    }
    /* deterministic shuffle */
    shore.sort(function (a, b2) { return hsh(a.x, a.z, wseed) - hsh(b2.x, b2.z, wseed); });

    var jetties = 0;
    for (var si = 0; si < shore.length && jetties < 4; si++) {
      var s = shore[si];
      if (s.kind !== 'water') continue;
      var jx = s.x + 0.5, jz = s.z + 0.5;
      if (!valid(jx, jz, 6, RADIUS.jetty_posts)) continue;
      /* keep the cluster in shallow water: neighbours within 1 also water or shore */
      var y3 = s.c.top; /* water surface */
      lists.jetty_posts.push({ x: jx, y: y3, z: jz, ry: Math.atan2(-s.land[1], s.land[0]) + hsh(si, 1, 41) * 0.6, sc: 0.95 + hsh(si, 2, 42) * 0.15 });
      record('jetty_posts', jx, y3, jz, { waterSurface: s.c.top, bed: s.c.bed, depth: s.c.depth });
      jetties++;
    }

    var dugouts = 0;
    for (var sj = 0; sj < shore.length && dugouts < 4; sj++) {
      var s2 = shore[sj];
      if (s2.kind !== 'land') continue;
      var bx = s2.x + 0.5, bz = s2.z + 0.5;
      if (!valid(bx, bz, 7, RADIUS.dugout)) continue;
      var fp3 = dryFoot(s2.x, s2.z, 1);
      if (!fp3 || fp3.maxT - fp3.minT > 2) continue;
      /* bow (+X) faces the water */
      var wx = s2.water[0], wz = s2.water[1];
      var ry = Math.atan2(-wz, wx);
      /* bank slope along bow direction: land behind -> water ahead */
      var behind = column(Math.round(s2.x - wx * 2), Math.round(s2.z - wz * 2));
      var ahead = column(Math.round(s2.x + wx * 3), Math.round(s2.z + wz * 3));
      var hb = behind && !behind.water ? behind.top : s2.c.top;
      var ha = ahead ? (ahead.water ? ahead.top : ahead.top) : s2.c.top - 1;
      var slope = Math.atan2(ha - hb, 5);
      var pitch = Math.max(-0.2, Math.min(0.05, slope));
      if (pitch > -0.03) pitch = -0.06;
      var y4 = fp3.minT - 0.02;
      lists.dugout.push({ x: bx, y: y4, z: bz, ry: ry, sc: 0.95 + hsh(sj, 2, 52) * 0.12, pitch: pitch });
      record('dugout', bx, y4, bz, { groundTop: fp3.minT, bowToWater: [wx, wz], pitch: +pitch.toFixed(3) });
      dugouts++;
    }

    var P0 = prototypes();
    var mat = makeOpaqueMat();
    STATE.drawCalls = 0;
    STATE.instanceCount = 0;
    addInstanced(lists.cairn, P0.cairn, mat, 'glxLochSculpt362_cairn');
    addInstanced(lists.dolmen, P0.dolmen, mat, 'glxLochSculpt362_dolmen');
    addInstanced(lists.jetty_posts, P0.jetty_posts, mat, 'glxLochSculpt362_jetty_posts');
    addInstanced(lists.dugout, P0.dugout, mat, 'glxLochSculpt362_dugout');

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
  WIN.__lochSculpt362 = api;

  if (typeof WIN.setInterval === 'function') {
    WIN.setTimeout(tick, 1100);
    WIN.setInterval(tick, 5000);
  }
})(typeof window !== 'undefined' ? window : this);
