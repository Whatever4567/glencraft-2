
/* GLX-CLANSMAN-CASTLE-INTERIORS-378: Clansman Grand Keep and Royal Interiors built from REAL 1x1x1 Glencraft world blocks.
   A stone-and-timber Highland Clansman keep with crenellated corner towers and a grand arched entry portal, housing:
   - Grand Split-Staircase Entry Hall: towering stone-brick columns, dark-timber panelled walls, coffered beamed ceiling,
     central red-carpeted grand staircase climbing to a landing, symmetrical left and right split staircases with timber banisters
     and glowing newel posts rising to the upper gallery, tall arched timber double doors under a gridded window,
     two multi-tier timber-and-candle chandeliers hung on solid chains from the ceiling beams, tall clan banners,
     sculpted knight armour statues and lord/lady statues on stepped pedestals, potted greenery, wall sconces, patterned floor rugs
   - Lord's Chamber and Library Quarters on the upper level behind the arched double doors: timber panelled walls, stone pilasters,
     beamed ceiling with chained chandelier and corner lanterns, floor-to-ceiling bookshelves, carved bed with red and cream bedding,
     ornate central chest on a red-and-gold rug, timber tables with high-backed chairs, framed wall paintings, mullioned windows, plants
   The existing Clansman keeps (g9castles) are never touched: their rooms are only a few blocks tall, so the full-scale interiors
   live in this new keep, placed clear of spawn, castles, roads and other packs.
   Lazy proximity stamping: the site is located once the world is ready, 0 blocks written until the player is within 130 blocks
   or teleportTo() is called; once stamped the interval does no work. Native chunk mesher only: 0 extra draw calls, 0 dynamic lights,
   0 extra animation loops.
   Off-switches: ?noClansmanInteriors378=1, window.__noClansmanInteriors378, localStorage.glen_noclansmaninteriors378 === '1'. */
(function glxClansmanCastleInteriors378(WIN) {
  'use strict';
  if (!WIN || WIN.__clansmanInteriors378) return;

  var U = WIN.__clansmanInteriors378 = {
    ver: 'clansman-castle-interiors-378', enabled: 1, built: 0, runs: 0, ticks: 0, siteReady: 0, waiting: 0,
    blockCount: 0, hallBlocks: 0, chamberBlocks: 0, stairBlocks: 0, bannerBlocks: 0, statueBlocks: 0, chandelierBlocks: 0,
    bookshelfBlocks: 0, rugBlocks: 0, glowBlocks: 0, exteriorBlocks: 0, towerBlocks: 0, terrainCells: 0,
    stamped: 0, outsideCells: 0, chunksDirtied: 0,
    drawCalls: 0, lights: 0, rafLoops: 0,
    minSpawnDist: null, minCastleClearance: null, minPackDist: null, center: null, site: null, floorY: null, topY: null,
    mapMode: '', placementMode: '', region: '', facing: '',
    roadCellsSkipped: 0, restored: 0, points: [], err: null, ms: 0,
    liveDisabled: 0, proximity: 130, playerDist: null, forced: 0, g9castlesTouched: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noClansmanInteriors378) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noClansmanInteriors378=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_noclansmaninteriors378') === '1') return true; } catch (_) {}
    return false;
  }
  function gv(name) {
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    try { return WIN[name]; } catch (_) { return undefined; }
  }

  var W = 320, H = 90, D = 320, SEA = 41, T = {}, world = null;
  function sync() {
    W = gv('W') || 320; H = gv('H') || 90; D = gv('D') || 320; T = gv('T') || {};
    world = gv('world') || null;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 41;
  }
  function ID(x, y, z) { return (x * H + y) * D + z; }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }

  var IS_BROWSER = typeof document !== 'undefined';
  var OFF_ON = 0, OFF_X0 = 0, OFF_X1 = -1, OFF_Z0 = 0, OFF_Z1 = -1, OFF_W = 0, OFF_D = 0, OFF_TOP = 0, OFF_BUF = null;
  function hasFarEarthHook() {
    try { return !!(WIN.__c320 && typeof WIN.__c320.fearth === 'function'); } catch (_) { return false; }
  }
  function offGet(x, y, z) {
    if (!OFF_ON || !OFF_BUF) return -1;
    x = x | 0; y = y | 0; z = z | 0;
    if (x < OFF_X0 || x > OFF_X1 || z < OFF_Z0 || z > OFF_Z1 || y < 0 || y >= H) return -1;
    return OFF_BUF[((x - OFF_X0) * H + y) * OFF_D + (z - OFF_Z0)];
  }
  function offSet(x, y, z, v) {
    if (!OFF_BUF) return false;
    x = x | 0; y = y | 0; z = z | 0;
    if (x < OFF_X0 || x > OFF_X1 || z < OFF_Z0 || z > OFF_Z1 || y < 0 || y >= H) return false;
    OFF_BUF[((x - OFF_X0) * H + y) * OFF_D + (z - OFF_Z0)] = v;
    return true;
  }
  /* ---------- shared idempotent off-grid layer registry & __c324 rebuilder ---------- */
  function getOffgridLayers() {
    if (!WIN.__glxOffgridLayers) WIN.__glxOffgridLayers = [];
    return WIN.__glxOffgridLayers;
  }
  function offgridRead(x, y, z) {
    var arr = WIN.__glxOffgridLayers;
    if (!arr || !arr.length) return -1;
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    for (var i = arr.length - 1; i >= 0; i--) {
      var L = arr[i];
      if (xi < L.minX || xi > L.maxX || zi < L.minZ || zi > L.maxZ || yi < L.minY || yi > L.maxY) continue;
      var v = L.read(xi, yi, zi);
      if (v >= 0) return v;
    }
    return -1;
  }
  function offgridTop(x, z, baseTop, sea) {
    var arr = WIN.__glxOffgridLayers;
    if (!arr || !arr.length) return baseTop;
    var xi = Math.floor(x), zi = Math.floor(z);
    var out = baseTop;
    for (var i = 0; i < arr.length; i++) {
      var L = arr[i];
      if (xi < L.minX || xi > L.maxX || zi < L.minZ || zi > L.maxZ) continue;
      var ty = L.topAt(xi, zi);
      if (ty > 0) {
        var rel = ty - sea + 2;
        if (rel > out) out = rel;
      }
    }
    return out;
  }
  function ensureOffgridHooks() {
    try {
      var e = WIN.__c320;
      if (e) {
        if (typeof e.fearth === 'function' && !e.fearth.__glxOffgridV1) {
          var f0 = e.fearth;
          var ff = function (x, y, z) {
            if (!WIN.__glxOffgridIn) {
              var q = offgridRead(x, y, z);
              if (q >= 0) return q;
            }
            return f0(x, y, z);
          };
          for (var fk in f0) ff[fk] = f0[fk];
          if (typeof f0.top === 'function') {
            var t0 = f0.top;
            var tf = function (x, z) {
              var bv = t0.apply(this, arguments);
              return offgridTop(x, z, bv, SEA);
            };
            for (var tk in t0) tf[tk] = t0[tk];
            tf.__glxOffgridV1 = 1;
            ff.top = tf;
          }
          ff.__glxOffgridV1 = 1;
          e.fearth = ff;
        }
        if (typeof e.earth === 'function' && e.earth !== e.fearth && !e.earth.__glxOffgridV1) {
          var e0 = e.earth;
          var ef = function (x, y, z) {
            var q = offgridRead(x, y, z);
            if (q >= 0) return q;
            WIN.__glxOffgridIn = (WIN.__glxOffgridIn || 0) + 1;
            try { return e0(x, y, z); } finally { WIN.__glxOffgridIn--; }
          };
          for (var ek in e0) ef[ek] = e0[ek];
          ef.__glxOffgridV1 = 1;
          e.earth = ef;
        }
      }
    } catch (er) { ERR('fearthHook', er); }
    try {
      if (typeof getB === 'function' && !getB.__glxOffgridV1) {
        var g0 = getB;
        var _ogX = NaN, _ogZ = NaN, _ogL = null, _ogSeen = [];
        var gf = function (x, y, z) {
          var arr = WIN.__glxOffgridLayers;
          var al = arr ? arr.length : 0;
          if (al) {
            var ix = x | 0, iy = y | 0, iz = z | 0;
            if (x < 0 && x !== ix) ix--; if (y < 0 && y !== iy) iy--; if (z < 0 && z !== iz) iz--;
            if (iy >= 0 && iy < H && !(ix >= 0 && ix < W && iz >= 0 && iz < D)) {
              var box = WIN.__glxOffgridBox;
              if (!box || WIN.__glxOffgridBoxLen !== al) {
                box = [1e9, -1e9, 1e9, -1e9];
                for (var bi = 0; bi < al; bi++) {
                  var L = arr[bi]; if (!L) continue;
                  if (L.minX < box[0]) box[0] = L.minX;
                  if (L.maxX > box[1]) box[1] = L.maxX;
                  if (L.minZ < box[2]) box[2] = L.minZ;
                  if (L.maxZ > box[3]) box[3] = L.maxZ;
                }
                WIN.__glxOffgridBox = box;
                WIN.__glxOffgridBoxLen = al;
              }
              if (ix >= box[0] && ix <= box[1] && iz >= box[2] && iz <= box[3]) {
                var e1 = WIN.__c320;
                if (e1 && e1.edits && e1.edits.size) {
                  var ev = WIN.__glxEditAt ? WIN.__glxEditAt(e1.edits, ix, iy, iz) : e1.edits.get(ix + ',' + iy + ',' + iz);
                  if (ev !== undefined) return ev;
                }
                var hit;
                if (ix === _ogX && iz === _ogZ) {
                  hit = _ogL;
                  if (hit === null) { for (var oj = 0; oj < al; oj++) if (arr[oj] !== _ogSeen[oj]) { hit = undefined; break; } }
                  else hit = undefined;
                }
                if (hit === undefined) {
                  _ogX = ix; _ogZ = iz; _ogL = null;
                  if (_ogSeen.length !== al) _ogSeen.length = 0;
                  for (var ok = 0; ok < al; ok++) {
                    _ogSeen[ok] = arr[ok];
                    var OL = arr[ok];
                    if (_ogL === null && !(ix < OL.minX || ix > OL.maxX || iz < OL.minZ || iz > OL.maxZ)) _ogL = OL;
                  }
                  hit = _ogL;
                }
                if (hit !== null) {
                  var q = offgridRead(ix, iy, iz);
                  if (q >= 0) return q;
                }
              }
            }
          }
          return g0(x, y, z);
        };
        for (var gk in g0) gf[gk] = g0[gk];
        gf.__glxOffgridV1 = 1;
        getB = gf;
      }
    } catch (_) {}
    WIN.__glxOffgridHooksInstalled = 1;
  }
  function registerOffgridLayer(layer) {
    var arr = getOffgridLayers();
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === layer.id) { arr[i] = layer; ensureOffgridHooks(); return; }
    }
    arr.push(layer);
    ensureOffgridHooks();
  }
  function unregisterOffgridLayer(id) {
    var arr = WIN.__glxOffgridLayers;
    if (!arr) return;
    for (var i = arr.length - 1; i >= 0; i--) {
      if (arr[i].id === id) arr.splice(i, 1);
    }
  }
  function rebuildC324Chunks(chunkSet, syncMode) {
    try {
      var c = WIN.__c324;
      if (!c) return;
      var list = [];
      if (chunkSet && typeof chunkSet.forEach === 'function') {
        chunkSet.forEach(function (ck) { list.push(ck); });
      } else if (chunkSet && typeof chunkSet === 'object') {
        for (var k in chunkSet) if (chunkSet[k]) list.push(k);
      }
      if (!list.length) return;
      var P0 = gv('P');
      var Csz = gv('CH') || 26;
      var pcx = P0 ? Math.floor(P0.x / Csz) : 0;
      var pcz = P0 ? Math.floor(P0.z / Csz) : 0;
      var rn = (typeof c.RN === 'function') ? c.RN() : 4;
      if (!rn || rn < 3) rn = 4;

      var nearPlayer = false;
      for (var i = 0; i < list.length; i++) {
        var sp0 = list[i].split(',');
        if (Math.max(Math.abs(+sp0[0] - pcx), Math.abs(+sp0[1] - pcz)) <= rn + 1) { nearPlayer = true; break; }
      }
      var seen = {};
      for (var j = 0; j < list.length; j++) seen[list[j]] = 1;
      if (nearPlayer && P0) {
        for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
          var nk = (pcx + dx) + ',' + (pcz + dz);
          if (!seen[nk]) { seen[nk] = 1; list.push(nk); }
        }
      }

      var inRange = [], outRange = {};
      for (var m = 0; m < list.length; m++) {
        var ck = list[m], sp = ck.split(','), cx = +sp[0], cz = +sp[1];
        var d = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
        if (d <= rn) inRange.push([Math.hypot(cx - pcx, cz - pcz), cx, cz, ck]);
        else outRange[ck] = 1;
      }
      inRange.sort(function (a, b) { return a[0] - b[0]; });

      function clearChunkSlabs(ckKey) {
        if (!c.cache || typeof c.cache.forEach !== 'function') return;
        var del = [];
        c.cache.forEach(function (_v, k) {
          var bar = k.lastIndexOf('|');
          if (bar < 0) return;
          var rest = k.slice(bar + 1);
          var c2 = rest.lastIndexOf(',');
          if (c2 < 0) return;
          if (rest.slice(0, c2) === ckKey) del.push(k);
        });
        for (var di = 0; di < del.length; di++) c.cache.delete(del[di]);
      }

      if (c.cache && typeof c.cache.forEach === 'function') {
        var odel = [];
        c.cache.forEach(function (_v, k) {
          var bar = k.lastIndexOf('|');
          if (bar < 0) return;
          var rest = k.slice(bar + 1);
          var c2 = rest.lastIndexOf(',');
          if (c2 < 0) return;
          if (outRange[rest.slice(0, c2)]) odel.push(k);
        });
        for (var oi = 0; oi < odel.length; oi++) c.cache.delete(odel[oi]);
      }
      if (c.dirty && typeof c.dirty.add === 'function') {
        for (var ok in outRange) c.dirty.add(ok);
      }
      if (!inRange.length) return;
      if (typeof c.mesh !== 'function') {
        for (var fi = 0; fi < inRange.length; fi++) {
          clearChunkSlabs(inRange[fi][3]);
          if (c.dirty && typeof c.dirty.add === 'function') c.dirty.add(inRange[fi][3]);
        }
        return;
      }
      if (c.band == null && typeof c.tickNow === 'function') {
        try { c.tickNow(); } catch (_) {}
      }
      var f1 = WIN.__c321;
      var ax0 = (f1 && f1.ax != null) ? f1.ax : 2;
      var piv0 = ax0 === 2 ? [0, 0, 0] : ((f1 && f1.piv) ? f1.piv.slice() : [0, 0, 0]);
      var band0 = (typeof c.band === 'number') ? c.band : (Math.floor(Math.min(SEA - 12, (P0 ? P0.y : SEA + 10) - 40) / 8) * 8);

      if (syncMode) {
        for (var si = 0; si < inRange.length; si++) {
          var it0 = inRange[si];
          clearChunkSlabs(it0[3]);
          if (c.dirty && typeof c.dirty.delete === 'function') c.dirty.delete(it0[3]);
          try { c.mesh(ax0, piv0, it0[1], it0[2], band0); } catch (_) {}
        }
        return;
      }

      var Q = WIN.__glxC324Q;
      if (!Q) Q = WIN.__glxC324Q = { items: [], timer: 0 };
      var qSeen = {};
      for (var qi = 0; qi < Q.items.length; qi++) qSeen[Q.items[qi][3]] = 1;
      for (var ai = 0; ai < inRange.length; ai++) {
        var itA = inRange[ai];
        var dA = Math.max(Math.abs(itA[1] - pcx), Math.abs(itA[2] - pcz));
        if (dA <= 1) {
          clearChunkSlabs(itA[3]);
          if (c.dirty && typeof c.dirty.delete === 'function') c.dirty.delete(itA[3]);
          try { c.mesh(ax0, piv0, itA[1], itA[2], band0); } catch (_) {}
        } else if (!qSeen[itA[3]]) {
          qSeen[itA[3]] = 1;
          Q.items.push(itA);
        }
      }
      Q.items.sort(function (a, b) { return a[0] - b[0]; });

      function pumpQ() {
        Q.timer = 0;
        try {
          if (!Q.items.length) return;
          var P1 = gv('P');
          var f2 = WIN.__c321;
          var ax1 = (f2 && f2.ax != null) ? f2.ax : 2;
          var piv1 = ax1 === 2 ? [0, 0, 0] : ((f2 && f2.piv) ? f2.piv.slice() : [0, 0, 0]);
          var band1 = (typeof c.band === 'number') ? c.band : band0;
          var pcx1 = P1 ? Math.floor(P1.x / Csz) : pcx;
          var pcz1 = P1 ? Math.floor(P1.z / Csz) : pcz;
          var rn1 = (typeof c.RN === 'function') ? c.RN() : rn;
          var t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
          var built = 0;
          while (Q.items.length) {
            var it = Q.items.shift();
            var d1 = Math.max(Math.abs(it[1] - pcx1), Math.abs(it[2] - pcz1));
            if (d1 > rn1) {
              clearChunkSlabs(it[3]);
              if (c.dirty && typeof c.dirty.add === 'function') c.dirty.add(it[3]);
              continue;
            }
            clearChunkSlabs(it[3]);
            if (c.dirty && typeof c.dirty.delete === 'function') c.dirty.delete(it[3]);
            try { c.mesh(ax1, piv1, it[1], it[2], band1); } catch (_) {}
            built++;
            if (built >= 3 || (typeof performance !== 'undefined' && (performance.now() - t0) >= 12)) break;
          }
          if (Q.items.length) Q.timer = WIN.setTimeout(pumpQ, 16);
        } catch (_) { Q.timer = 0; }
      }
      if (Q.items.length && !Q.timer) Q.timer = WIN.setTimeout(pumpQ, 0);
    } catch (_) {}
  }

  function activateOffLayer() {
    if (!OFF_BUF) return;
    OFF_ON = 1;
    registerOffgridLayer({
      id: 'ci378',
      minX: OFF_X0, maxX: OFF_X1, minZ: OFF_Z0, maxZ: OFF_Z1, minY: 0, maxY: H - 1,
      read: function (xi, yi, zi) { return offGet(xi, yi, zi); },
      topAt: function (xi, zi) {
        if (!OFF_ON || xi < OFF_X0 || xi > OFF_X1 || zi < OFF_Z0 || zi > OFF_Z1) return -1;
        return OFF_TOP;
      }
    });
  }
  function ensureFarEarthHook() { ensureOffgridHooks(); }

  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (inStored(x, z)) return world ? (world[ID(x, y, z)] || 0) : 0;
    try { var e = WIN.__c320; if (e && e.edits && e.edits.size) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    var oq = offGet(x, y, z);
    if (oq >= 0) return oq;
    try { var g = gv('getB'); if (typeof g === 'function') return g(x, y, z) || 0; } catch (_) {}
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; var ps = gv('placedSet'); return !!(ps && ps.has(ID(x, y, z))); } catch (_) { return false; }
  }

  var ORIG = new Map();
  var modified = 0, outsideN = 0, TOUCH = {}, BATCH_TOUCH = {};
  function rawWrite(x, y, z, v) {
    if (inStored(x, z)) {
      if (!world) return false;
      world[ID(x, y, z)] = v;
      return true;
    }
    if (OFF_BUF && hasFarEarthHook()) {
      if (offSet(x, y, z, v)) { outsideN++; return true; }
      return false;
    }
    var ok = false;
    try {
      var e = WIN.__c320;
      if (e && e.edits) { if (e.edits.get(x + ',' + y + ',' + z) !== v) e.edits.set(x + ',' + y + ',' + z, v); ok = true; }
    } catch (_) {}
    if (!ok) {
      try { var sb = gv('setB'); if (typeof sb === 'function') { sb(x, y, z, v); ok = true; } } catch (_) {}
    }
    if (ok) outsideN++;
    return ok;
  }
  function flushDirty(chunkMap, syncMode) {
    var md = gv('markDirty');
    var c320 = WIN.__c320;
    var anyOff = false;
    var offBorder = {};
    for (var ck in chunkMap) {
      var sp = ck.split(','), cx = +sp[0], cz = +sp[1];
      var wx0 = cx * 16, wz0 = cz * 16;
      if (inStored(wx0, wz0) || inStored(wx0 + 15, wz0 + 15)) {
        if (typeof md === 'function') {
          try {
            if (inStored(wx0, wz0)) md(wx0, wz0);
            if (inStored(wx0 + 15, wz0 + 15)) md(wx0 + 15, wz0 + 15);
            if (inStored(wx0 - 1, wz0)) md(wx0 - 1, wz0);
            if (inStored(wx0 + 16, wz0)) md(wx0 + 16, wz0);
            if (inStored(wx0, wz0 - 1)) md(wx0, wz0 - 1);
            if (inStored(wx0, wz0 + 16)) md(wx0, wz0 + 16);
          } catch (_) {}
        }
      }
      if (!inStored(wx0, wz0) || !inStored(wx0 + 15, wz0 + 15)) {
        anyOff = true;
        var chSz = gv('CH') || 26;
        var ccx0 = Math.floor(wx0 / chSz), ccx1 = Math.floor((wx0 + 15) / chSz);
        var ccz0 = Math.floor(wz0 / chSz), ccz1 = Math.floor((wz0 + 15) / chSz);
        for (var ccx = ccx0 - 1; ccx <= ccx1 + 1; ccx++) {
          for (var ccz = ccz0 - 1; ccz <= ccz1 + 1; ccz++) {
            offBorder[ccx + ',' + ccz] = 1;
          }
        }
      }
    }
    if (anyOff) {
      rebuildC324Chunks(offBorder, !!syncMode);
      try { if (c320 && !hasFarEarthHook()) c320.dirty = 1; } catch (_) {}
    }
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
    var ck = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    TOUCH[ck] = 1;
    BATCH_TOUCH[ck] = 1;
    return true;
  }
  function restoreAll() {
    var n = 0;
    var hadOff = !!OFF_ON;
    OFF_ON = 0; OFF_BUF = null; unregisterOffgridLayer('ci378');
    ORIG.forEach(function (o, k) {
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (isPlaced(x, y, z)) return;
      if (!inStored(x, z) && hadOff) { n++; return; }
      if (getv(x, y, z) !== o) { rawWrite(x, y, z, o); n++; }
    });
    ORIG.clear();
    flushDirty(TOUCH, true);
    TOUCH = {};
    BATCH_TOUCH = {};
    U.restored = n;
    return n;
  }

  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- native block palette (verified live ids; original textures untouched) ---------- */
  var GRASS = 1, DIRT = 2, STONE = 3, WATER = 5, PEAT = 7, LOG = 8, LEAVES = 9, PLANK = 10, COBBLE = 12, TABLE = 13;
  var SBRICK = 28, MBRICK = 29, WOOL = 32, GLASS = 63, CHEST = 64, WOOLPURPLE = 70, WOOLBLUE = 71, WOOLYELLOW = 72, WOOLAMBER = 73;
  var IRONB = 74, GOLDB = 75, BRICK = 78, PINE = 135, YEW = 143, MOSS = 144, SLATE = 152, GRAVEL = 202, GLOW = 209, LANTERN = 216;
  var PEATBRICK = 220, RCARPET = 221, TAPESTRY = 222, BOOKSHELF = 223, PPLANK = 229, YPLANK = 234, MOSSB = 401;
  var PLANTB = {}, TREEB = {}, LIQ = {};
  function palette() {
    PLANTB = {}; TREEB = {}; LIQ = {};
    [T.TALLGRASS, T.THISTLE, T.DANDELION, T.DAFFODIL, T.BLUEBELL, T.BLOSSOM, T.FERN, 238, 239, 178].forEach(function (b) { if (b !== undefined) PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [T.LOG, T.LEAVES, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { if (b !== undefined) TREEB[b] = 1; });
    LIQ[WATER] = 1; LIQ[T.LAVA !== undefined ? T.LAVA : 52] = 1;
  }
  function naturalTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || LIQ[b]) continue;
      return y;
    }
    return 0;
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
  function packSites() {
    var out = [];
    var names = ['__lochCrannog376', '__outerTemple376', '__scottishHarbour375', '__stoneCircleCairn375', '__outerCitadel375', '__oakVillage374',
      '__snowdoniaVillages373', '__juniperCrofts373', '__pinkWoodsSanctuary374', '__iceWallGate374', '__yewElderShrine373', '__highlandCastlesBlocks372',
      '__blackCastleBlocks372', '__naturalCaves372', '__celticStonework373', '__coastalStacks375', '__ukRiversLochs374'];
    for (var i = 0; i < names.length; i++) {
      try {
        var A = WIN[names[i]]; if (!A) continue;
        var st = typeof A.stats === 'function' ? A.stats() : A;
        var list = [];
        if (st.site && st.site.length >= 2) list.push(st.site);
        if (st.sites && st.sites.length) for (var j = 0; j < st.sites.length; j++) list.push(st.sites[j]);
        for (var q = 0; q < list.length; q++) {
          var s = list[q];
          if (!s) continue;
          if (s.length >= 2 && typeof s[0] === 'number') out.push([s[0], s[s.length >= 3 ? 2 : 1]]);
          else if (typeof s.x === 'number') out.push([s.x, s.z]);
        }
      } catch (_) {}
    }
    return out;
  }
  function spawnXZ() {
    try { var dm = WIN.__discMap364; if (discOn() && dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s) return [s[0], s[2]]; } } catch (_) {}
    try { var g = gv('g9spawn'); if (g && g.length >= 3) return [g[0], g[2]]; } catch (_) {}
    try { var P0 = gv('P'); if (P0) return [P0.x, P0.z]; } catch (_) {}
    return null;
  }
  function onRoad(x, z) {
    try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {}
    return false;
  }
  function packBusy(x, z) {
    var apis = [['__outerContinents370', 'isOnTrail'], ['__outerContinents370', 'isRiver'], ['__blackCastleLava369', 'isLava'], ['__outerRealms371', 'isMonolith'],
      ['__ukRoads368', 'isOnTrail'], ['__highlandGlens363', 'isRiver'], ['__ukRiversLochs374', 'isRiver'], ['__ukRiversLochs374', 'isLoch'],
      ['__ukRiversLochs374', 'isWaterfall'], ['__celticStonework373', 'isStonework'], ['__celticStonework373', 'isBridge'],
      ['__naturalCaves372', 'isCaveMouth'], ['__coastalStacks375', 'isSeaStack'], ['__coastalStacks375', 'isSerac']];
    for (var i = 0; i < apis.length; i++) {
      try { var A = WIN[apis[i][0]]; if (A && typeof A[apis[i][1]] === 'function' && A[apis[i][1]](x, z)) return true; } catch (_) {}
    }
    return false;
  }
  function regionAt(x, z) { try { return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) { return ''; } }

  var CS = [], SP = null, PS = [];
  var FOOTX = 29, ZMIN = -48, ZMAX = 40;   /* local footprint including approach path */
  function l2wSite(cx, cz, face, lx, lz) {
    if (face === 'n') return [cx + lx, cz + lz];
    if (face === 's') return [cx - lx, cz - lz];
    if (face === 'e') return [cx - lz, cz + lx];
    return [cx + lz, cz - lx];
  }
  function clearOfCastles(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < CS.length; i++) { var d = Math.hypot(cx - CS[i].x, cz - CS[i].z); if (d < m) m = d; }
    return m;
  }
  function clearOfPacks(cx, cz) {
    var m = Infinity;
    for (var i = 0; i < PS.length; i++) { var d = Math.hypot(cx - PS[i][0], cz - PS[i][1]); if (d < m) m = d; }
    return m;
  }
  function spawnDist(cx, cz) { return SP ? Math.hypot(cx - SP[0], cz - SP[1]) : Infinity; }
  function insideStoredFoot(cx, cz, face) {
    if (U.mapMode === 'disc') return true;
    var corners = [[-FOOTX - 2, ZMIN - 2], [FOOTX + 2, ZMIN - 2], [-FOOTX - 2, ZMAX + 2], [FOOTX + 2, ZMAX + 2]];
    for (var i = 0; i < 4; i++) {
      var w = l2wSite(cx, cz, face, corners[i][0], corners[i][1]);
      if (!inStored(w[0], w[1])) return false;
    }
    return true;
  }
  function fastTop(x, z) {
    if (U.mapMode === 'disc') {
      try {
        var dm = WIN.__discMap364;
        if (dm && typeof dm.sample === 'function') {
          var sm = dm.sample(x, z);
          if (sm && typeof sm.h === 'number') {
            var y0 = Math.round(SEA + sm.h);
            return { y: y0, water: !!(sm.void || sm.h <= 0 || y0 <= SEA), lava: false };
          }
        }
      } catch (_) {}
    }
    var t = naturalTop(x, z);
    var tb = getv(x, t, z);
    return { y: t, water: (t <= SEA || getv(x, t + 1, z) === WATER), lava: (tb === (T.LAVA !== undefined ? T.LAVA : 52)) };
  }
  function siteEval(cx, cz, face) {
    var pre = [[0, 0], [-FOOTX, ZMIN], [FOOTX, ZMIN], [-FOOTX, ZMAX], [FOOTX, ZMAX]];
    for (var pi = 0; pi < pre.length; pi++) {
      var pw = l2wSite(cx, cz, face, pre[pi][0], pre[pi][1]);
      var pft = fastTop(pw[0], pw[1]);
      if (pft.lava || pft.water) return null;
      if (onRoad(pw[0], pw[1]) || packBusy(pw[0], pw[1])) return null;
    }
    var tops = [];
    var step = (U.mapMode === 'disc') ? 12 : 8;
    for (var a = -FOOTX; a <= FOOTX; a += step) for (var b = ZMIN; b <= ZMAX; b += step) {
      var w = l2wSite(cx, cz, face, a, b), x = w[0], z = w[1];
      var ft = fastTop(x, z);
      if (ft.lava || ft.water) return null;
      if (onRoad(x, z) || packBusy(x, z)) return null;
      tops.push(ft.y);
    }
    tops.sort(function (p, q) { return p - q; });
    var med = tops[Math.floor(tops.length / 2)];
    var lo = tops[Math.floor(tops.length * 0.1)], hi = tops[Math.floor(tops.length * 0.9)];
    var rough = hi - lo;
    var score = rough * 3 + Math.max(0, med - 58) * 2 + Math.max(0, (SEA + 2) - med) * 3;
    return { score: score, med: med, rough: rough };
  }

  var FACE = 'n', SCAN = null, SCAN_TIMER = 0;
  function initScan() {
    CS = castles(); SP = spawnXZ(); PS = packSites();
    var bases = [];
    if (discOn()) {
      U.mapMode = 'disc';
      var c = discCenter(), s = discScale();
      for (var lx = -260; lx <= 280; lx += 24) for (var lz = -960; lz <= -500; lz += 24) {
        bases.push({ x: Math.round(c[0] + lx * s), z: Math.round(c[1] + lz * s) });
      }
    } else {
      U.mapMode = 'fallback';
      for (var gx = 8; gx <= W - 9; gx += 6) for (var gz = 8; gz <= D - 9; gz += 6) bases.push({ x: gx, z: gz });
    }
    SCAN = { bases: bases, idx: 0, pass: 0, best: null, bestScore: Infinity };
  }
  function stepScan(budgetMs) {
    if (!SCAN) initScan();
    var faces = ['n', 'e', 's', 'w'];
    var t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
    while (SCAN) {
      if (SCAN.idx >= SCAN.bases.length) {
        if (SCAN.pass === 0 && !SCAN.best) {
          SCAN.pass = 1; SCAN.idx = 0;
        } else {
          var best = SCAN.best;
          U.placementMode = best ? ((SCAN.pass === 0 ? 'highland_' : 'relaxed_') + U.mapMode) : 'none';
          SCAN = null;
          if (!best) return { done: true, site: null };
          FACE = best.face;
          U.facing = FACE;
          U.region = U.mapMode === 'disc' ? regionAt(best.x, best.z) : 'fallback_highland';
          U.minSpawnDist = +spawnDist(best.x, best.z).toFixed(1);
          var cc = clearOfCastles(best.x, best.z);
          U.minCastleClearance = isFinite(cc) ? +cc.toFixed(1) : null;
          var pc = clearOfPacks(best.x, best.z);
          U.minPackDist = isFinite(pc) ? +pc.toFixed(1) : null;
          U.siteMedian = best.ev ? best.ev.med : null;
          return { done: true, site: [best.x, best.z] };
        }
      }
      var bx = SCAN.bases[SCAN.idx].x, bz = SCAN.bases[SCAN.idx].z;
      SCAN.idx++;
      if (spawnDist(bx, bz) < (U.mapMode === 'disc' ? 120 : 78)) continue;
      if (clearOfCastles(bx, bz) < 36 + 30) continue;
      if (SCAN.pass === 0) {
        if (clearOfPacks(bx, bz) < 70) continue;
        if (U.mapMode === 'disc' && regionAt(bx, bz) !== 'scots_pine') continue;
      }
      var cft = fastTop(bx, bz);
      if (cft.water || cft.lava) continue;
      for (var f = 0; f < 4; f++) {
        var face = faces[f];
        if (!insideStoredFoot(bx, bz, face)) continue;
        var ev = siteEval(bx, bz, face);
        if (!ev) continue;
        var sc = SCAN.pass === 0 ? (ev.score + f * 0.01) : ev.score;
        SCAN.found = (SCAN.found || 0) + 1;
        if (sc < SCAN.bestScore) { SCAN.bestScore = sc; SCAN.best = { x: bx, z: bz, face: face, ev: ev }; }
      }
      if (SCAN.pass === 0 && SCAN.best && (SCAN.bestScore <= 3 || SCAN.found >= 24)) {
        SCAN.idx = SCAN.bases.length;
        continue;
      }
      if (budgetMs > 0 && typeof performance !== 'undefined' && (performance.now() - t0) >= budgetMs) {
        return { done: false, site: null };
      }
    }
    return { done: true, site: null };
  }
  function chooseSite() {
    SCAN = null;
    return stepScan(0).site;
  }
  function l2w(lx, lz) { return l2wSite(CX, CZ, FACE, lx, lz); }

  /* ---------- blueprint (local coords; y relative to the hall floor block FY) ----------
     +z local is the front (grand entry portal and approach path), -z local is the back.
     Hall interior x -18..18, z -22..14. Dividing wall z -24..-23. Lord's chamber interior x -18..18, z -40..-25.
     Upper level floor blocks at y 16 (gallery and chamber). Hall ceiling beams at y 24. */
  var PLAN = new Map(), KIND = new Map();
  function lk(x, y, z) { return x + ',' + y + ',' + z; }
  function S(x, y, z, b, kind) { var k = lk(x, y, z); PLAN.set(k, b); KIND.set(k, kind || 'misc'); }
  function G(x, y, z) { return PLAN.get(lk(x, y, z)); }
  function box(x0, x1, y0, y1, z0, z1, b, kind) { for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) S(x, y, z, b, kind); }
  function clr(x0, x1, y0, y1, z0, z1) { box(x0, x1, y0, y1, z0, z1, 0, 'air'); }

  var HX = 18, FZ = 14, BZ = -22;          /* hall interior extents */
  var UP = 16;                             /* upper floor block level */
  var CEIL = 24;                           /* hall ceiling beam level */
  var CCEIL = 27;                          /* chamber ceiling beam level */

  function stoneMix(x, y, z) { var h = hsh(x * 3 + y, z * 3 - y, 11); return h > 0.985 ? MBRICK : (h > 0.84 ? COBBLE : (h > 0.68 ? STONE : SBRICK)); }
  function flag(x, z) { var h = hsh(x, z, 21); var chk = ((x + z) & 1); return h > 0.9 ? COBBLE : (chk ? SBRICK : (h > 0.5 ? STONE : SBRICK)); }
  function panel(x, y, z) { var h = hsh(x + z, y, 31); return h > 0.8 ? YEW : (h > 0.35 ? YPLANK : 141); }

  /* rugs: returns block or null */
  function rugHall(x, z) {
    var ax = Math.abs(x);
    if (ax > 10 || z < 4 || z > 13) return null;
    var ex = 10 - ax, ez = Math.min(z - 4, 13 - z);
    var e = Math.min(ex, ez);
    if (e === 0) return YPLANK;                 /* dark outer border */
    if (e === 1) return WOOLYELLOW;             /* gold band */
    if (e === 2) return RCARPET;
    var dx = ax, dz = Math.abs(z - 8.5);
    var d = dx + dz;
    if (d < 2) return WOOLYELLOW;
    if (d < 3.5) return RCARPET;
    if (d < 4.5) return WOOLYELLOW;
    if ((ax % 4 === 0) && (z % 3 === 0)) return WOOLYELLOW;
    if ((ax % 4 === 2) && (z % 3 === 1)) return TAPESTRY;
    return RCARPET;
  }
  function rugChamber(x, z) {
    var ax = Math.abs(x);
    if (ax > 8 || z < -37 || z > -28) return null;
    var e = Math.min(8 - ax, Math.min(z + 37, -28 - z));
    if (e === 0) return YPLANK;
    if (e === 1) return WOOLYELLOW;
    if (e === 2) return RCARPET;
    var d = ax + Math.abs(z + 32.5);
    if (d < 2) return WOOLYELLOW;
    if (d < 3.5) return TAPESTRY;
    if (d < 4.5) return WOOLYELLOW;
    if ((ax % 3 === 0) && ((z + 40) % 3 === 0)) return WOOLYELLOW;
    return RCARPET;
  }
  function rugSmall(x, z, cx, cz, rx, rz) {
    var ax = Math.abs(x - cx), az = Math.abs(z - cz);
    if (ax > rx || az > rz) return null;
    var e = Math.min(rx - ax, rz - az);
    if (e === 0) return YPLANK;
    if (e === 1) return WOOLYELLOW;
    if ((ax + az) % 3 === 0) return WOOLYELLOW;
    return RCARPET;
  }

  function banner(face, a0, z0, x0, top, bot, base, accent) {
    /* tall hanging clan banner, 5 wide, gold trim, diamond emblem, pointed tail */
    for (var i = 0; i < 5; i++) {
      for (var y = bot - 2; y <= top; y++) {
        var b = 0;
        if (y >= bot) {
          var edge = (i === 0 || i === 4);
          if (edge || y === top || y === bot) b = WOOLYELLOW;
          else {
            b = base;
            var cy = Math.round((top + bot) / 2);
            var dist = Math.abs(i - 2) + Math.abs(y - cy);
            if (dist === 2) b = WOOLYELLOW;
            else if (dist < 2) b = accent;
            if (dist === 0) b = WOOLYELLOW;
          }
        } else if (y === bot - 1 && i >= 1 && i <= 3) b = (i === 2) ? WOOLYELLOW : base;
        else if (y === bot - 2 && i === 2) b = base;
        if (!b) continue;
        if (face === 'x') S(x0, y, a0 + i, b, 'banner'); else S(a0 + i, y, z0, b, 'banner');
      }
    }
    for (var r = -1; r <= 5; r++) { if (face === 'x') S(x0, top + 1, a0 + r, YEW, 'banner'); else S(a0 + r, top + 1, z0, YEW, 'banner'); }
  }

  function sconce(x, y, z, kind) { S(x, y, z, YEW, kind || 'sconce'); S(x, y + 1, z, GLOW, kind || 'sconce'); }

  function plant(x, y, z, pot, big) {
    S(x, y, z, pot, 'plant');
    S(x, y + 1, z, MOSSB, 'plant');
    if (big) { S(x, y + 2, z, LEAVES, 'plant'); S(x + 1, y + 1, z, MOSSB, 'plant'); S(x - 1, y + 1, z, MOSSB, 'plant'); S(x, y + 1, z + 1, MOSSB, 'plant'); S(x, y + 1, z - 1, MOSSB, 'plant'); }
  }

  function knight(cx, cz, face) {
    /* face: +1 faces +z, -1 faces -z. Pedestal 5 wide x 4 deep, statue of iron/stone armour */
    var z0 = cz - 1, z1 = cz + 2;
    for (var x = cx - 2; x <= cx + 2; x++) for (var z = z0; z <= z1; z++) {
      var edge = (x === cx - 2 || x === cx + 2 || z === z0 || z === z1);
      S(x, 1, z, edge ? SBRICK : COBBLE, 'statue');
    }
    for (var x2 = cx - 1; x2 <= cx + 1; x2++) for (var z2 = cz; z2 <= cz + 1; z2++) S(x2, 2, z2, SBRICK, 'statue');
    var f = face > 0 ? cz + 1 : cz;   /* front row */
    var bk = face > 0 ? cz : cz + 1;
    /* legs */
    S(cx - 1, 3, cz, IRONB, 'statue'); S(cx + 1, 3, cz, IRONB, 'statue'); S(cx - 1, 3, cz + 1, IRONB, 'statue'); S(cx + 1, 3, cz + 1, IRONB, 'statue');
    S(cx - 1, 4, cz, IRONB, 'statue'); S(cx + 1, 4, cz, IRONB, 'statue'); S(cx - 1, 4, cz + 1, STONE, 'statue'); S(cx + 1, 4, cz + 1, STONE, 'statue');
    /* feet */
    S(cx - 1, 3, f, STONE, 'statue'); S(cx + 1, 3, f, STONE, 'statue');
    /* hips and torso */
    for (var x3 = cx - 1; x3 <= cx + 1; x3++) { S(x3, 5, cz, IRONB, 'statue'); S(x3, 5, cz + 1, IRONB, 'statue'); }
    S(cx, 5, cz, GOLDB, 'statue');
    for (var y = 6; y <= 8; y++) for (var x4 = cx - 1; x4 <= cx + 1; x4++) { S(x4, y, cz, IRONB, 'statue'); S(x4, y, cz + 1, y === 7 ? STONE : IRONB, 'statue'); }
    S(cx, 7, f, GOLDB, 'statue');
    /* shoulders and arms */
    for (var y2 = 6; y2 <= 8; y2++) { S(cx - 2, y2, cz, STONE, 'statue'); S(cx + 2, y2, cz, STONE, 'statue'); S(cx - 2, y2, cz + 1, STONE, 'statue'); S(cx + 2, y2, cz + 1, STONE, 'statue'); }
    S(cx - 2, 8, cz, STONE, 'statue'); S(cx + 2, 8, cz, STONE, 'statue');
    /* gorget, helmet */
    S(cx, 9, cz, IRONB, 'statue'); S(cx, 9, cz + 1, IRONB, 'statue');
    for (var y3 = 10; y3 <= 11; y3++) { S(cx, y3, cz, IRONB, 'statue'); S(cx, y3, cz + 1, IRONB, 'statue'); S(cx - 1, y3, cz, STONE, 'statue'); S(cx + 1, y3, cz, STONE, 'statue'); S(cx - 1, y3, cz + 1, STONE, 'statue'); S(cx + 1, y3, cz + 1, STONE, 'statue'); }
    S(cx, 10, f, y3 ? IRONB : IRONB, 'statue');
    S(cx, 12, cz, IRONB, 'statue'); S(cx, 12, cz + 1, STONE, 'statue');
    S(cx, 13, cz, GOLDB, 'statue'); /* crest */
    /* sword held point down in front */
    for (var y4 = 3; y4 <= 6; y4++) S(cx + 2, y4, f, STONE, 'statue');
    S(cx + 2, 7, f, GOLDB, 'statue');
    void bk;
  }

  function noble(cx, cz, robe, trim) {
    /* stone lord/lady statue on stepped pedestal, facing +z */
    for (var x = cx - 1; x <= cx + 1; x++) for (var z = cz - 1; z <= cz + 1; z++) S(x, 1, z, (x === cx && z === cz) ? SBRICK : COBBLE, 'statue');
    S(cx, 2, cz, SBRICK, 'statue'); S(cx - 1, 2, cz, SBRICK, 'statue'); S(cx + 1, 2, cz, SBRICK, 'statue'); S(cx, 2, cz - 1, SBRICK, 'statue'); S(cx, 2, cz + 1, SBRICK, 'statue');
    for (var y = 3; y <= 5; y++) { S(cx, y, cz, STONE, 'statue'); S(cx - 1, y, cz, STONE, 'statue'); S(cx + 1, y, cz, STONE, 'statue'); S(cx, y, cz - 1, STONE, 'statue'); }
    S(cx, 3, cz + 1, robe, 'statue');
    for (var y2 = 6; y2 <= 8; y2++) { S(cx, y2, cz, STONE, 'statue'); }
    S(cx - 1, 6, cz, STONE, 'statue'); S(cx + 1, 6, cz, STONE, 'statue'); S(cx - 1, 7, cz, STONE, 'statue'); S(cx + 1, 7, cz, STONE, 'statue');
    S(cx, 6, cz + 1, trim, 'statue'); S(cx, 7, cz - 1, robe, 'statue');
    S(cx, 9, cz, STONE, 'statue'); S(cx, 10, cz, STONE, 'statue');
    S(cx, 11, cz, trim, 'statue');
    S(cx - 1, 10, cz, STONE, 'statue'); S(cx + 1, 10, cz, STONE, 'statue');
  }

  function chandelier(cx, cz, topY) {
    /* two-tier timber and candle chandelier hung on a solid iron chain from the ceiling beams */
    var upper = topY - 5, lower = topY - 9;
    for (var y = lower; y <= topY; y++) S(cx, y, cz, IRONB, 'chandelier');
    S(cx, topY, cz, YEW, 'chandelier');
    function tier(ty, r) {
      for (var d = 1; d <= r; d++) {
        S(cx + d, ty, cz, YEW, 'chandelier'); S(cx - d, ty, cz, YEW, 'chandelier');
        S(cx, ty, cz + d, YEW, 'chandelier'); S(cx, ty, cz - d, YEW, 'chandelier');
      }
      /* square ring linking the four arms, face-connected */
      for (var k = 1; k < r; k++) {
        S(cx + r, ty, cz + k, YEW, 'chandelier'); S(cx + r, ty, cz - k, YEW, 'chandelier');
        S(cx - r, ty, cz + k, YEW, 'chandelier'); S(cx - r, ty, cz - k, YEW, 'chandelier');
        S(cx + k, ty, cz + r, YEW, 'chandelier'); S(cx - k, ty, cz + r, YEW, 'chandelier');
        S(cx + k, ty, cz - r, YEW, 'chandelier'); S(cx - k, ty, cz - r, YEW, 'chandelier');
      }
      S(cx + r, ty, cz + r, YEW, 'chandelier'); S(cx - r, ty, cz + r, YEW, 'chandelier');
      S(cx + r, ty, cz - r, YEW, 'chandelier'); S(cx - r, ty, cz - r, YEW, 'chandelier');
      var tips = [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]];
      for (var i = 0; i < tips.length; i++) {
        S(cx + tips[i][0], ty + 1, cz + tips[i][1], WOOL, 'chandelier');
        S(cx + tips[i][0], ty + 2, cz + tips[i][1], GLOW, 'chandelier');
      }
      S(cx, ty - 1, cz, GOLDB, 'chandelier');
    }
    tier(upper, 3);
    tier(lower, 2);
    S(cx, lower - 1, cz, GOLDB, 'chandelier');
    S(cx, lower - 2, cz, GLOW, 'chandelier');
  }

  function buildHall() {
    /* floors */
    for (var x = -HX; x <= HX; x++) for (var z = BZ; z <= FZ; z++) {
      var r = rugHall(x, z);
      S(x, 0, z, r === null ? flag(x, z) : r, r === null ? 'floor' : 'rug');
    }
    /* side rugs near walls */
    for (var x2 = -HX; x2 <= HX; x2++) for (var z2 = BZ; z2 <= FZ; z2++) {
      var s1 = rugSmall(x2, z2, -15, 6, 2, 4); if (s1 !== null && Math.abs(x2) > 10) S(x2, 0, z2, s1, 'rug');
      var s2 = rugSmall(x2, z2, 15, 6, 2, 4); if (s2 !== null && Math.abs(x2) > 10) S(x2, 0, z2, s2, 'rug');
    }
    /* outer shell walls: x +-19..20, front z 15..16, back is dividing wall */
    for (var y = 1; y <= CEIL + 1; y++) {
      for (var z3 = BZ - 2; z3 <= FZ + 2; z3++) for (var sx = -1; sx <= 1; sx += 2) for (var w = 19; w <= 20; w++) {
        var xx = sx * w;
        var b = stoneMix(xx, y, z3);
        /* interior face: dark timber panelling up to y 20, stone above */
        if (w === 19 && y >= 1 && y <= 20) b = panel(xx, y, z3);
        if (w === 19 && (y === 1 || y === 8 || y === 15 || y === 20)) b = YEW;
        S(xx, y, z3, b, 'wall');
      }
      for (var x4 = -20; x4 <= 20; x4++) for (var zz = FZ + 1; zz <= FZ + 2; zz++) {
        var b2 = stoneMix(x4, y, zz);
        if (zz === FZ + 1 && y <= 20) b2 = panel(x4, y, zz);
        if (zz === FZ + 1 && (y === 1 || y === 8 || y === 15 || y === 20)) b2 = YEW;
        S(x4, y, zz, b2, 'wall');
      }
    }
    /* columns: stone brick piers along both sides */
    var CZ_LIST = [11, 4, -3, -10, -17];
    for (var c = 0; c < CZ_LIST.length; c++) for (var s2 = -1; s2 <= 1; s2 += 2) {
      var px = s2 * 13;
      for (var x5 = px - 1; x5 <= px; x5++) for (var z5 = CZ_LIST[c] - 1; z5 <= CZ_LIST[c]; z5++) for (var y5 = 1; y5 <= CEIL - 1; y5++) {
        var cb = (y5 <= 2 || y5 >= CEIL - 2) ? COBBLE : ((y5 % 5 === 0) ? STONE : SBRICK);
        S(x5, y5, z5, cb, 'column');
      }
      /* base and capital trim */
      for (var x6 = px - 1; x6 <= px; x6++) for (var z6 = CZ_LIST[c] - 1; z6 <= CZ_LIST[c]; z6++) { S(x6, 1, z6, COBBLE, 'column'); S(x6, CEIL - 1, z6, STONE, 'column'); }
    }
    /* ceiling: coffered beams */
    for (var x7 = -HX; x7 <= HX; x7++) for (var z7 = BZ; z7 <= FZ; z7++) {
      var beam = (x7 % 4 === 0) || ((z7 - 2) % 4 === 0);
      S(x7, CEIL, z7, beam ? YEW : (((x7 + z7) & 1) ? YPLANK : 141), 'ceiling');
      S(x7, CEIL + 1, z7, beam ? YPLANK : SLATE, 'roof');
    }
    /* pitched slate roof above */
    for (var L = 0; L <= 11; L++) {
      var yR = CEIL + 2 + L;
      for (var x8 = -21 + L; x8 <= 21 - L; x8++) for (var z8 = BZ - 2; z8 <= FZ + 2; z8++) {
        if (yR > 46) break;
        var edge = (x8 === -21 + L || x8 === 21 - L);
        if (L === 11) { S(x8, yR, z8, Math.abs(x8) <= 1 ? YEW : SLATE, 'roof'); continue; }
        S(x8, yR, z8, SLATE, 'roof');
        if (!edge && L < 10) S(x8, yR, z8, SLATE, 'roof');
      }
    }
  }
  function DEEP() { return 228; }

  function buildStairs() {
    /* central grand staircase: 8 steps rising toward -z, x -4..4, red carpet runner x -1..1 */
    for (var k = 1; k <= 8; k++) {
      var z = 3 - k;
      for (var x = -4; x <= 4; x++) {
        for (var y = 1; y <= k; y++) S(x, y, z, y === k ? ((x >= -1 && x <= 1) ? RCARPET : (Math.abs(x) === 4 ? COBBLE : SBRICK)) : stoneMix(x, y, z), 'stair');
        if (k >= 1 && Math.abs(x) === 2) S(x, k, z, WOOLYELLOW, 'stair');
      }
    }
    /* landing y top 8, z -6..-10, x -6..6 */
    for (var x2 = -6; x2 <= 6; x2++) for (var z2 = -10; z2 <= -6; z2++) {
      for (var y2 = 1; y2 <= 8; y2++) S(x2, y2, z2, y2 === 8 ? ((Math.abs(x2) <= 1) ? RCARPET : SBRICK) : stoneMix(x2, y2, z2), 'stair');
    }
    /* split staircases left and right: 8 steps rising outward */
    for (var s = -1; s <= 1; s += 2) {
      for (var k2 = 1; k2 <= 8; k2++) {
        var xx = s * (6 + k2);
        for (var z3 = -9; z3 <= -7; z3++) for (var y3 = 1; y3 <= 8 + k2; y3++) {
          var top = y3 === 8 + k2;
          var b = top ? ((z3 === -8) ? RCARPET : SBRICK) : stoneMix(xx, y3, z3);
          S(xx, y3, z3, b, 'stair');
        }
      }
      /* side gallery x s*15..s*18, z -22..-6 at UP */
      for (var x3 = 15; x3 <= 18; x3++) for (var z4 = -22; z4 <= -6; z4++) S(s * x3, UP, z4, ((x3 + z4) & 1) ? YPLANK : PLANK, 'gallery');
      /* support arches under side gallery: posts */
      for (var z5 = -20; z5 <= -11; z5 += 4) for (var y5 = 1; y5 < UP; y5++) S(s * 15, y5, z5, y5 % 4 === 0 ? YEW : SBRICK, 'gallery');
    }
    /* back upper gallery x -18..18, z -22..-17 */
    for (var x4 = -18; x4 <= 18; x4++) for (var z6 = -22; z6 <= -17; z6++) S(x4, UP, z6, ((x4 + z6) & 1) ? YPLANK : PLANK, 'gallery');
    /* gallery support columns */
    for (var x5 = -12; x5 <= 12; x5 += 6) for (var y6 = 9; y6 < UP; y6++) { S(x5, y6, -17, SBRICK, 'gallery'); }
    /* connect landing mass to back wall under gallery: solid wall already */

    /* banisters: central stair sides x +-5 */
    for (var s3 = -1; s3 <= 1; s3 += 2) {
      for (var k3 = 1; k3 <= 8; k3++) {
        var zz = 3 - k3;
        S(s3 * 5, k3 + 1, zz, YEW, 'banister');
        S(s3 * 5, k3 + 2, zz, YPLANK, 'banister');
      }
      /* newel posts at foot of central stair with brazier */
      for (var y7 = 1; y7 <= 4; y7++) S(s3 * 5, y7, 3, y7 === 1 ? COBBLE : SBRICK, 'banister');
      S(s3 * 5, 5, 3, GLOW, 'banister');
      /* landing side rails */
      for (var z7 = -10; z7 <= -6; z7++) { if (z7 >= -9 && z7 <= -7) continue; S(s3 * 6, 9, z7, YEW, 'banister'); S(s3 * 6, 10, z7, YPLANK, 'banister'); }
      /* split stair outer banister on the hall side z -6 and inner z -10 */
      for (var k4 = 0; k4 <= 8; k4++) {
        var xs = s3 * (6 + k4);
        var topY = 8 + k4;
        if (k4 === 0) continue;
        S(xs, topY + 1, -6, YEW, 'banister');
        S(xs, topY + 2, -6, YPLANK, 'banister');
        S(xs, topY + 1, -10, YEW, 'banister');
        S(xs, topY + 2, -10, YPLANK, 'banister');
      }
      /* newel at split stair foot on landing edge */
      S(s3 * 6, 9, -6, SBRICK, 'banister'); S(s3 * 6, 10, -6, SBRICK, 'banister'); S(s3 * 6, 11, -6, GLOW, 'banister');
      S(s3 * 6, 9, -10, SBRICK, 'banister'); S(s3 * 6, 10, -10, SBRICK, 'banister'); S(s3 * 6, 11, -10, GLOW, 'banister');
      /* newel at top of split stair */
      S(s3 * 15, UP + 1, -6, SBRICK, 'banister'); S(s3 * 15, UP + 2, -6, GLOW, 'banister');
    }
    /* gallery railings overlooking the hall */
    for (var x6 = -14; x6 <= 14; x6++) {
      if (Math.abs(x6) <= 2) continue; /* keep centre open visually? no, rail is fine but leave gap for view */
      S(x6, UP + 1, -17, YEW, 'banister');
      if ((x6 & 1) === 0) S(x6, UP + 2, -17, YPLANK, 'banister');
    }
    for (var s4 = -1; s4 <= 1; s4 += 2) for (var z8 = -16; z8 <= -10; z8++) {
      S(s4 * 15, UP + 1, z8, YEW, 'banister');
      if ((z8 & 1) === 0) S(s4 * 15, UP + 2, z8, YPLANK, 'banister');
    }
  }

  function buildDividingWall() {
    /* wall between hall and chamber, z -24..-23 */
    for (var x = -18; x <= 18; x++) for (var z = -24; z <= -23; z++) for (var y = 1; y <= CCEIL + 2; y++) {
      var b = stoneMix(x, y, z);
      if (z === -23 && y <= 15) b = panel(x, y, z);
      if (z === -23 && (y === 8 || y === 15)) b = YEW;
      S(x, y, z, b, 'wall');
    }
    /* grand arched timber double doors on the upper gallery: opening x -2..1, y 17..22 */
    for (var x2 = -2; x2 <= 1; x2++) for (var z2 = -24; z2 <= -23; z2++) for (var y2 = 17; y2 <= 21; y2++) S(x2, y2, z2, 0, 'air');
    for (var z3 = -24; z3 <= -23; z3++) { S(-1, 22, z3, 0, 'air'); S(0, 22, z3, 0, 'air'); }
    /* door frame and open door leaves folded to the sides */
    for (var z4 = -24; z4 <= -23; z4++) {
      for (var y3 = 17; y3 <= 22; y3++) { S(-3, y3, z4, YEW, 'door'); S(2, y3, z4, YEW, 'door'); }
      for (var x3 = -3; x3 <= 2; x3++) S(x3, 23, z4, YEW, 'door');
      S(-2, 22, z4, YEW, 'door'); S(1, 22, z4, YEW, 'door');
      S(-4, 23, z4, YEW, 'door'); S(3, 23, z4, YEW, 'door');
      /* open leaves */
      for (var y4 = 17; y4 <= 21; y4++) { S(-2, y4, -22, YPLANK, 'door'); S(1, y4, -22, YPLANK, 'door'); }
      S(-2, 19, -22, GOLDB, 'door'); S(1, 19, -22, GOLDB, 'door');
    }
    /* tall gridded window above the doors, hall side */
    for (var x4 = -3; x4 <= 2; x4++) for (var y5 = 25; y5 <= 0; y5++) {}
    for (var z5 = -24; z5 <= -23; z5++) for (var x5 = -3; x5 <= 2; x5++) for (var y6 = 25; y6 <= 0 + 30; y6++) {
      if (y6 > 30) break;
      var mull = (x5 === -1 || x5 === 0) ? false : false;
      var b3 = ((x5 + 3) % 2 === 0 || (y6 - 25) % 2 === 0) ? YEW : GLASS;
      if (x5 === -3 || x5 === 2 || y6 === 25 || y6 === 30) b3 = YEW;
      S(x5, y6, z5, b3, 'window');
      void mull;
    }
    /* pointed arch crown over window */
    for (var z6 = -24; z6 <= -23; z6++) { S(-2, 31, z6, YEW, 'window'); S(-1, 31, z6, GLASS, 'window'); S(0, 31, z6, GLASS, 'window'); S(1, 31, z6, YEW, 'window'); S(-1, 32, z6, YEW, 'window'); S(0, 32, z6, YEW, 'window'); }
  }

  function chamberFloor(x, z) {
    var r = rugChamber(x, z);
    if (r !== null) return [r, 'rug'];
    var s1 = rugSmall(x, z, -14, -27, 3, 2); if (s1 !== null) return [s1, 'rug'];
    var s2 = rugSmall(x, z, 14, -27, 3, 2); if (s2 !== null) return [s2, 'rug'];
    var s3 = rugSmall(x, z, -14, -38, 3, 2); if (s3 !== null) return [s3, 'rug'];
    var s4 = rugSmall(x, z, 14, -38, 3, 2); if (s4 !== null) return [s4, 'rug'];
    var h = hsh(x, z, 41);
    var board = ((z % 3) === 0) ? YPLANK : (h > 0.7 ? PPLANK : PLANK);
    return [board, 'floor'];
  }

  function bookshelfWall(axis, fixed, a0, a1, y0, y1, face) {
    /* axis 'x': shelves run along x at z=fixed; axis 'z': run along z at x=fixed */
    for (var a = a0; a <= a1; a++) for (var y = y0; y <= y1; y++) {
      var frame = (y === y0 || y === y1 || ((a - a0) % 4 === 0) || a === a1);
      var b = frame ? YEW : BOOKSHELF;
      if (!frame && hsh(a, y, 51) > 0.85) b = BOOKSHELF;
      if (axis === 'x') S(a, y, fixed, b, 'bookshelf'); else S(fixed, y, a, b, 'bookshelf');
    }
    void face;
  }

  function painting(axis, fixed, a0, y0, w, h, scene) {
    /* framed voxel mosaic. axis 'x' means painting lies in x-y plane at z=fixed */
    for (var i = -1; i <= w; i++) for (var j = -1; j <= h; j++) {
      var frame = (i === -1 || i === w || j === -1 || j === h);
      var b;
      if (frame) b = ((i + j) & 1) ? GOLDB : YEW;
      else {
        var u = i / Math.max(1, w - 1), v = j / Math.max(1, h - 1);
        if (scene === 0) {
          /* highland glen: sky, hills, loch */
          b = v > 0.62 ? WOOLBLUE : (v > 0.45 ? WOOL : (v > 0.25 ? MOSSB : (v > 0.12 ? TAPESTRY : MOSS)));
          if (v > 0.62 && (i === 1 || i === w - 2) && j === h - 2) b = WOOL;
          if (v > 0.45 && v <= 0.62 && (i % 3 === 1)) b = MBRICK;
          if (u > 0.4 && u < 0.6 && v <= 0.45 && v > 0.2) b = WOOLBLUE;
        } else {
          /* castle on a hill at dusk */
          b = v > 0.6 ? WOOLAMBER : (v > 0.42 ? WOOLYELLOW : (v > 0.2 ? MOSSB : PEAT));
          if (v > 0.42 && v <= 0.7 && u > 0.35 && u < 0.65) b = STONE;
          if (v > 0.7 && u > 0.45 && u < 0.55) b = STONE;
        }
      }
      if (axis === 'x') S(a0 + i, y0 + j, fixed, b, 'painting'); else S(fixed, y0 + j, a0 + i, b, 'painting');
    }
  }

  function chair(x, z, face) {
    /* high-backed carved chair. face: direction the chair faces along z (+1 faces +z) */
    S(x, UP + 1, z, YPLANK, 'chair');
    var bz = z - face;
    for (var y = UP + 1; y <= UP + 3; y++) S(x, y, bz, y === UP + 3 ? YEW : YPLANK, 'chair');
    S(x, UP + 4, z, 0, 'air');
    S(x, UP + 4, bz, YEW, 'chair');
  }

  function table(x0, x1, z0, z1) {
    for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) {
      var leg = (x === x0 || x === x1) && (z === z0 || z === z1);
      if (leg) S(x, UP + 1, z, YEW, 'table');
      S(x, UP + 2, z, ((x + z) & 1) ? PLANK : PPLANK, 'table');
    }
  }
  function candles(x, y, z, n) {
    S(x, y, z, YEW, 'candle');
    S(x, y + 1, z, GLOW, 'candle');
    if (n > 1) { S(x + 1, y, z, WOOL, 'candle'); S(x + 1, y + 1, z, GLOW, 'candle'); }
    if (n > 2) { S(x, y, z + 1, WOOL, 'candle'); S(x, y + 1, z + 1, GLOW, 'candle'); S(x, y + 2, z, GLOW, 'candle'); }
  }

  function buildChamber() {
    /* floor at UP */
    for (var x = -HX; x <= HX; x++) for (var z = -40; z <= -25; z++) {
      var f = chamberFloor(x, z);
      S(x, UP, z, f[0], f[1]);
      /* solid fill below upper floor so the chamber is supported and the lower back is solid stone */
      for (var y = 0; y < UP; y++) if (G(x, y, z) === undefined) S(x, y, z, y === 0 ? SBRICK : stoneMix(x, y, z), 'fill');
    }
    /* walls: side x +-19..20, back z -41..-42, from y 0 up */
    for (var y2 = 1; y2 <= CCEIL + 1; y2++) {
      for (var z2 = -42; z2 <= -23; z2++) for (var s = -1; s <= 1; s += 2) for (var w = 19; w <= 20; w++) {
        var xx = s * w;
        var b = stoneMix(xx, y2, z2);
        if (w === 19 && y2 >= UP + 1 && y2 <= CCEIL - 1) b = panel(xx, y2, z2);
        if (w === 19 && (y2 === UP + 1 || y2 === UP + 5 || y2 === CCEIL - 1)) b = YEW;
        S(xx, y2, z2, b, 'wall');
      }
      for (var x2 = -20; x2 <= 20; x2++) for (var zz = -42; zz <= -41; zz++) {
        var b2 = stoneMix(x2, y2, zz);
        if (zz === -41 && y2 >= UP + 1 && y2 <= CCEIL - 1) b2 = panel(x2, y2, zz);
        if (zz === -41 && (y2 === UP + 1 || y2 === UP + 5 || y2 === CCEIL - 1)) b2 = YEW;
        S(x2, y2, zz, b2, 'wall');
      }
    }
    /* stone pilasters */
    var PIL = [-40, -36, -32, -28, -25];
    for (var p = 0; p < PIL.length; p++) for (var s2 = -1; s2 <= 1; s2 += 2) for (var y3 = UP + 1; y3 <= CCEIL - 1; y3++) {
      S(s2 * 18, y3, PIL[p], (y3 % 3 === 0) ? STONE : SBRICK, 'column');
    }
    for (var x3 = -12; x3 <= 12; x3 += 6) for (var y4 = UP + 1; y4 <= CCEIL - 1; y4++) S(x3, y4, -40, (y4 % 3 === 0) ? STONE : SBRICK, 'column');
    /* ceiling beams */
    for (var x4 = -HX; x4 <= HX; x4++) for (var z4 = -40; z4 <= -25; z4++) {
      var beam = (x4 % 5 === 0) || ((z4 + 40) % 4 === 0);
      S(x4, CCEIL, z4, beam ? YEW : (((x4 + z4) & 1) ? YPLANK : 141), 'ceiling');
      S(x4, CCEIL + 1, z4, SLATE, 'roof');
    }
    /* roof over chamber */
    for (var L = 0; L <= 11; L++) {
      var yR = CCEIL + 2 + L;
      for (var x5 = -21 + L; x5 <= 21 - L; x5++) for (var z5 = -42; z5 <= -23; z5++) S(x5, yR, z5, (L === 11 && Math.abs(x5) <= 1) ? YEW : SLATE, 'roof');
    }

    /* bookshelves: back wall sections and side walls */
    bookshelfWall('x', -40, -17, -13, UP + 1, CCEIL - 1);
    bookshelfWall('x', -40, 13, 17, UP + 1, CCEIL - 1);
    bookshelfWall('z', -18, -39, -37, UP + 1, CCEIL - 1);
    bookshelfWall('z', -18, -27, -25, UP + 1, CCEIL - 1);
    bookshelfWall('z', 18, -39, -34, UP + 1, CCEIL - 1);
    bookshelfWall('z', 18, -31, -26, UP + 1, CCEIL - 1);
    bookshelfWall('z', -18, -32, -29, UP + 1, CCEIL - 1);

    /* bed against back wall, centre-right? centre: x -3..3, z -39..-35 */
    for (var x6 = -3; x6 <= 3; x6++) {
      for (var y5 = UP + 1; y5 <= UP + 4; y5++) S(x6, y5, -40, (x6 === -3 || x6 === 3 || y5 === UP + 4) ? YEW : YPLANK, 'bed');
      S(x6, UP + 5, -40, (x6 % 3 === 0) ? GOLDB : YEW, 'bed');
    }
    for (var x7 = -3; x7 <= 3; x7++) for (var z7 = -39; z7 <= -35; z7++) {
      S(x7, UP + 1, z7, YEW, 'bed');
      var b3 = z7 === -39 ? WOOL : RCARPET;
      if (z7 === -37 && (x7 === 0)) b3 = WOOLYELLOW;
      if (x7 === -3 || x7 === 3) b3 = z7 === -39 ? WOOL : RCARPET;
      S(x7, UP + 2, z7, b3, 'bed');
    }
    /* pillows */
    S(-2, UP + 3, -39, WOOL, 'bed'); S(-1, UP + 3, -39, WOOL, 'bed'); S(1, UP + 3, -39, WOOL, 'bed'); S(2, UP + 3, -39, WOOL, 'bed');
    S(0, UP + 3, -39, TAPESTRY, 'bed');
    /* footboard */
    for (var x8 = -3; x8 <= 3; x8++) S(x8, UP + 2, -35, (x8 === 0) ? GOLDB : YEW, 'bed');
    for (var x9 = -3; x9 <= 3; x9++) S(x9, UP + 1, -35, YEW, 'bed');
    /* bedside tables with candles */
    for (var s3 = -1; s3 <= 1; s3 += 2) {
      var bx = s3 * 5;
      S(bx, UP + 1, -39, YEW, 'table'); S(bx, UP + 2, -39, YPLANK, 'table');
      candles(bx, UP + 3, -39, 3);
    }

    /* central ornate chest */
    for (var x10 = -2; x10 <= 2; x10++) for (var z10 = -34; z10 <= -32; z10++) {
      var edge = (x10 === -2 || x10 === 2 || z10 === -34 || z10 === -32);
      S(x10, UP + 1, z10, edge ? YEW : CHEST, 'chest');
      S(x10, UP + 2, z10, edge ? (((x10 + z10) & 1) ? GOLDB : YEW) : YPLANK, 'chest');
    }
    S(0, UP + 1, -32, GOLDB, 'chest');
    S(0, UP + 2, -33, GOLDB, 'chest');
    S(-2, UP + 3, -33, YEW, 'chest'); S(2, UP + 3, -33, YEW, 'chest'); S(-1, UP + 3, -33, YPLANK, 'chest'); S(0, UP + 3, -33, GOLDB, 'chest'); S(1, UP + 3, -33, YPLANK, 'chest');

    /* tables and chairs: front left and front right of chamber */
    table(-16, -12, -29, -27);
    chair(-15, -30, -1); chair(-13, -30, -1);
    chair(-15, -26, 1); chair(-13, -26, 1);
    candles(-14, UP + 3, -28, 3);
    table(12, 16, -29, -27);
    chair(13, -30, -1); chair(15, -30, -1);
    chair(13, -26, 1); chair(15, -26, 1);
    candles(14, UP + 3, -28, 2);
    /* side table near bookshelves left back */
    table(-16, -13, -36, -35);
    chair(-12, -35, 1);
    candles(-15, UP + 3, -36, 2);

    /* paintings on side walls and dividing wall */
    painting('z', -18, -35, UP + 4, 5, 4, 0);
    painting('z', 18, -33, UP + 4, 0, 0, 1);
    painting('x', -24, -12, UP + 4, 5, 4, 1);
    painting('x', -24, 7, UP + 4, 5, 4, 0);

    /* mullioned windows on side walls */
    for (var s4 = -1; s4 <= 1; s4 += 2) for (var wi = 0; wi < 2; wi++) {
      var wz = wi === 0 ? -36 : -29;
      for (var dz = -1; dz <= 1; dz++) for (var y6 = UP + 3; y6 <= UP + 7; y6++) for (var w2 = 19; w2 <= 20; w2++) {
        var b4 = (dz === 0 || y6 === UP + 5) ? YEW : GLASS;
        S(s4 * w2, y6, wz + dz, b4, 'window');
      }
    }
    /* windows on back wall */
    for (var wi2 = -1; wi2 <= 1; wi2 += 2) for (var dx = -1; dx <= 1; dx++) for (var y7 = UP + 3; y7 <= UP + 7; y7++) for (var w3 = -42; w3 <= -41; w3++) {
      S(wi2 * 8 + dx, y7, w3, (dx === 0 || y7 === UP + 5) ? YEW : GLASS, 'window');
    }

    /* chandelier in chamber */
    chandelier(0, -30, CCEIL - 1);
    /* corner hanging lanterns chained to ceiling */
    var LANT = [[-15, -27], [15, -27], [-15, -38], [15, -38]];
    for (var li = 0; li < LANT.length; li++) {
      var lx = LANT[li][0], lz = LANT[li][1];
      for (var y8 = CCEIL - 3; y8 <= CCEIL - 1; y8++) S(lx, y8, lz, IRONB, 'lantern');
      S(lx, CCEIL - 4, lz, LANTERN, 'lantern');
    }
    /* wall sconces */
    sconce(-18, UP + 3, -30); sconce(18, UP + 3, -30);
    /* plants */
    plant(-17, UP + 1, -26, BRICK, true);
    plant(17, UP + 1, -26, PEATBRICK, true);
    plant(-10, UP + 1, -39, BRICK, false);
    plant(10, UP + 1, -39, PEATBRICK, false);
    plant(17, UP + 1, -39, BRICK, true);
  }

  function buildDecor() {
    /* hall chandeliers */
    chandelier(0, 8, CEIL - 1);
    chandelier(0, -13, CEIL - 1);
    /* banners on side walls between columns */
    var BZ_LIST = [7, 0, -7, -14];
    var cols = [[RCARPET, WOOLYELLOW], [WOOLBLUE, WOOLYELLOW], [MOSSB, WOOLYELLOW], [TAPESTRY, WOOLYELLOW]];
    for (var i = 0; i < BZ_LIST.length; i++) {
      banner('x', BZ_LIST[i] - 1, 0, -18, 21, 11, cols[i][0], cols[(i + 1) % 4][0]);
      banner('x', BZ_LIST[i] - 1, 0, 18, 21, 11, cols[(i + 2) % 4][0], cols[(i + 3) % 4][0]);
    }
    /* banners on front wall flanking portal */
    banner('z', -12, 15, 0, 21, 12, RCARPET, WOOLBLUE);
    banner('z', 10, 15, 0, 21, 12, WOOLBLUE, RCARPET);
    /* banners flanking the upper doors on dividing wall */
    banner('z', -9, -22, 0, 23, 18, RCARPET, WOOLBLUE);
    banner('z', 7, -22, 0, 23, 18, WOOLBLUE, RCARPET);

    /* statues */
    knight(-15, 11, 1);
    knight(15, 11, 1);
    noble(-8, -3, TAPESTRY, GOLDB);
    noble(8, -3, RCARPET, GOLDB);

    /* plants */
    plant(-17, 1, 13, BRICK, true);
    plant(17, 1, 13, PEATBRICK, true);
    plant(-17, 1, 1, PEATBRICK, true);
    plant(17, 1, 1, BRICK, true);
    plant(-17, 1, -12, BRICK, false);
    plant(17, 1, -12, PEATBRICK, false);
    plant(-16, UP + 1, -20, BRICK, true);
    plant(16, UP + 1, -20, PEATBRICK, true);
    plant(-10, 1, -20, BRICK, false);
    plant(10, 1, -20, PEATBRICK, false);

    /* sconces on columns and walls */
    var SC = [[-11, 4, 11], [11, 4, 11], [-11, 4, 4], [11, 4, 4], [-11, 4, -3], [11, 4, -3], [-11, 4, -10], [11, 4, -10]];
    for (var q = 0; q < SC.length; q++) {
      var sx = SC[q][0] > 0 ? 11 : -12;
      /* place on inner face of column toward hall centre */
      var px = SC[q][0] > 0 ? 11 : -11;
      S(SC[q][0] > 0 ? 11 : -12, 5, SC[q][2], YEW, 'sconce');
      S(SC[q][0] > 0 ? 11 : -12, 6, SC[q][2], GLOW, 'sconce');
      void sx;
    }
    sconce(-18, 5, 4); sconce(18, 5, 4); sconce(-18, 5, -7); sconce(18, 5, -7);
  }

  function buildExterior() {
    /* grand arched entry portal in front wall z 15..16, opening x -2..2 */
    for (var x = -2; x <= 2; x++) for (var z = 15; z <= 16; z++) for (var y = 1; y <= 6; y++) S(x, y, z, 0, 'air');
    for (var z2 = 15; z2 <= 16; z2++) { S(-1, 7, z2, 0, 'air'); S(0, 7, z2, 0, 'air'); S(1, 7, z2, 0, 'air'); }
    for (var z3 = 15; z3 <= 17; z3++) {
      for (var y2 = 1; y2 <= 7; y2++) { S(-3, y2, z3, SBRICK, 'portal'); S(3, y2, z3, SBRICK, 'portal'); }
      for (var x2 = -4; x2 <= 4; x2++) S(x2, 8, z3, (Math.abs(x2) === 4) ? COBBLE : SBRICK, 'portal');
      S(-2, 7, z3, SBRICK, 'portal'); S(2, 7, z3, SBRICK, 'portal');
      S(0, 9, z3, GOLDB, 'portal');
    }
    /* open timber door leaves beside the opening, inside */
    for (var y3 = 1; y3 <= 5; y3++) { S(-2, y3, 14, YPLANK, 'door'); S(2, y3, 14, YPLANK, 'door'); }
    /* threshold floor through the portal */
    for (var x9 = -2; x9 <= 2; x9++) for (var z9 = 15; z9 <= 16; z9++) S(x9, 0, z9, SBRICK, 'floor');
    /* front steps */
    for (var x3 = -4; x3 <= 4; x3++) S(x3, 0, 17, SBRICK, 'path');

    /* corner towers */
    var TW = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
    for (var t = 0; t < TW.length; t++) {
      var sx = TW[t][0], sz = TW[t][1];
      var cx = sx * 22, cz = sz > 0 ? 17 : -43;
      var top = 36;
      for (var x4 = cx - 3; x4 <= cx + 3; x4++) for (var z4 = cz - 3; z4 <= cz + 3; z4++) {
        var ax = Math.abs(x4 - cx), az = Math.abs(z4 - cz);
        if (ax === 3 && az === 3) continue;
        var edge = ax === 3 || az === 3;
        for (var y4 = -6; y4 <= top; y4++) {
          if (!edge && y4 > 0) { if (y4 === 18 || y4 === top) S(x4, y4, z4, y4 === top ? SLATE : PLANK, 'tower'); else if (G(x4, y4, z4) === undefined) S(x4, y4, z4, 0, 'air'); continue; }
          var b = stoneMix(x4, y4, z4);
          if (edge && y4 > 2 && (y4 % 6 === 3) && (x4 === cx || z4 === cz)) b = GLASS;
          S(x4, y4, z4, b, 'tower');
        }
        if (edge && ((x4 + z4) & 1) === 0) S(x4, top + 1, z4, SBRICK, 'tower');
      }
      /* conical slate cap */
      for (var L = 1; L <= 3; L++) for (var x5 = cx - 3 + L; x5 <= cx + 3 - L; x5++) for (var z5 = cz - 3 + L; z5 <= cz + 3 - L; z5++) {
        S(x5, top + L, z5, L === 3 ? YEW : SLATE, 'tower');
      }
      S(cx, top + 4, cz, YEW, 'tower'); S(cx, top + 5, cz, TAPESTRY, 'tower');
    }
    /* crenellations along wall tops */
    for (var x6 = -20; x6 <= 20; x6++) if ((x6 & 1) === 0) { S(x6, CEIL + 2, 16, SBRICK, 'wall'); }
    /* approach path */
    for (var z6 = 18; z6 <= 38; z6++) for (var x7 = -3; x7 <= 3; x7++) {
      S(x7, 0, z6, Math.abs(x7) === 3 ? COBBLE : ((z6 % 4 === 0) ? STONE : SBRICK), 'path');
    }
    /* path lantern posts */
    for (var s5 = -1; s5 <= 1; s5 += 2) for (var zi = 0; zi < 3; zi++) {
      var zp = 22 + zi * 7;
      for (var y5 = 0; y5 <= 3; y5++) S(s5 * 4, y5, zp, y5 === 0 ? COBBLE : SBRICK, 'path');
      S(s5 * 4, 4, zp, GLOW, 'path');
    }
  }


  /* ================= MASTER-BUILDER DETAIL PASS (v2) ================= */
  var DARKB = 228;
  function weather(x, y, z, s) {
    var h = hsh(x * 2 + y, z * 2 - y, s || 77);
    if (h > 0.93) return MBRICK;
    if (h > 0.80) return COBBLE;
    if (h > 0.68) return STONE;
    if (h > 0.60) return DARKB;
    return SBRICK;
  }
  function quoinB(y) { return (y & 1) ? STONE : SBRICK; }

  /* ---- exterior shell: weathered stone, quoins, plinth, buttresses, lancets, parapets ---- */
  function detailShell() {
    /* re-skin outer faces of the main walls */
    for (var y = 1; y <= CEIL + 1; y++) {
      for (var z = -42; z <= 16; z++) for (var s = -1; s <= 1; s += 2) {
        var x = s * 20;
        if (!G(x, y, z)) continue;
        var b = weather(x, y, z, 71);
        if (z === -42 || z === 16 || Math.abs(z + 13) === 29) b = quoinB(y);
        S(x, y, z, b, 'wall');
      }
      for (var x2 = -20; x2 <= 20; x2++) {
        for (var zi = 0; zi < 2; zi++) {
          var zz = zi ? 16 : -42;
          if (!G(x2, y, zz)) continue;
          var b2 = weather(x2, y, zz, 72);
          if (Math.abs(x2) >= 19) b2 = quoinB(y);
          S(x2, y, zz, b2, 'wall');
        }
      }
    }
    /* heavy battered plinth: two stepped courses of rough stone around the base */
    for (var y2 = -3; y2 <= 1; y2++) {
      var out = y2 <= -2 ? 2 : (y2 <= 0 ? 2 : 1);
      for (var d = 1; d <= out; d++) {
        for (var z3 = -42 - d; z3 <= 16 + d; z3++) for (var s3 = -1; s3 <= 1; s3 += 2) {
          var px = s3 * (20 + d);
          if (Math.abs(px) > 26) continue;
          var pb = y2 === 1 ? ((z3 & 1) ? SBRICK : STONE) : (hsh(px, z3 + y2, 73) > 0.8 ? MBRICK : COBBLE);
          if (G(px, y2, z3) === undefined || d === out) S(px, y2, z3, pb, 'plinth');
        }
        for (var x3 = -20 - d; x3 <= 20 + d; x3++) {
          var pz1 = 16 + d, pz2 = -42 - d;
          var pb2 = y2 === 1 ? ((x3 & 1) ? SBRICK : STONE) : (hsh(x3 + y2, pz1, 74) > 0.8 ? MBRICK : COBBLE);
          if (pz1 <= 21) S(x3, y2, pz1, pb2, 'plinth');
          if (pz2 >= -47) S(x3, y2, pz2, pb2, 'plinth');
        }
      }
    }
    /* stepped wall buttresses on the side walls */
    var BZ2 = [-36, -28, -20, -12, -4, 4, 11];
    for (var bi = 0; bi < BZ2.length; bi++) for (var s4 = -1; s4 <= 1; s4 += 2) {
      var bz = BZ2[bi];
      for (var y3 = -2; y3 <= 22; y3++) {
        var depth = y3 <= 6 ? 2 : (y3 <= 15 ? 2 : 1);
        if (y3 === 7 || y3 === 16) depth = 3; /* sloped weathering ledge */
        for (var dd = 1; dd <= Math.min(depth, 2); dd++) for (var w = -1; w <= 1; w++) {
          var bx = s4 * (20 + dd);
          var bb = (w === 0 && dd === depth) ? weather(bx, y3, bz, 75) : weather(bx + w, y3, bz + w, 76);
          if (y3 === 7 || y3 === 16) bb = SLATE;
          if (Math.abs(bx) <= 26) S(bx, y3, bz + w, bb, 'buttress');
        }
        if (y3 === 7 || y3 === 16) { var bx3 = s4 * 23; if (Math.abs(bx3) <= 26) for (var w3 = -1; w3 <= 1; w3++) S(bx3, y3, bz + w3, SLATE, 'buttress'); }
      }
      /* buttress cap slope */
      for (var w4 = -1; w4 <= 1; w4++) { S(s4 * 21, 23, bz + w4, SLATE, 'buttress'); }
    }
    /* back wall buttresses */
    var BX = [-14, -7, 7, 14];
    for (var bj = 0; bj < BX.length; bj++) for (var y4 = -2; y4 <= 22; y4++) {
      var dep = y4 <= 15 ? 2 : 1;
      for (var d4 = 1; d4 <= dep; d4++) for (var w5 = -1; w5 <= 1; w5++) {
        var zb = -42 - d4;
        if (zb < -47) continue;
        S(BX[bj] + w5, y4, zb, (y4 === 7 || y4 === 16) ? SLATE : weather(BX[bj], y4, zb, 78), 'buttress');
      }
    }
  }

  /* recessed arched lancet window on an outer wall.
     axis 'x': wall runs along z, outer face at x=fixed, outward dir ox.
     axis 'z': wall runs along x, outer face z=fixed, outward dir oz. */
  function lancet(axis, fixed, a, y0, hgt, out, glow) {
    function put2(aa, y, depth, b) {
      if (axis === 'x') S(fixed + out * depth, y, aa, b, 'window'); else S(aa, y, fixed + out * depth, b, 'window');
    }
    function get2(aa, y, depth) {
      if (axis === 'x') return G(fixed + out * depth, y, aa); return G(aa, y, fixed + out * depth);
    }
    /* opening 1 wide, pointed head, framed by dressed stone, sill below */
    for (var y = y0; y < y0 + hgt; y++) {
      put2(a, y, 0, GLASS);
      if (glow) put2(a, y, 1, GLOW);
      put2(a - 1, y, 0, STONE); put2(a + 1, y, 0, STONE);
    }
    put2(a, y0 + hgt, 0, GLASS); if (glow) put2(a, y0 + hgt, 1, GLOW);
    put2(a - 1, y0 + hgt, 0, STONE); put2(a + 1, y0 + hgt, 0, STONE);
    put2(a, y0 + hgt + 1, 0, STONE);
    /* sill and hood */
    for (var k = -1; k <= 1; k++) put2(a + k, y0 - 1, 0, COBBLE);
    put2(a - 1, y0 - 1, 0, STONE); put2(a + 1, y0 - 1, 0, STONE);
    void get2;
  }

  function detailWindows() {
    /* side walls: tall lancets for the hall (glowing) and chamber */
    var SZ = [-33, -9, -1, 7];
    for (var i = 0; i < SZ.length; i++) for (var s = -1; s <= 1; s += 2) {
      var y0 = SZ[i] < -24 ? UP + 4 : 9;
      lancet('x', s * 20, SZ[i], y0, 5, s, true);
    }
    /* upper lancets on side walls */
    var SZ2 = [-30, -5, 3];
    for (var j = 0; j < SZ2.length; j++) for (var s2 = -1; s2 <= 1; s2 += 2) lancet('x', s2 * 20, SZ2[j], 18, 3, s2, false);
    /* front wall lancets flanking the portal */
    for (var s3 = -1; s3 <= 1; s3 += 2) { lancet('z', 16, s3 * 8, 9, 5, 1, true); lancet('z', 16, s3 * 14, 9, 5, 1, true); lancet('z', 16, s3 * 11, 18, 3, 1, false); }
    /* back wall */
    for (var s4 = -1; s4 <= 1; s4 += 2) lancet('z', -42, s4 * 14, UP + 4, 4, -1, true);
  }

  /* ---- beefy square corner towers with battered bases, quoins, machicolations and crenellations ---- */
  var TWR = [[-22, 17], [22, 17], [-22, -43], [22, -43]];
  function detailTowers() {
    for (var t = 0; t < TWR.length; t++) {
      var cx = TWR[t][0], cz = TWR[t][1];
      var top = 37;
      for (var x = cx - 4; x <= cx + 4; x++) for (var z = cz - 4; z <= cz + 4; z++) {
        if (Math.abs(x) > 26 || z > 21 || z < -47) continue;
        var ax = Math.abs(x - cx), az = Math.abs(z - cz);
        var shell = ax >= 3 || az >= 3;
        var corner = ax >= 3 && az >= 3;
        for (var y = -6; y <= top; y++) {
          if (ax === 4 || az === 4) {
            /* battered base skirt */
            if (y <= -2) S(x, y, z, hsh(x, z + y, 81) > 0.8 ? MBRICK : COBBLE, 'tower');
            else if (y === -1) S(x, y, z, COBBLE, 'tower');
            else if (y === 0 && (ax === 4 && az === 4)) S(x, y, z, COBBLE, 'tower');
            continue;
          }
          if (!shell) {
            if (y === 12 || y === 24 || y === top) S(x, y, z, y === top ? SBRICK : YPLANK, 'tower');
            else if (y > 0) S(x, y, z, 0, 'air');
            continue;
          }
          var b = weather(x, y, z, 82);
          if (corner) b = quoinB(y);
          if (y === 1 || y === 13 || y === 25) b = (corner ? STONE : DARKB); /* string courses */
          S(x, y, z, b, 'tower');
        }
      }
      /* lancet windows on outward faces */
      var ox = cx < 0 ? -1 : 1, oz = cz > 0 ? 1 : -1;
      var ys = [5, 16, 28];
      for (var q = 0; q < ys.length; q++) {
        for (var yy = ys[q]; yy <= ys[q] + 3; yy++) {
          S(cx + ox * 3, yy, cz, GLASS, 'window'); S(cx + ox * 2, yy, cz, GLOW, 'window');
          S(cx, yy, cz + oz * 3, GLASS, 'window'); S(cx, yy, cz + oz * 2, GLOW, 'window');
        }
        S(cx + ox * 3, ys[q] + 4, cz, GLASS, 'window'); S(cx + ox * 2, ys[q] + 4, cz, GLOW, 'window');
        S(cx, ys[q] + 4, cz + oz * 3, GLASS, 'window'); S(cx, ys[q] + 4, cz + oz * 2, GLOW, 'window');
        S(cx + ox * 3, ys[q] + 5, cz, STONE, 'window'); S(cx, ys[q] + 5, cz + oz * 3, STONE, 'window');
        for (var k = -1; k <= 1; k++) { S(cx + ox * 3, ys[q] - 1, cz + k, COBBLE, 'window'); S(cx + ox * 3, ys[q], cz + k * 1, k ? STONE : GLASS, 'window'); S(cx + k, ys[q] - 1, cz + oz * 3, COBBLE, 'window'); }
        S(cx + ox * 3, ys[q], cz - 1, STONE, 'window'); S(cx + ox * 3, ys[q], cz + 1, STONE, 'window');
        S(cx - 1, ys[q], cz + oz * 3, STONE, 'window'); S(cx + 1, ys[q], cz + oz * 3, STONE, 'window');
        for (var yb = ys[q] + 1; yb <= ys[q] + 3; yb++) { S(cx + ox * 3, yb, cz - 1, STONE, 'window'); S(cx + ox * 3, yb, cz + 1, STONE, 'window'); S(cx - 1, yb, cz + oz * 3, STONE, 'window'); S(cx + 1, yb, cz + oz * 3, STONE, 'window'); }
      }
      /* corbelled machicolation: corbels then oversailing ring */
      for (var x2 = cx - 3; x2 <= cx + 3; x2++) for (var z2 = cz - 3; z2 <= cz + 3; z2++) {
        var e2 = Math.abs(x2 - cx) === 3 || Math.abs(z2 - cz) === 3;
        if (e2) S(x2, top + 1, z2, ((x2 + z2) & 1) ? DARKB : STONE, 'tower');
      }
      for (var x3 = cx - 4; x3 <= cx + 4; x3++) for (var z3 = cz - 4; z3 <= cz + 4; z3++) {
        if (Math.abs(x3) > 26 || z3 > 21 || z3 < -47) continue;
        var ax3 = Math.abs(x3 - cx), az3 = Math.abs(z3 - cz);
        if (ax3 === 4 || az3 === 4) {
          S(x3, top + 1, z3, DARKB, 'tower');          /* oversailing course, carried by corbels */
          S(x3, top + 2, z3, weather(x3, top, z3, 83), 'tower');
          if (((x3 + z3) & 1) === 0 || (ax3 === 4 && az3 === 4)) S(x3, top + 3, z3, SBRICK, 'tower'); /* merlons */
          else if ((x3 === cx || z3 === cz)) S(x3, top + 2, z3, DARKB, 'tower');
        } else if (ax3 === 3 || az3 === 3) {
          S(x3, top + 1, z3, weather(x3, 1, z3, 84), 'tower');
        }
      }
      /* corner bartizans caps: small raised merlon posts at corners */
      for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
        var qx = cx + sx * 4, qz = cz + sz * 4;
        if (Math.abs(qx) <= 26 && qz <= 21 && qz >= -47) S(qx, top + 4, qz, SLATE, 'tower');
      }
      /* flag pole */
      S(cx, top + 1, cz, YEW, 'tower'); S(cx, top + 2, cz, YEW, 'tower'); S(cx, top + 3, cz, YEW, 'tower');
      S(cx + ox, top + 3, cz, TAPESTRY, 'tower'); S(cx + ox, top + 2, cz, RCARPET, 'tower');
    }
  }

  /* ---- curtain parapets with corbelled machicolation along the wall tops ---- */
  function detailParapets() {
    /* side walls: corbels at y 26 projecting to x +-21, parapet above */
    for (var z = -42; z <= 16; z++) for (var s = -1; s <= 1; s += 2) {
      if (z >= 12 || z <= -38) continue; /* towers take over the corners */
      if ((z & 1) === 0) S(s * 21, 25, z, DARKB, 'parapet');
      S(s * 21, 26, z, weather(s * 21, z, 0, 85), 'parapet');
      S(s * 20, 26, z, weather(s * 20, z, 1, 85), 'parapet');
      if ((z & 1) === 0) S(s * 21, 27, z, SBRICK, 'parapet');
    }
    /* back wall */
    for (var x = -18; x <= 18; x++) {
      if ((x & 1) === 0) S(x, 25, -43, DARKB, 'parapet');
      S(x, 26, -43, weather(x, 0, -43, 86), 'parapet');
      S(x, 26, -42, weather(x, 1, -42, 86), 'parapet');
      if ((x & 1) === 0) S(x, 27, -43, SBRICK, 'parapet');
    }
  }

  /* ---- roof: stepped slate courses, timber-framed dormers, gable crests, corbelled chimneys, ridge tower ---- */
  function roofTopAt(ax) {
    /* highest roof block y at |x| = ax (roof loop L: y = CEIL+2+L, edge x = +-21 -+ L) */
    var L = 21 - ax;
    if (L < 0) return null;
    if (L > 11) L = 11;
    return CEIL + 2 + L;
  }
  function detailRoof() {
    /* slate coursing: darker bands every third course */
    PLAN.forEach(function (b, k) {
      if (b !== SLATE) return;
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (KIND.get(k) !== 'roof') return;
      var L = y - (CEIL + 2);
      if (L >= 0 && L % 3 === 2) PLAN.set(k, DARKB);
      else if (hsh(x, z + y, 91) > 0.9) PLAN.set(k, 3);
    });
    /* timber bargeboards on the front and back gable ends */
    for (var L2 = 0; L2 <= 11; L2++) {
      var yR = CEIL + 2 + L2;
      for (var s = -1; s <= 1; s += 2) {
        var xe = s * (21 - L2);
        S(xe, yR, 16, YEW, 'roof'); S(xe, yR, -42, YEW, 'roof');
        if (L2 < 11) { S(xe, yR, 17, YEW, 'gable'); }
      }
    }
    /* front gable timber framing on z 16 face above the wall head */
    for (var y = CEIL + 2; y <= CEIL + 12; y++) {
      var half = 21 - (y - (CEIL + 2));
      for (var x = -half; x <= half; x++) {
        var onRafter = Math.abs(x) === half;
        var stud = (Math.abs(x) % 4 === 0);
        var rail = (y === CEIL + 3 || y === CEIL + 7);
        if (onRafter || stud || rail) S(x, y, 16, YEW, 'gable');
        else if (y > CEIL + 2) S(x, y, 16, ((x + y) & 1) ? YPLANK : 141, 'gable');
      }
    }
    /* gable crest: stepped stone finial at the front ridge */
    S(0, CEIL + 13, 16, STONE, 'gable'); S(0, CEIL + 14, 16, STONE, 'gable'); S(0, CEIL + 15, 16, GOLDB, 'gable');
    S(-1, CEIL + 13, 16, STONE, 'gable'); S(1, CEIL + 13, 16, STONE, 'gable');

    /* projecting timber-framed dormers on both roof slopes */
    var DZ = [10, 1, -8, -17, -30, -37];
    for (var di = 0; di < DZ.length; di++) for (var s2 = -1; s2 <= 1; s2 += 2) {
      var zc = DZ[di];
      /* dormer body sits where roof surface is around y 30..33: x outer */
      for (var z = zc - 2; z <= zc + 2; z++) {
        for (var ax = 12; ax <= 17; ax++) {
          var x = s2 * ax;
          var rt = roofTopAt(ax);
          if (rt === null) continue;
          var base = rt + 1;
          var topY = 34;
          for (var y2 = base; y2 <= topY; y2++) {
            var edge = (z === zc - 2 || z === zc + 2 || ax === 17);
            var b;
            if (edge) b = YEW;
            else b = ((z + y2) & 1) ? YPLANK : 141;
            if (ax === 17 && z === zc && y2 >= base + 1 && y2 <= base + 2) b = GLOW;
            if (ax === 17 && z === zc && y2 === base) b = YEW;
            S(x, y2, z, b, 'dormer');
          }
        }
        /* dormer gablet roof: stepped slate cap */
        for (var ax2 = 12; ax2 <= 18; ax2++) {
          var x2 = s2 * ax2;
          if (Math.abs(x2) > 26) continue;
          S(x2, 35, z, (z === zc - 2 || z === zc + 2) ? YEW : SLATE, 'dormer');
        }
        S(s2 * 15, 36, z, SLATE, 'dormer'); S(s2 * 14, 36, z, SLATE, 'dormer'); S(s2 * 16, 36, z, SLATE, 'dormer');
      }
      /* gable crest on dormer front */
      S(s2 * 15, 37, zc, YEW, 'dormer');
      /* cheeks connecting dormer back into roof are the roof itself */
    }

    /* chunky corbelled chimneys rising through the ridge */
    var CH = [[-1, -13, 3], [0, -27, 2], [1, -35, 3]];
    for (var ci = 0; ci < CH.length; ci++) {
      var cxx = CH[ci][0] * 0, czc = CH[ci][1], wid = CH[ci][2];
      var x0 = -Math.floor(wid / 2), x1 = Math.floor(wid / 2);
      for (var x3 = x0; x3 <= x1; x3++) for (var z3 = czc - 1; z3 <= czc; z3++) {
        for (var y3 = 33; y3 <= 40; y3++) {
          var cb = weather(x3, y3, z3, 92);
          if (x3 === x0 || x3 === x1 || z3 === czc - 1 || z3 === czc) { if ((y3 & 1) === 0 && (x3 === x0 || x3 === x1)) cb = STONE; }
          S(x3, y3, z3, cb, 'chimney');
        }
        /* corbelled cap */
        for (var x4 = x0 - 1; x4 <= x1 + 1; x4++) { S(x4, 41, z3, DARKB, 'chimney'); }
      }
      for (var z5 = czc - 2; z5 <= czc + 1; z5++) for (var x5 = x0 - 1; x5 <= x1 + 1; x5++) S(x5, 41, z5, (z5 === czc - 2 || z5 === czc + 1) ? STONE : DARKB, 'chimney');
      for (var x6 = x0; x6 <= x1; x6++) for (var z6 = czc - 1; z6 <= czc; z6++) {
        S(x6, 42, z6, COBBLE, 'chimney');
      }
      /* chimney pots */
      S(x0, 43, czc, BRICK, 'chimney'); S(x1, 43, czc - 1, BRICK, 'chimney');
    }
  }

  /* ---- grand protruding gabled arched stone portico ---- */
  function detailPortico() {
    /* porch floor one step above the hall floor, y 1 */
    for (var x = -6; x <= 6; x++) for (var z = 17; z <= 21; z++) {
      S(x, 1, z, (Math.abs(x) === 6 || z === 21) ? COBBLE : flag(x, z), 'porch');
      S(x, 0, z, COBBLE, 'porch');
      S(x, -1, z, COBBLE, 'porch');
    }
    /* stepped approach stair: two broad steps down to the path (path lowered to ground level) */
    for (var x2 = -5; x2 <= 5; x2++) {
      S(x2, 0, 22, Math.abs(x2) === 5 ? COBBLE : SBRICK, 'steps');
      S(x2, -1, 22, COBBLE, 'steps');
      for (var z2 = 23; z2 <= 38; z2++) {
        if (Math.abs(x2) <= 5) S(x2, 0, z2, 0, 'air');
      }
    }
    for (var x3 = -5; x3 <= 5; x3++) for (var z3 = 23; z3 <= 38; z3++) {
      /* cobbled path laid into the ground course */
      S(x3, -1, z3, Math.abs(x3) === 5 ? STONE : ((x3 + z3) % 3 === 0 ? COBBLE : (hsh(x3, z3, 95) > 0.7 ? STONE : SBRICK)), 'path');
    }
    /* cheek walls flanking the steps */
    for (var s = -1; s <= 1; s += 2) {
      for (var z4 = 22; z4 <= 24; z4++) { S(s * 5, 0, z4, COBBLE, 'steps'); S(s * 5, 1, z4, z4 === 22 ? SBRICK : COBBLE, 'steps'); }
      S(s * 5, 2, 22, STONE, 'steps');
    }
    /* portico piers: 3 deep, x +-4..6, z 17..20, plus front piers */
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      for (var x4 = 4; x4 <= 6; x4++) for (var z5 = 17; z5 <= 20; z5++) for (var y = 2; y <= 9; y++) {
        var b = weather(s2 * x4, y, z5, 96);
        if ((x4 === 4 || x4 === 6) && (z5 === 17 || z5 === 20)) b = quoinB(y);
        if (y === 2) b = COBBLE;
        S(s2 * x4, y, z5, b, 'portico');
      }
      /* pier capitals */
      for (var x5 = 3; x5 <= 6; x5++) for (var z6 = 17; z6 <= 20; z6++) S(s2 * x5, 10, z6, STONE, 'portico');
    }
    /* 3-block-deep pointed arch over the opening, z 18..20, plus the wall layer z 17 */
    for (var z7 = 17; z7 <= 20; z7++) {
      for (var y2 = 2; y2 <= 8; y2++) { S(-3, y2, z7, STONE, 'portico'); S(3, y2, z7, STONE, 'portico'); }
      /* arch ring */
      S(-3, 9, z7, STONE, 'portico'); S(3, 9, z7, STONE, 'portico');
      S(-2, 9, z7, SBRICK, 'portico'); S(2, 9, z7, SBRICK, 'portico');
      S(-2, 10, z7, STONE, 'portico'); S(2, 10, z7, STONE, 'portico');
      S(-1, 10, z7, SBRICK, 'portico'); S(1, 10, z7, SBRICK, 'portico');
      S(-1, 11, z7, STONE, 'portico'); S(0, 11, z7, STONE, 'portico'); S(1, 11, z7, STONE, 'portico');
      S(0, 12, z7, GOLDB, 'portico');
      /* open the passage */
      for (var x6 = -2; x6 <= 2; x6++) for (var y3 = 2; y3 <= 8; y3++) S(x6, y3, z7, 0, 'air');
      S(-1, 9, z7, 0, 'air'); S(0, 9, z7, 0, 'air'); S(1, 9, z7, 0, 'air');
      S(0, 10, z7, 0, 'air');
    }
    /* wall above arch up to gable, z 20 front face and sides */
    for (var z8 = 17; z8 <= 20; z8++) for (var x7 = -6; x7 <= 6; x7++) for (var y4 = 11; y4 <= 13; y4++) {
      if (Math.abs(x7) <= 1 && y4 === 11) continue;
      if (x7 === 0 && y4 === 12) continue;
      if (G(x7, y4, z8) === GLOW) continue;
      S(x7, y4, z8, weather(x7, y4, z8, 97), 'portico');
    }
    /* gable over the portico front: stepped stone gable with timber bargeboards, facing the approach */
    for (var L = 0; L <= 5; L++) {
      var y5 = 14 + L;
      for (var x8 = -6 + L; x8 <= 6 - L; x8++) {
        for (var z9 = 17; z9 <= 20; z9++) {
          var edge = (x8 === -6 + L || x8 === 6 - L);
          var b2 = edge ? YEW : weather(x8, y5, z9, 98);
          if (!edge && z9 === 20 && (Math.abs(x8) % 3 === 0)) b2 = YEW;
          S(x8, y5, z9, b2, 'portico');
        }
      }
    }
    S(0, 20, 20, STONE, 'portico'); S(0, 21, 20, GOLDB, 'portico');
    /* slate roof slopes on the portico sides are the gable mass itself */

    /* recessed open timber double doors in the main wall, swung open against the inner walls */
    for (var y6 = 1; y6 <= 6; y6++) { S(-2, y6, 14, YPLANK, 'door'); S(2, y6, 14, YPLANK, 'door'); }
    for (var y7 = 2; y7 <= 7; y7++) { S(-3, y7, 15, YEW, 'door'); S(3, y7, 15, YEW, 'door'); }
    /* door surround in the front wall: dressed stone jambs and arch already; add iron studs */
    S(-2, 3, 14, IRONB, 'door'); S(2, 3, 14, IRONB, 'door'); S(-2, 5, 14, IRONB, 'door'); S(2, 5, 14, IRONB, 'door');

    /* mossy stone planters flanking the portico */
    for (var s3 = -1; s3 <= 1; s3 += 2) {
      for (var x9 = 7; x9 <= 9; x9++) for (var z10 = 18; z10 <= 20; z10++) {
        var edge2 = x9 === 7 || x9 === 9 || z10 === 18 || z10 === 20;
        S(s3 * x9, 0, z10, COBBLE, 'planter');
        S(s3 * x9, 1, z10, edge2 ? MBRICK : DIRT, 'planter');
        if (!edge2) { S(s3 * x9, 2, z10, MOSSB, 'planter'); S(s3 * x9, 3, z10, LEAVES, 'planter'); }
        else if ((x9 + z10) % 2 === 0) S(s3 * x9, 2, z10, MOSS, 'planter');
      }
    }
    /* warm glowrock lanterns on the portico piers and on stone posts by the steps */
    for (var s4 = -1; s4 <= 1; s4 += 2) {
      S(s4 * 4, 6, 21, IRONB, 'lantern'); S(s4 * 4, 5, 21, LANTERN, 'lantern');
      S(s4 * 4, 7, 21, IRONB, 'lantern');
      for (var y8 = 0; y8 <= 3; y8++) S(s4 * 5, y8, 25, y8 === 0 ? COBBLE : SBRICK, 'path');
      S(s4 * 5, 4, 25, LANTERN, 'path');
      S(s4 * 5, 5, 25, SLATE, 'path');
    }
  }

  /* ---- central crenellated ridge tower ---- */
  function detailRidgeTower() {
    var x0 = -4, x1 = 4, z0 = -23, z1 = -16;
    for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) {
      var shell = x === x0 || x === x1 || z === z0 || z === z1;
      var corner = (x === x0 || x === x1) && (z === z0 || z === z1);
      for (var y = 30; y <= 40; y++) {
        if (!shell) { if (y === 40) S(x, y, z, SBRICK, 'tower'); continue; }
        var b = weather(x, y, z, 99);
        if (corner) b = quoinB(y);
        S(x, y, z, b, 'tower');
      }
    }
    /* lancets on the tower */
    for (var s = -1; s <= 1; s += 2) for (var y2 = 34; y2 <= 37; y2++) { S(s * 4, y2, -19, GLASS, 'window'); S(s * 4, y2, -20, GLOW, 'window'); }
    for (var y3 = 34; y3 <= 37; y3++) { S(0, y3, -16, GLASS, 'window'); S(-1, y3, -16, STONE, 'window'); S(1, y3, -16, STONE, 'window'); }
    S(0, 38, -16, STONE, 'window');
    /* machicolation and crenellations */
    for (var x2 = x0; x2 <= x1; x2++) for (var z2 = z0; z2 <= z1; z2++) {
      var e = x2 === x0 || x2 === x1 || z2 === z0 || z2 === z1;
      if (e && ((x2 + z2) & 1) === 0) S(x2, 39, z2, DARKB, 'tower');
    }
    for (var x3 = x0 - 1; x3 <= x1 + 1; x3++) for (var z3 = z0 - 1; z3 <= z1 + 1; z3++) {
      var e3 = x3 === x0 - 1 || x3 === x1 + 1 || z3 === z0 - 1 || z3 === z1 + 1;
      if (!e3) continue;
      S(x3, 40, z3, DARKB, 'tower');
      S(x3, 41, z3, weather(x3, 41, z3, 100), 'tower');
      if (((x3 + z3) & 1) === 0) S(x3, 42, z3, SBRICK, 'tower');
    }
    S(0, 41, -19, YEW, 'tower'); S(0, 42, -19, YEW, 'tower'); S(0, 43, -19, YEW, 'tower');
    S(1, 43, -19, TAPESTRY, 'tower'); S(2, 43, -19, RCARPET, 'tower');
  }

  /* ---- Entry Hall master detail ---- */
  function detailHall() {
    /* old path lantern posts: carry them down to the lowered path */
    for (var s0 = -1; s0 <= 1; s0 += 2) for (var zi = 0; zi < 3; zi++) {
      var zp = 22 + zi * 7;
      S(s0 * 4, -1, zp, COBBLE, 'path'); S(s0 * 4, 0, zp, COBBLE, 'path');
    }
    /* ribbed ceiling trusses: cross beams with stepped braces and king posts */
    var TZ = [12, 8, 4, 0, -4, -8, -12, -16, -20];
    for (var ti = 0; ti < TZ.length; ti++) {
      var z = TZ[ti];
      for (var x = -HX; x <= HX; x++) S(x, CEIL - 1, z, YEW, 'truss');
      for (var k = 1; k <= 4; k++) {
        S(-HX + k, CEIL - 1 - k, z, YEW, 'truss'); S(HX - k, CEIL - 1 - k, z, YEW, 'truss');
        S(-HX + k, CEIL - 2 - k, z, YPLANK, 'truss'); S(HX - k, CEIL - 2 - k, z, YPLANK, 'truss');
      }
      for (var y = CEIL - 4; y <= CEIL - 1; y++) S(0, y, z, YEW, 'truss');
      S(-6, CEIL - 2, z, YPLANK, 'truss'); S(6, CEIL - 2, z, YPLANK, 'truss');
    }
    /* stone corbels under the trusses on the side walls and column capitals */
    for (var ti2 = 0; ti2 < TZ.length; ti2++) for (var s = -1; s <= 1; s += 2) {
      S(s * 18, CEIL - 2, TZ[ti2], STONE, 'corbel'); S(s * 18, CEIL - 3, TZ[ti2], COBBLE, 'corbel'); S(s * 17, CEIL - 2, TZ[ti2], STONE, 'corbel');
    }
    /* deep sculpted stone wall arches along the side walls, springing from pilasters */
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      var pil = [13, 6, -1, -8, -15];
      for (var p = 0; p < pil.length; p++) for (var y2 = 1; y2 <= 16; y2++) {
        S(s2 * 18, y2, pil[p], (y2 % 4 === 0) ? STONE : SBRICK, 'arch');
        if (y2 === 16) { S(s2 * 18, y2, pil[p] - 1, STONE, 'arch'); S(s2 * 18, y2, pil[p] + 1, STONE, 'arch'); }
      }
      for (var p2 = 0; p2 < pil.length - 1; p2++) {
        var a0 = pil[p2 + 1], a1 = pil[p2];
        /* pointed arch between pilasters: rises from y 17 */
        var mid = (a0 + a1) / 2;
        for (var z2 = a0; z2 <= a1; z2++) {
          var d = Math.abs(z2 - mid);
          var ya = 20 - Math.round(d * 0.9);
          if (d < 0.6) ya = 21;
          S(s2 * 18, ya, z2, STONE, 'arch');
          S(s2 * 18, ya + 1, z2, DARKB, 'arch');
        }
        for (var y3 = 17; y3 <= 18; y3++) { S(s2 * 18, y3, a0, SBRICK, 'arch'); S(s2 * 18, y3, a1, SBRICK, 'arch'); }
      }
    }
    /* recessed alcoves for the knight statues: stone arch surround on the front wall side */
    for (var s3 = -1; s3 <= 1; s3 += 2) {
      var kx = s3 * 15;
      for (var y4 = 1; y4 <= 15; y4++) { S(kx - 3, y4, 14, STONE, 'alcove'); S(kx + 3, y4, 14, STONE, 'alcove'); }
      for (var x4 = kx - 3; x4 <= kx + 3; x4++) {
        var dd = Math.abs(x4 - kx);
        var yy = dd === 0 ? 17 : (dd === 1 ? 17 : (dd === 2 ? 16 : 15));
        S(x4, yy, 14, STONE, 'alcove');
        S(x4, yy + 1, 14, DARKB, 'alcove');
      }
      S(kx, 18, 14, GOLDB, 'alcove');
      /* stepped plinth trim */
      for (var x5 = kx - 2; x5 <= kx + 2; x5++) S(x5, 1, 14, COBBLE, 'alcove');
    }
    /* richer banners: timber crossbars with gold finials, hanging from the wall */
    /* (banner() already adds a crossbar; add finial blocks at the ends) */
    /* stone balustrades on the split stairs: stone balusters under the timber rail */
    for (var s4 = -1; s4 <= 1; s4 += 2) {
      for (var k4 = 1; k4 <= 8; k4++) {
        var xs = s4 * (6 + k4);
        var topY = 8 + k4;
        S(xs, topY + 1, -6, (k4 & 1) ? SBRICK : STONE, 'banister');
        S(xs, topY + 1, -10, (k4 & 1) ? SBRICK : STONE, 'banister');
      }
      for (var k5 = 1; k5 <= 8; k5++) S(s4 * 5, k5 + 1, 3 - k5, (k5 & 1) ? SBRICK : STONE, 'banister');
      /* carved newel posts with braziers */
      for (var y5 = 1; y5 <= 4; y5++) S(s4 * 5, y5, 3, y5 === 1 ? DARKB : (y5 === 4 ? STONE : SBRICK), 'banister');
      S(s4 * 5, 5, 3, IRONB, 'banister'); S(s4 * 5, 6, 3, GLOW, 'banister');
      S(s4 * 6, 11, -6, IRONB, 'banister'); S(s4 * 6, 12, -6, GLOW, 'banister');
      S(s4 * 15, UP + 2, -6, IRONB, 'banister'); S(s4 * 15, UP + 3, -6, GLOW, 'banister');
    }
    /* gallery balustrade: stone balusters */
    for (var x6 = -14; x6 <= 14; x6++) if (Math.abs(x6) > 2 && (x6 & 1)) S(x6, UP + 1, -17, SBRICK, 'banister');
    for (var x7 = -14; x7 <= 14; x7++) if (Math.abs(x7) > 2) S(x7, UP + 2, -17, (x7 & 1) ? YEW : STONE, 'banister');

    /* grand arched stone surround around the upper double doors */
    for (var z3 = -24; z3 <= -23; z3++) {
      for (var y6 = 17; y6 <= 23; y6++) { S(-4, y6, z3, STONE, 'door'); S(3, y6, z3, STONE, 'door'); }
      S(-4, 24, z3, STONE, 'door'); S(3, 24, z3, STONE, 'door');
      S(-3, 24, z3, SBRICK, 'door'); S(2, 24, z3, SBRICK, 'door');
      S(-5, 23, z3, STONE, 'door'); S(4, 23, z3, STONE, 'door');
    }
    /* stone archivolt on the hall face */
    for (var x8 = -5; x8 <= 4; x8++) {
      var d8 = Math.abs(x8 + 0.5);
      var y8 = d8 < 1 ? 25 : (d8 < 2.5 ? 25 : 24);
      if (G(x8, y8, -23) === GLASS) continue;
      S(x8, 24, -22, d8 < 2 ? STONE : SBRICK, 'door');
    }
    S(-5, 24, -22, STONE, 'door'); S(4, 24, -22, STONE, 'door');
  }

  function detailChandeliers() {
    /* third tier: small crown ring above the upper tier, chained */
    var CHS = [[0, 8, CEIL - 1], [0, -13, CEIL - 1], [0, -30, CCEIL - 1]];
    for (var i = 0; i < CHS.length; i++) {
      var cx = CHS[i][0], cz = CHS[i][1], topY = CHS[i][2];
      var ty = topY - 3;
      var r = 1;
      for (var d = -1; d <= 1; d++) { S(cx + d, ty, cz - 1, GOLDB, 'chandelier'); S(cx + d, ty, cz + 1, GOLDB, 'chandelier'); S(cx - 1, ty, cz + d, GOLDB, 'chandelier'); S(cx + 1, ty, cz + d, GOLDB, 'chandelier'); }
      var tips = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var t = 0; t < tips.length; t++) { S(cx + tips[t][0], ty + 1, cz + tips[t][1], WOOL, 'chandelier'); S(cx + tips[t][0], ty + 2, cz + tips[t][1], GLOW, 'chandelier'); }
      void r;
    }
  }

  /* ---- Lord's Chamber and Library master detail ---- */
  function detailChamber() {
    /* carved stone fireplace on the left wall, z -34..-32 */
    for (var z = -35; z <= -31; z++) for (var y = UP + 1; y <= CCEIL - 1; y++) {
      var jamb = (z === -35 || z === -31);
      S(-18, y, z, jamb ? STONE : ((y <= UP + 4) ? DARKB : weather(-18, y, z, 101)), 'fireplace');
      S(-17, y, z, jamb ? (y === UP + 5 ? STONE : SBRICK) : ((y <= UP + 4 && !jamb) ? 0 : weather(-17, y, z, 102)), 'fireplace');
    }
    /* hearth opening: z -34..-32, y UP+1..UP+4 at x -17 */
    for (var z2 = -34; z2 <= -32; z2++) for (var y2 = UP + 1; y2 <= UP + 4; y2++) S(-17, y2, z2, 0, 'air');
    /* fireback and enclosed embers */
    for (var z3 = -34; z3 <= -32; z3++) { S(-18, UP + 1, z3, DARKB, 'fireplace'); S(-18, UP + 2, z3, DARKB, 'fireplace'); }
    S(-17, UP + 1, -33, GLOW, 'fireplace'); S(-17, UP + 1, -34, YEW, 'fireplace'); S(-17, UP + 1, -32, YEW, 'fireplace');
    S(-17, UP + 2, -33, GLOW, 'fireplace');
    /* hearth stone in front */
    for (var z4 = -35; z4 <= -31; z4++) S(-16, UP, z4, COBBLE, 'fireplace');
    /* mantel */
    for (var z5 = -36; z5 <= -30; z5++) { S(-17, UP + 5, z5, STONE, 'fireplace'); S(-16, UP + 5, z5, (z5 === -33) ? GOLDB : STONE, 'fireplace'); }
    /* arched hood */
    for (var z6 = -35; z6 <= -31; z6++) { var d6 = Math.abs(z6 + 33); S(-17, UP + 6 + (d6 === 0 ? 1 : 0), z6, STONE, 'fireplace'); }
    S(-17, UP + 8, -33, GOLDB, 'fireplace');
    /* chimney breast continues up (already filled) */

    /* bookshelf alcoves: dark timber pilasters and crown moulding */
    var SH = [[-18, -39, -37], [-18, -32, -29], [-18, -27, -25], [18, -39, -34], [18, -31, -26]];
    for (var i = 0; i < SH.length; i++) {
      var fx = SH[i][0], a0 = SH[i][1], a1 = SH[i][2];
      var inx = fx < 0 ? fx + 1 : fx - 1;
      for (var y3 = UP + 1; y3 <= CCEIL - 1; y3++) { S(inx, y3, a0 - 1, YEW, 'shelf'); S(inx, y3, a1 + 1, YEW, 'shelf'); }
      for (var a = a0 - 1; a <= a1 + 1; a++) { S(inx, CCEIL - 1, a, YEW, 'shelf'); S(fx, CCEIL - 1, a, YEW, 'shelf'); }
      /* arched head: timber arch band one block in front */
      for (var a2 = a0; a2 <= a1; a2++) S(inx, CCEIL - 2, a2, (a2 === a0 || a2 === a1) ? YEW : YPLANK, 'shelf');
    }
    /* back wall shelves crown */
    for (var x = -17; x <= 17; x++) if (Math.abs(x) >= 13) S(x, CCEIL - 1, -39, YEW, 'shelf');

    /* four-poster canopy bed */
    var posts = [[-4, -40], [4, -40], [-4, -35], [4, -35]];
    for (var p = 0; p < posts.length; p++) {
      for (var y4 = UP + 1; y4 <= UP + 8; y4++) S(posts[p][0], y4, posts[p][1], (y4 === UP + 4 || y4 === UP + 8) ? GOLDB : YEW, 'bed');
      S(posts[p][0], UP + 9, posts[p][1], GOLDB, 'bed');
    }
    for (var x2 = -4; x2 <= 4; x2++) { S(x2, UP + 8, -40, YEW, 'bed'); S(x2, UP + 8, -35, (x2 === 0) ? GOLDB : YEW, 'bed'); }
    for (var z7 = -40; z7 <= -35; z7++) { S(-4, UP + 8, z7, YEW, 'bed'); S(4, UP + 8, z7, YEW, 'bed'); }
    /* canopy cloth */
    for (var x3 = -3; x3 <= 3; x3++) for (var z8 = -39; z8 <= -36; z8++) S(x3, UP + 8, z8, ((x3 + z8) % 3 === 0) ? WOOLYELLOW : RCARPET, 'bed');
    /* drapes at head posts */
    for (var y5 = UP + 5; y5 <= UP + 7; y5++) { S(-4, y5, -39, RCARPET, 'bed'); S(4, y5, -39, RCARPET, 'bed'); }
    /* richer bedding trim */
    for (var x4 = -3; x4 <= 3; x4++) S(x4, UP + 2, -36, (x4 & 1) ? WOOLYELLOW : RCARPET, 'bed');

    /* heraldic tapestries on the chamber walls */
    banner('x', -30, 0, -17, UP + 9, UP + 5, RCARPET, WOOLYELLOW);
    banner('x', -30, 0, 17, UP + 9, UP + 5, WOOLBLUE, WOOLYELLOW);

    /* recessed mullioned windows: stone surrounds on side walls */
    for (var s = -1; s <= 1; s += 2) for (var wi = 0; wi < 2; wi++) {
      var wz = wi === 0 ? -36 : -29;
      if (s < 0 && wi === 0) continue; /* fireplace side */
      for (var y6 = UP + 2; y6 <= UP + 8; y6++) { S(s * 18, y6, wz - 2, STONE, 'window'); S(s * 18, y6, wz + 2, STONE, 'window'); }
      for (var dz = -2; dz <= 2; dz++) { S(s * 18, UP + 8, wz + dz, STONE, 'window'); S(s * 18, UP + 2, wz + dz, COBBLE, 'window'); }
      S(s * 18, UP + 9, wz, STONE, 'window');
    }
  }


  /* ================= TARGET PASS (Frankie 4-panel target) ================= */
  function roofYAtX(ax) { var L = 21 - ax; if (L < 0) return null; if (L > 11) L = 11; return L; }
  function targetPass() {
    /* 1. strip v2 extras that are not in the target: dormers, chimneys, ridge tower, portico, gable framing */
    var drop = { dormer: 1, chimney: 1, portico: 1, gable: 1, porch: 1, steps: 1, planter: 1 };
    var keys = [];
    PLAN.forEach(function (b, k) { keys.push(k); });
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], kd = KIND.get(k) || '';
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (drop[kd]) { PLAN.delete(k); KIND.delete(k); continue; }
      if (kd === 'tower' && y >= 28 && z >= -24 && z <= -15 && Math.abs(x) <= 5) { PLAN.delete(k); KIND.delete(k); continue; }
      if (kd === 'window' && y >= 33 && z >= -24 && z <= -15 && Math.abs(x) <= 5) { PLAN.delete(k); KIND.delete(k); continue; }
      if (kd === 'lantern' && z >= 21 && y >= 5 && y <= 7 && Math.abs(x) === 4) { PLAN.delete(k); KIND.delete(k); continue; }
    }
    /* 2. rebuild clean stepped roofs (hall + chamber) in dark slate with timber ridge */
    for (var L = 0; L <= 11; L++) {
      var yR = CEIL + 2 + L;
      for (var x2 = -21 + L; x2 <= 21 - L; x2++) for (var z2 = BZ - 2; z2 <= FZ + 2; z2++) {
        var rb = (L === 11 && Math.abs(x2) <= 1) ? YEW : SLATE;
        if (L !== 11 && L % 3 === 2 && Math.abs(x2) !== 21 - L) rb = DARKB;
        if (Math.abs(x2) === 21 - L && L < 11) rb = YEW; /* timber eaves/verge course lines */
        S(x2, yR, z2, rb, 'roof');
      }
    }
    for (var L3 = 0; L3 <= 11; L3++) {
      var yR3 = CCEIL + 2 + L3;
      for (var x3 = -21 + L3; x3 <= 21 - L3; x3++) for (var z3 = -42; z3 <= -23; z3++) {
        var rb3 = (L3 === 11 && Math.abs(x3) <= 1) ? YEW : SLATE;
        if (L3 !== 11 && L3 % 3 === 2 && Math.abs(x3) !== 21 - L3) rb3 = DARKB;
        if (Math.abs(x3) === 21 - L3 && L3 < 11) rb3 = YEW;
        S(x3, yR3, z3, rb3, 'roof');
      }
    }
    /* timber bargeboards flush with the gable ends (attached to roof edge) */
    for (var L4 = 0; L4 <= 11; L4++) for (var s = -1; s <= 1; s += 2) {
      var xe = s * (21 - L4);
      if (Math.abs(xe) > 20) continue;
      S(xe, CEIL + 2 + L4, 16, YEW, 'roof');
      S(xe, CCEIL + 2 + L4, -42, YEW, 'roof');
    }
    /* gable end faces: dark slate with timber king stud and collar, matching the stepped roof */
    for (var y4 = CEIL + 2; y4 <= CEIL + 12; y4++) {
      var half = 21 - (y4 - (CEIL + 2));
      for (var x4 = -half + 1; x4 <= half - 1; x4++) {
        if (Math.abs(x4) >= 20) continue;
        var gb = ((y4 - CEIL) % 3 === 0) ? 141 : YEW;
        if (x4 === 0 && y4 < CEIL + 11) gb = YEW;
        if (y4 === CEIL + 6 && Math.abs(x4) <= 4) gb = YEW;
        S(x4, y4, 16, gb, 'roof');
      }
    }
    for (var y5 = CCEIL + 2; y5 <= CCEIL + 12; y5++) {
      var half2 = 21 - (y5 - (CCEIL + 2));
      for (var x5 = -half2 + 1; x5 <= half2 - 1; x5++) {
        if (Math.abs(x5) >= 20) continue;
        if (G(x5, y5, -42) === YEW && Math.abs(x5) === half2) continue;
        var gb2 = ((y5 - CCEIL) % 3 === 0) ? 141 : YEW;
        if (x5 === 0 && y5 < CCEIL + 11) gb2 = YEW;
        S(x5, y5, -42, gb2, 'roof');
      }
    }

    /* 3. restore lowered path: path blocks back at y 0, remove porch raise */
    for (var z6 = 17; z6 <= 38; z6++) for (var x6 = -5; x6 <= 5; x6++) {
      if (z6 <= 21 && Math.abs(x6) > 5) continue;
      S(x6, 1, z6, 0, 'air');
      if (z6 >= 22) S(x6, 0, z6, Math.abs(x6) >= 4 ? COBBLE : (((x6 + z6) % 3 === 0) ? COBBLE : (hsh(x6, z6, 95) > 0.7 ? STONE : SBRICK)), 'path');
    }
    for (var s6 = -1; s6 <= 1; s6 += 2) for (var z7 = 21; z7 <= 26; z7++) { S(s6 * 5, 1, z7, 0, 'air'); S(s6 * 5, 2, z7, 0, 'air'); }
    /* clear portico masses left in front of the facade */
    for (var x7 = -9; x7 <= 9; x7++) for (var z8 = 17; z8 <= 21; z8++) for (var y7 = 1; y7 <= 22; y7++) {
      var kk = KIND.get(lk(x7, y7, z8)) || '';
      if (kk === 'plinth' && y7 >= 1) { S(x7, y7, z8, 0, 'air'); }
    }

    /* 4. recessed arched entrance with glowing timber door, dressed surround */
    for (var x8 = -2; x8 <= 2; x8++) for (var z9 = 15; z9 <= 16; z9++) for (var y8 = 1; y8 <= 6; y8++) S(x8, y8, z9, 0, 'air');
    for (var z10 = 15; z10 <= 16; z10++) { S(-1, 7, z10, 0, 'air'); S(0, 7, z10, 0, 'air'); S(1, 7, z10, 0, 'air'); }
    for (var z11 = 15; z11 <= 16; z11++) {
      for (var y9 = 1; y9 <= 7; y9++) { S(-3, y9, z11, STONE, 'portal'); S(3, y9, z11, STONE, 'portal'); }
      S(-2, 7, z11, STONE, 'portal'); S(2, 7, z11, STONE, 'portal');
      S(-2, 8, z11, SBRICK, 'portal'); S(-1, 8, z11, STONE, 'portal'); S(0, 8, z11, STONE, 'portal'); S(1, 8, z11, STONE, 'portal'); S(2, 8, z11, SBRICK, 'portal');
      for (var x9 = -4; x9 <= 4; x9++) S(x9, 9, z11, (Math.abs(x9) === 4) ? COBBLE : STONE, 'portal');
      S(0, 10, z11, GOLDB, 'portal');
    }
    /* glowing timber door leaves, open against the reveals */
    for (var y10 = 1; y10 <= 6; y10++) { S(-2, y10, 15, (y10 === 3 || y10 === 5) ? GLOW : YPLANK, 'door'); S(2, y10, 15, (y10 === 3 || y10 === 5) ? GLOW : YPLANK, 'door'); }
    for (var x10 = -2; x10 <= 2; x10++) for (var z12 = 15; z12 <= 17; z12++) S(x10, 0, z12, (z12 === 17) ? COBBLE : SBRICK, 'floor');
    /* broad shallow stone approach steps in front of the door (same level, patterned treads) */
    for (var z13 = 18; z13 <= 21; z13++) for (var x11 = -4; x11 <= 4; x11++) {
      S(x11, 0, z13, Math.abs(x11) === 4 ? COBBLE : ((z13 & 1) ? SBRICK : STONE), 'path');
    }
    /* low lantern bollards flanking the path */
    var BOL = [24, 29, 34];
    for (var bi = 0; bi < BOL.length; bi++) for (var s7 = -1; s7 <= 1; s7 += 2) {
      S(s7 * 4, 0, BOL[bi], COBBLE, 'path'); S(s7 * 4, 1, BOL[bi], SBRICK, 'path'); S(s7 * 4, 2, BOL[bi], LANTERN, 'path'); S(s7 * 4, 3, BOL[bi], SLATE, 'path');
    }
    /* entrance lanterns on the facade beside the arch */
    for (var s8 = -1; s8 <= 1; s8 += 2) { S(s8 * 4, 5, 17, IRONB, 'lantern'); S(s8 * 4, 4, 17, LANTERN, 'lantern'); S(s8 * 4, 6, 17, IRONB, 'lantern'); }

    /* 5. wall torches along the facade and side walls */
    var TZ2 = [-34, -26, -18, -10, -2, 6];
    for (var ti = 0; ti < TZ2.length; ti++) for (var s9 = -1; s9 <= 1; s9 += 2) {
      var zz2 = TZ2[ti];
      if (G(s9 * 21, 12, zz2) !== undefined && KIND.get(lk(s9 * 21, 12, zz2)) === 'buttress') continue;
      S(s9 * 21, 11, zz2, YEW, 'torch'); S(s9 * 21, 12, zz2, GLOW, 'torch');
    }
    for (var s10 = -1; s10 <= 1; s10 += 2) { S(s10 * 6, 6, 17, YEW, 'torch'); S(s10 * 6, 7, 17, GLOW, 'torch'); S(s10 * 11, 14, 17, YEW, 'torch'); S(s10 * 11, 15, 17, GLOW, 'torch'); }
    /* torches on tower faces */
    for (var t = 0; t < TWR.length; t++) {
      var cx = TWR[t][0], cz = TWR[t][1];
      var oz = cz > 0 ? 1 : -1;
      if (cz > 0) { S(cx, 10, cz + oz * 4, YEW, 'torch'); S(cx, 11, cz + oz * 4, GLOW, 'torch'); }
    }
  }


  function targetPass2() {
    /* truss braces: keep them high so they never cross the split-stair heads or galleries */
    var TZ3 = [12, 8, 4, 0, -4, -8, -12, -16, -20];
    for (var ti = 0; ti < TZ3.length; ti++) for (var k = 3; k <= 4; k++) for (var s = -1; s <= 1; s += 2) {
      var x = s * (HX - k), z = TZ3[ti];
      for (var y = CEIL - 2 - k; y <= CEIL - 1 - k; y++) {
        var kk = KIND.get(lk(x, y, z)) || '';
        if (kk === 'truss') S(x, y, z, 0, 'air');
      }
    }
    /* stepped braces: vertical plank under each brace ties it to the beam line */
    for (var ti2 = 0; ti2 < TZ3.length; ti2++) for (var s2 = -1; s2 <= 1; s2 += 2) {
      S(s2 * (HX - 1), CEIL - 2, TZ3[ti2], YEW, 'truss');
      S(s2 * (HX - 2), CEIL - 2, TZ3[ti2], YEW, 'truss');
      S(s2 * (HX - 2), CEIL - 3, TZ3[ti2], YEW, 'truss');
    }

    /* remove stray lantern posts, rebuild low lantern bollards standing on the path */
    for (var s3 = -1; s3 <= 1; s3 += 2) {
      for (var z = 21; z <= 39; z++) for (var ax = 4; ax <= 6; ax++) for (var y = 1; y <= 6; y++) {
        var kd = KIND.get(lk(s3 * ax, y, z)) || '';
        if (kd === 'path' || kd === 'lantern' || kd === 'steps') S(s3 * ax, y, z, 0, 'air');
      }
      var BOL = [24, 29, 34];
      for (var bi = 0; bi < BOL.length; bi++) {
        var bx = s3 * 4, bz = BOL[bi];
        S(bx, 0, bz, COBBLE, 'path'); S(bx, 1, bz, SBRICK, 'bollard'); S(bx, 2, bz, LANTERN, 'bollard'); S(bx, 3, bz, SLATE, 'bollard');
      }
    }

    /* roof: stepped dark-timber and slate courses (timber tread, slate riser band) */
    for (var L = 0; L <= 10; L++) {
      var yR = CEIL + 2 + L;
      for (var x2 = -21 + L; x2 <= 21 - L; x2++) for (var z2 = BZ - 2; z2 <= FZ + 2; z2++) {
        if (Math.abs(x2) <= 1 && L >= 10) continue;
        var edge = Math.abs(x2) === 21 - L;
        var b = edge ? ((L % 2 === 0) ? YEW : 141) : ((L % 3 === 2) ? DARKB : SLATE);
        if (z2 === FZ + 2 || z2 === BZ - 2) b = edge ? YEW : b;
        S(x2, yR, z2, b, 'roof');
      }
    }
    for (var L3 = 0; L3 <= 10; L3++) {
      var yR3 = CCEIL + 2 + L3;
      for (var x3 = -21 + L3; x3 <= 21 - L3; x3++) for (var z3 = -42; z3 <= -23; z3++) {
        if (Math.abs(x3) <= 1 && L3 >= 10) continue;
        var edge3 = Math.abs(x3) === 21 - L3;
        var b3 = edge3 ? ((L3 % 2 === 0) ? YEW : 141) : ((L3 % 3 === 2) ? DARKB : SLATE);
        S(x3, yR3, z3, b3, 'roof');
      }
    }

    /* chamber: remove canopy slab so the carved bed, red-and-gold coverlet and pillows read clearly */
    for (var x4 = -3; x4 <= 3; x4++) for (var z4 = -39; z4 <= -36; z4++) {
      if ((KIND.get(lk(x4, UP + 8, z4)) || '') === 'bed') S(x4, UP + 8, z4, 0, 'air');
    }
    /* coverlet: red with gold bands and a gold diamond */
    for (var x5 = -3; x5 <= 3; x5++) for (var z5 = -38; z5 <= -36; z5++) {
      var b5 = RCARPET;
      if (z5 === -37 && Math.abs(x5) <= 1) b5 = WOOLYELLOW;
      if (z5 === -37 && x5 === 0) b5 = GOLDB;
      if (z5 !== -37 && Math.abs(x5) === 2) b5 = WOOLYELLOW;
      S(x5, UP + 2, z5, b5, 'bed');
    }
    /* bedside lanterns */
    for (var s5 = -1; s5 <= 1; s5 += 2) { S(s5 * 5, UP + 3, -39, IRONB, 'lantern'); S(s5 * 5, UP + 4, -39, LANTERN, 'lantern'); }

    /* crenellated stone parapet balustrades flanking the grand stair and split stairs */
    for (var s6 = -1; s6 <= 1; s6 += 2) {
      for (var k6 = 1; k6 <= 8; k6++) {
        var zz = 3 - k6;
        S(s6 * 5, k6 + 1, zz, SBRICK, 'banister');
        S(s6 * 5, k6 + 2, zz, (k6 & 1) ? STONE : SBRICK, 'banister');
        if ((k6 & 1) === 0) S(s6 * 5, k6 + 3, zz, STONE, 'banister');
      }
      for (var k7 = 1; k7 <= 8; k7++) {
        var xs = s6 * (6 + k7);
        var topY = 8 + k7;
        if (xs === s6 * 14) continue;
        S(xs, topY + 1, -6, SBRICK, 'banister');
        S(xs, topY + 2, -6, (k7 & 1) ? STONE : SBRICK, 'banister');
        if ((k7 & 1) === 0) S(xs, topY + 3, -6, STONE, 'banister');
      }
    }
  }


  function targetPass3() {
    var keys = [], i;
    PLAN.forEach(function (b, k) { keys.push(k); });
    for (i = 0; i < keys.length; i++) {
      var k = keys[i], kd = KIND.get(k) || '';
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (kd === 'buttress' && (Math.abs(x) >= 21 || z <= -43)) { PLAN.delete(k); KIND.delete(k); }
      if (kd === 'roof' && PLAN.get(k) === 141) PLAN.set(k, (y & 1) ? SLATE : DARKB);
    }
    /* floating leftover yew at the back gable corners */
    for (var s = -1; s <= 1; s += 2) {
      var fx = s * 21;
      if (G(fx, 26, -42) === YEW && G(fx, 25, -42) === undefined && G(fx - s, 26, -42) === undefined) { PLAN.delete(lk(fx, 26, -42)); KIND.delete(lk(fx, 26, -42)); }
      if (G(fx, 26, -42) === YEW) { PLAN.delete(lk(fx, 26, -42)); KIND.delete(lk(fx, 26, -42)); }
    }
    /* grand recessed arched entrance: deep dressed stone arch ring, glowing timber double doors */
    for (var z = 15; z <= 16; z++) {
      for (var y = 1; y <= 7; y++) { S(-4, y, z, (y & 1) ? STONE : SBRICK, 'portal'); S(4, y, z, (y & 1) ? STONE : SBRICK, 'portal'); }
      for (var y2 = 1; y2 <= 7; y2++) { S(-3, y2, z, STONE, 'portal'); S(3, y2, z, STONE, 'portal'); }
      S(-3, 8, z, STONE, 'portal'); S(3, 8, z, STONE, 'portal');
      S(-2, 8, z, STONE, 'portal'); S(2, 8, z, STONE, 'portal');
      S(-1, 9, z, STONE, 'portal'); S(1, 9, z, STONE, 'portal'); S(0, 9, z, STONE, 'portal');
      for (var x = -4; x <= 4; x++) S(x, 10, z, (Math.abs(x) === 4 || Math.abs(x) === 2) ? COBBLE : STONE, 'portal');
      S(0, 11, z, GOLDB, 'portal');
      /* doors: closed-look timber leaves set back in the reveal, glowing panels */
    }
    /* door leaves stand open inside the recess, banded with iron and glow */
    for (var y3 = 1; y3 <= 6; y3++) {
      var db = (y3 === 2 || y3 === 5) ? IRONB : YPLANK;
      S(-2, y3, 15, db, 'door'); S(2, y3, 15, db, 'door');
    }
    S(-2, 3, 15, GLOW, 'door'); S(2, 3, 15, GLOW, 'door');
    /* threshold step and broad approach */
    for (var x2 = -3; x2 <= 3; x2++) { S(x2, 0, 17, COBBLE, 'path'); S(x2, 0, 18, (x2 & 1) ? STONE : SBRICK, 'path'); }
    /* lanterns flanking the arch, hung on iron brackets */
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      S(s2 * 5, 6, 17, IRONB, 'lantern'); S(s2 * 5, 5, 17, LANTERN, 'lantern');
      S(s2 * 4, 4, 17, 0, 'air'); S(s2 * 4, 5, 17, 0, 'air'); S(s2 * 4, 6, 17, 0, 'air');
    }
  }


  function targetPass4() {
    /* roof: rich stepped dark-timber courses with slate shadow bands, timber ridge */
    function roofBlock(L, edge, ridge) {
      if (ridge) return YEW;
      if (edge) return (L % 2 === 0) ? YEW : 135;
      if (L >= 10) return YEW;
      if (L % 3 === 2) return 141;
      return (L % 2 === 0) ? YEW : 135;
    }
    for (var L = 0; L <= 11; L++) {
      var yR = CEIL + 2 + L;
      for (var x = -21 + L; x <= 21 - L; x++) for (var z = BZ - 2; z <= FZ + 2; z++) {
        var edge = Math.abs(x) === 21 - L && L < 11;
        var ridge = L === 11 && Math.abs(x) <= 1;
        if (z === FZ + 2 && !edge) continue; /* keep gable end face */
        S(x, yR, z, roofBlock(L, edge, ridge), 'roof');
      }
    }
    for (var L2 = 0; L2 <= 11; L2++) {
      var yR2 = CCEIL + 2 + L2;
      for (var x2 = -21 + L2; x2 <= 21 - L2; x2++) for (var z2 = -42; z2 <= -23; z2++) {
        var edge2 = Math.abs(x2) === 21 - L2 && L2 < 11;
        var ridge2 = L2 === 11 && Math.abs(x2) <= 1;
        if (z2 === -42 && !edge2) continue;
        S(x2, yR2, z2, roofBlock(L2, edge2, ridge2), 'roof');
      }
    }
    /* timber ridge caps */
    for (var z3 = BZ - 2; z3 <= FZ + 2; z3++) for (var x3 = -1; x3 <= 1; x3++) S(x3, CEIL + 13, z3, YEW, 'roof');
    for (var z4 = -42; z4 <= -23; z4++) for (var x4 = -1; x4 <= 1; x4++) S(x4, CCEIL + 13, z4, YEW, 'roof');

    /* Lord's bed: grand carved headboard, red-and-gold coverlet, cream pillows */
    for (var x5 = -3; x5 <= 3; x5++) {
      for (var y5 = UP + 1; y5 <= UP + 5; y5++) {
        var hb = YEW;
        if (x5 === -3 || x5 === 3) hb = (y5 === UP + 5) ? GOLDB : YEW;
        else if (y5 >= UP + 3 && y5 <= UP + 4) hb = ((x5 + y5) & 1) ? RCARPET : YPLANK;
        if (y5 === UP + 5) hb = (x5 === 0) ? GOLDB : ((x5 & 1) ? YEW : YPLANK);
        S(x5, y5, -40, hb, 'bed');
      }
      S(x5, UP + 6, -40, (x5 === 0) ? GOLDB : (Math.abs(x5) === 3 ? GOLDB : YEW), 'bed');
    }
    for (var x6 = -3; x6 <= 3; x6++) for (var z6 = -39; z6 <= -35; z6++) {
      var cb = RCARPET;
      if (x6 === -3 || x6 === 3) cb = (z6 === -37) ? WOOLYELLOW : RCARPET;
      if (z6 === -36 || z6 === -38) { if (Math.abs(x6) === 1) cb = WOOLYELLOW; }
      if (z6 === -37) {
        var d = Math.abs(x6);
        cb = d === 0 ? GOLDB : (d === 1 ? WOOLYELLOW : (d === 2 ? RCARPET : WOOLYELLOW));
      }
      if (z6 === -39) cb = WOOL; /* pillow row base */
      S(x6, UP + 2, z6, cb, 'bed');
    }
    S(-2, UP + 3, -39, WOOL, 'bed'); S(-1, UP + 3, -39, WOOL, 'bed'); S(1, UP + 3, -39, WOOL, 'bed'); S(2, UP + 3, -39, WOOL, 'bed');
    S(0, UP + 3, -39, RCARPET, 'bed');
    S(-2, UP + 3, -38, WOOL, 'bed'); S(2, UP + 3, -38, WOOL, 'bed');

    /* chamber chandelier: lift it so the bed reads clearly, keep chain connected */
    /* (chandelier at z -30 already in front of bed) */

    /* hall stair balustrades: crenellated stone parapets with gold-lit newels */
    for (var s = -1; s <= 1; s += 2) {
      for (var k = 1; k <= 8; k++) {
        var zz = 3 - k;
        S(s * 5, k + 1, zz, SBRICK, 'banister');
        S(s * 5, k + 2, zz, (k & 1) ? SBRICK : STONE, 'banister');
        S(s * 5, k + 3, zz, (k & 1) ? STONE : 0, 'banister');
        if (!(k & 1)) S(s * 5, k + 3, zz, 0, 'air');
      }
    }
    /* gallery parapet crenellations */
    for (var x7 = -14; x7 <= 14; x7++) {
      if (Math.abs(x7) <= 2) continue;
      S(x7, UP + 1, -17, SBRICK, 'banister');
      S(x7, UP + 2, -17, (x7 & 1) ? STONE : SBRICK, 'banister');
      if ((x7 & 1) === 0) S(x7, UP + 3, -17, STONE, 'banister');
      else S(x7, UP + 3, -17, 0, 'air');
    }
  }


  function targetPass5() {
    /* gable ends in dark timber to match the stepped timber roof */
    for (var zi = 0; zi < 2; zi++) {
      var zz = zi ? -42 : 16;
      var base = zi ? CCEIL + 2 : CEIL + 2;
      for (var y = base; y <= base + 12; y++) for (var x = -21; x <= 21; x++) {
        var b = G(x, y, zz);
        if (b === SLATE || b === DARKB) S(x, y, zz, ((y - base) % 3 === 2) ? 141 : YEW, 'roof');
      }
    }
    /* glowing timber double doors visible in the recessed arch, centre left open for walking */
    for (var s = -1; s <= 1; s += 2) for (var y2 = 1; y2 <= 6; y2++) {
      var db = (y2 === 2 || y2 === 5) ? IRONB : YPLANK;
      if (y2 === 3) db = GLOW;
      S(s * 2, y2, 16, db, 'door');
    }
    S(-1, 7, 16, YEW, 'door'); S(1, 7, 16, YEW, 'door'); S(0, 7, 16, 0, 'air');
  }


  function targetPass6() {
    /* chamber chandelier hung high above the bed, so the bed and floor stay clear */
    for (var x = -4; x <= 4; x++) for (var z = -34; z <= -26; z++) for (var y = UP + 1; y <= CCEIL - 1; y++) {
      if ((KIND.get(lk(x, y, z)) || '') === 'chandelier') S(x, y, z, 0, 'air');
    }
    var cx = 0, cz = -31, top = CCEIL - 1;
    for (var y2 = 22; y2 <= top; y2++) S(cx, y2, cz, IRONB, 'chandelier');
    /* upper ring */
    for (var d = -3; d <= 3; d++) {
      if (d === 0) continue;
      S(cx + d, 24, cz, YEW, 'chandelier'); S(cx, 24, cz + d, YEW, 'chandelier');
    }
    for (var k = -2; k <= 2; k++) {
      S(cx + 3, 24, cz + k, YEW, 'chandelier'); S(cx - 3, 24, cz + k, YEW, 'chandelier');
      S(cx + k, 24, cz + 3, YEW, 'chandelier'); S(cx + k, 24, cz - 3, YEW, 'chandelier');
    }
    var tips = [[3, 0], [-3, 0], [0, 3], [0, -3], [3, 3], [-3, 3], [3, -3], [-3, -3]];
    for (var t = 0; t < tips.length; t++) { S(cx + tips[t][0], 25, cz + tips[t][1], WOOL, 'chandelier'); S(cx + tips[t][0], 26, cz + tips[t][1], GLOW, 'chandelier'); }
    /* lower smaller tier */
    for (var d2 = -2; d2 <= 2; d2++) { if (!d2) continue; S(cx + d2, 22, cz, YEW, 'chandelier'); S(cx, 22, cz + d2, YEW, 'chandelier'); }
    for (var k2 = -2; k2 <= 2; k2++) { S(cx + 2, 22, cz + k2, YEW, 'chandelier'); S(cx - 2, 22, cz + k2, YEW, 'chandelier'); S(cx + k2, 22, cz + 2, YEW, 'chandelier'); S(cx + k2, 22, cz - 2, YEW, 'chandelier'); }
    var tips2 = [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2]];
    for (var t2 = 0; t2 < tips2.length; t2++) { S(cx + tips2[t2][0], 23, cz + tips2[t2][1], WOOL, 'chandelier'); }
    S(cx + 2, 23, cz, GLOW, 'chandelier'); S(cx - 2, 23, cz, GLOW, 'chandelier'); S(cx, 23, cz + 2, GLOW, 'chandelier'); S(cx, 23, cz - 2, GLOW, 'chandelier');
    S(cx, 21, cz, GOLDB, 'chandelier');
  }


  /* ================= FINAL POLISH PASS (surgical) ================= */
  function finalPolish() {
    var x, y, z, s, i;
    /* 1a. Lord's bed: strip the four-poster frame, canopy rails, drapes and old bedding */
    for (x = -6; x <= 6; x++) for (z = -40; z <= -32; z++) for (y = UP + 1; y <= CCEIL - 1; y++) {
      var kd = KIND.get(lk(x, y, z)) || '';
      if (kd === 'bed') S(x, y, z, 0, 'air');
      if ((kd === 'table' || kd === 'candle' || kd === 'lantern') && Math.abs(x) >= 4 && Math.abs(x) <= 6 && z <= -38) S(x, y, z, 0, 'air');
    }
    /* headboard posts left standing at z -40 x +-4 (four-poster) */
    for (s = -1; s <= 1; s += 2) for (y = UP + 1; y <= CCEIL - 1; y++) {
      if ((KIND.get(lk(s * 4, y, -40)) || '') === 'bed') S(s * 4, y, -40, 0, 'air');
    }
    /* move the ornate chest forward so the longer bed has room at its foot */
    for (x = -3; x <= 3; x++) for (z = -35; z <= -31; z++) for (y = UP + 1; y <= UP + 4; y++) {
      if ((KIND.get(lk(x, y, z)) || '') === 'chest') S(x, y, z, 0, 'air');
    }
    for (x = -2; x <= 2; x++) for (z = -31; z <= -29; z++) {
      var edgeC = (x === -2 || x === 2 || z === -31 || z === -29);
      S(x, UP + 1, z, edgeC ? YEW : CHEST, 'chest');
      S(x, UP + 2, z, edgeC ? (((x + z) & 1) ? GOLDB : YEW) : YPLANK, 'chest');
    }
    S(0, UP + 1, -29, GOLDB, 'chest');
    S(0, UP + 2, -30, GOLDB, 'chest');
    S(-2, UP + 3, -30, YEW, 'chest'); S(2, UP + 3, -30, YEW, 'chest'); S(-1, UP + 3, -30, YPLANK, 'chest'); S(0, UP + 3, -30, GOLDB, 'chest'); S(1, UP + 3, -30, YPLANK, 'chest');

    /* wide open royal bed: 7 wide (x -3..3) x 8 long (z -40..-33), no front posts */
    /* tall carved headboard against the back wall */
    for (x = -3; x <= 3; x++) {
      for (y = UP + 1; y <= UP + 5; y++) {
        var hb = YEW;
        if (Math.abs(x) === 3) hb = YEW;
        else if (y >= UP + 2 && y <= UP + 4) hb = ((x === 0 && y === UP + 3) ? GOLDB : (((x + y) & 1) ? YEW : YPLANK));
        if (y === UP + 1) hb = YEW;
        S(x, y, -40, hb, 'bed');
      }
      /* carved crest rail with gold finials */
      S(x, UP + 6, -40, (x === 0) ? GOLDB : ((x & 1) ? YEW : YPLANK), 'bed');
    }
    for (s = -1; s <= 1; s += 2) {
      for (y = UP + 1; y <= UP + 6; y++) S(s * 3, y, -40, YEW, 'bed');
      S(s * 3, UP + 7, -40, GOLDB, 'bed');
    }
    S(0, UP + 7, -40, GOLDB, 'bed');
    S(-1, UP + 7, -40, YEW, 'bed'); S(1, UP + 7, -40, YEW, 'bed');
    /* bed frame and mattress: z -39..-34 */
    for (x = -3; x <= 3; x++) for (z = -39; z <= -34; z++) {
      S(x, UP + 1, z, YEW, 'bed');
      var side = (x === -3 || x === 3);
      var end = (z === -34);
      var cb;
      if (side || end || z === -39) cb = WOOLYELLOW;          /* clean gold border */
      else cb = RCARPET;
      S(x, UP + 2, z, cb, 'bed');
    }
    /* central gold diamond on the crimson field */
    S(0, UP + 2, -36, GOLDB, 'bed');
    S(-1, UP + 2, -36, WOOLYELLOW, 'bed'); S(1, UP + 2, -36, WOOLYELLOW, 'bed');
    S(0, UP + 2, -37, WOOLYELLOW, 'bed'); S(0, UP + 2, -35, WOOLYELLOW, 'bed');
    /* crimson skirt band on the visible side of the frame */
    for (z = -39; z <= -34; z++) { S(-3, UP + 1, z, RCARPET, 'bed'); S(3, UP + 1, z, RCARPET, 'bed'); }
    for (x = -3; x <= 3; x++) S(x, UP + 1, -34, RCARPET, 'bed');
    /* cream pillows against the headboard */
    for (x = -2; x <= 2; x++) S(x, UP + 3, -39, WOOL, 'bed');
    S(-2, UP + 3, -38, WOOL, 'bed'); S(2, UP + 3, -38, WOOL, 'bed');
    S(0, UP + 3, -39, RCARPET, 'bed');
    /* low carved footboard */
    for (x = -3; x <= 3; x++) {
      S(x, UP + 1, -33, YEW, 'bed');
      S(x, UP + 2, -33, (x === 0) ? GOLDB : ((Math.abs(x) === 3) ? YEW : YPLANK), 'bed');
      S(x, UP + 3, -33, (Math.abs(x) === 3) ? GOLDB : ((x & 1) ? YEW : 0), 'bed');
      if (x & 1 && Math.abs(x) !== 3) S(x, UP + 3, -33, 0, 'air');
    }
    S(-3, UP + 3, -33, GOLDB, 'bed'); S(3, UP + 3, -33, GOLDB, 'bed');
    /* compact bedside lanterns on small wooden nightstands */
    for (s = -1; s <= 1; s += 2) {
      var nx = s * 5;
      S(nx, UP + 1, -39, YEW, 'table'); S(nx, UP + 2, -39, YPLANK, 'table');
      S(nx, UP + 3, -39, LANTERN, 'lantern');
      S(nx, UP + 1, -38, YEW, 'table'); S(nx, UP + 2, -38, YPLANK, 'table');
    }

    /* 1b. chamber chandelier: slim, high, tight under the ceiling, hung over the head of the bed */
    for (x = -5; x <= 5; x++) for (z = -36; z <= -25; z++) for (y = UP + 1; y <= CCEIL - 1; y++) {
      if ((KIND.get(lk(x, y, z)) || '') === 'chandelier') S(x, y, z, 0, 'air');
    }
    var ccx = 0, ccz = -36;
    /* iron chain from the ceiling down to a small gold crown */
    S(ccx, CCEIL - 1, ccz, IRONB, 'chandelier');
    S(ccx, CCEIL - 2, ccz, IRONB, 'chandelier');
    S(ccx, CCEIL - 3, ccz, GOLDB, 'chandelier');
    /* slim gold ring */
    S(ccx + 1, CCEIL - 3, ccz, GOLDB, 'chandelier'); S(ccx - 1, CCEIL - 3, ccz, GOLDB, 'chandelier');
    S(ccx, CCEIL - 3, ccz + 1, GOLDB, 'chandelier'); S(ccx, CCEIL - 3, ccz - 1, GOLDB, 'chandelier');
    /* four candle arms with glowing lanterns */
    var carm = [[2, 0], [-2, 0], [0, 2], [0, -2]];
    for (i = 0; i < carm.length; i++) {
      S(ccx + carm[i][0], CCEIL - 3, ccz + carm[i][1], IRONB, 'chandelier');
      S(ccx + carm[i][0], CCEIL - 2, ccz + carm[i][1], LANTERN, 'chandelier');
    }
    S(ccx, CCEIL - 4, ccz, GOLDB, 'chandelier');

    /* 1c. broad patterned crimson-and-gold rug around the bed and sitting area */
    for (x = -11; x <= 11; x++) for (z = -40; z <= -27; z++) {
      var ax = Math.abs(x);
      var e = Math.min(11 - ax, Math.min(z + 40, -27 - z));
      var rb;
      if (e === 0) rb = YEW;
      else if (e === 1) rb = WOOLYELLOW;
      else if (e === 2) rb = RCARPET;
      else if (e === 3) rb = WOOLYELLOW;
      else {
        var dd = ax + Math.abs(z + 33.5);
        if (dd < 2) rb = GOLDB;
        else if (dd < 3.5) rb = WOOLYELLOW;
        else if (dd < 5) rb = RCARPET;
        else if (((ax + z + 40) % 4) === 0) rb = WOOLYELLOW;
        else if (((ax * 2 + z + 40) % 5) === 0) rb = TAPESTRY;
        else rb = RCARPET;
      }
      S(x, UP, z, rb, 'rug');
    }

    /* 1d. back-wall bookshelf bays: clear recessed bays with book rows and dark-timber frames */
    var BAYS = [[-12, -10], [-6, -5], [5, 6], [10, 12]];
    for (i = 0; i < BAYS.length; i++) {
      var b0 = BAYS[i][0], b1 = BAYS[i][1];
      for (x = b0; x <= b1; x++) for (y = UP + 1; y <= CCEIL - 2; y++) {
        var shelf = ((y - UP) % 2 === 0);
        var bb = shelf ? YEW : (((x + y) % 3 === 0) ? TAPESTRY : (((x + y) % 3 === 1) ? RCARPET : BOOKSHELF));
        if (y === UP + 1) bb = YEW;
        S(x, y, -40, bb, 'bookshelf');
      }
      for (y = UP + 1; y <= CCEIL - 2; y++) { S(b0 - 1, y, -40, YEW, 'shelf'); S(b1 + 1, y, -40, YEW, 'shelf'); }
      for (x = b0 - 1; x <= b1 + 1; x++) S(x, CCEIL - 2, -40, YEW, 'shelf');
    }
    /* corner bays: book rows instead of plain brown */
    for (s = -1; s <= 1; s += 2) for (x = 14; x <= 16; x++) for (y = UP + 2; y <= CCEIL - 2; y++) {
      if (G(s * x, y, -40) === BOOKSHELF && ((y - UP) % 2 === 1)) S(s * x, y, -40, ((x + y) % 3 === 0) ? RCARPET : ((x + y) % 3 === 1 ? TAPESTRY : BOOKSHELF), 'bookshelf');
    }

    /* 2. entry hall ceiling trusses spaced wider: every 8 blocks */
    /* hall chandelier chains that hung from a removed truss: carry the chain up to the ceiling */
    for (x = -1; x <= 1; x++) for (z = -21; z <= 13; z++) {
      if ((KIND.get(lk(x, CEIL - 2, z)) || '') === 'chandelier' && (G(x, CEIL - 1, z) === undefined || G(x, CEIL - 1, z) === 0)) S(x, CEIL - 1, z, IRONB, 'chandelier');
    }
    var KEEPZ = { 12: 1, 4: 1, '-4': 1, '-12': 1, '-20': 1 };
    var ks = [];
    PLAN.forEach(function (b, k) { ks.push(k); });
    for (i = 0; i < ks.length; i++) {
      var k2 = ks[i], kd2 = KIND.get(k2) || '';
      if (kd2 !== 'truss' && kd2 !== 'corbel') continue;
      var p2 = k2.split(','), zz2 = +p2[2];
      if (zz2 > -22 && zz2 < 15 && !KEEPZ[zz2]) { PLAN.delete(k2); KIND.delete(k2); }
    }

    for (s = -1; s <= 1; s += 2) {
      for (y = 19; y <= 26; y++) if (G(s * 21, y, -33) === GLOW) S(s * 21, y, -33, 0, 'air');
      for (y = 19; y <= 26; y++) if (G(s * 20, y, -33) === GLOW) S(s * 20, y, -33, GLASS, 'window');
    }
    /* 3. exterior: remove tall protruding amber glow columns in front of the lancets,
          glow the lancet glass itself, and hang compact 2-block sconces beside them */
    for (s = -1; s <= 1; s += 2) {
      var LZ = [-9, -1, 7];
      for (i = 0; i < LZ.length; i++) {
        for (y = 8; y <= 15; y++) if (G(s * 21, y, LZ[i]) === GLOW) S(s * 21, y, LZ[i], 0, 'air');
        for (y = 9; y <= 14; y++) if (G(s * 20, y, LZ[i]) === GLOW) S(s * 20, y, LZ[i], GLASS, 'window');
        /* sconce beside the lancet */
        var sz = LZ[i] + 3;
        if (G(s * 21, 11, sz) === undefined || G(s * 21, 11, sz) === 0) {
          S(s * 21, 11, sz, IRONB, 'sconce'); S(s * 21, 12, sz, LANTERN, 'sconce');
        }
      }
      /* old 2-block torches: iron bracket + lantern */
      var TZ4 = [-34, -26, -18, -10, -2, 6];
      for (i = 0; i < TZ4.length; i++) {
        if (G(s * 21, 11, TZ4[i]) === YEW) S(s * 21, 11, TZ4[i], IRONB, 'sconce');
        if (G(s * 21, 12, TZ4[i]) === GLOW) S(s * 21, 12, TZ4[i], LANTERN, 'sconce');
      }
    }
    var FX = [-14, -8, 8, 14];
    for (i = 0; i < FX.length; i++) {
      for (y = 8; y <= 15; y++) if (G(FX[i], y, 17) === GLOW) S(FX[i], y, 17, 0, 'air');
      for (y = 9; y <= 14; y++) if (G(FX[i], y, 16) === GLOW) S(FX[i], y, 16, GLASS, 'window');
    }
    for (s = -1; s <= 1; s += 2) {
      if (G(s * 6, 6, 17) === YEW) S(s * 6, 6, 17, IRONB, 'sconce');
      if (G(s * 6, 7, 17) === GLOW) S(s * 6, 7, 17, LANTERN, 'sconce');
      if (G(s * 11, 14, 17) === YEW) S(s * 11, 14, 17, IRONB, 'sconce');
      if (G(s * 11, 15, 17) === GLOW) S(s * 11, 15, 17, LANTERN, 'sconce');
      /* compact sconces flanking the entrance arch */
      if (G(s * 5, 6, 17) === IRONB) S(s * 5, 5, 17, LANTERN, 'lantern');
    }
  }

  function buildPlan() {
    PLAN = new Map(); KIND = new Map();
    buildHall();
    buildStairs();
    buildDividingWall();
    buildChamber();
    buildDecor();
    buildExterior();
    detailShell();
    detailWindows();
    detailTowers();
    detailParapets();
    detailRoof();
    detailRidgeTower();
    detailPortico();
    detailHall();
    detailChandeliers();
    detailChamber();
    targetPass();
    targetPass2();
    targetPass3();
    targetPass4();
    targetPass5();
    targetPass6();
    finalPolish();
  }

  /* ---------- world placement ---------- */
  var CX = 0, CZ = 0, SITE = null, seenWorld = null, FY = 46, ROADSKIP = 0;
  var TOPREL = 43;

  function groundMedian() {
    var vals = [];
    for (var a = -FOOTX; a <= FOOTX; a += 3) for (var b = ZMIN; b <= ZMAX; b += 3) {
      var w = l2w(a, b);
      vals.push(fastTop(w[0], w[1]).y);
    }
    vals.sort(function (p, q) { return p - q; });
    return vals[Math.floor(vals.length / 2)] + 1;
  }
  function inKeep(lx, lz) { return lx >= -26 && lx <= 26 && lz >= -47 && lz <= 21; }
  function inPath(lx, lz) { return Math.abs(lx) <= 5 && lz >= 21 && lz <= 39; }

  function initOffBuf() {
    if (!hasFarEarthHook()) { OFF_ON = 0; OFF_BUF = null; return; }
    var corners = [l2w(-FOOTX, ZMIN), l2w(FOOTX, ZMIN), l2w(-FOOTX, ZMAX), l2w(FOOTX, ZMAX)];
    var x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, anyOff = false;
    for (var i = 0; i < 4; i++) {
      if (corners[i][0] < x0) x0 = corners[i][0];
      if (corners[i][0] > x1) x1 = corners[i][0];
      if (corners[i][1] < z0) z0 = corners[i][1];
      if (corners[i][1] > z1) z1 = corners[i][1];
      if (!inStored(corners[i][0], corners[i][1])) anyOff = true;
    }
    if (!anyOff) { OFF_ON = 0; OFF_BUF = null; return; }
    OFF_X0 = Math.floor(x0); OFF_X1 = Math.ceil(x1);
    OFF_Z0 = Math.floor(z0); OFF_Z1 = Math.ceil(z1);
    OFF_W = OFF_X1 - OFF_X0 + 1; OFF_D = OFF_Z1 - OFF_Z0 + 1;
    OFF_TOP = Math.min(H - 1, FY + TOPREL + 2);
    OFF_BUF = new Int16Array(OFF_W * H * OFF_D);
    OFF_BUF.fill(-1);
    OFF_ON = 0;
  }

  var STAMP = null, STAMP_TIMER = 0;
  function startStamp() {
    modified = 0; outsideN = 0; TOUCH = {}; BATCH_TOUCH = {}; ROADSKIP = 0;
    ORIG = new Map();
    palette();
    FY = clamp(groundMedian(), SEA + 2, 88 - TOPREL);
    buildPlan();
    initOffBuf();
    var cols = [];
    for (var lx = -FOOTX; lx <= FOOTX; lx++) for (var lz = ZMIN; lz <= ZMAX; lz++) {
      var keep = inKeep(lx, lz), path = inPath(lx, lz);
      if (keep || path) cols.push([lx, lz, keep ? 1 : 0, path ? 1 : 0]);
    }
    STAMP = {
      cols: cols, idx: 0, tStart: (typeof performance !== 'undefined' ? performance.now() : 0),
      blockCount: 0, maxTop: 0, terr: 0, counts: {}
    };
    U.stamping = 1;
  }
  function stepStamp(budgetMs) {
    if (!STAMP) startStamp();
    var t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
    BATCH_TOUCH = {};
    while (STAMP && STAMP.idx < STAMP.cols.length) {
      var c = STAMP.cols[STAMP.idx++];
      var lx = c[0], lz = c[1], keep = !!c[2], path = !!c[3];
      var w = l2w(lx, lz), wx = w[0], wz = w[1];
      if (onRoad(wx, wz)) { ROADSKIP++; continue; }
      var nat = fastTop(wx, wz).y;
      /* level the pad: fill up to FY-1, top course blends with the land */
      var edge = keep ? (lx <= -25 || lx >= 25 || lz <= -46 || (lz >= 20 && !path)) : (Math.abs(lx) >= 5 || lz >= 38);
      for (var yf = Math.min(nat, FY - 1) - 2; yf <= FY - 1; yf++) {
        if (yf < 1) continue;
        var cur = getv(wx, yf, wz);
        if (yf === FY - 1) {
          if (edge && nat >= FY - 1) continue;
          put(wx, yf, wz, edge ? (hsh(wx, wz, 61) > 0.5 ? GRASS : MOSS) : (keep && !path ? STONE : (hsh(wx, wz, 62) > 0.6 ? COBBLE : GRASS)));
          STAMP.terr++;
        } else if (yf > nat || !cur || LIQ[cur] || PLANTB[cur] || TREEB[cur]) put(wx, yf, wz, yf >= FY - 3 ? DIRT : STONE);
      }
      /* clear everything above the pad inside the footprint (terrain, trees, plants) */
      var clearTo = Math.min(H - 2, inStored(wx, wz) ? Math.max(FY + TOPREL + 2, nat + 14) : (nat + 16));
      for (var yc = FY; yc <= clearTo; yc++) {
        var ob = getv(wx, yc, wz);
        if (!ob) continue;
        put(wx, yc, wz, 0);
      }
      /* structure */
      for (var y = -8; y <= TOPREL; y++) {
        var k = lk(lx, y, lz);
        if (!PLAN.has(k)) continue;
        var b = PLAN.get(k);
        var wy = FY + y;
        if (wy < 1 || wy > 88) continue;
        if (b === 0) continue;
        put(wx, wy, wz, b);
        STAMP.blockCount++;
        var kd = KIND.get(k) || '';
        STAMP.counts[kd] = (STAMP.counts[kd] || 0) + 1;
        if (wy > STAMP.maxTop) STAMP.maxTop = wy;
      }
      if (budgetMs > 0 && (STAMP.idx & 15) === 0 && typeof performance !== 'undefined' && (performance.now() - t0) >= budgetMs) {
        return false;
      }
    }
    if (OFF_BUF) activateOffLayer();
    flushDirty(TOUCH, budgetMs === 0);
    BATCH_TOUCH = {};
    if (STAMP) {
      var counts = STAMP.counts;
      U.blockCount = STAMP.blockCount;
      U.terrainCells = STAMP.terr;
      U.roadCellsSkipped = ROADSKIP;
      U.floorY = FY; U.topY = STAMP.maxTop;
      U.outsideCells = outsideN; U.chunksDirtied = Object.keys(TOUCH).length;
      U.hallBlocks = (counts.wall || 0) + (counts.column || 0) + (counts.ceiling || 0) + (counts.floor || 0);
      U.chamberBlocks = counts.fill || 0;
      U.stairBlocks = (counts.stair || 0) + (counts.gallery || 0) + (counts.banister || 0);
      U.bannerBlocks = counts.banner || 0; U.statueBlocks = counts.statue || 0;
      U.chandelierBlocks = (counts.chandelier || 0) + (counts.lantern || 0);
      U.bookshelfBlocks = counts.bookshelf || 0; U.rugBlocks = counts.rug || 0;
      U.exteriorBlocks = (counts.roof || 0) + (counts.portal || 0) + (counts.path || 0);
      U.towerBlocks = counts.tower || 0;
      var gl = 0; PLAN.forEach(function (b) { if (b === GLOW || b === LANTERN) gl++; }); U.glowBlocks = gl;
      U.counts = counts;
      recordPoints();
      U.built = 1; U.stamped = 1; U.stamping = 0; U.runs++;
      U.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - STAMP.tStart));
      STAMP = null;
    }
    return true;
  }

  function ready() {
    sync();
    if (!world || !T) return false;
    try { if (typeof started !== 'undefined' && !started) return false; } catch (_) {}
    try { var DM = gv('DIM'); if (DM && DM.cur) return false; } catch (_) {}
    try { if (typeof cityGen !== 'undefined' && cityGen) return false; } catch (_) {}
    try {
      if (IS_BROWSER) {
        /* v1.2.389: stamp during load so the keep is present before the first frame */
      }
    } catch (_) {}
    return true;
  }

  function recordPoints() {
    function pt(kind, lx, rel, lz) { var w = l2w(lx, lz); return { kind: kind, x: w[0], y: FY + rel, z: w[1] }; }
    U.points = [
      pt('approach', 0, 1, 34),
      pt('hall_entry', 0, 1, 12),
      pt('grand_stairs', 0, 2, 2),
      pt('landing', 0, 9, -8),
      pt('upper_gallery', 0, UP + 1, -19),
      pt('lords_chamber', 0, UP + 1, -26),
      pt('library', 15, UP + 1, -36),
      pt('bed', 0, UP + 3, -37),
      pt('chest', 0, UP + 1, -30)
    ];
  }

  function finishLocate(site) {
    SITE = site;
    if (!SITE) { U.siteReady = 0; return; }
    CX = SITE[0]; CZ = SITE[1];
    U.site = [CX, CZ]; U.center = [CX, CZ];
    FY = clamp(groundMedian(), SEA + 2, 88 - TOPREL);
    U.floorY = FY;
    U.siteReady = 1;
    recordPoints();
  }
  function locateSync() {
    palette();
    if (SCAN_TIMER) { clearTimeout(SCAN_TIMER); SCAN_TIMER = 0; }
    var res = stepScan(0);
    finishLocate(res.site);
  }
  function locateAsync() {
    if (SCAN_TIMER || U.siteReady) return;
    palette();
    function pump() {
      SCAN_TIMER = 0;
      if (isOff() || !ready() || U.siteReady) { SCAN = null; return; }
      var res = stepScan(11);
      if (res.done) {
        finishLocate(res.site);
        if (U.siteReady && !U.built && (U.forced || playerNear())) runAsync();
      } else {
        SCAN_TIMER = setTimeout(pump, 16);
      }
    }
    pump();
  }

  function runSync() {
    if (STAMP_TIMER) { clearTimeout(STAMP_TIMER); STAMP_TIMER = 0; }
    stepStamp(0);
  }
  function runAsync() {
    if (STAMP_TIMER || U.built) return;
    function pump() {
      STAMP_TIMER = 0;
      if (isOff() || !ready() || U.built) { STAMP = null; U.stamping = 0; return; }
      if (!stepStamp(9)) {
        STAMP_TIMER = setTimeout(pump, 16);
      }
    }
    pump();
  }

  function playerNear() {
    try {
      var P0 = gv('P');
      if (!P0 || !SITE) return false;
      var d = Math.hypot(P0.x - SITE[0], P0.z - SITE[1]);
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
        if (SCAN_TIMER) { clearTimeout(SCAN_TIMER); SCAN_TIMER = 0; }
        if (STAMP_TIMER) { clearTimeout(STAMP_TIMER); STAMP_TIMER = 0; }
        SCAN = null; STAMP = null; OFF_ON = 0; OFF_BUF = null;
        U.built = 0; U.stamped = 0; U.stamping = 0; U.siteReady = 0; ORIG = new Map();
      }
      if (!U.siteReady) locateSync();
      if (!U.siteReady || U.built) return;
      U.waiting = 0;
      U.forced = 1;
      runSync();
    } catch (e) { ERR('tick', e); }
  }

  U.stats = function () {
    var o = {};
    for (var k in U) if (typeof U[k] !== 'function') o[k] = U[k];
    o.enabled = isOff() ? 0 : 1;
    o.points = U.points.slice();
    o.drawCalls = 0; o.lights = 0; o.rafLoops = 0;
    o.journal = ORIG.size;
    return o;
  };
  function standY(x, z, hint) {
    var ty = hint;
    for (var yy = Math.min(H - 3, hint + 6); yy >= Math.max(1, hint - 8); yy--) {
      var b = getv(x, yy, z);
      if (b && !LIQ[b] && !getv(x, yy + 1, z) && !getv(x, yy + 2, z)) { ty = yy + 1; break; }
    }
    return ty;
  }
  U.teleportTo = function (where) {
    try {
      if (isOff()) return false;
      if (!ready()) return false;
      if (seenWorld !== world) {
        seenWorld = world;
        SCAN = null; STAMP = null; OFF_ON = 0; OFF_BUF = null;
        U.built = 0; U.stamped = 0; U.stamping = 0; U.siteReady = 0; ORIG = new Map();
      }
      if (!U.siteReady) locateSync();
      if (!U.siteReady) return false;
      if (!U.built) { U.forced = 1; runSync(); }
      var P0 = gv('P'); if (!P0 || !SITE) return false;
      var p = U.points.filter(function (q) { return q.kind === (where || 'approach'); })[0] || U.points[0];
      var ty = standY(p.x, p.z, p.y);
      P0.x = p.x + 0.5; P0.y = ty + 0.01; P0.z = p.z + 0.5;
      try { if (P0.vel) { P0.vel.x = 0; P0.vel.y = 0; P0.vel.z = 0; } } catch (_) {}
      if (OFF_ON) { ensureFarEarthHook(); flushDirty(TOUCH, true); }
      return [P0.x, P0.y, P0.z];
    } catch (e) { ERR('teleport', e); return false; }
  };
  U.disable = function () {
    U.liveDisabled = 1; U.enabled = 0; U.forced = 0; U.stamping = 0;
    if (SCAN_TIMER) { clearTimeout(SCAN_TIMER); SCAN_TIMER = 0; }
    if (STAMP_TIMER) { clearTimeout(STAMP_TIMER); STAMP_TIMER = 0; }
    SCAN = null; STAMP = null;
    try { sync(); restoreAll(); } catch (e) { ERR('disable', e); }
    U.built = 0; U.stamped = 0;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    seenWorld = null; U.built = 0; U.stamped = 0; U.stamping = 0;
    tick();
  };
  U.plan = function () { var out = []; PLAN.forEach(function (b, k) { out.push([k, b, KIND.get(k) || '']); }); return out; };
  U.localToWorld = function (lx, lz) { return l2w(lx, lz); };
  U.tick = tick;

  try { setTimeout(tick, 0); } catch (_) {}
  try { setInterval(function () { if (!U.built) tick(); }, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
