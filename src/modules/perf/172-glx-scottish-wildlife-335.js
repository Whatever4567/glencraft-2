
/* GLX-SKULPTER-WILDLIFE-335 (Skulpter): 15 sculpted Stone Age Scottish beasts,
   home-territory birds, and cave bats with habitat zones and staggered low-lag spawning.
   Purely additive: zero existing code changed or removed.
   Off-switch: ?noWildlife335=1, window.__noWildlife335 = 1, or localStorage.noWildlife335 === '1'.
   Shared hooks: optionally consults window.__mobs335 when present (safe standalone fallback).
   Animation rig API: window.__scottishWildlife335 exposes active rigs, named parts, and builders. */
(function skulpterWildlife335(WIN) {
  'use strict';

  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('noWildlife335') === '1'); } catch (_) { return false; }
  }
  function isOff() {
    if (!!WIN.__noWildlife335 || /[?&]noWildlife335=(1|true)/i.test(qs) || lsOff()) return true;
    /* v1.2.341: enabled by default when Skulpter's crisp sparse 4K UHD wildlife (glx-wildlife-4k-338) is active; raw 335 remains opt-in only when ?noWildlife4K=1 */
    var no4k = !!WIN.__noWildlife4K || /[?&]noWildlife4K=(1|true)/i.test(qs) || (function(){ try { return !!(WIN.localStorage && WIN.localStorage.getItem('noWildlife4K') === '1'); } catch (_) { return false; } })();
    if (!no4k) return false;
    var optIn = !!WIN.__wildlife335 || /[?&]wildlife335=(1|true)/i.test(qs);
    return !optIn;
  }
  if (isOff()) return;

  /* ---------- Species & Habitat Registry (15 creatures) ---------- */
  var SPECIES = [
    // Snowy peaks & high ridges
    { kind: 'woolly_mammoth',   label: 'Woolly Mammoth',    zone: 'peaks',       cap: 2, flying: false, cave: false, speed: 1.15, scale: 1.0 },
    { kind: 'woolly_rhino',     label: 'Woolly Rhino',      zone: 'peaks',       cap: 2, flying: false, cave: false, speed: 1.35, scale: 1.0 },
    { kind: 'golden_eagle',     label: 'Golden Eagle',      zone: 'peaks',       cap: 2, flying: true,  cave: false, speed: 4.8,  scale: 1.0 },
    // Forests & woodland
    { kind: 'brown_bear',       label: 'Highland Brown Bear', zone: 'forest',    cap: 1, flying: false, cave: false, speed: 1.45, scale: 1.0 },
    { kind: 'wild_boar',        label: 'Wild Boar',         zone: 'forest',      cap: 2, flying: false, cave: false, speed: 1.75, scale: 1.0 },
    { kind: 'eurasian_lynx',    label: 'Eurasian Lynx',     zone: 'forest',      cap: 1, flying: false, cave: false, speed: 2.1,  scale: 1.0 },
    { kind: 'scottish_wildcat', label: 'Scottish Wildcat',  zone: 'forest',      cap: 1, flying: false, cave: false, speed: 2.0,  scale: 1.0 },
    { kind: 'red_deer',         label: 'Red Deer',          zone: 'forest',      cap: 2, flying: false, cave: false, speed: 2.25, scale: 1.0 },
    // Open glens & meadows
    { kind: 'aurochs',          label: 'Aurochs',           zone: 'glen',        cap: 2, flying: false, cave: false, speed: 1.4,  scale: 1.0 },
    { kind: 'giant_irish_elk',  label: 'Giant Irish Elk',   zone: 'glen',        cap: 2, flying: false, cave: false, speed: 2.0,  scale: 1.0 },
    // Home-territory birds
    { kind: 'pigeon',           label: 'Pigeon',            zone: 'skel_castle', cap: 3, flying: true,  cave: false, speed: 3.1,  scale: 1.0, bird: true },
    { kind: 'robin',            label: 'Robin',             zone: 'clansman',    cap: 3, flying: true,  cave: false, speed: 2.7,  scale: 1.0, bird: true },
    { kind: 'crow',             label: 'Crow',              zone: 'black_castle',cap: 3, flying: true,  cave: false, speed: 3.6,  scale: 1.0, bird: true },
    { kind: 'seagull',          label: 'Seagull',           zone: 'beach',       cap: 3, flying: true,  cave: false, speed: 4.1,  scale: 1.0, bird: true },
    // Caves (low light / underground cavities)
    { kind: 'cave_bat',         label: 'Cave Bat',          zone: 'cave',        cap: 3, flying: true,  cave: true,  speed: 3.2,  scale: 1.0 }
  ];

  var SPECIES_BY_KIND = Object.create(null);
  for (var si = 0; si < SPECIES.length; si++) SPECIES_BY_KIND[SPECIES[si].kind] = SPECIES[si];

  var _wPhone = (typeof QUALITY !== 'undefined' && QUALITY === 'phone') || (typeof touchMode !== 'undefined' && touchMode);
  var CAPS = _wPhone ? {
    total: 4,
    cave: 1,
    peaks: 2,
    forest: 2,
    glen: 2,
    skel_castle: 1,
    clansman: 1,
    black_castle: 1,
    beach: 1
  } : {
    total: 10,
    cave: 2,
    peaks: 3,
    forest: 3,
    glen: 3,
    skel_castle: 2,
    clansman: 2,
    black_castle: 2,
    beach: 2
  };

  var SURFACE_INTERVAL_MS = _wPhone ? 5000 : 2500;
  var CAVE_BAT_INTERVAL_MS = 6000;
  var DESPAWN_DIST = _wPhone ? 44 : 60;
  var CAVE_DESPAWN_DIST = 30;

  /* ---------- Lightweight Vertex-Coloured Geometry Helpers (v2 Sculpted) ---------- */
  var sharedMat = null;
  var geoCache = Object.create(null);

  function getMat(T3) {
    if (!sharedMat) {
      sharedMat = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.FrontSide });
    }
    return sharedMat;
  }

  function hexRgb(hex) {
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  }

  function paintGeo(T3, g, hex, topBoost) {
    var pos = g.attributes.position;
    var norm = g.attributes.normal;
    var cnt = pos.count;
    var col = new Float32Array(cnt * 3);
    var rgb = hexRgb(hex);
    var tb = topBoost != null ? topBoost : 0.10;
    for (var i = 0; i < cnt; i++) {
      var ny = norm ? norm.getY(i) : 0;
      var k = ny > 0.45 ? (1 + tb) : ny < -0.45 ? 0.76 : 0.94;
      col[i * 3]     = Math.min(1, rgb[0] * k);
      col[i * 3 + 1] = Math.min(1, rgb[1] * k);
      col[i * 3 + 2] = Math.min(1, rgb[2] * k);
    }
    g.setAttribute('color', new T3.BufferAttribute(col, 3));
    return g;
  }

  function shadedBox(T3, w, h, d, hex, topBoost) {
    var key = 'b_' + w + '_' + h + '_' + d + '_' + hex + '_' + (topBoost || 0);
    if (geoCache[key]) return geoCache[key];
    geoCache[key] = paintGeo(T3, new T3.BoxGeometry(w, h, d), hex, topBoost);
    return geoCache[key];
  }

  function shadedCyl(T3, rt, rb, h, seg, hex, topBoost) {
    var s = seg || 8;
    var key = 'c_' + rt + '_' + rb + '_' + h + '_' + s + '_' + hex + '_' + (topBoost || 0);
    if (geoCache[key]) return geoCache[key];
    geoCache[key] = paintGeo(T3, new T3.CylinderGeometry(rt, rb, h, s), hex, topBoost);
    return geoCache[key];
  }

  function shadedSph(T3, r, ws, hs, hex, topBoost) {
    var w = ws || 8, h = hs || 6;
    var key = 's_' + r + '_' + w + '_' + h + '_' + hex + '_' + (topBoost || 0);
    if (geoCache[key]) return geoCache[key];
    geoCache[key] = paintGeo(T3, new T3.SphereGeometry(r, w, h), hex, topBoost);
    return geoCache[key];
  }

  function shadedCone(T3, r, h, seg, hex, topBoost) {
    var s = seg || 7;
    var key = 'k_' + r + '_' + h + '_' + s + '_' + hex + '_' + (topBoost || 0);
    if (geoCache[key]) return geoCache[key];
    geoCache[key] = paintGeo(T3, new T3.ConeGeometry(r, h, s), hex, topBoost);
    return geoCache[key];
  }

  function place(m, parent, x, y, z, rx, ry, rz, sx, sy, sz, name) {
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    if (sx != null && (sx !== 1 || sy !== 1 || sz !== 1)) m.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    if (name) m.name = name;
    parent.add(m);
    return m;
  }

  function addBox(T3, parent, w, h, d, hex, x, y, z, rx, ry, rz, name) {
    return place(new T3.Mesh(shadedBox(T3, w, h, d, hex), getMat(T3)), parent, x, y, z, rx, ry, rz, 1, 1, 1, name);
  }

  function addCyl(T3, parent, rt, rb, h, seg, hex, x, y, z, rx, ry, rz, name) {
    return place(new T3.Mesh(shadedCyl(T3, rt, rb, h, seg, hex), getMat(T3)), parent, x, y, z, rx, ry, rz, 1, 1, 1, name);
  }

  function addSph(T3, parent, r, hex, x, y, z, sx, sy, sz, name) {
    return place(new T3.Mesh(shadedSph(T3, r, 9, 7, hex), getMat(T3)), parent, x, y, z, 0, 0, 0, sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz, name);
  }

  function addCone(T3, parent, r, h, seg, hex, x, y, z, rx, ry, rz, name) {
    return place(new T3.Mesh(shadedCone(T3, r, h, seg, hex), getMat(T3)), parent, x, y, z, rx, ry, rz, 1, 1, 1, name);
  }

  function makePart(T3, parent, name, x, y, z) {
    var grp = new T3.Group();
    grp.name = name;
    grp.position.set(x || 0, y || 0, z || 0);
    parent.add(grp);
    return grp;
  }

  /* ---------- 15 Sculpted Creature Builders (v2 Organic Shapes) ---------- */
  // Every builder returns { group, parts, kind, zone, flying, cave }
  // Named parts follow consistent pivots (body, head, legFL, legFR, legBL, legBR, wingL, wingR, tail, etc.)

  function buildWoollyMammoth(T3) {
    var g = new T3.Group(); g.name = 'wildlife_woolly_mammoth';
    var coat = 0x5c3c24, darkCoat = 0x3e2515, belly = 0x4b311d, ivory = 0xefe7d3, eye = 0x161210, nail = 0x2c221b;
    var body = makePart(T3, g, 'body', 0, 1.45, 0);
    // Rounded massive barrel torso + high sloped Ice-Age shoulder hump + shaggy skirt
    addSph(T3, body, 0.92, coat, 0, 0.14, 0.04, 0.80, 0.72, 1.12);
    addSph(T3, body, 0.68, darkCoat, 0, 0.62, -0.34, 0.86, 0.56, 0.82);
    addBox(T3, body, 1.34, 0.34, 1.66, belly, 0, -0.44, 0.04); // shaggy lower fringe
    addSph(T3, body, 0.62, coat, 0, 0.02, 0.68, 0.84, 0.72, 0.66); // sloped hindquarters

    var head = makePart(T3, body, 'head', 0, 0.38, -1.04);
    addSph(T3, head, 0.50, coat, 0, 0.08, -0.22, 0.90, 0.94, 0.88);
    addSph(T3, head, 0.38, darkCoat, 0, 0.52, -0.18, 0.90, 0.68, 0.80); // iconic domed woolly crown
    addSph(T3, head, 0.06, eye, -0.38, 0.10, -0.46);
    addSph(T3, head, 0.06, eye,  0.38, 0.10, -0.46);
    addSph(T3, head, 0.24, darkCoat, -0.46, 0.06, -0.02, 0.28, 1.05, 0.78, 'earL');
    addSph(T3, head, 0.24, darkCoat,  0.46, 0.06, -0.02, 0.28, 1.05, 0.78, 'earR');

    // Articulated tapered 3-segment trunk with prehensile curled tip
    var trunk = makePart(T3, head, 'trunk', 0, -0.14, -0.62);
    addCyl(T3, trunk, 0.15, 0.12, 0.58, 8, coat, 0, -0.24, -0.05, 0.15, 0, 0);
    var trunkMid = makePart(T3, trunk, 'trunkMid', 0, -0.52, -0.11);
    addCyl(T3, trunkMid, 0.115, 0.085, 0.50, 8, darkCoat, 0, -0.22, -0.04, 0.24, 0, 0);
    addCyl(T3, trunkMid, 0.08, 0.05, 0.26, 7, darkCoat, 0, -0.48, 0.06, -0.42, 0, 0);

    // Sweeping 3-segment curved tapered ivory tusks
    var tuskL = makePart(T3, head, 'tuskL', -0.26, -0.22, -0.52);
    addCyl(T3, tuskL, 0.068, 0.056, 0.52, 7, ivory, -0.08, -0.12, -0.22, 1.95, 0.24, 0.18);
    addCyl(T3, tuskL, 0.056, 0.040, 0.56, 7, ivory, -0.24, -0.12, -0.66, 1.25, 0.36, 0.22);
    addCone(T3, tuskL, 0.040, 0.42, 7, ivory, -0.28, 0.16, -1.02, 0.45, 0.20, -0.18);

    var tuskR = makePart(T3, head, 'tuskR', 0.26, -0.22, -0.52);
    addCyl(T3, tuskR, 0.068, 0.056, 0.52, 7, ivory, 0.08, -0.12, -0.22, 1.95, -0.24, -0.18);
    addCyl(T3, tuskR, 0.056, 0.040, 0.56, 7, ivory, 0.24, -0.12, -0.66, 1.25, -0.36, -0.22);
    addCone(T3, tuskR, 0.040, 0.42, 7, ivory, 0.28, 0.16, -1.02, 0.45, -0.20, 0.18);

    // Pillar legs with wide padded feet & toenails
    function mammothLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.19, 0.17, h, 8, darkCoat, 0, -h * 0.5, 0);
      addCyl(T3, l, 0.18, 0.21, 0.14, 8, nail, 0, -h + 0.07, -0.02);
      return l;
    }
    var legFL = mammothLeg('legFL', -0.46, 1.05, -0.58, 1.05);
    var legFR = mammothLeg('legFR',  0.46, 1.05, -0.58, 1.05);
    var legBL = mammothLeg('legBL', -0.44, 0.96,  0.66, 0.96);
    var legBR = mammothLeg('legBR',  0.44, 0.96,  0.66, 0.96);

    var tail = makePart(T3, body, 'tail', 0, -0.04, 0.98);
    addCyl(T3, tail, 0.045, 0.032, 0.42, 6, darkCoat, 0, -0.18, 0.06, 0.25, 0, 0);
    addCone(T3, tail, 0.07, 0.18, 6, darkCoat, 0, -0.40, 0.12, 3.14, 0, 0);

    return {
      group: g, kind: 'woolly_mammoth', zone: 'peaks', flying: false, cave: false,
      parts: { body: body, head: head, trunk: trunk, trunkMid: trunkMid, tuskL: tuskL, tuskR: tuskR, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildWoollyRhino(T3) {
    var g = new T3.Group(); g.name = 'wildlife_woolly_rhino';
    var coat = 0x6a5340, dark = 0x4b392b, hornCol = 0xddd2bc, eye = 0x1a1715, hoof = 0x2c2520;
    var body = makePart(T3, g, 'body', 0, 0.96, 0);
    addSph(T3, body, 0.76, coat, 0, 0.06, 0.02, 0.74, 0.64, 1.15);
    addSph(T3, body, 0.50, dark, 0, 0.44, -0.36, 0.86, 0.54, 0.72); // muscular shoulder hump
    addBox(T3, body, 1.02, 0.24, 1.46, dark, 0, -0.32, 0);          // shaggy lower coat

    var head = makePart(T3, body, 'head', 0, 0.06, -0.90);
    addSph(T3, head, 0.38, coat, 0, -0.02, -0.26, 0.86, 0.78, 1.12);
    addBox(T3, head, 0.44, 0.34, 0.36, dark, 0, -0.08, -0.56, 0.14, 0, 0); // broad grazing muzzle
    addCone(T3, head, 0.07, 0.22, 6, dark, -0.24, 0.30, -0.08, -0.15, 0, 0.25);
    addCone(T3, head, 0.07, 0.22, 6, dark,  0.24, 0.30, -0.08, -0.15, 0, -0.25);
    addSph(T3, head, 0.045, eye, -0.30, 0.06, -0.28);
    addSph(T3, head, 0.045, eye,  0.30, 0.06, -0.28);
    // Swept curved tapered front horn (2-segment curve) + stout rear horn
    addCyl(T3, head, 0.055, 0.078, 0.36, 7, hornCol, 0, 0.18, -0.64, -0.45, 0, 0, 'hornFront');
    addCone(T3, head, 0.055, 0.42, 7, hornCol, 0, 0.46, -0.78, -0.16, 0, 0);
    addCone(T3, head, 0.062, 0.34, 7, hornCol, 0, 0.24, -0.40, -0.18, 0, 0, 'hornRear');

    function rhinoLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.15, 0.13, h, 8, dark, 0, -h * 0.5, 0);
      addCyl(T3, l, 0.14, 0.15, 0.10, 8, hoof, 0, -h + 0.05, 0);
      return l;
    }
    var legFL = rhinoLeg('legFL', -0.36, 0.68, -0.52, 0.68);
    var legFR = rhinoLeg('legFR',  0.36, 0.68, -0.52, 0.68);
    var legBL = rhinoLeg('legBL', -0.36, 0.66,  0.56, 0.66);
    var legBR = rhinoLeg('legBR',  0.36, 0.66,  0.56, 0.66);

    var tail = makePart(T3, body, 'tail', 0, -0.02, 0.84);
    addCyl(T3, tail, 0.038, 0.026, 0.36, 6, dark, 0, -0.16, 0.05, 0.22, 0, 0);
    addCone(T3, tail, 0.055, 0.14, 6, dark, 0, -0.36, 0.10, 3.14, 0, 0);

    return {
      group: g, kind: 'woolly_rhino', zone: 'peaks', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildGoldenEagle(T3) {
    var g = new T3.Group(); g.name = 'wildlife_golden_eagle';
    var brown = 0x4e3521, darkB = 0x372415, nape = 0xc6983e, tip = 0x241810, beak = 0xe8bc30, eye = 0x151210;
    var body = makePart(T3, g, 'body', 0, 0, 0);
    addSph(T3, body, 0.22, brown, 0, 0, 0, 0.78, 0.62, 1.55);

    var head = makePart(T3, body, 'head', 0, 0.06, -0.34);
    addSph(T3, head, 0.13, nape, 0, 0.02, -0.08, 0.92, 0.88, 1.08);
    // Curved hooked raptor beak
    addCone(T3, head, 0.055, 0.18, 6, beak, 0, -0.01, -0.25, -1.45, 0, 0);
    addCone(T3, head, 0.032, 0.09, 5, beak, 0, -0.07, -0.33, -2.3, 0, 0);
    addSph(T3, head, 0.026, eye, -0.095, 0.05, -0.12);
    addSph(T3, head, 0.026, eye,  0.095, 0.05, -0.12);

    // Broad sculpted wings with fanned slotted primary wingtip feathers
    function eagleWing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.15, 0.05, -0.04);
      addBox(T3, w, 0.68, 0.055, 0.36, brown, sgn * 0.34, 0, 0.02);
      addBox(T3, w, 0.44, 0.04, 0.28, darkB, sgn * 0.82, -0.01, 0.06, 0, -sgn * 0.10, 0);
      for (var f = 0; f < 4; f++) {
        addBox(T3, w, 0.28, 0.022, 0.055, tip, sgn * (1.06 + (f === 1 ? 0.05 : 0)), -0.01, -0.05 + f * 0.075, 0, -sgn * (0.28 - f * 0.14), 0);
      }
      return w;
    }
    var wingL = eagleWing('wingL', -1);
    var wingR = eagleWing('wingR',  1);

    var tail = makePart(T3, body, 'tail', 0, 0.02, 0.32);
    for (var tf = -1; tf <= 1; tf++) {
      addBox(T3, tail, 0.14, 0.03, 0.38, tip, tf * 0.11, 0, 0.18, 0, tf * 0.18, 0);
    }
    // Tucked golden talons
    addCyl(T3, body, 0.035, 0.025, 0.14, 6, beak, -0.09, -0.14, 0.06, 0.35, 0, 0);
    addCyl(T3, body, 0.035, 0.025, 0.14, 6, beak,  0.09, -0.14, 0.06, 0.35, 0, 0);

    return {
      group: g, kind: 'golden_eagle', zone: 'peaks', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail }
    };
  }

  function buildBrownBear(T3) {
    var g = new T3.Group(); g.name = 'wildlife_brown_bear';
    var fur = 0x5d3d26, dark = 0x412918, snout = 0x805c40, nose = 0x1b1613, claw = 0x26201c;
    var body = makePart(T3, g, 'body', 0, 0.86, 0);
    addSph(T3, body, 0.56, fur, 0, 0.04, 0.02, 0.82, 0.72, 1.32);
    addSph(T3, body, 0.42, dark, 0, 0.36, -0.34, 0.92, 0.56, 0.76); // muscular shoulder hump

    var head = makePart(T3, body, 'head', 0, 0.20, -0.74);
    addSph(T3, head, 0.30, fur, 0, 0.02, -0.18, 0.96, 0.88, 0.95);
    addCyl(T3, head, 0.13, 0.16, 0.30, 8, snout, 0, -0.07, -0.46, 1.57, 0, 0);
    addSph(T3, head, 0.065, nose, 0, -0.02, -0.62, 1.1, 0.8, 0.7);
    addSph(T3, head, 0.085, dark, -0.22, 0.26, -0.10, 0.9, 1.0, 0.55); // round bear ears
    addSph(T3, head, 0.085, dark,  0.22, 0.26, -0.10, 0.9, 1.0, 0.55);
    addSph(T3, head, 0.036, nose, -0.16, 0.07, -0.42);
    addSph(T3, head, 0.036, nose,  0.16, 0.07, -0.42);

    function bearLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.14, 0.12, h, 8, dark, 0, -h * 0.5, 0);
      addSph(T3, l, 0.13, claw, 0, -h + 0.06, -0.05, 1.0, 0.55, 1.25);
      return l;
    }
    var legFL = bearLeg('legFL', -0.28, 0.62, -0.44, 0.62);
    var legFR = bearLeg('legFR',  0.28, 0.62, -0.44, 0.62);
    var legBL = bearLeg('legBL', -0.28, 0.60,  0.46, 0.60);
    var legBR = bearLeg('legBR',  0.28, 0.60,  0.46, 0.60);

    var tail = makePart(T3, body, 'tail', 0, 0.06, 0.72);
    addSph(T3, tail, 0.09, dark, 0, 0, 0.05, 0.9, 0.9, 1.1);

    return {
      group: g, kind: 'brown_bear', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildWildBoar(T3) {
    var g = new T3.Group(); g.name = 'wildlife_wild_boar';
    var coat = 0x4c3a2d, bristle = 0x2a1f18, snout = 0x6f5344, tusk = 0xefe7d3, eye = 0x161210;
    var body = makePart(T3, g, 'body', 0, 0.56, 0);
    addSph(T3, body, 0.38, coat, 0, 0.02, 0, 0.76, 0.68, 1.32);
    // Spiky dorsal bristle crest along spine
    for (var b = 0; b < 5; b++) {
      addCone(T3, body, 0.07, 0.16, 5, bristle, 0, 0.28 - b * 0.015, -0.34 + b * 0.16, -0.2, 0, 0);
    }

    var head = makePart(T3, body, 'head', 0, 0.04, -0.50);
    addSph(T3, head, 0.23, coat, 0, -0.02, -0.16, 0.88, 0.84, 1.0);
    addCyl(T3, head, 0.09, 0.13, 0.26, 7, snout, 0, -0.08, -0.38, 1.57, 0, 0); // tapered wedge snout
    addCyl(T3, head, 0.088, 0.088, 0.03, 8, bristle, 0, -0.08, -0.52, 1.57, 0, 0); // flat rooting nose disc
    // Curved upturned ivory boar tusks
    addCone(T3, head, 0.028, 0.17, 6, tusk, -0.11, -0.04, -0.44, -0.42, 0.25, 0.38);
    addCone(T3, head, 0.028, 0.17, 6, tusk,  0.11, -0.04, -0.44, -0.42, -0.25, -0.38);
    addCone(T3, head, 0.055, 0.16, 5, bristle, -0.15, 0.20, -0.08, -0.15, 0, 0.25);
    addCone(T3, head, 0.055, 0.16, 5, bristle,  0.15, 0.20, -0.08, -0.15, 0, -0.25);
    addSph(T3, head, 0.028, eye, -0.16, 0.04, -0.26);
    addSph(T3, head, 0.028, eye,  0.16, 0.04, -0.26);

    function boarLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.072, 0.054, h, 7, bristle, 0, -h * 0.5, 0);
      addCyl(T3, l, 0.058, 0.062, 0.06, 6, eye, 0, -h + 0.03, 0);
      return l;
    }
    var legFL = boarLeg('legFL', -0.18, 0.42, -0.30, 0.42);
    var legFR = boarLeg('legFR',  0.18, 0.42, -0.30, 0.42);
    var legBL = boarLeg('legBL', -0.18, 0.40,  0.32, 0.40);
    var legBR = boarLeg('legBR',  0.18, 0.40,  0.32, 0.40);

    var tail = makePart(T3, body, 'tail', 0, 0.06, 0.50);
    addCyl(T3, tail, 0.026, 0.020, 0.24, 6, bristle, 0, -0.10, 0.04, 0.35, 0, 0);
    addSph(T3, tail, 0.042, bristle, 0, -0.22, 0.09);

    return {
      group: g, kind: 'wild_boar', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildEurasianLynx(T3) {
    var g = new T3.Group(); g.name = 'wildlife_eurasian_lynx';
    var coat = 0xb88d5d, spot = 0x6a4b2d, pale = 0xdfd0b4, tuft = 0x201914, eye = 0xd6b038;
    var body = makePart(T3, g, 'body', 0, 0.64, 0);
    addSph(T3, body, 0.28, coat, 0, 0.02, 0, 0.72, 0.68, 1.68);
    addSph(T3, body, 0.22, pale, 0, -0.10, 0, 0.74, 0.52, 1.50);
    // Spotted flank rosettes
    addSph(T3, body, 0.07, spot, -0.18, 0.06, -0.18, 0.4, 0.8, 0.9);
    addSph(T3, body, 0.07, spot,  0.18, 0.06, -0.18, 0.4, 0.8, 0.9);
    addSph(T3, body, 0.07, spot, -0.18, 0.02,  0.16, 0.4, 0.8, 0.9);
    addSph(T3, body, 0.07, spot,  0.18, 0.02,  0.16, 0.4, 0.8, 0.9);

    var head = makePart(T3, body, 'head', 0, 0.14, -0.50);
    addSph(T3, head, 0.17, coat, 0, 0.02, -0.10, 0.95, 0.88, 0.96);
    addSph(T3, head, 0.12, pale, -0.13, -0.05, -0.08, 0.8, 0.68, 0.6); // iconic lynx cheek ruffs
    addSph(T3, head, 0.12, pale,  0.13, -0.05, -0.08, 0.8, 0.68, 0.6);
    addSph(T3, head, 0.08, pale, 0, -0.04, -0.24, 1.0, 0.75, 0.9);
    addSph(T3, head, 0.024, eye, -0.08, 0.05, -0.22);
    addSph(T3, head, 0.024, eye,  0.08, 0.05, -0.22);
    // Pointed triangular ears + iconic black lynx ear-tufts
    addCone(T3, head, 0.055, 0.14, 5, coat, -0.11, 0.19, -0.06, 0, 0, 0.14);
    addCone(T3, head, 0.022, 0.10, 5, tuft, -0.13, 0.29, -0.06, 0, 0, 0.18);
    addCone(T3, head, 0.055, 0.14, 5, coat,  0.11, 0.19, -0.06, 0, 0, -0.14);
    addCone(T3, head, 0.022, 0.10, 5, tuft,  0.13, 0.29, -0.06, 0, 0, -0.18);

    function lynxLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.062, 0.050, h, 7, coat, 0, -h * 0.5, 0);
      addSph(T3, l, 0.068, pale, 0, -h + 0.035, -0.02, 1.1, 0.55, 1.25); // wide snowshoe paws
      return l;
    }
    var legFL = lynxLeg('legFL', -0.13, 0.54, -0.32, 0.54);
    var legFR = lynxLeg('legFR',  0.13, 0.54, -0.32, 0.54);
    var legBL = lynxLeg('legBL', -0.13, 0.58,  0.34, 0.58);
    var legBR = lynxLeg('legBR',  0.13, 0.58,  0.34, 0.58);

    var tail = makePart(T3, body, 'tail', 0, 0.08, 0.48);
    addCyl(T3, tail, 0.042, 0.046, 0.18, 7, tuft, 0, 0.02, 0.08, 1.25, 0, 0); // bobbed black-tipped tail

    return {
      group: g, kind: 'eurasian_lynx', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildScottishWildcat(T3) {
    var g = new T3.Group(); g.name = 'wildlife_scottish_wildcat';
    var coat = 0x7c705d, stripe = 0x2c261f, pale = 0xbdb29d, eye = 0xb6c848;
    var body = makePart(T3, g, 'body', 0, 0.38, 0);
    addSph(T3, body, 0.19, coat, 0, 0, 0, 0.72, 0.66, 1.65);
    addBox(T3, body, 0.05, 0.04, 0.52, stripe, 0, 0.12, 0); // dark dorsal tabby stripe
    addBox(T3, body, 0.27, 0.05, 0.06, stripe, 0, 0.02, -0.14);
    addBox(T3, body, 0.27, 0.05, 0.06, stripe, 0, 0.02,  0.08);

    var head = makePart(T3, body, 'head', 0, 0.08, -0.34);
    addSph(T3, head, 0.125, coat, 0, 0.01, -0.07, 1.0, 0.88, 0.94);
    addSph(T3, head, 0.06, pale, 0, -0.03, -0.17, 1.0, 0.75, 0.8);
    addCone(T3, head, 0.042, 0.10, 5, coat, -0.08, 0.13, -0.04, 0, 0, 0.18);
    addCone(T3, head, 0.042, 0.10, 5, coat,  0.08, 0.13, -0.04, 0, 0, -0.18);
    addSph(T3, head, 0.02, eye, -0.055, 0.03, -0.16);
    addSph(T3, head, 0.02, eye,  0.055, 0.03, -0.16);

    function catLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.044, 0.035, h, 7, coat, 0, -h * 0.5, 0);
      addSph(T3, l, 0.042, pale, 0, -h + 0.025, -0.015, 1.0, 0.6, 1.2);
      return l;
    }
    var legFL = catLeg('legFL', -0.09, 0.32, -0.20, 0.32);
    var legFR = catLeg('legFR',  0.09, 0.32, -0.20, 0.32);
    var legBL = catLeg('legBL', -0.09, 0.34,  0.22, 0.34);
    var legBR = catLeg('legBR',  0.09, 0.34,  0.22, 0.34);

    // Thick banded blunt-tipped Highland wildcat tail
    var tail = makePart(T3, body, 'tail', 0, 0.04, 0.32);
    addCyl(T3, tail, 0.044, 0.046, 0.38, 7, coat, 0, 0.04, 0.18, 1.35, 0, 0);
    addCyl(T3, tail, 0.048, 0.048, 0.05, 7, stripe, 0, 0.03, 0.12, 1.35, 0, 0);
    addCyl(T3, tail, 0.048, 0.048, 0.05, 7, stripe, 0, 0.05, 0.24, 1.35, 0, 0);
    addSph(T3, tail, 0.048, stripe, 0, 0.07, 0.36);

    return {
      group: g, kind: 'scottish_wildcat', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildRedDeer(T3) {
    var g = new T3.Group(); g.name = 'wildlife_red_deer';
    var coat = 0x8f5634, mane = 0x623b24, rump = 0xd6c3a5, antler = 0xc9b99b, hoof = 0x221d19, eye = 0x161210;
    var body = makePart(T3, g, 'body', 0, 0.98, 0);
    addSph(T3, body, 0.44, coat, 0, 0.04, 0, 0.68, 0.66, 1.48);
    addSph(T3, body, 0.26, rump, 0, 0.02, 0.56, 0.85, 0.85, 0.55); // pale rump patch
    // Proud arched stag neck with shaggy Highland throat mane
    addCyl(T3, body, 0.14, 0.21, 0.58, 8, mane, 0, 0.34, -0.58, 0.42, 0, 0);

    var head = makePart(T3, body, 'head', 0, 0.64, -0.74);
    addSph(T3, head, 0.17, coat, 0, 0.02, -0.06, 0.85, 0.84, 1.15);
    addCyl(T3, head, 0.065, 0.10, 0.26, 7, coat, 0, -0.03, -0.26, 1.65, 0, 0);
    addSph(T3, head, 0.045, hoof, 0, -0.04, -0.39);
    addSph(T3, head, 0.026, eye, -0.12, 0.06, -0.14);
    addSph(T3, head, 0.026, eye,  0.12, 0.06, -0.14);
    addCone(T3, head, 0.055, 0.19, 5, coat, -0.14, 0.15, 0.02, -0.1, 0, 0.42);
    addCone(T3, head, 0.055, 0.19, 5, coat,  0.14, 0.15, 0.02, -0.1, 0, -0.42);

    // Multi-tined Royal Stag antlers (sweeping main beam + brow, trez & crown tines)
    function stagAntler(nm, sgn) {
      var a = makePart(T3, head, nm, sgn * 0.08, 0.15, -0.02);
      addCyl(T3, a, 0.024, 0.034, 0.46, 6, antler, sgn * 0.14, 0.20, 0.06, -0.25, 0, -sgn * 0.52);
      addCyl(T3, a, 0.018, 0.024, 0.36, 6, antler, sgn * 0.32, 0.48, 0.12, -0.10, 0, -sgn * 0.28);
      addCone(T3, a, 0.020, 0.22, 5, antler, sgn * 0.10, 0.14, -0.12, 0.95, 0, -sgn * 0.20); // brow tine
      addCone(T3, a, 0.018, 0.22, 5, antler, sgn * 0.24, 0.36, -0.02, 0.65, 0, -sgn * 0.35); // trez tine
      addCone(T3, a, 0.018, 0.24, 5, antler, sgn * 0.40, 0.68, 0.08, 0.15, 0, -sgn * 0.45);  // royal crown
      addCone(T3, a, 0.016, 0.20, 5, antler, sgn * 0.36, 0.66, 0.24, -0.45, 0, -sgn * 0.25);
      return a;
    }
    var antlerL = stagAntler('antlerL', -1);
    var antlerR = stagAntler('antlerR',  1);

    function deerLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.068, 0.044, h, 7, coat, 0, -h * 0.5, 0);
      addCyl(T3, l, 0.048, 0.052, 0.08, 6, hoof, 0, -h + 0.04, 0);
      return l;
    }
    var legFL = deerLeg('legFL', -0.18, 0.86, -0.42, 0.86);
    var legFR = deerLeg('legFR',  0.18, 0.86, -0.42, 0.86);
    var legBL = deerLeg('legBL', -0.18, 0.88,  0.46, 0.88);
    var legBR = deerLeg('legBR',  0.18, 0.88,  0.46, 0.88);

    var tail = makePart(T3, body, 'tail', 0, 0.06, 0.64);
    addCone(T3, tail, 0.06, 0.18, 5, rump, 0, -0.06, 0.05, 2.75, 0, 0);

    return {
      group: g, kind: 'red_deer', zone: 'forest', flying: false, cave: false,
      parts: { body: body, head: head, antlerL: antlerL, antlerR: antlerR, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildAurochs(T3) {
    var g = new T3.Group(); g.name = 'wildlife_aurochs';
    var coat = 0x261f1b, stripe = 0x6a5543, horn = 0xe6dcc4, tip = 0x1e1a18, eye = 0x14100e;
    var body = makePart(T3, g, 'body', 0, 1.06, 0);
    addSph(T3, body, 0.68, coat, 0, 0.06, 0.02, 0.78, 0.72, 1.24);
    addSph(T3, body, 0.52, coat, 0, 0.36, -0.38, 0.90, 0.64, 0.76); // huge muscular bull shoulder hump
    addBox(T3, body, 0.10, 0.06, 1.26, stripe, 0, 0.56, 0.02);     // pale dorsal eel-stripe

    var head = makePart(T3, body, 'head', 0, 0.24, -0.86);
    addSph(T3, head, 0.34, coat, 0, 0.02, -0.20, 0.88, 0.86, 1.06);
    addBox(T3, head, 0.34, 0.26, 0.28, stripe, 0, -0.08, -0.46); // broad pale muzzle
    addSph(T3, head, 0.20, coat, 0, 0.24, -0.20, 1.1, 0.55, 0.8); // shaggy brow tuft
    addSph(T3, head, 0.038, eye, -0.24, 0.08, -0.30);
    addSph(T3, head, 0.038, eye,  0.24, 0.08, -0.30);

    // Sweeping forward-and-upward curved Aurochs bull horns with dark tips
    function bullHorn(sgn) {
      addCyl(T3, head, 0.046, 0.062, 0.34, 7, horn, sgn * 0.30, 0.22, -0.22, 0.15, 0, -sgn * 1.18);
      addCyl(T3, head, 0.032, 0.046, 0.36, 7, horn, sgn * 0.52, 0.28, -0.40, 1.10, -sgn * 0.35, -sgn * 0.35);
      addCone(T3, head, 0.032, 0.22, 6, tip, sgn * 0.48, 0.42, -0.62, 0.35, 0, sgn * 0.25);
    }
    bullHorn(-1); bullHorn(1);

    function bullLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.13, 0.095, h, 8, coat, 0, -h * 0.5, 0);
      addCyl(T3, l, 0.10, 0.11, 0.10, 6, tip, 0, -h + 0.05, 0);
      return l;
    }
    var legFL = bullLeg('legFL', -0.34, 0.82, -0.50, 0.82);
    var legFR = bullLeg('legFR',  0.34, 0.82, -0.50, 0.82);
    var legBL = bullLeg('legBL', -0.34, 0.80,  0.54, 0.80);
    var legBR = bullLeg('legBR',  0.34, 0.80,  0.54, 0.80);

    var tail = makePart(T3, body, 'tail', 0, 0.04, 0.82);
    addCyl(T3, tail, 0.034, 0.024, 0.56, 6, coat, 0, -0.26, 0.05, 0.18, 0, 0);
    addCone(T3, tail, 0.065, 0.18, 6, tip, 0, -0.56, 0.10, 3.14, 0, 0);

    return {
      group: g, kind: 'aurochs', zone: 'glen', flying: false, cave: false,
      parts: { body: body, head: head, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildGiantIrishElk(T3) {
    var g = new T3.Group(); g.name = 'wildlife_giant_irish_elk';
    var coat = 0x7c5a3c, dark = 0x4b3522, pale = 0xcbb99d, antler = 0xdfd3ba, hoof = 0x221d19, eye = 0x161210;
    var body = makePart(T3, g, 'body', 0, 1.24, 0);
    addSph(T3, body, 0.58, coat, 0, 0.06, 0, 0.72, 0.68, 1.48);
    addSph(T3, body, 0.44, dark, 0, 0.36, -0.44, 0.82, 0.58, 0.74); // high Megaloceros shoulder crest
    addCyl(T3, body, 0.18, 0.26, 0.68, 8, dark, 0, 0.42, -0.72, 0.45, 0, 0);

    var head = makePart(T3, body, 'head', 0, 0.76, -0.92);
    addSph(T3, head, 0.20, coat, 0, 0.02, -0.08, 0.85, 0.84, 1.22);
    addCyl(T3, head, 0.08, 0.12, 0.32, 7, pale, 0, -0.04, -0.32, 1.65, 0, 0);
    addSph(T3, head, 0.030, eye, -0.14, 0.06, -0.16);
    addSph(T3, head, 0.030, eye,  0.14, 0.06, -0.16);
    addCone(T3, head, 0.065, 0.22, 5, coat, -0.17, 0.16, 0.02, -0.1, 0, 0.45);
    addCone(T3, head, 0.065, 0.22, 5, coat,  0.17, 0.16, 0.02, -0.1, 0, -0.45);

    // Massive iconic sweeping palmate antlers with broad shovel palms & 5 radiating tines each side
    function elkAntler(nm, sgn) {
      var a = makePart(T3, head, nm, sgn * 0.10, 0.16, -0.02);
      addCyl(T3, a, 0.036, 0.046, 0.62, 6, antler, sgn * 0.28, 0.22, 0.02, -0.15, 0, -sgn * 0.96);
      addBox(T3, a, 0.88, 0.07, 0.48, antler, sgn * 0.86, 0.46, 0.06, 0.28, -sgn * 0.18, -sgn * 0.32); // broad palm
      for (var t = 0; t < 5; t++) {
        var fx = sgn * (0.56 + t * 0.17);
        var fz = -0.22 + t * 0.08;
        addCone(T3, a, 0.024, 0.34, 5, antler, fx, 0.62 + t * 0.05, fz, 0.45 - t * 0.12, 0, -sgn * (0.20 + t * 0.10));
      }
      return a;
    }
    var antlerL = elkAntler('antlerL', -1);
    var antlerR = elkAntler('antlerR',  1);

    function elkLeg(nm, x, y, z, h) {
      var l = makePart(T3, g, nm, x, y, z);
      addCyl(T3, l, 0.085, 0.056, h, 7, coat, 0, -h * 0.5, 0);
      addCyl(T3, l, 0.062, 0.068, 0.09, 6, hoof, 0, -h + 0.045, 0);
      return l;
    }
    var legFL = elkLeg('legFL', -0.24, 1.08, -0.52, 1.08);
    var legFR = elkLeg('legFR',  0.24, 1.08, -0.52, 1.08);
    var legBL = elkLeg('legBL', -0.24, 1.10,  0.58, 1.10);
    var legBR = elkLeg('legBR',  0.24, 1.10,  0.58, 1.10);

    var tail = makePart(T3, body, 'tail', 0, 0.08, 0.80);
    addCone(T3, tail, 0.07, 0.22, 5, pale, 0, -0.08, 0.06, 2.75, 0, 0);

    return {
      group: g, kind: 'giant_irish_elk', zone: 'glen', flying: false, cave: false,
      parts: { body: body, head: head, antlerL: antlerL, antlerR: antlerR, legFL: legFL, legFR: legFR, legBL: legBL, legBR: legBR, tail: tail }
    };
  }

  function buildPigeon(T3) {
    var g = new T3.Group(); g.name = 'wildlife_pigeon';
    var grey = 0x7d8590, dark = 0x3b414a, neck = 0x3b6e64, beak = 0x524c47, foot = 0xc26a5a;
    var body = makePart(T3, g, 'body', 0, 0, 0);
    addSph(T3, body, 0.125, grey, 0, 0, 0, 0.78, 0.76, 1.38);

    var head = makePart(T3, body, 'head', 0, 0.08, -0.15);
    addCyl(T3, head, 0.055, 0.072, 0.09, 7, neck, 0, -0.02, -0.01); // iridescent green-teal neck sheen
    addSph(T3, head, 0.068, grey, 0, 0.05, -0.02);
    addCone(T3, head, 0.020, 0.08, 5, beak, 0, 0.03, -0.10, -1.57, 0, 0);

    var wingL = makePart(T3, body, 'wingL', -0.085, 0.02, 0);
    addBox(T3, wingL, 0.24, 0.024, 0.16, grey, -0.12, 0, 0.01);
    addBox(T3, wingL, 0.14, 0.02, 0.12, dark, -0.26, 0, 0.03, 0, 0.14, 0);

    var wingR = makePart(T3, body, 'wingR', 0.085, 0.02, 0);
    addBox(T3, wingR, 0.24, 0.024, 0.16, grey, 0.12, 0, 0.01);
    addBox(T3, wingR, 0.14, 0.02, 0.12, dark, 0.26, 0, 0.03, 0, -0.14, 0);

    var tail = makePart(T3, body, 'tail', 0, 0, 0.17);
    addBox(T3, tail, 0.14, 0.022, 0.16, dark, 0, 0, 0.07);
    addCyl(T3, body, 0.012, 0.012, 0.07, 5, foot, -0.04, -0.11, 0.02);
    addCyl(T3, body, 0.012, 0.012, 0.07, 5, foot,  0.04, -0.11, 0.02);

    return {
      group: g, kind: 'pigeon', zone: 'skeleton_castle', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail }
    };
  }

  function buildRobin(T3) {
    var g = new T3.Group(); g.name = 'wildlife_robin';
    var brown = 0x6f543e, red = 0xdc5024, belly = 0xdfd8c8, beak = 0x26221e;
    var body = makePart(T3, g, 'body', 0, 0, 0);
    addSph(T3, body, 0.095, brown, 0, 0, 0.01, 0.88, 0.84, 1.18);
    addSph(T3, body, 0.080, red, 0, -0.01, -0.05, 0.86, 0.82, 0.72); // bright robin-red breast
    addSph(T3, body, 0.068, belly, 0, -0.04, 0.04, 0.8, 0.65, 0.8);

    var head = makePart(T3, body, 'head', 0, 0.06, -0.10);
    addSph(T3, head, 0.058, brown, 0, 0.02, -0.01);
    addCone(T3, head, 0.015, 0.065, 5, beak, 0, 0.01, -0.08, -1.57, 0, 0);

    var wingL = makePart(T3, body, 'wingL', -0.075, 0.01, 0);
    addBox(T3, wingL, 0.16, 0.02, 0.11, brown, -0.08, 0, 0.01);
    var wingR = makePart(T3, body, 'wingR', 0.075, 0.01, 0);
    addBox(T3, wingR, 0.16, 0.02, 0.11, brown, 0.08, 0, 0.01);

    var tail = makePart(T3, body, 'tail', 0, 0.01, 0.11);
    addBox(T3, tail, 0.08, 0.018, 0.13, brown, 0, 0.03, 0.06, 0.35, 0, 0); // perky cocked robin tail

    return {
      group: g, kind: 'robin', zone: 'clansman', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail }
    };
  }

  function buildCrow(T3) {
    var g = new T3.Group(); g.name = 'wildlife_crow';
    var black = 0x1b1d22, sheen = 0x2b303a, beak = 0x141416;
    var body = makePart(T3, g, 'body', 0, 0, 0);
    addSph(T3, body, 0.13, black, 0, 0, 0, 0.78, 0.72, 1.52);

    var head = makePart(T3, body, 'head', 0, 0.06, -0.20);
    addSph(T3, head, 0.072, sheen, 0, 0.01, -0.03);
    addCone(T3, head, 0.024, 0.12, 5, beak, 0, -0.01, -0.14, -1.52, 0, 0);

    var wingL = makePart(T3, body, 'wingL', -0.09, 0.02, -0.01);
    addBox(T3, wingL, 0.34, 0.026, 0.19, black, -0.17, 0, 0.01);
    addBox(T3, wingL, 0.20, 0.022, 0.14, sheen, -0.40, 0, 0.04, 0, 0.16, 0);

    var wingR = makePart(T3, body, 'wingR', 0.09, 0.02, -0.01);
    addBox(T3, wingR, 0.34, 0.026, 0.19, black, 0.17, 0, 0.01);
    addBox(T3, wingR, 0.20, 0.022, 0.14, sheen, 0.40, 0, 0.04, 0, -0.16, 0);

    var tail = makePart(T3, body, 'tail', 0, 0, 0.21);
    addBox(T3, tail, 0.18, 0.024, 0.20, black, 0, 0, 0.09);

    return {
      group: g, kind: 'crow', zone: 'black_castle', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail }
    };
  }

  function buildSeagull(T3) {
    var g = new T3.Group(); g.name = 'wildlife_seagull';
    var white = 0xf2f2ef, grey = 0x9fa9b3, tip = 0x22262b, beak = 0xe8b824, spot = 0xc93b24;
    var body = makePart(T3, g, 'body', 0, 0, 0);
    addSph(T3, body, 0.135, white, 0, 0, 0, 0.78, 0.72, 1.56);

    var head = makePart(T3, body, 'head', 0, 0.06, -0.21);
    addSph(T3, head, 0.075, white, 0, 0.02, -0.03);
    addCone(T3, head, 0.024, 0.13, 5, beak, 0, 0, -0.14, -1.52, 0, 0);
    addSph(T3, head, 0.016, spot, 0, -0.01, -0.17); // classic herring-gull red beak spot

    var wingL = makePart(T3, body, 'wingL', -0.095, 0.02, -0.01);
    addBox(T3, wingL, 0.42, 0.026, 0.19, grey, -0.21, 0, 0.01);
    addBox(T3, wingL, 0.24, 0.022, 0.13, tip, -0.50, -0.01, 0.05, 0, 0.18, 0);

    var wingR = makePart(T3, body, 'wingR', 0.095, 0.02, -0.01);
    addBox(T3, wingR, 0.42, 0.026, 0.19, grey, 0.21, 0, 0.01);
    addBox(T3, wingR, 0.24, 0.022, 0.13, tip, 0.50, -0.01, 0.05, 0, -0.18, 0);

    var tail = makePart(T3, body, 'tail', 0, 0, 0.22);
    addBox(T3, tail, 0.19, 0.022, 0.17, white, 0, 0, 0.08);

    return {
      group: g, kind: 'seagull', zone: 'beach', flying: true, cave: false,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail }
    };
  }

  function buildCaveBat(T3) {
    var g = new T3.Group(); g.name = 'wildlife_cave_bat';
    var fur = 0x2c242a, wingCol = 0x3f333b, ribCol = 0x201a1e, earCol = 0x4b3c46, eye = 0xb87a24;
    var body = makePart(T3, g, 'body', 0, 0, 0);
    addSph(T3, body, 0.085, fur, 0, 0, 0, 0.80, 0.84, 1.24);

    var head = makePart(T3, body, 'head', 0, 0.03, -0.11);
    addSph(T3, head, 0.062, fur, 0, 0, -0.02);
    addCone(T3, head, 0.028, 0.10, 5, earCol, -0.04, 0.08, -0.01, 0, 0, 0.24); // pointed radar ears
    addCone(T3, head, 0.028, 0.10, 5, earCol,  0.04, 0.08, -0.01, 0, 0, -0.24);
    addSph(T3, head, 0.014, eye, -0.032, 0.01, -0.072);
    addSph(T3, head, 0.014, eye,  0.032, 0.01, -0.072);

    // Sculpted bat-wing membranes with dark finger ribs & swept outer tips
    function batWing(nm, sgn) {
      var w = makePart(T3, body, nm, sgn * 0.06, 0.02, 0);
      addBox(T3, w, 0.24, 0.016, 0.16, wingCol, sgn * 0.12, 0, 0.01);
      addBox(T3, w, 0.18, 0.014, 0.11, fur, sgn * 0.30, -0.01, 0.03, 0, -sgn * 0.24, 0);
      addCyl(T3, w, 0.010, 0.008, 0.38, 5, ribCol, sgn * 0.18, 0.006, -0.05, 0, 0, 1.57); // leading bone
      addCyl(T3, w, 0.007, 0.006, 0.16, 5, ribCol, sgn * 0.16, 0.005, 0.04, 1.57, 0, -sgn * 0.25);
      return w;
    }
    var wingL = batWing('wingL', -1);
    var wingR = batWing('wingR',  1);

    var tail = makePart(T3, body, 'tail', 0, -0.02, 0.11);
    addCone(T3, tail, 0.045, 0.09, 4, wingCol, 0, 0, 0.03, 1.57, 0, 0);

    return {
      group: g, kind: 'cave_bat', zone: 'cave', flying: true, cave: true,
      parts: { body: body, head: head, wingL: wingL, wingR: wingR, tail: tail }
    };
  }

  var BUILDERS = {
    woolly_mammoth:   buildWoollyMammoth,
    woolly_rhino:     buildWoollyRhino,
    golden_eagle:     buildGoldenEagle,
    brown_bear:       buildBrownBear,
    wild_boar:        buildWildBoar,
    eurasian_lynx:    buildEurasianLynx,
    scottish_wildcat: buildScottishWildcat,
    red_deer:         buildRedDeer,
    aurochs:          buildAurochs,
    giant_irish_elk:  buildGiantIrishElk,
    pigeon:           buildPigeon,
    robin:            buildRobin,
    crow:             buildCrow,
    seagull:          buildSeagull,
    cave_bat:         buildCaveBat
  };

  /* ---------- Safe World / Habitat Queries ---------- */
  function hasWorld() {
    try {
      return typeof THREE !== 'undefined' && typeof scene !== 'undefined' && typeof P !== 'undefined' &&
             typeof started !== 'undefined' && started &&
             (typeof DIM === 'undefined' || !DIM || !DIM.cur);
    } catch (_) { return false; }
  }

  function worldBounds() {
    try { return { w: typeof W !== 'undefined' ? W : 128, d: typeof D !== 'undefined' ? D : 128, h: typeof H !== 'undefined' ? H : 64, sea: typeof SEA !== 'undefined' ? SEA : 16 }; }
    catch (_) { return { w: 128, d: 128, h: 64, sea: 16 }; }
  }

  function safeGroundTop(x, z) {
    try {
      if (typeof groundTop === 'function') return groundTop(x, z);
    } catch (_) {}
    return -1;
  }

  function safeGetB(x, y, z) {
    try {
      if (typeof getB === 'function') return getB(x, y, z);
    } catch (_) {}
    return 0;
  }

  function safeSolid(x, y, z) {
    try {
      if (typeof solid === 'function') return solid(x, y, z);
    } catch (_) {}
    return false;
  }

  function nearestCastle(x, z, maxR) {
    try {
      if (typeof g9castles === 'undefined' || !g9castles || !g9castles.length) return null;
      var best = null, bestD = maxR || 44;
      for (var i = 0; i < g9castles.length; i++) {
        var c = g9castles[i];
        var d = Math.hypot(x - c[1], z - c[2]);
        if (d < bestD) { bestD = d; best = c; }
      }
      if (!best) return null;
      var fr = false;
      try { fr = typeof castleFriendly === 'function' ? !!castleFriendly(best) : (best[0] === 'citadel'); } catch (_) {}
      var zone = fr ? 'clansman' : (best[0] === 'black' ? 'black_castle' : 'skel_castle');
      return { zone: zone, cx: best[1], cz: best[2], dist: bestD };
    } catch (_) { return null; }
  }

  // Optional integration with Modelz's shared habitat-zone hooks (window.__mobs335)
  function getMobs335() {
    try { return WIN.__mobs335 || null; } catch (_) { return null; }
  }

  function detectZoneAt(x, y, z) {
    var m335 = getMobs335();
    if (m335 && typeof m335.zoneAt === 'function') {
      try {
        var mz = m335.zoneAt(x, y, z);
        if (mz && typeof mz === 'string') {
          var low = mz.toLowerCase();
          if (low.indexOf('peak') >= 0 || low.indexOf('snow') >= 0 || low.indexOf('ridge') >= 0) return 'peaks';
          if (low.indexOf('forest') >= 0 || low.indexOf('wood') >= 0 || low.indexOf('pine') >= 0) return 'forest';
          if (low.indexOf('glen') >= 0 || low.indexOf('meadow') >= 0 || low.indexOf('moor') >= 0 || low.indexOf('plain') >= 0) return 'glen';
          if (low.indexOf('black') >= 0) return 'black_castle';
          if (low.indexOf('clan') >= 0) return 'clansman';
          if (low.indexOf('skel') >= 0) return 'skel_castle';
          if (low.indexOf('beach') >= 0 || low.indexOf('coast') >= 0 || low.indexOf('shore') >= 0) return 'beach';
          if (low.indexOf('cave') >= 0) return 'cave';
        }
      } catch (_) {}
    }

    // Castle home-territory check first (never modifies castles)
    var nc = nearestCastle(x, z, 36);
    if (nc) return nc.zone;

    var wb = worldBounds();
    var ix = Math.floor(x), iz = Math.floor(z);
    var topY = safeGroundTop(ix, iz);
    var topB = safeGetB(ix, topY, iz);

    // Beach / coastline: sand near sea level
    try {
      if (typeof T !== 'undefined' && (topB === T.SAND || (topY <= wb.sea + 2 && topY >= wb.sea - 1))) {
        return 'beach';
      }
    } catch (_) {}

    // Snowy peaks & high ridges
    if (topY >= wb.sea + 11) return 'peaks';

    // Biome fallback
    var bm = '';
    try { if (typeof biomeAt === 'function') bm = biomeAt(ix, iz); } catch (_) {}
    if (bm === 'high' && topY >= wb.sea + 8) return 'peaks';
    if (bm === 'pine') return 'forest';
    // Check nearby leaves/logs for woodland cover
    try {
      if (typeof LEAFY !== 'undefined' && (LEAFY[topB] || (typeof LOGGY !== 'undefined' && LOGGY[topB]))) return 'forest';
    } catch (_) {}
    return 'glen';
  }

  function findCaveSpotNear(px, py, pz) {
    var wb = worldBounds();
    var TAIR = (typeof T !== 'undefined' && T.AIR != null) ? T.AIR : 0;
    for (var tries = 0; tries < 14; tries++) {
      var ang = Math.random() * Math.PI * 2;
      var r = 6 + Math.random() * 18;
      var x = Math.floor(px + Math.cos(ang) * r);
      var z = Math.floor(pz + Math.sin(ang) * r);
      if (!(window.__discMap364 && window.__discMap364.on && !window.__noDiscMap364) && (x < 3 || z < 3 || x >= wb.w - 3 || z >= wb.d - 3)) continue;
      var surf = safeGroundTop(x, z);
      if (surf < 8) continue;
      // Search underground cavity at least 4 blocks below surface
      var yHi = Math.min(surf - 4, Math.floor(py) + 8);
      var yLo = Math.max(4, Math.floor(py) - 8);
      for (var y = yHi; y >= yLo; y--) {
        if (safeGetB(x, y, z) === TAIR && safeGetB(x, y - 1, z) === TAIR && safeSolid(x, y + 1, z)) {
          // Verify overhead rock cover (low-light cave ceiling)
          var cover = 0;
          for (var cy = y + 1; cy <= Math.min(surf, y + 5); cy++) if (safeSolid(x, cy, z)) cover++;
          if (cover >= 2) return { x: x + 0.5, y: y + 0.35, z: z + 0.5, ceilingY: y + 0.92 };
        }
      }
    }
    return null;
  }

  /* ---------- Active Wildlife State & Staggered Spawner ---------- */
  var active = [];
  var nextId = 1;
  var lastSurfaceSpawnMs = 0;
  var lastCaveSpawnMs = 0;
  var stats = { spawned: 0, despawned: 0, ticks: 0, mobs335Hooked: false };

  function countKind(kind) {
    var n = 0;
    for (var i = 0; i < active.length; i++) if (active[i].kind === kind) n++;
    return n;
  }

  function countZone(zone) {
    var n = 0;
    for (var i = 0; i < active.length; i++) if (active[i].zone === zone) n++;
    return n;
  }

  function pickKindForZone(zone) {
    var m335 = getMobs335();
    if (m335) {
      stats.mobs335Hooked = true;
      try {
        var list = (zone === 'skel_castle' || zone === 'clansman' || zone === 'black_castle' || zone === 'beach')
          ? (typeof m335.birdForZone === 'function' ? m335.birdForZone(zone) : null)
          : (typeof m335.faunaForZone === 'function' ? m335.faunaForZone(zone) : null);
        if (Array.isArray(list) && list.length) {
          var valid = list.filter(function (k) { return !!SPECIES_BY_KIND[k] && countKind(k) < SPECIES_BY_KIND[k].cap; });
          if (valid.length) return valid[(Math.random() * valid.length) | 0];
        } else if (typeof list === 'string' && SPECIES_BY_KIND[list] && countKind(list) < SPECIES_BY_KIND[list].cap) {
          return list;
        }
      } catch (_) {}
    }

    var pool = [];
    for (var i = 0; i < SPECIES.length; i++) {
      var sp = SPECIES[i];
      if (sp.zone === zone && countKind(sp.kind) < sp.cap) pool.push(sp.kind);
    }
    if (!pool.length) return null;
    return pool[(Math.random() * pool.length) | 0];
  }

  function canSpawnByMobs335(zone, isCave) {
    var m335 = getMobs335();
    if (!m335) return true;
    stats.mobs335Hooked = true;
    try {
      if (isCave && typeof m335.canSpawnCaveMob === 'function' && !m335.canSpawnCaveMob()) return false;
      if (!isCave && typeof m335.canSpawnAnimal === 'function' && !m335.canSpawnAnimal()) return false;
      if (typeof m335.canSpawnInZone === 'function' && !m335.canSpawnInZone(zone)) return false;
    } catch (_) {}
    return true;
  }

  function shouldBirdWanderNow(zone) {
    var m335 = getMobs335();
    if (m335 && typeof m335.shouldBirdWander === 'function') {
      try { return !!m335.shouldBirdWander(zone); } catch (_) {}
    }
    return Math.random() < 0.12;
  }

  function spawnCreature(kind, x, y, z, opts) {
    try {
      var ml = WIN.__mobLag391;
      if (ml && typeof ml.beastAllowed === 'function' && !ml.beastAllowed(kind, x, z)) return null;
    } catch (_) {}
    var sp = SPECIES_BY_KIND[kind];
    var builder = BUILDERS[kind];
    if (!sp || !builder) return null;
    var T3 = (opts && opts.THREE) || (typeof THREE !== 'undefined' ? THREE : null);
    if (!T3) return null;

    var built = builder(T3);
    built.group.position.set(x, y, z);
    built.group.userData.__wildlife335 = 1;
    built.group.userData.kind = kind;
    built.group.userData.zone = sp.zone;
    built.group.userData.parts = built.parts;

    var targetScene = (opts && opts.scene) || (typeof scene !== 'undefined' ? scene : null);
    if (targetScene && typeof targetScene.add === 'function') targetScene.add(built.group);

    var rec = {
      id: nextId++,
      kind: kind,
      zone: sp.zone,
      flying: sp.flying,
      cave: sp.cave,
      bird: !!sp.bird,
      speed: sp.speed,
      group: built.group,
      parts: built.parts,
      homeX: (opts && opts.homeX != null) ? opts.homeX : x,
      homeY: (opts && opts.homeY != null) ? opts.homeY : y,
      homeZ: (opts && opts.homeZ != null) ? opts.homeZ : z,
      ceilingY: (opts && opts.ceilingY != null) ? opts.ceilingY : y,
      yaw: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
      state: sp.cave ? 'hang' : (sp.flying ? 'glide' : 'walk'),
      stateTimer: 2 + Math.random() * 5,
      wandering: !!(opts && opts.wandering),
      externalAnim: false
    };
    active.push(rec);
    stats.spawned++;
    return rec;
  }

  function removeCreatureAt(idx) {
    var rec = active[idx];
    if (!rec) return;
    if (rec.group && rec.group.parent) rec.group.parent.remove(rec.group);
    active.splice(idx, 1);
    stats.despawned++;
  }

  function despawnAll() {
    while (active.length) removeCreatureAt(active.length - 1);
  }

  /* ---------- Staggered Spawning Step ---------- */
  function trySpawnStep(nowMs) {
    if (active.length >= CAPS.total) return;
    var wb = worldBounds();
    var px = P.x, py = P.y, pz = P.z;

    // 1. Slow-trickle cave bats (at most 1 every 3.2s, strict low cap of 3)
    var surfAtPlayer = safeGroundTop(Math.floor(px), Math.floor(pz));
    var nearOrInCave = py < surfAtPlayer - 3;
    if (nearOrInCave && countZone('cave') < CAPS.cave && (nowMs - lastCaveSpawnMs) >= CAVE_BAT_INTERVAL_MS) {
      if (canSpawnByMobs335('cave', true)) {
        var cspot = findCaveSpotNear(px, py, pz);
        if (cspot) {
          spawnCreature('cave_bat', cspot.x, cspot.y, cspot.z, { ceilingY: cspot.ceilingY });
          lastCaveSpawnMs = nowMs;
          return;
        }
      }
    }

    // 2. Surface wildlife & zone birds (at most 1 every 1.6s)
    if ((nowMs - lastSurfaceSpawnMs) < SURFACE_INTERVAL_MS) return;

    var ang = Math.random() * Math.PI * 2;
    var dist = 16 + Math.random() * 28;
    var sx = Math.floor(px + Math.cos(ang) * dist);
    var sz = Math.floor(pz + Math.sin(ang) * dist);
    if (!(window.__discMap364 && window.__discMap364.on && !window.__noDiscMap364) && (sx < 4 || sz < 4 || sx >= wb.w - 4 || sz >= wb.d - 4)) return;

    var sy = safeGroundTop(sx, sz);
    if (sy <= wb.sea - 1) return;
    var topB = safeGetB(sx, sy, sz);
    try {
      if (typeof T !== 'undefined' && (topB === T.WATER || topB === T.LAVA)) return;
    } catch (_) {}

    var zone = detectZoneAt(sx, sy + 1, sz);

    // Occasional wandering bird exploring outside its home territory
    var wanderingBird = false;
    if ((zone === 'glen' || zone === 'forest' || zone === 'peaks') && shouldBirdWanderNow(zone)) {
      var wanderPool = ['pigeon', 'robin', 'crow', 'seagull'];
      var wz = wanderPool[(Math.random() * wanderPool.length) | 0];
      var wsp = SPECIES_BY_KIND[wz];
      if (wsp && countKind(wz) < wsp.cap && canSpawnByMobs335(wsp.zone, false)) {
        spawnCreature(wz, sx + 0.5, sy + 4.5 + Math.random() * 4, sz + 0.5, { wandering: true });
        lastSurfaceSpawnMs = nowMs;
        return;
      }
    }

    if (countZone(zone) >= (CAPS[zone] || 3)) return;
    if (!canSpawnByMobs335(zone, false)) return;

    var kind = pickKindForZone(zone);
    if (!kind) return;

    var sp = SPECIES_BY_KIND[kind];
    var spawnY = sy + 1.02;
    if (sp.flying) {
      spawnY = kind === 'golden_eagle' ? sy + 11 + Math.random() * 6 : sy + 3.5 + Math.random() * 4.5;
    }
    var nc = nearestCastle(sx, sz, 36);
    spawnCreature(kind, sx + 0.5, spawnY, sz + 0.5, {
      homeX: nc ? nc.cx : sx + 0.5,
      homeZ: nc ? nc.cz : sz + 0.5,
      wandering: wanderingBird
    });
    lastSurfaceSpawnMs = nowMs;
  }

  /* ---------- Lightweight Locomotion & Idle Animation ---------- */
  function animateCreature(rec, dt) {
    if (rec.externalAnim) return; // @Animations can take full control cleanly
    var p = rec.parts;
    var g = rec.group;
    rec.phase += dt * (rec.flying ? 7.5 : 3.4);
    rec.stateTimer -= dt;

    if (rec.cave) {
      // Cave bat: alternates between hanging upside-down from ceiling and darting in low light
      if (rec.stateTimer <= 0) {
        rec.state = rec.state === 'hang' ? 'flit' : 'hang';
        rec.stateTimer = rec.state === 'hang' ? (4 + Math.random() * 5) : (3 + Math.random() * 4);
      }
      if (rec.state === 'hang') {
        g.position.y += (rec.ceilingY - 0.16 - g.position.y) * Math.min(1, dt * 4);
        g.rotation.z = Math.PI; // hang upside down
        if (p.wingL) p.wingL.rotation.z = 1.15;
        if (p.wingR) p.wingR.rotation.z = -1.15;
      } else {
        g.rotation.z = 0;
        rec.yaw += Math.sin(rec.phase * 0.45) * dt * 1.9;
        var nx = g.position.x + Math.sin(rec.yaw) * rec.speed * dt;
        var nz = g.position.z + Math.cos(rec.yaw) * rec.speed * dt;
        var ny = rec.homeY + Math.sin(rec.phase * 0.6) * 0.7;
        if (!safeSolid(Math.floor(nx), Math.floor(ny), Math.floor(nz))) {
          g.position.set(nx, ny, nz);
        } else {
          rec.yaw += Math.PI * 0.6;
        }
        g.rotation.y = rec.yaw;
        var flap = Math.sin(rec.phase * 2.2) * 0.85;
        if (p.wingL) p.wingL.rotation.z = flap;
        if (p.wingR) p.wingR.rotation.z = -flap;
      }
      return;
    }

    if (rec.flying) {
      // Birds & Golden Eagle: circle around home territory (or wander gently)
      var radius = rec.kind === 'golden_eagle' ? 14 : (rec.wandering ? 18 : 9);
      var dx = rec.homeX - g.position.x;
      var dz = rec.homeZ - g.position.z;
      if (dx * dx + dz * dz > radius * radius) {
        rec.yaw = Math.atan2(dx, dz);
      } else {
        rec.yaw += dt * (rec.kind === 'golden_eagle' ? 0.42 : 0.75);
      }
      g.position.x += Math.sin(rec.yaw) * rec.speed * dt;
      g.position.z += Math.cos(rec.yaw) * rec.speed * dt;
      g.position.y = rec.homeY + Math.sin(rec.phase * 0.35) * 0.9;
      g.rotation.y = rec.yaw;
      var wFlap = Math.sin(rec.phase * (rec.kind === 'golden_eagle' ? 0.9 : 1.7)) * 0.65;
      if (p.wingL) p.wingL.rotation.z = wFlap;
      if (p.wingR) p.wingR.rotation.z = -wFlap;
      return;
    }

    // Ground quadrupeds: gentle roam + idle pause + clean leg swing
    if (rec.stateTimer <= 0) {
      rec.state = rec.state === 'walk' ? 'idle' : 'walk';
      rec.stateTimer = rec.state === 'walk' ? (3 + Math.random() * 5) : (2 + Math.random() * 3.5);
      if (rec.state === 'walk') rec.yaw += (Math.random() - 0.5) * 2.2;
    }

    if (rec.state === 'walk') {
      var tx = g.position.x + Math.sin(rec.yaw) * rec.speed * dt;
      var tz = g.position.z + Math.cos(rec.yaw) * rec.speed * dt;
      var ty = safeGroundTop(Math.floor(tx), Math.floor(tz));
      var wb = worldBounds();
      if (ty > wb.sea && Math.abs((ty + 1) - g.position.y) <= 1.6) {
        g.position.x = tx;
        g.position.z = tz;
        g.position.y += ((ty + 1.02) - g.position.y) * Math.min(1, dt * 8);
      } else {
        rec.yaw += Math.PI * 0.55;
      }
      g.rotation.y = rec.yaw;
      var sw = Math.sin(rec.phase * 1.4) * 0.42;
      if (p.legFL) p.legFL.rotation.x = sw;
      if (p.legBR) p.legBR.rotation.x = sw;
      if (p.legFR) p.legFR.rotation.x = -sw;
      if (p.legBL) p.legBL.rotation.x = -sw;
      if (p.head)  p.head.rotation.x  = Math.sin(rec.phase * 0.7) * 0.06;
    } else {
      if (p.legFL) p.legFL.rotation.x *= 0.85;
      if (p.legFR) p.legFR.rotation.x *= 0.85;
      if (p.legBL) p.legBL.rotation.x *= 0.85;
      if (p.legBR) p.legBR.rotation.x *= 0.85;
      if (p.head)  p.head.rotation.y = Math.sin(rec.phase * 0.45) * 0.18;
    }
    if (p.trunk) p.trunk.rotation.x = Math.sin(rec.phase * 0.65) * 0.16;
    if (p.tail)  p.tail.rotation.y  = Math.sin(rec.phase * 0.9) * 0.14;
  }

  /* ---------- Main Loop ---------- */
  var lastTickMs = 0;
  var rafId = 0;

  var _lastSpawnTry = 0;
  function tick(nowMs) {
    rafId = WIN.requestAnimationFrame(tick);
    if (isOff()) { despawnAll(); return; }
    if (!hasWorld()) return;
    if (typeof SET !== 'undefined' && SET && SET.noMobs) {
      for (var h = 0; h < active.length; h++) {
        if (active[h] && active[h].group && active[h].group.visible) active[h].group.visible = false;
      }
      return;
    }
    if (!lastTickMs) { lastTickMs = nowMs; return; }
    if (nowMs - lastTickMs < (_wPhone ? 45 : 32)) return;
    var dt = Math.min(0.08, Math.max(0.001, (nowMs - lastTickMs) / 1000));
    lastTickMs = nowMs;
    stats.ticks++;

    // Despawn & distance-cull far creatures cleanly
    var px = P.x, py = P.y, pz = P.z;
    var cullD = _wPhone ? 34 : 48;
    for (var i = active.length - 1; i >= 0; i--) {
      var rec = active[i];
      var d = Math.hypot(rec.group.position.x - px, rec.group.position.z - pz);
      var maxD = rec.cave ? CAVE_DESPAWN_DIST : DESPAWN_DIST;
      if (d > maxD || Math.abs(rec.group.position.y - py) > (rec.cave ? 20 : 48)) {
        removeCreatureAt(i);
      } else {
        var shouldVis = d <= cullD;
        if (rec.group.visible !== shouldVis) rec.group.visible = shouldVis;
        if (shouldVis && (d < 22 || (stats.ticks % 3) === 0)) {
          animateCreature(rec, dt);
        }
      }
    }

    if (nowMs - _lastSpawnTry > (_wPhone ? 5000 : 3000)) {
      _lastSpawnTry = nowMs;
      if (active.length < CAPS.total) trySpawnStep(nowMs);
    }
  }

  if (typeof WIN.requestAnimationFrame === 'function') {
    rafId = WIN.requestAnimationFrame(tick);
  }

  /* ---------- Public API for @Animations & QA ---------- */
  WIN.__scottishWildlife335 = {
    version: '1.2.336',
    species: SPECIES,
    caps: CAPS,
    active: active,
    builders: BUILDERS,
    spawn: spawnCreature,
    despawnAll: despawnAll,
    detectZoneAt: detectZoneAt,
    stats: function () {
      var byKind = {}, byZone = {};
      for (var i = 0; i < active.length; i++) {
        var r = active[i];
        byKind[r.kind] = (byKind[r.kind] || 0) + 1;
        byZone[r.zone] = (byZone[r.zone] || 0) + 1;
      }
      return { total: active.length, byKind: byKind, byZone: byZone, spawned: stats.spawned, despawned: stats.despawned, ticks: stats.ticks, mobs335Hooked: stats.mobs335Hooked };
    },
    stop: function () {
      if (rafId && typeof WIN.cancelAnimationFrame === 'function') WIN.cancelAnimationFrame(rafId);
      despawnAll();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
