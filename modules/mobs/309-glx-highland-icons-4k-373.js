
/* GLX-HIGHLAND-ICONS-4K-373 (Modelz): 4K Highland icons sculpt pass.
   Giant Irish Elk (wildlife_giant_irish_elk), Woolly Mammoth (wildlife_woolly_mammoth) and Giant Cave Huntsman (deep-cave giant spider rig).
   Audit of game.html on origin/main: earlier packs cover 1P arms, clansmen, TARDIS, held arsenal, targe / boat, crafting stations,
   hands, Yew Elder and Black Skeleton bosses, wolf / collie / cat, Highland cow / Blackface sheep / red deer stag,
   draugr / Pictish skeleton / cave spider, wild boar / brown bear / mallard, golden eagle / raven / seagull, cave bat / robin / rock dove.
   Remaining spawned animals: Giant Irish Elk, Woolly Mammoth, Woolly Rhino, Aurochs, Eurasian Lynx, Scottish Wildcat,
   Giant Cave Huntsman, and spawn-locked sea mobs (the water horse, the loch beast and the seal spirit).
   Campfire and cart are merged village props, left to the village lane.
   Chosen 3: Giant Irish Elk (huge palmate antlers), Giant Cave Huntsman (deep-cave giant, distinct from the cave spider),
   Woolly Mammoth (largest remaining Ice-Age animal, shaggy coat, tusks and trunk).
   This pass hides the older meshes and late overlays while it is on (restored by the off-switch) and attaches skinned
   sculpts on the animal root bound to the existing animated pivots (pivots are never moved).
   Strictly additive. Off-switches: ?noHighlandIcons373=1, window.__noHighlandIcons373, localStorage.glen_nohighlandicons373 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function highlandIcons373(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nohighlandicons373') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noHighlandIcons373 || /[?&]noHighlandIcons373=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__highlandIcons373 = { ver: '373', on: 0, off: 0, upgraded: 0, byKind: { elk: 0, mammoth: 0, huntsman: 0 }, restored: 0, err: null, records: [] };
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
        if (tile === 0 || tile === 14) {
          /* sleek deer coat: fine short guard hairs, soft spots, subtle undercoat variation */
          var s1 = strokes(lx, ly, 3.0, 26, 3);
          var s2 = strokes(lx + 1.5, ly, 6.0, 48, 4);
          k = s1 * 0.10 + s2 * 0.06 + (fbm(lx * 0.012, ly * 0.012, 5) - 0.5) * 0.16 + (fine - 0.5) * 0.05;
          var dp = fbm(lx * 0.02 + 7, ly * 0.02, 21);
          if (tile === 0 && dp > 0.63) { r += 14; g += 10; b += 6; }
          if (tile === 14) k *= 0.6;
        } else if (tile === 1) {
          /* coarse dark mane: longer shaggy hairs with lighter tips */
          var m1 = strokes(lx, ly, 4.0, 70, 8);
          var m2 = strokes(lx, ly, 9.0, 120, 9);
          k = m1 * 0.20 + m2 * 0.10 + (fbm(lx * 0.015, ly * 0.008, 10) - 0.5) * 0.22 + (fine - 0.5) * 0.06;
          if (m1 > 0.55) { r += 30; g += 18; b += 9; }
        } else if (tile === 2) {
          var r1 = strokes(lx, ly, 3.5, 60, 12);
          k = r1 * 0.12 + (noise(lx * 0.03, ly * 0.012, 13) - 0.5) * 0.12 + (fine - 0.5) * 0.04;
        } else if (tile === 3) {
          /* antler bone: lengthwise grain, growth ridges, pearling bumps, darker grooves */
          var grain = noise(lx * 0.28, ly * 0.018, 15);
          var ridge = Math.sin(ly * 0.08 + noise(lx * 0.02, ly * 0.015, 16) * 3.0);
          k = (grain - 0.5) * 0.18 + ridge * 0.05 + (fine - 0.5) * 0.04;
          var pearl = noise(lx * 0.045, ly * 0.045, 17);
          if (pearl > 0.68) k += 0.09 * (pearl - 0.68) / 0.32;
          var groove = Math.abs(noise(lx * 0.06, ly * 0.012, 18) - 0.5);
          if (groove < 0.025) k -= 0.16;
        } else if (tile === 4 || tile === 5) {
          /* long shaggy mammoth wool: layered locks of many fine hairs */
          var l1 = strokes(lx, ly, 3.0, 90, 19);
          var l2 = strokes(lx, ly, 7.0, 160, 20);
          var l3 = strokes(lx + 2, ly, 14.0, 220, 22);
          var clump = fbm(lx * 0.009, ly * 0.004, 23);
          k = l1 * 0.16 + l2 * 0.10 + l3 * 0.06 + (clump - 0.5) * 0.26 + (fine - 0.5) * 0.05;
          if (l2 > 0.6) { r += 26; g += 17; b += 8; }
          if (tile === 5) { k -= 0.03; }
        } else if (tile === 6) {
          /* ivory: fine lengthwise grain, faint growth bands, warm tint variation */
          var ig = noise(lx * 0.35, ly * 0.015, 27);
          k = (ig - 0.5) * 0.09 + Math.sin(ly * 0.045) * 0.02;
          var warm = fbm(lx * 0.01, ly * 0.01, 29);
          r += (warm - 0.5) * 8; b -= (warm - 0.5) * 14;
          var cr = Math.abs(noise(lx * 0.05, ly * 0.01, 30) - 0.5);
          if (cr < 0.015) k -= 0.08;
        } else if (tile === 7) {
          /* trunk: horizontal wrinkle rings with cracked hide between, sparse hairs */
          var ring = Math.sin(ly * 0.10 + Math.sin(lx * 0.015) * 1.2);
          k = (fbm(lx * 0.025, ly * 0.025, 31) - 0.5) * 0.14;
          if (ring > 0.78) k -= 0.24 * (ring - 0.78) / 0.22;
          else if (ring < -0.85) k += 0.07;
          var crack = Math.abs(noise(lx * 0.06, ly * 0.06, 33) - 0.5);
          if (crack < 0.025) k -= 0.12;
          k += strokes(lx, ly, 5, 40, 34) * 0.05;
        } else if (tile === 8) {
          /* mottled slate-tan carapace: dense short hair, darker blotches, slate patches */
          var mo = fbm(lx * 0.014, ly * 0.014, 37);
          var hh = strokes(lx, ly, 2.5, 22, 39);
          k = (mo - 0.5) * 0.26 + hh * 0.10 + (fine - 0.5) * 0.06;
          if (mo < 0.40) { var t8 = (0.40 - mo) / 0.40; r = r * (1 - 0.45 * t8) + 62 * 0.45 * t8; g = g * (1 - 0.45 * t8) + 66 * 0.45 * t8; b = b * (1 - 0.45 * t8) + 72 * 0.45 * t8; }
          if (mo > 0.62) { r += 20; g += 15; b += 6; }
        } else if (tile === 9) {
          /* banded legs: soft alternating pale and dark bands across the leg, fine hairs */
          var band = Math.sin(ly * 0.049 + Math.sin(lx * 0.01) * 0.6);
          var hb = strokes(lx, ly, 3.0, 30, 41);
          k = hb * 0.10 + (fine - 0.5) * 0.05;
          if (band > 0.25) { var tb = Math.min(1, (band - 0.25) / 0.5); r += 40 * tb; g += 34 * tb; b += 24 * tb; }
          else if (band < -0.25) { var td = Math.min(1, (-band - 0.25) / 0.5); r -= 36 * td; g -= 30 * td; b -= 22 * td; }
        } else if (tile === 10) {
          var br = strokes(lx, ly, 3.0, 40, 43);
          k = br * 0.20 + (fbm(lx * 0.02, ly * 0.01, 45) - 0.5) * 0.16 + (fine - 0.5) * 0.06;
        } else if (tile === 11 || tile === 12 || tile === 15) {
          k = (fbm(lx * 0.02, ly * 0.02, 47) - 0.5) * 0.18 + (fine - 0.5) * 0.05;
          if (tile === 12 && (ly % 80) < 3) k -= 0.10;
          if (tile === 15) { var np = noise(lx * 0.08, ly * 0.08, 48); if (np > 0.7) k += 0.08; }
        } else if (tile === 13) {
          /* eye: dark pupil, warm brown iris with radial fibres, limbal ring, catchlight */
          var ex = lx - 256, ey = ly - 256, er = Math.sqrt(ex * ex + ey * ey) / 256;
          if (er < 0.40) { r = 8; g = 6; b = 5; }
          else if (er < 0.74) {
            var fib = noise(Math.atan2(ey, ex) * 9, er * 8, 51);
            var warm2 = 1 - (er - 0.40) / 0.34;
            r = 70 + 70 * warm2 + fib * 30; g = 42 + 40 * warm2 + fib * 18; b = 20 + 16 * warm2 + fib * 8;
          } else if (er < 0.86) { r = 22; g = 16; b = 12; }
          else { r = 60; g = 44; b = 32; }
          if (ex < -40 && ey < -40 && er < 0.36) { r = 240; g = 238; b = 230; }
          if (ex > 50 && ey > 60 && er < 0.34) { r = 110; g = 100; b = 90; }
          k = 0;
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
  try { if (WIN.__glxAtlasBake) BAKE = WIN.__glxAtlasBake.create({ id: 'atlas309', fns: [hash, noise, fbm, strokes, atlasPixels], vars: { TILE: TILE }, paint: atlasPixels, count: 2, len: 2048 * 2048 * 4 }); } catch (_) { BAKE = null; }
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
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.008, shininess: 14, specular: 0x222222, vertexColors: true });
    MAT.userData.__hi373 = 1;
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
          var t0 = evalTint(s0.tint !== undefined ? s0.tint : opts.tint, ang, Rg.t);
          var t1 = evalTint(s1.tint !== undefined ? s1.tint : opts.tint, ang, Rg.t);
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
  function evalTint(t, ang, tt) {
    if (t === undefined || t === null) return 1;
    if (typeof t === 'function') return t(ang, tt);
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
          var hang = P[3] * (0.72 + 0.28 * lf) * (0.58 + 0.42 * point);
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

  /* ---------------- WOOLLY MAMMOTH (faces -Z) — unified organic lofts ----------------
     bones: 0 body, 1 head, 2 trunk, 3 trunkMid, 4 tail, 5..8 legs */
  var MAM_COAT = 4, MAM_SKIRT = 5;
  function underAO(amt) {
    return function (ang) { var d = Math.max(0, -Math.sin(ang)); return 1 - amt * d * d; };
  }
  function buildMammoth(R) {
    var out = {};
    var by = R.body[1];
    var bB = [R.bBody, -1, 0], bH = [R.bHead, -1, 0];
    var B = new Bag(); setBone(B, R.bBody);
    /* ONE continuous torso -> neck -> head loft.
       sections run from the tail root over the rump, dipping lower back, high shoulder peak,
       thick neck, tall domed cranium, sloping forehead into the trunk root. */
    var S = [
      /* z, y, rx, ry, bone */
      [1.22, by - 0.22, 0.05, 0.06, bB],
      [1.10, by - 0.18, 0.22, 0.26, bB],
      [0.92, by - 0.10, 0.40, 0.46, bB],
      [0.66, by - 0.02, 0.52, 0.58, bB],
      [0.36, by + 0.02, 0.58, 0.62, bB],
      [0.06, by + 0.08, 0.60, 0.66, bB],
      [-0.22, by + 0.20, 0.60, 0.74, bB],
      [-0.46, by + 0.34, 0.57, 0.80, bB],
      [-0.64, by + 0.40, 0.52, 0.76, bB],
      [-0.82, by + 0.30, 0.46, 0.62, bB],
      [-0.96, by + 0.24, 0.42, 0.54, [R.bBody, R.bHead, 0.5]],
      [-1.06, by + 0.30, 0.40, 0.52, bH],
      [-1.10, by + 0.46, 0.37, 0.50, bH],
      [-1.12, by + 0.58, 0.32, 0.42, bH],
      [-1.20, by + 0.50, 0.33, 0.42, bH],
      [-1.32, by + 0.34, 0.34, 0.40, bH],
      [-1.46, by + 0.16, 0.32, 0.36, bH],
      [-1.58, by + 0.02, 0.27, 0.30, bH],
      [-1.68, by - 0.08, 0.22, 0.24, bH]
    ];
    var secs = S.map(function (s, i) {
      return {
        c: [0, s[1], s[0]], rx: s[2], ry: s[3], bone: s[4],
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var side = Math.abs(Math.cos(ang));
          var m = 1;
          /* dorsal spine ridge along the back and shoulder peak */
          if (i >= 2 && i <= 9) m += 0.035 * Math.pow(up, 6);
          /* flat belly */
          m -= 0.05 * dn * dn;
          /* ribcage fullness on the flanks */
          if (i >= 3 && i <= 6) m += 0.03 * Math.pow(side, 3) * Math.max(0, Math.sin(ang) + 0.4);
          /* haunch flare */
          if (i >= 2 && i <= 4) m += 0.04 * Math.pow(side, 4);
          /* cranium: slightly narrower temples, rounded dome */
          return m * (1 - 0.10 * dn);
        },
        tint: function (ang) {
          var dn = Math.max(0, -Math.sin(ang));
          var base = 1 - 0.22 * dn * dn;
          if (i >= 11) base *= 0.97;
          return base;
        }
      };
    });
    buildOrganicLoft(B, secs, 44, { sub: 4, tile: MAM_COAT });

    /* tail with tuft: continuous tapered loft */
    setBone(B, R.bTail);
    var tl = R.tail;
    buildOrganicLoft(B, [
      { c: [tl[0], tl[1] + 0.02, tl[2] - 0.06], rx: 0.06, ry: 0.06 },
      { c: [tl[0], tl[1] - 0.18, tl[2] + 0.06], rx: 0.045, ry: 0.045 },
      { c: [tl[0], tl[1] - 0.40, tl[2] + 0.10], rx: 0.032, ry: 0.032 },
      { c: [tl[0], tl[1] - 0.62, tl[2] + 0.10], rx: 0.05, ry: 0.04, tint: 0.85 },
      { c: [tl[0], tl[1] - 0.74, tl[2] + 0.08], rx: 0.012, ry: 0.01, tint: 0.8 }
    ], 12, { sub: 3, tile: MAM_SKIRT });
    setBone(B, R.bBody);

    /* shaggy fur skirt: layered wavy curtains along belly, flanks, chest */
    furCurtains(B, by);
    out.body = B;

    /* head details: ears, eyes, tusks (all on head bone) */
    var H = new Bag(); setBone(H, R.bHead);
    var hx = R.head[0], hy = R.head[1], hz = R.head[2];
    for (var sd = -1; sd <= 1; sd += 2) {
      /* small thick cupped furry ear tucked back on the side of the head */
      cuppedEar(H, hx + sd * 0.34, hy + 0.28, hz + 0.10, sd);
      /* deep-set eye under a sculpted brow: dark socket ring then glossy eye */
      var ex = hx + sd * 0.30, ey = hy + 0.20, ez = hz - 0.30;
      buildOrganicLoft(H, [
        { c: [ex - sd * 0.012, ey, ez + 0.03], rx: 0.012, ry: 0.012 },
        { c: [ex + sd * 0.012, ey, ez + 0.01], rx: 0.058, ry: 0.046, tint: 0.55 },
        { c: [ex + sd * 0.030, ey - 0.002, ez - 0.005], rx: 0.036, ry: 0.030, tile: 13, tint: 1 },
        { c: [ex + sd * 0.040, ey - 0.002, ez - 0.008], rx: 0.004, ry: 0.004, tile: 13 }
      ], 16, { sub: 2, tile: MAM_COAT });
      /* tusk socket: woolly sleeve swelling from the face next to the trunk base */
      buildOrganicLoft(H, [
        { c: [hx + sd * 0.14, hy - 0.06, hz - 0.36], rx: 0.10, ry: 0.11 },
        { c: [hx + sd * 0.20, hy - 0.16, hz - 0.46], rx: 0.135, ry: 0.135, tint: 0.95 },
        { c: [hx + sd * 0.23, hy - 0.22, hz - 0.54], rx: 0.118, ry: 0.118, tint: 0.9 }
      ], 18, { sub: 3, tile: MAM_COAT });
      /* thick sweeping tusk: down, outward, forward, then up and inward */
      var tp = [
        [sd * 0.22, -0.20, -0.50, 0.108, 0.62],
        [sd * 0.28, -0.32, -0.68, 0.102, 0.70],
        [sd * 0.37, -0.40, -0.90, 0.092, 0.80],
        [sd * 0.48, -0.40, -1.12, 0.080, 0.90],
        [sd * 0.59, -0.30, -1.32, 0.066, 0.97],
        [sd * 0.68, -0.12, -1.46, 0.052, 1.02],
        [sd * 0.72,  0.10, -1.52, 0.038, 1.06],
        [sd * 0.68,  0.32, -1.50, 0.024, 1.10],
        [sd * 0.58,  0.50, -1.40, 0.010, 1.14],
        [sd * 0.50,  0.60, -1.32, 0.002, 1.16]
      ];
      var tps = smoothPts(tp.map(function (q) { return [hx + q[0], hy + q[1], hz + q[2], q[3], q[3]]; }), 3);
      var tsec = tps.map(function (p, k) {
        var f = k / (tps.length - 1);
        var tn = 0.62 + 0.54 * Math.min(1, f * 1.3);
        return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4], tint: [tn * 1.0, tn * 0.93, tn * 0.80] };
      });
      buildOrganicLoft(H, tsec, 18, { sub: 1, tile: 6 });
    }
    out.head = H;

    /* trunk: continuous from the face, fur-toned upper half blending to dark hide-like lower half */
    var K = new Bag();
    var tr = R.trunk, tm = R.trunkMid;
    var tB = [R.bTrunk, -1, 0], tM = [R.bTrunkMid, -1, 0];
    var fur = [1.0, 0.92, 0.84], hideCol = [0.62, 0.56, 0.52];
    function trunkTint(f0) {
      return function (ang) {
        var ring = 0.94 + 0.06 * Math.cos(f0 * 60);
        return [ (fur[0] + (hideCol[0] - fur[0]) * f0) * ring, (fur[1] + (hideCol[1] - fur[1]) * f0) * ring, (fur[2] + (hideCol[2] - fur[2]) * f0) * ring ];
      };
    }
    var tpath = [
      [0, hy - 0.02, hz - 0.60, 0.25, 0.0, tB],
      [0, tr[1] + 0.10, tr[2] + 0.10, 0.225, 0.05, tB],
      [0, tr[1] - 0.06, tr[2] - 0.04, 0.20, 0.12, tB],
      [0, tr[1] - 0.24, tr[2] - 0.10, 0.175, 0.22, tB],
      [0, tr[1] - 0.42, tr[2] - 0.10, 0.15, 0.34, tB],
      [0, tm[1] + 0.02, tm[2] + 0.02, 0.13, 0.46, [R.bTrunk, R.bTrunkMid, 0.5]],
      [0, tm[1] - 0.18, tm[2] + 0.04, 0.112, 0.58, tM],
      [0, tm[1] - 0.38, tm[2] + 0.00, 0.094, 0.70, tM],
      [0, tm[1] - 0.54, tm[2] - 0.08, 0.078, 0.82, tM],
      [0, tm[1] - 0.64, tm[2] - 0.18, 0.064, 0.92, tM],
      [0, tm[1] - 0.68, tm[2] - 0.27, 0.050, 1.0, tM]
    ];
    buildOrganicLoft(K, tpath.map(function (p) {
      return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[3] * 0.94, bone: p[5], tint: trunkTint(p[4]),
        mod: function (ang, t) { return 1 + 0.025 * Math.cos(t * 70); } };
    }), 28, { sub: 3, tile: MAM_COAT });
    /* two-fingered prehensile tip */
    setBone(K, R.bTrunkMid);
    var tipY = tm[1] - 0.68, tipZ = tm[2] - 0.27;
    buildOrganicLoft(K, [
      { c: [0, tipY + 0.03, tipZ + 0.02], rx: 0.030, ry: 0.022 },
      { c: [0, tipY + 0.07, tipZ - 0.06], rx: 0.022, ry: 0.016 },
      { c: [0, tipY + 0.08, tipZ - 0.12], rx: 0.006, ry: 0.005 }
    ], 10, { sub: 2, tile: 7, tint: hideCol });
    buildOrganicLoft(K, [
      { c: [0, tipY - 0.01, tipZ + 0.01], rx: 0.028, ry: 0.020 },
      { c: [0, tipY - 0.05, tipZ - 0.06], rx: 0.020, ry: 0.014 },
      { c: [0, tipY - 0.07, tipZ - 0.11], rx: 0.005, ry: 0.004 }
    ], 10, { sub: 2, tile: 7, tint: hideCol });
    out.trunk = K;

    out.legs = buildMammothLegs(R);
    return out;
  }

  function cuppedEar(H, x, y, z, sd) {
    /* small thick rounded furry ear, slightly cupped, sitting on the side of the head */
    var secs = [];
    var N = 7;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var prof = Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78));
      var w = 0.11 * prof + 0.025;
      var h = 0.15 * prof + 0.03;
      if (i === N) { w = 0.02; h = 0.025; }
      secs.push({
        c: [x + sd * t * 0.09, y - t * 0.05, z + t * 0.03],
        rx: w * 0.38, ry: h,
        n: 2.1,
        tint: 1.04
      });
    }
    buildOrganicLoft(H, secs, 18, { sub: 2, tile: MAM_COAT, up: [0, 1, 0] });
  }

  /* layered wavy fur curtains: flattened lofts hanging from the lower body */
  function furCurtain(B, x0, y0, z0, len, wid, nx, nz, tile, tint, phase, bone) {
    var secs = [];
    var N = 5;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var wave = Math.sin(t * 5.0 + phase) * 0.025 * t;
      var w = wid * (1 - 0.55 * t * t);
      secs.push({
        c: [x0 + nx * (0.02 * t + wave) , y0 - len * t, z0 + nz * (0.02 * t) + Math.sin(t * 4 + phase) * 0.012],
        rx: Math.max(0.006, w), ry: Math.max(0.004, 0.030 * (1 - 0.6 * t)),
        tint: tint * (1 - 0.18 * t),
        bone: bone
      });
    }
    buildOrganicLoft(B, secs, 8, { sub: 2, tile: tile, up: [nz, 0, -nx] });
  }
  function furCurtains(B, by) {
    function loop(scale, yoff, hang) {
      var pts = [];
      var N = 36;
      for (var i = 0; i <= N; i++) {
        var a = (i / N) * Math.PI * 2;
        var cx = Math.cos(a), sz = Math.sin(a);
        var rx = 0.56 * scale, rz = 0.92 * scale;
        var z = sz * rz + 0.08;
        var y = by - 0.34 + yoff - 0.06 * Math.max(0, sz);
        var hg = hang * (0.85 + 0.15 * Math.max(0, -sz));
        pts.push({ x: cx * rx, y: y, z: z, hang: hg });
      }
      return pts;
    }
    shaggySkirt(B, loop(1.0, 0.0, 0.62), { layers: 3, locks: 30, tile: MAM_COAT, tint: 1.0, gap: 0.024 });
    shaggySkirt(B, loop(0.96, -0.04, 0.50), { layers: 1, locks: 34, tile: MAM_SKIRT, tint: 0.84, phase: 0.5 });
    /* soft tapered locks breaking up the hem */
    for (var i = 0; i < 70; i++) {
      var a = (i / 70) * Math.PI * 2;
      var cx = Math.cos(a), sz = Math.sin(a);
      var x = cx * 0.60, z = sz * 0.96 + 0.08;
      var y = by - 0.62 - 0.10 * hash(i, 2, 8);
      var len = 0.22 + 0.16 * hash(i, 3, 4);
      lock(B, x, y, z, len, 0.028, cx * 0.04, sz * 0.03, i % 3 === 0 ? MAM_SKIRT : MAM_COAT, 0.86 + 0.16 * hash(i, 5, 2));
    }
  }

  function buildMammothLegs(R) {
    var B = new Bag();
    for (var i = 0; i < 4; i++) {
      var L = R.legs[i];
      var x = L.p[0], z = L.p[2], top = L.p[1];
      var rear = L.rear;
      setBone(B, L.bHip);
      var sx = x < 0 ? -1 : 1;
      /* ONE continuous loft from inside the body down to the padded foot */
      var P = [
        [x - sx * 0.02, top + 0.42, z + (rear ? 0.02 : -0.02), 0.20, 0.30],
        [x, top + 0.20, z, 0.235, 0.30],
        [x, top - 0.02, z, 0.225, 0.26],
        [x, top - 0.26, z + (rear ? 0.03 : -0.01), 0.20, 0.22],
        [x, top * 0.50, z + (rear ? 0.04 : 0.0), 0.178, 0.19],
        [x, 0.30, z, 0.168, 0.176],
        [x, 0.16, z - 0.005, 0.176, 0.19],
        [x, 0.07, z - 0.02, 0.196, 0.215],
        [x, 0.02, z - 0.02, 0.19, 0.21],
        [x, 0.0, z - 0.02, 0.15, 0.17]
      ];
      buildOrganicLoft(B, P.map(function (p, k) {
        return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4], n: k >= 7 ? 2.6 : 2.1,
          mod: function (ang) { var dn = Math.max(0, -Math.sin(ang)); return 1; },
          tint: function (ang) { var inner = Math.max(0, -Math.cos(ang) * sx); return (1 - 0.16 * inner) * (k >= 6 ? 0.9 : 1); } };
      }), 26, { sub: 3, tile: MAM_COAT, up: [0, 0, -1] });
      /* toenails: subtle dark recessed nails on the front of the foot */
      for (var tn = -1; tn <= 1; tn++) {
        buildOrganicLoft(B, [
          { c: [x + tn * 0.085, 0.075, z - 0.20], rx: 0.030, ry: 0.040 },
          { c: [x + tn * 0.088, 0.040, z - 0.222], rx: 0.028, ry: 0.034, tint: 0.95 },
          { c: [x + tn * 0.088, 0.012, z - 0.226], rx: 0.020, ry: 0.012, tint: 0.9 }
        ], 10, { sub: 2, tile: 12 });
      }
      /* soft shaggy fur around the upper leg */
      for (var fl = 0; fl < 14; fl++) {
        var fa = (fl / 14) * Math.PI * 2;
        var fx = Math.cos(fa), fz = Math.sin(fa);
        var ll = 0.30 + 0.14 * hash(fl, i, 9);
        lock(B, x + fx * 0.20, top - 0.04, z + fz * 0.22, ll, 0.040, fx * 0.05, fz * 0.05, MAM_COAT, 0.90 + 0.1 * hash(fl, i, 4));
      }
    }
    setBone(B, 0);
    return B;
  }

  /* ---------------- GIANT IRISH ELK (faces -Z) — unified organic lofts ----------------
     bones: 0 body, 1 head, 2 tail, 3 antlerL, 4 antlerR, 5..8 legs */
  function buildElk(R) {
    var out = {};
    var by = R.body[1];
    var bB = [R.bBody, -1, 0];
    var B = new Bag(); setBone(B, R.bBody);
    /* ONE continuous torso loft: rump -> flank -> ribcage -> high withers -> brisket, plus arched neck */
    var S = [
      [0.98, by + 0.02, 0.04, 0.05],
      [0.86, by + 0.04, 0.16, 0.19],
      [0.68, by + 0.05, 0.26, 0.29],
      [0.46, by + 0.04, 0.30, 0.32],
      [0.22, by + 0.03, 0.29, 0.31],
      [0.00, by + 0.03, 0.275, 0.30],
      [-0.20, by + 0.06, 0.29, 0.34],
      [-0.38, by + 0.11, 0.30, 0.39],
      [-0.52, by + 0.14, 0.27, 0.37],
      [-0.64, by + 0.12, 0.22, 0.30],
      [-0.72, by + 0.08, 0.17, 0.22]
    ];
    buildOrganicLoft(B, S.map(function (s, i) {
      return { c: [0, s[1], s[0]], rx: s[2], ry: s[3],
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang)), side = Math.abs(Math.cos(ang));
          var m = 1 + 0.03 * Math.pow(up, 6);
          if (i >= 5 && i <= 8) m += 0.06 * Math.pow(up, 3); /* withers ridge */
          if (i >= 3 && i <= 6) m += 0.035 * Math.pow(side, 3); /* ribcage */
          if (i >= 1 && i <= 3) m += 0.04 * Math.pow(side, 4) * (1 - up); /* haunch */
          m -= 0.06 * dn * dn;
          if (i >= 8) m += 0.04 * dn; /* brisket */
          return m;
        },
        tint: function (ang) { var dn = Math.max(0, -Math.sin(ang)); return 1 - 0.18 * dn * dn; } };
    }), 40, { sub: 4, tile: 0 });
    /* arched muscular neck rising from chest/shoulders to the head */
    var hd = R.head;
    buildOrganicLoft(B, [
      { c: [0, by + 0.02, -0.42], rx: 0.25, ry: 0.30 },
      { c: [0, by + 0.16, -0.54], rx: 0.21, ry: 0.26 },
      { c: [0, by + 0.34, -0.64], rx: 0.17, ry: 0.22 },
      { c: [0, by + 0.52, -0.73], rx: 0.145, ry: 0.185, tint: 0.96 },
      { c: [0, by + 0.70, -0.81], rx: 0.13, ry: 0.16, tint: 0.94 },
      { c: [hd[0], hd[1] - 0.02, hd[2] + 0.10], rx: 0.12, ry: 0.14, tint: 0.94 }
    ].map(function (s) {
      s.mod = function (ang) { var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang)); return 1 + 0.05 * up * up - 0.04 * dn; };
      return s;
    }), 32, { sub: 4, tile: 1 });
    /* neck mane / throat ruff: thick dark shaggy mane hugging the throat, warm tips */
    buildOrganicLoft(B, [
      { c: [0, by - 0.16, -0.50], rx: 0.20, ry: 0.16 },
      { c: [0, by + 0.02, -0.62], rx: 0.19, ry: 0.17 },
      { c: [0, by + 0.24, -0.72], rx: 0.16, ry: 0.15 },
      { c: [0, by + 0.46, -0.80], rx: 0.135, ry: 0.13 },
      { c: [0, by + 0.64, -0.86], rx: 0.11, ry: 0.10 },
      { c: [hd[0], hd[1] - 0.14, hd[2] + 0.12], rx: 0.08, ry: 0.07 }
    ].map(function (q, qi) {
      q.mod = function (ang) {
        var dn = Math.max(0, -Math.sin(ang));
        var lockw = Math.pow(Math.abs(Math.sin(ang * 5.0 + qi * 0.8)), 3);
        return 1 + 0.10 * dn * lockw + 0.06 * dn;
      };
      q.tint = function (ang) { var dn = Math.max(0, -Math.sin(ang)); return 0.92 + 0.22 * dn; };
      return q;
    }), 36, { sub: 3, tile: 1 });
    /* crest mane */
    for (var cr = 0; cr < 10; cr++) {
      var ct = cr / 9;
      lock(B, (cr % 2 ? 0.02 : -0.02), by + 0.40 + ct * 0.50, -0.46 - ct * 0.28, 0.09, 0.026, 0, 0.06, 1, 0.9);
    }
    /* tail */
    setBone(B, R.bTail);
    var tl = R.tail;
    buildOrganicLoft(B, [
      { c: [tl[0], tl[1] + 0.02, tl[2] - 0.04], rx: 0.055, ry: 0.05 },
      { c: [tl[0], tl[1] - 0.08, tl[2] + 0.04], rx: 0.05, ry: 0.045 },
      { c: [tl[0], tl[1] - 0.20, tl[2] + 0.06], rx: 0.03, ry: 0.028 },
      { c: [tl[0], tl[1] - 0.28, tl[2] + 0.05], rx: 0.006, ry: 0.006 }
    ], 12, { sub: 3, tile: 0 });
    setBone(B, R.bBody);
    out.body = B;

    /* head: anatomical multi-ring loft */
    var H = new Bag(); setBone(H, R.bHead);
    var hx = hd[0], hy = hd[1], hz = hd[2];
    var HS = [
      [0.20, 0.02, 0.10, 0.12],
      [0.08, 0.03, 0.125, 0.14],
      [-0.04, 0.03, 0.125, 0.135],
      [-0.14, 0.02, 0.112, 0.12],
      [-0.24, 0.005, 0.098, 0.108],
      [-0.34, -0.012, 0.090, 0.098],
      [-0.43, -0.028, 0.086, 0.088],
      [-0.50, -0.040, 0.080, 0.074],
      [-0.55, -0.048, 0.066, 0.058],
      [-0.575, -0.052, 0.040, 0.036]
    ];
    buildOrganicLoft(H, HS.map(function (s, i) {
      return { c: [hx, hy + s[1], hz + s[0]], rx: s[2], ry: s[3], n: i >= 6 ? 2.5 : 2.1,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang)), side = Math.abs(Math.cos(ang));
          var m = 1;
          if (i >= 2 && i <= 4) m += 0.06 * Math.pow(side, 3) * up; /* brow ridge */
          if (i >= 3 && i <= 5) m -= 0.05 * Math.pow(side, 4) * Math.max(0, up * 0.6 + 0.2) * (1 - up); /* eye orbit recess */
          if (i >= 4 && i <= 6) m += 0.04 * Math.pow(up, 3); /* roman nose bridge */
          if (i >= 3 && i <= 6) m += 0.05 * Math.pow(side, 2) * dn; /* cheek / jaw plane */
          if (i >= 7) m += 0.05 * side; /* broad muzzle */
          return m;
        },
        tint: function (ang) { var dn = Math.max(0, -Math.sin(ang)); return 1 - 0.12 * dn; } };
    }), 36, { sub: 3, tile: 0 });
    /* dark wet nose pad wrapping the blunt muzzle */
    buildOrganicLoft(H, [
      { c: [hx, hy - 0.046, hz - 0.53], rx: 0.070, ry: 0.056, n: 2.6 },
      { c: [hx, hy - 0.052, hz - 0.575], rx: 0.062, ry: 0.048, n: 2.6 },
      { c: [hx, hy - 0.056, hz - 0.595], rx: 0.036, ry: 0.028, n: 2.6 }
    ], 24, { sub: 2, tile: 15 });
    for (var s = -1; s <= 1; s += 2) {
      /* nostrils */
      buildOrganicLoft(H, [
        { c: [hx + s * 0.034, hy - 0.040, hz - 0.585], rx: 0.014, ry: 0.008 },
        { c: [hx + s * 0.036, hy - 0.040, hz - 0.598], rx: 0.010, ry: 0.006, tint: 0.35 }
      ], 10, { sub: 1, tile: 12 });
      /* deep-set eye inside dark eyelid socket */
      var ex = hx + s * 0.108, ey = hy + 0.052, ez = hz - 0.15;
      buildOrganicLoft(H, [
        { c: [ex - s * 0.02, ey, ez + 0.01], rx: 0.010, ry: 0.010 },
        { c: [ex + s * 0.004, ey, ez], rx: 0.036, ry: 0.028, tint: 0.5 },
        { c: [ex + s * 0.016, ey, ez - 0.004], rx: 0.024, ry: 0.020, tile: 13 },
        { c: [ex + s * 0.022, ey, ez - 0.004], rx: 0.003, ry: 0.003, tile: 13 }
      ], 14, { sub: 2, tile: 1 });
      /* cupped leaf-shaped ear angled back and outward */
      deerEar(H, hx + s * 0.11, hy + 0.12, hz + 0.05, s);
    }
    /* mouth cleft */
    buildOrganicLoft(H, [
      { c: [hx, hy - 0.088, hz - 0.40], rx: 0.05, ry: 0.006 },
      { c: [hx, hy - 0.092, hz - 0.52], rx: 0.052, ry: 0.006, tint: 0.6 },
      { c: [hx, hy - 0.090, hz - 0.57], rx: 0.03, ry: 0.004, tint: 0.5 }
    ], 10, { sub: 2, tile: 12 });
    out.head = H;

    /* antlers */
    var A = new Bag();
    for (var ai = 0; ai < 2; ai++) {
      var sg = ai ? 1 : -1;
      var ap = ai ? R.antlerR : R.antlerL;
      setBone(A, ai ? R.bAntR : R.bAntL);
      elkAntler(A, ap, sg);
    }
    out.antlers = A;

    out.legs = buildElkLegs(R);
    return out;
  }

  function deerEar(H, x, y, z, s) {
    var secs = [];
    var N = 7;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var w = 0.055 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) + 0.012;
      if (i === N) w = 0.006;
      secs.push({
        c: [x + s * (0.06 + t * 0.20), y + t * 0.16, z + t * 0.06 - Math.sin(t * Math.PI) * 0.01],
        rx: w, ry: 0.020 * (1 - t * 0.5) + 0.004,
        tint: function (ang) { return Math.sin(ang) > 0.3 ? 1.25 : 0.98; }
      });
    }
    buildOrganicLoft(H, secs, 14, { sub: 2, tile: 0, up: [0, 0, 1] });
  }

  function elkAntler(A, ap, sg) {
    var ax = ap[0], ay = ap[1], az = ap[2];
    var dark = [0.50, 0.40, 0.30], tan = [0.86, 0.76, 0.60], pale = [1.08, 1.02, 0.90];
    /* coronet burr */
    buildOrganicLoft(A, [
      { c: [ax, ay - 0.04, az], rx: 0.046, ry: 0.046, tint: dark },
      { c: [ax, ay + 0.02, az], rx: 0.060, ry: 0.060, tint: dark },
      { c: [ax, ay + 0.07, az], rx: 0.046, ry: 0.046, tint: [0.72, 0.66, 0.56] },
      { c: [ax + sg * 0.02, ay + 0.12, az + 0.01], rx: 0.044, ry: 0.044, tint: [0.80, 0.74, 0.64] }
    ], 16, { sub: 2, tile: 3 });
    /* beam sweeping outward, back and up */
    var beam = smoothPts([
      [ax, ay + 0.08, az, 0.046],
      [ax + sg * 0.16, ay + 0.14, az + 0.02, 0.044],
      [ax + sg * 0.32, ay + 0.22, az + 0.06, 0.042],
      [ax + sg * 0.46, ay + 0.30, az + 0.14, 0.040]
    ], 3);
    buildOrganicLoft(A, beam.map(function (p, k) { var f = k / (beam.length - 1); return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[3], tint: mixTint([0.78, 0.72, 0.62], tan, f) }; }), 16, { sub: 1, tile: 3 });
    /* brow tine: flattened small palm sweeping forward */
    var brow = smoothPts([
      [ax + sg * 0.05, ay + 0.10, az - 0.02, 0.030, 0.028],
      [ax + sg * 0.07, ay + 0.06, az - 0.16, 0.034, 0.028],
      [ax + sg * 0.06, ay + 0.04, az - 0.30, 0.024, 0.020],
      [ax + sg * 0.04, ay + 0.08, az - 0.42, 0.004, 0.003]
    ], 3);
    buildOrganicLoft(A, brow.map(function (p) { return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4], tint: tan }; }), 12, { sub: 1, tile: 3, up: [0, 1, 0] });

    /* cupped palmation: stations along a backward & upward arc; cross-section is a cupped lens */
    var s0 = [ax + sg * 0.42, ay + 0.29, az + 0.12], s1 = [ax + sg * 0.80, ay + 0.36, az + 0.56], s2 = [ax + sg * 0.86, ay + 0.66, az + 1.04];
    var N = 18, st = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, c = bez(s0, s1, s2, t);
      var ca = bez(s0, s1, s2, Math.max(0, t - 0.03)), cb = bez(s0, s1, s2, Math.min(1, t + 0.03));
      var Tg = norm3([cb[0] - ca[0], cb[1] - ca[1], cb[2] - ca[2]]);
      var Wv = [sg, 0, 0];
      var d = Wv[0] * Tg[0];
      Wv = norm3([Wv[0] - d * Tg[0], Wv[1] - d * Tg[1], Wv[2] - d * Tg[2]]);
      var Nv = norm3(cross3(Tg, Wv));
      if (Nv[1] < 0) Nv = [-Nv[0], -Nv[1], -Nv[2]];
      var hw = 0.05 + 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.65);
      if (i === N) hw = 0.03;
      st.push({ c: c, t: Tg, w: Wv, n: Nv, hw: hw, th: 0.050 - 0.016 * t, tt: t });
    }
    cuppedPalm(A, st, 26);
    function rim(S, sw) {
      var cup = 0.10 * S.hw;
      return [S.c[0] + S.w[0] * sw * S.hw * 0.92 + S.n[0] * cup, S.c[1] + S.w[1] * sw * S.hw * 0.92 + S.n[1] * cup, S.c[2] + S.w[2] * sw * S.hw * 0.92 + S.n[2] * cup];
    }
    /* long gracefully curved tines along the rim */
    var tines = [
      [3, 1, 0.26], [5, 1, 0.36], [7, 1, 0.44], [9, 1, 0.46], [11, 1, 0.42], [13, 1, 0.36], [15, 1, 0.28],
      [17, 0.3, 0.34], [17, -0.4, 0.26],
      [14, -1, 0.26], [11, -1, 0.24], [8, -1, 0.20]
    ];
    for (var ti = 0; ti < tines.length; ti++) {
      var S = st[tines[ti][0]], sw = tines[ti][1], len = tines[ti][2];
      var r0 = rim(S, sw);
      var dir = Math.abs(sw) < 0.5 ? S.t : norm3([S.w[0] * Math.sign(sw), S.w[1] * Math.sign(sw), S.w[2] * Math.sign(sw)]);
      var up = norm3([dir[0] * 0.5 + S.n[0] * 0.3, dir[1] * 0.5 + 0.9, dir[2] * 0.5 + S.n[2] * 0.3]);
      var p1 = [r0[0] + dir[0] * len * 0.45, r0[1] + dir[1] * len * 0.45 + len * 0.10, r0[2] + dir[2] * len * 0.45];
      var p2 = [r0[0] + (dir[0] * 0.55 + up[0] * 0.45) * len, r0[1] + (dir[1] * 0.55 + up[1] * 0.45) * len, r0[2] + (dir[2] * 0.55 + up[2] * 0.45) * len];
      var p3 = [p2[0] + up[0] * len * 0.25 - dir[0] * len * 0.05, p2[1] + up[1] * len * 0.25, p2[2] + up[2] * len * 0.25];
      var tp = smoothPts([[r0[0], r0[1], r0[2], 0.034], [p1[0], p1[1], p1[2], 0.026], [p2[0], p2[1], p2[2], 0.014], [p3[0], p3[1], p3[2], 0.0025]], 3);
      buildOrganicLoft(A, tp.map(function (p, k) { var f = k / (tp.length - 1); return { c: [p[0], p[1], p[2]], rx: Math.max(0.0015, p[3]), ry: Math.max(0.0015, p[3]), tint: mixTint(tan, pale, f) }; }), 10, { sub: 1, tile: 3 });
    }
  }

  /* cupped palmation surface: lens cross-section whose edges curl up along the normal */
  function cuppedPalm(A, st, seg) {
    var base = A.p.length / 3, n = st.length;
    for (var k = 0; k < n; k++) {
      var S = st[k];
      for (var side = 0; side < 2; side++) {
        for (var i = 0; i <= seg; i++) {
          var w = -1 + 2 * i / seg;
          var cup = 0.34 * S.hw * w * w;
          var thick = S.th * Math.sqrt(Math.max(0, 1 - w * w * 0.92));
          var off = cup + (side ? -thick : thick);
          var tone = 0.70 + 0.22 * S.tt - 0.16 * (1 - Math.abs(w));
          A.vert(S.c[0] + S.w[0] * w * S.hw + S.n[0] * off, S.c[1] + S.w[1] * w * S.hw + S.n[1] * off, S.c[2] + S.w[2] * w * S.hw + S.n[2] * off, 3, (w + 1) / 2, k / (n - 1), [tone, tone * 0.97, tone * 0.90]);
        }
      }
    }
    var stride = seg + 1;
    var layer = n * stride;
    for (var kk = 0; kk < n - 1; kk++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base + kk * stride + ii, b = a + stride;
        A.idx.push(a, a + 1, b, b, a + 1, b + 1);
        var a2 = base + layer + kk * stride + ii, b2 = a2 + stride;
        A.idx.push(a2, b2, a2 + 1, b2, b2 + 1, a2 + 1);
      }
    }
    /* rim edges */
    for (var kr = 0; kr < n - 1; kr++) {
      var t0 = base + kr * stride, t1 = t0 + stride;
      var u0 = base + layer + kr * stride, u1 = u0 + stride;
      A.idx.push(t0, u0, t1, t1, u0, u1);
      var e0 = t0 + seg, e1 = t1 + seg, f0 = u0 + seg, f1 = u1 + seg;
      A.idx.push(e0, e1, f0, e1, f1, f0);
    }
    /* end caps */
    for (var ec = 0; ec < seg; ec++) {
      var s0 = base + ec, s1 = base + layer + ec;
      A.idx.push(s0, s1, s0 + 1, s0 + 1, s1, s1 + 1);
      var q0 = base + (n - 1) * stride + ec, q1 = base + layer + (n - 1) * stride + ec;
      A.idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1);
    }
  }

  function buildElkLegs(R) {
    var B = new Bag();
    for (var i = 0; i < 4; i++) {
      var L = R.legs[i];
      var x = L.p[0], z = L.p[2], top = L.p[1];
      var rear = L.rear;
      var sx = x < 0 ? -1 : 1;
      setBone(B, L.bHip);
      var P;
      if (!rear) {
        P = [
          [x - sx * 0.02, top + 0.30, z + 0.02, 0.075, 0.13],
          [x, top + 0.12, z, 0.092, 0.13],
          [x, top - 0.08, z, 0.080, 0.105],
          [x, top - 0.30, z, 0.062, 0.076],
          [x, top * 0.52, z, 0.052, 0.060],
          [x, top * 0.40, z - 0.005, 0.044, 0.050],
          [x, top * 0.24, z, 0.038, 0.042],
          [x, 0.16, z, 0.036, 0.040],
          [x, 0.10, z - 0.004, 0.040, 0.046],
          [x, 0.06, z - 0.01, 0.044, 0.060]
        ];
      } else {
        P = [
          [x - sx * 0.02, top + 0.28, z - 0.02, 0.08, 0.15],
          [x, top + 0.10, z, 0.10, 0.16],
          [x, top - 0.10, z + 0.02, 0.086, 0.13],
          [x, top - 0.30, z + 0.05, 0.066, 0.09],
          [x, top * 0.55, z + 0.075, 0.052, 0.066],
          [x, top * 0.42, z + 0.05, 0.044, 0.052],
          [x, top * 0.26, z + 0.015, 0.037, 0.041],
          [x, 0.16, z, 0.035, 0.039],
          [x, 0.10, z - 0.004, 0.039, 0.045],
          [x, 0.06, z - 0.01, 0.043, 0.058]
        ];
      }
      buildOrganicLoft(B, P.map(function (p, k) {
        return { c: [p[0], p[1], p[2]], rx: p[3], ry: p[4],
          tint: function (ang) { var inner = Math.max(0, -Math.cos(ang) * sx); return 1 - 0.14 * inner; } };
      }), 22, { sub: 3, tile: 0, up: [0, 0, -1] });
      /* split cloven hoof */
      for (var c = -1; c <= 1; c += 2) {
        buildOrganicLoft(B, [
          { c: [x + c * 0.024, 0.070, z + 0.035], rx: 0.024, ry: 0.030, n: 2.4 },
          { c: [x + c * 0.026, 0.040, z - 0.010], rx: 0.026, ry: 0.040, n: 2.4 },
          { c: [x + c * 0.026, 0.016, z - 0.050], rx: 0.022, ry: 0.016, n: 2.4 },
          { c: [x + c * 0.024, 0.006, z - 0.070], rx: 0.012, ry: 0.006, n: 2.4 }
        ], 12, { sub: 2, tile: 12, up: [0, 1, 0] });
      }
      /* dew claws */
      for (var d = -1; d <= 1; d += 2) {
        buildOrganicLoft(B, [
          { c: [x + d * 0.022, 0.12, z + 0.045], rx: 0.014, ry: 0.016 },
          { c: [x + d * 0.024, 0.09, z + 0.060], rx: 0.006, ry: 0.007 }
        ], 8, { sub: 2, tile: 12 });
      }
    }
    setBone(B, 0);
    return B;
  }

  /* ---------------- GIANT CAVE HUNTSMAN (faces +Z) — unified organic lofts ---------------- */
  function localTip(root, obj, lx) {
    if (!_v2) _v2 = new T3.Vector3();
    _v2.set(lx, 0, 0);
    obj.localToWorld(_v2);
    root.worldToLocal(_v2);
    return [_v2.x, _v2.y, _v2.z];
  }
  var _v2 = null;
  function localTipZ(root, obj, lz) {
    if (!_v2) _v2 = new T3.Vector3();
    _v2.set(0, 0, lz);
    obj.localToWorld(_v2);
    root.worldToLocal(_v2);
    return [_v2.x, _v2.y, _v2.z];
  }
  function buildHuntsman(R) {
    var out = {};
    var ry = R.rigP[1];
    var B = new Bag(); setBone(B, R.bRig);
    /* flattened broad huntsman carapace with fovea and radiating furrows */
    buildOrganicLoft(B, [
      [-0.62, ry + 0.02, 0.40, 0.22],
      [-0.40, ry + 0.03, 0.74, 0.34],
      [-0.10, ry + 0.04, 0.96, 0.40],
      [0.25, ry + 0.04, 1.00, 0.40],
      [0.60, ry + 0.02, 0.96, 0.37],
      [0.95, ry - 0.01, 0.86, 0.32],
      [1.25, ry - 0.04, 0.68, 0.26],
      [1.50, ry - 0.07, 0.46, 0.19],
      [1.66, ry - 0.09, 0.22, 0.10]
    ].map(function (s, i) {
      return { c: [0, s[1], s[0]], rx: s[2], ry: s[3], n: 2.6,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang));
          var m = 1;
          /* central fovea groove */
          if (i >= 2 && i <= 4) m -= 0.16 * Math.pow(up, 8);
          /* radiating thoracic furrows */
          if (i >= 1 && i <= 5) { var f = Math.pow(Math.abs(Math.sin(ang * 3.0)), 8); m -= 0.09 * f * up; }
          /* ocular tubercle at the front */
          if (i >= 6) m += 0.16 * Math.pow(up, 3);
          return m;
        },
        tint: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var mottle = 0.92 + 0.10 * Math.sin(ang * 4 + i * 1.3);
          return mottle * (1 - 0.18 * dn) * (i >= 2 && i <= 4 && up > 0.9 ? 0.8 : 1);
        } };
    }), 44, { sub: 3, tile: 8 });
    /* elongated abdomen with dorsal heart-mark contour */
    buildOrganicLoft(B, [
      [-3.30, ry + 0.10, 0.08, 0.07],
      [-3.12, ry + 0.12, 0.36, 0.30],
      [-2.82, ry + 0.16, 0.68, 0.54],
      [-2.40, ry + 0.19, 0.90, 0.68],
      [-1.95, ry + 0.19, 0.98, 0.72],
      [-1.50, ry + 0.16, 0.92, 0.66],
      [-1.10, ry + 0.10, 0.72, 0.52],
      [-0.78, ry + 0.05, 0.46, 0.34],
      [-0.58, ry + 0.03, 0.26, 0.20]
    ].map(function (s, i) {
      return { c: [0, s[1], s[0]], rx: s[2], ry: s[3], n: 2.2,
        mod: function (ang) {
          var up = Math.max(0, Math.sin(ang));
          var m = 1;
          if (i >= 2 && i <= 5) m -= 0.08 * Math.pow(up, 6); /* heart-mark depression */
          return m;
        },
        tint: function (ang) {
          var up = Math.max(0, Math.sin(ang)), dn = Math.max(0, -Math.sin(ang));
          var band = 0.90 + 0.12 * Math.sin(i * 1.7 + Math.cos(ang) * 3.0);
          var heart = (i >= 2 && i <= 5 && up > 0.85) ? 0.78 : 1;
          return band * heart * (1 - 0.2 * dn);
        } };
    }), 44, { sub: 3, tile: 8 });
    /* spinnerets at rear */
    for (var sp = -1; sp <= 1; sp += 2) {
      buildOrganicLoft(B, [
        { c: [sp * 0.06, ry + 0.08, -3.26], rx: 0.035, ry: 0.03 },
        { c: [sp * 0.08, ry + 0.06, -3.42], rx: 0.022, ry: 0.02 },
        { c: [sp * 0.09, ry + 0.05, -3.50], rx: 0.006, ry: 0.006 }
      ], 8, { sub: 2, tile: 10 });
    }
    /* fine velvety setae over the abdomen and carapace */
    for (var tf = 0; tf < 220; tf++) {
      var back = tf < 130;
      var cz = back ? -1.95 : 0.5;
      var rx = back ? 0.94 : 0.92, ryy = back ? 0.68 : 0.38, rz = back ? 1.2 : 1.05;
      var u1 = hash(tf, 1, 5), u2 = hash(tf, 2, 6);
      var ph = u1 * Math.PI * 2;
      var along = (u2 - 0.5) * 1.7;
      var ny = Math.sin(ph);
      if (ny < -0.05) continue;
      var shrink = Math.sqrt(Math.max(0.05, 1 - along * along * 0.6));
      var bx = Math.cos(ph) * rx * shrink;
      var byy = ry + (back ? 0.18 : 0.03) + ny * ryy * shrink;
      var bz = cz + along * rz;
      var ox = Math.cos(ph), oy = ny;
      var hl = 0.10 + 0.08 * hash(tf, 3, 7);
      tube(B, [
        [bx - ox * 0.02, byy - oy * 0.02, bz, 0.012, 0.012],
        [bx + ox * hl * 0.4, byy + oy * hl * 0.4, bz - hl * 0.5, 0.007, 0.007],
        [bx + ox * hl * 0.7, byy + oy * hl * 0.7, bz - hl, 0.0015, 0.0015]
      ], 4, 10, 0.9 + 0.2 * hash(tf, 4, 8), true);
    }
    /* ocular tubercle with 8 tiny eyes in two curved rows */
    var eyes = [
      [-0.11, 0.12, 0.046], [0.11, 0.12, 0.046],
      [-0.27, 0.09, 0.038], [0.27, 0.09, 0.038],
      [-0.10, 0.02, 0.034], [0.10, 0.02, 0.034],
      [-0.30, -0.01, 0.032], [0.30, -0.01, 0.032]
    ];
    for (var e = 0; e < eyes.length; e++) {
      var exx = eyes[e][0], eyy = ry + 0.08 + eyes[e][1], ezz = 1.60 - Math.abs(exx) * 0.35;
      var er = eyes[e][2];
      buildOrganicLoft(B, [
        { c: [exx, eyy, ezz - 0.03], rx: er * 0.6, ry: er * 0.6 },
        { c: [exx, eyy, ezz], rx: er * 1.25, ry: er * 1.2, tint: 0.6 },
        { c: [exx, eyy, ezz + 0.02], rx: er, ry: er, tile: 13 },
        { c: [exx, eyy, ezz + 0.03], rx: er * 0.2, ry: er * 0.2, tile: 13 }
      ], 10, { sub: 2, tile: 8 });
    }
    /* massive downward-curving chelicerae with glossy fangs */
    for (var fs = -1; fs <= 1; fs += 2) {
      buildOrganicLoft(B, [
        { c: [fs * 0.20, ry - 0.10, 1.50], rx: 0.17, ry: 0.18 },
        { c: [fs * 0.21, ry - 0.30, 1.60], rx: 0.16, ry: 0.17 },
        { c: [fs * 0.20, ry - 0.50, 1.60], rx: 0.14, ry: 0.15, tint: 0.9 },
        { c: [fs * 0.18, ry - 0.64, 1.54], rx: 0.07, ry: 0.075, tint: 0.85 }
      ], 16, { sub: 3, tile: 10 });
      buildOrganicLoft(B, [
        { c: [fs * 0.18, ry - 0.62, 1.54], rx: 0.045, ry: 0.045 },
        { c: [fs * 0.14, ry - 0.78, 1.44], rx: 0.030, ry: 0.030 },
        { c: [fs * 0.10, ry - 0.88, 1.32], rx: 0.014, ry: 0.014 },
        { c: [fs * 0.08, ry - 0.92, 1.24], rx: 0.003, ry: 0.003 }
      ], 10, { sub: 3, tile: 12 });
    }
    out.body = B;

    /* legs: continuous organic segmented limbs following live joints */
    var LG = new Bag();
    for (var i = 0; i < 8; i++) {
      var L = R.legs[i];
      var tip = localTip(R.root, L.anObj, 1.6);
      if (tip[1] < 0.06) tip[1] = 0.06;
      var fem = L.fem, kn = L.kn, an = L.an, side = L.side;
      var coxa = [(fem[0] - side * 0.25), fem[1] + 0.02, fem[2]];
      var pts = [];
      function pushSeg(a, b, r0, r1, bone, jointEnd) {
        var n = 4;
        for (var k = 0; k <= n; k++) {
          var t = k / n;
          var rr = r0 + (r1 - r0) * t;
          /* knuckle flare near the end joint */
          if (jointEnd && t > 0.75) rr *= 1 + 0.22 * (t - 0.75) / 0.25;
          if (k === 0 && pts.length) rr *= 1.12;
          pts.push({ p: lerp3(a, b, t), r: rr, bone: bone, joint: (jointEnd && t > 0.8) || (k === 0 && pts.length > 1) });
        }
      }
      pushSeg(coxa, fem, 0.22, 0.24, [R.bRig, -1, 0], true);
      pushSeg(fem, kn, 0.24, 0.19, [L.bFem, -1, 0], true);
      pushSeg(kn, an, 0.19, 0.14, [L.bKn, -1, 0], true);
      pushSeg(an, tip, 0.13, 0.045, [L.bAn, -1, 0], false);
      buildOrganicLoft(LG, pts.map(function (q) {
        return { c: q.p, rx: q.r, ry: q.r * 0.94, bone: q.bone, tint: q.joint ? 0.72 : 1 };
      }), 16, { sub: 2, tile: 9 });
      /* claw tip */
      setBone(LG, L.bAn);
      buildOrganicLoft(LG, [
        { c: [tip[0], Math.max(0.0, tip[1]), tip[2]], rx: 0.034, ry: 0.03 },
        { c: [tip[0] + side * 0.01, Math.max(0.012, tip[1] - 0.03), tip[2] + 0.03], rx: 0.004, ry: 0.004 }
      ], 8, { sub: 1, tile: 12 });
      /* subtle tapered setae along the leg ridges */
      var segs = [[fem, kn, L.bFem, 0.16], [kn, an, L.bKn, 0.12]];
      for (var sg2 = 0; sg2 < segs.length; sg2++) {
        var a2 = segs[sg2][0], b2 = segs[sg2][1];
        setBone(LG, segs[sg2][2]);
        for (var br = 1; br <= 4; br++) {
          var f = br / 5;
          var px = a2[0] + (b2[0] - a2[0]) * f, py = a2[1] + (b2[1] - a2[1]) * f, pz = a2[2] + (b2[2] - a2[2]) * f;
          var rr2 = segs[sg2][3];
          tube(LG, [[px + side * rr2 * 0.6, py + rr2 * 0.6, pz, 0.010, 0.010], [px + side * (rr2 + 0.10), py + rr2 + 0.12, pz - 0.05, 0.005, 0.005], [px + side * (rr2 + 0.16), py + rr2 + 0.18, pz - 0.10, 0.001, 0.001]], 4, 10, 1, true);
        }
      }
    }
    out.legs = LG;

    /* substantial curved multi-segmented pedipalps */
    var PP = new Bag();
    for (var p = 0; p < 2; p++) {
      var P = R.palps[p];
      var tipP = P.tipObj ? localTipZ(R.root, P.tipObj, 0.62) : [P.tip[0], P.tip[1], P.tip[2] + 0.6];
      var sd = P.side;
      setBone(PP, P.bP);
      var mid1 = lerp3(P.p, P.tip, 0.5);
      buildOrganicLoft(PP, [
        { c: [P.p[0] - sd * 0.04, P.p[1] + 0.02, P.p[2] - 0.08], rx: 0.12, ry: 0.12 },
        { c: P.p, rx: 0.20, ry: 0.19, tint: 0.85 },
        { c: mid1, rx: 0.18, ry: 0.17 },
        { c: P.tip, rx: 0.18, ry: 0.17, tint: 0.82 }
      ], 16, { sub: 3, tile: 9 });
      setBone(PP, P.bT);
      var mid2 = lerp3(P.tip, tipP, 0.5);
      buildOrganicLoft(PP, [
        { c: P.tip, rx: 0.18, ry: 0.17, tint: 0.82 },
        { c: mid2, rx: 0.16, ry: 0.15 },
        { c: lerp3(mid2, tipP, 0.7), rx: 0.09, ry: 0.085 },
        { c: tipP, rx: 0.05, ry: 0.045, tint: 0.9 }
      ], 16, { sub: 3, tile: 10 });
      buildOrganicLoft(PP, [
        { c: tipP, rx: 0.05, ry: 0.045 },
        { c: [tipP[0] - sd * 0.02, tipP[1] - 0.04, tipP[2] + 0.08], rx: 0.006, ry: 0.006 }
      ], 8, { sub: 2, tile: 11 });
    }
    out.palps = PP;
    return out;
  }

  /* ---------------- rig discovery ---------------- */
  function byName(root, n) { return root.getObjectByName ? root.getObjectByName(n) : null; }
  function huntsmanParts(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    if (root.name && root.name.indexOf('wildlife_') === 0) return null;
    if (!(root.scale.x > 0.6 && root.scale.x < 1.6)) return null;
    var rig = null;
    for (var i = 0; i < root.children.length; i++) {
      var c = root.children[i];
      if (c.userData && c.userData.__hi373) continue;
      if (!c.isMesh && c.children && c.children.length >= 10) rig = c;
    }
    if (!rig) return null;
    var hips = [], palps = [], meshes = 0;
    for (var j = 0; j < rig.children.length; j++) {
      var k = rig.children[j];
      if (k.isMesh) { meshes++; continue; }
      /* leg chain: hip > yawG > fem > kn > an */
      var yaw = null;
      for (var q = 0; q < k.children.length; q++) if (!k.children[q].isMesh) yaw = k.children[q];
      if (!yaw) continue;
      var fem = null;
      for (var q2 = 0; q2 < yaw.children.length; q2++) if (!yaw.children[q2].isMesh) fem = yaw.children[q2];
      if (!fem) {
        /* palp: group with one mesh and one tip group */
        if (k.children.length === 2) palps.push(k);
        continue;
      }
      var kn = null;
      for (var q3 = 0; q3 < fem.children.length; q3++) if (!fem.children[q3].isMesh) kn = fem.children[q3];
      if (!kn) continue;
      var an = null;
      for (var q4 = 0; q4 < kn.children.length; q4++) if (!kn.children[q4].isMesh) an = kn.children[q4];
      if (!an) continue;
      hips.push({ hip: k, yaw: yaw, fem: fem, kn: kn, an: an });
    }
    if (hips.length !== 8 || palps.length !== 2 || meshes < 4) return null;
    hips.sort(function (a, b) { var sa = a.hip.position.x < 0 ? 0 : 1, sb = b.hip.position.x < 0 ? 0 : 1; return sa - sb || b.hip.position.z - a.hip.position.z; });
    palps.sort(function (a, b) { return a.position.x - b.position.x; });
    return { rig: rig, legs: hips, palps: palps };
  }
  function kindOfRoot(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    var nm = root.name;
    if (nm === 'wildlife_giant_irish_elk' && byName(root, 'antlerL') && byName(root, 'legFL')) return 'elk';
    if (nm === 'wildlife_woolly_mammoth' && byName(root, 'trunk') && byName(root, 'legFL')) return 'mammoth';
    if (huntsmanParts(root)) return 'huntsman';
    return null;
  }
  function rigQuad(root, kind) {
    root.updateMatrixWorld(true);
    var body = byName(root, 'body'), head = byName(root, 'head'), tail = byName(root, 'tail');
    if (!body || !head) return null;
    var R = { root: root, kind: kind, bones: [body], bBody: 0 };
    R.bones.push(head); R.bHead = 1;
    R.body = rel(root, body); R.head = rel(root, head);
    if (kind === 'elk') {
      if (!tail) return null;
      R.bones.push(tail); R.bTail = 2;
      var aL = byName(root, 'antlerL'), aR = byName(root, 'antlerR');
      if (!aL || !aR) return null;
      R.bones.push(aL); R.bAntL = 3;
      R.bones.push(aR); R.bAntR = 4;
      R.tail = rel(root, tail); R.antlerL = rel(root, aL); R.antlerR = rel(root, aR);
    } else {
      var tr = byName(root, 'trunk'), tm = byName(root, 'trunkMid');
      if (!tr || !tm || !tail) return null;
      R.bones.push(tr); R.bTrunk = 2;
      R.bones.push(tm); R.bTrunkMid = 3;
      R.bones.push(tail); R.bTail = 4;
      R.trunk = rel(root, tr); R.trunkMid = rel(root, tm); R.tail = rel(root, tail);
    }
    var nm = ['legFL', 'legFR', 'legBL', 'legBR'];
    R.legs = [];
    for (var i = 0; i < 4; i++) {
      var lg = byName(root, nm[i]); if (!lg) return null;
      R.bones.push(lg);
      R.legs.push({ p: rel(root, lg), bHip: R.bones.length - 1, rear: i >= 2 });
    }
    return R;
  }
  function rigHunt(root) {
    var P = huntsmanParts(root);
    if (!P) return null;
    root.updateMatrixWorld(true);
    var R = { root: root, kind: 'huntsman', bones: [P.rig], bRig: 0, legs: [], palps: [], rig: P.rig };
    R.rigP = rel(root, P.rig);
    for (var i = 0; i < 8; i++) {
      var L = P.legs[i];
      var b0 = R.bones.length; R.bones.push(L.fem);
      var b1 = R.bones.length; R.bones.push(L.kn);
      var b2 = R.bones.length; R.bones.push(L.an);
      R.legs.push({ fem: rel(root, L.fem), kn: rel(root, L.kn), an: rel(root, L.an), bFem: b0, bKn: b1, bAn: b2, anObj: L.an, side: L.hip.position.x < 0 ? -1 : 1 });
    }
    for (var p = 0; p < 2; p++) {
      var pp = P.palps[p];
      var tip = null;
      for (var c = 0; c < pp.children.length; c++) if (!pp.children[c].isMesh) tip = pp.children[c];
      var pb = R.bones.length; R.bones.push(pp);
      var tb = pb;
      if (tip) { R.bones.push(tip); tb = R.bones.length - 1; }
      R.palps.push({ p: rel(root, pp), tip: tip ? rel(root, tip) : rel(root, pp), bP: pb, bT: tb, tipObj: tip, side: pp.position.x < 0 ? -1 : 1 });
    }
    return R;
  }

  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }

  var CACHE = {};
  function mark(o) { o.userData.__hi373 = 1; o.name = o.name || 'hi373'; o.frustumCulled = false; return o; }

  function buildFor(kind, root) {
    var R = kind === 'huntsman' ? rigHunt(root) : rigQuad(root, kind);
    if (!R) return null;
    /* huntsman geometry follows the live leg pose, so it is built per root */
    var built = kind === 'huntsman' ? null : CACHE[kind];
    if (!built) {
      var p = kind === 'elk' ? buildElk(R) : kind === 'mammoth' ? buildMammoth(R) : buildHuntsman(R);
      var names = kind === 'elk' ? ['body', 'head', 'antlers', 'legs'] : kind === 'mammoth' ? ['body', 'head', 'trunk', 'legs'] : ['body', 'legs', 'palps'];
      built = { names: names, geos: names.map(function (n) { return geoOf(p[n]); }) };
      if (kind !== 'huntsman') CACHE[kind] = built;
    }
    return { R: R, built: built };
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
      var prev = root.userData && root.userData.__hi373rec;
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
        sm.name = 'hi373_' + kind + '_' + info.built.names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      root.userData.__hi373rec = rec;
      root.userData.__hi373kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__hi373rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }

  function isOurs(o) { return !!(o.userData && o.userData.__hi373); }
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
    if (rec.root.userData.__hi373rec === rec) { delete rec.root.userData.__hi373rec; delete rec.root.userData.__hi373kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__hi373) return;
    var k = o.parent ? kindOfRoot(o) : null;
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__hi373rec) { hideOthers(p.userData.__hi373rec); return; }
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

  /* preview rigs matching the in-game pivot layouts */
  U.buildPreview = function (kind) {
    var mat = new T3.MeshPhongMaterial({ color: 0x888888 });
    function mesh(par, geo, x, y, z) { var m = new T3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
    if (kind === 'huntsman') {
      var g = new T3.Group(), rig = new T3.Group(); g.add(rig);
      rig.position.y = 1.7;
      mesh(rig, new T3.BoxGeometry(1.9, 0.9, 2.0), 0, 0, 0.6);
      mesh(rig, new T3.BoxGeometry(1.9, 1.15, 2.6), 0, 0.15, -1.75);
      mesh(rig, new T3.BoxGeometry(1.0, 0.06, 0.08), 0, -0.2, 1.62);
      for (var e = 0; e < 8; e++) mesh(rig, new T3.BoxGeometry(0.14, 0.14, 0.05), (e % 2 ? 1 : -1) * (0.18 + (e >> 1) * 0.2), 0.32, 1.61);
      for (var f = -1; f <= 1; f += 2) mesh(rig, new T3.BoxGeometry(0.22, 0.55, 0.22), f * 0.3, -0.45, 1.55);
      for (var s = -1; s <= 1; s += 2) {
        var p = new T3.Group(); p.position.set(s * 0.55, -0.15, 1.6); rig.add(p);
        mesh(p, new T3.BoxGeometry(0.18, 0.18, 0.8), 0, 0, 0.4);
        var b = new T3.Group(); b.position.z = 0.8; p.add(b);
        mesh(b, new T3.BoxGeometry(0.16, 0.16, 0.6), 0, 0, 0.3);
        p.rotation.x = -0.6; p.rotation.y = -s * 0.15; b.rotation.x = 0.9;
      }
      var rows = [[1.3, 0.55], [0.75, 0.2], [0.25, -0.35], [-0.2, -1.0]];
      var F = 2.6, Tb = 2.9, Mt = 1.6;
      for (var k = 0; k < 4; k++) for (var sd = -1; sd <= 1; sd += 2) {
        var hip = new T3.Group(); hip.position.set(sd * 0.85, -0.05, rows[k][0]); rig.add(hip);
        var yawG = new T3.Group(); hip.add(yawG);
        var fem = new T3.Group(); yawG.add(fem); mesh(fem, new T3.BoxGeometry(F, 0.32, 0.32), F / 2, 0, 0);
        var kn = new T3.Group(); kn.position.x = F; fem.add(kn); mesh(kn, new T3.BoxGeometry(0.42, 0.42, 0.42)); mesh(kn, new T3.BoxGeometry(Tb, 0.27, 0.27), Tb / 2, 0, 0);
        var an = new T3.Group(); an.position.x = Tb; kn.add(an); mesh(an, new T3.BoxGeometry(Mt, 0.2, 0.2), Mt / 2, 0, 0);
        yawG.rotation.y = sd > 0 ? -rows[k][1] : Math.PI + rows[k][1];
        var reach = 3.6 + (k === 0 ? 0.6 : k === 3 ? 0.4 : 0);
        var d = reach, yy = -(rig.position.y + hip.position.y);
        var ax = d - Mt * 0.35, ay = yy + Mt * 0.94;
        var Dd = Math.max(0.5, Math.min(F + Tb - 0.05, Math.sqrt(ax * ax + ay * ay)));
        var a1 = Math.atan2(ay, ax) + Math.acos(Math.max(-1, Math.min(1, (F * F + Dd * Dd - Tb * Tb) / (2 * F * Dd))));
        var a2 = -Math.PI + Math.acos(Math.max(-1, Math.min(1, (F * F + Tb * Tb - Dd * Dd) / (2 * F * Tb))));
        fem.rotation.z = a1; kn.rotation.z = a2; an.rotation.z = -1.22 - (a1 + a2);
      }
      return g;
    }
    var lay = {
      elk: { name: 'wildlife_giant_irish_elk', body: [0, 1.22, 0], head: [0, 0.86, -0.86], tail: [0, 0.08, 0.80], ant: true, legs: { legFL: [-0.22, 1.08, -0.46], legFR: [0.22, 1.08, -0.46], legBL: [-0.22, 1.08, 0.48], legBR: [0.22, 1.08, 0.48] } },
      mammoth: { name: 'wildlife_woolly_mammoth', body: [0, 1.45, 0], head: [0, 0.38, -1.04], trunk: [0, -0.14, -0.62], trunkMid: [0, -0.52, -0.11], tail: [0, -0.04, 0.98], legs: { legFL: [-0.40, 1.05, -0.54], legFR: [0.40, 1.05, -0.54], legBL: [-0.38, 0.96, 0.60], legBR: [0.38, 0.96, 0.60] } }
    }[kind];
    if (!lay) return null;
    var q = new T3.Group(); q.name = lay.name;
    function part(par, nm, pos) { var o = new T3.Group(); o.name = nm; o.position.set(pos[0], pos[1], pos[2]); par.add(o); mesh(o, new T3.BoxGeometry(0.2, 0.2, 0.2)); return o; }
    var body = part(q, 'body', lay.body);
    var head = part(body, 'head', lay.head);
    if (lay.trunk) { var tr = part(head, 'trunk', lay.trunk); part(tr, 'trunkMid', lay.trunkMid); }
    if (lay.ant) { part(head, 'antlerL', [-0.09, 0.16, -0.02]); part(head, 'antlerR', [0.09, 0.16, -0.02]); }
    part(body, 'tail', lay.tail);
    for (var lk in lay.legs) part(q, lk, lay.legs[lk]);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
