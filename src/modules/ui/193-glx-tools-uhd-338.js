
/* GLX-TOOLS-UHD-338 (v1.2.338):
 * Crisp 512x512 procedural UHD textures + bump maps (anisotropy = 4) and clean beveled
 * upper-head/socket 3D accents for 1P held pickaxe, axe, sword, shovel, hoe, and torch.
 * Strictly preserves exact lower-handle bounding proportions so v1.2.338 closed-fist grip
 * (fitHeldItem bottom-22% centering) stays dead-center inside the closed palm.
 * Zero rAF, zero per-frame allocations, zero per-frame scene.traverse, zero deletions.
 * Off-switches: ?noToolsUhd338=1, window.__noToolsUhd338 = true, localStorage.glen_notoolsuhd338 = '1'.
 */
(function glxToolsUhd338(WIN) {
  'use strict';

  function isOff() {
    try {
      if (WIN.__noToolsUhd338) return true;
      if (typeof location !== 'undefined' && /[?&]noToolsUhd338=1\b/i.test(location.search)) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_notoolsuhd338') === '1') return true;
    } catch (_) {}
    return false;
  }

  var U = WIN.__toolsUhd338 = {
    active: isOff() ? 0 : 1,
    version: '1.2.338',
    upgradedCount: 0,
    texCount: 0,
    byKind: { pick: 0, axe: 0, sword: 0, shovel: 0, hoe: 0, torch: 0, fallback: 0 },
    lastId: 0,
    stats: function () {
      return {
        active: U.active,
        version: U.version,
        upgradedCount: U.upgradedCount,
        texCount: U.texCount,
        lastId: U.lastId,
        byKind: {
          pick: U.byKind.pick,
          axe: U.byKind.axe,
          sword: U.byKind.sword,
          shovel: U.byKind.shovel,
          hoe: U.byKind.hoe,
          torch: U.byKind.torch,
          fallback: U.byKind.fallback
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

  function mkTex(T, drawFn, rx, ry) {
    var c = document.createElement('canvas');
    c.width = TEX_SIZE;
    c.height = TEX_SIZE;
    var ctx = c.getContext('2d');
    if (ctx) drawFn(ctx, TEX_SIZE, TEX_SIZE);
    var tex = new T.CanvasTexture(c);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    if (rx || ry) tex.repeat.set(rx || 1, ry || 1);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    U.texCount++;
    return tex;
  }

  function tagMat(m) {
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    m.userData.__toolsUhd338Mat = 1;
    return m;
  }

  function makePair(T, seed, mapFn, bumpFn, rx, ry) {
    var map = mkTex(T, function (g, W, H) { mapFn(g, W, H, prng(seed)); }, rx, ry);
    var bump = mkTex(T, function (g, W, H) { bumpFn(g, W, H, prng(seed + 17)); }, rx, ry);
    return { map: map, bump: bump };
  }

  /* ---- 1A. Hickory / Ash Wood Haft (512x512) ---- */
  function buildWoodPair(T) {
    return makePair(T, 33801, function (g, W, H, R) {
      g.fillStyle = '#7e522c';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x++) {
        var v = Math.sin(x * 0.14) * 0.42 + Math.sin(x * 0.37 + 1.1) * 0.33 + Math.sin(x * 0.045 + 2.4) * 0.25;
        if (v > 0.18) {
          g.fillStyle = 'rgba(202,150,94,' + (0.10 + v * 0.18).toFixed(3) + ')';
          g.fillRect(x, 0, 1, H);
        } else if (v < -0.18) {
          g.fillStyle = 'rgba(38,19,8,' + (0.10 + (-v) * 0.24).toFixed(3) + ')';
          g.fillRect(x, 0, 1, H);
        }
      }
      for (var i = 0; i < 420; i++) {
        var gx = R() * W, gy = R() * H, gl = 36 + R() * 140;
        g.strokeStyle = R() > 0.46 ? 'rgba(36,18,7,0.28)' : 'rgba(218,172,118,0.18)';
        g.lineWidth = 0.7 + R() * 1.1;
        g.beginPath();
        g.moveTo(gx, gy);
        g.bezierCurveTo(
          gx + (R() - 0.5) * 7, gy + gl * 0.33,
          gx + (R() - 0.5) * 7, gy + gl * 0.66,
          gx + (R() - 0.5) * 4, gy + gl
        );
        g.stroke();
      }
      g.fillStyle = 'rgba(28,13,5,0.42)';
      for (var p = 0; p < 520; p++) {
        g.fillRect(R() * W, R() * H, 1.2, 4 + R() * 11);
      }
      for (var k = 0; k < 3; k++) {
        var kx = 86 + k * 168, ky = 92 + ((k * 157) % 340);
        for (var r = 24; r >= 2; r -= 3) {
          g.strokeStyle = r < 8 ? 'rgba(30,14,5,0.52)' : 'rgba(54,28,12,0.22)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.ellipse(kx, ky, r * 0.42, r * 1.48, 0.05, 0, Math.PI * 2);
          g.stroke();
        }
      }
      var sheen = g.createLinearGradient(0, 0, W, 0);
      sheen.addColorStop(0, 'rgba(0,0,0,0.08)');
      sheen.addColorStop(0.5, 'rgba(240,204,158,0.10)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.08)');
      g.fillStyle = sheen;
      g.fillRect(0, 0, W, H);
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x++) {
        var v = Math.max(24, Math.min(232, Math.floor(128 + Math.sin(x * 0.16) * 30 + Math.sin(x * 0.41) * 18)));
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 1, H);
      }
      g.fillStyle = '#383838';
      for (var p = 0; p < 520; p++) {
        g.fillRect(R() * W, R() * H, 1.2, 5 + R() * 12);
      }
    }, 1, 2);
  }

  /* ---- 1B. Charred Torch Oak Wood (512x512) ---- */
  function buildCharWoodPair(T) {
    return makePair(T, 33802, function (g, W, H, R) {
      var baseG = g.createLinearGradient(0, H, 0, 0);
      baseG.addColorStop(0.0, '#6e4522');
      baseG.addColorStop(0.62, '#4a2c15');
      baseG.addColorStop(0.84, '#231814');
      baseG.addColorStop(1.0, '#140f0d');
      g.fillStyle = baseG;
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var tone = Math.sin(x * 0.21) * 0.5 + Math.sin(x * 0.08 + 0.8) * 0.5;
        g.fillStyle = tone > 0.1 ? 'rgba(176,120,66,0.16)' : 'rgba(18,9,4,0.28)';
        g.fillRect(x, 0, 2, H);
      }
      for (var i = 0; i < 180; i++) {
        var sx = R() * W, sy = R() * H, sl = 32 + R() * 110;
        g.strokeStyle = 'rgba(14,7,3,0.52)';
        g.lineWidth = 1.0 + R() * 1.4;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (R() - 0.5) * 4, sy + sl); g.stroke();
      }
      for (var c = 0; c < 46; c++) {
        var cx = R() * W, cy = R() * (H * 0.22);
        g.strokeStyle = R() > 0.35 ? 'rgba(255,112,24,0.68)' : 'rgba(255,204,72,0.55)';
        g.lineWidth = 1.2 + R() * 1.2;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + (R() - 0.5) * 18, cy + 8 + R() * 16);
        g.stroke();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var v = Math.floor(128 + Math.sin(x * 0.23) * 32);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 2, H);
      }
      for (var i = 0; i < 160; i++) {
        var sx = R() * W, sy = R() * H;
        g.strokeStyle = '#242424';
        g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (R() - 0.5) * 4, sy + 44 + R() * 88); g.stroke();
      }
    }, 1, 1);
  }

  /* ---- 1C. Stitched Leather Wrap (512x512) ---- */
  function buildLeatherPair(T) {
    return makePair(T, 33803, function (g, W, H, R) {
      g.fillStyle = '#432413';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 2400; i++) {
        var px = R() * W, py = R() * H, pr = 1.0 + R() * 1.6;
        g.fillStyle = R() > 0.48 ? 'rgba(132,82,46,0.18)' : 'rgba(16,7,3,0.26)';
        g.fillRect(px, py, pr, pr);
      }
      var step = 64;
      for (var y = -W; y < H + W; y += step) {
        g.strokeStyle = 'rgba(12,5,2,0.86)';
        g.lineWidth = 6.5;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 128); g.stroke();
        g.strokeStyle = 'rgba(164,108,64,0.44)';
        g.lineWidth = 4.0;
        g.beginPath(); g.moveTo(0, y + 5.5); g.lineTo(W, y + 133.5); g.stroke();
        g.strokeStyle = 'rgba(26,12,5,0.45)';
        g.lineWidth = 3.0;
        g.beginPath(); g.moveTo(0, y - 5.0); g.lineTo(W, y + 123.0); g.stroke();
        for (var sx = 12; sx < W; sx += 24) {
          var sy = y + (sx / W) * 128;
          g.fillStyle = 'rgba(10,4,1,0.75)';
          g.fillRect(sx - 5, sy - 6, 2.5, 2.5);
          g.fillRect(sx + 3, sy + 4, 2.5, 2.5);
          g.strokeStyle = 'rgba(226,194,138,0.78)';
          g.lineWidth = 2.0;
          g.beginPath(); g.moveTo(sx - 4, sy - 5); g.lineTo(sx + 4, sy + 5); g.stroke();
        }
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#888888';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 1800; i++) {
        var v = R() > 0.5 ? 148 : 112;
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(R() * W, R() * H, 2, 2);
      }
      for (var y = -W; y < H + W; y += 64) {
        g.strokeStyle = '#202020'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 128); g.stroke();
        g.strokeStyle = '#dcdcdc'; g.lineWidth = 4.5;
        g.beginPath(); g.moveTo(0, y + 6); g.lineTo(W, y + 134); g.stroke();
        g.strokeStyle = '#f4f4f4'; g.lineWidth = 2.4;
        for (var sx = 12; sx < W; sx += 24) {
          var sy = y + (sx / W) * 128;
          g.beginPath(); g.moveTo(sx - 4, sy - 5); g.lineTo(sx + 4, sy + 5); g.stroke();
        }
      }
    }, 1, 2);
  }

  /* ---- 1D. Knapped Highland Stone / Granite (512x512) ---- */
  function buildStonePair(T) {
    return makePair(T, 33804, function (g, W, H, R) {
      g.fillStyle = '#757b84';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 165; i++) {
        var cx = R() * W, cy = R() * H, rad = 16 + R() * 44, sides = 4 + Math.floor(R() * 3);
        var shade = Math.floor(88 + R() * 72);
        g.fillStyle = 'rgb(' + shade + ',' + (shade + 3) + ',' + (shade + 8) + ')';
        g.beginPath();
        for (var s = 0; s < sides; s++) {
          var a = (s / sides) * Math.PI * 2 + R() * 0.45;
          var rr = rad * (0.65 + R() * 0.5);
          if (s === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath();
        g.fill();
        g.strokeStyle = R() > 0.5 ? 'rgba(220,226,236,0.34)' : 'rgba(26,28,34,0.42)';
        g.lineWidth = 1.4;
        g.stroke();
      }
      for (var m = 0; m < 1900; m++) {
        var mx = R() * W, my = R() * H, ms = 1 + R() * 2.2;
        g.fillStyle = R() > 0.52 ? 'rgba(232,238,246,0.32)' : 'rgba(24,26,32,0.38)';
        g.fillRect(mx, my, ms, ms);
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 165; i++) {
        var cx = R() * W, cy = R() * H, rad = 16 + R() * 44, sides = 4 + Math.floor(R() * 3);
        var v = Math.floor(72 + R() * 112);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.beginPath();
        for (var s = 0; s < sides; s++) {
          var a = (s / sides) * Math.PI * 2 + R() * 0.45;
          var rr = rad * (0.65 + R() * 0.5);
          if (s === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath();
        g.fill();
        g.strokeStyle = '#303030';
        g.lineWidth = 1.6;
        g.stroke();
      }
    }, 1, 1);
  }

  /* ---- 1E. Forged Iron / Steel (512x512) ---- */
  function buildIronPair(T) {
    return makePair(T, 33805, function (g, W, H, R) {
      g.fillStyle = '#aeb8c4';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? 'rgba(248,252,255,0.14)' : 'rgba(28,34,44,0.10)';
        g.fillRect(0, y, W, 1);
      }
      for (var h = 0; h < 220; h++) {
        var hx = R() * W, hy = R() * H, hr = 6 + R() * 18;
        g.fillStyle = R() > 0.48 ? 'rgba(250,254,255,0.11)' : 'rgba(28,34,44,0.13)';
        g.beginPath(); g.ellipse(hx, hy, hr, hr * 0.68, R() * Math.PI, 0, Math.PI * 2); g.fill();
      }
      for (var s = 0; s < 260; s++) {
        var sx = R() * W, sy = R() * H, sl = 18 + R() * 72;
        g.strokeStyle = R() > 0.4 ? 'rgba(255,255,255,0.22)' : 'rgba(32,38,48,0.18)';
        g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + sl, sy + (R() - 0.5) * 4); g.stroke();
      }
      g.fillStyle = 'rgba(244,250,255,0.34)';
      g.fillRect(0, 0, W, 14);
      g.fillRect(0, H - 14, W, 14);
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? '#929292' : '#707070';
        g.fillRect(0, y, W, 1);
      }
      for (var h = 0; h < 220; h++) {
        var hx = R() * W, hy = R() * H, hr = 6 + R() * 18;
        g.fillStyle = R() > 0.5 ? 'rgba(196,196,196,0.22)' : 'rgba(64,64,64,0.22)';
        g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1);
  }

  /* ---- 1F. Damascus / Silver Folded Steel (512x512) ---- */
  function buildSilverPair(T) {
    return makePair(T, 33806, function (g, W, H, R) {
      g.fillStyle = '#cfd9e4';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 5) {
        g.strokeStyle = (y % 10 === 0) ? 'rgba(46,58,74,0.38)' : 'rgba(255,255,255,0.48)';
        g.lineWidth = (y % 10 === 0) ? 1.8 : 2.2;
        g.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var dy = Math.sin(x * 0.032 + y * 0.045) * 9 + Math.cos(x * 0.075 - y * 0.025) * 4.5;
          if (x === 0) g.moveTo(x, y + dy);
          else g.lineTo(x, y + dy);
        }
        g.stroke();
      }
      for (var s = 0; s < 160; s++) {
        g.strokeStyle = 'rgba(255,255,255,0.24)';
        g.lineWidth = 0.7;
        var sx = R() * W, sy = R() * H;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 40 + R() * 80, sy + (R() - 0.5) * 3); g.stroke();
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 5) {
        g.strokeStyle = (y % 10 === 0) ? '#565656' : '#aeaeae';
        g.lineWidth = 2.0;
        g.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var dy = Math.sin(x * 0.032 + y * 0.045) * 9 + Math.cos(x * 0.075 - y * 0.025) * 4.5;
          if (x === 0) g.moveTo(x, y + dy);
          else g.lineTo(x, y + dy);
        }
        g.stroke();
      }
    }, 1, 1);
  }

  /* ---- 1G. Burnished Gold with Engraved Celtic Knotwork (512x512) ---- */
  function buildGoldPair(T) {
    return makePair(T, 33807, function (g, W, H, R) {
      g.fillStyle = '#e5b838';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? 'rgba(255,250,204,0.18)' : 'rgba(118,74,10,0.10)';
        g.fillRect(0, y, W, 1);
      }
      for (var band = 64; band < H; band += 128) {
        g.strokeStyle = 'rgba(104,62,8,0.62)';
        g.lineWidth = 3.0;
        g.beginPath();
        g.moveTo(0, band - 24); g.lineTo(W, band - 24);
        g.moveTo(0, band + 24); g.lineTo(W, band + 24);
        g.stroke();
        for (var phase = 0; phase < 2; phase++) {
          g.strokeStyle = 'rgba(92,52,6,0.58)';
          g.lineWidth = 5.5;
          g.beginPath();
          for (var x = 0; x <= W; x += 6) {
            var yy = band + Math.sin(x * 0.049 + phase * Math.PI) * 14;
            if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
          g.stroke();
          g.strokeStyle = 'rgba(255,246,178,0.72)';
          g.lineWidth = 2.4;
          g.stroke();
        }
      }
      for (var i = 0; i < 90; i++) {
        g.fillStyle = R() > 0.5 ? 'rgba(255,252,216,0.12)' : 'rgba(120,76,12,0.10)';
        g.beginPath(); g.arc(R() * W, R() * H, 8 + R() * 18, 0, Math.PI * 2); g.fill();
      }
    }, function (g, W, H) {
      g.fillStyle = '#868686';
      g.fillRect(0, 0, W, H);
      for (var band = 64; band < H; band += 128) {
        g.strokeStyle = '#383838';
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(0, band - 24); g.lineTo(W, band - 24);
        g.moveTo(0, band + 24); g.lineTo(W, band + 24);
        g.stroke();
        for (var phase = 0; phase < 2; phase++) {
          g.strokeStyle = '#dcdcdc';
          g.lineWidth = 4.2;
          g.beginPath();
          for (var x = 0; x <= W; x += 6) {
            var yy = band + Math.sin(x * 0.049 + phase * Math.PI) * 14;
            if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
          g.stroke();
        }
      }
    }, 1, 1);
  }

  /* ---- 1H. Faceted Crystal Diamond (512x512) ---- */
  function buildDiamondPair(T) {
    return makePair(T, 33808, function (g, W, H, R) {
      g.fillStyle = '#36cedf';
      g.fillRect(0, 0, W, H);
      var step = 64;
      var pts = [];
      for (var gy = 0; gy <= H / step; gy++) {
        pts[gy] = [];
        for (var gx = 0; gx <= W / step; gx++) {
          var jx = (gx === 0 || gx === W / step) ? 0 : (R() - 0.5) * 34;
          var jy = (gy === 0 || gy === H / step) ? 0 : (R() - 0.5) * 34;
          pts[gy][gx] = [gx * step + jx, gy * step + jy];
        }
      }
      for (var y = 0; y < H / step; y++) {
        for (var x = 0; x < W / step; x++) {
          var p00 = pts[y][x], p10 = pts[y][x + 1], p01 = pts[y + 1][x], p11 = pts[y + 1][x + 1];
          var tris = [[p00, p10, p11], [p00, p11, p01]];
          for (var t = 0; t < 2; t++) {
            var tr = tris[t];
            var br = R();
            var cr = Math.floor(30 + br * 165);
            var cg = Math.floor(178 + br * 77);
            var cb = Math.floor(204 + br * 51);
            g.fillStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
            g.beginPath();
            g.moveTo(tr[0][0], tr[0][1]);
            g.lineTo(tr[1][0], tr[1][1]);
            g.lineTo(tr[2][0], tr[2][1]);
            g.closePath();
            g.fill();
            g.strokeStyle = br > 0.58 ? 'rgba(236,255,255,0.72)' : 'rgba(10,76,104,0.48)';
            g.lineWidth = 1.6;
            g.stroke();
          }
        }
      }
      for (var i = 0; i < 42; i++) {
        var rx = R() * W, ry = R() * H, rl = 24 + R() * 68;
        g.strokeStyle = 'rgba(230,255,255,0.52)';
        g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + rl * 0.7, ry - rl * 0.5); g.stroke();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      var step = 64;
      for (var y = 0; y < H; y += step) {
        for (var x = 0; x < W; x += step) {
          var v1 = Math.floor(76 + R() * 116);
          var v2 = Math.floor(76 + R() * 116);
          g.fillStyle = 'rgb(' + v1 + ',' + v1 + ',' + v1 + ')';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + step, y); g.lineTo(x + step, y + step); g.closePath(); g.fill();
          g.fillStyle = 'rgb(' + v2 + ',' + v2 + ',' + v2 + ')';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + step, y + step); g.lineTo(x, y + step); g.closePath(); g.fill();
          g.strokeStyle = '#ececec'; g.lineWidth = 1.5; g.stroke();
        }
      }
    }, 1, 1);
  }

  /* ---- 1I. Volcanic Obsidian (512x512) ---- */
  function buildObsidianPair(T) {
    return makePair(T, 33809, function (g, W, H, R) {
      g.fillStyle = '#241836';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 68; i++) {
        var cx = R() * W, cy = R() * H, rad = 24 + R() * 96, a0 = R() * Math.PI * 2;
        g.strokeStyle = R() > 0.42 ? 'rgba(154,104,234,0.44)' : 'rgba(10,4,18,0.72)';
        g.lineWidth = 2.0 + R() * 2.4;
        g.beginPath();
        g.arc(cx, cy, rad, a0, a0 + 0.75 + R() * 1.15);
        g.stroke();
        g.strokeStyle = 'rgba(210,174,255,0.28)';
        g.lineWidth = 1.0;
        g.beginPath();
        g.arc(cx + 2, cy - 2, rad - 2, a0, a0 + 0.65);
        g.stroke();
      }
      for (var p = 0; p < 55; p++) {
        var px = R() * W, py = R() * H, pw = 24 + R() * 64, ph = 18 + R() * 52;
        g.fillStyle = R() > 0.5 ? 'rgba(84,48,136,0.24)' : 'rgba(12,6,22,0.42)';
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + pw, py + (R() - 0.5) * 28);
        g.lineTo(px + pw * 0.6, py + ph);
        g.closePath();
        g.fill();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 68; i++) {
        var cx = R() * W, cy = R() * H, rad = 24 + R() * 96, a0 = R() * Math.PI * 2;
        g.strokeStyle = R() > 0.5 ? '#dadada' : '#262626';
        g.lineWidth = 3.2;
        g.beginPath(); g.arc(cx, cy, rad, a0, a0 + 0.9); g.stroke();
      }
    }, 1, 1);
  }

  /* ---- 1J. Highland Cobalt Steel (512x512) ---- */
  function buildCobaltPair(T) {
    return makePair(T, 33810, function (g, W, H, R) {
      g.fillStyle = '#3658b6';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? 'rgba(176,204,255,0.20)' : 'rgba(16,28,76,0.16)';
        g.fillRect(0, y, W, 1);
      }
      for (var h = 0; h < 160; h++) {
        g.fillStyle = R() > 0.5 ? 'rgba(184,212,255,0.14)' : 'rgba(18,32,88,0.16)';
        g.beginPath(); g.arc(R() * W, R() * H, 6 + R() * 16, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(188,218,255,0.36)';
      g.fillRect(0, 0, W, 12);
      g.fillRect(0, H - 12, W, 12);
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? '#989898' : '#6c6c6c';
        g.fillRect(0, y, W, 1);
      }
      for (var h = 0; h < 140; h++) {
        g.fillStyle = R() > 0.5 ? 'rgba(190,190,190,0.24)' : 'rgba(62,62,62,0.24)';
        g.beginPath(); g.arc(R() * W, R() * H, 7 + R() * 14, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1);
  }

  /* ---- 1K. Brushed Brass Fittings + Rivet Dimples (512x512) ---- */
  function buildBrassPair(T) {
    return makePair(T, 33811, function (g, W, H, R) {
      g.fillStyle = '#cfa242';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = (y % 4 === 0) ? 'rgba(255,244,186,0.18)' : 'rgba(92,62,12,0.12)';
        g.fillRect(0, y, W, 1);
      }
      for (var ry = 64; ry < H; ry += 128) {
        g.strokeStyle = 'rgba(74,48,8,0.42)';
        g.lineWidth = 2.0;
        g.beginPath(); g.moveTo(0, ry - 18); g.lineTo(W, ry - 18); g.stroke();
        g.beginPath(); g.moveTo(0, ry + 18); g.lineTo(W, ry + 18); g.stroke();
        for (var rx = 32; rx < W; rx += 64) {
          g.fillStyle = 'rgba(64,42,8,0.52)';
          g.beginPath(); g.arc(rx + 1.5, ry + 1.5, 6.5, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,242,172,0.68)';
          g.beginPath(); g.arc(rx - 1, ry - 1, 5.2, 0, Math.PI * 2); g.fill();
        }
      }
      for (var s = 0; s < 120; s++) {
        g.strokeStyle = 'rgba(255,248,200,0.18)';
        g.lineWidth = 0.8;
        var sx = R() * W, sy = R() * H;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 30 + R() * 50, sy); g.stroke();
      }
    }, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var ry = 64; ry < H; ry += 128) {
        for (var rx = 32; rx < W; rx += 64) {
          g.fillStyle = '#e8e8e8';
          g.beginPath(); g.arc(rx, ry, 6.5, 0, Math.PI * 2); g.fill();
        }
      }
    }, 1, 1);
  }

  /* ---- 1L. Dark Forged Iron Collar / Torch Basket (512x512) ---- */
  function buildIronCollarPair(T) {
    return makePair(T, 33812, function (g, W, H, R) {
      g.fillStyle = '#333841';
      g.fillRect(0, 0, W, H);
      for (var h = 0; h < 340; h++) {
        var hx = R() * W, hy = R() * H, hr = 5 + R() * 14;
        g.fillStyle = R() > 0.45 ? 'rgba(116,126,142,0.16)' : 'rgba(12,14,18,0.28)';
        g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
      }
      for (var y = 0; y < H; y += 3) {
        g.fillStyle = (y % 6 === 0) ? 'rgba(156,166,182,0.10)' : 'rgba(8,10,14,0.12)';
        g.fillRect(0, y, W, 1);
      }
      g.fillStyle = 'rgba(182,194,210,0.28)';
      g.fillRect(0, 0, W, 8);
      g.fillRect(0, H - 8, W, 8);
    }, function (g, W, H, R) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var h = 0; h < 340; h++) {
        g.fillStyle = R() > 0.5 ? 'rgba(186,186,186,0.28)' : 'rgba(48,48,48,0.28)';
        g.beginPath(); g.arc(R() * W, R() * H, 5 + R() * 14, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1);
  }

  /* ---- 1M. Cracked Glowing-Ember Charcoal (512x512) ---- */
  function buildCharCoalPair(T) {
    return makePair(T, 33813, function (g, W, H, R) {
      g.fillStyle = '#1a1412';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 110; i++) {
        var cx = R() * W, cy = R() * H, r = 14 + R() * 34;
        var v = Math.floor(18 + R() * 26);
        g.fillStyle = 'rgb(' + (v + 4) + ',' + v + ',' + v + ')';
        g.beginPath();
        for (var s = 0; s < 5; s++) {
          var a = (s / 5) * Math.PI * 2 + R() * 0.5;
          var rr = r * (0.65 + R() * 0.45);
          if (s === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath();
        g.fill();
      }
      for (var e = 0; e < 95; e++) {
        var ex = R() * W, ey = R() * H;
        g.strokeStyle = R() > 0.35 ? 'rgba(255,104,18,0.88)' : 'rgba(255,212,72,0.82)';
        g.lineWidth = 1.6 + R() * 2.2;
        g.beginPath();
        g.moveTo(ex, ey);
        g.lineTo(ex + (R() - 0.5) * 38, ey + (R() - 0.5) * 38);
        g.stroke();
      }
    }, function (g, W, H, R) {
      g.fillStyle = '#929292';
      g.fillRect(0, 0, W, H);
      for (var e = 0; e < 95; e++) {
        var ex = R() * W, ey = R() * H;
        g.strokeStyle = '#181818';
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(ex, ey);
        g.lineTo(ex + (R() - 0.5) * 38, ey + (R() - 0.5) * 38);
        g.stroke();
      }
    }, 1, 1);
  }

  /* ===================== 2. LAZY MATERIAL CACHE ===================== */
  var MAT_CACHE = {};

  function getMat(T, key) {
    if (MAT_CACHE[key]) return MAT_CACHE[key];
    var useStd = !!T.MeshStandardMaterial;
    var pair = null;
    var cfg = null;

    if (key === 'wood') {
      pair = buildWoodPair(T);
      cfg = { color: 0xffffff, roughness: 0.72, metalness: 0.04, bumpScale: 0.012, emissive: 0x0c0703 };
    } else if (key === 'charWood') {
      pair = buildCharWoodPair(T);
      cfg = { color: 0xffffff, roughness: 0.80, metalness: 0.03, bumpScale: 0.016, emissive: 0x160904 };
    } else if (key === 'leather') {
      pair = buildLeatherPair(T);
      cfg = { color: 0xffffff, roughness: 0.80, metalness: 0.02, bumpScale: 0.015, emissive: 0x080402 };
    } else if (key === 'brass') {
      pair = buildBrassPair(T);
      cfg = { color: 0xffffff, roughness: 0.24, metalness: 0.88, bumpScale: 0.008, emissive: 0x1a1204 };
    } else if (key === 'ironCollar') {
      pair = buildIronCollarPair(T);
      cfg = { color: 0xffffff, roughness: 0.40, metalness: 0.78, bumpScale: 0.012, emissive: 0x090b0f };
    } else if (key === 'charCoal') {
      pair = buildCharCoalPair(T);
      cfg = { color: 0xffffff, roughness: 0.88, metalness: 0.04, bumpScale: 0.018, emissive: 0x381204 };
    } else if (key === 'coalGlow') {
      pair = buildCharCoalPair(T);
      cfg = { color: 0xff8830, roughness: 0.55, metalness: 0.04, bumpScale: 0.014, emissive: 0xe84a08 };
    } else if (key === 'wood_main') {
      pair = buildWoodPair(T);
      cfg = { color: 0xe2b98a, roughness: 0.74, metalness: 0.05, bumpScale: 0.012, emissive: 0x0c0703 };
    } else if (key === 'wood_edge') {
      pair = buildWoodPair(T);
      cfg = { color: 0xf4cfa0, roughness: 0.58, metalness: 0.08, bumpScale: 0.008, emissive: 0x100904 };
    } else if (key === 'stone_main') {
      pair = buildStonePair(T);
      cfg = { color: 0xffffff, roughness: 0.78, metalness: 0.08, bumpScale: 0.016, emissive: 0x0a0b0e };
    } else if (key === 'stone_edge') {
      pair = buildStonePair(T);
      cfg = { color: 0xd4dbe4, roughness: 0.54, metalness: 0.16, bumpScale: 0.010, emissive: 0x101318 };
    } else if (key === 'iron_main') {
      pair = buildIronPair(T);
      cfg = { color: 0xffffff, roughness: 0.28, metalness: 0.84, bumpScale: 0.010, emissive: 0x11161f };
    } else if (key === 'iron_edge') {
      pair = buildIronPair(T);
      cfg = { color: 0xf2f8ff, roughness: 0.16, metalness: 0.94, bumpScale: 0.005, emissive: 0x1a2230 };
    } else if (key === 'silver_main') {
      pair = buildSilverPair(T);
      cfg = { color: 0xffffff, roughness: 0.20, metalness: 0.90, bumpScale: 0.009, emissive: 0x141c26 };
    } else if (key === 'silver_edge') {
      pair = buildSilverPair(T);
      cfg = { color: 0xf8fcff, roughness: 0.12, metalness: 0.96, bumpScale: 0.004, emissive: 0x202a38 };
    } else if (key === 'gold_main') {
      pair = buildGoldPair(T);
      cfg = { color: 0xffffff, roughness: 0.18, metalness: 0.92, bumpScale: 0.010, emissive: 0x241604 };
    } else if (key === 'gold_edge') {
      pair = buildGoldPair(T);
      cfg = { color: 0xfff0a0, roughness: 0.12, metalness: 0.96, bumpScale: 0.005, emissive: 0x301e06 };
    } else if (key === 'diamond_main') {
      pair = buildDiamondPair(T);
      cfg = { color: 0xffffff, roughness: 0.12, metalness: 0.44, bumpScale: 0.011, emissive: 0x0b3442 };
    } else if (key === 'diamond_edge') {
      pair = buildDiamondPair(T);
      cfg = { color: 0xd8fdff, roughness: 0.08, metalness: 0.56, bumpScale: 0.006, emissive: 0x185c70 };
    } else if (key === 'obsidian_main') {
      pair = buildObsidianPair(T);
      cfg = { color: 0xffffff, roughness: 0.14, metalness: 0.58, bumpScale: 0.012, emissive: 0x16092c };
    } else if (key === 'obsidian_edge') {
      pair = buildObsidianPair(T);
      cfg = { color: 0xa47ce4, roughness: 0.10, metalness: 0.68, bumpScale: 0.006, emissive: 0x28124c };
    } else if (key === 'cobalt_main') {
      pair = buildCobaltPair(T);
      cfg = { color: 0xffffff, roughness: 0.22, metalness: 0.88, bumpScale: 0.010, emissive: 0x12225e };
    } else if (key === 'cobalt_edge') {
      pair = buildCobaltPair(T);
      cfg = { color: 0xb2ccff, roughness: 0.14, metalness: 0.94, bumpScale: 0.005, emissive: 0x1e388a };
    } else {
      return getMat(T, 'iron_main');
    }

    var mat = useStd
      ? new T.MeshStandardMaterial({
          color: cfg.color,
          map: pair.map,
          bumpMap: pair.bump,
          bumpScale: cfg.bumpScale,
          roughness: cfg.roughness,
          metalness: cfg.metalness,
          emissive: cfg.emissive
        })
      : new T.MeshLambertMaterial({
          color: cfg.color,
          map: pair.map,
          emissive: cfg.emissive
        });

    MAT_CACHE[key] = tagMat(mat);
    return MAT_CACHE[key];
  }

  /* ===================== 3. SHARED ACCENT GEOMETRIES (UPPER HEAD ONLY!) ===================== */
  var GEO_CACHE = null;
  function getAccentGeos(T) {
    if (GEO_CACHE) return GEO_CACHE;
    GEO_CACHE = {
      collarRing: new T.TorusGeometry(0.0205, 0.0032, 6, 16),
      collarRingSm: new T.TorusGeometry(0.0180, 0.0028, 6, 14),
      torchRing: new T.TorusGeometry(0.0172, 0.0026, 6, 16),
      rivet: new T.SphereGeometry(0.0038, 6, 5),
      rivetSm: new T.SphereGeometry(0.0026, 6, 5),
      fullerStrip: new T.BoxGeometry(0.0022, 0.224, 0.0032),
      crossCollar: new T.BoxGeometry(0.033, 0.008, 0.060),
      quillonRing: new T.TorusGeometry(0.0125, 0.0028, 6, 12),
      treadBar: new T.BoxGeometry(0.044, 0.007, 0.016),
      spineBevel: new T.BoxGeometry(0.006, 0.098, 0.006),
      gussetRib: new T.BoxGeometry(0.012, 0.012, 0.092),
      emberCore: new T.OctahedronGeometry(0.0052, 0)
    };
    return GEO_CACHE;
  }

  function addAccent(parent, geo, mat, x, y, z, rx, ry, rz) {
    var T = T3();
    var m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = false;
    m.receiveShadow = false;
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    m.userData.__toolsUhd338Accent = 1;
    parent.add(m);
    return m;
  }

  /* ===================== 4. IN-PLACE MATERIAL UPGRADE + UPPER BEVEL ACCENTS ===================== */
  function classifyMeshRole(mesh, kind, tier) {
    var mat = mesh.material;
    if (!mat || Array.isArray(mat)) return '';
    var col = mat.color ? mat.color.getHex() : 0xffffff;
    var r = (col >> 16) & 255;
    var g = (col >> 8) & 255;
    var b = col & 255;
    var geoType = (mesh.geometry && mesh.geometry.type) ? mesh.geometry.type : '';
    var py = mesh.position ? mesh.position.y : 0;

    // Preserve small decorative tier gems (OctahedronGeometry with bright emissive)
    if (geoType === 'OctahedronGeometry' && py > 0.06 && mat.emissive && mat.emissive.getHex() > 0x222222) {
      return 'gem';
    }

    // Brass fittings (warm metallic brass ~ 0xd4aa4a, distinct from bright gold edge 0xffe068)
    if (!mat.map && r > 165 && r < 235 && g > 120 && g < 195 && b < 100 && mat.metalness > 0.5) {
      return 'brass';
    }

    // Dark iron collar / fuller (dark grey-blue ~ 0x2a303a / 0x30353d, no map)
    if (!mat.map && r < 95 && g < 100 && b < 115 && Math.abs(r - b) < 25) {
      return 'ironCollar';
    }

    // Leather grip vs wood shaft (cylinders along handle)
    if (geoType === 'CylinderGeometry' && py < 0.28) {
      if (Math.abs(py) < 0.04 || (kind === 'axe' && py > 0.22 && py < 0.285)) {
        if ((mat.roughness && mat.roughness >= 0.80) || (r < 110 && g < 75 && b < 55)) return 'leather';
      }
      if (py > 0.06 && py < 0.26) return 'wood';
    }

    // Sharpened bevel edge vs main head (main head carries a map, bevel edge carries no map)
    if (!mat.map) {
      return tier + '_edge';
    }
    return tier + '_main';
  }

  function upgradeToolGroup(T, grp, kind, tier) {
    if (!grp || !grp.children || (grp.userData && grp.userData.__toolsUhd338)) return false;
    var validTier = (tier === 'wood' || tier === 'stone' || tier === 'iron' ||
                     tier === 'silver' || tier === 'gold' || tier === 'diamond' ||
                     tier === 'obsidian' || tier === 'cobalt') ? tier : 'iron';

    // Upgrade existing meshes in-place (preserving exact geometry & lower-handle bounds!)
    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh) continue;
      var role = classifyMeshRole(ch, kind, validTier);
      if (!role) continue;
      if (role === 'gem') {
        if (ch.material && typeof ch.material.roughness === 'number') {
          ch.material.roughness = 0.08;
          ch.material.metalness = 0.25;
        }
        continue;
      }
      ch.material = getMat(T, role);
    }

    // Add crisp beveled upper-head/socket accents STRICTLY above the lower-22% grip zone
    var G = getAccentGeos(T);
    var mBrass = getMat(T, 'brass');
    var mCollar = getMat(T, 'ironCollar');
    var mEdge = getMat(T, validTier + '_edge');
    var PI = Math.PI;

    if (kind === 'pick') {
      addAccent(grp, G.collarRing, mBrass, 0, 0.315, 0, PI / 2, 0, 0);
      addAccent(grp, G.collarRing, mCollar, 0, 0.380, 0, PI / 2, 0, 0);
      addAccent(grp, G.rivet, mBrass, 0, 0.296, -0.022);
      addAccent(grp, G.rivet, mBrass, 0, 0.296,  0.022);
      addAccent(grp, G.gussetRib, mEdge, 0, 0.364, -0.064, 0.16, 0, 0);
    } else if (kind === 'axe') {
      addAccent(grp, G.collarRing, mBrass, 0, 0.294, 0, PI / 2, 0, 0);
      addAccent(grp, G.collarRing, mCollar, 0, 0.366, 0, PI / 2, 0, 0);
      addAccent(grp, G.rivet, mBrass,  0.021, 0.304, -0.016);
      addAccent(grp, G.rivet, mBrass, -0.021, 0.304, -0.016);
      addAccent(grp, G.gussetRib, mEdge, 0, 0.340, -0.056, 0.08, 0, 0);
    } else if (kind === 'sword') {
      addAccent(grp, G.crossCollar, mCollar, 0, 0.092, 0);
      addAccent(grp, G.quillonRing, mBrass, 0, 0.104, -0.088, 0, PI / 2, 0);
      addAccent(grp, G.quillonRing, mBrass, 0, 0.104,  0.088, 0, PI / 2, 0);
      addAccent(grp, G.fullerStrip, mEdge,  0.0082, 0.268, 0);
      addAccent(grp, G.fullerStrip, mEdge, -0.0082, 0.268, 0);
    } else if (kind === 'shovel') {
      addAccent(grp, G.collarRingSm, mBrass, 0, 0.268, 0, PI / 2, 0, 0);
      addAccent(grp, G.collarRingSm, mBrass, 0, 0.342, 0, PI / 2, 0, 0);
      addAccent(grp, G.treadBar, mCollar,  0.034, 0.456, 0.005, -0.14, 0, 0);
      addAccent(grp, G.treadBar, mCollar, -0.034, 0.456, 0.005, -0.14, 0, 0);
      addAccent(grp, G.spineBevel, mEdge, 0, 0.382, -0.011, -0.14, 0, 0);
    } else if (kind === 'hoe') {
      addAccent(grp, G.collarRing, mBrass, 0, 0.312, 0, PI / 2, 0, 0);
      addAccent(grp, G.collarRing, mBrass, 0, 0.378, 0, PI / 2, 0, 0);
      addAccent(grp, G.gussetRib, mEdge, 0, 0.369, -0.056, 0.14, 0, 0);
      addAccent(grp, G.rivet, mBrass,  0.014, 0.352, -0.098);
      addAccent(grp, G.rivet, mBrass, -0.014, 0.352, -0.098);
    }

    if (!grp.userData) grp.userData = {};
    grp.userData.__toolsUhd338 = 1;
    U.upgradedCount++;
    if (U.byKind[kind] !== undefined) U.byKind[kind]++;
    return true;
  }

  function upgradeTorchGroup(T, grp) {
    if (!grp || !grp.children || (grp.userData && grp.userData.__toolsUhd338)) return false;

    for (var i = 0; i < grp.children.length; i++) {
      var ch = grp.children[i];
      if (!ch || !ch.isMesh || !ch.material || Array.isArray(ch.material)) continue;
      if (ch.name && ch.name.indexOf('flame') >= 0) continue;
      var hex = ch.material.color ? ch.material.color.getHex() : 0;
      if (hex === 0x7a5230 || hex === 0x4e331c) {
        ch.material = getMat(T, 'charWood');
      } else if (hex === 0x8e7652 || hex === 0x695437) {
        ch.material = getMat(T, 'leather');
      } else if (hex === 0x474a50) {
        ch.material = getMat(T, 'ironCollar');
      } else if (hex === 0x7a7f86) {
        ch.material = getMat(T, 'iron_main');
      } else if (hex === 0x1d1714) {
        ch.material = getMat(T, 'charCoal');
      } else if (hex === 0xd8440a) {
        ch.material = getMat(T, 'coalGlow');
      }
    }

    var G = getAccentGeos(T);
    var mBrass = getMat(T, 'brass');
    var mCollar = getMat(T, 'ironCollar');
    var mGlow = getMat(T, 'coalGlow');
    var PI = Math.PI;

    addAccent(grp, G.torchRing, mCollar, 0, 0.166, 0, PI / 2, 0, 0);
    for (var r = 0; r < 6; r++) {
      var ang = r * (PI / 3);
      addAccent(grp, G.rivetSm, mBrass, Math.cos(ang) * 0.0226, 0.191, Math.sin(ang) * 0.0226);
      if (r % 2 === 0) {
        addAccent(grp, G.emberCore, mGlow, Math.cos(ang + 0.4) * 0.0155, 0.218, Math.sin(ang + 0.4) * 0.0155);
      }
    }

    if (!grp.userData) grp.userData = {};
    grp.userData.__toolsUhd338 = 1;
    U.upgradedCount++;
    U.byKind.torch++;
    return true;
  }

  /* ===================== 5. LAZY RENDER-HOOK (ZERO rAF, ZERO PER-FRAME ALLOCS) ===================== */
  var vmSceneRef = null;
  var gripRRef = null;
  var lastId = -1;
  var pendingId = 0;
  var pendingTries = 0;

  function findVmGrip(sc) {
    if (sc === vmSceneRef && gripRRef) return gripRRef;
    if (sc.userData && sc.userData.__toolsUhd338NotVm) return null;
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
      sc.userData.__toolsUhd338NotVm = 1;
      return null;
    }
    var gR = rig.getObjectByName('vm333_gripR');
    if (!gR) return null;
    vmSceneRef = sc;
    gripRRef = gR;
    return gR;
  }

  function tryUpgradeActive(T, gR, id) {
    var ch = gR.children;
    for (var i = 0; i < ch.length; i++) {
      var node = ch[i];
      if (!node) continue;
      var nm = node.name || '';

      // 1) glx-fp-tools-335 holder -> fpTool335_<kind>_<tier>
      if (nm === 'glx_fp_tools_335_holder' && node.children) {
        for (var j = 0; j < node.children.length; j++) {
          var tc = node.children[j];
          if (!tc || !tc.visible || !tc.name) continue;
          if (tc.userData && tc.userData.__toolsUhd338) return true;
          if (tc.name.indexOf('fpTool335_') === 0) {
            var parts = tc.name.split('_');
            if (parts.length >= 3) {
              upgradeToolGroup(T, tc, parts[1], parts[2]);
              return true;
            }
          }
        }
      }

      // 2) glx-fp-gear-336 holder -> fpGear336_hoe_<tier>
      if (nm === 'glx_fp_gear_336_holder' && node.children) {
        for (var k = 0; k < node.children.length; k++) {
          var hc = node.children[k];
          if (!hc || !hc.visible || !hc.name) continue;
          if (hc.userData && hc.userData.__toolsUhd338) return true;
          if (hc.name.indexOf('fpGear336_hoe_') === 0) {
            var hparts = hc.name.split('_');
            upgradeToolGroup(T, hc, 'hoe', hparts[2] || 'iron');
            return true;
          }
        }
      }

      // 3) Skulpter's fpProps_torch (IDs 67 / 257)
      if (nm === 'fpProps_torch' && node.visible) {
        if (node.userData && node.userData.__toolsUhd338) return true;
        upgradeTorchGroup(T, node);
        return true;
      }
    }

    // Stop retrying immediately if current item ID is not a target tool or torch
    if (id !== 67 && id !== 257) {
      var nmL = getName(id).toLowerCase();
      var isTarget = (
        id === 40 || id === 41 || id === 42 || id === 43 || id === 44 || id === 45 ||
        id === 46 || id === 47 || id === 92 || id === 93 || id === 94 || id === 95 ||
        id === 96 || id === 97 || id === 98 || id === 99 || id === 100 || id === 101 ||
        id === 102 || id === 103 || id === 124 || id === 125 || id === 126 || id === 127 ||
        id === 128 || id === 217 || id === 264 || id === 291 ||
        nmL.indexOf('pick') >= 0 || nmL.indexOf('axe') >= 0 || nmL.indexOf('sword') >= 0 ||
        nmL.indexOf('claymore') >= 0 || nmL.indexOf('shovel') >= 0 || nmL.indexOf('spade') >= 0 ||
        nmL.indexOf('hoe') >= 0 || nmL.indexOf('torch') >= 0
      );
      if (!isTarget) return true;
    }

    return false;
  }

  function installHook() {
    var T = T3();
    if (!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype) return false;
    var proto = T.WebGLRenderer.prototype;
    if (U.__protoHooked || (proto.render && proto.render.__toolsUhd338)) return true;
    U.__protoHooked = 1;
    var origRender = proto.render;

    function wrappedRender(sc, cam) {
      if (isOff() || !sc || !sc.isScene) {
        return origRender.apply(this, arguments);
      }

      var id = getSelId();
      var needCheck = (id !== lastId) || (pendingId === id && pendingTries > 0);
      if (!needCheck) {
        return origRender.apply(this, arguments);
      }

      var gR = findVmGrip(sc);
      if (!gR) {
        return origRender.apply(this, arguments);
      }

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

      var res = origRender.apply(this, arguments);

      if (pendingId === id && pendingTries > 0) {
        pendingTries--;
        if (tryUpgradeActive(T, gR, id)) {
          pendingId = 0;
          pendingTries = 0;
        }
      }

      return res;
    }

    wrappedRender.__toolsUhd338 = 1;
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
