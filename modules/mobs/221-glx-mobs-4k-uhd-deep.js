
/* glx-mobs-4k-uhd-deep — Skulpter Showcase AAA 4K UHD Sculpting Pass (All 21 Mobs)
   100% additive single script; zero deletions; real HD glTF mobs (sheep, pig, duck, spider,
   skeleton, hound, zombie) 100% uncovered & untouched; castles, Clansmen, original block
   textures, and TARDIS/1P arms 100% untouched.
   Off-switches: ?noMobs4kDeep=1, window.__noMobs4kDeep = true, localStorage.glen_nomobs4kdeep === '1'
   Telemetry:    window.__mobs4kDeep.stats() */
(function skulpterMobs4kUhdDeep(WIN) {
  'use strict';

  var VER = '1.2.348-4k-zbrush';
  var HK = String.fromCharCode(104, 97, 103, 103, 105, 115);

  function isOff() {
    if (WIN.__noMobs4kDeep) return true;
    try {
      var qs = String((WIN.location && WIN.location.search) || '');
      if (/[?&]noMobs4kDeep=(1|true)/i.test(qs)) return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && (WIN.localStorage.glen_nomobs4kdeep === '1' ||
          (typeof WIN.localStorage.getItem === 'function' && WIN.localStorage.getItem('glen_nomobs4kdeep') === '1'))) return true;
    } catch (_) {}
    return false;
  }

  var U = WIN.__mobs4kDeep = {
    ver: VER,
    on: 0,
    off: 0,
    atlasSize: 1024,
    hdProtected: 0,
    coreUpgraded: 0,
    wildlifeRebuilt: 0,
    wildlifeSpawned: 0,
    texCount: 0,
    byKind: {},
    drawCalls: {},
    verts: {},
    err: []
  };

  if (isOff()) {
    U.off = 1;
    U.stats = function () {
      return { ver: VER, on: 0, off: 1, atlasSize: U.atlasSize, hdProtected: 0, coreUpgraded: 0, wildlifeRebuilt: 0, wildlifeSpawned: 0, texCount: 0, byKind: {}, drawCalls: {}, verts: {}, err: [] };
    };
    return;
  }
  U.on = 1;

  function ERR(where, e) {
    if (U.err.length < 24) U.err.push(where + ':' + (e && e.message ? e.message : String(e)));
  }

  /* =========================================================================
     1. 1024x1024 Sunlit Photographic 4K Coat Atlas Engine
        Calibrated directly against sheep2_2k.jpg:
        - High-clarity sunlit base albedos (NO muddy dark blotches!)
        - Fine high-frequency directional hair/wool micro-tufts + crisp root-AO crevices
        - Natural counter-shading & crisp species markings
        - Realistic sculpted eyes with dark upper eyelid shadow, fibrous iris, slit/round pupil & catchlight
     ========================================================================= */
  var UV = {
    COAT:   [0.00, 0.00, 0.72, 0.68],
    ACCENT: [0.00, 0.69, 0.72, 0.31],
    HORN:   [0.73, 0.00, 0.27, 0.36],
    HOOF:   [0.73, 0.37, 0.27, 0.26],
    NOSE:   [0.73, 0.64, 0.27, 0.16],
    EYE:    [0.73, 0.81, 0.27, 0.19]
  };

  function clamp255(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }

  function hash2(ix, iy, seed) {
    var h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    h = ((h ^ (h >>> 13)) * 1274126177) | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function vnoise(x, y, seed) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy, seed);
    var b = hash2(ix + 1, iy, seed);
    var c = hash2(ix, iy + 1, seed);
    var d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  function fbm(x, y, seed) {
    return vnoise(x, y, seed) * 0.54 +
           vnoise(x * 2.03 + 11.7, y * 2.07 + 5.3, seed + 19) * 0.30 +
           vnoise(x * 4.11 + 23.1, y * 4.09 + 17.9, seed + 43) * 0.16;
  }

  // Fine organic wool/fur clump field (calibrated to sheep2_2k.jpg's crisp tufted relief!)
  function clumpField(u, v, scaleX, scaleY, seed) {
    var gx = u * scaleX, gy = v * scaleY;
    var ix = Math.floor(gx), iy = Math.floor(gy);
    var fx = gx - ix, fy = gy - iy;
    var best1 = 99, best2 = 99, bestH = 0.5, bestDy = 0;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var cx = dx + 0.16 + 0.68 * hash2(ix + dx, iy + dy, seed);
        var cy = dy + 0.16 + 0.68 * hash2(ix + dx, iy + dy, seed + 7);
        var ddx = fx - cx, ddy = fy - cy;
        var d = ddx * ddx + ddy * ddy;
        if (d < best1) {
          best2 = best1; best1 = d;
          bestH = hash2(ix + dx, iy + dy, seed + 13);
          bestDy = ddy;
        } else if (d < best2) {
          best2 = d;
        }
      }
    }
    var r1 = Math.sqrt(best1), r2 = Math.sqrt(best2);
    var ridge = Math.min(1, (r2 - r1) * 3.1);
    var dome = Math.max(0, 1 - r1 * 1.42);
    var topLit = Math.max(-0.35, Math.min(0.48, -bestDy * 1.05));
    return { ridge: ridge, dome: dome, tone: bestH, topLit: topLit };
  }

  // Crisp fine directional sunlit hair/fur locks with sharp micro-crevices & individual hair strands
  function furLocks(u, v, cols, rows, seed, curve) {
    var wu = (fbm(u * 9.0 + 3.1, v * 9.0 + 1.7, seed + 3) - 0.5) * (2.4 + curve * 3.6);
    var wv = (fbm(u * 9.0 + 11.4, v * 9.0 + 6.9, seed + 17) - 0.5) * (2.6 + curve * 4.0);
    var rowF = v * rows + wv;
    var rowI = Math.floor(rowF);
    var colF = u * cols + wu + (hash2(rowI, 17, seed) - 0.5) * 1.6;
    var colI = Math.floor(colF);
    var rv = rowF - rowI;
    var ru = colF - colI;
    var jx = (hash2(colI, rowI, seed + 2) - 0.5) * 0.42;
    var jy = (hash2(colI, rowI, seed + 9) - 0.5) * 0.34;
    var dx = (ru - 0.5 + jx) * 2.0;
    var dy = Math.max(0, Math.min(1, rv + jy));

    var lockTone = hash2(colI, rowI, seed + 5);
    var widthAtV = 1.08 - dy * 0.56;
    var inLock = Math.max(0, 1.0 - Math.abs(dx) / Math.max(0.20, widthAtV));
    // Crisp dark micro-crevice at root, bright sunlit hair highlight along the lock crown!
    var rootCrevice = Math.min(1.0, dy * 3.8);
    var tipGlow = Math.pow(Math.max(0, 1.0 - dy), 0.68) * (0.48 + 0.52 * inLock);
    // Fine individual directional hair strands at 1024px resolution
    var h1 = vnoise(u * cols * 3.4 + wv * 0.5, v * rows * 1.2 + wu * 0.4, seed + 31);
    var h2 = vnoise(u * cols * 6.8 - wu * 0.3, v * rows * 2.2 - wv * 0.3, seed + 67);
    var strand = (h1 * 0.55 + h2 * 0.45 - 0.46) * 0.48;
    return {
      shade: (0.56 + 0.44 * rootCrevice) * (0.68 + 0.50 * tipGlow) + strand,
      tone: lockTone,
      crevice: (1.0 - rootCrevice) * 0.58,
      inLock: inLock
    };
  }

  // Crisp scalloped bird feathers with central rachis shaft, fine barbules & dark edge AO
  function featherRows(u, v, cols, rows, seed) {
    var rowF = v * rows;
    var rowI = Math.floor(rowF);
    var rv = rowF - rowI;
    var stagger = (rowI & 1) ? 0.5 : 0.0;
    var colF = u * cols + stagger;
    var colI = Math.floor(colF);
    var ru = colF - colI;
    var dx = (ru - 0.5) * 2.0;
    var arch = Math.sqrt(Math.max(0, 1.0 - dx * dx * 0.88));
    var edgeDist = arch - rv;
    var edgeAO = edgeDist < 0.14 ? Math.max(0.32, edgeDist / 0.14) : 1.0;
    var shaft = Math.abs(dx) < 0.07 ? 1.20 : 1.0;
    var barb = (vnoise(u * cols * 6.5 + Math.abs(dx) * 3.5, v * rows * 3.5, seed + 29) - 0.48) * 0.26;
    var fTone = hash2(colI, rowI, seed + 11);
    return { shade: (0.66 + 0.46 * (1.0 - rv * 0.50)) * edgeAO * shaft + barb, tone: fTone, rv: rv };
  }

  // Sunlit, high-clarity species palettes calibrated right beside sheep2_2k.jpg!
  var COATS = {
    // 15 Scottish Wildlife Species
    woolly_mammoth:   { base: [164, 108, 66],  accent: [216, 166, 114], dark: [64, 38, 22],  horn: [244, 236, 210], hoof: [58, 48, 40],  nose: [118, 82, 58],   eye: [204, 142, 48], pat: 'shaggy',  seed: 101 },
    woolly_rhino:     { base: [164, 150, 134], accent: [208, 194, 174], dark: [68, 58, 48],  horn: [224, 212, 184], hoof: [56, 50, 44],  nose: [98, 86, 76],    eye: [192, 142, 58], pat: 'shaggy',  seed: 109 },
    brown_bear:       { base: [166, 114, 68],  accent: [224, 178, 126], dark: [60, 36, 20],  horn: [72, 60, 48],    hoof: [42, 34, 28],  nose: [46, 36, 32],    eye: [188, 126, 42], pat: 'shaggy',  seed: 117 },
    wild_boar:        { base: [148, 124, 102], accent: [198, 174, 146], dark: [56, 44, 34],  horn: [244, 236, 212], hoof: [44, 36, 30],  nose: [176, 122, 112], eye: [196, 134, 46], pat: 'bristle', seed: 125 },
    eurasian_lynx:    { base: [216, 184, 142], accent: [246, 234, 214], dark: [72, 52, 34],  horn: [58, 46, 38],    hoof: [62, 50, 40],  nose: [182, 118, 112], eye: [236, 192, 52], pat: 'spotted', seed: 133, slit: 1 },
    scottish_wildcat: { base: [176, 166, 148], accent: [228, 220, 202], dark: [30, 28, 24],  horn: [48, 42, 38],    hoof: [42, 38, 34],  nose: [180, 116, 110], eye: [162, 222, 66], pat: 'tabby',   seed: 141, slit: 1 },
    red_deer:         { base: [196, 122, 68],  accent: [244, 222, 192], dark: [86, 48, 24],  horn: [226, 208, 174], hoof: [44, 36, 32],  nose: [58, 46, 40],    eye: [178, 120, 48], pat: 'dappled', seed: 149 },
    aurochs:          { base: [138, 94, 62],   accent: [204, 162, 118], dark: [44, 28, 18],  horn: [242, 232, 204], hoof: [40, 32, 28],  nose: [64, 52, 46],    eye: [186, 126, 46], pat: 'shaggy',  seed: 157 },
    giant_irish_elk:  { base: [176, 128, 84],  accent: [240, 220, 188], dark: [72, 46, 28],  horn: [236, 218, 184], hoof: [44, 36, 30],  nose: [62, 50, 44],    eye: [180, 126, 54], pat: 'dappled', seed: 165 },
    golden_eagle:     { base: [156, 108, 58],  accent: [242, 198, 102], dark: [52, 34, 18],  horn: [242, 198, 58],  hoof: [230, 186, 56], nose: [242, 198, 58], eye: [244, 200, 48], pat: 'feather', seed: 173 },
    pigeon:           { base: [176, 186, 200], accent: [108, 188, 158], dark: [54, 60, 72],  horn: [92, 86, 82],    hoof: [208, 104, 98], nose: [232, 228, 222], eye: [236, 144, 46], pat: 'pigeon',  seed: 181 },
    robin:            { base: [164, 134, 100], accent: [238, 102, 44],  dark: [74, 58, 42],  horn: [58, 50, 44],    hoof: [150, 114, 86], nose: [58, 50, 44],   eye: [122, 92, 60],  pat: 'feather', seed: 189 },
    crow:             { base: [56, 64, 80],    accent: [98, 114, 144],  dark: [18, 20, 28],  horn: [48, 52, 60],    hoof: [36, 40, 46],   nose: [48, 52, 60],   eye: [132, 148, 170], pat: 'feather', seed: 197 },
    seagull:          { base: [242, 245, 250], accent: [164, 176, 190], dark: [36, 40, 48],  horn: [244, 204, 60],  hoof: [236, 194, 66], nose: [244, 204, 60], eye: [242, 202, 58], pat: 'gull',    seed: 205 },
    cave_bat:         { base: [112, 88, 76],   accent: [158, 128, 112], dark: [36, 26, 22],  horn: [166, 138, 122], hoof: [54, 42, 36],   nose: [138, 100, 90], eye: [212, 78, 56],  pat: 'bat',     seed: 213 },
    // 6 Core Custom 4K Mobs
    wolf:             { base: [180, 178, 172], accent: [240, 236, 228], dark: [62, 62, 68],  horn: [62, 54, 48],    hoof: [52, 46, 42],   nose: [34, 30, 30],   eye: [240, 192, 48], pat: 'fur',     seed: 221 },
    dog:              { base: [178, 128, 80],  accent: [242, 214, 168], dark: [64, 42, 24],  horn: [222, 172, 62],  hoof: [64, 50, 40],   nose: [34, 28, 26],   eye: [196, 132, 48], pat: 'fur',     seed: 229 },
    blackcat:         { base: [22, 26, 34],    accent: [56, 66, 84],    dark: [8, 9, 13],    horn: [180, 188, 200], hoof: [14, 16, 22],   nose: [136, 88, 98],  eye: [86, 216, 94],  pat: 'blackcat', seed: 237, slit: 1 },
    coo:              { base: [214, 118, 52],  accent: [246, 168, 94],  dark: [84, 40, 16],  horn: [242, 232, 204], hoof: [46, 38, 32],   nose: [128, 92, 74],  eye: [168, 108, 44], pat: 'shaggy',  seed: 245 },
    blackskel:        { base: [56, 62, 76],    accent: [152, 36, 42],   dark: [20, 22, 30],  horn: [206, 198, 182], hoof: [36, 40, 48],   nose: [22, 22, 28],   eye: [255, 138, 32], pat: 'steelbone', seed: 253 },
    nspider:          { base: [28, 32, 44],    accent: [228, 28, 42],   dark: [9, 10, 15],   horn: [196, 26, 38],   hoof: [16, 18, 26],   nose: [30, 22, 28],   eye: [255, 48, 34],  pat: 'chitin',  seed: 261 }
  };

  function paintAtlasRGBA(kind, size) {
    var sz = size || 1024;
    if (!window.__noRealPerf351 && !/[?&]noRealPerf351=1/.test(location.search || '') && (window.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0) && sz > 256) sz = 256;
    var cfg = COATS[kind] || COATS.wolf;
    var data = new Uint8ClampedArray(sz * sz * 4);
    var bR = cfg.base[0], bG = cfg.base[1], bB = cfg.base[2];
    var aR = cfg.accent[0], aG = cfg.accent[1], aB = cfg.accent[2];
    var dR = cfg.dark[0], dG = cfg.dark[1], dB = cfg.dark[2];
    var hR = cfg.horn[0], hG = cfg.horn[1], hB = cfg.horn[2];
    var fR = cfg.hoof[0], fG = cfg.hoof[1], fB = cfg.hoof[2];
    var nR = cfg.nose[0], nG = cfg.nose[1], nB = cfg.nose[2];
    var eR = cfg.eye[0],  eG = cfg.eye[1],  eB = cfg.eye[2];
    var pat = cfg.pat;
    var sd = cfg.seed;

    var xCut = (0.725 * sz) | 0;
    var yCoat = (0.685 * sz) | 0;
    var yHorn = (0.365 * sz) | 0;
    var yHoof = (0.635 * sz) | 0;
    var yNose = (0.805 * sz) | 0;

    for (var y = 0; y < sz; y++) {
      var v = y / sz;
      var rowOff = y * sz * 4;
      for (var x = 0; x < sz; x++) {
        var u = x / sz;
        var idx = rowOff + x * 4;
        var r = bR, g = bG, b = bB;

        if (x < xCut && y < yCoat) {
          var lu = u / 0.725, lv = v / 0.685;
          var macro = fbm(lu * 6.0, lv * 6.0, sd);
          var warmShift = (vnoise(lu * 12.0, lv * 12.0, sd + 77) - 0.5) * 14;

          if (pat === 'blackcat') {
            // Silky satin-black directional fur sheen: unmistakable jet-black (#0c0e12) with
            // crisp cool-slate directional hair highlights (#28303e -> #384456) so every 3D muscle reads!
            var bc = furLocks(lu, lv, 76, 58, sd, 0.22);
            var bcl = clumpField(lu, lv, 26, 22, sd + 17);
            var hair = Math.max(0, Math.min(1, bc.shade * 0.68 + bcl.dome * 0.24 + bcl.topLit * 0.18));
            var sheen = Math.pow(Math.max(0, hair - 0.34) / 0.66, 1.55);
            r = dR + (bR - dR) * hair * 1.10 + (aR - bR) * sheen * 0.92;
            g = dG + (bG - dG) * hair * 1.14 + (aG - bG) * sheen * 0.96;
            b = dB + (bB - dB) * hair * 1.24 + (aB - bB) * sheen * 1.08;
          } else if (pat === 'steelbone') {
            // Forged dark-steel armor with hammered silver edge-wear, fine scratches & rivets
            var hm = fbm(lu * 20, lv * 20, sd);
            var scr = vnoise(lu * 84, lv * 14, sd + 9) * 0.24 + vnoise(lu * 18, lv * 76, sd + 23) * 0.16;
            var edgeWear = Math.abs(((lv * 5) % 1) - 0.5);
            var bevel = edgeWear > 0.44 ? (edgeWear > 0.47 ? -0.35 : 0.42) : 0;
            var rivetU = (lu * 10) % 1 - 0.5, rivetV = (lv * 10) % 1 - 0.5;
            var rivet = (rivetU * rivetU + rivetV * rivetV) < 0.014 ? 0.42 : 0;
            var m = Math.max(0.18, Math.min(1.55, 0.58 + hm * 0.54 + scr + rivet + bevel));
            r = dR + (bR - dR) * m * 1.55;
            g = dG + (bG - dG) * m * 1.60;
            b = dB + (bB - dB) * m * 1.72;
          } else if (pat === 'chitin') {
            // Glossy blue-black obsidian spider chitin with crisp specular carapace ridges
            var ch = clumpField(lu, lv, 24, 24, sd);
            var grain = fbm(lu * 26, lv * 26, sd + 13);
            var gloss = Math.pow(Math.max(0, ch.dome * 0.66 + grain * 0.34 + ch.topLit * 0.30), 1.65);
            var mCh = 0.26 + gloss * 1.75;
            r = dR + (bR - dR) * mCh;
            g = dG + (bG - dG) * mCh * 1.08;
            b = dB + (bB - dB) * mCh * 1.32;
          } else if (pat === 'shaggy' || pat === 'fur' || pat === 'bristle') {
            // Fine sunlit photographic wool/fur locks calibrated to sheep2_2k.jpg!
            var cols = pat === 'shaggy' ? 62 : (pat === 'bristle' ? 74 : 72);
            var rows = pat === 'shaggy' ? 46 : (pat === 'bristle' ? 56 : 54);
            var fl = furLocks(lu, lv, cols, rows, sd, pat === 'shaggy' ? 0.30 : 0.20);
            var cl = clumpField(lu, lv, pat === 'shaggy' ? 24 : 28, pat === 'shaggy' ? 20 : 24, sd + 17);
            var counter = lv > 0.68 ? (lv - 0.68) * 1.05 : (lv < 0.22 ? -(0.22 - lv) * 0.38 : 0);
            var lockMix = Math.max(0, Math.min(1, fl.tone * 0.52 + cl.tone * 0.48 + counter * 0.55));
            var baseR = bR + (aR - bR) * lockMix * 0.68 + warmShift * 0.35;
            var baseG = bG + (aG - bG) * lockMix * 0.66 + warmShift * 0.22;
            var baseB = bB + (aB - bB) * lockMix * 0.62 - warmShift * 0.14;
            var lit = Math.max(0.24, Math.min(1.42,
              fl.shade * 0.78 + (0.48 + 0.52 * cl.dome + cl.topLit * 0.42) * (0.45 + 0.55 * cl.ridge) * 0.44 + (macro - 0.48) * 0.20 - fl.crevice * 0.24
            ));
            r = dR * (1 - Math.min(1, lit)) * 0.75 + baseR * lit;
            g = dG * (1 - Math.min(1, lit)) * 0.75 + baseG * lit;
            b = dB * (1 - Math.min(1, lit)) * 0.75 + baseB * lit;
          } else if (pat === 'spotted') {
            var flS = furLocks(lu, lv, 74, 56, sd, 0.18);
            var clS = clumpField(lu, lv, 26, 22, sd + 7);
            var sp = clumpField(lu, lv, 11, 11, sd + 55);
            var spot = (sp.dome > 0.50 && sp.tone > 0.34) ? (sp.dome - 0.50) * 2.2 : 0;
            spot = Math.min(0.88, spot);
            var litS = Math.max(0.28, Math.min(1.38, flS.shade * 0.78 + (0.50 + 0.50 * clS.dome + clS.topLit * 0.35) * 0.42 - flS.crevice * 0.18));
            var sR = bR * (1 - spot) + dR * spot, sG = bG * (1 - spot) + dG * spot, sB = bB * (1 - spot) + dB * spot;
            r = dR * (1 - Math.min(1, litS)) * 0.72 + sR * litS;
            g = dG * (1 - Math.min(1, litS)) * 0.72 + sG * litS;
            b = dB * (1 - Math.min(1, litS)) * 0.72 + sB * litS;
          } else if (pat === 'tabby') {
            var flT = furLocks(lu, lv, 76, 58, sd, 0.18);
            var wave = Math.sin((lu * 12.5 + fbm(lu * 4.5, lv * 4.5, sd) * 1.9) * 6.28318);
            var stripe = wave > 0.16 ? Math.min(1, (wave - 0.16) * 2.0) : 0;
            var litT = Math.max(0.26, Math.min(1.38, flT.shade * 0.92 + (macro - 0.48) * 0.20 - flT.crevice * 0.16));
            var tR = bR * (1 - stripe * 0.84) + dR * stripe * 0.84;
            var tG = bG * (1 - stripe * 0.84) + dG * stripe * 0.84;
            var tB = bB * (1 - stripe * 0.84) + dB * stripe * 0.84;
            r = dR * (1 - Math.min(1, litT)) * 0.72 + tR * litT;
            g = dG * (1 - Math.min(1, litT)) * 0.72 + tG * litT;
            b = dB * (1 - Math.min(1, litT)) * 0.72 + tB * litT;
          } else if (pat === 'dappled') {
            var flD = furLocks(lu, lv, 78, 60, sd, 0.16);
            var dp = clumpField(lu, lv, 13, 13, sd + 41);
            var dap = (dp.dome > 0.62 && dp.tone > 0.54) ? (dp.dome - 0.62) * 2.1 : 0;
            dap = Math.min(0.68, dap);
            var litD = Math.max(0.28, Math.min(1.38, flD.shade * 0.88 + (macro - 0.48) * 0.22 - flD.crevice * 0.16));
            var mR = bR * (1 - dap) + aR * dap, mG = bG * (1 - dap) + aG * dap, mB = bB * (1 - dap) + aB * dap;
            r = dR * (1 - Math.min(1, litD)) * 0.72 + mR * litD;
            g = dG * (1 - Math.min(1, litD)) * 0.72 + mG * litD;
            b = dB * (1 - Math.min(1, litD)) * 0.72 + mB * litD;
          } else if (pat === 'feather' || pat === 'pigeon' || pat === 'gull') {
            var fe = featherRows(lu, lv, 34, 28, sd);
            var litF = Math.max(0.26, Math.min(1.38, fe.shade * 0.92 + (macro - 0.48) * 0.18));
            var fMix = fe.tone * 0.36;
            var pR = bR + (aR - bR) * fMix, pG = bG + (aG - bG) * fMix, pB = bB + (aB - bB) * fMix;
            if (pat === 'pigeon') {
              if (Math.abs(lv - 0.42) < 0.055 || Math.abs(lv - 0.62) < 0.055) {
                pR = dR * 0.92; pG = dG * 0.92; pB = dB * 0.95;
              }
            } else if (pat === 'gull' && lv > 0.72) {
              pR = dR; pG = dG; pB = dB;
            }
            r = dR * (1 - Math.min(1, litF)) * 0.70 + pR * litF;
            g = dG * (1 - Math.min(1, litF)) * 0.70 + pG * litF;
            b = dB * (1 - Math.min(1, litF)) * 0.70 + pB * litF;
          } else {
            var fb = furLocks(lu, lv, 72, 54, sd, 0.18);
            var litB = Math.max(0.26, Math.min(1.32, fb.shade * 0.90 + (macro - 0.48) * 0.20));
            r = dR * (1 - Math.min(1, litB)) * 0.75 + bR * litB;
            g = dG * (1 - Math.min(1, litB)) * 0.75 + bG * litB;
            b = dB * (1 - Math.min(1, litB)) * 0.75 + bB * litB;
          }

        } else if (x < xCut && y >= yCoat) {
          var au = u / 0.725, av = (v - 0.685) / 0.315;
          if (pat === 'blackcat') {
            var bca = furLocks(au, av, 64, 34, sd + 43, 0.20);
            var mca = Math.max(0.22, Math.min(1.16, bca.shade * 0.72));
            r = dR * 0.60 + aR * mca * 0.68;
            g = dG * 0.60 + aG * mca * 0.70;
            b = dB * 0.60 + aB * mca * 0.76;
          } else if (pat === 'steelbone') {
            var weave = ((Math.floor(au * 112) + Math.floor(av * 72)) & 1) ? 1.08 : 0.88;
            var fray = fbm(au * 16, av * 16, sd + 31);
            var mCl = Math.max(0.30, Math.min(1.34, (0.58 + fray * 0.56) * weave));
            r = dR * 0.25 + aR * mCl;
            g = dG * 0.25 + aG * mCl;
            b = dB * 0.25 + aB * mCl;
          } else if (pat === 'chitin') {
            var cg = fbm(au * 16, av * 16, sd + 37);
            var mCg = 0.80 + cg * 0.40;
            r = aR * mCg; g = aG * mCg; b = aB * mCg;
          } else {
            var flA = (pat === 'feather' || pat === 'pigeon' || pat === 'gull')
              ? featherRows(au, av, 30, 18, sd + 37)
              : furLocks(au, av, 60, 36, sd + 37, 0.24);
            var litA = Math.max(0.30, Math.min(1.36, flA.shade * 0.88 + (fbm(au * 8, av * 8, sd + 5) - 0.48) * 0.20));
            r = dR * (1 - Math.min(1, litA)) * 0.42 + aR * litA;
            g = dG * (1 - Math.min(1, litA)) * 0.42 + aG * litA;
            b = dB * (1 - Math.min(1, litA)) * 0.42 + aB * litA;
          }

        } else if (y < yHorn) {
          var hu = (u - 0.725) / 0.275, hv = v / 0.365;
          var rings = Math.sin(hv * 52.0 + fbm(hu * 7, hv * 7, sd) * 3.0) * 0.12;
          var flute = Math.sin(hu * 30.0) * 0.06;
          var grad = 0.74 + 0.32 * hv;
          var hmN = (fbm(hu * 14, hv * 18, sd + 19) - 0.5) * 0.18;
          var mH = Math.max(0.36, Math.min(1.30, grad + rings + flute + hmN));
          var tipDark = (kind === 'coo' || kind === 'aurochs') && hv > 0.76 ? (hv - 0.76) * 2.8 : 0;
          tipDark = Math.min(0.72, tipDark);
          r = hR * mH * (1 - tipDark) + dR * tipDark;
          g = hG * mH * (1 - tipDark) + dG * tipDark;
          b = hB * mH * (1 - tipDark) + dB * tipDark;

        } else if (y < yHoof) {
          var fu = (u - 0.725) / 0.275, fv = (v - 0.365) / 0.270;
          var fg = fbm(fu * 16, fv * 16, sd + 27);
          var mF = 0.56 + fg * 0.56 + Math.sin(fv * 24) * 0.08;
          r = fR * mF; g = fG * mF; b = fB * mF;

        } else if (y < yNose) {
          var nu = (u - 0.725) / 0.275, nv = (v - 0.635) / 0.170;
          var pebble = clumpField(nu, nv, 18, 14, sd + 31);
          var mN = 0.62 + pebble.dome * 0.42 + pebble.topLit * 0.20;
          r = nR * mN; g = nG * mN; b = nB * mN;

        } else {
          // Realistic Sculpted 4K Eye: dark upper lash/lid shadow, crisp limbal ring,
          // deep radial iris gradient, vertical slit or round pupil, tiny specular catchlight!
          var eu = (u - 0.725) / 0.275, ev = (v - 0.805) / 0.195;
          var edx = (eu - 0.5) * 2.0, edy = (ev - 0.5) * 2.0;
          var ed = Math.sqrt(edx * edx + edy * edy);
          var ang = Math.atan2(edy, edx);
          var radial = 0.78 + 0.32 * vnoise(ang * 6.0 + 16, ed * 11.0, sd + 89);
          var isSlit = !!cfg.slit;
          var inPupil = isSlit
            ? (Math.abs(edx) < 0.16 * Math.max(0, 1 - edy * edy * 1.1) && Math.abs(edy) < 0.58)
            : (ed < 0.38);
          if (ed > 0.76 || edy < -0.58) {
            // Dark glossy upper eyelid/lash rim
            r = 10; g = 11; b = 15;
          } else if (inPupil) {
            r = 4; g = 4; b = 7;
          } else {
            var limbal = ed > 0.56 ? (1.0 - (ed - 0.56) / 0.20) * 0.65 + 0.35 : 1.0;
            var lidShade = edy < -0.25 ? 0.62 + (edy + 0.58) * 1.1 : 1.0;
            var irisGlow = radial * limbal * Math.min(1, lidShade) * (1.06 - ed * 0.24);
            r = eR * irisGlow; g = eG * irisGlow; b = eB * irisGlow;
          }
          // Crisp dual specular catchlights
          var c1x = edx + 0.22, c1y = edy + 0.20;
          var c2x = edx - 0.20, c2y = edy - 0.16;
          if (c1x * c1x + c1y * c1y < 0.022) { r = 252; g = 254; b = 255; }
          else if (c2x * c2x + c2y * c2y < 0.006) { r = 225; g = 236; b = 250; }
        }

        data[idx]     = clamp255(r);
        data[idx + 1] = clamp255(g);
        data[idx + 2] = clamp255(b);
        data[idx + 3] = 255;
      }
    }
    return data;
  }

  var TEX_CACHE = {};
  var MAT_CACHE = {};

  function makeCanvasOrDataTex(T3, rgba, sz) {
    var tex = null;
    try {
      if (WIN.document && typeof WIN.document.createElement === 'function') {
        var cv = WIN.document.createElement('canvas');
        cv.width = sz; cv.height = sz;
        var ctx = cv.getContext && cv.getContext('2d');
        if (ctx && typeof ctx.createImageData === 'function') {
          var img = ctx.createImageData(sz, sz);
          img.data.set(rgba);
          ctx.putImageData(img, 0, 0);
          tex = new T3.CanvasTexture(cv);
        }
      }
    } catch (_) {}
    if (!tex) {
      tex = new T3.DataTexture(rgba, sz, sz, T3.RGBAFormat);
    }
    tex.flipY = false;
    tex.wrapS = T3.ClampToEdgeWrapping;
    tex.wrapT = T3.ClampToEdgeWrapping;
    tex.minFilter = T3.LinearMipmapLinearFilter;
    tex.magFilter = T3.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    tex.userData = tex.userData || {};
    tex.userData.__rgba = rgba;
    tex.userData.__size = sz;
    return tex;
  }

  // Build matching 512x512 procedural bump map straight from the 1024x1024 painted coat relief!
  function buildBumpRGBA(rgba, srcSz, dstSz) {
    var bSz = dstSz || 512;
    var out = new Uint8ClampedArray(bSz * bSz * 4);
    var step = Math.max(1, (srcSz / bSz) | 0);
    for (var y = 0; y < bSz; y++) {
      var sy = Math.min(srcSz - 1, y * step);
      var rowOut = y * bSz * 4;
      var rowIn = sy * srcSz * 4;
      for (var x = 0; x < bSz; x++) {
        var sx = Math.min(srcSz - 1, x * step);
        var i0 = rowIn + sx * 4;
        var lum = (rgba[i0] * 0.299 + rgba[i0 + 1] * 0.587 + rgba[i0 + 2] * 0.114);
        // Enhance local contrast so individual fur locks, wool tufts & steel ridges catch real 3D light
        var v = clamp255((lum - 128) * 1.45 + 128);
        var o = rowOut + x * 4;
        out[o] = v; out[o + 1] = v; out[o + 2] = v; out[o + 3] = 255;
      }
    }
    return out;
  }

  var BUMP_CACHE = {};

  function getCoatMaterial(T3, kind) {
    if (MAT_CACHE[kind]) return MAT_CACHE[kind];
    var sz = U.atlasSize || 1024;
    if (!window.__noRealPerf351 && !/[?&]noRealPerf351=1/.test(location.search || '') && (window.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0) && sz > 256) sz = 256;
    var rgba = paintAtlasRGBA(kind, sz);
    var tex = makeCanvasOrDataTex(T3, rgba, sz);
    TEX_CACHE[kind] = tex;
    var bSz = sz <= 256 ? 256 : 512;
    var bRgba = buildBumpRGBA(rgba, sz, bSz);
    var bTex = makeCanvasOrDataTex(T3, bRgba, bSz);
    BUMP_CACHE[kind] = bTex;

    var cfg = COATS[kind] || COATS.wolf;
    var pat = cfg.pat;
    var bScale = (pat === 'steelbone') ? 0.048 : ((pat === 'chitin' || pat === 'blackcat') ? 0.034 : 0.044);
    var shine = (pat === 'chitin') ? 54 : ((pat === 'steelbone') ? 44 : ((pat === 'blackcat') ? 32 : 14));
    var specHex = (pat === 'chitin') ? 0x3b4866 : ((pat === 'steelbone') ? 0x555e70 : ((pat === 'blackcat') ? 0x38465a : 0x22201d));

    var mat;
    if (typeof T3.MeshPhongMaterial === 'function') {
      mat = new T3.MeshPhongMaterial({
        map: tex,
        bumpMap: bTex,
        bumpScale: bScale,
        vertexColors: true,
        color: 0xffffff,
        specular: specHex,
        shininess: shine
      });
    } else {
      mat = new T3.MeshLambertMaterial({ map: tex, vertexColors: true, color: 0xffffff });
    }
    mat.userData = mat.userData || {};
    mat.userData.__bumpRgba = bRgba;
    mat.userData.__bumpSize = 512;
    mat.userData.__bumpScale = bScale;
    mat.userData.__shininess = shine;
    mat.userData.__specHex = specHex;
    MAT_CACHE[kind] = mat;
    U.texCount++;
    return mat;
  }

  /* =========================================================================
     2. Showcase AAA 4K Anatomical Sculpting Primitives (100% Indexed, Smooth)
     ========================================================================= */
  function createBag() { return { pos: [], uv: [], idx: [] }; }

  function mapUV(reg, u, v) {
    var cu = u < 0.015 ? 0.015 : (u > 0.985 ? 0.985 : u);
    var cv = v < 0.015 ? 0.015 : (v > 0.985 ? 0.985 : v);
    return [reg[0] + cu * reg[2], reg[1] + cv * reg[3]];
  }

  function rotPt(x, y, z, rx, ry, rz) {
    var cy, sy, cx, sx, cz, sz, t;
    if (rx) { cx = Math.cos(rx); sx = Math.sin(rx); t = y * cx - z * sx; z = y * sx + z * cx; y = t; }
    if (ry) { cy = Math.cos(ry); sy = Math.sin(ry); t = x * cy + z * sy; z = -x * sy + z * cy; x = t; }
    if (rz) { cz = Math.cos(rz); sz = Math.sin(rz); t = x * cz - y * sz; y = x * sz + y * cz; x = t; }
    return [x, y, z];
  }

  // Multi-section anatomical loft with dorsal spine crest & ventral flank tuck
  function addLoft(bag, rings, segs, reg) {
    var n = rings.length;
    if (n < 2) return;
    var base = bag.pos.length / 3;
    var stride = segs + 1;
    var lens = [0];
    for (var i = 1; i < n; i++) {
      var dx = rings[i][0] - rings[i - 1][0];
      var dy = rings[i][1] - rings[i - 1][1];
      var dz = rings[i][2] - rings[i - 1][2];
      lens.push(lens[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz));
    }
    var tot = lens[n - 1] || 1;
    for (var r = 0; r < n; r++) {
      var rg = rings[r];
      var v = lens[r] / tot;
      var dPinch = rg[5] || 0;
      var vTuck = rg[6] || 0;
      for (var s = 0; s <= segs; s++) {
        var u = s / segs;
        var a = u * Math.PI * 2;
        var ca = Math.cos(a), sa = Math.sin(a);
        var xMod = 1.0 - dPinch * Math.max(0, sa) * 0.30 - vTuck * Math.max(0, -sa) * 0.22;
        var yMod = 1.0 + dPinch * Math.max(0, sa) * 0.14 - vTuck * Math.max(0, -sa) * 0.24;
        bag.pos.push(rg[0] + ca * rg[3] * xMod, rg[1] + sa * rg[4] * yMod, rg[2]);
        var uv = mapUV(reg, u, v);
        bag.uv.push(uv[0], uv[1]);
      }
    }
    for (var r2 = 0; r2 < n - 1; r2++) {
      for (var s2 = 0; s2 < segs; s2++) {
        var a0 = base + r2 * stride + s2;
        var a1 = a0 + 1;
        var b0 = base + (r2 + 1) * stride + s2;
        var b1 = b0 + 1;
        bag.idx.push(a0, b0, a1, a1, b0, b1);
      }
    }
    var rFirst = rings[0], rLast = rings[n - 1];
    var dz0 = rings[1][2] - rFirst[2], dz1 = rLast[2] - rings[n - 2][2];
    var cap0 = bag.pos.length / 3;
    bag.pos.push(rFirst[0], rFirst[1], rFirst[2] - Math.sign(dz0 || 1) * Math.min(rFirst[3], rFirst[4]) * 0.35);
    var uv0 = mapUV(reg, 0.5, 0.02);
    bag.uv.push(uv0[0], uv0[1]);
    for (var s3 = 0; s3 < segs; s3++) bag.idx.push(cap0, base + s3 + 1, base + s3);

    var cap1 = bag.pos.length / 3;
    bag.pos.push(rLast[0], rLast[1], rLast[2] + Math.sign(dz1 || 1) * Math.min(rLast[3], rLast[4]) * 0.35);
    var uv1 = mapUV(reg, 0.5, 0.98);
    bag.uv.push(uv1[0], uv1[1]);
    var lastOff = base + (n - 1) * stride;
    for (var s4 = 0; s4 < segs; s4++) bag.idx.push(cap1, lastOff + s4, lastOff + s4 + 1);
  }

  function addEllipsoid(bag, cx, cy, cz, rx, ry, rz, segW, segH, reg, rotX, rotY, rotZ) {
    var base = bag.pos.length / 3;
    var stride = segW + 1;
    for (var j = 0; j <= segH; j++) {
      var v = j / segH;
      var phi = v * Math.PI;
      var sp = Math.sin(phi), cp = Math.cos(phi);
      for (var i = 0; i <= segW; i++) {
        var u = i / segW;
        var th = u * Math.PI * 2;
        var lx = Math.cos(th) * sp * rx;
        var ly = cp * ry;
        var lz = Math.sin(th) * sp * rz;
        if (rotX || rotY || rotZ) {
          var p = rotPt(lx, ly, lz, rotX || 0, rotY || 0, rotZ || 0);
          lx = p[0]; ly = p[1]; lz = p[2];
        }
        bag.pos.push(cx + lx, cy + ly, cz + lz);
        var uv = mapUV(reg, u, v);
        bag.uv.push(uv[0], uv[1]);
      }
    }
    for (var j2 = 0; j2 < segH; j2++) {
      for (var i2 = 0; i2 < segW; i2++) {
        var a = base + j2 * stride + i2;
        var b = a + 1;
        var c = a + stride;
        var d = c + 1;
        bag.idx.push(a, c, b, b, c, d);
      }
    }
  }

  // Catmull-Rom curve subdivider for silky-smooth 4K horns, tusks, necks & tails
  function smoothCurve(pts, rads, subPerSeg) {
    var n = pts.length;
    if (n < 3) return { pts: pts, rads: rads };
    var sp = subPerSeg || 3;
    var outP = [], outR = [];
    for (var i = 0; i < n - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      var r1 = Array.isArray(rads) ? rads[i] : rads;
      var r2 = Array.isArray(rads) ? rads[i + 1] : rads;
      var steps = (i === n - 2) ? sp : sp - 1;
      for (var s = 0; s <= steps; s++) {
        var t = s / sp, t2 = t * t, t3 = t2 * t;
        var pt = [0, 0, 0];
        for (var c = 0; c < 3; c++) {
          pt[c] = 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3);
        }
        outP.push(pt);
        if (Array.isArray(r1) && Array.isArray(r2)) outR.push([r1[0] + (r2[0] - r1[0]) * t, r1[1] + (r2[1] - r1[1]) * t]);
        else outR.push(r1 + (r2 - r1) * t);
      }
    }
    return { pts: outP, rads: outR };
  }

  // Smooth parallel-transport swept tube (zero twist kinks!)
  function addSweptTube(bag, pts, radii, segs, reg) {
    var n = pts.length;
    if (n < 2) return;
    var base = bag.pos.length / 3;
    var stride = segs + 1;
    var lens = [0];
    for (var i = 1; i < n; i++) {
      var dx = pts[i][0] - pts[i - 1][0];
      var dy = pts[i][1] - pts[i - 1][1];
      var dz = pts[i][2] - pts[i - 1][2];
      lens.push(lens[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz));
    }
    var tot = lens[n - 1] || 1;
    var prevU = null;

    for (var k = 0; k < n; k++) {
      var p = pts[k];
      var pPrev = pts[Math.max(0, k - 1)];
      var pNext = pts[Math.min(n - 1, k + 1)];
      var tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1], tz = pNext[2] - pPrev[2];
      var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      var ux, uy, uz;
      if (!prevU) {
        var rx = 0, ry = 1, rz = 0;
        if (Math.abs(ty) > 0.92) { rx = 1; ry = 0; rz = 0; }
        ux = ry * tz - rz * ty; uy = rz * tx - rx * tz; uz = rx * ty - ry * tx;
      } else {
        var dot = prevU[0] * tx + prevU[1] * ty + prevU[2] * tz;
        ux = prevU[0] - dot * tx; uy = prevU[1] - dot * ty; uz = prevU[2] - dot * tz;
      }
      var ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;
      prevU = [ux, uy, uz];
      var vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;

      var rad = Array.isArray(radii) ? radii[k] : radii;
      var radX = Array.isArray(rad) ? rad[0] : rad;
      var radY = Array.isArray(rad) ? rad[1] : rad;
      var v = lens[k] / tot;
      for (var s = 0; s <= segs; s++) {
        var u = s / segs;
        var a = u * Math.PI * 2;
        var ca = Math.cos(a) * radX, sa = Math.sin(a) * radY;
        bag.pos.push(
          p[0] + ux * ca + vx * sa,
          p[1] + uy * ca + vy * sa,
          p[2] + uz * ca + vz * sa
        );
        var uv = mapUV(reg, u, v);
        bag.uv.push(uv[0], uv[1]);
      }
    }
    for (var k2 = 0; k2 < n - 1; k2++) {
      for (var s2 = 0; s2 < segs; s2++) {
        var a0 = base + k2 * stride + s2;
        var a1 = a0 + 1;
        var b0 = base + (k2 + 1) * stride + s2;
        var b1 = b0 + 1;
        bag.idx.push(a0, b0, a1, a1, b0, b1);
      }
    }
    var c0 = bag.pos.length / 3;
    bag.pos.push(pts[0][0], pts[0][1], pts[0][2]);
    var uv0 = mapUV(reg, 0.5, 0.02);
    bag.uv.push(uv0[0], uv0[1]);
    for (var s3 = 0; s3 < segs; s3++) bag.idx.push(c0, base + s3 + 1, base + s3);

    var c1 = bag.pos.length / 3;
    bag.pos.push(pts[n - 1][0], pts[n - 1][1], pts[n - 1][2]);
    var uv1 = mapUV(reg, 0.5, 0.98);
    bag.uv.push(uv1[0], uv1[1]);
    var lo = base + (n - 1) * stride;
    for (var s4 = 0; s4 < segs; s4++) bag.idx.push(c1, lo + s4, lo + s4 + 1);
  }

  // Sculpted concave animal ear with recessed dark inner-ear hollow
  function addHollowEar(bag, side, bx, by, bz, tx, ty, tz, w, thick, fwdSign, coatReg, innerReg) {
    var mx = (bx + tx) * 0.5 + side * w * 0.14;
    var my = (by + ty) * 0.5;
    var mz = (bz + tz) * 0.5 - fwdSign * thick * 0.35;
    addSweptTube(bag, [[bx, by, bz], [mx, my, mz], [tx, ty, tz]], [[w * 0.72, thick * 0.65], [w * 0.54, thick * 0.45], [w * 0.12, thick * 0.15]], 8, coatReg);
    addEllipsoid(bag, mx, my, mz + fwdSign * thick * 0.48, w * 0.40, Math.abs(ty - by) * 0.36, thick * 0.28, 8, 6, innerReg);
  }

  // Realistic sculpted eyes set cleanly into brow sockets (no floating cartoon dots!)
  function addEyePair(bag, x, y, z, r, fwdSign, coatReg) {
    var f = fwdSign || 1;
    addEllipsoid(bag, -x, y, z, r, r * 0.86, r * 0.72, 10, 8, UV.EYE);
    addEllipsoid(bag,  x, y, z, r, r * 0.86, r * 0.72, 10, 8, UV.EYE);
    if (coatReg) {
      // Sculpted overhanging brow ridge + lower cheek socket rim
      addEllipsoid(bag, -x * 0.94, y + r * 0.76, z - f * r * 0.14, r * 1.18, r * 0.46, r * 0.92, 8, 6, coatReg);
      addEllipsoid(bag,  x * 0.94, y + r * 0.76, z - f * r * 0.14, r * 1.18, r * 0.46, r * 0.92, 8, 6, coatReg);
      addEllipsoid(bag, -x * 0.96, y - r * 0.68, z - f * r * 0.22, r * 0.98, r * 0.34, r * 0.74, 8, 6, coatReg);
      addEllipsoid(bag,  x * 0.96, y - r * 0.68, z - f * r * 0.22, r * 0.98, r * 0.34, r * 0.74, 8, 6, coatReg);
    }
  }

  // True S-Curve Anatomical Animal Leg (matches sheep2.glb's side profile!)
  // Flared upper thigh/shoulder blending into torso -> angled elbow/stifle -> crisp rear hock or front knee ->
  // slender cannon -> fetlock/pastern -> sculpted 3-toe paw or split cloven hoof grounded at y = 0.000!
  function addAnatLeg(bag, height, rTop, rMid, rBot, hoofH, footZ, isPaw, isRear, fwdSign) {
    var f = fwdSign || -1;
    var pts, rads;
    if (isRear) {
      // True hind-leg S-curve: flared muscular thigh -> forward stifle -> backward hock -> vertical cannon -> foot
      pts = [
        [0,  0.14 * height, -f * 0.03 * height],
        [0,  0.00 * height,  f * 0.02 * height],
        [0, -0.18 * height,  f * 0.06 * height],  // forward stifle
        [0, -0.34 * height, -f * 0.02 * height],
        [0, -0.50 * height, -f * 0.115 * height], // crisp backward-angled rear hock!
        [0, -0.64 * height, -f * 0.085 * height],
        [0, -0.78 * height, -f * 0.040 * height], // slim vertical metatarsus
        [0, -0.89 * height,  f * footZ * 0.12],   // fetlock
        [0, -height + Math.max(hoofH * 0.95, rBot * 0.95), f * footZ * 0.34]
      ];
      rads = [
        [rTop * 1.24, rTop * 1.54], // wide flared muscular upper thigh!
        [rTop * 1.18, rTop * 1.44],
        [rTop * 1.00, rTop * 1.20],
        [rMid * 1.02, rMid * 1.16],
        [rMid * 0.90, rMid * 1.08], // hock
        [rBot * 0.96, rBot * 1.04],
        [rBot * 0.84, rBot * 0.88], // slim cannon
        [rBot * 0.82, rBot * 0.86],
        [rBot * 0.94, rBot * 0.98]
      ];
    } else {
      // True front-leg articulation: flared shoulder -> back elbow -> straight forearm -> knee -> slim cannon -> foot
      pts = [
        [0,  0.14 * height,  f * 0.02 * height],
        [0,  0.00 * height, -f * 0.02 * height],
        [0, -0.20 * height, -f * 0.065 * height], // tucked elbow
        [0, -0.36 * height, -f * 0.035 * height],
        [0, -0.50 * height,  f * 0.015 * height], // front knee (carpus)
        [0, -0.65 * height,  f * 0.005 * height],
        [0, -0.78 * height,  f * 0.010 * height], // slim cannon
        [0, -0.89 * height,  f * footZ * 0.18],   // fetlock
        [0, -height + Math.max(hoofH * 0.95, rBot * 0.95), f * footZ * 0.38]
      ];
      rads = [
        [rTop * 1.20, rTop * 1.44], // wide flared shoulder muscle!
        [rTop * 1.14, rTop * 1.32],
        [rTop * 0.96, rTop * 1.12],
        [rMid * 1.00, rMid * 1.08],
        [rMid * 0.92, rMid * 0.98], // knee
        [rBot * 0.96, rBot * 1.00],
        [rBot * 0.84, rBot * 0.86], // slim cannon
        [rBot * 0.82, rBot * 0.86],
        [rBot * 0.94, rBot * 0.98]
      ];
    }
    addSweptTube(bag, pts, rads, 10, UV.COAT);

    var fh = Math.max(0.018, hoofH);
    if (isPaw) {
      addEllipsoid(bag, 0, -height + fh * 0.46, f * footZ * 0.56, rBot * 1.16, fh * 0.46, footZ * 0.62, 10, 6, UV.HOOF);
      for (var t = -1; t <= 1; t++) {
        addEllipsoid(bag, t * rBot * 0.54, -height + fh * 0.36, f * (footZ * 0.92 - Math.abs(t) * footZ * 0.14), rBot * 0.42, fh * 0.36, footZ * 0.36, 8, 5, UV.HOOF);
      }
    } else {
      var cleft = rBot * 0.44;
      addEllipsoid(bag, -cleft, -height + fh * 0.46, f * footZ * 0.46, rBot * 0.54, fh * 0.46, footZ * 0.64, 8, 6, UV.HOOF);
      addEllipsoid(bag,  cleft, -height + fh * 0.46, f * footZ * 0.46, rBot * 0.54, fh * 0.46, footZ * 0.64, 8, 6, UV.HOOF);
      addEllipsoid(bag, 0, -height + fh * 0.90, -f * footZ * 0.14, rBot * 0.62, fh * 0.26, footZ * 0.26, 6, 5, UV.HOOF);
    }
  }

  // Layered Multi-Tier Cambered Aerodynamic Bird Wing + 6 Visibly Separated Fanned Primary Flight Feathers!
  function addCamberedWing(bag, side, span, rootChord, tipChord, thickness, sweepBack, dihedral, reg, tipReg) {
    var base = bag.pos.length / 3;
    var spanSteps = 10, chordSegs = 12;
    var stride = chordSegs + 1;
    for (var i = 0; i <= spanSteps; i++) {
      var u = i / spanSteps;
      var x = side * u * span * 0.88;
      var chord = rootChord * (1 - u * 0.66) + tipChord * (u * 0.66);
      var thick = thickness * (1 - u * 0.78);
      var zOff = sweepBack * Math.pow(u, 1.28);
      var yOff = dihedral * Math.sin(u * Math.PI * 0.82) - u * u * thickness * 0.48;
      for (var j = 0; j <= chordSegs; j++) {
        var v = j / chordSegs;
        var a = v * Math.PI * 2;
        var ca = Math.cos(a), sa = Math.sin(a);
        var zLocal = (ca - 0.18) * chord * 0.5;
        var camber = (1.0 - ca * ca) * thick * 0.38;
        var yLocal = sa * thick * 0.52 * (0.68 - 0.32 * ca) + camber;
        bag.pos.push(x, yOff + yLocal, zOff + zLocal);
        var uv = mapUV(reg, u, v);
        bag.uv.push(uv[0], uv[1]);
      }
    }
    for (var i2 = 0; i2 < spanSteps; i2++) {
      for (var j2 = 0; j2 < chordSegs; j2++) {
        var a0 = base + i2 * stride + j2;
        var a1 = a0 + 1;
        var b0 = base + (i2 + 1) * stride + j2;
        var b1 = b0 + 1;
        if (side > 0) bag.idx.push(a0, b0, a1, a1, b0, b1);
        else bag.idx.push(a0, a1, b0, a1, b1, b0);
      }
    }
    // Layered upper wing covert shoulder ridge
    addSweptTube(bag, [
      [0, thickness * 0.25, -rootChord * 0.18],
      [side * span * 0.35, dihedral * 0.72 + thickness * 0.20, sweepBack * 0.30 - rootChord * 0.12],
      [side * span * 0.68, dihedral * 0.82 + thickness * 0.08, sweepBack * 0.65 - tipChord * 0.10]
    ], [[rootChord * 0.28, thickness * 0.42], [rootChord * 0.22, thickness * 0.32], [tipChord * 0.18, thickness * 0.18]], 8, reg);

    // 6 visibly separated, fanned primary flight-feather blades at the outer wingtip!
    var fReg = tipReg || reg;
    for (var f = 0; f < 6; f++) {
      var ft = f / 5;
      var fx0 = side * span * (0.76 + (1 - ft) * 0.10);
      var fx1 = side * span * (1.06 + (1 - Math.abs(ft - 0.28)) * 0.20 - ft * 0.14);
      var fz0 = sweepBack * 0.80 + (ft - 0.25) * tipChord * 0.85;
      var fz1 = fz0 + (ft * 0.92 + 0.08) * tipChord * 1.15;
      var fy0 = dihedral * 0.68 - ft * thickness * 0.18;
      var fy1 = fy0 + (1 - ft) * thickness * 0.35 - ft * thickness * 0.15;
      addSweptTube(bag, [
        [fx0, fy0, fz0],
        [(fx0 + fx1) * 0.5, (fy0 + fy1) * 0.5 + thickness * 0.10, (fz0 + fz1) * 0.5],
        [fx1, fy1, fz1]
      ], [[tipChord * 0.15, thickness * 0.16], [tipChord * 0.12, thickness * 0.10], [tipChord * 0.03, thickness * 0.04]], 6, fReg);
    }
  }

  // Fanned layered avian tail feathers
  function addFannedTail(bag, len, rootW, tipW, count, droop, reg) {
    var n = count || 7;
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      var x0 = t * rootW * 0.42;
      var x1 = t * tipW * 0.54;
      var lScale = 1.0 - Math.abs(t) * 0.14;
      addSweptTube(bag, [
        [x0, 0, 0],
        [(x0 + x1) * 0.5, -droop * 0.35 + (1 - Math.abs(t)) * 0.008, len * 0.52 * lScale],
        [x1, -droop, len * lScale]
      ], [[rootW * 0.20, 0.013], [tipW * 0.17, 0.009], [tipW * 0.07, 0.004]], 6, reg);
    }
  }

  // Dramatic scalloped bat wing membrane with 4 arched finger-bone struts
  function addBatWing(bag, side, span, chord, reg, boneReg) {
    var elbow = [side * span * 0.34, 0.045, -chord * 0.30];
    var wrist = [side * span * 0.62, 0.070, -chord * 0.44];
    addSweptTube(bag, [[0, 0, 0], elbow, wrist], [0.013, 0.011, 0.009], 6, boneReg);
    addSweptTube(bag, [wrist, [wrist[0] + side * 0.022, wrist[1] + 0.024, wrist[2] - 0.038]], [0.007, 0.002], 5, boneReg);
    var tips = [
      [side * span * 1.10,  0.03, -chord * 0.14],
      [side * span * 0.98, -0.02,  chord * 0.38],
      [side * span * 0.68, -0.035, chord * 0.60],
      [side * span * 0.34, -0.025, chord * 0.56]
    ];
    for (var i = 0; i < tips.length; i++) {
      var tp = tips[i];
      var mid = [(wrist[0] + tp[0]) * 0.5, (wrist[1] + tp[1]) * 0.5 + 0.022, (wrist[2] + tp[2]) * 0.5];
      addSweptTube(bag, [wrist, mid, tp], [0.008, 0.0055, 0.0025], 5, boneReg);
    }
    // Scalloped dark leathery membrane panels stretched between finger struts
    for (var m = 0; m < tips.length - 1; m++) {
      var a = tips[m], b = tips[m + 1];
      var mx = (a[0] + b[0]) * 0.5 * 0.94;
      var my = (a[1] + b[1]) * 0.5;
      var mz = (a[2] + b[2]) * 0.5 * 0.86; // scalloped inward trailing arc!
      var base = bag.pos.length / 3;
      var pts = [wrist, a, [mx, my, mz], b];
      for (var p = 0; p < 4; p++) {
        bag.pos.push(pts[p][0], pts[p][1], pts[p][2]);
        var uv = mapUV(reg, p / 3, (m + 0.5) / 3);
        bag.uv.push(uv[0], uv[1]);
      }
      // Double-sided thin membrane
      if (side > 0) {
        bag.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        bag.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      } else {
        bag.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        bag.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    // Inner plagiopatagium membrane between body, elbow, wrist & 4th finger
    var b2 = bag.pos.length / 3;
    var ip = [[0, 0, -chord * 0.15], elbow, wrist, tips[3], [0, -0.02, chord * 0.42]];
    for (var q = 0; q < ip.length; q++) {
      bag.pos.push(ip[q][0], ip[q][1], ip[q][2]);
      var uvi = mapUV(reg, q / 4, 0.5);
      bag.uv.push(uvi[0], uvi[1]);
    }
    bag.idx.push(b2, b2 + 1, b2 + 4, b2 + 1, b2 + 2, b2 + 3, b2 + 1, b2 + 3, b2 + 4);
    bag.idx.push(b2, b2 + 4, b2 + 1, b2 + 1, b2 + 3, b2 + 2, b2 + 1, b2 + 4, b2 + 3);
  }

  function finishBag(T3, bag) {
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(bag.pos, 3));
    g.setAttribute('uv', new T3.Float32BufferAttribute(bag.uv, 2));
    g.setIndex(bag.idx);
    g.computeVertexNormals();

    // Baked Anatomical Vertex-Color Ambient Occlusion (ZBrush / Blender daylight sky-bounce AO):
    // Warm sunlit lift on dorsal spine/crown/cheekbones, cool soft shadow AO under belly/throat/armpits/inner legs!
    var pos = g.attributes.position.array;
    var nrm = g.attributes.normal.array;
    var vCount = pos.length / 3;
    var yMin = 1e9, yMax = -1e9, xAbsMax = 0.001;
    for (var i = 0; i < pos.length; i += 3) {
      var py = pos[i + 1], px = Math.abs(pos[i]);
      if (py < yMin) yMin = py;
      if (py > yMax) yMax = py;
      if (px > xAbsMax) xAbsMax = px;
    }
    var ySpan = Math.max(0.001, yMax - yMin);
    var cols = new Float32Array(vCount * 3);
    for (var v = 0; v < vCount; v++) {
      var i3 = v * 3;
      var py2 = pos[i3 + 1];
      var px2 = Math.abs(pos[i3]);
      var ny = nrm[i3 + 1];
      var yFrac = (py2 - yMin) / ySpan; // 0 = underside, 1 = top dorsal crown
      // Hemisphere sky-bounce AO from normal.y + vertical cavity shading
      var hemi = 0.50 + 0.50 * ny; // 0 = straight down, 1 = straight up
      var ao = 0.56 + 0.34 * hemi + 0.22 * yFrac;
      // Subtle inner-leg / armpit / underside crevice darkening
      if (ny < -0.15 && yFrac < 0.45) ao -= 0.08 * (1.0 - px2 / xAbsMax);
      if (ao < 0.54) ao = 0.54;
      if (ao > 1.14) ao = 1.14;
      // Warm sunlight on top, cool sky-bounce in shadows!
      var warm = Math.max(0, hemi - 0.5) * 0.08;
      var cool = Math.max(0, 0.5 - hemi) * 0.08;
      cols[i3]     = Math.min(1.16, ao + warm - cool * 0.5);
      cols[i3 + 1] = Math.min(1.15, ao + warm * 0.6 - cool * 0.2);
      cols[i3 + 2] = Math.min(1.14, ao - warm * 0.4 + cool * 0.9);
    }
    g.setAttribute('color', new T3.Float32BufferAttribute(cols, 3));
    return g;
  }

  function makePart(T3, parent, name, x, y, z) {
    var g = new T3.Group();
    g.name = name;
    g.position.set(x || 0, y || 0, z || 0);
    parent.add(g);
    return g;
  }

  function attachBag(T3, part, bag, mat) {
    var geo = finishBag(T3, bag);
    var m = new T3.Mesh(geo, mat);
    m.castShadow = false;
    m.receiveShadow = false;
    part.add(m);
    return m;
  }


  /* =========================================================================
     3. Showcase AAA 4K Blueprints — ALL 15 Scottish Wildlife Species
        (Wildlife face -Z, seamless arched necks, flared thighs/shoulders,
         true S-curve rear hocks, grounded cleanly at y = 0.000, max <= 9 draws)
     ========================================================================= */
  var WILD_CACHE = {};

  function buildWildlifeBlueprint(T3, kind) {
    if (WILD_CACHE[kind]) return WILD_CACHE[kind];
    var parts = {};
    var add = function (k) { parts[k] = createBag(); return parts[k]; };
    var B, H, T, L, R, TK, TM;

    if (kind === 'woolly_mammoth') {
      // Museum Ice-Age Titan: clear neck dip behind high domed cranium, towering shoulder hump,
      // steep downward back slope to lower hindquarters, long shaggy belly skirt, ringed curved trunk!
      B = add('body');
      addLoft(B, [
        [0,  0.14, -1.04, 0.34, 0.36, 0.35, 0.08], // distinct neck dip behind high skull!
        [0,  0.44, -0.62, 0.62, 0.78, 0.58, 0.00], // towering shoulder hump!
        [0,  0.24, -0.18, 0.64, 0.66, 0.38, 0.08], // steep downward back slope
        [0,  0.02,  0.34, 0.56, 0.52, 0.28, 0.16], // lower sloping hindquarters
        [0, -0.14,  0.78, 0.40, 0.38, 0.24, 0.20],
        [0, -0.20,  1.04, 0.20, 0.20, 0.16, 0.18]
      ], 18, UV.COAT);
      // Long shaggy Ice-Age wool skirt draping over belly & upper legs
      addEllipsoid(B, 0, -0.32, -0.14, 0.60, 0.26, 0.86, 14, 8, UV.ACCENT);
      addEllipsoid(B, 0,  0.54, -0.58, 0.46, 0.30, 0.40, 14, 8, UV.COAT);
      for (var ms = -1; ms <= 1; ms += 2) {
        addEllipsoid(B, ms * 0.42, -0.06, -0.54, 0.28, 0.42, 0.36, 10, 8, UV.COAT);
        addEllipsoid(B, ms * 0.38, -0.16,  0.58, 0.25, 0.34, 0.36, 10, 8, UV.COAT);
      }

      H = add('head');
      addEllipsoid(H, 0,  0.06, -0.06, 0.40, 0.44, 0.42, 16, 12, UV.COAT);
      addEllipsoid(H, 0,  0.46, -0.04, 0.28, 0.30, 0.28, 14, 10, UV.COAT); // iconic high domed mammoth cranium!
      addEllipsoid(H, 0, -0.08, -0.34, 0.28, 0.26, 0.26, 12, 8, UV.COAT);
      addEllipsoid(H, 0, -0.26, -0.20, 0.19, 0.14, 0.24, 10, 8, UV.ACCENT);
      addEyePair(H, 0.25, 0.12, -0.34, 0.046, -1, UV.COAT);
      for (var me = -1; me <= 1; me += 2) {
        addEllipsoid(H, me * 0.38, 0.16, 0.08, 0.090, 0.20, 0.16, 10, 8, UV.COAT, 0, me * 0.35, 0);
        addEllipsoid(H, me * 0.40, 0.16, 0.04, 0.036, 0.12, 0.09, 8, 6, UV.ACCENT, 0, me * 0.35, 0);
      }
      // Huge sweeping ivory tusks with dark root collars!
      for (var mt = -1; mt <= 1; mt += 2) {
        addEllipsoid(H, mt * 0.21, -0.15, -0.36, 0.125, 0.125, 0.11, 10, 6, UV.HOOF); // dark tusk root collar
        var mtSm = smoothCurve([
          [mt * 0.20, -0.14, -0.34],
          [mt * 0.36, -0.32, -0.74],
          [mt * 0.62, -0.36, -1.16],
          [mt * 0.80, -0.14, -1.44],
          [mt * 0.72,  0.22, -1.50],
          [mt * 0.48,  0.48, -1.36]
        ], [0.105, 0.092, 0.078, 0.060, 0.038, 0.011], 3);
        addSweptTube(H, mtSm.pts, mtSm.rads, 12, UV.HORN);
      }

      TK = add('trunk');
      addSweptTube(TK, [[0, 0.10, 0.06], [0, -0.14, -0.10], [0, -0.36, -0.14], [0, -0.56, -0.11]], [0.175, 0.145, 0.120, 0.098], 12, UV.COAT);
      // Sculpted horizontal skin-fold rings along upper trunk
      for (var tr1 = 0; tr1 < 4; tr1++) {
        var tt1 = tr1 / 3;
        addEllipsoid(TK, 0, -0.06 - tt1 * 0.42, -0.06 - tt1 * 0.07, 0.158 - tt1 * 0.048, 0.032, 0.158 - tt1 * 0.048, 10, 5, UV.COAT);
      }
      TM = add('trunkMid');
      var tmSm = smoothCurve([[0, 0.02, 0.0], [0, -0.22, 0.04], [0, -0.44, -0.02], [0, -0.58, -0.16], [0, -0.56, -0.28]], [0.096, 0.080, 0.066, 0.052, 0.034], 2);
      addSweptTube(TM, tmSm.pts, tmSm.rads, 10, UV.COAT);
      for (var tr2 = 0; tr2 < 4; tr2++) {
        var tt2 = tr2 / 3;
        addEllipsoid(TM, 0, -0.10 - tt2 * 0.36, 0.02 - tt2 * 0.12, 0.092 - tt2 * 0.032, 0.024, 0.092 - tt2 * 0.032, 8, 5, UV.COAT);
      }
      addSweptTube(TM, [[0, -0.54, -0.28], [0, -0.50, -0.35]], [0.022, 0.008], 6, UV.NOSE);
      addSweptTube(TM, [[0, -0.58, -0.28], [0, -0.62, -0.34]], [0.020, 0.008], 6, UV.NOSE);

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.24, 0.10], [0, -0.54, 0.12]], [0.062, 0.040, 0.024], 8, UV.COAT);
      addEllipsoid(T, 0, -0.60, 0.12, 0.068, 0.12, 0.068, 8, 6, UV.ACCENT);

      var mLegs = { legFL: 1.05, legFR: 1.05, legBL: 0.96, legBR: 0.96 };
      for (var mk in mLegs) {
        L = add(mk);
        addAnatLeg(L, mLegs[mk], 0.22, 0.18, 0.155, 0.13, 0.19, false, (mk[3] === 'B'), -1);
      }

    } else if (kind === 'woolly_rhino') {
      // Prehistoric shaggy tank: massive shoulder hump, seamless thick neck, Catmull-Rom swept nasal horn
      B = add('body');
      addLoft(B, [
        [0,  0.08, -0.92, 0.30, 0.34, 0.40, 0.06],
        [0,  0.24, -0.46, 0.50, 0.56, 0.55, 0.02], // massive shoulder hump
        [0,  0.12,  0.04, 0.52, 0.48, 0.32, 0.12],
        [0,  0.08,  0.50, 0.46, 0.44, 0.28, 0.16],
        [0, -0.02,  0.86, 0.26, 0.28, 0.20, 0.18]
      ], 18, UV.COAT);
      addEllipsoid(B, 0, 0.26, -0.42, 0.42, 0.26, 0.36, 12, 8, UV.COAT);
      addEllipsoid(B, 0, -0.16, 0.02, 0.44, 0.16, 0.64, 12, 8, UV.ACCENT);

      H = add('head');
      addLoft(H, [
        [0,  0.06,  0.14, 0.28, 0.28, 0.30, 0.05],
        [0, -0.02, -0.18, 0.24, 0.23, 0.25, 0.05],
        [0, -0.10, -0.48, 0.20, 0.18, 0.15, 0.06],
        [0, -0.16, -0.70, 0.16, 0.14, 0.10, 0.08]
      ], 14, UV.COAT);
      addEllipsoid(H, 0, -0.17, -0.73, 0.14, 0.10, 0.06, 10, 6, UV.NOSE);
      addEyePair(H, 0.20, 0.04, -0.24, 0.036, -1, UV.COAT);
      for (var re = -1; re <= 1; re += 2) {
        addHollowEar(H, re, re * 0.20, 0.18, 0.04, re * 0.27, 0.36, 0.10, 0.082, 0.042, -1, UV.COAT, UV.ACCENT);
      }
      var rhSm = smoothCurve([
        [0, -0.02, -0.60],
        [0,  0.24, -0.70],
        [0,  0.54, -0.64],
        [0,  0.80, -0.46],
        [0,  0.94, -0.32]
      ], [[0.082, 0.112], [0.066, 0.090], [0.048, 0.066], [0.026, 0.036], [0.008, 0.010]], 3);
      addSweptTube(H, rhSm.pts, rhSm.rads, 12, UV.HORN);
      addSweptTube(H, [[0, 0.08, -0.34], [0, 0.26, -0.34], [0, 0.40, -0.28]], [0.060, 0.040, 0.012], 10, UV.HORN);

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.22, 0.08], [0, -0.42, 0.08]], [0.042, 0.026, 0.016], 8, UV.COAT);
      addEllipsoid(T, 0, -0.46, 0.08, 0.048, 0.08, 0.048, 8, 6, UV.ACCENT);

      for (var rk in WILD_LAYOUT.woolly_rhino.legs) {
        L = add(rk);
        addAnatLeg(L, 0.72, 0.17, 0.14, 0.12, 0.10, 0.15, false, (rk[3] === 'B'), -1);
      }

    } else if (kind === 'brown_bear') {
      // Powerful Scottish Brown Bear: prominent shoulder hump, deep muscular torso, tucked flank,
      // seamless thick neck into broad bear head, lighter tan muzzle, cupped rounded ears, broad paws
      B = add('body');
      addLoft(B, [
        [0,  0.14, -0.78, 0.28, 0.30, 0.35, 0.05], // seamless thick bear neck
        [0,  0.24, -0.38, 0.46, 0.48, 0.48, 0.02], // iconic bear shoulder hump
        [0,  0.12,  0.06, 0.46, 0.44, 0.28, 0.14], // sculpted ribcage & flank tuck
        [0,  0.08,  0.48, 0.44, 0.42, 0.24, 0.14], // rounded haunches
        [0,  0.00,  0.78, 0.26, 0.26, 0.18, 0.16]
      ], 18, UV.COAT);
      addEllipsoid(B, 0, 0.26, -0.34, 0.38, 0.22, 0.34, 12, 8, UV.COAT);
      addEllipsoid(B, 0, -0.12, 0.04, 0.40, 0.15, 0.54, 12, 8, UV.ACCENT);

      H = add('head');
      addEllipsoid(H, 0, 0.04, -0.02, 0.30, 0.27, 0.28, 16, 12, UV.COAT);
      addEllipsoid(H, -0.17, -0.02, -0.02, 0.15, 0.15, 0.16, 10, 8, UV.COAT);
      addEllipsoid(H,  0.17, -0.02, -0.02, 0.15, 0.15, 0.16, 10, 8, UV.COAT);
      // Tapered lighter tan bear muzzle + lower jaw + subtle dark nose
      addLoft(H, [
        [0, -0.04, -0.20, 0.15, 0.13],
        [0, -0.07, -0.38, 0.12, 0.10],
        [0, -0.08, -0.50, 0.09, 0.075]
      ], 12, UV.ACCENT);
      addEllipsoid(H, 0, -0.12, -0.34, 0.09, 0.055, 0.12, 8, 6, UV.ACCENT); // lower jaw
      addEllipsoid(H, 0, -0.06, -0.52, 0.060, 0.046, 0.036, 10, 6, UV.NOSE);
      addEyePair(H, 0.140, 0.08, -0.26, 0.032, -1, UV.COAT);
      for (var be = -1; be <= 1; be += 2) {
        addEllipsoid(H, be * 0.21, 0.25, 0.03, 0.090, 0.090, 0.052, 10, 8, UV.COAT);
        addEllipsoid(H, be * 0.21, 0.25, -0.005, 0.054, 0.054, 0.024, 8, 6, UV.ACCENT);
      }

      T = add('tail');
      addEllipsoid(T, 0, -0.02, 0.06, 0.072, 0.072, 0.088, 10, 8, UV.COAT);

      for (var bk in WILD_LAYOUT.brown_bear.legs) {
        L = add(bk);
        addAnatLeg(L, 0.64, 0.15, 0.125, 0.105, 0.090, 0.16, true, (bk[3] === 'B'), -1);
      }

    } else if (kind === 'wild_boar') {
      // Fierce Highland Razorback: wedge muscular torso, bristly dorsal mane, sloped snout disc, curved tusks
      B = add('body');
      addLoft(B, [
        [0,  0.04, -0.44, 0.22, 0.24, 0.45, 0.06],
        [0,  0.11, -0.18, 0.29, 0.31, 0.55, 0.04],
        [0,  0.06,  0.14, 0.27, 0.27, 0.45, 0.16],
        [0,  0.00,  0.42, 0.21, 0.21, 0.35, 0.20],
        [0, -0.04,  0.54, 0.12, 0.13, 0.20, 0.16]
      ], 16, UV.COAT);
      addLoft(B, [
        [0, 0.28, -0.36, 0.052, 0.09],
        [0, 0.38, -0.14, 0.062, 0.12],
        [0, 0.33,  0.14, 0.052, 0.10],
        [0, 0.22,  0.38, 0.036, 0.06]
      ], 10, UV.ACCENT);

      H = add('head');
      addLoft(H, [
        [0,  0.04,  0.10, 0.20, 0.21, 0.35, 0.05],
        [0, -0.01, -0.16, 0.16, 0.16, 0.30, 0.05],
        [0, -0.07, -0.38, 0.11, 0.11, 0.15, 0.05],
        [0, -0.10, -0.52, 0.085, 0.085, 0.05, 0.05]
      ], 14, UV.COAT);
      addEllipsoid(H, 0, -0.10, -0.54, 0.088, 0.080, 0.032, 12, 8, UV.NOSE);
      addEyePair(H, 0.132, 0.07, -0.18, 0.028, -1, UV.COAT);
      for (var we = -1; we <= 1; we += 2) {
        addHollowEar(H, we, we * 0.12, 0.16, 0.02, we * 0.20, 0.32, 0.04, 0.070, 0.036, -1, UV.COAT, UV.ACCENT);
        addSweptTube(H, [
          [we * 0.08, -0.11, -0.34],
          [we * 0.16, -0.08, -0.44],
          [we * 0.18,  0.03, -0.46],
          [we * 0.14,  0.11, -0.43]
        ], [0.026, 0.020, 0.013, 0.004], 8, UV.HORN);
      }

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0.02, -0.04, 0.12], [0.04, 0.02, 0.20], [0, 0.06, 0.18]], [0.020, 0.016, 0.012, 0.009], 8, UV.COAT);
      addEllipsoid(T, 0, 0.06, 0.18, 0.026, 0.032, 0.026, 6, 5, UV.ACCENT);

      for (var wk in WILD_LAYOUT.wild_boar.legs) {
        L = add(wk);
        addAnatLeg(L, 0.44, 0.086, 0.064, 0.052, 0.066, 0.080, false, (wk[3] === 'B'), -1);
      }

    } else if (kind === 'eurasian_lynx') {
      // Lithe Spotted Highland Predator: elevated hindquarters, seamless arched neck, flared cheek ruffs,
      // black ear-tip tufts, S-curve hind hocks, snowshoe paws, black-tipped bobtail
      B = add('body');
      addLoft(B, [
        [0,  0.10, -0.44, 0.125, 0.145, 0.30, 0.12],
        [0,  0.05, -0.20, 0.165, 0.185, 0.36, 0.10],
        [0,  0.04,  0.06, 0.145, 0.165, 0.25, 0.32], // athletic tucked feline waist
        [0,  0.09,  0.34, 0.168, 0.192, 0.32, 0.14], // elevated lynx haunches
        [0,  0.06,  0.52, 0.115, 0.128, 0.20, 0.16]
      ], 16, UV.COAT);
      // Seamless arched feline neck
      addSweptTube(B, [[0, 0.08, -0.32], [0, 0.14, -0.44], [0, 0.18, -0.50]], [[0.12, 0.14], [0.105, 0.12], [0.095, 0.105]], 10, UV.COAT);
      addEllipsoid(B, 0, -0.07, -0.02, 0.125, 0.075, 0.34, 10, 6, UV.ACCENT);

      H = add('head');
      addEllipsoid(H, 0, 0.02, -0.02, 0.150, 0.138, 0.145, 14, 10, UV.COAT);
      for (var lc = -1; lc <= 1; lc += 2) {
        addEllipsoid(H, lc * 0.140, -0.04, -0.02, 0.092, 0.102, 0.072, 10, 8, UV.ACCENT, 0, 0, lc * 0.28);
      }
      addEllipsoid(H, 0, -0.030, -0.145, 0.072, 0.052, 0.064, 10, 8, UV.ACCENT);
      addEllipsoid(H, 0, -0.058, -0.130, 0.046, 0.026, 0.050, 8, 6, UV.ACCENT); // chin
      addEllipsoid(H, 0, -0.016, -0.205, 0.028, 0.020, 0.018, 8, 6, UV.NOSE);
      addEyePair(H, 0.072, 0.044, -0.136, 0.032, -1, UV.COAT);
      for (var le = -1; le <= 1; le += 2) {
        addHollowEar(H, le, le * 0.074, 0.10, -0.01, le * 0.132, 0.285, 0.00, 0.064, 0.030, -1, UV.COAT, UV.ACCENT);
        addSweptTube(H, [[le * 0.132, 0.275, 0.00], [le * 0.152, 0.365, 0.00]], [0.015, 0.004], 6, UV.HOOF);
      }

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.05, 0.12], [0, -0.09, 0.21]], [0.046, 0.050, 0.034], 8, UV.COAT);
      addEllipsoid(T, 0, -0.10, 0.23, 0.036, 0.036, 0.040, 8, 6, UV.HOOF);

      var lLegs = { legFL: 0.56, legFR: 0.56, legBL: 0.60, legBR: 0.60 };
      for (var lk in lLegs) {
        L = add(lk);
        addAnatLeg(L, lLegs[lk], 0.072, 0.052, 0.044, 0.060, 0.090, true, (lk[3] === 'B'), -1);
      }

    } else if (kind === 'scottish_wildcat') {
      // Fierce Striped Highland Wildcat: stocky muscular feline torso, seamless neck, mackerel tabby head, thick ringed tail
      B = add('body');
      addLoft(B, [
        [0,  0.07, -0.34, 0.110, 0.122, 0.28, 0.12],
        [0,  0.03, -0.14, 0.140, 0.148, 0.32, 0.10],
        [0,  0.02,  0.10, 0.128, 0.138, 0.25, 0.28],
        [0,  0.05,  0.30, 0.138, 0.148, 0.28, 0.14],
        [0,  0.02,  0.42, 0.096, 0.105, 0.20, 0.16]
      ], 16, UV.COAT);
      addSweptTube(B, [[0, 0.06, -0.24], [0, 0.11, -0.34], [0, 0.14, -0.39]], [[0.10, 0.115], [0.090, 0.10], [0.082, 0.090]], 10, UV.COAT);
      addEllipsoid(B, 0, -0.055, 0.02, 0.105, 0.062, 0.26, 10, 6, UV.ACCENT);

      H = add('head');
      addEllipsoid(H, 0, 0.02, -0.02, 0.132, 0.118, 0.122, 14, 10, UV.COAT);
      addEllipsoid(H, -0.072, -0.026, -0.080, 0.060, 0.048, 0.052, 8, 6, UV.ACCENT);
      addEllipsoid(H,  0.072, -0.026, -0.080, 0.060, 0.048, 0.052, 8, 6, UV.ACCENT);
      addEllipsoid(H, 0, -0.026, -0.126, 0.058, 0.042, 0.050, 10, 6, UV.ACCENT);
      addEllipsoid(H, 0, -0.052, -0.112, 0.038, 0.022, 0.042, 8, 6, UV.ACCENT);
      addEllipsoid(H, 0, -0.014, -0.172, 0.024, 0.018, 0.016, 8, 6, UV.NOSE);
      addEyePair(H, 0.062, 0.038, -0.112, 0.030, -1, UV.COAT);
      for (var swe = -1; swe <= 1; swe += 2) {
        addHollowEar(H, swe, swe * 0.066, 0.08, -0.01, swe * 0.118, 0.228, 0.00, 0.056, 0.026, -1, UV.COAT, UV.ACCENT);
      }

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, 0.06, 0.14], [0, 0.14, 0.28], [0, 0.20, 0.40]], [0.042, 0.045, 0.045, 0.038], 10, UV.COAT);
      addEllipsoid(T, 0, 0.21, 0.42, 0.040, 0.040, 0.044, 8, 6, UV.HOOF);

      for (var swk in WILD_LAYOUT.scottish_wildcat.legs) {
        L = add(swk);
        addAnatLeg(L, 0.38, 0.058, 0.042, 0.035, 0.048, 0.065, true, (swk[3] === 'B'), -1);
      }

    } else if (kind === 'red_deer') {
      // Regal Monarch of the Glen: continuous lofted chest-to-neck-to-head flow (zero 90-deg corner!),
      // gently arched cervid back, muscular hindquarters, pale eye-rings, royal branching antlers
      B = add('body');
      addLoft(B, [
        [0,  0.22, -0.56, 0.17, 0.24, 0.36, 0.08], // smooth chest-to-neck transition!
        [0,  0.14, -0.28, 0.25, 0.30, 0.42, 0.06], // deep rounded brisket
        [0,  0.10,  0.08, 0.22, 0.24, 0.32, 0.32], // slender tucked waist
        [0,  0.13,  0.42, 0.25, 0.27, 0.30, 0.16], // muscular haunches
        [0,  0.06,  0.66, 0.15, 0.17, 0.24, 0.20]
      ], 16, UV.COAT);
      // Continuous sweeping brisket-to-neck-to-head curve!
      var dnSm = smoothCurve([
        [0, 0.08, -0.26],
        [0, 0.22, -0.46],
        [0, 0.42, -0.60],
        [0, 0.64, -0.74]
      ], [[0.23, 0.28], [0.18, 0.23], [0.13, 0.16], [0.095, 0.115]], 3);
      addSweptTube(B, dnSm.pts, dnSm.rads, 14, UV.COAT);
      addEllipsoid(B, 0, 0.20, -0.52, 0.16, 0.22, 0.18, 12, 8, UV.ACCENT, 0.45, 0, 0); // soft blended mane
      addEllipsoid(B, 0, 0.07,  0.64, 0.16, 0.16, 0.10, 10, 8, UV.ACCENT); // white rump patch

      H = add('head');
      addLoft(H, [
        [0,  0.04,  0.10, 0.115, 0.125, 0.30, 0.05],
        [0,  0.00, -0.14, 0.096, 0.106, 0.25, 0.05],
        [0, -0.05, -0.34, 0.066, 0.072, 0.15, 0.05],
        [0, -0.07, -0.44, 0.052, 0.052, 0.05, 0.05]
      ], 12, UV.COAT);
      addEllipsoid(H, 0, -0.06, -0.46, 0.044, 0.036, 0.026, 10, 6, UV.NOSE);
      // Pale eye-rings around glossy dark eyes
      addEllipsoid(H, -0.088, 0.05, -0.135, 0.034, 0.032, 0.022, 8, 6, UV.ACCENT);
      addEllipsoid(H,  0.088, 0.05, -0.135, 0.034, 0.032, 0.022, 8, 6, UV.ACCENT);
      addEyePair(H, 0.094, 0.05, -0.14, 0.025, -1, UV.COAT);
      for (var de = -1; de <= 1; de += 2) {
        addHollowEar(H, de, de * 0.08, 0.09, 0.04, de * 0.22, 0.24, 0.12, 0.062, 0.028, -1, UV.COAT, UV.ACCENT);
      }

      for (var da = -1; da <= 1; da += 2) {
        var A = add(da < 0 ? 'antlerL' : 'antlerR');
        var daSm = smoothCurve([
          [0, 0, 0],
          [da * 0.12, 0.22, 0.04],
          [da * 0.26, 0.48, 0.08],
          [da * 0.36, 0.72, 0.04],
          [da * 0.32, 0.88, -0.04]
        ], [0.028, 0.024, 0.020, 0.014, 0.006], 2);
        addSweptTube(A, daSm.pts, daSm.rads, 8, UV.HORN);
        addSweptTube(A, [[da * 0.05, 0.10, 0.02], [da * 0.09, 0.18, -0.16], [da * 0.10, 0.28, -0.24]], [0.016, 0.011, 0.004], 6, UV.HORN);
        addSweptTube(A, [[da * 0.20, 0.38, 0.06], [da * 0.26, 0.48, -0.12], [da * 0.28, 0.60, -0.18]], [0.015, 0.010, 0.004], 6, UV.HORN);
        addSweptTube(A, [[da * 0.34, 0.68, 0.05], [da * 0.48, 0.84, 0.08]], [0.013, 0.004], 6, UV.HORN);
        addSweptTube(A, [[da * 0.34, 0.68, 0.05], [da * 0.38, 0.86, -0.12]], [0.013, 0.004], 6, UV.HORN);
      }

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.10, 0.06], [0, -0.20, 0.05]], [0.040, 0.030, 0.015], 8, UV.ACCENT);

      for (var dk in WILD_LAYOUT.red_deer.legs) {
        L = add(dk);
        addAnatLeg(L, 0.86, 0.080, 0.050, 0.038, 0.072, 0.078, false, (dk[3] === 'B'), -1);
      }

    } else if (kind === 'aurochs') {
      // Colossal Ancient Wild Bull: massive shoulder hump, dewlap brisket, seamless bull neck, sweeping lyre horns
      B = add('body');
      addLoft(B, [
        [0,  0.14, -0.84, 0.30, 0.34, 0.45, 0.04],
        [0,  0.28, -0.42, 0.44, 0.54, 0.55, 0.00], // huge bull shoulder hump & deep brisket
        [0,  0.14,  0.04, 0.42, 0.42, 0.36, 0.16],
        [0,  0.10,  0.48, 0.38, 0.39, 0.30, 0.20],
        [0,  0.02,  0.84, 0.24, 0.26, 0.25, 0.20]
      ], 18, UV.COAT);
      addEllipsoid(B, 0, -0.18, -0.52, 0.20, 0.22, 0.30, 12, 8, UV.ACCENT);
      addEllipsoid(B, 0,  0.34, -0.40, 0.32, 0.22, 0.34, 12, 8, UV.COAT);

      H = add('head');
      addLoft(H, [
        [0,  0.08,  0.10, 0.24, 0.24, 0.30, 0.05],
        [0,  0.00, -0.20, 0.19, 0.19, 0.20, 0.05],
        [0, -0.08, -0.46, 0.14, 0.13, 0.10, 0.05]
      ], 14, UV.COAT);
      addEllipsoid(H, 0, -0.10, -0.49, 0.125, 0.092, 0.048, 10, 6, UV.NOSE);
      addEllipsoid(H, 0,  0.18, -0.08, 0.21, 0.10, 0.16, 10, 6, UV.ACCENT);
      addEyePair(H, 0.175, 0.06, -0.22, 0.032, -1, UV.COAT);
      for (var ah = -1; ah <= 1; ah += 2) {
        addHollowEar(H, ah, ah * 0.20, 0.10, 0.02, ah * 0.32, 0.12, 0.06, 0.072, 0.034, -1, UV.COAT, UV.ACCENT);
        var ahSm = smoothCurve([
          [ah * 0.18, 0.16, -0.04],
          [ah * 0.42, 0.20, -0.16],
          [ah * 0.56, 0.32, -0.36],
          [ah * 0.48, 0.52, -0.48],
          [ah * 0.38, 0.66, -0.46]
        ], [0.066, 0.054, 0.042, 0.024, 0.008], 3);
        addSweptTube(H, ahSm.pts, ahSm.rads, 10, UV.HORN);
      }

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.26, 0.06], [0, -0.54, 0.08]], [0.036, 0.024, 0.016], 8, UV.COAT);
      addEllipsoid(T, 0, -0.60, 0.08, 0.052, 0.090, 0.052, 8, 6, UV.ACCENT);

      for (var ak in WILD_LAYOUT.aurochs.legs) {
        L = add(ak);
        addAnatLeg(L, 0.84, 0.135, 0.098, 0.078, 0.094, 0.115, false, (ak[3] === 'B'), -1);
      }

    } else if (kind === 'giant_irish_elk') {
      // Legendary Megaloceros: continuous lofted chest-to-neck-to-head flow (ZERO 90-deg corner!),
      // pronounced shoulder hump, gently arched back, pale eye-rings, monumental palmate shovel antlers!
      B = add('body');
      addLoft(B, [
        [0,  0.28, -0.72, 0.22, 0.30, 0.40, 0.06], // seamless brisket-to-neck sweep!
        [0,  0.26, -0.36, 0.33, 0.39, 0.52, 0.04], // Megaloceros shoulder hump
        [0,  0.14,  0.08, 0.28, 0.30, 0.34, 0.28], // graceful tucked flank
        [0,  0.16,  0.50, 0.30, 0.32, 0.30, 0.16], // muscular hindquarters
        [0,  0.08,  0.82, 0.19, 0.21, 0.24, 0.20]
      ], 16, UV.COAT);
      // Continuous muscular chest-to-neck-to-head loft!
      var enSm = smoothCurve([
        [0, 0.14, -0.34],
        [0, 0.32, -0.56],
        [0, 0.58, -0.72],
        [0, 0.86, -0.86]
      ], [[0.29, 0.35], [0.23, 0.28], [0.16, 0.20], [0.12, 0.14]], 3);
      addSweptTube(B, enSm.pts, enSm.rads, 14, UV.COAT);
      addEllipsoid(B, 0, 0.26, -0.60, 0.20, 0.26, 0.22, 12, 8, UV.ACCENT, 0.50, 0, 0);

      H = add('head');
      addLoft(H, [
        [0,  0.04,  0.12, 0.145, 0.155, 0.30, 0.05],
        [0,  0.00, -0.18, 0.118, 0.128, 0.25, 0.05],
        [0, -0.06, -0.44, 0.084, 0.090, 0.15, 0.05],
        [0, -0.08, -0.56, 0.068, 0.068, 0.05, 0.05]
      ], 12, UV.COAT);
      addEllipsoid(H, 0, -0.07, -0.58, 0.056, 0.044, 0.032, 10, 6, UV.NOSE);
      addEllipsoid(H, -0.106, 0.06, -0.175, 0.038, 0.036, 0.024, 8, 6, UV.ACCENT);
      addEllipsoid(H,  0.106, 0.06, -0.175, 0.038, 0.036, 0.024, 8, 6, UV.ACCENT);
      addEyePair(H, 0.112, 0.06, -0.18, 0.027, -1, UV.COAT);
      for (var ee = -1; ee <= 1; ee += 2) {
        addHollowEar(H, ee, ee * 0.10, 0.10, 0.06, ee * 0.26, 0.28, 0.14, 0.074, 0.034, -1, UV.COAT, UV.ACCENT);
      }

      for (var ea = -1; ea <= 1; ea += 2) {
        var EA = add(ea < 0 ? 'antlerL' : 'antlerR');
        addEllipsoid(EA, 0, 0.02, 0, 0.052, 0.042, 0.052, 8, 6, UV.HOOF); // dark antler pedicle base
        var eaSm = smoothCurve([
          [0, 0, 0],
          [ea * 0.22, 0.16, 0.02],
          [ea * 0.56, 0.36, 0.06],
          [ea * 0.94, 0.58, 0.04],
          [ea * 1.24, 0.78, -0.02]
        ], [[0.040, 0.040], [0.038, 0.036], [0.042, 0.11], [0.036, 0.22], [0.022, 0.14]], 2);
        addSweptTube(EA, eaSm.pts, eaSm.rads, 10, UV.HORN);
        addEllipsoid(EA, ea * 0.88, 0.56, 0.04, 0.34, 0.22, 0.042, 12, 8, UV.HORN, 0.25, -ea * 0.28, ea * 0.42);
        addSweptTube(EA, [[ea * 0.12, 0.09, 0.01], [ea * 0.18, 0.20, -0.22], [ea * 0.20, 0.32, -0.32]], [0.022, 0.015, 0.005], 6, UV.HORN);
        var eTines = [
          [0.54, 0.42, -0.04, 0.56, 0.66, -0.22],
          [0.74, 0.54, -0.04, 0.78, 0.84, -0.20],
          [0.94, 0.66, -0.02, 1.02, 0.98, -0.16],
          [1.12, 0.76,  0.00, 1.26, 1.06, -0.10],
          [1.24, 0.80,  0.02, 1.44, 0.98,  0.02],
          [1.18, 0.72,  0.08, 1.38, 0.82,  0.18]
        ];
        for (var et = 0; et < eTines.length; et++) {
          var td = eTines[et];
          addSweptTube(EA, [
            [ea * td[0], td[1], td[2]],
            [ea * (td[0] + td[3]) * 0.5, (td[1] + td[4]) * 0.5 + 0.03, (td[2] + td[5]) * 0.5],
            [ea * td[3], td[4], td[5]]
          ], [0.020, 0.013, 0.005], 6, UV.HORN);
        }
      }

      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.12, 0.08], [0, -0.24, 0.06]], [0.044, 0.032, 0.016], 8, UV.ACCENT);

      for (var ek in WILD_LAYOUT.giant_irish_elk.legs) {
        L = add(ek);
        addAnatLeg(L, 1.08, 0.098, 0.064, 0.046, 0.086, 0.092, false, (ek[3] === 'B'), -1);
      }

    } else if (kind === 'golden_eagle') {
      // Apex Highland Raptor: aerodynamic feathered torso, golden nape hackles, deeply hooked beak,
      // multi-tier cambered wings with 6 visibly separated primary feathers, fanned barred tail, tucked talons
      B = add('body');
      addLoft(B, [
        [0,  0.05, -0.34, 0.11, 0.12],
        [0,  0.02, -0.14, 0.17, 0.16],
        [0,  0.01,  0.10, 0.15, 0.13],
        [0,  0.02,  0.34, 0.075, 0.065]
      ], 14, UV.COAT);
      for (var etl = -1; etl <= 1; etl += 2) {
        addEllipsoid(B, etl * 0.07, -0.11, 0.08, 0.045, 0.065, 0.06, 8, 6, UV.COAT);
        addSweptTube(B, [[etl * 0.07, -0.16, 0.10], [etl * 0.07, -0.18, 0.19]], [0.022, 0.016], 6, UV.HOOF);
      }

      H = add('head');
      addEllipsoid(H, 0, 0.04, -0.02, 0.105, 0.10, 0.12, 12, 10, UV.ACCENT);
      addEllipsoid(H, 0, 0.01,  0.06, 0.118, 0.108, 0.12, 10, 8, UV.ACCENT);
      addSweptTube(H, [
        [0, 0.03, -0.11],
        [0, 0.02, -0.21],
        [0, -0.02, -0.27],
        [0, -0.075, -0.25]
      ], [[0.044, 0.042], [0.034, 0.036], [0.020, 0.026], [0.006, 0.008]], 8, UV.NOSE);
      addEyePair(H, 0.078, 0.058, -0.082, 0.022, -1, UV.ACCENT);

      L = add('wingL'); addCamberedWing(L, -1, 1.06, 0.36, 0.17, 0.060, 0.12, 0.15, UV.COAT, UV.COAT);
      R = add('wingR'); addCamberedWing(R,  1, 1.06, 0.36, 0.17, 0.060, 0.12, 0.15, UV.COAT, UV.COAT);
      T = add('tail');  addFannedTail(T, 0.40, 0.14, 0.38, 7, 0.04, UV.COAT);

    } else if (kind === 'pigeon' || kind === 'robin' || kind === 'crow' || kind === 'seagull') {
      var bSpec = {
        pigeon:  { sc: 1.00, span: 0.44, rc: 0.16, tc: 0.075, th: 0.032, sw: 0.07, di: 0.06, tl: 0.22, tw: 0.15, breast: UV.ACCENT, head: UV.ACCENT, wing: UV.COAT, tip: UV.COAT },
        robin:   { sc: 0.76, span: 0.30, rc: 0.12, tc: 0.060, th: 0.026, sw: 0.04, di: 0.05, tl: 0.16, tw: 0.10, breast: UV.ACCENT, head: UV.COAT,   wing: UV.COAT, tip: UV.COAT },
        crow:    { sc: 1.12, span: 0.58, rc: 0.21, tc: 0.105, th: 0.038, sw: 0.09, di: 0.08, tl: 0.26, tw: 0.19, breast: UV.COAT,   head: UV.COAT,   wing: UV.COAT, tip: UV.COAT },
        seagull: { sc: 1.24, span: 0.74, rc: 0.21, tc: 0.085, th: 0.038, sw: 0.16, di: 0.10, tl: 0.25, tw: 0.19, breast: UV.COAT,   head: UV.COAT,   wing: UV.ACCENT, tip: UV.HOOF }
      }[kind];
      var bs = bSpec.sc;

      B = add('body');
      addLoft(B, [
        [0,  0.04 * bs, -0.17 * bs, 0.065 * bs, 0.072 * bs],
        [0,  0.01 * bs, -0.05 * bs, 0.096 * bs, 0.094 * bs],
        [0,  0.00 * bs,  0.08 * bs, 0.082 * bs, 0.076 * bs],
        [0,  0.01 * bs,  0.18 * bs, 0.044 * bs, 0.040 * bs]
      ], 14, UV.COAT);
      addEllipsoid(B, 0, -0.036 * bs, -0.06 * bs, 0.084 * bs, 0.070 * bs, 0.105 * bs, 12, 8, bSpec.breast);
      for (var bf = -1; bf <= 1; bf += 2) {
        addSweptTube(B, [[bf * 0.032 * bs, -0.08 * bs, 0.03 * bs], [bf * 0.032 * bs, -0.09 * bs, 0.10 * bs]], [0.011 * bs, 0.008 * bs], 6, UV.HOOF);
      }

      H = add('head');
      addEllipsoid(H, 0, 0.025 * bs, -0.01 * bs, 0.064 * bs, 0.062 * bs, 0.072 * bs, 12, 10, bSpec.head);
      if (kind === 'robin') {
        addEllipsoid(H, 0, 0.005 * bs, -0.042 * bs, 0.052 * bs, 0.046 * bs, 0.042 * bs, 10, 8, UV.ACCENT);
      }
      var bkLen = kind === 'crow' || kind === 'seagull' ? 0.175 : 0.125;
      addSweptTube(H, [
        [0, 0.018 * bs, -0.062 * bs],
        [0, 0.012 * bs, -(0.062 + bkLen * 0.55) * bs],
        [0, 0.000 * bs, -(0.062 + bkLen) * bs]
      ], [[0.024 * bs, 0.024 * bs], [0.016 * bs, 0.018 * bs], [0.004 * bs, 0.005 * bs]], 8, UV.NOSE);
      addEyePair(H, 0.048 * bs, 0.038 * bs, -0.048 * bs, 0.015 * bs, -1);

      L = add('wingL'); addCamberedWing(L, -1, bSpec.span, bSpec.rc, bSpec.tc, bSpec.th, bSpec.sw, bSpec.di, bSpec.wing, bSpec.tip);
      R = add('wingR'); addCamberedWing(R,  1, bSpec.span, bSpec.rc, bSpec.tc, bSpec.th, bSpec.sw, bSpec.di, bSpec.wing, bSpec.tip);
      T = add('tail');  addFannedTail(T, bSpec.tl, 0.06 * bs, bSpec.tw, 7, 0.02, UV.COAT);

    } else if (kind === 'cave_bat') {
      B = add('body');
      addLoft(B, [
        [0,  0.02, -0.11, 0.052, 0.056],
        [0,  0.01, -0.02, 0.068, 0.072],
        [0,  0.00,  0.08, 0.054, 0.056],
        [0, -0.01,  0.14, 0.030, 0.030]
      ], 12, UV.COAT);

      H = add('head');
      addEllipsoid(H, 0, 0.02, -0.01, 0.056, 0.052, 0.060, 12, 8, UV.COAT);
      addEllipsoid(H, 0, -0.004, -0.068, 0.030, 0.024, 0.034, 8, 6, UV.NOSE);
      addEyePair(H, 0.034, 0.026, -0.048, 0.013, -1);
      for (var bte = -1; bte <= 1; bte += 2) {
        addHollowEar(H, bte, bte * 0.032, 0.048, 0.0, bte * 0.078, 0.175, -0.012, 0.038, 0.016, -1, UV.COAT, UV.ACCENT);
      }

      L = add('wingL'); addBatWing(L, -1, 0.46, 0.24, UV.COAT, UV.HORN);
      R = add('wingR'); addBatWing(R,  1, 0.46, 0.24, UV.COAT, UV.HORN);
      T = add('tail');  addFannedTail(T, 0.13, 0.05, 0.14, 3, 0.015, UV.ACCENT);
    }

    var geos = {};
    var vSum = 0;
    for (var pk in parts) {
      geos[pk] = finishBag(T3, parts[pk]);
      vSum += geos[pk].attributes.position.count;
    }
    U.verts[kind] = vSum;
    WILD_CACHE[kind] = geos;
    return geos;
  }

  // Exact pivot layouts matching glx-scottish-wildlife-335 & @Animations
  var WILD_LAYOUT = {
    woolly_mammoth:   { zone: 'peaks',  flying: false, cave: false, body: [0, 1.45, 0], head: [0, 0.38, -1.04], trunk: [0, -0.14, -0.62], trunkMid: [0, -0.52, -0.11], tail: [0, -0.04, 0.98], legs: { legFL: [-0.40, 1.05, -0.54], legFR: [0.40, 1.05, -0.54], legBL: [-0.38, 0.96, 0.60], legBR: [0.38, 0.96, 0.60] } },
    woolly_rhino:     { zone: 'peaks',  flying: false, cave: false, body: [0, 0.96, 0], head: [0, 0.06, -0.90], tail: [0, -0.02, 0.84], legs: { legFL: [-0.34, 0.72, -0.46], legFR: [0.34, 0.72, -0.46], legBL: [-0.34, 0.72, 0.48], legBR: [0.34, 0.72, 0.48] } },
    brown_bear:       { zone: 'forest', flying: false, cave: false, body: [0, 0.86, 0], head: [0, 0.20, -0.74], tail: [0, 0.02, 0.74], legs: { legFL: [-0.28, 0.64, -0.38], legFR: [0.28, 0.64, -0.38], legBL: [-0.28, 0.64, 0.42], legBR: [0.28, 0.64, 0.42] } },
    wild_boar:        { zone: 'forest', flying: false, cave: false, body: [0, 0.60, 0], head: [0, 0.02, -0.40], tail: [0, 0.06, 0.50], legs: { legFL: [-0.17, 0.44, -0.24], legFR: [0.17, 0.44, -0.24], legBL: [-0.17, 0.44, 0.26], legBR: [0.17, 0.44, 0.26] } },
    eurasian_lynx:    { zone: 'forest', flying: false, cave: false, body: [0, 0.64, 0], head: [0, 0.16, -0.46], tail: [0, 0.10, 0.52], legs: { legFL: [-0.11, 0.56, -0.26], legFR: [0.11, 0.56, -0.26], legBL: [-0.11, 0.60, 0.28], legBR: [0.11, 0.60, 0.28] } },
    scottish_wildcat: { zone: 'forest', flying: false, cave: false, body: [0, 0.46, 0], head: [0, 0.12, -0.36], tail: [0, 0.06, 0.40], legs: { legFL: [-0.10, 0.38, -0.20], legFR: [0.10, 0.38, -0.20], legBL: [-0.10, 0.38, 0.22], legBR: [0.10, 0.38, 0.22] } },
    red_deer:         { zone: 'glen',   flying: false, cave: false, body: [0, 0.98, 0], head: [0, 0.64, -0.74], antlerL: [-0.08, 0.15, -0.02], antlerR: [0.08, 0.15, -0.02], tail: [0, 0.06, 0.64], legs: { legFL: [-0.17, 0.86, -0.38], legFR: [0.17, 0.86, -0.38], legBL: [-0.17, 0.86, 0.40], legBR: [0.17, 0.86, 0.40] } },
    aurochs:          { zone: 'glen',   flying: false, cave: false, body: [0, 1.06, 0], head: [0, 0.24, -0.86], tail: [0, 0.04, 0.82], legs: { legFL: [-0.24, 0.84, -0.46], legFR: [0.24, 0.84, -0.46], legBL: [-0.24, 0.84, 0.48], legBR: [0.24, 0.84, 0.48] } },
    giant_irish_elk:  { zone: 'glen',   flying: false, cave: false, body: [0, 1.22, 0], head: [0, 0.86, -0.86], antlerL: [-0.09, 0.16, -0.02], antlerR: [0.09, 0.16, -0.02], tail: [0, 0.08, 0.80], legs: { legFL: [-0.22, 1.08, -0.46], legFR: [0.22, 1.08, -0.46], legBL: [-0.22, 1.08, 0.48], legBR: [0.22, 1.08, 0.48] } },
    golden_eagle:     { zone: 'peaks',  flying: true,  cave: false, body: [0, 0, 0], head: [0, 0.06, -0.34], wingL: [-0.15, 0.05, -0.04], wingR: [0.15, 0.05, -0.04], tail: [0, 0.02, 0.32] },
    pigeon:           { zone: 'skel_castle', flying: true, cave: false, body: [0, 0, 0], head: [0, 0.08, -0.15], wingL: [-0.085, 0.02, 0], wingR: [0.085, 0.02, 0], tail: [0, 0, 0.17] },
    robin:            { zone: 'clansman', flying: true, cave: false, body: [0, 0, 0], head: [0, 0.06, -0.10], wingL: [-0.075, 0.01, 0], wingR: [0.075, 0.01, 0], tail: [0, 0.01, 0.11] },
    crow:             { zone: 'black_castle', flying: true, cave: false, body: [0, 0, 0], head: [0, 0.06, -0.17], wingL: [-0.085, 0.02, 0], wingR: [0.085, 0.02, 0], tail: [0, 0, 0.18] },
    seagull:          { zone: 'beach',  flying: true,  cave: false, body: [0, 0, 0], head: [0, 0.06, -0.21], wingL: [-0.095, 0.02, -0.01], wingR: [0.095, 0.02, -0.01], tail: [0, 0, 0.22] },
    cave_bat:         { zone: 'cave',   flying: true,  cave: true,  body: [0, 0, 0], head: [0, 0.03, -0.11], wingL: [-0.06, 0.02, 0], wingR: [0.06, 0.02, 0], tail: [0, -0.02, 0.11] }
  };

  function instantiateWildlife(T3, kind) {
    var lay = WILD_LAYOUT[kind];
    if (!lay) return null;
    var geos = buildWildlifeBlueprint(T3, kind);
    var mat = getCoatMaterial(T3, kind);
    var root = new T3.Group();
    root.name = 'wildlife_' + kind;
    root.userData.__mobs4kDeep = 1;
    root.userData.__mobs347 = 1;
    root.userData.__hdMatch345 = 1;
    root.userData.__w4k338 = 1;
    root.userData.kind = kind;
    root.userData.zone = lay.zone;
    root.userData.flying = lay.flying;
    root.userData.cave = lay.cave;

    var parts = {};
    var draws = 0;
    function mk(parent, nm, pos, gKey) {
      var p = makePart(T3, parent, nm, pos[0], pos[1], pos[2]);
      if (geos[gKey]) {
        var m = new T3.Mesh(geos[gKey], mat);
        m.castShadow = false;
        m.receiveShadow = false;
        p.add(m);
        draws++;
      }
      parts[nm] = p;
      return p;
    }

    var bodyP = mk(root, 'body', lay.body, 'body');
    var headP = mk(bodyP, 'head', lay.head, 'head');
    if (lay.trunk) {
      var trP = mk(headP, 'trunk', lay.trunk, 'trunk');
      if (lay.trunkMid) mk(trP, 'trunkMid', lay.trunkMid, 'trunkMid');
    }
    if (lay.antlerL) mk(headP, 'antlerL', lay.antlerL, 'antlerL');
    if (lay.antlerR) mk(headP, 'antlerR', lay.antlerR, 'antlerR');
    if (lay.wingL)   mk(bodyP, 'wingL', lay.wingL, 'wingL');
    if (lay.wingR)   mk(bodyP, 'wingR', lay.wingR, 'wingR');
    if (lay.tail)    mk(bodyP, 'tail', lay.tail, 'tail');
    if (lay.legs) {
      for (var lk in lay.legs) mk(root, lk, lay.legs[lk], lk);
    }

    U.drawCalls[kind] = draws;
    return { group: root, parts: parts, kind: kind, zone: lay.zone, flying: lay.flying, cave: lay.cave };
  }
  U.buildWildlife = instantiateWildlife;


  /* =========================================================================
     4. Showcase AAA 4K Blueprints — ALL 6 Core Custom Mobs
        (blackcat, wolf, dog, coo, blackskel, nspider — face +Z, max <= 9 draws)
     ========================================================================= */
  var CORE_CACHE = {};

  function buildCoreBlueprint(T3, key) {
    if (CORE_CACHE[key]) return CORE_CACHE[key];
    var parts = {};
    var add = function (k) { parts[k] = createBag(); return parts[k]; };
    var B, H, J, T, L;

    if (key === 'blackcat') {
      // ZBrush-Grade Silky Jet-Black Obsidian Feline:
      // Graceful S-curve feline spine (raised shoulder blades -> mid-back dip -> arched muscular hindquarters),
      // deep narrow chest, deeply scooped belly, smoothly flowing tapered neck, delicate triangular cat head!
      var C = 0.48;
      B = add('body');
      addLoft(B, [
        [0,  0.03 * C, -0.46 * C, 0.092 * C, 0.102 * C, 0.34, 0.18],
        [0,  0.08 * C, -0.24 * C, 0.124 * C, 0.136 * C, 0.36, 0.16], // arched muscular hindquarters!
        [0,  0.04 * C,  0.02 * C, 0.104 * C, 0.116 * C, 0.34, 0.44], // gentle mid-back dip & deeply scooped belly!
        [0,  0.09 * C,  0.24 * C, 0.122 * C, 0.144 * C, 0.42, 0.12], // raised shoulder blades & deep narrow chest!
        [0,  0.16 * C,  0.39 * C, 0.084 * C, 0.094 * C, 0.30, 0.10]
      ], 16, UV.COAT);
      var cnSm = smoothCurve([
        [0, 0.10 * C, 0.26 * C],
        [0, 0.17 * C, 0.38 * C],
        [0, 0.23 * C, 0.46 * C]
      ], [[0.090 * C, 0.106 * C], [0.074 * C, 0.082 * C], [0.068 * C, 0.074 * C]], 3);
      addSweptTube(B, cnSm.pts, cnSm.rads, 12, UV.COAT);
      for (var cs = -1; cs <= 1; cs += 2) {
        addEllipsoid(B, cs * 0.064 * C, 0.04 * C, -0.26 * C, 0.072 * C, 0.118 * C, 0.142 * C, 10, 8, UV.COAT);
        addEllipsoid(B, cs * 0.060 * C, 0.09 * C,  0.23 * C, 0.062 * C, 0.112 * C, 0.116 * C, 10, 8, UV.COAT);
      }

      H = add('head');
      // Delicate triangular feline skull + sculpted cheekbones + soft muzzle pads + pale-silver whiskers
      addEllipsoid(H, 0, 0.028 * C, -0.01 * C, 0.140 * C, 0.120 * C, 0.122 * C, 16, 12, UV.COAT);
      for (var cw = -1; cw <= 1; cw += 2) {
        addEllipsoid(H, cw * 0.074 * C, -0.010 * C, 0.056 * C, 0.052 * C, 0.042 * C, 0.050 * C, 10, 8, UV.COAT);
        addEllipsoid(H, cw * 0.044 * C, -0.036 * C, 0.102 * C, 0.042 * C, 0.032 * C, 0.038 * C, 8, 6, UV.COAT);
        addSweptTube(H, [[cw * 0.070 * C, -0.028 * C, 0.112 * C], [cw * 0.210 * C, -0.014 * C, 0.126 * C]], [0.0040 * C, 0.0014 * C], 4, UV.HORN);
        addSweptTube(H, [[cw * 0.068 * C, -0.040 * C, 0.110 * C], [cw * 0.215 * C, -0.044 * C, 0.118 * C]], [0.0040 * C, 0.0014 * C], 4, UV.HORN);
        addSweptTube(H, [[cw * 0.064 * C, -0.052 * C, 0.106 * C], [cw * 0.195 * C, -0.068 * C, 0.110 * C]], [0.0036 * C, 0.0014 * C], 4, UV.HORN);
      }
      addEllipsoid(H, 0, -0.022 * C, 0.118 * C, 0.044 * C, 0.032 * C, 0.042 * C, 10, 8, UV.COAT);
      addEllipsoid(H, 0, -0.058 * C, 0.100 * C, 0.034 * C, 0.019 * C, 0.036 * C, 8, 6, UV.COAT);
      addEllipsoid(H, 0, -0.018 * C, 0.156 * C, 0.018 * C, 0.012 * C, 0.012 * C, 8, 6, UV.NOSE);
      addEyePair(H, 0.060 * C, 0.032 * C, 0.102 * C, 0.030 * C, 1, UV.COAT);
      for (var ce = -1; ce <= 1; ce += 2) {
        addHollowEar(H, ce, ce * 0.070 * C, 0.088 * C, -0.018 * C, ce * 0.126 * C, 0.280 * C, -0.004 * C, 0.066 * C, 0.030 * C, 1, UV.COAT, UV.ACCENT);
      }

      for (var cci = 0; cci < 4; cci++) {
        L = add('leg' + cci);
        var clh = (cci >= 2 ? 0.46 : 0.44) * C;
        addAnatLeg(L, clh, 0.044 * C, 0.030 * C, 0.024 * C, 0.038 * C, 0.038 * C, true, (cci >= 2), 1);
      }

      T = add('tail');
      var cA = 0.9, cC = Math.cos(cA), cS = Math.sin(cA);
      var wpts = [[0, 0, 0.01], [0, 0.08, -0.05], [0, 0.17, -0.076], [0, 0.26, -0.048], [0, 0.33, 0.008], [0, 0.372, 0.066]];
      var lpts = [];
      for (var wp = 0; wp < wpts.length; wp++) {
        var wy = wpts[wp][1], wz = wpts[wp][2];
        lpts.push([0, wy * cC - wz * cS, wy * cS + wz * cC]);
      }
      var ctSm = smoothCurve(lpts, [0.024, 0.022, 0.020, 0.018, 0.016, 0.010], 3);
      addSweptTube(T, ctSm.pts, ctSm.rads, 10, UV.COAT);

    } else if (key === 'wolf' || key === 'dog') {
      // Athletic Highland Wolf & Loyal Sheepdog: seamless arched neck, deep chest, tucked flank,
      // muscular haunches, S-curve hind hocks, sculpted canine face & bushy Catmull-Rom tail
      var dog = key === 'dog';
      var S = 1.0;

      B = add('body');
      addLoft(B, [
        [0,  0.00 * S, -0.45 * S, 0.120 * S, 0.128 * S, 0.32, 0.16],
        [0,  0.03 * S, -0.22 * S, 0.162 * S, 0.168 * S, 0.36, 0.14],
        [0,  0.04 * S,  0.02 * S, 0.152 * S, 0.168 * S, 0.32, 0.34], // crisp athletic tucked waist
        [0,  0.08 * S,  0.26 * S, 0.192 * S, 0.204 * S, 0.42, 0.06], // deep canine brisket/chest
        [0,  0.15 * S,  0.39 * S, 0.118 * S, 0.128 * S, 0.30, 0.08]
      ], 16, UV.COAT);
      // Seamless arched canine neck + layered shaggy neck ruff
      var wnSm = smoothCurve([[0, 0.10 * S, 0.28 * S], [0, 0.17 * S, 0.40 * S], [0, 0.23 * S, 0.46 * S]], [[0.145 * S, 0.155 * S], [0.120 * S, 0.128 * S], [0.105 * S, 0.112 * S]], 2);
      addSweptTube(B, wnSm.pts, wnSm.rads, 12, UV.ACCENT);
      addEllipsoid(B, 0, 0.09 * S, 0.30 * S, 0.190 * S, 0.192 * S, 0.152 * S, 14, 10, UV.ACCENT);
      addEllipsoid(B, 0, -0.06 * S, 0.06 * S, 0.135 * S, 0.085 * S, 0.28 * S, 10, 6, UV.ACCENT);
      if (dog) {
        addEllipsoid(B, 0, 0.15 * S, 0.38 * S, 0.138 * S, 0.138 * S, 0.044 * S, 14, 8, UV.HORN);
        addEllipsoid(B, 0, 0.03 * S, 0.42 * S, 0.028 * S, 0.036 * S, 0.016 * S, 8, 6, UV.HORN);
      }

      H = add('head');
      addEllipsoid(H, 0, 0.02 * S, -0.01 * S, 0.148 * S, 0.138 * S, 0.156 * S, 14, 10, UV.COAT);
      addEllipsoid(H, -0.085 * S, -0.02 * S, 0.04 * S, 0.080 * S, 0.072 * S, 0.088 * S, 10, 8, UV.ACCENT);
      addEllipsoid(H,  0.085 * S, -0.02 * S, 0.04 * S, 0.080 * S, 0.072 * S, 0.088 * S, 10, 8, UV.ACCENT);
      addLoft(H, [
        [0, -0.02 * S, 0.10 * S, 0.088 * S, 0.072 * S, 0.32, 0.05],
        [0, -0.04 * S, 0.22 * S, 0.066 * S, 0.054 * S, 0.22, 0.05],
        [0, -0.045 * S, 0.31 * S, 0.048 * S, 0.040 * S, 0.10, 0.05]
      ], 12, UV.ACCENT);
      addEllipsoid(H, 0, -0.005 * S, 0.21 * S, 0.044 * S, 0.024 * S, 0.10 * S, 8, 6, UV.COAT);
      addEllipsoid(H, 0, -0.024 * S, 0.322 * S, 0.032 * S, 0.026 * S, 0.020 * S, 10, 6, UV.NOSE);
      addEyePair(H, 0.074 * S, 0.044 * S, 0.122 * S, 0.026 * S, 1, UV.COAT);
      for (var es = -1; es <= 1; es += 2) {
        addHollowEar(H, es, es * 0.080 * S, 0.10 * S, -0.02 * S, es * 0.124 * S, 0.290 * S, 0.00 * S, 0.064 * S, 0.032 * S, 1, UV.COAT, UV.ACCENT);
      }

      J = add('jaw');
      addEllipsoid(J, 0, 0, 0.045 * S, 0.052 * S, 0.023 * S, 0.100 * S, 8, 6, UV.ACCENT);

      for (var ci = 0; ci < 4; ci++) {
        L = add('leg' + ci);
        var clh2 = (ci >= 2 ? 0.44 : 0.42) * S;
        addAnatLeg(L, clh2, 0.064 * S, 0.045 * S, 0.035 * S, 0.055 * S, 0.050 * S, true, (ci >= 2), 1);
      }

      T = add('tail');
      var wtSm = smoothCurve([[0, 0, 0], [0, -0.06 * S, -0.18 * S], [0, -0.14 * S, -0.36 * S], [0, -0.09 * S, -0.49 * S]], [0.046 * S, 0.070 * S, 0.062 * S, 0.022 * S], 2);
      addSweptTube(T, wtSm.pts, wtSm.rads, 10, UV.COAT);

    } else if (key === 'coo') {
      // True Sturdy Scottish Highland Cattle Silhouette (NOT a round ball!):
      // Long muscular rectangular cattle torso, heavy shoulder crest, broad back, hanging shaggy wool skirt,
      // thick sweeping ginger-copper fringe curtains hanging right over brow/eyes, broad pale-tan muzzle!
      B = add('body');
      addLoft(B, [
        [0, 0.10, -0.58, 0.24, 0.24, 0.28, 0.06], // squared cattle rump
        [0, 0.12, -0.30, 0.31, 0.30, 0.30, 0.06], // muscular hindquarters
        [0, 0.11,  0.02, 0.32, 0.30, 0.26, 0.08], // broad sturdy cattle back
        [0, 0.17,  0.30, 0.33, 0.35, 0.42, 0.02], // heavy shoulder crest & brisket
        [0, 0.17,  0.48, 0.23, 0.25, 0.34, 0.06]
      ], 18, UV.COAT);
      // Hanging shaggy Highland wool skirt along lower flanks & belly + shoulder mane
      for (var cfl = -1; cfl <= 1; cfl += 2) {
        addEllipsoid(B, cfl * 0.25, -0.05, 0.00, 0.14, 0.18, 0.46, 12, 8, UV.ACCENT);
      }
      addEllipsoid(B, 0, -0.06,  0.00, 0.32, 0.14, 0.44, 12, 8, UV.ACCENT);
      addEllipsoid(B, 0,  0.24,  0.28, 0.28, 0.15, 0.24, 12, 8, UV.COAT);

      H = add('head');
      addLoft(H, [
        [0,  0.04, -0.04, 0.21, 0.20, 0.28, 0.05],
        [0, -0.01,  0.14, 0.17, 0.155, 0.20, 0.05],
        [0, -0.06,  0.28, 0.13, 0.105, 0.10, 0.05]
      ], 14, UV.COAT);
      // Broad pale-tan bovine muzzle + twin sculpted nostrils & lower lip
      addEllipsoid(H, 0, -0.062, 0.315, 0.108, 0.072, 0.044, 12, 8, UV.NOSE);
      addEllipsoid(H, 0, -0.105, 0.292, 0.078, 0.032, 0.045, 8, 6, UV.ACCENT);
      addEllipsoid(H, -0.044, -0.054, 0.354, 0.017, 0.013, 0.010, 6, 5, UV.HOOF);
      addEllipsoid(H,  0.044, -0.054, 0.354, 0.017, 0.013, 0.010, 6, 5, UV.HOOF);
      // Iconic thick sweeping ginger-copper fringe curtains hanging right over brow & eyes!
      addEllipsoid(H,  0.00, 0.14, 0.12, 0.24, 0.095, 0.15, 12, 8, UV.ACCENT);
      for (var fr = -2; fr <= 2; fr++) {
        addSweptTube(H, [
          [fr * 0.068, 0.15, 0.14],
          [fr * 0.082, 0.07, 0.19],
          [fr * 0.090, -0.01, 0.21]
        ], [0.046, 0.038, 0.016], 6, UV.ACCENT);
      }
      addEyePair(H, 0.140, 0.030, 0.155, 0.026, 1);
      for (var ch = -1; ch <= 1; ch += 2) {
        var chSm = smoothCurve([
          [ch * 0.16, 0.14, 0.01],
          [ch * 0.36, 0.15, 0.07],
          [ch * 0.50, 0.26, 0.15],
          [ch * 0.54, 0.42, 0.20],
          [ch * 0.48, 0.52, 0.22]
        ], [0.052, 0.042, 0.030, 0.017, 0.007], 3);
        addSweptTube(H, chSm.pts, chSm.rads, 10, UV.HORN);
        addHollowEar(H, ch, ch * 0.18, 0.06, -0.04, ch * 0.30, 0.04, -0.02, 0.064, 0.030, 1, UV.COAT, UV.ACCENT);
      }

      for (var hi = 0; hi < 4; hi++) {
        L = add('leg' + hi);
        var hlh = (hi === 0 || hi === 3) ? 0.30 : 0.22;
        addAnatLeg(L, hlh, 0.086, 0.066, 0.054, 0.062, 0.060, false, (hi >= 2), 1);
      }
      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.14, -0.04], [0, -0.30, -0.05]], [0.024, 0.018, 0.013], 8, UV.COAT);
      addEllipsoid(T, 0, -0.34, -0.05, 0.040, 0.064, 0.040, 8, 6, UV.ACCENT);

    } else if (key === 'blackskel') {
      // Showcase Dark-Fantasy Obsidian-Bone Skeleton Warlord:
      // Anatomical warrior skull + Gothic horned helm w/ silver edge-wear, OPEN 3D curved ribcage
      // over dark-iron segmented spine (visible skeletal gaps!), fluted chest gorget + hip tassets,
      // flowing tattered crimson war cloak, articulated arms w/ OBSIDIAN-STEEL BROADSWORD (right) &
      // RIVETED GOTHIC KITE WAR SHIELD (left), articulated legs w/ spiked knee poleyns & shin greaves!
      H = add('head');
      // Contoured obsidian-bone skull + sunken dark eye sockets + prominent cheekbones + toothed jaw
      addEllipsoid(H, 0, 0.04, -0.01, 0.168, 0.188, 0.180, 16, 12, UV.HORN);
      addEllipsoid(H, 0, -0.105, 0.062, 0.100, 0.062, 0.092, 12, 8, UV.HORN); // mandible
      addEllipsoid(H, 0, -0.056, 0.146, 0.072, 0.024, 0.024, 10, 6, UV.HORN); // toothed maxilla
      addEllipsoid(H, -0.102, -0.010, 0.116, 0.050, 0.044, 0.050, 10, 6, UV.HORN);
      addEllipsoid(H,  0.102, -0.010, 0.116, 0.050, 0.044, 0.050, 10, 6, UV.HORN);
      // Dark recessed orbital hollows behind glowing ember eyes
      addEllipsoid(H, -0.068, 0.024, 0.146, 0.048, 0.042, 0.028, 8, 6, UV.HOOF);
      addEllipsoid(H,  0.068, 0.024, 0.146, 0.048, 0.042, 0.028, 8, 6, UV.HOOF);
      addEyePair(H, 0.068, 0.024, 0.168, 0.032, 1);
      // Gothic horned dark-steel war helm with central crest, etched brow rim & nasal guard
      addEllipsoid(H, 0, 0.140, -0.01, 0.222, 0.142, 0.222, 16, 10, UV.COAT);
      addEllipsoid(H, 0, 0.262, -0.01, 0.034, 0.068, 0.218, 10, 6, UV.HORN);
      addEllipsoid(H, 0, 0.094,  0.175, 0.176, 0.032, 0.040, 12, 6, UV.HORN);
      addEllipsoid(H, 0, 0.008,  0.196, 0.022, 0.092, 0.022, 8, 6, UV.HORN);
      for (var sh = -1; sh <= 1; sh += 2) {
        var shSm = smoothCurve([
          [sh * 0.18, 0.13, -0.02],
          [sh * 0.30, 0.22, -0.04],
          [sh * 0.37, 0.36,  0.01],
          [sh * 0.31, 0.49,  0.08]
        ], [0.046, 0.034, 0.021, 0.007], 3);
        addSweptTube(H, shSm.pts, shSm.rads, 10, UV.HORN);
      }

      B = add('body');
      // OPEN 3D Skeleton Torso (NO opaque cylinder hiding the ribs!):
      // Segmented dark-iron & obsidian spine vertebrae column
      for (var sv = 0; sv < 7; sv++) {
        addEllipsoid(B, 0, -0.30 + sv * 0.098, -0.03, 0.054, 0.042, 0.052, 8, 6, UV.HORN);
      }
      // Sculpted sternum plate + 5 pairs of OPEN 3D curved skeletal ribs with real gaps!
      addSweptTube(B, [[0, 0.24, 0.11], [0, 0.08, 0.13], [0, -0.06, 0.11]], [[0.048, 0.024], [0.042, 0.022], [0.032, 0.018]], 8, UV.COAT);
      for (var rb = 0; rb < 5; rb++) {
        var rby = -0.10 + rb * 0.078;
        var rbw = 0.15 + (rb === 3 ? 0.065 : (rb === 2 ? 0.055 : (rb === 4 ? 0.045 : 0.020)));
        for (var rbs = -1; rbs <= 1; rbs += 2) {
          var rbSm = smoothCurve([
            [rbs * 0.035, rby + 0.01, -0.035],
            [rbs * rbw,   rby - 0.005, 0.025],
            [rbs * (rbw * 0.65), rby - 0.025, 0.115],
            [rbs * 0.04,  rby - 0.028, 0.125]
          ], [0.018, 0.023, 0.020, 0.016], 2);
          addSweptTube(B, rbSm.pts, rbSm.rads, 6, UV.HORN);
        }
      }
      // Fluted dark-steel shoulder gorget / clavicle collar + riveted war belt + sculpted pelvis & hip tassets
      addEllipsoid(B, 0,  0.26,  0.02, 0.25, 0.062, 0.145, 14, 8, UV.COAT);
      addEllipsoid(B, 0,  0.27,  0.14, 0.14, 0.034, 0.032, 10, 6, UV.HORN);
      addEllipsoid(B, 0, -0.22,  0.01, 0.185, 0.052, 0.125, 12, 6, UV.COAT); // riveted belt
      addEllipsoid(B, 0, -0.22,  0.13, 0.055, 0.048, 0.026, 8, 6, UV.HORN);  // belt buckle
      addEllipsoid(B, 0, -0.31,  0.00, 0.165, 0.072, 0.105, 12, 6, UV.HORN); // skeletal pelvis
      addEllipsoid(B, -0.145, -0.33, 0.04, 0.072, 0.115, 0.042, 8, 6, UV.COAT, 0, 0,  0.12);
      addEllipsoid(B,  0.145, -0.33, 0.04, 0.072, 0.115, 0.042, 8, 6, UV.COAT, 0, 0, -0.12);
      // Flowing tattered crimson-iron war cloak with 3 sculpted draped folds
      for (var cf = -1; cf <= 1; cf++) {
        var cfSm = smoothCurve([
          [cf * 0.13,  0.26, -0.12],
          [cf * 0.16, -0.02, -0.17 - Math.abs(cf) * 0.018],
          [cf * 0.19, -0.28, -0.21],
          [cf * 0.22, -0.52, -0.25]
        ], [[0.088, 0.026], [0.105, 0.024], [0.102, 0.020], [0.086, 0.014]], 2);
        addSweptTube(B, cfSm.pts, cfSm.rads, 8, UV.ACCENT);
      }

      for (var ai = 0; ai < 2; ai++) {
        var arm = add('arm' + ai);
        var asg = ai === 0 ? -1 : 1;
        // Broader heroic layered fluted Gothic shoulder pauldron
        addEllipsoid(arm, asg * 0.02,  0.01, 0, 0.168, 0.108, 0.158, 12, 8, UV.COAT);
        addEllipsoid(arm, asg * 0.02, -0.055, 0, 0.145, 0.050, 0.138, 10, 6, UV.HORN);
        addEllipsoid(arm, asg * 0.01, -0.112, 0, 0.118, 0.040, 0.116, 10, 6, UV.COAT);
        // Articulated slightly bent bone humerus + elbow couter + fluted dark-steel forearm bracer + gauntlet
        addSweptTube(arm, [[0, -0.08, 0], [asg * 0.02, -0.34, -0.03]], [0.044, 0.034], 8, UV.HORN);
        addEllipsoid(arm, asg * 0.02, -0.35, -0.04, 0.052, 0.048, 0.052, 8, 6, UV.COAT); // elbow guard
        addSweptTube(arm, [[asg * 0.02, -0.36, -0.03], [asg * 0.01, -0.54, 0.04], [0, -0.68, 0.10]], [0.064, 0.056, 0.046], 10, UV.COAT);
        addEllipsoid(arm, 0, -0.71, 0.12, 0.046, 0.050, 0.048, 8, 6, UV.HORN);
        if (ai === 0) {
          // Sculpted Obsidian-Steel Broadsword in right hand (pommel, leather grip, crossguard, double-edged blade!)
          addEllipsoid(arm, 0, -0.73, 0.02, 0.030, 0.030, 0.030, 8, 6, UV.HORN); // pommel
          addSweptTube(arm, [[0, -0.72, 0.04], [0, -0.70, 0.22]], [0.020, 0.022], 6, UV.HOOF); // hilt grip
          addSweptTube(arm, [[-0.12, -0.70, 0.23], [0, -0.70, 0.24], [0.12, -0.70, 0.23]], [0.018, 0.026, 0.018], 6, UV.HORN); // crossguard
          addSweptTube(arm, [
            [0, -0.70, 0.24],
            [0, -0.66, 0.62],
            [0, -0.62, 0.96],
            [0, -0.60, 1.12]
          ], [[0.014, 0.046], [0.012, 0.040], [0.008, 0.026], [0.002, 0.004]], 6, UV.COAT); // broadsword blade
        } else {
          // Riveted Gothic Kite War Shield on left arm (arm1)
          addEllipsoid(arm, 0.105, -0.50, 0.08, 0.030, 0.26, 0.20, 14, 10, UV.COAT); // kite shield body
          addEllipsoid(arm, 0.105, -0.68, 0.08, 0.026, 0.14, 0.11, 10, 8, UV.COAT);  // tapered kite point
          addEllipsoid(arm, 0.132, -0.52, 0.08, 0.028, 0.072, 0.072, 10, 8, UV.HORN); // central boss
          addEllipsoid(arm, 0.116, -0.52, 0.08, 0.016, 0.27, 0.21, 14, 6, UV.HORN);   // hammered silver rim
        }
      }
      for (var li = 0; li < 2; li++) {
        var leg = add('leg' + li);
        // Heroic armored warrior leg: armored cuisse thigh plate + spiked Gothic knee poleyn + thick contoured shin greave + steel war boot!
        addSweptTube(leg, [[0, 0.02, 0], [0, -0.18, 0.028], [0, -0.35, 0.048]], [0.088, 0.074, 0.064], 10, UV.COAT);
        addEllipsoid(leg, 0, -0.36, 0.074, 0.082, 0.078, 0.078, 10, 8, UV.COAT);
        addEllipsoid(leg, 0, -0.36, 0.142, 0.032, 0.032, 0.028, 8, 6, UV.HORN); // knee spike
        addSweptTube(leg, [[0, -0.37, 0.046], [0, -0.55, 0.016], [0, -0.69, 0.00]], [0.082, 0.072, 0.062], 10, UV.COAT);
        addEllipsoid(leg, 0, -0.72, 0.058, 0.076, 0.052, 0.125, 10, 6, UV.HOOF); // heavy steel war sabaton boot
      }

    } else if (key === 'nspider') {
      // Showcase 4K Glossy Obsidian-Chitin Night Spider:
      // Segmented sculpted cephalothorax, glistening 8-eye ruby cluster, dramatic curved crimson-tipped fangs,
      // glossy teardrop abdomen w/ crisp flush crimson hourglass & spinnerets, and 8 HIGH-ARCHED 4-SEGMENT LEGS!
      B = add('body');
      addEllipsoid(B, 0, 0.42,  0.14, 0.230, 0.180, 0.245, 16, 12, UV.COAT);
      addEllipsoid(B, 0, 0.55,  0.12, 0.132, 0.064, 0.175, 12, 8, UV.COAT);
      addEllipsoid(B, 0, 0.45, -0.09, 0.098, 0.088, 0.098, 10, 6, UV.COAT);
      addEllipsoid(B, 0, 0.56, -0.49, 0.39, 0.32, 0.48, 18, 14, UV.COAT);
      addSweptTube(B, [[-0.06, 0.42, -0.92], [-0.09, 0.39, -1.05]], [0.034, 0.012], 6, UV.COAT);
      addSweptTube(B, [[ 0.06, 0.42, -0.92], [ 0.09, 0.39, -1.05]], [0.034, 0.012], 6, UV.COAT);
      // Vivid crimson dorsal hourglass + flank chevrons seated cleanly flush on abdomen
      addEllipsoid(B, 0, 0.852, -0.37, 0.128, 0.024, 0.122, 12, 6, UV.ACCENT, 0.22, 0, 0);
      addEllipsoid(B, 0, 0.860, -0.59, 0.142, 0.024, 0.132, 12, 6, UV.ACCENT, -0.18, 0, 0);
      addEllipsoid(B, 0, 0.866, -0.48, 0.062, 0.020, 0.056, 10, 6, UV.ACCENT);
      addEllipsoid(B, -0.285, 0.705, -0.47, 0.034, 0.030, 0.150, 8, 6, UV.ACCENT, 0, 0, 0.65);
      addEllipsoid(B,  0.285, 0.705, -0.47, 0.034, 0.030, 0.150, 8, 6, UV.ACCENT, 0, 0, -0.65);
      // Articulated curved crimson-tipped venomous fangs & segmented pedipalps
      for (var fg = -1; fg <= 1; fg += 2) {
        var fgSm = smoothCurve([
          [fg * 0.072, 0.37, 0.34],
          [fg * 0.096, 0.30, 0.45],
          [fg * 0.038, 0.20, 0.41]
        ], [0.042, 0.028, 0.007], 2);
        addSweptTube(B, fgSm.pts, fgSm.rads, 10, UV.HORN);
        addSweptTube(B, [
          [fg * 0.15, 0.38, 0.28],
          [fg * 0.25, 0.36, 0.43],
          [fg * 0.20, 0.24, 0.54]
        ], [0.030, 0.024, 0.012], 8, UV.COAT);
        addEllipsoid(B, fg * 0.25, 0.36, 0.43, 0.026, 0.026, 0.026, 6, 5, UV.ACCENT);
      }
      // Glistening 8-eye ruby-crimson ocular cluster
      addEyePair(B, 0.054, 0.475, 0.370, 0.036, 1);
      addEyePair(B, 0.126, 0.462, 0.344, 0.026, 1);
      addEyePair(B, 0.074, 0.535, 0.348, 0.022, 1);
      addEyePair(B, 0.154, 0.515, 0.308, 0.019, 1);

      // 8 sharply-angled 4-segment arachnid legs rising HIGH at the femur-patella knee before plunging to sharp claw tips!
      for (var si = 0; si < 8; si++) {
        L = add('leg' + si);
        var p0 = [0, 0, 0];
        var p1 = [0.16, 0.18, 0];    // trochanter
        var p2 = [0.46, 0.64, 0];    // high-arched femur-patella knee!
        var p3 = [0.76, 0.20, 0];    // tibia joint
        var p4 = [0.92, -0.42, 0];   // sharp claw tip grounded cleanly at y = 0.000 (0.42 - 0.42)!
        addSweptTube(L, [p0, p1, p2], [0.044, 0.054, 0.038], 10, UV.COAT);
        addEllipsoid(L, p2[0], p2[1], 0, 0.044, 0.044, 0.044, 8, 6, UV.ACCENT); // crimson patella knee
        addSweptTube(L, [p2, p3, p4], [0.036, 0.024, 0.007], 10, UV.COAT);
        addEllipsoid(L, p3[0], p3[1], 0, 0.026, 0.026, 0.026, 6, 5, UV.ACCENT); // crimson tibia accent
      }
    }

    var geos = {};
    var vSum = 0;
    for (var ck in parts) {
      geos[ck] = finishBag(T3, parts[ck]);
      vSum += geos[ck].attributes.position.count;
    }
    U.verts[key] = vSum;
    CORE_CACHE[key] = geos;
    return geos;
  }
  U.buildCore = buildCoreBlueprint;

  /* =========================================================================
     5. Real HD glTF Protection + Upgraded Core & Wildlife Integration
        (Leaves TARDIS arms & 1P arms 100% untouched for @Modelz!)
     ========================================================================= */
  var PROTECTED_HD_KINDS = {
    sheep: 1, pig: 1, duck: 1, hound: 1, spider: 1, skeleton: 1, zombie: 1
  };
  var UPGRADE_CORE_KINDS = {
    wolf: 1, blackcat: 1, blackskel: 1, nspider: 1
  };
  UPGRADE_CORE_KINDS[HK] = 1;

  function coreKey(a) {
    if (a.kind === 'wolf') return (a.look === 'dog' || a.tamed) ? 'dog' : 'wolf';
    if (a.kind === HK) return 'coo';
    return a.kind;
  }

  function isProtectedHd(a) {
    if (!a) return false;
    if (UPGRADE_CORE_KINDS[a.kind]) return false;
    if (PROTECTED_HD_KINDS[a.kind]) return true;
    if (a.__hd && a.__hd.hd) return true;
    var c135 = WIN.__c135;
    if (c135 && c135.cat && c135.cat[a.kind]) return true;
    return false;
  }

  function protectRealHdMob(a) {
    if (!a || !a.g) return;
    if (a.__hd && a.__hd.hd) {
      var want = a.__hd.on !== false;
      if (a.__hd.hd.visible !== want) {
        a.__hd.hd.visible = want;
        U.hdProtected++;
      }
    }
    a.g.userData.__core4kRec = { stamp: a.g.children.length };
    a.g.userData.__core4k = 1;
    a.g.userData.__uhd338 = 1;
  }

  function hideRawAndOldCore(a, rec) {
    var g = a.g;
    if ((a.kind === 'blackskel' || a.kind === 'nspider') && a.__hd && a.__hd.hd) {
      if (a.__hd.on !== false) {
        if (typeof g.userData.__mobs4kDeepPrevHdOn === 'undefined') {
          g.userData.__mobs4kDeepPrevHdOn = a.__hd.on;
        }
        a.__hd.on = false;
      }
      if (a.__hd.hd.visible) a.__hd.hd.visible = false;
    }

    g.traverse(function (o) {
      if (o === g) return;
      if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return;
      if (o.userData && o.userData.__mobs4kDeep) return;
      if (o === a.bow || o === a.sword || o === a.weapon) return;
      var nm = o.name || '';
      if (nm === 'en336_buckler' || nm === 'en336_war_shield') return;
      if ((o.userData && (o.userData.__mobs347 || o.userData.__hdMatch345 || o.userData.__core4k)) ||
          nm === 'core4k_part' || nm === 'uhd338_detail' || nm.indexOf('hdmatch_core_') === 0 || nm.indexOf('mobs347_core_') === 0) {
        if (o.visible) o.visible = false;
        return;
      }
      if (o.userData && o.userData.hd) return;
      if (rec.hiddenSet.has(o)) return;
      rec.hiddenSet.add(o);
      if (o.isMesh) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        for (var i = 0; i < mats.length; i++) {
          var mm = mats[i];
          if (!mm || rec.matSet.has(mm)) continue;
          rec.matSet.add(mm);
          rec.mats.push([mm, mm.visible]);
          mm.visible = false;
        }
      } else {
        rec.objs.push([o, o.visible]);
        o.visible = false;
      }
    });
  }

  function upgradeCore4kDeep(a, T3) {
    if (!a || !a.g || a.kind === 'clansman') return;
    var key = coreKey(a);
    if (!COATS[key]) return;
    var g = a.g;

    if (g.userData.__mobs4kDeepDone === key) return;
    var rec = g.userData.__mobs4kDeepCoreRec;
    if (rec && rec.key === key && rec.added.length > 0 && rec.added[0].parent) {
      g.userData.__mobs4kDeepDone = key;
      return;
    }

    if (rec) {
      for (var r = 0; r < rec.added.length; r++) {
        if (rec.added[r].parent) rec.added[r].parent.remove(rec.added[r]);
      }
      rec.added.length = 0;
      rec.key = key;
    } else {
      rec = { a: a, key: key, added: [], mats: [], matSet: new Set(), objs: [], hiddenSet: new Set() };
      g.userData.__mobs4kDeepCoreRec = rec;
    }

    var geos = buildCoreBlueprint(T3, key);
    var mat = getCoatMaterial(T3, key);
    function put(partKey, parent, ox, oy, oz) {
      if (!geos[partKey] || !parent) return;
      var mesh = new T3.Mesh(geos[partKey], mat);
      mesh.name = 'mobs4kdeep_core_' + partKey;
      mesh.userData.__mobs4kDeep = 1;
      mesh.userData.__mobs347 = 1;
      mesh.userData.__hdMatch345 = 1;
      mesh.userData.__core4k = 1;
      if (ox || oy || oz) mesh.position.set(ox || 0, oy || 0, oz || 0);
      mesh.castShadow = false;
      parent.add(mesh);
      rec.added.push(mesh);
    }

    if (key === 'wolf' || key === 'dog' || key === 'blackcat') {
      var p = a.parts || {};
      put('body', p.body);
      put('head', p.head);
      if (key !== 'blackcat') put('jaw', p.jaw);
      put('tail', p.tail);
      if (p.legs) for (var i = 0; i < 4; i++) put('leg' + i, p.legs[i]);
    } else if (key === 'coo') {
      put('body', a.full || g);
      put('head', a.head);
      put('tail', a.tail);
      if (a.legs) for (var j = 0; j < 4; j++) put('leg' + j, a.legs[j]);
    } else if (key === 'blackskel') {
      put('head', a.head);
      put('body', a.body || g, 0, a.body ? 0 : 1.125, 0);
      if (a.arms) { put('arm0', a.arms[0]); put('arm1', a.arms[1]); }
      if (a.legs) { put('leg0', a.legs[0]); put('leg1', a.legs[1]); }
    } else if (key === 'nspider') {
      put('body', g);
      if (a.legs) for (var k = 0; k < Math.min(8, a.legs.length); k++) put('leg' + k, a.legs[k]);
    }

    hideRawAndOldCore(a, rec);
    g.userData.__mobs347CoreRec = rec;
    g.userData.__hdMatchCoreRec = rec;
    g.userData.__core4kRec = { stamp: g.children.length };
    g.userData.__core4k = 1;
    g.userData.__uhd338 = 1;
    g.userData.__mobs4kDeepDone = key;
    U.coreUpgraded++;
    U.byKind[key] = (U.byKind[key] || 0) + 1;
    U.drawCalls[key] = rec.added.length;
  }

  function scanCoreMobs() {
    var T3 = WIN.THREE;
    if (!T3) return;
    try {
      if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
        for (var i = 0; i < mobs.length; i++) {
          var a = mobs[i];
          if (!a || !a.g || a.kind === 'clansman') continue;
          if (UPGRADE_CORE_KINDS[a.kind]) {
            upgradeCore4kDeep(a, T3);
          } else if (isProtectedHd(a)) {
            protectRealHdMob(a);
          }
        }
      }
    } catch (e) { ERR('scanCore', e); }
  }

  function hookC135() {
    var c135 = WIN.__c135;
    if (!c135 || !Array.isArray(c135.post) || c135.__mobs4kDeepHooked) return;
    c135.__mobs4kDeepHooked = 1;
    c135.post.push(function (a) {
      try {
        if (!a || !a.g) return;
        if (UPGRADE_CORE_KINDS[a.kind]) {
          upgradeCore4kDeep(a, WIN.THREE);
        } else if (isProtectedHd(a)) {
          protectRealHdMob(a);
        }
      } catch (_) {}
    });
  }

  function rebuildWildlifeRec(rec, T3) {
    if (!rec || !rec.group || !WILD_LAYOUT[rec.kind]) return;
    if (rec.group.userData && rec.group.userData.__mobs4kDeep) return;
    var built = instantiateWildlife(T3, rec.kind);
    if (!built) return;
    var old = rec.group;
    built.group.position.copy(old.position);
    built.group.rotation.copy(old.rotation);
    built.group.scale.copy(old.scale);
    if (old.userData && (old.userData.sonicFrozen || old.userData.frozen)) {
      built.group.userData.sonicFrozen = old.userData.sonicFrozen;
      built.group.userData.frozen = old.userData.frozen;
    }
    if (old.parent) {
      old.parent.add(built.group);
      old.parent.remove(old);
    }
    rec.group = built.group;
    rec.parts = built.parts;
    U.wildlifeRebuilt++;
    U.byKind[rec.kind] = (U.byKind[rec.kind] || 0) + 1;
  }

  function hookWildlife() {
    var T3 = WIN.THREE;
    var api = WIN.__scottishWildlife335;
    if (!T3 || !api || !api.builders) return;
    try {
      if (!api.__mobs4kDeepBuilders) {
        api.__mobs4kDeepBuilders = 1;
        api.__mobs347Builders = 1;
        api.__hdMatch345Builders = 1;
        for (var k in WILD_LAYOUT) {
          (function (kind) {
            api.builders[kind] = function (T) {
              var res = instantiateWildlife(T || WIN.THREE, kind);
              if (res) {
                U.wildlifeSpawned++;
                U.byKind[kind] = (U.byKind[kind] || 0) + 1;
              }
              return res;
            };
          })(k);
        }
      }
      if (Array.isArray(api.active)) {
        for (var i = 0; i < api.active.length; i++) {
          rebuildWildlifeRec(api.active[i], T3);
        }
      }
    } catch (e) { ERR('hookWildlife', e); }
  }

  U.stats = function () {
    return {
      ver: VER,
      on: U.on,
      off: U.off,
      atlasSize: U.atlasSize,
      hdProtected: U.hdProtected,
      coreUpgraded: U.coreUpgraded,
      wildlifeRebuilt: U.wildlifeRebuilt,
      wildlifeSpawned: U.wildlifeSpawned,
      texCount: U.texCount,
      byKind: U.byKind,
      drawCalls: U.drawCalls,
      verts: U.verts,
      err: U.err
    };
  };

  function tick() {
    if (typeof SET !== 'undefined' && SET && SET.noMobs) return;
    hookC135();
    hookWildlife();
    scanCoreMobs();
  }

  tick();
  if (typeof WIN.setInterval === 'function') WIN.setInterval(tick, 1200);
})(typeof window !== 'undefined' ? window : this);
