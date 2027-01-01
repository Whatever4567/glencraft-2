
/* GLX-SKY-CAVES-4K-371 (Modelz): 4K Scottish Highland sky and coastal birds sculpt pass.
   Highland Golden Eagle (wildlife_golden_eagle), Highland Raven (wildlife_crow) and Coastal Seagull (wildlife_seagull).
   Audit of game.html on origin/main: glx-scottish-wildlife-335 builds and spawns golden_eagle (peaks), crow (black castle),
   seagull (beach), pigeon (skeleton castle), robin (clansman) and cave_bat (caves); later passes glx-wildlife-4k-338,
   glx-hd-mobs-match-345 and glx-mobs-4k-uhd-deep rebuild the same rigs with identical pivot names and layout
   (body, head, wingL, wingR, tail; wings flap by rotation.z), and glx-glb-all21-hd can attach a static GLB overlay.
   Chosen 3: the three largest, most iconic and distinct sky/coastal rigs: eagle (broad slotted primaries), raven (wedge tail,
   stout bill) and seagull (long pointed wings). Pigeon and robin share the small-bird rig; the cave bat is smaller and cave-bound.
   This pass hides the older meshes and late overlays while it is on (restored by the off-switch) and attaches smooth skinned
   sculpts on the creature root bound to the existing animated pivots (pivots are never moved).
   Strictly additive. Off-switches: ?noSkyCaves371=1, window.__noSkyCaves371, localStorage.glen_noskycaves371 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function skyCaves371(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noskycaves371') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noSkyCaves371 || /[?&]noSkyCaves371=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__skyCaves371 = { ver: '371', on: 0, off: 0, upgraded: 0, byKind: { golden_eagle: 0, crow: 0, seagull: 0 }, restored: 0, err: null, records: [] };
  if (!T3 || isOff()) {
    U.off = 1;
    U.stats = function () { return { off: 1, upgraded: 0 }; };
    U.buildPreview = function () { return null; };
    U.restore = function () {};
    return;
  }
  U.on = 1;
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
  /* tiles: 0 eagle brown contour feather, 1 eagle golden-brown nape hackles, 2 eagle dark flight feather,
     3 eagle barred grey-brown tail, 4 raven blue-black body feather, 5 raven iridescent flight feather,
     6 gull white body feather, 7 gull slate-grey mantle, 8 gull black wingtip with light spots,
     9 golden beak / cere / legs, 10 raven stout black bill, 11 dark talon horn, 12 eye,
     13 gull light tail, 14 soft down / light feather edge, 15 gull red bill spot */
  var TILE = [
    [92, 64, 40], [176, 132, 66], [58, 42, 28], [112, 98, 80],
    [30, 31, 40], [24, 26, 38], [236, 236, 232], [156, 166, 176],
    [34, 36, 42], [214, 170, 52], [26, 25, 28], [44, 38, 32],
    [150, 104, 30], [226, 228, 228], [168, 146, 112], [190, 52, 34]
  ];
  /* overlapping feather rows: returns [shade, rachisFlag, edgeFlag] */
  function featherPat(lx, ly, fw, fh, seed) {
    var row = Math.floor(ly / fh);
    var off = (row % 2) * fw * 0.5;
    var col = Math.floor((lx + off) / fw);
    var fx = ((lx + off) % fw) / fw - 0.5;
    var fy = (ly % fh) / fh;
    /* rounded feather tip: distance from centre line grows toward the tip */
    var halfW = 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, fy - 0.55) / 0.5, 2) * 0.92));
    var inside = Math.abs(fx) < halfW;
    var k = 0, rach = 0, edge = 0;
    if (inside) {
      k += 0.10 * (1 - fy) - 0.04;
      /* barbs: fine diagonal lines from the rachis */
      var barb = Math.sin((fy * fh + Math.abs(fx) * fw * 0.9) * 1.35 + hash(col, row, seed) * 3);
      k += barb * 0.045;
      if (Math.abs(fx) < 0.035) { k += 0.16; rach = 1; }
      /* light rim just inside the feather edge, dark shadow at the edge */
      var dEdge = halfW - Math.abs(fx);
      if (dEdge < 0.06) { k -= 0.22 * (1 - dEdge / 0.06); edge = 1; }
      else if (dEdge < 0.13) k += 0.05;
      k += (hash(col, row, seed + 3) - 0.5) * 0.14;
      /* the overlapped base of the next row casts a shadow */
      if (fy < 0.08) k -= 0.10;
    } else {
      k -= 0.2;
    }
    return [k, rach, edge, fx, fy, hash(col, row, seed + 7)];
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
        if (tile <= 8 || tile === 13 || tile === 14) {
          var flight = tile === 2 || tile === 5 || tile === 8;
          var fp = featherPat(lx, ly, flight ? 30 : 40, flight ? 92 : 46, 5 + tile);
          k = fp[0];
          if (flight) {
            /* long flight feathers: lengthwise barbs, light shaft */
            var vane = Math.sin(lx * 0.9 + ly * 0.12) * 0.03;
            k += vane;
          }
          if (tile === 0) {
            var light = fbm(lx * 0.02, ly * 0.02, 17);
            if (light > 0.6) { r += 26; g += 20; b += 12; }
          } else if (tile === 1) {
            /* lanceolate hackles: narrow, bright golden streaks */
            var hp = featherPat(lx, ly, 22, 70, 41);
            k = hp[0] * 1.1 + (Math.abs(hp[3]) < 0.08 ? 0.12 : 0);
            if (hp[5] > 0.7) { r += 22; g += 16; }
          } else if (tile === 3) {
            var band = Math.sin(ly * 0.075) ;
            if (band > 0.35) { r *= 0.62; g *= 0.62; b *= 0.64; }
            if (ly > 226) { r *= 0.45; g *= 0.45; b *= 0.48; }
          } else if (tile === 4 || tile === 5) {
            /* iridescent blue-violet sheen bands across the feather rows */
            var sh = Math.sin(ly * 0.05 + lx * 0.012 + fbm(lx * 0.01, ly * 0.01, 23) * 4);
            var amt = Math.max(0, sh) * (tile === 5 ? 0.9 : 0.55);
            r = r * (1 - amt) + 44 * amt; g = g * (1 - amt) + 58 * amt; b = b * (1 - amt) + 112 * amt;
            var pu = Math.max(0, -sh) * 0.35;
            r = r * (1 - pu) + 62 * pu; g = g * (1 - pu) + 40 * pu; b = b * (1 - pu) + 92 * pu;
          } else if (tile === 6 || tile === 13) {
            k *= 0.7;
            if (tile === 13 && ly > 214) { r = 70; g = 72; b = 78; }
          } else if (tile === 7) {
            k *= 0.85;
            if (fp[2]) { r += 30; g += 30; b += 28; }
          } else if (tile === 8) {
            /* white mirror spots near the tip of the black primaries */
            var sx = (lx % 60) - 30, sy = (ly % 128) - 96;
            if (sx * sx / 90 + sy * sy / 150 < 1 && ly > 60) { r = 226; g = 228; b = 228; }
          } else if (tile === 14) {
            k *= 0.6;
          }
          k += (fine - 0.5) * 0.04;
        } else if (tile === 9) {
          k = (fbm(lx * 0.04, ly * 0.04, 21) - 0.5) * 0.18 + (noise(lx * 0.5, ly * 0.06, 4) - 0.5) * 0.08;
          if ((ly % 46) < 2) k -= 0.12; /* scute lines on legs */
        } else if (tile === 10) {
          k = (noise(lx * 0.4, ly * 0.05, 8) - 0.5) * 0.25;
          if (lx > 150 && ly < 90) { r += 30; g += 30; b += 32; }
        } else if (tile === 11) {
          k = (noise(lx * 0.06, ly * 0.3, 23) - 0.5) * 0.3;
          if ((ly % 28) < 2) k -= 0.18;
        } else if (tile === 12) {
          var ex = lx - 128, ey = ly - 128, er = Math.sqrt(ex * ex + ey * ey) / 128;
          if (er < 0.46) { r = 10; g = 9; b = 8; }
          else if (er < 0.56) { r = 40; g = 28; b = 12; }
          k = 0.08 - er * 0.12;
          if (ex < -30 && ey < -30 && er < 0.4) { r = 210; g = 210; b = 205; }
        } else if (tile === 15) {
          k = (fbm(lx * 0.05, ly * 0.05, 31) - 0.5) * 0.15;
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
  try { if (WIN.__glxAtlasBake) BAKE = WIN.__glxAtlasBake.create({ id: 'atlas290', fns: [hash, noise, fbm, featherPat, atlasPixels], vars: { TILE: TILE }, paint: atlasPixels, count: 2, len: 1024 * 1024 * 4 }); } catch (_) { BAKE = null; }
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
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.006, shininess: 16, specular: 0x222222, vertexColors: true });
    MAT.userData.__s371 = 1;
    if (BAKE) BAKE.hold(MAT);
    return MAT;
  }

  /* ---------------- rig discovery ---------------- */
  function byName(root, n) { return root.getObjectByName ? root.getObjectByName(n) : null; }
  function kindOfRoot(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    var nm = root.name;
    if (nm !== 'wildlife_golden_eagle' && nm !== 'wildlife_crow' && nm !== 'wildlife_seagull') return null;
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
    R.tail = tail ? rel(root, tail) : [0, R.body[1], R.body[2] + 0.25];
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

  /* ---------------- species specs (root space, birds face -Z) ---------------- */
  var SPEC = {
    golden_eagle: {
      body: 0, nape: 1, flight: 2, tailT: 3, beak: 9,
      len: 1.0, wide: 1.0, span: 1.12, chord: 0.40, prim: 7, slotted: 1, dihedral: 0.10,
      tailLen: 0.46, tailW: 0.15, tailShape: 'square', brow: 1, hook: 1,
      belly: [1.12, 1.08, 1.0], back: [0.86, 0.86, 0.88]
    },
    crow: {
      body: 4, nape: 5, flight: 5, tailT: 5, beak: 10,
      len: 0.62, wide: 0.62, span: 0.66, chord: 0.25, prim: 6, slotted: 0.6, dihedral: 0.06,
      tailLen: 0.34, tailW: 0.10, tailShape: 'wedge', brow: 0, hook: 0.35,
      belly: [1.0, 1.0, 1.05], back: [0.9, 0.92, 1.0]
    },
    seagull: {
      body: 6, nape: 6, flight: 7, tailT: 13, beak: 9,
      len: 0.56, wide: 0.54, span: 0.56, chord: 0.20, prim: 6, slotted: 0.25, dihedral: 0.05,
      tailLen: 0.24, tailW: 0.085, tailShape: 'square', brow: 0, hook: 0.15,
      belly: [1.0, 1.0, 1.0], back: [1.0, 1.0, 1.0]
    }
  };

  function buildBird(kind, R) {
    var S = SPEC[kind];
    var out = {};
    var by = R.body[1], bz = R.body[2];
    var L = S.len, Wd = S.wide;
    var gull = kind === 'seagull', raven = kind === 'crow', eagle = kind === 'golden_eagle';

    /* ---------- BODY: torso, neck root, feathered legs, tucked talons ---------- */
    var B = new Bag(); setBone(B, R.bBody);
    var zF = bz - 0.40 * L, zB = bz + 0.36 * L;
    loftZ(B, [
      [zB, 0, by + 0.01 * L, 0.045 * Wd, 0.040 * Wd],
      [bz + 0.28 * L, 0, by + 0.005 * L, 0.105 * Wd, 0.090 * Wd],
      [bz + 0.12 * L, 0, by - 0.005 * L, 0.150 * Wd, 0.125 * Wd],
      [bz - 0.06 * L, 0, by - 0.005 * L, 0.168 * Wd, 0.142 * Wd],
      [bz - 0.22 * L, 0, by + 0.010 * L, 0.150 * Wd, 0.140 * Wd],
      [bz - 0.32 * L, 0, by + 0.030 * L, 0.112 * Wd, 0.112 * Wd],
      [zF, 0, by + 0.045 * L, 0.070 * Wd, 0.072 * Wd]
    ], 22, S.body, function (k, u) {
      /* u around: seam at back; lower belly lighter */
      var ang = u * Math.PI * 2;
      var low = Math.max(0, -Math.sin(ang + Math.PI * 0.5) * 0 + 0);
      return 1;
    });
    /* breast plumage swell, smooth chest */
    ellipsoid(B, 0, by - 0.045 * L, bz - 0.20 * L, 0.135 * Wd, 0.105 * Wd, 0.15 * L, 18, 12, gull ? 6 : S.body, S.belly);
    /* scapular feather layers on the back */
    for (var sc = 0; sc < 5; sc++) {
      var sx = (sc - 2) * 0.045 * Wd;
      vane(B, [sx, by + 0.12 * Wd, bz - 0.16 * L], [sx * 1.2, by + 0.135 * Wd, bz + 0.02 * L], [sx * 1.3, by + 0.10 * Wd, bz + 0.20 * L], [1, 0, 0], 0.040 * Wd, 0.010 * Wd, S.body, S.back, 0, 6, 5);
    }
    /* feathered thighs and tucked legs with curved talons */
    for (var lg = -1; lg <= 1; lg += 2) {
      var lx = lg * 0.075 * Wd;
      ellipsoid(B, lx, by - 0.12 * Wd, bz + 0.05 * L, 0.050 * Wd, 0.070 * Wd, 0.085 * L, 12, 8, S.body, S.back);
      if (eagle) {
        /* feathered tarsi (trousers) down to the toes */
        tube(B, [[lx, by - 0.15 * Wd, bz + 0.06 * L, 0.040 * Wd, 0.040 * Wd], [lx, by - 0.21 * Wd, bz + 0.02 * L, 0.034 * Wd, 0.034 * Wd], [lx, by - 0.25 * Wd, bz - 0.02 * L, 0.026 * Wd, 0.026 * Wd]], 10, 1, 1, true);
      } else {
        tube(B, [[lx, by - 0.13 * Wd, bz + 0.05 * L, 0.014 * Wd, 0.014 * Wd], [lx, by - 0.17 * Wd, bz + 0.09 * L, 0.011 * Wd, 0.011 * Wd]], 8, gull ? 9 : 11, 1, true);
      }
      var fy = eagle ? by - 0.25 * Wd : by - 0.17 * Wd;
      var fz = eagle ? bz - 0.02 * L : bz + 0.08 * L;
      var toeT = raven ? 11 : 9;
      for (var to = -1; to <= 1; to++) {
        var tx0 = lx + to * 0.018 * Wd;
        tube(B, [
          [tx0, fy, fz, 0.011 * Wd, 0.010 * Wd],
          [tx0 + to * 0.008 * Wd, fy - 0.012 * Wd, fz - 0.045 * L, 0.009 * Wd, 0.008 * Wd],
          [tx0 + to * 0.012 * Wd, fy + 0.004 * Wd, fz - 0.080 * L, 0.004 * Wd, 0.004 * Wd]
        ], 7, toeT, 1, true);
        /* dark curved claw */
        tube(B, [
          [tx0 + to * 0.012 * Wd, fy + 0.004 * Wd, fz - 0.078 * L, 0.005 * Wd, 0.004 * Wd],
          [tx0 + to * 0.013 * Wd, fy - 0.004 * Wd, fz - 0.098 * L, 0.003 * Wd, 0.003 * Wd],
          [tx0 + to * 0.013 * Wd, fy - 0.016 * Wd, fz - 0.104 * L, 0.0008 * Wd, 0.0008 * Wd]
        ], 6, 11, 1, true);
      }
      /* hind toe */
      tube(B, [[lx, fy, fz + 0.005 * L, 0.009 * Wd, 0.008 * Wd], [lx, fy - 0.004 * Wd, fz + 0.040 * L, 0.006 * Wd, 0.006 * Wd], [lx, fy - 0.014 * Wd, fz + 0.058 * L, 0.001 * Wd, 0.001 * Wd]], 6, 11, 1, true);
    }
    out.body = B;

    /* ---------- HEAD: skull, neck blend, brow, beak, eyes ---------- */
    var H = new Bag(); setBone(H, R.bHead);
    var hx = R.head[0], hy = R.head[1], hz = R.head[2];
    /* neck rising from the breast into the skull (smooth transition, overlaps body) */
    tube(H, [
      [0, by + 0.03 * L, bz - 0.26 * L, 0.105 * Wd, 0.100 * Wd],
      [hx, hy - 0.02 * L, hz + 0.06 * L, 0.092 * Wd, 0.090 * Wd],
      [hx, hy + 0.005 * L, hz - 0.01 * L, 0.080 * Wd, 0.080 * Wd]
    ], 18, eagle ? 1 : S.body, 1, true);
    var hs = eagle ? 1.0 : raven ? 0.62 : 0.58;
    ellipsoid(H, hx, hy + 0.025 * hs, hz - 0.07 * hs, 0.105 * hs, 0.098 * hs, 0.125 * hs, 20, 14, eagle ? 0 : S.body, 1, function (nx, ny, nz) {
      /* slightly flattened crown */
      return ny > 0.6 ? 0.97 : 1;
    });
    if (eagle) {
      /* golden-brown nape hackles, layered lanceolate feathers */
      for (var hk = 0; hk < 9; hk++) {
        var a = (hk - 4) / 4;
        var bx = a * 0.075, bz0 = hz + 0.02 + Math.abs(a) * 0.01;
        vane(H, [bx, hy + 0.07, bz0], [bx * 1.25, hy + 0.02, hz + 0.12], [bx * 1.45, hy - 0.07 - (hk % 2) * 0.015, hz + 0.19], [1, 0, 0], 0.020, 0.006, 1, 1, 0, 6, 5);
      }
      for (var hk2 = -2; hk2 <= 2; hk2++) {
        vane(H, [hk2 * 0.03, hy + 0.10, hz - 0.02], [hk2 * 0.036, hy + 0.06, hz + 0.08], [hk2 * 0.04, hy - 0.01, hz + 0.14], [1, 0, 0], 0.018, 0.005, 1, [1.08, 1.04, 0.95], 0, 6, 5);
      }
    }
    if (raven) {
      /* shaggy throat hackles */
      for (var rh = -2; rh <= 2; rh++) {
        vane(H, [rh * 0.022, hy - 0.05 * hs, hz - 0.10 * hs], [rh * 0.026, hy - 0.10 * hs, hz - 0.13 * hs], [rh * 0.03, hy - 0.15 * hs, hz - 0.10 * hs], [1, 0, 0], 0.014, 0.004, 5, 1, 0, 6, 4);
      }
    }
    /* beak */
    var bz1 = hz - 0.16 * hs;
    if (eagle) {
      /* cere */
      ellipsoid(H, hx, hy + 0.005, bz1 + 0.02, 0.046, 0.040, 0.030, 12, 8, 9, [1.05, 1.0, 0.7]);
      tube(H, [
        [hx, hy + 0.012, bz1 + 0.02, 0.040, 0.036],
        [hx, hy + 0.010, bz1 - 0.05, 0.034, 0.034],
        [hx, hy - 0.012, bz1 - 0.105, 0.024, 0.028],
        [hx, hy - 0.050, bz1 - 0.135, 0.013, 0.016],
        [hx, hy - 0.088, bz1 - 0.125, 0.003, 0.004]
      ], 12, 9, 1, true);
      /* lower mandible */
      tube(H, [[hx, hy - 0.030, bz1 + 0.01, 0.030, 0.018], [hx, hy - 0.040, bz1 - 0.06, 0.022, 0.014], [hx, hy - 0.040, bz1 - 0.10, 0.008, 0.006]], 10, 9, [0.92, 0.9, 0.85], true);
    } else if (raven) {
      tube(H, [
        [hx, hy + 0.005, bz1 + 0.03 * hs, 0.034 * hs * 1.5, 0.034 * hs * 1.5],
        [hx, hy - 0.002, bz1 - 0.05 * hs, 0.026 * hs * 1.4, 0.028 * hs * 1.4],
        [hx, hy - 0.018, bz1 - 0.13 * hs, 0.014 * hs * 1.3, 0.016 * hs * 1.3],
        [hx, hy - 0.040, bz1 - 0.19 * hs, 0.003, 0.003]
      ], 12, 10, 1, true);
      /* bristle feathers over the base of the bill */
      for (var bb = -1; bb <= 1; bb++) vane(H, [bb * 0.018, hy + 0.02, bz1 + 0.03 * hs], [bb * 0.014, hy + 0.005, bz1 - 0.03 * hs], [bb * 0.008, hy - 0.005, bz1 - 0.09 * hs], [1, 0, 0], 0.010, 0.003, 5, 1, 0, 5, 4);
    } else {
      tube(H, [
        [hx, hy + 0.004, bz1 + 0.03 * hs, 0.020, 0.019],
        [hx, hy + 0.000, bz1 - 0.05 * hs, 0.016, 0.016],
        [hx, hy - 0.006, bz1 - 0.12 * hs, 0.012, 0.013],
        [hx, hy - 0.020, bz1 - 0.17 * hs, 0.004, 0.005]
      ], 12, 9, 1, true);
      /* red gonys spot on the lower bill */
      ellipsoid(H, hx, hy - 0.020, bz1 - 0.115 * hs, 0.012, 0.009, 0.014, 8, 6, 15, 1);
    }
    /* eyes and brow ridges */
    for (var es = -1; es <= 1; es += 2) {
      var exx = hx + es * 0.082 * hs, eyy = hy + 0.045 * hs, ezz = hz - 0.105 * hs;
      var ek = gull ? 0.66 : 1;
      ellipsoid(H, exx, eyy, ezz, 0.024 * hs * ek, 0.023 * hs * ek, 0.024 * hs * ek, 12, 8, 12, eagle ? 1 : raven ? [0.35, 0.35, 0.4] : [0.55, 0.55, 0.5]);
      if (eagle) {
        /* heavy supraorbital ridge projecting over the eye */
        ellipsoid(H, exx + es * 0.004, eyy + 0.024, ezz - 0.004, 0.030, 0.014, 0.046, 10, 6, 0, [0.8, 0.8, 0.8], null, [-0.25, 0]);
      }
    }
    out.head = H;

    /* ---------- WINGS ---------- */
    var W = new Bag();
    for (var ws = 0; ws < 2; ws++) {
      var sgn = ws === 0 ? -1 : 1;
      var wp = sgn < 0 ? R.wL : R.wR;
      setBone(W, sgn < 0 ? R.bL : R.bR);
      buildWing(W, S, kind, sgn, wp, R);
    }
    out.wings = W;

    /* ---------- TAIL ---------- */
    var Tl = new Bag(); setBone(Tl, R.bTail);
    var tp = R.tail;
    var nT = eagle ? 7 : raven ? 7 : 6;
    for (var tf = 0; tf < nT; tf++) {
      var q = (tf - (nT - 1) / 2) / ((nT - 1) / 2);
      var len = S.tailLen * (S.tailShape === 'wedge' ? 1 - Math.abs(q) * 0.32 : 1 - Math.abs(q) * 0.06);
      var bx2 = q * S.tailW * 0.35;
      var ex2 = q * S.tailW * (S.tailShape === 'wedge' ? 1.0 : 1.35);
      vane(Tl, [bx2, tp[1] + 0.005, tp[2] - 0.04], [q * S.tailW * 0.7, tp[1] + 0.004, tp[2] + len * 0.5], [ex2, tp[1] - 0.004 + Math.abs(q) * 0.0, tp[2] + len], [1, 0, 0], S.tailW * 0.30, 0.006 * L + 0.002, S.tailT, 1, 0, 7, 6);
    }
    /* upper tail coverts */
    for (var tc = -1; tc <= 1; tc++) {
      vane(Tl, [tc * S.tailW * 0.3, tp[1] + 0.03, tp[2] - 0.08], [tc * S.tailW * 0.4, tp[1] + 0.028, tp[2] + 0.02], [tc * S.tailW * 0.5, tp[1] + 0.018, tp[2] + S.tailLen * 0.38], [1, 0, 0], S.tailW * 0.28, 0.006, eagle ? 0 : S.body, 1, 0, 6, 4);
    }
    out.tail = Tl;
    return out;
  }

  function buildWing(W, S, kind, sgn, wp, R) {
    var gull = kind === 'seagull', eagle = kind === 'golden_eagle', raven = kind === 'crow';
    var span = S.span, chord = S.chord;
    var panelEnd = 0.66;
    var x0 = wp[0], y0 = wp[1], z0 = wp[2];
    /* inner arm panel: leading edge only; feather rows build the trailing edge */
    function stf(t) {
      var tt = Math.min(1, t);
      var x = x0 + sgn * (tt * span * (panelEnd || 0.97) - 0.02);
      var sweep = gull ? 0.22 : 0.10;
      var lead = z0 - chord * (0.40 - 0.06 * tt) + chord * sweep * tt * tt;
      var trail = lead + chord * (0.62 - 0.34 * tt);
      var y = y0 + Math.sin(tt * Math.PI * 0.5) * span * S.dihedral + Math.sin(tt * Math.PI) * 0.010;
      var thick = chord * (0.15 - 0.09 * tt);
      return { x: x, lead: lead, trail: trail, y: y, thick: thick };
    }
    var topTile = gull ? 7 : S.flight;
    var botTile = gull ? 6 : S.body;
    wingPanel(W, stf, 18, 8, topTile, botTile, 1, gull ? 1 : [0.82, 0.82, 0.82]);

    /* covert rows: lesser near the leading edge, median, greater coverts */
    var rowsDef = [[0.10, 0.30, 1.50, 1.04], [0.30, 0.56, 1.30, 0.98], [0.52, 0.86, 1.05, 0.92]];
    for (var row = 0; row < rowsDef.length; row++) {
      var rd = rowsDef[row];
      var n = 9;
      for (var i = 0; i < n; i++) {
        var t = 0.04 + (i / (n - 1)) * (0.70 - row * 0.04);
        var st = stf(t);
        var zA = st.lead + (st.trail - st.lead) * rd[0];
        var zB = st.lead + (st.trail - st.lead) * rd[1] + chord * 0.10;
        var yy = st.y + st.thick * rd[2];
        var ct = gull ? 7 : (eagle ? 0 : S.body);
        vane(W, [st.x - sgn * span * 0.012, yy, zA], [st.x + sgn * span * 0.012, yy - 0.002, (zA + zB) / 2], [st.x + sgn * span * 0.030, yy - 0.006, zB], [1, 0, 0], chord * 0.105, chord * 0.022, ct, rd[3], 0, 6, 4);
      }
    }
    /* secondary flight feathers: long, overlapping, swept back, forming a scalloped trailing edge */
    var nSec = 11;
    for (var s = 0; s < nSec; s++) {
      var t2 = 0.02 + (s / (nSec - 1)) * 0.58;
      var st2 = stf(t2);
      var zb = st2.lead + (st2.trail - st2.lead) * 0.55;
      var ze = st2.trail + chord * (0.62 - 0.22 * t2);
      var y2 = st2.y + st2.thick * 0.35;
      var sweepBack = span * (0.05 + 0.05 * t2);
      vane(W, [st2.x, y2, zb], [st2.x + sgn * sweepBack * 0.5, y2 - 0.002, (zb + ze) / 2], [st2.x + sgn * sweepBack, y2 - 0.010, ze], [1, 0, 0], chord * 0.105, chord * 0.018, gull ? 7 : S.flight, [0.94, 0.94, 0.94], 0, 7, 6);
    }
    /* alula: three short feathers at the wrist on the leading edge */
    var sw = stf(0.58);
    for (var al = 0; al < 3; al++) {
      vane(W, [sw.x - sgn * span * 0.03, sw.y + sw.thick * 1.3, sw.lead + chord * 0.02], [sw.x + sgn * span * 0.02, sw.y + sw.thick * 1.0, sw.lead - chord * 0.01 + al * chord * 0.03], [sw.x + sgn * span * (0.07 + al * 0.015), sw.y + sw.thick * 0.6, sw.lead + chord * (0.06 + al * 0.07)], [1, 0, 0], chord * 0.05, chord * 0.016, gull ? 8 : S.flight, 0.88, 0, 5, 4);
    }
    /* primary flight feathers: splayed like fingers, swept back, notched tips */
    var nP = eagle ? 7 : 6;
    for (var p = 0; p < nP; p++) {
      var f = p / (nP - 1);
      var bx = x0 + sgn * span * (0.56 + f * 0.40);
      var st3 = stf(0.62 + f * 0.34);
      var bz0 = st3.lead + (st3.trail - st3.lead) * 0.30;
      var plen = chord * (eagle ? 1.55 - f * 0.30 : gull ? 1.70 - f * 0.45 : 1.45 - f * 0.30);
      var back = 0.35 + f * (eagle ? 0.95 : gull ? 0.70 : 0.85);
      var tipx = bx + sgn * span * (eagle ? 0.10 + f * 0.34 : gull ? 0.16 + f * 0.20 : 0.10 + f * 0.26);
      var tipz = bz0 + plen * back;
      var tipy = st3.y + f * span * (eagle ? 0.07 : 0.035);
      var tile = gull ? (f > 0.30 ? 8 : 7) : S.flight;
      var notch = eagle ? 0.85 * (0.55 + f * 0.45) : raven ? 0.55 * (0.45 + f * 0.55) : 0.15;
      vane(W, [bx, st3.y + st3.thick * 0.45, bz0], [(bx + tipx) / 2, st3.y + st3.thick * 0.3, bz0 + plen * back * 0.5], [tipx, tipy, tipz], null, chord * (eagle ? 0.15 : 0.13), chord * 0.018, tile, 1, notch, 10, 12);
    }
  }

  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }

  var CACHE = {};
  function mark(o) { o.userData.__s371 = 1; o.name = o.name || 's371'; o.frustumCulled = false; return o; }

  function buildFor(kind, root) {
    var R = rigBird(root);
    if (!R) return null;
    var built = CACHE[kind];
    if (!built) {
      var p = buildBird(kind, R);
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
      var prev = root.userData && root.userData.__s371rec;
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
        sm.name = 's371_' + kind + '_' + info.built.names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      root.userData.__s371rec = rec;
      root.userData.__s371kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__s371rec === rec) hideOthers(rec);
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }

  function isOurs(o) { return !!(o.userData && o.userData.__s371); }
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
    if (rec.root.userData.__s371rec === rec) { delete rec.root.userData.__s371rec; delete rec.root.userData.__s371kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__s371) return;
    var k = o.parent ? kindOfRoot(o) : null;
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__s371rec) { hideOthers(p.userData.__s371rec); return; }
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

  /* preview rigs matching the latest wildlife pivot layout (birds face -Z) */
  U.buildPreview = function (kind) {
    var lay = {
      golden_eagle: { head: [0, 0.06, -0.34], wingL: [-0.15, 0.05, -0.04], wingR: [0.15, 0.05, -0.04], tail: [0, 0.02, 0.32] },
      crow:         { head: [0, 0.06, -0.17], wingL: [-0.085, 0.02, 0], wingR: [0.085, 0.02, 0], tail: [0, 0, 0.18] },
      seagull:      { head: [0, 0.06, -0.21], wingL: [-0.095, 0.02, -0.01], wingR: [0.095, 0.02, -0.01], tail: [0, 0, 0.22] }
    }[kind];
    if (!lay) return null;
    var g = new T3.Group();
    g.name = 'wildlife_' + kind;
    var mat = new T3.MeshPhongMaterial({ color: 0x888888 });
    function mesh(par, geo, x, y, z) { var m = new T3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; }
    var body = new T3.Group(); body.name = 'body'; g.add(body);
    mesh(body, new T3.SphereGeometry(0.15, 9, 6));
    var hd = new T3.Group(); hd.name = 'head'; hd.position.set(lay.head[0], lay.head[1], lay.head[2]); body.add(hd);
    mesh(hd, new T3.SphereGeometry(0.07, 7, 5));
    var wl = new T3.Group(); wl.name = 'wingL'; wl.position.set(lay.wingL[0], lay.wingL[1], lay.wingL[2]); body.add(wl);
    mesh(wl, new T3.BoxGeometry(0.3, 0.02, 0.15), -0.15, 0, 0);
    var wr = new T3.Group(); wr.name = 'wingR'; wr.position.set(lay.wingR[0], lay.wingR[1], lay.wingR[2]); body.add(wr);
    mesh(wr, new T3.BoxGeometry(0.3, 0.02, 0.15), 0.15, 0, 0);
    var tl = new T3.Group(); tl.name = 'tail'; tl.position.set(lay.tail[0], lay.tail[1], lay.tail[2]); body.add(tl);
    mesh(tl, new T3.BoxGeometry(0.12, 0.02, 0.15), 0, 0, 0.07);
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
