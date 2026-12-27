
/* GLX-HAWTHORN-CASTLE-390: the sculpted Black Skeleton Castle seated on the real hawthorn_scrub
   crest of the 1:1 Firmament map, plus the Ancient Yew Elder boss shrine seated on the real
   yew_woods clearing. Real 1x1x1 Glencraft world blocks through the shared off-grid layer registry
   (window.__glxOffgridLayers), so it coexists with the spawn village and the Clansman keep.
   The Black Castle red sky / haze is centred on the hawthorn_scrub castle while this pack is on,
   and the old marker is put back on disable.
   Off-switches: ?noHawthornCastle390=1, window.__noHawthornCastle390, localStorage.glen_nohawthorncastle390 === '1'. */
(function glxHawthornCastle390(WIN) {
  'use strict';
  if (!WIN || WIN.__hawthornCastle390) return;

  var U = WIN.__hawthornCastle390 = {
    ver: 'glx-hawthorn-castle-390', enabled: 1, built: 0, building: 0, siteReady: 0, runs: 0, ticks: 0,
    site: null, yewSite: null, blocks: 0, castleBlocks: 0, shrineBlocks: 0, changed: 0,
    floorY: null, topY: null, shrineFloorY: null, shrineTopY: null, slices: 0, ms: 0,
    builtDuringLoading: false, restored: 0, err: null, liveDisabled: 0,
    drawCalls: 0, lights: 0, rafLoops: 0, skyMoved: 0, skyFrom: null, region: '', yewRegion: ''
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 200); }

  function isOff() {
    if (U.liveDisabled) return true;
    try { if (WIN.__noHawthornCastle390) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noHawthornCastle390=1/i.test(location.search || '')) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nohawthorncastle390') === '1') return true; } catch (_) {}
    return false;
  }
  function gv(name) {
    try { var v = (0, eval)(name); if (v !== undefined) return v; } catch (_) {}
    try { return WIN[name]; } catch (_) { return undefined; }
  }

  var W = 864, H = 128, D = 864, SEA = 41, world = null;
  var _getB = null, _CH = 26;
  function sync() {
    W = gv('W') || 864; H = gv('H') || 128; D = gv('D') || 864;
    var s = gv('SEA'); SEA = (typeof s === 'number') ? s : 41;
    world = gv('world') || null;
    var g = gv('getB'); _getB = typeof g === 'function' ? g : null;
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
  function hsh(x, z, s) { var v = Math.sin(x * 127.1 + z * 311.7 + (s || 0) * 74.7) * 43758.5453; return v - Math.floor(v); }

  /* ---------- blocks ---------- */
  var OBS = 189, BLK = 248, BAS = 193, DRK = 405, DEEP = 133, SLATE = 152, COBBLE = 12, SBRICK = 28, MOSSY = 29;
  var MAG = 208, LAVA = 52, ROT = 138, GLOW = 209, PLANK = 10, LOG = 8, YEW = 143, YEWLEAF = 240, BTHORN = 253, MOSS = 144, MOSSB = 401;
  function loadIds() {
    var T = gv('T') || {};
    function id(n, d) { return T[n] !== undefined ? T[n] : d; }
    OBS = id('OBSIDIAN', 189); BLK = id('BLACKSTONE', 248); BAS = id('BASALT', 193); DRK = id('DARKSTONE', 405);
    DEEP = id('DEEPSLATE', 133); SLATE = id('SLATE', 152); COBBLE = id('COBBLE', 12); SBRICK = id('STONEBRICK', 28); MOSSY = id('MOSSYBRICK', 29);
    MAG = id('MAGMA', 208); LAVA = id('LAVA', 52); ROT = id('ROTLOG', 138); GLOW = id('GLOWROCK', 209); PLANK = id('PLANKS', 10); LOG = id('LOG', 8);
    YEW = id('YEWLOG', 143); YEWLEAF = id('YEWLEAVES', 240); BTHORN = id('BLACKTHORNLEAVES', 253); MOSS = id('MOSS', 144); MOSSB = id('MOSSBLK', 401);
  }
  var PLANT = {};
  function plantish(b) {
    if (!b) return false;
    if (!PLANT._init) {
      [15, 16, 60, 61, 62, 134, 9, 146, 147, 148, 149, 215, 240, 250, 252, 253, 8, 135, 136, 137, 138, 139, 143].forEach(function (q) { PLANT[q] = 1; });
      try { var LF = gv('LEAFY'); if (LF) for (var i = 0; i < LF.length; i++) if (LF[i]) PLANT[LF[i]] = 1; } catch (_) {}
      try { var LG = gv('LOGGY'); if (LG) for (var j = 0; j < LG.length; j++) if (LG[j]) PLANT[LG[j]] = 1; } catch (_) {}
      PLANT._init = 1;
    }
    return !!PLANT[b];
  }

  /* ---------- shared idempotent off-grid layer registry ---------- */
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
            return f0.apply(this, arguments);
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
            try { return e0.apply(this, arguments); } finally { WIN.__glxOffgridIn--; }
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
                  var ev = e1.edits.get(ix + ',' + iy + ',' + iz);
                  if (ev !== undefined) return ev;
                }
                var q = offgridRead(ix, iy, iz);
                if (q >= 0) return q;
              }
            }
          }
          return g0(x, y, z);
        };
        for (var gk in g0) gf[gk] = g0[gk];
        gf.__glxOffgridV1 = 1;
        getB = gf;
        _getB = gf;
      }
    } catch (_) {}
    WIN.__glxOffgridHooksInstalled = 1;
  }
  function registerOffgridLayer(layer) {
    if (!WIN.__glxOffgridLayers) WIN.__glxOffgridLayers = [];
    var arr = WIN.__glxOffgridLayers;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === layer.id) { arr[i] = layer; ensureOffgridHooks(); return; }
    }
    arr.push(layer);
    ensureOffgridHooks();
  }
  function unregisterOffgridLayer(id) {
    var arr = WIN.__glxOffgridLayers;
    if (!arr) return;
    for (var i = arr.length - 1; i >= 0; i--) if (arr[i].id === id) arr.splice(i, 1);
  }

  /* ---------- terrain reads (natural, ignoring our own overlay) ---------- */
  function editMap() { try { var e = WIN.__c320; return e && e.edits ? e.edits : null; } catch (_) { return null; } }
  function rawGet(x, y, z) {
    if (y < 0 || y >= H) return 0;
    var em = editMap();
    if (em && em.size) { var ev = em.get(x + ',' + y + ',' + z); if (ev !== undefined) return ev; }
    if (inStored(x, z) && world) return world[(x * H + y) * D + z] || 0;
    try {
      var dm = WIN.__discMap364;
      if (dm && typeof dm.blockAt === 'function') { var b = dm.blockAt(x, y, z); if (typeof b === 'number') return b; }
    } catch (_) {}
    if (_getB) { try { return _getB(x, y, z) || 0; } catch (_) {} }
    return 0;
  }
  var NAT = new Map();
  function naturalTop(x, z) {
    var k = x + ',' + z;
    var c = NAT.get(k);
    if (c !== undefined) return c;
    try {
      var dm0 = WIN.__discMap364;
      if (dm0 && typeof dm0.sample === 'function' && typeof dm0.topYOf === 'function' && dm0.on !== 0) {
        var sm0 = dm0.sample(x, z);
        if (sm0 && !sm0.void) {
          var t0 = dm0.topYOf(sm0.h);
          NAT.set(k, t0);
          return t0;
        }
      }
    } catch (_) {}
    var top = SEA;
    var found = false;
    for (var y = Math.min(H - 2, 110); y >= 1; y--) {
      var b = rawGet(x, y, z);
      if (!b || plantish(b)) continue;
      top = y; found = true; break;
    }
    if (!found) {
      try { var dm = WIN.__discMap364; if (dm && dm.sample && dm.topYOf) top = dm.topYOf(dm.sample(x, z).h); } catch (_) {}
    }
    NAT.set(k, top);
    return top;
  }

  /* ---------- plan ---------- */
  var PLAN = new Map();   /* key -> block (0 = air) */
  var OWNER = new Map();  /* key -> 'c' | 'y' */
  var SITE_OF = {};
  function pk(x, y, z) { return x + ',' + y + ',' + z; }
  function plan(x, y, z, b, own) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (y < 1 || y > Math.min(H - 2, 88)) return;
    var k = pk(x, y, z);
    PLAN.set(k, b);
    OWNER.set(k, own);
  }
  function planned(x, y, z) { var v = PLAN.get(pk(x, y, z)); return v === undefined ? -1 : v; }

  function darkMix(x, y, z, s) {
    var h = hsh(x * 3 + y, z * 3 - y, s || 3);
    if (h > 0.88) return OBS;
    if (h > 0.70) return DRK;
    if (h < 0.08) return DEEP;
    return BLK;
  }
  function foundMix(x, y, z) {
    var h = hsh(x, z, y);
    if (h > 0.82) return OBS;
    if (h > 0.55) return DEEP;
    if (h > 0.28) return DRK;
    return BLK;
  }

  /* ================= BLACK CASTLE ================= */
  var CX = -574, CZ = 3920, FY = 64;
  function chooseCastleSite() {
    var dm = WIN.__discMap364;
    var bx = -744, bz = 4486;
    try {
      if (dm && typeof dm.hawthornCenter390 === 'function') {
        var hcC = dm.hawthornCenter390();
        if (hcC && isFinite(hcC[0]) && isFinite(hcC[1])) { bx = Math.round(hcC[0]); bz = Math.round(hcC[1]); }
      }
    } catch (_) {}
    U.placementMode = 'hawthorn_crest';
    CX = bx; CZ = bz;
    var mx2 = -99;
    for (var fx = -20; fx <= 20; fx++) for (var fz = -18; fz <= 22; fz++) { var tt = naturalTop(CX + fx, CZ + fz); if (tt > mx2) mx2 = tt; }
    FY = mx2;
    U.site = [CX, CZ];
    U.floorY = FY;
    try { U.region = String(dm.regionAt(CX, CZ) || ''); } catch (_) {}
    U.siteReady = 1;
  }

  function foundationColumn(x, z, topY, own, mat) {
    var nat = naturalTop(x, z);
    var bottom = Math.min(nat, topY) - 3;
    for (var y = bottom; y <= topY; y++) {
      var b = mat ? mat(x, y, z, topY) : foundMix(x, y, z);
      plan(x, y, z, b, own);
    }
  }

  function buildCastle() {
    var own = 'c';
    var x, z, y;
    /* 1. terraced plinth: bailey footprint lx -18..18, lz -16..18, floor FY.
       Outside the curtain, two battered terrace steps step down toward natural ground. */
    for (x = -22; x <= 22; x++) for (z = -20; z <= 24; z++) {
      var ax = Math.abs(x);
      var inside = ax <= 18 && z >= -16 && z <= 18;
      var wx = CX + x, wz = CZ + z;
      var nat = naturalTop(wx, wz);
      if (inside) {
        foundationColumn(wx, wz, FY, own, function (px, py, pz, top) {
          if (py === top) return darkMix(px, py, pz, 7);
          return foundMix(px, py, pz);
        });
        /* clear trees / scrub above the floor inside the bailey, including later live foliage */
        for (y = FY + 1; y <= 88; y++) plan(wx, y, wz, 0, own);
        if (nat > FY) for (y = FY + 1; y <= nat; y++) plan(wx, y, wz, 0, own);
      } else {
        /* terrace ring: level drops 1 per 2 blocks of distance outside the wall, never below natural */
        var dist = Math.max(ax - 18, z < -16 ? -16 - z : 0, z > 18 ? z - 18 : 0);
        if (dist < 1 || dist > 4) continue;
        var lvl = FY - Math.ceil(dist / 2);
        if (lvl <= nat) continue;
        foundationColumn(wx, wz, lvl, own, function (px, py, pz, top) { return py === top ? (hsh(px, pz, 4) > 0.7 ? MOSSY : DEEP) : foundMix(px, py, pz); });
      }
    }

    /* 2. curtain walls: 2 thick, top FY+7, crenellations */
    var wallTop = FY + 7;
    function isCurtain(x, z) {
      var ax = Math.abs(x);
      var onX = (ax === 17 || ax === 18) && z >= -16 && z <= 18;
      var onZ = (z === -15 || z === -16 || z === 17 || z === 18) && ax <= 18;
      return onX || onZ;
    }
    for (x = -18; x <= 18; x++) for (z = -16; z <= 18; z++) {
      if (!isCurtain(x, z)) continue;
      var gateGap = z >= 17 && x >= -2 && x <= 2;
      for (y = FY + 1; y <= wallTop; y++) {
        if (gateGap && y <= FY + 5 && x >= -1 && x <= 1) { plan(CX + x, y, CZ + z, 0, own); continue; }
        if (gateGap && y === FY + 6 && x === 0) { plan(CX + x, y, CZ + z, 0, own); continue; }
        plan(CX + x, y, CZ + z, darkMix(CX + x, y, CZ + z, 2), own);
      }
      /* crenels on the outer course */
      var outer = Math.abs(x) === 18 || z === -16 || z === 18;
      if (outer && ((x + z) & 1) === 0 && !(gateGap && Math.abs(x) <= 2)) plan(CX + x, wallTop + 1, CZ + z, OBS, own);
      /* crimson lancets in the curtain */
      if (outer && !gateGap && ((x + z) % 6 === 0) && !(Math.abs(x) >= 15 && (z <= -13 || z >= 15))) {
        plan(CX + x, FY + 4, CZ + z, MAG, own);
        plan(CX + x, FY + 5, CZ + z, MAG, own);
      }
    }
    /* gatehouse pointed arch trim */
    for (z = 17; z <= 18; z++) {
      plan(CX - 2, FY + 6, CZ + z, OBS, own); plan(CX + 2, FY + 6, CZ + z, OBS, own);
      plan(CX - 1, FY + 6, CZ + z, OBS, own); plan(CX + 1, FY + 6, CZ + z, OBS, own);
      plan(CX, FY + 7, CZ + z, OBS, own);
    }
    /* gatehouse flanking turrets */
    [[-5, 17], [5, 17]].forEach(function (p) { tower(p[0], p[1], 2, FY + 12, FY + 16, own); });

    /* 3. corner towers */
    [[-16, -14], [16, -14], [-16, 16], [16, 16]].forEach(function (p, i) { tower(p[0], p[1], 3, FY + 13, FY + 18 + (i % 2), own); });

    /* 4. central keep lx -6..6, lz -9..3 */
    var kx0 = -6, kx1 = 6, kz0 = -9, kz1 = 3;
    var keepTop = FY + 13;
    for (x = kx0; x <= kx1; x++) for (z = kz0; z <= kz1; z++) {
      var edge = x === kx0 || x === kx1 || z === kz0 || z === kz1;
      if (!edge) continue;
      for (y = FY + 1; y <= keepTop; y++) {
        var door = z === kz1 && x >= -1 && x <= 1 && y <= FY + 4;
        if (door) { plan(CX + x, y, CZ + z, 0, own); continue; }
        plan(CX + x, y, CZ + z, darkMix(CX + x, y, CZ + z, 5), own);
      }
    }
    /* keep lancets */
    for (z = kz0 + 2; z <= kz1 - 2; z += 3) {
      plan(CX + kx0, FY + 6, CZ + z, MAG, own); plan(CX + kx0, FY + 7, CZ + z, MAG, own);
      plan(CX + kx1, FY + 6, CZ + z, MAG, own); plan(CX + kx1, FY + 7, CZ + z, MAG, own);
    }
    for (x = kx0 + 2; x <= kx1 - 2; x += 3) { plan(CX + x, FY + 6, CZ + kz0, MAG, own); plan(CX + x, FY + 7, CZ + kz0, MAG, own); }
    /* keep roof: stepped slate, with opening for stair hatch at east */
    for (var rr = 0; rr <= 3; rr++) {
      for (x = kx0 - 1 + rr; x <= kx1 + 1 - rr; x++) for (z = kz0 - 1 + rr; z <= kz1 + 1 - rr; z++) {
        if (x === kx1 - 1 && z === 0 && rr === 0) continue;
        plan(CX + x, keepTop + 1 + rr, CZ + z, rr === 3 ? OBS : SLATE, own);
      }
    }
    /* great central needle spire */
    var spBase = keepTop + 5;
    spire(0, -3, spBase, Math.min(88, FY + 24), 5, own);
    /* keep corner pinnacles */
    [[kx0, kz0], [kx1, kz0], [kx0, kz1], [kx1, kz1]].forEach(function (p) { spire(p[0], p[1], keepTop + 1, keepTop + 6, 3, own); });

    /* interior: dark timber beams, hearth, throne */
    for (z = kz0 + 1; z <= kz1 - 1; z++) {
      plan(CX - 3, FY + 9, CZ + z, ROT, own);
      plan(CX + 3, FY + 9, CZ + z, ROT, own);
    }
    for (x = kx0 + 1; x <= kx1 - 1; x++) plan(CX + x, FY + 10, CZ - 3, ROT, own);
    /* hearth on west wall inside */
    plan(CX + kx0 + 1, FY + 1, CZ - 3, MAG, own);
    plan(CX + kx0 + 1, FY + 2, CZ - 3, MAG, own);
    plan(CX + kx0 + 1, FY + 1, CZ - 4, BLK, own); plan(CX + kx0 + 1, FY + 1, CZ - 2, BLK, own);
    plan(CX + kx0 + 1, FY + 3, CZ - 3, OBS, own);
    /* throne dais at north end */
    for (x = -1; x <= 1; x++) plan(CX + x, FY + 1, CZ + kz0 + 1, OBS, own);
    plan(CX, FY + 2, CZ + kz0 + 1, DRK, own);
    plan(CX, FY + 3, CZ + kz0 + 1, OBS, own);
    /* glowrock lanterns inside hall */
    [[-4, -6], [4, -6], [-4, 1], [4, 1]].forEach(function (g) {
      plan(CX + g[0], FY + 6, CZ + g[1], GLOW, own);
      plan(CX + g[0], FY + 7, CZ + g[1], ROT, own);
      plan(CX + g[0], FY + 8, CZ + g[1], ROT, own);
      plan(CX + g[0], FY + 9, CZ + g[1], ROT, own);
    });

    /* 5. stairwell to gallery and battlement: east side of keep interior, steps of 1 */
    /* stair climbs from FY+1 along z inside east wall x = kx1-1, going north, then onto wall walk */
    var sx = kx1 - 1;
    var stepY = FY;
    for (var s = 0; s < 7; s++) {
      stepY = FY + 1 + s;
      var sz = kz1 - 1 - s;
      for (y = FY + 1; y <= stepY; y++) plan(CX + sx, y, CZ + sz, DEEP, own);
    }
    /* gallery platform at FY+7 across north interior */
    for (x = kx0 + 1; x <= kx1 - 1; x++) for (z = kz0 + 1; z <= kz0 + 2; z++) plan(CX + x, FY + 7, CZ + z, PLANK, own);
    /* continue stair from gallery up to keep roof edge / battlement: use west interior */
    for (s = 0; s < 6; s++) {
      var yy = FY + 8 + s;
      var zz = kz0 + 2 + s;
      if (zz > kz1 - 1) break;
      for (y = FY + 8; y <= yy; y++) plan(CX + kx0 + 1, y, CZ + zz, DEEP, own);
    }

    /* wall-walk access stair inside courtyard, east curtain inner face */
    for (s = 0; s < 7; s++) {
      var wy2 = FY + 1 + s;
      var wz2 = 6 - s;
      for (y = FY + 1; y <= wy2; y++) plan(CX + 16, y, CZ + wz2, DEEP, own);
    }

    /* 6. courtyard details: lava fissure strips, dead hawthorns, lantern posts */
    for (z = 6; z <= 14; z++) { plan(CX - 12, FY, CZ + z, LAVA, own); plan(CX + 12, FY, CZ + z, MAG, own); }
    lantern(-4, 14, FY, own);
    lantern(4, 14, FY, own);
    lantern(-8, -12, FY, own);
    lantern(8, -12, FY, own);

    /* 7. stepped approach from the south, step <= 1, 5 wide */
    var prev = FY;
    for (z = 19; z <= 46; z++) {
      var natc = naturalTop(CX, CZ + z);
      var want = prev;
      if (want > natc + 1) want = Math.max(natc, prev - 1);
      if (want < natc) want = natc;
      if (want > prev) want = prev; /* never climb above previous when descending */
      /* keep step <= 1 */
      if (prev - want > 1) want = prev - 1;
      for (x = -2; x <= 2; x++) {
        var natx = naturalTop(CX + x, CZ + z);
        var lvl = want;
        if (lvl < natx) lvl = natx;
        foundationColumn(CX + x, CZ + z, lvl, own, function (px, py, pz, top) {
          if (py === top) return (Math.abs(px - CX) === 2) ? OBS : (hsh(px, pz, 9) > 0.6 ? DEEP : BLK);
          return foundMix(px, py, pz);
        });
        for (y = lvl + 1; y <= lvl + 3; y++) { var pb = rawGet(CX + x, y, CZ + z); if (pb && plantish(pb)) plan(CX + x, y, CZ + z, 0, own); }
      }
      prev = want;
      if (want <= natc && z > 24) break;
    }
    /* approach lanterns */
    var lz1 = CZ + 24;
    lantern(-4, 24, FY, own);
    lantern(4, 24, FY, own);

    /* 8. gnarled deadwood and thorny scrub framing the bailey */
    var trees = [[-26, 8], [26, 6], [-25, -12], [25, -14], [-14, 28], [15, 27], [-28, 20], [28, -2]];
    trees.forEach(function (p, i) { deadTree(CX + p[0], CZ + p[1], 6 + (i % 3), i, own); });
    var scrubs = [[-23, 2], [23, 1], [-22, -18], [22, -18], [-9, 26], [9, 26], [-20, 22], [20, 22]];
    scrubs.forEach(function (p, i) { scrub(CX + p[0], CZ + p[1], i, own); });
  }

  function tower(lx, lz, rad, top, tip, own) {
    var x, z, y;
    for (x = lx - rad; x <= lx + rad; x++) for (z = lz - rad; z <= lz + rad; z++) {
      var ax = Math.abs(x - lx), az = Math.abs(z - lz);
      if (ax === rad && az === rad) continue; /* chamfer corners */
      var edge = ax === rad || az === rad || (rad >= 3 && ax === rad - 0 && false);
      var shell = ax >= rad - 0 && (ax === rad || az === rad);
      shell = (ax === rad || az === rad);
      /* foundation down */
      foundationColumn(CX + x, CZ + z, FY, own);
      if (!shell) {
        /* solid core base, hollow above FY+2 for corner towers? keep solid for silhouette strength except door */
        for (y = FY + 1; y <= FY + 1; y++) plan(CX + x, y, CZ + z, DEEP, own);
      }
      for (y = FY + 1; y <= top; y++) {
        if (!shell && y > FY + 1) continue;
        plan(CX + x, y, CZ + z, darkMix(CX + x, y, CZ + z, 8), own);
      }
      if (shell && ((x + z) & 1) === 0) plan(CX + x, top + 1, CZ + z, OBS, own);
    }
    /* lancet */
    plan(CX + lx, FY + 6, CZ + lz + rad, MAG, own);
    plan(CX + lx, FY + 7, CZ + lz + rad, MAG, own);
    spire(lx, lz, top + 1, Math.min(88, tip), rad * 2 - 1, own);
  }
  function spire(lx, lz, y0, y1, baseW, own) {
    var h = y1 - y0 + 1;
    if (h < 1) return;
    for (var y = y0; y <= y1; y++) {
      var t = (y - y0) / Math.max(1, h - 1);
      var w = Math.max(1, Math.round(baseW * (1 - t)));
      var r = Math.floor(w / 2);
      for (var x = lx - r; x <= lx + r; x++) for (var z = lz - r; z <= lz + r; z++) {
        if (w >= 5 && Math.abs(x - lx) === r && Math.abs(z - lz) === r) continue;
        plan(CX + x, y, CZ + z, (y === y1 || ((x + z + y) % 5 === 0)) ? OBS : BLK, own);
      }
    }
  }
  function lantern(lx, lz, base, own, localZ) {
    var wz = localZ ? CZ + lz : CZ + lz;
    var nat = naturalTop(CX + lx, wz);
    var b = nat;
    plan(CX + lx, b + 1, wz, ROT, own);
    plan(CX + lx, b + 2, wz, ROT, own);
    plan(CX + lx, b + 3, wz, GLOW, own);
    plan(CX + lx, b + 4, wz, OBS, own);
  }
  function deadTree(x, z, h, salt, own) {
    var nat = naturalTop(x, z);
    if (nat <= SEA + 1) return;
    var dx = 0, dz = 0;
    plan(x, nat, z, ROT, own);
    for (var y = 1; y <= h; y++) {
      plan(x + dx, nat + y, z + dz, ROT, own);
      if (y === 2 || y === 4) {
        dx += (salt % 2 ? 1 : -1);
        plan(x + dx, nat + y, z + dz, ROT, own);
      }
      if (y === 3) {
        dz += (salt % 3 ? 1 : -1);
        plan(x + dx, nat + y, z + dz, ROT, own);
      }
    }
    var tx = x + dx, tz = z + dz, ty = nat + h;
    plan(tx + 1, ty, tz, ROT, own); plan(tx + 2, ty, tz, ROT, own); plan(tx + 2, ty + 1, tz, ROT, own);
    plan(tx - 1, ty, tz, ROT, own); plan(tx - 2, ty, tz, ROT, own); plan(tx - 2, ty + 1, tz + 1, ROT, own); plan(tx - 2, ty, tz + 1, ROT, own);
    plan(tx, ty, tz + 1, ROT, own); plan(tx, ty + 1, tz + 1, ROT, own);
    plan(tx, ty, tz - 1, ROT, own); plan(tx, ty + 1, tz - 1, ROT, own);
    plan(x + 1, nat + 1, z, ROT, own); plan(x - 1, nat + 1, z + 1, ROT, own); plan(x, nat + 1, z - 1, ROT, own);
  }
  function scrub(x, z, salt, own) {
    var nat = naturalTop(x, z);
    if (nat <= SEA + 1) return;
    plan(x, nat + 1, z, ROT, own);
    plan(x + 1, nat + 1, z, BTHORN, own);
    plan(x - 1, nat + 1, z + 1, BTHORN, own);
    plan(x, nat + 1, z - 1, BTHORN, own);
    plan(x, nat + 2, z, BTHORN, own);
    if (salt % 2) plan(x + 1, nat + 2, z + 1, BTHORN, own);
  }

  /* ================= YEW ELDER SHRINE ================= */
  var YX = 857, YZ = 3758, YF = 47;
  function chooseYewSite() {
    var dm = WIN.__discMap364;
    var bx = 872, bz = 3773;
    try {
      if (dm && typeof dm.center === 'function' && typeof dm.scale === 'function') {
        var c0 = dm.center(), s0 = dm.scale();
        bx = Math.round(c0[0] + 498.0859375 * s0);
        bz = Math.round(c0[1] + 886.8359375 * s0);
      }
    } catch (_) {}
    YX = bx; YZ = bz;
    var mxB = -99;
    for (var fxB = -22; fxB <= 22; fxB++) for (var fzB = -22; fzB <= 26; fzB++) { var ttB = naturalTop(YX + fxB, YZ + fzB); if (ttB > mxB) mxB = ttB; }
    YF = mxB;
    U.yewSite = [YX, YZ];
    U.shrineFloorY = YF;
    try { U.yewRegion = String(dm.regionAt(YX, YZ) || ''); } catch (_) {}
    return;
    var bxScan = 857, bzScan = 3758;
    try {
      if (dm && typeof dm.regionAt === 'function') {
        var sx = 0, sz = 0, n = 0;
        for (var x = -200; x <= 1800; x += 8) for (var z = 2800; z <= 4700; z += 8) {
          if (dm.regionAt(x, z) !== 'yew_woods') continue;
          sx += x; sz += z; n++;
        }
        if (n) {
          var cx = Math.round(sx / n), cz = Math.round(sz / n);
          var best = null, bd = 1e9;
          for (var dx = -80; dx <= 80; dx += 4) for (var dz = -80; dz <= 80; dz += 4) {
            var px = cx + dx, pz = cz + dz;
            if (dm.regionAt(px, pz) !== 'yew_woods') continue;
            var mn = 99, mx = -99, wet = 0;
            for (var ax = -24; ax <= 24; ax += 6) for (var az = -24; az <= 24; az += 6) {
              if (dm.regionAt(px + ax, pz + az) !== 'yew_woods') wet++;
              var t = dm.topYOf(dm.sample(px + ax, pz + az).h);
              if (t <= SEA + 1) wet++;
              mn = Math.min(mn, t); mx = Math.max(mx, t);
            }
            if (wet || mx - mn > 2) continue;
            var d = Math.hypot(dx, dz);
            if (d < bd) { bd = d; best = [px, pz]; }
          }
          if (best) { bx = best[0]; bz = best[1]; }
          else { bx = cx; bz = cz; }
        }
      }
    } catch (e) { ERR('yewsite', e); }
    YX = bx; YZ = bz;
    var mx2 = -99;
    for (var fx = -22; fx <= 22; fx++) for (var fz = -22; fz <= 26; fz++) { var tt = naturalTop(YX + fx, YZ + fz); if (tt > mx2) mx2 = tt; }
    YF = mx2;
    U.yewSite = [YX, YZ];
    U.shrineFloorY = YF;
    try { U.yewRegion = String(dm.regionAt(YX, YZ) || ''); } catch (_) {}
  }
  function yewStone(x, y, z) {
    var h = hsh(x, z, y);
    if (h > 0.72) return MOSSY;
    if (h > 0.42) return SBRICK;
    if (h > 0.2) return COBBLE;
    return DEEP;
  }
  function buildShrine() {
    var own = 'y';
    var x, z, y;
    /* clearing floor: blend to natural, fill foundations 3 deep, clear trees */
    for (x = -24; x <= 24; x++) for (z = -24; z <= 30; z++) {
      var r = Math.hypot(x, z);
      if (r > 24 && !(z > 20 && Math.abs(x) <= 3)) continue;
      var wx = YX + x, wz = YZ + z;
      var nat = naturalTop(wx, wz);
      var lvl = YF;
      if (r > 20) {
        /* blend ring: step toward natural */
        lvl = YF - Math.floor((r - 20) / 2);
        if (lvl < nat) lvl = nat;
      }
      var bottom = Math.min(nat, lvl) - 3;
      for (y = bottom; y <= lvl; y++) {
        var b;
        if (y === lvl) b = (r < 18 && hsh(wx, wz, 2) > 0.55) ? MOSS : (hsh(wx, wz, 3) > 0.5 ? MOSSY : yewStone(wx, y, wz));
        else b = yewStone(wx, y, wz);
        if (y === lvl && r > 20) b = rawGet(wx, nat, wz) || MOSS;
        plan(wx, y, wz, b, own);
      }
      var topClear = Math.max(nat, lvl) + 18;
      for (y = lvl + 1; y <= 88; y++) plan(wx, y, wz, 0, own);
    }
    /* ceremonial path from south */
    for (z = 8; z <= 28; z++) for (x = -1; x <= 1; x++) {
      var natp = naturalTop(YX + x, YZ + z);
      var lvl2 = Math.max(YF, natp);
      plan(YX + x, lvl2, YZ + z, (x === 0) ? SBRICK : MOSSY, own);
    }
    /* 12 menhirs */
    for (var i = 0; i < 12; i++) {
      var ang = i / 12 * Math.PI * 2 + 0.26;
      if (Math.abs(Math.sin(ang) - 1) < 0.2) continue; /* leave south gap for portal */
      var mx = Math.round(Math.cos(ang) * 16), mz = Math.round(Math.sin(ang) * 16);
      var hgt = 10 + (i % 4);
      menhir(mx, mz, hgt, i, own);
    }
    /* 4 trilithon portals */
    trilithon(0, -16, 'x', 12, own);
    trilithon(-16, 0, 'z', 11, own);
    trilithon(16, 0, 'z', 11, own);
    trilithon(0, 22, 'x', 16, own, true);
    /* low broken ring wall */
    for (i = 0; i < 48; i++) {
      var a2 = i / 48 * Math.PI * 2;
      if (i % 4 === 0) continue;
      var rx = Math.round(Math.cos(a2) * 18), rz = Math.round(Math.sin(a2) * 18);
      if (Math.abs(rx) <= 2 && rz > 14) continue;
      plan(YX + rx, YF + 1, YZ + rz, hsh(rx, rz, 6) > 0.5 ? MOSSY : MOSSB, own);
    }
    /* dais */
    for (x = -5; x <= 5; x++) for (z = -5; z <= 5; z++) {
      var d = Math.hypot(x, z);
      if (d <= 5.2) plan(YX + x, YF + 1, YZ + z, d > 4.2 ? MOSSY : yewStone(YX + x, YF + 1, YZ + z), own);
      if (d <= 3.2) plan(YX + x, YF + 2, YZ + z, d > 2.3 ? MOSSB : MOSSY, own);
    }
    /* altar */
    plan(YX - 1, YF + 3, YZ, YEW); plan(YX + 1, YF + 3, YZ, YEW);
    plan(YX - 1, YF + 3, YZ, YEW, own); plan(YX + 1, YF + 3, YZ, YEW, own);
    for (x = -1; x <= 1; x++) plan(YX + x, YF + 4, YZ, SBRICK, own);
    plan(YX, YF + 4, YZ, 75, own);
    /* roots */
    [[-2, 1], [2, 1], [0, -2], [-3, -1], [3, -1]].forEach(function (p) { plan(YX + p[0], YF + 2, YZ + p[1], YEW, own); plan(YX + p[0], YF + 3, YZ + p[1], YEW, own); });
    /* rune ring */
    for (i = 0; i < 8; i++) {
      var ra = i / 8 * Math.PI * 2;
      plan(YX + Math.round(Math.cos(ra) * 6), YF + 1, YZ + Math.round(Math.sin(ra) * 6), i % 2 ? YEWLEAF : 75, own);
    }
    /* sentinels */
    [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(function (p, k) { sentinel(p[0], p[1], k, own); });
    /* steps onto dais: south side step blocks so climb is step 1 */
    plan(YX, YF + 1, YZ + 6, MOSSY, own);
  }
  function menhir(lx, lz, hgt, salt, own) {
    var nat = naturalTop(YX + lx, YZ + lz);
    var base = Math.max(YF, nat);
    for (var y = base - 4; y <= base + hgt; y++) {
      plan(YX + lx, y, YZ + lz, y > base + hgt - 2 && hsh(lx, lz, y) > 0.5 ? MOSSB : yewStone(YX + lx, y, YZ + lz), own);
      if (y > base + 2 && y < base + hgt - 1) plan(YX + lx + (salt % 2 ? 1 : -1), y, YZ + lz, yewStone(YX + lx, y, YZ + lz), own);
    }
    plan(YX + lx, base + hgt + 1, YZ + lz, MOSSB, own);
  }
  function trilithon(lx, lz, axis, hgt, own, grand) {
    var gap = grand ? 3 : 2;
    var posts = [-gap - 1, gap + 1];
    posts.forEach(function (p) {
      for (var y = YF - 4; y <= YF + hgt; y++) {
        var x = axis === 'x' ? lx + p : lx;
        var z = axis === 'x' ? lz : lz + p;
        plan(YX + x, y, YZ + z, yewStone(YX + x, y, YZ + z), own);
        var x2 = axis === 'x' ? x : x + 1;
        var z2 = axis === 'x' ? z + 1 : z;
        plan(YX + x2, y, YZ + z2, yewStone(YX + x2, y, YZ + z2), own);
      }
    });
    for (var t = -gap - 1; t <= gap + 1; t++) {
      var lx2 = axis === 'x' ? lx + t : lx;
      var lz2 = axis === 'x' ? lz : lz + t;
      plan(YX + lx2, YF + hgt + 1, YZ + lz2, MOSSY, own);
      plan(YX + (axis === 'x' ? lx2 : lx2 + 1), YF + hgt + 1, YZ + (axis === 'x' ? lz2 + 1 : lz2), SBRICK, own);
    }
    plan(YX + lx, YF + hgt + 2, YZ + lz, MOSSB, own);
  }
  function sentinel(lx, lz, salt, own) {
    var base = YF;
    for (var y = 1; y <= 14; y++) {
      plan(YX + lx, base + y, YZ + lz, YEW, own);
      if (y < 4) { plan(YX + lx + 1, base + y, YZ + lz, YEW, own); plan(YX + lx, base + y, YZ + lz + 1, YEW, own); }
    }
    for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) + Math.abs(dz) > 3) continue;
      plan(YX + lx + dx, base + 13, YZ + lz + dz, YEWLEAF, own);
      if (Math.abs(dx) + Math.abs(dz) <= 2) plan(YX + lx + dx, base + 14, YZ + lz + dz, YEWLEAF, own);
    }
    plan(YX + lx, base + 15, YZ + lz, YEWLEAF, own);
    plan(YX + lx + 1, base + 11, YZ + lz, YEW, own); plan(YX + lx + 2, base + 11, YZ + lz, YEW, own);
    plan(YX + lx - 1, base + 10, YZ + lz, YEW, own); plan(YX + lx - 2, base + 10, YZ + lz, YEW, own); plan(YX + lx - 2, base + 10, YZ + lz + 1, YEW, own);
    /* roots */
    plan(YX + lx + 1, base + 1, YZ + lz - 1, YEW, own);
    plan(YX + lx - 1, base + 1, YZ + lz, YEW, own);
  }

  function supportDecor() {
    var adds = [];
    PLAN.forEach(function (v, k) {
      if (!v) return;
      if (v !== ROT && v !== BTHORN && v !== YEW && v !== YEWLEAF) return;
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      var own = OWNER.get(k);
      var nat = naturalTop(x, z);
      if (y <= nat + 1) return;
      if (own === 'c' && y >= FY + 5 && Math.abs(x - CX) <= 16 && z >= CZ - 14 && z <= CZ + 16) return;
      var below = planned(x, y - 1, z);
      if (below > 0) return;
      if (below < 0 && rawGet(x, y - 1, z)) return;
      /* drop a short stem down to the ground so roots and scrub never hang */
      for (var yy = y - 1; yy > nat; yy--) adds.push([x, yy, z, v === BTHORN ? ROT : v, own]);
    });
    for (var i = 0; i < adds.length; i++) plan(adds[i][0], adds[i][1], adds[i][2], adds[i][3], adds[i][4]);
  }

  /* ---------- overlay layers ---------- */
  var LAYERS = {};
  function makeLayer(id, x0, z0, w, d) {
    var L = { id: id, x0: x0, z0: z0, w: w, h: 92, d: d, buf: new Int16Array(w * 92 * d), top: new Int16Array(w * d), active: 0, world: world };
    L.buf.fill(-1); L.top.fill(-1);
    LAYERS[id] = L;
    return L;
  }
  function layerSet(L, x, y, z, v) {
    var lx = x - L.x0, lz = z - L.z0;
    if (lx < 0 || lx >= L.w || lz < 0 || lz >= L.d || y < 0 || y >= L.h) return;
    L.buf[(lx * L.h + y) * L.d + lz] = v;
    if (v > 0) {
      var ci = lx * L.d + lz;
      if (y > L.top[ci]) L.top[ci] = y;
    }
  }
  function layerObj(L) {
    return {
      id: L.id,
      minX: L.x0, maxX: L.x0 + L.w - 1, minZ: L.z0, maxZ: L.z0 + L.d - 1, minY: 0, maxY: L.h - 1,
      read: function (xi, yi, zi) {
        if (!L.active || L.world !== world) return -1;
        var lx = xi - L.x0, lz = zi - L.z0;
        if (lx < 0 || lx >= L.w || lz < 0 || lz >= L.d || yi < 0 || yi >= L.h) return -1;
        return L.buf[(lx * L.h + yi) * L.d + lz];
      },
      topAt: function (xi, zi) {
        if (!L.active || L.world !== world) return -1;
        var lx = xi - L.x0, lz = zi - L.z0;
        if (lx < 0 || lx >= L.w || lz < 0 || lz >= L.d) return -1;
        return L.top[lx * L.d + lz];
      }
    };
  }

  /* ---------- chunk rebuild (shared queue) ---------- */
  var TOUCH = {};
  function addC324Chunk(set, x, z) {
    var C = _CH;
    var cx = Math.floor(x / C), cz = Math.floor(z / C);
    var lx = x - cx * C, lz = z - cz * C;
    set.add(cx + ',' + cz);
    if (lx === 0) set.add((cx - 1) + ',' + cz);
    else if (lx === C - 1) set.add((cx + 1) + ',' + cz);
    if (lz === 0) set.add(cx + ',' + (cz - 1));
    else if (lz === C - 1) set.add(cx + ',' + (cz + 1));
  }
  function rebuildC324Chunks(chunkSet, syncMode) {
    try {
      var c = WIN.__c324;
      if (!c) return;
      var list = [];
      chunkSet.forEach(function (ck) { list.push(ck); });
      if (!list.length) return;
      var P0 = gv('P');
      var Csz = gv('CH') || _CH || 26;
      var pcx = P0 ? Math.floor(P0.x / Csz) : 0;
      var pcz = P0 ? Math.floor(P0.z / Csz) : 0;
      var rn = (typeof c.RN === 'function') ? c.RN() : 4;
      if (!rn || rn < 3) rn = 4;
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
      if (c.dirty && typeof c.dirty.add === 'function') for (var ok in outRange) c.dirty.add(ok);
      if (!inRange.length) return;
      if (typeof c.mesh !== 'function') {
        for (var fi = 0; fi < inRange.length; fi++) {
          clearChunkSlabs(inRange[fi][3]);
          if (c.dirty && typeof c.dirty.add === 'function') c.dirty.add(inRange[fi][3]);
        }
        return;
      }
      var f1 = WIN.__c321;
      var ax0 = (f1 && f1.ax != null) ? f1.ax : 2;
      var piv0 = ax0 === 2 ? [0, 0, 0] : ((f1 && f1.piv) ? f1.piv.slice() : [0, 0, 0]);
      var band0 = (typeof c.band === 'number') ? c.band : (Math.floor(Math.min(SEA - 12, (P0 ? P0.y : SEA + 10) - 40) / 8) * 8);
      if (syncMode) {
        for (var si = 0; si < inRange.length; si++) {
          clearChunkSlabs(inRange[si][3]);
          if (c.dirty && typeof c.dirty.delete === 'function') c.dirty.delete(inRange[si][3]);
          try { c.mesh(ax0, piv0, inRange[si][1], inRange[si][2], band0); } catch (_) {}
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
        } else if (!qSeen[itA[3]]) { qSeen[itA[3]] = 1; Q.items.push(itA); }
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
            if (d1 > rn1) { clearChunkSlabs(it[3]); if (c.dirty && typeof c.dirty.add === 'function') c.dirty.add(it[3]); continue; }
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
    } catch (e) { ERR('mesh', e); }
  }

  /* ---------- commit ---------- */
  var ORIG = new Map(); /* stored-world journal */
  var QUEUE = [];
  function planAll() {
    PLAN = new Map(); OWNER = new Map(); NAT = new Map();
    sync(); loadIds();
    chooseCastleSite();
    chooseYewSite();
    buildCastle();
    buildShrine();
    supportDecor();
    QUEUE = [];
    PLAN.forEach(function (v, k) { QUEUE.push([k, v, OWNER.get(k)]); });
  }
  function commitOne(item, c324) {
    var k = item[0], v = item[1];
    var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
    if (inStored(x, z) && world) {
      var idx = (x * H + y) * D + z;
      if (!ORIG.has(k)) ORIG.set(k, world[idx]);
      world[idx] = v;
      try { var md = gv('markDirty'); if (typeof md === 'function') md(x, z); } catch (_) {}
      return;
    }
    var L = item[2] === 'y' ? LAYERS.hc390y : LAYERS.hc390;
    if (!L) return;
    layerSet(L, x, y, z, v);
    addC324Chunk(c324, x, z);
  }
  function finishCommit(c324, syncMode) {
    ['hc390', 'hc390y'].forEach(function (id) {
      var L = LAYERS[id];
      if (!L) return;
      L.active = 1; L.world = world;
      /* recompute tops */
      L.top.fill(-1);
      for (var lx = 0; lx < L.w; lx++) for (var lz = 0; lz < L.d; lz++) {
        for (var y = L.h - 1; y >= 0; y--) {
          if (L.buf[(lx * L.h + y) * L.d + lz] > 0) { L.top[lx * L.d + lz] = y; break; }
        }
      }
      registerOffgridLayer(layerObj(L));
    });
    if (c324 && c324.size) rebuildC324Chunks(c324, syncMode);
    var cb = 0, sb = 0, top = 0, stop = 0;
    PLAN.forEach(function (v, k) {
      var y = +k.split(',')[1];
      if (OWNER.get(k) === 'y') { sb++; if (v && y > stop) stop = y; }
      else { cb++; if (v && y > top) top = y; }
    });
    U.castleBlocks = cb; U.shrineBlocks = sb; U.blocks = cb + sb; U.changed = PLAN.size;
    U.topY = top; U.shrineTopY = stop;
    U.built = 1; U.building = 0; U.runs++;
    wireSky(true);
  }
  var job = null, sliceTimer = 0;
  function startBuild(syncMode) {
    if (U.built || isOff()) return U.built;
    if (loadingScreenActive()) { U.builtDuringLoading = false; return 0; }
    if (job) {
      if (syncMode) { while (job && job.i < QUEUE.length) commitSlice(true); }
      return U.built;
    }
    U.building = 1;
    var t0 = performance.now();
    if (loadingScreenActive()) U.builtDuringLoading = true;
    planAll();
    makeLayer('hc390', CX - 40, CZ - 36, 80, 96);
    makeLayer('hc390y', YX - 32, YZ - 32, 64, 70);
    job = { i: 0, c324: new Set(), t0: t0 };
    if (syncMode) { while (job) commitSlice(true); U.ms = Math.round(performance.now() - t0); return U.built; }
    sliceTimer = WIN.setTimeout(pump, 0);
    return 0;
  }
  function commitSlice(syncMode) {
    if (!job) return;
    var tS = performance.now(), n = 0;
    while (job.i < QUEUE.length) {
      commitOne(QUEUE[job.i++], job.c324);
      n++;
      if (!syncMode && (n & 127) === 0 && performance.now() - tS >= 10) break;
    }
    U.slices++;
    if (job.i >= QUEUE.length) {
      var c324 = job.c324, t0 = job.t0;
      job = null;
      finishCommit(c324, syncMode);
      U.ms = Math.round(performance.now() - t0);
    }
  }
  function pump() {
    sliceTimer = 0;
    if (!job || isOff()) { job = null; U.building = 0; return; }
    try { commitSlice(false); } catch (e) { ERR('slice', e); job = null; U.building = 0; return; }
    if (job) sliceTimer = WIN.setTimeout(pump, 4);
  }

  /* ---------- red sky marker ---------- */
  var SKYSAVE = null;
  function blackEntries() {
    var out = [];
    try { var cs = gv('g9castles'); if (cs && cs.length) for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i][0] === 'black') out.push(cs[i]); } catch (_) {}
    return out;
  }
  function wireSky(on) {
    try {
      var dm = WIN.__discMap364;
      if (on) {
        if (!SKYSAVE) {
          SKYSAVE = { entries: [], blackAt: dm ? dm.blackAt : undefined, gb6: null, inserted: null, list: null };
          blackEntries().forEach(function (c) { SKYSAVE.entries.push([c, c[1], c[2]]); });
          try { if (WIN.__gb6 && WIN.__gb6.OS && WIN.__gb6.OS.black) SKYSAVE.gb6 = [WIN.__gb6.OS.black.X, WIN.__gb6.OS.black.Z]; } catch (_) {}
        }
        var list = null;
        try { list = gv('g9castles'); } catch (_) {}
        if (list && list.length !== undefined) {
          var found = blackEntries();
          if (!found.length) {
            var ins = ['black', CX, CZ];
            list.push(ins);
            SKYSAVE.inserted = ins;
            SKYSAVE.list = list;
          } else found.forEach(function (c) { c[1] = CX; c[2] = CZ; });
        }
        if (dm) dm.blackAt = [CX, CZ];
        try { if (WIN.__gb6 && WIN.__gb6.OS && WIN.__gb6.OS.black) { WIN.__gb6.OS.black.X = CX; WIN.__gb6.OS.black.Z = CZ; } } catch (_) {}
        U.skyMoved = 1;
        U.blackAt = [CX, CZ];
        U.skyFrom = SKYSAVE.entries.length ? [SKYSAVE.entries[0][1], SKYSAVE.entries[0][2]] : (SKYSAVE.blackAt || null);
      } else if (SKYSAVE) {
        SKYSAVE.entries.forEach(function (e) { e[0][1] = e[1]; e[0][2] = e[2]; });
        if (SKYSAVE.inserted && SKYSAVE.list) {
          var ix = SKYSAVE.list.indexOf(SKYSAVE.inserted);
          if (ix >= 0) SKYSAVE.list.splice(ix, 1);
        }
        if (dm) { if (SKYSAVE.blackAt === undefined) { try { delete dm.blackAt; } catch (_) { dm.blackAt = undefined; } } else dm.blackAt = SKYSAVE.blackAt; }
        try { if (SKYSAVE.gb6 && WIN.__gb6 && WIN.__gb6.OS && WIN.__gb6.OS.black) { WIN.__gb6.OS.black.X = SKYSAVE.gb6[0]; WIN.__gb6.OS.black.Z = SKYSAVE.gb6[1]; } } catch (_) {}
        SKYSAVE = null;
        U.skyMoved = 0;
        U.blackAt = null;
      }
    } catch (e) { ERR('sky', e); }
  }
  function holdSky() {
    if (!U.built || !U.skyMoved || isOff()) return;
    try {
      var dm = WIN.__discMap364;
      if (dm && (!dm.blackAt || dm.blackAt[0] !== CX || dm.blackAt[1] !== CZ)) dm.blackAt = [CX, CZ];
      var held = blackEntries();
      if (!held.length) {
        try {
          var gl = gv('g9castles');
          if (gl && typeof gl.push === 'function') {
            var ins2 = ['black', CX, CZ];
            gl.push(ins2);
            if (SKYSAVE) { SKYSAVE.inserted = ins2; SKYSAVE.list = gl; }
          }
        } catch (_) {}
      } else held.forEach(function (c) { if (c[1] !== CX || c[2] !== CZ) { c[1] = CX; c[2] = CZ; } });
      try { if (WIN.__gb6 && WIN.__gb6.OS && WIN.__gb6.OS.black && (WIN.__gb6.OS.black.X !== CX || WIN.__gb6.OS.black.Z !== CZ)) { WIN.__gb6.OS.black.X = CX; WIN.__gb6.OS.black.Z = CZ; } } catch (_) {}
      U.blackAt = [CX, CZ];
    } catch (_) {}
  }
  function moveMist() {
    try {
      if (!U.skyMoved || !isBrowserEnv()) return;
      var sc = gv('scene');
      if (!sc || !sc.children) return;
      var ch = sc.children;
      for (var i = 0; i < ch.length; i++) {
        var o = ch[i];
        if (!o || !o.isSprite || !o.userData || o.userData.r === undefined || o.renderOrder !== 4) continue;
        var u = o.userData;
        var tx = CX + Math.cos(u.a || 0) * u.r, tz = CZ + Math.sin(u.a || 0) * u.r;
        if (Math.hypot(o.position.x - CX, o.position.z - CZ) > 90) o.position.set(tx, o.position.y, tz);
      }
    } catch (_) {}
  }

  /* ---------- lifecycle ---------- */
  function worldReady() {
    try { if (typeof gv('started') !== 'undefined' && !gv('started')) return false; } catch (_) {}
    if (loadingScreenActive()) return false;
    if (!gv('world')) return false;
    try { var dm = WIN.__discMap364; if (dm && dm.on !== 0 && W >= 600 && !dm.sample) return false; } catch (_) {}
    return true;
  }
  var forced = 0;
  function playerNear() {
    try {
      var P = gv('P');
      if (!P) return false;
      if (U.site && Math.hypot(P.x - CX, P.z - CZ) <= 180) return true;
      if (U.yewSite && Math.hypot(P.x - YX, P.z - YZ) <= 180) return true;
      return false;
    } catch (_) { return false; }
  }
  function tick() {
    U.ticks++;
    if (isOff()) { if (U.built) U.disable(); return; }
    moveMist();
    if (U.built) holdSky();
    if (U.built || U.building) return;
    sync();
    if (!worldReady()) return;
    if (!U.siteReady) { try { NAT = new Map(); chooseCastleSite(); chooseYewSite(); } catch (e) { ERR('prep', e); } }
    if (!forced && !playerNear()) return;
    try { startBuild(!isBrowserEnv()); } catch (e) { ERR('build', e); }
  }

  function standAt(x, z, preferY) {
    if (preferY != null) {
      for (var yy = preferY; yy <= preferY + 3; yy++) {
        var bb = readVisible(x, yy, z);
        if (!bb || plantish(bb)) continue;
        var c1 = readVisible(x, yy + 1, z), c2 = readVisible(x, yy + 2, z);
        if ((!c1 || plantish(c1)) && (!c2 || plantish(c2))) return [x + 0.5, yy + 1.05, z + 0.5];
      }
    }
    for (var y = Math.min(H - 3, 88); y >= 1; y--) {
      var b = readVisible(x, y, z);
      if (!b || plantish(b)) continue;
      var a1 = readVisible(x, y + 1, z), a2 = readVisible(x, y + 2, z);
      if ((!a1 || plantish(a1)) && (!a2 || plantish(a2))) return [x + 0.5, y + 1.05, z + 0.5];
    }
    return null;
  }
  function readVisible(x, y, z) {
    var q = offgridRead(x, y, z);
    if (q >= 0 && !(inStored(x, z))) {
      var em = editMap();
      if (em && em.has(x + ',' + y + ',' + z)) return em.get(x + ',' + y + ',' + z);
      return q;
    }
    if (_getB) { try { return _getB(x, y, z) || 0; } catch (_) {} }
    return rawGet(x, y, z);
  }

  U.teleportTo = function (where) {
    forced = 1;
    sync();
    if (!U.built && !isOff()) { try { startBuild(true); } catch (e) { ERR('tp', e); } }
    var t = null;
    if (where === 'hall') t = [CX, CZ - 2];
    else if (where === 'courtyard') t = [CX, CZ + 10];
    else if (where === 'shrine' || where === 'yew') t = [YX, YZ + 10];
    else if (where === 'altar') t = [YX, YZ + 4];
    else t = [CX, CZ + 34];
    var pref = (where === 'shrine' || where === 'altar' || where === 'yew') ? YF : FY;
    var s = standAt(t[0], t[1], pref);
    try { var P = gv('P'); if (P && s) { P.x = s[0]; P.y = s[1]; P.z = s[2]; P.vy = 0; } } catch (_) {}
    return s;
  };
  U.disable = function () {
    U.liveDisabled = 1;
    if (sliceTimer) { try { WIN.clearTimeout(sliceTimer); } catch (_) {} sliceTimer = 0; }
    job = null;
    var n = 0;
    ORIG.forEach(function (prev, k) {
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2];
      if (world && inStored(x, z)) world[(x * H + y) * D + z] = prev;
      n++;
    });
    ORIG.clear();
    ['hc390', 'hc390y'].forEach(function (id) {
      var L = LAYERS[id];
      if (L) { n += 1; L.active = 0; }
      unregisterOffgridLayer(id);
    });
    LAYERS = {};
    var c324 = new Set();
    PLAN.forEach(function (_v, k) { var p = k.split(','); if (!inStored(+p[0], +p[2])) addC324Chunk(c324, +p[0], +p[2]); });
    if (c324.size) rebuildC324Chunks(c324, true);
    wireSky(false);
    U.built = 0; U.building = 0; U.restored = n;
    return n;
  };
  U.enable = function () {
    U.liveDisabled = 0;
    try { WIN.__noHawthornCastle390 = false; } catch (_) {}
    forced = 1;
    if (!U.built) { try { startBuild(true); } catch (e) { ERR('enable', e); } }
    return U.built;
  };
  U.buildSync = function () { forced = 1; sync(); if (!U.built && !isOff()) startBuild(true); return U.built; };
  U.stats = function () {
    return {
      ver: U.ver, built: U.built, building: U.building, siteReady: U.siteReady, site: U.site, yewSite: U.yewSite,
      region: U.region, yewRegion: U.yewRegion, floorY: U.floorY, topY: U.topY, shrineFloorY: U.shrineFloorY, shrineTopY: U.shrineTopY,
      blocks: U.blocks, castleBlocks: U.castleBlocks, shrineBlocks: U.shrineBlocks, slices: U.slices, ms: U.ms,
      builtDuringLoading: U.builtDuringLoading, skyMoved: U.skyMoved, skyFrom: U.skyFrom, blackAt: U.blackAt || null, err: U.err,
      layers: (WIN.__glxOffgridLayers || []).map(function (L) { return L.id; }), drawCalls: 0, lights: 0, rafLoops: 0
    };
  };
  U.planDump = function () { return { PLAN: PLAN, OWNER: OWNER, CX: CX, CZ: CZ, FY: FY, YX: YX, YZ: YZ, YF: YF }; };
  U.tick = tick;
  U.readVisible = readVisible;
  U.naturalTop = naturalTop;

  try { WIN.setTimeout(tick, 900); } catch (_) {}
  try { WIN.setInterval(tick, 1500); } catch (_) {}
})(typeof window !== 'undefined' ? window : globalThis);
