
/* GLX-SPAWN-HIGHLAND-VILLAGE-379: spawn Highland village built from REAL 1x1x1 Glencraft world blocks.
   Welcoming cobbled village square at the exact spawn, mossy stone well off to one side,
   winding cobble lanes and wide stepped hillside stairs across lush terraced grassy shelves,
   low dry-stone retaining walls, mossy kerbs, heather patches, glowrock lantern posts,
   solid-block Highland oaks and pines, stone-and-timber cottages with steep slate gables,
   a tower-house manor, and a grand triple-gable keep complex with a crenellated donjon
   on the ridge behind the village, all hollow and walkable with interior stairs.
   Stamps once when the player is near spawn, then its timer stops working.
   Off-switches: ?noSpawnVillage379=1, window.__noSpawnVillage379, localStorage.glen_nospawnvillage379 === '1'. */
(function glxSpawnHighlandVillage379(WIN) {
  'use strict';
  if (!WIN || WIN.__spawnVillage379) return;

  var U = WIN.__spawnVillage379 = {
    ver: 'glx-spawn-highland-village-379', enabled: 1, built: 0, runs: 0, ticks: 0,
    blockCount: 0, changed: 0, cottages: 0, trees: 0, lanterns: 0, ms: 0,
    spawn: null, groundY: null, topY: null, mapMode: '', err: null, restored: 0,
    drawCalls: 0, lights: 0, rafLoops: 0, points: {}, liveDisabled: 0, castleCellsSkipped: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noSpawnVillage379) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noSpawnVillage379=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nospawnvillage379') === '1') return true; } catch (_) {}
    return false;
  }
  function gv(name) {
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    try { return WIN[name]; } catch (_) { return undefined; }
  }

  var W = 864, H = 128, D = 864, SEA = 41, world = null;
  var _getB = null, _setB = null, _markDirty = null, _placedSet = null, _CH = 26;
  function sync() {
    W = gv('W') || 864; H = gv('H') || 128; D = gv('D') || 864;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 41;
    world = gv('world') || null;
    var g = gv('getB'); _getB = typeof g === 'function' ? g : null;
    var sb = gv('setB'); _setB = typeof sb === 'function' ? sb : null;
    var md = gv('markDirty'); _markDirty = typeof md === 'function' ? md : null;
    _placedSet = gv('placedSet') || null;
    var ch = gv('CH'); _CH = (typeof ch === 'number' && ch > 0) ? ch : 26;
  }
  function inStored(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  function isBrowserEnv() { return typeof document !== 'undefined' && typeof document.getElementById === 'function'; }
  function loadingScreenActive() {
    try {
      if (!isBrowserEnv()) return false;
      var ld = document.getElementById('scr-loading');
      if (ld && ld.classList && ld.classList.contains('on')) return true;
      var bt = document.getElementById('scr-boot');
      if (bt && bt.classList && bt.classList.contains('on')) return true;
      var mn = document.getElementById('menu');
      if (mn && mn.classList && !mn.classList.contains('hidden')) return true;
    } catch (_) {}
    return false;
  }

  /* flat Int16Array staged buffer during planning (0 string allocs, 0 live setB/c324 churn mid-plan) */
  var STAGE_BUF = null, STAGE_KEYS = null;
  var stX0 = 0, stZ0 = 0, stW = 0, stH = 92, stD = 0;
  /* read-through snapshot of the live world under the staged plan, full world height:
     planning only writes STAGE_BUF, so each live cell is fetched through getB at most once */
  var BASE_BUF = null, baseH = 0, OUT_N = 0;
  function initStageBuf(sx, sz) {
    stX0 = sx - 72; stZ0 = sz - 70;
    stW = 152; stH = 92; stD = 142;
    STAGE_BUF = new Int16Array(stW * stH * stD);
    STAGE_BUF.fill(-1);
    STAGE_KEYS = new Map(); /* only changed cells (key -> v) */
    baseH = Math.max(H, stH);
    BASE_BUF = new Int32Array(stW * baseH * stD);
    BASE_BUF.fill(-1);
    OUT_N = 0;
  }
  function stageIdx(x, y, z) {
    var lx = x - stX0, lz = z - stZ0;
    if (lx < 0 || lx >= stW || lz < 0 || lz >= stD || y < 0 || y >= stH) return -1;
    return (lx * stH + y) * stD + lz;
  }

  function getv(x, y, z) {
    if (y < 0 || y >= H) return 0;
    if (STAGE_BUF) {
      var lx = x - stX0, lz = z - stZ0;
      if (lx >= 0 && lx < stW && lz >= 0 && lz < stD) {
        if (y < stH) {
          var sv = STAGE_BUF[(lx * stH + y) * stD + lz];
          if (sv >= 0) return sv;
        }
        var bi = (lx * stD + lz) * baseH + y;
        var bv = BASE_BUF[bi];
        if (bv >= 0) return bv;
        if (_getB) { try { bv = _getB(x, y, z) || 0; BASE_BUF[bi] = bv; return bv; } catch (_) {} }
      } else if (OUT_N && STAGE_KEYS) {
        var mv = STAGE_KEYS.get(x + ',' + y + ',' + z);
        if (mv !== undefined) return mv;
      }
    }
    if (_getB) { try { return _getB(x, y, z) || 0; } catch (_) {} }
    if (inStored(x, z) && world) return world[(x * H + y) * D + z] || 0;
    return 0;
  }
  function isPlaced(x, y, z) {
    try { if (!inStored(x, z)) return false; return !!(_placedSet && _placedSet.has((x * H + y) * D + z)); } catch (_) { return false; }
  }

  /* journal: key -> [prevVisible, prevWorld, hadEdit, prevEdit] */
  var ORIG = new Map();
  var TOUCH = {};
  function editMap() { try { var e = WIN.__c320; return e && e.edits ? e.edits : null; } catch (_) { return null; } }
  function useFearthPath() { try { var e = WIN.__c320; return !!(e && typeof e.fearth === 'function'); } catch (_) { return false; } }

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
    } catch (er) { ERR('wrap', er); }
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
  function wasmPending() {
    try { var E_ = WIN.__glxWasmEngine; if (!(E_ && E_.on && !E_.wasm && !E_.err && E_.workers > 0 && typeof WIN.Worker !== 'undefined')) return false; if (!wasmPending.t0) wasmPending.t0 = performance.now(); return performance.now() - wasmPending.t0 < 8000; } catch (_) { return false; }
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
      var Csz = gv('CH') || _CH || 26;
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

      /* Never rebuild the spawn-village chunks synchronously in one go: hand them to the
         earth324 streamer, which meshes them on the 4 WebAssembly workers and uploads a few per frame. */
      if (syncMode) syncMode = false;

      var Q = WIN.__glxC324Q;
      if (!Q) Q = WIN.__glxC324Q = { items: [], timer: 0 };
      var qSeen = {};
      for (var qi = 0; qi < Q.items.length; qi++) qSeen[Q.items[qi][3]] = 1;
      for (var ai = 0; ai < inRange.length; ai++) {
        var itA = inRange[ai];
        var dA = Math.max(Math.abs(itA[1] - pcx), Math.abs(itA[2] - pcz));
        if (dA <= 1 || (c.queueWasmRebuild && c.coverTick && WIN.__loadFull && WIN.__loadFull.active && !WIN.__loadFull.done && !WIN.__loadFull.locked)) {
          clearChunkSlabs(itA[3]);
          if (c.dirty && typeof c.dirty.delete === 'function') c.dirty.delete(itA[3]);
          try { if (c.queueWasmRebuild && c.queueWasmRebuild(ax0, piv0, itA[1], itA[2], band0)) {} else if (!qSeen[itA[3]]) { qSeen[itA[3]] = 1; Q.items.push(itA); } } catch (_) {}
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
            var queuedW = false;
            try { queuedW = !!(c.queueWasmRebuild && c.queueWasmRebuild(ax1, piv1, it[1], it[2], band1)); } catch (_) {}
            if (!queuedW) {
              if (wasmPending()) { Q.items.unshift(it); break; }
              try { c.mesh(ax1, piv1, it[1], it[2], band1); } catch (_) {}
            }
            built++;
            if (queuedW) { if (built >= 8 || performance.now() - t0 >= 4) break; } else if (built >= 2 || (typeof performance !== 'undefined' && (performance.now() - t0) >= 4)) break;
          }
          if (Q.items.length) Q.timer = WIN.setTimeout(pumpQ, 16);
        } catch (_) { Q.timer = 0; }
      }
      if (Q.items.length && !Q.timer) Q.timer = WIN.setTimeout(pumpQ, 0);
    } catch (_) {}
  }

  /* flat Int16Array far-earth overlay (O(1) zero-alloc lookup via shared __glxOffgridLayers) */
  var OVER_BUF = null, OVER_TOP_BUF = null, OVER_EXTRA = new Map();
  var ovX0 = 0, ovZ0 = 0, ovW = 0, ovH = 92, ovD = 0, ovActive = 0;
  var ovMinX = 0, ovMaxX = -1, ovMinZ = 0, ovMaxZ = -1;
  var overWorld = null;
  var ALL_C324 = new Set();

  function initOverBuf(sx, sz) {
    ovX0 = sx - 72; ovZ0 = sz - 70;
    ovW = 152; ovH = 92; ovD = 142;
    ovMinX = ovX0; ovMaxX = ovX0 + ovW - 1;
    ovMinZ = ovZ0; ovMaxZ = ovZ0 + ovD - 1;
    OVER_BUF = new Int16Array(ovW * ovH * ovD);
    OVER_BUF.fill(-1);
    OVER_TOP_BUF = new Int16Array(ovW * ovD);
    OVER_TOP_BUF.fill(-1);
    OVER_EXTRA.clear();
    ALL_C324 = new Set();
    overWorld = world;
    ovActive = 0;
  }
  function activateOverLayer() {
    if (!OVER_BUF) return;
    overWorld = world;
    ovActive = 1;
    registerOffgridLayer({
      id: 'sv379',
      minX: ovMinX, maxX: ovMaxX, minZ: ovMinZ, maxZ: ovMaxZ, minY: 0, maxY: ovH - 1,
      read: function (xi, yi, zi) {
        if (!ovActive || overWorld !== world || !OVER_BUF) return -1;
        var lx = xi - ovX0, lz = zi - ovZ0;
        if (lx >= 0 && lx < ovW && lz >= 0 && lz < ovD && yi >= 0 && yi < ovH) {
          return OVER_BUF[(lx * ovH + yi) * ovD + lz];
        }
        if (OVER_EXTRA.size) {
          var ev = OVER_EXTRA.get(xi + ',' + yi + ',' + zi);
          if (ev !== undefined) return ev;
        }
        return -1;
      },
      topAt: function (xi, zi) {
        if (!ovActive || overWorld !== world || !OVER_TOP_BUF) return -1;
        var lx = xi - ovX0, lz = zi - ovZ0;
        if (lx >= 0 && lx < ovW && lz >= 0 && lz < ovD) {
          return OVER_TOP_BUF[lx * ovD + lz];
        }
        return -1;
      }
    });
  }
  function clearOverBuf() {
    ovActive = 0;
    unregisterOffgridLayer('sv379');
    OVER_BUF = null;
    OVER_TOP_BUF = null;
    OVER_EXTRA.clear();
  }
  function setOver(x, y, z, k, v) {
    if (!OVER_BUF) initOverBuf(SX, SZ);
    overWorld = world;
    var lx = x - ovX0, lz = z - ovZ0;
    if (lx >= 0 && lx < ovW && lz >= 0 && lz < ovD && y >= 0 && y < ovH) {
      OVER_BUF[(lx * ovH + y) * ovD + lz] = v;
      if (v) {
        var ci = lx * ovD + lz;
        if (y > OVER_TOP_BUF[ci]) OVER_TOP_BUF[ci] = y;
      }
    } else {
      OVER_EXTRA.set(k, v);
      if (x < ovMinX) ovMinX = x;
      if (x > ovMaxX) ovMaxX = x;
      if (z < ovMinZ) ovMinZ = z;
      if (z > ovMaxZ) ovMaxZ = z;
    }
  }

  function wrapEarth() { ensureOffgridHooks(); }

  function addC324Chunk(set, x, z) {
    if (!set) return;
    var C = _CH;
    var cx = Math.floor(x / C), cz = Math.floor(z / C);
    var lx = x - cx * C, lz = z - cz * C;
    set.add(cx + ',' + cz);
    if (lx === 0) set.add((cx - 1) + ',' + cz);
    else if (lx === C - 1) set.add((cx + 1) + ',' + cz);
    if (lz === 0) set.add(cx + ',' + (cz - 1));
    else if (lz === C - 1) set.add(cx + ',' + (cz + 1));
  }

  function flushStoredChunks(c16Set) {
    if (!c16Set || !c16Set.size || !_markDirty) return;
    try {
      c16Set.forEach(function (ck) {
        var p = ck.split(','), bx = (+p[0]) * 16, bz = (+p[1]) * 16;
        _markDirty(bx, bz);
        _markDirty(bx + 15, bz + 15);
      });
    } catch (_) {}
  }

  function flushC324Chunks(c324Set, syncMode) {
    if (!c324Set || !c324Set.size) return;
    rebuildC324Chunks(c324Set, !!syncMode);
  }

  function commitBlock(x, y, z, k, v, c16Set, c324Set) {
    setOver(x, y, z, k, v);
    if (inStored(x, z) && world) {
      world[(x * H + y) * D + z] = v;
      var ck16 = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      TOUCH[ck16] = 1;
      if (c16Set) c16Set.add(ck16);
      return true;
    }
    if (useFearthPath()) {
      var em = editMap();
      if (em && em.has(k)) em.delete(k);
      addC324Chunk(c324Set, x, z);
      TOUCH[Math.floor(x / 16) + ',' + Math.floor(z / 16)] = 1;
      return true;
    }
    var em2 = editMap();
    if (em2) { em2.set(k, v); }
    else if (_setB) { try { _setB(x, y, z, v); } catch (_) {} }
    TOUCH[Math.floor(x / 16) + ',' + Math.floor(z / 16)] = 1;
    return true;
  }

  function put(x, y, z, v) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (y < 1 || y > Math.min(H - 2, 88)) return false;
    if (isPlaced(x, y, z)) return false;
    if (castleBlocked(x, z)) { U.castleCellsSkipped++; return false; }
    var k = x + ',' + y + ',' + z;
    var o = getv(x, y, z);
    if (!ORIG.has(k)) {
      var pw = (inStored(x, z) && world) ? world[(x * H + y) * D + z] : 0;
      var em = editMap(), had = 0, pe = 0;
      if (em && em.has(k)) { had = 1; pe = em.get(k); }
      ORIG.set(k, [o, pw, had, pe]);
    }
    if (o === v) return false;
    if (STAGE_BUF) {
      var si = stageIdx(x, y, z);
      if (si >= 0) STAGE_BUF[si] = v;
      else OUT_N++;
      STAGE_KEYS.set(k, v);
      U.changed++;
      return true;
    }
    var c16 = new Set(), c324 = new Set();
    commitBlock(x, y, z, k, v, c16, c324);
    flushStoredChunks(c16);
    flushC324Chunks(c324, true);
    U.changed++;
    return true;
  }

  var sliceTimer = 0;
  function cancelBuildJob() {
    if (sliceTimer) { try { WIN.clearTimeout(sliceTimer); } catch (_) {} sliceTimer = 0; }
    U.building = 0;
    STAGE_BUF = null;
    STAGE_KEYS = null;
    BASE_BUF = null;
  }

  function restoreAll() {
    cancelBuildJob();
    var n = 0;
    var c16 = new Set(), c324 = new Set();
    var touchedEdits = false;
    var em = editMap();
    ORIG.forEach(function (rec, k) {
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (isPlaced(x, y, z)) return;
      if (inStored(x, z) && world) {
        world[(x * H + y) * D + z] = rec[1];
        c16.add(Math.floor(x / 16) + ',' + Math.floor(z / 16));
      } else {
        if (em) {
          if (rec[2]) { em.set(k, rec[3]); touchedEdits = true; }
          else if (em.has(k)) { em.delete(k); touchedEdits = true; }
        }
        addC324Chunk(c324, x, z);
      }
      n++;
    });
    ORIG.clear();
    clearOverBuf();
    U.restored = n;
    flushStoredChunks(c16);
    flushC324Chunks(c324);
    if (touchedEdits) { try { var e2 = WIN.__c320; if (e2) e2.dirty = 1; } catch (_) {} }
    return n;
  }

  function hsh(x, z, s) { var n = Math.sin(x * 127.1 + z * 311.7 + (s || 0) * 74.7) * 43758.5453; return n - Math.floor(n); }

  /* palette */
  var GRASS = 1, DIRT = 2, STONE = 3, HEATH = 4, WATER = 5, PEAT = 7, LOG = 8, LEAF = 9, PLANK = 10, COBBLE = 12;
  var TABLE = 13, BED = 19, SBRICK = 28, MBRICK = 29, CHEST = 64, BOOK = 223;
  var PINE = 135, MOSS = 144, SLATE = 152, GRAVEL = 202, MAGMA = 208, GLOW = 209, DBRICK = 228, PPLANK = 229, DSLATE = 133;
  var MOSSB = 401, DARK = 405, FERN = 238, THISTLE = 16, ECHO = 128;
  var PLANTB = {}, TREEB = {};
  function palette() {
    var T = gv('T') || {};
    BOOK = T.BOOKSHELF || 223; FERN = T.FERN || 238;
    PLANTB = {}; TREEB = {};
    [15, 16, 60, 61, 62, 134, 238, 239].forEach(function (b) { PLANTB[b] = 1; });
    try { var PL = gv('PLANT'); if (PL) for (var k = 0; k < PL.length; k++) if (PL[k]) PLANTB[k] = 1; } catch (_) {}
    try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) TREEB[i] = 1; } catch (_) {}
    try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) TREEB[j] = 1; } catch (_) {}
    [8, 9, 135, 136, 137, 138, 139, 143, 146, 147, 148, 149, 215, 240, 250, 252, 253].forEach(function (b) { TREEB[b] = 1; });
  }
  function passable(b) { return !b || b === WATER || b === 52 || PLANTB[b] || TREEB[b]; }

  /* castles */
  var CAST = [];
  function loadCastles() {
    CAST = [];
    try { var cs = gv('g9castles') || []; for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i].length >= 3) CAST.push([+cs[i][1], +cs[i][2]]); } catch (_) {}
  }
  function castleBlocked(x, z) {
    for (var i = 0; i < CAST.length; i++) { var dx = x - CAST[i][0], dz = z - CAST[i][1]; if (dx * dx + dz * dz < 36 * 36) return true; }
    return false;
  }
  function onRoad(x, z) { try { var R = WIN.__ukRoads368; if (R && typeof R.isOnRoad === 'function') return !!R.isOnRoad(x, z); } catch (_) {} return false; }

  /* spawn */
  function discOn() { try { var dm = WIN.__discMap364; return !!(dm && dm.on !== 0 && W >= 600); } catch (_) { return false; } }
  function findSpawn() {
    try { var dm = WIN.__discMap364; if (discOn() && dm && typeof dm.oakSpawn === 'function') { var s = dm.oakSpawn(); if (s && isFinite(s[0])) return [Math.floor(s[0]), Math.floor(s[2])]; } } catch (_) {}
    try { var g = gv('g9spawn'); if (g && g.length >= 3 && isFinite(g[0])) return [Math.floor(g[0]), Math.floor(g[2])]; } catch (_) {}
    return null;
  }
  function groundTop(x, z) {
    for (var y = H - 2; y >= 1; y--) {
      var b = getv(x, y, z);
      if (!b || PLANTB[b] || TREEB[b] || b === WATER) continue;
      return y;
    }
    return 0;
  }

  /* ---------------- local plan ---------------- */

  /* ---------------- local plan (organic Highland hamlet) ---------------- */
  var SX = 0, SZ = 0, FY = 45;
  var U0 = -62, U1 = 70, V0 = -60, V1 = 60;
  function wx(u, v) { return SX + u; }
  function wz(u, v) { return SZ + v; }

  var TH = {}, KIND = {}, PROT = {};   /* KIND: g grass, p path, s stair, k kerb, b building pad */
  function key(u, v) { return u + ',' + v; }
  function th(u, v) { var t = TH[key(u, v)]; return t === undefined ? null : t; }
  function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  var NAT = {};
  function natTop(u, v) {
    var k = key(u, v);
    if (NAT[k] !== undefined) return NAT[k];
    var t = groundTop(wx(u, v), wz(u, v));
    NAT[k] = t; return t;
  }

  var CLIMB = 14;               /* spawn floor -> keep terrace */
  var KEEP = { cu: -41, cv: -5, dir: 1 };
  function keepBase() { return FY + CLIMB; }

  /* smooth value noise for organic contours */
  function vn(x, z, s) {
    var xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
    var a = hsh(xi, zi, s), b = hsh(xi + 1, zi, s), c = hsh(xi, zi + 1, s), d = hsh(xi + 1, zi + 1, s);
    var u = smooth(fx), v = smooth(fz);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* ridge line of the crowning keep: wanders with v */
  function ridgeU(v) { return -33 + 4.5 * Math.sin(v * 0.075 + 0.6) + 2.2 * Math.sin(v * 0.17 + 2.0); }

  function hillRise(u, v) {
    var wu = u + 5.5 * (vn(u * 0.045, v * 0.045, 31) - 0.5) * 2 + 2.5 * Math.sin(v * 0.13 + 1.1);
    var wv = v + 5.0 * (vn(u * 0.05 + 3, v * 0.05, 37) - 0.5) * 2;
    var ru = ridgeU(wv);
    /* main climb toward the keep ridge (west), full height reached on the ridge plateau */
    var back = smooth((ru + 22 - wu) / 40) * CLIMB;
    /* the ridge keeps rising behind the keep */
    if (wu < ru - 12) back = CLIMB + Math.min(4, Math.floor((ru - 12 - wu) / 4));
    /* uneven flanks: north and south hills roll up at different rates */
    var north = smooth((-wv - 22) / 30) * 12;
    var south = smooth((wv - 24) / 28) * 11;
    var east = smooth((wu - 44) / 22) * 7;
    var r = Math.max(back, north, south, east);
    /* rolling glen: broad swells and hollows running through the village itself */
    var roll = vn(u * 0.028 + 1.7, v * 0.028 - 0.9, 41) * 5.0 + vn(u * 0.07, v * 0.07, 43) * 2.2;
    r += roll - 1.2;
    /* spawn clearing stays low and welcoming */
    var ds = Math.hypot(u * 0.95, v * 1.05);
    r *= smooth((ds - 8) / 7);
    if (r < 0) r = 0;
    return Math.round(r);
  }

  function buildTerrainPlan() {
    TH = {}; KIND = {}; PROT = {};
    for (var u = U0; u <= U1; u++) for (var v = V0; v <= V1; v++) {
      var nat = natTop(u, v);
      var base = FY + hillRise(u, v);
      /* organic feather: distance to the nearest edge, warped by noise and gently scalloped,
         so the outer terraces roll down into the native ground along wavy contours, never a square rim */
      var edgeDist = Math.min(u - U0, U1 - u, v - V0, V1 - v);
      var warp = (vn(u * 0.055 + 2.3, v * 0.055 - 1.1, 51) - 0.5) * 11 + (vn(u * 0.14, v * 0.14, 57) - 0.5) * 4.5;
      var corner = Math.min(u - U0, U1 - u) + Math.min(v - V0, V1 - v);
      var dEdge = edgeDist + warp - Math.max(0, 7 - corner) * 0.6;
      var w = smooth((dEdge - 0.2) / 17);
      var t = Math.round(nat + (base - nat) * w);
      TH[key(u, v)] = t;
      KIND[key(u, v)] = 'g';
    }
  }

  function linePts(pts) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
      for (var s = 0; s <= n; s++) {
        var t = n ? s / n : 0;
        var p = [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
        if (!out.length || out[out.length - 1][0] !== p[0] || out[out.length - 1][1] !== p[1]) out.push(p);
      }
    }
    return out;
  }
  /* smooth curved polyline through control points (Catmull-Rom) */
  function curvePts(ctrl) {
    var dense = [];
    var P = [ctrl[0]].concat(ctrl, [ctrl[ctrl.length - 1]]);
    for (var i = 1; i < P.length - 2; i++) {
      var p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      for (var s = 0; s < 12; s++) {
        var t = s / 12, t2 = t * t, t3 = t2 * t;
        var x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        var y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        dense.push([x, y]);
      }
    }
    dense.push(ctrl[ctrl.length - 1]);
    return linePts(dense);
  }

  var PATHS = [];
  function addPath(pts, halfW, kind, curved) { PATHS.push({ pts: curved ? curvePts(pts) : linePts(pts), half: halfW, kind: kind || 'p' }); }

  /* cottage sites: [cu, cv, dir, w, d] -- staggered, varied facing, varied size */
  var COTS = [
    [19, -25, 3, 13, 11],
    [37, -19, 1, 11, 13],
    [33, 5, 1, 13, 13],
    [15, 24, 2, 11, 13],
    [41, 27, 2, 13, 11],
    [-3, 33, 2, 11, 11],
    [4, -40, 3, 13, 11],
    [52, -34, 3, 11, 13],
    [-19, 20, 0, 11, 11]
  ];
  var MANOR = [-17, -33, 3];

  function doorOf(cu, cv, dir, hd, extra) {
    var o = rot(dir, 0, -hd - 1 - (extra || 0));
    return [cu + o[0], cv + o[1]];
  }

  function layPaths() {
    PATHS = [];
    /* winding lanes leaving the irregular clearing in different directions */
    addPath([[6, 2], [12, 4], [18, 1], [24, 3], [29, 8], [36, 12], [44, 14], [52, 18], [60, 16]], 2, 'p', 1);
    addPath([[3, 6], [6, 12], [4, 18], [9, 24], [8, 31], [14, 37], [22, 40], [31, 43], [40, 42]], 1, 'p', 1);
    addPath([[2, -6], [5, -12], [2, -18], [7, -24], [5, -31], [10, -37], [18, -42], [27, -45], [36, -43]], 1, 'p', 1);
    addPath([[-6, 3], [-11, 7], [-13, 13], [-18, 17], [-24, 22], [-27, 29], [-33, 34], [-40, 36]], 1, 'p', 1);
    addPath([[24, 3], [28, -4], [27, -10], [32, -16], [38, -24], [44, -28], [50, -27]], 1, 'p', 1);
    addPath([[36, 12], [40, 20], [46, 26], [52, 33], [58, 36]], 1, 'p', 1);
    addPath([[-13, 13], [-20, 8], [-24, 2], [-22, -6], [-26, -12]], 1, 's', 1);
    addPath([[-24, 22], [-30, 16], [-36, 12], [-42, 14], [-48, 10]], 1, 's', 1);
    addPath([[18, -42], [16, -50], [22, -55]], 1, 's', 1);
    addPath([[40, 42], [48, 47], [56, 46]], 1, 's', 1);
    addPath([[52, 18], [60, 24], [64, 32]], 1, 'p', 1);
    addPath([[-6, -4], [-12, -9], [-14, -16], [-18, -22], [-17, -27]], 1, 's', 1);
    for (var p = 0; p < PATHS.length; p++) paintPath(PATHS[p]);
  }
  function paintPath(P) {
    for (var i = 0; i < P.pts.length; i++) {
      var cu = P.pts[i][0], cv = P.pts[i][1];
      for (var du = -P.half - 1; du <= P.half + 1; du++) for (var dv = -P.half - 1; dv <= P.half + 1; dv++) {
        var u = cu + du, v = cv + dv;
        if (th(u, v) === null) continue;
        if (KIND[key(u, v)] === 'b') continue;
        var m = Math.max(Math.abs(du), Math.abs(dv));
        if (m <= P.half) { if (KIND[key(u, v)] !== 's') KIND[key(u, v)] = P.kind; }
        else if (KIND[key(u, v)] === 'g') KIND[key(u, v)] = 'k';
      }
    }
  }

  function gradePaths() {
    for (var pass = 0; pass < 8; pass++) {
      for (var p = 0; p < PATHS.length; p++) {
        var pts = PATHS[p].pts;
        for (var dir = 0; dir < 2; dir++) {
          var i0 = dir ? pts.length - 1 : 0, i1 = dir ? -1 : pts.length, st = dir ? -1 : 1;
          for (var i = i0 + st; i !== i1; i += st) {
            var a = pts[i - st], b = pts[i];
            var ha = th(a[0], a[1]), hb = th(b[0], b[1]);
            if (ha === null || hb === null) continue;
            if (hb > ha + 1) TH[key(b[0], b[1])] = ha + 1;
            if (hb < ha - 1) TH[key(b[0], b[1])] = ha - 1;
          }
        }
      }
    }
    for (var p2 = 0; p2 < PATHS.length; p2++) {
      var P = PATHS[p2];
      for (var j = 0; j < P.pts.length; j++) {
        var cu = P.pts[j][0], cv = P.pts[j][1], hc = th(cu, cv);
        if (hc === null) continue;
        for (var du = -P.half - 1; du <= P.half + 1; du++) for (var dv = -P.half - 1; dv <= P.half + 1; dv++) {
          var u = cu + du, v = cv + dv, h = th(u, v);
          if (h === null) continue;
          if (KIND[key(u, v)] === 'b') continue;
          var m = Math.max(Math.abs(du), Math.abs(dv));
          if (m <= P.half) TH[key(u, v)] = hc;
          else { if (h > hc + 1) TH[key(u, v)] = hc + 1; if (h < hc - 1) TH[key(u, v)] = hc - 1; }
        }
      }
    }
  }

  function relaxGround() {
    for (var pass = 0; pass < 12; pass++) {
      var changed = 0;
      for (var u = U0; u <= U1; u++) for (var v = V0; v <= V1; v++) {
        var h = th(u, v);
        var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var n = 0; n < 4; n++) {
          var hn = th(u + nb[n][0], v + nb[n][1]);
          if (hn === null) continue;
          if (h > hn + 1) { h = hn + 1; changed++; }
        }
        TH[key(u, v)] = h;
      }
      if (!changed) break;
    }
  }

  /* ---------------- stamping helpers ---------------- */
  function setL(u, y, v, b) { return put(wx(u, v), y, wz(u, v), b); }
  function getL(u, y, v) { return getv(wx(u, v), y, wz(u, v)); }

  function groundBlock(u, v) {
    var k = KIND[key(u, v)] || 'g';
    var r = hsh(u, v, 7);
    if (k === 'p' || k === 's') {
      if (r < 0.12) return MBRICK;
      if (r < 0.26) return SBRICK;
      if (r < 0.34) return GRAVEL;
      if (r < 0.40) return MOSSB;
      return COBBLE;
    }
    if (k === 'k') return r < 0.45 ? MBRICK : (r < 0.7 ? COBBLE : MOSS);
    var t = th(u, v);
    if (r < 0.06) return MOSS;
    if (r < 0.10) return MOSSB;
    if (r < 0.15 && t > FY + 2) return HEATH;
    if (r < 0.17) return COBBLE;
    return GRASS;
  }

  function stampTerrain() {
    for (var u = U0; u <= U1; u++) for (var v = V0; v <= V1; v++) {
      var t = th(u, v);
      if (t === null) continue;
      var x = wx(u, v), z = wz(u, v);
      if (onRoad(x, z)) continue;
      var topScan = Math.min(H - 2, t + 50);
      for (var y = t + 1; y <= topScan; y++) {
        var b = getv(x, y, z);
        if (b) put(x, y, z, 0);
      }
      for (var y2 = t - 6; y2 < t; y2++) {
        var b2 = getv(x, y2, z);
        if (!b2 || b2 === WATER || PLANTB[b2]) put(x, y2, z, y2 < t - 2 ? STONE : DIRT);
      }
      put(x, t, z, groundBlock(u, v));
    }
  }

  /* irregular cobbled spawn clearing */
  function clearingR(u, v) {
    var ang = Math.atan2(v, u);
    return 7.4 + 1.5 * Math.sin(ang * 3 + 0.5) + 0.9 * Math.sin(ang * 5 - 1.3) + 0.6 * Math.cos(ang * 2 + 2.0);
  }
  function inClearing(u, v) {
    if (Math.abs(u) <= 3 && Math.abs(v) <= 3) return 2;
    return Math.hypot(u, v) <= clearingR(u, v) ? 1 : 0;
  }
  function paveSquare() {
    for (var u = -11; u <= 11; u++) for (var v = -11; v <= 11; v++) {
      var c = inClearing(u, v);
      if (!c) continue;
      var t = FY;
      TH[key(u, v)] = t;
      var r = hsh(u, v, 11);
      var b = r < 0.15 ? SBRICK : r < 0.25 ? MBRICK : r < 0.3 ? GRAVEL : COBBLE;
      var edge = !inClearing(u + 1, v) || !inClearing(u - 1, v) || !inClearing(u, v + 1) || !inClearing(u, v - 1);
      if (edge && c !== 2) b = r < 0.5 ? MBRICK : MOSSB;
      setL(u, t, v, b);
      KIND[key(u, v)] = 'p';
      for (var y = t + 1; y <= t + 5; y++) if (getL(u, y, v)) setL(u, y, v, 0);
    }
  }

  /* mossy stone well off-centre in the clearing */
  function buildWell() {
    var cu = 5, cv = -4;
    for (var du = -1; du <= 1; du++) for (var dv = -1; dv <= 1; dv++) {
      var edge = Math.abs(du) === 1 || Math.abs(dv) === 1;
      if (du === 0 && dv === 0) { setL(cu, FY, cv, WATER); setL(cu, FY - 1, cv, COBBLE); continue; }
      if (edge) {
        var r = hsh(du, dv, 5);
        setL(cu + du, FY + 1, cv + dv, r < 0.4 ? MBRICK : COBBLE);
        if ((du === 0 || dv === 0) && r > 0.5) setL(cu + du, FY + 2, cv + dv, MBRICK);
      }
    }
    var posts = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (var i = 0; i < 4; i++) {
      setL(cu + posts[i][0], FY + 2, cv + posts[i][1], YEW);
      setL(cu + posts[i][0], FY + 3, cv + posts[i][1], YEW);
    }
    for (var du2 = -2; du2 <= 2; du2++) for (var dv2 = -1; dv2 <= 1; dv2++) {
      if (Math.abs(du2) === 2 && dv2 !== 0) continue;
      setL(cu + du2, FY + 4, cv + dv2, SLATE);
    }
    setL(cu, FY + 5, cv, SLATE);
    setL(cu, FY + 3, cv, YEW);
  }

  /* ---------------- buildings ---------------- */
  function rot(dir, a, b) {
    if (dir === 2) return [a, b];
    if (dir === 3) return [-a, -b];
    if (dir === 0) return [b, a];
    return [-b, -a];
  }

  var YEW = 143, YPLANK = 234, SANDST = 77, LSTONE = 156, GLASS = 63;
  function masonry(a, b, y, corner) {
    if (corner) return ((y + (a > 0 ? 1 : 0) + (b > 0 ? 1 : 0)) & 1) ? LSTONE : SBRICK;
    var r = hsh(a * 3 + y * 7, b * 5 - y * 3, 4);
    if (r < 0.16) return MBRICK;
    if (r < 0.36) return COBBLE;
    if (r < 0.50) return DBRICK;
    if (r < 0.60) return STONE;
    if (r < 0.68) return MOSSB;
    if (r < 0.74) return LSTONE;
    return SBRICK;
  }

  /* flatten a pad and step the ring around it so no cliff forms at the yard edge */
  function padLevel(cu, cv, dir, a0, a1, b0, b1, base, floorBlk) {
    for (var a = a0; a <= a1; a++) for (var b = b0; b <= b1; b++) {
      var o = rot(dir, a, b), u = cu + o[0], v = cv + o[1];
      if (th(u, v) === null) continue;
      TH[key(u, v)] = base;
      PROT[key(u, v)] = 1;
      KIND[key(u, v)] = 'b';
      for (var yy = base - 6; yy < base; yy++) { var bb = getL(u, yy, v); if (!bb || bb === WATER) setL(u, yy, v, yy < base - 2 ? STONE : DIRT); }
      setL(u, base, v, floorBlk(a, b, u, v));
      for (var yc = base + 1; yc <= base + 44; yc++) if (getL(u, yc, v)) setL(u, yc, v, 0);
    }
    /* blend rings: each ring outward may differ by at most 1 from the previous ring */
    for (var ring = 1; ring <= 4; ring++) {
      for (var a2 = a0 - ring; a2 <= a1 + ring; a2++) for (var b2 = b0 - ring; b2 <= b1 + ring; b2++) {
        var onRing = a2 === a0 - ring || a2 === a1 + ring || b2 === b0 - ring || b2 === b1 + ring;
        if (!onRing) continue;
        var o2 = rot(dir, a2, b2), u2 = cu + o2[0], v2 = cv + o2[1];
        var h = th(u2, v2);
        if (h === null || PROT[key(u2, v2)]) continue;
        /* nearest height among already-levelled neighbours toward pad */
        var best = null;
        var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var n = 0; n < 4; n++) {
          var hn = th(u2 + nb[n][0], v2 + nb[n][1]);
          if (hn === null) continue;
          if (best === null || Math.abs(hn - h) < Math.abs(best - h)) best = hn;
        }
        if (best === null) continue;
        var nh = h;
        if (h > best + 1) nh = best + 1;
        if (h < best - 1) nh = best - 1;
        if (nh !== h) setColumn(u2, v2, nh);
      }
    }
  }
  function setColumn(u, v, nh) {
    var old = th(u, v);
    if (old === null) return;
    TH[key(u, v)] = nh;
    for (var y = nh + 1; y <= Math.max(old, nh) + 30; y++) if (getL(u, y, v)) setL(u, y, v, 0);
    for (var y2 = nh - 4; y2 < nh; y2++) { var bb = getL(u, y2, v); if (!bb || bb === WATER) setL(u, y2, v, DIRT); }
    setL(u, nh, v, groundBlock(u, v));
  }

  /* stepped slate gable roof with ridge along b; returns ridge y */
  function gableRoof(S, base, eaveRel, hw, b0, b1, opt) {
    opt = opt || {};
    var eaveY = base + eaveRel;
    var ridgeY = eaveY;
    for (var s = 0; s <= hw + 1; s++) {
      var y = eaveY + s * 2;
      var aa = hw + 1 - s;
      ridgeY = y;
      for (var bb = b0; bb <= b1; bb++) {
        var rb = (s === 0) ? YEW : (((s * 3 + bb) % 5 === 0) ? ECHO : (((s + bb) % 7 === 0) ? DSLATE : SLATE));
        if (aa === 0) rb = DSLATE;
        S(aa, y, bb, rb);
        if (aa !== 0) S(-aa, y, bb, rb);
        if (s > 0) {
          S(aa, y - 1, bb, ((s + bb) % 6 === 0) ? ECHO : SLATE);
          if (aa !== 0) S(-aa, y - 1, bb, ((s + bb) % 6 === 0) ? ECHO : SLATE);
        }
      }
      /* timber-framed gable ends */
      if (s > 0 && !opt.noGable) {
        for (var gy = eaveY + 1; gy < y; gy++) {
          var post = (aa % 2 === 0) || gy === eaveY + 1 || gy === y - 1;
          var gb = post ? YEW : ((aa + gy) % 3 === 0 ? SANDST : LSTONE);
          if (opt.stoneGable) gb = post ? YEW : masonry(aa, 0, gy, false);
          var ends = opt.gableEnds || [b0 + 1, b1 - 1];
          for (var ei = 0; ei < ends.length; ei++) {
            S(aa, gy, ends[ei], gb); if (aa) S(-aa, gy, ends[ei], gb);
          }
        }
      }
    }
    /* bargeboards: dark timber trim one block proud of each gable end */
    if (!opt.noGable) {
      var ends2 = opt.gableEnds || [b0 + 1, b1 - 1];
      for (var ei2 = 0; ei2 < ends2.length; ei2++) {
        var eb = ends2[ei2] + (ends2[ei2] < 0 ? -1 : 1);
        for (var bs = 0; bs <= hw + 1; bs++) {
          var by = eaveY + bs * 2;
          var ba = hw + 1 - bs;
          S(ba, by, eb, YEW); if (ba) S(-ba, by, eb, YEW);
          if (bs > 0) { S(ba, by - 1, eb, YEW); if (ba) S(-ba, by - 1, eb, YEW); }
        }
      }
    }
    return ridgeY;
  }

  /* chunky corbelled chimney: 2x2 stack, stepped shoulders, pot crowns */
  function chimney(S, a, b, base, topY, wide) {
    var w2 = wide ? 2 : 1; /* wide: 3 across */
    for (var y = base + 1; y <= topY; y++) {
      for (var da = 0; da <= w2; da++) for (var db = 0; db <= 1; db++) {
        var r = hsh(a + da + y, b + db, 8);
        S(a + da, y, b + db, y > topY - 3 ? (r < 0.5 ? COBBLE : SBRICK) : masonry(a + da, b + db, y, false));
      }
    }
    /* corbelled shoulders */
    for (var da2 = -1; da2 <= w2 + 1; da2++) for (var db2 = -1; db2 <= 2; db2++) {
      var outer = da2 === -1 || da2 === w2 + 1 || db2 === -1 || db2 === 2;
      if (!outer) continue;
      S(a + da2, topY - 2, b + db2, SBRICK);
      if (da2 >= 0 && da2 <= w2 || db2 >= 0 && db2 <= 1) S(a + da2, topY - 1, b + db2, LSTONE);
    }
    /* crown slab and pots */
    for (var da3 = -1; da3 <= w2 + 1; da3++) for (var db3 = -1; db3 <= 2; db3++) S(a + da3, topY, b + db3, DSLATE);
    S(a, topY + 1, b, COBBLE); S(a + w2, topY + 1, b + 1, COBBLE);
    S(a, topY + 2, b, COBBLE);
  }

  function cottage(cu, cv, dir, w, d, base, opt) {
    opt = opt || {};
    var hw = w >> 1, hd = d >> 1;
    function S(a, y, b, blk) { var o = rot(dir, a, b); setL(cu + o[0], y, cv + o[1], blk); }
    function G(a, y, b) { var o = rot(dir, a, b); return getL(cu + o[0], y, cv + o[1]); }
    var infill = opt.sand ? SANDST : LSTONE;
    padLevel(cu, cv, dir, -hw - 3, hw + 3, -hd - 4, hd + 3, base, function (a, b, u, v) {
      var inside = Math.abs(a) <= hw && Math.abs(b) <= hd;
      if (inside) return ((a + b) & 3) === 0 ? YPLANK : PLANK;
      var yard = Math.abs(a) <= hw + 2 && b <= -hd && b >= -hd - 3;
      if (yard) return hsh(u, v, 2) < 0.3 ? MBRICK : COBBLE;
      return hsh(u, v, 2) < 0.35 ? MOSSB : (hsh(u, v, 3) < 0.5 ? GRASS : MOSS);
    });
    var GTOP = 4;     /* ground storey 1..4 */
    var UTOP = 8;     /* upper storey 5..8 */
    /* stepped foundation plinth one block proud of the walls */
    for (var a0 = -hw - 1; a0 <= hw + 1; a0++) for (var b0 = -hd - 1; b0 <= hd + 1; b0++) {
      var per = Math.abs(a0) >= hw || Math.abs(b0) >= hd;
      if (!per) continue;
      if (Math.abs(a0) > hw + 1 || Math.abs(b0) > hd + 1) continue;
      var outerRing = Math.abs(a0) === hw + 1 || Math.abs(b0) === hd + 1;
      var corner0 = Math.abs(a0) >= hw && Math.abs(b0) >= hd;
      if (outerRing && !corner0 && hsh(a0, b0, 6) < 0.25) continue; /* broken, weathered edge */
      S(a0, base, b0, hsh(a0, b0, 5) < 0.4 ? MBRICK : (hsh(a0, b0, 9) < 0.5 ? COBBLE : MOSSB));
      if (!outerRing) S(a0, base + 1, b0, masonry(a0, b0, 1, corner0));
    }
    /* walls */
    for (var a2 = -hw; a2 <= hw; a2++) for (var b2 = -hd; b2 <= hd; b2++) {
      var edgeA = Math.abs(a2) === hw, edgeB = Math.abs(b2) === hd;
      if (!edgeA && !edgeB) continue;
      var corner = edgeA && edgeB;
      for (var y = 1; y <= UTOP; y++) {
        var blk;
        if (y <= GTOP) {
          blk = masonry(a2, b2, y, corner);
          if (y === GTOP) blk = corner ? LSTONE : YEW; /* overhanging timber tie-beam band */
        } else {
          var post = corner || (edgeA && ((b2 + hd) % 3 === 0)) || (edgeB && ((a2 + hw) % 3 === 0));
          var rail = y === UTOP || y === GTOP + 1;
          blk = (post || rail) ? (corner ? YEW : (post ? YEW : PINE)) : (((a2 * 2 + b2 + y) % 5 === 0) ? SANDST : infill);
          if (!post && !rail && (a2 + b2) % 4 === 0 && y === 6) blk = YPLANK;
        }
        S(a2, base + y, b2, blk);
      }
      /* jetty brackets under the tie beam on the long sides */
      if (edgeA && !corner && (b2 + hd) % 3 === 0) S(a2 + (a2 > 0 ? 1 : -1), base + GTOP - 1, b2, YEW);
    }
    /* ---- deep recessed arched doorway on front b = -hd ---- */
    /* porch: two stone cheek walls projecting 2 blocks, arch over the opening */
    for (var pd = 1; pd <= 2; pd++) {
      for (var py = 1; py <= 3; py++) {
        S(-2, base + py, -hd - pd, masonry(-2, pd, py, py === 1));
        S(2, base + py, -hd - pd, masonry(2, pd, py, py === 1));
      }
      S(-2, base + 4, -hd - pd, LSTONE); S(2, base + 4, -hd - pd, LSTONE);
      S(-1, base + 4, -hd - pd, SBRICK); S(1, base + 4, -hd - pd, SBRICK); S(0, base + 4, -hd - pd, LSTONE);
      S(-1, base + 3, -hd - pd, LSTONE); S(1, base + 3, -hd - pd, LSTONE);
      S(0, base + 3, -hd - pd, 0);
      S(-1, base + 1, -hd - pd, 0); S(-1, base + 2, -hd - pd, 0);
      S(1, base + 1, -hd - pd, 0); S(1, base + 2, -hd - pd, 0);
      S(0, base + 1, -hd - pd, 0); S(0, base + 2, -hd - pd, 0);
      S(0, base, -hd - pd, SBRICK); S(-1, base, -hd - pd, COBBLE); S(1, base, -hd - pd, COBBLE);
    }
    /* porch roof: small slate hood */
    for (var pa = -3; pa <= 3; pa++) for (var pb = -hd - 3; pb <= -hd - 1; pb++) S(pa, base + 5, pb, Math.abs(pa) === 3 ? YEW : SLATE);
    /* recessed timber door frame in the wall itself, open and walkable */
    S(0, base + 1, -hd, 0); S(0, base + 2, -hd, 0); S(0, base + 3, -hd, 0);
    S(-1, base + 1, -hd, YEW); S(1, base + 1, -hd, YEW);
    S(-1, base + 2, -hd, YEW); S(1, base + 2, -hd, YEW);
    S(-1, base + 3, -hd, LSTONE); S(1, base + 3, -hd, LSTONE); S(0, base + 3, -hd, YEW);
    /* doorstep */
    S(0, base, -hd - 3, SBRICK); S(-1, base, -hd - 3, COBBLE); S(1, base, -hd - 3, COBBLE);
    /* flanking warm wall lanterns on the porch cheeks */
    S(-2, base + 2, -hd - 3, GLOW); S(2, base + 2, -hd - 3, GLOW);
    U.lanterns += 2;
    /* mossy garden stone borders flanking the entrance */
    for (var gb2 = -hd - 3; gb2 <= -hd - 1; gb2++) {
      S(-3, base + 1, gb2, hsh(gb2, hd, 3) < 0.5 ? MOSSB : COBBLE);
      S(3, base + 1, gb2, hsh(gb2, hd, 4) < 0.5 ? MOSSB : MBRICK);
    }
    S(-4, base + 1, -hd - 2, MOSS); S(4, base + 1, -hd - 2, HEATH);

    /* ---- windows: recessed glowing mullioned windows with timber sills ---- */
    function win(a, y, b, tall) {
      S(a, base + y, b, GLOW);
      if (tall) S(a, base + y + 1, b, GLASS);
    }
    /* ground floor */
    var gw = [[-hw, 2, -2], [-hw, 2, 2], [hw, 2, -2], [hw, 2, 2], [-3, 2, hd], [3, 2, hd]];
    if (d < 12) gw = [[-hw, 2, 0], [hw, 2, 0], [-3, 2, hd], [3, 2, hd]];
    for (var wi = 0; wi < gw.length; wi++) {
      var wa = gw[wi][0], wy = gw[wi][1], wb = gw[wi][2];
      if (Math.abs(wa) === hw && Math.abs(wb) >= hd) continue;
      win(wa, wy, wb, false);
      /* stone surround lintel */
      var sideA = Math.abs(wa) === hw;
      if (sideA) { S(wa, base + 1, wb, LSTONE); S(wa, base + 3, wb, LSTONE); }
      else { S(wa, base + 1, wb, LSTONE); S(wa, base + 3, wb, LSTONE); }
    }
    /* upper storey front windows either side of the porch, plus sides and back */
    win(-hw + 2, 6, -hd, true); win(hw - 2, 6, -hd, true);
    S(-hw + 2, base + 5, -hd - 1, YEW); S(hw - 2, base + 5, -hd - 1, YEW);
    win(-hw, 6, 1, true); win(hw, 6, 1, true);
    win(-2, 6, hd, true); win(2, 6, hd, true);
    S(-2, base + 5, hd + 1, YEW); S(2, base + 5, hd + 1, YEW);

    /* ---- steep stepped slate roof, gables front and back ---- */
    var ridgeY = gableRoof(S, base, UTOP, hw, -hd - 1, hd + 1, {});
    /* gable windows in the attic */
    S(0, base + UTOP + 2, -hd, GLOW);
    S(0, base + UTOP + 2, hd, GLOW);
    S(0, base + UTOP + 1, -hd - 1, YEW);

    /* ---- chimney on one gable end side, rising past the ridge ---- */
    var cb = opt.chimBack ? hd - 2 : -1;
    chimney(S, hw - 1, cb, base, ridgeY + 2, false);
    if (opt.twin) chimney(S, -hw - 1, hd - 2, base, ridgeY + 1, false);

    /* ---- interior ---- */
    S(0, base + 1, hd - 1, MAGMA);
    S(-1, base + 1, hd - 1, COBBLE); S(1, base + 1, hd - 1, COBBLE);
    S(0, base + 2, hd - 1, GLOW);
    S(-hw + 1, base + 1, hd - 1, BED);
    S(hw - 1, base + 1, -hd + 1, PLANK);
    S(hw - 1, base + 1, 1, CHEST);
    S(-hw + 1, base + 1, -hd + 2, BOOK);
    /* ceiling beams under the upper floor, leaving the middle open */
    for (var bz = -hd + 1; bz <= hd - 1; bz += 3) for (var bx = -hw + 1; bx <= hw - 1; bx++) S(bx, base + GTOP, bz, YEW);
    U.cottages++;
    var doorO = rot(dir, 0, -hd - 3);
    return { door: [cu + doorO[0], cv + doorO[1]], base: base, ridge: ridgeY, inside: [cu, cv] };
  }


  /* L-shaped cross-gable wing projecting from the front of a cottage */
  function crossWing(cu, cv, dir, w, d, base, side, opt) {
    opt = opt || {};
    var hw = w >> 1, hd = d >> 1;
    function S(a, y, b, blk) { var o = rot(dir, a, b); setL(cu + o[0], y, cv + o[1], blk); }
    function G(a, y, b) { var o = rot(dir, a, b); return getL(cu + o[0], y, cv + o[1]); }
    var ww = 3;                       /* wing half width across its own axis */
    var wc = side * (hw - 3 >= 3 ? hw - 3 : 3); /* wing centre across a */
    if (Math.abs(wc) < 3) wc = side * 3;
    var wb0 = -hd - 6, wb1 = -hd + 1;
    /* pad in front of wing */
    for (var a = wc - ww - 2; a <= wc + ww + 2; a++) for (var b = wb0 - 3; b <= wb1; b++) {
      var o = rot(dir, a, b), u = cu + o[0], v = cv + o[1];
      if (th(u, v) === null || PROT[key(u, v)] && Math.abs(a) <= hw + 3 && b >= -hd - 4 && Math.abs(a - wc) > ww + 1) continue;
      var inside = Math.abs(a - wc) <= ww && b >= wb0;
      if (b < -hd - 4 || Math.abs(a) > hw + 3 || !PROT[key(u, v)]) {
        TH[key(u, v)] = base; PROT[key(u, v)] = 1; KIND[key(u, v)] = 'b';
        for (var yy = base - 5; yy < base; yy++) { var bb = getL(u, yy, v); if (!bb || bb === WATER) setL(u, yy, v, STONE); }
        setL(u, base, v, inside ? PLANK : (hsh(u, v, 2) < 0.35 ? MOSSB : (hsh(u, v, 3) < 0.5 ? GRASS : MOSS)));
        for (var yc = base + 1; yc <= base + 30; yc++) if (getL(u, yc, v)) setL(u, yc, v, 0);
      }
    }
    /* wing walls */
    for (var a2 = wc - ww; a2 <= wc + ww; a2++) for (var b2 = wb0; b2 <= wb1; b2++) {
      var edge = Math.abs(a2 - wc) === ww || b2 === wb0;
      var corner = Math.abs(a2 - wc) === ww && b2 === wb0;
      for (var y = 1; y <= 7; y++) {
        if (!edge) { if (b2 < -hd) S(a2, base + y, b2, 0); continue; }
        if (b2 > -hd && Math.abs(a2 - wc) !== ww) continue;
        var blk;
        if (y <= 4) blk = y === 4 && !corner ? YEW : masonry(a2, b2, y, corner);
        else {
          var post = corner || (b2 === wb0 ? (a2 - wc) % 2 === 0 : (b2 + hd) % 3 === 0);
          blk = post ? YEW : (y === 7 ? PINE : ((a2 + b2 + y) % 4 === 0 ? SANDST : LSTONE));
        }
        S(a2, base + y, b2, blk);
      }
      /* mossy footing */
      if (edge && b2 <= -hd) {
        var oa = a2 + (a2 > wc ? 1 : (a2 < wc ? -1 : 0)), ob = b2 + (b2 === wb0 ? -1 : 0);
        if (hsh(a2, b2, 12) < 0.7) S(oa, base + 1, ob, hsh(a2, b2, 13) < 0.5 ? MOSSB : MOSS);
      }
    }
    /* open the main front wall into the wing */
    for (var ia = wc - ww + 1; ia <= wc + ww - 1; ia++) for (var iy = 1; iy <= 3; iy++) S(ia, base + iy, -hd, 0);
    /* arched doorway in the wing gable, recessed with stone surround */
    S(wc, base + 1, wb0, 0); S(wc, base + 2, wb0, 0); S(wc, base + 3, wb0, 0);
    S(wc - 1, base + 1, wb0, LSTONE); S(wc + 1, base + 1, wb0, LSTONE);
    S(wc - 1, base + 2, wb0, LSTONE); S(wc + 1, base + 2, wb0, LSTONE);
    S(wc - 1, base + 3, wb0, SBRICK); S(wc + 1, base + 3, wb0, SBRICK); S(wc, base + 3, wb0, YEW);
    S(wc, base + 4, wb0, LSTONE);
    for (var pd = 1; pd <= 2; pd++) {
      for (var py = 1; py <= 3; py++) { S(wc - 2, base + py, wb0 - pd, masonry(pd, py, 1, py === 1)); S(wc + 2, base + py, wb0 - pd, masonry(pd, py, 2, py === 1)); }
      S(wc - 1, base + 4, wb0 - pd, LSTONE); S(wc + 1, base + 4, wb0 - pd, LSTONE); S(wc, base + 4, wb0 - pd, SBRICK);
      S(wc - 2, base + 4, wb0 - pd, LSTONE); S(wc + 2, base + 4, wb0 - pd, LSTONE);
      for (var oa2 = -1; oa2 <= 1; oa2++) for (var oy = 1; oy <= 3; oy++) S(wc + oa2, base + oy, wb0 - pd, 0);
      S(wc, base, wb0 - pd, SBRICK);
    }
    S(wc - 2, base + 2, wb0 - 3, GLOW); S(wc + 2, base + 2, wb0 - 3, GLOW);
    U.lanterns += 2;
    S(wc, base, wb0 - 3, SBRICK);
    /* wing windows */
    S(wc - ww, base + 2, wb0 + 3, GLOW); S(wc + ww, base + 2, wb0 + 3, GLOW);
    S(wc - ww, base + 6, wb0 + 3, GLOW); S(wc + ww, base + 6, wb0 + 3, GLOW);
    /* wing roof: ridge runs along b (perpendicular to main ridge), gable faces front */
    var eave = base + 7;
    for (var s = 0; s <= ww + 1; s++) {
      var y2 = eave + s * 2;
      var aa = ww + 1 - s;
      for (var bb = wb0 - 1; bb <= -hd + 1; bb++) {
        var rb = s === 0 ? YEW : ((s * 3 + bb) % 5 === 0 ? ECHO : SLATE);
        if (aa === 0) rb = DSLATE;
        S(wc + aa, y2, bb, rb); if (aa) S(wc - aa, y2, bb, rb);
        if (s > 0) { S(wc + aa, y2 - 1, bb, SLATE); if (aa) S(wc - aa, y2 - 1, bb, SLATE); }
      }
      if (s > 0) for (var gy = eave + 1; gy < y2; gy++) {
        var gb = (aa % 2 === 0 || gy === eave + 1) ? YEW : ((aa + gy) % 3 ? LSTONE : SANDST);
        S(wc + aa, gy, wb0, gb); if (aa) S(wc - aa, gy, wb0, gb);
      }
      S(wc + aa, y2, wb0 - 1, YEW); if (aa) S(wc - aa, y2, wb0 - 1, YEW);
      if (s > 0) { S(wc + aa, y2 - 1, wb0 - 1, YEW); if (aa) S(wc - aa, y2 - 1, wb0 - 1, YEW); }
    }
    S(wc, base + 9, wb0, GLOW);
    var dO = rot(dir, wc, wb0 - 3);
    return [cu + dO[0], cv + dO[1]];
  }

  /* tower-house manor: big hall with projecting gable wing, twin chimneys, tall corbelled peel tower */
  function manor(cu, cv, dir, base) {
    var info = cottage(cu, cv, dir, 13, 13, base, { twin: 1, sand: 1 });
    function S(a, y, b, blk) { var o = rot(dir, a, b); setL(cu + o[0], y, cv + o[1], blk); }
    var hd = 6;
    /* projecting front gable wing */
    var fw = 3, fb0 = -hd - 7, fb1 = -hd;
    for (var fa = -fw - 1; fa <= fw + 1; fa++) for (var fb = fb0 - 1; fb <= fb1; fb++) {
      var o = rot(dir, fa, fb), u = cu + o[0], v = cv + o[1];
      if (th(u, v) === null) continue;
      TH[key(u, v)] = base; PROT[key(u, v)] = 1;
      for (var yy = base - 4; yy < base; yy++) { var bb = getL(u, yy, v); if (!bb || bb === WATER) setL(u, yy, v, STONE); }
      setL(u, base, v, (Math.abs(fa) <= fw && fb >= fb0) ? PLANK : (hsh(u, v, 2) < 0.3 ? MBRICK : COBBLE));
      for (var yc = base + 1; yc <= base + 30; yc++) if (getL(u, yc, v)) setL(u, yc, v, 0);
    }
    for (var fa2 = -fw; fa2 <= fw; fa2++) for (var fb2 = fb0; fb2 <= fb1; fb2++) {
      var edge = Math.abs(fa2) === fw || fb2 === fb0;
      for (var fy = 1; fy <= 7; fy++) {
        if (!edge) { if (fb2 > fb0) S(fa2, base + fy, fb2, 0); continue; }
        var corner = Math.abs(fa2) === fw && fb2 === fb0;
        var fblk;
        if (fy <= 4) fblk = fy === 4 ? YEW : masonry(fa2, fb2, fy, corner);
        else {
          var post = corner || (Math.abs(fa2) === fw ? false : (fa2 % 2 === 0)) || (fb2 === fb0 && fa2 % 2 === 0);
          fblk = post ? YEW : SANDST;
        }
        S(fa2, base + fy, fb2, fblk);
      }
    }
    /* open the hall front wall into the wing */
    for (var oa = -1; oa <= 1; oa++) { S(oa, base + 1, -hd, 0); S(oa, base + 2, -hd, 0); S(oa, base + 3, -hd, 0); }
    /* wing arched entrance, recessed */
    S(0, base + 1, fb0, 0); S(0, base + 2, fb0, 0); S(0, base + 3, fb0, 0);
    S(-1, base + 1, fb0, LSTONE); S(1, base + 1, fb0, LSTONE);
    S(-1, base + 2, fb0, LSTONE); S(1, base + 2, fb0, LSTONE);
    S(-1, base + 3, fb0, SBRICK); S(1, base + 3, fb0, SBRICK); S(0, base + 4, fb0, LSTONE);
    S(-1, base + 4, fb0, SBRICK); S(1, base + 4, fb0, SBRICK);
    for (var sd = 1; sd <= 2; sd++) {
      S(-2, base + 1, fb0 - sd + 1, 0);
      S(0, base, fb0 - sd, SBRICK);
      for (var sy2 = 1; sy2 <= 3; sy2++) { S(-2, base + sy2, fb0 - sd, masonry(sd, sy2, 2, false)); S(2, base + sy2, fb0 - sd, masonry(sd, sy2, 3, false)); }
      S(-1, base + 4, fb0 - sd, LSTONE); S(1, base + 4, fb0 - sd, LSTONE); S(0, base + 4, fb0 - sd, SBRICK);
      S(0, base + 1, fb0 - sd, 0); S(0, base + 2, fb0 - sd, 0); S(0, base + 3, fb0 - sd, 0);
    }
    S(-2, base + 2, fb0 - 3, GLOW); S(2, base + 2, fb0 - 3, GLOW);
    U.lanterns += 2;
    S(-2, base + 6, fb0, GLOW); S(2, base + 6, fb0, GLOW);
    /* wing roof */
    var wr = base + 7;
    for (var s = 0; s <= fw + 1; s++) {
      var y = wr + s * 2, aa = fw + 1 - s;
      for (var bb = fb0 - 1; bb <= fb1 + 1; bb++) {
        var rb = s === 0 ? YEW : ((s + bb) % 5 === 0 ? ECHO : SLATE);
        if (aa === 0) rb = DSLATE;
        S(aa, y, bb, rb); if (aa) S(-aa, y, bb, rb);
        if (s > 0) { S(aa, y - 1, bb, SLATE); if (aa) S(-aa, y - 1, bb, SLATE); }
      }
      if (s > 0) for (var gy = wr + 1; gy < y; gy++) {
        var gb = (aa % 2 === 0 || gy === wr + 1) ? YEW : SANDST;
        S(aa, gy, fb0, gb); if (aa) S(-aa, gy, fb0, gb);
      }
      S(aa, y, fb0 - 1, YEW); if (aa) S(-aa, y, fb0 - 1, YEW);
      if (s > 0) { S(aa, y - 1, fb0 - 1, YEW); if (aa) S(-aa, y - 1, fb0 - 1, YEW); }
    }
    S(0, base + 9, fb0, GLOW);
    /* stepped buttresses on wing sides */
    for (var bs = 0; bs < 3; bs++) for (var by = 1; by <= 4 - bs; by++) {
      S(-fw - 1 - bs, base + by, fb0 + 2, bs % 2 ? COBBLE : SBRICK);
      S(fw + 1 + bs, base + by, fb0 + 2, bs % 2 ? COBBLE : SBRICK);
    }

    /* peel tower behind hall */
    var tb = hd + 4, tw = 3;
    for (var a = -tw - 1; a <= tw + 1; a++) for (var b = tb - tw - 1; b <= tb + tw + 1; b++) {
      var o2 = rot(dir, a, b), u2 = cu + o2[0], v2 = cv + o2[1];
      if (th(u2, v2) === null) continue;
      TH[key(u2, v2)] = base; PROT[key(u2, v2)] = 1;
      setL(u2, base, v2, SBRICK);
      for (var yc2 = base + 1; yc2 <= base + 40; yc2++) if (getL(u2, yc2, v2)) setL(u2, yc2, v2, 0);
    }
    var tTop = 22;
    for (var a3 = -tw; a3 <= tw; a3++) for (var b3 = tb - tw; b3 <= tb + tw; b3++) {
      var edge3 = Math.abs(a3) === tw || b3 === tb - tw || b3 === tb + tw;
      var corner3 = Math.abs(a3) === tw && (b3 === tb - tw || b3 === tb + tw);
      for (var y3 = 1; y3 <= tTop; y3++) {
        if (!edge3) { if (y3 > 1) S(a3, base + y3, b3, 0); continue; }
        var blk3 = masonry(a3, b3, y3, corner3);
        if (y3 % 6 === 0) blk3 = corner3 ? LSTONE : MBRICK;
        S(a3, base + y3, b3, blk3);
      }
    }
    /* stepped corner buttresses */
    var corners = [[-tw, tb - tw, -1, -1], [tw, tb - tw, 1, -1], [-tw, tb + tw, -1, 1], [tw, tb + tw, 1, 1]];
    for (var ci = 0; ci < corners.length; ci++) {
      var c = corners[ci];
      for (var k = 1; k <= 2; k++) for (var ky = 1; ky <= 8 - k * 3; ky++) S(c[0] + c[2] * k, base + ky, c[1], masonry(k, ky, ci, false));
      for (var k2 = 1; k2 <= 2; k2++) for (var ky2 = 1; ky2 <= 8 - k2 * 3; ky2++) S(c[0], base + ky2, c[1] + c[3] * k2, masonry(k2, ky2, ci + 1, false));
    }
    /* recessed arched arrow-slit windows */
    for (var wy = 5; wy <= 19; wy += 4) {
      S(0, base + wy, tb + tw, GLOW); S(0, base + wy + 1, tb + tw, GLASS);
      S(-tw, base + wy, tb, GLOW); S(tw, base + wy, tb, GLOW);
      S(0, base + wy, tb - tw, GLOW);
      S(-1, base + wy - 1, tb + tw, LSTONE); S(1, base + wy - 1, tb + tw, LSTONE);
    }
    /* machicolation corbel collar and crenellations */
    for (var a4 = -tw - 1; a4 <= tw + 1; a4++) for (var b4 = tb - tw - 1; b4 <= tb + tw + 1; b4++) {
      var rim = Math.abs(a4) === tw + 1 || b4 === tb - tw - 1 || b4 === tb + tw + 1;
      var wall = Math.abs(a4) === tw || b4 === tb - tw || b4 === tb + tw;
      if (rim) {
        var corbel = ((a4 + b4) & 1) === 0;
        S(a4, base + tTop, b4, corbel ? LSTONE : SBRICK);
        S(a4, base + tTop + 1, b4, SBRICK);
        if (((a4 + b4) & 1) === 0) S(a4, base + tTop + 2, b4, LSTONE);
      } else if (!wall && Math.abs(a4) < tw && b4 > tb - tw && b4 < tb + tw) {
        S(a4, base + tTop, b4, SBRICK);
      }
    }
    /* final polish: tower-house relief -- battered base flare, alternating corner quoins,
       recessed dark arched slits on all 4 faces, bold corbelled machicolation collar */
    (function towerRelief() {
      /* battered base: stepped flare skirt, 2 deep at the foot, 1 deep higher, on all 4 faces */
      for (var fa = -tw - 2; fa <= tw + 2; fa++) for (var fb = tb - tw - 2; fb <= tb + tw + 2; fb++) {
        var inA = Math.abs(fa) <= tw, inB = fb >= tb - tw && fb <= tb + tw;
        if (inA && inB) continue;
        var outA = Math.max(0, Math.abs(fa) - tw), outB = fb < tb - tw ? (tb - tw - fb) : (fb > tb + tw ? fb - tb - tw : 0);
        var out = Math.max(outA, outB);
        if (outA && outB && outA + outB > 3) continue;
        var flareTop = out >= 2 ? 2 : 5;
        if (outA && outB) flareTop = out >= 2 ? 3 : 6;
        var o3 = rot(dir, fa, fb), uu = cu + o3[0], vv = cv + o3[1];
        if (th(uu, vv) === null) continue;
        for (var fy3 = 1; fy3 <= flareTop; fy3++) {
          var oo = rot(dir, fa, fb); var cur = getL(cu + oo[0], base + fy3, cv + oo[1]);
          if (cur && cur !== MOSS && cur !== 0) continue;
          var fb3 = (fy3 === flareTop) ? (hsh(fa, fb, 81) < 0.4 ? MOSSB : LSTONE) : masonry(fa, fb, fy3, false);
          S(fa, base + fy3, fb, fb3);
        }
        for (var dn = base - 1; dn >= base - 4; dn--) { var q = getL(uu, dn, vv); if (q && q !== WATER) break; setL(uu, dn, vv, STONE); }
      }
      /* crisp alternating corner quoins up the shaft */
      var qc = [[-tw, tb - tw], [tw, tb - tw], [-tw, tb + tw], [tw, tb + tw]];
      for (var qi = 0; qi < 4; qi++) for (var qy = 2; qy <= tTop - 1; qy++) {
        S(qc[qi][0], base + qy, qc[qi][1], (qy & 1) ? LSTONE : DARK);
        /* quoin returns on the neighbouring face blocks for a chunky dressed corner */
        var sa = qc[qi][0] > 0 ? -1 : 1, sb = qc[qi][1] > tb ? -1 : 1;
        if (qy % 2 === 0) { S(qc[qi][0] + sa, base + qy, qc[qi][1], LSTONE); S(qc[qi][0], base + qy, qc[qi][1] + sb, LSTONE); }
      }
      /* recessed dark arched slit windows on all 4 faces */
      var faces = [[0, tb + tw, 0, 1], [0, tb - tw, 0, -1], [-tw, tb, -1, 0], [tw, tb, 1, 0]];
      for (var fi = 0; fi < 4; fi++) {
        var F = faces[fi];
        for (var wy2 = 6; wy2 <= 18; wy2 += 6) {
          var pa = F[1] === tb ? 0 : 0;
          var ca = F[2] === 0 ? 0 : F[0];
          var cb = F[2] === 0 ? F[1] : tb;
          var ta = F[2] === 0 ? 1 : 0, tb2 = F[2] === 0 ? 0 : 1; /* tangent along the face */
          /* dark slit recessed: the slit block itself becomes dark stone, glass above it */
          S(ca, base + wy2, cb, DARK);
          S(ca, base + wy2 + 1, cb, DARK);
          S(ca, base + wy2 + 2, cb, DARK);
          /* dressed surround and pointed arch */
          S(ca + ta, base + wy2, cb + tb2, LSTONE); S(ca - ta, base + wy2, cb - tb2, LSTONE);
          S(ca + ta, base + wy2 + 1, cb + tb2, LSTONE); S(ca - ta, base + wy2 + 1, cb - tb2, LSTONE);
          S(ca + ta, base + wy2 + 2, cb + tb2, SBRICK); S(ca - ta, base + wy2 + 2, cb - tb2, SBRICK);
          S(ca, base + wy2 + 3, cb, LSTONE);
          S(ca, base + wy2 - 1, cb, LSTONE);
          /* projecting sill */
          S(ca + F[2], base + wy2 - 1, cb + F[3], LSTONE);
        }
      }
      /* bold corbelled machicolation collar: corbels jutting under a double projecting course */
      for (var a5 = -tw - 1; a5 <= tw + 1; a5++) for (var b5 = tb - tw - 1; b5 <= tb + tw + 1; b5++) {
        var rim5 = Math.abs(a5) === tw + 1 || b5 === tb - tw - 1 || b5 === tb + tw + 1;
        if (!rim5) continue;
        var even5 = ((a5 + b5) & 1) === 0;
        S(a5, base + tTop - 1, b5, even5 ? LSTONE : 0);
        S(a5, base + tTop, b5, even5 ? SBRICK : LSTONE);
        S(a5, base + tTop + 1, b5, SBRICK);
      }
      for (var a6 = -tw - 2; a6 <= tw + 2; a6++) for (var b6 = tb - tw - 2; b6 <= tb + tw + 2; b6++) {
        var rim6 = Math.abs(a6) === tw + 2 || b6 === tb - tw - 2 || b6 === tb + tw + 2;
        var inside6 = Math.abs(a6) <= tw + 1 && b6 >= tb - tw - 1 && b6 <= tb + tw + 1;
        if (!rim6 || inside6) continue;
        if (Math.abs(a6) === tw + 2 && (b6 === tb - tw - 2 || b6 === tb + tw + 2)) continue;
        var o6 = rot(dir, a6, b6);
        if (th(cu + o6[0], cv + o6[1]) === null) continue;
        var even6 = ((a6 + b6) & 1) === 0;
        S(a6, base + tTop, b6, even6 ? LSTONE : SBRICK);
        S(a6, base + tTop + 1, b6, even6 ? LSTONE : SBRICK);
        if (even6) S(a6, base + tTop + 2, b6, LSTONE);
        else S(a6, base + tTop + 2, b6, 0);
      }
    })();
    /* doorway from hall into tower */
    S(0, base + 1, tb - tw, 0); S(0, base + 2, tb - tw, 0); S(0, base + 3, tb - tw, 0);
    /* spiral stair inside tower */
    var ring = [];
    for (var ra = -tw + 1; ra <= tw - 1; ra++) ring.push([ra, tb - tw + 1]);
    for (var rb = tb - tw + 2; rb <= tb + tw - 1; rb++) ring.push([tw - 1, rb]);
    for (var ra2 = tw - 2; ra2 >= -tw + 1; ra2--) ring.push([ra2, tb + tw - 1]);
    for (var rb2 = tb + tw - 2; rb2 >= tb - tw + 2; rb2--) ring.push([-tw + 1, rb2]);
    for (var s4 = 0; s4 < tTop - 1; s4++) {
      var rp = ring[s4 % ring.length];
      S(rp[0], base + 1 + s4, rp[1], s4 % 2 ? PPLANK : SBRICK);
      var ob = rot(dir, rp[0], rp[1]);
      for (var sy = base + s4; sy >= base; sy--) {
        if (getL(cu + ob[0], sy, cv + ob[1])) break;
        setL(cu + ob[0], sy, cv + ob[1], SBRICK);
      }
    }
    var dO = rot(dir, 0, fb0 - 3);
    return { door: [cu + dO[0], cv + dO[1]], base: base, inside: [cu, cv] };
  }

  /* grand triple-gable keep complex with central donjon */
  var KB = { A0: -16, A1: 16, B0: -9, B1: 11 };
  function keepComplex(cu, cv, dir, base) {
    function S(a, y, b, blk) { var o = rot(dir, a, b); setL(cu + o[0], y, cv + o[1], blk); }
    var A0 = KB.A0, A1 = KB.A1, B0 = KB.B0, B1 = KB.B1;
    /* massive terraced stone plinth */
    padLevel(cu, cv, dir, A0 - 5, A1 + 5, B0 - 8, B1 + 4, base, function (a, b, u, v) {
      var court = a >= A0 - 2 && a <= A1 + 2 && b >= B0 - 5 && b <= B1 + 1;
      if (court) return hsh(u, v, 8) < 0.18 ? MBRICK : (hsh(u, v, 9) < 0.3 ? COBBLE : SBRICK);
      return hsh(u, v, 1) < 0.35 ? MOSSB : GRASS;
    });
    /* plinth retaining face in front: stepped stone courses below terrace edge */
    for (var pa = A0 - 5; pa <= A1 + 5; pa++) {
      var o = rot(dir, pa, B0 - 8), u = cu + o[0], v = cv + o[1];
      var below = th(cu + rot(dir, pa, B0 - 9)[0], cv + rot(dir, pa, B0 - 9)[1]);
      if (below === null) continue;
      for (var py = below + 1; py <= base; py++) setL(u, py, v, masonry(pa, py, 1, pa % 6 === 0));
    }

    /* main hall body: two tall storeys */
    var hallTop = 9;
    for (var a2 = A0; a2 <= A1; a2++) for (var b2 = B0; b2 <= B1; b2++) {
      var edge = a2 === A0 || a2 === A1 || b2 === B0 || b2 === B1;
      var corner = (a2 === A0 || a2 === A1) && (b2 === B0 || b2 === B1);
      for (var y = 1; y <= hallTop; y++) {
        if (!edge) { if (y >= 1) S(a2, base + y, b2, 0); continue; }
        var blk;
        if (y <= 5) blk = masonry(a2, b2, y, corner);
        else {
          var post = corner || (b2 === B0 || b2 === B1 ? (a2 - A0) % 3 === 0 : (b2 - B0) % 3 === 0);
          blk = post ? YEW : (y === hallTop || y === 6 ? PINE : ((a2 + b2 + y) % 4 === 0 ? SANDST : LSTONE));
        }
        if (y === 5 && !corner) blk = YEW;
        S(a2, base + y, b2, blk);
      }
      if (!edge) S(a2, base, b2, (hsh(a2, b2, 12) < 0.3) ? YPLANK : PLANK);
    }

    /* three front gables facing -b */
    var gables = [-10, 0, 10], gw = 4;
    for (var g = 0; g < 3; g++) {
      var ga = gables[g];
      for (var s = 0; s <= gw + 1; s++) {
        var y = base + hallTop + s * 2;
        var aa = gw + 1 - s;
        for (var bb = B0 - 3; bb <= B0 + 7; bb++) {
          var rb = s === 0 ? YEW : ((s * 3 + bb) % 5 === 0 ? ECHO : ((s + bb) % 7 === 0 ? DSLATE : SLATE));
          if (aa === 0) rb = DSLATE;
          S(ga + aa, y, bb, rb);
          if (aa) S(ga - aa, y, bb, rb);
          if (s > 0) { S(ga + aa, y - 1, bb, SLATE); if (aa) S(ga - aa, y - 1, bb, SLATE); }
        }
        if (s > 0) {
          for (var gy = base + hallTop + 1; gy < y; gy++) {
            var post2 = aa % 2 === 0 || gy === base + hallTop + 1;
            var gb = post2 ? YEW : ((aa + gy) % 3 === 0 ? SANDST : LSTONE);
            S(ga + aa, gy, B0, gb); if (aa) S(ga - aa, gy, B0, gb);
            S(ga + aa, gy, B0 - 3, gb); if (aa) S(ga - aa, gy, B0 - 3, gb);
          }
        }
        /* bargeboards proud of the gable face */
        S(ga + aa, y, B0 - 4, YEW); if (aa) S(ga - aa, y, B0 - 4, YEW);
        if (s > 0) { S(ga + aa, y - 1, B0 - 4, YEW); if (aa) S(ga - aa, y - 1, B0 - 4, YEW); }
      }
      S(ga, base + hallTop + 2, B0 - 3, GLOW);
      S(ga, base + hallTop + 3, B0 - 3, GLASS);
      S(ga, base + hallTop + 1, B0 - 4, YEW);
    }
    /* valleys between gables: fill so roofs meet cleanly */
    for (var va = -5; va <= 5; va += 10) {
      for (var vb = B0 - 3; vb <= B0 + 7; vb++) { S(va, base + hallTop, vb, DSLATE); S(va, base + hallTop + 1, vb, SLATE); }
    }

    /* main roof behind gables */
    for (var s2 = 0; s2 <= 8; s2++) {
      var bpos1 = B0 + 6 + s2, bpos2 = B1 + 1 - s2;
      if (bpos1 > bpos2) break;
      var yr = base + hallTop + s2;
      for (var a4 = A0 - 1; a4 <= A1 + 1; a4++) {
        if (Math.abs(a4) <= 4 && bpos1 > 0) continue; /* donjon rises here */
        if (bpos1 === bpos2) S(a4, yr, bpos1, DSLATE);
        else { S(a4, yr, bpos1, SLATE); S(a4, yr, bpos2, SLATE); }
      }
    }

    /* ground floor windows flanking doors, recessed with stone surrounds */
    for (var g2 = 0; g2 < 3; g2++) {
      var ga2 = gables[g2];
      if (g2 !== 1) {
        S(ga2, base + 1, B0, 0); S(ga2, base + 2, B0, 0); S(ga2, base + 3, B0, 0);
        S(ga2 - 1, base + 1, B0, YEW); S(ga2 + 1, base + 1, B0, YEW);
        S(ga2 - 1, base + 2, B0, YEW); S(ga2 + 1, base + 2, B0, YEW);
        S(ga2 - 1, base + 3, B0, LSTONE); S(ga2 + 1, base + 3, B0, LSTONE); S(ga2, base + 4, B0, LSTONE);
      }
      for (var sd = -3; sd <= 3; sd += 6) {
        if (g2 === 1) continue;
        S(ga2 + sd, base + 2, B0, GLOW); S(ga2 + sd, base + 3, B0, GLASS);
        S(ga2 + sd, base + 1, B0, LSTONE);
      }
    }
    /* side windows */
    for (var sb = B0 + 3; sb <= B1 - 2; sb += 4) {
      S(A0, base + 3, sb, GLOW); S(A1, base + 3, sb, GLOW);
      S(A0, base + 7, sb, GLOW); S(A1, base + 7, sb, GLOW);
    }

    /* deep recessed arched central grand entrance: porch 3 blocks deep */
    for (var pd = 1; pd <= 3; pd++) {
      var pb = B0 - pd;
      for (var py = 1; py <= 4; py++) {
        S(-2, base + py, pb, masonry(pd, py, 1, py === 1));
        S(2, base + py, pb, masonry(pd, py, 2, py === 1));
      }
      S(-2, base + 5, pb, LSTONE); S(2, base + 5, pb, LSTONE);
      S(-1, base + 5, pb, SBRICK); S(1, base + 5, pb, SBRICK); S(0, base + 5, pb, LSTONE);
      S(-1, base + 4, pb, LSTONE); S(1, base + 4, pb, LSTONE);
      for (var oa = -1; oa <= 1; oa++) { S(oa, base + 1, pb, 0); S(oa, base + 2, pb, 0); S(oa, base + 3, pb, 0); }
      S(0, base, pb, SBRICK);
    }
    S(0, base + 1, B0, 0); S(0, base + 2, B0, 0); S(0, base + 3, B0, 0);
    S(-1, base + 1, B0, YEW); S(1, base + 1, B0, YEW);
    S(-1, base + 2, B0, YEW); S(1, base + 2, B0, YEW);
    S(-1, base + 3, B0, LSTONE); S(1, base + 3, B0, LSTONE); S(0, base + 4, B0, YEW);
    /* porch gablet */
    for (var qa = -3; qa <= 3; qa++) S(qa, base + 6, B0 - 2, Math.abs(qa) === 3 ? YEW : SLATE);
    S(-3, base + 3, B0 - 4, GLOW); S(3, base + 3, B0 - 4, GLOW);
    S(-3, base + 1, B0 - 4, COBBLE); S(3, base + 1, B0 - 4, COBBLE);
    S(-3, base + 2, B0 - 4, YEW); S(3, base + 2, B0 - 4, YEW);
    U.lanterns += 2;

    /* stepped buttresses between and outside the gables */
    var butts = [-5, 5, -16, 16];
    for (var bi = 0; bi < butts.length; bi++) {
      var ba = butts[bi];
      for (var bs = 0; bs < 4; bs++) for (var by = 1; by <= 8 - bs * 2; by++) {
        S(ba, base + by, B0 - 1 - bs, masonry(ba, bs, by, by === 1));
        if (by === 8 - bs * 2) S(ba, base + by + 1, B0 - 1 - bs, LSTONE);
      }
    }

    /* chunky chimneys */
    chimney(S, A0 + 1, 3, base, base + hallTop + 9, true);
    chimney(S, A1 - 2, 3, base, base + hallTop + 9, true);
    chimney(S, -12, B1 - 1, base, base + hallTop + 7, false);
    chimney(S, 11, B1 - 1, base, base + hallTop + 7, false);

    /* battlemented upper curtain wall behind the gables, along the back and sides */
    for (var a5 = A0; a5 <= A1; a5++) {
      for (var y5 = hallTop + 1; y5 <= hallTop + 4; y5++) S(a5, base + y5, B1, y5 === hallTop + 1 ? MBRICK : masonry(a5, B1, y5, false));
      if ((a5 & 1) === 0) S(a5, base + hallTop + 5, B1, LSTONE);
    }
    for (var b5 = B0; b5 <= B1; b5++) for (var sd5 = 0; sd5 < 2; sd5++) {
      var aa5 = sd5 ? A1 : A0;
      for (var y6 = hallTop + 1; y6 <= hallTop + 3; y6++) if (b5 > B0 + 6) S(aa5, base + y6, b5, masonry(aa5, b5, y6, false));
      if (b5 > B0 + 6 && (b5 & 1) === 0) S(aa5, base + hallTop + 4, b5, LSTONE);
    }

    /* central donjon tower */
    var dA = 4, dB0 = 1, dB1 = 9;
    var dTop = Math.min(28, 86 - base - 2);
    for (var a6 = -dA; a6 <= dA; a6++) for (var b6 = dB0; b6 <= dB1; b6++) {
      var edge6 = Math.abs(a6) === dA || b6 === dB0 || b6 === dB1;
      var corner6 = Math.abs(a6) === dA && (b6 === dB0 || b6 === dB1);
      for (var y7 = 1; y7 <= dTop; y7++) {
        if (!edge6) { S(a6, base + y7, b6, 0); continue; }
        var blk6 = masonry(a6, b6, y7, corner6);
        if (y7 % 6 === 0) blk6 = corner6 ? LSTONE : MBRICK;
        S(a6, base + y7, b6, blk6);
      }
      if (!edge6) S(a6, base + dTop, b6, (hsh(a6, b6, 3) < 0.3) ? MBRICK : SBRICK);
    }
    /* donjon buttresses at base */
    for (var db = 0; db < 3; db++) for (var dy = 1; dy <= 9 - db * 3; dy++) {
      S(-dA - 1 - db, base + dy, dB0, masonry(db, dy, 1, false));
      S(dA + 1 + db, base + dy, dB0, masonry(db, dy, 2, false));
    }
    /* recessed glowing arrow slits */
    for (var wy2 = 6; wy2 <= dTop - 3; wy2 += 5) {
      S(0, base + wy2, dB0, GLOW); S(0, base + wy2 + 1, dB0, GLASS);
      S(-dA, base + wy2, 5, GLOW); S(dA, base + wy2, 5, GLOW);
      S(0, base + wy2, dB1, GLOW);
      S(-1, base + wy2 - 1, dB0, LSTONE); S(1, base + wy2 - 1, dB0, LSTONE);
    }
    /* machicolation collar + crenellations */
    for (var a7 = -dA - 1; a7 <= dA + 1; a7++) for (var b7 = dB0 - 1; b7 <= dB1 + 1; b7++) {
      var rim7 = Math.abs(a7) === dA + 1 || b7 === dB0 - 1 || b7 === dB1 + 1;
      if (!rim7) continue;
      S(a7, base + dTop, b7, ((a7 + b7) & 1) ? SBRICK : LSTONE);
      S(a7, base + dTop + 1, b7, SBRICK);
      if (((a7 + b7) & 1) === 0) S(a7, base + dTop + 2, b7, LSTONE);
    }
    S(0, base + 1, dB0, 0); S(0, base + 2, dB0, 0); S(0, base + 3, dB0, 0);

    /* spiral stair inside donjon */
    var ring = [];
    for (var ra = -dA + 1; ra <= dA - 1; ra++) ring.push([ra, dB0 + 1]);
    for (var rb = dB0 + 2; rb <= dB1 - 1; rb++) ring.push([dA - 1, rb]);
    for (var ra2 = dA - 2; ra2 >= -dA + 1; ra2--) ring.push([ra2, dB1 - 1]);
    for (var rb2 = dB1 - 2; rb2 >= dB0 + 2; rb2--) ring.push([-dA + 1, rb2]);
    for (var s3 = 0; s3 < dTop - 1; s3++) {
      var rp = ring[s3 % ring.length];
      S(rp[0], base + 1 + s3, rp[1], (s3 % 2) ? PPLANK : SBRICK);
      var ob = rot(dir, rp[0], rp[1]);
      for (var sy = base + s3; sy >= base; sy--) {
        if (getL(cu + ob[0], sy, cv + ob[1])) break;
        setL(cu + ob[0], sy, cv + ob[1], SBRICK);
      }
      S(rp[0], base + 2 + s3, rp[1], 0);
      S(rp[0], base + 3 + s3, rp[1], 0);
    }

    /* vaulted hall: timber ceiling beams and stone ribs */
    S(-11, base + 1, 8, MAGMA); S(11, base + 1, 8, MAGMA);
    S(-11, base + 2, 8, GLOW);
    for (var ta = -4; ta <= 4; ta++) S(ta, base + 1, 5, PLANK);
    S(-14, base + 1, 1, CHEST); S(14, base + 1, 1, BOOK);
    S(-13, base + 1, 9, BED); S(13, base + 1, 9, BED);
    for (var cb = B0 + 2; cb <= B1 - 2; cb += 3) for (var ca = A0 + 1; ca <= A1 - 1; ca++) {
      if (Math.abs(ca) <= dA && cb >= dB0) continue;
      S(ca, base + hallTop - 1, cb, YEW);
    }
    for (var cp = -12; cp <= 12; cp += 6) {
      if (Math.abs(cp) <= dA) continue;
      for (var cy2 = 1; cy2 <= 5; cy2++) { S(cp, base + cy2, B0 + 1, LSTONE); S(cp, base + cy2, B1 - 1, LSTONE); }
    }

    var fo = rot(dir, 0, B0 - 5);
    var io = rot(dir, 0, 0);
    return { gate: [cu + fo[0], cv + fo[1]], inside: [cu + io[0], cv + io[1]], top: base + dTop + 2, base: base, dTop: dTop };
  }

  /* ---------------- trees, walls, lanterns ---------------- */
  var BUILTCOL = {};
  function markBuilt(u, v, r) { for (var du = -r; du <= r; du++) for (var dv = -r; dv <= r; dv++) BUILTCOL[key(u + du, v + dv)] = 1; }

  function oak(u, v, hgt, pine) {
    var g = th(u, v);
    if (g === null) return false;
    if (BUILTCOL[key(u, v)] || BUILTCOL[key(u + 1, v)] || BUILTCOL[key(u, v + 1)]) return false;
    var kk = KIND[key(u, v)];
    if (kk === 'p' || kk === 's' || kk === 'b') return false;
    if (Math.abs(u) <= 9 && Math.abs(v) <= 9) return false;
    var log = pine ? PINE : LOG;
    var leaf = pine ? 146 : LEAF;
    var alt = pine ? 146 : 240;
    var own = {};
    function mark(uu, yy, vv) { own[uu + ',' + yy + ',' + vv] = 1; }
    function putT(uu, yy, vv, b) {
      if (yy > 87) return;
      if (b !== log && yy < g + 5) return;   /* foliage stays above head height so lanes and doorways stay walkable */
      var cur = getL(uu, yy, vv);
      if (cur && !own[uu + ',' + yy + ',' + vv]) return;
      setL(uu, yy, vv, b);
      mark(uu, yy, vv);
    }
    function softGround(uu, vv) {
      var k2 = KIND[key(uu, vv)];
      if (k2 === 'p' || k2 === 's' || k2 === 'b') return false;
      if (BUILTCOL[key(uu, vv)]) return false;
      return th(uu, vv) !== null;
    }
    function leafCol(uu, vv, yy) { return hsh(uu * 2 + yy, vv * 3 - yy, 4) < 0.22 ? alt : leaf; }
    var sd = Math.floor(hsh(u, v, 61) * 1000);

    if (pine) {
      /* craggy Highland Scots pine: tall bare trunk, irregular jagged bough tiers, organic tip */
      var top = hgt + 3;
      for (var y = 1; y <= top; y++) putT(u, g + y, v, log);
      var roots = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var ri = 0; ri < 4; ri++) {
        if (!softGround(u + roots[ri][0], v + roots[ri][1])) continue;
        if (hsh(u + ri, v, 62) < 0.75) putT(u + roots[ri][0], g + 1, v + roots[ri][1], log);
      }
      var dirs8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
      var ly = 4 + (sd % 2);
      var tier = 0;
      while (ly <= top - 2) {
        var reach = Math.max(1, Math.round(1 + (top - 2 - ly) * 0.42));
        var rot0 = (sd + tier * 3) % 8;
        for (var di = 0; di < 8; di++) {
          var d = dirs8[(di + rot0) % 8];
          var diag = d[0] !== 0 && d[1] !== 0;
          var q = hsh(u + di * 3 + tier, v - tier * 2 + di, 63 + tier);
          if (q < (diag ? 0.45 : 0.12)) continue;           /* gaps make the tiers jagged */
          var len = Math.max(1, Math.round(reach * (0.55 + q * 0.75)) - (diag ? 1 : 0));
          var px = u, pz = v, by = g + ly;
          for (var s = 1; s <= len; s++) {
            /* step outward, occasionally kinking sideways */
            if (diag) { if (s % 2 === 1) px += d[0]; else pz += d[1]; }
            else {
              px += d[0]; pz += d[1];
              if (s > 1 && s < len && hsh(u + s, v + di, tier + 5) < 0.22) { if (d[0]) pz += (hsh(s, di, tier) < 0.5 ? 1 : -1); else px += (hsh(s, di, tier) < 0.5 ? 1 : -1); }
            }
            var up = (s >= len - 1 && q > 0.6) ? 1 : 0;
            var yy = by + up;
            if (s <= Math.max(1, len - 2) || !diag) putT(px, yy, pz, log); else putT(px, yy, pz, leaf);
            /* needle pads on and beside the bough */
            if (s >= 2 || len <= 2) {
              if (!getL(px, yy + 1, pz)) putT(px, yy + 1, pz, leafCol(px, pz, yy));
              var side = [[-d[1], d[0]], [d[1], -d[0]]];
              for (var si = 0; si < 2; si++) {
                if (hsh(px + si, pz - si, tier + s) < 0.55) {
                  var ax = px + side[si][0], az = pz + side[si][1];
                  if (!getL(ax, yy, az)) putT(ax, yy, az, leafCol(ax, az, yy));
                }
              }
            }
            /* drooping needle tips hanging from the bough end, held by the bough above */
            if (s === len && len >= 2 && !getL(px, yy - 1, pz)) putT(px, yy - 1, pz, leaf);
          }
        }
        /* needle collar hugging the trunk between boughs */
        for (var ci = 0; ci < 4; ci++) {
          var c = dirs8[ci];
          if (hsh(u + ci, v + tier, 66) < 0.7 && !getL(u + c[0], g + ly, v + c[1])) putT(u + c[0], g + ly, v + c[1], leaf);
        }
        ly += 2 + ((sd + tier) % 3 === 0 ? 1 : 0);
        tier++;
      }
      /* organic crown tip: short leaning spike with a ragged needle tuft */
      putT(u, g + top + 1, v, leaf);
      var lean = dirs8[sd % 4];
      if (!getL(u + lean[0], g + top, v + lean[1])) putT(u + lean[0], g + top, v + lean[1], leaf);
      var lean2 = dirs8[(sd + 2) % 4];
      if (!getL(u + lean2[0], g + top + 1, v + lean2[1])) putT(u + lean2[0], g + top + 1, v + lean2[1], leaf);
      if (!getL(u, g + top + 2, v) && hsh(u, v, 67) < 0.6) putT(u, g + top + 2, v, leaf);
    } else {
      /* gnarled Highland oak: 2x2 trunk, flared root base, heavy limbs, asymmetric billowing lobes */
      var big = hgt >= 9;
      var th2 = big ? 1 : 1;
      for (var y2 = 1; y2 <= hgt; y2++) {
        putT(u, g + y2, v, log);
        putT(u + 1, g + y2, v, log);
        if (y2 <= hgt - 1 || !big) { putT(u, g + y2, v + 1, log); putT(u + 1, g + y2, v + 1, log); }
        if (!big && y2 > Math.floor(hgt * 0.6)) { /* slimmer upper trunk on smaller oaks */ }
      }
      /* 2x2 flared root base spreading out around the trunk foot */
      var rf = [[-1, 0], [-1, 1], [2, 0], [2, 1], [0, -1], [1, -1], [0, 2], [1, 2],
                [-1, -1], [2, -1], [-1, 2], [2, 2], [-2, 0], [3, 1], [1, -2], [0, 3]];
      for (var r2 = 0; r2 < rf.length; r2++) {
        var ru = u + rf[r2][0], rv = v + rf[r2][1];
        if (!softGround(ru, rv)) continue;
        var far = r2 >= 12;
        if (far && hsh(ru, rv, 68) < 0.5) continue;
        var rg = th(ru, rv);
        putT(ru, rg + 1, rv, log);
        if (!far && r2 % 3 !== 1) putT(ru, rg + 2, rv, log);
        if (rg < g) putT(ru, rg + 2, rv, log);
      }
      var cx0 = u + 0.5, cz0 = v + 0.5;
      var topY = g + hgt;
      /* heavy limbs reaching out and up from the upper trunk into each crown lobe */
      var nL = 4 + (sd % 3);
      var lobes = [];
      var a0 = hsh(u, v, 69) * 6.283;
      var R = big ? 4.6 : 3.8;
      for (var li = 0; li < nL; li++) {
        var ang = a0 + li * 6.283 / nL + (hsh(u + li, v - li, 70) - 0.5) * 0.9;
        var dist = R * (0.55 + hsh(u - li, v + li, 71) * 0.55);
        var lx = cx0 + Math.cos(ang) * dist, lz = cz0 + Math.sin(ang) * dist;
        var lyy = topY - 1 + Math.round(hsh(u + li, v + li, 72) * 3) - (li % 2);
        var lr = (big ? 2.6 : 2.2) + hsh(u * 2 + li, v, 73) * 1.3;
        lobes.push({ x: lx, y: lyy, z: lz, r: lr, ry: lr * (0.62 + hsh(li, u, 74) * 0.25) });
        /* limb: walk from trunk toward lobe centre, rising */
        var px2 = Math.round(cx0 + Math.cos(ang) * 1.0), pz2 = Math.round(cz0 + Math.sin(ang) * 1.0);
        var steps = Math.max(1, Math.round(dist));
        var sy0 = topY - 3 + (li % 2);
        var lastx = px2, lastz = pz2, lasty = sy0;
        for (var s2 = 1; s2 <= steps; s2++) {
          var tx = Math.round(cx0 + Math.cos(ang) * (1.0 + (dist - 0.5) * s2 / steps));
          var tz = Math.round(cz0 + Math.sin(ang) * (1.0 + (dist - 0.5) * s2 / steps));
          var ty = sy0 + Math.round((lyy - 1 - sy0) * s2 / steps);
          /* connect to previous limb block face-wise */
          if (tx !== lastx) { putT(tx, lasty, lastz, log); }
          if (tz !== lastz) { putT(tx, lasty, tz, log); }
          if (ty > lasty) putT(tx, ty, tz, log);
          putT(tx, ty, tz, log);
          lastx = tx; lastz = tz; lasty = ty;
        }
        /* elbow: a short upward fork on some limbs, visible under the canopy */
        if (li % 2 === 0) putT(lastx, lasty + 1, lastz, log);
      }
      /* central crown lobe on top of the trunk */
      lobes.push({ x: cx0 + (hsh(u, v, 75) - 0.5) * 1.6, y: topY + 2, z: cz0 + (hsh(v, u, 76) - 0.5) * 1.6, r: R * 0.8, ry: 2.4 });
      /* fill lobes with solid leaf blocks, lumpy edges */
      for (var li2 = 0; li2 < lobes.length; li2++) {
        var L = lobes[li2];
        var ex = Math.ceil(L.r + 1);
        for (var dx = -ex; dx <= ex; dx++) for (var dz = -ex; dz <= ex; dz++) for (var dy = -Math.ceil(L.ry) - 1; dy <= Math.ceil(L.ry) + 1; dy++) {
          var bx = Math.round(L.x) + dx, bz = Math.round(L.z) + dz, byy = Math.round(L.y) + dy;
          var ddx = (bx + 0.0 - L.x), ddz = (bz - L.z), ddy = (byy - L.y) / L.ry;
          var dd = Math.sqrt(ddx * ddx + ddz * ddz + ddy * ddy * L.r * L.r) / L.r;
          var lump = vn(bx * 0.45 + li2, bz * 0.45 - dy * 0.5, 23 + li2);
          if (dd > 0.82 + lump * 0.3) continue;
          if (byy < g + 4) continue;
          if (getL(bx, byy, bz)) continue;
          putT(bx, byy, bz, leafCol(bx, bz, byy));
        }
      }
      /* overhanging sub-clusters drooping from the lobe undersides */
      for (var li3 = 0; li3 < nL; li3++) {
        var L3 = lobes[li3];
        var hx = Math.round(L3.x + (L3.x - cx0) * 0.35), hz = Math.round(L3.z + (L3.z - cz0) * 0.35);
        var hy = Math.round(L3.y - L3.ry);
        for (var k3 = 0; k3 < 3; k3++) {
          var yy3 = hy - k3;
          if (yy3 < g + 4) break;
          if (getL(hx, yy3 + 1, hz) || own[hx + ',' + (yy3 + 1) + ',' + hz]) {
            if (!getL(hx, yy3, hz)) putT(hx, yy3, hz, leafCol(hx, hz, yy3));
          }
        }
        if (hsh(hx, hz, 77) < 0.6 && getL(hx, hy - 1, hz) === leaf || getL(hx, hy - 1, hz) === alt) {
          var ox = hx + (hx >= cx0 ? 1 : -1);
          if (!getL(ox, hy - 1, hz)) putT(ox, hy - 1, hz, leaf);
        }
      }
      /* keep the trunk rising into the crown so every lobe is tied to wood */
      for (var y4 = hgt + 1; y4 <= hgt + 3; y4++) { if (!getL(u, g + y4, v)) putT(u, g + y4, v, log); if (!getL(u + 1, g + y4, v) && y4 <= hgt + 2) putT(u + 1, g + y4, v, log); }
    }

    /* connectivity: drop any leaf of this tree that is not face-connected to its trunk */
    var D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    var seen = {}, qq = [];
    for (var ok in own) {
      var p = ok.split(',').map(Number);
      var bb = getL(p[0], p[1], p[2]);
      if (bb === log || (bb && bb !== leaf && bb !== alt && bb !== 240 && bb !== 9 && bb !== 146)) { seen[ok] = 1; qq.push(p); }
    }
    while (qq.length) {
      var c = qq.pop();
      for (var i6 = 0; i6 < 6; i6++) {
        var nx = c[0] + D6[i6][0], ny = c[1] + D6[i6][1], nz = c[2] + D6[i6][2];
        var nk = nx + ',' + ny + ',' + nz;
        if (seen[nk]) continue;
        var nb = getL(nx, ny, nz);
        if (!nb) continue;
        seen[nk] = 1;
        if (own[nk]) qq.push([nx, ny, nz]);
      }
    }
    for (var ok2 in own) {
      if (seen[ok2]) continue;
      var p2 = ok2.split(',').map(Number);
      var b2 = getL(p2[0], p2[1], p2[2]);
      if (b2 === leaf || b2 === alt || b2 === 240 || b2 === 9 || b2 === 146) setL(p2[0], p2[1], p2[2], 0);
    }
    U.trees++;
    return true;
  }

  function lanternPost(u, v) {
    var g = th(u, v);
    if (g === null) return;
    if (getL(u, g + 1, v) || BUILTCOL[key(u, v)]) return;
    setL(u, g + 1, v, hsh(u, v, 2) < 0.5 ? COBBLE : MBRICK);
    setL(u, g + 2, v, YEW);
    setL(u, g + 3, v, YEW);
    setL(u, g + 4, v, LOG);
    setL(u, g + 5, v, GLOW);
    setL(u, g + 6, v, SLATE);
    U.lanterns++;
  }

  function dryWall(pts) {
    var lp = curvePts(pts);
    for (var i = 0; i < lp.length; i++) {
      var u = lp[i][0], v = lp[i][1];
      var g = th(u, v);
      if (g === null) continue;
      var k = KIND[key(u, v)];
      if (k === 'p' || k === 's' || k === 'b') continue;
      if (BUILTCOL[key(u, v)]) continue;
      if (getL(u, g + 1, v)) continue;
      var r = hsh(u, v, 13);
      setL(u, g + 1, v, r < 0.35 ? MBRICK : (r < 0.7 ? COBBLE : STONE));
      if (r > 0.45) setL(u, g + 2, v, r > 0.8 ? MOSS : (r > 0.6 ? COBBLE : LSTONE));
      if (r > 0.9) setL(u, g + 3, v, MOSSB);
    }
  }

  function boulder(u, v, r) {
    var g = th(u, v);
    if (g === null || BUILTCOL[key(u, v)]) return;
    var k = KIND[key(u, v)];
    if (k === 'p' || k === 's' || k === 'b') return;
    for (var dx = -r; dx <= r; dx++) for (var dz = -r; dz <= r; dz++) for (var dy = 1; dy <= r + 1; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + (dy - 1) > r + 1) continue;
      var gg = th(u + dx, v + dz);
      if (gg === null) continue;
      var kk = KIND[key(u + dx, v + dz)];
      if (kk === 'p' || kk === 's' || kk === 'b') continue;
      var yy = gg + dy;
      if (getL(u + dx, yy, v + dz)) continue;
      var q = hsh(u + dx, v + dz + dy, 19);
      setL(u + dx, yy, v + dz, dy === r + 1 && q < 0.5 ? MOSS : (q < 0.3 ? MBRICK : (q < 0.6 ? STONE : COBBLE)));
    }
  }

  function heatherPatch(u, v, r) {
    for (var du = -r; du <= r; du++) for (var dv = -r; dv <= r; dv++) {
      if (du * du + dv * dv > r * r) continue;
      var g = th(u + du, v + dv);
      if (g === null) continue;
      if (KIND[key(u + du, v + dv)] !== 'g') continue;
      if (BUILTCOL[key(u + du, v + dv)]) continue;
      if (getL(u + du, g + 1, v + dv)) continue;
      var q = hsh(u + du, v + dv, 21);
      if (q < 0.35) setL(u + du, g, v + dv, HEATH);
      else if (q < 0.5) setL(u + du, g, v + dv, MOSS);
      if (q > 0.82) setL(u + du, g + 1, v + dv, THISTLE);
      else if (q > 0.68) setL(u + du, g + 1, v + dv, FERN);
    }
  }

  /* retaining walls: where a grassy terrace drops, face the riser with weathered dry stone */
  function retainingKerbs() {
    for (var u = U0 + 1; u < U1; u++) for (var v = V0 + 1; v < V1; v++) {
      var h = th(u, v);
      if (h === null) continue;
      var k = KIND[key(u, v)];
      if (k === 'p' || k === 's' || k === 'b') continue;
      var lower = 0;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var n = 0; n < 4; n++) { var hn = th(u + nb[n][0], v + nb[n][1]); if (hn !== null && hn < h) lower = h - hn; }
      if (!lower) continue;
      var r = hsh(u, v, 17);
      if (r < 0.62) setL(u, h, v, r < 0.25 ? MBRICK : (r < 0.45 ? COBBLE : MOSSB));
      /* exposed riser face */
      for (var n2 = 0; n2 < 4; n2++) {
        var nu = u + nb[n2][0], nv = v + nb[n2][1], hn2 = th(nu, nv);
        if (hn2 === null || hn2 >= h) continue;
        for (var y = hn2 + 1; y < h; y++) setL(nu, y, nv, hsh(nu, y, 18) < 0.4 ? MBRICK : COBBLE);
      }
    }
  }

  /* grand curving stepped stone staircase from the village up to the keep terrace */
  var STAIR = { pts: null, foot: null };
  function keepStairs(base) {
    var ctrl = [[-5, 5], [-10, 9], [-15, 8], [-19, 4], [-22, -1], [-26, -4], [-29, -5]];
    var pts = curvePts(ctrl);
    STAIR.pts = pts;
    STAIR.foot = pts[0];
    var n = pts.length;
    var rise = base - FY;
    /* heights: start at FY, climb to base, with occasional flat landings */
    var hs = [];
    var h = FY;
    var climbsLeft = rise;
    var stepsAvail = n - 1;
    for (var i = 0; i < n; i++) {
      hs.push(h);
      if (i === n - 1) break;
      var remainingSteps = stepsAvail - i;
      var landing = (i > 2 && i % 7 === 6 && remainingSteps > climbsLeft + 1);
      if (climbsLeft > 0 && !landing) { h++; climbsLeft--; }
    }
    /* if not fully climbed, distribute remaining */
    if (hs[n - 1] < base) {
      var deficit = base - hs[n - 1];
      for (var j = n - 1; j >= 0 && deficit > 0; j--) {
        /* raise tail */
      }
    }
    var half = 3;
    for (var i2 = 0; i2 < n; i2++) {
      var cu = pts[i2][0], cv = pts[i2][1];
      var hh = Math.min(base, hs[i2] + (base - hs[n - 1] > 0 ? Math.round((base - hs[n - 1]) * i2 / (n - 1)) : 0));
      /* direction perpendicular */
      var p0 = pts[Math.max(0, i2 - 1)], p1 = pts[Math.min(n - 1, i2 + 1)];
      var du = p1[0] - p0[0], dv = p1[1] - p0[1];
      var len = Math.hypot(du, dv) || 1;
      var pu = -dv / len, pv = du / len;
      for (var w = -half - 1; w <= half + 1; w++) {
        var u = Math.round(cu + pu * w), v = Math.round(cv + pv * w);
        if (th(u, v) === null) continue;
        if (Math.abs(w) <= half) {
          TH[key(u, v)] = hh; PROT[key(u, v)] = 1; KIND[key(u, v)] = 's';
          for (var y = hh - 8; y < hh; y++) { var bb = getL(u, y, v); if (!bb || bb === WATER) setL(u, y, v, y < hh - 2 ? STONE : COBBLE); }
          var r = hsh(u, v, 15);
          setL(u, hh, v, Math.abs(w) === half ? MBRICK : (r < 0.2 ? SBRICK : r < 0.3 ? MBRICK : COBBLE));
          for (var ya = hh + 1; ya <= hh + 6; ya++) if (getL(u, ya, v)) setL(u, ya, v, 0);
        }
      }
      /* parapets */
      if (i2 % 1 === 0) {
        for (var sw = -half - 1; sw <= half + 1; sw += 2 * (half + 1)) {
          var u2 = Math.round(cu + pu * sw), v2 = Math.round(cv + pv * sw);
          if (th(u2, v2) === null) continue;
          PROT[key(u2, v2)] = 1;
          var ground = th(u2, v2);
          var top = hh + 1;
          for (var wy = Math.min(ground, hh) - 3; wy <= top; wy++) {
            if (wy <= ground && wy < hh - 0) { var wb = getL(u2, wy, v2); if (wb && wb !== WATER && wy < ground) continue; }
            setL(u2, wy, v2, wy === top ? LSTONE : masonry(u2, v2, wy, false));
          }
          if (i2 % 6 === 3) {
            setL(u2, top + 1, v2, YEW);
            setL(u2, top + 2, v2, GLOW);
            setL(u2, top + 3, v2, SLATE);
            U.lanterns++;
          }
          /* buttress outward */
          if (i2 % 5 === 0) {
            var u3 = Math.round(cu + pu * (sw + (sw > 0 ? 1 : -1))), v3 = Math.round(cv + pv * (sw + (sw > 0 ? 1 : -1)));
            var g3 = th(u3, v3);
            if (g3 !== null) for (var by = g3; by <= hh; by++) setL(u3, by, v3, by === hh ? LSTONE : MBRICK);
          }
        }
      }
    }
    /* blend terrain beside the stair so sides step down by 1 */
    for (var pass = 0; pass < 6; pass++) {
      for (var u4 = U0 + 1; u4 < U1; u4++) for (var v4 = V0 + 1; v4 < V1; v4++) {
        if (PROT[key(u4, v4)]) continue;
        var h4 = th(u4, v4);
        if (h4 === null) continue;
        var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        var nh = h4;
        for (var q = 0; q < 4; q++) {
          var hn = th(u4 + nb[q][0], v4 + nb[q][1]);
          if (hn === null) continue;
          if (nh > hn + 1) nh = hn + 1;
        }
        if (nh !== h4) setColumn(u4, v4, nh);
      }
    }
    return pts;
  }

  /* ---------------- orchestration ---------------- */
  var POINTS = {};
  var JOB = null;
  var SLICE_BUDGET_MS = 12;

  function initPlanJob() {
    var t0 = performance.now();
    sync(); palette(); loadCastles(); wrapEarth();
    var sp = findSpawn();
    if (!sp) { U.waiting = 1; return null; }
    SX = sp[0]; SZ = sp[1];
    FY = groundTop(SX, SZ);
    if (!FY) return null;
    U.spawn = [SX, FY, SZ];
    U.groundY = FY;
    U.mapMode = discOn() ? 'disc' : 'fallback';
    NAT = {}; BUILTCOL = {};
    U.cottages = 0; U.trees = 0; U.lanterns = 0; U.changed = 0; U.slices = 0;
    initStageBuf(SX, SZ);
    return {
      t0: t0, stage: 0, doors: [], man: null, keepBaseY: FY, kp: null, stairPts: null,
      queue: null, qIdx: 0
    };
  }

  function runPlanStep(job) {
    if (job.stage === 0) {
      buildTerrainPlan();
      layPaths();
      gradePaths();
      relaxGround();
      for (var u = -11; u <= 11; u++) for (var v = -11; v <= 11; v++) if (inClearing(u, v)) TH[key(u, v)] = FY;
      job.stage = 1;
      return;
    }
    if (job.stage === 1) {
      stampTerrain();
      paveSquare();
      job.stage = 2;
      return;
    }
    if (job.stage === 2) {
      var half = Math.ceil(COTS.length / 2);
      for (var ci = 0; ci < half; ci++) {
        var c = COTS[ci];
        var base = th(c[0], c[1]);
        if (base === null) base = FY;
        var cd = cottage(c[0], c[1], c[2], c[3], c[4], base, { sand: ci % 3 === 1, chimBack: ci % 2 === 0 });
        if (ci !== 5 && ci !== 8) {
          var wd = crossWing(c[0], c[1], c[2], c[3], c[4], base, (ci % 2) ? -1 : 1, {});
          cd.door = wd;
        }
        job.doors.push(cd);
      }
      job.stage = 3;
      return;
    }
    if (job.stage === 3) {
      var half2 = Math.ceil(COTS.length / 2);
      for (var ci2 = half2; ci2 < COTS.length; ci2++) {
        var c2 = COTS[ci2];
        var base2 = th(c2[0], c2[1]);
        if (base2 === null) base2 = FY;
        var cd2 = cottage(c2[0], c2[1], c2[2], c2[3], c2[4], base2, { sand: ci2 % 3 === 1, chimBack: ci2 % 2 === 0 });
        if (ci2 !== 5 && ci2 !== 8) {
          var wd2 = crossWing(c2[0], c2[1], c2[2], c2[3], c2[4], base2, (ci2 % 2) ? -1 : 1, {});
          cd2.door = wd2;
        }
        job.doors.push(cd2);
      }
      var mb = th(MANOR[0], MANOR[1]); if (mb === null) mb = FY;
      job.man = manor(MANOR[0], MANOR[1], MANOR[2], mb);
      job.stage = 4;
      return;
    }
    if (job.stage === 4) {
      job.keepBaseY = keepBase();
      job.kp = keepComplex(KEEP.cu, KEEP.cv, KEEP.dir, job.keepBaseY);
      job.stairPts = keepStairs(job.keepBaseY);
      job.stage = 5;
      return;
    }
    if (job.stage === 5) {
      var doors = job.doors, man = job.man;
      connectDoors(doors.concat([man]));
      for (var ri = 0; ri < COTS.length; ri++) if (doors[ri]) doorRamp(doors[ri].door, COTS[ri][2]);
      doorRamp(man.door, MANOR[2]);
      retainingKerbs();
      buildWell();
      for (var k in PROT) BUILTCOL[k] = 1;
      dryWall([[10, -14], [16, -16], [24, -15], [28, -18]]);
      dryWall([[24, 14], [30, 17], [36, 16], [42, 19]]);
      dryWall([[-8, 22], [-12, 26], [-10, 32], [-14, 37]]);
      dryWall([[44, -8], [48, -12], [47, -18], [52, -22]]);
      dryWall([[8, 34], [14, 38], [20, 36], [26, 39]]);
      dryWall([[-26, -14], [-30, -20], [-28, -26], [-33, -30]]);
      dryWall([[56, 4], [60, 0], [58, -8], [63, -12]]);
      dryWall([[-4, -20], [-8, -26], [-6, -32]]);
      var lamps = [[8, 6], [7, -6], [-7, 6], [-6, -7], [14, 8], [20, -3], [27, 9], [30, -12],
        [12, 20], [6, 27], [10, -30], [22, -36], [40, 20], [48, 24], [46, -26], [56, 12],
        [-12, 12], [-20, 26], [-24, -8], [36, 38], [-2, 40], [60, -20], [16, -8], [34, 0]];
      for (var li = 0; li < lamps.length; li++) lanternPost(lamps[li][0], lamps[li][1]);
      job.stage = 6;
      return;
    }
    if (job.stage === 6) {
      var trees = [
        [-6, -22, 10, 0], [-10, -27, 12, 1], [-4, -30, 9, 0],
        [24, -46, 11, 0], [30, -50, 13, 1], [20, -52, 12, 1],
        [46, -46, 10, 0], [52, -50, 13, 1],
        [60, -40, 12, 1], [64, -28, 10, 0], [62, 8, 11, 0], [66, 28, 12, 1],
        [50, 40, 10, 0], [44, 50, 13, 1], [30, 52, 11, 0],
        [12, 46, 12, 1], [4, 50, 10, 0], [-8, 46, 11, 0],
        [-22, 44, 13, 1], [-34, 46, 12, 1], [-30, 28, 10, 0],
        [-44, 30, 12, 1], [-52, 20, 11, 0], [-54, 4, 13, 1], [-52, -14, 12, 1],
        [-46, -30, 11, 0], [-40, -44, 13, 1], [-28, -48, 12, 1], [-16, -50, 10, 0],
        [26, 30, 9, 0], [-14, 8, 10, 0], [46, 4, 9, 0], [-36, -20, 12, 1],
        [58, 44, 11, 0], [-56, -36, 12, 1], [8, -52, 11, 1], [38, -6, 8, 0],
        [-44, 44, 11, 0], [64, -6, 12, 1], [34, -52, 10, 0], [-58, 34, 11, 0], [20, 54, 12, 1], [-34, -54, 10, 0]
      ];
      for (var ti = 0; ti < trees.length; ti++) oak(trees[ti][0], trees[ti][1], trees[ti][2], trees[ti][3]);
      var rocks = [[-16, -2, 2], [22, 12, 1], [-8, 16, 2], [50, -14, 2], [28, -28, 1], [-30, 6, 2], [12, -16, 1], [58, -2, 2], [-20, 36, 1], [36, 46, 2]];
      for (var ri2 = 0; ri2 < rocks.length; ri2++) boulder(rocks[ri2][0], rocks[ri2][1], rocks[ri2][2]);
      heatherPatch(-24, -36, 3); heatherPatch(-30, 38, 3); heatherPatch(16, -30, 3); heatherPatch(20, 34, 3);
      heatherPatch(54, -44, 3); heatherPatch(-44, -8, 3); heatherPatch(40, 34, 2); heatherPatch(-12, 52, 3);
      heatherPatch(64, 18, 2); heatherPatch(-50, 40, 3);
      job.stage = 7;
      return;
    }
    if (job.stage === 7) {
      grandFrontStair(job.keepBaseY);
      repairPits();
      job.stage = 8;
      return;
    }
    if (job.stage === 8) {
      var doors2 = job.doors, man2 = job.man, kp = job.kp, stairPts = job.stairPts;
      var access = [];
      for (var ai = 0; ai < doors2.length; ai++) access.push(doors2[ai].door);
      access.push(man2.door, kp.gate, STAIR.foot, kp.inside, man2.inside, doors2[0].inside);
      ensureAccess(access);
      fixFloating();
      /* reopen spawn clearance */
      for (var su = -3; su <= 3; su++) for (var sv = -3; sv <= 3; sv++) {
        setL(su, FY, sv, getL(su, FY, sv) || COBBLE);
        for (var sy = FY + 1; sy <= FY + 5; sy++) if (getL(su, sy, sv)) setL(su, sy, sv, 0);
      }
      setL(0, FY, 0, SBRICK);

      POINTS = {
        spawn_square: [0, 0],
        overlook: [-16, 10],
        keep_gate: kp.gate,
        keep_hall: kp.inside,
        keep_top: [KEEP.cu, KEEP.cv],
        manor: man2.door,
        manor_inside: man2.inside,
        grand_stairs_foot: stairPts[0],
        cottage_0_inside: doors2[0].inside
      };
      for (var di = 0; di < doors2.length; di++) {
        POINTS['cottage_' + di] = doors2[di].door;
        POINTS['cottage_' + di + '_inside'] = doors2[di].inside;
      }
      U.points = POINTS;
      U.keepTopY = kp.top;

      /* bucket staged writes into 4 distance rings from spawn (O(N), spawn square commits first) */
      var r0 = [], r1 = [], r2 = [], r3 = [];
      STAGE_KEYS.forEach(function (v, k) {
        var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
        var d = Math.max(Math.abs(x - SX), Math.abs(z - SZ));
        var item = [x, y, z, k, v];
        if (d <= 26) r0.push(item);
        else if (d <= 52) r1.push(item);
        else if (d <= 78) r2.push(item);
        else r3.push(item);
      });
      job.queue = r0.concat(r1, r2, r3);
      job.qIdx = 0;
      STAGE_BUF = null;
      STAGE_KEYS = null;
      BASE_BUF = null;
      initOverBuf(SX, SZ);
      job.stage = 9;
    }
  }

  function commitSlice(job, syncMode) {
    var q = job.queue, len = q.length;
    var c16 = new Set();
    if (!job.c324) job.c324 = new Set();
    var tS = performance.now();
    var n = 0;
    while (job.qIdx < len) {
      var it = q[job.qIdx++];
      commitBlock(it[0], it[1], it[2], it[3], it[4], c16, job.c324);
      n++;
      if (!syncMode && (n & 255) === 0 && (performance.now() - tS) >= SLICE_BUDGET_MS) break;
    }
    flushStoredChunks(c16);
    U.slices = (U.slices || 0) + 1;
    if (job.qIdx >= len) {
      if (job.c324.size) {
        job.c324.forEach(function (ck) { ALL_C324.add(ck); });
        activateOverLayer();
        flushC324Chunks(job.c324, syncMode);
      }
      finishBuild(job);
      return true;
    }
    return false;
  }

  function finishBuild(job) {
    U.built = 1;
    U.building = 0;
    U.runs++;
    U.ms = Math.round(performance.now() - job.t0);
    var top = 0;
    ORIG.forEach(function (_rec, k) { var y = +k.split(',')[1]; if (y > top) top = y; });
    U.topY = top;
    U.blockCount = ORIG.size;
    JOB = null;
    if (sliceTimer) { try { WIN.clearTimeout(sliceTimer); } catch (_) {} sliceTimer = 0; }
    if (!useFearthPath()) {
      try { var e = WIN.__c320; if (e) e.dirty = 1; } catch (_) {}
    }
  }

  function pumpBuildAsync() {
    sliceTimer = 0;
    if (!JOB || U.liveDisabled || isOff()) { cancelBuildJob(); JOB = null; return; }
    try {
      if (JOB.stage < 9) {
        var tP = performance.now();
        while (JOB && JOB.stage < 9) {
          runPlanStep(JOB);
          if ((performance.now() - tP) >= SLICE_BUDGET_MS) break;
        }
        U.slices = (U.slices || 0) + 1;
        sliceTimer = WIN.setTimeout(pumpBuildAsync, 4);
      } else {
        var done = commitSlice(JOB, false);
        if (!done) sliceTimer = WIN.setTimeout(pumpBuildAsync, 4);
      }
    } catch (e) {
      ERR('slice', e);
      cancelBuildJob();
      JOB = null;
    }
  }

  function build(syncMode) {
    if (U.built) return true;
    if (U.building && JOB) {
      if (syncMode) {
        if (sliceTimer) { try { WIN.clearTimeout(sliceTimer); } catch (_) {} sliceTimer = 0; }
        while (JOB && JOB.stage < 9) runPlanStep(JOB);
        if (JOB) commitSlice(JOB, true);
        return !!U.built;
      }
      return true;
    }
    var job = initPlanJob();
    if (!job) return false;
    JOB = job;
    U.building = 1;
    if (syncMode) {
      while (JOB && JOB.stage < 9) runPlanStep(JOB);
      if (JOB) commitSlice(JOB, true);
      return !!U.built;
    }
    sliceTimer = WIN.setTimeout(pumpBuildAsync, 0);
    return true;
  }

  /* carve a short cobbled spur from each doorway to the nearest lane, stepping by at most 1 */
  function connectDoors(list) {
    for (var i = 0; i < list.length; i++) {
      var d = list[i].door;
      /* find nearest path cell */
      var best = null, bd = 1e9;
      for (var u = d[0] - 22; u <= d[0] + 22; u++) for (var v = d[1] - 22; v <= d[1] + 22; v++) {
        var k = KIND[key(u, v)];
        if (k !== 'p' && k !== 's') continue;
        if (PROT[key(u, v)] && k === 'b') continue;
        var dd = Math.abs(u - d[0]) + Math.abs(v - d[1]);
        if (dd < bd) { bd = dd; best = [u, v]; }
      }
      if (!best) continue;
      var pts = linePts([d, [best[0], d[1]], best]);
      var hprev = th(d[0], d[1]);
      for (var p = 0; p < pts.length; p++) {
        var pu = pts[p][0], pv = pts[p][1];
        if (th(pu, pv) === null) continue;
        if (KIND[key(pu, pv)] === 'b' && !(pu === d[0] && pv === d[1])) continue;
        var h = th(pu, pv);
        if (hprev !== null) {
          if (h > hprev + 1) h = hprev + 1;
          if (h < hprev - 1) h = hprev - 1;
        }
        for (var du = -1; du <= 1; du++) for (var dv = -1; dv <= 1; dv++) {
          var uu = pu + du, vv = pv + dv;
          if (th(uu, vv) === null) continue;
          if (KIND[key(uu, vv)] === 'b') continue;
          if (PROT[key(uu, vv)]) continue;
          setColumn(uu, vv, h);
          KIND[key(uu, vv)] = (du === 0 && dv === 0) ? 'p' : (KIND[key(uu, vv)] === 'g' ? 'k' : KIND[key(uu, vv)]);
          setL(uu, h, vv, groundBlock(uu, vv));
          for (var y = h + 1; y <= h + 4; y++) if (getL(uu, y, vv)) setL(uu, y, vv, 0);
        }
        hprev = h;
      }
    }
  }


  /* stepped cobble ramp leading straight out of each doorway until it meets the surrounding ground level */
  function doorRamp(d, dir) {
    var out = dir === 2 ? [0, -1] : dir === 3 ? [0, 1] : dir === 0 ? [-1, 0] : [1, 0];
    var side = [out[1], out[0]];
    var h = th(d[0], d[1]);
    if (h === null) return;
    for (var s = 1; s <= 16; s++) {
      var u = d[0] + out[0] * s, v = d[1] + out[1] * s;
      if (th(u, v) === null) return;
      if (KIND[key(u, v)] === 'b') {
        var hb = th(u, v);
        if (hb !== null && Math.abs(hb - h) <= 1) { h = hb; continue; }
        /* blocked by another building: stop */
        return;
      }
      var around = th(u + out[0], v + out[1]);
      var target = th(u, v);
      var nh = h;
      if (nh > target + 1) nh = nh - 1;
      if (nh < target - 1) nh = nh + 1;
      var matched = Math.abs(nh - target) <= 0 && s > 1;
      for (var w = -1; w <= 1; w++) {
        var uu = u + side[0] * w, vv = v + side[1] * w;
        if (th(uu, vv) === null || KIND[key(uu, vv)] === 'b' || PROT[key(uu, vv)]) continue;
        var hw = w === 0 ? nh : nh;
        setColumn(uu, vv, hw);
        KIND[key(uu, vv)] = w === 0 ? 'p' : 'k';
        setL(uu, hw, vv, groundBlock(uu, vv));
        for (var y = hw + 1; y <= hw + 4; y++) if (getL(uu, y, vv)) setL(uu, y, vv, 0);
      }
      h = nh;
      if (matched) return;
    }
  }


  /* ---------- final ground pass: surface heights, pit repair, guaranteed stepped access ---------- */
  var PLANTLIKE = {};
  function soft(b) { return !b || b === WATER || PLANTB[b] || b === 52; }
  function surfY(u, v) {
    var x = wx(u, v), z = wz(u, v);
    for (var y = Math.min(H - 2, 88); y >= 1; y--) {
      var b = getv(x, y, z);
      if (soft(b)) continue;
      return y;
    }
    return 0;
  }
  function isTreeish(b) { return !!TREEB[b]; }
  function standable(u, v) {
    var x = wx(u, v), z = wz(u, v);
    var y = surfY(u, v);
    if (!y) return null;
    var top = getv(x, y, z);
    if (isTreeish(top)) return null;
    if (!soft(getv(x, y + 1, z)) || !soft(getv(x, y + 2, z))) return null;
    return y + 1;
  }
  function repairPits() {
    /* surfY memo for this pass; a write to a column drops that column's entry */
    var PW = U1 - U0 + 1, SC = new Int16Array(PW * (V1 - V0 + 1)).fill(-1);
    var surfC = function (u, v) {
      var i = (v - V0) * PW + (u - U0), s = SC[i];
      if (s < 0) s = SC[i] = surfY(u, v);
      return s;
    };
    var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var pass = 0; pass < 3; pass++) {
      for (var u = U0 + 1; u < U1; u++) for (var v = V0 + 1; v < V1; v++) {
        var k = KIND[key(u, v)];
        if (k === 'b') continue;
        var y = surfC(u, v);
        if (!y) continue;
        var top = getL(u, y, v);
        if (isTreeish(top)) continue;
        var lowerThanAll = true, minN = 999;
        for (var n = 0; n < 4; n++) {
          var ny = surfC(u + nb[n][0], v + nb[n][1]);
          if (ny < y + 2) lowerThanAll = false;
          if (ny < minN) minN = ny;
        }
        if (!lowerThanAll || minN > 80) continue;
        var nh = minN - 1;
        for (var yy = y + 1; yy <= nh; yy++) setL(u, yy, v, yy === nh ? (k === 'p' || k === 's' ? COBBLE : GRASS) : DIRT);
        TH[key(u, v)] = nh;
        SC[(v - V0) * PW + (u - U0)] = -1;
      }
    }
  }
  /* Flood fill of standable cells from spawn. Dense per-cell state; `order` keeps discovery order. */
  var RW = U1 - U0 + 1, RD = V1 - V0 + 1, RH = 96;
  var REACH_ST = null, REACH_VER = -1, REACH_LAST = null;
  function reachIdx(u, y, v0) { return ((u - U0) * RD + (v0 - V0)) * RH + y; }
  function reachFromSpawn() {
    /* the staged plan has not changed since the last fill: same answer */
    if (STAGE_BUF && REACH_LAST && REACH_VER === U.changed) return REACH_LAST;
    if (!REACH_ST) { RH = Math.max(96, H + 4); REACH_ST = new Uint8Array(RW * RD * RH); }
    var seen = { st: REACH_ST, order: [] };
    var st = seen.st; st.fill(0);
    REACH_LAST = seen; REACH_VER = U.changed;
    var s0 = standable(0, 0);
    if (s0 === null) return seen;
    st[reachIdx(0, s0, 0)] = 2; seen.order.push(reachIdx(0, s0, 0));
    var q = [0, s0, 0];
    var du4 = [1, -1, 0, 0], dv4 = [0, 0, 1, -1];
    while (q.length) {
      var cv = q.pop(), cy = q.pop(), cu = q.pop();
      for (var n = 0; n < 4; n++) {
        var nu = cu + du4[n], nv = cv + dv4[n];
        if (nu < U0 || nu > U1 || nv < V0 || nv > V1) continue;
        var x = wx(nu, nv), z = wz(nu, nv);
        for (var dy = -1; dy <= 1; dy++) {
          var ny = cy + dy;
          if (ny < 1 || ny >= RH) continue;
          var kk = reachIdx(nu, ny, nv);
          var sv = st[kk];
          if (sv) continue;
          var under = getv(x, ny - 1, z);
          if (soft(under) || isTreeish(under) || !soft(getv(x, ny, z)) || !soft(getv(x, ny + 1, z))) { st[kk] = 1; continue; }
          if (dy === 1 && !soft(getv(wx(cu, cv), cy + 2, wz(cu, cv)))) continue;
          st[kk] = 2; seen.order.push(kk); q.push(nu, ny, nv);
        }
      }
    }
    return seen;
  }
  function reachHas(seen, u, y, v0) {
    if (u < U0 || u > U1 || v0 < V0 || v0 > V1 || y < 0 || y >= RH) return false;
    return seen.st[reachIdx(u, y, v0)] === 2;
  }
  function reachCell(k) {
    var y = k % RH, t = (k - y) / RH, vv = t % RD, uu = (t - vv) / RD;
    return [uu + U0, y, vv + V0];
  }
  function reachedNear(seen, u, v0, rad) {
    for (var du = -rad; du <= rad; du++) for (var dv = -rad; dv <= rad; dv++) {
      var st = standable(u + du, v0 + dv);
      if (st !== null && reachHas(seen, u + du, st, v0 + dv)) return true;
      for (var yy = 1; yy < 88; yy++) if (reachHas(seen, u + du, yy, v0 + dv)) return true;
    }
    return false;
  }
  /* carve one stepped link from target d out to reached cell best (3-wide, sides only where they differ by >1) */
  function carveAccessLink(d, best) {
    var startY = standable(d[0], d[1]);
    if (startY === null) startY = surfY(d[0], d[1]) + 1;
    var pts = linePts([[d[0], d[1]], [best[0], d[1]], [best[0], best[2]]]);
    var h = startY - 1;
    var goal = best[1] - 1;
    for (var i = 1; i < pts.length; i++) {
      var u = pts[i][0], v = pts[i][1];
      var left = pts.length - 1 - i;
      var nat = surfY(u, v);
      var nh = h;
      /* move toward goal height gradually, but never leave a >1 step */
      var want = nat;
      if (i === pts.length - 1) want = goal;
      if (Math.abs(goal - h) > left) want = goal;
      if (nh < want) nh++;
      else if (nh > want) nh--;
      if (nh > goal && left <= nh - goal) nh = Math.max(goal, nh - 1);
      if (nh < goal && left <= goal - nh) nh = Math.min(goal, nh + 1);
      for (var du = -1; du <= 1; du++) for (var dv = -1; dv <= 1; dv++) {
        var uu = u + du, vv = v + dv;
        if (th(uu, vv) === null) continue;
        if (KIND[key(uu, vv)] === 'b') continue;
        var sy = surfY(uu, vv);
        if (isTreeish(getL(uu, sy, vv))) continue;
        var hh = nh;
        if (du !== 0 || dv !== 0) { if (Math.abs(sy - nh) <= 1) continue; }
        for (var y = sy + 1; y <= hh; y++) setL(uu, y, vv, y === hh ? COBBLE : DIRT);
        for (var y2 = hh + 1; y2 <= hh + 4; y2++) { var b2 = getL(uu, y2, vv); if (b2) setL(uu, y2, vv, 0); }
        if (sy > hh) for (var y3 = sy; y3 > hh; y3--) setL(uu, y3, vv, 0);
        setL(uu, hh, vv, (du === 0 && dv === 0) ? COBBLE : (hsh(uu, vv, 5) < 0.5 ? MBRICK : COBBLE));
        TH[key(uu, vv)] = hh;
      }
      h = nh;
    }
  }
  function ensureAccess(targets) {
    for (var t = 0; t < targets.length; t++) {
      var seen = reachFromSpawn();
      var d = targets[t];
      if (reachedNear(seen, d[0], d[1], 1)) continue;
      /* reached columns near the target, nearest first (one entry per column) */
      var colBest = {}, order = [];
      var ord = seen.order.map(reachCell);
      for (var oi = 0; oi < ord.length; oi++) {
        var p = ord[oi], pu = p[0], py = p[1], pv = p[2];
        var dd = Math.abs(pu - d[0]) + Math.abs(pv - d[1]);
        var ck = pu + ',' + pv;
        if (!colBest[ck]) { colBest[ck] = [dd, pu, py, pv]; order.push(ck); }
      }
      var cands = order.map(function (ck) { return colBest[ck]; });
      cands.sort(function (a, b) { return a[0] - b[0]; });
      if (!cands.length) continue;
      /* first try keeps the original choice: the first reached cell at the minimum distance */
      var best0 = null, bd = 1e9;
      for (var oj = 0; oj < ord.length; oj++) {
        var p2 = ord[oj], dd2 = Math.abs(p2[0] - d[0]) + Math.abs(p2[2] - d[1]);
        if (dd2 < bd) { bd = dd2; best0 = [p2[0], p2[1], p2[2]]; }
      }
      carveAccessLink(d, best0);
      U.accessFixed = (U.accessFixed || 0) + 1;
      /* if that link could not be carved (e.g. it ran across protected building pad), try other nearby reached columns */
      var tries = 0;
      for (var ci = 0; ci < cands.length && tries < 14; ci++) {
        if (reachedNear(reachFromSpawn(), d[0], d[1], 1)) break;
        var cb = cands[ci];
        if (cb[0] > bd + 6) break;
        if (cb[1] === best0[0] && cb[3] === best0[2]) continue;
        tries++;
        carveAccessLink(d, [cb[1], cb[2], cb[3]]);
        U.accessFixed++;
      }
    }
    REACH_LAST = null; REACH_ST = null; REACH_VER = -1;
  }

  /* broad grand staircase straight down the keep front, filling the trench between terrace and hillside */
  function grandFrontStair(base) {
    var fo = rot(KEEP.dir, 0, KB.B0 - 6);
    var fu = KEEP.cu + fo[0], fv = KEEP.cv + fo[1];
    /* outward direction from keep front */
    var od = rot(KEEP.dir, 0, -1), id = rot(KEEP.dir, 0, 0);
    var ou = od[0] - id[0], ov = od[1] - id[1];
    var su = -ov, sv = ou; /* sideways */
    var rise = base - FY;
    var half = 4;
    for (var i = 0; i <= rise + 8; i++) {
      var h = base - i;
      if (h < FY) h = FY;
      for (var w = -half - 2; w <= half + 2; w++) {
        var u = fu + ou * i + su * w, v = fv + ov * i + sv * w;
        if (th(u, v) === null) continue;
        if (KIND[key(u, v)] === 'b' && i > 0) continue;
        var sy = surfY(u, v);
        if (isTreeish(getL(u, sy, v))) { for (var yt = sy; yt > h; yt--) if (isTreeish(getL(u, yt, v))) setL(u, yt, v, 0); }
        if (Math.abs(w) <= half) {
          for (var y = sy + 1; y <= h; y++) setL(u, y, v, y < h - 1 ? STONE : COBBLE);
          if (sy > h) for (var y2 = sy; y2 > h; y2--) setL(u, y2, v, 0);
          var r = hsh(u, v, 15);
          setL(u, h, v, Math.abs(w) === half ? MBRICK : (i % 4 === 0 ? SBRICK : (r < 0.18 ? MBRICK : COBBLE)));
          for (var ya = h + 1; ya <= h + 7; ya++) { var bb = getL(u, ya, v); if (bb) setL(u, ya, v, 0); }
          TH[key(u, v)] = h; KIND[key(u, v)] = 's';
        } else {
          /* stepped cheek walls flanking the stair, footed to the ground */
          var wh = h + 1;
          if (sy > wh + 1) continue;
          for (var y3 = Math.min(sy, h) - 2; y3 <= wh; y3++) if (y3 >= 1) setL(u, y3, v, y3 === wh ? LSTONE : masonry(u, v, y3, false));
          for (var y4 = wh + 1; y4 <= wh + 6; y4++) if (getL(u, y4, v)) setL(u, y4, v, 0);
          if (i % 5 === 2 && Math.abs(w) === half + 1) {
            setL(u, wh + 1, v, YEW); setL(u, wh + 2, v, GLOW); setL(u, wh + 3, v, SLATE);
            U.lanterns++;
          }
        }
      }
      if (h === FY && i > rise) break;
    }
    /* blend the ground beside the cheek walls so no trench remains */
    for (var pass = 0; pass < 4; pass++) {
      for (var i2 = -1; i2 <= rise + 9; i2++) for (var w2 = -half - 8; w2 <= half + 8; w2++) {
        if (Math.abs(w2) <= half + 2) continue;
        var u2 = fu + ou * i2 + su * w2, v2 = fv + ov * i2 + sv * w2;
        if (th(u2, v2) === null || KIND[key(u2, v2)] === 'b') continue;
        var s2 = surfY(u2, v2);
        if (isTreeish(getL(u2, s2, v2))) continue;
        var nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        var mn = 999;
        for (var n = 0; n < 4; n++) { var ns = surfY(u2 + nbs[n][0], v2 + nbs[n][1]); if (ns < mn) mn = ns; }
        if (s2 < mn - 1) {
          var nh = mn - 1;
          for (var y5 = s2 + 1; y5 <= nh; y5++) setL(u2, y5, v2, y5 === nh ? GRASS : DIRT);
          TH[key(u2, v2)] = nh;
        }
      }
    }
  }

  /* remove blocks that are not face-connected to the ground */
  function fixFloating() {
    function solidAt(x, y, z) {
      var b = getv(x, y, z);
      return !!b && b !== WATER && !PLANTB[b];
    }
    var minY = FY - 12;
    /* dense grid over the fill region: 0 unknown, 1 not solid, 2 solid and connected to the ground */
    var fx0 = SX + U0 - 3, fz0 = SZ + V0 - 3, FW = U1 - U0 + 7, FD = V1 - V0 + 7, FH = Math.max(90, minY + 2);
    var G = new Uint8Array(FW * FD * FH);
    var Q = new Int32Array(FW * FD * FH), qn = 0;
    for (var u = U0 - 2; u <= U1 + 2; u++) for (var v0 = V0 - 2; v0 <= V1 + 2; v0++) {
      var x = wx(u, v0), z = wz(u, v0), o = ((x - fx0) * FD + (z - fz0)) * FH;
      /* Every solid cell at or below minY inside this rectangle is ground. Only the shell (the minY
         layer and the outer faces) can touch unknown cells, so the interior is sealed unread. */
      var y0s = (minY >= 1 && minY <= 87 && u > U0 - 2 && u < U1 + 2 && v0 > V0 - 2 && v0 < V1 + 2) ? minY : 1;
      if (y0s > 1) G.fill(3, o + 1, o + y0s);
      for (var y = y0s; y <= minY; y++) {
        if (solidAt(x, y, z)) { G[o + y] = 2; Q[qn++] = o + y; } else G[o + y] = 1;
      }
    }
    var DX = [1, -1, 0, 0, 0, 0], DY = [0, 0, 1, -1, 0, 0], DZ = [0, 0, 0, 0, 1, -1];
    while (qn) {
      var c = Q[--qn], cy = c % FH, ct = (c - cy) / FH, cz = ct % FD, cx = (ct - cz) / FD;
      for (var i = 0; i < 6; i++) {
        var gx = cx + DX[i], gy = cy + DY[i], gz = cz + DZ[i];
        if (gy < 1 || gy > 88 || gx < 0 || gx >= FW || gz < 0 || gz >= FD) continue;
        var nk = (gx * FD + gz) * FH + gy;
        if (G[nk]) continue;
        if (!solidAt(fx0 + gx, gy, fz0 + gz)) { G[nk] = 1; continue; }
        G[nk] = 2; Q[qn++] = nk;
      }
    }
    var removed = 0;
    for (var u2 = U0 - 3; u2 <= U1 + 3; u2++) for (var v2 = V0 - 3; v2 <= V1 + 3; v2++) {
      var x2 = wx(u2, v2), z2 = wz(u2, v2), o2 = ((x2 - fx0) * FD + (z2 - fz0)) * FH;
      for (var y2 = minY + 1; y2 <= 88; y2++) {
        /* the fill already classified this cell; the writes below only touch lower cells of this column */
        var gk = y2 >= 1 ? G[o2 + y2] : 0;
        if (gk === 2 || gk === 1) continue;
        if (!solidAt(x2, y2, z2)) continue;
        if ((u2 < U0 || u2 > U1 || v2 < V0 || v2 > V1) && !TREEB[getv(x2, y2, z2)]) continue;
        /* try to drop support below */
        var supported = false;
        for (var yy = y2 - 1; yy >= 1; yy--) {
          if (solidAt(x2, yy, z2)) { supported = true; break; }
        }
        if (supported) {
          for (var yf = y2 - 1; yf >= 1; yf--) {
            if (solidAt(x2, yf, z2)) break;
            put(x2, yf, z2, COBBLE);
          }
        } else {
          put(x2, y2, z2, 0);
          removed++;
        }
      }
    }
    U.floatFixed = removed;
  }

  function playerNear() {
    try {
      var P = gv('P'); if (!P) return false;
      var sp = findSpawn(); if (!sp) return false;
      return Math.hypot(P.x - sp[0], P.z - sp[1]) <= 140;
    } catch (_) { return false; }
  }
  function worldReady() {
    try { if (typeof gv('started') !== 'undefined' && !gv('started')) return false; } catch (_) {}
    return !!findSpawn() && !!gv('world');
  }
  var forced = 0;
  function tick() {
    U.ticks++;
    if (U.built || U.building || isOff()) return;
    if (!worldReady()) return;
    try { build(true); } catch (e) { ERR('build', e); }
  }

  function standAt(u, v) {
    var x = wx(u, v), z = wz(u, v);
    for (var y = Math.min(H - 3, 86); y >= 1; y--) {
      var b = getv(x, y, z);
      if (passable(b)) continue;
      if (passable(getv(x, y + 1, z)) && passable(getv(x, y + 2, z))) return [x + 0.5, y + 1.05, z + 0.5];
    }
    return null;
  }

  U.stats = function () {
    return {
      ver: U.ver, built: U.built, building: U.building || 0, slices: U.slices || 0, enabled: !isOff(),
      spawn: U.spawn, groundY: U.groundY, topY: U.topY,
      blockCount: U.blockCount, changed: U.changed, cottages: U.cottages, trees: U.trees, lanterns: U.lanterns,
      ms: U.ms, mapMode: U.mapMode, err: U.err, points: POINTS, castleCellsSkipped: U.castleCellsSkipped,
      drawCalls: 0, lights: 0, rafLoops: 0, journal: ORIG.size
    };
  };
  U.buildSync = function () {
    forced = 1;
    if (!U.built && !isOff()) { try { build(true); } catch (e) { ERR('sync', e); } }
    return U.built;
  };
  U.teleportTo = function (where) {
    forced = 1;
    if (!U.built && !isOff()) { try { build(true); } catch (e) { ERR('tp', e); } }
    var p = POINTS[where] || POINTS.spawn_square;
    if (!p) return null;
    var s = standAt(p[0], p[1]);
    try { var P = gv('P'); if (P && s) { P.x = s[0]; P.y = s[1]; P.z = s[2]; P.vy = 0; } } catch (_) {}
    if (ovActive && ALL_C324.size) { ensureOffgridHooks(); flushC324Chunks(ALL_C324, true); }
    return s;
  };
  U.disable = function () {
    U.liveDisabled = 1;
    var n = restoreAll();
    U.built = 0;
    return n;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    try { WIN.__noSpawnVillage379 = false; } catch (_) {}
    forced = 1;
    if (!U.built) { try { build(!isBrowserEnv()); } catch (e) { ERR('enable', e); } }
    return U.built;
  };
  U.tick = tick;
  U.plan = function () { return { TH: TH, KIND: KIND, FY: FY, spawn: [SX, SZ] }; };

  try { WIN.setTimeout(tick, 0); } catch (_) {}
  try { if (typeof spawnPlayer === 'function' && !spawnPlayer.__sv389) { var _sp379 = spawnPlayer; spawnPlayer = function () { var r = _sp379.apply(this, arguments); try { forced = 1; tick(); } catch (e) { ERR('prespawn', e); } return r; }; spawnPlayer.__sv389 = 1; } } catch (_) {}
  try {
    var iv = WIN.setInterval(function () { if (U.built && !U.liveDisabled) return; if (isOff() && !U.built) return; tick(); }, 1500);
    U.interval = 1;
  } catch (_) {}
})(typeof window !== 'undefined' ? window : globalThis);
