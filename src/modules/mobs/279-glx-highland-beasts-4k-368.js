
/* GLX-HIGHLAND-BEASTS-4K-368 (Modelz): 4K Scottish Highland animal sculpt pass.
   Highland Cow (the native shaggy Highland coo mob), Scottish Blackface Sheep, and Red Deer Stag.
   Audit of game.html: sheep and the native coo use the sculpted B8b ani templates (sheepTemplate / native template)
   plus HD glTF (sheep2, native HD) when SET.hd is on; red deer is built by glx-scottish-wildlife-335 and rebuilt by
   the faceted glx-wildlife-4k-338 sculpt, with a glx-glb-all21-hd overlay. No separate cow, horse or goat mob is spawned.
   This pass hides the older meshes and overlays while it is on (restored by the off-switch) and attaches a smooth
   4K sculpt bound to the existing animated pivots, so walk / graze / knee animations keep driving it.
   All new meshes hang on the mob root, so the far-distance LOD swap (full hidden, lod shown) never hides them.
   Strictly additive. Off-switches: ?noHighlandBeasts368=1, window.__noHighlandBeasts368, localStorage.glen_nohighlandbeasts368 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function highlandBeasts368(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nohighlandbeasts368') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noHighlandBeasts368 || /[?&]noHighlandBeasts368=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__highlandBeasts368 = { ver: '368', on: 0, off: 0, upgraded: 0, byKind: { coo: 0, sheep: 0, red_deer: 0 }, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;
  /* native shaggy Highland coo kind, matched by letters */
  var NK = String.fromCharCode(104, 97, 103, 103, 105, 115);

  /* ---------------- shared 512 atlas: 4x4 tiles of 128 ---------------- */
  var TEX = null;
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  /* tiles: 0 russet Highland coat, 1 pale horn, 2 dark hoof, 3 ivory wool, 4 charcoal Blackface,
     5 reddish deer coat, 6 pale deer rump, 7 amber eye, 8 light ginger tips, 9 muzzle / nose,
     10 antler, 11 wool shade, 12 near black, 13 warm belly, 14 dark ginger shade, 15 deer shade */
  var TILE = [
    [172, 92, 38], [222, 208, 176], [38, 32, 28], [236, 230, 214],
    [44, 40, 40], [166, 98, 52], [224, 208, 178], [214, 150, 48],
    [214, 146, 78], [92, 66, 56], [196, 180, 148], [196, 186, 166],
    [18, 16, 16], [206, 140, 80], [118, 58, 24], [120, 66, 36]
  ];
  function makeTex() {
    if (TEX) return TEX;
    var S = 512, T = 128;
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
        if (tile === 0 || tile === 8 || tile === 14 || tile === 13) {
          /* long shaggy locks: vertical wavy strands */
          var wave = Math.sin(lx * 0.42 + noise(lx * 0.06, ly * 0.03, 2) * 7.0);
          var lock = noise(lx * 0.11, ly * 0.025, 4);
          k = wave * 0.13 + (lock - 0.5) * 0.42 + (fine - 0.5) * 0.12;
          if (wave > 0.86) k += 0.10;
        } else if (tile === 3 || tile === 11) {
          /* tight wool curls */
          var curl = noise(lx * 0.16, ly * 0.16, 6);
          var curl2 = noise(lx * 0.38 + 3, ly * 0.38, 8);
          k = (curl - 0.5) * 0.34 + (curl2 - 0.5) * 0.22 + (fine - 0.5) * 0.08;
        } else if (tile === 4 || tile === 12) {
          var sh = noise(lx * 0.5, ly * 0.08, 5);
          k = (sh - 0.5) * 0.30 + (fine - 0.5) * 0.10;
        } else if (tile === 5 || tile === 15 || tile === 6) {
          var hair = noise(lx * 0.7, ly * 0.10, 3);
          k = (hair - 0.5) * 0.26 + (fine - 0.5) * 0.10;
          if (tile === 6) { var sp = hash(Math.floor(lx / 3), Math.floor(ly / 3), 21); if (sp > 0.93) k += 0.12; }
        } else if (tile === 1 || tile === 10) {
          /* horn / antler growth ridges */
          var ridge = Math.sin(ly * 0.55 + noise(lx * 0.05, ly * 0.05, 9) * 2.0);
          var streak = noise(lx * 0.08, ly * 0.6, 12);
          k = ridge * 0.10 + (streak - 0.5) * 0.22;
        } else if (tile === 2 || tile === 9) {
          k = (noise(lx * 0.2, ly * 0.2, 5) - 0.5) * 0.35 + (fine - 0.5) * 0.08;
        } else if (tile === 7) {
          var cx = lx - 64, cy = ly - 64;
          var rr = Math.sqrt(cx * cx + cy * cy) / 64;
          if (Math.abs(cx) < 7 && Math.abs(cy) < 40) { r = 10; g = 8; b = 6; }
          else if (rr > 0.86) { r *= 0.35; g *= 0.35; b *= 0.35; }
          else { var fib = noise(Math.atan2(cy, cx) * 7, rr * 6, 9); r *= 0.82 + fib * 0.36; g *= 0.82 + fib * 0.36; b *= 0.82 + fib * 0.36; }
          if (cx < -14 && cy < -14 && cx * cx + cy * cy < 1500 && cx > -34) { r = 250; g = 246; b = 230; }
          k = 0;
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
    TEX = { map: t, bump: bump };
    return TEX;
  }
  var MAT = null;
  function matFor() {
    if (MAT) return MAT;
    var tx = makeTex();
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.014, shininess: 9, specular: 0x1c1c1c, vertexColors: true });
    MAT.userData.__hb368 = 1;
    return MAT;
  }

  /* ---------------- geometry bag (skinned) ---------------- */
  function Bag() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = []; this.bone = 0; this.bone2 = -1; this.mix = 0; }
  function tileUV(tile, u, v) {
    var tx = tile % 4, ty = Math.floor(tile / 4);
    var pad = 0.02;
    u = pad + u * (1 - 2 * pad); v = pad + v * (1 - 2 * pad);
    return [(tx * 128 + u * 128) / 512, 1 - (ty * 128 + (1 - v) * 128) / 512];
  }
  Bag.prototype.vert = function (x, y, z, tile, u, v, tint, boneOverride, mixOverride) {
    this.p.push(x, y, z);
    var q = tileUV(tile, u, v);
    this.uv.push(q[0], q[1]);
    var t = tint == null ? 1 : tint;
    this.c.push(t, t, t);
    var b0 = boneOverride == null ? this.bone : boneOverride;
    var b1 = this.bone2, m = mixOverride == null ? this.mix : mixOverride;
    if (b1 < 0 || m <= 0) { b1 = 0; m = 0; }
    this.si.push(b0, b1, 0, 0);
    this.sw.push(1 - m, m, 0, 0);
    return this.p.length / 3 - 1;
  };
  function setBone(B, b, b2, mix) { B.bone = b; B.bone2 = b2 == null ? -1 : b2; B.mix = mix || 0; }

  /* ellipsoid; rot = [rx, rz] */
  function ellipsoid(B, cx, cy, cz, rx, ry, rz, seg, rings, tile, tint, fn, rot) {
    var base = B.p.length / 3;
    var crx = rot ? Math.cos(rot[0]) : 1, srx = rot ? Math.sin(rot[0]) : 0;
    var crz = rot && rot[1] ? Math.cos(rot[1]) : 1, srz = rot && rot[1] ? Math.sin(rot[1]) : 0;
    for (var j = 0; j <= rings; j++) {
      var v = j / rings, ph = v * Math.PI;
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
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
        B.idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  /* non-flipping tapered tube along pts [[x,y,z,rx,rz]] */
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
    /* smooth continuous normals across duplicated ring seams (tube equator / UV seam) */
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

  /* ---------------- rig helpers ---------------- */
  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }
  function byName(root, n) { return root.getObjectByName ? root.getObjectByName(n) : null; }

  /* cloven hoof: two toes with a split, sitting flush at y = sole */
  function hoof(B, x, z, w, h, fwd, tile) {
    for (var s = -1; s <= 1; s += 2) {
      ellipsoid(B, x + s * w * 0.52, h * 0.5, z + fwd * w * 0.25, w * 0.50, h * 0.5, w * 1.05, 8, 5, tile, 1, function (nx, ny, nz) {
        return nz > 0 ? 1 - 0.18 * nz : 1;
      });
    }
  }

  /* ---------------- HIGHLAND COW ---------------- */
  function buildCoo(R) {
    var body = R.body, head = R.head, tail = R.tail;
    var bb = R.bBody, bh = R.bHead, bt = R.bTail;
    var out = {};
    var B = new Bag(); setBone(B, bb);
    /* deep shaggy barrel */
    loftZ(B, [
      [-0.60, 0, 0.52, 0.10, 0.10],
      [-0.50, 0, 0.52, 0.27, 0.22],
      [-0.30, 0, 0.52, 0.35, 0.26],
      [-0.05, 0, 0.52, 0.37, 0.27],
      [0.20, 0, 0.53, 0.37, 0.28],
      [0.38, 0, 0.55, 0.30, 0.26],
      [0.48, 0, 0.56, 0.18, 0.18]
    ], 22, 0, function (k, u) { var under = Math.max(0, -Math.sin(u * Math.PI * 2)); return 1 - under * 0.12; });
    /* hanging skirt locks around the lower body */
    for (var ring = 0; ring < 2; ring++) {
      var n = ring ? 16 : 18;
      for (var i = 0; i < n; i++) {
        var a = (i + ring * 0.5) / n * Math.PI * 2;
        var px = Math.sin(a) * 0.345, pz = Math.cos(a) * 0.47;
        if (Math.cos(a) > 0.75) continue;
        var top = ring ? 0.47 : 0.38;
        var len = 0.085 + ((i * 7 + ring * 3) % 5) * 0.012;
        ellipsoid(B, px, top - len * 0.45, pz, 0.050, len, 0.030, 6, 5, (i + ring) % 3 === 0 ? 14 : 0, (i % 2) ? 0.95 : 1.04, null, [Math.cos(a) * 0.25, -Math.sin(a) * 0.25]);
      }
    }
    /* shoulder and haunch locks */
    /* shaggy coat: overlapping draped ginger fur locks hanging along the back, spine, shoulders and upper flanks */
    function furLock(x, y, z, len, w, dir, tile, tint) {
      /* dir: sideways lean; locks hang down and slightly backward like long Highland fur */
      tube(B, [
        [x, y, z, w * 0.55, w * 0.45],
        [x + dir * len * 0.25, y - len * 0.45, z + len * 0.10, w, w * 0.55],
        [x + dir * len * 0.55, y - len * 0.85, z + len * 0.16, w * 0.75, w * 0.40],
        [x + dir * len * 0.75, y - len * 1.05, z + len * 0.18, w * 0.18, w * 0.12]
      ], 6, tile, tint, true);
    }
    for (var bl = 0; bl < 11; bl++) {
      var bz = -0.52 + bl * 0.095;
      var topY = 0.52 + 0.27 * Math.sqrt(Math.max(0, 1 - Math.pow(bz / 0.64, 2)));
      for (var bs = -1; bs <= 1; bs += 2) {
        /* spine-side locks draping outward over the back */
        furLock(bs * 0.05, topY + 0.035, bz, 0.10 + (bl % 3) * 0.012, 0.046, bs * 1.15, bl % 3 === 0 ? 8 : 0, bl % 2 ? 1.06 : 1.0);
        /* raised ridge locks lying along the spine so the top of the back reads shaggy */
        ellipsoid(B, bs * 0.045, topY + 0.018, bz + 0.02, 0.055, 0.028, 0.075, 7, 5, bl % 2 ? 8 : 0, bl % 2 ? 1.05 : 0.99, null, [-0.2, bs * 0.5]);
        /* locks covering the smooth band between the spine and the upper flank */
        furLock(bs * 0.15, topY + 0.02, bz + 0.02, 0.20 + (bl % 2) * 0.02, 0.050, bs * 0.55, bl % 2 ? 0 : 8, bl % 2 ? 1.04 : 0.97);
        furLock(bs * 0.24, topY - 0.06, bz + 0.06, 0.18 + (bl % 3) * 0.012, 0.048, bs * 0.35, (bl + 1) % 2 ? 8 : 0, 1.0);
        /* upper flank locks */
        var ux = bs * 0.22, uy = 0.52 + 0.27 * Math.sqrt(Math.max(0, 1 - (0.22 / 0.37) * (0.22 / 0.37) - Math.pow(bz / 0.64, 2))) ;
        if (!isFinite(uy)) uy = 0.66;
        furLock(ux, uy + 0.01, bz + 0.045, 0.13 + (bl % 2) * 0.02, 0.042, bs, (bl + 1) % 3 === 0 ? 8 : 0, bl % 2 ? 0.97 : 1.03);
        /* mid flank locks overlapping the upper row */
        furLock(bs * 0.335, 0.60, bz, 0.14 + (bl % 3) * 0.012, 0.040, bs * 0.35, bl % 3 === 1 ? 14 : 0, bl % 2 ? 1.02 : 0.96);
      }
    }
    /* overlapping draped locks across the upper back on both sides */
    for (var ub = 0; ub < 12; ub++) {
      var uz = -0.55 + ub * 0.085;
      for (var us = -1; us <= 1; us += 2) {
        furLock(us * 0.12, 0.80, uz, 0.16, 0.046, us * 0.45, ub % 2 ? 8 : 0, ub % 2 ? 1.03 : 0.97);
        furLock(us * 0.23, 0.74, uz + 0.04, 0.17, 0.044, us * 0.30, ub % 3 === 0 ? 8 : 0, 1.0);
      }
    }
    for (var nb = 0; nb < 12; nb++) {
      var nz2 = -0.54 + nb * 0.085;
      for (var ns = -1; ns <= 1; ns += 2) {
        furLock(ns * 0.30, 0.70, nz2, 0.18, 0.046, ns * 0.15, nb % 2 ? 0 : 8, nb % 2 ? 1.02 : 0.96);
        furLock(ns * 0.34, 0.62, nz2 + 0.04, 0.16, 0.042, ns * 0.08, nb % 3 ? 8 : 0, 1.0);
      }
    }
    for (var mb = 0; mb < 12; mb++) {
      var mz2 = -0.52 + mb * 0.085;
      for (var msd = -1; msd <= 1; msd += 2) furLock(msd * 0.26, 0.765, mz2 + 0.02, 0.15, 0.046, msd * 0.25, mb % 2 ? 8 : 0, mb % 2 ? 1.03 : 0.97);
    }
    /* shoulder locks draping over the front */
    for (var sh = -3; sh <= 3; sh++) furLock(sh * 0.075, 0.72 - Math.abs(sh) * 0.025, 0.40, 0.13, 0.038, sh * 0.25, sh % 2 ? 8 : 0, 1.0);
    out.body = B;

    var H = new Bag(); setBone(H, bh);
    var hx = head[0], hy = head[1], hz = head[2];
    /* skull */
    ellipsoid(H, hx, hy + 0.02, hz + 0.02, 0.19, 0.18, 0.20, 18, 12, 0, 1);
    /* broad muzzle */
    ellipsoid(H, hx, hy - 0.07, hz + 0.22, 0.125, 0.095, 0.12, 16, 10, 9, 1.05, function (nx, ny, nz) { return nz > 0 ? 1.0 : 0.92; });
    ellipsoid(H, hx, hy - 0.065, hz + 0.325, 0.112, 0.078, 0.035, 14, 8, 9, 0.9);
    for (var s = -1; s <= 1; s += 2) {
      ellipsoid(H, hx + s * 0.048, hy - 0.055, hz + 0.352, 0.020, 0.013, 0.012, 8, 5, 12, 1);
      /* eyes under the fringe */
      ellipsoid(H, hx + s * 0.165, hy + 0.035, hz + 0.105, 0.030, 0.028, 0.026, 10, 7, 7, 1);
      /* ears */
      ellipsoid(H, hx + s * 0.235, hy + 0.03, hz - 0.02, 0.095, 0.035, 0.050, 10, 6, 0, 0.95, null, [0, s * 0.35]);
      /* sweeping pale horns: out, up, forward, pale tips */
      var hp = [];
      for (var q = 0; q <= 9; q++) {
        var t = q / 9;
        var xx = hx + s * (0.15 + 0.30 * Math.sin(t * 1.35));
        var yy = hy + 0.12 + 0.30 * t * t - 0.02 * Math.sin(t * 3.14);
        var zz = hz - 0.02 + 0.10 * t * t * t;
        var rr = 0.040 * (1 - t) + 0.006;
        hp.push([xx, yy, zz, rr, rr]);
      }
      tube(H, hp, 10, 1, function (k) { return k >= 7 ? 1.12 : 1 - k * 0.015; }, true);
    }
    /* forehead fringe (dossan): locks rooted in the crown, sweeping forward and draping over the brow */
    for (var f = 0; f < 11; f++) {
      var fx = (f - 5) * 0.031;
      var fl = 0.22 + (f % 3) * 0.02 - Math.abs(f - 5) * 0.010;
      ellipsoid(H, hx + fx, hy + 0.17 - fl * 0.30, hz + 0.13 + Math.abs(fx) * 0.10, 0.027, fl * 0.62, 0.030, 6, 5, f % 2 ? 8 : 0, f % 2 ? 1.04 : 0.97, null, [-0.75, 0]);
    }
    for (var f2 = 0; f2 < 7; f2++) {
      ellipsoid(H, hx + (f2 - 3) * 0.040, hy + 0.20, hz + 0.06, 0.030, 0.045, 0.060, 6, 5, f2 % 2 ? 0 : 8, 1.0, null, [-1.1, 0]);
    }
    /* cheek locks */
    for (var c = -1; c <= 1; c += 2) ellipsoid(H, hx + c * 0.17, hy - 0.08, hz + 0.02, 0.035, 0.10, 0.06, 7, 5, 0, 0.95);
    out.head = H;

    var Tl = new Bag(); setBone(Tl, bt);
    tube(Tl, [
      [tail[0], tail[1], tail[2], 0.030, 0.030],
      [tail[0], tail[1] - 0.14, tail[2] - 0.05, 0.026, 0.026],
      [tail[0], tail[1] - 0.28, tail[2] - 0.07, 0.022, 0.022]
    ], 8, 0, 0.95, true);
    ellipsoid(Tl, tail[0], tail[1] - 0.33, tail[2] - 0.075, 0.055, 0.075, 0.050, 9, 7, 14, 1);
    out.tail = Tl;
    out.legs = buildLegs(R, { top: 0.060, knee: 0.046, mid: 0.038, ank: 0.034, hoofW: 0.046, hoofH: 0.050, tile: 0, lowTile: 14, feather: true });
    return out;
  }

  /* ---------------- SCOTTISH BLACKFACE SHEEP ---------------- */
  function buildSheep(R) {
    var head = R.head, tail = R.tail;
    var out = {};
    var B = new Bag(); setBone(B, R.bBody);
    function wool(nx, ny, nz) {
      var c = Math.sin(nx * 17 + nz * 5) * Math.sin(ny * 15 + nz * 13) * Math.sin(nz * 19 + nx * 3);
      return 1 + 0.045 * c;
    }
    /* put the wool barrel UV seam underneath the belly, out of sight from the side */
    tube.phase = -Math.PI / 2;
    loftZ(B, [
      [-0.68, 0, 0.84, 0.12, 0.13],
      [-0.58, 0, 0.84, 0.33, 0.31],
      [-0.36, 0, 0.83, 0.43, 0.38],
      [-0.06, 0, 0.82, 0.45, 0.39],
      [0.22, 0, 0.83, 0.45, 0.40],
      [0.42, 0, 0.85, 0.41, 0.38],
      [0.56, 0, 0.86, 0.33, 0.32],
      [0.64, 0, 0.87, 0.20, 0.21],
      [0.68, 0, 0.88, 0.06, 0.07]
    ], 28, 3, function (k, u) { var th = u * Math.PI * 2; var under = Math.max(0, -Math.sin(th)); var c = Math.sin(k * 2.3 + u * 40) * Math.sin(u * 57 + k); return (1 - under * 0.03) * (1 + 0.025 * c); });
    tube.phase = 0;
    /* solid woolly chest filling the front of the torso up to the neck */
    ellipsoid(B, 0, 0.84, 0.50, 0.36, 0.36, 0.22, 20, 14, 3, 1.0, wool);
    /* full woolly neck ruff rising from the chest and joining the head solidly */
    ellipsoid(B, 0, 1.00, 0.50, 0.27, 0.25, 0.22, 18, 12, 3, 1.02, wool);
    ellipsoid(B, 0, 1.06, 0.42, 0.24, 0.22, 0.20, 16, 12, 3, 1.0, wool);
    /* overlapping, deeply embedded fleece lobes: shallow rounded bumps that stay part of one continuous coat */
    function lobe(ang, z, size, tile, tint) {
      /* ang: 0 = top, +-PI/2 = flanks, PI = belly; radius of the barrel at this z */
      var rx = 0.445, ry = 0.39, cy = 0.83;
      var sx = Math.sin(ang), sy = Math.cos(ang);
      var px = sx * rx * 0.86, py = cy + sy * ry * 0.86;
      /* flatten along the outward normal so each lobe is a shallow swell of the coat */
      var out = size * 0.55;
      ellipsoid(B, px, py, z, size * 1.45, size * 1.45, size * 1.6, 8, 6, tile, tint, function (nx, ny, nz) {
        var w = wool(nx, ny, nz);
        var radial = nx * sx + ny * sy;
        return radial > 0 ? w * (0.55 + 0.45 * (1 - radial)) : w;
      }, null);
    }
    for (var row = 0; row < 4; row++) {
      var ang = [-2.25, -1.35, 1.35, 2.25][row];
      for (var sgn2 = -1; sgn2 <= 1; sgn2 += 2) {
        for (var i = 0; i < 7; i++) {
          var z = -0.50 + i * 0.16 + (row % 2) * 0.08;
          if (z > 0.50) continue;
          lobe(sgn2 * Math.abs(ang) * (ang < 0 ? -1 : 1), z, 0.062, 3, row % 2 ? 1.01 : 0.99);
        }
      }
    }
    for (var t2 = 0; t2 < 8; t2++) {
      var zz = -0.50 + t2 * 0.14;
      lobe((t2 % 2) ? 0.32 : -0.32, zz, 0.070, 3, 1.04);
    }
    /* fleece lobes straddling the flank midline so the wool crosses it seamlessly */
    for (var ml = 0; ml < 8; ml++) {
      var mz = -0.52 + ml * 0.14;
      for (var ms = -1; ms <= 1; ms += 2) lobe(ms * (Math.PI / 2) + ((ml % 2) ? 0.12 : -0.12), mz + 0.06, 0.066, 3, 1.0);
    }
    /* chest ruff bumps */
    for (var cb = -2; cb <= 2; cb++) ellipsoid(B, cb * 0.11, 0.80 - Math.abs(cb) * 0.02, 0.66 - Math.abs(cb) * 0.02, 0.075, 0.075, 0.055, 8, 6, 3, 1.02, wool);
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hx = head[0], hy = head[1], hz = head[2];
    /* wool collar around the neck, overlapping the body ruff */
    ellipsoid(H, hx, hy - 0.04, hz - 0.08, 0.19, 0.18, 0.16, 16, 12, 3, 1, wool);
    /* short, rounded Blackface head carried forward out of the wool ruff */
    ellipsoid(H, hx, hy + 0.03, hz + 0.12, 0.112, 0.112, 0.13, 16, 12, 4, 1);
    tube(H, [
      [hx, hy + 0.02, hz + 0.14, 0.100, 0.098],
      [hx, hy - 0.02, hz + 0.23, 0.090, 0.086],
      [hx, hy - 0.05, hz + 0.30, 0.080, 0.072]
    ], 16, 4, 1, true);
    /* rounded sheep muzzle and curved nose */
    ellipsoid(H, hx, hy - 0.055, hz + 0.315, 0.080, 0.064, 0.058, 16, 10, 4, 0.96, function (nx, ny, nz) { return ny > 0.25 ? 1 + 0.08 * ny : 1; });
    ellipsoid(H, hx, hy - 0.062, hz + 0.362, 0.056, 0.042, 0.030, 14, 9, 12, 1);
    for (var nn = -1; nn <= 1; nn += 2) ellipsoid(H, hx + nn * 0.028, hy - 0.056, hz + 0.379, 0.011, 0.006, 0.006, 6, 4, 12, 0.6);
    /* jaw under the muzzle */
    ellipsoid(H, hx, hy - 0.105, hz + 0.25, 0.068, 0.042, 0.11, 12, 8, 4, 0.88);
    /* wool cap on the poll */
    ellipsoid(H, hx, hy + 0.17, hz + 0.00, 0.135, 0.075, 0.12, 12, 8, 3, 1.02, wool);
    for (var e = -1; e <= 1; e += 2) {
      /* warm amber eyes */
      ellipsoid(H, hx + e * 0.104, hy + 0.035, hz + 0.19, 0.024, 0.022, 0.018, 9, 6, 7, 1);
      /* dark drooping ears tucked just below the spiral horns, sticking out past the wool */
      ellipsoid(H, hx + e * 0.17, hy - 0.035, hz + 0.02, 0.085, 0.022, 0.036, 10, 6, 4, 0.95, null, [0.55, e * 0.6]);
      /* curved ridged ram horn built from overlapping beads so the spiral never pinches; kept outside the wool */
      for (var q = 0; q <= 40; q++) {
        var t = q / 40, an = -0.9 + t * Math.PI * 1.85, r = 0.135 * (1 - 0.22 * t);
        var rr = 0.050 * (1 - 0.62 * t) + 0.008;
        var ridge = 1 + 0.06 * Math.sin(q * 0.9);
        ellipsoid(H, hx + e * (0.13 + 0.17 * t), hy + 0.13 + Math.cos(an) * r, hz + 0.16 - Math.sin(an) * r * 0.8, rr * ridge, rr * ridge, rr * ridge, 8, 6, 1, 0.94 + 0.05 * (q % 2));
      }
    }
    out.head = H;

    var Tl = new Bag(); setBone(Tl, R.bTail);
    ellipsoid(Tl, tail[0], tail[1] - 0.12, tail[2] - 0.02, 0.065, 0.14, 0.055, 9, 7, 3, 1, wool);
    out.tail = Tl;
    out.legs = buildLegs(R, { top: 0.040, knee: 0.031, mid: 0.026, ank: 0.023, hoofW: 0.034, hoofH: 0.046, tile: 4, lowTile: 4, woolCap: true });
    return out;
  }

  /* ---------------- RED DEER STAG (faces -Z) ---------------- */
  function buildDeer(R) {
    var head = R.head, tail = R.tail, body = R.body;
    var out = {};
    var B = new Bag(); setBone(B, R.bBody);
    var by = body[1];
    loftZ(B, [
      [0.70, 0, by + 0.06, 0.09, 0.10],
      [0.58, 0, by + 0.06, 0.22, 0.25],
      [0.40, 0, by + 0.06, 0.28, 0.30],
      [0.22, 0, by + 0.05, 0.26, 0.28],
      [0.02, 0, by + 0.05, 0.225, 0.25],
      [-0.18, 0, by + 0.06, 0.25, 0.28],
      [-0.34, 0, by + 0.08, 0.28, 0.33],
      [-0.48, 0, by + 0.09, 0.25, 0.30],
      [-0.58, 0, by + 0.12, 0.15, 0.18]
    ], 26, 5, function (k, u) { var under = Math.max(0, -Math.sin(u * Math.PI * 2)); return 1 - under * 0.06; });
    /* raised withers and muscular shoulders at the front */
    ellipsoid(B, 0, by + 0.30, -0.36, 0.17, 0.13, 0.20, 14, 10, 5, 1.0);
    for (var shd = -1; shd <= 1; shd += 2) ellipsoid(B, shd * 0.20, by + 0.02, -0.34, 0.10, 0.22, 0.17, 12, 9, 5, 0.98);
    /* curved muscular haunches */
    for (var hq = -1; hq <= 1; hq += 2) ellipsoid(B, hq * 0.17, by + 0.04, 0.36, 0.12, 0.25, 0.24, 14, 10, 5, 0.98);
    /* lighter rump patch */
    ellipsoid(B, 0, by + 0.05, 0.60, 0.17, 0.19, 0.10, 14, 10, 6, 1);
    /* long neck rising forward to the head */
    /* shoulder / chest mass blending the neck base into the torso */
    ellipsoid(B, 0, by + 0.08, -0.42, 0.27, 0.31, 0.28, 18, 12, 5, 1);
    ellipsoid(B, 0, by + 0.20, -0.50, 0.20, 0.22, 0.20, 16, 10, 5, 1);
    tube(B, [
      [0, by + 0.04, -0.36, 0.19, 0.21],
      [0, by + 0.10, -0.46, 0.17, 0.19],
      [0, by + 0.26, -0.56, 0.135, 0.15],
      [0, by + 0.44, -0.66, 0.112, 0.122],
      [0, by + 0.62, -0.74, 0.100, 0.105]
    ], 16, 5, 1, true);
    /* throat mane */
    for (var m = 0; m < 5; m++) ellipsoid(B, 0, by + 0.20 + m * 0.085, -0.50 - m * 0.045 - 0.10, 0.045, 0.07, 0.035, 7, 5, 15, 0.95);
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hx = head[0], hy = head[1], hz = head[2];
    tube(H, [
      [hx, hy + 0.03, hz + 0.10, 0.110, 0.114],
      [hx, hy + 0.02, hz - 0.06, 0.106, 0.110],
      [hx, hy - 0.005, hz - 0.19, 0.088, 0.088],
      [hx, hy - 0.025, hz - 0.29, 0.080, 0.074],
      [hx, hy - 0.032, hz - 0.34, 0.074, 0.064]
    ], 16, 5, 1, true);
    /* rounded deer nose */
    ellipsoid(H, hx, hy - 0.034, hz - 0.345, 0.076, 0.058, 0.050, 14, 9, 5, 0.96);
    ellipsoid(H, hx, hy - 0.044, hz - 0.392, 0.060, 0.044, 0.020, 12, 7, 12, 1);
    for (var ns = -1; ns <= 1; ns += 2) ellipsoid(H, hx + ns * 0.028, hy - 0.034, hz - 0.408, 0.011, 0.007, 0.006, 6, 4, 12, 0.55);
    /* fuller jawline and cheeks */
    ellipsoid(H, hx, hy - 0.085, hz - 0.24, 0.058, 0.040, 0.13, 12, 8, 5, 0.92);
    for (var ck = -1; ck <= 1; ck += 2) ellipsoid(H, hx + ck * 0.075, hy - 0.01, hz - 0.10, 0.045, 0.060, 0.085, 10, 7, 5, 0.98);
    for (var s = -1; s <= 1; s += 2) {
      ellipsoid(H, hx + s * 0.092, hy + 0.05, hz - 0.08, 0.020, 0.022, 0.022, 8, 6, 7, 0.8);
      ellipsoid(H, hx + s * 0.15, hy + 0.15, hz + 0.02, 0.040, 0.115, 0.055, 9, 6, 5, 1, null, [-0.25, s * 0.75]);
      ellipsoid(H, hx + s * 0.158, hy + 0.15, hz + 0.005, 0.022, 0.080, 0.030, 7, 5, 6, 1, null, [-0.25, s * 0.75]);
      /* branching antlers: main beam + brow, bez, trez, crown */
      var sg = s;
      function P(x, y, z, r) { return [hx + sg * x, hy + y, hz + z, r, r]; }
      tube(H, [P(0.07, 0.10, 0.0, 0.034), P(0.09, 0.17, 0.0, 0.030), P(0.16, 0.32, 0.05, 0.026), P(0.25, 0.48, 0.10, 0.022), P(0.33, 0.64, 0.12, 0.018), P(0.38, 0.80, 0.09, 0.012), P(0.39, 0.90, 0.05, 0.004)], 8, 10, 1, true);
      tube(H, [P(0.09, 0.20, 0.0, 0.020), P(0.10, 0.22, -0.12, 0.014), P(0.10, 0.30, -0.24, 0.004)], 6, 10, 1.04, true);
      tube(H, [P(0.15, 0.31, 0.04, 0.018), P(0.18, 0.36, -0.07, 0.012), P(0.19, 0.45, -0.17, 0.004)], 6, 10, 1.04, true);
      tube(H, [P(0.25, 0.48, 0.10, 0.017), P(0.29, 0.55, 0.0, 0.011), P(0.30, 0.65, -0.09, 0.004)], 6, 10, 1.04, true);
      tube(H, [P(0.34, 0.68, 0.11, 0.015), P(0.31, 0.80, 0.19, 0.010), P(0.28, 0.90, 0.24, 0.004)], 6, 10, 1.06, true);
      tube(H, [P(0.37, 0.78, 0.10, 0.013), P(0.44, 0.86, 0.14, 0.008), P(0.48, 0.93, 0.17, 0.003)], 6, 10, 1.06, true);
    }
    out.head = H;

    var Tl = new Bag(); setBone(Tl, R.bTail);
    ellipsoid(Tl, tail[0], tail[1] - 0.05, tail[2] + 0.04, 0.045, 0.085, 0.040, 8, 6, 6, 1);
    out.tail = Tl;
    out.legs = buildLegs(R, { top: 0.046, knee: 0.032, mid: 0.026, ank: 0.022, hoofW: 0.032, hoofH: 0.046, tile: 5, lowTile: 15, deer: true });
    return out;
  }

  /* slim tapered legs from the real hip / knee pivots down to the ground plane */
  function buildLegs(R, o) {
    var B = new Bag();
    for (var i = 0; i < 4; i++) {
      var L = R.legs[i];
      var hip = L.p, kneeY = L.kneeY;
      var hb = L.bHip, kb = L.bKnee < 0 ? L.bHip : L.bKnee;
      var x = hip[0], z = hip[2], top = hip[1];
      var sole = 0.0;
      var hoofTop = sole + o.hoofH;
      var rear = L.rear;
      /* upper limb: blends into shoulder / haunch, tapers to the knee */
      setBone(B, hb);
      ellipsoid(B, x, top - 0.02, z + (rear ? -0.01 : 0.01), o.top * 1.35, o.top * 2.1, o.top * 1.7, 12, 8, o.tile, rear ? 0.97 : 1);
      var knee = kneeY;
      tube(B, [
        [x, top + 0.02, z, o.top * 1.05, o.top * 1.2],
        [x, top - (top - knee) * 0.45, z, o.top * 0.92, o.top * 1.0],
        [x, knee + 0.02, z + (rear ? -0.012 : 0.004), o.knee, o.knee * 1.05],
        [x, knee - 0.03, z + (rear ? -0.018 : 0.0), o.knee * 0.98, o.knee]
      ], 10, o.tile, 1, true);
      if (o.woolCap) ellipsoid(B, x, top - 0.05, z, o.top * 1.9, 0.075, o.top * 2.0, 9, 6, 3, 1);
      if (o.feather) ellipsoid(B, x, top - 0.10, z, o.top * 1.45, 0.10, o.top * 1.6, 9, 6, 14, 0.96);
      /* lower limb weighted to the knee pivot, slim cannon to the hoof */
      setBone(B, hb, kb, 0);
      var lowerTile = o.lowTile;
      var hockZ = (o.deer && rear) ? 0.07 : 0;
      tube(B, [
        [x, knee + 0.01, z + (rear ? -0.014 : 0), o.knee * 0.96, o.knee],
        [x, knee - (knee - hoofTop) * 0.35, z + hockZ, o.mid * (o.deer && rear ? 1.12 : 1), o.mid * 1.02 * (o.deer && rear ? 1.25 : 1)],
        [x, hoofTop + 0.03, z, o.ank, o.ank * 1.02],
        [x, hoofTop - 0.005, z, o.ank * 1.05, o.ank * 1.1]
      ], 10, lowerTile, 1, true, function () { return [hb, kb === hb ? 0 : 1]; });
      setBone(B, kb);
      hoof(B, x, z, o.hoofW, o.hoofH, R.fwd, 2);
    }
    setBone(B, 0);
    return B;
  }

  /* ---------------- discovery ---------------- */
  function kindOfRoot(root) {
    if (!root || !root.isObject3D) return null;
    if (root.name === 'wildlife_red_deer' && byName(root, 'legFL') && byName(root, 'antlerL')) return 'red_deer';
    var full = null;
    for (var i = 0; i < root.children.length; i++) if (root.children[i].name === 'full') full = root.children[i];
    if (!full) return null;
    if (!byName(full, 'leg0') || !byName(full, 'head')) return null;
    if (byName(full, 'fleece')) return 'sheep';
    if (byName(full, 'fringe')) return 'coo';
    return null;
  }
  function rigOf(root, kind) {
    root.updateMatrixWorld(true);
    var R = { root: root, kind: kind, bones: [], legs: [] };
    if (kind === 'red_deer') {
      var body = byName(root, 'body'), head = byName(root, 'head'), tail = byName(root, 'tail');
      if (!body || !head || !tail) return null;
      R.bones.push(root); R.bBody = 0;
      R.bones.push(head); R.bHead = 1;
      R.bones.push(tail); R.bTail = 2;
      R.body = rel(root, body); R.head = rel(root, head); R.tail = rel(root, tail);
      var nm = ['legFL', 'legFR', 'legBL', 'legBR'];
      for (var i = 0; i < 4; i++) {
        var lg = byName(root, nm[i]); if (!lg) return null;
        R.bones.push(lg);
        var p = rel(root, lg);
        R.legs.push({ p: p, kneeY: p[1] * 0.52, bHip: R.bones.length - 1, bKnee: -1, rear: i >= 2, obj: lg });
      }
      R.fwd = -1;
      return R;
    }
    var full = null;
    for (var c = 0; c < root.children.length; c++) if (root.children[c].name === 'full') full = root.children[c];
    if (!full) return null;
    var hd = byName(full, 'head'), tl = byName(full, 'tail');
    if (!hd || !tl) return null;
    var anchor = kind === 'coo' ? (byName(full, 'body') || full) : full;
    R.bones.push(anchor); R.bBody = 0;
    R.bones.push(hd); R.bHead = 1;
    R.bones.push(tl); R.bTail = 2;
    R.body = rel(root, anchor); R.head = rel(root, hd); R.tail = rel(root, tl);
    for (var j = 0; j < 4; j++) {
      var l = byName(full, 'leg' + j); if (!l) return null;
      var k = byName(l, 'leg' + j + 'k');
      R.bones.push(l); var bi = R.bones.length - 1;
      var ki = -1;
      if (k) { R.bones.push(k); ki = R.bones.length - 1; }
      var lp = rel(root, l);
      var ky = k ? rel(root, k)[1] : lp[1] * 0.5;
      R.legs.push({ p: lp, kneeY: ky, bHip: bi, bKnee: ki, rear: lp[2] * 1 < 0, obj: l });
    }
    R.fwd = 1;
    R.full = full;
    return R;
  }

  var CACHE = {};
  function mark(o) { o.userData.__hb368 = 1; o.name = o.name || 'hb368'; o.frustumCulled = false; return o; }

  function upgradeRoot(root, hint) {
    try {
      if (!root) return false;
      var kind = hint || kindOfRoot(root);
      if (!kind) return false;
      var prev = root.userData && root.userData.__hb368rec;
      if (prev) {
        if (prev.added.length && prev.added[0].parent) return false;
        removeRec(prev);
      }
      var R = rigOf(root, kind);
      if (!R) return false;
      var built = CACHE[kind];
      if (!built) {
        var parts = kind === 'coo' ? buildCoo(R) : kind === 'sheep' ? buildSheep(R) : buildDeer(R);
        if (kind === 'coo') {
          /* Highland Cow scaled up about the ground plane so it stands clearly bigger than the sheep; hooves stay at y = 0 */
          var CS = 1.5;
          ['body', 'head', 'tail', 'legs'].forEach(function (pk) {
            var PB = parts[pk];
            for (var pi = 0; pi < PB.p.length; pi++) PB.p[pi] *= CS;
          });
        }
        built = CACHE[kind] = { body: geoOf(parts.body), head: geoOf(parts.head), tail: geoOf(parts.tail), legs: geoOf(parts.legs) };
      }
      var mat = matFor();
      var rec = { root: root, kind: kind, hidden: [], added: [], prevOBR: root.onBeforeRender, stack: [] };
      root.updateMatrixWorld(true);
      var skel = new T3.Skeleton(R.bones);
      var names = ['body', 'head', 'tail', 'legs'];
      for (var n = 0; n < 4; n++) {
        var sm = mark(new T3.SkinnedMesh(built[names[n]], mat));
        sm.name = 'hb368_' + kind + '_' + names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      root.userData.__hb368rec = rec;
      root.userData.__hb368kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__hb368rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }

  function isOurs(o) { return !!(o.userData && o.userData.__hb368); }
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
    if (rec.root.userData.__hb368rec === rec) { delete rec.root.userData.__hb368rec; delete rec.root.userData.__hb368kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  /* ---------------- discovery hook ---------------- */
  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__hb368) return;
    var k = kindOfRoot(o);
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__hb368rec) { hideOthers(p.userData.__hb368rec); return; }
      var pk = kindOfRoot(p);
      if (pk) { upgradeRoot(p, pk); return; }
      p = p.parent; depth++;
    }
    if (o.children && o.children.length && o.children.length < 60) {
      for (var i = 0; i < o.children.length; i++) {
        var c = o.children[i];
        var ck = c.isObject3D ? kindOfRoot(c) : null;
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

  /* preview rigs with the exact pivot layout of the game templates, for proof renders */
  U.buildPreview = function (kind) {
    var g = new T3.Group();
    var mat = new T3.MeshLambertMaterial({ color: 0x888888 });
    function mesh(par, geo, x, y, z) { var m = new T3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
    if (kind === 'red_deer') {
      g.name = 'wildlife_red_deer';
      var body = new T3.Group(); body.name = 'body'; body.position.set(0, 0.98, 0); g.add(body);
      mesh(body, new T3.SphereGeometry(0.44, 9, 6), 0, 0.04, 0);
      var head = new T3.Group(); head.name = 'head'; head.position.set(0, 0.64, -0.74); body.add(head);
      mesh(head, new T3.SphereGeometry(0.17, 7, 5));
      ['antlerL', 'antlerR'].forEach(function (nm, i) { var a = new T3.Group(); a.name = nm; a.position.set((i ? 1 : -1) * 0.08, 0.15, -0.02); head.add(a); mesh(a, new T3.CylinderGeometry(0.02, 0.03, 0.4, 6)); });
      var nm = ['legFL', 'legFR', 'legBL', 'legBR'], ps = [[-0.18, 0.86, -0.42], [0.18, 0.86, -0.42], [-0.18, 0.88, 0.46], [0.18, 0.88, 0.46]];
      for (var i = 0; i < 4; i++) { var l = new T3.Group(); l.name = nm[i]; l.position.set(ps[i][0], ps[i][1], ps[i][2]); g.add(l); mesh(l, new T3.CylinderGeometry(0.06, 0.04, ps[i][1], 7), 0, -ps[i][1] / 2, 0); }
      var tail = new T3.Group(); tail.name = 'tail'; tail.position.set(0, 0.06, 0.64); body.add(tail);
      mesh(tail, new T3.ConeGeometry(0.06, 0.18, 5));
    } else {
      var full = new T3.Group(); full.name = 'full'; g.add(full);
      var lod = new T3.Group(); lod.name = 'lod'; lod.visible = false; g.add(lod);
      function leg(n, x, y, z, up) { var hip = new T3.Group(); hip.name = n; hip.position.set(x, y, z); full.add(hip); mesh(hip, new T3.CylinderGeometry(0.05, 0.04, up, 8), 0, -up / 2, 0); var kn = new T3.Group(); kn.name = n + 'k'; kn.position.y = -up; hip.add(kn); mesh(kn, new T3.CylinderGeometry(0.04, 0.03, up, 8), 0, -up / 2, 0); }
      if (kind === 'sheep') {
        var fl = new T3.Group(); fl.name = 'fleece'; full.add(fl); mesh(fl, new T3.SphereGeometry(0.45, 10, 8), 0, 0.84, 0);
        var t2 = new T3.Group(); t2.name = 'tail'; t2.position.set(0, 0.95, -0.64); full.add(t2);
        var h2 = new T3.Group(); h2.name = 'head'; h2.position.set(0, 0.98, 0.46); full.add(h2); mesh(h2, new T3.SphereGeometry(0.15, 8, 6));
        [['leg0', -0.17, 0.38], ['leg1', 0.17, 0.38], ['leg2', 0.19, -0.4], ['leg3', -0.19, -0.4]].forEach(function (d) { leg(d[0], d[1], 0.66, d[2], 0.32); });
      } else {
        var bd = new T3.Group(); bd.name = 'body'; bd.position.y = 0.46; full.add(bd); mesh(bd, new T3.SphereGeometry(0.42, 10, 8));
        var fr = new T3.Group(); fr.name = 'fringe'; bd.add(fr);
        var h3 = new T3.Group(); h3.name = 'head'; h3.position.set(0, 0.6, 0.44); full.add(h3); mesh(h3, new T3.SphereGeometry(0.2, 8, 6));
        var t3 = new T3.Group(); t3.name = 'tail'; t3.position.set(0, 0.52, -0.5); full.add(t3);
        [['leg0', -0.2, 0.2, 0.3], ['leg1', 0.2, 0.2, 0.22], ['leg2', 0.2, -0.17, 0.22], ['leg3', -0.2, -0.17, 0.3]].forEach(function (d) { leg(d[0], d[1], d[3], d[2], d[3] * 0.5); });
      }
    }
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
