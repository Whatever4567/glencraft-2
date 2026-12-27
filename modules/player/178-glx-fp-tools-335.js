
/* GLX-FP-TOOLS-335 v2 (Modelz): Sculpted, high-craft first-person Pickaxes, Swords, Axes & Shovels
   mounted directly inside glx-fp-viewmodel-333's right grip socket (vm333_gripR) for v1.2.334 realistic hands.
   - 256x256 procedural CanvasTextures (hickory/ash wood grain with knots, stitched leather wrap,
     hammered/brushed iron, Damascus steel, burnished gold, crystalline diamond, volcanic obsidian)
     cached once at init with bump maps for MeshStandardMaterial lighting.
   - Exact fist-centered grip alignment: handles pass cleanly through the closed fist and pickaxe/axe
     heads point straight forward (-Z) ready to swing with zero sideways tilt.
   - Leaves skin/sleeves/blocks (Grook 1.2.334), torches/lanterns/shields/cuffs (Skulpter),
     and poses/swings/swim (Animations) untouched.
   - Strictly additive, zero old code deleted, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noFpTools335=1 or window.__noFpTools335 = true. Telemetry: window.__fpTools335. */
(function glxFpTools335(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = /[?&]noFpTools335=(1|true|yes)?(&|#|$)/i.test(qs);
  if (offQ) W.__noFpTools335 = true;
  var isOff = function () { return offQ || !!W.__noFpTools335; };

  var U = W.__fpTools335 = {
    ver: '1.2.336-modelz-v2',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    attached: 0,
    builtCount: 0,
    frames: 0,
    activeKind: '',
    activeTier: '',
    activeId: 0,
    err: null
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  };

  function T3() { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; }
  function getSelId() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }
  function getHeld() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }
  function getName(id) {
    try { return (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) ? String(NAMES[id]) : ''; } catch (_) { return ''; }
  }
  function skipMat(m) { if (m) { if (!m.userData) m.userData = {}; m.userData.__mcSkip = 1; } return m; }
  function prep(m) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    return m;
  }

  // Classify only Pickaxe, Sword, Axe, Shovel (skip ID 42 if baseball bat, skip ID 185 bomb)
  function classifyTool(id) {
    id = +id || 0;
    if (!id || id === 185) return null;
    var nm = getName(id).toLowerCase();
    if (nm.indexOf('bat') >= 0 || nm.indexOf('bomb') >= 0) return null;

    var kind = '';
    if (id === 40 || id === 41 || id === 92 || id === 96 || id === 124 || id === 264) kind = 'pick';
    else if (id === 44 || id === 45 || id === 93 || id === 97 || id === 125) kind = 'axe';
    else if (id === 42 || id === 43 || id === 94 || id === 98 || id === 126 || id === 217 || id === 291) kind = 'sword';
    else if (id === 100 || id === 101 || id === 102 || id === 103 || id === 127) kind = 'shovel';
    else if (nm) {
      if (nm.indexOf('pick') >= 0) kind = 'pick';
      else if (nm.indexOf('axe') >= 0 || nm.indexOf('hatchet') >= 0) kind = 'axe';
      else if (nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('blade') >= 0) kind = 'sword';
      else if (nm.indexOf('shovel') >= 0 || nm.indexOf('spade') >= 0) kind = 'shovel';
    }
    if (!kind) return null;

    var tier = 'iron';
    if (id === 40 || id === 42 || id === 44 || id === 100 || nm.indexOf('wood') >= 0) tier = 'wood';
    else if (id === 41 || id === 43 || id === 45 || id === 101 || nm.indexOf('stone') >= 0) tier = 'stone';
    else if (id === 96 || id === 97 || id === 98 || id === 103 || nm.indexOf('gold') >= 0) tier = 'gold';
    else if (id === 124 || id === 125 || id === 126 || id === 127 || nm.indexOf('diamond') >= 0) tier = 'diamond';
    else if (nm.indexOf('silver') >= 0 || nm.indexOf('steel') >= 0 || nm.indexOf('claymore') >= 0) tier = 'silver';
    else if (nm.indexOf('obsidian') >= 0 || nm.indexOf('dark') >= 0 || id === 217 || id === 264 || id === 291) tier = 'obsidian';
    return { kind: kind, tier: tier };
  }

  /* ===================== 1. 256x256 PROCEDURAL TOOL TEXTURES ===================== */
  function prng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mkTex(T, w, h, fn, rx, ry) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (rx || ry) t.repeat.set(rx || 1, ry || 1);
    t.needsUpdate = true;
    return t;
  }

  function makeWoodPair(T) {
    var R = prng(33501);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#875830';
      g.fillRect(0, 0, W, H);
      // Organic hickory / ash longitudinal grain waves
      for (var x = 0; x < W; x += 2) {
        var tone = Math.sin(x * 0.19) * 0.5 + Math.sin(x * 0.07 + 1.3) * 0.5;
        g.fillStyle = tone > 0.15 ? 'rgba(196,144,86,0.18)' : (tone < -0.2 ? 'rgba(46,24,10,0.24)' : 'rgba(116,74,38,0.12)');
        g.fillRect(x, 0, 2, H);
      }
      for (var i = 0; i < 140; i++) {
        var gx = R() * W, gy = R() * H, gl = 28 + R() * 88;
        g.strokeStyle = R() > 0.45 ? 'rgba(42,20,8,0.22)' : 'rgba(208,162,108,0.15)';
        g.lineWidth = 0.8 + R() * 1.4;
        g.beginPath();
        g.moveTo(gx, gy);
        g.bezierCurveTo(gx + (R() - 0.5) * 6, gy + gl * 0.33, gx + (R() - 0.5) * 6, gy + gl * 0.66, gx + (R() - 0.5) * 3, gy + gl);
        g.stroke();
      }
      // Two subtle wood knots
      for (var k = 0; k < 2; k++) {
        var kx = 54 + k * 128, ky = 72 + k * 104;
        for (var r = 16; r >= 2; r -= 2.5) {
          g.strokeStyle = r < 6 ? 'rgba(34,16,6,0.42)' : 'rgba(54,28,12,0.18)';
          g.lineWidth = 1.4;
          g.beginPath();
          g.ellipse(kx, ky, r * 0.45, r * 1.35, 0.06, 0, Math.PI * 2);
          g.stroke();
        }
      }
    }, 1, 2);

    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var v = Math.floor(128 + Math.sin(x * 0.22) * 26 + Math.sin(x * 0.09) * 14);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 2, H);
      }
    }, 1, 2);
    return { map: map, bump: bump };
  }

  function makeLeatherPair(T) {
    var R = prng(33502);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#472816';
      g.fillRect(0, 0, W, H);
      // Fine pebbled leather grain
      for (var i = 0; i < 650; i++) {
        g.fillStyle = R() > 0.5 ? 'rgba(128,82,48,0.14)' : 'rgba(20,10,4,0.18)';
        g.fillRect(R() * W, R() * H, 2 + R() * 2, 2 + R() * 2);
      }
      // Diagonal spiral leather wrap strips with dark bevel creases & warm tan stitches
      var step = 32;
      for (var y = -W; y < H + W; y += step) {
        g.strokeStyle = 'rgba(14,6,2,0.72)';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 64); g.stroke();
        g.strokeStyle = 'rgba(148,96,58,0.34)';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, y + 4); g.lineTo(W, y + 68); g.stroke();
        // Stitch marks along seam
        g.strokeStyle = 'rgba(216,182,126,0.52)';
        g.lineWidth = 1.6;
        for (var sx = 8; sx < W; sx += 18) {
          var sy = y + (sx / W) * 64;
          g.beginPath(); g.moveTo(sx - 3, sy - 4); g.lineTo(sx + 3, sy + 4); g.stroke();
        }
      }
    }, 1, 2);

    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#888888'; g.fillRect(0, 0, W, H);
      for (var y = -W; y < H + W; y += 32) {
        g.strokeStyle = '#303030'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 64); g.stroke();
        g.strokeStyle = '#c8c8c8'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, y + 5); g.lineTo(W, y + 69); g.stroke();
      }
    }, 1, 2);
    return { map: map, bump: bump };
  }

  function makeMetalPair(T, tier, pal) {
    var R = prng(33510 + tier.charCodeAt(0) * 97);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = pal.base;
      g.fillRect(0, 0, W, H);
      var grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0.0, pal.hi);
      grad.addColorStop(0.45, 'rgba(255,255,255,0)');
      grad.addColorStop(1.0, pal.dark);
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);

      if (tier === 'stone') {
        // Knapped Highland granite/flint flakes & mineral speckles
        for (var s = 0; s < 160; s++) {
          var sx = R() * W, sy = R() * H, sr = 6 + R() * 18;
          g.fillStyle = R() > 0.5 ? 'rgba(215,220,228,0.16)' : 'rgba(28,30,36,0.22)';
          g.beginPath();
          g.moveTo(sx, sy);
          g.lineTo(sx + sr, sy + (R() - 0.5) * sr);
          g.lineTo(sx + sr * 0.4, sy + sr);
          g.closePath();
          g.fill();
        }
        for (var sp = 0; sp < 450; sp++) {
          g.fillStyle = R() > 0.5 ? 'rgba(240,242,248,0.20)' : 'rgba(24,26,30,0.25)';
          g.fillRect(R() * W, R() * H, 2, 2);
        }
      } else if (tier === 'diamond') {
        // Faceted crystalline planes & sharp cyan-white specular gleam
        for (var d = 0; d < 42; d++) {
          var dx = R() * W, dy = R() * H, ds = 22 + R() * 48;
          g.fillStyle = R() > 0.45 ? 'rgba(220,255,255,0.22)' : 'rgba(10,92,120,0.24)';
          g.beginPath();
          g.moveTo(dx, dy);
          g.lineTo(dx + ds * 0.7, dy - ds * 0.35);
          g.lineTo(dx + ds, dy + ds * 0.55);
          g.lineTo(dx + ds * 0.2, dy + ds * 0.8);
          g.closePath();
          g.fill();
        }
        g.strokeStyle = 'rgba(240,255,255,0.34)';
        g.lineWidth = 1.2;
        for (var dl = 0; dl < 18; dl++) {
          var lx = R() * W, ly = R() * H;
          g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 42, ly - 26); g.stroke();
        }
      } else if (tier === 'obsidian') {
        // Conchoidal volcanic glass ripples + deep amethyst sheen
        for (var o = 0; o < 28; o++) {
          var ox = R() * W, oy = R() * H, orad = 14 + R() * 38;
          g.strokeStyle = R() > 0.4 ? 'rgba(164,116,232,0.24)' : 'rgba(8,4,16,0.42)';
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(ox, oy, orad, R() * 3, R() * 3 + 1.8);
          g.stroke();
        }
      } else if (tier === 'silver') {
        // Damascus-like wavy folded Highland steel lines
        for (var y = 0; y < H; y += 5) {
          g.strokeStyle = (y % 10 === 0) ? 'rgba(255,255,255,0.20)' : 'rgba(54,68,84,0.20)';
          g.lineWidth = 1.8;
          g.beginPath();
          for (var x = 0; x <= W; x += 16) {
            var wy = y + Math.sin(x * 0.06 + y * 0.08) * 5;
            if (x === 0) g.moveTo(x, wy); else g.lineTo(x, wy);
          }
          g.stroke();
        }
      } else {
        // Forged hammered & brushed metal (iron, gold, wood-head)
        for (var h = 0; h < 95; h++) {
          var hx = R() * W, hy = R() * H, hr = 5 + R() * 14;
          g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
          g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
        }
        for (var b = 0; b < H; b += 3) {
          g.fillStyle = (b % 6 === 0) ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
          g.fillRect(0, b, W, 1);
        }
      }
    }, 1, 1);

    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 110; i++) {
        var bx = R() * W, by = R() * H, br = 4 + R() * 12;
        g.fillStyle = R() > 0.5 ? 'rgba(180,180,180,0.22)' : 'rgba(70,70,70,0.22)';
        g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1);
    return { map: map, bump: bump };
  }

  var TIER_PAL = {
    wood:     { base: '#9e6f3e', dark: 'rgba(48,26,10,0.38)', hi: 'rgba(224,180,122,0.22)', edge: 0xb88954, rough: 0.78, metal: 0.04, em: 0x0b0603, gem: 0 },
    stone:    { base: '#7f848c', dark: 'rgba(28,30,36,0.40)', hi: 'rgba(196,202,212,0.24)', edge: 0xadb4be, rough: 0.82, metal: 0.08, em: 0x0a0a0d, gem: 0 },
    iron:     { base: '#b2bcc8', dark: 'rgba(34,40,52,0.38)', hi: 'rgba(244,250,255,0.36)', edge: 0xe6f0fa, rough: 0.34, metal: 0.74, em: 0x10151c, gem: 0 },
    silver:   { base: '#d2dce6', dark: 'rgba(50,62,76,0.34)', hi: 'rgba(255,255,255,0.48)', edge: 0xf4f9ff, rough: 0.22, metal: 0.86, em: 0x141b24, gem: 0x58a6ff },
    gold:     { base: '#e8bc3e', dark: 'rgba(116,70,10,0.40)', hi: 'rgba(255,248,188,0.50)', edge: 0xffea84, rough: 0.20, metal: 0.88, em: 0x221504, gem: 0xd92638 },
    diamond:  { base: '#44d8e6', dark: 'rgba(10,74,98,0.38)', hi: 'rgba(220,255,255,0.54)', edge: 0xb8fbff, rough: 0.14, metal: 0.46, em: 0x0a2c38, gem: 0xb8fbff },
    obsidian: { base: '#34264a', dark: 'rgba(10,4,20,0.50)', hi: 'rgba(156,112,226,0.38)', edge: 0x865ec2, rough: 0.18, metal: 0.56, em: 0x120824, gem: 0xb86cff }
  };

  var shared = null;
  function ensureShared(T) {
    if (shared) return shared;
    var useStd = !!T.MeshStandardMaterial;
    var wp = makeWoodPair(T);
    var lp = makeLeatherPair(T);
    shared = {
      useStd: useStd,
      wood: skipMat(useStd
        ? new T.MeshStandardMaterial({ color: 0xffffff, map: wp.map, bumpMap: wp.bump, bumpScale: 0.008, roughness: 0.78, metalness: 0.04, emissive: 0x0b0704 })
        : new T.MeshLambertMaterial({ color: 0xffffff, map: wp.map, emissive: 0x0b0704 })),
      grip: skipMat(useStd
        ? new T.MeshStandardMaterial({ color: 0xffffff, map: lp.map, bumpMap: lp.bump, bumpScale: 0.010, roughness: 0.84, metalness: 0.02, emissive: 0x070402 })
        : new T.MeshLambertMaterial({ color: 0xffffff, map: lp.map, emissive: 0x070402 })),
      brass: skipMat(useStd
        ? new T.MeshStandardMaterial({ color: 0xd4aa4a, roughness: 0.28, metalness: 0.84, emissive: 0x181104 })
        : new T.MeshPhongMaterial({ color: 0xd4aa4a, specular: 0xfff2b8, shininess: 62, emissive: 0x161004 })),
      ironCollar: skipMat(useStd
        ? new T.MeshStandardMaterial({ color: 0x48505a, roughness: 0.44, metalness: 0.78, emissive: 0x080a0e })
        : new T.MeshPhongMaterial({ color: 0x48505a, specular: 0xb8c4d0, shininess: 48, emissive: 0x080a0e })),
      tiers: {}
    };
    return shared;
  }

  function tierMats(T, tier) {
    var sh = ensureShared(T);
    if (sh.tiers[tier]) return sh.tiers[tier];
    var p = TIER_PAL[tier] || TIER_PAL.iron;
    var mp = makeMetalPair(T, tier, p);
    var main, edge, gem = null;
    if (sh.useStd) {
      main = skipMat(new T.MeshStandardMaterial({
        color: 0xffffff, map: mp.map, bumpMap: mp.bump, bumpScale: 0.006,
        roughness: p.rough, metalness: p.metal, emissive: p.em
      }));
      edge = skipMat(new T.MeshStandardMaterial({
        color: p.edge, roughness: Math.max(0.10, p.rough - 0.14),
        metalness: Math.min(0.95, p.metal + 0.12), emissive: p.em
      }));
      if (p.gem) {
        gem = skipMat(new T.MeshStandardMaterial({
          color: p.gem, roughness: 0.12, metalness: 0.25, emissive: p.gem, emissiveIntensity: 0.35
        }));
      }
    } else {
      main = skipMat(new T.MeshPhongMaterial({ color: 0xffffff, map: mp.map, specular: 0xffffff, shininess: 65, emissive: p.em }));
      edge = skipMat(new T.MeshPhongMaterial({ color: p.edge, specular: 0xffffff, shininess: 88, emissive: p.em }));
      if (p.gem) gem = skipMat(new T.MeshPhongMaterial({ color: p.gem, specular: 0xffffff, shininess: 95, emissive: p.gem }));
    }
    sh.tiers[tier] = { main: main, edge: edge, gem: gem };
    return sh.tiers[tier];
  }

  function addM(parent, geo, mat, px, py, pz, rx, ry, rz, sx, sy, sz) {
    var m = prep(new (T3().Mesh)(geo, mat));
    m.position.set(px || 0, py || 0, pz || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx != null) m.scale.set(sx, sy != null ? sy : sx, sz != null ? sz : sx);
    parent.add(m);
    return m;
  }

  /* ===================== 2. HIGH-CRAFT 3D TOOL SILHOUETTES =====================
     Coordinate frame inside vm333_gripR (v1.2.334 realistic right hand):
     - Local origin (0, 0, 0) is inside the closed fist; slight +Z offset (+0.012) seats the handle
       deeply inside the palm so curled fingers & thumb wrap tightly around the leather grip.
     - Local +Y runs UP through the fist along the tool haft / sword blade.
     - Local -Z points FORWARD toward the crosshair / target block so pickaxe points & axe blades
       face cleanly forward ready to swing (never tilted sideways!). */

  function buildPickaxe(T, tier) {
    var sh = ensureShared(T), tm = tierMats(T, tier);
    var g = new T.Group(); g.name = 'fpTool335_pick_' + tier;
    // Contoured hickory haft with subtle tapered shaft & butt flare
    addM(g, new T.CylinderGeometry(0.0130, 0.0155, 0.44, 12), sh.wood, 0, 0.145, 0);
    addM(g, new T.CylinderGeometry(0.0172, 0.0178, 0.145, 12), sh.grip, 0, 0.0, 0);
    // Brass pommel cap, grip bands & rivets
    addM(g, new T.CylinderGeometry(0.0195, 0.0165, 0.022, 12), sh.brass, 0, -0.078, 0);
    addM(g, new T.CylinderGeometry(0.0180, 0.0180, 0.012, 12), sh.brass, 0, 0.076, 0);
    addM(g, new T.CylinderGeometry(0.0182, 0.0182, 0.008, 12), sh.brass, 0, -0.056, 0);
    // Forged dark-iron socket collar + side cheek straps + brass rivets
    addM(g, new T.BoxGeometry(0.044, 0.062, 0.056), sh.ironCollar, 0, 0.348, 0);
    addM(g, new T.BoxGeometry(0.036, 0.052, 0.010), sh.ironCollar, 0, 0.296, -0.016);
    addM(g, new T.BoxGeometry(0.036, 0.052, 0.010), sh.ironCollar, 0, 0.296,  0.016);
    addM(g, new T.SphereGeometry(0.0055, 8, 6), sh.brass,  0.023, 0.348, 0);
    addM(g, new T.SphereGeometry(0.0055, 8, 6), sh.brass, -0.023, 0.348, 0);
    addM(g, new T.BoxGeometry(0.032, 0.022, 0.040), tm.main, 0, 0.386, 0);

    // Arched double-taper front mining pick (-Z forward, curved gracefully downward ready to strike)
    addM(g, new T.BoxGeometry(0.028, 0.038, 0.095), tm.main, 0, 0.346, -0.064, 0.16, 0, 0);
    addM(g, new T.BoxGeometry(0.022, 0.028, 0.078), tm.main, 0, 0.326, -0.136, 0.34, 0, 0);
    var tipF = new T.ConeGeometry(0.017, 0.105, 4);
    tipF.rotateY(Math.PI / 4);
    tipF.rotateX(-Math.PI / 2 - 0.50);
    addM(g, tipF, tm.edge, 0, 0.286, -0.208);

    // Arched rear chisel / mattock counterbalance (+Z back)
    addM(g, new T.BoxGeometry(0.028, 0.034, 0.088), tm.main, 0, 0.346, 0.062, -0.16, 0, 0);
    addM(g, new T.BoxGeometry(0.036, 0.014, 0.074), tm.edge, 0, 0.328, 0.134, -0.34, 0, 0);
    if (tm.gem) addM(g, new T.OctahedronGeometry(0.010, 0), tm.gem, 0, 0.395, 0);

    // Clean local frame: handle runs along +Y, front mining point faces -Z forward.
    // Exact fist-seating is handled in beforeVmRender() so it pairs seamlessly with
    // Animations' fp-ani-335.patch (zero double-offset/rotation) AND looks right standalone.
    g.position.set(0, 0, 0.048);
    g.rotation.set(0.06, 0.0, 0.0);
    return g;
  }

  function buildSword(T, tier) {
    var sh = ensureShared(T), tm = tierMats(T, tier);
    var g = new T.Group(); g.name = 'fpTool335_sword_' + tier;
    // Spiral leather-wrapped octagonal hilt + ribbed collar + hammered pommel
    addM(g, new T.CylinderGeometry(0.0135, 0.0155, 0.145, 8), sh.grip, 0, 0.0, 0);
    addM(g, new T.CylinderGeometry(0.0175, 0.0165, 0.014, 8), sh.brass, 0, -0.064, 0);
    addM(g, new T.OctahedronGeometry(0.025, 0), sh.brass, 0, -0.088, 0, 0, 0, 0, 1.0, 0.92, 0.86);
    if (tm.gem) {
      addM(g, new T.OctahedronGeometry(0.011, 0), tm.gem,  0.016, -0.088, 0);
      addM(g, new T.OctahedronGeometry(0.011, 0), tm.gem, -0.016, -0.088, 0);
    }
    // Highland claymore-inspired crossguard with angled forward-swept quillons & ring finials
    addM(g, new T.BoxGeometry(0.030, 0.026, 0.056), sh.brass, 0, 0.078, 0);
    addM(g, new T.BoxGeometry(0.022, 0.018, 0.095), sh.brass, 0, 0.094, -0.064, -0.36, 0, 0);
    addM(g, new T.BoxGeometry(0.022, 0.018, 0.095), sh.brass, 0, 0.094,  0.064,  0.36, 0, 0);
    addM(g, new T.TorusGeometry(0.012, 0.0042, 6, 12), sh.brass, 0, 0.114, -0.114, 0, Math.PI / 2, 0);
    addM(g, new T.TorusGeometry(0.012, 0.0042, 6, 12), sh.brass, 0, 0.114,  0.114, 0, Math.PI / 2, 0);
    if (tm.gem) {
      addM(g, new T.OctahedronGeometry(0.009, 0), tm.gem,  0.014, 0.078, 0);
      addM(g, new T.OctahedronGeometry(0.009, 0), tm.gem, -0.014, 0.078, 0);
    }
    // Ricasso + beveled diamond-profile tapered blade + recessed dark fuller groove
    addM(g, new T.BoxGeometry(0.016, 0.056, 0.048), tm.main, 0, 0.116, 0);
    // Diamond-profile core (4-sided cylinder rotated 45 deg gives crisp central bevel ridge!)
    var bladeCore = new T.CylinderGeometry(0.022, 0.032, 0.34, 4);
    bladeCore.rotateY(Math.PI / 4);
    addM(g, bladeCore, tm.main, 0, 0.312, 0, 0, 0, 0, 0.30, 1.0, 1.05);
    // Gleaming sharpened front (-Z) and back (+Z) bevels
    addM(g, new T.BoxGeometry(0.0045, 0.330, 0.011), tm.edge, 0, 0.312, -0.024, -0.022, 0, 0);
    addM(g, new T.BoxGeometry(0.0045, 0.330, 0.011), tm.edge, 0, 0.312,  0.024,  0.022, 0, 0);
    // Recessed central fuller groove
    addM(g, new T.BoxGeometry(0.0135, 0.230, 0.008), sh.ironCollar, 0, 0.268, 0);
    // Razor diamond needle tip
    var tip = new T.ConeGeometry(0.024, 0.125, 4);
    tip.rotateY(Math.PI / 4);
    addM(g, tip, tm.edge, 0, 0.542, 0, 0, 0, 0, 0.30, 1.0, 1.06);

    g.position.set(-0.004, -0.006, 0.012);
    g.rotation.set(0.10, 0.06, -0.04);
    return g;
  }

  function buildAxe(T, tier) {
    var sh = ensureShared(T), tm = tierMats(T, tier);
    var g = new T.Group(); g.name = 'fpTool335_axe_' + tier;
    // Contoured hickory handle + leather grip + neck lashing + brass pommel
    addM(g, new T.CylinderGeometry(0.0135, 0.0165, 0.43, 12), sh.wood, 0, 0.140, 0);
    addM(g, new T.CylinderGeometry(0.0175, 0.0182, 0.142, 12), sh.grip, 0, 0.0, 0);
    addM(g, new T.CylinderGeometry(0.0205, 0.0170, 0.024, 12), sh.brass, 0, -0.078, 0);
    // Leather neck lashing right beneath the axe eye
    addM(g, new T.CylinderGeometry(0.0168, 0.0162, 0.048, 12), sh.grip, 0, 0.262, 0);
    addM(g, new T.CylinderGeometry(0.0174, 0.0174, 0.008, 12), sh.brass, 0, 0.286, 0);
    // Forged steel socket + chamfered hammer poll back (+Z)
    addM(g, new T.BoxGeometry(0.042, 0.072, 0.056), sh.ironCollar, 0, 0.330, 0);
    addM(g, new T.BoxGeometry(0.034, 0.046, 0.038), tm.main, 0, 0.332, 0.042);
    addM(g, new T.SphereGeometry(0.0052, 8, 6), sh.brass,  0.022, 0.330, 0);
    addM(g, new T.SphereGeometry(0.0052, 8, 6), sh.brass, -0.022, 0.330, 0);
    // Bearded Scottish Highland axe cheek (-Z forward) with swept lower beard
    addM(g, new T.BoxGeometry(0.022, 0.088, 0.072), tm.main, 0, 0.324, -0.056, 0.08, 0, 0);
    addM(g, new T.BoxGeometry(0.015, 0.138, 0.054), tm.main, 0, 0.304, -0.106, 0.05, 0, 0);
    // Sweeping curved gleaming cutting bevel along -Z
    addM(g, new T.BoxGeometry(0.0065, 0.150, 0.022), tm.edge, 0, 0.302, -0.138, 0.04, 0, 0);
    addM(g, new T.BoxGeometry(0.0065, 0.046, 0.024), tm.edge, 0, 0.370, -0.125, -0.46, 0, 0);
    addM(g, new T.BoxGeometry(0.0065, 0.054, 0.024), tm.edge, 0, 0.228, -0.120,  0.48, 0, 0);
    if (tm.gem) addM(g, new T.OctahedronGeometry(0.009, 0), tm.gem, 0, 0.372, 0);

    g.position.set(-0.004, -0.006, 0.014);
    g.rotation.set(0.14, 0.16, -0.06);
    return g;
  }

  function buildShovel(T, tier) {
    var sh = ensureShared(T), tm = tierMats(T, tier);
    var g = new T.Group(); g.name = 'fpTool335_shovel_' + tier;
    // Turned ash wood shaft + leather grip + pommel grip
    addM(g, new T.CylinderGeometry(0.0135, 0.0155, 0.36, 12), sh.wood, 0, 0.115, 0);
    addM(g, new T.CylinderGeometry(0.0170, 0.0176, 0.140, 12), sh.grip, 0, 0.0, 0);
    addM(g, new T.CylinderGeometry(0.0195, 0.0165, 0.022, 12), sh.brass, 0, -0.078, 0);
    // Riveted tapered metal socket ferrule
    addM(g, new T.CylinderGeometry(0.0165, 0.0195, 0.076, 12), sh.ironCollar, 0, 0.306, 0);
    addM(g, new T.SphereGeometry(0.0048, 8, 6), sh.brass, 0, 0.292, -0.019);
    addM(g, new T.SphereGeometry(0.0048, 8, 6), sh.brass, 0, 0.318, -0.018);
    // Dished / scooped spade blade with top tread lips, raised center spine & side cheeks
    addM(g, new T.BoxGeometry(0.110, 0.128, 0.011), tm.main, 0, 0.396, -0.004, -0.14, 0, 0);
    // Raised center reinforcing spine
    addM(g, new T.BoxGeometry(0.018, 0.105, 0.018), tm.main, 0, 0.382, -0.002, -0.14, 0, 0);
    // Folded top foot-treads & cupped side walls
    addM(g, new T.BoxGeometry(0.114, 0.012, 0.024), sh.ironCollar, 0, 0.338, 0.002, -0.14, 0, 0);
    addM(g, new T.BoxGeometry(0.011, 0.124, 0.024), tm.main, -0.052, 0.394, -0.011, -0.14, 0, 0);
    addM(g, new T.BoxGeometry(0.011, 0.124, 0.024), tm.main,  0.052, 0.394, -0.011, -0.14, 0, 0);
    // Sharp pointed beveled digging tip
    var tip = new T.ConeGeometry(0.064, 0.082, 4);
    tip.rotateY(Math.PI / 4);
    addM(g, tip, tm.edge, 0, 0.496, -0.018, -0.14, 0, 0, 1.18, 1.0, 0.18);

    g.position.set(-0.004, -0.006, 0.014);
    g.rotation.set(0.14, 0.14, -0.05);
    return g;
  }

  var cache = {};
  function getOrBuild(T, kind, tier) {
    var key = kind + ':' + tier;
    if (cache[key]) return cache[key];
    var m = null;
    if (kind === 'pick') m = buildPickaxe(T, tier);
    else if (kind === 'sword') m = buildSword(T, tier);
    else if (kind === 'axe') m = buildAxe(T, tier);
    else if (kind === 'shovel') m = buildShovel(T, tier);
    if (m) {
      m.visible = false;
      cache[key] = m;
      U.builtCount++;
    }
    return m;
  }

  var vmSceneRef = null, gripR = null, holder = null, activeMesh = null;
  var prevHeldVis = true, hiddenHeldRef = null;

  function ensureMounted(sc) {
    if (sc === vmSceneRef && gripR && holder) return true;
    if (sc.userData && sc.userData.__fpTools335Checked) return false;
    var rig = null;
    for (var i = 0; i < sc.children.length; i++) {
      if (sc.children[i] && sc.children[i].name === 'glx_fp_viewmodel_333') {
        rig = sc.children[i];
        break;
      }
    }
    if (!rig) {
      if (!sc.userData) sc.userData = {};
      sc.userData.__fpTools335Checked = 1;
      return false;
    }
    var gR = rig.getObjectByName('vm333_gripR');
    if (!gR) return false;
    var T = T3();
    if (!T) return false;
    vmSceneRef = sc;
    gripR = gR;
    holder = new T.Group();
    holder.name = 'glx_fp_tools_335_holder';
    holder.frustumCulled = false;
    gripR.add(holder);
    U.attached = 1;
    return true;
  }

  function beforeVmRender(sc) {
    if (isOff() || !sc || !sc.isScene) return false;
    if (!ensureMounted(sc)) return false;
    U.frames++;

    var id = getSelId();
    var info = classifyTool(id);
    if (!info) {
      if (activeMesh) { activeMesh.visible = false; activeMesh = null; }
      U.activeKind = ''; U.activeTier = ''; U.activeId = 0;
      return false;
    }

    var T = T3();
    var mesh = getOrBuild(T, info.kind, info.tier);
    if (!mesh) return false;
    if (mesh.parent !== holder) holder.add(mesh);
    if (activeMesh && activeMesh !== mesh) activeMesh.visible = false;
    mesh.visible = true;
    activeMesh = mesh;
    // Coordinate pickaxe grip alignment with Animations' fp-ani-335.patch (which moves gripR to (0.002,-0.014,-0.072) & rot (-0.14,0.04,0.85))
    var aniFixed = !!(W.__fpAni335 && W.__fpAni335.on && W.__fpAni335.pickGripFixed === 'modelz');
    if (info.kind === 'pick' && !aniFixed) {
      holder.position.set(-0.004, 0.004, 0.022);
      holder.rotation.set(0.14, 0.38, -0.08);
    } else if (info.kind === 'axe') {
      /* v1.2.383: flip bearded axe 180 deg around Y so cutting edge faces forward away from player */
      holder.position.set(0.0, 0.0, 0.0);
      holder.rotation.set(0.0, Math.PI, 0.0);
    } else {
      holder.position.set(0, 0, 0);
      holder.rotation.set(0, 0, 0);
    }
    U.activeKind = info.kind;
    U.activeTier = info.tier;
    U.activeId = id;

    // Hide legacy held mesh ONLY during this vmScene render pass (restored right after)
    var h = getHeld();
    if (h && h.parent === gripR && h.visible) {
      prevHeldVis = h.visible;
      hiddenHeldRef = h;
      h.visible = false;
    }
    return true;
  }

  function afterVmRender() {
    if (hiddenHeldRef) {
      hiddenHeldRef.visible = prevHeldVis;
      hiddenHeldRef = null;
    }
  }

  function install() {
    if (isOff()) return;
    var T = T3();
    if (!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype) return;
    var proto = T.WebGLRenderer.prototype;
    if (!W.__fpTools335Hooked && proto.render && !proto.render.__fpTools335) { W.__fpTools335Hooked = 1;
      var orig = proto.render;
      var wrapped = function (sc, cam) {
        var hid = false;
        try { hid = beforeVmRender(sc); } catch (e) { ERR('before', e); }
        try {
          return orig.apply(this, arguments);
        } finally {
          if (hid) { try { afterVmRender(); } catch (e) { ERR('after', e); } }
        }
      };
      wrapped.__fpTools335 = 1;
      proto.render = wrapped;
      U.hooked = 1;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
  var n = 0;
  var iv = setInterval(function () {
    install();
    if (++n > 80 || U.hooked) clearInterval(iv);
  }, 250);
})(typeof window !== 'undefined' ? window : this);
