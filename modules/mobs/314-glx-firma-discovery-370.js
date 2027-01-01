
/* GLX-FIRMA-DISCOVERY-370: boss bar craft polish plus real-block coastal beacons and ancient biome waystones.
   Boss bars (Ancient Yew Elder, Black Skeleton Lord): carved Highland stone-and-iron frame, forged corner rivets,
   readable title and subtitle badge, crisp high-contrast fill. Styled once per bar through a change-driven
   MutationObserver; no per-frame DOM writes. Hotbar segments, save and quit, and compass untouched.
   Beacons and waystones: pure deterministic voxel overlay inside the disc generator and getB, no per-frame loops,
   no extra draw calls. Castles, Oak Woods spawn clearing, water, rivers, paths, original textures, menus,
   weather, music hooks and hands untouched.
   Off-switch: ?noFirmaDiscovery370=1 */
(function glxFirmaDiscovery370(WIN) {
  'use strict';
  if (!WIN || WIN.__firmaDiscovery370) return;
  var U = WIN.__firmaDiscovery370 = {
    ver: '1.2.370', on: 1, off: 0, planned: 0, err: null, sites: [], blocks: 0,
    earthHook: 0, getHook: 0, storedWritten: 0, barsStyled: 0, domWrites: 0
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); }
  function isOff() {
    try { var q = new URLSearchParams(WIN.location.search || ''); if (q.has('noFirmaDiscovery370')) { var v = q.get('noFirmaDiscovery370'); if (v !== '0' && v !== 'false') return true; } } catch (_) {}
    try { if (WIN.__noFirmaDiscovery370) return true; } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; U.on = 0; return; }

  /* ======================= 1. boss bar craft polish ======================= */
  var BARS = {
    yewBossBar364: { fill: 'yewBossFill364', badge: 'Yew Woods Guardian' },
    blackBossBar364: { fill: 'blackBossFill364', badge: 'Black Skeleton Castle' }
  };
  function dressBar(bar) {
    try {
      if (!bar || bar.nodeType !== 1 || !BARS[bar.id] || bar.__fd370) return;
      var cfg = BARS[bar.id];
      bar.__fd370 = 1;
      bar.classList.add('glx-fd370');
      var title = bar.firstElementChild;
      if (title) title.classList.add('glx-fd370-title');
      var fill = bar.querySelector('#' + cfg.fill);
      var track = fill ? fill.parentElement : null;
      if (track) track.classList.add('glx-fd370-track');
      if (fill) fill.classList.add('glx-fd370-fill');
      if (!bar.querySelector('.glx-fd370-badge')) {
        var badge = document.createElement('div');
        badge.className = 'glx-fd370-badge';
        badge.textContent = cfg.badge;
        if (track) bar.insertBefore(badge, track); else bar.appendChild(badge);
      }
      var corners = ['tl', 'tr', 'bl', 'br'];
      for (var i = 0; i < 4; i++) {
        var rv = document.createElement('i');
        rv.className = 'glx-fd370-rivet ' + corners[i];
        bar.appendChild(rv);
      }
      U.barsStyled++; U.domWrites++;
    } catch (e) { ERR('dress', e); }
  }
  function scanNode(n) {
    if (!n || n.nodeType !== 1) return;
    if (BARS[n.id]) dressBar(n);
    if (n.querySelector) {
      var a = n.querySelector('#yewBossBar364'); if (a) dressBar(a);
      var b = n.querySelector('#blackBossBar364'); if (b) dressBar(b);
    }
  }
  function startBars() {
    try {
      scanNode(document.body);
      if (typeof MutationObserver !== 'function') return;
      var mo = new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) {
          var added = list[i].addedNodes;
          for (var j = 0; j < added.length; j++) scanNode(added[j]);
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
      U.observer = 1;
    } catch (e) { ERR('bars', e); }
  }
  if (document.body) startBars(); else document.addEventListener('DOMContentLoaded', startBars, { once: true });

  /* ======================= 2. beacons and waystones ======================= */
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
      GRASS: 1, STONE: 3, WATER: 5, COBBLE: 12, STONEBRICK: 28, MOSSYBRICK: 29, TORCH: 67,
      IRONBLOCK: n('IRONBLOCK', 74), DEEPSLATE: n('DEEPSLATE', 133), MOSS: n('MOSS', 144),
      SLATE: n('SLATE', 152), MAGMA: n('MAGMA', 208), GLOWROCK: n('GLOWROCK', 209), LANTERN: n('QLANTERN', 216),
      DARKSTONE: n('DARKSTONE', 405), BASALT: n('BASALT', 406)
    };
    return ID;
  }

  function castleList() {
    var L = [];
    try { if (typeof g9castles !== 'undefined' && g9castles) for (var i = 0; i < g9castles.length; i++) if (g9castles[i]) L.push([g9castles[i][1], g9castles[i][2]]); } catch (_) {}
    try { var bc = WIN.__gb6 && __gb6.blackC && __gb6.blackC(); if (bc) L.push([bc[1], bc[2]]); } catch (_) {}
    try { var d = disc(); if (d && d.blackAt) L.push([d.blackAt[0], d.blackAt[1]]); if (d && d.skelAt) for (var j = 0; j < d.skelAt.length; j++) { var q = d.skelAt[j]; L.push([q.length > 2 ? q[1] : q[0], q.length > 2 ? q[2] : q[1]]); } } catch (_) {}
    return L;
  }
  var CASTLES = [];
  function nearCastle(x, z, r) {
    for (var i = 0; i < CASTLES.length; i++) if (Math.hypot(x - CASTLES[i][0], z - CASTLES[i][1]) < r) return true;
    return false;
  }

  var VOX = new Map();
  var COLS = new Set();
  var COLS_N = new Set();
  var DMINX = 1e9, DMAXX = -1e9, DMINZ = 1e9, DMAXZ = -1e9;
  function ckeyN(x, z) { return (x + 131072) * 262144 + (z + 131072); }
  function vkey(x, y, z) { return x + ',' + y + ',' + z; }
  function ckey(x, z) { return x + ',' + z; }
  function put(x, y, z, b) {
    if (y < 1 || y >= H) return;
    VOX.set(vkey(x, y, z), b);
    COLS.add(ckey(x, z));
    COLS_N.add(ckeyN(x, z));
    if (x < DMINX) DMINX = x; if (x > DMAXX) DMAXX = x;
    if (z < DMINZ) DMINZ = z; if (z > DMAXZ) DMAXZ = z;
  }

  var S = 1, C0 = [0, 0], SPAWN = null;
  function l2w(lx, lz) { return [Math.round(C0[0] + lx * S), Math.round(C0[1] + lz * S)]; }
  function w2l(x, z) { return [(x - C0[0]) / S, (z - C0[1]) / S]; }

  function isWet(sm) {
    if (!sm || sm.void) return true;
    if (!sm.land || sm.region === 'ocean' || sm.region === 'space') return true;
    if (sm.river || sm.top === ids().WATER) return true;
    if (sm.h < 1.3) return true;
    return false;
  }
  function nearSpawnClearing(x, z) {
    if (!SPAWN) return false;
    return Math.hypot(x - SPAWN[0], z - SPAWN[2]) < 70 * S;
  }
  /* a usable land column: dry, not a path, not river, clear of castles and the spawn clearing */
  function landCol(d, x, z) {
    var sm = d.sample(x, z);
    if (isWet(sm) || sm.path) return null;
    if (nearCastle(x, z, 64)) return null;
    if (nearSpawnClearing(x, z)) return null;
    return sm;
  }
  function coastNear(d, x, z, reach) {
    for (var r = 3; r <= reach; r += 2) {
      for (var a = 0; a < 12; a++) {
        var sx = Math.round(x + Math.cos(a / 12 * 6.2832) * r), sz = Math.round(z + Math.sin(a / 12 * 6.2832) * r);
        if (isWet(d.sample(sx, sz))) return true;
      }
    }
    return false;
  }
  function footprintOK(d, x, z, R, slopeMax, wantCoast) {
    var mn = 1e9, mx = -1e9;
    for (var dx = -R - 1; dx <= R + 1; dx++) for (var dz = -R - 1; dz <= R + 1; dz++) {
      var sm = landCol(d, x + dx, z + dz);
      if (!sm) return null;
      var t = topYOf(sm.h);
      if (Math.abs(dx) <= R && Math.abs(dz) <= R) { if (t < mn) mn = t; if (t > mx) mx = t; }
    }
    if (mx - mn > slopeMax) return null;
    if (wantCoast && !coastNear(d, x, z, 12)) return null;
    var c = d.sample(x, z);
    return { x: x, z: z, gy: topYOf(c.h), mn: mn, mx: mx, region: c.region };
  }
  var SITES = [];
  function farFromSites(x, z, dmin) {
    for (var i = 0; i < SITES.length; i++) if (Math.hypot(x - SITES[i].x, z - SITES[i].z) < dmin) return false;
    return true;
  }

  /* coastal beacon: walk from open sea inward along a heading until dry land, then settle a pad */
  function findBeacon(d, seaLx, seaLz, headLx, headLz) {
    var L = Math.hypot(headLx - seaLx, headLz - seaLz) || 1;
    var ux = (headLx - seaLx) / L, uz = (headLz - seaLz) / L;
    var px = -uz, pz = ux;
    for (var lat = 0; lat <= 60; lat += 6) {
      var offs = lat === 0 ? [0] : [lat, -lat];
      for (var oi = 0; oi < offs.length; oi++) {
        var hit = null;
        for (var t = 0; t <= L + 40; t += 1.5) {
          var lx = seaLx + ux * t + px * offs[oi], lz = seaLz + uz * t + pz * offs[oi];
          var w = l2w(lx, lz);
          var sm = d.sample(w[0], w[1]);
          if (!isWet(sm) && sm.land) { hit = w; break; }
        }
        if (!hit) continue;
        for (var step = 2; step <= 26; step += 2) {
          for (var a = 0; a < (step === 0 ? 1 : 12); a++) {
            var x = Math.round(hit[0] + ux * step + Math.cos(a / 12 * 6.2832) * step * 0.6);
            var z = Math.round(hit[1] + uz * step + Math.sin(a / 12 * 6.2832) * step * 0.6);
            var f = footprintOK(d, x, z, 3, 3, true);
            if (f && farFromSites(x, z, 40)) return f;
          }
        }
      }
    }
    return null;
  }

  /* biome border waystone: walk the line between two biome anchors, find where the region flips */
  function findBorder(d, a, b, ra, rb) {
    var A = l2w(a[0], a[1]), B = l2w(b[0], b[1]);
    var N = 240, prev = null, cross = null;
    for (var i = 0; i <= N; i++) {
      var x = Math.round(A[0] + (B[0] - A[0]) * i / N), z = Math.round(A[1] + (B[1] - A[1]) * i / N);
      var rg = d.sample(x, z).region;
      if (prev && rg !== prev) {
        if ((prev === ra && rg === rb) || (prev === rb && rg === ra)) { cross = [x, z]; break; }
        if (!cross && (prev === ra || prev === rb || rg === ra || rg === rb)) cross = [x, z];
      }
      prev = rg;
    }
    if (!cross) cross = [Math.round((A[0] + B[0]) / 2), Math.round((A[1] + B[1]) / 2)];
    var vx = B[0] - A[0], vz = B[1] - A[1], VL = Math.hypot(vx, vz) || 1;
    var nx = -vz / VL, nz = vx / VL;
    for (var r = 0; r <= 48; r += 3) {
      for (var k = 0; k < (r === 0 ? 1 : 24); k++) {
        var ang = k / 24 * 6.2832;
        var x2 = Math.round(cross[0] + Math.cos(ang) * r), z2 = Math.round(cross[1] + Math.sin(ang) * r);
        var f = footprintOK(d, x2, z2, 2, 2, false);
        if (!f) continue;
        if (f.region !== ra && f.region !== rb) continue;
        if (!farFromSites(x2, z2, 24)) continue;
        /* keep waystones a few steps off any path */
        var nearPath = false;
        for (var qx = -3; qx <= 3 && !nearPath; qx++) for (var qz = -3; qz <= 3; qz++) { var s2 = d.sample(x2 + qx, z2 + qz); if (s2 && s2.path) { nearPath = true; break; } }
        if (nearPath) continue;
        f.cross = cross;
        return f;
      }
    }
    return null;
  }

  function groundOf(d, x, z, gy) {
    var sm = d.sample(x, z);
    return sm && !sm.void ? topYOf(sm.h) : gy;
  }
  /* foundation runs from two blocks under the lowest of local ground and floor, up to the floor */
  function foundation(d, x, z, gy, b) {
    var g = groundOf(d, x, z, gy);
    var low = Math.min(g, gy) - 2;
    for (var y = low; y <= gy; y++) put(x, y, z, b);
  }
  function clearAbove(x, z, y0, y1) { for (var y = y0; y <= y1; y++) put(x, y, z, 0); }

  function stoneFor(region) {
    var I = ids();
    if (region === 'scots_pine' || region === 'snowdonia' || region === 'birch_woods') return { base: I.SLATE, wall: I.STONEBRICK, moss: I.MOSSYBRICK, trim: I.SLATE };
    if (region === 'juniper_moor' || region === 'emerald_glens' || region === 'killarney_woods') return { base: I.COBBLE, wall: I.MOSSYBRICK, moss: I.MOSSYBRICK, trim: I.STONE };
    if (region === 'yew_woods' || region === 'hawthorn_scrub') return { base: I.DARKSTONE, wall: I.BASALT, moss: I.MOSSYBRICK, trim: I.DEEPSLATE };
    return { base: I.COBBLE, wall: I.STONE, moss: I.MOSSYBRICK, trim: I.COBBLE };
  }
  function weather(x, y, z, salt) {
    var h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + salt) * 43758.5453;
    return h - Math.floor(h);
  }

  /* stepped round beacon tower: plinth r=3, shaft r=2, corbelled crown r=3, iron brazier with warm glow */
  function buildBeacon(d, s) {
    var I = ids(), P = stoneFor(s.region), x = s.x, z = s.z, gy = s.gy, n = 0;
    for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) {
      var dd = Math.hypot(dx, dz);
      if (dd > 3.6) continue;
      var wx = x + dx, wz = z + dz;
      foundation(d, wx, wz, gy, P.base);
      clearAbove(wx, wz, gy + 1, gy + 18);
      if (dd > 2.5) {
        /* outer plinth step, moss creeping over the seaward stones */
        put(wx, gy + 1, wz, weather(wx, 1, wz, 3) < 0.35 ? P.moss : P.base);
        continue;
      }
      for (var y = 1; y <= 9; y++) {
        var b;
        if (y === 1) b = P.base;
        else if (y === 5) b = P.trim;
        else b = weather(wx, y, wz, 7) < 0.22 ? P.moss : P.wall;
        /* narrow slit windows on the shaft */
        if ((y === 6 || y === 7) && ((dx === 0 && Math.abs(dz) === 2) || (dz === 0 && Math.abs(dx) === 2))) b = 0;
        put(wx, gy + y, wz, b);
      }
      if (dd <= 1.5) put(wx, gy + 9, wz, P.trim);
    }
    /* corbelled crown ring and parapet */
    for (var cx = -3; cx <= 3; cx++) for (var cz = -3; cz <= 3; cz++) {
      var cd = Math.hypot(cx, cz);
      if (cd > 3.4) continue;
      put(x + cx, gy + 10, wz0(z, cz), P.trim);
      if (cd > 2.2) {
        var merlon = (Math.abs(cx) === 3 && cz === 0) || (Math.abs(cz) === 3 && cx === 0) || (Math.abs(cx) === 2 && Math.abs(cz) === 2);
        put(x + cx, gy + 11, z + cz, merlon ? P.wall : 0);
      }
    }
    /* brazier: dark iron bowl, glowing coals, flame lantern above */
    put(x, gy + 10, z, I.DARKSTONE);
    put(x, gy + 11, z, I.MAGMA);
    put(x, gy + 12, z, I.LANTERN);
    var arms = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var k = 0; k < 4; k++) put(x + arms[k][0], gy + 11, z + arms[k][1], I.IRONBLOCK);
    s.top = gy + 12;
    s.kind = 'beacon';
  }
  function wz0(z, cz) { return z + cz; }

  /* ancient carved standing waystone: plinth, tapered monolith with carved band, moss, small lantern */
  function buildWaystone(d, s) {
    var I = ids(), P = stoneFor(s.region), x = s.x, z = s.z, gy = s.gy;
    for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) {
      var wx = x + dx, wz = z + dz, r = Math.max(Math.abs(dx), Math.abs(dz));
      if (r === 2 && Math.abs(dx) + Math.abs(dz) === 4) continue;
      var g = groundOf(d, wx, wz, gy);
      if (r === 2) {
        /* low ring of weathered kerb stones, following local ground */
        foundation(d, wx, wz, g, P.base);
        put(wx, g, wz, weather(wx, 0, wz, 11) < 0.4 ? I.MOSS : P.base);
        clearAbove(wx, wz, g + 1, g + 3);
        continue;
      }
      foundation(d, wx, wz, gy, P.base);
      /* rising ground beside the plinth stays solid stone up to its own surface */
      for (var fy = gy + 1; fy <= g; fy++) put(wx, fy, wz, fy === g ? (((dx + dz) & 1) ? P.moss : P.base) : P.base);
      clearAbove(wx, wz, Math.max(gy, g) + 1, Math.max(gy, g) + 10);
      if (r === 1 && g <= gy) put(wx, gy + 1, wz, ((dx + dz) & 1) ? P.moss : P.base);
    }
    put(x, gy + 1, z, P.base);
    for (var y = 2; y <= 6; y++) {
      var b = y === 4 ? P.trim : (weather(x, y, z, 5) < 0.25 ? P.moss : P.wall);
      put(x, gy + y, z, b);
    }
    /* carved shoulders and cap */
    put(x, gy + 7, z, P.trim);
    put(x + 1, gy + 5, z, P.wall); put(x - 1, gy + 5, z, P.wall);
    put(x, gy + 5, z + 1, P.wall); put(x, gy + 5, z - 1, P.wall);
    /* carved knot band on the face */
    put(x, gy + 3, z, P.moss);
    /* small offering lantern at the foot */
    put(x, gy + 2, z + 1, I.LANTERN);
    s.top = gy + 7;
    s.kind = 'waystone';
  }

  function addSite(kind, spot, label) {
    if (!spot) { U.missing = (U.missing || []).concat([label]); return; }
    spot.label = label;
    SITES.push(spot);
    var d = disc();
    if (kind === 'beacon') buildBeacon(d, spot); else buildWaystone(d, spot);
    var L = w2l(spot.x, spot.z);
    spot.lx = +L[0].toFixed(1); spot.lz = +L[1].toFixed(1);
    spot.inSq = inSq(spot.x, spot.z);
    U.sites.push({ kind: spot.kind, label: label, x: spot.x, z: spot.z, gy: spot.gy, top: spot.top, lx: spot.lx, lz: spot.lz, region: spot.region, inSq: spot.inSq });
  }

  function plan() {
    var d = disc();
    if (!d || !home() || typeof H !== 'number' || typeof d.center !== 'function') return false;
    S = (W / 864) * 2.2;
    C0 = d.center();
    CASTLES = castleList();
    SPAWN = d.oakSpawn ? d.oakSpawn() : null;
    U.spawn = SPAWN; U.castles = CASTLES;

    /* coastal beacons: sea point -> inland heading (local disc coordinates) */
    var beacons = [
      ['Scotland north cape', 10, -1040, 10, -640],
      ['Scotland north-east headland', 420, -880, 10, -640],
      ['Scotland north-west headland', -400, -860, 10, -640],
      ['Scotland east coast', 520, -560, 10, -640],
      ['Scotland west coast', -400, -560, 10, -640],
      ['Ireland north coast', -640, -440, -640, -180],
      ['Ireland west coast', -1080, 20, -700, 20],
      ['Ireland south coast', -700, 520, -700, 20],
      ['Ireland south-west headland', -1040, 380, -700, 20],
      ['Ireland east coast', -330, 20, -700, 20]
    ];
    for (var i = 0; i < beacons.length; i++) {
      var b = beacons[i];
      addSite('beacon', findBeacon(d, b[1], b[2], b[3], b[4]), b[0]);
    }

    /* biome border waystones */
    var borders = [
      ['Oak Woods / Heather Moor', [200, 180], [30, -80], 'oak_woods', 'heather_moor'],
      ['Silver Birch Lowlands / Scots Pine Highlands', [20, -380], [10, -700], 'birch_woods', 'scots_pine'],
      ['Oak Woods / Snowdonia', [200, 180], [-250, 400], 'oak_woods', 'snowdonia'],
      ['Emerald Glens / Juniper Moor', [-700, 40], [-700, -210], 'emerald_glens', 'juniper_moor'],
      ['Emerald Glens / Killarney Woods', [-700, 40], [-680, 230], 'emerald_glens', 'killarney_woods'],
      ['Oak Woods / Alder Fens', [200, 180], [430, 340], 'oak_woods', 'alder_fens'],
      ['Oak Woods / Yew Woods', [200, 180], [50, 700], 'oak_woods', 'yew_woods'],
      ['Heather Moor / Silver Birch Lowlands', [30, -80], [20, -380], 'heather_moor', 'birch_woods']
    ];
    for (var j = 0; j < borders.length; j++) {
      var q = borders[j];
      addSite('waystone', findBorder(d, q[1], q[2], q[3], q[4]), q[0]);
    }
    U.blocks = VOX.size;
    U.planned = 1;
    return true;
  }

  function overlay(x, y, z, base) {
    if (!U.planned || !COLS.size) return base;
    if (!COLS.has(ckey(x, z))) return base;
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
        if (typeof cur !== 'function' || cur.__fd370) continue;
        var f = (function (prev) {
          var g = function (x, y, z) {
            var b = prev.apply(this, arguments);
            if (!U.planned || !COLS_N.size) return b;
            var ex = Math.floor(x), ez = Math.floor(z);
            if (ex < DMINX || ex > DMAXX || ez < DMINZ || ez > DMAXZ || !COLS_N.has(ckeyN(ex, ez))) return b;
            try { if (!home()) return b; return overlay(ex, Math.floor(y), ez, b); } catch (er) { ERR('earth', er); return b; }
          };
          for (var k in prev) g[k] = prev[k];
          g.__fd370 = 1;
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
      if (typeof getB !== 'function' || getB.__fd370) return;
      var g0 = getB;
      var g = function (x, y, z) {
        var b = g0(x, y, z);
        if (!U.planned || !COLS_N.size || x < DMINX || x > DMAXX || z < DMINZ || z > DMAXZ) return b;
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
      g.__fd370 = 1;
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
