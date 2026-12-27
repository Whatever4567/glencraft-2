
/* GLX-HD-MOBS-MATCH-345 (Skulpter): HD-Sheep-Style Mob Upgrade for Glencraft.
   1. Restores real HD glTF models (a.__hd.hd) on sheep, pig, duck, spider, skeleton,
      zombie, hound, and any window.__c135.cat kind, hiding angular core-mobs-4k-338
      and mobs-uhd-338 overlays while keeping original animations & Sonic freeze intact.
   2. Upgrades non-HD core mobs (wolf, dog, blackcat, coo, blackskel, nspider) and all
      15 Scottish wildlife species to smooth, rounded, indexed organic meshes with
      shared smooth vertex normals, 512x512 painted sheep2-style coat textures,
      MeshLambertMaterial, and LinearMipmapLinearFilter + anisotropy 4.
   Zero deletions, zero castles/Clansmen touched, zero original block textures touched.
   Off-switches: ?noHdMobsMatch=1, window.__noHdMobsMatch = true,
                 localStorage.glen_nohdmobsmatch === '1'.
   Telemetry: window.__hdMobsMatch345.stats() */
(function skulpterHdMobsMatch345(WIN) {
  'use strict';

  var VER = '1.2.345';
  var HK = String.fromCharCode(104, 97, 103, 103, 105, 115);

  function isOff() {
    if (WIN.__noHdMobsMatch) return true;
    try {
      var qs = String((WIN.location && WIN.location.search) || '');
      if (/[?&]noHdMobsMatch=(1|true)/i.test(qs)) return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.glen_nohdmobsmatch === '1') return true;
    } catch (_) {}
    return false;
  }

  var U = WIN.__hdMobsMatch345 = {
    ver: VER,
    on: 0,
    off: 0,
    hdRestored: 0,
    coreUpgraded: 0,
    wildlifeRebuilt: 0,
    wildlifeSpawned: 0,
    texCount: 0,
    byKind: {},
    drawCalls: {},
    err: null,
    stats: null,
    buildWildlife: null,
    buildCore: null,
    paintAtlas: null
  };

  if (isOff()) {
    U.off = 1;
    U.stats = function () {
      return { ver: VER, on: 0, off: 1, hdRestored: 0, coreUpgraded: 0, wildlifeRebuilt: 0, texCount: 0, err: null };
    };
    return;
  }
  U.on = 1;

  function ERR(where, e) {
    var msg = where + ': ' + (e && e.message ? e.message : String(e));
    if (!U.err) U.err = msg;
  }

  /* =========================================================================
     1. UV Atlas Regions (matching sheep2_2k single-atlas packing)
     ========================================================================= */
  var UV = {
    COAT:   [0.02, 0.98, 0.02, 0.68],
    ACCENT: [0.02, 0.98, 0.71, 0.85],
    EYE:    [0.02, 0.23, 0.88, 0.98],
    NOSE:   [0.27, 0.48, 0.88, 0.98],
    HORN:   [0.52, 0.73, 0.88, 0.98],
    HOOF:   [0.77, 0.98, 0.88, 0.98]
  };

  /* =========================================================================
     2. Smooth Painted 512x512 Sheep2-Style Procedural Coat Atlas
     ========================================================================= */
  function clamp255(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }

  function hash2(ix, iy, seed) {
    var n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    n = n ^ (n >> 16);
    return (n >>> 0) / 4294967295;
  }

  function vnoise(x, y, seed) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy, seed);
    var b = hash2(ix + 1, iy, seed);
    var c = hash2(ix, iy + 1, seed);
    var d = hash2(ix + 1, iy + 1, seed);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  function fbm(x, y, seed) {
    return vnoise(x, y, seed) * 0.56 +
           vnoise(x * 2.03 + 11.7, y * 2.03 + 5.3, seed + 7) * 0.29 +
           vnoise(x * 4.11 + 23.1, y * 4.11 + 17.9, seed + 19) * 0.15;
  }

  // Soft clumped wool/fur heightfield with dark AO crevices & sunlit tuft crowns
  function clumpField(u, v, scaleX, scaleY, seed) {
    var gx = u * scaleX, gy = v * scaleY;
    var ix = Math.floor(gx), iy = Math.floor(gy);
    var best1 = 9, best2 = 9, bestDy = 0;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var cx = ix + dx, cy = iy + dy;
        var px = cx + 0.18 + 0.64 * hash2(cx, cy, seed);
        var py = cy + 0.18 + 0.64 * hash2(cx, cy, seed + 31);
        var ddx = gx - px, ddy = gy - py;
        var dist = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dist < best1) {
          best2 = best1;
          best1 = dist;
          bestDy = ddy;
        } else if (dist < best2) {
          best2 = dist;
        }
      }
    }
    // Ridge near cell borders = dark crevice; top of each tuft slightly lit
    var edge = Math.min(1, (best2 - best1) * 2.4);
    var dome = Math.max(0, 1 - best1 * 1.15);
    var lit = 0.5 + bestDy * 0.35;
    return { edge: edge, dome: dome, lit: lit };
  }

  // Species coat palettes (warm, natural, earthy tones matching sheep2_2k)
  var COATS = {
    woolly_mammoth:   { style: 'shaggy', base: [158, 112, 70],  dorsal: [108, 72, 44],   belly: [190, 148, 100], accent: [140, 96, 58],   nose: [54, 42, 34],  horn: [226, 214, 186], hoof: [48, 40, 34],  eye: [68, 46, 24],  seed: 101 },
    woolly_rhino:     { style: 'shaggy', base: [160, 132, 104],dorsal: [112, 88, 66],  belly: [192, 166, 136],accent: [146, 118, 92],  nose: [72, 62, 54],  horn: [198, 184, 156], hoof: [54, 46, 40],  eye: [62, 44, 26],  seed: 109 },
    brown_bear:       { style: 'pelt',   base: [150, 100, 58],  dorsal: [98, 62, 34],   belly: [188, 138, 86], accent: [190, 146, 98], nose: [34, 26, 22],  horn: [190, 174, 148], hoof: [42, 34, 28],  eye: [74, 48, 22],  seed: 117 },
    wild_boar:        { style: 'pelt',   base: [132, 110, 86], dorsal: [80, 62, 46],   belly: [164, 142, 114],accent: [170, 146, 116], nose: [112, 88, 82], horn: [222, 212, 186], hoof: [40, 36, 32],  eye: [72, 46, 22],  seed: 125 },
    eurasian_lynx:    { style: 'lynx',   base: [184, 152, 114],dorsal: [148, 116, 82], belly: [218, 202, 178],accent: [210, 192, 166],nose: [142, 92, 88], horn: [214, 202, 180], hoof: [112, 92, 72], eye: [164, 134, 52],seed: 133 },
    scottish_wildcat: { style: 'tabby',  base: [138, 126, 108],dorsal: [86, 78, 66],   belly: [188, 176, 156],accent: [176, 164, 146],nose: [124, 82, 80], horn: [208, 198, 176], hoof: [72, 66, 58],  eye: [134, 158, 62],seed: 141 },
    red_deer:         { style: 'deer',   base: [176, 112, 64], dorsal: [124, 72, 38],  belly: [220, 196, 160],accent: [204, 172, 132],nose: [42, 34, 30],  horn: [194, 178, 148], hoof: [44, 38, 34],  eye: [66, 44, 24],  seed: 149 },
    aurochs:          { style: 'pelt',   base: [112, 74, 48],  dorsal: [172, 122, 76], belly: [80, 54, 38],   accent: [176, 134, 92], nose: [54, 44, 40],  horn: [218, 206, 176], hoof: [38, 34, 30],  eye: [64, 44, 24],  seed: 157 },
    giant_irish_elk:  { style: 'deer',   base: [162, 112, 70], dorsal: [108, 70, 42],  belly: [214, 190, 154],accent: [192, 158, 118],nose: [44, 36, 32],  horn: [210, 194, 162], hoof: [46, 38, 34],  eye: [68, 46, 24],  seed: 165 },
    golden_eagle:     { style: 'feather',base: [118, 82, 50],  dorsal: [74, 50, 30],   belly: [146, 106, 66],  accent: [206, 160, 84], nose: [198, 162, 64],horn: [204, 172, 76],  hoof: [192, 158, 68],eye: [176, 134, 42],seed: 173 },
    pigeon:           { style: 'feather',base: [148, 154, 162],dorsal: [116, 124, 134],belly: [172, 176, 182],accent: [98, 134, 122], nose: [96, 90, 92],  horn: [184, 122, 118], hoof: [164, 96, 94], eye: [186, 116, 46],seed: 181 },
    robin:            { style: 'feather',base: [128, 112, 90], dorsal: [104, 88, 68],  belly: [196, 186, 166],accent: [214, 92, 40],  nose: [52, 46, 42],  horn: [160, 134, 108], hoof: [126, 104, 84],eye: [48, 38, 30],  seed: 189 },
    crow:             { style: 'feather',base: [76, 80, 92],   dorsal: [56, 62, 74],   belly: [94, 98, 110],  accent: [82, 90, 108],   nose: [46, 48, 54],  horn: [60, 62, 68],    hoof: [48, 50, 56],  eye: [66, 62, 58],  seed: 197 },
    seagull:          { style: 'feather',base: [216, 214, 206],dorsal: [152, 160, 170],belly: [230, 228, 222],accent: [228, 226, 220],nose: [204, 168, 68],horn: [202, 166, 72],  hoof: [198, 164, 76],eye: [168, 148, 72],seed: 205 },
    cave_bat:         { style: 'bat',    base: [116, 98, 86],  dorsal: [86, 72, 62],   belly: [142, 124, 110],accent: [98, 84, 76],   nose: [92, 70, 68],  horn: [142, 128, 114], hoof: [58, 48, 44],  eye: [72, 48, 36],  seed: 213 },
    // Non-HD core mobs
    wolf:             { style: 'pelt',   base: [150, 140, 126],dorsal: [82, 76, 70],   belly: [222, 214, 198],accent: [206, 196, 178],nose: [36, 32, 30],  horn: [204, 196, 178], hoof: [78, 74, 70],  eye: [182, 138, 48],seed: 221 },
    dog:              { style: 'pelt',   base: [122, 96, 72],   dorsal: [72, 56, 44],   belly: [232, 222, 204],accent: [196, 138, 84], nose: [34, 28, 26],  horn: [176, 48, 54],   hoof: [196, 186, 170],eye: [142, 98, 44],seed: 229 },
    blackcat:         { style: 'cat',    base: [70, 72, 82],   dorsal: [44, 46, 54],   belly: [96, 98, 110],   accent: [86, 88, 98],   nose: [196, 118, 128],  horn: [188, 182, 170], hoof: [46, 48, 54],  eye: [152, 176, 58],seed: 237 },
    coo:              { style: 'shaggy', base: [184, 104, 52],  dorsal: [126, 66, 32],  belly: [210, 136, 76], accent: [172, 96, 46],  nose: [64, 48, 42],  horn: [218, 206, 178], hoof: [48, 40, 34],  eye: [68, 46, 26],  seed: 245 },
    blackskel:        { style: 'steel',  base: [64, 64, 72],   dorsal: [46, 46, 54],   belly: [82, 82, 90],   accent: [74, 48, 56],   nose: [44, 42, 48],  horn: [116, 114, 124], hoof: [52, 52, 58],  eye: [214, 96, 42], seed: 253 },
    nspider:          { style: 'pelt',   base: [60, 52, 48],   dorsal: [42, 36, 34],   belly: [78, 66, 58],   accent: [118, 44, 34],  nose: [34, 28, 26],  horn: [94, 78, 68],    hoof: [32, 26, 24],  eye: [218, 54, 34], seed: 261 }
  };


  // High-contrast layered fur-lock field (sheep2_2k style): overlapping curved
  // locks, each with a deep dark root shadow, lit body and crisp bright tip edge.
  // Returns value in ~[-1, 1] (negative = crevice shadow, positive = sunlit tip).
  function furLocks(u, v, cols, rows, seed, curve) {
    var gx = u * cols, gy = v * rows;
    var ix = Math.floor(gx), iy = Math.floor(gy);
    var best = -9, bestOrder = -1e9;
    for (var dy = -3; dy <= 2; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var cx = ix + dx, cy = iy + dy;
        var wx = ((cx % cols) + cols) % cols;
        var px = cx + 0.5 + (hash2(wx, cy, seed) - 0.5) * 0.9;
        var py = cy + (hash2(wx, cy, seed + 17) - 0.5) * 0.9;
        var len = 1.3 + hash2(wx, cy, seed + 41) * 1.5;
        var t = (gy - py) / len;            // 0 at root, 1 at tip
        if (t < -0.1 || t > 1.08) continue;
        var bend = (hash2(wx, cy, seed + 59) - 0.5) * curve * 1.6;
        var lx = gx - px - bend * t * t;
        var wid = (0.36 + 0.2 * hash2(wx, cy, seed + 71)) * (1 - 0.6 * Math.max(0, t));
        var q = Math.abs(lx) / wid;
        if (q > 1) continue;
        var tc = t < 0 ? 0 : (t > 1 ? 1 : t);
        // deep root shadow -> lit body -> crisp bright tip; dark lock sides
        var tone = 0.75 + 0.5 * (hash2(wx, cy, seed + 83) - 0.5);
        var val = (-0.95 + 1.55 * Math.pow(tc, 0.75)) * tone + (t > 0.86 ? 0.55 * (1 - q * 0.5) : 0);
        val -= q * q * 0.75;
        // fine lengthwise hair fibres inside the lock
        val += (vnoise(lx * 9.0 + wx * 3.1, t * 3.0 + cy, seed + 97) - 0.5) * 0.22;
        var order = py + len * tc + hash2(wx, cy, seed + 101) * 0.3;
        if (order > bestOrder) { bestOrder = order; best = val; }
      }
    }
    if (best < -8) best = -0.7;
    return best;
  }

  // Overlapping feather rows with crisp diagonal barbs, dark gaps & lit tips.
  function featherRows(u, v, cols, rows, seed) {
    var row = v * rows;
    var ri = Math.floor(row), rf = row - ri;
    var col = u * cols + (ri & 1) * 0.5;
    var ci = Math.floor(col), cf = col - ci - 0.5;
    var wci = ((ci % cols) + cols) % cols;
    var jit = (hash2(wci, ri, seed) - 0.5) * 0.16;
    var t = rf + jit;
    var tc = Math.min(1, Math.max(0, t));
    var hw = 0.47;
    var q = Math.abs(cf) / hw;
    var roundTip = t > 0.62 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.62) / 0.40, 2))) : 1;
    var val = -0.85 + 1.35 * Math.pow(tc, 0.8);
    if (t > 0.84 && t < 1.02) val += 0.45;   // crisp lit rim at feather tip
    // diagonal barbs fanning outward from the central rachis
    var barb = Math.sin((Math.abs(cf) * 1.3 + tc * 0.55) * Math.PI * 2 * 6.0);
    val += barb * 0.26;
    if (Math.abs(cf) < 0.03) val += 0.30;    // rachis shaft highlight
    val -= q * q * 0.35;
    val += (hash2(wci, ri, seed + 5) - 0.5) * 0.25;
    if (q > roundTip - 0.06 || t > 1.02) val = -1.05;  // dark gap between feathers
    return val;
  }

  function paintAtlasRGBA(kind, size) {
    var sz = size || 512;
    if (!window.__noRealPerf351 && !/[?&]noRealPerf351=1/.test(location.search || '') && (window.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0) && sz > 256) sz = 256;
    var spec = COATS[kind] || COATS.brown_bear;
    var data = new Uint8ClampedArray(sz * sz * 4);
    var sd = spec.seed;
    var st = spec.style;

    for (var py = 0; py < sz; py++) {
      var v = py / (sz - 1);
      for (var px = 0; px < sz; px++) {
        var u = px / (sz - 1);
        var idx = (py * sz + px) * 4;
        var r = 128, g = 128, b = 128;

        if (v < 0.70) {
          // Main coat region (u=0.5 is dorsal back, u=0/1 is underside belly)
          var dorsalW = Math.max(0, 1 - Math.abs(u - 0.5) * 2.5);
          var bellyW = Math.max(0, (Math.abs(u - 0.5) - 0.28) * 3.2);
          if (bellyW > 1) bellyW = 1;

          var cr = spec.base[0] * (1 - dorsalW * 0.65 - bellyW * 0.55) + spec.dorsal[0] * dorsalW * 0.65 + spec.belly[0] * bellyW * 0.55;
          var cg = spec.base[1] * (1 - dorsalW * 0.65 - bellyW * 0.55) + spec.dorsal[1] * dorsalW * 0.65 + spec.belly[1] * bellyW * 0.55;
          var cb = spec.base[2] * (1 - dorsalW * 0.65 - bellyW * 0.55) + spec.dorsal[2] * dorsalW * 0.65 + spec.belly[2] * bellyW * 0.55;

          var nBroad = fbm(u * 6.0, v * 8.0, sd);
          var shade = 1.0;
          var contrast = 0.30;   // amplitude of the lock/feather shading
          var wu = u + (nBroad - 0.5) * 0.10;
          var wv = v + (fbm(u * 8.0 + 4.3, v * 8.0 + 9.1, sd + 33) - 0.5) * 0.05;
          var lockV = 0, hairV = 0;
          if (st === 'shaggy') {
            // Long shaggy Highland locks (mammoth, rhino, coo): big locks + finer sub-locks
            lockV = furLocks(wu, wv, 22, 16, sd + 3, 0.9) * 0.62 + furLocks(wu, wv, 44, 34, sd + 11, 0.6) * 0.38;
            hairV = vnoise(wu * 150.0, wv * 40.0, sd + 29) - 0.5;
            contrast = 0.42;
          } else if (st === 'pelt' || st === 'lynx' || st === 'tabby' || st === 'deer') {
            // Dense directional fur: layered overlapping curved locks + fine hair strands
            lockV = furLocks(wu, wv, 30, 24, sd + 5, 0.7) * 0.60 + furLocks(wu, wv, 60, 48, sd + 13, 0.5) * 0.40;
            hairV = (vnoise(wu * 170.0, wv * 46.0, sd + 41) - 0.5) * 0.8 + (vnoise(wu * 260.0, wv * 70.0, sd + 47) - 0.5) * 0.3;
            contrast = 0.40;
            if (st === 'deer') contrast = 0.30; // sleek short deer coat
            if (st === 'lynx') {
              var spot = vnoise(u * 14, v * 18, sd + 53);
              if (spot > 0.66) {
                var sf = Math.min(1, (spot - 0.66) * 6.5) * (1 - bellyW * 0.7);
                cr = cr * (1 - sf * 0.78) + 52 * sf * 0.78;
                cg = cg * (1 - sf * 0.78) + 38 * sf * 0.78;
                cb = cb * (1 - sf * 0.78) + 26 * sf * 0.78;
              }
              contrast = 0.34;
            } else if (st === 'tabby') {
              var stripe = Math.sin((v * 26 + nBroad * 2.8) * Math.PI);
              if (stripe > 0.25) {
                var tf = Math.min(1, (stripe - 0.25) / 0.55) * 0.72 * (1 - bellyW * 0.75);
                cr = cr * (1 - tf) + 40 * tf;
                cg = cg * (1 - tf) + 36 * tf;
                cb = cb * (1 - tf) + 32 * tf;
              }
              var spine = Math.max(0, 1 - Math.abs(u - 0.5) * 22);
              cr = cr * (1 - spine * 0.5) + 40 * spine * 0.5; cg = cg * (1 - spine * 0.5) + 36 * spine * 0.5; cb = cb * (1 - spine * 0.5) + 32 * spine * 0.5;
            } else if (st === 'deer') {
              var dap = vnoise(u * 18, v * 22, sd + 61);
              if (dap > 0.70 && dorsalW < 0.55) {
                var df = Math.min(1, (dap - 0.70) * 4.5) * 0.55;
                cr = cr * (1 - df) + 232 * df;
                cg = cg * (1 - df) + 214 * df;
                cb = cb * (1 - df) + 180 * df;
              }
            }
          } else if (st === 'cat') {
            // Sleek glossy charcoal-black cat fur: fine short hairs + soft sheen bands
            lockV = furLocks(wu, wv, 44, 40, sd + 5, 0.4) * 0.55 + furLocks(wu, wv, 80, 70, sd + 13, 0.3) * 0.45;
            hairV = (vnoise(wu * 220.0, wv * 60.0, sd + 41) - 0.5);
            var sheen = Math.sin((u * 3.0 + v * 1.5 + nBroad * 0.8) * Math.PI * 2);
            lockV += sheen * 0.35;
            contrast = 0.30;
          } else if (st === 'feather') {
            lockV = featherRows(u, v, 16, 20, sd + 23);
            hairV = (vnoise(u * 180, v * 60, sd + 27) - 0.5) * 0.5;
            contrast = 0.40;
            if (kind === 'robin') {
              var rb = Math.max(0, 1 - Math.abs(u - 0.5) * 3.0);
              cr = cr * (1 - rb * 0.3) + 150 * rb * 0.3; cg = cg * (1 - rb * 0.3) + 104 * rb * 0.3; cb = cb * (1 - rb * 0.3) + 66 * rb * 0.3;
            } else if (kind === 'pigeon') {
              var bar = ((v > 0.30 && v < 0.36) || (v > 0.46 && v < 0.52)) && Math.abs(u - 0.5) < 0.30 ? 0.75 : 0;
              cr = cr * (1 - bar) + 40 * bar; cg = cg * (1 - bar) + 42 * bar; cb = cb * (1 - bar) + 50 * bar;
              var neck = v < 0.12 ? (1 - v / 0.12) * 0.7 : 0;
              var irid = Math.sin(u * 40) > 0 ? [70, 140, 110] : [120, 80, 140];
              cr = cr * (1 - neck) + irid[0] * neck; cg = cg * (1 - neck) + irid[1] * neck; cb = cb * (1 - neck) + irid[2] * neck;
            } else if (kind === 'seagull') {
              var mant = Math.max(0, 1 - Math.abs(u - 0.5) * 2.6) * (v < 0.5 ? 1 : 0.6);
              cr = cr * (1 - mant * 0.55) + 150 * mant * 0.55; cg = cg * (1 - mant * 0.55) + 158 * mant * 0.55; cb = cb * (1 - mant * 0.55) + 168 * mant * 0.55;
              var prim = v > 0.58 ? Math.min(1, (v - 0.58) / 0.08) * 0.8 : 0;
              cr = cr * (1 - prim) + 60 * prim; cg = cg * (1 - prim) + 62 * prim; cb = cb * (1 - prim) + 66 * prim;
            } else if (kind === 'golden_eagle') {
              var gn = v < 0.16 ? (1 - v / 0.16) : 0;
              gn *= Math.max(0, 1 - Math.abs(u - 0.5) * 2.2);
              cr = cr * (1 - gn * 0.7) + 214 * gn * 0.7; cg = cg * (1 - gn * 0.7) + 164 * gn * 0.7; cb = cb * (1 - gn * 0.7) + 82 * gn * 0.7;
            } else if (kind === 'crow') {
              var gloss = Math.sin((u * 2.0 + v) * Math.PI * 2) * 0.25;
              lockV += gloss;
            }
          } else if (st === 'bat') {
            var vein = Math.abs(Math.sin((u * 12 + nBroad * 1.4) * Math.PI));
            lockV = furLocks(wu, wv, 40, 36, sd + 19, 0.5) * 0.8;
            if (vein < 0.10) lockV -= 0.6;
            contrast = 0.26;
          } else if (st === 'steel') {
            var forge = clumpField(u, v, 14, 14, sd + 9);
            var brushed = vnoise(u * 90, v * 24, sd + 37);
            shade = (0.80 + 0.24 * forge.dome) * (0.90 + 0.18 * (brushed - 0.5));
          }

          if (st !== 'steel') {
            shade = 1.0 + contrast * lockV + 0.10 * hairV;
            // subtle counter-shading: slightly brighter belly, slightly deeper spine
            shade *= 1.0 + bellyW * 0.06 - dorsalW * 0.05;
          }
          var mottle = 0.94 + 0.12 * nBroad;
          r = cr * shade * mottle;
          g = cg * shade * mottle;
          b = cb * shade * mottle;
          if (st !== 'steel' && lockV > 0.55) {
            // crisp sunlit highlight tips warmed slightly like sheep2_2k
            var hw2 = Math.min(1, (lockV - 0.55) / 0.6) * 0.35;
            r = r * (1 - hw2) + Math.min(255, cr * 1.25 + 30) * hw2;
            g = g * (1 - hw2) + Math.min(255, cg * 1.22 + 26) * hw2;
            b = b * (1 - hw2) + Math.min(255, cb * 1.18 + 20) * hw2;
          }
        } else if (v < 0.86) {
          // Accent coat (muzzle, breast, mane, collar)
          var an = fbm(u * 10, v * 24, sd + 71);
          var ah = vnoise(u * 80, v * 40, sd + 83);
          var accL = (st === 'feather') ? featherRows(u, v * 1.0, 16, 22, sd + 77) : furLocks(u, v, 30, 40, sd + 77, 0.6);
          var ash = 1.0 + 0.30 * accL + 0.08 * (ah - 0.5) + 0.06 * (an - 0.5);
          if (st === 'steel') ash = 0.86 + 0.18 * an + 0.10 * (ah - 0.5);
          r = spec.accent[0] * ash;
          g = spec.accent[1] * ash;
          b = spec.accent[2] * ash;
          if (st !== 'steel' && accL > 0.55) {
            var aw = Math.min(1, (accL - 0.55) / 0.6) * 0.32;
            r = r * (1 - aw) + Math.min(255, spec.accent[0] * 1.25 + 30) * aw;
            g = g * (1 - aw) + Math.min(255, spec.accent[1] * 1.22 + 26) * aw;
            b = b * (1 - aw) + Math.min(255, spec.accent[2] * 1.18 + 20) * aw;
          }
        } else {
          // Detail swatches: eye | nose/beak | horn/antler | hoof/paw
          if (u < 0.25) {
            var eu = (u - 0.125) / 0.11, ev = (v - 0.93) / 0.05;
            var ed = Math.sqrt(eu * eu + ev * ev);
            var specHit = Math.sqrt((eu + 0.28) * (eu + 0.28) + (ev - 0.26) * (ev - 0.26));
            if (specHit < 0.22) {
              r = 236; g = 234; b = 228;
            } else if (ed < 0.42) {
              r = 20; g = 18; b = 18;
            } else {
              r = spec.eye[0]; g = spec.eye[1]; b = spec.eye[2];
            }
          } else if (u < 0.50) {
            var nn = 0.88 + 0.22 * vnoise(u * 90, v * 90, sd + 91);
            r = spec.nose[0] * nn; g = spec.nose[1] * nn; b = spec.nose[2] * nn;
          } else if (u < 0.75) {
            var hg = 0.86 + 0.22 * vnoise(u * 26, v * 120, sd + 97) + 0.08 * Math.sin(u * 60);
            r = spec.horn[0] * hg; g = spec.horn[1] * hg; b = spec.horn[2] * hg;
          } else {
            var hf = 0.86 + 0.22 * vnoise(u * 50, v * 90, sd + 103);
            r = spec.hoof[0] * hf; g = spec.hoof[1] * hf; b = spec.hoof[2] * hf;
          }
        }

        data[idx]     = clamp255(r);
        data[idx + 1] = clamp255(g);
        data[idx + 2] = clamp255(b);
        data[idx + 3] = 255;
      }
    }
    return data;
  }
  U.paintAtlas = paintAtlasRGBA;

  var TEX_CACHE = {};
  var MAT_CACHE = {};

  function getCoatMaterial(T3, kind) {
    if (MAT_CACHE[kind]) return MAT_CACHE[kind];
    var sz = (!window.__noRealPerf351 && !/[?&]noRealPerf351=1/.test(location.search || '') && (window.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0)) ? Math.min(512, 256) : 512;
    var rgba = paintAtlasRGBA(kind, sz);
    var tex = null;
    try {
      if (typeof WIN.document !== 'undefined' && WIN.document && typeof WIN.document.createElement === 'function') {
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
      tex = new T3.DataTexture(new Uint8Array(rgba.buffer), sz, sz, T3.RGBAFormat);
    }
    // Exact sheep2 texture filtering & mipmap setup
    tex.wrapS = T3.RepeatWrapping;
    tex.wrapT = T3.ClampToEdgeWrapping;
    tex.minFilter = T3.LinearMipmapLinearFilter;
    tex.magFilter = T3.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.flipY = false;
    tex.needsUpdate = true;
    TEX_CACHE[kind] = tex;
    U.texCount++;

    var mat = new T3.MeshLambertMaterial({ map: tex, color: 0xffffff });
    MAT_CACHE[kind] = mat;
    return mat;
  }

  /* =========================================================================
     3. Smooth Indexed Organic Geometry Helpers (Zero Flat Facets!)
     ========================================================================= */
  function createBag() { return { pos: [], uv: [], idx: [] }; }

  function mapUV(reg, u, v) {
    var u0 = reg[0], u1 = reg[1], v0 = reg[2], v1 = reg[3];
    return [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v];
  }

  function rotPt(x, y, z, rx, ry, rz) {
    var x1 = x, y1 = y, z1 = z, c, s, t;
    if (rx) { c = Math.cos(rx); s = Math.sin(rx); t = y1 * c - z1 * s; z1 = y1 * s + z1 * c; y1 = t; }
    if (ry) { c = Math.cos(ry); s = Math.sin(ry); t = x1 * c + z1 * s; z1 = -x1 * s + z1 * c; x1 = t; }
    if (rz) { c = Math.cos(rz); s = Math.sin(rz); t = x1 * c - y1 * s; y1 = x1 * s + y1 * c; x1 = t; }
    return [x1, y1, z1];
  }

  // Smooth multi-ring organic loft along Z (or any spine) with smooth pole caps
  // rings: [[cx, cy, cz, rx, ry], ...]
  function addLoft(bag, rings, segs, reg) {
    var rCount = rings.length;
    if (rCount < 2) return;
    var cols = segs + 1;
    var base = bag.pos.length / 3;
    var uReg = reg || UV.COAT;

    // Front cap pole
    var r0 = rings[0];
    var fuv = mapUV(uReg, 0.5, 0.02);
    bag.pos.push(r0[0], r0[1], r0[2]);
    bag.uv.push(fuv[0], fuv[1]);

    // Intermediate rings
    for (var i = 0; i < rCount; i++) {
      var rg = rings[i];
      var tv = i / (rCount - 1);
      for (var s = 0; s <= segs; s++) {
        var tu = s / segs;
        // Seam at bottom belly (-PI/2), dorsal back at u=0.5 (+PI/2)
        var ang = -Math.PI * 0.5 + tu * Math.PI * 2;
        var px = rg[0] + Math.cos(ang) * rg[3];
        var py = rg[1] + Math.sin(ang) * rg[4];
        var pz = rg[2];
        var uv = mapUV(uReg, tu, tv);
        bag.pos.push(px, py, pz);
        bag.uv.push(uv[0], uv[1]);
      }
    }

    // Back cap pole
    var rN = rings[rCount - 1];
    var buv = mapUV(uReg, 0.5, 0.98);
    var backPole = bag.pos.length / 3;
    bag.pos.push(rN[0], rN[1], rN[2]);
    bag.uv.push(buv[0], buv[1]);

    var ringStart = base + 1;
    // Detect winding from spine Z direction
    var dz = rN[2] - r0[2];
    var flip = dz < 0;

    // Front cap fan
    for (var s0 = 0; s0 < segs; s0++) {
      var a0 = ringStart + s0, b0 = ringStart + s0 + 1;
      if (flip) bag.idx.push(base, a0, b0);
      else bag.idx.push(base, b0, a0);
    }

    // Side quads
    for (var i2 = 0; i2 < rCount - 1; i2++) {
      var rowA = ringStart + i2 * cols;
      var rowB = ringStart + (i2 + 1) * cols;
      for (var s2 = 0; s2 < segs; s2++) {
        var v00 = rowA + s2, v01 = rowA + s2 + 1;
        var v10 = rowB + s2, v11 = rowB + s2 + 1;
        if (flip) {
          bag.idx.push(v00, v10, v11, v00, v11, v01);
        } else {
          bag.idx.push(v00, v11, v10, v00, v01, v11);
        }
      }
    }

    // Back cap fan
    var lastRow = ringStart + (rCount - 1) * cols;
    for (var s3 = 0; s3 < segs; s3++) {
      var a3 = lastRow + s3, b3 = lastRow + s3 + 1;
      if (flip) bag.idx.push(backPole, b3, a3);
      else bag.idx.push(backPole, a3, b3);
    }
  }

  // Smooth indexed ellipsoid
  function addEllipsoid(bag, cx, cy, cz, rx, ry, rz, segW, segH, reg, rotX, rotY, rotZ) {
    var base = bag.pos.length / 3;
    var uReg = reg || UV.COAT;
    var cols = segW + 1;
    for (var j = 0; j <= segH; j++) {
      var tv = j / segH;
      var phi = tv * Math.PI;
      var sp = Math.sin(phi), cp = Math.cos(phi);
      for (var i = 0; i <= segW; i++) {
        var tu = i / segW;
        var theta = -Math.PI * 0.5 + tu * Math.PI * 2;
        var lx = Math.cos(theta) * sp * rx;
        var ly = cp * ry;
        var lz = Math.sin(theta) * sp * rz;
        var p = (rotX || rotY || rotZ) ? rotPt(lx, ly, lz, rotX || 0, rotY || 0, rotZ || 0) : [lx, ly, lz];
        var uv = mapUV(uReg, tu, tv);
        bag.pos.push(cx + p[0], cy + p[1], cz + p[2]);
        bag.uv.push(uv[0], uv[1]);
      }
    }
    for (var j2 = 0; j2 < segH; j2++) {
      for (var i2 = 0; i2 < segW; i2++) {
        var a = base + j2 * cols + i2;
        var b = a + 1;
        var c = a + cols;
        var d = c + 1;
        bag.idx.push(a, c, d, a, d, b);
      }
    }
  }

  // Smooth swept organic tube along arbitrary 3D path pts[[x,y,z],...] with radii[]
  function addSweptTube(bag, pts, radii, segs, reg) {
    var n = pts.length;
    if (n < 2) return;
    var uReg = reg || UV.COAT;
    var cols = segs + 1;
    var base = bag.pos.length / 3;

    // Front pole
    var p0 = pts[0];
    var fuv = mapUV(uReg, 0.5, 0.02);
    bag.pos.push(p0[0], p0[1], p0[2]);
    bag.uv.push(fuv[0], fuv[1]);

    var prevN = null;
    for (var i = 0; i < n; i++) {
      var pt = pts[i];
      var rad = radii[i];
      var prev = pts[i > 0 ? i - 1 : 0];
      var next = pts[i < n - 1 ? i + 1 : n - 1];
      var tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
      var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      var nx, ny, nz;
      if (!prevN) {
        var ax = Math.abs(ty) < 0.85 ? 0 : 1;
        var ay = Math.abs(ty) < 0.85 ? 1 : 0;
        var az = 0;
        // cross(up, T)
        nx = ay * tz - az * ty; ny = az * tx - ax * tz; nz = ax * ty - ay * tx;
      } else {
        // parallel transport
        var dot = prevN[0] * tx + prevN[1] * ty + prevN[2] * tz;
        nx = prevN[0] - dot * tx; ny = prevN[1] - dot * ty; nz = prevN[2] - dot * tz;
      }
      var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      prevN = [nx, ny, nz];

      var bx = ty * nz - tz * ny;
      var by = tz * nx - tx * nz;
      var bz = tx * ny - ty * nx;

      var tv = i / (n - 1);
      for (var s = 0; s <= segs; s++) {
        var tu = s / segs;
        var ang = tu * Math.PI * 2;
        var ca = Math.cos(ang) * rad, sa = Math.sin(ang) * rad;
        var uv = mapUV(uReg, tu, tv);
        bag.pos.push(pt[0] + nx * ca + bx * sa, pt[1] + ny * ca + by * sa, pt[2] + nz * ca + bz * sa);
        bag.uv.push(uv[0], uv[1]);
      }
    }

    var pN = pts[n - 1];
    var buv = mapUV(uReg, 0.5, 0.98);
    var backPole = bag.pos.length / 3;
    bag.pos.push(pN[0], pN[1], pN[2]);
    bag.uv.push(buv[0], buv[1]);

    var start = base + 1;
    for (var s0 = 0; s0 < segs; s0++) bag.idx.push(base, start + s0 + 1, start + s0);
    for (var i2 = 0; i2 < n - 1; i2++) {
      var rA = start + i2 * cols, rB = start + (i2 + 1) * cols;
      for (var s2 = 0; s2 < segs; s2++) {
        bag.idx.push(rA + s2, rA + s2 + 1, rB + s2 + 1, rA + s2, rB + s2 + 1, rB + s2);
      }
    }
    var last = start + (n - 1) * cols;
    for (var s3 = 0; s3 < segs; s3++) bag.idx.push(backPole, last + s3, last + s3 + 1);
  }

  // Smooth cambered airfoil wing loft along X (side = -1 for wingL, +1 for wingR)
  function addWingLoft(bag, side, span, rootChord, tipChord, thickness, sweepBack, dihedral, reg) {
    var spanSteps = 6;
    var profSegs = 10;
    var cols = profSegs + 1;
    var base = bag.pos.length / 3;
    var uReg = reg || UV.COAT;

    for (var i = 0; i <= spanSteps; i++) {
      var t = i / spanSteps;
      var x = side * t * span;
      var chord = rootChord * (1 - t) + tipChord * t;
      var thick = thickness * (1 - t * 0.78);
      var zCenter = sweepBack * Math.pow(t, 1.35);
      var yCenter = dihedral * Math.sin(t * Math.PI * 0.85);

      for (var s = 0; s <= profSegs; s++) {
        var tu = s / profSegs;
        var ang = tu * Math.PI * 2;
        // Airfoil cross-section: rounded leading edge (-Z), smoothly tapered trailing edge (+Z)
        var cz = -Math.cos(ang) * chord * 0.5;
        var camber = Math.sin(ang) > 0 ? thick * 0.72 : thick * 0.34;
        var cy = Math.sin(ang) * camber + Math.max(0, Math.cos(ang * 0.5)) * thick * 0.16;
        var uv = mapUV(uReg, tu, t);
        bag.pos.push(x, yCenter + cy, zCenter + cz);
        bag.uv.push(uv[0], uv[1]);
      }
    }

    for (var i2 = 0; i2 < spanSteps; i2++) {
      var rA = base + i2 * cols, rB = base + (i2 + 1) * cols;
      for (var s2 = 0; s2 < profSegs; s2++) {
        if (side > 0) {
          bag.idx.push(rA + s2, rB + s2, rB + s2 + 1, rA + s2, rB + s2 + 1, rA + s2 + 1);
        } else {
          bag.idx.push(rA + s2, rB + s2 + 1, rB + s2, rA + s2, rA + s2 + 1, rB + s2 + 1);
        }
      }
    }
  }

  function addEyePair(bag, x, y, z, r) {
    addEllipsoid(bag, -x, y, z, r, r, r * 0.85, 8, 6, UV.EYE);
    addEllipsoid(bag,  x, y, z, r, r, r * 0.85, 8, 6, UV.EYE);
  }

  // Sculpted multi-ring tapered lathe leg (surface of revolution like THREE.LatheGeometry),
  // hip pivot at y=0, sole at y=-height. Broad muscular upper shoulder/thigh -> subtly
  // articulated knee/hock -> slim cannon -> flared paw / cloven hoof. side: +1 front, -1 hind.
  // fwd: direction of the mob's forward axis (+1 core mobs face +Z, -1 wildlife face -Z).
  function addOrganicLeg(bag, height, rTop, rMid, rBot, hoofH, footZ, isPaw, side, fwd) {
    var h = height;
    var sd = side === -1 ? -1 : 1;
    var fw = fwd === -1 ? -1 : 1;
    // [t (0 hip -> 1 sole), radius factor (x rTop), z offset factor (x rTop), x flatten]
    var kneeZ = sd > 0 ? 0.16 : -0.30;   // front knee bows forward, hind hock angles back
    var prof = [
      [0.00, 1.30, 0.00],
      [0.10, 1.26, sd > 0 ? 0.02 : -0.04],
      [0.24, 1.10, sd > 0 ? 0.06 : -0.14],
      [0.38, 0.90, sd > 0 ? 0.08 : -0.22],
      [0.50, 0.80 + kneeZ * 0.0, kneeZ],
      [0.60, 0.66, kneeZ * 0.55],
      [0.74, 0.56, 0.02],
      [0.86, 0.52, 0.00],
      [0.93, 0.56, 0.03]
    ];
    var segs = 12;
    var top = h * 0.20;                  // root extends up inside the torso/haunch
    var footTopY = -h + hoofH * 0.35;    // cannon runs down into the foot (no gap)
    var rings = [];
    for (var i = 0; i < prof.length; i++) {
      var t = prof[i][0];
      var y = top + (footTopY - top) * t;
      rings.push([y, Math.max(prof[i][1] * rTop, rBot * 0.9), fw * prof[i][2] * rTop]);
    }
    var cols = segs + 1;
    var base = bag.pos.length / 3;
    // top cap pole (inside the body)
    var tuv = mapUV(UV.COAT, 0.5, 0.02);
    bag.pos.push(0, top + rTop * 0.25, 0);
    bag.uv.push(tuv[0], tuv[1]);
    for (var ri = 0; ri < rings.length; ri++) {
      var tv = ri / (rings.length - 1);
      for (var sgi = 0; sgi <= segs; sgi++) {
        var tu = sgi / segs;
        var ang = tu * Math.PI * 2;
        var rr = rings[ri][1];
        // slightly oval cross-section (deeper front-to-back than wide)
        var x = Math.cos(ang) * rr * 0.92;
        var z = rings[ri][2] + Math.sin(ang) * rr * 1.08;
        var uv = mapUV(UV.COAT, tu, tv * 0.9);
        bag.pos.push(x, rings[ri][0], z);
        bag.uv.push(uv[0], uv[1]);
      }
    }
    var start = base + 1;
    // rings go downward: outward normals
    for (var s0 = 0; s0 < segs; s0++) bag.idx.push(base, start + s0 + 1, start + s0);
    for (var r2 = 0; r2 < rings.length - 1; r2++) {
      var rA = start + r2 * cols, rB = start + (r2 + 1) * cols;
      for (var s2 = 0; s2 < segs; s2++) bag.idx.push(rA + s2, rA + s2 + 1, rB + s2 + 1, rA + s2, rB + s2 + 1, rB + s2);
    }
    // Foot: flared paw (carnivores/bears) or cloven hoof (ungulates), centred under the
    // cannon and overlapping it so the leg is one continuous sculpt (zero gaps).
    var footBack = rings[rings.length - 1][2];
    var fz = footBack + fw * Math.abs(footZ || 0.03) * 0.5;
    if (isPaw) {
      var pr = Math.max(rBot * 1.35, rTop * 0.72);
      addEllipsoid(bag, 0, -h + hoofH * 0.62, fz + fw * pr * 0.18, pr, hoofH * 0.66, pr * 1.25, 10, 6, UV.HOOF);
      // toe bumps on the front of the paw
      for (var tb = -1; tb <= 1; tb++) {
        addEllipsoid(bag, tb * pr * 0.52, -h + hoofH * 0.40, fz + fw * pr * 1.05, pr * 0.32, hoofH * 0.38, pr * 0.32, 6, 4, UV.HOOF);
      }
    } else {
      var hr = Math.max(rBot * 1.15, rTop * 0.58);
      // two cloven hoof halves with a narrow central split
      for (var cs = -1; cs <= 1; cs += 2) {
        addEllipsoid(bag, cs * hr * 0.46, -h + hoofH * 0.62, fz + fw * hr * 0.15, hr * 0.48, hoofH * 0.66, hr * 1.0, 8, 5, UV.HOOF);
      }
    }
  }

  function finishBag(T3, bag) {
    var geo = new T3.BufferGeometry();
    geo.setAttribute('position', new T3.Float32BufferAttribute(bag.pos, 3));
    geo.setAttribute('uv', new T3.Float32BufferAttribute(bag.uv, 2));
    geo.setIndex(bag.idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  function makePart(T3, parent, name, x, y, z) {
    var grp = new T3.Group();
    grp.name = name;
    grp.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(grp);
    return grp;
  }

  function attachBag(T3, part, bag, mat) {
    if (!bag || !bag.pos.length) return null;
    var geo = finishBag(T3, bag);
    var m = new T3.Mesh(geo, mat);
    m.name = 'hdmatch_mesh';
    m.userData.__hdMatch345 = 1;
    m.castShadow = false;
    part.add(m);
    return m;
  }

  /* =========================================================================
     4. All 15 Scottish Wildlife Builders (Smooth Rounded HD-Sheep Style)
        All face -Z, feet touch y=0, every @Animations pivot preserved!
     ========================================================================= */
  var WILD_CACHE = {};

  function buildWildlifeBlueprint(T3, kind) {
    if (WILD_CACHE[kind]) return WILD_CACHE[kind];
    var parts = {};
    var add = function (k) { parts[k] = createBag(); return parts[k]; };
    var B, H, T, L, A, W, Tr, Tm;

    if (kind === 'woolly_mammoth') {
      B = add('body');
      addLoft(B, [
        [0, 0.34, -0.96, 0.42, 0.42],
        [0, 0.56, -0.52, 0.68, 0.72],
        [0, 0.46, -0.05, 0.76, 0.78],
        [0, 0.24,  0.46, 0.70, 0.68],
        [0, 0.08,  0.88, 0.48, 0.46],
        [0, 0.02,  1.06, 0.16, 0.16]
      ], 14, UV.COAT);
      // Shaggy shoulder dome & warm lower coat skirt
      addEllipsoid(B, 0, 0.68, -0.44, 0.56, 0.40, 0.52, 12, 8, UV.ACCENT);
      addEllipsoid(B, 0, -0.34, 0.04, 0.68, 0.24, 0.88, 12, 8, UV.ACCENT);

      H = add('head');
      addEllipsoid(H, 0, 0.08, -0.22, 0.44, 0.46, 0.44, 12, 10, UV.COAT);
      addEllipsoid(H, 0, 0.46, -0.18, 0.34, 0.28, 0.32, 10, 8, UV.ACCENT); // iconic domed crown
      addEyePair(H, 0.34, 0.10, -0.44, 0.055);
      // Rounded ears seated flush
      addEllipsoid(H, -0.42, 0.06, -0.02, 0.09, 0.24, 0.19, 8, 6, UV.ACCENT, 0, 0.2, 0.1);
      addEllipsoid(H,  0.42, 0.06, -0.02, 0.09, 0.24, 0.19, 8, 6, UV.ACCENT, 0, -0.2, -0.1);
      // Smooth curved ivory tusks
      for (var ts = -1; ts <= 1; ts += 2) {
        addSweptTube(H, [
          [ts * 0.22, -0.18, -0.44],
          [ts * 0.36, -0.38, -0.84],
          [ts * 0.48, -0.26, -1.24],
          [ts * 0.36,  0.14, -1.42],
          [ts * 0.22,  0.34, -1.36]
        ], [0.072, 0.060, 0.046, 0.028, 0.010], 10, UV.HORN);
      }

      Tr = add('trunk');
      addSweptTube(Tr, [[0, 0.04, 0.04], [0, -0.24, -0.05], [0, -0.54, -0.11]], [0.16, 0.135, 0.115], 10, UV.COAT);
      Tm = add('trunkMid');
      addSweptTube(Tm, [[0, 0.04, 0.02], [0, -0.24, -0.05], [0, -0.48, 0.03], [0, -0.56, 0.12]], [0.115, 0.092, 0.068, 0.045], 10, UV.ACCENT);

      for (var ml = 0; ml < 4; ml++) {
        var mk = ['legFL', 'legFR', 'legBL', 'legBR'][ml];
        L = add(mk);
        addOrganicLeg(L, ml < 2 ? 1.05 : 0.96, 0.22, 0.18, 0.17, 0.14, -0.04, false, (ml < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addSweptTube(T, [[0, 0, -0.04], [0, -0.22, 0.06], [0, -0.46, 0.10]], [0.06, 0.045, 0.028], 8, UV.COAT);
      addEllipsoid(T, 0, -0.52, 0.11, 0.065, 0.11, 0.065, 8, 6, UV.ACCENT);

    } else if (kind === 'woolly_rhino') {
      B = add('body');
      addLoft(B, [
        [0, 0.08, -0.84, 0.38, 0.36],
        [0, 0.24, -0.46, 0.56, 0.54],
        [0, 0.14,  0.04, 0.58, 0.52],
        [0, 0.08,  0.52, 0.52, 0.46],
        [0, 0.02,  0.84, 0.28, 0.28]
      ], 14, UV.COAT);
      addEllipsoid(B, 0, 0.42, -0.44, 0.44, 0.26, 0.38, 10, 8, UV.ACCENT); // muscular shoulder hump

      H = add('head');
      addLoft(H, [
        [0,  0.06,  0.10, 0.28, 0.28],
        [0, -0.02, -0.24, 0.26, 0.26],
        [0, -0.10, -0.58, 0.19, 0.18],
        [0, -0.12, -0.76, 0.14, 0.13]
      ], 12, UV.COAT);
      addEllipsoid(H, 0, -0.12, -0.76, 0.13, 0.11, 0.08, 8, 6, UV.NOSE);
      addEyePair(H, 0.22, 0.04, -0.24, 0.038);
      addEllipsoid(H, -0.20, 0.26, 0.02, 0.055, 0.11, 0.06, 8, 6, UV.ACCENT, 0, 0, 0.25);
      addEllipsoid(H,  0.20, 0.26, 0.02, 0.055, 0.11, 0.06, 8, 6, UV.ACCENT, 0, 0, -0.25);
      // Iconic sweeping anterior horn + smaller posterior horn
      addSweptTube(H, [[0, -0.02, -0.60], [0, 0.22, -0.76], [0, 0.50, -0.82], [0, 0.72, -0.76]], [0.085, 0.068, 0.042, 0.014], 10, UV.HORN);
      addSweptTube(H, [[0, 0.08, -0.34], [0, 0.26, -0.38], [0, 0.38, -0.36]], [0.062, 0.042, 0.014], 8, UV.HORN);

      for (var rl = 0; rl < 4; rl++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][rl]);
        addOrganicLeg(L, 0.72, 0.16, 0.13, 0.12, 0.10, -0.03, false, (rl < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addSweptTube(T, [[0, 0, -0.04], [0, -0.18, 0.06], [0, -0.34, 0.09]], [0.045, 0.032, 0.022], 8, UV.COAT);
      addEllipsoid(T, 0, -0.38, 0.10, 0.05, 0.08, 0.05, 8, 6, UV.ACCENT);

    } else if (kind === 'brown_bear') {
      B = add('body');
      addLoft(B, [
        [0, 0.12, -0.68, 0.34, 0.34],
        [0, 0.22, -0.36, 0.46, 0.46],
        [0, 0.14,  0.08, 0.50, 0.46],
        [0, 0.10,  0.48, 0.46, 0.42],
        [0, 0.06,  0.74, 0.28, 0.28]
      ], 14, UV.COAT);
      addEllipsoid(B, 0, 0.34, -0.36, 0.36, 0.20, 0.30, 10, 8, UV.COAT); // bear shoulder hump

      H = add('head');
      addEllipsoid(H, 0, 0.06, -0.14, 0.27, 0.25, 0.27, 12, 8, UV.COAT);
      addLoft(H, [
        [0, -0.02, -0.26, 0.14, 0.13],
        [0, -0.05, -0.44, 0.11, 0.10],
        [0, -0.06, -0.52, 0.08, 0.07]
      ], 10, UV.ACCENT);
      addEllipsoid(H, 0, -0.04, -0.53, 0.062, 0.048, 0.042, 8, 6, UV.NOSE);
      addEyePair(H, 0.15, 0.10, -0.34, 0.032);
      addEllipsoid(H, -0.21, 0.25, -0.08, 0.075, 0.078, 0.052, 8, 6, UV.COAT);
      addEllipsoid(H,  0.21, 0.25, -0.08, 0.075, 0.078, 0.052, 8, 6, UV.COAT);

      for (var bl = 0; bl < 4; bl++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][bl]);
        addOrganicLeg(L, 0.64, 0.15, 0.12, 0.11, 0.10, -0.06, true, (bl < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addEllipsoid(T, 0, -0.02, 0.04, 0.075, 0.07, 0.085, 8, 6, UV.COAT);

    } else if (kind === 'wild_boar') {
      B = add('body');
      addLoft(B, [
        [0, 0.08, -0.46, 0.24, 0.25],
        [0, 0.14, -0.18, 0.30, 0.31],
        [0, 0.08,  0.16, 0.28, 0.27],
        [0, 0.04,  0.46, 0.20, 0.20]
      ], 14, UV.COAT);
      // Soft rounded dorsal crest seated flush along spine (zero floating spikes!)
      addLoft(B, [
        [0, 0.32, -0.36, 0.06, 0.08],
        [0, 0.38, -0.12, 0.07, 0.09],
        [0, 0.30,  0.18, 0.05, 0.07]
      ], 8, UV.COAT);

      H = add('head');
      addLoft(H, [
        [0,  0.06,  0.04, 0.20, 0.19],
        [0,  0.00, -0.18, 0.15, 0.14],
        [0, -0.06, -0.38, 0.10, 0.09],
        [0, -0.08, -0.48, 0.085, 0.08]
      ], 12, UV.COAT);
      addEllipsoid(H, 0, -0.08, -0.49, 0.082, 0.068, 0.042, 8, 6, UV.NOSE); // snout disc
      addEyePair(H, 0.14, 0.06, -0.18, 0.026);
      addEllipsoid(H, -0.15, 0.20, -0.02, 0.048, 0.095, 0.065, 8, 6, UV.COAT, 0.2, 0, 0.35);
      addEllipsoid(H,  0.15, 0.20, -0.02, 0.048, 0.095, 0.065, 8, 6, UV.COAT, 0.2, 0, -0.35);
      // Curved tusks seated cleanly into jaw
      for (var bt = -1; bt <= 1; bt += 2) {
        addSweptTube(H, [[bt * 0.07, -0.10, -0.32], [bt * 0.13, -0.06, -0.38], [bt * 0.15, 0.04, -0.39]], [0.024, 0.018, 0.007], 8, UV.HORN);
      }

      for (var wl = 0; wl < 4; wl++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][wl]);
        addOrganicLeg(L, 0.44, 0.085, 0.065, 0.055, 0.065, -0.02, false, (wl < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addSweptTube(T, [[0, 0, -0.02], [0, -0.06, 0.09], [0, -0.14, 0.12]], [0.025, 0.018, 0.014], 8, UV.COAT);
      addEllipsoid(T, 0, -0.16, 0.13, 0.032, 0.042, 0.032, 8, 6, UV.ACCENT);

    } else if (kind === 'eurasian_lynx') {
      B = add('body');
      addLoft(B, [
        [0, 0.06, -0.44, 0.16, 0.17],
        [0, 0.08, -0.18, 0.19, 0.20],
        [0, 0.04,  0.14, 0.18, 0.19],
        [0, 0.08,  0.46, 0.17, 0.19],
        [0, 0.06,  0.56, 0.09, 0.10]
      ], 14, UV.COAT);

      H = add('head');
      addEllipsoid(H, 0, 0.02, -0.10, 0.15, 0.14, 0.15, 12, 8, UV.COAT);
      addEllipsoid(H, 0, -0.04, -0.22, 0.09, 0.075, 0.09, 10, 6, UV.ACCENT); // muzzle & cheeks
      addEllipsoid(H, -0.11, -0.04, -0.11, 0.08, 0.09, 0.08, 8, 6, UV.ACCENT); // lynx cheek ruff
      addEllipsoid(H,  0.11, -0.04, -0.11, 0.08, 0.09, 0.08, 8, 6, UV.ACCENT);
      addEllipsoid(H, 0, -0.02, -0.29, 0.032, 0.024, 0.022, 8, 6, UV.NOSE);
      addEyePair(H, 0.085, 0.05, -0.22, 0.026);
      // Pointed tufted lynx ears
      for (var le = -1; le <= 1; le += 2) {
        addSweptTube(H, [[le * 0.09, 0.10, -0.06], [le * 0.11, 0.22, -0.06], [le * 0.12, 0.30, -0.05]], [0.052, 0.030, 0.008], 8, UV.COAT);
      }

      for (var ll = 0; ll < 4; ll++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][ll]);
        addOrganicLeg(L, ll < 2 ? 0.56 : 0.60, 0.078, 0.060, 0.054, 0.070, -0.04, true, (ll < 2 ? 1 : -1), -1);
      }
      T = add('tail'); // Iconic short bobbed lynx tail
      addSweptTube(T, [[0, 0, -0.02], [0, -0.05, 0.10], [0, -0.07, 0.18]], [0.045, 0.042, 0.032], 8, UV.COAT);

    } else if (kind === 'scottish_wildcat') {
      B = add('body');
      addLoft(B, [
        [0, 0.04, -0.34, 0.13, 0.13],
        [0, 0.06, -0.10, 0.15, 0.15],
        [0, 0.04,  0.18, 0.15, 0.15],
        [0, 0.04,  0.38, 0.10, 0.10]
      ], 12, UV.COAT);

      H = add('head');
      addEllipsoid(H, 0, 0.02, -0.08, 0.12, 0.11, 0.12, 10, 8, UV.COAT);
      addEllipsoid(H, 0, -0.03, -0.17, 0.072, 0.058, 0.068, 8, 6, UV.ACCENT);
      addEllipsoid(H, 0, -0.015, -0.23, 0.026, 0.020, 0.018, 8, 6, UV.NOSE);
      addEyePair(H, 0.068, 0.04, -0.17, 0.024);
      for (var we = -1; we <= 1; we += 2) {
        addSweptTube(H, [[we * 0.075, 0.08, -0.05], [we * 0.095, 0.17, -0.05], [we * 0.10, 0.21, -0.04]], [0.042, 0.024, 0.008], 8, UV.COAT);
      }

      for (var cl = 0; cl < 4; cl++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][cl]);
        addOrganicLeg(L, 0.38, 0.058, 0.046, 0.042, 0.052, -0.03, true, (cl < 2 ? 1 : -1), -1);
      }
      T = add('tail'); // Thick ringed Highland wildcat tail
      addSweptTube(T, [[0, 0, -0.02], [0, 0.02, 0.14], [0, 0.08, 0.28], [0, 0.12, 0.38]], [0.044, 0.046, 0.044, 0.036], 8, UV.COAT);

    } else if (kind === 'red_deer') {
      B = add('body');
      addLoft(B, [
        [0, 0.14, -0.58, 0.22, 0.24],
        [0, 0.10, -0.22, 0.28, 0.30],
        [0, 0.08,  0.18, 0.27, 0.28],
        [0, 0.08,  0.54, 0.24, 0.25],
        [0, 0.06,  0.66, 0.12, 0.13]
      ], 14, UV.COAT);
      // Graceful curved neck up to head pivot (0, 0.64, -0.74)
      addSweptTube(B, [[0, 0.14, -0.50], [0, 0.38, -0.62], [0, 0.62, -0.72]], [0.18, 0.14, 0.115], 12, UV.COAT);

      H = add('head');
      addLoft(H, [
        [0,  0.04,  0.08, 0.12, 0.13],
        [0,  0.02, -0.10, 0.11, 0.11],
        [0, -0.04, -0.30, 0.075, 0.075],
        [0, -0.06, -0.38, 0.055, 0.055]
      ], 10, UV.COAT);
      addEllipsoid(H, 0, -0.05, -0.39, 0.048, 0.038, 0.032, 8, 6, UV.NOSE);
      addEyePair(H, 0.095, 0.05, -0.12, 0.024);
      addEllipsoid(H, -0.13, 0.12, 0.04, 0.042, 0.11, 0.06, 8, 6, UV.ACCENT, -0.25, 0, 0.65);
      addEllipsoid(H,  0.13, 0.12, 0.04, 0.042, 0.11, 0.06, 8, 6, UV.ACCENT, -0.25, 0, -0.65);

      for (var da = 0; da < 2; da++) {
        var sgn = da === 0 ? -1 : 1;
        A = add(da === 0 ? 'antlerL' : 'antlerR');
        // Sweeping curved Scottish stag antlers
        addSweptTube(A, [[0, 0, 0], [sgn * 0.10, 0.18, 0.04], [sgn * 0.22, 0.36, 0.10], [sgn * 0.26, 0.54, 0.12]], [0.024, 0.020, 0.015, 0.008], 8, UV.HORN);
        addSweptTube(A, [[sgn * 0.08, 0.14, 0.03], [sgn * 0.10, 0.22, -0.12]], [0.015, 0.006], 6, UV.HORN);
        addSweptTube(A, [[sgn * 0.18, 0.30, 0.08], [sgn * 0.28, 0.42, -0.04]], [0.014, 0.006], 6, UV.HORN);
      }

      for (var dl = 0; dl < 4; dl++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][dl]);
        addOrganicLeg(L, 0.86, 0.088, 0.056, 0.042, 0.070, -0.02, false, (dl < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addEllipsoid(T, 0, -0.03, 0.05, 0.055, 0.085, 0.055, 8, 6, UV.ACCENT);

    } else if (kind === 'aurochs') {
      B = add('body');
      addLoft(B, [
        [0, 0.14, -0.82, 0.36, 0.38],
        [0, 0.24, -0.44, 0.46, 0.48],
        [0, 0.14,  0.04, 0.44, 0.44],
        [0, 0.10,  0.52, 0.40, 0.40],
        [0, 0.06,  0.82, 0.24, 0.24]
      ], 14, UV.COAT);
      addEllipsoid(B, 0, 0.34, -0.46, 0.34, 0.20, 0.34, 10, 8, UV.COAT); // shoulder ridge

      H = add('head');
      addLoft(H, [
        [0,  0.08,  0.08, 0.22, 0.22],
        [0,  0.00, -0.18, 0.19, 0.19],
        [0, -0.08, -0.42, 0.14, 0.13],
        [0, -0.10, -0.52, 0.12, 0.11]
      ], 12, UV.COAT);
      addEllipsoid(H, 0, -0.10, -0.53, 0.11, 0.08, 0.05, 8, 6, UV.NOSE);
      addEyePair(H, 0.17, 0.04, -0.20, 0.030);
      addEllipsoid(H, -0.20, 0.10, 0.02, 0.045, 0.08, 0.06, 8, 6, UV.COAT, 0, 0, 0.7);
      addEllipsoid(H,  0.20, 0.10, 0.02, 0.045, 0.08, 0.06, 8, 6, UV.COAT, 0, 0, -0.7);
      // Forward-sweeping lyre aurochs horns
      for (var ah = -1; ah <= 1; ah += 2) {
        addSweptTube(H, [
          [ah * 0.14, 0.16, -0.02],
          [ah * 0.34, 0.18, -0.16],
          [ah * 0.44, 0.28, -0.40],
          [ah * 0.38, 0.44, -0.54]
        ], [0.056, 0.046, 0.032, 0.010], 10, UV.HORN);
      }

      for (var al = 0; al < 4; al++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][al]);
        addOrganicLeg(L, 0.84, 0.13, 0.095, 0.075, 0.09, -0.03, false, (al < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addSweptTube(T, [[0, 0, -0.03], [0, -0.28, 0.06], [0, -0.56, 0.09]], [0.036, 0.026, 0.018], 8, UV.COAT);
      addEllipsoid(T, 0, -0.62, 0.10, 0.05, 0.09, 0.05, 8, 6, UV.ACCENT);

    } else if (kind === 'giant_irish_elk') {
      B = add('body');
      addLoft(B, [
        [0, 0.20, -0.72, 0.30, 0.32],
        [0, 0.22, -0.28, 0.36, 0.38],
        [0, 0.14,  0.22, 0.34, 0.35],
        [0, 0.10,  0.66, 0.28, 0.29],
        [0, 0.08,  0.80, 0.14, 0.15]
      ], 14, UV.COAT);
      addSweptTube(B, [[0, 0.22, -0.60], [0, 0.54, -0.74], [0, 0.84, -0.84]], [0.22, 0.17, 0.14], 12, UV.COAT);

      H = add('head');
      addLoft(H, [
        [0,  0.06,  0.10, 0.15, 0.16],
        [0,  0.02, -0.14, 0.13, 0.13],
        [0, -0.05, -0.38, 0.095, 0.09],
        [0, -0.07, -0.48, 0.075, 0.07]
      ], 10, UV.COAT);
      addEllipsoid(H, 0, -0.06, -0.49, 0.062, 0.048, 0.038, 8, 6, UV.NOSE);
      addEyePair(H, 0.115, 0.06, -0.15, 0.028);
      addEllipsoid(H, -0.15, 0.14, 0.05, 0.048, 0.13, 0.065, 8, 6, UV.ACCENT, -0.25, 0, 0.65);
      addEllipsoid(H,  0.15, 0.14, 0.05, 0.048, 0.13, 0.065, 8, 6, UV.ACCENT, -0.25, 0, -0.65);

      // Swept-back, upward-curving palmate Megaloceros antlers (never flat horizontal sticks!)
      for (var ea = 0; ea < 2; ea++) {
        var esg = ea === 0 ? -1 : 1;
        A = add(ea === 0 ? 'antlerL' : 'antlerR');
        addSweptTube(A, [
          [0, 0, 0],
          [esg * 0.24, 0.18, 0.08],
          [esg * 0.56, 0.42, 0.22],
          [esg * 0.88, 0.66, 0.34],
          [esg * 1.08, 0.82, 0.40]
        ], [0.036, 0.034, 0.052, 0.048, 0.018], 8, UV.HORN);
        // Sculpted curved palmate blade + upward tines
        addEllipsoid(A, esg * 0.68, 0.52, 0.26, 0.32, 0.10, 0.14, 8, 6, UV.HORN, 0.32, esg * -0.35, esg * 0.52);
        addSweptTube(A, [[esg * 0.38, 0.28, 0.14], [esg * 0.44, 0.52, 0.06]], [0.022, 0.008], 6, UV.HORN);
        addSweptTube(A, [[esg * 0.66, 0.50, 0.24], [esg * 0.74, 0.78, 0.18]], [0.022, 0.008], 6, UV.HORN);
        addSweptTube(A, [[esg * 0.90, 0.68, 0.34], [esg * 1.02, 0.96, 0.30]], [0.020, 0.007], 6, UV.HORN);
      }

      for (var el = 0; el < 4; el++) {
        L = add(['legFL', 'legFR', 'legBL', 'legBR'][el]);
        addOrganicLeg(L, 1.08, 0.105, 0.068, 0.052, 0.085, -0.02, false, (el < 2 ? 1 : -1), -1);
      }
      T = add('tail');
      addEllipsoid(T, 0, -0.04, 0.06, 0.065, 0.095, 0.065, 8, 6, UV.ACCENT);

    } else if (kind === 'golden_eagle') {
      B = add('body');
      addLoft(B, [
        [0,  0.04, -0.30, 0.12, 0.12],
        [0,  0.02, -0.08, 0.17, 0.16],
        [0,  0.00,  0.16, 0.14, 0.12],
        [0,  0.00,  0.34, 0.06, 0.05]
      ], 12, UV.COAT);
      // Tucked talons under body
      addEllipsoid(B, -0.06, -0.14, 0.06, 0.032, 0.042, 0.052, 6, 5, UV.HOOF);
      addEllipsoid(B,  0.06, -0.14, 0.06, 0.032, 0.042, 0.052, 6, 5, UV.HOOF);

      H = add('head');
      addEllipsoid(H, 0, 0.02, -0.04, 0.10, 0.095, 0.11, 10, 8, UV.ACCENT); // golden nape
      addSweptTube(H, [[0, 0.01, -0.12], [0, -0.01, -0.21], [0, -0.05, -0.25]], [0.042, 0.026, 0.008], 8, UV.NOSE); // hooked raptor beak
      addEyePair(H, 0.072, 0.03, -0.10, 0.020);

      W = add('wingL'); addWingLoft(W, -1, 0.96, 0.36, 0.14, 0.052, 0.18, 0.08, UV.COAT);
      W = add('wingR'); addWingLoft(W,  1, 0.96, 0.36, 0.14, 0.052, 0.18, 0.08, UV.COAT);

      T = add('tail');
      addLoft(T, [[0, 0, -0.02, 0.08, 0.025], [0, 0, 0.18, 0.16, 0.020], [0, 0, 0.34, 0.22, 0.014]], 10, UV.COAT);

    } else if (kind === 'pigeon' || kind === 'robin' || kind === 'crow' || kind === 'seagull') {
      var isRobin = kind === 'robin', isGull = kind === 'seagull', isCrow = kind === 'crow';
      var bS = isRobin ? 0.68 : (isGull ? 1.24 : (isCrow ? 1.06 : 0.96));
      B = add('body');
      addLoft(B, [
        [0,  0.03 * bS, -0.15 * bS, 0.075 * bS, 0.080 * bS],
        [0,  0.01 * bS, -0.02 * bS, 0.095 * bS, 0.095 * bS],
        [0,  0.00 * bS,  0.12 * bS, 0.072 * bS, 0.068 * bS],
        [0,  0.00 * bS,  0.20 * bS, 0.032 * bS, 0.028 * bS]
      ], 12, UV.COAT);
      // Warm breast / iridescent neck accent
      addEllipsoid(B, 0, -0.02 * bS, -0.06 * bS, 0.086 * bS, 0.078 * bS, 0.10 * bS, 10, 8, UV.ACCENT);

      H = add('head');
      addEllipsoid(H, 0, 0.02 * bS, -0.03 * bS, 0.062 * bS, 0.060 * bS, 0.066 * bS, 10, 8, isGull ? UV.ACCENT : UV.COAT);
      addSweptTube(H, [[0, 0.01 * bS, -0.08 * bS], [0, 0.0 * bS, -(isGull ? 0.17 : (isCrow ? 0.15 : 0.13)) * bS]], [0.024 * bS, 0.006 * bS], 8, UV.NOSE);
      addEyePair(H, 0.046 * bS, 0.03 * bS, -0.06 * bS, 0.013 * bS);

      var span = isRobin ? 0.24 : (isGull ? 0.56 : (isCrow ? 0.44 : 0.36));
      var chord = isRobin ? 0.12 : (isGull ? 0.17 : 0.18);
      W = add('wingL'); addWingLoft(W, -1, span, chord, chord * 0.35, 0.026 * bS, span * 0.22, 0.04, UV.COAT);
      W = add('wingR'); addWingLoft(W,  1, span, chord, chord * 0.35, 0.026 * bS, span * 0.22, 0.04, UV.COAT);

      T = add('tail');
      addLoft(T, [[0, 0, -0.01, 0.04 * bS, 0.016 * bS], [0, 0, 0.14 * bS, 0.085 * bS, 0.012 * bS], [0, 0, 0.20 * bS, 0.095 * bS, 0.008 * bS]], 8, UV.COAT);

    } else if (kind === 'cave_bat') {
      B = add('body');
      addEllipsoid(B, 0, 0, 0, 0.072, 0.068, 0.115, 10, 8, UV.COAT);

      H = add('head');
      addEllipsoid(H, 0, 0.01, -0.03, 0.056, 0.052, 0.058, 10, 8, UV.COAT);
      addEllipsoid(H, 0, -0.005, -0.08, 0.024, 0.020, 0.022, 6, 5, UV.NOSE);
      addEyePair(H, 0.036, 0.02, -0.065, 0.012);
      for (var be = -1; be <= 1; be += 2) {
        addSweptTube(H, [[be * 0.036, 0.035, -0.02], [be * 0.052, 0.095, -0.025], [be * 0.056, 0.125, -0.02]], [0.022, 0.014, 0.005], 6, UV.ACCENT);
      }

      W = add('wingL'); addWingLoft(W, -1, 0.36, 0.17, 0.07, 0.018, 0.06, 0.04, UV.ACCENT);
      W = add('wingR'); addWingLoft(W,  1, 0.36, 0.17, 0.07, 0.018, 0.06, 0.04, UV.ACCENT);

      T = add('tail');
      addLoft(T, [[0, 0, -0.01, 0.05, 0.012], [0, 0, 0.09, 0.02, 0.008]], 8, UV.ACCENT);
    }

    var geos = {};
    for (var pk in parts) geos[pk] = finishBag(T3, parts[pk]);
    WILD_CACHE[kind] = geos;
    return geos;
  }

  // Exact pivot layouts matching glx-scottish-wildlife-335 & glx-wildlife-4k-338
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
    var g = new T3.Group();
    g.name = 'wildlife_' + kind;
    g.userData.__hdMatch345 = 1;
    g.userData.__wildlife4K = 1;
    g.userData.__wildlife335 = 1;
    g.userData.kind = kind;
    g.userData.zone = lay.zone;

    var parts = {};
    var draws = 0;
    function mk(parent, nm, pos, gKey) {
      var p = makePart(T3, parent, nm, pos[0], pos[1], pos[2]);
      if (geos[gKey]) {
        var mesh = new T3.Mesh(geos[gKey], mat);
        mesh.name = 'hdmatch_' + gKey;
        mesh.userData.__hdMatch345 = 1;
        mesh.castShadow = false;
        p.add(mesh);
        draws++;
      }
      parts[nm] = p;
      return p;
    }

    var body = mk(g, 'body', lay.body, 'body');
    var head = mk(body, 'head', lay.head, 'head');
    if (lay.trunk) {
      var trunk = mk(head, 'trunk', lay.trunk, 'trunk');
      if (lay.trunkMid) mk(trunk, 'trunkMid', lay.trunkMid, 'trunkMid');
    }
    if (lay.antlerL) mk(head, 'antlerL', lay.antlerL, 'antlerL');
    if (lay.antlerR) mk(head, 'antlerR', lay.antlerR, 'antlerR');
    if (lay.wingL) mk(body, 'wingL', lay.wingL, 'wingL');
    if (lay.wingR) mk(body, 'wingR', lay.wingR, 'wingR');
    if (lay.tail) mk(body, 'tail', lay.tail, 'tail');
    if (lay.legs) {
      for (var lk in lay.legs) mk(g, lk, lay.legs[lk], lk);
    }

    U.drawCalls[kind] = draws;
    return { group: g, parts: parts, kind: kind, zone: lay.zone, flying: lay.flying, cave: lay.cave };
  }
  U.buildWildlife = instantiateWildlife;

  /* =========================================================================
     5. Non-HD Core Mob Builders (wolf, dog, blackcat, coo, blackskel, nspider)
        All face +Z in local core-mob pivot space!
     ========================================================================= */
  var CORE_CACHE = {};

  function buildCoreBlueprint(T3, key) {
    if (CORE_CACHE[key]) return CORE_CACHE[key];
    var parts = {};
    var add = function (k) { parts[k] = createBag(); return parts[k]; };
    var B, H, J, T, L;

    if (key === 'blackcat') {
      // Dedicated feline sculpt: sleek lithe body, compact rounded head, short blunt
      // muzzle, big green-gold eyes, tall pointed ears, slim legs, upright S-curved tail.
      var C = 0.48;
      B = add('body');
      addLoft(B, [
        [0,  0.00 * C, -0.46 * C, 0.105 * C, 0.110 * C],
        [0,  0.01 * C, -0.24 * C, 0.140 * C, 0.140 * C],
        [0,  0.03 * C,  0.02 * C, 0.145 * C, 0.150 * C],
        [0,  0.05 * C,  0.26 * C, 0.135 * C, 0.140 * C],
        [0,  0.10 * C,  0.40 * C, 0.095 * C, 0.105 * C]
      ], 14, UV.COAT);
      // rounded haunches
      addEllipsoid(B, -0.07 * C, 0.02 * C, -0.26 * C, 0.085 * C, 0.125 * C, 0.15 * C, 10, 8, UV.COAT);
      addEllipsoid(B,  0.07 * C, 0.02 * C, -0.26 * C, 0.085 * C, 0.125 * C, 0.15 * C, 10, 8, UV.COAT);

      H = add('head');
      // compact rounded skull, slightly wider than tall
      addEllipsoid(H, 0, 0.02 * C, -0.01 * C, 0.150 * C, 0.132 * C, 0.128 * C, 14, 10, UV.COAT);
      // soft cheeks
      addEllipsoid(H, -0.075 * C, -0.035 * C, 0.075 * C, 0.070 * C, 0.058 * C, 0.060 * C, 8, 6, UV.COAT);
      addEllipsoid(H,  0.075 * C, -0.035 * C, 0.075 * C, 0.070 * C, 0.058 * C, 0.060 * C, 8, 6, UV.COAT);
      // short blunt feline muzzle
      addEllipsoid(H, 0, -0.040 * C, 0.112 * C, 0.066 * C, 0.046 * C, 0.050 * C, 10, 6, UV.COAT);
      // tiny pink nose
      addEllipsoid(H, 0, -0.022 * C, 0.160 * C, 0.022 * C, 0.016 * C, 0.014 * C, 8, 6, UV.NOSE);
      // wide expressive green-gold eyes
      addEyePair(H, 0.070 * C, 0.035 * C, 0.104 * C, 0.040 * C);
      // large triangular pointed cat ears (flattened swept cones rooted in the skull)
      for (var ce = -1; ce <= 1; ce += 2) {
        addSweptTube(H, [[ce * 0.082 * C, 0.085 * C, -0.02 * C], [ce * 0.108 * C, 0.175 * C, -0.012 * C], [ce * 0.132 * C, 0.275 * C, -0.004 * C]], [0.070 * C, 0.044 * C, 0.006 * C], 4, UV.COAT);
        addEllipsoid(H, ce * 0.090 * C, 0.135 * C, 0.012 * C, 0.034 * C, 0.052 * C, 0.012 * C, 6, 5, UV.ACCENT);
      }

      J = add('jaw');
      addEllipsoid(J, 0, -0.004 * C, 0.012 * C, 0.046 * C, 0.018 * C, 0.060 * C, 8, 6, UV.ACCENT);

      for (var cci = 0; cci < 4; cci++) {
        L = add('leg' + cci);
        var clh = (cci >= 2 ? 0.46 : 0.44) * C;
        addOrganicLeg(L, clh, 0.056 * C, 0.040 * C, 0.034 * C, 0.050 * C, 0.04 * C, true, (cci < 2 ? 1 : -1), 1);
      }

      T = add('tail');
      // Tail pivot carries rotation.x = -0.9; build the upright S-curve in world-tail
      // space and map it back into local pivot space with the inverse rotation.
      var cA = 0.9, cC = Math.cos(cA), cS = Math.sin(cA);
      var wpts = [[0, 0, 0.01], [0, 0.08, -0.05], [0, 0.17, -0.075], [0, 0.26, -0.05], [0, 0.33, 0.005], [0, 0.36, 0.06]];
      var lpts = [];
      for (var wp = 0; wp < wpts.length; wp++) {
        var wy = wpts[wp][1], wz = wpts[wp][2];
        lpts.push([0, wy * cC - wz * cS, wy * cS + wz * cC]);
      }
      addSweptTube(T, lpts, [0.030, 0.028, 0.026, 0.024, 0.022, 0.014], 8, UV.COAT);

    } else if (key === 'wolf' || key === 'dog') {
      var cat = false, dog = key === 'dog';
      var S = 1.0;

      B = add('body');
      addLoft(B, [
        [0,  0.00 * S, -0.44 * S, 0.13 * S, 0.13 * S],
        [0,  0.01 * S, -0.22 * S, 0.17 * S, 0.16 * S],
        [0,  0.04 * S,  0.06 * S, 0.19 * S, 0.19 * S],
        [0,  0.08 * S,  0.28 * S, 0.17 * S, 0.17 * S],
        [0,  0.14 * S,  0.38 * S, 0.11 * S, 0.12 * S]
      ], 14, UV.COAT);
      // Soft neck ruff & tartan collar on companion dog
      addEllipsoid(B, 0, 0.08 * S, 0.28 * S, 0.19 * S, 0.18 * S, 0.14 * S, 10, 8, UV.COAT);
      if (dog) {
        addSweptTube(B, [[-0.12 * S, 0.12 * S, 0.34 * S], [0, 0.14 * S, 0.40 * S], [0.12 * S, 0.12 * S, 0.34 * S]], [0.032 * S, 0.035 * S, 0.032 * S], 8, UV.HORN);
      }

      H = add('head');
      addEllipsoid(H, 0, 0.02 * S, 0.0, 0.135 * S, 0.125 * S, 0.135 * S, 12, 8, UV.COAT);
      addLoft(H, [
        [0, -0.02 * S, 0.08 * S, 0.085 * S, 0.075 * S],
        [0, -0.03 * S, 0.22 * S, 0.060 * S, 0.055 * S],
        [0, -0.03 * S, 0.29 * S, 0.045 * S, 0.040 * S]
      ], 10, dog ? UV.ACCENT : UV.COAT);
      addEllipsoid(H, 0, -0.015 * S, 0.30 * S, 0.038 * S, 0.028 * S, 0.026 * S, 8, 6, UV.NOSE);
      addEyePair(H, 0.072 * S, 0.045 * S, 0.115 * S, 0.024 * S);
      // Rounded alert ears
      for (var es = -1; es <= 1; es += 2) {
        var eh = cat ? 0.16 : (dog ? 0.11 : 0.15);
        addSweptTube(H, [[es * 0.085 * S, 0.09 * S, -0.03 * S], [es * 0.105 * S, (0.09 + eh * 0.65) * S, -0.02 * S], [es * 0.11 * S, (0.09 + eh) * S, -0.01 * S]], [0.046 * S, 0.028 * S, 0.008 * S], 8, UV.COAT);
      }

      J = add('jaw');
      addEllipsoid(J, 0, -0.005 * S, 0.02 * S, 0.052 * S, 0.022 * S, 0.085 * S, 8, 6, UV.ACCENT);

      for (var ci = 0; ci < 4; ci++) {
        L = add('leg' + ci);
        var lh = (ci >= 2 ? 0.46 : 0.44) * S;
        addOrganicLeg(L, lh, 0.068 * S, 0.048 * S, 0.040 * S, 0.055 * S, 0.04 * S, true, (ci < 2 ? 1 : -1), 1);
      }

      T = add('tail');
      var tl = cat ? 0.34 : 0.38;
      addSweptTube(T, [[0, 0, -0.02 * S], [0, -0.01 * S, -tl * 0.38 * S], [0, 0.03 * S, -tl * 0.72 * S], [0, 0.10 * S, -tl * S]], [0.044 * S, 0.058 * S, 0.052 * S, 0.026 * S], 8, UV.COAT);

    } else if (key === 'coo') {
      B = add('body');
      addLoft(B, [
        [0,  0.00, -0.36, 0.24, 0.24],
        [0,  0.02, -0.10, 0.29, 0.28],
        [0,  0.04,  0.16, 0.30, 0.29],
        [0,  0.02,  0.34, 0.20, 0.21]
      ], 14, UV.COAT);
      addEllipsoid(B, 0, -0.14, 0.16, 0.16, 0.12, 0.18, 10, 8, UV.ACCENT); // shaggy dewlap

      H = add('head');
      addEllipsoid(H, 0, 0.02, 0.0, 0.14, 0.135, 0.14, 12, 8, UV.COAT);
      addLoft(H, [[0, -0.02, 0.08, 0.10, 0.09], [0, -0.05, 0.24, 0.08, 0.07]], 10, UV.ACCENT);
      addEllipsoid(H, 0, -0.045, 0.26, 0.072, 0.048, 0.035, 8, 6, UV.NOSE);
      addEyePair(H, 0.095, 0.03, 0.10, 0.024);
      // Soft shaggy brow fringe (smooth rounded loft, zero spiky cones!)
      addEllipsoid(H, 0, 0.11, 0.08, 0.13, 0.065, 0.085, 10, 6, UV.COAT);
      for (var hs = -1; hs <= 1; hs += 2) {
        addEllipsoid(H, hs * 0.15, 0.06, -0.02, 0.05, 0.026, 0.035, 6, 5, UV.COAT, 0, 0, hs * -0.45);
        addSweptTube(H, [[hs * 0.10, 0.10, -0.02], [hs * 0.21, 0.11, -0.03], [hs * 0.29, 0.18, -0.02], [hs * 0.32, 0.26, 0.0]], [0.034, 0.028, 0.018, 0.006], 8, UV.HORN);
      }

      for (var cl2 = 0; cl2 < 4; cl2++) {
        L = add('leg' + cl2);
        var ch = (cl2 === 0 || cl2 === 3) ? 0.30 : 0.22;
        addOrganicLeg(L, ch, 0.064, 0.052, 0.046, 0.048, 0.02, false, (cl2 < 2 ? 1 : -1), 1);
      }
      T = add('tail');
      addSweptTube(T, [[0, 0, 0], [0, -0.14, -0.04], [0, -0.28, -0.05]], [0.026, 0.020, 0.015], 8, UV.COAT);
      addEllipsoid(T, 0, -0.32, -0.05, 0.038, 0.058, 0.038, 8, 6, UV.ACCENT);

    } else if (key === 'blackskel') {
      H = add('head');
      addEllipsoid(H, 0, 0.02, 0.0, 0.21, 0.22, 0.21, 12, 8, UV.COAT);
      addEllipsoid(H, 0, 0.11, -0.01, 0.23, 0.14, 0.22, 12, 8, UV.COAT); // smooth dark steel war helm
      addEyePair(H, 0.08, 0.02, 0.18, 0.036);
      for (var sh = -1; sh <= 1; sh += 2) {
        addSweptTube(H, [[sh * 0.19, 0.13, -0.02], [sh * 0.29, 0.24, -0.04], [sh * 0.31, 0.35, -0.01]], [0.040, 0.026, 0.008], 8, UV.HORN);
      }

      B = add('body');
      addLoft(B, [[0, -0.30, 0, 0.15, 0.10], [0, 0.0, 0, 0.18, 0.12], [0, 0.24, 0, 0.22, 0.14]], 12, UV.COAT);
      addEllipsoid(B, 0, 0.08, 0.10, 0.18, 0.16, 0.06, 10, 6, UV.COAT); // dark breastplate
      addEllipsoid(B, 0, -0.06, -0.14, 0.21, 0.32, 0.03, 10, 6, UV.ACCENT); // back war cloak

      for (var ai = 0; ai < 2; ai++) {
        var arm = add('arm' + ai);
        addEllipsoid(arm, 0, -0.02, 0, 0.11, 0.08, 0.11, 10, 6, UV.COAT); // pauldron
        addSweptTube(arm, [[0, -0.04, 0], [0, -0.38, 0], [0, -0.70, 0]], [0.056, 0.048, 0.042], 8, UV.COAT);
      }
      for (var li = 0; li < 2; li++) {
        var leg = add('leg' + li);
        addSweptTube(leg, [[0, 0, 0], [0, -0.38, 0], [0, -0.74, 0]], [0.062, 0.052, 0.048], 8, UV.COAT);
      }

    } else if (key === 'nspider') {
      B = add('body');
      addEllipsoid(B, 0, 0.42,  0.14, 0.22, 0.18, 0.22, 12, 8, UV.COAT); // cephalothorax
      addEllipsoid(B, 0, 0.56, -0.48, 0.38, 0.30, 0.44, 14, 10, UV.COAT); // smooth rounded abdomen
      addEllipsoid(B, 0, 0.80, -0.48, 0.14, 0.06, 0.22, 8, 6, UV.ACCENT); // crimson dorsal hourglass
      addEyePair(B, 0.08, 0.46, 0.33, 0.036);
      addEyePair(B, 0.14, 0.44, 0.30, 0.024);

      for (var si = 0; si < 8; si++) {
        L = add('leg' + si);
        var kx = 0.62 * Math.cos(0.7), ky = 0.62 * Math.sin(0.7);
        var ang = 0.7 - 1.95;
        var ex = kx + 0.78 * Math.cos(ang), ey = ky + 0.78 * Math.sin(ang);
        addSweptTube(L, [[0, 0, 0], [kx * 0.55, ky * 0.55, 0], [kx, ky, 0], [(kx + ex) * 0.5, (ky + ey) * 0.5, 0], [ex, ey, 0]], [0.048, 0.044, 0.040, 0.028, 0.010], 8, UV.COAT);
      }
    }

    var geos = {};
    for (var ck in parts) geos[ck] = finishBag(T3, parts[ck]);
    CORE_CACHE[key] = geos;
    return geos;
  }
  U.buildCore = buildCoreBlueprint;

  /* =========================================================================
     6. Part 1 & 2 Integration: Restore HD glTF Mobs, Upgrade Non-HD Core Mobs,
        and Override All 15 Wildlife Builders Cleanly
     ========================================================================= */
  var KNOWN_HD_KINDS = { sheep: 1, pig: 1, duck: 1, hound: 1, spider: 1, skeleton: 1, zombie: 1 };
  KNOWN_HD_KINDS[HK] = 1;

  var NON_HD_CORE = { wolf: 1, blackcat: 1, blackskel: 1, nspider: 1 };

  function hasHdModel(a) {
    if (!a) return false;
    if (a.__hd && a.__hd.hd) return true;
    var c135 = WIN.__c135;
    if (c135 && c135.cat && c135.cat[a.kind]) return true;
    if (KNOWN_HD_KINDS[a.kind]) return true;
    return false;
  }

  function coreKey(a) {
    if (a.kind === 'wolf') return (a.look === 'dog' || a.tamed) ? 'dog' : 'wolf';
    if (a.kind === HK) return 'coo';
    return a.kind;
  }

  function suppressOldOverlays(a) {
    if (!a || !a.g) return;
    a.g.traverse(function (o) {
      if (o === a.g) return;
      if (o.name === 'core4k_part' || o.name === 'uhd338_detail' || (o.userData && o.userData.__core4k && !o.userData.__hdMatch345)) {
        if (o.visible) o.visible = false;
      }
    });
  }

  function restoreHdMob(a) {
    if (!a || !a.g) return;
    suppressOldOverlays(a);
    // Remove our non-HD fallback meshes if HD model finished loading
    if (a.g.userData.__hdMatchCoreRec) {
      var oldRec = a.g.userData.__hdMatchCoreRec;
      for (var i = 0; i < oldRec.added.length; i++) {
        var m = oldRec.added[i];
        if (m.parent) m.parent.remove(m);
      }
      for (var j = 0; j < oldRec.mats.length; j++) oldRec.mats[j][0].visible = oldRec.mats[j][1];
      for (var k = 0; k < oldRec.objs.length; k++) oldRec.objs[k][0].visible = oldRec.objs[k][1];
      a.g.userData.__hdMatchCoreRec = null;
    }
    if (a.__hd && a.__hd.hd) {
      var want = a.__hd.on !== false;
      if (a.__hd.hd.visible !== want) {
        a.__hd.hd.visible = want;
        U.hdRestored++;
      }
    }
    // Keep glx-core-mobs-4k-338 & glx-mobs-uhd-338 from re-hiding or slapping blocky tufts on this mob
    a.g.userData.__core4kRec = { stamp: a.g.children.length };
    a.g.userData.__core4k = 1;
    a.g.userData.__uhd338 = 1;
  }

  function hideRawCore(a, rec) {
    var g = a.g;
    g.traverse(function (o) {
      if (o === g) return;
      if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return;
      if (o.userData && (o.userData.__hdMatch345 || o.userData.hd)) return;
      if (o === a.bow || o === a.sword || o === a.weapon) return;
      var nm = o.name || '';
      if (nm === 'en336_buckler' || nm === 'en336_war_shield') return;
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

  /* Fallback rig for wolf/dog/blackcat spawned without a.parts (e.g. spawnMob('blackcat') builds a
     humanoid rig). Mirrors buildCanine() pivot layout so the sculpted parts assemble correctly:
     ground level y=0, facing +Z. */
  function fallbackCanineRig(a, T3, key) {
    var g = a.g;
    if (g.userData.__hdMatchFallbackRig) return g.userData.__hdMatchFallbackRig;
    var S = key === 'blackcat' ? 0.48 : 1;
    var root = new T3.Group();
    root.name = 'hdmatch_fallback_rig';
    root.userData.__hdMatch345 = 1;
    g.add(root);
    var body = new T3.Group(); body.position.y = 0.42 * S; root.add(body);
    var head = new T3.Group(); head.position.set(0, 0.22 * S, 0.46 * S); body.add(head);
    var jaw = new T3.Group(); jaw.position.set(0, -0.10 * S, 0.16 * S); head.add(jaw);
    var tail = new T3.Group(); tail.position.set(0, 0.10 * S, -0.48 * S);
    tail.rotation.x = key === 'blackcat' ? -0.9 : -0.35; body.add(tail);
    var legs = [];
    var places = [[-0.13, 0.06, 0.22], [0.13, 0.06, 0.22], [-0.13, 0.04, -0.36], [0.13, 0.04, -0.36]];
    for (var i = 0; i < 4; i++) {
      var lg = new T3.Group();
      lg.position.set(places[i][0] * S, places[i][1] * S, places[i][2] * S);
      body.add(lg);
      legs.push(lg);
    }
    var rig = { body: body, head: head, jaw: jaw, tail: tail, legs: legs };
    g.userData.__hdMatchFallbackRig = rig;
    return rig;
  }
  function upgradeNonHdCore(a, T3) {
    if (!a || !a.g || a.kind === 'clansman') return;
    var key = coreKey(a);
    if (!COATS[key]) return;
    var g = a.g;
    suppressOldOverlays(a);

    var rec = g.userData.__hdMatchCoreRec;
    if (rec && rec.key === key && rec.added.length > 0 && rec.added[0].parent) {
      hideRawCore(a, rec);
      g.userData.__core4kRec = { stamp: g.children.length };
      g.userData.__uhd338 = 1;
      return;
    }

    if (rec) {
      for (var r = 0; r < rec.added.length; r++) if (rec.added[r].parent) rec.added[r].parent.remove(rec.added[r]);
      rec.added.length = 0;
      rec.key = key;
    } else {
      rec = { a: a, key: key, added: [], mats: [], matSet: new Set(), objs: [], hiddenSet: new Set() };
      g.userData.__hdMatchCoreRec = rec;
    }

    var geos = buildCoreBlueprint(T3, key);
    var mat = getCoatMaterial(T3, key);
    function put(partKey, parent, ox, oy, oz) {
      if (!geos[partKey] || !parent) return;
      var mesh = new T3.Mesh(geos[partKey], mat);
      mesh.name = 'hdmatch_core_' + partKey;
      mesh.userData.__hdMatch345 = 1;
      mesh.userData.__core4k = 1;
      if (ox || oy || oz) mesh.position.set(ox || 0, oy || 0, oz || 0);
      mesh.castShadow = false;
      parent.add(mesh);
      rec.added.push(mesh);
    }

    if (key === 'wolf' || key === 'dog' || key === 'blackcat') {
      var p = a.parts || {};
      if (!p.body || !p.head) p = fallbackCanineRig(a, T3, key);
      put('body', p.body);
      put('head', p.head);
      put('jaw', p.jaw);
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
      put('body', a.rig || g);
      if (a.nsLegs) for (var n = 0; n < a.nsLegs.length; n++) put('leg' + n, a.nsLegs[n].yaw);
    }

    /* Safety: never hide the original mob unless the sculpted replacement actually attached */
    if (rec.added.length > 0) hideRawCore(a, rec);
    g.userData.__core4kRec = { stamp: g.children.length };
    g.userData.__core4k = 1;
    g.userData.__uhd338 = 1;
    U.drawCalls[key] = rec.added.length;
    U.coreUpgraded++;
    U.byKind[key] = (U.byKind[key] || 0) + 1;
  }

  var coreRestoredOnce = false;
  function scanCoreMobs() {
    var T3 = WIN.THREE;
    if (!T3) return;
    try {
      // Undo glx-core-mobs-4k-338's initial hide pass once so HD glTF & raw rigs are clean
      if (!coreRestoredOnce && WIN.__coreMobs4K338 && typeof WIN.__coreMobs4K338.restoreAll === 'function') {
        WIN.__coreMobs4K338.restoreAll();
        coreRestoredOnce = true;
      }
      if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
        for (var i = 0; i < mobs.length; i++) {
          var a = mobs[i];
          if (!a || !a.g || a.kind === 'clansman') continue;
          if (hasHdModel(a)) {
            restoreHdMob(a);
          } else if (NON_HD_CORE[a.kind] || a.kind === HK) {
            upgradeNonHdCore(a, T3);
          }
        }
      }
    } catch (e) { ERR('scanCore', e); }
  }

  function hookC135() {
    var c135 = WIN.__c135;
    if (!c135 || !Array.isArray(c135.post) || c135.__hdMatch345Hooked) return;
    c135.__hdMatch345Hooked = 1;
    c135.post.push(function (a) {
      try { if (a && a.g) restoreHdMob(a); } catch (_) {}
    });
  }

  function rebuildWildlifeRec(rec, T3) {
    if (!rec || !rec.group || !WILD_LAYOUT[rec.kind]) return;
    if (rec.group.userData && rec.group.userData.__hdMatch345) return;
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
      if (!api.__hdMatch345Builders) {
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
      hdRestored: U.hdRestored,
      coreUpgraded: U.coreUpgraded,
      wildlifeRebuilt: U.wildlifeRebuilt,
      wildlifeSpawned: U.wildlifeSpawned,
      texCount: U.texCount,
      byKind: U.byKind,
      drawCalls: U.drawCalls,
      err: U.err
    };
  };

  function tick() {
    hookC135();
    hookWildlife();
    scanCoreMobs();
  }

  // Superseded by glx-mobs-4k-uhd-deep (v1.2.358: removed redundant 300ms timer churn)
})(typeof window !== 'undefined' ? window : this);
