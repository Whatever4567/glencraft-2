
(function glxHandsArms4k365(W) {
  'use strict';
  if (!W || W.__handsArms365Loaded) return;
  W.__handsArms365Loaded = true;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  function lsOff() { try { return !!(W.localStorage && W.localStorage.getItem('glen_nohandsarms365') === '1'); } catch (_) { return false; } }
  function isOff() { return /[?&]noHandsArms365(=1)?(&|$)/i.test(qs) || !!W.__noHandsArms365 || lsOff(); }

  var S = {
    ver: '1.2.365', on: 0, armsUpgraded: 0, tardisArmsUpgraded: 0, meshesRetextured: 0, nailsRetextured: 0, sleevesFitted: 0, sculptHands: 0, sculptTardisHands: 0, sculptMeshes: 0,
    guardRuns: 0, dupHidden: 0, staleHidden: 0, bareHidden: 0, lastSel: -1, lastWinner: '', gripFound: 0,
    addHooked: 0, gripHooked: 0, err: null, restored: 0
  };

  function ERR(where, e) { if (!S.err) S.err = where + ': ' + String((e && e.message) || e).slice(0, 160); }
  function T3() { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; }
  function getSelId() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }
  function getHeld() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }

  /* ======================= procedural 4K-grade textures (generated once) ======================= */
  function rng(seed) { var x = seed | 0; return function () { x = (x * 1664525 + 1013904223) | 0; return ((x >>> 8) & 0xffffff) / 0x1000000; }; }
  function clamp8(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }
  function hash2(x, y, s) { var h = ((x * 374761393) ^ (y * 668265263) ^ (s * 2246822519)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  function fbm(x, y, s, oct) { var t = 0, amp = 0.5, f = 1, n = 0; for (var i = 0; i < oct; i++) { t += vnoise(x * f, y * f, s + i * 17) * amp; n += amp; amp *= 0.5; f *= 2; } return t / n; }

  function makeTex(T, w, h, data, srgb) {
    var t;
    if (typeof T.DataTexture === 'function') {
      t = new T.DataTexture(data, w, h, T.RGBAFormat);
    } else {
      return null;
    }
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.anisotropy = 4;
    if (srgb) { try { if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; } catch (_) {} }
    t.flipY = false;
    t.needsUpdate = true;
    return t;
  }

  var TEX = null;
  function buildTextures(T) {
    if (TEX) return TEX;
    var out = {};
    var i, x, y, k, n, N;

    /* ---- Highland skin albedo 2048 UHD + bump 2048 + roughness 1024 ---- */
    N = 2048;
    var PS = N / 1024;
    var sa = new Uint8Array(N * N * 4), sb = new Uint8Array(N * N * 4);
    var R = rng(3651);
    // pore field stored for bump
    for (y = 0; y < N; y++) {
      for (x = 0; x < N; x++) {
        k = (y * N + x) * 4;
        var u = x / N, v = y / N;
        var mott = fbm(u * 6, v * 6, 11, 4) - 0.5;
        var warm = fbm(u * 2.2 + 3, v * 2.2, 23, 3) - 0.5;
        // base synced to FP_ArmSkin_v4 warm tanned Highland skin #ab7656, lifted slightly toward golden-rosy
        var r = 171 + mott * 16 + warm * 10;
        var g = 118 + mott * 12 + warm * 4;
        var b = 86 + mott * 9 - warm * 4;
        // subcutaneous rosy warmth in broad patches
        var rosy = Math.max(0, fbm(u * 3.1, v * 3.1, 41, 3) - 0.55) * 2.2;
        r += rosy * 14; g -= rosy * 2; b += rosy * 2;
        // fine pore micro-grain
        var pg = hash2(x, y, 7);
        var pore = 0;
        if (pg > 0.93) pore = 1;
        var grain = (hash2(x, y, 9) - 0.5) * 7;
        r += grain; g += grain * 0.85; b += grain * 0.7;
        if (pore) { r -= 26; g -= 21; b -= 16; }
        // light forearm hairs: short thin diagonal strokes
        var hx = Math.floor(x / (7 * PS)), hy = Math.floor(y / (23 * PS));
        var hs = hash2(hx, hy, 55);
        if (hs > 0.80) {
          var lx = (x % (7 * PS)) / PS - 3, ly = (y % (23 * PS)) / PS - 11;
          var slope = (hash2(hx, hy, 56) - 0.5) * 0.5;
          if (Math.abs(lx - ly * slope) < 0.55 && Math.abs(ly) < 8) { r -= 22; g -= 17; b -= 12; }
        }
        // outdoor sun freckles, sparse
        var fx = Math.floor(x / (26 * PS)), fy = Math.floor(y / (26 * PS));
        if (hash2(fx, fy, 77) > 0.86) {
          var cx = (fx + hash2(fx, fy, 78)) * 26 * PS, cy = (fy + hash2(fx, fy, 79)) * 26 * PS;
          var dd = (x - cx) * (x - cx) + (y - cy) * (y - cy);
          if (dd < 5.5 * PS * PS) { r -= 14; g -= 16; b -= 12; }
        }
        // subtle cool-blue forearm veins: thin branching curves running along v
        var vein = Math.sin(v * 18.0 + Math.sin(u * 9.0) * 1.6 + fbm(u * 4, v * 4, 91, 2) * 3.0);
        var vein2 = Math.sin(v * 11.0 - u * 7.0 + 1.3);
        var vw = 0;
        if (Math.abs(vein) < 0.045) vw = 1 - Math.abs(vein) / 0.045;
        if (Math.abs(vein2) < 0.03 && fbm(u * 5, v * 5, 93, 2) > 0.5) vw = Math.max(vw, 0.7 * (1 - Math.abs(vein2) / 0.03));
        if (vw > 0) { r -= vw * 10; g -= vw * 5; b += vw * 9; }
        // knuckle crease bands and finger-joint wrinkles: horizontal fine lines at intervals along v
        var band = (v * 9.0) % 1.0;
        if (band < 0.035 || band > 0.975) {
          var cw = 0.55 + 0.45 * Math.sin(u * 40.0);
          r -= 13 * cw; g -= 10 * cw; b -= 8 * cw;
        } else if (band < 0.06) { r += 5; g += 4; b += 3; }
        // tendon shading: soft longitudinal ridges along v
        var tend = Math.sin(u * 6.2831 * 3.0);
        r += tend * 3.5; g += tend * 2.5; b += tend * 2;
        // wrist AO band near v ~ 0.0/1.0 edges where bracer cuff meets wrist (texture repeats; soft darkening at tile edges)
        var edge = Math.min(v, 1 - v);
        if (edge < 0.045) { var ao = (1 - edge / 0.045); r -= ao * 26; g -= ao * 22; b -= ao * 18; }
        sa[k] = clamp8(r); sa[k + 1] = clamp8(g); sa[k + 2] = clamp8(b); sa[k + 3] = 255;
        var hgt = 150 + mott * 18 + grain * 1.2 - (pore ? 70 : 0);
        if (band < 0.035 || band > 0.975) hgt -= 22;
        hgt += tend * 6;
        sb[k] = sb[k + 1] = sb[k + 2] = clamp8(hgt); sb[k + 3] = 255;
      }
    }
    out.skinMap = makeTex(T, N, N, sa, true);
    out.skinBump = makeTex(T, N, N, sb, false);

    N = 1024;
    var sr = new Uint8Array(N * N * 4);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      var rv = 214 + (fbm(x / N * 8, y / N * 8, 5, 3) - 0.5) * 26 + (hash2(x, y, 3) - 0.5) * 8;
      sr[k] = sr[k + 1] = sr[k + 2] = clamp8(rv); sr[k + 3] = 255;
    }
    out.skinRough = makeTex(T, N, N, sr, false);

    /* ---- nail texture 1024 ---- */
    N = 1024;
    var na = new Uint8Array(N * N * 4);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      var nu = x / N, nv = y / N;
      // rosy translucent nail bed
      var nr = 196, ng = 138, nb = 124;
      var mottle = (fbm(nu * 5, nv * 5, 61, 3) - 0.5) * 10;
      nr += mottle; ng += mottle * 0.8; nb += mottle * 0.8;
      // fine longitudinal ridges
      var ridge = Math.sin(nu * 6.2831 * 28.0) * 2.2;
      nr += ridge; ng += ridge; nb += ridge;
      // pale lunula half-moon at base (nv near 0)
      var lx2 = (nu - 0.5) * 2.0, ly2 = nv * 2.6;
      var ld = Math.sqrt(lx2 * lx2 + ly2 * ly2);
      if (ld < 0.70) { var lw = (0.70 - ld) / 0.70; nr += lw * 58; ng += lw * 78; nb += lw * 74; }
      // ivory free edge at tip (nv near 1)
      if (nv > 0.82) { var ew = (nv - 0.82) / 0.18; nr += ew * 58; ng += ew * 86; nb += ew * 80; }
      // darkened cuticle rim at base
      if (nv < 0.09) { var cwk = 1 - nv / 0.09; nr -= cwk * 80; ng -= cwk * 66; nb -= cwk * 56; }
      // side fold shadow
      var sideD = Math.min(nu, 1 - nu);
      if (sideD < 0.07) { var sw = 1 - sideD / 0.07; nr -= sw * 28; ng -= sw * 24; nb -= sw * 20; }
      na[k] = clamp8(nr); na[k + 1] = clamp8(ng); na[k + 2] = clamp8(nb); na[k + 3] = 255;
    }
    out.nailMap = makeTex(T, N, N, na, true);

    /* ---- oiled leather bracer 2048 UHD albedo + bump, 1024 roughness ---- */
    N = 2048;
    var PL = N / 1024;
    var la = new Uint8Array(N * N * 4), lb = new Uint8Array(N * N * 4);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      var lu = x / N, lv = y / N;
      // pebble grain via cellular distance
      var gx = x / (9 * PL), gy = y / (9 * PL);
      var ix = Math.floor(gx), iy = Math.floor(gy);
      var best = 9, second = 9;
      for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
        var px = ix + ox + hash2(ix + ox, iy + oy, 101), py = iy + oy + hash2(ix + ox, iy + oy, 102);
        var dx = px - gx, dy = py - gy, d0 = Math.sqrt(dx * dx + dy * dy);
        if (d0 < best) { second = best; best = d0; } else if (d0 < second) second = d0;
      }
      var pebble = Math.min(1, best * 1.25);
      var crack = Math.max(0, 1 - (second - best) * 5.0);
      var wear = fbm(lu * 4, lv * 4, 131, 4) - 0.5;
      // dark mahogany oiled leather synced to FP_BracerLeather (deep brown, not black)
      var lr = 78 + wear * 22 + pebble * 16 - crack * 26;
      var lg = 42 + wear * 13 + pebble * 9 - crack * 16;
      var lbv = 24 + wear * 8 + pebble * 5 - crack * 9;
      // oil sheen broad variation
      var oil = fbm(lu * 1.7, lv * 1.7, 141, 3) - 0.5;
      lr += oil * 12; lg += oil * 7; lbv += oil * 4;
      // burnished dark edges at top and bottom of the strip
      var ev = Math.min(lv, 1 - lv);
      if (ev < 0.06) { var bw = 1 - ev / 0.06; lr -= bw * 26; lg -= bw * 16; lbv -= bw * 9; }
      // embossed Celtic knotwork border along cuffs: interlaced bands near lv 0.12 and 0.88
      var knot = 0;
      var borders = [0.12, 0.88];
      for (var bi = 0; bi < 2; bi++) {
        var dv = (lv - borders[bi]) * 1024;
        var waveA = Math.sin(lu * 6.2831 * 12.0) * 16;
        var waveB = Math.sin(lu * 6.2831 * 12.0 + Math.PI) * 16;
        if (Math.abs(dv - waveA) < 3.2 || Math.abs(dv - waveB) < 3.2) knot = 1;
        if (Math.abs(Math.abs(dv) - 24) < 1.6) knot = 1;
      }
      if (knot) { lr += 26; lg += 15; lbv += 8; }
      // double-row waxed saddle stitching: pairs of dashed stitches near lv 0.2 and 0.8
      var st = 0;
      var rows = [0.19, 0.215, 0.785, 0.81];
      for (var ri = 0; ri < 4; ri++) {
        var sd = Math.abs(lv - rows[ri]) * 1024;
        var dash = ((lu * 96) % 1.0);
        if (sd < 2.4 && dash > 0.22 && dash < 0.78) st = 1;
      }
      if (st) { lr = 168; lg = 132; lbv = 82; }
      // laced seam detail on underside around lu ~ 0.5: cross lacing
      var du = Math.abs(lu - 0.5) * 1024;
      if (du < 34) {
        var cz = ((lv * 40) % 1.0);
        var diag1 = Math.abs(du - (cz - 0.5) * 60) < 2.2;
        var diag2 = Math.abs(du + (cz - 0.5) * 60) < 2.2;
        if (diag1 || diag2) { lr = 120; lg = 80; lbv = 46; }
        if (du > 30 && du < 33) { lr -= 20; lg -= 12; lbv -= 6; }
      }
      la[k] = clamp8(lr); la[k + 1] = clamp8(lg); la[k + 2] = clamp8(lbv); la[k + 3] = 255;
      var lh = 120 + pebble * 50 - crack * 60 + (knot ? 40 : 0) + (st ? 34 : 0) + wear * 10;
      lb[k] = lb[k + 1] = lb[k + 2] = clamp8(lh); lb[k + 3] = 255;
    }
    out.leatherMap = makeTex(T, N, N, la, true);
    out.leatherBump = makeTex(T, N, N, lb, false);
    N = 1024;
    var lrg = new Uint8Array(N * N * 4);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      var lrv = 150 + (fbm(x / N * 10, y / N * 10, 151, 3) - 0.5) * 40;
      lrg[k] = lrg[k + 1] = lrg[k + 2] = clamp8(lrv); lrg[k + 3] = 255;
    }
    out.leatherRough = makeTex(T, N, N, lrg, false);

    /* ---- Scottish linen sleeve 2048 UHD albedo + 1024 bump ---- */
    N = 2048;
    var PW = N / 1024;
    var wa = new Uint8Array(N * N * 4);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      var wu = x / N, wv = y / N;
      // plain weave cross-hatch with slubs
      var tx = Math.sin(x * 6.2831 / (6.0 * PW)), ty = Math.sin(y * 6.2831 / (6.0 * PW));
      var over = ((Math.floor(x / (6 * PW)) + Math.floor(y / (6 * PW))) & 1) ? tx : ty;
      var slub = (fbm(wu * 30, wv * 3, 171, 2) - 0.5) * 14 + (fbm(wu * 3, wv * 30, 173, 2) - 0.5) * 14;
      var fold = Math.sin(wu * 6.2831 * 4.0 + fbm(wu * 2, wv * 2, 175, 3) * 2.0);
      // #c4b596 weathered Scottish linen
      var wr = 196 + over * 9 + slub + fold * 9;
      var wg = 181 + over * 8 + slub * 0.9 + fold * 8;
      var wb = 150 + over * 7 + slub * 0.8 + fold * 7;
      var fib = (hash2(x, y, 181) - 0.5) * 8;
      wr += fib; wg += fib; wb += fib;
      // rolled cuff edge shadow and stitched hem near bottom edge
      if (wv > 0.90 && wv < 0.935) { wr -= 22; wg -= 20; wb -= 17; }
      if (wv >= 0.945 && wv < 0.965 && ((wu * 80) % 1) > 0.3 && ((wu * 80) % 1) < 0.7) { wr -= 30; wg -= 26; wb -= 20; }
      wa[k] = clamp8(wr); wa[k + 1] = clamp8(wg); wa[k + 2] = clamp8(wb); wa[k + 3] = 255;
    }
    out.linenMap = makeTex(T, N, N, wa, true);
    N = 1024;
    var PB = N / 512;
    var wbmp = new Uint8Array(N * N * 4);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      k = (y * N + x) * 4;
      var bx = Math.sin(x * 6.2831 / (3.0 * PB)), by = Math.sin(y * 6.2831 / (3.0 * PB));
      var bh = 128 + (((Math.floor(x / (3 * PB)) + Math.floor(y / (3 * PB))) & 1) ? bx : by) * 34 + (hash2(x, y, 191) - 0.5) * 10;
      wbmp[k] = wbmp[k + 1] = wbmp[k + 2] = clamp8(bh); wbmp[k + 3] = 255;
    }
    out.linenBump = makeTex(T, N, N, wbmp, false);
    TEX = out;
    return out;
  }

  /* ======================= material upgrade ======================= */
  var MATS = null;
  var swapped = []; // {mesh, prev}
  function stdLike(T, src, opts) {
    var m;
    if (src && src.isMeshStandardMaterial && typeof src.clone === 'function') m = src.clone();
    else if (T.MeshStandardMaterial) m = new T.MeshStandardMaterial();
    else m = new T.MeshPhongMaterial();
    for (var k in opts) { if (k === 'color') continue; m[k] = opts[k]; }
    if (opts.color !== undefined) {
      if (m.color && m.color.setHex) m.color.setHex(opts.color);
      else if (typeof THREE !== 'undefined' && THREE.Color) m.color = new THREE.Color(opts.color);
    }
    if (!m.userData) m.userData = {};
    m.userData.__hands365 = 1;
    m.userData.__hdArmSkip = 1;
    m.userData.__mcSkip = 1;
    m.needsUpdate = true;
    return m;
  }
  function getMats(T) {
    if (MATS) return MATS;
    var tx = buildTextures(T);
    MATS = {
      skin: stdLike(T, null, { color: 0xffffff, map: tx.skinMap, bumpMap: tx.skinBump, bumpScale: 0.012, roughnessMap: tx.skinRough, roughness: 0.86, metalness: 0.0 }),
      skinDark: stdLike(T, null, { color: 0xdcc2b2, map: tx.skinMap, bumpMap: tx.skinBump, bumpScale: 0.012, roughnessMap: tx.skinRough, roughness: 0.88, metalness: 0.0 }),
      nail: stdLike(T, null, { color: 0xffffff, map: tx.nailMap, bumpMap: tx.skinBump, bumpScale: 0.004, roughness: 0.52, metalness: 0.0 }),
      leather: stdLike(T, null, { color: 0xffffff, map: tx.leatherMap, bumpMap: tx.leatherBump, bumpScale: 0.028, roughnessMap: tx.leatherRough, roughness: 0.62, metalness: 0.02 }),
      strap: stdLike(T, null, { color: 0x8a5a3a, map: tx.leatherMap, bumpMap: tx.leatherBump, bumpScale: 0.02, roughness: 0.58, metalness: 0.0 }),
      linen: stdLike(T, null, { color: 0xffffff, map: tx.linenMap, bumpMap: tx.linenBump, bumpScale: 0.016, roughness: 0.94, metalness: 0.0 }),
      brass: stdLike(T, null, { color: 0xc9974a, roughness: 0.34, metalness: 0.72 })
    };
    // Phong fallback fields
    for (var key in MATS) { var mm = MATS[key]; if (mm.isMeshPhongMaterial) { mm.shininess = key === 'brass' ? 60 : (key === 'nail' ? 14 : 6); mm.specular && mm.specular.setHex(key === 'brass' ? 0x554422 : 0x111111); } }
    return MATS;
  }

  function hexOf(m) { try { return m && m.color ? m.color.getHex() : -1; } catch (_) { return -1; } }
  function classifyMesh(node) {
    var m = node.material;
    if (Array.isArray(m)) m = m[0];
    if (!m) return '';
    if (m.userData && m.userData.__hands365) return '';
    var gt = (node.geometry && node.geometry.type) || '';
    var sc = node.scale;
    if (gt === 'SphereGeometry' && sc && sc.y < 0.52 && sc.z > 1.12) return 'nail';
    var c = hexOf(m);
    // brass buckles / rivets
    if (c === 0xc29342 || c === 0xc9974a || c === 0xb08d57) return 'brass';
    if (c === 0x2f190d) return 'strap';
    if (c === 0x7b684b) return 'strap';
    var img = m.map && m.map.image;
    var hasMap = !!m.map;
    // linen: light colour with map, or cuff
    if (hasMap && (c === 0xffffff)) {
      // distinguish by average? use roughness: linen ~0.92, skin ~0.8, bracer ~0.64
      var ro = typeof m.roughness === 'number' ? m.roughness : -1;
      if (ro >= 0.9) return 'linen';
      if (ro >= 0.74 && ro < 0.9) return (c === 0xffffff && m.color && node.userData && node.userData.__skinDark) ? 'skinDark' : 'skin';
      if (ro >= 0.5 && ro < 0.74) return 'leather';
    }
    if (c === 0xd9bfb0 || c === 0xdcc4b4) return 'skinDark';
    if (c === 0xd4a48a || c === 0xc8997e) return 'nail';
    if (!hasMap) {
      // flat coloured parts: skin tones
      if (c === 0xe2ad89 || c === 0xab7656) return 'skin';
    }
    // fallback by roughness
    if (typeof m.roughness === 'number') {
      if (m.roughness >= 0.9) return 'linen';
      if (m.roughness < 0.5 && m.metalness > 0.3) return 'brass';
      if (m.roughness < 0.7) return 'leather';
      return 'skin';
    }
    return 'skin';
  }

  function smoothNormals(node) {
    try {
      var g = node.geometry;
      if (!g || !g.attributes || !g.attributes.normal) return;
      var gt = g.type || '';
      if (gt === 'CylinderGeometry' || gt === 'SphereGeometry') {
        if (g.attributes.normal) g.attributes.normal.needsUpdate = true;
      }
      var m = node.material;
      if (m && m.flatShading) { m.flatShading = false; m.needsUpdate = true; }
    } catch (_) {}
  }


  var sleeveAdj = [];
  function cylSpan(mesh) {
    var g = mesh.geometry;
    var prm = g && g.parameters;
    var h = prm && prm.height ? prm.height : 0;
    if (!h && g) { try { if (!g.boundingBox) g.computeBoundingBox(); h = g.boundingBox.max.y - g.boundingBox.min.y; } catch (_) {} }
    var half = h * 0.5 * Math.abs(mesh.scale.z || 1);
    return { min: mesh.position.z - half, max: mesh.position.z + half, h: h };
  }
  function fitSleeveBehindBracer(armRoot) {
    if (!armRoot || !armRoot.children) return;
    var bracerEnd = -1e9, foundBracer = false;
    var bg = armRoot.getObjectByName ? armRoot.getObjectByName('glx_bracer_348') : null;
    var i, c;
    if (bg) {
      for (i = 0; i < bg.children.length; i++) {
        c = bg.children[i];
        if (c && c.isMesh && c.geometry && c.geometry.type === 'CylinderGeometry') {
          var sp = cylSpan(c);
          if (sp.max > bracerEnd) bracerEnd = sp.max;
          foundBracer = true;
        }
      }
    } else {
      var pool = [];
      for (i = 0; i < armRoot.children.length; i++) {
        pool.push(armRoot.children[i]);
        var cc = armRoot.children[i] && armRoot.children[i].children;
        if (cc) for (var qi = 0; qi < cc.length; qi++) pool.push(cc[qi]);
      }
      for (i = 0; i < pool.length; i++) {
        c = pool[i];
        if (!c || !c.isMesh || !c.geometry || c.geometry.type !== 'CylinderGeometry') continue;
        var m = Array.isArray(c.material) ? c.material[0] : c.material;
        var ro = m && typeof m.roughness === 'number' ? m.roughness : -1;
        if (ro >= 0.5 && ro < 0.74 && c.position.z > 0.05 && c.position.z < 0.16) {
          var sp2 = cylSpan(c);
          if (sp2.max > bracerEnd) bracerEnd = sp2.max;
          foundBracer = true;
        }
      }
    }
    if (!foundBracer) return;
    var hosts = [armRoot];
    for (i = 0; i < armRoot.children.length; i++) if (armRoot.children[i] && armRoot.children[i].children && armRoot.children[i].children.length && armRoot.children[i].name !== 'glx_bracer_348') hosts.push(armRoot.children[i]);
    for (var hi = 0; hi < hosts.length; hi++) {
      var host = hosts[hi];
      for (i = 0; i < host.children.length; i++) {
        c = host.children[i];
        if (!c || !c.isMesh || !c.geometry || c.geometry.type !== 'CylinderGeometry') continue;
        if (c.userData && c.userData.__hands365Sleeve) continue;
        if (c.name === 'glx_bracer_348') continue;
        var span = cylSpan(c);
        if (span.h < 0.22) continue;
        if (span.min >= bracerEnd - 0.004) continue;
        var far = span.max;
        var start = bracerEnd - 0.006;
        if (far - start < 0.08) continue;
        if (!c.userData) c.userData = {};
        sleeveAdj.push({ mesh: c, pz: c.position.z, sz: c.scale.z });
        c.userData.__hands365Sleeve = 1;
        var newLen = far - start;
        c.scale.z = c.scale.z * (newLen / (far - span.min));
        c.position.z = (start + far) * 0.5;
        S.sleevesFitted = (S.sleevesFitted || 0) + 1;
      }
    }
  }
  function restoreSleeves() {
    for (var i = 0; i < sleeveAdj.length; i++) {
      var a = sleeveAdj[i];
      if (!a.mesh) continue;
      a.mesh.position.z = a.pz;
      a.mesh.scale.z = a.sz;
      if (a.mesh.userData) delete a.mesh.userData.__hands365Sleeve;
    }
    sleeveAdj.length = 0;
  }


  /* ======================= realistic sculpted organic hands ======================= */
  var hiddenOld = [];
  function hideOldMesh(o) {
    if (!o || !o.visible) return;
    if (o.userData && o.userData.__hands365Sculpt) return;
    hiddenOld.push({ o: o, v: o.visible });
    o.visible = false;
  }
  var sculptAdded = [];
  function restoreOldMeshes() {
    for (var i = 0; i < hiddenOld.length; i++) { var h = hiddenOld[i]; if (h.o) h.o.visible = h.v; }
    hiddenOld.length = 0;
    for (var j = 0; j < sculptAdded.length; j++) { if (sculptAdded[j]) sculptAdded[j].visible = false; }
  }

  function loftGeometry(T, rings, radial, capStart, capEnd) {
    // rings: [{z, cx, cy, rx, ry}] along local Z
    var pos = [], uv = [], idx = [];
    var n = rings.length;
    for (var i = 0; i < n; i++) {
      var R = rings[i];
      for (var j = 0; j <= radial; j++) {
        var a = (j / radial) * Math.PI * 2;
        var x = R.cx + Math.cos(a) * R.rx;
        var y = R.cy + Math.sin(a) * R.ry;
        pos.push(x, y, R.z);
        uv.push(j / radial, i / (n - 1));
      }
    }
    var stride = radial + 1;
    for (var i2 = 0; i2 < n - 1; i2++) {
      for (var j2 = 0; j2 < radial; j2++) {
        var a0 = i2 * stride + j2, b0 = a0 + 1, c0 = a0 + stride, d0 = c0 + 1;
        idx.push(a0, c0, b0, b0, c0, d0);
      }
    }
    if (capStart) {
      var R0 = rings[0];
      var ci = pos.length / 3;
      pos.push(R0.cx, R0.cy, R0.z); uv.push(0.5, 0);
      for (var j3 = 0; j3 < radial; j3++) idx.push(ci, j3, j3 + 1);
    }
    if (capEnd) {
      var Rl = rings[n - 1];
      var cj = pos.length / 3;
      pos.push(Rl.cx, Rl.cy, Rl.z); uv.push(0.5, 1);
      var base = (n - 1) * stride;
      for (var j4 = 0; j4 < radial; j4++) idx.push(cj, base + j4 + 1, base + j4);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function smooth(t) { return t * t * (3 - 2 * t); }

  // Organic tapered phalanx along -Z from z=0 to z=-len, elliptical section, joint swellings, rounded tip.
  function phalanxGeo(T, len, rBase, rTip, opt) {
    opt = opt || {};
    var rings = [];
    var steps = opt.steps || 14;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var r = rBase + (rTip - rBase) * smooth(t);
      r *= 1 - 0.06 * Math.sin(Math.PI * t);
      // knuckle swelling near base and gentle joint swell near end
      var swell = 1 + 0.16 * Math.exp(-Math.pow((t - 0.06) / 0.12, 2));
      if (opt.endSwell) swell += 0.12 * Math.exp(-Math.pow((t - 0.90) / 0.10, 2));
      var rx = r * swell * 1.04;
      var ry = r * swell * 0.90; // elliptical, slightly flatter top-bottom
      var z = -len * t;
      var cy = 0;
      if (opt.tipRound && t > 0.78) {
        var k = (t - 0.78) / 0.22;
        var s = Math.sqrt(Math.max(0, 1 - k * k * 0.92));
        rx *= s; ry *= s;
        z -= k * rTip * 0.35;
      }
      // subtle natural curve toward palm (-Y) along the finger
      if (opt.curve) cy -= opt.curve * t * t;
      rings.push({ z: z, cx: 0, cy: cy, rx: rx, ry: ry });
    }
    return loftGeometry(T, rings, 18, true, !(opt.tipRound));
  }

  // Curved oval keratin nail: thin shell following fingertip, longer than wide.
  function nailGeo(T, w, l) {
    var rings = [];
    var steps = 10;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var shape = Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92));
      var hw = w * 0.5 * Math.pow(Math.max(0.05, shape), 0.45);
      if (t < 0.12) hw *= 0.82 + t;
      rings.push({ z: -l * t, cx: 0, cy: 0, rx: hw, ry: hw * 0.22 + 0.0004 });
    }
    var g = loftGeometry(T, rings, 16, true, true);
    return g;
  }

  function sculptMesh(T, geo, mat, name) {
    var m = new T.Mesh(geo, mat);
    m.name = name;
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    if (!m.userData) m.userData = {};
    m.userData.__hands365Sculpt = 1;
    sculptAdded.push(m);
    m.userData.__hdArmSkip = 1;
    m.userData.__mcSkip = 1;
    return m;
  }

  function palmGeo(T, side) {
    // Loft along Z from wrist (z ~ +0.012) to knuckles (z ~ -0.088)
    var rings = [];
    var steps = 22;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps; // 0 wrist -> 1 knuckles
      var z = 0.014 - t * 0.104;
      var wide = 0.0205 + 0.0185 * smooth(Math.min(1, t * 1.05));
      if (t < 0.10) wide *= 0.78 + 0.22 * (t / 0.10);
      if (t > 0.78) wide *= 1 - 0.04 * ((t - 0.78) / 0.22);
      var thick = 0.0120 + 0.0040 * Math.sin(Math.PI * Math.min(1, t * 0.95));
      if (t < 0.08) thick *= 0.72 + 0.28 * (t / 0.08);
      if (t > 0.90) thick *= 1 - 0.28 * ((t - 0.90) / 0.10);
      // dorsal arch on +Y, flatter palm on -Y
      var cy = 0.0012 * Math.sin(Math.PI * t);
      rings.push({ z: z, cx: 0, cy: cy, rx: wide, ry: thick, t: t });
    }
    var g = loftGeometry(T, rings, 28, true, true);
    var p = g.attributes.position;
    for (var vi = 0; vi < p.count; vi++) {
      var x = p.getX(vi), y = p.getY(vi), z2 = p.getZ(vi);
      var t2 = (0.014 - z2) / 0.104;
      // thenar pad: fleshy bulge on palm side (-Y) at inner radial side (-side x), near wrist half
      var inner = -side;
      var dx = (x - inner * 0.016) / 0.020;
      var dz = (t2 - 0.34) / 0.30;
      var bulge = Math.exp(-(dx * dx + dz * dz));
      if (y < 0.002) y -= bulge * 0.0062;
      // hypothenar smaller pad on outer palm edge
      var dx2 = (x + inner * 0.024) / 0.014;
      var b2 = Math.exp(-(dx2 * dx2 + dz * dz * 0.8));
      if (y < 0.002) y -= b2 * 0.0028;
      // metacarpal tendon ridges on dorsal side (+Y), running toward knuckles
      if (y > 0.003 && t2 > 0.25 && t2 < 0.95) {
        var ridge = Math.cos(x * 2 * Math.PI / 0.0165);
        y += Math.max(0, ridge) * 0.0011 * Math.sin(Math.PI * Math.min(1, (t2 - 0.25) / 0.7));
      }
      // knuckle swellings at the knuckle end
      if (t2 > 0.88 && y > -0.002) {
        var kk = Math.cos(x * 2 * Math.PI / 0.0165);
        y += Math.max(0, kk) * 0.0016;
      }
      p.setY(vi, y);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }

  function isGripNode(o) { return o && (o.name === 'vm333_gripR' || o.name === 'vm333_gripL'); }

  function hideMeshesUnder(root, skipGrip) {
    var stack = [root];
    while (stack.length) {
      var n = stack.pop();
      if (!n) continue;
      if (skipGrip && isGripNode(n)) continue;
      if (n !== root && n.userData && n.userData.__hands365Sculpt) continue;
      if (n.isMesh) hideOldMesh(n);
      if (n.name === 'glx_hand_sculpt_348') { hideOldMesh(n); continue; }
      var ch = n.children;
      if (ch) for (var i = 0; i < ch.length; i++) stack.push(ch[i]);
    }
  }

  function digitGroups(hand) {
    var prox = [], thumb = null;
    var ch = hand.children || [];
    for (var i = 0; i < ch.length; i++) {
      var g = ch[i];
      if (!g || g.isMesh || isGripNode(g)) continue;
      if (g.userData && g.userData.__hands365Sculpt) continue;
      if (g.name === 'glx_hand_sculpt_348') continue;
      var d = null;
      for (var j = 0; j < g.children.length; j++) {
        var c = g.children[j];
        if (c && !c.isMesh && c.children && c.children.length > 0) { d = c; break; }
      }
      if (!d) continue;
      // thumb base sits closer to the wrist (z around -0.032); fingers start near z -0.083
      if (g.position.z > -0.06) thumb = { base: g, tip: d };
      else prox.push({ base: g, tip: d });
    }
    return { fingers: prox, thumb: thumb };
  }

  function sculptFpHand(T, hand, side, mats) {
    if (!hand || (hand.userData && hand.userData.__hands365Hand)) return 0;
    if (!hand.userData) hand.userData = {};
    hand.userData.__hands365Hand = 1;
    var dg = digitGroups(hand);
    hideMeshesUnder(hand, true);
    var added = 0;
    var palm = sculptMesh(T, palmGeo(T, side), mats.skin, 'glx_hands365_palm');
    hand.add(palm); added++;
    var kx = [-side * 0.024, -side * 0.008, side * 0.009, side * 0.025];
    for (var ki = 0; ki < 4; ki++) {
      var kn = sculptMesh(T, new T.SphereGeometry(ki === 3 ? 0.0105 : 0.0122, 14, 10), mats.skin, 'glx_hands365_knuckle');
      kn.scale.set(1.05, 0.62, 1.15);
      kn.position.set(kx[ki], 0.0065, -0.084);
      hand.add(kn); added++;
      if (ki < 3) {
        var wb = sculptMesh(T, new T.SphereGeometry(0.0085, 10, 8), mats.skin, 'glx_hands365_webbing');
        wb.scale.set(0.85, 0.55, 1.1);
        wb.position.set((kx[ki] + kx[ki + 1]) * 0.5, -0.001, -0.086);
        hand.add(wb); added++;
      }
    }
    // wrist blend cuff under bracer
    var wristRings = [];
    for (var wi = 0; wi <= 6; wi++) {
      var wt = wi / 6;
      wristRings.push({ z: 0.012 + wt * 0.030, cx: 0, cy: -0.001, rx: 0.0275 - wt * 0.0015, ry: 0.0145 - wt * 0.0008 });
    }
    var wrist = sculptMesh(T, loftGeometry(T, wristRings, 24, false, true), mats.skin, 'glx_hands365_wrist');
    hand.add(wrist); added++;

    for (var f = 0; f < dg.fingers.length; f++) {
      var fg = dg.fingers[f];
      var len1 = Math.abs(fg.tip.position.z) || 0.034;
      var r = 0.0086;
      // estimate radius from hidden proximal mesh if present
      for (var ci = 0; ci < fg.base.children.length; ci++) {
        var cm = fg.base.children[ci];
        if (cm && cm.isMesh && cm.geometry && cm.geometry.parameters && cm.geometry.parameters.radiusBottom) { r = cm.geometry.parameters.radiusBottom; break; }
      }
      var len2 = 0.028;
      for (var di = 0; di < fg.tip.children.length; di++) {
        var dm = fg.tip.children[di];
        if (dm && dm.isMesh && dm.geometry && dm.geometry.type === 'CylinderGeometry' && dm.geometry.parameters) { len2 = dm.geometry.parameters.height; break; }
      }
      // proximal + middle phalanx on the proximal pivot (two visual segments with PIP swelling)
      var proxMesh = sculptMesh(T, phalanxGeo(T, len1, r * 1.02, r * 0.92, { endSwell: true, curve: 0.0012 }), mats.skin, 'glx_hands365_prox');
      fg.base.add(proxMesh); added++;
      var midLen = len2 * 0.52;
      var midMesh = sculptMesh(T, phalanxGeo(T, midLen, r * 0.92, r * 0.84, { endSwell: true, curve: 0.0008 }), mats.skin, 'glx_hands365_mid');
      fg.tip.add(midMesh); added++;
      var distMesh = sculptMesh(T, phalanxGeo(T, len2 - midLen + r * 0.4, r * 0.84, r * 0.62, { tipRound: true, curve: 0.0006 }), mats.skin, 'glx_hands365_dist');
      distMesh.position.z = -midLen;
      fg.tip.add(distMesh); added++;
      // webbing pad at finger base
      var web = sculptMesh(T, new T.SphereGeometry(r * 1.05, 12, 8), mats.skin, 'glx_hands365_web');
      web.scale.set(1.0, 0.72, 0.8);
      fg.base.add(web); added++;
      var nail = sculptMesh(T, nailGeo(T, r * 1.25, len2 * 0.62), mats.nail, 'glx_hands365_nail');
      nail.position.set(0, r * 0.62, -midLen - (len2 - midLen) * 0.28);
      nail.rotation.x = -0.06;
      fg.tip.add(nail); added++;
    }
    if (dg.thumb) {
      var tb = dg.thumb.base, tt = dg.thumb.tip;
      var tl1 = Math.abs(tt.position.z) || 0.034;
      var t1 = sculptMesh(T, phalanxGeo(T, tl1, 0.0118, 0.0098, { endSwell: true }), mats.skin, 'glx_hands365_thumb1');
      tb.add(t1); added++;
      var t2 = sculptMesh(T, phalanxGeo(T, 0.027, 0.0096, 0.0072, { tipRound: true }), mats.skin, 'glx_hands365_thumb2');
      tt.add(t2); added++;
      var tn = sculptMesh(T, nailGeo(T, 0.0115, 0.0155), mats.nail, 'glx_hands365_thumbnail');
      tn.position.set(0, 0.0068, -0.011);
      tt.add(tn); added++;
      var thenar = sculptMesh(T, new T.SphereGeometry(0.0155, 16, 12), mats.skin, 'glx_hands365_thenar');
      thenar.scale.set(0.95, 0.72, 1.35);
      thenar.position.set(0, -0.006, 0.006);
      tb.add(thenar); added++;
    }
    S.sculptMeshes = (S.sculptMeshes || 0) + added;
    S.sculptHands = (S.sculptHands || 0) + 1;
    return added;
  }

  function sculptTardisArm(T, arm, mats) {
    if (!arm || (arm.userData && arm.userData.__hands365THand)) return 0;
    if (!arm.userData) arm.userData = {};
    arm.userData.__hands365THand = 1;
    // find the hand group: direct child group containing nail-like meshes, not the forearm
    var hand = null;
    for (var i = 0; i < arm.children.length; i++) {
      var c = arm.children[i];
      if (!c || c.isMesh || !c.children) continue;
      var hasNail = false;
      for (var j = 0; j < c.children.length; j++) {
        var m = c.children[j];
        if (m && m.isMesh && m.scale && Math.abs(m.scale.z - 0.38) < 0.02) hasNail = true;
      }
      if (hasNail) { hand = c; break; }
    }
    if (!hand) return 0;
    var side = arm.name === 'glx_tardis_armR_348' ? 1 : -1;
    hideMeshesUnder(hand, false);
    var added = 0;
    var palm = sculptMesh(T, palmGeo(T, side), mats.skin, 'glx_hands365_tardis_palm');
    palm.rotation.y = Math.PI;
    palm.scale.set(0.92, 0.95, 0.9);
    palm.position.set(0, 0.012, 0.0);
    hand.add(palm); added++;
    var xs = [-side * 0.023, -side * 0.008, side * 0.008, side * 0.023];
    for (var f = 0; f < 4; f++) {
      var r = f === 3 ? 0.0072 : 0.0082;
      var p1 = sculptMesh(T, phalanxGeo(T, 0.030, r, r * 0.9, { endSwell: true, curve: 0.002 }), mats.skin, 'glx_hands365_tardis_prox');
      p1.position.set(xs[f], 0.024, 0.006);
      p1.rotation.x = 0.36;
      hand.add(p1); added++;
      var p2 = sculptMesh(T, phalanxGeo(T, 0.026, r * 0.9, r * 0.66, { tipRound: true, curve: 0.002 }), mats.skin, 'glx_hands365_tardis_dist');
      p2.position.set(xs[f], 0.016, -0.020);
      p2.rotation.x = 1.35;
      hand.add(p2); added++;
      var nail = sculptMesh(T, nailGeo(T, r * 1.2, 0.013), mats.nail, 'glx_hands365_tardis_nail');
      nail.position.set(xs[f], 0.004, -0.030);
      nail.rotation.x = 1.5;
      hand.add(nail); added++;
    }
    var th = sculptMesh(T, phalanxGeo(T, 0.030, 0.0105, 0.0076, { tipRound: true }), mats.skin, 'glx_hands365_tardis_thumb');
    th.position.set(-side * 0.034, -0.004, 0.006);
    th.rotation.set(-0.35, side * 0.35, 0);
    hand.add(th); added++;
    S.sculptMeshes = (S.sculptMeshes || 0) + added;
    S.sculptTardisHands = (S.sculptTardisHands || 0) + 1;
    return added;
  }


  function upgradeArmRoot(T, armRoot, isTardis) {
    if (!armRoot || !armRoot.userData) { if (armRoot) armRoot.userData = {}; }
    if (!armRoot || armRoot.userData.__hands365Done) return 0;
    armRoot.userData.__hands365Done = 1;
    var mats = getMats(T);
    var count = 0;
    var stack = [armRoot];
    while (stack.length) {
      var node = stack.pop();
      if (!node) continue;
      var nm = node.name || '';
      if (nm === 'vm333_gripR' || nm === 'vm333_gripL') continue; // never touch held-item sockets
      if (node.isMesh && node.material) {
        var kind = classifyMesh(node);
        if (kind && mats[kind]) {
          swapped.push({ mesh: node, prev: node.material });
          node.material = mats[kind === 'skin' ? 'skin' : kind];
          count++;
          if (kind === 'nail') S.nailsRetextured++;
          smoothNormals(node);
        }
      }
      var ch = node.children;
      if (ch) for (var i = 0; i < ch.length; i++) stack.push(ch[i]);
    }
    try { fitSleeveBehindBracer(armRoot); } catch (eF) { ERR('sleeve', eF); }
    try {
      if (isTardis) sculptTardisArm(T, armRoot, mats);
      else {
        var hR = armRoot.getObjectByName ? armRoot.getObjectByName('vm333_handR') : null;
        var hL = armRoot.getObjectByName ? armRoot.getObjectByName('vm333_handL') : null;
        if (armRoot.name === 'vm333_handR') hR = armRoot;
        if (armRoot.name === 'vm333_handL') hL = armRoot;
        if (hR) sculptFpHand(T, hR, 1, mats);
        if (hL) sculptFpHand(T, hL, -1, mats);
      }
    } catch (eS) { ERR('sculpt', eS); }
    S.meshesRetextured += count;
    if (isTardis) S.tardisArmsUpgraded++; else S.armsUpgraded++;
    return count;
  }

  function upgradeAll() {
    if (isOff()) return 0;
    var T = T3();
    if (!T) return 0;
    var n = 0;
    try {
      var h = getHeld();
      var rig = null;
      if (h) { var p = h; while (p && p.name !== 'glx_fp_viewmodel_333') p = p.parent; rig = p; }
      if (!rig && vmSceneRef) rig = vmSceneRef.getObjectByName ? vmSceneRef.getObjectByName('glx_fp_viewmodel_333') : null;
      if (rig) {
        for (var i = 0; i < rig.children.length; i++) {
          var c = rig.children[i];
          if (c && (c.name === 'vm333_armR' || c.name === 'vm333_armL')) n += upgradeArmRoot(T, c, false) >= 0 && !c.userData.__counted365 ? (c.userData.__counted365 = 1) : 0;
        }
      }
      if (helmRef) {
        var tL = helmRef.getObjectByName('glx_tardis_armL_348'), tR = helmRef.getObjectByName('glx_tardis_armR_348');
        if (tL) upgradeArmRoot(T, tL, true);
        if (tR) upgradeArmRoot(T, tR, true);
      }
    } catch (e) { ERR('upgradeAll', e); }
    return n;
  }

  /* ======================= single-active-held-item guard ======================= */
  var gripR = null, vmSceneRef = null, helmRef = null;
  var hiddenByUs = [];
  var hiddenN = 0;

  var ITEM_NAMES = {
    'glx_highland_arsenal_4k_362_holder': 6,
    'glx_sonic_338_holder': 5,
    'glx_special_uhd_339_holder': 5,
    'glx_fp_tools_335_holder': 4,
    'glx_fp_gear_336_holder': 3,
    'fpProps_torch': 2,
    'fpProps_lantern': 2,
    'fpProps_shield_wood': 2,
    'fpProps_shield_iron': 2,
    'fpProps_shield_targe': 2
  };

  function propMatchesSel(nm, id) {
    if (nm === 'fpProps_torch') return id === 67 || id === 257;
    if (nm === 'fpProps_lantern') return id === 216;
    if (nm === 'fpProps_shield_wood') return id === 224;
    if (nm === 'fpProps_shield_iron') return id === 225;
    if (nm === 'fpProps_shield_targe') return id === 186;
    return true;
  }

  function subtreeHasVisibleMesh(o) {
    if (!o || !o.visible) return false;
    if (o.isMesh || o.isSprite) return true;
    var ch = o.children;
    if (!ch) return false;
    for (var i = 0; i < ch.length; i++) if (subtreeHasVisibleMesh(ch[i])) return true;
    return false;
  }

  function hideByUs(o, bucket) {
    if (!o || !o.visible) return;
    for (var i = 0; i < hiddenN; i++) if (hiddenByUs[i] && hiddenByUs[i].o === o) { o.visible = false; return; }
    hiddenByUs[hiddenN++] = { o: o, v: o.visible };
    o.visible = false;
    if (bucket === 'bare') S.bareHidden++; else if (bucket === 'stale') S.staleHidden++; else S.dupHidden++;
  }

  function restoreOurs() {
    for (var i = 0; i < hiddenN; i++) { var h = hiddenByUs[i]; if (h && h.o && !h.o.visible) { h.o.visible = h.v; S.restored++; } hiddenByUs[i] = null; }
    hiddenN = 0;
  }

  function guardGrip(grip, id, heldObj) {
    if (!grip || !grip.children) return '';
    S.guardRuns++;
    var ch = grip.children;
    var i, c, nm;
    if (isOff()) { restoreOurs(); return 'off'; }
    var heldHas = heldObj && heldObj.children && heldObj.children.length > 0;
    var bare = !id || !heldHas;
    var best = null, bestPri = -1;
    // stale props that do not belong to the current selection are always hidden
    for (i = 0; i < ch.length; i++) {
      c = ch[i];
      if (!c || c === heldObj) continue;
      nm = c.name || '';
      if (!(nm in ITEM_NAMES)) continue;
      if (nm.indexOf('fpProps_') === 0 && !propMatchesSel(nm, id)) {
        if (c.visible && subtreeHasVisibleMesh(c)) hideByUs(c, 'stale'); else if (c.visible) hideByUs(c, 'stale');
        continue;
      }
      if (bare) { if (c.visible) hideByUs(c, 'bare'); continue; }
      if (c.visible && subtreeHasVisibleMesh(c)) {
        var pri = ITEM_NAMES[nm];
        if (pri > bestPri) { bestPri = pri; best = c; }
      }
    }
    if (bare) {
      if (heldObj && heldObj.visible) hideByUs(heldObj, 'bare');
      S.lastWinner = 'none';
      S.lastSel = id;
      return 'none';
    }
    if (best) {
      // replacement active: hide legacy held mesh and every other visible item root
      if (heldObj && heldObj.parent === grip && heldObj.visible) hideByUs(heldObj, 'dup');
      for (i = 0; i < ch.length; i++) {
        c = ch[i];
        if (!c || c === best || c === heldObj) continue;
        nm = c.name || '';
        if ((nm in ITEM_NAMES) && c.visible) hideByUs(c, 'dup');
      }
      S.lastWinner = best.name;
    } else {
      S.lastWinner = 'held';
      // no replacement visible: held is the single item; hide any visible replacement roots with no visible mesh? nothing to do
    }
    S.lastSel = id;
    return S.lastWinner;
  }

  function onGripBeforeRender() {
    try {
      var g = this;
      if (!gripR) gripR = g;
      var T = T3();
      if (T && !isOff()) {
        var rig = g.parent;
        while (rig && rig.name !== 'glx_fp_viewmodel_333' && rig.parent) rig = rig.parent;
        if (rig && rig.name === 'glx_fp_viewmodel_333') {
          for (var i = 0; i < rig.children.length; i++) {
            var a = rig.children[i];
            if (a && (a.name === 'vm333_armR' || a.name === 'vm333_armL') && !(a.userData && a.userData.__hands365Done)) upgradeArmRoot(T, a, false);
          }
          if (rig.parent && rig.parent.isScene) vmSceneRef = rig.parent;
        }
      }
      guardGrip(g, getSelId(), getHeld());
    } catch (e) { ERR('grip', e); }
  }

  function hookGrip(g) {
    if (!g || g.__hands365GripHooked) return;
    var prev = g.onBeforeRender;
    g.onBeforeRender = function () {
      if (typeof prev === 'function' && prev !== noop) { try { prev.apply(this, arguments); } catch (_) {} }
      onGripBeforeRender.call(this);
    };
    g.__hands365GripHooked = 1;
    gripR = g;
    S.gripFound = 1;
    S.gripHooked = 1;
  }
  function noop() {}

  function scanForGrip(root) {
    if (!root) return null;
    if (root.name === 'vm333_gripR') return root;
    var stack = [root], guard = 0;
    while (stack.length && guard++ < 4000) {
      var n = stack.pop();
      if (!n) continue;
      if (n.name === 'vm333_gripR') return n;
      var ch = n.children;
      if (ch) for (var i = 0; i < ch.length; i++) stack.push(ch[i]);
    }
    return null;
  }

  function onAdded(parent, obj) {
    if (!obj) return;
    var nm = obj.name || '';
    if (nm === 'vm333_gripR') { hookGrip(obj); return; }
    if (nm === 'glx_fp_viewmodel_333') {
      if (parent && parent.isScene) vmSceneRef = parent;
      var g = scanForGrip(obj);
      if (g) hookGrip(g);
      return;
    }
    if (nm === 'tardisCockpitHelm347') { helmRef = obj; if (!isOff()) { var T = T3(); if (T) { var tL = obj.getObjectByName('glx_tardis_armL_348'), tR = obj.getObjectByName('glx_tardis_armR_348'); if (tL) upgradeArmRoot(T, tL, true); if (tR) upgradeArmRoot(T, tR, true); } } return; }
    if (nm === 'glx_tardis_armL_348' || nm === 'glx_tardis_armR_348') {
      if (!isOff()) { var T2 = T3(); if (T2) upgradeArmRoot(T2, obj, true); }
      var p = obj.parent; while (p && p.name !== 'tardisCockpitHelm347' && p.parent) p = p.parent;
      if (p && p.name === 'tardisCockpitHelm347') helmRef = p;
      return;
    }
    if (nm === 'held' || obj === getHeld()) {
      if (obj.parent && obj.parent.name === 'vm333_gripR') hookGrip(obj.parent);
    }
  }

  function installAddHook() {
    var T = T3();
    if (!T || !T.Object3D || !T.Object3D.prototype || !T.Object3D.prototype.add) return false;
    var P = T.Object3D.prototype;
    if (P.add.__hands365) { S.addHooked = 1; return true; }
    var orig = P.add;
    var wrapped = function () {
      var res = orig.apply(this, arguments);
      try { for (var i = 0; i < arguments.length; i++) onAdded(this, arguments[i]); } catch (e) { ERR('add', e); }
      return res;
    };
    for (var k in orig) try { wrapped[k] = orig[k]; } catch (_) {}
    wrapped.__hands365 = 1;
    P.add = wrapped;
    S.addHooked = 1;
    return true;
  }

  function discoverExisting() {
    try {
      var h = getHeld();
      if (h && h.parent && h.parent.name === 'vm333_gripR') hookGrip(h.parent);
    } catch (e) { ERR('discover', e); }
  }

  function restoreAll() {
    restoreOurs();
    for (var i = 0; i < swapped.length; i++) { var s = swapped[i]; if (s.mesh) s.mesh.material = s.prev; }
    swapped.length = 0;
    restoreSleeves();
    restoreOldMeshes();
  }

  function buildPreview() {
    var T = T3();
    if (!T) return null;
    var tx = buildTextures(T);
    return { skin: tx.skinMap, skinBump: tx.skinBump, skinRough: tx.skinRough, nail: tx.nailMap, leather: tx.leatherMap, leatherBump: tx.leatherBump, leatherRough: tx.leatherRough, linen: tx.linenMap, linenBump: tx.linenBump };
  }

  W.__handsArms365 = {
    stats: function () {
      var o = {};
      for (var k in S) o[k] = S[k];
      o.off = isOff() ? 1 : 0;
      o.on = isOff() ? 0 : 1;
      return o;
    },
    upgradeAll: upgradeAll,
    buildPreview: buildPreview,
    sculptPreview: function (arm, side) {
      var T = T3(); if (!T || !arm) return 0;
      var mats = getMats(T);
      var hand = arm.getObjectByName(side > 0 ? 'vm333_handR' : 'vm333_handL');
      return hand ? sculptFpHand(T, hand, side > 0 ? 1 : -1, mats) : 0;
    },
    guard: function (grip, id, heldObj) { return guardGrip(grip || gripR, id === undefined ? getSelId() : id, heldObj === undefined ? getHeld() : heldObj); },
    restore: restoreAll,
    _hookGrip: hookGrip
  };

  S.on = isOff() ? 0 : 1;
  installAddHook();
  discoverExisting();
})(typeof window !== 'undefined' ? window : globalThis);
