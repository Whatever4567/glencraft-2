
(function glxTargeBoat4k363(WIN) {
  'use strict';
  if (!WIN || WIN.__targeBoat363Loaded) return;
  WIN.__targeBoat363Loaded = 1;

  var S = {
    on: 1, err: null, targeBuilt: 0, boatBuilt: 0, fpTarge: 0, offTarge: 0, tpTarge: 0,
    clanTarge: 0, boatsUpgraded: 0, hiddenOld: 0, restored: 0, texCount: 0, polls: 0,
    drawsTarge: 0, drawsBoat: 0, gripFound: 0, sceneHooked: 0
  };
  function ERR(where, e) { if (!S.err) S.err = where + ': ' + String((e && e.message) || e).slice(0, 180); }
  function T3() { try { return (typeof THREE !== 'undefined' && THREE) || WIN.THREE || null; } catch (_) { return WIN.THREE || null; } }

  function isOff() {
    try { if (WIN.__noTargeBoat363) return true; } catch (_) {}
    try { var q = String((WIN.location && WIN.location.search) || ''); if (/[?&]noTargeBoat363(?:=1)?(?:&|$)/.test(q)) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notargeboat363') === '1') return true; } catch (_) {}
    return false;
  }

  /* ===================== PROCEDURAL TEXTURES (cached, shared) ===================== */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mkCanvas(w, h) {
    var c = WIN.document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function mkTex(T, canvas) {
    var t = new T.CanvasTexture(canvas);
    t.wrapS = T.RepeatWrapping; t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    S.texCount++;
    return t;
  }
  function speck(g, x0, y0, w, h, R, n, alpha, light, dark) {
    for (var i = 0; i < n; i++) {
      g.fillStyle = R() > 0.5 ? light : dark;
      g.globalAlpha = alpha * (0.35 + R() * 0.65);
      var s = 1 + R() * 2.4;
      g.fillRect(x0 + R() * w, y0 + R() * h, s, s);
    }
    g.globalAlpha = 1;
  }
  function leatherField(g, x0, y0, w, h, R, base, dark, light) {
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    for (var i = 0; i < 2600; i++) {
      var x = x0 + R() * w, y = y0 + R() * h, r = 2 + R() * 6;
      g.fillStyle = R() > 0.5 ? dark : light;
      g.globalAlpha = 0.05 + R() * 0.10;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // fine tooled grain pores
    speck(g, x0, y0, w, h, R, 9000, 0.22, light, dark);
    // worn creases
    g.lineWidth = 1.2;
    for (var c = 0; c < 46; c++) {
      var cx = x0 + R() * w, cy = y0 + R() * h, a = R() * Math.PI;
      g.strokeStyle = R() > 0.4 ? 'rgba(20,10,4,0.28)' : 'rgba(210,160,110,0.16)';
      g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * (12 + R() * 40), cy + Math.sin(a) * (12 + R() * 40));
      g.stroke();
    }
  }
  function oakField(g, x0, y0, w, h, R, base, dark, light, boards, vertical) {
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    var n = boards || 6;
    for (var b = 0; b < n; b++) {
      var shade = 0.86 + R() * 0.26;
      g.fillStyle = 'rgba(' + Math.round(120 * shade) + ',' + Math.round(82 * shade) + ',' + Math.round(46 * shade) + ',0.55)';
      if (vertical) g.fillRect(x0 + b * w / n, y0, w / n, h); else g.fillRect(x0, y0 + b * h / n, w, h / n);
    }
    // long grain lines
    for (var i = 0; i < 520; i++) {
      var p = R();
      g.strokeStyle = R() > 0.5 ? dark : light;
      g.globalAlpha = 0.08 + R() * 0.22;
      g.lineWidth = 0.6 + R() * 1.8;
      g.beginPath();
      if (vertical) {
        var gx = x0 + R() * w; g.moveTo(gx, y0);
        for (var k = 1; k <= 8; k++) g.lineTo(gx + Math.sin(k * 0.9 + p * 6) * 3.2, y0 + h * k / 8);
      } else {
        var gy = y0 + R() * h; g.moveTo(x0, gy);
        for (var k2 = 1; k2 <= 8; k2++) g.lineTo(x0 + w * k2 / 8, gy + Math.sin(k2 * 0.9 + p * 6) * 3.2);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    // knots
    for (var q = 0; q < 9; q++) {
      var kx = x0 + R() * w, ky = y0 + R() * h;
      for (var rr = 14; rr > 2; rr -= 2.5) {
        g.strokeStyle = 'rgba(40,22,8,' + (0.18 + R() * 0.2) + ')'; g.lineWidth = 1.1;
        g.beginPath(); g.arc(kx, ky, rr, 0, Math.PI * 2); g.stroke();
      }
    }
    // board seams
    g.strokeStyle = 'rgba(18,10,4,0.75)'; g.lineWidth = 3;
    for (var s = 1; s < n; s++) {
      g.beginPath();
      if (vertical) { g.moveTo(x0 + s * w / n, y0); g.lineTo(x0 + s * w / n, y0 + h); }
      else { g.moveTo(x0, y0 + s * h / n); g.lineTo(x0 + w, y0 + s * h / n); }
      g.stroke();
      g.strokeStyle = 'rgba(220,180,120,0.18)'; g.lineWidth = 1.2;
      g.beginPath();
      if (vertical) { g.moveTo(x0 + s * w / n + 2.5, y0); g.lineTo(x0 + s * w / n + 2.5, y0 + h); }
      else { g.moveTo(x0, y0 + s * h / n + 2.5); g.lineTo(x0 + w, y0 + s * h / n + 2.5); }
      g.stroke();
      g.strokeStyle = 'rgba(18,10,4,0.75)'; g.lineWidth = 3;
    }
    speck(g, x0, y0, w, h, R, 5000, 0.16, light, dark);
  }
  function metalField(g, x0, y0, w, h, R, base, dark, light) {
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    // hammer planishing marks
    for (var i = 0; i < 1500; i++) {
      var x = x0 + R() * w, y = y0 + R() * h, r = 5 + R() * 13;
      g.fillStyle = R() > 0.5 ? light : dark;
      g.globalAlpha = 0.05 + R() * 0.12;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    speck(g, x0, y0, w, h, R, 4000, 0.18, light, dark);
    // scratches
    for (var s = 0; s < 70; s++) {
      var sx = x0 + R() * w, sy = y0 + R() * h, a = R() * Math.PI, L = 8 + R() * 36;
      g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); g.stroke();
    }
  }
  function grey(g, x0, y0, w, h) {
    // convert region to luminance for bump
    try {
      var img = g.getImageData(x0, y0, w, h), d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        d[i] = d[i + 1] = d[i + 2] = l;
      }
      g.putImageData(img, x0, y0);
    } catch (_) {}
  }

  var TEX = null;
  function textures(T) {
    if (TEX) return TEX;
    TEX = {};
    var R = mulberry32(363186);
    // ---- Targe 1024 atlas: left leather, right oak ----
    var c = mkCanvas(1024, 1024), g = c.getContext('2d');
    leatherField(g, 0, 0, 512, 1024, R, '#4a2a16', 'rgba(22,10,4,1)', 'rgba(150,100,60,1)');
    oakField(g, 512, 0, 512, 1024, R, '#7a5530', 'rgba(50,28,10,1)', 'rgba(190,150,95,1)', 5, true);
    TEX.targeMap = mkTex(T, c);
    var cb = mkCanvas(512, 512), gb = cb.getContext('2d');
    leatherField(gb, 0, 0, 256, 512, mulberry32(77), '#808080', 'rgba(30,30,30,1)', 'rgba(220,220,220,1)');
    oakField(gb, 256, 0, 256, 512, mulberry32(78), '#8a8a8a', 'rgba(40,40,40,1)', 'rgba(210,210,210,1)', 5, true);
    grey(gb, 0, 0, 512, 512);
    TEX.targeBump = mkTex(T, cb);

    // ---- Boat 1024 tarred oak planks ----
    var c2 = mkCanvas(1024, 1024), g2 = c2.getContext('2d');
    oakField(g2, 0, 0, 1024, 1024, mulberry32(363173), '#5a3c22', 'rgba(24,14,6,1)', 'rgba(150,112,66,1)', 7, false);
    // tar streaks
    for (var t = 0; t < 40; t++) {
      g2.fillStyle = 'rgba(12,8,5,' + (0.05 + R() * 0.12) + ')';
      g2.fillRect(0, R() * 1024, 1024, 2 + R() * 8);
    }
    TEX.boatMap = mkTex(T, c2);
    var c2b = mkCanvas(512, 512), g2b = c2b.getContext('2d');
    oakField(g2b, 0, 0, 512, 512, mulberry32(363174), '#888888', 'rgba(20,20,20,1)', 'rgba(230,230,230,1)', 7, false);
    grey(g2b, 0, 0, 512, 512);
    TEX.boatBump = mkTex(T, c2b);

    // ---- Metal 512 atlas: left hammered iron, right antique brass ----
    var c3 = mkCanvas(512, 512), g3 = c3.getContext('2d');
    metalField(g3, 0, 0, 256, 512, mulberry32(11), '#5c5e62', 'rgba(20,20,22,1)', 'rgba(170,172,176,1)');
    metalField(g3, 256, 0, 256, 512, mulberry32(12), '#a8803a', 'rgba(70,46,14,1)', 'rgba(236,204,120,1)');
    TEX.metalMap = mkTex(T, c3);
    var c3b = mkCanvas(512, 512), g3b = c3b.getContext('2d');
    metalField(g3b, 0, 0, 512, 512, mulberry32(13), '#888888', 'rgba(30,30,30,1)', 'rgba(220,220,220,1)');
    grey(g3b, 0, 0, 512, 512);
    TEX.metalBump = mkTex(T, c3b);
    return TEX;
  }

  var MATS = null;
  function materials(T) {
    if (MATS) return MATS;
    var tx = textures(T);
    MATS = {
      targeOrganic: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.targeMap, bumpMap: tx.targeBump, bumpScale: 0.035, specular: 0x2a2018, shininess: 14, vertexColors: true, side: T.DoubleSide }),
      targeMetal: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.metalMap, bumpMap: tx.metalBump, bumpScale: 0.02, specular: 0xb0a890, shininess: 70, vertexColors: true }),
      boatOrganic: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.boatMap, bumpMap: tx.boatBump, bumpScale: 0.03, specular: 0x241a10, shininess: 10, vertexColors: true, side: T.DoubleSide }),
      boatMetal: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.metalMap, bumpMap: tx.metalBump, bumpScale: 0.02, specular: 0x9a9488, shininess: 60, vertexColors: true })
    };
    return MATS;
  }

  /* ===================== GEOMETRY HELPERS ===================== */
  // material slots: 'leather' 'oak' 'iron' 'brass' 'dark' 'stitch' 'ash'
  var SLOT = {
    leather: { org: 1, u0: 0.02, u1: 0.48, tint: [1, 1, 1] },
    leatherDark: { org: 1, u0: 0.02, u1: 0.48, tint: [0.62, 0.56, 0.52] },
    stitch: { org: 1, u0: 0.02, u1: 0.48, tint: [1.55, 1.35, 1.05] },
    oak: { org: 1, u0: 0.52, u1: 0.98, tint: [1, 1, 1] },
    oakDark: { org: 1, u0: 0.52, u1: 0.98, tint: [0.7, 0.66, 0.62] },
    ash: { org: 1, u0: 0.52, u1: 0.98, tint: [1.25, 1.18, 1.02] },
    tar: { org: 1, u0: 0.0, u1: 1.0, tint: [0.62, 0.56, 0.5] },
    plank: { org: 1, u0: 0.0, u1: 1.0, tint: [1, 1, 1] },
    plankAlt: { org: 1, u0: 0.0, u1: 1.0, tint: [0.86, 0.82, 0.78] },
    plankLight: { org: 1, u0: 0.0, u1: 1.0, tint: [1.14, 1.08, 1.0] },
    iron: { org: 0, u0: 0.02, u1: 0.48, tint: [1, 1, 1] },
    ironDark: { org: 0, u0: 0.02, u1: 0.48, tint: [0.7, 0.7, 0.72] },
    brass: { org: 0, u0: 0.52, u1: 0.98, tint: [1, 1, 1] },
    brassBright: { org: 0, u0: 0.52, u1: 0.98, tint: [1.18, 1.12, 1.0] }
  };

  function Bags() { this.o = []; this.m = []; }
  var _m4, _q, _e, _p, _s;
  function xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    if (!_m4) { _m4 = new T.Matrix4(); _q = new T.Quaternion(); _e = new T.Euler(); _p = new T.Vector3(); _s = new T.Vector3(); }
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ');
    _q.setFromEuler(_e);
    _p.set(x || 0, y || 0, z || 0);
    _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    _m4.compose(_p, _q, _s);
    geo.applyMatrix4(_m4);
    return geo;
  }
  function put(T, bags, slot, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    geo = xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz);
    geo.__slot = slot;
    (SLOT[slot].org ? bags.o : bags.m).push(geo);
    return geo;
  }

  function mergeGeos(T, list, boatAtlas) {
    var clean = [], total = 0, i;
    for (i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g) continue;
      var ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes || !ng.attributes.position) continue;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      var cnt = ng.attributes.position.count;
      if (!ng.attributes.uv) ng.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
      var sl = SLOT[g.__slot || ng.__slot] || SLOT.oak;
      var uv = ng.attributes.uv;
      for (var u = 0; u < cnt; u++) {
        var uu = uv.getX(u), vv = uv.getY(u);
        uu = uu - Math.floor(uu); vv = vv - Math.floor(vv);
        if (!boatAtlas || !sl.org) uu = sl.u0 + uu * (sl.u1 - sl.u0);
        uv.setXY(u, uu, vv);
      }
      var col = new Float32Array(cnt * 3);
      for (var ci = 0; ci < cnt; ci++) { col[ci * 3] = sl.tint[0]; col[ci * 3 + 1] = sl.tint[1]; col[ci * 3 + 2] = sl.tint[2]; }
      ng.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      total += cnt;
      clean.push(ng);
    }
    if (!clean.length) return null;
    var pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uvs = new Float32Array(total * 2), cols = new Float32Array(total * 3), off = 0;
    for (i = 0; i < clean.length; i++) {
      var c = clean[i];
      pos.set(c.attributes.position.array, off * 3);
      nrm.set(c.attributes.normal.array, off * 3);
      uvs.set(c.attributes.uv.array, off * 2);
      cols.set(c.attributes.color.array, off * 3);
      off += c.attributes.position.count;
    }
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    out.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    out.computeBoundingSphere();
    return out;
  }

  function meshFrom(T, geo, mat, name) {
    if (!geo) return null;
    var m = new T.Mesh(geo, mat);
    m.name = name;
    m.userData.__tb363 = 1;
    m.castShadow = false; m.receiveShadow = false;
    return m;
  }
  function freeze(o) {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  }

  // Build a BufferGeometry from triangle list
  function triSoup(T, pos, uv) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  function tri(pos, uv, a, b, c, ua, ub, uc) {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  }
  function quad(pos, uv, a, b, c, d, ua, ub, uc, ud) {
    tri(pos, uv, a, b, c, ua, ub, uc);
    tri(pos, uv, a, c, d, ua, uc, ud);
  }

  /* ===================== 1. HIGHLAND TARGE (radius 1, front +Z) ===================== */
  var TARGE = null;
  function dishZ(r) { return 0.085 * (1 - r * r) ; }

  function knotBand(T, bags, radius, z, count, loopR, tube) {
    for (var i = 0; i < count; i++) {
      var a = i / count * Math.PI * 2;
      var x = Math.cos(a) * radius, y = Math.sin(a) * radius;
      // interlaced loop: torus tilted, alternating over/under by slight z offset
      var over = (i % 2) ? 0.006 : -0.002;
      put(T, bags, i % 2 ? 'leatherDark' : 'stitch', new T.TorusGeometry(loopR, tube, 6, 18), x, y, z + over, 0.55 * ((i % 2) ? 1 : -1), 0, a);
    }
  }

  function buildTargeModel(T) {
    if (TARGE) return TARGE;
    var bags = new Bags();
    var PI = Math.PI;
    // convex leather face + edge + back rim (lathe around Y, then rotate so +Y -> +Z)
    var pts = [];
    var N = 18;
    for (var i = 0; i <= N; i++) {
      var r = 0.965 * i / N;
      pts.push(new T.Vector2(r, dishZ(r) + 0.012));
    }
    pts.push(new T.Vector2(0.985, dishZ(0.965) - 0.004));
    pts.push(new T.Vector2(0.985, -0.030));
    pts.push(new T.Vector2(0.90, -0.040));
    pts.push(new T.Vector2(0.0, -0.040));
    var face = new T.LatheGeometry(pts, 72);
    put(T, bags, 'leather', face, 0, 0, 0, PI / 2, 0, 0);

    // tooled concentric grooves (dark leather rings) on the face
    var rings = [0.30, 0.47, 0.80];
    for (var k = 0; k < rings.length; k++) {
      var rr = rings[k];
      put(T, bags, 'leatherDark', new T.TorusGeometry(rr, 0.0075, 6, 72), 0, 0, dishZ(rr) + 0.013);
    }
    // raised Celtic interlace loops in two bands
    knotBand(T, bags, 0.385, dishZ(0.385) + 0.016, 12, 0.062, 0.0095);
    knotBand(T, bags, 0.635, dishZ(0.635) + 0.016, 18, 0.066, 0.0095);

    // stitched leather rim binding just inside the iron rim
    put(T, bags, 'leatherDark', new T.TorusGeometry(0.905, 0.020, 8, 72), 0, 0, dishZ(0.905) + 0.012);
    for (var st = 0; st < 48; st++) {
      var sa = st / 48 * PI * 2;
      put(T, bags, 'stitch', new T.BoxGeometry(0.010, 0.030, 0.008), Math.cos(sa) * 0.905, Math.sin(sa) * 0.905, dishZ(0.905) + 0.030, 0, 0, sa + PI / 2 + 0.6);
    }

    // back: round weathered oak plank backing (circular, no square plank ends)
    var backPts = [new T.Vector2(0.0, -0.040), new T.Vector2(0.955, -0.040), new T.Vector2(0.955, -0.066), new T.Vector2(0.0, -0.066)];
    var backGeo = new T.LatheGeometry(backPts, 72);
    backGeo.rotateX(PI / 2);
    (function () {
      var pp = backGeo.attributes.position, uu = backGeo.attributes.uv;
      for (var vi = 0; vi < pp.count; vi++) uu.setXY(vi, pp.getX(vi) * 0.5 + 0.5, pp.getY(vi) * 0.5 + 0.5);
    })();
    backGeo.__slot = 'oak'; bags.o.push(backGeo);
    for (var b = -3; b <= 3; b++) {
      if (b === 0) continue;
      var bx = b * 0.235 - 0.1175;
      var hh = Math.sqrt(Math.max(0, 0.945 * 0.945 - bx * bx));
      put(T, bags, 'oakDark', new T.BoxGeometry(0.008, hh * 2, 0.004), bx, 0, -0.0675);
    }
    // subtle plank tone strips
    for (var pb = -3; pb <= 3; pb++) {
      var px = pb * 0.235;
      var ph = Math.sqrt(Math.max(0, 0.94 * 0.94 - (Math.abs(px) + 0.10) * (Math.abs(px) + 0.10)));
      if (ph < 0.05) continue;
      if (pb % 2) put(T, bags, 'oakDark', new T.BoxGeometry(0.20, ph * 2, 0.003), px, 0, -0.0672);
    }
    // oak cross battens
    put(T, bags, 'oakDark', new T.BoxGeometry(1.55, 0.075, 0.018), 0, 0.40, -0.066);
    put(T, bags, 'oakDark', new T.BoxGeometry(1.55, 0.075, 0.018), 0, -0.40, -0.066);

    // twin stitched leather straps: forearm strap (wide, arched) + hand grip (narrow)
    function strap(y, len, wid, arch, slot) {
      var seg = 14;
      for (var s = 0; s < seg; s++) {
        var t0 = s / seg, t1 = (s + 1) / seg;
        var x0 = -len / 2 + len * t0, x1 = -len / 2 + len * t1;
        var z0 = -0.064 - arch * Math.sin(PI * t0), z1 = -0.064 - arch * Math.sin(PI * t1);
        var xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
        var L = Math.hypot(x1 - x0, z1 - z0) * 1.04;
        var ang = Math.atan2(z1 - z0, x1 - x0);
        put(T, bags, slot, new T.BoxGeometry(L, wid, 0.016), xm, y, zm, 0, -ang, 0);
      }
      // stitches along strap edges
      for (var q = 1; q < 12; q++) {
        var tq = q / 12;
        var xq = -len / 2 + len * tq, zq = -0.064 - arch * Math.sin(PI * tq) - 0.010;
        put(T, bags, 'stitch', new T.BoxGeometry(0.008, 0.012, 0.004), xq, y + wid * 0.36, zq);
        put(T, bags, 'stitch', new T.BoxGeometry(0.008, 0.012, 0.004), xq, y - wid * 0.36, zq);
      }
    }
    strap(0.20, 1.30, 0.17, 0.13, 'leatherDark');
    strap(-0.17, 0.78, 0.085, 0.10, 'leather');
    // strap anchor tabs riveted to the boards
    var anchors = [[-0.62, 0.20], [0.62, 0.20], [-0.37, -0.17], [0.37, -0.17]];
    for (var an = 0; an < anchors.length; an++) {
      put(T, bags, 'leatherDark', new T.BoxGeometry(0.12, 0.20, 0.014), anchors[an][0], anchors[an][1], -0.064);
    }
    // brass buckles
    function buckle(x, y, z, s) {
      put(T, bags, 'brass', new T.TorusGeometry(0.075 * s, 0.014 * s, 6, 18, PI * 2), x, y, z, 0, 0, 0, 1.25, 0.9, 1);
      put(T, bags, 'brassBright', new T.BoxGeometry(0.15 * s, 0.012 * s, 0.012 * s), x, y, z - 0.004);
      put(T, bags, 'brass', new T.BoxGeometry(0.018 * s, 0.10 * s, 0.012 * s), x - 0.066 * s, y, z);
    }
    buckle(0.30, 0.20, -0.205, 1.0);
    buckle(-0.16, -0.17, -0.172, 0.72);

    /* ---- metal ---- */
    // forged hammered iron outer rim band wrapping the edge
    put(T, bags, 'iron', new T.CylinderGeometry(1.012, 1.012, 0.070, 72, 1, true), 0, 0, -0.004, PI / 2, 0, 0);
    put(T, bags, 'ironDark', new T.TorusGeometry(0.985, 0.024, 8, 72), 0, 0, dishZ(0.965) + 0.004);
    put(T, bags, 'iron', new T.TorusGeometry(0.975, 0.018, 8, 72), 0, 0, -0.040);
    // rim rivets
    for (var rv = 0; rv < 24; rv++) {
      var ra = rv / 24 * PI * 2 + PI / 24;
      put(T, bags, 'ironDark', new T.SphereGeometry(0.020, 8, 6), Math.cos(ra) * 0.955, Math.sin(ra) * 0.955, dishZ(0.955) + 0.020, 0, 0, 0, 1, 1, 0.55);
    }
    // brass / iron boss-stud rings
    for (var s1 = 0; s1 < 16; s1++) {
      var a1 = s1 / 16 * PI * 2;
      put(T, bags, 'brassBright', new T.SphereGeometry(0.030, 10, 7), Math.cos(a1) * 0.50, Math.sin(a1) * 0.50, dishZ(0.50) + 0.020, 0, 0, 0, 1, 1, 0.55);
    }
    for (var s2 = 0; s2 < 24; s2++) {
      var a2 = s2 / 24 * PI * 2 + PI / 24;
      put(T, bags, 'brass', new T.SphereGeometry(0.026, 10, 7), Math.cos(a2) * 0.755, Math.sin(a2) * 0.755, dishZ(0.755) + 0.020, 0, 0, 0, 1, 1, 0.55);
    }
    for (var s3 = 0; s3 < 8; s3++) {
      var a3 = s3 / 8 * PI * 2 + PI / 8;
      put(T, bags, 'iron', new T.SphereGeometry(0.022, 8, 6), Math.cos(a3) * 0.245, Math.sin(a3) * 0.245, dishZ(0.245) + 0.020, 0, 0, 0, 1, 1, 0.55);
    }
    // domed central boss (umbo) with brass collar and iron spike
    var bossPts = [];
    for (var bp = 0; bp <= 10; bp++) {
      var t = bp / 10;
      bossPts.push(new T.Vector2(0.205 * Math.cos(t * PI / 2), 0.012 + 0.125 * Math.sin(t * PI / 2)));
    }
    put(T, bags, 'iron', new T.LatheGeometry(bossPts, 40), 0, 0, dishZ(0) + 0.004, PI / 2, 0, 0);
    put(T, bags, 'brass', new T.TorusGeometry(0.205, 0.016, 8, 48), 0, 0, dishZ(0) + 0.016);
    put(T, bags, 'brassBright', new T.TorusGeometry(0.150, 0.008, 6, 40), 0, 0, dishZ(0) + 0.070);
    // boss flange rivets
    for (var fr = 0; fr < 6; fr++) {
      var fa = fr / 6 * PI * 2;
      put(T, bags, 'brassBright', new T.SphereGeometry(0.016, 8, 6), Math.cos(fa) * 0.205, Math.sin(fa) * 0.205, dishZ(0) + 0.028, 0, 0, 0, 1, 1, 0.6);
    }
    put(T, bags, 'ironDark', new T.CylinderGeometry(0.030, 0.040, 0.030, 12), 0, 0, dishZ(0) + 0.140, PI / 2, 0, 0);
    put(T, bags, 'iron', new T.ConeGeometry(0.030, 0.20, 14), 0, 0, dishZ(0) + 0.250, PI / 2, 0, 0);

    var M = materials(T);
    var g = new T.Group();
    g.name = 'glx_targe_4k_363';
    var mo = meshFrom(T, mergeGeos(T, bags.o, false), M.targeOrganic, 'glx_targe_4k_363_leather_oak');
    var mm = meshFrom(T, mergeGeos(T, bags.m, false), M.targeMetal, 'glx_targe_4k_363_iron_brass');
    var draws = 0;
    if (mo) { g.add(mo); freeze(mo); draws++; }
    if (mm) { g.add(mm); freeze(mm); draws++; }
    g.userData.__tb363 = 1;
    g.userData.draws = draws;
    S.drawsTarge = draws;
    S.targeBuilt++;
    TARGE = g;
    return g;
  }
  function targeInstance(T, radius, faceAxis) {
    var src = buildTargeModel(T);
    var g = src.clone(true);
    g.name = 'glx_targe_4k_363_inst';
    g.userData.__tb363 = 1;
    g.scale.setScalar(radius);
    if (faceAxis === '-x') g.rotation.y = -Math.PI / 2;
    return g;
  }

  /* ===================== 2. CLINKER LOCH BOAT ===================== */
  // Boat local frame: length along Z, bow (prow) at -Z, stern at +Z. Matches makeBoatMesh footprint.
  var ZS = 1.16, ZB = -1.24;
  function hullT(z) { return (z - ZS) / (ZB - ZS); }           // 0 stern .. 1 bow
  function halfBeam(z) {
    var t = hullT(z);
    var s = Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
    var w = 0.66 * Math.pow(s, 0.78);
    // stern is slightly fuller than bow
    w *= 1 - 0.10 * t;
    return Math.max(0.035, w);
  }
  function keelY(z) {
    var t = hullT(z);
    return 0.0 + 0.16 * Math.pow(Math.abs(t - 0.5) * 2, 3.0);
  }
  function sheerY(z) {
    var t = hullT(z);
    return 0.47 + 0.17 * Math.pow(Math.abs(t - 0.5) * 2, 2.2);
  }
  // cross-section point: side +-1, v 0 keel .. 1 sheer, off = outward offset
  function hullPt(z, side, v, off) {
    var hb = halfBeam(z), ky = keelY(z), sy = sheerY(z);
    var x = side * hb * Math.pow(Math.sin(v * Math.PI / 2), 0.80);
    var y = ky + (sy - ky) * (1 - Math.cos(v * Math.PI / 2));
    // outward normal approx in section plane
    var nx = side * Math.sin(v * Math.PI / 2 + 0.25), ny = -Math.cos(v * Math.PI / 2 + 0.25) * 0.6;
    var nl = Math.hypot(nx, ny) || 1;
    return [x + off * nx / nl, y + off * ny / nl, z];
  }

  function buildStrake(T, side, v0, v1, lap, slot) {
    var pos = [], uv = [];
    var NS = 28;
    var zs = [];
    for (var i = 0; i <= NS; i++) zs.push(ZS + (ZB - ZS) * i / NS);
    var outB = 0.012 + lap * 0.020, inB = -0.020;
    function P(z, v, off) { return hullPt(z, side, v, off); }
    for (var k = 0; k < NS; k++) {
      var za = zs[k], zb = zs[k + 1];
      var ua = k / NS, ub = (k + 1) / NS;
      var flip = side < 0;
      // outer face
      var o00 = P(za, v0, outB), o01 = P(za, v1, outB), o10 = P(zb, v0, outB), o11 = P(zb, v1, outB);
      if (!flip) quad(pos, uv, o00, o10, o11, o01, [ua, v0], [ub, v0], [ub, v1], [ua, v1]);
      else quad(pos, uv, o00, o01, o11, o10, [ua, v0], [ua, v1], [ub, v1], [ub, v0]);
      // inner face
      var i00 = P(za, v0, inB), i01 = P(za, v1, inB), i10 = P(zb, v0, inB), i11 = P(zb, v1, inB);
      if (!flip) quad(pos, uv, i00, i01, i11, i10, [ua, v0], [ua, v1], [ub, v1], [ub, v0]);
      else quad(pos, uv, i00, i10, i11, i01, [ua, v0], [ub, v0], [ub, v1], [ua, v1]);
      // lower lip (clinker overlap edge) at v0
      if (!flip) quad(pos, uv, o00, i00, i10, o10, [ua, 0], [ua, 0.05], [ub, 0.05], [ub, 0]);
      else quad(pos, uv, o00, o10, i10, i00, [ua, 0], [ub, 0], [ub, 0.05], [ua, 0.05]);
      // upper edge at v1
      if (!flip) quad(pos, uv, o01, o11, i11, i01, [ua, 1], [ub, 1], [ub, 0.95], [ua, 0.95]);
      else quad(pos, uv, o01, i01, i11, o11, [ua, 1], [ua, 0.95], [ub, 0.95], [ub, 1]);
    }
    // end caps
    var e0 = zs[0], e1 = zs[NS];
    quad(pos, uv, P(e0, v0, outB), P(e0, v1, outB), P(e0, v1, inB), P(e0, v0, inB), [0, 0], [0, 1], [0.02, 1], [0.02, 0]);
    quad(pos, uv, P(e1, v0, outB), P(e1, v0, inB), P(e1, v1, inB), P(e1, v1, outB), [1, 0], [0.98, 0], [0.98, 1], [1, 1]);
    var g = triSoup(T, pos, uv);
    g.__slot = slot;
    return g;
  }

  function ribCurve(T, z, inset) {
    var pts = [];
    var n = 16;
    for (var i = 0; i <= n; i++) {
      var v = i / n;
      var p = hullPt(z, -1, v, -0.020 - inset);
      pts.push(new T.Vector3(p[0], p[1], p[2]));
    }
    for (var j = n; j >= 0; j--) {
      var v2 = j / n;
      var q = hullPt(z, 1, v2, -0.020 - inset);
      pts.push(new T.Vector3(q[0], q[1] , q[2]));
    }
    return pts;
  }

  var BOAT = null;   // { hull: Group, oarL: Group, oarR: Group }
  function buildOar(T, side) {
    var bags = new Bags();
    // oar built along local Z, centred like the old oar box (length 1.6), blade outboard
    var dir = side; // blade toward outside
    // loom
    put(T, bags, 'ash', new T.CylinderGeometry(0.024, 0.030, 1.05, 10), 0, 0, -dir * 0.10, Math.PI / 2, 0, 0);
    // grip handle end
    put(T, bags, 'ash', new T.CylinderGeometry(0.020, 0.024, 0.20, 10), 0, 0, -dir * 0.70, Math.PI / 2, 0, 0);
    put(T, bags, 'oakDark', new T.SphereGeometry(0.030, 8, 6), 0, 0, -dir * 0.80);
    // leather collar at oarlock
    put(T, bags, 'leatherDark', new T.CylinderGeometry(0.036, 0.036, 0.12, 12), 0, 0, dir * 0.02, Math.PI / 2, 0, 0);
    // blade neck taper + beveled blade
    put(T, bags, 'ash', new T.CylinderGeometry(0.030, 0.024, 0.16, 10), 0, 0, dir * 0.50, Math.PI / 2, 0, 0);
    var blade = new T.CylinderGeometry(0.085, 0.040, 0.46, 12);
    put(T, bags, 'plankLight', blade, 0, 0, dir * 0.78, Math.PI / 2, 0, 0, 1, 1, 0.22);
    put(T, bags, 'oakDark', new T.BoxGeometry(0.012, 0.012, 0.40), 0, 0.012, dir * 0.76);
    var M = materials(T);
    var g = new T.Group();
    g.name = 'glx_loch_boat_4k_363_oar';
    var m = meshFrom(T, mergeGeos(T, bags.o, true), M.boatOrganic, 'glx_loch_boat_4k_363_oar_mesh');
    if (m) { g.add(m); freeze(m); }
    g.userData.__tb363 = 1;
    return g;
  }

  function buildBoatModel(T) {
    if (BOAT) return BOAT;
    var bags = new Bags();
    var STR = 5;
    for (var side = -1; side <= 1; side += 2) {
      for (var s = 0; s < STR; s++) {
        var v0 = s / STR, v1 = (s + 1) / STR + (s < STR - 1 ? 0.035 : 0);
        var slot = s % 2 ? 'plankAlt' : 'plank';
        if (s === 0) slot = 'tar';
        var geo = buildStrake(T, side, v0, v1, s, slot);
        (SLOT[slot].org ? bags.o : bags.m).push(geo);
      }
    }
    // keel plank
    var kpos = [], kuv = [];
    var KN = 24;
    for (var ki = 0; ki < KN; ki++) {
      var z0 = ZS + (ZB - ZS) * ki / KN, z1 = ZS + (ZB - ZS) * (ki + 1) / KN;
      var y0 = keelY(z0) - 0.035, y1 = keelY(z1) - 0.035;
      quad(kpos, kuv, [-0.035, y0, z0], [-0.035, y1, z1], [0.035, y1, z1], [0.035, y0, z0], [0, 0], [1, 0], [1, 1], [0, 1]);
      quad(kpos, kuv, [-0.035, y0 + 0.03, z0], [-0.035, y0, z0], [-0.035, y1, z1], [-0.035, y1 + 0.03, z1], [0, 0], [0, 1], [1, 1], [1, 0]);
      quad(kpos, kuv, [0.035, y0, z0], [0.035, y0 + 0.03, z0], [0.035, y1 + 0.03, z1], [0.035, y1, z1], [0, 0], [0, 1], [1, 1], [1, 0]);
    }
    var kg = triSoup(T, kpos, kuv); kg.__slot = 'oakDark'; bags.o.push(kg);

    // curved stem (prow) and stern posts rising above the sheer
    function post(zend, dir, h) {
      var seg = 8;
      var prev = null;
      for (var i = 0; i < seg; i++) {
        var t0 = i / seg, t1 = (i + 1) / seg;
        var y0 = keelY(zend) - 0.02 + (sheerY(zend) + h - keelY(zend)) * t0;
        var y1 = keelY(zend) - 0.02 + (sheerY(zend) + h - keelY(zend)) * t1;
        var zz0 = zend + dir * 0.10 * t0 * t0, zz1 = zend + dir * 0.10 * t1 * t1;
        var L = Math.hypot(y1 - y0, zz1 - zz0) * 1.05;
        var ang = Math.atan2(zz1 - zz0, y1 - y0);
        put(T, bags, 'oak', new T.BoxGeometry(0.075, L, 0.085), 0, (y0 + y1) / 2, (zz0 + zz1) / 2, ang, 0, 0);
      }
    }
    post(ZB + 0.01, -1, 0.20);
    post(ZS - 0.01, 1, 0.12);

    // gunwale rubbing strakes along the sheer
    for (var gs = -1; gs <= 1; gs += 2) {
      var GN = 26;
      for (var gi = 0; gi < GN; gi++) {
        var ga = ZS + (ZB - ZS) * gi / GN, gb2 = ZS + (ZB - ZS) * (gi + 1) / GN;
        var pa = hullPt(ga, gs, 1, 0.030), pb = hullPt(gb2, gs, 1, 0.030);
        var len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]) * 1.03;
        var yaw = Math.atan2(pb[0] - pa[0], pb[2] - pa[2]);
        var pit = -Math.atan2(pb[1] - pa[1], Math.hypot(pb[0] - pa[0], pb[2] - pa[2]));
        put(T, bags, 'oakDark', new T.BoxGeometry(0.045, 0.040, len), (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 0.012, (pa[2] + pb[2]) / 2, pit, yaw, 0);
      }
    }

    // inner oak ribs / frames
    var ribZ = [-0.85, -0.55, -0.25, 0.05, 0.35, 0.65, 0.92];
    for (var r = 0; r < ribZ.length; r++) {
      var pts = ribCurve(T, ribZ[r], 0.012);
      var curve = new T.CatmullRomCurve3(pts);
      put(T, bags, 'oakDark', new T.TubeGeometry(curve, 40, 0.020, 6, false), 0, 0, 0);
    }

    // slatted oak floorboards
    for (var f = -2; f <= 2; f++) {
      var fx = f * 0.15;
      var zA = 0.98, zBf = -0.98;
      // shorten outer boards
      if (Math.abs(f) === 2) { zA = 0.80; zBf = -0.80; }
      var fy = keelY(0) + 0.075;
      put(T, bags, f % 2 ? 'plankAlt' : 'plankLight', new T.BoxGeometry(0.135, 0.018, zA - zBf), fx, fy, (zA + zBf) / 2);
    }

    // carved rowing thwarts (benches)
    var thwarts = [-0.42, 0.30, 0.86];
    for (var th = 0; th < thwarts.length; th++) {
      var tz = thwarts[th];
      var tw = halfBeam(tz) * 2 - 0.10;
      var ty = sheerY(tz) - 0.15;
      put(T, bags, 'plankLight', new T.BoxGeometry(tw, 0.040, 0.20), 0, ty, tz);
      put(T, bags, 'oakDark', new T.BoxGeometry(tw, 0.030, 0.035), 0, ty - 0.032, tz);
    }

    /* ---- iron ---- */
    // forged iron stem bands on prow and stern posts
    function stemBand(zend, dir, h) {
      var seg = 6;
      for (var i = 0; i < seg; i++) {
        var t0 = i / seg, t1 = (i + 1) / seg;
        var y0 = keelY(zend) - 0.03 + (sheerY(zend) + h + 0.01 - keelY(zend)) * t0;
        var y1 = keelY(zend) - 0.03 + (sheerY(zend) + h + 0.01 - keelY(zend)) * t1;
        var zz0 = zend + dir * (0.10 * t0 * t0 + 0.048), zz1 = zend + dir * (0.10 * t1 * t1 + 0.048);
        var L = Math.hypot(y1 - y0, zz1 - zz0) * 1.05;
        var ang = Math.atan2(zz1 - zz0, y1 - y0);
        put(T, bags, 'iron', new T.BoxGeometry(0.030, L, 0.020), 0, (y0 + y1) / 2, (zz0 + zz1) / 2, ang, 0, 0);
      }
      // rivets
      for (var rv = 1; rv < 6; rv++) {
        var t = rv / 6;
        var y = keelY(zend) - 0.03 + (sheerY(zend) + h - keelY(zend)) * t;
        var zz = zend + dir * (0.10 * t * t + 0.060);
        put(T, bags, 'ironDark', new T.SphereGeometry(0.014, 7, 5), 0, y, zz, 0, 0, 0, 1, 1, 0.6);
      }
    }
    stemBand(ZB + 0.01, -1, 0.20);
    stemBand(ZS - 0.01, 1, 0.12);

    // clench nails / rivets along strake laps
    for (var sd = -1; sd <= 1; sd += 2) {
      for (var lp = 1; lp < STR; lp++) {
        var vv = lp / STR;
        for (var rn = 0; rn < 16; rn++) {
          var zz2 = ZS - 0.06 + (ZB - ZS + 0.12) * rn / 15;
          if (halfBeam(zz2) < 0.12) continue;
          var pp = hullPt(zz2, sd, vv, 0.012 + lp * 0.020 + 0.004);
          put(T, bags, 'ironDark', new T.SphereGeometry(0.011, 6, 4), pp[0], pp[1], pp[2], 0, 0, 0, 1, 1, 0.5);
        }
      }
    }

    // iron corner brackets on thwarts
    for (var tb = 0; tb < thwarts.length; tb++) {
      var tz2 = thwarts[tb];
      var tw2 = halfBeam(tz2) - 0.05;
      var ty2 = sheerY(tz2) - 0.15;
      for (var bs = -1; bs <= 1; bs += 2) {
        put(T, bags, 'iron', new T.BoxGeometry(0.030, 0.11, 0.16), bs * tw2, ty2 - 0.02, tz2);
        put(T, bags, 'iron', new T.BoxGeometry(0.12, 0.016, 0.16), bs * (tw2 - 0.05), ty2 - 0.024, tz2);
        put(T, bags, 'ironDark', new T.SphereGeometry(0.012, 6, 4), bs * tw2 + bs * 0.016, ty2 + 0.005, tz2);
      }
    }

    // forged iron oarlocks (thole pins with iron crutch) on both gunwales
    var oz = 0.02;
    for (var os = -1; os <= 1; os += 2) {
      var gp = hullPt(oz, os, 1, 0.030);
      put(T, bags, 'iron', new T.CylinderGeometry(0.016, 0.018, 0.12, 8), gp[0], gp[1] + 0.07, gp[2] - 0.055);
      put(T, bags, 'iron', new T.CylinderGeometry(0.016, 0.018, 0.12, 8), gp[0], gp[1] + 0.07, gp[2] + 0.055);
      put(T, bags, 'ironDark', new T.BoxGeometry(0.05, 0.022, 0.16), gp[0], gp[1] + 0.022, gp[2]);
      put(T, bags, 'iron', new T.TorusGeometry(0.040, 0.008, 6, 14, Math.PI), gp[0] + os * 0.0, gp[1] + 0.10, gp[2], 0, Math.PI / 2, Math.PI);
    }

    var M = materials(T);
    var hull = new T.Group();
    hull.name = 'glx_loch_boat_4k_363';
    var mo = meshFrom(T, mergeGeos(T, bags.o, true), M.boatOrganic, 'glx_loch_boat_4k_363_oak');
    var mm = meshFrom(T, mergeGeos(T, bags.m, true), M.boatMetal, 'glx_loch_boat_4k_363_iron');
    var draws = 0;
    if (mo) { hull.add(mo); freeze(mo); draws++; }
    if (mm) { hull.add(mm); freeze(mm); draws++; }
    hull.userData.__tb363 = 1;
    var oL = buildOar(T, -1), oR = buildOar(T, 1);
    draws += 2;
    hull.userData.draws = draws;
    S.drawsBoat = draws;
    S.boatBuilt++;
    BOAT = { hull: hull, oarL: oL, oarR: oR };
    return BOAT;
  }

  function boatPreview(T) {
    var B = buildBoatModel(T);
    var g = new T.Group();
    g.name = 'glx_loch_boat_4k_363_preview';
    g.add(B.hull.clone(true));
    // place oars as resting in the oarlocks, angled outboard
    var oL = B.oarL.clone(true), oR = B.oarR.clone(true);
    // left oar blade is at local -Z, right oar blade at +Z; yaw them to lie along the gunwales, blades toward the stern
    oL.position.set(-0.66, 0.52, 0.10); oL.rotation.set(0.04, Math.PI - 0.08, 0.0);
    oR.position.set(0.66, 0.52, 0.10); oR.rotation.set(0.04, 0.08, 0.0);
    g.add(oL); g.add(oR);
    g.userData.draws = 4;
    return g;
  }

  /* ===================== LIVE HOOKS ===================== */
  var hidden = [];      // {o, v}
  var ranges = [];      // {o, start, count}
  function hideObj(o) {
    if (!o || (o.userData && o.userData.__tb363)) return;
    for (var i = 0; i < hidden.length; i++) if (hidden[i].o === o) { if (o.visible) o.visible = false; return; }
    hidden.push({ o: o, v: o.visible });
    if (o.visible) { o.visible = false; S.hiddenOld++; }
  }
  function hideChildren(grp) {
    var ch = grp.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c || (c.userData && c.userData.__tb363)) continue;
      hideObj(c);
    }
  }
  function hideDraw(o) {
    if (!o || !o.geometry) return;
    for (var i = 0; i < ranges.length; i++) if (ranges[i].o === o) return;
    var g = o.geometry;
    ranges.push({ o: o, start: g.drawRange.start, count: g.drawRange.count });
    g.setDrawRange(0, 0);
  }
  function restoreAll() {
    for (var i = 0; i < hidden.length; i++) { hidden[i].o.visible = hidden[i].v; S.restored++; }
    hidden.length = 0;
    for (var j = 0; j < ranges.length; j++) ranges[j].o.geometry.setDrawRange(ranges[j].start, ranges[j].count);
    ranges.length = 0;
    for (var k = 0; k < mounted.length; k++) { var m = mounted[k]; if (m.parent) m.parent.remove(m); }
    mounted.length = 0;
    for (var b = 0; b < boatMounts.length; b++) { var bm = boatMounts[b]; if (bm.parent) bm.parent.remove(bm); }
    boatMounts.length = 0;
    for (var q = 0; q < upgradedBoats.length; q++) { if (upgradedBoats[q].g) upgradedBoats[q].g.userData.__tb363Boat = 0; }
    upgradedBoats.length = 0;
  }
  var mounted = [], boatMounts = [], upgradedBoats = [];

  function mountTarge(T, host, radius, axis, counterScale) {
    if (!host) return;
    var inst = host.userData && host.userData.__tb363Inst;
    if (!inst || inst.parent !== host) {
      inst = targeInstance(T, radius, axis);
      if (counterScale && host.scale && host.scale.x) inst.scale.setScalar(radius / host.scale.x);
      host.add(inst);
      host.userData.__tb363Inst = inst;
      mounted.push(inst);
    }
    inst.visible = true;
    hideChildren(host);
  }

  var gripR = null, gripL = null, vmScene = null;
  function findGrips() {
    if (gripR && gripR.parent && gripL && gripL.parent) return;
    var T = T3();
    // search via held legacy group parent chain is unreliable; scan known scenes cheaply through camera parents
    try {
      var sc = (typeof scene !== 'undefined') ? scene : WIN.scene;
      if (sc && sc.getObjectByName) {
        if (!gripR || !gripR.parent) gripR = sc.getObjectByName('vm333_gripR') || gripR;
        if (!gripL || !gripL.parent) gripL = sc.getObjectByName('vm333_gripL') || gripL;
      }
    } catch (_) {}
    if ((!gripR || !gripR.parent) && vmScene && vmScene.getObjectByName) {
      gripR = vmScene.getObjectByName('vm333_gripR') || gripR;
      gripL = vmScene.getObjectByName('vm333_gripL') || gripL;
    }
    if (gripR) S.gripFound = 1;
  }

  function scanGrip(T, grip) {
    if (!grip) return;
    var ch = grip.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c || !c.name) continue;
      if (c.name === 'fpProps_shield_targe') {
        if (c.visible) { mountTarge(T, c, 0.118, '+z'); S.fpTarge++; }
        else if (c.userData && c.userData.__tb363Inst) c.userData.__tb363Inst.visible = false;
      }
    }
  }

  function isTargeOffhand() {
    try { return typeof offhand !== 'undefined' && offhand && (offhand.id === 186 || (WIN.IT && offhand.id === WIN.IT.TARGE)); } catch (_) { return false; }
  }
  function scanOffhand(T) {
    var targe = isTargeOffhand();
    try {
      var cam = (typeof camera !== 'undefined') ? camera : WIN.camera;
      if (cam && cam.children) {
        for (var i = 0; i < cam.children.length; i++) {
          var og = cam.children[i];
          if (!og || !og.children) continue;
          for (var j = 0; j < og.children.length; j++) {
            var oi = og.children[j];
            if (!oi || !oi.children) continue;
            for (var k = 0; k < oi.children.length; k++) {
              var m = oi.children[k];
              if (m && m.userData && m.userData.shield) {
                if (targe) { mountTarge(T, m, 0.21, '+z'); S.offTarge++; }
                else unmountHost(m);
              }
            }
          }
        }
      }
    } catch (e) { ERR('off', e); }
    try {
      var wm = (typeof worldModel !== 'undefined') ? worldModel : WIN.worldModel;
      if (wm && wm.children) {
        for (var q = 0; q < wm.children.length; q++) {
          var o3 = wm.children[q];
          if (o3 && o3.userData && o3.userData.shield) {
            if (targe) { mountTarge(T, o3, 0.21, '+z', true); S.tpTarge++; }
            else unmountHost(o3);
          }
        }
      }
    } catch (e) { ERR('tp', e); }
  }
  function unmountHost(host) {
    var inst = host.userData && host.userData.__tb363Inst;
    if (inst) inst.visible = false;
  }

  function walkFind(root, out, depth) {
    if (!root || depth > 8) return;
    var ch = root.children;
    if (!ch) return;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c) continue;
      if (c.userData && c.userData.__tb363) continue;
      if (c.name === 'en336_targe' || c.name === 'targe') out.push(c);
      else walkFind(c, out, depth + 1);
    }
  }
  var foundBuf = [];
  function scanClansmen(T) {
    var list = null;
    try { if (typeof mobs !== 'undefined' && Array.isArray(mobs)) list = mobs; else if (Array.isArray(WIN.mobs)) list = WIN.mobs; } catch (_) {}
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (!m || m.kind !== 'clansman') continue;
      foundBuf.length = 0;
      if (m.g) walkFind(m.g, foundBuf, 0);
      if (m.__hd && m.__hd.m && m.__hd.m !== m.g) walkFind(m.__hd.m, foundBuf, 0);
      for (var j = 0; j < foundBuf.length; j++) {
        var tg = foundBuf[j];
        var rad = tg.name === 'targe' ? 0.27 : 0.35;
        mountTarge(T, tg, rad, '-x');
        S.clanTarge++;
      }
    }
  }

  function upgradeBoat(T, b) {
    if (!b || !b.g || b.motor) return false;
    var g = b.g;
    if (g.userData.__tb363Boat) {
      // keep old parts suppressed (tint or other code may not touch visibility, but be safe)
      var kids = g.children;
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (!c || (c.userData && c.userData.__tb363)) continue;
        var oars = g.userData.__tb363Oars;
        if (oars && (c === oars[0] || c === oars[1])) hideDraw(c); else hideObj(c);
      }
      return false;
    }
    var B = buildBoatModel(T);
    var oars0 = g.userData.oars || [];
    g.userData.__tb363Oars = [oars0[0], oars0[1]];
    var kids0 = g.children.slice();
    for (var k = 0; k < kids0.length; k++) {
      var ch = kids0[k];
      if (ch === oars0[0] || ch === oars0[1]) hideDraw(ch);
      else hideObj(ch);
    }
    var hull = B.hull.clone(true);
    g.add(hull);
    boatMounts.push(hull);
    // sculpted oars ride the original oar meshes so existing rowing rotation is preserved exactly
    for (var s = 0; s < 2; s++) {
      var om = oars0[s];
      if (!om) continue;
      var oar = (s === 0 ? B.oarL : B.oarR).clone(true);
      // old oar mesh is rotated x=0.25; cancel so the new oar sits level in boat space, blade outboard
      oar.rotation.set(-(om.rotation.x || 0), s === 0 ? 0 : Math.PI, 0);
      om.add(oar);
      boatMounts.push(oar);
    }
    g.userData.__tb363Boat = 1;
    upgradedBoats.push(b);
    S.boatsUpgraded++;
    return true;
  }
  function scanBoats(T) {
    var list = null;
    try { if (typeof boats !== 'undefined' && Array.isArray(boats)) list = boats; else if (Array.isArray(WIN.boats)) list = WIN.boats; } catch (_) {}
    if (!list) return;
    for (var i = 0; i < list.length; i++) { try { upgradeBoat(T, list[i]); } catch (e) { ERR('boat', e); } }
  }

  var active = true;
  function upgradeAll() {
    var T = T3();
    if (!T) return stats();
    if (isOff()) {
      if (active) { restoreAll(); active = false; }
      S.on = 0;
      return stats();
    }
    if (!active) {
      // re-enabled after runtime off: forget flags so boats remount
      active = true;
    }
    S.on = 1;
    try { findGrips(); scanGrip(T, gripR); scanGrip(T, gripL); } catch (e) { ERR('grip', e); }
    try { scanOffhand(T); } catch (e) { ERR('offhand', e); }
    try { scanClansmen(T); } catch (e) { ERR('clan', e); }
    try { scanBoats(T); } catch (e) { ERR('boats', e); }
    return stats();
  }

  function stats() {
    return {
      on: S.on, off: isOff(), err: S.err, targeDraws: S.drawsTarge, boatDraws: S.drawsBoat,
      fpTarge: S.fpTarge, offTarge: S.offTarge, tpTarge: S.tpTarge, clanTarge: S.clanTarge,
      boatsUpgraded: S.boatsUpgraded, hiddenOld: S.hiddenOld, restored: S.restored, texCount: S.texCount,
      polls: S.polls, mounted: mounted.length, boatMounts: boatMounts.length
    };
  }
  function buildPreview(kind) {
    var T = T3();
    if (!T) return null;
    if (kind === 'boat' || kind === 'lochboat' || kind === 'boatTop') return boatPreview(T);
    var g = buildTargeModel(T).clone(true);
    return g;
  }

  WIN.__targeBoat363 = { stats: stats, upgradeAll: upgradeAll, buildPreview: buildPreview, version: 363 };


  function installAddHook() {
    var T = T3();
    if (!T || !T.Object3D || !T.Object3D.prototype) return;
    var P = T.Object3D.prototype;
    if (P.add && P.add.__tb363) return;
    var orig = P.add;
    var wrapped = function (o) {
      var res = orig.apply(this, arguments);
      try {
        if (o && o.name === 'vm333_gripR') gripR = o;
        else if (o && o.name === 'vm333_gripL') gripL = o;
        else if (this && this.name === 'vm333_gripR') gripR = this;
        else if (this && this.name === 'vm333_gripL') gripL = this;
      } catch (_) {}
      return res;
    };
    wrapped.__tb363 = 1;
    // preserve earlier chained markers
    for (var k in orig) { try { wrapped[k] = orig[k]; } catch (_) {} }
    P.add = wrapped;
  }
  installAddHook();

  if (isOff()) { S.on = 0; }
  try {
    WIN.setInterval(function () { S.polls++; try { upgradeAll(); } catch (e) { ERR('poll', e); } }, 450);
  } catch (_) {}
  try { WIN.setTimeout(function () { try { upgradeAll(); } catch (e) { ERR('boot', e); } }, 300); } catch (_) {}
})(typeof window !== 'undefined' ? window : globalThis);
