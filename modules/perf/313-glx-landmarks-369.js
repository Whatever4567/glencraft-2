
/* GLX-LANDMARKS-369: biome landmarks and village square dressing for the circular disc world.
   Rustic timber signposts beside UK and Ireland road junctions, carved mossy stone wells,
   open timber-framed Highland craft and trade stalls, and stone-and-timber hearth banners
   across Oak Woods, Snowdonia and Juniper Moor.
   Pure deterministic voxel overlay inside the disc block generator and getB: no per-frame loops,
   no extra draw calls. Castles, water, paths, spawn, original textures, HUD, weather and hands untouched.
   Off-switch: ?noLandmarks369=1 */
(function glxLandmarks369(WIN) {
  'use strict';
  if (!WIN || WIN.__landmarks369) return;
  var U = WIN.__landmarks369 = {
    ver: '1.2.369', on: 1, off: 0, planned: 0, err: null, sites: [], blocks: 0,
    earthHook: 0, getHook: 0, storedWritten: 0, hits: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); }
  function isOff() {
    try { var q = new URLSearchParams(WIN.location.search || ''); if (q.has('noLandmarks369')) { var v = q.get('noLandmarks369'); if (v !== '0' && v !== 'false') return true; } } catch (_) {}
    try { if (WIN.__noLandmarks369) return true; } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; U.on = 0; return; }

  function home() { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && typeof W === 'number' && W >= 600; } catch (_) { return false; } }
  function disc() { var d = WIN.__discMap364; return d && typeof d.sample === 'function' && d.on !== 0 ? d : null; }
  function inSq(x, z) { return x >= 0 && x < W && z >= 0 && z < D; }
  var SEA0 = function () { return typeof SEA === 'number' ? SEA : 31; };
  function topYOf(h) { return Math.round(SEA0() + h); }

  var ID = null;
  function ids() {
    if (ID) return ID;
    var n = function (k, d) { return (typeof T !== 'undefined' && typeof T[k] === 'number') ? T[k] : d; };
    ID = {
      GRASS: 1, DIRT: 2, STONE: 3, WATER: 5, LOG: 8, PLANKS: 10, COBBLE: 12, STONEBRICK: 28, MOSSYBRICK: 29,
      WOOL: 32, CHEST: 64, TORCH: 67,
      WOOLPURPLE: n('WOOLPURPLE', 70), WOOLBLUE: n('WOOLBLUE', 71), WOOLYELLOW: n('WOOLYELLOW', 72), WOOLRED: n('WOOLRED', 32), WOOLGREEN: n('WOOLGREEN', 32),
      PINELOG: n('PINELOG', 135), ALDERLOG: n('ALDERLOG', 139), BIRCHLOG: n('BIRCHLOG', 136),
      SLATE: n('SLATE', 152), GRAVEL: n('GRAVEL', 202), LANTERN: n('QLANTERN', 216), MOSS: n('MOSS', 144),
      IRONBLOCK: n('IRONBLOCK', 74), ANVILISH: n('FURNACE', 14), TABLE: n('TABLE', 13)
    };
    return ID;
  }

  /* ---------- castles stay untouched ---------- */
  function castleList() {
    var L = [];
    try { if (typeof g9castles !== 'undefined' && g9castles) for (var i = 0; i < g9castles.length; i++) if (g9castles[i]) L.push([g9castles[i][1], g9castles[i][2]]); } catch (_) {}
    try { var bc = WIN.__gb6 && __gb6.blackC && __gb6.blackC(); if (bc) L.push([bc[1], bc[2]]); } catch (_) {}
    try { var d = disc(); if (d && d.blackAt) L.push([d.blackAt[0], d.blackAt[1]]); if (d && d.skelAt) for (var j = 0; j < d.skelAt.length; j++) L.push([d.skelAt[j][1], d.skelAt[j][2]]); } catch (_) {}
    return L;
  }
  var CASTLES = [];
  function nearCastle(x, z, r) {
    for (var i = 0; i < CASTLES.length; i++) if (Math.hypot(x - CASTLES[i][0], z - CASTLES[i][1]) < r) return true;
    return false;
  }

  /* ---------- voxel store ---------- */
  var VOX = new Map();     /* key -> block id (0 = cleared air) */
  var COLS = new Set();    /* columns touched */
  function vkey(x, y, z) { return x + ',' + y + ',' + z; }
  /* numeric column key + bounding box: the getB overlay tests this set on every block read */
  var LM_X0 = Infinity, LM_X1 = -Infinity, LM_Z0 = Infinity, LM_Z1 = -Infinity;
  function ckey(x, z) { return (x + 65536) * 131072 + (z + 65536); }
  function colHas(x, z) {
    if (x < LM_X0 || x > LM_X1 || z < LM_Z0 || z > LM_Z1) return false;
    return COLS.has(ckey(x, z));
  }
  function put(x, y, z, b) {
    if (y < 1 || y >= H) return;
    VOX.set(vkey(x, y, z), b);
    COLS.add(ckey(x, z));
    if (x < LM_X0) LM_X0 = x; if (x > LM_X1) LM_X1 = x; if (z < LM_Z0) LM_Z0 = z; if (z > LM_Z1) LM_Z1 = z;
  }

  /* ---------- site suitability ---------- */
  var S = 1, C0 = [0, 0];
  function w2l(x, z) { return [(x - C0[0]) / S, (z - C0[1]) / S]; }
  function l2w(lx, lz) { return [Math.round(C0[0] + lx * S), Math.round(C0[1] + lz * S)]; }

  function colOK(d, x, z, region) {
    var sm = d.sample(x, z);
    if (!sm || sm.void || !sm.land || sm.river || sm.path) return null;
    if (sm.h < 1.6) return null;
    if (region && sm.region !== region) return null;
    if (sm.top === T.WATER) return null;
    return sm;
  }
  function flatSpot(d, cx, cz, R, region, spawn, opts) {
    opts = opts || {};
    var best = null;
    for (var r = 0; r <= (opts.search || 26); r += 2) {
      for (var a = 0; a < (r === 0 ? 1 : 16); a++) {
        var x = Math.round(cx + Math.cos(a / 16 * 6.2832) * r), z = Math.round(cz + Math.sin(a / 16 * 6.2832) * r);
        if (spawn && Math.hypot(x - spawn[0], z - spawn[2]) < 16) continue;
        if (spawn && Math.hypot(x - (spawn[0] + 10), z - (spawn[2] + 6)) < 9) continue;
        if (nearCastle(x, z, 64 + R)) continue;
        var ok = true, mn = 1e9, mx = -1e9, sm0 = null;
        for (var dx = -R; dx <= R && ok; dx++) for (var dz = -R; dz <= R && ok; dz++) {
          var sm = colOK(d, x + dx, z + dz, region);
          if (!sm) { ok = false; break; }
          if (nearCastle(x + dx, z + dz, 60)) { ok = false; break; }
          var t = topYOf(sm.h);
          if (t < mn) mn = t; if (t > mx) mx = t;
          if (!dx && !dz) sm0 = sm;
        }
        if (!ok || mx - mn > (opts.slope == null ? 1 : opts.slope)) continue;
        if (nearAnySite(x, z, opts.sep || 9)) continue;
        if (opts.besidePath) {
          var nearPath = false;
          for (var px = -7; px <= 7 && !nearPath; px++) for (var pz = -7; pz <= 7; pz++) { var s2 = d.sample(x + px, z + pz); if (s2 && s2.path) { nearPath = true; break; } }
          if (!nearPath) continue;
        }
        best = { x: x, z: z, gy: topYOf(sm0.h), mn: mn, mx: mx, region: sm0.region };
        return best;
      }
    }
    return best;
  }
  var SITES = [];
  function nearAnySite(x, z, dmin) {
    for (var i = 0; i < SITES.length; i++) if (Math.hypot(x - SITES[i].x, z - SITES[i].z) < dmin + (SITES[i].R || 3)) return true;
    return false;
  }

  /* foundation: fill from the structure floor down into whatever ground is under this column */
  function foundation(d, x, z, gy, b) {
    var sm = d.sample(x, z);
    var g = sm && !sm.void ? topYOf(sm.h) : gy;
    var low = Math.min(g, gy) - 2;
    for (var y = low; y <= gy; y++) put(x, y, z, b);
  }
  function clearAbove(x, z, y0, y1) { for (var y = y0; y <= y1; y++) put(x, y, z, 0); }

  function palette(region) {
    var I = ids();
    if (region === 'snowdonia' || region === 'scots_pine') return { log: I.PINELOG, plank: I.PLANKS, stone: I.SLATE, wall: I.SLATE, roof: I.SLATE, cloth: I.WOOLBLUE, cloth2: I.WOOL };
    if (region === 'juniper_moor' || region === 'emerald_glens' || region === 'killarney_woods') return { log: I.ALDERLOG, plank: I.PLANKS, stone: I.COBBLE, wall: I.MOSSYBRICK, roof: I.PLANKS, cloth: I.WOOLGREEN, cloth2: I.WOOL };
    return { log: I.LOG, plank: I.PLANKS, stone: I.COBBLE, wall: I.MOSSYBRICK, roof: I.PLANKS, cloth: I.WOOLRED, cloth2: I.WOOLYELLOW };
  }

  /* ---------- blueprints (dx, dz relative to anchor, gy = floor level of anchor) ---------- */
  function buildSignpost(d, s) {
    var P = palette(s.region), I = ids(), x = s.x, z = s.z, gy = s.gy;
    foundation(d, x, z, gy, P.stone);
    clearAbove(x, z, gy + 1, gy + 7);
    for (var y = 1; y <= 4; y++) put(x, gy + y, z, P.log);
    /* two weathered cross arms pointing along x and z, at different heights */
    put(x + 1, gy + 4, z, P.plank); put(x + 2, gy + 4, z, P.plank); put(x + 3, gy + 4, z, P.plank);
    put(x - 1, gy + 3, z, P.plank); put(x - 2, gy + 3, z, P.plank);
    put(x, gy + 2, z + 1, P.plank); put(x, gy + 2, z + 2, P.plank);
    /* carved arm tips */
    put(x + 3, gy + 3, z, P.log);
    put(x, gy + 5, z, I.LANTERN);
    /* small stone footing and a mossy kerb */
    put(x + 1, gy, z, P.wall); put(x - 1, gy, z, P.stone);
    s.kind = 'signpost'; s.R = 3;
  }

  function buildWell(d, s) {
    var P = palette(s.region), I = ids(), x = s.x, z = s.z, gy = s.gy;
    for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) {
      var wx = x + dx, wz = z + dz, r = Math.max(Math.abs(dx), Math.abs(dz));
      var sm = d.sample(wx, wz), g = topYOf(sm.h);
      /* apron of worn stone and moss around the well */
      if (r === 3) { if (Math.abs(dx) + Math.abs(dz) <= 5) { foundation(d, wx, wz, g, P.stone); put(wx, g, wz, ((dx + dz) & 1) ? P.stone : I.MOSS); clearAbove(wx, wz, g + 1, g + 8); } continue; }
      foundation(d, wx, wz, gy, P.stone);
      clearAbove(wx, wz, gy + 1, gy + 9);
      var ring = r === 2;
      if (ring) {
        put(wx, gy, wz, P.stone);
        var corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
        if (corner) { for (var y = 1; y <= 4; y++) put(wx, gy + y, wz, P.log); }
        else put(wx, gy + 1, wz, ((dx + dz) & 1) ? P.wall : P.stone);
      } else {
        /* basin: water one below the rim, stone bed beneath */
        put(wx, gy - 1, wz, P.stone);
        put(wx, gy, wz, I.WATER);
      }
    }
    /* cross beam and pitched roof */
    for (var bx = -2; bx <= 2; bx++) put(x + bx, gy + 4, z, P.log);
    for (var rx = -3; rx <= 3; rx++) for (var rz = -3; rz <= 3; rz++) {
      var lvl = 5 + (2 - Math.min(2, Math.abs(rz)));
      if (Math.abs(rz) === 3) lvl = 5;
      put(x + rx, gy + lvl, z + rz, P.roof);
    }
    for (var rx2 = -3; rx2 <= 3; rx2++) put(x + rx2, gy + 8, z, P.log);
    /* hanging bucket rope hint: lantern under the beam */
    put(x, gy + 3, z, 0);
    put(x + 2, gy + 3, z + 2, I.LANTERN);
    s.kind = 'well'; s.R = 4;
  }

  function buildStall(d, s, variant) {
    var P = palette(s.region), I = ids(), x = s.x, z = s.z, gy = s.gy;
    var cloth = variant === 1 ? P.cloth2 : variant === 2 ? I.WOOLPURPLE : P.cloth;
    for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
      var wx = x + dx, wz = z + dz;
      foundation(d, wx, wz, gy, P.stone);
      put(wx, gy, wz, (Math.abs(dx) === 2 || Math.abs(dz) === 2) ? P.stone : P.plank);
      clearAbove(wx, wz, gy + 1, gy + 8);
    }
    /* four timber posts */
    var posts = [[-2, -2], [2, -2], [-2, 2], [2, 2]];
    for (var i = 0; i < 4; i++) for (var y = 1; y <= 3; y++) put(x + posts[i][0], gy + y, z + posts[i][1], P.log);
    /* counter planks along the front (dz = 2) */
    for (var cx = -1; cx <= 1; cx++) { put(x + cx, gy + 1, z + 2, P.plank); }
    /* pitched cloth canopy with timber ridge */
    for (var rx = -3; rx <= 3; rx++) {
      put(x + rx, gy + 4, z - 2, cloth); put(x + rx, gy + 4, z + 2, cloth);
      put(x + rx, gy + 5, z - 1, cloth); put(x + rx, gy + 5, z + 1, cloth);
      put(x + rx, gy + 6, z, P.log);
    }
    /* striped valance at the front edge */
    for (var vx = -2; vx <= 2; vx += 2) put(x + vx, gy + 3, z + 2, cloth);
    /* trade goods: timber stack, wool bolts, dressed stone, smith iron and a tool bench */
    if (variant === 0) { put(x - 1, gy + 2, z + 2, P.log); put(x + 1, gy + 2, z + 2, P.log); put(x, gy + 1, z - 1, P.log); put(x + 1, gy + 1, z - 1, P.log); put(x, gy + 2, z - 1, P.log); }
    else if (variant === 1) { put(x - 1, gy + 2, z + 2, I.WOOL); put(x + 1, gy + 2, z + 2, cloth); put(x, gy + 1, z - 1, I.WOOL); put(x + 1, gy + 1, z - 1, I.WOOLPURPLE); }
    else { put(x - 1, gy + 2, z + 2, I.IRONBLOCK); put(x + 1, gy + 2, z + 2, P.stone); put(x, gy + 1, z - 1, I.ANVILISH); put(x + 1, gy + 1, z - 1, I.TABLE); put(x - 1, gy + 1, z - 1, I.CHEST); }
    put(x - 2, gy + 3, z + 2, I.LANTERN);
    s.kind = 'stall'; s.R = 3; s.variant = variant;
  }

  function buildBanner(d, s) {
    var P = palette(s.region), I = ids(), x = s.x, z = s.z, gy = s.gy;
    for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
      foundation(d, x + dx, z + dz, gy, P.stone);
      put(x + dx, gy, z + dz, (dx === 0 && dz === 0) ? P.stone : P.wall);
      clearAbove(x + dx, z + dz, gy + 1, gy + 10);
    }
    put(x, gy + 1, z, P.stone);
    for (var y = 2; y <= 8; y++) put(x, gy + y, z, P.log);
    /* cross arm and hanging clan cloth */
    for (var ax = 1; ax <= 3; ax++) put(x + ax, gy + 8, z, P.log);
    put(x + 1, gy + 7, z, P.cloth); put(x + 2, gy + 7, z, P.cloth); put(x + 3, gy + 7, z, P.cloth);
    put(x + 1, gy + 6, z, P.cloth); put(x + 2, gy + 6, z, P.cloth2); put(x + 3, gy + 6, z, P.cloth);
    put(x + 1, gy + 5, z, P.cloth); put(x + 3, gy + 5, z, P.cloth);
    put(x + 2, gy + 5, z, P.cloth);
    put(x, gy + 9, z, I.LANTERN);
    /* side lantern post */
    foundation(d, x - 2, z + 1, gy, P.stone);
    put(x - 2, gy + 1, z + 1, P.log); put(x - 2, gy + 2, z + 1, P.log); put(x - 2, gy + 3, z + 1, I.LANTERN);
    clearAbove(x - 2, z + 1, gy + 4, gy + 8);
    s.kind = 'banner'; s.R = 3;
  }

  /* ---------- road network in disc-local units ---------- */
  var SPOTS = {
    oak: [200, 180], snow: [-250, 400], jun: [-700, -210], scots: [10, -700], birch: [20, -380],
    heather: [30, -80], alder: [430, 340], yew: [50, 700], scrub: [-340, 800], emerald: [-700, 40], killarney: [-680, 230]
  };
  var ROADS = [
    ['oak', 'heather'], ['oak', 'alder'], ['oak', 'snow'], ['oak', 'yew'], ['heather', 'birch'], ['birch', 'scots'],
    ['snow', 'yew'], ['yew', 'scrub'], ['snow', 'scrub'], ['jun', 'emerald'], ['emerald', 'killarney']
  ];
  function roadDist(lx, lz) {
    var best = 1e9;
    for (var i = 0; i < ROADS.length; i++) {
      var a = SPOTS[ROADS[i][0]], b = SPOTS[ROADS[i][1]];
      var vx = b[0] - a[0], vz = b[1] - a[1], L2 = vx * vx + vz * vz;
      var t = Math.max(0, Math.min(1, ((lx - a[0]) * vx + (lz - a[1]) * vz) / L2));
      var dd = Math.hypot(lx - (a[0] + vx * t), lz - (a[1] + vz * t));
      if (dd < best) best = dd;
    }
    return best;
  }

  function addSite(d, kind, spot, region, spawn, extra) {
    if (!spot) return null;
    spot.region = region || spot.region;
    SITES.push(spot);
    if (kind === 'signpost') buildSignpost(d, spot);
    else if (kind === 'well') buildWell(d, spot);
    else if (kind === 'stall') buildStall(d, spot, extra || 0);
    else if (kind === 'banner') buildBanner(d, spot);
    spot.kind = kind;
    var L = w2l(spot.x, spot.z);
    spot.lx = +L[0].toFixed(1); spot.lz = +L[1].toFixed(1);
    spot.inSq = inSq(spot.x, spot.z);
    U.sites.push(spot);
    return spot;
  }

  function plan() {
    var d = disc();
    if (!d || !home() || typeof H !== 'number') return false;
    S = (W / 864) * 2.2;
    C0 = d.center();
    CASTLES = castleList();
    var spawn = d.oakSpawn ? d.oakSpawn() : null;
    U.spawn = spawn;
    var w;
    function at(lx, lz) { return l2w(lx, lz); }

    /* Oak Woods village square near spawn */
    w = at(200, 180);
    var oakWell = flatSpot(d, w[0] + Math.round(7 * S), w[1] + Math.round(5 * S), 4, 'oak_woods', spawn, { search: 30 });
    addSite(d, 'well', oakWell, 'oak_woods');
    var sq = oakWell || { x: w[0], z: w[1] };
    addSite(d, 'stall', flatSpot(d, sq.x - Math.round(7 * S / 2), sq.z - Math.round(5 * S / 2), 3, 'oak_woods', spawn, { search: 22 }), 'oak_woods', 0);
    addSite(d, 'stall', flatSpot(d, sq.x + Math.round(6 * S / 2), sq.z - Math.round(6 * S / 2), 3, 'oak_woods', spawn, { search: 22 }), 'oak_woods', 1);
    addSite(d, 'stall', flatSpot(d, sq.x + Math.round(1 * S), sq.z + Math.round(7 * S / 2), 3, 'oak_woods', spawn, { search: 22 }), 'oak_woods', 2);
    addSite(d, 'banner', flatSpot(d, w[0] - Math.round(6 * S), w[1] + Math.round(6 * S), 3, 'oak_woods', spawn, { search: 26 }), 'oak_woods');
    addSite(d, 'signpost', flatSpot(d, w[0] + Math.round(2 * S), w[1] - Math.round(8 * S), 2, 'oak_woods', spawn, { search: 26 }), 'oak_woods');

    /* Snowdonia foothill hamlet: beside the slate path */
    w = at(-250, 400);
    var snWell = flatSpot(d, w[0] + Math.round(5 * S), w[1] + Math.round(2 * S), 4, 'snowdonia', spawn, { search: 40, slope: 2 });
    addSite(d, 'well', snWell, 'snowdonia');
    var ssq = snWell || { x: w[0], z: w[1] };
    addSite(d, 'stall', flatSpot(d, ssq.x - Math.round(4 * S), ssq.z + Math.round(3 * S), 3, 'snowdonia', spawn, { search: 30, slope: 2 }), 'snowdonia', 2);
    addSite(d, 'stall', flatSpot(d, ssq.x + Math.round(4 * S), ssq.z + Math.round(3 * S), 3, 'snowdonia', spawn, { search: 30, slope: 2 }), 'snowdonia', 0);
    addSite(d, 'banner', flatSpot(d, w[0] - Math.round(5 * S), w[1] - Math.round(5 * S), 3, 'snowdonia', spawn, { search: 40, slope: 2 }), 'snowdonia');
    var snowPts = [[-310, 500], [-220, 460], [-300, 410], [-210, 360], [-290, 310]];
    for (var i = 0; i < snowPts.length; i++) {
      w = at(snowPts[i][0], snowPts[i][1]);
      addSite(d, 'signpost', flatSpot(d, w[0] + Math.round(2.2 * S), w[1], 1, 'snowdonia', spawn, { search: 18, slope: 2, besidePath: 1, sep: 6 }), 'snowdonia');
    }

    /* Juniper Moor village square */
    w = at(-700, -210);
    var juWell = flatSpot(d, w[0], w[1], 4, 'juniper_moor', spawn, { search: 40, slope: 1 });
    addSite(d, 'well', juWell, 'juniper_moor');
    var jsq = juWell || { x: w[0], z: w[1] };
    addSite(d, 'stall', flatSpot(d, jsq.x - Math.round(4 * S), jsq.z - Math.round(3 * S), 3, 'juniper_moor', spawn, { search: 26 }), 'juniper_moor', 1);
    addSite(d, 'stall', flatSpot(d, jsq.x + Math.round(4 * S), jsq.z - Math.round(3 * S), 3, 'juniper_moor', spawn, { search: 26 }), 'juniper_moor', 0);
    addSite(d, 'banner', flatSpot(d, jsq.x + Math.round(1 * S), jsq.z + Math.round(5 * S), 3, 'juniper_moor', spawn, { search: 26 }), 'juniper_moor');
    addSite(d, 'signpost', flatSpot(d, jsq.x - Math.round(5 * S), jsq.z + Math.round(4 * S), 1, 'juniper_moor', spawn, { search: 26 }), 'juniper_moor');

    /* signposts beside road junctions across the rest of UK and Ireland */
    var junctions = [
      ['heather', 30, -80, null], ['birch', 20, -380, null], ['scots', 10, -700, null], ['alder', 430, 340, null],
      ['yew', 50, 700, null], ['scrub', -340, 800, null], ['emerald', -700, 40, 'emerald_glens'], ['killarney', -680, 230, 'killarney_woods']
    ];
    for (var j = 0; j < junctions.length; j++) {
      w = at(junctions[j][1], junctions[j][2]);
      var reg = junctions[j][3];
      var sp = flatSpot(d, w[0] + Math.round(3 * S), w[1] + Math.round(3 * S), 1, reg, spawn, { search: 30, slope: 2, sep: 6 });
      if (sp && sp.region !== 'ocean') addSite(d, 'signpost', sp, sp.region);
    }
    U.blocks = VOX.size;
    U.planned = 1;
    return true;
  }

  /* ---------- overlay ---------- */
  function overlay(x, y, z, base) {
    if (!U.planned || !COLS.size) return base;
    x = Math.floor(x); z = Math.floor(z); y = Math.floor(y);
    if (!colHas(x, z)) return base;
    /* v1.2.377: old Oak Woods square stalls, well, banner and signpost stay out of the sculpted valley. */
    try { var dmV = WIN.__discMap364; if (dmV && dmV.valleyHas377 && dmV.valleyHas377(x, z)) return base; } catch (_) {}
    var v = VOX.get(vkey(x, y, z));
    if (v === undefined) return base;
    U.hits++;
    return v;
  }
  U.overlay = overlay;
  U.lookup = function (x, y, z) { var v = VOX.get(vkey(Math.floor(x), Math.floor(y), Math.floor(z))); return v === undefined ? null : v; };

  function wrapEarth() {
    try {
      var e = WIN.__c320;
      if (!e || !e.earth) return;
      for (var pi = 0; pi < 2; pi++) {
        var prop = pi ? 'fearth' : 'earth';
        var cur = e[prop];
        if (typeof cur !== 'function' || cur.__lm369) continue;
        var f = (function (prev) {
          var g = function (x, y, z) {
            var b = prev.apply(this, arguments);
            if (!U.planned || x < LM_X0 || x >= LM_X1 + 1 || z < LM_Z0 || z >= LM_Z1 + 1) return b;
            try { if (!home()) return b; return overlay(x, y, z, b); } catch (er) { ERR('earth', er); return b; }
          };
          for (var k in prev) g[k] = prev[k];
          g.__lm369 = 1;
          return g;
        })(cur);
        e[prop] = f;
        U.earthHook++;
      }
    } catch (er) { ERR('wrap', er); }
  }
  function edited(x, y, z) {
    try { var e = WIN.__c320; if (e && e.edits && e.edits.size) { var v = e.edits.get(x + ',' + y + ',' + z); if (v !== undefined) return v; } } catch (_) {}
    return undefined;
  }
  function wrapGetB() {
    try {
      if (typeof getB !== 'function' || getB.__lm369) return;
      var g0 = getB;
      var g = function (x, y, z) {
        var b = g0.call(this, x, y, z);
        if (!U.planned || !COLS.size) return b;
        var xi = x | 0, zi = z | 0;
        if (x < 0 && x !== xi) xi--; if (z < 0 && z !== zi) zi--;
        if (!colHas(xi, zi)) return b;
        try {
          if (!home()) return b;
          var yi = Math.floor(y);
          if (!inSq(xi, zi)) { var ed = edited(xi, yi, zi); if (ed !== undefined) return b; }
          return overlay(xi, yi, zi, b);
        } catch (er) { ERR('getb', er); return b; }
      };
      for (var k in g0) g[k] = g0[k];
      g.__lm369 = 1;
      g.__disc364 = g0.__disc364;
      getB = g;
      U.getHook = 1;
    } catch (er) { ERR('getwrap', er); }
  }

  /* stored square: write once the disc rewrite has finished (only if a landmark lands inside it) */
  var stampedWorld = null;
  function stampStored() {
    try {
      var d = disc();
      if (!d || !d.built || typeof world === 'undefined' || !world) return;
      var any = false;
      for (var i = 0; i < U.sites.length; i++) if (U.sites[i].inSq) { any = true; break; }
      if (!any) { stampedWorld = world; return; }
      if (stampedWorld === world && U.storedWritten) return;
      var n = 0;
      VOX.forEach(function (b, key) {
        var q = key.split(',');
        var x = +q[0], y = +q[1], z = +q[2];
        if (!inSq(x, z) || y < 0 || y >= H) return;
        world[(x * H + y) * D + z] = b; n++;
      });
      stampedWorld = world;
      U.storedWritten = n;
      try { dirtyAll = true; } catch (_) {}
    } catch (er) { ERR('stored', er); }
  }

  function refreshMeshes() {
    try {
      var e = WIN.__c320;
      if (e) { e.dirty = 1; if (e.edgeClr) e.edgeClr(); }
      if (WIN.__c324) { if (__c324.cache) __c324.cache.clear(); __c324.wv = null; }
    } catch (_) {}
  }

  var tries = 0;
  var iv = setInterval(function () {
    try {
      if (U.off) { clearInterval(iv); return; }
      tries++;
      if (!U.planned) {
        if (typeof started === 'undefined' || !started) return;
        if (!plan()) return;
        refreshMeshes();
      }
      wrapEarth();
      wrapGetB();
      stampStored();
      if (tries > 400) clearInterval(iv);
    } catch (er) { ERR('tick', er); }
  }, 700);

  U.replan = function () { VOX.clear(); COLS.clear(); LM_X0 = LM_Z0 = Infinity; LM_X1 = LM_Z1 = -Infinity; SITES.length = 0; U.sites = []; U.planned = 0; stampedWorld = null; };
})(typeof window !== 'undefined' ? window : this);
