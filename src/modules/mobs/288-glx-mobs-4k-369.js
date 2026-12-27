
/* GLX-MOBS-4K-369 (Modelz): 4K Scottish Highland creature sculpt pass.
   Highland Draugr / Bog Zombie (kind zombie), Ancient Pictish Skeleton (kind skeleton, plus the dark castle
   skeleton variant built on the same rig), and Highland Cave Spider (the night / cave spider rig, kind nspider).
   Audit of game.html on origin/main: the humanoid draugr and skeleton are still rounded-box rigs (head box, body box,
   box limbs) with texture and armour overlays; the cave spider is built from boxes ("blocky, eight legs").
   glx-mobs-335 blocks natural draugr spawns (restored with ?noMobs335=1), so the draugr
   sculpt upgrades any draugr that appears. Small cave spiders are replaced by giant huntsmen in deep caves; the
   night / cave spider rig is the one spawned by the cave spider spawner.
   This pass hides the older meshes and late overlays while it is on (restored by the off-switch), keeps held weapons
   (bow, blade) visible, and attaches smooth skinned sculpts on the mob root bound to the existing animated pivots.
   Strictly additive. Off-switches: ?noMobs369=1, window.__noMobs369, localStorage.glen_nomobs369 === '1'.
   Zero rAF, zero intervals, zero renderer wrapping, zero lights, zero fetches. */
(function mobs369(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nomobs369') === '1'); } catch (_) { return false; } }
  function isOff() { return !!WIN.__noMobs369 || /[?&]noMobs369=(1|true)/i.test(qs) || lsOff(); }

  var U = WIN.__mobs369 = { ver: '369', on: 0, off: 0, upgraded: 0, byKind: { draugr: 0, skeleton: 0, spider: 0 }, restored: 0, err: null, records: [] };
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
  /* tiles: 0 bog skin, 1 tattered tartan, 2 bog linen, 3 moss, 4 aged bone, 5 dark bone shade,
     6 rusted iron, 7 leather, 8 spider chitin, 9 spider hair, 10 pale eye glow, 11 red spider eye,
     12 peat dark, 13 wool wrap, 14 Pictish blue woad, 15 claw / fang */
  var TILE = [
    [118, 128, 104], [92, 58, 44], [150, 138, 110], [78, 96, 48],
    [214, 204, 178], [150, 140, 118], [112, 70, 44], [84, 60, 40],
    [46, 34, 28], [70, 52, 40], [196, 226, 214], [230, 40, 24],
    [40, 34, 28], [120, 112, 96], [52, 78, 120], [226, 216, 190]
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
        if (tile === 0) {
          /* mottled bog skin with veins and peat stains */
          k = (fbm(lx * 0.05, ly * 0.05, 3) - 0.5) * 0.5 + (fine - 0.5) * 0.08;
          var vein = Math.abs(noise(lx * 0.07, ly * 0.07, 17) - 0.5);
          if (vein < 0.025) { r *= 0.72; g *= 0.8; b *= 0.9; }
          var st = fbm(lx * 0.03 + 9, ly * 0.03, 21);
          if (st > 0.62) { r *= 0.8; g *= 0.78; b *= 0.7; }
        } else if (tile === 1) {
          /* weathered tartan: crossing bands, faded by bog water */
          var px = lx % 32, py = ly % 32;
          var band = (px < 6 || py < 6) ? 0.78 : (px < 9 || py < 9) ? 1.18 : 1.0;
          var thin = (px > 20 && px < 22) || (py > 20 && py < 22);
          if (thin) { r = 60; g = 84; b = 62; }
          var fade = 0.86 + fbm(lx * 0.03, ly * 0.03, 5) * 0.28;
          k = (band - 1) + (fade - 1) + (fine - 0.5) * 0.08;
          var weave = ((lx + ly) % 2) ? 0.03 : -0.03;
          k += weave;
        } else if (tile === 2 || tile === 13) {
          var wv = ((lx % 3) === 0 ? -0.06 : 0.03) + ((ly % 3) === 0 ? -0.05 : 0.02);
          k = wv + (fbm(lx * 0.04, ly * 0.04, 7) - 0.5) * 0.3;
        } else if (tile === 3) {
          k = (fbm(lx * 0.12, ly * 0.12, 9) - 0.5) * 0.7 + (fine - 0.5) * 0.15;
        } else if (tile === 4 || tile === 5) {
          /* aged bone: long grain and hairline cracks */
          k = (noise(lx * 0.05, ly * 0.4, 4) - 0.5) * 0.22 + (fine - 0.5) * 0.06;
          var cr = Math.abs(noise(lx * 0.06 + ly * 0.01, ly * 0.05, 31) - 0.5);
          if (cr < 0.018) k -= 0.28;
          var pit = hash(Math.floor(lx / 2), Math.floor(ly / 2), 41);
          if (pit > 0.965) k -= 0.18;
        } else if (tile === 6) {
          k = (fbm(lx * 0.08, ly * 0.08, 13) - 0.5) * 0.6;
          var rust = fbm(lx * 0.05, ly * 0.05, 23);
          if (rust > 0.55) { r = 140; g = 72; b = 36; }
        } else if (tile === 7) {
          k = (fbm(lx * 0.1, ly * 0.1, 15) - 0.5) * 0.4;
          if ((ly % 16) < 1 && (lx % 6) < 3) k -= 0.3;
        } else if (tile === 8) {
          /* chitin plates with fine segment lines */
          k = (fbm(lx * 0.06, ly * 0.06, 19) - 0.5) * 0.35;
          if ((ly % 21) < 2) k -= 0.25;
          k += (fine - 0.5) * 0.06;
        } else if (tile === 9) {
          var hair = noise(lx * 0.9, ly * 0.12, 27);
          k = (hair - 0.5) * 0.55 + (fine - 0.5) * 0.1;
        } else if (tile === 10) {
          var cx = lx - 64, cy = ly - 64, rr = Math.sqrt(cx * cx + cy * cy) / 64;
          k = 0.15 - rr * 0.35;
        } else if (tile === 11) {
          var ex = lx - 64, ey = ly - 64, er = Math.sqrt(ex * ex + ey * ey) / 64;
          k = 0.25 - er * 0.6;
          if (ex < -12 && ey < -12 && er < 0.6) { r = 255; g = 190; b = 170; }
        } else if (tile === 12) {
          k = (fbm(lx * 0.08, ly * 0.08, 29) - 0.5) * 0.5;
        } else if (tile === 14) {
          k = (fbm(lx * 0.06, ly * 0.06, 33) - 0.5) * 0.35;
        } else if (tile === 15) {
          k = (noise(lx * 0.08, ly * 0.5, 35) - 0.5) * 0.25;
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
  var MAT = null, MATG = null;
  function matFor() {
    if (MAT) return MAT;
    var tx = makeTex();
    MAT = new T3.MeshPhongMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 0.012, shininess: 10, specular: 0x1a1a1a, vertexColors: true });
    MAT.userData.__m369 = 1;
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

  /* ---------------- rig helpers ---------------- */
  var _v = null;
  function rel(root, obj) {
    if (!_v) _v = new T3.Vector3();
    obj.getWorldPosition(_v);
    root.worldToLocal(_v);
    return [_v.x, _v.y, _v.z];
  }

  /* ---------------- humanoid rig discovery (draugr / skeleton) ---------------- */
  function limbKids(piv) {
    var mesh = null, extra = [];
    for (var i = 0; i < piv.children.length; i++) {
      var c = piv.children[i];
      if (c.isMesh && !mesh) mesh = c; else extra.push(c);
    }
    return { mesh: mesh, extra: extra };
  }
  function humanoidParts(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    var head = null, piv = [], kids = root.children;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (c.userData && c.userData.__m369) continue;
      if (c.isMesh && Math.abs(c.position.y - 1.75) < 0.06 && Math.abs(c.position.x) < 0.02) head = c;
      else if (!c.isMesh && c.isObject3D && c.type === 'Group') piv.push(c);
    }
    if (!head) return null;
    var arms = [], legs = [], bow = null;
    for (var j = 0; j < piv.length; j++) {
      var p = piv[j];
      if (Math.abs(p.position.y - 1.48) < 0.05 && Math.abs(p.position.x) > 0.2 && Math.abs(p.position.x) < 0.5) arms.push(p);
      else if (Math.abs(p.position.y - 0.75) < 0.05 && Math.abs(p.position.x) < 0.25 && Math.abs(p.position.x) > 0.05) legs.push(p);
      else if (!bow && (function () { var t = false; for (var bi = 0; bi < p.children.length; bi++) { var bc = p.children[bi]; if (bc.isMesh && bc.geometry && bc.geometry.type === 'TorusGeometry') t = true; } return t; })()) bow = p;
    }
    if (arms.length !== 2 || legs.length !== 2) return null;
    arms.sort(function (a, b) { return a.position.x - b.position.x; });
    legs.sort(function (a, b) { return a.position.x - b.position.x; });
    var sword = false;
    for (var s = 0; s < arms[1].children.length; s++) if (!arms[1].children[s].isMesh) sword = true;
    var kind = bow ? (sword ? 'blackskel' : 'skeleton') : 'draugr';
    if (kind === 'draugr' && Math.abs(root.scale.x - 1) > 0.05) return null; /* giant guardians etc. */
    return { head: head, arms: arms, legs: legs, bow: bow, kind: kind };
  }

  /* ---------------- spider rig discovery ---------------- */
  function spiderParts(root) {
    if (!root || !root.isObject3D || root.isMesh) return null;
    if (!(root.scale.x > 2.2 && root.scale.x < 4)) return null;
    var rig = null;
    for (var i = 0; i < root.children.length; i++) {
      var c = root.children[i];
      if (c.userData && c.userData.__m369) continue;
      if (!c.isMesh && c.children && c.children.length >= 8) rig = c;
    }
    if (!rig) return null;
    var head = null, hips = [];
    for (var j = 0; j < rig.children.length; j++) {
      var k = rig.children[j];
      if (k.isMesh) continue;
      if (k.children.length === 1 && !k.children[0].isMesh && k.children[0].children.length === 1) hips.push(k);
      else if (k.position.z > 0.12 && Math.abs(k.position.x) < 0.01) head = k;
    }
    if (!head || hips.length !== 8) return null;
    var legs = [];
    for (var h = 0; h < hips.length; h++) {
      var yaw = hips[h].children[0];
      var up = yaw.children[0];
      var kn = null;
      for (var q = 0; q < up.children.length; q++) if (!up.children[q].isMesh) kn = up.children[q];
      if (!kn) return null;
      legs.push({ hip: hips[h], yaw: yaw, up: up, kn: kn });
    }
    legs.sort(function (a, b) { var sa = a.hip.position.x < 0 ? 0 : 1, sb = b.hip.position.x < 0 ? 0 : 1; return sa - sb || b.hip.position.z - a.hip.position.z; });
    return { rig: rig, head: head, legs: legs };
  }

  function kindOfRoot(root) {
    var hp = humanoidParts(root);
    if (hp) return hp.kind === 'draugr' ? 'draugr' : 'skeleton';
    if (spiderParts(root)) return 'spider';
    return null;
  }

  /* ---------------- draugr & skeleton sculpts ---------------- */
  /* bones: 0 root, 1 head, 2 armL, 3 armR, 4 legL, 5 legR */
  function buildHumanoid(R, skel) {
    var body = new Bag(), head = new Bag(), arms = new Bag(), legs = new Bag();
    var skinT = skel ? 4 : 0;
    var clothT = skel ? 2 : 1;
    /* torso */
    setBone(body, 0);
    if (!skel) {
      loftY(body, [
        [0.72, 0, 0.0, 0.17, 0.115],
        [0.80, 0, 0.0, 0.185, 0.125],
        [0.95, 0, 0.0, 0.17, 0.12],
        [1.10, 0, 0.005, 0.19, 0.13],
        [1.25, 0, 0.01, 0.215, 0.14],
        [1.38, 0, 0.02, 0.235, 0.14],
        [1.46, 0, 0.03, 0.21, 0.125],
        [1.50, 0, 0.035, 0.12, 0.09]
      ], 22, 1, function (k, u) { return 0.92 + 0.08 * Math.cos(u * Math.PI * 2); });
      /* shoulders: smooth slope from the collarbone down into the sleeves, no flat ledge */
      for (var shs = -1; shs <= 1; shs += 2) {
        tube(body, [
          [shs * 0.08, 1.475, 0.025, 0.07, 0.075],
          [shs * 0.17, 1.455, 0.02, 0.078, 0.082],
          [shs * 0.25, 1.42, 0.015, 0.08, 0.084],
          [shs * 0.32, 1.375, 0.008, 0.072, 0.074],
          [shs * 0.375, 1.32, 0.0, 0.064, 0.066],
          [shs * 0.38, 1.26, 0.0, 0.06, 0.06]
        ], 14, 1, 0.96, true);
      }
      /* neck */
      tube(body, [[0, 1.46, 0.035, 0.06, 0.055], [0, 1.56, 0.05, 0.055, 0.05]], 12, 0, 0.9, true);
      /* tattered tartan kilt strips */
      for (var s = 0; s < 9; s++) {
        var an = (s / 9) * Math.PI * 2 + 0.3;
        var len = 0.16 + 0.08 * ((s * 7) % 3) / 2;
        var x = Math.sin(an) * 0.18, z = Math.cos(an) * 0.125;
        tube(body, [[x, 0.84, z, 0.045, 0.018], [x * 1.08, 0.84 - len * 0.6, z * 1.08, 0.04, 0.014], [x * 1.12, 0.84 - len, z * 1.12, 0.025, 0.008]], 6, 1, 0.9, true);
      }
      /* leather belt with rusted buckle */
      loftY(body, [[0.80, 0, 0, 0.192, 0.132], [0.85, 0, 0, 0.19, 0.13]], 22, 7, 1);
      ellipsoid(body, 0, 0.825, 0.135, 0.035, 0.028, 0.012, 8, 6, 6, 1);
      /* moss patches on shoulder and hip */
      ellipsoid(body, -0.2, 1.47, -0.02, 0.08, 0.025, 0.07, 10, 6, 3, 1);
      ellipsoid(body, 0.12, 0.9, -0.12, 0.07, 0.04, 0.03, 10, 6, 3, 0.95);
    } else {
      /* pelvis */
      loftY(body, [
        [0.70, 0, 0, 0.07, 0.055],
        [0.76, 0, 0, 0.17, 0.10],
        [0.84, 0, 0, 0.19, 0.11],
        [0.91, 0, 0, 0.15, 0.09],
        [0.95, 0, 0, 0.08, 0.06]
      ], 18, 4, 1);
      for (var pv = -1; pv <= 1; pv += 2) ellipsoid(body, pv * 0.12, 0.85, 0.02, 0.075, 0.07, 0.075, 12, 8, 4, 1.02);
      /* spine */
      tube(body, [[0, 0.86, -0.03, 0.028, 0.028], [0, 1.1, -0.045, 0.026, 0.026], [0, 1.36, -0.03, 0.03, 0.03], [0, 1.5, 0.0, 0.032, 0.032]], 10, 5, 1, true);
      /* ribcage: stacked curved ribs, narrower waist */
      for (var r = 0; r < 6; r++) {
        var ry = 1.0 + r * 0.07;
        var rw = 0.13 + r * 0.014 - (r > 4 ? 0.01 : 0);
        var rd = 0.085 + r * 0.008;
        for (var side = -1; side <= 1; side += 2) {
          var pts = [];
          for (var q = 0; q <= 6; q++) {
            var t = q / 6;
            var ang = t * Math.PI * 0.95;
            var x = side * Math.sin(ang) * rw;
            var z = -Math.cos(ang) * rd + rd * 0.15;
            var yy = ry - t * 0.035;
            pts.push([x, yy, z, 0.016, 0.013]);
          }
          tube(body, pts, 7, 4, 1, true);
        }
      }
      /* sternum */
      tube(body, [[0, 1.39, 0.105, 0.03, 0.018], [0, 1.30, 0.118, 0.036, 0.02], [0, 1.18, 0.116, 0.032, 0.018], [0, 1.06, 0.10, 0.022, 0.014], [0, 1.00, 0.09, 0.012, 0.01]], 10, 4, 1.12, true);
      /* clavicles and shoulder joints */
      for (var cs = -1; cs <= 1; cs += 2) {
        tube(body, [[cs * 0.02, 1.42, 0.07, 0.016, 0.016], [cs * 0.14, 1.44, 0.04, 0.015, 0.015], [cs * 0.27, 1.43, 0.0, 0.02, 0.02]], 7, 4, 1, true);
        ellipsoid(body, cs * 0.29, 1.43, 0, 0.04, 0.04, 0.04, 10, 7, 4, 1);
      }
      /* neck vertebrae */
      tube(body, [[0, 1.48, 0.0, 0.03, 0.03], [0, 1.56, 0.01, 0.028, 0.028]], 8, 5, 1, true);
      /* tattered linen wrap at the waist with Pictish woad band */
      loftY(body, [[0.66, 0, 0, 0.15, 0.1], [0.74, 0, 0, 0.175, 0.11], [0.86, 0, 0, 0.17, 0.105]], 18, 2, 0.95);
      loftY(body, [[0.78, 0, 0, 0.178, 0.112], [0.81, 0, 0, 0.178, 0.112]], 18, 14, 1);
      for (var w = 0; w < 7; w++) {
        var wa = (w / 7) * Math.PI * 2 + 0.2;
        var wl = 0.1 + 0.06 * ((w * 5) % 3) / 2;
        var wx = Math.sin(wa) * 0.155, wz = Math.cos(wa) * 0.1;
        tube(body, [[wx, 0.68, wz, 0.035, 0.012], [wx * 1.05, 0.68 - wl, wz * 1.05, 0.018, 0.006]], 5, 2, 0.88, true);
      }
    }

    /* head */
    setBone(head, 1);
    var hx = R.head[0], hy = R.head[1], hz = R.head[2];
    if (!skel) {
      ellipsoid(head, hx, hy + 0.01, hz + 0.03, 0.215, 0.25, 0.215, 24, 16, 0, 1, function (nx, ny, nz) {
        var k = 1;
        /* narrow jaw and tapered lower face */
        if (ny < -0.15) k *= 1 - 0.30 * Math.min(1, (-0.15 - ny) / 0.85);
        /* hollow cheeks */
        if (ny < 0.05 && ny > -0.55 && Math.abs(nx) > 0.35 && nz > 0.15) {
          var hollow = Math.sin(Math.min(1, (Math.abs(nx) - 0.35) / 0.5) * Math.PI);
          k *= 1 - 0.13 * hollow;
        }
        return k;
      });
      /* brow ridge */
      ellipsoid(head, hx, hy + 0.075, hz + 0.225, 0.165, 0.026, 0.055, 14, 8, 0, 0.82);
      /* deep sharp sockets with a small cold glint */
      for (var es = -1; es <= 1; es += 2) {
        ellipsoid(head, hx + es * 0.082, hy + 0.012, hz + 0.19, 0.058, 0.046, 0.05, 12, 8, 12, 0.7);
        ellipsoid(head, hx + es * 0.080, hy + 0.008, hz + 0.205, 0.011, 0.009, 0.006, 8, 5, 10, 0.75);
      }
      /* nose */
      tube(head, [[hx, hy + 0.02, hz + 0.22, 0.025, 0.02], [hx, hy - 0.05, hz + 0.265, 0.03, 0.028]], 8, 0, 0.95, true);
      /* open jaw */
      ellipsoid(head, hx, hy - 0.16, hz + 0.1, 0.095, 0.065, 0.12, 16, 10, 0, 0.92);
      ellipsoid(head, hx, hy - 0.105, hz + 0.215, 0.07, 0.028, 0.02, 12, 8, 12, 1);
      for (var tt = -2; tt <= 2; tt++) ellipsoid(head, hx + tt * 0.026, hy - 0.085, hz + 0.225, 0.009, 0.014, 0.008, 6, 4, 15, 0.9);
      /* lank bog hair */
      ellipsoid(head, hx, hy + 0.12, hz - 0.02, 0.225, 0.16, 0.22, 18, 10, 12, 1, function (nx, ny, nz) { return ny < -0.2 ? 0.2 : 1; });
      for (var hs = -1; hs <= 1; hs += 2) tube(head, [[hx + hs * 0.2, hy + 0.12, hz - 0.02, 0.03, 0.025], [hx + hs * 0.215, hy - 0.08, hz - 0.05, 0.022, 0.018], [hx + hs * 0.2, hy - 0.2, hz - 0.06, 0.008, 0.008]], 6, 12, 1, true);
      /* moss on scalp */
      ellipsoid(head, hx - 0.08, hy + 0.24, hz - 0.06, 0.08, 0.025, 0.07, 10, 6, 3, 1);
    } else {
      /* skull */
      ellipsoid(head, hx, hy + 0.05, hz - 0.01, 0.2, 0.215, 0.21, 24, 16, 4, 1, function (nx, ny, nz) { return ny < -0.2 ? 1 - 0.22 * Math.min(1, (-0.2 - ny) / 0.8) : 1; });
      /* cheek bones and upper jaw */
      ellipsoid(head, hx, hy - 0.12, hz + 0.06, 0.118, 0.09, 0.145, 18, 12, 4, 0.98, function (nx, ny, nz) { return nz > 0.3 ? 1.02 : 1; });
      /* jaw */
      ellipsoid(head, hx, hy - 0.205, hz + 0.05, 0.092, 0.05, 0.12, 16, 10, 4, 0.95);
      /* sockets */
      for (var ss = -1; ss <= 1; ss += 2) {
        ellipsoid(head, hx + ss * 0.074, hy + 0.0, hz + 0.16, 0.06, 0.056, 0.055, 12, 8, 12, 0.6);
        ellipsoid(head, hx + ss * 0.072, hy - 0.004, hz + 0.178, 0.010, 0.008, 0.006, 8, 5, 10, 0.7);
      }
      /* nasal cavity */
      ellipsoid(head, hx, hy - 0.075, hz + 0.2, 0.022, 0.034, 0.015, 8, 6, 12, 1);
      /* teeth */
      for (var t2 = -3; t2 <= 3; t2++) {
        ellipsoid(head, hx + t2 * 0.024, hy - 0.15, hz + 0.195 - Math.abs(t2) * 0.008, 0.01, 0.018, 0.01, 6, 4, 15, 1);
        ellipsoid(head, hx + t2 * 0.024, hy - 0.185, hz + 0.19 - Math.abs(t2) * 0.008, 0.009, 0.014, 0.009, 6, 4, 15, 0.95);
      }
      /* brow ridge */
      ellipsoid(head, hx, hy + 0.065, hz + 0.195, 0.15, 0.02, 0.05, 14, 8, 4, 1.06);
      /* Pictish blue woad marks across the brow */
      for (var wm = -1; wm <= 1; wm++) ellipsoid(head, hx + wm * 0.06, hy + 0.12, hz + 0.165, 0.014, 0.03, 0.012, 6, 4, 14, 1);
    }

    /* arms */
    for (var ai = 0; ai < 2; ai++) {
      var A0 = R.arms[ai];
      var ab = 2 + ai;
      var ax = A0[0], ay = A0[1], az = A0[2];
      var sg = ai === 0 ? -1 : 1;
      setBone(arms, ab);
      if (!skel) {
        ellipsoid(arms, ax, ay - 0.11, az, 0.062, 0.05, 0.062, 12, 8, 0, 0.95);
        tube(arms, [
          [ax, ay - 0.10, az, 0.062, 0.062],
          [ax + sg * 0.005, ay - 0.16, az + 0.005, 0.052, 0.052],
          [ax + sg * 0.008, ay - 0.33, az + 0.01, 0.044, 0.044],
          [ax + sg * 0.008, ay - 0.38, az + 0.012, 0.046, 0.044],
          [ax + sg * 0.006, ay - 0.52, az + 0.012, 0.038, 0.036],
          [ax + sg * 0.004, ay - 0.62, az + 0.012, 0.034, 0.03]
        ], 12, 0, function (k) { return k < 2 ? 0.92 : 1; }, true);
        /* torn sleeve top */
        tube(arms, [[ax, ay - 0.12, az, 0.064, 0.064], [ax, ay - 0.16, az, 0.062, 0.062], [ax + sg * 0.004, ay - 0.2, az, 0.064, 0.06]], 12, 1, 0.95, true);
        ellipsoid(arms, ax, ay - 0.12, az, 0.064, 0.045, 0.064, 12, 8, 1, 0.95);
        /* hand with fingers */
        ellipsoid(arms, ax + sg * 0.004, ay - 0.66, az + 0.015, 0.036, 0.05, 0.026, 10, 7, 0, 0.98);
        for (var f = -1; f <= 1; f++) tube(arms, [[ax + sg * 0.004 + f * 0.02, ay - 0.69, az + 0.015, 0.009, 0.009], [ax + sg * 0.004 + f * 0.022, ay - 0.77, az + 0.03, 0.006, 0.006]], 5, 0, 0.95, true);
      } else {
        ellipsoid(arms, ax, ay, az, 0.038, 0.04, 0.038, 10, 7, 4, 1);
        tube(arms, [[ax, ay - 0.02, az, 0.026, 0.026], [ax + sg * 0.004, ay - 0.16, az, 0.02, 0.02], [ax + sg * 0.006, ay - 0.31, az, 0.024, 0.024]], 9, 4, 1, true);
        ellipsoid(arms, ax + sg * 0.006, ay - 0.33, az, 0.03, 0.03, 0.03, 9, 6, 4, 1);
        tube(arms, [[ax + sg * 0.006, ay - 0.35, az, 0.022, 0.02], [ax + sg * 0.004, ay - 0.48, az + 0.004, 0.016, 0.015], [ax + sg * 0.002, ay - 0.6, az + 0.006, 0.018, 0.016]], 9, 4, 1, true);
        ellipsoid(arms, ax + sg * 0.002, ay - 0.64, az + 0.008, 0.026, 0.038, 0.018, 9, 6, 4, 1);
        for (var f2 = -1; f2 <= 1; f2++) tube(arms, [[ax + f2 * 0.016, ay - 0.665, az + 0.008, 0.006, 0.006], [ax + f2 * 0.018, ay - 0.73, az + 0.02, 0.004, 0.004]], 5, 4, 1, true);
        /* rusted iron bracer */
        if (ai === 0) tube(arms, [[ax + sg * 0.005, ay - 0.42, az, 0.026, 0.024], [ax + sg * 0.004, ay - 0.5, az, 0.026, 0.024]], 9, 6, 1, true);
      }
    }

    /* legs */
    for (var li = 0; li < 2; li++) {
      var L0 = R.legs[li];
      var lb = 4 + li;
      var lx = L0[0], ly = L0[1], lz = L0[2];
      setBone(legs, lb);
      if (!skel) {
        tube(legs, [
          [lx, ly + 0.04, lz, 0.085, 0.09],
          [lx, ly - 0.12, lz, 0.078, 0.082],
          [lx, ly - 0.3, lz + 0.005, 0.062, 0.066],
          [lx, ly - 0.36, lz + 0.008, 0.058, 0.06],
          [lx, ly - 0.52, lz, 0.046, 0.048],
          [lx, ly - 0.66, lz, 0.042, 0.044]
        ], 12, 2, 0.9, true);
        /* foot */
        ellipsoid(legs, lx, 0.04, lz + 0.05, 0.05, 0.04, 0.11, 12, 8, 0, 0.95);
        for (var toe = -1; toe <= 1; toe++) ellipsoid(legs, lx + toe * 0.03, 0.022, lz + 0.15, 0.014, 0.02, 0.025, 6, 4, 0, 0.92);
      } else {
        ellipsoid(legs, lx, ly, lz, 0.036, 0.038, 0.036, 10, 7, 4, 1);
        tube(legs, [[lx, ly - 0.02, lz, 0.026, 0.026], [lx, ly - 0.18, lz, 0.02, 0.02], [lx, ly - 0.34, lz, 0.026, 0.026]], 9, 4, 1, true);
        ellipsoid(legs, lx, ly - 0.36, lz + 0.005, 0.032, 0.032, 0.032, 9, 6, 4, 1);
        tube(legs, [[lx, ly - 0.38, lz, 0.022, 0.022], [lx, ly - 0.55, lz - 0.004, 0.016, 0.016], [lx, ly - 0.68, lz, 0.02, 0.02]], 9, 4, 1, true);
        ellipsoid(legs, lx, 0.035, lz + 0.04, 0.036, 0.035, 0.085, 10, 6, 4, 1);
        for (var toe2 = -1; toe2 <= 1; toe2++) ellipsoid(legs, lx + toe2 * 0.022, 0.018, lz + 0.12, 0.009, 0.014, 0.022, 6, 4, 4, 1);
      }
    }
    return { body: body, head: head, arms: arms, legs: legs };
  }

  /* ---------------- cave spider sculpt ---------------- */
  /* bones: 0 rig, 1 head, then per leg: up, kn */
  function buildSpider(R) {
    var body = new Bag(), head = new Bag(), legs = new Bag(), det = new Bag();
    setBone(body, 0);
    var rg = R.rig;
    /* abdomen */
    var az = R.abd[2], ay = R.abd[1];
    ellipsoid(body, 0, ay, az, R.abdR[0], R.abdR[1], R.abdR[2], 26, 18, 9, function (nx, ny, nz) {
      var band = Math.sin(nz * 9.0) > 0.75 ? 0.86 : 1;
      return band * (ny < -0.4 ? 0.85 : 1);
    }, function (nx, ny, nz) {
      return 1 + 0.03 * Math.sin(nx * 12 + nz * 7) * Math.sin(ny * 9);
    });
    /* cephalothorax */
    ellipsoid(body, 0, R.thx[1], R.thx[2], R.thxR[0], R.thxR[1], R.thxR[2], 22, 14, 8, 1.05);
    /* pedicel */
    tube(body, [[0, ay - 0.02, az + R.abdR[2] * 0.8, 0.05, 0.05], [0, R.thx[1], R.thx[2] - R.thxR[2] * 0.7, 0.06, 0.05]], 10, 8, 0.9, true);
    /* dorsal marking */
    ellipsoid(body, 0, ay + R.abdR[1] * 0.92, az, R.abdR[0] * 0.22, 0.02, R.abdR[2] * 0.55, 12, 6, 11, 0.55);

    /* head */
    setBone(head, 1);
    var hd = R.head;
    ellipsoid(head, hd[0], hd[1], hd[2] + R.headR * 0.3, R.headR * 1.05, R.headR * 0.85, R.headR * 0.95, 20, 14, 8, 0.95);
    setBone(det, 1);
    /* eight eyes embedded flush on the front brow of the head, tight arachnid cluster */
    var hc = [hd[0], hd[1], hd[2] + R.headR * 0.3];
    var hr = [R.headR * 1.05, R.headR * 0.85, R.headR * 0.95];
    function onHead(ax, ay, er, proud) {
      var nx = ax / hr[0], ny = ay / hr[1];
      var q = 1 - nx * nx - ny * ny;
      if (q < 0.05) q = 0.05;
      var nz = Math.sqrt(q);
      var k = proud;
      return [hc[0] + ax * k, hc[1] + ay * k, hc[2] + nz * hr[2] * k, er];
    }
    var eyes = [
      [-0.030, 0.020, 0.030, 1.3], [0.030, 0.020, 0.030, 1.3],
      [-0.085, 0.045, 0.020, 1.0], [0.085, 0.045, 0.020, 1.0],
      [-0.030, 0.075, 0.018, 0.9], [0.030, 0.075, 0.018, 0.9],
      [-0.090, -0.005, 0.018, 0.9], [0.090, -0.005, 0.018, 0.9]
    ];
    for (var e = 0; e < eyes.length; e++) {
      var er = eyes[e][2] * R.hs * 0.52;
      var ep = onHead(eyes[e][0] * R.hs, eyes[e][1] * R.hs, er, 0.985);
      ellipsoid(det, ep[0], ep[1], ep[2], er, er, er * 0.75, 10, 7, 11, 1);
    }
    /* compact dark curved chelicerae tucked under the eyes */
    for (var fs = -1; fs <= 1; fs += 2) {
      var fx = hd[0] + fs * 0.038 * R.hs;
      var fb = hd[1] - R.headR * 0.62;
      var fz = hc[2] + hr[2] * 0.78;
      ellipsoid(det, fx, fb, fz, 0.026 * R.hs, 0.045 * R.hs, 0.03 * R.hs, 10, 7, 12, 1);
      tube(det, [
        [fx, fb - 0.02 * R.hs, fz + 0.005, 0.017 * R.hs, 0.017 * R.hs],
        [fx - fs * 0.004, fb - 0.065 * R.hs, fz + 0.02, 0.011 * R.hs, 0.011 * R.hs],
        [fx - fs * 0.014, fb - 0.095 * R.hs, fz + 0.005, 0.003, 0.003]
      ], 8, 12, 1.05, true);
    }
    /* pedipalps */
    for (var ps = -1; ps <= 1; ps += 2) {
      var px = hd[0] + ps * 0.13 * R.hs;
      tube(det, [[px, hd[1] - R.headR * 0.5, hd[2] + R.headR * 0.6, 0.025 * R.hs, 0.025 * R.hs], [px + ps * 0.05, hd[1] - R.headR * 0.9, hd[2] + R.headR * 1.3, 0.02 * R.hs, 0.02 * R.hs], [px + ps * 0.03, hd[1] - R.headR * 1.3, hd[2] + R.headR * 1.5, 0.012 * R.hs, 0.012 * R.hs]], 7, 9, 1, true);
    }

    /* legs: rounded femur, rounded knee cap, tapering tibia to a slender tarsus and claw; tips grounded at y = 0 */
    for (var i = 0; i < 8; i++) {
      var L = R.legs[i];
      var ub = L.bUp, kb = L.bKn;
      var hip = L.hip, knee = L.knee, tip = L.tip;
      function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
      setBone(legs, ub);
      ellipsoid(legs, hip[0], hip[1], hip[2], 0.05, 0.046, 0.05, 10, 7, 8, 1);
      var f1 = lerp3(hip, knee, 0.3), f2 = lerp3(hip, knee, 0.65);
      tube(legs, [
        [hip[0], hip[1], hip[2], 0.044, 0.044],
        [f1[0], f1[1], f1[2], 0.05, 0.048],
        [f2[0], f2[1], f2[2], 0.042, 0.04],
        [knee[0], knee[1], knee[2], 0.036, 0.036]
      ], 10, 9, 1, true);
      ellipsoid(legs, knee[0], knee[1], knee[2], 0.046, 0.044, 0.046, 10, 8, 8, 0.95);
      var ex = tip[0], ez = tip[2];
      var end = [ex, 0.012, ez];
      setBone(legs, kb);
      var t1 = lerp3(knee, end, 0.3), t2 = lerp3(knee, end, 0.62), t3 = lerp3(knee, end, 0.85);
      tube(legs, [
        [knee[0], knee[1], knee[2], 0.034, 0.034],
        [t1[0], t1[1], t1[2], 0.028, 0.027],
        [t2[0], t2[1], t2[2], 0.02, 0.02],
        [t3[0], t3[1], t3[2], 0.013, 0.013],
        [ex, 0.012, ez, 0.006, 0.006]
      ], 9, 9, 0.95, true);
      ellipsoid(legs, ex, 0.009, ez, 0.009, 0.009, 0.013, 6, 4, 12, 1);
    }
    /* keep fangs and palps above the ground plane */
    for (var ci = 1; ci < det.p.length; ci += 3) if (det.p[ci] < 0.012) det.p[ci] = 0.012;
    /* low, wide, crouched cave-spider silhouette: squash height toward the ground, splay outward.
       Tips at y = 0 stay at y = 0. Bones are unchanged, so pivots keep 0 drift. */
    var SY = 0.30, SX = 1.18;
    [body, head, legs, det].forEach(function (BB) {
      for (var vi = 0; vi < BB.p.length; vi += 3) {
        BB.p[vi] *= SX;
        BB.p[vi + 1] *= SY;
        BB.p[vi + 2] *= SX;
      }
    });
    for (var li2 = 1; li2 < legs.p.length; li2 += 3) if (legs.p[li2] < 0.0005) legs.p[li2] = 0;
    return { body: body, head: head, legs: legs, det: det };
  }

  function rigHuman(root, hp) {
    root.updateMatrixWorld(true);
    var R = { root: root, bones: [root, hp.head, hp.arms[0], hp.arms[1], hp.legs[0], hp.legs[1]] };
    R.head = rel(root, hp.head);
    R.arms = [rel(root, hp.arms[0]), rel(root, hp.arms[1])];
    R.legs = [rel(root, hp.legs[0]), rel(root, hp.legs[1])];
    R.parts = hp;
    return R;
  }
  function rigSpider(root, sp) {
    root.updateMatrixWorld(true);
    var R = { root: root, bones: [sp.rig, sp.head], legs: [], parts: sp };
    R.rig = rel(root, sp.rig);
    R.head = rel(root, sp.head);
    /* measure body boxes in root space */
    var meshes = [];
    for (var i = 0; i < sp.rig.children.length; i++) if (sp.rig.children[i].isMesh) meshes.push(sp.rig.children[i]);
    var abd = null, thx = null;
    for (var m = 0; m < meshes.length; m++) {
      var mm = meshes[m];
      if (!mm.geometry.boundingBox) mm.geometry.computeBoundingBox();
      var bb = mm.geometry.boundingBox;
      var sx = (bb.max.x - bb.min.x) * mm.scale.x, sy = (bb.max.y - bb.min.y) * mm.scale.y, sz = (bb.max.z - bb.min.z) * mm.scale.z;
      var c = rel(root, mm);
      if (c[2] < -0.05 && (!abd || sz > abd.sz)) abd = { c: c, sx: sx, sy: sy, sz: sz };
      else if (c[2] >= -0.05 && (!thx || sx > thx.sx)) thx = { c: c, sx: sx, sy: sy, sz: sz };
    }
    if (!abd) abd = { c: [0, 0.5, -0.3], sx: 0.5, sy: 0.4, sz: 0.5 };
    if (!thx) thx = { c: [0, 0.44, 0.08], sx: 0.3, sy: 0.22, sz: 0.3 };
    R.abd = abd.c; R.abdR = [abd.sx * 0.56, abd.sy * 0.56, abd.sz * 0.56];
    R.thx = thx.c; R.thxR = [thx.sx * 0.62, thx.sy * 0.62, thx.sz * 0.62];
    var hb = null;
    sp.head.traverse(function (o) { if (o.isMesh && !hb) hb = o; });
    var hs = 1;
    if (hb) { hs = Math.max(0.4, hb.scale.x * 2); }
    R.hs = hs;
    R.headR = 0.2 * hs;
    for (var l = 0; l < 8; l++) {
      var lg = sp.legs[l];
      R.bones.push(lg.up); var bu = R.bones.length - 1;
      R.bones.push(lg.kn); var bk = R.bones.length - 1;
      var hip = rel(root, lg.up);
      var knee = rel(root, lg.kn);
      var tipObj = null;
      /* lower segment end: knee plus its length along knee local +x */
      var len = 0.8;
      for (var q = 0; q < lg.kn.children.length; q++) {
        var ch = lg.kn.children[q];
        if (ch.isMesh && ch.geometry.parameters && ch.geometry.parameters.width) len = ch.geometry.parameters.width;
      }
      var tipV = new T3.Vector3(len, 0, 0);
      lg.kn.localToWorld(tipV);
      root.worldToLocal(tipV);
      R.legs.push({ hip: hip, knee: knee, tip: [tipV.x, tipV.y, tipV.z], bUp: bu, bKn: bk, knx: lg.kn.position.x });
    }
    return R;
  }

  var CACHE = {};
  function mark(o) { o.userData.__m369 = 1; o.name = o.name || 'm369'; o.frustumCulled = false; return o; }

  function buildFor(kind, root) {
    if (kind === 'spider') {
      var sp = spiderParts(root);
      if (!sp) return null;
      var RS = rigSpider(root, sp);
      var key = 'spider_' + RS.legs.map(function (l) { return l.knx.toFixed(3) + ':' + l.knee.map(function (v) { return v.toFixed(2); }).join(','); }).join('|');
      var built = CACHE[key];
      if (!built) {
        var ps = buildSpider(RS);
        built = CACHE[key] = { names: ['body', 'head', 'legs', 'detail'], geos: [geoOf(ps.body), geoOf(ps.head), geoOf(ps.legs), geoOf(ps.det)] };
      }
      return { R: RS, built: built, parts: sp };
    }
    var hp = humanoidParts(root);
    if (!hp) return null;
    var RH = rigHuman(root, hp);
    var ck = hp.kind === 'draugr' ? 'draugr' : 'skeleton';
    var b2 = CACHE[ck];
    if (!b2) {
      var ph = buildHumanoid(RH, ck === 'skeleton');
      b2 = CACHE[ck] = { names: ['body', 'head', 'arms', 'legs'], geos: [geoOf(ph.body), geoOf(ph.head), geoOf(ph.arms), geoOf(ph.legs)] };
    }
    return { R: RH, built: b2, parts: hp, variant: hp.kind };
  }

  function upgradeRoot(root, hint) {
    try {
      if (!root || !U.on) return false;
      var kind = kindOfRoot(root);
      if (!kind) return false;
      var prev = root.userData && root.userData.__m369rec;
      if (prev) {
        if (prev.added.length && prev.added[0].parent) return false;
        removeRec(prev);
      }
      var info = buildFor(kind, root);
      if (!info) return false;
      var mat = matFor();
      var rec = { root: root, kind: kind, hidden: [], added: [], prevOBR: root.onBeforeRender, stack: [], keep: [], sig: '' };
      root.updateMatrixWorld(true);
      var skel = new T3.Skeleton(info.R.bones);
      for (var n = 0; n < info.built.geos.length; n++) {
        var sm = mark(new T3.SkinnedMesh(info.built.geos[n], mat));
        sm.name = 'm369_' + kind + '_' + info.built.names[n];
        root.add(sm);
        sm.bind(skel, sm.matrixWorld);
        rec.added.push(sm);
      }
      if (kind === 'spider') rec.sig = spiderSig(info.parts);
      root.userData.__m369rec = rec;
      root.userData.__m369kind = kind;
      U.records.push(rec);
      hideOthers(rec);
      root.onBeforeRender = function () {
        if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
        if (U.on && root.userData.__m369rec === rec) {
          if (kind === 'spider') {
            var sp2 = spiderParts(root);
            if (sp2 && spiderSig(sp2) !== rec.sig) { rebuildSpider(rec); return; }
          }
          hideOthers(rec);
        }
      };
      U.upgraded++; U.byKind[kind] = (U.byKind[kind] || 0) + 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 200);
      return false;
    }
  }
  function spiderSig(sp) {
    var s = '';
    for (var i = 0; i < sp.legs.length; i++) s += sp.legs[i].kn.position.x.toFixed(3) + ',' + sp.legs[i].hip.position.x.toFixed(3) + ';';
    s += sp.head.position.z.toFixed(3);
    return s;
  }
  function rebuildSpider(rec) {
    var root = rec.root;
    for (var i = 0; i < rec.added.length; i++) { var m = rec.added[i]; if (m.parent) m.parent.remove(m); }
    rec.added.length = 0;
    var info = buildFor('spider', root);
    if (!info) return;
    root.updateMatrixWorld(true);
    var skel = new T3.Skeleton(info.R.bones);
    for (var n = 0; n < info.built.geos.length; n++) {
      var sm = mark(new T3.SkinnedMesh(info.built.geos[n], matFor()));
      sm.name = 'm369_spider_' + info.built.names[n];
      root.add(sm);
      sm.bind(skel, sm.matrixWorld);
      rec.added.push(sm);
    }
    rec.sig = spiderSig(info.parts);
    hideOthers(rec);
  }

  function isOurs(o) { return !!(o.userData && o.userData.__m369); }
  /* held weapons stay visible: bow group on the root (z > 0.4) and non-mesh groups hung on arm pivots (blade) */
  function weaponRoots(root) {
    var out = [];
    var hp = humanoidParts(root);
    if (!hp) return out;
    if (hp.bow && hp.kind !== 'blackskel') out.push(hp.bow);
    for (var a = 0; a < 2; a++) {
      var arm = hp.arms[a];
      for (var c = 0; c < arm.children.length; c++) if (!arm.children[c].isMesh && !(arm.children[c].userData && arm.children[c].userData.__m369)) out.push(arm.children[c]);
    }
    return out;
  }
  function hideOthers(rec) {
    var root = rec.root;
    var keep = weaponRoots(root);
    var stack = rec.stack; stack.length = 0; stack.push(root);
    while (stack.length) {
      var o = stack.pop();
      if (o !== root && isOurs(o)) continue;
      var kept = false;
      for (var k = 0; k < keep.length; k++) if (keep[k] === o) { kept = true; break; }
      if (kept) continue;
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
    if (rec.root.userData.__m369rec === rec) { delete rec.root.userData.__m369rec; delete rec.root.userData.__m369kind; }
    var ix = U.records.indexOf(rec);
    if (ix >= 0) U.records.splice(ix, 1);
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  function scanAdded(o) {
    if (!U.on || !o || !o.isObject3D) return;
    if (o.userData && o.userData.__m369) return;
    /* only classify a rig once it is attached to a parent (fully built); during construction the root has no parent yet */
    var k = o.parent ? kindOfRoot(o) : null;
    if (k) { upgradeRoot(o, k); return; }
    var p = o.parent, depth = 0;
    while (p && depth < 7) {
      if (p.userData && p.userData.__m369rec) { hideOthers(p.userData.__m369rec); return; }
      var pk = p.parent ? kindOfRoot(p) : null;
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

  /* preview rigs matching the game's pivot layout */
  U.buildPreview = function (kind) {
    var g = new T3.Group();
    var box = function (w, h, d) { return new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshLambertMaterial({ color: 0x888888 })); };
    if (kind === 'spider') {
      var rig = new T3.Group(); g.add(rig);
      var thx = box(0.42, 0.34, 0.42); thx.position.set(0, 0.42, 0.12); rig.add(thx);
      var head = new T3.Group(); head.position.set(0, 0.46, 0.42); rig.add(head);
      var hm = box(0.5, 0.42, 0.4); hm.position.set(0, 0, 0.12); head.add(hm);
      var abd = box(0.78, 0.6, 0.86); abd.position.set(0, 0.55, -0.48); rig.add(abd);
      var Z = [0.3, 0.17, 0.04, -0.09], SPREAD = [0.75, 0.25, -0.2, -0.65];
      for (var k = 0; k < 4; k++) for (var si = 0; si < 2; si++) {
        var s = si ? 1 : -1;
        var hip = new T3.Group(); hip.position.set(s * 0.2, 0.44, Z[k]); rig.add(hip);
        var yaw = new T3.Group(); yaw.rotation.y = s > 0 ? -SPREAD[k] : Math.PI + SPREAD[k]; hip.add(yaw);
        var up = new T3.Group(); up.rotation.z = 0.7; yaw.add(up);
        var ub = box(0.62, 0.08, 0.08); ub.position.x = 0.31; up.add(ub);
        var kn = new T3.Group(); kn.position.x = 0.62; kn.rotation.z = -1.95; up.add(kn);
        var lb = box(0.78, 0.07, 0.07); lb.position.x = 0.39; kn.add(lb);
      }
      g.scale.setScalar(3);
      if (WIN.__m369previewRestyle !== false) {
        /* mirror the in-game restyle: body compressed, longer legs */
        var H = 0.44, S = 0.5;
        var sc = function (o) { o.position.y = H + (o.position.y - H) * S; o.position.z *= S; o.scale.multiplyScalar(S); };
        rig.children.slice().forEach(function (o) { if (o === head) { sc(o); return; } if (o.isMesh) sc(o); });
        head.traverse(function (o) { if (o.isMesh) o.scale.multiplyScalar(1); });
        var legs = [];
        rig.children.forEach(function (k) { if (!k.isMesh && k.children.length === 1 && !k.children[0].isMesh) legs.push(k); });
        legs.forEach(function (hip) {
          hip.position.x = Math.sign(hip.position.x) * 0.1; hip.position.z *= S;
          var yaw = hip.children[0], up = yaw.children[0];
          var ub = up.children.filter(function (o) { return o.isMesh; })[0];
          ub.geometry = new T3.BoxGeometry(0.85, 0.075, 0.075); ub.position.x = 0.425;
          var kn = up.children.filter(function (o) { return !o.isMesh; })[0];
          kn.position.x = 0.85;
          var lb = kn.children.filter(function (o) { return o.isMesh; })[0];
          lb.geometry = new T3.BoxGeometry(1.06, 0.055, 0.055); lb.position.x = 0.53;
        });
      }
      return g;
    }
    var skel = kind !== 'draugr';
    var thin = skel ? 0.16 : 0.25;
    var headM = box(0.5, 0.5, 0.5); headM.position.y = 1.75; g.add(headM);
    var body = box(0.5, 0.75, skel ? 0.18 : 0.26); body.position.y = 1.125; g.add(body);
    function limb(w, h, d, x, y) { var pivot = new T3.Group(); pivot.position.set(x, y, 0); var m = box(w, h, d); m.position.y = -h / 2; pivot.add(m); g.add(pivot); return pivot; }
    limb(thin, 0.72, thin, -0.25 - thin / 2, 1.48);
    limb(thin, 0.72, thin, 0.25 + thin / 2, 1.48);
    limb(thin, 0.75, thin, -0.125, 0.75);
    limb(thin, 0.75, thin, 0.125, 0.75);
    if (skel) {
      var bow = new T3.Group(); bow.position.set(-0.33, 0.80, 0.10); g.add(bow); /* preview: bow resting in the left hand, as the game places it at the bow hand */
      var arc = new T3.Mesh(new T3.TorusGeometry(0.34, 0.025, 5, 16, Math.PI), new T3.MeshLambertMaterial({ color: 0x6b4a2a }));
      arc.rotation.set(0, -Math.PI / 2, -Math.PI / 2); bow.add(arc);
    }
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
