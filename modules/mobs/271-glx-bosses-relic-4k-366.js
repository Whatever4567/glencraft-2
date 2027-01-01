
/* glx-bosses-relic-4k-366 : 4K Bosses & Juniper Moor Relic Pack (Modelz)
   - 4x Ancient Yew Elder Boss Treeman (yew_elder_boss)
   - 4x Black Skeleton Boss (black_skeleton_boss)
   - Juniper Moor Lucky Charm Relic (juniper_lucky_charm)
   Strictly additive. Built once at factory/spawn time. Zero per-frame work. */
(function () {
  'use strict';
  var W = window;
  if (W.__bossesRelic366Loaded) return;
  W.__bossesRelic366Loaded = true;
  var OFF = false;
  try {
    OFF = /[?&]noBossesRelic366=1/.test(location.search) || !!W.__noBossesRelic366 ||
      (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nobossesrelic366') === '1');
  } catch (e) { OFF = !!W.__noBossesRelic366; }
  if (OFF || typeof THREE === 'undefined') {
    W.__bossesRelic366 = { off: true, stats: function () { return { off: true }; } };
    return;
  }

  var STATS = { yew: 0, blackSkeleton: 0, charm: 0, upgraded: 0, restored: 0 };
  var TEX = null;

  /* ---------------- deterministic noise ---------------- */
  function h2(x, y, s) {
    var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s, oct) {
    var t = 0, amp = 0.5, f = 1;
    for (var i = 0; i < (oct || 4); i++) { t += amp * vnoise(x * f, y * f, s + i * 13); f *= 2.03; amp *= 0.5; }
    return t;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }

  /* ---------------- procedural textures (cached once, shared) ---------------- */
  function mkCanvas(n) { var c = document.createElement('canvas'); c.width = n; c.height = n; return c; }
  function texFrom(c, srgb) {
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 2;
    t.needsUpdate = true;
    return t;
  }
  function paint(n, fn) {
    var c = mkCanvas(n), ctx = c.getContext('2d');
    var img = ctx.createImageData(n, n), d = img.data;
    if (LATE) { LATE.push({ c: c, ctx: ctx, img: img, fn: fn, n: n }); return c; }
    var pre = PRE ? PRE.shift() : null;
    if (pre && pre.length === d.length) { d.set(pre); ctx.putImageData(img, 0, 0); return c; }
    PRE = null;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var col = fn(x / n, y / n, x, y);
      var i = (y * n + x) * 4;
      d[i] = clamp(col[0], 0, 255); d[i + 1] = clamp(col[1], 0, 255); d[i + 2] = clamp(col[2], 0, 255); d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
  function grey(c) {
    if (LATE) { var lo = mkCanvas(c.width); LATEG.push([c, lo]); return lo; }
    // bump from luminance of an albedo canvas
    var n = c.width, src = c.getContext('2d').getImageData(0, 0, n, n).data;
    var o = mkCanvas(n), ctx = o.getContext('2d'), img = ctx.createImageData(n, n), d = img.data;
    for (var i = 0; i < n * n; i++) {
      var l = src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = l; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return o;
  }

  /* Yew atlas 1024: left half bark, right-top moss, right-bottom heartwood glow swatch + rune band */
  function yewTextures() {
    var N = 1024;
    var alb = paint(N, function (u, v) {
      if (u < 0.5) {
        var x = u * 2, y = v;
        // vertical fibrous ridges of ancient yew
        var ridge = fbm(x * 26, y * 2.2, 3, 4);
        var fine = fbm(x * 90, y * 9, 7, 3);
        var crack = Math.abs(fbm(x * 14, y * 3.0, 11, 3) - 0.5);
        var knot = fbm(x * 6, y * 6, 19, 3);
        var t = 0.42 + ridge * 0.55 + fine * 0.22;
        if (crack < 0.035) t *= 0.45;
        if (knot > 0.66) t *= 0.7 + (knot - 0.66) * 1.2;
        var r = 92 * t + 18, g = 52 * t + 10, b = 34 * t + 8;
        // reddish yew heart streaks
        var red = fbm(x * 8, y * 1.5, 23, 2);
        if (red > 0.58) { r += 26 * (red - 0.58) * 3; }
        // lichen flecks
        var li = fbm(x * 40, y * 40, 31, 2);
        if (li > 0.72) { var k = (li - 0.72) * 3; r = mix(r, 150, k); g = mix(g, 156, k); b = mix(b, 120, k); }
        return [r, g, b];
      }
      if (v < 0.5) {
        var mx = (u - 0.5) * 2, my = v * 2;
        var m = fbm(mx * 18, my * 18, 41, 4);
        var m2 = fbm(mx * 60, my * 60, 43, 2);
        var tt = 0.55 + m * 0.7 + m2 * 0.25;
        return [46 * tt + 10, 92 * tt + 14, 30 * tt + 8];
      }
      // heartwood: dark with amber/emerald rune glow baked into albedo too
      var hx = (u - 0.5) * 2, hy = (v - 0.5) * 2;
      var glow = runeField(hx, hy);
      return [40 + glow * 215, 18 + glow * 150, 8 + glow * 40];
    });
    var emi = paint(N, function (u, v) {
      if (u < 0.5) {
        var x = u * 2, y = v;
        var crack = Math.abs(fbm(x * 14, y * 3.0, 11, 3) - 0.5);
        var vein = Math.abs(fbm(x * 5, y * 1.6, 53, 3) - 0.5);
        var e = 0;
        if (crack < 0.03) e = (0.03 - crack) / 0.03 * 0.55;
        if (vein < 0.018) e = Math.max(e, (0.018 - vein) / 0.018 * 0.9);
        var emerald = fbm(x * 3, y * 3, 59, 2) > 0.55;
        return emerald ? [e * 60, e * 230, e * 110] : [e * 255, e * 150, e * 30];
      }
      if (v < 0.5) return [0, 0, 0];
      var hx = (u - 0.5) * 2, hy = (v - 0.5) * 2;
      var glow = runeField(hx, hy);
      var emerald = fbm(hx * 3, hy * 3, 61, 2) > 0.5;
      return emerald ? [glow * 70, glow * 255, glow * 130] : [glow * 255, glow * 160, glow * 40];
    });
    return { map: texFrom(alb, true), bump: texFrom(grey(alb), false), emissive: texFrom(emi, true) };
  }
  function runeField(x, y) {
    // carved angular rune strokes
    var best = 1;
    for (var i = 0; i < 7; i++) {
      var cx = 0.08 + i * 0.135, cy = 0.5 + Math.sin(i * 2.1) * 0.18;
      var dx = Math.abs(x - cx), dy = Math.abs(y - cy);
      var stroke = Math.min(Math.abs(dx - 0.0) + (dy > 0.16 ? 1 : 0), Math.abs(dy - (x - cx) * 1.3) + (dx > 0.05 ? 1 : 0), Math.abs(dy + 0.1) + (dx > 0.045 ? 1 : 0));
      if (stroke < best) best = stroke;
    }
    var g = clamp(1 - best / 0.02, 0, 1);
    var halo = clamp(1 - best / 0.07, 0, 1) * 0.35;
    return clamp(g + halo, 0, 1);
  }

  /* Skeleton atlas 1024: left blackened bone, right-top pitted dark iron, right-bottom tartan; glow swatch in iron corner */
  function skelTextures() {
    var N = 1024;
    var alb = paint(N, function (u, v) {
      if (u < 0.5) {
        var x = u * 2, y = v;
        var grain = fbm(x * 30, y * 6, 5, 4);
        var pit = fbm(x * 50, y * 50, 9, 2);
        var t = 0.5 + grain * 0.45;
        var r = 70 * t + 14, g = 66 * t + 13, b = 62 * t + 14;
        if (pit > 0.7) { r *= 0.55; g *= 0.55; b *= 0.55; }
        var char = fbm(x * 7, y * 7, 15, 3);
        if (char > 0.6) { var k = (char - 0.6) * 2.2; r = mix(r, 22, k); g = mix(g, 20, k); b = mix(b, 22, k); }
        // faint old ivory where char rubbed off
        var iv = fbm(x * 12, y * 3, 17, 2);
        if (iv > 0.68) { r = mix(r, 120, 0.35); g = mix(g, 112, 0.35); b = mix(b, 96, 0.35); }
        return [r, g, b];
      }
      if (v < 0.5) {
        var ix = (u - 0.5) * 2, iy = v * 2;
        if (ix > 0.86 && iy < 0.14) return [255, 40, 24]; // crimson glow swatch
        var p = fbm(ix * 40, iy * 40, 21, 3);
        var peen = fbm(ix * 9, iy * 9, 27, 2);
        var t = 0.42 + p * 0.35 + peen * 0.3;
        var r = 52 * t + 8, g = 52 * t + 8, b = 60 * t + 12;
        var pit = fbm(ix * 70, iy * 70, 29, 2);
        if (pit > 0.74) { r *= 0.5; g *= 0.45; b *= 0.45; }
        var rust = fbm(ix * 16, iy * 16, 33, 3);
        if (rust > 0.66) { var k = (rust - 0.66) * 2; r = mix(r, 92, k); g = mix(g, 40, k); b = mix(b, 26, k); }
        return [r, g, b];
      }
      // dark tartan: near-black ground, deep green and muted red sett lines
      var tx = (u - 0.5) * 2, ty = (v - 0.5) * 2;
      var weave = ((Math.floor(tx * 180) + Math.floor(ty * 180)) & 1) ? 1.08 : 0.92;
      var r = 26, g = 28, b = 30;
      function band(c, w) { var f = c - Math.floor(c); return f < w; }
      if (band(tx * 3, 0.34) || band(ty * 3, 0.34)) { r = 18; g = 44; b = 30; }
      if (band(tx * 3 + 0.5, 0.06) || band(ty * 3 + 0.5, 0.06)) { r = 92; g = 22; b = 24; }
      if (band(tx * 12, 0.08) || band(ty * 12, 0.08)) { r = mix(r, 70, 0.35); g = mix(g, 66, 0.35); b = mix(b, 40, 0.35); }
      var wear = fbm(tx * 10, ty * 10, 37, 3);
      var k2 = 0.75 + wear * 0.4;
      return [r * weave * k2, g * weave * k2, b * weave * k2];
    });
    var emi = paint(N, function (u, v) {
      if (u >= 0.5 && v < 0.5) {
        var ix = (u - 0.5) * 2, iy = v * 2;
        if (ix > 0.86 && iy < 0.14) return [255, 36, 20];
        var pit = fbm(ix * 70, iy * 70, 29, 2);
        return pit > 0.8 ? [40, 6, 3] : [0, 0, 0];
      }
      if (u < 0.5) {
        var crack = Math.abs(fbm(u * 2 * 20, v * 20, 39, 2) - 0.5);
        return crack < 0.012 ? [70, 10, 6] : [0, 0, 0];
      }
      return [0, 0, 0];
    });
    return { map: texFrom(alb, true), bump: texFrom(grey(alb), false), emissive: texFrom(emi, true) };
  }

  /* Charm atlas 512: quarters = weathered gold, tarnished silver, carved juniper, greenstone; glow dot */
  function charmTextures() {
    var N = 512;
    var alb = paint(N, function (u, v) {
      var qx = u < 0.5 ? 0 : 1, qy = v < 0.5 ? 0 : 1;
      var x = (u % 0.5) * 2, y = (v % 0.5) * 2;
      if (qx === 0 && qy === 0) { // weathered gold, peened
        var h = fbm(x * 22, y * 22, 3, 3), h2n = fbm(x * 70, y * 70, 5, 2);
        var t = 0.72 + h * 0.35 + h2n * 0.12;
        var r = 196 * t, g = 150 * t, b = 62 * t;
        var tarn = fbm(x * 8, y * 8, 7, 3);
        if (tarn > 0.62) { var k = (tarn - 0.62) * 1.8; r = mix(r, 110, k); g = mix(g, 84, k); b = mix(b, 40, k); }
        return [r, g, b];
      }
      if (qx === 1 && qy === 0) { // tarnished silver
        var s = fbm(x * 26, y * 26, 11, 3);
        var t = 0.7 + s * 0.3;
        var r = 176 * t, g = 180 * t, b = 186 * t;
        var tar = fbm(x * 7, y * 7, 13, 3);
        if (tar > 0.58) { var k = (tar - 0.58) * 1.6; r = mix(r, 70, k); g = mix(g, 74, k); b = mix(b, 72, k); }
        return [r, g, b];
      }
      if (qx === 0 && qy === 1) { // carved juniper wood
        var ring = Math.sin((y * 9 + fbm(x * 4, y * 4, 17, 2) * 3) * Math.PI * 2) * 0.5 + 0.5;
        var fib = fbm(x * 6, y * 40, 19, 3);
        var t = 0.6 + ring * 0.25 + fib * 0.25;
        return [128 * t, 82 * t, 48 * t];
      }
      // dark Highland greenstone
      if (x > 0.9 && y > 0.9) return [60, 255, 140]; // emerald glow swatch
      var gs = fbm(x * 12, y * 12, 23, 4);
      var vein = Math.abs(fbm(x * 6, y * 6, 25, 3) - 0.5);
      var t = 0.55 + gs * 0.5;
      var r = 22 * t, g = 78 * t, b = 52 * t;
      if (vein < 0.04) { r += 30; g += 50; b += 34; }
      return [r, g, b];
    });
    var emi = paint(N, function (u, v) {
      var x = (u % 0.5) * 2, y = (v % 0.5) * 2;
      if (u >= 0.5 && v >= 0.5 && x > 0.9 && y > 0.9) return [40, 255, 130];
      return [0, 0, 0];
    });
    return { map: texFrom(alb, true), bump: texFrom(grey(alb), false), emissive: texFrom(emi, true) };
  }

  /* The atlas pixels are painted ahead of time off the main thread with these same painter
     functions, so the first boss spawn does not freeze the game. Identical texels either way.
     If a boss spawns before the worker is done, the textures exist straight away and are filled
     in when the worker delivers; the shared materials stay hidden until then. */
  var PRE = null, LATE = null, LATEG = [], BAKE = null;
  try {
    if (W.__glxAtlasBake) BAKE = W.__glxAtlasBake.create({
      id: 'atlas271', count: 6, eager: true,
      fns: [h2, vnoise, fbm, clamp, mix, yewTextures, runeField, skelTextures, charmTextures],
      paint: function () { throw 'sync'; },
      call: "var OUT = [];\nfunction mkCanvas(n){ return { n: n }; }\n" +
        "function texFrom(c){ return c; }\nfunction grey(c){ return c; }\n" +
        "function paint(n, fn){ var d = new Uint8ClampedArray(n * n * 4);\n" +
        "for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var col = fn(x / n, y / n, x, y); var i = (y * n + x) * 4;" +
        "d[i] = clamp(col[0], 0, 255); d[i + 1] = clamp(col[1], 0, 255); d[i + 2] = clamp(col[2], 0, 255); d[i + 3] = 255; }\n" +
        "OUT.push(d); return { n: n }; }\nyewTextures(); skelTextures(); charmTextures();\nreturn OUT;"
    });
  } catch (e) { BAKE = null; }
  var pending271 = null;
  function fill271(out) {
    var L = pending271, G = LATEG; pending271 = null; LATEG = [];
    for (var k = 0; k < L.length; k++) {
      var o = L[k], d = o.img.data, n = o.n;
      if (out && out[k] && out[k].length === d.length) d.set(out[k]);
      else for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var col = o.fn(x / n, y / n, x, y);
        var i = (y * n + x) * 4;
        d[i] = clamp(col[0], 0, 255); d[i + 1] = clamp(col[1], 0, 255); d[i + 2] = clamp(col[2], 0, 255); d[i + 3] = 255;
      }
      o.ctx.putImageData(o.img, 0, 0);
    }
    for (var g = 0; g < G.length; g++) {
      var c = G[g][0], nn = c.width, src = c.getContext('2d').getImageData(0, 0, nn, nn).data;
      var ctx = G[g][1].getContext('2d'), img = ctx.createImageData(nn, nn), dd = img.data;
      for (var q = 0; q < nn * nn; q++) {
        var l = src[q * 4] * 0.3 + src[q * 4 + 1] * 0.59 + src[q * 4 + 2] * 0.11;
        dd[q * 4] = dd[q * 4 + 1] = dd[q * 4 + 2] = l; dd[q * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
    for (var key in TEX) { var t = TEX[key]; t.map.needsUpdate = true; t.bump.needsUpdate = true; t.emissive.needsUpdate = true; }
  }

  function textures() {
    if (TEX) return TEX;
    var pre = null;
    if (BAKE) {
      pre = BAKE.custom(fill271);
      if (pre === undefined) LATE = [];
      else if (pre && pre.length === 6) PRE = pre.slice();
    }
    TEX = { yew: yewTextures(), skel: skelTextures(), charm: charmTextures() };
    if (LATE) pending271 = LATE;
    LATE = null; PRE = null;
    return TEX;
  }

  /* ---------------- geometry helpers ---------------- */
  var UP = new THREE.Vector3(0, 1, 0);
  function mat(kind, opts) {
    var T = textures()[kind];
    var o = {
      map: T.map, bumpMap: T.bump, bumpScale: opts && opts.bump !== undefined ? opts.bump : 0.035,
      emissive: 0xffffff, emissiveMap: T.emissive, emissiveIntensity: opts && opts.ei !== undefined ? opts.ei : 1.0,
      shininess: opts && opts.shininess !== undefined ? opts.shininess : 14,
      specular: new THREE.Color(opts && opts.spec !== undefined ? opts.spec : 0x222222),
      vertexColors: true
    };
    if (opts && opts.side) o.side = opts.side;
    var m = new THREE.MeshPhongMaterial(o);
    return BAKE && pending271 ? BAKE.hold(m) : m;
  }

  // region UV remap: geometry uv (0..1) -> atlas quadrant/rect
  function remapUV(geo, u0, v0, su, sv) {
    var uv = geo.attributes.uv;
    if (!uv) return geo;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * su, v0 + uv.getY(i) * sv);
    return geo;
  }
  function flatUV(geo, u, v) {
    var uv = geo.attributes.uv;
    if (!uv) return geo;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, u, v);
    return geo;
  }
  function tint(geo, r, g, b) {
    var n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return geo;
  }
  function displace(geo, amp, freq, seed, axis) {
    var p = geo.attributes.position, nrm = geo.attributes.normal;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      var d = (fbm(x * freq + 5, y * freq + z * freq * 0.7 + 5, seed, 3) - 0.5) * 2 * amp;
      if (nrm) { p.setXYZ(i, x + nrm.getX(i) * d, y + nrm.getY(i) * d * (axis === 'y' ? 0.3 : 1), z + nrm.getZ(i) * d); }
    }
    geo.computeVertexNormals();
    return geo;
  }

  // collector: parts in a pivot's local space
  function Bag() { this.list = []; }
  Bag.prototype.add = function (geo, opt) {
    opt = opt || {};
    var m = new THREE.Matrix4();
    var q = new THREE.Quaternion();
    if (opt.quat) q.copy(opt.quat);
    else if (opt.rot) q.setFromEuler(new THREE.Euler(opt.rot[0] || 0, opt.rot[1] || 0, opt.rot[2] || 0));
    var p = opt.pos ? new THREE.Vector3(opt.pos[0], opt.pos[1], opt.pos[2]) : new THREE.Vector3();
    var s = opt.scale ? new THREE.Vector3(opt.scale[0], opt.scale[1], opt.scale[2]) : new THREE.Vector3(1, 1, 1);
    m.compose(p, q, s);
    if (geo.index) geo = geo.toNonIndexed();
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv) {
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    }
    var c = opt.color || [1, 1, 1];
    tint(geo, c[0], c[1], c[2]);
    if (opt.uvRect) remapUV(geo, opt.uvRect[0], opt.uvRect[1], opt.uvRect[2], opt.uvRect[3]);
    if (opt.uvFlat) flatUV(geo, opt.uvFlat[0], opt.uvFlat[1]);
    geo.applyMatrix4(m);
    this.list.push(geo);
    return this;
  };
  // limb from a to b
  Bag.prototype.limb = function (a, b, r0, r1, opt, seg) {
    var A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]);
    var dir = new THREE.Vector3().subVectors(B, A), len = dir.length();
    var geo = new THREE.CylinderGeometry(r1, r0, len, seg || 10, opt && opt.hs || 2, false);
    var q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    var mid = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
    var o = Object.assign({}, opt || {});
    o.pos = [mid.x, mid.y, mid.z]; o.quat = q; o.rot = null;
    if (opt && opt.gnarl) { displace(geo, opt.gnarl, opt.gf || 2.2, opt.seed || 3); }
    return this.add(geo, o);
  };
  Bag.prototype.ball = function (p, r, opt, ws, hs) {
    var geo = new THREE.SphereGeometry(r, ws || 12, hs || 9);
    if (opt && opt.gnarl) displace(geo, opt.gnarl, opt.gf || 2.5, opt.seed || 5);
    var o = Object.assign({}, opt || {}); o.pos = p;
    return this.add(geo, o);
  };
  Bag.prototype.merge = function () {
    var L = this.list, total = 0, i, j;
    for (i = 0; i < L.length; i++) total += L[i].attributes.position.count;
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), col = new Float32Array(total * 3);
    var o = 0;
    for (i = 0; i < L.length; i++) {
      var g = L[i], n = g.attributes.position.count;
      pos.set(g.attributes.position.array.subarray(0, n * 3), o * 3);
      nor.set(g.attributes.normal.array.subarray(0, n * 3), o * 3);
      uv.set(g.attributes.uv.array.subarray(0, n * 2), o * 2);
      col.set(g.attributes.color.array.subarray(0, n * 3), o * 3);
      o += n;
      g.dispose();
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.list = [];
    return out;
  };

  function pivot(name, parent, pos) {
    var g = new THREE.Group();
    g.name = name;
    if (pos) g.position.set(pos[0], pos[1], pos[2]);
    g.userData.__br366 = true;
    if (parent) parent.add(g);
    return g;
  }
  function attach(bag, material, parent, name) {
    var mesh = new THREE.Mesh(bag.merge(), material);
    mesh.name = name;
    mesh.userData.__br366 = true;
    mesh.castShadow = false; mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  // atlas rects
  var BARK = [0.0, 0.0, 0.5, 1.0];
  var MOSS = [0.5, 0.5, 0.5, 0.5];
  var HEART = [0.5, 0.0, 0.5, 0.5];
  var BONE = [0.0, 0.0, 0.5, 1.0];
  var IRON = [0.5, 0.5, 0.42, 0.5];
  var TARTAN = [0.5, 0.0, 0.5, 0.5];
  var CRIMSON = [0.965, 0.965];
  var GOLD = [0.0, 0.5, 0.5, 0.5];
  var SILVER = [0.5, 0.5, 0.5, 0.5];
  var JUNIPER = [0.0, 0.0, 0.5, 0.5];
  var GREENSTONE = [0.5, 0.0, 0.44, 0.44];
  var EMERALD = [0.985, 0.015];
  var YEW_GLOW = [0.75, 0.25];

  /* ================================================================
     4x ANCIENT YEW ELDER BOSS TREEMAN  (~7.8 units to antler tips)
     ================================================================ */
  var YEW_MAT = null, SKEL_MAT = null, CHARM_MAT = null;
  function buildYewElderBoss() {
    if (!YEW_MAT) YEW_MAT = mat('yew', { bump: 0.05, shininess: 8, spec: 0x1a1410, ei: 1.0 });
    var root = new THREE.Group();
    root.name = 'yew_elder_boss';
    root.userData.bossType = 'yew';
    root.userData.isBoss = true;
    root.userData.__br366 = true;
    root.userData.kind366 = 'yew_elder_boss';

    var HIP = 2.75;
    var legL = pivot('boss_legL', root, [-0.72, HIP, 0]);
    var legR = pivot('boss_legR', root, [0.72, HIP, 0]);
    var body = pivot('boss_body', root, [0, HIP, 0]);
    var head = pivot('boss_head', body, [0, 2.95, 0.12]);
    var armL = pivot('boss_armL', body, [-1.42, 2.55, 0.05]);
    var armR = pivot('boss_armR', body, [1.42, 2.55, 0.05]);
    var handL = pivot('boss_handL', armL, [-0.42, -2.75, 0.62]);
    var handR = pivot('boss_handR', armR, [0.42, -2.75, 0.62]);

    var barkC = [1, 1, 1], darkBark = [0.78, 0.74, 0.72], mossC = [1, 1, 1];

    // ---- legs: knotted buttress roots ----
    [-1, 1].forEach(function (s) {
      var bag = new Bag();
      var lp = s < 0 ? legL : legR;
      // thigh root
      bag.limb([0, 0.25, 0], [s * 0.08, -1.55, 0.02], 0.5, 0.42, { uvRect: BARK, gnarl: 0.07, seed: 4 + s, color: barkC }, 12);
      // shin
      bag.limb([s * 0.08, -1.5, 0.02], [s * 0.12, -2.45, 0.08], 0.42, 0.5, { uvRect: BARK, gnarl: 0.06, seed: 8 + s }, 12);
      // knee knot
      bag.ball([s * 0.1, -1.5, 0.22], 0.36, { uvRect: BARK, gnarl: 0.06, seed: 12, scale: [1, 0.9, 0.8] });
      // buttress roots flaring to the ground
      var toes = [
        [[s * 0.12, -2.3, 0.1], [s * 0.55, -2.72, 0.95], 0.34, 0.1],
        [[s * 0.12, -2.3, 0.1], [s * 0.95, -2.72, 0.25], 0.32, 0.09],
        [[s * 0.12, -2.3, 0.1], [s * 0.62, -2.72, -0.75], 0.32, 0.09],
        [[s * 0.12, -2.3, 0.1], [-s * 0.25, -2.72, 0.7], 0.26, 0.08],
        [[s * 0.1, -2.2, 0.0], [s * 0.2, -2.72, -0.95], 0.26, 0.08]
      ];
      toes.forEach(function (t, i) { bag.limb(t[0], t[1], t[2], t[3], { uvRect: BARK, gnarl: 0.035, seed: 20 + i }, 8); });
      // ankle burl
      bag.ball([s * 0.12, -2.35, 0.05], 0.52, { uvRect: BARK, gnarl: 0.07, seed: 30, scale: [1.1, 0.7, 1.05] });
      // moss on the outer buttress
      bag.ball([s * 0.5, -2.5, 0.42], 0.26, { uvRect: MOSS, scale: [1.3, 0.35, 1.1], gnarl: 0.03 });
      attach(bag, YEW_MAT, lp, s < 0 ? 'yew_legL_mesh' : 'yew_legR_mesh');
    });

    // ---- body: towering gnarled torso ----
    (function () {
      var bag = new Bag();
      var prof = [
        [0.0, -0.55], [0.95, -0.5], [1.18, -0.2], [1.05, 0.35], [0.9, 0.95], [0.86, 1.5],
        [0.98, 2.05], [1.2, 2.45], [1.32, 2.7], [1.1, 2.95], [0.62, 3.08], [0.0, 3.12]
      ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
      var torso = new THREE.LatheGeometry(prof, 22, 0, Math.PI * 2);
      displace(torso, 0.075, 1.6, 2);
      // slight forward hunch
      var tp = torso.attributes.position;
      for (var i = 0; i < tp.count; i++) { var y = tp.getY(i); if (y > 1.2) tp.setZ(i, tp.getZ(i) + (y - 1.2) * 0.12); }
      torso.computeVertexNormals();
      bag.add(torso, { uvRect: BARK, scale: [1, 1, 0.82] });
      // root skirt where legs meet trunk
      for (var k = 0; k < 7; k++) {
        var a = k / 7 * Math.PI * 2 + 0.3;
        bag.limb([Math.cos(a) * 0.7, 0.1, Math.sin(a) * 0.55], [Math.cos(a) * 1.25, -0.62, Math.sin(a) * 0.95], 0.3, 0.16, { uvRect: BARK, gnarl: 0.04, seed: 40 + k }, 8);
      }
      // mossy craggy shoulders
      [-1, 1].forEach(function (s) {
        bag.ball([s * 1.38, 2.62, 0.02], 0.72, { uvRect: BARK, gnarl: 0.09, seed: 50 + s, scale: [1.15, 0.8, 0.95] });
        bag.ball([s * 1.42, 2.95, 0.0], 0.62, { uvRect: MOSS, gnarl: 0.06, seed: 55 + s, scale: [1.2, 0.42, 1.0] });
        bag.ball([s * 1.05, 3.02, -0.25], 0.42, { uvRect: MOSS, gnarl: 0.05, seed: 57, scale: [1.1, 0.4, 1.0] });
        // shoulder branch stubs
        bag.limb([s * 1.6, 2.9, -0.1], [s * 2.05, 3.55, -0.25], 0.16, 0.05, { uvRect: BARK, gnarl: 0.02 }, 7);
      });
      // moss drape on chest side
      bag.ball([-0.55, 2.2, 0.62], 0.4, { uvRect: MOSS, scale: [1.0, 1.3, 0.3], gnarl: 0.04 });
      // heartwood fissures: glowing seams set into the front of the trunk
      var seams = [
        [[0.0, 0.55, 0.74], [0.12, 1.35, 0.72], 0.055],
        [[0.12, 1.35, 0.72], [-0.08, 2.1, 0.76], 0.05],
        [[-0.08, 2.1, 0.76], [0.05, 2.55, 0.8], 0.045],
        [[0.12, 1.35, 0.72], [0.5, 1.7, 0.66], 0.035],
        [[-0.08, 2.1, 0.76], [-0.48, 2.35, 0.66], 0.035]
      ];
      seams.forEach(function (sm) { bag.limb(sm[0], sm[1], sm[2], sm[2] * 0.7, { uvRect: HEART, uvFlat: YEW_GLOW, color: [1.0, 0.85, 0.6] }, 6); });
      // heartwood hollow knot glowing in the chest
      bag.ball([0.02, 1.45, 0.7], 0.26, { uvRect: HEART, scale: [1, 1.25, 0.35], color: [0.9, 0.8, 0.7] });
      bag.ball([0.02, 1.45, 0.76], 0.15, { uvFlat: YEW_GLOW, scale: [1, 1.3, 0.3], color: [1, 0.9, 0.7] });
      attach(bag, YEW_MAT, body, 'yew_body_mesh');
    })();

    // ---- head: carved face + jagged yew-branch antler crown ----
    (function () {
      var bag = new Bag();
      // gaunt angular skull: narrow, tapered toward a sharp chin, flattened front planes
      var skull = new THREE.SphereGeometry(0.74, 7, 6);
      var kp = skull.attributes.position;
      for (var i = 0; i < kp.count; i++) {
        var x = kp.getX(i), y = kp.getY(i), z = kp.getZ(i);
        var yn = y / 0.74; // -1 chin .. 1 crown
        var taper = yn < 0 ? 1 + yn * 0.42 : 1 - yn * 0.08; // narrow jaw
        var nx = x * taper * 0.86, nz = z * (z > 0 ? 0.8 : 0.95);
        // flatten the front into planes
        if (nz > 0.3) nz = 0.3 + (nz - 0.3) * 0.55;
        kp.setXYZ(i, nx, y * 1.2, nz);
      }
      skull.computeVertexNormals();
      bag.add(skull, { uvRect: BARK, pos: [0, 0.62, -0.02] });
      // heavy jutting brow ridges: angry downward V toward the nose
      [-1, 1].forEach(function (s) {
        bag.add(new THREE.BoxGeometry(0.56, 0.22, 0.36), { uvRect: BARK, pos: [s * 0.27, 0.93, 0.54], rot: [0.2, 0, -s * 0.5], color: [0.92, 0.9, 0.88] });
        // craggy brow lumps
        bag.add(new THREE.TetrahedronGeometry(0.17, 0), { uvRect: BARK, pos: [s * 0.5, 1.02, 0.52], rot: [0.4, s * 0.6, 0.3] });
        bag.add(new THREE.TetrahedronGeometry(0.12, 0), { uvRect: BARK, pos: [s * 0.2, 0.86, 0.62], rot: [0.2, 0.3, s] });
      });
      // deep sunken eye hollows under the ridge, glowing eyes peering out
      [-1, 1].forEach(function (s) {
        bag.add(new THREE.SphereGeometry(0.19, 8, 6), { uvRect: BARK, pos: [s * 0.29, 0.66, 0.4], scale: [1.15, 0.8, 0.45], color: [0.1, 0.08, 0.07] });
        bag.add(new THREE.OctahedronGeometry(0.1, 0), { uvFlat: YEW_GLOW, pos: [s * 0.29, 0.64, 0.53], scale: [1.45, 0.7, 0.55], rot: [0, 0, s * 0.35], color: s < 0 ? [1, 0.78, 0.4] : [0.55, 1, 0.62] });
      });
      // hollowed sharp cheekbone ridges
      [-1, 1].forEach(function (s) {
        bag.add(new THREE.BoxGeometry(0.16, 0.5, 0.2), { uvRect: BARK, pos: [s * 0.5, 0.42, 0.36], rot: [0, s * 0.35, s * 0.28] });
        bag.add(new THREE.TetrahedronGeometry(0.15, 0), { uvRect: BARK, pos: [s * 0.52, 0.56, 0.46], rot: [0.3, s, 0.5] });
        // sunken cheek hollow (dark)
        bag.add(new THREE.SphereGeometry(0.15, 6, 5), { uvRect: BARK, pos: [s * 0.34, 0.3, 0.36], scale: [0.8, 1.2, 0.3], color: [0.3, 0.27, 0.25] });
      });
      // narrow angular snout / nose ridge
      bag.add(new THREE.CylinderGeometry(0.05, 0.15, 0.5, 4, 1), { uvRect: BARK, pos: [0, 0.52, 0.5], rot: [0.28, Math.PI / 4, 0], scale: [1, 1, 0.8] });
      bag.add(new THREE.TetrahedronGeometry(0.12, 0), { uvRect: BARK, pos: [0, 0.3, 0.58], rot: [Math.PI, Math.PI / 4, 0] });
      // recessed glowing heartwood maw
      bag.add(new THREE.BoxGeometry(0.56, 0.34, 0.08), { uvRect: BARK, pos: [0, 0.1, 0.42], color: [0.08, 0.06, 0.05] });
      bag.add(new THREE.OctahedronGeometry(0.16, 0), { uvFlat: YEW_GLOW, pos: [-0.07, 0.1, 0.46], scale: [1.3, 0.8, 0.3], color: [1, 0.72, 0.38] });
      bag.add(new THREE.OctahedronGeometry(0.13, 0), { uvFlat: YEW_GLOW, pos: [0.12, 0.1, 0.46], scale: [1.1, 0.8, 0.3], color: [0.5, 1, 0.6] });
      // jagged split-wood lower jaw
      bag.add(new THREE.CylinderGeometry(0.4, 0.22, 0.34, 6, 1), { uvRect: BARK, pos: [0, -0.12, 0.12], scale: [1, 1, 0.85] });
      [-1, 1].forEach(function (s) {
        bag.add(new THREE.BoxGeometry(0.14, 0.34, 0.3), { uvRect: BARK, pos: [s * 0.3, -0.02, 0.3], rot: [0.1, 0, s * 0.2] });
        // split crack down the jaw
        bag.add(new THREE.BoxGeometry(0.035, 0.3, 0.04), { uvFlat: YEW_GLOW, pos: [s * 0.12, -0.14, 0.4], rot: [0, 0, s * 0.15], color: [1, 0.7, 0.4] });
      });
      // sharp splintered bark fangs: upper row pointing down, lower row pointing up
      for (var f = -2; f <= 2; f++) {
        var fx = f * 0.105;
        var ul = 0.2 + (Math.abs(f) === 1 ? 0.08 : 0) - (f === 0 ? 0.04 : 0);
        bag.add(new THREE.ConeGeometry(0.05, ul + 0.06, 4), { uvRect: BARK, pos: [fx, 0.25 - (ul + 0.06) / 2, 0.5], rot: [Math.PI, Math.PI / 4, f * 0.06], color: [1.15, 1.1, 1.0] });
        var ll = 0.17 + (Math.abs(f) === 2 ? 0.06 : 0);
        bag.add(new THREE.ConeGeometry(0.048, ll + 0.05, 4), { uvRect: BARK, pos: [fx + 0.05, -0.02 + (ll + 0.05) / 2, 0.51], rot: [0, Math.PI / 4, -f * 0.06], color: [1.15, 1.1, 1.0] });
      }
      // long side fangs
      [-1, 1].forEach(function (s) {
        bag.add(new THREE.ConeGeometry(0.055, 0.32, 4), { uvRect: BARK, pos: [s * 0.27, 0.08, 0.52], rot: [Math.PI, Math.PI / 4, s * 0.1], color: [1.15, 1.1, 1.0] });
      });
      // gnarled hanging beard-roots beneath the chin
      for (var b = -2; b <= 2; b++) {
        var bx = b * 0.11;
        bag.limb([bx, -0.26, 0.26 - Math.abs(b) * 0.03], [bx * 1.3 + 0.03, -0.62 - (2 - Math.abs(b)) * 0.1, 0.34], 0.06, 0.035, { uvRect: BARK, gnarl: 0.012 }, 5);
        bag.limb([bx * 1.3 + 0.03, -0.62 - (2 - Math.abs(b)) * 0.1, 0.34], [bx * 1.5 - 0.04, -0.95 - (2 - Math.abs(b)) * 0.14, 0.28], 0.035, 0.01, { uvRect: BARK, gnarl: 0.008 }, 5);
      }
      // moss cap
      bag.ball([0, 1.28, -0.1], 0.6, { uvRect: MOSS, scale: [1.15, 0.35, 1.0], gnarl: 0.04 });
      // antler crown: main beams with tines
      [-1, 1].forEach(function (s) {
        var base = [s * 0.38, 1.2, -0.05];
        var mid = [s * 0.78, 1.95, -0.12];
        var tip = [s * 1.0, 2.05, 0.02];
        bag.limb(base, mid, 0.17, 0.12, { uvRect: BARK, gnarl: 0.025, seed: 70 + s }, 8);
        bag.limb(mid, tip, 0.12, 0.035, { uvRect: BARK, gnarl: 0.02 }, 7);
        bag.limb(mid, [s * 1.35, 2.25, 0.18], 0.09, 0.025, { uvRect: BARK }, 6);
        bag.limb([s * 0.6, 1.6, -0.08], [s * 1.15, 1.85, -0.42], 0.08, 0.02, { uvRect: BARK }, 6);
        bag.limb(tip, [s * 0.78, 2.22, 0.12], 0.05, 0.015, { uvRect: BARK }, 5);
        bag.limb([s * 0.88, 2.0, -0.04], [s * 1.22, 2.28, -0.2], 0.06, 0.015, { uvRect: BARK }, 5);
      });
      // central crown spike
      bag.limb([0, 1.3, -0.1], [0.05, 2.0, -0.2], 0.12, 0.03, { uvRect: BARK, gnarl: 0.02 }, 7);
      bag.limb([0.02, 1.7, -0.15], [-0.3, 1.95, -0.05], 0.05, 0.015, { uvRect: BARK }, 5);
      attach(bag, YEW_MAT, head, 'yew_head_mesh');
      head.getObjectByName('yew_head_mesh').position.z = 0.42;
    })();

    // ---- arms: long branch arms; hands: grasping root claws ----
    [-1, 1].forEach(function (s) {
      var arm = s < 0 ? armL : armR, hand = s < 0 ? handL : handR;
      var bag = new Bag();
      bag.ball([0, 0, 0], 0.5, { uvRect: BARK, gnarl: 0.06, seed: 80 + s });
      bag.limb([0, -0.1, 0], [s * 0.22, -1.45, 0.28], 0.4, 0.32, { uvRect: BARK, gnarl: 0.05, seed: 82 }, 11);
      bag.ball([s * 0.22, -1.45, 0.28], 0.34, { uvRect: BARK, gnarl: 0.05, seed: 84 });
      bag.limb([s * 0.22, -1.45, 0.28], [s * 0.42, -2.75, 0.62], 0.32, 0.27, { uvRect: BARK, gnarl: 0.05, seed: 86 }, 11);
      // hanging moss strands on upper arm
      bag.ball([s * 0.3, -0.7, 0.05], 0.22, { uvRect: MOSS, scale: [0.7, 1.6, 0.5], gnarl: 0.03 });
      // twig spur
      bag.limb([s * 0.3, -0.9, -0.2], [s * 0.75, -0.55, -0.55], 0.08, 0.02, { uvRect: BARK }, 6);
      attach(bag, YEW_MAT, arm, s < 0 ? 'yew_armL_mesh' : 'yew_armR_mesh');

      var hb = new Bag();
      hb.ball([0, -0.05, 0], 0.4, { uvRect: BARK, gnarl: 0.05, seed: 90, scale: [1.05, 1.15, 0.85] });
      // wrist knot
      hb.ball([0, 0.28, -0.02], 0.3, { uvRect: BARK, gnarl: 0.04, seed: 91 });
      // four root fingers curling forward/inward + thumb
      for (var f = 0; f < 4; f++) {
        var fx = (f - 1.5) * 0.19;
        var k0 = [fx, -0.3, 0.12], k1 = [fx * 1.05, -0.78, 0.34], k2 = [fx * 1.0, -0.98, 0.08], k3 = [fx * 0.95, -0.86, -0.12];
        hb.limb(k0, k1, 0.1, 0.08, { uvRect: BARK, gnarl: 0.012 }, 6);
        hb.limb(k1, k2, 0.08, 0.055, { uvRect: BARK }, 6);
        hb.limb(k2, k3, 0.055, 0.018, { uvRect: BARK }, 5);
      }
      hb.limb([s * 0.34, -0.05, 0.1], [s * 0.52, -0.42, 0.36], 0.11, 0.07, { uvRect: BARK }, 6);
      hb.limb([s * 0.52, -0.42, 0.36], [s * 0.42, -0.7, 0.3], 0.07, 0.02, { uvRect: BARK }, 5);
      attach(hb, YEW_MAT, hand, s < 0 ? 'yew_handL_mesh' : 'yew_handR_mesh');
    });

    root.userData.pivots366 = { body: body, head: head, armL: armL, armR: armR, handL: handL, handR: handR, legL: legL, legR: legR };
    STATS.yew++;
    return root;
  }

  /* ================================================================
     4x BLACK SKELETON BOSS  (~7.4 units to horn tips)
     ================================================================ */
  function buildBlackSkeletonBoss() {
    if (!SKEL_MAT) SKEL_MAT = mat('skel', { bump: 0.03, shininess: 40, spec: 0x555560, ei: 1.0 });
    var root = new THREE.Group();
    root.name = 'black_skeleton_boss';
    root.userData.bossType = 'black_skeleton';
    root.userData.isBoss = true;
    root.userData.__br366 = true;
    root.userData.kind366 = 'black_skeleton_boss';

    var HIP = 3.55;
    var legL = pivot('boss_legL', root, [-0.52, HIP, 0]);
    var legR = pivot('boss_legR', root, [0.52, HIP, 0]);
    var body = pivot('boss_body', root, [0, HIP, 0]);
    var head = pivot('boss_head', body, [0, 2.35, 0.05]);
    var armL = pivot('boss_armL', body, [-1.25, 2.05, 0]);
    var armR = pivot('boss_armR', body, [1.25, 2.05, 0]);
    var weapon = pivot('boss_weapon', armR, [0.05, -2.95, 0.42]);

    var boneDark = [0.9, 0.88, 0.86];

    // ---- legs ----
    [-1, 1].forEach(function (s) {
      var lp = s < 0 ? legL : legR;
      var bag = new Bag();
      // femur
      bag.limb([0, 0, 0], [s * 0.06, -1.7, 0.04], 0.2, 0.15, { uvRect: BONE, color: boneDark }, 9);
      bag.ball([0, 0, 0], 0.27, { uvRect: BONE });
      // knee
      bag.ball([s * 0.06, -1.72, 0.08], 0.24, { uvRect: BONE, scale: [1, 0.9, 1.05] });
      // greave: black iron shin guard
      bag.limb([s * 0.06, -1.85, 0.05], [s * 0.08, -3.15, 0.06], 0.24, 0.2, { uvRect: IRON }, 9);
      bag.limb([s * 0.06, -2.35, 0.05], [s * 0.07, -2.5, 0.05], 0.28, 0.28, { uvRect: IRON }, 9);
      // sabaton foot with clawed toes
      bag.add(new THREE.SphereGeometry(0.3, 10, 8), { uvRect: IRON, pos: [s * 0.08, -3.32, 0.2], scale: [1.0, 0.6, 1.7] });
      for (var t = -1; t <= 1; t++) {
        bag.limb([s * 0.08 + t * 0.14, -3.4, 0.6], [s * 0.08 + t * 0.16, -3.5, 0.92], 0.07, 0.02, { uvRect: BONE }, 6);
      }
      // heel spur
      bag.limb([s * 0.08, -3.3, -0.25], [s * 0.08, -3.42, -0.55], 0.08, 0.02, { uvRect: IRON }, 6);
      attach(bag, SKEL_MAT, lp, s < 0 ? 'skel_legL_mesh' : 'skel_legR_mesh');
    });

    // ---- body: pelvis, spine, ribcage, core, pauldrons, war-skirt ----
    (function () {
      var bag = new Bag();
      // pelvis
      bag.add(new THREE.SphereGeometry(0.62, 14, 10), { uvRect: BONE, pos: [0, -0.05, 0], scale: [1.15, 0.62, 0.8], color: boneDark });
      bag.ball([0, -0.2, 0.3], 0.22, { uvRect: BONE, scale: [1.4, 0.8, 0.5] });
      // spine
      for (var v = 0; v < 7; v++) {
        var y = 0.25 + v * 0.27;
        bag.ball([0, y, -0.28 + v * 0.015], 0.15, { uvRect: BONE, scale: [1, 0.75, 0.9] });
        bag.limb([0, y, -0.36], [0, y + 0.04, -0.62], 0.05, 0.015, { uvRect: BONE }, 5);
      }
      // ribcage: pairs of curved ribs
      for (var r = 0; r < 6; r++) {
        var ry = 0.55 + r * 0.27;
        var rr = 0.78 - Math.abs(r - 2.2) * 0.07;
        [-1, 1].forEach(function (s) {
          var pts = [];
          for (var k = 0; k <= 8; k++) {
            var a = k / 8 * Math.PI * 0.95;
            pts.push(new THREE.Vector3(s * Math.sin(a) * rr, ry - Math.sin(a) * 0.16 - (k / 8) * 0.05, -0.3 + (1 - Math.cos(a)) * rr * 0.78));
          }
          var curve = new THREE.CatmullRomCurve3(pts);
          bag.add(new THREE.TubeGeometry(curve, 10, 0.065 - r * 0.003, 6, false), { uvRect: BONE, color: boneDark });
        });
      }
      // sternum
      bag.limb([0, 2.0, 0.5], [0, 0.95, 0.56], 0.09, 0.06, { uvRect: BONE }, 7);
      // smoldering dark-red core inside the ribcage
      bag.ball([0, 1.35, 0.02], 0.34, { uvFlat: CRIMSON, scale: [1, 1.25, 0.9], color: [1, 0.8, 0.75] });
      bag.ball([0, 1.35, 0.02], 0.46, { uvRect: IRON, scale: [1, 1.2, 0.9], color: [0.35, 0.2, 0.2] });
      // re-add core in front of shell: small glowing heart protruding
      bag.ball([0, 1.32, 0.36], 0.2, { uvFlat: CRIMSON, scale: [1, 1.2, 0.6], color: [1, 0.85, 0.8] });
      // collar bones
      [-1, 1].forEach(function (s) { bag.limb([s * 0.08, 2.12, 0.3], [s * 1.05, 2.2, 0.05], 0.07, 0.06, { uvRect: BONE }, 6); });
      // jagged riveted black-iron pauldrons (layered plates)
      [-1, 1].forEach(function (s) {
        for (var p = 0; p < 3; p++) {
          var geo = new THREE.SphereGeometry(0.72 - p * 0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
          bag.add(geo, { uvRect: IRON, pos: [s * (1.22 + p * 0.16), 2.18 - p * 0.3, 0], rot: [0, 0, -s * (0.35 + p * 0.12)], scale: [1.05, 0.8, 1.0] });
        }
        // jagged spikes
        bag.limb([s * 1.45, 2.45, 0], [s * 1.95, 3.05, -0.05], 0.13, 0.015, { uvRect: IRON }, 6);
        bag.limb([s * 1.7, 2.2, 0.25], [s * 2.2, 2.55, 0.5], 0.1, 0.012, { uvRect: IRON }, 6);
        bag.limb([s * 1.7, 2.2, -0.25], [s * 2.15, 2.5, -0.55], 0.1, 0.012, { uvRect: IRON }, 6);
        // rivets
        for (var rv = 0; rv < 4; rv++) {
          var ra = rv / 4 * Math.PI + 0.3;
          bag.ball([s * (1.22 + Math.cos(ra) * 0.55), 2.3, Math.sin(ra) * 0.62 - 0.0], 0.055, { uvRect: IRON, color: [1.3, 1.3, 1.3] }, 6, 5);
        }
      });
      // tattered dark tartan war-skirt
      var skirtProf = [];
      var seg = 28;
      var skirt = new THREE.CylinderGeometry(0.66, 1.12, 1.75, seg, 5, true);
      var sp = skirt.attributes.position;
      for (var i = 0; i < sp.count; i++) {
        var x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
        var ang = Math.atan2(z, x);
        var low = (0.875 - y) / 1.75; // 0 top .. 1 bottom
        var tat = (fbm(Math.cos(ang) * 2 + 3, Math.sin(ang) * 2 + 3, 71, 2) - 0.5) * 0.9 * low * low;
        var fold = Math.sin(ang * 9) * 0.05 * low;
        var rad = Math.hypot(x, z) + fold;
        sp.setXYZ(i, Math.cos(ang) * rad, y + tat * (y < 0 ? 1 : 0.2), Math.sin(ang) * rad * 0.85);
      }
      skirt.computeVertexNormals();
      bag.add(skirt, { uvRect: TARTAN, pos: [0, -0.55, 0] });
      // belt
      bag.add(new THREE.CylinderGeometry(0.72, 0.72, 0.26, 20, 1, true), { uvRect: IRON, pos: [0, 0.28, 0], scale: [1, 1, 0.86] });
      bag.add(new THREE.BoxGeometry(0.34, 0.3, 0.1), { uvRect: IRON, pos: [0, 0.28, 0.62], color: [1.25, 1.25, 1.25] });
      // hanging tartan strips at front
      bag.add(new THREE.BoxGeometry(0.42, 1.3, 0.05), { uvRect: TARTAN, pos: [0, -0.75, 0.98], rot: [-0.12, 0, 0] });
      attach(bag, SKEL_MAT, body, 'skel_body_mesh');
    })();

    // ---- head: horned black-iron skull-helm ----
    (function () {
      var bag = new Bag();
      // skull
      bag.add(new THREE.SphereGeometry(0.56, 16, 12), { uvRect: BONE, pos: [0, 0.42, 0.02], scale: [1, 1.08, 1.0], color: boneDark });
      // jaw
      bag.add(new THREE.SphereGeometry(0.4, 12, 8), { uvRect: BONE, pos: [0, 0.02, 0.14], scale: [1.0, 0.55, 1.05] });
      // teeth
      for (var t = -3; t <= 3; t++) bag.add(new THREE.BoxGeometry(0.08, 0.14, 0.06), { uvRect: BONE, pos: [t * 0.095, 0.1, 0.52], color: [1.2, 1.18, 1.1] });
      // helm dome over skull
      var helm = new THREE.SphereGeometry(0.64, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
      bag.add(helm, { uvRect: IRON, pos: [0, 0.5, 0], scale: [1.02, 1.0, 1.04] });
      // helm brow band
      bag.add(new THREE.CylinderGeometry(0.66, 0.67, 0.16, 18, 1, true), { uvRect: IRON, pos: [0, 0.62, 0], scale: [1, 1, 1.02] });
      // nasal guard
      bag.add(new THREE.BoxGeometry(0.1, 0.5, 0.08), { uvRect: IRON, pos: [0, 0.4, 0.6] });
      // cheek guards
      [-1, 1].forEach(function (s) { bag.add(new THREE.BoxGeometry(0.1, 0.55, 0.42), { uvRect: IRON, pos: [s * 0.56, 0.3, 0.18], rot: [0, 0, s * 0.08] }); });
      // eye sockets glowing crimson
      [-1, 1].forEach(function (s) {
        bag.ball([s * 0.22, 0.46, 0.5], 0.15, { uvRect: BONE, scale: [1.1, 0.85, 0.4], color: [0.12, 0.1, 0.1] });
        bag.ball([s * 0.22, 0.46, 0.55], 0.085, { uvFlat: CRIMSON, scale: [1.15, 0.8, 0.5], color: [1, 0.9, 0.85] });
      });
      // horns sweeping out and up
      [-1, 1].forEach(function (s) {
        var pts = [
          new THREE.Vector3(s * 0.55, 0.78, -0.02),
          new THREE.Vector3(s * 1.05, 0.95, -0.05),
          new THREE.Vector3(s * 1.35, 1.35, 0.02),
          new THREE.Vector3(s * 1.32, 1.5, 0.15)
        ];
        var curve = new THREE.CatmullRomCurve3(pts);
        var tube = new THREE.TubeGeometry(curve, 12, 0.15, 8, false);
        // taper
        var tp = tube.attributes.position;
        bag.add(tube, { uvRect: IRON });
        bag.limb([s * 1.31, 1.45, 0.14], [s * 1.26, 1.66, 0.2], 0.07, 0.01, { uvRect: BONE, color: [1.1, 1.08, 1.0] }, 6);
      });
      // crown spikes
      for (var c = -1; c <= 1; c++) bag.limb([c * 0.22, 1.05, -0.05], [c * 0.3, 1.32 - Math.abs(c) * 0.08, -0.08], 0.07, 0.01, { uvRect: IRON }, 6);
      attach(bag, SKEL_MAT, head, 'skel_head_mesh');
    })();

    // ---- arms ----
    [-1, 1].forEach(function (s) {
      var arm = s < 0 ? armL : armR;
      var bag = new Bag();
      bag.ball([0, 0, 0], 0.24, { uvRect: BONE });
      // humerus
      bag.limb([0, -0.1, 0], [s * 0.08, -1.35, 0.05], 0.15, 0.12, { uvRect: BONE, color: boneDark }, 8);
      // upper arm iron band
      bag.limb([s * 0.04, -0.55, 0.02], [s * 0.05, -0.8, 0.03], 0.2, 0.2, { uvRect: IRON }, 9);
      // elbow
      bag.ball([s * 0.08, -1.38, 0.06], 0.18, { uvRect: BONE });
      // forearm (two bones look: main + thin)
      bag.limb([s * 0.08, -1.42, 0.06], [s * 0.06, -2.75, 0.36], 0.12, 0.1, { uvRect: BONE, color: boneDark }, 8);
      bag.limb([s * 0.2, -1.45, 0.0], [s * 0.16, -2.7, 0.3], 0.06, 0.05, { uvRect: BONE }, 6);
      // bracer
      bag.limb([s * 0.07, -2.2, 0.2], [s * 0.065, -2.62, 0.32], 0.19, 0.17, { uvRect: IRON }, 9);
      // clawed skeletal hand
      bag.ball([s * 0.05, -2.95, 0.42], 0.2, { uvRect: BONE, scale: [1, 1.1, 0.75] });
      for (var f = 0; f < 4; f++) {
        var fx = s * 0.05 + (f - 1.5) * 0.1;
        bag.limb([fx, -3.05, 0.46], [fx, -3.32, 0.56], 0.045, 0.035, { uvRect: BONE }, 5);
        bag.limb([fx, -3.32, 0.56], [fx, -3.42, 0.42], 0.035, 0.008, { uvRect: BONE }, 5);
      }
      bag.limb([s * 0.24, -2.9, 0.42], [s * 0.3, -3.15, 0.55], 0.05, 0.012, { uvRect: BONE }, 5);
      attach(bag, SKEL_MAT, arm, s < 0 ? 'skel_armL_mesh' : 'skel_armR_mesh');
    });

    // ---- greatsword in boss_weapon (inside boss_armR), grip passes through the right hand ----
    (function () {
      var bag = new Bag();
      // grip
      bag.limb([0, 0.55, 0], [0, -0.75, 0], 0.075, 0.075, { uvRect: TARTAN, color: [0.7, 0.6, 0.55] }, 8);
      // pommel
      bag.ball([0, 0.66, 0], 0.15, { uvRect: IRON, scale: [1, 0.8, 1] });
      // crossguard, slightly down-curved with spiked tips
      bag.limb([-0.95, -0.86, 0], [0, -0.78, 0], 0.07, 0.11, { uvRect: IRON }, 7);
      bag.limb([0, -0.78, 0], [0.95, -0.86, 0], 0.11, 0.07, { uvRect: IRON }, 7);
      bag.limb([-0.95, -0.86, 0], [-1.12, -1.05, 0], 0.07, 0.012, { uvRect: IRON }, 6);
      bag.limb([0.95, -0.86, 0], [1.12, -1.05, 0], 0.07, 0.012, { uvRect: IRON }, 6);
      // blade: long, tapering, with notches. Built as custom prism.
      var blade = claymoreBlade();
      bag.add(blade, { uvRect: IRON, pos: [0, -0.95, 0], rot: [0, 0, 0] });
      attach(bag, SKEL_MAT, weapon, 'skel_weapon_mesh');
      // blade points down-forward in rest pose
      weapon.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0.62, 0.78, 0.12).normalize());
    })();

    root.userData.pivots366 = { body: body, head: head, armL: armL, armR: armR, weapon: weapon, legL: legL, legR: legR };
    STATS.blackSkeleton++;
    return root;
  }

  function claymoreBlade() {
    // blade extends along -Y from 0 to -4.3, width along X, thickness Z
    var stations = [
      [0.0, 0.21, 0.05],
      [-0.6, 0.20, 0.048],
      [-1.2, 0.19, 0.044],
      [-1.25, 0.14, 0.042], // notch
      [-1.35, 0.185, 0.042],
      [-2.2, 0.17, 0.036],
      [-2.25, 0.12, 0.036], // notch
      [-2.35, 0.165, 0.034],
      [-3.3, 0.14, 0.028],
      [-3.9, 0.10, 0.02],
      [-4.35, 0.0, 0.004]
    ];
    var pos = [], uv = [];
    function quad(a, b, c, d) {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      pos.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      for (var i = 0; i < 6; i++) uv.push(0.5, 0.5);
    }
    for (var i = 0; i < stations.length - 1; i++) {
      var A = stations[i], B = stations[i + 1];
      var aL = [-A[1], A[0], 0], aR = [A[1], A[0], 0], aF = [0, A[0], A[2]], aB = [0, A[0], -A[2]];
      var bL = [-B[1], B[0], 0], bR = [B[1], B[0], 0], bF = [0, B[0], B[2]], bB = [0, B[0], -B[2]];
      quad(aL, bL, bF, aF);
      quad(aF, bF, bR, aR);
      quad(aR, bR, bB, aB);
      quad(aB, bB, bL, aL);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  /* ================================================================
     JUNIPER MOOR LUCKY CHARM RELIC
     ================================================================ */
  function buildJuniperLuckyCharm() {
    if (!CHARM_MAT) CHARM_MAT = mat('charm', { bump: 0.02, shininess: 70, spec: 0x888070, ei: 1.0, side: THREE.DoubleSide });
    var root = new THREE.Group();
    root.name = 'juniper_lucky_charm';
    root.userData.__br366 = true;
    root.userData.kind366 = 'juniper_lucky_charm';
    root.userData.isRelic = true;

    // single merged mesh -> 1 draw call
    var bag = new Bag();
    var R = 0.42;
    // medallion backing disc (juniper wood)
    var disc = new THREE.CylinderGeometry(R * 0.92, R * 0.92, 0.05, 40, 1);
    bag.add(disc, { uvRect: JUNIPER, rot: [Math.PI / 2, 0, 0] });
    // greenstone inlay ring
    var gs = new THREE.CylinderGeometry(R * 0.7, R * 0.7, 0.06, 40, 1);
    bag.add(gs, { uvRect: GREENSTONE, rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.004] });
    // outer braided ring: two intertwined tori (gold + silver)
    for (var b = 0; b < 2; b++) {
      var pts = [];
      var turns = 14;
      for (var k = 0; k <= 160; k++) {
        var a = k / 160 * Math.PI * 2;
        var ph = a * turns + b * Math.PI;
        var rr = R + Math.cos(ph) * 0.028;
        pts.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, Math.sin(ph) * 0.028));
      }
      var curve = new THREE.CatmullRomCurve3(pts, true);
      bag.add(new THREE.TubeGeometry(curve, 200, 0.022, 6, true), { uvRect: b ? SILVER : GOLD });
    }
    // rim borders
    bag.add(new THREE.TorusGeometry(R + 0.055, 0.014, 6, 48), { uvRect: GOLD });
    bag.add(new THREE.TorusGeometry(R - 0.055, 0.012, 6, 48), { uvRect: SILVER });
    // Celtic knotwork: four interlaced loops around the ring band (triquetra-like arcs)
    for (var q = 0; q < 8; q++) {
      var a0 = q / 8 * Math.PI * 2;
      var cx = Math.cos(a0) * R, cy = Math.sin(a0) * R;
      var knot = new THREE.TorusGeometry(0.05, 0.012, 5, 14);
      bag.add(knot, { uvRect: q % 2 ? GOLD : SILVER, pos: [cx, cy, 0.03], rot: [0.6, 0, a0] });
    }
    // four-fold sigil: four juniper-wood petals / arms in a cross, carved
    for (var p = 0; p < 4; p++) {
      var pa = p / 4 * Math.PI * 2 + Math.PI / 4;
      var petal = new THREE.TorusGeometry(0.13, 0.026, 6, 18, Math.PI * 1.35);
      bag.add(petal, { uvRect: JUNIPER, pos: [Math.cos(pa) * 0.15, Math.sin(pa) * 0.15, 0.045], rot: [0, 0, pa - Math.PI * 0.675 + Math.PI] });
      // greenstone stud at petal tip
      bag.ball([Math.cos(pa) * 0.27, Math.sin(pa) * 0.27, 0.045], 0.035, { uvRect: GREENSTONE, scale: [1, 1, 0.6] }, 8, 6);
    }
    // inner silver ring framing the core
    bag.add(new THREE.TorusGeometry(0.1, 0.016, 6, 28), { uvRect: SILVER, pos: [0, 0, 0.05] });
    // glowing emerald core
    bag.ball([0, 0, 0.055], 0.075, { uvFlat: EMERALD, scale: [1, 1, 0.55], color: [0.8, 1, 0.85] }, 14, 10);
    // bail
    bag.add(new THREE.TorusGeometry(0.06, 0.018, 6, 18), { uvRect: SILVER, pos: [0, R + 0.1, 0] });
    // woven leather cord loop
    var cord = [];
    for (var c = 0; c <= 60; c++) {
      var t = c / 60 * Math.PI * 2;
      cord.push(new THREE.Vector3(Math.cos(t) * 0.2, R + 0.12 + 0.3 + Math.sin(t) * 0.32, Math.sin(t * 2) * 0.012));
    }
    var cc = new THREE.CatmullRomCurve3(cord, true);
    bag.add(new THREE.TubeGeometry(cc, 80, 0.02, 6, true), { uvRect: JUNIPER, color: [0.55, 0.38, 0.28] });
    var cord2 = cord.map(function (v) { return new THREE.Vector3(v.x + Math.sin(v.y * 40) * 0.012, v.y, v.z + 0.014); });
    bag.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord2, true), 80, 0.012, 5, true), { uvRect: JUNIPER, color: [0.75, 0.55, 0.4] });

    attach(bag, CHARM_MAT, root, 'juniper_charm_mesh');
    STATS.charm++;
    return root;
  }

  /* ---------------- upgrade / auto-detect ---------------- */
  var hidden = [];
  function kindFromObject(o) {
    if (!o) return null;
    var ud = o.userData || {};
    if (ud.__br366) return null;
    var n = String(o.name || '').toLowerCase();
    var k = String(ud.kind || ud.bossKind || ud.relic || ud.item || '').toLowerCase();
    if (n === 'yew_elder_boss' || k === 'yew_elder_boss' || ud.yewBoss === true) return 'yew_elder_boss';
    if (n === 'black_skeleton_boss' || k === 'black_skeleton_boss' || ud.blackSkeletonBoss === true) return 'black_skeleton_boss';
    if (n === 'juniper_lucky_charm' || k === 'juniper_lucky_charm' || ud.luckyCharm === true) return 'juniper_lucky_charm';
    return null;
  }
  function upgradeEntity(obj, kind) {
    if (!obj || !obj.isObject3D) return null;
    kind = kind || kindFromObject(obj);
    if (!kind) return null;
    if (obj.userData.__br366Upgraded) return obj.userData.__br366Upgraded;
    var built = kind === 'yew_elder_boss' ? buildYewElderBoss() : kind === 'black_skeleton_boss' ? buildBlackSkeletonBoss() : buildJuniperLuckyCharm();
    // hide old boxy children (restorable)
    var kids = obj.children.slice();
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].visible) { hidden.push(kids[i]); kids[i].visible = false; kids[i].userData.__br366Hidden = true; }
    }
    // move built pivots into the entity, keeping names
    var bk = built.children.slice();
    for (var j = 0; j < bk.length; j++) obj.add(bk[j]);
    if (kind === 'yew_elder_boss') { obj.userData.bossType = 'yew'; obj.userData.isBoss = true; }
    if (kind === 'black_skeleton_boss') { obj.userData.bossType = 'black_skeleton'; obj.userData.isBoss = true; }
    obj.userData.__br366Upgraded = built;
    obj.userData.pivots366 = built.userData.pivots366;
    STATS.upgraded++;
    return built;
  }
  function restore() {
    for (var i = 0; i < hidden.length; i++) { hidden[i].visible = true; hidden[i].userData.__br366Hidden = false; }
    STATS.restored += hidden.length;
    hidden.length = 0;
  }

  // lightweight one-time discovery on add (fast name/userData filter)
  var proto = THREE.Object3D.prototype;
  if (!proto.__br366Add) {
    var origAdd = proto.add;
    proto.__br366Add = origAdd;
    proto.add = function () {
      var r = origAdd.apply(this, arguments);
      for (var i = 0; i < arguments.length; i++) {
        var o = arguments[i];
        if (!o || !o.isObject3D) continue;
        var ud = o.userData;
        if (ud && ud.__br366) continue;
        if (!o.name && !(ud && (ud.kind || ud.yewBoss || ud.blackSkeletonBoss || ud.luckyCharm))) continue;
        var k = kindFromObject(o);
        if (k) { try { upgradeEntity(o, k); } catch (e) { STATS.err = String(e && e.message || e); } }
      }
      return r;
    };
  }

  function drawCalls(root) {
    var n = 0;
    root.traverse(function (o) { if (o.isMesh && o.visible) n += Array.isArray(o.material) ? o.geometry.groups.length || 1 : 1; });
    return n;
  }

  W.__bossesRelic366 = {
    off: false,
    buildYewElderBoss: buildYewElderBoss,
    buildBlackSkeletonBoss: buildBlackSkeletonBoss,
    buildJuniperLuckyCharm: buildJuniperLuckyCharm,
    upgradeEntity: upgradeEntity,
    restore: restore,
    stats: function () {
      return { yew: STATS.yew, blackSkeleton: STATS.blackSkeleton, charm: STATS.charm, upgraded: STATS.upgraded, restored: STATS.restored, bgTex: (W.__glxAtlasBake && W.__glxAtlasBake.jobs.atlas271 && W.__glxAtlasBake.jobs.atlas271.ok) || 0, err: STATS.err || null };
    },
    drawCalls: drawCalls
  };
})();
