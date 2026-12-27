
/* GLX-SINGER-BEAUTY-348 (v1.2.348): 4K UHD sculpted Singer model with
   multi-layered flowing blonde hair and smooth musical choreography.
   - Hooks cleanly into window.__sing1316 (newly placed, restored saved, and held item).
   - 6 shared SkinnedMeshes per singer (<= 12 draw calls), 0 dynamic lights,
     0 extra rAF loops, 0 per-frame allocations, 0 external fetches, 0 deletions.
   - Off-switches: ?noSinger348=1 | window.__noSinger348 = true | localStorage.glen_nosinger348 = '1'
   - QA API: window.__singer348 = { stats(), buildPreviewRig(), poseAt(t) } */
(function singerBeauty348(W) {
  'use strict';

  function isOff() {
    try { if (W.__noSinger348) return true; } catch (_) {}
    try { if (typeof location !== 'undefined' && /[?&]noSinger348=1\b/.test(location.search)) return true; } catch (_) {}
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_nosinger348') === '1') return true; } catch (_) {}
    return false;
  }

  var OFF = isOff();
  var API = W.__singer348 = {
    on: !OFF,
    version: '1.2.348',
    upgraded: 0,
    drawCallsPerSinger: 6,
    bonesPerSinger: 27,
    frames: 0,
    lastT: 0,
    err: null,
    _previewRig: null,
    stats: function () {
      var S = W.__sing1316;
      var active = 0;
      if (S && Array.isArray(S.list)) {
        for (var i = 0; i < S.list.length; i++) {
          if (S.list[i] && S.list[i].__singer348) active++;
        }
      }
      return {
        on: API.on,
        version: API.version,
        upgradedTotal: API.upgraded,
        activeUpgraded: active,
        drawCallsPerSinger: API.drawCallsPerSinger,
        bonesPerSinger: API.bonesPerSinger,
        frames: API.frames,
        lastT: +API.lastT.toFixed(3),
        err: API.err
      };
    }
  };

  if (OFF) return;

  function T3() {
    return (typeof THREE !== 'undefined' && THREE) || (W && W.THREE) || null;
  }
  function setErr(where, e) {
    if (!API.err) API.err = where + ': ' + String(e && e.stack || e).slice(0, 260);
  }

  // ==================== BONE DEFINITIONS (27 BONES, 32-UNIT HEIGHT) ====================
  // Format: [name, parentIndex, lx, ly, lz]
  var BONE_DEFS = [
    ['root',           -1,  0.00,  0.00,  0.00], // 0
    ['hips',            0,  0.00, 16.60,  0.00], // 1
    ['waist',           1,  0.00,  3.00,  0.00], // 2  world y=19.60
    ['chest',           2,  0.00,  3.20,  0.00], // 3  world y=22.80
    ['neck',            3,  0.00,  2.55,  0.00], // 4  world y=25.35
    ['head',            4,  0.00,  1.45,  0.00], // 5  world y=26.80
    ['skirt',           1,  0.00,  0.90,  0.00], // 6  world y=17.50
    ['thighL',          1,  1.52, -0.60,  0.00], // 7  world (1.52, 16.00, 0)
    ['kneeL',           7, -0.08, -7.00,  0.10], // 8  world (1.44,  9.00, 0.1)
    ['ankleL',          8, -0.04, -7.00, -0.10], // 9  world (1.40,  2.00, 0)
    ['thighR',          1, -1.52, -0.60,  0.00], // 10 world (-1.52, 16.00, 0)
    ['kneeR',          10,  0.08, -7.00,  0.10], // 11 world (-1.44,  9.00, 0.1)
    ['ankleR',         11,  0.04, -7.00, -0.10], // 12 world (-1.40,  2.00, 0)
    ['shoulderL',       3,  2.85,  1.95, -0.10], // 13 world (2.85, 24.75, -0.1)
    ['elbowL',         13,  0.65, -4.15,  0.00], // 14 world (3.50, 20.60, -0.1)
    ['handL',          14,  0.25, -3.90,  0.30], // 15 world (3.75, 16.70, 0.2)
    ['shoulderR',       3, -2.85,  1.95, -0.10], // 16 world (-2.85, 24.75, -0.1)
    ['elbowR',         16, -0.65, -4.15,  0.00], // 17 world (-3.50, 20.60, -0.1)
    ['handR',          17, -0.25, -3.90,  0.30], // 18 world (-3.75, 16.70, 0.2)
    ['hairBackUpper',   5,  0.00,  1.80, -1.65], // 19 world (0, 28.60, -1.65)
    ['hairBackLower',  19,  0.00, -5.20, -0.55], // 20 world (0, 23.40, -2.20)
    ['hairSideLUpper',  5,  1.70,  1.55, -0.25], // 21 world (1.70, 28.35, -0.25)
    ['hairSideLLower', 21,  0.55, -4.30, -0.10], // 22 world (2.25, 24.05, -0.35)
    ['hairSideRUpper',  5, -1.70,  1.55, -0.25], // 23 world (-1.70, 28.35, -0.25)
    ['hairSideRLower', 23, -0.55, -4.30, -0.10], // 24 world (-2.25, 24.05, -0.35)
    ['hairFrameL',      5,  1.30,  2.15,  1.05], // 25 world (1.30, 28.95, 1.05)
    ['hairFrameR',      5, -1.30,  2.15,  1.05]  // 26 world (-1.30, 28.95, 1.05)
  ];

  var B = {};
  for (var bi = 0; bi < BONE_DEFS.length; bi++) B[BONE_DEFS[bi][0]] = bi;

  // ==================== PROCEDURAL 512x512 CANVAS TEXTURES ====================
  function makeCanvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function makeTex(THREE, canvas, repeat) {
    if (!canvas) return null;
    var t = new THREE.CanvasTexture(canvas);
    if (repeat) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    } else {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    }
    try { if (THREE.sRGBEncoding != null) t.encoding = THREE.sRGBEncoding; } catch (_) {}
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }

  // 1) 1024x1024 High-Craft Glamorous Popstar Face Texture (Version 1+ Painted Beauty)
  function paintFaceTexture(THREE) {
    var c = makeCanvas(1024, 1024);
    if (!c) return null;
    var g = c.getContext('2d');

    // Rich warm fair-rose skin base (stays warm and dimensional under bright stage lights)
    var bg = g.createLinearGradient(0, 0, 0, 1024);
    bg.addColorStop(0.00, '#dca88a');
    bg.addColorStop(0.28, '#ecbc9f');
    bg.addColorStop(0.62, '#e7b395');
    bg.addColorStop(1.00, '#d29879');
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 1024);

    // Luminous center-face highlight (forehead, nose bridge, upper cheeks, chin)
    var glow = g.createRadialGradient(512, 530, 32, 512, 530, 276);
    glow.addColorStop(0.0, 'rgba(255, 228, 212, 0.56)');
    glow.addColorStop(0.52, 'rgba(248, 210, 188, 0.22)');
    glow.addColorStop(1.0, 'rgba(205, 146, 118, 0.0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 1024, 1024);

    // Soft contour shading under jawline & sides of face
    var jaw = g.createLinearGradient(0, 796, 0, 1024);
    jaw.addColorStop(0.0, 'rgba(155, 96, 74, 0.0)');
    jaw.addColorStop(0.5, 'rgba(155, 96, 74, 0.22)');
    jaw.addColorStop(1.0, 'rgba(140, 82, 62, 0.34)');
    g.fillStyle = jaw;
    g.fillRect(0, 796, 1024, 228);

    // Soft airbrushed rosy blush on cheekbones + subtle luminous upper-cheek glow
    var cheekOffsets = [-88, 88];
    for (var ci = 0; ci < 2; ci++) {
      var cx = 512 + cheekOffsets[ci];
      var bl = g.createRadialGradient(cx, 628, 8, cx, 628, 64);
      bl.addColorStop(0.0, 'rgba(230, 112, 124, 0.40)');
      bl.addColorStop(0.48, 'rgba(236, 134, 142, 0.18)');
      bl.addColorStop(1.0, 'rgba(236, 134, 142, 0.0)');
      g.fillStyle = bl;
      g.beginPath();
      g.ellipse(cx, 628, 64, 38, 0, 0, Math.PI * 2);
      g.fill();

      var ckHi = g.createRadialGradient(cx + (ci === 0 ? -6 : 6), 598, 4, cx + (ci === 0 ? -6 : 6), 598, 34);
      ckHi.addColorStop(0.0, 'rgba(255, 240, 232, 0.32)');
      ckHi.addColorStop(1.0, 'rgba(255, 240, 232, 0.0)');
      g.fillStyle = ckHi;
      g.beginPath();
      g.ellipse(cx + (ci === 0 ? -6 : 6), 598, 34, 18, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Refined delicate nose bridge highlight + soft tip highlight & gentle contour
    var noseHi = g.createLinearGradient(512, 532, 512, 650);
    noseHi.addColorStop(0.0, 'rgba(255, 242, 234, 0.0)');
    noseHi.addColorStop(0.45, 'rgba(255, 242, 234, 0.44)');
    noseHi.addColorStop(0.84, 'rgba(255, 246, 238, 0.62)');
    noseHi.addColorStop(1.0, 'rgba(255, 242, 234, 0.0)');
    g.fillStyle = noseHi;
    g.beginPath();
    g.ellipse(512, 594, 8.5, 44, 0, 0, Math.PI * 2);
    g.fill();

    // Soft nose tip highlight dot
    var tipGlow = g.createRadialGradient(512, 636, 2, 512, 636, 12);
    tipGlow.addColorStop(0.0, 'rgba(255, 248, 242, 0.56)');
    tipGlow.addColorStop(1.0, 'rgba(255, 248, 242, 0.0)');
    g.fillStyle = tipGlow;
    g.beginPath();
    g.ellipse(512, 636, 11, 8, 0, 0, Math.PI * 2);
    g.fill();

    // Soft side-of-nose contour shadows
    g.fillStyle = 'rgba(168, 106, 84, 0.17)';
    g.beginPath(); g.ellipse(494, 606, 7.5, 32, 0.12, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(530, 606, 7.5, 32, -0.12, 0, Math.PI * 2); g.fill();
    // Delicate nostrils & tip underside shadow
    g.fillStyle = 'rgba(146, 86, 68, 0.26)';
    g.beginPath(); g.ellipse(512, 658, 16.5, 6.4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(122, 68, 54, 0.36)';
    g.beginPath(); g.ellipse(500, 654, 4.8, 2.8, -0.25, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(524, 654, 4.8, 2.8, 0.25, 0, Math.PI * 2); g.fill();

    // Large, expressive, sparkling glam popstar eyes (x=450, 574; y=536 -> v=0.476)
    function drawEye(ex, ey, dir) {
      g.save();
      g.translate(ex, ey);

      // Warm golden-rose shimmer eyeshadow
      var sh = g.createRadialGradient(0, -16, 6, 0, -10, 54);
      sh.addColorStop(0.0, 'rgba(198, 128, 98, 0.48)');
      sh.addColorStop(0.55, 'rgba(220, 156, 128, 0.22)');
      sh.addColorStop(1.0, 'rgba(220, 156, 128, 0.0)');
      g.fillStyle = sh;
      g.beginPath();
      g.ellipse(0, -12, 52, 32, dir * -0.08, 0, Math.PI * 2);
      g.fill();

      // Delicate upper eyelid crease
      g.strokeStyle = 'rgba(132, 76, 58, 0.52)';
      g.lineWidth = 2.8;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-34 * dir, -16);
      g.quadraticCurveTo(0, -39, 37 * dir, -13);
      g.stroke();

      // Expressive oval eye sclera clip (taller, brighter, super expressive!)
      g.save();
      g.beginPath();
      g.moveTo(-35 * dir, 4);
      g.bezierCurveTo(-22 * dir, -27, 20 * dir, -28, 38 * dir, -1);
      g.bezierCurveTo(22 * dir, 21.6, -18 * dir, 21, -35 * dir, 4);
      g.closePath();
      g.fillStyle = '#fbfaff';
      g.fill();
      g.clip();

      // Soft upper sclera shadow under eyelashes
      var sclSh = g.createLinearGradient(0, -26, 0, 4);
      sclSh.addColorStop(0.0, 'rgba(112, 122, 162, 0.42)');
      sclSh.addColorStop(1.0, 'rgba(112, 122, 162, 0.0)');
      g.fillStyle = sclSh;
      g.fillRect(-44, -30, 88, 34);

      // Vibrant multi-depth sapphire-aqua iris with crisp dark limbal ring
      var ix = dir * -0.6, iy = -0.4;
      var irisG = g.createRadialGradient(ix, iy + 6.4, 3, ix, iy, 24.0);
      irisG.addColorStop(0.00, '#88f8ee');
      irisG.addColorStop(0.36, '#32aed0');
      irisG.addColorStop(0.68, '#1a609e');
      irisG.addColorStop(0.88, '#103468');
      irisG.addColorStop(1.00, '#0a1c38');
      g.fillStyle = irisG;
      g.beginPath();
      g.arc(ix, iy, 23.2, 0, Math.PI * 2);
      g.fill();

      // Subtle radial iris light fibers for gemstone depth
      g.strokeStyle = 'rgba(170, 248, 255, 0.24)';
      g.lineWidth = 1.6;
      for (var fi = 0; fi < 16; fi++) {
        var fa = (fi / 16) * Math.PI * 2;
        g.beginPath();
        g.moveTo(ix + Math.cos(fa) * 10.5, iy + Math.sin(fa) * 10.5);
        g.lineTo(ix + Math.cos(fa) * 19.5, iy + Math.sin(fa) * 19.5);
        g.stroke();
      }

      // Luminous crescent glow at lower iris
      g.strokeStyle = 'rgba(194, 254, 248, 0.76)';
      g.lineWidth = 3.2;
      g.beginPath();
      g.arc(ix, iy + 1.2, 13.0, 0.25, Math.PI - 0.25);
      g.stroke();

      // Rich deep pupil
      g.fillStyle = '#070d18';
      g.beginPath();
      g.arc(ix, iy - 0.8, 10.0, 0, Math.PI * 2);
      g.fill();

      // Crisp specular twin catchlights + delicate micro-sparkle
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(ix + 7.6, iy - 8.0, 6.8, 5.6, -0.3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.92)';
      g.beginPath();
      g.arc(ix - 7.4, iy + 8.0, 3.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.75)';
      g.beginPath();
      g.arc(ix + 10.6, iy + 1.4, 1.8, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Silky bold curved dark upper lash line with glam winged flick
      g.strokeStyle = '#160d0c';
      g.lineCap = 'round';
      g.lineWidth = 8.0;
      g.beginPath();
      g.moveTo(-34.0 * dir, 3.2);
      g.bezierCurveTo(-20 * dir, -26.4, 20 * dir, -27.2, 38.4 * dir, -2.4);
      g.stroke();

      // Feathered outer wing + delicate fanned lashes
      g.lineWidth = 4.8;
      g.beginPath();
      g.moveTo(33.0 * dir, -7.0);
      g.quadraticCurveTo(43.0 * dir, -12.4, 49.0 * dir, -18.4);
      g.stroke();
      g.lineWidth = 2.8;
      g.beginPath();
      g.moveTo(27.0 * dir, -15.6); g.lineTo(37.5 * dir, -26.0);
      g.moveTo(19.0 * dir, -20.2); g.lineTo(26.5 * dir, -30.6);
      g.moveTo(10.0 * dir, -22.6); g.lineTo(14.5 * dir, -31.8);
      g.moveTo( 1.0 * dir, -23.0); g.lineTo( 3.0 * dir, -30.6);
      g.stroke();

      // Soft lower lash line
      g.strokeStyle = 'rgba(72, 46, 40, 0.48)';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(-26 * dir, 10.4);
      g.quadraticCurveTo(0, 21.2, 31.0 * dir, 6.4);
      g.stroke();

      g.restore();
    }
    drawEye(450, 536, -1);
    drawEye(574, 536, 1);

    // Gracefully arched warm golden-brown eyebrows with soft tapered tail
    function drawBrow(bx, by, dir) {
      g.save();
      g.translate(bx, by);
      var brG = g.createLinearGradient(-36 * dir, 0, 42 * dir, 0);
      brG.addColorStop(0.0, 'rgba(128, 86, 46, 0.78)');
      brG.addColorStop(0.35, 'rgba(122, 82, 44, 0.96)');
      brG.addColorStop(0.82, 'rgba(116, 76, 40, 0.92)');
      brG.addColorStop(1.0, 'rgba(128, 86, 46, 0.65)');
      g.fillStyle = brG;
      g.beginPath();
      g.moveTo(-36 * dir, 6.0);
      g.quadraticCurveTo(-2 * dir, -17.0, 42 * dir, 2.0);
      g.quadraticCurveTo(2 * dir, -7.2, -36 * dir, 11.2);
      g.closePath();
      g.fill();
      g.restore();
    }
    drawBrow(450, 478, -1);
    drawBrow(574, 478, 1);

    // Full softly smiling rose-pink glossy Cupid's bow lips (x=512, y=730)
    var ly = 730;
    // Soft shadow directly below lower lip for 3D fullness
    g.fillStyle = 'rgba(156, 94, 78, 0.22)';
    g.beginPath();
    g.ellipse(512, ly + 31, 26, 7.6, 0, 0, Math.PI * 2);
    g.fill();

    // Upper lip with crisp Cupid's bow & gentle upturned smile corners
    var upLip = g.createLinearGradient(512, ly - 20, 512, ly + 4);
    upLip.addColorStop(0.0, '#de5c76');
    upLip.addColorStop(1.0, '#b83e58');
    g.fillStyle = upLip;
    g.beginPath();
    g.moveTo(460, ly - 1.0);
    g.bezierCurveTo(478, ly - 19.0, 498, ly - 21.0, 512, ly - 10.4);
    g.bezierCurveTo(526, ly - 21.0, 546, ly - 19.0, 564, ly - 1.0);
    g.quadraticCurveTo(512, ly + 9.6, 460, ly - 1.0);
    g.closePath();
    g.fill();

    // Lower lip
    var loLip = g.createLinearGradient(512, ly + 2, 512, ly + 32);
    loLip.addColorStop(0.0, '#ec728a');
    loLip.addColorStop(0.70, '#d85670');
    loLip.addColorStop(1.0, '#b23c56');
    g.fillStyle = loLip;
    g.beginPath();
    g.moveTo(462, ly - 0.4);
    g.quadraticCurveTo(512, ly + 9.2, 562, ly - 0.4);
    g.bezierCurveTo(548, ly + 30.0, 476, ly + 30.0, 462, ly - 0.4);
    g.closePath();
    g.fill();

    // Warm smile parting line
    g.strokeStyle = 'rgba(116, 28, 46, 0.62)';
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(460, ly - 1.0);
    g.quadraticCurveTo(512, ly + 10.4, 564, ly - 1.0);
    g.stroke();

    // Glossy pearl lip highlights
    g.fillStyle = 'rgba(255, 240, 248, 0.72)';
    g.beginPath();
    g.ellipse(512, ly + 15.6, 22.0, 5.4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.64)';
    g.beginPath();
    g.ellipse(502, ly - 11.4, 7.2, 2.4, -0.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(522, ly - 11.4, 6.2, 2.0, 0.2, 0, Math.PI * 2);
    g.fill();

    // Soft blonde scalp blend at very top of cranium
    var topShade = g.createLinearGradient(0, 0, 0, 296);
    topShade.addColorStop(0.0, '#b8862e');
    topShade.addColorStop(0.65, '#cfa04c');
    topShade.addColorStop(1.0, 'rgba(234, 185, 156, 0.0)');
    g.fillStyle = topShade;
    g.fillRect(0, 0, 1024, 296);

    return makeTex(THREE, c, false);
  }

  // 2) 1024x1024 Silky Sunlit Golden-Blonde Hair Texture (Smooth Salon Sheen, Zero Grain)
  function paintHairTexture(THREE) {
    var c = makeCanvas(1024, 1024);
    if (!c) return null;
    var g = c.getContext('2d');

    var base = g.createLinearGradient(0, 0, 0, 1024);
    base.addColorStop(0.00, '#a07222');
    base.addColorStop(0.18, '#c89638');
    base.addColorStop(0.48, '#e6bc58');
    base.addColorStop(0.76, '#f2ce74');
    base.addColorStop(1.00, '#d2a446');
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);

    var seed = 1337;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var i = 0; i < 820; i++) {
      var x = rnd() * 1024;
      var w = 1.2 + rnd() * 3.8;
      var bright = rnd();
      if (bright > 0.62) {
        g.strokeStyle = 'rgba(255, 248, 206, ' + (0.14 + rnd() * 0.22).toFixed(2) + ')';
      } else if (bright < 0.34) {
        g.strokeStyle = 'rgba(162, 114, 38, ' + (0.08 + rnd() * 0.12).toFixed(2) + ')';
      } else {
        g.strokeStyle = 'rgba(226, 180, 76, ' + (0.14 + rnd() * 0.18).toFixed(2) + ')';
      }
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, 0);
      var wave = (rnd() - 0.5) * 24;
      g.bezierCurveTo(x + wave, 340, x - wave, 680, x + wave * 0.4, 1024);
      g.stroke();
    }

    // Two luminous silky combed sheen bands
    var sheen1 = g.createLinearGradient(0, 220, 0, 420);
    sheen1.addColorStop(0.0, 'rgba(255, 250, 222, 0.0)');
    sheen1.addColorStop(0.5, 'rgba(255, 250, 222, 0.36)');
    sheen1.addColorStop(1.0, 'rgba(255, 250, 222, 0.0)');
    g.fillStyle = sheen1;
    g.fillRect(0, 220, 1024, 200);

    var sheen2 = g.createLinearGradient(0, 610, 0, 790);
    sheen2.addColorStop(0.0, 'rgba(255, 248, 216, 0.0)');
    sheen2.addColorStop(0.5, 'rgba(255, 248, 216, 0.24)');
    sheen2.addColorStop(1.0, 'rgba(255, 248, 216, 0.0)');
    g.fillStyle = sheen2;
    g.fillRect(0, 610, 1024, 180);

    return makeTex(THREE, c, true);
  }

  // 3) 1024x1024 Sparkling Gold & Rose-Pearl Sequined Stage Dress Texture
  function paintDressTexture(THREE) {
    var c = makeCanvas(1024, 1024);
    if (!c) return null;
    var g = c.getContext('2d');

    var base = g.createLinearGradient(0, 0, 0, 1024);
    base.addColorStop(0.00, '#f8dc7c');
    base.addColorStop(0.28, '#e4b23c');
    base.addColorStop(0.55, '#d49a26');
    base.addColorStop(0.85, '#ecbe50');
    base.addColorStop(1.00, '#be821a');
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);

    // Soft silk pleat shading bands
    for (var px = 0; px < 1024; px += 64) {
      var pg = g.createLinearGradient(px, 0, px + 64, 0);
      pg.addColorStop(0.0, 'rgba(255, 238, 186, 0.20)');
      pg.addColorStop(0.5, 'rgba(148, 86, 16, 0.18)');
      pg.addColorStop(1.0, 'rgba(255, 238, 186, 0.20)');
      g.fillStyle = pg;
      g.fillRect(px, 0, 64, 1024);
    }

    // Crisp shimmering sequins grid
    var seed = 4242;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var row = 0; row < 64; row++) {
      var y = row * 16.0 + 8;
      var xOff = (row % 2) * 8.0;
      for (var col = 0; col < 64; col++) {
        var x = col * 16.0 + xOff;
        var r = rnd();
        if (r > 0.87) {
          g.fillStyle = 'rgba(255, 253, 240, 0.92)';
        } else if (r > 0.62) {
          g.fillStyle = 'rgba(254, 218, 126, 0.66)';
        } else if (r > 0.35) {
          g.fillStyle = 'rgba(234, 166, 122, 0.42)';
        } else {
          g.fillStyle = 'rgba(168, 108, 22, 0.44)';
        }
        g.beginPath();
        g.arc(x, y, 5.2, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Luminous gold & crystal waist belt accent around v = 0.56 (y = 430..484)
    var belt = g.createLinearGradient(0, 424, 0, 492);
    belt.addColorStop(0.0, '#fff9dc');
    belt.addColorStop(0.5, '#eab83c');
    belt.addColorStop(1.0, '#a66e14');
    g.fillStyle = belt;
    g.fillRect(0, 430, 1024, 52);
    for (var bx = 32; bx < 1024; bx += 64) {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(bx, 440); g.lineTo(bx + 12, 456); g.lineTo(bx, 472); g.lineTo(bx - 12, 456);
      g.closePath();
      g.fill();
    }

    // Shimmering gold hemline trim at bottom of skirt (y = 976..1024)
    var hem = g.createLinearGradient(0, 976, 0, 1024);
    hem.addColorStop(0.0, 'rgba(255, 246, 206, 0.0)');
    hem.addColorStop(0.5, 'rgba(255, 244, 194, 0.48)');
    hem.addColorStop(1.0, 'rgba(255, 252, 228, 0.72)');
    g.fillStyle = hem;
    g.fillRect(0, 976, 1024, 48);

    return makeTex(THREE, c, true);
  }

  // 4) 256x256 Metallic Gold Stage Boots Texture
  function paintBootsTexture(THREE) {
    var c = makeCanvas(256, 256);
    if (!c) return null;
    var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0.00, '#f4d46c');
    gr.addColorStop(0.35, '#d49e22');
    gr.addColorStop(0.65, '#f2ca58');
    gr.addColorStop(1.00, '#9e6810');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255, 248, 214, 0.24)';
    g.fillRect(118, 0, 20, 256);
    g.strokeStyle = 'rgba(110, 72, 10, 0.38)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke();
    g.fillStyle = '#fff2b6';
    g.fillRect(0, 0, 256, 12);
    return makeTex(THREE, c, true);
  }

  // 5) 128x128 Chrome & Satin-Black Studio Microphone Texture (v=0..0.72 handle, 0.72..0.80 gold ring, 0.80..1 chrome grille)
  function paintMicTexture(THREE) {
    var c = makeCanvas(128, 128);
    if (!c) return null;
    var g = c.getContext('2d');
    // Top of canvas (y=0..30 -> v=0.77..1.0): sparkling chrome mesh grille
    var gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0.0, '#98a4b4'); gr.addColorStop(0.45, '#f4f7fc'); gr.addColorStop(1.0, '#8894a6');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 32);
    g.strokeStyle = 'rgba(50, 58, 72, 0.45)';
    g.lineWidth = 1.2;
    for (var d = -32; d < 160; d += 8) {
      g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 32, 32); g.stroke();
      g.beginPath(); g.moveTo(d + 32, 0); g.lineTo(d, 32); g.stroke();
    }
    // Gold collar ring (y=32..42)
    g.fillStyle = '#f4c848';
    g.fillRect(0, 32, 128, 10);
    // Sleek satin-black microphone body (y=42..128)
    var bd = g.createLinearGradient(0, 0, 128, 0);
    bd.addColorStop(0.0, '#181b22'); bd.addColorStop(0.4, '#363c48'); bd.addColorStop(1.0, '#12151a');
    g.fillStyle = bd;
    g.fillRect(0, 42, 128, 86);
    return makeTex(THREE, c, false);
  }

  // ==================== GEOMETRY ACCUMULATOR (WITH SMOOTH SKIN WEIGHTS) ====================
  function createBucket() {
    return { pos: [], uv: [], si: [], sw: [], idx: [], count: 0 };
  }

  function pushVert(b, x, y, z, u, v, i0, w0, i1, w1, i2, w2) {
    b.pos.push(x, y, z);
    b.uv.push(u, v);
    var s = (w0 || 0) + (w1 || 0) + (w2 || 0);
    if (s <= 1e-6) { w0 = 1; w1 = 0; w2 = 0; s = 1; }
    b.si.push(i0 || 0, i1 || 0, i2 || 0, 0);
    b.sw.push((w0 || 0) / s, (w1 || 0) / s, (w2 || 0) / s, 0);
    return b.count++;
  }

  function finalizeBucket(THREE, b) {
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(b.sw, 4));
    geo.setIndex(b.idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    if (geo.boundingSphere) geo.boundingSphere.radius = Math.max(geo.boundingSphere.radius, 24);
    return geo;
  }

  function addLoft(b, rings, segs, capBottom, capTop) {
    var start = b.count;
    var stride = segs + 1;
    for (var r = 0; r < rings.length; r++) {
      var R = rings[r];
      for (var s = 0; s <= segs; s++) {
        var u = s / segs;
        var ang = u * Math.PI * 2;
        var sx = -Math.sin(ang);
        var sz = -Math.cos(ang);
        var ox = sx * R.rx, oz = sz * R.rz, oy = 0;
        if (R.shapeFn) {
          var mod = R.shapeFn(ang, u, R);
          ox = mod[0]; oy = mod[1]; oz = mod[2];
        }
        pushVert(b, R.cx + ox, R.cy + oy, R.cz + oz, u, R.v, R.i0, R.w0, R.i1 || 0, R.w1 || 0, R.i2 || 0, R.w2 || 0);
      }
    }
    for (var r2 = 0; r2 < rings.length - 1; r2++) {
      var rowA = start + r2 * stride;
      var rowB = start + (r2 + 1) * stride;
      for (var s2 = 0; s2 < segs; s2++) {
        var a = rowA + s2, c = rowA + s2 + 1;
        var d = rowB + s2, e = rowB + s2 + 1;
        b.idx.push(a, c, e, a, e, d);
      }
    }
    if (capBottom && rings.length > 0) {
      var rb = rings[0];
      var cb = pushVert(b, rb.cx, rb.cy, rb.cz, 0.5, rb.v, rb.i0, rb.w0, rb.i1 || 0, rb.w1 || 0, 0, 0);
      for (var sb = 0; sb < segs; sb++) b.idx.push(cb, start + sb + 1, start + sb);
    }
    if (capTop && rings.length > 0) {
      var rt = rings[rings.length - 1];
      var topRow = start + (rings.length - 1) * stride;
      var ct = pushVert(b, rt.cx, rt.cy, rt.cz, 0.5, rt.v, rt.i0, rt.w0, rt.i1 || 0, rt.w1 || 0, 0, 0);
      for (var st = 0; st < segs; st++) b.idx.push(ct, topRow + st, topRow + st + 1);
    }
  }

  // Smooth rounded sculpted silk hair lock (10-seg oval cross-section, zero hard creases)
  function addHairLock(b, pts, crossSegs) {
    var cs = crossSegs || 10;
    var start = b.count;
    var stride = cs + 1;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var t = i / (pts.length - 1);
      var prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      var tx = next.x - prev.x, ty = next.y - prev.y, tz = next.z - prev.z;
      var tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      var roll = p.roll || 0;
      var upX = Math.sin(roll), upY = 0, upZ = Math.cos(roll);
      var sx = ty * upZ - tz * upY;
      var sy = tz * upX - tx * upZ;
      var sz = tx * upY - ty * upX;
      var sl = Math.hypot(sx, sy, sz);
      if (sl < 0.05) { sx = 1; sy = 0; sz = 0; sl = 1; }
      sx /= sl; sy /= sl; sz /= sl;
      var nx = sy * tz - sz * ty;
      var ny = sz * tx - sx * tz;
      var nz = sx * ty - sy * tx;

      for (var j = 0; j <= cs; j++) {
        var u = j / cs;
        var ang = u * Math.PI * 2;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var ox = ca * p.w;
        var oz = sa * p.thick;
        var vx = p.x + sx * ox + nx * oz;
        var vy = p.y + sy * ox + ny * oz;
        var vz = p.z + sz * ox + nz * oz;
        pushVert(b, vx, vy, vz, u, 1 - t, p.i0, p.w0, p.i1 || 0, p.w1 || 0, 0, 0);
      }
    }
    for (var i2 = 0; i2 < pts.length - 1; i2++) {
      var rA = start + i2 * stride, rB = start + (i2 + 1) * stride;
      for (var j2 = 0; j2 < cs; j2++) {
        var a = rA + j2, c = rA + j2 + 1, d = rB + j2, e = rB + j2 + 1;
        b.idx.push(a, d, e, a, e, c);
      }
    }
  }

  // ==================== BUILD SHARED 4K SINGER ASSETS (ONCE) ====================
  var SHARED = null;

  function buildSharedAssets(THREE) {
    if (SHARED) return SHARED;

    var faceBucket = createBucket();
    var bodyBucket = createBucket();
    var dressBucket = createBucket();
    var bootsBucket = createBucket();
    var hairBucket = createBucket();
    var micBucket = createBucket();

    // ---------- 1. ANATOMICAL FEMININE HEAD + NECK (faceBucket) ----------
    // Head center around y = 28.95, chin y = 26.75, crown y = 31.15
    var headRings = [];
    var hSteps = 32;
    for (var hi = 0; hi <= hSteps; hi++) {
      var v = hi / hSteps;
      var phi = (v - 0.5) * Math.PI;
      var cPhi = Math.cos(phi);
      var sPhi = Math.sin(phi);
      var cy = 28.95 + sPhi * 2.20;
      var jawTaper = v < 0.45 ? (0.60 + 0.40 * Math.pow(Math.sin((v / 0.45) * Math.PI * 0.5), 0.92)) : 1.0;
      var rx = Math.max(0.06, cPhi * 1.77 * jawTaper);
      var rz = Math.max(0.06, cPhi * 1.89 * (v < 0.35 ? (0.78 + 0.22 * (v / 0.35)) : 1.0));
      (function (vv, rrx, rrz) {
        headRings.push({
          cx: 0, cy: cy, cz: 0.05, rx: rrx, rz: rrz, v: vv,
          i0: B.head, w0: 1,
          shapeFn: function (ang, u) {
            var sx = -Math.sin(ang);
            var sz = -Math.cos(ang);
            var ox = sx * rrx;
            var oz = sz * rrz;
            var oy = 0;
            if (sz > 0.15) {
              var du = Math.abs(u - 0.5);
              // Delicate sculpted nose bridge & tip
              if (du < 0.050 && vv > 0.33 && vv < 0.54) {
                var nU = Math.cos((du / 0.050) * Math.PI * 0.5);
                var nV = Math.sin(((vv - 0.33) / 0.21) * Math.PI);
                var tipBoost = vv < 0.42 ? Math.sin(((vv - 0.33) / 0.09) * Math.PI) * 0.14 : 0;
                oz += (nU * nU * nV * 0.15 + nU * nU * tipBoost * 0.75);
              }
              // Gentle eye socket recess (aligned to eye center du~0.060, v~0.476)
              var eDu = Math.abs(du - 0.060);
              var eDv = Math.abs(vv - 0.476);
              if (eDu < 0.048 && eDv < 0.068) {
                var eF = Math.cos((eDu / 0.048) * Math.PI * 0.5) * Math.cos((eDv / 0.068) * Math.PI * 0.5);
                oz -= eF * 0.08;
              }
              // Soft high cheekbones
              var cDu = Math.abs(du - 0.088);
              var cDv = Math.abs(vv - 0.39);
              if (cDu < 0.062 && cDv < 0.075) {
                var cF = Math.cos((cDu / 0.062) * Math.PI * 0.5) * Math.cos((cDv / 0.075) * Math.PI * 0.5);
                oz += cF * 0.09;
                ox += (u > 0.5 ? 1 : -1) * cF * 0.05;
              }
              // Soft contoured lips (aligned to v~0.285)
              if (du < 0.055 && vv > 0.23 && vv < 0.33) {
                var lU = Math.cos((du / 0.055) * Math.PI * 0.5);
                var lV = Math.sin(((vv - 0.23) / 0.10) * Math.PI);
                oz += lU * lV * 0.11;
              }
              // Delicate feminine chin
              if (vv < 0.22 && du < 0.068) {
                var chU = Math.cos((du / 0.068) * Math.PI * 0.5);
                var chV = Math.sin((vv / 0.22) * Math.PI);
                oz += chU * chV * 0.08;
              }
            }
            return [ox, oy, oz];
          }
        });
      })(v, rx, rz);
    }
    addLoft(faceBucket, headRings, 48, false, false);

    // Slender graceful neck (shorter & refined)
    var neckRings = [
      { cx: 0, cy: 24.95, cz: -0.05, rx: 1.12, rz: 1.00, v: 0.03, i0: B.chest, w0: 0.75, i1: B.neck, w1: 0.25 },
      { cx: 0, cy: 25.55, cz: -0.02, rx: 0.72, rz: 0.70, v: 0.04, i0: B.neck,  w0: 0.85, i1: B.chest, w1: 0.15 },
      { cx: 0, cy: 26.25, cz:  0.00, rx: 0.68, rz: 0.68, v: 0.05, i0: B.neck,  w0: 0.55, i1: B.head,  w1: 0.45 },
      { cx: 0, cy: 27.05, cz:  0.02, rx: 0.80, rz: 0.82, v: 0.06, i0: B.head,  w0: 0.90, i1: B.neck,  w1: 0.10 }
    ];
    addLoft(faceBucket, neckRings, 18, false, false);

    // ---------- 2. SCULPTED BODY: SHOULDERS, ARMS, HANDS, THIGHS (bodyBucket) ----------
    var collarRings = [
      { cx: 0, cy: 23.10, cz: -0.05, rx: 2.30, rz: 1.42, v: 0.2, i0: B.chest, w0: 1 },
      { cx: 0, cy: 24.30, cz: -0.08, rx: 2.68, rz: 1.28, v: 0.5, i0: B.chest, w0: 1 },
      { cx: 0, cy: 24.95, cz: -0.08, rx: 2.28, rz: 1.12, v: 0.8, i0: B.chest, w0: 0.85, i1: B.neck, w1: 0.15 },
      { cx: 0, cy: 25.25, cz: -0.06, rx: 1.18, rz: 0.90, v: 1.0, i0: B.neck,  w0: 0.65, i1: B.chest, w1: 0.35 }
    ];
    addLoft(bodyBucket, collarRings, 20, true, true);

    function buildArm(sgn, bSh, bEl, bHa) {
      var armRings = [
        { cx: sgn * 2.66, cy: 24.80, cz: -0.10, rx: 0.68, rz: 0.68, v: 0.00, i0: B.chest, w0: 0.42, i1: bSh, w1: 0.58 },
        { cx: sgn * 3.00, cy: 24.32, cz: -0.10, rx: 0.62, rz: 0.62, v: 0.12, i0: bSh,   w0: 0.95, i1: B.chest, w1: 0.05 },
        { cx: sgn * 3.26, cy: 22.65, cz: -0.10, rx: 0.52, rz: 0.53, v: 0.32, i0: bSh,   w0: 1.00 },
        { cx: sgn * 3.46, cy: 21.15, cz: -0.10, rx: 0.45, rz: 0.46, v: 0.46, i0: bSh,   w0: 0.65, i1: bEl, w1: 0.35 },
        { cx: sgn * 3.52, cy: 20.45, cz: -0.06, rx: 0.43, rz: 0.44, v: 0.53, i0: bEl,   w0: 0.75, i1: bSh, w1: 0.25 },
        { cx: sgn * 3.63, cy: 18.80, cz:  0.06, rx: 0.41, rz: 0.41, v: 0.70, i0: bEl,   w0: 1.00 },
        { cx: sgn * 3.73, cy: 17.08, cz:  0.18, rx: 0.31, rz: 0.29, v: 0.86, i0: bEl,   w0: 0.45, i1: bHa, w1: 0.55 },
        { cx: sgn * 3.75, cy: 16.40, cz:  0.24, rx: 0.31, rz: 0.40, v: 0.93, i0: bHa,   w0: 1.00 },
        { cx: sgn * 3.74, cy: 15.96, cz:  0.28, rx: 0.25, rz: 0.37, v: 1.00, i0: bHa,   w0: 1.00 }
      ];
      addLoft(bodyBucket, armRings, 16, true, true);

      // Delicate sculpted 4 fingers (curved gently for mic grip on R and graceful pose on L)
      var gripCurl = sgn < 0 ? 1.0 : 0.42;
      var fOffs = [-0.21, -0.07, 0.07, 0.20];
      var fLens = [0.68, 0.78, 0.74, 0.58];
      for (var fi = 0; fi < 4; fi++) {
        var fz = 0.28 + fOffs[fi];
        var fl = fLens[fi];
        var fRings = [
          { cx: sgn * 3.74, cy: 16.02, cz: fz, rx: 0.085, rz: 0.085, v: 0.0, i0: bHa, w0: 1 },
          { cx: sgn * (3.74 - 0.14 * gripCurl), cy: 16.02 - fl * 0.52, cz: fz + 0.06 * gripCurl, rx: 0.074, rz: 0.074, v: 0.55, i0: bHa, w0: 1 },
          { cx: sgn * (3.74 - 0.34 * gripCurl), cy: 16.02 - fl * 0.94, cz: fz + 0.10 * gripCurl, rx: 0.052, rz: 0.052, v: 1.0, i0: bHa, w0: 1 }
        ];
        addLoft(bodyBucket, fRings, 6, true, true);
      }
      // Sculpted thumb opposing the palm
      var tRings = [
        { cx: sgn * 3.66, cy: 16.46, cz: 0.52, rx: 0.105, rz: 0.105, v: 0.0, i0: bHa, w0: 1 },
        { cx: sgn * (3.54 - 0.10 * gripCurl), cy: 16.14, cz: 0.68, rx: 0.086, rz: 0.086, v: 0.55, i0: bHa, w0: 1 },
        { cx: sgn * (3.44 - 0.16 * gripCurl), cy: 15.88, cz: 0.72, rx: 0.060, rz: 0.060, v: 1.0, i0: bHa, w0: 1 }
      ];
      addLoft(bodyBucket, tRings, 6, true, true);
    }
    buildArm(1, B.shoulderL, B.elbowL, B.handL);
    buildArm(-1, B.shoulderR, B.elbowR, B.handR);

    function buildThigh(sgn, bTh, bKn) {
      var thighRings = [
        { cx: sgn * 1.52, cy: 16.30, cz: 0.00, rx: 1.22, rz: 1.26, v: 0.00, i0: B.hips, w0: 0.45, i1: bTh, w1: 0.55 },
        { cx: sgn * 1.51, cy: 14.50, cz: 0.04, rx: 1.14, rz: 1.18, v: 0.28, i0: bTh,  w0: 1.00 },
        { cx: sgn * 1.48, cy: 12.20, cz: 0.08, rx: 0.94, rz: 0.98, v: 0.58, i0: bTh,  w0: 1.00 },
        { cx: sgn * 1.45, cy: 10.10, cz: 0.10, rx: 0.78, rz: 0.82, v: 0.82, i0: bTh,  w0: 0.72, i1: bKn, w1: 0.28 },
        { cx: sgn * 1.44, cy:  8.80, cz: 0.10, rx: 0.73, rz: 0.75, v: 1.00, i0: bKn,  w0: 0.75, i1: bTh, w1: 0.25 }
      ];
      addLoft(bodyBucket, thighRings, 16, true, true);
    }
    buildThigh(1, B.thighL, B.kneeL);
    buildThigh(-1, B.thighR, B.kneeR);

    // ---------- 3. SPARKLING SEQUINED STAGE MINI-DRESS (dressBucket) ----------
    var dressRings = [
      { cx: 0, cy: 13.65, cz: 0.00, rx: 3.95, rz: 3.65, v: 0.00, i0: B.skirt, w0: 1.00 },
      { cx: 0, cy: 15.20, cz: 0.00, rx: 3.45, rz: 3.15, v: 0.18, i0: B.skirt, w0: 0.92, i1: B.hips, w1: 0.08 },
      { cx: 0, cy: 16.85, cz: 0.00, rx: 2.85, rz: 2.45, v: 0.36, i0: B.skirt, w0: 0.65, i1: B.hips, w1: 0.35 },
      { cx: 0, cy: 18.25, cz: 0.00, rx: 2.30, rz: 1.78, v: 0.48, i0: B.hips,  w0: 0.65, i1: B.waist, w1: 0.35 },
      { cx: 0, cy: 19.55, cz: 0.00, rx: 1.90, rz: 1.44, v: 0.56, i0: B.waist, w0: 0.85, i1: B.hips, w1: 0.15 },
      { cx: 0, cy: 20.85, cz: 0.04, rx: 2.15, rz: 1.62, v: 0.68, i0: B.waist, w0: 0.45, i1: B.chest, w1: 0.55 },
      { cx: 0, cy: 22.35, cz: 0.18, rx: 2.52, rz: 1.94, v: 0.84, i0: B.chest, w0: 1.00 },
      { cx: 0, cy: 23.35, cz: 0.08, rx: 2.42, rz: 1.64, v: 0.96, i0: B.chest, w0: 1.00 },
      { cx: 0, cy: 23.60, cz: 0.00, rx: 2.12, rz: 1.38, v: 1.00, i0: B.chest, w0: 1.00 }
    ];
    for (var di = 0; di < dressRings.length; di++) {
      (function (idx, R) {
        if (idx <= 3) {
          var pleatAmp = (3 - idx) * 0.095 + 0.03;
          R.shapeFn = function (ang) {
            var p = 1 + Math.sin(ang * 14) * pleatAmp;
            return [-Math.sin(ang) * R.rx * p, 0, -Math.cos(ang) * R.rz * p];
          };
        } else if (idx === 6) {
          R.shapeFn = function (ang) {
            var sx = -Math.sin(ang), sz = -Math.cos(ang);
            var front = Math.max(0, sz);
            var bustBoost = front * front * (0.28 + 0.14 * Math.sin(ang * 2) * Math.sin(ang * 2));
            return [sx * R.rx, 0, sz * (R.rz + bustBoost)];
          };
        } else if (idx >= 7) {
          R.shapeFn = function (ang) {
            var sx = -Math.sin(ang), sz = -Math.cos(ang);
            var dip = sz > 0.3 ? Math.pow((sz - 0.3) / 0.7, 2) * 0.42 : 0;
            return [sx * R.rx, -dip, sz * R.rz];
          };
        }
      })(di, dressRings[di]);
    }
    addLoft(dressBucket, dressRings, 32, false, true);

    // Delicate thin gold couture shoulder straps over collarbones (skinned to chest)
    for (var stSgn = -1; stSgn <= 1; stSgn += 2) {
      var strapPts = [
        { x: stSgn * 1.48, y: 23.38, z:  1.18, w: 0.17, thick: 0.07, roll: 0.0, i0: B.chest, w0: 1 },
        { x: stSgn * 1.66, y: 24.38, z:  0.84, w: 0.16, thick: 0.07, roll: 0.0, i0: B.chest, w0: 1 },
        { x: stSgn * 1.76, y: 25.04, z:  0.04, w: 0.16, thick: 0.07, roll: 0.0, i0: B.chest, w0: 1 },
        { x: stSgn * 1.62, y: 24.34, z: -0.88, w: 0.16, thick: 0.07, roll: 0.0, i0: B.chest, w0: 1 },
        { x: stSgn * 1.44, y: 23.34, z: -1.16, w: 0.17, thick: 0.07, roll: 0.0, i0: B.chest, w0: 1 }
      ];
      addHairLock(dressBucket, strapPts, 6);
    }

    // ---------- 4. METALLIC GOLD KNEE-HIGH STAGE BOOTS WITH HEELS (bootsBucket) ----------
    function buildBoot(sgn, bKn, bAn) {
      var shaftRings = [
        { cx: sgn * 1.40, cy: 1.55, cz:  0.10, rx: 0.62, rz: 0.80, v: 0.00, i0: bAn, w0: 1.00 },
        { cx: sgn * 1.41, cy: 2.30, cz:  0.02, rx: 0.56, rz: 0.64, v: 0.14, i0: bAn, w0: 0.55, i1: bKn, w1: 0.45 },
        { cx: sgn * 1.43, cy: 4.50, cz: -0.04, rx: 0.72, rz: 0.78, v: 0.42, i0: bKn, w0: 1.00 },
        { cx: sgn * 1.44, cy: 7.00, cz:  0.02, rx: 0.88, rz: 0.94, v: 0.74, i0: bKn, w0: 1.00 },
        { cx: sgn * 1.45, cy: 9.20, cz:  0.08, rx: 0.86, rz: 0.90, v: 0.94, i0: bKn, w0: 0.90 },
        { cx: sgn * 1.45, cy: 9.75, cz:  0.10, rx: 0.88, rz: 0.92, v: 1.00, i0: bKn, w0: 0.85 }
      ];
      addLoft(bootsBucket, shaftRings, 16, true, true);

      var footRings = [
        { cx: sgn * 1.40, cy: 0.00, cz: 0.95, rx: 0.64, rz: 1.30, v: 0.05, i0: bAn, w0: 1.00 },
        { cx: sgn * 1.40, cy: 0.45, cz: 0.90, rx: 0.66, rz: 1.36, v: 0.25, i0: bAn, w0: 1.00 },
        { cx: sgn * 1.40, cy: 1.05, cz: 0.62, rx: 0.62, rz: 1.12, v: 0.55, i0: bAn, w0: 1.00 },
        { cx: sgn * 1.40, cy: 1.65, cz: 0.18, rx: 0.58, rz: 0.76, v: 0.85, i0: bAn, w0: 1.00 }
      ];
      addLoft(bootsBucket, footRings, 14, true, true);

      var heelRings = [
        { cx: sgn * 1.40, cy: 0.00, cz: -0.45, rx: 0.18, rz: 0.20, v: 0.0, i0: bAn, w0: 1.00 },
        { cx: sgn * 1.40, cy: 0.85, cz: -0.42, rx: 0.22, rz: 0.26, v: 0.5, i0: bAn, w0: 1.00 },
        { cx: sgn * 1.40, cy: 1.55, cz: -0.35, rx: 0.34, rz: 0.38, v: 1.0, i0: bAn, w0: 1.00 }
      ];
      addLoft(bootsBucket, heelRings, 10, true, true);
    }
    buildBoot(1, B.kneeL, B.ankleL);
    buildBoot(-1, B.kneeR, B.ankleR);

    // ---------- 5. LUSH SILKY ROUNDED CROWN + FLOWING GOLDEN-BLONDE HAIR (hairBucket) ----------
    // 5A. Smooth spherical rounded hair crown dome (hugs upper & back cranium seamlessly, zero horns!)
    var crownRings = [];
    var cSteps = 16;
    for (var ci = 0; ci <= cSteps; ci++) {
      var frac = ci / cSteps; // 0 = lower hairline, 1 = smooth rounded crown apex
      var phi2 = -0.10 + frac * (Math.PI * 0.5 + 0.10); // -6 deg to +90 deg
      var cPhi2 = Math.cos(phi2);
      var sPhi2 = Math.sin(phi2);
      var cy2 = 29.02 + sPhi2 * 2.48;
      var rad2 = Math.max(0.05, cPhi2);
      (function (ff, rr, ccy) {
        crownRings.push({
          cx: 0, cy: ccy, cz: -0.05, rx: rr * 2.04, rz: rr * 2.14, v: 1 - ff * 0.45,
          i0: B.head, w0: 1.00,
          shapeFn: function (ang) {
            var sx = -Math.sin(ang), sz = -Math.cos(ang);
            // Smooth hairline arch over the forehead (sz > 0.25) while hugging back of head fully
            var frontArch = (sz > 0.15) ? Math.pow((sz - 0.15) / 0.85, 1.4) * (1 - ff) : 0;
            var liftY = frontArch * 0.85;
            var pullZ = frontArch * 0.22;
            var wave = 1 + Math.sin(ang * 12) * 0.018 * (1 - ff * 0.6);
            return [sx * rr * 2.04 * wave, liftY, sz * rr * 2.14 * wave - pullZ];
          }
        });
      })(frac, rad2, cy2);
    }
    addLoft(hairBucket, crownRings, 32, false, true);

    // 5B. Soft rounded parted curtain bangs & face-framing waves (smoothly blended past temples!)
    function addCurtainBangs(sgn, bFrame) {
      var pts1 = [
        { x: -0.14 + sgn * 0.24, y: 31.14, z: 0.68, w: 0.52, thick: 0.32, roll: sgn * 0.20, i0: B.head, w0: 1.00 },
        { x: sgn * 0.76,         y: 30.86, z: 1.36, w: 0.58, thick: 0.30, roll: sgn * 0.42, i0: B.head, w0: 0.85, i1: bFrame, w1: 0.15 },
        { x: sgn * 1.40,         y: 30.18, z: 1.54, w: 0.52, thick: 0.26, roll: sgn * 0.78, i0: B.head, w0: 0.45, i1: bFrame, w1: 0.55 },
        { x: sgn * 1.76,         y: 29.10, z: 1.28, w: 0.46, thick: 0.22, roll: sgn * 1.05, i0: bFrame, w0: 0.85, i1: B.head, w1: 0.15 },
        { x: sgn * 1.88,         y: 27.80, z: 0.92, w: 0.38, thick: 0.18, roll: sgn * 1.08, i0: bFrame, w0: 1.00 },
        { x: sgn * 1.78,         y: 26.48, z: 0.74, w: 0.26, thick: 0.13, roll: sgn * 0.95, i0: bFrame, w0: 1.00 },
        { x: sgn * 1.60,         y: 25.30, z: 0.78, w: 0.10, thick: 0.05, roll: sgn * 0.78, i0: bFrame, w0: 1.00 }
      ];
      addHairLock(hairBucket, pts1, 10);

      var pts2 = [
        { x: sgn * 0.62, y: 31.02, z: 0.98, w: 0.42, thick: 0.24, roll: sgn * 0.32, i0: B.head, w0: 0.90, i1: bFrame, w1: 0.10 },
        { x: sgn * 1.32, y: 30.38, z: 1.28, w: 0.44, thick: 0.22, roll: sgn * 0.70, i0: B.head, w0: 0.50, i1: bFrame, w1: 0.50 },
        { x: sgn * 1.74, y: 29.30, z: 0.98, w: 0.38, thick: 0.18, roll: sgn * 0.98, i0: bFrame, w0: 0.90, i1: B.head, w1: 0.10 },
        { x: sgn * 1.84, y: 27.95, z: 0.58, w: 0.30, thick: 0.14, roll: sgn * 0.98, i0: bFrame, w0: 1.00 },
        { x: sgn * 1.70, y: 26.55, z: 0.44, w: 0.14, thick: 0.07, roll: sgn * 0.78, i0: bFrame, w0: 1.00 }
      ];
      addHairLock(hairBucket, pts2, 8);
    }
    addCurtainBangs(1, B.hairFrameL);
    addCurtainBangs(-1, B.hairFrameR);
    // Soft side-swept forehead fringe curving gracefully across upper brow line
    var fringePts = [
      { x: -0.45, y: 31.18, z: 1.05, w: 0.58, thick: 0.24, roll: 0.15, i0: B.head, w0: 1.00 },
      { x:  0.15, y: 30.92, z: 1.66, w: 0.64, thick: 0.22, roll: 0.35, i0: B.head, w0: 0.90, i1: B.hairFrameL, w1: 0.10 },
      { x:  0.88, y: 30.52, z: 1.82, w: 0.56, thick: 0.20, roll: 0.65, i0: B.head, w0: 0.70, i1: B.hairFrameL, w1: 0.30 },
      { x:  1.52, y: 29.88, z: 1.64, w: 0.40, thick: 0.15, roll: 0.95, i0: B.hairFrameL, w0: 0.85, i1: B.head, w1: 0.15 },
      { x:  1.86, y: 29.05, z: 1.30, w: 0.16, thick: 0.08, roll: 1.10, i0: B.hairFrameL, w0: 1.00 }
    ];
    addHairLock(hairBucket, fringePts, 8);

    // 5C. 5-Layer Flowing Back Hair Veil (roots tucked smoothly inside crown dome!)
    function makeBackLock(xBase, xSpread, zOff, lenDrop, widthBase, wavePhase) {
      var pts = [];
      var segs = 11;
      for (var k = 0; k <= segs; k++) {
        var t = k / segs;
        var y = 30.65 - t * lenDrop;
        var x = xBase * (0.65 + 0.35 * Math.min(1, t * 2.5)) + xSpread * Math.pow(t, 1.15)
              + Math.sin(t * Math.PI * 1.9 + wavePhase) * 0.28 * t;
        var z = -0.65 - Math.sin(Math.min(1, t * 2.0) * Math.PI * 0.5) * 1.55 + zOff
              + Math.sin(t * Math.PI * 2.1 + wavePhase) * 0.36 * t - t * 0.42;
        var w = widthBase * (0.72 + 0.36 * Math.sin(t * Math.PI * 0.72)) * (1 - 0.84 * Math.pow(t, 2.2));
        var th = widthBase * 0.42 * (1 - 0.74 * Math.pow(t, 1.9));
        var i0, w0, i1, w1;
        if (t < 0.24) {
          var f0 = t / 0.24;
          i0 = B.head; w0 = 1 - f0; i1 = B.hairBackUpper; w1 = f0;
        } else if (t < 0.62) {
          var f1 = (t - 0.24) / 0.38;
          i0 = B.hairBackUpper; w0 = 1 - f1; i1 = B.hairBackLower; w1 = f1;
        } else {
          i0 = B.hairBackLower; w0 = 1.0; i1 = B.hairBackUpper; w1 = 0.0;
        }
        pts.push({ x: x, y: y, z: z, w: Math.max(0.11, w), thick: Math.max(0.06, th), roll: xBase * 0.20, i0: i0, w0: w0, i1: i1, w1: w1 });
      }
      addHairLock(hairBucket, pts, 10);
    }
    makeBackLock( 0.00,  0.00, -0.12, 13.8, 1.34, 0.0);
    makeBackLock( 0.56,  0.34, -0.06, 13.4, 1.14, 0.55);
    makeBackLock(-0.56, -0.34, -0.06, 13.4, 1.14, 1.15);
    makeBackLock( 1.08,  0.68,  0.04, 12.8, 1.08, 1.85);
    makeBackLock(-1.08, -0.68,  0.04, 12.8, 1.08, 2.55);
    makeBackLock( 1.62,  1.06,  0.22, 11.9, 0.94, 3.25);
    makeBackLock(-1.62, -1.06,  0.22, 11.9, 0.94, 3.95);

    // 5D. Lush Left & Right Shoulder-Cascading Waves (tucked smoothly into crown dome)
    function makeSideCascade(sgn, bUp, bLo) {
      for (var layer = 0; layer < 2; layer++) {
        var pts = [];
        var segs = 10;
        var zBase = layer === 0 ? 0.12 : -0.52;
        var drop = layer === 0 ? 10.8 : 11.8;
        var wBase = layer === 0 ? 0.90 : 1.00;
        for (var k = 0; k <= segs; k++) {
          var t = k / segs;
          var y = 30.48 - t * drop;
          var x = sgn * (0.76 + Math.sin(Math.min(1, t * 1.85) * Math.PI * 0.5) * (1.24 + layer * 0.14) + t * 0.24 - Math.pow(t, 2.1) * 0.26)
                + sgn * Math.sin(t * Math.PI * 1.9 + layer) * 0.16 * t;
          var z = zBase + (layer === 0 ? t * 0.55 : -t * 0.42) + Math.cos(t * Math.PI * 1.9) * 0.22 * t;
          var w = wBase * (0.76 + 0.28 * Math.sin(t * Math.PI * 0.7)) * (1 - 0.84 * Math.pow(t, 2.2));
          var th = wBase * 0.40 * (1 - 0.74 * Math.pow(t, 1.9));
          var i0, w0, i1, w1;
          if (t < 0.24) {
            var f0 = t / 0.24;
            i0 = B.head; w0 = 1 - f0; i1 = bUp; w1 = f0;
          } else if (t < 0.62) {
            var f1 = (t - 0.24) / 0.38;
            i0 = bUp; w0 = 1 - f1; i1 = bLo; w1 = f1;
          } else {
            i0 = bLo; w0 = 1.0; i1 = bUp; w1 = 0.0;
          }
          pts.push({ x: x, y: y, z: z, w: Math.max(0.10, w), thick: Math.max(0.06, th), roll: sgn * (1.10 - layer * 0.22), i0: i0, w0: w0, i1: i1, w1: w1 });
        }
        addHairLock(hairBucket, pts, 9);
      }
    }
    makeSideCascade(1, B.hairSideLUpper, B.hairSideLLower);
    makeSideCascade(-1, B.hairSideRUpper, B.hairSideRLower);

    // ---------- 6. CHROME & SATIN-BLACK STUDIO MICROPHONE (micBucket, skinned to handR) ----------
    // Aligned cleanly in right hand grip (-3.72, 16.05, 0.38) pointing forward/up toward mouth!
    var mx = -3.72, my = 16.05, mz = 0.40;
    var micRings = [
      { cx: mx, cy: my - 1.05, cz: mz - 0.55, rx: 0.17, rz: 0.17, v: 0.00, i0: B.handR, w0: 1 },
      { cx: mx, cy: my - 0.10, cz: mz + 0.15, rx: 0.23, rz: 0.23, v: 0.48, i0: B.handR, w0: 1 },
      { cx: mx, cy: my + 0.72, cz: mz + 0.75, rx: 0.30, rz: 0.30, v: 0.72, i0: B.handR, w0: 1 },
      { cx: mx, cy: my + 1.02, cz: mz + 0.98, rx: 0.62, rz: 0.62, v: 0.84, i0: B.handR, w0: 1 },
      { cx: mx, cy: my + 1.50, cz: mz + 1.34, rx: 0.58, rz: 0.58, v: 0.95, i0: B.handR, w0: 1 },
      { cx: mx, cy: my + 1.82, cz: mz + 1.58, rx: 0.22, rz: 0.22, v: 1.00, i0: B.handR, w0: 1 }
    ];
    addLoft(micBucket, micRings, 14, true, true);

    var faceTex  = paintFaceTexture(THREE);
    var hairTex  = paintHairTexture(THREE);
    var dressTex = paintDressTexture(THREE);
    var bootsTex = paintBootsTexture(THREE);
    var micTex   = paintMicTexture(THREE);

    var faceMat = new THREE.MeshPhongMaterial({
      map: faceTex || null,
      color: faceTex ? 0xffffff : 0xe8b698,
      shininess: 14,
      specular: 0x261a14,
      emissive: 0x0a0504,
      skinning: true
    });
    var bodyMat = new THREE.MeshPhongMaterial({
      color: 0xc88e70,
      shininess: 14,
      specular: 0x241812,
      emissive: 0x080403,
      skinning: true
    });
    var dressMat = new THREE.MeshPhongMaterial({
      map: dressTex || null,
      color: dressTex ? 0xffffff : 0xe8b840,
      shininess: 88,
      specular: 0xfff0b8,
      emissive: 0x160e02,
      side: THREE.DoubleSide,
      skinning: true
    });
    var bootsMat = new THREE.MeshPhongMaterial({
      map: bootsTex || null,
      color: bootsTex ? 0xffffff : 0xe8b624,
      shininess: 105,
      specular: 0xfff2c2,
      emissive: 0x140c02,
      skinning: true
    });
    var hairMat = new THREE.MeshPhongMaterial({
      map: hairTex || null,
      color: hairTex ? 0xffffff : 0xe8c05c,
      shininess: 42,
      specular: 0xe6ca7c,
      emissive: 0x100a02,
      side: THREE.DoubleSide,
      skinning: true
    });
    var micMat = new THREE.MeshPhongMaterial({
      map: micTex || null,
      color: micTex ? 0xffffff : 0x383e48,
      shininess: 110,
      specular: 0xffffff,
      emissive: 0x0a0c10,
      skinning: true
    });

    SHARED = {
      geos: {
        face:  finalizeBucket(THREE, faceBucket),
        body:  finalizeBucket(THREE, bodyBucket),
        dress: finalizeBucket(THREE, dressBucket),
        boots: finalizeBucket(THREE, bootsBucket),
        hair:  finalizeBucket(THREE, hairBucket),
        mic:   finalizeBucket(THREE, micBucket)
      },
      mats: {
        face: faceMat, body: bodyMat, dress: dressMat,
        boots: bootsMat, hair: hairMat, mic: micMat
      }
    };
    return SHARED;
  }

  // ==================== BUILD RIG INSTANCE (6 DRAW CALLS, 27 BONES) ====================
  function createRigInstance(THREE) {
    var sh = buildSharedAssets(THREE);
    var group = new THREE.Group();
    group.name = 'singerBeauty348';

    var bones = [];
    for (var i = 0; i < BONE_DEFS.length; i++) {
      var def = BONE_DEFS[i];
      var bn = new THREE.Bone();
      bn.name = def[0];
      bn.position.set(def[2], def[3], def[4]);
      bones.push(bn);
    }
    for (var j = 1; j < BONE_DEFS.length; j++) {
      bones[BONE_DEFS[j][1]].add(bones[j]);
    }
    group.add(bones[0]);
    group.updateMatrixWorld(true);

    var bindInverses = [];
    for (var k = 0; k < bones.length; k++) {
      var inv = new THREE.Matrix4();
      inv.copy(bones[k].matrixWorld).invert();
      bindInverses.push(inv);
    }
    var skeleton = new THREE.Skeleton(bones, bindInverses);

    var keys = ['face', 'body', 'dress', 'boots', 'hair', 'mic'];
    var meshes = [];
    for (var m = 0; m < keys.length; m++) {
      var key = keys[m];
      var sm = new THREE.SkinnedMesh(sh.geos[key], sh.mats[key]);
      sm.name = 'singer348_' + key;
      sm.bind(skeleton, new THREE.Matrix4());
      sm.frustumCulled = false;
      sm.castShadow = false;
      sm.receiveShadow = false;
      group.add(sm);
      meshes.push(sm);
    }

    var rig = {
      group: group,
      bones: bones,
      skeleton: skeleton,
      meshes: meshes,
      _prevT: -1
    };
    poseRig(rig, 0);
    return rig;
  }

  // ==================== SMOOTH MUSICAL CHOREOGRAPHY + FLOWING HAIR ====================
  function smoothstep(a, b, x) {
    var u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }

  function poseRig(rig, t) {
    if (!rig || !rig.bones) return rig;
    var bn = rig.bones;
    var beatDur = 0.64;
    var beat = (t || 0) / beatDur;
    var w = beat * Math.PI * 2;
    var wHalf = beat * Math.PI;
    var wBar = beat * Math.PI * 0.5;

    var cyc = ((beat % 16) + 16) % 16;
    var p0 = 1 - smoothstep(3.2, 4.4, cyc) + smoothstep(15.0, 16.0, cyc);
    var p1 = smoothstep(3.2, 4.4, cyc) * (1 - smoothstep(7.2, 8.4, cyc));
    var p2 = smoothstep(7.2, 8.4, cyc) * (1 - smoothstep(11.2, 12.4, cyc));
    var p3 = smoothstep(11.2, 12.4, cyc) * (1 - smoothstep(15.0, 16.0, cyc));
    var pSum = p0 + p1 + p2 + p3 || 1;
    p0 /= pSum; p1 /= pSum; p2 /= pSum; p3 /= pSum;

    // 1. Hips & Pelvis
    var hipSwayX = (0.55 * p0 + 1.05 * p1 + 0.72 * p2 + 0.88 * p3) * Math.sin(wHalf);
    var hipRollZ = (0.09 * p0 + 0.17 * p1 + 0.11 * p2 + 0.14 * p3) * Math.sin(wHalf);
    var hipYawY  = (0.14 * p0 + 0.26 * p1 + 0.34 * p2 + 0.24 * p3) * Math.cos(wHalf);
    var bounce   = Math.abs(Math.sin(wHalf)) * (0.35 * p0 + 0.65 * p1 + 0.45 * p2 + 0.55 * p3);

    bn[B.hips].position.set(hipSwayX, 16.60 - bounce * 0.65, 0.18 * Math.sin(w));
    bn[B.hips].rotation.set(0.04 * Math.sin(w), hipYawY, hipRollZ);

    // 2. Waist & Chest
    bn[B.waist].rotation.set(
      0.03 * Math.sin(w) + 0.04 * p0,
      -hipYawY * 0.55 + 0.10 * p2 * Math.sin(wBar),
      -hipRollZ * 0.65
    );
    bn[B.chest].rotation.set(
      -0.03 + 0.035 * Math.sin(w - 0.4),
      -hipYawY * 0.35 + (0.16 * p1 + 0.18 * p3) * Math.sin(wHalf + 0.3),
      -hipRollZ * 0.35 + 0.06 * p1 * Math.cos(wHalf)
    );

    // 3. Pleated Skirt Secondary Sway
    var skirtLag = Math.sin(wHalf - 0.42);
    bn[B.skirt].rotation.set(
      0.08 * Math.sin(w - 0.4),
      0.14 * Math.cos(wHalf - 0.45),
      -hipRollZ * 0.95 + (0.12 * p1 + 0.14 * p3) * skirtLag
    );

    // 4. Neck & Expressive Head
    var headYaw   = (0.15 * p0 + 0.28 * p1 + 0.26 * p2 + 0.36 * p3) * Math.sin(wHalf + 0.25);
    var headPitch = (0.07 * p0 + 0.10 * p1 + 0.06 * p2 + 0.13 * p3) * Math.sin(w - 0.2) - 0.03 * p0;
    var headRoll  = (0.09 * p0 + 0.16 * p1 + 0.11 * p2 + 0.20 * p3) * Math.cos(wHalf + 0.15);

    bn[B.neck].rotation.set(headPitch * 0.35, headYaw * 0.35, headRoll * 0.35);
    bn[B.head].rotation.set(headPitch * 0.65, headYaw * 0.65, headRoll * 0.65);

    // 5. Grounded Contrapposto Legs & Gold Boots (fluid pop-star weight shift, minBootY >= 0)
    var stepSin = Math.sin(wHalf);
    var grooveAmt = 0.22 * p0 + 0.38 * p1 + 0.28 * p2 + 0.34 * p3;
    var liftL = Math.max(0,  stepSin) * grooveAmt;
    var liftR = Math.max(0, -stepSin) * grooveAmt;
    var contra = 0.12 * Math.sin(wHalf + 0.2);

    var thLx = -liftL * 0.88 - 0.07 * bounce - Math.max(0, contra) * 0.35;
    var knLx =  liftL * 1.52 + 0.15 * bounce + Math.max(0, contra) * 0.62;
    var anLx = -liftL * 0.54 - 0.08 * bounce - Math.max(0, contra) * 0.24;

    var thRx = -liftR * 0.88 - 0.07 * bounce - Math.max(0, -contra) * 0.35;
    var knRx =  liftR * 1.52 + 0.15 * bounce + Math.max(0, -contra) * 0.62;
    var anRx = -liftR * 0.54 - 0.08 * bounce - Math.max(0, -contra) * 0.24;

    bn[B.thighL].rotation.set(thLx,  0.11 - hipYawY * 0.34, -hipRollZ * 0.72 + 0.055);
    bn[B.kneeL].rotation.set(knLx, 0, 0);
    bn[B.ankleL].rotation.set(anLx, 0, hipRollZ * 0.44 - 0.04);

    bn[B.thighR].rotation.set(thRx, -0.11 - hipYawY * 0.34, -hipRollZ * 0.72 - 0.055);
    bn[B.kneeR].rotation.set(knRx, 0, 0);
    bn[B.ankleR].rotation.set(anRx, 0, hipRollZ * 0.44 + 0.04);

    var legLenL = 7.0 * Math.cos(thLx) + 7.0 * Math.cos(thLx + knLx) + 2.0;
    var legLenR = 7.0 * Math.cos(thRx) + 7.0 * Math.cos(thRx + knRx) + 2.0;
    bn[B.hips].position.y = Math.max(legLenL, legLenR) + 0.72 + Math.abs(Math.sin(hipRollZ)) * 1.68;

    // 6. Right Arm (Chrome & Black Mic brought clearly in front of smiling lips on vocal bars)
    var singW = p0 * 0.96 + p1 * 0.42 + p2 * 0.58 + p3 * 0.85;
    var rShX = -0.82 * singW - 0.32 * (1 - singW) + 0.12 * Math.sin(w - 0.3);
    var rShY =  0.34 * singW - 0.12 * (1 - singW);
    var rShZ = -0.18 * singW - 0.38 * (1 - singW) - 0.07 * Math.sin(wHalf);
    var rElX = -1.32 * singW - 0.45 * (1 - singW) + 0.09 * Math.sin(w);
    var rElZ =  0.56 * singW + 0.12 * (1 - singW);
    var rHaX = -0.15 * singW + 0.12 * Math.sin(w);

    bn[B.shoulderR].rotation.set(rShX, rShY, rShZ);
    bn[B.elbowR].rotation.set(rElX, 0, rElZ);
    bn[B.handR].rotation.set(rHaX, 0.20 * singW, 0.08);

    // 7. Left Arm (hip pose, crowd wave, groove accent)
    var waveW = p2;
    var hipPoseW = p0 * 0.75 + p1 * 0.85;
    var lShX = -0.18 * hipPoseW - 1.55 * waveW - 0.52 * p3 + 0.18 * Math.sin(wHalf + 0.5);
    var lShY = -0.15 * hipPoseW + 0.25 * waveW;
    var lShZ =  0.52 * hipPoseW + 0.65 * waveW + 0.48 * p3 + 0.24 * waveW * Math.sin(w);
    var lElX = -0.95 * hipPoseW - 0.35 * waveW - 0.78 * p3 + 0.15 * Math.sin(w + 0.4);
    var lElZ = -0.58 * hipPoseW + 0.18 * waveW * Math.cos(w) - 0.22 * p3;
    var lHaZ =  0.22 * waveW * Math.sin(w - 0.3);

    bn[B.shoulderL].rotation.set(lShX, lShY, lShZ);
    bn[B.elbowL].rotation.set(lElX, 0, lElZ);
    bn[B.handL].rotation.set(0.10, 0, lHaZ);

    // 8. Real Multi-Segment Flowing Hair Physics (Graceful Gravity S-Curve Follow-Through)
    var tossEnergy = 0.62 * p0 + 1.24 * p1 + 1.08 * p2 + 1.32 * p3;
    var swayU = Math.sin(wHalf - 0.40) * tossEnergy;
    var swayL = Math.sin(wHalf - 0.96) * tossEnergy;
    var bounceU = Math.sin(w - 0.34) * tossEnergy;
    var bounceL = Math.sin(w - 0.84) * tossEnergy;
    var fanOut  = (0.045 + 0.055 * Math.abs(Math.cos(wHalf - 0.5))) * tossEnergy;

    bn[B.hairBackUpper].rotation.set(
      0.07 + 0.08 * bounceU + 0.05 * fanOut,
      -headYaw * 0.28 + 0.13 * swayU,
      -headRoll * 0.34 + 0.16 * swayU
    );
    bn[B.hairBackLower].rotation.set(
      -0.03 + 0.11 * bounceL + 0.06 * fanOut,
      0.15 * swayL,
      0.20 * swayL
    );

    // Side locks: upper sways out softly, lower counter-curves with gravity into a silky S-wave!
    bn[B.hairSideLUpper].rotation.set(
      0.04 + 0.06 * bounceU,
      0.09 * swayU,
      0.04 + fanOut * 0.42 + 0.11 * swayU
    );
    bn[B.hairSideLLower].rotation.set(
      0.03 + 0.09 * bounceL,
      0.11 * swayL,
      -0.07 - fanOut * 0.24 + 0.15 * swayL
    );

    bn[B.hairSideRUpper].rotation.set(
      0.04 + 0.06 * bounceU,
      0.09 * swayU,
      -0.04 - fanOut * 0.42 + 0.11 * swayU
    );
    bn[B.hairSideRLower].rotation.set(
      0.03 + 0.09 * bounceL,
      0.11 * swayL,
      0.07 + fanOut * 0.24 + 0.15 * swayL
    );

    bn[B.hairFrameL].rotation.set(
      0.03 * bounceU,
      0.05 * swayU,
      0.03 + 0.08 * swayU
    );
    bn[B.hairFrameR].rotation.set(
      0.03 * bounceU,
      0.05 * swayU,
      -0.03 + 0.08 * swayU
    );

    rig.group.updateMatrixWorld(true);
    rig._prevT = t;
    return rig;
  }

  // ==================== UPGRADE PLACED SINGERS & HELD ITEM ====================
  function upgradePlacedSinger(s) {
    if (!s || !s.g || s.__singer348) return false;
    var THREE = T3();
    if (!THREE) return false;
    try {
      for (var i = 0; i < s.g.children.length; i++) {
        var ch = s.g.children[i];
        if (ch && ch.name !== 'singerBeauty348') ch.visible = false;
      }
      var rig = createRigInstance(THREE);
      s.g.add(rig.group);
      s.__singer348 = rig;
      API.upgraded++;
      return true;
    } catch (e) {
      setErr('upgrade', e);
      return false;
    }
  }

  function upgradeAll() {
    var S = W.__sing1316;
    if (!S || !Array.isArray(S.list)) return 0;
    var n = 0;
    for (var i = 0; i < S.list.length; i++) {
      if (upgradePlacedSinger(S.list[i])) n++;
    }
    return n;
  }

  var tAcc = 0;
  function tickUpgraded(dt) {
    var S = W.__sing1316;
    if (!S || !Array.isArray(S.list) || !S.list.length) return;
    var isPaused = false;
    try { isPaused = (typeof paused !== 'undefined' && !!paused); } catch (_) {}
    if (isPaused) return;

    tAcc += Math.min(0.1, Math.max(0, dt || 0.016));
    var loopLen = (W.__popstarCore && W.__popstarCore.LOOP) || 30.72;
    var tBase = tAcc % loopLen;
    API.lastT = tBase;
    API.frames++;

    for (var i = 0; i < S.list.length; i++) {
      var s = S.list[i];
      if (!s || !s.g) continue;
      if (!s.__singer348) upgradePlacedSinger(s);
      if (!s.g.visible || !s.__singer348) continue;
      var phaseOff = (typeof s.ph === 'number' && isFinite(s.ph)) ? (s.ph * 0.45) : 0;
      poseRig(s.__singer348, tBase + phaseOff);
    }
  }

  function upgradeIcon() {
    try {
      var S = W.__sing1316;
      if (!S || !S.id || typeof ICONS === 'undefined' || typeof drawIcon !== 'function') return;
      ICONS[S.id] = drawIcon(function (g) {
        var hg = g.createLinearGradient(0, -24, 0, 8);
        hg.addColorStop(0, '#c49034'); hg.addColorStop(0.5, '#f2d06b'); hg.addColorStop(1, '#d8aa44');
        g.fillStyle = hg;
        g.beginPath(); g.ellipse(0, -14, 11.5, 10.5, 0, 0, Math.PI * 2); g.fill();
        g.beginPath();
        g.moveTo(-11, -14); g.quadraticCurveTo(-15, -2, -10, 6);
        g.lineTo(10, 6); g.quadraticCurveTo(15, -2, 11, -14); g.fill();
        g.fillStyle = '#eab99c'; g.fillRect(-4.8, 10, 3.8, 10); g.fillRect(1.2, 10, 3.8, 10);
        g.fillStyle = '#e8b824'; g.fillRect(-5.4, 18, 4.8, 10); g.fillRect(0.8, 18, 4.8, 10);
        g.fillStyle = '#fff2b6'; g.fillRect(-5.4, 18, 4.8, 1.8); g.fillRect(0.8, 18, 4.8, 1.8);
        var dg = g.createLinearGradient(0, -8, 0, 12);
        dg.addColorStop(0, '#f6d876'); dg.addColorStop(1, '#c88c18');
        g.fillStyle = dg;
        g.beginPath();
        g.moveTo(-5.5, -7.5); g.lineTo(5.5, -7.5); g.lineTo(4.6, 0);
        g.lineTo(9.5, 12); g.lineTo(-9.5, 12); g.lineTo(-4.6, 0); g.closePath(); g.fill();
        g.fillStyle = '#ffffff';
        for (var k = 0; k < 10; k++) {
          g.beginPath(); g.arc(Math.sin(k * 2.1) * 5.8, Math.cos(k * 1.9) * 8 + 2, 0.85, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#eab99c'; g.beginPath(); g.arc(0, -14.8, 5.8, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e8be56';
        g.beginPath(); g.ellipse(-2.5, -19.2, 5.0, 2.8, -0.35, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(2.5, -19.2, 5.0, 2.8, 0.35, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1e7fa8'; g.beginPath(); g.arc(-2.2, -15.0, 1.25, 0, Math.PI * 2); g.arc(2.2, -15.0, 1.25, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-1.8, -15.4, 0.45, 0, Math.PI * 2); g.arc(2.6, -15.4, 0.45, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#d85670'; g.beginPath(); g.ellipse(0, -11.9, 1.7, 0.85, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#22262e'; g.fillRect(5.6, -16.5, 1.8, 5.2);
        g.fillStyle = '#d8e0ea'; g.beginPath(); g.arc(6.6, -17.5, 2.0, 0, Math.PI * 2); g.fill();
      });
    } catch (_) {}
  }

  // ==================== PUBLIC QA / PREVIEW API ====================
  API.buildPreviewRig = function () {
    var THREE = T3();
    if (!THREE) return null;
    API._previewRig = createRigInstance(THREE);
    return API._previewRig;
  };

  API.poseAt = function (a, b) {
    if (typeof a === 'number') {
      if (!API._previewRig) API.buildPreviewRig();
      return poseRig(API._previewRig, a);
    }
    return poseRig(a, b || 0);
  };

  API.upgradeAll = upgradeAll;

  // ==================== INSTALL CLEAN HOOKS (ZERO EXTRA rAF) ====================
  function installHooks() {
    var S = W.__sing1316;
    if (S && typeof S.add === 'function' && !S.add.__singer348Hook) {
      var origAdd = S.add;
      var wrappedAdd = function () {
        var s = origAdd.apply(this, arguments);
        if (s) upgradePlacedSinger(s);
        return s;
      };
      wrappedAdd.__singer348Hook = 1;
      S.add = wrappedAdd;
    }

    try {
      if (!API.__umHooked && typeof updateMobs === 'function' && !updateMobs.__singer348Hook) { API.__umHooked = 1;
        var origUM = updateMobs;
        var wrappedUM = function (dt) {
          var r = origUM.apply(this, arguments);
          try { tickUpgraded(dt); } catch (e) { setErr('tick', e); }
          return r;
        };
        wrappedUM.__singer348Hook = 1;
        updateMobs = wrappedUM;
      }
    } catch (e) {
      setErr('umHook', e);
    }

    try {
      if (typeof makeItemMesh === 'function' && !makeItemMesh.__singer348Hook) {
        var origMI = makeItemMesh;
        var wrappedMI = function (id) {
          var S2 = W.__sing1316;
          if (S2 && id === S2.id) {
            try {
              var THREE = T3();
              if (THREE) {
                var rig = createRigInstance(THREE);
                poseRig(rig, 1.2);
                var g = new THREE.Group();
                var modelH = (W.__popstarCore && W.__popstarCore.HEIGHT) || 32;
                rig.group.scale.setScalar(0.24 / modelH);
                rig.group.position.y = -0.1;
                rig.group.rotation.y = 0.6;
                g.add(rig.group);
                g.userData.__gs = null;
                return g;
              }
            } catch (e) { setErr('itemMesh', e); }
          }
          return origMI.apply(this, arguments);
        };
        wrappedMI.__singer348Hook = 1;
        makeItemMesh = wrappedMI;
      }
    } catch (e) {
      setErr('miHook', e);
    }

    upgradeIcon();
    upgradeAll();
  }

  installHooks();
  if (typeof setTimeout === 'function') {
    setTimeout(installHooks, 120);
  }
})(typeof window !== 'undefined' ? window : this);
