
/* GLX-HIGHLAND-NPCS-4K-375 (Modelz): peak 4K sculpted organic Highland NPCs.
   Upgrades every Village Clansman (kind clansman: castle folk, castle-1268 humans, clan keeps, halls),
   every croft / Irish Farmer (GLX-C113 folk, makeFarmer rig with the hoe in the right hand),
   and Archer / Guard clansmen (clansman role hunter -> Archer, role guard or hall post -> Guard;
   clansmen without a role alternate by a stable position hash).
   Continuous multi-ring organic lofts, sculpted anatomical heads, no ball joints.
   Older native meshes and the earlier glx-clansmen-4k-350 / en336 overlays are hidden while this is on
   and put back exactly as they were by restore() or the off-switches.
   Strictly additive. Off-switches: ?noHighlandNpcs375=1, window.__noHighlandNpcs375, localStorage.glen_nohighlandnpcs375 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function highlandNpcs375(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nohighlandnpcs375') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noHighlandNpcs375 || /[?&]noHighlandNpcs375=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__highlandNpcs375 = { ver: '375', on: 0, off: 0, upgraded: 0, byKind: { clansman: 0, farmer: 0, archer: 0, guard: 0 }, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String(e && e.message || e).slice(0, 200); }

  /* ======================= atlas: 2048 x 2048, 4 x 4 tiles of 512 =======================
     0 skin          1 tartan forest   2 tartan dark    3 linen pale linen
     4 moss wool     5 leather         6 chainmail     7 aged wood
     8 hair brown    9 hair ginger    10 hair dark    11 glossy eye
    12 bronze       13 hose wool     14 russet wool   15 iron        */
  var TEX = null;
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s) { return noise(x, y, s) * 0.55 + noise(x * 2.03, y * 2.03, s + 1) * 0.3 + noise(x * 4.1, y * 4.1, s + 2) * 0.15; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* tartan sett: list of [width, r, g, b] */
  var SETTS = {
    1: [[26, 22, 62, 36], [6, 16, 40, 26], [4, 150, 30, 34], [6, 16, 40, 26], [14, 26, 70, 42], [3, 214, 176, 70], [10, 20, 52, 34], [6, 18, 34, 70], [4, 150, 30, 34], [6, 18, 34, 70]],
    2: [[24, 34, 40, 52], [5, 20, 24, 34], [4, 120, 26, 30], [5, 20, 24, 34], [12, 40, 46, 60], [3, 170, 150, 90], [12, 30, 36, 48], [5, 22, 46, 36], [4, 120, 26, 30], [5, 22, 46, 36]]
  };
  function settAt(sett, t) {
    var total = 0, i;
    for (i = 0; i < sett.length; i++) total += sett[i][0];
    t = ((t % total) + total) % total;
    for (i = 0; i < sett.length; i++) { if (t < sett[i][0]) return sett[i]; t -= sett[i][0]; }
    return sett[0];
  }
  function tilePixel(tile, x, y, out) {
    /* x, y in 0..511 */
    var u = x / 512, v = y / 512, r, g, b, h, n, k;
    if (tile === 0) {
      n = fbm(u * 18, v * 18, 3);
      r = 214 + n * 22; g = 160 + n * 20; b = 128 + n * 18;
      /* pores */
      h = hash(x, y, 9); if (h > 0.93) { r -= 14; g -= 12; b -= 10; }
      /* fine creases */
      k = Math.abs(noise(u * 40, v * 9, 5) - 0.5); if (k < 0.03) { r -= 10; g -= 9; b -= 7; }
      out[3] = 0.5 + (n - 0.5) * 0.5 + (h > 0.93 ? -0.25 : 0);
    } else if (tile === 1 || tile === 2) {
      var sett = SETTS[tile];
      var A = settAt(sett, x / 4), B = settAt(sett, y / 4);
      /* woven twill: diagonal over/under */
      var tw = ((x + y) >> 1) & 1;
      var wx = (x & 1) ? 1 : 0.86, wy = (y & 1) ? 1 : 0.86;
      var m = tw ? wx : wy;
      var src = tw ? A : B;
      /* blend where both threads share colour, keep sett readable */
      r = (A[1] * 0.5 + src[1] * 0.5) * m; g = (A[2] * 0.5 + src[2] * 0.5) * m; b = (A[3] * 0.5 + src[3] * 0.5) * m;
      n = fbm(u * 6, v * 6, 11) - 0.5;
      r += n * 26; g += n * 26; b += n * 22;
      /* worn fade */
      k = fbm(u * 3, v * 3, 12); if (k > 0.62) { var f = (k - 0.62) * 0.8; r += (150 - r) * f; g += (140 - g) * f; b += (120 - b) * f; }
      out[3] = 0.5 + (tw ? 0.18 : -0.18) * ((x & 1) ? 1 : 0.4);
    } else if (tile === 3 || tile === 4 || tile === 13 || tile === 14) {
      var base = tile === 3 ? [206, 190, 156] : tile === 4 ? [92, 104, 62] : tile === 13 ? [196, 186, 160] : [128, 70, 42];
      var weave = (((x >> 1) & 1) ^ ((y >> 1) & 1)) ? 1.06 : 0.92;
      var thread = ((x % 4) < 2 ? 1.0 : 0.95) * ((y % 4) < 2 ? 1.0 : 0.96);
      n = fbm(u * 10, v * 10, 20 + tile) - 0.5;
      r = base[0] * weave * thread + n * 30; g = base[1] * weave * thread + n * 28; b = base[2] * weave * thread + n * 24;
      if (tile === 13) { /* hose ribbing */
        var rib = Math.sin(x * Math.PI / 6) * 0.5 + 0.5; r *= 0.9 + rib * 0.14; g *= 0.9 + rib * 0.14; b *= 0.9 + rib * 0.14;
      }
      k = fbm(u * 4, v * 4, 30 + tile); if (k > 0.66) { r *= 0.86; g *= 0.86; b *= 0.84; }
      out[3] = 0.5 + (weave - 1) * 2.2;
    } else if (tile === 5) {
      n = fbm(u * 14, v * 14, 41);
      r = 92 + n * 34; g = 58 + n * 24; b = 34 + n * 16;
      /* grain cracks */
      k = Math.abs(fbm(u * 22, v * 22, 42) - 0.5); if (k < 0.035) { r *= 0.7; g *= 0.7; b *= 0.7; }
      /* stitch rows near tile edges */
      var ex = Math.min(x, 511 - x), ey = Math.min(y, 511 - y);
      if ((ex > 26 && ex < 34) || (ey > 26 && ey < 34)) { if ((x + y) % 14 < 6) { r = 196; g = 170; b = 120; } }
      out[3] = 0.5 + (n - 0.5) * 0.8 - (k < 0.035 ? 0.3 : 0);
    } else if (tile === 6) {
      /* chainmail: staggered rings */
      var cw = 16, ch = 12;
      var row = Math.floor(y / ch), yy = y - row * ch;
      var xx = x + ((row & 1) ? cw / 2 : 0);
      var col = Math.floor(xx / cw), fx = xx - col * cw - cw / 2, fy = yy - ch / 2;
      var d = Math.sqrt(fx * fx * 0.62 + fy * fy * 1.1);
      var ring = Math.abs(d - 5.2);
      var lit = 0.55 + 0.45 * Math.max(0, (-fx * 0.5 - fy * 0.8) / 6);
      if (ring < 2.1) { var s = (1 - ring / 2.1); r = 70 + 110 * s * lit; g = 72 + 112 * s * lit; b = 78 + 116 * s * lit; out[3] = 0.5 + s * 0.45; }
      else { r = 26; g = 26; b = 30; out[3] = 0.2; }
      n = fbm(u * 8, v * 8, 51) - 0.5; r += n * 18; g += n * 18; b += n * 18;
    } else if (tile === 7) {
      var grain = Math.sin((x * 0.09) + fbm(u * 3, v * 2, 61) * 9) * 0.5 + 0.5;
      n = fbm(u * 5, v * 30, 62);
      r = 118 + grain * 40 + n * 16; g = 80 + grain * 30 + n * 12; b = 44 + grain * 18 + n * 8;
      if (Math.abs(Math.sin(x * 0.045 + fbm(u * 2, v * 1.5, 63) * 6)) > 0.985) { r *= 0.72; g *= 0.72; b *= 0.72; }
      out[3] = 0.5 + (grain - 0.5) * 0.5;
    } else if (tile === 8 || tile === 9 || tile === 10) {
      var hb = tile === 8 ? [78, 50, 30] : tile === 9 ? [150, 70, 28] : [40, 34, 32];
      /* strands run along v with slight wave */
      var sx = x + Math.sin(y * 0.03 + x * 0.01) * 3;
      var strand = Math.sin(sx * Math.PI / 3.2) * 0.5 + 0.5;
      var strand2 = hash(Math.floor(sx / 3.2), 0, 71);
      var lum = 0.62 + strand * 0.5 + strand2 * 0.25;
      n = fbm(u * 4, v * 12, 72) - 0.5;
      r = hb[0] * lum + n * 20; g = hb[1] * lum + n * 16; b = hb[2] * lum + n * 12;
      out[3] = 0.5 + (strand - 0.5) * 0.7;
    } else if (tile === 11) {
      var dx = x - 256, dy = y - 256, rr = Math.sqrt(dx * dx + dy * dy) / 256;
      if (rr < 0.16) { r = 8; g = 7; b = 7; }
      else if (rr < 0.62) { var ir = 0.55 + 0.45 * fbm(u * 30, v * 30, 81) + (rr - 0.16) * 0.4; r = 104 * ir; g = 72 * ir; b = 42 * ir; if (rr > 0.52) { r *= 0.55; g *= 0.55; b *= 0.55; } }
      else { var w = 0.92 - (rr - 0.62) * 0.5; r = 232 * w; g = 226 * w; b = 214 * w; }
      if (dx > 30 && dx < 70 && dy < -30 && dy > -70) { r = 255; g = 255; b = 255; }
      out[3] = 0.5;
    } else if (tile === 12) {
      n = fbm(u * 16, v * 16, 91);
      r = 168 + n * 40; g = 124 + n * 32; b = 58 + n * 20;
      k = fbm(u * 5, v * 5, 92); if (k > 0.6) { r *= 0.8; g = g * 0.86; b *= 0.8; }
      out[3] = 0.5 + (n - 0.5) * 0.6;
    } else {
      n = fbm(u * 12, v * 12, 95);
      var hammer = noise(u * 26, v * 26, 96);
      r = 96 + n * 30 + hammer * 18; g = 98 + n * 30 + hammer * 18; b = 104 + n * 30 + hammer * 18;
      out[3] = 0.5 + (hammer - 0.5) * 0.6;
    }
    out[0] = r; out[1] = g; out[2] = b;
  }
  function atlasPixels() {
    var S = 2048;
    var diff = new Uint8Array(S * S * 4), bump = new Uint8Array(S * S * 4);
    var px = [0, 0, 0, 0.5];
    for (var ty = 0; ty < 4; ty++) for (var tx = 0; tx < 4; tx++) {
      var tile = ty * 4 + tx;
      for (var y = 0; y < 512; y++) for (var x = 0; x < 512; x++) {
        tilePixel(tile, x, y, px);
        var o = ((ty * 512 + y) * S + tx * 512 + x) * 4;
        diff[o] = Math.max(0, Math.min(255, px[0])); diff[o + 1] = Math.max(0, Math.min(255, px[1])); diff[o + 2] = Math.max(0, Math.min(255, px[2])); diff[o + 3] = 255;
        var bv = Math.max(0, Math.min(255, Math.round(px[3] * 255)));
        bump[o] = bump[o + 1] = bump[o + 2] = bv; bump[o + 3] = 255;
      }
    }
    return [diff, bump];
  }
  var BAKE = null;
  try { if (WIN.__glxAtlasBake) BAKE = WIN.__glxAtlasBake.create({ id: 'atlas311', fns: [hash, noise, fbm, clamp01, settAt, tilePixel, atlasPixels], vars: { SETTS: SETTS }, paint: atlasPixels, count: 2, len: 2048 * 2048 * 4, eager: true }); } catch (_) { BAKE = null; }
  function makeTex() {
    if (TEX) return TEX;
    var S = 2048;
    var A = BAKE ? BAKE.take() : atlasPixels(), diff = A[0], bump = A[1];
    var map = new T3.DataTexture(diff, S, S, T3.RGBAFormat);
    var bmp = new T3.DataTexture(bump, S, S, T3.RGBAFormat);
    map.needsUpdate = true; bmp.needsUpdate = true;
    map.flipY = false; bmp.flipY = false;
    if (T3.sRGBEncoding) map.encoding = T3.sRGBEncoding;
    map.generateMipmaps = true; bmp.generateMipmaps = true;
    map.minFilter = T3.LinearMipmapLinearFilter; bmp.minFilter = T3.LinearMipmapLinearFilter;
    map.magFilter = T3.LinearFilter; bmp.magFilter = T3.LinearFilter;
    TEX = { map: map, bump: bmp };
    if (BAKE) BAKE.bind(map, bmp);
    return TEX;
  }
  var MAT = null;
  function matFor() {
    if (MAT) return MAT;
    var t = makeTex();
    MAT = new T3.MeshPhongMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 0.012, vertexColors: true, shininess: 14, specular: 0x1a1612 });
    MAT.name = 'hn375_atlas';
    if (BAKE) BAKE.hold(MAT);
    return MAT;
  }

  /* ======================= geometry bag ======================= */
  function Bag() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = []; this.bone = 0; }
  function tileUV(tile, u, v) {
    var tx = tile % 4, ty = Math.floor(tile / 4);
    var pad = 0.012;
    u = pad + clamp01(u) * (1 - 2 * pad); v = pad + clamp01(v) * (1 - 2 * pad);
    return [(tx * 512 + u * 512) / 2048, 1 - (ty * 512 + v * 512) / 2048];
  }
  Bag.prototype.vert = function (x, y, z, tile, u, v, tint, bone) {
    this.p.push(x, y, z);
    var q = tileUV(tile, u, v);
    this.uv.push(q[0], q[1]);
    var t = tint == null ? 1 : tint;
    if (typeof t === 'number') this.c.push(t, t, t); else this.c.push(t[0], t[1], t[2]);
    this.si.push(bone == null ? this.bone : bone, 0, 0, 0);
    this.sw.push(1, 0, 0, 0);
    return this.p.length / 3 - 1;
  };
  function tintOf(t, a, b) {
    if (t == null) return 1;
    if (typeof t === 'function') return t(a, b);
    return t;
  }

  /* Vertical multi-ring loft. Rings bottom -> top: { y, cx, cz, rx, rz, mod(ang, y), tile, tint, bone }
     ang 0 = front (+Z), +PI/2 = +X. Rings are spline-subdivided for smooth silhouettes. */
  function cr(P, t) {
    var n = P.length;
    var i = Math.min(n - 2, Math.floor(t)), f = t - i;
    var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
    var out = [];
    for (var k = 0; k < p1.length; k++) {
      var a = p1[k], b = p2[k];
      var m1 = (p2[k] - p0[k]) * 0.5, m2 = (p3[k] - p1[k]) * 0.5;
      var f2 = f * f, f3 = f2 * f;
      out.push((2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m1 + (-2 * f3 + 3 * f2) * b + (f3 - f2) * m2);
    }
    return out;
  }
  function vloft(B, rings, seg, opts) {
    opts = opts || {};
    var sub = opts.sub == null ? 2 : opts.sub;
    var ns = rings.length;
    var ctrl = rings.map(function (r) { return [r.y, r.cx || 0, r.cz || 0, r.rx, r.rz == null ? r.rx : r.rz]; });
    var total = (ns - 1) * sub;
    var base = B.p.length / 3;
    var rows = [];
    for (var q = 0; q <= total; q++) {
      var t = q / sub;
      var v = cr(ctrl, t);
      var i0 = Math.min(ns - 2, Math.floor(t)), f = t - i0;
      var ff = f * f * (3 - 2 * f);
      var s0 = rings[i0], s1 = rings[i0 + 1];
      rows.push({ v: v, s0: s0, s1: s1, f: ff, t: q / total });
    }
    for (var r = 0; r < rows.length; r++) {
      var R = rows[r], vv = R.v;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, ang = u * Math.PI * 2;
        var m = 1;
        if (R.s0.mod || R.s1.mod) {
          var m0 = R.s0.mod ? R.s0.mod(ang, vv[0]) : 1;
          var m1 = R.s1.mod ? R.s1.mod(ang, vv[0]) : 1;
          m = m0 + (m1 - m0) * R.f;
        }
        var bone = R.f < 0.5 ? (R.s0.bone != null ? R.s0.bone : B.bone) : (R.s1.bone != null ? R.s1.bone : B.bone);
        var tile = R.f < 0.5 ? (R.s0.tile != null ? R.s0.tile : (opts.tile || 0)) : (R.s1.tile != null ? R.s1.tile : (opts.tile || 0));
        var t0 = tintOf(R.s0.tint !== undefined ? R.s0.tint : opts.tint, ang, vv[0]);
        var t1 = tintOf(R.s1.tint !== undefined ? R.s1.tint : opts.tint, ang, vv[0]);
        var tt;
        if (typeof t0 === 'number' && typeof t1 === 'number') tt = t0 + (t1 - t0) * R.f;
        else {
          var A = typeof t0 === 'number' ? [t0, t0, t0] : t0, Bt = typeof t1 === 'number' ? [t1, t1, t1] : t1;
          tt = [A[0] + (Bt[0] - A[0]) * R.f, A[1] + (Bt[1] - A[1]) * R.f, A[2] + (Bt[2] - A[2]) * R.f];
        }
        var rx = Math.max(0.0004, vv[3]) * m, rz = Math.max(0.0004, vv[4]) * m;
        B.vert(vv[1] + Math.sin(ang) * rx, vv[0], vv[2] + Math.cos(ang) * rz, tile, u, R.t, tt, bone);
      }
    }
    /* winding: outward. ang increases toward +X; check */
    for (var k = 0; k < rows.length - 1; k++) {
      for (var ii = 0; ii < seg; ii++) {
        var a0 = base + k * (seg + 1) + ii, b0 = a0 + seg + 1;
        B.idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
    function cap(rowIdx, top, tile, tint) {
      var R = rows[rowIdx];
      var c = B.vert(R.v[1], R.v[0], R.v[2], tile == null ? (opts.tile || 0) : tile, 0.5, 0.5, tint == null ? 1 : tint, R.s0.bone);
      var o = base + rowIdx * (seg + 1);
      for (var q2 = 0; q2 < seg; q2++) {
        if (top) B.idx.push(c, o + q2 + 1, o + q2);
        else B.idx.push(c, o + q2, o + q2 + 1);
      }
    }
    if (opts.capBottom !== false) cap(0, false, opts.capTile, opts.capTint);
    if (opts.capTop !== false) cap(rows.length - 1, true, opts.capTile, opts.capTint);
    return base;
  }

  /* Loft along an arbitrary polyline with parallel transport. pts: [{p:[x,y,z], rx, ry, mod, tile, tint, bone}] */
  function ploft(B, pts, seg, opts) {
    opts = opts || {};
    var sub = opts.sub == null ? 2 : opts.sub;
    var n = pts.length;
    var ctrl = pts.map(function (s) { return [s.p[0], s.p[1], s.p[2], s.rx, s.ry == null ? s.rx : s.ry]; });
    var total = (n - 1) * sub;
    var rings = [];
    for (var q = 0; q <= total; q++) {
      var t = q / sub;
      rings.push({ v: cr(ctrl, t), i0: Math.min(n - 2, Math.floor(t)), f: t - Math.min(n - 2, Math.floor(t)), t: q / total });
    }
    var frames = [], prevRight = null;
    var upHint = opts.up || [0, 0, 1];
    for (var r = 0; r < rings.length; r++) {
      var a = rings[Math.max(0, r - 1)].v, b = rings[Math.min(rings.length - 1, r + 1)].v;
      var T = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      var Rt;
      if (!prevRight) {
        var uh = upHint;
        if (Math.abs(T[0] * uh[0] + T[1] * uh[1] + T[2] * uh[2]) > 0.95) uh = [1, 0, 0];
        Rt = norm3(cross3(uh, T));
      } else {
        var d = prevRight[0] * T[0] + prevRight[1] * T[1] + prevRight[2] * T[2];
        Rt = norm3([prevRight[0] - d * T[0], prevRight[1] - d * T[1], prevRight[2] - d * T[2]]);
      }
      var Up = norm3(cross3(T, Rt));
      prevRight = Rt;
      frames.push({ T: T, R: Rt, U: Up });
    }
    var base = B.p.length / 3;
    for (var rr = 0; rr < rings.length; rr++) {
      var Rg = rings[rr], F = frames[rr];
      var f = Rg.f, ff = f * f * (3 - 2 * f);
      var s0 = pts[Rg.i0], s1 = pts[Rg.i0 + 1];
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, ang = u * Math.PI * 2;
        var m = 1;
        if (s0.mod || s1.mod) {
          var m0 = s0.mod ? s0.mod(ang, Rg.t) : 1;
          var m1 = s1.mod ? s1.mod(ang, Rg.t) : 1;
          m = m0 + (m1 - m0) * ff;
        }
        var px = Math.cos(ang) * Math.max(0.0004, Rg.v[3]) * m;
        var py = Math.sin(ang) * Math.max(0.0004, Rg.v[4]) * m;
        var bone = ff < 0.5 ? (s0.bone != null ? s0.bone : B.bone) : (s1.bone != null ? s1.bone : B.bone);
        var tile = ff < 0.5 ? (s0.tile != null ? s0.tile : (opts.tile || 0)) : (s1.tile != null ? s1.tile : (opts.tile || 0));
        var t0 = tintOf(s0.tint !== undefined ? s0.tint : opts.tint, ang, Rg.t);
        B.vert(Rg.v[0] + F.R[0] * px + F.U[0] * py, Rg.v[1] + F.R[1] * px + F.U[1] * py, Rg.v[2] + F.R[2] * px + F.U[2] * py, tile, u, Rg.t, t0, bone);
      }
    }
    var flip = false;
    (function () {
      var F = frames[0], Rg = rings[0];
      var i = Math.floor(seg * 0.25);
      function P(ix) { return [B.p[ix * 3], B.p[ix * 3 + 1], B.p[ix * 3 + 2]]; }
      var p0 = P(base + i), p1 = P(base + i + 1), p2 = P(base + i + seg + 1);
      var N = cross3([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]]);
      var out = [p0[0] - Rg.v[0], p0[1] - Rg.v[1], p0[2] - Rg.v[2]];
      if (N[0] * out[0] + N[1] * out[1] + N[2] * out[2] < 0) flip = true;
    })();
    for (var k = 0; k < rings.length - 1; k++) {
      for (var ii = 0; ii < seg; ii++) {
        var a0 = base + k * (seg + 1) + ii, b0 = a0 + seg + 1;
        if (!flip) B.idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1);
        else B.idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
    function cap(ri, atStart) {
      var Rg = rings[ri];
      var c = B.vert(Rg.v[0], Rg.v[1], Rg.v[2], opts.tile || 0, 0.5, 0.5, 1, pts[Math.min(pts.length - 1, Rg.i0)].bone);
      var o = base + ri * (seg + 1);
      for (var q2 = 0; q2 < seg; q2++) {
        if (atStart !== flip) B.idx.push(c, o + q2, o + q2 + 1);
        else B.idx.push(c, o + q2 + 1, o + q2);
      }
    }
    if (opts.cap0 !== false) cap(0, true);
    if (opts.cap1 !== false) cap(rings.length - 1, false);
  }
  function norm3(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function gauss(d, s) { return Math.exp(-(d * d) / (2 * s * s)); }
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

  /* thin flat strip (cloth panel) along points, width across, with thickness */
  function strip(B, pts, width, thick, tile, tint, bone, wave) {
    var rings = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      rings.push({ p: p.p, rx: (p.w == null ? width : p.w) * 0.5, ry: thick * 0.5, tile: tile, tint: p.tint !== undefined ? p.tint : tint, bone: bone,
        mod: wave ? function (ang) { return 1 + wave * Math.cos(ang * 6); } : null });
    }
    ploft(B, rings, 12, { sub: 2, tile: tile, up: [0, 0, 1] });
  }

  /* ======================= sculpted anatomical head (rebuilt) =======================
     Local head space: head pivot at y = 1.5 (root space). Face looks +Z.
     Heroic proportions: chin-to-crown head is about 1/7.3 of the standing height. */
  var STY = {
    clansman: { skin: [1.0, 0.95, 0.90], hair: 8, beard: 'full', hairStyle: 'tousled', brow: 1.05, age: 0.35, eye: [1.0, 0.92, 0.82] },
    farmer:   { skin: [0.96, 0.86, 0.76], hair: 10, beard: 'stubble', hairStyle: 'cap', brow: 0.95, age: 0.65, eye: [0.86, 0.96, 1.02] },
    archer:   { skin: [1.0, 0.93, 0.87], hair: 9, beard: 'trim', hairStyle: 'braids', brow: 1.0, age: 0.2, eye: [1.05, 1.0, 0.72] },
    guard:    { skin: [0.95, 0.89, 0.84], hair: 10, beard: 'short', hairStyle: 'helm', brow: 1.3, age: 0.55, eye: [0.84, 0.92, 1.0] }
  };
  /* head radii */
  var HRX = 0.087, HRY = 0.124, HRZ = 0.097;

  function faceShape(nx, ny, nz, A) {
    /* returns [dx, dy, dz] offsets in head units */
    var dx = 0, dy = 0, dz = 0;
    var front = clamp01((nz + 0.05) / 0.55);
    if (nz < -0.1) dz -= 0.0;
    /* brow ridge: heavy shelf above the eyes */
    var brow = gauss(ny - 0.20, 0.065) * gauss(nx, 0.62) * front;
    dz += 0.028 * A.brow * brow;
    /* sockets recessed under the brow */
    for (var s = -1; s <= 1; s += 2) {
      var ex = s * 0.37;
      dz -= 0.026 * gauss(nx - ex, 0.17) * gauss(ny - 0.06, 0.075) * front;
      /* cheekbone */
      dz += 0.012 * gauss(nx - s * 0.66, 0.16) * gauss(ny + 0.10, 0.10) * front;
      dx += s * 0.006 * gauss(nx - s * 0.75, 0.16) * gauss(ny + 0.10, 0.12);
      /* hollow under cheek */
      dz -= 0.006 * gauss(nx - s * 0.55, 0.15) * gauss(ny + 0.34, 0.10) * front;
      /* temple */
      dx -= s * 0.004 * gauss(nx - s * 0.9, 0.18) * gauss(ny - 0.25, 0.15);
      /* jaw corner */
      dx += s * 0.004 * gauss(nx - s * 0.72, 0.16) * gauss(ny + 0.62, 0.14);
    }
    /* nose: bridge, tip */
    dz += 0.030 * gauss(nx, 0.075) * gauss(ny + 0.06, 0.16) * front;
    dz += 0.040 * gauss(nx, 0.10) * gauss(ny + 0.24, 0.07) * front;
    /* lips volume */
    dz += 0.010 * gauss(nx, 0.20) * gauss(ny + 0.43, 0.035) * front;
    dz += 0.011 * gauss(nx, 0.19) * gauss(ny + 0.50, 0.036) * front;
    /* chin */
    dz += 0.018 * gauss(nx, 0.22) * gauss(ny + 0.72, 0.10) * front;
    return [dx, dy, dz];
  }

  function headPoint(ph, th, A) {
    var nx = Math.sin(ph) * Math.sin(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.cos(th);
    /* cranium: slightly narrower temples, fuller back */
    var jaw = 1;
    if (ny < -0.15) jaw = 1 - 0.16 * Math.pow((-ny - 0.15) / 0.85, 1.2);
    var x = nx * HRX * jaw;
    var y = ny * HRY;
    var z = nz * HRZ * (nz < 0 ? 1.04 : 1);
    if (ny > 0.6) { x *= 0.98; }
    /* chin narrows and comes forward */
    if (ny < -0.45 && nz > 0) { x *= 1 - 0.10 * (-ny - 0.45); z += 0.006 * (-ny - 0.45) * nz; }
    var d = faceShape(nx, ny, nz, A);
    return [x + d[0], y + d[1], z + d[2], nx, ny, nz];
  }

  function buildHead(B, A, bone, hc) {
    var seg = 64, rows = 44;
    var cx = hc[0], cy = hc[1], cz = hc[2];
    var base = B.p.length / 3;
    var skinT = A.skin;
    for (var j = 0; j <= rows; j++) {
      var v = j / rows, ph = v * Math.PI;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var P = headPoint(ph, th, A);
        var nx = P[3], ny = P[4], nz = P[5];
        var t = [skinT[0], skinT[1], skinT[2]];
        var fr = clamp01(nz);
        for (var s = -1; s <= 1; s += 2) {
          var ch = gauss(nx - s * 0.58, 0.2) * gauss(ny + 0.12, 0.14) * fr;
          t = [t[0] * (1 + 0.06 * ch), t[1] * (1 - 0.07 * ch), t[2] * (1 - 0.08 * ch)];
          /* socket shade under brow */
          var so = gauss(nx - s * 0.37, 0.17) * gauss(ny - 0.08, 0.07) * fr;
          t = [t[0] * (1 - 0.34 * so), t[1] * (1 - 0.36 * so), t[2] * (1 - 0.36 * so)];
          /* brow underside shadow */
          var bs = gauss(nx - s * 0.37, 0.22) * gauss(ny - 0.15, 0.025) * fr;
          t = [t[0] * (1 - 0.18 * bs), t[1] * (1 - 0.2 * bs), t[2] * (1 - 0.2 * bs)];
        }
        var nose = gauss(nx, 0.1) * gauss(ny + 0.22, 0.08) * fr;
        t = [t[0] * (1 + 0.05 * nose), t[1] * (1 - 0.04 * nose), t[2] * (1 - 0.05 * nose)];
        /* stubble shadow on jaw for farmer and guard */
        if (A.beard === 'stubble' || A.beard === 'short') {
          var st = clamp01((-ny - 0.28) / 0.3) * clamp01((nz + 0.35) / 0.5) * (1 - gauss(nx, 0.12) * gauss(ny + 0.46, 0.05));
          var dk = A.beard === 'stubble' ? 0.16 : 0.10;
          t = [t[0] * (1 - dk * st), t[1] * (1 - dk * 1.1 * st), t[2] * (1 - dk * 1.15 * st)];
        }
        if (ny < -0.6) { var us = Math.min(1, (-ny - 0.6) * 1.6); t = [t[0] * (1 - 0.28 * us), t[1] * (1 - 0.3 * us), t[2] * (1 - 0.3 * us)]; }
        /* forehead slightly lighter */
        B.vert(cx + P[0], cy + P[1], cz + P[2], 0, u, 1 - v, t, bone);
      }
    }
    for (var jj = 0; jj < rows; jj++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + jj * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    /* eyes seated in the sockets */
    var eyeY = cy + 0.045 * HRY / 0.124;
    var eyeZ = cz + 0.094;
    for (var e = -1; e <= 1; e += 2) {
      eyeball(B, cx + e * 0.0325, eyeY, eyeZ, bone, A.eye);
      irisDisc(B, cx + e * 0.0325, eyeY, eyeZ + 0.0195, bone, A.eye);
      void 0;
    }
    for (var q = -1; q <= 1; q += 2) ear(B, cx + q * HRX * 0.98, cy - 0.004, cz - 0.010, q, bone, skinT);
    /* nose: bridge -> tip -> base, projecting, with nostril wings */
    var nz0 = cz + HRZ;
    ploft(B, [
      { p: [cx, cy + 0.030, nz0 - 0.012], rx: 0.0085, ry: 0.007, tile: 0, tint: skinT },
      { p: [cx, cy + 0.008, nz0 + 0.004], rx: 0.0105, ry: 0.009, tile: 0, tint: skinT },
      { p: [cx, cy - 0.014, nz0 + 0.020], rx: 0.0135, ry: 0.012, tile: 0, tint: [skinT[0] * 1.03, skinT[1] * 0.95, skinT[2] * 0.92] },
      { p: [cx, cy - 0.028, nz0 + 0.026], rx: 0.0150, ry: 0.0125, tile: 0, tint: [skinT[0] * 1.03, skinT[1] * 0.94, skinT[2] * 0.90] },
      { p: [cx, cy - 0.037, nz0 + 0.016], rx: 0.0130, ry: 0.008, tile: 0, tint: skinT },
      { p: [cx, cy - 0.040, nz0 + 0.008], rx: 0.006, ry: 0.004, tile: 0, tint: skinT }
    ], 16, { bone: bone, sub: 3, tile: 0, up: [0, 1, 0] });
    for (var w = -1; w <= 1; w += 2) {
      ploft(B, [
        { p: [cx + w * 0.009, cy - 0.026, nz0 + 0.012], rx: 0.006, ry: 0.0055, tint: skinT },
        { p: [cx + w * 0.016, cy - 0.032, nz0 + 0.014], rx: 0.0072, ry: 0.0062, tint: skinT },
        { p: [cx + w * 0.019, cy - 0.036, nz0 + 0.006], rx: 0.0045, ry: 0.004, tint: skinT }
      ], 10, { bone: bone, sub: 2, tile: 0, up: [0, 1, 0] });
      /* nostril shadow */
      ploft(B, [
        { p: [cx + w * 0.008, cy - 0.0395, nz0 + 0.012], rx: 0.0032, ry: 0.0018, tint: [0.35, 0.25, 0.22] },
        { p: [cx + w * 0.008, cy - 0.0385, nz0 + 0.0155], rx: 0.0030, ry: 0.0016, tint: [0.3, 0.2, 0.18] }
      ], 8, { bone: bone, sub: 1, tile: 0, up: [0, 1, 0] });
    }
    /* lips: natural closed mouth, slightly fuller lower lip, corners level */
    var lipC = [skinT[0] * 0.86, skinT[1] * 0.58, skinT[2] * 0.55];
    var lipD = [skinT[0] * 0.74, skinT[1] * 0.48, skinT[2] * 0.46];
    var mz = cz + HRZ * 0.93;
    var up = [], lo = [], ln = [];
    for (var k = 0; k <= 6; k++) {
      var tt = k / 6, xx = (tt - 0.5) * 0.046;
      var bow = 0.0022 * Math.cos(tt * Math.PI * 2) * (Math.abs(tt - 0.5) < 0.3 ? 1 : 0.4);
      var back = Math.pow(Math.abs(tt - 0.5) * 2, 2) * 0.010;
      var taper = 1 - 0.75 * Math.pow(Math.abs(tt - 0.5) * 2, 3);
      up.push({ p: [cx + xx, cy - 0.050 + bow, mz - back], rx: 0.0042 * taper + 0.0008, ry: 0.0034 * taper + 0.0006, tint: lipC });
      lo.push({ p: [cx + xx, cy - 0.0575, mz - back - 0.0005], rx: 0.0050 * taper + 0.0008, ry: 0.0040 * taper + 0.0006, tint: lipC });
      ln.push({ p: [cx + xx, cy - 0.0538 + bow * 0.3, mz - back + 0.0032], rx: 0.0012, ry: 0.0009, tint: lipD });
    }
    ploft(B, up, 8, { bone: bone, sub: 2, tile: 0, up: [0, 1, 0] });
    ploft(B, lo, 8, { bone: bone, sub: 2, tile: 0, up: [0, 1, 0] });
    ploft(B, ln, 6, { bone: bone, sub: 1, tile: 0, up: [0, 1, 0] });
    /* brows: hair ridges following the brow shelf */
    for (var b2 = -1; b2 <= 1; b2 += 2) {
      ploft(B, [
        { p: [cx + b2 * 0.010, cy + 0.027, cz + HRZ * 0.965], rx: 0.0060, ry: 0.0032, tint: 0.75 },
        { p: [cx + b2 * 0.030, cy + 0.031, cz + HRZ * 0.925], rx: 0.0072, ry: 0.0036, tint: 0.7 },
        { p: [cx + b2 * 0.050, cy + 0.026, cz + HRZ * 0.80], rx: 0.0050, ry: 0.0028, tint: 0.65 },
        { p: [cx + b2 * 0.060, cy + 0.020, cz + HRZ * 0.70], rx: 0.0025, ry: 0.0016, tint: 0.6 }
      ], 8, { bone: bone, sub: 2, tile: A.hair, up: [0, 1, 0] });
    }
  }

  function eyeball(B, x, y, z, bone, eyeT) {
    var seg = 20, rings = 14, r = 0.021;
    var base = B.p.length / 3;
    for (var j = 0; j <= rings; j++) {
      var v = j / rings, ph = v * Math.PI;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var nx = Math.sin(ph) * Math.sin(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.cos(th);
        var fu = 0.5 + Math.atan2(nx, nz) / (Math.PI * 0.62) * 0.5;
        var fv = 0.5 + ny / 0.62 * 0.5;
        B.vert(x + nx * r * 1.05, y + ny * r * 0.62, z + nz * r, 11, fu, fv, eyeT || 1, bone);
      }
    }
    for (var jj = 0; jj < rings; jj++) for (var ii = 0; ii < seg; ii++) {
      var a = base + jj * (seg + 1) + ii, b = a + seg + 1;
      B.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }


  function irisDisc(B, x, y, z, bone, eyeT) {
    /* painted iris and pupil on the front of the eyeball so the eye reads open */
    var seg = 16;
    var base = B.p.length / 3;
    var t = eyeT || [1, 1, 1];
    B.vert(x, y, z + 0.0015, 11, 0.5, 0.5, [0.15, 0.12, 0.10], bone);
    for (var ring = 1; ring <= 3; ring++) {
      var rr = 0.0050 * ring;
      for (var i = 0; i <= seg; i++) {
        var a = i / seg * Math.PI * 2;
        var uu = 0.5 + Math.cos(a) * 0.10 * ring;
        var vv = 0.5 + Math.sin(a) * 0.10 * ring;
        var col = ring === 3 ? [0.92, 0.90, 0.86] : [t[0] * 0.95, t[1] * 0.85, t[2] * 0.7];
        if (ring === 1) col = [0.12, 0.09, 0.07];
        B.vert(x + Math.cos(a) * rr * 1.15, y + Math.sin(a) * rr * 0.62, z, 11, uu, vv, col, bone);
      }
    }
    for (var i2 = 0; i2 < seg; i2++) B.idx.push(base, base + 1 + i2, base + 2 + i2);
    for (var ring2 = 1; ring2 < 3; ring2++) {
      var r0 = base + 1 + (ring2 - 1) * (seg + 1);
      var r1 = base + 1 + ring2 * (seg + 1);
      for (var i3 = 0; i3 < seg; i3++) B.idx.push(r0 + i3, r1 + i3, r0 + i3 + 1, r0 + i3 + 1, r1 + i3, r1 + i3 + 1);
    }
  }

  function eyelids(B, x, y, z, side, bone, skinT) {
    /* upper and lower lid rims: skin bands wrapping the eyeball front, almond outline */
    var r = 0.021;
    for (var lid = 0; lid < 2; lid++) {
      var pts = [];
      var n = 8;
      for (var k = 0; k <= n; k++) {
        var t = k / n; /* 0 inner corner -> 1 outer corner */
        var ax = (t - 0.5) * 2; /* -1..1 */
        var ang = ax * 1.25;
        var px = Math.sin(ang) * (r + 0.0022);
        var lift = lid === 0 ? 1 : -0.78;
        var py = Math.cos(ang) * (r + 0.0022) * lift + (lid === 0 ? 0.0012 : -0.0008);
        /* outer corner slightly raised */
        if (side * ax > 0.4) py += 0.0012;
        var pz = Math.cos(ang) * (r + 0.001) * 0.62 + 0.0035;
        var thick = 0.0026 * (1 - 0.5 * Math.pow(Math.abs(ax), 3));
        pts.push({ p: [x + px, y + py, z + pz], rx: thick * 1.3, ry: thick, tint: lid === 0 ? [skinT[0] * 0.9, skinT[1] * 0.86, skinT[2] * 0.84] : skinT });
      }
      ploft(B, pts, 8, { bone: bone, sub: 2, tile: 0, up: [0, 0, 1] });
    }
    /* upper lid fold / crease shadow line */
    var cr = [];
    for (var c = 0; c <= 6; c++) {
      var tc = c / 6, ac = (tc - 0.5) * 2 * 1.15;
      cr.push({ p: [x + Math.sin(ac) * (r + 0.004), y + Math.cos(ac) * (r + 0.0055) + 0.002, z + Math.cos(ac) * r * 0.45 + 0.002], rx: 0.0012, ry: 0.001, tint: [skinT[0] * 0.72, skinT[1] * 0.66, skinT[2] * 0.64] });
    }
    ploft(B, cr, 6, { bone: bone, sub: 1, tile: 0, up: [0, 0, 1] });
  }


  function lidsAlmond(B, x, y, z, side, bone, skinT) {
    /* thin upper and lower lid rims around an almond eye, leaving the iris open */
    var r = 0.021;
    for (var lid = 0; lid < 2; lid++) {
      var pts = [];
      for (var k = 0; k <= 8; k++) {
        var t = k / 8, ax = (t - 0.5) * 2;
        var px = ax * r * 1.15;
        var arch = Math.sqrt(Math.max(0, 1 - ax * ax));
        var py = (lid === 0 ? 1 : -1) * arch * r * 0.66;
        if (side * ax > 0.35) py += 0.0014;
        var pz = 0.016 + 0.004 * arch;
        var thick = lid === 0 ? 0.0024 : 0.0016;
        pts.push({ p: [x + px, y + py, z + pz], rx: thick * 1.6, ry: thick, tint: lid === 0 ? [skinT[0]*0.78, skinT[1]*0.70, skinT[2]*0.66] : [skinT[0]*0.92, skinT[1]*0.86, skinT[2]*0.82] });
      }
      ploft(B, pts, 6, { bone: bone, sub: 2, tile: 0, up: [0, 1, 0] });
    }
  }

  function ear(B, x, y, z, side, bone, skinT) {
    var seg = 18, rings = 8;
    var base = B.p.length / 3;
    for (var j = 0; j <= rings; j++) {
      var v = j / rings;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var ey = Math.cos(th) * 0.031 * v;
        var ez = Math.sin(th) * 0.019 * v;
        var out = 0.008 * Math.sin(v * Math.PI) - 0.006 * (1 - v) + (v > 0.85 ? 0.003 : 0);
        var t = [skinT[0] * (v < 0.6 ? 0.86 : 1.0), skinT[1] * (v < 0.6 ? 0.80 : 0.97), skinT[2] * (v < 0.6 ? 0.78 : 0.95)];
        B.vert(x + side * out, y + ey, z + ez - 0.003 * v, 0, u, v, t, bone);
      }
    }
    for (var jj = 0; jj < rings; jj++) for (var ii = 0; ii < seg; ii++) {
      var a = base + jj * (seg + 1) + ii, b = a + seg + 1;
      B.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  /* ======================= hair, beards, caps, helms ======================= */
  function hairShell(B, A, bone, hc, tile, hairline, thick) {
    var seg = 48, rows = 16;
    var cx = hc[0], cy = hc[1], cz = hc[2];
    var RX = HRX + 0.006, RY = HRY + 0.006, RZ = HRZ + 0.006;
    thick = thick || 1;
    var base = B.p.length / 3;
    for (var j = 0; j <= rows; j++) {
      var v = j / rows;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var front = Math.cos(th);
        var side = Math.abs(Math.sin(th));
        var limit = hairline(front, side, th);
        var ph = v * limit;
        var nx = Math.sin(ph) * Math.sin(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.cos(th);
        var strand = 1 + 0.030 * Math.sin(th * 26 + v * 4) * v + 0.018 * Math.sin(th * 11 - v * 6);
        var puff = thick + 0.05 * Math.sin(v * Math.PI) ;
        var x = nx * RX * strand * puff, y = ny * RY * puff + 0.003, z = nz * RZ * strand * puff;
        if (nz < 0) z *= 1.05;
        var lum = 0.82 + 0.28 * (Math.sin(th * 26 + v * 4) * 0.5 + 0.5) - 0.12 * v;
        B.vert(cx + x, cy + y, cz + z, tile, u * 3, 1 - v, lum, bone);
      }
    }
    for (var jj = 0; jj < rows; jj++) for (var ii = 0; ii < seg; ii++) {
      var a = base + jj * (seg + 1) + ii, b = a + seg + 1;
      B.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  function lock(B, pts, r0, r1, tile, bone, flat, tint) {
    var arr = [];
    for (var i = 0; i < pts.length; i++) {
      var t = i / (pts.length - 1);
      var r = r0 + (r1 - r0) * t;
      arr.push({ p: pts[i], rx: r, ry: r * (flat || 0.7), tile: tile, tint: (tint == null ? 1 : tint) * (0.82 + 0.26 * (Math.sin(t * 9 + i) * 0.5 + 0.5)), bone: bone });
    }
    ploft(B, arr, 8, { sub: 2, tile: tile });
  }

  /* jaw surface helper: point on the jaw/cheek at angle th (0 front), vertical level */
  function jawSurf(hc, th, y, out) {
    var cx = hc[0], cy = hc[1], cz = hc[2];
    var yn = (y - cy) / HRY;
    var jaw = yn < -0.15 ? 1 - 0.16 * Math.pow(Math.min(1, (-yn - 0.15) / 0.85), 1.2) : 1;
    var rr = Math.sqrt(Math.max(0.05, 1 - yn * yn));
    var x = cx + Math.sin(th) * HRX * jaw * rr * 0 + Math.sin(th) * (HRX * jaw) * Math.max(rr, 0.55);
    var z = cz + Math.cos(th) * HRZ * Math.max(rr, 0.55);
    var s = Math.sin(th), c = Math.cos(th);
    var l = Math.sqrt(s * s + c * c) || 1;
    return [x + s / l * out, y, z + c / l * out];
  }

  function beardLocks(B, A, bone, hc, tile, style) {
    /* organic tapered locks growing from the jaw and chin, hugging the face */
    var cx = hc[0], cy = hc[1], cz = hc[2];
    if (style === 'stubble') return;
    var n = style === 'full' ? 15 : style === 'trim' ? 13 : 13;
    var drop = style === 'full' ? 0.078 : style === 'trim' ? 0.030 : 0.038;
    for (var i = 0; i < n; i++) {
      var u = i / (n - 1);
      var th = -1.95 + u * 3.9;
      var frontness = Math.cos(th);
      var sideAmt = Math.abs(Math.sin(th));
      /* root: sideburns start at cheekbone height, front roots sit just under the lower lip */
      var rootY = cy - 0.030 - 0.012 * sideAmt;
      if (frontness > 0.25) rootY = cy - 0.066 + 0.004 * (1 - frontness);
      var len = drop * (0.55 + 0.45 * Math.max(0, frontness)) + 0.012 * sideAmt * (style === 'full' ? 1 : 0.4);
      if (style !== 'full') len *= 0.9;
      var tipY = rootY - len - (style === 'full' ? 0.012 : 0.004);
      if (tipY < cy - HRY - (style === 'full' ? 0.040 : 0.012)) tipY = cy - HRY - (style === 'full' ? 0.040 : 0.012);
      var pts = [];
      for (var k = 0; k <= 4; k++) {
        var t = k / 4;
        var y = rootY + (tipY - rootY) * t;
        var out = 0.006 + 0.004 * Math.sin(t * Math.PI) - 0.002 * t;
        /* below the chin the locks fall straight and tuck inward toward the neck */
        var p = jawSurf(hc, th + 0.05 * Math.sin(i * 2.1) * t, y, out);
        if (y < cy - HRY * 0.92) {
          var chinZ = cz + HRZ * 0.62;
          p[2] = p[2] * (1 - 0.35) + (chinZ + 0.012) * 0.35 * Math.max(0, frontness) + p[2] * 0.0 + p[2] * 0.0;
          p[2] = cz + (p[2] - cz) * 0.92;
          p[0] = cx + (p[0] - cx) * 0.94;
        }
        pts.push(p);
      }
      var w = style === 'full' ? 0.0155 : 0.0095;
      lock(B, pts, w, w * 0.35, tile, bone, 0.55, 0.95 + 0.1 * ((i % 3) - 1));
    }
    /* chin mass under the lower lip so the beard reads joined to the jaw */
    if (style === 'full' || style === 'trim') {
      lock(B, [
        [cx, cy - 0.070, cz + HRZ * 0.98],
        [cx, cy - 0.095, cz + HRZ * 0.92],
        [cx, cy - HRY - (style === 'full' ? 0.010 : 0.002), cz + HRZ * 0.62]
      ], 0.020, 0.008, tile, bone, 0.6, 0.9);
    }
  }

  function moustache(B, A, bone, hc, tile, big) {
    var cx = hc[0], cy = hc[1], cz = hc[2];
    var nz0 = cz + HRZ;
    for (var s = -1; s <= 1; s += 2) {
      var pts = [
        [cx + s * 0.003, cy - 0.0435, nz0 + 0.004],
        [cx + s * 0.014, cy - 0.0445, nz0 + 0.006],
        [cx + s * 0.026, cy - 0.0475, nz0 - 0.002],
        [cx + s * 0.034, cy - (big ? 0.056 : 0.052), nz0 - 0.012]
      ];
      if (big) pts.push([cx + s * 0.036, cy - 0.068, nz0 - 0.020]);
      lock(B, pts, big ? 0.0075 : 0.0058, 0.0022, tile, bone, 0.75, 1.0);
    }
  }

  function buildHair(B, arch, A, bone, hc) {
    var tile = A.hair;
    var cx = hc[0], cy = hc[1], cz = hc[2];
    if (A.hairStyle === 'helm') {
      helm(B, bone, hc);
      beardLocks(B, A, bone, hc, tile, 'short');
      moustache(B, A, bone, hc, tile, false);
      return;
    }
    if (A.hairStyle === 'cap') {
      hairShell(B, A, bone, hc, tile, function (front) { return 1.22 - 0.08 * Math.max(0, front); }, 1.0);
      /* woollen Celtic bonnet: soft rounded body with a turned-up band */
      vloft(B, [
        { y: cy + 0.052, rx: HRX + 0.008, rz: HRZ + 0.008, cz: cz - 0.003 },
        { y: cy + 0.066, rx: HRX + 0.016, rz: HRZ + 0.016, cz: cz - 0.004 },
        { y: cy + 0.080, rx: HRX + 0.012, rz: HRZ + 0.012, cz: cz - 0.006 },
        { y: cy + 0.104, rx: HRX + 0.014, rz: HRZ + 0.013, cz: cz - 0.010 },
        { y: cy + 0.124, rx: HRX - 0.004, rz: HRZ - 0.006, cz: cz - 0.016 },
        { y: cy + 0.136, rx: 0.040, rz: 0.042, cz: cz - 0.020 },
        { y: cy + 0.141, rx: 0.006, rz: 0.006, cz: cz - 0.020 }
      ], 40, { tile: 4, bone: bone, sub: 2, tint: 1.0, mod: function (ang, y) { return 1 + 0.018 * Math.sin(ang * 18); } });
      /* band */
      vloft(B, [
        { y: cy + 0.050, rx: HRX + 0.012, rz: HRZ + 0.012, cz: cz - 0.003 },
        { y: cy + 0.070, rx: HRX + 0.018, rz: HRZ + 0.018, cz: cz - 0.004 }
      ], 40, { tile: 4, bone: bone, sub: 1, tint: 0.72, capBottom: false, capTop: false });
      return;
    }
    if (A.hairStyle === 'braids') {
      hairShell(B, A, bone, hc, tile, function (front, side) { return 1.32 - 0.22 * Math.max(0, front) + 0.22 * side; }, 1.03);
      /* centre parting strands swept back */
      for (var s = -1; s <= 1; s += 2) {
        lock(B, [
          [cx + s * 0.004, cy + HRY + 0.004, cz + 0.01],
          [cx + s * 0.030, cy + HRY - 0.012, cz + HRZ * 0.62],
          [cx + s * 0.062, cy + 0.070, cz + HRZ * 0.80],
          [cx + s * 0.084, cy + 0.030, cz + HRZ * 0.40]
        ], 0.014, 0.008, tile, bone, 0.55);
        /* braid hanging in front of the shoulder */
        var pts = [];
        for (var k = 0; k <= 8; k++) {
          var t = k / 8;
          pts.push([cx + s * (HRX + 0.012 + 0.004 * Math.sin(t * 9)), cy - 0.010 - t * 0.20, cz + 0.030 + 0.004 * Math.cos(t * 9)]);
        }
        var arr = [];
        for (var q = 0; q < pts.length; q++) {
          var tq = q / (pts.length - 1);
          arr.push({ p: pts[q], rx: 0.015 * (1 - 0.45 * tq), ry: 0.013 * (1 - 0.45 * tq), tile: tile, bone: bone,
            mod: function (ang, tt) { return 1 + 0.16 * Math.cos(ang * 2 + tt * 40); }, tint: 0.95 });
        }
        ploft(B, arr, 12, { sub: 3, tile: tile });
        /* tie */
        vloft(B, [
          { y: cy - 0.196, cx: cx + s * (HRX + 0.012), cz: cz + 0.030, rx: 0.011, rz: 0.010 },
          { y: cy - 0.184, cx: cx + s * (HRX + 0.012), cz: cz + 0.030, rx: 0.011, rz: 0.010 }
        ], 10, { tile: 5, bone: bone, sub: 1 });
      }
      beardLocks(B, A, bone, hc, tile, 'trim');
      moustache(B, A, bone, hc, tile, false);
      return;
    }
    /* tousled clansman hair, windswept locks */
    hairShell(B, A, bone, hc, tile, function (front, side) { return 1.30 - 0.16 * Math.max(0, front) + 0.30 * side; }, 1.04);
    for (var q2 = 0; q2 < 9; q2++) {
      var th = 0.9 + q2 * 0.62;
      var sx = Math.sin(th), sz = Math.cos(th);
      var sweep = 0.012 * ((q2 % 3) - 1);
      lock(B, [
        [cx + sx * 0.05, cy + HRY - 0.004, cz + sz * 0.05],
        [cx + sx * (HRX + 0.012), cy + 0.070 + 0.012 * (q2 % 2), cz + sz * (HRZ + 0.012)],
        [cx + sx * (HRX + 0.016) + sweep, cy + 0.010 - 0.018 * (q2 % 3), cz + sz * (HRZ + 0.016)],
        [cx + sx * (HRX + 0.010) + sweep * 1.6, cy - 0.045 - 0.014 * (q2 % 2), cz + sz * (HRZ + 0.010)]
      ], 0.017, 0.005, tile, bone, 0.55);
    }
    /* fringe swept to one side */
    lock(B, [
      [cx - 0.01, cy + HRY - 0.002, cz + 0.02],
      [cx + 0.02, cy + 0.092, cz + HRZ * 0.86],
      [cx + 0.05, cy + 0.070, cz + HRZ * 0.92],
      [cx + 0.072, cy + 0.050, cz + HRZ * 0.70]
    ], 0.016, 0.005, tile, bone, 0.5);
    beardLocks(B, A, bone, hc, tile, 'full');
    moustache(B, A, bone, hc, tile, true);
  }

  function helm(B, bone, hc) {
    /* darkened-steel conical nasal helm: riveted brow band, ridge crest, nasal bar */
    var cx = hc[0], cy = hc[1], cz = hc[2];
    var iron = 1.0;
    vloft(B, [
      { y: cy + 0.030, rx: HRX + 0.012, rz: HRZ + 0.012, cz: cz - 0.004 },
      { y: cy + 0.060, rx: HRX + 0.014, rz: HRZ + 0.014, cz: cz - 0.004 },
      { y: cy + 0.100, rx: HRX + 0.008, rz: HRZ + 0.008, cz: cz - 0.006 },
      { y: cy + 0.135, rx: HRX - 0.012, rz: HRZ - 0.012, cz: cz - 0.008 },
      { y: cy + 0.165, rx: HRX - 0.040, rz: HRZ - 0.040, cz: cz - 0.010 },
      { y: cy + 0.190, rx: 0.018, rz: 0.018, cz: cz - 0.012 },
      { y: cy + 0.206, rx: 0.004, rz: 0.004, cz: cz - 0.012 }
    ], 40, { bone: bone, sub: 2, tile: 15, tint: [0.92, 0.95, 1.02], mod: function (ang) { return 1 + 0.010 * Math.cos(ang * 4); } });
    /* ridge crest front-to-back */
    var ridge = [];
    for (var k = 0; k <= 8; k++) {
      var t = k / 8;
      var zz = cz - 0.012 + (t - 0.5) * 2 * (HRZ + 0.012);
      var yy = cy + 0.206 - Math.pow(Math.abs(t - 0.5) * 2, 1.5) * 0.17;
      ridge.push({ p: [cx, yy + 0.004, zz], rx: 0.0045, ry: 0.006, tint: [1.15, 1.17, 1.22] });
    }
    ploft(B, ridge, 8, { bone: bone, sub: 1, tile: 15, up: [0, 1, 0] });
    /* riveted brow band */
    vloft(B, [
      { y: cy + 0.024, rx: HRX + 0.016, rz: HRZ + 0.016, cz: cz - 0.004 },
      { y: cy + 0.046, rx: HRX + 0.017, rz: HRZ + 0.017, cz: cz - 0.004 }
    ], 40, { bone: bone, sub: 1, tile: 15, tint: [1.12, 1.14, 1.2], capBottom: false, capTop: false });
    for (var r = 0; r < 14; r++) {
      var a = r / 14 * Math.PI * 2;
      var rxp = cx + Math.sin(a) * (HRX + 0.018), rzp = cz - 0.004 + Math.cos(a) * (HRZ + 0.018);
      ploft(B, [
        { p: [rxp - Math.sin(a) * 0.002, cy + 0.035, rzp - Math.cos(a) * 0.002], rx: 0.0036, ry: 0.0036, tint: [1.3, 1.22, 0.9] },
        { p: [rxp + Math.sin(a) * 0.003, cy + 0.035, rzp + Math.cos(a) * 0.003], rx: 0.0028, ry: 0.0028, tint: [1.3, 1.22, 0.9] }
      ], 6, { bone: bone, sub: 1, tile: 12 });
    }
    /* nasal bar */
    strip(B, [
      { p: [cx, cy + 0.040, cz + HRZ + 0.016] },
      { p: [cx, cy - 0.005, cz + HRZ + 0.030] },
      { p: [cx, cy - 0.040, cz + HRZ + 0.024] }
    ], 0.016, 0.007, 15, [1.1, 1.12, 1.18], bone);
    /* short mail aventail at the back and sides */
    vloft(B, [
      { y: cy - 0.070, rx: HRX + 0.020, rz: HRZ + 0.018, cz: cz - 0.012 },
      { y: cy + 0.000, rx: HRX + 0.016, rz: HRZ + 0.016, cz: cz - 0.006 },
      { y: cy + 0.030, rx: HRX + 0.013, rz: HRZ + 0.013, cz: cz - 0.004 }
    ], 36, { bone: bone, sub: 2, tile: 6, capBottom: false, capTop: false, mod: function (ang) { return Math.cos(ang) > 0.55 ? 0.0 + 0.0001 : 1; } });
  }

  /* ======================= body, limbs, wardrobe, gear ======================= */
  var BONE = { root: 0, head: 1, armL: 2, armR: 3, legL: 4, legR: 5 };

  function torsoTile(arch) { return arch === 'farmer' ? 4 : arch === 'clansman' ? 3 : arch === 'archer' ? 5 : 6; }

  function buildTorso(B, arch, R) {
    var tile = torsoTile(arch);
    var farmer = arch === 'farmer';
    var tt = farmer ? [1.0, 1.0, 1.0] : 1;
    vloft(B, [
      { y: 0.86, rx: 0.150, rz: 0.100, tile: tile },
      { y: 0.94, rx: 0.166, rz: 0.110, tile: tile },
      { y: 1.04, rx: 0.160, rz: 0.106, tile: tile },
      { y: 1.16, rx: 0.174, rz: 0.114, tile: tile },
      { y: 1.27, rx: 0.192, rz: 0.120, tile: tile },
      { y: 1.36, rx: 0.268, rz: 0.126, tile: tile },
      { y: 1.43, rx: 0.312, rz: 0.122, tile: tile },
      { y: 1.475, rx: 0.292, rz: 0.112, tile: tile },
      { y: 1.510, rx: 0.220, rz: 0.100, tile: tile },
      { y: 1.540, rx: 0.112, rz: 0.078, tile: 0 },
      { y: 1.570, rx: 0.062, rz: 0.058, tile: 0 },
      { y: 1.600, rx: 0.052, rz: 0.050, cz: 0.004, tile: 0 },
      { y: 1.625, rx: 0.050, rz: 0.048, cz: 0.006, tile: 0 }
    ], 40, { bone: BONE.root, sub: 2, mod: function (ang, y) {
      var front = Math.cos(ang);
      var chest = y > 1.22 && y < 1.44 ? 1 + 0.05 * Math.max(0, front) * Math.sin((y - 1.22) / 0.22 * Math.PI) : 1;
      var folds = y < 1.40 && y > 0.9 ? 1 + 0.016 * Math.sin(ang * 9 + y * 4) : 1;
      /* trapezius slope shading is geometry: widen slightly toward shoulders */
      return chest * folds;
    }, tint: function (ang, y) {
      var skin = STY[arch].skin;
      if (y > 1.52) return [skin[0] * (y < 1.56 ? 0.86 : 0.97), skin[1] * (y < 1.56 ? 0.84 : 0.96), skin[2] * (y < 1.56 ? 0.84 : 0.96)];
      var ao = y < 0.95 ? 0.82 : 1;
      if (farmer) return [1.02 * ao, 1.06 * ao, 0.92 * ao];
      return ao;
    } });
    /* wide buckled leather belt */
    vloft(B, [
      { y: 0.950, rx: 0.176, rz: 0.118 },
      { y: 1.020, rx: 0.180, rz: 0.121 }
    ], 40, { bone: BONE.root, sub: 1, tile: 5, tint: 0.85, capBottom: false, capTop: false });
    /* Celtic buckle */
    vloft(B, [
      { y: 0.962, cx: 0, cz: 0.124, rx: 0.026, rz: 0.006 },
      { y: 0.985, cx: 0, cz: 0.128, rx: 0.030, rz: 0.007 },
      { y: 1.008, cx: 0, cz: 0.124, rx: 0.026, rz: 0.006 }
    ], 16, { bone: BONE.root, sub: 1, tile: 12 });
    strip(B, [{ p: [0, 0.985, 0.126] }, { p: [0, 0.985, 0.137] }], 0.006, 0.040, 12, 1.2, BONE.root);

    if (farmer) {
      /* pale linen linen leine showing at collar and sleeves; moss tunic is the torso.
         dark-brown leather work vest over it */
      vloft(B, [
        { y: 0.975, rx: 0.172, rz: 0.116 },
        { y: 1.06, rx: 0.170, rz: 0.116 },
        { y: 1.18, rx: 0.180, rz: 0.122 },
        { y: 1.28, rx: 0.196, rz: 0.126 },
        { y: 1.36, rx: 0.206, rz: 0.124 },
        { y: 1.41, rx: 0.190, rz: 0.116 }
      ], 40, { bone: BONE.root, sub: 2, tile: 5, tint: 0.72, capBottom: false, capTop: false,
        capBottom: false, capTop: false });
      /* three bronze vest buttons down the front */
      for (var b = 0; b < 3; b++) {
        var by = 1.08 + b * 0.10;
        vloft(B, [
          { y: by - 0.009, cx: 0.0, cz: 0.130, rx: 0.010, rz: 0.004 },
          { y: by + 0.009, cx: 0.0, cz: 0.130, rx: 0.010, rz: 0.004 }
        ], 10, { bone: BONE.root, sub: 1, tile: 12 });
      }
      /* pale linen collar */
      vloft(B, [
        { y: 1.47, rx: 0.150, rz: 0.100 },
        { y: 1.515, rx: 0.086, rz: 0.074 },
        { y: 1.535, rx: 0.066, rz: 0.060 }
      ], 32, { bone: BONE.root, sub: 1, tile: 3, tint: 1.05, capBottom: false, capTop: false });
    }
    if (arch === 'archer') {
      /* quilted brigandine: diamond quilting tint + rows of brass studs */
      for (var row = 0; row < 5; row++) {
        var yy = 1.06 + row * 0.068;
        var rad = yy < 1.16 ? 0.176 : yy < 1.27 ? 0.192 : 0.212;
        var rzz = 0.124;
        var cnt = 10;
        for (var c = 0; c < cnt; c++) {
          var a2 = -1.25 + c / (cnt - 1) * 2.5 + (row % 2) * 0.12;
          if (Math.abs(a2) > 1.35) continue;
          var px = Math.sin(a2) * (rad + 0.004), pz = Math.cos(a2) * (rzz + 0.004);
          ploft(B, [
            { p: [px * 0.99, yy, pz * 0.99], rx: 0.0055, ry: 0.0055, tint: 1.2 },
            { p: [px * 1.03, yy, pz * 1.03], rx: 0.0042, ry: 0.0042, tint: 1.25 }
          ], 6, { bone: BONE.root, sub: 1, tile: 12 });
        }
      }
    }
  }

  function pleatMod(n, amp) {
    return function (ang) {
      var t = ang * n / (Math.PI * 2);
      var f = t - Math.floor(t);
      /* knife pleat: long outer face, sharp fold inward */
      var k = f < 0.70 ? f / 0.70 : (1 - f) / 0.30;
      return 1 + amp * (k - 0.5) * 2;
    };
  }

  function sporran(B, front) {
    /* leather/fur pouch with bronze cantle and three tassels */
    vloft(B, [
      { y: 0.745, cx: 0, cz: front - 0.004, rx: 0.030, rz: 0.018 },
      { y: 0.775, cx: 0, cz: front, rx: 0.066, rz: 0.034 },
      { y: 0.835, cx: 0, cz: front + 0.004, rx: 0.080, rz: 0.040 },
      { y: 0.895, cx: 0, cz: front, rx: 0.074, rz: 0.036 },
      { y: 0.925, cx: 0, cz: front - 0.008, rx: 0.056, rz: 0.028 }
    ], 24, { bone: BONE.root, sub: 2, tile: 8, tint: 1.35, mod: function (ang) { return 1 + 0.05 * Math.cos(ang * 12); } });
    /* bronze cantle */
    vloft(B, [
      { y: 0.905, cx: 0, cz: front + 0.004, rx: 0.070, rz: 0.036 },
      { y: 0.925, cx: 0, cz: front + 0.006, rx: 0.066, rz: 0.034 },
      { y: 0.940, cx: 0, cz: front, rx: 0.040, rz: 0.022 }
    ], 24, { bone: BONE.root, sub: 1, tile: 12, tint: 1.1 });
    vloft(B, [
      { y: 0.912, cx: 0, cz: front + 0.040, rx: 0.014, rz: 0.004 },
      { y: 0.928, cx: 0, cz: front + 0.040, rx: 0.014, rz: 0.004 }
    ], 12, { bone: BONE.root, sub: 1, tile: 12, tint: 1.3 });
    for (var t = -1; t <= 1; t++) {
      var tx = t * 0.040;
      ploft(B, [
        { p: [tx, 0.905, front + 0.036], rx: 0.0035, ry: 0.0035, tile: 5 },
        { p: [tx, 0.800, front + 0.044], rx: 0.0035, ry: 0.0035, tile: 5 },
        { p: [tx, 0.770, front + 0.044], rx: 0.012, ry: 0.012, tile: 8, tint: 1.4 },
        { p: [tx, 0.735, front + 0.044], rx: 0.015, ry: 0.015, tile: 8, tint: 1.3 },
        { p: [tx, 0.705, front + 0.042], rx: 0.006, ry: 0.006, tile: 8, tint: 1.2 }
      ], 8, { bone: BONE.root, sub: 2, tile: 5 });
    }
  }


  function kiltFront(B, tile, hem) {
    /* The lofted kilt shell faces inward on its front half, so lay a pleated front panel over it.
       Grid follows the kilt radius, with knife-pleat ridges and outward winding. */
    var cols = 72, rowsN = 10;
    var base = B.p.length / 3;
    var a0 = -1.15, a1 = 1.15;
    function radius(y) {
      var t = (y - hem) / (0.965 - hem);
      t = Math.max(0, Math.min(1, t));
      var rx = 0.262 + (0.178 - 0.262) * t;
      var rz = 0.236 + (0.142 - 0.236) * t;
      var cz = 0.030 + (0.010 - 0.030) * t;
      return [rx, rz, cz];
    }
    for (var j = 0; j <= rowsN; j++) {
      var y = hem + (0.955 - hem) * (j / rowsN);
      var R = radius(y);
      for (var i = 0; i <= cols; i++) {
        var u = i / cols;
        var ang = a0 + (a1 - a0) * u;
        var t = ang * 18 / (Math.PI * 2);
        var f = t - Math.floor(t);
        var k = f < 0.70 ? f / 0.70 : (1 - f) / 0.30;
        var m = 1 + 0.28 * (k - 0.5);
        var edge = Math.min(1, Math.min(u, 1 - u) / 0.08);
        var rr = 1.012 * m;
        var x = Math.sin(ang) * R[0] * rr;
        var z = R[2] + Math.cos(ang) * R[1] * rr;
        var shade = 0.50 + 0.62 * k;
        if (y < hem + 0.025) shade *= 0.82;
        B.vert(x, y, z, tile, u * 2, (y - hem) / 0.5, shade, BONE.root);
      }
    }
    for (var jj = 0; jj < rowsN; jj++) for (var ii = 0; ii < cols; ii++) {
      var a = base + jj * (cols + 1) + ii, b = a + cols + 1;
      /* outward (+Z) */
      B.idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  function buildKilt(B, arch) {
    var tile = arch === 'clansman' ? 1 : 2;
    if (arch === 'farmer') {
      /* hips of the trousers, smooth, joining the legs */
      vloft(B, [
        { y: 0.66, rx: 0.156, rz: 0.108 },
        { y: 0.76, rx: 0.168, rz: 0.114 },
        { y: 0.88, rx: 0.172, rz: 0.116 },
        { y: 0.97, rx: 0.168, rz: 0.114 }
      ], 36, { bone: BONE.root, sub: 2, tile: 14, tint: [0.78, 0.74, 0.66], mod: function (ang) { return 1 + 0.012 * Math.sin(ang * 7); } });
      return;
    }
    var hem = arch === 'clansman' ? 0.50 : 0.53;
    vloft(B, [
      { y: hem, rx: 0.262, rz: 0.236, cz: 0.030 },
      { y: hem + 0.05, rx: 0.256, rz: 0.230, cz: 0.028 },
      { y: 0.72, rx: 0.232, rz: 0.208, cz: 0.024 },
      { y: 0.86, rx: 0.202, rz: 0.178, cz: 0.018 },
      { y: 0.965, rx: 0.178, rz: 0.142, cz: 0.010 }
    ], 144, { bone: BONE.root, sub: 2, tile: tile, mod: pleatMod(14, 0.26), capBottom: false, tint: function (ang, y) {
      var t = ang * 18 / (Math.PI * 2); var f = t - Math.floor(t);
      var shade = 0.50 + 0.62 * (f < 0.70 ? f / 0.70 : (1 - f) / 0.30);
      return shade * (y < hem + 0.025 ? 0.82 : 1);
    } });
    /* inner lining so the hem reads thick, no see-through */
    vloft(B, [
      { y: hem + 0.002, rx: 0.236, rz: 0.212, cz: 0.030 },
      { y: 0.80, rx: 0.200, rz: 0.176, cz: 0.024 }
    ], 48, { bone: BONE.root, sub: 1, tile: tile, tint: 0.55, capBottom: true, capTop: false });
    kiltFront(B, tile, hem);
    sporran(B, 0.262);
    if (arch === 'clansman') {
      /* plaid sash over left shoulder, across chest */
      strip(B, [
        { p: [-0.19, 1.49, -0.02], w: 0.15 },
        { p: [-0.16, 1.41, 0.10], w: 0.16 },
        { p: [-0.06, 1.28, 0.140], w: 0.15 },
        { p: [0.08, 1.14, 0.140], w: 0.15 },
        { p: [0.17, 1.02, 0.10], w: 0.14 }
      ], 0.15, 0.018, 1, 1.0, BONE.root, 0.06);
      strip(B, [
        { p: [-0.18, 1.49, -0.04], w: 0.17 },
        { p: [-0.12, 1.31, -0.135], w: 0.24 },
        { p: [-0.02, 1.11, -0.145], w: 0.28 },
        { p: [0.02, 0.94, -0.14], w: 0.26 }
      ], 0.24, 0.016, 1, 0.9, BONE.root, 0.05);
      /* Celtic bronze ring brooch on the shoulder */
      var bx = -0.165, by = 1.405, bz = 0.118;
      var ring = [];
      for (var k = 0; k <= 16; k++) {
        var a = k / 16 * Math.PI * 2;
        ring.push([bx + Math.cos(a) * 0.026, by + Math.sin(a) * 0.026, bz]);
      }
      /* ring as small beads along circle */
      for (var q = 0; q < 16; q++) {
        var a0 = q / 16 * Math.PI * 2, a1 = (q + 1) / 16 * Math.PI * 2;
        ploft(B, [
          { p: [bx + Math.cos(a0) * 0.026, by + Math.sin(a0) * 0.026, bz], rx: 0.0055, ry: 0.0045 },
          { p: [bx + Math.cos(a1) * 0.026, by + Math.sin(a1) * 0.026, bz], rx: 0.0055, ry: 0.0045 }
        ], 6, { bone: BONE.root, sub: 1, tile: 12, tint: 1.15 });
      }
      /* pin */
      ploft(B, [
        { p: [bx - 0.034, by - 0.030, bz + 0.004], rx: 0.0028, ry: 0.0028 },
        { p: [bx + 0.030, by + 0.034, bz + 0.004], rx: 0.0022, ry: 0.0022 }
      ], 6, { bone: BONE.root, sub: 1, tile: 12, tint: 1.2 });
    } else {
      strip(B, [
        { p: [0.18, 1.47, -0.02], w: 0.055 },
        { p: [0.10, 1.29, 0.135], w: 0.055 },
        { p: [-0.06, 1.09, 0.135], w: 0.055 },
        { p: [-0.16, 0.99, 0.06], w: 0.055 }
      ], 0.055, 0.012, 5, 0.9, BONE.root);
      if (arch === 'guard') {
        ploft(B, [
          { p: [-0.19, 0.99, -0.02], rx: 0.020, ry: 0.012, tile: 5 },
          { p: [-0.24, 0.78, -0.04], rx: 0.022, ry: 0.012, tile: 5 },
          { p: [-0.28, 0.58, -0.05], rx: 0.016, ry: 0.009, tile: 5 },
          { p: [-0.29, 0.54, -0.05], rx: 0.006, ry: 0.004, tile: 12 }
        ], 10, { bone: BONE.root, tile: 5 });
      }
    }
  }

  /* arm axis: kept close to the rig pivot so limb animation stays natural */
  function armX(side, R, y) {
    var piv = side < 0 ? R.armL : R.armR;
    var sy = piv[1];
    var base = Math.abs(piv[0]) - 0.100;
    var drop = Math.max(0, sy - y);
    return side * (base + 0.010 * Math.min(1, drop / 0.3) + 0.012 * Math.max(0, (drop - 0.32) / 0.25));
  }

  function buildArm(B, side, arch, R) {
    var piv = side < 0 ? R.armL : R.armR;
    var bone = side < 0 ? BONE.armL : BONE.armR;
    B.bone = bone;
    var sy = piv[1];
    var farmer = arch === 'farmer';
    var warrior = arch === 'archer' || arch === 'guard';
    var skin = STY[arch].skin;
    var sleeve = farmer ? 3 : arch === 'clansman' ? 3 : arch === 'archer' ? 5 : 6;
    function tileAt(y) {
      if (farmer) return y < sy - 0.30 ? 0 : 3;
      if (warrior) return y < sy - 0.34 ? 5 : sleeve;
      return sleeve;
    }
    var ys = [sy + 0.035, sy - 0.01, sy - 0.07, sy - 0.15, sy - 0.24, sy - 0.30, sy - 0.36, sy - 0.43, sy - 0.49, sy - 0.535];
    var rs = [0.040, 0.066, 0.064, 0.058, 0.052, 0.050, 0.048, 0.043, 0.037, 0.033];
    var rings = [];
    for (var i = 0; i < ys.length; i++) {
      var y = ys[i];
      var tl = tileAt(y);
      rings.push({ y: y, cx: armX(side, R, y), cz: y < sy - 0.30 ? 0.012 * Math.min(1, (sy - 0.30 - y) / 0.2) : 0, rx: rs[i], rz: rs[i] * 0.96, tile: tl, bone: bone, tint: tl === 0 ? skin : (farmer ? [1.08, 1.04, 0.96] : 1) });
    }
    vloft(B, rings, 24, { sub: 2, bone: bone, mod: function (ang, y) {
      var elbow = gauss(y - (sy - 0.29), 0.03) * 0.05;
      var muscle = gauss(y - (sy - 0.14), 0.06) * 0.04;
      return 1 + elbow + muscle;
    } });
    /* deltoid cap: rounded shoulder overlapping torso and upper arm, sloping */
    var dx = side * (Math.abs(piv[0]) - 0.108);
    vloft(B, [
      { y: sy - 0.12, cx: dx + side * 0.002, rx: 0.052, rz: 0.056, tile: sleeve },
      { y: sy - 0.05, cx: dx + side * 0.000, rx: 0.062, rz: 0.064, tile: sleeve },
      { y: sy + 0.010, cx: dx - side * 0.012, rx: 0.064, rz: 0.062, tile: sleeve },
      { y: sy + 0.048, cx: dx - side * 0.036, rx: 0.052, rz: 0.052, tile: sleeve },
      { y: sy + 0.072, cx: dx - side * 0.062, rx: 0.030, rz: 0.034, tile: sleeve },
      { y: sy + 0.086, cx: dx - side * 0.086, rx: 0.010, rz: 0.012, tile: sleeve }
    ], 26, { bone: bone, sub: 2, tile: sleeve, tint: farmer ? [1.02, 1.00, 0.94] : 0.96 });

    if (arch === 'guard') {
      /* curved riveted dark leather / iron pauldrons hugging the shoulder */
      for (var L = 0; L < 3; L++) {
        var top = sy + 0.075 - L * 0.040;
        var out = 0.006 * L;
        vloft(B, [
          { y: top - 0.050, cx: dx + side * (0.010 + out), rx: 0.080 + out, rz: 0.084 + out },
          { y: top - 0.030, cx: dx + side * (0.006 + out), rx: 0.086 + out, rz: 0.088 + out },
          { y: top - 0.006, cx: dx - side * 0.004, rx: 0.080 + out * 0.5, rz: 0.082 },
          { y: top + 0.010, cx: dx - side * 0.020, rx: 0.060, rz: 0.064 }
        ], 26, { bone: bone, sub: 2, tile: L === 0 ? 15 : 5, tint: L === 0 ? [0.95, 0.97, 1.04] : 0.78 + L * 0.06, capTop: false, capBottom: false });
      }
      for (var r = 0; r < 5; r++) {
        var a = -1.2 + r * 0.6;
        var px = dx + side * 0.012 + Math.sin(a) * 0.0 + side * 0.080;
        ploft(B, [
          { p: [px - side * 0.004, sy + 0.035 - Math.abs(a) * 0.0, Math.cos(a) * 0.080], rx: 0.005, ry: 0.005, tint: 1.2 },
          { p: [px + side * 0.004, sy + 0.035, Math.cos(a) * 0.084], rx: 0.004, ry: 0.004, tint: 1.25 }
        ], 6, { bone: bone, sub: 1, tile: 12 });
      }
    } else if (arch === 'archer') {
      /* smooth curved leather shoulder guards */
      vloft(B, [
        { y: sy - 0.085, cx: dx + side * 0.008, rx: 0.078, rz: 0.082 },
        { y: sy - 0.03, cx: dx + side * 0.008, rx: 0.086, rz: 0.088 },
        { y: sy + 0.03, cx: dx - side * 0.006, rx: 0.082, rz: 0.082 },
        { y: sy + 0.07, cx: dx - side * 0.030, rx: 0.056, rz: 0.060 },
        { y: sy + 0.085, cx: dx - side * 0.046, rx: 0.024, rz: 0.028 }
      ], 26, { bone: bone, sub: 2, tile: 5, tint: 0.8 });
    }
    if (warrior) {
      /* leather bracer on forearm with lacing */
      vloft(B, [
        { y: sy - 0.50, cx: armX(side, R, sy - 0.50), cz: 0.012, rx: 0.041, rz: 0.038 },
        { y: sy - 0.44, cx: armX(side, R, sy - 0.44), cz: 0.010, rx: 0.047, rz: 0.044 },
        { y: sy - 0.37, cx: armX(side, R, sy - 0.37), cz: 0.004, rx: 0.052, rz: 0.049 }
      ], 20, { bone: bone, sub: 1, tile: 5, tint: 0.8, capBottom: false, capTop: false });
    }
    if (farmer) {
      /* rolled pale linen cuff */
      vloft(B, [
        { y: sy - 0.315, cx: armX(side, R, sy - 0.315), rx: 0.056, rz: 0.054 },
        { y: sy - 0.285, cx: armX(side, R, sy - 0.285), rx: 0.058, rz: 0.056 }
      ], 20, { bone: bone, sub: 1, tile: 3, tint: 1.05, capBottom: false, capTop: false });
    }
    buildHand(B, side, arch, R, bone);
  }

  function gripOf(side, R) {
    var piv = side < 0 ? R.armL : R.armR;
    var wy = piv[1] - 0.535;
    return [armX(side, R, piv[1] - 0.535), wy - 0.070, 0.050];
  }

  function buildHand(B, side, arch, R, bone) {
    var skin = STY[arch].skin;
    var g = gripOf(side, R);
    var hx = g[0], gy = g[1], gz = g[2];
    B.bone = bone;
    /* palm behind the shaft */
    vloft(B, [
      { y: gy + 0.078, cx: hx, cz: gz - 0.030, rx: 0.030, rz: 0.022, tile: 0 },
      { y: gy + 0.040, cx: hx, cz: gz - 0.032, rx: 0.038, rz: 0.024, tile: 0 },
      { y: gy - 0.004, cx: hx, cz: gz - 0.030, rx: 0.040, rz: 0.024, tile: 0 },
      { y: gy - 0.036, cx: hx, cz: gz - 0.026, rx: 0.034, rz: 0.022, tile: 0 }
    ], 18, { bone: bone, sub: 2, tile: 0, tint: skin });
    /* four fingers wrap from the outside, across the front of the shaft, and tuck in */
    for (var f = 0; f < 4; f++) {
      var fy = gy + 0.030 - f * 0.020;
      var len = (f === 0 || f === 3) ? 0.92 : 1;
      var pts = [
        { p: [hx + side * 0.034, fy, gz - 0.026], rx: 0.0090, ry: 0.0084, tint: skin, bone: bone },
        { p: [hx + side * 0.040, fy - 0.002, gz + 0.004], rx: 0.0088, ry: 0.0082, tint: skin, bone: bone },
        { p: [hx + side * 0.026, fy - 0.004, gz + 0.026 * len], rx: 0.0084, ry: 0.0078, tint: skin, bone: bone },
        { p: [hx - side * 0.004, fy - 0.004, gz + 0.030 * len], rx: 0.0080, ry: 0.0074, tint: skin, bone: bone },
        { p: [hx - side * 0.026, fy - 0.002, gz + 0.016], rx: 0.0072, ry: 0.0068, tint: skin, bone: bone },
        { p: [hx - side * 0.030, fy, gz - 0.002], rx: 0.0060, ry: 0.0056, tint: skin, bone: bone }
      ];
      ploft(B, pts, 8, { bone: bone, sub: 2, tile: 0, tint: skin });
    }
    /* thumb crosses the front from the inner side */
    ploft(B, [
      { p: [hx - side * 0.028, gy + 0.046, gz - 0.020], rx: 0.0120, ry: 0.0110, tint: skin, bone: bone },
      { p: [hx - side * 0.036, gy + 0.020, gz + 0.006], rx: 0.0105, ry: 0.0100, tint: skin, bone: bone },
      { p: [hx - side * 0.018, gy + 0.012, gz + 0.030], rx: 0.0090, ry: 0.0086, tint: skin, bone: bone },
      { p: [hx + side * 0.004, gy + 0.016, gz + 0.032], rx: 0.0076, ry: 0.0072, tint: skin, bone: bone }
    ], 8, { bone: bone, sub: 2, tile: 0, tint: skin });
  }

  function buildLeg(B, side, arch, R) {
    var piv = side < 0 ? R.legL : R.legR;
    var bone = side < 0 ? BONE.legL : BONE.legR;
    var lx = piv[0];
    if (arch === 'farmer') lx = piv[0] * 0.72;
    var skin = STY[arch].skin;
    var farmer = arch === 'farmer';
    var hoseTile = farmer ? 14 : 13;
    var ft = farmer ? [0.78, 0.74, 0.66] : 1;
    vloft(B, [
      { y: 0.92, cx: lx, cz: -0.02, rx: farmer ? 0.086 : 0.066, rz: 0.064, tile: farmer ? 14 : 0 },
      { y: 0.76, cx: lx, cz: -0.02, rx: farmer ? 0.082 : 0.064, rz: 0.062, tile: farmer ? 14 : 0 },
      { y: 0.62, cx: lx, cz: -0.01, rx: farmer ? 0.074 : 0.060, rz: 0.058, tile: farmer ? 14 : 0 },
      { y: 0.52, cx: lx, rx: 0.058, rz: 0.060, tile: farmer ? 14 : 0 },
      { y: 0.47, cx: lx, rx: 0.057, rz: 0.060, tile: hoseTile },
      { y: 0.40, cx: lx, cz: -0.004, rx: 0.060, rz: 0.064, tile: hoseTile },
      { y: 0.32, cx: lx, cz: -0.006, rx: 0.058, rz: 0.062, tile: hoseTile },
      { y: 0.24, cx: lx, rx: 0.050, rz: 0.052, tile: hoseTile },
      { y: 0.17, cx: lx, rx: 0.044, rz: 0.046, tile: 5 },
      { y: 0.10, cx: lx, rx: 0.043, rz: 0.046, tile: 5 }
    ], 22, { bone: bone, sub: 2, mod: function (ang, y) { return 1 + gauss(y - 0.50, 0.035) * 0.04 + (farmer ? 0.02 * Math.sin(ang * 5 + y * 9) : 0); },
      tint: function (ang, y) { if (farmer) return ft; return y > 0.52 ? skin : 1; } });
    if (!farmer) {
      strip(B, [{ p: [lx + side * 0.056, 0.47, 0.012] }, { p: [lx + side * 0.060, 0.40, 0.012] }], 0.022, 0.008, arch === 'clansman' ? 1 : 2, 1.1, bone);
    }
    ploft(B, [
      { p: [lx, 0.052, -0.070], rx: 0.040, ry: 0.050, tile: 5 },
      { p: [lx, 0.046, -0.040], rx: 0.050, ry: 0.046, tile: 5 },
      { p: [lx, 0.044, 0.020], rx: 0.052, ry: 0.044, tile: 5 },
      { p: [lx, 0.040, 0.080], rx: 0.050, ry: 0.038, tile: 5 },
      { p: [lx, 0.036, 0.125], rx: 0.042, ry: 0.030, tile: 5 },
      { p: [lx, 0.034, 0.150], rx: 0.026, ry: 0.020, tile: 5 },
      { p: [lx, 0.033, 0.160], rx: 0.008, ry: 0.008, tile: 5 }
    ], 18, { bone: bone, sub: 2, tile: 5, up: [0, 1, 0] });
    ploft(B, [
      { p: [lx, 0.012, -0.072], rx: 0.046, ry: 0.012, tile: 5, tint: 0.55 },
      { p: [lx, 0.012, 0.020], rx: 0.055, ry: 0.012, tile: 5, tint: 0.55 },
      { p: [lx, 0.012, 0.110], rx: 0.050, ry: 0.012, tile: 5, tint: 0.55 },
      { p: [lx, 0.012, 0.156], rx: 0.028, ry: 0.011, tile: 5, tint: 0.55 }
    ], 16, { bone: bone, sub: 1, tile: 5, up: [0, 1, 0] });
    for (var k = 0; k < 3; k++) {
      strip(B, [{ p: [lx - 0.018, 0.15 - k * 0.025, 0.044] }, { p: [lx + 0.018, 0.14 - k * 0.025, 0.046] }], 0.006, 0.004, 3, 0.9, bone);
    }
  }

  /* ======================= tools and weapons, gripped by the sculpted hands ======================= */
  function buildGear(B, arch, R) {
    var gR = gripOf(1, R), gL = gripOf(-1, R);
    B.bone = BONE.root;
    if (arch === 'farmer') {
      /* three-pronged pitchfork gripped in the right hand */
      var bone = BONE.armR; B.bone = bone;
      ploft(B, [
        { p: [gR[0], 0.02, gR[2]], rx: 0.012, ry: 0.012 },
        { p: [gR[0], gR[1], gR[2]], rx: 0.014, ry: 0.014 },
        { p: [gR[0], gR[1] + 0.55, gR[2] - 0.005], rx: 0.013, ry: 0.013 },
        { p: [gR[0], 1.78, gR[2] - 0.01], rx: 0.012, ry: 0.012 }
      ], 10, { bone: bone, sub: 1, tile: 7 });
      var fy = 1.76;
      ploft(B, [
        { p: [gR[0], fy, gR[2] - 0.01], rx: 0.016, ry: 0.014, tile: 15 },
        { p: [gR[0], fy + 0.05, gR[2] - 0.01], rx: 0.020, ry: 0.012, tile: 15 }
      ], 10, { bone: bone, sub: 1, tile: 15 });
      /* cross bar */
      ploft(B, [
        { p: [gR[0] - 0.060, fy + 0.055, gR[2] - 0.01], rx: 0.008, ry: 0.007, tile: 15 },
        { p: [gR[0] + 0.060, fy + 0.055, gR[2] - 0.01], rx: 0.008, ry: 0.007, tile: 15 }
      ], 8, { bone: bone, sub: 1, tile: 15, up: [0, 0, 1] });
      for (var p = -1; p <= 1; p++) {
        var px = gR[0] + p * 0.052;
        ploft(B, [
          { p: [px, fy + 0.055, gR[2] - 0.01], rx: 0.0065, ry: 0.006, tile: 15 },
          { p: [px + p * 0.004, fy + 0.20, gR[2] + 0.004], rx: 0.0055, ry: 0.0045, tile: 15 },
          { p: [px + p * 0.006, fy + 0.32, gR[2] + 0.012], rx: 0.0016, ry: 0.0016, tile: 15 }
        ], 7, { bone: bone, sub: 2, tile: 15 });
      }
      return;
    }
    if (arch === 'clansman') {
      /* gnarled oak walking staff with carved crook and iron ferrule, gripped in right hand */
      var b2 = BONE.armR; B.bone = b2;
      var pts = [];
      for (var k = 0; k <= 8; k++) {
        var t = k / 8;
        var y = 0.012 + t * 1.62;
        var wob = Math.sin(t * 11) * 0.008;
        pts.push({ p: [gR[0] + wob, y, gR[2] + Math.cos(t * 8) * 0.006], rx: 0.015 + 0.003 * Math.sin(t * 17), ry: 0.014 + 0.003 * Math.cos(t * 13) });
      }
      ploft(B, pts, 10, { bone: b2, sub: 1, tile: 7, mod: function (ang, t) { return 1 + 0.06 * Math.sin(ang * 3 + t * 30); } });
      /* crook */
      var crook = [];
      for (var c = 0; c <= 8; c++) {
        var a = c / 8 * Math.PI * 1.15;
        crook.push({ p: [gR[0] + Math.sin(a) * 0.045 - 0.0, 1.63 + (1 - Math.cos(a)) * 0.040, gR[2]], rx: 0.014 - c * 0.0008, ry: 0.013 - c * 0.0008 });
      }
      ploft(B, crook, 10, { bone: b2, sub: 2, tile: 7 });
      /* iron ferrule */
      ploft(B, [
        { p: [gR[0], 0.0, gR[2]], rx: 0.013, ry: 0.013, tile: 15 },
        { p: [gR[0], 0.05, gR[2]], rx: 0.017, ry: 0.017, tile: 15 }
      ], 10, { bone: b2, sub: 1, tile: 15 });
      return;
    }
    if (arch === 'archer') {
      /* curved yew longbow gripped in left hand, taut string */
      var bL = BONE.armL; B.bone = bL;
      var bx = gL[0], bz = gL[2];
      var pts = [];
      var top = null, bot = null;
      for (var k2 = 0; k2 <= 14; k2++) {
        var t2 = k2 / 14;
        var yy = gL[1] - 0.80 + t2 * 1.60;
        var d = Math.abs(t2 - 0.5) * 2;
        var curve = Math.pow(d, 1.25) * 0.34;
        var recurve = d > 0.85 ? (d - 0.85) * 0.25 : 0;
        var r = 0.026 * (1 - d * 0.55);
        var p = { p: [bx - (curve - recurve) * 1.05, yy, bz + (curve - recurve) * 0.15], rx: Math.max(0.012, r), ry: Math.max(0.010, r * 0.8), tile: 7 };
        pts.push(p);
      }
      ploft(B, pts, 10, { bone: bL, sub: 1, tile: 7 });
      /* grip wrap around the hand */
      ploft(B, [
        { p: [bx, gL[1] - 0.07, bz], rx: 0.022, ry: 0.019 },
        { p: [bx, gL[1] + 0.07, bz], rx: 0.022, ry: 0.019 }
      ], 10, { bone: bL, sub: 1, tile: 5, tint: 0.8 });
      ploft(B, [
        { p: [pts[0].p[0] + 0.006, pts[0].p[1], pts[0].p[2] + 0.006], rx: 0.0045 },
        { p: [bx + 0.012, gL[1], bz + 0.012], rx: 0.0045 },
        { p: [pts[pts.length - 1].p[0] + 0.006, pts[pts.length - 1].p[1], pts[pts.length - 1].p[2] + 0.006], rx: 0.0045 }
      ], 5, { bone: bL, sub: 1, tile: 3, tint: 1.35 });
      /* quiver on back, arrows peeking over the shoulder */
      var qx = 0.16, qz = -0.15;
      ploft(B, [
        { p: [qx + 0.04, 1.02, qz + 0.02], rx: 0.042, ry: 0.038, tile: 5 },
        { p: [qx, 1.28, qz], rx: 0.048, ry: 0.042, tile: 5 },
        { p: [qx - 0.02, 1.58, qz - 0.02], rx: 0.052, ry: 0.046, tile: 5 }
      ], 16, { bone: BONE.root, sub: 2, tile: 5, tint: 0.85 });
      for (var a = 0; a < 6; a++) {
        var ox = (a - 2.5) * 0.015, oz = ((a % 2) - 0.5) * 0.022;
        var x0 = qx - 0.02 + ox, z0 = qz - 0.02 + oz;
        ploft(B, [
          { p: [x0, 1.52, z0], rx: 0.0045 },
          { p: [x0 - 0.03, 1.86, z0 - 0.02], rx: 0.0045 }
        ], 5, { bone: BONE.root, sub: 1, tile: 7 });
        strip(B, [
          { p: [x0 + 0.026, 1.68, z0 - 0.012], w: 0.004 },
          { p: [x0 + 0.036, 1.74, z0 - 0.016], w: 0.026 },
          { p: [x0 + 0.046, 1.80, z0 - 0.02], w: 0.014 }
        ], 0.024, 0.003, 3, a % 2 ? [1.0, 0.95, 0.85] : [0.75, 0.72, 0.66], BONE.root);
      }
      return;
    }
    /* guard: iron-tipped spear in right hand, bossed targe on left forearm facing camera */
    var bR = BONE.armR; B.bone = bR;
    ploft(B, [
      { p: [gR[0], 0.0, gR[2]], rx: 0.013 },
      { p: [gR[0], gR[1], gR[2]], rx: 0.015 },
      { p: [gR[0], 1.80, gR[2]], rx: 0.013 },
      { p: [gR[0], 2.02, gR[2]], rx: 0.012 }
    ], 10, { bone: bR, sub: 1, tile: 7 });
    ploft(B, [
      { p: [gR[0], 2.00, gR[2]], rx: 0.017, tile: 15 },
      { p: [gR[0], 2.07, gR[2]], rx: 0.026, ry: 0.009, tile: 15, tint: 1.1 },
      { p: [gR[0], 2.18, gR[2]], rx: 0.020, ry: 0.006, tile: 15, tint: 1.1 },
      { p: [gR[0], 2.30, gR[2]], rx: 0.002, ry: 0.002, tile: 15 }
    ], 10, { bone: bR, sub: 2, tile: 15 });
    var bL2 = BONE.armL;
    var sx = gL[0] - 0.02, sy = R.armL[1] - 0.40, sz = 0.11;
    /* disc axis tilted: mostly facing +Z, slightly outward */
    function targeRing(dist, rad, tile, tint) {
      return { p: [sx - dist * 0.30, sy, sz + dist * 0.95], rx: rad, ry: rad, tile: tile, tint: tint };
    }
    ploft(B, [
      targeRing(-0.020, 0.225, 5, 0.8),
      targeRing(-0.006, 0.236, 5, 0.9),
      targeRing(0.006, 0.236, 5, 1.0),
      targeRing(0.014, 0.214, 5, 0.95)
    ], 40, { bone: bL2, sub: 1, tile: 5, up: [0, 1, 0] });
    /* iron rim */
    var rim = [];
    for (var r2 = 0; r2 <= 28; r2++) {
      var an2 = r2 / 28 * Math.PI * 2;
      /* rim circle in the shield plane; approximate with beads */
      var cxr = sx - 0.004 * 0.30, czr = sz + 0.004 * 0.95;
      var ux = 0.95, uz = 0.30;
      rim.push([cxr + Math.cos(an2) * 0.232 * ux, sy + Math.sin(an2) * 0.232, czr + Math.cos(an2) * 0.232 * uz]);
    }
    for (var r3 = 0; r3 < 28; r3++) {
      ploft(B, [
        { p: rim[r3], rx: 0.009, ry: 0.009, tint: 1.1 },
        { p: rim[r3 + 1], rx: 0.009, ry: 0.009, tint: 1.1 }
      ], 6, { bone: bL2, sub: 1, tile: 15 });
    }
    /* central boss */
    ploft(B, [
      targeRing(0.012, 0.062, 15, 1.05),
      targeRing(0.040, 0.050, 15, 1.15),
      targeRing(0.066, 0.022, 15, 1.2),
      targeRing(0.074, 0.004, 15, 1.2)
    ], 18, { bone: bL2, sub: 2, tile: 15 });
    /* Celtic bosses around */
    for (var s = 0; s < 8; s++) {
      var an = s / 8 * Math.PI * 2 + 0.39;
      var ux2 = 0.95, uz2 = 0.30;
      var yy = sy + Math.sin(an) * 0.145;
      var xx = sx + Math.cos(an) * 0.145 * ux2;
      var zz = sz + 0.012 + Math.cos(an) * 0.145 * uz2;
      ploft(B, [
        { p: [xx, yy, zz], rx: 0.024, ry: 0.024, tile: 12 },
        { p: [xx - 0.010, yy, zz + 0.020], rx: 0.018, ry: 0.018, tile: 12, tint: 1.15 },
        { p: [xx - 0.014, yy, zz + 0.028], rx: 0.006, ry: 0.006, tile: 12, tint: 1.2 }
      ], 10, { bone: bL2, sub: 1, tile: 12 });
    }
  }

  function geoOf(B) {
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(B.p, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(B.uv, 2));
    g.setAttribute('color', new T3.Float32BufferAttribute(B.c, 3));
    g.setAttribute('skinIndex', new T3.Uint16BufferAttribute(B.si, 4));
    g.setAttribute('skinWeight', new T3.Float32BufferAttribute(B.sw, 4));
    g.setIndex(B.idx);
    g.computeVertexNormals();
    return g;
  }

  function buildNpcGeometry(arch, R) {
    var B = new Bag();
    var A = STY[arch];
    buildTorso(B, arch, R);
    buildKilt(B, arch);
    buildArm(B, -1, arch, R);
    buildArm(B, 1, arch, R);
    buildLeg(B, -1, arch, R);
    buildLeg(B, 1, arch, R);
    var hp = R.head;
    var hc = [hp[0], hp[1] + 0.214, hp[2] + 0.0];
    buildHead(B, A, BONE.head, hc);
    buildHair(B, arch, A, BONE.head, hc);
    buildGear(B, arch, R);
    return geoOf(B);
  }

  /* ======================= rig discovery ======================= */
  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }
  function findRig(root) {
    var kids = root.children, head = null, limbs = [];
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (!c.isGroup || (c.userData && c.userData.__hn375)) continue;
      var p = c.position;
      if (!head && Math.abs(p.x) < 0.05 && p.y > 1.3 && p.y < 1.7 && Math.abs(p.z) < 0.05) { head = c; continue; }
      if (Math.abs(p.x) > 0.05 && Math.abs(p.x) < 0.6) limbs.push(c);
    }
    if (!head) return null;
    var arms = limbs.filter(function (c) { return c.position.y > 1.0; });
    var legs = limbs.filter(function (c) { return c.position.y <= 1.0 && c.position.y > 0.2; });
    if (arms.length < 2 || legs.length < 2) return null;
    arms.sort(function (a, b) { return a.position.x - b.position.x; });
    legs.sort(function (a, b) { return a.position.x - b.position.x; });
    root.updateMatrixWorld(true);
    return {
      head: head, armL: arms[0], armR: arms[arms.length - 1], legL: legs[0], legR: legs[legs.length - 1],
      P: { head: rel(root, head), armL: rel(root, arms[0]), armR: rel(root, arms[arms.length - 1]), legL: rel(root, legs[0]), legR: rel(root, legs[legs.length - 1]) }
    };
  }
  function hasHoe(rig) {
    var a = rig.armR;
    for (var i = 0; i < a.children.length; i++) if (a.children[i].isGroup && !(a.children[i].userData && a.children[i].userData.__hn375)) return true;
    return false;
  }
  function farmerRoots() {
    var out = [];
    try {
      var F = WIN.__c113 && WIN.__c113.folk;
      if (F) for (var i = 0; i < F.length; i++) if (F[i] && F[i].m && F[i].m.g) out.push(F[i].m.g);
    } catch (_) {}
    return out;
  }
  function mobList() {
    try { if (typeof mobs !== 'undefined' && Array.isArray(mobs)) return mobs; } catch (_) {}
    try { if (Array.isArray(WIN.mobs)) return WIN.mobs; } catch (_) {}
    return null;
  }
  function clanArch(m) {
    if (m.__hn375arch) return m.__hn375arch;
    var a;
    if (m.role === 'guard' || m.skcHall) a = 'guard';
    else if (m.role === 'hunter') a = 'archer';
    else if (m.role === 'miner') a = 'clansman';
    else {
      var p = m.g.position;
      var h = Math.abs(Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453) % 1;
      a = h < 0.5 ? 'clansman' : h < 0.75 ? 'archer' : 'guard';
    }
    m.__hn375arch = a;
    return a;
  }

  /* ======================= upgrade / hide / restore ======================= */
  function isOurs(o) { return !!(o.userData && o.userData.__hn375); }
  function upgradeRoot(root, arch) {
    try {
      if (!root || !U.on) return false;
      var prev = root.userData && root.userData.__hn375rec;
      if (prev) {
        if (prev.added.parent) return false;
        removeRec(prev);
      }
      var rig = findRig(root);
      if (!rig) return false;
      if (!arch) arch = hasHoe(rig) ? 'farmer' : 'clansman';
      var geo = buildNpcGeometry(arch, rig.P);
      var bones = [root, rig.head, rig.armL, rig.armR, rig.legL, rig.legR];
      root.updateMatrixWorld(true);
      var sm = new T3.SkinnedMesh(geo, matFor());
      sm.name = 'hn375_' + arch;
      sm.userData.__hn375 = 1;
      sm.frustumCulled = false;
      root.add(sm);
      sm.updateMatrixWorld(true);
      var skel = new T3.Skeleton(bones);
      sm.bind(skel, root.matrixWorld.clone().invert().multiply(sm.matrixWorld));
      var rec = { root: root, arch: arch, added: sm, hidden: [], prevOBR: root.onBeforeRender, rig: rig };
      if (!root.userData) root.userData = {};
      root.userData.__hn375rec = rec;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData && root.userData.__hn375rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[arch] = (U.byKind[arch] || 0) + 1;
      return true;
    } catch (e) { ERR('upgrade', e); return false; }
  }
  function hideOthers(rec) {
    var root = rec.root;
    var stack = [root];
    while (stack.length) {
      var o = stack.pop();
      if (o !== root && isOurs(o)) continue;
      if (o !== root && (o.isMesh || o.isSkinnedMesh || o.isSprite || o.isLine || o.isPoints)) {
        var known = false;
        for (var h = 0; h < rec.hidden.length; h++) if (rec.hidden[h][0] === o) { known = true; break; }
        if (!known) rec.hidden.push([o, o.visible, o.layers ? o.layers.mask : 1]);
        if (o.visible) o.visible = false;
      }
      var ch = o.children;
      for (var i = 0; i < ch.length; i++) stack.push(ch[i]);
    }
    var m = rec.added;
    if (!m.visible) m.visible = true;
    if (m.layers && (m.layers.mask & 1) === 0) m.layers.mask = 1;
  }
  function removeRec(rec) {
    var m = rec.added;
    if (m.parent) m.parent.remove(m);
    var c350 = !!(rec.root.userData && rec.root.userData.__clansmen350Done);
    for (var h = 0; h < rec.hidden.length; h++) {
      var e = rec.hidden[h], o = e[0];
      if (c350) {
        /* the earlier clansmen pass owns visibility now: show its overlay, keep native meshes hidden */
        o.visible = !!(o.userData && o.userData.__clansmen350);
      } else o.visible = e[1];
      if (o.layers && !c350) o.layers.mask = e[2];
    }
    if (rec.root.onBeforeRender !== rec.prevOBR) rec.root.onBeforeRender = rec.prevOBR || function () {};
    if (rec.root.userData) delete rec.root.userData.__hn375rec;
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  function scanAll() {
    if (!U.on) return 0;
    var n = 0, list = mobList();
    if (list) for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m && m.kind === 'clansman' && m.g) { if (upgradeRoot(m.g, clanArch(m))) n++; }
    }
    var fr = farmerRoots();
    for (var f = 0; f < fr.length; f++) if (upgradeRoot(fr[f], 'farmer')) n++;
    return n;
  }
  function classifySceneRoot(o) {
    if (!o || !o.isGroup || (o.userData && o.userData.__hn375)) return null;
    var list = mobList();
    if (list) for (var i = 0; i < list.length; i++) if (list[i] && list[i].g === o && list[i].kind === 'clansman') return clanArch(list[i]);
    var fr = farmerRoots();
    for (var f = 0; f < fr.length; f++) if (fr[f] === o) return 'farmer';
    return null;
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    var k = classifySceneRoot(o);
    if (k) { upgradeRoot(o, k); return; }
    if (o.children && o.children.length && o.children.length < 80) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        var ck = c.isGroup ? classifySceneRoot(c) : null;
        if (ck) upgradeRoot(c, ck);
      }
    }
    /* a newly spawned mob may be pushed to mobs after being added: catch it on its next draw */
    if (o.isGroup && !o.__hn375Probe && findRig(o)) {
      o.__hn375Probe = 1;
      var prev = o.onBeforeRender;
      o.onBeforeRender = function () {
        if (prev && prev !== o.onBeforeRender) { try { prev.apply(this, arguments); } catch (_) {} }
        if (U.on && !(o.userData && o.userData.__hn375rec)) {
          var kk = classifySceneRoot(o);
          if (kk) upgradeRoot(o, kk);
        }
      };
    }
  }
  proto.add = function () {
    var r = origAdd.apply(this, arguments);
    try { for (var i = 0; i < arguments.length; i++) scanAdded(arguments[i]); } catch (_) {}
    return r;
  };

  scanAll();
  try { if (typeof setTimeout === 'function') { setTimeout(scanAll, 600); setTimeout(scanAll, 2500); setTimeout(scanAll, 6000); } } catch (_) {}

  U.upgradeRoot = upgradeRoot;
  U.scanAll = scanAll;
  U.findRig = findRig;
  U.restore = function () {
    U.on = 0;
    var list = U.records.slice();
    for (var i = 0; i < list.length; i++) removeRec(list[i]);
    if (proto.add !== origAdd) proto.add = origAdd;
    U.restored++;
  };
  U.enable = function () {
    U.on = 1;
    if (proto.add === origAdd) {
      proto.add = function () {
        var r = origAdd.apply(this, arguments);
        try { for (var i = 0; i < arguments.length; i++) scanAdded(arguments[i]); } catch (_) {}
        return r;
      };
    }
    scanAll();
  };
  U.stats = function () { return { on: U.on, upgraded: U.upgraded, byKind: U.byKind, live: U.records.length, err: U.err }; };
  U.textures = function () { return makeTex(); };
  U.buildPreview = function (arch, rigPos) {
    var R = rigPos || { head: [0, 1.5, 0], armL: [-0.35, 1.44, 0], armR: [0.35, 1.44, 0], legL: [-0.12, 0.5, 0], legR: [0.12, 0.5, 0] };
    var g = new T3.Group();
    function piv(p) { var o = new T3.Group(); o.position.set(p[0], p[1], p[2]); g.add(o); return o; }
    var head = piv(R.head), armL = piv(R.armL), armR = piv(R.armR), legL = piv(R.legL), legR = piv(R.legR);
    var geo = buildNpcGeometry(arch, R);
    g.updateMatrixWorld(true);
    var sm = new T3.SkinnedMesh(geo, matFor());
    sm.userData.__hn375 = 1; sm.name = 'hn375_' + arch; sm.frustumCulled = false;
    g.add(sm);
    sm.updateMatrixWorld(true);
    sm.bind(new T3.Skeleton([g, head, armL, armR, legL, legR]), g.matrixWorld.clone().invert().multiply(sm.matrixWorld));
    return { g: g, mesh: sm, head: head, arms: [armL, armR], legs: [legL, legR] };
  };
})(typeof window !== 'undefined' ? window : globalThis);
