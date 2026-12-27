
/* GLX-ENEMIES-336 (Modelz): Upgraded 3D Enemy Models — Skeletons, Black Skeletons & Clansmen
   - Crisp 256x256 procedural CanvasTextures + bump maps cached once at init (mat.userData.__mcSkip = 1):
     cracked-ivory bone, charred dark-obsidian bone with glowing ember veins, battered rusted iron,
     forged black steel, weathered oak, stitched leather, and 3 authentic Scottish clan tartans
     (Royal Crimson, Highland Forest Green, Loch Navy).
   - Sculpted 3D armour, helms, pauldrons, shields (buckler / studded war shield / Scottish targe),
     tartan shoulder plaids & sporrans, and tattered war cloaks mounted cleanly onto existing mob
     body parts (both classic humanoid rigs and HD SkinnedMesh bones) so all walk, swing, and
     hit-flinch animations move every piece naturally.
   - Strictly additive, zero old code deleted, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noEnemies336=1 or window.__noEnemies336 = true. Telemetry: window.__enemies336. */
(function glxEnemies336(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = /[?&]noEnemies336=(1|true|yes)?(&|#|$)/i.test(qs);
  if (offQ) W.__noEnemies336 = true;
  var isOff = function () { return offQ || !!W.__noEnemies336; };

  var U = W.__enemies336 = {
    ver: '1.2.336-modelz',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    hdPostHooked: 0,
    upgraded: { skeleton: 0, blackskel: 0, clansman: 0 },
    totalUpgraded: 0,
    classicUpgraded: 0,
    hdUpgraded: 0,
    err: null
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  };

  function T3() { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; }
  function getMobs() {
    try { return typeof mobs !== 'undefined' && Array.isArray(mobs) ? mobs : (Array.isArray(W.mobs) ? W.mobs : null); }
    catch (_) { return null; }
  }

  var TARGET_KINDS = { skeleton: 1, blackskel: 1, clansman: 1 };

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

  function makeBoneIvory(T) {
    var R = prng(33601);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#ddd6c2';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 420; i++) {
        var v = 185 + Math.floor(R() * 48);
        g.fillStyle = 'rgba(' + v + ',' + (v - 8) + ',' + (v - 24) + ',0.28)';
        g.fillRect(R() * W, R() * H, 2 + R() * 10, 1 + R() * 4);
      }
      // Subtle weathered marrow staining & hairline fractures
      for (var j = 0; j < 28; j++) {
        var x = R() * W, y = R() * H;
        g.strokeStyle = 'rgba(72,62,48,0.48)';
        g.lineWidth = 0.8 + R() * 1.1;
        g.beginPath(); g.moveTo(x, y);
        for (var k = 0; k < 4; k++) { x += (R() - 0.5) * 28; y += (R() - 0.5) * 28; g.lineTo(x, y); }
        g.stroke();
      }
    });
    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 300; i++) {
        var v = 110 + Math.floor(R() * 45);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(R() * W, R() * H, 3 + R() * 8, 2 + R() * 4);
      }
      for (var j = 0; j < 24; j++) {
        var x = R() * W, y = R() * H;
        g.strokeStyle = '#282828'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x, y);
        for (var k = 0; k < 4; k++) { x += (R() - 0.5) * 26; y += (R() - 0.5) * 26; g.lineTo(x, y); }
        g.stroke();
      }
    });
    return { map: map, bump: bump };
  }

  function makeObsidianBone(T) {
    var R = prng(33602);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#1e1d24';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 520; i++) {
        var v = 18 + Math.floor(R() * 34);
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 8) + ',0.45)';
        g.fillRect(R() * W, R() * H, 2 + R() * 9, 2 + R() * 6);
      }
      // Subtle glowing ember veins along charred fissures
      for (var j = 0; j < 18; j++) {
        var x = R() * W, y = R() * H;
        g.strokeStyle = 'rgba(230,78,24,0.72)';
        g.lineWidth = 1.1 + R() * 0.9;
        g.beginPath(); g.moveTo(x, y);
        for (var k = 0; k < 4; k++) { x += (R() - 0.5) * 34; y += (R() - 0.5) * 34; g.lineTo(x, y); }
        g.stroke();
      }
    });
    var emis = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, W, H);
      var R2 = prng(33602);
      for (var i = 0; i < 520; i++) { R2(); R2(); R2(); R2(); R2(); }
      for (var j = 0; j < 18; j++) {
        var x = R2() * W, y = R2() * H;
        g.strokeStyle = '#ff5418';
        g.lineWidth = 1.2 + R2() * 0.9;
        g.beginPath(); g.moveTo(x, y);
        for (var k = 0; k < 4; k++) { x += (R2() - 0.5) * 34; y += (R2() - 0.5) * 34; g.lineTo(x, y); }
        g.stroke();
      }
    });
    return { map: map, emis: emis };
  }

  function makeRustedIron(T) {
    var R = prng(33603);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#62666d';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 360; i++) {
        var v = 72 + Math.floor(R() * 64);
        g.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 7) + ',0.32)';
        g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 8, 0, Math.PI * 2); g.fill();
      }
      // Oxidized rust patches & battle scratches
      for (var r = 0; r < 65; r++) {
        g.fillStyle = 'rgba(138,72,36,' + (0.14 + R() * 0.24).toFixed(2) + ')';
        g.beginPath(); g.arc(R() * W, R() * H, 3 + R() * 13, 0, Math.PI * 2); g.fill();
      }
      for (var s = 0; s < 40; s++) {
        var sx = R() * W, sy = R() * H;
        g.strokeStyle = 'rgba(195,202,212,0.34)'; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (R() - 0.5) * 36, sy + (R() - 0.5) * 14); g.stroke();
      }
    });
    var bump = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 240; i++) {
        var v = 90 + Math.floor(R() * 75);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 7, 0, Math.PI * 2); g.fill();
      }
    });
    return { map: map, bump: bump };
  }

  function makeBlackSteel(T) {
    var R = prng(33604);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#25262e';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 2) {
        var v = 28 + Math.floor(R() * 24);
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 8) + ',0.35)';
        g.fillRect(0, y, W, 2);
      }
      for (var i = 0; i < 160; i++) {
        var b = 52 + Math.floor(R() * 44);
        g.fillStyle = 'rgba(' + b + ',' + b + ',' + (b + 12) + ',0.25)';
        g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 7, 0, Math.PI * 2); g.fill();
      }
      // Subtle forged edge bevel gleam
      g.strokeStyle = 'rgba(150,156,174,0.28)'; g.lineWidth = 4;
      g.strokeRect(4, 4, W - 8, H - 8);
    });
    return { map: map };
  }

  function makeLeather(T) {
    var R = prng(33605);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#5a361d';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 700; i++) {
        var v = 55 + Math.floor(R() * 55);
        g.fillStyle = 'rgba(' + (v + 24) + ',' + v + ',' + Math.floor(v * 0.52) + ',0.32)';
        g.fillRect(R() * W, R() * H, 2 + R() * 4, 2 + R() * 4);
      }
      // Edge saddle stitching
      g.strokeStyle = '#c8a670'; g.lineWidth = 2; g.setLineDash([7, 5]);
      g.strokeRect(10, 10, W - 20, H - 20);
      g.setLineDash([]);
    });
    return { map: map };
  }

  function makeOak(T) {
    var R = prng(33606);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#6c4828';
      g.fillRect(0, 0, W, H);
      for (var x = 0; x < W; x += 2) {
        var s = Math.sin(x * 0.16) * 0.5 + Math.sin(x * 0.05) * 0.5;
        g.fillStyle = s > 0.1 ? 'rgba(148,104,58,0.22)' : 'rgba(38,20,8,0.24)';
        g.fillRect(x, 0, 2, H);
      }
      // Plank seams
      g.fillStyle = 'rgba(28,14,6,0.55)';
      for (var p = 64; p < W; p += 64) g.fillRect(p, 0, 3, H);
      for (var i = 0; i < 180; i++) {
        g.fillStyle = 'rgba(42,22,10,0.2)';
        g.fillRect(R() * W, R() * H, 1 + R() * 2, 10 + R() * 28);
      }
    });
    return { map: map };
  }

  function makeTartan(T, palette) {
    // Authentic Scottish woven sett with twill diagonal grain
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = palette.base;
      g.fillRect(0, 0, W, H);
      var bands = [
        [0, 36, palette.dark, 0.78],
        [44, 18, palette.mid, 0.68],
        [108, 36, palette.dark, 0.78],
        [152, 18, palette.mid, 0.68],
        [216, 24, palette.dark, 0.72]
      ];
      for (var i = 0; i < bands.length; i++) {
        var b = bands[i];
        g.globalAlpha = b[3];
        g.fillStyle = b[2];
        g.fillRect(b[0], 0, b[1], H);
        g.fillRect(0, b[0], W, b[1]);
      }
      // Crisp overcheck accent stripes
      g.globalAlpha = 0.92;
      g.fillStyle = palette.accent1;
      for (var a = 16; a < W; a += 108) {
        g.fillRect(a, 0, 4, H);
        g.fillRect(0, a, W, 4);
      }
      g.globalAlpha = 0.85;
      g.fillStyle = palette.accent2;
      for (var c = 76; c < W; c += 108) {
        g.fillRect(c, 0, 3, H);
        g.fillRect(0, c, W, 3);
      }
      // Subtle diagonal wool twill weave
      g.globalAlpha = 0.14;
      g.strokeStyle = '#000000';
      g.lineWidth = 1;
      for (var d = -H; d < W + H; d += 4) {
        g.beginPath(); g.moveTo(d, 0); g.lineTo(d + H, H); g.stroke();
      }
      g.globalAlpha = 1;
    }, 1, 1);
    return map;
  }

  function makeWarCloak(T) {
    var R = prng(33607);
    var map = mkTex(T, 256, 256, function (g, W, H) {
      g.fillStyle = '#241418';
      g.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 3) {
        g.fillStyle = (y % 6 === 0) ? 'rgba(64,18,22,0.34)' : 'rgba(14,10,14,0.32)';
        g.fillRect(0, y, W, 2);
      }
      // Crimson woven border & weathered soot streaks
      g.fillStyle = 'rgba(140,24,28,0.68)';
      g.fillRect(0, H - 34, W, 16);
      g.fillStyle = 'rgba(202,158,64,0.52)';
      g.fillRect(0, H - 38, W, 3);
      g.fillRect(0, H - 16, W, 3);
      for (var i = 0; i < 240; i++) {
        g.fillStyle = 'rgba(10,8,10,0.32)';
        g.fillRect(R() * W, R() * H, 2 + R() * 6, 8 + R() * 24);
      }
    });
    return map;
  }

  var ASSETS = null;
  function getAssets(T) {
    if (ASSETS) return ASSETS;
    var bone = makeBoneIvory(T);
    var obs = makeObsidianBone(T);
    var rust = makeRustedIron(T);
    var bsteel = makeBlackSteel(T);
    var leath = makeLeather(T);
    var oak = makeOak(T);
    var cloakTex = makeWarCloak(T);

    var tartans = [
      // 0: Royal Crimson Highland Clan
      makeTartan(T, { base: '#9e1c24', dark: '#142a1e', mid: '#1b2b48', accent1: '#e6c24a', accent2: '#ece8dc' }),
      // 1: Highland Forest Green Clan
      makeTartan(T, { base: '#1e4d2b', dark: '#121e36', mid: '#2c3d22', accent1: '#b83828', accent2: '#d8be6a' }),
      // 2: Loch Navy Clan
      makeTartan(T, { base: '#1c355c', dark: '#152028', mid: '#244d46', accent1: '#d8dce2', accent2: '#b6262e' })
    ];

    function tag(m) {
      if (!m.userData) m.userData = {};
      m.userData.__mcSkip = 1;
      m.userData.shared = true;
      return m;
    }

    var mats = {
      boneIvory: tag(new T.MeshStandardMaterial({ map: bone.map, bumpMap: bone.bump, bumpScale: 0.015, roughness: 0.72, metalness: 0.04 })),
      obsidianBone: tag(new T.MeshStandardMaterial({ map: obs.map, emissiveMap: obs.emis, emissive: new T.Color(0xff4a14), emissiveIntensity: 0.65, roughness: 0.42, metalness: 0.25 })),
      rustedIron: tag(new T.MeshStandardMaterial({ map: rust.map, bumpMap: rust.bump, bumpScale: 0.018, roughness: 0.52, metalness: 0.72 })),
      darkIron: tag(new T.MeshStandardMaterial({ map: rust.map, color: 0x454950, roughness: 0.48, metalness: 0.78 })),
      blackSteel: tag(new T.MeshStandardMaterial({ map: bsteel.map, roughness: 0.34, metalness: 0.86 })),
      emberGlow: tag(new T.MeshBasicMaterial({ color: 0xff5a1a })),
      crimsonTrim: tag(new T.MeshStandardMaterial({ color: 0x8e1a20, roughness: 0.65, metalness: 0.1 })),
      warCloak: tag(new T.MeshStandardMaterial({ map: cloakTex, roughness: 0.84, metalness: 0.04, side: T.DoubleSide })),
      leather: tag(new T.MeshStandardMaterial({ map: leath.map, roughness: 0.76, metalness: 0.06 })),
      darkLeather: tag(new T.MeshStandardMaterial({ map: leath.map, color: 0x3b2414, roughness: 0.8, metalness: 0.05 })),
      oak: tag(new T.MeshStandardMaterial({ map: oak.map, roughness: 0.78, metalness: 0.05 })),
      brass: tag(new T.MeshStandardMaterial({ color: 0xcfa23e, roughness: 0.32, metalness: 0.85 })),
      steelBright: tag(new T.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.28, metalness: 0.88 })),
      pomRed: tag(new T.MeshStandardMaterial({ color: 0xb82228, roughness: 0.85, metalness: 0.02 })),
      tartan: tartans.map(function (tx) {
        return tag(new T.MeshStandardMaterial({ map: tx, roughness: 0.84, metalness: 0.03, side: T.DoubleSide }));
      })
    };

    // Shared geometries (allocated once!)
    var geos = {
      // Helm domes & rims
      skullCap: new T.SphereGeometry(0.285, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      browBand: new T.CylinderGeometry(0.292, 0.296, 0.065, 14, 1, true),
      nasalBar: new T.BoxGeometry(0.042, 0.19, 0.038),
      cheekGuard: new T.BoxGeometry(0.032, 0.14, 0.15),
      hornBase: new T.ConeGeometry(0.048, 0.24, 7),
      helmCrest: new T.BoxGeometry(0.045, 0.11, 0.44),
      eyeSlit: new T.BoxGeometry(0.09, 0.032, 0.02),
      // Tam bonnet
      tamCrown: new T.CylinderGeometry(0.30, 0.23, 0.11, 16),
      tamRim: new T.TorusGeometry(0.24, 0.032, 6, 16),
      tamPom: new T.SphereGeometry(0.055, 8, 6),
      // Torso armour & belts
      cuirassFront: new T.BoxGeometry(0.54, 0.52, 0.065),
      cuirassBack: new T.BoxGeometry(0.52, 0.48, 0.055),
      cuirassRidge: new T.BoxGeometry(0.06, 0.46, 0.045),
      shoulderStrap: new T.BoxGeometry(0.11, 0.055, 0.28),
      fauldPlate: new T.BoxGeometry(0.50, 0.12, 0.27),
      beltBox: new T.BoxGeometry(0.56, 0.095, 0.30),
      buckle: new T.BoxGeometry(0.11, 0.09, 0.04),
      // Sporran
      sporranPouch: new T.BoxGeometry(0.18, 0.20, 0.075),
      sporranFlap: new T.BoxGeometry(0.19, 0.07, 0.085),
      sporranTassel: new T.CylinderGeometry(0.016, 0.022, 0.11, 6),
      // Cloak & Tartan plaid
      sashFront: new T.BoxGeometry(0.14, 0.72, 0.038),
      broochRing: new T.TorusGeometry(0.052, 0.014, 6, 12),
      broochPin: new T.CylinderGeometry(0.008, 0.008, 0.12, 6),
      capeTop: new T.BoxGeometry(0.56, 0.36, 0.032),
      capeMid: new T.BoxGeometry(0.62, 0.40, 0.028),
      capeTail: new T.BoxGeometry(0.16, 0.28, 0.024),
      // Pauldrons & bracers
      pauldronDome: new T.SphereGeometry(0.145, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      pauldronTrim: new T.CylinderGeometry(0.145, 0.162, 0.055, 10),
      spike: new T.ConeGeometry(0.028, 0.11, 6),
      bracer: new T.CylinderGeometry(0.112, 0.104, 0.20, 10),
      bracerBand: new T.TorusGeometry(0.112, 0.014, 6, 12),
      // Shields
      bucklerDisk: new T.CylinderGeometry(0.29, 0.29, 0.038, 16),
      bucklerRim: new T.TorusGeometry(0.29, 0.024, 6, 16),
      shieldBoss: new T.SphereGeometry(0.078, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      targeDisk: new T.CylinderGeometry(0.34, 0.34, 0.042, 18),
      targeRim: new T.TorusGeometry(0.34, 0.022, 6, 18),
      targeInnerRing: new T.TorusGeometry(0.18, 0.012, 6, 16),
      targeSpike: new T.ConeGeometry(0.036, 0.11, 8),
      warShieldBody: new T.BoxGeometry(0.46, 0.62, 0.048),
      warShieldTip: new T.ConeGeometry(0.24, 0.24, 4),
      warShieldStripe: new T.BoxGeometry(0.11, 0.56, 0.056),
      stud: new T.SphereGeometry(0.018, 6, 5)
    };

    ASSETS = { mats: mats, geos: geos, bone: bone, obs: obs, tartans: tartans };
    return ASSETS;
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
    m.userData.__en336 = 1;
    m.userData.__mcSkip = 1;
    parent.add(m);
    return m;
  }

  /* ===================== 2. SCULPTED 3D ARMOUR & GEAR BUILDERS ===================== */
  function buildSkeletonHelm(T, A) {
    var g = new T.Group(); g.name = 'en336_skel_helm'; g.userData.__en336 = 1;
    addM(g, A.geos.skullCap, A.mats.rustedIron, 0, 0.09, 0);
    addM(g, A.geos.browBand, A.mats.darkIron, 0, 0.09, 0);
    addM(g, A.geos.nasalBar, A.mats.rustedIron, 0, 0.01, 0.285);
    addM(g, A.geos.cheekGuard, A.mats.rustedIron, -0.265, -0.02, 0.04, 0, 0, 0.14);
    addM(g, A.geos.cheekGuard, A.mats.rustedIron,  0.265, -0.02, 0.04, 0, 0, -0.14);
    for (var i = 0; i < 6; i++) {
      var ang = (i / 6) * Math.PI * 2;
      addM(g, A.geos.stud, A.mats.brass, Math.sin(ang) * 0.295, 0.09, Math.cos(ang) * 0.295);
    }
    return g;
  }

  function buildSkeletonTorso(T, A) {
    var g = new T.Group(); g.name = 'en336_skel_torso'; g.userData.__en336 = 1;
    addM(g, A.geos.cuirassFront, A.mats.rustedIron, 0, 0.06, 0.115);
    addM(g, A.geos.cuirassBack, A.mats.darkIron, 0, 0.06, -0.115);
    addM(g, A.geos.cuirassRidge, A.mats.darkIron, 0, 0.06, 0.145);
    addM(g, A.geos.shoulderStrap, A.mats.leather, -0.19, 0.34, 0);
    addM(g, A.geos.shoulderStrap, A.mats.leather,  0.19, 0.34, 0);
    addM(g, A.geos.beltBox, A.mats.leather, 0, -0.27, 0);
    addM(g, A.geos.buckle, A.mats.brass, 0, -0.27, 0.155);
    return g;
  }

  function buildSkeletonPauldron(T, A, side) {
    var g = new T.Group(); g.name = 'en336_skel_pauldron'; g.userData.__en336 = 1;
    addM(g, A.geos.pauldronDome, A.mats.rustedIron, side * 0.02, 0.02, 0, 0, 0, -side * 0.28);
    addM(g, A.geos.pauldronTrim, A.mats.darkIron, side * 0.03, -0.04, 0, 0, 0, -side * 0.28);
    return g;
  }

  function buildBuckler(T, A) {
    var g = new T.Group(); g.name = 'en336_buckler'; g.userData.__en336 = 1;
    addM(g, A.geos.bucklerDisk, A.mats.oak, 0, 0, 0, 0, 0, Math.PI / 2);
    addM(g, A.geos.bucklerRim, A.mats.rustedIron, 0, 0, 0, 0, Math.PI / 2, 0);
    addM(g, A.geos.shieldBoss, A.mats.darkIron, -0.022, 0, 0, 0, 0, Math.PI / 2);
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2;
      addM(g, A.geos.stud, A.mats.steelBright, -0.024, Math.sin(a) * 0.23, Math.cos(a) * 0.23);
    }
    return g;
  }

  function buildBlackSkelHelm(T, A) {
    var g = new T.Group(); g.name = 'en336_bskel_helm'; g.userData.__en336 = 1;
    addM(g, A.geos.skullCap, A.mats.blackSteel, 0, 0.09, 0, 0, 0, 0, 1.06);
    addM(g, A.geos.browBand, A.mats.blackSteel, 0, 0.08, 0, 0, 0, 0, 1.06);
    addM(g, A.geos.helmCrest, A.mats.crimsonTrim, 0, 0.34, -0.02);
    addM(g, A.geos.nasalBar, A.mats.blackSteel, 0, 0.0, 0.305);
    // Glowing ember eye-slits
    addM(g, A.geos.eyeSlit, A.mats.emberGlow, -0.105, 0.04, 0.275);
    addM(g, A.geos.eyeSlit, A.mats.emberGlow,  0.105, 0.04, 0.275);
    // Twin curved forged horns
    addM(g, A.geos.hornBase, A.mats.blackSteel, -0.29, 0.24, 0.04, 0.22, 0, 0.72);
    addM(g, A.geos.hornBase, A.mats.blackSteel,  0.29, 0.24, 0.04, 0.22, 0, -0.72);
    return g;
  }

  function buildBlackSkelTorso(T, A) {
    var g = new T.Group(); g.name = 'en336_bskel_torso'; g.userData.__en336 = 1;
    addM(g, A.geos.cuirassFront, A.mats.blackSteel, 0, 0.07, 0.125, 0, 0, 0, 1.05, 1.06, 1.15);
    addM(g, A.geos.cuirassBack, A.mats.blackSteel, 0, 0.07, -0.125, 0, 0, 0, 1.05, 1.06, 1.1);
    addM(g, A.geos.cuirassRidge, A.mats.crimsonTrim, 0, 0.08, 0.165);
    addM(g, A.geos.fauldPlate, A.mats.blackSteel, 0, -0.21, 0);
    addM(g, A.geos.beltBox, A.mats.darkLeather, 0, -0.27, 0, 0, 0, 0, 1.04);
    addM(g, A.geos.buckle, A.mats.crimsonTrim, 0, -0.27, 0.165);
    // Collar spikes
    addM(g, A.geos.spike, A.mats.steelBright, -0.22, 0.38, 0.02, 0, 0, 0.35);
    addM(g, A.geos.spike, A.mats.steelBright,  0.22, 0.38, 0.02, 0, 0, -0.35);
    // Tattered charcoal-crimson war cloak draped down the back
    addM(g, A.geos.capeTop, A.mats.warCloak, 0, 0.14, -0.19, 0.12, 0, 0);
    addM(g, A.geos.capeMid, A.mats.warCloak, 0, -0.20, -0.25, 0.18, 0, 0);
    addM(g, A.geos.capeTail, A.mats.warCloak, -0.20, -0.49, -0.31, 0.22, 0, 0.06);
    addM(g, A.geos.capeTail, A.mats.warCloak,  0.00, -0.53, -0.32, 0.20, 0, 0);
    addM(g, A.geos.capeTail, A.mats.warCloak,  0.20, -0.47, -0.31, 0.22, 0, -0.06);
    // Iron cloak clasps
    addM(g, A.geos.stud, A.mats.brass, -0.21, 0.31, -0.14, 0, 0, 0, 1.7);
    addM(g, A.geos.stud, A.mats.brass,  0.21, 0.31, -0.14, 0, 0, 0, 1.7);
    return g;
  }

  function buildBlackSkelPauldron(T, A, side) {
    var g = new T.Group(); g.name = 'en336_bskel_pauldron'; g.userData.__en336 = 1;
    addM(g, A.geos.pauldronDome, A.mats.blackSteel, side * 0.02, 0.03, 0, 0, 0, -side * 0.28, 1.12);
    addM(g, A.geos.pauldronTrim, A.mats.crimsonTrim, side * 0.035, -0.05, 0, 0, 0, -side * 0.28, 1.1);
    addM(g, A.geos.spike, A.mats.steelBright, side * 0.11, 0.13, 0, 0, 0, -side * 0.65);
    return g;
  }

  function buildWarShield(T, A) {
    var g = new T.Group(); g.name = 'en336_war_shield'; g.userData.__en336 = 1;
    addM(g, A.geos.warShieldBody, A.mats.blackSteel, 0, 0.04, 0, 0, Math.PI / 2, 0);
    addM(g, A.geos.warShieldTip, A.mats.blackSteel, 0, -0.37, 0, Math.PI, Math.PI / 4, 0, 0.24, 1.0, 1.32);
    addM(g, A.geos.warShieldStripe, A.mats.crimsonTrim, -0.008, 0.04, 0, 0, Math.PI / 2, 0);
    addM(g, A.geos.shieldBoss, A.mats.steelBright, -0.028, 0.05, 0, 0, 0, Math.PI / 2, 1.1);
    var pts = [[-0.16, 0.24], [0.16, 0.24], [-0.16, -0.18], [0.16, -0.18]];
    for (var i = 0; i < pts.length; i++) {
      addM(g, A.geos.stud, A.mats.steelBright, -0.028, pts[i][1], pts[i][0], 0, 0, 0, 1.25);
    }
    return g;
  }

  function buildClansmanHeadwear(T, A, clanIdx) {
    var g = new T.Group(); g.name = 'en336_clan_head'; g.userData.__en336 = 1;
    if (clanIdx === 2) {
      // Highland iron half-helm with brass brow rim
      addM(g, A.geos.skullCap, A.mats.darkIron, 0, 0.11, 0, 0, 0, 0, 1.03);
      addM(g, A.geos.browBand, A.mats.brass, 0, 0.10, 0, 0, 0, 0, 1.03, 0.65, 1.03);
    } else {
      // Traditional Scottish tartan tam o' shanter bonnet
      var tMat = A.mats.tartan[clanIdx % A.mats.tartan.length];
      addM(g, A.geos.tamCrown, tMat, 0.02, 0.27, 0.0, 0.04, 0, -0.18);
      addM(g, A.geos.tamRim, A.mats.darkLeather, 0, 0.22, 0, Math.PI / 2, 0, 0);
      addM(g, A.geos.tamPom, A.mats.pomRed, 0.05, 0.35, 0.0);
    }
    return g;
  }

  function buildClansmanTorso(T, A, clanIdx) {
    var g = new T.Group(); g.name = 'en336_clan_torso'; g.userData.__en336 = 1;
    var tMat = A.mats.tartan[clanIdx % A.mats.tartan.length];
    // Sculpted 3D draped tartan shoulder plaid across chest & flowing back drape
    addM(g, A.geos.sashFront, tMat, 0, 0.06, 0.165, 0, 0, -0.58);
    addM(g, A.geos.broochRing, A.mats.brass, -0.20, 0.26, 0.18);
    addM(g, A.geos.broochPin, A.mats.steelBright, -0.20, 0.26, 0.185, 0, 0, 0.9);
    // Draped tartan shoulder cloak on back
    addM(g, A.geos.capeTop, tMat, -0.02, 0.14, -0.175, 0.11, 0, 0.05);
    addM(g, A.geos.capeMid, tMat, -0.03, -0.19, -0.225, 0.15, 0, 0.04);
    // Leather belt + brass buckle + sculpted leather sporran with 3 hanging tassels
    addM(g, A.geos.beltBox, A.mats.leather, 0, -0.26, 0, 0, 0, 0, 1.04);
    addM(g, A.geos.buckle, A.mats.brass, 0, -0.26, 0.162);
    addM(g, A.geos.sporranPouch, A.mats.darkLeather, 0, -0.43, 0.165);
    addM(g, A.geos.sporranFlap, A.mats.leather, 0, -0.34, 0.172);
    addM(g, A.geos.stud, A.mats.brass, 0, -0.34, 0.215, 0, 0, 0, 1.2);
    addM(g, A.geos.sporranTassel, A.mats.brass, -0.05, -0.47, 0.205);
    addM(g, A.geos.sporranTassel, A.mats.brass,  0.00, -0.48, 0.208);
    addM(g, A.geos.sporranTassel, A.mats.brass,  0.05, -0.47, 0.205);
    return g;
  }

  function buildBracer(T, A) {
    var g = new T.Group(); g.name = 'en336_bracer'; g.userData.__en336 = 1;
    addM(g, A.geos.bracer, A.mats.leather, 0, 0, 0);
    addM(g, A.geos.bracerBand, A.mats.darkIron, 0, 0.075, 0, Math.PI / 2, 0, 0);
    addM(g, A.geos.bracerBand, A.mats.brass, 0, -0.075, 0, Math.PI / 2, 0, 0);
    return g;
  }

  function buildTarge(T, A) {
    var g = new T.Group(); g.name = 'en336_targe'; g.userData.__en336 = 1;
    addM(g, A.geos.targeDisk, A.mats.oak, 0, 0, 0, 0, 0, Math.PI / 2);
    addM(g, A.geos.targeRim, A.mats.darkLeather, 0, 0, 0, 0, Math.PI / 2, 0);
    addM(g, A.geos.targeInnerRing, A.mats.brass, -0.022, 0, 0, 0, Math.PI / 2, 0);
    addM(g, A.geos.shieldBoss, A.mats.brass, -0.024, 0, 0, 0, 0, Math.PI / 2);
    addM(g, A.geos.targeSpike, A.mats.steelBright, -0.075, 0, 0, 0, 0, Math.PI / 2);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      addM(g, A.geos.stud, A.mats.brass, -0.024, Math.sin(a) * 0.275, Math.cos(a) * 0.275);
    }
    return g;
  }

  /* ===================== 3. BASE TEXTURE UPGRADE (ONE-TIME PER MOB) ===================== */
  function upgradeBaseTextures(mob, A, clanIdx, root) {
    if (!root || (root.userData && root.userData.__en336Tex)) return;
    if (!root.userData) root.userData = {};
    root.userData.__en336Tex = 1;

    var kind = mob.kind;
    var tartanTex = A.tartans[clanIdx % A.tartans.length];
    root.traverse(function (o) {
      if (!o || !o.isMesh || !o.material) return;
      if (o.userData && o.userData.__en336) return;
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      for (var i = 0; i < mats.length; i++) {
        var m = mats[i];
        if (!m || (m.userData && (m.userData.__en336 || m.userData.shared))) continue;
        if (!m.userData) m.userData = {};
        if (kind === 'skeleton') {
          if (!m.map || (m.name && /skel|bone/i.test(m.name))) {
            m.map = A.bone.map;
            if ('bumpMap' in m) { m.bumpMap = A.bone.bump; m.bumpScale = 0.015; }
            m.userData.__mcSkip = 1;
            m.needsUpdate = true;
          }
        } else if (kind === 'blackskel') {
          m.map = A.obs.map;
          if (m.color) m.color.setHex(0xffffff);
          if ('emissive' in m && m.emissive) {
            m.emissive.setHex(0xff4a14);
            m.emissiveMap = A.obs.emis;
            m.emissiveIntensity = 0.55;
          }
          m.userData.__mcSkip = 1;
          m.needsUpdate = true;
        } else if (kind === 'clansman') {
          var mn = (m.name || '') + ' ' + (o.name || '');
          if (/pant|kilt|tartan|cloth|shirt|coat/i.test(mn)) {
            m.map = tartanTex;
            m.userData.__mcSkip = 1;
            m.needsUpdate = true;
          }
        }
      }
    });
  }

  /* ===================== 4. ATTACH TO CLASSIC OR HD RIG ===================== */
  var clanCounter = 0;

  function findBones(hdRoot) {
    var bones = [];
    hdRoot.traverse(function (o) { if (o && o.isBone) bones.push(o); });
    function pick(res) {
      for (var r = 0; r < res.length; r++) {
        for (var i = 0; i < bones.length; i++) {
          if (res[r].test(bones[i].name || '')) return bones[i];
        }
      }
      return null;
    }
    return {
      head: pick([/^head$/i, /head/i, /neck/i]),
      chest: pick([/chest|spine2|spine_02|upperbody|torso/i, /spine1|spine_01|spine/i]),
      armL: pick([/left.*(forearm|lowerarm|arm)/i, /(forearm|lowerarm|arm).*l($|[^a-z])/i, /l_?(forearm|arm)/i]),
      armR: pick([/right.*(forearm|lowerarm|arm)/i, /(forearm|lowerarm|arm).*r($|[^a-z])/i, /r_?(forearm|arm)/i]),
      shL: pick([/left.*(upperarm|shoulder|arm)/i, /(upperarm|shoulder|arm).*l($|[^a-z])/i]),
      shR: pick([/right.*(upperarm|shoulder|arm)/i, /(upperarm|shoulder|arm).*r($|[^a-z])/i])
    };
  }

  function attachClassic(T, mob, A, clanIdx) {
    var g = mob.g;
    if (!g) return;
    var kind = mob.kind;
    var parts = [];

    if (kind === 'skeleton') {
      if (mob.head) {
        var h = buildSkeletonHelm(T, A);
        mob.head.add(h); parts.push(h);
      }
      var torso = buildSkeletonTorso(T, A);
      torso.position.set(0, 1.125, 0);
      g.add(torso); parts.push(torso);
      if (mob.arms && mob.arms[0]) {
        var pL = buildSkeletonPauldron(T, A, -1); pL.position.set(0, -0.04, 0); mob.arms[0].add(pL); parts.push(pL);
        var sh = buildBuckler(T, A); sh.position.set(-0.11, -0.42, 0.08); sh.rotation.set(0, -0.35, 0); mob.arms[0].add(sh); parts.push(sh);
      }
      if (mob.arms && mob.arms[1]) {
        var pR = buildSkeletonPauldron(T, A, 1); pR.position.set(0, -0.04, 0); mob.arms[1].add(pR); parts.push(pR);
      }
    } else if (kind === 'blackskel') {
      if (mob.head) {
        var bh = buildBlackSkelHelm(T, A);
        mob.head.add(bh); parts.push(bh);
      }
      var bt = buildBlackSkelTorso(T, A);
      bt.position.set(0, 1.125, 0);
      g.add(bt); parts.push(bt);
      if (mob.arms && mob.arms[0]) {
        var bpL = buildBlackSkelPauldron(T, A, -1); bpL.position.set(0, -0.04, 0); mob.arms[0].add(bpL); parts.push(bpL);
        var ws = buildWarShield(T, A); ws.position.set(-0.13, -0.42, 0.10); ws.rotation.set(0, -0.38, 0); mob.arms[0].add(ws); parts.push(ws);
      }
      if (mob.arms && mob.arms[1]) {
        var bpR = buildBlackSkelPauldron(T, A, 1); bpR.position.set(0, -0.04, 0); mob.arms[1].add(bpR); parts.push(bpR);
      }
    } else if (kind === 'clansman') {
      if (W.__noClansmen350) {
        if (mob.head) {
          var ch = buildClansmanHeadwear(T, A, clanIdx);
          mob.head.add(ch); parts.push(ch);
        }
        var ct = buildClansmanTorso(T, A, clanIdx);
        ct.position.set(0, 1.15, 0);
        g.add(ct); parts.push(ct);
        if (mob.arms && mob.arms[0]) {
          var bL = buildBracer(T, A); bL.position.set(0, -0.43, 0); mob.arms[0].add(bL); parts.push(bL);
          var tg = buildTarge(T, A); tg.position.set(-0.14, -0.42, 0.08); tg.rotation.set(0, -0.32, 0); mob.arms[0].add(tg); parts.push(tg);
        }
        if (mob.arms && mob.arms[1]) {
          var bR = buildBracer(T, A); bR.position.set(0, -0.43, 0); mob.arms[1].add(bR); parts.push(bR);
        }
      }
    }

    upgradeBaseTextures(mob, A, clanIdx, g);
    g.userData.__en336ClassicParts = parts;
    U.classicUpgraded++;
  }

  function attachHd(T, mob, A, clanIdx) {
    var H = mob.__hd;
    if (!H || !H.m) return;
    if (H.m.userData && H.m.userData.__en336HdDone) return;
    if (!H.m.userData) H.m.userData = {};
    H.m.userData.__en336HdDone = 1;

    // Compute inverse scale so our 1.0-unit world armour matches the HD rig's internal bone space
    var sc = (H.hd && H.hd.scale && H.hd.scale.y > 0.001) ? (1 / H.hd.scale.y) : 1;
    // Clamp reasonable bone scale
    if (sc > 250) sc = 100;
    if (sc < 0.05) sc = 1;

    var bones = findBones(H.m);
    var kind = mob.kind;

    function mount(bone, obj, ox, oy, oz, rx, ry, rz, extraScale) {
      if (!bone || !obj) return;
      var s = sc * (extraScale || 1);
      obj.scale.set(s, s, s);
      obj.position.set((ox || 0) * sc, (oy || 0) * sc, (oz || 0) * sc);
      if (rx || ry || rz) obj.rotation.set(rx || 0, ry || 0, rz || 0);
      bone.add(obj);
    }

    if (kind === 'skeleton') {
      mount(bones.head, buildSkeletonHelm(T, A), 0, 0.06, 0, 0, 0, 0, 0.86);
      mount(bones.chest, buildSkeletonTorso(T, A), 0, 0.04, 0, 0, 0, 0, 0.88);
      mount(bones.shL, buildSkeletonPauldron(T, A, -1), 0, 0.02, 0, 0, 0, 0, 0.88);
      mount(bones.shR, buildSkeletonPauldron(T, A, 1), 0, 0.02, 0, 0, 0, 0, 0.88);
      mount(bones.armL, buildBuckler(T, A), -0.09, 0.06, 0.06, 0, -0.35, 0, 0.92);
    } else if (kind === 'blackskel') {
      mount(bones.head, buildBlackSkelHelm(T, A), 0, 0.06, 0, 0, 0, 0, 0.88);
      mount(bones.chest, buildBlackSkelTorso(T, A), 0, 0.04, 0, 0, 0, 0, 0.90);
      mount(bones.shL, buildBlackSkelPauldron(T, A, -1), 0, 0.02, 0, 0, 0, 0, 0.90);
      mount(bones.shR, buildBlackSkelPauldron(T, A, 1), 0, 0.02, 0, 0, 0, 0, 0.90);
      mount(bones.armL, buildWarShield(T, A), -0.10, 0.06, 0.08, 0, -0.38, 0, 0.94);
    } else if (kind === 'clansman') {
      if (W.__noClansmen350) {
        mount(bones.head, buildClansmanHeadwear(T, A, clanIdx), 0, 0.08, 0, 0, 0, 0, 0.86);
        mount(bones.chest, buildClansmanTorso(T, A, clanIdx), 0, 0.02, 0, 0, 0, 0, 0.90);
        mount(bones.armL, buildTarge(T, A), -0.11, 0.05, 0.07, 0, -0.32, 0, 0.92);
        mount(bones.armR, buildBracer(T, A), 0, 0.06, 0, 0, 0, 0, 0.86);
      }
    }

    upgradeBaseTextures(mob, A, clanIdx, H.m);
    U.hdUpgraded++;
  }

  function processMob(T, mob, A) {
    if (!mob || !mob.g || !TARGET_KINDS[mob.kind]) return;
    var ud = mob.g.userData || (mob.g.userData = {});
    var isHd = !!(mob.__hd && mob.__hd.m && mob.__hd.on !== false);
    var mode = isHd ? 'hd' : 'classic';
    if (ud.__en336Mode === mode) return;

    if (ud.__en336Clan === undefined) {
      ud.__en336Clan = (mob.kind === 'clansman') ? (clanCounter++ % 3) : 0;
    }
    var clanIdx = ud.__en336Clan;

    if (!ud.__en336Counted) {
      ud.__en336Counted = 1;
      U.upgraded[mob.kind] = (U.upgraded[mob.kind] || 0) + 1;
      U.totalUpgraded++;
    }

    if (isHd) {
      // Hide classic gear if it was previously attached before HD swapped in
      if (ud.__en336ClassicParts) {
        for (var i = 0; i < ud.__en336ClassicParts.length; i++) ud.__en336ClassicParts[i].visible = false;
      }
      attachHd(T, mob, A, clanIdx);
    } else {
      if (ud.__en336ClassicParts) {
        for (var j = 0; j < ud.__en336ClassicParts.length; j++) ud.__en336ClassicParts[j].visible = true;
      } else {
        attachClassic(T, mob, A, clanIdx);
      }
    }
    ud.__en336Mode = mode;
  }

  /* ===================== 5. LIGHTWEIGHT HOOKS (ZERO PER-FRAME ALLOCATIONS) ===================== */
  var scanAcc = 0;

  function scanMobs(dt) {
    if (isOff()) return;
    scanAcc += (dt > 0 && dt < 0.5) ? dt : 0.016;
    if (scanAcc < 0.35) return;
    scanAcc = 0;
    var T = T3();
    var list = getMobs();
    if (!T || !list) return;
    var A = getAssets(T);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m && TARGET_KINDS[m.kind]) processMob(T, m, A);
    }
  }

  function install() {
    if (isOff()) return;
    var T = T3();
    if (!T) return;

    // Hook updateMobs once
    if (!U.hooked && typeof W.updateMobs === 'function') {
      var origUM = W.updateMobs;
      W.updateMobs = function (dt) {
        var r = origUM.apply(this, arguments);
        try { scanMobs(dt); } catch (e) { ERR('scan', e); }
        return r;
      };
      U.hooked = 1;
    }

    // Also register HD post-hook on window.__c135 if present
    if (!U.hdPostHooked && W.__c135 && Array.isArray(W.__c135.post)) {
      W.__c135.post.push(function (mob) {
        try {
          if (isOff() || !mob || !TARGET_KINDS[mob.kind]) return;
          var TT = T3();
          if (TT) processMob(TT, mob, getAssets(TT));
        } catch (e) { ERR('hdPost', e); }
      });
      U.hdPostHooked = 1;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
  var tries = 0;
  var iv = setInterval(function () {
    install();
    if (++tries > 80 || (U.hooked && U.hdPostHooked)) clearInterval(iv);
  }, 250);
})(typeof window !== 'undefined' ? window : this);
