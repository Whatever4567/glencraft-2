
/* GLX-SPECIAL-ITEMS-UHD-339 (v1.2.339):
 * Crisp lazily-cached 512x512 procedural UHD textures + bump maps (anisotropy = 4) and
 * fine beveled 3D trim for 1P held special gear:
 *   1. Quartz Lantern (216, fpProps_lantern)
 *   2. Highland Longbow & Crossbow (fpGear336_bow_yew, fpGear336_crossbow_yew)
 *   3. Shields (224 Wooden Saltire, 225 Fluted Iron, 186 Highland Targe — fpProps_shield_*)
 *   4. Brass Pocket Compass & Antique Highland Pocket Clock (sculpted in vm333_gripR)
 *   5. Gallifreyan-etched Brass TARDIS Key (905 / IT.TBKEY, sculpted in vm333_gripR)
 *   6. Coopered Buckets (39 Empty, 48 Water, 201 Lava, 391 Element 115 — fpGear336_bucket_*)
 *   7. Faceted Glass Apothecary Flasks & Elixirs (479 XP Splash, 323 Glass Bottle, etc.)
 * Strictly preserves exact lower-handle / grip bounding proportions (minY delta 0.000000).
 * Zero rAF, zero per-frame allocations, zero per-frame scene.traverse, zero deletions.
 * Off-switches: ?noSpecialUhd339=1, window.__noSpecialUhd339 = true, localStorage.glen_nospecialuhd339 = '1'.
 */
(function glxSpecialItemsUhd339(WIN) {
  'use strict';

  function isOff() {
    try {
      if (WIN.__noSpecialUhd339) return true;
      if (typeof location !== 'undefined' && /[?&]noSpecialUhd339=1\b/i.test(location.search)) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nospecialuhd339') === '1') return true;
    } catch (_) {}
    return false;
  }

  var U = WIN.__specialUhd339 = {
    active: isOff() ? 0 : 1,
    version: '1.2.339',
    upgradedCount: 0,
    texCount: 0,
    lastId: 0,
    byKind: {
      lantern: 0,
      bow: 0,
      crossbow: 0,
      shield: 0,
      compass: 0,
      clock: 0,
      tardisKey: 0,
      bucket: 0,
      flask: 0
    },
    stats: function () {
      return {
        active: U.active,
        version: U.version,
        upgradedCount: U.upgradedCount,
        texCount: U.texCount,
        lastId: U.lastId,
        byKind: {
          lantern: U.byKind.lantern,
          bow: U.byKind.bow,
          crossbow: U.byKind.crossbow,
          shield: U.byKind.shield,
          compass: U.byKind.compass,
          clock: U.byKind.clock,
          tardisKey: U.byKind.tardisKey,
          bucket: U.byKind.bucket,
          flask: U.byKind.flask
        }
      };
    }
  };

  if (isOff()) return;

  function T3() {
    return WIN.THREE || (typeof THREE !== 'undefined' ? THREE : null);
  }

  function getSelId() {
    try {
      if (typeof sel !== 'undefined' && typeof hotbar !== 'undefined' && hotbar) {
        var s = hotbar[sel];
        return s ? (+s.id || +s || 0) : 0;
      }
      if (WIN.hotbar && typeof WIN.sel === 'number') {
        var sw = WIN.hotbar[WIN.sel];
        return sw ? (+sw.id || +sw || 0) : 0;
      }
    } catch (_) {}
    return 0;
  }

  function getName(id) {
    try {
      if (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) return String(NAMES[id]);
      if (WIN.NAMES && WIN.NAMES[id]) return String(WIN.NAMES[id]);
    } catch (_) {}
    return '';
  }

  function getHeld() {
    try {
      if (typeof held !== 'undefined' && held) return held;
      if (WIN.held) return WIN.held;
    } catch (_) {}
    return null;
  }

  /* ===================== 1. DETERMINISTIC PRNG & 512x512 TEXTURE FACTORY ===================== */
  function prng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var TEX_SIZE = 512;

  function mkTex(T, drawFn, rx, ry, clamp) {
    var c = document.createElement('canvas');
    c.width = TEX_SIZE;
    c.height = TEX_SIZE;
    var g = c.getContext('2d');
    if (g) drawFn(g, TEX_SIZE, TEX_SIZE);
    var tex = new T.CanvasTexture(c);
    var wrap = clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    tex.wrapS = wrap;
    tex.wrapT = wrap;
    if (rx || ry) tex.repeat.set(rx || 1, ry || 1);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    U.texCount++;
    return tex;
  }

  function makePair(T, seed, drawColor, drawBump, rx, ry, clamp) {
    var col = mkTex(T, function (g, W, H) { drawColor(g, W, H, prng(seed)); }, rx, ry, clamp);
    var bmp = mkTex(T, function (g, W, H) { drawBump(g, W, H, prng(seed ^ 0x5A3C9E17)); }, rx, ry, clamp);
    return { map: col, bump: bmp };
  }

  /* ---- 1A. Wrought Iron Lattice & Hammered Bands (512x512) ---- */
  function buildWroughtIronPair(T) {
    return makePair(T, 33901, function (g, W, H, R) {
      g.fillStyle = '#363a42';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        var v = 48 + Math.floor(R() * 20);
        g.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 9) + ')';
        g.fillRect(0, y, W, 2);
      }
      for (var h = 0; h < 260; h++) {
        var hx = R() * W, hy = R() * H, hr = 5 + R() * 14;
        g.fillStyle = R() > 0.5 ? 'rgba(130,140,156,0.18)' : 'rgba(16,18,24,0.28)';
        g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(180,192,208,0.20)';
      g.lineWidth = 1.2;
      for (var s = 0; s < 140; s++) {
        var sx = R() * W, sy = R() * H;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 18 + R() * 44, sy + (R() - 0.5) * 4); g.stroke();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var h = 0; h < 260; h++) {
        var hx = R() * W, hy = R() * H, hr = 5 + R() * 14;
        g.fillStyle = R() > 0.5 ? 'rgba(190,190,190,0.26)' : 'rgba(54,54,54,0.28)';
        g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1, false);
  }

  /* ---- 1B. Brushed Antique Brass (512x512) ---- */
  function buildAntiqueBrassPair(T) {
    return makePair(T, 33902, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#c89e48');
      gr.addColorStop(0.5, '#e2be68');
      gr.addColorStop(1, '#9d762b');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = R() > 0.5 ? 'rgba(255,238,178,0.16)' : 'rgba(72,48,14,0.16)';
        g.fillRect(0, y, W, 1);
      }
      g.strokeStyle = 'rgba(255,245,205,0.26)';
      g.lineWidth = 1.0;
      for (var s = 0; s < 160; s++) {
        var sx = R() * W, sy = R() * H;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 32 + R() * 90, sy + (R() - 0.5) * 2); g.stroke();
      }
      g.fillStyle = 'rgba(58,38,10,0.22)';
      g.fillRect(0, 0, W, 10);
      g.fillRect(0, H - 10, W, 10);
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? '#989898' : '#6c6c6c';
        g.fillRect(0, y, W, 1);
      }
      for (var p = 0; p < 120; p++) {
        g.fillStyle = R() > 0.5 ? 'rgba(205,205,205,0.2)' : 'rgba(60,60,60,0.2)';
        g.fillRect(R() * W, R() * H, 14 + R() * 34, 2);
      }
    }, 1, 1, false);
  }

  /* ---- 1C. Gallifreyan-Etched Gleaming Brass (512x512) ---- */
  function buildGallifreyBrassPair(T) {
    return makePair(T, 33903, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#d8b458');
      gr.addColorStop(0.5, '#f2d682');
      gr.addColorStop(1, '#b68c36');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = R() > 0.5 ? 'rgba(255,248,210,0.16)' : 'rgba(84,58,18,0.12)';
        g.fillRect(0, y, W, 1);
      }
      // Concentric Gallifreyan geometric etching rings
      g.strokeStyle = 'rgba(70,48,14,0.58)';
      g.lineWidth = 3.2;
      var cx = W * 0.5, cy = H * 0.5;
      var radii = [196, 152, 104, 62];
      for (var i = 0; i < radii.length; i++) {
        g.beginPath(); g.arc(cx, cy, radii[i], 0, Math.PI * 2); g.stroke();
      }
      for (var k = 0; k < 12; k++) {
        var a = (k / 12) * Math.PI * 2;
        var ox = cx + Math.cos(a) * 128;
        var oy = cy + Math.sin(a) * 128;
        g.lineWidth = 2.2;
        g.beginPath(); g.arc(ox, oy, 18 + (k % 3) * 8, 0, Math.PI * 2); g.stroke();
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
        g.lineTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
        g.stroke();
      }
      // Subtle cyan-blue temporal sheen glint
      var gl = g.createRadialGradient(cx, cy, 8, cx, cy, 110);
      gl.addColorStop(0, 'rgba(130,230,255,0.34)');
      gl.addColorStop(1, 'rgba(130,230,255,0.0)');
      g.fillStyle = gl;
      g.fillRect(0, 0, W, H);
    }, function (g, W, H) {
      g.fillStyle = '#929292';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#363636';
      g.lineWidth = 4.0;
      var cx = W * 0.5, cy = H * 0.5;
      var radii = [196, 152, 104, 62];
      for (var i = 0; i < radii.length; i++) {
        g.beginPath(); g.arc(cx, cy, radii[i], 0, Math.PI * 2); g.stroke();
      }
      for (var k = 0; k < 12; k++) {
        var a = (k / 12) * Math.PI * 2;
        g.lineWidth = 2.6;
        g.beginPath(); g.arc(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128, 18 + (k % 3) * 8, 0, Math.PI * 2); g.stroke();
      }
    }, 1, 1, false);
  }

  /* ---- 1D. Crystalline Quartz Core (512x512) ---- */
  function buildQuartzPair(T) {
    return makePair(T, 33904, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#fff7dc');
      gr.addColorStop(0.5, '#ffe59c');
      gr.addColorStop(1, '#e8ba60');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 64; i++) {
        var x0 = R() * W, y0 = R() * H;
        var ang = R() * Math.PI * 2;
        var len = 60 + R() * 160;
        g.strokeStyle = R() > 0.45 ? 'rgba(255,255,245,0.65)' : 'rgba(180,126,38,0.34)';
        g.lineWidth = 1.6 + R() * 2.2;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
        g.stroke();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 64; i++) {
        var x0 = R() * W, y0 = R() * H, ang = R() * Math.PI * 2, len = 60 + R() * 160;
        g.strokeStyle = R() > 0.5 ? '#d0d0d0' : '#4a4a4a';
        g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); g.stroke();
      }
    }, 1, 1, false);
  }

  /* ---- 1E. Beveled Antique Glass (512x512) ---- */
  function buildGlassPair(T) {
    return makePair(T, 33905, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#eef8ff');
      gr.addColorStop(0.5, '#d6eaf5');
      gr.addColorStop(1, '#fff3d4');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 14;
      g.strokeRect(10, 10, W - 20, H - 20);
      g.strokeStyle = 'rgba(255,255,255,0.40)';
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(40, H - 40); g.lineTo(W - 40, 40); g.stroke();
      for (var b = 0; b < 40; b++) {
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.beginPath(); g.arc(R() * W, R() * H, 1.5 + R() * 3.5, 0, Math.PI * 2); g.fill();
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#c4c4c4';
      g.lineWidth = 16;
      g.strokeRect(10, 10, W - 20, H - 20);
    }, 1, 1, false);
  }

  /* ---- 1F. Laminated Highland Yew Wood Grain (512x512) ---- */
  function buildYewWoodPair(T) {
    return makePair(T, 33906, function (g, W, H, R) {
      g.fillStyle = '#7e4822';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var wave = Math.sin(x * 0.055) * 14 + Math.cos(x * 0.018) * 10;
        var lum = Math.floor(wave + (R() - 0.5) * 12);
        var r = Math.max(48, Math.min(185, 132 + lum));
        var gr = Math.max(24, Math.min(120, 74 + Math.floor(lum * 0.65)));
        var b = Math.max(12, Math.min(68, 34 + Math.floor(lum * 0.35)));
        g.fillStyle = 'rgb(' + r + ',' + gr + ',' + b + ')';
        g.fillRect(x, 0, 2, H);
      }
      for (var k = 0; k < 220; k++) {
        var kx = R() * W, ky = R() * H;
        g.fillStyle = R() > 0.5 ? 'rgba(42,18,6,0.28)' : 'rgba(210,148,86,0.18)';
        g.fillRect(kx, ky, 1 + R() * 2, 34 + R() * 90);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var v = Math.max(45, Math.min(210, 128 + Math.floor(Math.sin(x * 0.055) * 32 + (R() - 0.5) * 18)));
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 2, H);
      }
    }, 1, 1, false);
  }

  /* ---- 1G. Polished Horn Nock (512x512) ---- */
  function buildHornPair(T) {
    return makePair(T, 33907, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#3a2c22');
      gr.addColorStop(0.5, '#68513c');
      gr.addColorStop(1, '#2a1e16');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 3) {
        g.fillStyle = R() > 0.5 ? 'rgba(215,190,145,0.14)' : 'rgba(18,12,8,0.24)';
        g.fillRect(x, 0, 2, H);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 3) {
        var v = 112 + Math.floor(R() * 34);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 2, H);
      }
    }, 1, 1, false);
  }

  /* ---- 1H. Diagonal Stitched Leather Wrap (512x512) ---- */
  function buildStitchedLeatherPair(T) {
    return makePair(T, 33908, function (g, W, H, R) {
      g.fillStyle = '#4c2c18';
      g.fillRect(0, 0, W, H);
      for (var p = 0; p < 1600; p++) {
        var px = R() * W, py = R() * H, pr = 1.2 + R() * 2.6;
        g.fillStyle = R() > 0.5 ? 'rgba(110,70,40,0.26)' : 'rgba(24,12,5,0.34)';
        g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
      }
      // Diagonal wrap overlap seams + crisp linen stitches
      for (var d = -H; d < W + H; d += 64) {
        g.strokeStyle = 'rgba(20,10,4,0.72)';
        g.lineWidth = 4.5;
        g.beginPath(); g.moveTo(d, 0); g.lineTo(d + H * 0.55, H); g.stroke();
        g.strokeStyle = 'rgba(155,104,64,0.30)';
        g.lineWidth = 2.0;
        g.beginPath(); g.moveTo(d + 5, 0); g.lineTo(d + 5 + H * 0.55, H); g.stroke();
        // Stitch ticks along seam
        g.strokeStyle = '#dfd0ae';
        g.lineWidth = 2.2;
        for (var t = 8; t < H; t += 22) {
          var sx = d + t * 0.55;
          g.beginPath(); g.moveTo(sx - 5, t - 2); g.lineTo(sx + 5, t + 2); g.stroke();
        }
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var p = 0; p < 1000; p++) {
        g.fillStyle = R() > 0.5 ? '#969696' : '#6c6c6c';
        g.fillRect(R() * W, R() * H, 3, 3);
      }
      for (var d = -H; d < W + H; d += 64) {
        g.strokeStyle = '#383838';
        g.lineWidth = 5.0;
        g.beginPath(); g.moveTo(d, 0); g.lineTo(d + H * 0.55, H); g.stroke();
        g.strokeStyle = '#d4d4d4';
        g.lineWidth = 2.6;
        for (var t = 8; t < H; t += 22) {
          var sx = d + t * 0.55;
          g.beginPath(); g.moveTo(sx - 5, t - 2); g.lineTo(sx + 5, t + 2); g.stroke();
        }
      }
    }, 1, 1, false);
  }

  /* ---- 1I. Braided Linen Bowstring (512x512) ---- */
  function buildBraidedLinenPair(T) {
    return makePair(T, 33909, function (g, W, H, R) {
      g.fillStyle = '#d9ccb0';
      g.fillRect(0, 0, W, H);
      for (var y = -W; y < H + W; y += 16) {
        g.strokeStyle = 'rgba(116,98,70,0.48)';
        g.lineWidth = 4.0;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + W * 0.45); g.stroke();
        g.strokeStyle = 'rgba(255,248,232,0.52)';
        g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(0, y + 6); g.lineTo(W, y + 6 + W * 0.45); g.stroke();
      }
      for (var f = 0; f < 120; f++) {
        g.fillStyle = R() > 0.5 ? 'rgba(255,250,240,0.22)' : 'rgba(98,82,58,0.20)';
        g.fillRect(R() * W, R() * H, 12 + R() * 24, 1.5);
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = -W; y < H + W; y += 16) {
        g.strokeStyle = '#484848';
        g.lineWidth = 4.0;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + W * 0.45); g.stroke();
        g.strokeStyle = '#c8c8c8';
        g.lineWidth = 3.0;
        g.beginPath(); g.moveTo(0, y + 6); g.lineTo(W, y + 6 + W * 0.45); g.stroke();
      }
    }, 1, 2, false);
  }

  /* ---- 1J. Feather Vane Fletching (512x512) ---- */
  function buildFeatherVanePair(T) {
    return makePair(T, 33910, function (g, W, H, R) {
      g.fillStyle = '#e8dfd0';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 4) {
        g.strokeStyle = (y % 8 === 0) ? 'rgba(130,36,28,0.55)' : 'rgba(255,250,242,0.72)';
        g.lineWidth = 2.0;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y - 54 + (R() - 0.5) * 6); g.stroke();
      }
      g.fillStyle = '#efe8da';
      g.fillRect(0, 0, 18, H);
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 4) {
        g.strokeStyle = (y % 8 === 0) ? '#555555' : '#bababa';
        g.lineWidth = 2.0;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y - 54); g.stroke();
      }
    }, 1, 1, false);
  }

  /* ---- 1K. Brushed Fluted Forged Steel (512x512) ---- */
  function buildFlutedSteelPair(T, bright) {
    return makePair(T, bright ? 33912 : 33911, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, bright ? '#cbd4de' : '#8d96a2');
      gr.addColorStop(0.5, bright ? '#eef4fa' : '#b2bcc8');
      gr.addColorStop(1, bright ? '#9aa4b2' : '#6c7582');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      // Fluted channels + brushed directional steel sheen
      for (var x = 0; x < W; x += 64) {
        var fl = g.createLinearGradient(x, 0, x + 64, 0);
        fl.addColorStop(0, 'rgba(32,38,48,0.22)');
        fl.addColorStop(0.35, 'rgba(255,255,255,0.24)');
        fl.addColorStop(0.75, 'rgba(32,38,48,0.16)');
        fl.addColorStop(1, 'rgba(255,255,255,0.14)');
        g.fillStyle = fl;
        g.fillRect(x, 0, 64, H);
      }
      for (var s = 0; s < 220; s++) {
        var sx = R() * W, sy = R() * H;
        g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(36,42,52,0.22)';
        g.lineWidth = 0.8 + R() * 0.9;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 20 + R() * 75, sy + (R() - 0.5) * 3); g.stroke();
      }
      // Subtle hammered rivet dimples along edges
      for (var rx = 32; rx < W; rx += 64) {
        g.fillStyle = 'rgba(255,255,255,0.34)';
        g.beginPath(); g.arc(rx, 24, 6, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(rx, H - 24, 6, 0, Math.PI * 2); g.fill();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 64) {
        g.fillStyle = '#5c5c5c'; g.fillRect(x, 0, 10, H);
        g.fillStyle = '#a8a8a8'; g.fillRect(x + 20, 0, 16, H);
      }
      for (var s = 0; s < 140; s++) {
        g.fillStyle = R() > 0.5 ? '#9c9c9c' : '#646464';
        g.fillRect(R() * W, R() * H, 28 + R() * 50, 1.5);
      }
    }, 1, 1, false);
  }

  /* ---- 1L. Oak Plank Shield & Coopered Oak Stave Grain (512x512) ---- */
  function buildOakPlankPair(T, seed, staveMode) {
    return makePair(T, seed, function (g, W, H, R) {
      g.fillStyle = staveMode ? '#7c532e' : '#8c6036';
      g.fillRect(0, 0, W, H);
      var cols = staveMode ? 8 : 5;
      var pw = W / cols;
      for (var c = 0; c < cols; c++) {
        var tone = Math.floor((R() - 0.5) * 26);
        var baseR = Math.max(60, Math.min(180, (staveMode ? 124 : 140) + tone));
        var baseG = Math.max(38, Math.min(130, (staveMode ? 84 : 96) + Math.floor(tone * 0.7)));
        var baseB = Math.max(20, Math.min(80, (staveMode ? 46 : 54) + Math.floor(tone * 0.45)));
        g.fillStyle = 'rgb(' + baseR + ',' + baseG + ',' + baseB + ')';
        g.fillRect(c * pw, 0, pw, H);
        for (var x = c * pw; x < (c + 1) * pw; x += 2) {
          var wv = Math.sin(x * 0.11 + c * 1.7) * 10 + (R() - 0.5) * 12;
          g.fillStyle = wv > 0 ? 'rgba(220,175,115,0.14)' : 'rgba(34,18,6,0.18)';
          g.fillRect(x, 0, 2, H);
        }
        // Crisp dark vertical plank/stave seam
        g.fillStyle = 'rgba(22,12,4,0.82)';
        g.fillRect(c * pw, 0, 4, H);
        g.fillStyle = 'rgba(235,195,140,0.22)';
        g.fillRect(c * pw + 4, 0, 2, H);
      }
      if (staveMode) {
        // Subtle lower moisture darkening on coopered bucket staves
        var mg = g.createLinearGradient(0, H * 0.65, 0, H);
        mg.addColorStop(0, 'rgba(20,12,6,0.0)');
        mg.addColorStop(1, 'rgba(20,12,6,0.38)');
        g.fillStyle = mg;
        g.fillRect(0, H * 0.65, W, H * 0.35);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      var cols = staveMode ? 8 : 5;
      var pw = W / cols;
      for (var c = 0; c < cols; c++) {
        g.fillStyle = '#282828';
        g.fillRect(c * pw, 0, 5, H);
        g.fillStyle = '#b4b4b4';
        g.fillRect(c * pw + 5, 0, 3, H);
        for (var x = c * pw + 8; x < (c + 1) * pw; x += 3) {
          var v = 114 + Math.floor(R() * 28);
          g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          g.fillRect(x, 0, 2, H);
        }
      }
    }, 1, 1, false);
  }

  /* ---- 1M. Heraldic Saltire Painted Oak (512x512) ---- */
  function buildSaltirePaintPair(T, isWhite) {
    return makePair(T, isWhite ? 33915 : 33914, function (g, W, H, R) {
      g.fillStyle = isWhite ? '#ede8dc' : '#244b80';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 3) {
        g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(10,16,28,0.14)';
        g.fillRect(x, 0, 2, H);
      }
      for (var c = 0; c < 180; c++) {
        g.fillStyle = isWhite ? 'rgba(140,122,92,0.14)' : 'rgba(12,26,48,0.20)';
        g.fillRect(R() * W, R() * H, 2 + R() * 4, 18 + R() * 45);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 3) {
        var v = 116 + Math.floor(R() * 26);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 2, H);
      }
    }, 1, 1, false);
  }

  /* ---- 1N. Embossed Celtic Knotwork Highland Targe Leather (512x512) ---- */
  function buildCelticLeatherPair(T) {
    return makePair(T, 33916, function (g, W, H, R) {
      var cx = W * 0.5, cy = H * 0.5;
      var rg = g.createRadialGradient(cx, cy, 24, cx, cy, W * 0.5);
      rg.addColorStop(0, '#784626');
      rg.addColorStop(0.75, '#5c331a');
      rg.addColorStop(1, '#3b1f0e');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
      for (var p = 0; p < 1400; p++) {
        g.fillStyle = R() > 0.5 ? 'rgba(140,86,48,0.22)' : 'rgba(22,10,4,0.28)';
        g.fillRect(R() * W, R() * H, 2.5, 2.5);
      }
      // Concentric Celtic embossed knotwork rings
      var rings = [86, 134, 182, 224];
      for (var i = 0; i < rings.length; i++) {
        g.strokeStyle = 'rgba(28,14,6,0.75)';
        g.lineWidth = 7.5;
        g.beginPath(); g.arc(cx, cy, rings[i], 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(176,122,68,0.52)';
        g.lineWidth = 3.0;
        g.beginPath(); g.arc(cx, cy, rings[i], 0, Math.PI * 2); g.stroke();
      }
      // Interlaced Celtic braided loops between rings
      for (var k = 0; k < 24; k++) {
        var a = (k / 24) * Math.PI * 2;
        var lx = cx + Math.cos(a) * 158;
        var ly = cy + Math.sin(a) * 158;
        g.strokeStyle = 'rgba(24,11,4,0.72)';
        g.lineWidth = 5.5;
        g.beginPath(); g.arc(lx, ly, 18, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(196,144,82,0.55)';
        g.lineWidth = 2.4;
        g.beginPath(); g.arc(lx, ly, 18, 0, Math.PI * 2); g.stroke();
      }
      for (var j = 0; j < 16; j++) {
        var b = (j / 16) * Math.PI * 2;
        g.strokeStyle = 'rgba(182,130,72,0.45)';
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(cx + Math.cos(b) * 86, cy + Math.sin(b) * 86);
        g.lineTo(cx + Math.cos(b) * 224, cy + Math.sin(b) * 224);
        g.stroke();
      }
    }, function (g, W, H) {
      g.fillStyle = '#787878';
      g.fillRect(0, 0, W, H);
      var cx = W * 0.5, cy = H * 0.5;
      var rings = [86, 134, 182, 224];
      for (var i = 0; i < rings.length; i++) {
        g.strokeStyle = '#303030'; g.lineWidth = 9.0;
        g.beginPath(); g.arc(cx, cy, rings[i], 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#d8d8d8'; g.lineWidth = 4.0;
        g.beginPath(); g.arc(cx, cy, rings[i], 0, Math.PI * 2); g.stroke();
      }
      for (var k = 0; k < 24; k++) {
        var a = (k / 24) * Math.PI * 2;
        g.strokeStyle = '#d0d0d0'; g.lineWidth = 4.0;
        g.beginPath(); g.arc(cx + Math.cos(a) * 158, cy + Math.sin(a) * 158, 18, 0, Math.PI * 2); g.stroke();
      }
    }, 1, 1, true);
  }

  /* ---- 1O. Engraved Compass Rose Dial (512x512) ---- */
  function buildCompassDialPair(T) {
    return makePair(T, 33917, function (g, W, H) {
      var cx = W * 0.5, cy = H * 0.5;
      var rg = g.createRadialGradient(cx, cy, 14, cx, cy, W * 0.5);
      rg.addColorStop(0, '#fbf3dc');
      rg.addColorStop(0.78, '#ead9b0');
      rg.addColorStop(1, '#b89860');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
      // Outer degree bezel rings
      g.strokeStyle = '#2d2010';
      g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 206, 0, Math.PI * 2); g.stroke();
      for (var deg = 0; deg < 72; deg++) {
        var a = (deg / 72) * Math.PI * 2;
        var maj = (deg % 9 === 0);
        var r0 = maj ? 196 : 212;
        g.lineWidth = maj ? 3.2 : 1.6;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        g.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
        g.stroke();
      }
      // 8-point engraved compass rose star
      for (var i = 0; i < 8; i++) {
        var ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
        var len = (i % 2 === 0) ? 168 : 118;
        var wid = (i % 2 === 0) ? 24 : 15;
        g.fillStyle = (i === 0) ? '#a62018' : '#2c2214';
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(ang + Math.PI / 2) * wid, cy + Math.sin(ang + Math.PI / 2) * wid);
        g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        g.closePath();
        g.fill();
        g.fillStyle = (i === 0) ? '#df4434' : '#c69e4a';
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(ang - Math.PI / 2) * wid, cy + Math.sin(ang - Math.PI / 2) * wid);
        g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        g.closePath();
        g.fill();
      }
      // Cardinal letters
      g.fillStyle = '#24180c';
      g.font = 'bold 42px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#a61c14'; g.fillText('N', cx, cy - 182);
      g.fillStyle = '#24180c';
      g.fillText('S', cx, cy + 184);
      g.fillText('E', cx + 182, cy + 2);
      g.fillText('W', cx - 182, cy + 2);
    }, function (g, W, H) {
      g.fillStyle = '#888888';
      g.fillRect(0, 0, W, H);
      var cx = W * 0.5, cy = H * 0.5;
      g.strokeStyle = '#383838'; g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 206, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#c8c8c8';
      g.beginPath(); g.arc(cx, cy, 28, 0, Math.PI * 2); g.fill();
    }, 1, 1, true);
  }

  /* ---- 1P. Antique Highland Pocket Clock Dial (512x512) ---- */
  function buildClockDialPair(T) {
    return makePair(T, 33918, function (g, W, H) {
      var cx = W * 0.5, cy = H * 0.5;
      var rg = g.createRadialGradient(cx, cy, 20, cx, cy, W * 0.5);
      rg.addColorStop(0, '#fcf6e6');
      rg.addColorStop(0.82, '#ece0c2');
      rg.addColorStop(1, '#baa06c');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
      // Day/night arched sky window in upper half
      g.save();
      g.beginPath();
      g.arc(cx, cy - 36, 78, Math.PI, 0, false);
      g.closePath();
      g.clip();
      var sg = g.createLinearGradient(cx - 78, cy - 114, cx + 78, cy - 36);
      sg.addColorStop(0, '#182b52');
      sg.addColorStop(0.5, '#2b5ea8');
      sg.addColorStop(1, '#e89c40');
      g.fillStyle = sg;
      g.fillRect(cx - 80, cy - 120, 160, 90);
      // Gilded sun & moon
      g.fillStyle = '#ffd858';
      g.beginPath(); g.arc(cx + 34, cy - 72, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f2f0d8';
      g.beginPath(); g.arc(cx - 38, cy - 74, 12, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = '#9c782c'; g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy - 36, 78, Math.PI, 0, false); g.closePath(); g.stroke();
      // Railway minute track
      g.strokeStyle = '#22180c'; g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, 214, 0, Math.PI * 2); g.stroke();
      for (var m = 0; m < 60; m++) {
        var a = (m / 60) * Math.PI * 2 - Math.PI / 2;
        g.lineWidth = (m % 5 === 0) ? 3.5 : 1.4;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
        g.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
        g.stroke();
      }
      // Roman numerals
      var romans = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
      g.fillStyle = '#1e160c';
      g.font = 'bold 34px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (var h = 0; h < 12; h++) {
        var ha = (h / 12) * Math.PI * 2 - Math.PI / 2;
        g.fillText(romans[h], cx + Math.cos(ha) * 176, cy + Math.sin(ha) * 176);
      }
    }, function (g, W, H) {
      g.fillStyle = '#888888';
      g.fillRect(0, 0, W, H);
      var cx = W * 0.5, cy = H * 0.5;
      g.strokeStyle = '#383838'; g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, 232, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 214, 0, Math.PI * 2); g.stroke();
    }, 1, 1, true);
  }

  /* ---- 1Q. Shimmering Loch Water (512x512) ---- */
  function buildLochWaterPair(T) {
    return makePair(T, 33919, function (g, W, H, R) {
      var cx = W * 0.5, cy = H * 0.5;
      var rg = g.createRadialGradient(cx, cy, 20, cx, cy, W * 0.55);
      rg.addColorStop(0, '#58b4e6');
      rg.addColorStop(0.6, '#2e82be');
      rg.addColorStop(1, '#1a5284');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
      for (var r = 36; r < 240; r += 26) {
        g.strokeStyle = 'rgba(210,245,255,0.34)';
        g.lineWidth = 2.6;
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      }
      for (var c = 0; c < 120; c++) {
        g.strokeStyle = 'rgba(235,252,255,0.28)';
        g.lineWidth = 1.6;
        var x = R() * W, y = R() * H;
        g.beginPath(); g.arc(x, y, 8 + R() * 18, 0, Math.PI * 1.4); g.stroke();
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      var cx = W * 0.5, cy = H * 0.5;
      for (var r = 36; r < 240; r += 26) {
        g.strokeStyle = '#c8c8c8'; g.lineWidth = 5;
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      }
    }, 1, 1, false);
  }

  /* ---- 1R. Cracked Incandescent Lava Crust (512x512) ---- */
  function buildLavaCrustPair(T) {
    return makePair(T, 33920, function (g, W, H, R) {
      g.fillStyle = '#ff6a14';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 42; i++) {
        var cx = R() * W, cy = R() * H, rad = 22 + R() * 44;
        g.fillStyle = R() > 0.3 ? '#2c1710' : '#4a1d10';
        g.beginPath();
        for (var v = 0; v < 6; v++) {
          var a = (v / 6) * Math.PI * 2 + R() * 0.3;
          var rr = rad * (0.7 + R() * 0.4);
          if (v === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath();
        g.fill();
      }
      // Incandescent bright magma veins
      for (var k = 0; k < 28; k++) {
        g.strokeStyle = k % 2 === 0 ? '#fff08a' : '#ff9a22';
        g.lineWidth = 3.2;
        g.beginPath();
        var x = R() * W, y = R() * H;
        g.moveTo(x, y);
        for (var s = 0; s < 4; s++) {
          x += (R() - 0.5) * 110;
          y += (R() - 0.5) * 110;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#383838';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 42; i++) {
        g.fillStyle = '#b8b8b8';
        g.beginPath(); g.arc(R() * W, R() * H, 22 + R() * 36, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1, false);
  }

  /* ---- 1S. Element 115 Glowing Cyan-Violet Energy (512x512) ---- */
  function buildE115Pair(T) {
    return makePair(T, 33921, function (g, W, H, R) {
      var cx = W * 0.5, cy = H * 0.5;
      var rg = g.createRadialGradient(cx, cy, 12, cx, cy, W * 0.55);
      rg.addColorStop(0, '#c8ffff');
      rg.addColorStop(0.45, '#38d8ff');
      rg.addColorStop(0.8, '#6a42e8');
      rg.addColorStop(1, '#261458');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 36; i++) {
        var a = (i / 36) * Math.PI * 2;
        g.strokeStyle = i % 2 === 0 ? 'rgba(210,255,255,0.65)' : 'rgba(180,120,255,0.52)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
        g.lineTo(cx + Math.cos(a + 0.4) * (120 + R() * 120), cy + Math.sin(a + 0.4) * (120 + R() * 120));
        g.stroke();
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      var cx = W * 0.5, cy = H * 0.5;
      for (var r = 30; r < 230; r += 32) {
        g.strokeStyle = '#d4d4d4'; g.lineWidth = 4;
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      }
    }, 1, 1, false);
  }

  /* ---- 1T. Cork Stopper, Wax Seal, Beeswax & Swirling Apothecary Liquid (512x512) ---- */
  function buildCorkPair(T) {
    return makePair(T, 33922, function (g, W, H, R) {
      g.fillStyle = '#a87d4c';
      g.fillRect(0, 0, W, H);
      for (var p = 0; p < 1800; p++) {
        g.fillStyle = R() > 0.5 ? 'rgba(66,42,20,0.42)' : 'rgba(220,186,132,0.28)';
        g.fillRect(R() * W, R() * H, 2 + R() * 7, 1.5 + R() * 3);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#888888';
      g.fillRect(0, 0, W, H);
      for (var p = 0; p < 1200; p++) {
        g.fillStyle = R() > 0.6 ? '#424242' : '#aaaaaa';
        g.fillRect(R() * W, R() * H, 3 + R() * 6, 2 + R() * 3);
      }
    }, 1, 1, false);
  }

  function buildWaxSealPair(T) {
    return makePair(T, 33923, function (g, W, H) {
      var cx = W * 0.5, cy = H * 0.5;
      g.fillStyle = '#8f1b1b';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#c8342a'; g.lineWidth = 18;
      g.beginPath(); g.arc(cx, cy, 180, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#520c0c'; g.lineWidth = 10;
      g.beginPath(); g.arc(cx, cy, 148, 0, Math.PI * 2); g.stroke();
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#d4d4d4'; g.lineWidth = 22;
      g.beginPath(); g.arc(W * 0.5, H * 0.5, 180, 0, Math.PI * 2); g.stroke();
    }, 1, 1, false);
  }

  function buildBeeswaxPair(T) {
    return makePair(T, 33924, function (g, W, H, R) {
      g.fillStyle = '#efe2c0';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 6) {
        g.fillStyle = R() > 0.5 ? 'rgba(255,250,235,0.28)' : 'rgba(176,148,96,0.20)';
        g.fillRect(x, 0, 5, H);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 8) {
        g.fillStyle = R() > 0.5 ? '#969696' : '#6c6c6c';
        g.fillRect(x, 0, 6, H);
      }
    }, 1, 1, false);
  }

  function buildFlaskLiquidPair(T, seed, c0, c1, c2) {
    return makePair(T, seed, function (g, W, H, R) {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, c0);
      gr.addColorStop(0.55, c1);
      gr.addColorStop(1, c2);
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 14) {
        g.strokeStyle = 'rgba(255,255,255,0.34)';
        g.lineWidth = 3.2;
        g.beginPath();
        for (var x = 0; x <= W; x += 16) {
          var dy = Math.sin(x * 0.03 + y * 0.05) * 14;
          if (x === 0) g.moveTo(x, y + dy);
          else g.lineTo(x, y + dy);
        }
        g.stroke();
      }
      for (var b = 0; b < 90; b++) {
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 5, 0, Math.PI * 2); g.fill();
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 18) {
        g.strokeStyle = '#bcbcbc'; g.lineWidth = 4;
        g.beginPath();
        for (var x = 0; x <= W; x += 16) {
          var dy = Math.sin(x * 0.03 + y * 0.05) * 14;
          if (x === 0) g.moveTo(x, y + dy);
          else g.lineTo(x, y + dy);
        }
        g.stroke();
      }
    }, 1, 1, false);
  }

  /* ===================== 2. LAZY MATERIAL CACHE (anisotropy = 4, __mcSkip = 1) ===================== */
  var MAT_CACHE = Object.create(null);

  function mkMat(T, pair, opts) {
    var cfg = {
      color: opts.color !== undefined ? opts.color : 0xffffff,
      map: pair.map,
      bumpMap: pair.bump,
      bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.012,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.15
    };
    if (opts.emissive !== undefined) cfg.emissive = opts.emissive;
    if (opts.emissiveIntensity !== undefined) cfg.emissiveIntensity = opts.emissiveIntensity;
    if (opts.transparent) {
      cfg.transparent = true;
      cfg.opacity = opts.opacity !== undefined ? opts.opacity : 0.5;
      if (opts.depthWrite !== undefined) cfg.depthWrite = opts.depthWrite;
    }
    if (opts.side !== undefined) cfg.side = opts.side;
    var m = new T.MeshStandardMaterial(cfg);
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    m.userData.__specialUhd339Mat = 1;
    return m;
  }

  function getMat(T, key) {
    if (MAT_CACHE[key]) return MAT_CACHE[key];
    var m = null;
    if (key === 'wroughtIron') {
      m = mkMat(T, buildWroughtIronPair(T), { color: 0xb8c0cc, roughness: 0.46, metalness: 0.72, bumpScale: 0.016 });
    } else if (key === 'wroughtIronLight') {
      m = mkMat(T, buildWroughtIronPair(T), { color: 0xd6dee8, roughness: 0.36, metalness: 0.78, bumpScale: 0.014 });
    } else if (key === 'antiqueBrass') {
      m = mkMat(T, buildAntiqueBrassPair(T), { color: 0xf4dca0, roughness: 0.28, metalness: 0.84, bumpScale: 0.012 });
    } else if (key === 'gallifreyBrass') {
      m = mkMat(T, buildGallifreyBrassPair(T), { color: 0xffe8a8, roughness: 0.22, metalness: 0.88, emissive: 0x0c2630, emissiveIntensity: 0.35, bumpScale: 0.018 });
    } else if (key === 'quartzCrystal') {
      m = mkMat(T, buildQuartzPair(T), { color: 0xfff5d8, roughness: 0.14, metalness: 0.12, emissive: 0xd8a848, emissiveIntensity: 0.88, transparent: true, opacity: 0.70, depthWrite: false, bumpScale: 0.018 });
    } else if (key === 'lanternGlass') {
      m = mkMat(T, buildGlassPair(T), { color: 0xfff0cc, roughness: 0.10, metalness: 0.15, emissive: 0x906420, emissiveIntensity: 0.28, transparent: true, opacity: 0.34, depthWrite: false, bumpScale: 0.008 });
    } else if (key === 'crystalGlass') {
      m = mkMat(T, buildGlassPair(T), { color: 0xeaf6ff, roughness: 0.08, metalness: 0.18, transparent: true, opacity: 0.32, depthWrite: false, bumpScale: 0.008 });
    } else if (key === 'flaskGlass') {
      m = mkMat(T, buildGlassPair(T), { color: 0xe8f6ff, roughness: 0.09, metalness: 0.16, transparent: true, opacity: 0.40, depthWrite: false, bumpScale: 0.012 });
    } else if (key === 'yewWood') {
      m = mkMat(T, buildYewWoodPair(T), { color: 0xf2d2b0, roughness: 0.56, metalness: 0.06, bumpScale: 0.018 });
    } else if (key === 'hornNock') {
      m = mkMat(T, buildHornPair(T), { color: 0xe6d4bc, roughness: 0.28, metalness: 0.14, bumpScale: 0.012 });
    } else if (key === 'stitchedLeather') {
      m = mkMat(T, buildStitchedLeatherPair(T), { color: 0xe6ccb0, roughness: 0.76, metalness: 0.04, bumpScale: 0.022 });
    } else if (key === 'braidedLinen') {
      m = mkMat(T, buildBraidedLinenPair(T), { color: 0xf4ecd8, roughness: 0.82, metalness: 0.02, bumpScale: 0.018 });
    } else if (key === 'featherVane') {
      m = mkMat(T, buildFeatherVanePair(T), { color: 0xffffff, roughness: 0.74, metalness: 0.02, bumpScale: 0.016, side: T.DoubleSide });
    } else if (key === 'flutedSteel') {
      m = mkMat(T, buildFlutedSteelPair(T, false), { color: 0xe6edf5, roughness: 0.26, metalness: 0.86, bumpScale: 0.016 });
    } else if (key === 'brightSteel') {
      m = mkMat(T, buildFlutedSteelPair(T, true), { color: 0xf4f8fc, roughness: 0.18, metalness: 0.90, bumpScale: 0.014 });
    } else if (key === 'oakPlank') {
      m = mkMat(T, buildOakPlankPair(T, 33913, false), { color: 0xf0d8bc, roughness: 0.68, metalness: 0.04, bumpScale: 0.022 });
    } else if (key === 'oakStave') {
      m = mkMat(T, buildOakPlankPair(T, 33925, true), { color: 0xecd2b4, roughness: 0.68, metalness: 0.04, bumpScale: 0.024, side: T.DoubleSide });
    } else if (key === 'saltireBlue') {
      m = mkMat(T, buildSaltirePaintPair(T, false), { color: 0xffffff, roughness: 0.62, metalness: 0.06, bumpScale: 0.014 });
    } else if (key === 'saltireWhite') {
      m = mkMat(T, buildSaltirePaintPair(T, true), { color: 0xffffff, roughness: 0.62, metalness: 0.04, bumpScale: 0.014 });
    } else if (key === 'celticLeather') {
      m = mkMat(T, buildCelticLeatherPair(T), { color: 0xf0d6be, roughness: 0.68, metalness: 0.08, bumpScale: 0.028 });
    } else if (key === 'compassDial') {
      m = mkMat(T, buildCompassDialPair(T), { color: 0xffffff, roughness: 0.36, metalness: 0.14, bumpScale: 0.010 });
    } else if (key === 'clockDial') {
      m = mkMat(T, buildClockDialPair(T), { color: 0xffffff, roughness: 0.34, metalness: 0.16, bumpScale: 0.010 });
    } else if (key === 'lochWater') {
      m = mkMat(T, buildLochWaterPair(T), { color: 0xd8f4ff, roughness: 0.10, metalness: 0.18, transparent: true, opacity: 0.86, bumpScale: 0.016 });
    } else if (key === 'lavaCrust') {
      m = mkMat(T, buildLavaCrustPair(T), { color: 0xffffff, roughness: 0.35, metalness: 0.08, emissive: 0xff5a12, emissiveIntensity: 0.85, bumpScale: 0.024 });
    } else if (key === 'e115Energy') {
      m = mkMat(T, buildE115Pair(T), { color: 0xffffff, roughness: 0.16, metalness: 0.24, emissive: 0x38d8ff, emissiveIntensity: 0.92, bumpScale: 0.018 });
    } else if (key === 'corkStopper') {
      m = mkMat(T, buildCorkPair(T), { color: 0xf0d8bc, roughness: 0.88, metalness: 0.02, bumpScale: 0.022 });
    } else if (key === 'waxSeal') {
      m = mkMat(T, buildWaxSealPair(T), { color: 0xffffff, roughness: 0.36, metalness: 0.08, bumpScale: 0.020 });
    } else if (key === 'beeswax') {
      m = mkMat(T, buildBeeswaxPair(T), { color: 0xfff6e2, roughness: 0.56, metalness: 0.02, emissive: 0x2a1d08, emissiveIntensity: 0.35, bumpScale: 0.012 });
    } else if (key === 'crimsonNeedle') {
      m = mkMat(T, buildWaxSealPair(T), { color: 0xff3b28, roughness: 0.26, metalness: 0.45, emissive: 0x380804, emissiveIntensity: 0.35, bumpScale: 0.008 });
    } else if (key === 'cyanGlint') {
      m = mkMat(T, buildE115Pair(T), { color: 0x9ef6ff, roughness: 0.14, metalness: 0.40, emissive: 0x1ea8e8, emissiveIntensity: 0.90, bumpScale: 0.010 });
    } else if (key === 'flaskLiq_xp') {
      m = mkMat(T, buildFlaskLiquidPair(T, 33930, '#e8ff68', '#54e84c', '#1c9638'), { color: 0xffffff, roughness: 0.14, metalness: 0.12, emissive: 0x58dc42, emissiveIntensity: 0.78, bumpScale: 0.014 });
    } else if (key === 'flaskLiq_crimson') {
      m = mkMat(T, buildFlaskLiquidPair(T, 33931, '#ff7a6a', '#e62438', '#7c0c1c'), { color: 0xffffff, roughness: 0.14, metalness: 0.12, emissive: 0xd61e32, emissiveIntensity: 0.72, bumpScale: 0.014 });
    } else if (key === 'flaskLiq_azure') {
      m = mkMat(T, buildFlaskLiquidPair(T, 33932, '#9cf4ff', '#2898f0', '#103e96'), { color: 0xffffff, roughness: 0.14, metalness: 0.12, emissive: 0x268ce8, emissiveIntensity: 0.74, bumpScale: 0.014 });
    } else if (key === 'flaskLiq_violet') {
      m = mkMat(T, buildFlaskLiquidPair(T, 33933, '#e8a2ff', '#8e38e8', '#3c1482'), { color: 0xffffff, roughness: 0.14, metalness: 0.12, emissive: 0x8232dc, emissiveIntensity: 0.74, bumpScale: 0.014 });
    } else if (key === 'flaskLiq_amber') {
      m = mkMat(T, buildFlaskLiquidPair(T, 33934, '#fff098', '#f0a420', '#964808'), { color: 0xffffff, roughness: 0.14, metalness: 0.12, emissive: 0xd88814, emissiveIntensity: 0.72, bumpScale: 0.014 });
    } else {
      m = getMat(T, 'antiqueBrass');
    }
    MAT_CACHE[key] = m;
    return m;
  }

  /* ===================== 3. BOX / PLANAR UV GENERATOR FOR MERGED fpProps GEOS ===================== */
  function ensureBoxUVs(T, geo, scale, planarZ) {
    if (!geo || !geo.attributes || !geo.attributes.position) return;
    if (geo.attributes.uv) return;
    var pos = geo.attributes.position;
    var nor = geo.attributes.normal;
    var count = pos.count;
    var uvs = new Float32Array(count * 2);
    var sc = scale || 4.0;
    for (var i = 0; i < count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (planarZ) {
        uvs[i * 2] = x * sc + 0.5;
        uvs[i * 2 + 1] = y * sc + 0.5;
      } else {
        var nx = nor ? Math.abs(nor.getX(i)) : 0;
        var ny = nor ? Math.abs(nor.getY(i)) : 0;
        var nz = nor ? Math.abs(nor.getZ(i)) : 1;
        if (nz >= nx && nz >= ny) {
          uvs[i * 2] = x * sc + 0.5;
          uvs[i * 2 + 1] = y * sc + 0.5;
        } else if (nx >= ny && nx >= nz) {
          uvs[i * 2] = z * sc + 0.5;
          uvs[i * 2 + 1] = y * sc + 0.5;
        } else {
          uvs[i * 2] = x * sc + 0.5;
          uvs[i * 2 + 1] = z * sc + 0.5;
        }
      }
    }
    geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  }

  /* ===================== 4. SHARED ACCENT GEOMETRIES ===================== */
  var GEO_CACHE = null;
  function getAccentGeos(T) {
    if (GEO_CACHE) return GEO_CACHE;
    GEO_CACHE = {
      lanternCapRing: new T.TorusGeometry(0.020, 0.0032, 6, 16),
      lanternClasp: new T.BoxGeometry(0.008, 0.014, 0.008),
      lanternInnerRing: new T.TorusGeometry(0.024, 0.0022, 6, 16),
      bowCollar: new T.TorusGeometry(0.0145, 0.0026, 6, 14),
      bowArrowRest: new T.TorusGeometry(0.011, 0.0020, 6, 12),
      xbowPlate: new T.BoxGeometry(0.036, 0.006, 0.048),
      rivet: new T.SphereGeometry(0.0036, 6, 5),
      shieldBossRing: new T.TorusGeometry(0.0265, 0.0028, 6, 18),
      targeUmboRing: new T.TorusGeometry(0.0345, 0.0030, 6, 20),
      bucketRimLip: new T.TorusGeometry(0.0825, 0.0042, 6, 18),
      bucketRivet: new T.SphereGeometry(0.0040, 6, 5)
    };
    return GEO_CACHE;
  }

  function addMesh(T, parent, geo, mat, x, y, z, rx, ry, rz) {
    var m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = false;
    m.receiveShadow = false;
    m.frustumCulled = false;
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    m.userData.__specialUhd339Accent = 1;
    parent.add(m);
    return m;
  }

  /* ===================== 5. IN-PLACE UPGRADES (STRICT minY DELTA = 0.000000) ===================== */

  /* ---- 5A. Quartz Lantern (216, fpProps_lantern) ---- */
  function upgradeLanternGroup(T, grp) {
    if (!grp || !grp.children || (grp.userData && grp.userData.__specialUhd339)) return false;
    var mapBySuffix = {
      iron: 'wroughtIron',
      ironLight: 'wroughtIronLight',
      brass: 'antiqueBrass',
      brassBright: 'antiqueBrass',
      glass: 'lanternGlass',
      quartz: 'quartzCrystal',
      candle: 'beeswax'
    };
    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh) continue;
      var suf = ch.name ? ch.name.replace(/^fpProps_lantern_/, '') : '';
      var mk = mapBySuffix[suf];
      if (!mk) continue;
      ensureBoxUVs(T, ch.geometry, 8.0, false);
      ch.material = getMat(T, mk);
      if (suf === 'glass' || suf === 'quartz') ch.renderOrder = 5;
    }
    // Fine beveled 3D trim strictly within existing Y bounds (original base feet go to y = -0.083)
    var G = getAccentGeos(T);
    var mBrass = getMat(T, 'antiqueBrass');
    var PI = Math.PI;
    addMesh(T, grp, G.lanternCapRing, mBrass, 0, 0.068, 0, PI / 2, 0, 0);
    addMesh(T, grp, G.lanternInnerRing, mBrass, 0, -0.014, 0, PI / 2, 0, 0);
    addMesh(T, grp, G.lanternClasp, mBrass,  0.041, 0.036,  0.041);
    addMesh(T, grp, G.lanternClasp, mBrass, -0.041, 0.036,  0.041);
    addMesh(T, grp, G.lanternClasp, mBrass,  0.041, 0.036, -0.041);
    addMesh(T, grp, G.lanternClasp, mBrass, -0.041, 0.036, -0.041);

    if (!grp.userData) grp.userData = {};
    grp.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.lantern++;
    return true;
  }

  /* ---- 5B. Shields (224 Wooden Saltire, 225 Fluted Iron, 186 Highland Targe) ---- */
  function upgradeShieldGroup(T, grp, variant) {
    if (!grp || !grp.children || (grp.userData && grp.userData.__specialUhd339)) return false;
    var prefix = 'fpProps_shield_' + variant + '_';
    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh) continue;
      var suf = ch.name ? ch.name.replace(prefix, '') : '';
      var mk = '';
      var planar = false;
      var uvScale = 4.4;
      if (variant === 'targe') {
        if (suf === 'hide') { mk = 'celticLeather'; planar = true; uvScale = 4.6; }
        else if (suf === 'hideDark' || suf === 'leatherEdge' || suf === 'leather') { mk = 'stitchedLeather'; uvScale = 6.0; }
        else if (suf === 'brass' || suf === 'brassBright') { mk = 'antiqueBrass'; uvScale = 8.0; }
        else if (suf === 'steelBright') { mk = 'brightSteel'; uvScale = 8.0; }
        else if (suf === 'woodDark') { mk = 'oakPlank'; uvScale = 6.0; }
        else if (suf === 'stitch') { mk = 'braidedLinen'; uvScale = 10.0; }
      } else if (variant === 'iron') {
        if (suf === 'steel') { mk = 'flutedSteel'; planar = true; uvScale = 4.4; }
        else if (suf === 'steelBright') { mk = 'brightSteel'; uvScale = 6.0; }
        else if (suf === 'ironLight' || suf === 'iron') { mk = 'wroughtIronLight'; uvScale = 6.0; }
        else if (suf === 'brass' || suf === 'brassBright') { mk = 'antiqueBrass'; uvScale = 8.0; }
        else if (suf === 'woodDark') { mk = 'oakPlank'; uvScale = 6.0; }
      } else {
        if (suf === 'plank' || suf === 'plankAlt' || suf === 'woodDark') { mk = 'oakPlank'; planar = true; uvScale = 4.8; }
        else if (suf === 'paint') { mk = 'saltireBlue'; planar = true; uvScale = 5.0; }
        else if (suf === 'paintW') { mk = 'saltireWhite'; planar = true; uvScale = 5.0; }
        else if (suf === 'iron' || suf === 'ironLight') { mk = 'wroughtIron'; uvScale = 7.0; }
        else if (suf === 'brass' || suf === 'brassBright') { mk = 'antiqueBrass'; uvScale = 8.0; }
        else if (suf === 'leatherEdge' || suf === 'leather') { mk = 'stitchedLeather'; uvScale = 6.0; }
      }
      if (!mk) continue;
      ensureBoxUVs(T, ch.geometry, uvScale, planar);
      ch.material = getMat(T, mk);
    }
    // Fine beveled 3D centre boss collar (strictly at y = 0 / 0.006, well inside existing minY!)
    var G = getAccentGeos(T);
    if (variant === 'targe') {
      addMesh(T, grp, G.targeUmboRing, getMat(T, 'antiqueBrass'), 0, 0, 0.012);
    } else if (variant === 'iron') {
      addMesh(T, grp, G.shieldBossRing, getMat(T, 'antiqueBrass'), 0, 0.006, 0.013);
    } else {
      addMesh(T, grp, G.shieldBossRing, getMat(T, 'wroughtIronLight'), 0, 0.006, 0.013);
    }

    if (!grp.userData) grp.userData = {};
    grp.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.shield++;
    return true;
  }

  /* ---- 5C. Highland Longbow & Crossbow (fpGear336_bow_yew, fpGear336_crossbow_yew) ---- */
  function upgradeBowGroup(T, grp, isCrossbow) {
    if (!grp || !grp.children || (grp.userData && grp.userData.__specialUhd339)) return false;
    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh || !ch.material) continue;
      var col = ch.material.color ? ch.material.color.getHex() : 0xffffff;
      var r = (col >> 16) & 255, g = (col >> 8) & 255, b = col & 255;
      var geoType = (ch.geometry && ch.geometry.type) ? ch.geometry.type : '';
      var py = ch.position ? ch.position.y : 0;

      // Classify existing mesh role cleanly by color / geometry / position
      if (r > 180 && g > 170 && b > 140 && (geoType === 'CylinderGeometry' || geoType === 'BoxGeometry') && Math.abs(py) < 0.06) {
        ch.material = getMat(T, 'braidedLinen');
      } else if (r > 175 && g < 85 && b < 75) {
        ch.material = getMat(T, 'featherVane');
      } else if (r > 190 && g > 180 && b > 165 && geoType === 'BoxGeometry') {
        ch.material = getMat(T, 'featherVane');
      } else if (r < 95 && g < 65 && b < 48 && Math.abs(py) < 0.08) {
        ch.material = getMat(T, 'stitchedLeather');
      } else if (geoType === 'ConeGeometry' && Math.abs(py) > 0.24) {
        ch.material = getMat(T, 'hornNock');
      } else if (Math.abs(r - b) < 24 && r > 90) {
        ch.material = getMat(T, 'flutedSteel');
      } else if (Math.abs(r - b) < 24 && r <= 90) {
        ch.material = getMat(T, 'wroughtIron');
      } else if (r > 160 && g > 120 && b < 90) {
        ch.material = getMat(T, 'antiqueBrass');
      } else {
        ch.material = getMat(T, 'yewWood');
      }
    }

    var G = getAccentGeos(T);
    var mBrass = getMat(T, 'antiqueBrass');
    var PI = Math.PI;
    if (isCrossbow) {
      addMesh(T, grp, G.xbowPlate, mBrass, 0, 0.014, -0.06);
      addMesh(T, grp, G.rivet, mBrass, -0.018, 0.014, -0.08);
      addMesh(T, grp, G.rivet, mBrass,  0.018, 0.014, -0.08);
    } else {
      addMesh(T, grp, G.bowCollar, mBrass, 0, 0.056, 0, PI / 2, 0, 0);
      addMesh(T, grp, G.bowCollar, mBrass, 0, -0.056, 0, PI / 2, 0, 0);
      addMesh(T, grp, G.bowArrowRest, mBrass, 0.016, 0.036, -0.010, 0, PI / 2, 0);
    }

    if (!grp.userData) grp.userData = {};
    grp.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    if (isCrossbow) U.byKind.crossbow++;
    else U.byKind.bow++;
    return true;
  }

  /* ---- 5D. Coopered Buckets (39 Empty, 48 Water, 201 Lava, 391 Element 115) ---- */
  function upgradeBucketGroup(T, grp, fill) {
    if (!grp || !grp.children || (grp.userData && grp.userData.__specialUhd339)) return false;
    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh || !ch.material) continue;
      var geoType = (ch.geometry && ch.geometry.type) ? ch.geometry.type : '';
      var py = ch.position ? ch.position.y : 0;
      if (geoType === 'TorusGeometry') {
        ch.material = getMat(T, 'wroughtIron');
      } else if (geoType === 'CylinderGeometry') {
        if (py > -0.105 && fill !== 'empty') {
          if (fill === 'water') ch.material = getMat(T, 'lochWater');
          else if (fill === 'lava') ch.material = getMat(T, 'lavaCrust');
          else if (fill === 'e115') ch.material = getMat(T, 'e115Energy');
          else ch.material = getMat(T, 'oakStave');
        } else {
          ch.material = getMat(T, 'oakStave');
        }
      }
    }
    // Fine beveled 3D trim strictly above bottom (bucket base goes to y = -0.217)
    var G = getAccentGeos(T);
    var mIron = getMat(T, 'wroughtIronLight');
    var mBrass = getMat(T, 'antiqueBrass');
    var PI = Math.PI;
    addMesh(T, grp, G.bucketRimLip, mIron, 0, -0.070, -0.02, PI / 2, 0, 0);
    for (var r = 0; r < 6; r++) {
      var a = (r / 6) * PI * 2;
      addMesh(T, grp, G.bucketRivet, mBrass, Math.cos(a) * 0.082, -0.092, -0.02 + Math.sin(a) * 0.082);
      addMesh(T, grp, G.bucketRivet, mBrass, Math.cos(a) * 0.072, -0.184, -0.02 + Math.sin(a) * 0.072);
    }

    if (!grp.userData) grp.userData = {};
    grp.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.bucket++;
    return true;
  }

  /* ===================== 6. SCULPTED 1P SPECIAL MODELS (MOUNTED IN vm333_gripR) ===================== */

  /* ---- 6A. Brass Pocket Compass ---- */
  function buildCompassModel(T) {
    var g = new T.Group();
    g.name = 'sp339_compass';
    var PI = Math.PI;
    var mBrass = getMat(T, 'antiqueBrass');
    var mDial = getMat(T, 'compassDial');
    var mGlass = getMat(T, 'crystalGlass');
    var mRed = getMat(T, 'crimsonNeedle');
    var mSteel = getMat(T, 'brightSteel');

    // Stepped beveled antique brass pocket body
    addMesh(T, g, new T.CylinderGeometry(0.056, 0.052, 0.018, 24), mBrass, 0, 0, 0, PI / 2, 0, 0);
    addMesh(T, g, new T.TorusGeometry(0.056, 0.0052, 8, 24), mBrass, 0, 0, 0.009);
    addMesh(T, g, new T.TorusGeometry(0.051, 0.0032, 6, 24), mBrass, 0, 0, -0.009);
    // Engraved 512x512 compass rose dial face
    addMesh(T, g, new T.CircleGeometry(0.050, 24), mDial, 0, 0, 0.010);
    // Sculpted crimson north needle + steel south counterweight + central brass pin
    addMesh(T, g, new T.ConeGeometry(0.0062, 0.036, 4), mRed, 0, 0.018, 0.0125);
    addMesh(T, g, new T.ConeGeometry(0.0054, 0.030, 4), mSteel, 0, -0.015, 0.0125, PI, 0, 0);
    addMesh(T, g, new T.CylinderGeometry(0.0055, 0.0055, 0.005, 10), mBrass, 0, 0, 0.013, PI / 2, 0, 0);
    // Domed watch crystal cover glass
    addMesh(T, g, new T.CircleGeometry(0.051, 24), mGlass, 0, 0, 0.0155);
    // Top lanyard stem & brass bow ring + hinged bevel clasp
    addMesh(T, g, new T.CylinderGeometry(0.0065, 0.0080, 0.016, 10), mBrass, 0, 0.062, 0);
    addMesh(T, g, new T.TorusGeometry(0.014, 0.0030, 6, 16), mBrass, 0, 0.078, 0);
    addMesh(T, g, new T.BoxGeometry(0.012, 0.016, 0.014), mBrass, -0.058, 0, 0);

    g.position.set(0.002, 0.032, -0.018);
    g.rotation.set(-0.36, -0.18, 0.06);
    g.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.compass++;
    return g;
  }

  /* ---- 6B. Antique Highland Brass Pocket Clock ---- */
  function buildClockModel(T) {
    var g = new T.Group();
    g.name = 'sp339_clock';
    var PI = Math.PI;
    var mBrass = getMat(T, 'antiqueBrass');
    var mDial = getMat(T, 'clockDial');
    var mGlass = getMat(T, 'crystalGlass');
    var mSteel = getMat(T, 'brightSteel');

    // Stepped beveled antique brass case
    addMesh(T, g, new T.CylinderGeometry(0.058, 0.054, 0.020, 24), mBrass, 0, 0, 0, PI / 2, 0, 0);
    addMesh(T, g, new T.TorusGeometry(0.058, 0.0056, 8, 24), mBrass, 0, 0, 0.010);
    addMesh(T, g, new T.TorusGeometry(0.053, 0.0036, 6, 24), mBrass, 0, 0, -0.010);
    // Roman numeral + day/night sky 512x512 face
    addMesh(T, g, new T.CircleGeometry(0.052, 24), mDial, 0, 0, 0.011);
    // Blued-steel hour & minute hands + central pin
    addMesh(T, g, new T.BoxGeometry(0.0044, 0.028, 0.0022), mSteel, 0.009, 0.008, 0.0135, 0, 0, -0.78);
    addMesh(T, g, new T.BoxGeometry(0.0034, 0.040, 0.0022), mSteel, -0.008, 0.015, 0.0145, 0, 0, 0.42);
    addMesh(T, g, new T.CylinderGeometry(0.0050, 0.0050, 0.005, 10), mBrass, 0, 0, 0.0145, PI / 2, 0, 0);
    // Domed watch glass
    addMesh(T, g, new T.CircleGeometry(0.053, 24), mGlass, 0, 0, 0.0165);
    // Knurled winding crown & top bow ring
    addMesh(T, g, new T.CylinderGeometry(0.0095, 0.0075, 0.015, 12), mBrass, 0, 0.064, 0);
    addMesh(T, g, new T.TorusGeometry(0.016, 0.0032, 6, 16), mBrass, 0, 0.080, 0);

    g.position.set(0.002, 0.032, -0.018);
    g.rotation.set(-0.36, -0.18, 0.06);
    g.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.clock++;
    return g;
  }

  /* ---- 6C. Gallifreyan-Etched Brass TARDIS Key (905 / IT.TBKEY) ---- */
  function buildTardisKeyModel(T) {
    var g = new T.Group();
    g.name = 'sp339_tardis_key';
    var PI = Math.PI;
    var mKey = getMat(T, 'gallifreyBrass');
    var mBrass = getMat(T, 'antiqueBrass');
    var mGlint = getMat(T, 'cyanGlint');

    // Ornate engraved Yale-style bow/head centered cleanly in closed fist grip
    addMesh(T, g, new T.CylinderGeometry(0.034, 0.034, 0.0085, 16), mKey, 0, -0.006, 0, PI / 2, 0, 0);
    addMesh(T, g, new T.TorusGeometry(0.034, 0.0044, 8, 20), mBrass, 0, -0.006, 0);
    // Chamfered keychain eyelet at base of bow
    addMesh(T, g, new T.TorusGeometry(0.010, 0.0026, 6, 14), mBrass, 0, -0.044, 0);
    // Subtle cyan-blue temporal sheen accent ring on bow centre
    addMesh(T, g, new T.TorusGeometry(0.013, 0.0020, 6, 16), mGlint, 0, -0.006, 0.005);
    // Turned collar shoulder
    addMesh(T, g, new T.CylinderGeometry(0.011, 0.013, 0.016, 12), mBrass, 0, 0.034, 0);
    // Fluted Yale key blade extending forward/upward from fist
    addMesh(T, g, new T.BoxGeometry(0.012, 0.118, 0.0055), mKey, 0, 0.098, 0);
    addMesh(T, g, new T.BoxGeometry(0.0038, 0.112, 0.0072), mBrass, -0.003, 0.098, 0);
    // Milled Yale blade teeth along bit edge
    var teeth = [
      [0.010, 0.060, 0.012],
      [0.013, 0.078, 0.010],
      [0.009, 0.096, 0.012],
      [0.014, 0.116, 0.011],
      [0.011, 0.136, 0.012]
    ];
    for (var i = 0; i < teeth.length; i++) {
      addMesh(T, g, new T.BoxGeometry(teeth[i][0], teeth[i][2], 0.0050), mKey, 0.006 + teeth[i][0] * 0.4, teeth[i][1], 0);
    }
    // Beveled tip
    addMesh(T, g, new T.ConeGeometry(0.0075, 0.018, 4), mKey, 0, 0.165, 0, 0, PI / 4, 0);

    g.position.set(0.002, 0.008, -0.012);
    g.rotation.set(-0.52, -0.14, 0.08);
    g.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.tardisKey++;
    return g;
  }

  /* ---- 6D. Faceted Glass Apothecary Flask / Elixir ---- */
  function buildFlaskModel(T, variant) {
    var g = new T.Group();
    g.name = 'sp339_flask_' + variant;
    var PI = Math.PI;
    var mGlass = getMat(T, 'flaskGlass');
    var mCork = getMat(T, 'corkStopper');
    var mLeather = getMat(T, 'stitchedLeather');
    var mWax = getMat(T, 'waxSeal');
    var mBrass = getMat(T, 'antiqueBrass');

    // Faceted octagonal glass bulb + flat base + tapered neck + flared lip
    var bulb = addMesh(T, g, new T.CylinderGeometry(0.036, 0.046, 0.072, 8), mGlass, 0, -0.014, 0);
    bulb.renderOrder = 6;
    var shoulder = addMesh(T, g, new T.CylinderGeometry(0.016, 0.036, 0.026, 8), mGlass, 0, 0.035, 0);
    shoulder.renderOrder = 6;
    var neck = addMesh(T, g, new T.CylinderGeometry(0.015, 0.016, 0.036, 10), mGlass, 0, 0.064, 0);
    neck.renderOrder = 6;
    addMesh(T, g, new T.TorusGeometry(0.0175, 0.0038, 6, 14), mGlass, 0, 0.082, 0, PI / 2, 0, 0);

    // Inner luminous swirling liquid core (omitted for empty clear glass bottle)
    if (variant !== 'clear') {
      var liqKey = 'flaskLiq_' + variant;
      var mLiq = getMat(T, liqKey);
      addMesh(T, g, new T.CylinderGeometry(0.031, 0.040, 0.056, 8), mLiq, 0, -0.018, 0);
      addMesh(T, g, new T.CylinderGeometry(0.018, 0.031, 0.016, 8), mLiq, 0, 0.018, 0);
    }

    // Embossed stitched leather neck band + wax seal ring & medallion
    addMesh(T, g, new T.CylinderGeometry(0.0175, 0.0185, 0.018, 12), mLeather, 0, 0.060, 0);
    addMesh(T, g, new T.TorusGeometry(0.0185, 0.0024, 6, 14), mBrass, 0, 0.069, 0, PI / 2, 0, 0);
    addMesh(T, g, new T.TorusGeometry(0.0190, 0.0024, 6, 14), mBrass, 0, 0.051, 0, PI / 2, 0, 0);
    addMesh(T, g, new T.CylinderGeometry(0.0105, 0.0105, 0.0045, 12), mWax, 0, 0.060, 0.019, PI / 2, 0, 0);

    // Sculpted tapered cork stopper
    addMesh(T, g, new T.CylinderGeometry(0.0145, 0.0115, 0.024, 10), mCork, 0, 0.092, 0);

    g.position.set(0.000, 0.008, -0.014);
    g.rotation.set(-0.14, 0.12, -0.04);
    g.userData.__specialUhd339 = 1;
    U.upgradedCount++;
    U.byKind.flask++;
    return g;
  }

  /* ===================== 7. CLASSIFIER FOR SCULPTED SPECIAL ITEMS ===================== */
  function classifyCustomSpecial(id) {
    id = +id || 0;
    if (!id) return null;
    var nm = getName(id).toLowerCase();

    // TARDIS Key / Time Box Key (905 / IT.TBKEY)
    var isTbKey = (id === 905);
    try { if (!isTbKey && typeof IT !== 'undefined' && IT && IT.TBKEY && id === IT.TBKEY) isTbKey = true; } catch (_) {}
    if (isTbKey || nm.indexOf('time box key') >= 0 || nm.indexOf('tardis key') >= 0) {
      return { kind: 'tardisKey', key: 'tardisKey' };
    }

    // Compass
    var isCompass = false;
    try { if (typeof IT !== 'undefined' && IT && IT.COMPASS && id === IT.COMPASS) isCompass = true; } catch (_) {}
    if (isCompass || /\bcompass\b/.test(nm)) {
      return { kind: 'compass', key: 'compass' };
    }

    // Clock / Pocket Watch
    var isClock = false;
    try { if (typeof IT !== 'undefined' && IT && IT.CLOCK && id === IT.CLOCK) isClock = true; } catch (_) {}
    if (isClock || /\b(clock|pocket watch|chronometer)\b/.test(nm)) {
      return { kind: 'clock', key: 'clock' };
    }

    // Apothecary Flasks / Elixirs / Potions (479 XP Splash, 323 Glass Bottle, etc.)
    var isXp = (id === 479);
    var isGlassBottle = (id === 323);
    try {
      if (!isXp && typeof IT !== 'undefined' && IT && IT.XPPOT && id === IT.XPPOT) isXp = true;
      if (!isGlassBottle && typeof IT !== 'undefined' && IT && IT.BOTTLE && id === IT.BOTTLE) isGlassBottle = true;
    } catch (_) {}
    if (isXp) return { kind: 'flask', key: 'flask:xp', variant: 'xp' };
    if (isGlassBottle || nm === 'glass bottle' || nm === 'empty flask') return { kind: 'flask', key: 'flask:clear', variant: 'clear' };
    if (/\b(potion|elixir|flask|vial|tonic|draught|serum|remedy|antidote)\b/.test(nm)) {
      var v = 'azure';
      if (/xp|experience|emerald|speed|swift|leap|jump|vital/.test(nm)) v = 'xp';
      else if (/heal|health|regen|crimson|strength|fire|ruby/.test(nm)) v = 'crimson';
      else if (/night|invis|void|shadow|violet|arcane|mystic/.test(nm)) v = 'violet';
      else if (/gold|amber|resist|sun|light|shield/.test(nm)) v = 'amber';
      return { kind: 'flask', key: 'flask:' + v, variant: v };
    }

    return null;
  }

  /* ===================== 8. LAZY RENDER-HOOK (ZERO rAF, ZERO PER-FRAME ALLOCS) ===================== */
  var vmSceneRef = null;
  var gripRRef = null;
  var customHolder = null;
  var customCache = Object.create(null);
  var activeCustom = null;
  var lastId = -1;
  var pendingId = 0;
  var pendingTries = 0;
  var hiddenHeldRef = null;
  var prevHeldVis = true;

  function findVmGrip(sc) {
    if (sc === vmSceneRef && gripRRef) return gripRRef;
    if (sc.userData && sc.userData.__specialUhd339NotVm) return null;
    var rig = null;
    var kids = sc.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] && kids[i].name === 'glx_fp_viewmodel_333') {
        rig = kids[i];
        break;
      }
    }
    if (!rig) {
      if (!sc.userData) sc.userData = {};
      sc.userData.__specialUhd339NotVm = 1;
      return null;
    }
    var gR = rig.getObjectByName('vm333_gripR');
    if (!gR) return null;
    vmSceneRef = sc;
    gripRRef = gR;
    return gR;
  }

  function getOrBuildCustom(T, info) {
    if (customCache[info.key]) return customCache[info.key];
    var m = null;
    if (info.kind === 'compass') m = buildCompassModel(T);
    else if (info.kind === 'clock') m = buildClockModel(T);
    else if (info.kind === 'tardisKey') m = buildTardisKeyModel(T);
    else if (info.kind === 'flask') m = buildFlaskModel(T, info.variant || 'azure');
    if (m) {
      m.visible = false;
      customCache[info.key] = m;
    }
    return m;
  }

  function syncCustomModel(T, gR, id) {
    var info = classifyCustomSpecial(id);
    if (!info) {
      if (activeCustom) {
        activeCustom.visible = false;
        activeCustom = null;
      }
      return false;
    }
    if (!customHolder) {
      customHolder = new T.Group();
      customHolder.name = 'glx_special_uhd_339_holder';
      customHolder.frustumCulled = false;
      gR.add(customHolder);
    }
    var m = getOrBuildCustom(T, info);
    if (!m) return false;
    if (m.parent !== customHolder) customHolder.add(m);
    if (activeCustom !== m) {
      if (activeCustom) activeCustom.visible = false;
      activeCustom = m;
      m.visible = true;
    }
    return true;
  }

  function tryUpgradeActive(T, gR, id) {
    // 1) Check sculpted custom special models (Compass, Clock, TARDIS Key, Apothecary Flasks)
    if (syncCustomModel(T, gR, id)) return true;

    // 2) Scan direct children of vm333_gripR (O(children), zero scene.traverse!)
    var ch = gR.children;
    for (var i = 0; i < ch.length; i++) {
      var node = ch[i];
      if (!node) continue;
      var nm = node.name || '';

      // Quartz Lantern (fpProps_lantern)
      if (nm === 'fpProps_lantern' && node.visible) {
        if (node.userData && node.userData.__specialUhd339) return true;
        upgradeLanternGroup(T, node);
        return true;
      }

      // Shields (fpProps_shield_wood, fpProps_shield_iron, fpProps_shield_targe)
      if (nm.indexOf('fpProps_shield_') === 0 && node.visible) {
        if (node.userData && node.userData.__specialUhd339) return true;
        var variant = nm.slice('fpProps_shield_'.length);
        upgradeShieldGroup(T, node, variant);
        return true;
      }

      // Bow, Crossbow & Buckets inside glx_fp_gear_336_holder
      if (nm === 'glx_fp_gear_336_holder' && node.children) {
        for (var j = 0; j < node.children.length; j++) {
          var gc = node.children[j];
          if (!gc || !gc.visible || !gc.name) continue;
          if (gc.name === 'fpGear336_bow_yew') {
            if (gc.userData && gc.userData.__specialUhd339) return true;
            upgradeBowGroup(T, gc, false);
            return true;
          }
          if (gc.name === 'fpGear336_crossbow_yew') {
            if (gc.userData && gc.userData.__specialUhd339) return true;
            upgradeBowGroup(T, gc, true);
            return true;
          }
          if (gc.name.indexOf('fpGear336_bucket_') === 0) {
            if (gc.userData && gc.userData.__specialUhd339) return true;
            upgradeBucketGroup(T, gc, gc.name.slice('fpGear336_bucket_'.length));
            return true;
          }
        }
      }
    }

    // Stop retrying immediately if current item ID is not one of our target special items
    var nmL = getName(id).toLowerCase();
    var isTarget = (
      id === 216 || id === 224 || id === 225 || id === 186 ||
      id === 39 || id === 48 || id === 201 || id === 391 ||
      nmL.indexOf('lantern') >= 0 || nmL.indexOf('shield') >= 0 || nmL.indexOf('targe') >= 0 ||
      nmL.indexOf('bucket') >= 0 || nmL.indexOf('bow') >= 0
    );
    if (!isTarget) return true;
    return false;
  }

  function installHook() {
    var T = T3();
    if (!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype) return false;
    var proto = T.WebGLRenderer.prototype;
    if (WIN.__specialUhd339Hooked || (proto.render && proto.render.__specialUhd339)) return true; WIN.__specialUhd339Hooked = 1;
    var origRender = proto.render;

    function wrappedRender(sc, cam) {
      if (isOff() || !sc || !sc.isScene) {
        return origRender.apply(this, arguments);
      }

      var gR = findVmGrip(sc);
      if (!gR) {
        return origRender.apply(this, arguments);
      }

      var id = getSelId();
      var needCheck = (id !== lastId) || (pendingId === id && pendingTries > 0);

      if (needCheck) {
        if (id !== lastId) {
          lastId = id;
          U.lastId = id;
          pendingId = id;
          pendingTries = 6;
        }
        if (tryUpgradeActive(T, gR, id)) {
          pendingId = 0;
          pendingTries = 0;
        }
      }

      // Hide legacy held mesh ONLY during this vmScene render pass when showing a sculpted custom item
      var hidHeld = false;
      if (activeCustom && activeCustom.visible) {
        var h = getHeld();
        if (h && h.parent === gR && h.visible) {
          prevHeldVis = h.visible;
          hiddenHeldRef = h;
          h.visible = false;
          hidHeld = true;
        }
      }

      var res;
      try {
        res = origRender.apply(this, arguments);
      } finally {
        if (hidHeld && hiddenHeldRef) {
          hiddenHeldRef.visible = prevHeldVis;
          hiddenHeldRef = null;
        }
      }

      if (pendingId === id && pendingTries > 0) {
        pendingTries--;
        if (tryUpgradeActive(T, gR, id)) {
          pendingId = 0;
          pendingTries = 0;
        }
      }

      return res;
    }

    wrappedRender.__specialUhd339 = 1;
    proto.render = wrappedRender;
    return true;
  }

  if (!installHook()) {
    var bootTries = 0;
    var bootTimer = setInterval(function () {
      bootTries++;
      if (installHook() || bootTries > 40) clearInterval(bootTimer);
    }, 250);
  }
})(typeof window !== 'undefined' ? window : this);
