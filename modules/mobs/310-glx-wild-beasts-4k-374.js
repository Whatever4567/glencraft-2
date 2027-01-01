
/* GLX-WILD-BEASTS-4K-374 (Modelz): 4K organic loft sculpt pass for the last four un-upgraded spawned wild animals.
   Woolly Rhino (wildlife_woolly_rhino), Highland Aurochs (wildlife_aurochs), Eurasian Lynx (wildlife_eurasian_lynx),
   Scottish Wildcat (wildlife_scottish_wildcat).
   Audit of game.html on origin/main: these four are built by glx-scottish-wildlife-335 and rebuilt by the faceted
   glx-wildlife-4k-338 sculpt, then overlaid by glx-hd-mobs-match-345, glx-mobs-4k-uhd-deep and the glx-glb-all21-hd GLB.
   Earlier Modelz packs cover wolf / collie / cat (367), Highland cow / Blackface sheep / red deer (368), and
   Giant Irish Elk / Woolly Mammoth / Giant Cave Huntsman (373).
   Each animal gets skinned sculpts on its root, bound to the existing animated pivots (body, head, tail, legFL..legBR).
   Pivots are never moved. Older meshes and late overlays are hidden while this pass is on and come back on restore.
   Strictly additive. Off-switches: ?noWildBeasts374=1, window.__noWildBeasts374, localStorage.glen_nowildbeasts374 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function wildBeasts374(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nowildbeasts374') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noWildBeasts374 || /[?&]noWildBeasts374=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__wildBeasts374 = { ver: '374', on: 0, off: 0, upgraded: 0, byKind: { rhino: 0, aurochs: 0, lynx: 0, wildcat: 0 }, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;

  /* ---------------- shared 2048 atlas: 4x4 tiles of 512 ---------------- */
  var TEX = null;
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s) { return noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15; }
  /* tiles: 0 elk russet coat, 1 elk dark neck mane, 2 pale throat ruff, 3 palmate antler bone,
     4 mammoth long shaggy coat, 5 mammoth dark belly skirt, 6 ivory tusk, 7 ringed trunk skin,
     8 huntsman mottled slate-tan carapace, 9 huntsman banded leg, 10 huntsman hair bristles,
     11 dark chitin joint, 12 dark hoof, 13 glossy eye, 14 pale belly, 15 dark nose hide */
  var TILE = [
    [150, 96, 56], [88, 54, 32], [210, 194, 164], [128, 104, 74],
    [124, 80, 46], [78, 48, 28], [230, 220, 192], [104, 84, 70],
    [74, 52, 36], [66, 46, 32], [58, 42, 30], [42, 34, 28],
    [38, 32, 28], [16, 12, 10], [190, 162, 128], [48, 36, 30]
  ];
  /* short individual hair strokes: returns [-1..1] brightness of strokes running along +ly,
     broken into short segments so it never reads as continuous stripes */
  function strokes(lx, ly, across, len, seed) {
    var col = Math.floor(lx / across);
    var fx = lx / across - col;
    var off = hash(col, 0, seed) * len;
    var seg = Math.floor((ly + off) / len);
    var fy = ((ly + off) % len) / len;
    var jit = (hash(col, seg, seed + 1) - 0.5) * 0.6;
    var d = Math.abs(fx - 0.5 - jit * 0.5);
    var w = 0.22 + 0.18 * hash(col, seg, seed + 2);
    var prof = Math.max(0, 1 - d / w);
    var ends = Math.sin(Math.PI * fy);
    var tone = (hash(col, seg, seed + 3) - 0.5) * 2;
    return prof * ends * (0.55 + 0.45 * tone) * (tone > -0.2 ? 1 : -1) - (d > 0.42 ? 0.12 : 0);
  }
  /* ---------------- shared 2048 atlas: 4x4 tiles of 512 ---------------- */
  var TEX = null;
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s) { return noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15; }
  /* tiles:
     0 rhino shaggy dark-ochre wool      1 rhino dark umber belly skirt   2 rhino keratin horn        3 aurochs charcoal-umber coat
     4 aurochs pale dorsal eel-stripe    5 bull horn ivory, ridged        6 lynx tawny-buff coat      7 lynx pale underside / ruff
     8 wildcat grey-brown tabby coat     9 wildcat pale throat            10 dark pads / black tips  11 hoof / toe keratin
     12 glossy dark eye                  13 wet dark muzzle hide          14 pink-rimmed nose hide 15 coarse guard-hair mane */
  var TILE = [
    [96, 64, 40], [70, 46, 30], [74, 58, 44], [50, 38, 30],
    [176, 150, 112], [214, 200, 168], [184, 142, 88], [216, 198, 166],
    [146, 124, 92], [200, 188, 162], [30, 26, 23], [52, 44, 38],
    [18, 13, 10], [46, 38, 34], [150, 96, 92], [70, 52, 38]
  ];
  /* short broken hair strokes running along +ly; never continuous stripes */
  function strokes(lx, ly, across, len, seed) {
    var col = Math.floor(lx / across);
    var fx = lx / across - col;
    var off = hash(col, 0, seed) * len;
    var seg = Math.floor((ly + off) / len);
    var fy = ((ly + off) % len) / len;
    var jit = (hash(col, seg, seed + 1) - 0.5) * 0.6;
    var d = Math.abs(fx - 0.5 - jit * 0.5);
    var w = 0.22 + 0.18 * hash(col, seg, seed + 2);
    var prof = Math.max(0, 1 - d / w);
    var ends = Math.sin(Math.PI * fy);
    var tone = (hash(col, seg, seed + 3) - 0.5) * 2;
    return prof * ends * (0.55 + 0.45 * tone) * (tone > -0.2 ? 1 : -1) - (d > 0.42 ? 0.12 : 0);
  }
  /* diagonal strokes: rotate coordinates so guard hairs lean */
  function dstrokes(lx, ly, across, len, seed, lean) {
    return strokes(lx + ly * lean, ly, across, len, seed);
  }
  function smoothstep01(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function atlasPixels() {
    var S = 2048, T = 512;
    var d = new Uint8Array(S * S * 4);
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var tx = Math.floor(x / T), ty = Math.floor(y / T);
        var tile = ty * 4 + tx;
        var lx = x - tx * T, ly = y - ty * T;
        var base = TILE[tile];
        var r = base[0], g = base[1], b = base[2];
        var fine = hash(x, y, 11);
        var k = 0;
        if (tile === 0 || tile === 1) {
          /* woolly rhino: long coarse layered wool, clumped locks, darker roots, warm tips */
          /* short broken wool fibres, offset per column, plus clumped locks: no long parallel bands */
          var w1 = strokes(lx, ly, 2.6, 22, 3);
          var w2 = dstrokes(lx, ly, 4.5, 38, 5, 0.10);
          var w3 = dstrokes(lx + 2, ly, 8.0, 60, 6, -0.08);
          var clump = fbm(lx * 0.022, ly * 0.016, 7);
          var lock2 = fbm(lx * 0.05 + 2, ly * 0.012, 9);
          var w4 = strokes(lx + 0.7, ly, 1.7, 14, 4);
          var matt = fbm(lx * 0.09, ly * 0.05, 10);
          k = w1 * 0.30 + w2 * 0.22 + w3 * 0.12 + w4 * 0.22 + (clump - 0.5) * 0.42 + (lock2 - 0.5) * 0.26 + (matt - 0.5) * 0.22 + (fine - 0.5) * 0.12;
          if (w2 > 0.6) { r += 16; g += 11; b += 5; }
          /* soft darker mottling between locks */
          var mot = fbm(lx * 0.03 + 3, ly * 0.03, 8);
          if (mot < 0.42) k -= 0.10 * (0.42 - mot) / 0.42;
          if (tile === 1) k -= 0.04;
        } else if (tile === 2) {
          /* rhino horn keratin: fibrous lengthwise grain, faint growth bands, worn lighter tip tone */
          var kg = noise(lx * 0.42, ly * 0.012, 12);
          var fib = strokes(lx, ly, 2.2, 120, 13);
          /* v2: weathered dark keratin with clear horizontal growth rings and pale worn ridges */
          var ringPh = ly * 0.16 + noise(lx * 0.02, ly * 0.01, 14) * 2.2;
          var ring = Math.sin(ringPh);
          var ringLine = ring > 0.55 ? (ring - 0.55) / 0.45 : 0;
          var ringGroove = ring < -0.45 ? (-0.45 - ring) / 0.55 : 0;
          k = (kg - 0.5) * 0.26 + fib * 0.16 - ringGroove * 0.34 + (fine - 0.5) * 0.06;
          if (ringLine > 0) { r += 46 * ringLine; g += 40 * ringLine; b += 32 * ringLine; }
          var worn = smoothstep01((ly - 300) / 200) * (0.5 + 0.5 * noise(lx * 0.05, ly * 0.03, 16));
          r += 34 * worn; g += 30 * worn; b += 24 * worn;
          var crack = Math.abs(noise(lx * 0.07, ly * 0.012, 15) - 0.5);
          if (crack < 0.02) k -= 0.14;
        } else if (tile === 3 || tile === 15) {
          /* aurochs: short dense sleek bull hair with fine directional strokes, subtle dappling */
          var a1 = dstrokes(lx, ly, 2.6, 24, 17, 0.12);
          var a2 = strokes(lx + 1.3, ly, 5.5, 44, 18);
          var a3 = dstrokes(lx + 0.6, ly, 1.6, 15, 16, -0.06);
          k = a1 * 0.30 + a2 * 0.18 + a3 * 0.24 + (fbm(lx * 0.014, ly * 0.010, 19) - 0.5) * 0.26 + (fbm(lx * 0.08, ly * 0.05, 119) - 0.5) * 0.18 + (fine - 0.5) * 0.12;
          var dap = fbm(lx * 0.03, ly * 0.03, 20);
          if (dap > 0.64) k += 0.05;
          if (tile === 15) { k += strokes(lx, ly, 4.0, 70, 21) * 0.12; }
        } else if (tile === 4) {
          /* pale eel-stripe hair: lighter, slightly coarser */
          var e1 = strokes(lx, ly, 3.0, 40, 22);
          k = e1 * 0.10 + (fbm(lx * 0.02, ly * 0.012, 23) - 0.5) * 0.12 + (fine - 0.5) * 0.04;
        } else if (tile === 5) {
          /* bull horn: transverse growth ridges, lengthwise fibres, darker near base */
          var rg = Math.sin(ly * 0.11 + noise(lx * 0.015, ly * 0.02, 24) * 2.0);
          var hf = noise(lx * 0.36, ly * 0.014, 25);
          k = (hf - 0.5) * 0.12 + (rg > 0.6 ? -0.16 * (rg - 0.6) / 0.4 : 0.02) + (fine - 0.5) * 0.03;
        } else if (tile === 6 || tile === 7) {
          /* lynx: soft dense winter fur, fine guard hairs, faint undercoat waves */
          var l1 = strokes(lx, ly, 2.4, 30, 26);
          var l2 = dstrokes(lx, ly, 5.0, 56, 27, -0.08);
          var l3 = strokes(lx + 0.5, ly, 1.5, 18, 29);
          k = l1 * 0.30 + l2 * 0.18 + l3 * 0.22 + (fbm(lx * 0.016, ly * 0.009, 28) - 0.5) * 0.16 + (fine - 0.5) * 0.10;
          if (tile === 7) k *= 0.7;
        } else if (tile === 8 || tile === 9) {
          /* wildcat: short coarse tabby fur, banded agouti hairs (dark base, pale band, dark tip) */
          var c1 = strokes(lx, ly, 2.4, 22, 30);
          var c2 = strokes(lx + 1.2, ly, 4.8, 40, 31);
          var agouti = Math.sin(ly * 0.19 + noise(lx * 0.05, ly * 0.02, 32) * 3.0);
          var c3 = strokes(lx + 0.6, ly, 1.5, 14, 34);
          k = c1 * 0.30 + c2 * 0.18 + c3 * 0.22 + agouti * 0.05 + (fbm(lx * 0.018, ly * 0.012, 33) - 0.5) * 0.16 + (fine - 0.5) * 0.10;
          if (tile === 9) k *= 0.65;
        } else if (tile === 10 || tile === 11) {
          /* dark pads and hooves: fine grain, growth lines on keratin */
          k = (fbm(lx * 0.025, ly * 0.02, 35) - 0.5) * 0.16 + strokes(lx, ly, 3, 60, 36) * 0.05 + (fine - 0.5) * 0.04;
          if (tile === 11) { var hl = Math.sin(ly * 0.07); if (hl > 0.8) k -= 0.10; }
        } else if (tile === 12) {
          /* eye: dark glossy cornea, deep brown-amber iris, black pupil, thin dark limbal ring, tiny catchlight */
          var ex = lx - 256, ey = ly - 256, er = Math.sqrt(ex * ex + ey * ey) / 256;
          if (er < 0.46) { r = 6; g = 4; b = 3; }
          else if (er < 0.80) {
            var fib2 = noise(Math.atan2(ey, ex) * 10, er * 8, 51);
            var warm2 = 1 - (er - 0.46) / 0.34;
            r = 34 + 46 * warm2 + fib2 * 16; g = 22 + 26 * warm2 + fib2 * 10; b = 10 + 8 * warm2 + fib2 * 4;
          } else if (er < 0.92) { r = 12; g = 9; b = 7; }
          else { r = 30; g = 23; b = 18; }
          var cdx = ex + 34, cdy = ey + 38;
          if (cdx * cdx + cdy * cdy < 16 * 16) { r = 210; g = 206; b = 196; }
          k = 0;
        } else if (tile === 13) {
          /* wet muzzle: fine pebbled hide, small pores, slight sheen variation */
          var pb = noise(lx * 0.09, ly * 0.09, 40);
          k = (pb - 0.5) * 0.22 + (fbm(lx * 0.02, ly * 0.02, 41) - 0.5) * 0.10 + (fine - 0.5) * 0.04;
        } else if (tile === 14) {
          var pb2 = noise(lx * 0.08, ly * 0.08, 43);
          k = (pb2 - 0.5) * 0.16 + (fine - 0.5) * 0.04;
        }
        var i = (y * S + x) * 4;
        d[i] = Math.max(0, Math.min(255, r * (1 + k)));
        d[i + 1] = Math.max(0, Math.min(255, g * (1 + k)));
        d[i + 2] = Math.max(0, Math.min(255, b * (1 + k)));
        d[i + 3] = 255;
      }
    }
    var bd = new Uint8Array(S * S * 4);
    for (var j = 0; j < d.length; j += 4) {
      var lum = (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11);
      bd[j] = bd[j + 1] = bd[j + 2] = lum; bd[j + 3] = 255;
    }
    return [d, bd];
  }
  var BAKE = null;
  try { if (WIN.__glxAtlasBake) BAKE = WIN.__glxAtlasBake.create({ id: 'atlas310', fns: [hash, noise, fbm, strokes, dstrokes, smoothstep01, atlasPixels], vars: { TILE: TILE }, paint: atlasPixels, count: 2, len: 2048 * 2048 * 4 }); } catch (_) { BAKE = null; }
  function makeTex() {
    if (TEX) return TEX;
    var S = 2048;
    var A = BAKE ? BAKE.take() : atlasPixels(), d = A[0], bd = A[1];
    var t = new T3.DataTexture(d, S, S, T3.RGBAFormat);
    t.wrapS = t.wrapT = T3.ClampToEdgeWrapping;
    t.needsUpdate = true;
    var bump = new T3.DataTexture(bd, S, S, T3.RGBAFormat);
    bump.wrapS = bump.wrapT = T3.ClampToEdgeWrapping;
    bump.needsUpdate = true;
    TEX = { map: t, bump: bump };
    if (BAKE) BAKE.bind(t, bump);
    return TEX;
  }
  var MAT = null;
  function matFor() {
    if (MAT) return MAT;
    var tx = makeTex();
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.035, shininess: 12, specular: 0x1e1a16, vertexColors: true });
    MAT.userData.__wb374 = 1;
    if (BAKE) BAKE.hold(MAT);
    return MAT;
  }

  /* ---------------- geometry bag (skinned) ---------------- */
  function Bag() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = []; this.bone = 0; this.bone2 = -1; this.mix = 0; }
  function tileUV(tile, u, v) {
    var tx = tile % 4, ty = Math.floor(tile / 4);
    var pad = 0.02;
    u = pad + u * (1 - 2 * pad); v = pad + v * (1 - 2 * pad);
    return [(tx * 512 + u * 512) / 2048, 1 - (ty * 512 + (1 - v) * 512) / 2048];
  }
  Bag.prototype.vert = function (x, y, z, tile, u, v, tint, boneOverride, mixOverride) {
    this.p.push(x, y, z);
    var q = tileUV(tile, u, v);
    this.uv.push(q[0], q[1]);
    var t = tint == null ? 1 : tint;
    if (typeof t === 'number') this.c.push(t, t, t); else this.c.push(t[0], t[1], t[2]);
    var b0 = boneOverride == null ? this.bone : boneOverride;
    var b1 = this.bone2, m = mixOverride == null ? this.mix : mixOverride;
    if (b1 < 0 || m <= 0) { b1 = 0; m = 0; }
    this.si.push(b0, b1, 0, 0);
    this.sw.push(1 - m, m, 0, 0);
    return this.p.length / 3 - 1;
  };
  function setBone(B, b, b2, mix) { B.bone = b; B.bone2 = b2 == null ? -1 : b2; B.mix = mix || 0; }

  function ellipsoid(B, cx, cy, cz, rx, ry, rz, seg, rings, tile, tint, fn, rot) {
    var base = B.p.length / 3;
    var crx = rot ? Math.cos(rot[0]) : 1, srx = rot ? Math.sin(rot[0]) : 0;
    var crz = rot && rot[1] ? Math.cos(rot[1]) : 1, srz = rot && rot[1] ? Math.sin(rot[1]) : 0;
    for (var j = 0; j <= rings; j++) {
      var v = j / rings, ph = v * Math.PI;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2 + Math.PI; /* seam at the back (-Z) */
        var nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
        var s = fn ? fn(nx, ny, nz, u, v) : 1;
        var x = nx * rx * s, y = ny * ry * s, z = nz * rz * s;
        if (rot) {
          var y2 = y * crx - z * srx, z2 = y * srx + z * crx; y = y2; z = z2;
          var x2 = x * crz - y * srz; y = x * srz + y * crz; x = x2;
        }
        var tt = typeof tint === 'function' ? tint(nx, ny, nz) : tint;
        B.vert(cx + x, cy + y, cz + z, tile, u, 1 - v, tt);
      }
    }
    for (var jj = 0; jj < rings; jj++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + jj * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  /* non-flipping tapered tube along pts [[x,y,z,rx,rz]]; stable frame, seam kept on the back side */
  function tube(B, pts, seg, tile, tint, cap, boneFn) {
    var base = B.p.length / 3, n = pts.length;
    for (var k = 0; k < n; k++) {
      var p = pts[k];
      var p0 = pts[Math.max(0, k - 1)], p1 = pts[Math.min(n - 1, k + 1)];
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= L; dy /= L; dz /= L;
      var sx = dz, sy = 0, sz = -dx;
      var sl = Math.sqrt(sx * sx + sz * sz);
      if (sl < 1e-4) { sx = 1; sz = 0; sl = 1; }
      sx /= sl; sz /= sl;
      if (sx < 0 || (sx === 0 && sz < 0)) { sx = -sx; sz = -sz; }
      var ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx;
      var bb = boneFn ? boneFn(k) : null;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2 + (tube.phase || 0);
        var cs = Math.cos(th), sn = Math.sin(th);
        var rx = p[3], rz = p[4] == null ? p[3] : p[4];
        var tt = typeof tint === 'function' ? tint(k, u) : tint;
        B.vert(p[0] + sx * cs * rx + ux * sn * rz, p[1] + sy * cs * rx + uy * sn * rz, p[2] + sz * cs * rx + uz * sn * rz, tile, u, k / (n - 1), tt, bb ? bb[0] : null, bb ? bb[1] : null);
      }
    }
    for (var kk = 0; kk < n - 1; kk++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + kk * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    if (cap !== false) {
      var b0 = boneFn ? boneFn(0) : null, b1 = boneFn ? boneFn(n - 1) : null;
      var c0 = B.vert(pts[0][0], pts[0][1], pts[0][2], tile, 0.5, 0.5, typeof tint === 'function' ? tint(0, 0) : tint, b0 ? b0[0] : null, b0 ? b0[1] : null);
      var c1 = B.vert(pts[n - 1][0], pts[n - 1][1], pts[n - 1][2], tile, 0.5, 0.5, typeof tint === 'function' ? tint(n - 1, 0) : tint, b1 ? b1[0] : null, b1 ? b1[1] : null);
      for (var q = 0; q < seg; q++) {
        B.idx.push(c0, base + q, base + q + 1);
        var e = base + (n - 1) * (seg + 1);
        B.idx.push(c1, e + q + 1, e + q);
      }
    }
  }
  /* vertical loft: stations [y, cx, cz, rx, rz] */
  function loftY(B, st, seg, tile, tint) {
    var pts = [];
    for (var i = 0; i < st.length; i++) pts.push([st[i][1], st[i][0], st[i][2], st[i][3], st[i][4]]);
    tube(B, pts, seg, tile, tint, true);
  }
  /* loft along Z: stations [z, cx, cy, rx, ry] */
  function loftZ(B, st, seg, tile, tint) {
    var pts = [];
    for (var i = 0; i < st.length; i++) pts.push([st[i][1], st[i][2], st[i][0], st[i][3], st[i][4]]);
    tube(B, pts, seg, tile, tint, true);
  }
  function geoOf(B) {
    /* feet rest on the ground: lift any spline overshoot below y = 0 back to the ground plane */
    for (var gi = 1; gi < B.p.length; gi += 3) if (B.p[gi] < 0) B.p[gi] = 0;
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(B.p, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(B.uv, 2));
    g.setAttribute('color', new T3.Float32BufferAttribute(B.c, 3));
    g.setAttribute('skinIndex', new T3.Uint16BufferAttribute(B.si, 4));
    g.setAttribute('skinWeight', new T3.Float32BufferAttribute(B.sw, 4));
    g.setIndex(B.idx);
    g.computeVertexNormals();
    (function () {
      var na = g.getAttribute('normal'), pa = g.getAttribute('position');
      var map = {}, keys = [], i, k;
      for (i = 0; i < pa.count; i++) {
        k = Math.round(pa.getX(i) * 1e5) + '_' + Math.round(pa.getY(i) * 1e5) + '_' + Math.round(pa.getZ(i) * 1e5);
        keys.push(k);
        var m = map[k] || (map[k] = [0, 0, 0]);
        m[0] += na.getX(i); m[1] += na.getY(i); m[2] += na.getZ(i);
      }
      for (i = 0; i < pa.count; i++) {
        var q = map[keys[i]], L = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]);
        if (L > 1e-8) na.setXYZ(i, q[0] / L, q[1] / L, q[2] / L);
      }
      na.needsUpdate = true;
    })();
    return g;
  }

  /* ---------------- unified multi-ring organic loft builder ----------------
     sections: control rings, each {
       c: [x,y,z] centre,
       rx, ry: half width (along right) and half height (along up),
       up: optional [x,y,z] up hint (default world up, or axis for vertical lofts),
       n: superellipse exponent (2 = ellipse, >2 squarer, <2 diamond),
       mod: optional function(ang, t) -> radial scale, ang 0 = right, PI/2 = up, PI = left, -PI/2 = down,
       tint: optional number | [r,g,b] | function(ang, t),
       tile: optional tile override,
       bone: optional [b0, b1, mix] skin weights
     }
     opts: { sub: interpolated rings per control span (default 3), cap0, cap1, tile, tint, up, n, axis }
     Frames are parallel-transported along the centre curve so rings never twist. */
  function crSpline(P, t) {
    /* centripetal-ish Catmull-Rom on scalar/vector arrays; t in [0, n-1] */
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
  function buildOrganicLoft(B, sections, radialSegs, opts) {
    opts = opts || {};
    var sub = opts.sub == null ? 3 : opts.sub;
    var ns = sections.length;
    var ctrl = sections.map(function (s) { return [s.c[0], s.c[1], s.c[2], s.rx, s.ry, s.n || opts.n || 2]; });
    var rings = [];
    var total = (ns - 1) * sub;
    for (var q = 0; q <= total; q++) {
      var t = q / sub;
      var v = crSpline(ctrl, t);
      var i0 = Math.min(ns - 2, Math.floor(t)), f = t - i0;
      rings.push({ v: v, t: q / total, i0: i0, f: f });
    }
    /* tangents */
    var frames = [];
    var upHint = opts.up || [0, 1, 0];
    var prevRight = null;
    for (var r = 0; r < rings.length; r++) {
      var a = rings[Math.max(0, r - 1)].v, b = rings[Math.min(rings.length - 1, r + 1)].v;
      var T = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      var R;
      if (!prevRight) {
        var uh = upHint;
        if (Math.abs(T[0] * uh[0] + T[1] * uh[1] + T[2] * uh[2]) > 0.95) uh = [0, 0, 1];
        R = norm3(cross3(uh, T));
        if (opts.rightSign) { var rs = R[0] * opts.rightSign; if (rs < 0) R = [-R[0], -R[1], -R[2]]; }
      } else {
        var d = prevRight[0] * T[0] + prevRight[1] * T[1] + prevRight[2] * T[2];
        R = norm3([prevRight[0] - d * T[0], prevRight[1] - d * T[1], prevRight[2] - d * T[2]]);
      }
      var U = norm3(cross3(T, R));
      prevRight = R;
      frames.push({ T: T, R: R, U: U });
    }
    var seg = radialSegs;
    var base = B.p.length / 3;
    var savedBone = [B.bone, B.bone2, B.mix];
    for (var rr = 0; rr < rings.length; rr++) {
      var Rg = rings[rr], F = frames[rr];
      var s0 = sections[Rg.i0], s1 = sections[Math.min(ns - 1, Rg.i0 + 1)];
      var cx = Rg.v[0], cy = Rg.v[1], cz = Rg.v[2];
      var rx = Math.max(0.0005, Rg.v[3]), ry = Math.max(0.0005, Rg.v[4]), ex = Math.max(0.3, Rg.v[5]);
      /* skin weights: blend section bones */
      var bb = null;
      if (s0.bone || s1.bone) {
        var b0 = s0.bone || [B.bone, -1, 0], b1 = s1.bone || b0;
        bb = blendBone(b0, b1, Rg.f);
      }
      if (bb) setBone(B, bb[0], bb[1], bb[2]);
      for (var i = 0; i <= seg; i++) {
        var u = i / seg;
        var ang = u * Math.PI * 2;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var px = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / ex) * rx;
        var py = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / ex) * ry;
        var m = 1;
        if (s0.mod || s1.mod) {
          var m0 = s0.mod ? s0.mod(ang, Rg.t) : 1;
          var m1 = s1.mod ? s1.mod(ang, Rg.t) : 1;
          var ff = Rg.f * Rg.f * (3 - 2 * Rg.f);
          m = m0 + (m1 - m0) * ff;
        }
        px *= m; py *= m;
        var tile = s0.tile != null && Rg.f < 0.5 ? s0.tile : (s1.tile != null && Rg.f >= 0.5 ? s1.tile : (opts.tile || 0));
        var tt;
        if (s0.tint !== undefined || s1.tint !== undefined || opts.tint !== undefined) {
          var t0 = evalTint(s0.tint !== undefined ? s0.tint : opts.tint, ang, Rg.t, cz);
          var t1 = evalTint(s1.tint !== undefined ? s1.tint : opts.tint, ang, Rg.t, cz);
          tt = mixTint(t0, t1, Rg.f);
        } else tt = 1;
        B.vert(cx + F.R[0] * px + F.U[0] * py, cy + F.R[1] * px + F.U[1] * py, cz + F.R[2] * px + F.U[2] * py, tile, u, Rg.t, tt);
      }
      setBone(B, savedBone[0], savedBone[1], savedBone[2]);
    }
    /* stitch: orient consistently. Determine winding from first quad vs outward direction */
    var flip = false;
    (function () {
      var F = frames[0], Rg = rings[0];
      var i = Math.floor(seg * 0.25);
      var idx0 = base + i;
      function P(ix) { return [B.p[ix * 3], B.p[ix * 3 + 1], B.p[ix * 3 + 2]]; }
      var p0 = P(idx0), p1 = P(idx0 + 1), p2 = P(idx0 + seg + 1);
      var e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      var e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      var N = cross3(e1, e2);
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
    function cap(ringIdx, atStart, tint) {
      var Rg = rings[ringIdx];
      var c = B.vert(Rg.v[0], Rg.v[1], Rg.v[2], opts.tile || 0, 0.5, 0.5, tint == null ? 1 : tint);
      var o = base + ringIdx * (seg + 1);
      for (var q2 = 0; q2 < seg; q2++) {
        if (atStart !== flip) B.idx.push(c, o + q2, o + q2 + 1);
        else B.idx.push(c, o + q2 + 1, o + q2);
      }
    }
    if (opts.cap0 !== false) cap(0, true, opts.capTint0);
    if (opts.cap1 !== false) cap(rings.length - 1, false, opts.capTint1);
    return { frames: frames, rings: rings };
  }
  function evalTint(t, ang, tt, cz) {
    if (t === undefined || t === null) return 1;
    if (typeof t === 'function') return t(ang, tt, cz);
    return t;
  }
  function mixTint(a, b, f) {
    var ff = f * f * (3 - 2 * f);
    if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * ff;
    var A = typeof a === 'number' ? [a, a, a] : a, Bt = typeof b === 'number' ? [b, b, b] : b;
    return [A[0] + (Bt[0] - A[0]) * ff, A[1] + (Bt[1] - A[1]) * ff, A[2] + (Bt[2] - A[2]) * ff];
  }
  function blendBone(b0, b1, f) {
    /* represent each as map; simple cases */
    var ff = f * f * (3 - 2 * f);
    var w = {};
    function addW(b, k) { if (b[1] >= 0 && b[2] > 0) { w[b[0]] = (w[b[0]] || 0) + (1 - b[2]) * k; w[b[1]] = (w[b[1]] || 0) + b[2] * k; } else w[b[0]] = (w[b[0]] || 0) + k; }
    addW(b0, 1 - ff); addW(b1, ff);
    var keys = Object.keys(w).sort(function (x, y) { return w[y] - w[x]; });
    if (keys.length === 1) return [+keys[0], -1, 0];
    var s = w[keys[0]] + w[keys[1]];
    return [+keys[0], +keys[1], w[keys[1]] / s];
  }

  /* curved tapered tube along a polyline with parallel transport (for tines, tusks, hairs) */
  function smoothPts(pts, sub) {
    var ctrl = pts.map(function (p) { return p.slice(); });
    var out = [];
    var total = (pts.length - 1) * sub;
    for (var q = 0; q <= total; q++) out.push(crSpline(ctrl, q / sub));
    return out;
  }

  /* ---------------- sculpt helpers ---------------- */
  function norm3(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function bez(p0, p1, p2, t) { var s = 1 - t; return [s * s * p0[0] + 2 * s * t * p1[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * p1[1] + t * t * p2[1], s * s * p0[2] + 2 * s * t * p1[2] + t * t * p2[2]]; }
  function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* flattened closed blade swept along stations: each station {c, w (width axis), n (normal), hw, th}
     used for the palmate antler shovel */
  function blade(B, st, seg, tile, tint) {
    var base = B.p.length / 3, n = st.length;
    for (var k = 0; k < n; k++) {
      var S = st[k];
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var cs = Math.cos(th), sn = Math.sin(th);
        var yy = Math.sign(sn) * Math.pow(Math.abs(sn), 0.6);
        var tt = typeof tint === 'function' ? tint(k / (n - 1), u) : tint;
        B.vert(S.c[0] + S.w[0] * cs * S.hw + S.n[0] * yy * S.th,
               S.c[1] + S.w[1] * cs * S.hw + S.n[1] * yy * S.th,
               S.c[2] + S.w[2] * cs * S.hw + S.n[2] * yy * S.th, tile, u, k / (n - 1), tt);
      }
    }
    for (var kk = 0; kk < n - 1; kk++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + kk * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    var c0 = B.vert(st[0].c[0], st[0].c[1], st[0].c[2], tile, 0.5, 0.5, typeof tint === 'function' ? tint(0, 0) : tint);
    var c1 = B.vert(st[n - 1].c[0], st[n - 1].c[1], st[n - 1].c[2], tile, 0.5, 0.5, typeof tint === 'function' ? tint(1, 0) : tint);
    for (var q = 0; q < seg; q++) {
      B.idx.push(c0, base + q + 1, base + q);
      var e = base + (n - 1) * (seg + 1);
      B.idx.push(c1, e + q, e + q + 1);
    }
  }

  /* hanging fur lock: tapered flattened strand from (x,y,z) downward with slight outward lean */
  function lock(B, x, y, z, len, w, dx, dz, tile, tint) {
    tube(B, [
      [x, y, z, w, w * 0.55],
      [x + dx * 0.25, y - len * 0.35, z + dz * 0.25, w * 0.92, w * 0.5],
      [x + dx * 0.7, y - len * 0.72, z + dz * 0.7, w * 0.62, w * 0.36],
      [x + dx, y - len, z + dz, w * 0.16, w * 0.10]
    ], 6, tile, tint, true);
  }

  /* cloven hoof */
  function hoof(B, x, z, w, h, tile) {
    for (var s = -1; s <= 1; s += 2) {
      ellipsoid(B, x + s * w * 0.5, h * 0.5, z - w * 0.2, w * 0.48, h * 0.5, w * 1.05, 8, 5, tile, 1, function (nx, ny, nz) {
        return nz < 0 ? 1 + 0.12 * nz : 1;
      });
    }
  }



  /* shaggy curtain hanging from a closed loop around the lower body.
     loop: points { x, y, z, hang } in order around the belly line.
     The curtain is a vertical wall: along the loop, and down. */
  function shaggySkirt(B, loop, opts) {
    opts = opts || {};
    var layers = opts.layers || 3;
    var locks = opts.locks || 28;
    var tile = opts.tile == null ? 4 : opts.tile;
    var NV = 8;
    if (opts.bone != null) setBone(B, opts.bone);
    var dense = smoothPts(loop.map(function (p) { return [p.x, p.y, p.z, p.hang]; }), 4);
    /* drop duplicate closing point if present */
    var NU = dense.length - 1;
    for (var L = 0; L < layers; L++) {
      var lf = layers === 1 ? 0 : L / (layers - 1);
      var out = 0.004 + L * (opts.gap == null ? 0.022 : opts.gap);
      var phase = (opts.phase || 0) + L * 0.37;
      var base = B.p.length / 3;
      for (var side = 0; side < 2; side++) {
        for (var iu = 0; iu <= NU; iu++) {
          var P = dense[iu];
          var uu = iu / NU;
          var lc = uu * locks + phase;
          var fr = lc - Math.floor(lc);
          var tri = Math.abs(fr - 0.5) * 2;
          var point = Math.pow(1 - tri, 0.6);
          var hang = P[3] * (0.78 + 0.22 * lf) * (0.90 + 0.10 * point);
          /* outward direction from body axis */
          var ox = P[0], oz = P[2];
          var ol = Math.sqrt(ox * ox + oz * oz) || 1;
          ox /= ol; oz /= ol;
          for (var iv = 0; iv <= NV; iv++) {
            var v = iv / NV;
            var wave = Math.sin(v * 3.4 + lc * 1.5) * 0.014 * v;
            var push = out + wave + 0.010 * Math.sin(lc * Math.PI * 2) * v - (side ? 0.018 : 0);
            var x = P[0] + ox * push;
            var z = P[2] + oz * push + 0.02 * v * v;
            var y = P[1] - hang * v;
            var groove = 1 - 0.18 * tri * Math.min(1, v * 1.4);
            var tone = (opts.tint == null ? 1 : opts.tint) * (0.78 + 0.22 * lf) * groove;
            tone *= 0.88 + 0.20 * point * v;
            if (side) tone *= 0.8;
            B.vert(x, Math.max(0.02, y), z, tile, uu, v, tone);
          }
        }
      }
      var stride = NV + 1;
      var cols = NU + 1;
      var perSide = cols * stride;
      function vid(side, iu, iv) { return base + side * perSide + iu * stride + iv; }
      for (var side2 = 0; side2 < 2; side2++) {
        for (var iu2 = 0; iu2 < NU; iu2++) {
          for (var iv2 = 0; iv2 < NV; iv2++) {
            var a = vid(side2, iu2, iv2), b = vid(side2, iu2 + 1, iv2);
            var c = vid(side2, iu2, iv2 + 1), d = vid(side2, iu2 + 1, iv2 + 1);
            if (side2 === 0) B.idx.push(a, c, b, b, c, d);
            else B.idx.push(a, b, c, b, d, c);
          }
        }
      }
      for (var iu3 = 0; iu3 < NU; iu3++) {
        var o0 = vid(0, iu3, NV), o1 = vid(0, iu3 + 1, NV);
        var i0 = vid(1, iu3, NV), i1 = vid(1, iu3 + 1, NV);
        B.idx.push(o0, i0, o1, o1, i0, i1);
      }
    }
  }

  /* ---------------- shared sculpt utilities ---------------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, v) { var t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }
  function bump(x, c, w) { var d = (x - c) / w; return Math.exp(-d * d); }
  function mulT(t, k) { if (typeof t === 'number') return t * k; return [t[0] * k, t[1] * k, t[2] * k]; }
  function colMul(a, b) { return [a[0] * b[0], a[1] * b[1], a[2] * b[2]]; }

  /* recessed eye: dark socket rim loft sunk into the face, glossy dark cornea set inside it.
     dir: outward direction of the eye (roughly +-X). */
  function recessedEye(H, ex, ey, ez, sd, size, socketTile, socketTint, irisTint) {
    var s = size;
    buildOrganicLoft(H, [
      { c: [ex - sd * s * 0.9, ey, ez + s * 0.2], rx: s * 0.25, ry: s * 0.22, tint: mulT(socketTint, 0.55) },
      { c: [ex - sd * s * 0.35, ey, ez + s * 0.05], rx: s * 1.55, ry: s * 1.25, tint: mulT(socketTint, 0.62) },
      { c: [ex + sd * s * 0.05, ey, ez], rx: s * 1.35, ry: s * 1.05, tint: mulT(socketTint, 0.42) },
      { c: [ex + sd * s * 0.22, ey, ez - s * 0.02], rx: s * 0.95, ry: s * 0.78, tile: 12, tint: irisTint || 1 },
      { c: [ex + sd * s * 0.40, ey, ez - s * 0.03], rx: s * 0.30, ry: s * 0.26, tile: 12, tint: irisTint || 1 }
    ], 18, { sub: 2, tile: socketTile, up: [0, 1, 0] });
  }

  /* forward-facing recessed eye for cats: socket rim around a glossy dark cornea facing -Z */
  function forwardEye(H, ex, ey, ez, size, socketTile, socketTint, irisTint) {
    var s = size;
    buildOrganicLoft(H, [
      { c: [ex, ey, ez + s * 1.2], rx: s * 0.3, ry: s * 0.25, tint: mulT(socketTint, 0.6) },
      { c: [ex, ey, ez + s * 0.45], rx: s * 1.45, ry: s * 1.15, tint: mulT(socketTint, 0.55) },
      { c: [ex, ey, ez + s * 0.05], rx: s * 1.25, ry: s * 0.95, tint: mulT(socketTint, 0.38) },
      { c: [ex, ey, ez - s * 0.18], rx: s * 0.92, ry: s * 0.74, tile: 12, tint: irisTint || 1 },
      { c: [ex, ey, ez - s * 0.30], rx: s * 0.30, ry: s * 0.26, tile: 12, tint: irisTint || 1 }
    ], 18, { sub: 2, tile: socketTile, up: [0, 1, 0] });
  }


  /* flush feline eye: shallow amber lens lying IN the front of the skull under an angled brow ridge,
     with a dark rim and a vertical slit pupil. Never a protruding sphere.
     faceZ: z of the skull surface at the eye (lens front sits just in front of it). */
  function felineEye(H, ex, ey, faceZ, sd, size, iris) {
    var s = size;
    ellipsoid(H, ex, ey, faceZ - s * 0.02, s * 1.30, s * 1.02, s * 0.16, 20, 8, 10, 0.55);
    ellipsoid(H, ex, ey, faceZ - s * 0.06, s * 1.02, s * 0.80, s * 0.14, 20, 8, 12, iris || [1.55, 1.12, 0.42]);
    ellipsoid(H, ex, ey, faceZ - s * 0.15, s * 0.20, s * 0.66, s * 0.07, 12, 6, 10, 0.25);
    ellipsoid(H, ex - sd * s * 0.30, ey + s * 0.30, faceZ - s * 0.19, s * 0.11, s * 0.10, s * 0.04, 8, 4, 7, 1.6);
    /* v2: no protruding brow ridge. A thin dark upper eyelid rim sits flush over the lens. */
    ellipsoid(H, ex, ey + s * 0.62, faceZ - s * 0.05, s * 1.22, s * 0.20, s * 0.10, 16, 6, 10, 0.42);
  }

  /* ear loft: flattened cupped ear from base to tip. kind controls shape via sections passed in */
  function earLoft(H, secs, tile, seg) {
    buildOrganicLoft(H, secs, seg || 16, { sub: 3, tile: tile, up: [0, 0, 1] });
  }

  /* ---------------- WOOLLY RHINO (faces -Z) ----------------
     bones: 0 body, 1 head, 2 tail, 3..6 legs */
  function buildRhino(R) {
    var out = {};
    var by = R.body[1];
    var bB = [R.bBody, -1, 0], bH = [R.bHead, -1, 0], bM = [R.bBody, R.bHead, 0.5];
    var B = new Bag(); setBone(B, R.bBody);
    var COAT = 0, SKIRT = 1;
    /* ONE continuous rump -> barrel -> high shoulder hump -> thick neck -> low heavy skull -> muzzle */
    var S = [
      /* z, y, rx, ry, bone */
      [1.12, by + 0.02, 0.05, 0.06, bB],
      [1.02, by + 0.04, 0.24, 0.26, bB],
      [0.86, by + 0.06, 0.40, 0.42, bB],
      [0.62, by + 0.07, 0.52, 0.52, bB],
      [0.34, by + 0.06, 0.58, 0.56, bB],
      [0.06, by + 0.08, 0.60, 0.60, bB],
      [-0.20, by + 0.16, 0.60, 0.68, bB],
      [-0.42, by + 0.24, 0.57, 0.74, bB],
      [-0.60, by + 0.22, 0.52, 0.70, bB],
      [-0.76, by + 0.12, 0.46, 0.58, bB],
      [-0.90, by + 0.04, 0.42, 0.50, bM],
      [-1.04, by - 0.02, 0.39, 0.44, bH],
      [-1.20, by - 0.08, 0.36, 0.38, bH],
      [-1.36, by - 0.15, 0.32, 0.32, bH],
      [-1.50, by - 0.22, 0.28, 0.26, bH],
      [-1.62, by - 0.27, 0.24, 0.21, bH],
      [-1.72, by - 0.30, 0.17, 0.15, bH],
      [-1.79, by - 0.315, 0.12, 0.10, bH],
      [-1.84, by - 0.325, 0.055, 0.045, bH],
      [-1.865, by - 0.33, 0.012, 0.010, bH]
    ];
    var secs = S.map(function (s, i) {
      return {
        c: [0, s[1], s[0]], rx: s[2], ry: s[3], bone: s[4], n: i >= 13 ? 2.4 : 2.15,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var side = Math.abs(Math.cos(ang));
          var m = 1;
          /* spine ridge over the back and the hump */
          if (i >= 2 && i <= 9) m += 0.045 * Math.pow(up, 5);
          /* hump crest narrower and taller */
          if (i >= 6 && i <= 8) m += 0.05 * Math.pow(up, 3);
          /* barrel ribcage */
          if (i >= 3 && i <= 6) m += 0.035 * Math.pow(side, 3);
          /* heavy rounded belly */
          m -= 0.03 * dn * dn;
          /* shoulder plates: fold bulges on the flanks behind the front legs */
          if (i >= 5 && i <= 7) m += 0.05 * bump(Math.abs(ang) > Math.PI / 2 ? Math.PI - Math.abs(ang) : Math.abs(ang), 0.05, 0.45) * 0 + 0.045 * Math.pow(side, 6) * (1 - up);
          /* skull: brow ridge above the eyes, flat forehead */
          if (i >= 11 && i <= 13) m += 0.05 * Math.pow(up, 4);
          /* cheek / jaw planes */
          if (i >= 11 && i <= 14) m += 0.04 * Math.pow(side, 4) * (0.6 + 0.4 * dn);
          /* broad square muzzle with a prehensile upper lip */
          if (i >= 15) m += 0.06 * Math.pow(side, 2) * dn;
          return m;
        },
        tint: function (ang) {
          var dn = Math.max(0, -Math.sin(ang));
          var up = Math.max(0, Math.sin(ang));
          var t = 1 - 0.26 * dn * dn + 0.05 * up;
          if (i >= 15) t *= 0.96; /* muzzle stays the coat tone, nostrils carry the dark */
          return t;
        },
        tile: COAT
      };
    });
    buildOrganicLoft(B, secs, 32, { sub: 4, tile: COAT });

    /* v2: coarse matted shaggy locks over the whole torso, hump, neck and flanks,
       plus irregular hanging belly locks (no curtain skirt) */
    rhinoShag(B, by, R, S);

    /* tail: tapered loft with a tuft */
    setBone(B, R.bTail);
    var tl = R.tail;
    buildOrganicLoft(B, [
      { c: [tl[0], tl[1] + 0.04, tl[2] - 0.08], rx: 0.07, ry: 0.07 },
      { c: [tl[0], tl[1] - 0.10, tl[2] + 0.05], rx: 0.05, ry: 0.05 },
      { c: [tl[0], tl[1] - 0.26, tl[2] + 0.09], rx: 0.036, ry: 0.036 },
      { c: [tl[0], tl[1] - 0.40, tl[2] + 0.10], rx: 0.05, ry: 0.045, tint: 0.85 },
      { c: [tl[0], tl[1] - 0.54, tl[2] + 0.09], rx: 0.03, ry: 0.026, tint: 0.8 },
      { c: [tl[0], tl[1] - 0.64, tl[2] + 0.07], rx: 0.006, ry: 0.006, tint: 0.75 }
    ], 14, { sub: 3, tile: SKIRT });
    setBone(B, R.bBody);
    out.body = B;

    /* head details on the head bone: horns, ears, eyes */
    var H = new Bag(); setBone(H, R.bHead);
    var hy = R.head[1], hz = R.head[2];
    /* anterior horn: long sweeping blade rising from the nasal boss, curving back toward the tip */
    var front = [
      [0, hy - 0.10, hz - 0.62, 0.150, 0.135],
      [0, hy + 0.04, hz - 0.68, 0.140, 0.118],
      [0, hy + 0.20, hz - 0.72, 0.124, 0.096],
      [0, hy + 0.36, hz - 0.72, 0.104, 0.074],
      [0, hy + 0.52, hz - 0.68, 0.082, 0.054],
      [0, hy + 0.66, hz - 0.61, 0.058, 0.036],
      [0, hy + 0.78, hz - 0.52, 0.034, 0.020],
      [0, hy + 0.86, hz - 0.44, 0.012, 0.007],
      [0, hy + 0.89, hz - 0.41, 0.002, 0.002]
    ];
    var fp = smoothPts(front, 3);
    buildOrganicLoft(H, fp.map(function (p, k) {
      var f = k / (fp.length - 1);
      var tn = 0.72 + 0.34 * smooth(0.5, 1.0, f);
      return { c: [p[0], p[1], p[2]], rx: Math.max(0.0015, p[3] * 0.72), ry: Math.max(0.0015, p[4] * 1.05), n: 2.6,
        tint: function (ang) {
          var ridge = 0.84 + 0.16 * Math.pow(0.5 + 0.5 * Math.cos(f * 62), 2);
          var front2 = Math.max(0, -Math.sin(ang));
          return [tn * ridge * (1 - 0.10 * front2), tn * ridge * 0.97 * (1 - 0.10 * front2), tn * ridge * 0.90 * (1 - 0.08 * front2)];
        } };
    }), 22, { sub: 1, tile: 2 });
    /* posterior horn: shorter, stouter, on the frontal boss */
    var rear = [
      [0, hy + 0.16, hz - 0.30, 0.105, 0.10],
      [0, hy + 0.30, hz - 0.33, 0.088, 0.082],
      [0, hy + 0.43, hz - 0.35, 0.066, 0.060],
      [0, hy + 0.54, hz - 0.35, 0.042, 0.038],
      [0, hy + 0.62, hz - 0.33, 0.018, 0.016],
      [0, hy + 0.65, hz - 0.32, 0.002, 0.002]
    ];
    var rp = smoothPts(rear, 3);
    buildOrganicLoft(H, rp.map(function (p, k) {
      var f = k / (rp.length - 1);
      var tn = 0.70 + 0.28 * smooth(0.55, 1.0, f);
      var ring = 0.86 + 0.14 * Math.pow(0.5 + 0.5 * Math.cos(f * 46), 2);
      return { c: [p[0], p[1], p[2]], rx: Math.max(0.0015, p[3]), ry: Math.max(0.0015, p[4]), tint: [tn * ring, tn * ring * 0.93, tn * ring * 0.82] };
    }), 20, { sub: 1, tile: 2 });

    for (var sd = -1; sd <= 1; sd += 2) {
      /* small cupped furry ears high on the skull, tilted outward */
      var ex0 = sd * 0.27, ey0 = hy + 0.30, ez0 = hz + 0.02;
      var es = [];
      for (var q = 0; q <= 6; q++) {
        var t = q / 6;
        var prof = Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82));
        es.push({
          c: [ex0 + sd * (0.07 * t + 0.06 * t * t), ey0 + 0.34 * t, ez0 + 0.07 * t],
          rx: 0.040 + 0.030 * prof, ry: 0.050 + 0.090 * prof,
          n: 2.2,
          mod: function (ang) { return Math.cos(ang) * sd > 0 ? 0.62 : 1.0; },
          tint: function (ang) { return Math.cos(ang) * sd > 0 ? 0.55 : 1.08; }
        });
      }
      es[6].rx = 0.014; es[6].ry = 0.016;
      earLoft(H, es, COAT, 16);
      /* recessed eye on the side of the skull */
      recessedEye(H, sd * 0.392, hy + 0.06, hz - 0.27, sd, 0.048, COAT, 0.42, [0.16, 0.11, 0.08]);
      /* clean brow ridge above the recessed eye */
      buildOrganicLoft(H, [
        { c: [sd * 0.22, hy + 0.17, hz - 0.30], rx: 0.030, ry: 0.026, tint: 0.9 },
        { c: [sd * 0.32, hy + 0.155, hz - 0.29], rx: 0.050, ry: 0.036, tint: 0.86 },
        { c: [sd * 0.40, hy + 0.125, hz - 0.24], rx: 0.042, ry: 0.030, tint: 0.82 },
        { c: [sd * 0.43, hy + 0.09, hz - 0.17], rx: 0.016, ry: 0.014, tint: 0.8 }
      ], 12, { sub: 2, tile: 0 });
    }
    /* nostrils: dark slits on the sides of the muzzle */
    for (var ns = -1; ns <= 1; ns += 2) {
      buildOrganicLoft(H, [
        { c: [ns * 0.17, hy - 0.26, hz - 0.70], rx: 0.012, ry: 0.010 },
        { c: [ns * 0.205, hy - 0.27, hz - 0.71], rx: 0.030, ry: 0.020, tint: 0.5 },
        { c: [ns * 0.215, hy - 0.272, hz - 0.71], rx: 0.012, ry: 0.008, tint: 0.3 }
      ], 12, { sub: 2, tile: 13 });
    }
    out.head = H;
    out.legs = buildRhinoLegs(R);
    return out;
  }

  /* matted fur tuft lying along the coat: starts on the surface, sweeps back and slightly out, then droops a little */
  function tuft(B, x, y, z, nx, ny, nz, len, w, tint) {
    var ox = nx * w * 0.9, oy = ny * w * 0.9, oz = nz * w * 0.9;
    tube(B, [
      [x - nx * 0.01, y - ny * 0.01, z - nz * 0.01, w * 0.7, w * 0.45],
      [x + ox * 0.6, y + oy * 0.6 - len * 0.10, z + len * 0.38, w, w * 0.55],
      [x + ox, y + oy - len * 0.34, z + len * 0.74, w * 0.72, w * 0.40],
      [x + ox * 0.8, y + oy * 0.6 - len * 0.70, z + len, w * 0.16, w * 0.10]
    ], 6, 0, tint, true);
  }

  function rhinoShag(B, by, R, S) {
    setBone(B, R.bBody);
    function station(z) {
      for (var i = 0; i < S.length - 1; i++) {
        var z0 = S[i][0], z1 = S[i + 1][0];
        if ((z <= z0 && z >= z1) || i === S.length - 2) {
          var f = clamp01((z0 - z) / ((z0 - z1) || 1));
          return { y: S[i][1] + (S[i + 1][1] - S[i][1]) * f, rx: S[i][2] + (S[i + 1][2] - S[i][2]) * f, ry: S[i][3] + (S[i + 1][3] - S[i][3]) * f };
        }
      }
    }
    /* irregular matted tufts over the whole torso, shoulder hump, neck and flanks */
    for (var zi = 0; zi < 46; zi++) {
      var z = 1.02 - zi * (2.05 / 45);
      var st = station(z);
      if (!st) continue;
      var around = 26;
      for (var ai = 0; ai < around; ai++) {
        var ang = (ai + 0.5 * (zi % 2) + 0.35 * hash(zi, ai, 70)) / around * Math.PI * 2;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        /* leave the very bottom to the belly locks */
        if (sa < -0.55) continue;
        var neck = z < -0.85 ? 0.92 : 1.0;
        var x = ca * st.rx * 1.10 * neck;
        var y = st.y + sa * st.ry * 1.09;
        var nx = ca / st.rx, ny = sa / st.ry, nz = 0;
        var nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= nl; ny /= nl;
        var len = 0.16 + 0.12 * hash(zi, ai, 71);
        var w = 0.030 + 0.020 * hash(ai, zi, 72);
        tuft(B, x, y, z + (hash(zi, ai, 73) - 0.5) * 0.03, nx, ny, nz, len, w, 0.74 + 0.30 * hash(zi, ai, 75));
      }
    }
    /* shoulder hump and neck: extra coarse tufts so the front half is shaggy too */
    for (var sz = 0; sz < 22; sz++) {
      var z4 = -0.15 - sz * (1.05 / 21);
      var st4 = station(z4);
      for (var si = 0; si < 18; si++) {
        var ang4 = Math.PI * 0.05 + (si + 0.5 * (sz % 2)) / 18 * Math.PI * 0.90;
        var ca4 = Math.cos(ang4), sa4 = Math.sin(ang4);
        var x4 = ca4 * st4.rx * 1.16;
        var y4 = st4.y + sa4 * st4.ry * 1.14;
        var nx4 = ca4, ny4 = sa4;
        tuft(B, x4, y4, z4, nx4, ny4, 0, 0.18 + 0.10 * hash(sz, si, 90), 0.034 + 0.016 * hash(si, sz, 91), 0.70 + 0.28 * hash(sz, si, 92));
      }
    }
    /* irregular shaggy belly locks, uneven lengths, hanging */
    for (var bz = 0; bz < 24; bz++) {
      var z2 = 0.88 - bz * (1.45 / 23) + (hash(bz, 1, 84) - 0.5) * 0.03;
      var st2 = station(z2);
      for (var bi = 0; bi < 8; bi++) {
        var u = (bi - 3.5) / 3.5;
        var x2 = u * st2.rx * 0.80 + (hash(bz, bi, 76) - 0.5) * 0.06;
        var y2 = st2.y - st2.ry * Math.sqrt(Math.max(0.05, 1 - u * u * 0.64)) + 0.03;
        var len2 = 0.12 + 0.22 * hash(bz, bi, 77);
        if (y2 - len2 < 0.08) len2 = Math.max(0.05, y2 - 0.08);
        lock(B, x2, y2, z2, len2, 0.028 + 0.022 * hash(bi, bz, 79), (hash(bz, bi, 80) - 0.5) * 0.06, 0.04 * hash(bi, bz, 85), 0, 0.62 + 0.26 * hash(bz, bi, 81));
      }
    }
  }

  function buildRhinoLegs(R) {
    var B = new Bag();
    for (var i = 0; i < 4; i++) {
      var L = R.legs[i];
      var x = L.p[0], z = L.p[2], top = L.p[1];
      var rear = L.rear;
      setBone(B, L.bHip);
      var sx = x < 0 ? -1 : 1;
      var P = [
        [x - sx * 0.02, top + 0.40, z + (rear ? 0.04 : -0.02), 0.19, 0.28],
        [x, top + 0.18, z + (rear ? 0.03 : 0), 0.215, 0.27],
        [x, top - 0.02, z, 0.20, 0.23],
        [x, top - 0.22, z + (rear ? 0.05 : -0.02), 0.175, 0.19],
        [x, top * 0.46, z + (rear ? 0.06 : 0.0), 0.158, 0.165],
        [x, 0.24, z + (rear ? 0.03 : 0.0), 0.150, 0.156],
        [x, 0.13, z - 0.005, 0.160, 0.172],
        [x, 0.06, z - 0.02, 0.176, 0.196],
        [x, 0.015, z - 0.02, 0.172, 0.19],
        [x, 0.0, z - 0.02, 0.13, 0.15]
      ];
      buildOrganicLoft(B, P.map(function (p, k) {
        return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4], n: k >= 7 ? 2.6 : 2.1,
          tint: function (ang) { var inner = Math.max(0, -Math.cos(ang) * sx); return (0.92 - 0.14 * inner) * (k >= 6 ? 0.92 : 1); } };
      }), 26, { sub: 3, tile: 0, up: [0, 0, -1] });
      /* three broad toes on the front of the foot */
      for (var tn = -1; tn <= 1; tn++) {
        buildOrganicLoft(B, [
          { c: [x + tn * 0.09, 0.10, z - 0.15], rx: 0.050, ry: 0.060 },
          { c: [x + tn * 0.098, 0.055, z - 0.205], rx: 0.048, ry: 0.046, tint: 0.9 },
          { c: [x + tn * 0.10, 0.022, z - 0.225], rx: 0.036, ry: 0.022, tint: 0.8 },
          { c: [x + tn * 0.10, 0.012, z - 0.232], rx: 0.012, ry: 0.008, tint: 0.75 }
        ], 12, { sub: 2, tile: 11 });
      }
      /* shaggy fringe on the upper leg */
      for (var fl = 0; fl < 12; fl++) {
        var fa = (fl / 12) * Math.PI * 2;
        var fx = Math.cos(fa), fz = Math.sin(fa);
        var ll = 0.22 + 0.10 * hash(fl, i, 9);
        lock(B, x + fx * 0.19, top - 0.02, z + fz * 0.21, ll, 0.036, fx * 0.04, fz * 0.04, 0, 0.86 + 0.1 * hash(fl, i, 4));
      }
    }
    setBone(B, 0);
    return B;
  }

  /* ---------------- HIGHLAND AUROCHS (faces -Z) ---------------- */
  function buildAurochs(R) {
    var out = {};
    var by = R.body[1];
    var bB = [R.bBody, -1, 0], bH = [R.bHead, -1, 0], bM = [R.bBody, R.bHead, 0.5];
    var B = new Bag(); setBone(B, R.bBody);
    var COAT = 3;
    /* ONE continuous rump -> barrel -> high shoulder crest -> deep neck -> broad bull head -> blunt muzzle */
    var S = [
      /* z, y, rx, ry, bone */
      [1.10, by + 0.02, 0.05, 0.06, bB],
      [1.00, by + 0.04, 0.24, 0.28, bB],
      [0.84, by + 0.05, 0.40, 0.44, bB],
      [0.60, by + 0.04, 0.50, 0.52, bB],
      [0.32, by + 0.04, 0.54, 0.54, bB],
      [0.04, by + 0.08, 0.56, 0.60, bB],
      [-0.22, by + 0.18, 0.56, 0.70, bB],
      [-0.42, by + 0.26, 0.54, 0.76, bB],
      [-0.60, by + 0.22, 0.50, 0.70, bB],
      [-0.76, by + 0.10, 0.44, 0.58, bM],
      [-0.90, by + 0.06, 0.38, 0.48, bH],
      [-1.04, by + 0.06, 0.35, 0.42, bH],
      [-1.18, by + 0.02, 0.33, 0.36, bH],
      [-1.32, by - 0.04, 0.30, 0.30, bH],
      [-1.44, by - 0.09, 0.27, 0.25, bH],
      [-1.54, by - 0.12, 0.22, 0.20, bH],
      [-1.62, by - 0.135, 0.18, 0.16, bH],
      [-1.68, by - 0.145, 0.12, 0.105, bH],
      [-1.72, by - 0.15, 0.045, 0.040, bH]
    ];
    var secs = S.map(function (s, i) {
      return {
        c: [0, s[1], s[0]], rx: s[2], ry: s[3], bone: s[4], n: i >= 13 ? 2.5 : 2.2,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var side = Math.abs(Math.cos(ang));
          var m = 1;
          /* sharp dorsal crest over the shoulders */
          if (i >= 4 && i <= 8) m += 0.07 * Math.pow(up, 6);
          if (i >= 2 && i <= 3) m += 0.03 * Math.pow(up, 6);
          /* deep chest / brisket hanging below the neck */
          if (i >= 7 && i <= 10) m += 0.10 * Math.pow(dn, 3);
          /* ribcage */
          if (i >= 3 && i <= 6) m += 0.03 * Math.pow(side, 3);
          /* broad flat forehead between the horns */
          if (i >= 10 && i <= 12) { m += 0.05 * Math.pow(side, 2) * up; m += 0.04 * Math.pow(up, 2); }
          /* heavy jaw */
          if (i >= 11 && i <= 13) m += 0.06 * Math.pow(side, 3) * dn;
          /* broad muzzle */
          if (i >= 14) m += 0.08 * Math.pow(side, 2);
          return m;
        },
        tint: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var t = 1 - 0.18 * dn * dn;
          /* subtle dark-umber hair texture: short broken streaks along the barrel */
          var hair = Math.sin(ang * 38 + Math.sin(s[0] * 27) * 1.7) * Math.sin(ang * 9.0 + s[0] * 7.0);
          t *= 1 + 0.12 * hair;
          var hair2 = Math.sin(ang * 61 + s[0] * 43.0);
          t *= 1 + 0.08 * hair2;
          t *= 0.86;
          /* faint pale dorsal eel-stripe along the spine */
          if (i >= 1 && i <= 8) {
            var st = Math.pow(up, 10);
            t = [t * (1 + 2.1 * st), t * (1 + 1.75 * st), t * (1 + 1.25 * st)];
          }
          /* warm muzzle ring */
          if (i >= 14) {
            var ring = 1.0;
            t = typeof t === 'number' ? [t * 1.55 * ring, t * 1.30 * ring, t * 1.05 * ring] : t;
          } else if (i === 13) {
            t = typeof t === 'number' ? [t * 1.2, t * 1.1, t * 1.0] : t;
          }
          return t;
        }
      };
    });
    buildOrganicLoft(B, secs, 32, { sub: 4, tile: COAT });

    /* dewlap: hanging fold of skin under the throat, continuous loft */
    buildOrganicLoft(B, [
      { c: [0, by - 0.30, -0.50], rx: 0.06, ry: 0.10, bone: bB },
      { c: [0, by - 0.46, -0.62], rx: 0.055, ry: 0.20, bone: bM },
      { c: [0, by - 0.50, -0.78], rx: 0.05, ry: 0.22, bone: bH },
      { c: [0, by - 0.44, -0.94], rx: 0.045, ry: 0.16, bone: bH },
      { c: [0, by - 0.34, -1.04], rx: 0.03, ry: 0.08, bone: bH }
    ], 18, { sub: 3, tile: COAT, tint: 0.9 });

    /* tail with dark switch */
    setBone(B, R.bTail);
    var tl = R.tail;
    buildOrganicLoft(B, [
      { c: [tl[0], tl[1] + 0.02, tl[2] - 0.06], rx: 0.055, ry: 0.055 },
      { c: [tl[0], tl[1] - 0.20, tl[2] + 0.04], rx: 0.038, ry: 0.038 },
      { c: [tl[0], tl[1] - 0.42, tl[2] + 0.07], rx: 0.028, ry: 0.028 },
      { c: [tl[0], tl[1] - 0.58, tl[2] + 0.08], rx: 0.05, ry: 0.045, tile: 10, tint: 1.0 },
      { c: [tl[0], tl[1] - 0.74, tl[2] + 0.07], rx: 0.034, ry: 0.03, tile: 10 },
      { c: [tl[0], tl[1] - 0.86, tl[2] + 0.05], rx: 0.006, ry: 0.006, tile: 10 }
    ], 14, { sub: 3, tile: COAT });
    setBone(B, R.bBody);
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hy = R.head[1], hz = R.head[2];
    for (var sd = -1; sd <= 1; sd += 2) {
      /* lyre horn: thick ridged base sweeping outward, then forward, then up to a dark tip */
      var hp = [
        [sd * 0.14, hy + 0.20, hz - 0.10, 0.105],
        [sd * 0.32, hy + 0.16, hz - 0.18, 0.090],
        [sd * 0.50, hy + 0.14, hz - 0.32, 0.074],
        [sd * 0.64, hy + 0.16, hz - 0.50, 0.060],
        [sd * 0.70, hy + 0.26, hz - 0.68, 0.048],
        [sd * 0.66, hy + 0.42, hz - 0.84, 0.036],
        [sd * 0.56, hy + 0.60, hz - 0.94, 0.024],
        [sd * 0.46, hy + 0.78, hz - 0.96, 0.012],
        [sd * 0.40, hy + 0.90, hz - 0.92, 0.002]
      ];
      var hs = smoothPts(hp, 3);
      buildOrganicLoft(H, hs.map(function (p, k) {
        var f = k / (hs.length - 1);
        var dark = smooth(0.78, 1.0, f);
        var base = 1 - 0.25 * (1 - smooth(0, 0.2, f));
        var tn = base * (1 - 0.82 * dark);
        return { c: [p[0], p[1], p[2]], rx: Math.max(0.0015, p[3]), ry: Math.max(0.0015, p[3] * 0.96),
          mod: function (ang, t) { return 1 + 0.018 * Math.cos(t * 60) * (1 - f); },
          tint: [tn * 1.0, tn * 0.96, tn * 0.86] };
      }), 20, { sub: 1, tile: 5 });
      /* ears: broad bovine ears pointing sideways and slightly down, behind the horns */
      var es = [];
      for (var q = 0; q <= 6; q++) {
        var t = q / 6;
        var prof = Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85));
        es.push({
          c: [sd * (0.30 + 0.26 * t), hy + 0.16 - 0.06 * t, hz - 0.06 + 0.06 * t],
          rx: 0.025 + 0.012 * prof, ry: 0.04 + 0.055 * prof,
          tint: function (ang) { return Math.sin(ang) > 0.2 ? 1.15 : 0.9; }
        });
      }
      es[6].rx = 0.008; es[6].ry = 0.012;
      buildOrganicLoft(H, es, 14, { sub: 2, tile: COAT, up: [0, 0, 1] });
      /* recessed dark eye under heavy brow */
      recessedEye(H, sd * 0.400, hy + 0.07, hz - 0.30, sd, 0.050, COAT, 0.5, [0.12, 0.08, 0.06]);
      /* heavy brow ridge above the eye, just below the horn base */
      buildOrganicLoft(H, [
        { c: [sd * 0.16, hy + 0.27, hz - 0.16], rx: 0.030, ry: 0.026, tint: 0.85 },
        { c: [sd * 0.27, hy + 0.255, hz - 0.17], rx: 0.046, ry: 0.034, tint: 0.8 },
        { c: [sd * 0.36, hy + 0.225, hz - 0.13], rx: 0.040, ry: 0.030, tint: 0.78 },
        { c: [sd * 0.40, hy + 0.19, hz - 0.07], rx: 0.016, ry: 0.014, tint: 0.75 }
      ], 12, { sub: 2, tile: COAT });
      /* subtle dark crescent nostril on the broad muzzle pad */
      buildOrganicLoft(H, [
        { c: [sd * 0.085, hy - 0.255, hz - 0.898], rx: 0.012, ry: 0.020, tint: 0.22 },
        { c: [sd * 0.125, hy - 0.298, hz - 0.902], rx: 0.020, ry: 0.040, tint: 0.08 },
        { c: [sd * 0.090, hy - 0.340, hz - 0.898], rx: 0.012, ry: 0.018, tint: 0.08 }
      ], 12, { sub: 2, tile: 10 });
    }
    /* shaggy brow tuft between the horns */
    for (var bt = -4; bt <= 4; bt++) {
      for (var br = 0; br < 2; br++) {
        lock(H, bt * 0.042, hy + 0.34 - br * 0.05, hz - 0.16 + br * 0.05, 0.16 + 0.06 * hash(bt, br, 3), 0.040, bt * 0.012, -0.05 - 0.02 * br, 15, 0.72 + 0.2 * hash(bt, br, 5));
      }
    }
    /* v2: broad, flat, square dark bovine muzzle pad (not a round button) */
    buildOrganicLoft(H, [
      { c: [0, hy - 0.27, hz - 0.60], rx: 0.20, ry: 0.125, n: 3.4, tint: 0.46 },
      { c: [0, hy - 0.285, hz - 0.72], rx: 0.245, ry: 0.140, n: 3.8, tint: 0.40 },
      { c: [0, hy - 0.295, hz - 0.82], rx: 0.250, ry: 0.138, n: 4.0, tint: 0.36 },
      { c: [0, hy - 0.298, hz - 0.875], rx: 0.232, ry: 0.128, n: 4.0, tint: 0.32 },
      { c: [0, hy - 0.298, hz - 0.892], rx: 0.200, ry: 0.112, n: 3.8, tint: 0.30 }
    ], 28, { sub: 2, tile: 13, capTint1: 0.30, capTint0: 0.42 });
    /* flat front plate of the rhinarium */
    ellipsoid(H, 0, hy - 0.298, hz - 0.888, 0.205, 0.112, 0.012, 26, 10, 13, 0.32, null);
    /* clean closed lower lip under the muzzle pad */
    buildOrganicLoft(H, [
      { c: [0, hy - 0.315, hz - 0.60], rx: 0.110, ry: 0.028, tint: 0.78 },
      { c: [0, hy - 0.330, hz - 0.71], rx: 0.130, ry: 0.030, tint: 0.70 },
      { c: [0, hy - 0.325, hz - 0.80], rx: 0.095, ry: 0.024, tint: 0.68 },
      { c: [0, hy - 0.318, hz - 0.835], rx: 0.028, ry: 0.012, tint: 0.66 }
    ], 16, { sub: 2, tile: 13 });
    out.head = H;
    out.legs = buildAurochsLegs(R);
    return out;
  }

  function buildAurochsLegs(R) {
    var B = new Bag();
    for (var i = 0; i < 4; i++) {
      var L = R.legs[i];
      var x = L.p[0], z = L.p[2], top = L.p[1];
      var rear = L.rear;
      setBone(B, L.bHip);
      var sx = x < 0 ? -1 : 1;
      var P = rear ? [
        [x, top + 0.34, z + 0.02, 0.15, 0.26],
        [x, top + 0.12, z + 0.06, 0.16, 0.24],
        [x, top - 0.10, z + 0.08, 0.13, 0.17],
        [x, top - 0.30, z + 0.02, 0.10, 0.12],
        [x, top * 0.42, z - 0.04, 0.085, 0.095],
        [x, 0.22, z + 0.0, 0.078, 0.085],
        [x, 0.12, z - 0.01, 0.082, 0.09],
        [x, 0.07, z - 0.03, 0.092, 0.11],
        [x, 0.022, z - 0.03, 0.07, 0.08]
      ] : [
        [x, top + 0.34, z, 0.15, 0.24],
        [x, top + 0.12, z, 0.165, 0.22],
        [x, top - 0.10, z - 0.01, 0.135, 0.16],
        [x, top - 0.30, z, 0.105, 0.115],
        [x, top * 0.42, z, 0.088, 0.095],
        [x, 0.22, z, 0.080, 0.086],
        [x, 0.12, z - 0.01, 0.084, 0.092],
        [x, 0.07, z - 0.03, 0.094, 0.11],
        [x, 0.022, z - 0.03, 0.07, 0.08]
      ];
      buildOrganicLoft(B, P.map(function (p, k) {
        return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4], n: 2.2,
          tint: function (ang) { var inner = Math.max(0, -Math.cos(ang) * sx); return (1 - 0.16 * inner) * (k >= 6 ? 0.9 : 1); } };
      }), 24, { sub: 3, tile: 3, up: [0, 0, -1] });
      /* split cloven hoof: two toes, dark, resting on the ground */
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        buildOrganicLoft(B, [
          { c: [x + s2 * 0.040, 0.11, z - 0.02], rx: 0.046, ry: 0.060 },
          { c: [x + s2 * 0.044, 0.05, z - 0.06], rx: 0.046, ry: 0.075, tint: 0.95 },
          { c: [x + s2 * 0.044, 0.012, z - 0.075], rx: 0.040, ry: 0.070, tint: 0.9 },
          { c: [x + s2 * 0.044, 0.020, z - 0.075], rx: 0.030, ry: 0.055, tint: 0.85 }
        ], 14, { sub: 2, tile: 11, up: [0, 0, -1] });
      }
    }
    setBone(B, 0);
    return B;
  }

  /* ---------------- EURASIAN LYNX (faces -Z) ---------------- */
  function lynxSpot(x, y, z) {
    /* crisp dark-brown rosettes: jittered lattice in (z, arc) space, hard edges */
    var best = 0;
    var gz = z / 0.11, gy = y / 0.10;
    var iz = Math.floor(gz), iy = Math.floor(gy);
    for (var dz = -1; dz <= 1; dz++) for (var dy = -1; dy <= 1; dy++) {
      var cz = iz + dz, cy = iy + dy;
      var pz = cz + 0.2 + 0.6 * hash(cz, cy, 61), py = cy + 0.2 + 0.6 * hash(cz, cy, 62);
      var d = Math.sqrt(Math.pow((gz - pz) * 1.0, 2) + Math.pow((gy - py) * 1.1, 2));
      var rr = 0.26 + 0.08 * hash(cz, cy, 63);
      var v = 1 - smooth(rr * 0.70, rr * 0.80, d);
      if (v > best) best = v;
    }
    return best;
  }
  function buildLynx(R) {
    var out = {};
    var by = R.body[1];
    var bB = [R.bBody, -1, 0], bH = [R.bHead, -1, 0], bM = [R.bBody, R.bHead, 0.5];
    var B = new Bag(); setBone(B, R.bBody);
    /* ONE continuous rump -> athletic torso -> high shoulders -> arched neck -> feline skull -> short muzzle */
    var S = [
      /* z, y, rx, ry, bone */
      [0.62, by + 0.06, 0.04, 0.05, bB],
      [0.54, by + 0.07, 0.14, 0.16, bB],
      [0.42, by + 0.06, 0.21, 0.23, bB],
      [0.26, by + 0.04, 0.22, 0.23, bB],
      [0.08, by + 0.02, 0.20, 0.21, bB],
      [-0.10, by + 0.03, 0.20, 0.22, bB],
      [-0.26, by + 0.06, 0.20, 0.24, bB],
      [-0.38, by + 0.10, 0.18, 0.22, bB],
      [-0.48, by + 0.15, 0.15, 0.18, bM],
      [-0.56, by + 0.19, 0.15, 0.16, bH],
      [-0.64, by + 0.20, 0.165, 0.155, bH],
      [-0.71, by + 0.19, 0.168, 0.156, bH],
      [-0.755, by + 0.168, 0.142, 0.128, bH],
      [-0.79, by + 0.152, 0.122, 0.104, bH],
      [-0.815, by + 0.144, 0.100, 0.082, bH],
      [-0.832, by + 0.140, 0.062, 0.050, bH],
      [-0.842, by + 0.138, 0.014, 0.012, bH]
    ];
    var secs = S.map(function (s, i) {
      return {
        c: [0, s[1], s[0]], rx: s[2], ry: s[3], bone: s[4], n: 2.1,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var side = Math.abs(Math.cos(ang));
          var m = 1;
          if (i >= 2 && i <= 7) m += 0.03 * Math.pow(up, 6);
          /* tucked belly */
          if (i >= 3 && i <= 5) m -= 0.04 * dn;
          /* flared cheek ruffs: side-down flare on the skull */
          if (i >= 10 && i <= 12) {
            var low = Math.max(0, -Math.sin(ang) + 0.55);
            m += 0.42 * Math.pow(side, 1.6) * Math.min(1, low) * (i === 11 ? 1 : 0.75);
          }
          /* brow */
          if (i >= 10 && i <= 11) m += 0.04 * Math.pow(up, 4);
          return m;
        },
        tint: function (ang, t, cz) {
          var dn = Math.max(0, -Math.sin(ang));
          var up = Math.max(0, Math.sin(ang));
          var pale = smooth(0.25, 0.85, dn);
          var base = [1, 1, 1];
          base = [1 + 0.22 * pale, 1 + 0.30 * pale, 1 + 0.42 * pale];
          var z = cz == null ? s[0] : cz;
          var yy = Math.sin(ang);
          /* fine directional hair strokes in vertex colour so the coat never reads airbrushed */
          var hair = Math.sin(ang * 46 + Math.sin(z * 31) * 1.3) * 0.5 + Math.sin(ang * 23 - z * 57) * 0.5;
          base = [base[0] * (1 + 0.07 * hair), base[1] * (1 + 0.07 * hair), base[2] * (1 + 0.07 * hair)];
          if (z < 0.50 && z > -0.50 && pale < 0.6) {
            var sp = lynxSpot(Math.cos(ang) * 0.55, yy * 0.42, z);
            var k = 1 - 0.94 * sp * (1 - pale);
            base = [base[0] * k, base[1] * k * 0.72, base[2] * k * 0.48];
            if (sp < 0.5) base = [base[0], base[1], base[2]];
          }
          if (i >= 11 && i <= 12 && side0(ang) > 0.5 && dn < 0.6) {
            /* ruff tips darker toward the edges */
          }
          return base;
        }
      };
    });
    buildOrganicLoft(B, secs, 32, { sub: 4, tile: 6 });

    /* short bobtail with black tip */
    setBone(B, R.bTail);
    var tl = R.tail;
    buildOrganicLoft(B, [
      { c: [tl[0], tl[1] + 0.02, tl[2] - 0.06], rx: 0.055, ry: 0.055, tile: 6 },
      { c: [tl[0], tl[1] + 0.05, tl[2] + 0.04], rx: 0.058, ry: 0.058, tile: 6 },
      { c: [tl[0], tl[1] + 0.06, tl[2] + 0.12], rx: 0.056, ry: 0.056, tile: 6, tint: 0.9 },
      { c: [tl[0], tl[1] + 0.05, tl[2] + 0.18], rx: 0.050, ry: 0.050, tile: 10 },
      { c: [tl[0], tl[1] + 0.04, tl[2] + 0.22], rx: 0.030, ry: 0.030, tile: 10 },
      { c: [tl[0], tl[1] + 0.035, tl[2] + 0.24], rx: 0.006, ry: 0.006, tile: 10 }
    ], 16, { sub: 3, tile: 6 });
    setBone(B, R.bBody);
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hy = R.head[1], hz = R.head[2];
    for (var sd = -1; sd <= 1; sd += 2) {
      /* pointed triangular ear with dark apical tuft */
      var es = [];
      var ear = [
        [0.00, 0.000, 0.060, 0.040],
        [0.02, 0.050, 0.058, 0.034],
        [0.035, 0.100, 0.046, 0.026],
        [0.05, 0.145, 0.030, 0.018],
        [0.06, 0.175, 0.016, 0.010],
        [0.066, 0.195, 0.006, 0.004],
        [0.075, 0.27, 0.004, 0.003],
        [0.082, 0.32, 0.0012, 0.001]
      ];
      for (var q = 0; q < ear.length; q++) {
        var e = ear[q];
        es.push({ c: [sd * (0.095 + e[0]), hy + 0.12 + e[1], hz - 0.02 - 0.01 * q / 7], rx: e[3], ry: e[2], n: 2.4,
          tint: q >= 5 ? [0.22, 0.20, 0.19] : (q >= 4 ? 0.7 : 1.0) });
      }
      buildOrganicLoft(H, es, 14, { sub: 2, tile: 6, up: [0, 0, 1] });
      /* recessed amber eye */
      felineEye(H, sd * 0.072, hy + 0.080, hz - 0.356, sd, 0.036, [1.55, 1.12, 0.42]);
      /* whisker pads */
      buildOrganicLoft(H, [
        { c: [sd * 0.018, hy - 0.012, hz - 0.255], rx: 0.024, ry: 0.022 },
        { c: [sd * 0.046, hy - 0.026, hz - 0.300], rx: 0.050, ry: 0.036, tint: 1.28 },
        { c: [sd * 0.050, hy - 0.030, hz - 0.338], rx: 0.034, ry: 0.026, tint: 1.22 },
        { c: [sd * 0.040, hy - 0.032, hz - 0.356], rx: 0.012, ry: 0.010, tint: 1.15 }
      ], 14, { sub: 2, tile: 7 });
      /* flared triangular cheek ruff framing the lower jaw */
      buildOrganicLoft(H, [
        { c: [sd * 0.10, hy + 0.02, hz - 0.20], rx: 0.030, ry: 0.055, tint: 1.05 },
        { c: [sd * 0.175, hy - 0.02, hz - 0.215], rx: 0.028, ry: 0.085, tint: 1.12 },
        { c: [sd * 0.225, hy - 0.075, hz - 0.20], rx: 0.016, ry: 0.070, tint: 0.95 },
        { c: [sd * 0.255, hy - 0.125, hz - 0.175], rx: 0.004, ry: 0.018, tint: 0.72 }
      ], 12, { sub: 2, tile: 7, up: [0, 1, 0] });
      /* whiskers */
      for (var wh = 0; wh < 3; wh++) {
        buildOrganicLoft(H, [
          { c: [sd * 0.05, hy - 0.015 + wh * 0.012, hz - 0.33], rx: 0.0022, ry: 0.0022 },
          { c: [sd * 0.13, hy - 0.02 + wh * 0.018, hz - 0.35], rx: 0.0016, ry: 0.0016 },
          { c: [sd * 0.21, hy - 0.03 + wh * 0.026, hz - 0.36], rx: 0.0006, ry: 0.0006 }
        ], 5, { sub: 1, tile: 7, tint: 1.1 });
      }
    }
    /* pale muzzle pad closing the nose end */
    buildOrganicLoft(H, [
      { c: [0, hy + 0.004, hz - 0.250], rx: 0.062, ry: 0.046, tint: 1.15 },
      { c: [0, hy - 0.004, hz - 0.305], rx: 0.074, ry: 0.050, tint: 1.22 },
      { c: [0, hy - 0.010, hz - 0.345], rx: 0.052, ry: 0.036, tint: 1.16 },
      { c: [0, hy - 0.014, hz - 0.362], rx: 0.018, ry: 0.014, tint: 1.05 }
    ], 16, { sub: 2, tile: 7 });
    /* lower jaw / chin under the muzzle */
    buildOrganicLoft(H, [
      { c: [0, hy - 0.055, hz - 0.235], rx: 0.050, ry: 0.028, tint: 1.1 },
      { c: [0, hy - 0.062, hz - 0.300], rx: 0.056, ry: 0.030, tint: 1.18 },
      { c: [0, hy - 0.064, hz - 0.342], rx: 0.034, ry: 0.020, tint: 1.12 },
      { c: [0, hy - 0.062, hz - 0.356], rx: 0.010, ry: 0.008, tint: 1.05 }
    ], 14, { sub: 2, tile: 7 });
    /* crisp triangular cat nose */
    buildOrganicLoft(H, [
      { c: [0, hy + 0.010, hz - 0.338], rx: 0.010, ry: 0.008 },
      { c: [0, hy + 0.004, hz - 0.356], rx: 0.026, ry: 0.016, tint: [1.15, 0.78, 0.78] },
      { c: [0, hy - 0.004, hz - 0.366], rx: 0.012, ry: 0.008, tint: 0.6 }
    ], 12, { sub: 2, tile: 14 });
    out.head = H;
    out.legs = buildCatLegs(R, 'lynx');
    return out;
  }
  function side0(ang) { return Math.abs(Math.cos(ang)); }

  /* ---------------- SCOTTISH WILDCAT (faces -Z) ---------------- */
  function tabby(z, ang, i, nSec) {
    /* crisp mackerel stripes: narrow dark vertical bands, slightly wavy, broken into bars */
    var up = Math.sin(ang);
    var wob = 0.012 * Math.sin(ang * 2.0 + z * 3.0) + 0.010 * Math.sin(ang * 5.0 - z * 9.0);
    var ph = (z + wob) / 0.062;
    var f = ph - Math.floor(ph);
    var band = Math.abs(f - 0.5) * 2;
    var stripe = 1 - smooth(0.20, 0.27, band);
    /* break stripes into short vertical bars so they read as wildcat mackerel, not rings */
    var brk = Math.sin(ang * 7.0 + Math.floor(ph) * 2.3);
    if (brk < -0.55) stripe *= 0.25;
    /* stripes fade on the belly */
    var belly = smooth(-0.15, -0.75, up);
    stripe *= 1 - belly;
    return stripe;
  }
  function buildWildcat(R) {
    var out = {};
    var by = R.body[1];
    var bB = [R.bBody, -1, 0], bH = [R.bHead, -1, 0], bM = [R.bBody, R.bHead, 0.5];
    var B = new Bag(); setBone(B, R.bBody);
    var S = [
      /* z, y, rx, ry, bone */
      [0.46, by + 0.04, 0.04, 0.05, bB],
      [0.40, by + 0.04, 0.13, 0.14, bB],
      [0.30, by + 0.03, 0.18, 0.18, bB],
      [0.16, by + 0.02, 0.19, 0.185, bB],
      [0.02, by + 0.01, 0.185, 0.18, bB],
      [-0.12, by + 0.02, 0.18, 0.185, bB],
      [-0.24, by + 0.04, 0.175, 0.19, bB],
      [-0.32, by + 0.08, 0.15, 0.17, bM],
      [-0.40, by + 0.12, 0.145, 0.15, bH],
      [-0.47, by + 0.13, 0.155, 0.14, bH],
      [-0.535, by + 0.118, 0.146, 0.128, bH],
      [-0.575, by + 0.104, 0.124, 0.104, bH],
      [-0.605, by + 0.094, 0.100, 0.082, bH],
      [-0.625, by + 0.088, 0.066, 0.054, bH],
      [-0.636, by + 0.086, 0.016, 0.013, bH]
    ];
    var secs = S.map(function (s, i) {
      return {
        c: [0, s[1], s[0]], rx: s[2], ry: s[3], bone: s[4], n: i >= 9 ? 2.6 : 2.15,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var side = Math.abs(Math.cos(ang));
          var m = 1;
          if (i >= 2 && i <= 6) m += 0.025 * Math.pow(up, 6);
          /* broad flat-topped skull */
          if (i >= 9 && i <= 10) { m += 0.06 * Math.pow(side, 2) * (0.5 + 0.5 * up); m -= 0.05 * Math.pow(up, 3); }
          /* cheek breadth */
          if (i >= 9 && i <= 11) m += 0.08 * Math.pow(side, 3);
          return m;
        },
        tint: function (ang, tt, cz) {
          var up = Math.sin(ang), dn = Math.max(0, -up);
          var pale = smooth(0.35, 0.9, dn);
          var t = [1 + 0.30 * pale, 1 + 0.32 * pale, 1 + 0.30 * pale];
          var z = cz == null ? s[0] : cz;
          var hair = Math.sin(ang * 52 + Math.sin(z * 37) * 1.2) * 0.5 + Math.sin(ang * 27 - z * 61) * 0.5;
          t = [t[0] * (1 + 0.07 * hair), t[1] * (1 + 0.07 * hair), t[2] * (1 + 0.07 * hair)];
          var stripe = (z < 0.40 && z > -0.36) ? tabby(z, ang, i) : 0;
          /* narrow dark dorsal spine stripe */
          var dorsal = Math.pow(Math.max(0, up), 18);
          var k = 1 - 0.86 * Math.max(stripe, dorsal * (z < 0.42 ? 1 : 0));
          if (z < -0.40 && z > -0.60) {
            /* forehead M: four narrow dark lines over the brow */
            var cx = Math.cos(ang);
            var mline = 0;
            var lines = [-0.62, -0.24, 0.24, 0.62];
            for (var li = 0; li < 4; li++) {
              var dd = Math.abs(cx - lines[li] * Math.max(0.35, up));
              mline = Math.max(mline, 1 - smooth(0.05, 0.10, dd));
            }
            mline *= smooth(0.15, 0.55, up);
            k *= 1 - 0.78 * mline;
          }
          return [t[0] * k, t[1] * k * 0.97, t[2] * k * 0.93];
        }
      };
    });
    buildOrganicLoft(B, secs, 36, { sub: 10, tile: 8 });

    /* thick bushy blunt-tipped ringed tail */
    setBone(B, R.bTail);
    var tl = R.tail;
    var tp = [
      [0, tl[1] + 0.02, tl[2] - 0.05, 0.060],
      [0, tl[1] + 0.03, tl[2] + 0.06, 0.072],
      [0, tl[1] + 0.01, tl[2] + 0.16, 0.076],
      [0, tl[1] - 0.03, tl[2] + 0.26, 0.076],
      [0, tl[1] - 0.07, tl[2] + 0.36, 0.074],
      [0, tl[1] - 0.10, tl[2] + 0.44, 0.070],
      [0, tl[1] - 0.11, tl[2] + 0.50, 0.062],
      [0, tl[1] - 0.11, tl[2] + 0.53, 0.040],
      [0, tl[1] - 0.11, tl[2] + 0.545, 0.012]
    ];
    var tps = smoothPts(tp, 4);
    buildOrganicLoft(B, tps.map(function (p) {
      var along = p[2] - tl[2];
      return { c: [p[0], p[1], p[2]], rx: Math.max(0.001, p[3]), ry: Math.max(0.001, p[3] * 0.96),
        tint: function (ang) {
          if (along > 0.455) return [0.20, 0.19, 0.18];
          var ph = (along - 0.06) / 0.095;
          var f = ph - Math.floor(ph);
          var band = Math.abs(f - 0.5) * 2;
          var ring = along > 0.05 ? 1 - smooth(0.55, 0.8, band) : 0;
          var k = 1 - 0.72 * ring;
          return [k, k * 0.97, k * 0.94];
        } };
    }), 20, { sub: 1, tile: 8 });
    setBone(B, R.bBody);
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hy = R.head[1], hz = R.head[2];
    for (var sd = -1; sd <= 1; sd += 2) {
      /* upright rounded ears */
      var es = [];
      var ear = [
        [0.000, 0.000, 0.052, 0.030],
        [0.006, 0.035, 0.056, 0.028],
        [0.012, 0.070, 0.050, 0.024],
        [0.016, 0.100, 0.036, 0.018],
        [0.018, 0.122, 0.018, 0.010],
        [0.019, 0.132, 0.004, 0.003]
      ];
      for (var q = 0; q < ear.length; q++) {
        var e = ear[q];
        es.push({ c: [sd * (0.085 + e[0]), hy + 0.10 + e[1], hz - 0.02], rx: e[3], ry: e[2], n: 2.3,
          tint: function (ang) { return Math.sin(ang) < -0.2 ? 1.25 : 0.95; } });
      }
      buildOrganicLoft(H, es, 14, { sub: 2, tile: 8, up: [0, 0, 1] });
      /* deep-set amber eyes */
      felineEye(H, sd * 0.064, hy + 0.064, hz - 0.250, sd, 0.032, [1.5, 1.15, 0.42]);
      /* muzzle pads */
      buildOrganicLoft(H, [
        { c: [sd * 0.014, hy - 0.018, hz - 0.195], rx: 0.020, ry: 0.018 },
        { c: [sd * 0.040, hy - 0.030, hz - 0.230], rx: 0.044, ry: 0.032, tint: 1.3 },
        { c: [sd * 0.042, hy - 0.032, hz - 0.258], rx: 0.028, ry: 0.022, tint: 1.25 },
        { c: [sd * 0.034, hy - 0.034, hz - 0.272], rx: 0.010, ry: 0.008, tint: 1.18 }
      ], 14, { sub: 2, tile: 9 });
      for (var wh = 0; wh < 3; wh++) {
        buildOrganicLoft(H, [
          { c: [sd * 0.045, hy - 0.025 + wh * 0.010, hz - 0.28], rx: 0.0018, ry: 0.0018 },
          { c: [sd * 0.11, hy - 0.03 + wh * 0.016, hz - 0.30], rx: 0.0012, ry: 0.0012 },
          { c: [sd * 0.18, hy - 0.04 + wh * 0.024, hz - 0.31], rx: 0.0005, ry: 0.0005 }
        ], 5, { sub: 1, tile: 9, tint: 1.15 });
      }
    }
    /* pale muzzle closing the mouth area under the nose */
    buildOrganicLoft(H, [
      { c: [0, hy - 0.012, hz - 0.185], rx: 0.054, ry: 0.040, tint: 1.2 },
      { c: [0, hy - 0.020, hz - 0.230], rx: 0.064, ry: 0.044, tint: 1.26 },
      { c: [0, hy - 0.026, hz - 0.260], rx: 0.044, ry: 0.030, tint: 1.16 },
      { c: [0, hy - 0.028, hz - 0.274], rx: 0.014, ry: 0.010, tint: 1.05 }
    ], 16, { sub: 2, tile: 9 });
    /* lower jaw / chin */
    buildOrganicLoft(H, [
      { c: [0, hy - 0.058, hz - 0.175], rx: 0.044, ry: 0.024, tint: 1.12 },
      { c: [0, hy - 0.064, hz - 0.225], rx: 0.048, ry: 0.026, tint: 1.18 },
      { c: [0, hy - 0.066, hz - 0.258], rx: 0.028, ry: 0.016, tint: 1.1 },
      { c: [0, hy - 0.064, hz - 0.270], rx: 0.008, ry: 0.006, tint: 1.05 }
    ], 14, { sub: 2, tile: 9 });
    /* pink-rimmed triangular cat nose */
    buildOrganicLoft(H, [
      { c: [0, hy - 0.006, hz - 0.248], rx: 0.010, ry: 0.008, tint: [1.3, 0.9, 0.9] },
      { c: [0, hy - 0.012, hz - 0.266], rx: 0.024, ry: 0.015, tint: [1.2, 0.82, 0.82] },
      { c: [0, hy - 0.016, hz - 0.276], rx: 0.009, ry: 0.006, tint: 0.6 }
    ], 12, { sub: 2, tile: 14 });
    out.head = H;
    out.legs = buildCatLegs(R, 'wildcat');
    return out;
  }

  function buildCatLegs(R, kind) {
    var B = new Bag();
    var lynx = kind === 'lynx';
    var tile = lynx ? 6 : 8;
    for (var i = 0; i < 4; i++) {
      var L = R.legs[i];
      var x = L.p[0], z = L.p[2], top = L.p[1];
      var rear = L.rear;
      setBone(B, L.bHip);
      var sx = x < 0 ? -1 : 1;
      var w = lynx ? 1.0 : 0.86;
      var paw = lynx ? 1.35 : 1.0;
      var P;
      if (rear) {
        P = lynx ? [
          [x, top + 0.16 * w, z + 0.02, 0.075 * w, 0.13 * w],
          [x, top + 0.02, z + 0.05, 0.080 * w, 0.125 * w],
          [x, top - 0.12, z + 0.07, 0.062 * w, 0.085 * w],
          [x, top - 0.24, z + 0.02, 0.046 * w, 0.058 * w],
          [x, top * 0.40, z - 0.03, 0.040 * w, 0.046 * w],
          [x, 0.12, z - 0.01, 0.040 * w, 0.044 * w],
          [x, 0.06, z - 0.035, 0.052 * w * paw, 0.066 * w * paw],
          [x, 0.022, z - 0.045, 0.056 * w * paw, 0.074 * w * paw],
          [x, 0.014, z - 0.045, 0.044 * w * paw, 0.058 * w * paw]
        ] : [
          [x, top + 0.16 * w, z + 0.02, 0.078 * w, 0.125 * w],
          [x, top + 0.02, z + 0.035, 0.074 * w, 0.112 * w],
          [x, top - 0.12, z + 0.045, 0.064 * w, 0.088 * w],
          [x, top - 0.24, z + 0.025, 0.052 * w, 0.066 * w],
          [x, top * 0.40, z - 0.005, 0.044 * w, 0.052 * w],
          [x, 0.12, z - 0.012, 0.042 * w, 0.048 * w],
          [x, 0.06, z - 0.032, 0.050 * w * paw, 0.062 * w * paw],
          [x, 0.022, z - 0.042, 0.054 * w * paw, 0.070 * w * paw],
          [x, 0.014, z - 0.042, 0.042 * w * paw, 0.056 * w * paw]
        ];
      } else {
        P = [
          [x, top + 0.16 * w, z, 0.070 * w, 0.11 * w],
          [x, top + 0.02, z, 0.072 * w, 0.10 * w],
          [x, top - 0.12, z - 0.005, 0.056 * w, 0.066 * w],
          [x, top - 0.24, z, 0.044 * w, 0.050 * w],
          [x, top * 0.40, z, 0.040 * w, 0.044 * w],
          [x, 0.12, z - 0.005, 0.040 * w, 0.044 * w],
          [x, 0.06, z - 0.03, 0.050 * w * paw, 0.064 * w * paw],
          [x, 0.022, z - 0.04, 0.054 * w * paw, 0.072 * w * paw],
          [x, 0.014, z - 0.04, 0.042 * w * paw, 0.056 * w * paw]
        ];
      }
      buildOrganicLoft(B, P.map(function (p, k) {
        return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4], n: k >= 6 ? 2.5 : 2.1,
          tint: function (ang) {
            var inner = Math.max(0, -Math.cos(ang) * sx);
            var t = (1 - 0.12 * inner) * (k >= 6 && lynx ? 1.12 : 1);
            if (!lynx) {
              var band = 0.5 + 0.5 * Math.sin(p[1] * 28 + 0.6);
              t *= 1 - 0.10 * smooth(0.7, 0.95, band);
            }
            return t;
          } };
      }), 22, { sub: 3, tile: tile, up: [0, 0, -1] });
      /* toe separations on the paw front */
      for (var td = -1; td <= 1; td++) {
        buildOrganicLoft(B, [
          { c: [x + td * 0.030 * w * paw, 0.040, z - 0.10 * paw], rx: 0.016 * w * paw, ry: 0.020 },
          { c: [x + td * 0.032 * w * paw, 0.018, z - 0.118 * paw], rx: 0.015 * w * paw, ry: 0.016 },
          { c: [x + td * 0.032 * w * paw, 0.006, z - 0.122 * paw], rx: 0.008 * w * paw, ry: 0.006 }
        ], 8, { sub: 2, tile: tile, tint: lynx ? 1.1 : 1.0 });
      }
    }
    setBone(B, 0);
    return B;
  }

  /* ---------------- rig discovery ---------------- */
  function byName(root, n) { return root.getObjectByName ? root.getObjectByName(n) : null; }
  function kindOfRoot(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    var nm = root.name;
    if (nm === 'wildlife_woolly_rhino') return 'rhino';
    if (nm === 'wildlife_aurochs') return 'aurochs';
    if (nm === 'wildlife_eurasian_lynx') return 'lynx';
    if (nm === 'wildlife_scottish_wildcat') return 'wildcat';
    return null;
  }
  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }
  function rigQuad(root, kind) {
    root.updateMatrixWorld(true);
    var body = byName(root, 'body'), head = byName(root, 'head'), tail = byName(root, 'tail');
    if (!body || !head || !tail) return null;
    var R = { root: root, kind: kind, bones: [body, head, tail], bBody: 0, bHead: 1, bTail: 2 };
    R.body = rel(root, body); R.head = rel(root, head); R.tail = rel(root, tail);
    var nm = ['legFL', 'legFR', 'legBL', 'legBR'];
    R.legs = [];
    for (var i = 0; i < 4; i++) {
      var lg = byName(root, nm[i]); if (!lg) return null;
      R.bones.push(lg);
      R.legs.push({ p: rel(root, lg), bHip: R.bones.length - 1, rear: i >= 2 });
    }
    return R;
  }

  function mark(o) { o.userData.__wb374 = 1; o.name = o.name || 'wb374'; o.frustumCulled = false; return o; }

  function buildFor(kind, root) {
    var R = rigQuad(root, kind);
    if (!R) return null;
    var p = kind === 'rhino' ? buildRhino(R) : kind === 'aurochs' ? buildAurochs(R) : kind === 'lynx' ? buildLynx(R) : buildWildcat(R);
    var names = ['body', 'head', 'legs'];
    return { R: R, built: { names: names, geos: names.map(function (n) { return geoOf(p[n]); }) } };
  }

  var _aw = null;
  function waitAtlas(root, hint) {
    if (_aw) { _aw.set(root, hint); return true; }
    var q = new Map(); q.set(root, hint);
    if (!BAKE.defer(function () {
      _aw = null;
      var L = Array.from(q.entries()), n = 0;
      (function step() {
        var t0 = performance.now();
        while (n < L.length) { var r = L[n++]; if (r[0].parent) upgradeRoot(r[0], r[1]); if (performance.now() - t0 > 8) break; }
        if (n < L.length) setTimeout(step, 16);
      })();
    })) return false;
    _aw = q;
    return true;
  }
  function upgradeRoot(root, hint) {
    try {
      if (!root || !U.on) return false;
      var kind = kindOfRoot(root);
      if (!kind) return false;
      var prev = root.userData && root.userData.__wb374rec;
      if (prev) {
        if (prev.added.length && prev.added[0].parent) return false;
        removeRec(prev);
      }
      if (BAKE && !TEX && !BAKE.ready()) { if (waitAtlas(root, hint)) return false; }
      var info = buildFor(kind, root);
      if (!info) return false;
      var mat = matFor();
      var rec = { root: root, kind: kind, hidden: [], added: [], prevOBR: root.onBeforeRender, stack: [] };
      root.updateMatrixWorld(true);
      var skel = new T3.Skeleton(info.R.bones);
      for (var n = 0; n < info.built.geos.length; n++) {
        var sm = mark(new T3.SkinnedMesh(info.built.geos[n], mat));
        sm.name = 'wb374_' + kind + '_' + info.built.names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      root.userData.__wb374rec = rec;
      root.userData.__wb374kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__wb374rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }

  function isOurs(o) { return !!(o.userData && o.userData.__wb374); }
  function hideOthers(rec) {
    var root = rec.root;
    var stack = rec.stack; stack.length = 0; stack.push(root);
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
    for (var a = 0; a < rec.added.length; a++) {
      var m = rec.added[a];
      if (!m.visible) m.visible = true;
      if (m.layers && (m.layers.mask & 1) === 0) m.layers.mask = 1;
    }
  }
  function removeRec(rec) {
    for (var i = 0; i < rec.added.length; i++) { var m = rec.added[i]; if (m.parent) m.parent.remove(m); }
    for (var h = 0; h < rec.hidden.length; h++) {
      var e = rec.hidden[h];
      e[0].visible = e[1];
      if (e[0].layers) e[0].layers.mask = e[2];
    }
    rec.root.onBeforeRender = rec.prevOBR || function () {};
    if (rec.root.userData.__wb374rec === rec) { delete rec.root.userData.__wb374rec; delete rec.root.userData.__wb374kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__wb374) return;
    var k = o.parent ? kindOfRoot(o) : null;
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__wb374rec) { hideOthers(p.userData.__wb374rec); return; }
      var pk = p.parent ? kindOfRoot(p) : null;
      if (pk) { upgradeRoot(p, pk); return; }
      p = p.parent; depth++;
    }
    if (o.children && o.children.length && o.children.length < 60) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        var ck = c.isObject3D && c.parent ? kindOfRoot(c) : null;
        if (ck) upgradeRoot(c, ck);
      }
    }
  }
  proto.add = function () {
    var r = origAdd.apply(this, arguments);
    try { for (var i = 0; i < arguments.length; i++) scanAdded(arguments[i]); } catch (_) {}
    return r;
  };
  U.unhook = function () { if (proto.add !== origAdd) proto.add = origAdd; };

  function scanScene() {
    try {
      var sc = null;
      try { if (typeof scene !== 'undefined') sc = scene; } catch (_) {}
      if (!sc && WIN.scene) sc = WIN.scene;
      if (!sc || !sc.traverse) return;
      var found = [];
      sc.traverse(function (o) { var k = kindOfRoot(o); if (k) found.push([o, k]); });
      for (var i = 0; i < found.length; i++) upgradeRoot(found[i][0], found[i][1]);
    } catch (e) { if (!U.err) U.err = String(e && e.message || e).slice(0, 200); }
  }
  scanScene();

  U.upgradeRoot = upgradeRoot;
  U.kindOfRoot = kindOfRoot;
  U.restore = function () {
    U.on = 0;
    var list = U.records.slice();
    for (var i = 0; i < list.length; i++) removeRec(list[i]);
    U.restored++;
  };
  U.enable = function () { U.on = 1; scanScene(); };
  U.stats = function () { return { on: U.on, upgraded: U.upgraded, byKind: U.byKind, live: U.records.length, err: U.err }; };
  U.drawCalls = function (root) {
    var n = 0;
    root.traverse(function (o) {
      if (!o.isMesh || !o.visible) return;
      var p = o.parent, vis = true;
      while (p) { if (!p.visible) vis = false; p = p.parent; }
      if (vis && !(o.layers && o.layers.mask === 0)) n++;
    });
    return n;
  };
  U.textures = function () { return makeTex(); };

  /* preview rigs matching the live glx-wildlife-4k-338 sculpt pivot layouts */
  U.buildPreview = function (kind, variant) {
    var mat = new T3.MeshPhongMaterial({ color: 0x888888 });
    function mesh(par, geo, x, y, z) { var m = new T3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
    var lays = {
      rhino: { name: 'wildlife_woolly_rhino', body: [0, 0.96, 0], head: [0, 0.06, -0.90], tail: [0, -0.02, 0.84], legs: { legFL: [-0.36, 0.68, -0.52], legFR: [0.36, 0.68, -0.52], legBL: [-0.36, 0.66, 0.56], legBR: [0.36, 0.66, 0.56] } },
      aurochs: { name: 'wildlife_aurochs', body: [0, 1.06, 0], head: [0, 0.24, -0.86], tail: [0, 0.04, 0.82], legs: { legFL: [-0.34, 0.82, -0.50], legFR: [0.34, 0.82, -0.50], legBL: [-0.34, 0.80, 0.54], legBR: [0.34, 0.80, 0.54] } },
      lynx: { name: 'wildlife_eurasian_lynx', body: [0, 0.64, 0], head: [0, 0.16, -0.46], tail: [0, 0.10, 0.52], legs: { legFL: [-0.13, 0.56, -0.30], legFR: [0.13, 0.56, -0.30], legBL: [-0.14, 0.60, 0.34], legBR: [0.14, 0.60, 0.34] } },
      wildcat: { name: 'wildlife_scottish_wildcat', body: [0, 0.46, 0], head: [0, 0.12, -0.36], tail: [0, 0.06, 0.40], legs: { legFL: [-0.11, 0.38, -0.24], legFR: [0.11, 0.38, -0.24], legBL: [-0.12, 0.40, 0.26], legBR: [0.12, 0.40, 0.26] } }
    };
    if (variant === 'native') {
      lays.lynx = { name: 'wildlife_eurasian_lynx', body: [0, 0.64, 0], head: [0, 0.14, -0.50], tail: [0, 0.08, 0.48], legs: { legFL: [-0.13, 0.54, -0.32], legFR: [0.13, 0.54, -0.32], legBL: [-0.13, 0.58, 0.34], legBR: [0.13, 0.58, 0.34] } };
      lays.wildcat = { name: 'wildlife_scottish_wildcat', body: [0, 0.38, 0], head: [0, 0.08, -0.34], tail: [0, 0.04, 0.32], legs: { legFL: [-0.09, 0.32, -0.20], legFR: [0.09, 0.32, -0.20], legBL: [-0.09, 0.34, 0.22], legBR: [0.09, 0.34, 0.22] } };
    }
    var lay = lays[kind];
    if (!lay) return null;
    var q = new T3.Group(); q.name = lay.name;
    function part(par, nm, pos) { var o = new T3.Group(); o.name = nm; o.position.set(pos[0], pos[1], pos[2]); par.add(o); mesh(o, new T3.BoxGeometry(0.1, 0.1, 0.1)); return o; }
    var body = part(q, 'body', lay.body);
    part(body, 'head', lay.head);
    part(body, 'tail', lay.tail);
    for (var lk in lay.legs) part(q, lk, lay.legs[lk]);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
