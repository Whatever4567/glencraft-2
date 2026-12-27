
/* GLX-FP-GEAR-336 (Modelz): Sculpted First-Person Bows, Crossbows, Hoes, Fishing Rods,
   Shears, Flint & Steel / Lighter, Baseball Bat, Coopered Buckets & Carved Sticks
   mounted cleanly inside glx-fp-viewmodel-333's right grip socket (vm333_gripR).
   - 256x256 procedural CanvasTextures + bump maps cached once at init (mat.userData.__mcSkip = 1).
   - Zero overlap with fp-tools-335 (pickaxes, swords, axes, shovels), Skulpter's fp-props
     (67/257 torches, 216 quartz lantern, 224/225/186 shields/targe), guns, or 185 Bomb.
   - Strictly additive, zero old code deleted, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noFpGear336=1 or window.__noFpGear336 = true. Telemetry: window.__fpGear336. */
(function glxFpGear336(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = /[?&]noFpGear336=(1|true|yes)?(&|#|$)/i.test(qs);
  if (offQ) W.__noFpGear336 = true;
  var isOff = function () { return offQ || !!W.__noFpGear336; };

  var U = W.__fpGear336 = {
    ver: '1.2.336-modelz',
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
    try {
      if (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) return String(NAMES[id]);
      if (W.NAMES && W.NAMES[id]) return String(W.NAMES[id]);
    } catch (_) {}
    return '';
  }
  function isGunId(id) {
    try {
      if (typeof GUN !== 'undefined' && GUN && GUN[id]) return true;
      if (W.GUN && W.GUN[id]) return true;
      if (typeof IT !== 'undefined' && IT && (id === IT.PISTOL || id === IT.MUSKET)) return true;
    } catch (_) {}
    return false;
  }

  // Strictly skip Skulpter's fp-props IDs & Bomb
  var SKIP_IDS = { 67: 1, 257: 1, 216: 1, 224: 1, 225: 1, 186: 1, 185: 1 };

  function classifyGear(id) {
    id = +id || 0;
    if (!id || SKIP_IDS[id] || isGunId(id)) return null;
    var nm = getName(id).toLowerCase();

    // Never override fp-tools-335 items (pickaxes, axes, shovels, swords/blades/claymores)
    if (nm.indexOf('pick') >= 0 || nm.indexOf('axe') >= 0 || nm.indexOf('hatchet') >= 0 ||
        nm.indexOf('shovel') >= 0 || nm.indexOf('spade') >= 0 ||
        nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('blade') >= 0 ||
        nm.indexOf('shield') >= 0 || nm.indexOf('targe') >= 0 ||
        nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0 || nm.indexOf('bomb') >= 0) {
      return null;
    }

    // 1. Hoes (all tiers: wood 46, stone 47, iron 95, gold 99, diamond 128, cobalt CHOE)
    var isHoeId = (id === 46 || id === 47 || id === 95 || id === 99 || id === 128);
    try { if (!isHoeId && typeof IT !== 'undefined' && IT && id === IT.CHOE) isHoeId = true; } catch (_) {}
    if (isHoeId || /\bhoe\b/.test(nm)) {
      var tier = 'iron';
      if (id === 46 || nm.indexOf('wood') >= 0) tier = 'wood';
      else if (id === 47 || nm.indexOf('stone') >= 0) tier = 'stone';
      else if (id === 99 || nm.indexOf('gold') >= 0) tier = 'gold';
      else if (id === 128 || nm.indexOf('diamond') >= 0) tier = 'diamond';
      else if (nm.indexOf('cobalt') >= 0) tier = 'cobalt';
      return { kind: 'hoe', tier: tier };
    }

    // 2. Shears (117)
    if (id === 117 || nm.indexOf('shear') >= 0) return { kind: 'shears', tier: 'iron' };

    // 3. Flint & Steel / Lighter (116)
    if (id === 116 || nm.indexOf('flint and steel') >= 0 || nm.indexOf('flint & steel') >= 0 || nm === 'lighter') {
      return { kind: 'flintsteel', tier: 'iron' };
    }

    // 4. Baseball Bat (42 when renamed to Baseball Bat by c119, skipped by fp-tools-335)
    if (nm.indexOf('baseball bat') >= 0 || (id === 42 && nm.indexOf('bat') >= 0)) {
      return { kind: 'bat', tier: 'ash' };
    }

    // 5. Buckets (39 empty, 48 water, 201 lava, 391 element 115)
    if (id === 39 || id === 48 || id === 201 || id === 391 || nm.indexOf('bucket') >= 0) {
      var fill = 'empty';
      if (id === 48 || nm.indexOf('water') >= 0) fill = 'water';
      else if (id === 201 || nm.indexOf('lava') >= 0) fill = 'lava';
      else if (id === 391 || nm.indexOf('115') >= 0) fill = 'e115';
      return { kind: 'bucket', tier: fill };
    }

    // 6. Crossbow & Highland Longbow
    if (nm.indexOf('crossbow') >= 0) return { kind: 'crossbow', tier: 'yew' };
    if (/\b(long|short|recurve|hunting)?bow\b/.test(nm)) return { kind: 'bow', tier: 'yew' };

    // 7. Fishing Rod
    if (nm.indexOf('fishing') >= 0 || /\bfish.*rod\b/.test(nm)) return { kind: 'fishingrod', tier: 'ash' };

    // 8. Carved Stick (11)
    if (id === 11) return { kind: 'stick', tier: 'ash' };

    return null;
  }

  /* ===================== 1. 256x256 PROCEDURAL TEXTURES & BUMP MAPS ===================== */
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

  function makeWoodPair(T, baseHex, seed) {
    var R = prng(seed);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var tone = Math.sin(x * 0.18) * 0.5 + Math.sin(x * 0.06 + 1.1) * 0.5;
        g.fillStyle = tone > 0.15 ? 'rgba(218,172,114,0.18)' : (tone < -0.2 ? 'rgba(42,22,8,0.24)' : 'rgba(110,68,32,0.10)');
        g.fillRect(x, 0, 2, H);
      }
      for (var i = 0; i < 130; i++) {
        g.fillStyle = R() < 0.5 ? 'rgba(38,20,8,0.22)' : 'rgba(224,182,126,0.16)';
        g.fillRect(R() * W, R() * H, 1 + R() * 2, 14 + R() * 34);
      }
      // Natural wood knots
      for (var k = 0; k < 5; k++) {
        g.strokeStyle = 'rgba(48,24,10,0.42)'; g.lineWidth = 1.6;
        g.beginPath(); g.ellipse(R() * W, R() * H, 4 + R() * 4, 10 + R() * 10, 0, 0, Math.PI * 2); g.stroke();
      }
    });
    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var v = 112 + Math.floor((Math.sin(x * 0.18) * 0.5 + 0.5) * 32);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, 0, 2, H);
      }
    });
    return { map: map, bump: bump };
  }

  function makeMetalPair(T, baseHex, speckHex, seed) {
    var R = prng(seed);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        g.fillStyle = 'rgba(255,255,255,' + (0.03 + R() * 0.08).toFixed(3) + ')';
        g.fillRect(0, y, W, 1);
      }
      for (var i = 0; i < 180; i++) {
        g.fillStyle = speckHex;
        g.globalAlpha = 0.14 + R() * 0.18;
        g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 7, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    });
    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 140; i++) {
        var v = 96 + Math.floor(R() * 64);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 6, 0, Math.PI * 2); g.fill();
      }
    });
    return { map: map, bump: bump };
  }

  function makeLeatherTex(T) {
    var R = prng(33640);
    return mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#4e2e18'; g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 22) {
        g.fillStyle = 'rgba(26,12,6,0.55)'; g.fillRect(0, y, W, 3);
        g.fillStyle = 'rgba(136,86,48,0.28)'; g.fillRect(0, y + 3, W, 3);
      }
      for (var i = 0; i < 420; i++) {
        var v = 50 + Math.floor(R() * 48);
        g.fillStyle = 'rgba(' + (v + 24) + ',' + v + ',' + Math.floor(v * 0.5) + ',0.32)';
        g.fillRect(R() * W, R() * H, 2, 2);
      }
    });
  }

  function makeGripTapeTex(T) {
    var R = prng(33641);
    return mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#1b1d24'; g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 18) {
        g.fillStyle = '#2d313d'; g.fillRect(0, y, W, 4);
        g.fillStyle = '#101116'; g.fillRect(0, y + 14, W, 3);
      }
      for (var i = 0; i < 500; i++) {
        var v = 42 + Math.floor(R() * 32);
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 8) + ',0.35)';
        g.fillRect(R() * W, R() * H, 2, 1);
      }
    });
  }

  var SH = null;
  function getShared(T) {
    if (SH) return SH;
    function tag(m) { if (!m.userData) m.userData = {}; m.userData.__mcSkip = 1; return m; }
    var ash = makeWoodPair(T, '#9a6b3b', 33621);
    var yew = makeWoodPair(T, '#7d4420', 33622);
    var oak = makeWoodPair(T, '#6e4a2a', 33623);
    var paleAsh = makeWoodPair(T, '#d6b078', 33624);
    var stone = makeMetalPair(T, '#7e7d78', '#52514d', 33625);
    var iron = makeMetalPair(T, '#8c949e', '#58606a', 33626);
    var darkIron = makeMetalPair(T, '#424750', '#262a30', 33627);
    var gold = makeMetalPair(T, '#e2b838', '#b88618', 33628);
    var diamond = makeMetalPair(T, '#46dce6', '#a4f8ff', 33629);
    var cobalt = makeMetalPair(T, '#4866e0', '#8ca4ff', 33630);
    var leather = makeLeatherTex(T);
    var tape = makeGripTapeTex(T);

    SH = {
      ash: tag(new T.MeshStandardMaterial({ map: ash.map, bumpMap: ash.bump, bumpScale: 0.014, roughness: 0.78, metalness: 0.04 })),
      yew: tag(new T.MeshStandardMaterial({ map: yew.map, bumpMap: yew.bump, bumpScale: 0.016, roughness: 0.68, metalness: 0.05 })),
      oak: tag(new T.MeshStandardMaterial({ map: oak.map, bumpMap: oak.bump, bumpScale: 0.016, roughness: 0.80, metalness: 0.04 })),
      paleAsh: tag(new T.MeshStandardMaterial({ map: paleAsh.map, bumpMap: paleAsh.bump, bumpScale: 0.010, roughness: 0.52, metalness: 0.04 })),
      leather: tag(new T.MeshStandardMaterial({ map: leather, roughness: 0.82, metalness: 0.05 })),
      tape: tag(new T.MeshStandardMaterial({ map: tape, roughness: 0.88, metalness: 0.04 })),
      cork: tag(new T.MeshStandardMaterial({ color: 0xc29864, roughness: 0.92, metalness: 0.02 })),
      horn: tag(new T.MeshStandardMaterial({ color: 0x2a241e, roughness: 0.42, metalness: 0.08 })),
      brass: tag(new T.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.30, metalness: 0.88 })),
      ironCollar: tag(new T.MeshStandardMaterial({ map: darkIron.map, bumpMap: darkIron.bump, bumpScale: 0.014, roughness: 0.46, metalness: 0.82 })),
      steel: tag(new T.MeshStandardMaterial({ map: iron.map, bumpMap: iron.bump, bumpScale: 0.012, roughness: 0.28, metalness: 0.90 })),
      flint: tag(new T.MeshStandardMaterial({ color: 0x2d323a, roughness: 0.34, metalness: 0.22 })),
      spark: tag(new T.MeshBasicMaterial({ color: 0xffb838 })),
      string: tag(new T.MeshStandardMaterial({ color: 0xeae4d4, roughness: 0.85, metalness: 0.0 })),
      line: tag(new T.MeshBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.78 })),
      fletchRed: tag(new T.MeshStandardMaterial({ color: 0xb82428, roughness: 0.82, side: T.DoubleSide })),
      fletchWht: tag(new T.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.82, side: T.DoubleSide })),
      bobRed: tag(new T.MeshStandardMaterial({ color: 0xd82828, roughness: 0.36, metalness: 0.08 })),
      bobWht: tag(new T.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.36, metalness: 0.06 })),
      water: tag(new T.MeshStandardMaterial({ color: 0x2688b8, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.86 })),
      lava: tag(new T.MeshStandardMaterial({ color: 0xff5a12, emissive: new T.Color(0xff4208), emissiveIntensity: 0.95, roughness: 0.55 })),
      e115: tag(new T.MeshStandardMaterial({ color: 0x48e8ff, emissive: new T.Color(0x6c42ff), emissiveIntensity: 0.95, roughness: 0.22 })),
      tiers: {
        wood: {
          main: tag(new T.MeshStandardMaterial({ map: oak.map, bumpMap: oak.bump, bumpScale: 0.015, roughness: 0.82, metalness: 0.04 })),
          edge: tag(new T.MeshStandardMaterial({ map: ash.map, roughness: 0.74, metalness: 0.06 }))
        },
        stone: {
          main: tag(new T.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bump, bumpScale: 0.022, roughness: 0.86, metalness: 0.08 })),
          edge: tag(new T.MeshStandardMaterial({ color: 0x9c9a94, roughness: 0.76, metalness: 0.10 }))
        },
        iron: {
          main: tag(new T.MeshStandardMaterial({ map: iron.map, bumpMap: iron.bump, bumpScale: 0.014, roughness: 0.34, metalness: 0.88 })),
          edge: tag(new T.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.22, metalness: 0.94 }))
        },
        gold: {
          main: tag(new T.MeshStandardMaterial({ map: gold.map, bumpMap: gold.bump, bumpScale: 0.012, roughness: 0.24, metalness: 0.94 })),
          edge: tag(new T.MeshStandardMaterial({ color: 0xffe068, roughness: 0.18, metalness: 0.96 }))
        },
        diamond: {
          main: tag(new T.MeshStandardMaterial({ map: diamond.map, bumpMap: diamond.bump, bumpScale: 0.012, roughness: 0.16, metalness: 0.45, emissive: new T.Color(0x0c424e), emissiveIntensity: 0.35 })),
          edge: tag(new T.MeshStandardMaterial({ color: 0xb6fcff, roughness: 0.12, metalness: 0.55, emissive: new T.Color(0x207c8e), emissiveIntensity: 0.45 }))
        },
        cobalt: {
          main: tag(new T.MeshStandardMaterial({ map: cobalt.map, bumpMap: cobalt.bump, bumpScale: 0.014, roughness: 0.26, metalness: 0.86, emissive: new T.Color(0x142264), emissiveIntensity: 0.32 })),
          edge: tag(new T.MeshStandardMaterial({ color: 0x9cb4ff, roughness: 0.18, metalness: 0.92 }))
        }
      }
    };
    return SH;
  }

  function addM(parent, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) {
    var T = T3();
    var m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    m.castShadow = false;
    m.receiveShadow = false;
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    parent.add(m);
    return m;
  }

  /* ===================== 2. SCULPTED FIRST-PERSON GEAR BUILDERS ===================== */

  // HOE: Contoured ash haft upright through closed fist (+Y), curved forged farming blade pointing straight forward (-Z)
  function buildHoe(T, tier) {
    var sh = getShared(T);
    var tm = sh.tiers[tier] || sh.tiers.iron;
    var g = new T.Group();
    g.name = 'fpGear336_hoe_' + tier;

    // Haft + stitched leather grip + brass pommel
    addM(g, new T.CylinderGeometry(0.0145, 0.017, 0.46, 12), sh.ash, 0, 0.14, 0);
    addM(g, new T.CylinderGeometry(0.0185, 0.0180, 0.115, 12), sh.leather, 0, 0.005, 0);
    addM(g, new T.CylinderGeometry(0.0195, 0.0165, 0.022, 12), sh.brass, 0, -0.088, 0);
    // Forged socket collar + brass rivets
    addM(g, new T.CylinderGeometry(0.020, 0.017, 0.068, 12), sh.ironCollar, 0, 0.345, 0);
    addM(g, new T.SphereGeometry(0.0046, 8, 6), sh.brass, 0.020, 0.345, 0);
    addM(g, new T.SphereGeometry(0.0046, 8, 6), sh.brass, -0.020, 0.345, 0);
    // Curved neck tang projecting forward (-Z)
    addM(g, new T.BoxGeometry(0.026, 0.030, 0.105), tm.main, 0, 0.355, -0.056, 0.14, 0, 0);
    // Wide beveled farming blade angled down & forward (-Z)
    addM(g, new T.BoxGeometry(0.068, 0.115, 0.014), tm.main, 0, 0.305, -0.118, -0.34, 0, 0);
    // Gleaming sharpened bottom hoe edge
    addM(g, new T.BoxGeometry(0.072, 0.022, 0.008), tm.edge, 0, 0.246, -0.138, -0.34, 0, 0);

    g.position.set(-0.004, -0.008, 0.012);
    g.rotation.set(0.14, 0.06, -0.04);
    return g;
  }

  // HIGHLAND LONGBOW: Laminated yew recurve arch held upright in fist, taut string, nocked feathered arrow pointing forward (-Z)
  function buildBow(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_bow_yew';

    // Leather grip centered right in the closed fist
    addM(g, new T.CylinderGeometry(0.019, 0.019, 0.11, 12), sh.leather, 0, 0.0, 0);
    addM(g, new T.TorusGeometry(0.0195, 0.004, 6, 12), sh.brass, 0, 0.055, 0, Math.PI / 2, 0, 0);
    addM(g, new T.TorusGeometry(0.0195, 0.004, 6, 12), sh.brass, 0, -0.055, 0, Math.PI / 2, 0, 0);

    // Sculpted upper & lower recurve yew limbs (curving gracefully back toward +Z)
    var segs = [
      [0.11, 0.016, 0.18, 0.016, 0.014],
      [0.21, 0.055, 0.42, 0.014, 0.011],
      [0.30, 0.118, 0.62, 0.011, 0.008]
    ];
    for (var s = 0; s < segs.length; s++) {
      var sg = segs[s];
      addM(g, new T.CylinderGeometry(sg[4], sg[3], 0.125, 10), sh.yew, 0,  sg[0], sg[1],  sg[2], 0, 0);
      addM(g, new T.CylinderGeometry(sg[3], sg[4], 0.125, 10), sh.yew, 0, -sg[0], sg[1], -sg[2], 0, 0);
    }
    // Tapered dark horn nock tips
    addM(g, new T.ConeGeometry(0.0085, 0.045, 8), sh.horn, 0,  0.355, 0.165,  0.95, 0, 0);
    addM(g, new T.ConeGeometry(0.0085, 0.045, 8), sh.horn, 0, -0.355, 0.165, Math.PI - 0.95, 0, 0);
    // Taut linen bowstring connecting nocks
    addM(g, new T.CylinderGeometry(0.0022, 0.0022, 0.69, 6), sh.string, 0, 0, 0.162);

    // Nocked feathered arrow pointing straight forward (-Z) across the bow rest!
    addM(g, new T.CylinderGeometry(0.0048, 0.0048, 0.50, 8), sh.ash, -0.022, 0.022, -0.055, Math.PI / 2, 0, 0);
    // Steel broadhead tip pointing straight -Z
    var tip = new T.ConeGeometry(0.014, 0.052, 4);
    tip.rotateY(Math.PI / 4);
    addM(g, tip, sh.steel, -0.022, 0.022, -0.320, -Math.PI / 2, 0, 0, 1.15, 1.0, 0.35);
    // 3 feathered fletching vanes at the nock (+Z)
    addM(g, new T.BoxGeometry(0.002, 0.024, 0.068), sh.fletchRed, -0.022, 0.036, 0.135);
    addM(g, new T.BoxGeometry(0.022, 0.002, 0.068), sh.fletchWht, -0.034, 0.020, 0.135, 0, 0, 0.45);
    addM(g, new T.BoxGeometry(0.022, 0.002, 0.068), sh.fletchWht, -0.010, 0.020, 0.135, 0, 0, -0.45);

    g.position.set(-0.010, 0.015, -0.015);
    g.rotation.set(0.04, 0.08, -0.06);
    return g;
  }

  // CROSSBOW: Oak tiller stock, forged steel prod limbs, taut string, brass trigger & loaded steel bolt (-Z)
  function buildCrossbow(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_crossbow_yew';

    // Carved oak tiller stock pointing forward (-Z)
    addM(g, new T.BoxGeometry(0.038, 0.046, 0.38), sh.oak, 0, 0.032, -0.10);
    addM(g, new T.CylinderGeometry(0.016, 0.018, 0.11, 10), sh.leather, 0, -0.02, 0.02, 0.28, 0, 0);
    // Brass trigger & rail groove
    addM(g, new T.BoxGeometry(0.012, 0.038, 0.016), sh.brass, 0, -0.005, -0.025, -0.3, 0, 0);
    addM(g, new T.BoxGeometry(0.016, 0.008, 0.34), sh.ironCollar, 0, 0.056, -0.10);
    // Forged steel prod limbs sweeping left & right
    addM(g, new T.BoxGeometry(0.19, 0.016, 0.026), sh.steel, -0.10, 0.042, -0.25, 0,  0.34, 0);
    addM(g, new T.BoxGeometry(0.19, 0.016, 0.026), sh.steel,  0.10, 0.042, -0.25, 0, -0.34, 0);
    // Front foot stirrup
    addM(g, new T.TorusGeometry(0.034, 0.005, 6, 12), sh.ironCollar, 0, 0.036, -0.31, Math.PI / 2, 0, 0);
    // Taut drawn bowstring
    addM(g, new T.CylinderGeometry(0.0022, 0.0022, 0.24, 6), sh.string, -0.095, 0.055, -0.125, Math.PI / 2, 0, -0.62);
    addM(g, new T.CylinderGeometry(0.0022, 0.0022, 0.24, 6), sh.string,  0.095, 0.055, -0.125, Math.PI / 2, 0,  0.62);
    // Loaded steel-tipped bolt pointing straight -Z
    addM(g, new T.CylinderGeometry(0.0046, 0.0046, 0.32, 8), sh.ash, 0, 0.064, -0.18, Math.PI / 2, 0, 0);
    addM(g, new T.ConeGeometry(0.011, 0.044, 4), sh.steel, 0, 0.064, -0.355, -Math.PI / 2, 0, 0);

    g.position.set(-0.008, 0.008, 0.01);
    g.rotation.set(0.06, 0.05, 0);
    return g;
  }

  // FISHING ROD: Tapered ash rod, cork handle, brass reel & eyelets, hanging line + red/white bobber
  function buildFishingRod(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_fishingrod_ash';

    // Cork grip in fist + brass butt cap + brass crank reel
    addM(g, new T.CylinderGeometry(0.017, 0.018, 0.13, 12), sh.cork, 0, 0.01, 0);
    addM(g, new T.CylinderGeometry(0.019, 0.017, 0.022, 12), sh.brass, 0, -0.065, 0);
    addM(g, new T.CylinderGeometry(0.022, 0.022, 0.032, 12), sh.brass, 0, 0.09, -0.032, 0, 0, Math.PI / 2);
    addM(g, new T.CylinderGeometry(0.005, 0.005, 0.038, 8), sh.ironCollar, 0.024, 0.09, -0.032, 0, 0, Math.PI / 2);
    // Tapered rod shaft angling up & forward (-Z)
    addM(g, new T.CylinderGeometry(0.0055, 0.0135, 0.54, 10), sh.ash, 0, 0.30, -0.14, -0.48, 0, 0);
    // 4 brass line eyelets along the shaft
    for (var i = 1; i <= 4; i++) {
      var t = i / 4;
      addM(g, new T.TorusGeometry(0.0075 - t * 0.002, 0.0018, 6, 10), sh.brass, 0, 0.10 + t * 0.44, -0.03 - t * 0.24);
    }
    // Hanging fishing line + classic red/white bobber + tiny steel hook
    addM(g, new T.CylinderGeometry(0.0016, 0.0016, 0.22, 6), sh.line, 0, 0.43, -0.27);
    addM(g, new T.SphereGeometry(0.020, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), sh.bobRed, 0, 0.32, -0.27);
    addM(g, new T.SphereGeometry(0.020, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), sh.bobWht, 0, 0.32, -0.27);
    addM(g, new T.TorusGeometry(0.009, 0.0018, 6, 10, Math.PI * 1.3), sh.steel, 0, 0.285, -0.27, 0, 0, Math.PI);

    g.position.set(-0.004, -0.005, 0.01);
    g.rotation.set(0.18, 0.04, -0.04);
    return g;
  }

  // SHEARS: Twin forged iron blades, central brass pivot bolt & looped handles
  function buildShears(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_shears_iron';

    // Looped iron finger handles gripped in fist
    addM(g, new T.TorusGeometry(0.032, 0.0075, 8, 14), sh.ironCollar, -0.028, 0.015, 0.01, 0, Math.PI / 2, 0);
    addM(g, new T.TorusGeometry(0.032, 0.0075, 8, 14), sh.ironCollar,  0.028, 0.015, 0.01, 0, Math.PI / 2, 0);
    // Shanks converging to central brass pivot rivet
    addM(g, new T.BoxGeometry(0.014, 0.016, 0.085), sh.ironCollar, -0.016, 0.022, -0.055, 0, -0.24, 0);
    addM(g, new T.BoxGeometry(0.014, 0.016, 0.085), sh.ironCollar,  0.016, 0.022, -0.055, 0,  0.24, 0);
    addM(g, new T.CylinderGeometry(0.011, 0.011, 0.024, 10), sh.brass, 0, 0.024, -0.095);
    // Twin gleaming beveled scissor blades pointing straight forward (-Z)
    addM(g, new T.BoxGeometry(0.016, 0.008, 0.145), sh.steel, -0.018, 0.028, -0.165, 0,  0.16, 0);
    addM(g, new T.BoxGeometry(0.016, 0.008, 0.145), sh.steel,  0.018, 0.020, -0.165, 0, -0.16, 0);

    g.position.set(-0.004, 0.004, 0.015);
    g.rotation.set(0.10, 0.06, -0.04);
    return g;
  }

  // FLINT & STEEL / LIGHTER: Forged C-shaped iron striker + knapped flint shard + warm spark glint
  function buildFlintSteel(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_flintsteel_iron';

    // Forged C-shaped iron fire-striker gripped cleanly in fist
    addM(g, new T.TorusGeometry(0.046, 0.010, 8, 16, Math.PI * 1.45), sh.ironCollar, 0, 0.042, -0.03, 0, Math.PI / 2, -0.4);
    addM(g, new T.BoxGeometry(0.016, 0.020, 0.092), sh.steel, 0, 0.002, -0.035);
    // Knapped dark-slate flint shard angled beside the striking edge
    var fl = new T.DodecahedronGeometry(0.036, 0);
    addM(g, fl, sh.flint, -0.028, 0.046, -0.088, 0.4, 0.6, 0.2, 0.85, 1.15, 1.25);
    // Subtle warm amber spark glint at contact point
    addM(g, new T.OctahedronGeometry(0.012, 0), sh.spark, -0.010, 0.036, -0.082);

    g.position.set(-0.004, 0.005, 0.012);
    g.rotation.set(0.12, 0.08, -0.04);
    return g;
  }

  // BASEBALL BAT: Turned ash wood barrel, flared knob pommel, black ribbed athletic tape, Highland stripe
  function buildBat(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_bat_ash';

    // Flared knob pommel + black ribbed tape handle
    addM(g, new T.CylinderGeometry(0.022, 0.025, 0.018, 12), sh.paleAsh, 0, -0.092, 0);
    addM(g, new T.CylinderGeometry(0.016, 0.015, 0.17, 12), sh.tape, 0, 0.002, 0);
    // Smooth tapered ash barrel
    addM(g, new T.CylinderGeometry(0.029, 0.0165, 0.24, 14), sh.paleAsh, 0, 0.205, 0);
    addM(g, new T.CylinderGeometry(0.031, 0.029, 0.14, 14), sh.paleAsh, 0, 0.395, 0);
    addM(g, new T.SphereGeometry(0.031, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), sh.paleAsh, 0, 0.465, 0);
    // Highland crimson & brass crest bands
    addM(g, new T.CylinderGeometry(0.0265, 0.0255, 0.022, 14), sh.bobRed, 0, 0.295, 0);
    addM(g, new T.CylinderGeometry(0.0270, 0.0268, 0.008, 14), sh.brass, 0, 0.310, 0);

    g.position.set(-0.004, -0.006, 0.014);
    g.rotation.set(0.16, 0.08, -0.06);
    return g;
  }

  // COOPERED BUCKET: Oak staves, dual iron hoops, arched forged bail handle + sculpted liquid contents
  function buildBucket(T, fill) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_bucket_' + fill;

    // Arched iron bail handle passing through fist
    addM(g, new T.TorusGeometry(0.075, 0.0065, 8, 16, Math.PI), sh.ironCollar, 0, -0.068, -0.02, 0, Math.PI / 2, 0);
    // Coopered oak bucket body hanging below handle
    addM(g, new T.CylinderGeometry(0.082, 0.064, 0.145, 14, 1, true), sh.oak, 0, -0.142, -0.02);
    addM(g, new T.CylinderGeometry(0.064, 0.064, 0.014, 14), sh.oak, 0, -0.210, -0.02);
    // Dual hammered iron barrel hoops
    addM(g, new T.TorusGeometry(0.079, 0.0055, 6, 16), sh.ironCollar, 0, -0.092, -0.02, Math.PI / 2, 0, 0);
    addM(g, new T.TorusGeometry(0.069, 0.0055, 6, 16), sh.ironCollar, 0, -0.184, -0.02, Math.PI / 2, 0, 0);

    if (fill === 'water') {
      addM(g, new T.CylinderGeometry(0.076, 0.074, 0.018, 14), sh.water, 0, -0.088, -0.02);
    } else if (fill === 'lava') {
      addM(g, new T.CylinderGeometry(0.076, 0.074, 0.020, 14), sh.lava, 0, -0.086, -0.02);
    } else if (fill === 'e115') {
      addM(g, new T.CylinderGeometry(0.076, 0.074, 0.020, 14), sh.e115, 0, -0.086, -0.02);
    }

    g.position.set(-0.006, 0.024, -0.012);
    g.rotation.set(-0.08, 0.08, 0.04);
    return g;
  }

  // CARVED STICK: Highland ash/hazel crafting stick
  function buildStick(T) {
    var sh = getShared(T);
    var g = new T.Group();
    g.name = 'fpGear336_stick_ash';
    addM(g, new T.CylinderGeometry(0.0125, 0.0145, 0.42, 10), sh.ash, 0, 0.11, 0);
    addM(g, new T.ConeGeometry(0.0125, 0.026, 10), sh.paleAsh, 0, 0.333, 0);
    addM(g, new T.ConeGeometry(0.0145, 0.022, 10), sh.paleAsh, 0, -0.111, 0, Math.PI, 0, 0);
    g.position.set(-0.004, -0.006, 0.012);
    g.rotation.set(0.14, 0.06, -0.04);
    return g;
  }

  var cache = {};
  function getOrBuild(T, kind, tier) {
    var key = kind + ':' + tier;
    if (cache[key]) return cache[key];
    var m = null;
    if (kind === 'hoe') m = buildHoe(T, tier);
    else if (kind === 'bow') m = buildBow(T);
    else if (kind === 'crossbow') m = buildCrossbow(T);
    else if (kind === 'fishingrod') m = buildFishingRod(T);
    else if (kind === 'shears') m = buildShears(T);
    else if (kind === 'flintsteel') m = buildFlintSteel(T);
    else if (kind === 'bat') m = buildBat(T);
    else if (kind === 'bucket') m = buildBucket(T, tier);
    else if (kind === 'stick') m = buildStick(T);
    if (m) {
      m.visible = false;
      cache[key] = m;
      U.builtCount++;
    }
    return m;
  }

  /* ===================== 3. VIEWMODEL MOUNT & RENDER PASS HOOK ===================== */
  var vmSceneRef = null, gripR = null, holder = null, activeMesh = null;
  var prevHeldVis = true, hiddenHeldRef = null;

  function ensureMounted(sc) {
    if (sc === vmSceneRef && gripR && holder) return true;
    if (sc.userData && sc.userData.__fpGear336Checked) return false;
    var rig = null;
    for (var i = 0; i < sc.children.length; i++) {
      if (sc.children[i] && sc.children[i].name === 'glx_fp_viewmodel_333') {
        rig = sc.children[i];
        break;
      }
    }
    if (!rig) {
      if (!sc.userData) sc.userData = {};
      sc.userData.__fpGear336Checked = 1;
      return false;
    }
    var gR = rig.getObjectByName('vm333_gripR');
    if (!gR) return false;
    var T = T3();
    if (!T) return false;
    vmSceneRef = sc;
    gripR = gR;
    holder = new T.Group();
    holder.name = 'glx_fp_gear_336_holder';
    holder.frustumCulled = false;
    gripR.add(holder);
    U.attached = 1;
    return true;
  }

  function beforeVmRender(sc) {
    if (isOff() || !sc) return false;
    if (!ensureMounted(sc)) return false;

    U.frames++;
    var id = getSelId();
    var info = classifyGear(id);

    if (!info) {
      if (activeMesh) { activeMesh.visible = false; activeMesh = null; }
      U.activeKind = '';
      U.activeTier = '';
      U.activeId = 0;
      return false;
    }

    var T = T3();
    if (!T) return false;
    var m = getOrBuild(T, info.kind, info.tier);
    if (!m) return false;

    if (m.parent !== holder) holder.add(m);
    if (activeMesh !== m) {
      if (activeMesh) activeMesh.visible = false;
      activeMesh = m;
      m.visible = true;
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
    if (!W.__fpGear336Hooked && proto.render && !proto.render.__fpGear336) { W.__fpGear336Hooked = 1;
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
      wrapped.__fpGear336 = 1;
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
