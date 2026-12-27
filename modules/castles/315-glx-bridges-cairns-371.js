
/* GLX-CELTIC-BRIDGES-CAIRNS-371: Celtic arched stone footbridges over shallow brooks, Highland trail cairns,
   and Highland slate-stone and antique-gold polish for the Crafting, Furnace and Chest panels.
   Bridges and cairns: pure deterministic voxel overlay inside the disc generator and getB, planned once,
   no per-frame loops, no extra draw calls. Where the disc has no carved stream, each bridge cuts a shallow
   cobbled brook (water over a cobble bed) under its arch, from dry bank to dry bank.
   Castles, Oak Woods spawn clearing, paths, original textures, rain, music hooks and hands untouched.
   Panels: static CSS gated by html.glx-bc371. Hotbar segments, save and quit, and compass untouched.
   Off-switch: ?noBridgesCairns371=1 */
(function glxBridgesCairns371(WIN) {
  'use strict';
  if (!WIN || WIN.__bridgesCairns371) return;
  var U = WIN.__bridgesCairns371 = {
    ver: '1.2.371', on: 1, off: 0, planned: 0, err: null, sites: [], blocks: 0,
    earthHook: 0, getHook: 0, storedWritten: 0, css: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); }
  function isOff() {
    try { var q = new URLSearchParams(WIN.location.search || ''); if (q.has('noBridgesCairns371')) { var v = q.get('noBridgesCairns371'); if (v !== '0' && v !== 'false') return true; } } catch (_) {}
    try { if (WIN.__noBridgesCairns371) return true; } catch (_) {}
    return false;
  }
  var DOC = WIN.document;
  if (isOff()) {
    U.off = 1; U.on = 0;
    try { var s0 = DOC && DOC.getElementById('glx-bridges-cairns-371-css'); if (s0 && s0.parentNode) s0.parentNode.removeChild(s0); } catch (_) {}
    return;
  }
  try { DOC.documentElement.classList.add('glx-bc371'); U.css = 1; } catch (_) {}

  /* ======================= voxel overlay ======================= */
  function home() { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && typeof W === 'number' && W >= 600; } catch (_) { return false; } }
  function disc() { var d = WIN.__discMap364; return d && typeof d.sample === 'function' && d.on !== 0 ? d : null; }
  function inSq(x, z) { return x >= 0 && x < W && z >= 0 && z < D; }
  function topYOf(h) { return Math.round((typeof SEA === 'number' ? SEA : 41) + h); }

  var ID = null;
  function ids() {
    if (ID) return ID;
    var n = function (k, d) { return (typeof T !== 'undefined' && typeof T[k] === 'number') ? T[k] : d; };
    ID = {
      STONE: 3, WATER: 5, COBBLE: 12, STONEBRICK: 28, MOSSYBRICK: 29,
      GRAVEL: n('GRAVEL', 202), MOSS: n('MOSS', 144), SLATE: n('SLATE', 152), LANTERN: n('QLANTERN', 216),
      DARKSTONE: n('DARKSTONE', 405), DEEPSLATE: n('DEEPSLATE', 133)
    };
    return ID;
  }

  function castleList() {
    var L = [];
    try { if (typeof g9castles !== 'undefined' && g9castles) for (var i = 0; i < g9castles.length; i++) if (g9castles[i]) L.push([g9castles[i][1], g9castles[i][2]]); } catch (_) {}
    try { var bc = WIN.__gb6 && __gb6.blackC && __gb6.blackC(); if (bc) L.push([bc[1], bc[2]]); } catch (_) {}
    try { var d = disc(); if (d && d.blackAt) L.push([d.blackAt[0], d.blackAt[1]]); if (d && d.skelAt) for (var j = 0; j < d.skelAt.length; j++) { var q = d.skelAt[j]; L.push([q.length > 2 ? q[1] : q[0], q.length > 2 ? q[2] : q[1]]); } } catch (_) {}
    L.push([219, 440], [268, 195], [755, 1728]);
    return L;
  }
  var CASTLES = [], SPAWN = null, S = 2.2, C0 = [0, 0];
  function nearCastle(x, z, r) {
    for (var i = 0; i < CASTLES.length; i++) if (Math.hypot(x - CASTLES[i][0], z - CASTLES[i][1]) < r) return true;
    return false;
  }
  function nearSpawnClearing(x, z) { return !!SPAWN && Math.hypot(x - SPAWN[0], z - SPAWN[2]) < 70 * S; }
  function isWet(sm) {
    if (!sm || sm.void || !sm.land || sm.region === 'ocean' || sm.region === 'space') return true;
    if (sm.river || sm.top === ids().WATER || sm.h < 1.3) return true;
    return false;
  }

  var VOX = new Map();
  var COLS = new Set();
  var COLS_N = new Set();
  var BMINX = 1e9, BMAXX = -1e9, BMINZ = 1e9, BMAXZ = -1e9;
  function vkey(x, y, z) { return x + ',' + y + ',' + z; }
  function ckey(x, z) { return x + ',' + z; }
  function ckeyN(x, z) { return (x + 131072) * 262144 + (z + 131072); }
  function put(x, y, z, b) {
    if (y < 1 || y >= H) return;
    VOX.set(vkey(x, y, z), b);
    COLS.add(ckey(x, z));
    COLS_N.add(ckeyN(x, z));
    if (x < BMINX) BMINX = x; if (x > BMAXX) BMAXX = x;
    if (z < BMINZ) BMINZ = z; if (z > BMAXZ) BMAXZ = z;
  }
  function weather(x, y, z, salt) {
    var h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + salt) * 43758.5453;
    return h - Math.floor(h);
  }
  function groundAt(d, x, z) { return topYOf(d.sample(x, z).h); }

  /* footprint must be dry land, off paths, clear of castles and the spawn clearing */
  function footprintOK(d, x, z, ru, rv, ux, uz, allowPath) {
    var vx = -uz, vz = ux;
    for (var a = -ru; a <= ru; a++) for (var b = -rv; b <= rv; b++) {
      var wx = x + ux * a + vx * b, wz = z + uz * a + vz * b;
      var sm = d.sample(wx, wz);
      if (isWet(sm)) return false;
      if (sm.path && !allowPath) return false;
      if (nearCastle(wx, wz, 64)) return false;
      if (nearSpawnClearing(wx, wz)) return false;
    }
    return true;
  }

  /* Celtic arched stone footbridge: axis (ux,uz) along the span, brook runs across it.
     u = -9..9 along span, v = -2..2 across deck. Brook: |u| <= 3, |v| <= 7. */
  function buildBridge(d, s) {
    var I = ids(), x = s.x, z = s.z, ux = s.ux, uz = s.uz, vx = -uz, vz = ux;
    var P = function (u, v) { return [x + ux * u + vx * v, z + uz * u + vz * v]; };
    var bankA = -1e9, bankB = -1e9, cmin = 1e9;
    for (var v = -2; v <= 2; v++) {
      for (var a = 5; a <= 9; a++) {
        var pa = P(-a, v), pb = P(a, v);
        bankA = Math.max(bankA, groundAt(d, pa[0], pa[1]));
        bankB = Math.max(bankB, groundAt(d, pb[0], pb[1]));
      }
    }
    for (var cu = -3; cu <= 3; cu++) for (var cv = -7; cv <= 7; cv++) { var pc = P(cu, cv); cmin = Math.min(cmin, groundAt(d, pc[0], pc[1])); }
    var bank = Math.max(bankA, bankB);
    var deck = bank + 3;          /* crown walking surface block, arch clear above the brook */
    var bed = cmin - 2;           /* cobble brook bed */
    var stone = function (wx, y, wz, salt) { var r = weather(wx, y, wz, salt); return r < 0.2 ? I.MOSSYBRICK : (r < 0.55 ? I.COBBLE : I.SLATE); };

    /* 1) shallow cobbled brook under and beside the arch */
    for (var wu = -3; wu <= 3; wu++) for (var wv = -7; wv <= 7; wv++) {
      var pw = P(wu, wv), g = groundAt(d, pw[0], pw[1]);
      put(pw[0], bed - 1, pw[1], I.COBBLE);
      put(pw[0], bed, pw[1], weather(pw[0], bed, pw[1], 2) < 0.3 ? I.GRAVEL : I.COBBLE);
      put(pw[0], bed + 1, pw[1], I.WATER);
      put(pw[0], bed + 2, pw[1], I.WATER);
      for (var cy = bed + 3; cy <= g + 3; cy++) put(pw[0], cy, pw[1], 0);
    }
    /* brook banks: stone lip on both sides of the channel, level with the local ground */
    for (var su = -4; su <= 4; su += 8) for (var sv = -7; sv <= 7; sv++) {
      var ps = P(su, sv), gs = groundAt(d, ps[0], ps[1]);
      if (Math.abs(sv) <= 2) continue; /* under the bridge: abutments below */
      put(ps[0], gs, ps[1], weather(ps[0], gs, ps[1], 4) < 0.35 ? I.MOSSYBRICK : I.COBBLE);
    }

    /* 2) deck, arch underside, parapets, abutments */
    for (var u = -9; u <= 9; u++) {
      var au = Math.abs(u);
      var top = au <= 3 ? deck : (au <= 5 ? deck - 1 : (au <= 7 ? deck - 2 : deck - 3));
      for (var dv = -2; dv <= 2; dv++) {
        var pd = P(u, dv), gd = groundAt(d, pd[0], pd[1]);
        var edge = Math.abs(dv) === 2;
        if (au >= 4) {
          /* abutment and approach: solid weathered stone from below the ground up to the deck */
          var low = Math.min(gd, bed) - 1;
          for (var fy = low; fy < top; fy++) put(pd[0], fy, pd[1], stone(pd[0], fy, pd[1], 6));
          /* rising ground beside the approach stays solid up to its own surface */
          for (var ry = top; ry <= gd; ry++) put(pd[0], ry, pd[1], ry === gd ? stone(pd[0], ry, pd[1], 6) : stone(pd[0], ry, pd[1], 6));
        } else if (au === 3) {
          /* arch ring: stone from the crown underside down, water stays below */
          for (var ay = top - 2; ay < top; ay++) put(pd[0], ay, pd[1], stone(pd[0], ay, pd[1], 8));
        }
        put(pd[0], top, pd[1], edge ? I.SLATE : (weather(pd[0], top, pd[1], 9) < 0.25 ? I.MOSSYBRICK : I.COBBLE));
        for (var oy = top + 1; oy <= top + 4; oy++) put(pd[0], oy, pd[1], 0);
        if (edge) {
          /* low carved parapet, taller end posts carrying the corner lanterns */
          var ph = (au === 9) ? 2 : 1;
          for (var py = 1; py <= ph; py++) put(pd[0], top + py, pd[1], py === ph && au === 9 ? I.DARKSTONE : I.STONEBRICK);
          if (au === 9) put(pd[0], top + 3, pd[1], I.LANTERN);
        }
      }
      if (au === 3) {
        /* arch spandrel sides down toward the brook edges */
      }
    }
    /* 3) piers / abutments at the brook edges: grounded stone down to the bed */
    for (var pu = -4; pu <= 4; pu += 8) for (var pv = -2; pv <= 2; pv++) {
      var pp = P(pu, pv);
      for (var by = bed - 1; by <= deck - 2; by++) { var ex = VOX.get(vkey(pp[0], by, pp[1])); if (ex === undefined || ex === 0 || ex === I.WATER) put(pp[0], by, pp[1], stone(pp[0], by, pp[1], 6)); }
    }
    /* arch underside curve: underside blocks at u = +-2 one lower than crown underside is already deck-1 top; add ring stones */
    for (var ru = -2; ru <= 2; ru += 4) for (var rv = -2; rv <= 2; rv++) {
      var pr = P(ru, rv);
      put(pr[0], deck - 2, pr[1], stone(pr[0], deck - 2, pr[1], 8));
    }
    s.deck = deck; s.bed = bed; s.bank = bank; s.top = deck + 3;
  }

  /* Highland trail cairn: grounded slate plinth, tapered stack of weathered slate and mossy stone, warm lantern at the foot */
  function buildCairn(d, s) {
    var I = ids(), x = s.x, z = s.z, gy = s.gy;
    var stone = function (wx, y, wz, salt) { var r = weather(wx, y, wz, salt); return r < 0.22 ? I.MOSSYBRICK : (r < 0.45 ? I.COBBLE : I.SLATE); };
    for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
      var wx = x + dx, wz = z + dz, r = Math.max(Math.abs(dx), Math.abs(dz));
      var sm = d.sample(wx, wz);
      if (sm.path) continue;
      var g = topYOf(sm.h);
      if (r === 2) {
        if (Math.abs(dx) + Math.abs(dz) === 4) continue;
        /* low scattered footing stones following the slope */
        for (var fy = Math.min(g, gy) - 2; fy <= g; fy++) put(wx, fy, wz, stone(wx, fy, wz, 3));
        continue;
      }
      var low = Math.min(g, gy) - 2;
      for (var y = low; y <= gy; y++) put(wx, y, wz, stone(wx, y, wz, 3));
      /* uphill ground beside the plinth stays solid stone up to its own surface */
      for (var uy = gy + 1; uy <= g; uy++) put(wx, uy, wz, stone(wx, uy, wz, 3));
      for (var cy = Math.max(gy, g) + 1; cy <= Math.max(gy, g) + 9; cy++) put(wx, cy, wz, 0);
      if (r === 1) put(wx, gy + 1, wz, stone(wx, gy + 1, wz, 5));
    }
    put(x, gy + 1, z, I.SLATE);
    put(x, gy + 2, z, stone(x, gy + 2, z, 7));
    put(x + 1, gy + 2, z, I.SLATE); put(x - 1, gy + 2, z, I.SLATE);
    put(x, gy + 2, z + 1, I.SLATE); put(x, gy + 2, z - 1, I.SLATE);
    put(x, gy + 3, z, stone(x, gy + 3, z, 7));
    put(x, gy + 4, z, I.SLATE);
    put(x, gy + 5, z, weather(x, gy + 5, z, 7) < 0.4 ? I.MOSSYBRICK : I.SLATE);
    put(x, gy + 6, z, I.SLATE);
    /* warm low lantern tucked at the foot, on the plinth */
    var lp = d.sample(x, z + 1);
    if (!lp.path) put(x, gy + 2, z + 1, I.LANTERN);
    s.top = gy + 6;
  }

  function w2l(x, z) { return [(x - C0[0]) / S, (z - C0[1]) / S]; }

  /* fixed deterministic sites (world blocks), verified against the disc sampler */
  var BRIDGES = [
    ['Silver Birch Lowlands road', 18, 788, 1, 0],
    ['Silver Birch Lowlands / Heather Moor road', -169, 1162, 1, 0],
    ['Heather Moor road', -268, 1492, 1, 0],
    ['Oak Woods east road', 326, 1866, 1, 0],
    ['Oak Woods / Snowdonia road', -48, 2482, 0, 1],
    ['Yew Woods road', 106, 2856, 1, 0],
    ['Emerald Glens east road', -1456, 2086, 1, 0],
    ['Killarney Woods west road', -1984, 2372, 0, 1]
  ];
  var CAIRNS = [
    ['Snowdonia ascent, upper ridge', -824, 3026],
    ['Snowdonia switchback, north', -852, 2882],
    ['Snowdonia switchback, east', -773, 2847],
    ['Snowdonia switchback, middle', -789, 2768],
    ['Snowdonia switchback, south', -816, 2549],
    ['Scots Pine ridge, north-west', -180, 18],
    ['Scots Pine ridge, west', -752, 414],
    ['Scots Pine ridge, south-west', -664, 502],
    ['Scots Pine ridge, south', -488, 590]
  ];

  function addSite(kind, label, x, z, ux, uz, d) {
    var L = w2l(x, z);
    var s = { kind: kind, label: label, x: x, z: z, ux: ux, uz: uz, gy: groundAt(d, x, z), lx: +L[0].toFixed(1), lz: +L[1].toFixed(1), region: d.sample(x, z).region, inSq: inSq(x, z) };
    var ok = kind === 'bridge' ? footprintOK(d, x, z, 9, 7, ux, uz, false) : footprintOK(d, x, z, 2, 2, 1, 0, true);
    if (nearCastle(x, z, 64) || nearSpawnClearing(x, z)) ok = false;
    if (kind === 'cairn') { var sm = d.sample(x, z); if (sm.path || isWet(sm)) ok = false; }
    if (!ok) { U.missing = (U.missing || []).concat([label]); return; }
    if (kind === 'bridge') buildBridge(d, s); else buildCairn(d, s);
    U.sites.push(s);
  }

  function plan() {
    var d = disc();
    if (!d || !home() || typeof H !== 'number' || typeof d.center !== 'function') return false;
    S = (W / 864) * 2.2;
    C0 = d.center();
    CASTLES = castleList();
    SPAWN = d.oakSpawn ? d.oakSpawn() : null;
    U.spawn = SPAWN; U.castles = CASTLES;
    var i;
    for (i = 0; i < BRIDGES.length; i++) addSite('bridge', BRIDGES[i][0], BRIDGES[i][1], BRIDGES[i][2], BRIDGES[i][3], BRIDGES[i][4], d);
    for (i = 0; i < CAIRNS.length; i++) addSite('cairn', CAIRNS[i][0], CAIRNS[i][1], CAIRNS[i][2], 1, 0, d);
    U.blocks = VOX.size;
    U.planned = 1;
    return true;
  }

  function overlay(x, y, z, base) {
    if (!U.planned || !COLS_N.size) return base;
    if (x < BMINX || x > BMAXX || z < BMINZ || z > BMAXZ) return base;
    if (!COLS_N.has(ckeyN(x, z))) return base;
    var v = VOX.get(vkey(x, y, z));
    return v === undefined ? base : v;
  }
  U.lookup = function (x, y, z) { var v = VOX.get(vkey(Math.floor(x), Math.floor(y), Math.floor(z))); return v === undefined ? null : v; };
  U.columns = function () { return COLS.size; };

  function wrapEarth() {
    try {
      var e = WIN.__c320;
      if (!e || !e.earth) return;
      for (var pi = 0; pi < 2; pi++) {
        var prop = pi ? 'fearth' : 'earth';
        var cur = e[prop];
        if (typeof cur !== 'function' || cur.__bc371) continue;
        var f = (function (prev) {
          var g = function (x, y, z) {
            var b = prev(x, y, z);
            if (!U.planned || x < BMINX || x > BMAXX || z < BMINZ || z > BMAXZ) return b;
            var xi = Math.floor(x), zi = Math.floor(z);
            if (!COLS_N.has(ckeyN(xi, zi))) return b;
            try { if (!home()) return b; var v = VOX.get(vkey(xi, Math.floor(y), zi)); return v === undefined ? b : v; } catch (er) { ERR('earth', er); return b; }
          };
          for (var k in prev) g[k] = prev[k];
          g.__bc371 = 1;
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
      if (typeof getB !== 'function' || getB.__bc371) return;
      var g0 = getB;
      var g = function (x, y, z) {
        var b = g0.call(this, x, y, z);
        if (!U.planned || !COLS_N.size || x < BMINX || x > BMAXX || z < BMINZ || z > BMAXZ) return b;
        var xi = x | 0, zi = z | 0;
        if (x < 0 && x !== xi) xi--; if (z < 0 && z !== zi) zi--;
        if (!COLS_N.has(ckeyN(xi, zi))) return b;
        try {
          if (!home()) return b;
          var yi = Math.floor(y);
          if (!inSq(xi, zi)) { var ed = edited(xi, yi, zi); if (ed !== undefined) return b; }
          return overlay(xi, yi, zi, b);
        } catch (er) { ERR('getb', er); return b; }
      };
      for (var k in g0) g[k] = g0[k];
      g.__bc371 = 1;
      g.__disc364 = g0.__disc364;
      getB = g;
      U.getHook = 1;
    } catch (er) { ERR('getwrap', er); }
  }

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
        if (edited(x, y, z) !== undefined) return;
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
})(typeof window !== 'undefined' ? window : this);
