
/* GLX-WOODLAND-4K-370 (Modelz): 4K Scottish Highland woodland and loch wildlife sculpt pass.
   Wild Boar (wildlife_wild_boar), Highland Brown Bear (wildlife_brown_bear), and Highland Mallard Duck (pond duck rig).
   Audit of game.html on origin/main: the remaining spawned creatures not covered by 366 (bosses), 367 (wolf, collie, black cat),
   368 (Highland cow, Blackface sheep, red deer stag) or 369 (draugr, skeleton, cave spider) include the forest wild boar and brown bear
   from glx-scottish-wildlife-335 (rebuilt by the later wildlife passes, with a glx-glb-all21-hd overlay) and the pond duck
   (sculpted ani template plus optional HD glTF). The red fox appears only in habitat tables and culling lists and is never built or spawned.
   This pass hides the older meshes and late overlays while it is on (restored by the off-switch) and attaches smooth skinned
   sculpts on the creature root bound to the existing animated pivots (body, head, tail, legs, wings are never moved).
   Strictly additive. Off-switches: ?noWoodland370=1, window.__noWoodland370, localStorage.glen_nowoodland370 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function woodland370(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nowoodland370') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noWoodland370 || /[?&]noWoodland370=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__woodland370 = { ver: '370', on: 0, off: 0, upgraded: 0, byKind: { wild_boar: 0, brown_bear: 0, duck: 0 }, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;


  /* ---------------- shared 512 atlas: 4x4 tiles of 128 ---------------- */
  var TEX = null;
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s) { return noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15; }
  /* tiles: 0 boar coarse bristle, 1 boar dark dorsal mane, 2 boar lighter belly, 3 snout / nose leather,
     4 ivory tusk, 5 dark hoof / claw, 6 bear shaggy fur, 7 bear dark legs, 8 bear muzzle,
     9 mallard mottled brown feather, 10 mallard dark tail / crown, 11 blue speculum with pale bars,
     12 orange bill and webbed feet, 13 pale buff feather edge, 14 eye, 15 pale cheek / chin */
  var TILE = [
    [104, 80, 58], [52, 40, 30], [140, 116, 90], [92, 66, 58],
    [232, 222, 196], [38, 32, 28], [112, 76, 46], [70, 46, 28],
    [150, 112, 78], [124, 94, 64], [62, 48, 36], [46, 62, 140],
    [214, 128, 40], [196, 172, 132], [14, 12, 10], [176, 150, 112]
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
        if (tile === 0 || tile === 2) {
          /* coarse bristles: short vertical strokes over mottled hide */
          var br = noise(lx * 0.55 + (ly % 7) * 0.3, ly * 0.09, 5);
          k = (br - 0.5) * 0.42 + (fbm(lx * 0.04, ly * 0.04, 3) - 0.5) * 0.3 + (fine - 0.5) * 0.08;
          if (br > 0.74) { r = Math.min(255, r * 1.25 + 18); g = Math.min(255, g * 1.22 + 14); b = Math.min(255, b * 1.18 + 10); }
        } else if (tile === 1) {
          var bm = noise(lx * 0.6, ly * 0.08, 8);
          k = (bm - 0.5) * 0.5 + (fine - 0.5) * 0.1;
        } else if (tile === 3 || tile === 8) {
          k = (fbm(lx * 0.07, ly * 0.07, 9) - 0.5) * 0.3 + (fine - 0.5) * 0.06;
          var pore = hash(Math.floor(lx / 3), Math.floor(ly / 3), 19);
          if (pore > 0.93) k -= 0.16;
        } else if (tile === 4) {
          k = (noise(lx * 0.08, ly * 0.5, 35) - 0.5) * 0.2;
        } else if (tile === 5) {
          k = (noise(lx * 0.1, ly * 0.3, 23) - 0.5) * 0.3;
          if ((lx % 32) < 2) k -= 0.2;
        } else if (tile === 6 || tile === 7 || tile === 15) {
          /* shaggy fur: long wavy strands */
          var wave = Math.sin(lx * 0.35 + noise(lx * 0.05, ly * 0.03, 13) * 6);
          var strand = noise(lx * 0.7 + wave * 1.5, ly * 0.06, 27);
          k = (strand - 0.5) * 0.5 + (fbm(lx * 0.03, ly * 0.025, 4) - 0.5) * 0.34 + (fine - 0.5) * 0.07;
        } else if (tile === 9 || tile === 10 || tile === 13) {
          /* feathers: overlapping scalloped rows with a central shaft */
          var row = Math.floor(ly / 14), col = Math.floor((lx + (row % 2) * 7) / 14);
          var fx = ((lx + (row % 2) * 7) % 14) / 14 - 0.5, fy = (ly % 14) / 14;
          var edge = Math.abs(fx) * 1.6 + (1 - fy) * 0.35;
          k = (0.5 - edge) * 0.22 + (hash(col, row, 31) - 0.5) * 0.16;
          if (Math.abs(fx) < 0.05) k += 0.08;
          if (fy > 0.86) k -= 0.16;
          k += (fine - 0.5) * 0.05;
          if (tile === 9) {
            var mot = fbm(lx * 0.05, ly * 0.05, 17);
            if (mot > 0.58) k -= 0.14;
          }
        } else if (tile === 11) {
          k = (fine - 0.5) * 0.08;
          if (ly < 14 || ly > 114) { r = 226; g = 224; b = 214; }
          else if (ly < 22 || ly > 106) { r = 20; g = 22; b = 40; }
          var barb = (lx % 6) < 1 ? -0.06 : 0.03;
          k += barb;
        } else if (tile === 12) {
          k = (fbm(lx * 0.08, ly * 0.08, 21) - 0.5) * 0.22;
          if ((ly % 18) < 1) k -= 0.12;
        } else if (tile === 14) {
          var ex = lx - 64, ey = ly - 64, er = Math.sqrt(ex * ex + ey * ey) / 64;
          k = 0.1 - er * 0.2;
          if (ex < -14 && ey < -14 && er < 0.55) { r = 120; g = 110; b = 100; }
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
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.012, shininess: 10, specular: 0x1a1a1a, vertexColors: true });
    MAT.userData.__w370 = 1;
    return MAT;
  }
  /* ---------------- geometry bag (skinned) ---------------- */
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
    if (typeof t === 'number') this.c.push(t, t, t); else this.c.push(t[0], t[1], t[2]);
    var b0 = boneOverride == null ? this.bone : boneOverride;
    var b1 = this.bone2, m = mixOverride == null ? this.mix : mixOverride;
    if (b1 < 0 || m <= 0) { b1 = 0; m = 0; }
    this.si.push(b0, b1, 0, 0);
    this.sw.push(1 - m, m, 0, 0);
    return this.p.length / 3 - 1;
  };
  function setBone(B, b, b2, mix) { B.bone = b; B.bone2 = b2 == null ? -1 : b2; B.mix = mix || 0; }

  /* parallel-transport tube: frame carried along the curve so curved tapered parts never twist */
  function smoothTube(B, pts, seg, tile, tint) {
    var base = B.p.length / 3, n = pts.length, T = [], k;
    for (k = 0; k < n; k++) {
      var p0 = pts[Math.max(0, k - 1)], p1 = pts[Math.min(n - 1, k + 1)];
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      T.push([dx / L, dy / L, dz / L]);
    }
    var t0 = T[0];
    var ref = Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    var nx = ref[1] * t0[2] - ref[2] * t0[1], ny = ref[2] * t0[0] - ref[0] * t0[2], nz = ref[0] * t0[1] - ref[1] * t0[0];
    var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    for (k = 0; k < n; k++) {
      if (k > 0) {
        var a0 = T[k - 1], a1 = T[k];
        var vx = a0[1] * a1[2] - a0[2] * a1[1], vy = a0[2] * a1[0] - a0[0] * a1[2], vz = a0[0] * a1[1] - a0[1] * a1[0];
        var sn = Math.sqrt(vx * vx + vy * vy + vz * vz);
        var cs = a0[0] * a1[0] + a0[1] * a1[1] + a0[2] * a1[2];
        if (sn > 1e-7) {
          vx /= sn; vy /= sn; vz /= sn;
          var ang = Math.atan2(sn, cs), ca = Math.cos(ang), sa = Math.sin(ang);
          var dot = vx * nx + vy * ny + vz * nz;
          var cx2 = vy * nz - vz * ny, cy2 = vz * nx - vx * nz, cz2 = vx * ny - vy * nx;
          nx = nx * ca + cx2 * sa + vx * dot * (1 - ca);
          ny = ny * ca + cy2 * sa + vy * dot * (1 - ca);
          nz = nz * ca + cz2 * sa + vz * dot * (1 - ca);
        }
        var dd = nx * a1[0] + ny * a1[1] + nz * a1[2];
        nx -= a1[0] * dd; ny -= a1[1] * dd; nz -= a1[2] * dd;
        var ll = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= ll; ny /= ll; nz /= ll;
      }
      var tk2 = T[k];
      var bx = tk2[1] * nz - tk2[2] * ny, by = tk2[2] * nx - tk2[0] * nz, bz = tk2[0] * ny - tk2[1] * nx;
      var p = pts[k], r = p[3];
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var c = Math.cos(th), q = Math.sin(th);
        B.vert(p[0] + (nx * c + bx * q) * r, p[1] + (ny * c + by * q) * r, p[2] + (nz * c + bz * q) * r, tile, u, k / (n - 1), tint);
      }
    }
    for (var kk = 0; kk < n - 1; kk++) {
      for (var ii = 0; ii < seg; ii++) {
        var aa = base + kk * (seg + 1) + ii, bb2 = aa + seg + 1;
        B.idx.push(aa, aa + 1, bb2, bb2, aa + 1, bb2 + 1);
      }
    }
    var c0i = B.vert(pts[0][0], pts[0][1], pts[0][2], tile, 0.5, 0.5, tint);
    for (var q2 = 0; q2 < seg; q2++) B.idx.push(c0i, base + q2 + 1, base + q2);
  }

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
        B.idx.push(a, b, a + 1, b, b + 1, a + 1);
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

  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }

  function byName(root, n) { return root.getObjectByName ? root.getObjectByName(n) : null; }

  /* ---------------- discovery ---------------- */
  function kindOfRoot(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    if (root.name === 'wildlife_wild_boar' && byName(root, 'legFL') && byName(root, 'head') && byName(root, 'body')) return 'wild_boar';
    if (root.name === 'wildlife_brown_bear' && byName(root, 'legFL') && byName(root, 'head') && byName(root, 'body')) return 'brown_bear';
    var rig = null, l0 = null, l1 = null, l2 = null;
    for (var i = 0; i < root.children.length; i++) {
      var c = root.children[i];
      if (c.name === 'rig') rig = c;
      else if (c.name === 'leg0') l0 = c;
      else if (c.name === 'leg1') l1 = c;
      else if (c.name === 'leg2' || c.name === 'full') l2 = c;
    }
    if (rig && l0 && l1 && !l2 && byName(rig, 'head') && l0.parent === root) return 'duck';
    return null;
  }

  function rigQuad(root) {
    root.updateMatrixWorld(true);
    var R = { root: root, bones: [], legs: [] };
    var body = byName(root, 'body'), head = byName(root, 'head'), tail = byName(root, 'tail');
    if (!body || !head) return null;
    R.bones.push(body); R.bBody = 0;
    R.bones.push(head); R.bHead = 1;
    R.bTail = 0;
    if (tail) { R.bones.push(tail); R.bTail = R.bones.length - 1; }
    R.body = rel(root, body); R.head = rel(root, head); R.tail = tail ? rel(root, tail) : [0, R.body[1], R.body[2] + 0.5];
    var nm = ['legFL', 'legFR', 'legBL', 'legBR'];
    for (var i = 0; i < 4; i++) {
      var lg = byName(root, nm[i]); if (!lg) return null;
      R.bones.push(lg);
      R.legs.push({ p: rel(root, lg), b: R.bones.length - 1, rear: i >= 2 });
    }
    R.fwd = -1;
    return R;
  }
  function rigDuck(root) {
    root.updateMatrixWorld(true);
    var rig = null, l0 = null, l1 = null;
    for (var i = 0; i < root.children.length; i++) {
      var c = root.children[i];
      if (c.name === 'rig') rig = c; else if (c.name === 'leg0') l0 = c; else if (c.name === 'leg1') l1 = c;
    }
    var head = rig && byName(rig, 'head');
    if (!rig || !head || !l0 || !l1) return null;
    var R = { root: root, bones: [rig, head, l0, l1], bBody: 0, bHead: 1, legs: [] };
    R.body = rel(root, rig); R.head = rel(root, head);
    var legs = [l0, l1];
    for (var j = 0; j < 2; j++) {
      var kn = byName(legs[j], legs[j].name + 'k');
      var kb = -1;
      if (kn) { R.bones.push(kn); kb = R.bones.length - 1; }
      R.legs.push({ p: rel(root, legs[j]), b: 2 + j, kb: kb });
    }
    R.fwd = 1;
    return R;
  }

  /* ---------------- WILD BOAR (faces -Z) ---------------- */
  function clovenHoof(B, x, z, w, fwd) {
    for (var s = -1; s <= 1; s += 2) {
      ellipsoid(B, x + s * w * 0.5, 0.0288, z + fwd * w * 0.3, w * 0.46, 0.032, w * 1.05, 8, 5, 5, 1, function (nx, ny, nz) {
        return ny < -0.6 ? 0.9 : 1;
      });
    }
  }
  function buildBoar(R) {
    var body = R.body, head = R.head, tail = R.tail;
    var by = body[1], bz = body[2];
    var out = {};
    var B = new Bag(); setBone(B, R.bBody);
    /* stations [z, cx, cy, rx, ry]; front is -Z: deep chest, high shoulder, tapering rump */
    loftZ(B, [
      [bz + 0.56, 0, by - 0.02, 0.07, 0.08],
      [bz + 0.46, 0, by - 0.01, 0.17, 0.19],
      [bz + 0.32, 0, by + 0.00, 0.225, 0.24],
      [bz + 0.12, 0, by + 0.01, 0.25, 0.26],
      [bz - 0.08, 0, by + 0.03, 0.27, 0.29],
      [bz - 0.26, 0, by + 0.04, 0.275, 0.31],
      [bz - 0.40, 0, by + 0.02, 0.23, 0.27],
      [bz - 0.50, 0, by - 0.01, 0.15, 0.18]
    ], 26, 0, function (k, u) {
      var th = u * Math.PI * 2;
      var under = Math.max(0, -Math.sin(th));
      return 1 - under * 0.05;
    });
    /* shoulder masses */
    for (var sh = -1; sh <= 1; sh += 2) ellipsoid(B, sh * 0.19, by - 0.02, bz - 0.24, 0.085, 0.20, 0.17, 12, 8, 0, 0.97);
    /* lighter belly */
    ellipsoid(B, 0, by - 0.20, bz + 0.02, 0.19, 0.07, 0.36, 14, 8, 2, 1);
    /* bristly dorsal mane: overlapping tufts along the spine */
    for (var m = 0; m < 9; m++) {
      var mz = bz - 0.40 + m * 0.095;
      var mh = by + 0.30 + 0.05 * Math.sin(m / 8 * Math.PI) - (m > 6 ? 0.04 : 0);
      ellipsoid(B, 0, mh, mz, 0.035, 0.075 + 0.02 * Math.sin(m / 8 * Math.PI), 0.07, 7, 5, 1, 1, null, [-0.35, 0]);
    }
    /* shaggy flank locks */
    for (var f = -1; f <= 1; f += 2) for (var q = 0; q < 5; q++) {
      ellipsoid(B, f * 0.255, by - 0.10, bz - 0.30 + q * 0.15, 0.025, 0.09, 0.06, 6, 4, 0, 0.9);
    }
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hx = head[0], hy = head[1], hz = head[2];
    /* wedge head sloping down to the snout */
    tube(H, [
      [hx, hy + 0.03, hz + 0.14, 0.17, 0.18],
      [hx, hy + 0.02, hz - 0.02, 0.19, 0.19],
      [hx, hy - 0.02, hz - 0.16, 0.16, 0.16],
      [hx, hy - 0.06, hz - 0.30, 0.12, 0.115],
      [hx, hy - 0.09, hz - 0.42, 0.09, 0.085],
      [hx, hy - 0.10, hz - 0.50, 0.078, 0.072]
    ], 22, 0, function (k, u) { var under = Math.max(0, -Math.sin(u * Math.PI * 2)); return 1 - under * 0.28; }, true);
    /* rounded rooting nose disc */
    ellipsoid(H, hx, hy - 0.10, hz - 0.515, 0.08, 0.072, 0.028, 16, 10, 3, 1.0);
    for (var nn = -1; nn <= 1; nn += 2) ellipsoid(H, hx + nn * 0.03, hy - 0.10, hz - 0.54, 0.014, 0.018, 0.006, 7, 5, 14, 1);
    /* jaw */
    ellipsoid(H, hx, hy - 0.15, hz - 0.20, 0.10, 0.06, 0.20, 12, 8, 0, 0.85);
    /* ears, pointed and slightly forward */
    for (var e = -1; e <= 1; e += 2) {
      ellipsoid(H, hx + e * 0.12, hy + 0.20, hz + 0.02, 0.05, 0.10, 0.035, 10, 7, 0, 0.95, function (nx, ny, nz) { return ny > 0 ? 1 - 0.45 * ny : 1; }, [0.25, e * 0.3]);
      ellipsoid(H, hx + e * 0.122, hy + 0.19, hz - 0.005, 0.028, 0.065, 0.012, 8, 5, 1, 1, null, [0.25, e * 0.3]);
    }
    /* small dark eyes set into the skull */
    for (var ey = -1; ey <= 1; ey += 2) {
      ellipsoid(H, hx + ey * 0.145, hy + 0.05, hz - 0.17, 0.022, 0.02, 0.024, 8, 6, 14, 1);
      ellipsoid(H, hx + ey * 0.15, hy + 0.085, hz - 0.16, 0.045, 0.018, 0.05, 8, 5, 1, 0.9);
    }
    /* smooth continuous curved ivory tusks, tapered to a sharp tip (parallel-transport frame, no twist) */
    for (var t = -1; t <= 1; t += 2) {
      var ctrl = [
        [0.080, -0.140, -0.345, 0.026],
        [0.104, -0.118, -0.382, 0.023],
        [0.122, -0.086, -0.408, 0.019],
        [0.131, -0.050, -0.423, 0.015],
        [0.130, -0.016, -0.426, 0.010],
        [0.122, 0.014, -0.420, 0.005],
        [0.114, 0.034, -0.411, 0.0008]
      ];
      var tp = [];
      for (var ci = 0; ci < ctrl.length - 1; ci++) {
        var c0 = ctrl[Math.max(0, ci - 1)], c1 = ctrl[ci], c2 = ctrl[ci + 1], c3 = ctrl[Math.min(ctrl.length - 1, ci + 2)];
        for (var ss = 0; ss < 3; ss++) {
          var tt2 = ss / 3, row = [];
          for (var d = 0; d < 4; d++) {
            row.push(0.5 * ((2 * c1[d]) + (-c0[d] + c2[d]) * tt2 + (2 * c0[d] - 5 * c1[d] + 4 * c2[d] - c3[d]) * tt2 * tt2 + (-c0[d] + 3 * c1[d] - 3 * c2[d] + c3[d]) * tt2 * tt2 * tt2));
          }
          tp.push([hx + t * row[0], hy + row[1], hz + row[2], Math.max(0.0008, row[3])]);
        }
      }
      var last = ctrl[ctrl.length - 1];
      tp.push([hx + t * last[0], hy + last[1], hz + last[2], last[3]]);
      smoothTube(H, tp, 10, 4, 1);
    }
    /* cheek masses covering the lower snout edge */
    for (var ck = -1; ck <= 1; ck += 2) ellipsoid(H, hx + ck * 0.085, hy - 0.075, hz - 0.30, 0.055, 0.055, 0.16, 10, 7, 0, 0.92);
    /* cheek bristles */
    for (var cb = -1; cb <= 1; cb += 2) ellipsoid(H, hx + cb * 0.15, hy - 0.08, hz - 0.06, 0.03, 0.07, 0.10, 7, 5, 1, 0.95);
    out.head = H;

    var L = new Bag();
    for (var i = 0; i < 4; i++) {
      var lg = R.legs[i], x = lg.p[0], z = lg.p[2], top = lg.p[1];
      setBone(L, lg.b);
      var rear = lg.rear;
      ellipsoid(L, x, top - 0.02, z, 0.075, 0.12, 0.085, 10, 7, 0, 0.96);
      tube(L, [
        [x, top + 0.02, z, 0.066, 0.074],
        [x, top - 0.12, z + (rear ? 0.02 : 0), 0.056, 0.062],
        [x, top - 0.22, z + (rear ? 0.035 : -0.004), 0.044, 0.048],
        [x, 0.12, z + (rear ? 0.02 : 0), 0.036, 0.038],
        [x, 0.06, z, 0.034, 0.036],
        [x, 0.035, z, 0.036, 0.04]
      ], 10, 0, 1, true);
      clovenHoof(L, x, z, 0.05, -1);
    }
    out.legs = L;

    var D = new Bag(); setBone(D, R.bTail);
    var tx = tail[0], ty = tail[1], tz = tail[2];
    tube(D, [
      [tx, ty, tz - 0.02, 0.02, 0.02],
      [tx + 0.01, ty - 0.05, tz + 0.08, 0.016, 0.016],
      [tx + 0.03, ty - 0.02, tz + 0.16, 0.013, 0.013],
      [tx + 0.01, ty + 0.05, tz + 0.15, 0.011, 0.011]
    ], 7, 1, 1, true);
    ellipsoid(D, tx + 0.005, ty + 0.06, tz + 0.16, 0.03, 0.04, 0.03, 8, 6, 1, 1);
    out.detail = D;
    return out;
  }

  /* ---------------- HIGHLAND BROWN BEAR (faces -Z) ---------------- */
  function buildBear(R) {
    var body = R.body, head = R.head, tail = R.tail;
    var by = body[1], bz = body[2];
    var out = {};
    var B = new Bag(); setBone(B, R.bBody);
    loftZ(B, [
      [bz + 0.80, 0, by - 0.02, 0.10, 0.11],
      [bz + 0.66, 0, by + 0.00, 0.26, 0.27],
      [bz + 0.46, 0, by + 0.02, 0.36, 0.35],
      [bz + 0.20, 0, by + 0.02, 0.39, 0.37],
      [bz - 0.06, 0, by + 0.04, 0.39, 0.38],
      [bz - 0.30, 0, by + 0.08, 0.40, 0.41],
      [bz - 0.50, 0, by + 0.08, 0.34, 0.36],
      [bz - 0.66, 0, by + 0.06, 0.22, 0.24]
    ], 28, 6, 1);
    /* shoulder hump */
    ellipsoid(B, 0, by + 0.36, bz - 0.30, 0.27, 0.17, 0.30, 18, 12, 6, 1.02);
    /* haunches */
    for (var hq = -1; hq <= 1; hq += 2) ellipsoid(B, hq * 0.24, by + 0.02, bz + 0.40, 0.15, 0.28, 0.27, 14, 10, 6, 0.98);
    /* shaggy belly fringe */
    for (var s = 0; s < 7; s++) for (var sd = -1; sd <= 1; sd += 2) {
      ellipsoid(B, sd * 0.30, by - 0.26, bz - 0.40 + s * 0.14, 0.05, 0.11, 0.07, 7, 5, 7, 0.95);
    }
    ellipsoid(B, 0, by - 0.30, bz + 0.02, 0.22, 0.08, 0.46, 14, 8, 7, 0.95);
    out.body = B;

    var H = new Bag(); setBone(H, R.bHead);
    var hx = head[0], hy = head[1], hz = head[2];
    ellipsoid(H, hx, hy + 0.02, hz - 0.10, 0.25, 0.23, 0.25, 24, 16, 6, 1, function (nx, ny, nz) {
      var w = nz < 0 ? 1 - 0.12 * (-nz) : 1;
      return w;
    });
    /* neck ruff joining head to hump */
    ellipsoid(H, hx, hy - 0.08, hz + 0.16, 0.21, 0.19, 0.16, 16, 10, 6, 0.98);
    /* short broad muzzle blending into the face */
    if (!WIN.__hideMuzzle) tube(H, [
      [hx, hy - 0.06, hz - 0.20, 0.15, 0.125],
      [hx, hy - 0.075, hz - 0.31, 0.125, 0.105],
      [hx, hy - 0.085, hz - 0.39, 0.105, 0.088],
      [hx, hy - 0.088, hz - 0.43, 0.09, 0.075]
    ], 18, 6, 0.96, true);
    ellipsoid(H, hx, hy - 0.075, hz - 0.445, 0.072, 0.052, 0.034, 14, 9, 14, 1.2);
    ellipsoid(H, hx, hy - 0.135, hz - 0.33, 0.085, 0.04, 0.10, 10, 6, 8, 0.9);
    /* round ears */
    for (var e = -1; e <= 1; e += 2) {
      ellipsoid(H, hx + e * 0.19, hy + 0.22, hz - 0.04, 0.075, 0.075, 0.04, 12, 8, 6, 0.95);
      ellipsoid(H, hx + e * 0.19, hy + 0.22, hz - 0.07, 0.045, 0.045, 0.02, 10, 6, 15, 1);
    }
    /* small deep-set eyes */
    for (var ey = -1; ey <= 1; ey += 2) {
      ellipsoid(H, hx + ey * 0.12, hy + 0.06, hz - 0.30, 0.024, 0.022, 0.02, 8, 6, 14, 1);
      ellipsoid(H, hx + ey * 0.125, hy + 0.095, hz - 0.29, 0.05, 0.018, 0.04, 8, 5, 7, 0.9);
    }
    out.head = H;

    var L = new Bag();
    for (var i = 0; i < 4; i++) {
      var lg = R.legs[i], x = lg.p[0], z = lg.p[2], top = lg.p[1];
      setBone(L, lg.b);
      ellipsoid(L, x, top - 0.04, z, 0.14, 0.18, 0.15, 12, 8, 6, 0.98);
      tube(L, [
        [x, top + 0.02, z, 0.125, 0.135],
        [x, top - 0.18, z, 0.11, 0.12],
        [x, top - 0.36, z + (lg.rear ? 0.02 : 0), 0.095, 0.10],
        [x, 0.14, z, 0.085, 0.09],
        [x, 0.07, z - 0.02, 0.09, 0.11]
      ], 12, 7, 1, true);
      /* broad paw */
      ellipsoid(L, x, 0.055, z - 0.05, 0.105, 0.055, 0.15, 12, 7, 7, 1);
      for (var c = -2; c <= 2; c++) {
        ellipsoid(L, x + c * 0.036, 0.03, z - 0.19, 0.014, 0.016, 0.035, 6, 4, 5, 1);
      }
    }
    out.legs = L;

    var D = new Bag(); setBone(D, R.bTail);
    ellipsoid(D, tail[0], tail[1] - 0.02, tail[2] + 0.04, 0.07, 0.065, 0.08, 10, 7, 6, 0.95);
    out.detail = D;
    return out;
  }

  /* ---------------- HIGHLAND MALLARD DUCK (faces +Z) ---------------- */
  function buildDuck(R) {
    var out = {};
    var B = new Bag(); setBone(B, R.bBody);
    /* body centre near y 0.2 */
    loftZ(B, [
      [-0.36, 0, 0.27, 0.025, 0.02],
      [-0.30, 0, 0.25, 0.06, 0.045],
      [-0.22, 0, 0.21, 0.11, 0.09],
      [-0.10, 0, 0.195, 0.15, 0.115],
      [0.04, 0, 0.19, 0.16, 0.12],
      [0.16, 0, 0.20, 0.145, 0.12],
      [0.24, 0, 0.22, 0.10, 0.095],
      [0.29, 0, 0.24, 0.05, 0.05]
    ], 24, 9, function (k, u) {
      var th = u * Math.PI * 2;
      return 1;
    });
    /* solid rounded feathered chest cap; reverse winding so the near face is outward */
    var capStart = B.idx.length;
    ellipsoid(B, 0, 0.215, 0.235, 0.125, 0.115, 0.105, 24, 16, 9, 1);
    for (var fi = capStart; fi < B.idx.length; fi += 3) { var ft = B.idx[fi + 1]; B.idx[fi + 1] = B.idx[fi + 2]; B.idx[fi + 2] = ft; }
    
    /* breast */
    ellipsoid(B, 0, 0.17, 0.15, 0.13, 0.10, 0.11, 14, 10, 13, 1);
    /* pale belly */
    ellipsoid(B, 0, 0.105, 0.0, 0.12, 0.045, 0.20, 14, 8, 13, 0.95);
    /* tail feathers swept up */
    for (var tf = -1; tf <= 1; tf++) {
      ellipsoid(B, tf * 0.035, 0.28, -0.33, 0.028, 0.014, 0.10, 8, 5, 10, 1, null, [-0.45, 0]);
    }
    out.body = B;

    var W = new Bag(); setBone(W, R.bBody);
    for (var s = -1; s <= 1; s += 2) {
      ellipsoid(W, s * 0.125, 0.225, -0.04, 0.045, 0.07, 0.20, 12, 8, 9, 0.92, function (nx, ny, nz) { return nz < -0.3 ? 1 - 0.3 * (-nz - 0.3) : 1; });
      /* speculum patch with pale borders */
      ellipsoid(W, s * 0.162, 0.235, -0.06, 0.012, 0.035, 0.065, 8, 6, 11, 1);
      /* folded primaries */
      ellipsoid(W, s * 0.10, 0.235, -0.22, 0.035, 0.03, 0.10, 8, 6, 10, 1);
    }
    out.wings = W;

    var H = new Bag(); setBone(H, R.bHead);
    var hx = R.head[0], hy = R.head[1], hz = R.head[2];
    /* neck */
    tube(H, [
      [hx, hy - 0.10, hz - 0.04, 0.07, 0.075],
      [hx, hy - 0.02, hz - 0.01, 0.055, 0.058],
      [hx, hy + 0.05, hz + 0.01, 0.05, 0.052],
      [hx, hy + 0.10, hz + 0.025, 0.055, 0.058]
    ], 14, 9, 1, true);
    /* skull */
    ellipsoid(H, hx, hy + 0.13, hz + 0.035, 0.072, 0.07, 0.085, 18, 12, 9, 1);
    /* darker crown */
    ellipsoid(H, hx, hy + 0.175, hz + 0.02, 0.06, 0.035, 0.075, 14, 8, 10, 1);
    /* flat bill, slightly spatulate */
    tube(H, [
      [hx, hy + 0.11, hz + 0.09, 0.036, 0.016],
      [hx, hy + 0.106, hz + 0.135, 0.044, 0.014],
      [hx, hy + 0.102, hz + 0.17, 0.046, 0.012],
      [hx, hy + 0.101, hz + 0.19, 0.034, 0.009]
    ], 12, 12, 1, true);
    ellipsoid(H, hx, hy + 0.104, hz + 0.188, 0.013, 0.006, 0.007, 6, 4, 10, 1);
    /* small eyes with a dark eye stripe */
    for (var e = -1; e <= 1; e += 2) {
      ellipsoid(H, hx + e * 0.058, hy + 0.15, hz + 0.065, 0.013, 0.013, 0.013, 8, 6, 14, 1);
      ellipsoid(H, hx + e * 0.066, hy + 0.15, hz + 0.03, 0.006, 0.007, 0.05, 6, 4, 10, 1);
    }
    out.head = H;

    var L = new Bag();
    for (var j = 0; j < 2; j++) {
      var lg = R.legs[j], x = lg.p[0], z = lg.p[2], top = lg.p[1];
      setBone(L, lg.b, lg.kb, 0);
      tube(L, [
        [x, top + 0.02, z, 0.022, 0.024],
        [x, top - 0.04, z, 0.017, 0.018],
        [x, 0.035, z, 0.014, 0.015],
        [x, 0.018, z + 0.005, 0.016, 0.016]
      ], 8, 12, 1, true);
      setBone(L, lg.kb < 0 ? lg.b : lg.kb);
      /* webbed foot: three toes joined by webbing */
      ellipsoid(L, x, 0.009, z + 0.035, 0.045, 0.009, 0.06, 10, 5, 12, 1);
      for (var to = -1; to <= 1; to++) {
        tube(L, [
          [x, 0.012, z + 0.01, 0.009, 0.007],
          [x + to * 0.03, 0.008, z + 0.085, 0.007, 0.005],
          [x + to * 0.038, 0.006, z + 0.10, 0.003, 0.003]
        ], 6, 12, 1, true);
      }
    }
    out.legs = L;
    return out;
  }

  var CACHE = {};
  function mark(o) { o.userData.__w370 = 1; o.name = o.name || 'w370'; o.frustumCulled = false; return o; }

  function buildFor(kind, root) {
    var R = kind === 'duck' ? rigDuck(root) : rigQuad(root);
    if (!R) return null;
    var built = CACHE[kind];
    if (!built) {
      var p = kind === 'duck' ? buildDuck(R) : kind === 'wild_boar' ? buildBoar(R) : buildBear(R);
      var names = kind === 'duck' ? ['body', 'wings', 'head', 'legs'] : ['body', 'head', 'legs', 'detail'];
      built = CACHE[kind] = { names: names, geos: names.map(function (n) { return geoOf(p[n]); }) };
    }
    return { R: R, built: built };
  }

  function upgradeRoot(root, hint) {
    try {
      if (!root || !U.on) return false;
      var kind = kindOfRoot(root);
      if (!kind) return false;
      var prev = root.userData && root.userData.__w370rec;
      if (prev) {
        if (prev.added.length && prev.added[0].parent) return false;
        removeRec(prev);
      }
      var info = buildFor(kind, root);
      if (!info) return false;
      var mat = matFor();
      var rec = { root: root, kind: kind, hidden: [], added: [], prevOBR: root.onBeforeRender, stack: [] };
      root.updateMatrixWorld(true);
      var skel = new T3.Skeleton(info.R.bones);
      for (var n = 0; n < info.built.geos.length; n++) {
        var sm = mark(new T3.SkinnedMesh(info.built.geos[n], mat));
        sm.name = 'w370_' + kind + '_' + info.built.names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      root.userData.__w370rec = rec;
      root.userData.__w370kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__w370rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }

  function isOurs(o) { return !!(o.userData && o.userData.__w370); }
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
    if (rec.root.userData.__w370rec === rec) { delete rec.root.userData.__w370rec; delete rec.root.userData.__w370kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__w370) return;
    var k = o.parent ? kindOfRoot(o) : null;
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__w370rec) { hideOthers(p.userData.__w370rec); return; }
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

  /* preview rigs matching the game's pivot layout */
  U.buildPreview = function (kind) {
    var g = new T3.Group();
    var mat = new T3.MeshLambertMaterial({ color: 0x888888 });
    function mesh(par, geo, x, y, z) { var m = new T3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
    if (kind === 'duck') {
      var rig = new T3.Group(); rig.name = 'rig'; g.add(rig);
      mesh(rig, new T3.SphereGeometry(0.17, 10, 8), 0, 0.2, 0);
      var head = new T3.Group(); head.name = 'head'; head.position.set(0, 0.3, 0.2); rig.add(head);
      mesh(head, new T3.SphereGeometry(0.075, 8, 6), 0, 0.13, 0.03);
      for (var sx = -1; sx <= 1; sx += 2) {
        var l = new T3.Group(); l.name = 'leg' + (sx < 0 ? 0 : 1); l.position.set(sx * 0.07, 0.13, 0); g.add(l);
        mesh(l, new T3.CylinderGeometry(0.016, 0.013, 0.065, 6), 0, -0.032, 0);
        var kn = new T3.Group(); kn.name = l.name + 'k'; kn.position.y = -0.065; l.add(kn);
        mesh(kn, new T3.CylinderGeometry(0.013, 0.011, 0.065, 6), 0, -0.032, 0);
      }
      return g;
    }
    var bear = kind === 'brown_bear';
    g.name = bear ? 'wildlife_brown_bear' : 'wildlife_wild_boar';
    var lay = bear
      ? { body: [0, 0.86, 0], head: [0, 0.20, -0.74], tail: [0, 0.02, 0.74], legs: [[-0.28, 0.64, -0.38], [0.28, 0.64, -0.38], [-0.28, 0.64, 0.42], [0.28, 0.64, 0.42]] }
      : { body: [0, 0.60, 0], head: [0, 0.02, -0.40], tail: [0, 0.06, 0.50], legs: [[-0.17, 0.44, -0.24], [0.17, 0.44, -0.24], [-0.17, 0.44, 0.26], [0.17, 0.44, 0.26]] };
    var body = new T3.Group(); body.name = 'body'; body.position.set(lay.body[0], lay.body[1], lay.body[2]); g.add(body);
    mesh(body, new T3.SphereGeometry(bear ? 0.5 : 0.35, 9, 6));
    var hd = new T3.Group(); hd.name = 'head'; hd.position.set(lay.head[0], lay.head[1], lay.head[2]); body.add(hd);
    mesh(hd, new T3.SphereGeometry(0.18, 7, 5));
    var tl = new T3.Group(); tl.name = 'tail'; tl.position.set(lay.tail[0], lay.tail[1], lay.tail[2]); body.add(tl);
    var nm = ['legFL', 'legFR', 'legBL', 'legBR'];
    for (var i = 0; i < 4; i++) {
      var lp = new T3.Group(); lp.name = nm[i]; lp.position.set(lay.legs[i][0], lay.legs[i][1], lay.legs[i][2]); g.add(lp);
      mesh(lp, new T3.CylinderGeometry(0.06, 0.05, lay.legs[i][1], 7), 0, -lay.legs[i][1] / 2, 0);
    }
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
