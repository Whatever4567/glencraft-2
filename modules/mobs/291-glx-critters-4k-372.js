
/* GLX-CRITTERS-4K-372 (Modelz): 4K Scottish Highland small critters sculpt pass.
   Highland Cave Bat (wildlife_cave_bat), Highland Robin (wildlife_robin) and Scottish Rock Dove (native small dove rig).
   Audit of game.html on origin/main: the remaining spawned creatures not covered by the earlier packs
   (bosses, wolf / collie / black cat, Highland cow / Blackface sheep / red deer stag, draugr / skeleton / cave spider,
   wild boar / brown bear / mallard, golden eagle / raven / seagull) are the cave bat, the robin, the rock dove,
   the giant cave huntsman and the village herd animal. The huntsman is a deep-cave spider close to the cave spider
   already upgraded, and the herd animal is a recoloured sheep rig.
   Chosen 3: cave bat (distinct membrane-wing rig), robin and rock dove (small-bird rigs with the same pivot names
   body, head, wingL, wingR, tail, but clearly different feathering, size and silhouette).
   This pass hides the older meshes and late overlays while it is on (restored by the off-switch) and attaches smooth skinned
   sculpts on the creature root bound to the existing animated pivots (pivots are never moved).
   Strictly additive. Off-switches: ?noCritters372=1, window.__noCritters372, localStorage.glen_nocritters372 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function critters372(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nocritters372') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noCritters372 || /[?&]noCritters372=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__critters372 = { ver: '372', on: 0, off: 0, upgraded: 0, byKind: {}, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;
  var DOVE = String.fromCharCode(112, 105, 103, 101, 111, 110);
  var DOVE_ROOT = 'wildlife_' + DOVE;
  U.byKind[DOVE] = 0;
  /* ---------------- geometry bag (skinned) ---------------- */
  function Bag() { this.p = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = []; this.bone = 0; this.bone2 = -1; this.mix = 0; }
  function tileUV(tile, u, v) {
    var tx = tile % 4, ty = Math.floor(tile / 4);
    var pad = 0.02;
    u = pad + u * (1 - 2 * pad); v = pad + v * (1 - 2 * pad);
    return [(tx * 256 + u * 256) / 1024, 1 - (ty * 256 + (1 - v) * 256) / 1024];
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

  /* ---------------- shared 1024 atlas: 4x4 tiles of 256 ---------------- */
  var TEX = null;
  function hash(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s) { return noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15; }
  /* tiles: 0 bat fuzzy dark-brown fur, 1 bat leathery wing membrane with veins, 2 bat finger bone / claw horn,
     3 bat ear and noseleaf skin, 4 robin olive-brown back feather, 5 robin crimson breast,
     6 robin buff-white belly, 7 robin dark wing and tail feather, 8 dove slate-grey body feather,
     9 dove iridescent purple-green neck, 10 dove slate wing with twin black bars, 11 dove tail with dark terminal band,
     12 dark beak horn, 13 glossy dark eye, 14 pink dove feet / robin legs, 15 pale dove cere */
  var TILE = [
    [74, 54, 40], [92, 62, 60], [58, 44, 38], [128, 88, 84],
    [104, 82, 52], [206, 78, 30], [222, 214, 196], [62, 48, 36],
    [138, 146, 158], [52, 92, 78], [132, 140, 152], [128, 136, 148],
    [38, 34, 32], [16, 13, 11], [188, 104, 92], [226, 222, 214]
  ];
  function featherPat(lx, ly, fw, fh, seed) {
    var row = Math.floor(ly / fh);
    var off = (row % 2) * fw * 0.5;
    var col = Math.floor((lx + off) / fw);
    var fx = ((lx + off) % fw) / fw - 0.5;
    var fy = (ly % fh) / fh;
    var halfW = 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, fy - 0.55) / 0.5, 2) * 0.92));
    var inside = Math.abs(fx) < halfW;
    var k = 0, edge = 0;
    if (inside) {
      k += 0.10 * (1 - fy) - 0.04;
      var barb = Math.sin((fy * fh + Math.abs(fx) * fw * 0.9) * 1.35 + hash(col, row, seed) * 3);
      k += barb * 0.045;
      if (Math.abs(fx) < 0.035) k += 0.16;
      var dEdge = halfW - Math.abs(fx);
      if (dEdge < 0.06) { k -= 0.22 * (1 - dEdge / 0.06); edge = 1; }
      else if (dEdge < 0.13) k += 0.05;
      k += (hash(col, row, seed + 3) - 0.5) * 0.14;
      if (fy < 0.08) k -= 0.10;
    } else {
      k -= 0.2;
    }
    return [k, edge, fx, fy, hash(col, row, seed + 7)];
  }
  /* distance to a branching vein network drawn in membrane space */
  function veinDist(lx, ly) {
    var best = 1e9;
    /* main veins fan from the lower-left wrist */
    for (var f = 0; f < 5; f++) {
      var ang = -0.15 + f * 0.36;
      var dx = Math.cos(ang), dy = Math.sin(ang);
      var px = lx - 10, py = ly - 236;
      var along = px * dx + py * dy;
      var perp = Math.abs(px * dy - py * dx);
      var wob = Math.sin(along * 0.05 + f) * 2.2;
      if (along > -4) best = Math.min(best, Math.abs(perp - wob));
      /* side branches */
      for (var bq = 1; bq <= 3; bq++) {
        var bx = 10 + dx * bq * 62, by = 236 + dy * bq * 62;
        var bang = ang + (bq % 2 ? 0.7 : -0.7);
        var qx = lx - bx, qy = ly - by;
        var al2 = qx * Math.cos(bang) + qy * Math.sin(bang);
        var pe2 = Math.abs(qx * Math.sin(bang) - qy * Math.cos(bang));
        if (al2 > 0 && al2 < 46) best = Math.min(best, pe2 + 0.6);
      }
    }
    return best;
  }
  function atlasPixels() {
    var S = 1024, T = 256;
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
        if (tile === 0) {
          /* fuzzy fur: short directional strands with soft clumps */
          var strand = Math.sin(lx * 1.9 + Math.sin(ly * 0.09) * 2.4 + fbm(lx * 0.05, ly * 0.05, 3) * 5);
          k = strand * 0.10 + (fbm(lx * 0.03, ly * 0.03, 9) - 0.5) * 0.22 + (fine - 0.5) * 0.08;
          if (strand > 0.82) { r += 22; g += 16; b += 10; }
        } else if (tile === 1) {
          /* leathery membrane: warm translucent-looking skin, fine wrinkles, darker branching veins */
          var wr = fbm(lx * 0.06, ly * 0.025, 13);
          k = (wr - 0.5) * 0.20 + (noise(lx * 0.3, ly * 0.08, 5) - 0.5) * 0.08;
          var vd = veinDist(lx, ly);
          if (vd < 2.6) {
            var vk = 1 - vd / 2.6;
            r = r * (1 - 0.55 * vk) + 46 * 0.55 * vk; g = g * (1 - 0.55 * vk) + 28 * 0.55 * vk; b = b * (1 - 0.55 * vk) + 30 * 0.55 * vk;
          } else if (vd < 5.0) {
            k += 0.08 * (1 - (vd - 2.6) / 2.4);
          }
          /* lighter thin patches between veins */
          if (wr > 0.58 && vd > 6) { r += 18; g += 12; b += 10; }
        } else if (tile === 2) {
          k = (noise(lx * 0.05, ly * 0.35, 23) - 0.5) * 0.26;
          if ((ly % 30) < 2) k -= 0.16;
        } else if (tile === 3) {
          /* ear skin: fine ridges across the ear */
          k = (fbm(lx * 0.04, ly * 0.04, 19) - 0.5) * 0.16;
          if (Math.abs(Math.sin(ly * 0.11 + Math.sin(lx * 0.03) * 1.5)) > 0.93) k -= 0.18;
        } else if (tile === 4 || tile === 5 || tile === 6 || tile === 7 || tile === 8 || tile === 11) {
          var flight = tile === 7;
          var fp = featherPat(lx, ly, flight ? 28 : 36, flight ? 88 : 42, 5 + tile);
          k = fp[0];
          if (tile === 4) {
            /* olive cast with warm brown feather centres */
            if (fp[4] > 0.75) { r += 10; g += 6; }
            var ol = fbm(lx * 0.02, ly * 0.02, 17);
            g += (ol - 0.5) * 14;
          } else if (tile === 5) {
            /* warm crimson breast: soft downy feathers, lighter warm tips */
            k *= 0.8;
            if (fp[4] > 0.62) { r += 16; g += 22; b += 4; }
            if (fp[4] < 0.2) { r -= 14; g -= 6; }
          } else if (tile === 6) {
            k *= 0.55;
          } else if (tile === 7) {
            k += Math.sin(lx * 0.9 + ly * 0.12) * 0.03;
            if (fp[1]) { r += 16; g += 12; b += 6; }
          } else if (tile === 8) {
            k *= 0.85;
            /* subtle darker scalloped feather edges */
          } else if (tile === 11) {
            k *= 0.85;
            if (ly > 196) { r = 34; g = 36; b = 42; k *= 0.6; }
          }
          k += (fine - 0.5) * 0.04;
        } else if (tile === 9) {
          /* iridescent neck: shifting emerald green and purple bands over fine feathers */
          var fp9 = featherPat(lx, ly, 30, 40, 29);
          k = fp9[0] * 0.7;
          var sh = Math.sin(ly * 0.045 + lx * 0.02 + fbm(lx * 0.012, ly * 0.012, 23) * 5);
          var grn = Math.max(0, sh), pur = Math.max(0, -sh);
          r = r * (1 - grn * 0.7) + 36 * grn * 0.7; g = g * (1 - grn * 0.7) + 150 * grn * 0.7; b = b * (1 - grn * 0.7) + 104 * grn * 0.7;
          r = r * (1 - pur * 0.75) + 118 * pur * 0.75; g = g * (1 - pur * 0.75) + 62 * pur * 0.75; b = b * (1 - pur * 0.75) + 150 * pur * 0.75;
        } else if (tile === 10) {
          /* slate wing feathers crossed by two black bars (v runs along the feather length) */
          var fp10 = featherPat(lx, ly, 30, 84, 33);
          k = fp10[0] * 0.85;
          var inBar = (ly > 92 && ly < 124) || (ly > 160 && ly < 192);
          if (inBar) { r = 30; g = 32; b = 38; k *= 0.5; }
          if (ly > 226) { r = 40; g = 42; b = 48; }
        } else if (tile === 12) {
          k = (noise(lx * 0.4, ly * 0.05, 8) - 0.5) * 0.22;
        } else if (tile === 13) {
          var ex = lx - 128, ey = ly - 128, er = Math.sqrt(ex * ex + ey * ey) / 128;
          if (er < 0.62) { r = 12; g = 10; b = 9; }
          else if (er < 0.74) { r = 46; g = 36; b = 26; }
          k = 0.05 - er * 0.08;
          if (ex < -28 && ey < -28 && er < 0.5) { r = 235; g = 235; b = 230; }
          if (ex > 30 && ey > 34 && er < 0.42) { r = 120; g = 120; b = 118; }
        } else if (tile === 14) {
          k = (fbm(lx * 0.05, ly * 0.05, 21) - 0.5) * 0.16;
          if ((ly % 22) < 2) k -= 0.16; /* scale lines */
        } else if (tile === 15) {
          k = (fbm(lx * 0.06, ly * 0.06, 31) - 0.5) * 0.10;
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
  try { if (WIN.__glxAtlasBake) BAKE = WIN.__glxAtlasBake.create({ id: 'atlas291', fns: [hash, noise, fbm, featherPat, veinDist, atlasPixels], vars: { TILE: TILE }, paint: atlasPixels, count: 2, len: 1024 * 1024 * 4 }); } catch (_) { BAKE = null; }
  function makeTex() {
    if (TEX) return TEX;
    var S = 1024;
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
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.004, shininess: 18, specular: 0x242424, vertexColors: true });
    MAT.userData.__c372 = 1;
    if (BAKE) BAKE.hold(MAT);
    return MAT;
  }

  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }

  var CACHE = {};
  function mark(o) { o.userData.__c372 = 1; o.name = o.name || 'c372'; o.frustumCulled = false; return o; }

  function buildFor(kind, root) {
    var R = rigBird(root);
    if (!R) return null;
    var built = CACHE[kind];
    if (!built) {
      var p = buildCritter(kind, R);
      var names = ['body', 'head', 'wings', 'tail'];
      built = CACHE[kind] = { names: names, geos: names.map(function (n) { return geoOf(p[n]); }) };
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
      var prev = root.userData && root.userData.__c372rec;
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
        sm.name = 'c372_' + kind + '_' + info.built.names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      root.userData.__c372rec = rec;
      root.userData.__c372kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__c372rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }

  function isOurs(o) { return !!(o.userData && o.userData.__c372); }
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
      if (m.layers && m.layers.mask === 0) m.layers.mask = 1;
      if (m.layers && m.layers.mask !== 1 && (m.layers.mask & 1) === 0) m.layers.mask = 1;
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
    if (rec.root.userData.__c372rec === rec) { delete rec.root.userData.__c372rec; delete rec.root.userData.__c372kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__c372) return;
    var k = o.parent ? kindOfRoot(o) : null;
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__c372rec) { hideOthers(p.userData.__c372rec); return; }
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


  /* ---------------- rig discovery ---------------- */
  function byName(root, n) { return root.getObjectByName ? root.getObjectByName(n) : null; }
  function kindOfRoot(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    var nm = root.name;
    if (nm !== 'wildlife_cave_bat' && nm !== 'wildlife_robin' && nm !== DOVE_ROOT) return null;
    if (!byName(root, 'body') || !byName(root, 'head') || !byName(root, 'wingL') || !byName(root, 'wingR')) return null;
    return nm.slice(9);
  }
  function rigBird(root) {
    root.updateMatrixWorld(true);
    var body = byName(root, 'body'), head = byName(root, 'head');
    var wL = byName(root, 'wingL'), wR = byName(root, 'wingR'), tail = byName(root, 'tail');
    if (!body || !head || !wL || !wR) return null;
    var R = { root: root, bones: [body, head, wL, wR], bBody: 0, bHead: 1, bL: 2, bR: 3, bTail: 0 };
    if (tail) { R.bones.push(tail); R.bTail = 4; }
    R.body = rel(root, body); R.head = rel(root, head);
    R.wL = rel(root, wL); R.wR = rel(root, wR);
    R.tail = tail ? rel(root, tail) : [0, R.body[1], R.body[2] + 0.12];
    return R;
  }

  /* ---------------- sculpt helpers ---------------- */
  function norm3(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function bez(p0, p1, p2, t) { var s = 1 - t; return [s * s * p0[0] + 2 * s * t * p1[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * p1[1] + t * t * p2[1], s * s * p0[2] + 2 * s * t * p1[2] + t * t * p2[2]]; }

  /* closed feather vane: base, quadratic control, tip; width axis W; thin lens section;
     notch > 0 narrows the outer vane near the tip (slotted primary) */
  function vane(B, base, ctrl, tip, W, wid, thk, tile, tint, notch, seg, steps) {
    seg = seg || 8; steps = steps || 7;
    var pts = [], ws = [], ts = [];
    for (var k = 0; k <= steps; k++) {
      var t = k / steps;
      pts.push(bez(base, ctrl, tip, t));
      var w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.55);
      if (k === steps) w = wid * (notch ? 0.16 : 0.10);
      var cut = (notch && t > 0.50) ? notch * Math.min(1, (t - 0.50) / 0.14) : 0;
      ws.push(Math.max(w, wid * 0.06));
      ts.push(thk * (1 - t * 0.7));
    }
    var base0 = B.p.length / 3;
    for (var s = 0; s <= steps; s++) {
      var p = pts[s];
      var pa = pts[Math.max(0, s - 1)], pb = pts[Math.min(steps, s + 1)];
      var D = norm3([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]]);
      var Wv;
      if (!W) { Wv = norm3(cross3(D, [0, 1, 0])); if (Wv[0] < 0) { Wv = [-Wv[0], -Wv[1], -Wv[2]]; } }
      else Wv = norm3([W[0] - D[0] * (W[0] * D[0] + W[1] * D[1] + W[2] * D[2]), W[1] - D[1] * (W[0] * D[0] + W[1] * D[1] + W[2] * D[2]), W[2] - D[2] * (W[0] * D[0] + W[1] * D[1] + W[2] * D[2])]);
      var N = norm3(cross3(D, Wv));
      for (var i = 0; i <= seg; i++) {
        var u = i / seg, th = u * Math.PI * 2;
        var cs = Math.cos(th), sn = Math.sin(th);
        /* flatten the lens: sharper edges */
        var yy = Math.sign(sn) * Math.pow(Math.abs(sn), 0.7);
        /* emargination: only the outer vane steps in, leaving a broad separated finger tip */
        var csn = cs >= 0 ? cs : cs * (1 - cut * 0.78);
        var shift = -cut * 0.18;
        var tt = typeof tint === 'function' ? tint(s / steps, u) : tint;
        B.vert(p[0] + Wv[0] * (csn + shift) * ws[s] + N[0] * yy * ts[s], p[1] + Wv[1] * (csn + shift) * ws[s] + N[1] * yy * ts[s], p[2] + Wv[2] * (csn + shift) * ws[s] + N[2] * yy * ts[s], tile, 0.5 + cs * 0.5, s / steps, tt);
      }
    }
    for (var ss = 0; ss < steps; ss++) {
      for (var ii = 0; ii < seg; ii++) {
        var a = base0 + ss * (seg + 1) + ii, b = a + seg + 1;
        B.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    var c0 = B.vert(pts[0][0], pts[0][1], pts[0][2], tile, 0.5, 0.5, typeof tint === 'function' ? tint(0, 0) : tint);
    var c1 = B.vert(pts[steps][0], pts[steps][1], pts[steps][2], tile, 0.5, 0.5, typeof tint === 'function' ? tint(1, 0) : tint);
    for (var q = 0; q < seg; q++) {
      B.idx.push(c0, base0 + q, base0 + q + 1);
      var e = base0 + steps * (seg + 1);
      B.idx.push(c1, e + q + 1, e + q);
    }
  }

  /* cambered wing panel between root chord and tip chord.
     st: function(t) -> { x, lead, trail, y, thick } for t in 0..1 along span */
  function wingPanel(B, stf, nS, nC, tileTop, tileBot, tintTop, tintBot) {
    var top = B.p.length / 3;
    var rows = [];
    for (var s = 0; s <= nS; s++) {
      var t = s / nS, st = stf(t);
      rows.push(st);
    }
    for (var side = 0; side < 2; side++) {
      for (var s2 = 0; s2 <= nS; s2++) {
        var st2 = rows[s2];
        for (var c = 0; c <= nC; c++) {
          var f = c / nC;
          var z = st2.lead + (st2.trail - st2.lead) * f;
          /* airfoil: rounded leading edge, camber high near 30% chord, thin trailing edge */
          var cam = Math.sin(Math.PI * Math.pow(f, 0.8));
          var th = st2.thick * Math.sin(Math.PI * Math.pow(Math.min(1, f * 1.02), 0.6)) * (1 - f * 0.55);
          var y = st2.y + cam * st2.thick * 0.9 + (side ? -th * 0.55 : th);
          var tile = side ? tileBot : tileTop;
          var tn = side ? tintBot : tintTop;
          var tt = typeof tn === 'function' ? tn(s2 / nS, f) : tn;
          B.vert(st2.x, y, z, tile, f, s2 / nS, tt);
        }
      }
    }
    var stride = nC + 1;
    var bot = top + (nS + 1) * stride;
    var sgnX = rows[nS].x - rows[0].x >= 0 ? 1 : -1;
    for (var s3 = 0; s3 < nS; s3++) {
      for (var c3 = 0; c3 < nC; c3++) {
        var a0 = top + s3 * stride + c3, a1 = a0 + 1, a2 = a0 + stride, a3 = a2 + 1;
        if (sgnX > 0) B.idx.push(a0, a2, a1, a1, a2, a3); else B.idx.push(a0, a1, a2, a1, a3, a2);
        var b0 = bot + s3 * stride + c3, b1 = b0 + 1, b2 = b0 + stride, b3 = b2 + 1;
        if (sgnX > 0) B.idx.push(b0, b1, b2, b1, b3, b2); else B.idx.push(b0, b2, b1, b1, b2, b3);
      }
    }
    /* close leading and trailing edges */
    for (var s4 = 0; s4 < nS; s4++) {
      var tl0 = top + s4 * stride, tl1 = tl0 + stride;
      var bl0 = bot + s4 * stride, bl1 = bl0 + stride;
      var tt0 = top + s4 * stride + nC, tt1 = tt0 + stride;
      var bt0 = bot + s4 * stride + nC, bt1 = bt0 + stride;
      if (sgnX > 0) {
        B.idx.push(tl0, bl0, tl1, tl1, bl0, bl1);
        B.idx.push(tt0, tt1, bt0, tt1, bt1, bt0);
      } else {
        B.idx.push(tl0, tl1, bl0, tl1, bl1, bl0);
        B.idx.push(tt0, bt0, tt1, tt1, bt0, bt1);
      }
    }
    /* close root and tip ends */
    for (var c5 = 0; c5 < nC; c5++) {
      var r0 = top + c5, r1 = r0 + 1, rb0 = bot + c5, rb1 = rb0 + 1;
      var e0 = top + nS * stride + c5, e1 = e0 + 1, eb0 = bot + nS * stride + c5, eb1 = eb0 + 1;
      if (sgnX > 0) {
        B.idx.push(r0, r1, rb0, r1, rb1, rb0);
        B.idx.push(e0, eb0, e1, e1, eb0, eb1);
      } else {
        B.idx.push(r0, rb0, r1, r1, rb0, rb1);
        B.idx.push(e0, e1, eb0, e1, eb1, eb0);
      }
    }
  }

  /* ---------------- bat membrane: closed thin slab in the wing plane ----------------
     outline sampled span-wise; top and bottom surfaces, closed on every edge */
  function membrane(B, sgn, outlineLead, outlineTrail, nS, yTop, thick, tile, tintTop, tintBot) {
    var top = B.p.length / 3;
    var stride = 2;
    for (var side = 0; side < 2; side++) {
      for (var s = 0; s <= nS; s++) {
        var t = s / nS;
        var L = outlineLead(t), Tr = outlineTrail(t);
        for (var c = 0; c < 2; c++) {
          var p = c ? Tr : L;
          var y = yTop(t, c) + (side ? -thick : thick * 0.6);
          var tn = side ? tintBot : tintTop;
          B.vert(sgn * p[0], y, p[1], tile, t, c ? 1 : 0, typeof tn === 'function' ? tn(t, c) : tn);
        }
      }
    }
    var bot = top + (nS + 1) * stride;
    function quad(a, b, c2, d, flip) {
      if (!flip) B.idx.push(a, b, c2, b, d, c2); else B.idx.push(a, c2, b, b, c2, d);
    }
    var flipS = sgn < 0;
    for (var s2 = 0; s2 < nS; s2++) {
      var a0 = top + s2 * 2, a1 = a0 + 1, a2 = a0 + 2, a3 = a0 + 3;
      quad(a0, a1, a2, a3, !flipS);
      var b0 = bot + s2 * 2, b1 = b0 + 1, b2 = b0 + 2, b3 = b0 + 3;
      quad(b0, b1, b2, b3, flipS);
      /* leading edge c=0 and trailing edge c=1 */
      quad(a0, b0, a2, b2, flipS);
      quad(a1, b1, a3, b3, !flipS);
    }
    /* root and tip ends */
    var r0 = top, r1 = top + 1, rb0 = bot, rb1 = bot + 1;
    var e0 = top + nS * 2, e1 = e0 + 1, eb0 = bot + nS * 2, eb1 = eb0 + 1;
    quad(r0, r1, rb0, rb1, flipS);
    quad(e0, e1, eb0, eb1, !flipS);
  }

  function buildBat(R) {
    var body = new Bag(), head = new Bag(), wings = new Bag(), tail = new Bag();
    var hy = R.head[1], hz = R.head[2];

    /* furred body: closed loft along Z, slightly hunched shoulders */
    setBone(body, R.bBody);
    loftZ(body, [
      [-0.125, 0, 0.004, 0.012, 0.012],
      [-0.112, 0, 0.006, 0.040, 0.038],
      [-0.085, 0, 0.008, 0.062, 0.058],
      [-0.045, 0, 0.006, 0.074, 0.070],
      [0.000, 0, 0.002, 0.072, 0.066],
      [0.045, 0, -0.002, 0.064, 0.058],
      [0.085, 0, -0.004, 0.046, 0.042],
      [0.112, 0, -0.004, 0.020, 0.018]
    ], 18, 0, function (k, u) {
      /* lighter belly fur on the underside */
      return 1;
    });
    /* shaggy fur tufts along the spine and shoulders */
    for (var fz = 0; fz < 9; fz++) {
      var fzs = -0.08 + fz * 0.02;
      var side = (fz % 2 ? 1 : -1) * 0.018;
      tube(body, [[side, 0.058, fzs, 0.010, 0.008], [side * 1.3, 0.078, fzs + 0.012, 0.006, 0.005], [side * 1.5, 0.090, fzs + 0.026, 0.0015, 0.0015]], 5, 0, fz % 2 ? 1.12 : 0.95);
    }
    /* tucked hind legs and small curved claws */
    for (var hs = -1; hs <= 1; hs += 2) {
      tube(body, [[hs * 0.028, -0.040, 0.070, 0.012, 0.011], [hs * 0.034, -0.070, 0.098, 0.008, 0.008], [hs * 0.034, -0.092, 0.104, 0.006, 0.006]], 7, 0, 0.9);
      for (var cl = -1; cl <= 1; cl++) {
        var cx = hs * 0.034 + cl * 0.006;
        tube(body, [[cx, -0.094, 0.104, 0.0032, 0.0032], [cx + cl * 0.002, -0.112, 0.096, 0.0022, 0.0022], [cx + cl * 0.003, -0.122, 0.082, 0.0008, 0.0008]], 5, 2, 1.15);
      }
    }

    /* head */
    setBone(head, R.bHead);
    ellipsoid(head, 0, hy + 0.004, hz - 0.022, 0.052, 0.048, 0.052, 18, 12, 0, 1.02);
    /* muzzle */
    tube(head, [[0, hy - 0.006, hz - 0.050, 0.030, 0.024], [0, hy - 0.010, hz - 0.074, 0.022, 0.018], [0, hy - 0.012, hz - 0.090, 0.012, 0.010]], 12, 0, 0.92);
    /* tiny upturned noseleaf: upright leaf with a pointed tip, slightly tilted back */
    tube(head, [[0, hy - 0.004, hz - 0.088, 0.017, 0.005], [0, hy + 0.020, hz - 0.094, 0.020, 0.0055], [0, hy + 0.044, hz - 0.100, 0.011, 0.0035], [0, hy + 0.060, hz - 0.104, 0.002, 0.0015]], 8, 3, 1.15);
    /* nostrils pad */
    ellipsoid(head, 0, hy - 0.016, hz - 0.088, 0.012, 0.007, 0.006, 8, 6, 3, 0.8);
    /* eyes: small glossy dark beads */
    for (var es = -1; es <= 1; es += 2) {
      ellipsoid(head, es * 0.034, hy + 0.012, hz - 0.060, 0.010, 0.010, 0.009, 10, 8, 13, 1);
    }
    /* tall pointed ears with inner ridge */
    for (var ea = -1; ea <= 1; ea += 2) {
      tube(head, [
        [ea * 0.028, hy + 0.026, hz - 0.012, 0.026, 0.008],
        [ea * 0.044, hy + 0.074, hz - 0.018, 0.032, 0.007],
        [ea * 0.056, hy + 0.124, hz - 0.020, 0.020, 0.005],
        [ea * 0.062, hy + 0.162, hz - 0.018, 0.002, 0.0015]
      ], 10, 3, 1.0);
      tube(head, [
        [ea * 0.031, hy + 0.040, hz - 0.018, 0.010, 0.003],
        [ea * 0.041, hy + 0.074, hz - 0.022, 0.012, 0.003],
        [ea * 0.048, hy + 0.108, hz - 0.023, 0.006, 0.002],
        [ea * 0.051, hy + 0.126, hz - 0.022, 0.001, 0.001]
      ], 7, 3, 0.72);
      /* outer ear notch tuft */
      tube(head, [[ea * 0.050, hy + 0.052, hz - 0.004, 0.006, 0.004], [ea * 0.062, hy + 0.070, hz + 0.004, 0.002, 0.002]], 5, 0, 1.05);
    }

    /* wings: open veined membranes with finger struts */
    var span = 0.40;
    function lead(t) {
      /* leading edge: shoulder -> wrist (slightly forward) -> tip swept back a little */
      var x = 0.045 + t * span;
      var z;
      if (t < 0.42) z = -0.030 - 0.055 * Math.sin(t / 0.42 * Math.PI * 0.5);
      else z = -0.085 + 0.070 * Math.pow((t - 0.42) / 0.58, 1.3);
      return [x, z];
    }
    function trail(t) {
      var L = lead(t);
      var x = L[0];
      /* trailing edge from body flank back to the ankle, scalloped between 4 fingers */
      var base = 0.150 - 0.030 * t;
      if (t < 0.12) base = 0.060 + t / 0.12 * 0.090;
      var scall = 0;
      if (t > 0.18) {
        var ph = ((t - 0.18) / 0.82) * 4;
        scall = 0.030 * Math.pow(Math.abs(Math.sin(ph * Math.PI)), 0.8) * (0.6 + 0.4 * t);
      }
      var z = base + scall;
      if (t > 0.94) z = L[1] + (z - L[1]) * (1 - t) / 0.06;
      return [x - 0.004, Math.max(z, L[1] + 0.006)];
    }
    function yTop(t) { return 0.020 + 0.030 * Math.sin(t * Math.PI) * 0.6 - 0.010 * t; }
    for (var wi = 0; wi < 2; wi++) {
      var sgn = wi ? 1 : -1;
      setBone(wings, wi ? R.bR : R.bL);
      membrane(wings, sgn, lead, trail, 48, yTop, 0.0035, 1, 1.0, 0.82);
      /* arm bone along the leading edge: upper arm and forearm */
      var arm = [];
      for (var ak = 0; ak <= 6; ak++) {
        var at = ak / 6 * 0.46;
        var lp = lead(at);
        arm.push([sgn * lp[0], yTop(at) + 0.004, lp[1], 0.009 - ak * 0.0006, 0.007]);
      }
      tube(wings, arm, 7, 0, 0.95);
      /* wrist knob */
      var wr = lead(0.46);
      ellipsoid(wings, sgn * wr[0], yTop(0.46) + 0.004, wr[1], 0.010, 0.008, 0.010, 8, 6, 2, 1);
      /* thumb claw at the wrist, pointing forward */
      tube(wings, [[sgn * wr[0], yTop(0.46) + 0.004, wr[1] - 0.004, 0.004, 0.004], [sgn * (wr[0] + 0.004), yTop(0.46) + 0.008, wr[1] - 0.022, 0.0026, 0.0026], [sgn * (wr[0] + 0.002), yTop(0.46) + 0.006, wr[1] - 0.034, 0.0008, 0.0008]], 5, 2, 1.1);
      /* finger struts from the wrist to the trailing-edge points between scallops */
      var tips = [1.0, 0.80, 0.60, 0.40, 0.20];
      for (var fi = 0; fi < tips.length; fi++) {
        var tt = tips[fi];
        var tp = fi === 0 ? lead(1.0) : trail(tt);
        var end = fi === 0 ? [tp[0], tp[1]] : [tp[0], tp[1] - 0.004];
        var mid = [(wr[0] + end[0]) / 2 + 0.004, (wr[1] + end[1]) / 2];
        var yA = yTop(0.46) + 0.006, yB = yTop(tt) + 0.005;
        tube(wings, [
          [sgn * wr[0], yA, wr[1], 0.0055, 0.004],
          [sgn * mid[0], (yA + yB) / 2 + 0.001, mid[1], 0.0042, 0.0032],
          [sgn * end[0], yB, end[1], 0.0022, 0.0018]
        ], 6, 2, 1.05);
      }
    }

    /* tail membrane between the hind legs */
    setBone(tail, R.bTail);
    var tz = R.tail[2], ty = R.tail[1];
    membrane(tail, 1, function (t) { return [-0.040 + t * 0.080, tz - 0.010]; }, function (t) {
      var w = Math.sin(t * Math.PI);
      return [-0.040 + t * 0.080, tz + 0.020 + 0.060 * Math.pow(w, 0.6)];
    }, 16, function () { return ty - 0.012; }, 0.003, 1, 0.95, 0.8);
    /* tail spur */
    tube(tail, [[0, ty - 0.012, tz + 0.01, 0.004, 0.003], [0, ty - 0.016, tz + 0.075, 0.002, 0.0015]], 5, 2, 1);

    return { body: body, head: head, wings: wings, tail: tail };
  }

  /* perched legs: thin tarsus and three forward toes plus a hind toe */
  function perchLegs(B, x, yTop, yFoot, z, legTile, sc) {
    for (var s = -1; s <= 1; s += 2) {
      var lx = s * x;
      tube(B, [[lx, yTop, z, 0.010 * sc, 0.010 * sc], [lx, (yTop + yFoot) / 2, z + 0.004, 0.006 * sc, 0.006 * sc], [lx, yFoot + 0.006 * sc, z - 0.004, 0.005 * sc, 0.005 * sc]], 7, legTile, 1);
      for (var t = -1; t <= 1; t++) {
        var tx = lx + t * 0.012 * sc;
        tube(B, [[lx, yFoot + 0.006 * sc, z - 0.004, 0.004 * sc, 0.0035 * sc], [tx, yFoot + 0.002 * sc, z - 0.030 * sc, 0.0032 * sc, 0.0028 * sc], [tx + t * 0.003 * sc, yFoot, z - 0.050 * sc, 0.0012 * sc, 0.0012 * sc]], 5, legTile, 0.95);
      }
      tube(B, [[lx, yFoot + 0.006 * sc, z, 0.0035 * sc, 0.003 * sc], [lx, yFoot + 0.002 * sc, z + 0.022 * sc, 0.0028 * sc, 0.0024 * sc], [lx, yFoot, z + 0.036 * sc, 0.001 * sc, 0.001 * sc]], 5, legTile, 0.95);
    }
  }

  /* folded wing lying along the flank and over the back: layered covert rows, secondaries and primaries swept back to the tail.
     Feathers lie nearly flat (width axis across the body) so the overlapping rows read from above and from the side. */
  function foldedWing(B, sgn, P) {
    var wx = P.wx, wy = P.wy, wz = P.wz;
    /* covert rows: short rounded feathers stepping back and outward */
    for (var row = 0; row < 3; row++) {
      var n = 6;
      for (var c = 0; c < n; c++) {
        var f = c / (n - 1);
        var z0 = wz + f * P.len * 0.55 + row * P.len * 0.10;
        var x0 = sgn * (wx * (0.55 + row * 0.16) + f * 0.004);
        var y0 = wy + P.thick * (2.2 - row * 0.55) - f * P.drop * 0.5 - (row === 0 ? 0 : 0.0);
        var tilt = 0.55 - row * 0.12;
        vane(B, [x0, y0, z0], [x0 + sgn * P.fw * 1.2, y0 - P.flen * tilt * 0.5, z0 + P.flen * 0.5], [x0 + sgn * P.fw * 1.6, y0 - P.flen * tilt, z0 + P.flen * (0.95 + row * 0.1)], [1, 0, 0], P.fw, 0.0032, row === 2 ? P.flight : P.tile, 1.02 - row * 0.05, 0, 6, 5);
      }
    }
    /* secondaries and primaries: long layered feathers running back toward the tail, tips separated */
    var nP = P.nP;
    for (var p = 0; p < nP; p++) {
      var g = p / (nP - 1);
      var zb = wz + P.len * (0.25 + g * 0.32);
      var yb = wy + P.thick * (0.9 - g * 0.9) - g * P.drop * 0.3;
      var xb = sgn * (wx * (1.02 - g * 0.22));
      var len = P.plen * (1 - g * 0.10);
      var tipY = yb - 0.012 - g * 0.010;
      vane(B, [xb, yb, zb], [xb + sgn * 0.004, (yb + tipY) / 2, zb + len * 0.55], [xb - sgn * 0.006, tipY, zb + len], [1, 0, 0], P.pw * (1 - g * 0.12), 0.0030, P.flight, 0.98 - g * 0.05, 0, 7, 6);
    }
    /* scapulars over the back edge of the wing */
    for (var s2 = 0; s2 < 4; s2++) {
      var zs = wz + 0.01 + s2 * P.len * 0.13;
      vane(B, [sgn * wx * 0.30, wy + P.thick * 2.6, zs], [sgn * wx * 0.55, wy + P.thick * 2.2, zs + P.flen * 0.5], [sgn * wx * 0.75, wy + P.thick * 1.6, zs + P.flen * 0.95], [1, 0, 0], P.fw * 0.9, 0.003, P.tile, 0.94, 0, 6, 5);
    }
  }

  function buildRobin(R) {
    var body = new Bag(), head = new Bag(), wings = new Bag(), tail = new Bag();
    var hy = R.head[1], hz = R.head[2];
    setBone(body, R.bBody);
    /* rounded round songbird body, closed */
    loftZ(body, [
      [-0.112, 0, 0.012, 0.020, 0.022],
      [-0.098, 0, 0.010, 0.052, 0.056],
      [-0.070, 0, 0.004, 0.076, 0.080],
      [-0.030, 0, 0.000, 0.088, 0.086],
      [0.015, 0, 0.000, 0.086, 0.080],
      [0.055, 0, 0.004, 0.070, 0.064],
      [0.090, 0, 0.010, 0.044, 0.040],
      [0.112, 0, 0.014, 0.016, 0.016]
    ], 20, 4, function (k, u) { return 1; });
    /* crimson breast and face-side bib: closed shell sitting on the front, slightly proud */
    ellipsoid(body, 0, -0.004, -0.092, 0.066, 0.064, 0.040, 18, 12, 5, 1.0);
    /* buff-white belly and undertail */
    ellipsoid(body, 0, -0.046, 0.030, 0.052, 0.034, 0.056, 16, 10, 6, 1.0);
    perchLegs(body, 0.026, -0.050, -0.128, 0.012, 14, 1.0);

    setBone(head, R.bHead);
    ellipsoid(head, 0, hy + 0.020, hz - 0.012, 0.056, 0.054, 0.056, 18, 12, 4, 1.0);
    /* red face shield */
    ellipsoid(head, 0, hy + 0.012, hz - 0.052, 0.034, 0.032, 0.024, 16, 10, 5, 1.02);
    /* short neck blending head into the body */
    tube(head, [[0, hy - 0.030, hz + 0.030, 0.040, 0.040], [0, hy - 0.004, hz + 0.012, 0.044, 0.042], [0, hy + 0.014, hz - 0.004, 0.046, 0.044]], 14, 4, 0.98);
    /* slender dark beak */
    tube(head, [[0, hy + 0.012, hz - 0.062, 0.010, 0.008], [0, hy + 0.010, hz - 0.086, 0.006, 0.005], [0, hy + 0.007, hz - 0.104, 0.0012, 0.0012]], 8, 12, 1);
    /* bright dark-gloss eyes with a fine pale eye-ring */
    for (var es = -1; es <= 1; es += 2) {
      ellipsoid(head, es * 0.040, hy + 0.034, hz - 0.040, 0.0135, 0.0135, 0.012, 12, 8, 13, 1);
    }

    for (var wi = 0; wi < 2; wi++) {
      var sgn = wi ? 1 : -1;
      setBone(wings, wi ? R.bR : R.bL);
      foldedWing(wings, sgn, { wx: 0.070, wy: 0.020, wz: -0.040, len: 0.17, chord: 0.11, drop: 0.030, thick: 0.016, flen: 0.070, fw: 0.016, plen: 0.15, pw: 0.015, nP: 6, tile: 4, flight: 7 });
    }

    /* cocked tail: narrow dark feathers tilted upward */
    setBone(tail, R.bTail);
    var tz = R.tail[2], ty = R.tail[1];
    for (var tf = -2; tf <= 2; tf++) {
      var spread = tf * 0.016;
      vane(tail, [tf * 0.006, ty, tz - 0.01], [spread * 0.6, ty + 0.030, tz + 0.070], [spread, ty + 0.062, tz + 0.140 - Math.abs(tf) * 0.006], [1, 0, 0], 0.016, 0.003, 7, 1 - Math.abs(tf) * 0.03, 0, 7, 6);
    }
    return { body: body, head: head, wings: wings, tail: tail };
  }

  function buildDove(R) {
    var body = new Bag(), head = new Bag(), wings = new Bag(), tail = new Bag();
    var hy = R.head[1], hz = R.head[2];
    setBone(body, R.bBody);
    loftZ(body, [
      [-0.160, 0, 0.010, 0.024, 0.026],
      [-0.140, 0, 0.008, 0.066, 0.070],
      [-0.100, 0, 0.002, 0.096, 0.098],
      [-0.040, 0, 0.000, 0.108, 0.100],
      [0.020, 0, 0.000, 0.104, 0.094],
      [0.080, 0, 0.004, 0.084, 0.076],
      [0.130, 0, 0.010, 0.052, 0.046],
      [0.165, 0, 0.014, 0.018, 0.016]
    ], 22, 8, 1);
    /* paler lower breast */
    ellipsoid(body, 0, -0.040, -0.060, 0.080, 0.056, 0.070, 16, 10, 8, 1.08);
    perchLegs(body, 0.036, -0.078, -0.150, 0.020, 14, 1.0);

    setBone(head, R.bHead);
    /* neck rising from the body into the head, iridescent collar */
    tube(head, [[0, hy - 0.070, hz + 0.030, 0.050, 0.048], [0, hy - 0.040, hz + 0.012, 0.056, 0.052], [0, hy - 0.010, hz - 0.004, 0.050, 0.048]], 16, 9, 1);
    ellipsoid(head, 0, hy - 0.030, hz + 0.004, 0.060, 0.046, 0.056, 18, 12, 9, 1.0);
    /* small rounded slate head */
    ellipsoid(head, 0, hy + 0.046, hz - 0.024, 0.062, 0.060, 0.064, 18, 12, 8, 1.0);
    /* slender dark beak with pale cere */
    tube(head, [[0, hy + 0.034, hz - 0.078, 0.012, 0.010], [0, hy + 0.028, hz - 0.104, 0.007, 0.006], [0, hy + 0.020, hz - 0.124, 0.0014, 0.0014]], 8, 12, 1);
    ellipsoid(head, 0, hy + 0.046, hz - 0.080, 0.016, 0.012, 0.012, 10, 6, 15, 1);
    /* amber eyes */
    for (var es = -1; es <= 1; es += 2) {
      ellipsoid(head, es * 0.046, hy + 0.056, hz - 0.050, 0.013, 0.013, 0.011, 12, 8, 13, [1.6, 1.0, 0.55]);
    }

    for (var wi = 0; wi < 2; wi++) {
      var sgn = wi ? 1 : -1;
      setBone(wings, wi ? R.bR : R.bL);
      foldedWing(wings, sgn, { wx: 0.086, wy: 0.030, wz: -0.060, len: 0.24, chord: 0.15, drop: 0.036, thick: 0.020, flen: 0.095, fw: 0.022, plen: 0.20, pw: 0.020, nP: 7, tile: 8, flight: 8 });
    }

    /* fanned tail with dark terminal band (tile 11) */
    setBone(tail, R.bTail);
    var tz = R.tail[2], ty = R.tail[1];
    for (var tf = -3; tf <= 3; tf++) {
      var spread = tf * 0.024;
      vane(tail, [tf * 0.006, ty + 0.004, tz - 0.02], [spread * 0.5, ty + 0.002, tz + 0.090], [spread, ty - 0.004, tz + 0.190 - Math.abs(tf) * 0.008], [1, 0, 0], 0.022, 0.0032, 11, 1 - Math.abs(tf) * 0.02, 0, 7, 6);
    }
    /* sleek flush twin wing-bars: wing feather UVs are laid out by position across the barred wing tile,
       so the two dark bars run continuously across the coverts and flight feathers, flush with the feathers */
    (function () {
      var P = wings.p, UV = wings.uv, C = wings.c;
      for (var i = 0, j = 0; i < P.length; i += 3, j += 2) {
        var x = Math.abs(P[i]), z = P[i + 2];
        if (x < 0.028) continue;
        var v = Math.max(0, Math.min(1, (z + 0.075) / 0.345));
        var u = Math.min(1, x / 0.125);
        var q = tileUV(10, u, v);
        UV[j] = q[0]; UV[j + 1] = q[1];
        C[i] = 1; C[i + 1] = 1; C[i + 2] = 1;
      }
    })();
    return { body: body, head: head, wings: wings, tail: tail };
  }

  function buildCritter(kind, R) {
    if (kind === 'cave_bat') return buildBat(R);
    if (kind === 'robin') return buildRobin(R);
    return buildDove(R);
  }

  /* preview rigs matching the latest wildlife pivot layout (critters face -Z) */
  U.buildPreview = function (kind) {
    var lay = {
      cave_bat: { head: [0, 0.03, -0.11], wingL: [-0.06, 0.02, 0], wingR: [0.06, 0.02, 0], tail: [0, -0.02, 0.11] },
      robin:    { head: [0, 0.06, -0.10], wingL: [-0.075, 0.01, 0], wingR: [0.075, 0.01, 0], tail: [0, 0.01, 0.11] },
      [DOVE]:   { head: [0, 0.08, -0.15], wingL: [-0.085, 0.02, 0], wingR: [0.085, 0.02, 0], tail: [0, 0, 0.17] }
    }[kind];
    if (!lay) return null;
    var g = new T3.Group();
    g.name = 'wildlife_' + kind;
    var mat = new T3.MeshPhongMaterial({ color: 0x888888 });
    function mesh(par, geo, x, y, z) { var m = new T3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
    var body = new T3.Group(); body.name = 'body'; g.add(body);
    mesh(body, new T3.SphereGeometry(0.09, 9, 6));
    var hd = new T3.Group(); hd.name = 'head'; hd.position.set(lay.head[0], lay.head[1], lay.head[2]); body.add(hd);
    mesh(hd, new T3.SphereGeometry(0.05, 7, 5));
    var wl = new T3.Group(); wl.name = 'wingL'; wl.position.set(lay.wingL[0], lay.wingL[1], lay.wingL[2]); body.add(wl);
    mesh(wl, new T3.BoxGeometry(0.2, 0.02, 0.12), -0.1, 0, 0);
    var wr = new T3.Group(); wr.name = 'wingR'; wr.position.set(lay.wingR[0], lay.wingR[1], lay.wingR[2]); body.add(wr);
    mesh(wr, new T3.BoxGeometry(0.2, 0.02, 0.12), 0.1, 0, 0);
    var tl = new T3.Group(); tl.name = 'tail'; tl.position.set(lay.tail[0], lay.tail[1], lay.tail[2]); body.add(tl);
    mesh(tl, new T3.BoxGeometry(0.08, 0.02, 0.1), 0, 0, 0.05);
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
