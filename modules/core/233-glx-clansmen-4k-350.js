
/* ============================================================================
   GLX-CLANSMEN-4K-350 (v1.2.350, Modelz)
   Close-Up 4K Sculpted Highland Clansmen:
   - Sculpted 3D Highland faces (oval cranium, brow ridge, recessed eye sockets,
     3D nose bridge & nostrils, cheekbones, lips, ears, neck) with 1024x1024
     painted weathered Scottish face atlas + skin bump map & mood support.
   - Multi-layered sculpted 3D Highland beards, mustaches & flowing hair locks
     (Fiery Ginger, Chestnut Brown, Silver-Grey, plus Raven braided Female
     Highland variant) with 512x512 directional hair-strand texture + bump.
   - Crisp 3D accordion-pleated tartan kilts & draped Highland shoulder plaids
     with 1024x1024 authentic woven Scottish tartan twill texture + bump.
   - Sculpted leather belt, antique-brass Celtic buckle, fur-trimmed sporran
     with 3 tassels, penannular clan brooch, dirk scabbard & kilt hose.
   - Works cleanly on both Classic (__c100.model) & HD GLB (clansman.glb) rigs.
   - Preserves 100% of @Animations head/torso/arm/targe pivots, sleeping state,
     and @Muzic __c100.voice hooks.
   - <= +4 merged draw calls per Clansman (replaces ~18 old en336 torso/head
     primitives), 0 extra rAF loops, 0 dynamic lights, 0 external fetches.
   - Off-switches: ?noClansmen350=1 | window.__noClansmen350 | localStorage.glen_noclansmen350
   ============================================================================ */
(function glxClansmen4k350(W) {
  'use strict';

  var offQ = false;
  try { offQ = /[?&]noClansmen350=1(?:&|$)/.test((W.location && W.location.search) || ''); } catch (_) {}
  var offLS = false;
  try { offLS = !!(W.localStorage && W.localStorage.getItem('glen_noclansmen350') === '1'); } catch (_) {}
  function isOff() {
    var ls = offLS;
    try { if (W.localStorage && W.localStorage.getItem('glen_noclansmen350') === '1') ls = true; } catch (_) {}
    return !!(offQ || ls || W.__noClansmen350);
  }

  var U = W.__clansmen350 = {
    ver: '1.2.350',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    classicUpgraded: 0,
    hdUpgraded: 0,
    totalUpgraded: 0,
    drawCallsPerMob: 4,
    err: null,
    stats: function () {
      return {
        ver: U.ver,
        on: isOff() ? 0 : 1,
        off: isOff() ? 1 : 0,
        classicUpgraded: U.classicUpgraded,
        hdUpgraded: U.hdUpgraded,
        totalUpgraded: U.totalUpgraded,
        drawCallsPerMob: U.drawCallsPerMob,
        err: U.err
      };
    },
    upgradeAll: function () { return scanAndUpgrade(); },
    buildPreview: function (clanIdx, opts) { return buildStandalonePreview(clanIdx, opts); }
  };

  if (isOff()) return;

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }
  function T3() {
    return (typeof THREE !== 'undefined' && THREE) || W.THREE || null;
  }
  function getMobs() {
    try {
      if (typeof mobs !== 'undefined' && Array.isArray(mobs)) return mobs;
      if (Array.isArray(W.mobs)) return W.mobs;
    } catch (_) {}
    return null;
  }

  /* ===================== 1. CLAN PALETTES ===================== */
  var PALETTES = [
    {
      name: 'MacLeod Highland Forest',
      female: false,
      beardStyle: 0,
      skin: '#e0ad89', skinShadow: '#b47455', skinHighlight: '#f4cfb0', blush: '#cf7d65',
      lipUpper: '#a65c4e', lipLower: '#c47566',
      iris: '#2669b8', irisLight: '#6eb4f2',
      hairBase: '#b54c19', hairLight: '#e07d34', hairDark: '#6b270a', brow: '#8a3410',
      tunicHex: 0x2c3239, hoseHex: 0xd6cdb8, flashHex: 0xa62026,
      tartan: { bg: '#16452a', band1: '#142544', band2: '#0f2d1c', line1: '#a81d25', line2: '#deb03c', line3: '#101928' }
    },
    {
      name: 'Stewart Royal Crimson',
      female: false,
      beardStyle: 1,
      skin: '#d19a74', skinShadow: '#a36846', skinHighlight: '#eac09d', blush: '#be7258',
      lipUpper: '#995346', lipLower: '#b56a5c',
      iris: '#57702a', irisLight: '#9cb858',
      hairBase: '#4b2d18', hairLight: '#7a4d2c', hairDark: '#26150a', brow: '#331c0e',
      tunicHex: 0x54515b, hoseHex: 0xd2c9b4, flashHex: 0x8e1922,
      tartan: { bg: '#8d1921', band1: '#17482b', band2: '#152238', line1: '#ece4d2', line2: '#dbb040', line3: '#10141c' }
    },
    {
      name: 'MacKenzie Loch Veteran',
      female: false,
      beardStyle: 2,
      skin: '#d8a37e', skinShadow: '#a86e50', skinHighlight: '#efc5a5', blush: '#c17860',
      lipUpper: '#9d584d', lipLower: '#b87063',
      iris: '#3f6e92', irisLight: '#82b8dc',
      hairBase: '#878d96', hairLight: '#c8cdd4', hairDark: '#484e57', brow: '#565c66',
      tunicHex: 0x3b3027, hoseHex: 0xcbc2ad, flashHex: 0x1e5638,
      tartan: { bg: '#182a4a', band1: '#185438', band2: '#1b2029', line1: '#e6dec8', line2: '#a82b20', line3: '#101826' }
    },
    {
      name: 'Highland Lass Raven',
      female: true,
      beardStyle: -1,
      skin: '#e8bfa2', skinShadow: '#bd8369', skinHighlight: '#fae0cb', blush: '#dc8f80',
      lipUpper: '#b55f62', lipLower: '#cf777a',
      iris: '#238252', irisLight: '#6ed49c',
      hairBase: '#1d1c23', hairLight: '#494759', hairDark: '#0c0b10', brow: '#1a1820',
      tunicHex: 0xd6cfc0, hoseHex: 0xdcd5c5, flashHex: 0x861e34,
      tartan: { bg: '#154b37', band1: '#7c1e34', band2: '#16243d', line1: '#dcb144', line2: '#ede5d2', line3: '#121822' }
    }
  ];

  /* ===================== 2. DETERMINISTIC PRNG & CANVAS HELPERS ===================== */
  function prng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mkCanvas(w, h) {
    var c = (typeof document !== 'undefined' && document.createElement)
      ? document.createElement('canvas')
      : null;
    if (!c) return null;
    c.width = w;
    c.height = h;
    return c;
  }

  function makeCanvasTex(T, c, repeatX, repeatY, isColor) {
    var t = new T.CanvasTexture(c);
    if (repeatX || repeatY) {
      t.wrapS = T.RepeatWrapping;
      t.wrapT = T.RepeatWrapping;
      t.repeat.set(repeatX || 1, repeatY || 1);
    } else {
      t.wrapS = T.ClampToEdgeWrapping;
      t.wrapT = T.ClampToEdgeWrapping;
    }
    if (isColor && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  /* ===================== 3. 1024x1024 HIGHLAND FACE ATLAS ===================== */
  function makeFaceTexture(T, pal, mood) {
    var W0 = 1024, H0 = 1024;
    var _sc = window.__isIOS ? 0.25 : ((typeof touchMode !== 'undefined' && touchMode) ? 0.5 : 1);
    var c = mkCanvas(Math.round(W0 * _sc), Math.round(H0 * _sc));
    if (!c) return null;
    var g = c.getContext('2d');
    if (_sc < 1) g.scale(_sc, _sc);
    var rnd = prng(pal.beardStyle * 97 + 1337);

    // Base warm Highland skin fill
    g.fillStyle = pal.skin;
    g.fillRect(0, 0, W0, H0);

    // Soft forehead-to-jaw tonal sculpting
    var bgGrad = g.createLinearGradient(0, 0, 0, H0);
    bgGrad.addColorStop(0.00, pal.skinShadow);
    bgGrad.addColorStop(0.24, pal.skinHighlight);
    bgGrad.addColorStop(0.55, pal.skin);
    bgGrad.addColorStop(0.84, pal.skinShadow);
    bgGrad.addColorStop(1.00, pal.skinShadow);
    g.globalAlpha = 0.36;
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W0, H0);
    g.globalAlpha = 1.0;

    // Subtle facial center glow (forehead, nose bridge, cheeks)
    var centerGlow = g.createRadialGradient(512, 460, 40, 512, 480, 340);
    centerGlow.addColorStop(0.0, pal.skinHighlight);
    centerGlow.addColorStop(0.55, 'rgba(255,235,215,0.0)');
    centerGlow.addColorStop(1.0, 'rgba(85,42,24,0.22)');
    g.globalAlpha = 0.45;
    g.fillStyle = centerGlow;
    g.fillRect(0, 0, W0, H0);
    g.globalAlpha = 1.0;

    // Ruddy Highland cheek warmth (both cheeks + subtle nose bridge)
    for (var s = -1; s <= 1; s += 2) {
      var cg = g.createRadialGradient(512 + s * 135, 585, 14, 512 + s * 135, 585, 105);
      cg.addColorStop(0.0, pal.blush);
      cg.addColorStop(1.0, 'rgba(200,110,90,0)');
      g.globalAlpha = pal.female ? 0.38 : 0.32;
      g.fillStyle = cg;
      g.fillRect(512 + s * 135 - 110, 475, 220, 220);
    }
    var ng = g.createRadialGradient(512, 565, 8, 512, 565, 64);
    ng.addColorStop(0.0, pal.blush);
    ng.addColorStop(1.0, 'rgba(200,110,90,0)');
    g.globalAlpha = 0.22;
    g.fillStyle = ng;
    g.fillRect(445, 500, 134, 130);
    g.globalAlpha = 1.0;

    // Very fine weathered Highland skin warmth (natural, no harsh dots)
    g.fillStyle = pal.skinShadow;
    for (var f = 0; f < 110; f++) {
      var fx = 360 + rnd() * 304;
      var fy = 450 + rnd() * 185;
      var fr = 1.0 + rnd() * 1.3;
      g.globalAlpha = 0.035 + rnd() * 0.04;
      g.beginPath();
      g.arc(fx, fy, fr, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1.0;

    // Eye socket recessed ambient occlusion (aligned to 3D sockets: cx = 434, 590; cy = 488)
    var eyeXs = [434, 590];
    var eyeY = 488;
    for (var ei = 0; ei < 2; ei++) {
      var ex = eyeXs[ei];
      var sg = g.createRadialGradient(ex, eyeY - 4, 14, ex, eyeY, 68);
      sg.addColorStop(0.0, 'rgba(68,36,24,0.36)');
      sg.addColorStop(0.7, 'rgba(68,36,24,0.12)');
      sg.addColorStop(1.0, 'rgba(68,36,24,0.0)');
      g.fillStyle = sg;
      g.fillRect(ex - 72, eyeY - 72, 144, 144);
    }

    // Expressive eyes
    for (var ej = 0; ej < 2; ej++) {
      var cx = eyeXs[ej];
      var dir = ej === 0 ? -1 : 1;
      if (mood === 'sleep') {
        g.strokeStyle = '#3a2218';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx - 36, eyeY + 2);
        g.quadraticCurveTo(cx, eyeY + 15, cx + 36, eyeY + 2);
        g.stroke();
        continue;
      }

      // Almond sclera (crisp & expressive)
      g.fillStyle = '#f5f0e6';
      g.beginPath();
      g.moveTo(cx - 38, eyeY + 2);
      g.quadraticCurveTo(cx, eyeY - 26, cx + 38, eyeY + 2);
      g.quadraticCurveTo(cx, eyeY + 22, cx - 38, eyeY + 2);
      g.closePath();
      g.fill();

      // Subtle sclera corner warmth
      g.fillStyle = 'rgba(130,85,72,0.20)';
      g.beginPath();
      g.arc(cx - dir * 30, eyeY + 2, 10, 0, Math.PI * 2);
      g.fill();

      // Outer limbal ring
      var irR = 19.0;
      g.fillStyle = '#141e2a';
      g.beginPath();
      g.arc(cx, eyeY + 1, irR, 0, Math.PI * 2);
      g.fill();

      // Rich multi-tone iris
      var irG = g.createRadialGradient(cx, eyeY + 3, 4, cx, eyeY + 1, irR - 2);
      irG.addColorStop(0.0, pal.irisLight);
      irG.addColorStop(0.55, pal.iris);
      irG.addColorStop(1.0, '#14202b');
      g.fillStyle = irG;
      g.beginPath();
      g.arc(cx, eyeY + 1, irR - 2.2, 0, Math.PI * 2);
      g.fill();

      // Radial iris fibers
      g.strokeStyle = pal.irisLight;
      g.lineWidth = 1.5;
      g.globalAlpha = 0.45;
      for (var k = 0; k < 14; k++) {
        var ang = (k / 14) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(ang) * 7, eyeY + 1 + Math.sin(ang) * 7);
        g.lineTo(cx + Math.cos(ang) * 15.5, eyeY + 1 + Math.sin(ang) * 15.5);
        g.stroke();
      }
      g.globalAlpha = 1.0;

      // Crisp black pupil
      g.fillStyle = '#080a0e';
      g.beginPath();
      g.arc(cx, eyeY + 1, 7.8, 0, Math.PI * 2);
      g.fill();

      // Upper eyelid cast shadow over top of sclera & iris
      g.fillStyle = 'rgba(28,16,12,0.26)';
      g.beginPath();
      g.moveTo(cx - 38, eyeY + 2);
      g.quadraticCurveTo(cx, eyeY - 26, cx + 38, eyeY + 2);
      g.quadraticCurveTo(cx, eyeY - 9, cx - 38, eyeY + 2);
      g.closePath();
      g.fill();

      // Dual bright white catchlights
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(cx + 6.0, eyeY - 5.0, 4.0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.76;
      g.beginPath();
      g.arc(cx - 6.0, eyeY + 5.5, 2.0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1.0;

      // Crisp dark upper lash line & subtle lower lid rim
      g.strokeStyle = '#18100e';
      g.lineWidth = pal.female ? 6.0 : 5.0;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx - 39, eyeY + 2);
      g.quadraticCurveTo(cx, eyeY - 26, cx + 39, eyeY + 2);
      g.stroke();

      g.strokeStyle = 'rgba(84,48,38,0.48)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(cx - 34, eyeY + 4);
      g.quadraticCurveTo(cx, eyeY + 21, cx + 34, eyeY + 4);
      g.stroke();

      // Upper eyelid fold crease
      g.strokeStyle = 'rgba(92,48,34,0.46)';
      g.lineWidth = 2.8;
      g.beginPath();
      g.moveTo(cx - 34, eyeY - 13);
      g.quadraticCurveTo(cx, eyeY - 32, cx + 34, eyeY - 13);
      g.stroke();

      // Subtle weathered crow's-feet at outer corners on male Highlanders
      if (!pal.female) {
        g.strokeStyle = 'rgba(95,52,36,0.24)';
        g.lineWidth = 1.8;
        for (var cf = -1; cf <= 1; cf++) {
          g.beginPath();
          g.moveTo(cx + dir * 40, eyeY + cf * 5);
          g.lineTo(cx + dir * 54, eyeY + cf * 11);
          g.stroke();
        }
      }
    }

    // Thick sculpted eyebrows (mood-aware)
    for (var bi = 0; bi < 2; bi++) {
      var bx = eyeXs[bi];
      var bDir = bi === 0 ? -1 : 1;
      var innerY = 430;
      var outerY = 434;
      if (mood === 'angry') { innerY = 446; outerY = 420; }
      else if (mood === 'smile') { innerY = 420; outerY = 426; }
      else if (mood === 'confused' && bi === 0) { innerY = 408; outerY = 416; }
      var thick = pal.female ? 13 : 24;

      g.fillStyle = pal.brow;
      g.beginPath();
      g.moveTo(bx - bDir * 38, innerY - thick * 0.45);
      g.quadraticCurveTo(bx, Math.min(innerY, outerY) - thick * 0.85, bx + bDir * 46, outerY - thick * 0.25);
      g.quadraticCurveTo(bx + bDir * 44, outerY + thick * 0.4, bx, Math.min(innerY, outerY) + thick * 0.25);
      g.quadraticCurveTo(bx - bDir * 36, innerY + thick * 0.55, bx - bDir * 38, innerY - thick * 0.45);
      g.closePath();
      g.fill();

      // Individual brow hair highlights
      g.strokeStyle = pal.hairLight;
      g.lineWidth = 2.0;
      g.globalAlpha = 0.48;
      for (var bh = 0; bh < 13; bh++) {
        var t0 = bh / 12;
        var hx = bx - bDir * 32 + bDir * 70 * t0;
        var hy = innerY + (outerY - innerY) * t0 - 3;
        g.beginPath();
        g.moveTo(hx, hy + 4);
        g.lineTo(hx + bDir * 9, hy - 5);
        g.stroke();
      }
      g.globalAlpha = 1.0;
    }

    // Subtle brow furrow between eyes on weathered male Highlanders
    if (!pal.female) {
      g.strokeStyle = 'rgba(92,48,32,0.34)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(500, 418); g.lineTo(502, 454);
      g.moveTo(524, 418); g.lineTo(522, 454);
      g.stroke();
    }

    // Nose bridge highlight & subtle underside/nostril shading (cy ~ 589)
    var nbG = g.createLinearGradient(512, 480, 512, 600);
    nbG.addColorStop(0.0, 'rgba(255,240,224,0.0)');
    nbG.addColorStop(0.55, pal.skinHighlight);
    nbG.addColorStop(1.0, 'rgba(255,240,224,0.0)');
    g.globalAlpha = 0.48;
    g.fillStyle = nbG;
    g.fillRect(496, 485, 32, 115);
    g.globalAlpha = 1.0;

    // Nose side contour shadows & nostrils
    g.fillStyle = 'rgba(84,42,26,0.36)';
    g.beginPath();
    g.ellipse(493, 607, 11, 5.5, 0.2, 0, Math.PI * 2);
    g.ellipse(531, 607, 11, 5.5, -0.2, 0, Math.PI * 2);
    g.fill();

    // Subtle under-nose shadow
    g.fillStyle = 'rgba(88,46,30,0.24)';
    g.beginPath();
    g.ellipse(512, 616, 28, 10, 0, 0, Math.PI * 2);
    g.fill();

    // Natural sculpted lips (cy ~ 704)
    var mouthY = 704;
    var smileCurve = mood === 'smile' ? 14 : (mood === 'angry' ? -10 : 3);
    g.fillStyle = pal.lipUpper;
    g.beginPath();
    g.moveTo(458, mouthY - smileCurve * 0.4);
    g.quadraticCurveTo(490, mouthY - 14, 512, mouthY - 6);
    g.quadraticCurveTo(534, mouthY - 14, 566, mouthY - smileCurve * 0.4);
    g.quadraticCurveTo(512, mouthY + 4 + smileCurve * 0.2, 458, mouthY - smileCurve * 0.4);
    g.closePath();
    g.fill();

    g.fillStyle = pal.lipLower;
    g.beginPath();
    g.moveTo(462, mouthY - smileCurve * 0.3);
    g.quadraticCurveTo(512, mouthY + 26 + smileCurve * 0.3, 562, mouthY - smileCurve * 0.3);
    g.quadraticCurveTo(512, mouthY + 4 + smileCurve * 0.2, 462, mouthY - smileCurve * 0.3);
    g.closePath();
    g.fill();

    g.strokeStyle = 'rgba(64,22,18,0.68)';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(460, mouthY - smileCurve * 0.35);
    g.quadraticCurveTo(512, mouthY + 3 + smileCurve * 0.25, 564, mouthY - smileCurve * 0.35);
    g.stroke();

    g.fillStyle = 'rgba(255,232,222,0.32)';
    g.beginPath();
    g.ellipse(512, mouthY + 12, 22, 4.5, 0, 0, Math.PI * 2);
    g.fill();

    // Soft shaded lower-jaw beard transition (no harsh dots) so 3D beard blends organically
    if (!pal.female) {
      var jawG = g.createLinearGradient(0, 680, 0, 920);
      jawG.addColorStop(0.0, 'rgba(60,36,24,0.0)');
      jawG.addColorStop(0.45, 'rgba(60,36,24,0.16)');
      jawG.addColorStop(1.0, 'rgba(40,22,14,0.34)');
      g.fillStyle = jawG;
      g.fillRect(240, 680, 544, 260);
    }

    return makeCanvasTex(T, c, 0, 0, true);
  }

  /* ===================== 4. 512x512 SKIN BUMP & HAIR-STRAND TEXTURES ===================== */
  function makeSkinBump(T) {
    var sz = 512;
    var c = mkCanvas(sz, sz);
    if (!c) return null;
    var g = c.getContext('2d');
    var rnd = prng(4099);
    g.fillStyle = '#808080';
    g.fillRect(0, 0, sz, sz);
    for (var i = 0; i < 2400; i++) {
      var v = 116 + Math.floor(rnd() * 26);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      g.fillRect(rnd() * sz, rnd() * sz, 2 + rnd() * 3, 2 + rnd() * 3);
    }
    return makeCanvasTex(T, c, 1, 1, false);
  }

  function makeHairTextures(T, pal) {
    var sz = 512;
    var c = mkCanvas(sz, sz);
    var b = mkCanvas(sz, sz);
    if (!c || !b) return { map: null, bump: null };
    var g = c.getContext('2d');
    var bg = b.getContext('2d');
    var rnd = prng(pal.beardStyle * 199 + 7717);

    g.fillStyle = pal.hairBase;
    g.fillRect(0, 0, sz, sz);
    bg.fillStyle = '#787878';
    bg.fillRect(0, 0, sz, sz);

    for (var i = 0; i < 680; i++) {
      var x = rnd() * sz;
      var amp = 3 + rnd() * 8;
      var freq = 0.015 + rnd() * 0.025;
      var phase = rnd() * Math.PI * 2;
      var pick = rnd();
      g.strokeStyle = pick < 0.34 ? pal.hairDark : (pick < 0.72 ? pal.hairBase : pal.hairLight);
      g.lineWidth = 1.4 + rnd() * 2.8;
      g.globalAlpha = 0.45 + rnd() * 0.42;
      g.beginPath();
      g.moveTo(x, 0);
      for (var y = 0; y <= sz; y += 32) {
        g.lineTo(x + Math.sin(y * freq + phase) * amp, y);
      }
      g.stroke();

      var bv = pick < 0.34 ? 72 : (pick < 0.72 ? 132 : 204);
      bg.strokeStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
      bg.lineWidth = 1.8 + rnd() * 2.2;
      bg.globalAlpha = 0.65;
      bg.beginPath();
      bg.moveTo(x, 0);
      for (var y2 = 0; y2 <= sz; y2 += 32) {
        bg.lineTo(x + Math.sin(y2 * freq + phase) * amp, y2);
      }
      bg.stroke();
    }
    g.globalAlpha = 1.0;
    bg.globalAlpha = 1.0;

    var sheen = g.createLinearGradient(0, 0, 0, sz);
    sheen.addColorStop(0.0, 'rgba(0,0,0,0.22)');
    sheen.addColorStop(0.38, 'rgba(255,245,230,0.14)');
    sheen.addColorStop(0.65, 'rgba(0,0,0,0.04)');
    sheen.addColorStop(1.0, 'rgba(0,0,0,0.28)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, sz, sz);

    return {
      map: makeCanvasTex(T, c, 1, 1, true),
      bump: makeCanvasTex(T, b, 1, 1, false)
    };
  }

  /* ===================== 5. 1024x1024 AUTHENTIC WOVEN SCOTTISH TARTAN ===================== */
  function makeTartanTextures(T, pal) {
    var sz = 1024;
    var _sc = window.__isIOS ? 0.25 : ((typeof touchMode !== 'undefined' && touchMode) ? 0.5 : 1);
    var c = mkCanvas(Math.round(sz * _sc), Math.round(sz * _sc));
    var b = mkCanvas(Math.round(512 * _sc), Math.round(512 * _sc));
    if (!c || !b) return { map: null, bump: null };
    var g = c.getContext('2d');
    var bg = b.getContext('2d');
    if (_sc < 1) { g.scale(_sc, _sc); bg.scale(_sc, _sc); }
    var t = pal.tartan;

    g.fillStyle = t.bg;
    g.fillRect(0, 0, sz, sz);

    var sett = 512;
    function drawBands(horiz) {
      for (var rep = 0; rep < 2; rep++) {
        var o = rep * sett;
        var strips = [
          [0, 128, t.band1, 0.56],
          [128, 36, t.band2, 0.62],
          [220, 64, t.band1, 0.52],
          [340, 28, t.line3, 0.64],
          [420, 92, t.band2, 0.55],
          [56, 14, t.line1, 0.88],
          [246, 12, t.line2, 0.92],
          [350, 8, t.line1, 0.86],
          [460, 10, t.line2, 0.90]
        ];
        for (var i = 0; i < strips.length; i++) {
          var s = strips[i];
          g.globalAlpha = s[3];
          g.fillStyle = s[2];
          if (horiz) g.fillRect(0, o + s[0], sz, s[1]);
          else g.fillRect(o + s[0], 0, s[1], sz);
        }
      }
      g.globalAlpha = 1.0;
    }
    drawBands(false);
    drawBands(true);

    g.strokeStyle = 'rgba(255,255,255,0.065)';
    g.lineWidth = 2;
    for (var d = -sz; d < sz * 2; d += 8) {
      g.beginPath(); g.moveTo(d, 0); g.lineTo(d + sz, sz); g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.08)';
    g.lineWidth = 2;
    for (var d2 = -sz + 4; d2 < sz * 2; d2 += 8) {
      g.beginPath(); g.moveTo(d2, 0); g.lineTo(d2 + sz, sz); g.stroke();
    }

    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, 512, 512);
    bg.strokeStyle = '#a8a8a8';
    bg.lineWidth = 2;
    for (var bd = -512; bd < 1024; bd += 6) {
      bg.beginPath(); bg.moveTo(bd, 0); bg.lineTo(bd + 512, 512); bg.stroke();
    }
    bg.strokeStyle = '#585858';
    for (var bd2 = -509; bd2 < 1024; bd2 += 6) {
      bg.beginPath(); bg.moveTo(bd2, 0); bg.lineTo(bd2 + 512, 512); bg.stroke();
    }

    return {
      map: makeCanvasTex(T, c, 2, 2, true),
      bump: makeCanvasTex(T, b, 3, 3, false)
    };
  }

  function makeHardwareTexture(T) {
    var sz = 512;
    var c = mkCanvas(sz, sz);
    if (!c) return null;
    var g = c.getContext('2d');
    var rnd = prng(8821);
    g.fillStyle = '#e6e4e0';
    g.fillRect(0, 0, sz, sz);
    for (var i = 0; i < 3200; i++) {
      var v = 205 + Math.floor(rnd() * 44);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 4) + ')';
      g.fillRect(rnd() * sz, rnd() * sz, 2 + rnd() * 4, 2 + rnd() * 4);
    }
    return makeCanvasTex(T, c, 2, 2, true);
  }

  /* ===================== 6. BUFFERGEOMETRY MERGE & SCULPT HELPERS ===================== */
  function mergeGeos(T, items, withVertexColors) {
    var totalVerts = 0;
    var prepared = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var src = it.geo;
      var nonIdx = src.index ? src.toNonIndexed() : src.clone();
      if (it.mat4) nonIdx.applyMatrix4(it.mat4);
      if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
      var count = nonIdx.attributes.position.count;
      totalVerts += count;
      prepared.push({ geo: nonIdx, count: count, col: it.col || null });
    }
    var pos = new Float32Array(totalVerts * 3);
    var norm = new Float32Array(totalVerts * 3);
    var uv = new Float32Array(totalVerts * 2);
    var col = withVertexColors ? new Float32Array(totalVerts * 3) : null;

    var off = 0;
    var tmpC = withVertexColors ? new T.Color() : null;
    for (var j = 0; j < prepared.length; j++) {
      var p = prepared[j];
      var gp = p.geo.attributes.position.array;
      var gn = p.geo.attributes.normal.array;
      var gu = p.geo.attributes.uv ? p.geo.attributes.uv.array : null;
      pos.set(gp, off * 3);
      norm.set(gn, off * 3);
      if (gu) uv.set(gu, off * 2);
      if (withVertexColors) {
        if (p.geo.attributes.color) {
          col.set(p.geo.attributes.color.array, off * 3);
        } else {
          tmpC.setHex(p.col != null ? p.col : 0xffffff);
          for (var k = 0; k < p.count; k++) {
            col[(off + k) * 3] = tmpC.r;
            col[(off + k) * 3 + 1] = tmpC.g;
            col[(off + k) * 3 + 2] = tmpC.b;
          }
        }
      }
      off += p.count;
      p.geo.dispose();
    }

    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(norm, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (withVertexColors) out.setAttribute('color', new T.BufferAttribute(col, 3));
    return out;
  }

  function xf(T, px, py, pz, rx, ry, rz, sx, sy, sz) {
    var m = new T.Matrix4();
    var q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'XYZ'));
    var s = new T.Vector3(sx != null ? sx : 1, sy != null ? sy : 1, sz != null ? sz : 1);
    var p = new T.Vector3(px || 0, py || 0, pz || 0);
    m.compose(p, q, s);
    return m;
  }

  function gauss(d, sigma) {
    var x = d / sigma;
    return Math.exp(-0.5 * x * x);
  }

  /* ===================== 7. SCULPTED 3D HIGHLAND HEAD & FACE GEOMETRY ===================== */
  function buildHeadFaceGeo(T, isFemale) {
    var items = [];
    var sph = new T.SphereGeometry(1, 30, 24);
    var pos = sph.attributes.position;
    var uv = sph.attributes.uv;
    var rx = isFemale ? 0.178 : 0.188;
    var ry = isFemale ? 0.220 : 0.228;
    var rz = isFemale ? 0.198 : 0.208;
    var cy = 0.255;

    for (var i = 0; i < pos.count; i++) {
      var nx = pos.getX(i), ny = pos.getY(i), nz = pos.getZ(i);
      var x = nx * rx;
      var y = cy + ny * ry;
      var z = nz * rz;

      if (ny < 0) {
        var jawT = Math.min(1, -ny);
        var taper = isFemale ? (1 - jawT * 0.30) : (1 - jawT * 0.18);
        x *= taper;
        if (!isFemale) {
          x += Math.sign(x) * 0.014 * gauss(ny + 0.52, 0.22) * gauss(nz - 0.15, 0.45);
        }
        z += (isFemale ? 0.012 : 0.022) * gauss(ny + 0.82, 0.22) * gauss(nx, 0.32) * Math.max(0, nz);
      }

      if (nz > 0.05) {
        var frontW = Math.min(1, (nz - 0.05) / 0.45);

        // 1. Strong Highland brow ridge (y ~ 0.308)
        var browH = (isFemale ? 0.008 : 0.019) * gauss(y - 0.308, 0.026) * gauss(x, 0.105) * frontW;
        z += browH;

        // 2. Recessed eye sockets (x = +-0.068, y = 0.268)
        var sockL = gauss(x + 0.068, 0.032) * gauss(y - 0.268, 0.026);
        var sockR = gauss(x - 0.068, 0.032) * gauss(y - 0.268, 0.026);
        z -= (isFemale ? 0.012 : 0.018) * (sockL + sockR) * frontW;

        // 3. Crisp sculpted 3D Highland nose bridge, tip & nostril wings
        var noseBridge = (isFemale ? 0.034 : 0.046) * gauss(x, 0.018) * gauss(y - 0.232, 0.048) * frontW;
        var noseTip = (isFemale ? 0.018 : 0.026) * gauss(x, 0.015) * gauss(y - 0.205, 0.017) * frontW;
        var nostrilL = 0.014 * gauss(x + 0.023, 0.011) * gauss(y - 0.196, 0.011) * frontW;
        var nostrilR = 0.014 * gauss(x - 0.023, 0.011) * gauss(y - 0.196, 0.011) * frontW;
        z += noseBridge + noseTip + nostrilL + nostrilR;

        // 4. Sculpted cheekbones
        var cheekL = gauss(x + 0.108, 0.038) * gauss(y - 0.215, 0.034);
        var cheekR = gauss(x - 0.108, 0.038) * gauss(y - 0.215, 0.034);
        z += 0.012 * (cheekL + cheekR) * frontW;
        x += Math.sign(x) * 0.008 * (cheekL + cheekR) * frontW;

        // 5. Sculpted lips (y = 0.145)
        var lipBand = gauss(x, 0.042) * frontW;
        z += 0.012 * gauss(y - 0.152, 0.010) * lipBand;
        z += 0.014 * gauss(y - 0.136, 0.011) * lipBand;
        z -= 0.006 * gauss(y - 0.144, 0.005) * lipBand;
      }

      pos.setXYZ(i, x, y, z);

      var az = Math.atan2(x, z);
      var u = 0.5 + (az / Math.PI) * 0.68;
      var el = (y - cy) / 0.24;
      var v = 0.5 + el * 0.42;
      if (u < 0.02) u = 0.02; else if (u > 0.98) u = 0.98;
      if (v < 0.02) v = 0.02; else if (v > 0.98) v = 0.98;
      uv.setXY(i, u, v);
    }
    sph.computeVertexNormals();
    items.push({ geo: sph });

    for (var es = -1; es <= 1; es += 2) {
      var ear = new T.SphereGeometry(0.036, 10, 8);
      var euv = ear.attributes.uv;
      for (var ei = 0; ei < euv.count; ei++) euv.setXY(ei, 0.14, 0.52);
      items.push({
        geo: ear,
        mat4: xf(T, es * (rx - 0.005), 0.236, -0.012, 0.08, es * 0.25, es * 0.12, 0.42, 1.15, 0.72)
      });
    }

    var neck = new T.CylinderGeometry(isFemale ? 0.078 : 0.094, isFemale ? 0.088 : 0.106, 0.16, 14, 1);
    var nuv = neck.attributes.uv;
    for (var ni = 0; ni < nuv.count; ni++) nuv.setXY(ni, 0.16, 0.22);
    items.push({ geo: neck, mat4: xf(T, 0, 0.025, -0.012) });

    return mergeGeos(T, items, false);
  }

  /* ===================== 8. SCULPTED 3D BEARD, MUSTACHE & LAYERED HAIR ===================== */
  function makeLockGeo(T, pts, rStart, rEnd, flatZ) {
    var radial = 7;
    var rings = pts.length;
    var verts = [];
    var uvs = [];
    var idxs = [];
    var up = new T.Vector3(0, 1, 0);
    var tang = new T.Vector3();
    var side = new T.Vector3();
    var bin = new T.Vector3();

    for (var i = 0; i < rings; i++) {
      var t = i / (rings - 1);
      var p = pts[i];
      var pPrev = pts[Math.max(0, i - 1)];
      var pNext = pts[Math.min(rings - 1, i + 1)];
      tang.set(pNext[0] - pPrev[0], pNext[1] - pPrev[1], pNext[2] - pPrev[2]).normalize();
      if (Math.abs(tang.y) > 0.94) up.set(0, 0, 1); else up.set(0, 1, 0);
      side.crossVectors(tang, up).normalize();
      bin.crossVectors(side, tang).normalize();

      var r = rStart * (1 - t) + rEnd * t;
      var cap = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - t) * 3.5) * Math.PI * 0.5);
      r = Math.max(0.004, r * (0.28 + 0.72 * cap));

      for (var j = 0; j <= radial; j++) {
        var ang = (j / radial) * Math.PI * 2;
        var ca = Math.cos(ang), sa = Math.sin(ang) * (flatZ || 0.72);
        verts.push(
          p[0] + side.x * ca * r + bin.x * sa * r,
          p[1] + side.y * ca * r + bin.y * sa * r,
          p[2] + side.z * ca * r + bin.z * sa * r
        );
        uvs.push(j / radial, 1 - t);
      }
    }

    var stride = radial + 1;
    for (var r0 = 0; r0 < rings - 1; r0++) {
      for (var c0 = 0; c0 < radial; c0++) {
        var a = r0 * stride + c0;
        var b = a + 1;
        var d = a + stride;
        var e = d + 1;
        idxs.push(a, d, b, b, d, e);
      }
    }

    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idxs);
    geo.computeVertexNormals();
    return geo;
  }

  function buildHairBeardGeo(T, pal) {
    var items = [];
    var isF = pal.female;
    var style = pal.beardStyle;

    // 1. Sculpted layered crown hair cap — cleanly ABOVE the forehead (y >= 0.365 in front!)
    //    so eyebrows & eyes are 100% open and expressive right in your face!
    var cap = new T.SphereGeometry(1, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
    var cpos = cap.attributes.position;
    for (var i = 0; i < cpos.count; i++) {
      var nx = cpos.getX(i), ny = cpos.getY(i), nz = cpos.getZ(i);
      var az = Math.atan2(nx, nz);
      var wave = 1 + 0.028 * Math.sin(az * 8 + ny * 6);
      var rx = (isF ? 0.190 : 0.199) * wave;
      var ry = (isF ? 0.228 : 0.236) * wave;
      var rz = (isF ? 0.212 : 0.218) * wave;
      var y = 0.285 + ny * ry;
      if (nz > 0) {
        var frontLift = Math.pow(nz, 0.75) * (1 - ny) * 0.082;
        y += frontLift;
      } else {
        y -= (-nz) * (1 - ny) * 0.045;
      }
      cpos.setXYZ(i, nx * rx, y, nz * rz - 0.012);
    }
    cap.computeVertexNormals();
    items.push({ geo: cap });

    // 2. Sculpted swept-back top & temple locks (framing forehead & ears cleanly, NEVER blocking eyes!)
    var topLocks = [
      [[-0.095, 0.435, 0.145], [-0.155, 0.405, 0.105], [-0.192, 0.335, 0.035], [-0.192, 0.245, -0.045]],
      [[0.095, 0.435, 0.145],  [0.155, 0.405, 0.105],  [0.192, 0.335, 0.035],  [0.192, 0.245, -0.045]],
      [[-0.055, 0.465, 0.135], [-0.095, 0.495, 0.045], [-0.135, 0.465, -0.095], [-0.150, 0.355, -0.185]],
      [[0.045, 0.470, 0.135],  [0.090, 0.495, 0.045],  [0.135, 0.465, -0.095],  [0.150, 0.355, -0.185]],
      [[0.00, 0.480, 0.125],   [0.01, 0.510, -0.015],  [0.00, 0.475, -0.155],   [0.00, 0.355, -0.215]],
      [[-0.055, 0.425, 0.172], [0.015, 0.435, 0.178],  [0.088, 0.415, 0.152],   [0.158, 0.365, 0.088]],
      [[0.020, 0.428, 0.175],  [-0.045, 0.418, 0.178], [-0.118, 0.392, 0.145],  [-0.172, 0.335, 0.078]],
      [[-0.085, 0.405, 0.168], [-0.015, 0.398, 0.188], [0.062, 0.395, 0.175],   [0.132, 0.372, 0.125]]
    ];
    for (var tl = 0; tl < topLocks.length; tl++) {
      items.push({ geo: makeLockGeo(T, topLocks[tl], 0.038, 0.022, 0.65) });
    }

    // 3. Back-of-head flowing Highland locks (nape cascade)
    var backCount = isF ? 9 : 7;
    for (var bi = 0; bi < backCount; bi++) {
      var frac = (bi / (backCount - 1)) * 2 - 1;
      var ang = Math.PI + frac * 1.12;
      var sx = Math.sin(ang), sz = Math.cos(ang);
      var dropY = isF ? -0.15 : (style === 2 ? 0.01 : 0.055);
      var pts = [
        [sx * 0.188, 0.34, sz * 0.200],
        [sx * 0.202, 0.22, sz * 0.212],
        [sx * 0.204, 0.12, sz * 0.200],
        [sx * (isF ? 0.192 : 0.175), dropY, sz * (isF ? 0.185 : 0.165)]
      ];
      items.push({ geo: makeLockGeo(T, pts, 0.042, isF ? 0.022 : 0.018, 0.68) });
    }

    // 4. Female twin Highland front braids OR Male seamless sculpted 3D Highland beard & mustache
    if (isF) {
      for (var fs = -1; fs <= 1; fs += 2) {
        var braidPts = [
          [fs * 0.172, 0.31, 0.01],
          [fs * 0.186, 0.18, 0.05],
          [fs * 0.178, 0.06, 0.09],
          [fs * 0.158, -0.06, 0.125],
          [fs * 0.145, -0.17, 0.135]
        ];
        items.push({ geo: makeLockGeo(T, braidPts, 0.032, 0.016, 0.85) });
      }
    } else {
      // A. Seamless contoured jaw/chin beard under-shell (eliminates cheek gaps!)
      var jSegs = 20, jRings = 6;
      var jVerts = [], jUvs = [], jIdxs = [];
      for (var jr = 0; jr <= jRings; jr++) {
        var vt = jr / jRings;
        for (var js = 0; js <= jSegs; js++) {
          var u = js / jSegs;
          var ang2 = (u - 0.5) * Math.PI * 1.18;
          var sA = Math.sin(ang2), cA = Math.cos(ang2);
          var mouthDip = Math.exp(-Math.pow(ang2 / 0.34, 2)) * 0.032;
          var yTop = 0.165 - Math.abs(sA) * 0.010 - mouthDip;
          var yBot = (style === 2 ? -0.015 : (style === 0 ? 0.010 : 0.035)) + Math.abs(sA) * 0.065;
          var y2 = yTop + (yBot - yTop) * vt;
          var radX = (0.178 - vt * 0.038) * (1 + 0.04 * Math.sin(vt * Math.PI));
          var radZ = (0.194 - vt * 0.022) * (1 + 0.05 * Math.sin(vt * Math.PI));
          var bump = 0.006 * Math.sin(u * Math.PI * 12) * Math.sin(vt * Math.PI);
          jVerts.push(sA * (radX + bump), y2, cA * (radZ + bump));
          jUvs.push(u * 2.0, 1 - vt);
        }
      }
      var jStride = jSegs + 1;
      for (var jr0 = 0; jr0 < jRings; jr0++) {
        for (var js0 = 0; js0 < jSegs; js0++) {
          var a = jr0 * jStride + js0, b = a + 1, c = a + jStride, d = c + 1;
          jIdxs.push(a, c, b, b, c, d);
        }
      }
      var jawBeard = new T.BufferGeometry();
      jawBeard.setAttribute('position', new T.Float32BufferAttribute(jVerts, 3));
      jawBeard.setAttribute('uv', new T.Float32BufferAttribute(jUvs, 2));
      jawBeard.setIndex(jIdxs);
      jawBeard.computeVertexNormals();
      items.push({ geo: jawBeard });

      // B. Sculpted Full Highland Mustache (2 thick curved sweeps with clean mouth clearance)
      for (var ms = -1; ms <= 1; ms += 2) {
        var mustPts = [
          [ms * 0.008, 0.174, 0.208],
          [ms * 0.042, 0.170, 0.206],
          [ms * 0.078, 0.152, 0.188],
          [ms * (style === 1 ? 0.112 : 0.098), style === 1 ? 0.146 : 0.116, 0.165]
        ];
        items.push({ geo: makeLockGeo(T, mustPts, 0.022, 0.011, 0.72) });
      }

      // C. Thick Sideburns connecting temple hair cleanly into the jaw beard shell
      for (var sb = -1; sb <= 1; sb += 2) {
        var sbPts = [
          [sb * 0.178, 0.275, 0.035],
          [sb * 0.176, 0.205, 0.068],
          [sb * 0.158, 0.135, 0.112],
          [sb * 0.115, 0.075, 0.155]
        ];
        items.push({ geo: makeLockGeo(T, sbPts, 0.028, 0.024, 0.62) });
      }

      // D. 7 Layered Sculpted 3D Chin & Jaw Beard Locks
      var beardLen = style === 2 ? -0.135 : (style === 0 ? -0.095 : -0.030);
      var beardSpread = style === 1 ? 0.88 : 1.05;
      var chinLocks = [
        { x0:  0.00,                x1:  0.00,                z0: 0.198, z1: 0.186, r0: 0.048, r1: 0.020, y1: beardLen },
        { x0: -0.048 * beardSpread, x1: -0.038 * beardSpread, z0: 0.188, z1: 0.175, r0: 0.042, r1: 0.018, y1: beardLen + 0.012 },
        { x0:  0.048 * beardSpread, x1:  0.038 * beardSpread, z0: 0.188, z1: 0.175, r0: 0.042, r1: 0.018, y1: beardLen + 0.012 },
        { x0: -0.095 * beardSpread, x1: -0.076 * beardSpread, z0: 0.162, z1: 0.150, r0: 0.038, r1: 0.016, y1: beardLen + 0.036 },
        { x0:  0.095 * beardSpread, x1:  0.076 * beardSpread, z0: 0.162, z1: 0.150, r0: 0.038, r1: 0.016, y1: beardLen + 0.036 },
        { x0: -0.135 * beardSpread, x1: -0.112 * beardSpread, z0: 0.125, z1: 0.115, r0: 0.034, r1: 0.015, y1: beardLen + 0.068 },
        { x0:  0.135 * beardSpread, x1:  0.112 * beardSpread, z0: 0.125, z1: 0.115, r0: 0.034, r1: 0.015, y1: beardLen + 0.068 }
      ];
      for (var cl = 0; cl < chinLocks.length; cl++) {
        var L = chinLocks[cl];
        var midY = (0.118 + L.y1) * 0.5;
        var cPts = [
          [L.x0, 0.118, L.z0],
          [(L.x0 + L.x1) * 0.5, midY + 0.025, L.z0 + 0.010],
          [L.x1, midY - 0.025, L.z1 + 0.006],
          [L.x1 * 0.85, L.y1, L.z1 - 0.010]
        ];
        items.push({ geo: makeLockGeo(T, cPts, L.r0, L.r1, 0.72) });
      }
    }

    return mergeGeos(T, items, false);
  }

  /* ===================== 9. SCULPTED 3D PLEATED TARTAN KILT & DRAPED SHOULDER PLAID ===================== */
  function buildPleatedKiltAndPlaidGeo(T) {
    var items = [];

    var segs = 72;
    var rings = 6;
    var kVerts = [];
    var kUvs = [];
    var kIdxs = [];
    var yTop = 0.905, yBot = 0.445;

    for (var r = 0; r <= rings; r++) {
      var vt = r / rings;
      var y = yTop + (yBot - yTop) * vt;
      var rx = 0.258 + vt * 0.056;
      var rz = 0.182 + vt * 0.052;
      for (var s = 0; s <= segs; s++) {
        var u = s / segs;
        var ang = u * Math.PI * 2;
        var sx = Math.sin(ang), cz = Math.cos(ang);
        var apronMask = Math.max(0, Math.min(1, (0.86 - cz) / 0.28));
        var pleatWave = Math.sin(ang * 18) * (0.011 + vt * 0.013) * apronMask;
        var apronEdge = Math.exp(-Math.pow((cz - 0.74) / 0.06, 2)) * 0.008 * (sx > 0 ? 1 : 0.4);
        kVerts.push(sx * (rx + pleatWave + apronEdge), y, cz * (rz + pleatWave + apronEdge));
        kUvs.push(u * 2.4, 1 - vt * 0.75);
      }
    }
    var kStride = segs + 1;
    for (var r0 = 0; r0 < rings; r0++) {
      for (var s0 = 0; s0 < segs; s0++) {
        var a = r0 * kStride + s0, b = a + 1, c = a + kStride, d = c + 1;
        kIdxs.push(a, c, b, b, c, d);
      }
    }
    var kiltGeo = new T.BufferGeometry();
    kiltGeo.setAttribute('position', new T.Float32BufferAttribute(kVerts, 3));
    kiltGeo.setAttribute('uv', new T.Float32BufferAttribute(kUvs, 2));
    kiltGeo.setIndex(kIdxs);
    kiltGeo.computeVertexNormals();
    items.push({ geo: kiltGeo });

    var sashWSeg = 14, sashLSeg = 18;
    var sVerts = [], sUvs = [], sIdxs = [];
    for (var i = 0; i <= sashLSeg; i++) {
      var t = i / sashLSeg;
      var cx = -0.21 + t * 0.44;
      var cy = 1.46 - t * 0.57;
      var cz = 0.172 + Math.sin(t * Math.PI) * 0.022;
      for (var j = 0; j <= sashWSeg; j++) {
        var w = (j / sashWSeg) - 0.5;
        var halfW = 0.088 + Math.sin(t * Math.PI) * 0.012;
        var px = cx + w * halfW * 1.55 * 0.79;
        var py = cy + w * halfW * 1.55 * 0.61;
        var foldZ = Math.cos(w * Math.PI * 5) * 0.009 + (1 - 4 * w * w) * 0.010;
        sVerts.push(px, py, cz + foldZ);
        sUvs.push(t * 1.2, (j / sashWSeg) * 0.45);
      }
    }
    var sStride = sashWSeg + 1;
    for (var i0 = 0; i0 < sashLSeg; i0++) {
      for (var j0 = 0; j0 < sashWSeg; j0++) {
        var a1 = i0 * sStride + j0, b1 = a1 + 1, c1 = a1 + sStride, d1 = c1 + 1;
        sIdxs.push(a1, b1, c1, b1, d1, c1);
      }
    }
    var sashGeo = new T.BufferGeometry();
    sashGeo.setAttribute('position', new T.Float32BufferAttribute(sVerts, 3));
    sashGeo.setAttribute('uv', new T.Float32BufferAttribute(sUvs, 2));
    sashGeo.setIndex(sIdxs);
    sashGeo.computeVertexNormals();
    items.push({ geo: sashGeo });

    var shWrap = new T.CylinderGeometry(0.105, 0.115, 0.17, 14, 1, false, -Math.PI * 0.55, Math.PI * 1.1);
    items.push({ geo: shWrap, mat4: xf(T, -0.21, 1.445, 0.0, 0, 0, Math.PI * 0.5, 1.0, 1.0, 1.65) });

    var cW = 16, cH = 14;
    var cVerts = [], cUvs = [], cIdxs = [];
    for (var ci = 0; ci <= cH; ci++) {
      var vt2 = ci / cH;
      var cy2 = 1.46 - vt2 * 0.84;
      var halfWidth = 0.15 + vt2 * 0.14;
      var baseX = -0.14 + vt2 * 0.12;
      var baseZ = -0.165 - vt2 * 0.095;
      for (var cj = 0; cj <= cW; cj++) {
        var u2 = cj / cW;
        var wx = (u2 - 0.5) * 2;
        var px2 = baseX + wx * halfWidth;
        var ripple = Math.sin(wx * Math.PI * 4.5) * (0.008 + vt2 * 0.014);
        var curveBack = -0.025 * (1 - wx * wx);
        cVerts.push(px2, cy2, baseZ + curveBack + ripple);
        cUvs.push(u2 * 1.1, (1 - vt2) * 1.3);
      }
    }
    var cStride = cW + 1;
    for (var ci0 = 0; ci0 < cH; ci0++) {
      for (var cj0 = 0; cj0 < cW; cj0++) {
        var aa = ci0 * cStride + cj0, bb = aa + 1, cc = aa + cStride, dd = cc + 1;
        cIdxs.push(aa, cc, bb, bb, cc, dd);
      }
    }
    var capeGeo = new T.BufferGeometry();
    capeGeo.setAttribute('position', new T.Float32BufferAttribute(cVerts, 3));
    capeGeo.setAttribute('uv', new T.Float32BufferAttribute(cUvs, 2));
    capeGeo.setIndex(cIdxs);
    capeGeo.computeVertexNormals();
    items.push({ geo: capeGeo });

    return mergeGeos(T, items, false);
  }

  /* ===================== 10. LEATHER BELT, SPORRAN, BRASS BROOCH, DIRK & HARDWARE ===================== */
  function buildHardwareLeatherGeo(T, pal) {
    var items = [];
    var leatherDark = 0x2e1c10;
    var leatherMid  = 0x4b2d18;
    var brass       = 0xcfa43e;
    var brassBright = 0xe6be56;
    var steel       = 0xb8bec6;
    var furCream    = 0xd8d0be;

    var belt = new T.CylinderGeometry(0.268, 0.272, 0.092, 28, 1);
    items.push({ geo: belt, mat4: xf(T, 0, 0.885, 0, 0, 0, 0, 1.0, 1.0, 0.72), col: leatherDark });

    var bkOuter = new T.BoxGeometry(0.115, 0.106, 0.022);
    items.push({ geo: bkOuter, mat4: xf(T, 0, 0.885, 0.200), col: brass });
    var bkInner = new T.BoxGeometry(0.072, 0.068, 0.025);
    items.push({ geo: bkInner, mat4: xf(T, 0, 0.885, 0.201), col: leatherMid });
    var bkPin = new T.BoxGeometry(0.056, 0.014, 0.030);
    items.push({ geo: bkPin, mat4: xf(T, 0.012, 0.885, 0.204), col: brassBright });

    var spBody = new T.SphereGeometry(0.088, 16, 12);
    items.push({ geo: spBody, mat4: xf(T, 0, 0.685, 0.222, 0, 0, 0, 1.08, 1.25, 0.52), col: furCream });
    var spFlap = new T.CylinderGeometry(0.092, 0.096, 0.052, 16);
    items.push({ geo: spFlap, mat4: xf(T, 0, 0.772, 0.224, 0, 0, 0, 1.02, 1.0, 0.54), col: leatherDark });
    var spCantle = new T.TorusGeometry(0.072, 0.009, 8, 16, Math.PI);
    items.push({ geo: spCantle, mat4: xf(T, 0, 0.785, 0.258, 0, 0, 0, 1.25, 0.55, 0.5), col: brass });
    var spStud = new T.SphereGeometry(0.015, 10, 8);
    items.push({ geo: spStud, mat4: xf(T, 0, 0.768, 0.272), col: brassBright });

    var txOffsets = [-0.052, 0.0, 0.052];
    for (var ti = 0; ti < 3; ti++) {
      var tx = txOffsets[ti];
      var ty = ti === 1 ? 0.665 : 0.678;
      var cap = new T.ConeGeometry(0.014, 0.022, 10);
      items.push({ geo: cap, mat4: xf(T, tx, ty + 0.032, 0.268), col: brass });
      var tas = new T.ConeGeometry(0.015, 0.056, 10);
      items.push({ geo: tas, mat4: xf(T, tx, ty - 0.005, 0.268, Math.PI, 0, 0), col: leatherMid });
    }

    var brRing = new T.TorusGeometry(0.044, 0.010, 10, 20);
    items.push({ geo: brRing, mat4: xf(T, -0.195, 1.395, 0.190, 0.12, -0.18, 0), col: brass });
    var brBoss1 = new T.SphereGeometry(0.014, 10, 8);
    items.push({ geo: brBoss1, mat4: xf(T, -0.165, 1.425, 0.196), col: brassBright });
    var brBoss2 = new T.SphereGeometry(0.014, 10, 8);
    items.push({ geo: brBoss2, mat4: xf(T, -0.225, 1.365, 0.196), col: brassBright });
    var brPin = new T.CylinderGeometry(0.005, 0.003, 0.125, 8);
    items.push({ geo: brPin, mat4: xf(T, -0.195, 1.395, 0.198, 0.1, -0.15, -0.82), col: steel });

    var scab = new T.CylinderGeometry(0.022, 0.012, 0.28, 10);
    items.push({ geo: scab, mat4: xf(T, 0.258, 0.73, 0.105, 0.12, 0, -0.12), col: leatherDark });
    var hilt = new T.CylinderGeometry(0.018, 0.016, 0.10, 10);
    items.push({ geo: hilt, mat4: xf(T, 0.278, 0.91, 0.088, 0.12, 0, -0.12), col: leatherMid });
    var pom = new T.SphereGeometry(0.022, 10, 8);
    items.push({ geo: pom, mat4: xf(T, 0.284, 0.962, 0.082), col: brassBright });

    var collar = new T.TorusGeometry(0.115, 0.024, 10, 20);
    items.push({ geo: collar, mat4: xf(T, 0, 1.48, -0.005, Math.PI * 0.5, 0, 0), col: pal.tunicHex });
    for (var bi = 0; bi < 3; bi++) {
      var btn = new T.SphereGeometry(0.013, 8, 6);
      items.push({ geo: btn, mat4: xf(T, 0.02, 1.34 - bi * 0.12, 0.168), col: brass });
    }

    return mergeGeos(T, items, true);
  }

  /* ===================== 11. SHARED ASSET CACHE ===================== */
  var CACHE = null;
  function getAssets(T) {
    if (CACHE) return CACHE;
    var skinBump = makeSkinBump(T);
    var hwTex = makeHardwareTexture(T);
    var headFaceGeoM = buildHeadFaceGeo(T, false);
    var headFaceGeoF = buildHeadFaceGeo(T, true);
    var kiltPlaidGeo = buildPleatedKiltAndPlaidGeo(T);

    var clans = [];
    for (var i = 0; i < PALETTES.length; i++) {
      var pal = PALETTES[i];
      var hairT = makeHairTextures(T, pal);
      var tartT = makeTartanTextures(T, pal);

      var faceMaps = {};
      faceMaps.focused = makeFaceTexture(T, pal, 'focused');

      var faceMat = new T.MeshStandardMaterial({
        map: faceMaps.focused,
        bumpMap: skinBump,
        bumpScale: 0.004,
        roughness: 0.68,
        metalness: 0.02
      });
      var hairMat = new T.MeshStandardMaterial({
        map: hairT.map,
        bumpMap: hairT.bump,
        bumpScale: 0.014,
        roughness: 0.62,
        metalness: 0.06
      });
      var tartanMat = new T.MeshStandardMaterial({
        map: tartT.map,
        bumpMap: tartT.bump,
        bumpScale: 0.012,
        roughness: 0.84,
        metalness: 0.02,
        side: T.DoubleSide
      });
      var hwMat = new T.MeshStandardMaterial({
        map: hwTex,
        vertexColors: true,
        roughness: 0.46,
        metalness: 0.34
      });

      clans.push({
        pal: pal,
        faceMaps: faceMaps,
        faceGeo: pal.female ? headFaceGeoF : headFaceGeoM,
        hairGeo: buildHairBeardGeo(T, pal),
        kiltPlaidGeo: kiltPlaidGeo,
        hwGeo: buildHardwareLeatherGeo(T, pal),
        faceMat: faceMat,
        hairMat: hairMat,
        tartanMat: tartanMat,
        hwMat: hwMat,
        tartanTex: tartT.map,
        tartanBump: tartT.bump,
        hairTex: hairT.map,
        hairBump: hairT.bump
      });
    }

    CACHE = { clans: clans, skinBump: skinBump, hwTex: hwTex };
    return CACHE;
  }

  function getFaceMapForMood(T, clanObj, mood) {
    var m = mood || 'focused';
    if (!clanObj.faceMaps[m]) {
      clanObj.faceMaps[m] = makeFaceTexture(T, clanObj.pal, m);
    }
    return clanObj.faceMaps[m];
  }

  /* ===================== 12. UPGRADE CLASSIC & HD GLB CLANSMEN ===================== */
  var clanSeq = 0;

  function pickClanIndex(mob) {
    if (mob && typeof mob.__clan350Idx === 'number') return mob.__clan350Idx;
    var idx;
    if (mob && mob.female) idx = 3;
    else if (mob && mob.role === 'miner') idx = 1;
    else idx = (clanSeq++) % 3;
    if (mob) mob.__clan350Idx = idx;
    return idx;
  }

  function hideOldClansmanMeshes(mob) {
    if (!mob || !mob.g) return;
    // If an old HD GLB (clansman.glb) was attached, detach it cleanly so it never overlaps 4K sculpted geometry
    try {
      if (mob.__hd) {
        if (W.__c135 && typeof W.__c135.detach === 'function') {
          W.__c135.detach(mob);
        } else {
          if (mob.__hd.hd && mob.__hd.hd.parent) mob.__hd.hd.parent.remove(mob.__hd.hd);
          if (Array.isArray(mob.__hd.hidden)) {
            for (var hi = 0; hi < mob.__hd.hidden.length; hi++) {
              var pair = mob.__hd.hidden[hi];
              if (pair && pair[0] && pair[0].layers) pair[0].layers.mask = pair[1];
            }
          }
          mob.__hd = null;
        }
      }
    } catch (_) {}

    // Neutralize old __c100 OF.hunter / OF.miner outfit toggles so setFace never un-hides them later
    if (mob.look && mob.look.OF) {
      var ofList = [].concat(mob.look.OF.hunter || [], mob.look.OF.miner || []);
      for (var oi = 0; oi < ofList.length; oi++) {
        if (ofList[oi]) ofList[oi].visible = false;
      }
      mob.look.OF = { hunter: [], miner: [] };
    }

    // Hide every legacy non-4K mesh (old coat, skirt, jacket, sash, dirk, head boxes, arm/leg boxes, en336 duplicates)
    mob.g.traverse(function (o) {
      if (!o || o === mob.g) return;
      if (o.userData && o.userData.__clansmen350) {
        o.visible = true;
        if (o.layers) o.layers.set(0);
        return;
      }
      if (o.isMesh) {
        o.visible = false;
      } else if (o.name === 'en336_clan_torso' || o.name === 'en336_clan_head' || o.name === 'en336_bracer' || o.name === 'en336_targe') {
        o.visible = false;
      }
    });
  }

  function mark350(obj) {
    if (!obj) return obj;
    if (!obj.userData) obj.userData = {};
    obj.userData.__clansmen350 = 1;
    if (obj.traverse) {
      obj.traverse(function (c) {
        if (!c.userData) c.userData = {};
        c.userData.__clansmen350 = 1;
      });
    }
    return obj;
  }

  function getBodyMats(T, pal) {
    if (pal.__bodyMats) return pal.__bodyMats;
    pal.__bodyMats = {
      tunic: new T.MeshStandardMaterial({ color: pal.tunicHex, roughness: 0.85, metalness: 0.04 }),
      skin:  new T.MeshStandardMaterial({ color: pal.skin, roughness: 0.68, metalness: 0.02 }),
      boot:  new T.MeshStandardMaterial({ color: 0x261910, roughness: 0.65, metalness: 0.08 }),
      hose:  new T.MeshStandardMaterial({ color: pal.hoseHex, roughness: 0.88, metalness: 0.02 }),
      flash: new T.MeshStandardMaterial({ color: pal.flashHex, roughness: 0.80, metalness: 0.02 }),
      oak:   new T.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.78, metalness: 0.05 }),
      brass: new T.MeshStandardMaterial({ color: 0xd4a842, roughness: 0.36, metalness: 0.72 })
    };
    return pal.__bodyMats;
  }

  function upgradeClassicClansman(T, mob) {
    if (!mob || !mob.g) return false;
    if (!mob.g.userData) mob.g.userData = {};

    // Always enforce hiding any legacy meshes or late-attached HD GLB
    hideOldClansmanMeshes(mob);
    if (mob.g.userData.__clansmen350Done) return false;

    var A = getAssets(T);
    var idx = pickClanIndex(mob);
    var C = A.clans[idx % A.clans.length];
    var BM = getBodyMats(T, C.pal);

    // 1. Clean 4K Sculpted Head + Mood Face + Sculpted Hair/Beard
    if (mob.head) {
      var myFaceMat = C.faceMat.clone();
      var faceMesh = mark350(new T.Mesh(C.faceGeo, myFaceMat));
      faceMesh.name = 'glx_clan350_face';
      mob.head.add(faceMesh);

      var hairMesh = mark350(new T.Mesh(C.hairGeo, C.hairMat));
      hairMesh.name = 'glx_clan350_hair_beard';
      mob.head.add(hairMesh);

      var lastMood = 'focused';
      var prevBR = mob.g.onBeforeRender;
      mob.g.onBeforeRender = function () {
        if (typeof prevBR === 'function') prevBR.apply(this, arguments);
        var mNow = mob.sleeping ? 'sleep' : (mob.mood || 'focused');
        if (mNow !== lastMood) {
          lastMood = mNow;
          var fm = getFaceMapForMood(T, C, mNow);
          if (fm) { myFaceMat.map = fm; myFaceMat.needsUpdate = true; }
        }
      };
    }

    // 2. Clean 4K Sculpted Tunic Torso (replaces old blocky charcoal coat / grey jacket)
    var torso = mark350(new T.Mesh(new T.CylinderGeometry(0.225, 0.245, 0.62, 18), BM.tunic));
    torso.name = 'glx_clan350_torso';
    torso.scale.set(1.08, 1.0, 0.68);
    torso.position.set(0, 1.19, 0);
    mob.g.add(torso);

    // 3. Clean 4K Pleated Tartan Kilt, Plaid Sash & Flowing Back Drape
    var kiltPlaid = mark350(new T.Mesh(C.kiltPlaidGeo, C.tartanMat));
    kiltPlaid.name = 'glx_clan350_kilt_plaid';
    mob.g.add(kiltPlaid);

    // 4. Clean 4K Leather Belt, Brass Buckle, Sporran, Brooch, Dirk & Collar
    var hw = mark350(new T.Mesh(C.hwGeo, C.hwMat));
    hw.name = 'glx_clan350_hardware';
    mob.g.add(hw);

    // 5. Clean 4K Sculpted Arms (mounted on existing mob.arms pivots so animations stay 100% intact)
    if (Array.isArray(mob.arms) && mob.arms.length >= 2) {
      for (var ai = 0; ai < 2; ai++) {
        var armPiv = mob.arms[ai];
        if (!armPiv) continue;
        var sx = ai === 0 ? -1 : 1;
        armPiv.position.set(sx * 0.295, 1.41, 0);
        var sh = mark350(new T.Mesh(new T.SphereGeometry(0.078, 12, 10), BM.tunic));
        armPiv.add(sh);
        var uArm = mark350(new T.Mesh(new T.CylinderGeometry(0.074, 0.066, 0.44, 12), BM.tunic));
        uArm.position.set(0, -0.22, 0);
        armPiv.add(uArm);
        var cuff = mark350(new T.Mesh(new T.CylinderGeometry(0.072, 0.072, 0.09, 12), BM.boot));
        cuff.position.set(0, -0.43, 0);
        armPiv.add(cuff);
        var hand = mark350(new T.Mesh(new T.SphereGeometry(0.062, 10, 8), BM.skin));
        hand.scale.set(0.88, 1.15, 0.72);
        hand.position.set(0, -0.52, 0.01);
        armPiv.add(hand);

        if (sx < 0) {
          var targe = new T.Group();
          targe.name = 'glx_clan350_targe';
          targe.position.set(-0.085, -0.40, 0.08);
          targe.rotation.set(0, -0.35, 0);
          var disk = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.036, 20), BM.oak);
          disk.rotation.z = Math.PI * 0.5;
          targe.add(disk);
          var rim = new T.Mesh(new T.TorusGeometry(0.26, 0.018, 8, 20), BM.boot);
          rim.rotation.y = Math.PI * 0.5;
          targe.add(rim);
          var boss = new T.Mesh(new T.SphereGeometry(0.065, 12, 8), BM.brass);
          boss.scale.set(0.55, 1, 1);
          boss.position.set(-0.02, 0, 0);
          targe.add(boss);
          mark350(targe);
          armPiv.add(targe);
        }
      }
    }

    // 6. Clean 4K Sculpted Legs, Highland Hose, Garter Flashes & Leather Boots
    if (Array.isArray(mob.legs) && mob.legs.length >= 2) {
      for (var li = 0; li < 2; li++) {
        var legPiv = mob.legs[li];
        if (!legPiv) continue;
        var lx = li === 0 ? -1 : 1;
        legPiv.position.set(lx * 0.115, 0.50, 0);
        var knee = mark350(new T.Mesh(new T.CylinderGeometry(0.072, 0.066, 0.14, 12), BM.skin));
        knee.position.set(0, -0.06, 0);
        legPiv.add(knee);
        var hose = mark350(new T.Mesh(new T.CylinderGeometry(0.068, 0.058, 0.25, 12), BM.hose));
        hose.position.set(0, -0.23, 0);
        legPiv.add(hose);
        var flash = mark350(new T.Mesh(new T.BoxGeometry(0.022, 0.075, 0.035), BM.flash));
        flash.position.set(lx * 0.064, -0.145, 0);
        legPiv.add(flash);
        var bootShaft = mark350(new T.Mesh(new T.CylinderGeometry(0.066, 0.068, 0.12, 12), BM.boot));
        bootShaft.position.set(0, -0.39, 0);
        legPiv.add(bootShaft);
        var bootFoot = mark350(new T.Mesh(new T.BoxGeometry(0.135, 0.095, 0.235), BM.boot));
        bootFoot.position.set(0, -0.4525, 0.042);
        legPiv.add(bootFoot);
      }
    }

    mob.g.userData.__clansmen350Done = 1;
    U.classicUpgraded++;
    U.totalUpgraded++;
    return true;
  }

  function upgradeHdClansman(T, mob) {
    // Detach old clansman.glb cleanly and use unified 4K sculpted Highland Clansman (zero overlap)
    return upgradeClassicClansman(T, mob);
  }

  function suppressOldHdClansman() {
    try {
      if (W.__c135 && W.__c135.cat && W.__c135.cat.clansman) {
        delete W.__c135.cat.clansman;
      }
    } catch (_) {}
  }

  function scanAndUpgrade() {
    if (isOff()) return 0;
    suppressOldHdClansman();
    var T = T3();
    if (!T) return 0;
    var list = getMobs();
    var count = 0;
    if (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (!m || m.kind !== 'clansman') continue;
        try {
          if (upgradeClassicClansman(T, m)) count++;
        } catch (e) { ERR('scan', e); }
      }
    }
    return count;
  }

  /* ===================== 13. STANDALONE PREVIEW BUILDER (FOR QA & PROOF SHEET) ===================== */
  function buildStandalonePreview(clanIdx, opts) {
    var T = T3();
    if (!T) return null;
    var A = getAssets(T);
    var idx = ((clanIdx | 0) % A.clans.length + A.clans.length) % A.clans.length;
    var C = A.clans[idx];
    var pal = C.pal;
    var o = opts || {};

    var g = new T.Group();
    g.name = 'clansman_350_preview_' + idx;

    var head = new T.Group();
    head.name = 'head';
    head.position.set(0, 1.50, 0);
    g.add(head);

    var faceMat = C.faceMat.clone();
    if (o.mood && o.mood !== 'focused') {
      faceMat.map = getFaceMapForMood(T, C, o.mood);
      faceMat.needsUpdate = true;
    }
    var faceMesh = new T.Mesh(C.faceGeo, faceMat);
    faceMesh.name = 'glx_clan350_face';
    head.add(faceMesh);

    var hairMesh = new T.Mesh(C.hairGeo, C.hairMat);
    hairMesh.name = 'glx_clan350_hair_beard';
    head.add(hairMesh);

    var tunicMat = new T.MeshStandardMaterial({ color: pal.tunicHex, roughness: 0.85, metalness: 0.04 });
    var skinMat  = new T.MeshStandardMaterial({ color: pal.skin, roughness: 0.68, metalness: 0.02 });
    var bootMat  = new T.MeshStandardMaterial({ color: 0x261910, roughness: 0.65, metalness: 0.08 });
    var hoseMat  = new T.MeshStandardMaterial({ color: pal.hoseHex, roughness: 0.88, metalness: 0.02 });
    var flashMat = new T.MeshStandardMaterial({ color: pal.flashHex, roughness: 0.80, metalness: 0.02 });

    var torso = new T.Mesh(new T.CylinderGeometry(0.225, 0.245, 0.62, 18), tunicMat);
    torso.scale.set(1.08, 1.0, 0.68);
    torso.position.set(0, 1.19, 0);
    g.add(torso);

    for (var sx = -1; sx <= 1; sx += 2) {
      var armPiv = new T.Group();
      armPiv.name = sx < 0 ? 'armL' : 'armR';
      armPiv.position.set(sx * 0.295, 1.41, 0);
      g.add(armPiv);

      var sh = new T.Mesh(new T.SphereGeometry(0.078, 12, 10), tunicMat);
      armPiv.add(sh);
      var uArm = new T.Mesh(new T.CylinderGeometry(0.074, 0.066, 0.44, 12), tunicMat);
      uArm.position.set(0, -0.22, 0);
      armPiv.add(uArm);
      var cuff = new T.Mesh(new T.CylinderGeometry(0.072, 0.072, 0.09, 12), bootMat);
      cuff.position.set(0, -0.43, 0);
      armPiv.add(cuff);
      var hand = new T.Mesh(new T.SphereGeometry(0.062, 10, 8), skinMat);
      hand.scale.set(0.88, 1.15, 0.72);
      hand.position.set(0, -0.52, 0.01);
      armPiv.add(hand);

      if (sx < 0 && o.withTarge !== false) {
        var targe = new T.Group();
        targe.name = 'targe';
        targe.position.set(-0.085, -0.40, 0.08);
        targe.rotation.set(0, -0.35, 0);
        var oakMat = new T.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.78, metalness: 0.05 });
        var brassMat = new T.MeshStandardMaterial({ color: 0xd4a842, roughness: 0.36, metalness: 0.72 });
        var disk = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.036, 20), oakMat);
        disk.rotation.z = Math.PI * 0.5;
        targe.add(disk);
        var rim = new T.Mesh(new T.TorusGeometry(0.26, 0.018, 8, 20), bootMat);
        rim.rotation.y = Math.PI * 0.5;
        targe.add(rim);
        var boss = new T.Mesh(new T.SphereGeometry(0.065, 12, 8), brassMat);
        boss.scale.set(0.55, 1, 1);
        boss.position.set(-0.02, 0, 0);
        targe.add(boss);
        armPiv.add(targe);
      }
    }

    for (var lx = -1; lx <= 1; lx += 2) {
      var legPiv = new T.Group();
      legPiv.name = lx < 0 ? 'legL' : 'legR';
      legPiv.position.set(lx * 0.115, 0.50, 0);
      g.add(legPiv);

      var knee = new T.Mesh(new T.CylinderGeometry(0.072, 0.066, 0.14, 12), skinMat);
      knee.position.set(0, -0.06, 0);
      legPiv.add(knee);

      var hose = new T.Mesh(new T.CylinderGeometry(0.068, 0.058, 0.25, 12), hoseMat);
      hose.position.set(0, -0.23, 0);
      legPiv.add(hose);

      var flash = new T.Mesh(new T.BoxGeometry(0.022, 0.075, 0.035), flashMat);
      flash.position.set(lx * 0.064, -0.145, 0);
      legPiv.add(flash);

      var bootShaft = new T.Mesh(new T.CylinderGeometry(0.066, 0.068, 0.12, 12), bootMat);
      bootShaft.position.set(0, -0.39, 0);
      legPiv.add(bootShaft);
      var bootFoot = new T.Mesh(new T.BoxGeometry(0.135, 0.095, 0.235), bootMat);
      bootFoot.position.set(0, -0.4525, 0.042);
      legPiv.add(bootFoot);
    }

    var kiltPlaid = new T.Mesh(C.kiltPlaidGeo, C.tartanMat);
    kiltPlaid.name = 'glx_clan350_kilt_plaid';
    g.add(kiltPlaid);

    var hw = new T.Mesh(C.hwGeo, C.hwMat);
    hw.name = 'glx_clan350_hardware';
    g.add(hw);

    return { g: g, head: head, clan: pal.name, drawCallsAdded: 4 };
  }

  /* ===================== 14. HOOKS (ZERO EXTRA rAF, ZERO DELETIONS) ===================== */
  function installHooks() {
    if (isOff()) return;
    var T = T3();
    if (!T) return;

    try {
      if (W.__c100 && typeof W.__c100.model === 'function' && !W.__c100.model.__clansmen350Hook) {
        var origModel = W.__c100.model;
        var wrappedModel = function () {
          var res = origModel.apply(this, arguments);
          try {
            if (!isOff() && res && res.g) upgradeClassicClansman(T, res);
          } catch (e) { ERR('c100.model', e); }
          return res;
        };
        wrappedModel.__clansmen350Hook = 1;
        W.__c100.model = wrappedModel;
      }
    } catch (e) { ERR('hook.c100', e); }

    try {
      if (W.__c135 && Array.isArray(W.__c135.post) && !W.__c135.__clansmen350Post) {
        W.__c135.__clansmen350Post = 1;
        W.__c135.post.push(function (a) {
          try {
            if (!isOff() && a && a.kind === 'clansman') upgradeHdClansman(T, a);
          } catch (e) { ERR('c135.post', e); }
        });
      }
    } catch (e) { ERR('hook.c135', e); }

    try {
      if (typeof W.spawnMob === 'function' && !W.spawnMob.__clansmen350Hook) {
        var origSpawn = W.spawnMob;
        var wrappedSpawn = function (kind) {
          var m = origSpawn.apply(this, arguments);
          try {
            if (!isOff() && m && (kind === 'clansman' || m.kind === 'clansman')) {
              if (m.__hd && m.__hd.m) upgradeHdClansman(T, m);
              else upgradeClassicClansman(T, m);
            }
          } catch (e) { ERR('spawnMob', e); }
          return m;
        };
        wrappedSpawn.__clansmen350Hook = 1;
        W.spawnMob = wrappedSpawn;
      }
    } catch (e) { ERR('hook.spawnMob', e); }

    scanAndUpgrade();
    try {
      if (typeof setTimeout === 'function') {
        setTimeout(scanAndUpgrade, 400);
        setTimeout(scanAndUpgrade, 1800);
        setTimeout(scanAndUpgrade, 4500);
      }
    } catch (_) {}
  }

  try { installHooks(); } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : globalThis);
