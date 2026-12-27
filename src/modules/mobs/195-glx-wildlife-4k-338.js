
/* GLX-SKULPTER-WILDLIFE-4K-338 (Skulpter): 4K UHD faceted sculpt overhaul for all 15
   Scottish wildlife rigs on window.__scottishWildlife335, natural sparse Highland spawn
   density, and Sonic Screwdriver freeze compatibility (position locked, limb animation alive).
   Purely additive: zero existing code changed or removed. Original block textures untouched.
   Off-switch: ?noWildlife4K=1, window.__noWildlife4K = true, or localStorage.noWildlife4K === '1'.
   Telemetry: window.__wildlife4K338.stats() */
(function skulpterWildlife4K338(WIN) {
  'use strict';

  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('noWildlife4K') === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return !!WIN.__noWildlife4K || /[?&]noWildlife4K=(1|true)/i.test(qs) || lsOff();
  }

  var U = WIN.__wildlife4K338 = {
    ver: '1.2.338', on: 0, off: 0, hooked: 0, err: null,
    rebuilt: 0, trimmed: 0, rejectedSpacing: 0, rejectedInterval: 0, rejectedCap: 0, spawned4K: 0,
    frozenNow: 0, freezeLocks: 0, unfreezes: 0, grain: 'none',
    spacing: 18, surfaceMs: 5000, caveMs: 6000,
    verts: {}, parts: {}, meshes: {},
    stats: null
  };
  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 180);
  }

  if (isOff()) { U.off = 1; U.stats = function () { return { off: 1, hooked: 0 }; }; return; }

  /* =====================================================================
     Shared 256x256 directional fur / feather micro-grain texture (nearest, sharp)
     ===================================================================== */
  var grainTex = null;
  function makeGrain(T3) {
    if (grainTex) return grainTex;
    var S = 256, data = null, tex = null;
    var seed = 1337;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    try {
      var px = new Uint8Array(S * S * 4);
      // base: high-contrast fine directional strands running along V (body length)
      for (var y = 0; y < S; y++) {
        for (var x = 0; x < S; x++) {
          var i = (y * S + x) * 4;
          var strand = ((x * 7 + ((y >> 3) & 1) * 3) % 5 === 0) ? -34 : (((x + (y >> 4)) % 3 === 0) ? 16 : 0);
          var v = 214 + strand + ((rnd() * 22) | 0) - 11;
          px[i] = px[i + 1] = px[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v;
          px[i + 3] = 255;
        }
      }
      // sharp tapered hair / barb strokes (1px wide, alternating dark/light) for defined edges
      for (var s = 0; s < 2600; s++) {
        var sx = (rnd() * S) | 0, sy = (rnd() * S) | 0;
        var len = 5 + ((rnd() * 11) | 0);
        var drift = rnd() < 0.5 ? 0 : (rnd() < 0.5 ? 1 : -1);
        var dark = rnd() < 0.62;
        var tone = dark ? 118 + ((rnd() * 40) | 0) : 246 + ((rnd() * 9) | 0);
        for (var k = 0; k < len; k++) {
          var xx = (sx + ((k > len * 0.6 && drift) ? drift : 0) + S) % S;
          var yy = (sy + k) % S;
          var j = (yy * S + xx) * 4;
          px[j] = px[j + 1] = px[j + 2] = tone;
        }
      }
      data = px;
      var canMakeCanvas = false;
      try { canMakeCanvas = typeof document !== 'undefined' && document && typeof document.createElement === 'function' && !!T3.CanvasTexture; } catch (_) {}
      if (canMakeCanvas) {
        var cv = document.createElement('canvas');
        cv.width = S; cv.height = S;
        var ctx = cv.getContext && cv.getContext('2d');
        if (ctx && typeof ctx.createImageData === 'function') {
          var img = ctx.createImageData(S, S);
          img.data.set(px);
          ctx.putImageData(img, 0, 0);
          tex = new T3.CanvasTexture(cv);
          U.grain = 'canvas';
        }
      }
      if (!tex && T3.DataTexture) {
        tex = new T3.DataTexture(px, S, S, T3.RGBAFormat);
        tex.needsUpdate = true;
        U.grain = 'data';
      }
      if (tex) {
        tex.wrapS = T3.RepeatWrapping; tex.wrapT = T3.RepeatWrapping;
        tex.magFilter = T3.NearestFilter; tex.minFilter = T3.NearestFilter;
        tex.generateMipmaps = false;
        if (T3.sRGBEncoding != null && 'encoding' in tex) tex.encoding = T3.sRGBEncoding;
      }
    } catch (e) { ERR('grain', e); tex = null; }
    grainTex = tex;
    return grainTex;
  }

  var matCache = null, matCacheTex = false;
  function getMat(T3) {
    var t = makeGrain(T3);
    if (matCache && matCacheTex === !!t) return matCache;
    var opts = { vertexColors: true, side: T3.FrontSide };
    if (t) opts.map = t;
    matCache = new T3.MeshLambertMaterial(opts);
    matCacheTex = !!t;
    return matCache;
  }

  /* =====================================================================
     Faceted geometry bag: every primitive is emitted non-indexed with
     per-face directional shading so each facet edge reads sharply.
     ===================================================================== */
  function Bag() { this.p = []; this.c = []; this.u = []; this.n = 0; }

  var _m = null, _e = null, _q = null, _v = null, _s = null, _up = null;
  function ensureTmp(T3) {
    if (_m) return;
    _m = new T3.Matrix4(); _e = new T3.Euler(); _q = new T3.Quaternion();
    _v = new T3.Vector3(); _s = new T3.Vector3(); _up = new T3.Vector3(0, 1, 0);
  }

  function xform(T3, x, y, z, rx, ry, rz, sx, sy, sz) {
    ensureTmp(T3);
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ');
    _q.setFromEuler(_e);
    _v.set(x || 0, y || 0, z || 0);
    _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    _m.compose(_v, _q, _s);
    return _m;
  }

  // Emit one triangle (a,b,c arrays of 3) transformed by matrix m, flat shaded.
  var _t0 = [0, 0, 0], _t1 = [0, 0, 0], _t2 = [0, 0, 0];
  function applyM(m, p, out) {
    var e = m.elements;
    out[0] = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12];
    out[1] = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13];
    out[2] = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14];
  }
  function tri(bag, m, a, b, c, rgb, boost) {
    applyM(m, a, _t0); applyM(m, b, _t1); applyM(m, c, _t2);
    var ux = _t1[0] - _t0[0], uy = _t1[1] - _t0[1], uz = _t1[2] - _t0[2];
    var vx = _t2[0] - _t0[0], vy = _t2[1] - _t0[1], vz = _t2[2] - _t0[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    // directional studio-style shading: lit from above-front-left
    var k = 0.80 + 0.30 * Math.max(0, ny) + 0.10 * Math.max(0, -nz) - 0.16 * Math.max(0, -ny) + 0.07 * nx - 0.05 * Math.max(0, -nx);
    if (boost) k *= boost;
    var r = Math.min(1, rgb[0] * k), g = Math.min(1, rgb[1] * k), bl = Math.min(1, rgb[2] * k);
    var P = bag.p, C = bag.c, UV = bag.u;
    var pts = [_t0, _t1, _t2];
    for (var i = 0; i < 3; i++) {
      var q = pts[i];
      P.push(q[0], q[1], q[2]);
      C.push(r, g, bl);
      // directional grain: U across the facet, V along the strand direction (length axis)
      var uu = (Math.abs(ny) > 0.6) ? q[0] : (Math.abs(nx) > 0.6 ? q[2] : q[0]);
      var vv = (Math.abs(ny) > 0.6) ? q[2] : q[1];
      UV.push(uu * 3.2, vv * 3.2);
    }
    bag.n += 3;
  }
  function quad(bag, m, a, b, c, d, rgb, boost) {
    tri(bag, m, a, b, c, rgb, boost);
    tri(bag, m, a, c, d, rgb, boost);
  }
  function rgbOf(hex) { return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; }

  /* Tapered faceted prism (flat-shaded). rings: optional profile [[t, rScale]...] */
  function prism(bag, T3, sides, rTop, rBot, h, hex, x, y, z, rx, ry, rz, sx, sy, sz, capTop, capBot) {
    var m = xform(T3, x, y, z, rx, ry, rz, sx, sy, sz);
    var rgb = rgbOf(hex), n = sides || 6;
    var y0 = -h / 2, y1 = h / 2;
    var top = [], bot = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.PI / n;
      top.push([Math.cos(a) * rTop, y1, Math.sin(a) * rTop]);
      bot.push([Math.cos(a) * rBot, y0, Math.sin(a) * rBot]);
    }
    for (var s = 0; s < n; s++) {
      var s2 = (s + 1) % n;
      if (rTop <= 0.0001) tri(bag, m, top[s], bot[s], bot[s2], rgb);
      else if (rBot <= 0.0001) tri(bag, m, top[s], bot[s], top[s2], rgb);
      else quad(bag, m, top[s], bot[s], bot[s2], top[s2], rgb);
    }
    var ct = [0, y1, 0], cb = [0, y0, 0];
    if (capTop !== false && rTop > 0.0001) for (var t = 0; t < n; t++) tri(bag, m, ct, top[(t + 1) % n], top[t], rgb);
    if (capBot !== false && rBot > 0.0001) for (var b = 0; b < n; b++) tri(bag, m, cb, bot[b], bot[(b + 1) % n], rgb);
  }
  function cone(bag, T3, r, h, sides, hex, x, y, z, rx, ry, rz, sx, sy, sz) {
    prism(bag, T3, sides || 5, 0, r, h, hex, x, y, z, rx, ry, rz, sx, sy, sz);
  }

  /* Faceted low-poly sculpted mass (flat shaded icosphere-style lathe, few bands) */
  function mass(bag, T3, r, hex, x, y, z, sx, sy, sz, seg, bands, rx, ry, rz) {
    var m = xform(T3, x, y, z, rx, ry, rz, sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    var rgb = rgbOf(hex);
    var w = seg || 8, hb = bands || 5;
    var rows = [];
    for (var j = 0; j <= hb; j++) {
      var phi = (j / hb) * Math.PI;
      var row = [];
      for (var i = 0; i < w; i++) {
        var th = (i / w) * Math.PI * 2 + (j % 2) * (Math.PI / w); // staggered facets = chiselled look
        row.push([Math.sin(phi) * Math.cos(th) * r, Math.cos(phi) * r, Math.sin(phi) * Math.sin(th) * r]);
      }
      rows.push(row);
    }
    for (var b = 0; b < hb; b++) {
      for (var s = 0; s < w; s++) {
        var s2 = (s + 1) % w;
        var A = rows[b][s], B = rows[b + 1][s], C = rows[b + 1][s2], D = rows[b][s2];
        if (b === 0) tri(bag, m, A, B, C, rgb);
        else if (b === hb - 1) tri(bag, m, A, B, D, rgb);
        else if ((s + b) % 2) { tri(bag, m, A, B, C, rgb); tri(bag, m, A, C, D, rgb); }
        else { tri(bag, m, A, B, D, rgb); tri(bag, m, B, C, D, rgb); }
      }
    }
  }

  /* Sculpted bevelled muscle block: box with chamfered edges */
  function block(bag, T3, w, h, d, hex, x, y, z, rx, ry, rz, bev) {
    var m = xform(T3, x, y, z, rx, ry, rz);
    var rgb = rgbOf(hex);
    var hx = w / 2, hy = h / 2, hz = d / 2;
    var bv = bev == null ? Math.min(w, h, d) * 0.18 : bev;
    bv = Math.min(bv, hx * 0.9, hy * 0.9, hz * 0.9);
    var ix = hx - bv, iy = hy - bv, iz = hz - bv;
    // 6 inset faces
    quad(bag, m, [-ix, hy, -iz], [-ix, hy, iz], [ix, hy, iz], [ix, hy, -iz], rgb);
    quad(bag, m, [-ix, -hy, iz], [-ix, -hy, -iz], [ix, -hy, -iz], [ix, -hy, iz], rgb);
    quad(bag, m, [hx, -iy, -iz], [hx, -iy, iz], [hx, iy, iz], [hx, iy, -iz], rgb);
    quad(bag, m, [-hx, -iy, iz], [-hx, -iy, -iz], [-hx, iy, -iz], [-hx, iy, iz], rgb);
    quad(bag, m, [-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz], rgb);
    quad(bag, m, [ix, -iy, -hz], [-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], rgb);
    // 12 edge bevels
    quad(bag, m, [-ix, hy, iz], [-ix, iy, hz], [ix, iy, hz], [ix, hy, iz], rgb);
    quad(bag, m, [ix, hy, -iz], [ix, iy, -hz], [-ix, iy, -hz], [-ix, hy, -iz], rgb);
    quad(bag, m, [-ix, -hy, -iz], [-ix, -iy, -hz], [ix, -iy, -hz], [ix, -hy, -iz], rgb);
    quad(bag, m, [ix, -hy, iz], [ix, -iy, hz], [-ix, -iy, hz], [-ix, -hy, iz], rgb);
    quad(bag, m, [ix, hy, iz], [hx, iy, iz], [hx, iy, -iz], [ix, hy, -iz], rgb);
    quad(bag, m, [-ix, hy, -iz], [-hx, iy, -iz], [-hx, iy, iz], [-ix, hy, iz], rgb);
    quad(bag, m, [ix, -hy, -iz], [hx, -iy, -iz], [hx, -iy, iz], [ix, -hy, iz], rgb);
    quad(bag, m, [-ix, -hy, iz], [-hx, -iy, iz], [-hx, -iy, -iz], [-ix, -hy, -iz], rgb);
    quad(bag, m, [ix, iy, hz], [hx, iy, iz], [hx, -iy, iz], [ix, -iy, hz], rgb);
    quad(bag, m, [-ix, -iy, hz], [-hx, -iy, iz], [-hx, iy, iz], [-ix, iy, hz], rgb);
    quad(bag, m, [ix, -iy, -hz], [hx, -iy, -iz], [hx, iy, -iz], [ix, iy, -hz], rgb);
    quad(bag, m, [-ix, iy, -hz], [-hx, iy, -iz], [-hx, -iy, -iz], [-ix, -iy, -hz], rgb);
    // 8 bevel-tip triangles
    tri(bag, m, [ix, hy, iz], [ix, iy, hz], [hx, iy, iz], rgb);
    tri(bag, m, [-ix, hy, iz], [-hx, iy, iz], [-ix, iy, hz], rgb);
    tri(bag, m, [ix, hy, -iz], [hx, iy, -iz], [ix, iy, -hz], rgb);
    tri(bag, m, [-ix, hy, -iz], [-ix, iy, -hz], [-hx, iy, -iz], rgb);
    tri(bag, m, [ix, -hy, iz], [hx, -iy, iz], [ix, -iy, hz], rgb);
    tri(bag, m, [-ix, -hy, iz], [-ix, -iy, hz], [-hx, -iy, iz], rgb);
    tri(bag, m, [ix, -hy, -iz], [ix, -iy, -hz], [hx, -iy, -iz], rgb);
    tri(bag, m, [-ix, -hy, -iz], [-hx, -iy, -iz], [-ix, -iy, -hz], rgb);
  }

  /* Thin faceted feather plate: tapered, slightly ridged down the shaft */
  function feather(bag, T3, len, wid, th, hex, x, y, z, rx, ry, rz, tipHex) {
    var m = xform(T3, x, y, z, rx, ry, rz);
    var rgb = rgbOf(hex), tip = rgbOf(tipHex == null ? hex : tipHex);
    var hw = wid / 2, ht = th / 2, L = len;
    // root at origin, feather extends +Z (backwards) by default; shaft ridge on top
    var r0 = [-hw * 0.55, 0, 0], r1 = [hw * 0.55, 0, 0];
    var m0 = [-hw, 0, L * 0.42], m1 = [hw, 0, L * 0.42];
    var t0 = [-hw * 0.45, 0, L], t1 = [hw * 0.45, 0, L];
    var sh0 = [0, ht, 0], sh1 = [0, ht, L * 0.92], sb0 = [0, -ht, 0], sb1 = [0, -ht, L * 0.92];
    // top surface with raised shaft
    tri(bag, m, r0, m0, sh0, rgb); tri(bag, m, m0, sh1, sh0, rgb); tri(bag, m, m0, t0, sh1, tip);
    tri(bag, m, sh0, sh1, m1, rgb); tri(bag, m, m1, sh1, t1, tip); tri(bag, m, r1, sh0, m1, rgb);
    tri(bag, m, sh1, t0, t1, tip);
    // bottom surface
    tri(bag, m, r0, sb0, m0, rgb); tri(bag, m, m0, sb0, sb1, rgb); tri(bag, m, m0, sb1, t0, tip);
    tri(bag, m, sb0, m1, sb1, rgb); tri(bag, m, m1, t1, sb1, tip); tri(bag, m, r1, m1, sb0, rgb);
    tri(bag, m, sb1, t1, t0, tip);
    // rim edges
    quad(bag, m, r0, r1, r1, r0, rgb);
  }

  /* Curved multi-segment horn / tusk / trunk along a polyline of points with radii */
  function tube(bag, T3, pts, radii, sides, hex, tipHex, ox, oy, oz) {
    var n = pts.length;
    var rings = [];
    for (var i = 0; i < n; i++) {
      var p = pts[i];
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      var dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= dl; dy /= dl; dz /= dl;
      // build orthonormal basis
      var ux, uy, uz;
      if (Math.abs(dy) < 0.9) { ux = dz; uy = 0; uz = -dx; } else { ux = 1; uy = 0; uz = 0; }
      var ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      var vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      var ring = [];
      var rr = radii[i];
      for (var s = 0; s < sides; s++) {
        var an = (s / sides) * Math.PI * 2;
        var ca = Math.cos(an) * rr, sa = Math.sin(an) * rr;
        ring.push([p[0] + ux * ca + vx * sa + (ox || 0), p[1] + uy * ca + vy * sa + (oy || 0), p[2] + uz * ca + vz * sa + (oz || 0)]);
      }
      rings.push(ring);
    }
    ensureTmp(T3);
    _m.identity();
    var rgb = rgbOf(hex), tip = rgbOf(tipHex == null ? hex : tipHex);
    for (var k = 0; k < n - 1; k++) {
      var col = (k >= n - 2) ? tip : rgb;
      for (var q = 0; q < sides; q++) {
        var q2 = (q + 1) % sides;
        if (radii[k + 1] <= 0.0001) tri(bag, _m, rings[k][q], rings[k + 1][q], rings[k][q2], col);
        else quad(bag, _m, rings[k][q], rings[k + 1][q], rings[k + 1][q2], rings[k][q2], col);
      }
    }
    // root cap
    var c0 = [pts[0][0] + (ox || 0), pts[0][1] + (oy || 0), pts[0][2] + (oz || 0)];
    for (var c = 0; c < sides; c++) tri(bag, _m, c0, rings[0][c], rings[0][(c + 1) % sides], rgb);
  }

  /* Scalloped bat-wing membrane with finger struts. sgn = -1 left, +1 right. */
  function batMembrane(bag, T3, sgn, span, hex, strutHex) {
    ensureTmp(T3); _m.identity();
    var rgb = rgbOf(hex), th = 0.006 * span / 0.4;
    var root = [sgn * 0.02, 0, -0.05];
    var tips = [
      [sgn * span * 0.55, 0, -0.13],
      [sgn * span * 1.0, 0, -0.08],
      [sgn * span * 0.92, 0, 0.07],
      [sgn * span * 0.66, 0, 0.13],
      [sgn * span * 0.34, 0, 0.12]
    ];
    var notch = [
      [sgn * span * 0.80, 0, -0.06],
      [sgn * span * 0.84, 0, 0.0],
      [sgn * span * 0.72, 0, 0.08],
      [sgn * span * 0.48, 0, 0.09],
      [sgn * span * 0.16, 0, 0.07]
    ];
    var edge = [tips[0], notch[0], tips[1], notch[1], tips[2], notch[2], tips[3], notch[3], tips[4], notch[4]];
    for (var side = 0; side < 2; side++) {
      var yo = side ? -th : th;
      for (var i = 0; i < edge.length; i++) {
        var a = edge[i], b = edge[(i + 1) % edge.length];
        var A = [root[0], yo, root[2]], B = [a[0], yo, a[2]], C = [b[0], yo, b[2]];
        if (side) tri(bag, _m, A, C, B, rgb); else tri(bag, _m, A, B, C, rgb);
      }
    }
    // rim wall for thickness
    for (var e = 0; e < edge.length; e++) {
      var p = edge[e], q = edge[(e + 1) % edge.length];
      quad(bag, _m, [p[0], th, p[2]], [p[0], -th, p[2]], [q[0], -th, q[2]], [q[0], th, q[2]], rgb);
    }
    // finger-bone struts from wrist/root to each tip, sitting just above the membrane
    for (var f = 0; f < tips.length; f++) {
      var t = tips[f];
      tube(bag, T3, [[root[0], th * 1.6, root[2]], [t[0], th * 1.6, t[2]]], [0.006, 0.003], 4, strutHex);
    }
    // leading arm bone
    tube(bag, T3, [[root[0], th * 1.8, root[2]], [sgn * span * 0.5, th * 2.2, -0.12], [tips[1][0], th * 1.8, tips[1][2]]], [0.009, 0.007, 0.004], 4, strutHex);
  }

  /* =====================================================================
     Rig helpers
     ===================================================================== */
  function makePart(T3, parent, name, x, y, z) {
    var grp = new T3.Group();
    grp.name = name;
    grp.position.set(x || 0, y || 0, z || 0);
    grp.userData.__w4kPart = 1;
    grp.__bag = new Bag();
    parent.add(grp);
    return grp;
  }
  function finishPart(T3, part, mat) {
    var bag = part.__bag;
    if (!bag || !bag.n) { if (bag) part.__bag = null; return null; }
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(bag.p, 3));
    g.setAttribute('color', new T3.Float32BufferAttribute(bag.c, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(bag.u, 2));
    g.computeVertexNormals();
    var mesh = new T3.Mesh(g, mat);
    mesh.name = part.name + '_sculpt4k';
    part.add(mesh);
    part.__bag = null;
    return g;
  }

  var SPECIES_CACHE = Object.create(null);

  function finalizeRig(T3, rig) {
    var mat = getMat(T3);
    var verts = 0, meshes = 0, parts = 0;
    rig.group.traverse(function (o) {
      if (o.userData && o.userData.__w4kPart) {
        parts++;
        var g = finishPart(T3, o, mat);
        if (g) { meshes++; verts += g.attributes.position.count; }
      }
    });
    rig.group.userData.__wildlife4K = 1;
    rig.verts = verts; rig.meshes = meshes; rig.partCount = parts;
    return rig;
  }

  // Rebuild a cached template by cloning the hierarchy (geometry + material shared).
  function instantiate(T3, kind) {
    var tpl = SPECIES_CACHE[kind];
    if (!tpl) {
      var b = SCULPT[kind];
      if (!b) return null;
      tpl = finalizeRig(T3, b(T3));
      SPECIES_CACHE[kind] = tpl;
      U.verts[kind] = tpl.verts; U.meshes[kind] = tpl.meshes; U.parts[kind] = tpl.partCount;
    }
    var g = tpl.group.clone(true);
    var parts = {};
    for (var key in tpl.parts) {
      if (!Object.prototype.hasOwnProperty.call(tpl.parts, key)) continue;
      var src = tpl.parts[key];
      // locate clone by path of child indices
      var path = [], node = src;
      while (node && node !== tpl.group) { path.push(node.parent.children.indexOf(node)); node = node.parent; }
      var cur = g;
      for (var i = path.length - 1; i >= 0 && cur; i--) cur = cur.children[path[i]];
      parts[key] = cur;
    }
    g.userData.parts = parts;
    return { group: g, kind: kind, zone: tpl.zone, flying: tpl.flying, cave: tpl.cave, parts: parts };
  }

  /* ---- small shared detail helpers ---- */
  function eyePair(T3, bag, x, y, z, r, iris) {
    mass(bag, T3, r * 1.35, 0x120e0c, -x, y, z, 1, 1, 0.6, 6, 4);
    mass(bag, T3, r * 1.35, 0x120e0c, x, y, z, 1, 1, 0.6, 6, 4);
    mass(bag, T3, r * 0.62, iris || 0xc8922a, -x - r * 0.25, y + r * 0.3, z - r * 0.55, 1, 1, 0.6, 5, 3);
    mass(bag, T3, r * 0.62, iris || 0xc8922a, x - r * 0.25, y + r * 0.3, z - r * 0.55, 1, 1, 0.6, 5, 3);
  }
  function hoof(T3, bag, h, w, hex) {
    prism(bag, T3, 6, w * 0.9, w, h, hex, 0, -h + h * 0.5, -w * 0.1);
    block(bag, T3, w * 0.12, h * 0.9, w * 1.6, 0x0f0c0a, 0, -h + h * 0.5, -w * 0.1);
  }

  /* =====================================================================
     15 sculpted species
     ===================================================================== */
  var SCULPT = {};

  SCULPT.woolly_mammoth = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_woolly_mammoth';
    var pelage = 0x5a3a22, dark = 0x3b2313, skirt = 0x472c18, ivory = 0xefe6cf, amber = 0xd08a22, nail = 0xcdbf9e, socket = 0x6b5138;
    var body = makePart(T3, g, 'body', 0, 1.45, 0), B = body.__bag;
    mass(B, T3, 0.92, pelage, 0, 0.12, 0.06, 0.80, 0.72, 1.12, 9, 6);
    mass(B, T3, 0.66, dark, 0, 0.64, -0.36, 0.90, 0.58, 0.84, 8, 5);          // high muscular shoulder hump
    block(B, T3, 0.62, 0.22, 0.70, dark, 0, 0.86, -0.30, -0.25, 0, 0);         // hump ridge cap
    mass(B, T3, 0.62, pelage, 0, 0.02, 0.70, 0.84, 0.70, 0.66, 8, 5);            // hindquarters
    block(B, T3, 0.30, 0.16, 1.10, dark, 0, 0.56, 0.42, 0.32, 0, 0);           // sloping hind ridge
    // hanging shaggy wool skirt panels (layered pointed locks)
    for (var s = 0; s < 7; s++) {
      var zz = -0.78 + s * 0.27;
      for (var sd = -1; sd <= 1; sd += 2) {
        var len = 0.62 + ((s * 7) % 3) * 0.08;
        cone(B, T3, 0.13, len, 4, s % 2 ? skirt : dark, sd * 0.70, -0.36 - len / 2 + 0.1, zz, Math.PI, 0, sd * 0.08);
      }
    }
    for (var u = 0; u < 4; u++) cone(B, T3, 0.14, 0.58, 4, skirt, -0.36 + u * 0.24, -0.60, -0.55, Math.PI, 0, 0);
    // spine ridge hair
    for (var r = 0; r < 6; r++) cone(B, T3, 0.05, 0.20, 4, dark, 0, 0.80 - r * 0.05, -0.10 + r * 0.20, -0.2, 0, 0);

    var head = makePart(T3, body, 'head', 0, 0.38, -1.04), Hd = head.__bag;
    mass(Hd, T3, 0.50, pelage, 0, 0.08, -0.22, 0.90, 0.96, 0.88, 8, 6);
    mass(Hd, T3, 0.38, dark, 0, 0.54, -0.18, 0.92, 0.70, 0.82, 8, 5);          // domed cranium
    for (var fc = -2; fc <= 2; fc++) cone(Hd, T3, 0.07, 0.30, 4, dark, fc * 0.12, 0.50, -0.50, 2.5, 0, fc * 0.12); // shaggy forehead crest
    mass(Hd, T3, 0.25, dark, -0.47, 0.06, -0.02, 0.26, 1.10, 0.80, 6, 4);      // small furry ears
    mass(Hd, T3, 0.25, dark, 0.47, 0.06, -0.02, 0.26, 1.10, 0.80, 6, 4);
    block(Hd, T3, 0.16, 0.12, 0.05, 0x0d0a08, -0.34, 0.12, -0.60, 0, -0.5, 0); // recessed eye sockets
    block(Hd, T3, 0.16, 0.12, 0.05, 0x0d0a08, 0.34, 0.12, -0.60, 0, 0.5, 0);
    eyePair(T3, Hd, 0.34, 0.12, -0.62, 0.045, amber);
    // tusk root sockets
    prism(Hd, T3, 7, 0.11, 0.12, 0.16, socket, -0.26, -0.24, -0.56, 1.2, 0, 0);
    prism(Hd, T3, 7, 0.11, 0.12, 0.16, socket, 0.26, -0.24, -0.56, 1.2, 0, 0);

    // 5-segment curved tapered ivory tusks
    function tusk(sgn) {
      var pts = [[0, 0, 0], [sgn * 0.06, -0.22, -0.36], [sgn * 0.16, -0.22, -0.74], [sgn * 0.22, 0.02, -1.02], [sgn * 0.18, 0.34, -1.16], [sgn * 0.10, 0.60, -1.12]];
      tube(Hd, T3, pts, [0.085, 0.076, 0.064, 0.050, 0.032, 0.0], 7, ivory, 0xf7f1e0, sgn * 0.26, -0.26, -0.58);
    }
    tusk(-1); tusk(1);

    // articulated 5-segment trunk with nostrils & twin tips
    var trunk = makePart(T3, head, 'trunk', 0, -0.14, -0.62), Tr = trunk.__bag;
    var trunkMid = makePart(T3, trunk, 'trunkMid', 0, -0.52, -0.11), Tm = trunkMid.__bag;
    tube(Tr, T3, [[0, 0.04, 0.02], [0, -0.26, -0.04], [0, -0.54, -0.11]], [0.20, 0.165, 0.13], 8, pelage);
    for (var rg = 0; rg < 4; rg++) prism(Tr, T3, 8, 0.19 - rg * 0.014, 0.19 - rg * 0.014, 0.035, dark, 0, -0.06 - rg * 0.12, -0.01 - rg * 0.024, 0.15, 0, 0);
    tube(Tm, T3, [[0, 0.02, 0], [0, -0.24, -0.03], [0, -0.46, 0.05], [0, -0.54, 0.16]], [0.125, 0.10, 0.075, 0.06], 8, dark);
    prism(Tm, T3, 5, 0.018, 0.022, 0.05, 0x0c0908, -0.028, -0.56, 0.15, 1.3, 0, 0);  // nostrils
    prism(Tm, T3, 5, 0.018, 0.022, 0.05, 0x0c0908, 0.028, -0.56, 0.15, 1.3, 0, 0);
    cone(Tm, T3, 0.03, 0.10, 4, pelage, 0, -0.52, 0.24, -2.2, 0, 0);                    // twin prehensile tips
    cone(Tm, T3, 0.026, 0.08, 4, pelage, 0, -0.60, 0.17, 3.0, 0, 0);

    function leg(nm, x, y, z, h, front) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      prism(L, T3, 8, front ? 0.25 : 0.23, 0.19, h - 0.12, dark, 0, -(h - 0.12) / 2, 0);
      prism(L, T3, 8, 0.20, 0.23, 0.16, skirt, 0, -h + 0.08, -0.02);           // padded foot
      for (var n = -1; n <= 1; n++) block(L, T3, 0.07, 0.08, 0.05, nail, n * 0.09, -h + 0.07, -0.24);
      for (var lk = 0; lk < 3; lk++) cone(L, T3, 0.06, 0.18, 4, skirt, 0, -0.18 - lk * 0.2, 0.20, Math.PI, 0, 0);
      return l;
    }
    var legFL = leg('legFL', -0.46, 1.05, -0.58, 1.05, true);
    var legFR = leg('legFR', 0.46, 1.05, -0.58, 1.05, true);
    var legBL = leg('legBL', -0.44, 0.96, 0.66, 0.96, false);
    var legBR = leg('legBR', 0.44, 0.96, 0.66, 0.96, false);

    var tail = makePart(T3, body, 'tail', 0, -0.04, 0.98), Tl = tail.__bag;
    prism(Tl, T3, 5, 0.045, 0.032, 0.42, dark, 0, -0.18, 0.06, 0.25, 0, 0);
    for (var tt = -1; tt <= 1; tt++) cone(Tl, T3, 0.035, 0.22, 4, 0x2a180c, tt * 0.03, -0.46, 0.12, Math.PI, 0, tt * 0.2);

    return { group: g, kind: 'woolly_mammoth', zone: 'peaks', flying: false, cave: false,
      parts: { body: body, head: head, trunk: trunk, trunkMid: trunkMid, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  SCULPT.woolly_rhino = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_woolly_rhino';
    var pelage = 0x6a5340, dark = 0x4b392b, plate = 0x5b4634, wool = 0x3f2f23, horn = 0xd9cdb4, hornTip = 0xefe6d2, hoofC = 0x2a231e;
    var body = makePart(T3, g, 'body', 0, 0.96, 0), B = body.__bag;
    mass(B, T3, 0.76, pelage, 0, 0.06, 0.04, 0.76, 0.64, 1.18, 9, 6);            // heavy barrel ribcage
    for (var rb = 0; rb < 4; rb++) block(B, T3, 1.10, 0.05, 0.05, dark, 0, 0.10, -0.30 + rb * 0.22);  // rib ridges
    mass(B, T3, 0.50, dark, 0, 0.44, -0.36, 0.88, 0.54, 0.72, 8, 5);           // neck / shoulder hump
    // thick folded shoulder & haunch hide plates
    // SCU-14 tighten: plates are now rounded folded-hide bulges seated into the barrel, only ~0.03 proud of the silhouette
    for (var sd = -1; sd <= 1; sd += 2) {
      mass(B, T3, 0.27, plate, sd * 0.44, 0.06, -0.40, 0.40, 0.98, 0.96, 7, 4);
      mass(B, T3, 0.25, plate, sd * 0.43, 0.04, 0.50, 0.40, 0.94, 0.96, 7, 4);
      mass(B, T3, 0.30, dark, sd * 0.47, 0.04, -0.08, 0.16, 1.02, 0.16, 6, 4);
    }
    block(B, T3, 0.90, 0.10, 0.08, dark, 0, 0.20, 0.20);                         // fold across back
    for (var wf = 0; wf < 8; wf++) {                                            // shaggy belly wool fringe
      var wz = -0.62 + wf * 0.19;
      cone(B, T3, 0.09, 0.34, 4, wool, -0.40, -0.50, wz, Math.PI, 0, 0.12);
      cone(B, T3, 0.09, 0.34, 4, wool, 0.40, -0.50, wz, Math.PI, 0, -0.12);
    }

    var head = makePart(T3, body, 'head', 0, 0.06, -0.90), Hd = head.__bag;
    mass(Hd, T3, 0.38, pelage, 0, -0.02, -0.24, 0.86, 0.80, 1.10, 8, 5);
    block(Hd, T3, 0.42, 0.32, 0.36, dark, 0, -0.10, -0.58, 0.12, 0, 0);        // squared muzzle
    block(Hd, T3, 0.40, 0.05, 0.16, dark, 0, -0.22, -0.70, 0.25, 0, 0);        // prehensile upper lip
    prism(Hd, T3, 5, 0.03, 0.035, 0.03, 0x0d0a08, -0.14, -0.08, -0.765, 1.57, 0, 0);
    prism(Hd, T3, 5, 0.03, 0.035, 0.03, 0x0d0a08, 0.14, -0.08, -0.765, 1.57, 0, 0);
    cone(Hd, T3, 0.065, 0.24, 4, dark, -0.24, 0.32, -0.08, -0.15, 0, 0.25);    // pointed ears
    cone(Hd, T3, 0.065, 0.24, 4, dark, 0.24, 0.32, -0.08, -0.15, 0, -0.25);
    eyePair(T3, Hd, 0.31, 0.07, -0.28, 0.04, 0x8a5a1c);
    // sweeping flat-bladed front horn with growth ridges + shorter rear horn
    tube(Hd, T3, [[0, 0.10, -0.66], [0, 0.30, -0.74], [0, 0.52, -0.76], [0, 0.72, -0.70], [0, 0.88, -0.60]], [0.12, 0.10, 0.08, 0.05, 0.0], 6, horn, hornTip);
    for (var hr = 0; hr < 3; hr++) prism(Hd, T3, 6, 0.115 - hr * 0.018, 0.118 - hr * 0.018, 0.025, 0xb9ab8e, 0, 0.20 + hr * 0.14, -0.71 - hr * 0.025 + hr * hr * 0.012, -0.3 + hr * 0.15, 0, 0, 1, 1, 0.62);
    tube(Hd, T3, [[0, 0.16, -0.36], [0, 0.32, -0.40], [0, 0.46, -0.42]], [0.085, 0.055, 0.0], 6, horn, hornTip);
    prism(Hd, T3, 6, 0.08, 0.085, 0.022, 0xb9ab8e, 0, 0.26, -0.385, -0.2, 0, 0);

    function leg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      prism(L, T3, 7, 0.17, 0.14, h - 0.10, dark, 0, -(h - 0.10) / 2, 0);
      prism(L, T3, 7, 0.15, 0.17, 0.10, hoofC, 0, -h + 0.05, -0.02);
      for (var t = -1; t <= 1; t++) block(L, T3, 0.08, 0.07, 0.07, 0x5a5048, t * 0.09, -h + 0.04, -0.17);  // 3 toes
      return l;
    }
    var legFL = leg('legFL', -0.36, 0.68, -0.52, 0.68);
    var legFR = leg('legFR', 0.36, 0.68, -0.52, 0.68);
    var legBL = leg('legBL', -0.36, 0.66, 0.56, 0.66);
    var legBR = leg('legBR', 0.36, 0.66, 0.56, 0.66);

    var tail = makePart(T3, body, 'tail', 0, -0.02, 0.84), Tl = tail.__bag;
    prism(Tl, T3, 5, 0.038, 0.026, 0.36, dark, 0, -0.16, 0.05, 0.22, 0, 0);
    cone(Tl, T3, 0.06, 0.16, 4, wool, 0, -0.40, 0.10, Math.PI, 0, 0);
    cone(Tl, T3, 0.04, 0.14, 4, wool, 0.03, -0.39, 0.12, Math.PI, 0, -0.3);

    return { group: g, kind: 'woolly_rhino', zone: 'peaks', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  SCULPT.brown_bear = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_brown_bear';
    var fur = 0x5d3d26, dark = 0x412918, ruff = 0x4e321e, snout = 0x805c40, nose = 0x14100e, claw = 0xd9cfb6;
    var body = makePart(T3, g, 'body', 0, 0.86, 0), B = body.__bag;
    mass(B, T3, 0.56, fur, 0, 0.04, 0.04, 0.84, 0.74, 1.34, 9, 6);             // deep barrel chest
    mass(B, T3, 0.44, dark, 0, 0.38, -0.34, 0.94, 0.58, 0.78, 8, 5);           // broad shoulder hump
    block(B, T3, 0.40, 0.16, 0.40, ruff, 0, 0.60, -0.34, -0.2, 0, 0);
    for (var sd = -1; sd <= 1; sd += 2) for (var rf = 0; rf < 4; rf++) {        // shaggy neck ruff
      // SCU-14 tighten: ruff locks tucked into the shoulder/neck silhouette (bases buried, tips swept back along the cheek)
      var rfy = 0.18 - rf * 0.10;
      cone(B, T3, 0.062, 0.22, 5, ruff, sd * (0.225 + rf * 0.008), rfy + 0.04, -0.575, 2.05, 0, sd * 0.38);
    }
    for (var fh = 0; fh < 10; fh++) {                                          // fur lock tips along belly
      var fz = -0.55 + fh * 0.13;
      cone(B, T3, 0.05, 0.14, 4, dark, ((fh % 2) ? -0.2 : 0.2), -0.40, fz, Math.PI, 0, 0);
    }

    var head = makePart(T3, body, 'head', 0, 0.20, -0.74), Hd = head.__bag;
    mass(Hd, T3, 0.30, fur, 0, 0.02, -0.18, 0.98, 0.90, 0.95, 8, 5);
    prism(Hd, T3, 7, 0.12, 0.17, 0.30, snout, 0, -0.07, -0.46, 1.57, 0, 0);    // tapered snout
    block(Hd, T3, 0.26, 0.10, 0.24, snout, 0, -0.19, -0.44);                    // sculpted jaw
    mass(Hd, T3, 0.07, nose, 0, -0.02, -0.62, 1.15, 0.8, 0.7, 6, 4);           // wet dark nose pad
    block(Hd, T3, 0.012, 0.05, 0.02, 0x3a2a22, 0, -0.07, -0.66);
    for (var es = -1; es <= 1; es += 2) {
      mass(Hd, T3, 0.09, dark, es * 0.22, 0.27, -0.10, 0.9, 1.0, 0.5, 7, 4);   // rounded ears
      mass(Hd, T3, 0.05, snout, es * 0.22, 0.27, -0.13, 0.9, 1.0, 0.3, 6, 3);
    }
    eyePair(T3, Hd, 0.16, 0.08, -0.43, 0.03, 0x6b4318);

    function leg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      prism(L, T3, 7, 0.16, 0.12, h - 0.10, dark, 0, -(h - 0.10) / 2, 0);
      mass(L, T3, 0.13, 0x2a1d14, 0, -h + 0.06, -0.06, 1.05, 0.55, 1.3, 7, 4); // heavy paw
      for (var c = 0; c < 4; c++) {                                            // 4 curved pale claws
        var cx = -0.09 + c * 0.06;
        tube(L, T3, [[cx, -h + 0.06, -0.20], [cx, -h + 0.035, -0.26], [cx, -h + 0.005, -0.29]], [0.018, 0.012, 0.0], 4, claw);
      }
      return l;
    }
    var legFL = leg('legFL', -0.28, 0.62, -0.44, 0.62);
    var legFR = leg('legFR', 0.28, 0.62, -0.44, 0.62);
    var legBL = leg('legBL', -0.28, 0.60, 0.46, 0.60);
    var legBR = leg('legBR', 0.28, 0.60, 0.46, 0.60);

    var tail = makePart(T3, body, 'tail', 0, 0.02, 0.74), Tl = tail.__bag;
    mass(Tl, T3, 0.08, dark, 0, -0.03, 0.05, 1, 0.9, 1.1, 6, 4);

    return { group: g, kind: 'brown_bear', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  /* SCU-14 tighten helpers: faceted-mass outer surface of the boar torso (shoulder + block + hindquarter) */
  function ellTop(cx, cy, cz, rx, ry, rz, x, z) {
    var u = (x - cx) / rx, w = (z - cz) / rz, q = 1 - u * u - w * w;
    return q > 0 ? cy + ry * Math.sqrt(q) : -1e9;
  }
  function ellSide(cx, cy, cz, rx, ry, rz, y, z) {
    var v = (y - cy) / ry, w = (z - cz) / rz, q = 1 - v * v - w * w;
    return q > 0 ? cx + rx * Math.sqrt(q) : 0;
  }
  function boarTop(z) {
    var t = ellTop(0, 0.04, -0.10, 0.32, 0.344, 0.44, 0, z);
    t = Math.max(t, ellTop(0, -0.02, 0.34, 0.2736, 0.2664, 0.342, 0, z));
    // shoulder block 0.50 x 0.30 x 0.50 at (0, 0.10, -0.30) pitched rx=0.25: top face plane
    if (z > -0.56 && z < -0.04) t = Math.max(t, 0.10 + 0.15 * Math.cos(0.25) + (z + 0.30) * Math.sin(0.25) - 0.0);
    return t;
  }
  function boarSide(z, y) {
    var t = ellSide(0, 0.04, -0.10, 0.32, 0.344, 0.44, y, z);
    t = Math.max(t, ellSide(0, -0.02, 0.34, 0.2736, 0.2664, 0.342, y, z));
    return t;
  }

  SCULPT.wild_boar = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_wild_boar';
    var pelage = 0x4a3a2c, bristle = 0x2b211a, ridge = 0x1d1612, snout = 0x5a4636, disc = 0x6e5644, ivory = 0xece2c9, hoofC = 0x17130f;
    var body = makePart(T3, g, 'body', 0, 0.60, 0), B = body.__bag;
    mass(B, T3, 0.40, pelage, 0, 0.04, -0.10, 0.80, 0.86, 1.10, 8, 5);           // muscular shoulders
    mass(B, T3, 0.36, pelage, 0, -0.02, 0.34, 0.76, 0.74, 0.95, 8, 5);           // sloping hindquarters
    block(B, T3, 0.50, 0.30, 0.50, pelage, 0, 0.10, -0.30, 0.25, 0, 0);
    for (var br = 0; br < 11; br++) {                                          // jagged dark dorsal bristle ridge
      var bz = -0.50 + br * 0.10;
      var bh = 0.16 + ((br * 5) % 3) * 0.05 - (br > 6 ? 0.04 : 0);
      // SCU-14 tighten: root seated on the real dorsal surface (shoulder / shoulder block / hindquarter), sunk 0.05 in
      var bTop = boarTop(bz) - 0.05;
      cone(B, T3, 0.05, bh, 4, br % 2 ? ridge : bristle, 0, bTop + bh / 2 * Math.cos(0.35), bz + bh / 2 * Math.sin(0.35), -0.35, 0, ((br % 2) ? 0.12 : -0.12));
    }
    // SCU-14 tighten: flank bristles now point outward + backward, base buried ~0.06 inside the flank surface
    for (var sd = -1; sd <= 1; sd += 2) for (var fl = 0; fl < 5; fl++) {
      var fz = -0.30 + fl * 0.17, fxs = boarSide(fz, -0.02);
      cone(B, T3, 0.036, 0.12, 4, bristle, sd * (fxs - 0.0), -0.02, fz + 0.012, 1.25, 0, -sd * 1.25);
    }

    var head = makePart(T3, body, 'head', 0, 0.02, -0.40), Hd = head.__bag;
    mass(Hd, T3, 0.23, pelage, 0, -0.02, -0.16, 0.88, 0.84, 1.0, 7, 5);
    prism(Hd, T3, 6, 0.085, 0.135, 0.28, snout, 0, -0.08, -0.38, 1.57, 0, 0);  // wedge bristled snout
    prism(Hd, T3, 8, 0.09, 0.09, 0.03, disc, 0, -0.08, -0.525, 1.57, 0, 0);    // flat rooting disc
    prism(Hd, T3, 5, 0.016, 0.018, 0.035, 0x0e0b09, -0.035, -0.075, -0.54, 1.57, 0, 0);
    prism(Hd, T3, 5, 0.016, 0.018, 0.035, 0x0e0b09, 0.035, -0.075, -0.54, 1.57, 0, 0);
    for (var ts = -1; ts <= 1; ts += 2) {
      tube(Hd, T3, [[ts * 0.10, -0.15, -0.42], [ts * 0.14, -0.08, -0.48], [ts * 0.15, 0.02, -0.50], [ts * 0.13, 0.09, -0.47]], [0.030, 0.024, 0.016, 0.0], 5, ivory); // upturned lower tusks
      tube(Hd, T3, [[ts * 0.11, -0.09, -0.36], [ts * 0.15, -0.08, -0.41], [ts * 0.16, -0.03, -0.44]], [0.020, 0.014, 0.0], 5, 0xd8ccae); // upper guards
      cone(Hd, T3, 0.055, 0.17, 4, bristle, ts * 0.15, 0.21, -0.08, -0.15, 0, ts * 0.25);
    }
    eyePair(T3, Hd, 0.16, 0.05, -0.27, 0.026, 0x7a4a18);

    function leg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      prism(L, T3, 6, 0.075, 0.052, h - 0.06, bristle, 0, -(h - 0.06) / 2, 0);
      hoof(T3, L, 0.06, 0.06, hoofC);
      block(L, T3, 0.035, 0.04, 0.03, hoofC, -0.03, -h + 0.10, 0.05);           // dew claws
      block(L, T3, 0.035, 0.04, 0.03, hoofC, 0.03, -h + 0.10, 0.05);
      return l;
    }
    var legFL = leg('legFL', -0.18, 0.42, -0.30, 0.42);
    var legFR = leg('legFR', 0.18, 0.42, -0.30, 0.42);
    var legBL = leg('legBL', -0.18, 0.40, 0.32, 0.40);
    var legBR = leg('legBR', 0.18, 0.40, 0.32, 0.40);

    var tail = makePart(T3, body, 'tail', 0, 0.06, 0.50), Tl = tail.__bag;
    tube(Tl, T3, [[0, 0, 0], [0, -0.08, 0.05], [0.02, -0.16, 0.04], [0, -0.22, 0.09]], [0.026, 0.022, 0.02, 0.018], 5, bristle); // kinked tail
    for (var tu = 0; tu < 3; tu++) cone(Tl, T3, 0.02, 0.09, 4, ridge, (tu - 1) * 0.025, -0.27, 0.10, Math.PI, 0, (tu - 1) * 0.4);

    return { group: g, kind: 'wild_boar', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  SCULPT.eurasian_lynx = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_eurasian_lynx';
    var pelage = 0xb88d5d, spot = 0x6a4b2d, pale = 0xe2d4ba, tuft = 0x1c1612, paw = 0xd8c8aa;
    var body = makePart(T3, g, 'body', 0, 0.64, 0), B = body.__bag;
    mass(B, T3, 0.28, pelage, 0, 0.02, -0.02, 0.72, 0.70, 1.70, 8, 5);           // lithe muscular torso
    mass(B, T3, 0.22, pelage, 0, 0.06, 0.36, 0.80, 0.86, 0.90, 7, 5);            // powerful hindquarters
    mass(B, T3, 0.17, pale, 0, -0.12, -0.10, 0.70, 0.50, 1.50, 7, 4);          // pale belly
    for (var sd = -1; sd <= 1; sd += 2) for (var sp = 0; sp < 9; sp++) {       // mottled flank panels
      var sz = -0.36 + sp * 0.09, sy = 0.02 + ((sp * 3) % 3) * 0.06;
      block(B, T3, 0.015, 0.035, 0.045, spot, sd * 0.205, sy, sz, 0, 0, 0, 0.004);
    }

    var head = makePart(T3, body, 'head', 0, 0.16, -0.46), Hd = head.__bag;
    mass(Hd, T3, 0.16, pelage, 0, 0.02, -0.04, 1.0, 0.92, 0.95, 7, 5);
    block(Hd, T3, 0.12, 0.08, 0.10, pale, 0, -0.05, -0.18);
    mass(Hd, T3, 0.025, 0x3a2620, 0, -0.02, -0.235, 1.2, 0.8, 0.6, 5, 3);
    for (var es = -1; es <= 1; es += 2) {
      for (var ck = 0; ck < 3; ck++) cone(Hd, T3, 0.035, 0.13, 4, ck === 1 ? pale : pelage, es * (0.13 + ck * 0.01), -0.06 - ck * 0.02, -0.06, Math.PI * 0.8, 0, es * (0.9 + ck * 0.1)); // cheek-ruff whiskers
      cone(Hd, T3, 0.06, 0.17, 4, pelage, es * 0.10, 0.20, -0.02, 0, 0, -es * 0.12);   // tall triangular ears
      cone(Hd, T3, 0.018, 0.10, 3, tuft, es * 0.115, 0.32, -0.02, 0, 0, -es * 0.12); // black hair tufts
      for (var wh = 0; wh < 3; wh++) prism(Hd, T3, 3, 0.003, 0.003, 0.16, pale, es * 0.12, -0.05 + wh * 0.015, -0.17, 0, 0, es * 1.45);
    }
    eyePair(T3, Hd, 0.075, 0.05, -0.17, 0.028, 0xd6b038);

    function leg(nm, x, y, z, h, hind) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      if (hind) mass(L, T3, 0.10, pelage, 0, -h * 0.22, 0.02, 0.8, 1.5, 1.0, 6, 4);
      prism(L, T3, 6, hind ? 0.065 : 0.06, 0.05, h - 0.06, pelage, 0, -(h - 0.06) / 2 + (hind ? -0.02 : 0), 0);
      mass(L, T3, 0.075, paw, 0, -h + 0.04, -0.02, 1.15, 0.55, 1.25, 6, 4);    // wide furry snow-paws
      return l;
    }
    var legFL = leg('legFL', -0.13, 0.56, -0.30, 0.56, false);
    var legFR = leg('legFR', 0.13, 0.56, -0.30, 0.56, false);
    var legBL = leg('legBL', -0.14, 0.60, 0.34, 0.60, true);
    var legBR = leg('legBR', 0.14, 0.60, 0.34, 0.60, true);

    var tail = makePart(T3, body, 'tail', 0, 0.10, 0.52), Tl = tail.__bag;
    prism(Tl, T3, 6, 0.05, 0.055, 0.16, pelage, 0, -0.02, 0.07, 1.3, 0, 0);      // bobbed tail
    prism(Tl, T3, 6, 0.045, 0.05, 0.07, tuft, 0, -0.04, 0.17, 1.3, 0, 0);      // black tip

    return { group: g, kind: 'eurasian_lynx', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  SCULPT.scottish_wildcat = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_scottish_wildcat';
    var pelage = 0x7d6a50, dark = 0x2e261e, band = 0x4a3c2c, pale = 0xb5a487, nose = 0x5a3632;
    var body = makePart(T3, g, 'body', 0, 0.46, 0), B = body.__bag;
    mass(B, T3, 0.22, pelage, 0, 0.02, 0, 0.86, 0.84, 1.70, 8, 5);               // stocky Highland tiger silhouette
    block(B, T3, 0.035, 0.03, 0.66, dark, 0, 0.205, 0.0);                       // dark dorsal stripe
    for (var sd = -1; sd <= 1; sd += 2) for (var tb = 0; tb < 6; tb++) {       // sculpted dark tabby flank bands
      block(B, T3, 0.018, 0.20, 0.035, tb % 2 ? band : dark, sd * 0.19, 0.02, -0.30 + tb * 0.12, 0.25 * (tb % 2 ? 1 : -1), 0, 0, 0.005);
    }
    mass(B, T3, 0.14, pale, 0, -0.12, 0, 0.8, 0.5, 1.5, 6, 4);

    var head = makePart(T3, body, 'head', 0, 0.12, -0.36), Hd = head.__bag;
    mass(Hd, T3, 0.14, pelage, 0, 0.02, -0.03, 1.08, 0.92, 0.95, 7, 5);
    mass(Hd, T3, 0.07, pale, -0.05, -0.04, -0.14, 1, 0.8, 0.9, 6, 4);          // broad whiskered muzzle
    mass(Hd, T3, 0.07, pale, 0.05, -0.04, -0.14, 1, 0.8, 0.9, 6, 4);
    mass(Hd, T3, 0.022, nose, 0, -0.02, -0.20, 1.2, 0.8, 0.6, 5, 3);
    for (var es = -1; es <= 1; es += 2) {
      cone(Hd, T3, 0.05, 0.12, 4, pelage, es * 0.09, 0.17, -0.02, 0, 0, -es * 0.15);  // alert ears
      cone(Hd, T3, 0.03, 0.07, 4, pale, es * 0.09, 0.165, -0.035, 0, 0, -es * 0.15);
      block(Hd, T3, 0.02, 0.07, 0.012, dark, es * 0.04, 0.12, -0.12, 0, 0, es * 0.2, 0.003);
      for (var wh = 0; wh < 3; wh++) prism(Hd, T3, 3, 0.003, 0.003, 0.15, pale, es * 0.11, -0.04 + wh * 0.015, -0.15, 0, 0, es * 1.45);
    }
    eyePair(T3, Hd, 0.065, 0.05, -0.15, 0.026, 0x9aa83a);

    function leg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      prism(L, T3, 6, 0.06, 0.048, h - 0.05, pelage, 0, -(h - 0.05) / 2, 0);
      for (var r = 0; r < 2; r++) prism(L, T3, 6, 0.058, 0.058, 0.018, band, 0, -h * 0.35 - r * 0.09, 0);
      mass(L, T3, 0.055, pelage, 0, -h + 0.03, -0.02, 1.1, 0.55, 1.2, 6, 4);
      return l;
    }
    var legFL = leg('legFL', -0.11, 0.38, -0.24, 0.38);
    var legFR = leg('legFR', 0.11, 0.38, -0.24, 0.38);
    var legBL = leg('legBL', -0.12, 0.40, 0.26, 0.40);
    var legBR = leg('legBR', 0.12, 0.40, 0.26, 0.40);

    var tail = makePart(T3, body, 'tail', 0, 0.06, 0.40), Tl = tail.__bag;
    tube(Tl, T3, [[0, 0, 0], [0, -0.04, 0.12], [0, -0.10, 0.26], [0, -0.12, 0.38]], [0.06, 0.062, 0.06, 0.055], 7, pelage); // thick blunt tail
    for (var rg = 0; rg < 4; rg++) prism(Tl, T3, 7, 0.066, 0.066, 0.03, dark, 0, -0.03 - rg * 0.025, 0.08 + rg * 0.085, 1.35, 0, 0); // black rings
    mass(Tl, T3, 0.058, dark, 0, -0.12, 0.40, 1, 1, 0.8, 6, 4);                 // blunt black tip

    return { group: g, kind: 'scottish_wildcat', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  function deerLeg(T3, g, nm, x, y, z, h, pelage, hoofC, w) {
    var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
    prism(L, T3, 6, w * 1.25, w * 0.85, h * 0.5, pelage, 0, -h * 0.25, 0.01);    // upper jointed leg
    mass(L, T3, w * 0.95, pelage, 0, -h * 0.5, 0, 1, 0.9, 1, 6, 4);              // joint
    prism(L, T3, 6, w * 0.7, w * 0.6, h * 0.44, pelage, 0, -h * 0.74, 0);        // cannon bone
    hoof(T3, L, h * 0.08, w * 0.75, hoofC);
    return l;
  }

  SCULPT.red_deer = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_red_deer';
    var pelage = 0x8f5634, mane = 0x5e3822, pale = 0xdccfb4, ant = 0xb8a382, antTip = 0xd8ccb0, hoofC = 0x1f1a16;
    var body = makePart(T3, g, 'body', 0, 0.98, 0), B = body.__bag;
    mass(B, T3, 0.44, pelage, 0, 0.04, -0.02, 0.68, 0.66, 1.50, 9, 6);           // slender ribcage
    mass(B, T3, 0.32, pelage, 0, 0.04, 0.50, 0.74, 0.78, 0.80, 8, 5);            // haunches
    mass(B, T3, 0.20, pale, 0, 0.04, 0.66, 0.85, 0.95, 0.45, 7, 4);            // bright pale-buff rump patch
    prism(B, T3, 7, 0.14, 0.21, 0.60, pelage, 0, 0.34, -0.58, 0.42, 0, 0);       // graceful arched neck
    for (var mn = 0; mn < 5; mn++) cone(B, T3, 0.05, 0.20, 4, mane, 0, 0.16 + mn * 0.0 - mn * 0.09, -0.70 + mn * 0.045, Math.PI * 0.95, 0, 0); // shaggy winter throat mane

    var head = makePart(T3, body, 'head', 0, 0.64, -0.74), Hd = head.__bag;
    mass(Hd, T3, 0.17, pelage, 0, 0.02, -0.06, 0.85, 0.84, 1.15, 7, 5);
    prism(Hd, T3, 6, 0.06, 0.10, 0.26, pelage, 0, -0.03, -0.26, 1.65, 0, 0);
    mass(Hd, T3, 0.045, hoofC, 0, -0.045, -0.39, 1.1, 0.8, 0.7, 6, 4);
    for (var es = -1; es <= 1; es += 2) {
      cone(Hd, T3, 0.055, 0.20, 4, pelage, es * 0.15, 0.16, 0.02, -0.1, 0, es * 0.9);  // alert ears
      cone(Hd, T3, 0.032, 0.14, 4, pale, es * 0.155, 0.16, 0.005, -0.1, 0, es * 0.9);
    }
    eyePair(T3, Hd, 0.12, 0.06, -0.14, 0.026, 0x3a2414);

    // majestic 10-point royal stag antler rack (5 points per side)
    function antler(nm, sgn) {
      var a = makePart(T3, head, nm, sgn * 0.08, 0.15, -0.02), A = a.__bag;
      prism(A, T3, 6, 0.034, 0.040, 0.07, ant, 0, 0.03, 0);                     // pedicle
      tube(A, T3, [[0, 0.05, 0], [sgn * 0.10, 0.24, 0.05], [sgn * 0.22, 0.44, 0.10], [sgn * 0.32, 0.64, 0.12], [sgn * 0.38, 0.84, 0.08]], [0.036, 0.030, 0.025, 0.020, 0.0], 6, ant, antTip);
      tube(A, T3, [[sgn * 0.06, 0.14, 0.02], [sgn * 0.08, 0.16, -0.12], [sgn * 0.09, 0.26, -0.24]], [0.022, 0.015, 0.0], 5, ant, antTip); // brow tine
      tube(A, T3, [[sgn * 0.15, 0.32, 0.07], [sgn * 0.19, 0.36, -0.08], [sgn * 0.20, 0.46, -0.18]], [0.020, 0.014, 0.0], 5, ant, antTip); // bez tine
      tube(A, T3, [[sgn * 0.26, 0.52, 0.11], [sgn * 0.30, 0.58, -0.02], [sgn * 0.31, 0.68, -0.10]], [0.018, 0.012, 0.0], 5, ant, antTip); // trez tine
      tube(A, T3, [[sgn * 0.35, 0.74, 0.10], [sgn * 0.30, 0.86, 0.18], [sgn * 0.27, 0.96, 0.22]], [0.017, 0.011, 0.0], 5, ant, antTip); // crown back point
      for (var pr = 0; pr < 3; pr++) prism(A, T3, 6, 0.04 - pr * 0.004, 0.041 - pr * 0.004, 0.012, 0x8e7a5c, sgn * (0.04 + pr * 0.06), 0.12 + pr * 0.11, 0.02 + pr * 0.03);
      return a;
    }
    var antlerL = antler('antlerL', -1);
    var antlerR = antler('antlerR', 1);

    var legFL = deerLeg(T3, g, 'legFL', -0.18, 0.86, -0.42, 0.86, pelage, hoofC, 0.06);
    var legFR = deerLeg(T3, g, 'legFR', 0.18, 0.86, -0.42, 0.86, pelage, hoofC, 0.06);
    var legBL = deerLeg(T3, g, 'legBL', -0.18, 0.88, 0.46, 0.88, pelage, hoofC, 0.062);
    var legBR = deerLeg(T3, g, 'legBR', 0.18, 0.88, 0.46, 0.88, pelage, hoofC, 0.062);

    var tail = makePart(T3, body, 'tail', 0, 0.06, 0.64), Tl = tail.__bag;
    cone(Tl, T3, 0.055, 0.18, 5, pale, 0, -0.06, 0.05, 2.75, 0, 0);

    return { group: g, kind: 'red_deer', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, antlerL: antlerL, antlerR: antlerR, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  SCULPT.aurochs = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_aurochs';
    var pelage = 0x261f1b, stripe = 0xc9b99a, horn = 0xe6dcc4, tip = 0x1a1614, muzzle = 0x4a3d33;
    var body = makePart(T3, g, 'body', 0, 1.06, 0), B = body.__bag;
    mass(B, T3, 0.68, pelage, 0, 0.06, 0.06, 0.80, 0.74, 1.26, 9, 6);
    mass(B, T3, 0.54, pelage, 0, 0.38, -0.38, 0.92, 0.66, 0.78, 8, 5);           // massive humped shoulders
    block(B, T3, 0.50, 0.18, 0.60, pelage, 0, 0.66, -0.36, -0.15, 0, 0);
    block(B, T3, 0.09, 0.05, 1.40, stripe, 0, 0.60, 0.06);                      // pale dorsal spine stripe
    for (var dw = 0; dw < 3; dw++) block(B, T3, 0.06, 0.30 - dw * 0.05, 0.20, pelage, 0, -0.50, -0.62 + dw * 0.22); // hanging dewlap
    prism(B, T3, 7, 0.24, 0.30, 0.40, pelage, 0, 0.22, -0.74, 1.2, 0, 0);        // thick neck

    var head = makePart(T3, body, 'head', 0, 0.24, -0.86), Hd = head.__bag;
    mass(Hd, T3, 0.34, pelage, 0, 0.02, -0.20, 0.88, 0.86, 1.06, 8, 5);
    block(Hd, T3, 0.34, 0.26, 0.26, muzzle, 0, -0.08, -0.48);
    mass(Hd, T3, 0.19, muzzle, 0, -0.10, -0.58, 1.0, 0.75, 0.6, 7, 4);
    prism(Hd, T3, 5, 0.035, 0.04, 0.03, tip, -0.10, -0.08, -0.69, 1.57, 0, 0); // flared nostrils
    prism(Hd, T3, 5, 0.035, 0.04, 0.03, tip, 0.10, -0.08, -0.69, 1.57, 0, 0);
    mass(Hd, T3, 0.20, 0x3a2e25, 0, 0.25, -0.20, 1.1, 0.5, 0.8, 6, 4);         // shaggy brow tuft
    for (var es = -1; es <= 1; es += 2) cone(Hd, T3, 0.06, 0.20, 4, pelage, es * 0.32, 0.16, -0.12, 0, 0, es * 1.3);
    eyePair(T3, Hd, 0.25, 0.08, -0.30, 0.036, 0x5a3a1a);
    // sweeping curved ivory bull horns with black tips
    for (var hs = -1; hs <= 1; hs += 2) {
      tube(Hd, T3, [[hs * 0.26, 0.20, -0.20], [hs * 0.46, 0.22, -0.22], [hs * 0.60, 0.30, -0.32], [hs * 0.62, 0.42, -0.48], [hs * 0.56, 0.54, -0.62]], [0.07, 0.058, 0.046, 0.032, 0.0], 7, horn, tip);
      for (var hg = 0; hg < 3; hg++) prism(Hd, T3, 7, 0.066 - hg * 0.006, 0.067 - hg * 0.006, 0.014, 0xc9bc9e, hs * (0.34 + hg * 0.08), 0.215 + hg * 0.012, -0.21 - hg * 0.004, 0, 0, hs * 1.45);
    }

    function leg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z), L = l.__bag;
      prism(L, T3, 7, 0.14, 0.10, h - 0.10, pelage, 0, -(h - 0.10) / 2, 0);
      hoof(T3, L, 0.10, 0.105, tip);
      return l;
    }
    var legFL = leg('legFL', -0.34, 0.82, -0.50, 0.82);
    var legFR = leg('legFR', 0.34, 0.82, -0.50, 0.82);
    var legBL = leg('legBL', -0.34, 0.80, 0.54, 0.80);
    var legBR = leg('legBR', 0.34, 0.80, 0.54, 0.80);

    var tail = makePart(T3, body, 'tail', 0, 0.04, 0.82), Tl = tail.__bag;
    prism(Tl, T3, 5, 0.034, 0.024, 0.56, pelage, 0, -0.26, 0.05, 0.18, 0, 0);
    for (var tt = -1; tt <= 1; tt++) cone(Tl, T3, 0.035, 0.22, 4, tip, tt * 0.025, -0.62, 0.11, Math.PI, 0, tt * 0.25);

    return { group: g, kind: 'aurochs', zone: 'glen', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  SCULPT.giant_irish_elk = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_giant_irish_elk';
    var pelage = 0x6e4a2c, neck = 0x4a2e1a, ruff = 0xd9cdb2, ant = 0xbca986, antEdge = 0xd6c9ab, hoofC = 0x1d1814;
    var body = makePart(T3, g, 'body', 0, 1.22, 0), B = body.__bag;
    mass(B, T3, 0.52, pelage, 0, 0.04, 0.02, 0.70, 0.70, 1.50, 9, 6);
    mass(B, T3, 0.36, pelage, 0, 0.34, -0.44, 0.80, 0.70, 0.70, 8, 5);           // elevated shoulder withers
    block(B, T3, 0.30, 0.16, 0.34, neck, 0, 0.60, -0.44);
    prism(B, T3, 7, 0.17, 0.26, 0.70, neck, 0, 0.50, -0.62, 0.55, 0, 0);       // dark-russet neck
    for (var rf = 0; rf < 4; rf++) cone(B, T3, 0.06, 0.22, 4, ruff, 0, 0.30 - rf * 0.10, -0.80 + rf * 0.05, Math.PI * 0.95, 0, 0); // pale throat ruff

    var head = makePart(T3, body, 'head', 0, 0.86, -0.86), Hd = head.__bag;
    mass(Hd, T3, 0.19, pelage, 0, 0.02, -0.08, 0.84, 0.84, 1.2, 7, 5);
    prism(Hd, T3, 6, 0.07, 0.11, 0.28, pelage, 0, -0.04, -0.30, 1.62, 0, 0);
    mass(Hd, T3, 0.05, hoofC, 0, -0.06, -0.44, 1.1, 0.8, 0.7, 6, 4);
    for (var es = -1; es <= 1; es += 2) cone(Hd, T3, 0.06, 0.22, 4, pelage, es * 0.16, 0.16, 0.02, -0.1, 0, es * 0.9);
    eyePair(T3, Hd, 0.13, 0.06, -0.16, 0.028, 0x3a2414);

    // wide sculpted palmate antler shovels with 6 radiating sharp tines per side
    // SCU-14 tighten: beams sweep outward then BACKWARD and UPWARD; curved palmate shovels cupped over the back
    // with tines sweeping upward along the shovel rim (classic megaceros sweep). Curve built from tube/prism segments
    // so the shovel follows one smooth arc instead of a flat sideways slab.
    function bez(p0, p1, p2, t) {
      var u = 1 - t;
      return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2]];
    }
    function palmate(nm, sgn) {
      var a = makePart(T3, head, nm, sgn * 0.09, 0.16, -0.02), A = a.__bag;
      prism(A, T3, 6, 0.04, 0.048, 0.10, ant, 0, 0.04, 0);                                   // burr / pedicle
      // main beam: out, then sweeping back and up
      var b0 = [0, 0.07, 0], b1 = [sgn * 0.22, 0.20, 0.02], b2 = [sgn * 0.36, 0.34, 0.22];
      var beam = [], brad = [];
      for (var bi = 0; bi <= 4; bi++) { beam.push(bez(b0, b1, b2, bi / 4)); brad.push(0.046 - bi * 0.004); }
      tube(A, T3, beam, brad, 6, ant);
      // brow tine forward
      tube(A, T3, [[sgn * 0.08, 0.14, 0.0], [sgn * 0.10, 0.16, -0.16], [sgn * 0.10, 0.26, -0.30]], [0.026, 0.016, 0.0], 5, ant, antEdge);
      // curved palmate shovel: stations along a backward + upward arc, each a flattened lens across the palm
      var s0 = [sgn * 0.34, 0.32, 0.20], s1 = [sgn * 0.50, 0.40, 0.60], s2 = [sgn * 0.44, 0.66, 1.02];
      var N = 9, st = [];
      for (var i = 0; i <= N; i++) {
        var t = i / N, c = bez(s0, s1, s2, t);
        var ca = bez(s0, s1, s2, Math.max(0, t - 0.05)), cb = bez(s0, s1, s2, Math.min(1, t + 0.05));
        var tx = cb[0] - ca[0], ty = cb[1] - ca[1], tz = cb[2] - ca[2];
        var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        // palm width axis: mostly lateral, perpendicular to tangent
        var wx = sgn, wy = 0, wz = 0;
        var d = wx * tx + wy * ty + wz * tz; wx -= d * tx; wy -= d * ty; wz -= d * tz;
        var wl = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1; wx /= wl; wy /= wl; wz /= wl;
        // palm normal = tangent x width
        var nx = ty * wz - tz * wy, ny = tz * wx - tx * wz, nz = tx * wy - ty * wx;
        // gentle cup: outer half of the palm curls upward
        var hw = 0.07 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 1.05));
        var th = 0.026 - 0.008 * t;
        st.push({ c: c, t: [tx, ty, tz], w: [wx, wy, wz], n: [nx, ny, nz], hw: hw, th: th });
      }
      function P(S, sw, sn, along) {
        // point on station: sw across width (-1..1), sn across thickness, along offset along tangent
        var cup = 0.05 * sw * sw * S.hw / 0.2;   // cupped rim lifts toward the normal
        return [S.c[0] + S.w[0] * sw * S.hw + S.n[0] * (sn * S.th + cup) + S.t[0] * (along || 0),
                S.c[1] + S.w[1] * sw * S.hw + S.n[1] * (sn * S.th + cup) + S.t[1] * (along || 0),
                S.c[2] + S.w[2] * sw * S.hw + S.n[2] * (sn * S.th + cup) + S.t[2] * (along || 0)];
      }
      ensureTmp(T3); _m.identity();
      var rgbA = rgbOf(ant), rgbE = rgbOf(antEdge);
      for (var k = 0; k < N; k++) {
        var A0 = st[k], A1 = st[k + 1];
        var col = (k >= N - 2) ? rgbE : rgbA;
        for (var sd = -1; sd <= 1; sd += 2) {   // two cupped halves, inner (-w) and outer (+w)
          var q0i = P(A0, 0, 1), q0o = P(A0, sd, 1), q1o = P(A1, sd, 1), q1i = P(A1, 0, 1);
          var b0i = P(A0, 0, -1), b0o = P(A0, sd, -1), b1o = P(A1, sd, -1), b1i = P(A1, 0, -1);
          quad(A, _m, q0i, q0o, q1o, q1i, col);
          quad(A, _m, b0i, b1i, b1o, b0o, col);
          quad(A, _m, q0o, b0o, b1o, q1o, col);   // rim
        }
      }
      // root + tip caps
      var S0 = st[0], SN = st[N];
      quad(A, _m, P(S0, -1, 1), P(S0, -1, -1), P(S0, 1, -1), P(S0, 1, 1), rgbA);
      quad(A, _m, P(SN, -1, 1), P(SN, 1, 1), P(SN, 1, -1), P(SN, -1, -1), rgbE);
      // upward-sweeping tines along the shovel rim: outer rim (back edge), tip, inner/front rim
      var tines = [
        [2, 1, 0.22], [4, 1, 0.30], [6, 1, 0.30], [8, 1, 0.26],
        [9, 0.2, 0.28], [7, -1, 0.22], [5, -1, 0.18]
      ];
      for (var ti = 0; ti < tines.length; ti++) {
        var S = st[tines[ti][0]], sw = tines[ti][1], tl2 = tines[ti][2];
        var r0 = P(S, sw * 0.92, 0), r1 = P(S, sw * 1.0, 0);
        var dirx = (r1[0] - S.c[0]), diry = (r1[1] - S.c[1]), dirz = (r1[2] - S.c[2]);
        if (sw === 0.2) { dirx = S.t[0]; diry = S.t[1]; dirz = S.t[2]; }
        var dl = Math.sqrt(dirx * dirx + diry * diry + dirz * dirz) || 1; dirx /= dl; diry /= dl; dirz /= dl;
        // sweep upward: blend outward direction with world up
        var ux = dirx * 0.55, uy = diry * 0.55 + 0.85, uz = dirz * 0.55 + 0.15;
        var ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul;
        tube(A, T3, [
          [r0[0], r0[1], r0[2]],
          [r0[0] + (dirx * 0.35 + ux * 0.65) * tl2 * 0.5, r0[1] + (diry * 0.35 + uy * 0.65) * tl2 * 0.5, r0[2] + (dirz * 0.35 + uz * 0.65) * tl2 * 0.5],
          [r0[0] + ux * tl2, r0[1] + uy * tl2 + tl2 * 0.15, r0[2] + uz * tl2]
        ], [0.034, 0.02, 0.0], 5, ant, antEdge);
      }
      return a;
    }
    var antlerL = palmate('antlerL', -1);
    var antlerR = palmate('antlerR', 1);

    var legFL = deerLeg(T3, g, 'legFL', -0.24, 1.08, -0.52, 1.08, pelage, hoofC, 0.07);
    var legFR = deerLeg(T3, g, 'legFR', 0.24, 1.08, -0.52, 1.08, pelage, hoofC, 0.07);
    var legBL = deerLeg(T3, g, 'legBL', -0.24, 1.10, 0.58, 1.10, pelage, hoofC, 0.072);
    var legBR = deerLeg(T3, g, 'legBR', 0.24, 1.10, 0.58, 1.10, pelage, hoofC, 0.072);

    var tail = makePart(T3, body, 'tail', 0, 0.08, 0.80), Tl = tail.__bag;
    cone(Tl, T3, 0.07, 0.22, 5, ruff, 0, -0.08, 0.06, 2.75, 0, 0);

    return { group: g, kind: 'giant_irish_elk', zone: 'glen', flying: false, cave: false,
      parts: { body: body, head: head, antlerL: antlerL, antlerR: antlerR, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail } };
  };

  /* ---- bird shared helpers ---- */
  function birdLegs(T3, bag, x, y, z, len, hex, webbed, talon) {
    for (var sd = -1; sd <= 1; sd += 2) {
      prism(bag, T3, 5, 0.011, 0.011, len, hex, sd * x, y - len / 2, z);
      if (webbed) {
        block(bag, T3, 0.05, 0.008, 0.07, hex, sd * x, y - len, z - 0.03, 0, 0, 0, 0.002);
      } else {
        for (var t = -1; t <= 1; t++) cone(bag, T3, 0.007, 0.05, 3, talon || hex, sd * x + t * 0.014, y - len, z - 0.035, -1.57 + (talon ? 0.5 : 0), t * 0.3, 0);
        cone(bag, T3, 0.006, 0.035, 3, talon || hex, sd * x, y - len, z + 0.025, 1.57, 0, 0);
      }
    }
  }
  function layeredWing(T3, bag, sgn, span, chord, cols, primaries, slots) {
    // cols: [covert, secondary, primary]; layered tiers from front to back
    block(bag, T3, span * 0.62, 0.030, chord * 0.55, cols[0], sgn * span * 0.31, 0.012, -chord * 0.18, 0, 0, 0, 0.008);   // leading-edge coverts
    for (var sN = 0; sN < 5; sN++)                                                                                   // secondary tier
      feather(bag, T3, chord * 0.62, chord * 0.16, 0.012, cols[1], sgn * span * (0.08 + sN * 0.11), 0.004 - sN * 0.001, chord * 0.02, 0, sgn * 0.08, 0);
    for (var pN = 0; pN < primaries; pN++) {                                                                         // primary tier, swept back
      var px = span * (0.62 + pN * 0.085);
      var plen = chord * (0.95 - pN * 0.06) * (slots ? 1.0 : 0.9);
      feather(bag, T3, plen, chord * (slots ? 0.11 : 0.15), 0.011, cols[2], sgn * px, -0.004, -chord * 0.10 + pN * 0.012, 0, -sgn * (0.35 + pN * 0.12), 0, cols[3]);
    }
    if (slots) for (var sl = 0; sl < primaries - 1; sl++) {                                                          // slotted wingtip gaps read as dark notches
      block(bag, T3, span * 0.012, 0.012, chord * 0.30, 0x1a120c, sgn * span * (0.665 + sl * 0.085), -0.002, chord * 0.55, 0, -sgn * (0.4 + sl * 0.12), 0, 0.002);
    }
  }

  /* SCU-14 polish: golden eagle wing gets a thicker, gently arched airfoil - a cambered leading-edge arm
     (rounded top, flatter underside) that rises in a shallow dihedral arc from root to tip, so the wing
     reads as a solid wing from the front instead of a flat plank. Lives inside the wing part: same draw call. */
  function eagleAirfoil(T3, bag, sgn, span, chord, hex, darkHex) {
    var N = 8, secs = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var x = sgn * span * (0.02 + 0.80 * t);
      var arch = 0.004 + 0.012 * Math.sin(t * Math.PI * 0.5) + 0.004 * t;   // shallow arc, underside sunk into the feather plane          // gentle upward arc toward the tip
      var th = 0.056 * (1 - 0.55 * t) + 0.012;                             // thick at root, thinner at tip
      var lead = -chord * 0.47, trail = -chord * 0.47 + chord * (0.42 - 0.12 * t);
      secs.push({ x: x, y: arch, th: th, lead: lead, trail: trail });
    }
    ensureTmp(T3); _m.identity();
    var rgb = rgbOf(hex), rgbD = rgbOf(darkHex);
    function prof(S) {
      // 6-point airfoil profile in the y/z plane: rounded leading edge, cambered top, flatter bottom
      var m = (S.lead + S.trail) / 2;
      return [
        [S.y - S.th * 0.10, S.lead],
        [S.y + S.th * 0.95, S.lead + (m - S.lead) * 0.45],
        [S.y + S.th * 0.70, m + (S.trail - m) * 0.35],
        [S.y + S.th * 0.05, S.trail],
        [S.y - S.th * 0.55, m + (S.trail - m) * 0.35],
        [S.y - S.th * 0.70, S.lead + (m - S.lead) * 0.45]
      ];
    }
    for (var k = 0; k < N; k++) {
      var P0 = prof(secs[k]), P1 = prof(secs[k + 1]);
      for (var e = 0; e < 6; e++) {
        var e2 = (e + 1) % 6;
        var a = [secs[k].x, P0[e][0], P0[e][1]], b = [secs[k].x, P0[e2][0], P0[e2][1]];
        var c = [secs[k + 1].x, P1[e2][0], P1[e2][1]], d = [secs[k + 1].x, P1[e][0], P1[e][1]];
        var col = (e === 3 || e === 4) ? rgbD : rgb;
        if (sgn > 0) quad(bag, _m, a, d, c, b, col); else quad(bag, _m, a, b, c, d, col);
      }
    }
    var PE = prof(secs[N]), cx = secs[N].x, cy = secs[N].y, cz = (secs[N].lead + secs[N].trail) / 2;
    for (var q = 0; q < 6; q++) {
      var q2 = (q + 1) % 6;
      var A = [cx, cy, cz], B = [cx, PE[q][0], PE[q][1]], C = [cx, PE[q2][0], PE[q2][1]];
      if (sgn > 0) tri(bag, _m, A, B, C, rgbD); else tri(bag, _m, A, C, B, rgbD);
    }
  }

  SCULPT.golden_eagle = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_golden_eagle';
    var brown = 0x4e3521, darkB = 0x372415, nape = 0xc6983e, tip = 0x241810, beak = 0xe2b62e, cere = 0xe6c84a, eye = 0x6b4a16;
    var body = makePart(T3, g, 'body', 0, 0, 0), B = body.__bag;
    mass(B, T3, 0.22, brown, 0, 0, 0, 0.78, 0.64, 1.55, 8, 5);
    for (var fN = 0; fN < 6; fN++) feather(B, T3, 0.20, 0.07, 0.012, fN % 2 ? brown : darkB, -0.10 + fN * 0.04, 0.10, -0.10, 0.25, 0, 0); // layered back feathers
    for (var lg = -1; lg <= 1; lg += 2) {                                                                      // feathered leg-feathers
      prism(B, T3, 6, 0.05, 0.035, 0.16, darkB, lg * 0.09, -0.15, 0.06, 0.3, 0, 0);
      cone(B, T3, 0.045, 0.08, 5, brown, lg * 0.09, -0.22, 0.10, Math.PI, 0, 0);
      for (var tl = -1; tl <= 1; tl++) tube(B, T3, [[lg * 0.09 + tl * 0.02, -0.24, 0.02], [lg * 0.09 + tl * 0.026, -0.27, -0.03], [lg * 0.09 + tl * 0.03, -0.26, -0.07]], [0.010, 0.007, 0.0], 4, cere, 0x2a2218); // curved golden talons
    }

    var head = makePart(T3, body, 'head', 0, 0.06, -0.34), Hd = head.__bag;
    mass(Hd, T3, 0.13, brown, 0, 0.02, -0.08, 0.92, 0.88, 1.08, 7, 5);
    for (var hk = -2; hk <= 2; hk++) cone(Hd, T3, 0.022, 0.13, 4, nape, hk * 0.035, 0.06, 0.02, 1.9, 0, hk * 0.15); // golden-nape hackles
    prism(Hd, T3, 6, 0.045, 0.05, 0.05, cere, 0, 0.0, -0.20, 1.57, 0, 0);                                        // cere
    tube(Hd, T3, [[0, 0.01, -0.21], [0, -0.005, -0.29], [0, -0.05, -0.34], [0, -0.09, -0.33]], [0.04, 0.032, 0.02, 0.0], 5, beak, 0x2a2218); // hooked beak
    block(Hd, T3, 0.05, 0.02, 0.08, beak, 0, -0.035, -0.25);
    eyePair(T3, Hd, 0.095, 0.05, -0.13, 0.024, eye);

    function wing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.15, 0.05, -0.04);
      layeredWing(T3, w.__bag, sgn, 1.05, 0.40, [brown, darkB, darkB, tip], 5, true);
      eagleAirfoil(T3, w.__bag, sgn, 1.05, 0.40, brown, darkB);
      return w;
    }
    var wingL = wing('wingL', -1);
    var wingR = wing('wingR', 1);

    var tail = makePart(T3, body, 'tail', 0, 0.02, 0.32), Tl = tail.__bag;
    for (var tf = -3; tf <= 3; tf++) feather(Tl, T3, 0.40 - Math.abs(tf) * 0.02, 0.075, 0.012, tf % 2 ? darkB : 0x3f2c1b, tf * 0.055, 0, 0, 0, tf * 0.10, 0, 0x6a5636); // fanned barred tail

    return { group: g, kind: 'golden_eagle', zone: 'peaks', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail } };
  };

  SCULPT.pigeon = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_pigeon';
    var grey = 0x7d8590, dark = 0x2f343b, emerald = 0x2f7a5e, violet = 0x6a4a8a, beak = 0x3a3430, cereC = 0xe8e4dc, foot = 0xc26a5a;
    var body = makePart(T3, g, 'body', 0, 0, 0), B = body.__bag;
    mass(B, T3, 0.125, grey, 0, 0, 0.01, 0.80, 0.78, 1.38, 8, 5);
    mass(B, T3, 0.09, 0x8b939e, 0, -0.03, -0.09, 0.9, 0.85, 0.8, 7, 4);        // plump breast
    birdLegs(T3, B, 0.04, -0.08, 0.02, 0.07, foot, false);

    var head = makePart(T3, body, 'head', 0, 0.08, -0.15), Hd = head.__bag;
    prism(Hd, T3, 8, 0.056, 0.072, 0.05, emerald, 0, -0.03, -0.01);             // iridescent neck ring
    prism(Hd, T3, 8, 0.062, 0.058, 0.03, violet, 0, -0.065, -0.005);
    mass(Hd, T3, 0.068, grey, 0, 0.05, -0.02, 1, 0.95, 1.05, 7, 5);
    cone(Hd, T3, 0.018, 0.07, 5, beak, 0, 0.03, -0.10, -1.57, 0, 0);
    mass(Hd, T3, 0.022, cereC, 0, 0.045, -0.075, 1.1, 0.7, 0.9, 5, 3);         // white beak cere
    eyePair(T3, Hd, 0.05, 0.06, -0.05, 0.014, 0xc8642a);

    function wing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.085, 0.02, 0), Wb = w.__bag;
      layeredWing(T3, Wb, sgn, 0.36, 0.20, [grey, grey, 0x5d6570, dark], 4, false);
      block(Wb, T3, 0.22, 0.012, 0.022, dark, sgn * 0.17, 0.022, 0.05, 0, 0, 0, 0.003);  // twin black wing-bars
      block(Wb, T3, 0.20, 0.012, 0.020, dark, sgn * 0.16, 0.020, 0.10, 0, 0, 0, 0.003);
      return w;
    }
    var wingL = wing('wingL', -1);
    var wingR = wing('wingR', 1);

    var tail = makePart(T3, body, 'tail', 0, 0, 0.17), Tl = tail.__bag;
    for (var tf = -2; tf <= 2; tf++) feather(Tl, T3, 0.18, 0.04, 0.01, grey, tf * 0.03, 0, 0, 0, tf * 0.06, 0, dark); // dark tail band

    return { group: g, kind: 'pigeon', zone: 'skeleton_castle', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail } };
  };

  SCULPT.robin = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_robin';
    var brown = 0x6f543e, red = 0xc8401e, belly = 0xe2dccd, beak = 0x26221e, wingC = 0x5e4733;
    var body = makePart(T3, g, 'body', 0, 0, 0), B = body.__bag;
    mass(B, T3, 0.095, brown, 0, 0, 0.01, 0.90, 0.86, 1.18, 8, 5);             // round songbird body
    mass(B, T3, 0.078, red, 0, -0.012, -0.055, 0.88, 0.84, 0.70, 7, 5);        // vivid brick-red breast
    mass(B, T3, 0.066, belly, 0, -0.042, 0.045, 0.8, 0.65, 0.8, 6, 4);         // white belly
    birdLegs(T3, B, 0.028, -0.07, 0.01, 0.06, 0x3a2c22, false);

    var head = makePart(T3, body, 'head', 0, 0.06, -0.10), Hd = head.__bag;
    mass(Hd, T3, 0.058, brown, 0, 0.02, -0.01, 1, 0.98, 1, 7, 5);
    mass(Hd, T3, 0.046, red, 0, 0.012, -0.04, 0.95, 0.9, 0.6, 6, 4);           // red face shield
    cone(Hd, T3, 0.012, 0.06, 4, beak, 0, 0.01, -0.085, -1.57, 0, 0);          // delicate dark beak
    eyePair(T3, Hd, 0.04, 0.035, -0.045, 0.013, 0x0c0a08);                     // bright bead eyes

    function wing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.075, 0.01, 0);
      layeredWing(T3, w.__bag, sgn, 0.20, 0.13, [brown, wingC, wingC, 0x3e2e22], 4, false);
      return w;
    }
    var wingL = wing('wingL', -1);
    var wingR = wing('wingR', 1);

    var tail = makePart(T3, body, 'tail', 0, 0.01, 0.11), Tl = tail.__bag;
    for (var tf = -1; tf <= 1; tf++) feather(Tl, T3, 0.14, 0.034, 0.009, 0x3f3026, tf * 0.026, 0.02, 0, -0.35, tf * 0.08, 0); // upright dark tail

    return { group: g, kind: 'robin', zone: 'clansman', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail } };
  };

  SCULPT.crow = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_crow';
    var black = 0x1c1e26, sheen = 0x262c3e, wingC = 0x16181f, beak = 0x121316, leg = 0x1a1a1c;
    var body = makePart(T3, g, 'body', 0, 0, 0), B = body.__bag;
    mass(B, T3, 0.12, black, 0, 0, 0, 0.80, 0.76, 1.50, 8, 5);                 // sleek glossy blue-black feathering
    for (var sh = 0; sh < 4; sh++) feather(B, T3, 0.14, 0.05, 0.01, sheen, -0.06 + sh * 0.04, 0.075, -0.08, 0.2, 0, 0);
    birdLegs(T3, B, 0.035, -0.08, 0.02, 0.07, leg, false);

    var head = makePart(T3, body, 'head', 0, 0.06, -0.17), Hd = head.__bag;
    mass(Hd, T3, 0.07, sheen, 0, 0.02, -0.02, 0.95, 0.95, 1.05, 7, 5);
    prism(Hd, T3, 5, 0.012, 0.034, 0.13, beak, 0, 0.005, -0.13, -1.57, 0, 0);  // heavy chiseled corvid beak
    block(Hd, T3, 0.03, 0.012, 0.05, beak, 0, -0.012, -0.10);
    for (var bs = -1; bs <= 1; bs += 2) cone(Hd, T3, 0.012, 0.05, 3, 0x0a0a0c, bs * 0.012, 0.012, -0.085, -2.2, 0, bs * 0.3); // bristle ridge
    eyePair(T3, Hd, 0.05, 0.04, -0.05, 0.013, 0x2a2420);

    function wing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.085, 0.02, 0);
      layeredWing(T3, w.__bag, sgn, 0.42, 0.20, [black, sheen, wingC, 0x0c0d11], 5, true);
      return w;
    }
    var wingL = wing('wingL', -1);
    var wingR = wing('wingR', 1);

    var tail = makePart(T3, body, 'tail', 0, 0, 0.18), Tl = tail.__bag;
    for (var tf = -2; tf <= 2; tf++) feather(Tl, T3, 0.22 - Math.abs(tf) * 0.015, 0.04, 0.01, wingC, tf * 0.03, 0, 0, 0, tf * 0.12, 0); // fanned black tail

    return { group: g, kind: 'crow', zone: 'black_castle', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail } };
  };

  SCULPT.seagull = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_seagull';
    var white = 0xf2f2ef, grey = 0x9fa9b3, tip = 0x22262b, beak = 0xe8b824, spot = 0xc93b24;
    var body = makePart(T3, g, 'body', 0, 0, 0), B = body.__bag;
    mass(B, T3, 0.135, white, 0, -0.01, 0, 0.78, 0.72, 1.56, 8, 5);
    mass(B, T3, 0.11, grey, 0, 0.05, 0.02, 0.78, 0.40, 1.30, 7, 4);            // pale-grey mantle
    birdLegs(T3, B, 0.04, -0.085, 0.02, 0.07, beak, true);                     // webbed yellow feet

    var head = makePart(T3, body, 'head', 0, 0.06, -0.21), Hd = head.__bag;
    mass(Hd, T3, 0.075, white, 0, 0.02, -0.03, 1, 0.98, 1.05, 7, 5);
    tube(Hd, T3, [[0, 0.005, -0.09], [0, 0.0, -0.17], [0, -0.02, -0.21], [0, -0.04, -0.215]], [0.024, 0.02, 0.012, 0.0], 5, beak); // hooked yellow beak
    mass(Hd, T3, 0.013, spot, 0, -0.022, -0.175, 1, 0.8, 0.8, 5, 3);          // red lower-mandible spot
    eyePair(T3, Hd, 0.055, 0.04, -0.06, 0.014, 0xd8d2a0);

    function wing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.095, 0.02, -0.01), Wb = w.__bag;
      layeredWing(T3, Wb, sgn, 0.62, 0.22, [grey, grey, grey, tip], 5, false);
      for (var sp = 0; sp < 3; sp++) mass(Wb, T3, 0.014, white, sgn * (0.50 + sp * 0.045), 0.012, 0.06 + sp * 0.02, 1, 0.4, 1, 5, 3); // black-and-white spotted wingtips
      block(Wb, T3, 0.14, 0.014, 0.05, tip, sgn * 0.56, 0.004, 0.02, 0, -sgn * 0.2, 0, 0.003);
      return w;
    }
    var wingL = wing('wingL', -1);
    var wingR = wing('wingR', 1);

    var tail = makePart(T3, body, 'tail', 0, 0, 0.22), Tl = tail.__bag;
    for (var tf = -2; tf <= 2; tf++) feather(Tl, T3, 0.18, 0.045, 0.01, white, tf * 0.034, 0, 0, 0, tf * 0.07, 0);

    return { group: g, kind: 'seagull', zone: 'beach', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail } };
  };

  SCULPT.cave_bat = function (T3) {
    var g = new T3.Group(); g.name = 'wildlife_cave_bat';
    var fur = 0x3a2a20, furLt = 0x4c382a, wingCol = 0x3a2c30, strut = 0x1e1614, earCol = 0x4b3a34, eye = 0xb87a24, claw = 0x8a7a66;
    var body = makePart(T3, g, 'body', 0, 0, 0), B = body.__bag;
    mass(B, T3, 0.085, fur, 0, 0, 0, 0.82, 0.86, 1.24, 7, 5);                  // dark-umber furry body
    for (var fz = 0; fz < 6; fz++) cone(B, T3, 0.014, 0.04, 3, fz % 2 ? furLt : fur, -0.04 + fz * 0.016, 0.07, -0.02 + (fz % 3) * 0.03, -0.3, 0, 0);
    for (var hs = -1; hs <= 1; hs += 2) {                                      // tiny hanging hind claws
      prism(B, T3, 4, 0.008, 0.008, 0.06, fur, hs * 0.03, -0.06, 0.09, 0.5, 0, 0);
      tube(B, T3, [[hs * 0.03, -0.085, 0.105], [hs * 0.032, -0.11, 0.10], [hs * 0.03, -0.125, 0.085]], [0.006, 0.004, 0.0], 3, claw);
    }

    var head = makePart(T3, body, 'head', 0, 0.03, -0.11), Hd = head.__bag;
    mass(Hd, T3, 0.062, fur, 0, 0, -0.02, 1, 0.95, 1, 7, 5);
    block(Hd, T3, 0.03, 0.045, 0.012, earCol, 0, 0.02, -0.08, -0.2, 0, 0, 0.004);   // pointed leaf-nose
    cone(Hd, T3, 0.012, 0.03, 3, earCol, 0, 0.05, -0.082, -0.2, 0, 0);
    for (var es = -1; es <= 1; es += 2) {
      cone(Hd, T3, 0.028, 0.11, 4, earCol, es * 0.04, 0.085, -0.01, 0, 0, -es * 0.24);  // tall ears
      block(Hd, T3, 0.018, 0.02, 0.012, fur, es * 0.052, 0.075, -0.012, 0, 0, -es * 0.24, 0.003); // notch
      cone(Hd, T3, 0.012, 0.06, 3, 0x6a524a, es * 0.038, 0.075, -0.02, 0, 0, -es * 0.24);
    }
    eyePair(T3, Hd, 0.032, 0.01, -0.072, 0.012, eye);

    var wingL = makePart(T3, body, 'wingL', -0.06, 0.02, 0);
    batMembrane(wingL.__bag, T3, -1, 0.40, wingCol, strut);
    var wingR = makePart(T3, body, 'wingR', 0.06, 0.02, 0);
    batMembrane(wingR.__bag, T3, 1, 0.40, wingCol, strut);

    var tail = makePart(T3, body, 'tail', 0, -0.02, 0.11), Tl = tail.__bag;
    // tail membrane between hind legs
    feather(Tl, T3, 0.08, 0.08, 0.006, wingCol, 0, 0, 0.0);

    return { group: g, kind: 'cave_bat', zone: 'cave', flying: true, cave: true,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail } };
  };

  /* =====================================================================
     Sparse density + spawn wrapping + rebuild of pre-hook mobs
     ===================================================================== */
  var CAP1 = { woolly_mammoth: 1, woolly_rhino: 1, golden_eagle: 1, brown_bear: 1, wild_boar: 1, eurasian_lynx: 1, scottish_wildcat: 1, aurochs: 1, giant_irish_elk: 1 };
  var SPACING = 18, SURF_MS = 5000, CAVE_MS = 6000;
  var lastSurf = -1e15, lastCave = -1e15;
  var api = null;

  function nowMs() {
    try { if (WIN.performance && WIN.performance.now) return WIN.performance.now(); } catch (_) {}
    return Date.now();
  }

  function applyCaps() {
    var c = api.caps;
    if (c) {
      c.total = 8; c.cave = 2; c.peaks = 2; c.forest = 2; c.glen = 2;
      c.skel_castle = 2; c.clansman = 2; c.black_castle = 2; c.beach = 2;
    }
    var sp = api.species;
    if (sp && sp.length) for (var i = 0; i < sp.length; i++) {
      var s = sp[i];
      if (!s) continue;
      s.cap = CAP1[s.kind] ? 1 : 2;
    }
  }

  function tooClose(x, z, skip) {
    var list = api.active;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || r === skip || !r.group) continue;
      var dx = r.group.position.x - x, dz = r.group.position.z - z;
      if (dx * dx + dz * dz < SPACING * SPACING) return true;
    }
    return false;
  }

  function kindCount(kind) {
    var n = 0, list = api.active;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].kind === kind) n++;
    return n;
  }
  function kindCap(kind) {
    var sp = api.species;
    if (sp) for (var i = 0; i < sp.length; i++) if (sp[i] && sp[i].kind === kind) return sp[i].cap;
    return 2;
  }

  function stamp(rec) {
    if (rec && rec.group) {
      rec.group.userData.__wildlife4K = 1;
      rec.__wildlife4K = 1;
    }
  }

  function wrapSpawn() {
    var orig = api.spawn;
    if (typeof orig !== 'function' || orig.__w4k) return;
    var wrapped = function (kind, x, y, z, opts) {
      var force = !!(opts && opts.force);
      var isCave = kind === 'cave_bat';
      if (!force) {
        var t = nowMs();
        if (api.active.length >= ((api.caps && api.caps.total) || 8)) { U.rejectedCap++; return null; }
        if (kindCount(kind) >= kindCap(kind)) { U.rejectedCap++; return null; }
        if (t - (isCave ? lastCave : lastSurf) < (isCave ? CAVE_MS : SURF_MS)) { U.rejectedInterval++; return null; }
        if (tooClose(x, z, null)) { U.rejectedSpacing++; return null; }
      }
      var rec = orig.call(api, kind, x, y, z, opts);
      if (rec) {
        stamp(rec);
        U.spawned4K++;
        if (isCave) lastCave = nowMs(); else lastSurf = nowMs();
      }
      return rec;
    };
    wrapped.__w4k = 1;
    wrapped.__orig = orig;
    api.spawn = wrapped;
  }

  function removeRec(rec) {
    var idx = api.active.indexOf(rec);
    if (idx < 0) return;
    if (rec.group && rec.group.parent) rec.group.parent.remove(rec.group);
    api.active.splice(idx, 1);
    U.trimmed++;
  }

  function rebuildRec(rec, T3) {
    if (!rec || !rec.group || !SCULPT[rec.kind]) return;
    var built = instantiate(T3, rec.kind);
    if (!built) return;
    var old = rec.group;
    built.group.position.copy(old.position);
    built.group.rotation.copy(old.rotation);
    built.group.scale.copy(old.scale);
    built.group.userData.__wildlife335 = 1;
    built.group.userData.kind = rec.kind;
    built.group.userData.zone = rec.zone;
    if (old.parent) old.parent.add(built.group);
    if (old.parent) old.parent.remove(old);
    rec.group = built.group;
    rec.parts = built.parts;
    stamp(rec);
    U.rebuilt++;
  }

  function settleExisting(T3) {
    var list = api.active;
    // 1. every mob uses the 4K sculpt
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r && r.group && !(r.group.userData && r.group.userData.__wildlife4K)) {
        try { rebuildRec(r, T3); } catch (e) { ERR('rebuild', e); }
      } else stamp(r);
    }
    // 2. trim to sparse caps + spacing (keep earliest spawned)
    for (var j = 0; j < list.length; j++) {
      var a = list[j];
      if (!a) continue;
      var over = list.length > 8;
      var kc = 0;
      for (var q = 0; q <= j; q++) if (list[q] && list[q].kind === a.kind) kc++;
      var crowded = false;
      for (var p = 0; p < j; p++) {
        var b = list[p];
        if (!b || !b.group || !a.group) continue;
        var dx = b.group.position.x - a.group.position.x, dz = b.group.position.z - a.group.position.z;
        if (dx * dx + dz * dz < SPACING * SPACING) { crowded = true; break; }
      }
      if (over || kc > kindCap(a.kind) || crowded) { removeRec(a); j--; }
    }
  }

  /* =====================================================================
     Sonic Screwdriver freeze: lock position, keep limb animation alive
     ===================================================================== */
  function isFrozen(rec) {
    if (rec.frozen || rec.sonicFrozen) return true;
    var ud = rec.group && rec.group.userData;
    return !!(ud && (ud.sonicFrozen || ud.frozen));
  }

  function freezePass() {
    var list = api.active;
    var n = list.length;
    if (!n) { U.frozenNow = 0; return; }
    var frozenCount = 0;
    for (var i = 0; i < n; i++) {
      var rec = list[i];
      if (!rec || !rec.group) continue;
      if (isFrozen(rec)) {
        frozenCount++;
        if (!rec.__w4kLock) {
          rec.__w4kLock = 1;
          rec.__w4kX = rec.group.position.x; rec.__w4kY = rec.group.position.y; rec.__w4kZ = rec.group.position.z;
          rec.__w4kRY = rec.group.rotation.y;
          rec.__w4kRZ = rec.group.rotation.z;
          U.freezeLocks++;
        }
        rec.group.position.set(rec.__w4kX, rec.__w4kY, rec.__w4kZ);
        rec.group.rotation.y = rec.__w4kRY;
        rec.homeX = rec.__w4kX; rec.homeY = rec.__w4kY; rec.homeZ = rec.__w4kZ;
      } else if (rec.__w4kLock) {
        rec.__w4kLock = 0;
        U.unfreezes++;
      }
    }
    U.frozenNow = frozenCount;
  }

  var rafOn = false;
  function loop() {
    if (!rafOn) return;
    WIN.requestAnimationFrame(loop);
    if ((typeof started !== 'undefined' && !started) || (typeof paused !== 'undefined' && paused) || (typeof SET !== 'undefined' && SET && SET.noMobs)) return;
    try { freezePass(); } catch (e) { ERR('freeze', e); }
  }

  /* =====================================================================
     Hookup
     ===================================================================== */
  function hook() {
    var a = WIN.__scottishWildlife335;
    if (!a || !a.builders || !a.active) return false;
    var T3 = null;
    try { T3 = (typeof THREE !== 'undefined') ? THREE : (WIN.THREE || null); } catch (_) { T3 = WIN.THREE || null; }
    if (!T3) return false;
    api = a;
    for (var k in SCULPT) {
      if (Object.prototype.hasOwnProperty.call(SCULPT, k)) {
        (function (kind) { api.builders[kind] = function (T) { return instantiate(T || T3, kind); }; })(k);
      }
    }
    applyCaps();
    wrapSpawn();
    settleExisting(T3);
    U.hooked = 1; U.on = 1;
    if (!rafOn && typeof WIN.requestAnimationFrame === 'function') { rafOn = true; WIN.requestAnimationFrame(loop); }
    return true;
  }

  U.stats = function () {
    var byKind = {}, total = 0, k4 = 0;
    if (api && api.active) {
      total = api.active.length;
      for (var i = 0; i < total; i++) {
        var r = api.active[i];
        if (!r) continue;
        byKind[r.kind] = (byKind[r.kind] || 0) + 1;
        if (r.group && r.group.userData && r.group.userData.__wildlife4K) k4++;
      }
    }
    var caps = null, speciesCaps = {};
    if (api) {
      caps = api.caps;
      if (api.species) for (var s = 0; s < api.species.length; s++) speciesCaps[api.species[s].kind] = api.species[s].cap;
    }
    return {
      on: U.on, off: U.off, hooked: U.hooked, err: U.err, grain: U.grain,
      total: total, using4K: k4, byKind: byKind, caps: caps, speciesCaps: speciesCaps,
      spacing: SPACING, surfaceMs: SURF_MS, caveMs: CAVE_MS,
      rebuilt: U.rebuilt, trimmed: U.trimmed, spawned4K: U.spawned4K,
      rejectedSpacing: U.rejectedSpacing, rejectedInterval: U.rejectedInterval, rejectedCap: U.rejectedCap,
      frozenNow: U.frozenNow, freezeLocks: U.freezeLocks, unfreezes: U.unfreezes,
      verts: U.verts, meshes: U.meshes, parts: U.parts
    };
  };
  U.build = function (kind, T3) { return instantiate(T3 || (typeof THREE !== 'undefined' ? THREE : WIN.THREE), kind); };
  U.freezePass = freezePass;

  if (!hook()) {
    var tries = 0;
    var iv = WIN.setInterval(function () {
      tries++;
      if (isOff()) { WIN.clearInterval(iv); U.off = 1; return; }
      if (hook() || tries > 200) WIN.clearInterval(iv);
    }, 250);
  }
})(typeof window !== 'undefined' ? window : globalThis);
