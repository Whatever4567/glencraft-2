
/* GLX-NIGHT-UFO-DRONES (Skulpter):
   Hostile night-only Dread Saucer UFO & original, non-copyrighted VoidClad Bronze Battle Drones.
   - Purely additive single <script id="glx-night-ufo-drones"> before </html>, zero deletions.
   - Cinema-grade 4K UHD 1024x1024 procedural antique-bronze/hammered-gold & obsidian-gunmetal
     metallic + bump atlases, smooth indexed BufferGeometry,
     <= 7 draw calls per UFO, <= 9 draw calls per Drone, zero extra PointLights, zero rAF.
   - Night-only spawning (plus manual QA window.__nightUfo.spawnNow()), smooth dawn warp-out,
     castle avoidance, max 1 UFO + max 3 active drones, Sonic Screwdriver freeze compatible.
   - Music & SFX hooks: window.__nightUfo.isActive() + CustomEvents (all with {x,y,z,pos}):
     glx:ufo-arrive, glx:ufo-beam, glx:ufo-depart, glx:drone-fire, glx:drone-defeat, glx:drone-voice.
   - Off-switches: ?noNightUfo=1, window.__noNightUfo = true, localStorage.glen_nonightufo === '1'. */
(function glxNightUfoDrones(WIN) {
  'use strict';

  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nonightufo') === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return !!WIN.__noNightUfo || /[?&]noNightUfo=(1|true)/i.test(qs) || lsOff();
  }
  if (isOff()) {
    WIN.__nightUfo = {
      active: false,
      bypassed: true,
      isActive: function () { return false; },
      spawnNow: function () { return false; },
      despawnAll: function () {},
      stats: function () { return { v: 351, off: true, active: false, ufoActive: false, drones: 0, bolts: 0, atlasSize: 1024 }; }
    };
    return;
  }

  /* ===================== CONSTANTS & STATE ===================== */
  var MAX_DRONES = 3;
  var MAX_BOLTS = 6;
  var ATLAS_SIZE = (!window.__noRealPerf351 && !/[?&]noRealPerf351=1/.test(location.search || '') && (window.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0)) ? 256 : 1024;
  var UFO_DRAW_CALLS = 7;
  var DRONE_DRAW_CALLS = 9;

  var state = {
    v: 351,
    active: true,
    installed: false,
    scene: null,
    camera: null,
    ufo: null,
    drones: [],
    bolts: [],
    spawnCooldown: 8,
    wasNight: false,
    lastMs: 0,
    totalSpawns: 0,
    totalBeams: 0,
    totalDronesSpawned: 0,
    totalDefeats: 0,
    err: null
  };

  /* ===================== EVENT DISPATCHER ===================== */
  function emitEvent(name, detail) {
    try {
      var d = detail || {};
      if (typeof d.x === 'number' && typeof d.y === 'number' && typeof d.z === 'number' && !d.pos) {
        d.pos = { x: d.x, y: d.y, z: d.z };
      }
      if (typeof WIN.dispatchEvent === 'function' && typeof WIN.CustomEvent === 'function') {
        WIN.dispatchEvent(new WIN.CustomEvent(name, { detail: d }));
      }
    } catch (_) {}
  }

  /* ===================== DETERMINISTIC NOISE & 1024x1024 4K UHD METALLIC ATLASES ===================== */
  function hash2(x, y, seed) {
    var n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) * 2.3283064365386963e-10;
  }
  function vnoise(x, y, seed) {
    var xi = x | 0; if (x < xi) xi--;
    var yi = y | 0; if (y < yi) yi--;
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
    var c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function fbm2(x, y, seed) {
    return vnoise(x, y, seed) * 0.65 + vnoise(x * 2.04, y * 2.04, seed + 31) * 0.35;
  }
  function clampByte(v) { return v < 0 ? 0 : (v > 255 ? 255 : (v | 0)); }

  function paintAtlasPair(kind, size) {
    var S = size || ATLAS_SIZE;
    var rgba = new Uint8ClampedArray(S * S * 4);
    var bump = new Uint8ClampedArray(S * S * 4);
    var isUfo = (kind === 'ufo');
    var seed = isUfo ? 701 : 919;
    var invS = 1 / S;

    for (var y = 0; y < S; y++) {
      var v = y * invS;
      var gy = (v * 4) % 1;
      var rowIdx = (v * 4) | 0;
      var seamY = (gy < 0.014 || gy > 0.986) ? 1 : 0;
      var aoY = (!seamY && (gy < 0.036 || gy > 0.964)) ? 1 : 0;
      var bevelY = (!seamY && (gy >= 0.024 && gy < 0.048 || gy <= 0.976 && gy > 0.952)) ? 1 : 0;
      var ry = Math.min(Math.abs(gy - 0.082), Math.abs(gy - 0.918));

      // Subtle battle-scorch weathering near bottom skirt (v near 0.0..0.22)
      var scorchBand = v < 0.22 ? (1.0 - v / 0.22) : 0.0;

      for (var x = 0; x < S; x++) {
        var u = x * invS;
        var idx = (y * S + x) * 4;
        var gx = (u * 8) % 1;
        var colIdx = (u * 8) | 0;

        var seamX = (gx < 0.013 || gx > 0.987) ? 1 : 0;
        var seam = seamX || seamY;
        var aoEdge = (!seam && (aoY || gx < 0.030 || gx > 0.970)) ? 1 : 0;
        var bevel = (!seam && (bevelY || (gx >= 0.020 && gx < 0.042) || (gx <= 0.980 && gx > 0.958))) ? 1 : 0;

        // Sharp raised rivets with deep dark AO ring
        var rx = Math.min(Math.abs(gx - 0.072), Math.abs(gx - 0.928));
        var rDistSq = rx * rx + ry * ry;
        var rivetCap = (rDistSq < 0.00028) ? 1 : 0;
        var rivetRing = (!rivetCap && rDistSq < 0.00062) ? 1 : 0;

        // Fine directional brushed metal + hammered dimples + patina + micro-scratches
        var brush = fbm2(u * 64, v * 10, seed);
        var hammer = fbm2(u * 30, v * 30, seed + 47);
        var patina = vnoise(u * 14, v * 14, seed + 83);
        var scratchRaw = vnoise(u * 165 + v * 58, v * 20 - u * 12, seed + 131);
        var scratch = scratchRaw > 0.85 ? (scratchRaw - 0.85) * 6.6 : 0;

        var r, g, b, h;
        var panelTone = 0.88 + 0.20 * hash2(colIdx, rowIdx, seed + 97);

        if (isUfo) {
          // Capital-ship obsidian-gunmetal saucer hull with crisp beveled panel depth, titanium streaks & bronze trim
          var radialGrad = 0.80 + 0.24 * Math.sin(v * Math.PI * 6);
          var isBronzeTrim = (Math.abs(v - 0.24) < 0.015 || Math.abs(v - 0.50) < 0.013 || Math.abs(v - 0.77) < 0.011);
          var isLouverVent = (Math.abs(v - 0.65) < 0.015 && gx > 0.14 && gx < 0.86);

          if (isLouverVent) {
            var slat = Math.sin(u * Math.PI * 96) > 0.15 ? 1 : 0;
            if (slat) {
              r = 24 + brush * 18; g = 30 + brush * 20; b = 38 + brush * 24; h = 164;
            } else {
              r = 52 + brush * 30; g = 218 + brush * 34; b = 255; h = 52;
            }
          } else if (isBronzeTrim) {
            r = (176 + brush * 48 + scratch * 30) * panelTone;
            g = (124 + brush * 38 + scratch * 24) * panelTone;
            b = (56 + brush * 22 + scratch * 14) * panelTone;
            h = 192 + brush * 30;
          } else {
            r = (30 + brush * 30 + hammer * 15 - patina * 13 + scratch * 32) * radialGrad * panelTone;
            g = (36 + brush * 36 + hammer * 17 - patina * 13 + scratch * 36) * radialGrad * panelTone;
            b = (49 + brush * 45 + hammer * 21 - patina * 15 + scratch * 42) * radialGrad * panelTone;
            h = 118 + brush * 42 + hammer * 24 - scratch * 52;
          }

          if (seam) { r = 9; g = 12; b = 17; h = 8; }
          else if (aoEdge) { r *= 0.62; g *= 0.65; b *= 0.70; h -= 28; }
          if (bevel) { r += 38; g += 44; b += 54; h += 44; }
          if (rivetRing) { r *= 0.40; g *= 0.43; b *= 0.48; h = 38; }
          else if (rivetCap) { r += 64; g += 70; b += 82; h = 250; }
        } else {
          // Museum-grade Film-Prop Antique-Bronze & Champagne-Gold Metallic Armour
          // Subtle heat-scorch patina around recessed hexagonal power-node panel centers + warm specular bands
          var ndx = gx - 0.5, ndy = gy - 0.5;
          var nodeDist = Math.sqrt(ndx * ndx + ndy * ndy);
          var nodeScorch = (nodeDist > 0.14 && nodeDist < 0.34) ? (1.0 - Math.abs(nodeDist - 0.24) / 0.10) : 0.0;
          var crownBand = (v > 0.76 ? 1.08 + 0.06 * Math.sin(u * Math.PI * 16) : 1.0);
          var metalGrad = (0.83 + 0.24 * Math.sin((u * 8 + v * 2.5) * Math.PI)) * crownBand;
          var scorch = (1.0 - scorchBand * (0.30 + 0.24 * patina)) * (1.0 - nodeScorch * 0.20);
          var baseR = (162 + brush * 56 + hammer * 30 - patina * 28 + scratch * 48) * panelTone * metalGrad * scorch;
          var baseG = (109 + brush * 42 + hammer * 23 - patina * 24 + scratch * 39) * panelTone * metalGrad * scorch;
          var baseB = (45 + brush * 23 + hammer * 13 - patina * 16 + scratch * 24) * panelTone * metalGrad * scorch;

          var isTrimChannel = (!seam && (Math.abs(gy - 0.056) < 0.005 || Math.abs(gy - 0.944) < 0.005));
          if (isTrimChannel) {
            r = 38 + brush * 16; g = 26 + brush * 12; b = 15 + brush * 8; h = 58;
          } else {
            r = baseR; g = baseG; b = baseB;
            h = 126 + brush * 42 + hammer * 34 - scratch * 56;
          }

          if (seam) {
            // Deep dark-umber AO panel crevice #1e1208
            r = 30 + brush * 6;
            g = 18 + brush * 4;
            b = 8 + brush * 3;
            h = 8;
          } else if (aoEdge) {
            r *= 0.58; g *= 0.54; b *= 0.50;
            h -= 28;
          }
          if (bevel) {
            // Crisp bright champagne-gold specular edge bevel #fce6a8
            r = Math.min(252, r + 64);
            g = Math.min(230, g + 54);
            b = Math.min(168, b + 36);
            h += 48;
          }
          if (rivetRing) {
            r *= 0.34; g *= 0.30; b *= 0.26;
            h = 34;
          } else if (rivetCap) {
            r = Math.min(255, r + 78);
            g = Math.min(234, g + 64);
            b = Math.min(172, b + 44);
            h = 254;
          }
        }

        rgba[idx] = clampByte(r);
        rgba[idx + 1] = clampByte(g);
        rgba[idx + 2] = clampByte(b);
        rgba[idx + 3] = 255;

        var hb = clampByte(h);
        bump[idx] = hb;
        bump[idx + 1] = hb;
        bump[idx + 2] = hb;
        bump[idx + 3] = 255;
      }
    }
    return { rgba: rgba, bump: bump };
  }

  function paintAtlas(kind, size) {
    return paintAtlasPair(kind, size).rgba;
  }

  var atlasCache = {};
  function makeTexFromRgba(T, rgba, S) {
    var tex = null;
    try {
      if (WIN.document && typeof WIN.document.createElement === 'function') {
        var cvs = WIN.document.createElement('canvas');
        cvs.width = S; cvs.height = S;
        var ctx = cvs.getContext && cvs.getContext('2d');
        if (ctx && typeof ctx.createImageData === 'function') {
          var img = ctx.createImageData(S, S);
          img.data.set(rgba);
          ctx.putImageData(img, 0, 0);
          tex = new T.CanvasTexture(cvs);
        }
      }
    } catch (_) {}
    if (!tex) {
      tex = new T.DataTexture(rgba, S, S, T.RGBAFormat);
    }
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function getAtlasPair(T, kind) {
    if (atlasCache[kind]) return atlasCache[kind];
    var pair = paintAtlasPair(kind, ATLAS_SIZE);
    var entry = {
      map: makeTexFromRgba(T, pair.rgba, ATLAS_SIZE),
      bumpMap: makeTexFromRgba(T, pair.bump, ATLAS_SIZE)
    };
    atlasCache[kind] = entry;
    return entry;
  }

  /* ===================== INDEXED GEOMETRY MERGE HELPER (SUPPORTS VERTEX COLORS) ===================== */
  function colorGeo(T, geo, r, g, b) {
    var vc = geo.attributes.position.count;
    var cols = new Float32Array(vc * 3);
    for (var i = 0; i < vc; i++) {
      cols[i * 3] = r;
      cols[i * 3 + 1] = g;
      cols[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3));
    return geo;
  }

  function aoGeo(T, geo, fn) {
    var pos = geo.attributes.position.array;
    var vc = geo.attributes.position.count;
    var cols = new Float32Array(vc * 3);
    for (var i = 0; i < vc; i++) {
      var x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      var s = fn(x, y, z);
      var r = typeof s === 'number' ? s : s[0];
      var g = typeof s === 'number' ? s : s[1];
      var b = typeof s === 'number' ? s : s[2];
      cols[i * 3] = r;
      cols[i * 3 + 1] = g;
      cols[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3));
    return geo;
  }

  function mergeIndexedGeometries(T, geos) {
    var totalVerts = 0, totalIdx = 0, hasColor = false;
    for (var i = 0; i < geos.length; i++) {
      var g = geos[i];
      if (!g || !g.attributes || !g.attributes.position) continue;
      totalVerts += g.attributes.position.count;
      totalIdx += g.index ? g.index.count : g.attributes.position.count;
      if (g.attributes.color) hasColor = true;
    }
    var pos = new Float32Array(totalVerts * 3);
    var norm = new Float32Array(totalVerts * 3);
    var uv = new Float32Array(totalVerts * 2);
    var col = hasColor ? new Float32Array(totalVerts * 3) : null;
    var idx = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

    var vOff = 0, iOff = 0;
    for (var j = 0; j < geos.length; j++) {
      var g2 = geos[j];
      if (!g2 || !g2.attributes || !g2.attributes.position) continue;
      if (!g2.attributes.normal) g2.computeVertexNormals();
      var pArr = g2.attributes.position.array;
      var nArr = g2.attributes.normal.array;
      var uArr = g2.attributes.uv ? g2.attributes.uv.array : null;
      var cArr = g2.attributes.color ? g2.attributes.color.array : null;
      var vc = g2.attributes.position.count;
      pos.set(pArr, vOff * 3);
      norm.set(nArr, vOff * 3);
      if (uArr) uv.set(uArr, vOff * 2);
      if (col) {
        if (cArr) {
          col.set(cArr, vOff * 3);
        } else {
          for (var ci = 0; ci < vc * 3; ci++) col[vOff * 3 + ci] = 1.0;
        }
      }
      if (g2.index) {
        var iArr = g2.index.array;
        for (var k = 0; k < iArr.length; k++) idx[iOff + k] = iArr[k] + vOff;
        iOff += iArr.length;
      } else {
        for (var k2 = 0; k2 < vc; k2++) idx[iOff + k2] = vOff + k2;
        iOff += vc;
      }
      vOff += vc;
      g2.dispose();
    }
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(norm, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.setIndex(new T.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
  }

  function xformGeo(geo, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    if (sx !== undefined && (sx !== 1 || sy !== 1 || sz !== 1)) geo.scale(sx, sy, sz);
    if (rx) geo.rotateX(rx);
    if (ry) geo.rotateY(ry);
    if (rz) geo.rotateZ(rz);
    if (tx || ty || tz) geo.translate(tx || 0, ty || 0, tz || 0);
    return geo;
  }

  /* ===================== 1. 4K UHD DREAD SAUCER UFO SCULPT (7 DRAW CALLS) ===================== */
  function buildUfoMesh(T) {
    var root = new T.Group();
    root.name = 'glx_night_ufo';

    var ufoPair = getAtlasPair(T, 'ufo');
    var bronzePair = getAtlasPair(T, 'drone');

    var matHull = new T.MeshPhongMaterial({
      map: ufoPair.map,
      bumpMap: ufoPair.bumpMap,
      bumpScale: 0.040,
      color: 0xffffff,
      specular: 0xc8ddf4,
      shininess: 96,
      vertexColors: true
    });
    var matBronzeTrim = new T.MeshPhongMaterial({
      map: bronzePair.map,
      bumpMap: bronzePair.bumpMap,
      bumpScale: 0.026,
      color: 0xf6dc9c,
      specular: 0xffeebe,
      shininess: 118,
      vertexColors: true
    });
    var matDarkArmor = new T.MeshPhongMaterial({
      map: ufoPair.map,
      bumpMap: ufoPair.bumpMap,
      bumpScale: 0.032,
      color: 0x76869c,
      specular: 0xa8c2e0,
      shininess: 86,
      vertexColors: true
    });
    var matBeacon = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
    var matCore = new T.MeshBasicMaterial({ color: 0x8ef2ff, vertexColors: true });
    var matBeam = new T.MeshBasicMaterial({
      color: 0x2ecbff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: T.DoubleSide
    });
    var matBeamInner = new T.MeshBasicMaterial({
      color: 0xd8f9ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: T.DoubleSide
    });

    // 1) Multi-tiered beveled obsidian-gunmetal saucer hull (44-segment LatheGeometry)
    var pts = [
      new T.Vector2(0.01, -1.18),
      new T.Vector2(1.42, -1.16),
      new T.Vector2(1.94, -0.96),
      new T.Vector2(2.68, -0.84),
      new T.Vector2(4.48, -0.58),
      new T.Vector2(6.22, -0.32),
      new T.Vector2(6.90, -0.12),
      new T.Vector2(7.08, 0.02),
      new T.Vector2(6.84, 0.17),
      new T.Vector2(6.26, 0.29),
      new T.Vector2(5.12, 0.50),
      new T.Vector2(4.52, 0.65),
      new T.Vector2(3.38, 0.89),
      new T.Vector2(2.96, 1.14),
      new T.Vector2(2.58, 1.40),
      new T.Vector2(2.02, 1.68),
      new T.Vector2(1.18, 1.86),
      new T.Vector2(0.01, 1.92)
    ];
    var hullGeo = new T.LatheGeometry(pts, 44);
    hullGeo.computeVertexNormals();
    // Baked capital-ship hull AO under stepped bridge rim, ventral bay & emitter bezel
    aoGeo(T, hullGeo, function (x, y, z) {
      var r = Math.hypot(x, z);
      var ao = 1.0;
      if (y > 0.78 && y < 1.18 && r > 2.65 && r < 3.55) ao *= 0.66;
      if (y < -0.55 && r < 2.6) ao *= 0.70;
      if (y > 1.60) ao *= 1.06;
      return ao;
    });
    var hullMesh = new T.Mesh(hullGeo, matHull);
    hullMesh.name = 'ufo_hull';
    root.add(hullMesh);

    // 2) Antique-bronze metallic trim: stepped bridge collar, crown ring, dorsal rib caps, beacon bezel trim & emitter collar
    var bronzeGeos = [];
    var bridgeRing = new T.CylinderGeometry(2.74, 3.04, 0.18, 36);
    xformGeo(bridgeRing, 0, 1.14, 0);
    bronzeGeos.push(bridgeRing);

    var crownRing = new T.CylinderGeometry(1.56, 1.88, 0.13, 28);
    xformGeo(crownRing, 0, 1.74, 0);
    bronzeGeos.push(crownRing);

    var emitterBezel = new T.CylinderGeometry(1.92, 1.58, 0.24, 32);
    xformGeo(emitterBezel, 0, -1.08, 0);
    bronzeGeos.push(emitterBezel);

    for (var bi = 0; bi < 8; bi++) {
      var bang = (bi / 8) * Math.PI * 2;
      var ribCap = new T.BoxGeometry(0.24, 0.14, 3.68);
      xformGeo(ribCap, 0, 0.68, 4.46, 0.15, 0, 0);
      ribCap.rotateY(bang);
      bronzeGeos.push(ribCap);

      var rimTrim = new T.BoxGeometry(1.48, 0.14, 0.26);
      xformGeo(rimTrim, 0, 0.02, 6.98);
      rimTrim.rotateY(bang);
      bronzeGeos.push(rimTrim);

      // Bronze upper brow accent over each recessed rim beacon housing
      var bBrow = new T.BoxGeometry(0.84, 0.07, 0.42);
      xformGeo(bBrow, 0, 0.16, 6.92);
      bBrow.rotateY(bang + Math.PI / 8);
      bronzeGeos.push(bBrow);
    }
    var bronzeMesh = new T.Mesh(mergeIndexedGeometries(T, bronzeGeos), matBronzeTrim);
    bronzeMesh.name = 'ufo_bronze_trim';
    root.add(bronzeMesh);

    // 3) Armored dorsal fin housings, recessed rim beacon housings & frames, louvered dorsal vent frames,
    //    command-bridge viewport frames, 16 outer strakes & 6-vane underside emitter nozzle
    var ribGeos = [];
    for (var i = 0; i < 8; i++) {
      var ang = (i / 8) * Math.PI * 2;
      var aMid = ang + Math.PI / 8;

      // Dorsal armored fin housing
      var fin = new T.BoxGeometry(0.56, 0.34, 3.88);
      xformGeo(fin, 0, 0.54, 4.36, 0.15, 0, 0);
      fin.rotateY(ang);
      ribGeos.push(fin);

      // Ventral radial armor rib
      var botRib = new T.BoxGeometry(0.46, 0.22, 3.92);
      xformGeo(botRib, 0, -0.56, 4.16, -0.11, 0, 0);
      botRib.rotateY(aMid);
      ribGeos.push(botRib);

      // Recessed dark-steel ventral thruster vent housing around underside ring
      var vtFrame = new T.BoxGeometry(0.96, 0.16, 0.56);
      xformGeo(vtFrame, 0, -0.54, 4.88, -0.12, 0, 0);
      vtFrame.rotateY(ang);
      aoGeo(T, vtFrame, function () { return 0.78; });
      ribGeos.push(vtFrame);

      // Recessed armored rim beacon housing (replaces flat red stickers!)
      var bhTop = new T.BoxGeometry(0.88, 0.07, 0.44);
      xformGeo(bhTop, 0, 0.12, 6.88);
      bhTop.rotateY(aMid);
      ribGeos.push(bhTop);
      var bhBot = new T.BoxGeometry(0.88, 0.07, 0.44);
      xformGeo(bhBot, 0, -0.08, 6.88);
      bhBot.rotateY(aMid);
      ribGeos.push(bhBot);
      for (var bs = -1; bs <= 1; bs++) {
        var bhBar = new T.BoxGeometry(bs === 0 ? 0.05 : 0.10, 0.24, 0.42);
        xformGeo(bhBar, bs * 0.38, 0.02, 6.91);
        bhBar.rotateY(aMid);
        ribGeos.push(bhBar);
      }

      // Armored dorsal intake vent frame + 2 dark louver slats
      var vfL = new T.BoxGeometry(0.10, 0.16, 0.48);
      xformGeo(vfL, -0.50, 0.56, 4.72, 0.16, 0, 0);
      vfL.rotateY(aMid);
      ribGeos.push(vfL);
      var vfR = new T.BoxGeometry(0.10, 0.16, 0.48);
      xformGeo(vfR, 0.50, 0.56, 4.72, 0.16, 0, 0);
      vfR.rotateY(aMid);
      ribGeos.push(vfR);
      for (var vl = -1; vl <= 1; vl += 2) {
        var vSlat = new T.BoxGeometry(0.96, 0.04, 0.08);
        xformGeo(vSlat, 0, 0.61, 4.72 + vl * 0.10, 0.16, 0, 0);
        vSlat.rotateY(aMid);
        ribGeos.push(vSlat);
      }

      // Command-bridge armored viewport frame + center mullion
      var vpTop = new T.BoxGeometry(0.76, 0.05, 0.22);
      xformGeo(vpTop, 0, 1.54, 2.38, -0.28, 0, 0);
      vpTop.rotateY(aMid);
      ribGeos.push(vpTop);
      var vpBot = new T.BoxGeometry(0.76, 0.05, 0.22);
      xformGeo(vpBot, 0, 1.35, 2.43, -0.28, 0, 0);
      vpBot.rotateY(aMid);
      ribGeos.push(vpBot);
      var vpMul = new T.BoxGeometry(0.05, 0.20, 0.22);
      xformGeo(vpMul, 0, 1.445, 2.42, -0.28, 0, 0);
      vpMul.rotateY(aMid);
      ribGeos.push(vpMul);
    }
    for (var si = 0; si < 16; si++) {
      var sang = (si / 16) * Math.PI * 2 + Math.PI / 16;
      var strake = new T.BoxGeometry(0.42, 0.24, 0.48);
      xformGeo(strake, 0, -0.04, 6.72);
      strake.rotateY(sang);
      ribGeos.push(strake);
    }
    var botNozzle = new T.CylinderGeometry(1.54, 1.18, 0.40, 32);
    xformGeo(botNozzle, 0, -1.24, 0);
    ribGeos.push(botNozzle);
    for (var vi = 0; vi < 6; vi++) {
      var vang = (vi / 6) * Math.PI * 2;
      var vane = new T.BoxGeometry(0.16, 0.44, 0.76);
      xformGeo(vane, 0, -1.18, 1.58, -0.22, 0, 0);
      vane.rotateY(vang);
      ribGeos.push(vane);
    }
    var ribMesh = new T.Mesh(mergeIndexedGeometries(T, ribGeos), matDarkArmor);
    ribMesh.name = 'ufo_armor_strakes';
    root.add(ribMesh);

    // 4) Recessed ruby-crimson inner beacon lenses + electric-blue bridge viewports & dorsal vents
    var beaconGeos = [];
    for (var j = 0; j < 8; j++) {
      var a2 = (j / 8) * Math.PI * 2 + Math.PI / 8;
      // Recessed ruby-crimson optical lens (seated inside the armored frame!)
      var lens = new T.BoxGeometry(0.66, 0.12, 0.16);
      xformGeo(lens, 0, 0.02, 6.99);
      lens.rotateY(a2);
      colorGeo(T, lens, 0.96, 0.16, 0.24);
      beaconGeos.push(lens);
      // Bright hot ruby-orange inner core strip
      var lensHot = new T.BoxGeometry(0.50, 0.055, 0.12);
      xformGeo(lensHot, 0, 0.02, 7.03);
      lensHot.rotateY(a2);
      colorGeo(T, lensHot, 1.0, 0.56, 0.46);
      beaconGeos.push(lensHot);

      // Electric-blue command bridge viewport glass
      var slit = new T.BoxGeometry(0.64, 0.14, 0.16);
      xformGeo(slit, 0, 1.445, 2.38, -0.28, 0, 0);
      slit.rotateY(a2);
      colorGeo(T, slit, 0.42, 0.90, 1.0);
      beaconGeos.push(slit);

      // Recessed electric-blue dorsal intake glow beneath dark louver slats
      var dVent = new T.BoxGeometry(0.88, 0.08, 0.36);
      xformGeo(dVent, 0, 0.56, 4.72, 0.16, 0, 0);
      dVent.rotateY(a2);
      colorGeo(T, dVent, 0.28, 0.86, 1.0);
      beaconGeos.push(dVent);

      // 8 Glowing ventral thruster vents seated inside underside dark-steel housings
      var vGlow = new T.BoxGeometry(0.74, 0.07, 0.34);
      xformGeo(vGlow, 0, -0.60, 4.88, -0.12, 0, 0);
      vGlow.rotateY((j / 8) * Math.PI * 2);
      colorGeo(T, vGlow, 0.36, 0.90, 1.0);
      beaconGeos.push(vGlow);
    }
    var beaconMesh = new T.Mesh(mergeIndexedGeometries(T, beaconGeos), matBeacon);
    beaconMesh.name = 'ufo_beacons_vents';
    root.add(beaconMesh);

    // 5) Sculpted multi-ring glowing electric-blue/white underside emitter core
    var coreGeos = [];
    var coreInner = new T.CylinderGeometry(1.06, 0.86, 0.18, 28);
    xformGeo(coreInner, 0, -1.36, 0);
    colorGeo(T, coreInner, 0.78, 0.97, 1.0);
    coreGeos.push(coreInner);
    var coreRing = new T.CylinderGeometry(2.42, 2.22, 0.10, 36, 1, true);
    xformGeo(coreRing, 0, -0.94, 0);
    colorGeo(T, coreRing, 0.26, 0.86, 1.0);
    coreGeos.push(coreRing);
    var coreMesh = new T.Mesh(mergeIndexedGeometries(T, coreGeos), matCore);
    coreMesh.name = 'ufo_emitter_core';
    root.add(coreMesh);

    // 6) Outer translucent electric-blue tractor beam cone (hidden unless beaming)
    var beamGeo = new T.CylinderGeometry(1.12, 4.55, 1.0, 28, 1, true);
    beamGeo.translate(0, -0.5, 0);
    var beamMesh = new T.Mesh(beamGeo, matBeam);
    beamMesh.name = 'ufo_tractor_beam';
    beamMesh.position.y = -1.34;
    beamMesh.visible = false;
    root.add(beamMesh);

    // 7) Bright white-blue inner plasma core + 4 glowing concentric focus rings (1 draw call)
    var innerGeos = [];
    var innerCone = new T.CylinderGeometry(0.42, 1.72, 1.0, 20, 1, true);
    innerCone.translate(0, -0.5, 0);
    innerGeos.push(innerCone);
    var ringFracs = [0.16, 0.40, 0.64, 0.86];
    for (var ri = 0; ri < ringFracs.length; ri++) {
      var rf = ringFracs[ri];
      var rad = 1.12 + (4.55 - 1.12) * rf;
      var fRing = new T.CylinderGeometry(rad * 1.03, rad * 0.96, 0.036, 28, 1, true);
      fRing.translate(0, -rf, 0);
      innerGeos.push(fRing);
    }
    var beamInnerMesh = new T.Mesh(mergeIndexedGeometries(T, innerGeos), matBeamInner);
    beamInnerMesh.name = 'ufo_tractor_beam_inner';
    beamInnerMesh.position.y = -1.34;
    beamInnerMesh.visible = false;
    root.add(beamInnerMesh);

    return {
      group: root,
      beaconMat: matBeacon,
      coreMat: matCore,
      beamMesh: beamMesh,
      beamMat: matBeam,
      beamInnerMesh: beamInnerMesh,
      beamInnerMat: matBeamInner
    };
  }

  /* ===================== 2. 4K UHD VOIDCLAD BRONZE BATTLE DRONE SCULPT (9 DRAW CALLS) ===================== */
  function buildDroneMesh(T) {
    var root = new T.Group();
    root.name = 'glx_voidclad_drone';

    var dronePair = getAtlasPair(T, 'drone');
    var ufoPair = getAtlasPair(T, 'ufo');

    var matBronze = new T.MeshPhongMaterial({
      map: dronePair.map,
      bumpMap: dronePair.bumpMap,
      bumpScale: 0.040,
      color: 0xffffff,
      specular: 0xffe8ae,
      shininess: 116,
      vertexColors: true
    });
    var matGoldNode = new T.MeshPhongMaterial({
      map: dronePair.map,
      bumpMap: dronePair.bumpMap,
      bumpScale: 0.022,
      color: 0xffe8a6,
      specular: 0xfff8dc,
      shininess: 142,
      vertexColors: true
    });
    var matDarkIron = new T.MeshPhongMaterial({
      map: ufoPair.map,
      bumpMap: ufoPair.bumpMap,
      bumpScale: 0.032,
      color: 0x525b68,
      specular: 0x9eb8d6,
      shininess: 86,
      vertexColors: true
    });
    var matWeaponSteel = new T.MeshPhongMaterial({
      map: dronePair.map,
      bumpMap: dronePair.bumpMap,
      bumpScale: 0.026,
      color: 0xd4be9a,
      specular: 0xffeec6,
      shininess: 118,
      vertexColors: true
    });
    var matHover = new T.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: T.DoubleSide
    });
    var matDomeGlow = new T.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true
    });
    var matLanceBeam = new T.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });

    // 1) Heavy chamfered octagonal dark-iron base fender skirt + 8 corner bumper brackets + 6 radial hover vanes
    var baseGeos = [];
    var basePts = [
      new T.Vector2(0.43, 0.00),
      new T.Vector2(0.71, 0.00),
      new T.Vector2(0.74, 0.05),
      new T.Vector2(0.72, 0.13),
      new T.Vector2(0.65, 0.19),
      new T.Vector2(0.43, 0.19),
      new T.Vector2(0.43, 0.055)
    ];
    var baseFender = new T.LatheGeometry(basePts, 8);
    baseFender.rotateY(Math.PI / 8);
    baseFender.computeVertexNormals();
    baseGeos.push(baseFender);

    for (var bi = 0; bi < 8; bi++) {
      var ba = (bi / 8) * Math.PI * 2;
      var bumper = new T.BoxGeometry(0.115, 0.135, 0.115);
      xformGeo(bumper, 0, 0.075, 0.70);
      bumper.rotateY(ba);
      baseGeos.push(bumper);
    }
    // 6 dark-iron radial hover emitter vanes across the underside thruster bay
    for (var hvi = 0; hvi < 6; hvi++) {
      var hva = (hvi / 6) * Math.PI * 2;
      var hVane = new T.BoxGeometry(0.036, 0.028, 0.36);
      xformGeo(hVane, 0, 0.018, 0.25);
      hVane.rotateY(hva);
      baseGeos.push(hVane);
    }
    var baseGeoMerged = mergeIndexedGeometries(T, baseGeos);
    aoGeo(T, baseGeoMerged, function (x, y, z) {
      if (y < 0.035) return 0.68;
      if (y > 0.13) return 1.08;
      return 0.94;
    });
    var baseMesh = new T.Mesh(baseGeoMerged, matDarkIron);
    baseMesh.name = 'drone_base_fender';
    root.add(baseMesh);

    // 2) Multi-ring glowing pale-blue/white circular underside hover thruster
    var hoverGeos = [];
    var hoverOuter = new T.CylinderGeometry(0.41, 0.37, 0.032, 24);
    xformGeo(hoverOuter, 0, 0.042, 0);
    colorGeo(T, hoverOuter, 0.48, 0.88, 1.0);
    hoverGeos.push(hoverOuter);
    var hoverMid = new T.CylinderGeometry(0.29, 0.24, 0.036, 20);
    xformGeo(hoverMid, 0, 0.034, 0);
    colorGeo(T, hoverMid, 0.82, 0.96, 1.0);
    hoverGeos.push(hoverMid);
    var hoverCore = new T.CylinderGeometry(0.15, 0.11, 0.040, 16);
    xformGeo(hoverCore, 0, 0.028, 0);
    colorGeo(T, hoverCore, 0.98, 1.0, 1.0);
    hoverGeos.push(hoverCore);
    // Permanent energized electric-blue muzzle-core ring inside the 5-fin energy lance
    var lanceMuzzleRing = new T.CylinderGeometry(0.032, 0.026, 0.022, 14);
    xformGeo(lanceMuzzleRing, 0.22, 1.235, 1.182, Math.PI / 2, 0, 0);
    colorGeo(T, lanceMuzzleRing, 0.34, 0.86, 1.0);
    hoverGeos.push(lanceMuzzleRing);
    var lanceMuzzleDot = new T.SphereGeometry(0.017, 8, 6);
    xformGeo(lanceMuzzleDot, 0.22, 1.235, 1.192);
    colorGeo(T, lanceMuzzleDot, 0.88, 0.98, 1.0);
    hoverGeos.push(lanceMuzzleDot);
    var hoverMesh = new T.Mesh(mergeIndexedGeometries(T, hoverGeos), matHover);
    hoverMesh.name = 'drone_hover_thruster';
    root.add(hoverMesh);

    // 3) Beveled octagonal hammered antique-bronze lower armor hull + 8 corner ribs + 3-tier horizontal bronze neck rings
    var hullGeos = [];
    var skirtPts = [
      new T.Vector2(0.01, 0.16),
      new T.Vector2(0.635, 0.16),
      new T.Vector2(0.615, 0.24),
      new T.Vector2(0.570, 0.48),
      new T.Vector2(0.512, 0.78),
      new T.Vector2(0.452, 1.07),
      new T.Vector2(0.415, 1.11),
      new T.Vector2(0.01, 1.11)
    ];
    var mainSkirt = new T.LatheGeometry(skirtPts, 8);
    mainSkirt.rotateY(Math.PI / 8);
    mainSkirt.computeVertexNormals();
    hullGeos.push(mainSkirt);

    for (var ri = 0; ri < 8; ri++) {
      var ra = (ri / 8) * Math.PI * 2;
      var rib = new T.BoxGeometry(0.076, 0.92, 0.076);
      xformGeo(rib, 0, 0.63, 0.542, -0.19, 0, 0);
      rib.rotateY(ra);
      hullGeos.push(rib);
    }

    // Crisp bronze waist bevel & upper shoulder rim cap + 3-tier horizontal burnished-bronze neck rings
    var waistLip = new T.CylinderGeometry(0.458, 0.468, 0.036, 24);
    xformGeo(waistLip, 0, 1.10, 0);
    hullGeos.push(waistLip);
    var shoulderCap = new T.CylinderGeometry(0.448, 0.464, 0.044, 28);
    xformGeo(shoulderCap, 0, 1.372, 0);
    hullGeos.push(shoulderCap);

    var neckRings = [
      { y: 1.452, r: 0.452 },
      { y: 1.542, r: 0.436 },
      { y: 1.632, r: 0.420 }
    ];
    for (var ni = 0; ni < neckRings.length; ni++) {
      var nr = neckRings[ni];
      var nRing = new T.CylinderGeometry(nr.r, nr.r + 0.014, 0.040, 28);
      xformGeo(nRing, 0, nr.y, 0);
      hullGeos.push(nRing);
    }
    var droneHullMerged = mergeIndexedGeometries(T, hullGeos);
    aoGeo(T, droneHullMerged, function (x, y, z) {
      var ao = 1.0;
      if (y < 0.28) ao *= 0.68 + 0.32 * ((y - 0.16) / 0.12);
      if (y > 1.03 && y < 1.12) ao *= 0.76;
      if (y > 1.38) {
        var ringMod = ((y - 1.43) % 0.09 + 0.09) % 0.09;
        ao *= (ringMod < 0.022 ? 0.74 : 1.06);
      }
      return ao;
    });
    var hullMesh = new T.Mesh(droneHullMerged, matBronze);
    hullMesh.name = 'drone_bronze_hull';
    root.add(hullMesh);

    // 4) 32 Two-stage beveled hexagonal faceted burnished-gold power-cell nodes (4 tiers x 8 octagonal faces)
    var nodeGeos = [];
    var collarGeos = [];
    var tiers = [
      { y: 0.30, r: 0.576 },
      { y: 0.52, r: 0.534 },
      { y: 0.74, r: 0.492 },
      { y: 0.95, r: 0.452 }
    ];
    for (var ti = 0; ti < tiers.length; ti++) {
      for (var si = 0; si < 8; si++) {
        var sa = (si / 8) * Math.PI * 2 + Math.PI / 8;
        // Dark-iron recessed hexagonal collar
        var collar = new T.CylinderGeometry(0.082, 0.086, 0.036, 6);
        xformGeo(collar, 0, tiers[ti].y, tiers[ti].r - 0.004, Math.PI / 2 - 0.19, 0, 0);
        collar.rotateY(sa);
        collarGeos.push(collar);

        // Two-stage faceted hexagonal burnished-gold dome node (base + gleaming chamfered crown)
        var nodeBase = new T.CylinderGeometry(0.056, 0.070, 0.048, 6);
        xformGeo(nodeBase, 0, tiers[ti].y, tiers[ti].r + 0.016, Math.PI / 2 - 0.19, 0, 0);
        nodeBase.rotateY(sa);
        nodeGeos.push(nodeBase);

        var nodeCrown = new T.CylinderGeometry(0.034, 0.055, 0.032, 6);
        xformGeo(nodeCrown, 0, tiers[ti].y + 0.008, tiers[ti].r + 0.048, Math.PI / 2 - 0.19, 0, 0);
        nodeCrown.rotateY(sa);
        nodeGeos.push(nodeCrown);
      }
    }
    var nodeMesh = new T.Mesh(mergeIndexedGeometries(T, nodeGeos), matGoldNode);
    nodeMesh.name = 'drone_power_nodes';
    root.add(nodeMesh);

    // 5) Dark-iron node collars + 24-slat sculpted shoulder armor band + precision ball-socket joints
    //    + deeply recessed dark-steel neck core & 12 vertical struts
    var shoulderCore = new T.CylinderGeometry(0.412, 0.432, 0.27, 24);
    xformGeo(shoulderCore, 0, 1.235, 0);
    collarGeos.push(shoulderCore);

    for (var sli = 0; sli < 24; sli++) {
      var sla = (sli / 24) * Math.PI * 2;
      var slat = new T.BoxGeometry(0.050, 0.245, 0.058);
      xformGeo(slat, 0, 1.235, 0.436);
      slat.rotateY(sla);
      collarGeos.push(slat);
    }

    // Precision armored front ball-socket housings (+Z forward)
    var sockPlateR = new T.BoxGeometry(0.21, 0.21, 0.12);
    xformGeo(sockPlateR, 0.21, 1.235, 0.39, 0, 0.32, 0);
    collarGeos.push(sockPlateR);
    var sockRingR = new T.CylinderGeometry(0.095, 0.105, 0.05, 14);
    xformGeo(sockRingR, 0.22, 1.235, 0.445, Math.PI / 2, 0, 0);
    collarGeos.push(sockRingR);
    var podR = new T.SphereGeometry(0.082, 14, 10);
    xformGeo(podR, 0.22, 1.235, 0.46);
    collarGeos.push(podR);

    var sockPlateL = new T.BoxGeometry(0.21, 0.21, 0.12);
    xformGeo(sockPlateL, -0.21, 1.235, 0.39, 0, -0.32, 0);
    collarGeos.push(sockPlateL);
    var sockRingL = new T.CylinderGeometry(0.095, 0.105, 0.05, 14);
    xformGeo(sockRingL, -0.22, 1.235, 0.445, Math.PI / 2, 0, 0);
    collarGeos.push(sockRingL);
    var podL = new T.SphereGeometry(0.082, 14, 10);
    xformGeo(podL, -0.22, 1.235, 0.46);
    collarGeos.push(podL);

    // Deeply recessed dark-steel neck core + 12 crisp vertical struts between the 3 bronze neck rings
    var neckCore = new T.CylinderGeometry(0.285, 0.305, 0.28, 24);
    xformGeo(neckCore, 0, 1.535, 0);
    collarGeos.push(neckCore);
    for (var sti = 0; sti < 12; sti++) {
      var sta = (sti / 12) * Math.PI * 2 + Math.PI / 12;
      var strut = new T.BoxGeometry(0.028, 0.265, 0.052);
      xformGeo(strut, 0, 1.535, 0.378);
      strut.rotateY(sta);
      collarGeos.push(strut);
    }

    var ironMerged = mergeIndexedGeometries(T, collarGeos);
    aoGeo(T, ironMerged, function (x, y, z) {
      var r = Math.hypot(x, z);
      if (y > 1.37 && r < 0.34) return 0.42;
      if (y > 1.09 && y < 1.37 && r < 0.435) return 0.64;
      if (y < 1.06) return 0.66;
      return 1.02;
    });
    var ironMesh = new T.Mesh(ironMerged, matDarkIron);
    ironMesh.name = 'drone_shoulder_neck_iron';
    root.add(ironMesh);

    // 6) Precision weapon & manipulator arms (1 draw call)
    // Right (+X): 5-fin energy lance with twin emitter rails & flared muzzle
    // Left (-X): Telescopic bronze rod, hydraulic wrist & sharper 3-prong articulated claw
    var armGeos = [];
    var lanceBase = new T.CylinderGeometry(0.038, 0.046, 0.24, 14);
    xformGeo(lanceBase, 0.22, 1.235, 0.56, Math.PI / 2, 0, 0);
    armGeos.push(lanceBase);
    var lanceShaft = new T.CylinderGeometry(0.022, 0.032, 0.54, 14);
    xformGeo(lanceShaft, 0.22, 1.235, 0.86, Math.PI / 2, 0, 0);
    armGeos.push(lanceShaft);
    // 5 thin precision radial cooling fins
    for (var fi = 0; fi < 5; fi++) {
      var fRad = 0.068 - fi * 0.0055;
      var cFin = new T.CylinderGeometry(fRad, fRad, 0.018, 16);
      xformGeo(cFin, 0.22, 1.235, 0.62 + fi * 0.095, Math.PI / 2, 0, 0);
      armGeos.push(cFin);
    }
    var muzzle = new T.CylinderGeometry(0.046, 0.026, 0.10, 14);
    xformGeo(muzzle, 0.22, 1.235, 1.14, Math.PI / 2, 0, 0);
    armGeos.push(muzzle);
    for (var gri = -1; gri <= 1; gri += 2) {
      var rail = new T.BoxGeometry(0.012, 0.014, 0.48);
      xformGeo(rail, 0.22 + gri * 0.040, 1.235, 0.84);
      armGeos.push(rail);
    }

    // Left telescopic bronze rod + hydraulic collar rings + sharper 3-prong articulated pincer claw
    var clawUpper = new T.CylinderGeometry(0.034, 0.044, 0.28, 14);
    xformGeo(clawUpper, -0.22, 1.235, 0.57, Math.PI / 2, 0, 0);
    armGeos.push(clawUpper);
    var clawCollar = new T.CylinderGeometry(0.048, 0.048, 0.036, 12);
    xformGeo(clawCollar, -0.22, 1.235, 0.70, Math.PI / 2, 0, 0);
    armGeos.push(clawCollar);
    var clawLower = new T.CylinderGeometry(0.026, 0.032, 0.28, 14);
    xformGeo(clawLower, -0.22, 1.235, 0.81, Math.PI / 2, 0, 0);
    armGeos.push(clawLower);
    var clawWrist = new T.CylinderGeometry(0.062, 0.044, 0.088, 10);
    xformGeo(clawWrist, -0.22, 1.235, 0.97, Math.PI / 2, 0, 0);
    armGeos.push(clawWrist);
    for (var pi = 0; pi < 3; pi++) {
      var pa = (pi / 3) * Math.PI * 2 + Math.PI / 6;
      var cx = Math.cos(pa), cy = Math.sin(pa);
      var seg1 = new T.BoxGeometry(0.022, 0.024, 0.12);
      xformGeo(seg1, -0.22 + cx * 0.060, 1.235 + cy * 0.060, 1.05, -cy * 0.24, cx * 0.24, pa);
      armGeos.push(seg1);
      var seg2 = new T.BoxGeometry(0.015, 0.018, 0.105);
      xformGeo(seg2, -0.22 + cx * 0.052, 1.235 + cy * 0.052, 1.15, cy * 0.32, -cx * 0.32, pa);
      armGeos.push(seg2);
    }
    var weaponMesh = new T.Mesh(mergeIndexedGeometries(T, armGeos), matWeaponSteel);
    weaponMesh.name = 'drone_weapons';
    root.add(weaponMesh);

    // 7..8) Rotating Dome Turret Group (pivot at y = 1.66)
    var domePivot = new T.Group();
    domePivot.name = 'drone_dome_pivot';
    domePivot.position.y = 1.66;
    root.add(domePivot);

    // 7) Smooth 32-seg rounded burnished-bronze dome + sleek raised dorsal crest
    //    + precision-machined concentric telescoping optic stalk with 3 metallic focus rings & flared lens hood
    //    + twin angled beacon cages
    var domeGeos = [];
    var domePts = [
      new T.Vector2(0.01, 0.00),
      new T.Vector2(0.418, 0.00),
      new T.Vector2(0.428, 0.052),
      new T.Vector2(0.408, 0.13),
      new T.Vector2(0.378, 0.22),
      new T.Vector2(0.322, 0.312),
      new T.Vector2(0.242, 0.388),
      new T.Vector2(0.136, 0.438),
      new T.Vector2(0.01, 0.458)
    ];
    var domeMain = new T.LatheGeometry(domePts, 32);
    domeMain.computeVertexNormals();
    domeGeos.push(domeMain);

    // Sleek beveled dorsal armored crest along top-rear of dome
    var crest = new T.BoxGeometry(0.092, 0.076, 0.44);
    xformGeo(crest, 0, 0.426, -0.04, -0.14, 0, 0);
    domeGeos.push(crest);

    // Recessed armored brow socket housing (rounded cylinder instead of boxy block!)
    var brow = new T.CylinderGeometry(0.072, 0.088, 0.16, 16);
    xformGeo(brow, 0, 0.20, 0.37, Math.PI / 2, 0, 0);
    domeGeos.push(brow);

    // Precision telescoping optic stalk + 3 crisp metallic focus collars + flared concentric armored lens hood
    var stalk = new T.CylinderGeometry(0.022, 0.032, 0.32, 14);
    xformGeo(stalk, 0, 0.20, 0.54, Math.PI / 2, 0, 0);
    domeGeos.push(stalk);
    for (var oci = 0; oci < 3; oci++) {
      var oRad = 0.052 - oci * 0.004;
      var oCollar = new T.CylinderGeometry(oRad, oRad, 0.016, 16);
      xformGeo(oCollar, 0, 0.20, 0.46 + oci * 0.075, Math.PI / 2, 0, 0);
      domeGeos.push(oCollar);
    }
    // Flared hollow-rim armored optical hood (LatheGeometry so it looks precision-machined!)
    var hoodPts = [
      new T.Vector2(0.026, 0.00),
      new T.Vector2(0.068, 0.03),
      new T.Vector2(0.088, 0.095),
      new T.Vector2(0.082, 0.125),
      new T.Vector2(0.064, 0.125),
      new T.Vector2(0.056, 0.075)
    ];
    var hoodGeo = new T.LatheGeometry(hoodPts, 20);
    xformGeo(hoodGeo, 0, 0.20, 0.65, Math.PI / 2, 0, 0);
    domeGeos.push(hoodGeo);

    // Twin angled top signal beacon cages with protective collar rings & 4 vertical struts each!
    for (var bSide = -1; bSide <= 1; bSide += 2) {
      var bTilt = -bSide * 0.56;
      var bPod = new T.CylinderGeometry(0.044, 0.056, 0.11, 12);
      xformGeo(bPod, bSide * 0.31, 0.30, 0.02, 0, 0, bTilt);
      domeGeos.push(bPod);
      var bBaseRing = new T.CylinderGeometry(0.050, 0.050, 0.018, 14);
      xformGeo(bBaseRing, bSide * 0.348, 0.348, 0.02, 0, 0, bTilt);
      domeGeos.push(bBaseRing);
      var bTopRing = new T.CylinderGeometry(0.044, 0.044, 0.016, 14);
      xformGeo(bTopRing, bSide * 0.392, 0.402, 0.02, 0, 0, bTilt);
      domeGeos.push(bTopRing);
      for (var cbi = 0; cbi < 4; cbi++) {
        var cba = (cbi / 4) * Math.PI * 2 + Math.PI / 4;
        var bar = new T.BoxGeometry(0.010, 0.095, 0.010);
        xformGeo(bar, Math.cos(cba) * 0.043, 0.048, Math.sin(cba) * 0.043);
        bar.rotateZ(bTilt);
        bar.translate(bSide * 0.345, 0.344, 0.02);
        domeGeos.push(bar);
      }
    }

    var domeMerged = mergeIndexedGeometries(T, domeGeos);
    aoGeo(T, domeMerged, function (x, y, z) {
      if (y < 0.055) return 0.72;
      if (y > 0.34 && Math.abs(x) < 0.24) return 1.09;
      return 1.0;
    });
    var domeMesh = new T.Mesh(domeMerged, matBronze);
    domeMesh.name = 'drone_dome_turret';
    domePivot.add(domeMesh);

    // 8) Deep recessed concentric glowing electric-blue/white-core optical iris + twin warm golden-white top beacons
    var glowGeos = [];
    // Outer deep electric-blue optical iris ring
    var irisOuter = new T.CylinderGeometry(0.062, 0.056, 0.022, 20);
    xformGeo(irisOuter, 0, 0.20, 0.740, Math.PI / 2, 0, 0);
    colorGeo(T, irisOuter, 0.14, 0.58, 1.0);
    glowGeos.push(irisOuter);
    // Dark cobalt contrast aperture ring
    var irisAperture = new T.CylinderGeometry(0.046, 0.044, 0.024, 18);
    xformGeo(irisAperture, 0, 0.20, 0.748, Math.PI / 2, 0, 0);
    colorGeo(T, irisAperture, 0.05, 0.18, 0.44);
    glowGeos.push(irisAperture);
    // Concentric glowing cyan-white inner pupil ring
    var irisPupilRing = new T.CylinderGeometry(0.033, 0.031, 0.024, 16);
    xformGeo(irisPupilRing, 0, 0.20, 0.756, Math.PI / 2, 0, 0);
    colorGeo(T, irisPupilRing, 0.56, 0.94, 1.0);
    glowGeos.push(irisPupilRing);
    // Razor-bright ice-white focal lens core
    var irisCore = new T.SphereGeometry(0.017, 10, 8);
    xformGeo(irisCore, 0, 0.20, 0.768, 0, 0, 0, 1.0, 1.0, 0.5);
    colorGeo(T, irisCore, 0.96, 1.0, 1.0);
    glowGeos.push(irisCore);

    // Twin angled warm golden-white pulsing top signal beacons
    var topL = new T.CylinderGeometry(0.036, 0.042, 0.095, 12);
    xformGeo(topL, -0.370, 0.372, 0.02, 0, 0, 0.56);
    colorGeo(T, topL, 1.0, 0.90, 0.64);
    glowGeos.push(topL);
    var topCapL = new T.SphereGeometry(0.036, 10, 8);
    xformGeo(topCapL, -0.396, 0.412, 0.02);
    colorGeo(T, topCapL, 1.0, 0.98, 0.86);
    glowGeos.push(topCapL);

    var topR = new T.CylinderGeometry(0.036, 0.042, 0.095, 12);
    xformGeo(topR, 0.370, 0.372, 0.02, 0, 0, -0.56);
    colorGeo(T, topR, 1.0, 0.90, 0.64);
    glowGeos.push(topR);
    var topCapR = new T.SphereGeometry(0.036, 10, 8);
    xformGeo(topCapR, 0.396, 0.412, 0.02);
    colorGeo(T, topCapR, 1.0, 0.98, 0.86);
    glowGeos.push(topCapR);

    var glowMesh = new T.Mesh(mergeIndexedGeometries(T, glowGeos), matDomeGlow);
    glowMesh.name = 'drone_dome_glow';
    domePivot.add(glowMesh);

    // 9) Live electric-blue/white-core plasma lance beam & glowing muzzle core (flashes when firing!)
    var beamGeos = [];
    var muzCore = new T.SphereGeometry(0.036, 10, 8);
    xformGeo(muzCore, 0.22, 1.235, 1.19);
    colorGeo(T, muzCore, 0.88, 0.98, 1.0);
    beamGeos.push(muzCore);
    var beamOuter = new T.CylinderGeometry(0.034, 0.046, 2.2, 10);
    xformGeo(beamOuter, 0.22, 1.235, 2.28, Math.PI / 2, 0, 0);
    colorGeo(T, beamOuter, 0.22, 0.76, 1.0);
    beamGeos.push(beamOuter);
    var beamCore = new T.CylinderGeometry(0.015, 0.020, 2.24, 8);
    xformGeo(beamCore, 0.22, 1.235, 2.28, Math.PI / 2, 0, 0);
    colorGeo(T, beamCore, 0.94, 0.99, 1.0);
    beamGeos.push(beamCore);
    var lanceBeamMesh = new T.Mesh(mergeIndexedGeometries(T, beamGeos), matLanceBeam);
    lanceBeamMesh.name = 'drone_lance_beam';
    lanceBeamMesh.visible = false;
    root.add(lanceBeamMesh);

    return {
      group: root,
      domePivot: domePivot,
      armorMat: matBronze,
      glowMat: matDomeGlow,
      hoverMat: matHover,
      nodeMat: matGoldNode,
      lanceBeamMesh: lanceBeamMesh,
      lanceBeamMat: matLanceBeam
    };
  }

  /* ===================== WORLD HELPERS ===================== */
  function getGLEN() { return WIN.GLEN || null; }

  function isNightNow() {
    var g = getGLEN();
    if (g && typeof g.isNight === 'boolean') return g.isNight;
    return false;
  }

  function isPlaying() {
    var g = getGLEN();
    if (!g) return false;
    return !!g.started && !g.paused;
  }

  function isNoMobs() {
    var g = getGLEN();
    if (g && g.SET && g.SET.noMobs) return true;
    try { if (typeof SET !== 'undefined' && SET && SET.noMobs) return true; } catch (_) {}
    return false;
  }

  function getPlayerPos() {
    var g = getGLEN();
    if (g && g.P && typeof g.P.x === 'number') return g.P;
    if (typeof WIN.P === 'object' && WIN.P && typeof WIN.P.x === 'number') return WIN.P;
    return null;
  }

  function getGroundY(x, z, fallbackY) {
    var g = getGLEN();
    var bx = Math.floor(x), bz = Math.floor(z);
    if (g && typeof g.getB === 'function' && g.T) {
      var AIR = g.T.AIR || 0;
      var WATER = g.T.WATER;
      for (var y = 110; y >= 1; y--) {
        var b = g.getB(bx, y, bz);
        if (b !== AIR && b !== WATER) return y + 1;
      }
    }
    if (typeof WIN.skyTop === 'function') {
      try {
        var sy = WIN.skyTop(bx, bz);
        if (sy > 0) return sy;
      } catch (_) {}
    }
    return typeof fallbackY === 'number' ? fallbackY : 20;
  }

  function isNearCastle(x, z) {
    var castles = WIN.g9castles;
    if (Array.isArray(castles)) {
      for (var i = 0; i < castles.length; i++) {
        var c = castles[i];
        if (!c) continue;
        var cx = typeof c[1] === 'number' ? c[1] : (typeof c.x === 'number' ? c.x : null);
        var cz = typeof c[2] === 'number' ? c[2] : (typeof c.z === 'number' ? c.z : null);
        if (cx !== null && cz !== null) {
          var dx = x - cx, dz = z - cz;
          if (dx * dx + dz * dz < 30 * 30) return true;
        }
      }
    }
    var avoid = WIN.castleAvoid;
    if (Array.isArray(avoid)) {
      for (var j = 0; j < avoid.length; j++) {
        var a = avoid[j];
        if (a && x >= a.x0 - 16 && x <= a.x1 + 16 && z >= a.z0 - 16 && z <= a.z1 + 16) return true;
      }
    }
    return false;
  }

  function showToast(msg) {
    try { if (typeof WIN.toast === 'function') WIN.toast(msg); } catch (_) {}
  }

  /* ===================== ELECTRIC-BLUE PLASMA BOLT POOL (ZERO PER-FRAME ALLOCATIONS) ===================== */
  function ensureBoltPool(T, sc) {
    if (state.bolts.length) return;
    var outerGeo = new T.CylinderGeometry(0.052, 0.052, 1.55, 6);
    outerGeo.rotateX(Math.PI / 2);
    colorGeo(T, outerGeo, 0.24, 0.78, 1.0);
    var coreGeo = new T.CylinderGeometry(0.022, 0.022, 1.62, 6);
    coreGeo.rotateX(Math.PI / 2);
    colorGeo(T, coreGeo, 0.94, 0.99, 1.0);
    var geo = mergeIndexedGeometries(T, [outerGeo, coreGeo]);
    var mat = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
    for (var i = 0; i < MAX_BOLTS; i++) {
      var m = new T.Mesh(geo, mat);
      m.name = 'glx_drone_bolt_' + i;
      m.visible = false;
      sc.add(m);
      state.bolts.push({
        active: false,
        mesh: m,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        life: 0
      });
    }
  }

  function fireBolt(drone, px, py, pz) {
    var T = WIN.THREE;
    if (!T || !state.scene) return false;
    ensureBoltPool(T, state.scene);
    var slot = null;
    for (var i = 0; i < state.bolts.length; i++) {
      if (!state.bolts[i].active) { slot = state.bolts[i]; break; }
    }
    if (!slot) return false;

    var sx = drone.x + Math.sin(drone.yaw) * 1.18 + Math.cos(drone.yaw) * 0.22;
    var sy = drone.y + 1.235;
    var sz = drone.z + Math.cos(drone.yaw) * 1.18 - Math.sin(drone.yaw) * 0.22;
    var dx = px - sx, dy = (py + 1.15) - sy, dz = pz - sz;
    var dist = Math.hypot(dx, dy, dz) || 1;
    var speed = 15.0;

    slot.active = true;
    slot.x = sx; slot.y = sy; slot.z = sz;
    slot.vx = (dx / dist) * speed;
    slot.vy = (dy / dist) * speed;
    slot.vz = (dz / dist) * speed;
    slot.life = 2.6;
    slot.mesh.position.set(sx, sy, sz);
    slot.mesh.lookAt(px, py + 1.15, pz);
    slot.mesh.visible = true;

    drone.beamFlashT = 0.24;
    if (drone.lanceBeamMesh) drone.lanceBeamMesh.visible = true;

    emitEvent('glx:drone-fire', { x: sx, y: sy, z: sz });
    return true;
  }

  /* ===================== SPAWN & LIFECYCLE ===================== */
  function spawnDroneAt(x, y, z, force) {
    var T = WIN.THREE;
    if (!T || !state.scene) return null;
    if (!force && state.drones.length >= MAX_DRONES) return null;
    if (!force && isNearCastle(x, z)) return null;

    var gy = typeof y === 'number' ? y : getGroundY(x, z, 20);
    var built = buildDroneMesh(T);
    built.group.position.set(x, gy, z);
    state.scene.add(built.group);

    var rec = {
      id: ++state.totalDronesSpawned,
      kind: 'voidclad_drone',
      x: x, y: gy, z: z,
      yaw: 0,
      domeYaw: 0,
      hp: 18,
      maxHp: 18,
      fireCd: 1.8 + Math.random() * 1.4,
      voiceCd: 0,
      acquired: false,
      flashT: 0,
      beamFlashT: 0,
      frozen: false,
      age: 0,
      group: built.group,
      domePivot: built.domePivot,
      armorMat: built.armorMat,
      glowMat: built.glowMat,
      hoverMat: built.hoverMat,
      nodeMat: built.nodeMat,
      lanceBeamMesh: built.lanceBeamMesh,
      lanceBeamMat: built.lanceBeamMat
    };
    state.drones.push(rec);
    return rec;
  }

  function spawnUfo(opts) {
    var T = WIN.THREE;
    if (!T || !state.scene) return false;
    var force = !!(opts && opts.force);
    if (!force && !isNightNow()) return false;
    if (state.ufo) return false;

    var P = getPlayerPos();
    var px = P ? P.x : 0;
    var py = P ? P.y : 20;
    var pz = P ? P.z : 0;

    var sx = px + 44, sz = pz + 24;
    for (var tries = 0; tries < 8; tries++) {
      var ang = Math.random() * Math.PI * 2;
      var dist = 36 + Math.random() * 24;
      var cx = px + Math.cos(ang) * dist;
      var cz = pz + Math.sin(ang) * dist;
      if (!isNearCastle(cx, cz)) { sx = cx; sz = cz; break; }
    }
    var groundY = getGroundY(sx, sz, py);
    var sy = groundY + 25 + Math.random() * 5;

    var built = buildUfoMesh(T);
    built.group.position.set(sx, sy + 28, sz);
    state.scene.add(built.group);

    state.ufo = {
      state: 'approach',
      forced: force,
      x: sx, y: sy + 28, z: sz,
      targetY: sy,
      orbitAng: Math.atan2(sz - pz, sx - px),
      orbitRadius: 30,
      timer: 0,
      beamed: false,
      beamDrops: 0,
      group: built.group,
      beaconMat: built.beaconMat,
      coreMat: built.coreMat,
      beamMesh: built.beamMesh,
      beamMat: built.beamMat,
      beamInnerMesh: built.beamInnerMesh,
      beamInnerMat: built.beamInnerMat
    };
    state.totalSpawns++;
    emitEvent('glx:ufo-arrive', { x: sx, y: sy, z: sz });
    showToast('A dark Dread Saucer descends from the night sky...');
    return true;
  }

  function removeUfo(reason) {
    if (!state.ufo) return;
    var ux = state.ufo.x, uy = state.ufo.y, uz = state.ufo.z;
    try {
      if (state.ufo.group && state.ufo.group.parent) state.ufo.group.parent.remove(state.ufo.group);
    } catch (_) {}
    state.ufo = null;
    emitEvent('glx:ufo-depart', { reason: reason || 'despawn', x: ux, y: uy, z: uz });
  }

  function defeatDrone(idx) {
    var d = state.drones[idx];
    if (!d) return;
    var dx = d.x, dy = d.y, dz = d.z;
    try {
      if (d.group && d.group.parent) d.group.parent.remove(d.group);
      if (typeof WIN.burst === 'function') WIN.burst(dx, dy + 1.0, dz, 0x45d8ff, 14, 0.9);
      if (typeof WIN.sfx === 'function') WIN.sfx('hit');
    } catch (_) {}
    state.drones.splice(idx, 1);
    state.totalDefeats++;
    emitEvent('glx:drone-defeat', { x: dx, y: dy, z: dz });
    showToast('VoidClad Drone neutralized!');
  }

  function despawnAll(reason) {
    removeUfo(reason || 'despawn');
    for (var i = state.drones.length - 1; i >= 0; i--) {
      var d = state.drones[i];
      try { if (d.group && d.group.parent) d.group.parent.remove(d.group); } catch (_) {}
    }
    state.drones.length = 0;
    for (var j = 0; j < state.bolts.length; j++) {
      state.bolts[j].active = false;
      state.bolts[j].mesh.visible = false;
    }
    try {
      if (WIN.__nightUfoAudio && typeof WIN.__nightUfoAudio.stopTheme === 'function') WIN.__nightUfoAudio.stopTheme();
    } catch (_) {}
  }

  /* ===================== SONIC SCREWDRIVER & PLAYER ATTACK INTEGRATION ===================== */
  function isSonicFrozen(drone) {
    if (drone.frozen) return true;
    var s = WIN.__sonic338;
    if (s && typeof s.isFrozen === 'function') {
      try { if (s.isFrozen(drone)) return true; } catch (_) {}
    }
    return false;
  }

  function handleSonicZap() {
    if (!state.drones.length || !state.camera) return;
    var cam = state.camera;
    var T = WIN.THREE;
    if (!T) return;
    try {
      var cPos = new T.Vector3();
      var cDir = new T.Vector3();
      cam.getWorldPosition(cPos);
      cam.getWorldDirection(cDir);
      cDir.normalize();
      var bestIdx = -1, bestScore = 1e9;
      for (var i = 0; i < state.drones.length; i++) {
        var d = state.drones[i];
        var vx = d.x - cPos.x, vy = (d.y + 1.0) - cPos.y, vz = d.z - cPos.z;
        var proj = vx * cDir.x + vy * cDir.y + vz * cDir.z;
        if (proj < 0.5 || proj > 40) continue;
        var distSq = vx * vx + vy * vy + vz * vz;
        var perp = Math.sqrt(Math.max(0, distSq - proj * proj));
        if (perp > 1.35 + proj * 0.045) continue;
        var score = perp * 2.2 + proj * 0.04;
        if (score < bestScore) { bestScore = score; bestIdx = i; }
      }
      if (bestIdx >= 0) {
        var target = state.drones[bestIdx];
        target.frozen = !target.frozen;
        showToast(target.frozen ? 'VoidClad Drone frozen by Sonic!' : 'VoidClad Drone unfrozen!');
      }
    } catch (_) {}
  }

  function tryHitDroneInFront() {
    if (!state.drones.length) return false;
    var P = getPlayerPos();
    if (!P) return false;
    var yaw = P.yaw || 0, pitch = P.pitch || 0;
    var dx = -Math.sin(yaw) * Math.cos(pitch);
    var dy = Math.sin(pitch);
    var dz = -Math.cos(yaw) * Math.cos(pitch);
    var ox = P.x, oy = P.y + 1.62, oz = P.z;
    var bestIdx = -1, bestT = 4.8;
    for (var i = 0; i < state.drones.length; i++) {
      var d = state.drones[i];
      var vx = d.x - ox, vy = (d.y + 1.0) - oy, vz = d.z - oz;
      var t = vx * dx + vy * dy + vz * dz;
      if (t < 0 || t > bestT) continue;
      var px = ox + dx * t - d.x, py = oy + dy * t - (d.y + 1.0), pz = oz + dz * t - d.z;
      if (Math.hypot(px, py * 0.65, pz) < 1.1) { bestIdx = i; bestT = t; }
    }
    if (bestIdx < 0) return false;
    var hit = state.drones[bestIdx];
    var dmg = 4;
    try { if (typeof WIN.swordDamage === 'function') dmg = Math.max(3, WIN.swordDamage()); } catch (_) {}
    hit.hp -= dmg;
    hit.flashT = 0.22;
    try { if (typeof WIN.sfx === 'function') WIN.sfx('hit'); } catch (_) {}
    try { if (typeof WIN.burst === 'function') WIN.burst(hit.x, hit.y + 1.1, hit.z, 0xffcc55, 7, 0.7); } catch (_) {}
    if (hit.hp <= 0) defeatDrone(bestIdx);
    return true;
  }

  /* ===================== PER-FRAME UPDATE (CALLED FROM RENDER HOOK, ZERO ALLOCATIONS) ===================== */
  function step(dt, nowMs) {
    if (!state.scene) return;
    var night = isNightNow();
    var playing = isPlaying();
    var P = getPlayerPos();

    // Respect Disable mobs setting cleanly
    if (isNoMobs()) {
      if (state.ufo || state.drones.length > 0) despawnAll('noMobs');
      state.wasNight = night;
      return;
    }

    // Fast reliable arrival (~8-12s) when night falls
    if (night && !state.wasNight && state.spawnCooldown > 12) {
      state.spawnCooldown = 8 + Math.random() * 4;
    }

    // Dawn cleanup for non-forced night UFOs
    if (!night && state.wasNight && state.ufo && !state.ufo.forced && state.ufo.state !== 'depart') {
      state.ufo.state = 'depart';
      state.ufo.departReason = 'dawn';
      state.ufo.beamMesh.visible = false;
      state.ufo.beamInnerMesh.visible = false;
    }
    state.wasNight = night;

    // Night-only natural spawning
    if (playing && night && !state.ufo && state.drones.length < MAX_DRONES && P) {
      state.spawnCooldown -= dt;
      if (state.spawnCooldown <= 0) {
        state.spawnCooldown = 36 + Math.random() * 26;
        spawnUfo({ force: false });
      }
    }

    // Update Dread Saucer UFO
    var u = state.ufo;
    if (u) {
      u.timer += dt;
      u.group.rotation.y += dt * 0.62;

      var pulse = 0.76 + 0.24 * Math.sin(nowMs * 0.007);
      u.beaconMat.color.setRGB(pulse, pulse, pulse);
      u.coreMat.color.setRGB(0.82 + 0.18 * pulse, 0.92 + 0.08 * pulse, 1.0);

      var px = P ? P.x : u.x;
      var pz = P ? P.z : u.z;

      if (u.state === 'approach') {
        u.y += (u.targetY - u.y) * Math.min(1, dt * 1.4);
        if (Math.abs(u.y - u.targetY) < 1.2 || u.timer > 5.0) {
          u.state = 'orbit';
          u.timer = 0;
        }
      } else if (u.state === 'orbit') {
        u.orbitAng += dt * 0.22;
        var tx = px + Math.cos(u.orbitAng) * u.orbitRadius;
        var tz = pz + Math.sin(u.orbitAng) * u.orbitRadius;
        u.x += (tx - u.x) * Math.min(1, dt * 1.1);
        u.z += (tz - u.z) * Math.min(1, dt * 1.1);
        var gy = getGroundY(u.x, u.z, u.y - 26);
        u.y += (gy + 25 - u.y) * Math.min(1, dt * 0.9);
        if (u.timer > 6.5 && state.drones.length < MAX_DRONES && !isNearCastle(u.x, u.z)) {
          u.state = 'beaming';
          u.timer = 0;
          u.beamed = false;
        } else if (u.timer > 38) {
          u.state = 'depart';
          u.departReason = 'mission-complete';
        }
      } else if (u.state === 'beaming') {
        var bGround = getGroundY(u.x, u.z, u.y - 25);
        var beamH = Math.max(4, u.y - bGround);
        u.beamMesh.visible = true;
        u.beamMesh.scale.set(1, beamH, 1);
        u.beamMat.opacity = 0.24 + 0.14 * Math.sin(nowMs * 0.014);
        u.beamInnerMesh.visible = true;
        u.beamInnerMesh.scale.set(1, beamH, 1);
        u.beamInnerMat.opacity = 0.36 + 0.22 * Math.sin(nowMs * 0.022);

        if (!u.beamed && u.timer > 1.8) {
          u.beamed = true;
          var toSpawn = Math.min(2, MAX_DRONES - state.drones.length);
          var spawned = 0;
          for (var k = 0; k < toSpawn; k++) {
            var ox = (k === 0 ? -2.2 : 2.2);
            var oz = (k === 0 ? 1.5 : -1.5);
            if (spawnDroneAt(u.x + ox, getGroundY(u.x + ox, u.z + oz, bGround), u.z + oz, u.forced)) spawned++;
          }
          state.totalBeams++;
          u.beamDrops += spawned;
          emitEvent('glx:ufo-beam', { x: u.x, y: bGround, z: u.z, drones: spawned });
          if (spawned > 0) showToast('VoidClad Battle Drone' + (spawned > 1 ? 's' : '') + ' beamed down!');
        }
        if (u.timer > 4.6) {
          u.beamMesh.visible = false;
          u.beamInnerMesh.visible = false;
          u.state = 'orbit';
          u.timer = 0;
          if (u.beamDrops >= 2 || state.drones.length >= MAX_DRONES) {
            u.state = 'depart';
            u.departReason = 'mission-complete';
          }
        }
      } else if (u.state === 'depart') {
        u.beamMesh.visible = false;
        u.beamInnerMesh.visible = false;
        u.y += dt * 16;
        u.x += dt * 8;
        if (u.y > (u.targetY + 55)) {
          removeUfo(u.departReason || 'dawn');
        }
      }
      if (state.ufo) {
        u.group.position.set(u.x, u.y, u.z);
      }
    }

    // Update VoidClad Bronze Battle Drones
    for (var i = state.drones.length - 1; i >= 0; i--) {
      var d = state.drones[i];
      d.age += dt;
      if (d.voiceCd > 0) d.voiceCd -= dt;
      var frozen = isSonicFrozen(d);

      var dp = 0.76 + 0.24 * Math.sin(nowMs * 0.009 + d.id);
      if (d.flashT > 0) {
        d.flashT -= dt;
        d.armorMat.color.setRGB(1.5, 0.85, 0.72);
      } else {
        d.armorMat.color.setRGB(1, 1, 1);
      }
      if (d.beamFlashT > 0) {
        d.beamFlashT -= dt;
        if (d.lanceBeamMesh) {
          d.lanceBeamMesh.visible = d.beamFlashT > 0;
          d.lanceBeamMat.opacity = Math.min(0.95, d.beamFlashT * 4.5);
        }
      }
      if (frozen) {
        d.glowMat.color.setRGB(0.42, 0.92 * dp, 1.0);
      } else {
        d.glowMat.color.setRGB(dp, dp, dp);
      }
      d.hoverMat.color.setRGB(0.84 + 0.16 * dp, 0.94 + 0.06 * dp, 1.0);

      if (P) {
        var dx = P.x - d.x, dz = P.z - d.z;
        var dist = Math.hypot(dx, dz);
        if (dist > 95) {
          try { if (d.group.parent) d.group.parent.remove(d.group); } catch (_) {}
          state.drones.splice(i, 1);
          continue;
        }
        var targetYaw = Math.atan2(dx, dz);
        var hoverBob = 0;
        if (!frozen) {
          // Emit glx:drone-voice alert when first acquiring/locking onto player (6s cooldown per drone)
          if (playing && dist < 32 && d.voiceCd <= 0 && !d.acquired) {
            d.acquired = true;
            d.voiceCd = 6.0;
            emitEvent('glx:drone-voice', { pattern: 'alert', x: d.x, y: d.y, z: d.z });
          } else if (dist > 38) {
            d.acquired = false;
          }

          var diff = Math.atan2(Math.sin(targetYaw - d.yaw), Math.cos(targetYaw - d.yaw));
          d.yaw += diff * Math.min(1, dt * 2.6);
          d.domeYaw = diff * 0.65;

          if (dist > 7.5) {
            var stepDist = Math.min(dist - 7.0, dt * 2.75);
            var nx = d.x + (dx / (dist || 1)) * stepDist;
            var nz = d.z + (dz / (dist || 1)) * stepDist;
            if (!isNearCastle(nx, nz)) {
              d.x = nx; d.z = nz;
            }
          }
          var ty = getGroundY(d.x, d.z, d.y);
          d.y += (ty - d.y) * Math.min(1, dt * 6.0);
          hoverBob = 0.06 + 0.04 * Math.sin(nowMs * 0.0055 + d.id);

          d.fireCd -= dt;
          if (d.fireCd <= 0 && dist < 28 && dist > 3.5 && playing) {
            d.fireCd = 2.6 + Math.random() * 1.1;
            fireBolt(d, P.x, P.y, P.z);
          }
        }
        d.group.position.set(d.x, d.y + hoverBob, d.z);
        d.group.rotation.y = d.yaw;
        d.domePivot.rotation.y = d.domeYaw;
      }
    }

    // Update pooled electric-blue plasma bolts
    for (var bIdx = 0; bIdx < state.bolts.length; bIdx++) {
      var b = state.bolts[bIdx];
      if (!b.active) continue;
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);

      var hitPlayer = false;
      if (P) {
        var pd = Math.hypot(b.x - P.x, b.y - (P.y + 1.0), b.z - P.z);
        if (pd < 0.85) hitPlayer = true;
      }
      if (hitPlayer) {
        b.active = false;
        b.mesh.visible = false;
        try { if (typeof WIN.hurt === 'function') WIN.hurt(3, 'Blasted by a VoidClad Drone.'); } catch (_) {}
      } else if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
      }
    }
  }

  /* ===================== HOOK INSTALLATION ===================== */
  function installHooks() {
    if (state.installed) return;
    var T = WIN.THREE;
    if (!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype) return;

    if (!state.scene && typeof WIN.scene !== 'undefined' && WIN.scene && WIN.scene.isScene) {
      state.scene = WIN.scene;
    }

    // v1.2.360: stepped directly per-frame from main render() via WIN.__nightUfo.tickFrame (no dead proto.render wrapper)
    window.__glxNightUfoHooked = 1;

    try {
      if (typeof WIN.addEventListener === 'function') {
        WIN.addEventListener('glx:sonic-zap', handleSonicZap);
      }
    } catch (_) {}

    try {
      var g = getGLEN();
      var origStrike = (g && typeof g.strike === 'function') ? g.strike : (typeof WIN.strike === 'function' ? WIN.strike : null);
      if (origStrike && !origStrike.__glxNightUfoWrapped) {
        var wrappedStrike = function () {
          tryHitDroneInFront();
          return origStrike.apply(this, arguments);
        };
        wrappedStrike.__glxNightUfoWrapped = true;
        if (g && typeof g.strike === 'function') g.strike = wrappedStrike;
        else WIN.strike = wrappedStrike;
      }
    } catch (_) {}

    state.installed = true;
  }

  /* ===================== PUBLIC API ===================== */
  WIN.__nightUfo = {
    v: state.v,
    isActive: function () { return !!(state.ufo || state.drones.length > 0); },
    spawnNow: function () {
      if (!state.scene && typeof WIN.scene !== 'undefined' && WIN.scene && WIN.scene.isScene) state.scene = WIN.scene;
      return spawnUfo({ force: true });
    },
    spawnDrone: function (x, y, z, force) {
      if (!state.scene && typeof WIN.scene !== 'undefined' && WIN.scene && WIN.scene.isScene) state.scene = WIN.scene;
      return spawnDroneAt(x, y, z, force !== false);
    },
    despawnAll: despawnAll,
    toggleFreeze: function (d) { if (d) { d.frozen = !d.frozen; return d.frozen; } return false; },
    freezeAll: function () { for (var i = 0; i < state.drones.length; i++) state.drones[i].frozen = true; },
    unfreezeAll: function () { for (var i = 0; i < state.drones.length; i++) state.drones[i].frozen = false; },
    hitDrone: function (idx, dmg) {
      var d = state.drones[idx];
      if (!d) return false;
      d.hp -= (dmg || 6);
      d.flashT = 0.22;
      if (d.hp <= 0) { defeatDrone(idx); return true; }
      return false;
    },
    tickFrame: function (sc, cam, nowMs) {
      try {
        if (sc && sc.isScene) state.scene = sc;
        if (cam) state.camera = cam;
        if (!state.scene) return;
        var now = typeof nowMs === 'number' ? nowMs : ((typeof WIN.performance !== 'undefined' && WIN.performance.now) ? WIN.performance.now() : Date.now());
        if (!state.lastMs) state.lastMs = now;
        var dt = Math.min(0.1, Math.max(0, (now - state.lastMs) * 0.001));
        if (dt > 0.0005) {
          state.lastMs = now;
          step(dt, now);
        }
      } catch (e) {
        state.err = String(e).slice(0, 120);
      }
    },
    stepForTest: step,
    buildUfoMesh: buildUfoMesh,
    buildDroneMesh: buildDroneMesh,
    paintAtlas: paintAtlas,
    paintAtlasPair: paintAtlasPair,
    stats: function () {
      var frozenCount = 0;
      for (var i = 0; i < state.drones.length; i++) if (isSonicFrozen(state.drones[i])) frozenCount++;
      var activeBolts = 0;
      for (var j = 0; j < state.bolts.length; j++) if (state.bolts[j].active) activeBolts++;
      return {
        v: state.v,
        active: !!(state.ufo || state.drones.length > 0),
        ufoActive: !!state.ufo,
        ufoState: state.ufo ? state.ufo.state : 'idle',
        drones: state.drones.length,
        maxDrones: MAX_DRONES,
        bolts: activeBolts,
        totalSpawns: state.totalSpawns,
        totalBeams: state.totalBeams,
        totalDronesSpawned: state.totalDronesSpawned,
        totalDefeats: state.totalDefeats,
        frozenDrones: frozenCount,
        drawCallsUfo: UFO_DRAW_CALLS,
        drawCallsDrone: DRONE_DRAW_CALLS,
        atlasSize: ATLAS_SIZE,
        err: state.err
      };
    }
  };

  installHooks();
  if (!state.installed && typeof WIN.setTimeout === 'function') {
    WIN.setTimeout(installHooks, 120);
  }
})(typeof window !== 'undefined' ? window : this);

