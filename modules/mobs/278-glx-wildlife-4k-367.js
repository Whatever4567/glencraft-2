
/* GLX-WILDLIFE-4K-367 (Modelz): 4K Scottish Highland Wildlife sculpt pass.
   Upgrades the three boxy GLX-MOBS1267 canines that game.html spawns: Highland Wolf, Scottish Collie (tamed dog),
   and Black Cat. Audit: red deer, golden eagle, wild boar, the Highland coo, sheep, pig and duck already carry
   HD glTF or 4K sculpt packs; wolf / collie / black cat are covered by glx-mobs-4k-uhd-deep, glx-hd-mobs-match-345
   and glx-glb-all21-hd overlays, so this pass replaces the boxy rig AND hides those older overlays while it is on
   (they come back on restore), so nothing stacks.
   Strictly additive. Off-switches: ?noWildlife367=1, window.__noWildlife367, localStorage.glen_nowildlife367 = '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function wildlife4k367(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nowildlife367') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noWildlife367 || /[?&]noWildlife367=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__wildlife4k367 = { ver: '367', on: 0, off: 0, upgraded: 0, byStyle: { wolf: 0, dog: 0, cat: 0 }, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;

  /* ---------------- textures (512 atlas, built once per style) ---------------- */
  var TEX = {};
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  var PAL = {
    wolf: { fur: [112, 100, 86], fur2: [72, 64, 56], light: [196, 184, 162], dark: [28, 24, 22], eye: [214, 170, 52], iris: [40, 28, 10] },
    dog:  { fur: [34, 34, 40], fur2: [18, 18, 22], light: [236, 232, 222], dark: [16, 12, 12], eye: [92, 58, 28], iris: [16, 10, 6], tan: [176, 106, 44] },
    cat:  { fur: [26, 26, 32], fur2: [12, 12, 16], light: [60, 60, 70], dark: [20, 14, 16], eye: [236, 204, 60], iris: [30, 60, 20] }
  };
  /* tiles: 0 fur, 1 light, 2 dark (nose/paw), 3 eye, 4 tan, 5 fur shade */
  function makeTex(style) {
    if (TEX[style]) return TEX[style];
    var S = 512;
    var d = new Uint8Array(S * S * 4);
    var P = PAL[style];
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var tx = Math.floor(x / 256), ty = Math.floor(y / 170);
        var tile = Math.min(5, ty * 2 + tx);
        if (ty === 2) tile = (x < 256) ? 4 : 5;
        var base;
        var strand = noise(x * 0.9, y * 0.12, 3) * 0.6 + noise(x * 0.35, y * 0.05, 7) * 0.4;
        var fine = hash(x, y, 11);
        var k = (strand - 0.5) * 0.55 + (fine - 0.5) * 0.18;
        if (tile === 0) base = P.fur;
        else if (tile === 1) base = P.light;
        else if (tile === 2) base = P.dark;
        else if (tile === 3) base = P.eye;
        else if (tile === 4) base = P.tan || P.fur2;
        else base = P.fur2;
        var r = base[0], g = base[1], b = base[2];
        if (tile === 2) {
          var peb = noise(x * 0.25, y * 0.25, 5);
          k = (peb - 0.5) * 0.5 + (fine - 0.5) * 0.1;
          r = 70 + k * 40; g = 62 + k * 36; b = 58 + k * 34;
          if (style !== 'wolf') { r *= 0.55; g *= 0.55; b *= 0.55; }
        } else if (tile === 3) {
          var cx = (x % 256) - 128, cy = (y % 170) - 85;
          var rr = Math.sqrt(cx * cx * 0.6 + cy * cy) / 85;
          if (style === 'cat') {
            var slit = Math.abs(cx) < 9 + 4 * Math.sin(cy * 0.05);
            if (slit && Math.abs(cy) < 62) { r = 8; g = 8; b = 6; }
            else if (rr > 0.92) { r = 20; g = 18; b = 10; }
          } else {
            if (rr < 0.42) { r = P.iris[0]; g = P.iris[1]; b = P.iris[2]; }
            else if (rr > 0.9) { r *= 0.35; g *= 0.35; b *= 0.35; }
            else { var fib = noise(Math.atan2(cy, cx) * 6, rr * 8, 9); r *= 0.8 + fib * 0.4; g *= 0.8 + fib * 0.4; b *= 0.8 + fib * 0.4; }
          }
          if (cx * cx + cy * cy < 28 && cx < 0 && cy < 0) { r = 250; g = 250; b = 245; }
          k = 0;
        } else {
          var streak = Math.sin(x * 0.55 + noise(x * 0.08, y * 0.02, 2) * 9);
          k += streak * 0.06;
        }
        var i = (y * S + x) * 4;
        d[i] = Math.max(0, Math.min(255, r * (1 + k)));
        d[i + 1] = Math.max(0, Math.min(255, g * (1 + k)));
        d[i + 2] = Math.max(0, Math.min(255, b * (1 + k)));
        d[i + 3] = 255;
      }
    }
    var t = new T3.DataTexture(d, S, S, T3.RGBAFormat);
    t.wrapS = t.wrapT = T3.ClampToEdgeWrapping;
    t.needsUpdate = true;
    var bd = new Uint8Array(S * S * 4);
    for (var j = 0; j < d.length; j += 4) {
      var lum = (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11);
      bd[j] = bd[j + 1] = bd[j + 2] = lum; bd[j + 3] = 255;
    }
    var bump = new T3.DataTexture(bd, S, S, T3.RGBAFormat);
    bump.wrapS = bump.wrapT = T3.ClampToEdgeWrapping;
    bump.needsUpdate = true;
    TEX[style] = { map: t, bump: bump };
    return TEX[style];
  }
  var MATS = {};
  function matFor(style) {
    if (MATS[style]) return MATS[style];
    var tx = makeTex(style);
    var m = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.012, shininess: style === 'cat' ? 28 : 10, specular: 0x222222, vertexColors: true });
    m.userData.__wl367 = 1;
    MATS[style] = m;
    return m;
  }

  /* ---------------- geometry bag ---------------- */
  function Bag() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = []; }
  function tileUV(tile, u, v) {
    var tx = tile % 2, ty = Math.floor(tile / 2);
    var pad = 0.012;
    u = pad + u * (1 - 2 * pad); v = pad + v * (1 - 2 * pad);
    return [(tx * 256 + u * 256) / 512, 1 - (ty * 170 + (1 - v) * 170) / 512];
  }
  Bag.prototype.vert = function (x, y, z, tile, u, v, bone, tint) {
    this.p.push(x, y, z);
    var q = tileUV(tile, u, v);
    this.uv.push(q[0], q[1]);
    var t = tint == null ? 1 : tint;
    this.c.push(t, t, t);
    this.si.push(bone || 0, 0, 0, 0);
    this.sw.push(1, 0, 0, 0);
    return this.p.length / 3 - 1;
  };
  /* ellipsoid, optionally deformed by fn(nx, ny, nz) -> scale */
  function ellipsoid(B, cx, cy, cz, rx, ry, rz, seg, rings, tile, bone, tint, fn, rot) {
    var base = B.p.length / 3;
    for (var j = 0; j <= rings; j++) {
      var v = j / rings, ph = v * Math.PI;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
        var s = fn ? fn(nx, ny, nz, u, v) : 1;
        var x = nx * rx * s, y = ny * ry * s, z = nz * rz * s;
        if (rot) {
          var y2 = y * Math.cos(rot[0]) - z * Math.sin(rot[0]), z2 = y * Math.sin(rot[0]) + z * Math.cos(rot[0]);
          y = y2; z = z2;
          if (rot[2]) { var x2 = x * Math.cos(rot[2]) - y * Math.sin(rot[2]); y = x * Math.sin(rot[2]) + y * Math.cos(rot[2]); x = x2; }
        }
        B.vert(cx + x, cy + y, cz + z, tile, u, 1 - v, bone, tint);
      }
    }
    for (var jj = 0; jj < rings; jj++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + jj * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  /* tapered tube along points [[x,y,z,rx,rz]], cross-section ellipse */
  function tube(B, pts, seg, tile, bone, tint, cap) {
    var base = B.p.length / 3, n = pts.length;
    for (var k = 0; k < n; k++) {
      var p = pts[k];
      var p0 = pts[Math.max(0, k - 1)], p1 = pts[Math.min(n - 1, k + 1)];
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= L; dy /= L; dz /= L;
      /* frame: side = dir x up */
      var sx = dz, sy = 0, sz = -dx;
      var sl = Math.sqrt(sx * sx + sz * sz);
      if (sl < 1e-4) { sx = 1; sz = 0; sl = 1; }
      sx /= sl; sz /= sl;
      /* keep the ring frame from flipping when the path tilts, so rings never twist into cones */
      if (sx < 0 || (sx === 0 && sz < 0)) { sx = -sx; sz = -sz; }
      var ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var cs = Math.cos(th), sn = Math.sin(th);
        var rx = p[3], rz = p[4] == null ? p[3] : p[4];
        B.vert(p[0] + sx * cs * rx + ux * sn * rz, p[1] + sy * cs * rx + uy * sn * rz, p[2] + sz * cs * rx + uz * sn * rz, tile, u, k / (n - 1), bone, typeof tint === 'function' ? tint(k, u) : tint);
      }
    }
    for (var kk = 0; kk < n - 1; kk++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + kk * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    if (cap !== false) {
      var c0 = B.vert(pts[0][0], pts[0][1], pts[0][2], tile, 0.5, 0.5, bone, typeof tint === 'function' ? tint(0, 0) : tint);
      var c1 = B.vert(pts[n - 1][0], pts[n - 1][1], pts[n - 1][2], tile, 0.5, 0.5, bone, typeof tint === 'function' ? tint(n - 1, 0) : tint);
      for (var q = 0; q < seg; q++) {
        B.idx.push(c0, base + q, base + q + 1);
        var e = base + (n - 1) * (seg + 1);
        B.idx.push(c1, e + q + 1, e + q);
      }
    }
  }
  function geoOf(B, skin) {
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(B.p, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(B.uv, 2));
    g.setAttribute('color', new T3.Float32BufferAttribute(B.c, 3));
    if (skin) {
      g.setAttribute('skinIndex', new T3.Uint16BufferAttribute(B.si, 4));
      g.setAttribute('skinWeight', new T3.Float32BufferAttribute(B.sw, 4));
    }
    g.setIndex(B.idx);
    g.computeVertexNormals();
    return g;
  }

  /* ---------------- sculpt builders (coordinates in body-local space unless noted) ---------------- */
  /* rig facts from buildCanine: body at y=0.42S; head at (0,0.22S,0.46S) in body; legs pivots; tail at (0,0.10S,-0.48S) */
  function dims(style) {
    var S = style === 'cat' ? 0.48 : 1;
    return { S: S, by: 0.42 * S };
  }
  function buildBody(style) {
    var S = dims(style).S, B = new Bag();
    var cat = style === 'cat', dog = style === 'dog';
    var fur = 0, light = 1, shade = 5;
    if (!cat) {
      /* torso loft: rump -> loin -> chest -> brisket */
      var prof = [
        [0, 0.02, -0.52, 0.13, 0.14],
        [0, 0.03, -0.40, 0.175, 0.175],
        [0, 0.02, -0.22, 0.17, 0.165],
        [0, 0.03, -0.02, 0.175, 0.18],
        [0, 0.05, 0.16, 0.19, 0.20],
        [0, 0.06, 0.30, 0.165, 0.18],
        [0, 0.08, 0.38, 0.11, 0.12]
      ];
      for (var i = 0; i < prof.length; i++) { prof[i][2] *= S; prof[i][3] *= S; prof[i][4] *= S; prof[i][1] *= S; }
      tube(B, prof, 18, fur, 0, function (k, u) {
        var th = u * Math.PI * 2;
        var under = Math.max(0, -Math.sin(th));
        return 1 - under * 0.0;
      });
      /* haunches and shoulders */
      for (var s = -1; s <= 1; s += 2) {
        ellipsoid(B, s * 0.12 * S, 0.0, -0.34 * S, 0.085 * S, 0.15 * S, 0.16 * S, 12, 9, fur, 0, 0.96);
        ellipsoid(B, s * 0.125 * S, 0.02, 0.17 * S, 0.075 * S, 0.14 * S, 0.13 * S, 12, 9, fur, 0, 1.0);
      }
      /* neck rising toward the head */
      tube(B, [[0, 0.08 * S, 0.24 * S, 0.125 * S, 0.135 * S], [0, 0.15 * S, 0.36 * S, 0.12 * S, 0.125 * S], [0, 0.215 * S, 0.50 * S, 0.11 * S, 0.11 * S]], 14, fur, 0, 1);
      if (dog) ellipsoid(B, 0, 0.20 * S, 0.42 * S, 0.10 * S, 0.10 * S, 0.09 * S, 12, 8, fur, 0, 1);
      /* chest / belly underside lighter */
      ellipsoid(B, 0, -0.11 * S, 0.02 * S, 0.12 * S, 0.06 * S, 0.34 * S, 12, 8, light, 0, dog ? 1 : 0.95);
      if (!dog) {
        /* wolf: deep muscular barrel chest tapering back into the waist, full shaggy neck ruff */
        ellipsoid(B, 0, -0.03 * S, 0.14 * S, 0.195 * S, 0.20 * S, 0.20 * S, 16, 11, fur, 0, 1.0);
        ellipsoid(B, 0, -0.13 * S, 0.17 * S, 0.14 * S, 0.09 * S, 0.17 * S, 12, 8, shade, 0, 0.9);
        ellipsoid(B, 0, 0.02 * S, -0.12 * S, 0.17 * S, 0.16 * S, 0.16 * S, 14, 10, fur, 0, 0.98);
        ellipsoid(B, 0, 0.11 * S, 0.33 * S, 0.165 * S, 0.15 * S, 0.12 * S, 14, 10, shade, 0, 0.94);
        for (var rr = -1; rr <= 1; rr += 2) ellipsoid(B, rr * 0.13 * S, 0.08 * S, 0.31 * S, 0.06 * S, 0.12 * S, 0.10 * S, 10, 7, fur, 0, 1.0);
        ellipsoid(B, 0, -0.05 * S, 0.34 * S, 0.13 * S, 0.12 * S, 0.09 * S, 12, 8, shade, 0, 0.9);
      } else {
        /* collie: white ruff around neck and chest, white belly */
        ellipsoid(B, 0, 0.10 * S, 0.30 * S, 0.20 * S, 0.185 * S, 0.14 * S, 16, 11, light, 0, 1);
        ellipsoid(B, 0, -0.09 * S, 0.22 * S, 0.15 * S, 0.12 * S, 0.15 * S, 14, 9, light, 0, 1);
        for (var rf = -1; rf <= 1; rf += 2) ellipsoid(B, rf * 0.15 * S, 0.04 * S, 0.27 * S, 0.07 * S, 0.14 * S, 0.12 * S, 10, 8, light, 0, 0.98);
        ellipsoid(B, 0, 0.17 * S, 0.40 * S, 0.13 * S, 0.11 * S, 0.10 * S, 12, 8, light, 0, 1);
      }
    } else {
      /* cat: lithe arched spine, tucked belly */
      var cp = [
        [0, 0.02 * S, -0.47 * S, 0.085 * S, 0.09 * S],
        [0, 0.045 * S, -0.31 * S, 0.135 * S, 0.14 * S],
        [0, 0.035 * S, -0.08 * S, 0.125 * S, 0.125 * S],
        [0, 0.045 * S, 0.14 * S, 0.125 * S, 0.135 * S],
        [0, 0.085 * S, 0.28 * S, 0.10 * S, 0.105 * S],
        [0, 0.14 * S, 0.38 * S, 0.072 * S, 0.075 * S]
      ];
      tube(B, cp, 16, fur, 0, 1);
      for (var c2 = -1; c2 <= 1; c2 += 2) {
        ellipsoid(B, c2 * 0.075 * S, 0.01 * S, -0.29 * S, 0.075 * S, 0.125 * S, 0.14 * S, 12, 9, fur, 0, 1);
        ellipsoid(B, c2 * 0.07 * S, 0.02 * S, 0.18 * S, 0.058 * S, 0.10 * S, 0.095 * S, 10, 8, fur, 0, 1.05);
      }
    }
    return geoOf(B, false);
  }

  function buildHead(style) {
    /* head-local coordinates */
    var S = dims(style).S, B = new Bag(), cat = style === 'cat', dog = style === 'dog';
    var fur = 0, light = 1, dark = 2, eye = 3, tan = 4, shade = 5;
    if (!cat) {
      ellipsoid(B, 0, 0.01 * S, -0.01 * S, 0.13 * S, 0.12 * S, 0.13 * S, 16, 12, fur, 0, 1);
      /* cheeks */
      for (var s = -1; s <= 1; s += 2) ellipsoid(B, s * 0.085 * S, -0.03 * S, 0.02 * S, 0.055 * S, 0.07 * S, 0.08 * S, 10, 8, dog ? fur : shade, 0, 1);
      /* muzzle tapering to nose */
      tube(B, [[0, -0.035 * S, 0.06 * S, 0.075 * S, 0.065 * S], [0, -0.045 * S, 0.16 * S, 0.06 * S, 0.052 * S], [0, -0.05 * S, 0.25 * S, 0.045 * S, 0.04 * S]], 12, dog ? light : fur, 0, 1);
      if (dog) ellipsoid(B, 0, -0.08 * S, 0.14 * S, 0.046 * S, 0.022 * S, 0.085 * S, 10, 6, light, 0, 0.8);
      else ellipsoid(B, 0, -0.078 * S, 0.19 * S, 0.052 * S, 0.03 * S, 0.085 * S, 10, 6, shade, 0, 0.8);
      /* nose */
      ellipsoid(B, 0, -0.035 * S, 0.275 * S, 0.034 * S, 0.026 * S, 0.024 * S, 10, 7, dark, 0, 1);
      /* brow */
      for (var b = -1; b <= 1; b += 2) {
        ellipsoid(B, b * 0.065 * S, 0.055 * S, 0.095 * S, 0.042 * S, 0.024 * S, 0.035 * S, 8, 6, dog ? tan : shade, 0, 1);
        if (!dog) ellipsoid(B, b * 0.066 * S, 0.032 * S, 0.098 * S, 0.031 * S, 0.025 * S, 0.018 * S, 10, 8, dark, 0, 1);
        ellipsoid(B, b * 0.068 * S, 0.032 * S, dog ? 0.104 * S : 0.101 * S, (dog ? 0.026 : 0.021) * S, (dog ? 0.02 : 0.016) * S, 0.016 * S, 10, 8, eye, 0, 1);
        ellipsoid(B, b * (dog ? 0.078 : 0.074) * S, 0.032 * S, dog ? 0.118 * S : 0.113 * S, 0.009 * S, 0.011 * S, 0.007 * S, 8, 6, dark, 0, 1);
      }
      if (dog) {
        /* white blaze */
        ellipsoid(B, 0, 0.06 * S, 0.08 * S, 0.028 * S, 0.07 * S, 0.06 * S, 8, 6, light, 0, 1);
        /* half-folded collie ears */
        for (var e = -1; e <= 1; e += 2) {
          tube(B, [[e * 0.075 * S, 0.08 * S, -0.03 * S, 0.055 * S, 0.026 * S], [e * 0.105 * S, 0.17 * S, -0.065 * S, 0.052 * S, 0.02 * S], [e * 0.14 * S, 0.135 * S, -0.005 * S, 0.04 * S, 0.015 * S], [e * 0.155 * S, 0.075 * S, 0.045 * S, 0.014 * S, 0.007 * S]], 9, fur, 0, 1);
          ellipsoid(B, e * 0.105 * S, -0.01 * S, -0.075 * S, 0.05 * S, 0.075 * S, 0.06 * S, 10, 7, fur, 0, 1);
        }
      } else {
        for (var w = -1; w <= 1; w += 2) {
          tube(B, [[w * 0.08 * S, 0.09 * S, -0.03 * S, 0.045 * S, 0.022 * S], [w * 0.10 * S, 0.19 * S, -0.05 * S, 0.032 * S, 0.016 * S], [w * 0.115 * S, 0.26 * S, -0.06 * S, 0.006 * S, 0.004 * S]], 8, fur, 0, 1);
          ellipsoid(B, w * 0.095 * S, 0.16 * S, -0.028 * S, 0.02 * S, 0.05 * S, 0.008 * S, 6, 5, light, 0, 0.8);
        }
        /* cheek ruff */
        for (var r = -1; r <= 1; r += 2) ellipsoid(B, r * 0.12 * S, -0.05 * S, -0.04 * S, 0.035 * S, 0.07 * S, 0.07 * S, 8, 6, shade, 0, 0.9);
      }
    } else {
      ellipsoid(B, 0, 0.01 * S, 0, 0.125 * S, 0.11 * S, 0.115 * S, 16, 12, fur, 0, 1);
      for (var k = -1; k <= 1; k += 2) {
        ellipsoid(B, k * 0.06 * S, -0.02 * S, 0.06 * S, 0.045 * S, 0.038 * S, 0.045 * S, 8, 6, fur, 0, 1.1);
        ellipsoid(B, k * 0.056 * S, 0.022 * S, 0.086 * S, 0.0175 * S, 0.0195 * S, 0.010 * S, 10, 8, dark, 0, 1);
        ellipsoid(B, k * 0.056 * S, 0.022 * S, 0.090 * S, 0.0143 * S, 0.0169 * S, 0.0095 * S, 10, 8, eye, 0, 1);
        /* tall ears */
        tube(B, [[k * 0.07 * S, 0.07 * S, -0.02 * S, 0.045 * S, 0.018 * S], [k * 0.085 * S, 0.15 * S, -0.03 * S, 0.03 * S, 0.012 * S], [k * 0.095 * S, 0.22 * S, -0.035 * S, 0.004 * S, 0.003 * S]], 7, fur, 0, 1);
        /* whiskers */
        for (var wi = 0; wi < 3; wi++) {
          tube(B, [[k * 0.04 * S, (-0.03 - wi * 0.012) * S, 0.10 * S, 0.003 * S], [k * 0.20 * S, (-0.02 - wi * 0.025) * S, 0.12 * S, 0.0012 * S]], 3, light, 0, 1);
        }
      }
      ellipsoid(B, 0, -0.035 * S, 0.105 * S, 0.035 * S, 0.026 * S, 0.03 * S, 8, 6, fur, 0, 1.05);
      ellipsoid(B, 0, -0.025 * S, 0.132 * S, 0.016 * S, 0.011 * S, 0.01 * S, 8, 6, dark, 0, 1.6);
    }
    return geoOf(B, false);
  }

  function buildTail(style) {
    /* tail-local: original box runs back along local -Z; the tail group is pitched down (-0.35, cat -0.9),
       so points are authored to give the wanted world sweep after that pitch. */
    var S = dims(style).S, B = new Bag(), cat = style === 'cat', dog = style === 'dog';
    function put(pts, seg, tile, tint) {
      var arr = pts.map(function (p) { return [p[0] * S, p[1] * S, p[2] * S, p[3] * S, (p[4] == null ? p[3] : p[4]) * S]; });
      tube(B, arr, seg, tile, 0, tint);
    }
    if (cat) {
      /* graceful raised S-curve: rises from the rump, arcs up and back, tip curling forward */
      put([[0, 0.006, -0.025, 0.071], [0.021, 0.208, 0.027, 0.083], [0.042, 0.348, 0.102, 0.083], [0.042, 0.346, 0.235, 0.075], [0.021, 0.246, 0.342, 0.058], [0, 0.125, 0.358, 0.033]], 10, 0, 1);
    } else if (dog) {
      /* full feathered collie tail sweeping back and out, white tip */
      put([[0, -0.003, -0.022, 0.06], [0.04, 0.022, -0.205, 0.095], [0.09, 0.027, -0.395, 0.115], [0.12, 0.025, -0.566, 0.085], [0.13, 0.022, -0.673, 0.045]], 12, 0, 1);
      ellipsoid(B, 0.13 * S, 0.022 * S, -0.66 * S, 0.055 * S, 0.055 * S, 0.07 * S, 10, 7, 1, 0, 1);
    } else {
      /* full bushy wolf tail sweeping cleanly out behind the rump */
      put([[0, 0.016, -0.015, 0.07], [0.03, 0.097, -0.178, 0.115], [0.07, 0.14, -0.354, 0.135], [0.11, 0.157, -0.518, 0.105], [0.13, 0.161, -0.644, 0.05]], 12, 5, 1);
    }
    return geoOf(B, false);
  }

  /* legs skinned to the existing leg pivots (bone 1..4) and knee pivots (bone 5..8) */
  /* legs skinned to the existing leg pivots (bone 1..4) and knee pivots (bone 5..8) */
  function buildLegs(style, rig) {
    var S = dims(style).S, B = new Bag(), dog = style === 'dog', cat = style === 'cat';
    var body = rig.body;
    body.updateMatrixWorld(true);
    var invBody = new T3.Matrix4().copy(body.matrixWorld).invert();
    for (var i = 0; i < 4; i++) {
      var lg = rig.legs[i], low = rig.lows[i];
      lg.updateMatrixWorld(true);
      var lp = new T3.Vector3().setFromMatrixPosition(lg.matrixWorld).applyMatrix4(invBody);
      var rear = i >= 2;
      var uh = (rear ? 0.24 : 0.22) * S, lh = (rear ? 0.18 : 0.22) * S;
      var top = lp.y + 0.07 * S;
      var knee = lp.y - uh;
      var ankle = knee - lh;
      var thick = dog ? 1.12 : 1;
      /* slim, tapered limbs: cat ~48% slimmer, collie upper ~28% narrower, wolf ~22% slimmer */
      var slimTop = cat ? 0.52 : (dog ? 0.72 : 0.78);
      var slimLo = cat ? 0.52 : (dog ? 0.78 : 0.78);
      var rTop = (cat ? 0.105 : 0.092 * thick) * S * slimTop;
      var rKnee = (cat ? 0.092 : 0.078 * thick) * S * (cat ? 0.52 : (dog ? 0.76 : 0.78));
      var rMid = (cat ? 0.086 : 0.072 * thick) * S * slimLo;
      var rAnk = (cat ? 0.082 : 0.070 * thick) * S * slimLo;
      var tile = dog ? 4 : 0;
      var boneUp = 1 + i, boneLo = 5 + i;
      /* broad muscular upper thigh / shoulder blending into the torso, solid knee, no pinch */
      var zr = rear ? -0.012 * S : 0;
      ellipsoid(B, lp.x * 1.04, lp.y + 0.01 * S, lp.z + zr, rTop * 1.08, (rear ? 0.135 : 0.12) * S, (rear ? 0.125 : 0.105) * S, 12, 9, tile, boneUp, rear ? 0.97 : 1);
      tube(B, [
        [lp.x, top, lp.z, rTop * 1.02, rTop * 1.15],
        [lp.x, lp.y - uh * 0.30, lp.z + zr, rTop * 0.98, rTop * 1.05],
        [lp.x, knee + uh * 0.22, lp.z + (rear ? 0.004 : 0) * S, rKnee * 1.06, rKnee * 1.1],
        [lp.x, knee, lp.z + (rear ? 0.010 : 0) * S, rKnee * 1.04, rKnee * 1.08],
        [lp.x, knee - uh * 0.18, lp.z + (rear ? 0.012 : 0) * S, rKnee * 1.0, rKnee * 1.04]
      ], 12, tile, boneUp, 1);
      /* lower leg weighted to the knee pivot: solid hock, evenly proportioned cannon, broad ankle */
      tube(B, [
        [lp.x, knee + uh * 0.12, lp.z + (rear ? 0.010 : 0) * S, rKnee * 0.98, rKnee * 1.02],
        [lp.x, knee - lh * 0.18, lp.z + (rear ? 0.004 : 0) * S, rMid * 1.04, rMid * 1.06],
        [lp.x, knee - lh * 0.55, lp.z, rMid, rMid * 1.02],
        [lp.x, ankle + 0.015 * S, lp.z, rAnk * 1.02, rAnk * 1.04],
        [lp.x, ankle - 0.055 * S, lp.z, rAnk * 1.16, rAnk * 1.18]
      ], 12, dog ? 4 : (cat ? 0 : 5), boneLo, 1);
      if (dog) {
        ellipsoid(B, lp.x, knee - lh * 0.28, lp.z - 0.050 * S, rMid * 0.95, lh * 0.26, 0.040 * S, 8, 6, 4, boneLo, 0.95);
        if (rear) ellipsoid(B, lp.x, lp.y - uh * 0.45, lp.z - 0.075 * S, rTop * 0.78, uh * 0.48, 0.045 * S, 8, 6, 0, boneUp, 1);
      }
      /* substantial rounded paw resting on the ground */
      var pawTile = dog ? 1 : 0;
      var pr = (cat ? 0.078 : 0.074 * thick) * S * (cat ? 0.62 : (dog ? 0.84 : 0.84));
      var pawY = ankle - 0.012 * S;
      ellipsoid(B, lp.x, ankle + 0.02 * S, lp.z, rAnk * 1.08, 0.045 * S, rAnk * 1.12, 11, 7, dog ? 4 : 0, boneLo, 1);
      ellipsoid(B, lp.x, pawY + 0.012 * S, lp.z + 0.02 * S, pr * 1.08, 0.058 * S, pr * 1.45, 12, 8, pawTile, boneLo, 1);
      /* broad rounded heel so the rear of the foot stays full from behind */
      ellipsoid(B, lp.x, pawY + 0.006 * S, lp.z - pr * 0.55, pr * 0.98, 0.044 * S, pr * 0.85, 11, 7, pawTile, boneLo, 0.96);
      for (var t = -1; t <= 1; t++) {
        ellipsoid(B, lp.x + t * pr * 0.62, pawY - 0.006 * S, lp.z + 0.03 * S + pr * 1.15, pr * 0.36, 0.024 * S, pr * 0.42, 7, 5, dog ? 1 : 2, boneLo, dog ? 0.96 : 1);
      }
    }
    return geoOf(B, true);
  }

  /* ---------------- rig discovery ---------------- */
  function isBox(o) { return o && o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry'; }
  function rigOf(root) {
    if (!root || !root.isObject3D || !root.children) return null;
    for (var bi = 0; bi < root.children.length; bi++) {
      var body = root.children[bi];
      if (!body.isGroup || (body.userData && body.userData.__wl367)) continue;
      var legs = [], head = null, tail = null, boxes = 0;
      for (var ci = 0; ci < body.children.length; ci++) {
        var ch = body.children[ci];
        if (ch.isMesh && ch.geometry && ch.geometry.type === 'BoxGeometry') boxes++;
        if (!ch.isGroup || (ch.userData && ch.userData.__wl367)) continue;
        var sub = null, hasMesh = false;
        for (var k = 0; k < ch.children.length; k++) {
          if (ch.children[k].isGroup) sub = ch.children[k];
          if (ch.children[k].isMesh) hasMesh = true;
        }
        if (sub && hasMesh) legs.push(ch);
        else if (ch.position.z > 0.05) head = ch;
        else if (ch.position.z < -0.05) tail = ch;
      }
      if (legs.length === 4 && head && tail && boxes >= 2) {
        legs.sort(function (a, b) { return (a.position.z - b.position.z) || (a.position.x - b.position.x); });
        /* order: front-left, front-right, back-left, back-right */
        var front = legs.slice(2).sort(function (a, b) { return a.position.x - b.position.x; });
        var back = legs.slice(0, 2).sort(function (a, b) { return a.position.x - b.position.x; });
        legs = front.concat(back);
        var lows = legs.map(function (lg) { for (var q = 0; q < lg.children.length; q++) if (lg.children[q].isGroup) return lg.children[q]; return lg; });
        return { root: root, body: body, legs: legs, lows: lows, head: head, tail: tail };
      }
    }
    return null;
  }
  function styleOf(rig, hint) {
    if (hint === 'wolf' || hint === 'dog' || hint === 'cat') return hint;
    if (rig.body.position.y < 0.3) return 'cat';
    var lum = 1;
    rig.body.traverse(function (o) {
      if (isBox(o) && o.material && o.material.color && lum === 1) {
        var c = o.material.color; lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
      }
    });
    return lum < 0.2 ? 'dog' : 'wolf';
  }

  function mark(o) { o.userData.__wl367 = 1; o.name = o.name || 'wl367'; return o; }

  function upgradeRoot(root, hint) {
    try {
      if (!root || root.userData && root.userData.__wl367rec) {
        var rec0 = root && root.userData && root.userData.__wl367rec;
        if (rec0 && rec0.style === (hint || rec0.style) && rec0.added.length && rec0.added[0].parent) return false;
        if (rec0) removeRec(rec0, true);
      }
      var rig = rigOf(root);
      if (!rig) return false;
      var style = styleOf(rig, hint);
      var mat = matFor(style);
      var rec = { root: root, rig: rig, style: style, hidden: [], added: [], prevOBR: root.onBeforeRender };
      var body = rig.body;
      var bodyMesh = mark(new T3.Mesh(CACHE.body[style] || (CACHE.body[style] = buildBody(style)), mat));
      body.add(bodyMesh); rec.added.push(bodyMesh);
      var headMesh = mark(new T3.Mesh(CACHE.head[style] || (CACHE.head[style] = buildHead(style)), mat));
      rig.head.add(headMesh); rec.added.push(headMesh);
      var tailMesh = mark(new T3.Mesh(CACHE.tail[style] || (CACHE.tail[style] = buildTail(style)), mat));
      rig.tail.add(tailMesh); rec.added.push(tailMesh);
      body.updateMatrixWorld(true);
      var legGeo = buildLegs(style, rig);
      var bones = [body].concat(rig.legs, rig.lows);
      var skinned = mark(new T3.SkinnedMesh(legGeo, mat));
      body.add(skinned);
      body.updateMatrixWorld(true);
      skinned.bind(new T3.Skeleton(bones), skinned.matrixWorld);
      skinned.frustumCulled = false;
      rec.added.push(skinned);
      root.userData.__wl367rec = rec;
      root.userData.__wl367style = style;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__wl367rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byStyle[style] = (U.byStyle[style] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }
  var CACHE = { body: {}, head: {}, tail: {} };

  function isOurs(o) { return !!(o.userData && o.userData.__wl367); }
  function isCollar(o) { return !!(o.userData && o.userData.__mobs335Collar); }
  function hideOthers(rec) {
    var root = rec.root;
    var stack = [root];
    while (stack.length) {
      var o = stack.pop();
      if (o !== root && isOurs(o)) continue;
      if (o !== root && (o.isMesh || o.isSprite || o.isLine || o.isPoints) && !isCollar(o)) {
        var known = false;
        for (var h = 0; h < rec.hidden.length; h++) if (rec.hidden[h][0] === o) { known = true; break; }
        if (!known) rec.hidden.push([o, o.visible, o.layers ? o.layers.mask : 1]);
        if (o.visible) o.visible = false;
      }
      var ch = o.children;
      for (var i = 0; i < ch.length; i++) stack.push(ch[i]);
    }
    for (var a = 0; a < rec.added.length; a++) {
      var m = rec.added[a];
      if (!m.visible) m.visible = true;
      if (m.layers && m.layers.mask !== 1) m.layers.mask = 1;
    }
  }
  function removeRec(rec, keepRecord) {
    for (var i = 0; i < rec.added.length; i++) { var m = rec.added[i]; if (m.parent) m.parent.remove(m); }
    for (var h = 0; h < rec.hidden.length; h++) {
      var e = rec.hidden[h];
      e[0].visible = e[1];
      if (e[0].layers) e[0].layers.mask = e[2];
    }
    rec.root.onBeforeRender = rec.prevOBR || function () {};
    if (rec.root.userData.__wl367rec === rec) { delete rec.root.userData.__wl367rec; delete rec.root.userData.__wl367style; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  /* ---------------- discovery ---------------- */
  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__wl367) return;
    if (rigOf(o)) { upgradeRoot(o); return; }
    /* a box added into an already upgraded rig (look swap) or overlay added later */
    var p = o.parent, depth = 0;
    while (p && depth < 6) {
      if (p.userData && p.userData.__wl367rec) { hideOthers(p.userData.__wl367rec); return; }
      p = p.parent; depth++;
    }
    if (o.children && o.children.length && o.children.length < 40) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        if (c.isGroup && rigOf(c)) upgradeRoot(c);
      }
    }
  }
  proto.add = function () {
    var r = origAdd.apply(this, arguments);
    try { for (var i = 0; i < arguments.length; i++) scanAdded(arguments[i]); } catch (_) {}
    return r;
  };
  U.unhook = function () { if (proto.add !== origAdd) proto.add = origAdd; };

  function wrapApi() {
    var M = WIN.__mobs1267;
    if (!M || M.__wl367wrapped) return;
    M.__wl367wrapped = 1;
    if (typeof M.makeAnimal === 'function') {
      var mk = M.makeAnimal;
      M.makeAnimal = function (style) {
        var a = mk.apply(this, arguments);
        try { if (U.on && a && a.g) upgradeRoot(a.g, style === 'cat' ? 'cat' : style === 'dog' ? 'dog' : 'wolf'); } catch (_) {}
        return a;
      };
    }
    if (typeof M.applyLook === 'function') {
      var ap = M.applyLook;
      M.applyLook = function (a, style) {
        var r = ap.apply(this, arguments);
        try {
          if (a && a.g) {
            var rec = a.g.userData && a.g.userData.__wl367rec;
            if (rec) removeRec(rec);
            if (U.on) upgradeRoot(a.g, style === 'dog' ? 'dog' : style === 'cat' ? 'cat' : 'wolf');
          }
        } catch (_) {}
        return r;
      };
    }
  }
  wrapApi();

  U.upgradeRoot = upgradeRoot;
  U.restore = function () {
    U.on = 0;
    var list = U.records.slice();
    for (var i = 0; i < list.length; i++) removeRec(list[i]);
    U.restored++;
  };
  U.enable = function () { U.on = 1; };
  U.stats = function () { return { on: U.on, upgraded: U.upgraded, byStyle: U.byStyle, live: U.records.length, err: U.err }; };
  U.drawCalls = function (root) {
    var n = 0;
    root.traverse(function (o) {
      if (!o.isMesh || !o.visible) return;
      var p = o, vis = true;
      while (p) { if (!p.visible) vis = false; p = p.parent; }
      if (vis && !(o.layers && o.layers.mask === 0)) n++;
    });
    return n;
  };
  /* preview rig identical in layout to buildCanine, for proof renders */
  U.buildPreview = function (style) {
    style = style || 'wolf';
    var S = style === 'cat' ? 0.48 : 1;
    var box = function (par, w, h, d, x, y, z) { var m = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshLambertMaterial({ color: style === 'wolf' ? 0x6a5e52 : 0x121216 })); m.position.set(x, y, z); par.add(m); return m; };
    var g = new T3.Group();
    var body = new T3.Group(); body.position.y = 0.42 * S; g.add(body);
    box(body, 0.36 * S, 0.34 * S, 0.44 * S, 0, 0.04 * S, 0.08 * S);
    box(body, 0.32 * S, 0.30 * S, 0.38 * S, 0, 0, -0.28 * S);
    var head = new T3.Group(); head.position.set(0, 0.22 * S, 0.46 * S); body.add(head);
    box(head, 0.26 * S, 0.24 * S, 0.26 * S, 0, 0, 0);
    var places = [[-0.13, 0.06, 0.22], [0.13, 0.06, 0.22], [-0.13, 0.04, -0.36], [0.13, 0.04, -0.36]];
    for (var i = 0; i < 4; i++) {
      var lg = new T3.Group(); lg.position.set(places[i][0] * S, places[i][1] * S, places[i][2] * S); body.add(lg);
      var uh = (i >= 2 ? 0.24 : 0.22) * S;
      box(lg, 0.09 * S, uh, 0.1 * S, 0, -uh * 0.5, 0);
      var low = new T3.Group(); low.position.y = -uh; lg.add(low);
      box(low, 0.08 * S, 0.22 * S, 0.09 * S, 0, -0.11 * S, 0);
    }
    var tail = new T3.Group(); tail.position.set(0, 0.10 * S, -0.48 * S); body.add(tail);
    tail.rotation.x = style === 'cat' ? -0.9 : -0.35;
    box(tail, 0.08 * S, 0.08 * S, 0.3 * S, 0, 0, -0.16 * S);
    upgradeRoot(g, style);
    return g;
  };
  U.textures = function (style) { return makeTex(style); };
})(typeof window !== 'undefined' ? window : globalThis);
